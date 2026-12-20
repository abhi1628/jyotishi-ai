// Gemstone plan for a chart, following the classical "textbook stones":
//   Lagna lord (life stone), 5th lord (punya stone), 9th lord (bhagya / luck stone) and the
//   Yogakaraka. A stone strengthens its planet, so it is only for planets that are good for
//   the Lagna. Each stone gets one verdict, said in plain words:
//   recommended | optional (planet already strong) | caution (a reason to test first) | avoid.
import { L, pn, ord, house, list } from './i18n.js';
import { remedyOf } from './analysis.js';
import { SIGN_LORD, FRIENDS, COMBUST_ORB } from './data.js';
import { angDiff } from './astro.js';
import { houseShort } from './explain.js';

const GOOD = ['Benefic', 'Yogakaraka'];
const ROLE = {
  yogakaraka: () => L('your Yogakaraka, the best planet for your Lagna (owns a kendra and a trikona)', 'आपके योगकारक, आपके लग्न के लिए सबसे शुभ ग्रह (केंद्र और त्रिकोण दोनों के स्वामी)'),
  lagna: () => L('your Lagna lord (body, health, confidence): its stone is the "life stone"', 'आपके लग्नेश (शरीर, स्वास्थ्य, आत्मविश्वास): इसका रत्न "जीवन रत्न" है'),
  ninth: () => L('your 9th lord (luck, father, dharma): its stone is the "luck stone" (bhagya ratna)', 'आपके नवमेश (भाग्य, पिता, धर्म): इसका रत्न "भाग्य रत्न" है'),
  fifth: () => L('your 5th lord (intelligence, children, past-life merit): its stone is the "punya stone"', 'आपके पंचमेश (बुद्धि, संतान, पूर्व पुण्य): इसका रत्न "पुण्य रत्न" है'),
};
const ORDER = ['yogakaraka', 'lagna', 'ninth', 'fifth'];
const gemName = (p) => remedyOf(p).gem.split(':')[0];

export function gemPlan(k, a, age) {
  const lg = k.lagna.sign;
  const lord = (h) => SIGN_LORD[(lg + h - 1) % 12];
  const roles = {};
  const add = (p, r) => { (roles[p] = roles[p] || []).push(r); };
  const yk = Object.keys(a.fn).find((p) => a.fn[p].yogakaraka);
  if (yk) add(yk, 'yogakaraka');
  add(lord(1), 'lagna'); add(lord(9), 'ninth'); add(lord(5), 'fifth');
  const planets = Object.keys(roles).sort((x, y) => Math.min(...roles[x].map((r) => ORDER.indexOf(r))) - Math.min(...roles[y].map((r) => ORDER.indexOf(r))));

  const stones = planets.map((p) => {
    const P = k.planets[p], st = a.strength[p], sb = a.shadbala && a.shadbala[p];
    const nature = a.fn[p].nature, owns = a.fn[p].owns || [];
    const isLagnaLord = roles[p].includes('lagna');
    const cautions = [];
    // The Lagna lord is always treated as good, whatever else it owns (BPHS 34). The 12th
    // lordship does not spoil a trikona lord (lords of the 2nd and 12th give results by
    // association), but the 6th and 8th do.
    const badOwn = isLagnaLord ? [] : owns.filter((h) => [6, 8].includes(h));
    if (badOwn.length) cautions.push(L(`${p} also owns your ${list(badOwn.map(ord))} house (${badOwn.map(houseShort).join('; ')}), so a stone would also strengthen those matters`, `${pn(p)} आपके ${list(badOwn.map(ord))} भाव (${badOwn.map(houseShort).join('; ')}) के भी स्वामी हैं, इसलिए रत्न उन विषयों को भी बढ़ाएगा`));
    if (!GOOD.includes(nature) && !isLagnaLord) cautions.push(L(`overall ${p} is only neutral for your Lagna`, `कुल मिलाकर ${pn(p)} आपके लग्न के लिए केवल सम हैं`));
    if ([6, 8, 12].includes(P.house)) cautions.push(L(`${p} sits in your ${ord(P.house)} house (${houseShort(P.house)})`, `${pn(p)} आपके ${house(P.house)} (${houseShort(P.house)}) में बैठे हैं`));
    if (COMBUST_ORB[p]) {
      const d = Math.abs(angDiff(k.planets.Sun.lon, P.lon));
      if (d < COMBUST_ORB[p] / 2) cautions.push(L(`${p} is deeply combust (${d.toFixed(1)}° from the Sun)`, `${pn(p)} गहरे अस्त हैं (सूर्य से ${d.toFixed(1)}°)`));
    }
    if (st.dignity === 'Debilitated' && !st.neechaBhanga) cautions.push(L(`${p} is debilitated`, `${pn(p)} नीच के हैं`));
    const pct = sb ? Math.round(sb.ratio * 100) : null;
    const strong = st.label === 'Strong' && (!sb || sb.ratio >= 1.2);
    const weak = st.label === 'Weak' || (sb && sb.ratio < 0.85);
    let verdict = cautions.length ? 'caution' : strong ? 'optional' : 'recommended';
    if (nature === 'Malefic' && !isLagnaLord) verdict = 'avoid';
    const strengthText = strong
      ? L(`${p} is already strong (strength ${st.score}/100${pct ? `, Shadbala ${pct}%` : ''}), so the stone is <b>not needed</b> to fix a weakness. It is optional: some astrologers still advise it to get even more of ${p}'s good results.`, `${pn(p)} पहले से बलवान हैं (बल ${st.score}/100${pct ? `, षड्बल ${pct}%` : ''}), इसलिए किसी कमज़ोरी को ठीक करने के लिए रत्न <b>ज़रूरी नहीं</b>। यह वैकल्पिक है: कुछ ज्योतिषी ${pn(p)} के शुभ फल और बढ़ाने के लिए फिर भी इसकी सलाह देते हैं।`)
      : weak
      ? L(`${p} is weak (strength ${st.score}/100${pct ? `, Shadbala ${pct}%` : ''}), so its stone helps most.`, `${pn(p)} कमज़ोर हैं (बल ${st.score}/100${pct ? `, षड्बल ${pct}%` : ''}), इसलिए इसका रत्न सबसे अधिक मदद करता है।`)
      : L(`${p} has moderate strength (${st.score}/100${pct ? `, Shadbala ${pct}%` : ''}), so its stone helps it give fuller results.`, `${pn(p)} मध्यम बल के हैं (${st.score}/100${pct ? `, षड्बल ${pct}%` : ''}), इसलिए इसका रत्न पूरे फल देने में मदद करता है।`);
    return { planet: p, roles: roles[p], nature, verdict, cautions, strengthText, ...remedyOf(p), gemName: gemName(p) };
  });

  // Main stone: the first usable one in the classical order.
  const main = stones.find((s) => s.verdict === 'recommended') || stones.find((s) => s.verdict === 'optional') || null;
  if (main) main.main = true;

  // Stones of planets that are natural enemies should not be worn together.
  const usable = stones.filter((s) => s.verdict !== 'avoid');
  const conflicts = [];
  for (let i = 0; i < usable.length; i++) for (let j = i + 1; j < usable.length; j++) {
    const [x, y] = [usable[i].planet, usable[j].planet];
    if (FRIENDS[x].e.includes(y) || FRIENDS[y].e.includes(x)) conflicts.push([x, y]);
  }
  return { child: age < 12, stones, main: main ? main.planet : null, conflicts, roleText: (r) => ROLE[r]() };
}

// One plain sentence for a planet's stone, used on the remedy cards.
export function gemLine(plan, p, nature) {
  if (plan.child) return L('No gemstone for a child under 12; mantra and daan done by the parents are enough.', '12 वर्ष से कम उम्र के बच्चे को रत्न न पहनाएँ; माता-पिता द्वारा मंत्र और दान पर्याप्त हैं।');
  const s = plan.stones.find((x) => x.planet === p);
  const g = gemName(p);
  if (s) return {
    recommended: L(`${g} is recommended for ${p}: see "Your gemstones" at the top of this tab for how to wear it.`, `${pn(p)} के लिए ${g} की सलाह है: पहनने का तरीका इस टैब में ऊपर "आपके रत्न" में देखें।`),
    optional: L(`${g} is optional for ${p}: it is already strong. See "Your gemstones" at the top of this tab.`, `${pn(p)} के लिए ${g} वैकल्पिक है: वे पहले से बलवान हैं। इस टैब में ऊपर "आपके रत्न" देखें।`),
    caution: L(`${g} for ${p} needs caution: see the reasons in "Your gemstones" at the top of this tab.`, `${pn(p)} के लिए ${g} सावधानी से: कारण इस टैब में ऊपर "आपके रत्न" में देखें।`),
    avoid: L(`Do NOT wear ${g} for ${p}: see "Your gemstones" at the top of this tab.`, `${pn(p)} के लिए ${g} न पहनें: इस टैब में ऊपर "आपके रत्न" देखें।`),
  }[s.verdict];
  if (nature === 'Neutral') return L(`A gemstone is not needed for ${p}: it is neutral for your ascendant, so mantra, daan and lifestyle remedies are enough.`, `${pn(p)} के लिए रत्न की ज़रूरत नहीं: आपके लग्न के लिए यह सम ग्रह है, इसलिए मंत्र, दान और जीवनशैली के उपाय पर्याप्त हैं।`);
  const mixed = nature === 'Mixed';
  return L(`Do NOT wear ${g} for ${p}: it is ${mixed ? 'mixed' : 'a troublemaker'} for your ascendant and a gemstone would amplify its negative side. Rely on mantra, daan and lifestyle remedies instead.`, `${pn(p)} के लिए ${g} न पहनें: आपके लग्न के लिए यह ${mixed ? 'मिश्रित' : 'कष्टकारी'} ग्रह है और रत्न इसके नकारात्मक पक्ष को बढ़ा देगा। इसके बजाय मंत्र, दान और जीवनशैली के उपाय करें।`);
}
