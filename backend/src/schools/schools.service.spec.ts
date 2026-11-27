import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { MembershipRole } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { SchoolPrincipal } from "./school-principal";
import { SchoolsService } from "./schools.service";

describe("SchoolsService", () => {
  const principal: SchoolPrincipal = {
    userId: "admin-id",
    sessionId: "session-id",
    schoolId: "initial-school-id",
    role: MembershipRole.SUPER_ADMIN,
  };
  let service: SchoolsService;
  let transaction: {
    school: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
    membership: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
    auditLog: { create: jest.Mock<(...args: unknown[]) => Promise<unknown>> };
  };

  beforeEach(() => {
    transaction = {
      school: {
        create: jest
          .fn<(...args: unknown[]) => Promise<unknown>>()
          .mockResolvedValue({
            id: "new-school-id",
            name: "École Nouvelle",
            slug: "ecole-nouvelle",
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
    service = new SchoolsService(prisma as unknown as PrismaService);
  });

  it("creates a school, grants the global administrator access, and audits it", async () => {
    await expect(
      service.create(principal, {
        name: "École Nouvelle",
        slug: "ecole-nouvelle",
      }),
    ).resolves.toEqual({
      id: "new-school-id",
      name: "École Nouvelle",
      slug: "ecole-nouvelle",
    });

    expect(transaction.membership.create).toHaveBeenCalledWith({
      data: {
        schoolId: "new-school-id",
        userId: "admin-id",
        role: MembershipRole.SUPER_ADMIN,
      },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "SCHOOL_CREATED",
          actorUserId: "admin-id",
          entityId: "new-school-id",
        }),
      }),
    );
  });
});
