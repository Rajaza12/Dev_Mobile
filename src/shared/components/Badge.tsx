import { Text, View, StyleSheet } from 'react-native';
import { useAppTheme } from '../../../styles/theme';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger';

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
};

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const theme = useAppTheme();
  const palette = {
    neutral: { background: theme.colors.softGreen, foreground: theme.colors.text },
    success: { background: theme.colors.softGreen, foreground: theme.colors.success },
    warning: { background: theme.colors.softGold, foreground: theme.colors.text },
    danger: { background: theme.colors.danger, foreground: theme.colors.onDanger },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <Text style={[styles.label, { color: palette.foreground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    minHeight: 24,
    justifyContent: 'center',
    paddingHorizontal: 9,
    borderRadius: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
