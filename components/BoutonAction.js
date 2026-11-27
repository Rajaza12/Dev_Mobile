import React, { useMemo } from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAppTheme } from '../styles/theme';

export default function BoutonAction({
  titre,
  onPress,
  secondaire = false,
  danger = false,
  style,
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.bouton,
        secondaire && styles.secondaire,
        danger && styles.danger,
        style,
      ]}
    >
      <Text
        style={[
          styles.texte,
          secondaire && styles.texteSecondaire,
          danger && styles.texteDanger,
        ]}
      >
        {titre}
      </Text>
    </TouchableOpacity>
  );
}

const createStyles = (theme) => StyleSheet.create({
  bouton: {
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: theme.radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
  },
  secondaire: {
    backgroundColor: theme.colors.softGreen,
  },
  danger: {
    backgroundColor: theme.colors.softDanger,
  },
  texte: {
    color: theme.colors.onPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  texteSecondaire: {
    color: theme.colors.primary,
  },
  texteDanger: {
    color: theme.colors.danger,
  },
});
