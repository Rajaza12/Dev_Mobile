import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Text,
  TextInput,
  View,
  StyleSheet,
} from 'react-native';
import CarteEtudiant from '../components/CarteEtudiant';
import BoutonAction from '../components/BoutonAction';
import {
  calculerMoyenneEtudiant,
  formaterMoyenne,
} from '../utils/calculNotes';
import { useAppTheme } from '../styles/theme';

export default function EtudiantsScreen({
  navigation,
  etudiants,
  cours,
  notes,
  supprimerEtudiant,
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [recherche, setRecherche] = useState('');
  // La recherche couvre le nom, l'adresse e-mail et la filière.
  const listeFiltree = etudiants.filter((etudiant) =>
    `${etudiant.nom} ${etudiant.email} ${etudiant.filiere}`
      .toLowerCase()
      .includes(recherche.trim().toLowerCase()),
  );

  const confirmerSuppression = (etudiant) => {
    Alert.alert(
      'Supprimer cet étudiant ?',
      `La fiche de ${etudiant.nom} et ses notes seront supprimées.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => supprimerEtudiant(etudiant.id),
        },
      ],
    );
  };

  return (
    <FlatList
      style={styles.liste}
      contentContainerStyle={styles.contenu}
      data={listeFiltree}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={styles.introduction}>
            Retrouvez et gérez les fiches des étudiants.
          </Text>
          <TextInput
            value={recherche}
            onChangeText={setRecherche}
            placeholder="Rechercher un nom, une filière…"
            placeholderTextColor={theme.colors.muted}
            autoCapitalize="none"
            style={styles.recherche}
          />
          <BoutonAction
            titre="+ Ajouter un étudiant"
            onPress={() =>
              navigation.navigate('FormulaireEtudiant', { studentId: null })
            }
            style={styles.ajouter}
          />
          <Text style={styles.compteur}>
            {listeFiltree.length} étudiant{listeFiltree.length > 1 ? 's' : ''}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <CarteEtudiant
          etudiant={item}
          moyenne={formaterMoyenne(
            calculerMoyenneEtudiant(item.id, cours, notes),
          )}
          onModifier={() =>
            navigation.navigate('FormulaireEtudiant', { studentId: item.id })
          }
          onSupprimer={() => confirmerSuppression(item)}
        />
      )}
      ListEmptyComponent={
        <View style={styles.vide}>
          <Text style={styles.texteVide}>Aucun étudiant trouvé.</Text>
        </View>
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
    marginBottom: 14,
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  recherche: {
    minHeight: 48,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: theme.radius.control,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    fontSize: 14,
  },
  ajouter: {
    marginBottom: 18,
  },
  compteur: {
    marginBottom: 12,
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  vide: {
    padding: 22,
    alignItems: 'center',
  },
  texteVide: {
    color: theme.colors.muted,
    fontSize: 14,
  },
});
