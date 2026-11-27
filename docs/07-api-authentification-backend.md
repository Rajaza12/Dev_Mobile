# Étape 7 — Backend NestJS et API d’authentification

**État :** socle API et flux d’authentification implémentés.  
**Technologies :** NestJS 11, Prisma 6.19, PostgreSQL, JWT HS256, Argon2id.

## 1. Structure du backend

```text
backend/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── auth/          # Authentification, jetons, contrôle d’accès session
│   ├── common/        # Format d’erreur API
│   ├── prisma/        # Client PostgreSQL partagé
│   ├── schools/       # Gestion des établissements
│   ├── students/      # Dossiers et comptes élèves
│   ├── app.module.ts
│   └── main.ts
├── .env.example
├── package.json
└── tsconfig.json
```

Le backend est un monolithe NestJS modulaire. Le client mobile est non fiable :
les rôles et relations dans l’interface ne remplacent pas les contrôles du
serveur. Les prochains modules devront filtrer chaque accès par établissement
et vérifier les liens métier (parent-enfant, enseignant-classe).

## 2. Installation locale

Prérequis : Node.js 20.19+ et PostgreSQL 15+ avec une base de développement
vide. Depuis le dépôt :

```powershell
Copy-Item backend\.env.example backend\.env
```

Dans `backend\.env`, configurez `DATABASE_URL` et deux secrets JWT **distincts**
de 32 caractères aléatoires minimum. Générez-en avec Node :

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Exécutez la commande deux fois, puis copiez chaque valeur dans le secret
correspondant. Ne versionnez jamais `backend\.env`.

```powershell
Set-Location backend
npm install
npm run prisma:generate
npm run prisma:validate
npm run prisma:migrate:dev -- --name init
```

La migration est une opération d’écriture et doit être lancée uniquement sur
une base locale vide ou une base de développement sauvegardée. Aucun accès à
une base réelle n’a été effectué pendant cette étape.

### Créer le premier compte de direction

Renseignez dans `backend\.env` les cinq variables `SEED_SCHOOL_NAME`,
`SEED_SCHOOL_SLUG`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_FULL_NAME` et
`SEED_ADMIN_PASSWORD`. Le mot de passe doit comporter 12 à 128 caractères.
Puis, depuis `backend\` :

```powershell
npm run db:seed
npm run start:dev
```

Le seed ajoute le rôle `SUPER_ADMIN` à tous les établissements existants et ne
modifie pas le mot de passe d’un compte existant. Le super-admin peut ensuite
créer des établissements et des comptes élèves depuis l’application. Ne mettez
pas de mot de passe réel dans l’historique du shell ou dans un fichier versionné.

### Démonstration locale sur téléphone

Pour l’essai sur iPhone, une base PostgreSQL 18 de développement séparée a été
créée sous `%LOCALAPPDATA%\GestionScolaire\postgres18-dev`, sur le port `5433`
et liée uniquement à `127.0.0.1`. Elle ne modifie pas le service PostgreSQL
existant sur le port `5432`. La migration initiale et un compte
`SUPER_ADMIN` de démonstration sont créés dans cette base.

Les paramètres secrets restent dans `backend\.env` et l’adresse du backend
mobile dans `.env` à la racine ; ces fichiers sont ignorés par Git.
L’API de développement écoute sur le port `3000`. Les identifiants initiaux
doivent être configurés via les variables `SEED_ADMIN_*`.
Cette base locale ne doit pas servir à des données scolaires réelles.

Le Wi-Fi Windows doit permettre au téléphone d’atteindre le port `3000`.
N’autorisez les connexions entrantes que sur un réseau de confiance ; ne rendez
pas l’API accessible depuis un réseau Wi-Fi public.

Swagger est servi à `http://localhost:3000/api/docs`. En mode LAN, le client
mobile utilise automatiquement l’hôte privé du serveur Expo avec le port API
`3000`. Le PC et le téléphone doivent être sur le même Wi-Fi. Pour une autre
adresse ou un lancement Expo en tunnel, configurez `EXPO_PUBLIC_API_URL` dans
un `.env` à la racine. Hors développement local, HTTPS est requis par le client.

## 3. Endpoints

Préfixe global : `/api/v1`. Les jetons sont des JWT HS256. Access token par
défaut : 15 minutes ; refresh token par défaut : 30 jours. Le serveur stocke
uniquement le hash SHA-256 du refresh token. Chaque renouvellement fait tourner
le token par comparaison et mise à jour atomique ; la réutilisation d’un ancien
token échoue. La garde vérifie aussi que la session est encore active en base,
ce qui permet une révocation immédiate des access tokens.

| Méthode | Route                   | Auth                | Résultat                                                        |
| ------- | ----------------------- | ------------------- | --------------------------------------------------------------- |
| `POST`  | `/auth/login`           | Non                 | `200` avec `{ accessToken, refreshToken, expiresIn, user }`     |
| `POST`  | `/auth/refresh`         | Non                 | `200` avec les nouveaux jetons                                  |
| `GET`   | `/auth/me`              | Bearer access token | `200` avec `{ user }` et memberships actifs                     |
| `POST`  | `/auth/logout`          | Bearer access token | `204`, révocation de la session courante                        |
| `POST`  | `/auth/forgot-password` | Non                 | `202` avec message générique sans révéler l’existence du compte |
| `POST`  | `/auth/reset-password`  | Non                 | `204`, consomme une seule fois le token de réinitialisation     |
| `POST`  | `/auth/change-password` | Bearer access token | `204`, révoque les autres sessions                              |

Routes de gestion supplémentaires (requièrent un access token et un
`X-School-Id` actif ; les mutations d’établissement sont réservées au
super-admin) :

| Méthode | Route | Résultat |
|---|---|---|
| `GET` | `/schools` | Liste tous les établissements du super-admin |
| `POST` | `/schools` | Crée un établissement et son membership super-admin |
| `GET` | `/students` | Liste les élèves autorisés |
| `POST` | `/students` | Crée dossier et compte `STUDENT` dans une transaction |
| `PATCH` | `/students/:id` | Modifie/désactive le dossier et son compte |

DTO principaux :

- Connexion : `{ email, password }`
- Rafraîchissement : `{ refreshToken }`
- Demande de réinitialisation : `{ email }`
- Consommation du lien : `{ token, newPassword }`
- Changement connecté : `{ currentPassword, newPassword }`

Codes d’erreur communs : `VALIDATION_ERROR` (`400`), `INVALID_CREDENTIALS`
(`401`), `SESSION_EXPIRED` (`401`), `UNAUTHORIZED` (`401`),
`CURRENT_PASSWORD_INVALID` (`400`), `RESET_TOKEN_INVALID` (`400`),
`TOO_MANY_REQUESTS` (`429`) et `INTERNAL_SERVER_ERROR` (`500`). Les erreurs
ont la forme `{ code, message }` et n’exposent pas de stack au client.

Les nouveaux mots de passe exigent 12 à 128 caractères. Argon2id est utilisé
pour les mots de passe ; les liens de réinitialisation sont générés avec 256
bits aléatoires, hashés en base et à usage unique. La demande d’oubli ne révèle
pas l’existence du compte ; les erreurs de livraison sont journalisées sans
changer la réponse générique.

## 4. Sécurité et limites à traiter avant production

- Helmet, CORS par liste d’origines, validation/whitelist stricte des DTO et
  limites globales et par endpoint sont activés.
- Le limiteur NestJS utilise son stockage mémoire par défaut. Pour plusieurs
  instances de production, le remplacer par un stockage partagé et configurer
  correctement le proxy de confiance avant d’utiliser l’adresse IP client.
- Le mode local sans SMTP journalise le lien de réinitialisation pour permettre
  le test. En production, `SMTP_HOST`, `SMTP_USER` et `SMTP_PASSWORD` sont
  requis ; ne jamais déployer le mode sans SMTP.
- Les secrets JWT et le SMTP sont fournis par l’environnement, jamais intégrés
  au dépôt. En production, utilisez un gestionnaire de secrets et faites tourner
  les clés selon une procédure documentée.
- Au moment de cette implémentation, `npm audit` signale encore un avis élevé
  dans `deepmerge-ts` appelé par le CLI Prisma 6.19.x. Il concerne l’outil de
  développement/migration ; npm suggère de forcer Prisma 7, une migration
  majeure qui n’est pas appliquée ici. Réévaluer cet avis avant la production
  et mettre à jour le CLI sur une version corrective compatible ou migrer Prisma
  en suivant son guide officiel. Ne pas déployer le CLI de migration comme
  dépendance d’exécution.
- Le reset par courriel produit un lien `PASSWORD_RESET_URL`. La route mobile
  de saisie du token et du nouveau mot de passe reste à relier dans l’interface ;
  l’endpoint serveur est prêt.
- Le module Élèves est disponible pour les opérations de base. La création
  génère un matricule, un utilisateur `STUDENT` et son membership dans une
  transaction ; l’e-mail doit être unique et le mot de passe initial comporter
  au moins 12 caractères. Désactiver l’élève suspend aussi son compte. Classes,
  présences, notes et paiements ne sont pas implémentés.
- 2FA, audit des connexions échouées, verrouillage de compte et tests contre
  PostgreSQL réel restent à mettre en place avant le pilote.
- Le schéma doit être migré dans une base de développement pour exécuter le
  flux de bout en bout ; les tests actuels n’utilisent pas de compte réel.

## 5. Vérifications

Depuis `backend\` :

```powershell
npm run prisma:validate
npm run build
npm run lint
npm test
```

Les tests unitaires couvrent la forme du contrat de connexion, la persistance
du hash du refresh token, le renouvellement et le rejet d’un replay. L’étape
suivante est Classes/Matières : modèle de gestion, endpoints, permissions et
tests API contre PostgreSQL.
