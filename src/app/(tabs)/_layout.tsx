import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../features/auth/state/AuthProvider';
import { roleTabs } from '../../features/auth/roleNavigation';
import type { RoleTab } from '../../features/auth/roleNavigation';
import { useAppTheme } from '../../../styles/theme';

const allTabs: RoleTab[] = [
  { route: 'index', labelKey: 'dashboard', icon: '⌂' },
  { route: 'students', labelKey: 'students', icon: '◉' },
  { route: 'classes', labelKey: 'classes', icon: '▤' },
  { route: 'attendance', labelKey: 'attendance', icon: '✓' },
  { route: 'grades', labelKey: 'grades', icon: '★' },
  { route: 'schedule', labelKey: 'schedule', icon: '▦' },
  { route: 'finances', labelKey: 'finances', icon: 'MAD' },
  { route: 'children', labelKey: 'children', icon: '♡' },
  { route: 'more', labelKey: 'more', icon: '•••' },
  { route: 'schools', labelKey: 'schools', icon: '▦' },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  const { activeMembership } = useAuth();
  const theme = useAppTheme();
  const visibleTabs = activeMembership
    ? roleTabs[activeMembership.role]
    : [];
  const visibleRoutes = new Set(visibleTabs.map((tab) => tab.route));

  return (
    <Tabs
      screenOptions={({ route }) => {
        const tab = allTabs.find((item) => item.route === route.name);
        const isVisible = visibleRoutes.has(route.name as RoleTab['route']);

        return {
          title: tab ? t(tab.labelKey) : route.name,
          href: isVisible ? undefined : null,
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.primary,
          headerTitleStyle: { fontWeight: '700' },
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.muted,
          tabBarStyle: {
            minHeight: 60,
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          tabBarIcon: ({ color }) => (
            <Text
              accessible={false}
              style={{ color, fontSize: 18, fontWeight: '700' }}
            >
              {tab?.icon}
            </Text>
          ),
        };
      }}
    >
      {allTabs.map(({ route }) => (
        <Tabs.Screen key={route} name={route} />
      ))}
    </Tabs>
  );
}
