import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { ApiException } from "../common/api-exception";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthPrincipal } from "./auth-principal";

type AccessTokenPayload = {
  sub: string;
  sid: string;
  type: "access";
};

type AuthenticatedRequest = Request & { auth: AuthPrincipal };

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) {
      throw new ApiException(401, "UNAUTHORIZED", "Authentification requise.");
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(
        authorization.slice("Bearer ".length),
        {
          secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
          algorithms: ["HS256"],
        },
      );
    } catch {
      throw new ApiException(
        401,
        "UNAUTHORIZED",
        "La session est invalide ou expirée.",
      );
    }

    if (
      payload.type !== "access" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string"
    ) {
      throw new ApiException(401, "UNAUTHORIZED", "La session est invalide.");
    }

    const session = await this.prisma.refreshSession.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { isActive: true, deletedAt: null },
      },
      select: { id: true },
    });

    if (!session) {
      throw new ApiException(
        401,
        "UNAUTHORIZED",
        "La session est invalide ou révoquée.",
      );
    }

    request.auth = { userId: payload.sub, sessionId: payload.sid };
    return true;
  }
}
