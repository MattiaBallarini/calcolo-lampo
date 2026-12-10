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
// }

import percentuali from './percentuali.js';

export const GAMES = [percentuali];

// Giochi in arrivo: mostrati nel menu come "presto".
export const COMING_SOON = [
  { title: 'Tabelline Turbo', subtitle: 'Moltiplicazioni a raffica', icon: '×', gradient: ['#3db2ff', '#7b61ff'] },
  { title: 'Frazioni', subtitle: 'Da frazione a decimale e ritorno', icon: '½', gradient: ['#22c3a0', '#3db2ff'] },
];

export const getGame = (id) => GAMES.find((g) => g.id === id);
