// In-depth reading: the chart's "king", planetary relationships, curses (shaap),
// and life-area reports (wealth, career, marriage, children, health ...) with
// promise, delay factors, timing and remedies. Text is bilingual through L().
import { siderealAt } from './astro.js';
import { signOf } from './kundli.js';
import { aspectsOn, aspectedSigns, remedyOf, orbOf } from './analysis.js';
import { SIGNS, SIGN_LORD, FRIENDS, PLANET_KARAKA, NATURAL_BENEFICS, NATURAL_MALEFICS, PLANET_HINDI } from './data.js';
import { CONJUNCTIONS, ASPECT_EFFECT, SHAAP, CAREER_FIELDS, SIGN_BODY, PLANET_BODY, SPOUSE_SIGN, HEALTH_ISSUES } from './reading-data.js';
import { CONJUNCTIONS_HI, ASPECT_EFFECT_HI, SHAAP_HI, CAREER_FIELDS_HI, SIGN_BODY_HI, PLANET_BODY_HI, SPOUSE_SIGN_HI, HEALTH_ISSUES_HI } from './reading-data-hi.js';
import { PLANET_KARAKA_HI } from './data-hi.js';
import { L, pn, sn, ord, house, list, tv } from './i18n.js';
import { whyInfluence, whyLordDusthana, whyLordWeak, whyLordStrong, whyLordWell, houseShort } from './explain.js';

const ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const SEVEN = ORDER.slice(0, 7);
const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12];
const YEAR = 365.2425 * 86400000;
const houseFrom = (from, sign) => ((sign - from + 12) % 12) + 1;
const plist = (arr) => list(arr.map(pn));
const relation = (a, b) => FRIENDS[a].f.includes(b) ? 'friend' : FRIENDS[a].e.includes(b) ? 'enemy' : 'neutral';
const lc = (s) => L(s.toLowerCase(), tv(s));            // "Strong" -> "strong" / "बलवान"
const career = (p) => L(CAREER_FIELDS[p], CAREER_FIELDS_HI[p]);
const body = (p) => L(PLANET_BODY[p], PLANET_BODY_HI[p]);
const signBody = (i) => L(SIGN_BODY[i], SIGN_BODY_HI[i]);
const karakaOf = (p) => L(PLANET_KARAKA[p], PLANET_KARAKA_HI[p]);

export function lordOf(k, h) { return SIGN_LORD[(k.lagna.sign + h - 1) % 12]; }
function influencers(k, sign) {
  const occ = ORDER.filter((p) => k.planets[p].sign === sign);
  const asp = aspectsOn(k, sign).filter((p) => !occ.includes(p));
  return { occ, asp, all: [...occ, ...asp] };
}

// ---------------------------------------------------------------- The King
export function kingAnalysis(k, a) {
  const king = lordOf(k, 1);
  const K = k.planets[king], st = a.strength[king];
  const weak = ORDER.filter((p) => p !== king && a.strength[p].label === 'Weak');
  const kingSees = (p) => k.planets[p].sign === K.sign || aspectedSigns(king, K.sign).includes(k.planets[p].sign);
  const lines = [];
  lines.push(L(`Your Lagna lord is <b>${king} (${PLANET_HINDI[king]})</b>. In Jyotish the Lagna lord is the King of the chart: it represents you, your body and your capacity to steer life. The other planets are ministers who carry out the King's orders.`,
    `आपके लग्नेश <b>${pn(king)}</b> हैं। ज्योतिष में लग्नेश कुंडली का राजा होता है: यह आपका, आपके शरीर का और जीवन को दिशा देने की आपकी क्षमता का प्रतिनिधि है। बाकी ग्रह मंत्री हैं जो राजा के आदेश पूरे करते हैं।`));
  const where = L(`${king} sits in the ${ord(K.house)} house in ${SIGNS[K.sign]} (${st.dignity.toLowerCase()})`, `${pn(king)} ${house(K.house)} में ${sn(K.sign)} राशि में (${tv(st.dignity)}) हैं`);
  if (st.label === 'Strong') {
    lines.push(L(`${where} and scores ${st.score}/100, so the King is <b>strong</b>. A strong King can hold the kingdom together even when some ministers are weak: setbacks are absorbed, health recovers well and you tend to get your way in the long run.`,
      `${where} और उनका बल ${st.score}/100 है, इसलिए राजा <b>बलवान</b> है। बलवान राजा कुछ मंत्रियों के कमज़ोर होने पर भी राज्य को संभाल लेता है: झटके सह लिए जाते हैं, स्वास्थ्य जल्दी सुधरता है और लंबे समय में आपकी बात बनती है।`));
  } else if (st.label === 'Moderate') {
    lines.push(L(`${where} with a strength of ${st.score}/100, so the King is <b>reasonably capable</b>: it can balance moderate trouble, but persistent weak points in the chart will need remedies to keep the kingdom stable.`,
      `${where} और बल ${st.score}/100 है, इसलिए राजा <b>ठीक-ठाक सक्षम</b> है: वह मध्यम परेशानियाँ संतुलित कर सकता है, पर कुंडली के लगातार कमज़ोर बिंदुओं के लिए उपाय ज़रूरी होंगे।`));
  } else {
    lines.push(L(`${where} and scores only ${st.score}/100, so the King itself is <b>weak</b>. This is the first priority: when the King is strengthened, every other part of the chart works better. See the ${king} remedies below.`,
      `${where} और बल केवल ${st.score}/100 है, इसलिए राजा स्वयं <b>निर्बल</b> है। यही पहली प्राथमिकता है: राजा मज़बूत हो तो कुंडली का हर भाग बेहतर काम करता है। नीचे ${pn(king)} के उपाय देखें।`));
  }
  if (KENDRA.includes(K.house) || TRIKONA.includes(K.house)) {
    const kind = K.house === 1 ? L('kendra and trikona', 'केंद्र और त्रिकोण') : KENDRA.includes(K.house) ? L('kendra (pillar)', 'केंद्र (स्तंभ)') : L('trikona (house of fortune)', 'त्रिकोण (भाग्य का भाव)');
    lines.push(L(`Placed in a ${kind} house, the King is on its throne and can act effectively.`, `${kind} भाव में होने से राजा अपने सिंहासन पर है और प्रभावी ढंग से काम कर सकता है।`));
  }
  if (DUSTHANA.includes(K.house)) {
    const fight = { 6: L('obstacles, competition and health issues', 'बाधाओं, प्रतियोगिता और स्वास्थ्य समस्याओं'), 8: L('sudden events and hidden problems', 'अचानक घटनाओं और छिपी समस्याओं'), 12: L('losses, expenses or isolation', 'हानि, ख़र्च या अकेलेपन') }[K.house];
    const gift = { 6: L('it also gives the grit to defeat rivals', 'यह विरोधियों को हराने का दम भी देता है'), 8: L('it gives depth and research ability', 'यह गहराई और शोध क्षमता देता है'), 12: L('it favours foreign lands and spirituality', 'यह विदेश और आध्यात्म के लिए अनुकूल है') }[K.house];
    lines.push(L(`Being in the ${ord(K.house)} house (a dusthana), the King spends energy fighting ${fight}; results come with more effort, though ${gift}.`,
      `${house(K.house)} (दुःस्थान) में होने से राजा की ऊर्जा ${fight} से लड़ने में लगती है; फल अधिक प्रयास से मिलते हैं, हालाँकि ${gift}।`));
  }
  if (weak.length) {
    const helped = weak.filter(kingSees);
    const enemies = weak.filter((p) => relation(king, p) === 'enemy');
    lines.push(L(`Weaker ministers: ${list(weak)}. `, `कमज़ोर मंत्री: ${plist(weak)}। `) +
      (helped.length ? L(`The King directly oversees ${list(helped)} (by conjunction or aspect), which partly protects ${helped.length > 1 ? 'them' : 'it'}. `, `राजा ${plist(helped)} पर सीधे नज़र रखता है (युति या दृष्टि से), जिससे उनकी कुछ रक्षा होती है। `) : '') +
      (enemies.length
        ? L(`${list(enemies)} ${enemies.length > 1 ? 'are natural enemies' : 'is a natural enemy'} of ${king}, so the King cannot easily balance ${enemies.length > 1 ? 'them' : 'it'} and remedies matter more there.`, `${plist(enemies)} ${pn(king)} के स्वाभाविक शत्रु हैं, इसलिए राजा उन्हें आसानी से संतुलित नहीं कर सकता और वहाँ उपाय अधिक ज़रूरी हैं।`)
        : L(`None of them is hostile to ${king}, so a stronger King can compensate for them.`, `इनमें से कोई ${pn(king)} का शत्रु नहीं है, इसलिए मज़बूत राजा इनकी कमी पूरी कर सकता है।`)));
  }
  const lagInf = influencers(k, k.lagna.sign);
  const ben = lagInf.all.filter((p) => NATURAL_BENEFICS.includes(p)), mal = lagInf.all.filter((p) => NATURAL_MALEFICS.includes(p));
  if (ben.length || mal.length) {
    const effect = ben.length > mal.length ? L('adds protection and good character', 'रक्षा और अच्छा चरित्र देता है') : ben.length === mal.length ? L('gives a mix of protection and struggle', 'रक्षा और संघर्ष दोनों देता है') : L('makes life demanding but builds resilience', 'जीवन को कठिन पर व्यक्ति को मज़बूत बनाता है');
    lines.push(L(`The Lagna itself is ${ben.length ? `blessed by ${list(ben)}` : ''}${ben.length && mal.length ? ' and ' : ''}${mal.length ? `pressured by ${list(mal)}` : ''}, which ${effect}.`,
      `लग्न पर ${ben.length ? `${plist(ben)} का आशीर्वाद` : ''}${ben.length && mal.length ? ' और ' : ''}${mal.length ? `${plist(mal)} का दबाव` : ''} है, जो ${effect}।`));
  }
  // Queen (Moon) and soul (Sun)
  const M = a.strength.Moon, S = a.strength.Sun;
  lines.push(L(`The Moon (mind) is ${lc(M.label)} (${M.score}) and the Sun (soul and confidence) is ${lc(S.label)} (${S.score}). `, `चंद्रमा (मन) ${tv(M.label)} (${M.score}) और सूर्य (आत्मा व आत्मविश्वास) ${tv(S.label)} (${S.score}) हैं। `) +
    (M.label === 'Weak' ? L('A weak Moon makes the mind restless even when circumstances are good, so meditation and Chandra remedies are valuable. ', 'कमज़ोर चंद्रमा अच्छी परिस्थितियों में भी मन को बेचैन रखता है, इसलिए ध्यान और चंद्र के उपाय उपयोगी हैं। ') : '') +
    (S.label === 'Weak' ? L('A weak Sun can reduce confidence and recognition; Surya Arghya helps.', 'कमज़ोर सूर्य आत्मविश्वास और पहचान घटा सकता है; सूर्य अर्घ्य मदद करता है।') : ''));
  return { king, lines };
}

// ---------------------------------------------------------------- Relationships
export function relationships(k) {
  const conj = [];
  for (let i = 0; i < ORDER.length; i++) for (let j = i + 1; j < ORDER.length; j++) {
    const p = ORDER[i], q = ORDER[j];
    if (k.planets[p].sign !== k.planets[q].sign || !CONJUNCTIONS[`${p}-${q}`]) continue;
    const h = k.planets[p].house;
    const close = Math.abs(k.planets[p].lon - k.planets[q].lon);
    conj.push({ pair: [p, q], house: h, orb: Math.min(close, 360 - close), text: L(CONJUNCTIONS, CONJUNCTIONS_HI)[`${p}-${q}`] });
  }
  const aspects = [];
  for (const t of ORDER) {
    const tSign = k.planets[t].sign;
    for (const s of ORDER) {
      if (s === t || k.planets[s].sign === tSign) continue;
      if (!aspectedSigns(s, k.planets[s].sign).includes(tSign)) continue;
      if ((s === 'Rahu' && t === 'Ketu') || (s === 'Ketu' && t === 'Rahu')) continue;
      const important = ['Jupiter', 'Saturn', 'Mars'].includes(s) || ['Moon', 'Sun'].includes(t);
      if (!important) continue;
      aspects.push({ from: s, to: t, text: L(ASPECT_EFFECT, ASPECT_EFFECT_HI)[s](t) });
    }
  }
  return { conj, aspects };
}

// ---------------------------------------------------------------- Curses (shaap)
export function curses(k) {
  const P = k.planets;
  const out = [];
  const l5 = lordOf(k, 5), l9 = lordOf(k, 9);
  const afflictors = ['Saturn', 'Rahu', 'Ketu', 'Mars'];
  const T = L(SHAAP, SHAAP_HI);
  for (const kar of SEVEN) {
    const with_ = afflictors.filter((m) => m !== kar && P[m].sign === P[kar].sign);
    if (!with_.length) continue;
    const link = [];
    if ([5, 9].includes(P[kar].house)) link.push(L(`placed in the ${ord(P[kar].house)} house`, `${house(P[kar].house)} में स्थित`));
    if (kar === l5) link.push(L('lord of the 5th house', 'पाँचवें भाव के स्वामी'));
    if (kar === l9) link.push(L('lord of the 9th house', 'नौवें भाव के स्वामी'));
    const special = kar === 'Mars' && with_.includes('Ketu');
    // Planets more than 15 degrees apart in the sign touch only lightly, so the sign of a shaap is mild.
    const wide = with_.every((m) => orbOf(k, kar, m) > 15);
    if (!link.length && !special && with_.length < 2) continue;
    const two = karakaOf(kar).split(/,\s*/).slice(0, 2);
    out.push({
      ...T[kar], karaka: kar, progeny: P[kar].house === 5 || kar === l5,
      strength: wide ? 'Mild indication' : link.length && with_.length > 1 ? 'Strong indication' : link.length || special ? 'Clear indication' : 'Mild indication',
      why: L(`${kar} (karaka of ${two.join(' and ')}) is afflicted by ${list(with_)}${link.length ? `, and it is ${list(link)}` : ''}.`,
        `${pn(kar)} (${two.join(' और ')} के कारक) ${plist(with_)} से पीड़ित हैं${link.length ? `, और ${list(link)} हैं` : ''}।`),
    });
  }
  // Sarpa shaap: Rahu in 5th, or with the 5th lord
  if (P.Rahu.house === 5 || P.Rahu.sign === P[l5].sign) {
    out.push({ ...T.Rahu, karaka: 'Rahu', progeny: true, strength: P.Rahu.house === 5 ? 'Clear indication' : 'Mild indication',
      why: P.Rahu.house === 5 ? L('Rahu occupies the 5th house of progeny and past-life merit.', 'राहु संतान और पूर्व पुण्य के पाँचवें भाव में हैं।') : L(`Rahu is conjunct the 5th lord ${l5}.`, `राहु पंचमेश ${pn(l5)} के साथ हैं।`) });
  }
  return out;
}

// ---------------------------------------------------------------- Timing
// How strongly a period lord brings a matter: 1 if it signifies it, 0.9 if it is Rahu or Ketu
// acting for the lord of its sign (BPHS: the nodes give the results of their dispositor), else 0.
export const nodeLord = (k, p) => (p === 'Rahu' || p === 'Ketu' ? SIGN_LORD[k.planets[p].sign] : null);
export const actsFor = (k, sigs, p) => (!sigs.includes(p) && sigs.includes(nodeLord(k, p)) ? nodeLord(k, p) : null);
export const lordWeight = (k, sigs, p) => (sigs.includes(p) ? 1 : actsFor(k, sigs, p) ? 0.9 : 0);
// Score of a Mahadasha-Antardasha pair for a matter; 0 when the pair does not bring it.
export function periodScore(k, sigs, maha, antar) {
  const m = lordWeight(k, sigs, maha), s = lordWeight(k, sigs, antar);
  return s > 0 || (m === 1 && sigs.indexOf(maha) < 2) ? m + 1.2 * s : 0;
}

// Upcoming dasha periods (maha / antar) whose lords signify an area.
export function timingWindows(k, sigs, now = new Date(), years = 25, limit = 5) {
  const out = [];
  const end = now.getTime() + years * YEAR;
  for (const m of k.dasha.maha) {
    if (m.end < now || m.start.getTime() > end) continue;
    for (const s of m.sub) {
      if (s.end < now || s.start.getTime() > end) continue;
      const score = periodScore(k, sigs, m.lord, s.lord);
      if (score) out.push({ maha: m.lord, antar: s.lord, start: s.start < now ? now : s.start, end: s.end, score });
    }
  }
  return out.sort((x, y) => y.score - x.score || x.start - y.start).slice(0, limit).sort((x, y) => x.start - y.start);
}

// Jupiter + Saturn double transit over a house (from Lagna or Moon) or its lord.
export function doubleTransit(k, house, from = new Date(), years = 12) {
  const targetSigns = [(k.lagna.sign + house - 1) % 12, (k.planets.Moon.sign + house - 1) % 12];
  const lordSign = k.planets[lordOf(k, house)].sign;
  const touches = (planet, sign) => sign === targetSigns[0] || sign === lordSign || aspectedSigns(planet, sign).includes(targetSigns[0]) || aspectedSigns(planet, sign).includes(lordSign);
  const windows = [];
  let cur = null;
  const step = 30 * 86400000;
  for (let t = from.getTime(); t < from.getTime() + years * 365.25 * 86400000; t += step) {
    const d = new Date(t);
    const j = signOf(siderealAt('Jupiter', d)), s = signOf(siderealAt('Saturn', d));
    const on = touches('Jupiter', j) && touches('Saturn', s);
    if (on && !cur) cur = { start: d };
    if (!on && cur) { cur.end = d; windows.push(cur); cur = null; }
  }
  if (cur) { cur.end = new Date(from.getTime() + years * 365.25 * 86400000); windows.push(cur); }
  return windows.filter((w) => w.end - w.start > 50 * 86400000);
}

// ---------------------------------------------------------------- Life areas
function scoreArea(a, houses, karakas, extra = 0) {
  const hs = houses.map((h) => a.houses[h - 1].score);
  const ks = karakas.map((p) => a.strength[p].score);
  const s = Math.round(0.65 * avg(hs) + 0.35 * avg(ks) + extra);
  return Math.max(5, Math.min(95, s));
}
const avg = (x) => x.reduce((s, v) => s + v, 0) / (x.length || 1);
const verdict = (s) => s >= 66 ? 'Excellent promise' : s >= 56 ? 'Good promise' : s >= 46 ? 'Average, effort-based' : 'Needs support';

function weakRemedies(a, planets) {
  return [...new Set(planets)].filter((p) => a.strength[p] && a.strength[p].score < 55).map((p) => {
    const r = remedyOf(p);
    const gem = ['Benefic', 'Yogakaraka'].includes(a.fn[p].nature);
    return L(`Strengthen ${p}: ${r.beej} (${r.count.toLocaleString()} japa), ${r.daan[0].toLowerCase() + r.daan.slice(1)}${gem ? `; ${r.gem.split(':')[0]} may suit after consultation` : ''}.`,
      `${pn(p)} को मज़बूत करें: ${r.beej} (${r.count.toLocaleString('hi-IN')} जप), ${r.daan}${gem ? `; सलाह के बाद ${r.gem.split(':')[0]} उपयुक्त हो सकता है` : ''}।`);
  });
}

// Supporting / challenging factors for a house, each with a plain-language "why".
// Items: { t, why, planet, house, kind: 'occ' | 'asp' | 'lord', sub: 'dus' | 'weak' for a challenged lord }
function afflictionNotes(k, a, h) {
  const sign = (k.lagna.sign + h - 1) % 12;
  const { occ, asp } = influencers(k, sign);
  const notes = { plus: [], minus: [] };
  // Classical rules (BPHS, Phaladeepika): natural malefics harm the house they sit in or aspect,
  // except (a) in the upachaya houses 3, 6 and 11 (and the 10th for Sun and Mars), where they
  // give courage, victory over enemies and gains, and (b) in or on their own or exaltation sign,
  // where they protect the house. A Moon close to the Sun (waning, little light) acts as a malefic.
  const darkMoon = Math.abs(((k.planets.Moon.lon - k.planets.Sun.lon + 540) % 360) - 180) < 72;
  const malefic = (p) => NATURAL_MALEFICS.includes(p) || (p === 'Moon' && darkMoon);
  const protects = (p) => SIGN_LORD[sign] === p || ['Exalted', 'Moolatrikona'].includes(a.strength[p].dignity) && k.planets[p].sign === sign;
  const upachaya = (p) => [3, 6, 11].includes(h) || (h === 10 && ['Sun', 'Mars'].includes(p));
  const whyUpa = (p) => L(`Harsh planets are good in the 3rd, 6th and 11th houses (upachaya, "houses of growth"): there ${p} gives courage, beats rivals and brings gains for ${houseShort(h)}.`,
    `कठोर ग्रह तीसरे, छठे और ग्यारहवें भाव (उपचय, "वृद्धि के भाव") में शुभ होते हैं: वहाँ ${pn(p)} ${houseShort(h)} के लिए साहस, विरोधियों पर जीत और लाभ देते हैं।`);
  const whyOwn = (p) => L(`${p} is in its own or exaltation sign here, so it protects ${houseShort(h)} instead of harming it.`, `${pn(p)} यहाँ अपनी या उच्च राशि में हैं, इसलिए ${houseShort(h)} की रक्षा करते हैं, हानि नहीं।`);
  for (const p of occ) {
    const t = L(`${p} in the ${ord(h)} house`, `${house(h)} में ${pn(p)}`);
    if (!malefic(p)) notes.plus.push({ t, why: whyInfluence(p, h), planet: p, kind: 'occ' });
    else if (upachaya(p)) notes.plus.push({ t: t + L(' (good: house of growth)', ' (शुभ: वृद्धि का भाव)'), why: whyUpa(p), planet: p, kind: 'occ' });
    else if (protects(p)) notes.plus.push({ t: t + L(' (own or exaltation sign)', ' (स्वराशि या उच्च)'), why: whyOwn(p), planet: p, kind: 'occ' });
    else notes.minus.push({ t, why: whyInfluence(p, h), planet: p, kind: 'occ' });
  }
  for (const p of asp) {
    const t = L(`${p} aspects the ${ord(h)} house`, `${house(h)} पर ${pn(p)} की दृष्टि`);
    if (p === 'Jupiter' || (p === 'Venus' && a.strength.Venus.score >= 50) || (p === 'Mercury' && a.strength.Mercury.score >= 50)) notes.plus.push({ t, why: whyInfluence(p, h), planet: p, kind: 'asp' });
    if (['Saturn', 'Mars', 'Rahu'].includes(p)) {
      if (SIGN_LORD[sign] === p) notes.plus.push({ t: t + L(' (its own sign)', ' (अपनी राशि पर)'), why: L(`${p} looks at its own sign, which protects ${houseShort(h)}.`, `${pn(p)} अपनी ही राशि को देखते हैं, जिससे ${houseShort(h)} की रक्षा होती है।`), planet: p, kind: 'asp' });
      else if (![3, 6, 11].includes(h)) notes.minus.push({ t, why: whyInfluence(p, h), planet: p, kind: 'asp' });
    }
  }
  const lord = lordOf(k, h), LP = k.planets[lord];
  const lordName = L(`${ord(h)} lord ${lord}`, `${ord(h)} भाव के स्वामी ${pn(lord)}`);
  if (LP.house === h) notes.plus.push({ t: L(`${lordName} is in its own house`, `${lordName} अपने ही भाव में हैं`), why: L(`A lord sitting in its own house guards it, so ${houseShort(h)} is well protected.`, `अपने ही भाव में बैठा स्वामी उसकी रक्षा करता है, इसलिए ${houseShort(h)} सुरक्षित रहते हैं।`), planet: lord, kind: 'lord' });
  else if (KENDRA.includes(LP.house) || TRIKONA.includes(LP.house) || [2, 11].includes(LP.house)) notes.plus.push({ t: L(`${lordName} is well placed in the ${ord(LP.house)}`, `${lordName} ${house(LP.house)} में अच्छी स्थिति में हैं`), why: whyLordWell(h), planet: lord, kind: 'lord' });
  if (DUSTHANA.includes(LP.house) && !DUSTHANA.includes(h)) notes.minus.push({ t: L(`${lordName} is in the ${ord(LP.house)} house (dusthana)`, `${lordName} ${house(LP.house)} (दुःस्थान) में हैं`), why: whyLordDusthana(h, LP.house), planet: lord, kind: 'lord', sub: 'dus' });
  if (a.strength[lord].label === 'Strong') notes.plus.push({ t: L(`${lordName} is strong (${a.strength[lord].dignity.toLowerCase()})`, `${lordName} बलवान हैं (${tv(a.strength[lord].dignity)})`), why: whyLordStrong(h), planet: lord, kind: 'lord' });
  if (a.strength[lord].label === 'Weak') {
    const neg = a.strength[lord].neg.slice(0, 2);
    notes.minus.push({ t: L(`${lordName} is weak`, `${lordName} निर्बल हैं`) + (neg.length ? ` (${neg.join('; ')})` : ''), why: whyLordWeak(h), planet: lord, kind: 'lord', sub: 'weak' });
  }
  for (const x of [...notes.plus, ...notes.minus]) x.house = h;
  return notes;
}
const tag = (prefix) => (n) => ({ ...n, t: prefix + n.t });

function significators(k, houses, karakas) {
  const s = [];
  for (const h of houses) {
    s.push(lordOf(k, h));
    const sign = (k.lagna.sign + h - 1) % 12;
    for (const p of ORDER) if (k.planets[p].sign === sign) s.push(p);
  }
  return [...new Set([...s, ...karakas])];
}

export function lifeAreas(k, a, now = new Date(), status = {}) {
  const P = k.planets, S = a.strength;
  const gender = (k.input.gender || '').toLowerCase();
  const age = (now - k.input.birthUtc) / YEAR;
  const areas = [];
  const has = (key) => a.yogas.some((y) => y.key.startsWith(key));
  const saturnOn = (sign) => P.Saturn.sign === sign || aspectedSigns('Saturn', P.Saturn.sign).includes(sign);
  const hs = (h) => (k.lagna.sign + h - 1) % 12;   // sign of house h

  // ---- Wealth
  {
    const n2 = afflictionNotes(k, a, 2), n11 = afflictionNotes(k, a, 11);
    const dhana = a.yogas.filter((y) => /Dhana|Lakshmi|Chandra-Mangal|Durudhara|Sunapha|Vipareeta/.test(y.key));
    const score = scoreArea(a, [2, 11, 9], ['Jupiter'], dhana.length * 4);
    const delays = [];
    if (saturnOn(hs(2)) || saturnOn(hs(11))) delays.push(L('Saturn influences the 2nd/11th houses: wealth accumulates slowly and steadily.', 'दूसरे (धन) या ग्यारहवें (आय) भाव पर शनि का प्रभाव: धन धीरे-धीरे पर स्थिर रूप से जुड़ता है।'));
    if (P[lordOf(k, 11)].house === 12 || P[lordOf(k, 2)].house === 12) delays.push(L('A wealth lord sits in the 12th: income tends to flow out as expenses or foreign spending; disciplined saving is essential.', 'धन भाव का स्वामी बारहवें भाव में: आय ख़र्च या विदेश पर ख़र्च के रूप में बह जाती है; अनुशासित बचत ज़रूरी है।'));
    if (P.Rahu.house === 2) delays.push(L('Rahu in the 2nd: irregular income and risky financial decisions; avoid speculation and loans.', 'दूसरे भाव में राहु: अनियमित आय और जोखिम भरे आर्थिक निर्णय; सट्टे और कर्ज़ से बचें।'));
    if (P.Rahu.house === 11) n11.plus.push({ t: L('Rahu in the 11th: large and sometimes sudden gains through networks or foreign sources', 'ग्यारहवें भाव में राहु: नेटवर्क या विदेशी स्रोतों से बड़े और कभी-कभी अचानक लाभ'), why: L('Rahu is hungry for more; in the house of gains this hunger turns into big income.', 'राहु को हमेशा अधिक चाहिए; लाभ के भाव में यह भूख बड़ी आय में बदल जाती है।') });
    const sigs = significators(k, [2, 11], ['Jupiter']);
    const yn = [...new Set(dhana.map((y) => y.name))];
    areas.push({
      id: 'wealth', houses: [2, 11], karakas: ['Jupiter'], icon: '💰', title: L('Wealth & finances', 'धन और आर्थिक स्थिति'), score, verdict: verdict(score),
      summary: L(`Your money houses are the 2nd (${SIGNS[hs(2)]}, savings and family wealth) and the 11th (${SIGNS[hs(11)]}, income and gains), with Jupiter as the natural significator of wealth. ${dhana.length ? `Wealth yogas present: ${list(yn)}.` : 'No major dhana yoga is formed, so wealth comes mainly through steady effort.'}`,
        `आपके धन भाव दूसरा (${sn(hs(2))}, बचत और पारिवारिक धन) और ग्यारहवाँ (${sn(hs(11))}, आय और लाभ) हैं, और गुरु धन के स्वाभाविक कारक हैं। ${dhana.length ? `धन योग उपस्थित: ${list(yn)}।` : 'कोई बड़ा धन योग नहीं बनता, इसलिए धन मुख्य रूप से लगातार मेहनत से आता है।'}`),
      plus: [...n2.plus, ...n11.plus], minus: [...n2.minus, ...n11.minus], delays,
      sigs: sigs, timing: timingWindows(k, sigs, now),
      remedies: [...weakRemedies(a, [lordOf(k, 2), lordOf(k, 11), 'Jupiter']), L('Keep the north (Kuber) side of home clean; donate a share of income regularly (dashamsha daan); Shri Suktam on Fridays.', 'घर की उत्तर दिशा (कुबेर) साफ़ रखें; आय का एक हिस्सा नियमित दान करें (दशांश दान); शुक्रवार को श्री सूक्त।')],
    });
  }

  // ---- Career
  {
    const n10 = afflictionNotes(k, a, 10);
    const tenth = hs(10);
    const infl = [...new Set([...influencers(k, tenth).all, lordOf(k, 10)])];
    const seven = SEVEN.slice().sort((x, y) => P[y].deg - P[x].deg);
    const amk = seven[1];
    const d10L = k.lagna.vargas.D10, d10lord = SIGN_LORD[(d10L + 9) % 12];
    const score = scoreArea(a, [10, 1, 11], ['Sun', 'Saturn'], has('Raja Yoga') ? 6 : 0);
    const delays = [];
    const l10 = lordOf(k, 10);
    if (saturnOn(tenth)) delays.push(L('Saturn influences the 10th house: the career rises slowly, with periods of stagnation, but becomes very stable and authoritative later.', 'शनि का दसवें भाव पर प्रभाव: करियर धीरे बढ़ता है, बीच में ठहराव आते हैं, पर बाद में बहुत स्थिर और प्रभावशाली बनता है।'));
    if (DUSTHANA.includes(P[l10].house)) delays.push(L(`10th lord ${l10} in the ${ord(P[l10].house)}: early job changes or obstacles with superiors; service, competitive or research work suits better.`, `दशमेश ${pn(l10)} ${house(P[l10].house)} में: शुरुआत में नौकरी बदलना या वरिष्ठों से बाधाएँ; सेवा, प्रतियोगी या शोध कार्य बेहतर रहते हैं।`));
    if (P.Rahu.house === 10 || P.Ketu.house === 10) { const n = P.Rahu.house === 10 ? 'Rahu' : 'Ketu'; delays.push(L(`${n} in the 10th: an unconventional career path with sudden rises and falls; reputation must be guarded.`, `दसवें भाव में ${pn(n)}: अपरंपरागत करियर, अचानक उन्नति और गिरावट; प्रतिष्ठा की रक्षा करें।`)); }
    areas.push({
      id: 'career', houses: [10], karakas: ['Sun', 'Saturn'], icon: '💼', title: L('Career & profession', 'करियर और व्यवसाय'), fields: infl.map(career).slice(0, 3), score, verdict: verdict(score),
      summary: L(`The 10th house is ${SIGNS[tenth]} ruled by ${l10}, which sits in the ${ord(P[l10].house)} house. Planets shaping your work: ${list(infl)}. Suitable fields: ${infl.map(career).slice(0, 3).join('; ')}. Your Amatyakaraka (Jaimini career significator) is ${amk}, pointing to ${career(amk)}. In the D10 career chart the Lagna is ${SIGNS[d10L]} and its 10th lord is ${d10lord}.`,
        `दसवाँ भाव ${sn(tenth)} राशि है, जिसके स्वामी ${pn(l10)} ${house(P[l10].house)} में हैं। आपके काम को आकार देने वाले ग्रह: ${plist(infl)}। उपयुक्त क्षेत्र: ${infl.map(career).slice(0, 3).join('; ')}। आपके अमात्यकारक (जैमिनी करियर कारक) ${pn(amk)} हैं, जो ${career(amk)} की ओर संकेत करते हैं। D10 करियर कुंडली में लग्न ${sn(d10L)} है और उसके दशमेश ${pn(d10lord)} हैं।`),
      plus: n10.plus, minus: n10.minus, delays,
      sigs: significators(k, [10], [amk, 'Sun']), timing: timingWindows(k, significators(k, [10], [amk, 'Sun']), now),
      remedies: [...weakRemedies(a, [l10, 'Sun', 'Saturn']), L('Offer water to the Sun every morning, be punctual and keep promises at work (Saturn rewards integrity), help subordinates.', 'हर सुबह सूर्य को जल चढ़ाएँ, काम पर समय के पाबंद रहें और वादे निभाएँ (शनि ईमानदारी का फल देते हैं), अधीनस्थों की मदद करें।')],
    });
  }

  // ---- Marriage
  {
    const karaka = gender === 'female' ? 'Jupiter' : 'Venus';
    const seventh = hs(7);
    const l7 = lordOf(k, 7);
    const n7 = afflictionNotes(k, a, 7);
    const delays = [];
    let delayScore = 0;
    if (saturnOn(seventh)) { delays.push(L('Saturn aspects or occupies the 7th house: marriage may happen later or after some obstacles; the partner may be mature or older.', 'शनि सातवें भाव में हैं या उसे देखते हैं: विवाह देर से या कुछ बाधाओं के बाद होता है; साथी परिपक्व या उम्र में बड़ा हो सकता है।') + (l7 === 'Saturn' ? L(' As Saturn is also the 7th lord, the marriage is stable and loyal once formed.', ' शनि स्वयं सप्तमेश हैं, इसलिए एक बार विवाह होने पर वह स्थिर और वफ़ादार रहता है।') : '')); delayScore += 2; }
    if (l7 !== 'Saturn' && saturnOn(P[l7].sign)) { delays.push(L(`Saturn influences the 7th lord ${l7}: commitment takes time, families or circumstances slow things down.`, `शनि सप्तमेश ${pn(l7)} को प्रभावित करते हैं: प्रतिबद्धता में समय लगता है, परिवार या परिस्थितियाँ चीज़ें धीमी करती हैं।`)); delayScore += 1; }
    if (saturnOn(P[karaka].sign) && karaka !== 'Saturn') { delays.push(L(`Saturn influences ${karaka}, the marriage significator: emotional caution delays decisions.`, `शनि विवाह कारक ${pn(karaka)} को प्रभावित करते हैं: भावनात्मक सतर्कता निर्णयों में देरी करती है।`)); delayScore += 1; }
    if (P.Moon.sign === P.Saturn.sign) { delays.push(L('Moon with Saturn (Punarphoo dosha): repeated postponements or changes of mind around marriage dates.', 'चंद्र के साथ शनि (पुनर्फू दोष): विवाह की तिथियों में बार-बार टालना या मन बदलना।')); delayScore += 1.5; }
    if (DUSTHANA.includes(P[l7].house)) { delays.push(L(`7th lord ${l7} is in the ${ord(P[l7].house)} house: obstacles, misunderstandings or a delay before a stable marriage.`, `सप्तमेश ${pn(l7)} ${house(P[l7].house)} में हैं: स्थिर विवाह से पहले बाधाएँ, गलतफ़हमियाँ या देरी।`)); delayScore += 1.5; }
    if ([1, 7].includes(P.Rahu.house)) { delays.push(L('Rahu–Ketu fall across the 1st/7th axis: unconventional match (different background or love marriage), with uncertainty before settling.', 'राहु-केतु पहले और सातवें भाव की धुरी पर: अपरंपरागत रिश्ता (अलग पृष्ठभूमि या प्रेम विवाह), तय होने से पहले अनिश्चितता।')); delayScore += 1; }
    const mangal = a.doshas.find((d) => d.key === 'mangal' && d.present);
    if (mangal && !/cancel/i.test(mangal.severity)) { delays.push(L(`Mangal dosha (${mangal.severity}): matching with a partner having a similar Mars placement is advised; heat and arguments must be managed.`, `मंगल दोष (${tv(mangal.severity)}): ऐसे साथी से मिलान की सलाह है जिसका मंगल भी ऐसा ही हो; गर्मी और बहस को संभालना होगा।`)); delayScore += 1; }
    if (S[karaka].combust || S[karaka].dignity === 'Debilitated') { delays.push(L(`${karaka} is ${S[karaka].combust ? 'combust' : 'debilitated'}: satisfaction in marriage needs conscious effort.`, `${pn(karaka)} ${S[karaka].combust ? 'अस्त' : 'नीच'} हैं: विवाह में संतोष के लिए सजग प्रयास चाहिए।`)); delayScore += 1; }
    if (P.Sun.house === 7) { delays.push(L('Sun in the 7th: ego clashes with the partner; marriage may come a little later.', 'सातवें भाव में सूर्य: साथी से अहं का टकराव; विवाह थोड़ा देर से हो सकता है।')); delayScore += 0.5; }
    const timingLabel = delayScore >= 4 ? L('Significant delay possible', 'काफ़ी देरी संभव') : delayScore >= 2 ? L('Some delay possible', 'कुछ देरी संभव') : L('No major delay shown', 'बड़ी देरी के संकेत नहीं');
    const d9L = k.lagna.vargas.D9, d9l7 = SIGN_LORD[(d9L + 6) % 12];
    const d9karaka = P[karaka].vargas.D9;
    const score = scoreArea(a, [7, 2, 11], [karaka, l7], -delayScore * 2);
    const occ7 = influencers(k, seventh).occ;
    const spouse = L(`The 7th sign ${SIGNS[seventh]} describes a partner who is ${SPOUSE_SIGN[seventh]}${occ7.length ? `, coloured by ${list(occ7)} in the 7th` : ''}.`,
      `सातवीं राशि ${sn(seventh)} ऐसे साथी का संकेत देती है जो ${SPOUSE_SIGN_HI[seventh]} हो${occ7.length ? `, और सातवें भाव में ${plist(occ7)} का रंग भी` : ''}।`);
    const sigs = significators(k, [7], [karaka, SIGN_LORD[d9L]]);
    const futureFrom = new Date(Math.max(now.getTime(), k.input.birthUtc.getTime() + 20 * YEAR));
    const who = gender === 'female' ? L('husband', 'पति') : gender === 'male' ? L('wife', 'पत्नी') : L('spouse', 'जीवनसाथी');
    areas.push({
      id: 'marriage', houses: [7], karakas: [karaka], icon: '💍', spouse, title: L('Marriage & relationships', 'विवाह और संबंध'), score, verdict: verdict(score), badge: age > 32 || (status.married && status.married.has) ? '' : timingLabel, delayScore,
      note: age > 32 ? L('If you are already married, these periods show when relationship matters (harmony, family events, the partner\'s fortunes) come to the fore.', 'यदि आप विवाहित हैं, तो ये समय बताते हैं कि कब संबंधों के विषय (सामंजस्य, पारिवारिक आयोजन, साथी का भाग्य) प्रमुख होंगे।') : '',
      summary: spouse + ' ' + L(`The 7th lord ${l7} is in the ${ord(P[l7].house)} house and is ${lc(S[l7].label)}; ${karaka}, the significator of the ${who}, is ${lc(S[karaka].label)} in ${SIGNS[P[karaka].sign]}. In the Navamsa (D9) the Lagna is ${SIGNS[d9L]}, its 7th lord is ${d9l7}, and ${karaka} falls in ${SIGNS[d9karaka]}${d9karaka === P[karaka].sign ? ' (vargottama, very supportive)' : ''}.${gender ? '' : ' (Select gender for a more specific karaka.)'}`,
        `सप्तमेश ${pn(l7)} ${house(P[l7].house)} में ${tv(S[l7].label)} हैं; ${who} के कारक ${pn(karaka)} ${sn(P[karaka].sign)} में ${tv(S[karaka].label)} हैं। नवांश (D9) में लग्न ${sn(d9L)} है, उसके सप्तमेश ${pn(d9l7)} हैं, और ${pn(karaka)} ${sn(d9karaka)} में हैं${d9karaka === P[karaka].sign ? ' (वर्गोत्तम, बहुत सहायक)' : ''}।${gender ? '' : ' (अधिक सटीक कारक के लिए लिंग चुनें।)'}`),
      plus: n7.plus, minus: n7.minus, delays: delays.length ? delays : [L('No major delaying factor: marriage should happen in normal course when a supporting dasha runs.', 'कोई बड़ा देरी वाला कारक नहीं: सहायक दशा आने पर विवाह सामान्य रूप से होना चाहिए।')],
      sigs: sigs, timing: timingWindows(k, sigs, futureFrom, 20),
      transits: age < 60 ? doubleTransit(k, 7, futureFrom, 10).slice(0, 4) : [],
      remedies: [
        ...weakRemedies(a, [l7, karaka]),
        gender === 'female' ? L('Fast on 16 Thursdays in a row (see the Jupiter fasting plan under remedies) and chant the Guru mantra; offer yellow flowers to Lord Vishnu; Katyayani mantra for timely marriage.', 'लगातार 16 गुरुवार का व्रत (विधि नीचे गुरु के उपाय में) और गुरु मंत्र; भगवान विष्णु को पीले फूल अर्पित करें; समय पर विवाह के लिए कात्यायनी मंत्र।') : L('Friday Lakshmi puja, respect towards women, Venus mantra; Shiva-Parvati puja for harmony.', 'शुक्रवार को लक्ष्मी पूजा, स्त्रियों का सम्मान, शुक्र मंत्र; सामंजस्य के लिए शिव-पार्वती पूजा।'),
        ...(delayScore >= 2 ? [L('For delay caused by Saturn: Shani mantra on Saturdays, donate black sesame and oil; Parvati Swayamvara mantra (for women) or Gauri-Shankar worship.', 'शनि से देरी के लिए: शनिवार को शनि मंत्र, काले तिल और तेल का दान; पार्वती स्वयंवर मंत्र (स्त्रियों के लिए) या गौरी-शंकर पूजा।')] : []),
        ...(mangal && !/cancel/i.test(mangal.severity) ? [L('For Mangal dosha: Mangal shanti puja and Hanuman Chalisa on Tuesdays.', 'मंगल दोष के लिए: मंगल शांति पूजा और मंगलवार को हनुमान चालीसा।')] : []),
      ],
    });
  }

  // ---- Children
  {
    const n5 = afflictionNotes(k, a, 5);
    const delays = [];
    const l5 = lordOf(k, 5);
    if (saturnOn(hs(5))) delays.push(L('Saturn influences the 5th house: children may come later or after medical support; patience is advised.', 'शनि का पाँचवें भाव पर प्रभाव: संतान देर से या चिकित्सा सहायता के बाद हो सकती है; धैर्य रखें।'));
    if (P.Rahu.house === 5 || P.Ketu.house === 5) { const n = P.Rahu.house === 5 ? 'Rahu' : 'Ketu'; delays.push(L(`${n} in the 5th: anxieties or unusual circumstances around conception; Sarpa-related remedies are traditionally prescribed.`, `पाँचवें भाव में ${pn(n)}: गर्भधारण को लेकर चिंता या असामान्य परिस्थितियाँ; परंपरा में सर्प-संबंधी उपाय बताए जाते हैं।`)); }
    if (S.Jupiter.label === 'Weak') delays.push(L('Jupiter (putra karaka) is weak: strengthening Jupiter supports progeny.', 'गुरु (पुत्र कारक) निर्बल हैं: गुरु को मज़बूत करने से संतान सुख में सहायता मिलती है।'));
    if (DUSTHANA.includes(P[l5].house)) delays.push(L(`5th lord ${l5} in the ${ord(P[l5].house)} house: delays or health care needed around children.`, `पंचमेश ${pn(l5)} ${house(P[l5].house)} में: संतान को लेकर देरी या स्वास्थ्य की देखभाल ज़रूरी।`));
    const shaaps = curses(k).filter((c) => c.progeny);
    if (shaaps.length) delays.push(L(`Classical shaap indications affecting progeny: ${list(shaaps.map((s) => s.name))}.`, `संतान को प्रभावित करने वाले शास्त्रीय शाप संकेत: ${list(shaaps.map((s) => s.name))}।`));
    const score = scoreArea(a, [5, 9], ['Jupiter'], -delays.length * 2);
    // Second child: the 7th house, which is the 3rd (younger sibling) counted from the 5th.
    const n7 = afflictionNotes(k, a, 7), l7 = lordOf(k, 7), o7 = influencers(k, hs(7)).occ;
    const v7 = verdict(scoreArea(a, [7], ['Jupiter']));
    const second = {
      title: L('Second child (7th house)', 'दूसरी संतान (सातवाँ भाव)'),
      text: L(`Method: the 5th house shows the first child, and the 7th, the 3rd house counted from the 5th, shows the second. Your 7th house is ${SIGNS[hs(7)]}; its lord ${l7} is ${lc(S[l7].label)} in the ${ord(P[l7].house)} house${o7.length ? `, and ${list(o7)} ${o7.length > 1 ? 'sit' : 'sits'} in the 7th` : ''}. Overall: ${v7.toLowerCase()}.`,
        `विधि: पाँचवाँ भाव पहली संतान दिखाता है, और सातवाँ भाव, जो पाँचवें से तीसरा है, दूसरी संतान। आपका सातवाँ भाव ${sn(hs(7))} है; उसके स्वामी ${pn(l7)} ${house(P[l7].house)} में ${lc(S[l7].label)} हैं${o7.length ? `, और सातवें में ${plist(o7)} बैठे हैं` : ''}। कुल मिलाकर: ${tv(v7)}।`),
      plus: n7.plus, minus: n7.minus,
    };
    areas.push({
      id: 'children', houses: [5], karakas: ['Jupiter'], icon: '👶', title: L('Children & progeny', 'संतान'), score, verdict: verdict(score),
      summary: L(`The 5th house (${SIGNS[hs(5)]}) and its lord ${l5} show children; Jupiter is the natural significator. The Saptamsa (D7) Lagna is ${SIGNS[k.lagna.vargas.D7]} with Jupiter in ${SIGNS[P.Jupiter.vargas.D7]}.`,
        `पाँचवाँ भाव (${sn(hs(5))}) और उसके स्वामी ${pn(l5)} संतान दिखाते हैं; गुरु स्वाभाविक कारक हैं। सप्तांश (D7) में लग्न ${sn(k.lagna.vargas.D7)} है और गुरु ${sn(P.Jupiter.vargas.D7)} में हैं।`),
      plus: n5.plus, minus: n5.minus, delays, second,
      sigs: significators(k, [5], ['Jupiter', lordOf(k, 9), SIGN_LORD[k.lagna.vargas.D7]]), timing: timingWindows(k, significators(k, [5], ['Jupiter', lordOf(k, 9), SIGN_LORD[k.lagna.vargas.D7]]), new Date(Math.max(now.getTime(), k.input.birthUtc.getTime() + 22 * YEAR)), 20),
      remedies: [...weakRemedies(a, [l5, 'Jupiter']), L('Santan Gopal mantra (Om Devaki Sut Govind...) daily; fast on 16 Thursdays in a row; serve children and donate to schools.', 'प्रतिदिन संतान गोपाल मंत्र (ॐ देवकीसुत गोविंद...); लगातार 16 गुरुवार का व्रत; बच्चों की सेवा और विद्यालयों में दान।'), ...(shaaps.map((s) => s.remedy))],
    });
  }

  // ---- Health
  {
    const n1 = afflictionNotes(k, a, 1), n6 = afflictionNotes(k, a, 6), n8 = afflictionNotes(k, a, 8);
    const weakBody = ORDER.filter((p) => S[p].label === 'Weak' || (DUSTHANA.includes(P[p].house) && NATURAL_MALEFICS.includes(p)));
    const score = scoreArea(a, [1, 6, 8], ['Sun', 'Moon'], 0);
    const fighters = [...n6.plus, ...n6.minus].filter((x) => x.kind === 'occ' && ['Saturn', 'Mars', 'Rahu', 'Ketu', 'Sun'].includes(x.planet))
      .map((x) => ({ ...x, t: L(`${x.planet} in the 6th house (fights disease)`, `छठे भाव में ${pn(x.planet)} (रोग से लड़ता है)`), why: L('Harsh planets in the 6th house of disease and enemies fight those troubles, giving good immunity and the grit to recover.', 'रोग और शत्रु के छठे भाव में कठोर ग्रह उन परेशानियों से लड़ते हैं, जिससे अच्छी रोग-प्रतिरोधक क्षमता और जल्दी ठीक होने का दम मिलता है।') }));
    areas.push({
      id: 'health', houses: [1, 6, 8], karakas: [], icon: '🌿',
      bodyLead: (() => {
        const roles = {};
        const add = (p, en, hi) => { (roles[p] ||= []).push(L(en, hi)); };
        add('Sun', 'natural significator of health and vitality', 'स्वास्थ्य और जीवन-शक्ति के स्वाभाविक कारक');
        add(lordOf(k, 1), 'your Lagna lord, the body itself', 'लग्नेश, स्वयं शरीर');
        add(lordOf(k, 6), '6th lord, illness', 'छठे भाव के स्वामी, रोग');
        add(lordOf(k, 8), '8th lord, chronic or sudden problems', 'आठवें भाव के स्वामी, पुराने या अचानक रोग');
        const items = Object.entries(roles).map(([p, r]) => `${pn(p)} (${r.join(L('; ', '; '))})`);
        return L(`Main health planets in your chart: ${list(items)}, marked ★ below. The table shows which body parts each planet governs and how strong it is for you; take extra care of the parts ruled by weak planets.`,
          `आपकी कुंडली में स्वास्थ्य के मुख्य ग्रह: ${list(items)}, जिन्हें नीचे ★ से दिखाया गया है। तालिका दिखाती है कि कौन-सा ग्रह शरीर के किन अंगों का स्वामी है और आपके लिए कितना बलवान है; निर्बल ग्रहों के अंगों का विशेष ध्यान रखें।`);
      })(),
      tendencies: (() => {
        const l1 = lordOf(k, 1), l6 = lordOf(k, 6), l8 = lordOf(k, 8);
        return ORDER.map((p) => {
          const st = S[p], h = P[p].house, why = [];
          let r = 0;
          if (st.score < 60) { r += (60 - st.score) * 0.9; why.push(L(`${p} is ${st.label === 'Weak' ? 'weak' : 'only moderately strong'} (${st.score}/100)`, `${pn(p)} ${st.label === 'Weak' ? 'निर्बल' : 'केवल मध्यम बलवान'} हैं (${st.score}/100)`)); }
          if ([6, 8, 12].includes(h) && !(h === 6 && NATURAL_MALEFICS.includes(p))) { r += 10; why.push(L(`sits in the ${ord(h)} house (${h === 6 ? 'illness' : h === 8 ? 'chronic or sudden trouble' : 'hospital and loss'})`, `${house(h)} (${h === 6 ? 'रोग' : h === 8 ? 'पुराने या अचानक संकट' : 'अस्पताल और हानि'}) में बैठे हैं`)); }
          if ([l6, l8].includes(p)) { r += 8; why.push(L(`owns your ${p === l6 ? '6th house of illness' : '8th house of chronic trouble'}`, `आपके ${p === l6 ? 'छठे भाव (रोग)' : 'आठवें भाव (पुराने संकट)'} के स्वामी हैं`)); }
          if (st.combust) { r += 6; why.push(L('combust (too close to the Sun)', 'अस्त (सूर्य के बहुत पास)')); }
          r += Math.min(st.neg.length, 3) * 3;
          if ((p === l1 || p === 'Sun') && st.score < 45) { r += 8; why.push(L('it rules your overall vitality', 'यह आपकी कुल जीवन-शक्ति से जुड़ा है')); }
          const likely = Math.max(8, Math.min(80, Math.round(12 + r)));
          // The level is simply the number of separate risk factors found for this planet.
          return { planet: p, likely, factors: why.length, level: why.length >= 3 ? 'Higher' : why.length === 2 ? 'Moderate' : 'Mild', issues: L(HEALTH_ISSUES[p], HEALTH_ISSUES_HI[p]), why };
        }).filter((x) => x.factors >= 2).sort((x, y) => y.factors - x.factors || y.likely - x.likely).slice(0, 4);
      })(),
      bodyMap: ORDER.map((p) => ({ planet: p, parts: body(p), label: S[p].label, score: S[p].score, house: P[p].house, area: signBody(P[p].sign),
        key: p === 'Sun' || [lordOf(k, 1), lordOf(k, 6), lordOf(k, 8)].includes(p) })), title: L('Health & vitality', 'स्वास्थ्य और जीवन-शक्ति'), score, verdict: verdict(score),
      summary: L(`Lagna ${SIGNS[k.lagna.sign]} governs the ${SIGN_BODY[k.lagna.sign]}; the 6th house ${SIGNS[hs(6)]} (${SIGN_BODY[hs(6)]}) shows where illness tends to arise. ${weakBody.length ? `Areas to watch from weak or afflicted planets: ${weakBody.map((p) => `${p} (${PLANET_BODY[p]})`).join('; ')}.` : 'No planet is severely afflicted, a good sign for constitution.'}`,
        `लग्न ${sn(k.lagna.sign)} ${signBody(k.lagna.sign)} का स्वामी है; छठा भाव ${sn(hs(6))} (${signBody(hs(6))}) दिखाता है कि रोग कहाँ से उठ सकते हैं। ${weakBody.length ? `कमज़ोर या पीड़ित ग्रहों से ध्यान देने योग्य अंग: ${weakBody.map((p) => `${pn(p)} (${body(p)})`).join('; ')}।` : 'कोई ग्रह गंभीर रूप से पीड़ित नहीं है, जो अच्छी शारीरिक बनावट का संकेत है।'}`),
      plus: [...n1.plus, ...fighters], minus: [...n1.minus, ...n8.minus.filter((x) => x.kind !== 'lord')],
      delays: [],
      sigs: significators(k, [6, 8], []), timing: timingWindows(k, significators(k, [6, 8], []), now, 15, 4).map((t) => ({ ...t, caution: true })),
      remedies: [...weakRemedies(a, [lordOf(k, 1), 'Sun', 'Moon']), L('Maha Mrityunjaya mantra (108 daily) for protection; Surya Namaskar; regular routine aligned to sunrise.', 'रक्षा के लिए महामृत्युंजय मंत्र (प्रतिदिन 108); सूर्य नमस्कार; सूर्योदय के साथ नियमित दिनचर्या।')],
    });
  }

  // ---- Education
  {
    const n4 = afflictionNotes(k, a, 4), n5 = afflictionNotes(k, a, 5);
    const score = scoreArea(a, [4, 5, 9], ['Mercury', 'Jupiter'], has('Saraswati') ? 6 : 0);
    const delays = [];
    if (P.Ketu.house === 5 || P.Rahu.house === 5 || saturnOn(hs(5))) delays.push(L('Malefic influence on the 5th: breaks or changes in education are possible; persistence pays.', 'पाँचवें भाव पर पाप प्रभाव: पढ़ाई में रुकावट या बदलाव संभव; लगन का फल मिलता है।'));
    if (S.Mercury.combust) delays.push(L('Mercury is combust: learning is good but exam performance or expression can suffer under pressure.', 'बुध अस्त हैं: सीखना अच्छा है पर दबाव में परीक्षा या अभिव्यक्ति प्रभावित हो सकती है।'));
    areas.push({
      id: 'education', houses: [4, 5, 9], karakas: ['Mercury', 'Jupiter'], icon: '📚', title: L('Education & intellect', 'शिक्षा और बुद्धि'), score, verdict: verdict(score),
      summary: L(`The 4th house shows formal schooling, the 5th intelligence and the 9th higher studies. Mercury (analysis) is ${lc(S.Mercury.label)} and Jupiter (wisdom) is ${lc(S.Jupiter.label)}. The D24 education chart Lagna is ${SIGNS[k.lagna.vargas.D24]}.`,
        `चौथा भाव स्कूली शिक्षा, पाँचवाँ बुद्धि और नौवाँ उच्च शिक्षा दिखाता है। बुध (विश्लेषण) ${tv(S.Mercury.label)} और गुरु (ज्ञान) ${tv(S.Jupiter.label)} हैं। D24 शिक्षा कुंडली का लग्न ${sn(k.lagna.vargas.D24)} है।`),
      plus: [...n4.plus, ...n5.plus], minus: [...n4.minus, ...n5.minus], delays,
      sigs: significators(k, [4, 5, 9], ['Mercury', 'Jupiter']), timing: timingWindows(k, significators(k, [4, 5, 9], ['Mercury', 'Jupiter']), now, 15, 4),
      remedies: [...weakRemedies(a, ['Mercury', 'Jupiter', lordOf(k, 5)]), L('Saraswati Vandana before study; donate stationery on Wednesdays; feed green grass to cows.', 'पढ़ाई से पहले सरस्वती वंदना; बुधवार को लेखन सामग्री दान; गायों को हरी घास।')],
    });
  }

  // ---- Property & home
  {
    const n4 = afflictionNotes(k, a, 4);
    const score = scoreArea(a, [4], ['Mars', 'Venus', 'Moon'], 0);
    const l4 = lordOf(k, 4);
    areas.push({
      id: 'property', houses: [4], karakas: ['Mars', 'Venus'], icon: '🏡', title: L('Home, property & vehicles', 'घर, संपत्ति और वाहन'), score, verdict: verdict(score),
      summary: L(`The 4th house ${SIGNS[hs(4)]} ruled by ${l4} (in the ${ord(P[l4].house)}) shows home, land and vehicles; Mars signifies land, Venus vehicles and the Moon emotional peace at home. D4 Lagna: ${SIGNS[k.lagna.vargas.D4]}.`,
        `चौथा भाव (${sn(hs(4))}), जिसके स्वामी ${pn(l4)} (${house(P[l4].house)} में) हैं, घर, भूमि और वाहन दिखाता है; मंगल भूमि, शुक्र वाहन और चंद्र घर में मन की शांति के कारक हैं। D4 लग्न: ${sn(k.lagna.vargas.D4)}।`),
      plus: n4.plus, minus: n4.minus,
      delays: saturnOn(hs(4)) ? [L('Saturn on the 4th: own property comes later or after effort, often an old or inherited property.', 'चौथे भाव पर शनि: अपनी संपत्ति देर से या मेहनत के बाद मिलती है, अक्सर पुरानी या पैतृक संपत्ति।')] : [],
      sigs: significators(k, [4], ['Mars', 'Venus']), timing: timingWindows(k, significators(k, [4], ['Mars', 'Venus']), now, 20, 4),
      remedies: [...weakRemedies(a, [l4, 'Mars', 'Moon']), L('Bhoomi puja before buying land; keep the home\'s north-east clean; serve your mother.', 'भूमि ख़रीदने से पहले भूमि पूजन; घर का उत्तर-पूर्व कोना साफ़ रखें; माता की सेवा करें।')],
    });
  }

  // ---- Foreign
  {
    const movable = [0, 3, 6, 9];
    const ind = [];
    const l12 = lordOf(k, 12), l1 = lordOf(k, 1);
    if ([9, 12, 7, 10].includes(P.Rahu.house)) ind.push(L(`Rahu in the ${ord(P.Rahu.house)} house`, `${house(P.Rahu.house)} में राहु`));
    if (DUSTHANA.includes(P[l12].house) || [9, 1, 10].includes(P[l12].house)) ind.push(L(`12th lord ${l12} in the ${ord(P[l12].house)}`, `द्वादशेश ${pn(l12)} ${house(P[l12].house)} में`));
    if (P[l1].house === 12 || P[l1].house === 9) ind.push(L(`Lagna lord in the ${ord(P[l1].house)} house`, `लग्नेश ${house(P[l1].house)} में`));
    if (P.Moon.house === 12 || P.Moon.house === 9) ind.push(L(`Moon in the ${ord(P.Moon.house)} house`, `${house(P.Moon.house)} में चंद्र`));
    if (movable.includes(k.lagna.sign)) ind.push(L('movable (chara) Lagna', 'चर लग्न'));
    if (movable.includes(hs(12)) && influencers(k, hs(12)).occ.length) ind.push(L('planets in a movable 12th house', 'चर राशि के बारहवें भाव में ग्रह'));
    const score = Math.min(95, 35 + ind.length * 12);
    areas.push({
      id: 'foreign', houses: [12, 9], karakas: ['Rahu'], icon: '✈️', title: L('Foreign travel & settlement', 'विदेश यात्रा और निवास'), score, verdict: ind.length >= 3 ? 'Strong foreign yoga' : ind.length >= 2 ? 'Foreign travel likely' : 'Mostly rooted at home',
      summary: L('Foreign connections are read from the 12th (foreign residence), 9th (long journeys), 7th and 3rd houses, plus Rahu (foreign lands) and movable signs.', 'विदेश के संबंध बारहवें (विदेश निवास), नौवें (लंबी यात्राएँ), सातवें और तीसरे भाव, राहु (विदेश) और चर राशियों से देखे जाते हैं।'),
      plus: ind, minus: [], delays: [],
      sigs: [...new Set(['Rahu', l12, lordOf(k, 9)])], timing: timingWindows(k, [...new Set(['Rahu', l12, lordOf(k, 9)])], now, 20, 4),
      remedies: ind.length ? [L('Rahu beej mantra during Rahu periods; respect the culture and law of the land you travel to.', 'राहु की अवधि में राहु बीज मंत्र; जिस देश जाएँ वहाँ की संस्कृति और कानून का सम्मान करें।')] : [L('Travel is supported in Rahu or 12th-lord periods.', 'राहु या द्वादशेश की दशा में यात्रा के योग बनते हैं।')],
    });
  }

  // ---- Parents
  {
    const father = scoreArea(a, [9], ['Sun']), mother = scoreArea(a, [4], ['Moon']);
    const fnotes = afflictionNotes(k, a, 9), mnotes = afflictionNotes(k, a, 4);
    const F = L('Father: ', 'पिता: '), Mo = L('Mother: ', 'माता: ');
    const vshort = (v) => L(v.split(',')[0].toLowerCase(), tv(v));
    // A parent who has passed away is not scored or predicted for: the house is read as their blessing.
    const noF = !!(status.fatherPassed && status.fatherPassed.has), noM = !!(status.motherPassed && status.motherPassed.has);
    const living = [...(noF ? [] : [father]), ...(noM ? [] : [mother])];
    const legacy = [
      noF ? L('Your father is remembered with respect. The 9th house is read here as his blessing, values and legacy, not as a prediction about him.', 'आपके पिता को सादर स्मरण। नौवाँ भाव यहाँ उनके आशीर्वाद, संस्कार और विरासत के रूप में पढ़ा गया है, उनके बारे में भविष्यवाणी के रूप में नहीं।') : '',
      noM ? L('Your mother is remembered with respect. The 4th house is read here as her blessing, values and the home she gave you, not as a prediction about her.', 'आपकी माता को सादर स्मरण। चौथा भाव यहाँ उनके आशीर्वाद, संस्कार और उनके दिए घर के रूप में पढ़ा गया है, उनके बारे में भविष्यवाणी के रूप में नहीं।') : '',
    ].filter(Boolean);
    const shraddh = (who) => L(`In memory of your ${who}: tarpan and shraddh on the tithi of passing and in Pitru Paksha, and food for the needy in ${who === 'father' ? 'his' : 'her'} name.`, `${who === 'father' ? 'पिता' : 'माता'} की स्मृति में: पुण्यतिथि और पितृ पक्ष में तर्पण व श्राद्ध, और उनके नाम से ज़रूरतमंदों को भोजन।`);
    areas.push({
      id: 'parents', houses: [9, 4], karakas: ['Sun', 'Moon'], icon: '👪', title: L('Father & mother', 'पिता और माता'),
      score: living.length ? Math.round(avg(living)) : null, legacy, father: noF ? null : father, mother: noM ? null : mother,
      verdict: !living.length ? L('Their blessings', 'उनका आशीर्वाद')
        : noF ? L(`Mother: ${vshort(verdict(mother))}`, `माता: ${vshort(verdict(mother))}`)
        : noM ? L(`Father: ${vshort(verdict(father))}`, `पिता: ${vshort(verdict(father))}`)
        : L(`Father ${vshort(verdict(father))}, mother ${vshort(verdict(mother))}`, `पिता: ${vshort(verdict(father))}, माता: ${vshort(verdict(mother))}`),
      summary: [
        ...legacy,
        noF && noM ? '' : noF ? L(`Mother is seen from the 4th house and the Moon (${lc(S.Moon.label)}).`, `माता चौथे भाव और चंद्र (${tv(S.Moon.label)}) से देखी जाती हैं।`)
          : noM ? L(`Father is seen from the 9th house and the Sun (${lc(S.Sun.label)}).`, `पिता नौवें भाव और सूर्य (${tv(S.Sun.label)}) से देखे जाते हैं।`)
          : L(`Father is seen from the 9th house and the Sun (${lc(S.Sun.label)}); mother from the 4th house and the Moon (${lc(S.Moon.label)}).`, `पिता नौवें भाव और सूर्य (${tv(S.Sun.label)}) से, माता चौथे भाव और चंद्र (${tv(S.Moon.label)}) से देखे जाते हैं।`),
      ].filter(Boolean).join(' '),
      plus: [...(noF ? [] : fnotes.plus.map(tag(F))), ...(noM ? [] : mnotes.plus.map(tag(Mo)))],
      minus: [...(noF ? [] : fnotes.minus.map(tag(F))), ...(noM ? [] : mnotes.minus.map(tag(Mo)))],
      delays: [], timing: [],
      remedies: [...weakRemedies(a, [...(noF ? [] : ['Sun']), ...(noM ? [] : ['Moon'])]),
        ...(noF ? [shraddh('father')] : []), ...(noM ? [shraddh('mother')] : []),
        ...(!noF && !noM ? [L('Touch the feet of your parents daily; Surya Arghya for father\'s wellbeing, Shiva abhishek with milk for mother\'s.', 'प्रतिदिन माता-पिता के चरण छुएँ; पिता के कल्याण के लिए सूर्य अर्घ्य, माता के लिए दूध से शिव अभिषेक।')]
          : noF && !noM ? [L('Seek your mother\'s blessing daily; Shiva abhishek with milk for her wellbeing.', 'प्रतिदिन माता का आशीर्वाद लें; उनके कल्याण के लिए दूध से शिव अभिषेक।')]
          : noM && !noF ? [L('Seek your father\'s blessing daily; Surya Arghya for his wellbeing.', 'प्रतिदिन पिता का आशीर्वाद लें; उनके कल्याण के लिए सूर्य अर्घ्य।')] : [])],
    });
  }

  // ---- Spirituality
  {
    const ind = [];
    if ([12, 9, 5, 8].includes(P.Ketu.house)) ind.push(L(`Ketu in the ${ord(P.Ketu.house)} house`, `${house(P.Ketu.house)} में केतु`));
    if (S.Jupiter.label !== 'Weak' && [1, 5, 9, 12].includes(P.Jupiter.house)) ind.push(L(`Jupiter in the ${ord(P.Jupiter.house)} house`, `${house(P.Jupiter.house)} में गुरु`));
    const o12 = influencers(k, hs(12)).occ;
    if (o12.length) ind.push(L(`planets in the 12th (${list(o12)})`, `बारहवें भाव में ग्रह (${plist(o12)})`));
    if (P.Saturn.sign === P.Moon.sign || P.Ketu.sign === P.Moon.sign) ind.push(L('Moon with Saturn or Ketu (vairagya, detachment)', 'चंद्र के साथ शनि या केतु (वैराग्य)'));
    const score = Math.min(95, 40 + ind.length * 12);
    const ak = a.karmic.atmakaraka;
    areas.push({
      id: 'spiritual', houses: [12, 9], karakas: ['Ketu', 'Jupiter'], icon: '🕉️', title: L('Spirituality & moksha', 'आध्यात्म और मोक्ष'), score, verdict: ind.length >= 3 ? 'Deeply spiritual chart' : ind.length ? 'Spiritual inclination' : 'Worldly focus, spirituality grows with age',
      summary: L(`Moksha is read from the 12th, 9th, 5th and 8th houses, Ketu and Jupiter. Your Atmakaraka is ${ak}, whose lesson is described in the past-life section.`, `मोक्ष बारहवें, नौवें, पाँचवें और आठवें भाव, केतु और गुरु से देखा जाता है। आपके आत्मकारक ${pn(ak)} हैं, जिनका सबक पूर्वजन्म वाले भाग में बताया गया है।`),
      plus: ind, minus: [], delays: [],
      sigs: ['Ketu', 'Jupiter', l12Of(k), lordOf(k, 9)], timing: timingWindows(k, ['Ketu', 'Jupiter', l12Of(k), lordOf(k, 9)], now, 20, 3),
      ishta: a.lucky.ishta,
      remedies: [L(`Worship your Ishta Dev, ${a.lucky.ishta.deity} (deity of your 5th lord ${a.lucky.ishta.planet}): ${a.lucky.ishta.beej}, 108 times daily.`, `अपने इष्ट देव ${a.lucky.ishta.deity} (पंचमेश ${pn(a.lucky.ishta.planet)} के देवता) की पूजा: ${a.lucky.ishta.beej}, प्रतिदिन 108 बार।`),
        L(`For the soul's lesson, also honour ${remedyOf(ak).deity} (deity of your Atmakaraka ${ak}); pilgrimage during Ketu or Jupiter periods.`, `आत्मा के सबक के लिए ${remedyOf(ak).deity} (आत्मकारक ${pn(ak)} के देवता) का भी स्मरण; केतु या गुरु की दशा में तीर्थयात्रा।`)],
    });
  }
  return areas;
}
const l12Of = (k) => lordOf(k, 12);

// Ancestral property and inheritance, used by the Ask tab: the 8th house (inheritance), the 2nd
// (family wealth) and Mars (land).
export function inheritanceArea(k, a, now = new Date()) {
  const n8 = afflictionNotes(k, a, 8), n2 = afflictionNotes(k, a, 2);
  const score = scoreArea(a, [8, 2], ['Mars']);
  const l8 = lordOf(k, 8), l2 = lordOf(k, 2);
  const sigs = significators(k, [8, 2], ['Mars']);
  const seen = new Set();
  const uniq = (xs) => xs.filter((x) => !seen.has(x.t) && seen.add(x.t));
  return {
    id: 'inheritance', houses: [8, 2], karakas: ['Mars'], title: L('Ancestral property', 'पैतृक संपत्ति'), score, verdict: verdict(score),
    summary: L(`Ancestral property is read from the 8th house (inheritance; lord ${l8}, ${lc(a.strength[l8].label)}), the 2nd (family wealth; lord ${l2}, ${lc(a.strength[l2].label)}) and Mars, the planet of land.`,
      `पैतृक संपत्ति आठवें भाव (विरासत; स्वामी ${pn(l8)}, ${lc(a.strength[l8].label)}), दूसरे भाव (परिवार का धन; स्वामी ${pn(l2)}, ${lc(a.strength[l2].label)}) और भूमि के कारक मंगल से देखी जाती है।`),
    plus: uniq([...n8.plus, ...n2.plus]), minus: uniq([...n8.minus, ...n2.minus]),
    delays: aspectedSigns('Saturn', k.planets.Saturn.sign).includes((k.lagna.sign + 7) % 12) || k.planets.Saturn.house === 8
      ? [L('Saturn influences the 8th house: inheritance matters usually settle slowly, so patience helps.', 'शनि का आठवें भाव पर प्रभाव: विरासत के विषय प्रायः धीरे सुलझते हैं, इसलिए धैर्य काम आता है।')] : [],
    sigs, timing: timingWindows(k, sigs, now, 20),
    remedies: [L('Keep every agreement about family property in writing and check the land records; no chart can guarantee a settlement.', 'पारिवारिक संपत्ति की हर बात लिखित रखें और ज़मीन के काग़ज़ जाँचें; कोई भी कुंडली निपटारे की गारंटी नहीं दे सकती।'), ...weakRemedies(a, [l8, 'Mars'])],
  };
}

// ---------------------------------------------------------------- Key insights
export function keyInsights(k, a, areas, rel) {
  const out = [];
  const best = areas.slice().filter((x) => x.id !== 'foreign' && x.id !== 'spiritual' && x.score != null).sort((x, y) => y.score - x.score);
  const top = best[0], low = best[best.length - 1];
  out.push(L(`Strongest life area: <b>${top.title}</b> (${top.score}/100). Area needing most care: <b>${low.title}</b> (${low.score}/100).`, `सबसे मज़बूत जीवन-क्षेत्र: <b>${top.title}</b> (${top.score}/100)। सबसे अधिक ध्यान चाहने वाला क्षेत्र: <b>${low.title}</b> (${low.score}/100)।`));
  const yk = a.lucky.yogakaraka;
  if (yk) out.push(L(`<b>${yk}</b> is your Yogakaraka: its dasha and its strengthening bring the biggest rise.`, `<b>${pn(yk)}</b> आपके योगकारक हैं: इनकी दशा और इन्हें मज़बूत करना सबसे बड़ी उन्नति देता है।`));
  const strongYogas = a.yogas.filter((y) => y.good && /Mahapurusha|Raja|Gaja|Lakshmi|Neecha/.test(y.key));
  if (strongYogas.length) out.push(L('Notable yogas: ', 'उल्लेखनीय योग: ') + list([...new Set(strongYogas.map((y) => y.name.replace(/ \(.*\)/, '')))]) + L('.', '।'));
  const tight = rel.conj.filter((c) => c.orb < 5).slice(0, 2);
  for (const c of tight) {
    const first = c.text.split(/[.।]/)[0];
    out.push(L(`${c.pair.join('–')} are tightly conjunct in the ${ord(c.house)} house: ${first}.`, `${c.pair.map(pn).join('–')} ${house(c.house)} में बहुत पास-पास युति में हैं: ${first}।`));
  }
  const marriage = areas.find((x) => x.id === 'marriage');
  if (marriage && marriage.badge) out.push(L(`Marriage timing: ${marriage.badge.toLowerCase()}.`, `विवाह का समय: ${marriage.badge}।`));
  const dosh = a.doshas.filter((d) => d.present && !/cancel|Low/.test(d.severity || ''));
  if (dosh.length) out.push(L('Doshas to address: ', 'ध्यान देने योग्य दोष: ') + list(dosh.map((d) => d.name)) + L('.', '।'));
  return out;
}

// status: what the person told us, e.g. { fatherPassed: { has: true } }.
export function deepReading(k, a, now = new Date(), status = {}) {
  const king = kingAnalysis(k, a);
  const rel = relationships(k);
  const shaap = curses(k);
  const areas = lifeAreas(k, a, now, status);
  return { king, rel, shaap, areas, insights: keyInsights(k, a, areas, rel) };
}
