// Sample data shared by the three direction mockups: Yasmin 21 + 7 break, pack started Sunday 1 November 2026,
// today Sunday 15 November (day 15). Static: the mockups are not wired to the app.
window.MOCK = {
  day: 15, active: 21, off: 7,
  // the 28 days of the pack
  pack: Array.from({ length: 28 }, (_, i) => {
    const n = i + 1;
    return { n, off: n > 21, taken: n < 15, today: n === 15, period: n === 28 };
  }),
  // November 2026, Monday first: 1 November is a Sunday
  lead: 6, days: 30,
  kind: n => (n <= 21 ? 'active' : n <= 28 ? 'break' : 'next'),
  upcoming: [
    ['tra 6 giorni', 'sab 21 nov', 'Ricetta dal medico', 'chiedila al medico di base'],
    ['tra 7 giorni', 'dom 22 nov', 'Inizio pausa', 'giorno 22'],
    ['tra 13 giorni', 'sab 28 nov', 'Ciclo previsto', 'se fai la pausa'],
    ['tra 14 giorni', 'dom 29 nov', 'Prossimo blister', 'dopo la pausa'],
  ],
  weekdays: ['L', 'M', 'M', 'G', 'V', 'S', 'D'],
};
