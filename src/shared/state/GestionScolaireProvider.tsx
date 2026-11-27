import { useMemo, useState, type PropsWithChildren } from 'react';
import {
  coursInitiaux,
  etudiantsInitiaux,
  notesInitiales,
} from '../../../data/donneesInitiales';
import {
  GestionScolaireContext,
  type Cours,
  type Etudiant,
} from '../../../context/GestionScolaireContext';

export function GestionScolaireProvider({
  children,
}: PropsWithChildren) {
  const [etudiants, setEtudiants] = useState<Etudiant[]>(etudiantsInitiaux);
  const [cours, setCours] = useState<Cours[]>(coursInitiaux);
  const [notes, setNotes] = useState<Record<string, number>>(notesInitiales);

  const value = useMemo(
    () => ({
      etudiants,
      cours,
      notes,
      ajouterOuModifierEtudiant: (etudiant: Etudiant) => {
        setEtudiants((current) =>
          current.some((item) => item.id === etudiant.id)
            ? current.map((item) => (item.id === etudiant.id ? etudiant : item))
            : [etudiant, ...current],
        );
      },
      supprimerEtudiant: (id: string) => {
        setEtudiants((current) => current.filter((item) => item.id !== id));
        setNotes((current) =>
          Object.fromEntries(
            Object.entries(current).filter(([key]) => !key.startsWith(`${id}_`)),
          ),
        );
      },
      ajouterCours: (nouveauCours: Cours) => {
        setCours((current) => [nouveauCours, ...current]);
      },
      supprimerCours: (id: string) => {
        setCours((current) => current.filter((item) => item.id !== id));
        setNotes((current) =>
          Object.fromEntries(
            Object.entries(current).filter(([key]) => !key.endsWith(`_${id}`)),
          ),
        );
      },
      enregistrerNote: (
        etudiantId: string,
        coursId: string,
        note: number,
      ) => {
        setNotes((current) => ({
          ...current,
          [`${etudiantId}_${coursId}`]: note,
        }));
      },
    }),
    [cours, etudiants, notes],
  );

  return (
    <GestionScolaireContext.Provider value={value}>
      {children}
    </GestionScolaireContext.Provider>
  );
}
