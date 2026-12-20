// Ashtakavarga (BPHS ch. 66-72): benefic points (bindus) each planet receives in
// each sign from the 7 planets and the Lagna. Rahu and Ketu take no part.
// BAV = a planet's own table (0-8 per sign); SAV = the sum of the 7 BAVs (337 in all).
// Tables follow BPHS as used by Jagannatha Hora (Moon: 9th from Moon and 2nd from
// Jupiter benefic; Venus: 4th from Mars benefic).

export const AV_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const SOURCES = [...AV_PLANETS, 'Lagna'];

// RULES[target][source] = houses (counted from the source) where the target gets a point.
export const AV_RULES = {
  Sun: [[1, 2, 4, 7, 8, 9, 10, 11], [3, 6, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [3, 5, 6, 9, 10, 11, 12], [5, 6, 9, 11], [6, 7, 12], [1, 2, 4, 7, 8, 9, 10, 11], [3, 4, 6, 10, 11, 12]],
  Moon: [[3, 6, 7, 8, 10, 11], [1, 3, 6, 7, 9, 10, 11], [2, 3, 5, 6, 10, 11], [1, 3, 4, 5, 7, 8, 10, 11], [1, 2, 4, 7, 8, 10, 11], [3, 4, 5, 7, 9, 10, 11], [3, 5, 6, 11], [3, 6, 10, 11]],
  Mars: [[3, 5, 6, 10, 11], [3, 6, 11], [1, 2, 4, 7, 8, 10, 11], [3, 5, 6, 11], [6, 10, 11, 12], [6, 8, 11, 12], [1, 4, 7, 8, 9, 10, 11], [1, 3, 6, 10, 11]],
  Mercury: [[5, 6, 9, 11, 12], [2, 4, 6, 8, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 3, 5, 6, 9, 10, 11, 12], [6, 8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11], [1, 2, 4, 7, 8, 9, 10, 11], [1, 2, 4, 6, 8, 10, 11]],
  Jupiter: [[1, 2, 3, 4, 7, 8, 9, 10, 11], [2, 5, 7, 9, 11], [1, 2, 4, 7, 8, 10, 11], [1, 2, 4, 5, 6, 9, 10, 11], [1, 2, 3, 4, 7, 8, 10, 11], [2, 5, 6, 9, 10, 11], [3, 5, 6, 12], [1, 2, 4, 5, 6, 7, 9, 10, 11]],
  Venus: [[8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11, 12], [3, 4, 6, 9, 11, 12], [3, 5, 6, 9, 11], [5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 10, 11], [3, 4, 5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 11]],
  Saturn: [[1, 2, 4, 7, 8, 10, 11], [3, 6, 11], [3, 5, 6, 10, 11, 12], [6, 8, 9, 10, 11, 12], [5, 6, 11, 12], [6, 11, 12], [3, 5, 6, 11], [1, 3, 4, 6, 10, 11]],
};
export const AV_TOTAL = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };

// Returns { bav: { Sun: [12 numbers by sign 0=Aries] ... }, sav: [12 by sign] }.
export function ashtakavarga(k) {
  const signOfSource = (s) => (s === 'Lagna' ? k.lagna.sign : k.planets[s].sign);
  const bav = {};
  for (const p of AV_PLANETS) {
    const row = Array(12).fill(0);
    SOURCES.forEach((src, i) => {
      const from = signOfSource(src);
      for (const h of AV_RULES[p][i]) row[(from + h - 1) % 12]++;
    });
    bav[p] = row;
  }
  const sav = Array.from({ length: 12 }, (_, s) => AV_PLANETS.reduce((t, p) => t + bav[p][s], 0));
  return { bav, sav };
}

// Plain levels used everywhere in the report (defined next to each use).
export const savLevel = (n) => (n >= 30 ? 'strong' : n >= 25 ? 'average' : 'weak');
export const bavLevel = (n) => (n >= 5 ? 'good' : n === 4 ? 'average' : 'low');
