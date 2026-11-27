import { Injectable } from "@nestjs/common";
import { MembershipRole, Prisma } from "@prisma/client";
import { ApiException } from "../common/api-exception";
import { PrismaService } from "../prisma/prisma.service";
import type { SchoolPrincipal } from "./school-principal";
import type { CreateSchoolDto } from "./dto/create-school.dto";

@Injectable()
export class SchoolsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const data = await this.prisma.school.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
    return { data };
  }

  async create(principal: SchoolPrincipal, input: CreateSchoolDto) {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        const school = await transaction.school.create({
          data: { name: input.name.trim(), slug: input.slug.toLowerCase() },
          select: { id: true, name: true, slug: true },
        });
        await transaction.membership.create({
          data: {
            schoolId: school.id,
            userId: principal.userId,
            role: MembershipRole.SUPER_ADMIN,
          },
        });
        await transaction.auditLog.create({
          data: {
            schoolId: school.id,
            actorUserId: principal.userId,
            action: "SCHOOL_CREATED",
            entityType: "School",
            entityId: school.id,
          },
        });
        return school;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ApiException(
          409,
          "SCHOOL_SLUG_ALREADY_USED",
          "Cet identifiant d’établissement est déjà utilisé.",
        );
      }
      throw error;
    }
  }
}
