import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { MembershipRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SchoolPrincipal } from "../schools/school-principal";
import { ListStudentsDto } from "./dto/list-students.dto";
import { StudentsService } from "./students.service";

describe("StudentsService tenant scoping", () => {
  let service: StudentsService;
  let prisma: {
    student: {
      findMany: jest.Mock<(...args: unknown[]) => Promise<unknown[]>>;
      count: jest.Mock<(...args: unknown[]) => Promise<number>>;
      findFirst: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
    };
    $transaction: jest.Mock<(...args: unknown[]) => Promise<unknown[]>>;
  };

  const parent: SchoolPrincipal = {
    userId: "parent-user-id",
    sessionId: "active-session-id",
    schoolId: "school-a",
    role: MembershipRole.PARENT,
  };

  beforeEach(() => {
    prisma = {
      student: {
        findMany: jest
          .fn<(...args: unknown[]) => Promise<unknown[]>>()
          .mockResolvedValue([]),
        count: jest
          .fn<(...args: unknown[]) => Promise<number>>()
          .mockResolvedValue(0),
        findFirst: jest
          .fn<(...args: unknown[]) => Promise<unknown>>()
          .mockResolvedValue(null),
      },
      $transaction: jest
        .fn<(...args: unknown[]) => Promise<unknown[]>>()
        .mockImplementation(async (queries) =>
          Promise.all(queries as Promise<unknown>[]),
        ),
    };
    service = new StudentsService(prisma as unknown as PrismaService);
  });

  it("limits parent lists to linked children in the selected school", async () => {
    await service.list(
      parent,
      Object.assign(new ListStudentsDto(), {
        page: 2,
        limit: 10,
        search: "  Lina ",
        isActive: "true",
      }),
    );

    expect(prisma.student.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          schoolId: "school-a",
          isActive: true,
          guardianLinks: {
            some: {
              schoolId: "school-a",
              guardianUserId: "parent-user-id",
            },
          },
          OR: expect.arrayContaining([
            { firstName: { contains: "Lina", mode: "insensitive" } },
          ]),
        }),
        skip: 10,
        take: 10,
      }),
    );
  });

  it("returns not found for a student outside the parent scope", async () => {
    await expect(
      service.getById(parent, "student-from-another-family"),
    ).rejects.toMatchObject({
      status: 404,
      response: { code: "STUDENT_NOT_FOUND" },
    });

    expect(prisma.student.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          AND: [
            {
              schoolId: "school-a",
              guardianLinks: {
                some: {
                  schoolId: "school-a",
                  guardianUserId: "parent-user-id",
                },
              },
            },
            { id: "student-from-another-family" },
          ],
        },
      }),
    );
  });
});
