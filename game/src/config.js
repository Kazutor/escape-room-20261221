// The Clockmaker's Vault — one room, 3 locks, 1 keypad, 600 seconds.
// Original escape room: every name, clue and drawing here is invented for this entry.
export const W = 1280, H = 720;
export const TITLE = "The Clockmaker's Vault";
export const SUBTITLE = '1 room · 3 locks · 1 keypad · 5 finds · escape in 600 s';
export const TIME_LIMIT = 600;
export const CODE = '0742'; // hidden in plain sight: the stopped wall clock reads 7:42

// Clickable regions of the single-frame room (logical 1280x720 coordinates).
export const HOTSPOTS = [
  { id: 'plant',    label: 'Flowerpot',        x: 228, y: 452, w: 118, h: 150 },
  { id: 'books',    label: 'Bookshelf',        x: 196, y: 104, w: 172, h: 352 },
  { id: 'painting', label: 'Gear painting',    x: 392, y: 100, w: 168, h: 158 },
  { id: 'clock',    label: 'Stopped clock',    x: 582, y: 66,  w: 176, h: 196 },
  { id: 'drawer',   label: 'Desk drawer · LOCK 1', x: 404, y: 408, w: 232, h: 128 },
  { id: 'vent',     label: 'Wall vent',        x: 792, y: 96,  w: 122, h: 104 },
  { id: 'safe',     label: 'Safe + keypad · LOCK 2', x: 716, y: 286, w: 216, h: 262 },
  { id: 'door',     label: 'Vault door · LOCK 3',    x: 962, y: 96,  w: 176, h: 462 },
  { id: 'rug',      label: 'Round rug',        x: 452, y: 548, w: 300, h: 62 },
  { id: 'lamp',     label: 'Hanging lamp',     x: 436, y: 56,  w: 128, h: 44 },
];

export const ITEMS = {
  brass:   { name: 'Brass key',   hint: 'for the drawer' },
  screw:   { name: 'Screwdriver', hint: 'for the vent' },
  note:    { name: 'Torn note',   hint: '“clock remembers”' },
  battery: { name: 'Battery',     hint: 'powers keypad' },
  iron:    { name: 'Iron key',    hint: 'for the door' },
};

export const HINTS = [
  'Something small glints in the flowerpot soil.',
  'A brass key fits a brass lock — try the desk drawer (Lock 1).',
  'Four screws hold the vent. A screwdriver would help.',
  'The safe keypad is dead. It needs power — a battery, say.',
  '“The clock remembers.” Read the stopped clock, hour first, as 4 digits.',
  'The iron key from the safe fits the vault door (Lock 3).',
];
