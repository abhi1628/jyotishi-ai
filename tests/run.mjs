// Regression tests: node tests/run.mjs
// Loads the same vendored Astronomy Engine build the website uses.
import fs from 'fs';
import vm from 'vm';
import assert from 'assert/strict';

const ctx = { Date, Math, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../js/vendor/astronomy.browser.min.js', import.meta.url), 'utf8'), ctx);
globalThis.Astronomy = ctx.Astronomy;

const { ayanamsaAt, ascendant } = await import('../js/astro.js');
const { buildKundli, currentDasha } = await import('../js/kundli.js');
const { fullAnalysis } = await import('../js/analysis.js');
const { localToUtc } = await import('../js/geo.js');
const { SIGNS } = await import('../js/data.js');

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log('✓', name); };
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

console.log(`\n${passed} tests passed`);
