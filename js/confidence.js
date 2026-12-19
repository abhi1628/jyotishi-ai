// Birth-time check: how far the recorded birth time can be off before the chart changes.
// It says nothing about whether astrological interpretation is right; it only checks the time.
import { ascendant, siderealAt } from './astro.js';

const MIN = 60000;

// Minutes until value(t) changes going forward and backward (capped), and the new values.
function margin(value, t0, cap) {
  const v0 = value(t0);
  const find = (dir) => {
    for (let m = 1; m <= cap; m++) {
      const v = value(new Date(+t0 + dir * m * MIN));
      if (v !== v0) return { min: m, to: v };
    }
    return { min: cap, to: null };
  };
  return { later: find(1), earlier: find(-1) };
}

// Status from the smaller margin: 'stable', 'sensitive' or 'very'.
const status = (m, stable, sensitive) => (m >= stable ? 'stable' : m >= sensitive ? 'sensitive' : 'very');

export function birthTimeCheck(k) {
  const { birthUtc: t, lat, lon } = k.input;
  const asc = (d) => ascendant(d, lat, lon).asc;
  const lagna = margin((d) => Math.floor(asc(d) / 30), t, 120);
  const nav = margin((d) => Math.floor(asc(d) * 0.3) % 12, t, 60);
  // The Moon moves about 0.55° an hour: its distance to the nakshatra edge, in minutes.
  const m0 = siderealAt('Moon', t), m1 = siderealAt('Moon', new Date(+t + 3600e3));
  const speed = ((m1 - m0 + 360) % 360) / 60;
  const span = 360 / 27, pos = m0 % span;
  const moonMin = Math.round(Math.min(pos, span - pos) / speed);
  const lagnaMin = Math.min(lagna.later.min, lagna.earlier.min);
  const navMin = Math.min(nav.later.min, nav.earlier.min);
  return {
    lagna: { ...lagna, min: lagnaMin, status: status(lagnaMin, 20, 8) },
    navamsa: { ...nav, min: navMin, status: status(navMin, 10, 4) },
    moon: { min: moonMin, status: status(moonMin, 180, 60) },
  };
}

// How the supporting and challenging factors of a life area line up.
export function areaSignals(ar) {
  const p = ar.plus.length, m = ar.minus.length;
  if (!p && !m) return { kind: 'mixed', p, m };
  const agree = Math.abs(p - m) / (p + m);
  return { kind: agree >= 0.5 ? (p > m ? 'clearGood' : 'clearHard') : 'mixed', p, m };
}
