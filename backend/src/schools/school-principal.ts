import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { MembershipRole } from "@prisma/client";
import type { Request } from "express";
import type { AuthPrincipal } from "../auth/auth-principal";

export type SchoolPrincipal = AuthPrincipal & {
  schoolId: string;
  role: MembershipRole;
};

type SchoolRequest = Request & { schoolContext: SchoolPrincipal };

export const SchoolContext = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SchoolPrincipal =>
    context.switchToHttp().getRequest<SchoolRequest>().schoolContext,
);
