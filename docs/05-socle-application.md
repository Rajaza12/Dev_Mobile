# Gestion scolaire — socle de l'application mobile

**Version :** 0.1 — étape 5  
**SDK :** Expo SDK 58 · React Native 0.88 · TypeScript strict  
**Routes :** Expo Router dans `src/app/`

## 1. Mise en place

- Expo Router est configuré comme entrée de l'application ; les routes de
  l'application sont dans `src/app/`.
- Les écrans du prototype Élèves, Cours, Notes, Planning et Profil sont
  raccordés à une navigation par onglets et à une route de formulaire.
- Les données de démonstration restent dans un fournisseur partagé en mémoire.
  Ce fournisseur temporaire évite de changer le comportement du prototype avant
  l'introduction d'une API ; il ne constitue pas un stockage persistant.
- TypeScript est configuré en mode `strict`. Les écrans historiques en
  JavaScript restent autorisés pendant la migration progressive ; ils ne sont
  pas encore vérifiés par TypeScript.
- Le thème expose les couleurs et échelles de départ du prototype, un thème
  sombre et un hook de sélection suivant le thème du système.
- i18next et Expo Localization initialisent la langue prise en charge du
  système, avec français par défaut. L'écran « Plus » permet d'essayer les
  libellés de navigation en français, arabe ou anglais.
- Le plugin Expo Localization déclare le support de l'arabe RTL et les langues
  système prises en charge. La direction de base suit la langue active.
- Les composants partagés implémentés sont Button, Card, TextField, Badge,
  Avatar, EmptyState et Skeleton. Les composants de formulaires métier, PDF,
  tableaux, graphiques et sélecteurs de dates seront ajoutés avec leurs modules.

Les écrans issus du prototype affichent encore leurs chaînes françaises ; la
fondation i18n ne signifie donc pas que tout le produit est déjà traduit.
La traduction complète, y compris les validations et les formats locaux, est à
faire écran par écran.

## 2. Démarrer et vérifier

Avec Node/npm et les dépendances installées depuis le dépôt :

```powershell
npm install
npx expo start -c
```

Puis ouvrir avec Android (`a` dans Expo CLI), iOS (`i`, macOS requis pour le
simulateur iOS local), ou web (`w`). Une première vérification reproductible :

```powershell
npm run typecheck
npm run lint
npx expo install --check
npx expo export --platform web
```

Pour les réglages `supportedLocales` intégrés au manifeste natif iOS/Android,
recréer ou mettre à jour le binaire de développement après modification du
plugin ; Expo Go ne reflète pas les modifications de configuration native
personnalisée.

## 3. Erreurs fréquentes

- **Aucune route trouvée :** vérifier que le fichier est sous `src/app/`, que
  son composant est exporté par défaut et que `expo-router` est l'entrée dans
  `package.json`. Relancer avec `npx expo start -c`.
- **Dépendance native incompatible :** installer les modules Expo avec
  `npx expo install <nom-du-module>` puis vérifier `npx expo install --check`.
- **Chemin de route typé non reconnu :** vérifier l'orthographe du fichier et
  son emplacement, relancer Expo pour régénérer les types de routes, puis
  relancer `npm run typecheck`.
- **Changement de configuration langue qui n'apparaît pas dans les réglages
  système :** la déclaration des langues passe par la configuration native ;
  reconstruire le binaire de développement, puis contrôler la langue définie
  pour l'application dans les réglages de l'appareil.
- **Écran historique en français après changement de langue :** les chaînes
  des écrans du prototype restent à extraire dans i18next. Le menu et la barre
  d'onglets sont un premier exemple, pas une traduction globale.

## 4. Limites de cette étape

- Authentification, contrôle d'accès serveur, persistance, API, tests
  automatisés de composants et données hors-ligne ne sont pas encore implémentés.
- Les boutons principaux et composants partagés constituent la base ; DatePicker,
  modal, toast, graphique et listes métier restent à développer avec le besoin
  fonctionnel correspondant.
- La sélection de langue en direct met à jour i18next ; le comportement RTL
  devra être vérifié sur appareils physiques, en particulier le sens des
  icônes, animations, gestes et champs.
- `App.js` et les anciens fichiers d'orchestration React Navigation sont encore
  présents comme code historique non utilisé par l'entrée Expo Router. La
  migration ne retire pas encore tout le code de compatibilité.

## 5. Références Expo

- [Référence SDK Expo 58](https://docs.expo.dev/versions/v58.0.0/)
- [Référence Expo Router SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/router/)
- [Installation Expo Router dans un projet existant](https://docs.expo.dev/router/installation/)
- [Référence Expo Localization SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/localization/)
- [Guide de localisation Expo](https://docs.expo.dev/guides/localization/)
