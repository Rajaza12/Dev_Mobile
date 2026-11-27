import { randomBytes, createHash, randomUUID } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { MembershipStatus } from "@prisma/client";
import * as argon2 from "argon2";
import { ApiException } from "../common/api-exception";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthPrincipal } from "./auth-principal";
import type { ChangePasswordDto } from "./dto/change-password.dto";
import type { ForgotPasswordDto } from "./dto/forgot-password.dto";
import type { LoginDto } from "./dto/login.dto";
import type { ResetPasswordDto } from "./dto/reset-password.dto";
import type { RefreshDto } from "./dto/refresh.dto";
import { MailService } from "./mail.service";

type TokenPayload = {
  sub: string;
  sid: string;
  type: "access" | "refresh";
  jti?: string;
};

type MembershipView = {
  id: string;
  schoolId: string;
  schoolName: string;
  role: string;
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private dummyPasswordHash?: Promise<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  async login(input: LoginDto) {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { school: { select: { id: true, name: true } } },
          orderBy: [{ school: { name: "asc" } }, { role: "asc" }],
        },
      },
    });

    if (!user || !user.isActive || user.deletedAt) {
      await this.verifyAgainstDummyHash(input.password);
      throw new ApiException(
        401,
        "INVALID_CREDENTIALS",
        "Identifiants invalides ou compte non autorisé.",
      );
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      input.password,
    );
    if (!passwordMatches || user.memberships.length === 0) {
      throw new ApiException(
        401,
        "INVALID_CREDENTIALS",
        "Identifiants invalides ou compte non autorisé.",
      );
    }

    const sessionId = randomUUID();
    const tokens = await this.issueTokens(user.id, sessionId);
    await this.prisma.refreshSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        tokenHash: this.hashToken(tokens.refreshToken),
        expiresAt: this.refreshExpiry(),
      },
    });

    return {
      ...tokens,
      user: this.publicUser(user, user.memberships),
    };
  }

  async refresh(input: RefreshDto) {
    const payload = await this.verifyToken(
      input.refreshToken,
      "refresh",
      "JWT_REFRESH_SECRET",
    );
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          select: { id: true },
        },
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.deletedAt ||
      user.memberships.length === 0
    ) {
      throw new ApiException(401, "SESSION_EXPIRED", "La session a expiré.");
    }

    const tokens = await this.issueTokens(user.id, payload.sid);
    const result = await this.prisma.refreshSession.updateMany({
      where: {
        id: payload.sid,
        userId: user.id,
        tokenHash: this.hashToken(input.refreshToken),
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: {
        tokenHash: this.hashToken(tokens.refreshToken),
        expiresAt: this.refreshExpiry(),
      },
    });

    if (result.count !== 1) {
      throw new ApiException(401, "SESSION_EXPIRED", "La session a expiré.");
    }

    return tokens;
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, isActive: true, deletedAt: null },
      include: {
        memberships: {
          where: { status: MembershipStatus.ACTIVE },
          include: { school: { select: { id: true, name: true } } },
          orderBy: [{ school: { name: "asc" } }, { role: "asc" }],
        },
      },
    });
    if (!user || user.memberships.length === 0) {
      throw new ApiException(401, "SESSION_EXPIRED", "La session a expiré.");
    }
    return { user: this.publicUser(user, user.memberships) };
  }

  async logout(principal: AuthPrincipal): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: {
        id: principal.sessionId,
        userId: principal.userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async changePassword(
    principal: AuthPrincipal,
    input: ChangePasswordDto,
  ): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { id: principal.userId, isActive: true, deletedAt: null },
      select: { id: true, passwordHash: true },
    });
    if (
      !user ||
      !(await argon2.verify(user.passwordHash, input.currentPassword))
    ) {
      throw new ApiException(
        400,
        "CURRENT_PASSWORD_INVALID",
        "Le mot de passe actuel est incorrect.",
      );
    }

    if (await argon2.verify(user.passwordHash, input.newPassword)) {
      throw new ApiException(
        400,
        "PASSWORD_UNCHANGED",
        "Choisissez un nouveau mot de passe différent.",
      );
    }

    const passwordHash = await argon2.hash(input.newPassword, {
      type: argon2.argon2id,
    });
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      this.prisma.refreshSession.updateMany({
        where: {
          userId: user.id,
          id: { not: principal.sessionId },
          revokedAt: null,
        },
        data: { revokedAt: now },
      }),
      this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, consumedAt: null },
        data: { consumedAt: now },
      }),
      this.prisma.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "AUTH_PASSWORD_CHANGED",
          entityType: "User",
          entityId: user.id,
        },
      }),
    ]);
  }

  async requestPasswordReset(input: ForgotPasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      select: { id: true, email: true, isActive: true, deletedAt: true },
    });
    if (!user || !user.isActive || user.deletedAt) {
      return;
    }

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(
      Date.now() +
        this.config.getOrThrow<number>("PASSWORD_RESET_TTL_MINUTES") * 60_000,
    );
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(token),
          expiresAt,
        },
      }),
    ]);

    void this.deliverResetEmail(user.id, user.email, token);
  }

  async resetPassword(input: ResetPasswordDto): Promise<void> {
    const tokenHash = this.hashToken(input.token);
    const reset = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: { select: { id: true, isActive: true, deletedAt: true } },
      },
    });
    if (
      !reset ||
      reset.consumedAt ||
      reset.expiresAt <= new Date() ||
      !reset.user.isActive ||
      reset.user.deletedAt
    ) {
      throw new ApiException(
        400,
        "RESET_TOKEN_INVALID",
        "Le lien de réinitialisation est invalide ou expiré.",
      );
    }

    const passwordHash = await argon2.hash(input.newPassword, {
      type: argon2.argon2id,
    });
    const now = new Date();
    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({
        where: {
          id: reset.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) {
        throw new ApiException(
          400,
          "RESET_TOKEN_INVALID",
          "Le lien de réinitialisation est invalide ou expiré.",
        );
      }

      await transaction.user.update({
        where: { id: reset.user.id },
        data: { passwordHash },
      });
      await transaction.refreshSession.updateMany({
        where: { userId: reset.user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: reset.user.id,
          action: "AUTH_PASSWORD_RESET",
          entityType: "User",
          entityId: reset.user.id,
        },
      });
    });
  }

  private async verifyAgainstDummyHash(password: string): Promise<void> {
    this.dummyPasswordHash ??= argon2.hash(randomBytes(32), {
      type: argon2.argon2id,
    });
    await argon2.verify(await this.dummyPasswordHash, password);
  }

  private async deliverResetEmail(
    userId: string,
    email: string,
    token: string,
  ): Promise<void> {
    try {
      await this.mail.sendPasswordReset(email, token);
    } catch (error) {
      try {
        await this.prisma.passwordResetToken.deleteMany({
          where: {
            userId,
            tokenHash: this.hashToken(token),
          },
        });
      } catch (cleanupError) {
        this.logger.error(
          "Password reset token cleanup failed.",
          cleanupError instanceof Error ? cleanupError.stack : undefined,
        );
      }
      this.logger.error(
        "Password reset delivery failed; the generic response is retained to avoid account enumeration.",
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private async verifyToken(
    token: string,
    expectedType: TokenPayload["type"],
    secretKey: "JWT_ACCESS_SECRET" | "JWT_REFRESH_SECRET",
  ): Promise<TokenPayload & { type: typeof expectedType }> {
    let payload: TokenPayload;
    try {
      payload = await this.jwt.verifyAsync<TokenPayload>(token, {
        secret: this.config.getOrThrow<string>(secretKey),
        algorithms: ["HS256"],
      });
    } catch {
      throw new ApiException(
        401,
        "SESSION_EXPIRED",
        "La session est invalide ou expirée.",
      );
    }

    if (
      payload.type !== expectedType ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string"
    ) {
      throw new ApiException(
        401,
        "SESSION_EXPIRED",
        "La session est invalide.",
      );
    }
    return payload as TokenPayload & { type: typeof expectedType };
  }

  private async issueTokens(userId: string, sessionId: string) {
    const accessTtl = this.config.getOrThrow<number>("JWT_ACCESS_TTL_SECONDS");
    const refreshTtl = this.config.getOrThrow<number>(
      "JWT_REFRESH_TTL_SECONDS",
    );
    const accessToken = await this.jwt.signAsync(
      { sub: userId, sid: sessionId, type: "access" },
      {
        secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
        algorithm: "HS256",
        expiresIn: accessTtl,
      },
    );
    const refreshToken = await this.jwt.signAsync(
      {
        sub: userId,
        sid: sessionId,
        type: "refresh",
        jti: randomUUID(),
      },
      {
        secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
        algorithm: "HS256",
        expiresIn: refreshTtl,
      },
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: accessTtl,
    };
  }

  private refreshExpiry(): Date {
    return new Date(
      Date.now() +
        this.config.getOrThrow<number>("JWT_REFRESH_TTL_SECONDS") * 1_000,
    );
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private publicUser(
    user: { id: string; email: string; fullName: string },
    memberships: Array<{
      id: string;
      schoolId: string;
      role: string;
      school: { name: string };
    }>,
  ) {
    const activeMemberships: MembershipView[] = memberships.map(
      (membership) => ({
        id: membership.id,
        schoolId: membership.schoolId,
        schoolName: membership.school.name,
        role: membership.role,
      }),
    );
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      memberships: activeMemberships,
    };
  }
}
