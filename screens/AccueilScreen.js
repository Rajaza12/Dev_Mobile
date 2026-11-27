import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import CarteStatistique from '../components/CarteStatistique';
import CarteInfo from '../components/CarteInfo';
import {
  calculerMoyenneGenerale,
  formaterMoyenne,
} from '../utils/calculNotes';
import { useAppTheme } from '../styles/theme';

export default function AccueilScreen({ etudiants, cours, notes }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const moyenne = calculerMoyenneGenerale(etudiants, cours, notes);

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={styles.contenu}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.surtitre}>GESTION SCOLAIRE</Text>
      <Text style={styles.titre}>Bonjour 👋</Text>
      <Text style={styles.introduction}>
        Voici un aperçu de la vie de votre établissement.
      </Text>

      <View style={styles.ligne}>
        <CarteStatistique
          titre="Étudiants"
          valeur={String(etudiants.length)}
          detail="inscrits"
        />
        <CarteStatistique
          titre="Cours"
          valeur={String(cours.length)}
          detail="au programme"
        />
      </View>
      <View style={styles.moyenne}>
        <CarteStatistique
          titre="Moyenne générale"
          valeur={formaterMoyenne(moyenne)}
          detail="calculée à partir des notes saisies"
        />
      </View>

      <Text style={styles.titreSection}>À savoir</Text>
      <CarteInfo
        titre="Un suivi centralisé"
        description="Consultez les étudiants, les cours, les notes et l'emploi du temps depuis les onglets en bas de l'écran."
      />
      <CarteInfo
        titre="Données de démonstration"
        description="Les données sont conservées dans l'état de l'application et sont réinitialisées lorsque vous la relancez."
      />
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
    paddingBottom: 32,
  },
  surtitre: {
    marginTop: 8,
    color: theme.colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  titre: {
    marginTop: 8,
    color: theme.colors.text,
    fontSize: 29,
    fontWeight: '800',
  },
  introduction: {
    marginTop: 6,
    marginBottom: 22,
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  ligne: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  moyenne: {
    marginBottom: 26,
  },
  titreSection: {
    marginBottom: 12,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
});
