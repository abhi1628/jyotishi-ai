// "Ask": answers to common questions worked out from the chart by classical rules.
// Every answer has three parts: (1) is it promised (house, lord, karaka, divisional chart),
// (2) what delays or blocks it, (3) when: Vimshottari periods of the planets that signify
// it, narrowed by the Jupiter-Saturn double transit. Windows where both agree are the
// strongest. Nothing here is a guess: each line names the factor it comes from.
import { L, pn, ord, house, list, fmtDate } from './i18n.js';
import { SIGN_LORD, SIGNS } from './data.js';
import { lordOf, doubleTransit, inheritanceArea, periodScore, lordWeight, actsFor } from './reading.js';
import { currentDasha } from './kundli.js';
import { areaSignals } from './confidence.js';
import { houseShort } from './explain.js';

const DAY = 86400000, YEAR = 365.2425 * DAY;

export const QUESTIONS = [
  { id: 'marriage_when', area: 'marriage', house: 7, icon: '💍', q: () => L('When will I get married?', 'मेरा विवाह कब होगा?') },
  { id: 'marriage_delay', area: 'marriage', house: 7, icon: '⏳', q: () => L('Why is my marriage getting delayed?', 'मेरे विवाह में देरी क्यों हो रही है?') },
  { id: 'money_when', area: 'wealth', house: 11, icon: '💰', q: () => L('When will money and income improve?', 'पैसा और आय कब बढ़ेगी?') },
  { id: 'career_when', area: 'career', house: 10, icon: '📈', q: () => L('When will my career rise or job change?', 'करियर में उन्नति या नौकरी में बदलाव कब होगा?') },
  { id: 'job_business', area: 'career', house: 10, icon: '⚖️', q: () => L('Job or business: which suits me?', 'नौकरी या व्यवसाय: मेरे लिए क्या ठीक है?') },
  { id: 'foreign', area: 'foreign', house: 12, icon: '✈️', q: () => L('Will I go abroad or settle abroad?', 'क्या मैं विदेश जाऊँगा/जाऊँगी या वहाँ बसूँगा/बसूँगी?') },
  { id: 'children', area: 'children', house: 5, icon: '👶', q: () => L('When will I have children?', 'संतान कब होगी?') },
  { id: 'property', area: 'property', house: 4, icon: '🏡', q: () => L('When can I buy a house or property?', 'मैं घर या संपत्ति कब ले सकता/सकती हूँ?') },
  { id: 'inheritance', area: 'inheritance', house: 8, icon: '📜', q: () => L('When will ancestral property or its money come?', 'पैतृक संपत्ति या उसका पैसा कब मिलेगा?') },
  { id: 'health', area: 'health', house: 6, icon: '🌿', q: () => L('Which periods need care for health?', 'किन समयों में स्वास्थ्य का ध्यान रखना है?') },
  { id: 'education', area: 'education', house: 5, icon: '📚', q: () => L('How will my studies go, and when is a good time?', 'मेरी पढ़ाई कैसी रहेगी और अच्छा समय कब है?') },
];

// Planets that signify an area: lords and occupants of its houses, plus its karakas.
function significators(k, houses, karakas) {
  const s = [];
  for (const h of houses) {
    s.push(lordOf(k, h));
    const sign = (k.lagna.sign + h - 1) % 12;
    for (const p of Object.keys(k.planets)) if (k.planets[p].sign === sign) s.push(p);
  }
  return [...new Set([...s, ...karakas])];
}

// Dasha windows that overlap a transit window (at least 30 days in common).
function overlaps(timing, transits) {
  const out = [];
  for (const d of timing) for (const t of transits) {
    const s = Math.max(d.start.getTime(), t.start.getTime()), e = Math.min(d.end.getTime(), t.end.getTime());
    if (e - s > 30 * DAY) out.push({ start: new Date(s), end: new Date(e), maha: d.maha, antar: d.antar });
  }
  return out.sort((a, b) => a.start - b.start).slice(0, 4);
}

const plain = (s) => String(s ?? '').replace(/<[^>]+>/g, '');
const range = (w) => `${fmtDate(w.start)} – ${fmtDate(w.end)}`;

// Is the running Mahadasha / Antardasha connected to this area?
function nowLink(k, sigs, now) {
  const [md, ad] = currentDasha(k.dasha, now);
  if (!md) return null;
  const m = lordWeight(k, sigs, md.lord) > 0, a = ad && lordWeight(k, sigs, ad.lord) > 0;
  return { md, ad, m, a };
}

// Job vs business, from classical indicators (each one named).
function jobOrBusiness(k, a) {
  const P = k.planets, H = (h) => a.houses[h - 1].score;
  const l10 = lordOf(k, 10), l7 = lordOf(k, 7);
  const biz = [], job = [];
  if (H(7) >= 55) biz.push(L(`the 7th house (trade, partners, the public) is well supported (${H(7)}/100)`, `सातवाँ भाव (व्यापार, साझेदार, जनता) अच्छा है (${H(7)}/100)`));
  if ([7, 1, 3, 11].includes(P[l10].house)) biz.push(L(`the 10th lord ${l10} sits in the ${ord(P[l10].house)} house, a house of self-effort, trade or gains`, `दशमेश ${pn(l10)} ${house(P[l10].house)} में हैं, जो अपने प्रयास, व्यापार या लाभ का भाव है`));
  if (a.strength.Mercury.label === 'Strong') biz.push(L('Mercury, the planet of trade and dealings, is strong', 'व्यापार और लेन-देन के ग्रह बुध बलवान हैं'));
  if (a.strength.Mars.label === 'Strong' && [1, 3, 10, 11].includes(P.Mars.house)) biz.push(L(`a strong Mars in the ${ord(P.Mars.house)} gives initiative and risk-taking`, `${house(P.Mars.house)} में बलवान मंगल पहल और जोखिम लेने की क्षमता देते हैं`));
  if (H(3) >= 60) biz.push(L(`the 3rd house (courage, own effort) is strong (${H(3)}/100)`, `तीसरा भाव (साहस, अपना प्रयास) बलवान है (${H(3)}/100)`));
  if (P[l10].house === 6 || P[l7].house === 6) job.push(L(`${P[l10].house === 6 ? `the 10th lord ${l10}` : `the 7th lord ${l7}`} sits in the 6th, the house of service`, `${P[l10].house === 6 ? `दशमेश ${pn(l10)}` : `सप्तमेश ${pn(l7)}`} सेवा के छठे भाव में हैं`));
  if (H(6) >= 60) job.push(L(`the 6th house (service, daily work) is strong (${H(6)}/100)`, `छठा भाव (सेवा, रोज़ का काम) बलवान है (${H(6)}/100)`));
  if (H(7) < 45) job.push(L(`the 7th house (trade, partners) needs care (${H(7)}/100), so partnerships and trading carry more risk`, `सातवें भाव (व्यापार, साझेदार) पर ध्यान चाहिए (${H(7)}/100), इसलिए साझेदारी और व्यापार में जोखिम अधिक`));
  if (a.strength.Saturn.label === 'Strong' && [6, 10].includes(P.Saturn.house)) job.push(L(`a strong Saturn in the ${ord(P.Saturn.house)} favours steady service and institutions`, `${house(P.Saturn.house)} में बलवान शनि स्थिर सेवा और संस्थानों के पक्ष में हैं`));
  if (a.strength.Sun.label === 'Strong' && P.Sun.house === 10) job.push(L('a strong Sun in the 10th favours government or authority roles', 'दसवें भाव में बलवान सूर्य सरकारी या अधिकार वाले पदों के पक्ष में हैं'));
  const lean = biz.length - job.length >= 2 ? 'business' : job.length - biz.length >= 2 ? 'job' : 'both';
  return { biz, job, lean };
}


// ---------------------------------------------------------------- Past-aware timing
// What a jyotishi checks first: has this already happened? The same rules that give the
// future windows are run over the past, and the person's age and (optional) own status
// decide how the answer is framed. Each "status" is something the person can tell us.
export const STATUS = {
  married: { q: () => L('Are you already married?', 'क्या आप विवाहित हैं?'), year: () => L('Year of marriage (optional)', 'विवाह का वर्ष (वैकल्पिक)') },
  children: { q: () => L('Do you already have children?', 'क्या आपकी संतान है?'), year: () => L('Year the first child was born (optional)', 'पहली संतान का जन्म वर्ष (वैकल्पिक)') },
  house: { q: () => L('Do you already own a house or flat?', 'क्या आपका अपना घर या फ़्लैट है?'), year: () => L('Year you bought it (optional)', 'खरीदने का वर्ष (वैकल्पिक)') },
  abroad: { q: () => L('Have you already lived or worked abroad?', 'क्या आप विदेश में रह या काम कर चुके हैं?'), year: () => L('Year you first went (optional)', 'पहली बार जाने का वर्ष (वैकल्पिक)') },
};
// For each question: which status applies, the age from which the event is normally
// possible, and whether it is a one-time event (first marriage, first child) whose
// main window may already be behind the person.
const LIFE = {
  marriage_when: { status: 'married', from: 18, once: true },
  marriage_delay: { status: 'married', from: 18, once: true },
  children: { status: 'children', from: 20, once: true },
  property: { status: 'house', from: 21 },
  foreign: { status: 'abroad', from: 16 },
  money_when: { from: 18 }, inheritance: { from: 18 }, career_when: { from: 18 }, job_business: { from: 18 }, education: { from: 5 }, health: { from: 0 },
};
// Age by which a one-time event has normally happened, from the chart's own delay factors.
function usualBy(qid, d) {
  const m = d.areas.find((x) => x.id === 'marriage');
  const ds = (m && m.delayScore) || 0;
  const marry = ds >= 4 ? 34 : ds >= 2 ? 31 : 28;
  if (qid === 'children') { const c = d.areas.find((x) => x.id === 'children'); return marry + 4 + ((c && c.delays.length >= 2) ? 2 : 0); }
  return marry;
}
// Every Antardasha between two dates whose lords signify the matter (same rule as the future windows).
function dashaBetween(k, sigs, from, to) {
  const out = [];
  for (const m of k.dasha.maha) {
    if (m.end < from || m.start > to) continue;
    for (const s of m.sub) {
      if (s.end < from || s.start > to) continue;
      const score = periodScore(k, sigs, m.lord, s.lord);
      if (score) out.push({ maha: m.lord, antar: s.lord, start: s.start < from ? from : s.start, end: s.end > to ? to : s.end, score });
    }
  }
  return out;
}
// Pratyantars (sub-sub-periods) of the next three years whose lord also brings the matter, inside
// Antardashas that bring it. Those that fall in a Jupiter-Saturn transit window come first.
export function pratyantarWindows(k, sigs, transits, now, years = 3, limit = 4) {
  const out = [], end = now.getTime() + years * YEAR;
  for (const m of k.dasha.maha) for (const s of m.sub) {
    if (s.end <= now || s.start.getTime() > end || !periodScore(k, sigs, m.lord, s.lord)) continue;
    for (const p of s.sub || []) {
      const w = lordWeight(k, sigs, p.lord);
      if (!w || p.end <= now || p.start.getTime() > end) continue;
      const transit = transits.some((t) => t.start < p.end && t.end > p.start);
      out.push({ maha: m.lord, antar: s.lord, praty: p.lord, start: p.start < now ? now : p.start, end: p.end, transit, score: w + (transit ? 1 : 0) + periodScore(k, sigs, m.lord, s.lord) / 2 });
    }
  }
  return out.sort((x, y) => y.score - x.score || x.start - y.start).slice(0, limit).sort((x, y) => x.start - y.start);
}
const dtCache = new WeakMap();
function transitBetween(k, house, from, to) {
  let c = dtCache.get(k); if (!c) dtCache.set(k, (c = {}));
  const key = `${house}|${from.getTime()}|${to.getTime()}`;
  return c[key] || (c[key] = doubleTransit(k, house, from, (to - from) / YEAR));
}
function overlapAll(dw, tw) {
  const out = [];
  for (const d of dw) for (const t of tw) {
    const s = Math.max(d.start.getTime(), t.start.getTime()), e = Math.min(d.end.getTime(), t.end.getTime());
    if (e - s > 30 * DAY) out.push({ start: new Date(s), end: new Date(e), maha: d.maha, antar: d.antar, score: d.score });
  }
  return out.sort((a, b) => a.start - b.start);
}
const ageAt = (k, t) => Math.floor((t - new Date(k.input.birthUtc)) / YEAR);
// Check a year the person gave against the chart: was a period of the planets that bring
// this matter running, and was the Jupiter-Saturn double transit on the house?
function checkYear(k, sigs, house, year) {
  const ys = new Date(year, 0, 1), ye = new Date(year, 11, 31, 23, 59);
  const dw = dashaBetween(k, sigs, ys, ye);
  const tw = transitBetween(k, house, new Date(year - 1, 0, 1), new Date(year + 1, 11, 31)).filter((w) => w.end > ys && w.start < ye);
  const both = overlapAll(dw, tw).length > 0;
  return { dw, tw, both, kind: both ? 'both' : dw.length ? 'dasha' : tw.length ? 'transit' : 'none' };
}

// Local calendar date (the same day the report shows), not the UTC one.
const ymd = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

// Main entry. Returns { title, verdict, blocks: [{ h, items[] }], facts } for one question.
export function answer(k, a, d, qid, now = new Date(), status = {}) {
  const Q = QUESTIONS.find((x) => x.id === qid);
  const ar = Q.area === 'inheritance' ? inheritanceArea(k, a, now) : d.areas.find((x) => x.id === Q.area);
  const sig = areaSignals(ar);
  const sigs = ar.sigs || significators(k, ar.houses, ar.karakas || []);
  const age = (now - new Date(k.input.birthUtc)) / YEAR;
  const blocks = [];
  const facts = { question: plain(Q.q()), area: plain(ar.title), houses: ar.houses, strength: ar.score, verdict: ar.verdict, age: Math.floor(age) };

  // 1. Promise
  const lean = sig.kind === 'mixed' ? (sig.p - sig.m >= 2 ? 'leanGood' : sig.m - sig.p >= 2 ? 'leanHard' : 'mixed') : sig.kind;
  const promise = {
    clearGood: L(`Yes, well promised: ${sig.p} supporting and ${sig.m} challenging factors, so the chart clearly supports this.`, `हाँ, अच्छे योग: ${sig.p} सहायक और ${sig.m} चुनौतीपूर्ण कारक, इसलिए कुंडली इसे साफ़ समर्थन देती है।`),
    leanGood: L(`Promised, with some obstacles: ${sig.p} supporting against ${sig.m} challenging factors, so it happens, though not without hurdles.`, `योग है, कुछ बाधाओं के साथ: ${sig.m} चुनौतीपूर्ण के मुकाबले ${sig.p} सहायक कारक, इसलिए होगा, पर रुकावटों के साथ।`),
    mixed: L(`Mixed: ${sig.p} supporting and ${sig.m} challenging factors are about equal, so timing and effort decide the result.`, `मिला-जुला: ${sig.p} सहायक और ${sig.m} चुनौतीपूर्ण कारक लगभग बराबर, इसलिए समय और प्रयास परिणाम तय करते हैं।`),
    leanHard: L(`Promised, but slowly: ${sig.m} challenging against ${sig.p} supporting factors, so it needs more time, effort and remedies.`, `योग है, पर धीरे: ${sig.p} सहायक के मुकाबले ${sig.m} चुनौतीपूर्ण कारक, इसलिए अधिक समय, प्रयास और उपाय चाहिए।`),
    clearHard: L(`Difficult: ${sig.m} challenging against only ${sig.p} supporting factors, so results come late or need strong remedies and persistence.`, `कठिन: केवल ${sig.p} सहायक के मुकाबले ${sig.m} चुनौतीपूर्ण कारक, इसलिए फल देर से या मज़बूत उपाय और लगन से मिलते हैं।`),
  }[lean];
  facts.promise = plain(promise);
  facts.supporting = ar.plus.map((x) => plain(x.t || x));
  facts.challenging = ar.minus.map((x) => plain(x.t || x));
  facts.summary = plain(ar.summary);

  // 2. Delays
  facts.delays = (ar.delays || []).map(plain);

  // 3. Timing: dasha windows + Jupiter-Saturn double transit on the main house.
  const tr = (ar.transits && ar.transits.length) ? ar.transits : (Q.id === 'health' ? [] : doubleTransit(k, Q.house, now, 10).slice(0, 4));
  const best = Q.id === 'health' ? [] : overlaps(ar.timing, tr);
  const link = nowLink(k, sigs, now);
  facts.dashaWindows = ar.timing.map((w) => ({ from: ymd(w.start), to: ymd(w.end), mahadasha: w.maha, antardasha: w.antar }));
  facts.transitWindows = tr.map((w) => ({ from: ymd(w.start), to: ymd(w.end) }));
  facts.bestWindows = best.map((w) => ({ from: ymd(w.start), to: ymd(w.end), mahadasha: w.maha, antardasha: w.antar }));
  facts.significators = sigs;
  const praty = Q.id === 'health' ? [] : pratyantarWindows(k, sigs, tr, now);
  facts.pratyantarWindows = praty.map((w) => ({ from: ymd(w.start), to: ymd(w.end), mahadasha: w.maha, antardasha: w.antar, pratyantar: w.praty, transitAgrees: w.transit }));

  // 4. The past: same rules from the age the matter becomes possible until today.
  const life = LIFE[Q.id] || { from: 18 };
  const st = life.status ? (status[life.status] || {}) : {};
  const born = new Date(k.input.birthUtc);
  const pastFrom = new Date(born.getTime() + life.from * YEAR);
  let pastBest = [], pastDasha = [];
  if (Q.id !== 'health' && now > pastFrom) {
    pastDasha = dashaBetween(k, sigs, pastFrom, now).filter((w) => w.end <= now);
    pastBest = overlapAll(pastDasha, transitBetween(k, Q.house, pastFrom, now)).filter((w) => w.end <= now);
  }
  const by = life.once ? usualBy(Q.id, d) : null;
  // For a first marriage or first child, the classical rule is the first strong period after the
  // matter becomes possible; only windows up to a few years past the usual age count.
  const inRange = (w) => by == null || ageAt(k, w.start) <= by + 3;
  const firstPast = life.once ? (pastBest.filter(inRange)[0] || pastDasha.filter((w) => w.score >= 2.2 && inRange(w))[0] || null) : null;
  const likelyDone = life.once && st.has == null && age >= by + 3 && !!firstPast;
  const yearCheck = st.has === true && st.year ? checkYear(k, sigs, Q.house, +st.year) : null;
  facts.age = Math.floor(age);
  facts.personSays = st.has == null ? 'not stated' : st.has ? `yes${st.year ? `, in ${st.year}` : ''}` : 'not yet';
  facts.pastStrongWindows = (life.once ? pastBest.slice(0, 6) : pastBest.slice(-6)).map((w) => ({ from: ymd(w.start), to: ymd(w.end), ageFrom: ageAt(k, w.start), ageTo: ageAt(k, w.end), mahadasha: w.maha, antardasha: w.antar }));
  if (life.once) { facts.usuallyHappensBy = by; facts.probablyAlreadyHappened = likelyDone; if (firstPast) facts.firstStrongPastWindow = { from: ymd(firstPast.start), to: ymd(firstPast.end), age: ageAt(k, firstPast.start) }; }
  if (yearCheck) facts.yearCheck = { year: +st.year, dashaMatches: yearCheck.dw.length > 0, transitMatches: yearCheck.tw.length > 0 };
  if (link) facts.currentDasha = { mahadasha: link.md.lord, until: ymd(link.md.end), antardasha: link.ad && link.ad.lord, antarUntil: link.ad && ymd(link.ad.end), mahaLinked: link.m, antarLinked: !!link.a };

  const nowLine = link ? (link.m || link.a
    ? L(`Your running period (${link.md.lord} Mahadasha${link.ad ? `, ${link.ad.lord} Antardasha until ${fmtDate(link.ad.end)}` : ''}) is connected to this matter${link.a ? ' right now' : ''}, so it is active.`, `आपकी चल रही अवधि (${pn(link.md.lord)} महादशा${link.ad ? `, ${pn(link.ad.lord)} अंतर्दशा ${fmtDate(link.ad.end)} तक` : ''}) इस विषय से जुड़ी है, इसलिए यह विषय अभी सक्रिय है।`)
    : L(`Your running period (${link.md.lord} Mahadasha${link.ad ? `, ${link.ad.lord} Antardasha` : ''}) is not directly connected to this matter, so it is not the main focus right now.`, `आपकी चल रही अवधि (${pn(link.md.lord)} महादशा${link.ad ? `, ${pn(link.ad.lord)} अंतर्दशा` : ''}) इस विषय से सीधे नहीं जुड़ी, इसलिए अभी यह मुख्य विषय नहीं है।`)) : '';

  const sigLine = L(`Planets that bring this matter: ${list(sigs)} (the lords and occupants of the ${list(ar.houses.map(ord))} house${ar.houses.length > 1 ? 's' : ''}, and the classical significators of this matter).`,
    `इस विषय को लाने वाले ग्रह: ${list(sigs.map(pn))} (${list(ar.houses.map(ord))} भाव के स्वामी और वहाँ बैठे ग्रह, और इस विषय के शास्त्रीय कारक)।`);

  const winItems = (ws) => ws.map((w) => `<b>${range(w)}</b>${w.maha ? ` (${L(`${w.maha}–${w.antar}`, `${pn(w.maha)}–${pn(w.antar)}`)})` : ''}`);
  // Shorter windows inside the running and coming periods, and why Rahu or Ketu is listed.
  const nodes = [...new Set([...ar.timing.flatMap((w) => [w.maha, w.antar]), ...praty.flatMap((w) => [w.antar, w.praty])])].filter((p) => actsFor(k, sigs, p));
  const nodeLines = nodes.map((p) => L(`${p} is counted because it acts for ${actsFor(k, sigs, p)}, the lord of the sign it sits in.`, `${pn(p)} को इसलिए गिना गया क्योंकि वे अपनी राशि के स्वामी ${pn(actsFor(k, sigs, p))} का फल देते हैं।`));
  const pratyBlock = { h: L('Shorter windows in the next 3 years (Pratyantar, the periods within an Antardasha)', 'अगले 3 वर्षों के छोटे समय (प्रत्यंतर, यानी अंतर्दशा के भीतर की अवधियाँ)'),
    items: praty.length ? [...praty.map((w) => `<b>${range(w)}</b> (${L(`${w.maha}–${w.antar}–${w.praty}`, `${pn(w.maha)}–${pn(w.antar)}–${pn(w.praty)}`)})${w.transit ? L(': the Jupiter–Saturn transit also agrees', ': गुरु-शनि गोचर भी साथ है') : ''}`), ...nodeLines] : nodeLines };
  let verdict, title = Q.q();

  if (Q.id === 'marriage_delay') {
    verdict = (ar.delays || []).length && !/No major delaying|कोई बड़ा देरी/.test(ar.delays[0])
      ? L(`${ar.delays.length} classical delay factor${ar.delays.length > 1 ? 's are' : ' is'} present. ${ar.badge ? plain(ar.badge) + '.' : ''}`, `${ar.delays.length} शास्त्रीय देरी कारक मौजूद। ${ar.badge ? plain(ar.badge) + '।' : ''}`)
      : L('No major delay factor is present; marriage happens when a supporting period runs.', 'कोई बड़ा देरी कारक नहीं; सहायक अवधि आने पर विवाह होता है।');
    blocks.push({ h: L('Why the delay (each factor from your chart)', 'देरी क्यों (हर कारक आपकी कुंडली से)'), items: ar.delays || [] });
    blocks.push({ h: L('What still supports marriage', 'विवाह को क्या सहारा देता है'), items: ar.plus.map((x) => x.t || x) });
    blocks.push({ h: (status.married || {}).has ? L('Periods ahead for married life', 'वैवाहिक जीवन के लिए आगे की अवधियाँ') : L('When the delay can end', 'देरी कब खत्म हो सकती है'), items: best.length ? winItems(best) : winItems(ar.timing.slice(0, 3)) });
    blocks.push({ h: L('What helps', 'क्या मदद करता है'), items: ar.remedies || [] });
  } else if (Q.id === 'job_business') {
    const jb = jobOrBusiness(k, a);
    verdict = { business: L('Your chart leans towards <b>business or self-employment</b>.', 'आपकी कुंडली <b>व्यवसाय या स्वरोज़गार</b> की ओर झुकती है।'),
      job: L('Your chart leans towards a <b>job or service</b>.', 'आपकी कुंडली <b>नौकरी या सेवा</b> की ओर झुकती है।'),
      both: L('Your chart supports <b>both</b>; a common path is a job first and your own work later, or a job with a side business.', 'आपकी कुंडली <b>दोनों</b> को समर्थन देती है; अक्सर पहले नौकरी और बाद में अपना काम, या नौकरी के साथ छोटा व्यवसाय ठीक रहता है।') }[jb.lean];
    facts.businessIndicators = jb.biz.map(plain); facts.jobIndicators = jb.job.map(plain); facts.lean = jb.lean;
    blocks.push({ h: L('Points for business', 'व्यवसाय के पक्ष में'), items: jb.biz.length ? jb.biz : [L('none of the classical business indicators is strong', 'व्यवसाय का कोई शास्त्रीय संकेत प्रबल नहीं')] });
    blocks.push({ h: L('Points for a job', 'नौकरी के पक्ष में'), items: jb.job.length ? jb.job : [L('none of the classical service indicators is strong', 'सेवा का कोई शास्त्रीय संकेत प्रबल नहीं')] });
    blocks.push({ h: L('Suitable fields', 'उपयुक्त क्षेत्र'), items: [plain(ar.summary)] });
    blocks.push({ h: L('Good periods for a career move', 'करियर में कदम के अच्छे समय'), items: best.length ? winItems(best) : winItems(ar.timing.slice(0, 3)) });
  } else {
    const firstBest = best[0], firstDasha = ar.timing[0];
    verdict = promise + ' ' + (Q.id === 'health'
      ? L('The periods below need extra care; they are not predictions of illness.', 'नीचे की अवधियों में अधिक ध्यान चाहिए; ये बीमारी की भविष्यवाणी नहीं हैं।')
      : firstBest ? (firstBest.start - now < 2 * DAY
        ? L(`A strong window is <b>running now, until ${fmtDate(firstBest.end)}</b>: both the dasha and the Jupiter–Saturn transit point to it.`, `एक प्रबल समय <b>अभी चल रहा है, ${fmtDate(firstBest.end)} तक</b>: दशा और गुरु-शनि गोचर दोनों इसकी ओर इशारा करते हैं।`)
        : L(`The strongest window starts <b>${fmtDate(firstBest.start)}</b>, when both the dasha and the Jupiter–Saturn transit point to it.`, `सबसे प्रबल समय <b>${fmtDate(firstBest.start)}</b> से शुरू होता है, जब दशा और गुरु-शनि गोचर दोनों इसकी ओर इशारा करते हैं।`)
          // A dasha-only period may come well before it: say so, instead of only naming the far date.
          + (firstDasha && firstBest.start - firstDasha.start > 180 * DAY ? ' ' + (firstDasha.start <= now
            ? L(`A supporting dasha period is already running until ${fmtDate(firstDasha.end)}.`, `एक सहायक दशा ${fmtDate(firstDasha.end)} तक अभी चल रही है।`)
            : L(`Before that, a supporting dasha period comes on ${fmtDate(firstDasha.start)}.`, `उससे पहले ${fmtDate(firstDasha.start)} से एक सहायक दशा आती है।`)) : ''))
      : firstDasha ? L(`The next supporting period starts <b>${fmtDate(firstDasha.start)}</b> (dasha); no Jupiter–Saturn transit overlaps it in the next 10 years, so expect a gradual rather than a sudden result.`, `अगली सहायक अवधि <b>${fmtDate(firstDasha.start)}</b> से (दशा); अगले 10 वर्षों में गुरु-शनि गोचर इससे नहीं मिलता, इसलिए अचानक नहीं, धीरे-धीरे परिणाम की अपेक्षा करें।`)
      : L('No strongly supporting period falls in the coming years; steady effort and remedies matter most.', 'आने वाले वर्षों में कोई प्रबल सहायक अवधि नहीं; लगातार प्रयास और उपाय सबसे अधिक मायने रखते हैं।'));
    if (ar.badge) blocks.push({ h: L('Expected age range (from the delay factors)', 'संभावित आयु (देरी कारकों से)'), items: [plain(ar.badge)] });
    if (best.length) blocks.push({ h: L('Strongest windows (dasha and transit agree)', 'सबसे प्रबल समय (दशा और गोचर दोनों)'), items: winItems(best) });
    blocks.push({ h: Q.id === 'health' ? L('Periods needing care (dasha of 6th/8th lords)', 'ध्यान की अवधियाँ (छठे/आठवें भाव के स्वामियों की दशा)') : L('Supporting dasha periods', 'सहायक दशा अवधियाँ'), items: ar.timing.map((w) => `<b>${range(w)}</b> (${L(`${w.maha}–${w.antar}`, `${pn(w.maha)}–${pn(w.antar)}`)})`) });
    blocks.push(pratyBlock);
    if (Q.id === 'children' && ar.second) blocks.push({ h: ar.second.title, items: [ar.second.text] });
    if (tr.length && Q.id !== 'health') blocks.push({ h: L(`Jupiter–Saturn double transit on your ${ord(Q.house)} house or its lord`, `आपके ${house(Q.house)} या उसके स्वामी पर गुरु-शनि का दोहरा गोचर`), items: tr.map((w) => range(w)) });
    blocks.push({ h: L('Why (factors from your chart)', 'क्यों (आपकी कुंडली के कारक)'), items: [...ar.plus.map((x) => '✅ ' + (x.t || x)), ...ar.minus.map((x) => '⚠️ ' + (x.t || x))] });
    if ((ar.delays || []).length) blocks.push({ h: L('Delay or caution factors', 'देरी या सावधानी के कारक'), items: ar.delays });
    if ((ar.remedies || []).length) blocks.push({ h: L('What helps', 'क्या मदद करता है'), items: ar.remedies.slice(0, 3) });
  }
  // Frame the answer by what has (probably) already happened.
  const ages = (w) => { const x = ageAt(k, w.start), y = ageAt(k, w.end); return x === y ? `${x}` : `${x}–${y}`; };
  const shownPast = life.once ? pastBest.slice(0, 4) : pastBest.slice(-4);
  const pastItems = shownPast.map((w) => `<b>${range(w)}</b> (${L(`age ${ages(w)}, ${w.maha}–${w.antar}`, `आयु ${ages(w)}, ${pn(w.maha)}–${pn(w.antar)}`)})`);
  const statusLead = {
    married: { yes: L('You are married, so the windows ahead are for married life: harmony, family events and the partner\'s fortunes, not for a first marriage.', 'आप विवाहित हैं, इसलिए आगे की अवधियाँ वैवाहिक जीवन के लिए हैं: सामंजस्य, पारिवारिक आयोजन और साथी का भाग्य, पहले विवाह के लिए नहीं।'),
      no: L('You are not married yet, so the windows below are for marriage itself.', 'आप अभी विवाहित नहीं हैं, इसलिए नीचे की अवधियाँ स्वयं विवाह के लिए हैं।') },
    children: { yes: L('You already have children, so the windows ahead are for another child or for your children\'s progress and milestones.', 'आपकी संतान है, इसलिए आगे की अवधियाँ अगली संतान या संतान की प्रगति और उपलब्धियों के लिए हैं।'),
      no: L('You do not have children yet, so the windows below are for the first child.', 'अभी संतान नहीं है, इसलिए नीचे की अवधियाँ पहली संतान के लिए हैं।') },
    house: { yes: L('You already own a home, so the windows ahead suit another property, renovation or a vehicle.', 'आपका अपना घर है, इसलिए आगे की अवधियाँ दूसरी संपत्ति, मरम्मत या वाहन के लिए अनुकूल हैं।'),
      no: L('You do not own a home yet, so the windows below are for buying the first one.', 'अभी अपना घर नहीं है, इसलिए नीचे की अवधियाँ पहला घर लेने के लिए हैं।') },
    abroad: { yes: L('You have already been abroad, so the windows ahead show further travel, a move or settlement.', 'आप विदेश जा चुके हैं, इसलिए आगे की अवधियाँ आगे की यात्रा, स्थानांतरण या बसने के लिए हैं।'),
      no: L('You have not lived abroad yet, so the windows below are for the first move.', 'आप अभी विदेश में नहीं रहे, इसलिए नीचे की अवधियाँ पहली बार जाने के लिए हैं।') },
  };
  let lead = '';
  if (life.status && st.has != null) lead = statusLead[life.status][st.has ? 'yes' : 'no'];
  else if (likelyDone) {
    lead = L(`<b>At ${Math.floor(age)}, this has most likely already happened.</b> It usually happens by about ${by} in your chart, and the first strong window after the usual age began was <b>${range(firstPast)}</b> (age ${ages(firstPast)}). If that is right, the windows below are for ${Q.id === 'children' ? 'another child or your children\'s milestones' : 'married life'}; if it has not happened yet, they are your next chances.`,
      `<b>${Math.floor(age)} वर्ष की आयु में, यह संभवतः पहले ही हो चुका है।</b> आपकी कुंडली में यह सामान्यतः लगभग ${by} वर्ष तक होता है, और उचित आयु के बाद पहला प्रबल समय <b>${range(firstPast)}</b> (आयु ${ages(firstPast)}) था। यदि ऐसा है, तो नीचे की अवधियाँ ${Q.id === 'children' ? 'अगली संतान या संतान की उपलब्धियों' : 'वैवाहिक जीवन'} के लिए हैं; यदि अभी नहीं हुआ, तो ये आपके अगले अवसर हैं।`);
  } else if (life.once && st.has == null && age >= by + 3) {
    lead = L(`At ${Math.floor(age)}, this has usually happened already (your chart's usual age is about ${by}). If it has, the windows below are for ${Q.id === 'children' ? 'another child' : 'married life'}; if not, they are your next chances.`, `${Math.floor(age)} वर्ष की आयु तक यह सामान्यतः हो चुका होता है (आपकी कुंडली में सामान्य आयु लगभग ${by})। यदि हो चुका है, तो नीचे की अवधियाँ ${Q.id === 'children' ? 'अगली संतान' : 'वैवाहिक जीवन'} के लिए हैं; यदि नहीं, तो ये आपके अगले अवसर हैं।`);
  }
  if (lead) {
    verdict = lead + ' ' + verdict;
    if (Q.id === 'marriage_delay' && (st.has === true || likelyDone)) title = L('What delayed or shaped my marriage?', 'मेरे विवाह में देरी या उसका स्वरूप किससे बना?');
  }
  if (yearCheck) {
    const per = yearCheck.dw.map((w) => L(`${w.maha}–${w.antar}`, `${pn(w.maha)}–${pn(w.antar)}`));
    const txt = {
      both: L(`✅ ${st.year} matches your chart well: a period of the planets that bring this matter was running (${list(per)}) and Jupiter and Saturn together were on the house or its lord. This also supports the birth time.`, `✅ ${st.year} आपकी कुंडली से अच्छा मेल खाता है: इस विषय को लाने वाले ग्रहों की अवधि चल रही थी (${list(per)}) और गुरु-शनि दोनों भाव या उसके स्वामी पर थे। यह जन्म समय की भी पुष्टि करता है।`),
      dasha: L(`✅ ${st.year} matches the dasha: a period of the planets that bring this matter was running (${list(per)}). The Jupiter–Saturn double transit was not on the house that year; that is common, as the dasha is the main trigger.`, `✅ ${st.year} दशा से मेल खाता है: इस विषय को लाने वाले ग्रहों की अवधि चल रही थी (${list(per)})। उस वर्ष गुरु-शनि का दोहरा गोचर भाव पर नहीं था; यह सामान्य है, क्योंकि मुख्य कारण दशा है।`),
      transit: L(`⚠️ ${st.year} matches only the Jupiter–Saturn transit, not the dasha. Events normally need the dasha, so check the birth time (Summary → Birth-time check) or the date of the event.`, `⚠️ ${st.year} केवल गुरु-शनि गोचर से मेल खाता है, दशा से नहीं। घटनाओं के लिए सामान्यतः दशा चाहिए, इसलिए जन्म समय (सारांश → जन्म-समय जाँच) या घटना की तिथि जाँचें।`),
      none: L(`⚠️ ${st.year} does not match: neither a period of the planets that bring this matter nor the Jupiter–Saturn transit was active. Check the birth time (Summary → Birth-time check) or the year.`, `⚠️ ${st.year} मेल नहीं खाता: न इस विषय के ग्रहों की अवधि थी, न गुरु-शनि गोचर। जन्म समय (सारांश → जन्म-समय जाँच) या वर्ष जाँचें।`),
    }[yearCheck.kind];
    blocks.unshift({ h: L(`Check against your own year (${st.year})`, `आपके बताए वर्ष (${st.year}) से जाँच`), items: [txt, (sigs.length >= 4 ? L(`How strong this check is: ${sigs.length} of the 9 planets bring this matter, so a dasha match is common; a mismatch says more than a match.`, `यह जाँच कितनी पक्की है: 9 में से ${sigs.length} ग्रह यह विषय लाते हैं, इसलिए दशा का मेल आम है; मेल न होना, मेल होने से अधिक बताता है।`)
      : L(`How strong this check is: only ${sigs.length} of the 9 planets bring this matter, so a match is meaningful.`, `यह जाँच कितनी पक्की है: 9 में से केवल ${sigs.length} ग्रह यह विषय लाते हैं, इसलिए मेल होना महत्वपूर्ण है।`))] });
  }
  if (pastItems.length && Q.id !== 'health') blocks.push({ h: L('Strong windows that have already passed (dasha and transit agreed)', 'बीत चुके प्रबल समय (दशा और गोचर दोनों)'), items: [...pastItems, L('If the matter moved forward in one of these, that confirms how your chart times it.', 'यदि इनमें से किसी समय यह विषय आगे बढ़ा, तो यह पुष्टि करता है कि आपकी कुंडली समय कैसे बताती है।')] });
  blocks.unshift({ h: L('Right now', 'अभी'), items: [nowLine, sigLine].filter(Boolean) });
  if (ar.note && st.has == null && !likelyDone) blocks.push({ h: L('Note', 'ध्यान दें'), items: [ar.note] });
  facts.verdictShown = plain(verdict);
  return { title, verdict, blocks, facts, status: life.status || null, statusValue: st };
}

// Pick the question that best matches typed text (English, Hindi or Hinglish keywords).
const KEYS = [
  ['marriage_delay', /(delay|late|der|देर|देरी).*(marr|shaadi|shadi|vivah|विवाह|शादी)|(marr|shaadi|shadi|vivah|विवाह|शादी).*(delay|late|der|देर|देरी)/i],
  ['marriage_when', /marr|wedding|spouse|husband|wife|partner|love|shaadi|byah|shadi|vivah|rishta|विवाह|शादी|पति|पत्नी|रिश्त/i],
  ['job_business', /business.*job|job.*business|naukri.*vyapar|vyapar|व्यापार|व्यवसाय|बिज़नेस|बिजनेस/i],
  ['inheritance', /inherit|ancestral|ancestor|paitrik|paitruk|virasat|pushtaini|hissa|पैतृक|विरासत|पुश्तैनी|हिस्सा|हिस्से/i],
  ['money_when', /money|wealth|income|rich|finance|earn|salary|paisa|paise|dhan|kamai|धन|पैसा|पैसे|आय|कमाई/i],
  ['career_when', /career|job|promotion|naukri|work|govt|government|sarkari|सरकारी|नौकरी|करियर|पदोन्नति|प्रमोशन/i],
  ['foreign', /abroad|foreign|videsh|visa|settle|विदेश/i],
  ['children', /child|baby|kids|pregnan|santan|bachch|aulad|औलाद|संतान|बच्च/i],
  ['property', /house|home|property|land|flat|ghar|makan|घर|मकान|संपत्ति|ज़मीन|जमीन/i],
  ['health', /health|disease|illness|sick|swasthya|bimar|स्वास्थ्य|बीमार|रोग/i],
  ['education', /study|studies|exam|education|degree|padhai|पढ़ाई|परीक्षा|शिक्षा/i],
];
export const matchQuestion = (text) => (KEYS.find(([, re]) => re.test(text)) || [null])[0];

// Compact chart facts for the AI helper (only computed values, nothing else).
export function chartFacts(k, a, d, now = new Date(), status = {}) {
  const P = k.planets;
  const [md, ad] = currentDasha(k.dasha, now);
  return {
    gender: k.input.gender || '', age: Math.floor((now - new Date(k.input.birthUtc)) / YEAR),
    lagna: SIGNS[k.lagna.sign], lagnaLord: SIGN_LORD[k.lagna.sign], moonSign: SIGNS[P.Moon.sign], nakshatra: k.janmaNakshatra.name,
    planets: Object.fromEntries(Object.keys(P).map((p) => [p, { sign: SIGNS[P[p].sign], house: P[p].house, strength: a.strength[p].label, natureForLagna: a.fn[p].nature }])),
    houses: 'whole-sign houses counted from the Lagna (1 = Lagna)',
    currentDasha: md ? { mahadasha: md.lord, until: ymd(md.end), antardasha: ad && ad.lord, antarUntil: ad && ymd(ad.end) } : null,
    lifeAreas: d.areas.filter((ar) => ar.id !== 'parents' || !ar.legacy.length).map((ar) => ({ id: ar.id, strength: ar.score, verdict: ar.verdict })),
    doshas: a.doshas.filter((x) => x.present).map((x) => plain(x.name)),
    mainGemstone: (() => { const m = a.gems && a.gems.stones.find((x) => x.main); return m ? { planet: m.planet, verdict: m.verdict, meaning: { recommended: 'recommended', optional: 'optional, not needed because the planet is already strong', caution: 'only after a trial and an astrologer\'s check' }[m.verdict] } : null; })(),
    today: ymd(now),
    // Only the four life-stage answers are shared; whether a parent has passed away stays on the device.
    personSays: Object.fromEntries(Object.entries(status).filter(([key]) => STATUS[key]).map(([key, v]) => [{ married: 'married', children: 'hasChildren', house: 'ownsHome', abroad: 'beenAbroad' }[key], v.has ? (v.year ? `yes, since ${v.year}` : 'yes') : 'not yet'])),
    answerRules: [
      'Copy dates exactly as written in these facts (YYYY-MM-DD) and write them as day month year; never shift a date.',
      'In Hindi write only Devanagari: planets as सूर्य, चंद्र, मंगल, बुध, गुरु, शुक्र, शनि, राहु, केतु; houses as words (सातवाँ भाव, आठवाँ भाव); signs in Hindi (मेष ... मीन). No English words or Latin letters.',
      'Mention a gemstone only if the question asks about remedies or stones, and then only with its verdict from mainGemstone.meaning.',
      'Add a doctor note only for health questions.',
      'Use the person\'s age and personSays. If they say it already happened (married, has children...), never predict it as a first event: talk about the next stage (married life, another child). If topic.probablyAlreadyHappened is true, say first that it has most likely already happened, with topic.firstStrongPastWindow, then the next windows. If topic.yearCheck exists, say whether that year matches the chart.',
      'Lead with the direct answer to the question in 1-2 sentences, then the reasons, then the windows.',
      'List at most 3 windows, from bestWindows (use dashaWindows only if bestWindows is empty); do not list both. If pratyantarWindows has one in the next 12 months, you may add it as a shorter window. The app already shows the full list below your answer.',
      'transitWindows and bestWindows come from the Jupiter–Saturn double transit (Hindi: गुरु-शनि का दोहरा गोचर), never from Rahu or Ketu.',
      'Call the 6th, 8th and 12th houses difficult houses (Hindi: दुःस्थान). Keep the whole answer under 170 words. No English words in brackets in a Hindi answer.',
    ],
  };
}
export { houseShort };
