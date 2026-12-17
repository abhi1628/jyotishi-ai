// Interpretation layer: dignity, strength, doshas, yogas, karma, remedies.
import { norm, angDiff, siderealAt } from './astro.js';
import { signOf } from './kundli.js';
import {
  SIGNS, SIGN_LORD, EXALT, OWN, MOOLA, FRIENDS, COMBUST_ORB, COMBUST_ORB_RETRO, ASPECTS, DIG_BALA,
  NATURAL_BENEFICS, NATURAL_MALEFICS, PLANET_IN_HOUSE, HOUSE_TOPICS, NODE_AXIS, KETU_SIGN_PAST,
  ATMAKARAKA_TEXT, SHASHTIAMSA_MALEFIC, REMEDIES, KAAL_SARP_NAMES, GANDMOOL, PLANET_KARAKA,
} from './data.js';

const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const KENDRA = [1, 4, 7, 10];
const TRIKONA = [1, 5, 9];
const DUSTHANA = [6, 8, 12];
const houseFrom = (fromSign, sign) => ((sign - fromSign + 12) % 12) + 1;

// ---------------- Dignity
export function dignity(planet, sign, deg) {
  const ex = EXALT[planet];
  if (ex && ex[0] === sign) return 'Exalted';
  if (ex && (ex[0] + 6) % 12 === sign) return 'Debilitated';
  const m = MOOLA[planet];
  if (m && m[0] === sign && deg >= m[1] && deg < m[2]) return 'Moolatrikona';
  if (OWN[planet] && OWN[planet].includes(sign)) return 'Own sign';
  const lord = SIGN_LORD[sign];
  if (lord === planet) return 'Own sign';
  const fr = FRIENDS[planet];
  if (fr.f.includes(lord)) return 'Friendly sign';
  if (fr.e.includes(lord)) return 'Enemy sign';
  return 'Neutral sign';
}

const DIGNITY_SCORE = { Exalted: 24, Moolatrikona: 18, 'Own sign': 15, 'Friendly sign': 6, 'Neutral sign': 0, 'Enemy sign': -7, Debilitated: -20 };

// Which signs (counted from a planet) it aspects.
export function aspectedSigns(planet, sign) {
  return ASPECTS[planet].map((n) => (sign + n - 1) % 12);
}
export function aspectsOn(k, sign) {
  return Object.keys(k.planets).filter((p) => aspectedSigns(p, k.planets[p].sign).includes(sign));
}

// ---------------- Functional nature for the ascendant
export function functionalNature(k) {
  const L = k.lagna.sign;
  const owned = {};
  for (const p of SEVEN) owned[p] = [];
  for (let h = 1; h <= 12; h++) owned[SIGN_LORD[(L + h - 1) % 12]].push(h);
  const res = {};
  for (const p of SEVEN) {
    const hs = owned[p];
    let score = 0;
    const isLagnaLord = hs.includes(1);
    for (const h of hs) {
      if (TRIKONA.includes(h)) score += 2;
      else if (KENDRA.includes(h)) score += NATURAL_MALEFICS.includes(p) ? 1 : -0.5;
      else if ([3, 6, 11].includes(h)) score -= 2;
      else if (h === 8 && !isLagnaLord && !['Sun', 'Moon'].includes(p)) score -= 2;
    }
    const yogakaraka = !isLagnaLord && hs.some((h) => KENDRA.includes(h)) && hs.some((h) => TRIKONA.includes(h));
    let nature = score > 0 ? 'Benefic' : score < 0 ? 'Malefic' : 'Neutral';
    if (isLagnaLord) nature = 'Benefic';
    if (yogakaraka) nature = 'Yogakaraka';
    res[p] = { owns: hs, nature, yogakaraka };
  }
  // Nodes act like the lord of the sign they occupy.
  for (const n of ['Rahu', 'Ketu']) {
    const disp = SIGN_LORD[k.planets[n].sign];
    res[n] = { owns: [], nature: ['Malefic', 'Neutral'].includes(res[disp].nature) ? 'Malefic' : 'Mixed', dispositor: disp };
  }
  return res;
}

// ---------------- Strength (simplified, transparent)
export function planetStrength(k) {
  const out = {};
  const sun = k.planets.Sun;
  const moonSign = k.planets.Moon.sign;
  for (const p of Object.keys(k.planets)) {
    const P = k.planets[p];
    const notes = [];
    let s = 50;
    const dig = dignity(p, P.sign, P.deg);
    if (p !== 'Rahu' && p !== 'Ketu' || ['Exalted', 'Debilitated'].includes(dig)) {
      s += DIGNITY_SCORE[dig] ?? 0;
      notes.push(`${dig} in ${SIGNS[P.sign]}`);
    }
    // Neecha bhanga (cancellation of debility)
    let neechaBhanga = false;
    if (dig === 'Debilitated' && p !== 'Rahu' && p !== 'Ketu') {
      const debLord = SIGN_LORD[P.sign];
      const exLord = SIGN_LORD[EXALT[p][0]];
      const inKendra = (q) => KENDRA.includes(k.planets[q].house) || KENDRA.includes(houseFrom(moonSign, k.planets[q].sign));
      if (inKendra(debLord) || inKendra(exLord) || P.vargas.D9 === EXALT[p][0]) {
        neechaBhanga = true; s += 15; notes.push('Neecha Bhanga: debility cancelled');
      }
    }
    // House placement
    const h = P.house;
    if (KENDRA.includes(h) || TRIKONA.includes(h)) { s += 8; notes.push(`in ${ord(h)} house (kendra/trikona)`); }
    if (DUSTHANA.includes(h)) {
      if (NATURAL_MALEFICS.includes(p) && h === 6) { s += 5; notes.push('malefic in 6th: good for fighting obstacles'); }
      else { s -= 8; notes.push(`in ${ord(h)} house (dusthana)`); }
    }
    if ([3, 11].includes(h) && NATURAL_MALEFICS.includes(p)) { s += 6; notes.push('malefic in upachaya house'); }
    if (DIG_BALA[p] === h) { s += 8; notes.push('directional strength (dig bala)'); }
    if ((DIG_BALA[p] + 6 - 1) % 12 + 1 === h) { s -= 5; notes.push('no directional strength (dig bala zero point)'); }
    // Combustion
    let combust = false;
    if (COMBUST_ORB[p]) {
      const orb = (P.retro && COMBUST_ORB_RETRO[p]) || COMBUST_ORB[p];
      const dist = Math.abs(angDiff(sun.lon, P.lon));
      if (dist < orb) { combust = true; const deep = dist < orb / 2; s -= deep ? 12 : 6; notes.push(`${deep ? 'deeply ' : ''}combust (${dist.toFixed(1)}° from Sun)`); }
    }
    if (P.retro && !['Rahu', 'Ketu', 'Sun', 'Moon'].includes(p)) { s += 5; notes.push('retrograde (cheshta bala)'); }
    // Navamsa
    const d9 = P.vargas.D9;
    if (d9 === P.sign) { s += 10; notes.push('vargottama (same sign in D1 and D9)'); }
    const d9dig = dignity(p, d9, 15);
    if (['Exalted', 'Own sign'].includes(d9dig)) { s += 6; notes.push(`${d9dig.toLowerCase()} in navamsa`); }
    if (d9dig === 'Debilitated') { s -= 8; notes.push('debilitated in navamsa'); }
    // Paksha bala for Moon
    if (p === 'Moon') {
      const e = Math.abs(angDiff(sun.lon, P.lon));
      if (e < 72) { s -= 12; notes.push('weak Moon (close to Sun, little light)'); }
      else if (e > 144) { s += 6; notes.push('bright Moon (near full)'); }
    }
    // Conjunctions / aspects
    const together = Object.keys(k.planets).filter((q) => q !== p && k.planets[q].sign === P.sign);
    const aspecting = aspectsOn(k, P.sign).filter((q) => q !== p && !together.includes(q));
    if (together.includes('Jupiter') || aspecting.includes('Jupiter')) { s += 6; notes.push('protected by Jupiter'); }
    for (const m of ['Saturn', 'Rahu', 'Ketu', 'Mars']) {
      if (m !== p && together.includes(m)) { s -= 4; notes.push(`afflicted by conjunction with ${m}`); }
    }
    // Graha yuddha (planetary war) among Mars..Saturn within 1°
    if (['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(p)) {
      for (const q of ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) {
        if (q !== p && Math.abs(angDiff(P.lon, k.planets[q].lon)) < 1) {
          // Loser: the planet with the higher longitude (traditional simplification).
          if (P.lon > k.planets[q].lon) { s -= 10; notes.push(`loses planetary war with ${q}`); }
          else notes.push(`wins planetary war with ${q}`);
        }
      }
    }
    // Soft-limit into 0-100 so extreme combinations stay distinguishable.
    s = Math.round(100 / (1 + Math.exp(-(s - 50) / 24)));
    out[p] = { score: s, label: s >= 65 ? 'Strong' : s >= 45 ? 'Moderate' : 'Weak', dignity: dig, combust, neechaBhanga, notes };
  }
  return out;
}

function ord(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
export { ord };

// ---------------- Planet in house reading
export function houseEffects(k, strength, fn) {
  return Object.keys(k.planets).map((p) => {
    const P = k.planets[p];
    const [good, bad] = PLANET_IN_HOUSE[p][P.house - 1];
    const st = strength[p];
    // Strong, well-placed planets deliver the good side; weak/afflicted ones the challenging side.
    const leaning = st.score >= 60 ? 'good' : st.score < 42 ? 'bad' : 'mixed';
    const owns = fn[p].owns && fn[p].owns.length ? `Lord of house ${fn[p].owns.join(' & ')}` : `Acts like its sign lord ${fn[p].dispositor}`;
    return { planet: p, house: P.house, sign: P.sign, good, bad, leaning, owns, nature: fn[p].nature, strength: st };
  });
}

// ---------------- House by house
export function houseReport(k, strength) {
  return k.houses.map((h) => {
    const lord = h.lord;
    const L = k.planets[lord];
    const aspects = aspectsOn(k, h.sign).filter((p) => !h.occupants.includes(p));
    const benefics = [...h.occupants, ...aspects].filter((p) => NATURAL_BENEFICS.includes(p));
    const malefics = [...h.occupants, ...aspects].filter((p) => NATURAL_MALEFICS.includes(p));
    // Start neutral, then weigh the lord, occupants and aspects.
    let score = 50 + 0.55 * (strength[lord].score - 50);
    for (const p of h.occupants) score += 0.15 * (strength[p].score - 50);
    // A malefic in its own sign protects its house rather than harming it.
    const ownMalefic = (p) => SIGN_LORD[h.sign] === p;
    score += benefics.length * 6 - malefics.filter((p) => !ownMalefic(p)).length * 4;
    if (DUSTHANA.includes(L.house) && ![6, 8, 12].includes(h.num)) score -= 7;
    if (KENDRA.includes(L.house) || TRIKONA.includes(L.house)) score += 5;
    score = Math.max(5, Math.min(95, Math.round(score)));
    return {
      ...h, topics: HOUSE_TOPICS[h.num - 1], lordHouse: L.house, lordStrength: strength[lord].label,
      aspects, score, verdict: score >= 62 ? 'Well supported' : score >= 45 ? 'Mixed' : 'Needs care',
    };
  });
}

// ---------------- Doshas
export function doshas(k, strength, now = new Date()) {
  const out = [];
  const P = k.planets;
  const L = k.lagna.sign;

  // Mangal dosha from Lagna, Moon and Venus
  const mangalHouses = [1, 2, 4, 7, 8, 12];
  const fromL = P.Mars.house, fromM = houseFrom(P.Moon.sign, P.Mars.sign), fromV = houseFrom(P.Venus.sign, P.Mars.sign);
  const refs = [];
  if (mangalHouses.includes(fromL)) refs.push(`Lagna (house ${fromL})`);
  if (mangalHouses.includes(fromM)) refs.push(`Moon (house ${fromM})`);
  if (mangalHouses.includes(fromV)) refs.push(`Venus (house ${fromV})`);
  if (refs.length) {
    const cancel = [];
    if (['Exalted', 'Own sign', 'Moolatrikona'].includes(strength.Mars.dignity)) cancel.push('Mars is in its own or exaltation sign');
    if (['Leo', 'Aquarius'].includes(SIGNS[P.Mars.sign])) cancel.push('Mars in Leo or Aquarius');
    if (P.Mars.sign === P.Jupiter.sign || aspectsOn(k, P.Mars.sign).includes('Jupiter')) cancel.push('Jupiter conjoins or aspects Mars');
    if (fromL === 2 && ['Gemini', 'Virgo'].includes(SIGNS[P.Mars.sign])) cancel.push('Mars in 2nd in a Mercury sign');
    if (fromL === 12 && ['Taurus', 'Libra'].includes(SIGNS[P.Mars.sign])) cancel.push('Mars in 12th in a Venus sign');
    if (fromL === 4 && ['Aries', 'Scorpio'].includes(SIGNS[P.Mars.sign])) cancel.push('Mars in 4th in own sign');
    if (fromL === 7 && ['Cancer', 'Capricorn'].includes(SIGNS[P.Mars.sign])) cancel.push('Mars in 7th in Cancer/Capricorn');
    if (fromL === 8 && ['Sagittarius', 'Pisces'].includes(SIGNS[P.Mars.sign])) cancel.push('Mars in 8th in a Jupiter sign');
    const fromLagna = refs[0].startsWith('Lagna');
    const severity = cancel.length ? 'Low (cancelled)' : fromLagna && refs.length >= 2 ? 'High' : fromLagna ? 'Medium' : 'Mild';
    out.push({
      name: 'Mangal Dosha (Manglik)', present: true, severity,
      detail: `Mars is placed in a sensitive house counted from ${refs.join(', ')}. It can bring heat, arguments or delays in marriage and partnerships.` +
        (cancel.length ? ` Cancellation factors: ${cancel.join('; ')}.` : '') + ' Traditionally it is also neutralised when the partner has a similar Mars placement, and it eases after age 28.',
      remedies: ['Recite Hanuman Chalisa daily and visit a Hanuman temple on Tuesdays', 'Mangal beej mantra 10,000 times over 40 days: Om Kraam Kreem Kraum Sah Bhaumaya Namah', 'Kumbh vivah or Mangal shanti puja before marriage if severity is high', 'Donate red masoor dal and jaggery on Tuesdays'],
    });
  } else {
    out.push({ name: 'Mangal Dosha (Manglik)', present: false, detail: 'Mars is not in 1, 2, 4, 7, 8 or 12 from Lagna, Moon or Venus.' });
  }

  // Kaal Sarp: all 7 planets on one side of the Rahu-Ketu axis
  const rahu = P.Rahu.lon;
  const side = SEVEN.map((p) => norm(P[p].lon - rahu) < 180);
  const allOne = side.every((x) => x) || side.every((x) => !x);
  if (allOne) {
    const full = SEVEN.every((p) => P[p].sign !== P.Rahu.sign && P[p].sign !== P.Ketu.sign);
    const type = KAAL_SARP_NAMES[P.Rahu.house - 1];
    out.push({
      name: `Kaal Sarp Dosha (${type})`, present: true, severity: full ? 'Full' : 'Partial',
      detail: `All seven planets are hemmed between Rahu (house ${P.Rahu.house}) and Ketu (house ${P.Ketu.house}). Life tends to move in sudden swings, with efforts sometimes blocked until the nodes are pacified; results improve markedly after the mid-30s. ${type} Kaal Sarp especially affects the matters of houses ${P.Rahu.house} and ${P.Ketu.house}.`,
      remedies: ['Kaal Sarp shanti puja at Trimbakeshwar (Nashik) or Ujjain, especially on Nag Panchami', 'Maha Mrityunjaya mantra daily (108 times)', 'Rahu and Ketu beej mantras', 'Offer milk on a Shivling on Mondays; worship of Nag Devta'],
    });
  } else {
    out.push({ name: 'Kaal Sarp Dosha', present: false, detail: 'Planets fall on both sides of the Rahu-Ketu axis.' });
  }

  // Pitra dosha
  const pitra = [];
  const afflictors = ['Rahu', 'Ketu', 'Saturn'];
  const conjSun = afflictors.filter((a) => P[a].sign === P.Sun.sign);
  if (conjSun.length) pitra.push(`Sun (karaka for father and ancestors) is conjunct ${conjSun.join(' & ')}`);
  const ninth = (L + 8) % 12;
  const in9 = afflictors.filter((a) => P[a].sign === ninth);
  if (in9.length) pitra.push(`${in9.join(' & ')} in the 9th house of ancestors`);
  const lord9 = SIGN_LORD[ninth];
  if (DUSTHANA.includes(P[lord9].house) && afflictors.some((a) => P[a].sign === P[lord9].sign)) pitra.push(`9th lord ${lord9} is in house ${P[lord9].house} with a malefic`);
  if (P.Rahu.house === 9 || P.Ketu.house === 9) { /* already covered */ }
  if (afflictors.filter((a) => aspectsOn(k, P.Sun.sign).includes(a)).length >= 2) pitra.push('Sun is aspected by two of Saturn/Rahu/Ketu');
  if (P.Sun.house === 9 && (P.Saturn.sign === ninth || aspectsOn(k, ninth).includes('Saturn'))) pitra.push('Sun in 9th influenced by Saturn');
  out.push(pitra.length ? {
    name: 'Pitra Dosha', present: true, severity: pitra.length >= 2 ? 'High' : 'Medium',
    detail: `Indicates unresolved ancestral karma (Pitru rina): ${pitra.join('; ')}. It can show as obstacles in progeny, family harmony, career growth or blessings that come late despite effort.`,
    remedies: ['Perform Shraddh and Tarpan for ancestors every year during Pitru Paksha', 'Narayan Bali / Tripindi Shraddh at Gaya, Trimbakeshwar or Haridwar', 'Feed crows, cows and dogs, and offer food to Brahmins on Amavasya', 'Offer water to a Peepal tree on Saturdays and light a lamp', 'Recite Pitra Gayatri or Pitru Stotra; respect and serve elders of the family'],
  } : { name: 'Pitra Dosha', present: false, detail: 'Sun and the 9th house are free from Rahu, Ketu and Saturn affliction.' });

  // Grahan dosha
  const grahan = [];
  for (const lum of ['Sun', 'Moon']) for (const n of ['Rahu', 'Ketu']) if (P[lum].sign === P[n].sign) grahan.push(`${lum} with ${n}`);
  if (grahan.length) out.push({
    name: 'Grahan Dosha', present: true, severity: 'Medium',
    detail: `${grahan.join(', ')}. The eclipsing node clouds the luminary: confidence and father matters (Sun) or peace of mind and mother (Moon) need care.`,
    remedies: ['Surya Arghya daily (for Sun) / Shiva abhishek on Mondays (for Moon)', 'Chant the luminary\'s beej mantra and Maha Mrityunjaya mantra', 'Donate during solar and lunar eclipses'],
  });

  // Guru Chandal
  if (P.Jupiter.sign === P.Rahu.sign || P.Jupiter.sign === P.Ketu.sign) out.push({
    name: 'Guru Chandal Dosha', present: true, severity: strength.Jupiter.score >= 60 ? 'Low' : 'Medium',
    detail: `Jupiter is with ${P.Jupiter.sign === P.Rahu.sign ? 'Rahu' : 'Ketu'}. Judgement, ethics or relationship with teachers can be tested; may bring unorthodox beliefs.`,
    remedies: ['Respect gurus and elders', 'Guru beej mantra on Thursdays', 'Donate yellow items and books on Thursdays'],
  });

  // Shrapit dosha
  if (P.Saturn.sign === P.Rahu.sign) out.push({
    name: 'Shrapit Dosha', present: true, severity: 'Medium',
    detail: 'Saturn is conjunct Rahu, said to indicate a curse carried over from past-life actions. It causes delays and repeated obstacles until karma is consciously worked off through service.',
    remedies: ['Shrapit dosha nivaran puja', 'Serve the poor and labourers on Saturdays', 'Shani and Rahu mantras; Hanuman Chalisa'],
  });

  // Angarak dosha
  if (P.Mars.sign === P.Rahu.sign || P.Mars.sign === P.Ketu.sign) out.push({
    name: 'Angarak Dosha', present: true, severity: 'Medium',
    detail: 'Mars is with a node, which can produce anger, impulsiveness, accidents or disputes.',
    remedies: ['Hanuman worship on Tuesdays', 'Mangal mantra', 'Practise patience; avoid risky driving and arguments'],
  });

  // Vish dosha
  if (P.Moon.sign === P.Saturn.sign) out.push({
    name: 'Vish Dosha (Moon-Saturn)', present: true, severity: 'Medium',
    detail: 'Moon is conjunct Saturn, which can give a heavy, worried mind, low moods and emotional restraint, though also maturity.',
    remedies: ['Shiva abhishek with milk on Mondays', 'Om Namah Shivaya japa', 'Serve your mother; donate milk and rice'],
  });

  // Kemadruma
  const moonS = P.Moon.sign;
  const adj = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].filter((p) => [(moonS + 1) % 12, (moonS + 11) % 12].includes(P[p].sign) || P[p].sign === moonS);
  if (!adj.length) {
    const cancelled = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].some((p) => KENDRA.includes(P[p].house) || KENDRA.includes(houseFrom(moonS, P[p].sign)));
    out.push({
      name: 'Kemadruma Dosha', present: true, severity: cancelled ? 'Low (cancelled)' : 'Medium',
      detail: 'No planet is with or on either side of the Moon, which can give feelings of loneliness or financial ups and downs.' + (cancelled ? ' It is cancelled by planets in kendras.' : ''),
      remedies: ['Worship Goddess Parvati / Shiva on Mondays', 'Chandra mantra', 'Wear silver; keep regular routines'],
    });
  }

  // Gandmool
  if (GANDMOOL.includes(k.janmaNakshatra.name)) out.push({
    name: 'Gandmool Nakshatra', present: true, severity: 'Low',
    detail: `The Moon is in ${k.janmaNakshatra.name}, a gandmool (junction) nakshatra. Tradition advises a shanti puja, typically on the 27th day after birth when the Moon returns to the same nakshatra.`,
    remedies: ['Gandmool shanti puja', `Worship of the nakshatra lord (${k.janmaNakshatra.lord})`],
  });

  // Sade Sati (current)
  out.push(sadeSati(k, now));
  return out;
}

// ---------------- Saturn transits relative to natal Moon
export function saturnTimeline(k, from, years = 90) {
  const moon = k.planets.Moon.sign;
  const phases = [];
  let cur = null;
  const step = 15 * 86400000;
  for (let t = from.getTime(); t < from.getTime() + years * 365.25 * 86400000; t += step) {
    const s = signOf(siderealAt('Saturn', new Date(t)));
    const h = houseFrom(moon, s);
    let phase = null;
    if (h === 12) phase = 'Sade Sati (rising phase)';
    else if (h === 1) phase = 'Sade Sati (peak phase)';
    else if (h === 2) phase = 'Sade Sati (setting phase)';
    else if (h === 4) phase = 'Kantak Shani / Dhaiya (4th)';
    else if (h === 8) phase = 'Ashtama Shani / Dhaiya (8th)';
    if (!cur || cur.phase !== phase) {
      if (cur) { cur.end = new Date(t); if (cur.phase) phases.push(cur); }
      cur = { phase, start: new Date(t) };
    }
  }
  if (cur && cur.phase) { cur.end = null; phases.push(cur); }
  return phases;
}

function sadeSati(k, now) {
  const s = signOf(siderealAt('Saturn', now));
  const h = houseFrom(k.planets.Moon.sign, s);
  const map = { 12: 'rising phase', 1: 'peak phase', 2: 'setting phase' };
  const timeline = saturnTimeline(k, new Date(now.getTime() - 8 * 365.25 * 86400000), 40)
    .filter((p) => p.phase.startsWith('Sade Sati'));
  const remedies = ['Hanuman Chalisa every Tuesday and Saturday', 'Shani beej mantra or Dasharatha Shani Stotra on Saturdays', 'Light a mustard-oil lamp under a Peepal tree on Saturday evening', 'Donate black sesame, urad and mustard oil; serve the elderly and labourers', 'Keep conduct honest and disciplined; Saturn rewards hard work'];
  if (map[h]) return {
    name: 'Sade Sati (current)', present: true, severity: h === 1 ? 'High' : 'Medium',
    detail: `Transiting Saturn is in ${SIGNS[s]}, the ${ord(h)} sign from your Moon sign: you are in the ${map[h]} of Sade Sati. It is a 7.5-year period of pressure, responsibility and karmic correction that rewards patience and steady effort.`,
    remedies, timeline,
  };
  if (h === 4 || h === 8) return {
    name: `Shani Dhaiya (${h === 4 ? 'Kantak' : 'Ashtama'} Shani)`, present: true, severity: 'Medium',
    detail: `Transiting Saturn is ${ord(h)} from your Moon sign (${SIGNS[s]}). This 2.5-year Dhaiya brings ${h === 4 ? 'pressure on home, mother, property and peace of mind' : 'health care, obstacles and sudden changes'}.`,
    remedies, timeline,
  };
  return { name: 'Sade Sati (current)', present: false, detail: `Transiting Saturn is in ${SIGNS[s]}, ${ord(h)} from your Moon sign: no Sade Sati or Dhaiya at present.`, timeline };
}

// ---------------- Yogas
export function yogas(k, strength, fn) {
  const P = k.planets;
  const L = k.lagna.sign;
  const out = [];
  const add = (name, detail, good = true) => out.push({ name, detail, good });
  const kendraFrom = (refSign, p) => KENDRA.includes(houseFrom(refSign, P[p].sign));
  const lordOf = (h) => SIGN_LORD[(L + h - 1) % 12];

  if (kendraFrom(P.Moon.sign, 'Jupiter')) add('Gaja Kesari Yoga', 'Jupiter is in a kendra from the Moon: intelligence, respect, lasting reputation and protection from enemies.');
  if (P.Sun.sign === P.Mercury.sign) add('Budhaditya Yoga', 'Sun and Mercury together: sharp intellect, communication and administrative ability' + (strength.Mercury.combust ? ' (Mercury is combust, so results are partial).' : '.'));
  if (P.Moon.sign === P.Mars.sign) add('Chandra-Mangal Yoga', 'Moon with Mars: drive to earn, enterprising and financially resourceful.');
  const mahapurusha = { Mars: 'Ruchaka', Mercury: 'Bhadra', Jupiter: 'Hamsa', Venus: 'Malavya', Saturn: 'Shasha' };
  for (const [p, n] of Object.entries(mahapurusha)) {
    if (KENDRA.includes(P[p].house) && ['Exalted', 'Own sign', 'Moolatrikona'].includes(strength[p].dignity)) {
      add(`${n} Yoga (Pancha Mahapurusha)`, `${p} is in its own/exaltation sign in a kendra: outstanding qualities of ${p} (${PLANET_KARAKA[p]}).`);
    }
  }
  // Raja yoga: kendra lord with trikona lord (conjunction, mutual aspect, or exchange)
  const seen = new Set();
  for (const kh of [1, 4, 7, 10]) for (const th of [1, 5, 9]) {
    const a = lordOf(kh), b = lordOf(th);
    if (a === b) { if (kh !== 1 && !seen.has(a)) { seen.add(a); add(`Raja Yoga (Yogakaraka ${a})`, `${a} owns both the ${ord(kh)} and ${ord(th)} houses: a natural giver of status and success, especially in its dasha.`); } continue; }
    const key = [a, b].sort().join('-');
    if (seen.has(key)) continue;
    const conj = P[a].sign === P[b].sign;
    const exch = P[a].sign === (L + th - 1) % 12 && P[b].sign === (L + kh - 1) % 12;
    const mutual = aspectedSigns(a, P[a].sign).includes(P[b].sign) && aspectedSigns(b, P[b].sign).includes(P[a].sign);
    if (conj || exch || mutual) {
      seen.add(key);
      add('Raja Yoga', `${a} (lord of ${ord(kh)}) and ${b} (lord of ${ord(th)}) are linked by ${conj ? 'conjunction' : exch ? 'exchange of signs' : 'mutual aspect'}: rise in status, authority and success.`);
    }
  }
  // Dhana yoga
  for (const wh of [2, 11]) for (const th of [1, 5, 9]) {
    const a = lordOf(wh), b = lordOf(th);
    if (a !== b && P[a].sign === P[b].sign) add('Dhana Yoga', `Lord of ${ord(wh)} (${a}) with lord of ${ord(th)} (${b}): good potential for wealth.`);
  }
  // Vipareeta raja yoga
  for (const dh of DUSTHANA) {
    const lord = lordOf(dh);
    if (DUSTHANA.includes(P[lord].house) && P[lord].house !== dh) {
      add(`Vipareeta Raja Yoga (${{ 6: 'Harsha', 8: 'Sarala', 12: 'Vimala' }[dh]})`, `Lord of ${ord(dh)} (${lord}) sits in the ${ord(P[lord].house)}: success that comes through adversity or others' losses.`);
    }
  }
  // Neecha bhanga
  for (const p of SEVEN) if (strength[p].neechaBhanga) add('Neecha Bhanga Raja Yoga', `${p} is debilitated but its debility is cancelled: initial struggles turn into notable success.`);
  // Adhi yoga
  const adhi = ['Mercury', 'Jupiter', 'Venus'].filter((p) => [6, 7, 8].includes(houseFrom(P.Moon.sign, P[p].sign)));
  if (adhi.length >= 2) add('Adhi Yoga', `${adhi.join(', ')} in the 6th/7th/8th from the Moon: leadership, comfort and victory over opponents.`);
  // Sunapha / Anapha / Durudhara
  const others = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const second = others.filter((p) => houseFrom(P.Moon.sign, P[p].sign) === 2);
  const twelfth = others.filter((p) => houseFrom(P.Moon.sign, P[p].sign) === 12);
  if (second.length && twelfth.length) add('Durudhara Yoga', `Planets on both sides of the Moon (${second.join(', ')} / ${twelfth.join(', ')}): wealth, comforts and generosity.`);
  else if (second.length) add('Sunapha Yoga', `${second.join(', ')} in 2nd from the Moon: self-earned wealth and good reputation.`);
  else if (twelfth.length) add('Anapha Yoga', `${twelfth.join(', ')} in 12th from the Moon: good health, character and comforts.`);
  // Amala
  const tenthFromL = (L + 9) % 12;
  const in10 = Object.keys(P).filter((p) => P[p].sign === tenthFromL);
  if (in10.length && in10.every((p) => NATURAL_BENEFICS.includes(p))) add('Amala Yoga', `Only benefics (${in10.join(', ')}) in the 10th: spotless reputation and ethical career.`);
  // Lakshmi yoga
  const l9 = lordOf(9);
  if ((KENDRA.includes(P[l9].house) || TRIKONA.includes(P[l9].house)) && ['Exalted', 'Own sign', 'Moolatrikona'].includes(strength[l9].dignity) && strength[lordOf(1)].score >= 55) {
    add('Lakshmi Yoga', `9th lord ${l9} is strong in a kendra/trikona with a strong Lagna lord: prosperity and good fortune.`);
  }
  // Saraswati yoga (Jupiter, Venus, Mercury in kendra/trikona/2nd, Jupiter strong)
  if (['Jupiter', 'Venus', 'Mercury'].every((p) => [1, 2, 4, 5, 7, 9, 10].includes(P[p].house)) && strength.Jupiter.score >= 55) {
    add('Saraswati Yoga', 'Jupiter, Venus and Mercury in kendras/trikonas/2nd: learning, arts, eloquence.');
  }
  // Parivartana (exchange) among any lords
  for (let i = 0; i < SEVEN.length; i++) for (let j = i + 1; j < SEVEN.length; j++) {
    const a = SEVEN[i], b = SEVEN[j];
    if (SIGN_LORD[P[a].sign] === b && SIGN_LORD[P[b].sign] === a) add('Parivartana Yoga', `${a} and ${b} exchange signs (houses ${P[a].house} and ${P[b].house}): the two houses support each other strongly.`);
  }
  // Daridra-type caution: lagna lord in dusthana
  const ll = lordOf(1);
  if (DUSTHANA.includes(P[ll].house)) add('Lagna lord in dusthana', `Lagna lord ${ll} is in the ${ord(P[ll].house)} house: more effort is needed for health and self-direction; strengthening ${ll} is recommended.`, false);
  return out;
}

// ---------------- Karmic / past-life reflections
export function karmic(k, strength) {
  const P = k.planets;
  const out = [];
  out.push({ title: 'Rahu-Ketu axis: the soul\'s journey', text: NODE_AXIS[P.Rahu.house - 1] });
  out.push({ title: `Ketu in ${SIGNS[P.Ketu.sign]}: what you bring from past lives`, text: KETU_SIGN_PAST[P.Ketu.sign] });

  // Atmakaraka (Jaimini): highest degree within a sign among 7 planets
  const ak = SEVEN.slice().sort((a, b) => P[b].deg - P[a].deg)[0];
  const karakamsa = P[ak].vargas.D9;
  out.push({ title: `Atmakaraka: ${ak} (${P[ak].deg.toFixed(2)}°)`, text: `${ATMAKARAKA_TEXT[ak]} Your Karakamsa (Atmakaraka's navamsa) is ${SIGNS[karakamsa]}, which colours the soul's deepest desire.` });

  // 12th house: liberation and debts from past
  const h12 = k.houses[11];
  out.push({ title: '12th house: losses, moksha and karmic debts', text: h12.occupants.length ? `${h12.occupants.join(', ')} in the 12th: past-life debts connected with ${h12.occupants.map((p) => PLANET_KARAKA[p].split(',')[0]).join(', ')} are settled through expenditure, charity or isolation. The 12th lord ${h12.lord} sits in house ${P[h12.lord].house}.` : `The 12th house is empty; its lord ${h12.lord} in house ${P[h12.lord].house} shows where you spend and release karma.` });

  // 5th house: purva punya
  const h5 = k.houses[4];
  const l5 = h5.lord;
  const good5 = strength[l5].score >= 55;
  out.push({ title: '5th house: purva punya (merit from past lives)', text: `5th lord ${l5} is ${strength[l5].label.toLowerCase()} in house ${P[l5].house}${h5.occupants.length ? `, with ${h5.occupants.join(', ')} in the 5th` : ''}. ${good5 ? 'You carry good merit from past lives, which shows as intelligence, children, mantra-siddhi and timely luck.' : 'Past merit needs to be rebuilt: mantra japa, teaching others and charity for children strengthen this house.'}` });

  // 9th house: dharma, ancestors
  const h9 = k.houses[8];
  out.push({ title: '9th house: ancestors and dharma', text: `9th lord ${h9.lord} is in house ${P[h9.lord].house} (${strength[h9.lord].label.toLowerCase()}). ${h9.occupants.length ? `${h9.occupants.join(', ')} occupy the 9th. ` : ''}This shows blessings from father, guru and ancestors and how fortune flows to you.` });

  // Saturn: karmic debt area
  out.push({ title: `Saturn in house ${P.Saturn.house}: area of karmic homework`, text: `Saturn shows where past-life debts must be repaid with patience: matters of ${HOUSE_TOPICS[P.Saturn.house - 1]}. Delays here are lessons, not denials.` });

  // D60
  const d60L = k.lagna.shashtiamsa;
  const d60AK = P[ak].shashtiamsa;
  out.push({
    title: 'D60 Shashtiamsa (past-life karma chart)',
    text: `Lagna falls in the "${d60L}" shashtiamsa (${SHASHTIAMSA_MALEFIC.has(d60L) ? 'a karmically heavy portion' : 'a benevolent portion'}); Atmakaraka ${ak} is in "${d60AK}" (${SHASHTIAMSA_MALEFIC.has(d60AK) ? 'karmically heavy' : 'benevolent'}). Note: the D60 lagna changes every ~2 minutes of birth time, so only trust it if your birth time is exact.`,
  });
  return { items: out, atmakaraka: ak };
}

// ---------------- Remedies for weak planets
export function remedies(k, strength, fn) {
  const list = [];
  for (const p of Object.keys(k.planets)) {
    const st = strength[p];
    const nature = fn[p].nature;
    const needs = st.score < 45 || st.combust || st.dignity === 'Debilitated';
    if (!needs) continue;
    const r = REMEDIES[p];
    const gemOk = ['Benefic', 'Yogakaraka'].includes(nature);
    list.push({
      planet: p, score: st.score, nature, reasons: st.notes.filter((n) => /debil|combust|dusthana|afflict|weak|loses|enemy|zero/.test(n)),
      ...r,
      gemAdvice: gemOk
        ? `${r.gem} can be worn because ${p} is a functional ${nature.toLowerCase()} for your ascendant. Alternative: ${r.upratna}. Wear in ${r.metal.toLowerCase()} on the ${r.finger.toLowerCase()}, ${r.wear}, after energising with the mantra. Consult an astrologer before wearing.`
        : `Do NOT wear ${r.gem} for ${p}: it is functionally ${nature.toLowerCase()} for your ascendant and a gemstone would amplify its negative side. Rely on mantra, daan and lifestyle remedies instead.`,
    });
  }
  return list.sort((a, b) => a.score - b.score);
}

// Lucky factors (traditional, Lagna-based)
export function luckyFactors(k, fn) {
  const L = k.lagna.sign;
  const lagnaLord = SIGN_LORD[L];
  const fifth = SIGN_LORD[(L + 4) % 12], ninth = SIGN_LORD[(L + 8) % 12];
  const r = REMEDIES[lagnaLord];
  const yk = Object.keys(fn).find((p) => fn[p].yogakaraka);
  return {
    lagnaLord, fifth, ninth, yogakaraka: yk || null,
    gems: [...new Set([lagnaLord, fifth, ninth])].map((p) => `${REMEDIES[p].gem.split(':')[0]} (${p})`),
    day: r.day, deity: r.deity,
  };
}

export function fullAnalysis(k, now = new Date()) {
  const fn = functionalNature(k);
  const strength = planetStrength(k);
  return {
    fn, strength,
    houseEffects: houseEffects(k, strength, fn),
    houses: houseReport(k, strength),
    doshas: doshas(k, strength, now),
    yogas: yogas(k, strength, fn),
    karmic: karmic(k, strength),
    remedies: remedies(k, strength, fn),
    lucky: luckyFactors(k, fn),
  };
}
