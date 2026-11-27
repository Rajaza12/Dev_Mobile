import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import BoutonAction from './BoutonAction';
import { useAppTheme } from '../styles/theme';

export default function CarteEtudiant({
  etudiant,
  moyenne,
  onModifier,
  onSupprimer,
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.carte}>
      <View style={styles.entete}>
        <View style={styles.avatar}>
          <Text style={styles.initiale}>
            {etudiant.nom.trim().charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.identite}>
          <Text style={styles.nom}>{etudiant.nom}</Text>
          <Text style={styles.detail}>{etudiant.filiere} · {etudiant.annee}</Text>
          <Text style={styles.email}>{etudiant.email}</Text>
        </View>
        <Text style={styles.moyenne}>{moyenne}</Text>
      </View>
      <View style={styles.actions}>
        <BoutonAction
          titre="Modifier"
          secondaire
          onPress={onModifier}
          style={styles.action}
        />
        <BoutonAction
          titre="Supprimer"
          danger
          onPress={onSupprimer}
          style={styles.action}
        />
      </View>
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
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.softGreen,
  },
  initiale: {
    color: theme.colors.primary,
    fontSize: 18,
    fontWeight: '700',
  },
  identite: {
    flex: 1,
  },
  nom: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  detail: {
    marginTop: 3,
    color: theme.colors.primary,
    fontSize: 12,
  },
  email: {
    marginTop: 3,
    color: theme.colors.muted,
    fontSize: 12,
  },
  moyenne: {
    marginLeft: 6,
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  action: {
    flex: 1,
    minHeight: 40,
    paddingVertical: 9,
  },
});
