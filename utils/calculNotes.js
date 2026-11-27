export function calculerMoyenneEtudiant(etudiantId, cours, notes) {
  let totalPondere = 0;
  let totalCoefficients = 0;

  // Une note n'entre dans la moyenne que si elle a été saisie.
  cours.forEach((matiere) => {
    const note = notes[`${etudiantId}_${matiere.id}`];
    if (typeof note === 'number') {
      totalPondere += note * matiere.coefficient;
      totalCoefficients += matiere.coefficient;
    }
  });

  return totalCoefficients === 0 ? null : totalPondere / totalCoefficients;
}

export function calculerMoyenneGenerale(etudiants, cours, notes) {
  let totalPondere = 0;
  let totalCoefficients = 0;

  etudiants.forEach((etudiant) => {
    cours.forEach((matiere) => {
      const note = notes[`${etudiant.id}_${matiere.id}`];
      if (typeof note === 'number') {
        totalPondere += note * matiere.coefficient;
        totalCoefficients += matiere.coefficient;
      }
    });
  });

  return totalCoefficients === 0 ? null : totalPondere / totalCoefficients;
}

export function formaterMoyenne(moyenne) {
  return moyenne === null ? '—' : `${moyenne.toFixed(2)}/20`;
}
