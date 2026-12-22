// All art is drawn in code on a 1280x720 canvas: one room, single frame,
// brass-and-teal clockmaker's vault, now with a violet UV layer that reveals
// glowing wall writing. No image files, no network.
import { W, H, TITLE, SUBTITLE, HOTSPOTS, ITEMS, PLAN } from './config.js';
import { inventory, locksOpen, objective, planDone, score, grade } from './world.js';

const C = {
  wall: '#1b4a47', wallDark: '#123331', wallSide: '#0f2b2a', trim: '#e8b34b',
  wood: '#6b4226', woodDark: '#4a2c17', woodLight: '#8a5a33',
  brass: '#e8b34b', brassLight: '#ffd97a', cream: '#fff3d6', ink: '#10201f',
  steel: '#33565e', steelDark: '#1e363d', red: '#e05252', green: '#57d977',
  teal: '#2a7f76', paper: '#f3e5c3', uv: '#b388ff', uvGlow: '#7CFCc8',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function box(ctx, x, y, w, h, fill, stroke, r = 6) {
  rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, str, x, y, size, color = C.cream, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function circle(ctx, x, y, r, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function gear(ctx, x, y, r, teeth, color, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color;
  for (let i = 0; i < teeth; i++) {
    ctx.save(); ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-r * 0.14, -r * 1.18, r * 0.28, r * 0.34); ctx.restore();
  }
  circle(ctx, 0, 0, r, color);
  circle(ctx, 0, 0, r * 0.42, C.wallDark);
  ctx.restore();
}
function lockTag(ctx, x, y, label, open) {
  box(ctx, x, y, 92, 26, open ? '#1d5c33' : '#7a2e2e', open ? C.green : C.red, 13);
  text(ctx, (open ? '✓ ' : '🔒 ') + label, x + 46, y + 14, 14, '#fff', 'center');
}
function keyIcon(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  circle(ctx, -14, 0, 11, null, color, 5);
  ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(26, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(16, 10); ctx.moveTo(26, 0); ctx.lineTo(26, 13); ctx.stroke();
  ctx.restore();
}

// ---------- button geometry (shared with input) ----------
export function hudButtons() {
  return [
    { id: 'hint', label: '💡 HINT (H)', x: 920, y: 10, w: 104, h: 36 },
    { id: 'uv', label: 'UV (U)', x: 1032, y: 10, w: 96, h: 36 },
    { id: 'pause', label: '❚❚', x: 1136, y: 10, w: 52, h: 36 },
    { id: 'mute', label: '🔊', x: 1196, y: 10, w: 52, h: 36 },
  ];
}
export function keypadButtons() {
  const btns = [], x0 = 790, y0 = 300, bw = 92, bh = 62, gap = 14;
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', '✕'];
  labels.forEach((label, i) => {
    btns.push({ id: 'key:' + label, label, x: x0 + (i % 3) * (bw + gap), y: y0 + Math.floor(i / 3) * (bh + gap), w: bw, h: bh });
  });
  return btns;
}
// Gear-dial overlay geometry: 3 clickable wheels, TRY lever, close.
export const GEAR_CENTERS = [{ x: 400, y: 318 }, { x: 640, y: 318 }, { x: 880, y: 318 }];
export function gearButtons() {
  return [
    ...GEAR_CENTERS.map((c, i) => ({ id: 'gear' + i, x: c.x - 112, y: c.y - 112, w: 224, h: 224 })),
    { id: 'try', label: '⚙ TRY THE BOLT', x: 490, y: 498, w: 300, h: 64 },
    { id: 'close', label: '✕', x: 962, y: 92, w: 52, h: 52 },
  ];
}
export const START_BTN = { id: 'start', x: 150, y: 528, w: 400, h: 62 };
export const AGAIN_BTN = { id: 'again', x: 440, y: 528, w: 400, h: 62 };

// ---------- the room ----------
function drawRoom(ctx, s, t) {
  const g = ctx.createLinearGradient(0, 56, 0, 620);
  g.addColorStop(0, '#20534f'); g.addColorStop(1, '#143b38');
  ctx.fillStyle = g; ctx.fillRect(0, 56, W, 564);
  // side walls + back wall frame
  ctx.fillStyle = C.wallSide;
  ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(170, 100); ctx.lineTo(170, 470); ctx.lineTo(0, 620); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 56); ctx.lineTo(1150, 100); ctx.lineTo(1150, 470); ctx.lineTo(W, 620); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.35)'; ctx.lineWidth = 3;
  ctx.strokeRect(170, 100, 980, 370);
  // wallpaper diamonds
  ctx.fillStyle = 'rgba(255,243,214,0.05)';
  for (let x = 200; x < 1140; x += 56) for (let y = 120; y < 460; y += 56) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  }
  // ceiling pipe with joints + a valve wheel
  ctx.fillStyle = '#274b4a'; ctx.fillRect(170, 78, 980, 12);
  ctx.fillStyle = 'rgba(255,243,214,0.18)'; ctx.fillRect(170, 80, 980, 3);
  for (const px of [300, 560, 820, 1080]) box(ctx, px, 74, 16, 20, C.brass, C.woodDark, 3);
  gear(ctx, 1118, 118, 17, 8, 'rgba(224,82,82,0.75)', t * 0.05);
  // cobweb in the top-left corner
  ctx.strokeStyle = 'rgba(255,243,214,0.35)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const a = (i / 4) * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(172, 102);
    ctx.lineTo(172 + Math.cos(a) * 64, 102 + Math.sin(a) * 64); ctx.stroke();
  }
  for (const r of [22, 40, 58]) { ctx.beginPath(); ctx.arc(172, 102, r, 0, Math.PI / 2); ctx.stroke(); }
  // wainscot
  ctx.fillStyle = '#0e2a28'; ctx.fillRect(170, 430, 980, 40);
  ctx.fillStyle = C.trim; ctx.fillRect(170, 428, 980, 3);
  // floor planks in perspective
  const fg = ctx.createLinearGradient(0, 470, 0, 620);
  fg.addColorStop(0, '#5a3a20'); fg.addColorStop(1, '#3c2513');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.moveTo(0, 620); ctx.lineTo(170, 470); ctx.lineTo(1150, 470); ctx.lineTo(W, 620); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    ctx.beginPath(); ctx.moveTo(170 + i * 98, 470); ctx.lineTo(i * 128, 620); ctx.stroke();
  }
  for (const y of [505, 545, 588]) { ctx.beginPath(); ctx.moveTo(0, y + 18); ctx.lineTo(W, y + 18); ctx.stroke(); }
  // round rug with a diamond border
  const rugX = s.rugMoved ? 700 : 602;
  ctx.save(); ctx.translate(rugX, 578); ctx.scale(1, 0.24);
  circle(ctx, 0, 0, 158, '#7a2e3a'); circle(ctx, 0, 0, 128, '#93394a');
  circle(ctx, 0, 0, 92, '#7a2e3a'); circle(ctx, 0, 0, 46, C.brass);
  ctx.fillStyle = 'rgba(255,217,122,0.8)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save(); ctx.translate(Math.cos(a) * 142, Math.sin(a) * 142); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14); ctx.restore();
  }
  ctx.restore();
  gear(ctx, 120, 300, 44, 9, 'rgba(232,179,75,0.20)', t * 0.05);
  gear(ctx, 1212, 210, 36, 8, 'rgba(232,179,75,0.16)', -t * 0.04);
  drawBookshelf(ctx, s);
  drawPainting(ctx, s, t);
  drawClock(ctx, s);
  drawVent(ctx, s);
  drawDesk(ctx, s);
  drawPlant(ctx, s, t);
  drawSafe(ctx, s, t);
  drawDoor(ctx, s, t);
  drawSconce(ctx, 380, 318, s);
  drawSconce(ctx, 948, 318, s);
  drawLamp(ctx, s, t);
  // drifting dust motes in the lamplight
  ctx.fillStyle = 'rgba(255,243,214,0.35)';
  for (let i = 0; i < 26; i++) {
    const dx = 200 + ((i * 173 + t * (6 + (i % 5) * 2)) % 900);
    const dy = 120 + ((i * 97 + Math.sin(t * 0.7 + i) * 14 + 340) % 340);
    ctx.fillRect(dx, dy, 2.4, 2.4);
  }
  if (!s.lampOn && !s.uvOn) { ctx.fillStyle = 'rgba(4,10,24,0.45)'; ctx.fillRect(0, 56, W, 564); }
  if (s.uvOn) drawUvLayer(ctx, s, t);
}

function drawSconce(ctx, x, y, s) {
  if (s.lampOn && !s.uvOn) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 90);
    g.addColorStop(0, 'rgba(255,217,122,0.30)'); g.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 90, y - 90, 180, 180);
  }
  box(ctx, x - 5, y + 8, 10, 26, C.brass, C.woodDark, 3);
  circle(ctx, x, y, 11, s.lampOn ? '#fff3b0' : '#5a6a6a', C.brass, 2);
}

// Violet UV layer: the room darkens, hidden ink glows — the second clue chain.
function drawUvLayer(ctx, s, t) {
  ctx.fillStyle = 'rgba(30,8,74,0.52)';
  ctx.fillRect(0, 56, W, 564);
  const beam = ctx.createRadialGradient(854, 244, 30, 854, 244, 430);
  beam.addColorStop(0, 'rgba(150,90,255,0.30)'); beam.addColorStop(1, 'rgba(150,90,255,0)');
  ctx.fillStyle = beam; ctx.fillRect(424, 56, 856, 564);
  ctx.save();
  ctx.shadowColor = C.uvGlow; ctx.shadowBlur = 16 + Math.sin(t * 3) * 4;
  ctx.save(); ctx.translate(884, 244); ctx.rotate(-0.035);
  text(ctx, 'the gears remember', 0, -20, 19, C.uvGlow, 'center');
  text(ctx, '3 · 7 · 5', 0, 16, 44, '#c8ffe4', 'center');
  ctx.restore();
  // a glowing handprint beside the desk drawer
  ctx.fillStyle = 'rgba(124,252,200,0.85)';
  ctx.beginPath(); ctx.ellipse(682, 394, 16, 18, 0.15, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(668 + i * 9.5, 370 - (i === 1 || i === 2 ? 6 : 0), 4, 11, (i - 1.5) * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(700, 392, 4.5, 10, 0.7, 0, Math.PI * 2); ctx.fill(); // thumb
  // footprints trail from the drawer across the floor to the safe
  for (let i = 0; i < 6; i++) {
    const fx = 560 + i * 52, fy = 540 + (i % 2 ? 14 : -4);
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(0.5); ctx.scale(1, 0.45);
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(124,252,200,0.55)'; ctx.fill(); ctx.restore();
  }
  // scratched tally marks near the clock
  ctx.strokeStyle = 'rgba(124,252,200,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(596 + i * 12, 286); ctx.lineTo(592 + i * 12, 308); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(590, 306); ctx.lineTo(642, 288); ctx.stroke();
  ctx.restore();
  // violet vignette so the glow reads at thumbnail size
  const v = ctx.createRadialGradient(640, 338, 320, 640, 338, 820);
  v.addColorStop(0, 'rgba(20,4,50,0)'); v.addColorStop(1, 'rgba(20,4,50,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 56, W, 564);
}

function drawBookshelf(ctx, s) {
  box(ctx, 196, 104, 172, 368, C.woodDark, C.woodLight, 4);
  const cols = ['#b94a48', '#2a7f76', '#e8b34b', '#4a6fa5', '#7a4a8a', '#c96f2e', '#3f7a3a'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const y = 128 + shelf * 88;
    ctx.fillStyle = C.wood; ctx.fillRect(206, y + 62, 152, 8);
    let x = 210;
    for (let i = 0; i < 7 && x < 340; i++) {
      const bw = 15 + ((shelf * 7 + i * 13) % 9), bh = 44 + ((shelf + i * 7) % 16);
      box(ctx, x, y + 62 - bh, bw, bh, cols[(shelf * 3 + i) % cols.length], 'rgba(0,0,0,0.4)', 2);
      ctx.fillStyle = 'rgba(255,243,214,0.75)'; ctx.fillRect(x + 3, y + 62 - bh + 7, bw - 6, 3);
      x += bw + 3;
    }
  }
  if (s.seenBooks) text(ctx, 'no key here…', 282, 492, 14, C.cream, 'center');
}

function drawPainting(ctx, s, t) {
  box(ctx, 392, 100, 168, 158, C.brass, C.woodDark, 4);
  box(ctx, 402, 110, 148, 138, '#10282e', null, 2);
  gear(ctx, 452, 168, 34, 9, C.brass, t * 0.1);
  gear(ctx, 508, 196, 24, 8, '#2a7f76', -t * 0.13);
  gear(ctx, 512, 140, 17, 7, '#c96f2e', t * 0.16);
  circle(ctx, 428, 132, 3, C.cream); circle(ctx, 532, 226, 3, C.cream); circle(ctx, 478, 122, 2, C.cream);
  box(ctx, 438, 262, 76, 18, C.paper, C.woodDark, 3);
  text(ctx, 'E. Voss · 1893', 476, 272, 11, C.ink, 'center');
}

function clockFace(ctx, x, y, r) {
  circle(ctx, x, y, r + 10, C.woodDark, C.brass, 5);
  circle(ctx, x, y, r, C.paper, C.woodDark, 3);
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    text(ctx, String(i), x + Math.cos(a) * (r - 18), y + Math.sin(a) * (r - 18),
      (i % 3 === 0 ? 22 : 15) * (r / 82), C.ink, 'center');
  }
  // stopped at 7:42 — the clue hiding in plain sight
  const hourA = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 9 * (r / 82);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(hourA) * r * 0.51, y + Math.sin(hourA) * r * 0.51); ctx.stroke();
  ctx.lineWidth = 6 * (r / 82);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(minA) * r * 0.78, y + Math.sin(minA) * r * 0.78); ctx.stroke();
  circle(ctx, x, y, 8 * (r / 82), C.brass, C.ink, 2);
}

function drawClock(ctx, s) {
  clockFace(ctx, 670, 164, 82);
  box(ctx, 600, 262, 112, 24, C.paper, C.woodDark, 4);
  text(ctx, 'stopped at 7:42', 656, 275, 14, C.ink, 'center');
}

function drawVent(ctx, s) {
  box(ctx, 792, 96, 122, 104, s.ventOpen ? '#0a1a1c' : C.steel, C.steelDark, 6);
  if (!s.ventOpen) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(806, 118 + i * 20); ctx.lineTo(900, 118 + i * 20); ctx.stroke(); }
    for (const [sx, sy] of [[804, 108], [902, 108], [804, 188], [902, 188]]) {
      circle(ctx, sx, sy, 6, C.brassLight, C.ink, 1);
      ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(232,179,75,0.35)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(806, 186); ctx.lineTo(806, 112); ctx.lineTo(900, 112); ctx.stroke();
    if (!s.hasBattery) drawItemIcon(ctx, 'battery', 853, 152, 1.1);
    else text(ctx, 'empty ✓', 853, 152, 15, 'rgba(255,243,214,0.7)', 'center');
  }
}

function drawDesk(ctx, s) {
  box(ctx, 384, 396, 272, 20, C.woodLight, C.woodDark, 4);           // desktop
  box(ctx, 396, 416, 22, 122, C.woodDark, null, 3);
  box(ctx, 622, 416, 22, 122, C.woodDark, null, 3);
  // papers, ink pot, a loose gear on top
  ctx.save(); ctx.translate(452, 388); ctx.rotate(-0.08); box(ctx, -42, -12, 84, 24, C.paper, '#b8a888', 2); ctx.restore();
  ctx.strokeStyle = 'rgba(16,32,31,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(420, 382 + i * 7); ctx.lineTo(482, 380 + i * 7); ctx.stroke(); }
  circle(ctx, 596, 388, 11, '#1c2b4a', C.brass, 2);
  gear(ctx, 548, 386, 15, 8, C.brass, 0.4);
  // drawer (LOCK 1)
  const dy = s.drawerOpen ? 442 : 424;
  box(ctx, 430, dy, 180, 76, s.drawerOpen ? '#54341c' : C.wood, C.woodDark, 5);
  box(ctx, 442, dy + 10, 156, 56, s.drawerOpen ? '#2e1c0e' : '#7a4c28', 'rgba(0,0,0,0.35)', 4);
  if (s.drawerOpen) {
    text(ctx, 'empty — taken ✓', 520, dy + 38, 15, C.brassLight, 'center');
  } else {
    circle(ctx, 520, dy + 30, 13, C.brass, C.ink, 2);
    circle(ctx, 520, dy + 27, 4, C.ink);
    ctx.fillStyle = C.ink; ctx.fillRect(517, dy + 27, 6, 11);
    text(ctx, 'desk drawer', 520, dy + 58, 14, C.cream, 'center');
  }
  lockTag(ctx, 474, 348, 'LOCK 1', s.drawerOpen);
}

function drawPlant(ctx, s, t) {
  const sway = Math.sin(t * 1.2) * 3;
  ctx.strokeStyle = '#2e7a3a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const [dx, dy] of [[-38, -88], [-14, -112], [14, -118], [40, -92], [0, -84]]) {
    ctx.beginPath(); ctx.moveTo(287, 512);
    ctx.quadraticCurveTo(287 + dx * 0.5 + sway, 512 + dy * 0.6, 287 + dx + sway, 512 + dy); ctx.stroke();
    ctx.save(); ctx.translate(287 + dx + sway, 512 + dy); ctx.rotate(dx * 0.02);
    ctx.fillStyle = '#3f9a4a'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#a34a2e';
  ctx.beginPath(); ctx.moveTo(240, 512); ctx.lineTo(334, 512); ctx.lineTo(318, 596); ctx.lineTo(256, 596); ctx.closePath(); ctx.fill();
  box(ctx, 232, 496, 110, 24, '#bf5a38', '#7a3520', 5);
  ctx.fillStyle = '#3a2716'; ctx.fillRect(244, 502, 86, 10);
  if (!s.hasBrass) {
    const glint = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.save(); ctx.globalAlpha = glint;
    keyIcon(ctx, 300, 500, 0.75, C.brassLight);
    text(ctx, '✦', 322, 484, 22, C.brassLight, 'center');
    ctx.restore();
  }
}

function drawSafe(ctx, s, t) {
  box(ctx, 716, 286, 216, 262, C.steel, C.steelDark, 12);
  box(ctx, 732, 302, 184, 230, s.safeOpen ? '#0d2027' : '#3d6570', 'rgba(0,0,0,0.4)', 10);
  text(ctx, 'SAFE', 824, 326, 20, C.cream, 'center');
  if (s.safeOpen) {
    // door swung open, iron key glowing inside
    box(ctx, 700, 302, 34, 230, C.steel, C.steelDark, 8);
    if (!s.hasIron) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 3);
      ctx.save(); ctx.globalAlpha = pulse;
      circle(ctx, 824, 424, 52, 'rgba(255,217,122,0.25)');
      keyIcon(ctx, 824, 424, 1.7, C.brassLight);
      ctx.restore();
      text(ctx, 'IRON KEY — click!', 824, 496, 17, C.brassLight, 'center');
    } else text(ctx, 'empty ✓', 824, 424, 18, C.cream, 'center');
  } else {
    // 3-gear combination dial: wheels show their current digits
    for (let i = 0; i < 3; i++) {
      const gx = 754 + i * 40, gy = 398;
      gear(ctx, gx, gy, 17, 9, s.codeDone ? C.brass : '#8a6a30', s.gears[i] * 0.628);
      circle(ctx, gx, gy, 11, C.steelDark, C.brass, 2);
      text(ctx, String(s.gears[i]), gx, gy + 1, 14, s.codeDone ? C.brassLight : '#9db8be', 'center');
    }
    text(ctx, s.codeDone ? 'gears — click safe' : 'gear dial · 3 wheels', 794, 440, 12.5, 'rgba(255,243,214,0.9)', 'center');
    // mini keypad, lit when powered
    const lit = s.batteryIn;
    box(ctx, 856, 352, 52, 92, lit ? '#12351f' : '#14242a', lit ? C.green : '#0c171b', 6);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      circle(ctx, 868 + c * 14, 366 + r * 19, 5, lit ? C.green : '#2c454e');
    }
    text(ctx, s.codeDone ? 'CODE ✓' : lit ? 'KEYPAD ON' : 'keypad dead', 882, 462, 12,
      s.codeDone || lit ? C.green : '#9db8be', 'center');
    // handle
    ctx.strokeStyle = C.brass; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(758, 500); ctx.lineTo(890, 500); ctx.stroke();
    circle(ctx, 758, 500, 9, C.brass); circle(ctx, 890, 500, 9, C.brass);
  }
  lockTag(ctx, 716, 252, 'LOCK 2', s.safeOpen);
}

function drawDoor(ctx, s, t) {
  if (s.doorOpen) {
    const g = ctx.createLinearGradient(962, 96, 1138, 558);
    g.addColorStop(0, '#fff7d9'); g.addColorStop(1, '#ffd97a');
    ctx.fillStyle = g; ctx.fillRect(962, 96, 176, 462);
    circle(ctx, 1050, 210, 44, '#fffbe8');
    text(ctx, '☀', 1050, 212, 52, '#e8a33d', 'center');
    ctx.save(); ctx.translate(962, 96); ctx.transform(1, 0, -0.22, 1, 0, 0);
    box(ctx, -86, 0, 86, 462, '#2a5a54', C.brass, 6); ctx.restore();
    text(ctx, 'ESCAPED!', 1050, 330, 30, '#7a4c00', 'center');
  } else {
    box(ctx, 962, 96, 176, 462, '#26524c', C.brass, 10);
    box(ctx, 982, 118, 136, 180, '#1d423d', 'rgba(232,179,75,0.5)', 8);
    box(ctx, 982, 322, 136, 150, '#1d423d', 'rgba(232,179,75,0.5)', 8);
    circle(ctx, 1050, 196, 40, '#0e2a3a', C.brass, 5);   // porthole: night outside
    circle(ctx, 1066, 182, 13, C.cream);
    circle(ctx, 1030, 214, 2.5, C.cream); circle(ctx, 1078, 220, 2.5, C.cream);
    gear(ctx, 1050, 396, 30, 9, 'rgba(232,179,75,0.55)', t * 0.03);
    // keyhole plate
    circle(ctx, 1004, 330, 17, C.brass, C.ink, 2);
    circle(ctx, 1004, 325, 5, C.ink); ctx.fillStyle = C.ink; ctx.fillRect(1000, 325, 8, 15);
    text(ctx, 'VAULT DOOR', 1050, 508, 17, C.cream, 'center');
    // three bolt lights: one per lock
    const bolts = [s.drawerOpen, s.safeOpen, s.doorOpen];
    bolts.forEach((open, i) => {
      circle(ctx, 1006 + i * 44, 540, 12, open ? C.green : C.red, C.ink, 2);
      text(ctx, String(i + 1), 1006 + i * 44, 541, 13, '#fff', 'center');
    });
  }
  lockTag(ctx, 1004, 62, 'LOCK 3', s.doorOpen);
}

function drawLamp(ctx, s, t) {
  ctx.strokeStyle = '#0c1c1b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(500, 56); ctx.lineTo(500, 84); ctx.stroke();
  ctx.fillStyle = C.brass;
  ctx.beginPath(); ctx.moveTo(458, 110); ctx.lineTo(542, 110); ctx.lineTo(520, 82); ctx.lineTo(480, 82); ctx.closePath(); ctx.fill();
  if (s.lampOn && !s.uvOn) {
    const g = ctx.createRadialGradient(560, 160, 10, 560, 160, 420);
    g.addColorStop(0, 'rgba(255,217,122,0.26)'); g.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = g; ctx.fillRect(140, 56, 900, 520);
    circle(ctx, 500, 116, 12, '#fff3b0');
  }
}

// ---------- inventory icons ----------
export function drawItemIcon(ctx, id, x, y, sc = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  if (id === 'brass') keyIcon(ctx, 0, 0, 1.05, C.brassLight);
  else if (id === 'iron') keyIcon(ctx, 0, 0, 1.25, '#cfd8dc');
  else if (id === 'screw') {
    ctx.rotate(-0.7); ctx.lineCap = 'round';
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 26); ctx.stroke();
    box(ctx, -9, -30, 18, 26, C.red, '#7a2e2e', 6);
  } else if (id === 'note') {
    ctx.rotate(-0.12); box(ctx, -20, -26, 40, 52, C.paper, '#b8a888', 3);
    ctx.strokeStyle = 'rgba(16,32,31,0.7)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-13, -14 + i * 10); ctx.lineTo(13 - (i % 2) * 7, -14 + i * 10); ctx.stroke(); }
    text(ctx, 'UV?', 0, 20, 11, '#5e35b1', 'center');
  } else if (id === 'uv') {
    ctx.rotate(0.5);
    // violet beam
    ctx.fillStyle = 'rgba(150,90,255,0.45)';
    ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(6, -14); ctx.lineTo(20, -38); ctx.lineTo(-20, -38);
    ctx.closePath(); ctx.fill();
    box(ctx, -8, -16, 16, 12, '#5e35b1', C.uv, 3);      // torch head
    box(ctx, -6, -4, 12, 30, '#263238', '#546e7a', 4);  // body
    circle(ctx, 0, -10, 4, '#e1bee7');
  } else if (id === 'battery') {
    box(ctx, -13, -26, 26, 52, '#2e7a3a', '#17401f', 5);
    box(ctx, -6, -33, 12, 8, '#cfd8dc', null, 2);
    text(ctx, '⚡', 0, 2, 24, '#ffe97a', 'center');
  }
  ctx.restore();
}

// ---------- HUD + checklist + inventory + message ----------
function fmtTime(sec) {
  const m = Math.floor(sec / 60), ss = Math.floor(sec % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
function drawHud(ctx, s, muted) {
  ctx.fillStyle = '#0d2422'; ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = C.trim; ctx.fillRect(0, 56, W, 3);
  text(ctx, '⚙ ' + TITLE, 16, 29, 19, C.brassLight);
  text(ctx, objective(s), 548, 29, 16.5, C.cream, 'center');
  const urgent = s.timeLeft < 60 && s.screen === 'play';
  box(ctx, 776, 9, 136, 38, urgent ? '#7a2e2e' : '#173b38', urgent ? C.red : C.trim, 19);
  text(ctx, '⏱ ' + fmtTime(Math.max(0, s.timeLeft)), 844, 29, 21, '#fff', 'center');
  for (const b of hudButtons()) {
    const isUv = b.id === 'uv';
    const uvLit = isUv && s.uvOn;
    box(ctx, b.x, b.y, b.w, b.h,
      uvLit ? '#4a148c' : '#173b38',
      isUv ? C.uv : C.trim, 10);
    const label = b.id === 'mute' ? (muted ? '♪✕' : '♪')
      : isUv ? (s.hasUv ? (s.uvOn ? 'UV ON' : 'UV (U)') : 'UV ?')
      : b.label;
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 16,
      isUv && !s.hasUv ? 'rgba(255,243,214,0.45)' : uvLit ? '#e1bee7' : C.cream, 'center');
  }
}
// Escape-plan checklist: 5 steps tick themselves off, lock pips on top.
function drawChecklist(ctx, s) {
  if (s.screen !== 'play') return;
  const done = planDone(s);
  const x = 8, y = 66, w = 192, h = 40 + PLAN.length * 27;
  box(ctx, x, y, w, h, 'rgba(10,28,26,0.88)', 'rgba(232,179,75,0.7)', 12);
  text(ctx, 'ESCAPE PLAN', x + 12, y + 20, 14, C.brassLight);
  const bolts = [s.drawerOpen, s.safeOpen, s.doorOpen];
  bolts.forEach((open, i) => {
    circle(ctx, x + 128 + i * 23, y + 20, 9, open ? C.green : C.red, C.ink, 1.5);
    text(ctx, String(i + 1), x + 128 + i * 23, y + 21, 11, '#fff', 'center');
  });
  PLAN.forEach((label, i) => {
    const ry = y + 52 + i * 27;
    const isNext = !done[i] && done.slice(0, i).every(Boolean);
    circle(ctx, x + 20, ry, 9, done[i] ? C.green : 'transparent',
      done[i] ? C.green : isNext ? C.brassLight : 'rgba(255,243,214,0.4)', 2);
    if (done[i]) text(ctx, '✓', x + 20, ry + 1, 13, '#0d2422', 'center');
    text(ctx, label, x + 38, ry + 1, 13.5,
      done[i] ? 'rgba(255,243,214,0.55)' : isNext ? C.brassLight : C.cream,
      'left', isNext ? 800 : 600);
  });
}
function drawInventory(ctx, s) {
  ctx.fillStyle = '#0d2422'; ctx.fillRect(0, 620, W, 100);
  ctx.fillStyle = C.trim; ctx.fillRect(0, 620, W, 3);
  text(ctx, 'INVENTORY', 92, 656, 17, C.brassLight, 'center');
  text(ctx, `locks ${locksOpen(s)}/3 · score ${score(s)}`, 92, 686, 15, C.cream, 'center');
  const inv = inventory(s);
  for (let i = 0; i < 6; i++) {
    const x = 196 + i * 154, y = 632;
    const id = inv[i];
    const uvLit = id === 'uv' && s.uvOn;
    box(ctx, x, y, 146, 76,
      uvLit ? '#311b5e' : id ? '#1d423d' : 'rgba(255,243,214,0.05)',
      uvLit ? C.uv : id ? C.brass : 'rgba(255,243,214,0.25)', 10);
    if (id) {
      drawItemIcon(ctx, id, x + 30, y + 38, 0.9);
      text(ctx, ITEMS[id].name, x + 94, y + 26, 15, C.cream, 'center');
      text(ctx, ITEMS[id].hint, x + 94, y + 52, 11, 'rgba(255,243,214,0.75)', 'center', 600);
    } else {
      text(ctx, '— empty —', x + 73, y + 39, 14, 'rgba(255,243,214,0.4)', 'center', 600);
    }
  }
  text(ctx, 'click objects · U = UV', 1196, 648, 13, 'rgba(255,243,214,0.75)', 'center', 600);
  text(ctx, 'H hint · P pause', 1196, 672, 13, 'rgba(255,243,214,0.75)', 'center', 600);
  text(ctx, 'R restart · M mute', 1196, 696, 13, 'rgba(255,243,214,0.75)', 'center', 600);
}
function drawMessage(ctx, s) {
  if (!s.message || s.overlay || s.screen !== 'play') return;
  ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
  const w = Math.min(1120, ctx.measureText(s.message).width + 48);
  box(ctx, 640 - w / 2, 566, w, 42, 'rgba(13,36,34,0.92)', s.uvOn ? C.uv : C.brass, 21);
  text(ctx, s.message, 640, 588, 19, C.cream, 'center');
}
function drawHover(ctx, s) {
  if (s.screen !== 'play' || s.overlay || !s.hover) return;
  const h = HOTSPOTS.find((o) => o.id === s.hover);
  if (!h) return;
  const label = h.id === 'writing' && s.uvOn ? 'Glowing writing · gears 3·7·5' : h.label;
  ctx.save();
  ctx.strokeStyle = C.brassLight; ctx.lineWidth = 3; ctx.setLineDash([9, 6]);
  rr(ctx, h.x, h.y, h.w, h.h, 12); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(label).width + 30;
  const lx = Math.max(8, Math.min(W - w - 8, h.x + h.w / 2 - w / 2 + (h.id === 'safe' ? 56 : 0)));
  const ly = Math.max(64, h.y - 40);
  box(ctx, lx, ly, w, 32, C.brass, C.woodDark, 16);
  text(ctx, label, lx + w / 2, ly + 17, 17, C.ink, 'center');
  ctx.restore();
}

// ---------- overlays ----------
function panel(ctx, x, y, w, h) {
  box(ctx, x + 6, y + 8, w, h, 'rgba(0,0,0,0.45)', null, 18);
  box(ctx, x, y, w, h, 'rgba(16,42,40,0.97)', C.brass, 18);
}
function bigButton(ctx, b, label) {
  box(ctx, b.x, b.y, b.w, b.h, C.brass, C.woodDark, 16);
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 26, C.ink, 'center');
}
function drawStart(ctx, s) {
  ctx.fillStyle = 'rgba(6,18,17,0.55)'; ctx.fillRect(0, 56, W, 564);
  panel(ctx, 70, 84, 560, 524);
  text(ctx, '⚙  E S C A P E   R O O M  ⚙', 350, 124, 19, '#7fd8cc', 'center');
  text(ctx, TITLE, 350, 166, 40, C.brassLight, 'center');
  text(ctx, SUBTITLE, 350, 204, 15.5, C.cream, 'center');
  const lines = [
    '🔒  LOCK 1 — desk drawer, opened by a hidden key',
    '▦  LOCK 2 — keypad code in plain sight + 3-gear dial',
    '✦  UV torch reveals glowing writing on the wall',
    '🗝  LOCK 3 — vault door, opened by the safe’s prize',
    '🎒  6 finds · 11 things to poke · escape-plan HUD',
    '⚠  Alarms burn 30 s · hints 50 pts · wrong codes 25',
  ];
  lines.forEach((l, i) => text(ctx, l, 112, 248 + i * 38, 18, C.cream));
  text(ctx, 'Mouse: click objects    Keys: 0–9 keypad · U UV · H hint', 350, 486, 16.5, 'rgba(255,243,214,0.85)', 'center', 600);
  text(ctx, 'P pause · R restart · M mute', 350, 512, 16.5, 'rgba(255,243,214,0.85)', 'center', 600);
  bigButton(ctx, START_BTN, '▶  START — 600 SECONDS');
}
function drawKeypad(ctx, s) {
  ctx.fillStyle = 'rgba(6,18,17,0.45)'; ctx.fillRect(0, 56, W, 564);
  panel(ctx, 700, 76, 500, 532);
  text(ctx, '▦ SAFE KEYPAD · LOCK 2', 950, 118, 27, C.brassLight, 'center');
  box(ctx, 790, 146, 320, 74, '#0a2413', C.green, 12);
  for (let i = 0; i < 4; i++) {
    const ch = s.entry[i] || '·';
    text(ctx, ch, 838 + i * 76, 185, 52, s.entry[i] ? '#8dff9e' : 'rgba(141,255,158,0.4)', 'center');
  }
  text(ctx, 'a clue in this room hides the code in plain sight…', 950, 252, 17, C.cream, 'center', 600);
  text(ctx, s.hasNote ? 'your note says: “The clock remembers.”' : 'hour first, then minutes — 4 digits', 950, 278, 16, C.brassLight, 'center', 600);
  for (const b of keypadButtons()) {
    const special = b.label === 'DEL' || b.label === '✕';
    box(ctx, b.x, b.y, b.w, b.h, special ? '#7a2e2e' : '#26524c', special ? C.red : C.brass, 12);
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, special ? 22 : 30, '#fff', 'center');
  }
}
// The gear dial: 3 toothed wheels, click to turn +1, TRY pulls the bolt lever.
function drawGears(ctx, s, t) {
  ctx.fillStyle = 'rgba(6,18,17,0.5)'; ctx.fillRect(0, 56, W, 564);
  panel(ctx, 240, 76, 800, 532);
  text(ctx, '⚙ GEAR DIAL · LOCK 2 — SECOND HALF', 640, 122, 28, C.brassLight, 'center');
  text(ctx, s.seenWriting
    ? 'the UV writing said: align the gears to  3 · 7 · 5'
    : '3 gears guard the bolt — their order hides in violet light…',
    640, 158, 18, s.seenWriting ? C.uvGlow : C.cream, 'center', 600);
  GEAR_CENTERS.forEach((c, i) => {
    // notch marker the digit must meet
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.moveTo(c.x - 14, c.y - 138); ctx.lineTo(c.x + 14, c.y - 138); ctx.lineTo(c.x, c.y - 114);
    ctx.closePath(); ctx.fill();
    gear(ctx, c.x, c.y, 96, 12, i === 1 ? '#c96f2e' : C.brass, s.gears[i] * 0.628 + t * 0.02);
    circle(ctx, c.x, c.y, 52, C.steelDark, C.woodDark, 4);
    text(ctx, String(s.gears[i]), c.x, c.y + 2, 64, C.brassLight, 'center');
    text(ctx, 'click = turn +1', c.x, c.y + 128, 15, 'rgba(255,243,214,0.8)', 'center', 600);
  });
  text(ctx, `now showing  ${s.gears.join(' · ')}`, 640, 472, 20, C.cream, 'center');
  for (const b of gearButtons()) {
    if (b.id === 'try') bigButton(ctx, b, b.label);
    if (b.id === 'close') {
      box(ctx, b.x, b.y, b.w, b.h, '#7a2e2e', C.red, 12);
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 24, '#fff', 'center');
    }
  }
  text(ctx, 'a wrong try trips the alarm: −30 s', 640, 584, 15, '#ff9d9d', 'center', 600);
}
function drawNote(ctx, s) {
  ctx.fillStyle = 'rgba(6,18,17,0.5)'; ctx.fillRect(0, 56, W, 564);
  panel(ctx, 410, 170, 460, 340);
  text(ctx, '📜 TORN NOTE', 640, 222, 26, C.brassLight, 'center');
  text(ctx, '“The clock remembers', 640, 284, 26, C.cream, 'center');
  text(ctx, 'the minute it stopped.', 640, 322, 26, C.cream, 'center');
  text(ctx, 'The wall forgets nothing —', 640, 372, 23, C.uvGlow, 'center');
  text(ctx, 'shine violet (U) and read.”', 640, 404, 23, C.uvGlow, 'center');
  text(ctx, 'click anywhere to put it away', 640, 472, 16, 'rgba(255,243,214,0.8)', 'center', 600);
}
// Magnifier zoom on the stopped clock — the clue in plain sight, enlarged.
function drawClockZoom(ctx, s) {
  ctx.fillStyle = 'rgba(6,18,17,0.55)'; ctx.fillRect(0, 56, W, 564);
  panel(ctx, 340, 76, 600, 532);
  text(ctx, '🔍 STOPPED CLOCK — MAGNIFIED', 640, 122, 26, C.brassLight, 'center');
  clockFace(ctx, 640, 318, 138);
  // magnifier ring over the hands
  circle(ctx, 706, 386, 74, 'rgba(180,230,255,0.10)', C.brass, 7);
  ctx.strokeStyle = C.woodDark; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(758, 438); ctx.lineTo(824, 504); ctx.stroke();
  text(ctx, 'hour hand past 7 · minute hand on 42', 640, 510, 20, C.cream, 'center', 600);
  text(ctx, '“the clock remembers” — 7:42', 640, 544, 22, C.brassLight, 'center');
  text(ctx, 'click anywhere to step back', 640, 582, 15, 'rgba(255,243,214,0.8)', 'center', 600);
}
function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,18,17,0.6)'; ctx.fillRect(0, 56, W, 564);
  panel(ctx, 440, 230, 400, 240);
  text(ctx, '❚❚ PAUSED', 640, 300, 38, C.brassLight, 'center');
  text(ctx, 'P or click to resume · R restart', 640, 370, 18, C.cream, 'center', 600);
}
function drawEnd(ctx, s) {
  const win = s.screen === 'win';
  ctx.fillStyle = win ? 'rgba(6,18,17,0.35)' : 'rgba(20,6,6,0.6)';
  ctx.fillRect(0, 56, W, 564);
  panel(ctx, 340, 96, 600, 514);
  text(ctx, win ? '☀ YOU ESCAPED!' : '⏱ TIME UP', 640, 156, 46, win ? C.brassLight : C.red, 'center');
  text(ctx, win ? 'All 3 locks open — code, gears and key. The Vault is behind you.' : 'The vault keeps its secret… this time.', 640, 200, 18, C.cream, 'center', 600);
  const rows = [
    ['Locks opened', `${locksOpen(s)} / 3`],
    ['Time left', fmtTime(Math.max(0, s.timeLeft))],
    ['Hints used', String(s.hintsUsed)],
    ['Wrong codes', String(s.wrongCodes)],
    ['Alarms tripped', String(s.alarms)],
    ['Gear turns', String(s.gearTurns)],
    ['Objects clicked', String(s.clicks)],
    ['SCORE', String(score(s))],
  ];
  rows.forEach(([k, v], i) => {
    const y = 238 + i * 32, last = i === rows.length - 1;
    text(ctx, k, 440, y, last ? 24 : 18, last ? C.brassLight : C.cream);
    text(ctx, v, 840, y, last ? 28 : 18, last ? C.brassLight : C.cream, 'right');
  });
  if (win) {
    text(ctx, 'grade', 592, 490, 14, 'rgba(255,243,214,0.8)', 'center', 600);
    circle(ctx, 640, 490, 26, C.brass, C.woodDark, 3);
    text(ctx, grade(s), 640, 492, 32, C.ink, 'center');
  }
  bigButton(ctx, AGAIN_BTN, win ? '↻  PLAY AGAIN' : '↻  TRY AGAIN');
}

export function render(ctx, s, t, muted) {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * s.shake * 2, (Math.random() - 0.5) * 6 * s.shake * 2);
  drawRoom(ctx, s, t);
  drawHover(ctx, s);
  ctx.restore();
  if (s.flash > 0) { ctx.fillStyle = `rgba(255,243,176,${s.flash * 0.5})`; ctx.fillRect(0, 56, W, 564); }
  if (s.alarmT > 0) {
    // klaxon frame: pulsing red border while the alarm burns time
    const a = 0.35 + 0.35 * Math.sin(t * 14);
    ctx.strokeStyle = `rgba(224,60,60,${a})`; ctx.lineWidth = 14;
    ctx.strokeRect(7, 63, W - 14, 550);
    text(ctx, '⚠ ALARM −30 s ⚠', 640, 92, 30, '#ff6b6b', 'center');
  }
  drawHud(ctx, s, muted);
  drawChecklist(ctx, s);
  drawMessage(ctx, s);
  drawInventory(ctx, s);
  if (s.screen === 'start') drawStart(ctx, s);
  else if (s.screen === 'win' || s.screen === 'timeup') drawEnd(ctx, s);
  else if (s.overlay === 'keypad') drawKeypad(ctx, s);
  else if (s.overlay === 'gears') drawGears(ctx, s, t);
  else if (s.overlay === 'note') drawNote(ctx, s);
  else if (s.overlay === 'clock') drawClockZoom(ctx, s);
  else if (s.overlay === 'pause') drawPause(ctx);
}
