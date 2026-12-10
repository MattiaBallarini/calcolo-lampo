# Calcolo Lampo ⚡

Giochi di calcolo mentale veloce, come PWA installabile su Android.

## Giochi
- **Percentuali**: percentuale di un numero, che % è, trova il totale, sconti/aumenti, variazione %.
  Tre difficoltà (numeri tondi · max 1 decimale · max 2 decimali) e tre modalità
  (Sprint 60s · Serie da 10 · Allenamento libero). Record e preferenze salvati sul dispositivo.

## Installare sul telefono
Apri il sito con Chrome su Android → menu ⋮ → **Installa app**.

## Provare in locale
```
python -m http.server 5173
```
poi apri http://localhost:5173

## Aggiungere un gioco
1. Crea `js/games/<nome>.js` con la stessa forma di `percentuali.js` (vedi il commento in `js/games/index.js`).
2. Registralo in `js/games/index.js`.
3. Aggiungi il file a `SHELL` in `sw.js` e incrementa `VERSION`.
