import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AppNavigation from './navigation/AppNavigation';
import FormulaireEtudiantScreen from './screens/FormulaireEtudiantScreen';
import { GestionScolaireContext } from './context/GestionScolaireContext';
import {
  coursInitiaux,
  etudiantsInitiaux,
  notesInitiales,
} from './data/donneesInitiales';
import theme from './styles/theme';

const Stack = createNativeStackNavigator();

export default function App() {
  // Les données restent en mémoire pendant l'utilisation de l'application.
  const [etudiants, setEtudiants] = useState(etudiantsInitiaux);
  const [cours, setCours] = useState(coursInitiaux);
  const [notes, setNotes] = useState(notesInitiales);

  const ajouterOuModifierEtudiant = (etudiant) => {
    setEtudiants((listeActuelle) => {
      const existe = listeActuelle.some((item) => item.id === etudiant.id);
      return existe
        ? listeActuelle.map((item) =>
            item.id === etudiant.id ? etudiant : item,
          )
        : [etudiant, ...listeActuelle];
    });
  };

  const supprimerEtudiant = (id) => {
    setEtudiants((listeActuelle) =>
      listeActuelle.filter((etudiant) => etudiant.id !== id),
    );
    setNotes((notesActuelles) =>
      Object.fromEntries(
        Object.entries(notesActuelles).filter(
          ([cle]) => !cle.startsWith(`${id}_`),
        ),
      ),
    );
  };

  const ajouterCours = (nouveauCours) => {
    setCours((listeActuelle) => [nouveauCours, ...listeActuelle]);
  };

  const supprimerCours = (id) => {
    setCours((listeActuelle) =>
      listeActuelle.filter((item) => item.id !== id),
    );
    setNotes((notesActuelles) =>
      Object.fromEntries(
        Object.entries(notesActuelles).filter(
          ([cle]) => !cle.endsWith(`_${id}`),
        ),
      ),
    );
  };

  const enregistrerNote = (etudiantId, coursId, note) => {
    setNotes((notesActuelles) => ({
      ...notesActuelles,
      [`${etudiantId}_${coursId}`]: note,
    }));
  };

  const valeurContexte = {
    etudiants,
    cours,
    notes,
    ajouterOuModifierEtudiant,
    supprimerEtudiant,
    ajouterCours,
    supprimerCours,
    enregistrerNote,
  };

  return (
    <GestionScolaireContext.Provider value={valeurContexte}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.surface },
            headerTintColor: theme.colors.primary,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          <Stack.Screen
            name="Application"
            component={AppNavigation}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="FormulaireEtudiant"
            options={({ route }) => ({
              title: route.params?.studentId
                ? 'Modifier un étudiant'
                : 'Nouvel étudiant',
            })}
          >
            {(props) => (
              <FormulaireEtudiantScreen
                {...props}
                onEnregistrer={ajouterOuModifierEtudiant}
              />
            )}
          </Stack.Screen>
        </Stack.Navigator>
      </NavigationContainer>
    </GestionScolaireContext.Provider>
  );
}
