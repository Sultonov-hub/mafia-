// Maqom (rank): grows with rating and activity. The highest one — the QMG Championship Crown —
// needs a high rating AND hard work in every section of the game.
export const RANKS = [
  { name: 'Yangi o\'yinchi', icon: '♟', need: 0 },
  { name: 'Havaskor', icon: '♙', need: 900 },
  { name: '3-razryad', icon: '🥉', need: 1050 },
  { name: '2-razryad', icon: '🥈', need: 1200 },
  { name: '1-razryad', icon: '🥇', need: 1350 },
  { name: 'Usta nomzodi', icon: '🎖', need: 1500 },
  { name: 'Sport ustasi', icon: '🏅', need: 1650 },
  { name: 'FIDE ustasi', icon: '🎗', need: 1800 },
  { name: 'Xalqaro usta', icon: '🌍', need: 1950 },
  { name: 'Grossmeyster', icon: '🏆', need: 2100 },
  { name: 'Supergrossmeyster', icon: '💎', need: 2300 },
  { name: 'QMG Chempionlik toji', icon: '👑', need: 2500, crown: true }
];
// the crown race: every section counts
export function crownTasks(P) {
  const st = P.stats || {};
  return [
    { t: 'Reyting 2500 dan yuqori', have: Math.round(P.rating), need: 2500 },
    { t: "Bot bilan g'alabalar", have: st.bot || 0, need: 150 },
    { t: 'Jahon chempionati: Javohir Sindarovni yengish', have: P.champion ? 1 : 0, need: 1 },
    { t: "Barcha 19 chempionni yengish", have: (P.beaten || []).length, need: 19 },
    { t: "Bluetooth o'yinlarda g'alabalar", have: st.bt || 0, need: 30 },
    { t: "Ikki kishi (stol oldida) o'yinlari", have: st.pvp || 0, need: 30 },
    { t: "Birgalikda (3 kishi) g'alabalar", have: st.tri || 0, need: 20 },
    { t: "Ustoz bilan darslar", have: st.teach || 0, need: 40 }
  ];
}
export function rankOf(P) {
  const done = crownTasks(P).every(x => x.have >= x.need);
  let r = 0;
  for (let i = 0; i < RANKS.length; i++) if (P.rating >= RANKS[i].need && (!RANKS[i].crown || done)) r = i;
  return r;
}
export function crownProgress(P) { const t = crownTasks(P); return t.reduce((a, x) => a + Math.min(1, x.have / x.need), 0) / t.length; }
