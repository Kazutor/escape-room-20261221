// The Clockmaker's Vault II — one room, 3 locks, keypad + gear dial, UV clue, 600 seconds.
// Original escape room: every name, clue and drawing here is invented for this entry.
// Two clue chains answer each other: the stopped clock hides the keypad code in plain
// sight (7:42), and a UV torch reveals glowing wall writing with the gear alignment.
export const W = 1280, H = 720;
export const TITLE = "The Clockmaker's Vault II";
export const SUBTITLE = '1 room · 3 locks · keypad + gear dial · UV clue · 6 finds · escape in 600 s';
export const TIME_LIMIT = 600;
export const CODE = '0742';        // hidden in plain sight: the stopped wall clock reads 7:42
export const GEAR_CODE = [3, 7, 5]; // hidden in UV ink on the wall above the safe
export const ALARM_SECONDS = 30;    // a tripped alarm burns 30 s off the clock

// Clickable regions of the single-frame room (logical 1280x720 coordinates).
export const HOTSPOTS = [
  { id: 'plant',    label: 'Flowerpot',            x: 228, y: 452, w: 118, h: 150 },
  { id: 'books',    label: 'Bookshelf',            x: 196, y: 104, w: 172, h: 352 },
  { id: 'painting', label: 'Gear painting',        x: 392, y: 100, w: 168, h: 158 },
  { id: 'clock',    label: 'Stopped clock · zoom', x: 582, y: 66,  w: 176, h: 196 },
  { id: 'drawer',   label: 'Desk drawer · LOCK 1', x: 404, y: 408, w: 232, h: 128 },
  { id: 'vent',     label: 'Wall vent',            x: 792, y: 96,  w: 122, h: 104 },
  { id: 'writing',  label: 'Blank wall',           x: 756, y: 206, w: 196, h: 78 },
  { id: 'safe',     label: 'Safe + keypad · LOCK 2', x: 716, y: 286, w: 216, h: 262 },
  { id: 'door',     label: 'Vault door · LOCK 3',  x: 962, y: 96,  w: 176, h: 462 },
  { id: 'rug',      label: 'Round rug',            x: 452, y: 548, w: 300, h: 62 },
  { id: 'lamp',     label: 'Hanging lamp',         x: 436, y: 56,  w: 128, h: 44 },
];

export const ITEMS = {
  brass:   { name: 'Brass key',   hint: 'for the drawer' },
  screw:   { name: 'Screwdriver', hint: 'for the vent' },
  note:    { name: 'Torn note',   hint: 'click to read' },
  uv:      { name: 'UV torch',    hint: 'U · violet light' },
  battery: { name: 'Battery',     hint: 'powers keypad' },
  iron:    { name: 'Iron key',    hint: 'for the door' },
};

// The escape plan shown as a checklist HUD; each step checks itself off.
export const PLAN = [
  'Find the brass key',
  'LOCK 1 · drawer',
  'Power the keypad',
  'LOCK 2 · code+gears',
  'LOCK 3 · vault door',
];

export const HINTS = [
  'Something small glints in the flowerpot soil.',
  'A brass key fits a brass lock — try the desk drawer (Lock 1).',
  'Four screws hold the vent. A screwdriver would help.',
  'The safe keypad is dead. It needs power — a battery, say.',
  '“The clock remembers.” Read the stopped clock, hour first, as 4 digits.',
  'The gears want 3 numbers. Shine the UV torch (U) on the wall above the safe.',
  'The iron key from the safe fits the vault door (Lock 3).',
];
