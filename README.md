# The Clockmaker's Vault II — 1 room, 3 locks, keypad + gear dial, UV clue, 6 finds, escape in 600 s

[![make.fun bounty](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/Kazutor/escape-room-20261221/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/Kazutor/escape-room-20261221/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

Entry for the make.fun bounty [best-escape-room-game-20261221-1600](https://make.fun/bounty/best-escape-room-game-20261221-1600).

A complete original escape room in **one room, shown in a single frame**: a brass-and-teal
clockmaker's vault drawn entirely in code on a 1280×720 canvas. **3 locks** in a real
dependency chain with **two clue chains that answer each other**, a **keypad + 3-gear
combination dial**, a **UV torch that reveals glowing wall writing**, an **escape-plan
checklist HUD** with lock pips, and a **6-slot inventory** that is always on screen.

## The chain (spoiler-light)

1. **LOCK 1 — desk drawer.** Something small glints in the flowerpot soil. Inside the
   drawer: a screwdriver, a torn note — *"The clock remembers. The wall forgets
   nothing — shine violet and read"* — and a **UV torch** (press U).
2. **LOCK 2 — safe, in two halves.** The vent is screwed shut; the screwdriver opens
   it, and the battery inside powers the dead keypad. The 4-digit code hides in plain
   sight: the wall clock stopped at **7:42** (click it for a magnifier zoom). Code
   accepted, **3 gear wheels** still guard the bolt — their alignment, **3 · 7 · 5**,
   is written in UV ink on the wall above the safe, with a glowing handprint and a
   footprint trail only violet light can see. A wrong gear try (or a second wrong
   code) trips the **alarm: −30 seconds** and a klaxon frame.
3. **LOCK 3 — vault door.** The safe guards a heavy iron key. Daylight.

11 clickable objects (bookshelf, gear painting, blank wall, rug and lamp included —
poke them, and poke them again under UV), hover labels on everything, a 600-second
countdown, an escape-plan checklist that ticks itself off, a hint system (H, −50 pts
each), wrong codes −25 pts, score and S–D grade, pause, mute, synthesized WebAudio
sound effects, and restart. Mouse to click, number keys for the keypad, U for the UV
torch, 1–3 to turn gears, H hint, P pause, R restart, M mute.

## Run it

- Play: serve `game/` with any static server, or `node serve.ts` then open
  http://localhost:8080. No build step, no network requests, no external assets.
- Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `out/dossier.json` plus copies of
  `game/` and `screenshots/`.

## Layout

- `game/index.html` + `game/src/{config,world,render,audio,main}.js` — the game
  (config = hotspots/clues/plan, world = state + 3-lock two-clue chain + alarm,
  render = all code-drawn art incl. the UV layer and gear-dial overlay).
- `screenshots/` — 4 real renders (cover, start, play, end), deterministic via `?shot=`.
- `main.ts` / `serve.ts` — hand-in program and local static server (Node 22).
- `vendor/makefun-game.ts` — copied unchanged from the competition kit.
