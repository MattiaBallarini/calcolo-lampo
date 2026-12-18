// Calcolo Lampo — shell dell'app: menu, impostazioni, partita, risultati.
import { GAMES, COMING_SOON, getGame } from './games/index.js';
import { getPrefs, setPrefs, getRecord, submitRecord } from './storage.js';
import { fmt, fmtMoney, round } from './util.js';
import { sfx, setMuted, isMuted } from './sfx.js';
import { confetti } from './confetti.js';

const app = document.getElementById('app');

const DIFFICULTIES = [
  { id: 'facile', label: 'Facile', emo: '🌱', note: 'numeri tondi' },
  { id: 'medio', label: 'Medio', emo: '🔥', note: 'max 1 decimale' },
  { id: 'difficile', label: 'Difficile', emo: '🧠', note: 'max 2 decimali' },
];

const MODES = [
  { id: 'sprint', label: 'Sprint', emo: '⚡', note: '60 secondi' },
  { id: 'serie', label: 'Serie', emo: '🎯', note: '10 domande' },
  { id: 'zen', label: 'Allenamento', emo: '🧘', note: 'senza tempo' },
];

const SPRINT_MS = 60_000;
const SERIE_LEN = 10;
const PENALTY_MS = 5_000;

// ---------- helpers ----------
const h = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const grad = (g) => `linear-gradient(135deg, ${g[0]}, ${g[1]})`;
const fmtTime = (ms) => {
  const s = ms / 1000;
  return s < 60 ? `${s.toFixed(1).replace('.', ',')}s` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};
const fmtAnswer = (q, x) => (q.unit === '€' ? fmtMoney(x) : q.unit === '%' ? `${fmt(x)}%` : fmt(x));

function recordText(mode, value) {
  if (value == null) return '—';
  return mode === 'sprint' ? `${value} corrette` : fmtTime(value);
}
const betterFor = (mode) => (mode === 'sprint' ? (a, b) => a > b : (a, b) => a < b);

function prefsFor(game) {
  const p = getPrefs(game.id) || {};
  const allVariants = game.variants.map((v) => v.id);
  const variants = (p.variants || allVariants).filter((v) => allVariants.includes(v));
  return {
    difficulty: game.noDifficulty ? 'std' : p.difficulty || 'facile',
    mode: p.mode || 'sprint',
    variants: variants.length ? variants : allVariants,
  };
}

let cleanup = null; // funzione per fermare timer/listener della schermata corrente
function mount(node) {
  if (cleanup) { cleanup(); cleanup = null; }
  app.replaceChildren(node);
  window.scrollTo(0, 0);
}

// ---------- router ----------
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'g' && getGame(parts[1])) {
    const game = getGame(parts[1]);
    if (parts[2] === 'play') return renderPlay(game);
    return renderSetup(game);
  }
  renderMenu();
}
window.addEventListener('hashchange', route);

// ===========================================================
// MENU
// ===========================================================
function renderMenu() {
  const cards = GAMES.map((g) => {
    const p = prefsFor(g);
    const rec = getRecord(g.id, 'sprint', p.difficulty);
    const badge = g.badge ? g.badge() : rec != null ? `🏆 ${rec}` : null;
    return `
      <button class="card game-card" data-go="${g.id}">
        ${badge ? `<span class="badge">${badge}</span>` : ''}
        <span class="gicon" style="background:${grad(g.gradient)}">${g.icon}</span>
        <span class="gtext"><h3>${esc(g.title)}</h3><p>${esc(g.subtitle)}</p></span>
        <span class="chev">›</span>
      </button>`;
  }).join('');
  const soon = COMING_SOON.map((g) => `
      <div class="card game-card locked">
        <span class="badge">presto</span>
        <span class="gicon">${g.icon}</span>
        <span class="gtext"><h3>${esc(g.title)}</h3><p>${esc(g.subtitle)}</p></span>
      </div>`).join('');

  const node = h(`
    <section class="screen">
      <header class="hero">
        <img class="logo" src="icons/icon.svg" alt="" />
        <h1>Calcolo <span class="accent">Lampo</span></h1>
        <p>Allena la mente, un lampo alla volta</p>
      </header>
      <div class="section-title">Giochi</div>
      <div class="game-list">${cards}${soon}</div>
      <div class="footer-note">
        <button class="btn ghost" id="mute">${isMuted() ? '🔇 Suoni spenti' : '🔊 Suoni accesi'}</button>
      </div>
    </section>`);
  node.querySelectorAll('[data-go]').forEach((b) =>
    b.addEventListener('click', () => { sfx.tap(); location.hash = `#/g/${b.dataset.go}`; }));
  const mute = node.getElementById('mute');
  mute.addEventListener('click', () => {
    setMuted(!isMuted());
    mute.textContent = isMuted() ? '🔇 Suoni spenti' : '🔊 Suoni accesi';
    sfx.tap();
  });
  mount(node);
}

// ===========================================================
// SETUP
// ===========================================================
function renderSetup(game) {
  const prefs = prefsFor(game);
  const save = () => setPrefs(game.id, prefs);

  const seg = (items, key) => items.map((it) => `
    <button data-k="${key}" data-v="${it.id}" class="${prefs[key] === it.id ? 'on' : ''}">
      <span class="emo">${it.emo}</span>${it.label}<small>${(key === 'difficulty' && game.difficultyNotes?.[it.id]) || it.note}</small>
    </button>`).join('');

  const chips = game.variants.map((v) => `
    <button class="chip ${prefs.variants.includes(v.id) ? 'on' : ''}" data-variant="${v.id}">
      <span class="tick">✓</span>
      <span><b>${esc(v.label)}</b><span class="ex">${esc(v.example)}</span></span>
    </button>`).join('');

  const node = h(`
    <section class="screen">
      <div class="topbar">
        <button class="icon-btn" id="back" aria-label="Indietro">‹</button>
        <h2>${esc(game.title)}</h2>
      </div>
      <div class="card setup-hero" style="background:${grad(game.gradient)}">
        <span class="gicon">${game.icon}</span>
        <div><h3>${esc(game.title)}</h3><p>${esc(game.subtitle)}</p></div>
      </div>

      ${game.noDifficulty ? '' : `<div class="label">Difficoltà</div>
      <div class="seg" id="diff">${seg(DIFFICULTIES, 'difficulty')}</div>`}

      <div class="label">Modalità</div>
      <div class="seg" id="mode">${seg(MODES, 'mode')}</div>

      <div class="label">Tipi di domanda</div>
      <div class="chips">${chips}</div>

      <div class="card record-box">
        <span class="trophy">🏆</span>
        <div class="rtext"><small>Record</small><strong id="rec"></strong></div>
      </div>

      <div class="setup-actions">
        <button class="btn primary big" id="start">Gioca! ⚡</button>
      </div>

      ${game.renderProgress ? `<div class="label">Progressi</div>${game.renderProgress()}` : ''}
    </section>`);
  game.bindProgress?.(node);

  const recEl = node.getElementById('rec');
  const updateRecord = () => {
    if (prefs.mode === 'zen') { recEl.textContent = 'Nessun record: allenati con calma'; return; }
    const d = DIFFICULTIES.find((x) => x.id === prefs.difficulty)?.label;
    const m = MODES.find((x) => x.id === prefs.mode).label;
    recEl.textContent = `${recordText(prefs.mode, getRecord(game.id, prefs.mode, prefs.difficulty))}`;
    const label = d ? `${m} · ${d}` : m;
    recEl.title = label;
    recEl.parentElement.querySelector('small').textContent = `Record · ${label}`;
  };
  updateRecord();

  node.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
    sfx.tap();
    prefs[b.dataset.k] = b.dataset.v;
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    save(); updateRecord();
  }));

  node.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
    const id = c.dataset.variant;
    const on = prefs.variants.includes(id);
    if (on && prefs.variants.length === 1) { c.classList.add('shake'); setTimeout(() => c.classList.remove('shake'), 400); sfx.bad(); return; }
    sfx.tap();
    prefs.variants = on ? prefs.variants.filter((v) => v !== id) : [...prefs.variants, id];
    c.classList.toggle('on', !on);
    save();
  }));

  node.getElementById('back').addEventListener('click', () => { sfx.tap(); location.hash = '#/'; });
  node.getElementById('start').addEventListener('click', () => { sfx.tap(); location.hash = `#/g/${game.id}/play`; });
  mount(node);
}

// ===========================================================
// PARTITA
// ===========================================================
function renderPlay(game) {
  const prefs = prefsFor(game);
  const { mode, difficulty } = prefs;
  game.startSession?.();

  const s = {
    q: null, input: '', negative: false,
    correct: 0, wrong: 0, streak: 0, bestStreak: 0,
    history: [],                 // { q, given, ok }
    elapsed: 0, lastTick: 0,     // tempo di gioco effettivo (ms)
    qStart: 0, answerTimes: [],
    locked: true, awaitingNext: false, over: false,
    raf: 0, timeouts: [],
  };

  const node = h(`
    <section class="screen play">
      <div class="hud">
        <button class="icon-btn" id="quit" aria-label="Esci">✕</button>
        <div class="pill" id="score">✅ 0</div>
        <div class="pill streak" id="streak">🔥 0</div>
        <span class="spacer"></span>
        <div class="pill" id="clock">${mode === 'sprint' ? '60' : mode === 'serie' ? '0,0s' : '🧘'}</div>
      </div>
      ${mode === 'sprint' ? '<div class="timebar" id="bar"><i></i></div>' : ''}
      ${mode === 'serie' ? `<div class="timebar dots" id="dots">${'<span></span>'.repeat(SERIE_LEN)}</div>` : ''}
      <div class="card qcard" id="qcard">
        <span class="qtag" id="qtag"></span>
        <div class="qtext" id="qtext"></div>
        <div class="qhint" id="qhint"></div>
      </div>
      <div class="answer" id="answer"><span class="val" id="val"></span><span class="caret"></span><span class="unit" id="unit"></span></div>
      <div id="fb"></div>
      <div class="keypad" id="keypad">
        ${['7', '8', '9'].map((k) => `<button class="key" data-key="${k}">${k}</button>`).join('')}
        <button class="key fn" data-key="back" aria-label="Cancella">⌫</button>
        ${['4', '5', '6'].map((k) => `<button class="key" data-key="${k}">${k}</button>`).join('')}
        <button class="key fn" data-key="neg" aria-label="Meno">−</button>
        ${['1', '2', '3'].map((k) => `<button class="key" data-key="${k}">${k}</button>`).join('')}
        <button class="key fn" data-key="comma" aria-label="Virgola">,</button>
        <button class="key zero" data-key="0">0</button>
        <button class="key ok" data-key="ok" id="okKey">OK</button>
      </div>
    </section>`);

  const $ = (id) => node.getElementById(id);
  const el = {
    score: $('score'), streak: $('streak'), clock: $('clock'), bar: $('bar'), dots: $('dots'),
    qcard: $('qcard'), qtag: $('qtag'), qtext: $('qtext'), qhint: $('qhint'),
    answer: $('answer'), val: $('val'), unit: $('unit'), fb: $('fb'), okKey: $('okKey'),
    neg: node.querySelector('[data-key="neg"]'), comma: node.querySelector('[data-key="comma"]'),
  };

  // ----- tempo -----
  const running = () => !s.locked && !s.awaitingNext && !s.over;
  function tick(now) {
    if (s.lastTick && running()) s.elapsed += now - s.lastTick;
    s.lastTick = now;
    if (mode === 'sprint') {
      const left = Math.max(0, SPRINT_MS - s.elapsed);
      el.clock.textContent = Math.ceil(left / 1000);
      el.bar.firstElementChild.style.transform = `scaleX(${left / SPRINT_MS})`;
      el.bar.classList.toggle('low', left < 10_000);
      if (left <= 0) return finish();
    } else if (mode === 'serie') {
      el.clock.textContent = fmtTime(s.elapsed + s.wrong * PENALTY_MS);
    }
    s.raf = requestAnimationFrame(tick);
  }
  const later = (fn, ms) => s.timeouts.push(setTimeout(fn, ms));

  // ----- domande -----
  function renderInput() {
    const txt = (s.negative ? '−' : '') + s.input.replace('.', ',');
    el.val.textContent = txt;
    el.unit.textContent = s.q?.unit || '';
  }

  function nextQuestion() {
    let q;
    do { q = game.generate(difficulty, prefs.variants); }
    while (s.q && q.html === s.q.html);
    s.q = q; s.input = ''; s.negative = false; s.awaitingNext = false;
    el.qtag.textContent = q.tag;
    el.qtext.innerHTML = q.html;
    el.qhint.textContent = q.note || '';
    el.answer.className = 'answer';
    el.fb.replaceChildren();
    el.okKey.textContent = 'OK';
    el.okKey.classList.remove('next');
    el.neg.style.opacity = q.allowNegative ? '1' : '.35';
    el.comma.style.opacity = q.decimals > 0 ? '1' : '.35';
    el.qcard.classList.remove('enter'); void el.qcard.offsetWidth; el.qcard.classList.add('enter');
    if (mode === 'serie') {
      [...el.dots.children].forEach((d, i) => d.classList.toggle('cur', i === s.history.length));
    }
    s.qStart = s.elapsed;
    renderInput();
  }

  function press(key) {
    if (s.over) return;
    if (s.awaitingNext) {
      // dopo un errore (serie/allenamento) OK passa alla prossima
      if (key === 'ok' && el.okKey.textContent !== 'OK') { sfx.tap(); s.finishOnNext ? finish() : nextQuestion(); }
      return;
    }
    if (s.locked) return;
    const q = s.q;
    if (/^\d$/.test(key)) {
      const [int, dec] = s.input.split('.');
      if (dec !== undefined && dec.length >= q.decimals) return;
      if (dec === undefined && int.length >= 7) return;
      if (s.input === '0') s.input = key; else s.input += key;
      sfx.key();
    } else if (key === 'comma') {
      if (q.decimals === 0 || s.input.includes('.')) return;
      s.input = (s.input || '0') + '.';
      sfx.key();
    } else if (key === 'back') {
      if (s.input) s.input = s.input.slice(0, -1);
      else s.negative = false;
      sfx.key();
    } else if (key === 'neg') {
      if (!q.allowNegative) return;
      s.negative = !s.negative;
      sfx.key();
    } else if (key === 'ok') {
      if (!s.input || s.input === '.') return;
      return submit();
    }
    renderInput();
  }

  function floater(text) {
    const r = el.answer.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'floater';
    f.textContent = text;
    f.style.left = `${r.left + r.width / 2}px`;
    f.style.top = `${r.top - 10}px`;
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 800);
  }

  function submit() {
    const q = s.q;
    const given = (s.negative ? -1 : 1) * parseFloat(s.input);
    const ok = Math.abs(given - q.answer) < 1e-6;
    s.history.push({ q, given, ok });
    s.answerTimes.push(s.elapsed - s.qStart);
    game.onAnswer?.(q, ok, s.elapsed - s.qStart);

    if (mode === 'serie') {
      const d = el.dots.children[s.history.length - 1];
      d.classList.remove('cur'); d.classList.add(ok ? 'ok' : 'ko');
    }

    if (ok) {
      s.correct++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak);
      el.answer.className = 'answer good';
      sfx.good(s.streak);
      floater(s.streak >= 3 ? `+1 🔥${s.streak}` : '+1');
      el.streak.classList.remove('pump'); void el.streak.offsetWidth; el.streak.classList.add('pump');
    } else {
      s.wrong++; s.streak = 0;
      el.answer.className = 'answer bad';
      el.qcard.classList.remove('enter', 'shake'); void el.qcard.offsetWidth; el.qcard.classList.add('shake');
      sfx.bad();
      navigator.vibrate?.(120);
    }
    el.score.textContent = `✅ ${s.correct}`;
    el.streak.textContent = `🔥 ${s.streak}`;
    el.streak.classList.toggle('hot', s.streak >= 3);

    const done = mode === 'serie' && s.history.length >= SERIE_LEN;

    if (ok) {
      s.awaitingNext = true;
      later(() => (done ? finish() : nextQuestion()), 380);
    } else if (mode === 'sprint') {
      // nello sprint niente pausa lunga: mostro la risposta giusta e via
      s.awaitingNext = true;
      el.val.innerHTML = `<s style="opacity:.6;font-size:.6em">${esc(el.val.textContent)}</s> ${fmtAnswer(q, q.answer).replace(/\s?[€%]$/, '')}`;
      later(nextQuestion, 1100);
    } else {
      // serie/allenamento: il tempo si ferma e mostro la spiegazione
      s.awaitingNext = true;
      el.fb.replaceChildren(h(`
        <div class="card feedback">
          <div class="fhead">❌ Era <span class="right">${fmtAnswer(q, q.answer)}</span></div>
          <div class="tip">${q.tip}</div>
        </div>`));
      if (done) { el.okKey.textContent = 'Risultati'; s.finishOnNext = true; }
      else { el.okKey.textContent = 'Avanti →'; el.okKey.classList.add('next'); }
    }
  }

  // ----- fine partita -----
  function finish() {
    if (s.over) return;
    s.over = true;
    cancelAnimationFrame(s.raf);
    renderResults(game, prefs, s);
  }

  // ----- input -----
  node.getElementById('keypad').addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-key]');
    if (!b) return;
    e.preventDefault();
    press(b.dataset.key);
  });
  const keymap = { Backspace: 'back', Enter: 'ok', ',': 'comma', '.': 'comma', '-': 'neg' };
  const onKey = (e) => {
    const k = /^\d$/.test(e.key) ? e.key : keymap[e.key];
    if (!k) { if (e.key === 'Escape') location.hash = `#/g/${game.id}`; return; }
    e.preventDefault();
    press(k);
    const b = node.querySelector?.(`[data-key="${k}"]`) || app.querySelector(`[data-key="${k}"]`);
    if (b) { b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 90); }
  };
  document.addEventListener('keydown', onKey);

  $('quit').addEventListener('click', () => {
    sfx.tap();
    if (mode === 'zen' && s.history.length) return finish();
    location.hash = `#/g/${game.id}`;
  });
  if (mode === 'zen') $('quit').textContent = '🏁';

  mount(node); // ferma la schermata precedente
  cleanup = () => {
    s.over = true;
    cancelAnimationFrame(s.raf);
    s.timeouts.forEach(clearTimeout);
    document.removeEventListener('keydown', onKey);
    document.querySelector('.countdown')?.remove();
  };

  // ----- avvio -----
  nextQuestion();
  if (mode === 'zen') {
    s.locked = false;
    s.raf = requestAnimationFrame(tick);
  } else {
    const cd = document.createElement('div');
    cd.className = 'countdown';
    document.body.appendChild(cd);
    let n = 3;
    const step = () => {
      if (s.over) return cd.remove();
      if (n === 0) {
        cd.remove();
        s.locked = false;
        s.lastTick = 0;
        sfx.go();
        s.raf = requestAnimationFrame(tick);
        return;
      }
      cd.innerHTML = `<span>${n}</span>`;
      sfx.count();
      n--;
      later(step, 650);
    };
    step();
  }
}

// ===========================================================
// RISULTATI
// ===========================================================
function renderResults(game, prefs, s) {
  const { mode, difficulty } = prefs;
  const total = s.history.length;
  const acc = total ? Math.round((s.correct / total) * 100) : 0;
  const avg = s.answerTimes.length ? s.answerTimes.reduce((a, b) => a + b, 0) / s.answerTimes.length : 0;

  let main = '', recLine = '', isNew = false;
  if (mode === 'sprint') {
    main = `${s.correct}<small> corrette</small>`;
    const r = submitRecord(game.id, mode, difficulty, s.correct, betterFor(mode));
    isNew = r.isNew && s.correct > 0;
    recLine = isNew ? '🏆 Nuovo record!' : `Record: ${recordText(mode, r.previous)}`;
  } else if (mode === 'serie') {
    const score = round(s.elapsed + s.wrong * PENALTY_MS, 0);
    main = fmtTime(score) + (s.wrong ? `<small> (+${s.wrong * 5}s errori)</small>` : '');
    const r = submitRecord(game.id, mode, difficulty, score, betterFor(mode));
    isNew = r.isNew;
    recLine = isNew ? '🏆 Nuovo record!' : `Record: ${recordText(mode, r.previous)}`;
  } else {
    main = `${s.correct}<small> / ${total}</small>`;
    recLine = 'Allenamento libero';
  }

  const [emoji, title] =
    isNew ? ['🏆', 'Fantastico!'] :
    acc >= 90 ? ['🤩', 'Velocissimo!'] :
    acc >= 70 ? ['😎', 'Ottimo lavoro!'] :
    acc >= 50 ? ['🙂', 'Niente male!'] :
    total === 0 ? ['😴', 'Partita vuota'] : ['💪', 'Continua così!'];

  const seenQ = new Set();
  const mistakes = s.history.filter((x) => !x.ok && !seenQ.has(x.q.html) && seenQ.add(x.q.html)).map((x) => `
    <div class="card mistake">
      <div class="q">${x.q.html.replace(/class="n[^"]*"/g, '')}</div>
      <div class="a"><span class="you">${fmtAnswer(x.q, x.given)}</span><span class="ok">${fmtAnswer(x.q, x.q.answer)}</span></div>
      <div class="tip">${x.q.tip}</div>
    </div>`).join('');

  const d = DIFFICULTIES.find((x) => x.id === difficulty);
  const m = MODES.find((x) => x.id === mode);
  const sub = d ? `${m.emo} ${m.label} · ${d.emo} ${d.label}` : `${m.emo} ${m.label}`;

  const node = h(`
    <section class="screen results">
      <div class="big-emoji">${emoji}</div>
      <h2>${title}</h2>
      <p class="sub">${sub}</p>
      <div class="card score-card">
        <div class="main">${main}</div>
        <div class="rec ${isNew ? 'new' : ''}">${recLine}</div>
      </div>
      <div class="stats">
        <div class="card"><strong>${acc}%</strong><small>precisione</small></div>
        <div class="card"><strong>${avg ? fmtTime(avg) : '—'}</strong><small>per risposta</small></div>
        <div class="card"><strong>🔥 ${s.bestStreak}</strong><small>serie migliore</small></div>
      </div>
      ${game.sessionSummary ? game.sessionSummary() : ''}
      ${mistakes ? `<div class="label">Da ripassare</div><div class="mistakes">${mistakes}</div>` : ''}
      <div class="result-actions">
        <button class="btn" id="menu">Menu</button>
        <button class="btn primary" id="again">Rigioca ⚡</button>
      </div>
    </section>`);

  node.getElementById('menu').addEventListener('click', () => { sfx.tap(); location.hash = `#/g/${game.id}`; });
  node.getElementById('again').addEventListener('click', () => { sfx.tap(); renderPlay(game); });
  mount(node);
  if (isNew) { sfx.record(); confetti(); } else sfx.end();
}

// ---------- avvio ----------
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js');
}
