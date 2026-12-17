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

export async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  const head = q.split(',')[0].trim();
  const name = ALIASES[head.toLowerCase()] || head;
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=20&language=en&format=json`;
    const res = await fetch(url);
    const data = await res.json();
    let results = (data.results || [])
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

async function nominatim(q) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=8&q=${encodeURIComponent(q)}`, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    return data.map((r) => ({ label: r.display_name, lat: +r.lat, lon: +r.lon, tz: null }));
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
export function guessZone(lat, lon) {
  if (lat > 26 && lat < 31 && lon > 80 && lon < 88.2) return 'Asia/Kathmandu';
  if (lat > 6 && lat < 37 && lon > 68 && lon < 98) return 'Asia/Kolkata';
  return null;
}
