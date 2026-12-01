# GALE RIDER

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Nasan-Duodushu/makefun-best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Nasan-Duodushu/makefun-best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Fly a kite on a bright summer wind. Catch paper stars, ride the gust bands, and mind the storm clouds and crows. Stars grabbed close to a storm cloud pay double — the risk is the cloud itself. Dash straight through a cloud to shatter it, but the dash has a cooldown, and a crow costs a life whenever it touches you. Each gust brings faster wind, more clouds, and more crows.

- **Controls:** WASD / arrows or mouse to steer, Space or click to dash, P pause, M mute, Enter start / restart.
- **HUD:** score dead centre on top, kite lives top-left, gust number top-right, combo meter under the score, dash ring under the kite.
- **Game over** shows the final score, the gust reached, stars caught and best combo.
- **Offline:** plain static files under `game/`, no library, no network request, no sound files (all effects are synthesized WebAudio).

## Play it

Serve `game/` with any static server and open `index.html` in a desktop browser, e.g. from this repo:

```sh
node serve.ts
```

then open http://localhost:8080.

## Layout

- `game/index.html` — page shell and canvas
- `game/src/config.js` — tuning constants and the daytime palette
- `game/src/rng.js` — seeded randomness (mulberry32) so staged shots are deterministic
- `game/src/audio.js` — procedural WebAudio sounds, no files
- `game/src/input.js` — keyboard + mouse
- `game/src/wind.js` — the breeze, travelling gust bands, drifting leaves
- `game/src/world.js` — sky, sun, clouds, parallax hills
- `game/src/kite.js` — the kite: steering, dash, ribbon tail, shield
- `game/src/pickups.js` — paper stars, golden kites, power-ups, floating score text
- `game/src/hazards.js` — storm clouds, crows, lightning, shatter particles
- `game/src/hud.js` — score/lives/gust HUD, title, pause and game-over screens
- `game/src/shots.js` — staged screenshot states (`?shot=cover|late|power|over`)
- `game/src/main.js` — state machine, spawning, scoring, collisions, main loop
- `main.ts` — copies game/ + screenshots/ to /output and writes dossier.json
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
