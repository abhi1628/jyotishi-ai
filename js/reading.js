// In-depth reading: the chart's "king", planetary relationships, curses (shaap),
// and life-area reports (wealth, career, marriage, children, health ...) with
// promise, delay factors, timing and remedies.
import { siderealAt } from './astro.js';
import { signOf } from './kundli.js';
import { aspectsOn, aspectedSigns, ord } from './analysis.js';
import { SIGNS, SIGN_LORD, FRIENDS, PLANET_KARAKA, REMEDIES, NATURAL_BENEFICS, NATURAL_MALEFICS, PLANET_HINDI } from './data.js';
import { CONJUNCTIONS, ASPECT_EFFECT, SHAAP, CAREER_FIELDS, SIGN_BODY, PLANET_BODY, SPOUSE_SIGN } from './reading-data.js';

const ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const SEVEN = ORDER.slice(0, 7);
const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12];
const YEAR = 365.2425 * 86400000;
const houseFrom = (from, sign) => ((sign - from + 12) % 12) + 1;
const list = (arr) => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
const relation = (a, b) => FRIENDS[a].f.includes(b) ? 'friend' : FRIENDS[a].e.includes(b) ? 'enemy' : 'neutral';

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
  lines.push(`Your Lagna lord is <b>${king} (${PLANET_HINDI[king]})</b>. In Jyotish the Lagna lord is the King of the chart: it represents you, your body and your capacity to steer life. The other planets are ministers who carry out the King's orders.`);
  const where = `${king} sits in the ${ord(K.house)} house in ${SIGNS[K.sign]} (${st.dignity.toLowerCase()})`;
  if (st.label === 'Strong') {
    lines.push(`${where} and scores ${st.score}/100, so the King is <b>strong</b>. A strong King can hold the kingdom together even when some ministers are weak: setbacks are absorbed, health recovers well and you tend to get your way in the long run.`);
  } else if (st.label === 'Moderate') {
    lines.push(`${where} with a strength of ${st.score}/100, so the King is <b>reasonably capable</b>: it can balance moderate trouble, but persistent weak points in the chart will need remedies to keep the kingdom stable.`);
  } else {
    lines.push(`${where} and scores only ${st.score}/100, so the King itself is <b>weak</b>. This is the first priority: when the King is strengthened, every other part of the chart works better. See the ${king} remedies below.`);
  }
  if (KENDRA.includes(K.house) || TRIKONA.includes(K.house)) lines.push(`Placed in a ${K.house === 1 ? 'kendra and trikona' : KENDRA.includes(K.house) ? 'kendra (pillar)' : 'trikona (house of fortune)'} house, the King is on its throne and can act effectively.`);
  if (DUSTHANA.includes(K.house)) lines.push(`Being in the ${ord(K.house)} house (a dusthana), the King spends energy fighting ${K.house === 6 ? 'obstacles, competition and health issues' : K.house === 8 ? 'sudden events and hidden problems' : 'losses, expenses or isolation'}; results come with more effort, though ${K.house === 6 ? 'it also gives the grit to defeat rivals' : K.house === 12 ? 'it favours foreign lands and spirituality' : 'it gives depth and research ability'}.`);
  if (weak.length) {
    const helped = weak.filter(kingSees);
    const enemies = weak.filter((p) => relation(king, p) === 'enemy');
    lines.push(`Weaker ministers: ${list(weak)}. ${helped.length ? `The King directly ${helped.length > 1 ? 'oversees' : 'oversees'} ${list(helped)} (by conjunction or aspect), which partly protects ${helped.length > 1 ? 'them' : 'it'}. ` : ''}${enemies.length ? `${list(enemies)} ${enemies.length > 1 ? 'are natural enemies' : 'is a natural enemy'} of ${king}, so the King cannot easily balance ${enemies.length > 1 ? 'them' : 'it'} and remedies matter more there.` : `None of them is hostile to ${king}, so a stronger King can compensate for them.`}`);
  }
  const lagInf = influencers(k, k.lagna.sign);
  const ben = lagInf.all.filter((p) => NATURAL_BENEFICS.includes(p)), mal = lagInf.all.filter((p) => NATURAL_MALEFICS.includes(p));
  if (ben.length || mal.length) lines.push(`The Lagna itself is ${ben.length ? `blessed by ${list(ben)}` : ''}${ben.length && mal.length ? ' and ' : ''}${mal.length ? `pressured by ${list(mal)}` : ''}, which ${ben.length > mal.length ? 'adds protection and good character' : ben.length === mal.length ? 'gives a mix of protection and struggle' : 'makes life demanding but builds resilience'}.`);
  // Queen (Moon) and soul (Sun)
  const M = a.strength.Moon, S = a.strength.Sun;
  lines.push(`The Moon (mind) is ${M.label.toLowerCase()} (${M.score}) and the Sun (soul and confidence) is ${S.label.toLowerCase()} (${S.score}). ${M.label === 'Weak' ? 'A weak Moon makes the mind restless even when circumstances are good, so meditation and Chandra remedies are valuable. ' : ''}${S.label === 'Weak' ? 'A weak Sun can reduce confidence and recognition; Surya Arghya helps.' : ''}`);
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
    conj.push({ pair: [p, q], house: h, orb: Math.min(close, 360 - close), text: CONJUNCTIONS[`${p}-${q}`] });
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
      aspects.push({ from: s, to: t, text: ASPECT_EFFECT[s](t) });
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
  for (const karaka of SEVEN) {
    const with_ = afflictors.filter((m) => m !== karaka && P[m].sign === P[karaka].sign);
    if (!with_.length) continue;
    const link = [];
    if ([5, 9].includes(P[karaka].house)) link.push(`placed in the ${ord(P[karaka].house)} house`);
    if (karaka === l5) link.push('lord of the 5th house');
    if (karaka === l9) link.push('lord of the 9th house');
    const special = karaka === 'Mars' && with_.includes('Ketu');
    if (!link.length && !special && with_.length < 2) continue;
    out.push({
      ...SHAAP[karaka], karaka,
      strength: link.length && with_.length > 1 ? 'Strong indication' : link.length || special ? 'Clear indication' : 'Mild indication',
      why: `${karaka} (karaka of ${PLANET_KARAKA[karaka].split(',').slice(0, 2).join(' and')}) is afflicted by ${list(with_)}${link.length ? `, and it is ${list(link)}` : ''}.`,
    });
  }
  // Sarpa shaap: Rahu in 5th, or with the 5th lord
  if (P.Rahu.house === 5 || P.Rahu.sign === P[l5].sign) {
    out.push({ ...SHAAP.Rahu, karaka: 'Rahu', strength: P.Rahu.house === 5 ? 'Clear indication' : 'Mild indication', why: P.Rahu.house === 5 ? 'Rahu occupies the 5th house of progeny and past-life merit.' : `Rahu is conjunct the 5th lord ${l5}.` });
  }
  return out;
}

// ---------------------------------------------------------------- Timing
// Upcoming dasha periods (maha / antar) whose lords signify an area.
export function timingWindows(k, sigs, now = new Date(), years = 25, limit = 5) {
  const out = [];
  const end = now.getTime() + years * YEAR;
  for (const m of k.dasha.maha) {
    if (m.end < now || m.start.getTime() > end) continue;
    for (const s of m.sub) {
      if (s.end < now || s.start.getTime() > end) continue;
      const score = (sigs.includes(m.lord) ? 1 : 0) + (sigs.includes(s.lord) ? 1.2 : 0);
      if (score >= 1.2 || (score >= 1 && sigs.indexOf(m.lord) < 2)) out.push({ maha: m.lord, antar: s.lord, start: s.start < now ? now : s.start, end: s.end, score });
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
    const r = REMEDIES[p];
    return `Strengthen ${p}: ${r.beej} (${r.count.toLocaleString()} japa), ${r.daan.toLowerCase()}${['Benefic', 'Yogakaraka'].includes(a.fn[p].nature) ? `; ${r.gem.split(':')[0]} may suit after consultation` : ''}.`;
  });
}

function afflictionNotes(k, a, house) {
  const sign = (k.lagna.sign + house - 1) % 12;
  const { occ, asp } = influencers(k, sign);
  const notes = { plus: [], minus: [] };
  for (const p of occ) (NATURAL_BENEFICS.includes(p) && a.strength[p].score >= 45 ? notes.plus : NATURAL_MALEFICS.includes(p) ? notes.minus : notes.plus).push(`${p} in the ${ord(house)} house`);
  for (const p of asp) {
    if (p === 'Jupiter' || (p === 'Venus' && a.strength.Venus.score >= 50) || (p === 'Mercury' && a.strength.Mercury.score >= 50)) notes.plus.push(`${p} aspects the ${ord(house)} house`);
    if (['Saturn', 'Mars', 'Rahu'].includes(p)) notes.minus.push(`${p} aspects the ${ord(house)} house`);
  }
  const lord = lordOf(k, house), L = k.planets[lord];
  if (KENDRA.includes(L.house) || TRIKONA.includes(L.house) || [2, 11].includes(L.house)) notes.plus.push(`${ord(house)} lord ${lord} is well placed in the ${ord(L.house)}`);
  if (DUSTHANA.includes(L.house) && !DUSTHANA.includes(house)) notes.minus.push(`${ord(house)} lord ${lord} is in the ${ord(L.house)} house (dusthana)`);
  if (a.strength[lord].label === 'Strong') notes.plus.push(`${ord(house)} lord ${lord} is strong (${a.strength[lord].dignity.toLowerCase()})`);
  if (a.strength[lord].label === 'Weak') notes.minus.push(`${ord(house)} lord ${lord} is weak`);
  return notes;
}

function significators(k, houses, karakas) {
  const s = [];
  for (const h of houses) {
    s.push(lordOf(k, h));
    const sign = (k.lagna.sign + h - 1) % 12;
    for (const p of ORDER) if (k.planets[p].sign === sign) s.push(p);
  }
  return [...new Set([...s, ...karakas])];
}

export function lifeAreas(k, a, now = new Date()) {
  const P = k.planets, S = a.strength;
  const gender = (k.input.gender || '').toLowerCase();
  const age = (now - k.input.birthUtc) / YEAR;
  const areas = [];
  const has = (name) => a.yogas.some((y) => y.name.startsWith(name));
  const saturnOn = (sign) => P.Saturn.sign === sign || aspectedSigns('Saturn', P.Saturn.sign).includes(sign);

  // ---- Wealth
  {
    const n2 = afflictionNotes(k, a, 2), n11 = afflictionNotes(k, a, 11);
    const dhana = a.yogas.filter((y) => /Dhana|Lakshmi|Chandra-Mangal|Durudhara|Sunapha|Vipareeta/.test(y.name));
    const score = scoreArea(a, [2, 11, 9], ['Jupiter'], dhana.length * 4);
    const delays = [];
    if (saturnOn((k.lagna.sign + 1) % 12) || saturnOn((k.lagna.sign + 10) % 12)) delays.push('Saturn influences the 2nd/11th houses: wealth accumulates slowly and steadily, peaking after the mid-30s.');
    if (P[lordOf(k, 11)].house === 12 || P[lordOf(k, 2)].house === 12) delays.push('A wealth lord sits in the 12th: income tends to flow out as expenses or foreign spending; disciplined saving is essential.');
    if (P.Rahu.house === 2) delays.push('Rahu in the 2nd: irregular income and risky financial decisions; avoid speculation and loans.');
    if (P.Rahu.house === 11) n11.plus.push('Rahu in the 11th: large and sometimes sudden gains through networks or foreign sources');
    const sigs = significators(k, [2, 11], ['Jupiter']);
    areas.push({
      id: 'wealth', icon: '💰', title: 'Wealth & finances', score, verdict: verdict(score),
      summary: `Your money houses are the 2nd (${SIGNS[(k.lagna.sign + 1) % 12]}, savings and family wealth) and the 11th (${SIGNS[(k.lagna.sign + 10) % 12]}, income and gains), with Jupiter as the natural significator of wealth. ${dhana.length ? `Wealth yogas present: ${list([...new Set(dhana.map((y) => y.name))])}.` : 'No major dhana yoga is formed, so wealth comes mainly through steady effort.'}`,
      plus: [...n2.plus, ...n11.plus], minus: [...n2.minus, ...n11.minus], delays,
      timing: timingWindows(k, sigs, now),
      remedies: [...weakRemedies(a, [lordOf(k, 2), lordOf(k, 11), 'Jupiter']), 'Keep the north (Kuber) side of home clean; donate a share of income regularly (dashamsha daan); Shri Suktam on Fridays.'],
    });
  }

  // ---- Career
  {
    const n10 = afflictionNotes(k, a, 10);
    const tenth = (k.lagna.sign + 9) % 12;
    const infl = [...new Set([...influencers(k, tenth).all, lordOf(k, 10)])];
    const seven = SEVEN.slice().sort((x, y) => P[y].deg - P[x].deg);
    const amk = seven[1];
    const d10L = k.lagna.vargas.D10, d10lord = SIGN_LORD[(d10L + 9) % 12];
    const score = scoreArea(a, [10, 1, 11], ['Sun', 'Saturn'], has('Raja Yoga') ? 6 : 0);
    const delays = [];
    if (saturnOn(tenth)) delays.push('Saturn influences the 10th house: the career rises slowly, with periods of stagnation, but becomes very stable and authoritative later.');
    if (DUSTHANA.includes(P[lordOf(k, 10)].house)) delays.push(`10th lord ${lordOf(k, 10)} in the ${ord(P[lordOf(k, 10)].house)}: early job changes or obstacles with superiors; service, competitive or research work suits better.`);
    if (P.Rahu.house === 10 || P.Ketu.house === 10) delays.push(`${P.Rahu.house === 10 ? 'Rahu' : 'Ketu'} in the 10th: an unconventional career path with sudden rises and falls; reputation must be guarded.`);
    areas.push({
      id: 'career', icon: '💼', title: 'Career & profession', score, verdict: verdict(score),
      summary: `The 10th house is ${SIGNS[tenth]} ruled by ${lordOf(k, 10)}, which sits in the ${ord(P[lordOf(k, 10)].house)} house. Planets shaping your work: ${list(infl)}. Suitable fields: ${infl.map((p) => CAREER_FIELDS[p]).slice(0, 3).join('; ')}. Your Amatyakaraka (Jaimini career significator) is ${amk}, pointing to ${CAREER_FIELDS[amk]}. In the D10 career chart the Lagna is ${SIGNS[d10L]} and its 10th lord is ${d10lord}.`,
      plus: n10.plus, minus: n10.minus, delays,
      timing: timingWindows(k, significators(k, [10], [amk, 'Sun']), now),
      remedies: [...weakRemedies(a, [lordOf(k, 10), 'Sun', 'Saturn']), 'Offer water to the Sun every morning, be punctual and keep promises at work (Saturn rewards integrity), help subordinates.'],
    });
  }

  // ---- Marriage
  {
    const karaka = gender === 'female' ? 'Jupiter' : 'Venus';
    const seventh = (k.lagna.sign + 6) % 12;
    const l7 = lordOf(k, 7);
    const n7 = afflictionNotes(k, a, 7);
    const delays = [];
    let delayScore = 0;
    if (saturnOn(seventh)) { delays.push('Saturn aspects or occupies the 7th house: marriage tends to happen later (often after 28–30) or after some obstacles; the partner may be mature or older.' + (l7 === 'Saturn' ? ' As Saturn is also the 7th lord, the marriage is stable and loyal once formed.' : '')); delayScore += 2; }
    if (l7 !== 'Saturn' && saturnOn(P[l7].sign)) { delays.push(`Saturn influences the 7th lord ${l7}: commitment takes time, families or circumstances slow things down.`); delayScore += 1; }
    if (saturnOn(P[karaka].sign) && karaka !== 'Saturn') { delays.push(`Saturn influences ${karaka}, the marriage significator: emotional caution delays decisions.`); delayScore += 1; }
    if (P.Moon.sign === P.Saturn.sign) { delays.push('Moon with Saturn (Punarphoo dosha): repeated postponements or changes of mind around marriage dates.'); delayScore += 1.5; }
    if (DUSTHANA.includes(P[l7].house)) { delays.push(`7th lord ${l7} is in the ${ord(P[l7].house)} house: obstacles, misunderstandings or a delay before a stable marriage.`); delayScore += 1.5; }
    if ([1, 7].includes(P.Rahu.house)) { delays.push(`Rahu–Ketu fall across the 1st/7th axis: unconventional match (different background or love marriage), with uncertainty before settling.`); delayScore += 1; }
    const mangal = a.doshas.find((d) => d.name.startsWith('Mangal') && d.present);
    if (mangal && !/cancel/i.test(mangal.severity)) { delays.push(`Mangal dosha (${mangal.severity}): matching with a partner having a similar Mars placement is advised; heat and arguments must be managed.`); delayScore += 1; }
    if (S[karaka].combust || S[karaka].dignity === 'Debilitated') { delays.push(`${karaka} is ${S[karaka].combust ? 'combust' : 'debilitated'}: satisfaction in marriage needs conscious effort.`); delayScore += 1; }
    if (P.Sun.house === 7) { delays.push('Sun in the 7th: ego clashes with the partner; marriage may come a little later.'); delayScore += 0.5; }
    const timingLabel = delayScore >= 4 ? 'Significant delay likely (around 30–34 or later)' : delayScore >= 2 ? 'Some delay likely (around 27–31)' : 'Timely marriage indicated (mid-20s to around 28)';
    const d9L = k.lagna.vargas.D9, d9l7 = SIGN_LORD[(d9L + 6) % 12];
    const d9karaka = P[karaka].vargas.D9;
    const score = scoreArea(a, [7, 2, 11], [karaka, l7], -delayScore * 2);
    const spouse = `The 7th sign ${SIGNS[seventh]} describes a partner who is ${SPOUSE_SIGN[seventh]}${influencers(k, seventh).occ.length ? `, coloured by ${list(influencers(k, seventh).occ)} in the 7th` : ''}.`;
    const sigs = significators(k, [7], [karaka, SIGN_LORD[d9L]]);
    const futureFrom = new Date(Math.max(now.getTime(), k.input.birthUtc.getTime() + 20 * YEAR));
    areas.push({
      id: 'marriage', icon: '💍', title: 'Marriage & relationships', score, verdict: verdict(score), badge: timingLabel,
      note: age > 32 ? 'If you are already married, these periods show when relationship matters (harmony, family events, the partner\'s fortunes) come to the fore.' : '',
      summary: `${spouse} The 7th lord ${l7} is in the ${ord(P[l7].house)} house and is ${S[l7].label.toLowerCase()}; ${karaka}, the significator of the ${gender === 'female' ? 'husband' : gender === 'male' ? 'wife' : 'spouse'}, is ${S[karaka].label.toLowerCase()} in ${SIGNS[P[karaka].sign]}. In the Navamsa (D9) the Lagna is ${SIGNS[d9L]}, its 7th lord is ${d9l7}, and ${karaka} falls in ${SIGNS[d9karaka]}${d9karaka === P[karaka].sign ? ' (vargottama, very supportive)' : ''}.${gender ? '' : ' (Select gender for a more specific karaka.)'}`,
      plus: n7.plus, minus: n7.minus, delays: delays.length ? delays : ['No major delaying factor: marriage should happen in normal course when a supporting dasha runs.'],
      timing: timingWindows(k, sigs, futureFrom, 20),
      transits: age < 60 ? doubleTransit(k, 7, futureFrom, 10).slice(0, 4) : [],
      remedies: [
        ...weakRemedies(a, [l7, karaka]),
        gender === 'female' ? 'Thursday fasts and Guru mantra; offer yellow flowers to Lord Vishnu; Katyayani mantra for timely marriage.' : 'Friday Lakshmi puja, respect towards women, Venus mantra; Shiva-Parvati puja for harmony.',
        ...(delayScore >= 2 ? ['For delay caused by Saturn: Shani mantra on Saturdays, donate black sesame and oil; Parvati Swayamvara mantra (for women) or Gauri-Shankar worship.'] : []),
        ...(mangal && !/cancel/i.test(mangal.severity) ? ['For Mangal dosha: Mangal shanti puja and Hanuman Chalisa on Tuesdays.'] : []),
      ],
    });
  }

  // ---- Children
  {
    const n5 = afflictionNotes(k, a, 5);
    const delays = [];
    if (saturnOn((k.lagna.sign + 4) % 12)) delays.push('Saturn influences the 5th house: children may come later or after medical support; patience is advised.');
    if (P.Rahu.house === 5 || P.Ketu.house === 5) delays.push(`${P.Rahu.house === 5 ? 'Rahu' : 'Ketu'} in the 5th: anxieties or unusual circumstances around conception; Sarpa-related remedies are traditionally prescribed.`);
    if (S.Jupiter.label === 'Weak') delays.push('Jupiter (putra karaka) is weak: strengthening Jupiter supports progeny.');
    if (DUSTHANA.includes(P[lordOf(k, 5)].house)) delays.push(`5th lord ${lordOf(k, 5)} in the ${ord(P[lordOf(k, 5)].house)} house: delays or health care needed around children.`);
    const shaaps = curses(k).filter((c) => /5th|Sarpa/.test(c.why));
    if (shaaps.length) delays.push(`Classical shaap indications affecting progeny: ${list(shaaps.map((s) => s.name))}.`);
    const score = scoreArea(a, [5, 9], ['Jupiter'], -delays.length * 2);
    areas.push({
      id: 'children', icon: '👶', title: 'Children & progeny', score, verdict: verdict(score),
      summary: `The 5th house (${SIGNS[(k.lagna.sign + 4) % 12]}) and its lord ${lordOf(k, 5)} show children; Jupiter is the natural significator. The Saptamsa (D7) Lagna is ${SIGNS[k.lagna.vargas.D7]} with Jupiter in ${SIGNS[P.Jupiter.vargas.D7]}.`,
      plus: n5.plus, minus: n5.minus, delays,
      timing: timingWindows(k, significators(k, [5], ['Jupiter']), new Date(Math.max(now.getTime(), k.input.birthUtc.getTime() + 22 * YEAR)), 20),
      remedies: [...weakRemedies(a, [lordOf(k, 5), 'Jupiter']), 'Santan Gopal mantra (Om Devaki Sut Govind...) daily; Thursday fasts; serve children and donate to schools.', ...(shaaps.map((s) => s.remedy))],
    });
  }

  // ---- Health
  {
    const n1 = afflictionNotes(k, a, 1), n6 = afflictionNotes(k, a, 6), n8 = afflictionNotes(k, a, 8);
    const weakBody = ORDER.filter((p) => S[p].label === 'Weak' || (DUSTHANA.includes(P[p].house) && NATURAL_MALEFICS.includes(p)));
    const score = scoreArea(a, [1, 6, 8], ['Sun', 'Moon'], 0);
    areas.push({
      id: 'health', icon: '🌿', title: 'Health & vitality', score, verdict: verdict(score),
      summary: `Lagna ${SIGNS[k.lagna.sign]} governs the ${SIGN_BODY[k.lagna.sign]}; the 6th house ${SIGNS[(k.lagna.sign + 5) % 12]} (${SIGN_BODY[(k.lagna.sign + 5) % 12]}) shows where illness tends to arise. ${weakBody.length ? `Areas to watch from weak or afflicted planets: ${weakBody.map((p) => `${p} (${PLANET_BODY[p]})`).join('; ')}.` : 'No planet is severely afflicted, a good sign for constitution.'}`,
      plus: [...n1.plus, ...n6.plus.filter((x) => /^(Saturn|Mars|Rahu|Ketu|Sun) in the 6th/.test(x)).map((x) => x + ' (fights disease)')], minus: [...n1.minus, ...n8.minus.filter((x) => !/lord/.test(x))],
      delays: [],
      timing: timingWindows(k, significators(k, [6, 8], []), now, 15, 4).map((t) => ({ ...t, caution: true })),
      remedies: [...weakRemedies(a, [lordOf(k, 1), 'Sun', 'Moon']), 'Maha Mrityunjaya mantra (108 daily) for protection; Surya Namaskar; regular routine aligned to sunrise.'],
    });
  }

  // ---- Education
  {
    const n4 = afflictionNotes(k, a, 4), n5 = afflictionNotes(k, a, 5);
    const score = scoreArea(a, [4, 5, 9], ['Mercury', 'Jupiter'], has('Saraswati') ? 6 : 0);
    const delays = [];
    if (P.Ketu.house === 5 || P.Rahu.house === 5 || saturnOn((k.lagna.sign + 4) % 12)) delays.push('Malefic influence on the 5th: breaks or changes in education are possible; persistence pays.');
    if (S.Mercury.combust) delays.push('Mercury is combust: learning is good but exam performance or expression can suffer under pressure.');
    areas.push({
      id: 'education', icon: '📚', title: 'Education & intellect', score, verdict: verdict(score),
      summary: `The 4th house shows formal schooling, the 5th intelligence and the 9th higher studies. Mercury (analysis) is ${S.Mercury.label.toLowerCase()} and Jupiter (wisdom) is ${S.Jupiter.label.toLowerCase()}. The D24 education chart Lagna is ${SIGNS[k.lagna.vargas.D24]}.`,
      plus: [...n4.plus, ...n5.plus], minus: [...n4.minus, ...n5.minus], delays,
      timing: timingWindows(k, significators(k, [4, 5, 9], ['Mercury', 'Jupiter']), now, 15, 4),
      remedies: [...weakRemedies(a, ['Mercury', 'Jupiter', lordOf(k, 5)]), 'Saraswati Vandana before study; donate stationery on Wednesdays; feed green grass to cows.'],
    });
  }

  // ---- Property & home
  {
    const n4 = afflictionNotes(k, a, 4);
    const score = scoreArea(a, [4], ['Mars', 'Venus', 'Moon'], 0);
    areas.push({
      id: 'property', icon: '🏡', title: 'Home, property & vehicles', score, verdict: verdict(score),
      summary: `The 4th house ${SIGNS[(k.lagna.sign + 3) % 12]} ruled by ${lordOf(k, 4)} (in the ${ord(P[lordOf(k, 4)].house)}) shows home, land and vehicles; Mars signifies land, Venus vehicles and the Moon emotional peace at home. D4 Lagna: ${SIGNS[k.lagna.vargas.D4]}.`,
      plus: n4.plus, minus: n4.minus,
      delays: saturnOn((k.lagna.sign + 3) % 12) ? ['Saturn on the 4th: own property comes later or after effort, often an old or inherited property.'] : [],
      timing: timingWindows(k, significators(k, [4], ['Mars', 'Venus']), now, 20, 4),
      remedies: [...weakRemedies(a, [lordOf(k, 4), 'Mars', 'Moon']), 'Bhoomi puja before buying land; keep the home\'s north-east clean; serve your mother.'],
    });
  }

  // ---- Foreign
  {
    const movable = [0, 3, 6, 9];
    const ind = [];
    if ([9, 12, 7, 10].includes(P.Rahu.house)) ind.push(`Rahu in the ${ord(P.Rahu.house)} house`);
    if (DUSTHANA.includes(P[lordOf(k, 12)].house) || [9, 1, 10].includes(P[lordOf(k, 12)].house)) ind.push(`12th lord ${lordOf(k, 12)} in the ${ord(P[lordOf(k, 12)].house)}`);
    if (P[lordOf(k, 1)].house === 12 || P[lordOf(k, 1)].house === 9) ind.push(`Lagna lord in the ${ord(P[lordOf(k, 1)].house)} house`);
    if (P.Moon.house === 12 || P.Moon.house === 9) ind.push(`Moon in the ${ord(P.Moon.house)} house`);
    if (movable.includes(k.lagna.sign)) ind.push('movable (chara) Lagna');
    if (movable.includes((k.lagna.sign + 11) % 12) && influencers(k, (k.lagna.sign + 11) % 12).occ.length) ind.push('planets in a movable 12th house');
    const score = Math.min(95, 35 + ind.length * 12);
    areas.push({
      id: 'foreign', icon: '✈️', title: 'Foreign travel & settlement', score, verdict: ind.length >= 3 ? 'Strong foreign yoga' : ind.length >= 2 ? 'Foreign travel likely' : 'Mostly rooted at home',
      summary: 'Foreign connections are read from the 12th (foreign residence), 9th (long journeys), 7th and 3rd houses, plus Rahu (foreign lands) and movable signs.',
      plus: ind, minus: [], delays: [],
      timing: timingWindows(k, [...new Set(['Rahu', lordOf(k, 12), lordOf(k, 9)])], now, 20, 4),
      remedies: ind.length ? ['Rahu beej mantra during Rahu periods; respect the culture and law of the land you travel to.'] : ['Travel is supported in Rahu or 12th-lord periods.'],
    });
  }

  // ---- Parents
  {
    const father = scoreArea(a, [9], ['Sun']), mother = scoreArea(a, [4], ['Moon']);
    const fnotes = afflictionNotes(k, a, 9), mnotes = afflictionNotes(k, a, 4);
    areas.push({
      id: 'parents', icon: '👪', title: 'Father & mother', score: Math.round((father + mother) / 2), verdict: `Father ${verdict(father).split(',')[0].toLowerCase()}, mother ${verdict(mother).split(',')[0].toLowerCase()}`,
      summary: `Father is seen from the 9th house and the Sun (${S.Sun.label.toLowerCase()}); mother from the 4th house and the Moon (${S.Moon.label.toLowerCase()}).`,
      plus: [...fnotes.plus.map((x) => 'Father: ' + x), ...mnotes.plus.map((x) => 'Mother: ' + x)],
      minus: [...fnotes.minus.map((x) => 'Father: ' + x), ...mnotes.minus.map((x) => 'Mother: ' + x)],
      delays: [], timing: [],
      remedies: [...weakRemedies(a, ['Sun', 'Moon']), 'Touch the feet of your parents daily; Surya Arghya for father\'s wellbeing, Shiva abhishek with milk for mother\'s.'],
    });
  }

  // ---- Spirituality
  {
    const ind = [];
    if ([12, 9, 5, 8].includes(P.Ketu.house)) ind.push(`Ketu in the ${ord(P.Ketu.house)} house`);
    if (S.Jupiter.label !== 'Weak' && [1, 5, 9, 12].includes(P.Jupiter.house)) ind.push(`Jupiter in the ${ord(P.Jupiter.house)} house`);
    if (influencers(k, (k.lagna.sign + 11) % 12).occ.length) ind.push(`planets in the 12th (${list(influencers(k, (k.lagna.sign + 11) % 12).occ)})`);
    if (P.Saturn.sign === P.Moon.sign || P.Ketu.sign === P.Moon.sign) ind.push('Moon with Saturn or Ketu (vairagya, detachment)');
    const score = Math.min(95, 40 + ind.length * 12);
    areas.push({
      id: 'spiritual', icon: '🕉️', title: 'Spirituality & moksha', score, verdict: ind.length >= 3 ? 'Deeply spiritual chart' : ind.length ? 'Spiritual inclination' : 'Worldly focus, spirituality grows with age',
      summary: `Moksha is read from the 12th, 9th, 5th and 8th houses, Ketu and Jupiter. Your Atmakaraka is ${a.karmic.atmakaraka}, whose lesson is described in the past-life section.`,
      plus: ind, minus: [], delays: [],
      timing: timingWindows(k, ['Ketu', 'Jupiter', lordOf(k, 12), lordOf(k, 9)], now, 20, 3),
      remedies: [`Daily japa of your Ishta mantra; worship of ${REMEDIES[a.karmic.atmakaraka]?.deity || 'your chosen deity'} (deity of the Atmakaraka); pilgrimage during Ketu or Jupiter periods.`],
    });
  }
  return areas;
}

// ---------------------------------------------------------------- Key insights
export function keyInsights(k, a, areas, rel) {
  const out = [];
  const best = areas.slice().filter((x) => x.id !== 'foreign' && x.id !== 'spiritual').sort((x, y) => y.score - x.score);
  out.push(`Strongest life area: <b>${best[0].title}</b> (${best[0].score}/100). Area needing most care: <b>${best[best.length - 1].title}</b> (${best[best.length - 1].score}/100).`);
  const yk = a.lucky.yogakaraka;
  if (yk) out.push(`<b>${yk}</b> is your Yogakaraka: its dasha and its strengthening bring the biggest rise.`);
  const strongYogas = a.yogas.filter((y) => y.good && /Mahapurusha|Raja|Gaja|Lakshmi|Neecha/.test(y.name));
  if (strongYogas.length) out.push(`Notable yogas: ${list([...new Set(strongYogas.map((y) => y.name.replace(/ \(.*\)/, '')))])}.`);
  const tight = rel.conj.filter((c) => c.orb < 5).slice(0, 2);
  for (const c of tight) out.push(`${c.pair.join('–')} are tightly conjunct in the ${ord(c.house)} house: ${c.text.split('.')[0]}.`);
  const marriage = areas.find((x) => x.id === 'marriage');
  if (marriage) out.push(`Marriage timing: ${marriage.badge.toLowerCase()}.`);
  const dosh = a.doshas.filter((d) => d.present && !/cancel|Low/.test(d.severity || ''));
  if (dosh.length) out.push(`Doshas to address: ${list(dosh.map((d) => d.name))}.`);
  return out;
}

export function deepReading(k, a, now = new Date()) {
  const king = kingAnalysis(k, a);
  const rel = relationships(k);
  const shaap = curses(k);
  const areas = lifeAreas(k, a, now);
  return { king, rel, shaap, areas, insights: keyInsights(k, a, areas, rel) };
}
