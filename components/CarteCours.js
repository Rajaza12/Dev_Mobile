import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import BoutonAction from './BoutonAction';
import { useAppTheme } from '../styles/theme';

export default function CarteCours({ cours, onSupprimer }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.carte}>
      <View style={styles.entete}>
        <View style={styles.infos}>
          <Text style={styles.nom}>{cours.nom}</Text>
          <Text style={styles.professeur}>Professeur : {cours.professeur}</Text>
          <Text style={styles.coefficient}>Coefficient : {cours.coefficient}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeTexte}>COEF. {cours.coefficient}</Text>
        </View>
      </View>
      <BoutonAction
        titre="Supprimer le cours"
        danger
        onPress={onSupprimer}
        style={styles.bouton}
      />
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  carte: {
    padding: 16,
    marginBottom: 12,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infos: {
    flex: 1,
  },
  nom: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  professeur: {
    marginTop: 8,
    color: theme.colors.muted,
    fontSize: 13,
  },
  coefficient: {
    marginTop: 4,
    color: theme.colors.muted,
    fontSize: 13,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: theme.colors.softGold,
  },
  badgeTexte: {
    color: theme.colors.primaryDark,
    fontSize: 10,
    fontWeight: '700',
  },
  bouton: {
    alignSelf: 'flex-start',
    minHeight: 38,
    marginTop: 12,
    paddingVertical: 8,
  },
});
