import { buildKundli, currentDasha, VARGAS } from './kundli.js';
import { fullAnalysis, ord } from './analysis.js';
import { deepReading } from './reading.js';
import { setNodeMode } from './astro.js';
import { searchPlaces, localToUtc, fixedOffsetToUtc, formatOffset, guessZone } from './geo.js';
import { northIndian, southIndian, chartItems } from './charts.js';
import { SIGNS, RASHI, SIGN_LORD, PLANET_HINDI, HOUSE_NAMES, MAHADASHA_TEXT, PLANET_KARAKA } from './data.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dms = (deg) => { const d = Math.floor(deg), mf = (deg - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60); return `${d}°${String(m).padStart(2, '0')}'${String(s === 60 ? 59 : s).padStart(2, '0')}"`; };
const fmtDate = (d) => d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const STORE = 'jyotishi-ai.saved';
let chartStyle = localStorage.getItem('jyotishi-ai.style') || 'north';
let current = null;

// ---------------- Place search
const form = $('#birth-form');
const placeInput = $('#place');
const results = $('#place-results');
let searchTimer;
placeInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    const list = await searchPlaces(placeInput.value);
    results.innerHTML = list.map((r, i) => `<li data-i="${i}">${esc(r.label)} <small>${r.lat.toFixed(2)}, ${r.lon.toFixed(2)}${r.tz ? ' · ' + esc(r.tz) : ''}</small></li>`).join('');
    results.hidden = !list.length;
    results.onclick = (e) => {
      const li = e.target.closest('li'); if (!li) return;
      const r = list[+li.dataset.i];
      placeInput.value = r.label;
      $('#lat').value = r.lat.toFixed(4);
      $('#lon').value = r.lon.toFixed(4);
      $('#tz').value = r.tz || guessZone(r.lat, r.lon) || '';
      results.hidden = true;
      updateTzHint();
    };
  }, 300);
});
document.addEventListener('click', (e) => { if (!results.contains(e.target) && e.target !== placeInput) results.hidden = true; });
['date', 'time', 'tz', 'offset'].forEach((n) => form.elements[n].addEventListener('change', updateTzHint));

function parseOffset(str) {
  const m = String(str).trim().match(/^([+-])?(\d{1,2})(?::?(\d{2}))?$/);
  if (!m) return null;
  return (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0));
}

function readInput() {
  const f = form.elements;
  const [year, month, day] = f.date.value.split('-').map(Number);
  const [hour, minute, second = 0] = f.time.value.split(':').map(Number);
  const wall = { year, month, day, hour, minute, second };
  const lat = parseFloat(f.lat.value), lon = parseFloat(f.lon.value);
  let tz = f.tz.value.trim();
  const manual = f.offset.value.trim() ? parseOffset(f.offset.value) : null;
  let utc, offsetMinutes;
  if (manual !== null) { utc = fixedOffsetToUtc(wall, manual); offsetMinutes = manual; }
  else {
    if (!tz) tz = guessZone(lat, lon);
    if (!tz) throw new Error('Please choose a place from the list or enter a time zone / UTC offset.');
    ({ utc, offsetMinutes } = localToUtc(wall, tz));
  }
  return { name: f.name.value.trim(), gender: f.gender.value, node: f.node.value, wall, lat, lon, tz, place: f.place.value.trim(), birthUtc: utc, offsetMinutes, localTime: `${f.date.value} ${f.time.value}` };
}

function warTime(inp) {
  if (/Kolkata|Calcutta/.test(inp.tz || '') && inp.offsetMinutes === 390) return 'India was on War Time (IST + 1 hour) on this date, so the clock time is converted using UTC+06:30. If the recorded time was in normal IST, type +05:30 in the UTC offset box.';
  return '';
}

function updateTzHint() {
  try {
    const inp = readInput();
    if (isNaN(inp.birthUtc)) return;
    $('#tz-hint').innerHTML = `Local time ${esc(inp.localTime)} at ${formatOffset(inp.offsetMinutes)} = ${inp.birthUtc.toISOString().replace('T', ' ').slice(0, 19)} UTC.` + (warTime(inp) ? ` <b class="warn">${warTime(inp)}</b>` : '');
  } catch (e) { /* incomplete */ }
}

// ---------------- Saved charts
function loadSaved() { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; } }
function saveChart(f) {
  const list = loadSaved().filter((x) => !(x.name === f.name && x.date === f.date && x.time === f.time));
  list.unshift(f);
  localStorage.setItem(STORE, JSON.stringify(list.slice(0, 12)));
  renderSaved();
}
function renderSaved() {
  const list = loadSaved();
  $('#saved').innerHTML = list.length ? `<h3>Saved on this device</h3>` + list.map((x, i) => `<button class="chip" data-i="${i}">${esc(x.name)} · ${esc(x.date)}</button>`).join('') + ` <button class="chip ghost" id="clear-saved">Clear</button>` : '';
  $('#saved').onclick = (e) => {
    if (e.target.id === 'clear-saved') { localStorage.removeItem(STORE); renderSaved(); return; }
    const b = e.target.closest('[data-i]'); if (!b) return;
    fillForm(list[+b.dataset.i]); form.requestSubmit();
  };
}
function fillForm(x) { for (const [k, v] of Object.entries(x)) if (form.elements[k]) form.elements[k].value = v ?? ''; updateTzHint(); }
function formValues() { return Object.fromEntries(['name', 'gender', 'date', 'time', 'place', 'lat', 'lon', 'tz', 'offset', 'node'].map((k) => [k, form.elements[k].value])); }

const SAMPLES = {
  gandhi: { name: 'Mahatma Gandhi', gender: 'Male', date: '1869-10-02', time: '07:11:00', place: 'Porbandar, Gujarat, India', lat: '21.6417', lon: '69.6293', tz: '', offset: '+04:38' },
  amitabh: { name: 'Amitabh Bachchan', gender: 'Male', date: '1942-10-11', time: '16:00:00', place: 'Prayagraj (Allahabad), Uttar Pradesh, India', lat: '25.4358', lon: '81.8463', tz: 'Asia/Kolkata', offset: '+05:30' },
  sachin: { name: 'Sachin Tendulkar', gender: 'Male', date: '1973-04-24', time: '14:25:00', place: 'Mumbai, Maharashtra, India', lat: '18.9667', lon: '72.8333', tz: 'Asia/Kolkata', offset: '' },
  srk: { name: 'Shah Rukh Khan', gender: 'Male', date: '1965-11-02', time: '02:30:00', place: 'New Delhi, Delhi, India', lat: '28.6667', lon: '77.2167', tz: 'Asia/Kolkata', offset: '' },
  ambani: { name: 'Mukesh Ambani', gender: 'Male', date: '1957-04-19', time: '19:53:00', place: 'Aden, Yemen', lat: '12.8000', lon: '45.0000', tz: 'Asia/Aden', offset: '+03:00' },
};
$('#sample').addEventListener('change', (e) => { if (SAMPLES[e.target.value]) { fillForm(SAMPLES[e.target.value]); form.requestSubmit(); } e.target.value = ''; });

form.addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    const inp = readInput();
    setNodeMode(inp.node);
    const k = buildKundli(inp);
    k.input.gender = inp.gender;
    k.input.node = inp.node;
    k.input.warTime = warTime(inp);
    const a = fullAnalysis(k);
    const d = deepReading(k, a);
    current = { k, a, d };
    saveChart(formValues());
    history.replaceState(null, '', '#' + new URLSearchParams(formValues()).toString());
    render();
    $('#report').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error(err);
    alert(err.message);
  }
});

// ---------------- Rendering
const P_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
const badge = (label) => `<span class="badge ${label.toLowerCase().replace(/[^a-z]+/g, '-')}">${esc(label)}</span>`;
const bar = (score) => `<span class="bar"><span style="width:${score}%" class="${score >= 65 ? 'hi' : score >= 45 ? 'mid' : 'lo'}"></span></span><span class="num">${score}</span>`;

function chartSvg(k, varga, title) {
  const { items, lagnaSign } = chartItems(k, varga, { degrees: varga === 'D1' });
  return chartStyle === 'north' ? northIndian(items, lagnaSign, title) : southIndian(items, lagnaSign, title);
}

function render() {
  const { k, a } = current;
  const el = $('#report');
  el.hidden = false;
  const cd = currentDasha(k.dasha);
  const sections = [
    ['overview', 'Overview'], ['charts', 'Charts'], ['king', 'The King'], ['life', 'Life areas'], ['planets', 'Planets'], ['effects', 'Planet effects'],
    ['relations', 'Conjunctions & aspects'], ['houses', 'Houses'], ['doshas', 'Doshas & curses'], ['yogas', 'Yogas'], ['karma', 'Past-life karma'],
    ['remedies', 'Strength & remedies'], ['dasha', 'Dasha'], ['vargas', 'Divisional charts'],
  ];
  el.innerHTML = `
    <nav class="toc">${sections.map(([id, t]) => `<a href="#sec-${id}">${t}</a>`).join('')}
      <span class="spacer"></span>
      <button id="toggle-style">${chartStyle === 'north' ? 'South Indian style' : 'North Indian style'}</button>
      <button id="print">Print / PDF</button>
    </nav>
    ${overview(k, a, cd, current.d)}
    ${charts(k)}
    ${kingSec(current.d)}
    ${lifeSec(current.d)}
    ${planetsTable(k, a)}
    ${effects(k, a)}
    ${relationSec(current.d)}
    ${housesSec(k, a)}
    ${doshaSec(a, current.d)}
    ${yogaSec(a)}
    ${karmaSec(a)}
    ${remedySec(k, a)}
    ${dashaSec(k, cd)}
    ${vargaSec(k)}
  `;
  $('#toggle-style').onclick = () => { chartStyle = chartStyle === 'north' ? 'south' : 'north'; localStorage.setItem('jyotishi-ai.style', chartStyle); render(); };
  $('#print').onclick = () => { el.querySelectorAll('details').forEach((x) => { x.open = true; }); window.print(); };
  $('#varga-pick').onchange = (e) => { $('#varga-chart').innerHTML = chartSvg(k, e.target.value, e.target.value); };
  el.querySelectorAll('.dasha-row').forEach((r) => r.addEventListener('click', () => r.nextElementSibling.classList.toggle('open')));
}

function overview(k, a, cd, d) {
  const i = k.input;
  const L = k.lagna, M = k.planets.Moon, Sn = k.planets.Sun;
  const present = a.doshas.filter((d) => d.present);
  const weak = P_ORDER.filter((p) => a.strength[p].label === 'Weak');
  const strong = P_ORDER.filter((p) => a.strength[p].label === 'Strong');
  return `<section id="sec-overview" class="card">
    <h2><span class="ic">🪔</span>${esc(i.name)} · Janma Kundli</h2>
    <div class="facts">
      <div><b>Born</b>${esc(i.localTime)} (${formatOffset(i.offsetMinutes)})${i.tz ? ` · ${esc(i.tz)}` : ''}</div>
      <div><b>Place</b>${esc(i.place)} (${i.lat.toFixed(3)}, ${i.lon.toFixed(3)})</div>
      <div><b>Lagna (Ascendant)</b>${SIGNS[L.sign]} / ${RASHI[L.sign]} ${dms(L.deg)} · ${L.nakshatra.name} ${L.nakshatra.pada}</div>
      <div><b>Rashi (Moon sign)</b>${SIGNS[M.sign]} / ${RASHI[M.sign]}</div>
      <div><b>Janma Nakshatra</b>${k.janmaNakshatra.name} pada ${k.janmaNakshatra.pada} (lord ${k.janmaNakshatra.lord}, deity ${k.janmaNakshatra.deity})</div>
      <div><b>Gana / Nadi</b>${k.janmaNakshatra.gana} / ${k.janmaNakshatra.nadi}</div>
      <div><b>Sun sign (sidereal)</b>${SIGNS[Sn.sign]}</div>
      <div><b>Tithi</b>${k.panchang.tithi}</div>
      <div><b>Vara (Vedic weekday)</b>${k.panchang.vara}</div>
      <div><b>Yoga / Karana</b>${k.panchang.yoga} / ${k.panchang.karana}</div>
      <div><b>Ayanamsa (Lahiri)</b>${dms(k.ayanamsa)}</div>
      <div><b>Current dasha</b>${cd.map((x) => x.lord).join(' › ') || '—'}</div>
    </div>
    <div class="insights"><h3>✨ Key insights</h3><ul>${d.insights.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    <div class="summary">
      <p><b>In short:</b> ${SIGNS[L.sign]} ascendant ruled by ${SIGN_LORD[L.sign]} (${a.strength[SIGN_LORD[L.sign]].label.toLowerCase()}), Moon in ${SIGNS[M.sign]} in the ${ord(M.house)} house.
      ${strong.length ? `Strong planets: <b>${strong.join(', ')}</b>. ` : ''}${weak.length ? `Planets needing support: <b>${weak.join(', ')}</b>. ` : ''}
      ${a.lucky.yogakaraka ? `${a.lucky.yogakaraka} is your Yogakaraka (best planet for this ascendant). ` : ''}
      Doshas found: ${present.length ? present.map((d) => `<b>${esc(d.name)}</b>${d.severity ? ` (${esc(d.severity)})` : ''}`).join(', ') : 'none significant'}.
      Yogas: ${a.yogas.filter((y) => y.good).length} favourable combinations detected.</p>
      ${k.input.warTime ? `<p class="warn">${esc(k.input.warTime)}</p>` : ''}
      <p><b>Favourable:</b> day ${a.lucky.day}, deity ${a.lucky.deity}; supportive gemstones for this ascendant: ${a.lucky.gems.join(', ')} (only after expert advice).</p>
    </div>
  </section>`;
}

function charts(k) {
  return `<section id="sec-charts" class="card">
    <h2><span class="ic">🔯</span>Birth charts</h2>
    <div class="charts">
      <figure>${chartSvg(k, 'D1', 'Rashi D1')}<figcaption>Rashi (D1): the physical life</figcaption></figure>
      <figure>${chartSvg(k, 'D9', 'Navamsa D9')}<figcaption>Navamsa (D9): marriage, dharma, inner strength</figcaption></figure>
      <figure>${chartSvg(moonChart(k), 'D1', 'Chandra')}<figcaption>Chandra Kundli: chart from the Moon</figcaption></figure>
    </div>
    <p class="hint">${chartStyle === 'north' ? 'North Indian style: houses are fixed, numbers show the sign (1 = Aries).' : 'South Indian style: signs are fixed, the diagonal mark shows Lagna.'} ℞ = retrograde.</p>
  </section>`;
}

// Chandra lagna: same planets, Moon's sign used as ascendant.
function moonChart(k) {
  const m = k.planets.Moon;
  return { ...k, lagna: { ...k.lagna, vargas: { ...k.lagna.vargas, D1: m.sign } } };
}

function planetsTable(k, a) {
  const rows = P_ORDER.map((p) => {
    const P = k.planets[p], s = a.strength[p];
    return `<tr><td><b>${p}</b> <small>${PLANET_HINDI[p]}</small></td><td>${SIGNS[P.sign]}</td><td>${dms(P.deg)}${P.retro && p !== 'Rahu' && p !== 'Ketu' ? ' ℞' : ''}</td>
      <td>${P.house}</td><td>${P.nakshatra.name} ${P.nakshatra.pada} <small>(${P.nakshatra.lord})</small></td><td>${SIGNS[P.vargas.D9]}</td>
      <td>${esc(s.dignity)}${s.combust ? ', combust' : ''}</td><td>${esc(a.fn[p].nature)}</td><td class="score">${bar(s.score)}</td></tr>`;
  }).join('');
  return `<section id="sec-planets" class="card"><h2><span class="ic">🪐</span>Planetary positions</h2>
    <div class="scroll"><table><thead><tr><th>Graha</th><th>Sign</th><th>Degree</th><th>House</th><th>Nakshatra</th><th>Navamsa</th><th>Dignity</th><th>For this Lagna</th><th>Strength</th></tr></thead><tbody>
    <tr><td><b>Lagna</b></td><td>${SIGNS[k.lagna.sign]}</td><td>${dms(k.lagna.deg)}</td><td>1</td><td>${k.lagna.nakshatra.name} ${k.lagna.nakshatra.pada}</td><td>${SIGNS[k.lagna.vargas.D9]}</td><td></td><td></td><td></td></tr>
    ${rows}</tbody></table></div>
    <p class="hint">Strength is a transparent 0–100 index combining dignity, house, directional strength, combustion, retrogression, navamsa, Moon's brightness, conjunctions and planetary war. It approximates, but is not, full Shadbala.</p>
  </section>`;
}

function effects(k, a) {
  return `<section id="sec-effects" class="card"><h2><span class="ic">🌗</span>What each planet is doing in your chart</h2>
    ${a.houseEffects.map((e) => `<article class="effect ${e.leaning}">
      <h3>${e.planet} in the ${ord(e.house)} house <small>(${SIGNS[e.sign]})</small> ${badge(e.strength.label)} ${badge(e.nature)}</h3>
      <p class="meta">${esc(e.owns)}. Signifies ${PLANET_KARAKA[e.planet]}. ${e.strength.notes.length ? 'Factors: ' + esc(e.strength.notes.join('; ')) + '.' : ''}</p>
      <p class="good"><b>Good:</b> ${esc(e.good)}</p>
      <p class="bad"><b>Challenging:</b> ${esc(e.bad)}</p>
      <p class="lean">${e.leaning === 'good' ? `${e.planet} is well-placed and strong, so the favourable results dominate.` : e.leaning === 'bad' ? `${e.planet} is weak or afflicted, so the challenging side is more likely; see remedies below.` : `${e.planet} gives mixed results; both sides show at different times, especially in its dasha.`}</p>
    </article>`).join('')}
  </section>`;
}

function housesSec(k, a) {
  return `<section id="sec-houses" class="card"><h2><span class="ic">🏛️</span>House-by-house analysis (Bhavas)</h2>
    <div class="scroll"><table><thead><tr><th>House</th><th>Sign</th><th>Lord → placed in</th><th>Occupants</th><th>Aspected by</th><th>Verdict</th></tr></thead><tbody>
    ${a.houses.map((h) => `<tr><td><b>${h.num}</b> ${HOUSE_NAMES[h.num - 1]}<br><small>${esc(h.topics)}</small></td><td>${SIGNS[h.sign]}</td>
      <td>${h.lord} → ${ord(h.lordHouse)} <small>(${h.lordStrength.toLowerCase()})</small></td><td>${h.occupants.join(', ') || '—'}</td><td>${h.aspects.join(', ') || '—'}</td>
      <td>${badge(h.verdict)}</td></tr>`).join('')}
    </tbody></table></div></section>`;
}

function doshaSec(a, d) {
  return `<section id="sec-doshas" class="card"><h2><span class="ic">⚠️</span>Doshas &amp; curses</h2>
    ${a.doshas.map((d) => `<article class="dosha ${d.present ? 'yes' : 'no'}">
      <h3>${esc(d.name)} ${d.present ? badge(d.severity || 'Present') : badge('Not present')}</h3>
      <p>${esc(d.detail)}</p>
      ${d.remedies ? `<details><summary>Remedies</summary><ul>${d.remedies.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></details>` : ''}
      ${d.timeline && d.timeline.length ? `<details><summary>Sade Sati periods</summary><ul>${d.timeline.map((t) => `<li>${esc(t.phase)}: ${fmtDate(t.start)} – ${t.end ? fmtDate(t.end) : '…'}</li>`).join('')}</ul></details>` : ''}
    </article>`).join('')}
    <h3 class="sub">Shaap (curses) indicated in the chart</h3>
    <p class="hint">Brihat Parashara Hora Shastra describes curses carried from past lives, read from afflictions to the karaka planets and the 5th / 9th houses. They are indications to be pacified, not certainties.</p>
    ${d.shaap.length ? d.shaap.map((c) => `<article class="dosha yes"><h3>${esc(c.name)} ${badge(c.strength)}</h3><p>${esc(c.why)}</p><details><summary>Remedies</summary><p>${esc(c.remedy)}</p></details></article>`).join('') : '<p>No classical shaap combination is formed.</p>'}
  </section>`;
}

function kingSec(d) {
  return `<section id="sec-king" class="card accent-gold"><h2><span class="ic">👑</span>The King of your chart: ${d.king.king}</h2>
    ${d.king.lines.map((l) => `<p>${l}</p>`).join('')}
  </section>`;
}

function gauge(score) {
  const c = score >= 66 ? 'var(--good)' : score >= 50 ? 'var(--mid)' : 'var(--bad)';
  return `<span class="gauge" style="--p:${score};--c:${c}"><span>${score}</span></span>`;
}

function lifeSec(d) {
  const period = (t) => `<li>${t.maha} Mahadasha / ${t.antar} Antardasha: ${fmtDate(t.start)} – ${fmtDate(t.end)}${t.score >= 2 ? ' <b class="hot">strong</b>' : ''}</li>`;
  return `<section id="sec-life" class="card"><h2><span class="ic">🧭</span>Life areas in depth</h2>
    <p class="hint">Each area combines the relevant houses, their lords, natural significators (karakas) and divisional charts. "Timing" lists upcoming dasha periods ruled by the planets that signify the area.</p>
    <div class="areas">${d.areas.map((ar) => `<article class="area" id="area-${ar.id}">
      <header>${gauge(ar.score)}<div><h3>${ar.icon} ${esc(ar.title)}</h3><span class="verdict">${esc(ar.verdict)}</span>${ar.badge ? ` <span class="badge medium">${esc(ar.badge)}</span>` : ''}</div></header>
      <p>${esc(ar.summary)}</p>
      <div class="cols">
        ${ar.plus.length ? `<div><h4 class="good">Supporting factors</h4><ul>${ar.plus.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        ${ar.minus.length ? `<div><h4 class="bad">Challenging factors</h4><ul>${ar.minus.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      </div>
      ${ar.delays.length ? `<h4>${ar.id === 'marriage' || ar.id === 'children' ? 'Delay analysis' : 'Watch-outs'}</h4><ul>${ar.delays.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${ar.timing.length ? `<h4>${ar.id === 'health' ? 'Periods needing health care' : 'Timing: periods that activate this area'}</h4><ul>${ar.timing.map(period).join('')}</ul>` : ''}
      ${ar.note ? `<p class="hint">${esc(ar.note)}</p>` : ''}
      ${ar.transits && ar.transits.length ? `<h4>Jupiter–Saturn double transit on the 7th house / 7th lord</h4><ul>${ar.transits.map((w) => `<li>${fmtDate(w.start)} – ${fmtDate(w.end)}</li>`).join('')}</ul><p class="hint">Classical rule: marriage usually happens when a supporting dasha runs and Jupiter and Saturn both influence the 7th house or its lord.</p>` : ''}
      <details><summary>Remedies for this area</summary><ul>${ar.remedies.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
    </article>`).join('')}</div>
  </section>`;
}

function relationSec(d) {
  return `<section id="sec-relations" class="card"><h2><span class="ic">🔗</span>Conjunctions &amp; aspects</h2>
    <p class="hint">Planets in the same house blend their energies; a planet's aspect (drishti) is its gaze, which can protect, restrain or provoke.</p>
    ${d.rel.conj.length ? d.rel.conj.map((c) => `<article class="effect mixed"><h3>${c.pair.join(' + ')} in the ${ord(c.house)} house <small>(${c.orb.toFixed(1)}° apart)</small></h3><p>${esc(c.text)}</p></article>`).join('') : '<p>No two planets share a house.</p>'}
    <h3 class="sub">Important aspects</h3>
    <ul class="aspects">${d.rel.aspects.map((x) => `<li><b>${x.from} → ${x.to}:</b> ${esc(x.text)}</li>`).join('')}</ul>
  </section>`;
}

function yogaSec(a) {
  return `<section id="sec-yogas" class="card"><h2><span class="ic">🌟</span>Yogas (planetary combinations)</h2>
    ${a.yogas.length ? `<ul class="yogas">${a.yogas.map((y) => `<li class="${y.good ? 'good' : 'bad'}"><b>${esc(y.name)}</b>: ${esc(y.detail)}</li>`).join('')}</ul>` : '<p>No major classical yogas detected.</p>'}
  </section>`;
}

function karmaSec(a) {
  return `<section id="sec-karma" class="card"><h2><span class="ic">♾️</span>Past-life karma reflected in this life</h2>
    <p class="hint">Jyotish reads past-life tendencies through Rahu–Ketu, the Atmakaraka, the 5th, 9th and 12th houses, Saturn and the D60 chart.</p>
    ${a.karmic.items.map((it) => `<article><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></article>`).join('')}
  </section>`;
}

function remedySec(k, a) {
  const all = P_ORDER.map((p) => `<tr><td><b>${p}</b></td><td class="score">${bar(a.strength[p].score)}</td><td>${badge(a.strength[p].label)}</td><td><small>${esc(a.strength[p].notes.join('; '))}</small></td></tr>`).join('');
  return `<section id="sec-remedies" class="card"><h2><span class="ic">💎</span>Planet strength &amp; remedies</h2>
    <div class="scroll"><table><thead><tr><th>Graha</th><th>Strength</th><th></th><th>Why</th></tr></thead><tbody>${all}</tbody></table></div>
    ${a.remedies.length ? a.remedies.map((r) => `<article class="remedy">
      <h3>Strengthen ${r.planet} (${PLANET_HINDI[r.planet]}) ${badge(r.nature)}</h3>
      ${r.reasons.length ? `<p class="meta">Weak because: ${esc(r.reasons.join('; '))}.</p>` : ''}
      <ul>
        <li><b>Mantra:</b> ${esc(r.beej)} — ${r.count.toLocaleString()} times over 40 days (or 108 daily). Also: ${esc(r.vedic)}.</li>
        <li><b>Deity &amp; day:</b> ${esc(r.deity)}, ${r.day}.</li>
        <li><b>Daan (charity):</b> ${esc(r.daan)}.</li>
        <li><b>Fast:</b> ${esc(r.fast)}.</li>
        <li><b>Gemstone:</b> ${esc(r.gemAdvice)}</li>
        <li><b>Lifestyle:</b> ${esc(r.lifestyle)}</li>
      </ul></article>`).join('') : '<p>No planet is critically weak. Keep up general practices for your Lagna lord and current dasha lord.</p>'}
  </section>`;
}

function dashaSec(k, cd) {
  const now = new Date();
  const rows = k.dasha.maha.map((m) => {
    const active = m.start <= now && now < m.end;
    return `<tr class="dasha-row ${active ? 'active' : ''}"><td><b>${m.lord}</b></td><td>${fmtDate(m.start)}</td><td>${fmtDate(m.end)}</td><td>${MAHADASHA_TEXT[m.lord]}</td></tr>
      <tr class="sub ${active ? 'open' : ''}"><td colspan="4"><div class="antar">${m.sub.map((s) => `<span class="${s.start <= now && now < s.end ? 'active' : ''}">${m.lord}–${s.lord}: ${fmtDate(s.start)} → ${fmtDate(s.end)}</span>`).join('')}</div></td></tr>`;
  }).join('');
  const lord = cd[0]?.lord;
  return `<section id="sec-dasha" class="card"><h2><span class="ic">⏳</span>Vimshottari Dasha</h2>
    <p>Balance at birth: ${k.dasha.balance.lord} dasha, ${k.dasha.balance.years.toFixed(2)} years.
    ${cd.length ? `Running now: <b>${cd.map((d) => d.lord).join(' › ')}</b> (Mahadasha ${fmtDate(cd[0].start)} – ${fmtDate(cd[0].end)}). ${lord ? `${lord} is in your ${ord(k.planets[lord].house)} house, so this period activates ${esc(HOUSE_TOPIC(k.planets[lord].house))}.` : ''}` : ''}</p>
    <div class="scroll"><table class="dasha"><thead><tr><th>Mahadasha</th><th>From</th><th>To</th><th>Theme</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="hint">Click a Mahadasha to see its Antardashas.</p>
  </section>`;
}
const HOUSE_TOPIC = (h) => ['self and health', 'wealth and family', 'courage and siblings', 'home and mother', 'children and intellect', 'health, work and competition', 'marriage and partnerships', 'transformation and hidden matters', 'fortune, father and dharma', 'career and status', 'gains and networks', 'expenses, foreign lands and spirituality'][h - 1];

function vargaSec(k) {
  const opts = Object.entries(VARGAS).map(([key, v]) => `<option value="${key}" ${key === 'D10' ? 'selected' : ''}>${key} ${v.name} — ${v.area}</option>`).join('');
  const rows = ['Lagna', ...P_ORDER].map((p) => {
    const obj = p === 'Lagna' ? k.lagna : k.planets[p];
    return `<tr><td><b>${p}</b></td>${Object.keys(VARGAS).map((v) => `<td>${SIGNS[obj.vargas[v]].slice(0, 3)}</td>`).join('')}</tr>`;
  }).join('');
  return `<section id="sec-vargas" class="card"><h2><span class="ic">🧩</span>Divisional charts (Shodashvarga)</h2>
    <label>Show chart <select id="varga-pick">${opts}</select></label>
    <div class="charts single"><figure id="varga-chart">${chartSvg(k, 'D10', 'D10')}</figure></div>
    <div class="scroll"><table class="vargas"><thead><tr><th></th>${Object.keys(VARGAS).map((v) => `<th>${v}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
  </section>`;
}

// ---------------- Startup
renderSaved();
if (location.hash.length > 1) {
  const params = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  if (params.date) { fillForm(params); form.requestSubmit(); }
}
