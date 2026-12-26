import { buildKundli, currentDasha, VARGAS } from './kundli.js';
import { fullAnalysis, karaka, topics, phaseName, dignity, remedyOf } from './analysis.js';
import { deepReading } from './reading.js';
import { setNodeMode } from './astro.js';
import { searchPlaces, localToUtc, fixedOffsetToUtc, formatOffset, guessZone } from './geo.js';
import { northIndian, southIndian, chartItems } from './charts.js';
import { SIGNS, RASHI, SIGN_LORD, PLANET_HINDI, HOUSE_NAMES, MAHADASHA_TEXT, VARA_LORD } from './data.js';
import { MAHADASHA_TEXT_HI, NAK_DEITY_HI, YOGA_HI, KARANA_HI, GANA_HI, NADI_HI } from './data-hi.js';
import { L, setLang, getLang, isHi, t, applyStatic, pn, sn, nk, ord, house, houseNom, list, tv, fmtDate } from './i18n.js';
import { section, chartText, chartShort, vargaText, doshaText, yogaText, glossary, houseShort, houseWords, dashaShort, vargaHouse } from './explain.js';
import { birthTimeCheck, areaSignals } from './confidence.js';
import { ashtakavarga, AV_PLANETS, savLevel, bavLevel } from './ashtakavarga.js';
import { gochar, GOCHAR_GOOD, sadeSatiCycles, saturnPhases } from './gochar.js';
import { mahaMeaning, antarMeaning, pratyMeaning } from './dasha-read.js';
import { SB_PLANETS, SB_REQUIRED, sbLevel } from './shadbala.js';
import { lagnaTrait, moonTrait, areaPlain, areaPoints, effectLines, childTrait, planetPlain, mahaPlain, antarPlain, childPeriod, nextLine, periodWhy, doshaLife, yogaLife, groupYogas, remedyFor, remedyDo, noBrackets } from './plain.js';
import { QUESTIONS, STATUS, answer, matchQuestion, chartFacts } from './ask.js';
import { ASK_ENDPOINT } from './config.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dms = (deg) => { const d = Math.floor(deg), mf = (deg - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60); return `${d}°${String(m).padStart(2, '0')}'${String(s === 60 ? 59 : s).padStart(2, '0')}"`; };
const STORE = 'jyotishi-ai.saved';
let chartStyle = localStorage.getItem('jyotishi-ai.style') || 'north';
let current = null;

// ---------------- Place search
const form = $('#birth-form');
const placeInput = $('#place');
const results = $('#place-results');
let searchTimer;
let lastResults = [];
function choosePlace(r) {
  placeInput.value = r.label;
  $('#lat').value = r.lat.toFixed(4);
  $('#lon').value = r.lon.toFixed(4);
  $('#tz').value = r.tz || guessZone(r.lat, r.lon) || '';
  $('#offset').value = '';
  results.hidden = true;
  placeInput.dataset.chosen = r.label;
  updateTzHint();
}
placeInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  placeInput.dataset.chosen = '';
  searchTimer = setTimeout(async () => {
    const list = await searchPlaces(placeInput.value);
    lastResults = list;
    results.innerHTML = list.map((r, i) => `<li data-i="${i}">${esc(r.label)} <small>${r.lat.toFixed(2)}, ${r.lon.toFixed(2)}${r.tz ? ' · ' + esc(r.tz) : ''}</small></li>`).join('');
    results.hidden = !list.length;
    results.onclick = (e) => {
      const li = e.target.closest('li'); if (!li) return;
      choosePlace(list[+li.dataset.i]);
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
  if (isNaN(lat) || isNaN(lon)) throw new Error(L('Please pick your place of birth from the list.', 'कृपया सूची से अपना जन्म स्थान चुनें।'));
  let tz = f.tz.value.trim();
  const manual = f.offset.value.trim() ? parseOffset(f.offset.value) : null;
  let utc, offsetMinutes;
  if (manual !== null) { utc = fixedOffsetToUtc(wall, manual); offsetMinutes = manual; }
  else {
    if (!tz) tz = guessZone(lat, lon);
    if (!tz) { $('#advanced').open = true; throw new Error(L('Please choose a place from the list, or enter a time zone or UTC offset under Advanced settings.', 'कृपया सूची से स्थान चुनें, या उन्नत सेटिंग में समय-क्षेत्र या UTC अंतर भरें।')); }
    ({ utc, offsetMinutes } = localToUtc(wall, tz));
  }
  return { name: f.name.value.trim(), gender: f.gender.value, node: f.node.value, wall, lat, lon, tz, place: f.place.value.trim(), birthUtc: utc, offsetMinutes, localTime: `${f.date.value} ${f.time.value}` };
}

function warTime(inp) {
  if (/Kolkata|Calcutta/.test(inp.tz || '') && inp.offsetMinutes === 390) return L('India was on War Time (IST + 1 hour) on this date, so the clock time is converted using UTC+06:30. If the recorded time was in normal IST, type +05:30 in the UTC offset box.', 'इस तिथि पर भारत में युद्धकालीन समय (IST + 1 घंटा) लागू था, इसलिए समय UTC+06:30 से बदला गया है। यदि जन्म समय सामान्य IST में लिखा गया था, तो UTC अंतर में +05:30 लिखें।');
  return '';
}

function updateTzHint() {
  try {
    const inp = readInput();
    if (isNaN(inp.birthUtc)) return;
    $('#tz-hint').innerHTML = L(`Local time ${esc(inp.localTime)} at ${formatOffset(inp.offsetMinutes)} = ${inp.birthUtc.toISOString().replace('T', ' ').slice(0, 19)} UTC.`, `स्थानीय समय ${esc(inp.localTime)} (${formatOffset(inp.offsetMinutes)}) = ${inp.birthUtc.toISOString().replace('T', ' ').slice(0, 19)} UTC।`) + (warTime(inp) ? ` <b class="warn">${warTime(inp)}</b>` : '');
  } catch (e) { /* incomplete */ }
}

// Build the kundli and the (language-dependent) reading.
function compute(inp) {
  setNodeMode(inp.node);
  const k = buildKundli(inp);
  k.input.gender = inp.gender;
  k.input.node = inp.node;
  k.input.warTime = warTime(inp);
  const a = fullAnalysis(k);
  const d = deepReading(k, a, new Date(), getStatus(k));
  current = { k, a, d, inp };
}

// ---------------- Language
function applyLang() {
  applyStatic();
  document.title = L('Jyotishi AI · Vedic Kundli & Analysis', 'ज्योतिषी AI · वैदिक कुंडली और विश्लेषण');
  renderSaved();
  updateTzHint();
}
$('#lang-toggle').addEventListener('click', () => {
  setLang(isHi() ? 'en' : 'hi');
  applyLang();
  if (current) { compute(current.inp); render(); }
});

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
  $('#saved').innerHTML = list.length ? `<h3>${t('saved')}</h3>` + list.map((x, i) => `<button class="chip" data-i="${i}">${esc(x.name)} · ${esc(x.date)}</button>`).join('') + ` <button class="chip ghost" id="clear-saved">${t('clear')}</button>` : '';
  $('#saved').onclick = (e) => {
    if (e.target.id === 'clear-saved') { clearAll(); return; }
    const b = e.target.closest('[data-i]'); if (!b) return;
    fillForm(list[+b.dataset.i]); form.requestSubmit();
  };
}
// Clear removes everything this site keeps about the charts: the saved list, the answers to
// "already married?" etc., the birth details in the address bar, the form and the open report.
function clearAll() {
  localStorage.removeItem(STORE);
  for (const key of Object.keys(localStorage)) if (key.startsWith('jyotishi-ai.status.')) localStorage.removeItem(key);
  sessionStorage.removeItem('jyotishi-ai.tab');
  history.replaceState(null, '', location.pathname + location.search);
  form.reset();
  placeInput.dataset.chosen = '';
  current = null;
  $('#report').innerHTML = '';
  $('#report').hidden = true;
  renderSaved();
  updateTzHint();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function fillForm(x) { for (const [k, v] of Object.entries(x)) if (form.elements[k]) form.elements[k].value = v ?? ''; placeInput.dataset.chosen = x.lat ? x.place : ''; updateTzHint(); }
function formValues() { return Object.fromEntries(['name', 'gender', 'date', 'time', 'place', 'lat', 'lon', 'tz', 'offset', 'node'].map((k) => [k, form.elements[k].value])); }



form.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    // If a place was typed but not picked from the list, use the best match.
    if (!placeInput.dataset.chosen && (!form.elements.lat.value || !form.elements.lon.value)) {
      const list = lastResults.length ? lastResults : await searchPlaces(placeInput.value);
      if (!list.length) { $('#advanced').open = true; throw new Error(L('Could not find this place. Try a nearby town, or enter latitude and longitude under Advanced settings.', 'यह स्थान नहीं मिला। पास का कोई शहर आज़माएँ, या उन्नत सेटिंग में अक्षांश-देशांतर भरें।')); }
      choosePlace(list[0]);
    }
    const inp = readInput();
    compute(inp);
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
// The CSS class comes from the English label; the text is translated.
const badge = (label) => `<span class="badge ${String(label).toLowerCase().replace(/[^a-z]+/g, '-')}">${esc(tv(label))}</span>`;
const bar = (score) => `<span class="bar"><span style="width:${score}%" class="${score >= 65 ? 'hi' : score >= 45 ? 'mid' : 'lo'}"></span></span><span class="num">${score}</span>`;
// A small link to the matching tutorial; the long explanations live in the Tutorials tab.
const learn = (key, title = L('What does this mean?', 'इसका क्या अर्थ है?')) => `<a href="#" class="learn" data-learn="${key}">ℹ️ ${title}</a>`;
const natureTag = (n, forYou = false) => `<span class="badge nat-${n.toLowerCase()}">${forYou ? L('For you: ', 'आपके लिए: ') : ''}${{ Yogakaraka: L('Best planet (Yogakaraka)', 'सबसे शुभ (योगकारक)'), Benefic: L('Good', 'शुभ'), Malefic: L('Troublemaker', 'कष्टकारी'), Neutral: L('Neutral', 'सम'), Mixed: L('Mixed', 'मिश्रित') }[n] || esc(tv(n))}</span>`;
const factor = (x) => typeof x === 'string' ? `<li>${esc(x)}</li>` : `<li>${esc(x.t)}${x.why ? `<span class="why">${esc(x.why)}</span>` : ''}</li>`;
const TITHI_HI = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];
const VARA_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const mdText = (p) => L(MAHADASHA_TEXT[p], MAHADASHA_TEXT_HI[p]);

function chartSvg(k, varga, title) {
  const { items, lagnaSign } = chartItems(k, varga, { degrees: varga === 'D1' });
  const labels = varga === 'D1' ? houseWords() : null; // house meanings on the birth chart and the Moon chart
  return chartStyle === 'north' ? northIndian(items, lagnaSign, title, labels) : southIndian(items, lagnaSign, title, labels);
}
// Key to the small house names drawn in the chart: what each house stands for.
function houseKey() {
  const w = houseWords();
  return `<details class="house-key" open><summary>${L('What each house shows (the small words in the chart)', 'हर भाव क्या दिखाता है (कुंडली में छोटे शब्द)')}</summary>
    <p class="hint">${chartStyle === 'north'
      ? L('Houses are counted from the Lagna: the top centre diamond is the 1st house, then anticlockwise (top left is the 2nd). The numbers in the chart are signs (1 = Aries … 12 = Pisces), not houses.', 'भाव लग्न से गिने जाते हैं: ऊपर बीच का खाना पहला भाव है, फिर उल्टी दिशा में (ऊपर बायाँ दूसरा)। कुंडली में लिखे अंक राशियाँ हैं (1 = मेष … 12 = मीन), भाव नहीं।')
      : L('Signs are fixed in the South Indian chart; the house number is written in each box, counted from the Lagna box (marked with a slash).', 'दक्षिण भारतीय कुंडली में राशियाँ स्थिर रहती हैं; हर खाने में भाव संख्या लिखी है, जो लग्न वाले खाने (तिरछी रेखा) से गिनी गई है।')}</p>
    <ol class="hk">${w.map((x, i) => `<li><b>${x}:</b> ${houseShort(i + 1)}</li>`).join('')}</ol></details>`;
}

const TAB_KEY = 'jyotishi-ai.tab';
function tabs() {
  return [
    ['overview', '🪔', L('Summary', 'सार')], ['ask', '🙋', L('Ask', 'पूछें')], ['charts', '🔯', L('Charts', 'कुंडली')], ['life', '🧭', L('Life areas', 'जीवन-क्षेत्र')],
    ['health', '🌿', L('Health', 'स्वास्थ्य')], ['planets', '🪐', L('Planets & houses', 'ग्रह और भाव')], ['doshas', '⚠️', L('Doshas', 'दोष')],
    ['yogas', '🌟', L('Yogas & karma', 'योग और कर्म')], ['dasha', '⏳', L('Dasha & transits', 'दशा और गोचर')], ['remedies', '💎', L('Remedies', 'उपाय')],
    ['learn', '📖', L('Tutorials', 'सीखें')],
  ];
}

function showTab(id, anchor) {
  const el = $('#report');
  el.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === id));
  el.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === id ? 'true' : 'false'));
  const btn = el.querySelector(`.tabs button[data-tab="${id}"]`);
  if (btn) btn.scrollIntoView({ block: 'nearest', inline: 'center' });
  sessionStorage.setItem(TAB_KEY, id);
  const target = anchor && document.getElementById(anchor);
  if (target) { const fold = target.closest('details'); if (fold) fold.open = true; target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else el.querySelector('.tabs').scrollIntoView({ block: 'start' });
}

function render() {
  const { k, a, d } = current;
  const el = $('#report');
  el.hidden = false;
  const cd = currentDasha(k.dasha);
  current.check = birthTimeCheck(k);
  const av = ashtakavarga(k);
  const content = {
    overview: overview(k, a, cd, d),
    charts: charts(k) + vargaSec(k) + avSec(k, av),
    life: lifeSec(d),
    health: healthSec(d),
    planets: kingSec(k, a, d) + effects(k, a) + relationSec(d) + planetsTable(k, a) + sbSec(k, a) + housesSec(k, a),
    doshas: doshaSec(k, a, d),
    yogas: yogaSec(a) + karmaSec(a),
    dasha: dashaSec(k, a, cd) + gocharSec(k, av),
    remedies: gemSec(k, a) + remedySec(k, a),
    ask: askSec(),
    learn: tutorialsSec(),
  };
  const active = content[sessionStorage.getItem(TAB_KEY)] ? sessionStorage.getItem(TAB_KEY) : 'overview';
  el.innerHTML = `
    <nav class="tabs" role="tablist">${tabs().map(([id, ic, tt]) => `<button role="tab" data-tab="${id}" aria-selected="${id === active}"><span>${ic}</span>${tt}</button>`).join('')}</nav>
    <div class="tools">
      <button id="toggle-style">${chartStyle === 'north' ? L('South Indian style', 'दक्षिण भारतीय शैली') : L('North Indian style', 'उत्तर भारतीय शैली')}</button>
      <button id="print">${L('Print / PDF (full report)', 'प्रिंट / PDF (पूरी रिपोर्ट)')}</button>
    </div>
    ${tabs().map(([id]) => `<div class="tab ${id === active ? 'active' : ''}" data-tab="${id}" role="tabpanel">${content[id]}</div>`).join('')}
  `;
  el.querySelector('.tabs').onclick = (e) => { const b = e.target.closest('button[data-tab]'); if (b) showTab(b.dataset.tab); };
  el.onclick = (e) => {
    const l = e.target.closest('[data-learn]');
    if (l) { e.preventDefault(); showTab('learn', `tut-${l.dataset.learn}`); return; }
    const sb = e.target.closest('[data-status-set]');
    if (sb) { const key = sb.closest('[data-status]').dataset.status, val = sb.dataset.statusSet; const prev = getStatus()[key] || {};
      setStatus(key, val === 'skip' ? null : { has: val === 'true', year: val === 'true' ? prev.year : undefined }); if (lastAsk) ask(lastAsk[0], lastAsk[1], true); return; }
    const pb = e.target.closest('[data-parent-set]');
    if (pb) {
      setStatus(pb.closest('[data-parent]').dataset.parent, pb.dataset.parentSet === 'true' ? { has: true } : null);
      compute(current.inp); render(); showTab('life', 'area-parents'); return;
    }
    const q = e.target.closest('[data-ask]');
    if (q) { e.preventDefault(); ask(q.dataset.ask); return; }
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); const [tab, anchor] = g.dataset.goto.split(':'); showTab(tab, anchor); }
  };
  el.onchange = (e) => {
    const y = e.target.closest('[data-status-year]');
    if (!y) return;
    const key = y.closest('[data-status]').dataset.status, yr = parseInt(y.value, 10);
    const born = new Date(current.k.input.birthUtc).getFullYear();
    setStatus(key, { has: true, year: yr >= born && yr <= new Date().getFullYear() ? yr : undefined });
    if (lastAsk) ask(lastAsk[0], lastAsk[1], true);
  };
  $('#ask-form').onsubmit = (e) => { e.preventDefault(); const t = $('#ask-text').value.trim(); if (t) ask(null, t); };
  $('#toggle-style').onclick = () => { chartStyle = chartStyle === 'north' ? 'south' : 'north'; localStorage.setItem('jyotishi-ai.style', chartStyle); render(); };
  $('#print').onclick = () => { el.querySelectorAll('details:not(.pd), details.pd.cur').forEach((x) => { x.open = true; }); window.print(); };
  $('#varga-pick').onchange = (e) => { $('#varga-chart').innerHTML = chartSvg(k, e.target.value, e.target.value); $('#varga-explain').innerHTML = vargaText(e.target.value) + chartReading(k, e.target.value); };
}

// ---------------- Summary: one plain screen, in the order a reader needs it. Everything here is
// picked from the same factors the other tabs show; details follow in collapsible parts.
const pillTone = { good: '🟢', neutral: '🟡', bad: '🔴' };
// One thing to avoid, by the planet that needs the most care.
const AVOID = {
  Sun: ['Do not let ego or anger spoil relations with your father or seniors.', 'अहंकार या क्रोध से पिता या वरिष्ठों से संबंध न बिगाड़ें।'],
  Moon: ['Do not take big decisions when upset or late at night.', 'मन परेशान हो या रात देर हो तो बड़े निर्णय न लें।'],
  Mars: ['Do not act in anger; avoid rash driving.', 'क्रोध में कोई कदम न उठाएँ; तेज़ गाड़ी चलाने से बचें।'],
  Mercury: ['Do not rely on spoken promises about money; keep them in writing.', 'पैसे की मौखिक बातों पर भरोसा न करें; लिखित रखें।'],
  Jupiter: ['Do not ignore the advice of teachers and elders.', 'गुरुओं और बड़ों की सलाह की अनदेखी न करें।'],
  Venus: ['Do not overspend on comfort and show.', 'सुख-सुविधा और दिखावे पर अधिक ख़र्च न करें।'],
  Saturn: ['Do not put off duties or look for shortcuts.', 'ज़िम्मेदारियाँ न टालें और छोटा रास्ता न खोजें।'],
  Rahu: ['Do not take risky shortcuts, speculate or overthink rumours.', 'जोखिम भरे छोटे रास्ते, सट्टा और अफ़वाहों से बचें।'],
  Ketu: ['Do not leave work or relationships suddenly.', 'काम या रिश्ते अचानक न छोड़ें।'],
};
const CONJ_DOSHA = ['grahan', 'angarak', 'vish', 'shrapit', 'guruchandal'];

const eclipsed = (k, p) => ['Rahu', 'Ketu'].some((n) => k.planets[n].sign === k.planets[p].sign);

function summaryData(k, a, d) {
  const child = a.ageYears < 12;
  const lord = SIGN_LORD[k.lagna.sign], KP = k.planets[lord], ks = a.strength[lord];
  // Now and next: the running Antardasha and the one after it.
  const now = new Date(), all = k.dasha.maha.flatMap((m) => m.sub.map((s) => ({ m: m.lord, s: s.lord, start: s.start, end: s.end })));
  const at = all.findIndex((x) => x.start <= now && now < x.end);
  const periods = at < 0 ? [] : all.slice(at, at + 2).map((x) => ({ ...x, tone: antarMeaning(k, a, x.m, x.s).tone }));
  // Strengths and care points come from the life areas (for a child: only health, studies and parents).
  const pool = d.areas.filter((x) => (child ? ['health', 'education', 'parents'] : ['wealth', 'career', 'marriage', 'children', 'health', 'education', 'property', 'parents']).includes(x.id) && x.score != null);
  const sorted = pool.slice().sort((x, y) => y.score - x.score);
  const goods = sorted.filter((x) => x.score >= 56 && x.plus.length).slice(0, 3);
  const cares = a.doshas.filter((q) => q.present && q.severity === 'High').slice(0, 2).map((x) => ({ dosha: true, title: x.name.replace(/ \(.*\)/, ''), cause: doshaCause(x), effect: doshaLife(x.key, { child, hit: eclipsedBy(k) }) }));
  for (const x of sorted.slice().reverse()) {
    if (cares.length >= 4 || x.score >= 56 || goods.includes(x)) continue;
    const c = areaPoints(x, 1).cares[0];
    if (c) cares.push({ id: x.id, title: x.title, cause: c.why, effect: c.text });
  }
  const byStrength = P_ORDER.slice(0, 7).slice().sort((x, y) => a.strength[x].score - a.strength[y].score);
  // A tight conjunction dosha outranks the weakest planet for the "avoid" line.
  const tight = a.doshas.find((x) => x.present && x.severity === 'High' && CONJ_DOSHA.includes(x.key));
  const careP = tight ? { grahan: eclipsed(k, 'Moon') ? 'Moon' : 'Sun', angarak: 'Mars', vish: 'Moon', shrapit: 'Saturn', guruchandal: 'Jupiter' }[tight.key] : byStrength[0];
  // Three remedies, each with the reason it was chosen.
  const remedies = [];
  const remedy = (p, why) => { if (remedies.length < (child ? 2 : 3) && !remedies.some((r) => r.p === p)) remedies.push({ p, why }); };
  if (tight) remedy(careP, L(`because of ${tight.name.replace(/ \(.*\)/, '')}`, `${tight.name.replace(/ \(.*\)/, '')} के कारण`));
  if (ks.label === 'Weak') remedy(lord, L(`${lord}, the king of your chart, is weak`, `कुंडली के राजा ${pn(lord)} कमज़ोर हैं`));
  if (periods[0] && periods[0].tone === 'bad') remedy(periods[0].s, L(`the period of ${periods[0].s} is running and needs care`, `अभी ${pn(periods[0].s)} का समय चल रहा है, जिसमें ध्यान चाहिए`));
  for (const p of byStrength) remedy(p, a.strength[p].label === 'Weak' ? L(`${p} is weak in your chart`, `आपकी कुंडली में ${pn(p)} कमज़ोर हैं`) : L(`${p} has less strength than your other planets`, `बाकी ग्रहों के मुकाबले ${pn(p)} का बल कम है`));
  const wear = child ? [] : a.gems.stones.filter((s) => ['recommended', 'optional'].includes(s.verdict)).sort((x, y) => (y.main ? 1 : 0) - (x.main ? 1 : 0));
  const careful = child ? [] : a.gems.stones.filter((s) => s.verdict === 'caution');
  const avoid = child ? [] : P_ORDER.filter((p) => a.fn[p].nature === 'Malefic' && !a.gems.stones.some((s) => s.planet === p));
  return { child, lord, KP, ks, periods, goods, cares, careP, remedies, wear, careful, avoid };
}
const eclipsedBy = (k) => ['Sun', 'Moon'].filter((p) => eclipsed(k, p));
const sentence1 = (t) => noBrackets(t).split(/[.।](\s|$)/)[0].trim();
const doshaCause = (x) => sentence1(x.detail);

// Which planets sit where, and what each one does in daily life. Empty houses are left out.
function placeTable(k, a, child) {
  const st = getStatus(), eff = Object.fromEntries(a.houseEffects.map((e) => [e.planet, e]));
  const rows = [];
  for (let h = 1; h <= 12; h++) {
    const ps = P_ORDER.filter((p) => k.planets[p].house === h);
    ps.forEach((p, i) => {
      const e = eff[p];
      const text = child ? childTrait(p, a.strength[p].label === 'Strong') : effectLines(e, st, true).map((x) => `<span class="${x.good ? 'g' : 'b'}">${x.good ? '👍' : '⚠️'} ${esc(x.text)}</span>`).join('');
      rows.push(`<tr${i ? '' : ' class="h"'}>${i ? '' : `<th rowspan="${ps.length}">${houseNom(h)}<small>${houseWords()[h - 1]} · ${sn(k.planets[p].sign)}</small></th>`}<td class="pl"><b>${pn(p)}</b> ${Math.floor(k.planets[p].deg)}°</td><td>${text}</td></tr>`);
    });
  }
  return `<table class="places"><thead><tr><th>${L('House', 'भाव')}</th><th>${L('Planet', 'ग्रह')}</th><th>${child ? L('Nature it gives', 'स्वभाव पर असर') : L('Effect on life', 'जीवन पर असर')}</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function summaryCards(k, a, d, cd) {
  const s = summaryData(k, a, d), c = current.check, ish = a.lucky.ishta;
  const gem = (p) => esc(remedyOf(p).gem.split(':')[0]);
  const yogas = groupYogas(a.yogas, a.strength).filter((y) => y.good && !y.partial);
  const bigYoga = yogas.find((y) => /Mahapurusha/.test(y.key)) || yogas.find((y) => y.id === 'Gaja Kesari Yoga');
  const kingText = { Strong: L(`${s.lord}, the king of your chart, is strong, so you can face difficulty and rise again.`, `कुंडली के राजा ${pn(s.lord)} बलवान हैं, इसलिए आप मुश्किल झेलकर फिर खड़े हो जाते हैं।`),
    Moderate: L(`${s.lord}, the king of your chart, has average strength: steady effort carries you forward.`, `कुंडली के राजा ${pn(s.lord)} मध्यम बल के हैं: लगातार मेहनत आपको आगे ले जाती है।`),
    Weak: L(`${s.lord}, the king of your chart, is weak, so supporting this planet comes first.`, `कुंडली के राजा ${pn(s.lord)} कमज़ोर हैं, इसलिए सबसे पहले इन्हें सहारा दें।`) }[s.ks.label];
  const goto = (id) => `data-goto="${id === 'health' ? 'health' : 'life'}:area-${id}"`;
  const warn = [];
  if (c.lagna.status !== 'stable') {
    const later = c.lagna.later.min <= c.lagna.earlier.min, e = later ? c.lagna.later : c.lagna.earlier;
    warn.push(L(`Birth ${e.min} minutes ${later ? 'later' : 'earlier'} would make your Lagna ${SIGNS[e.to]}, and most of this page would change.`, `${e.min} मिनट ${later ? 'बाद' : 'पहले'} जन्म होने पर लग्न ${sn(e.to)} हो जाता और इस पन्ने का अधिकतर भाग बदल जाता।`));
  }
  if (c.navamsa.status === 'very') warn.push(L(`The Navamsa (marriage chart) changes with an error of only ${c.navamsa.min} minute${c.navamsa.min > 1 ? 's' : ''}.`, `नवांश (विवाह की कुंडली) केवल ${c.navamsa.min} मिनट की गलती से बदल जाता है।`));
  const lead = [
    L(`Your Lagna is <b>${SIGNS[k.lagna.sign]}</b> and your Moon sign is <b>${SIGNS[k.planets.Moon.sign]}</b>.`, `आपका लग्न <b>${sn(k.lagna.sign)}</b> और राशि <b>${sn(k.planets.Moon.sign)}</b> है।`),
    lagnaTrait(k.lagna.sign), moonTrait(k.planets.Moon.sign), kingText,
    s.goods.length ? L(`Your best side: <b>${s.goods.slice(0, 2).map((x) => esc(x.title)).join('</b> · <b>')}</b>.`, `सबसे अच्छा पक्ष: <b>${s.goods.slice(0, 2).map((x) => esc(x.title)).join('</b> · <b>')}</b>।`) : '',
    s.cares.length ? L(`Needs most care: <b>${esc(s.cares[0].title)}</b>.`, `सबसे ज़्यादा ध्यान: <b>${esc(s.cares[0].title)}</b>।`) : '',
  ].filter(Boolean).join(' ');
  const strong = [
    ...(s.ks.label === 'Strong' ? [`<li><a href="#" data-goto="planets:sec-king"><b>${L(`Strong king ${s.lord}`, `बलवान राजा ${pn(s.lord)}`)}</b></a>: ${L('setbacks do not hold you down for long, and weaker planets get support.', 'झटके आपको ज़्यादा देर रोक नहीं पाते, और कमज़ोर ग्रहों को भी सहारा मिलता है।')}</li>`] : []),
    ...(bigYoga ? [`<li><a href="#" data-goto="yogas"><b>${esc(bigYoga.name)}</b></a>: ${esc(yogaLife(bigYoga.key))}</li>`] : []),
    ...s.goods.map((x) => { const h = areaPoints(x, 1).helps[0]; return `<li><a href="#" ${goto(x.id)}><b>${esc(x.title)}</b></a>: ${esc(areaPlain(x))}${h ? ` <small>${L('Why', 'कारण')}: ${esc(h.why)}${L('.', '।')}</small>` : ''}</li>`; }),
  ].slice(0, 4);
  const [md, ad, pd] = cd;
  const per = (label, x) => (x ? `<tr><th>${label}</th><td><b>${pn(x.lord)}</b> <span class="dates">${L('until', '')} ${fmtDate(x.end)}${L('', ' तक')}</span></td></tr>` : '');
  const stoneRow = (label, xs) => (xs.length ? `<tr><th>${label}</th><td>${xs.join(', ')}</td></tr>` : '');
  const allOptional = s.wear.length && s.wear.every((x) => x.verdict === 'optional');
  let n = 0;
  const h3 = (en, hi) => `<h3>${++n}. ${L(en, hi)}</h3>`;
  return `
    ${warn.length ? `<p class="sum-warn">🕰️ <b>${L('Confirm the birth time.', 'जन्म समय पक्का कर लें।')}</b> ${warn.join(' ')} <a href="#" data-goto="overview:sum-time">${L('Details', 'विवरण')}</a></p>` : ''}
    <p class="lead">${lead}</p>
    <div class="sum">
      <article class="s wide">${h3('Where your planets sit, and the effect', 'मुख्य ग्रह स्थिति और असर')}
        ${s.child ? '' : `<p class="hint">${L('The side that shows more is written first. These are tendencies, not certain events.', 'जो असर ज़्यादा दिखता है, वह पहले लिखा है। ये झुकाव हैं, पक्की घटनाएँ नहीं।')}</p>`}
        ${placeTable(k, a, s.child)}</article>
      ${strong.length ? `<article class="s good">${h3('Your strongest sides', 'सबसे मज़बूत पक्ष')}<ul>${strong.join('')}</ul></article>` : ''}
      ${s.cares.length ? `<article class="s care">${h3('What is challenging, and why', 'क्या चुनौतीपूर्ण है और क्यों')}<table class="why3"><thead><tr><th>${L('Challenge', 'चुनौती')}</th><th>${L('Why', 'कारण')}</th><th>${L('Possible effect', 'संभावित असर')}</th></tr></thead><tbody>${s.cares.map((x) => `<tr><td><a href="#" ${x.dosha ? 'data-goto="doshas"' : goto(x.id)}><b>${esc(x.title)}</b></a></td><td>${esc(x.cause)}</td><td>${esc(x.effect)}</td></tr>`).join('')}</tbody></table></article>` : ''}
      ${md && ad ? `<article class="s">${h3('What is running now', 'वर्तमान दशा का असर')}<table>${per(L('Mahadasha (big period)', 'महादशा (बड़ा समय)'), md)}${per(L('Antardasha (inside it)', 'अंतर्दशा (उसके भीतर)'), ad)}${per(L('Pratyantar (these weeks)', 'प्रत्यंतर (इन दिनों)'), pd)}</table>
        <p>${pillTone[s.periods[0].tone]} <b>${L('Effect now', 'अभी का असर')}:</b> ${esc(s.child ? childPeriod(s.periods[0].tone) : antarPlain(k, a, md.lord, ad.lord))}</p>
        ${s.child ? '' : `<p><b>${L(`Whole period of ${md.lord}`, `${pn(md.lord)} की पूरी महादशा`)}:</b> ${esc(mahaPlain(k, a, md.lord, 2))}</p>`}
        ${s.periods[1] ? `<p>${pillTone[s.periods[1].tone]} <b>${L('Next', 'आगे')}:</b> ${esc(nextLine(k, a, s.periods, s.child))}</p>` : ''}
        <p class="hint">${L('🟢 supportive · 🟡 mixed · 🔴 demanding.', '🟢 सहायक · 🟡 मिला-जुला · 🔴 मेहनत वाला।')} <a href="#" data-goto="dasha">${L('All periods', 'सभी अवधियाँ')}</a></p></article>` : ''}
      <article class="s do">${h3('Simple remedies', 'सरल और असरदार उपाय')}${s.child ? `<p class="hint">${L('The parents can do these for the child.', 'बच्चे के लिए ये माता-पिता करें।')}</p>` : ''}
        <ol>${s.remedies.map((r) => (s.child
          ? `<li><b>${pn(r.p)}</b> <small>(${esc(r.why)})</small>: ${esc(childRemedy(r.p))}</li>`
          : `<li><b>${esc(remedyFor(r.p))}</b> <small>(${esc(r.why)})</small>: ${esc(remedyDo(r.p))}</li>`)).join('')}</ol>
        ${s.child ? '' : `<p>❌ ${L(...AVOID[s.careP])}</p>`}</article>
      <article class="s">${h3('Stones and Ishta Dev', 'रत्न और इष्ट देव')}${s.child ? `<p>${L('No gemstone for a child under 12.', '12 वर्ष से कम उम्र के बच्चे को रत्न न पहनाएँ।')}</p>` : ''}<table>
        ${stoneRow(allOptional ? L('Can wear (optional, already strong)', 'पहन सकते हैं (वैकल्पिक, पहले से बलवान)') : L('Can wear', 'पहन सकते हैं'), s.wear.map((x) => `${gem(x.planet)}${!allOptional && x.verdict === 'optional' ? L(' (optional)', ' (वैकल्पिक)') : ''}`))}
        ${stoneRow(L('Only after advice', 'सलाह के बाद ही'), s.careful.map((x) => gem(x.planet)))}
        ${stoneRow(L('Do not wear', 'न पहनें'), s.avoid.map(gem))}
        <tr><th>${L('Ishta Dev', 'इष्ट देव')}</th><td><b>${esc(ish.deity)}</b><br>${L(`On ${ish.day}, chant "${esc(ish.beej)}".`, `${esc(ish.day)} को मंत्र: "${esc(ish.beej)}"।`)}</td></tr>
      </table>${s.child ? '' : `<p class="hint"><a href="#" data-goto="remedies:sec-gems">${L('How to wear, and why', 'कैसे पहनें, और क्यों')}</a></p>`}</article>
    </div>`;
}
const childRemedy = (p) => { const r = remedyOf(p); return L(`On ${r.day}, pray to ${r.deity.split(' / ')[0]} and give something in charity.`, `${r.day} को ${r.deity.split(' / ')[0]} की पूजा करें और कुछ दान दें।`); };

function overview(k, a, cd, d) {
  const i = k.input;
  const Lg = k.lagna, M = k.planets.Moon, Sn = k.planets.Sun;
  const pc = k.panchang;
  const tithi = isHi() ? `${pc.paksha === 'Shukla' ? 'शुक्ल' : 'कृष्ण'} ${pc.tithiIndex % 15 === 14 ? (pc.paksha === 'Shukla' ? 'पूर्णिमा' : 'अमावस्या') : TITHI_HI[pc.tithiIndex % 15]}` : pc.tithi;
  const vara = isHi() ? VARA_HI[VARA_LORD.indexOf(pc.varaLord)] : pc.vara;
  const nak = k.janmaNakshatra;
  return `<section id="sec-overview" class="card">
    <h2><span class="ic">🪔</span>${esc(i.name)} · ${L('Summary', 'सार')}</h2>
    <p class="sum-line">${L('Lagna', 'लग्न')} <b>${sn(Lg.sign)}</b> · ${L('Moon sign', 'राशि')} <b>${sn(M.sign)}</b> · ${L('Nakshatra', 'नक्षत्र')} <b>${nk(nak.name)}</b> · ${L('Navamsa Lagna', 'नवांश लग्न')} <b>${sn(Lg.vargas.D9)}</b></p>
    ${a.ageYears < 12 ? `<div class="explain child-note"><b>👶 ${L('This is a child\'s chart (under 12)', 'यह बच्चे की कुंडली है (12 वर्ष से कम)')}</b><p>${L('Read it as the child\'s nature and potential, not as a prediction. Career, marriage and money are better judged after about 12. Until then tradition gives more weight to the parents\' care and charts.', 'इसे बच्चे के स्वभाव और संभावना के रूप में पढ़ें, भविष्यवाणी के रूप में नहीं। करियर, विवाह और धन की बातें लगभग 12 वर्ष की उम्र के बाद देखना बेहतर है। तब तक परंपरा माता-पिता की देखभाल और कुंडली को ज़्यादा महत्व देती है।')}</p></div>` : ''}
    ${k.input.warTime ? `<p class="warn">${esc(k.input.warTime)}</p>` : ''}
    ${summaryCards(k, a, d, cd)}
    <details class="more"><summary>${L('Your birth chart', 'आपकी जन्म कुंडली')}</summary><figure class="ov-chart">${chartSvg(k, 'D1', L('Rashi D1', 'लग्न D1'))}</figure></details>
    <details class="more"><summary>${L('All life areas with scores (out of 100: 66+ excellent, 56+ good, 46+ average)', 'सभी जीवन-क्षेत्र अंकों के साथ (100 में से: 66+ उत्तम, 56+ अच्छा, 46+ औसत)')}</summary>
    <div class="tiles">${d.areas.map((ar) => `<a href="#" class="tile" data-goto="${ar.id === 'health' ? 'health' : 'life'}:area-${ar.id}">${ar.score == null ? '' : gauge(ar.score)}<span>${ar.icon} ${esc(ar.title)}<small>${esc(tv(ar.verdict))}</small></span></a>`).join('')}</div>
    </details>
    <details class="more" id="sum-time"><summary>${L('Birth-time check', 'जन्म समय की जाँच')}</summary>${confidenceCard()}</details>
    <details class="more"><summary>${L('Birth details and panchang', 'जन्म विवरण और पंचांग')}</summary>
    <div class="facts">
      <div><b>${L('Born', 'जन्म')}</b>${esc(i.localTime)} (${formatOffset(i.offsetMinutes)})${i.tz ? ` · ${esc(i.tz)}` : ''}</div>
      <div><b>${L('Place', 'स्थान')}</b>${esc(i.place)} (${i.lat.toFixed(3)}, ${i.lon.toFixed(3)})</div>
      <div><b>${L('Lagna (Ascendant)', 'लग्न')}</b>${L(`${SIGNS[Lg.sign]} / ${RASHI[Lg.sign]}`, sn(Lg.sign))} ${dms(Lg.deg)} · ${nk(Lg.nakshatra.name)} ${Lg.nakshatra.pada}</div>
      <div><b>${L('Rashi (Moon sign)', 'राशि (चंद्र राशि)')}</b>${L(`${SIGNS[M.sign]} / ${RASHI[M.sign]}`, sn(M.sign))}</div>
      <div><b>${L('Janma Nakshatra', 'जन्म नक्षत्र')}</b>${nk(nak.name)} ${L('pada', 'चरण')} ${nak.pada} (${L('lord', 'स्वामी')} ${pn(nak.lord)}, ${L('deity', 'देवता')} ${L(nak.deity, NAK_DEITY_HI[nak.index])})</div>
      <div><b>${L('Gana / Nadi', 'गण / नाड़ी')}</b>${L(nak.gana, GANA_HI[nak.gana])} / ${L(nak.nadi, NADI_HI[nak.nadi])}</div>
      <div><b>${L('Sun sign (sidereal)', 'सूर्य राशि (निरयन)')}</b>${sn(Sn.sign)}</div>
      <div><b>${L('Tithi', 'तिथि')}</b>${tithi}</div>
      <div><b>${L('Vara (Vedic weekday)', 'वार')}</b>${vara}</div>
      <div><b>${L('Yoga / Karana', 'योग / करण')}</b>${L(pc.yoga, YOGA_HI[pc.yoga])} / ${L(pc.karana, KARANA_HI[pc.karana])}</div>
      <div><b>${L('Ayanamsa (Lahiri)', 'अयनांश (लाहिड़ी)')}</b>${dms(k.ayanamsa)}</div>
    </div></details>
  </section>`;
}

function charts(k) {
  return `<section id="sec-charts" class="card">
    <h2><span class="ic">🔯</span>${L('Birth charts', 'जन्म कुंडली')}</h2>
    ${learn('charts')}
    <div class="charts">
      <figure>${chartSvg(k, 'D1', L('Rashi D1', 'लग्न D1'))}<figcaption><b>${L('Lagna chart (D1)', 'लग्न कुंडली (D1)')}:</b> ${chartShort('D1')} ${learn('chart-D1', L('How to read it', 'कैसे पढ़ें'))}${chartReading(k, 'D1')}</figcaption></figure>
      <figure>${chartSvg(k, 'D9', L('Navamsa D9', 'नवांश D9'))}<figcaption><b>${L('Navamsa (D9)', 'नवांश (D9)')}:</b> ${chartShort('D9')} ${learn('chart-D9', L('How to read it', 'कैसे पढ़ें'))}${chartReading(k, 'D9')}</figcaption></figure>
      <figure>${chartSvg(moonChart(k), 'D1', L('Chandra', 'चंद्र'))}<figcaption><b>${L('Moon chart', 'चंद्र कुंडली')}:</b> ${chartShort('Moon')} ${learn('chart-Moon', L('How to read it', 'कैसे पढ़ें'))}${chartReading(k, 'D1', { fromMoon: true })}</figcaption></figure>
    </div>
    ${houseKey()}
    <p class="hint">${learn('style', L('How to read the chart boxes and planet short names', 'कुंडली के खाने और ग्रहों के छोटे नाम कैसे पढ़ें'))}</p>
  </section>`;
}


// Personal reading of any chart: Lagna and its lord, the key house, strong and weak planets.
function chartReading(k, varga, { fromMoon = false } = {}) {
  const sig = (p) => fromMoon ? k.planets[p].sign : k.planets[p].vargas[varga];
  const lg = fromMoon ? k.planets.Moon.sign : k.lagna.vargas[varga];
  const hOf = (sign) => ((sign - lg + 12) % 12) + 1;
  const SEVEN = P_ORDER.slice(0, 7);
  const out = [];
  const lord = SIGN_LORD[lg];
  const ld = dignity(lord, sig(lord), 15);
  out.push(fromMoon
    ? L(`Your Moon is in ${SIGNS[lg]}, so ${SIGNS[lg]} is the 1st house here. Its lord ${lord} sits in the ${ord(hOf(sig(lord)))} house from the Moon (${ld.toLowerCase()}).`, `आपका चंद्रमा ${sn(lg)} में है, इसलिए यहाँ ${sn(lg)} पहला भाव है। इसके स्वामी ${pn(lord)} चंद्रमा से ${house(hOf(sig(lord)))} में हैं (${tv(ld)})।`)
    : L(`The 1st house of this chart is ${SIGNS[lg]}. Its lord ${lord} sits in the ${ord(hOf(sig(lord)))} house, in ${SIGNS[sig(lord)]} (${ld.toLowerCase()}).`, `इस कुंडली का पहला भाव ${sn(lg)} है। इसके स्वामी ${pn(lord)} ${house(hOf(sig(lord)))} में ${sn(sig(lord))} राशि में हैं (${tv(ld)})।`));
  const kh = fromMoon ? 0 : (varga === 'D1' ? 0 : vargaHouse(varga));
  if (kh > 1) {
    const ks = (lg + kh - 1) % 12, kl = SIGN_LORD[ks];
    const occ = P_ORDER.filter((p) => sig(p) === ks);
    const kd = dignity(kl, sig(kl), 15);
    out.push(L(`Key house for this chart: the ${ord(kh)} (${houseShort(kh)}) is ${SIGNS[ks]}; ${occ.length ? `${list(occ)} ${occ.length > 1 ? 'sit' : 'sits'} in it; ` : 'no planet sits in it; '}its lord ${kl} is in the ${ord(hOf(sig(kl)))} house (${kd.toLowerCase()}).`,
      `इस कुंडली का मुख्य भाव: ${ord(kh)} भाव (${houseShort(kh)}) ${sn(ks)} है; ${occ.length ? `इसमें ${list(occ.map(pn))} बैठे हैं; ` : 'इसमें कोई ग्रह नहीं है; '}इसके स्वामी ${pn(kl)} ${house(hOf(sig(kl)))} में हैं (${tv(kd)})।`));
  }
  const strong = SEVEN.filter((p) => ['Exalted', 'Own sign'].includes(dignity(p, sig(p), 15)));
  const weak = SEVEN.filter((p) => dignity(p, sig(p), 15) === 'Debilitated');
  if (strong.length) out.push(L(`Strong here (exalted or in own sign): ${list(strong)}. These planets give good results for what this chart covers.`, `यहाँ बलवान (उच्च या स्वराशि): ${list(strong.map(pn))}। ये ग्रह इस कुंडली के विषय में अच्छे फल देते हैं।`));
  if (weak.length) out.push(L(`Weak here (debilitated): ${list(weak)}. Their results in this area need support (see remedies).`, `यहाँ कमज़ोर (नीच): ${list(weak.map(pn))}। इस क्षेत्र में इनके फल के लिए सहारा चाहिए (उपाय देखें)।`));
  if (varga === 'D9' && !fromMoon) {
    const vg = P_ORDER.filter((p) => k.planets[p].vargas.D9 === k.planets[p].sign);
    if (vg.length) out.push(L(`Vargottama (same sign in D1 and D9, very reliable): ${list(vg)}.`, `वर्गोत्तम (D1 और D9 में एक ही राशि, बहुत भरोसेमंद): ${list(vg.map(pn))}।`));
  }
  if (!strong.length && !weak.length) out.push(L('No planet is exalted, in its own sign or debilitated in this chart, so results are moderate and depend on the main chart.', 'इस कुंडली में कोई ग्रह उच्च, स्वराशि या नीच नहीं है, इसलिए फल मध्यम हैं और मुख्य कुंडली पर निर्भर हैं।'));
  return `<div class="chart-reading"><b>${L('In your chart', 'आपकी कुंडली में')}</b><ul>${out.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
}

// Chandra lagna: same planets, Moon's sign used as ascendant.
function moonChart(k) {
  const m = k.planets.Moon;
  return { ...k, lagna: { ...k.lagna, vargas: { ...k.lagna.vargas, D1: m.sign } } };
}

function planetsTable(k, a) {
  const rows = P_ORDER.map((p) => {
    const P = k.planets[p], s = a.strength[p];
    return `<tr><td><b>${pn(p)}</b> ${isHi() ? '' : `<small>${PLANET_HINDI[p]}</small>`}</td><td>${sn(P.sign)}</td><td>${dms(P.deg)}${P.retro && p !== 'Rahu' && p !== 'Ketu' ? ' ℞' : ''}</td>
      <td>${P.house}</td><td>${nk(P.nakshatra.name)} ${P.nakshatra.pada} <small>(${pn(P.nakshatra.lord)})</small></td><td>${sn(P.vargas.D9)}</td>
      <td>${esc(tv(s.dignity))}${s.combust ? L(', combust', ', अस्त') : ''}</td><td>${natureTag(a.fn[p].nature)}</td><td class="score">${bar(s.score)}</td></tr>`;
  }).join('');
  return `<section id="sec-planets" class="card"><h2><span class="ic">🪐</span>${L('Planetary positions', 'ग्रह स्थिति')}</h2>
    ${learn('planets')}
    <div class="scroll"><table><thead><tr><th>${L('Graha', 'ग्रह')}</th><th>${L('Sign', 'राशि')}</th><th>${L('Degree', 'अंश')}</th><th>${L('House', 'भाव')}</th><th>${L('Nakshatra', 'नक्षत्र')}</th><th>${L('Navamsa', 'नवांश')}</th><th>${L('Dignity', 'स्थिति')}</th><th>${L('For this Lagna', 'इस लग्न के लिए')}</th><th>${L('Strength', 'बल')}</th></tr></thead><tbody>
    <tr><td><b>${L('Lagna', 'लग्न')}</b></td><td>${sn(k.lagna.sign)}</td><td>${dms(k.lagna.deg)}</td><td>1</td><td>${nk(k.lagna.nakshatra.name)} ${k.lagna.nakshatra.pada}</td><td>${sn(k.lagna.vargas.D9)}</td><td></td><td></td><td></td></tr>
    ${rows}</tbody></table></div>
    <p class="hint">${L('Strength is a 0–100 score: 65 or more = strong, 45 to 64 = moderate, under 45 = weak. It starts from the full classical Shadbala (below) and adds what Shadbala leaves out: combustion, navamsa dignity, vargottama, Moon\'s brightness, conjunctions with malefics and Jupiter\'s protection. Every factor is listed for each planet in the next section.', 'बल 0–100 का अंक है: 65 या अधिक = बलवान, 45 से 64 = मध्यम, 45 से कम = निर्बल। यह पूर्ण शास्त्रीय षड्बल (नीचे) से शुरू होता है और वह जोड़ता है जो षड्बल में नहीं: अस्त, नवांश स्थिति, वर्गोत्तम, चंद्र का प्रकाश, पाप ग्रहों की युति और गुरु की रक्षा। हर ग्रह के सभी कारण अगले भाग में दिए हैं।')}</p>
  </section>`;
}

function effects(k, a) {
  const st = getStatus(), child = a.ageYears < 12;
  return `<section id="sec-effects" class="card"><h2><span class="ic">🌗</span>${L('What each planet is doing for you', 'हर ग्रह आपके लिए क्या कर रहा है')}</h2>
    ${learn('effects')}
    ${a.houseEffects.map((e) => `<article class="effect ${e.leaning}">
      <h3>${L(`${e.planet} in the ${ord(e.house)} house`, `${house(e.house)} में ${pn(e.planet)}`)} <small>(${sn(e.sign)} · ${houseWords()[e.house - 1]})</small></h3>
      <p><b>${esc(planetPlain(e))}</b></p>
      ${effectLines(e, st).map((x) => `<p>${x.good ? '👍' : '⚠️'} ${esc(x.text)}</p>`).join('')}
      ${e.leaning === 'good' || child ? '' : `<p>🙏 ${esc(remedyDo(e.planet))}</p>`}
      ${techBox(`<p class="tags"><span class="tagk">${L('Strength', 'बल')}:</span> ${badge(e.strength.label)} <span class="tagk">${L('For your Lagna', 'आपके लग्न के लिए')}:</span> ${natureTag(e.nature)}</p>
      <p>${esc(e.owns)}. ${L('Signifies', 'कारक')}: ${karaka(e.planet)}. ${e.strength.notes.length ? L('Factors: ', 'कारण: ') + esc(e.strength.notes.join('; ')) + '.' : ''}</p>
      <p>${esc(e.verdict)}</p>`)}
    </article>`).join('')}
  </section>`;
}
// Calculations behind a plain statement, folded away for those who want them.
const techBox = (html, label) => `<details class="tech"><summary>${label || L('Why? (astrology details)', 'क्यों? (ज्योतिष की गणना)')}</summary>${html}</details>`;

function housesSec(k, a) {
  return `<section id="sec-houses" class="card"><h2><span class="ic">🏛️</span>${L('House-by-house analysis (Bhavas)', 'भाव-दर-भाव विश्लेषण')}</h2>
    ${learn('houses')}
    <div class="scroll"><table><thead><tr><th>${L('House', 'भाव')}</th><th>${L('Sign', 'राशि')}</th><th>${L('Lord → placed in', 'स्वामी → स्थित')}</th><th>${L('Occupants', 'बैठे ग्रह')}</th><th>${L('Aspected by', 'दृष्टि')}</th><th>${L('Verdict', 'निष्कर्ष')}</th></tr></thead><tbody>
    ${a.houses.map((h) => `<tr><td><b>${h.num}</b> ${isHi() ? '' : HOUSE_NAMES[h.num - 1]}<br><small>${esc(h.topics)}</small></td><td>${sn(h.sign)}</td>
      <td>${pn(h.lord)} → ${house(h.lordHouse)} <small>(${lcLabel(h.lordStrength)})</small></td><td>${list(h.occupants.map(pn)) || '—'}</td><td>${list(h.aspects.map(pn)) || '—'}</td>
      <td>${badge(h.verdict)}</td></tr>`).join('')}
    </tbody></table></div></section>`;
}
const lcLabel = (s) => L(s.toLowerCase(), tv(s));

function doshaSec(k, a, d) {
  const child = a.ageYears < 12;
  const yes = a.doshas.filter((x) => x.present), no = a.doshas.filter((x) => !x.present);
  const mild = (x) => /Low|Mild|cancel/i.test(x.severity || '');
  return `<section id="sec-doshas" class="card"><h2><span class="ic">⚠️</span>${L('Doshas &amp; curses', 'दोष और शाप')}</h2>
    <p>${yes.length ? L(`${yes.length} found. A dosha is a tendency, not a sentence: it only shows where to take care.`, `${yes.length} मिले। दोष केवल एक प्रवृत्ति है, सज़ा नहीं: यह बताता है कि कहाँ ध्यान रखना है।`) : L('No dosha found in your chart.', 'आपकी कुंडली में कोई दोष नहीं मिला।')} ${learn('doshas', L('What is a dosha?', 'दोष क्या है?'))}</p>
    ${yes.map((x) => `<article class="dosha yes">
      <h3>${esc(x.name)} ${badge(x.severity || 'Present')}</h3>
      <p><b>${L('Effect on life', 'जीवन पर असर')}:</b> ${esc(doshaLife(x.key, { child, hit: eclipsedBy(k) }))}${mild(x) ? ` ${L('In your chart the effect is mild.', 'आपकी कुंडली में इसका असर हल्का है।')}` : ''}</p>
      ${x.remedies && x.remedies.length ? `<p>🙏 <b>${L('What to do', 'क्या करें')}:</b> ${esc(x.remedies[0])}</p>` : ''}
      <p class="cause"><b>${L('Why', 'कारण')}:</b> ${esc(doshaCause(x))}${L('.', '।')}</p>
      ${techBox(`<p>${esc(x.detail)}</p>${doshaText(x.key) ? `<p>${doshaText(x.key)}</p>` : ''}${x.remedies && x.remedies.length > 1 ? `<h4>${L('More remedies', 'और उपाय')}</h4><ul>${x.remedies.slice(1).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}`, L('Full details and more remedies', 'पूरा विवरण और बाकी उपाय'))}
      ${x.timeline && x.timeline.length ? `<details><summary>${L('Sade Sati periods', 'साढ़े साती की अवधियाँ')}</summary><ul>${x.timeline.map((tt) => `<li>${esc(phaseName(tt.phase))}: ${fmtDate(tt.start)} – ${tt.end ? fmtDate(tt.end) : '…'}</li>`).join('')}</ul></details>` : ''}
    </article>`).join('')}
    ${no.length ? `<p class="clear">✅ <b>${L('Not in your chart', 'आपकी कुंडली में नहीं हैं')}:</b> ${list(no.map((x) => esc(x.name)))}${L('.', '।')}</p>${techBox(`<ul>${no.map((x) => `<li><b>${esc(x.name)}</b>: ${esc(x.detail)}</li>`).join('')}</ul>`)}` : ''}
    <h3 class="sub">${L('Shaap (curses) indicated in the chart', 'कुंडली में शाप के संकेत')}</h3>
    ${learn('shaap', L('What is a shaap?', 'शाप क्या है?'))}
    ${d.shaap.length ? d.shaap.map((c) => `<article class="dosha yes"><h3>${esc(c.name)} ${badge(c.strength)}</h3><p>${esc(c.why)}</p><details><summary>${L('Remedies', 'उपाय')}</summary><p>${esc(c.remedy)}</p></details></article>`).join('') : `<p>${L('No classical shaap combination is formed.', 'कोई शास्त्रीय शाप योग नहीं बनता।')}</p>`}
  </section>`;
}

function kingSec(k, a, d) {
  const p = d.king.king, h = k.planets[p].house;
  const plain = {
    Strong: L(`Your chart's king is ${p}, and it is <b>strong</b>. You recover from setbacks, your health bounces back, and in the long run things go your way.`, `आपकी कुंडली के राजा ${pn(p)} हैं और <b>बलवान</b> हैं। आप झटकों से उबर जाते हैं, सेहत जल्दी सुधरती है और लंबे समय में बात आपकी बनती है।`),
    Moderate: L(`Your chart's king is ${p}, with <b>average strength</b>. You can handle ordinary trouble; regular effort and simple remedies make you stronger.`, `आपकी कुंडली के राजा ${pn(p)} हैं और उनका बल <b>मध्यम</b> है। सामान्य परेशानी आप संभाल लेते हैं; नियमित मेहनत और सरल उपाय आपको और मज़बूत बनाते हैं।`),
    Weak: L(`Your chart's king is ${p}, and it is <b>weak</b>. Energy or confidence can run low, so strengthen this planet before anything else.`, `आपकी कुंडली के राजा ${pn(p)} हैं और <b>कमज़ोर</b> हैं। ताकत या आत्मविश्वास कम पड़ सकता है, इसलिए सबसे पहले इसी ग्रह को मज़बूत करें।`),
  }[a.strength[p].label];
  return `<section id="sec-king" class="card accent-gold"><h2><span class="ic">👑</span>${L('The King of your chart', 'आपकी कुंडली का राजा')}: ${pn(p)}</h2>
    ${learn('king')}
    <p>${plain}</p>
    <p>${L(`It sits in the ${ord(h)} house, so your energy goes mostly into: ${houseShort(h)}.`, `ये ${house(h)} में हैं, इसलिए आपकी ऊर्जा ज़्यादातर इन बातों में लगती है: ${houseShort(h)}।`)}</p>
    ${a.ageYears < 12 || a.strength[p].label === 'Strong' ? '' : `<p>🙏 ${esc(remedyDo(p))}</p>`}
    ${techBox(d.king.lines.map((l) => `<p>${l}</p>`).join(''))}
  </section>`;
}

function gauge(score) {
  const c = score >= 66 ? 'var(--good)' : score >= 50 ? 'var(--mid)' : 'var(--bad)';
  return `<span class="gauge" style="--p:${score};--c:${c}"><span>${score}</span></span>`;
}

function areaCard(ar) {
  const k = current.k;
  // Why a planet is linked to this life area, in plain words.
  const role = (p) => {
    const r = [];
    const own = (ar.houses || []).filter((h) => SIGN_LORD[(k.lagna.sign + h - 1) % 12] === p);
    const sits = (ar.houses || []).filter((h) => k.planets[p].house === h);
    if (own.length) r.push(L(`owns your ${own.map(ord).join(' and ')} house (${own.map(houseShort).join('; ')})`, `आपके ${list(own.map(ord))} भाव (${own.map(houseShort).join('; ')}) के स्वामी`));
    if (sits.length) r.push(L(`sits in your ${ord(sits[0])} house`, `आपके ${house(sits[0])} में बैठे`));
    if (!r.length && (ar.karakas || []).includes(p)) r.push(L('natural significator of this area', 'इस क्षेत्र के स्वाभाविक कारक'));
    return r.length ? `${pn(p)}: ${r.join('; ')}` : '';
  };
  const period = (tt) => {
    const why = [...new Set([role(tt.maha), role(tt.antar)])].filter(Boolean).join(' · ');
    return `<li>${L(`${tt.maha} Mahadasha / ${tt.antar} Antardasha`, `${pn(tt.maha)} महादशा / ${pn(tt.antar)} अंतर्दशा`)}: ${fmtDate(tt.start)} – ${fmtDate(tt.end)}${tt.score >= 2 ? ` <b class="hot">${L('strong', 'प्रबल')}</b>` : ''}${why ? `<span class="why">${esc(why)}</span>` : ''}</li>`;
  };
  const sig = areaSignals(ar);
  const sigText = {
    clearGood: L(`<b>Clear signals:</b> ${sig.p} supporting and ${sig.m} challenging factors, so most of the chart points the same, favourable way.`, `<b>साफ़ संकेत:</b> ${sig.p} सहायक और ${sig.m} चुनौतीपूर्ण कारक, यानी कुंडली का अधिकतर भाग एक ही, अनुकूल दिशा दिखाता है।`),
    clearHard: L(`<b>Clear signals:</b> ${sig.m} challenging and ${sig.p} supporting factors, so this area clearly needs effort and remedies.`, `<b>साफ़ संकेत:</b> ${sig.m} चुनौतीपूर्ण और ${sig.p} सहायक कारक, यानी इस क्षेत्र में साफ़ तौर पर प्रयास और उपाय चाहिए।`),
    mixed: L(`<b>Mixed signals:</b> ${sig.p} supporting and ${sig.m} challenging factors are close to balanced, so results depend more on your effort and on timing (the dasha periods below).`, `<b>मिले-जुले संकेत:</b> ${sig.p} सहायक और ${sig.m} चुनौतीपूर्ण कारक लगभग बराबर हैं, इसलिए फल आपके प्रयास और समय (नीचे की दशाओं) पर अधिक निर्भर हैं।`),
  }[sig.kind];
  const { helps, cares } = areaPoints(ar);
  const child = current.a.ageYears < 12;
  const li = (x) => `<li>${esc(x.text)} <small>${L('Why', 'कारण')}: ${esc(x.why)}${L('.', '।')}</small></li>`;
  // One remedy: for the weakest planet that carries this area.
  const own = [...new Set([...(ar.houses || []).map((h) => SIGN_LORD[(k.lagna.sign + h - 1) % 12]), ...(ar.karakas || [])])];
  const low = own.sort((x, y) => current.a.strength[x].score - current.a.strength[y].score)[0];
  const act = ar.legacy && ar.legacy.length ? ar.remedies.slice(-2) : ar.ishta ? [ar.remedies[0]] : [child ? childRemedy(low) : remedyDo(low)];
  const next = ar.timing.slice(0, 2);
  // The marks are the same as in the dasha section, so both say the same about a period.
  const tech = [
    `<p>${esc(ar.summary)}</p>`,
    ar.plus.length + ar.minus.length ? `<p class="signals ${sig.kind}">${sigText}</p>` : '',
    ar.plus.length ? `<h4 class="good">${L('All supporting factors', 'सभी सहायक कारक')}</h4><ul class="factors">${ar.plus.map(factor).join('')}</ul>` : '',
    ar.minus.length ? `<h4 class="bad">${L('All challenging factors', 'सभी चुनौतीपूर्ण कारक')}</h4><ul class="factors">${ar.minus.map(factor).join('')}</ul>` : '',
    ar.delays.length ? `<h4>${ar.id === 'marriage' || ar.id === 'children' ? L('What can cause delay', 'देरी के कारण') : L('Watch-outs', 'सावधानियाँ')}</h4><ul>${ar.delays.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '',
    ar.timing.length ? `<h4>${ar.id === 'health' ? L('Periods needing health care', 'स्वास्थ्य पर ध्यान देने का समय') : L('All periods when this area is active', 'इस क्षेत्र के सक्रिय होने के सभी समय')}</h4><ul class="factors">${ar.timing.map(period).join('')}</ul>` : '',
    ar.ishta ? `<p>${L(`How the Ishta Dev is found: the deity of the planet that owns the 5th house, the house of devotion and past-life merit. For you that is ${ar.ishta.planet}. Some traditions use the Navamsa of the Atmakaraka instead, which can give another deity.`, `इष्ट देव कैसे निकाले: भक्ति और पूर्व पुण्य के पाँचवें भाव के स्वामी ग्रह के देवता। आपके लिए वह ${pn(ar.ishta.planet)} हैं। कुछ परंपराएँ इसके बजाय आत्मकारक का नवांश देखती हैं, जिससे दूसरे देवता आ सकते हैं।`)}</p>` : '',
    ar.transits && ar.transits.length ? `<h4>${L('Jupiter and Saturn both support marriage in these months', 'इन महीनों में गुरु और शनि दोनों विवाह को सहारा देते हैं')}</h4><ul>${ar.transits.map((w) => `<li>${fmtDate(w.start)} – ${fmtDate(w.end)}</li>`).join('')}</ul><p class="hint">${L('Classical rule: marriage usually happens when a supporting dasha runs and Jupiter and Saturn both influence the 7th house or its lord.', 'शास्त्रीय नियम: विवाह प्रायः तब होता है जब सहायक दशा चल रही हो और गुरु व शनि दोनों सातवें भाव या उसके स्वामी को प्रभावित करें।')}</p>` : '',
    `<h4>${L('All remedies for this area', 'इस क्षेत्र के सभी उपाय')}</h4><ul>${ar.remedies.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`,
  ].join('');
  return `<article class="area" id="area-${ar.id}">
      <header>${ar.score == null ? '' : gauge(ar.score)}<div><h3>${ar.icon} ${esc(ar.title)}</h3><span class="verdict">${esc(tv(ar.verdict))}</span>${ar.badge ? ` <span class="badge medium">${esc(ar.badge)}</span>` : ''}</div></header>
      <p class="plain">${esc(areaPlain(ar))}</p>
      ${ar.id === 'parents' ? parentBar() : ''}
      ${ar.spouse ? `<p>${esc(ar.spouse)}</p>` : ''}
      ${ar.fields ? `<p><b>${L('Work that suits you', 'आपके लिए ठीक काम')}:</b> ${esc(ar.fields.join('; '))}${L('.', '।')}</p>` : ''}
      ${helps.length ? `<h4 class="good">👍 ${L('What helps you', 'क्या आपके पक्ष में है')}</h4><ul class="pts">${helps.map(li).join('')}</ul>` : ''}
      ${cares.length ? `<h4 class="bad">⚠️ ${L('What needs care', 'किस बात का ध्यान रखें')}</h4><ul class="pts">${cares.map(li).join('')}</ul>` : ''}
      ${ar.bodyMap ? techBox(`<p>${esc(ar.bodyLead)}</p><div class="scroll"><table class="bodymap"><thead><tr><th>${L('Planet', 'ग्रह')}</th><th>${L('Governs', 'शरीर के अंग')}</th><th>${L('In your chart', 'आपकी कुंडली में')}</th></tr></thead><tbody>${ar.bodyMap.map((b) => `<tr class="${b.key ? 'key' : ''}"><td><b>${pn(b.planet)}</b>${b.key ? ' ★' : ''}</td><td>${esc(b.parts)}</td><td>${badge(b.label)} ${b.score}/100 · ${L(`in the ${ord(b.house)} house (sign's body area: ${esc(b.area)})`, `${house(b.house)} में (राशि का अंग: ${esc(b.area)})`)}${b.label === 'Weak' ? `<span class="why">${L('Give extra care to these body parts.', 'इन अंगों का विशेष ध्यान रखें।')}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`, L('Which planet governs which body part', 'कौन-सा ग्रह शरीर के किस अंग का स्वामी है')) : ''}
      ${next.length ? `<p>📅 <b>${ar.id === 'health' ? L('Take more care of health in', 'सेहत का ज़्यादा ध्यान रखें') : L('When this comes into focus', 'यह विषय कब आगे आएगा')}:</b> ${next.map((tt) => `<span class="nowrap">${pillTone[antarMeaning(k, current.a, tt.maha, tt.antar).tone]} ${fmtDate(tt.start)} – ${fmtDate(tt.end)}</span> <small>(${pn(tt.maha)}–${pn(tt.antar)})</small>`).join(L('; ', '; '))}${L('.', '।')}</p>` : ''}
      ${ar.note ? `<p class="hint">${esc(ar.note)}</p>` : ''}
      ${ar.ishta ? `<p>🛕 <b>${L('Your Ishta Dev', 'आपके इष्ट देव')}:</b> ${esc(ar.ishta.deity)}${L('.', '।')}</p>` : ''}
      <p>🙏 <b>${L('What to do', 'क्या करें')}:</b> ${act.map(esc).join(' ')}</p>
      ${ar.second ? techBox(`<p>${esc(ar.second.text)}</p><ul class="factors">${[...ar.second.plus.map((x) => ['✅', x]), ...ar.second.minus.map((x) => ['⚠️', x])].map(([ic, x]) => `<li>${ic} ${esc(x.t)}<span class="why">${esc(x.why)}</span></li>`).join('')}</ul>`, esc(ar.second.title)) : ''}
      ${techBox(tech)}
    </article>`;
}

// Lets the person say that a parent has passed away; saved only on this device, never sent anywhere.
function parentBar() {
  const st = getStatus(), one = (key, label) => {
    const on = !!(st[key] && st[key].has);
    return `<div data-parent="${key}"><span>${label}</span> <button type="button" data-parent-set="false" aria-pressed="${!on}">${L('Living', 'जीवित हैं')}</button><button type="button" data-parent-set="true" aria-pressed="${on}">${L('Passed away', 'स्वर्गवासी')}</button></div>`;
  };
  return `<div class="ask-status parents">${one('fatherPassed', L('Father', 'पिता'))}${one('motherPassed', L('Mother', 'माता'))}<small>${L('Optional. Kept only on this device.', 'वैकल्पिक। केवल इसी डिवाइस पर रहता है।')}</small></div>`;
}

function lifeSec(d) {
  // For a child, only studies, parents and spirituality are open; the rest is for later.
  const later = current.a.ageYears < 12 ? ['wealth', 'career', 'marriage', 'children', 'property', 'foreign'] : [];
  return `<section id="sec-life" class="card"><h2><span class="ic">🧭</span>${L('Life areas in depth', 'जीवन-क्षेत्र विस्तार से')}</h2>
    ${learn('life', L('How to read this section', 'यह भाग कैसे पढ़ें'))}
    <div class="areas">${d.areas.filter((ar) => ar.id !== 'health' && !later.includes(ar.id)).map(areaCard).join('')}</div>
    ${later.length ? `<details class="more"><summary>${L('For later in life (career, money, marriage and more)', 'बड़े होने पर देखें (करियर, धन, विवाह आदि)')}</summary><div class="areas">${d.areas.filter((ar) => later.includes(ar.id)).map(areaCard).join('')}</div></details>` : ''}
  </section>`;
}

function healthSec(d) {
  const ar = d.areas.find((x) => x.id === 'health');
  const lv = (x) => ({ Higher: L('Worth more care', 'ज़्यादा ध्यान दें'), Moderate: L('Worth some care', 'थोड़ा ध्यान दें'), Mild: L('Little concern', 'ख़ास चिंता नहीं') }[x]);
  return `<section id="sec-health" class="card"><h2><span class="ic">🌿</span>${L('Health', 'स्वास्थ्य')}</h2>
    ${learn('health', L('How health is read', 'स्वास्थ्य कैसे देखा जाता है'))}
    <h3 class="sub">${L('What to watch in your body', 'शरीर में किन बातों का ध्यान रखें')}</h3>
    ${ar.tendencies.length ? `<div class="tendencies">${ar.tendencies.map((t) => `<article class="tend ${t.level.toLowerCase()}">
      <div><h4>${esc(t.issues)}</h4><p><b>${lv(t.level)}:</b> ${t.level === 'Higher' ? L('regular prevention and check-ups.', 'नियमित बचाव और जाँच रखें।') : L('simple prevention is enough.', 'सामान्य बचाव काफ़ी है।')}</p>${techBox(`<p>${pn(t.planet)}: ${esc(t.why.join('; '))}${L('.', '।')}</p>`)}</div></article>`).join('')}</div>`
      : `<p>${L('No particular weak spot stands out. Keep a regular routine and routine check-ups.', 'कोई ख़ास कमज़ोरी नहीं दिखती। नियमित दिनचर्या और समय-समय पर जाँच रखें।')}</p>`}
    <p class="hint">${L('These are astrological tendencies, not a diagnosis. Use them as a reminder for prevention and check-ups, and always follow a doctor.', 'ये ज्योतिषीय प्रवृत्तियाँ हैं, निदान नहीं। इन्हें बचाव और जाँच की याद के रूप में लें, और हमेशा डॉक्टर की सलाह मानें।')}</p>
    ${areaCard(ar)}
  </section>`;
}

function relationSec(d) {
  return `<section id="sec-relations" class="card"><h2><span class="ic">🔗</span>${L('Conjunctions &amp; aspects', 'युति और दृष्टि')}</h2>
    ${learn('relations')}
    ${d.rel.conj.length ? d.rel.conj.map((c) => `<article class="effect mixed"><h3>${L(`${c.pair.join(' + ')} in the ${ord(c.house)} house`, `${house(c.house)} में ${c.pair.map(pn).join(' + ')}`)} <small>(${c.orb.toFixed(1)}° ${L('apart', 'दूरी')})</small></h3><p>${esc(c.text)}</p></article>`).join('') : `<p>${L('No two planets share a house.', 'कोई दो ग्रह एक भाव में नहीं हैं।')}</p>`}
    <h3 class="sub">${L('Important aspects', 'महत्वपूर्ण दृष्टियाँ')}</h3>
    <ul class="aspects">${d.rel.aspects.map((x) => `<li><b>${pn(x.from)} → ${pn(x.to)}:</b> ${esc(x.text)}</li>`).join('')}</ul>
  </section>`;
}

function yogaSec(a) {
  const ys = groupYogas(a.yogas, a.strength);
  return `<section id="sec-yogas" class="card"><h2><span class="ic">🌟</span>${L('Yogas (planetary combinations)', 'योग (ग्रहों के विशेष मेल)')}</h2>
    ${learn('yogas', L('What is a yoga?', 'योग क्या है?'))}
    ${ys.length ? `<ul class="yogas">${ys.map((y) => `<li class="${y.good ? 'good' : 'bad'}"><b>${y.good ? '🌟' : '⚠️'} ${esc(y.name)}</b>${y.details.length > 1 ? ` <small>(${L(`formed ${y.details.length} times`, `${y.details.length} बार बना है`)})</small>` : ''}: ${esc(yogaLife(y.key))}${y.partial ? ` ${L('It is weak in your chart, so the result is only partial.', 'आपकी कुंडली में यह कमज़ोर है, इसलिए फल आंशिक है।')}` : ''}
      ${techBox(`<ul>${y.details.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${yogaText(y.key) ? `<p>${esc(yogaText(y.key))}</p>` : ''}`)}</li>`).join('')}</ul>` : `<p>${L('No major classical yogas detected.', 'कोई बड़ा शास्त्रीय योग नहीं मिला।')}</p>`}
  </section>`;
}

function karmaSec(a) {
  const it = (x) => `<article><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`;
  return `<section id="sec-karma" class="card"><h2><span class="ic">♾️</span>${L('Past-life karma reflected in this life', 'इस जीवन में पूर्वजन्म के कर्म का प्रतिबिंब')}</h2>
    <p class="hint">${L('This is what tradition says about past lives. Read it as a thought to reflect on, not as a proven fact.', 'पिछले जन्मों के बारे में यह परंपरा की मान्यता है। इसे सोचने की बात मानें, साबित सच नहीं।')}</p>
    ${learn('karma')}
    ${a.karmic.items.slice(0, 3).map(it).join('')}
    <details class="more"><summary>${L('More on karma (houses, Saturn and D60)', 'कर्म के बारे में और (भाव, शनि और D60)')}</summary>${a.karmic.items.slice(3).map(it).join('')}</details>
  </section>`;
}

// ---------------- Ask
function askSec() {
  return `<section id="sec-ask" class="card"><h2><span class="ic">🙋</span>${L('Ask about your chart', 'अपनी कुंडली से पूछें')}</h2>${learn('ask', L('How answers are worked out', 'उत्तर कैसे निकाले जाते हैं'))}
    <p class="hint">${L('Every answer is worked out from your own chart by classical rules: is it promised (house, its lord, the significator planet), what delays it, and when (the dasha periods of the planets that bring it, checked against the Jupiter–Saturn double transit). The factors used are listed under each answer, so you can check them.', 'हर उत्तर आपकी अपनी कुंडली से शास्त्रीय नियमों द्वारा निकाला जाता है: क्या योग है (भाव, उसका स्वामी, कारक ग्रह), देरी किस कारण से है, और कब (उसे लाने वाले ग्रहों की दशा, गुरु-शनि के दोहरे गोचर से मिलाकर)। हर उत्तर के नीचे उपयोग किए गए कारक दिए हैं, ताकि आप जाँच सकें।')}</p>
    <div class="ask-qs">${QUESTIONS.map((q) => `<button type="button" data-ask="${q.id}">${q.icon} ${esc(q.q())}</button>`).join('')}</div>
    <form id="ask-form" class="ask-form"><input id="ask-text" type="text" maxlength="300" placeholder="${esc(L('Or type your own question, e.g. "When will I get a government job?"', 'या अपना प्रश्न लिखें, जैसे "सरकारी नौकरी कब मिलेगी?"'))}"><button type="submit" class="primary">${L('Ask', 'पूछें')}</button></form>
    <p class="hint">${ASK_ENDPOINT ? L('Typed questions are explained by an AI (Groq) that is given only the calculated facts of your chart and told not to add anything else. The calculated answer is always shown with it.', 'लिखे गए प्रश्नों को एक AI (Groq) समझाता है, जिसे केवल आपकी कुंडली के गणना किए गए तथ्य दिए जाते हैं और कुछ और जोड़ने से मना किया जाता है। गणना वाला उत्तर हमेशा साथ में दिखता है।') : L('Typed questions are matched to the nearest ready question above.', 'लिखे गए प्रश्न ऊपर के सबसे मिलते-जुलते प्रश्न से जोड़े जाते हैं।')}</p>
    <div id="ask-out"></div>
  </section>`;
}
function renderAnswer(r) {
  return `${statusBar(r)}<article class="ask-ans"><h3>${esc(r.title)}</h3><p class="verdict">${r.verdict}</p>
    ${r.blocks.filter((b) => b.items.length).map((b) => `<h4>${esc(b.h)}</h4><ul>${b.items.map((x) => `<li>${/<b>/.test(x) ? x : esc(x)}</li>`).join('')}</ul>`).join('')}
    <p class="hint">${L('Windows are periods of higher likelihood, not exact dates. Results also depend on effort and circumstances.', 'समय-सीमाएँ अधिक संभावना की अवधियाँ हैं, सटीक तिथियाँ नहीं। फल प्रयास और परिस्थितियों पर भी निर्भर करते हैं।')}</p></article>`;
}
// What the person told us about their own life (married, children...), saved per chart on this device.
const statusKey = (k) => `jyotishi-ai.status.${new Date(k.input.birthUtc).getTime()}|${k.input.lat}|${k.input.lon}`;
const getStatus = (k = current.k) => { try { return JSON.parse(localStorage.getItem(statusKey(k))) || {}; } catch { return {}; } };
const setStatus = (key, v) => { const all = getStatus(); if (v) all[key] = v; else delete all[key]; localStorage.setItem(statusKey(current.k), JSON.stringify(all)); };
let lastAsk = null;
function statusBar(r) {
  if (!r.status) return '';
  const v = r.statusValue || {}, S = STATUS[r.status];
  const btn = (val, label) => `<button type="button" data-status-set="${val}" aria-pressed="${String(v.has) === val || (val === 'skip' && v.has == null)}">${label}</button>`;
  return `<div class="ask-status" data-status="${r.status}"><span>${S.q()} <small>${L('(optional, makes the answer start from your real situation)', '(वैकल्पिक, उत्तर आपकी असली स्थिति से शुरू होता है)')}</small></span>
    <div>${btn('true', L('Yes', 'हाँ'))}${btn('false', L('Not yet', 'अभी नहीं'))}${btn('skip', L('Prefer not to say', 'नहीं बताना'))}
    ${v.has === true ? `<label>${S.year()} <input type="number" inputmode="numeric" min="1900" max="${new Date().getFullYear()}" value="${v.year || ''}" data-status-year></label>` : ''}</div></div>`;
}
const noTopic = () => `<p>${L('Please pick one of the questions above, or mention a topic such as marriage, money, job, business, abroad, children, property, health or studies.', 'कृपया ऊपर का कोई प्रश्न चुनें, या विवाह, पैसा, नौकरी, व्यवसाय, विदेश, संतान, संपत्ति, स्वास्थ्य या पढ़ाई जैसा कोई विषय लिखें।')}</p>`;
async function ask(qid, typed, keepScroll) {
  const { k, a, d } = current;
  const out = $('#ask-out');
  const id = qid || matchQuestion(typed || '');
  lastAsk = [qid, typed];
  const r = id ? answer(k, a, d, id, new Date(), getStatus()) : null;
  if (!typed || !ASK_ENDPOINT) {
    out.innerHTML = r ? (typed && !qid ? `<p class="hint">${L(`Closest ready question: "${esc(r.title)}"`, `सबसे मिलता-जुलता प्रश्न: "${esc(r.title)}"`)}</p>` : '') + renderAnswer(r)
      : noTopic();
    if (!keepScroll) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  out.innerHTML = `<p class="hint">${L('Thinking… working from your chart\'s calculated facts.', 'सोच रहा है… आपकी कुंडली के गणना किए गए तथ्यों से।')}</p>${r ? renderAnswer(r) : ''}`;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    const res = await fetch(ASK_ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
      body: JSON.stringify({ question: typed, lang: isHi() ? 'hi' : 'en', chart: chartFacts(k, a, d, new Date(), getStatus()), topic: r ? r.facts : null }),
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error(res.status === 429 || /429/.test(await res.text().catch(() => '')) ? 'busy' : `HTTP ${res.status}`);
    const j = await res.json();
    if (!j.answer) throw new Error('empty');
    const html = esc(j.answer).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
    out.innerHTML = `<article class="ask-ans ai"><h3>${esc(typed)}</h3>${html}<p class="hint">${L('Explained by AI from the calculated facts below. If anything here differs from the calculated answer, trust the calculated answer.', 'नीचे दिए गणना किए गए तथ्यों से AI द्वारा समझाया गया। यदि कुछ भी गणना वाले उत्तर से अलग लगे, तो गणना वाले उत्तर पर भरोसा करें।')}</p></article>`
      + (r ? `<details open><summary>${L('The calculated answer and its factors', 'गणना वाला उत्तर और उसके कारक')}</summary>${renderAnswer(r)}</details>` : '');
  } catch (e) {
    out.innerHTML = `<p class="hint">${e.message === 'busy' ? L('The AI helper is busy right now (its free plan allows a few questions a minute). Try again in a minute; here is the calculated answer meanwhile.', 'AI सहायक अभी व्यस्त है (मुफ़्त योजना में एक मिनट में कुछ ही प्रश्न)। एक मिनट बाद फिर पूछें; तब तक यह गणना वाला उत्तर है।') : L('The AI helper is not reachable right now, so here is the calculated answer.', 'AI सहायक अभी उपलब्ध नहीं है, इसलिए यह गणना वाला उत्तर है।')}</p>` + (r ? renderAnswer(r) : noTopic());
  }
}

// ---------------- Gemstones (textbook stones with a plain verdict each)
function gemSec(k, a) {
  const G = a.gems;
  if (!G) return '';
  const head = `<h2><span class="ic">💍</span>${L('Your gemstones', 'आपके रत्न')}</h2>${learn('gems', L('How gemstones are chosen', 'रत्न कैसे चुने जाते हैं'))}`;
  if (G.child) return `<section id="sec-gems" class="card">${head}<p>${L('No gemstone for a child under 12. The stones below can be considered after that age; until then mantra and daan done by the parents are enough.', '12 वर्ष से कम उम्र के बच्चे के लिए कोई रत्न नहीं। नीचे के रत्न उस उम्र के बाद देखे जा सकते हैं; तब तक माता-पिता द्वारा मंत्र और दान पर्याप्त हैं।')}</p>${G.stones.map((s) => `<p>• <b>${esc(s.gemName)}</b> (${pn(s.planet)})</p>`).join('')}</section>`;
  const V = {
    recommended: ['✅', L('Recommended', 'सलाह दी जाती है')], optional: ['➖', L('Optional, not needed', 'वैकल्पिक, ज़रूरी नहीं')],
    caution: ['⚠️', L('Only after a trial and an astrologer\'s check', 'केवल परीक्षण और ज्योतिषी की जाँच के बाद')], avoid: ['⛔', L('Do not wear', 'न पहनें')],
  };
  const cards = G.stones.map((s) => `<article class="gem ${s.verdict}${s.main ? ' main' : ''}">
    <h3>${V[s.verdict][0]} ${esc(s.gemName)} <small>${L(`for ${s.planet}`, `${pn(s.planet)} के लिए`)}</small> <span class="pill ${s.verdict}">${V[s.verdict][1]}</span>${s.main ? ` <span class="pill">${L('main stone', 'मुख्य रत्न')}</span>` : ''}</h3>
    <p><b>${L('Why this stone', 'यह रत्न क्यों')}:</b> ${L(`${s.planet} is`, `${pn(s.planet)}:`)} ${s.roles.map((r) => G.roleText(r)).join(L('; and ', '; और '))}${L('.', '।')}</p>
    <p>${s.strengthText}</p>
    ${s.cautions.length ? `<p class="warn"><b>${L('Caution', 'सावधानी')}:</b> ${esc(s.cautions.join('; '))}${L('.', '।')} ${s.verdict === 'avoid' ? L('A stone would strengthen its harmful side, so rely on mantra and daan.', 'रत्न इसके हानिकारक पक्ष को बढ़ाएगा, इसलिए मंत्र और दान करें।') : L('Wear it only if a trial period goes well and an astrologer confirms.', 'परीक्षण अवधि ठीक रहे और ज्योतिषी पुष्टि करें, तभी पहनें।')}</p>` : ''}
    ${s.verdict !== 'avoid' ? `<p class="meta"><b>${L('How to wear', 'कैसे पहनें')}:</b> ${esc(L(`${s.metal}, ${s.finger.toLowerCase()}, ${s.wear}. Cheaper substitute: ${s.upratna}.`, `${s.metal}, ${s.finger} उंगली, ${s.wear}। सस्ता विकल्प: ${s.upratna}।`))}</p>` : ''}
  </article>`).join('');
  const conflicts = G.conflicts.length ? `<p class="warn">${G.conflicts.map(([x, y]) => L(`Do not wear ${G.stones.find((s) => s.planet === x).gemName} and ${G.stones.find((s) => s.planet === y).gemName} together: ${x} and ${y} are natural enemies.`, `${G.stones.find((s) => s.planet === x).gemName} और ${G.stones.find((s) => s.planet === y).gemName} एक साथ न पहनें: ${pn(x)} और ${pn(y)} स्वाभाविक शत्रु हैं।`)).join(' ')}</p>` : '';
  const main = G.stones.find((s) => s.main);
  return `<section id="sec-gems" class="card">${head}
    <p class="hint">${L('These are the classical "textbook" stones for your chart: of your Yogakaraka, your Lagna lord, and the lords of your 5th and 9th houses. A stone <b>strengthens</b> its planet, so it is only for planets that are good for your Lagna. ✅ Recommended = good for you and not already strong. ➖ Optional = good for you but already strong, so not needed. ⚠️ = good for you, but something in your chart calls for a trial first. ⛔ = do not wear.', 'ये आपकी कुंडली के शास्त्रीय रत्न हैं: आपके योगकारक, लग्नेश, और पाँचवें व नौवें भाव के स्वामियों के। रत्न अपने ग्रह को <b>मज़बूत</b> करता है, इसलिए केवल उन ग्रहों के लिए है जो आपके लग्न के लिए शुभ हैं। ✅ सलाह = आपके लिए शुभ और पहले से बहुत बलवान नहीं। ➖ वैकल्पिक = शुभ पर पहले से बलवान, इसलिए ज़रूरी नहीं। ⚠️ = शुभ, पर कुंडली की किसी बात के कारण पहले परीक्षण चाहिए। ⛔ = न पहनें।')}</p>
    ${main ? `<p><b>${L('In short', 'संक्षेप में')}:</b> ${main.verdict === 'recommended' ? L(`your main stone is <b>${esc(main.gemName)}</b> (${main.planet}).`, `आपका मुख्य रत्न <b>${esc(main.gemName)}</b> (${pn(main.planet)}) है।`) : L(`your main stone would be <b>${esc(main.gemName)}</b> (${main.planet}), but ${main.planet} is already strong, so it is optional.`, `आपका मुख्य रत्न <b>${esc(main.gemName)}</b> (${pn(main.planet)}) होगा, पर ${pn(main.planet)} पहले से बलवान हैं, इसलिए यह वैकल्पिक है।`)}</p>` : `<p>${L('No stone is clearly safe for your chart; mantra, daan and good conduct are the better remedies.', 'आपकी कुंडली के लिए कोई रत्न स्पष्ट रूप से सुरक्षित नहीं; मंत्र, दान और अच्छा आचरण बेहतर उपाय हैं।')}</p>`}
    ${cards}${conflicts}
    <p class="hint">${L('For every stone: buy a natural, untreated stone with a lab certificate; keep it with you for 3 days as a trial (traditionally essential for Blue Sapphire) and stop if sleep, health or mood worsen; wear it touching the skin. A gemstone is a support, not a cure: consult a qualified astrologer before wearing.', 'हर रत्न के लिए: लैब प्रमाणपत्र वाला प्राकृतिक, बिना ट्रीटमेंट का रत्न लें; परीक्षण के लिए 3 दिन अपने पास रखें (नीलम के लिए परंपरा से ज़रूरी) और नींद, स्वास्थ्य या मन बिगड़े तो बंद करें; त्वचा को छूता हुआ पहनें। रत्न सहारा है, इलाज नहीं: पहनने से पहले योग्य ज्योतिषी से सलाह लें।')}</p>
  </section>`;
}

function remedySec(k, a) {
  const all = P_ORDER.map((p) => `<tr><td><b>${pn(p)}</b></td><td class="score">${bar(a.strength[p].score)}</td><td>${badge(a.strength[p].label)}</td><td><small>${esc(a.strength[p].notes.join('; '))}</small></td></tr>`).join('');
  return `<section id="sec-remedies" class="card"><h2><span class="ic">💎</span>${L('Planet strength &amp; remedies', 'ग्रह बल और उपाय')}</h2>
    ${learn('remedies')}
    ${a.remedies.length ? a.remedies.map((r) => `<article class="remedy">
      <h3>${{ strengthen: L(`Strengthen ${r.planet}`, `${pn(r.planet)} को मज़बूत करें`), calm: L(`Calm ${r.planet} (shanti)`, `${pn(r.planet)} को शांत करें (शांति)`), support: L(`Support ${r.planet}`, `${pn(r.planet)} को सहारा दें`) }[r.action]} ${natureTag(r.nature, true)}</h3>
      <p><b>${esc(remedyFor(r.planet))}:</b> ${esc(a.ageYears < 12 ? childRemedy(r.planet) : remedyDo(r.planet))}</p>
      <details class="tech"><summary>${L('Mantra, daan, fast and the reason', 'मंत्र, दान, व्रत और कारण')}</summary>
      <p class="whybox"><b>${['Malefic', 'Mixed'].includes(r.nature) ? L(`Why is ${r.planet} a troublemaker for you?`, `${pn(r.planet)} आपके लिए कष्टकारी क्यों हैं?`) : r.nature === 'Neutral' ? L(`Why is ${r.planet} neutral for you?`, `${pn(r.planet)} आपके लिए सम क्यों हैं?`) : L(`Why is ${r.planet} good for you?`, `${pn(r.planet)} आपके लिए शुभ क्यों हैं?`)}</b> ${esc(r.why)} ${learn('nature', L('More on good and troublemaker planets', 'शुभ और कष्टकारी ग्रहों के बारे में और'))}</p>
      ${r.reasons.length ? `<p class="meta"><b>${L('Why it needs attention now', 'अभी ध्यान क्यों चाहिए')}:</b> ${esc(r.reasons.join('; '))}.</p>` : ''}
      <ul>
        <li><b>${L('Mantra:', 'मंत्र:')}</b> ${esc(r.beej)} — ${L(`${r.count.toLocaleString()} times over 40 days (or 108 daily). Also: ${esc(r.vedic)}.`, `40 दिनों में ${r.count.toLocaleString('hi-IN')} बार (या प्रतिदिन 108)। साथ में: ${esc(r.vedic)}।`)}</li>
        <li><b>${L('Deity &amp; day:', 'देवता और दिन:')}</b> ${esc(r.deity)}, ${esc(r.day)}.</li>
        <li><b>${L('Daan (charity):', 'दान:')}</b> ${esc(r.daan)}.</li>
        <li><b>${L('Fast:', 'व्रत:')}</b> ${esc(r.fast)}</li>
        <li><b>${L('Gemstone:', 'रत्न:')}</b> ${esc(r.gemAdvice)}</li>
        <li><b>${L('Lifestyle:', 'जीवनशैली:')}</b> ${esc(r.lifestyle)}</li>
      </ul></details></article>`).join('') : `<p>${L('No planet is critically weak. Keep up general practices for your Lagna lord and current dasha lord.', 'कोई ग्रह बहुत कमज़ोर नहीं है। अपने लग्नेश और वर्तमान दशा-स्वामी के सामान्य उपाय करते रहें।')}</p>`}
    <details class="more"><summary>${L('Strength of all planets (with reasons)', 'सभी ग्रहों का बल (कारण सहित)')}</summary>
    <div class="scroll"><table><thead><tr><th>${L('Graha', 'ग्रह')}</th><th>${L('Strength', 'बल')}</th><th></th><th>${L('Why', 'क्यों')}</th></tr></thead><tbody>${all}</tbody></table></div></details>
  </section>`;
}

function dashaSec(k, a, cd) {
  const now = new Date();
  const isNow = (x) => x.start <= now && now < x.end;
  const range = (x) => `${fmtDate(x.start)} – ${fmtDate(x.end)}`;
  const toneIcon = { good: '🟢', neutral: '🟡', bad: '🔴' };
  const [md, ad, pd] = cd;
  const child = a.ageYears < 12;
  const plainM = (p, tone) => esc(child ? childPeriod(tone) : mahaPlain(k, a, p));
  const plainA = (m, x, tone) => esc(child ? childPeriod(tone) : antarPlain(k, a, m, x));
  let nowCard = '';
  if (md) {
    const mm = mahaMeaning(k, a, md.lord);
    const am = ad && antarMeaning(k, a, md.lord, ad.lord);
    nowCard = `<div class="now-period">
      <h3>${L('Where you are now', 'आप अभी कहाँ हैं')}</h3>
      <div class="lvl ${mm.tone}"><b>${L(`Mahadasha: ${md.lord}`, `महादशा: ${pn(md.lord)}`)}</b> <span class="dates">${range(md)}</span><p>${plainM(md.lord, mm.tone)}</p></div>
      ${am ? `<div class="lvl ${am.tone}"><b>${L(`Antardasha: ${ad.lord}`, `अंतर्दशा: ${pn(ad.lord)}`)}</b> <span class="dates">${range(ad)}</span><p>${plainA(md.lord, ad.lord, am.tone)}</p></div>` : ''}
      ${pd ? `<div class="lvl"><b>${L(`Pratyantar: ${pd.lord}`, `प्रत्यंतर: ${pn(pd.lord)}`)}</b> <span class="dates">${range(pd)}</span><p>${L('In focus these weeks', 'इन हफ़्तों में ध्यान में')}: ${pratyMeaning(k, a, pd.lord)}${L('.', '।')}</p></div>` : ''}
    </div>`;
  }
  const timeline = k.dasha.maha.map((m) => {
    const mm = mahaMeaning(k, a, m.lord);
    const past = m.end < now;
    const antars = m.sub.map((s) => {
      const am = antarMeaning(k, a, m.lord, s.lord);
      const pr = s.sub.map((p) => `<li class="${isNow(p) ? 'active' : ''}"><b>${pn(p.lord)}</b> ${range(p)}: ${pratyMeaning(k, a, p.lord)}</li>`).join('');
      return `<details class="antar-d ${isNow(s) ? 'cur' : ''}" ${isNow(s) ? 'open' : ''}><summary>${toneIcon[am.tone]} <b>${pn(m.lord)}–${pn(s.lord)}</b> <span class="dates">${range(s)}</span></summary>
        <p>${plainA(m.lord, s.lord, am.tone)}</p><p class="cause">${L('Why', 'कारण')}: ${esc(periodWhy(k, a, s.lord))}</p>
        <details class="pd ${isNow(s) ? 'cur' : ''}"><summary>${L('Pratyantar (smaller periods)', 'प्रत्यंतर (छोटी अवधियाँ)')}</summary><ul class="praty">${pr}</ul></details>
      </details>`;
    }).join('');
    return `<details class="maha-d ${isNow(m) ? 'cur' : ''} ${past ? 'past' : ''}" ${isNow(m) ? 'open' : ''}>
      <summary>${toneIcon[mm.tone]} <b>${L(`${m.lord} Mahadasha`, `${pn(m.lord)} महादशा`)}</b> <span class="dates">${range(m)}</span>${isNow(m) ? ` <span class="pill">${L('now', 'अभी')}</span>` : ''}</summary>
      <p>${plainM(m.lord, mm.tone)}</p>${techBox(`<p>${mm.text}</p><p>${L('General theme', 'सामान्य विषय')}: ${mdText(m.lord)}</p>`)}
      <h4>${L('Antardashas (sub-periods)', 'अंतर्दशाएँ (उप-अवधियाँ)')}</h4>${antars}
    </details>`;
  }).join('');
  return `<section id="sec-dasha" class="card"><h2><span class="ic">⏳</span>${L('Vimshottari Dasha: your life timeline', 'विंशोत्तरी दशा: आपके जीवन की समयरेखा')}</h2>
    ${learn('dasha', L('What are Mahadasha and Antardasha?', 'महादशा और अंतर्दशा क्या हैं?'))} ${learn('dashaRead', L('How each period is explained', 'हर अवधि कैसे समझाई जाती है'))}
    <p>${L(`Balance at birth: ${k.dasha.balance.lord} dasha, ${k.dasha.balance.years.toFixed(2)} years.`, `जन्म के समय शेष: ${pn(k.dasha.balance.lord)} दशा, ${k.dasha.balance.years.toFixed(2)} वर्ष।`)}</p>
    ${nowCard}
    <p class="hint">${L('🟢 supportive time · 🟡 mixed, depends on effort · 🔴 demanding, go slowly on big decisions. Tap a period to read it.', '🟢 सहायक समय · 🟡 मिला-जुला, मेहनत पर निर्भर · 🔴 कठिन समय, बड़े फ़ैसले धीरे लें। पढ़ने के लिए किसी अवधि पर टैप करें।')}</p>
    <div class="timeline">${timeline}</div>
  </section>`;
}

// ---------------- Shadbala
// How to read the detailed Shadbala table, and what it says for this chart.
function sbHowTo() {
  return `<div class="sb-how"><p><b>${L('How to read this table', 'यह तालिका कैसे पढ़ें')}</b></p><ul>
    <li>${L('It measures <b>power, not good or bad</b>. A high number means the planet can give its results strongly; whether those results are pleasant depends on whether the planet is good for your Lagna (see the planet cards).', 'यह <b>शक्ति मापती है, शुभ या अशुभ नहीं</b>। बड़ी संख्या का अर्थ है ग्रह अपने फल प्रबलता से दे सकता है; वे फल सुखद होंगे या नहीं, यह इस पर निर्भर है कि ग्रह आपके लग्न के लिए शुभ है या नहीं (ग्रह कार्ड देखें)।')}</li>
    <li>${L('Read the <b>last three rows first</b>: the total in rupas against the rupas needed, and the result. The six rows above only show where that strength comes from.', 'पहले <b>नीचे की तीन पंक्तियाँ</b> पढ़ें: कुल रूप, आवश्यक रूप और परिणाम। ऊपर की छह पंक्तियाँ केवल बताती हैं कि यह बल कहाँ से आया।')}</li>
    <li>${L('A <b>minus</b> in the aspects row is not "negative energy": it only means the harsh planets looking at it outweigh the gentle ones, so a little strength is taken away.', 'दृष्टि बल में <b>माइनस</b> "नकारात्मक ऊर्जा" नहीं है: इसका अर्थ केवल इतना है कि इस ग्रह को देखने वाले कठोर ग्रह कोमल ग्रहों से अधिक हैं, इसलिए थोड़ा बल घटता है।')}</li>
    <li>${L('A dash for Sun and Moon in the motion row means that part does not apply to them, not that they are weak. The natural row is the same for everyone.', 'चेष्टा बल में सूर्य-चंद्र के लिए डैश का अर्थ है यह भाग उन पर लागू नहीं होता, कमज़ोरी नहीं। नैसर्गिक बल सबके लिए एक जैसा है।')}</li>
  </ul></div>`;
}
function sbNotes(sb) {
  const out = [];
  for (const p of SB_PLANETS) {
    const x = sb[p].parts, bits = [];
    if (x.dig < 15) bits.push(L('far from its best direction (low Dig bala)', 'अपनी सबसे अच्छी दिशा से दूर (कम दिग्बल)'));
    if (x.drik < -5) bits.push(L('more harsh than gentle aspects (minus Drik bala)', 'कोमल से अधिक कठोर दृष्टि (माइनस दृष्टि बल)'));
    if (x.drik > 10) bits.push(L('helped by gentle aspects', 'कोमल दृष्टि से सहायता'));
    if (!['Sun', 'Moon'].includes(p) && x.cheshta >= 40) bits.push(L('strong motion (slow or retrograde, close to the Earth)', 'प्रबल चेष्टा (धीमा या वक्री, पृथ्वी के पास)'));
    if (bits.length) out.push(`<li><b>${pn(p)}</b> (${Math.round(sb[p].ratio * 100)}%): ${list(bits)}${L('.', '।')}</li>`);
  }
  return out.length ? `<p><b>${L('What stands out in your table', 'आपकी तालिका में क्या ख़ास है')}</b></p><ul class="sb-notes">${out.join('')}</ul>` : '';
}
function sbSec(k, a) {
  const sb = a.shadbala;
  if (!sb) return '';
  const LV = {
    strong: L('Strong', 'बलवान'), enough: L('Enough', 'पर्याप्त'), below: L('Below need', 'कम'), weak: L('Weak', 'कमज़ोर'),
  };
  const bars = SB_PLANETS.map((p) => {
    const s = sb[p], lv = sbLevel(s.ratio), pct = Math.round(s.ratio * 100);
    return `<div class="sb-row ${lv}"><span class="nm">${pn(p)}</span>
      <span class="bar"><i style="width:${Math.min(100, pct / 1.8)}%"></i><em style="left:${100 / 1.8}%"></em></span>
      <span class="val"><b>${pct}%</b> ${LV[lv]}<small>${L(`${s.rupas.toFixed(2)} of ${SB_REQUIRED[p]} rupas`, `${s.rupas.toFixed(2)} / ${SB_REQUIRED[p]} रूप`)}</small></span></div>`;
  }).join('');
  const order = [...SB_PLANETS].sort((x, y) => sb[y].ratio - sb[x].ratio);
  const top = order[0], low = order[order.length - 1];
  const weak = order.filter((p) => sb[p].ratio < 1);
  const pctOf = (p) => `${Math.round(sb[p].ratio * 100)}%`;
  const natOf = (p) => ({ Benefic: L('good for you', 'आपके लिए शुभ'), Yogakaraka: L('the best planet for you', 'आपके लिए सबसे शुभ'), Malefic: L('a troublemaker for you', 'आपके लिए कष्टकारी') }[a.fn[p].nature] || L('neutral for you', 'आपके लिए सम'));
  const sum = L(`<b>Strongest:</b> ${top} (${pctOf(top)}), which is ${natOf(top)}: it has the most power in your chart to give its results. <b>Weakest:</b> ${low} (${pctOf(low)}), which is ${natOf(low)}.`, `<b>सबसे बलवान:</b> ${pn(top)} (${pctOf(top)}), जो ${natOf(top)} हैं: आपकी कुंडली में अपने फल देने की सबसे अधिक शक्ति इन्हीं में है। <b>सबसे कमज़ोर:</b> ${pn(low)} (${pctOf(low)}), जो ${natOf(low)} हैं।`)
    + ' ' + (weak.length
      ? L(`${list(weak)} ${weak.length > 1 ? 'are' : 'is'} below the minimum classical texts require, so ${weak.length > 1 ? 'their' : 'its'} results need more effort. Remedies are suggested where the overall strength score is also low.`, `${list(weak.map(pn))} शास्त्रों में बताए न्यूनतम बल से कम हैं, इसलिए इनके फल के लिए अधिक प्रयास चाहिए। जहाँ कुल बल अंक भी कम है, वहाँ उपाय सुझाए गए हैं।`)
      : L('Every planet has at least the minimum strength classical texts require.', 'हर ग्रह के पास कम से कम शास्त्रों में बताया न्यूनतम बल है।'));
  const PARTS = [
    ['sthana', L('Position (Sthana)', 'स्थान बल'), L('sign dignity in 7 divisional charts, exaltation, house type', '7 वर्ग कुंडलियों में राशि-स्थिति, उच्चता, भाव का प्रकार')],
    ['dig', L('Direction (Dig)', 'दिग्बल'), L('how close to its best direction (east, north, west or south point)', 'अपनी सबसे अच्छी दिशा (पूर्व, उत्तर, पश्चिम या दक्षिण बिंदु) के कितने पास')],
    ['kala', L('Time (Kala)', 'काल बल'), L('day or night birth, Moon\'s phase, year, month, weekday and hour lords, declination', 'दिन या रात का जन्म, चंद्र का पक्ष, वर्ष, मास, वार और होरा के स्वामी, क्रांति')],
    ['cheshta', L('Motion (Cheshta)', 'चेष्टा बल'), L('speed and retrograde motion (not counted for Sun and Moon)', 'गति और वक्री चाल (सूर्य-चंद्र के लिए नहीं)')],
    ['naisargika', L('Natural', 'नैसर्गिक बल'), L('fixed natural brightness, the same for everyone', 'स्वाभाविक, सबके लिए एक जैसा')],
    ['drik', L('Aspects (Drik)', 'दृष्टि बल'), L('good aspects received minus bad ones', 'मिली शुभ दृष्टि में से अशुभ दृष्टि घटाकर')],
  ];
  const table = `<div class="scroll"><table class="sb"><thead><tr><th>${L('Strength', 'बल')}</th>${SB_PLANETS.map((p) => `<th>${pn(p)}</th>`).join('')}</tr></thead><tbody>
    ${PARTS.map(([key, name, what]) => `<tr><th>${name}<small>${what}</small></th>${SB_PLANETS.map((p) => `<td>${key === 'cheshta' && ['Sun', 'Moon'].includes(p) ? '–' : sb[p].parts[key].toFixed(1)}</td>`).join('')}</tr>`).join('')}
    <tr class="tot"><th>${L('Total (virupas)', 'कुल (विरूप)')}</th>${SB_PLANETS.map((p) => `<td>${sb[p].total.toFixed(0)}</td>`).join('')}</tr>
    <tr class="tot"><th>${L('Rupas (÷ 60)', 'रूप (÷ 60)')}</th>${SB_PLANETS.map((p) => `<td>${sb[p].rupas.toFixed(2)}</td>`).join('')}</tr>
    <tr><th>${L('Needed (rupas)', 'आवश्यक (रूप)')}</th>${SB_PLANETS.map((p) => `<td>${SB_REQUIRED[p]}</td>`).join('')}</tr>
    <tr class="tot"><th>${L('Result', 'परिणाम')}</th>${SB_PLANETS.map((p) => `<td>${Math.round(sb[p].ratio * 100)}%<small>${LV[sbLevel(sb[p].ratio)]}</small></td>`).join('')}</tr>
  </tbody></table></div>`;
  return `<section id="sec-shadbala" class="card"><h2><span class="ic">💪</span>${L('Shadbala: how strong each planet really is', 'षड्बल: हर ग्रह वास्तव में कितना बलवान है')}</h2>
    ${learn('shadbala', L('What is Shadbala?', 'षड्बल क्या है?'))}
    <p class="hint">${L('Six classical kinds of strength added together and compared with the minimum each planet needs. <b>120% or more = Strong</b>: delivers its results fully. <b>100 to 119% = Enough</b>: delivers. <b>85 to 99% = Below need</b>: results come with extra effort. <b>Under 85% = Weak</b>: needs support (see Remedies). The line on each bar marks 100%.', 'छह शास्त्रीय बल जोड़कर हर ग्रह के आवश्यक न्यूनतम बल से तुलना। <b>120% या अधिक = बलवान</b>: अपने फल पूरे देता है। <b>100 से 119% = पर्याप्त</b>: फल देता है। <b>85 से 99% = कम</b>: फल अतिरिक्त प्रयास से मिलते हैं। <b>85% से कम = कमज़ोर</b>: सहारा चाहिए (उपाय देखें)। हर पट्टी पर रेखा 100% दिखाती है।')}</p>
    <div class="sb-bars">${bars}</div>
    <p>${sum}</p>
    <details><summary>${L('The six parts in detail (virupas; 60 virupas = 1 rupa)', 'छह भाग विस्तार से (विरूप; 60 विरूप = 1 रूप)')}</summary>${sbHowTo()}${table}${sbNotes(sb)}</details>
  </section>`;
}

// ---------------- Gochar (transits) and Sade Sati with exact dates
function gocharSec(k, av) {
  const now = new Date();
  const g = gochar(k, av, now);
  const V = {
    good: ['✅', L('Favourable', 'अनुकूल')], mixed: ['⚖️', L('Mixed', 'मिला-जुला')], hard: ['⚠️', L('Challenging', 'चुनौतीपूर्ण')],
  };
  const cards = g.map((x) => {
    const p = x.planet;
    const goodList = GOCHAR_GOOD[p].map(ord);
    const when = L(`since ${x.since ? fmtDate(x.since) : '…'}, until ${x.until ? fmtDate(x.until) : '…'}${x.next != null ? `, then ${SIGNS[x.next]}` : ''}`, `${x.since ? fmtDate(x.since) : '…'} से ${x.until ? fmtDate(x.until) : '…'} तक${x.next != null ? `, फिर ${sn(x.next)}` : ''}`);
    const retro = x.retro && !['Rahu', 'Ketu'].includes(p) ? L(' It is retrograde (moving backwards) now.', ' अभी वक्री (उल्टी चाल) हैं।') : '';
    const rule = L(`Classical rule: ${p} gives good results in the ${list(goodList)} from the Moon; the ${ord(x.fromMoon)} ${x.good ? 'is' : 'is not'} one of them.`,
      `शास्त्रीय नियम: ${pn(p)} चंद्र से ${list(goodList)} स्थान पर अच्छे फल देते हैं; यह स्थान ${x.good ? 'इनमें से एक है' : 'इनमें नहीं है'}।`);
    const pts = x.points == null ? '' : ' ' + L(`In your Ashtakavarga, ${p} has ${x.points} of 8 points in ${SIGNS[x.sign]} (4 or more = supported).`, `आपके अष्टकवर्ग में ${pn(p)} के ${sn(x.sign)} में 8 में से ${x.points} अंक हैं (4 या अधिक = सहारा)।`);
    const so = {
      good: L(`Support for ${houseShort(x.fromLagna)}.`, `इन बातों में सहारा मिलता है: ${houseShort(x.fromLagna)}।`),
      mixed: L(`Results come with effort in ${houseShort(x.fromLagna)}.`, `इन बातों में फल मेहनत से मिलता है: ${houseShort(x.fromLagna)}।`),
      hard: L(`Until it moves on, go slowly on big decisions about ${houseShort(x.fromLagna)}.`, `तब तक इन बातों के बड़े फ़ैसले धीरे लें: ${houseShort(x.fromLagna)}।`),
    }[x.verdict];
    return `<article class="transit ${x.verdict}"><h3>${V[x.verdict][0]} ${L(`${p} in ${SIGNS[x.sign]}`, `${pn(p)} ${sn(x.sign)} में`)} <span class="pill ${x.verdict}">${V[x.verdict][1]}</span></h3>
      <p class="dates">${when}</p>
      <p>${so}</p>
      ${techBox(`<p>${L(`That is the ${ord(x.fromMoon)} sign from your Moon and your ${ord(x.fromLagna)} house from Lagna, which rules ${houseShort(x.fromLagna)}.`, `यह आपकी चंद्र राशि से ${ord(x.fromMoon)} स्थान पर और लग्न से आपके ${house(x.fromLagna)} में है, जिसके विषय हैं: ${houseShort(x.fromLagna)}।`)}${retro} ${rule}${pts}</p>`)}</article>`;
  }).join('');

  // Sade Sati cycles across life, plus Dhaiya periods.
  const birth = new Date(k.input.birthUtc);
  const cycles = sadeSatiCycles(k, birth, 100);
  const phases = saturnPhases(k, birth, 100);
  const firstOf = (c, ph) => { const x = c.phases.find((p) => p.phase === ph); return x ? fmtDate(x.start) : null; };
  const cycLine = (c, i) => {
    const state = c.end && c.end < now ? 'past' : c.start <= now ? 'cur' : 'future';
    const parts = [['rising', L('rising', 'आरंभ')], ['peak', L('peak', 'चरम')], ['setting', L('setting', 'अंतिम')]].map(([ph, nm]) => { const d = firstOf(c, ph); return d ? L(`${nm} from ${d}`, `${nm} चरण ${d} से`) : null; }).filter(Boolean).join(', ');
    const tag = { past: L('over', 'बीत गई'), cur: L('running now', 'अभी चल रही'), future: L('ahead', 'आने वाली') }[state];
    return `<li class="${state}"><b>${L(`Sade Sati ${i + 1}`, `साढ़े साती ${i + 1}`)}</b> (${tag}): ${c.open ? L('already running at birth', 'जन्म के समय से चल रही') : fmtDate(c.start)} – ${c.end ? fmtDate(c.end) : '…'}<br><span class="hint">${parts}</span></li>`;
  };
  const dhaiya = phases.filter((p) => ['kantak', 'ashtama'].includes(p.phase));
  const cur = phases.find((p) => p.start <= now && (!p.end || now < p.end));
  const status = cur
    ? L(`<b>Now:</b> ${phaseName(cur.phase)}, until ${cur.end ? fmtDate(cur.end) : '…'} (Saturn may dip back briefly when retrograde; the dates below include that).`, `<b>अभी:</b> ${phaseName(cur.phase)}, ${cur.end ? fmtDate(cur.end) : '…'} तक (वक्री होने पर शनि कुछ समय पीछे लौट सकते हैं; नीचे की तिथियाँ उसे शामिल करती हैं)।`)
    : (() => { const nx = phases.find((p) => p.start > now); return L(`<b>Now:</b> no Sade Sati or Dhaiya.${nx ? ` The next Saturn pressure period is ${phaseName(nx.phase)} from ${fmtDate(nx.start)}.` : ''}`, `<b>अभी:</b> न साढ़े साती, न ढैय्या।${nx ? ` अगला शनि-दबाव ${phaseName(nx.phase)} ${fmtDate(nx.start)} से है।` : ''}`); })();
  return `<section id="sec-gochar" class="card"><h2><span class="ic">🌍</span>${L('Gochar: planets moving over your chart today', 'गोचर: आज आपकी कुंडली पर चलते ग्रह')}</h2>
    ${learn('gochar', L('What is Gochar and how is it judged?', 'गोचर क्या है और कैसे देखा जाता है?'))}
    <p class="hint">${L(`As on ${fmtDate(now)}. Your Moon sign is ${SIGNS[k.planets.Moon.sign]}. ✅ Favourable = the classical rule and your Ashtakavarga both support it. ⚖️ Mixed = only one of them does. ⚠️ Challenging = neither does. A transit acts strongly only when the running dasha points to the same matters.`, `${fmtDate(now)} की स्थिति। आपकी चंद्र राशि ${sn(k.planets.Moon.sign)} है। ✅ अनुकूल = शास्त्रीय नियम और आपका अष्टकवर्ग दोनों साथ देते हैं। ⚖️ मिला-जुला = केवल एक साथ देता है। ⚠️ चुनौतीपूर्ण = कोई साथ नहीं देता। गोचर तभी प्रबल फल देता है जब चल रही दशा भी उन्हीं विषयों की ओर इशारा करे।`)}</p>
    ${cards}
    <h3 class="sub">${L('Sade Sati and Dhaiya: exact dates', 'साढ़े साती और ढैय्या: सटीक तिथियाँ')}</h3>
    ${learn('saturn', L('What are Sade Sati and Dhaiya?', 'साढ़े साती और ढैय्या क्या हैं?'))}
    <p>${status}</p>
    <ul class="sade">${cycles.map(cycLine).join('')}</ul>
    <details><summary>${L('Dhaiya periods (2½ years each)', 'ढैय्या की अवधियाँ (हर एक ढाई वर्ष)')}</summary><ul>${dhaiya.map((p) => `<li class="${p.end && p.end < now ? 'past' : ''}">${esc(phaseName(p.phase))}: ${p.open ? L('at birth', 'जन्म के समय') : fmtDate(p.start)} – ${p.end ? fmtDate(p.end) : '…'}</li>`).join('')}</ul></details>
  </section>`;
}

// ---------------- Ashtakavarga
function avSec(k, av) {
  const lg = k.lagna.sign;
  const hSign = (h) => (lg + h - 1) % 12;
  const lvlName = { strong: L('Strong', 'बलवान'), average: L('Average', 'औसत'), weak: L('Weak', 'कमज़ोर') };
  const cells = Array.from({ length: 12 }, (_, i) => {
    const h = i + 1, n = av.sav[hSign(h)], lv0 = savLevel(n);
    const lv = [6, 8, 12].includes(h) ? { strong: 'weak', weak: 'strong', average: 'average' }[lv0] : lv0;
    const lvTxt = [6, 8, 12].includes(h) ? { strong: L('More active', 'अधिक सक्रिय'), weak: L('Less active (good)', 'कम सक्रिय (अच्छा)'), average: L('Average', 'औसत') }[lv0] : lvlName[lv0];
    return `<div class="sav ${lv}"><span class="h">${houseNom(h)}</span><b>${n}</b><span class="lv">${lvTxt}</span><span class="t">${houseShort(h)}</span></div>`;
  }).join('');
  // The 6th, 8th and 12th (troubles, sudden events, expenses) are read the other way round,
  // so they are left out of the strongest/weakest lists; the 12th is compared with the 11th instead.
  const byPts = [1, 2, 3, 4, 5, 7, 9, 10, 11].sort((x, y) => av.sav[hSign(y)] - av.sav[hSign(x)]);
  const top = byPts.slice(0, 3), low = byPts.slice(-3).reverse();
  const inc = av.sav[hSign(11)], exp = av.sav[hSign(12)];
  const pl = (hs) => hs.map((h) => L(`${ord(h)} (${houseShort(h)}, ${av.sav[hSign(h)]})`, `${houseNom(h)} (${houseShort(h)}, ${av.sav[hSign(h)]})`)).join('; ');
  const keys = [
    L(`<b>Strongest houses:</b> ${pl(top)}. These matters come to you more easily.`, `<b>सबसे बलवान भाव:</b> ${pl(top)}। ये विषय आपको आसानी से मिलते हैं।`),
    L(`<b>Weakest houses:</b> ${pl(low)}. These matters need more effort and patience.`, `<b>सबसे कमज़ोर भाव:</b> ${pl(low)}। इन विषयों के लिए अधिक प्रयास और धैर्य चाहिए।`),
    inc > exp
      ? L(`<b>Income vs expenses:</b> the 11th house (income) has ${inc} points and the 12th (expenses) has ${exp}. Income tends to stay ahead of spending.`, `<b>आय बनाम ख़र्च:</b> ग्यारहवें भाव (आय) के ${inc} अंक और बारहवें (ख़र्च) के ${exp} अंक हैं। आय आमतौर पर ख़र्च से आगे रहती है।`)
      : L(`<b>Income vs expenses:</b> the 12th house (expenses) has ${exp} points and the 11th (income) only ${inc}. Spending can run ahead of income, so budgeting and saving need conscious effort.`, `<b>आय बनाम ख़र्च:</b> बारहवें भाव (ख़र्च) के ${exp} अंक और ग्यारहवें (आय) के केवल ${inc}। ख़र्च आय से आगे निकल सकता है, इसलिए बजट और बचत पर सजग प्रयास चाहिए।`),
  ];
  const bl = { good: L('good', 'अच्छा'), average: L('average', 'औसत'), low: L('low', 'कम') };
  const own = AV_PLANETS.map((p) => { const n = av.bav[p][k.planets[p].sign]; return `<li class="${bavLevel(n)}"><b>${pn(p)}</b>: ${L(`${n} of 8 in ${SIGNS[k.planets[p].sign]}`, `${sn(k.planets[p].sign)} में 8 में से ${n}`)} (${bl[bavLevel(n)]})</li>`; }).join('');
  const head = Array.from({ length: 12 }, (_, i) => `<th>${i + 1}<small>${esc(L(SIGNS[hSign(i + 1)].slice(0, 3), sn(hSign(i + 1))))}</small></th>`).join('');
  const rows = AV_PLANETS.map((p) => `<tr><th>${pn(p)}</th>${Array.from({ length: 12 }, (_, i) => { const s = hSign(i + 1), n = av.bav[p][s]; return `<td class="${k.planets[p].sign === s ? 'sit' : ''} b${Math.min(n, 5)}">${n}</td>`; }).join('')}</tr>`).join('');
  return `<section id="sec-av" class="card"><h2><span class="ic">🔢</span>${L('Ashtakavarga: points for each house', 'अष्टकवर्ग: हर भाव के अंक')}</h2>
    ${learn('ashtakavarga', L('What is Ashtakavarga?', 'अष्टकवर्ग क्या है?'))}
    <p class="hint">${L('Every house gets points from the seven planets and the Lagna (337 in all, average 28). <b>30 or more = Strong</b>: its matters come more easily. <b>25 to 29 = Average</b>. <b>Under 25 = Weak</b>: its matters need more effort. The 6th, 8th and 12th houses (illness, sudden events, expenses) work the other way round: fewer points there means less trouble.', 'हर भाव को सात ग्रहों और लग्न से अंक मिलते हैं (कुल 337, औसत 28)। <b>30 या अधिक = बलवान</b>: उसके विषय आसानी से मिलते हैं। <b>25 से 29 = औसत</b>। <b>25 से कम = कमज़ोर</b>: उसके विषयों के लिए अधिक प्रयास चाहिए। छठा, आठवाँ और बारहवाँ भाव (रोग, अचानक घटनाएँ, ख़र्च) उल्टा काम करते हैं: वहाँ कम अंक का अर्थ है कम परेशानी।')}</p>
    <div class="sav-grid">${cells}</div>
    <ul class="av-keys">${keys.map((x) => `<li>${x}</li>`).join('')}</ul>
    <h3 class="sub">${L('Each planet\'s own points where it sits', 'हर ग्रह के अपने अंक, जहाँ वह बैठा है')}</h3>
    <p class="hint">${L('<b>5 to 8 = good</b>: the planet delivers its results well. <b>4 = average</b>. <b>0 to 3 = low</b>: it struggles to deliver, even if it looks good otherwise.', '<b>5 से 8 = अच्छा</b>: ग्रह अपने फल अच्छे से देता है। <b>4 = औसत</b>। <b>0 से 3 = कम</b>: फल देने में संघर्ष करता है, चाहे बाकी कुंडली में अच्छा दिखे।')}</p>
    <ul class="av-own">${own}</ul>
    <details><summary>${L('Full table (Bhinnashtakavarga): points of each planet in each house', 'पूरी तालिका (भिन्नाष्टकवर्ग): हर ग्रह के हर भाव में अंक')}</summary>
      <div class="scroll"><table class="av"><thead><tr><th>${L('House', 'भाव')}</th>${head}</tr></thead><tbody>${rows}
      <tr class="tot"><th>${L('Total', 'कुल')}</th>${Array.from({ length: 12 }, (_, i) => `<td>${av.sav[hSign(i + 1)]}</td>`).join('')}</tr></tbody></table></div>
      <p class="hint">${L('A boxed number is the sign the planet sits in. Rahu and Ketu take no part in Ashtakavarga.', 'घेरे वाला अंक वह राशि है जिसमें ग्रह बैठा है। राहु-केतु अष्टकवर्ग में शामिल नहीं होते।')}</p>
    </details>
  </section>`;
}

const NAME_HI = { D1: 'राशि', D2: 'होरा', D3: 'द्रेष्काण', D4: 'चतुर्थांश', D7: 'सप्तांश', D9: 'नवांश', D10: 'दशमांश', D12: 'द्वादशांश', D16: 'षोडशांश', D20: 'विंशांश', D24: 'चतुर्विंशांश', D30: 'त्रिंशांश', D60: 'षष्ट्यंश' };
const AREA_HI = { D1: 'शरीर, संपूर्ण जीवन', D2: 'धन', D3: 'भाई-बहन, साहस', D4: 'संपत्ति, भाग्य', D7: 'संतान', D9: 'विवाह, धर्म, भीतरी बल', D10: 'करियर', D12: 'माता-पिता', D16: 'वाहन, सुख', D20: 'आध्यात्मिक प्रगति', D24: 'शिक्षा', D30: 'कष्ट, स्वास्थ्य', D60: 'पूर्वजन्म कर्म' };
function vargaSec(k) {
  const opts = Object.entries(VARGAS).map(([key, v]) => `<option value="${key}" ${key === 'D10' ? 'selected' : ''}>${key} ${L(v.name, NAME_HI[key])} — ${L(v.area, AREA_HI[key])}</option>`).join('');
  const rows = ['Lagna', ...P_ORDER].map((p) => {
    const obj = p === 'Lagna' ? k.lagna : k.planets[p];
    return `<tr><td><b>${p === 'Lagna' ? L('Lagna', 'लग्न') : pn(p)}</b></td>${Object.keys(VARGAS).map((v) => `<td>${isHi() ? sn(obj.vargas[v]) : SIGNS[obj.vargas[v]].slice(0, 3)}</td>`).join('')}</tr>`;
  }).join('');
  return `<section id="sec-vargas" class="card"><h2><span class="ic">🧩</span>${L('Divisional charts (Shodashvarga)', 'वर्ग कुंडलियाँ (षोडशवर्ग)')}</h2>
    ${learn('vargas')}
    <label>${L('Show chart', 'कुंडली दिखाएँ')} <select id="varga-pick">${opts}</select></label>
    <div class="explain-inline" id="varga-explain">${vargaText('D10')}${chartReading(k, 'D10')}</div>
    <div class="charts single"><figure id="varga-chart">${chartSvg(k, 'D10', 'D10')}</figure></div>
    <div class="scroll"><table class="vargas"><thead><tr><th></th>${Object.keys(VARGAS).map((v) => `<th>${v}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
  </section>`;
}

function confidenceCard() {
  const c = current.check, k = current.k;
  const ICON = { stable: '✅', sensitive: '⚠️', very: '❗' };
  const WORD = { stable: L('Stable', 'स्थिर'), sensitive: L('Sensitive', 'संवेदनशील'), very: L('Very sensitive', 'बहुत संवेदनशील') };
  const sgn = (i) => L(SIGNS[i], sn(i));
  const lg = k.lagna.sign, d9 = k.lagna.vargas.D9;
  const hrs = (m) => (m >= 120 ? L(`${Math.floor(m / 60)} hours`, `${Math.floor(m / 60)} घंटे`) : L(`${m} minutes`, `${m} मिनट`));
  const edge = (x) => [x.earlier.to !== null && x.earlier.min <= x.later.min ? L(`born ${x.earlier.min} minutes earlier, it would be ${sgn(x.earlier.to)}`, `${x.earlier.min} मिनट पहले जन्म होता तो ${sgn(x.earlier.to)} होता`) : '',
    x.later.to !== null && x.later.min < x.earlier.min ? L(`born ${x.later.min} minutes later, it would be ${sgn(x.later.to)}`, `${x.later.min} मिनट बाद जन्म होता तो ${sgn(x.later.to)} होता`) : ''].filter(Boolean)[0] || '';
  const L1 = c.lagna, N = c.navamsa, M = c.moon;
  const lagnaText = {
    stable: L(`Your Lagna (${sgn(lg)}) stays the same even if your birth time is off by up to ${L1.min >= 120 ? '2 hours' : `${L1.min} minutes`}. Everything based on houses (life areas, house lords, yogas) is safe from small time errors.`,
      `जन्म समय ${L1.min >= 120 ? '2 घंटे' : `${L1.min} मिनट`} तक आगे-पीछे हो तब भी आपका लग्न (${sgn(lg)}) नहीं बदलता। भावों पर आधारित सब कुछ (जीवन-क्षेत्र, भाव-स्वामी, योग) छोटी समय-त्रुटि से सुरक्षित है।`),
    sensitive: L(`Your Lagna (${sgn(lg)}) is near the edge of the sign: if you were ${edge(L1)}. An error of ${L1.min} minutes is common in recorded birth times, so confirm the time from the birth certificate or hospital record.`,
      `आपका लग्न (${sgn(lg)}) राशि की सीमा के पास है: ${edge(L1)}। लिखे गए समय में ${L1.min} मिनट की गलती आम है, इसलिए जन्म प्रमाणपत्र या अस्पताल के रिकॉर्ड से समय पक्का कर लें।`),
    very: L(`Your Lagna (${sgn(lg)}) is right at the edge of the sign: if you were ${edge(L1)}. The whole house-based reading depends on the exact minute, so please confirm the birth time before relying on it.`,
      `आपका लग्न (${sgn(lg)}) राशि की बिल्कुल सीमा पर है: ${edge(L1)}। भावों पर आधारित पूरा विश्लेषण सही मिनट पर निर्भर है, इसलिए भरोसा करने से पहले जन्म समय पक्का कर लें।`),
  }[L1.status];
  const navText = N.status === 'stable'
    ? L(`Navamsa (D9) Lagna ${sgn(d9)} stays the same for a time error up to ${N.min} minutes.`, `नवांश (D9) लग्न ${sgn(d9)} ${N.min} मिनट तक की समय-त्रुटि में नहीं बदलता।`)
    : L(`Navamsa (D9) Lagna ${sgn(d9)} changes if the time is off by ${N.min} minutes or more. This affects only the D9 (marriage and spouse) details, not the main chart.`, `नवांश (D9) लग्न ${sgn(d9)} ${N.min} मिनट या अधिक की समय-त्रुटि से बदल जाता है। इसका असर केवल D9 (विवाह और जीवनसाथी) के विवरण पर है, मुख्य कुंडली पर नहीं।`);
  const moonText = M.status === 'stable'
    ? L(`Birth nakshatra and dasha dates stay the same for a time error up to ${hrs(M.min)}.`, `जन्म नक्षत्र और दशा की तिथियाँ ${hrs(M.min)} तक की समय-त्रुटि में नहीं बदलतीं।`)
    : L(`The Moon is near the edge of its nakshatra: a time error over ${hrs(M.min)} changes the birth nakshatra and all dasha dates.`, `चंद्रमा अपने नक्षत्र की सीमा के पास है: ${hrs(M.min)} से अधिक की समय-त्रुटि जन्म नक्षत्र और दशा की सभी तिथियाँ बदल देगी।`);
  const row = (st, title, text) => `<li class="${st}"><span class="st">${ICON[st]} ${WORD[st]}</span><b>${title}:</b> ${text}</li>`;
  // Link to the neighbouring Lagna's chart when the Lagna is not stable.
  let other = '';
  if (L1.status !== 'stable') {
    const side = L1.earlier.min <= L1.later.min ? L1.earlier : L1.later, dir = side === L1.earlier ? -1 : 1;
    const f = formValues(), [hh, mm, ss] = f.time.split(':').map(Number);
    const dt = new Date(Date.UTC(...f.date.split('-').map((x, i) => +x - (i === 1 ? 1 : 0)), hh, mm, ss || 0) + dir * (side.min + 2) * 60000);
    const p = new URLSearchParams({ ...f, date: dt.toISOString().slice(0, 10), time: dt.toISOString().slice(11, 19), name: `${f.name} (${SIGNS[side.to]})` });
    other = `<p><a class="btn-ghost" href="#${p}" target="_blank" rel="noopener">${L(`See the ${SIGNS[side.to]} Lagna chart (time ${dir < 0 ? '−' : '+'}${side.min + 2} min) to compare`, `तुलना के लिए ${sn(side.to)} लग्न की कुंडली देखें (समय ${dir < 0 ? '−' : '+'}${side.min + 2} मिनट)`)}</a></p>`;
  }
  return `<div class="confidence ${L1.status}">
    <h3>🕰️ ${L('Birth-time check', 'जन्म-समय जाँच')}</h3>
    <p>${L('The planet calculations are exact (checked against Swiss Ephemeris), but a chart is only as accurate as the birth time typed in. This check shows how much that time can be wrong before your chart changes:', 'ग्रहों की गणना सटीक है (स्विस एफ़ेमेरिस से जाँची गई), पर कुंडली उतनी ही सही होती है जितना भरा गया जन्म समय। यह जाँच दिखाती है कि कुंडली बदलने से पहले वह समय कितना गलत हो सकता है:')}</p>
    <ul class="checks">
      ${row(L1.status, L('Lagna', 'लग्न'), lagnaText)}
      ${row(N.status, L('Navamsa', 'नवांश'), navText)}
      ${row(M.status, L('Nakshatra and dasha', 'नक्षत्र और दशा'), moonText)}
    </ul>
    ${other}
    <p class="hint">${L('<b>Stable</b> = a time error of 10 to 20 minutes would not change it. <b>Sensitive</b> = a few minutes\' error could change it. This checks only the birth time; the interpretations themselves are traditional Jyotish guidance, not certainties.', '<b>स्थिर</b> = 10 से 20 मिनट की समय-त्रुटि से भी नहीं बदलेगा। <b>संवेदनशील</b> = कुछ मिनट की गलती से बदल सकता है। यह केवल जन्म समय की जाँच है; फल-कथन स्वयं पारंपरिक ज्योतिषीय मार्गदर्शन हैं, निश्चितता नहीं।')} ${learn('confidence', L('More', 'और जानें'))}</p>
  </div>`;
}

function tutorialsSec() {
  const T = (id, title, body) => `<details class="tut" id="tut-${id}"><summary>${title}</summary><div>${body}</div></details>`;
  const north = L('<b>North Indian style:</b> the top centre diamond is the 1st house (Lagna); houses run anti-clockwise. The small number in each house is the sign (1 = Aries, 2 = Taurus ... 12 = Pisces). Planet short names: Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu; the number after it is its degree. ℞ = retrograde.', '<b>उत्तर भारतीय शैली:</b> ऊपर बीच का हीरा पहला भाव (लग्न) है; भाव उल्टी घड़ी की दिशा में चलते हैं। हर भाव में छोटी संख्या राशि है (1 = मेष, 2 = वृषभ ... 12 = मीन)। ग्रहों के छोटे नाम: सू सूर्य, चं चंद्र, मं मंगल, बु बुध, गु गुरु, शु शुक्र, श शनि, रा राहु, के केतु; उसके बाद की संख्या अंश है। ℞ = वक्री।');
  const south = L('<b>South Indian style:</b> each box is a fixed sign, starting with Aries (Mesha) second from the top-left and going clockwise. The box with the diagonal line is your Lagna (1st house).', '<b>दक्षिण भारतीय शैली:</b> हर खाना एक निश्चित राशि है, ऊपर बाएँ से दूसरा खाना मेष है और राशियाँ घड़ी की दिशा में चलती हैं। तिरछी रेखा वाला खाना आपका लग्न (पहला भाव) है।');
  return `<section id="sec-learn" class="card"><h2><span class="ic">📖</span>${L('Tutorials: Jyotish in simple words', 'सीखें: ज्योतिष सरल शब्दों में')}</h2>
    <p class="hint">${L('Tap a topic to open it. Every "ℹ️" link in the report brings you to the matching topic here.', 'कोई विषय खोलने के लिए उस पर टैप करें। रिपोर्ट का हर "ℹ️" लिंक आपको यहीं उसके विषय पर लाता है।')}</p>
    <h3 class="sub">${L('Reading the charts', 'कुंडली पढ़ना')}</h3>
    ${T('charts', L('What is a kundli?', 'कुंडली क्या है?'), section('charts'))}
    ${T('style', L('Chart boxes and planet short names', 'कुंडली के खाने और ग्रहों के छोटे नाम'), `<p>${north}</p><p>${south}</p>`)}
    ${T('chart-D1', L('How to read the Lagna chart (D1)', 'लग्न कुंडली (D1) कैसे पढ़ें'), chartText('D1'))}
    ${T('chart-D9', L('How to read the Navamsa (D9)', 'नवांश (D9) कैसे पढ़ें'), chartText('D9'))}
    ${T('chart-Moon', L('How to read the Moon chart', 'चंद्र कुंडली कैसे पढ़ें'), chartText('Moon'))}
    ${T('vargas', L('What are divisional charts?', 'वर्ग कुंडलियाँ क्या हैं?'), section('vargas'))}
    <h3 class="sub">${L('Planets and houses', 'ग्रह और भाव')}</h3>
    ${T('king', L('The King of your chart (Lagna lord)', 'आपकी कुंडली का राजा (लग्नेश)'), section('king'))}
    ${T('planets', L('Planet table and strength score', 'ग्रह तालिका और बल अंक'), section('planets'))}
    ${T('shadbala', L('Shadbala (six-fold strength)', 'षड्बल (छह प्रकार का बल)'), section('shadbala'))}
    ${T('nature', L('Good planets and troublemakers (benefic and malefic)', 'शुभ और कष्टकारी ग्रह (कार्यात्मक शुभ-अशुभ)'), section('nature'))}
    ${T('effects', L('How a planet acts in a house', 'ग्रह किसी भाव में कैसे फल देता है'), section('effects'))}
    ${T('relations', L('Conjunctions and aspects', 'युति और दृष्टि'), section('relations'))}
    ${T('houses', L('The 12 houses', '12 भाव'), section('houses'))}
    <h3 class="sub">${L('Reading your results', 'अपने फल पढ़ना')}</h3>
    ${T('life', L('Life areas, scores and signals', 'जीवन-क्षेत्र, अंक और संकेत'), section('life'))}
    ${T('health', L('How health is read', 'स्वास्थ्य कैसे देखा जाता है'), section('health'))}
    ${T('confidence', L('Birth-time check', 'जन्म-समय जाँच'), section('confidence'))}
    ${T('dasha', L('Mahadasha and Antardasha', 'महादशा और अंतर्दशा'), `<p>${section('dasha')}</p><p>${dashaShort()}</p>`)}
    ${T('dashaRead', L('How each dasha period is explained', 'हर दशा अवधि कैसे समझाई जाती है'), section('dashaRead'))}
    ${T('gochar', L('Gochar (transits)', 'गोचर'), section('gochar'))}
    ${T('saturn', L('Sade Sati and Dhaiya', 'साढ़े साती और ढैय्या'), section('saturn'))}
    ${T('ashtakavarga', L('Ashtakavarga (points for each house)', 'अष्टकवर्ग (हर भाव के अंक)'), section('ashtakavarga'))}
    ${T('doshas', L('What is a dosha?', 'दोष क्या है?'), section('doshas'))}
    ${T('shaap', L('What is a shaap (curse)?', 'शाप क्या है?'), section('shaap'))}
    ${T('yogas', L('What is a yoga?', 'योग क्या है?'), section('yogas'))}
    ${T('karma', L('Past-life karma in the chart', 'कुंडली में पूर्वजन्म का कर्म'), section('karma'))}
    ${T('remedies', L('How remedies work', 'उपाय कैसे काम करते हैं'), section('remedies'))}
    ${T('gems', L('How gemstones are chosen', 'रत्न कैसे चुने जाते हैं'), section('gems'))}
    ${T('ask', L('How Ask answers are worked out', 'पूछें के उत्तर कैसे निकाले जाते हैं'), section('ask'))}
    <h3 class="sub">${L('Jyotish words in simple language', 'ज्योतिष के शब्द सरल भाषा में')}</h3>
    <dl class="glossary">${glossary().map(([term, def]) => `<dt>${term}</dt><dd>${def}</dd>`).join('')}</dl>
  </section>`;
}

// ---------------- Startup
applyLang();
if (location.hash.length > 1) {
  const params = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  if (params.date) { fillForm(params); form.requestSubmit(); }
}
