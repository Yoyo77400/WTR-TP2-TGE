# TP noté 2 — sondages en direct

Outil de sondages en direct pour un salon de conférences : plusieurs salles, un animateur, des participants.
Tout le temps réel passe par socket.io.

Dépôt Git : https://github.com/Yoyo77400/WTR-TP2-TGE.git

## Lancement

```bash
docker compose up --build -d
```

- Participants : http://localhost:3000
- Animateur : http://localhost:3000/admin.html
- Serveur socket.io : http://localhost:4000

Token de test pour le prof : `esgi-admin`. A modifier dans un .env depuis le .env.exemple
`ADMIN_TOKEN`.

## Structure

- `server/` : Node.js 26, Express 5, TypeScript, socket.io.
- `client/` : React 19 servi par Vite, une page participants et une page animateur.

## Événements socket.io

Deux namespaces : `/` pour les participants, `/admin` pour l'animateur. Les deux n'acceptent que le
transport `websocket`.

Chaque action du client reçoit une réponse directe (ack) de la forme `{ ok: true, ... }` ou
`{ ok: false, reason }`, où `reason` est le message affiché à l'écran.

Types utilisés dans les données :

```ts
type Poll = { id: number; room: string; question: string; choices: string[]; open: boolean };
type PollResults = Record<string, number>;
type PollState = { poll: Poll; results: PollResults };
```

### Connexion

| Namespace | Données du handshake (`auth`) | Refus (`connect_error`) |
|---|---|---|
| `/` | `{ pseudo: string, sessionId: string }` | « Pseudo obligatoire », « Le pseudo « x » est déjà pris » |
| `/admin` | `{ token: string }` | « Token animateur invalide » |

`sessionId` est un identifiant aléatoire propre à l'onglet. Il permet au même onglet de reprendre son
pseudo après une coupure réseau, même si le serveur n'a pas encore détecté la perte de l'ancien socket.

### Namespace `/` (participants)

| Événement | Sens | Données | Rôle |
|---|---|---|---|
| `room:list` | serveur → client | `string[]` | Liste des salles, envoyée à la connexion. |
| `room:join` | client → serveur | `{ room: string }` | Entre dans une salle et quitte la précédente. Ack : `{ ok: true, poll: PollState \| null, myChoice: string \| null }` (sondage ouvert de la salle, résultats actuels, choix déjà voté), ou refus « Salle inconnue ». |
| `room:members` | serveur → salle | `string[]` | Pseudos présents dans la salle, renvoyés à chaque arrivée, départ ou déconnexion. |
| `poll:opened` | serveur → salle | `PollState` | Un sondage vient d'être ouvert dans la salle. |
| `poll:vote` | client → serveur | `{ pollId: number, choice: string }` | Vote. Ack : `{ ok: true }`, ou refus « Sondage introuvable », « Sondage clos », « Vous n'êtes pas dans la salle de ce sondage », « Choix inconnu », « Vous avez déjà voté ». |
| `poll:results` | serveur → salle | `{ pollId: number, results: PollResults }` | Résultats en direct, après chaque vote accepté. |
| `poll:closed` | serveur → salle | `PollState` | Le sondage est clos, avec les résultats finaux. |

### Namespace `/admin` (animateur)

| Événement | Sens | Données | Rôle |
|---|---|---|---|
| `room:list` | serveur → client | `string[]` | Liste des salles, envoyée à la connexion. |
| `poll:list` | serveur → client | `PollState[]` | Tous les sondages et leurs résultats, envoyés à la connexion. |
| `poll:open` | client → serveur | `{ room: string, question: string, choices: string[] }` | Ouvre un sondage. Ack : `{ ok: true, poll, results }`, ou refus « Salle inconnue », « Question obligatoire », « Il faut entre 2 et 4 choix », « Les choix doivent être différents », « Un sondage est déjà ouvert dans cette salle ». |
| `poll:close` | client → serveur | `{ pollId: number }` | Clôt un sondage. Ack : `{ ok: true, poll, results }`, ou refus « Sondage introuvable », « Sondage déjà clos ». |
| `poll:results` | serveur → client | `{ pollId: number, results: PollResults }` | Résultats en direct de toutes les salles. |

## Avancement

| Exigence | État |
|---|---|
| F1 — pseudo demandé à la connexion, refus motivé | terminé |
| F2 — au moins trois salles, une seule à la fois | terminé |
| F3 — liste des présents à jour | terminé |
| F4 — espace animateur protégé par un token | terminé |
| F5 — ouverture d'un sondage, confirmation ou refus motivé | terminé |
| F6 — clôture et résultats finaux | terminé |
| F7 — sondage reçu à l'ouverture et à l'arrivée dans la salle | terminé |
| F8 — vote avec réponse directe | terminé |
| F9 — résultats en direct pour la salle et l'animateur | terminé |
| F10 — un seul vote par sondage, même après reconnexion | terminé |
| B1 — retour automatique dans la salle après une coupure | terminé |
| B2 — durée de sondage et clôture automatique | non fait |
| B3 — présents et votants par salle pour l'animateur | non fait |
| B4 — message privé de l'animateur à un participant | non fait |

Pour tester B1 : entrer dans une salle, voter, puis exécuter `docker compose pause server`, attendre le
message « Connexion perdue », et exécuter `docker compose unpause server`. La salle, le sondage, les
résultats et le choix voté reviennent sans action.
