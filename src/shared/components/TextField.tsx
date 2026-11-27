import { useId } from 'react';
import {
  Text,
  TextInput,
  View,
  StyleSheet,
  type TextInputProps,
} from 'react-native';
import { useAppTheme } from '../../../styles/theme';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  helperText?: string;
};

export function TextField({
  label,
  error,
  helperText,
  accessibilityLabel,
  ...inputProps
}: TextFieldProps) {
  const theme = useAppTheme();
  const inputId = useId();
  const message = error ?? helperText;

  return (
    <View style={styles.container}>
      <Text nativeID={`${inputId}-label`} style={[styles.label, { color: theme.colors.text }]}>
        {label}
      </Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={message}
        aria-labelledby={`${inputId}-label`}
        aria-invalid={Boolean(error)}
        placeholderTextColor={theme.colors.muted}
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.surface,
            borderColor: error ? theme.colors.danger : theme.colors.border,
            color: theme.colors.text,
          },
        ]}
      />
      {message ? (
        <Text
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          style={[
            styles.message,
            { color: error ? theme.colors.danger : theme.colors.muted },
          ]}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 11,
    fontSize: 16,
  },
  message: {
    fontSize: 12,
    lineHeight: 17,
  },
});
