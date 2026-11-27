# Étape 6 — Authentification mobile et navigation par rôle

**Version :** 0.1 — authentification côté application  
**SDK :** Expo SDK 58 · React Native 0.88 · TypeScript strict  
**État :** connexion, API NestJS et comptes par établissement disponibles.

## 1. Fonctionnalités livrées

- Écrans de connexion et de demande de réinitialisation de mot de passe.
- Appels REST typés pour la connexion, la restauration du profil, le
  rafraîchissement et la révocation de session, le changement de mot de passe
  et la demande de réinitialisation.
- Stockage des jetons dans Expo SecureStore sur Android et iOS. La connexion
  est volontairement désactivée sur le web, qui n’utilise pas ce stockage
  natif.
- Restauration de session au démarrage, renouvellement avant expiration et
  fermeture locale après révocation ou expiration définitive.
- Nouvelle tentative périodique en cas d’erreur réseau pendant le
  renouvellement ; une panne réseau temporaire ne supprime pas les jetons.
- Protection des routes et onglets par rôle, et sélection du périmètre
  établissement/membership dans l’écran « Plus ».
- Traductions des nouveaux écrans et messages d’authentification en français,
  anglais et arabe.

Le contrôle des routes est uniquement une protection d’interface. L’API doit
répéter les contrôles d’autorisation sur chaque requête, notamment le lien
parent-enfant, les classes affectées à l’enseignant et l’établissement actif.

## 2. Configuration réseau et API

En développement, Expo SDK 58 fournit l’hôte LAN du serveur Expo. Si Expo est
lancé en mode LAN, l’application utilise automatiquement le backend sur le
port `3000`. Le PC et le téléphone doivent être sur le même réseau Wi-Fi. Le
backend écoute sur `0.0.0.0`; autoriser le port `3000` dans le pare-feu Windows.
Sur iPhone avec Expo Go, autoriser aussi **Réseau local** dans les réglages iOS
pour Expo Go. Une modification de `ios.infoPlist` nécessite un nouveau build
natif et ne change pas les permissions d’Expo Go.

Pour une adresse différente ou un serveur distant, créer `.env` à la racine
(ce fichier est ignoré par Git) et redémarrer Expo :

```env
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

Remplacer l’adresse d’exemple par l’IP LAN réelle du PC (`ipconfig`). Ne pas
utiliser `localhost` sur un téléphone physique : il désignerait le téléphone.
En mode tunnel Expo, l’hôte du tunnel n’est pas celui de l’API locale : définir
explicitement `EXPO_PUBLIC_API_URL` ou lancer Expo en mode LAN. En production,
utiliser une URL HTTPS publique. Cette URL est intégrée au bundle mobile :
n’y placer aucun secret.

Commandes de démarrage et de vérification :

```powershell
npm install
npm run typecheck
npm run lint
npx expo install --check
npx expo start
```

Le backend doit être démarré avant la connexion. Le compte super-admin initial
est créé par le seed backend ; aucun compte factice ou mot de passe par défaut
n’est fourni.

## 3. Contrat API attendu

Préfixe : `/api/v1`. Les dates de validité sont exprimées en secondes avec
`expiresIn`. Les jetons sont transmis au backend dans le corps de la requête
de rafraîchissement et à `/auth/me` et `/auth/logout` via `Authorization:
Bearer <accessToken>`.

| Méthode et route | Corps de requête | Réponse attendue |
|---|---|---|
| `POST /auth/login` | `{ "email": "...", "password": "..." }` | `{ "accessToken": "...", "refreshToken": "...", "expiresIn": 900, "user": { "id": "...", "email": "...", "fullName": "...", "memberships": [{ "id": "...", "schoolId": "...", "schoolName": "...", "role": "TEACHER" }] } }` |
| `POST /auth/refresh` | `{ "refreshToken": "..." }` | `{ "accessToken": "...", "refreshToken": "...", "expiresIn": 900 }` |
| `GET /auth/me` | — | `{ "user": { ... } }` avec le même schéma utilisateur que la connexion |
| `POST /auth/logout` | `{ "refreshToken": "..." }` | Réponse `2xx` sans contenu requis |
| `POST /auth/forgot-password` | `{ "email": "..." }` | Réponse `2xx` sans révéler si l’adresse existe |
| `POST /auth/change-password` | `{ "currentPassword": "...", "newPassword": "..." }` | Réponse `2xx` sans contenu requis |
| `GET /schools` | — | Liste des établissements du super-admin (avec `X-School-Id`) |
| `POST /schools` | `{ "name": "...", "slug": "..." }` | Établissement créé, membership super-admin inclus |
| `POST /students` | `{ "firstName": "...", "lastName": "...", "email": "...", "password": "..." }` | Dossier élève et compte `STUDENT` créés ensemble |

Réponse d’erreur recommandée :

```json
{
  "code": "INVALID_CREDENTIALS",
  "message": "Identifiants invalides."
}
```

Le client affiche des messages localisés. Codes HTTP attendus : `400` pour
entrée invalide, `401` pour identifiants/jetons invalides, `403` pour un
compte interdit, `429` pour limitation de débit et `5xx` pour erreur serveur.
Les détails, DTO NestJS, règles de limitation, rotation/révocation des refresh
tokens et documentation OpenAPI sont implémentés dans le backend.

## 4. Scénarios de test manuel

1. Démarrer l’application Android/iOS avec API absente : la connexion affiche
   une erreur exploitable, sans compte de démonstration.
2. Configurer une API de test : vérifier les champs requis, erreurs `401`,
   ouverture de session valide, nom/établissement et onglets du rôle.
3. Fermer puis relancer l’application : vérifier le rafraîchissement et
   `/auth/me`, et que la session reste restaurée.
4. Simuler une panne réseau lors du rafraîchissement : vérifier que les jetons
   ne sont pas supprimés et qu’une nouvelle tentative est effectuée.
5. Se connecter comme super-admin, créer un établissement puis un élève avec
   son e-mail et son mot de passe initial. Vérifier que le compte élève peut
   ensuite ouvrir une session et que son rôle est `STUDENT`.
6. Vérifier qu’un rôle ne voit que ses routes d’interface ; vérifier côté API
   que les ressources non autorisées restent refusées.
7. Tester mot de passe oublié avec une adresse existante et inconnue ; la
   réponse affichée ne doit pas permettre de les distinguer.
8. Sur le web, vérifier que l’accès est annoncé comme mobile uniquement et que
   la connexion est désactivée.

## 5. Limites et étapes suivantes

- Les modules métier autres que l’authentification, les établissements et les
  élèves restent à connecter à l’API.
- Le flux du lien de réinitialisation dépend du mécanisme à définir côté
  backend. La biométrie et le 2FA ne sont pas inclus dans cette étape.
- SecureStore protège les jetons au repos selon les capacités de la plateforme ;
  il ne remplace ni TLS, ni rotation des jetons, ni contrôle serveur.
- Le stockage local ne conserve pas le rôle actif : le premier membership est
  sélectionné après restauration. Le changement de membership n’est pas encore
  synchronisé au backend.
- Toute opération sensible ou donnée d’élève doit être autorisée par le serveur,
  et non par la visibilité d’un onglet.
