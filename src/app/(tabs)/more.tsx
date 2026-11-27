import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../../shared/i18n';
import { AuthErrorMessage } from '../../features/auth/components/AuthErrorMessage';
import { AuthApiError } from '../../features/auth/api/authApi';
import { roleLabelKeys } from '../../features/auth/roleNavigation';
import { useAuth } from '../../features/auth/state/AuthProvider';
import { useAppTheme } from '../../../styles/theme';

const languages = [
  { code: 'fr', labelKey: 'languageFrench' },
  { code: 'ar', labelKey: 'languageArabic' },
  { code: 'en', labelKey: 'languageEnglish' },
] as const;

export default function MoreRoute() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useAppTheme();
  const {
    session,
    activeMembership,
    selectMembership,
    signOut,
  } = useAuth();
  const [logoutError, setLogoutError] = useState<AuthApiError | null>(null);

  const handleSignOut = async () => {
    setLogoutError(null);
    try {
      await signOut();
    } catch (error) {
      setLogoutError(
        error instanceof AuthApiError
          ? error
          : new AuthApiError(
              'Impossible de fermer la session sur le serveur.',
              'NETWORK_ERROR',
            ),
      );
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/profile')}
        style={StyleSheet.flatten([
          styles.link,
          { backgroundColor: theme.colors.surface },
        ])}
      >
        <Text style={{ color: theme.colors.text }}>{t('account')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/change-password')}
        style={StyleSheet.flatten([
          styles.link,
          { backgroundColor: theme.colors.surface },
        ])}
      >
        <Text style={{ color: theme.colors.text }}>{t('changePassword')}</Text>
      </Pressable>
      {activeMembership?.role === 'SUPER_ADMIN' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/schools')}
          style={StyleSheet.flatten([
            styles.link,
            { backgroundColor: theme.colors.surface },
          ])}
        >
          <Text style={{ color: theme.colors.text }}>{t('schoolsManage')}</Text>
        </Pressable>
      ) : null}

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          {t('switchSchoolRole')}
        </Text>
        {session?.user.memberships.map((membership) => {
          const selected = membership.id === activeMembership?.id;

          return (
            <Pressable
              key={membership.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                selectMembership(membership.id);
              }}
              style={StyleSheet.flatten([
                styles.membership,
                {
                  backgroundColor: selected
                    ? theme.colors.softGreen
                    : theme.colors.surface,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ])}
            >
              <Text style={{ color: theme.colors.text }}>
                {membership.schoolName} · {t(roleLabelKeys[membership.role])}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          {t('language')}
        </Text>
        <View style={styles.languages}>
          {languages.map(({ code, labelKey }) => {
            const selected = i18n.language === code;

            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  void i18n.changeLanguage(code);
                }}
                style={StyleSheet.flatten([
                  styles.language,
                  {
                    backgroundColor: selected
                      ? theme.colors.primary
                      : theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ])}
              >
                <Text
                  style={{
                    color: selected
                      ? theme.colors.onPrimary
                      : theme.colors.text,
                  }}
                >
                  {t(labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <AuthErrorMessage error={logoutError} />
      <Pressable
        accessibilityRole="button"
        onPress={() => void handleSignOut()}
        style={StyleSheet.flatten([
          styles.link,
          { backgroundColor: theme.colors.softDanger },
        ])}
      >
        <Text style={{ color: theme.colors.danger }}>{t('signOut')}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
  link: {
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  section: {
    gap: 10,
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  membership: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  languages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  language: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
});
