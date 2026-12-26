// Interpretation layer: dignity, strength, doshas, yogas, karma, remedies.
// All user-facing text goes through L(english, hindi); internal labels
// (dignity, strength label, nature, severity) stay in English and are
// translated for display with tv().
import { norm, angDiff, siderealAt } from './astro.js';
import { signOf } from './kundli.js';
import { saturnPhases } from './gochar.js';
import { shadbala, SB_REQUIRED } from './shadbala.js';
import { gemPlan, gemLine } from './gems.js';
import {
  SIGNS, SIGN_LORD, EXALT, OWN, MOOLA, FRIENDS, COMBUST_ORB, COMBUST_ORB_RETRO, ASPECTS, DIG_BALA,
  NATURAL_BENEFICS, NATURAL_MALEFICS, PLANET_IN_HOUSE, HOUSE_TOPICS, NODE_AXIS, KETU_SIGN_PAST,
  ATMAKARAKA_TEXT, SHASHTIAMSA_MALEFIC, REMEDIES, KAAL_SARP_NAMES, GANDMOOL, PLANET_KARAKA,
} from './data.js';
import { PLANET_IN_HOUSE_HI, HOUSE_TOPICS_HI, NODE_AXIS_HI, KETU_SIGN_PAST_HI, ATMAKARAKA_TEXT_HI, REMEDIES_HI, PLANET_KARAKA_HI, KAAL_SARP_NAMES_HI } from './data-hi.js';
import { L, isHi, pn, sn, nk, ord, house, list, tv } from './i18n.js';
import { houseShort } from './explain.js';

const SEVEN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const KENDRA = [1, 4, 7, 10];
const TRIKONA = [1, 5, 9];
const DUSTHANA = [6, 8, 12];
const houseFrom = (fromSign, sign) => ((sign - fromSign + 12) % 12) + 1;
const plist = (arr) => list(arr.map(pn));

// Localised data helpers
export const topics = (h) => L(HOUSE_TOPICS[h - 1], HOUSE_TOPICS_HI[h - 1]);
export const karaka = (p) => L(PLANET_KARAKA[p], PLANET_KARAKA_HI[p]);
export const remedyOf = (p) => (isHi() ? { ...REMEDIES[p], ...REMEDIES_HI[p] } : REMEDIES[p]);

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
  const lg = k.lagna.sign;
  const owned = {};
  for (const p of SEVEN) owned[p] = [];
  for (let h = 1; h <= 12; h++) owned[SIGN_LORD[(lg + h - 1) % 12]].push(h);
  const res = {};
  for (const p of SEVEN) {
    const hs = owned[p];
    let score = 0;
    const isLagnaLord = hs.includes(1);
    for (const h of hs) {
      if (TRIKONA.includes(h)) score += 2;
      // Kendradhipati: a kendra lord loses its natural nature (benefics turn mildly bad, malefics and the luminaries turn neutral).
      else if (KENDRA.includes(h)) score += NATURAL_MALEFICS.includes(p) || ['Sun', 'Moon'].includes(p) ? 0 : -0.5;
      else if ([3, 6, 11].includes(h)) score -= 2;
      else if (h === 8 && !isLagnaLord && !['Sun', 'Moon'].includes(p)) score -= 2;
    }
    const yogakaraka = !isLagnaLord && hs.some((h) => KENDRA.includes(h)) && hs.some((h) => TRIKONA.includes(h));
    let nature = score > 0 ? 'Benefic' : score < 0 ? 'Malefic' : 'Neutral';
    // A 5th or 9th lord stays good even when it also owns the 6th or 8th, if it is a natural benefic
    // (Jupiter for Leo and Cancer); a natural malefic in that position is only neutral (Saturn for Gemini, Virgo).
    if (hs.some((h) => h === 5 || h === 9)) nature = NATURAL_MALEFICS.includes(p) && hs.some((h) => h === 6 || h === 8) ? 'Neutral' : 'Benefic';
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
// notes: every factor (localised); neg: the factors that weaken the planet.
export function planetStrength(k, sb = null) {
  const out = {};
  const sun = k.planets.Sun;
  const moonSign = k.planets.Moon.sign;
  for (const p of Object.keys(k.planets)) {
    const P = k.planets[p];
    const notes = [], neg = [];
    const plus = (t) => notes.push(t);
    const minus = (t) => { notes.push(t); neg.push(t); };
    let s = 50;
    const dig = dignity(p, P.sign, P.deg);
    if (p !== 'Rahu' && p !== 'Ketu' || ['Exalted', 'Debilitated'].includes(dig)) {
      s += DIGNITY_SCORE[dig] ?? 0;
      const t = L(`${dig} in ${SIGNS[P.sign]}`, `${sn(P.sign)} में ${tv(dig)}`);
      (DIGNITY_SCORE[dig] < 0 ? minus : plus)(t);
    }
    // Neecha bhanga (cancellation of debility)
    let neechaBhanga = false;
    if (dig === 'Debilitated' && p !== 'Rahu' && p !== 'Ketu') {
      const debLord = SIGN_LORD[P.sign];
      const exLord = SIGN_LORD[EXALT[p][0]];
      const inKendra = (q) => KENDRA.includes(k.planets[q].house) || KENDRA.includes(houseFrom(moonSign, k.planets[q].sign));
      // BPHS / Phaladeepika: the lord of the debilitation sign, the lord of the exaltation sign, or the
      // planet that is exalted in this sign, in a kendra from the Lagna or the Moon; the debilitation
      // lord aspecting the planet; or the planet exalted in the navamsa.
      const exaltedHere = SEVEN.filter((q) => q !== p && EXALT[q][0] === P.sign);
      if (inKendra(debLord) || inKendra(exLord) || exaltedHere.some(inKendra) || (debLord !== p && aspectedSigns(debLord, k.planets[debLord].sign).includes(P.sign)) || P.vargas.D9 === EXALT[p][0]) {
        neechaBhanga = true; s += 15; plus(L('Neecha Bhanga: debility cancelled', 'नीच भंग: नीचता रद्द'));
      }
    }
    // House placement
    const h = P.house;
    if (KENDRA.includes(h) || TRIKONA.includes(h)) { s += 8; plus(L(`in ${ord(h)} house (kendra/trikona)`, `${house(h)} में (केंद्र/त्रिकोण)`)); }
    if (DUSTHANA.includes(h)) {
      if (NATURAL_MALEFICS.includes(p) && h === 6) { s += 5; plus(L('malefic in 6th: good for fighting obstacles', 'छठे भाव में पाप ग्रह: बाधाओं से लड़ने में अच्छा')); }
      else { s -= 8; minus(L(`in ${ord(h)} house (dusthana)`, `${house(h)} में (दुःस्थान)`)); }
    }
    if ([3, 11].includes(h) && NATURAL_MALEFICS.includes(p)) { s += 6; plus(L('malefic in upachaya house', 'उपचय भाव में पाप ग्रह')); }
    // Directional and motional strength are measured exactly inside Shadbala; the house-based
    // shortcut is used only when Shadbala is not available.
    if (!sb) {
      if (DIG_BALA[p] === h) { s += 8; plus(L('directional strength (dig bala)', 'दिशा बल (दिग्बल)')); }
      if ((DIG_BALA[p] + 6 - 1) % 12 + 1 === h) { s -= 5; minus(L('no directional strength (dig bala zero point)', 'दिग्बल शून्य')); }
    }
    // Combustion
    let combust = false;
    if (COMBUST_ORB[p]) {
      const orb = (P.retro && COMBUST_ORB_RETRO[p]) || COMBUST_ORB[p];
      const dist = Math.abs(angDiff(sun.lon, P.lon));
      if (dist < orb) {
        combust = true; const deep = dist < orb / 2; s -= deep ? 12 : 6;
        minus(L(`${deep ? 'deeply ' : ''}combust (${dist.toFixed(1)}° from Sun)`, `${deep ? 'गहरा ' : ''}अस्त (सूर्य से ${dist.toFixed(1)}°)`));
      }
    }
    if (!sb && P.retro && !['Rahu', 'Ketu', 'Sun', 'Moon'].includes(p)) { s += 5; plus(L('retrograde (cheshta bala)', 'वक्री (चेष्टा बल)')); }
    // Shadbala: the classical six-fold strength against the minimum the planet needs.
    if (sb && sb[p]) {
      const r = sb[p].ratio, got = sb[p].rupas.toFixed(1), need = SB_REQUIRED[p];
      s += Math.max(-15, Math.min(15, (r - 1) * 40));
      const t = L(`Shadbala ${got} of ${need} rupas needed (${Math.round(r * 100)}%)`, `षड्बल ${got}, आवश्यक ${need} रूप (${Math.round(r * 100)}%)`);
      (r < 1 ? minus : plus)(t);
    }
    // Navamsa
    const d9 = P.vargas.D9;
    if (d9 === P.sign) { s += 10; plus(L('vargottama (same sign in D1 and D9)', 'वर्गोत्तम (D1 और D9 में एक ही राशि)')); }
    const d9dig = dignity(p, d9, 15);
    if (['Exalted', 'Own sign'].includes(d9dig)) { s += 6; plus(L(`${d9dig.toLowerCase()} in navamsa`, `नवांश में ${tv(d9dig)}`)); }
    if (d9dig === 'Debilitated') { s -= 8; minus(L('debilitated in navamsa', 'नवांश में नीच')); }
    // Paksha bala for Moon
    if (p === 'Moon') {
      const e = Math.abs(angDiff(sun.lon, P.lon));
      if (e < 72) { s -= 12; minus(L('weak Moon (close to Sun, little light)', 'क्षीण चंद्र (सूर्य के पास, कम प्रकाश)')); }
      else if (e > 144) { s += 6; plus(L('bright Moon (near full)', 'उज्ज्वल चंद्र (पूर्णिमा के पास)')); }
    }
    // Conjunctions / aspects
    const together = Object.keys(k.planets).filter((q) => q !== p && k.planets[q].sign === P.sign);
    const aspecting = aspectsOn(k, P.sign).filter((q) => q !== p && !together.includes(q));
    if (together.includes('Jupiter') || aspecting.includes('Jupiter')) { s += 6; plus(L('protected by Jupiter', 'गुरु की रक्षा')); }
    for (const m of ['Saturn', 'Rahu', 'Ketu', 'Mars']) {
      if (m !== p && together.includes(m)) { s -= 4; minus(L(`afflicted by conjunction with ${m}`, `${pn(m)} की युति से पीड़ित`)); }
    }
    // Graha yuddha (planetary war) among Mars..Saturn within 1°
    if (['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(p)) {
      for (const q of ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) {
        if (q !== p && Math.abs(angDiff(P.lon, k.planets[q].lon)) < 1) {
          // Winner as in Shadbala (BPHS 27.29-31): the planet with the greater total strength.
          // Without Shadbala, fall back to the old rule (higher longitude loses).
          const loses = sb && sb[p] && sb[q] ? sb[p].rupas < sb[q].rupas : P.lon > k.planets[q].lon;
          if (loses) { s -= 10; minus(L(`loses planetary war with ${q}`, `${pn(q)} से ग्रह-युद्ध में हार`)); }
          else plus(L(`wins planetary war with ${q}`, `${pn(q)} से ग्रह-युद्ध में जीत`));
        }
      }
    }
    // Soft-limit into 0-100 so extreme combinations stay distinguishable.
    s = Math.round(100 / (1 + Math.exp(-(s - 50) / 24)));
    out[p] = { score: s, label: s >= 65 ? 'Strong' : s >= 45 ? 'Moderate' : 'Weak', dignity: dig, combust, neechaBhanga, notes, neg };
  }
  return out;
}

export { ord };

// ---------------- Planet in house reading
// The closing verdict of a planet card. Classical reading weighs two separate things:
// STRENGTH (bala: how much power the planet has to give results) and NATURE for this Lagna
// (which houses it rules: good for you, neutral or a troublemaker). Strength is not goodness:
// a strong troublemaker gives the results of its houses powerfully, the good and the hard,
// and a weak good planet wants to help but cannot deliver fully. Lords of the 6th, 8th or 12th
// placed in another of these houses form Vipareeta Raja Yoga (Harsha, Sarala, Vimala).
function planetVerdict(p, h, st, f) {
  const strong = st.label === 'Strong', weak = st.label === 'Weak';
  const dus = DUSTHANA.includes(h);
  const owns = f.owns || [];
  const vip = owns.filter((x) => DUSTHANA.includes(x) && x !== h && dus);
  const vipName = vip.length ? L(`Vipareeta Raja Yoga (${{ 6: 'Harsha', 8: 'Sarala', 12: 'Vimala' }[vip[0]]})`, `विपरीत राजयोग (${{ 6: 'हर्ष', 8: 'सरल', 12: 'विमल' }[vip[0]]})`) : '';
  const housesTxt = owns.length ? L(`the ${list(owns.map(ord))} house${owns.length > 1 ? 's' : ''}`, `${list(owns.map(ord))} भाव`) : L('the matters it brings', 'इनके लाए विषयों');
  const rel = owns.length ? L(`it rules ${housesTxt}`, `${housesTxt} के स्वामी`) : L(`it owns no house and acts like its sign lord ${f.dispositor}`, `किसी भाव के स्वामी नहीं, अपनी राशि के स्वामी ${pn(f.dispositor)} जैसा फल देते हैं`);
  const place = dus ? L(` It sits in the ${ord(h)}, a difficult house (dusthana), so its results come through that house's matters and after some effort.`, ` यह ${house(h)} में है, जो दुःस्थान है, इसलिए इसके फल उस भाव के विषयों से और कुछ प्रयास के बाद मिलते हैं।`) : '';
  const vipTxt = vip.length ? L(` It also forms ${vipName}: the lord of a difficult house sitting in another difficult house cancels those difficulties, so classically it gives a rise after hardship.`, ` यह ${vipName} भी बनाता है: एक दुःस्थान का स्वामी दूसरे दुःस्थान में बैठकर उन कठिनाइयों को काटता है, इसलिए शास्त्र के अनुसार कठिनाई के बाद उन्नति देता है।`) : '';
  const nat = f.nature;
  let leaning, v;
  if (nat === 'Yogakaraka' || nat === 'Benefic') {
    const who = nat === 'Yogakaraka' ? L('the best planet for your Lagna', 'आपके लग्न के लिए सबसे शुभ ग्रह') : L('good for your Lagna', 'आपके लग्न के लिए शुभ');
    if (strong) { leaning = 'good'; v = L(`${p} is ${who} (${rel}) and strong: it delivers its good results fully, and its dasha is one of your best periods.`, `${pn(p)} ${who} हैं (${rel}) और बलवान हैं: ये अपने शुभ फल पूरे देते हैं, और इनकी दशा आपके सबसे अच्छे समयों में है।`); }
    else if (weak) { leaning = 'bad'; v = L(`${p} is ${who} (${rel}) but weak: it wants to help but cannot deliver fully, so the challenging side shows more. Strengthening it helps (see remedies).`, `${pn(p)} ${who} हैं (${rel}) पर निर्बल हैं: ये मदद करना चाहते हैं पर पूरा फल नहीं दे पाते, इसलिए चुनौतीपूर्ण पक्ष अधिक दिखता है। इन्हें मज़बूत करना लाभ देता है (उपाय देखें)।`); }
    else { leaning = 'mixed'; v = L(`${p} is ${who} (${rel}) with average strength: good results come, but partly; strengthening it helps.`, `${pn(p)} ${who} हैं (${rel}) और बल मध्यम है: शुभ फल मिलते हैं, पर आंशिक रूप से; इन्हें मज़बूत करना लाभ देता है।`); }
  } else if (nat === 'Malefic' || nat === 'Mixed') {
    const who = nat === 'Malefic' ? L('a troublemaker for your Lagna', 'आपके लग्न के लिए कष्टकारी') : L('mixed for your Lagna', 'आपके लग्न के लिए मिश्रित');
    if (strong) { leaning = vip.length ? 'good' : 'mixed'; v = L(`${p} is strong but ${who} (${rel}). Strength means power, not goodness: it gives its results powerfully, both sides. The good side above (its natural qualities in this house) shows clearly, and so does the difficult side of ${owns.length ? L(`ruling ${housesTxt}`, '') : 'what it brings'}, especially in its dasha. Calm it with mantra and daan; do not strengthen it with a gemstone.`, `${pn(p)} बलवान हैं पर ${who} (${rel})। बल का अर्थ शक्ति है, शुभता नहीं: ये अपने फल प्रबलता से देते हैं, दोनों पक्ष। ऊपर लिखा शुभ पक्ष (इस भाव में इनके स्वाभाविक गुण) साफ़ दिखता है, और ${owns.length ? `${housesTxt} के स्वामी होने का` : 'इनके लाए विषयों का'} कठिन पक्ष भी, विशेषकर इनकी दशा में। मंत्र और दान से शांत रखें; रत्न से मज़बूत न करें।`); }
    else if (weak) { leaning = vip.length ? 'mixed' : 'bad'; v = L(`${p} is ${who} (${rel}) and weak: it has little power to give good results, and the matters of ${housesTxt} need care. A weak troublemaker also has less power to harm, so keep it calm with mantra and daan, not gemstones.`, `${pn(p)} ${who} हैं (${rel}) और निर्बल हैं: शुभ फल देने की शक्ति कम है, और ${housesTxt} के विषयों पर ध्यान चाहिए। निर्बल कष्टकारी ग्रह की हानि करने की शक्ति भी कम होती है, इसलिए मंत्र और दान से शांत रखें, रत्न नहीं।`); }
    else { leaning = vip.length ? 'good' : 'mixed'; v = L(`${p} is ${who} (${rel}) with average strength: mixed results, with the hard side more visible in its dasha. Calm it with mantra and daan.`, `${pn(p)} ${who} हैं (${rel}) और बल मध्यम है: मिला-जुला फल, कठिन पक्ष इनकी दशा में अधिक दिखता है। मंत्र और दान से शांत रखें।`); }
  } else {
    if (strong) { leaning = 'good'; v = L(`${p} is neutral for your Lagna (${rel}) and strong, so the good side above shows more.`, `${pn(p)} आपके लग्न के लिए सम हैं (${rel}) और बलवान हैं, इसलिए ऊपर का शुभ पक्ष अधिक दिखता है।`); }
    else if (weak) { leaning = 'bad'; v = L(`${p} is neutral for your Lagna (${rel}) and weak, so the challenging side above shows more.`, `${pn(p)} आपके लग्न के लिए सम हैं (${rel}) और निर्बल हैं, इसलिए ऊपर का चुनौतीपूर्ण पक्ष अधिक दिखता है।`); }
    else { leaning = 'mixed'; v = L(`${p} is neutral for your Lagna (${rel}) with average strength: both sides show at different times, especially in its dasha.`, `${pn(p)} आपके लग्न के लिए सम हैं (${rel}) और बल मध्यम है: दोनों पक्ष अलग-अलग समय पर, विशेषकर इनकी दशा में दिखते हैं।`); }
  }
  return { leaning, verdict: v + place + vipTxt };
}

export function houseEffects(k, strength, fn) {
  return Object.keys(k.planets).map((p) => {
    const P = k.planets[p];
    const [good, bad] = L(PLANET_IN_HOUSE, PLANET_IN_HOUSE_HI)[p][P.house - 1];
    const st = strength[p];
    const { leaning, verdict } = planetVerdict(p, P.house, st, fn[p]);
    const owns = fn[p].owns && fn[p].owns.length
      ? L(`Lord of house ${fn[p].owns.join(' & ')}`, `${list(fn[p].owns.map(ord))} भाव का स्वामी`)
      : L(`Acts like its sign lord ${fn[p].dispositor}`, `अपनी राशि के स्वामी ${pn(fn[p].dispositor)} जैसा फल देता है`);
    return { planet: p, house: P.house, sign: P.sign, good, bad, leaning, verdict, owns, nature: fn[p].nature, strength: st };
  });
}

// ---------------- House by house
export function houseReport(k, strength) {
  return k.houses.map((h) => {
    const lord = h.lord;
    const LP = k.planets[lord];
    const aspects = aspectsOn(k, h.sign).filter((p) => !h.occupants.includes(p));
    const benefics = [...h.occupants, ...aspects].filter((p) => NATURAL_BENEFICS.includes(p));
    const malefics = [...h.occupants, ...aspects].filter((p) => NATURAL_MALEFICS.includes(p));
    // Start neutral, then weigh the lord, occupants and aspects.
    let score = 50 + 0.55 * (strength[lord].score - 50);
    for (const p of h.occupants) score += 0.15 * (strength[p].score - 50);
    // A malefic in its own sign protects its house rather than harming it.
    const ownMalefic = (p) => SIGN_LORD[h.sign] === p;
    score += benefics.length * 6 - malefics.filter((p) => !ownMalefic(p)).length * 4;
    if (DUSTHANA.includes(LP.house) && ![6, 8, 12].includes(h.num)) score -= 7;
    if (KENDRA.includes(LP.house) || TRIKONA.includes(LP.house)) score += 5;
    score = Math.max(5, Math.min(95, Math.round(score)));
    return {
      ...h, topics: topics(h.num), lordHouse: LP.house, lordStrength: strength[lord].label,
      aspects, score, verdict: score >= 62 ? 'Well supported' : score >= 45 ? 'Mixed' : 'Needs care',
    };
  });
}

// ---------------- Doshas
// Doshas formed by two planets in one sign depend on how close the two are: within 5 degrees the
// effect is full, up to 15 degrees it is medium, and beyond that it is only mild.
export const orbOf = (k, p, q) => Math.abs(angDiff(k.planets[p].lon, k.planets[q].lon));
const orbSeverity = (orb) => (orb <= 5 ? 'High' : orb <= 15 ? 'Medium' : 'Low');
const orbText = (orb) => {
  const n = Math.max(1, Math.round(orb));
  const en = `The two are about ${n}° apart, `, hi = `दोनों के बीच लगभग ${n}° की दूरी है, `;
  return ' ' + (orb <= 5 ? L(en + 'which is very close, so the effect is full.', hi + 'जो बहुत कम है, इसलिए असर पूरा है।')
    : orb <= 15 ? L(en + 'so the effect is medium.', hi + 'इसलिए असर मध्यम है।')
    : L(en + 'which is wide, so the effect is only mild.', hi + 'जो काफ़ी अधिक है, इसलिए असर केवल हल्का है।'));
};
// Each dosha carries a stable English `key` (used for explanations) and a localised `name`.
export function doshas(k, strength, now = new Date()) {
  const out = [];
  const P = k.planets;
  const lg = k.lagna.sign;

  // Mangal dosha from Lagna, Moon and Venus
  const mangalHouses = [1, 2, 4, 7, 8, 12];
  const fromL = P.Mars.house, fromM = houseFrom(P.Moon.sign, P.Mars.sign), fromV = houseFrom(P.Venus.sign, P.Mars.sign);
  const refs = [];
  if (mangalHouses.includes(fromL)) refs.push(L(`Lagna (house ${fromL})`, `लग्न (${house(fromL)})`));
  if (mangalHouses.includes(fromM)) refs.push(L(`Moon (house ${fromM})`, `चंद्र (${house(fromM)})`));
  if (mangalHouses.includes(fromV)) refs.push(L(`Venus (house ${fromV})`, `शुक्र (${house(fromV)})`));
  const mname = L('Mangal Dosha (Manglik)', 'मंगल दोष (मांगलिक)');
  if (refs.length) {
    const cancel = [];
    const ms = SIGNS[P.Mars.sign];
    if (['Exalted', 'Own sign', 'Moolatrikona'].includes(strength.Mars.dignity)) cancel.push(L('Mars is in its own or exaltation sign', 'मंगल स्वराशि या उच्च राशि में है'));
    if (['Leo', 'Aquarius'].includes(ms)) cancel.push(L('Mars in Leo or Aquarius', 'मंगल सिंह या कुंभ में'));
    if (P.Mars.sign === P.Jupiter.sign || aspectsOn(k, P.Mars.sign).includes('Jupiter')) cancel.push(L('Jupiter conjoins or aspects Mars', 'गुरु मंगल के साथ है या उसे देखते हैं'));
    if (fromL === 2 && ['Gemini', 'Virgo'].includes(ms)) cancel.push(L('Mars in 2nd in a Mercury sign', 'दूसरे भाव में बुध की राशि में मंगल'));
    if (fromL === 12 && ['Taurus', 'Libra'].includes(ms)) cancel.push(L('Mars in 12th in a Venus sign', 'बारहवें भाव में शुक्र की राशि में मंगल'));
    if (fromL === 4 && ['Aries', 'Scorpio'].includes(ms)) cancel.push(L('Mars in 4th in own sign', 'चौथे भाव में स्वराशि का मंगल'));
    if (fromL === 7 && ['Cancer', 'Capricorn'].includes(ms)) cancel.push(L('Mars in 7th in Cancer/Capricorn', 'सातवें भाव में कर्क/मकर का मंगल'));
    if (fromL === 8 && ['Sagittarius', 'Pisces'].includes(ms)) cancel.push(L('Mars in 8th in a Jupiter sign', 'आठवें भाव में गुरु की राशि में मंगल'));
    const fromLagna = mangalHouses.includes(fromL);
    const severity = cancel.length ? 'Low (cancelled)' : fromLagna && refs.length >= 2 ? 'High' : fromLagna ? 'Medium' : 'Mild';
    out.push({
      key: 'mangal', name: mname, present: true, severity,
      detail: L(`Mars is placed in a sensitive house counted from ${refs.join(', ')}. It can bring heat, arguments or delays in marriage and partnerships.`,
        `मंगल ${refs.join(', ')} से गिनने पर संवेदनशील भाव में है। इससे विवाह और साझेदारी में गर्मी, बहस या देरी आ सकती है।`) +
        (cancel.length ? L(` Cancellation factors: ${cancel.join('; ')}.`, ` दोष-भंग के कारण: ${cancel.join('; ')}।`) : '') +
        L(' Traditionally it is also neutralised when the partner has a similar Mars placement, and it eases after age 28.', ' परंपरा के अनुसार जीवनसाथी की कुंडली में भी ऐसा ही मंगल हो तो दोष संतुलित हो जाता है, और 28 वर्ष की आयु के बाद इसका असर कम होता है।'),
      remedies: L(['Recite Hanuman Chalisa daily and visit a Hanuman temple on Tuesdays', 'Mangal beej mantra 10,000 times over 40 days: Om Kraam Kreem Kraum Sah Bhaumaya Namah', 'Kumbh vivah or Mangal shanti puja before marriage if severity is high', 'Donate red masoor dal and jaggery on Tuesdays'],
        ['प्रतिदिन हनुमान चालीसा पढ़ें और मंगलवार को हनुमान मंदिर जाएँ', '40 दिनों में 10,000 बार मंगल बीज मंत्र: ॐ क्रां क्रीं क्रौं सः भौमाय नमः', 'दोष प्रबल हो तो विवाह से पहले कुंभ विवाह या मंगल शांति पूजा', 'मंगलवार को लाल मसूर दाल और गुड़ का दान']),
    });
  } else {
    out.push({ key: 'mangal', name: mname, present: false, detail: L('Mars is not in 1, 2, 4, 7, 8 or 12 from Lagna, Moon or Venus.', 'मंगल लग्न, चंद्र या शुक्र से 1, 2, 4, 7, 8 या बारहवें भाव में नहीं है।') });
  }

  // Kaal Sarp: all 7 planets on one side of the Rahu-Ketu axis
  const rahu = P.Rahu.lon;
  const side = SEVEN.map((p) => norm(P[p].lon - rahu) < 180);
  const allOne = side.every((x) => x) || side.every((x) => !x);
  if (allOne) {
    const full = SEVEN.every((p) => P[p].sign !== P.Rahu.sign && P[p].sign !== P.Ketu.sign);
    const type = L(KAAL_SARP_NAMES, KAAL_SARP_NAMES_HI)[P.Rahu.house - 1];
    out.push({
      key: 'kaalsarp', name: L(`Kaal Sarp Dosha (${type})`, `काल सर्प दोष (${type})`), present: true, severity: full ? 'Full' : 'Partial',
      detail: L(`All seven planets are hemmed between Rahu (house ${P.Rahu.house}) and Ketu (house ${P.Ketu.house}). Life tends to move in sudden swings, with efforts sometimes blocked until the nodes are pacified; results improve markedly after the mid-30s. ${type} Kaal Sarp especially affects the matters of houses ${P.Rahu.house} and ${P.Ketu.house}.`,
        `सातों ग्रह राहु (${house(P.Rahu.house)}) और केतु (${house(P.Ketu.house)}) के बीच घिरे हैं। जीवन में अचानक उतार-चढ़ाव आते हैं और कभी-कभी प्रयास अटक जाते हैं; 35 वर्ष के बाद परिणाम काफ़ी सुधरते हैं। ${type} काल सर्प विशेष रूप से ${house(P.Rahu.house)} और ${house(P.Ketu.house)} के विषयों को प्रभावित करता है।`),
      remedies: L(['Kaal Sarp shanti puja at Trimbakeshwar (Nashik) or Ujjain, especially on Nag Panchami', 'Maha Mrityunjaya mantra daily (108 times)', 'Rahu and Ketu beej mantras', 'Offer milk on a Shivling on Mondays; worship of Nag Devta'],
        ['त्र्यंबकेश्वर (नासिक) या उज्जैन में काल सर्प शांति पूजा, विशेषकर नाग पंचमी पर', 'प्रतिदिन महामृत्युंजय मंत्र (108 बार)', 'राहु और केतु के बीज मंत्र', 'सोमवार को शिवलिंग पर दूध चढ़ाएँ; नाग देवता की पूजा']),
    });
  } else {
    out.push({ key: 'kaalsarp', name: L('Kaal Sarp Dosha', 'काल सर्प दोष'), present: false, detail: L('Planets fall on both sides of the Rahu-Ketu axis.', 'ग्रह राहु-केतु अक्ष के दोनों ओर हैं।') });
  }

  // Pitra dosha
  const pitra = [];
  const afflictors = ['Rahu', 'Ketu', 'Saturn'];
  const conjSun = afflictors.filter((x) => P[x].sign === P.Sun.sign);
  if (conjSun.length) pitra.push(L(`Sun (karaka for father and ancestors) is conjunct ${conjSun.join(' & ')}`, `सूर्य (पिता और पूर्वजों का कारक) ${plist(conjSun)} के साथ है`));
  const ninth = (lg + 8) % 12;
  const in9 = afflictors.filter((x) => P[x].sign === ninth);
  if (in9.length) pitra.push(L(`${in9.join(' & ')} in the 9th house of ancestors`, `पूर्वजों के नौवें भाव में ${plist(in9)}`));
  const lord9 = SIGN_LORD[ninth];
  if (DUSTHANA.includes(P[lord9].house) && afflictors.some((x) => P[x].sign === P[lord9].sign)) pitra.push(L(`9th lord ${lord9} is in house ${P[lord9].house} with a malefic`, `नवमेश ${pn(lord9)} ${house(P[lord9].house)} में पाप ग्रह के साथ है`));
  if (afflictors.filter((x) => aspectsOn(k, P.Sun.sign).includes(x)).length >= 2) pitra.push(L('Sun is aspected by two of Saturn/Rahu/Ketu', 'सूर्य पर शनि/राहु/केतु में से दो की दृष्टि है'));
  if (P.Sun.house === 9 && (P.Saturn.sign === ninth || aspectsOn(k, ninth).includes('Saturn'))) pitra.push(L('Sun in 9th influenced by Saturn', 'नौवें भाव में सूर्य पर शनि का प्रभाव'));
  // The 9th lord sitting in its own 9th house protects it, so the dosha is one step milder.
  const ninthGuard = P[lord9].sign === ninth;
  out.push(pitra.length ? {
    key: 'pitra', name: L('Pitra Dosha', 'पितृ दोष'), present: true, severity: ninthGuard ? (pitra.length >= 2 ? 'Medium' : 'Low') : pitra.length >= 2 ? 'High' : 'Medium',
    detail: L(`Indicates unresolved ancestral karma (Pitru rina): ${pitra.join('; ')}. It can show as obstacles in progeny, family harmony, career growth or blessings that come late despite effort.`,
      `पूर्वजों के अधूरे कर्म (पितृ ऋण) का संकेत: ${pitra.join('; ')}। यह संतान, पारिवारिक सौहार्द, करियर की उन्नति में बाधा या मेहनत के बावजूद देर से मिलने वाले फल के रूप में दिख सकता है।`) + (ninthGuard ? L(` But the 9th lord ${lord9} sits in its own 9th house and protects it, so the effect is milder.`, ` पर नवमेश ${pn(lord9)} अपने ही नौवें भाव में बैठकर उसकी रक्षा करते हैं, इसलिए असर हल्का है।`) : ''),
    remedies: L(['Perform Shraddh and Tarpan for ancestors every year during Pitru Paksha', 'Narayan Bali / Tripindi Shraddh at Gaya, Trimbakeshwar or Haridwar', 'Feed crows, cows and dogs, and offer food to Brahmins on Amavasya', 'Offer water to a Peepal tree on Saturdays and light a lamp', 'Recite Pitra Gayatri or Pitru Stotra; respect and serve elders of the family'],
      ['हर वर्ष पितृ पक्ष में पूर्वजों का श्राद्ध और तर्पण करें', 'गया, त्र्यंबकेश्वर या हरिद्वार में नारायण बलि / त्रिपिंडी श्राद्ध', 'अमावस्या पर कौओं, गायों और कुत्तों को भोजन दें और ब्राह्मण भोजन कराएँ', 'शनिवार को पीपल को जल चढ़ाएँ और दीपक जलाएँ', 'पितृ गायत्री या पितृ स्तोत्र पढ़ें; परिवार के बड़ों का सम्मान और सेवा करें']),
  } : { key: 'pitra', name: L('Pitra Dosha', 'पितृ दोष'), present: false, detail: L('Sun and the 9th house are free from Rahu, Ketu and Saturn affliction.', 'सूर्य और नौवाँ भाव राहु, केतु और शनि के प्रभाव से मुक्त हैं।') });

  // Grahan dosha
  const grahan = [];
  for (const lum of ['Sun', 'Moon']) for (const n of ['Rahu', 'Ketu']) if (P[lum].sign === P[n].sign) grahan.push(L(`${lum} with ${n}`, `${pn(lum)} के साथ ${pn(n)}`));
  const grahanOrb = Math.min(...['Sun', 'Moon'].flatMap((l) => ['Rahu', 'Ketu'].filter((n) => P[l].sign === P[n].sign).map((n) => orbOf(k, l, n))));
  if (grahan.length) out.push({
    key: 'grahan', name: L('Grahan Dosha', 'ग्रहण दोष'), present: true, severity: orbSeverity(grahanOrb),
    detail: L(`${grahan.join(', ')}. The eclipsing node clouds the luminary: confidence and father matters (Sun) or peace of mind and mother (Moon) need care.`,
      `${grahan.join(', ')}। ग्रहण लगाने वाला ग्रह प्रकाशमान ग्रह को ढक देता है: आत्मविश्वास और पिता (सूर्य) या मन की शांति और माता (चंद्र) का ध्यान रखना चाहिए।`) + orbText(grahanOrb),
    remedies: L(['Surya Arghya daily (for Sun) / Shiva abhishek on Mondays (for Moon)', 'Chant the luminary\'s beej mantra and Maha Mrityunjaya mantra', 'Donate during solar and lunar eclipses'],
      ['प्रतिदिन सूर्य अर्घ्य (सूर्य के लिए) / सोमवार को शिव अभिषेक (चंद्र के लिए)', 'संबंधित ग्रह का बीज मंत्र और महामृत्युंजय मंत्र', 'सूर्य और चंद्र ग्रहण के समय दान करें']),
  });

  // Guru Chandal
  if (P.Jupiter.sign === P.Rahu.sign || P.Jupiter.sign === P.Ketu.sign) {
    const n = P.Jupiter.sign === P.Rahu.sign ? 'Rahu' : 'Ketu';
    out.push({
      key: 'guruchandal', name: L('Guru Chandal Dosha', 'गुरु चांडाल दोष'), present: true, severity: strength.Jupiter.score >= 60 ? 'Low' : orbSeverity(orbOf(k, 'Jupiter', n)),
      detail: L(`Jupiter is with ${n}. Judgement, ethics or relationship with teachers can be tested; may bring unorthodox beliefs.`, `गुरु ${pn(n)} के साथ हैं। निर्णय-क्षमता, नैतिकता या गुरुओं से संबंध की परीक्षा हो सकती है; अपरंपरागत मान्यताएँ आ सकती हैं।`) + (strength.Jupiter.score >= 60 ? L(' Jupiter is strong here, so it handles this well and the effect is mild.', ' गुरु यहाँ बलवान हैं, इसलिए वे इसे संभाल लेते हैं और असर हल्का है।') : orbText(orbOf(k, 'Jupiter', n))),
      remedies: L(['Respect gurus and elders', 'Guru beej mantra on Thursdays', 'Donate yellow items and books on Thursdays'], ['गुरुओं और बड़ों का सम्मान करें', 'गुरुवार को गुरु बीज मंत्र', 'गुरुवार को पीली वस्तुएँ और किताबें दान करें']),
    });
  }

  // Shrapit dosha
  if (P.Saturn.sign === P.Rahu.sign) out.push({
    key: 'shrapit', name: L('Shrapit Dosha', 'श्रापित दोष'), present: true, severity: orbSeverity(orbOf(k, 'Saturn', 'Rahu')),
    detail: L('Saturn is conjunct Rahu, said to indicate a curse carried over from past-life actions. It causes delays and repeated obstacles until karma is consciously worked off through service.',
      'शनि राहु के साथ हैं, जिसे पिछले जन्म के कर्मों से आया शाप माना जाता है। जब तक सेवा द्वारा कर्म न काटे जाएँ, देरी और बार-बार बाधाएँ आती हैं।') + orbText(orbOf(k, 'Saturn', 'Rahu')),
    remedies: L(['Shrapit dosha nivaran puja', 'Serve the poor and labourers on Saturdays', 'Shani and Rahu mantras; Hanuman Chalisa'], ['श्रापित दोष निवारण पूजा', 'शनिवार को गरीबों और मज़दूरों की सेवा', 'शनि और राहु मंत्र; हनुमान चालीसा']),
  });

  // Angarak dosha
  const marsNode = ['Rahu', 'Ketu'].find((n) => P[n].sign === P.Mars.sign);
  if (marsNode) out.push({
    key: 'angarak', name: L('Angarak Dosha', 'अंगारक दोष'), present: true, severity: orbSeverity(orbOf(k, 'Mars', marsNode)),
    detail: L('Mars is with a node, which can produce anger, impulsiveness, accidents or disputes.', 'मंगल राहु या केतु के साथ है, जिससे क्रोध, जल्दबाज़ी, दुर्घटना या विवाद हो सकते हैं।') + orbText(orbOf(k, 'Mars', marsNode)),
    remedies: L(['Hanuman worship on Tuesdays', 'Mangal mantra', 'Practise patience; avoid risky driving and arguments'], ['मंगलवार को हनुमान पूजा', 'मंगल मंत्र', 'धैर्य रखें; जोखिम भरी ड्राइविंग और बहस से बचें']),
  });

  // Vish dosha
  if (P.Moon.sign === P.Saturn.sign) out.push({
    key: 'vish', name: L('Vish Dosha (Moon-Saturn)', 'विष दोष (चंद्र-शनि)'), present: true, severity: orbSeverity(orbOf(k, 'Moon', 'Saturn')),
    detail: L('Moon is conjunct Saturn, which can give a heavy, worried mind, low moods and emotional restraint, though also maturity.', 'चंद्रमा शनि के साथ है, जिससे मन भारी और चिंतित, उदासी और भावनाओं पर रोक हो सकती है, पर परिपक्वता भी आती है।') + orbText(orbOf(k, 'Moon', 'Saturn')),
    remedies: L(['Shiva abhishek with milk on Mondays', 'Om Namah Shivaya japa', 'Serve your mother; donate milk and rice'], ['सोमवार को दूध से शिव अभिषेक', 'ॐ नमः शिवाय जप', 'माता की सेवा करें; दूध और चावल दान करें']),
  });

  // Kemadruma
  const moonS = P.Moon.sign;
  const adj = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].filter((p) => [(moonS + 1) % 12, (moonS + 11) % 12].includes(P[p].sign) || P[p].sign === moonS);
  if (!adj.length) {
    const cancelled = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].some((p) => KENDRA.includes(P[p].house) || KENDRA.includes(houseFrom(moonS, P[p].sign)));
    out.push({
      key: 'kemadruma', name: L('Kemadruma Dosha', 'केमद्रुम दोष'), present: true, severity: cancelled ? 'Low (cancelled)' : 'Medium',
      detail: L('No planet is with or on either side of the Moon, which can give feelings of loneliness or financial ups and downs.', 'चंद्रमा के साथ या उसके दोनों ओर कोई ग्रह नहीं है, जिससे अकेलेपन की भावना या आर्थिक उतार-चढ़ाव हो सकते हैं।') +
        (cancelled ? L(' It is cancelled by planets in kendras.', ' केंद्र में ग्रह होने से यह दोष भंग हो जाता है।') : ''),
      remedies: L(['Worship Goddess Parvati / Shiva on Mondays', 'Chandra mantra', 'Wear silver; keep regular routines'], ['सोमवार को माता पार्वती / शिव की पूजा', 'चंद्र मंत्र', 'चाँदी पहनें; दिनचर्या नियमित रखें']),
    });
  }

  // Gandmool
  if (GANDMOOL.includes(k.janmaNakshatra.name)) out.push({
    key: 'gandmool', name: L('Gandmool Nakshatra', 'गंडमूल नक्षत्र'), present: true, severity: 'Low',
    detail: L(`The Moon is in ${k.janmaNakshatra.name}, a gandmool (junction) nakshatra. Tradition advises a shanti puja, typically on the 27th day after birth when the Moon returns to the same nakshatra.`,
      `चंद्रमा ${nk(k.janmaNakshatra.name)} में है, जो गंडमूल (संधि) नक्षत्र है। परंपरा में शांति पूजा की सलाह है, सामान्यतः जन्म के 27वें दिन जब चंद्रमा फिर उसी नक्षत्र में आता है।`),
    remedies: L(['Gandmool shanti puja', `Worship of the nakshatra lord (${k.janmaNakshatra.lord})`], ['गंडमूल शांति पूजा', `नक्षत्र स्वामी (${pn(k.janmaNakshatra.lord)}) की पूजा`]),
  });

  // Sade Sati (current)
  out.push(sadeSati(k, now));
  return out;
}

// ---------------- Saturn transits relative to natal Moon
// phase keys: rising, peak, setting, kantak, ashtama
export const PHASE_NAME = {
  rising: ['Sade Sati (rising phase)', 'साढ़े साती (आरंभ चरण)'], peak: ['Sade Sati (peak phase)', 'साढ़े साती (चरम चरण)'], setting: ['Sade Sati (setting phase)', 'साढ़े साती (अंतिम चरण)'],
  kantak: ['Kantak Shani / Dhaiya (4th)', 'कंटक शनि / ढैय्या (चौथा)'], ashtama: ['Ashtama Shani / Dhaiya (8th)', 'अष्टम शनि / ढैय्या (आठवाँ)'],
};
export const phaseName = (p) => L(PHASE_NAME[p][0], PHASE_NAME[p][1]);
export function saturnTimeline(k, from, years = 90) {
  return saturnPhases(k, from, years).map(({ phase, start, end }) => ({ phase, start, end }));
}

function sadeSati(k, now) {
  const s = signOf(siderealAt('Saturn', now));
  const h = houseFrom(k.planets.Moon.sign, s);
  const map = { 12: L('rising phase', 'आरंभ चरण'), 1: L('peak phase', 'चरम चरण'), 2: L('setting phase', 'अंतिम चरण') };
  const timeline = saturnTimeline(k, new Date(k.input.birthUtc), 100)
    .filter((p) => ['rising', 'peak', 'setting'].includes(p.phase) && (!p.end || p.end > now - 8 * 365.25 * 86400000) && p.start < now.getTime() + 40 * 365.25 * 86400000);
  const remedies = L(['Hanuman Chalisa every Tuesday and Saturday', 'Shani beej mantra or Dasharatha Shani Stotra on Saturdays', 'Light a mustard-oil lamp under a Peepal tree on Saturday evening', 'Donate black sesame, urad and mustard oil; serve the elderly and labourers', 'Keep conduct honest and disciplined; Saturn rewards hard work'],
    ['हर मंगलवार और शनिवार हनुमान चालीसा', 'शनिवार को शनि बीज मंत्र या दशरथ कृत शनि स्तोत्र', 'शनिवार शाम पीपल के नीचे सरसों के तेल का दीपक जलाएँ', 'काले तिल, उड़द और सरसों का तेल दान करें; बुज़ुर्गों और मज़दूरों की सेवा करें', 'आचरण ईमानदार और अनुशासित रखें; शनि मेहनत का फल देते हैं']);
  const name = L('Sade Sati (current)', 'साढ़े साती (वर्तमान)');
  if (map[h]) return {
    key: 'sadesati', name, present: true, severity: h === 1 ? 'High' : 'Medium',
    detail: L(`Transiting Saturn is in ${SIGNS[s]}, the ${ord(h)} sign from your Moon sign: you are in the ${map[h]} of Sade Sati. It is a 7.5-year period of pressure, responsibility and karmic correction that rewards patience and steady effort.`,
      `गोचर में शनि ${sn(s)} में हैं, जो आपकी चंद्र राशि से ${ord(h)} राशि है: आप साढ़े साती के ${map[h]} में हैं। यह साढ़े सात वर्ष का दबाव, ज़िम्मेदारी और कर्म-सुधार का समय है, जो धैर्य और लगातार मेहनत का फल देता है।`),
    remedies, timeline,
  };
  if (h === 4 || h === 8) return {
    key: 'dhaiya', name: L(`Shani Dhaiya (${h === 4 ? 'Kantak' : 'Ashtama'} Shani)`, `शनि ढैय्या (${h === 4 ? 'कंटक' : 'अष्टम'} शनि)`), present: true, severity: 'Medium',
    detail: L(`Transiting Saturn is ${ord(h)} from your Moon sign (${SIGNS[s]}). This 2.5-year Dhaiya brings ${h === 4 ? 'pressure on home, mother, property and peace of mind' : 'health care, obstacles and sudden changes'}.`,
      `गोचर में शनि आपकी चंद्र राशि से ${ord(h)} (${sn(s)}) हैं। यह ढाई वर्ष की ढैय्या ${h === 4 ? 'घर, माता, संपत्ति और मन की शांति पर दबाव' : 'स्वास्थ्य की देखभाल, बाधाएँ और अचानक बदलाव'} लाती है।`),
    remedies, timeline,
  };
  return { key: 'sadesati', name, present: false, detail: L(`Transiting Saturn is in ${SIGNS[s]}, ${ord(h)} from your Moon sign: no Sade Sati or Dhaiya at present.`, `गोचर में शनि ${sn(s)} में, आपकी चंद्र राशि से ${ord(h)} हैं: अभी साढ़े साती या ढैय्या नहीं है।`), timeline };
}

// ---------------- Yogas
// Each yoga has a stable English `key` and a localised `name`.
export function yogas(k, strength, fn) {
  const P = k.planets;
  const lg = k.lagna.sign;
  const out = [];
  const add = (key, name, detail, good = true) => out.push({ key, name, detail, good });
  const kendraFrom = (refSign, p) => KENDRA.includes(houseFrom(refSign, P[p].sign));
  const lordOf = (h) => SIGN_LORD[(lg + h - 1) % 12];

  // Classical texts give the full result only when Jupiter (and the Moon) are not debilitated, combust or weak.
  const gkWeak = () => {
    const w = ['Jupiter', 'Moon'].filter((p) => strength[p].dignity === 'Debilitated' && !strength[p].neechaBhanga || strength[p].combust || strength[p].label === 'Weak');
    return w.length ? L(` Weakened here: ${list(w)} ${w.length > 1 ? 'are' : 'is'} weak, debilitated or combust, so the yoga gives only part of its result.`, ` यहाँ यह योग कमज़ोर है: ${plist(w)} निर्बल, नीच या अस्त ${w.length > 1 ? 'हैं' : 'हैं'}, इसलिए इसका फल आंशिक मिलता है।`) : '';
  };
  if (kendraFrom(P.Moon.sign, 'Jupiter')) add('Gaja Kesari Yoga', L('Gaja Kesari Yoga', 'गजकेसरी योग'), L('Jupiter is in a kendra from the Moon: intelligence, respect, lasting reputation and protection from enemies.', 'गुरु चंद्रमा से केंद्र में हैं: बुद्धि, सम्मान, स्थायी प्रतिष्ठा और शत्रुओं से रक्षा।') + gkWeak());
  if (P.Sun.sign === P.Mercury.sign) add('Budhaditya Yoga', L('Budhaditya Yoga', 'बुधादित्य योग'), L('Sun and Mercury together: sharp intellect, communication and administrative ability', 'सूर्य और बुध साथ: तेज़ बुद्धि, संवाद और प्रशासनिक क्षमता') + (strength.Mercury.combust ? L(' (Mercury is combust, so results are partial).', ' (बुध अस्त है, इसलिए फल आंशिक)।') : L('.', '।')));
  if (P.Moon.sign === P.Mars.sign) add('Chandra-Mangal Yoga', L('Chandra-Mangal Yoga', 'चंद्र-मंगल योग'), L('Moon with Mars: drive to earn, enterprising and financially resourceful.', 'चंद्र के साथ मंगल: कमाने की लगन, उद्यमी और आर्थिक रूप से साधन-संपन्न।'));
  const mahapurusha = { Mars: ['Ruchaka', 'रुचक'], Mercury: ['Bhadra', 'भद्र'], Jupiter: ['Hamsa', 'हंस'], Venus: ['Malavya', 'मालव्य'], Saturn: ['Shasha', 'शश'] };
  for (const [p, [n, nh]] of Object.entries(mahapurusha)) {
    if (KENDRA.includes(P[p].house) && ['Exalted', 'Own sign', 'Moolatrikona'].includes(strength[p].dignity)) {
      add(`${n} Yoga (Pancha Mahapurusha)`, L(`${n} Yoga (Pancha Mahapurusha)`, `${nh} योग (पंच महापुरुष)`), L(`${p} is in its own/exaltation sign in a kendra: outstanding qualities of ${p} (${PLANET_KARAKA[p]}).`, `${pn(p)} केंद्र में स्वराशि/उच्च राशि में हैं: ${pn(p)} के उत्कृष्ट गुण (${karaka(p)})।`));
    }
  }
  // Raja yoga: kendra lord with trikona lord (conjunction, mutual aspect, or exchange)
  const seen = new Set();
  for (const kh of [1, 4, 7, 10]) for (const th of [1, 5, 9]) {
    const a = lordOf(kh), b = lordOf(th);
    if (a === b) {
      if (kh !== 1 && !seen.has(a)) { seen.add(a); add('Raja Yoga', L(`Raja Yoga (Yogakaraka ${a})`, `राजयोग (योगकारक ${pn(a)})`), L(`${a} owns both the ${ord(kh)} and ${ord(th)} houses: a natural giver of status and success, especially in its dasha.`, `${pn(a)} ${ord(kh)} और ${ord(th)} दोनों भावों के स्वामी हैं: स्वाभाविक रूप से पद और सफलता देने वाले, विशेषकर अपनी दशा में।`)); }
      continue;
    }
    const key = [a, b].sort().join('-');
    if (seen.has(key)) continue;
    const conj = P[a].sign === P[b].sign;
    const exch = P[a].sign === (lg + th - 1) % 12 && P[b].sign === (lg + kh - 1) % 12;
    const mutual = aspectedSigns(a, P[a].sign).includes(P[b].sign) && aspectedSigns(b, P[b].sign).includes(P[a].sign);
    if (conj || exch || mutual) {
      seen.add(key);
      const how = conj ? L('conjunction', 'युति') : exch ? L('exchange of signs', 'राशि परिवर्तन') : L('mutual aspect', 'परस्पर दृष्टि');
      add('Raja Yoga', L('Raja Yoga', 'राजयोग'), L(`${a} (lord of ${ord(kh)}) and ${b} (lord of ${ord(th)}) are linked by ${how}: rise in status, authority and success.`, `${pn(a)} (${ord(kh)} के स्वामी) और ${pn(b)} (${ord(th)} के स्वामी) ${how} से जुड़े हैं: पद, अधिकार और सफलता में वृद्धि।`));
    }
  }
  // Dhana yoga
  for (const wh of [2, 11]) for (const th of [1, 5, 9]) {
    const a = lordOf(wh), b = lordOf(th);
    if (a !== b && P[a].sign === P[b].sign) add('Dhana Yoga', L('Dhana Yoga', 'धन योग'), L(`Lord of ${ord(wh)} (${a}) with lord of ${ord(th)} (${b}): good potential for wealth.`, `${ord(wh)} के स्वामी (${pn(a)}) के साथ ${ord(th)} के स्वामी (${pn(b)}): धन की अच्छी संभावना।`));
  }
  // Vipareeta raja yoga
  for (const dh of DUSTHANA) {
    const lord = lordOf(dh);
    if (DUSTHANA.includes(P[lord].house) && P[lord].house !== dh) {
      const [n, nh] = { 6: ['Harsha', 'हर्ष'], 8: ['Sarala', 'सरल'], 12: ['Vimala', 'विमल'] }[dh];
      add('Vipareeta Raja Yoga', L(`Vipareeta Raja Yoga (${n})`, `विपरीत राजयोग (${nh})`), L(`Lord of ${ord(dh)} (${lord}) sits in the ${ord(P[lord].house)}: success that comes through adversity or others' losses.`, `${ord(dh)} के स्वामी (${pn(lord)}) ${house(P[lord].house)} में हैं: विपरीत परिस्थितियों या दूसरों की हानि से मिलने वाली सफलता।`));
    }
  }
  // Neecha bhanga
  for (const p of SEVEN) if (strength[p].neechaBhanga) add('Neecha Bhanga Raja Yoga', L('Neecha Bhanga Raja Yoga', 'नीचभंग राजयोग'), L(`${p} is debilitated but its debility is cancelled: initial struggles turn into notable success.`, `${pn(p)} नीच हैं पर उनकी नीचता भंग हो गई है: शुरुआती संघर्ष बाद में उल्लेखनीय सफलता में बदलता है।`));
  // Adhi yoga
  const adhi = ['Mercury', 'Jupiter', 'Venus'].filter((p) => [6, 7, 8].includes(houseFrom(P.Moon.sign, P[p].sign)));
  if (adhi.length >= 2) add('Adhi Yoga', L('Adhi Yoga', 'अधि योग'), L(`${adhi.join(', ')} in the 6th/7th/8th from the Moon: leadership, comfort and victory over opponents.`, `चंद्रमा से छठे, सातवें या आठवें भाव में ${plist(adhi)}: नेतृत्व, सुख और विरोधियों पर विजय।`));
  // Sunapha / Anapha / Durudhara
  const others = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const second = others.filter((p) => houseFrom(P.Moon.sign, P[p].sign) === 2);
  const twelfth = others.filter((p) => houseFrom(P.Moon.sign, P[p].sign) === 12);
  if (second.length && twelfth.length) add('Durudhara Yoga', L('Durudhara Yoga', 'दुरुधरा योग'), L(`Planets on both sides of the Moon (${second.join(', ')} / ${twelfth.join(', ')}): wealth, comforts and generosity.`, `चंद्रमा के दोनों ओर ग्रह (${plist(second)} / ${plist(twelfth)}): धन, सुख और उदारता।`));
  else if (second.length) add('Sunapha Yoga', L('Sunapha Yoga', 'सुनफा योग'), L(`${second.join(', ')} in 2nd from the Moon: self-earned wealth and good reputation.`, `चंद्रमा से दूसरे में ${plist(second)}: स्वयं कमाया धन और अच्छी प्रतिष्ठा।`));
  else if (twelfth.length) add('Anapha Yoga', L('Anapha Yoga', 'अनफा योग'), L(`${twelfth.join(', ')} in 12th from the Moon: good health, character and comforts.`, `चंद्रमा से बारहवें में ${plist(twelfth)}: अच्छा स्वास्थ्य, चरित्र और सुख।`));
  // Amala
  const tenthFromL = (lg + 9) % 12;
  const in10 = Object.keys(P).filter((p) => P[p].sign === tenthFromL);
  if (in10.length && in10.every((p) => NATURAL_BENEFICS.includes(p))) add('Amala Yoga', L('Amala Yoga', 'अमला योग'), L(`Only benefics (${in10.join(', ')}) in the 10th: spotless reputation and ethical career.`, `दसवें भाव में केवल शुभ ग्रह (${plist(in10)}): बेदाग़ प्रतिष्ठा और नैतिक करियर।`));
  // Lakshmi yoga
  const l9 = lordOf(9);
  if ((KENDRA.includes(P[l9].house) || TRIKONA.includes(P[l9].house)) && ['Exalted', 'Own sign', 'Moolatrikona'].includes(strength[l9].dignity) && strength[lordOf(1)].score >= 55) {
    add('Lakshmi Yoga', L('Lakshmi Yoga', 'लक्ष्मी योग'), L(`9th lord ${l9} is strong in a kendra/trikona with a strong Lagna lord: prosperity and good fortune.`, `नवमेश ${pn(l9)} केंद्र/त्रिकोण में बलवान हैं और लग्नेश भी बलवान है: समृद्धि और सौभाग्य।`));
  }
  // Saraswati yoga (Jupiter, Venus, Mercury in kendra/trikona/2nd, Jupiter strong)
  // Phaladeepika 6.92: Jupiter must be in its own, exaltation or a friend's sign.
  if (['Jupiter', 'Venus', 'Mercury'].every((p) => [1, 2, 4, 5, 7, 9, 10].includes(P[p].house)) && ['Exalted', 'Moolatrikona', 'Own sign', 'Friendly sign'].includes(strength.Jupiter.dignity)) {
    add('Saraswati Yoga', L('Saraswati Yoga', 'सरस्वती योग'), L('Jupiter, Venus and Mercury in kendras/trikonas/2nd: learning, arts, eloquence.', 'गुरु, शुक्र और बुध केंद्र/त्रिकोण/दूसरे भाव में: विद्या, कला और वाक्पटुता।'));
  }
  // Parivartana (exchange) among any lords
  for (let i = 0; i < SEVEN.length; i++) for (let j = i + 1; j < SEVEN.length; j++) {
    const a = SEVEN[i], b = SEVEN[j];
    if (SIGN_LORD[P[a].sign] === b && SIGN_LORD[P[b].sign] === a) add('Parivartana Yoga', L('Parivartana Yoga', 'परिवर्तन योग'), L(`${a} and ${b} exchange signs (houses ${P[a].house} and ${P[b].house}): the two houses support each other strongly.`, `${pn(a)} और ${pn(b)} एक-दूसरे की राशि में हैं (${house(P[a].house)} और ${house(P[b].house)}): दोनों भाव एक-दूसरे को मज़बूत सहारा देते हैं।`));
  }
  // Daridra-type caution: lagna lord in dusthana
  const ll = lordOf(1);
  if (DUSTHANA.includes(P[ll].house)) add('Lagna lord in dusthana', L('Lagna lord in dusthana', 'लग्नेश दुःस्थान में'), L(`Lagna lord ${ll} is in the ${ord(P[ll].house)} house: more effort is needed for health and self-direction; strengthening ${ll} is recommended.`, `लग्नेश ${pn(ll)} ${house(P[ll].house)} में हैं: स्वास्थ्य और जीवन की दिशा के लिए अधिक प्रयास चाहिए; ${pn(ll)} को मज़बूत करना उचित है।`), false);
  return out;
}

// ---------------- Karmic / past-life reflections
export function karmic(k, strength) {
  const P = k.planets;
  const out = [];
  out.push({ title: L('Rahu-Ketu axis: the soul\'s journey', 'राहु-केतु अक्ष: आत्मा की यात्रा'), text: L(NODE_AXIS, NODE_AXIS_HI)[P.Rahu.house - 1] });
  out.push({ title: L(`Ketu in ${SIGNS[P.Ketu.sign]}: what you bring from past lives`, `${sn(P.Ketu.sign)} में केतु: पिछले जन्मों से आप क्या लाए हैं`), text: L(KETU_SIGN_PAST, KETU_SIGN_PAST_HI)[P.Ketu.sign] });

  // Atmakaraka (Jaimini): highest degree within a sign among 7 planets
  const ak = SEVEN.slice().sort((a, b) => P[b].deg - P[a].deg)[0];
  const karakamsa = P[ak].vargas.D9;
  out.push({
    title: L(`Atmakaraka: ${ak} (${P[ak].deg.toFixed(2)}°)`, `आत्मकारक: ${pn(ak)} (${P[ak].deg.toFixed(2)}°)`),
    text: `${L(ATMAKARAKA_TEXT, ATMAKARAKA_TEXT_HI)[ak]} ` + L(`Your Karakamsa (Atmakaraka's navamsa) is ${SIGNS[karakamsa]}, which colours the soul's deepest desire.`, `आपका कारकांश (आत्मकारक का नवांश) ${sn(karakamsa)} है, जो आत्मा की सबसे गहरी इच्छा को रंग देता है।`),
  });

  // 12th house: liberation and debts from past
  const h12 = k.houses[11];
  const firstKaraka = (p) => karaka(p).split(/,\s*/)[0];
  out.push({
    title: L('12th house: losses, moksha and karmic debts', 'बारहवाँ भाव: हानि, मोक्ष और कर्म-ऋण'),
    text: h12.occupants.length
      ? L(`${h12.occupants.join(', ')} in the 12th: past-life debts connected with ${h12.occupants.map(firstKaraka).join(', ')} are settled through expenditure, charity or isolation. The 12th lord ${h12.lord} sits in house ${P[h12.lord].house}.`,
        `बारहवें भाव में ${plist(h12.occupants)}: ${h12.occupants.map(firstKaraka).join(', ')} से जुड़े पिछले जन्म के ऋण ख़र्च, दान या एकांत से चुकते हैं। द्वादशेश ${pn(h12.lord)} ${house(P[h12.lord].house)} में हैं।`)
      : L(`The 12th house is empty; its lord ${h12.lord} in house ${P[h12.lord].house} shows where you spend and release karma.`, `बारहवाँ भाव ख़ाली है; इसके स्वामी ${pn(h12.lord)} ${house(P[h12.lord].house)} में हैं, जो दिखाता है कि आप कहाँ ख़र्च करते हैं और कर्म से मुक्त होते हैं।`),
  });

  // 5th house: purva punya
  const h5 = k.houses[4];
  const l5 = h5.lord;
  const good5 = strength[l5].score >= 55;
  out.push({
    title: L('5th house: purva punya (merit from past lives)', 'पाँचवाँ भाव: पूर्व पुण्य (पिछले जन्मों का पुण्य)'),
    text: L(`5th lord ${l5} is ${strength[l5].label.toLowerCase()} in house ${P[l5].house}${h5.occupants.length ? `, with ${h5.occupants.join(', ')} in the 5th` : ''}. `, `पंचमेश ${pn(l5)} ${house(P[l5].house)} में ${tv(strength[l5].label)} हैं${h5.occupants.length ? `, और पाँचवें भाव में ${plist(h5.occupants)} हैं` : ''}। `) +
      (good5 ? L('You carry good merit from past lives, which shows as intelligence, children, mantra-siddhi and timely luck.', 'आप पिछले जन्मों का अच्छा पुण्य लेकर आए हैं, जो बुद्धि, संतान, मंत्र-सिद्धि और समय पर भाग्य के रूप में दिखता है।')
        : L('Past merit needs to be rebuilt: mantra japa, teaching others and charity for children strengthen this house.', 'पूर्व पुण्य को फिर से बनाना है: मंत्र जप, दूसरों को पढ़ाना और बच्चों के लिए दान इस भाव को मज़बूत करते हैं।')),
  });

  // 9th house: dharma, ancestors
  const h9 = k.houses[8];
  out.push({
    title: L('9th house: ancestors and dharma', 'नौवाँ भाव: पूर्वज और धर्म'),
    text: L(`9th lord ${h9.lord} is in house ${P[h9.lord].house} (${strength[h9.lord].label.toLowerCase()}). ${h9.occupants.length ? `${h9.occupants.join(', ')} occupy the 9th. ` : ''}This shows blessings from father, guru and ancestors and how fortune flows to you.`,
      `नवमेश ${pn(h9.lord)} ${house(P[h9.lord].house)} में (${tv(strength[h9.lord].label)}) हैं। ${h9.occupants.length ? `नौवें भाव में ${plist(h9.occupants)} हैं। ` : ''}यह पिता, गुरु और पूर्वजों का आशीर्वाद और आप तक भाग्य कैसे पहुँचता है, यह दिखाता है।`),
  });

  // Saturn: karmic debt area
  out.push({
    title: L(`Saturn in house ${P.Saturn.house}: area of karmic homework`, `${house(P.Saturn.house)} में शनि: कर्म का गृहकार्य`),
    text: L(`Saturn shows where past-life debts must be repaid with patience: matters of ${HOUSE_TOPICS[P.Saturn.house - 1]}. Delays here are lessons, not denials.`, `शनि दिखाते हैं कि पिछले जन्म के ऋण कहाँ धैर्य से चुकाने हैं: ${HOUSE_TOPICS_HI[P.Saturn.house - 1]} के मामले। यहाँ की देरी सबक है, इनकार नहीं।`),
  });

  // D60
  const d60L = k.lagna.shashtiamsa;
  const d60AK = P[ak].shashtiamsa;
  const heavy = (x) => SHASHTIAMSA_MALEFIC.has(x);
  out.push({
    title: L('D60 Shashtiamsa (past-life karma chart)', 'D60 षष्ट्यंश (पूर्वजन्म कर्म कुंडली)'),
    text: L(`Lagna falls in the "${d60L}" shashtiamsa (${heavy(d60L) ? 'a karmically heavy portion' : 'a benevolent portion'}); Atmakaraka ${ak} is in "${d60AK}" (${heavy(d60AK) ? 'karmically heavy' : 'benevolent'}). Note: the D60 lagna changes every ~2 minutes of birth time, so only trust it if your birth time is exact.`,
      `लग्न "${d60L}" षष्ट्यंश में है (${heavy(d60L) ? 'कर्म की दृष्टि से भारी भाग' : 'शुभ भाग'}); आत्मकारक ${pn(ak)} "${d60AK}" में है (${heavy(d60AK) ? 'कर्म से भारी' : 'शुभ'})। ध्यान दें: D60 लग्न जन्म समय के हर ~2 मिनट में बदल जाता है, इसलिए इस पर तभी भरोसा करें जब जन्म समय बिल्कुल सही हो।`),
  });
  return { items: out, atmakaraka: ak };
}


// Exact fasting plan: which weekday, how many in a row, what to eat, how to finish.
const VRAT = {
  Sun: [12, 'one meal before sunset with wheat and jaggery, no salt', 'सूर्यास्त से पहले एक समय भोजन, गेहूँ और गुड़, बिना नमक'],
  Moon: [16, 'one meal in the evening with rice, milk or kheer, no salt', 'शाम को एक समय भोजन, चावल, दूध या खीर, बिना नमक'],
  Mars: [21, 'one meal with wheat and jaggery, no salt', 'एक समय भोजन, गेहूँ और गुड़, बिना नमक'],
  Mercury: [21, 'one meal with green moong, no salt', 'एक समय भोजन, हरी मूंग, बिना नमक'],
  Jupiter: [16, 'one meal of yellow food (chana dal, besan, banana), no salt', 'एक समय पीला भोजन (चने की दाल, बेसन, केला), बिना नमक'],
  Venus: [21, 'one meal with rice, kheer or white sweets, nothing sour', 'एक समय भोजन, चावल, खीर या सफ़ेद मिठाई, खट्टा नहीं'],
  Saturn: [19, 'one meal after sunset with urad or black-sesame khichdi, no salt', 'सूर्यास्त के बाद एक समय भोजन, उड़द या काले तिल की खिचड़ी, बिना नमक'],
  Rahu: [18, 'one meal after sunset, no salt', 'सूर्यास्त के बाद एक समय भोजन, बिना नमक'],
  Ketu: [18, 'one meal, no salt, after Ganesh puja', 'गणेश पूजा के बाद एक समय भोजन, बिना नमक'],
};
const DAY_EN = { रविवार: 'Sunday', सोमवार: 'Monday', मंगलवार: 'Tuesday', बुधवार: 'Wednesday', गुरुवार: 'Thursday', शुक्रवार: 'Friday', शनिवार: 'Saturday' };
const DAY_OF = { Sun: 'Sunday', Moon: 'Monday', Mars: 'Tuesday', Mercury: 'Wednesday', Jupiter: 'Thursday', Venus: 'Friday', Saturn: 'Saturday', Rahu: 'Saturday', Ketu: 'Tuesday' };
const DAY_HI = Object.fromEntries(Object.entries(DAY_EN).map(([h, e]) => [e, h]));
export const fastCount = (p) => VRAT[p][0];
export const fastDay = (p) => L(DAY_OF[p], DAY_HI[DAY_OF[p]]);
// ageYears: age today. Children under 12 do not fast.
export function fastPlan(p, ageYears) {
  const [n, en, hi] = VRAT[p]; const d = DAY_OF[p], dh = DAY_HI[d];
  if (ageYears !== undefined && ageYears < 12) {
    return L(`No fasting for a child under 12. Instead, on ${n} ${d}s in a row a parent can have the child give ${p}'s daan with their own hand and listen to (or say) the mantra 11 times. A parent may also keep the ${d} fast on the child's behalf.`,
      `12 वर्ष से कम उम्र के बच्चे से व्रत न रखवाएँ। इसके बजाय लगातार ${n} ${dh} को माता-पिता बच्चे के हाथ से ${pn(p)} का दान करवाएँ और उसे मंत्र 11 बार सुनाएँ या बुलवाएँ। चाहें तो माता-पिता बच्चे की ओर से ${dh} का व्रत रख सकते हैं।`);
  }
  return L(`${n} ${d}s in a row. Start on the first ${d} of the Shukla Paksha (waxing Moon). On each ${d}: ${en}; fruit, milk and water are allowed during the day. If a ${d} is missed (illness, travel, periods), add one more at the end. After the last fast, do the udyapan: feed a priest or needy people and donate ${p}'s items. Skip fasting if pregnant, diabetic, unwell or elderly; do the mantra and daan instead.`,
    `लगातार ${n} ${dh}। शुक्ल पक्ष के पहले ${dh} से शुरू करें। हर ${dh} को: ${hi}; दिन में फल, दूध और पानी ले सकते हैं। कोई ${dh} छूट जाए (बीमारी, यात्रा, मासिक धर्म), तो अंत में एक और जोड़ लें। आख़िरी व्रत के बाद उद्यापन करें: पुरोहित या ज़रूरतमंदों को भोजन कराएँ और ${pn(p)} की वस्तुएँ दान करें। गर्भावस्था, मधुमेह, बीमारी या बुढ़ापे में व्रत न रखें; केवल मंत्र और दान करें।`);
}

// Plain reason why a planet is good or bad for this particular Lagna, and what to do about it.
export function natureWhy(k, fn, p) {
  const f = fn[p], lg = sn(k.lagna.sign), lgE = SIGNS[k.lagna.sign];
  const hs = (f.owns || []).map((h) => L(`${ord(h)} (${houseShort(h)})`, `${house(h)} (${houseShort(h)})`));
  const owns = list(hs);
  const bad = (f.owns || []).filter((h) => [3, 6, 8, 11].includes(h));
  if (p === 'Rahu' || p === 'Ketu') {
    const d = f.dispositor, dn = fn[d].nature;
    return f.nature === 'Malefic'
      ? L(`${p} owns no house. It acts like the lord of the sign it sits in, ${d}, which is a troublemaker for your ${lgE} Lagna, so ${p} behaves as a troublemaker too. Do not strengthen it; the remedies below calm it (shanti).`,
        `${pn(p)} किसी भाव के स्वामी नहीं हैं। वे जिस राशि में बैठे हैं उसके स्वामी ${pn(d)} की तरह काम करते हैं, जो आपके ${lg} लग्न के लिए कष्टकारी हैं, इसलिए ${pn(p)} भी कष्टकारी हैं। इन्हें मज़बूत न करें; नीचे के उपाय इन्हें शांत करते हैं (शांति)।`)
      : L(`${p} owns no house. It acts like the lord of the sign it sits in, ${d}, which is ${dn === 'Neutral' ? 'neutral' : 'good'} for your ${lgE} Lagna, so ${p} gives mixed results. Calm it with mantra and daan; no gemstone.`,
        `${pn(p)} किसी भाव के स्वामी नहीं हैं। वे जिस राशि में बैठे हैं उसके स्वामी ${pn(d)} की तरह काम करते हैं, जो आपके ${lg} लग्न के लिए ${dn === 'Neutral' ? 'सम' : 'शुभ'} हैं, इसलिए ${pn(p)} मिश्रित फल देते हैं। मंत्र और दान से शांत रखें; रत्न नहीं।`);
  }
  switch (f.nature) {
    case 'Yogakaraka': return L(`For your ${lgE} Lagna, ${p} owns your ${owns}. Owning a kendra (pillar) house and a trikona (fortune) house together makes it the Yogakaraka, the best planet for your chart. Making ${p} stronger brings more of these good results.`,
      `आपके ${lg} लग्न के लिए ${pn(p)} आपके ${owns} के स्वामी हैं। केंद्र (स्तंभ) और त्रिकोण (भाग्य) दोनों भावों का स्वामी होने से यह योगकारक है, यानी आपकी कुंडली का सबसे अच्छा ग्रह। ${pn(p)} को मज़बूत करने से ये अच्छे फल और बढ़ते हैं।`);
    case 'Benefic': {
      const tri = (f.owns || []).filter((h) => h === 5 || h === 9), dus = (f.owns || []).filter((h) => h === 6 || h === 8);
      const reasonE = f.owns.includes(1) ? 'As the Lagna lord it stands for you yourself' : tri.length ? `Owning the ${list(tri.map(ord))} house, a trikona (house of fortune), makes it good for you` : 'These houses favour you';
      const reasonH = f.owns.includes(1) ? 'लग्नेश होने से ये स्वयं आपका प्रतिनिधित्व करते हैं' : tri.length ? `${list(tri.map(ord))} भाव, यानी त्रिकोण (भाग्य का भाव), का स्वामी होना इन्हें आपके लिए शुभ बनाता है` : 'ये भाव आपके पक्ष में हैं';
      const mixE = dus.length && !f.owns.includes(1) ? ` Its ownership of the ${list(dus.map(ord))} house adds some mixed results in those matters.` : '';
      const mixH = dus.length && !f.owns.includes(1) ? ` ${list(dus.map(ord))} भाव का स्वामित्व उन विषयों में कुछ मिले-जुले फल भी देता है।` : '';
      return L(`For your ${lgE} Lagna, ${p} owns your ${owns}. ${reasonE}, so ${p} is a friend of your chart (functional benefic).${mixE} Making it stronger brings more of its good results.`,
        `आपके ${lg} लग्न के लिए ${pn(p)} आपके ${owns} के स्वामी हैं। ${reasonH}, इसलिए ${pn(p)} आपकी कुंडली के मित्र (कार्यात्मक शुभ) हैं।${mixH} इन्हें मज़बूत करने से इनके अच्छे फल और बढ़ते हैं।`);
    }
    case 'Malefic': return L(`For your ${lgE} Lagna, ${p} owns your ${owns}. ${bad.length ? `Owning the ${list(bad.map(ord))} (troublesome houses: 3rd struggle, 6th illness, 8th sudden trouble, 11th desire) outweighs its good side` : 'A natural benefic that owns only pillar (kendra) houses loses its goodness (kendradhipati dosha)'}, so ${p} acts as a troublemaker for your chart (functional malefic), whatever its general reputation. Do not make it stronger with a gemstone; the remedies below calm it (shanti) so its troubles reduce.`,
      `आपके ${lg} लग्न के लिए ${pn(p)} आपके ${owns} के स्वामी हैं। ${bad.length ? `${list(bad.map(ord))} भाव का स्वामित्व (कष्टकारी भाव: तीसरा संघर्ष, छठा रोग, आठवाँ अचानक संकट, ग्यारहवाँ इच्छाएँ) इसके अच्छे पक्ष पर भारी है` : 'केवल केंद्र भावों का स्वामी स्वाभाविक शुभ ग्रह अपनी शुभता खो देता है (केंद्राधिपति दोष)'}, इसलिए ${pn(p)} आपकी कुंडली के लिए कष्टकारी (कार्यात्मक अशुभ) हैं, चाहे उनकी सामान्य छवि कुछ भी हो। इन्हें रत्न से मज़बूत न करें; नीचे के उपाय इन्हें शांत करते हैं (शांति) ताकि कष्ट कम हों।`);
    default: return L(`For your ${lgE} Lagna, ${p} owns your ${owns}, houses that are neither clearly good nor bad, so it is neutral for your chart. Supporting it with mantra and daan is safe; a gemstone is not needed.`,
      `आपके ${lg} लग्न के लिए ${pn(p)} आपके ${owns} के स्वामी हैं, जो न स्पष्ट रूप से अच्छे हैं न बुरे, इसलिए यह आपकी कुंडली के लिए सम है। मंत्र और दान से सहारा देना सुरक्षित है; रत्न की ज़रूरत नहीं।`);
  }
}
// What a remedy does for this planet: strengthen a friend, calm a troublemaker, support a neutral.
export const remedyAction = (nature) => (['Benefic', 'Yogakaraka'].includes(nature) ? 'strengthen' : ['Malefic', 'Mixed'].includes(nature) ? 'calm' : 'support');

// ---------------- Remedies for weak planets
export const ageAt = (k, now = new Date()) => (now - new Date(k.input.birthUtc)) / (365.2425 * 864e5);
export function remedies(k, strength, fn, now = new Date(), plan = null) {
  const out = [];
  const age = ageAt(k, now);
  for (const p of Object.keys(k.planets)) {
    const st = strength[p];
    const nature = fn[p].nature;
    const needs = st.score < 45 || (st.combust && st.score < 60) || st.dignity === 'Debilitated';
    if (!needs) continue;
    const r = remedyOf(p);
    out.push({
      planet: p, score: st.score, nature, reasons: st.neg,
      ...r,
      fast: fastPlan(p, age),
      why: natureWhy(k, fn, p), action: remedyAction(nature),
      gemAdvice: gemLine(plan, p, nature),
    });
  }
  return out.sort((a, b) => a.score - b.score);
}

// Lucky factors (traditional, Lagna-based)
export function luckyFactors(k, fn) {
  const lg = k.lagna.sign;
  const lagnaLord = SIGN_LORD[lg];
  const fifth = SIGN_LORD[(lg + 4) % 12], ninth = SIGN_LORD[(lg + 8) % 12];
  const r = remedyOf(lagnaLord);
  const yk = Object.keys(fn).find((p) => fn[p].yogakaraka);
  const i = remedyOf(fifth);
  return {
    // Ishta Dev by the 5th-house method: the deity of the planet that owns the 5th (devotion, past merit).
    ishta: { planet: fifth, deity: i.deity, beej: i.beej, day: i.day },
    lagnaLord, fifth, ninth, yogakaraka: yk || null,
    gems: [...new Set([lagnaLord, fifth, ninth])].map((p) => `${remedyOf(p).gem.split(':')[0]} (${pn(p)})`),
    day: r.day, deity: r.deity,
  };
}

export function fullAnalysis(k, now = new Date()) {
  const fn = functionalNature(k);
  const sb = shadbala(k);
  const strength = planetStrength(k, sb);
  const gems = gemPlan(k, { fn, strength, shadbala: sb }, ageAt(k, now));
  return {
    fn, strength, shadbala: sb, gems,
    houseEffects: houseEffects(k, strength, fn),
    houses: houseReport(k, strength),
    doshas: doshas(k, strength, now),
    yogas: yogas(k, strength, fn),
    karmic: karmic(k, strength),
    remedies: remedies(k, strength, fn, now, gems),
    ageYears: ageAt(k, now),
    lucky: luckyFactors(k, fn),
  };
}
