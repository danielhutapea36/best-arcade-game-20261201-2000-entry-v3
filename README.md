# best-arcade-game-20261201-2000-entry-v3

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/danielhutapea36/best-arcade-game-20261201-2000-entry-v3/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/danielhutapea36/best-arcade-game-20261201-2000-entry-v3/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

NOVA DRIFT — a neon vertical arcade harvest shooter. Steer a small ship along the bottom of a glowing void, shoot ember-like enemies falling from above, chain kills into a combo multiplier, graze past enemies for bonus points, and harvest falling pickups (spread shot, rapid fire, shield) while the waves grow faster and unlock new foe kinds: drifting embers, side-weaving hexes, tough splitters that burst into minis, and chasers that steer toward you. Three lives, a wave banner for every new wave, a wave-clear bonus, and a game-over screen with your final score, wave reached, kills and grazes.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests at play time — every file the game loads sits under `game/`.

## The game

- **Controls:** Arrows or A/D to steer, Space (or mouse hold / click) to fire, mouse position steers the ship, Enter to launch, R for instant retry, P to pause, M to mute.
- **Scoring depth:** chained kills inside a short window multiply points (up to x5, with a visible combo meter); flying close past an enemy without touching it pays a graze bonus; destroyed enemies sometimes drop a pickup that drifts down and is collected on touch, with a magnet pull when near.
- **Waves:** each wave spawns a roster that grows and gets faster; a big banner announces every new wave; clearing a wave pays a bonus and starts the next.
- **Lives:** three to start. Losing one costs the combo, gives brief invulnerability (blinking ship) and a screen shake/flash; a shield absorbs one hit instead. At zero lives the game ends.
- **HUD:** score top-left (zero-padded), wave top-centre, lives top-right as small ship icons, plus a hi-score line and a combo meter while a combo runs.
- **Feel:** fixed 60 Hz simulation steps so play is identical at any frame rate; acceleration-based steering with friction; instant restart; WebAudio synthesised bleeps (shoot, explosion, hit, pickup, graze, wave clear, game over) — no audio files.
- **Look:** all art drawn in code on canvas (gradient void, nebula blobs, drifting stars, glowing geometric enemies, particle bursts, floating score text). No borrowed sprites, fonts, sounds or names.
- **Determinism:** a small seeded random generator; the seed comes from the URL (`?seed=N`) when given, else the clock. Screenshot scenes are reproducible from a seed.

## How it was built

Plain canvas JavaScript, dependency-free, one module per concern under `game/src/`:

- `tuning.js` — every number the game plays by
- `random.js` — seeded random generator + seed from the URL
- `input.js` — keyboard and mouse input
- `audio.js` — WebAudio synthesised sound effects
- `world.js` — state, rules, movement, collisions, waves, combo, graze, pickups, scoring
- `render.js` — all canvas drawing, HUD, banners and screens
- `shots.js` — deterministic screenshot scenes driven by an autopilot over the real rules
- `boot.js` — loop, screen flow, screenshot mode (`?shot=title|play|wave|over&seed=N`) and headless self-test (`?selftest=1`)

`main.ts` (Node 22, standard library only) hands the entry in: it copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged). `serve.ts` is a tiny static server for local testing.

## Verification

- `MAKEFUN_OUTPUT_DIR=out node main.ts` runs clean (exit 0) and writes a `dossier.json` with no refusal.
- Headless Chrome self-test (`?selftest=1&seed=7`): the autopilot launches, steers, fires, registers kills, the score rises, canvas pixels are painted, and zero console errors are recorded.
- Screenshots in `screenshots/` are fresh renders of this game's own code in headless Chrome, taken in this session from deterministic seeded scenes: cover (action), title, wave banner, game over.

## Decisions

- Built from scratch in a fresh session from the prose brief, without reading any earlier implementation, so the transcripts show the agent writing every line.
- No libraries or engines vendored in the game itself: the only vendored file is the kit's `makefun-game.ts` hand-in library, copied unchanged.
- Static files only, no build step, no network at play time, so the game runs on any static host and on the makefun.gg arcade host.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
