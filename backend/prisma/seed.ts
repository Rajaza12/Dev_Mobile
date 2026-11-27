import { PrismaClient, MembershipRole } from "@prisma/client";
import * as argon2 from "argon2";

function requiredValue(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} doit être défini pour créer le compte initial.`);
  }
  return value;
}

function requiredSecret(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`${name} doit être défini pour créer le compte initial.`);
  }
  return value;
}

async function seedInitialAdministrator(): Promise<void> {
  const schoolName = requiredValue("SEED_SCHOOL_NAME");
  const schoolSlug = requiredValue("SEED_SCHOOL_SLUG").toLowerCase();
  const email = requiredValue("SEED_ADMIN_EMAIL").toLowerCase();
  const fullName = requiredValue("SEED_ADMIN_FULL_NAME");
  const password = requiredSecret("SEED_ADMIN_PASSWORD");

  if (password.length < 12 || password.length > 128) {
    throw new Error(
      "SEED_ADMIN_PASSWORD doit contenir de 12 à 128 caractères.",
    );
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(schoolSlug)) {
    throw new Error("SEED_SCHOOL_SLUG doit être un identifiant URL valide.");
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    const school = await prisma.school.upsert({
      where: { slug: schoolSlug },
      create: { name: schoolName, slug: schoolSlug },
      update: {},
    });
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser && (!existingUser.isActive || existingUser.deletedAt)) {
      throw new Error("Le compte administrateur existant n’est pas actif.");
    }
    const user =
      existingUser ??
      (await prisma.user.create({
        data: {
          email,
          fullName,
          passwordHash: await argon2.hash(password, {
            type: argon2.argon2id,
          }),
        },
      }));

    const schools = await prisma.school.findMany({ select: { id: true } });
    await prisma.$transaction(
      schools.map(({ id }) =>
        prisma.membership.upsert({
          where: {
            schoolId_userId_role: {
              schoolId: id,
              userId: user.id,
              role: MembershipRole.SUPER_ADMIN,
            },
          },
          create: {
            schoolId: id,
            userId: user.id,
            role: MembershipRole.SUPER_ADMIN,
          },
          update: { status: "ACTIVE" },
        }),
      ),
    );

    console.info(
      `Compte administrateur initial prêt pour ${email} (${school.slug}).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void seedInitialAdministrator().catch((error: unknown) => {
  console.error(
    "Échec de la création du compte administrateur initial.",
    error instanceof Error ? error.message : "Erreur inconnue.",
  );
  process.exitCode = 1;
});
