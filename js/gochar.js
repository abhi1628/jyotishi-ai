// Gochar (transits): where the slow planets are today relative to the birth chart,
// exact sign-change dates, and Sade Sati / Dhaiya periods with day-level dates.
import { siderealAt } from './astro.js';
import { signOf } from './kundli.js';

const DAY = 86400000;
const houseFrom = (from, sign) => ((sign - from + 12) % 12) + 1;
const signAt = (p, t) => signOf(siderealAt(p, new Date(t)));

// Refine a sign change between t0 (sign a) and t1 (different sign) to ~1 hour.
function bisect(p, t0, t1) {
  const a = signAt(p, t0);
  while (t1 - t0 > 3600000) {
    const m = (t0 + t1) / 2;
    if (signAt(p, m) === a) t0 = m; else t1 = m;
  }
  return t1;
}

// Consecutive spans [{ sign, start, end }] of a planet between two dates.
// A 6-day step is safe for Saturn, Jupiter and the nodes: near a station they move
// so slowly that crossing a sign line and coming back within 6 days is practically
// impossible, and each found crossing is refined to the hour.
export function signSpans(p, from, to, step = 6 * DAY) {
  const out = [];
  let t = from.getTime(), s = signAt(p, t), start = null;
  const end = to.getTime();
  while (t < end) {
    const n = Math.min(t + step, end), sn = signAt(p, n);
    if (sn !== s) {
      const c = bisect(p, t, n);
      out.push({ sign: s, start: start && new Date(start), end: new Date(c) });
      start = c; s = sn;
    }
    t = n;
  }
  out.push({ sign: s, start: start && new Date(start), end: null });
  return out;
}

// Nearest sign change before (dir -1) or after (dir +1) a moment, within 3.2 years.
function findChange(p, t, dir, step = 6 * DAY) {
  const s = signAt(p, t);
  for (let u = t; Math.abs(u - t) < 3.2 * 365.25 * DAY; u += dir * step) {
    const n = u + dir * step;
    if (signAt(p, n) !== s) return new Date(dir > 0 ? bisect(p, u, n) : bisect(p, n, u));
  }
  return null;
}

// Saturn phases relative to the natal Moon, merged and with exact dates.
// phase: rising (12th), peak (1st), setting (2nd), kantak (4th), ashtama (8th).
const PHASE = { 12: 'rising', 1: 'peak', 2: 'setting', 4: 'kantak', 8: 'ashtama' };
// Saturn's sign spans are cached per chart, so the Dosha and Transit tabs share one search.
// A 12-day step keeps a 100-year search fast; a retrograde dip across a sign line shorter
// than that would need Saturn to turn within about 0.05 degrees of the line.
const SPAN_CACHE = new WeakMap();
function saturnSpans(k, from, to) {
  const key = `${from.getTime()}|${to.getTime()}`;
  let c = SPAN_CACHE.get(k);
  if (!c) SPAN_CACHE.set(k, (c = {}));
  return c[key] || (c[key] = signSpans('Saturn', from, to, 12 * DAY));
}
export function saturnPhases(k, from, years) {
  const to = new Date(from.getTime() + years * 365.25 * DAY);
  const spans = saturnSpans(k, from, to);
  const out = [];
  for (const sp of spans) {
    const phase = PHASE[houseFrom(k.planets.Moon.sign, sp.sign)] || null;
    const last = out[out.length - 1];
    if (last && last.phase === phase) { last.end = sp.end; continue; }
    out.push({ phase, start: sp.start || from, end: sp.end, open: !sp.start });
  }
  return out.filter((x) => x.phase);
}

// Group rising/peak/setting phases into whole Sade Sati cycles. A retrograde dip back
// into the previous sign stays inside the same cycle.
export function sadeSatiCycles(k, from, years) {
  const ph = saturnPhases(k, from, years);
  const cycles = [];
  let cur = null;
  for (const p of ph) {
    const sade = ['rising', 'peak', 'setting'].includes(p.phase);
    if (sade) {
      if (!cur) { cur = { start: p.start, open: p.open, end: p.end, phases: [] }; cycles.push(cur); }
      cur.end = p.end;
      cur.phases.push(p);
    } else cur = null;
  }
  return cycles;
}

// Classical good houses counted from the natal Moon (Phaladeepika ch. 26).
export const GOCHAR_GOOD = { Saturn: [3, 6, 11], Jupiter: [2, 5, 7, 9, 11], Rahu: [3, 6, 11], Ketu: [3, 6, 11] };

// Today's position of the slow planets. av = ashtakavarga(k) (for Saturn, Jupiter points).
export function gochar(k, av, now = new Date()) {
  return ['Saturn', 'Jupiter', 'Rahu', 'Ketu'].map((p) => {
    const lon = siderealAt(p, now);
    const sign = signOf(lon);
    const retro = ((siderealAt(p, new Date(now.getTime() + DAY)) - lon + 540) % 360) - 180 < 0;
    const since = findChange(p, now.getTime(), -1);
    const until = findChange(p, now.getTime(), +1);
    const next = until && signAt(p, until.getTime() + 3600000);
    const fromMoon = houseFrom(k.planets.Moon.sign, sign);
    const fromLagna = houseFrom(k.lagna.sign, sign);
    const good = GOCHAR_GOOD[p].includes(fromMoon);
    const points = av.bav[p] ? av.bav[p][sign] : null;
    const verdict = points == null ? (good ? 'good' : 'hard')
      : good && points >= 4 ? 'good' : !good && points < 4 ? 'hard' : 'mixed';
    return { planet: p, sign, retro, since, until, next, fromMoon, fromLagna, good, points, verdict };
  });
}

// Is planet B placed well from planet A? Used to judge how a Mahadasha lord and its
// Antardasha lord work together (counted sign to sign).
export const relPos = (k, a, b) => houseFrom(k.planets[a].sign, k.planets[b].sign);
