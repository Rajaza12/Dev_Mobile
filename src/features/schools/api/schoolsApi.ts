import { authenticatedRequest } from "../../auth/api/authApi";
import type { AuthSession, Membership } from "../../auth/types";

export type SchoolSummary = {
  id: string;
  name: string;
  slug: string;
};

function isSchoolSummary(value: unknown): value is SchoolSummary {
  if (!value || typeof value !== "object") {
    return false;
  }
  const school = value as Partial<SchoolSummary>;
  return (
    typeof school.id === "string" &&
    typeof school.name === "string" &&
    typeof school.slug === "string"
  );
}

function assertSchoolList(value: unknown): asserts value is {
  data: SchoolSummary[];
} {
  if (
    !value ||
    typeof value !== "object" ||
    !("data" in value) ||
    !Array.isArray(value.data) ||
    !value.data.every(isSchoolSummary)
  ) {
    throw new Error("Réponse établissements invalide.");
  }
}

export async function listSchools(
  session: AuthSession,
  membership: Membership,
): Promise<SchoolSummary[]> {
  const result = await authenticatedRequest<unknown>(
    "/schools",
    session.accessToken,
    membership.schoolId,
  );
  assertSchoolList(result);
  return result.data;
}

export async function createSchool(
  session: AuthSession,
  membership: Membership,
  input: Pick<SchoolSummary, "name" | "slug">,
): Promise<SchoolSummary> {
  const result = await authenticatedRequest<unknown>(
    "/schools",
    session.accessToken,
    membership.schoolId,
    { method: "POST", body: input },
  );
  if (!isSchoolSummary(result)) {
    throw new Error("Réponse établissement invalide.");
  }
  return result;
}
