// Builds a complete kundli (birth chart) object from birth data.
import { planetPositions, ascendant, sunriseBefore, norm, PLANETS } from './astro.js';
import {
  SIGNS, SIGN_LORD, NAKSHATRAS, TITHIS, YOGAS_PANCHANG, KARANAS_MOVABLE, VARA, VARA_LORD,
  DASHA_ORDER, DASHA_YEARS, SHASHTIAMSA, NAK_GANA, NAK_NADI,
} from './data.js';

const NAK_SPAN = 360 / 27;
const YEAR_MS = 365.2425 * 86400000;

export const signOf = (lon) => Math.floor(norm(lon) / 30);
export const degInSign = (lon) => norm(lon) % 30;

export function nakshatraOf(lon) {
  const idx = Math.floor(norm(lon) / NAK_SPAN);
  const within = norm(lon) - idx * NAK_SPAN;
  return { index: idx, ...NAKSHATRAS[idx], pada: Math.floor(within / (NAK_SPAN / 4)) + 1, fraction: within / NAK_SPAN };
}

// ---- Divisional charts (vargas), Parashari rules. Returns sign index 0-11.
const isOdd = (s) => s % 2 === 0; // Aries (index 0) is an odd sign
export const VARGAS = {
  D1: { name: 'Rashi', area: 'Body, overall life', f: (lon) => signOf(lon) },
  D2: { name: 'Hora', area: 'Wealth', f: (lon) => { const s = signOf(lon), first = degInSign(lon) < 15; return isOdd(s) ? (first ? 4 : 3) : (first ? 3 : 4); } },
  D3: { name: 'Drekkana', area: 'Siblings, courage', f: (lon) => (signOf(lon) + 4 * Math.floor(degInSign(lon) / 10)) % 12 },
  D4: { name: 'Chaturthamsa', area: 'Property, fortune', f: (lon) => (signOf(lon) + 3 * Math.floor(degInSign(lon) / 7.5)) % 12 },
  D7: { name: 'Saptamsa', area: 'Children', f: (lon) => { const s = signOf(lon), n = Math.floor(degInSign(lon) / (30 / 7)); return (s + (isOdd(s) ? 0 : 6) + n) % 12; } },
  D9: { name: 'Navamsa', area: 'Marriage, dharma, inner strength', f: (lon) => Math.floor(norm(lon) / (30 / 9)) % 12 },
  D10: { name: 'Dasamsa', area: 'Career', f: (lon) => { const s = signOf(lon), n = Math.floor(degInSign(lon) / 3); return (s + (isOdd(s) ? 0 : 8) + n) % 12; } },
  D12: { name: 'Dwadasamsa', area: 'Parents', f: (lon) => (signOf(lon) + Math.floor(degInSign(lon) / 2.5)) % 12 },
  D16: { name: 'Shodasamsa', area: 'Vehicles, comforts', f: (lon) => ([0, 4, 8][signOf(lon) % 3] + Math.floor(degInSign(lon) / 1.875)) % 12 },
  D20: { name: 'Vimsamsa', area: 'Spiritual progress', f: (lon) => ([0, 8, 4][signOf(lon) % 3] + Math.floor(degInSign(lon) / 1.5)) % 12 },
  D24: { name: 'Chaturvimsamsa', area: 'Education', f: (lon) => ((isOdd(signOf(lon)) ? 4 : 3) + Math.floor(degInSign(lon) / 1.25)) % 12 },
  D30: { name: 'Trimsamsa', area: 'Misfortunes, health', f: (lon) => {
    const s = signOf(lon), d = degInSign(lon);
    if (isOdd(s)) return d < 5 ? 0 : d < 10 ? 10 : d < 18 ? 8 : d < 25 ? 2 : 6;
    return d < 5 ? 1 : d < 12 ? 5 : d < 20 ? 11 : d < 25 ? 9 : 7;
  } },
  D60: { name: 'Shashtiamsa', area: 'Past-life karma', f: (lon) => (signOf(lon) + Math.floor(degInSign(lon) * 2)) % 12 },
};

export function shashtiamsaOf(lon) {
  const s = signOf(lon), n = Math.floor(degInSign(lon) * 2);
  return SHASHTIAMSA[isOdd(s) ? n : 59 - n];
}

// ---- Vimshottari dasha
export function vimshottari(moonLon, birth, levels = 3) {
  const nak = nakshatraOf(moonLon);
  const startIdx = DASHA_ORDER.indexOf(nak.lord);
  const firstYears = DASHA_YEARS[nak.lord];
  // The dasha started before birth by the elapsed fraction of the nakshatra.
  let t = birth.getTime() - nak.fraction * firstYears * YEAR_MS;
  const build = (start, totalYears, firstLordIdx, depth) => {
    const list = [];
    let cur = start;
    for (let i = 0; i < 9; i++) {
      const lord = DASHA_ORDER[(firstLordIdx + i) % 9];
      const yrs = depth === 0 ? DASHA_YEARS[lord] : (totalYears * DASHA_YEARS[lord]) / 120;
      const end = cur + yrs * YEAR_MS;
      const node = { lord, start: new Date(cur), end: new Date(end), years: yrs };
      if (depth + 1 < levels) node.sub = build(cur, yrs, (firstLordIdx + i) % 9, depth + 1);
      list.push(node);
      cur = end;
    }
    return list;
  };
  const maha = build(t, 120, startIdx, 0);
  return { balance: { lord: nak.lord, years: (1 - nak.fraction) * firstYears }, maha };
}

export function currentDasha(dasha, when = new Date()) {
  const path = [];
  let list = dasha.maha;
  while (list) {
    const d = list.find((x) => x.start <= when && when < x.end);
    if (!d) break;
    path.push(d);
    list = d.sub;
  }
  return path;
}

// ---- Panchang at birth
function panchang(pos, birth, lat, lon) {
  const sun = pos.Sun.lon, moon = pos.Moon.lon;
  const elong = norm(moon - sun);
  const tithiNum = Math.floor(elong / 12); // 0..29
  const paksha = tithiNum < 15 ? 'Shukla' : 'Krishna';
  const tn = tithiNum % 15;
  const tithi = tn === 14 ? (paksha === 'Shukla' ? 'Purnima' : 'Amavasya') : TITHIS[tn];
  const yoga = YOGAS_PANCHANG[Math.floor(norm(sun + moon) / NAK_SPAN)];
  const kIdx = Math.floor(elong / 6); // 0..59
  let karana;
  if (kIdx === 0) karana = 'Kimstughna';
  else if (kIdx >= 57) karana = ['Shakuni', 'Chatushpada', 'Naga'][kIdx - 57];
  else karana = KARANAS_MOVABLE[(kIdx - 1) % 7];
  // Vedic day runs from sunrise to sunrise.
  let sunrise = null;
  try { sunrise = sunriseBefore(birth, lat, lon); } catch (e) { /* polar */ }
  const ref = sunrise || birth;
  const wd = weekdayAt(ref, lat, lon, sunrise);
  return { tithi: `${paksha} ${tithi}`, tithiIndex: tithiNum, paksha, yoga, karana, vara: VARA[wd], varaLord: VARA_LORD[wd], sunrise };
}

function weekdayAt(sunrise, lat, lon, hasSunrise) {
  // Use local mean solar time of the sunrise instant to find the civil weekday.
  const local = new Date(sunrise.getTime() + (lon / 15) * 3600000);
  return local.getUTCDay();
}

// ---- Main entry
// ayanDelta (degrees) is only for tests that reproduce book examples computed with another ayanamsa.
export function buildKundli({ name, birthUtc, lat, lon, place, tz, offsetMinutes, localTime, ayanDelta = 0 }) {
  const pos = planetPositions(birthUtc);
  let { asc, mc, ayanamsa } = ascendant(birthUtc, lat, lon);
  if (ayanDelta) {
    for (const p of PLANETS) pos[p].lon = norm(pos[p].lon + ayanDelta);
    asc = norm(asc + ayanDelta); mc = norm(mc + ayanDelta); ayanamsa -= ayanDelta;
  }
  const lagnaSign = signOf(asc);

  const planets = {};
  for (const p of PLANETS) {
    const lonP = pos[p].lon;
    const sign = signOf(lonP);
    planets[p] = {
      ...pos[p],
      sign,
      deg: degInSign(lonP),
      house: ((sign - lagnaSign + 12) % 12) + 1,
      nakshatra: nakshatraOf(lonP),
      vargas: Object.fromEntries(Object.entries(VARGAS).map(([k, v]) => [k, v.f(lonP)])),
      shashtiamsa: shashtiamsaOf(lonP),
    };
  }
  const lagna = {
    lon: asc, sign: lagnaSign, deg: degInSign(asc), nakshatra: nakshatraOf(asc),
    vargas: Object.fromEntries(Object.entries(VARGAS).map(([k, v]) => [k, v.f(asc)])),
    shashtiamsa: shashtiamsaOf(asc),
  };

  const houses = Array.from({ length: 12 }, (_, i) => {
    const sign = (lagnaSign + i) % 12;
    return { num: i + 1, sign, lord: SIGN_LORD[sign], occupants: PLANETS.filter((p) => planets[p].sign === sign) };
  });

  const moonNak = planets.Moon.nakshatra;
  return {
    input: { name, birthUtc, lat, lon, place, tz, offsetMinutes, localTime },
    ayanamsa, mc, lagna, planets, houses,
    moonSign: planets.Moon.sign, sunSign: planets.Sun.sign,
    janmaNakshatra: { ...moonNak, gana: NAK_GANA[moonNak.index], nadi: NAK_NADI[moonNak.index] },
    panchang: panchang(pos, birthUtc, lat, lon),
    dasha: vimshottari(planets.Moon.lon, birthUtc),
  };
}

export { SIGNS };
