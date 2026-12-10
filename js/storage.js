// Salvataggio locale (solo sul dispositivo): preferenze e record.
const KEY = 'calcolo-lampo.v1';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : {};
    return { prefs: data.prefs || {}, records: data.records || {}, data: data.data || {} };
  } catch {
    return { prefs: {}, records: {}, data: {} };
  }
}

let state = load();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage non disponibile */ }
}

export function getPrefs(gameId) {
  return state.prefs[gameId] || null;
}

export function setPrefs(gameId, prefs) {
  state.prefs[gameId] = prefs;
  save();
}

// Dati liberi di un gioco (es. progressi della ripetizione dilazionata)
export function getData(gameId) {
  return state.data[gameId] || null;
}

export function setData(gameId, value) {
  state.data[gameId] = value;
  save();
}

const recKey = (gameId, mode, difficulty) => `${gameId}|${mode}|${difficulty}`;

export function getRecord(gameId, mode, difficulty) {
  return state.records[recKey(gameId, mode, difficulty)] ?? null;
}

/**
 * Salva il record se migliore. `better(a, b)` dice se a è migliore di b.
 * Ritorna { isNew, previous }.
 */
export function submitRecord(gameId, mode, difficulty, value, better) {
  const k = recKey(gameId, mode, difficulty);
  const previous = state.records[k] ?? null;
  const isNew = previous === null || better(value, previous);
  if (isNew) {
    state.records[k] = value;
    save();
  }
  return { isNew, previous };
}
