// What a Mahadasha, Antardasha or Pratyantar suggests for THIS chart, and why.
// Classical basis: a period gives the results of the houses its lord occupies and owns,
// coloured by the lord's functional nature for the Lagna and its strength (BPHS ch. 47-51);
// an Antardasha works well when its lord sits in a kendra, trikona, 3rd or 11th from the
// Mahadasha lord, and gives friction from the 6th, 8th or 12th.
import { L, pn, ord, house, houseNom, list } from './i18n.js';
import { houseShort } from './explain.js';
import { relPos } from './gochar.js';

const GOOD = ['Benefic', 'Yogakaraka'];
const BAD = ['Malefic'];
const kind = (a, p) => (GOOD.includes(a.fn[p].nature) ? 'good' : BAD.includes(a.fn[p].nature) ? 'bad' : 'neutral');

// Houses a planet's period activates: where it sits first, then what it owns.
export function periodHouses(k, a, p) {
  const sits = k.planets[p].house;
  return [...new Set([sits, ...(a.fn[p].owns || [])])];
}

function whereLine(k, a, p) {
  const sits = k.planets[p].house, owns = a.fn[p].owns || [];
  if (!owns.length) {
    const d = a.fn[p].dispositor;
    return L(`${p} sits in your ${ord(sits)} house and acts like ${d}, the owner of the sign it is in.`,
      `${pn(p)} आपके ${house(sits)} में हैं और उस राशि के स्वामी ${pn(d)} जैसा फल देते हैं।`);
  }
  return L(`${p} sits in your ${ord(sits)} house and owns your ${list(owns.map(ord))} house${owns.length > 1 ? 's' : ''}.`,
    `${pn(p)} आपके ${house(sits)} में हैं और ${list(owns.map(ord))} भाव के स्वामी हैं।`);
}

const topicLine = (hs) => hs.map((h) => L(`${houseShort(h)} (${ord(h)})`, `${houseShort(h)} (${houseNom(h)})`)).join('; ');

// Plain outcome by functional nature x strength.
function outcome(a, p) {
  const n = kind(a, p), s = a.strength[p].label;
  const P = pn(p);
  if (n === 'good' && s === 'Strong') return L(`${p} is good for you and strong in your chart, so expect these matters to grow and go well. A good time to push forward.`, `${P} आपके लिए शुभ और आपकी कुंडली में बलवान हैं, इसलिए ये मामले बढ़ेंगे और अच्छे चलेंगे। आगे बढ़ने का अच्छा समय।`);
  if (n === 'good' && s === 'Moderate') return L(`${p} is good for you and of average strength, so these matters improve steadily with your effort.`, `${P} आपके लिए शुभ और औसत बल के हैं, इसलिए ये मामले आपकी मेहनत से लगातार सुधरते हैं।`);
  if (n === 'good') return L(`${p} is good for you but weak in your chart, so the promise is good but results come slowly or smaller. Strengthening ${p} (see Remedies) helps.`, `${P} आपके लिए शुभ हैं पर आपकी कुंडली में कमज़ोर, इसलिए वादा अच्छा है पर फल धीरे या कम मिलते हैं। ${P} को मज़बूत करना (उपाय देखें) मदद करता है।`);
  if (n === 'bad' && s === 'Strong') return L(`${p} is a troublemaker for you but strong, so things do get done, though with stress, competition or hard work along the way.`, `${P} आपके लिए कष्टकारी हैं पर बलवान, इसलिए काम होते हैं, पर तनाव, प्रतिस्पर्धा या कड़ी मेहनत के साथ।`);
  if (n === 'bad') return L(`${p} is a troublemaker for you and not strong, so expect obstacles and delays in these matters. Patience, discipline and calming remedies for ${p} help.`, `${P} आपके लिए कष्टकारी हैं और बलवान नहीं, इसलिए इन मामलों में बाधाएँ और देरी की संभावना है। धैर्य, अनुशासन और ${P} के शांति उपाय मदद करते हैं।`);
  const sw = { Strong: L('strong', 'बलवान'), Moderate: L('of average strength', 'औसत बल के'), Weak: L('weak', 'कमज़ोर') }[s];
  return L(`${p} is neutral or mixed for you and ${sw}, so results follow the houses above: good where those houses are well supported, harder where they are not.`, `${P} आपके लिए सम या मिश्रित और ${sw} हैं, इसलिए फल ऊपर के भावों पर निर्भर हैं: जहाँ वे भाव मज़बूत हैं वहाँ अच्छे, जहाँ नहीं वहाँ कठिन।`);
}

// Mahadasha: { tone: 'good'|'bad'|'neutral', text }
export function mahaMeaning(k, a, p) {
  const hs = periodHouses(k, a, p);
  const text = `${whereLine(k, a, p)} ${L('So this period brings up', 'इसलिए यह अवधि इन विषयों को आगे लाती है')}: ${topicLine(hs)}${L('.', '।')} ${outcome(a, p)}`;
  return { tone: kind(a, p), text };
}

// How the Antardasha lord sits from the Mahadasha lord.
export function antarRelation(k, m, s) {
  if (m === s) return 'same';
  const r = relPos(k, m, s);
  return [6, 8, 12].includes(r) ? 'friction' : r === 2 ? 'mixed' : 'smooth';
}

export function antarMeaning(k, a, m, s) {
  const hs = periodHouses(k, a, s);
  const rel = antarRelation(k, m, s);
  const r = relPos(k, m, s);
  const relText = {
    same: L(`This is ${m}'s own sub-period, so ${m}'s themes are at their strongest.`, `यह ${pn(m)} की अपनी उप-अवधि है, इसलिए ${pn(m)} के विषय सबसे प्रबल रहते हैं।`),
    smooth: L(`${s} is ${ord(r)} from ${m} in your chart, a supportive position, so the two work together and these months run smoother.`, `आपकी कुंडली में ${pn(s)}, ${pn(m)} से ${ord(r)} स्थान पर हैं, जो सहायक स्थिति है, इसलिए दोनों साथ काम करते हैं और ये महीने आसान चलते हैं।`),
    mixed: L(`${s} is 2nd from ${m}, a neutral position: results are mixed and depend on effort.`, `${pn(s)}, ${pn(m)} से दूसरे स्थान पर हैं, जो सम स्थिति है: फल मिले-जुले और मेहनत पर निर्भर।`),
    friction: L(`${s} is ${ord(r)} from ${m} in your chart, a difficult (6-8-12) position, so the two pull in different directions: expect some friction, delays or extra expenses in these months.`, `आपकी कुंडली में ${pn(s)}, ${pn(m)} से ${ord(r)} स्थान पर हैं, जो कठिन (6-8-12) स्थिति है, इसलिए दोनों अलग दिशाओं में खींचते हैं: इन महीनों में कुछ टकराव, देरी या अतिरिक्त ख़र्च संभव।`),
  }[rel];
  const nat = { good: L(`${s} is good for you.`, `${pn(s)} आपके लिए शुभ हैं।`), bad: L(`${s} is a troublemaker for you.`, `${pn(s)} आपके लिए कष्टकारी हैं।`), neutral: L(`${s} is neutral or mixed for you.`, `${pn(s)} आपके लिए सम या मिश्रित हैं।`) }[kind(a, s)];
  const tone = rel === 'friction' || (kind(a, s) === 'bad' && rel !== 'smooth') ? 'bad' : rel === 'smooth' && kind(a, s) === 'good' ? 'good' : 'neutral';
  return { tone, rel, text: `${L('Matters that come up', 'सामने आने वाले विषय')}: ${topicLine(hs)}${L('.', '।')} ${nat} ${relText}` };
}

// Pratyantar: a few weeks; one short line on what it touches.
export function pratyMeaning(k, a, p) {
  const h = k.planets[p].house;
  return L(`${houseShort(h)} (${p} in your ${ord(h)} house)`, `${houseShort(h)} (${pn(p)} आपके ${house(h)} में)`);
}
