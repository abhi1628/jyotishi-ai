// Place search and historical timezone handling, entirely client-side.
// Geocoding: Open-Meteo (free, no key, CORS enabled), with OpenStreetMap Nominatim as fallback.
// Timezone history: the browser's built-in IANA tz database via Intl, which knows
// historical offsets such as India's +06:30 war time (1942-45) and older local mean times.

// Old and alternate names of Indian (and nearby) cities that geocoders may not know.
const ALIASES = {
  allahabad: 'Prayagraj', bombay: 'Mumbai', calcutta: 'Kolkata', madras: 'Chennai', bangalore: 'Bengaluru',
  poona: 'Pune', baroda: 'Vadodara', benares: 'Varanasi', banaras: 'Varanasi', kashi: 'Varanasi', cawnpore: 'Kanpur',
  simla: 'Shimla', mysore: 'Mysuru', calicut: 'Kozhikode', trivandrum: 'Thiruvananthapuram', gurgaon: 'Gurugram',
  cochin: 'Kochi', pondicherry: 'Puducherry', mangalore: 'Mangaluru', belgaum: 'Belagavi', gulbarga: 'Kalaburagi',
  hubli: 'Hubballi', tuticorin: 'Thoothukudi', trichy: 'Tiruchirappalli', vizag: 'Visakhapatnam', faizabad: 'Ayodhya',
  mughalsarai: 'Pandit Deen Dayal Upadhyaya Nagar', jubbulpore: 'Jabalpur', ootacamund: 'Ooty', baroach: 'Bharuch',
};

// Towns whose usual spelling differs from the geocoder's: both spellings are searched, because the
// usual one finds only small places of the same name (Motihari city is listed as "Mothihari").
const ALSO = { motihari: 'Mothihari', chhapra: 'Chapra', danapur: 'Dinapore', purnea: 'Purnia' };

export async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  const head = q.split(',')[0].trim();
  const name = ALIASES[head.toLowerCase()] || head;
  try {
    const find = async (n) => {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(n)}&count=20&language=en&format=json`);
      return (await res.json()).results || [];
    };
    const other = ALSO[name.toLowerCase()];
    const found = (await Promise.all([name, ...(other ? [other] : [])].map(find))).flat();
    let results = found.filter((r, i) => found.findIndex((x) => x.id === r.id) === i)
      .sort((x, y) => (y.population || 0) - (x.population || 0))
      .map((r) => ({
        label: [r.name, r.admin2 && r.admin2 !== r.name ? r.admin2 : null, r.admin1, r.country].filter(Boolean).join(', '),
        lat: r.latitude, lon: r.longitude, tz: r.timezone, pop: r.population || 0,
      }));
    // If the user typed "City, State/Country", prefer matching entries.
    const rest = q.split(',').slice(1).map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (rest.length) {
      const m = results.filter((r) => rest.every((t) => r.label.toLowerCase().includes(t)));
      if (m.length) results = m;
    }
    if (results.length) return results.slice(0, 10);
  } catch (e) { console.warn('Open-Meteo geocoding failed', e); }
  return nominatim(q);
}

// One-zone countries around India, so a backup result never relies on a guess from coordinates.
const COUNTRY_ZONE = { in: 'Asia/Kolkata', np: 'Asia/Kathmandu', bd: 'Asia/Dhaka', pk: 'Asia/Karachi', lk: 'Asia/Colombo', bt: 'Asia/Thimphu' };
async function nominatim(q) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=8&q=${encodeURIComponent(q)}`, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    return data.map((r) => ({ label: r.display_name, lat: +r.lat, lon: +r.lon, tz: COUNTRY_ZONE[r.address && r.address.country_code] || null }));
  } catch (e) {
    return [];
  }
}

// Offset (minutes east of UTC) of an IANA zone at a given UTC instant.
export function zoneOffsetMinutes(tz, utcMs) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts = Object.fromEntries(dtf.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
  const y = +parts.year;
  const asUtc = Date.UTC(y, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  // Years before 100 AD are not handled by Date.UTC the obvious way; not relevant here.
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}

// Convert a local wall-clock time in an IANA zone to a UTC Date.
export function localToUtc({ year, month, day, hour, minute, second = 0 }, tz) {
  const wall = Date.UTC(year, month - 1, day, hour, minute, second);
  let off = zoneOffsetMinutes(tz, wall);
  let utc = wall - off * 60000;
  const off2 = zoneOffsetMinutes(tz, utc);
  if (off2 !== off) utc = wall - off2 * 60000;
  return { utc: new Date(utc), offsetMinutes: zoneOffsetMinutes(tz, utc) };
}

export function fixedOffsetToUtc({ year, month, day, hour, minute, second = 0 }, offsetMinutes) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second) - offsetMinutes * 60000);
}

export function formatOffset(min) {
  const sign = min >= 0 ? '+' : '-';
  const a = Math.abs(min);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`;
}

// Rough zone guess from longitude, used only if no IANA zone is known.
// Nepal needs its real outline: a simple box would also cover Lucknow, Gorakhpur and north Bihar.
const NEPAL = [[80.06, 28.83], [80.5, 28.65], [81.2, 28.36], [81.6, 27.99], [81.9, 27.86], [82.7, 27.72], [82.75, 27.5], [83.3, 27.33], [83.42, 27.47], [83.85, 27.35],
  [84.1, 27.5], [84.65, 27.32], [84.65, 27.04], [84.85, 27.0], [85.2, 26.87], [85.2, 26.76], [85.7, 26.82], [85.85, 26.57], [86.05, 26.65], [86.35, 26.62], [86.75, 26.43], [87.05, 26.58],
  [87.09, 26.44], [87.27, 26.41], [87.4, 26.4], [87.9, 26.44], [88.05, 26.43], [88.19, 26.75], [88.0, 27.1], [88.12, 27.87], [86.5, 28.0], [85.7, 28.35], [84.2, 29.0], [82.1, 30.35], [81.4, 30.4],
  [81.0, 30.2], [80.85, 30.1], [80.4, 29.75], [80.25, 29.4], [80.3, 29.15], [80.06, 28.95]];
function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export function guessZone(lat, lon) {
  if (inside(NEPAL, lon, lat)) return 'Asia/Kathmandu';
  if (lat > 6 && lat < 37 && lon > 68 && lon < 98) return 'Asia/Kolkata';
  return null;
}
