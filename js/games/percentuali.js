// Gioco: Percentuali
import { ri, pick, maxDecimals, round, fmt, fmtMoney, gcd, sample } from '../util.js';

// Decimali massimi della risposta per livello
const DEC = { facile: 0, medio: 1, difficile: 2 };

const EASY_P = [5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 90, 15, 1, 2];

function pickP(diff) {
  if (diff === 'facile') return pick(EASY_P);
  if (diff === 'medio') return ri(1, 99);
  // difficile: anche percentuali con decimali (12,5% · 6,25% ...)
  return ri(1, 99) + pick([0, 0, 0.5, 0.5, 0.25, 0.75]);
}

function pickBase(diff) {
  if (diff === 'facile') return pick([ri(2, 40) * 10, ri(1, 20) * 20, ri(1, 10) * 50, ri(2, 20) * 4]);
  if (diff === 'medio') return ri(12, 999);
  return Math.random() < 0.5 ? ri(50, 2500) : ri(500, 60000) / 100;
}

const n = (x, cls = '') => `<span class="n ${cls}">${x}</span>`;
const pct = (p) => `${fmt(p)}%`;
const r4 = (x) => fmt(round(x, 4));

// ---------- suggerimenti ----------
function tipPercOf(p, N, ans) {
  const lines = [];
  const simple = {
    50: `50% = metà → ${r4(N)} ÷ 2`,
    25: `25% = un quarto → ${r4(N)} ÷ 4`,
    20: `20% = un quinto → ${r4(N)} ÷ 5`,
    10: `10% → sposta la virgola: ${r4(N)} ÷ 10`,
    1: `1% → ${r4(N)} ÷ 100`,
    5: `5% = metà del 10% → ${r4(N / 10)} ÷ 2`,
    75: `75% = tre quarti → ${r4(N)} ÷ 4 × 3 = ${r4(N / 4)} × 3`,
    2: `2% = doppio dell'1% → ${r4(N / 100)} × 2`,
  };
  if (simple[p]) {
    lines.push(simple[p]);
  } else if (Number.isInteger(p) && p > 10) {
    const t = Math.floor(p / 10) * 10;
    const u = p - t;
    let s = `10% = <b>${r4(N / 10)}</b> → ${t}% = <b>${r4((N * t) / 100)}</b>`;
    if (u > 0) s += ` · 1% = <b>${r4(N / 100)}</b> → ${u}% = <b>${r4((N * u) / 100)}</b>`;
    lines.push(s);
  } else {
    lines.push(`1% = ${r4(N)} ÷ 100 = <b>${r4(N / 100)}</b> → × ${fmt(p)}`);
  }
  if (Number.isInteger(N) && [10, 20, 25, 50, 4, 5, 2].includes(N) && Number.isInteger(p)) {
    lines.push(`Trucco: ${pct(p)} di ${N} = ${N}% di ${p}`);
  }
  lines.push(`In generale: ${r4(N)} × ${fmt(p)} ÷ 100 = <b>${r4(ans)}</b>`);
  return lines.join('<br>');
}

function tipWhatPerc(a, b, p) {
  const lines = [];
  if (Number.isInteger(b) && 100 % b === 0) {
    const k = 100 / b;
    lines.push(`Porta ${b} a 100: moltiplica tutto × ${k} → ${r4(a * k)} su 100 = <b>${pct(p)}</b>`);
  } else if (Number.isInteger(a) && Number.isInteger(b)) {
    const g = gcd(a, b);
    if (g > 1) lines.push(`Semplifica: ${a}/${b} = ${a / g}/${b / g}`);
  }
  lines.push(`${r4(a)} ÷ ${r4(b)} = ${r4(a / b)} → × 100 = <b>${pct(p)}</b>`);
  return lines.join('<br>');
}

function tipTotal(a, p, X) {
  const frac = { 50: 2, 25: 4, 20: 5, 10: 10, 5: 20, 1: 100, 2: 50 };
  const lines = [];
  if (frac[p]) lines.push(`${p}% = 1/${frac[p]} del totale → ${r4(a)} × ${frac[p]} = <b>${r4(X)}</b>`);
  lines.push(`Se il ${pct(p)} vale ${r4(a)}, l'1% vale ${r4(a)} ÷ ${fmt(p)} = ${r4(a / p)} → il 100% vale <b>${r4(X)}</b>`);
  return lines.join('<br>');
}

function tipDiscount(N, p, up, ans) {
  const keep = up ? 100 + p : 100 - p;
  const d = (N * p) / 100;
  return [
    `${up ? 'Aumento' : 'Sconto'} del ${pct(p)} → ${up ? 'diventa' : 'paghi'} il ${fmt(keep)}%: ${r4(N)} × ${fmt(keep / 100)} = <b>${fmtMoney(ans)}</b>`,
    `Oppure: ${pct(p)} di ${r4(N)} = ${r4(d)} → ${r4(N)} ${up ? '+' : '−'} ${r4(d)}`,
  ].join('<br>');
}

function tipChange(a, b, p) {
  const diff = b - a;
  return `(nuovo − vecchio) ÷ vecchio × 100<br>${r4(b)} − ${r4(a)} = ${r4(diff)} → ${r4(diff)} ÷ ${r4(a)} × 100 = <b>${p > 0 ? '+' : ''}${pct(p)}</b>`;
}

// ---------- generatori per variante ----------
const generators = {
  percOf(diff) {
    const D = DEC[diff];
    const { p, N, ans } = sample(() => {
      const p = pickP(diff);
      const N = pickBase(diff);
      return { p, N, ans: (p * N) / 100 };
    }, (o) => o.ans > 0 && maxDecimals(o.ans, D));
    return {
      tag: 'Percentuale di un numero',
      html: `Quanto fa il ${n(pct(p))} di ${n(fmt(N), 'v')}?`,
      answer: round(ans, D), decimals: D, unit: '',
      tip: tipPercOf(p, N, ans),
    };
  },

  whatPerc(diff) {
    const D = DEC[diff];
    const { a, b, p } = sample(() => {
      let p = diff === 'facile' ? pick(EASY_P) : diff === 'medio' ? ri(1, 99) + (Math.random() < 0.2 ? 0.5 : 0) : pickP(diff);
      if (Math.random() < 0.12) p += 100; // a volte oltre il 100%
      let b;
      if (diff === 'facile') b = pick([20, 25, 40, 50, 60, 80, 120, 150, 200, 250, 300, 400, 500]);
      else if (diff === 'medio') b = ri(10, 500);
      else b = Math.random() < 0.6 ? ri(16, 1200) : ri(400, 40000) / 100;
      const a = (b * p) / 100;
      return { a, b, p };
    }, (o) => o.a > 0 && maxDecimals(o.a, diff === 'difficile' ? 2 : 0) && maxDecimals(o.p, D));
    return {
      tag: 'Che percentuale è?',
      html: `${n(fmt(a))} che percentuale è di ${n(fmt(b), 'v')}?`,
      answer: round(p, D), decimals: D, unit: '%',
      tip: tipWhatPerc(a, b, p),
    };
  },

  total(diff) {
    const D = DEC[diff];
    const { a, p, X } = sample(() => {
      const p = diff === 'medio' ? ri(2, 95) : pickP(diff);
      let X;
      if (diff === 'facile') X = pick([ri(2, 50) * 10, ri(1, 20) * 20, ri(1, 10) * 100]);
      else if (diff === 'medio') X = ri(20, 999);
      else X = Math.random() < 0.6 ? ri(20, 3000) : ri(1000, 60000) / 100;
      return { p, X, a: (X * p) / 100 };
    }, (o) => o.a > 0 && maxDecimals(o.a, Math.max(D, diff === 'facile' ? 0 : 1)) && maxDecimals(o.X, D));
    return {
      tag: 'Trova il totale',
      html: `${n(fmt(a))} è il ${n(pct(p), 'v')} di quale numero?`,
      answer: round(X, D), decimals: D, unit: '',
      tip: tipTotal(a, p, X),
    };
  },

  discount(diff) {
    const D = DEC[diff];
    const up = Math.random() < 0.4;
    const { N, p, ans } = sample(() => {
      const p = diff === 'facile' ? pick([10, 20, 25, 30, 40, 50, 5, 15, 75]) : diff === 'medio' ? ri(2, 60) : pickP(diff) % 70 || 15;
      const N = diff === 'facile' ? pick([ri(2, 40) * 10, ri(1, 10) * 50]) : diff === 'medio' ? ri(10, 600) : ri(500, 90000) / 100;
      const ans = up ? (N * (100 + p)) / 100 : (N * (100 - p)) / 100;
      return { N, p, ans };
    }, (o) => o.ans > 0 && maxDecimals(o.ans, D));
    const html = up
      ? `Un prezzo di ${n(fmtMoney(N))} aumenta del ${n(pct(p), 'v')}. Quanto diventa?`
      : `Un articolo costa ${n(fmtMoney(N))}. Con lo sconto del ${n(pct(p), 'v')}, quanto paghi?`;
    return {
      tag: up ? 'Aumento' : 'Sconto',
      html, answer: round(ans, D), decimals: D, unit: '€',
      tip: tipDiscount(N, p, up, ans),
    };
  },

  change(diff) {
    const D = DEC[diff];
    const { a, b, p } = sample(() => {
      let a, p;
      if (diff === 'facile') {
        a = pick([20, 40, 50, 80, 100, 120, 150, 200, 250, 300, 400, 500]);
        p = pick([10, 20, 25, 50, 75, 5, 30, 40, 100]) * (Math.random() < 0.5 ? -1 : 1);
      } else if (diff === 'medio') {
        a = ri(10, 500);
        p = ri(1, 90) * (Math.random() < 0.5 ? -1 : 1);
      } else {
        a = Math.random() < 0.6 ? ri(20, 2000) : ri(500, 50000) / 100;
        p = (ri(1, 95) + pick([0, 0.5, 0.25, 0.75])) * (Math.random() < 0.5 ? -1 : 1);
      }
      return { a, p, b: (a * (100 + p)) / 100 };
    }, (o) => o.b > 0 && maxDecimals(o.b, diff === 'facile' ? 0 : diff === 'medio' ? 1 : 2));
    return {
      tag: 'Variazione percentuale',
      html: `Un valore passa da ${n(fmt(a))} a ${n(fmt(b), 'v')}. Di quanto è variato in %?`,
      note: 'Per un calo usa il tasto −',
      answer: round(p, D), decimals: D, unit: '%', allowNegative: true,
      tip: tipChange(a, b, p),
    };
  },
};

export default {
  id: 'percentuali',
  title: 'Percentuali',
  subtitle: 'Sconti, aumenti, quote: allena il colpo d’occhio',
  icon: '%',
  gradient: ['#ff9a5b', '#ff5f6d'],
  variants: [
    { id: 'percOf', label: 'Percentuale di un numero', example: 'Il 15% di 240' },
    { id: 'whatPerc', label: 'Che percentuale è?', example: '36 su 120 = ?%' },
    { id: 'total', label: 'Trova il totale', example: '18 è il 30% di…' },
    { id: 'discount', label: 'Sconti e aumenti', example: '80 € −25%' },
    { id: 'change', label: 'Variazione %', example: 'Da 50 a 65 = ?%' },
  ],
  generate(difficulty, variantIds) {
    const q = generators[pick(variantIds)](difficulty);
    const notes = [];
    if (q.note) notes.push(q.note);
    if (q.decimals > 0) notes.push(`max ${q.decimals} ${q.decimals === 1 ? 'decimale' : 'decimali'}`);
    q.note = notes.join(' · ');
    return q;
  },
};
