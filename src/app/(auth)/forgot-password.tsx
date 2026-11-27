import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../../shared/components/Button';
import { TextField } from '../../shared/components/TextField';
import { AuthErrorMessage } from '../../features/auth/components/AuthErrorMessage';
import {
  AuthApiError,
  requestPasswordReset,
} from '../../features/auth/api/authApi';
import { useAppTheme } from '../../../styles/theme';

export default function ForgotPasswordRoute() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useAppTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<AuthApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  const submit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setRequestSent(true);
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
      <View style={styles.form}>
        <Text style={[styles.description, { color: theme.colors.text }]}>
          {requestSent ? t('resetRequestSent') : t('forgotPasswordText')}
        </Text>
        {!requestSent ? (
          <>
            <TextField
              label={t('email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <AuthErrorMessage error={error} />
            <Button
              label={t('sendResetLink')}
              onPress={() => void submit()}
              loading={isSubmitting}
              disabled={!email.trim()}
            />
          </>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/(auth)/sign-in')}
          style={styles.link}
        >
          <Text style={[styles.linkText, { color: theme.colors.primary }]}>
            {t('backToSignIn')}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  form: {
    gap: 18,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 23,
  },
  link: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
