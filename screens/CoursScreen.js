import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Text,
  View,
  StyleSheet,
} from 'react-native';
import BoutonAction from '../components/BoutonAction';
import CarteCours from '../components/CarteCours';
import ChampSaisie from '../components/ChampSaisie';
import { useAppTheme } from '../styles/theme';

export default function CoursScreen({ cours, ajouterCours, supprimerCours }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [nom, setNom] = useState('');
  const [professeur, setProfesseur] = useState('');
  const [coefficient, setCoefficient] = useState('');

  const ajouter = () => {
    const coefficientNombre = Number(coefficient.replace(',', '.'));
    if (!nom.trim() || !professeur.trim() || !coefficient.trim()) {
      Alert.alert('Champs manquants', 'Renseignez le nom, le professeur et le coefficient.');
      return;
    }

    if (
      !Number.isFinite(coefficientNombre) ||
      coefficientNombre < 1 ||
      coefficientNombre > 10
    ) {
      Alert.alert('Coefficient invalide', 'Choisissez un coefficient entre 1 et 10.');
      return;
    }

    ajouterCours({
      id: `crs-${Date.now()}`,
      nom: nom.trim(),
      professeur: professeur.trim(),
      coefficient: coefficientNombre,
    });
    setNom('');
    setProfesseur('');
    setCoefficient('');
  };

  const confirmerSuppression = (matiere) => {
    Alert.alert(
      'Supprimer ce cours ?',
      `Le cours « ${matiere.nom} » et les notes associées seront supprimés.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => supprimerCours(matiere.id),
        },
      ],
    );
  };

  return (
    <FlatList
      style={styles.liste}
      contentContainerStyle={styles.contenu}
      data={cours}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={styles.introduction}>
            Gérez les matières, leurs professeurs et leur coefficient.
          </Text>
          <View style={styles.formulaire}>
            <Text style={styles.titreFormulaire}>Ajouter un cours</Text>
            <ChampSaisie
              label="Nom du cours"
              valeur={nom}
              onChangeText={setNom}
              placeholder="Ex. Développement mobile"
            />
            <ChampSaisie
              label="Professeur"
              valeur={professeur}
              onChangeText={setProfesseur}
              placeholder="Ex. Mme Amrani"
            />
            <ChampSaisie
              label="Coefficient (de 1 à 10)"
              valeur={coefficient}
              onChangeText={setCoefficient}
              placeholder="Ex. 3"
              keyboardType="decimal-pad"
            />
            <BoutonAction titre="Ajouter le cours" onPress={ajouter} />
          </View>
          <Text style={styles.compteur}>
            {cours.length} cours
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <CarteCours
          cours={item}
          onSupprimer={() => confirmerSuppression(item)}
        />
      )}
      ListEmptyComponent={
        <Text style={styles.texteVide}>Aucun cours n’a été ajouté.</Text>
      }
    />
  );
}

const createStyles = (theme) => StyleSheet.create({
  liste: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  contenu: {
    padding: 20,
    paddingBottom: 30,
  },
  introduction: {
    marginBottom: 16,
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  formulaire: {
    marginBottom: 20,
    padding: 16,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  titreFormulaire: {
    marginBottom: 16,
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  compteur: {
    marginBottom: 12,
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  texteVide: {
    padding: 20,
    color: theme.colors.muted,
    textAlign: 'center',
  },
});
