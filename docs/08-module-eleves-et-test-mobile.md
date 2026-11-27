# Module Élèves — API, écran mobile et essai sur téléphone

## Utilisation dans l’application

Avec un compte `SUPER_ADMIN`, `DIRECTOR` ou `ADMINISTRATOR`, l’onglet Élèves
permet de rechercher, consulter, créer, modifier et désactiver un dossier.
Le serveur génère le matricule ; le formulaire collecte le nom, le prénom, le
genre et la date de naissance. La liste est paginée et actualisable par
glissement.

La réponse ne fournit date de naissance et genre qu’aux administrateurs. Les
comptables voient le minimum utile. Les parents ne peuvent lire que les élèves
liés à leur compte ; les enseignants ne voient que les élèves des classes qui
leur sont affectées. L’établissement provient d’un membership actif vérifié
côté serveur via `X-School-Id` et n’est jamais choisi comme rôle par le client.

### Routes API

Toutes les routes sont sous `/api/v1`, exigent un access token et
`X-School-Id: <uuid>` :

| Méthode | Route                                                | Autorisation                                                |
| ------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| `GET`   | `/students?page=1&limit=20&search=...&isActive=true` | Direction, administration, comptabilité, enseignant, parent |
| `GET`   | `/students/:id`                                      | Même contrôle de rôle, d’établissement et de relation       |
| `POST`  | `/students`                                          | Super admin, direction, administration                      |
| `PATCH` | `/students/:id`                                      | Super admin, direction, administration                      |

Une page renvoie `{ data, pagination: { page, limit, total, totalPages } }`.
Le `limit` est plafonné à 50 ; le matricule est généré côté serveur. Les
modifications et créations sont auditées dans la même transaction que l’écriture.
Un identifiant d’un autre établissement ou sans lien autorisé retourne une
réponse `404` sans révéler l’existence de la ressource.

## Tester les écrans sur Android/iOS

L’application Expo de développement tourne sur le port `8082`. Connectez le
téléphone et le PC au même Wi-Fi, ouvrez Expo Go et scannez le QR joint à cette
session ou saisissez :

```text
exp://192.168.11.106:8082
```

Le QR dépend de l’adresse Wi-Fi du PC et de Metro resté actif ; si l’adresse ou
le port change, régénérez-le. Le navigateur web n’est pas un substitut à Expo
Go pour SecureStore : la connexion est désactivée sur web.

Pour la démonstration locale, une base PostgreSQL isolée, le compte
administrateur initial et l’API sont configurés sur le PC. Les identifiants de
démonstration ont été fournis séparément ; ne les réutilisez pas en production.
L’adresse Expo est configurée dans `.env.local` :

```env
EXPO_PUBLIC_API_URL=http://192.168.11.106:3000
```

L’URL LAN HTTP est permise uniquement en développement ; en production, HTTPS
est obligatoire. Le téléphone doit joindre les ports 8082 (Metro) et 3000
(API). Sur ce PC, le Wi-Fi est classé Public et le pare-feu bloque les
connexions entrantes par défaut. Depuis PowerShell **ouvert en administrateur**,
créez une règle limitée au programme Node.js, au port API et au sous-réseau local
(laissez l’API de développement démarrée sur le port 3000) :

```powershell
$apiPid = (Get-NetTCPConnection -State Listen -LocalPort 3000 |
  Select-Object -First 1 -ExpandProperty OwningProcess)
$nodePath = (Get-Process -Id $apiPid).Path
New-NetFirewallRule `
  -DisplayName "Gestion Scolaire API Dev LAN 3000" `
  -Direction Inbound -Action Allow -Profile Public `
  -Program $nodePath -Protocol TCP -LocalPort 3000 `
  -RemoteAddress LocalSubnet
```

Cette règle n’ouvre pas l’API à Internet. Ne l’appliquez pas sur un Wi-Fi public
ou non fiable. Si iOS demande l’accès au réseau local, autorisez-le pour Expo
Go. La base, les comptes et les données de mineurs doivent rester locaux pendant
ce test ; n’utilisez pas les données de l’établissement en production.

## Vérifications faites

- `npm run typecheck`, `npm run lint` et export Expo web/Android/iOS.
- Backend : `npm run build`, `npm run lint`, `npm test` et
  `npm run prisma:validate`.
- Tests unitaires de portée parent : filtre d’établissement et de responsable,
  pagination, non-divulgation d’un élève hors périmètre.

Après autorisation du pare-feu, ouvrez `http://192.168.11.106:3000/api/docs`
dans Safari sur l’iPhone pour vérifier la liaison vers l’API, puis réessayez la
connexion dans Expo Go. L’adresse IP peut changer selon le Wi-Fi.
