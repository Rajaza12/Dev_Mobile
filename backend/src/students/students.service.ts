import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { Gender, MembershipRole, Prisma } from "@prisma/client";
import * as argon2 from "argon2";
import { ApiException } from "../common/api-exception";
import { PrismaService } from "../prisma/prisma.service";
import type { SchoolPrincipal } from "../schools/school-principal";
import type { CreateStudentDto } from "./dto/create-student.dto";
import { ListStudentsDto, parseIsActiveFilter } from "./dto/list-students.dto";
import type { UpdateStudentDto } from "./dto/update-student.dto";

const administratorRoles: MembershipRole[] = [
  MembershipRole.SUPER_ADMIN,
  MembershipRole.DIRECTOR,
  MembershipRole.ADMINISTRATOR,
];

type StudentViewRow = {
  id: string;
  userId: string | null;
  studentNumber: string;
  firstName: string;
  lastName: string;
  birthDate: Date | null;
  gender: Gender;
  isActive: boolean;
  level: { name: string } | null;
  enrollments: Array<{
    schoolClass: { name: string };
  }>;
};

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: SchoolPrincipal, query: ListStudentsDto) {
    const where = this.accessibleStudentsWhere(principal);
    const search = query.search?.trim();
    const isActive = parseIsActiveFilter(query.isActive);
    if (isActive !== undefined) {
      where.isActive = isActive;
    } else {
      where.isActive = true;
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { studentNumber: { contains: search, mode: "insensitive" } },
      ];
    }

    const skip = (query.page - 1) * query.limit;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.student.findMany({
        where,
        select: this.studentSelect(),
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { id: "asc" }],
        skip,
        take: query.limit,
      }),
      this.prisma.student.count({ where }),
    ]);

    return {
      data: rows.map((row) => this.toResponse(row, principal.role)),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async getById(principal: SchoolPrincipal, studentId: string) {
    const student = await this.prisma.student.findFirst({
      where: {
        AND: [this.accessibleStudentsWhere(principal), { id: studentId }],
      },
      select: this.studentSelect(),
    });
    if (!student) {
      throw new ApiException(404, "STUDENT_NOT_FOUND", "Élève introuvable.");
    }
    return this.toResponse(student, principal.role);
  }

  async create(principal: SchoolPrincipal, input: CreateStudentDto) {
    const levelId = input.levelId ?? null;
    if (levelId) {
      const level = await this.prisma.level.findFirst({
        where: { id: levelId, schoolId: principal.schoolId },
        select: { id: true },
      });
      if (!level) {
        throw new ApiException(
          400,
          "LEVEL_NOT_FOUND",
          "Le niveau sélectionné n’appartient pas à cet établissement.",
        );
      }
    }

    const studentNumber = `E${new Date().getUTCFullYear()}-${randomUUID()
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase()}`;
    const email = input.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });
    try {
      const student = await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.user.create({
          data: {
            email,
            passwordHash,
            fullName: `${input.firstName.trim()} ${input.lastName.trim()}`,
          },
          select: { id: true },
        });
        const created = await transaction.student.create({
          data: {
            schoolId: principal.schoolId,
            userId: user.id,
            studentNumber,
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            birthDate: input.birthDate
              ? this.parseBirthDate(input.birthDate)
              : null,
            gender: input.gender ?? Gender.UNSPECIFIED,
            levelId,
          },
          select: this.studentSelect(),
        });
        await transaction.membership.create({
          data: {
            schoolId: principal.schoolId,
            userId: user.id,
            role: MembershipRole.STUDENT,
          },
        });
        await transaction.auditLog.create({
          data: {
            schoolId: principal.schoolId,
            actorUserId: principal.userId,
            action: "STUDENT_CREATED",
            entityType: "Student",
            entityId: created.id,
          },
        });
        return created;
      });
      return this.toResponse(student, principal.role);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const target = error.meta?.target;
        const targetFields = Array.isArray(target) ? target : [target];
        if (
          targetFields.some((field) => String(field).includes("email"))
        ) {
          throw new ApiException(
            409,
            "STUDENT_EMAIL_ALREADY_USED",
            "Cette adresse e-mail est déjà associée à un compte.",
          );
        }
        throw new ApiException(
          409,
          "STUDENT_NUMBER_CONFLICT",
          "Le matricule généré existe déjà. Réessayez.",
        );
      }
      throw error;
    }
  }

  async update(
    principal: SchoolPrincipal,
    studentId: string,
    input: UpdateStudentDto,
  ) {
    if (input.levelId) {
      const level = await this.prisma.level.findFirst({
        where: { id: input.levelId, schoolId: principal.schoolId },
        select: { id: true },
      });
      if (!level) {
        throw new ApiException(
          400,
          "LEVEL_NOT_FOUND",
          "Le niveau sélectionné n’appartient pas à cet établissement.",
        );
      }
    }

    const data: Prisma.StudentUpdateManyMutationInput = {
      ...(input.firstName === undefined
        ? {}
        : { firstName: input.firstName.trim() }),
      ...(input.lastName === undefined
        ? {}
        : { lastName: input.lastName.trim() }),
      ...(input.birthDate === undefined
        ? {}
        : {
            birthDate: input.birthDate
              ? this.parseBirthDate(input.birthDate)
              : null,
          }),
      ...(input.gender === undefined ? {} : { gender: input.gender }),
      ...(input.levelId === undefined ? {} : { levelId: input.levelId }),
      ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
    };
    if (Object.keys(data).length === 0) {
      throw new ApiException(
        400,
        "EMPTY_UPDATE",
        "Au moins un champ doit être modifié.",
      );
    }

    const student = await this.prisma.$transaction(async (transaction) => {
      const result = await transaction.student.updateMany({
        where: { id: studentId, schoolId: principal.schoolId },
        data,
      });
      if (result.count !== 1) {
        throw new ApiException(404, "STUDENT_NOT_FOUND", "Élève introuvable.");
      }

      const updated = await transaction.student.findFirst({
        where: {
          id: studentId,
          ...this.accessibleStudentsWhere(principal),
        },
        select: this.studentSelect(),
      });
      if (!updated) {
        throw new ApiException(404, "STUDENT_NOT_FOUND", "Élève introuvable.");
      }
      if (updated.userId && input.isActive !== undefined) {
        await transaction.user.updateMany({
          where: { id: updated.userId },
          data: { isActive: input.isActive },
        });
        await transaction.membership.updateMany({
          where: {
            schoolId: principal.schoolId,
            userId: updated.userId,
            role: MembershipRole.STUDENT,
          },
          data: {
            status: input.isActive ? "ACTIVE" : "SUSPENDED",
          },
        });
      }
      await transaction.auditLog.create({
        data: {
          schoolId: principal.schoolId,
          actorUserId: principal.userId,
          action:
            input.isActive === false
              ? "STUDENT_DEACTIVATED"
              : input.isActive === true
                ? "STUDENT_REACTIVATED"
                : "STUDENT_UPDATED",
          entityType: "Student",
          entityId: studentId,
        },
      });
      return updated;
    });
    return this.toResponse(student, principal.role);
  }

  private accessibleStudentsWhere(
    principal: SchoolPrincipal,
  ): Prisma.StudentWhereInput {
    const where: Prisma.StudentWhereInput = {
      schoolId: principal.schoolId,
    };

    if (principal.role === MembershipRole.PARENT) {
      where.guardianLinks = {
        some: {
          schoolId: principal.schoolId,
          guardianUserId: principal.userId,
        },
      };
    } else if (principal.role === MembershipRole.TEACHER) {
      where.enrollments = {
        some: {
          schoolId: principal.schoolId,
          withdrawnAt: null,
          schoolClass: {
            teachingAssignments: {
              some: {
                schoolId: principal.schoolId,
                teacherUserId: principal.userId,
              },
            },
          },
        },
      };
    }

    return where;
  }

  private studentSelect() {
    return {
      userId: true,
      id: true,
      studentNumber: true,
      firstName: true,
      lastName: true,
      birthDate: true,
      gender: true,
      isActive: true,
      level: { select: { name: true } },
      enrollments: {
        where: { withdrawnAt: null },
        orderBy: { enrolledAt: "desc" as const },
        take: 1,
        select: { schoolClass: { select: { name: true } } },
      },
    } satisfies Prisma.StudentSelect;
  }

  private toResponse(student: StudentViewRow, role: MembershipRole) {
    const includeSensitiveFields = administratorRoles.includes(role);
    return {
      id: student.id,
      studentNumber: student.studentNumber,
      firstName: student.firstName,
      lastName: student.lastName,
      isActive: student.isActive,
      levelName: student.level?.name ?? null,
      className: student.enrollments[0]?.schoolClass.name ?? null,
      ...(includeSensitiveFields
        ? {
            birthDate: student.birthDate?.toISOString().slice(0, 10) ?? null,
            gender: student.gender,
          }
        : {}),
    };
  }

  private parseBirthDate(value: string): Date {
    const parsedDate = new Date(`${value}T00:00:00.000Z`);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== value ||
      parsedDate.getTime() > Date.now()
    ) {
      throw new ApiException(
        400,
        "BIRTH_DATE_INVALID",
        "La date de naissance doit être une date valide et passée.",
      );
    }
    return parsedDate;
  }
}
