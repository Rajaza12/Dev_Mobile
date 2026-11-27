import { Platform } from "react-native";
import Constants from "expo-constants";
import {
  isAuthTokens,
  isAuthUser,
  isLoginResponse,
  type AuthTokens,
  type AuthUser,
  type LoginResponse,
} from "../types";

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  accessToken?: string;
  schoolId?: string;
};

const requestTimeoutMs = 15_000;

function isPrivateDevelopmentHost(hostname: string): boolean {
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "10.0.2.2"
  ) {
    return true;
  }
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return true;
  }
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) {
    return true;
  }
  const private172 = /^172\.(\d{1,2})\.\d{1,3}\.\d{1,3}$/.exec(hostname);
  return Boolean(
    private172 && Number(private172[1]) >= 16 && Number(private172[1]) <= 31,
  );
}

function getApiBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  const packagerHost = Constants.expoConfig?.hostUri?.split(":")[0];
  const developmentUrl =
    __DEV__ && packagerHost && isPrivateDevelopmentHost(packagerHost)
      ? `http://${packagerHost}:3000`
      : undefined;
  const configuredLocalUrl = (() => {
    if (!configuredUrl) {
      return false;
    }
    try {
      const url = new URL(configuredUrl);
      return url.protocol === "http:" && isPrivateDevelopmentHost(url.hostname);
    } catch {
      return false;
    }
  })();
  const apiUrl =
    developmentUrl && (!configuredUrl || configuredLocalUrl)
      ? developmentUrl
      : configuredUrl;
  if (!apiUrl) {
    throw new AuthApiError(
      "L’adresse de l’API n’est pas configurée.",
      "API_NOT_CONFIGURED",
    );
  }

  let url: URL;
  try {
    url = new URL(apiUrl);
  } catch {
    throw new AuthApiError(
      "L’adresse de l’API est invalide.",
      "API_URL_INVALID",
    );
  }

  if (
    url.protocol !== "https:" &&
    !(
      __DEV__ &&
      url.protocol === "http:" &&
      isPrivateDevelopmentHost(url.hostname)
    )
  ) {
    throw new AuthApiError(
      "L’API doit utiliser HTTPS en dehors du développement local.",
      "API_HTTPS_REQUIRED",
    );
  }

  if (url.username || url.password) {
    throw new AuthApiError(
      "Ne placez pas d’identifiants dans l’adresse de l’API.",
      "API_URL_INVALID",
    );
  }

  return url.toString().replace(/\/+$/, "");
}

async function request<T>(
  path: string,
  { method = "GET", body, accessToken, schoolId }: RequestOptions = {},
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/v1${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(schoolId ? { "X-School-Id": schoolId } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

    const responseText = await response.text();
    let responseBody: unknown;
    if (responseText) {
      try {
        responseBody = JSON.parse(responseText);
      } catch {
        throw new AuthApiError(
          "La réponse du serveur est invalide.",
          "INVALID_RESPONSE",
          response.status,
        );
      }
    }

    if (!response.ok) {
      const errorBody =
        typeof responseBody === "object" && responseBody !== null
          ? (responseBody as { message?: unknown; code?: unknown })
          : undefined;
      const message =
        typeof errorBody?.message === "string"
          ? errorBody.message
          : "La requête n’a pas abouti.";
      const code =
        typeof errorBody?.code === "string" ? errorBody.code : "HTTP_ERROR";

      throw new AuthApiError(message, code, response.status);
    }

    return responseBody as T;
  } catch (error) {
    if (error instanceof AuthApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new AuthApiError(
        "Le serveur met trop de temps à répondre.",
        "REQUEST_TIMEOUT",
      );
    }
    throw new AuthApiError(
      "Impossible de joindre le serveur. Vérifiez le réseau et l’adresse de l’API.",
      "NETWORK_ERROR",
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function authenticatedRequest<T>(
  path: string,
  accessToken: string,
  schoolId: string,
  options: Omit<RequestOptions, "accessToken" | "schoolId"> = {},
): Promise<T> {
  return request<T>(path, { ...options, accessToken, schoolId });
}

function assertNativeSecureStorage(): void {
  if (Platform.OS === "web") {
    throw new AuthApiError(
      "La connexion sécurisée est disponible dans les applications Android et iOS.",
      "SECURE_STORAGE_UNAVAILABLE",
    );
  }
}

export async function signIn(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const result = await request<unknown>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  if (!isLoginResponse(result)) {
    throw new AuthApiError(
      "Le serveur a renvoyé une session incomplète.",
      "INVALID_RESPONSE",
    );
  }
  return result;
}

export async function refreshTokens(refreshToken: string): Promise<AuthTokens> {
  const result = await request<unknown>("/auth/refresh", {
    method: "POST",
    body: { refreshToken },
  });
  if (!isAuthTokens(result)) {
    throw new AuthApiError(
      "Le serveur a renvoyé une session incomplète.",
      "INVALID_RESPONSE",
    );
  }
  return result;
}

export async function getCurrentUser(accessToken: string): Promise<AuthUser> {
  const result = await request<{ user?: unknown }>("/auth/me", {
    accessToken,
  });
  if (!isAuthUser(result.user)) {
    throw new AuthApiError(
      "Le serveur a renvoyé un profil incomplet.",
      "INVALID_RESPONSE",
    );
  }
  return result.user;
}

export async function signOut(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  await request<unknown>("/auth/logout", {
    method: "POST",
    accessToken,
    body: { refreshToken },
  });
}

export async function requestPasswordReset(email: string): Promise<void> {
  await request<unknown>("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export async function changePassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await request<unknown>("/auth/change-password", {
    method: "POST",
    accessToken,
    body: { currentPassword, newPassword },
  });
}

export function assertSecureStorageSupported(): void {
  assertNativeSecureStorage();
}
