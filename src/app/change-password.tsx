import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AuthApiError } from '../features/auth/api/authApi';
import { AuthErrorMessage } from '../features/auth/components/AuthErrorMessage';
import { useAuth } from '../features/auth/state/AuthProvider';
import { Button } from '../shared/components/Button';
import { TextField } from '../shared/components/TextField';
import { useAppTheme } from '../../styles/theme';

export default function ChangePasswordRoute() {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<AuthApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    if (newPassword.length < 12) {
      setError(
        new AuthApiError(t('passwordTooShort'), 'PASSWORD_TOO_SHORT'),
      );
      return;
    }
    if (newPassword !== confirmation) {
      setError(
        new AuthApiError(t('passwordMismatch'), 'PASSWORD_MISMATCH'),
      );
      return;
    }
    if (newPassword === currentPassword) {
      setError(
        new AuthApiError(t('passwordMismatch'), 'PASSWORD_MISMATCH'),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
    } catch (reason) {
      setError(
        reason instanceof AuthApiError
          ? reason
          : new AuthApiError(
              'Une erreur inattendue empêche de poursuivre.',
              'UNEXPECTED_ERROR',
            ),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <TextField
        label={t('currentPassword')}
        value={currentPassword}
        onChangeText={setCurrentPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
      />
      <TextField
        label={t('newPassword')}
        value={newPassword}
        onChangeText={setNewPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <TextField
        label={t('confirmPassword')}
        value={confirmation}
        onChangeText={setConfirmation}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <AuthErrorMessage error={error} />
      <Button
        label={t('changePassword')}
        onPress={() => void submit()}
        loading={isSubmitting}
        disabled={!currentPassword || !newPassword || !confirmation}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 18,
    padding: 24,
  },
});
