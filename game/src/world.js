// Game state and the 3-lock, two-clue-chain dependency graph.
// Chain A: flowerpot → brass key → LOCK 1 desk drawer → screwdriver + note + UV torch →
// vent → battery → keypad powered → code from the stopped clock (7:42, in plain sight).
// Chain B: UV torch → glowing wall writing "GEARS 3·7·5" → align the 3-gear dial →
// LOCK 2 safe → iron key → LOCK 3 vault door → escape. Wrong gear tries trip the alarm.
import { CODE, GEAR_CODE, HINTS, TIME_LIMIT, ALARM_SECONDS } from './config.js';
import { sfx } from './audio.js';

export function newState() {
  return {
    screen: 'start',          // start | play | win | timeup
    overlay: null,            // null | keypad | gears | note | clock | pause
    timeLeft: TIME_LIMIT,
    elapsed: 0,
    hintsUsed: 0, wrongCodes: 0, alarms: 0, gearTurns: 0, clicks: 0,
    message: 'The vault door clicks shut behind you. 600 seconds. Go.',
    messageT: 6,
    entry: '',                // keypad digits typed so far
    gears: [0, 0, 0],         // the 3 gear-dial wheels, each 0-9
    codeDone: false,          // keypad accepted; gear dial is the second half of LOCK 2
    lampOn: true, uvOn: false, seenWriting: false,
    hasBrass: false, drawerOpen: false, hasScrew: false, hasNote: false, hasUv: false,
    ventOpen: false, hasBattery: false, batteryIn: false,
    safeOpen: false, hasIron: false, doorOpen: false,
    seenClock: false, seenPainting: false, seenBooks: false, rugMoved: false,
    hover: null, shake: 0, flash: 0, alarmT: 0, winT: 0,
  };
}

export function inventory(s) {
  const inv = [];
  if (s.hasBrass) inv.push('brass');
  if (s.hasScrew) inv.push('screw');
  if (s.hasNote) inv.push('note');
  if (s.hasUv) inv.push('uv');
  if (s.hasBattery && !s.batteryIn) inv.push('battery');
  if (s.hasIron) inv.push('iron');
  return inv;
}

export function locksOpen(s) {
  return (s.drawerOpen ? 1 : 0) + (s.safeOpen ? 1 : 0) + (s.doorOpen ? 1 : 0);
}

// Checklist state for the escape-plan HUD (matches PLAN in config.js).
export function planDone(s) {
  return [s.hasBrass, s.drawerOpen, s.batteryIn, s.safeOpen, s.doorOpen];
}

// 0..6 — which step of the chain the player is on (drives objective + hints).
export function stage(s) {
  if (!s.hasBrass) return 0;
  if (!s.drawerOpen) return 1;
  if (!s.hasBattery && !s.batteryIn) return 2;
  if (!s.batteryIn) return 3;
  if (!s.codeDone) return 4;
  if (!s.safeOpen) return 5;
  return 6;
}

export function objective(s) {
  if (s.doorOpen) return 'You escaped the Clockmaker’s Vault!';
  return [
    'Objective: search the room — something glints',
    'Objective: open LOCK 1 — desk drawer',
    'Objective: get into the wall vent',
    'Objective: power the keypad (LOCK 2)',
    'Objective: enter the 4-digit code',
    'Objective: align the 3 gears (UV clue)',
    'Objective: open LOCK 3 — vault door',
  ][stage(s)];
}

export function score(s) {
  return Math.max(0, 1000 + Math.floor(s.timeLeft) * 2
    - s.hintsUsed * 50 - s.wrongCodes * 25 - s.alarms * 75);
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

export function toggleUv(s) {
  if (s.screen !== 'play' || s.overlay) return;
  if (!s.hasUv) {
    say(s, 'No UV torch yet — something in this room must hide one.');
    sfx.denied();
    return;
  }
  s.uvOn = !s.uvOn;
  if (s.uvOn) {
    s.seenWriting = true;
    say(s, 'UV ON — glowing writing blooms on the wall above the safe: “GEARS 3 · 7 · 5”!');
    sfx.uv();
  } else {
    say(s, 'UV off. The wall is blank again — but you remember: gears 3 · 7 · 5.');
    sfx.click();
  }
}

function tripAlarm(s, why) {
  s.alarms++;
  s.alarmT = 1.6;
  s.shake = 0.5;
  s.timeLeft = Math.max(0, s.timeLeft - ALARM_SECONDS);
  say(s, `ALARM! ${why} The klaxon burns ${ALARM_SECONDS} seconds off the clock!`);
  sfx.alarm();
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
      say(s, s.uvOn
        ? 'Under UV the book spines glow faintly — a handprint, but no key.'
        : 'Book spines: “Gears”, “Pendulums”, “Escapements”… no key hidden here.');
      sfx.click();
      break;
    case 'painting':
      s.seenPainting = true;
      say(s, s.uvOn
        ? 'UV light: a second signature glows under the paint — “mind the gears”.'
        : 'A painting of interlocking gears. Signed “E. Voss, 1893”.');
      sfx.click();
      break;
    case 'clock':
      s.seenClock = true;
      s.overlay = 'clock';
      say(s, 'The wall clock stopped long ago — its hands point at 7:42.');
      sfx.click();
      break;
    case 'writing':
      if (s.uvOn) {
        s.seenWriting = true;
        say(s, 'Glowing UV ink: “the gears remember — 3 · 7 · 5”. Footprints lead to the safe.');
        sfx.uv();
      } else if (s.hasUv) {
        say(s, 'A blank stretch of wall. It looks scrubbed… try the UV torch (U).');
        sfx.click();
      } else {
        say(s, 'A blank stretch of wall, scrubbed cleaner than the rest. Odd.');
        sfx.click();
      }
      break;
    case 'rug':
      s.rugMoved = !s.rugMoved;
      say(s, s.rugMoved ? 'Under the rug: floorboards and dust. No trapdoor.' : 'You smooth the rug back down.');
      sfx.creak();
      break;
    case 'lamp':
      s.lampOn = !s.lampOn;
      say(s, s.lampOn ? 'Lamp on. The brass and teal glow again.' : 'Lamp off. Moonlight only — spooky, but you can still see.');
      sfx.click();
      break;
    case 'drawer':
      if (s.drawerOpen) { say(s, 'The drawer is empty now — screwdriver, note and UV torch taken.'); sfx.click(); }
      else if (!s.hasBrass) { say(s, 'LOCK 1: the desk drawer is locked. It wants a small brass key.'); sfx.denied(); s.shake = 0.3; }
      else {
        s.drawerOpen = true; s.hasScrew = true; s.hasNote = true; s.hasUv = true;
        say(s, 'LOCK 1 OPEN! Inside: SCREWDRIVER, torn NOTE and a UV TORCH (press U)!');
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
      } else if (!s.codeDone) {
        s.overlay = 'keypad'; s.entry = '';
        say(s, 'Keypad live. Type the 4-digit code (click or number keys).');
        sfx.click();
      } else {
        s.overlay = 'gears';
        say(s, s.seenWriting
          ? 'Code accepted — now align the 3 gears to the UV writing: 3 · 7 · 5.'
          : 'Code accepted — 3 gears guard the bolt. Their order hides somewhere… UV?');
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
      s.codeDone = true; s.entry = ''; s.flash = 0.6;
      s.overlay = 'gears';
      say(s, s.seenWriting
        ? 'CODE ACCEPTED! Now the gear dial: click each gear to 3 · 7 · 5, then pull TRY.'
        : 'CODE ACCEPTED! But 3 gears still guard the bolt — their order is hidden. UV?');
      sfx.unlock();
    } else {
      s.wrongCodes++; s.entry = '';
      if (s.wrongCodes % 2 === 0) tripAlarm(s, 'Two wrong codes.');
      else {
        s.shake = 0.45;
        say(s, 'Wrong code — the keypad buzzes red. (−25 pts) The clock remembers…');
        sfx.error();
      }
    }
  }
}

// Gear dial: click a wheel to turn it +1 (wraps 9→0); TRY pulls the bolt lever.
export function turnGear(s, i) {
  if (s.overlay !== 'gears') return;
  s.gears[i] = (s.gears[i] + 1) % 10;
  s.gearTurns++;
  sfx.gear();
}
export function tryGears(s) {
  if (s.overlay !== 'gears') return;
  if (s.gears.every((g, i) => g === GEAR_CODE[i])) {
    s.safeOpen = true; s.overlay = null; s.flash = 0.6;
    say(s, 'GEARS ALIGNED 3 · 7 · 5 — LOCK 2 OPEN! An IRON KEY sits in the safe. Click it!');
    sfx.unlock();
  } else {
    tripAlarm(s, 'The gears grind and reject the alignment.');
  }
}

export function tick(s, dt) {
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
  if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);
  if (s.alarmT > 0) s.alarmT = Math.max(0, s.alarmT - dt);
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
