import React, { useMemo } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useAppTheme } from '../styles/theme';

export default function ChampSaisie({
  label,
  valeur,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  multiline = false,
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.conteneur}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={valeur}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.muted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        style={[styles.champ, multiline && styles.multiligne]}
      />
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  conteneur: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 7,
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  champ: {
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.control,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    fontSize: 15,
  },
  multiligne: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
});
