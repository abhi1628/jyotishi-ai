// "Ask": answers to common questions worked out from the chart by classical rules.
// Every answer has three parts: (1) is it promised (house, lord, karaka, divisional chart),
// (2) what delays or blocks it, (3) when: Vimshottari periods of the planets that signify
// it, narrowed by the Jupiter-Saturn double transit. Windows where both agree are the
// strongest. Nothing here is a guess: each line names the factor it comes from.
import { L, pn, ord, house, list, fmtDate } from './i18n.js';
import { SIGN_LORD, SIGNS } from './data.js';
import { lordOf, doubleTransit } from './reading.js';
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
  const m = sigs.includes(md.lord), a = ad && sigs.includes(ad.lord);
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

// Local calendar date (the same day the report shows), not the UTC one.
const ymd = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

// Main entry. Returns { title, verdict, blocks: [{ h, items[] }], facts } for one question.
export function answer(k, a, d, qid, now = new Date()) {
  const Q = QUESTIONS.find((x) => x.id === qid);
  const ar = d.areas.find((x) => x.id === Q.area);
  const sig = areaSignals(ar);
  const sigs = significators(k, ar.houses, ar.karakas || []);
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
  if (link) facts.currentDasha = { mahadasha: link.md.lord, until: ymd(link.md.end), antardasha: link.ad && link.ad.lord, antarUntil: link.ad && ymd(link.ad.end), mahaLinked: link.m, antarLinked: !!link.a };

  const nowLine = link ? (link.m || link.a
    ? L(`Your running period (${link.md.lord} Mahadasha${link.ad ? `, ${link.ad.lord} Antardasha until ${fmtDate(link.ad.end)}` : ''}) is connected to this matter${link.a ? ' right now' : ''}, so it is active.`, `आपकी चल रही अवधि (${pn(link.md.lord)} महादशा${link.ad ? `, ${pn(link.ad.lord)} अंतर्दशा ${fmtDate(link.ad.end)} तक` : ''}) इस विषय से जुड़ी है, इसलिए यह विषय अभी सक्रिय है।`)
    : L(`Your running period (${link.md.lord} Mahadasha${link.ad ? `, ${link.ad.lord} Antardasha` : ''}) is not directly connected to this matter, so it is not the main focus right now.`, `आपकी चल रही अवधि (${pn(link.md.lord)} महादशा${link.ad ? `, ${pn(link.ad.lord)} अंतर्दशा` : ''}) इस विषय से सीधे नहीं जुड़ी, इसलिए अभी यह मुख्य विषय नहीं है।`)) : '';

  const sigLine = L(`Planets that bring this matter: ${list(sigs)} (lords and occupants of the ${list(ar.houses.map(ord))} house${ar.houses.length > 1 ? 's' : ''}${(ar.karakas || []).length ? `, plus the significator ${list(ar.karakas)}` : ''}).`,
    `इस विषय को लाने वाले ग्रह: ${list(sigs.map(pn))} (${list(ar.houses.map(ord))} भाव के स्वामी और वहाँ बैठे ग्रह${(ar.karakas || []).length ? `, और कारक ${list(ar.karakas.map(pn))}` : ''})।`);

  const winItems = (ws) => ws.map((w) => `<b>${range(w)}</b>${w.maha ? ` (${L(`${w.maha}–${w.antar}`, `${pn(w.maha)}–${pn(w.antar)}`)})` : ''}`);
  let verdict, title = Q.q();

  if (Q.id === 'marriage_delay') {
    verdict = (ar.delays || []).length && !/No major delaying|कोई बड़ा देरी/.test(ar.delays[0])
      ? L(`${ar.delays.length} classical delay factor${ar.delays.length > 1 ? 's are' : ' is'} present. ${ar.badge ? plain(ar.badge) + '.' : ''}`, `${ar.delays.length} शास्त्रीय देरी कारक मौजूद। ${ar.badge ? plain(ar.badge) + '।' : ''}`)
      : L('No major delay factor is present; marriage happens when a supporting period runs.', 'कोई बड़ा देरी कारक नहीं; सहायक अवधि आने पर विवाह होता है।');
    blocks.push({ h: L('Why the delay (each factor from your chart)', 'देरी क्यों (हर कारक आपकी कुंडली से)'), items: ar.delays || [] });
    blocks.push({ h: L('What still supports marriage', 'विवाह को क्या सहारा देता है'), items: ar.plus.map((x) => x.t || x) });
    blocks.push({ h: L('When the delay can end', 'देरी कब खत्म हो सकती है'), items: best.length ? winItems(best) : winItems(ar.timing.slice(0, 3)) });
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
        : L(`The strongest window starts <b>${fmtDate(firstBest.start)}</b>, when both the dasha and the Jupiter–Saturn transit point to it.`, `सबसे प्रबल समय <b>${fmtDate(firstBest.start)}</b> से शुरू होता है, जब दशा और गुरु-शनि गोचर दोनों इसकी ओर इशारा करते हैं।`))
      : firstDasha ? L(`The next supporting period starts <b>${fmtDate(firstDasha.start)}</b> (dasha); no Jupiter–Saturn transit overlaps it in the next 10 years, so expect a gradual rather than a sudden result.`, `अगली सहायक अवधि <b>${fmtDate(firstDasha.start)}</b> से (दशा); अगले 10 वर्षों में गुरु-शनि गोचर इससे नहीं मिलता, इसलिए अचानक नहीं, धीरे-धीरे परिणाम की अपेक्षा करें।`)
      : L('No strongly supporting period falls in the coming years; steady effort and remedies matter most.', 'आने वाले वर्षों में कोई प्रबल सहायक अवधि नहीं; लगातार प्रयास और उपाय सबसे अधिक मायने रखते हैं।'));
    if (ar.badge) blocks.push({ h: L('Expected age range (from the delay factors)', 'संभावित आयु (देरी कारकों से)'), items: [plain(ar.badge)] });
    if (best.length) blocks.push({ h: L('Strongest windows (dasha and transit agree)', 'सबसे प्रबल समय (दशा और गोचर दोनों)'), items: winItems(best) });
    blocks.push({ h: Q.id === 'health' ? L('Periods needing care (dasha of 6th/8th lords)', 'ध्यान की अवधियाँ (छठे/आठवें भाव के स्वामियों की दशा)') : L('Supporting dasha periods', 'सहायक दशा अवधियाँ'), items: ar.timing.map((w) => `<b>${range(w)}</b> (${L(`${w.maha}–${w.antar}`, `${pn(w.maha)}–${pn(w.antar)}`)})`) });
    if (tr.length && Q.id !== 'health') blocks.push({ h: L(`Jupiter–Saturn double transit on your ${ord(Q.house)} house or its lord`, `आपके ${house(Q.house)} या उसके स्वामी पर गुरु-शनि का दोहरा गोचर`), items: tr.map((w) => range(w)) });
    blocks.push({ h: L('Why (factors from your chart)', 'क्यों (आपकी कुंडली के कारक)'), items: [...ar.plus.map((x) => '✅ ' + (x.t || x)), ...ar.minus.map((x) => '⚠️ ' + (x.t || x))] });
    if ((ar.delays || []).length) blocks.push({ h: L('Delay or caution factors', 'देरी या सावधानी के कारक'), items: ar.delays });
    if ((ar.remedies || []).length) blocks.push({ h: L('What helps', 'क्या मदद करता है'), items: ar.remedies.slice(0, 3) });
  }
  blocks.unshift({ h: L('Right now', 'अभी'), items: [nowLine, sigLine].filter(Boolean) });
  if (ar.note) blocks.push({ h: L('Note', 'ध्यान दें'), items: [ar.note] });
  facts.verdictShown = plain(verdict);
  return { title, verdict, blocks, facts };
}

// Pick the question that best matches typed text (English, Hindi or Hinglish keywords).
const KEYS = [
  ['marriage_delay', /(delay|late|der|देर|देरी).*(marr|shaadi|shadi|vivah|विवाह|शादी)|(marr|shaadi|shadi|vivah|विवाह|शादी).*(delay|late|der|देर|देरी)/i],
  ['marriage_when', /marr|wedding|spouse|husband|wife|partner|love|shaadi|byah|shadi|vivah|rishta|विवाह|शादी|पति|पत्नी|रिश्त/i],
  ['job_business', /business.*job|job.*business|naukri.*vyapar|vyapar|व्यापार|व्यवसाय|बिज़नेस|बिजनेस/i],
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
export function chartFacts(k, a, d, now = new Date()) {
  const P = k.planets;
  const [md, ad] = currentDasha(k.dasha, now);
  return {
    gender: k.input.gender || '', age: Math.floor((now - new Date(k.input.birthUtc)) / YEAR),
    lagna: SIGNS[k.lagna.sign], lagnaLord: SIGN_LORD[k.lagna.sign], moonSign: SIGNS[P.Moon.sign], nakshatra: k.janmaNakshatra.name,
    planets: Object.fromEntries(Object.keys(P).map((p) => [p, { sign: SIGNS[P[p].sign], house: P[p].house, strength: a.strength[p].label, natureForLagna: a.fn[p].nature }])),
    houses: 'whole-sign houses counted from the Lagna (1 = Lagna)',
    currentDasha: md ? { mahadasha: md.lord, until: ymd(md.end), antardasha: ad && ad.lord, antarUntil: ad && ymd(ad.end) } : null,
    lifeAreas: d.areas.map((ar) => ({ id: ar.id, strength: ar.score, verdict: ar.verdict })),
    doshas: a.doshas.filter((x) => x.present).map((x) => plain(x.name)),
    mainGemstone: (() => { const m = a.gems && a.gems.stones.find((x) => x.main); return m ? { planet: m.planet, verdict: m.verdict, meaning: { recommended: 'recommended', optional: 'optional, not needed because the planet is already strong', caution: 'only after a trial and an astrologer\'s check' }[m.verdict] } : null; })(),
    today: ymd(now),
    answerRules: [
      'Copy dates exactly as written in these facts (YYYY-MM-DD) and write them as day month year; never shift a date.',
      'In Hindi write only Devanagari: planets as सूर्य, चंद्र, मंगल, बुध, गुरु, शुक्र, शनि, राहु, केतु; houses as words (सातवाँ भाव, आठवाँ भाव); signs in Hindi (मेष ... मीन). No English words or Latin letters.',
      'Mention a gemstone only if the question asks about remedies or stones, and then only with its verdict from mainGemstone.meaning.',
      'Add a doctor note only for health questions.',
      'Lead with the direct answer to the question in 1-2 sentences, then the reasons, then the windows.',
      'List at most 3 windows, from bestWindows (use dashaWindows only if bestWindows is empty); do not list both. The app already shows the full list below your answer.',
      'transitWindows and bestWindows come from the Jupiter–Saturn double transit (Hindi: गुरु-शनि का दोहरा गोचर), never from Rahu or Ketu.',
      'Call the 6th, 8th and 12th houses difficult houses (Hindi: दुःस्थान). Keep the whole answer under 170 words. No English words in brackets in a Hindi answer.',
    ],
  };
}
export { houseShort };
