// Utility condivise dai giochi

export const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function round(x, d = 0) {
  const k = 10 ** d;
  return Math.round(x * k + (x >= 0 ? 1e-9 : -1e-9)) / k;
}

// true se x ha al massimo d decimali (tollerando gli errori dei float)
export function maxDecimals(x, d) {
  const k = x * 10 ** d;
  return Math.abs(k - Math.round(k)) < 1e-6;
}

export function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

const nf = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 4 });
export const fmt = (x) => nf.format(round(x, 4));

// Prezzi: interi senza decimali, altrimenti sempre due (12,50 €)
const money2 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtMoney = (x) => (maxDecimals(x, 0) ? fmt(x) : money2.format(x)) + ' €';

// Estrae casualmente finché `ok` non è soddisfatto
export function sample(make, ok, tries = 5000) {
  let v;
  for (let i = 0; i < tries; i++) {
    v = make();
    if (ok(v)) return v;
  }
  return v;
}
