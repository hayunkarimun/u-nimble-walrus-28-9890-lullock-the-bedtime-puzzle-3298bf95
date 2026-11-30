# Sleepy Puzzle — Lullock

[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/hayunkarimun/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/hayunkarimun/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A bedtime puzzle that dims you to sleep. One slow session: turn three moon
rings until tonight's phases — crescent, half, full — rest under the star.
Each ring that settles dims the sky a little more and quiets the gentle
music-box tune a little further. When the third ring settles, the puzzle gives
way to three slow breaths, then good night.

No score. No timer. No fail state. Nothing to lose.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No install, no network — every file the game loads lives under
`game/`, and the music is synthesized live with the Web Audio API.

```sh
node serve.ts --port 8302
# open http://localhost:8302
```

## How to play

- **Drag a ring** to turn it slowly, or click a ring to choose it and use
  **← / →** to turn it, **↑ / ↓** to choose another ring.
- Turn each ring until tonight's phase rests under the gold star at the top.
  A ring near its home snaps softly into place with a quiet chime.
- As rings settle, the sky darkens, the stars clear, the centre moon waxes,
  and the music box fades to a whisper.
- After the third ring settles: breathe in, hold, breathe out — three slow
  breaths — then good night. Press **Begin again** for another quiet night.

## Files

- `game/index.html` — the page
- `game/style.css` — soft dusk styling
- `game/src/main.js` — boot, loop, screens (title → play → breathe → good night)
- `game/src/moons.js` — the rings: turning, settling, progress
- `game/src/dim.js` — how the night dims and quiets with progress
- `game/src/audio.js` — the music-box tune (Web Audio, no sound files)
- `game/src/render.js` — sky, stars, moon rings, breathing circle
- `game/src/input.js` — drag and keyboard input
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|end`)
- `game/src/config.js` — tonight's phases and the gentle turn speeds
- `main.ts` — hands `game/` and `screenshots/` in as the entry dossier
