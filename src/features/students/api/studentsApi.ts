import { authenticatedRequest } from "../../auth/api/authApi";
import type { AuthSession, Membership } from "../../auth/types";

export type StudentSummary = {
  id: string;
  studentNumber: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  levelName: string | null;
  className: string | null;
  birthDate?: string | null;
  gender?: "FEMALE" | "MALE" | "UNSPECIFIED";
};

export type StudentsPage = {
  data: StudentSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type StudentInput = {
  firstName: string;
  lastName: string;
  birthDate?: string;
  gender?: "FEMALE" | "MALE" | "UNSPECIFIED";
  isActive?: boolean;
};

export type CreateStudentInput = StudentInput & {
  email: string;
  password: string;
};

function assertStudentSummary(value: unknown): value is StudentSummary {
  if (!value || typeof value !== "object") {
    return false;
  }
  const student = value as Partial<StudentSummary>;
  return (
    typeof student.id === "string" &&
    typeof student.studentNumber === "string" &&
    typeof student.firstName === "string" &&
    typeof student.lastName === "string" &&
    typeof student.isActive === "boolean" &&
    (student.levelName === null || typeof student.levelName === "string") &&
    (student.className === null || typeof student.className === "string")
  );
}

function getRequestScope(session: AuthSession, membership: Membership) {
  return {
    accessToken: session.accessToken,
    schoolId: membership.schoolId,
  };
}

function assertPage(value: unknown): asserts value is StudentsPage {
  if (!value || typeof value !== "object") {
    throw new Error("Réponse élèves invalide.");
  }
  const page = value as Partial<StudentsPage>;
  if (
    !Array.isArray(page.data) ||
    !page.data.every(assertStudentSummary) ||
    !page.pagination ||
    !Number.isInteger(page.pagination.page) ||
    !Number.isInteger(page.pagination.limit) ||
    !Number.isInteger(page.pagination.total) ||
    !Number.isInteger(page.pagination.totalPages)
  ) {
    throw new Error("Réponse élèves invalide.");
  }
}

function assertStudent(value: unknown): asserts value is StudentSummary {
  if (!assertStudentSummary(value)) {
    throw new Error("Réponse élève invalide.");
  }
}

export async function listStudents(
  session: AuthSession,
  membership: Membership,
  options: { page?: number; search?: string } = {},
): Promise<StudentsPage> {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: "20",
    isActive: "true",
  });
  if (options.search?.trim()) {
    params.set("search", options.search.trim());
  }

  const scope = getRequestScope(session, membership);
  const result = await authenticatedRequest<unknown>(
    `/students?${params.toString()}`,
    scope.accessToken,
    scope.schoolId,
  );
  assertPage(result);
  return result;
}

export async function getStudent(
  session: AuthSession,
  membership: Membership,
  studentId: string,
): Promise<StudentSummary> {
  const scope = getRequestScope(session, membership);
  const result = await authenticatedRequest<unknown>(
    `/students/${encodeURIComponent(studentId)}`,
    scope.accessToken,
    scope.schoolId,
  );
  assertStudent(result);
  return result;
}

export async function createStudent(
  session: AuthSession,
  membership: Membership,
  input: CreateStudentInput,
): Promise<StudentSummary> {
  const scope = getRequestScope(session, membership);
  const result = await authenticatedRequest<unknown>(
    "/students",
    scope.accessToken,
    scope.schoolId,
    { method: "POST", body: input },
  );
  assertStudent(result);
  return result;
}

export async function updateStudent(
  session: AuthSession,
  membership: Membership,
  studentId: string,
  input: StudentInput,
): Promise<StudentSummary> {
  const scope = getRequestScope(session, membership);
  const result = await authenticatedRequest<unknown>(
    `/students/${encodeURIComponent(studentId)}`,
    scope.accessToken,
    scope.schoolId,
    { method: "PATCH", body: input },
  );
  assertStudent(result);
  return result;
}
