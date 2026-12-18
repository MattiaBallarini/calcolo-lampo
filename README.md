# Calcolo Lampo ⚡

Giochi di calcolo mentale veloce, come PWA installabile su Android.

## Giochi
- **Percentuali**: percentuale di un numero, che % è, trova il totale, sconti/aumenti, variazione %.
  Tre difficoltà (numeri tondi · max 1 decimale · max 2 decimali) e tre modalità
  (Sprint 60s · Serie da 10 · Allenamento libero). Record e preferenze salvati sul dispositivo.
- **Somme**: somma di 3/4/5 numeri a due cifre, sottrazioni con prestito, passaggi di decina.
  Dopo un errore mostra i metodi: in sequenza, coppie tonde, arrotonda e correggi.
- **Memoria**: somme 1–9, complementi a 100, tabelline 11–20 (anche × 2–9) e quadrati 11–50, da sapere a memoria.
  Ripetizione dilazionata per singolo fatto (Leitner): sale di livello solo se rispondi giusto
  in meno di 2,5 s (somme 1,5 s, complementi 2 s), scende se giusto ma lento;
  ripassi a 10 min, 1, 2, 4, 8, 16, 32 giorni. Mappa colorata dei progressi.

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
