import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../features/auth/state/AuthProvider';
import { Card } from '../shared/components/Card';
import { Avatar } from '../shared/components/Avatar';
import { useAppTheme } from '../../styles/theme';

export default function ProfileRoute() {
  const { t } = useTranslation();
  const { session, activeMembership } = useAuth();
  const theme = useAppTheme();
  if (!session || !activeMembership) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <Card>
        <View style={styles.identity}>
          <Avatar name={session.user.fullName} size={64} />
          <View style={styles.details}>
            <Text style={[styles.name, { color: theme.colors.text }]}>
              {session.user.fullName}
            </Text>
            <Text style={{ color: theme.colors.muted }}>
              {session.user.email}
            </Text>
          </View>
        </View>
      </Card>
      <Card>
        <Text style={[styles.label, { color: theme.colors.muted }]}>
          {t('accountSchool')}
        </Text>
        <Text style={[styles.value, { color: theme.colors.text }]}>
          {activeMembership.schoolName}
        </Text>
        <Text style={[styles.label, { color: theme.colors.muted }]}>
          {t('accountRole')}
        </Text>
        <Text style={[styles.value, { color: theme.colors.text }]}>
          {t(`role_${activeMembership.role}`)}
        </Text>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 12,
    padding: 20,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  details: {
    flex: 1,
    gap: 5,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
  },
  label: {
    marginBottom: 4,
    fontSize: 13,
  },
  value: {
    marginBottom: 14,
    fontSize: 15,
    fontWeight: '700',
  },
});
