// Core astronomical calculations for a sidereal (Vedic) chart.
// Uses Astronomy Engine (MIT, Don Cross) for planetary positions, which is
// accurate to well under an arc-minute for the planets and Moon over
// several centuries. Positions are converted to sidereal longitudes with the
// Lahiri (Chitrapaksha) ayanamsa.

const A = globalThis.Astronomy;
if (!A) throw new Error('Astronomy Engine not loaded');

export const PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const BODY = { Sun: 'Sun', Moon: 'Moon', Mars: 'Mars', Mercury: 'Mercury', Jupiter: 'Jupiter', Venus: 'Venus', Saturn: 'Saturn' };

export const norm = (x) => ((x % 360) + 360) % 360;
const D2R = Math.PI / 180;

// Julian centuries (TT) from J2000 for an AstroTime.
const centuries = (t) => t.tt / 36525;

// Lahiri ayanamsa, as defined by the Indian Calendar Reform Committee:
// 23°15'00.658" on 1956-03-21 00:00 TT (JD 2435553.5), carried forward by
// the IAU 2006 general precession in longitude. Matches Swiss Ephemeris'
// SE_SIDM_LAHIRI to within about one arc-second.
const T0 = (2435553.5 - 2451545.0) / 36525;
const precessionArcsec = (T) => 5028.796195 * T + 1.1054348 * T * T + 0.00007964 * T * T * T;
const AYAN_T0 = 23.245524743;
export function lahiriMean(time) {
  const T = centuries(time);
  return AYAN_T0 + (precessionArcsec(T) - precessionArcsec(T0)) / 3600;
}
// True (nutation-corrected) ayanamsa: subtract from true-of-date longitudes.
export function lahiriTrue(time) {
  return lahiriMean(time) + A.e_tilt(time).dpsi / 3600;
}

// Mean lunar node (Rahu), tropical, mean equinox of date (Meeus 47.7).
function meanNode(time) {
  const T = centuries(time);
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
}

// True (osculating) lunar node, from the Moon's instantaneous orbital plane,
// in the true ecliptic of date. Agrees with Swiss Ephemeris' TRUE_NODE to < 1'.
function trueNode(time) {
  const s = A.GeoMoonState(time);
  const r = A.Ecliptic(new A.Vector(s.x, s.y, s.z, time)).vec;
  const v = A.Ecliptic(new A.Vector(s.vx, s.vy, s.vz, time)).vec;
  const hx = r.y * v.z - r.z * v.y, hy = r.z * v.x - r.x * v.z;
  return norm(Math.atan2(hx, -hy) / D2R);
}

let NODE_MODE = 'mean';
export function setNodeMode(mode) { NODE_MODE = mode === 'true' ? 'true' : 'mean'; }
export function getNodeMode() { return NODE_MODE; }
function rahuSidereal(time) {
  return NODE_MODE === 'true' ? norm(trueNode(time) - lahiriTrue(time)) : norm(meanNode(time) - lahiriMean(time));
}

function tropicalLongitude(name, time) {
  if (name === 'Moon') return A.EclipticGeoMoon(time).lon;
  if (name === 'Sun') return A.SunPosition(time).elon;
  const v = A.GeoVector(A.Body[BODY[name]], time, true);
  return A.Ecliptic(v).elon;
}

function siderealLongitude(name, time) {
  if (name === 'Rahu') return rahuSidereal(time);
  if (name === 'Ketu') return norm(rahuSidereal(time) + 180);
  return norm(tropicalLongitude(name, time) - lahiriTrue(time));
}

// Signed difference b - a in (-180, 180].
export function angDiff(a, b) {
  let d = norm(b - a);
  return d > 180 ? d - 360 : d;
}

export function planetPositions(date) {
  const time = A.MakeTime(date);
  const before = time.AddDays(-0.5);
  const after = time.AddDays(0.5);
  const out = {};
  for (const p of PLANETS) {
    const lon = siderealLongitude(p, time);
    const speed = angDiff(siderealLongitude(p, before), siderealLongitude(p, after)); // deg/day
    out[p] = { name: p, lon, speed, retro: speed < 0 };
  }
  return out;
}

// Sidereal ascendant (lagna) for a UTC date and geographic location.
export function ascendant(date, lat, lon) {
  const time = A.MakeTime(date);
  const gast = A.SiderealTime(time); // hours, apparent
  const ramc = norm(gast * 15 + lon) * D2R;
  const eps = A.e_tilt(time).tobl * D2R;
  const phi = lat * D2R;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  const mc = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps));
  return {
    asc: norm(asc / D2R - lahiriTrue(time)),
    mc: norm(mc / D2R - lahiriTrue(time)),
    ayanamsa: lahiriTrue(time),
  };
}

// Sunrise / sunset around a date (used for the Vedic weekday, which runs sunrise to sunrise).
export function sunriseBefore(date, lat, lon) {
  const obs = new A.Observer(lat, lon, 0);
  const start = A.MakeTime(date).AddDays(-1.2);
  let r = A.SearchRiseSet(A.Body.Sun, obs, +1, start, 2);
  let last = null;
  while (r && r.date <= date) {
    last = r;
    r = A.SearchRiseSet(A.Body.Sun, obs, +1, r.AddDays(0.1), 2);
  }
  return last ? last.date : null;
}

// Sidereal longitude of a planet at an arbitrary date (for transits).
export function siderealAt(name, date) {
  return siderealLongitude(name, A.MakeTime(date));
}

export function ayanamsaAt(date) {
  return lahiriTrue(A.MakeTime(date));
}

// Hour angle of the Sun in hours (0 = local apparent noon, 12 = apparent midnight).
export function sunHourAngle(date, lat, lon) {
  return A.HourAngle(A.Body.Sun, A.MakeTime(date), new A.Observer(lat, lon, 0));
}

// Sunrise before the moment, the sunset after that sunrise, and the next sunrise.
export function sunDay(date, lat, lon) {
  const obs = new A.Observer(lat, lon, 0);
  const rise = sunriseBefore(date, lat, lon);
  if (!rise) return null;
  const set = A.SearchRiseSet(A.Body.Sun, obs, -1, A.MakeTime(rise).AddDays(0.01), 1.2);
  const next = A.SearchRiseSet(A.Body.Sun, obs, +1, A.MakeTime(rise).AddDays(0.5), 1.2);
  return set && next ? { rise, set: set.date, next: next.date } : null;
}
