import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../../../styles/theme';

type ButtonProps = PropsWithChildren<{
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'destructive';
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
}>;

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityHint,
}: ButtonProps) {
  const theme = useAppTheme();
  const isDisabled = disabled || loading;
  const backgroundColor = {
    primary: theme.colors.primary,
    secondary: theme.colors.softGreen,
    outline: theme.colors.surface,
    destructive: theme.colors.danger,
  }[variant];
  const foregroundColor =
    variant === 'primary'
      ? theme.colors.onPrimary
      : variant === 'destructive'
        ? theme.colors.onDanger
        : theme.colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor: variant === 'outline' ? theme.colors.border : backgroundColor,
          opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foregroundColor} />
      ) : (
        <Text style={[styles.label, { color: foregroundColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderWidth: 1,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
});
