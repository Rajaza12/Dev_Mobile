import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../features/auth/state/AuthProvider';
import { roleTabs } from '../../features/auth/roleNavigation';
import { Card } from '../../shared/components/Card';
import { useAppTheme } from '../../../styles/theme';

export default function RoleDashboardRoute() {
  const { t } = useTranslation();
  const { session, activeMembership } = useAuth();
  const theme = useAppTheme();

  if (!session || !activeMembership) {
    return null;
  }

  const destinations = roleTabs[activeMembership.role].filter(
    (tab) => tab.route !== 'index' && tab.route !== 'more',
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {t('dashboardWelcome', { name: session.user.fullName })}
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
        {t('dashboardContext', {
          role: t(`role_${activeMembership.role}`),
          school: activeMembership.schoolName,
        })}
      </Text>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        {t('dashboardModules')}
      </Text>
      {destinations.map((destination) => (
        <Card key={destination.route}>
          <View style={styles.destination}>
            <Text style={styles.icon}>{destination.icon}</Text>
            <Text style={[styles.destinationText, { color: theme.colors.text }]}>
              {t(destination.labelKey)}
            </Text>
          </View>
        </Card>
      ))}
      <Text style={[styles.note, { color: theme.colors.muted }]}>
        {t('dashboardNext')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 12,
    padding: 20,
  },
  title: {
    marginTop: 8,
    fontSize: 27,
    fontWeight: '800',
  },
  subtitle: {
    marginBottom: 10,
    fontSize: 15,
    lineHeight: 22,
  },
  sectionTitle: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: '700',
  },
  destination: {
    minHeight: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    fontSize: 18,
  },
  destinationText: {
    fontSize: 15,
    fontWeight: '700',
  },
  note: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 20,
  },
});
