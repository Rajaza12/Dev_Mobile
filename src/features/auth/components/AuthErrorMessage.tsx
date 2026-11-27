import { Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AuthApiError } from '../api/authApi';
import { useAppTheme } from '../../../../styles/theme';

type AuthErrorMessageProps = {
  error: AuthApiError | null;
};

const errorTranslationKeys: Record<string, string> = {
  API_NOT_CONFIGURED: 'authApiNotConfigured',
  API_URL_INVALID: 'authApiInvalid',
  API_HTTPS_REQUIRED: 'authApiHttpsRequired',
  NETWORK_ERROR: 'authNetworkError',
  REQUEST_TIMEOUT: 'authTimeout',
  INVALID_RESPONSE: 'authInvalidResponse',
  SECURE_STORAGE_UNAVAILABLE: 'authMobileOnly',
  SESSION_EXPIRED: 'authSessionExpired',
  SESSION_STORAGE_INVALID: 'authStoredSessionInvalid',
  SESSION_STORAGE_CLEAR_FAILED: 'authSessionStorageClearFailed',
  UNEXPECTED_ERROR: 'authUnexpectedError',
  INVALID_CREDENTIALS: 'authInvalidCredentials',
};

export function AuthErrorMessage({ error }: AuthErrorMessageProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  if (!error) {
    return null;
  }

  const translationKey =
    errorTranslationKeys[error.code] ??
    (error.status === 401 || error.status === 403
      ? 'authInvalidCredentials'
      : 'authRequestFailed');

  return (
    <Text
      accessibilityRole="alert"
      style={[styles.error, { color: theme.colors.danger }]}
    >
      {t(translationKey)}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
});
