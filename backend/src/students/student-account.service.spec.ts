import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { Gender, MembershipRole } from "@prisma/client";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import type { SchoolPrincipal } from "../schools/school-principal";
import { StudentsService } from "./students.service";

describe("StudentsService account creation", () => {
  const principal: SchoolPrincipal = {
    userId: "admin-id",
    sessionId: "session-id",
    schoolId: "school-id",
    role: MembershipRole.SUPER_ADMIN,
  };
  let service: StudentsService;
  let transaction: {
    user: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
    student: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
    membership: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
    auditLog: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
  };

  beforeEach(() => {
    transaction = {
      user: {
        create: jest
          .fn<(...args: unknown[]) => Promise<unknown>>()
          .mockResolvedValue({ id: "student-user-id" }),
      },
      student: {
        create: jest.fn<(...args: unknown[]) => Promise<unknown>>().mockResolvedValue({
          id: "student-id",
          userId: "student-user-id",
          studentNumber: "E2026-12345678",
          firstName: "Lina",
          lastName: "Example",
          birthDate: null,
          gender: Gender.UNSPECIFIED,
          isActive: true,
          level: null,
          enrollments: [],
        }),
      },
      membership: {
        create: jest
          .fn<(...args: unknown[]) => Promise<unknown>>()
          .mockResolvedValue({}),
      },
      auditLog: {
        create: jest
          .fn<(...args: unknown[]) => Promise<unknown>>()
          .mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: jest.fn(
        async (operation: (tx: typeof transaction) => Promise<unknown>) =>
          operation(transaction),
      ),
    };
    service = new StudentsService(prisma as unknown as PrismaService);
  });

  it("creates a linked student login with a hashed password and school membership", async () => {
    const result = await service.create(principal, {
      firstName: " Lina ",
      lastName: "Example",
      email: "  LINA@EXAMPLE.MA ",
      password: "student-initial-password",
    });

    expect(result).toMatchObject({
      id: "student-id",
      firstName: "Lina",
      lastName: "Example",
    });
    const userCreateArgs = transaction.user.create.mock.calls[0]?.[0] as {
      data: { email: string; passwordHash: string; fullName: string };
    };
    expect(userCreateArgs.data).toMatchObject({
      email: "lina@example.ma",
      fullName: "Lina Example",
    });
    await expect(
      argon2.verify(userCreateArgs.data.passwordHash, "student-initial-password"),
    ).resolves.toBe(true);
    expect(transaction.student.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          schoolId: "school-id",
          userId: "student-user-id",
        }),
      }),
    );
    expect(transaction.membership.create).toHaveBeenCalledWith({
      data: {
        schoolId: "school-id",
        userId: "student-user-id",
        role: MembershipRole.STUDENT,
      },
    });
  });
});
