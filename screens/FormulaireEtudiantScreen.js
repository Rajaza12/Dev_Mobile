import React, { useContext, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import ChampSaisie from '../components/ChampSaisie';
import BoutonAction from '../components/BoutonAction';
import { GestionScolaireContext } from '../context/GestionScolaireContext';
import { useAppTheme } from '../styles/theme';

export default function FormulaireEtudiantScreen({
  route,
  navigation,
  onEnregistrer,
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { etudiants } = useContext(GestionScolaireContext);
  const etudiant = etudiants.find(
    (item) => item.id === route.params?.studentId,
  );
  const [nom, setNom] = useState(etudiant?.nom ?? '');
  const [email, setEmail] = useState(etudiant?.email ?? '');
  const [filiere, setFiliere] = useState(etudiant?.filiere ?? '');
  const [annee, setAnnee] = useState(etudiant?.annee ?? '');

  const enregistrer = () => {
    if (!nom.trim() || !email.trim() || !filiere.trim() || !annee.trim()) {
      Alert.alert('Champs manquants', 'Complétez tous les champs avant d’enregistrer.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Adresse invalide', 'Saisissez une adresse e-mail valide.');
      return;
    }

    onEnregistrer({
      id: etudiant?.id ?? `etu-${Date.now()}`,
      nom: nom.trim(),
      email: email.trim(),
      filiere: filiere.trim(),
      annee: annee.trim(),
    });
    navigation.goBack();
  };

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={styles.contenu}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.aide}>
        Saisissez les informations de l’étudiant ci-dessous.
      </Text>
      <ChampSaisie
        label="Nom complet"
        valeur={nom}
        onChangeText={setNom}
        placeholder="Ex. Amina El Fassi"
      />
      <ChampSaisie
        label="Adresse e-mail"
        valeur={email}
        onChangeText={setEmail}
        placeholder="etudiant@exemple.ma"
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <ChampSaisie
        label="Filière"
        valeur={filiere}
        onChangeText={setFiliere}
        placeholder="Ex. 4IIR"
        autoCapitalize="characters"
      />
      <ChampSaisie
        label="Année d'étude"
        valeur={annee}
        onChangeText={setAnnee}
        placeholder="Ex. 4e année"
      />
      <BoutonAction
        titre={etudiant ? 'Enregistrer les modifications' : 'Ajouter l’étudiant'}
        onPress={enregistrer}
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
    paddingBottom: 34,
  },
  aide: {
    marginBottom: 20,
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
});
