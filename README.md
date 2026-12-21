# The Clockmaker's Vault — 1 room, 3 locks, 1 keypad, 5 finds, escape in 600 s

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Kazutor/escape-room-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Kazutor/escape-room-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

Entry for the make.fun bounty [best-escape-room-game-20261221-1600](https://make.fun/bounty/best-escape-room-game-20261221-1600).

A complete original escape room in **one room, shown in a single frame**: a brass-and-teal
clockmaker's vault drawn entirely in code on a 1280×720 canvas. **3 locks** in a real
dependency chain, a **keypad + combination dial**, a **clue hidden in plain sight**, and a
**5-slot inventory** that is always on screen.

## The chain (spoiler-light)

1. **LOCK 1 — desk drawer.** Something small glints in the flowerpot soil. Inside the
   drawer: a screwdriver and a torn note — *"The clock remembers."*
2. **LOCK 2 — safe keypad.** The vent is screwed shut; the screwdriver opens it, and the
   battery inside powers the dead keypad. The 4-digit code hides in plain sight: the wall
   clock stopped at **7:42**. Wrong codes cost 25 points.
3. **LOCK 3 — vault door.** The safe guards a heavy iron key. Daylight.

10 clickable objects (bookshelf, gear painting, rug and lamp included — poke them), hover
labels on everything, a 600-second countdown, a hint system (H, −50 pts each), score and
S–D grade, pause, mute, synthesized WebAudio sound effects, and restart. Mouse to click,
number keys for the keypad, H hint, P pause, R restart, M mute.

## Run it

- Play: serve `game/` with any static server, or `node serve.ts` then open
  http://localhost:8080. No build step, no network requests, no external assets.
- Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` plus copies of
  `game/` and `screenshots/`.

## Layout

- `game/index.html` + `game/src/{config,world,render,audio,main}.js` — the game
  (config = hotspots/clue, world = state + 3-lock chain, render = all code-drawn art).
- `screenshots/` — 4 real renders (cover, start, play, end), deterministic via `?shot=`.
- `main.ts` / `serve.ts` — hand-in program and local static server (Node 22).
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
