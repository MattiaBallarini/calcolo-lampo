// Registro dei giochi. Per aggiungere un gioco:
// 1. crea un file in js/games/ che esporta un oggetto con la stessa forma di percentuali.js
// 2. importalo qui e aggiungilo a GAMES.
//
// Forma di un gioco:
// {
//   id, title, subtitle, icon, gradient,
//   variants: [{ id, label, example }],
//   generate(difficulty, variantIds) => {
//     tag,        // etichetta breve della variante
//     html,       // testo della domanda (HTML)
//     answer,     // numero corretto
//     decimals,   // decimali massimi della risposta
//     unit,       // '%', '€' o ''
//     allowNegative,
//     tip,        // spiegazione/scorciatoia (HTML) mostrata dopo un errore
//   }
//   // opzionali:
//   noDifficulty,                 // nasconde la scelta della difficoltà
//   difficultyNotes: { facile, medio, difficile }   // sostituisce le note delle difficoltà
//   startSession(),               // chiamato a inizio partita
//   onAnswer(q, ok, ms),          // dopo ogni risposta (ms = tempo di risposta)
//   renderProgress() => html, bindProgress(root)   // pannello nelle impostazioni
//   sessionSummary() => html      // riquadro nei risultati
//   badge() => testo | null       // badge nel menu al posto del record
// }

import percentuali from './percentuali.js';
import memoria from './memoria.js';
import somme from './somme.js';

export const GAMES = [percentuali, somme, memoria];

// Giochi in arrivo: mostrati nel menu come "presto".
export const COMING_SOON = [
  { title: 'Frazioni', subtitle: 'Da frazione a decimale e ritorno', icon: '½', gradient: ['#22c3a0', '#3db2ff'] },
];

export const getGame = (id) => GAMES.find((g) => g.id === id);
