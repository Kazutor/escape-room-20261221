// Entry point: canvas fit, mouse + keyboard input, deterministic ?shot= states.
import { W, H, HOTSPOTS } from './config.js';
import { newState, clickHotspot, keypadDigit, useHint, tick } from './world.js';
import { render, hudButtons, keypadButtons, START_BTN, AGAIN_BTN } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let s = newState();
let scale = 1, ox = 0, oy = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  ox = (canvas.width - W * scale) / 2;
  oy = (canvas.height - H * scale) / 2;
}
addEventListener('resize', resize);
resize();

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * (canvas.width / r.width);
  const py = (e.clientY - r.top) * (canvas.height / r.height);
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}
const inRect = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function restart() { const keepMuted = isMuted(); s = newState(); s.screen = 'play'; setMuted(keepMuted); window.__game = s; }

canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  const h = [...HOTSPOTS].reverse().find((o) => inRect(p, o));
  s.hover = h ? h.id : null;
  canvas.style.cursor = h || s.overlay === 'keypad' ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e);
  for (const b of hudButtons()) {
    if (!inRect(p, b)) continue;
    if (b.id === 'hint') useHint(s);
    else if (b.id === 'mute') { setMuted(!isMuted()); }
    else if (b.id === 'pause' && s.screen === 'play') s.overlay = s.overlay === 'pause' ? null : 'pause';
    return;
  }
  if (s.screen === 'start') {
    if (inRect(p, START_BTN)) { s.screen = 'play'; sfx.unlock(); }
    return;
  }
  if (s.screen === 'win' || s.screen === 'timeup') {
    if (inRect(p, AGAIN_BTN)) restart();
    return;
  }
  if (s.overlay === 'pause') { s.overlay = null; return; }
  if (s.overlay === 'note') { s.overlay = null; sfx.click(); return; }
  if (s.overlay === 'keypad') {
    for (const b of keypadButtons()) {
      if (!inRect(p, b)) continue;
      if (b.label === '✕') { s.overlay = null; s.entry = ''; sfx.click(); }
      else if (b.label === 'DEL') { s.entry = s.entry.slice(0, -1); sfx.click(); }
      else keypadDigit(s, b.label);
      return;
    }
    return;
  }
  // inventory note is readable
  if (s.hasNote && p.y > 620) {
    const inv = ['brass', 'screw', 'note', 'battery', 'iron'].filter((id) =>
      (id === 'brass' && s.hasBrass) || (id === 'screw' && s.hasScrew) ||
      (id === 'note' && s.hasNote) || (id === 'battery' && s.hasBattery && !s.batteryIn) ||
      (id === 'iron' && s.hasIron));
    const i = Math.floor((p.x - 196) / 178);
    if (inv[i] === 'note') { s.overlay = 'note'; sfx.click(); return; }
  }
  const h = [...HOTSPOTS].reverse().find((o) => inRect(p, o));
  if (h) clickHotspot(s, h.id);
});

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (s.screen === 'start' && (k === 'enter' || k === ' ')) { s.screen = 'play'; sfx.unlock(); return; }
  if ((s.screen === 'win' || s.screen === 'timeup') && (k === 'r' || k === 'enter')) { restart(); return; }
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (k === 'r' && s.screen === 'play') { restart(); return; }
  if (k === 'p' && s.screen === 'play') { s.overlay = s.overlay === 'pause' ? null : 'pause'; return; }
  if (k === 'h') { useHint(s); return; }
  if (s.overlay === 'keypad') {
    if (/^[0-9]$/.test(k)) keypadDigit(s, k);
    else if (k === 'backspace') s.entry = s.entry.slice(0, -1);
    else if (k === 'escape') { s.overlay = null; s.entry = ''; }
  } else if (k === 'escape' && s.overlay) s.overlay = null;
});

// Deterministic screenshot states: ?shot=cover|start|play|end
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  if (shot === 'start') { s.screen = 'start'; }
  if (shot === 'play' || shot === 'cover' || shot === 'end') {
    s.screen = 'play';
    s.hasBrass = true; s.drawerOpen = true; s.hasScrew = true; s.hasNote = true;
    s.ventOpen = true; s.hasBattery = true; s.seenClock = true;
    s.timeLeft = 472; s.clicks = 9; s.hintsUsed = 1;
  }
  if (shot === 'cover') {
    // full room in one frame: keypad lit, clock clue, inventory filled, door waiting
    s.batteryIn = true; s.hover = 'safe';
    s.message = 'LOCK 2 keypad live — the stopped clock reads 7:42…';
  }
  if (shot === 'play') {
    s.batteryIn = true; s.overlay = 'keypad'; s.entry = '07';
    s.message = 'Typing the code the clock remembers…';
  }
  if (shot === 'end') {
    s.batteryIn = true; s.safeOpen = true; s.hasIron = true; s.doorOpen = true;
    s.screen = 'win'; s.timeLeft = 318; s.clicks = 14; s.wrongCodes = 1;
    s.message = 'LOCK 3 OPEN — daylight! You escaped!';
  }
}
window.__game = s;
window.__restart = restart;

let last = performance.now(), t = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; t += dt;
  if (!shot) tick(s, dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#081716'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  render(ctx, s, shot ? 1.25 : t, isMuted());
  if (statusEl && statusEl.textContent !== s.message) statusEl.textContent = s.message;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
