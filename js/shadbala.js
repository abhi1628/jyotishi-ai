// Shadbala: the six-fold strength of the seven planets (BPHS ch. 27), computed the way
// B.V. Raman's "Graha and Bhava Balas" works it out. All parts are in virupas
// (60 virupas = 1 rupa). Rahu and Ketu have no Shadbala.
//   1. Sthana  (position): uchcha, saptavargaja, ojayugma, kendradi, drekkana
//   2. Dig     (direction): distance from the planet's powerless cusp
//   3. Kala    (time): nathonnatha, paksha, tribhaga, abda/masa/vara/hora, ayana, yuddha
//   4. Cheshta (motion): from the planet's mean and true motion (Sun and Moon: 0, as their
//              motion strength is already counted in ayana and paksha bala)
//   5. Naisargika (natural): fixed
//   6. Drik    (aspect): benefic minus malefic aspects received, quartered
import { norm, sunHourAngle, sunDay } from './astro.js';
import { EXALT, OWN, MOOLA, FRIENDS, SIGN_LORD } from './data.js';

export const SB_PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
// Minimum Shadbala (rupas) a planet needs to be called strong (BPHS 27.38; Raman).
export const SB_REQUIRED = { Sun: 6.5, Moon: 6, Mars: 5, Mercury: 7, Jupiter: 6.5, Venus: 5.5, Saturn: 5 };
const NAISARGIKA = { Sun: 60, Moon: 51.43, Venus: 42.86, Jupiter: 34.29, Mercury: 25.71, Mars: 17.14, Saturn: 8.57 };
const D2R = Math.PI / 180;
const arc = (a, b) => { const d = norm(a - b); return d > 180 ? 360 - d : d; };   // 0..180
const isOdd = (s) => s % 2 === 0;                                               // Aries = 0 is odd

// ---------------- 1. Sthana bala
const uchcha = (p, lon) => arc(lon, EXALT[p][0] * 30 + EXALT[p][1] + 180) / 3;

function compoundRelation(k, p, lord) {
  const nat = FRIENDS[p].f.includes(lord) ? 1 : FRIENDS[p].e.includes(lord) ? -1 : 0;
  const h = ((k.planets[lord].sign - k.planets[p].sign + 12) % 12) + 1;
  const temp = [2, 3, 4, 10, 11, 12].includes(h) ? 1 : -1;
  return nat + temp;   // 2 great friend, 1 friend, 0 neutral, -1 enemy, -2 great enemy
}
const REL_PTS = { 2: 22.5, 1: 15, 0: 7.5, '-1': 3.75, '-2': 1.875 };
const SAPTA = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'];
function saptavargaja(k, p) {
  const P = k.planets[p];
  let t = 0;
  for (const v of SAPTA) {
    const s = P.vargas[v];
    const [ms, m0, m1] = MOOLA[p];
    if (v === 'D1' && s === ms && P.deg >= m0 && P.deg < m1) t += 45;
    else if (OWN[p].includes(s)) t += 30;
    else t += REL_PTS[compoundRelation(k, p, SIGN_LORD[s])];
  }
  return t;
}
function ojayugma(k, p) {
  const P = k.planets[p], fem = p === 'Moon' || p === 'Venus';
  return [P.sign, P.vargas.D9].reduce((t, s) => t + ((isOdd(s) !== fem) ? 15 : 0), 0);
}
const kendradi = (h) => ([1, 4, 7, 10].includes(h) ? 60 : [2, 5, 8, 11].includes(h) ? 30 : 15);
function drekkana(p, deg) {
  const part = Math.floor(deg / 10);
  const want = ['Sun', 'Mars', 'Jupiter'].includes(p) ? 0 : ['Mercury', 'Saturn'].includes(p) ? 1 : 2;
  return part === want ? 15 : 0;
}

// ---------------- 2. Dig bala: zero at the cusp opposite the planet's best direction.
function dig(k, p) {
  const asc = k.lagna.lon, mc = k.mc;
  const zero = { Sun: mc + 180, Mars: mc + 180, Jupiter: asc + 180, Mercury: asc + 180, Moon: mc, Venus: mc, Saturn: asc }[p];
  return arc(k.planets[p].lon, zero) / 3;
}

// ---------------- 3. Kala bala
const MALEFIC = ['Sun', 'Mars', 'Saturn'];
// Benefic or malefic for paksha and drik bala: Moon by its phase; Mercury by its company.
function beneficSet(k) {
  const P = k.planets;
  const waxing = norm(P.Moon.lon - P.Sun.lon) < 180;
  const with_ = (p) => Object.keys(P).filter((q) => q !== p && P[q].sign === P[p].sign);
  const mal = (q) => MALEFIC.includes(q) || q === 'Rahu' || q === 'Ketu' || (q === 'Moon' && !waxing);
  const ben = (q) => q === 'Jupiter' || q === 'Venus' || (q === 'Moon' && waxing);
  const merc = with_('Mercury');
  const mercBenefic = merc.filter(mal).length <= merc.filter(ben).length;
  const benefic = { Sun: false, Moon: waxing, Mars: false, Mercury: mercBenefic, Jupiter: true, Venus: true, Saturn: false };
  return { benefic, waxing };
}

const HORA_ORDER = ['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars'];
const WEEKDAY_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
// Day count from the Kali Yuga epoch; weekday offset 4 reproduces the abda and masa lords
// of both worked examples in B.V. Raman's and V.P. Jain's books.
const KALI_JD = 588465.5;
const jdOf = (d) => d.getTime() / 86400000 + 2440587.5;

function kala(k, B) {
  const P = k.planets, out = {};
  for (const p of SB_PLANETS) out[p] = { nathonnatha: 0, paksha: 0, tribhaga: 0, abda: 0, masa: 0, vara: 0, hora: 0, ayana: 0, yuddha: 0 };
  const birth = new Date(k.input.birthUtc), { lat, lon } = k.input;

  // Nathonnatha: day strength grows from apparent midnight to noon (Sun, Jupiter, Venus);
  // night strength the other way (Moon, Mars, Saturn); Mercury always 60.
  const ha = sunHourAngle(birth, lat, lon);               // 0 = noon
  const fromMidnight = 12 - Math.abs(ha > 12 ? ha - 24 : ha);
  const day = fromMidnight * 5;
  for (const p of ['Sun', 'Jupiter', 'Venus']) out[p].nathonnatha = day;
  for (const p of ['Moon', 'Mars', 'Saturn']) out[p].nathonnatha = 60 - day;
  out.Mercury.nathonnatha = 60;

  // Paksha: benefics gain as the Moon waxes, malefics as it wanes. The Moon's is doubled.
  const x = arc(P.Moon.lon, P.Sun.lon) / 3;
  for (const p of SB_PLANETS) out[p].paksha = B.benefic[p] ? x : 60 - x;
  out.Moon.paksha = 2 * x;

  // Tribhaga, vara and hora need the Vedic day (sunrise to sunrise).
  const sd = sunDay(birth, lat, lon);
  out.Jupiter.tribhaga = 60;
  if (sd) {
    const t = birth.getTime();
    const isDay = t < sd.set.getTime();
    const [a, b] = isDay ? [sd.rise, sd.set] : [sd.set, sd.next];
    const third = Math.min(2, Math.floor(3 * (t - a.getTime()) / (b.getTime() - a.getTime())));
    out[(isDay ? ['Mercury', 'Sun', 'Saturn'] : ['Moon', 'Venus', 'Mars'])[third]].tribhaga = 60;
  }
  const varaLord = k.panchang.varaLord;
  out[varaLord].vara = 45;
  if (sd) {
    const n = Math.floor((birth - sd.rise) / 3600000);
    out[HORA_ORDER[(HORA_ORDER.indexOf(varaLord) + n) % 7]].hora = 60;
  }
  // Abda and masa: lord of the weekday on which the current 360-day year and 30-day
  // month began, counted in days (ahargana) from the Kali Yuga epoch.
  const ahar = Math.floor(jdOf(sd ? sd.rise : birth) + 0.5 - KALI_JD);
  const wd = (days) => WEEKDAY_LORD[(4 + days) % 7];
  out[wd(Math.floor(ahar / 360) * 360 % 7)].abda = 15;
  out[wd(Math.floor(ahar / 30) * 30 % 7)].masa = 30;

  // Ayana: from the planet's declination (kranti). North is strong for Sun, Mars, Jupiter,
  // Venus; south for Moon and Saturn; Mercury either way. The Sun's is doubled.
  const eps = 23.45 * D2R;
  for (const p of SB_PLANETS) {
    const decl = Math.asin(Math.sin(eps) * Math.sin((P[p].lon + k.ayanamsa) * D2R)) / D2R;
    const signed = p === 'Mercury' ? Math.abs(decl) : ['Moon', 'Saturn'].includes(p) ? -decl : decl;
    out[p].ayana = ((24 + signed) / 48) * 60 * (p === 'Sun' ? 2 : 1);
  }
  return out;
}

// ---------------- 4. Cheshta bala from mean and true motion (Surya Siddhanta method).
// Mean longitudes (tropical, of date) from the standard J2000 mean elements.
const MEAN = {
  Sun: [280.46646, 0.98564736], Mercury: [252.25084, 4.09233880], Venus: [181.97973, 1.60213047],
  Mars: [355.43300, 0.52402068], Jupiter: [34.35148, 0.08308677], Saturn: [50.07747, 0.03345965],
};
function cheshta(k, p) {
  if (p === 'Sun' || p === 'Moon') return 0;
  const d = jdOf(new Date(k.input.birthUtc)) - 2451545.0;
  const prec = 1.396971 * (d / 36525);                     // J2000 -> equinox of date
  const mean = (q) => norm(MEAN[q][0] + MEAN[q][1] * d + prec);
  const trueTrop = norm(k.planets[p].lon + k.ayanamsa);
  const inner = p === 'Mercury' || p === 'Venus';
  const madhya = inner ? mean('Sun') : mean(p);             // mean planet
  const seeghra = inner ? mean(p) : mean('Sun');            // seeghrochcha
  const avg = norm(madhya + (((trueTrop - madhya + 540) % 360) - 180) / 2);
  return arc(seeghra, avg) / 3;
}

// ---------------- 6. Drik bala: aspect strength (drishti) by angle, with special aspects.
function drishti(from, angle) {
  const a = angle;
  let v = 0;
  if (a >= 30 && a < 60) v = (a - 30) / 2;
  else if (a >= 60 && a < 90) v = a - 45 + (from === 'Saturn' ? 45 : 0);
  else if (a >= 90 && a < 120) v = (120 - a) / 2 + 30 + (from === 'Mars' ? 15 : 0);
  else if (a >= 120 && a < 150) v = 150 - a + (from === 'Jupiter' ? 30 : 0);
  else if (a >= 150 && a < 180) v = 2 * (a - 150);
  else if (a >= 180 && a < 300) {
    v = (300 - a) / 2;
    if (from === 'Mars' && a >= 210 && a < 240) v += 15;
    if (from === 'Jupiter' && a >= 240 && a < 270) v += 30;
    if (from === 'Saturn' && a >= 270) v += 45;
  }
  return v;
}
function drik(k, p, B) {
  let ben = 0, mal = 0;
  for (const q of SB_PLANETS) {
    if (q === p) continue;
    const v = drishti(q, norm(k.planets[p].lon - k.planets[q].lon));
    if (B.benefic[q]) ben += v; else mal += v;
  }
  return (ben - mal) / 4;
}

// ---------------- Total
export function shadbala(k) {
  const B = beneficSet(k);
  const K = kala(k, B);
  const res = {};
  for (const p of SB_PLANETS) {
    const P = k.planets[p];
    const sthana = { uchcha: uchcha(p, P.lon), saptavargaja: saptavargaja(k, p), ojayugma: ojayugma(k, p), kendradi: kendradi(P.house), drekkana: drekkana(p, P.deg) };
    res[p] = {
      sthana, kalaParts: K[p],
      parts: {
        sthana: Object.values(sthana).reduce((a, b) => a + b, 0),
        dig: dig(k, p),
        kala: Object.values(K[p]).reduce((a, b) => a + b, 0),
        cheshta: cheshta(k, p),
        naisargika: NAISARGIKA[p],
        drik: drik(k, p, B),
      },
    };
  }
  // Graha yuddha (BPHS 27.29-31): Mars to Saturn within 1 degree. The planet with the greater
  // total wins; the difference of the totals divided by the difference of their disc
  // diameters is added to the winner and taken from the loser.
  const war = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  const sum = (p) => Object.values(res[p].parts).reduce((a, b) => a + b, 0);
  for (let i = 0; i < war.length; i++) for (let j = i + 1; j < war.length; j++) {
    const [a, b] = [war[i], war[j]];
    if (arc(k.planets[a].lon, k.planets[b].lon) < 1) {
      const DISC = { Mars: 9.4, Mercury: 6.6, Jupiter: 190.4, Venus: 16.6, Saturn: 158 };
      const diff = Math.abs(sum(a) - sum(b)) / Math.abs(DISC[a] - DISC[b]);
      const [w, l] = sum(a) >= sum(b) ? [a, b] : [b, a];
      res[w].parts.kala += diff; res[w].kalaParts.yuddha += diff;
      res[l].parts.kala -= diff; res[l].kalaParts.yuddha -= diff;
    }
  }
  for (const p of SB_PLANETS) {
    const total = Object.values(res[p].parts).reduce((a, b) => a + b, 0);
    res[p].total = total;
    res[p].rupas = total / 60;
    res[p].ratio = res[p].rupas / SB_REQUIRED[p];
  }
  // Rank 1 = strongest by ratio.
  [...SB_PLANETS].sort((a, b) => res[b].ratio - res[a].ratio).forEach((p, i) => { res[p].rank = i + 1; });
  return res;
}

// Plain levels used in the report (each defined where it is shown).
export const sbLevel = (ratio) => (ratio >= 1.2 ? 'strong' : ratio >= 1 ? 'enough' : ratio >= 0.85 ? 'below' : 'weak');
