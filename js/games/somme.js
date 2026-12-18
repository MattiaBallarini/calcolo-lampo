// Gioco: Somme — più numeri a due cifre, sottrazioni, passaggi di decina.
import { ri, pick, sample } from '../util.js';

const n = (x, cls = '') => `<span class="n ${cls}">${x}</span>`;
const u = (x) => x % 10;

// ---------- suggerimenti ----------
// In sequenza da sinistra: al totale aggiungo prima le decine, poi le unità.
function stepsSequential(nums) {
  let tot = nums[0];
  const parts = [`${tot}`];
  for (const x of nums.slice(1)) {
    const t = x - u(x);
    if (t) { tot += t; parts.push(`+${t} → ${tot}`); }
    if (u(x)) { tot += u(x); parts.push(`+${u(x)} → ${tot}`); }
  }
  return `In sequenza: ${parts.join(' ')}`;
}

// Coppie le cui unità fanno 10 (o un numero tondo)
function stepsPairs(nums) {
  const left = nums.map((x, i) => ({ x, i }));
  const pairs = [];
  for (let i = 0; i < left.length; i++) {
    for (let j = i + 1; j < left.length; j++) {
      if (!left[i].used && !left[j].used && (u(left[i].x) + u(left[j].x)) % 10 === 0) {
        left[i].used = left[j].used = true;
        pairs.push([left[i].x, left[j].x]);
      }
    }
  }
  if (!pairs.length) return null;
  const rest = left.filter((o) => !o.used).map((o) => o.x);
  const pieces = pairs.map(([a, b]) => `${a} + ${b} = ${a + b}`);
  const subtotals = [...pairs.map(([a, b]) => a + b), ...rest];
  return `Coppie tonde: ${pieces.join(' · ')} → ${subtotals.join(' + ')} = <b>${subtotals.reduce((a, b) => a + b, 0)}</b>`;
}

// Arrotonda alla decina vicina e correggi (comodo con unità 7, 8, 9)
function stepsRound(nums) {
  const r = nums.map((x) => Math.round(x / 10) * 10);
  const d = nums.map((x, i) => x - r[i]);
  const sr = r.reduce((a, b) => a + b, 0), sd = d.reduce((a, b) => a + b, 0);
  const ds = d.map((x) => (x >= 0 ? `+${x}` : `−${-x}`)).join(' ');
  return `Arrotonda: ${r.join(' + ')} = ${sr}, correzioni ${ds} = ${sd >= 0 ? '+' : '−'}${Math.abs(sd)} → <b>${sr + sd}</b>`;
}

function tipSum(nums) {
  const sum = nums.reduce((a, b) => a + b, 0);
  const lines = [stepsSequential(nums).replace(/→ (\d+)$/, '→ <b>$1</b>')];
  const pairs = stepsPairs(nums);
  if (pairs) lines.push(pairs);
  const high = nums.filter((x) => u(x) >= 7).length;
  if (high >= nums.length / 2) lines.push(stepsRound(nums));
  return lines.join('<br>');
}

function tipSub(a, b) {
  const d = a - b;
  const lines = [];
  const up = Math.ceil(b / 10) * 10;
  if (up !== b) lines.push(`Arrotonda il secondo: ${a} − ${up} = ${a - up}, + ${up - b} → <b>${d}</b>`);
  if (up !== b && up <= a) lines.push(`Conta in avanti: ${b} → ${up} (+${up - b}) → ${a} (+${a - up}) = <b>${d}</b>`);
  lines.push(`A pezzi: ${a} − ${b - u(b)} = ${a - (b - u(b))}, − ${u(b)} → <b>${d}</b>`);
  return lines.join('<br>');
}

function tipBridge(a, b) {
  const s = a + b;
  const bt = b - u(b);
  const base = a + bt;
  const fill = 10 - u(base);
  const lines = [];
  if (bt) lines.push(`Prima le decine: ${a} + ${bt} = ${base}`);
  if (u(b) > fill && fill < 10) lines.push(`Poi completa la decina: ${base} + ${fill} = ${base + fill}, + ${u(b) - fill} → <b>${s}</b>`);
  else lines.push(`Poi le unità: ${base} + ${u(b)} → <b>${s}</b>`);
  return lines.join('<br>');
}

// ---------- generatori ----------
const COUNT = { facile: 3, medio: 4, difficile: 5 };

const generators = {
  sum(diff) {
    const k = COUNT[diff];
    const nums = Array.from({ length: k }, () => ri(11, 99));
    const html = nums.map((x, i) => n(x, i % 2 ? 'v' : '')).join(' + ');
    return {
      tag: `Somma di ${k} numeri`,
      html: `${html} = ?`,
      answer: nums.reduce((a, b) => a + b, 0), decimals: 0, unit: '',
      tip: tipSum(nums),
    };
  },

  sub(diff) {
    const { a, b } = sample(() => {
      const a = diff === 'facile' ? ri(30, 99) : diff === 'medio' ? ri(100, 199) : ri(200, 999);
      const b = diff === 'difficile' ? ri(101, a - 1) : ri(11, Math.min(99, a - 1));
      return { a, b };
    }, (o) => o.b < o.a && u(o.b) > u(o.a)); // sempre con prestito: è lì che si rallenta
    return {
      tag: 'Sottrazione',
      html: `${n(a)} − ${n(b, 'v')} = ?`,
      answer: a - b, decimals: 0, unit: '',
      tip: tipSub(a, b),
    };
  },

  bridge(diff) {
    const { a, b } = sample(() => ({
      a: diff === 'difficile' ? ri(101, 999) : ri(11, 199),
      b: diff === 'facile' ? ri(3, 9) : ri(13, 99),
    }), (o) => u(o.a) + u(o.b) > 10); // sempre con passaggio di decina
    return {
      tag: 'Passaggio di decina',
      html: `${n(a)} + ${n(b, 'v')} = ?`,
      answer: a + b, decimals: 0, unit: '',
      tip: tipBridge(a, b),
    };
  },
};

export default {
  id: 'somme',
  title: 'Somme',
  subtitle: 'Più numeri di fila, sottrazioni, passaggi di decina',
  icon: '+',
  gradient: ['#22c3a0', '#3db2ff'],
  difficultyNotes: { facile: '3 numeri', medio: '4 numeri', difficile: '5 numeri' },
  variants: [
    { id: 'sum', label: 'Somma di più numeri', example: '47 + 38 + 26 + 59' },
    { id: 'sub', label: 'Sottrazioni con prestito', example: '82 − 47' },
    { id: 'bridge', label: 'Passaggio di decina', example: '77 + 8 · 85 + 26' },
  ],
  generate(difficulty, variantIds) {
    return generators[pick(variantIds)](difficulty);
  },
};
