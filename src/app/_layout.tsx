import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useColorScheme, View } from 'react-native';
import '../shared/i18n';
import { AuthLoadingScreen } from '../features/auth/components/AuthLoadingScreen';
import { AuthProvider, useAuth } from '../features/auth/state/AuthProvider';
import { GestionScolaireProvider } from '../shared/state/GestionScolaireProvider';
import { useAppTheme } from '../../styles/theme';

function RootNavigator() {
  const { t, i18n } = useTranslation();
  const { isLoading, session } = useAuth();
  const colorScheme = useColorScheme();
  const theme = useAppTheme();

  if (isLoading) {
    return <AuthLoadingScreen />;
  }

  return (
    <View
      style={{
        flex: 1,
        direction: i18n.dir(i18n.language),
        backgroundColor: theme.colors.background,
      }}
    >
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.primary,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(session)}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="courses" options={{ title: t('classesTitle') }} />
          <Stack.Screen name="profile" options={{ title: t('accountTitle') }} />
          <Stack.Screen
            name="change-password"
            options={{ title: t('changePassword') }}
          />
          <Stack.Screen
            name="student-form"
            options={{
              presentation: 'modal',
              title: t('students'),
            }}
          />
        </Stack.Protected>
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <GestionScolaireProvider>
        <RootNavigator />
      </GestionScolaireProvider>
    </AuthProvider>
  );
}
