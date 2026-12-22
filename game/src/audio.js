// Synthesized WebAudio only — no audio files, no network.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, t0, dur, type = 'sine', gain = 0.12) {
  const c = ac(); if (!c || muted) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.02);
}
export const sfx = {
  click:  () => tone(660, 0, 0.06, 'triangle', 0.06),
  key:    (n) => tone(520 + n * 60, 0, 0.09, 'square', 0.045),
  pickup: () => { tone(880, 0, 0.1, 'triangle'); tone(1318, 0.09, 0.14, 'triangle'); },
  unlock: () => { tone(392, 0, 0.12, 'triangle'); tone(587, 0.1, 0.12, 'triangle'); tone(784, 0.2, 0.22, 'triangle'); },
  creak:  () => tone(140, 0, 0.35, 'sawtooth', 0.05),
  error:  () => { tone(220, 0, 0.16, 'square', 0.07); tone(185, 0.14, 0.22, 'square', 0.07); },
  denied: () => tone(196, 0, 0.18, 'square', 0.06),
  win:    () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.13)),
  uv:     () => { tone(1175, 0, 0.16, 'sine', 0.07); tone(1568, 0.08, 0.22, 'sine', 0.06); },
  gear:   () => { tone(180, 0, 0.09, 'square', 0.08); tone(120, 0.05, 0.12, 'triangle', 0.1); },
  alarm:  () => [0, 0.22, 0.44].forEach((t0) => { tone(880, t0, 0.16, 'square', 0.06); tone(622, t0 + 0.11, 0.16, 'square', 0.06); }),
};
