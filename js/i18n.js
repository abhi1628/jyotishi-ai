// Language support (English / Hindi). The reading is generated in the
// current language, so switching language re-computes the report.
import { SIGNS, NAKSHATRAS } from './data.js';

let LANG = (typeof localStorage !== 'undefined' && localStorage.getItem('jyotishi-ai.lang')) || 'en';
export function setLang(l) { LANG = l === 'hi' ? 'hi' : 'en'; try { localStorage.setItem('jyotishi-ai.lang', LANG); } catch { /* ignore */ } }
export function getLang() { return LANG; }
export const isHi = () => LANG === 'hi';
// Pick the English or Hindi version of a text.
export const L = (en, hi) => (LANG === 'hi' && hi != null ? hi : en);

export const PLANET_HI = { Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु', Lagna: 'लग्न' };
export const SIGN_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
export const NAK_HI = ['अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा', 'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल', 'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वा भाद्रपद', 'उत्तरा भाद्रपद', 'रेवती'];

export const pn = (p) => L(p, PLANET_HI[p] || p);                 // planet name
export const sn = (i) => L(SIGNS[i], SIGN_HI[i]);                  // sign name
export const nk = (name) => { const i = NAKSHATRAS.findIndex((n) => n.name === name); return L(name, i >= 0 ? NAK_HI[i] : name); };
const enOrd = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th');
const HI_ORD = ['पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें'];
export const ord = (n) => L(enOrd(n), HI_ORD[n - 1] || `${n}वें`);   // "7th" / "सातवें"
export const house = (n) => L(`${enOrd(n)} house`, `${HI_ORD[n - 1] || n + 'वें'} भाव`);
export const pl = (arr) => arr.map(pn);
export function list(arr) {
  if (arr.length <= 1) return arr.join('');
  return arr.slice(0, -1).join(', ') + L(' and ', ' और ') + arr[arr.length - 1];
}

// Translations of fixed labels used as values inside the analysis.
const TERMS = {
  Exalted: 'उच्च', Debilitated: 'नीच', Moolatrikona: 'मूलत्रिकोण', 'Own sign': 'स्वराशि', 'Friendly sign': 'मित्र राशि', 'Enemy sign': 'शत्रु राशि', 'Neutral sign': 'सम राशि',
  Strong: 'बलवान', Moderate: 'मध्यम', Weak: 'निर्बल',
  Benefic: 'शुभ', Malefic: 'अशुभ', Neutral: 'सम', Yogakaraka: 'योगकारक', Mixed: 'मिश्रित',
  'Well supported': 'अच्छा समर्थन', 'Needs care': 'ध्यान चाहिए',
  High: 'उच्च', Medium: 'मध्यम', Mild: 'हल्का', Low: 'कम', 'Low (cancelled)': 'कम (भंग)', Full: 'पूर्ण', Partial: 'आंशिक', Present: 'उपस्थित', 'Not present': 'नहीं है',
  'Strong indication': 'प्रबल संकेत', 'Clear indication': 'स्पष्ट संकेत', 'Mild indication': 'हल्का संकेत',
  'Excellent promise': 'उत्तम संभावना', 'Good promise': 'अच्छी संभावना', 'Average, effort-based': 'औसत, परिश्रम से', 'Needs support': 'सहारे की ज़रूरत',
  'Strong foreign yoga': 'प्रबल विदेश योग', 'Foreign travel likely': 'विदेश यात्रा संभव', 'Mostly rooted at home': 'अधिकतर अपने देश में', 'Deeply spiritual chart': 'गहरी आध्यात्मिक कुंडली', 'Spiritual inclination': 'आध्यात्मिक झुकाव', 'Worldly focus, spirituality grows with age': 'सांसारिक ध्यान, उम्र के साथ आध्यात्म बढ़ता है',
};
export const tv = (v) => L(v, TERMS[v] || v);                      // translate a value label

// Dates
export const fmtDate = (d) => d.toLocaleDateString(LANG === 'hi' ? 'hi-IN' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

// User interface strings
const UI = {
  tagline: ['Your complete Vedic Kundli: planets, doshas, karma, marriage, wealth, career, timing and remedies', 'आपकी संपूर्ण वैदिक कुंडली: ग्रह, दोष, कर्म, विवाह, धन, करियर, समय और उपाय'],
  pill1: ['Lahiri sidereal', 'लाहिड़ी अयनांश'], pill2: ['Verified against Swiss Ephemeris', 'स्विस एफ़ेमेरिस से जाँची गई'], pill3: ['Historical time zones', 'ऐतिहासिक समय-क्षेत्र'], pill4: ['100% private, in your browser', '100% निजी, आपके ब्राउज़र में'],
  formTitle: ['Enter birth details', 'जन्म विवरण भरें'],
  name: ['Name', 'नाम'], namePh: ['Full name', 'पूरा नाम'], gender: ['Gender', 'लिंग'], gNone: ['Prefer not to say', 'नहीं बताना'], gMale: ['Male', 'पुरुष'], gFemale: ['Female', 'स्त्री'], gOther: ['Other', 'अन्य'],
  date: ['Date of birth', 'जन्म तिथि'], time: ['Time of birth', 'जन्म समय'], place: ['Place of birth', 'जन्म स्थान'], placePh: ['Start typing a city, e.g. Varanasi', 'शहर का नाम लिखें, जैसे Varanasi'],
  placeHint: ['Type your birth town and pick it from the list. Coordinates and the historical time zone (including India\'s 1942–45 war time) are filled in automatically.', 'अपना जन्म स्थान लिखें और सूची से चुनें। अक्षांश, देशांतर और उस समय का समय-क्षेत्र (1942–45 का युद्धकालीन समय भी) अपने आप भर जाएगा।'],
  advanced: ['Advanced settings', 'उन्नत सेटिंग'], advancedSub: ['(auto-filled, change only if needed)', '(अपने आप भरी जाती है, ज़रूरत हो तभी बदलें)'],
  lat: ['Latitude', 'अक्षांश'], lon: ['Longitude', 'देशांतर'], tz: ['Time zone', 'समय-क्षेत्र'], offset: ['UTC offset override', 'UTC अंतर (बदलना हो तो)'], offsetPh: ['leave empty for automatic', 'खाली छोड़ें = अपने आप'],
  advHint: ['Use these if your village is not in the list (copy coordinates from Google Maps), or if your birth time was recorded in a different time standard. Example: for a 1942–45 Indian birth noted in normal IST, type +05:30 as the UTC offset.', 'इनका उपयोग तब करें जब आपका गाँव सूची में न हो (Google Maps से अक्षांश-देशांतर लें), या जन्म समय किसी अलग मानक समय में लिखा गया हो। उदाहरण: 1942–45 में भारत में जन्म और समय सामान्य IST में लिखा हो, तो UTC अंतर में +05:30 लिखें।'],
  node: ['Rahu / Ketu calculation', 'राहु / केतु की गणना'], nodeMean: ['Mean node (default, used by AstroSage and most panchangs)', 'मध्यम राहु (डिफ़ॉल्ट, AstroSage और अधिकतर पंचांगों में)'], nodeTrue: ['True node (actual, slightly wobbling position)', 'स्पष्ट राहु (वास्तविक, थोड़ा डगमगाता स्थान)'],
  nodeHint: ['Rahu and Ketu are not physical planets but the two points where the Moon\'s path crosses the Sun\'s path. The <b>mean</b> node is a smoothed average and is the traditional choice in Indian astrology; the <b>true</b> node is the exact position at that moment. They differ by up to about 1.5°, which only matters when Rahu or Ketu is near the edge of a sign or nakshatra.', 'राहु और केतु भौतिक ग्रह नहीं हैं, बल्कि वे दो बिंदु हैं जहाँ चंद्रमा का मार्ग सूर्य के मार्ग को काटता है। <b>मध्यम</b> राहु औसत स्थिति है और भारतीय ज्योतिष में परंपरागत रूप से यही ली जाती है; <b>स्पष्ट</b> राहु उस क्षण की सटीक स्थिति है। दोनों में अधिकतम लगभग 1.5° का अंतर होता है, जो तभी मायने रखता है जब राहु-केतु किसी राशि या नक्षत्र की सीमा के पास हों।'],
  generate: ['Generate Kundli', 'कुंडली बनाएँ'], saved: ['Saved on this device', 'इस डिवाइस पर सहेजी गई'], clear: ['Clear', 'हटाएँ'],
  footer1: ['Positions from <a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a>, tested to agree with Swiss Ephemeris within about 10 arc-seconds (1900–2050). Lahiri (Chitrapaksha) ayanamsa, mean or true Rahu/Ketu, whole-sign houses (Parashari). Geocoding by Open-Meteo / OpenStreetMap. No birth data leaves your browser; only the place name you type is sent to the geocoder. <a href="https://github.com/abhi1628/jyotishi-ai">Source on GitHub</a>.', 'ग्रह-स्थिति <a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a> से, जो स्विस एफ़ेमेरिस से लगभग 10 विकला (1900–2050) तक मेल खाती है। लाहिड़ी (चित्रापक्ष) अयनांश, मध्यम या स्पष्ट राहु-केतु, संपूर्ण-राशि भाव (पाराशरी)। स्थान खोज Open-Meteo / OpenStreetMap से। आपका जन्म विवरण कहीं नहीं भेजा जाता; केवल लिखा गया स्थान का नाम खोज के लिए जाता है। <a href="https://github.com/abhi1628/jyotishi-ai">GitHub पर सोर्स</a>।'],
  copyright: ['© 2026 Abhishek Singh. Open source under the <a href="https://github.com/abhi1628/jyotishi-ai/blob/main/LICENSE">MIT License</a>.', '© 2026 अभिषेक सिंह। <a href="https://github.com/abhi1628/jyotishi-ai/blob/main/LICENSE">MIT लाइसेंस</a> के अंतर्गत ओपन सोर्स।'],
  footer2: ['Astrology is a traditional system of interpretation, not a science. Use this for reflection; consult a qualified astrologer before wearing gemstones or making major decisions.', 'ज्योतिष एक पारंपरिक व्याख्या-पद्धति है, विज्ञान नहीं। इसे आत्म-चिंतन के लिए उपयोग करें; रत्न पहनने या बड़े निर्णय से पहले योग्य ज्योतिषी से सलाह लें।'],
  langBtn: ['हिन्दी', 'English'],
};
export const t = (key) => { const v = UI[key]; return v ? L(v[0], v[1]) : key; };

// Apply UI strings to elements carrying data-i18n / data-i18n-ph attributes.
export function applyStatic(root = document) {
  document.documentElement.lang = LANG === 'hi' ? 'hi' : 'en';
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
}
