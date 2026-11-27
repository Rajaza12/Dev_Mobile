import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppTheme } from '../../../../styles/theme';

export function AuthLoadingScreen() {
  const { t } = useTranslation();
  const theme = useAppTheme();

  return (
    <View
      accessibilityRole="progressbar"
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={{ color: theme.colors.text }}>{t('authRestoringSession')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
});
