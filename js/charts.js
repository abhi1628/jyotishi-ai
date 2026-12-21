// SVG renderers for North Indian (diamond) and South Indian (square) charts.
import { SIGN_SHORT, PLANET_ABBR } from './data.js';
import { L, sn, SIGN_HI } from './i18n.js';

const ABBR_HI = { Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के' };

const S = 400;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// items: { [signIndex]: [{label, cls}] }, lagnaSign: sign index
// Where the short house meaning goes in each North Indian house, kept clear of the planets and sign numbers.
const NORTH_LABEL = [[200, 50], [100, 15], [30, 62], [100, 156], [30, 262], [100, 391], [200, 352], [300, 391], [370, 262], [300, 156], [370, 62], [300, 15]];

// labels (optional): 12 short house meanings, 1st house first, drawn small in each house.
export function northIndian(items, lagnaSign, title = '', labels = null) {
  const H = [ // [centre x, centre y, sign-number x, y, max per row]
    [200, 105, 200, 182, 3], [100, 38, 100, 80, 2], [36, 100, 80, 100, 1], [100, 205, 182, 200, 3],
    [36, 300, 80, 300, 1], [100, 364, 100, 320, 2], [200, 300, 200, 220, 3], [300, 364, 300, 320, 2],
    [364, 300, 320, 300, 1], [300, 205, 218, 200, 3], [364, 100, 320, 100, 1], [300, 38, 300, 80, 2],
  ];
  let svg = `<svg viewBox="0 0 ${S} ${S}" class="chart north" role="img" aria-label="${esc(title)} North Indian chart">`;
  svg += `<rect x="1" y="1" width="${S - 2}" height="${S - 2}" class="frame"/>`;
  svg += `<line x1="0" y1="0" x2="${S}" y2="${S}"/><line x1="${S}" y1="0" x2="0" y2="${S}"/>`;
  svg += `<polygon points="${S / 2},0 ${S},${S / 2} ${S / 2},${S} 0,${S / 2}" class="inner"/>`;
  for (let h = 0; h < 12; h++) {
    const sign = (lagnaSign + h) % 12;
    const [cx, cy, nx, ny, perRow] = H[h];
    svg += `<text x="${nx}" y="${ny}" class="signnum">${sign + 1}</text>`;
    if (labels) svg += `<text x="${NORTH_LABEL[h][0]}" y="${NORTH_LABEL[h][1]}" class="hlabel">${esc(labels[h])}</text>`;
    const list = items[sign] || [];
    const rows = [];
    for (let i = 0; i < list.length; i += perRow) rows.push(list.slice(i, i + perRow));
    const lh = 15;
    const y0 = cy - ((rows.length - 1) * lh) / 2;
    rows.forEach((row, r) => {
      svg += `<text x="${cx}" y="${y0 + r * lh}" class="pl">${row.map((it) => `<tspan class="${it.cls || ''}">${esc(it.label)}</tspan>`).join(' ')}</text>`;
    });
  }
  return svg + '</svg>';
}

export function southIndian(items, lagnaSign, title = '', labels = null) {
  const cell = S / 4;
  // grid position (col,row) for each sign index
  const POS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
  let svg = `<svg viewBox="0 0 ${S} ${S}" class="chart south" role="img" aria-label="${esc(title)} South Indian chart">`;
  for (let s = 0; s < 12; s++) {
    const [c, r] = POS[s];
    const x = c * cell, y = r * cell;
    svg += `<rect x="${x + 0.5}" y="${y + 0.5}" width="${cell - 1}" height="${cell - 1}" class="cell${s === lagnaSign ? ' lagna' : ''}"/>`;
    svg += `<text x="${x + 5}" y="${y + 14}" class="signname">${L(SIGN_SHORT[s], SIGN_HI[s])}</text>`;
    if (labels) { const h = (s - lagnaSign + 12) % 12; svg += `<text x="${x + cell / 2}" y="${y + cell - 8}" class="hlabel">${h + 1} · ${esc(labels[h])}</text>`; }
    if (s === lagnaSign) svg += `<line x1="${x}" y1="${y + 22}" x2="${x + 22}" y2="${y}" class="lagnamark"/>`;
    const list = items[s] || [];
    list.forEach((it, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      svg += `<text x="${x + 28 + col * 38}" y="${y + 36 + row * 16}" class="pl ${it.cls || ''}" text-anchor="middle">${esc(it.label)}</text>`;
    });
  }
  svg += `<text x="${S / 2}" y="${S / 2 - 6}" class="ctitle">${esc(title)}</text>`;
  svg += `<text x="${S / 2}" y="${S / 2 + 14}" class="csub">${L('Lagna', 'लग्न')}: ${sn(lagnaSign)}</text>`;
  return svg + '</svg>';
}

// Build items for a given varga from a kundli.
export function chartItems(k, varga = 'D1', { degrees = false } = {}) {
  const items = {};
  const push = (sign, label, cls) => { (items[sign] = items[sign] || []).push({ label, cls }); };
  push(k.lagna.vargas[varga], L('Asc', 'लग्न'), 'asc');
  for (const [p, P] of Object.entries(k.planets)) {
    let label = L(PLANET_ABBR[p], ABBR_HI[p]);
    if (degrees && varga === 'D1') label += Math.floor(P.deg);
    if (P.retro && p !== 'Rahu' && p !== 'Ketu') label += '℞';
    push(P.vargas[varga], label, p.toLowerCase());
  }
  return { items, lagnaSign: k.lagna.vargas[varga] };
}
