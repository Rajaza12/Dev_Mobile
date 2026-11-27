import React, { useMemo } from 'react';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import emploiDuTemps from '../data/emploiDuTemps';
import { useAppTheme } from '../styles/theme';

export default function EmploiDuTempsScreen() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={styles.contenu}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.introduction}>
        Planning hebdomadaire de la filière 4IIR.
      </Text>
      {emploiDuTemps.map((jour) => (
        <View key={jour.jour} style={styles.carteJour}>
          <Text style={styles.jour}>{jour.jour}</Text>
          {jour.cours.map((cours) => (
            <View key={`${jour.jour}-${cours.heure}`} style={styles.ligneCours}>
              <View style={styles.heure}>
                <Text style={styles.texteHeure}>{cours.heure}</Text>
              </View>
              <View style={styles.details}>
                <Text style={styles.nomCours}>{cours.nom}</Text>
                <Text style={styles.salle}>{cours.salle}</Text>
              </View>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const createStyles = (theme) => StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  contenu: {
    padding: 20,
    paddingBottom: 36,
  },
  introduction: {
    marginBottom: 16,
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  carteJour: {
    marginBottom: 12,
    padding: 16,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  jour: {
    marginBottom: 12,
    color: theme.colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  ligneCours: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  heure: {
    width: 102,
    paddingRight: 10,
  },
  texteHeure: {
    color: theme.colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  details: {
    flex: 1,
  },
  nomCours: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  salle: {
    marginTop: 4,
    color: theme.colors.muted,
    fontSize: 12,
  },
});
