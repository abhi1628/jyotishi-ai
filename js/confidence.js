// How sensitive the reading is to an error in the recorded birth time.
// Planet positions are precise; the birth time is the main source of error.
import { ascendant, siderealAt } from './astro.js';

const MIN = 60000;

// Minutes until value(t) changes, searched forward and backward (capped).
function margin(value, t0, step, cap) {
  const v0 = value(t0);
  const find = (dir) => {
    for (let m = step; m <= cap; m += step) if (value(new Date(+t0 + dir * m * MIN)) !== v0) return m;
    return cap;
  };
  const fwd = find(1), back = find(-1);
  return { fwd, back, min: Math.min(fwd, back) };
}

export function birthTimeConfidence(k) {
  const { birthUtc: t, lat, lon } = k.input;
  const asc = (d) => ascendant(d, lat, lon).asc;
  const lagna = margin((d) => Math.floor(asc(d) / 30), t, 1, 120);
  const navamsa = margin((d) => Math.floor(asc(d) * 0.3), t, 1, 60);
  // The Moon moves about 0.55° an hour: measure its distance to the nakshatra edge in time.
  const m0 = siderealAt('Moon', t), m1 = siderealAt('Moon', new Date(+t + 3600e3));
  const speed = ((m1 - m0 + 360) % 360) / 60; // degrees per minute
  const span = 360 / 27, pos = m0 % span;
  const moonMin = Math.min(pos, span - pos) / speed;
  const part = (m, full) => Math.min(m, full) / full;
  const score = Math.round(100 * (0.5 * part(lagna.min, 30) + 0.3 * part(navamsa.min, 8) + 0.2 * part(moonMin, 240)));
  const level = score >= 80 ? 'High' : score >= 55 ? 'Medium' : 'Low';
  return { score, level, lagnaMin: lagna.min, navamsaMin: navamsa.min, moonMin: Math.round(moonMin) };
}

// How clearly an area's factors point one way (50 = evenly mixed, 100 = all agree), scaled by birth-time confidence.
export function areaClarity(ar, timeScore) {
  const p = ar.plus.length, m = ar.minus.length;
  const agree = p + m ? Math.abs(p - m) / (p + m) : 0;
  const base = 50 + 45 * agree;
  return Math.round(base * (0.75 + 0.25 * timeScore / 100));
}
