// Gioco: Memoria — fatti da sapere a memoria (somme 1–9, complementi a 100, tabelline 11–20, quadrati).
// Ripetizione dilazionata per singolo fatto (sistema Leitner):
//   - giusto e veloce  → sale di un box (intervallo più lungo)
//   - giusto ma lento  → scende di un box (min. 1)
//   - sbagliato        → box 0, torna dopo poche domande
// Un fatto è "automatizzato" quando arriva al box più alto.
import { getData, setData } from '../storage.js';

const ID = 'memoria';
const FAST_MS = 2500;                 // soglia "veloce", digitazione inclusa
const FAST_BY_KIND = { add: 1500, c100: 2000 }; // risposte brevi: soglie più severe
const fastMs = (f) => FAST_BY_KIND[f.kind] || FAST_MS;
const MIN = 60_000, DAY = 86_400_000;
// box 0..7: tanti ripassi distanziati prima di considerare un fatto automatizzato
const INTERVALS = [0, 10 * MIN, DAY, 2 * DAY, 4 * DAY, 8 * DAY, 16 * DAY, 32 * DAY];
const TOP = INTERVALS.length - 1;
const MAX_LEARNING = 6;               // fatti nuovi/deboli in rotazione insieme
const RELEARN_GAP = 3;                // un errore torna dopo ~3 domande
const FAST_TO_LEAVE = 3;              // risposte veloci di fila in sessione per uscire dall'apprendimento

// ---------- mazzi ----------
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const cache = {};
const fact = (f) => (cache[f.id] ||= f);
const mulFact = (a, b) => (a === b ? sqFact(a) : fact({ id: `m${a}x${b}`, a, b, kind: 'mul', answer: a * b }));
const sqFact = (n) => fact({ id: `q${n}`, n, kind: 'sq', answer: n * n });
const addFact = (a, b) => fact({ id: `a${a}p${b}`, a, b, kind: 'add', answer: a + b });
const c100Fact = (n) => fact({ id: `c${n}`, n, kind: 'c100', answer: 100 - n });

// I quadrati 11–20 stanno sia in tabB sia in sq1: stesso fatto, stesso progresso.
const DECKS = {
  add: range(1, 9).flatMap((a) => range(a, 9).map((b) => addFact(a, b))),
  c100: range(1, 99).filter((n) => n % 10 !== 0).map(c100Fact),
  tabA: range(11, 20).flatMap((b) => range(2, 9).map((a) => mulFact(a, b))),
  tabB: range(11, 20).flatMap((a) => range(a, 20).map((b) => mulFact(a, b))),
  sq1: range(11, 30).map(sqFact),
  sq2: range(31, 50).map(sqFact),
};
const ALL = Object.values(cache);
const byId = cache;
// ordine di introduzione dei nuovi: dai più facili (numeri piccoli)
// somme: prima quelle sotto 10, poi quelle che superano la decina
const ease = (f) => (f.kind === 'sq' ? f.n : f.kind === 'c100' ? (f.n % 10) * 10 + Math.floor(f.n / 10) : f.a + f.b);
Object.values(DECKS).forEach((d) => d.sort((x, y) => ease(x) - ease(y)));

// ---------- stato ----------
// data = { facts: { [id]: { box, due, seen, ok, lastMs } } }
let data = getData(ID) || { facts: {} };
const st = (id) => data.facts[id];
const save = () => setData(ID, data);

let session = null;
let lastId = null;

function newSession() {
  session = { n: 0, fast: {}, relearn: [], promoted: 0, mastered: 0, introduced: 0 };
}

// ---------- suggerimenti ----------
function tipMul(a, b) {
  const p = a * b;
  const lines = [];
  if (a >= 11 && b >= 11 && a <= 19 && b <= 19) {
    const u = a - 10, v = b - 10;
    lines.push(`Trucco 11–19: (${a} + ${v}) × 10 + ${u} × ${v} = ${(a + v) * 10} + ${u * v} = <b>${p}</b>`);
  }
  if ((a + b) % 2 === 0 && a !== b) {
    const m = (a + b) / 2, d = Math.abs(b - a) / 2;
    lines.push(`Media e distanza: ${m}² − ${d}² = ${m * m} − ${d * d} = <b>${p}</b>`);
  }
  const [s, l] = a < b ? [a, b] : [b, a];
  if (l === 20) lines.push(`× 20 = × 2 × 10 → ${s} × 2 = ${s * 2} → <b>${p}</b>`);
  else if (l === 15) lines.push(`× 15 = × 10 + metà → ${s * 10} + ${s * 5} = <b>${p}</b>`);
  else lines.push(`Scomponi: ${s} × ${l} = ${s} × 10 + ${s} × ${l - 10} = ${s * 10} + ${s * (l - 10)} = <b>${p}</b>`);
  return lines.join('<br>');
}

function tipSq(n) {
  const p = n * n;
  const lines = [];
  if (n % 10 === 5) {
    const t = (n - 5) / 10;
    lines.push(`Finisce per 5: ${t} × ${t + 1} = ${t * (t + 1)}, poi aggiungi 25 → <b>${p}</b>`);
  }
  if (n % 10 !== 0) {
    const base = Math.round(n / 10) * 10;
    const d = Math.abs(n - base);
    if (base === 50) lines.push(`Vicino a 50: 2500 ${n > 50 ? '+' : '−'} 100 × ${d} + ${d * d} = <b>${p}</b>`);
    lines.push(`(${n} − ${d}) × (${n} + ${d}) + ${d}² = ${n - d} × ${n + d} + ${d * d} = <b>${p}</b>`);
  }
  lines.push(`Dal quadrato precedente: ${n - 1}² + ${n - 1} + ${n} = ${(n - 1) ** 2} + ${2 * n - 1} = <b>${p}</b>`);
  return lines.join('<br>');
}

function tipAdd(a, b) {
  const [s, l] = a < b ? [a, b] : [b, a];
  const p = a + b;
  const lines = [];
  if (p > 10) {
    const fill = 10 - l;
    lines.push(`Completa il 10: ${l} + ${fill} = 10, restano ${s - fill} → <b>${p}</b>`);
  }
  if (l - s === 1) lines.push(`Quasi doppio: ${s} + ${s} = ${2 * s}, + 1 → <b>${p}</b>`);
  if (l === 9 && s > 1) lines.push(`+ 9 = + 10 − 1 → ${s + 10} − 1 = <b>${p}</b>`);
  if (p === 10) lines.push(`Coppia del 10: ${s} e ${l} si completano`);
  if (!lines.length) lines.push(`${s} + ${l} = <b>${p}</b>`);
  return lines.join('<br>');
}

function tipC100(n) {
  const t = Math.floor(n / 10), u = n % 10;
  return `Decine fino a 9, unità fino a 10: ${t} → ${9 - t}, ${u} → ${10 - u} → <b>${100 - n}</b>`
    + `<br>Serve anche per sottrarre: 100 − ${n} = <b>${100 - n}</b>`;
}

// ---------- scelta del prossimo fatto ----------
function pool(deckIds) {
  return [...new Set(deckIds.flatMap((d) => DECKS[d] || []))];
}

function pickFact(deckIds) {
  const facts = pool(deckIds);
  const now = Date.now();
  const notLast = (f) => f.id !== lastId || facts.length === 1;

  // 1) errori recenti, dopo qualche domanda
  const r = session.relearn.find((x) => x.at <= session.n && byId[x.id] && facts.includes(byId[x.id]) && notLast(byId[x.id]));
  if (r) return byId[r.id];

  const seen = facts.filter((f) => st(f.id));
  const due = seen.filter((f) => st(f.id).due <= now && notLast(f))
    .sort((x, y) => st(x.id).box - st(y.id).box || st(x.id).due - st(y.id).due);
  // "in apprendimento": box 0, oppure box 1 non ancora risposto veloce 2 volte in questa sessione
  const learning = seen.filter((f) => st(f.id).box === 0 || (st(f.id).box === 1 && (session.fast[f.id] || 0) < FAST_TO_LEAVE));

  // nuovo: dal primo fatto non visto di un mazzo a caso tra quelli scelti
  const decksWithNew = deckIds.filter((d) => (DECKS[d] || []).some((f) => !st(f.id)));
  const fresh = decksWithNew.length
    ? DECKS[decksWithNew[Math.floor(Math.random() * decksWithNew.length)]].find((f) => !st(f.id) && notLast(f))
    : null;

  // 2) in scadenza (i più deboli prima); un nuovo solo se c'è posto tra quelli in apprendimento
  const room = learning.length < MAX_LEARNING;
  if (fresh && room && (!due.length || Math.random() < 0.3)) return fresh;
  if (due.length) return due[Math.floor(Math.random() * Math.min(3, due.length))];

  // 3) ripasso di quelli in apprendimento
  const lrn = learning.filter(notLast);
  if (lrn.length && (!room || !fresh)) return lrn[Math.floor(Math.random() * lrn.length)];
  if (fresh) return fresh;

  // 4) niente da fare: ripasso dei meno solidi / visti da più tempo
  const rest = seen.filter(notLast).sort((x, y) => st(x.id).box - st(y.id).box || st(x.id).due - st(y.id).due);
  return rest[Math.floor(Math.random() * Math.min(5, rest.length))] || facts[0];
}

function toQuestion(f) {
  const isNew = !st(f.id);
  const tag = { sq: 'Quadrato', mul: 'Tabellina', add: 'Somma', c100: 'Complemento a 100' }[f.kind];
  const [x, y] = Math.random() < 0.5 ? [f.a, f.b] : [f.b, f.a]; // ordine casuale per somme e tabelline
  const html = f.kind === 'sq' ? `<span class="n">${f.n}</span>² = ?`
    : f.kind === 'add' ? `<span class="n">${x}</span> + <span class="n v">${y}</span> = ?`
    : f.kind === 'c100' ? `100 − <span class="n v">${f.n}</span> = ?`
    : `<span class="n">${x}</span> × <span class="n v">${y}</span> = ?`;
  return {
    factId: f.id,
    tag: isNew ? `${tag} · nuovo ✨` : tag,
    html,
    answer: f.answer, decimals: 0, unit: '',
    tip: { sq: () => tipSq(f.n), mul: () => tipMul(f.a, f.b), add: () => tipAdd(f.a, f.b), c100: () => tipC100(f.n) }[f.kind](),
  };
}

// ---------- registrazione risposta ----------
function onAnswer(q, ok, ms) {
  if (!q.factId) return;
  if (!session) newSession();
  session.n++;
  const id = q.factId;
  const s = st(id) || (session.introduced++, { box: 0, due: 0, seen: 0, ok: 0, lastMs: 0 });
  const before = s.box;
  s.seen++; s.lastMs = Math.round(ms);
  session.relearn = session.relearn.filter((x) => x.id !== id);
  if (ok) {
    s.ok++;
    if (ms <= fastMs(byId[id])) {
      session.fast[id] = (session.fast[id] || 0) + 1;
      // prima della scadenza un ripasso veloce conta per la sessione, ma non fa salire oltre il box 1
      if (s.due <= Date.now() || s.box === 0) s.box = Math.min(TOP, s.box + 1);
    }
    else { s.box = Math.max(1, s.box - 1); session.fast[id] = 0; }
  } else {
    s.box = 0;
    session.fast[id] = 0;
    session.relearn.push({ id, at: session.n + RELEARN_GAP });
  }
  s.due = Date.now() + INTERVALS[s.box];
  data.facts[id] = s;
  if (s.box > before) session.promoted++;
  if (s.box === TOP && before < TOP) session.mastered++;
  save();
}

// ---------- progressi (schermata impostazioni) ----------
const level = (id) => {
  const s = st(id);
  if (!s) return 'l-new';
  if (s.box === TOP) return 'l5';
  return s.box <= 1 ? `l${s.box}` : s.box <= 3 ? 'l2' : 'l4';
};
const cellTitle = (f) => {
  const s = st(f.id);
  const q = { sq: `${f.n}²`, mul: `${f.a}×${f.b}`, add: `${f.a}+${f.b}`, c100: `100−${f.n}` }[f.kind];
  if (!s) return `${q} = ${f.answer} · mai visto`;
  return `${q} = ${f.answer} · box ${s.box}/${TOP} · ${s.ok}/${s.seen} giuste · ultimo ${(s.lastMs / 1000).toFixed(1)}s`;
};

function counts(facts) {
  let mastered = 0, learning = 0, fresh = 0;
  for (const f of facts) {
    const s = st(f.id);
    if (!s) fresh++;
    else if (s.box === TOP) mastered++;
    else learning++;
  }
  return { mastered, learning, fresh, total: facts.length };
}

function tabGrid() {
  const cols = range(11, 20);
  const rows = range(2, 20);
  const head = `<span class="mg-h"></span>${cols.map((c) => `<span class="mg-h">${c}</span>`).join('')}`;
  const body = rows.map((r) => `<span class="mg-h">${r}</span>` + cols.map((c) => {
    if (r === 10) return '<span class="mg-c l-off"></span>';
    const [a, b] = r <= 9 ? [r, c] : [Math.min(r, c), Math.max(r, c)];
    const f = a === b ? byId[`q${a}`] : byId[`m${a}x${b}`];
    return f ? `<span class="mg-c ${level(f.id)}" title="${cellTitle(f)}"></span>` : '<span class="mg-c l-off"></span>';
  }).join('')).join('');
  return `<div class="mgrid" style="--cols:${cols.length + 1}">${head}${body}</div>`;
}

function addGrid() {
  const ns = range(1, 9);
  const head = `<span class="mg-h">+</span>${ns.map((c) => `<span class="mg-h">${c}</span>`).join('')}`;
  const body = ns.map((r) => `<span class="mg-h">${r}</span>` + ns.map((c) => {
    const f = byId[`a${Math.min(r, c)}p${Math.max(r, c)}`];
    return `<span class="mg-c ${level(f.id)}" title="${cellTitle(f)}"></span>`;
  }).join('')).join('');
  return `<div class="mgrid small" style="--cols:10">${head}${body}</div>`;
}

function c100Grid() {
  return `<div class="mgrid sq" style="--cols:9">${DECKS.c100.slice().sort((x, y) => x.n - y.n).map((f) =>
    `<span class="mg-c ${level(f.id)}" title="${cellTitle(f)}">${f.n}</span>`).join('')}</div>`;
}

function sqGrid() {
  const facts = [...DECKS.sq1, ...DECKS.sq2].sort((x, y) => x.n - y.n);
  return `<div class="mgrid sq" style="--cols:10">${facts.map((f) =>
    `<span class="mg-c ${level(f.id)}" title="${cellTitle(f)}">${f.n}</span>`).join('')}</div>`;
}

function renderProgress() {
  const c = counts(ALL);
  const pct = Math.round((c.mastered / c.total) * 100);
  return `
    <div class="card mem-progress">
      <div class="mem-head">
        <strong>${c.mastered}<small> / ${c.total} automatizzati</small></strong>
        <span>${pct}%</span>
      </div>
      <div class="mem-bar"><i style="width:${pct}%"></i></div>
      <div class="mem-legend">
        <span><i class="l-new"></i>nuovo</span><span><i class="l0"></i>da rifare</span><span><i class="l1"></i>appena imparato</span>
        <span><i class="l2"></i>in corso</span><span><i class="l4"></i>quasi</span><span><i class="l5"></i>automatico</span>
      </div>
      <div class="mem-sub">Somme 1–9</div>
      ${addGrid()}
      <div class="mem-sub">Complementi a 100</div>
      ${c100Grid()}
      <div class="mem-sub">Tabelline</div>
      ${tabGrid()}
      <div class="mem-sub">Quadrati</div>
      ${sqGrid()}
      <p class="mem-note">Sale di livello solo se rispondi giusto in meno di ${FAST_MS / 1000}s (somme: ${FAST_BY_KIND.add / 1000}s, complementi: ${FAST_BY_KIND.c100 / 1000}s), digitazione inclusa. Se rispondi giusto ma lento scendi di un livello.
      Ripassi a 10 min, 1, 2, 4, 8, 16, 32 giorni. Tocca una casella per i dettagli.</p>
      <button class="btn ghost" data-mem-reset>↺ Azzera progressi</button>
    </div>`;
}

function bindProgress(root) {
  root.querySelectorAll('.mgrid .mg-c[title]').forEach((c) =>
    c.addEventListener('click', () => {
      const out = root.querySelector('.mem-note');
      out.textContent = c.title;
    }));
  root.querySelector('[data-mem-reset]')?.addEventListener('click', () => {
    if (!confirm('Azzerare tutti i progressi di Memoria?')) return;
    data = { facts: {} };
    save();
    location.reload();
  });
}

function sessionSummary() {
  if (!session) return '';
  const c = counts(ALL);
  const parts = [];
  if (session.introduced) parts.push(`✨ ${session.introduced} nuovi`);
  if (session.promoted) parts.push(`⬆️ ${session.promoted} saliti di livello`);
  if (session.mastered) parts.push(`🧠 ${session.mastered} automatizzati`);
  return `<div class="card mem-summary">${parts.join(' · ') || 'Nessun fatto salito di livello: punta alla velocità!'}
    <small>Totale automatizzati: ${c.mastered} / ${c.total}</small></div>`;
}

export default {
  id: ID,
  title: 'Memoria',
  subtitle: 'Somme, complementi, tabelline 11–20 e quadrati',
  icon: '🧠',
  gradient: ['#3db2ff', '#7b61ff'],
  noDifficulty: true,
  variants: [
    { id: 'add', label: 'Somme 1–9', example: '8 + 7 · 9 + 6' },
    { id: 'c100', label: 'Complementi a 100', example: '100 − 63' },
    { id: 'tabA', label: 'Tabelline × 11–20', example: 'Da 2 a 9: 7 × 17' },
    { id: 'tabB', label: 'Tabelline 11–20 × 11–20', example: '14 × 18' },
    { id: 'sq1', label: 'Quadrati 11–30', example: '23²' },
    { id: 'sq2', label: 'Quadrati 31–50', example: '47²' },
  ],
  startSession: () => { newSession(); lastId = null; },
  generate(_difficulty, deckIds) {
    if (!session) newSession();
    const f = pickFact(deckIds);
    lastId = f.id;
    return toQuestion(f);
  },
  onAnswer,
  renderProgress,
  bindProgress,
  sessionSummary,
  badge: () => {
    const c = counts(ALL);
    return c.mastered || c.learning ? `🧠 ${c.mastered}/${c.total}` : null;
  },
};
