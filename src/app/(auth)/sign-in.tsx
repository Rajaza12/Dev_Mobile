import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../../shared/components/Button';
import { TextField } from '../../shared/components/TextField';
import { AuthErrorMessage } from '../../features/auth/components/AuthErrorMessage';
import { useAuth } from '../../features/auth/state/AuthProvider';
import { AuthApiError } from '../../features/auth/api/authApi';
import { useAppTheme } from '../../../styles/theme';

export default function SignInRoute() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useAppTheme();
  const { signIn, authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<AuthApiError | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signIn(email.trim(), password);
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
        <Text style={[styles.brand, { color: theme.colors.primary }]}>
          {t('appName')}
        </Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {t('signInTitle')}
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
          {t('signInSubtitle')}
        </Text>

        <TextField
          label={t('email')}
          value={email}
          onChangeText={setEmail}
          placeholder="nom@etablissement.ma"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <TextField
          label={t('password')}
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={() => void submit()}
        />

        <AuthErrorMessage error={error ?? authError} />
        {Platform.OS === 'web' ? (
          <Text style={[styles.notice, { color: theme.colors.muted }]}>
            {t('authMobileNotice')}
          </Text>
        ) : null}
        <Button
          label={t('signIn')}
          onPress={() => void submit()}
          loading={isSubmitting}
          disabled={Platform.OS === 'web' || !email.trim() || !password}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(auth)/forgot-password')}
          style={styles.link}
        >
          <Text style={[styles.linkText, { color: theme.colors.primary }]}>
            {t('forgotPassword')}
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
  brand: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    marginTop: 4,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: -10,
    marginBottom: 8,
    fontSize: 15,
    lineHeight: 22,
  },
  notice: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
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
