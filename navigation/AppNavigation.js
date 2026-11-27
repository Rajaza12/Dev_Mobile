import React, { useContext } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { GestionScolaireContext } from '../context/GestionScolaireContext';
import AccueilScreen from '../screens/AccueilScreen';
import CoursScreen from '../screens/CoursScreen';
import EmploiDuTempsScreen from '../screens/EmploiDuTempsScreen';
import EtudiantsScreen from '../screens/EtudiantsScreen';
import NotesScreen from '../screens/NotesScreen';
import ProfilScreen from '../screens/ProfilScreen';
import theme from '../styles/theme';

const Tab = createBottomTabNavigator();

const icones = {
  Accueil: '⌂',
  Etudiants: '◉',
  Cours: '▤',
  Notes: '★',
  Planning: '▦',
  Profil: '●',
};

export default function AppNavigation() {
  const donnees = useContext(GestionScolaireContext);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.primary,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.muted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          paddingTop: 5,
          height: 62,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        tabBarIcon: ({ color }) => (
          <TextIcone color={color} symbole={icones[route.name]} />
        ),
      })}
    >
      <Tab.Screen
        name="Accueil"
        options={{ title: 'Tableau de bord' }}
      >
        {(props) => <AccueilScreen {...props} {...donnees} />}
      </Tab.Screen>
      <Tab.Screen
        name="Etudiants"
        options={{ title: 'Étudiants' }}
      >
        {(props) => <EtudiantsScreen {...props} {...donnees} />}
      </Tab.Screen>
      <Tab.Screen
        name="Cours"
        options={{ title: 'Cours' }}
      >
        {(props) => <CoursScreen {...props} {...donnees} />}
      </Tab.Screen>
      <Tab.Screen
        name="Notes"
        options={{ title: 'Notes' }}
      >
        {(props) => <NotesScreen {...props} {...donnees} />}
      </Tab.Screen>
      <Tab.Screen
        name="Planning"
        options={{ title: 'Emploi du temps' }}
        component={EmploiDuTempsScreen}
      />
      <Tab.Screen
        name="Profil"
        options={{ title: 'Mon profil' }}
        component={ProfilScreen}
      />
    </Tab.Navigator>
  );
}

function TextIcone({ color, symbole }) {
  return <Text style={{ color, fontSize: 18, fontWeight: '700' }}>{symbole}</Text>;
}
