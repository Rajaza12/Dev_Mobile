# Gestion scolaire — architecture globale

**Version :** 0.1 — proposition d'architecture  
**Périmètre :** étape 2  
**Contexte constaté :** Expo SDK 58, JavaScript, React Navigation et données en
mémoire dans le prototype actuel

## 1. Décisions techniques proposées

| Sujet | Choix | Pourquoi |
|---|---|---|
| Application mobile | Expo + React Native + TypeScript strict | Partage d'une base Android/iOS et typage des contrats métier. Migration progressive depuis le prototype. |
| Navigation | Expo Router | Routage par fichiers adapté à Expo, groupes de routes pour séparer les parcours authentifiés et les rôles, liens profonds cohérents. Le dépôt actuel utilise React Navigation directement ; la migration doit être explicite et conserver les parcours existants utiles. |
| État serveur | TanStack Query | Cache, invalidation, retry maîtrisé et état réseau pour les réponses de l'API. Il ne remplace pas l'autorisation backend. |
| État d'interface | Zustand, limité aux préférences et états transversaux locaux | Évite de recopier les entités serveur dans un store global. |
| Formulaires | React Hook Form + Zod | Validation de saisie réutilisable ; les mêmes règles importantes doivent aussi être appliquées par l'API. |
| API | NestJS, REST versionnée, OpenAPI/Swagger | Modules structurés, validation DTO, guards et documentation contractuelle adaptés à une API métier avec rôles. |
| Données | PostgreSQL + Prisma | Contraintes relationnelles et transactions utiles pour inscriptions, notes, paiements et isolation multi-établissement ; migrations typées et reproductibles. |
| Fichiers | Stockage objet privé compatible S3, URL signées à durée courte | Sépare les fichiers des enregistrements métier et évite les accès publics aux documents d'élèves. |
| Notifications | Expo Notifications avec FCM/APNs en livraison | Unifie l'intégration mobile ; les notifications sont des messages de confort, jamais une preuve d'autorisation ou de remise juridique. |
| Langues | i18next et gestion de direction LTR/RTL | Centralise les chaînes et permet d'appliquer la direction de lecture au niveau de l'interface. |
| Déploiement mobile | EAS Build/Submit, profils dev/preview/prod | Builds Android/iOS reproductibles sans maintenir immédiatement des projets natifs personnalisés. |

### Backend retenu : NestJS + PostgreSQL + Prisma

Pour une application scolaire multi-rôle, des relations parent-enfant,
enseignant-classe, des paiements et des règles d'accès complexes, une base
relationnelle transactionnelle et un serveur contrôlé par l'équipe sont les
meilleurs compromis. NestJS permet d'organiser les fonctionnalités et leurs
guards/DTO sans dépendre d'autorisations client. Prisma rend le schéma et les
migrations explicites.

Supabase peut accélérer un prototype avec PostgreSQL, stockage et services
gérés, mais il faut malgré tout concevoir, tester et auditer correctement
l'isolation par établissement et les politiques d'accès. Firebase simplifie
certains flux temps réel mais son modèle documentaire est moins naturel pour
les relations et transactions financières décrites. Ces deux options restent
possibles si le délai ou l'équipe changent ; elles ne sont pas retenues pour
la première architecture cible.

## 2. Architecture logique

```mermaid
flowchart LR
  subgraph Mobile["Application Expo — Android / iOS"]
    UI["Routes Expo Router et écrans"]
    Features["Fonctionnalités métier"]
    Query["TanStack Query"]
    Local["Zustand : préférences UI seulement"]
    Secure["SecureStore : secrets de session"]
    UI --> Features
    Features --> Query
    Features --> Local
    Query --> Secure
  end

  subgraph Backend["API NestJS — monolithe modulaire"]
    Auth["Auth et sessions"]
    Access["RBAC et périmètre établissement"]
    School["Élèves, classes, périodes"]
    Attendance["Présences et justificatifs"]
    Grades["Évaluations et notes"]
    Billing["Frais, paiements, reçus"]
    Notify["Annonces et notifications"]
    Audit["Audit"]
    Auth --> Access
    Access --> School
    Access --> Attendance
    Access --> Grades
    Access --> Billing
    Notify --> Audit
  end

  Query -->|"HTTPS / JSON, REST v1"| Auth
  School --> DB[("PostgreSQL")]
  Attendance --> DB
  Grades --> DB
  Billing --> DB
  Audit --> DB
  Notify --> Push["Expo Push / FCM / APNs"]
  Features -->|"URL signée courte"| Files[("Stockage objet privé")]
```

Le backend commence comme un **monolithe modulaire** : déploiement et
transactions plus simples qu'un ensemble de microservices. Les modules
partagent le modèle d'identité et les règles de périmètre, mais doivent exposer
des services et contrats internes clairs. Une extraction future n'est justifiée
que par des limites mesurées de charge ou d'organisation.

## 3. Structure cible des dossiers

La structure est une cible à introduire progressivement. Les routes restent
dans `src/app/` ; les composants et la logique métier restent en dehors des
routes.

```text
gestion-scolaire/
├── src/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── (auth)/
│   │   │   ├── sign-in.tsx
│   │   │   └── forgot-password.tsx
│   │   └── (app)/
│   │       ├── _layout.tsx
│   │       ├── (direction)/
│   │       ├── (administration)/
│   │       ├── (comptabilite)/
│   │       ├── (enseignant)/
│   │       ├── (surveillance)/
│   │       ├── (eleve)/
│   │       └── (parent)/
│   ├── features/
│   │   ├── auth/
│   │   ├── students/
│   │   ├── classes/
│   │   ├── attendance/
│   │   ├── grades/
│   │   ├── billing/
│   │   └── announcements/
│   │       ├── api/
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── schemas/
│   │       └── types/
│   ├── shared/
│   │   ├── api/
│   │   ├── components/
│   │   ├── config/
│   │   ├── i18n/
│   │   ├── theme/
│   │   └── utils/
│   └── state/
├── backend/
│   ├── src/
│   │   ├── auth/
│   │   ├── authorization/
│   │   ├── schools/
│   │   ├── students/
│   │   ├── classes/
│   │   ├── attendance/
│   │   ├── grades/
│   │   ├── billing/
│   │   ├── notifications/
│   │   └── audit/
│   └── prisma/
│       ├── schema.prisma
│       └── migrations/
├── docs/
├── .github/workflows/
├── app.json
├── eas.json
└── package.json
```

Un module frontend contient les appels API, schémas de formulaire, types,
composants et hooks propres à sa fonctionnalité. Les routes orchestrent la
composition écran/navigation ; elles ne deviennent pas des dépôts de logique
métier. Côté backend, le module valide, autorise, exécute la règle métier et
accède aux données : le client ne décide jamais de l'accès final.

## 4. Flux de données et responsabilités

1. L'écran appelle le hook de fonctionnalité.
2. TanStack Query appelle un client HTTP commun qui ajoute le jeton d'accès,
   l'identifiant de corrélation et la langue.
3. L'API valide le DTO, authentifie la session, vérifie le rôle **et** le
   périmètre d'établissement/affectation, puis exécute la règle métier.
4. Prisma écrit/lit PostgreSQL ; une opération métier multi-étapes utilise une
   transaction.
5. La réponse est typée et le cache concerné est invalidé. Les erreurs sont
   converties en états UI visibles et non avalées.

Le cache TanStack Query est une copie temporaire de lecture. Il n'est ni le
stockage durable de référence, ni le mécanisme de sécurité. Le mode hors-ligne
transactionnel est exclu du premier socle : ajouter plus tard une file locale
avec identifiant d'opération, clé d'idempotence, statut de synchronisation et
règles de conflit explicites.

## 5. Sécurité et isolation à imposer par conception

- Toutes les requêtes métier portent un `schoolId` déterminé depuis le contexte
  utilisateur autorisé ; le backend ne fait pas confiance à un identifiant
  d'établissement librement envoyé par le mobile.
- Les contrôles parent-enfant et enseignant-classe sont des relations
  persistées et testées au niveau service/API, pas des filtres d'affichage.
- Chaque entité métier est reliée à son établissement ; utiliser des
  contraintes/index adaptés et inclure le périmètre dans les lectures/écritures.
- Jetons d'accès de courte durée ; refresh tokens rotatifs, révocables et
  conservés côté serveur sous forme protégée. Stocker les secrets de session
  dans SecureStore ; ne pas conserver les mots de passe dans le mobile.
- Hash des mots de passe côté serveur avec un algorithme adaptatif moderne
  (Argon2id si compatible avec l'environnement retenu), limitation des tentatives
  et messages de connexion qui ne révèlent pas l'existence d'un compte.
- HTTPS uniquement ; fichiers non publics avec URL signées temporaires ; aucune
  donnée sensible dans les logs, analytics ou notifications visibles sur écran
  verrouillé.
- Journal d'audit restreint et protégé contre l'altération ; sauvegardes
  chiffrées, accès secrets séparé, procédure de restauration testée.
- Tests automatiques de permissions négatives pour chaque fonctionnalité et
  tenant ; une régression d'autorisation bloque la livraison.

L'authentification seule n'assure pas la conformité. Les formalités locales,
l'hébergement et les transferts de données, les durées de conservation, le
consentement et les procédures liées aux mineurs devront être examinés avant
production.

## 6. Environnements et exploitation

- `development` : données synthétiques, secrets locaux non commités.
- `staging` : configuration séparée, comptes de test et validation de bout en
  bout avant publication.
- `production` : accès restreints, secrets gérés hors dépôt, sauvegardes,
  alertes et politique de mise à jour.
- Variables mobiles publiques limitées à la configuration nécessaire à
  l'application ; aucune clé d'administration, secret serveur ou mot de passe
  dans le bundle.
- CI proposée : lint/typecheck/tests sur les changements, vérification de
  migrations backend, build de validation ; publication par workflow protégé.
- Monitoring proposé pour la suite : Sentry pour erreurs/crashs après validation
  de la politique de confidentialité et des données collectées.

## 7. Migration depuis le prototype

Le dépôt actuel utilise `App.js`, React Navigation, un contexte React et des
données initiales locales. Il contient également des changements non committés ;
ils doivent être préservés pendant les prochaines étapes.

1. Garder les écrans utiles comme référence fonctionnelle et établir une base de
   tests/comportements avant de les déplacer.
2. Introduire TypeScript et la configuration Expo Router sans supprimer
   brutalement les écrans existants ; migrer une route à la fois.
3. Remplacer les données en mémoire par des hooks TanStack Query derrière une
   couche API, après définition du contrat serveur.
4. Retirer le contexte métier seulement lorsque les consommateurs ont migré ;
   garder un état local global uniquement pour les préférences UI.
5. Construire et valider Android/iOS à chaque étape de migration.

Ne pas éditer manuellement `ios/` ou `android/` s'ils apparaissent : ils sont
générés par Expo CNG. Toute configuration native devra passer par la
configuration Expo ou un plugin approprié.

## 8. Références de version

- La version déclarée du dépôt est Expo `^58.0.0` ; vérifier le verrouillage
  exact dans `package-lock.json` avant toute mise à niveau ou installation.
- La navigation et les commandes de démarrage devront être recoupées avec la
  documentation Expo SDK 58 au moment de l'étape 5 :
  [Référence Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) et
  [Introduction à Expo Router](https://docs.expo.dev/router/introduction/).
- Le dépôt utilise npm (`package-lock.json`) et non Bun.
