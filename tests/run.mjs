// Regression tests: node tests/run.mjs
// Loads the same vendored Astronomy Engine build the website uses.
import fs from 'fs';
import vm from 'vm';
import assert from 'assert/strict';

const ctx = { Date, Math, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../js/vendor/astronomy.browser.min.js', import.meta.url), 'utf8'), ctx);
globalThis.Astronomy = ctx.Astronomy;

const { ayanamsaAt, ascendant, planetPositions, setNodeMode } = await import('../js/astro.js');
const { buildKundli, currentDasha } = await import('../js/kundli.js');
const { fullAnalysis } = await import('../js/analysis.js');
const { deepReading } = await import('../js/reading.js');
const { localToUtc } = await import('../js/geo.js');
const { SIGNS, SIGN_LORD } = await import('../js/data.js');
const { setLang } = await import('../js/i18n.js');
const { doshaText, section } = await import('../js/explain.js');

let passed = 0;
// Optional: `node tests/run.mjs "Ask|Gem"` runs only the tests whose name matches.
const only = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
const test = (name, fn) => { if (only && !only.test(name)) return; fn(); passed++; console.log('✓', name); };
const dmsToDeg = (d, m, s) => d + m / 60 + s / 3600;

test('Lahiri ayanamsa matches published tables (Jagannatha Hora, 1 Jan 00:00 UT)', () => {
  for (const [y, d, m, s] of [[1950, 23, 9, 28], [2000, 23, 51, 12], [2020, 24, 7, 55], [2025, 24, 12, 23]]) {
    const got = ayanamsaAt(new Date(Date.UTC(y, 0, 1)));
    assert.ok(Math.abs(got - dmsToDeg(d, m, s)) < 3 / 3600, `${y}: ${got}`);
  }
});

test('Ascendant lies on the eastern horizon', () => {
  const A = globalThis.Astronomy;
  const date = new Date('1990-06-15T03:10Z'), lat = 19.07, lon = 72.88;
  const r = ascendant(date, lat, lon);
  const t = A.MakeTime(date), rad = Math.PI / 180;
  const trop = (r.asc + r.ayanamsa) * rad, eps = A.e_tilt(t).tobl * rad;
  const ra = Math.atan2(Math.sin(trop) * Math.cos(eps), Math.cos(trop)), dec = Math.asin(Math.sin(eps) * Math.sin(trop));
  const H = (A.SiderealTime(t) * 15 + lon) * rad - ra;
  const alt = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(H));
  assert.ok(Math.abs(alt) < 1e-6 && Math.sin(H) < 0);
});

test('Historical Indian time zone (1943 war time +06:30)', () => {
  const r = localToUtc({ year: 1943, month: 5, day: 10, hour: 10, minute: 0 }, 'Asia/Kolkata');
  assert.equal(r.offsetMinutes, 390);
});

test('Mahatma Gandhi chart (2 Oct 1869, 07:11 LMT, Porbandar) matches the classical chart', () => {
  const lat = 21.6417, lon = 69.6293;
  const birthUtc = new Date(Date.UTC(1869, 9, 2, 7, 11) - (lon / 15) * 3600000);
  const k = buildKundli({ name: 'G', birthUtc, lat, lon });
  assert.equal(SIGNS[k.lagna.sign], 'Libra');
  const expect = { Sun: 'Virgo', Moon: 'Cancer', Mars: 'Libra', Mercury: 'Libra', Jupiter: 'Aries', Venus: 'Libra', Saturn: 'Scorpio', Rahu: 'Cancer', Ketu: 'Capricorn' };
  for (const [p, s] of Object.entries(expect)) assert.equal(SIGNS[k.planets[p].sign], s, p);
  assert.equal(k.janmaNakshatra.name, 'Ashlesha');
  assert.equal(k.panchang.vara.split(' ')[0], 'Shanivar');
  assert.equal(k.dasha.balance.lord, 'Mercury');
  const a = fullAnalysis(k, new Date('2025-01-01'));
  assert.ok(a.yogas.some((y) => y.name.startsWith('Malavya')));
  assert.ok(a.doshas.some((d) => d.name === 'Grahan Dosha'));
  assert.equal(a.fn.Saturn.nature, 'Yogakaraka');
  assert.equal(currentDasha(k.dasha, new Date('1947-08-15'))[0].lord, 'Jupiter');
});

const fixtures = JSON.parse(fs.readFileSync(new URL('./swisseph-fixtures.json', import.meta.url), 'utf8'));
const arcsec = (a, b) => Math.abs(((a - b + 540) % 360) - 180) * 3600;

test(`Planets, nodes and ascendant match Swiss Ephemeris (Lahiri) on ${fixtures.length} charts incl. Sachin, SRK, Ambani, Amitabh`, () => {
  let worst = { planet: 0, node: 0, asc: 0 };
  for (const f of fixtures) {
    const d = new Date(f.utcMs);
    setNodeMode('mean');
    const pos = planetPositions(d);
    for (const p of ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']) {
      const e = arcsec(pos[p].lon, f[p]); worst.planet = Math.max(worst.planet, e);
      assert.ok(e < 30, `${f.name} ${p} off by ${e.toFixed(1)}"`);
    }
    const em = arcsec(pos.Rahu.lon, f.RahuMean); worst.node = Math.max(worst.node, em);
    assert.ok(em < 5, `${f.name} mean node off by ${em.toFixed(1)}"`);
    setNodeMode('true');
    const et = arcsec(planetPositions(d).Rahu.lon, f.RahuTrue); worst.node = Math.max(worst.node, et);
    assert.ok(et < 60, `${f.name} true node off by ${et.toFixed(1)}"`);
    setNodeMode('mean');
    const ea = arcsec(ascendant(d, f.lat, f.lon).asc, f.Asc); worst.asc = Math.max(worst.asc, ea);
    assert.ok(ea < 5, `${f.name} ascendant off by ${ea.toFixed(1)}"`);
  }
  console.log(`   worst error: planets ${worst.planet.toFixed(1)}", nodes ${worst.node.toFixed(1)}", ascendant ${worst.asc.toFixed(1)}"`);
});

test('Amitabh Bachchan matches AstroSage published positions within 2 arc-minutes', () => {
  const birthUtc = new Date(Date.UTC(1942, 9, 11, 16, 0) - 5.5 * 3600000);
  const k = buildKundli({ name: 'AB', birthUtc, lat: 25 + 57 / 60, lon: 81 + 50 / 60 });
  const ref = { Lagna: [10, 21, 26, 42], Moon: [6, 10, 54, 35], Sun: [5, 24, 25, 38], Mars: [5, 22, 39, 14], Mercury: [5, 23, 36, 15], Jupiter: [3, 0, 32, 57], Venus: [5, 15, 15, 7], Saturn: [1, 19, 13, 22], Rahu: [4, 8, 46, 32] };
  for (const [p, [sign, d, m, s]] of Object.entries(ref)) {
    const lon = p === 'Lagna' ? k.lagna.lon : k.planets[p].lon;
    assert.ok(arcsec(lon, sign * 30 + dmsToDeg(d, m, s)) < 120, p);
  }
});

test('Deep reading runs for every fixture chart without errors', () => {
  for (const f of fixtures) {
    const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
    k.input.gender = 'female';
    const a = fullAnalysis(k, new Date('2026-01-01'));
    const d = deepReading(k, a, new Date('2026-01-01'));
    assert.ok(d.areas.length >= 9 && d.king.lines.length >= 3);
    for (const ar of d.areas) assert.ok(ar.score >= 0 && ar.score <= 100 && ar.summary.length > 20, ar.id);
  }
});

test('Hindi reading is fully translated and every dosha has an explanation', () => {
  const latin = /[A-Za-z]{4,}/g;
  // Words allowed to stay in Latin script inside Hindi text (chart codes, proper names, units).
  const allowed = /^(Navamsa|Rashi|Kumbh|Google|Maps|UTC|IST|Swiss|Ephemeris|Shashtiamsa|Kaal|Sarp)$/;
  setLang('hi');
  try {
    for (const f of fixtures) {
      const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
      k.input.gender = 'male';
      const a = fullAnalysis(k, new Date('2026-01-01'));
      const d = deepReading(k, a, new Date('2026-01-01'));
      const texts = [
        ...a.houseEffects.flatMap((e) => [e.good, e.bad, e.owns]), ...a.doshas.flatMap((x) => [x.name, x.detail, ...(x.remedies || [])]),
        ...a.yogas.flatMap((y) => [y.name, y.detail]), ...a.karmic.items.flatMap((x) => [x.title, x.text]),
        ...d.king.lines, ...d.insights, ...d.shaap.flatMap((x) => [x.name, x.why]), ...d.rel.conj.map((c) => c.text), ...d.rel.aspects.map((c) => c.text),
        ...d.areas.flatMap((ar) => [ar.title, ar.summary, ...ar.delays, ...ar.plus.map((x) => x.t || x), ...ar.minus.flatMap((x) => [x.t, x.why]), ...ar.remedies]),
        ...a.remedies.flatMap((r) => [r.why, r.fast, r.gemAdvice]), ...d.areas.flatMap((ar) => [ar.bodyLead || '', ...(ar.tendencies || []).flatMap((t) => [t.issues, ...t.why])]),
      ];
      for (const tx of texts) {
        const bad = (String(tx).replace(/<[^>]+>/g, '').replace(/"[^"]*"/g, '').match(latin) || []).filter((w) => !allowed.test(w));
        assert.equal(bad.length, 0, `untranslated: ${bad.join(' ')} in: ${tx}`);
      }
      for (const x of a.doshas) assert.ok(doshaText(x.key).length > 50, x.key);
    }
    assert.ok(section('dasha').includes('अंतर्दशा'));
  } finally { setLang('en'); }
});

const { fastPlan, ageAt, functionalNature } = await import('../js/analysis.js');
const NOW = new Date('2026-12-18');
const readAll = (lang) => fixtures.map((f) => {
  const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
  k.input.gender = 'male';
  const a = fullAnalysis(k, NOW);
  return { f, k, a, d: deepReading(k, a, NOW) };
});

test('Fasting remedies say the exact day and count; no fasting for children', () => {
  assert.match(fastPlan('Jupiter', 30), /^16 Thursdays in a row/);
  assert.match(fastPlan('Saturn', 30), /^19 Saturdays in a row/);
  assert.match(fastPlan('Moon', 8), /No fasting for a child under 12/);
  setLang('hi');
  try { assert.match(fastPlan('Jupiter', 30), /लगातार 16 गुरुवार/); } finally { setLang('en'); }
});

test('Reading rules: no Moon combustion, remedies only for planets that need them, clean gem advice', () => {
  for (const lang of ['en', 'hi']) {
    setLang(lang);
    try {
      for (const { f, k, a, d } of readAll()) {
        const S = a.strength;
        assert.equal(S.Moon.combust, false, `${f.name}: Moon must not be combust`);
        assert.ok(!S.Moon.notes.some((n) => /combust|अस्त/.test(n)), `${f.name}: Moon combust note`);
        for (const [p, s] of Object.entries(S)) {
          assert.equal(s.label, s.score >= 65 ? 'Strong' : s.score >= 45 ? 'Moderate' : 'Weak', `${f.name} ${p} label`);
        }
        for (const r of a.remedies) {
          const s = S[r.planet];
          assert.ok(s.score < 45 || s.dignity === 'Debilitated' || (s.combust && s.score < 60), `${f.name}: remedy for strong ${r.planet} (${s.score})`);
          // A "do not wear" line must not carry the conditional wording of the stone's name.
          assert.ok(!/(Do NOT wear|न पहनें)/.test(r.gemAdvice) || !/(only after|केवल परीक्षण)/.test(r.gemAdvice), `${f.name}: garbled gem text ${r.gemAdvice}`);
          assert.ok(!/\.\s*\./.test(r.gemAdvice), `${f.name}: double full stop`);
          assert.match(r.fast, /\d+/, `${f.name}: fast without a count`);
        }
        const all = [...d.areas.flatMap((ar) => ar.remedies), ...d.shaap.map((x) => x.remedy), ...a.doshas.flatMap((x) => x.remedies || [])].join(' ');
        assert.ok(!/(Thursday fasts|गुरुवार व्रत;|Chandrayana|चांद्रायण)/.test(all), `${f.name}: vague fasting advice`);
        const h = d.areas.find((ar) => ar.id === 'health');
        assert.equal(h.bodyMap.length, 9);
        assert.ok(h.bodyMap.find((b) => b.planet === 'Sun').key);
        const names = (h.bodyLead.match(/(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|सूर्य|चंद्र|मंगल|बुध|गुरु|शुक्र|शनि) \(/g) || []);
        assert.equal(names.length, new Set(names).size, `${f.name}: a planet is repeated in the health lead`);
        assert.ok(!/\d+(रे|वें|था|ठे)\b/.test(JSON.stringify(d.areas)), `${f.name}: digit ordinal in Hindi`);
      }
    } finally { setLang('en'); }
  }
});

test('Reference chart (Jabalpur, 18 Dec 2017 22:18 IST) reads as checked by hand', () => {
  const { utc, offsetMinutes } = localToUtc({ year: 2017, month: 12, day: 18, hour: 22, minute: 18, second: 0 }, 'Asia/Kolkata');
  const k = buildKundli({ name: 'Ref', birthUtc: utc, lat: 23.1667, lon: 79.95, tz: 'Asia/Kolkata', offsetMinutes });
  const a = fullAnalysis(k, NOW);
  assert.equal(SIGNS[k.lagna.sign], 'Leo');
  assert.deepEqual([k.panchang.tithi, k.panchang.yoga, k.panchang.karana, k.panchang.varaLord], ['Shukla Pratipada', 'Ganda', 'Kimstughna', 'Moon']);
  assert.equal(k.dasha.balance.lord, 'Ketu');
  assert.ok(Math.abs(k.dasha.balance.years - 3.065) < 0.01);
  const present = Object.fromEntries(a.doshas.filter((x) => x.present).map((x) => [x.key, x.severity]));
  assert.equal(present.kaalsarp, 'Full');
  assert.ok(present.pitra && present.vish && present.gandmool);
  assert.ok(a.ageYears > 8 && a.ageYears < 10);
  assert.equal(a.remedies.find((r) => r.planet === 'Venus'), undefined, 'Venus (strong, lightly combust) needs no remedy');
  assert.match(a.remedies.find((r) => r.planet === 'Jupiter').fast, /No fasting for a child/);
  assert.match(a.remedies.find((r) => r.planet === 'Jupiter').gemAdvice, /^No gemstone for a child/);
  assert.equal(a.fn.Jupiter.nature, 'Benefic', 'Jupiter (5th lord) is good for Leo');
  assert.equal(a.remedies.find((r) => r.planet === 'Jupiter').action, 'strengthen');
  // Shadbala: Jupiter is below its minimum (about 87%), Saturn well above it.
  assert.ok(a.shadbala.Jupiter.ratio < 0.9 && a.shadbala.Saturn.ratio > 1.5);
});

test('Functional benefics and malefics match the classical (BPHS) table for all 12 Lagnas', () => {
  const T = {
    0: ['Sun Mars Jupiter', 'Mercury Venus Saturn'], 1: ['Saturn', 'Jupiter Moon'], 2: ['Venus', 'Mars Jupiter Sun'], 3: ['Mars Jupiter', 'Venus Mercury'],
    4: ['Mars Sun Jupiter', 'Mercury Venus Saturn'], 5: ['Venus Mercury', 'Mars Moon Jupiter'], 6: ['Saturn Mercury', 'Jupiter Sun'], 7: ['Moon Jupiter', 'Mercury Venus Saturn'],
    8: ['Mars Sun', 'Venus Saturn Mercury'], 9: ['Venus Mercury', 'Mars Jupiter'], 10: ['Venus', 'Jupiter Moon Mars'], 11: ['Moon Mars', 'Saturn Venus Sun Mercury'],
  };
  const YK = { 1: 'Saturn', 3: 'Mars', 4: 'Mars', 6: 'Saturn', 9: 'Venus', 10: 'Venus' };
  for (const [lg, [good, bad]] of Object.entries(T)) {
    const f = functionalNature({ lagna: { sign: +lg }, planets: { Rahu: { sign: 0 }, Ketu: { sign: 6 } } });
    for (const p of good.split(' ')) assert.ok(['Benefic', 'Yogakaraka'].includes(f[p].nature), `${SIGNS[lg]}: ${p} should be good, got ${f[p].nature}`);
    for (const p of bad.split(' ')) assert.equal(f[p].nature, 'Malefic', `${SIGNS[lg]}: ${p} should be malefic`);
    for (const p of Object.keys(f)) if (f[p].nature === 'Yogakaraka') assert.equal(YK[lg], p, `${SIGNS[lg]}: unexpected Yogakaraka ${p}`);
    if (YK[lg]) assert.equal(f[YK[lg]].nature, 'Yogakaraka', `${SIGNS[lg]}: Yogakaraka`);
  }
});


// ---------------------------------------------------------------- Ashtakavarga, Gochar, dasha meanings
const { ashtakavarga, AV_TOTAL } = await import('../js/ashtakavarga.js');
const { signSpans, gochar, sadeSatiCycles } = await import('../js/gochar.js');
const { mahaMeaning, antarMeaning, pratyMeaning } = await import('../js/dasha-read.js');
const avFixtures = JSON.parse(fs.readFileSync(new URL('./ashtakavarga-fixtures.json', import.meta.url), 'utf8'));

test(`Ashtakavarga matches PyJHora (independent implementation) on ${avFixtures.length} charts; totals 337`, () => {
  for (const f of fixtures) {
    const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
    const av = ashtakavarga(k);
    const ref = avFixtures.find((x) => x.name === f.name);
    for (const [p, row] of Object.entries(av.bav)) {
      assert.equal(row.reduce((s, v) => s + v, 0), AV_TOTAL[p], `${f.name} ${p} total`);
      assert.deepEqual(row, ref.bav[p], `${f.name} ${p} BAV`);
    }
    assert.deepEqual(av.sav, ref.sav, `${f.name} SAV`);
    assert.equal(av.sav.reduce((s, v) => s + v, 0), 337);
  }
});

test('Transit sign changes match published dates (Saturn, Jupiter, Rahu)', () => {
  const day = (d) => d.toISOString().slice(0, 10);
  const sat = signSpans('Saturn', new Date('2024-06-01'), new Date('2027-12-31'));
  // Saturn entered sidereal Pisces on 29 Mar 2025 and enters Aries on 3 Jun 2027.
  assert.equal(SIGNS[sat[1].sign], 'Pisces'); assert.equal(day(sat[1].start), '2025-03-29');
  assert.equal(SIGNS[sat[2].sign], 'Aries'); assert.equal(day(sat[2].start), '2027-06-03');
  // Jupiter entered sidereal Gemini on 14 May 2025.
  const jup = signSpans('Jupiter', new Date('2025-04-01'), new Date('2025-06-01'));
  assert.equal(SIGNS[jup[1].sign], 'Gemini'); assert.equal(day(jup[1].start), '2025-05-14');
  // Mean Rahu entered Aquarius on 18 May 2025.
  const ra = signSpans('Rahu', new Date('2025-04-01'), new Date('2025-06-30'));
  assert.equal(SIGNS[ra[1].sign], 'Aquarius'); assert.equal(day(ra[1].start), '2025-05-18');
});

test('Reference chart: Sade Sati dates, gochar and dasha meanings in both languages', () => {
  const { utc, offsetMinutes } = localToUtc({ year: 2017, month: 12, day: 18, hour: 22, minute: 18, second: 0 }, 'Asia/Kolkata');
  const k = buildKundli({ name: 'Ref', birthUtc: utc, lat: 23.1667, lon: 79.95, tz: 'Asia/Kolkata', offsetMinutes });
  const a = fullAnalysis(k, NOW);
  const c = sadeSatiCycles(k, utc, 40);
  // Moon in Sagittarius: Saturn left Sagittarius-Capricorn for Aquarius on 17 Jan 2023.
  assert.ok(c[0].open); assert.equal(c[0].end.toISOString().slice(0, 10), '2023-01-17');
  const g = gochar(k, ashtakavarga(k), NOW);
  assert.deepEqual(g.map((x) => [x.planet, SIGNS[x.sign], x.fromMoon]), [['Saturn', 'Pisces', 4], ['Jupiter', 'Leo', 9], ['Rahu', 'Capricorn', 2], ['Ketu', 'Cancer', 8]]);
  const latin = /[A-Za-z]{4,}/;
  for (const lang of ['en', 'hi']) {
    setLang(lang);
    try {
      for (const m of k.dasha.maha) {
        const mm = mahaMeaning(k, a, m.lord);
        assert.ok(mm.text.length > 80);
        for (const s of m.sub) {
          const am = antarMeaning(k, a, m.lord, s.lord);
          if (lang === 'hi') {
            assert.ok(!latin.test(mm.text + am.text + pratyMeaning(k, a, s.lord)), `untranslated: ${mm.text} ${am.text}`);
            assert.ok(!/\d+(रे|वें|था|ठे)\b/.test(mm.text + am.text));
          }
        }
      }
    } finally { setLang('en'); }
  }
  setLang('hi');
  try { assert.ok(section('gochar').includes('गोचर') && section('ashtakavarga').includes('अष्टकवर्ग') && section('dashaRead').includes('प्रत्यंतर')); } finally { setLang('en'); }
});


// ---------------------------------------------------------------- Shadbala
const { shadbala, SB_PLANETS } = await import('../js/shadbala.js');
test('Shadbala reproduces the worked examples in B.V. Raman\'s and V.P. Jain\'s books', () => {
  const books = [
    { name: 'V.P. Jain, 13 Sep 1981 01:30 IST, Delhi', utc: Date.UTC(1981, 8, 12, 20, 0, 0), lat: 28 + 39 / 60, lon: 77 + 13 / 60,
      // Known differences: the book counts Sun (Leo 26°) and Mercury (Virgo 20.5°) as moolatrikona by sign only (+15);
      // its Mercury cheshta comes from Surya Siddhanta tables (we use modern mean elements).
      skip: ['sthana:Sun', 'sthana:Mercury', 'cheshta:Mercury'],
      exp: { sthana: [172.04, 77.17, 184.94, 238.16, 152.98, 198.08, 206.31], dig: [6.59, 12.22, 20.99, 31.97, 31.99, 53.29, 26.67], kala: [81.80, 205.85, 158.08, 210.68, 144.22, 135.89, 139.56],
        cheshta: [0, 0, 20.93, 28.76, 8.43, 28.18, 5.05], drik: [11.24, -0.32, -5.10, 4.29, 4.32, -2.86, 5.82], rupas: [5.52, 5.78, 6.62, 9.00, 6.27, 7.59, 6.54] } },
    { name: 'B.V. Raman, 16 Oct 1918 14:22:16 IST, Bangalore (Raman ayanamsa)', utc: Date.UTC(1918, 9, 16, 8, 52, 16), lat: 13, lon: 77 + 35 / 60, sun: 180 + 53 / 60 + 55 / 3600,
      // The book's Mars dig bala (64.3) is above the 60 maximum; its Mercury cheshta again uses tables.
      skip: ['dig:Mars', 'cheshta:Mercury'],
      exp: { sthana: [198, 126.5, 172.06, 279.5, 157.58, 178.2, 177.3], dig: [48.10, 31.56, 64.30, 21.09, 11.50, 15.15, 58.02], kala: [102.98, 202.04, 30.06, 192.79, 211.18, 115.53, 116.97],
        cheshta: [0, 0, 22.23, 2.3, 35.26, 5.95, 21.14], drik: [15.86, -21.73, 0.95, 15.64, -16.04, 18.47, 7.21], rupas: [7.07, 6.5, 5.1, 8.95, 7.23, 6.27, 6.49] } },
  ];
  for (const b of books) {
    let k = buildKundli({ name: 'x', birthUtc: new Date(b.utc), lat: b.lat, lon: b.lon });
    if (b.sun) k = buildKundli({ name: 'x', birthUtc: new Date(b.utc), lat: b.lat, lon: b.lon, ayanDelta: b.sun - k.planets.Sun.lon });
    const r = shadbala(k);
    for (const [part, vals] of Object.entries(b.exp)) {
      SB_PLANETS.forEach((p, i) => {
        if (b.skip.includes(`${part}:${p}`) || part === 'rupas') return;
        const got = r[p].parts[part];
        assert.ok(Math.abs(got - vals[i]) <= 1.6, `${b.name}: ${part} of ${p} = ${got.toFixed(2)}, book ${vals[i]}`);
      });
    }
    SB_PLANETS.forEach((p, i) => assert.ok(Math.abs(r[p].rupas - b.exp.rupas[i]) <= 0.35, `${b.name}: ${p} total ${r[p].rupas.toFixed(2)} rupas, book ${b.exp.rupas[i]}`));
  }
});


// ---------------------------------------------------------------- Gemstones
test('Gemstones: textbook stones with plain verdicts; an Aquarius chart gets Diamond as the main stone', () => {
  const { utc, offsetMinutes } = localToUtc({ year: 1952, month: 9, day: 26, hour: 17, minute: 0, second: 0 }, 'Asia/Kolkata');
  const k = buildKundli({ name: 'Test', birthUtc: utc, lat: 19.076, lon: 72.8777, tz: 'Asia/Kolkata', offsetMinutes });
  const a = fullAnalysis(k, NOW);
  assert.equal(SIGNS[k.lagna.sign], 'Aquarius');
  const v = Object.fromEntries(a.gems.stones.map((s) => [s.planet, s.verdict]));
  assert.equal(a.gems.main, 'Venus');                       // Yogakaraka and 9th lord
  assert.equal(v.Venus, 'optional');                        // already strong: not needed, optional
  assert.equal(v.Mercury, 'caution');                       // owns and sits in the 8th, deeply combust
  assert.ok(/caution/.test(a.remedies.find((r) => r.planet === 'Mercury').gemAdvice));
  for (const lang of ['en', 'hi']) {
    setLang(lang);
    try {
      for (const f of fixtures) {
        const kk = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
        const aa = fullAnalysis(kk, NOW);
        for (const s of aa.gems.stones) {
          if (aa.fn[s.planet].nature === 'Malefic' && !s.roles.includes('lagna')) assert.equal(s.verdict, 'avoid', `${f.name}: stone for a malefic`);
          if (s.verdict === 'optional') assert.equal(aa.strength[s.planet].label, 'Strong');
          if (lang === 'hi') assert.ok(!/[A-Za-z]{4,}/.test([s.strengthText, ...s.cautions].join(' ')), `untranslated gem text: ${s.strengthText} ${s.cautions}`);
        }
        for (const r of aa.remedies) if (aa.fn[r.planet].nature === 'Malefic') assert.ok(/Do NOT wear|न पहनें|No gemstone|12 वर्ष/.test(r.gemAdvice), `${f.name}: gem for malefic ${r.planet}`);
      }
    } finally { setLang('en'); }
  }
});

// ---------------------------------------------------------------- Ask
{
  const { QUESTIONS, answer, matchQuestion, chartFacts } = await import('../js/ask.js');
  test('Ask: every ready question answers for every chart in both languages; typed questions map to the right topic', () => {
    for (const lang of ['en', 'hi']) {
      setLang(lang);
      try {
        for (const f of fixtures.slice(0, 12)) { // 12 charts keep the run short; every question, both languages, with and without status
          const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
          const a = fullAnalysis(k, NOW); const d = deepReading(k, a);
          for (const q of QUESTIONS) {
            for (const stt of [{}, { married: { has: true, year: 2010 }, children: { has: true, year: 2013 }, house: { has: false }, abroad: { has: true } }]) {
              const r2 = answer(k, a, d, q.id, NOW, stt);
              assert.ok(!/NaN|undefined|Invalid Date/.test(JSON.stringify(r2)), `${f.name} ${q.id} status: bad value`);
              if (lang === 'hi') assert.ok(!/[A-Za-z]{4,}/.test([r2.title, r2.verdict.replace(/<[^>]+>/g, ''), ...r2.blocks.map((b) => b.h)].join(' ')), `${f.name} ${q.id}: untranslated status text`);
            }
            const r = answer(k, a, d, q.id, NOW);
            assert.ok(r.title && r.verdict && r.blocks.length >= 2, `${f.name} ${q.id}: empty answer`);
            assert.ok(!/NaN|undefined|Invalid Date/.test(JSON.stringify(r)), `${f.name} ${q.id}: bad value`);
            assert.ok(!/\d+(\.\d+)?\s*%/.test(r.verdict), `${f.name} ${q.id}: percentage in verdict`);
            if (lang === 'hi') {
              const heads = [r.title, r.verdict.replace(/<[^>]+>/g, ''), ...r.blocks.map((b) => b.h)].join(' ');
              assert.ok(!/[A-Za-z]{4,}/.test(heads), `${f.name} ${q.id}: untranslated: ${heads}`);
            }
          }
          const facts = JSON.stringify(chartFacts(k, a, d, NOW));
          assert.ok(facts.length < 20000, 'facts too large for the AI request');
        }
      } finally { setLang('en'); }
    }
    // Past-aware: a 42-year-old is told a first child has most likely already happened, with a past window in the usual age range;
    // saying "yes" replaces that with the next stage, and a year is checked against the chart.
    {
      const { utc, offsetMinutes } = localToUtc({ year: 1984, month: 3, day: 10, hour: 6, minute: 0, second: 0 }, 'Asia/Kolkata');
      const k = buildKundli({ name: 'T', birthUtc: utc, lat: 28.61, lon: 77.21, tz: 'Asia/Kolkata', offsetMinutes }); k.input.gender = 'male';
      const a = fullAnalysis(k, NOW); const d = deepReading(k, a);
      const r = answer(k, a, d, 'children', NOW);
      assert.equal(r.facts.probablyAlreadyHappened, true);
      assert.ok(r.facts.firstStrongPastWindow.age <= r.facts.usuallyHappensBy + 3, 'first past window must be in the usual age range');
      assert.ok(/most likely already happened/.test(r.verdict));
      const y = answer(k, a, d, 'children', NOW, { children: { has: true, year: 2012 } });
      assert.ok(/already have children/.test(y.verdict) && !/most likely/.test(y.verdict));
      assert.ok(y.blocks.some((b) => /2012/.test(b.h)) && y.facts.yearCheck.year === 2012);
      const young = answer(k, a, d, 'children', new Date('2008-01-01'));
      assert.equal(young.facts.probablyAlreadyHappened, false);
    }
    for (const [t, id] of [['meri shaadi kab hogi', 'marriage_when'], ['शादी में देरी क्यों', 'marriage_delay'], ['पैसा कब आएगा', 'money_when'],
      ['when will I get a job', 'career_when'], ['should I do business or job', 'job_business'], ['will I go abroad', 'foreign'], ['when will I marry', 'marriage_when'], ['sarkari naukri kab milegi', 'career_when'], ['why is my marriage late', 'marriage_delay']]) {
      assert.equal(matchQuestion(t), id, t);
    }
  });
}
// ---------------------------------------------------------------- Interpretation audit
// Every judgement the report writes (planet verdicts, house factors, remedies, dasha tone) is
// checked against the condition it claims, and yogas and doshas are re-derived from the classical
// definitions in tests/audit-checks.mjs, on all 30 charts in both languages.
{
  const { auditChart } = await import('./audit-checks.mjs');
  test('Interpretation audit: no claim contradicts the chart; yogas and doshas match independent rules (30 charts, EN + HI)', () => {
    const problems = [];
    for (const lang of ['en', 'hi']) {
      setLang(lang);
      try {
        for (const f of fixtures) {
          const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
          const a = fullAnalysis(k, NOW), d = deepReading(k, a, NOW);
          for (const b of auditChart(k, a, d, lang)) problems.push(`[${lang}] ${f.name}: ${b}`);
        }
      } finally { setLang('en'); }
    }
    assert.equal(problems.length, 0, problems.slice(0, 10).join('\n'));
  });
}

// ---------------------------------------------------------------- Distance, places, Summary facts
{
  const { orbOf } = await import('../js/analysis.js');
  const plain = await import('../js/plain.js');
  const { guessZone } = await import('../js/geo.js');
  const { actsFor, lordWeight, periodScore } = await import('../js/reading.js');
  const { answer, matchQuestion, chartFacts, pratyantarWindows } = await import('../js/ask.js');

  test('Fallback time zone: north Bihar and east UP are India, Nepal towns are Nepal', () => {
    const india = { Motihari: [26.65, 84.92], Lucknow: [26.85, 80.95], Gorakhpur: [26.76, 83.37], Muzaffarpur: [26.12, 85.39], Darbhanga: [26.15, 85.9], Raxaul: [26.98, 84.85], Jaynagar: [26.59, 86.14], Jogbani: [26.4, 87.26], Pithoragarh: [29.58, 80.22], Siliguri: [26.73, 88.4], Bettiah: [26.8, 84.5], Bahraich: [27.57, 81.6] };
    const nepal = { Kathmandu: [27.72, 85.32], Birgunj: [27.01, 84.88], Janakpur: [26.73, 85.93], Biratnagar: [26.46, 87.28], Nepalgunj: [28.05, 81.62], Pokhara: [28.21, 83.99], Dhangadhi: [28.7, 80.6] };
    for (const [n, p] of Object.entries(india)) assert.equal(guessZone(...p), 'Asia/Kolkata', n);
    for (const [n, p] of Object.entries(nepal)) assert.equal(guessZone(...p), 'Asia/Kathmandu', n);
  });

  test('Conjunction doshas follow the distance; Pitra Dosha is milder when the 9th lord guards its own house', () => {
    const want = (o) => (o <= 5 ? 'High' : o <= 15 ? 'Medium' : 'Low');
    let seen = 0;
    for (const { f, k, a } of readAll()) {
      const P = k.planets, D = Object.fromEntries(a.doshas.filter((x) => x.present).map((x) => [x.key, x]));
      if (D.vish) { assert.equal(D.vish.severity, want(orbOf(k, 'Moon', 'Saturn')), f.name); seen++; }
      if (D.shrapit) { assert.equal(D.shrapit.severity, want(orbOf(k, 'Saturn', 'Rahu')), f.name); seen++; }
      if (D.angarak) { assert.equal(D.angarak.severity, want(orbOf(k, 'Mars', P.Mars.sign === P.Rahu.sign ? 'Rahu' : 'Ketu')), f.name); seen++; }
      const ninth = (k.lagna.sign + 8) % 12, lord9 = SIGN_LORD[ninth];
      if (D.pitra && P[lord9].sign === ninth) { assert.notEqual(D.pitra.severity, 'High', f.name); assert.match(D.pitra.detail, /own/, f.name); seen++; }
    }
    assert.ok(seen >= 6);
  });

  test('Rahu and Ketu act for their sign lord; pratyantar windows lie inside their antardasha', () => {
    for (const { f, k } of readAll().slice(0, 10)) {
      for (const n of ['Rahu', 'Ketu']) {
        const lord = SIGN_LORD[k.planets[n].sign];
        assert.equal(actsFor(k, [lord], n), lord, f.name);
        assert.equal(lordWeight(k, [lord], n), 0.9); assert.equal(lordWeight(k, [n], n), 1);
        assert.ok(periodScore(k, [lord], 'Moon' === lord ? 'Sun' : 'Moon', n) > 0);
      }
      for (const w of pratyantarWindows(k, ['Jupiter', 'Venus'], [], NOW)) {
        assert.ok(w.end > NOW && w.start < new Date('2029-12-31'), f.name);
        const m = k.dasha.maha.find((x) => x.start <= w.start && w.end <= new Date(+x.end + 1000));
        assert.ok(m && m.lord === w.maha && m.sub.some((s) => s.lord === w.antar && +s.start <= +w.start + 1000 && +w.end <= +s.end + 1000), f.name);
      }
    }
  });

  test('Second child, Ishta Dev, ancestral property and parent status, in both languages', () => {
    const latin = /[A-Za-z]{4,}/, clean = (x) => String(x).replace(/<[^>]+>/g, '').replace(/"[^"]*"/g, '');
    for (const lang of ['en', 'hi']) {
      setLang(lang);
      try {
        for (const f of fixtures.slice(0, 10)) { // enough Lagnas for every branch; keeps the run short
          const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
          k.input.gender = 'female';
          const a = fullAnalysis(k, NOW), get = (st) => deepReading(k, a, NOW, st);
          const d = get({}), one = get({ fatherPassed: { has: true } }), both = get({ fatherPassed: { has: true }, motherPassed: { has: true } });
          const area = (x, id) => x.areas.find((ar) => ar.id === id);
          assert.equal(a.lucky.ishta.planet, SIGN_LORD[(k.lagna.sign + 4) % 12], f.name);
          const p1 = area(one, 'parents'), p2 = area(both, 'parents');
          assert.equal(area(d, 'parents').legacy.length, 0); assert.equal(p1.legacy.length, 1); assert.equal(p2.legacy.length, 2);
          assert.equal(p2.score, null); assert.equal(p2.plus.length + p2.minus.length, 0, 'no prediction for parents who have passed away');
          assert.ok(![...p1.plus, ...p1.minus].some((x) => /^(Father|पिता)/.test(x.t)), f.name);
          const inh = answer(k, a, d, 'inheritance', NOW), sec = area(d, 'children').second;
          const texts = [sec.title, sec.text, ...[...sec.plus, ...sec.minus].map((x) => x.t), ...area(d, 'spiritual').remedies, a.lucky.ishta.deity, a.lucky.ishta.day,
            ...[p1, p2].flatMap((x) => [x.verdict, x.summary, ...x.remedies]), ...both.insights, inh.title, inh.verdict, ...inh.blocks.flatMap((b) => [b.h, ...b.items]), ...a.doshas.map((x) => x.detail)];
          for (const t of texts) {
            assert.ok(!/undefined|NaN|null/.test(t), `${f.name}: ${t}`);
            if (lang === 'hi') { assert.ok(!latin.test(clean(t)), `${f.name} untranslated: ${t}`); assert.ok(!/\d+(रे|वें|था|ठे) भाव/.test(t), t); }
          }
          // A parent's death is private: it never goes to the AI.
          const facts = JSON.stringify(chartFacts(k, a, both, NOW, { fatherPassed: { has: true } }));
          assert.ok(!/passed|remembered|legacy|स्मरण/i.test(facts), f.name);
        }
      } finally { setLang('en'); }
    }
    for (const [t, id] of [['पैतृक संपत्ति का पैसा कब मिलेगा', 'inheritance'], ['when will I get my ancestral property', 'inheritance'], ['पैसा कब आएगा', 'money_when']]) assert.equal(matchQuestion(t), id, t);
  });

test('Plain-language reading: complete, translated and consistent with the chart, in both languages', () => {
    for (const lang of ['en', 'hi']) {
      setLang(lang);
      try {
        // Both parents living for most charts; every third chart is also read with both parents passed away.
        for (const [f, passed] of fixtures.flatMap((x, i) => (i % 3 ? [[x, false]] : [[x, false], [x, true]]))) {
          const k = buildKundli({ name: f.name, birthUtc: new Date(f.utcMs), lat: f.lat, lon: f.lon });
          const a = fullAnalysis(k, NOW), st = passed ? { fatherPassed: { has: true }, motherPassed: { has: true } } : {};
          const d = deepReading(k, a, NOW, st), out = [];
          const add = (what, t) => { assert.ok(t && t.trim(), `${f.name} ${lang}: empty ${what}`); out.push(t); };
          add('lagna', plain.lagnaTrait(k.lagna.sign)); add('moon', plain.moonTrait(k.planets.Moon.sign));
          for (const ar of d.areas) {
            add(`area ${ar.id}`, plain.areaPlain(ar));
            const { helps, cares } = plain.areaPoints(ar);
            // Every factor with a planet must have a plain sentence, and each side says a thing once.
            for (const [xs, src] of [[helps, ar.plus], [cares, ar.minus]]) {
              assert.equal(!!xs.length, src.some((x) => x.kind), `${f.name} ${ar.id}: factors without plain text`);
              assert.equal(new Set(xs.map((x) => x.text)).size, xs.length);
              for (const x of xs) { add('point', x.text); add('why', x.why); assert.ok(!/[()]/.test(x.why), x.why); assert.ok(src.some((n) => n.planet === x.planet)); }
            }
            assert.ok(ar.minus.filter((n) => n.sub === 'weak').every((n) => a.strength[n.planet].label === 'Weak'));
            assert.ok(ar.minus.filter((n) => n.sub === 'dus').every((n) => [6, 8, 12].includes(k.planets[n.planet].house)));
            if (passed && ar.id === 'parents') assert.ok(!helps.length && !cares.length, 'no prediction about a parent who has passed away');
          }
          for (const e of a.houseEffects) {
            const p = plain.planetPlain(e); add('planet', p);
            for (const short of [false, true]) {
              const xs = plain.effectLines(e, st, short);
              assert.ok(xs.length, `${f.name}: no effect for ${e.planet}`);
              if (xs.length === 2) assert.equal(xs[0].good, e.leaning !== 'bad', 'the side that shows more comes first');
              for (const x of xs) { add('effect', x.text); if (passed) assert.ok(!/father|mother|पिता|माता/.test(x.text), x.text); }
            }
            const lab = e.strength.label;
            if (lang === 'en') {
              if (/strong|powerful/.test(p)) assert.equal(lab, 'Strong', p);
              if (/weak/.test(p)) assert.equal(lab, 'Weak', p);
              if (/on your side/.test(p)) assert.ok(['Benefic', 'Yogakaraka'].includes(e.nature), p);
            } else {
              if (/बलवान|ताकतवर/.test(p)) assert.equal(lab, 'Strong', p);
              if (/कमज़ोर/.test(p)) assert.equal(lab, 'Weak', p);
              if (/आपके पक्ष में/.test(p)) assert.ok(['Benefic', 'Yogakaraka'].includes(e.nature), p);
            }
            add('maha', plain.mahaPlain(k, a, e.planet)); add('why', plain.periodWhy(k, a, e.planet));
            add('remedy', plain.remedyFor(e.planet)); add('remedy', plain.remedyDo(e.planet));
            for (const strong of [true, false]) add('child', plain.childTrait(e.planet, strong));
          }
          for (const m of k.dasha.maha) for (const s of m.sub) add('antar', plain.antarPlain(k, a, m.lord, s.lord));
          for (const x of a.doshas.filter((q) => q.present)) for (const child of [false, true]) add(`dosha ${x.key}`, plain.doshaLife(x.key, { child, hit: ['Sun', 'Moon'] }));
          const g = plain.groupYogas(a.yogas, a.strength);
          assert.equal(g.reduce((n, y) => n + y.details.length, 0), a.yogas.length, 'grouping keeps every yoga');
          for (const y of g) add(`yoga ${y.key}`, plain.yogaLife(y.key));
          const all = out.join('\n');
          assert.ok(!/undefined|NaN|\[object/.test(all), `${f.name}: broken text`);
          if (lang === 'hi') {
            assert.ok(!/[A-Za-z]{4,}/.test(all), `untranslated: ${all.match(/.*[A-Za-z]{4,}.*/)}`);
            assert.ok(!/\dवें|\dवाँ|\dरे/.test(all), 'house numbers are words');
          }
          // Claims no chart can support stay out.
          const claims = JSON.stringify([a.houseEffects.map((e) => [e.good, e.bad]), d.areas.map((ar) => [ar.badge, ar.delays])]);
          assert.ok(!/long life|long-lived|लंबी आयु|दीर्घायु|30–34|mid-30s|35 वर्ष|scandal|बदनामी|Mangal dosha \(south/i.test(claims), `${f.name}: overclaim`);
        }
      } finally { setLang('en'); }
    }
  });

  test('index.html gives every module and the css one shared version', () => {
    const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
    const mods = fs.readdirSync(new URL('../js/', import.meta.url)).filter((x) => x.endsWith('.js') && x !== 'app.js');
    assert.deepEqual(Object.keys(map).sort(), mods.map((x) => `./js/${x}`).sort());
    assert.equal(new Set(html.match(/\?v=\w+/g)).size, 1);
  });
}

console.log(`\n${passed} tests passed`);
