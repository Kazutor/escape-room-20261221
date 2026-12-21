// Game state and the 3-lock dependency chain.
// Chain: flowerpot → brass key → LOCK 1 desk drawer → screwdriver + note →
// vent → battery → keypad powered → code from the stopped clock (7:42) →
// LOCK 2 safe → iron key → LOCK 3 vault door → escape.
import { CODE, HINTS, TIME_LIMIT } from './config.js';
import { sfx } from './audio.js';

export function newState() {
  return {
    screen: 'start',          // start | play | win | timeup
    overlay: null,            // null | keypad | note | pause
    timeLeft: TIME_LIMIT,
    elapsed: 0,
    hintsUsed: 0, wrongCodes: 0, clicks: 0,
    message: 'The vault door clicks shut behind you. 600 seconds. Go.',
    messageT: 6,
    entry: '',                // keypad digits typed so far
    lampOn: true,
    hasBrass: false, drawerOpen: false, hasScrew: false, hasNote: false,
    ventOpen: false, hasBattery: false, batteryIn: false,
    safeOpen: false, hasIron: false, doorOpen: false,
    seenClock: false, seenPainting: false, seenBooks: false, rugMoved: false,
    hover: null, shake: 0, flash: 0, winT: 0,
  };
}

export function inventory(s) {
  const inv = [];
  if (s.hasBrass) inv.push('brass');
  if (s.hasScrew) inv.push('screw');
  if (s.hasNote) inv.push('note');
  if (s.hasBattery && !s.batteryIn) inv.push('battery');
  if (s.hasIron) inv.push('iron');
  return inv;
}

export function locksOpen(s) {
  return (s.drawerOpen ? 1 : 0) + (s.safeOpen ? 1 : 0) + (s.doorOpen ? 1 : 0);
}

// 0..5 — which step of the chain the player is on (drives objective + hints).
export function stage(s) {
  if (!s.hasBrass) return 0;
  if (!s.drawerOpen) return 1;
  if (!s.hasBattery && !s.batteryIn) return 2;
  if (!s.batteryIn) return 3;
  if (!s.safeOpen) return 4;
  return 5;
}

export function objective(s) {
  if (s.doorOpen) return 'You escaped the Clockmaker’s Vault!';
  return [
    'Objective: search the room — something glints',
    'Objective: open LOCK 1 — desk drawer',
    'Objective: get into the wall vent',
    'Objective: power the keypad (LOCK 2)',
    'Objective: enter the 4-digit code',
    'Objective: open LOCK 3 — vault door',
  ][stage(s)];
}

export function score(s) {
  return Math.max(0, 1000 + Math.floor(s.timeLeft) * 2 - s.hintsUsed * 50 - s.wrongCodes * 25);
}
export function grade(s) {
  const sc = score(s);
  return sc >= 1750 ? 'S' : sc >= 1500 ? 'A' : sc >= 1200 ? 'B' : sc >= 900 ? 'C' : 'D';
}

function say(s, msg) { s.message = msg; s.messageT = 6; }

export function useHint(s) {
  if (s.screen !== 'play' || s.overlay) return;
  s.hintsUsed++;
  say(s, 'Hint: ' + HINTS[stage(s)]);
  sfx.click();
}

export function clickHotspot(s, id) {
  if (s.screen !== 'play' || s.overlay) return;
  s.clicks++;
  switch (id) {
    case 'plant':
      if (!s.hasBrass) { s.hasBrass = true; say(s, 'Found a BRASS KEY buried in the flowerpot soil!'); sfx.pickup(); }
      else { say(s, 'Just soil and one very smug fern.'); sfx.click(); }
      break;
    case 'books':
      s.seenBooks = true;
      say(s, 'Book spines: “Gears”, “Pendulums”, “Escapements”… no key hidden here.'); sfx.click();
      break;
    case 'painting':
      s.seenPainting = true;
      say(s, 'A painting of interlocking gears. Signed “E. Voss, 1893”.'); sfx.click();
      break;
    case 'clock':
      s.seenClock = true;
      say(s, 'The wall clock stopped long ago — its hands point at 7:42.'); sfx.click();
      break;
    case 'rug':
      s.rugMoved = !s.rugMoved;
      say(s, s.rugMoved ? 'Under the rug: floorboards and dust. No trapdoor.' : 'You smooth the rug back down.'); sfx.creak();
      break;
    case 'lamp':
      s.lampOn = !s.lampOn;
      say(s, s.lampOn ? 'Lamp on. The brass and teal glow again.' : 'Lamp off. Moonlight only — spooky, but you can still see.'); sfx.click();
      break;
    case 'drawer':
      if (s.drawerOpen) { say(s, 'The drawer is empty now — screwdriver and note taken.'); sfx.click(); }
      else if (!s.hasBrass) { say(s, 'LOCK 1: the desk drawer is locked. It wants a small brass key.'); sfx.denied(); s.shake = 0.3; }
      else {
        s.drawerOpen = true; s.hasScrew = true; s.hasNote = true;
        say(s, 'LOCK 1 OPEN! Inside: a SCREWDRIVER and a torn NOTE — “The clock remembers.”');
        sfx.unlock();
      }
      break;
    case 'vent':
      if (s.ventOpen) { say(s, 'The vent is empty — battery taken.'); sfx.click(); }
      else if (!s.hasScrew) { say(s, 'The vent is screwed shut with 4 screws. You need a tool.'); sfx.denied(); s.shake = 0.3; }
      else {
        s.ventOpen = true; s.hasBattery = true;
        say(s, 'Screwdriver work done — inside the vent: a BATTERY!');
        sfx.unlock();
      }
      break;
    case 'safe':
      if (s.safeOpen) {
        if (!s.hasIron) { s.hasIron = true; say(s, 'You take the IRON KEY from the safe!'); sfx.pickup(); }
        else { say(s, 'The safe is empty. The door is waiting.'); sfx.click(); }
      } else if (!s.batteryIn && s.hasBattery) {
        s.batteryIn = true;
        say(s, 'Battery slotted in — the keypad lights up! Click the safe again to type.');
        sfx.unlock();
      } else if (!s.batteryIn) {
        say(s, 'LOCK 2: the safe keypad is dark and dead. It needs a battery.'); sfx.denied(); s.shake = 0.3;
      } else {
        s.overlay = 'keypad'; s.entry = '';
        say(s, 'Keypad live. Type the 4-digit code (click or number keys).');
        sfx.click();
      }
      break;
    case 'door':
      if (!s.hasIron) {
        say(s, 'LOCK 3: the vault door needs a heavy iron key. Two locks to go first.'); sfx.denied(); s.shake = 0.3;
      } else {
        s.doorOpen = true; s.screen = 'win'; s.winT = 0;
        say(s, 'LOCK 3 OPEN — daylight! You escaped!');
        sfx.win();
      }
      break;
  }
}

export function keypadDigit(s, d) {
  if (s.overlay !== 'keypad' || s.entry.length >= 4) return;
  s.entry += d;
  sfx.key(Number(d));
  if (s.entry.length === 4) {
    if (s.entry === CODE) {
      s.safeOpen = true; s.overlay = null; s.entry = ''; s.flash = 0.6;
      say(s, 'CODE ACCEPTED — LOCK 2 OPEN! An IRON KEY sits in the safe. Click it!');
      sfx.unlock();
    } else {
      s.wrongCodes++; s.shake = 0.45; s.entry = '';
      say(s, 'Wrong code — the keypad buzzes red. (−25 pts) The clock remembers…');
      sfx.error();
    }
  }
}

export function tick(s, dt) {
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);
  if (s.messageT > 0) s.messageT = Math.max(0, s.messageT - dt);
  if (s.screen === 'win') s.winT += dt;
  if (s.screen !== 'play' || s.overlay === 'pause') return;
  s.elapsed += dt;
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0; s.screen = 'timeup'; s.overlay = null;
    sfx.error();
  }
}
