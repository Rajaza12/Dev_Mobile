# Gestion scolaire — permissions, écrans, navigation et design system

**Version :** 0.1 — étape 4  
**Cible UX :** application mobile Android/iOS, français par défaut, arabe RTL et anglais  
**Référence visuelle existante :** [theme.js](../styles/theme.js) et
[AppNavigation.js](../navigation/AppNavigation.js)

## 1. Modèle de permissions

### Légende

- **A** : administrer/créer/modifier selon les limites détaillées ci-dessous.
- **G** : gérer le module dans le périmètre affecté.
- **S** : saisir ou mettre à jour uniquement les opérations de son rôle.
- **L** : lire les données autorisées ou publiées.
- **—** : aucune permission.

| Domaine | Super Admin | Directeur | Administration | Comptable | Enseignant | Surveillant | Élève | Parent |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Configuration établissement et année | A | G | L | — | — | — | — | — |
| Comptes, rôles et affectations | A | G | G limitée | — | — | — | — | — |
| Dossiers élèves et responsables | A | G | G | L minimale | L affectés | L minimale | L soi | L enfants liés |
| Classes, niveaux et matières | A | G | G | L | L affectées | L affectées | L classe | L enfants |
| Inscriptions et changements de classe | A | G | G | L nécessaire | L classe | L classe | L soi | L enfants |
| Affectations enseignant-classe | A | G | G | — | L soi | L minimale | — | — |
| Présences et justificatifs | A | G | G administrative | L nécessaire | S classes affectées | G classes affectées | L soi | L enfants liés |
| Évaluations et notes | A | G | G publication selon délégation | — | S affectations | — | L publiées | L publiées enfants |
| Frais, échéances et paiements | A | L rapports | L état minimal | G | — | — | L selon politique | L enfants liés |
| Enregistrement d'un paiement | A | L | — | S | — | — | — | — |
| Annonces et notifications | A | G | G selon audience | G audience compta | G classes affectées | G audience permise | L ciblées | L ciblées |
| Audit et rapports | A | G accès accordé | L module limité | L finance | L pédagogique limité | L présence limité | — | — |
| Profil et préférences personnels | — | G assistance auditée | G assistance auditée | G assistance auditée | G soi | G soi | G soi | G soi |

Cette matrice exprime les **capacités maximales** et ne remplace pas les
contrôles relationnels. Tout droit est intersecté avec l'établissement actif et
le périmètre des données :

- **Parent :** lecture des seuls enfants reliés à son compte par une relation
  responsable active. Les notes ne sont visibles qu'après publication.
- **Enseignant :** actions limitées à ses affectations et aux périodes ouvertes.
- **Surveillant :** présence limitée aux classes qui lui sont affectées ; aucun
  accès aux notes ni aux données médicales.
- **Comptable :** accès aux informations minimales nécessaires à l'encaissement
  et au recouvrement, sans notes ni détails de santé.
- **Élève :** uniquement son propre dossier exposé à l'élève et les informations
  publiées qui le concernent.
- **Administration :** accès administratif nécessaire au dossier, sans
  privilège de paiement ou de publication de notes implicite.
- **Directeur :** administration de l'établissement et consultation selon
  délégation ; ses accès sensibles sont audités.
- **Super Admin :** rôle d'exploitation exceptionnel, non utilisé pour le
  travail scolaire quotidien ; accès sensible justifié, journalisé et soumis à
  authentification renforcée.

La matrice doit être implémentée comme des permissions serveur nommées (par
exemple `students.read`, `attendance.write`, `billing.payment.create`) et des
scopes explicites, plutôt qu'avec des comparaisons de chaînes de rôle dispersées
dans les écrans. Les tests API couvrent refus non authentifié (401), refus
authentifié hors permission/périmètre (403, ou 404 si nécessaire pour ne pas
révéler l'existence d'une ressource) et succès dans le bon périmètre.

## 2. Écrans par rôle

Les éléments marqués **MVP** font partie du lancement proposé. Les autres sont
des écrans V2, sauf décision produit ultérieure.

### Accès commun

- Onboarding / choix de langue (MVP, après première installation).
- Connexion, récupération et réinitialisation du mot de passe (MVP).
- Choix d'établissement si le compte en a plusieurs (MVP).
- Profil, langue, préférences de notifications et fermeture de session (MVP).
- Centre d'aide et état réseau / erreur de session.

### Direction / Super Admin

- Tableau de bord établissement : effectifs, présence du jour, alertes et
  résumé financier agrégé (MVP).
- Activité récente et accès rapide aux modules.
- Utilisateurs, rôles et affectations (MVP, réservé aux capacités accordées).
- Structure scolaire et paramètres établissement (MVP).
- Rapports généraux et journaux d'audit autorisés (résumé MVP, approfondi V2).
- Super Admin : console d'exploitation distincte, accès exceptionnel audité.

### Administration / Secrétariat

- Tableau de bord administratif et tâches à compléter (MVP).
- Liste des élèves, recherche, filtres et pagination (MVP).
- Créer / modifier un dossier élève et responsables liés (MVP).
- Inscription / réinscription et classe de l'année (MVP).
- Détail élève : état civil minimal, inscriptions, responsables et historique
  administratif (MVP).
- Niveaux, classes, matières et affectations initiales (MVP selon délégation).
- Documents scannés, certificats et exports avancés (V2).

### Comptabilité

- Tableau de bord : encaissements et montants échus (MVP).
- Recherche d'élève et situation de compte (MVP).
- Échéancier, frais et bourses/remises (MVP : frais et échéances simples).
- Saisie d'encaissement avec répartition sur charges (MVP).
- Confirmation et historique de paiement / reçu (MVP).
- Impayés, relances et rapports financiers (relances et rapports détaillés V2).

### Enseignant

- Tableau de bord : prochain cours, classes et actions à faire (MVP).
- Mes classes et liste d'élèves autorisées (MVP).
- Appel du jour, présence/absence/retard et commentaire (MVP).
- Liste d'évaluations, création et saisie des notes (MVP).
- Prévisualisation et publication des notes (MVP).
- Emploi du temps, devoirs, cahier de textes et messagerie (V2).

### Surveillant

- Tableau de bord de présence (MVP).
- Classes autorisées et appel / retards du jour (MVP).
- Détail d'absence et suivi des justificatifs (MVP, capacité limitée).
- Journal de discipline, incidents, sorties et convocations (V2).

### Élève

- Tableau de bord de l'élève : prochain cours, devoirs et annonces publiés.
- Emploi du temps (V2 si le planning n'est pas compris au lancement).
- Présences et retards personnels selon la politique de l'établissement.
- Notes et moyennes publiées, détails par période (MVP).
- Devoirs, calendrier et documents partagés (V2).

### Parent

- Sélecteur d'enfant lié et tableau de bord par enfant (MVP).
- Résumé des absences et justificatifs (MVP).
- Notes publiées et annonces ciblées (MVP).
- Situation financière et historique des paiements (MVP).
- Déposer un justificatif avec pièce jointe (MVP à confirmer au cadrage API).
- Messagerie, rendez-vous et reçus PDF avancés (V2).

## 3. Navigation mobile

La navigation cible est déclarative avec Expo Router et ses groupes de routes.
L'authentification choisit le périmètre et le rôle actif ; les protections de
route améliorent l'UX mais l'API reste seule responsable d'autoriser les
données. Les rôles multiples sont pris en charge via un sélecteur de contexte
si plusieurs rôles sont actifs.

### Principes d'ergonomie

- Barre d'onglets limitée à **4 ou 5 destinations fréquentes** par parcours ;
  les fonctions secondaires se trouvent dans « Plus » ou un menu accessible.
- L'onglet initial est un tableau de bord adapté au rôle, pas un écran de module
  universel.
- Les actions principales (faire l'appel, saisir une note, encaisser) sont
  accessibles en quelques interactions, et leurs confirmations sont explicites.
- Le contexte sélectionné (établissement, année, classe ou enfant) reste visible
  et est affiché avant les opérations à conséquence.
- Les écrans de détails et de formulaires s'ouvrent en pile ; les filtres et la
  recherche conservent le contexte au retour.

```mermaid
flowchart TD
  Launch["Lancement"] --> Locale["Onboarding / langue"]
  Locale --> Auth["Connexion"]
  Auth --> SelectSchool{"Plusieurs établissements ?"}
  SelectSchool -- Oui --> School["Choisir établissement"]
  SelectSchool -- Non --> Roles{"Rôle autorisé"}
  School --> Roles

  Roles --> Direction["Groupe Direction"]
  Roles --> Admin["Groupe Administration"]
  Roles --> Accounting["Groupe Comptabilité"]
  Roles --> Teacher["Groupe Enseignant"]
  Roles --> Supervisor["Groupe Surveillance"]
  Roles --> Student["Groupe Élève"]
  Roles --> Parent["Groupe Parent"]

  Direction --> Dash["Tableau de bord"]
  Admin --> Dash
  Accounting --> Dash
  Teacher --> Dash
  Supervisor --> Dash
  Student --> Dash
  Parent --> Child["Choisir un enfant lié"] --> Dash

  Dash --> Tabs["Onglets du rôle"]
  Tabs --> Feature["Liste / recherche / filtres"]
  Feature --> Detail["Détail"]
  Detail --> Edit["Action / formulaire"]
  Edit --> Save{"API autorise et valide ?"}
  Save -- Oui --> Done["Confirmation + cache actualisé"]
  Save -- Non --> Error["Erreur lisible + réessai si sûr"]
```

### Onglets indicatifs

| Rôle | Onglets fréquents | Menu secondaire |
|---|---|---|
| Direction | Accueil, Élèves, Présence, Finances, Plus | Classes, rapports, utilisateurs, paramètres, profil |
| Administration | Accueil, Élèves, Classes, Présence, Plus | Documents, annonces, profil |
| Comptable | Accueil, Paiements, Élèves, Impayés, Plus | Reçus, rapports, profil |
| Enseignant | Accueil, Mes classes, Appel, Notes, Plus | Emploi du temps, devoirs, annonces, profil |
| Surveillant | Accueil, Classes, Présence, Incidents, Plus | Justificatifs, profil |
| Élève | Accueil, Planning, Notes, Devoirs, Plus | Annonces, documents, profil |
| Parent | Accueil, Enfants, Présence, Finances, Plus | Notes, annonces, documents, profil |

## 4. Wireframes textuels

### Tableau de bord (structure commune)

```text
┌──────────────────────────────────────┐
│ Bonjour, [prénom]        [cloche]    │
│ [Établissement]  [Année scolaire ▾]  │
├──────────────────────────────────────┤
│ [Contexte : classe / enfant ▾]       │
│                                      │
│ [Statistique 1] [Statistique 2]      │
│ [Statistique 3] [Statistique 4]      │
│                                      │
│ Actions rapides adaptées au rôle     │
│ [Faire l'appel] [Voir les paiements] │
│                                      │
│ Activité récente / prochaines tâches │
├──────────────────────────────────────┤
│ Accueil  Module  Module  Module  Plus│
└──────────────────────────────────────┘
```

Chaque rôle ne voit que ses cartes et raccourcis autorisés. Les statistiques
financières ou scolaires affichées sont agrégées au périmètre de l'utilisateur.

### Liste et détail d'élève

```text
┌──────────────────────────────────────┐
│ ‹ Élèves                  [+ Ajouter]│
│ [Rechercher par nom ou matricule]    │
│ [Classe ▾] [Année ▾] [Filtres]       │
├──────────────────────────────────────┤
│ [Avatar] Nom Prénom        Classe    │
│          Matricule         Statut    │
│ [Avatar] Nom Prénom        Classe    │
│ ...                                  │
└──────────────────────────────────────┘

Détail : identité minimale | inscriptions | responsables | historique
```

Les informations sensibles non nécessaires au rôle ne sont pas incluses dans
la réponse API ni simplement masquées visuellement.

### Appel

```text
┌──────────────────────────────────────┐
│ ‹ Appel        Classe ▾   Date ▾     │
│ 24 élèves       Présents 22 / Abs. 2 │
│ [Tous présents]                      │
├──────────────────────────────────────┤
│ Nom élève       [Présent ▾]          │
│ Nom élève       [Absent ▾] [Motif]   │
│ Nom élève       [Retard ▾]  [minutes]│
├──────────────────────────────────────┤
│ [Enregistrer l'appel]                │
└──────────────────────────────────────┘
```

`Tous présents` est une action de saisie explicite avec annulation possible,
pas une soumission automatique. Les validations de réseau ou conflits indiquent
quelles lignes restent à enregistrer.

## 5. Design system proposé

Le prototype a déjà une palette vert institutionnel / or et des cartes aux
coins arrondis dans [theme.js](../styles/theme.js). La cible conserve cette
direction comme point de départ, à valider avec l'établissement pilote, et
formalise des tokens sémantiques pour le mode sombre, les états et le RTL.

### Tokens de départ

Ces tokens reprennent les valeurs visibles dans le prototype ; ils doivent
être contrastés et validés en accessibilité avant d'être considérés comme la
palette de production.

| Token | Valeur de départ | Usage |
|---|---|---|
| `color.primary` | `#285C4D` | Action principale, onglet sélectionné |
| `color.primaryPressed` | `#1D4539` | État pressé |
| `color.accent` | `#D99A45` | Accent ponctuel, jamais seul indicateur d'état |
| `color.background` | `#F3F6F4` | Fond clair |
| `color.surface` | `#FFFFFF` | Cartes et panneaux |
| `color.text` | `#20332D` | Texte principal |
| `color.textMuted` | `#75837D` | Texte secondaire, vérifier contraste |
| `color.border` | `#E1E8E3` | Séparateurs et bordures |
| `color.danger` | `#B84747` | Erreurs et actions destructives |
| `color.success` | `#36785B` | Confirmation et succès |
| `space.1` à `space.6` | 4, 8, 12, 16, 24, 32 dp | Échelle d'espacement |
| `radius.control` | 11 dp | Boutons et champs |
| `radius.card` | 16 dp | Cartes |
| `touch.min` | 44 dp minimum | Cible tactile interactive |

Le thème sombre utilise les mêmes tokens sémantiques avec des valeurs
spécifiques au thème ; ne pas inverser mécaniquement chaque couleur. Contrôler
le contraste texte/fond, les états désactivés et les éléments interactifs dans
les deux thèmes et avec les préférences système.

### Composants communs

- `Button` : variantes primaire/secondaire/texte/destructive, loading, état
  disabled, libellé accessible et cible tactile suffisante.
- `Input` : label visible, aide, erreur, validation, clavier adapté et prise en
  charge RTL ; ne pas se reposer sur le placeholder comme label.
- `Card`, `Badge`, `Avatar` : styles sémantiques et tailles cohérentes.
- `Screen` / `PageHeader` : safe area, titre, retour, actions et défilement.
- `EmptyState`, `ErrorState`, `Skeleton`, `Toast` : chargement, erreur,
  absence de données et confirmation explicitement différenciés.
- `SearchField`, `FilterChip`, `ListRow` : interactions tactiles et état de
  sélection accessibles.
- `ConfirmDialog` / `BottomSheet` : confirmation pour actions non triviales,
  fermeture cohérente iOS/Android et gestion du clavier.
- `DateField` : affichage localisé avec stockage de dates civiles sans décalage
  UTC inadvertant.
- `StatCard` / `Chart` : résumé textuel accessible, graphiques non uniquement
  colorés et chargement proportionné à l'écran.

### Typographie, langue et accessibilité

- Échelle de texte sémantique : titre d'écran, titre de section, corps,
  secondaire, libellé et chiffre de statistique ; laisser l'accessibilité
  agrandir les textes.
- Utiliser des polices système sauf besoin de marque confirmé ; vérifier les
  polices arabes réellement disponibles pour Android et iOS avant d'en embarquer.
- Les libellés, dates, montants et chiffres sont localisés. Une langue RTL
  change la direction des conteneurs et l'ordre logique ; icônes de lecture
  directionnelle et gestes doivent être vérifiés.
- Associer `accessibilityLabel`, `accessibilityHint` et le rôle sémantique aux
  commandes qui en ont besoin ; annoncer les confirmations et erreurs.
- Ne pas coder uniquement par couleur : ajouter texte, icône ou forme pour
  absent, payé, erreur et statut d'évaluation.

## 6. État de l'existant et critères de sortie

Le prototype comprend une barre d'onglets React Navigation avec Accueil,
Étudiants, Cours, Notes, Planning et Profil, ainsi que Button/Card de base. La
palette de départ est définie dans `styles/theme.js`. Les parcours sont encore
centrés sur la gestion locale des étudiants, des cours et des notes ; les
parcours par rôle de ce document sont une cible, pas des fonctionnalités
actuellement implémentées.

L'étape 4 est considérée validée lorsque :

1. chaque rôle a des écrans d'accueil et destinations définis ;
2. chaque capacité métier est associée à un droit et à un périmètre ;
3. les règles d'accès parent-enfant et enseignant-classe sont explicitement
   testables côté serveur ;
4. le parcours d'appel et les écrans principaux ont des wireframes validés ;
5. les tokens et composants sont validés sur Android, iOS, RTL, tailles de
   texte agrandies et thème sombre avant leur implémentation.
