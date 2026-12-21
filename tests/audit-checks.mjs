// Interpretation audit: every judgement the report writes about a planet, house, yoga or dosha
// is checked against the condition it claims, and yogas and doshas are re-derived here from
// the classical definitions, independently of js/analysis.js. Returns a list of problems.
import { SIGN_LORD, EXALT, OWN, MOOLA } from '../js/data.js';
import { mahaMeaning } from '../js/dasha-read.js';

const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const KENDRA = [1, 4, 7, 10], DUS = [6, 8, 12];
const ASP = { Sun: [7], Moon: [7], Mercury: [7], Venus: [7], Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10], Rahu: [5, 7, 9], Ketu: [5, 7, 9] };
const from = (a, b) => ((b - a + 12) % 12) + 1;
const strip = (s) => String(s ?? '').replace(/<[^>]+>/g, '');

function ownOrExalt(p, P) {
  const s = P.sign;
  if (EXALT[p] && EXALT[p][0] === s) return true;
  if (OWN[p] && OWN[p].includes(s)) return true;
  if (SIGN_LORD[s] === p) return true;
  return !!(MOOLA[p] && MOOLA[p][0] === s && P.deg >= MOOLA[p][1] && P.deg < MOOLA[p][2]);
}

// Independent yoga / dosha definitions (BPHS, Phaladeepika, common practice for Mangal and Kaal Sarp).
export function expectedYogas(k) {
  const P = k.planets, lg = k.lagna.sign, lord = (h) => SIGN_LORD[(lg + h - 1) % 12];
  const got = new Set();
  if (KENDRA.includes(from(P.Moon.sign, P.Jupiter.sign))) got.add('Gaja Kesari Yoga');
  if (P.Sun.sign === P.Mercury.sign) got.add('Budhaditya Yoga');
  const mp = { Mars: 'Ruchaka', Mercury: 'Bhadra', Jupiter: 'Hamsa', Venus: 'Malavya', Saturn: 'Shasha' };
  for (const [p, n] of Object.entries(mp)) if (KENDRA.includes(P[p].house) && ownOrExalt(p, P[p])) got.add(`${n} Yoga (Pancha Mahapurusha)`);
  for (const dh of DUS) { const l = lord(dh); if (DUS.includes(P[l].house) && P[l].house !== dh) got.add('Vipareeta Raja Yoga'); }
  const five = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const s2 = five.some((p) => from(P.Moon.sign, P[p].sign) === 2), s12 = five.some((p) => from(P.Moon.sign, P[p].sign) === 12);
  if (s2 && s12) got.add('Durudhara Yoga'); else if (s2) got.add('Sunapha Yoga'); else if (s12) got.add('Anapha Yoga');
  for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
    const a = SEVEN[i], b = SEVEN[j];
    if (SIGN_LORD[P[a].sign] === b && SIGN_LORD[P[b].sign] === a) got.add('Parivartana Yoga');
  }
  return got;
}
export function expectedDoshas(k) {
  const P = k.planets, got = new Set();
  const mh = [1, 2, 4, 7, 8, 12];
  if (mh.includes(P.Mars.house) || mh.includes(from(P.Moon.sign, P.Mars.sign)) || mh.includes(from(P.Venus.sign, P.Mars.sign))) got.add('mangal');
  const side = SEVEN.map((p) => ((P[p].lon - P.Rahu.lon + 360) % 360) < 180);
  if (side.every(Boolean) || side.every((x) => !x)) got.add('kaalsarp');
  if (['Sun', 'Moon'].some((l) => P[l].sign === P.Rahu.sign || P[l].sign === P.Ketu.sign)) got.add('grahan');
  if (P.Jupiter.sign === P.Rahu.sign || P.Jupiter.sign === P.Ketu.sign) got.add('guruchandal');
  if (P.Saturn.sign === P.Rahu.sign) got.add('shrapit');
  if (P.Mars.sign === P.Rahu.sign || P.Mars.sign === P.Ketu.sign) got.add('angarak');
  if (P.Moon.sign === P.Saturn.sign) got.add('vish');
  const five = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  if (!five.some((p) => [1, 2, 12].includes(from(P.Moon.sign, P[p].sign)))) got.add('kemadruma');
  return got;
}

export function auditChart(k, a, d, lang) {
  const bad = [];
  const P = k.planets, hi = lang === 'hi';
  const say = (re, txt) => re.test(txt);
  // 1. Planet cards: the verdict must match the strength label, the nature for the Lagna and the house.
  for (const e of a.houseEffects) {
    const v = e.verdict, lab = e.strength.label, nat = e.nature;
    const sw = { Strong: hi ? /बलवान/ : /strong/, Weak: hi ? /निर्बल/ : /weak/, Moderate: hi ? /मध्यम/ : /average strength/ }[lab];
    if (!say(sw, v)) bad.push(`${e.planet}: verdict does not state its strength (${lab}): ${v}`);
    const nw = { Malefic: hi ? /कष्टकारी/ : /troublemaker/, Benefic: hi ? /शुभ/ : /good for your Lagna/, Yogakaraka: hi ? /सबसे शुभ/ : /best planet/, Neutral: hi ? /सम/ : /neutral/, Mixed: hi ? /मिश्रित/ : /mixed/ }[nat];
    if (!say(nw, v)) bad.push(`${e.planet}: verdict does not state its nature (${nat}): ${v}`);
    if (DUS.includes(e.house) && !say(hi ? /दुःस्थान/ : /difficult house/, v)) bad.push(`${e.planet} in ${e.house}: verdict ignores the dusthana`);
    if (say(hi ? /अच्छी स्थिति/ : /well.placed/, v)) bad.push(`${e.planet}: verdict claims "well placed": ${v}`);
    if (lab !== 'Strong' && say(hi ? /बलवान हैं/ : /\bis strong\b|and strong/, v)) bad.push(`${e.planet}: called strong but is ${lab}`);
    if (['Malefic', 'Mixed'].includes(nat) && say(hi ? /शुभ फल पूरे/ : /delivers its good results fully/, v)) bad.push(`${e.planet}: troublemaker promised full good results`);
    if (e.leaning === 'good' && ['Malefic', 'Mixed'].includes(nat) && !/Vipareeta|विपरीत/.test(v)) bad.push(`${e.planet}: green card for a troublemaker without Vipareeta`);
  }
  // 2. Life-area factors: placement and strength claims must be true.
  for (const ar of d.areas) {
    for (const x of [...ar.plus, ...ar.minus]) {
      const t = strip(x.t || x);
      const m = t.match(hi ? /(\S+) भाव के स्वामी (\S+) (\S+) भाव में अच्छी स्थिति/ : /lord (\w+) is well placed in the (\d+)/);
      if (m && !hi && DUS.includes(+m[2])) bad.push(`${ar.id}: "well placed" in a dusthana: ${t}`);
      if (x.kind === 'lord' && x.planet) {
        const lab = a.strength[x.planet].label;
        if (say(hi ? /बलवान हैं/ : /is strong/, t) && lab !== 'Strong') bad.push(`${ar.id}: ${t} but label is ${lab}`);
        if (say(hi ? /निर्बल हैं/ : /is weak/, t) && lab !== 'Weak') bad.push(`${ar.id}: ${t} but label is ${lab}`);
        if (!hi && /well placed in the (\d+)/.test(t) && DUS.includes(P[x.planet].house)) bad.push(`${ar.id}: ${t} but sits in ${P[x.planet].house}`);
      }
    }
    for (const x of ar.minus) {
      // A natural malefic sitting in the 3rd, 6th or 11th is good (upachaya) and must not be counted against.
      if (x.kind === 'occ' && ['Saturn', 'Mars', 'Rahu', 'Ketu', 'Sun'].includes(x.planet) && [3, 6, 11].includes(P[x.planet].house)) bad.push(`${ar.id}: malefic in upachaya counted as bad: ${strip(x.t)}`);
    }
  }
  // 3. Remedies: never strengthen a troublemaker; gemstones only for planets good for the Lagna.
  for (const r of a.remedies) {
    if (r.action === 'strengthen' && ['Malefic', 'Mixed'].includes(r.nature)) bad.push(`remedy: strengthen ${r.planet} (${r.nature})`);
  }
  for (const s of a.gems.stones) if (['recommended', 'optional'].includes(s.verdict) && ['Malefic', 'Mixed'].includes(a.fn[s.planet].nature)) bad.push(`gem for troublemaker ${s.planet}`);
  // 4. Dasha: a period is only marked supportive if its planet is good for the Lagna.
  for (const p of Object.keys(P)) {
    const m = mahaMeaning(k, a, p);
    if (m.tone === 'good' && !['Benefic', 'Yogakaraka'].includes(a.fn[p].nature)) bad.push(`dasha ${p}: good tone for ${a.fn[p].nature}`);
    if (m.tone === 'bad' && ['Benefic', 'Yogakaraka'].includes(a.fn[p].nature)) bad.push(`dasha ${p}: bad tone for ${a.fn[p].nature}`);
  }
  // 5. Yogas and doshas against the independent definitions.
  const ky = new Set(a.yogas.map((y) => y.key));
  for (const y of expectedYogas(k)) if (!ky.has(y)) bad.push(`missing yoga ${y}`);
  for (const y of ky) if (expectedYogas(k).has(y) === false && /Gaja|Budhaditya|Pancha|Vipareeta|Sunapha|Anapha|Durudhara|Parivartana/.test(y)) bad.push(`extra yoga ${y}`);
  const kd = new Set(a.doshas.filter((x) => x.present).map((x) => x.key));
  const ed = expectedDoshas(k);
  for (const x of ['mangal', 'kaalsarp', 'grahan', 'guruchandal', 'shrapit', 'angarak', 'vish', 'kemadruma']) if (kd.has(x) !== ed.has(x)) bad.push(`dosha ${x}: app ${kd.has(x)}, rule ${ed.has(x)}`);
  // 6. No broken values anywhere in the report.
  const all = JSON.stringify({ e: a.houseEffects, y: a.yogas, d: a.doshas, r: a.remedies, ar: d.areas, k: d.king, i: d.insights });
  if (/undefined|NaN|\[object Object\]/.test(all)) bad.push(`broken value: ${all.match(/.{60}(undefined|NaN|\[object Object\]).{20}/)?.[0]}`);
  // 7. Hindi verdicts and factors contain no untranslated English words.
  if (hi) {
    const txt = [...a.houseEffects.map((e) => e.verdict), ...d.areas.flatMap((ar) => [...ar.plus, ...ar.minus].map((x) => strip(x.t || x)))].join(' ');
    const w = txt.match(/\b(?!(?:D\d+|AK)\b)[A-Za-z]{4,}\b/g);
    if (w) bad.push(`English in Hindi: ${[...new Set(w)].slice(0, 8).join(', ')}`);
  }
  return bad;
}
