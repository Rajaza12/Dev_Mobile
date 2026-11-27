import { createHash } from "node:crypto";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "./auth.service";
import { MailService } from "./mail.service";

describe("AuthService", () => {
  let moduleRef: TestingModule;
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock<
        (...args: unknown[]) => Promise<Record<string, unknown> | null>
      >;
      findFirst: jest.Mock<
        (...args: unknown[]) => Promise<Record<string, unknown> | null>
      >;
    };
    refreshSession: {
      create: jest.Mock<
        (...args: unknown[]) => Promise<Record<string, unknown>>
      >;
      updateMany: jest.Mock<(...args: unknown[]) => Promise<{ count: number }>>;
    };
  };
  let jwt: {
    signAsync: jest.Mock<(...args: unknown[]) => Promise<string>>;
    verifyAsync: jest.Mock<
      (...args: unknown[]) => Promise<Record<string, unknown>>
    >;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique:
          jest.fn<
            (...args: unknown[]) => Promise<Record<string, unknown> | null>
          >(),
        findFirst:
          jest.fn<
            (...args: unknown[]) => Promise<Record<string, unknown> | null>
          >(),
      },
      refreshSession: {
        create:
          jest.fn<(...args: unknown[]) => Promise<Record<string, unknown>>>(),
        updateMany:
          jest.fn<(...args: unknown[]) => Promise<{ count: number }>>(),
      },
    };
    jwt = {
      signAsync: jest
        .fn<(...args: unknown[]) => Promise<string>>()
        .mockResolvedValueOnce("access-token")
        .mockResolvedValueOnce("refresh-token"),
      verifyAsync:
        jest.fn<(...args: unknown[]) => Promise<Record<string, unknown>>>(),
    };

    moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: JwtService,
          useValue: jwt,
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string | number> = {
                JWT_ACCESS_SECRET: "a".repeat(32),
                JWT_REFRESH_SECRET: "b".repeat(32),
                JWT_ACCESS_TTL_SECONDS: 900,
                JWT_REFRESH_TTL_SECONDS: 2_592_000,
                PASSWORD_RESET_TTL_MINUTES: 30,
              };
              return values[key];
            }),
          },
        },
        {
          provide: MailService,
          useValue: { sendPasswordReset: jest.fn() },
        },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it("returns the mobile login contract and persists only a token hash", async () => {
    const passwordHash = await argon2.hash("correct-password-12");
    prisma.user.findUnique.mockResolvedValue({
      id: "user-id",
      email: "parent@example.ma",
      fullName: "Parent Example",
      passwordHash,
      isActive: true,
      deletedAt: null,
      memberships: [
        {
          id: "membership-id",
          schoolId: "school-id",
          role: "PARENT",
          school: { id: "school-id", name: "École Exemple" },
        },
      ],
    });

    const result = await service.login({
      email: " PARENT@EXAMPLE.MA ",
      password: "correct-password-12",
    });

    expect(result).toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 900,
      user: {
        id: "user-id",
        email: "parent@example.ma",
        fullName: "Parent Example",
        memberships: [
          {
            id: "membership-id",
            schoolId: "school-id",
            schoolName: "École Exemple",
            role: "PARENT",
          },
        ],
      },
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: "parent@example.ma" } }),
    );
    expect(prisma.refreshSession.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-id",
          tokenHash: createHash("sha256").update("refresh-token").digest("hex"),
        }),
      }),
    );
  });

  it("rejects unknown accounts with the same invalid-credentials error", async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: "unknown@example.ma",
        password: "correct-password-12",
      }),
    ).rejects.toMatchObject({
      status: 401,
      response: {
        code: "INVALID_CREDENTIALS",
      },
    });
    expect(prisma.refreshSession.create).not.toHaveBeenCalled();
  });

  it("rotates a refresh token and rejects its replay", async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: "user-id",
      sid: "session-id",
      type: "refresh",
      jti: "old-token-id",
    });
    prisma.user.findUnique.mockResolvedValue({
      id: "user-id",
      isActive: true,
      deletedAt: null,
      memberships: [{ id: "membership-id" }],
    });
    prisma.refreshSession.updateMany.mockResolvedValueOnce({ count: 1 });

    const result = await service.refresh({ refreshToken: "old-refresh-token" });

    expect(result).toEqual({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 900,
    });
    expect(prisma.refreshSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: "session-id",
          userId: "user-id",
          tokenHash: createHash("sha256")
            .update("old-refresh-token")
            .digest("hex"),
        }),
        data: expect.objectContaining({
          tokenHash: createHash("sha256").update("refresh-token").digest("hex"),
        }),
      }),
    );

    jwt.signAsync.mockResolvedValue("new-token");
    prisma.refreshSession.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(
      service.refresh({ refreshToken: "old-refresh-token" }),
    ).rejects.toMatchObject({ status: 401 });
  });
});
