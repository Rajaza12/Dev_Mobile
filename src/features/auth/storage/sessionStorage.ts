import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AuthApiError } from '../api/authApi';
import {
  isAuthTokens,
  type AuthTokens,
} from '../types';

const sessionKey = 'gestion-scolaire.session.v1';

function assertNativePlatform(): void {
  if (Platform.OS === 'web') {
    throw new AuthApiError(
      'La session sécurisée nécessite l’application Android ou iOS.',
      'SECURE_STORAGE_UNAVAILABLE',
    );
  }
}

export async function loadTokens(): Promise<AuthTokens | null> {
  assertNativePlatform();
  const storedValue = await SecureStore.getItemAsync(sessionKey);
  if (storedValue === null) {
    return null;
  }

  let parsedValue: unknown;
  try {
    parsedValue = JSON.parse(storedValue);
  } catch {
    await clearTokens();
    throw new AuthApiError(
      'La session stockée est illisible. Veuillez vous reconnecter.',
      'SESSION_STORAGE_INVALID',
    );
  }

  if (!isAuthTokens(parsedValue)) {
    await clearTokens();
    throw new AuthApiError(
      'La session stockée est invalide. Veuillez vous reconnecter.',
      'SESSION_STORAGE_INVALID',
    );
  }

  return parsedValue;
}

export async function saveTokens(tokens: AuthTokens): Promise<void> {
  assertNativePlatform();
  await SecureStore.setItemAsync(sessionKey, JSON.stringify(tokens));
}

export async function clearTokens(): Promise<void> {
  assertNativePlatform();
  await SecureStore.deleteItemAsync(sessionKey);
}
