# 큐브 세븐 / Cube Seven

Two-player number-cube duel: place 7 cubes, then play 7 rounds seeing only the tube colour.
CPU practice mode and 1:1 online rooms, with an optional time-limited mode (1 min setup, 1 min per pick). Mobile web, Korean/English. No build step.

## Run locally
```
npm install
npm start        # http://localhost:3000
npm test
```

## Deploy on Render (same as Choice Hold'em)
1. Make a new GitHub repository (e.g. `cube-seven`).
2. Unzip, then upload the **contents** of the `cube-seven` folder, so `server.js` is at the top level of the repo.
3. Render > New + > Web Service > connect the repo.
4. Build command `npm install`, start command `npm start`.

## Files
| File | What it does |
| --- | --- |
| `public/core.js` | Rules, validation, state machine, per-player view (used by server and CPU mode) |
| `public/ai.js` | CPU: infers the opponent's cubes from colours and revealed numbers |
| `public/app.js`, `style.css` | Screens |
| `server.js` | Rooms, seat tokens, setup timer (server holds the game state) |
| `scripts/build-single.js` | `npm run build:single` makes a CPU-only single HTML file |

## Limits
- Rooms live in memory: a restart or Render free-tier sleep clears them.
- No turn timer after setup; if a player disconnects, the other waits.
