<div align="center">

# 🪔 Jyotishi AI

**A complete Vedic Kundli and life reading that runs entirely in your browser.**

Enter name, date, time and place of birth, and get an astronomically precise sidereal chart and a detailed reading: what every planet is doing, doshas and curses, past-life karma, wealth, career, marriage (including delays and timing), children, health, and remedies for weak planets.

### [▶ Open the app: abhi1628.github.io/jyotishi-ai](https://abhi1628.github.io/jyotishi-ai/)

<img src="docs/home.png" alt="Jyotishi AI home screen" width="820">

</div>

---

## Contents

- [What you get](#what-you-get)
- [Accuracy](#accuracy)
- [How the reading works](#how-the-reading-works)
- [Screenshots](#screenshots)
- [Run it locally](#run-it-locally)
- [Tests](#tests)
- [Project structure](#project-structure)
- [Conventions and options](#conventions-and-options)
- [Privacy](#privacy)
- [Disclaimer](#disclaimer)

## What you get

The report is split into **tabs** (Summary, Ask, Charts, Life areas, Health, Planets & houses, Doshas, Yogas & karma, Dasha & transits, Remedies, Tutorials), so nothing is buried in one long scroll. On a phone the tab bar stays at the top and scrolls sideways. *Print / PDF* still prints the full report.

| Section | What it covers |
| --- | --- |
| **Summary** | A reading in everyday words: an opening verdict, a table of **where the planets sit and their effect on life**, strongest sides, **what is challenging and why**, the running dasha and what changes next, three simple remedies with the reason for each, stones and **Ishta Dev**. A short warning appears on top when a few minutes of birth-time error would change the chart. Below it, collapsed: the D1 chart, score tiles, the **birth-time check** and full birth details with panchang |
| **Ask** | Ready questions (when will I marry, why the delay, when will money come, job or business, foreign, children, property, ancestral property, health, education). Each answer is worked out from the chart: is it promised (house, lord, significator, with every factor listed), what delays it, and **when**: the dasha periods of the planets that bring it, with the strongest windows where the Jupiter–Saturn double transit agrees, plus shorter pratyantar windows for the next 3 years. Rahu and Ketu count for the lord of their sign. Typed questions go to the nearest topic, and can optionally be explained by an AI (Groq) that sees only the calculated facts (see [`worker/`](worker/README.md)) |
| **Charts** | Rashi (D1), Navamsa (D9) and Chandra Kundli, in **North Indian or South Indian** style |
| **The King** | Your Lagna lord as the chart's King: how strong it is, whether it can balance weak planets, which weak planets it directly oversees and which are its enemies |
| **Life areas** | Wealth, career, marriage, children, health, education, property and vehicles, foreign settlement, father and mother, spirituality. Each card says in plain words what it means, what helps, what needs care, when it comes into focus and what to do. The 0–100 score is shown, and all factors, delay analysis, dasha periods and remedies are folded under **Why?** |
| **Health** | Which planet governs which body parts and how strong each is for you, plus **possible health tendencies** listed when two or more risk factors (weakness, combustion, links to the 6th/8th/12th houses) combine, with the factors spelled out (an indication, not a diagnosis) |
| **Marriage detail** | 7th house, 7th lord, Venus or Jupiter (by gender), Navamsa, Mangal dosha, Saturn's influence, an estimate of when marriage is likely, and **Jupiter–Saturn double transit** windows |
| **Planet effects** | Each of the nine grahas in its house, with good and challenging results weighted by its actual strength, plus dignity, functional nature for your ascendant, and the houses it rules |
| **Conjunctions and aspects** | What each pair of planets in a house means (for example, Mars + Ketu as anger in the bloodline), and key aspects (for example, Jupiter's gaze restraining Rahu, Saturn's aspect on the Moon) |
| **Doshas and curses** | Mangal (with classical cancellations), Kaal Sarp (12 named types), Pitra, Grahan, Guru Chandal, Shrapit, Angarak, Vish, Kemadruma, Gandmool, current **Sade Sati or Dhaiya** with dates; conjunction doshas are graded by distance (up to 5° strong, up to 15° medium, beyond that mild); **Shaap** (Pitru, Matru, Bhratru, Matula, Brahma, Patni, Preta and Sarpa) from Brihat Parashara Hora Shastra |
| **Yogas** | Gaja Kesari, Budhaditya, Pancha Mahapurusha, Raja, Dhana, Vipareeta Raja, Neecha Bhanga, Adhi, Sunapha, Anapha, Durudhara, Amala, Lakshmi, Saraswati, Parivartana and more |
| **Past-life karma** | Rahu–Ketu axis, Ketu's sign, Atmakaraka and Karakamsa, 5th house (purva punya), 9th house (ancestors), 12th house, Saturn's karmic area, and the D60 shashtiamsa |
| **Remedies** | Each card says plainly **why the planet is good, neutral or a troublemaker for your Lagna** (which houses it owns) and therefore whether to *strengthen*, *support* or *calm (shanti)* it. Beej mantra with japa count, deity, daan, an **exact fasting plan** (weekday, how many in a row, food, udyapan; none for children under 12), lifestyle. A **"Your gemstones"** card always shows the classical textbook stones (Yogakaraka, Lagna lord, 5th and 9th lords) with a plain verdict for each: *Recommended*, *Optional, not needed* (planet already strong), *Only after a trial* (planet also owns the 6th/8th, sits in the 6th/8th/12th, is deeply combust or debilitated) or *Do not wear* (troublemaker for the Lagna), plus stones that must not be worn together |
| **Vimshottari dasha** | Mahadasha, Antardasha and Pratyantar dates. A "Where you are now" card, and for **every period an explanation for your chart**: the houses its planet sits in and owns (so which topics come up), whether that planet is good for you or a troublemaker and how strong it is, and for Antardashas whether the two planets sit in a supportive or a 6-8-12 position from each other. Each period is marked 🟢 supportive, 🟡 mixed or 🔴 demanding |
| **Shadbala** | The full six-fold classical strength (sthana, dig, kala, cheshta, naisargika, drik) of the seven planets in rupas, compared with each planet's minimum and labelled Strong, Enough, Below need or Weak with the meaning beside each label. It feeds the strength score, so "weak planet" calls and remedies follow it |
| **Gochar (transits)** | Today's Saturn, Jupiter, Rahu and Ketu: sign, house from Lagna and from the Moon, exact dates of entering and leaving the sign, and a verdict (Favourable, Mixed or Challenging) from the classical rule and the Ashtakavarga points, each defined in place. **Sade Sati** cycles for the whole life with rising, peak and setting dates, and all Dhaiya periods |
| **Ashtakavarga** | Sarvashtakavarga points for all 12 houses (Strong 30+, Average 25–29, Weak under 25), strongest and weakest houses, income (11th) vs expenses (12th), each planet's own points where it sits, and the full Bhinnashtakavarga table |
| **Divisional charts** | D1, D2, D3, D4, D7, D9, D10, D12, D16, D20, D24, D30 and D60, in a table and as charts |
| **Tutorials** | All the "what does this mean?" explanations live in their own tab, so the report stays uncluttered; every ℹ️ link jumps to the right topic. Each chart, divisional chart and dosha says *what it is* and *why it matters*; every supporting or challenging factor says what it means for you; Mahadasha and Antardasha are explained with the running period in plain words; a glossary explains Lagna, bhava, nakshatra, combust, kendra and other terms |
| **हिन्दी** | One click switches the whole site and the full reading to Hindi (the choice is remembered) |

Type the place of birth and pick it from the list: coordinates and the historical time zone are filled in automatically (an Advanced section allows manual correction). Charts are saved on your device, the URL can be shared, and the whole report can be printed or saved as a PDF.

## Accuracy

Precision was the first goal. Every number below is checked by the automated tests in [`tests/run.mjs`](tests/run.mjs).

| Check | Result |
| --- | --- |
| Planets vs **Swiss Ephemeris** (Lahiri), 30 charts from 1869 to 2050 | worst error **10.5″** (arc-seconds) |
| Ascendant vs Swiss Ephemeris | worst error **0.2″** |
| Mean and true Rahu vs Swiss Ephemeris | within **33″** |
| Lahiri ayanamsa vs Jagannatha Hora's published tables (1950–2025) | within **1″** |
| Amitabh Bachchan vs AstroSage's published chart | all planets and Lagna within 2′ |
| Gandhi, Sachin Tendulkar, Shah Rukh Khan, Mukesh Ambani | signs, nakshatras and Lagna match Swiss Ephemeris |
| Historical time zones | India's War Time (UTC+6:30, 1942–45) and pre-1947 local times applied automatically |

For context, one arc-minute (60″) of Lagna corresponds to about 4 seconds of birth time, so the chart is far more precise than any recorded birth time.

## How the reading works

The reading is rule-based and follows classical Parashari principles, so every statement can be traced to a factor in your chart.

1. **Astronomy.** Planetary positions come from [Astronomy Engine](https://github.com/cosinekitty/astronomy). They are converted to the sidereal zodiac using the Lahiri ayanamsa: the 1956 Indian Calendar Reform Committee value, carried forward with IAU 2006 precession and nutation.
2. **Strength.** Each planet gets a score from its dignity (exalted, moolatrikona, own sign, friendly, enemy or debilitated), its house, directional strength (dig bala), combustion, retrogression, navamsa (including vargottama and neecha bhanga), the Moon's brightness, conjunctions, Jupiter's protection and planetary war.
3. **Functional nature.** For your ascendant, each planet is classed as benefic, malefic, neutral or **Yogakaraka** based on the houses it rules. This decides, for example, whether a gemstone is advisable.
4. **Houses and life areas.** Each house is judged by its lord's strength and placement, its occupants, and the benefic or malefic aspects it receives. Life areas combine the relevant houses with their natural significators and divisional charts (D9 for marriage, D10 for career, D7 for children, D24 for education, D4 for property).
5. **Timing.** Upcoming Vimshottari periods whose lords signify an area are listed. When both the Mahadasha and Antardasha lords signify the area, the period is marked "strong". For marriage, Jupiter–Saturn double transits over the 7th house or its lord are computed as well.

## Screenshots

| Overview and key insights | The King |
| --- | --- |
| <img src="docs/overview.png" width="420"> | <img src="docs/king.png" width="420"> |

| Life areas: marriage | Charts |
| --- | --- |
| <img src="docs/marriage.png" width="420"> | <img src="docs/charts.png" width="420"> |

<img src="docs/mobile.png" width="260" alt="Mobile view">

## Run it locally

No build step is needed: it is plain HTML, CSS and JavaScript modules.

```sh
git clone https://github.com/abhi1628/jyotishi-ai
cd jyotishi-ai
python3 -m http.server 8000   # or any static server
# open http://localhost:8000
```

## Tests

```sh
node tests/run.mjs
```

The tests cover the ayanamsa, the ascendant geometry, historical time zones, Swiss Ephemeris agreement on 30 reference charts ([`tests/swisseph-fixtures.json`](tests/swisseph-fixtures.json), generated with pyswisseph 2.10), AstroSage agreement for Amitabh Bachchan, a full classical check of Gandhi's chart, a run of the full reading on every fixture, a check that the Hindi reading has no untranslated English and every dosha has an explanation, the functional benefic/malefic table for all 12 Lagnas against Brihat Parashara Hora Shastra, rule checks on 30 charts in both languages (no Moon combustion, remedies only where needed, clean gem advice, exact fasting counts) and a hand-checked reference chart, Ashtakavarga on 30 charts against PyJHora (an independent open-source implementation of Jagannatha Hora's methods; [`tests/ashtakavarga-fixtures.json`](tests/ashtakavarga-fixtures.json)), transit sign-change dates against published dates (Saturn into Pisces 29 Mar 2025 and Aries 3 Jun 2027, Jupiter into Gemini 14 May 2025, Rahu into Aquarius 18 May 2025), Sade Sati and dasha meanings in both languages, and Shadbala against the worked examples in B.V. Raman's *Graha and Bhava Balas* and V.P. Jain's book (every part within 1.6 virupas, totals within 0.35 rupas, with the books' few known quirks listed in the test).

## Project structure

| File | Purpose |
| --- | --- |
| `index.html`, `css/style.css` | Page and design (light and dark mode, mobile friendly, print-ready) |
| `js/astro.js` | Sidereal positions, Lahiri ayanamsa, mean and true nodes, ascendant, sunrise |
| `js/kundli.js` | Chart assembly, nakshatra, 13 divisional charts, panchang, Vimshottari dasha |
| `js/analysis.js` | Dignity, strength, functional nature, house judgement, doshas, yogas, karma, remedies |
| `js/plain.js` | Everyday wording (EN + HI) for every planet, life area, dasha, dosha, yoga and remedy, chosen by the same factors as the detailed reading |
| `js/reading.js` | In-depth reading: the King, conjunctions and aspects, shaap, life areas, timing, double transits |
| `js/data.js`, `js/reading-data.js` | Classical reference data and interpretation texts |
| `js/data-hi.js`, `js/reading-data-hi.js` | Hindi versions of the interpretation texts |
| `js/i18n.js` | Language switch, Hindi names of planets, signs and nakshatras, interface strings |
| `js/explain.js` | Plain-language "what / why" explanations (sections, charts, doshas, yogas, dasha, factors, glossary) in English and Hindi |
| `js/charts.js` | North and South Indian SVG charts |
| `js/ashtakavarga.js` | Bhinnashtakavarga and Sarvashtakavarga (BPHS tables) |
| `js/shadbala.js` | Shadbala: the six classical strengths of the seven planets (Raman's method) |
| `js/gems.js` | Gemstone plan: textbook stones, verdicts, cautions and conflicting pairs |
| `js/gochar.js` | Transits: exact sign-change dates, today's slow planets, Sade Sati and Dhaiya periods |
| `js/dasha-read.js` | What each Mahadasha, Antardasha and Pratyantar means for the chart, and why |
| `js/ask.js` | Ask tab: promise, delay factors and timing windows for each question; facts sent to the optional AI helper |
| `js/config.js` | `ASK_ENDPOINT`: URL of the optional Groq Worker (empty = calculated answers only) |
| `worker/groq-proxy.js` | Cloudflare Worker that keeps the Groq key secret and forwards typed questions |
| `js/confidence.js` | Birth-time check and clear/mixed signals per life area |
| `js/geo.js` | Place search (Open-Meteo, Nominatim fallback, old Indian city names) and time-zone conversion |
| `js/app.js` | User interface |
| `js/vendor/astronomy.browser.min.js` | Astronomy Engine 2.1.19 (MIT) |

## Conventions and options

- **Zodiac:** sidereal, Lahiri (Chitrapaksha) ayanamsa.
- **Houses:** whole-sign from the Lagna (Parashari).
- **Rahu and Ketu:** mean node by default, which matches AstroSage and most panchangs. The true node can be selected under Advanced settings.
- **Dasha:** Vimshottari with years of 365.2425 days, starting from the Moon's nakshatra balance.
- **Ashtakavarga:** BPHS tables as used by Jagannatha Hora (for the Moon, the 9th from the Moon and the 2nd from Jupiter are benefic; for Venus, the 4th from Mars).
- **Gochar:** judged from the Moon sign (Jupiter good in 2, 5, 7, 9, 11; Saturn, Rahu and Ketu in 3, 6, 11) together with Ashtakavarga points (4 or more = supported).
- **Vedic weekday:** counted from sunrise to sunrise.
- **Birth time:** if India's war time (1942–45) applies and your recorded time was in plain IST, enter `+05:30` as the UTC offset under Advanced settings.

## Privacy

All calculations happen in your browser. Birth details are never uploaded. Only the place name you type is sent to the geocoding service ([Open-Meteo](https://open-meteo.com/en/docs/geocoding-api), or OpenStreetMap Nominatim as a fallback). Saved charts stay in your browser's local storage. If the optional AI helper is switched on, a typed question in the Ask tab sends only the question and the calculated chart facts (signs, houses, dasha, gender and age; not the name, birth date or place) to the Worker, which passes them to Groq.

## Disclaimer

Jyotish is a traditional system of interpretation, not a science. Use this reading for reflection and learning. Consult a qualified astrologer before wearing gemstones, and a qualified professional before making medical, financial or legal decisions.

## License

© 2026 Abhishek Singh. All rights reserved. Astronomy Engine (in `js/vendor/`) © Don Cross, used under its MIT License.
