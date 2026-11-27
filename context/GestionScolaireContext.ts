import { createContext, useContext } from 'react';

export type Etudiant = {
  id: string;
  nom: string;
  email: string;
  filiere: string;
  annee: string;
};

export type Cours = {
  id: string;
  nom: string;
  professeur: string;
  coefficient: number;
};

export type GestionScolaireState = {
  etudiants: Etudiant[];
  cours: Cours[];
  notes: Record<string, number>;
  ajouterOuModifierEtudiant: (etudiant: Etudiant) => void;
  supprimerEtudiant: (id: string) => void;
  ajouterCours: (cours: Cours) => void;
  supprimerCours: (id: string) => void;
  enregistrerNote: (etudiantId: string, coursId: string, note: number) => void;
};

export const GestionScolaireContext =
  createContext<GestionScolaireState | null>(null);

export function useGestionScolaire(): GestionScolaireState {
  const context = useContext(GestionScolaireContext);

  if (!context) {
    throw new Error(
      'useGestionScolaire doit être utilisé dans GestionScolaireProvider.',
    );
  }

  return context;
}
