// Effetti sonori sintetizzati (nessun file audio)
const KEY = 'calcolo-lampo.muted';
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch { /* */ }

let ctx = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.08, { type = 'sine', vol = 0.15, delay = 0, slide = 0 } = {}) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  tap: () => tone(520, 0.05, { type: 'triangle', vol: 0.08 }),
  key: () => tone(700, 0.035, { type: 'triangle', vol: 0.05 }),
  good: (streak = 1) => {
    const base = 660 * 2 ** (Math.min(streak - 1, 8) / 12);
    tone(base, 0.09, { type: 'triangle' });
    tone(base * 1.5, 0.12, { type: 'triangle', delay: 0.07 });
  },
  bad: () => tone(220, 0.22, { type: 'sawtooth', vol: 0.07, slide: 0.6 }),
  count: () => tone(440, 0.1, { type: 'square', vol: 0.05 }),
  go: () => tone(880, 0.18, { type: 'square', vol: 0.06 }),
  end: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, { type: 'triangle', delay: i * 0.1 })),
  record: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', delay: i * 0.09, vol: 0.12 })),
};

export const isMuted = () => muted;
export function setMuted(v) {
  muted = v;
  try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* */ }
}
