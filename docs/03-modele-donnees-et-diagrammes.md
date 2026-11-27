# Gestion scolaire — modèle de données et diagrammes

**Version :** 0.1 — étape 3  
**Base cible :** PostgreSQL  
**Source de vérité du modèle :** [schema.prisma](../backend/prisma/schema.prisma)

## 1. Périmètre du modèle

Le schéma Prisma définit les entités de fondation et du MVP : établissements,
comptes et affectations de rôles, années/périodes, classes, élèves et
responsables, inscriptions, affectations pédagogiques, appels, évaluations et
notes, frais/paiements, annonces, appareils push et audit. Les documents
médicaux, contrats du personnel, horaires avancés, devoirs, discipline,
bibliothèque, transport et cantine sont volontairement laissés aux versions
ultérieures.

Le schéma est le modèle logique et physique déclaratif ; il n'y a pas de second
fichier SQL manuel à maintenir en parallèle. Lors de l'initialisation du
backend, générer et versionner les migrations SQL Prisma dans
`backend/prisma/migrations/`, les appliquer en CI et en staging, puis vérifier
le SQL avant production.

Après l'ajout de Prisma aux dépendances du backend et la configuration de
`DATABASE_URL` vers une base de développement, les commandes prévues sont :

```powershell
npx prisma validate --schema backend/prisma/schema.prisma
npx prisma migrate dev --schema backend/prisma/schema.prisma --name init
```

La migration nécessite une base PostgreSQL accessible ; ne pas la lancer contre
la production. À cette étape, le schéma est validé mais aucune base n'est créée
et aucune migration n'est appliquée.

## 2. Vue conceptuelle

```mermaid
erDiagram
  SCHOOL ||--o{ MEMBERSHIP : autorise
  USER ||--o{ MEMBERSHIP : detient
  USER ||--o| STUDENT : compte_eleve
  SCHOOL ||--o{ STUDENT : gere
  STUDENT ||--o{ GUARDIAN_LINK : a
  USER ||--o{ GUARDIAN_LINK : responsable
  SCHOOL ||--o{ SCHOOL_YEAR : organise
  SCHOOL_YEAR ||--o{ SCHOOL_PERIOD : decoupe
  SCHOOL_YEAR ||--o{ SCHOOL_CLASS : contient
  SCHOOL ||--o{ SCHOOL_CLASS : gere
  LEVEL ||--o{ SCHOOL_CLASS : classe
  STUDENT ||--o{ ENROLLMENT : inscrit
  SCHOOL_CLASS ||--o{ ENROLLMENT : accueille
  SCHOOL_CLASS ||--o{ TEACHING_ASSIGNMENT : attribue
  USER ||--o{ TEACHING_ASSIGNMENT : enseigne
  SCHOOL_CLASS ||--o{ ATTENDANCE_SESSION : fait_appel
  ATTENDANCE_SESSION ||--o{ ATTENDANCE_RECORD : consigne
  STUDENT ||--o{ ATTENDANCE_RECORD : est_present
  SCHOOL_PERIOD ||--o{ EVALUATION : contient
  EVALUATION ||--o{ GRADE : produit
  STUDENT ||--o{ GRADE : recoit
  SCHOOL_YEAR ||--o{ FEE_SCHEDULE : tarifie
  STUDENT ||--o{ STUDENT_CHARGE : doit
  STUDENT_CHARGE ||--o{ PAYMENT_ALLOCATION : reglee_par
  PAYMENT ||--o{ PAYMENT_ALLOCATION : affecte
  SCHOOL ||--o{ ANNOUNCEMENT : publie
  USER ||--o{ REFRESH_SESSION : ouvre
```

Le diagramme est une vue d'ensemble : types, champs, contraintes uniques et
index sont décrits dans le schéma Prisma.

## 3. Modèle relationnel et règles d'intégrité

### Identité et périmètre

- `School` est la racine d'isolation logique. Un compte `User` peut avoir des
  `Membership` dans plusieurs établissements et cumuler des rôles au sein d'un
  même établissement.
- `MembershipRole` définit les rôles initiaux. Les rôles ne sont pas déduits
  d'une adresse e-mail ni d'un champ transmis par le mobile.
- `Student.userId` est facultatif : le dossier élève peut exister avant la
  création du compte élève. Les responsables sont liés explicitement par
  `GuardianLink`.
- `RefreshSession` conserve le hash du jeton de renouvellement, jamais sa valeur
  utilisable en clair.

### Organisation scolaire

- `SchoolYear` porte les dates civiles et l'année active ; chaque
  `SchoolPeriod` représente un semestre, un trimestre ou une période
  personnalisée.
- Les noms/code des niveaux, matières, élèves et classes sont uniques dans le
  périmètre prévu par leurs contraintes `@@unique`.
- `Enrollment` conserve l'affectation de l'élève à une classe pour une année ;
  une seule inscription annuelle active par élève est représentée par le
  modèle initial.
- `TeachingAssignment` matérialise les classes et matières affectées à un
  enseignant ; l'API doit contrôler cette relation avant toute saisie de note ou
  appel.

### Présences et notes

- Un `AttendanceSession` correspond à un appel d'une classe pour une date ; une
  contrainte unique empêche de créer deux appels équivalents. Ajouter la notion
  de créneau si les appels doivent être différenciés par séance.
- `AttendanceRecord` a un statut contrôlé par enum et un seul enregistrement par
  élève/session.
- Une `Evaluation` fixe la période, le type, le coefficient et le barème.
  `Grade.score` peut être nul pour une absence ou une note non saisie ; le DTO
  doit vérifier `0 <= score <= maxScore`.
- Les moyennes sont calculées à partir des notes publiées et de règles métier
  documentées, pas stockées comme valeur dérivée dans cette première version.

### Finances

- `FeeSchedule` fournit le tarif de référence ; `StudentCharge` matérialise la
  somme due et l'échéance par élève. Elle reste stable même si le tarif modèle
  est modifié par la suite.
- `Payment` est l'encaissement enregistré, avec numéro de reçu unique par
  établissement. `PaymentAllocation` affecte tout ou partie du règlement aux
  charges concernées.
- Montants en `Decimal`, jamais en nombres flottants. La devise est enregistrée
  avec les montants pour éviter les interprétations ambiguës.
- Dans une transaction, l'API vérifie la devise, le montant positif, la somme
  des allocations, l'appartenance de la charge à l'élève et le reliquat restant
  avant d'enregistrer un paiement. Un paiement validé n'est pas supprimé pour
  corriger un écart : prévoir une opération d'annulation/contre-écriture
  auditable avant la mise en production.

### Contraintes multi-établissement à vérifier au backend

Tous les services métier doivent résoudre l'établissement actif à partir de la
session et contrôler l'appartenance de chaque identifiant relié à cet
établissement. Le schéma ajoute des `schoolId`, des index et des contraintes
d'unicité tenant ; il n'impose pas encore des clés étrangères composites pour
chaque relation entre entités. Il faut donc couvrir ce contrôle par des guards,
des services d'accès communs et des tests négatifs avant d'exposer l'API. Une
évolution vers des clés étrangères composites ou une Row-Level Security
PostgreSQL doit être évaluée avant une exploitation multi-tenant à grande
échelle.

Les contrôles suivants ne peuvent pas être exprimés entièrement par des
contraintes Prisma simples et doivent être appliqués dans des transactions
serveur :

1. Cohérence entre l'école du parent et du responsable lié, de l'élève, de la
   classe, de l'année, du cours, de l'appel, de la note et de la charge.
2. Autorisation métier et date/période ouverte pour inscrire, publier une note,
   corriger un appel ou encaisser un paiement.
3. Absence de chevauchement des dates d'années et périodes.
4. Une seule année scolaire courante à la fois par établissement.
5. Charge financière et allocation ne dépassant pas la somme autorisée.

Avant le pilote, décider également de la politique de suppression/anonymisation,
de conservation des audits, du chiffrement des documents et des formalités
locales de protection des données.

## 4. Index et stratégie d'évolution

Les clés primaires sont des UUID ; les index composés ciblent principalement
les lectures usuelles par établissement, période, classe, élève et date. Chaque
nouvelle requête paginée devra être confrontée au plan `EXPLAIN ANALYZE` sur
des volumes représentatifs. Éviter les index sur tous les champs par défaut :
ils ralentissent les écritures et peuvent révéler davantage d'informations.

Pour une évolution de schéma :

1. Modifier le modèle Prisma et créer une migration dédiée.
2. Relire le SQL généré et confirmer le verrouillage/temps d'indisponibilité.
3. Tester migration et retour de sauvegarde sur une copie de staging.
4. Déployer selon un ordre compatible client/serveur ; les changements
   incompatibles se font en étapes (ajout, backfill, bascule, suppression).
5. Ne pas modifier une migration déjà appliquée ; créer une nouvelle migration.

## 5. Diagramme de cas d'utilisation

```mermaid
flowchart LR
  Dir["Directeur"]
  Admin["Administration"]
  Acc["Comptable"]
  Teach["Enseignant"]
  Sup["Surveillant"]
  Parent["Parent"]
  Student["Élève"]
  Auth(["Se connecter"])
  Users(["Gérer utilisateurs et rôles"])
  Students(["Gérer élèves et inscriptions"])
  Classes(["Gérer classes, niveaux et matières"])
  Attendance(["Enregistrer / consulter présences"])
  Grades(["Saisir / publier les notes"])
  Billing(["Gérer frais, paiements et reçus"])
  Announce(["Publier / lire annonces"])
  OwnData(["Consulter données liées"])
  Report(["Consulter rapports"])

  Dir --> Auth
  Dir --> Users
  Dir --> Report
  Admin --> Auth
  Admin --> Students
  Admin --> Classes
  Admin --> Report
  Acc --> Auth
  Acc --> Billing
  Acc --> Report
  Teach --> Auth
  Teach --> Attendance
  Teach --> Grades
  Teach --> Announce
  Sup --> Auth
  Sup --> Attendance
  Parent --> Auth
  Parent --> OwnData
  Parent --> Announce
  Student --> Auth
  Student --> OwnData
  Student --> Announce
```

Les cas du parent et de l'élève sont toujours bornés aux relations et aux
contenus publiés qui les concernent ; le diagramme ne signifie pas un accès
général aux dossiers.

## 6. Diagrammes de séquence

### 6.1 Connexion et renouvellement de session

```mermaid
sequenceDiagram
  actor U as Utilisateur
  participant App as Application mobile
  participant API as API NestJS
  participant DB as PostgreSQL
  participant Secure as SecureStore
  U->>App: Saisit identifiants
  App->>API: POST /auth/login (HTTPS)
  API->>DB: Cherche compte et vérifie hash
  DB-->>API: Compte actif et memberships
  API-->>App: Access token court + refresh token
  App->>Secure: Stocke les secrets de session
  App-->>U: Ouvre la navigation autorisée
  Note over App,API: Le rôle et le périmètre sont revérifiés sur chaque requête
  App->>API: POST /auth/refresh (refresh token)
  API->>DB: Vérifie hash, expiration et révocation
  DB-->>API: Session valide
  API->>DB: Révoque l'ancien et enregistre le nouveau hash
  API-->>App: Nouveaux jetons (rotation)
  App->>Secure: Remplace les jetons
```

### 6.2 Appel et notification du parent

```mermaid
sequenceDiagram
  actor T as Enseignant / surveillant
  participant App as Application mobile
  participant API as API NestJS
  participant DB as PostgreSQL
  participant Push as Service push
  T->>App: Valide l'appel de la classe
  App->>API: POST /attendance/sessions (clé d'idempotence)
  API->>API: Authentifie et vérifie rôle, affectation et école
  API->>DB: Transaction : session + statuts des élèves
  DB-->>API: Enregistrements créés
  API->>DB: Résout responsables liés et appareils autorisés
  API-->>App: Résumé de l'appel enregistré
  API->>Push: Enfile notification sans donnée sensible
  Push-->>API: Accusé technique d'envoi
  App-->>T: Confirmation et erreurs de lignes éventuelles
```

### 6.3 Saisie et publication des notes

```mermaid
sequenceDiagram
  actor T as Enseignant
  participant App as Application mobile
  participant API as API NestJS
  participant DB as PostgreSQL
  participant P as Parent / élève
  T->>App: Saisit notes d'une évaluation
  App->>API: PUT /evaluations/{id}/grades
  API->>API: Vérifie affectation, période et barème
  API->>DB: Transaction : valide puis enregistre les notes
  DB-->>API: Notes persistées
  API-->>App: Résultat par élève
  T->>App: Publie l'évaluation
  App->>API: POST /evaluations/{id}/publish
  API->>DB: Marque la publication et écrit l'audit
  API-->>App: Publication confirmée
  P->>API: GET notes publiées des enfants liés
  API->>DB: Vérifie lien parent/enfant et visibilité
  DB-->>API: Notes publiées autorisées
  API-->>P: Résultats visibles
```

### 6.4 Encaissement d'un paiement

```mermaid
sequenceDiagram
  actor C as Comptable
  participant App as Application mobile
  participant API as API NestJS
  participant DB as PostgreSQL
  C->>App: Choisit élève, charges et montants
  App->>API: POST /payments (clé d'idempotence)
  API->>API: Vérifie rôle, école, devise et montants
  API->>DB: Ouvre transaction
  API->>DB: Verrouille / relit charges et allocations existantes
  DB-->>API: Soldes courants
  API->>API: Vérifie somme allouée et solde disponible
  API->>DB: Crée paiement, allocations et reçu
  API->>DB: Met à jour statuts des charges + audit
  API->>DB: Commit
  DB-->>API: Paiement confirmé
  API-->>App: Numéro de reçu et solde restant
```

Les endpoints du diagramme illustrent les interactions cibles ; leur contrat
REST complet et leurs DTO seront précisés à l'étape backend.

## 7. Diagramme d'activité — traitement d'un appel

```mermaid
flowchart TD
  A([Début]) --> B[Ouvrir l'appel de la classe et de la date]
  B --> C{Utilisateur authentifié ?}
  C -- Non --> X[Retourner 401]
  C -- Oui --> D{Affectation à cette classe ?}
  D -- Non --> Y[Retourner 403 sans révéler les dossiers]
  D -- Oui --> E[Charger la liste d'élèves autorisée]
  E --> F[Saisir statut et justification éventuelle]
  F --> G{Statuts et élèves valides ?}
  G -- Non --> H[Afficher erreurs de validation]
  H --> F
  G -- Oui --> I[Enregistrer la session et les statuts en transaction]
  I --> J{Transaction réussie ?}
  J -- Non --> K[Afficher erreur et proposer réessai sûr]
  J -- Oui --> L[Créer audit et tâche de notification]
  L --> M[Confirmer l'appel]
  M --> N([Fin])
```

## 8. Diagramme de déploiement

```mermaid
flowchart TB
  subgraph Device["Appareil de l'utilisateur"]
    RN["Application Expo / React Native"]
    SS["SecureStore du système"]
    RN --- SS
  end

  subgraph Cloud["Infrastructure cloud — environnements isolés"]
    Edge["TLS / reverse proxy / rate limiting"]
    API["API NestJS (conteneur)"]
    DB[("PostgreSQL privé\nchiffrement + sauvegardes")]
    Object["Stockage objet privé\nURLs signées temporaires"]
    Queue["File de tâches / outbox"]
    Audit["Journal d'audit"]
    Edge --> API
    API --> DB
    API --> Object
    API --> Queue
    API --> Audit
  end

  Provider["Expo Push / FCM / APNs"]
  Stores["Apple App Store / Google Play"]
  RN -->|"HTTPS JSON"| Edge
  Queue --> Provider
  RN -. "jeton push" .-> API
  Stores -. "distribution signée EAS" .-> RN
```

Le diagramme n'engage pas un fournisseur cloud précis. Séparer dev, staging et
production, restreindre le réseau de la base, gérer les secrets hors du dépôt
et tester périodiquement la restauration sont des conditions de mise en service.
