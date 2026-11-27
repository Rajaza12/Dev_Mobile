export const roles = [
  'SUPER_ADMIN',
  'DIRECTOR',
  'ADMINISTRATOR',
  'ACCOUNTANT',
  'TEACHER',
  'SUPERVISOR',
  'STUDENT',
  'PARENT',
] as const;

export type UserRole = (typeof roles)[number];

export type Membership = {
  id: string;
  schoolId: string;
  schoolName: string;
  role: UserRole;
};

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  memberships: Membership[];
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export type LoginResponse = AuthTokens & {
  user: AuthUser;
};

export type AuthSession = AuthTokens & {
  user: AuthUser;
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && roles.includes(value as UserRole);
}

export function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const user = value as Partial<AuthUser>;
  return (
    typeof user.id === 'string' &&
    typeof user.email === 'string' &&
    typeof user.fullName === 'string' &&
    Array.isArray(user.memberships) &&
    user.memberships.length > 0 &&
    user.memberships.every(
      (membership) =>
        membership &&
        typeof membership.id === 'string' &&
        typeof membership.schoolId === 'string' &&
        typeof membership.schoolName === 'string' &&
        isUserRole(membership.role),
    )
  );
}

export function isAuthTokens(value: unknown): value is AuthTokens {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const tokens = value as Partial<AuthTokens>;
  return (
    typeof tokens.accessToken === 'string' &&
    tokens.accessToken.length > 0 &&
    typeof tokens.refreshToken === 'string' &&
    tokens.refreshToken.length > 0 &&
    typeof tokens.expiresIn === 'number' &&
    Number.isFinite(tokens.expiresIn) &&
    tokens.expiresIn > 0
  );
}

export function isLoginResponse(value: unknown): value is LoginResponse {
  return (
    isAuthTokens(value) &&
    typeof value === 'object' &&
    value !== null &&
    'user' in value &&
    isAuthUser(value.user)
  );
}
