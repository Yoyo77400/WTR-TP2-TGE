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

Token de test de l'animateur : `esgi-admin`. Pour le changer, copier `.env.example` en `.env` et modifier
`ADMIN_TOKEN`.

## Structure

- `server/` : Node.js 26, Express 5, TypeScript, socket.io.
- `client/` : React 19 servi par Vite, une page participants et une page animateur.

## Événements socket.io

À compléter.

## Avancement

| Exigence | État |
|---|---|
| F1 à F10 | à faire |
| B1 à B4 | à faire |
