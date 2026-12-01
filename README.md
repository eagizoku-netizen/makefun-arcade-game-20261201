[![bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/eagizoku-netizen/makefun-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/eagizoku-netizen/makefun-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# ORBIT HARVEST

An original arcade game for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): ride a harvester ship around a ring circling a star, catch the star shards that appear on the ring, and dodge the rocks that cross it. Catch shards back-to-back to build a combo multiplier; gold shards are worth 5x. Every 20 shards the wave rises — shards come faster and the rocks come thicker and quicker. You have 3 ships. A rock crossing the ring on your ship costs one.

## How to play

- **Steer:** Left / Right arrow keys (or A / D), or move the mouse — the ship follows the angle you point at.
- **Start / restart:** Space, Enter, or click.
- **Mute:** M.
- **Goal:** Score as much as you can before your 3 ships are gone. Uncollected shards fade away and break your combo, so keep moving.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain static files under `game/` and works fully offline — no network requests, no libraries.

## Layout

- `game/index.html` — the page, one canvas.
- `game/src/main.js` — entry point, frame loop, screenshot scenes.
- `game/src/config.js` — every tuning number (speeds, timers, scoring).
- `game/src/world.js` — game rules: spawning, collisions, waves, combo, lives.
- `game/src/render.js` — all canvas drawing, including the HUD.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — synthesized WebAudio sound effects, no files.
- `game/src/random.js` — seeded generator and angle helpers.
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (Node 22, standard library only).
- `serve.ts` — static server for local play on :8080.
- `screenshots/` — unprocessed renders of the game itself.
