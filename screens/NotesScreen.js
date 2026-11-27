import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import BoutonAction from '../components/BoutonAction';
import {
  calculerMoyenneEtudiant,
  formaterMoyenne,
} from '../utils/calculNotes';
import { useAppTheme } from '../styles/theme';

export default function NotesScreen({
  etudiants,
  cours,
  notes,
  enregistrerNote,
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [etudiantId, setEtudiantId] = useState(etudiants[0]?.id ?? null);
  const [coursId, setCoursId] = useState(cours[0]?.id ?? null);
  const [valeur, setValeur] = useState('');
  const etudiantActuel =
    etudiants.find((item) => item.id === etudiantId) ?? etudiants[0];
  const coursActuel = cours.find((item) => item.id === coursId) ?? cours[0];
  const noteActuelle =
    etudiantActuel && coursActuel
      ? notes[`${etudiantActuel.id}_${coursActuel.id}`]
      : undefined;

  // Le champ suit l'étudiant et le cours actuellement sélectionnés.
  useEffect(() => {
    setValeur(noteActuelle === undefined ? '' : String(noteActuelle));
  }, [etudiantActuel?.id, coursActuel?.id, noteActuelle]);

  const enregistrer = () => {
    const noteNombre = Number(valeur.replace(',', '.'));
    if (!etudiantActuel || !coursActuel) {
      Alert.alert('Sélection manquante', 'Ajoutez un étudiant et un cours avant de saisir une note.');
      return;
    }

    if (!valeur.trim() || !Number.isFinite(noteNombre) || noteNombre < 0 || noteNombre > 20) {
      Alert.alert('Note invalide', 'Saisissez une note comprise entre 0 et 20.');
      return;
    }

    enregistrerNote(etudiantActuel.id, coursActuel.id, noteNombre);
    Alert.alert('Note enregistrée', `${noteNombre}/20 a été enregistrée.`);
  };

  return (
    <ScrollView
      style={styles.ecran}
      contentContainerStyle={styles.contenu}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.introduction}>
        Choisissez un étudiant et un cours pour saisir ou corriger sa note.
      </Text>

      <Text style={styles.labelSection}>Étudiant</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.ligneChoix}>
          {etudiants.map((etudiant) => (
            <TouchableOpacity
              key={etudiant.id}
              activeOpacity={0.8}
              onPress={() => setEtudiantId(etudiant.id)}
              style={[
                styles.puce,
                etudiantActuel?.id === etudiant.id && styles.puceActive,
              ]}
            >
              <Text
                style={[
                  styles.textePuce,
                  etudiantActuel?.id === etudiant.id && styles.textePuceActive,
                ]}
              >
                {etudiant.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.labelSection}>Cours</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.ligneChoix}>
          {cours.map((matiere) => (
            <TouchableOpacity
              key={matiere.id}
              activeOpacity={0.8}
              onPress={() => setCoursId(matiere.id)}
              style={[
                styles.puce,
                coursActuel?.id === matiere.id && styles.puceActive,
              ]}
            >
              <Text
                style={[
                  styles.textePuce,
                  coursActuel?.id === matiere.id && styles.textePuceActive,
                ]}
              >
                {matiere.nom}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.formulaire}>
        <Text style={styles.labelChamp}>Note sur 20</Text>
        <TextInput
          value={valeur}
          onChangeText={setValeur}
          placeholder="Ex. 15,5"
          placeholderTextColor={theme.colors.muted}
          keyboardType="decimal-pad"
          style={styles.champNote}
        />
        <Text style={styles.aide}>
          Coefficient du cours : {coursActuel?.coefficient ?? '—'}
        </Text>
        <BoutonAction
          titre="Enregistrer la note"
          onPress={enregistrer}
          style={styles.bouton}
        />
      </View>

      {etudiantActuel ? (
        <View>
          <Text style={styles.titreMoyenne}>Moyenne de {etudiantActuel.nom}</Text>
          <Text style={styles.valeurMoyenne}>
            {formaterMoyenne(
              calculerMoyenneEtudiant(etudiantActuel.id, cours, notes),
            )}
          </Text>
          {cours.map((matiere) => {
            const note = notes[`${etudiantActuel.id}_${matiere.id}`];
            return (
              <View key={matiere.id} style={styles.ligneNote}>
                <Text style={styles.nomCours}>{matiere.nom}</Text>
                <Text style={styles.noteCours}>
                  {note === undefined ? 'Non saisie' : `${note}/20`}
                </Text>
              </View>
            );
          })}
        </View>
      ) : (
        <Text style={styles.vide}>
          Ajoutez un étudiant et un cours pour commencer la saisie des notes.
        </Text>
      )}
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
    marginBottom: 18,
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  labelSection: {
    marginTop: 8,
    marginBottom: 10,
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  ligneChoix: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 8,
  },
  puce: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  puceActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  textePuce: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  textePuceActive: {
    color: theme.colors.surface,
  },
  formulaire: {
    marginTop: 14,
    marginBottom: 24,
    padding: 16,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  labelChamp: {
    marginBottom: 8,
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  champNote: {
    minHeight: 50,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.control,
    backgroundColor: theme.colors.background,
    color: theme.colors.text,
    fontSize: 18,
  },
  aide: {
    marginTop: 8,
    marginBottom: 12,
    color: theme.colors.muted,
    fontSize: 12,
  },
  bouton: {
    marginTop: 4,
  },
  titreMoyenne: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  valeurMoyenne: {
    marginTop: 6,
    marginBottom: 14,
    color: theme.colors.primary,
    fontSize: 24,
    fontWeight: '800',
  },
  ligneNote: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  nomCours: {
    flex: 1,
    paddingRight: 12,
    color: theme.colors.text,
    fontSize: 14,
  },
  noteCours: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  vide: {
    color: theme.colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
});
