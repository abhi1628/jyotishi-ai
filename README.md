# 🪔 Jyotishi AI

A complete **Vedic (Parashari) Kundli and life-analysis** web app that runs entirely in the browser and is hosted on GitHub Pages.
Enter name, date, time and place of birth and get:

- **Accurate sidereal chart**: planetary positions from [Astronomy Engine](https://github.com/cosinekitty/astronomy) (sub-arcminute), **Lahiri (Chitrapaksha) ayanamsa** (matches Jagannatha Hora tables to ±1″), mean Rahu/Ketu, whole-sign houses.
- **Place & historical time zone**: city search (Open-Meteo / OpenStreetMap) and the browser's IANA time-zone history, so births during India's 1942–45 war time or before 1947 local times are handled. Manual UTC offset override available.
- **Charts**: Rashi (D1), Navamsa (D9), Chandra kundli, and all major divisional charts (D2, D3, D4, D7, D10, D12, D16, D20, D24, D30, D60), in **North Indian or South Indian** style.
- **Panchang at birth**: tithi, nakshatra & pada, yoga, karana, Vedic weekday (sunrise-based), gana, nadi.
- **Planet-in-house effects** for all nine grahas (good and challenging results, weighted by the planet's strength).
- **House-by-house (bhava) analysis**: lord placement, occupants, aspects, verdict.
- **Doshas**: Mangal (with cancellations), Kaal Sarp (12 types), Pitra, Grahan, Guru Chandal, Shrapit, Angarak, Vish, Kemadruma, Gandmool, current **Sade Sati / Dhaiya** with dates.
- **Yogas**: Gaja Kesari, Budhaditya, Pancha Mahapurusha, Raja, Dhana, Vipareeta Raja, Neecha Bhanga, Adhi, Sunapha/Anapha/Durudhara, Amala, Lakshmi, Saraswati, Parivartana and more.
- **Past-life karma**: Rahu–Ketu axis, Ketu's sign, Atmakaraka and Karakamsa, 5th/9th/12th houses, Saturn's karmic area, D60 shashtiamsa.
- **Planet strength (0–100) and remedies** for weak planets: beej mantra with japa count, deity, daan, fasting, lifestyle, and **gemstone advice that respects functional benefic/malefic status** for the ascendant.
- **Vimshottari dasha** with antardashas and the currently running period.
- Saved charts on your device, shareable link, print / PDF.

No birth data is sent to any server (only the place name you type is sent to the geocoder).

## Run locally

Any static server works:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Tests

```sh
node tests/run.mjs
```

The tests check the ayanamsa against published Lahiri tables, the ascendant against the horizon, historical time-zone handling, and a full well-known chart (Mahatma Gandhi: Libra lagna, Moon in Ashlesha).

## Structure

| File | Purpose |
| --- | --- |
| `js/astro.js` | Sidereal positions, ayanamsa, ascendant, sunrise |
| `js/kundli.js` | Chart assembly, nakshatra, vargas, panchang, Vimshottari dasha |
| `js/analysis.js` | Dignity, strength, functional nature, doshas, yogas, karma, remedies |
| `js/data.js` | Classical reference data and interpretation texts |
| `js/charts.js` | North / South Indian SVG charts |
| `js/geo.js` | Place search and time-zone conversion |
| `js/app.js` | User interface |

## Disclaimer

Jyotish is a traditional system of interpretation. This tool is for reflection and learning; consult a qualified astrologer before wearing gemstones or making important decisions.
