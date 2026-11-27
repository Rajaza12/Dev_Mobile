import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { MembershipRole } from "@prisma/client";
import { isUUID } from "class-validator";
import type { Request } from "express";
import { ApiException } from "../common/api-exception";
import { PrismaService } from "../prisma/prisma.service";
import type { AuthPrincipal } from "../auth/auth-principal";
import { REQUIRED_ROLES_KEY } from "./roles.decorator";
import type { SchoolPrincipal } from "./school-principal";

type ScopedRequest = Request & {
  auth: AuthPrincipal;
  schoolContext: SchoolPrincipal;
};

@Injectable()
export class SchoolMembershipGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ScopedRequest>();
    const schoolId = request.headers["x-school-id"];
    if (typeof schoolId !== "string" || !isUUID(schoolId)) {
      throw new ApiException(
        400,
        "SCHOOL_CONTEXT_REQUIRED",
        "Sélectionnez un établissement valide.",
      );
    }

    if (!request.auth?.userId || !request.auth.sessionId) {
      throw new ApiException(401, "UNAUTHORIZED", "Authentification requise.");
    }

    const membership = await this.prisma.membership.findFirst({
      where: {
        schoolId,
        userId: request.auth.userId,
        status: "ACTIVE",
        user: { isActive: true, deletedAt: null },
      },
      select: { schoolId: true, role: true },
    });

    if (!membership) {
      throw new ApiException(
        403,
        "SCHOOL_ACCESS_DENIED",
        "Vous n’avez pas accès à cet établissement.",
      );
    }

    const requiredRoles = this.reflector.getAllAndOverride<MembershipRole[]>(
      REQUIRED_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (requiredRoles?.length && !requiredRoles.includes(membership.role)) {
      throw new ApiException(
        403,
        "ROLE_FORBIDDEN",
        "Votre rôle ne permet pas cette opération.",
      );
    }

    request.schoolContext = {
      ...request.auth,
      schoolId: membership.schoolId,
      role: membership.role,
    };
    return true;
  }
}
