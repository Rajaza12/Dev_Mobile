# Gestion scolaire — cahier des charges, MVP et planning

**Version :** 0.1 — cadrage initial  
**Périmètre :** étapes 1 et 2  
**Cible :** établissements du primaire, du collège et du lycée  
**Pays de référence :** Maroc, avec paramètres configurables par établissement

## 1. Vision et objectifs

Construire une application mobile Android/iOS de gestion scolaire, utilisable par
les équipes d'un établissement, les élèves et leurs parents. Le produit doit
réduire les tâches administratives répétitives et donner à chaque utilisateur
accès uniquement aux informations nécessaires à son rôle et à ses relations
avec l'établissement.

Le produit est multi-établissement dès sa conception : chaque dossier métier
appartient à un établissement et les données de deux établissements ne doivent
jamais être mélangées. Le premier déploiement vise un établissement marocain ;
la devise, les périodes scolaires, les coordonnées, le fuseau horaire et les
paramètres régionaux restent configurables.

### Objectifs mesurables du MVP

- Un utilisateur autorisé peut se connecter et n'accéder qu'aux écrans et
  données accordés à son rôle.
- Le secrétariat peut gérer les élèves, leurs responsables légaux et les
  classes auxquelles ils sont inscrits.
- Un enseignant peut consulter ses classes, faire l'appel et saisir des notes.
- La comptabilité peut enregistrer un paiement, consulter un solde et générer un
  reçu.
- Un parent peut consulter uniquement les enfants qui lui sont explicitement
  liés et leurs informations publiées.
- Une notification informe le parent d'une absence ou d'un événement qui le
  concerne, selon ses préférences.
- Les trois langues (français, arabe avec mise en page RTL, anglais) et les
  périodes de type semestres/trimestres sont prises en charge sans dupliquer la
  logique métier.

## 2. Utilisateurs et besoins

| Rôle | Besoins principaux au lancement |
|---|---|
| Directeur / Super Admin | Vue d'ensemble, utilisateurs et affectations, paramètres et rapports de base |
| Administration / Secrétariat | Dossiers élèves, responsables, inscriptions, classes |
| Comptable | Échéances, paiements partiels, soldes et reçus |
| Enseignant | Classes affectées, appel, évaluations et notes |
| Surveillant | Consultation des classes autorisées, retards et absences |
| Élève | Emploi du temps, devoirs, notes et annonces publiés |
| Parent | Suivi des enfants liés, absences, annonces et paiements |

Un compte peut cumuler plusieurs rôles. L'autorisation est évaluée côté serveur
pour chaque requête, à partir de l'établissement actif et des affectations
enregistrées ; masquer un bouton dans l'application ne constitue pas un contrôle
d'accès.

## 3. Périmètre fonctionnel

### MVP — première version commercialisable

1. **Fondations et accès :** connexion, récupération/réinitialisation du mot de
   passe, renouvellement sécurisé de session, profil, fermeture de session,
   sélection de langue et contrôle de permissions.
2. **Établissement et structure minimale :** établissement, année scolaire,
   périodes configurables, niveaux, classes et matières.
3. **Élèves :** création, consultation, mise à jour, matricule unique par
   établissement, inscription à une classe, responsables légaux et historique
   d'inscription minimal.
4. **Présences :** appel par classe et séance/date, états présent/absent/en
   retard, justification, historique et notification au parent lié.
5. **Notes :** évaluations, notes, calcul de moyenne configurable par période,
   consultation par l'élève et le parent après publication.
6. **Finances :** frais/échéances configurables, paiements complets ou partiels,
   solde, historique et reçu.
7. **Communication :** annonces ciblées par classe/rôle et notifications push
   essentielles.
8. **Administration :** gestion initiale des utilisateurs/rôles, journal
   d'audit des opérations sensibles et exports de base.

Le lancement doit pouvoir être piloté par un établissement. L'onboarding en
self-service, les migrations de données historiques et les paiements en ligne
ne sont pas des prérequis MVP.

### Version 2 et extensions

- Emploi du temps avancé, conflits et remplacements.
- Devoirs/cahier de textes, messagerie et accusés de lecture.
- Bulletins, PDF signés, relevés, conseils de classe et exports Excel avancés.
- Discipline, convocations, calendrier et rendez-vous parents-professeurs.
- Documents numérisés et certificats automatisés.
- Mode hors-ligne avec file d'attente et résolution explicite de conflits.
- Biométrie, 2FA optionnelle, bibliothèque, transport, cantine, infirmerie,
  stock et paie.
- Tableaux de bord analytiques approfondis et personnalisation visuelle.

## 4. Exigences non fonctionnelles et critères d'acceptation

| Domaine | Exigence / critère de validation |
|---|---|
| Sécurité | Toutes les autorisations sont revérifiées par l'API ; tests négatifs démontrant qu'un parent ne peut lire les données d'un autre enfant et qu'un enseignant ne peut accéder aux classes non affectées. |
| Confidentialité | Collecter le minimum nécessaire, limiter l'accès aux pièces sensibles, journaliser les consultations/opérations sensibles selon une politique définie et fournir un processus documenté de rectification/suppression. |
| Protection des mineurs | Pas de profil public ni de partage de données scolaires par défaut ; notification et visibilité contrôlées par les relations parent-enfant et les préférences applicables. |
| Disponibilité et erreurs | États réseau, chargement, vide et erreur explicites ; possibilité de réessayer les opérations idempotentes ; erreurs API structurées et corrélées à un identifiant de requête. |
| Performance | Cible à confirmer par tests sur appareils d'entrée de gamme : navigation fluide et listes paginées ; fixer des budgets chiffrés après mesure du MVP et de la volumétrie pilote. |
| Internationalisation | Aucun texte utilisateur codé en dur dans les écrans ; tests français/anglais/arabe, RTL de bout en bout et formats adaptés à la région configurée. |
| Accessibilité | Libellés pour lecteurs d'écran, contrastes vérifiés, tailles de texte adaptables et commandes utilisables sans dépendre uniquement de la couleur. |
| Résilience des données | Sauvegardes automatiques, chiffrement et test périodique de restauration avant production ; suivi des échecs d'envoi et d'intégration. |
| Compatibilité | Android et iOS ; stratégie de test sur appareils physiques, versions OS minimales à fixer avant le pilote. |
| Auditabilité | Événements sensibles traçables avec acteur, établissement, date, entité et résultat, sans copier de données personnelles inutiles dans les logs. |

Les éléments de conformité (notamment loi marocaine 09-08, formalités CNDP,
durées de conservation, transferts et hébergement) devront être validés avec un
conseil compétent et le responsable de traitement avant toute mise en
production. Ce cahier des charges n'est pas un avis juridique.

## 5. Hypothèses et décisions en attente

- Le périmètre et les rôles fournis sont considérés comme la référence
  fonctionnelle initiale.
- L'application est bilingue/trilingue dès sa fondation ; les contenus saisis
  par les établissements ne sont pas automatiquement traduits.
- Les écoles configurent leurs frais, leurs dates scolaires, leurs périodes et
  leur devise ; le MAD est la valeur initiale, pas une constante dans le code.
- L'estimation ci-dessous suppose une petite équipe avec un développeur mobile,
  un développeur backend et du test/produit à temps partiel. Elle ne constitue
  pas une date contractuelle.
- Appareils de test, budget d'hébergement, effectifs de l'établissement pilote,
  date cible et politique de conservation sont à confirmer avant le lancement.

## 6. Planning indicatif

Estimations en **jours-personne**, à réviser après validation des règles
métier, des maquettes et des intégrations. Les travaux mobiles et backend
peuvent se chevaucher quand les contrats API sont stabilisés.

| Sprint | Priorité et livrable | Estimation |
|---|---|---:|
| 0 — Cadrage | Règles métier, maquettes de parcours, rôles, critères d'acceptation et architecture | 8–12 j-p |
| 1 — Socle | TypeScript strict, navigation, thème, i18n, CI, environnement dev et gestion d'erreurs | 12–18 j-p |
| 2 — Accès | API d'authentification, session, rôles/permissions, profil et tests d'accès | 12–18 j-p |
| 3 — Référentiels | Établissement, année/périodes, classes, matières, élèves et responsables | 18–26 j-p |
| 4 — Scolarité | Présences, justificatifs et notifications associées | 14–20 j-p |
| 5 — Évaluations | Évaluations, saisie/consultation des notes et moyenne de période | 14–20 j-p |
| 6 — Finances | Frais, échéancier, paiements partiels, soldes et reçus | 16–24 j-p |
| 7 — Pilote | Annonces, tests intégrés, sécurité, corrections et déploiement pilote | 18–28 j-p |
| V2 | Hors-ligne, PDF avancés, emploi du temps avancé et modules optionnels | À estimer après le pilote |

**Ordre de grandeur :** 112–166 jours-personne pour le MVP décrit, soit environ
14–22 semaines calendaires avec deux développeurs à temps plein, selon les
validations métier, la disponibilité du pilote et le travail de recette. Les
formalités, la reprise de données, la publication et les achats de services
tiers peuvent ajouter du délai.

### Portes de validation

1. Valider le MVP et les rôles avant de figer le modèle de données.
2. Valider le modèle et les règles d'accès avant de construire les écrans
   connectés.
3. Tester le pilote avec des données synthétiques avant tout chargement de
   données réelles de mineurs.
4. Faire une revue de sécurité, de sauvegarde/restauration et de conformité
   avant ouverture à un établissement.

## 7. État de départ constaté

Le dépôt contient déjà un prototype Expo en JavaScript avec React Navigation.
Les élèves, cours et notes sont conservés dans le state en mémoire, avec des
écrans et composants simples. Il n'y a pas encore d'API, de base serveur,
d'authentification réelle ou de stockage persistant. Le projet est donc une
base d'interface exploratoire, pas encore le socle de production.

Le passage à TypeScript strict, Expo Router, une API et un backend persistant
est une migration planifiée ; ces changements ne sont pas effectués dans cette
étape documentaire.
