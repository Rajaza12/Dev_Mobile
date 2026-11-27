import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../styles/theme';

export default function CarteStatistique({ titre, valeur, detail }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.carte}>
      <Text style={styles.titre}>{titre}</Text>
      <Text style={styles.valeur}>{valeur}</Text>
      <Text style={styles.detail}>{detail}</Text>
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  carte: {
    flex: 1,
    minHeight: 122,
    padding: 15,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  titre: {
    color: theme.colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  valeur: {
    marginTop: 10,
    color: theme.colors.primary,
    fontSize: 27,
    fontWeight: '800',
  },
  detail: {
    marginTop: 4,
    color: theme.colors.muted,
    fontSize: 11,
  },
});
