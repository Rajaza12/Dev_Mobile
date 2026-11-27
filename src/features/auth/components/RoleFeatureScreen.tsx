import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../state/AuthProvider';
import { featureRoleAccess } from '../roleNavigation';
import { useAppTheme } from '../../../../styles/theme';

type RoleFeatureScreenProps = {
  feature: string;
};

export function RoleFeatureScreen({ feature }: RoleFeatureScreenProps) {
  const { t } = useTranslation();
  const { activeMembership } = useAuth();
  const theme = useAppTheme();
  const allowedRoles = featureRoleAccess[feature] ?? [];

  if (!activeMembership || !allowedRoles.includes(activeMembership.role)) {
    return <Redirect href="/" />;
  }

  const titleKey = `${feature}Title`;
  const descriptionKey = `${feature}ComingSoon`;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {t(titleKey)}
      </Text>
      <Text style={[styles.description, { color: theme.colors.muted }]}>
        {t(descriptionKey)}
      </Text>
      <Text style={[styles.scope, { color: theme.colors.primary }]}>
        {activeMembership.schoolName} · {t(`role_${activeMembership.role}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  scope: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
