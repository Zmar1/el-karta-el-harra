#!/usr/bin/env node
/**
 * Dessine les images du thème « للفهايمية » (js/topics/fhayma.js) : img/puzzles/<nom>.svg
 *
 *   node tools/make-puzzles.js
 *
 * SVG de quelques Ko : nets sur tous les écrans, jouables hors ligne (liste PUZZLES de sw.js).
 * Chiffres et symboles surtout (lisibles sans police téléchargée) ; le texte de l'énigme est dans la question.
 * ⚠️ Une image publiée ne doit plus changer de sens : la question, les choix et l'explication en dépendent.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'img', 'puzzles');
const W = 600;
const H = 360;

const C = {
  ink: '#14213D', blue: '#0E5AA7', red: '#E70013', gold: '#F2C14E', green: '#2E7D32', muted: '#6B7280',
  paper: '#FFFDF6', soft: '#EEF5FF', wood: '#8D6E63', woodDark: '#5D4037', skin: '#F1C27D',
};
const FONT = "'Segoe UI', Roboto, 'Noto Sans', 'Helvetica Neue', Arial, sans-serif";
const FONT_AR = "'Noto Sans Arabic', 'Noto Naskh Arabic', 'Geeza Pro', Tahoma, 'Segoe UI', Arial, sans-serif";

/* ---------- Petits outils SVG ---------- */
const r1 = (v) => Math.round(v * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attrs = (o) => Object.entries(o)
  .filter(([, v]) => v !== undefined && v !== null && v !== false)
  .map(([k, v]) => ` ${k}="${typeof v === 'number' ? r1(v) : esc(v)}"`).join('');
const el = (tag, o = {}, inner = null) => (inner === null ? `<${tag}${attrs(o)}/>` : `<${tag}${attrs(o)}>${inner}</${tag}>`);
const join = (x) => (Array.isArray(x) ? x.flat(Infinity).join('') : x);
const g = (inner, o = {}) => el('g', o, join(inner));
const line = (x1, y1, x2, y2, o = {}) => el('line', { x1, y1, x2, y2, 'stroke-linecap': 'round', ...o });
const circle = (cx, cy, r, o = {}) => el('circle', { cx, cy, r, ...o });
const ellipse = (cx, cy, rx, ry, o = {}) => el('ellipse', { cx, cy, rx, ry, ...o });
const rect = (x, y, width, height, o = {}) => el('rect', { x, y, width, height, ...o });
const pth = (d, o = {}) => el('path', { d, ...o });
const pts = (list) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');
const poly = (list, o = {}) => el('polygon', { points: pts(list), 'stroke-linejoin': 'round', ...o });
const polyline = (list, o = {}) => el('polyline', { points: pts(list), fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...o });

// Texte centré verticalement sur y (sans dominant-baseline, mal pris en charge partout)
function text(x, y, s, o = {}) {
  const { size = 30, fill = C.ink, weight = 800, anchor = 'middle', ar = false, ...rest } = o;
  return el('text', {
    x, y: y + size * 0.35, 'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor,
    'font-family': ar ? FONT_AR : undefined, direction: ar ? 'rtl' : undefined, ...rest,
  }, esc(s));
}

const marker = (id, color) => `<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" `
  + `orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="${color}"/></marker>`;
const arrow = (x1, y1, x2, y2, id, color, width = 6) => line(x1, y1, x2, y2, { stroke: color, 'stroke-width': width, 'marker-end': `url(#${id})` });

// Arc fléché autour d'un point (angles en degrés, sens des aiguilles d'une montre si a2 > a1)
function arcArrow(cx, cy, R, a1, a2, id, color, width = 6) {
  const p = (a) => [cx + R * Math.cos((a * Math.PI) / 180), cy + R * Math.sin((a * Math.PI) / 180)];
  const [x1, y1] = p(a1);
  const [x2, y2] = p(a2);
  const sweep = a2 > a1 ? 1 : 0;
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return pth(`M${r1(x1)},${r1(y1)} A${R},${R} 0 ${large} ${sweep} ${r1(x2)},${r1(y2)}`, {
    fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'marker-end': `url(#${id})`,
  });
}

function svg(body, { bg = C.paper, defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONT}">`
    + (defs ? `<defs>${defs}</defs>` : '')
    + rect(0, 0, W, H, { fill: bg })
    + join(body)
    + '</svg>\n';
}

/* ---------- Dessins réutilisables ---------- */
function orange(x, y) {
  return g([
    circle(0, 0, 22, { fill: '#FB8C00', stroke: '#E65100', 'stroke-width': 2 }),
    circle(-7, -7, 6, { fill: '#FFB74D', opacity: 0.8 }),
    pth('M0,-21 q2,-6 7,-9', { stroke: '#5D4037', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
    ellipse(12, -27, 8, 4, { fill: '#43A047', transform: 'rotate(-25 12 -27)' }),
  ], { transform: `translate(${x} ${y})` });
}
function chili(x, y) {
  return g([
    pth('M-5,-16 C9,-18 11,4 1,22 C-3,28 -8,22 -7,12 C-6,2 -15,-10 -5,-16Z', { fill: '#D62828', stroke: '#9B1B1B', 'stroke-width': 1.5 }),
    pth('M-4,-16 q-1,-7 5,-10', { stroke: '#2E7D32', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }),
  ], { transform: `translate(${x} ${y}) rotate(12)` });
}
function dateFruit(x, y) {
  return g([
    ellipse(0, 0, 10, 18, { fill: '#6D3B1E', stroke: '#4A2511', 'stroke-width': 1.5 }),
    ellipse(-3, -6, 3, 7, { fill: '#A0643A', opacity: 0.7 }),
  ], { transform: `translate(${x} ${y}) rotate(-18)` });
}

function stopwatch(cx, cy, label, color = C.ink) {
  return [
    rect(cx - 8, cy - 54, 16, 12, { rx: 3, fill: C.ink }),
    line(cx + 26, cy - 32, cx + 33, cy - 39, { stroke: C.ink, 'stroke-width': 6 }),
    circle(cx, cy, 38, { fill: '#FFFFFF', stroke: C.ink, 'stroke-width': 6 }),
    text(cx, cy, label, { size: 34, fill: color }),
  ];
}

function bubble(x, y, label, { w = 68, color = C.ink, size = 28 } = {}) {
  return [
    poly([[x - 9, y + 18], [x + 9, y + 18], [x, y + 34]], { fill: '#FFFFFF', stroke: '#90A4AE', 'stroke-width': 2.5 }),
    rect(x - w / 2, y - 24, w, 48, { rx: 15, fill: '#FFFFFF', stroke: '#90A4AE', 'stroke-width': 2.5 }),
    rect(x - 8, y + 16, 16, 6, { fill: '#FFFFFF' }),
    text(x, y, label, { size, fill: color }),
  ];
}

// Personnage simple : garçon, fille, grand-père, grand-mère
function person(cx, base, { s = 1, shirt = C.blue, hair = '#3E2723', girl = false, old = false } = {}) {
  const headY = base - 100 * s;
  const out = [];
  out.push(rect(cx - 13 * s, base - 34 * s, 10 * s, 34 * s, { rx: 4 * s, fill: '#37474F' }));
  out.push(rect(cx + 3 * s, base - 34 * s, 10 * s, 34 * s, { rx: 4 * s, fill: '#37474F' }));
  if (girl) {
    out.push(ellipse(cx, headY + 8 * s, 22 * s, 28 * s, { fill: hair }));
    out.push(poly([[cx - 11 * s, base - 84 * s], [cx + 11 * s, base - 84 * s], [cx + 27 * s, base - 28 * s], [cx - 27 * s, base - 28 * s]], { fill: shirt }));
  } else {
    out.push(rect(cx - 20 * s, base - 84 * s, 40 * s, 56 * s, { rx: 12 * s, fill: shirt }));
  }
  out.push(circle(cx, headY, 18 * s, { fill: C.skin }));
  out.push(pth(`M${r1(cx - 18 * s)},${r1(headY - 2 * s)} A${r1(18 * s)},${r1(18 * s)} 0 0 1 ${r1(cx + 18 * s)},${r1(headY - 2 * s)} `
    + `Q${r1(cx)},${r1(headY - 13 * s)} ${r1(cx - 18 * s)},${r1(headY - 2 * s)}Z`, { fill: hair }));
  out.push(circle(cx - 6 * s, headY + 2 * s, 2.2 * s, { fill: '#333' }), circle(cx + 6 * s, headY + 2 * s, 2.2 * s, { fill: '#333' }));
  out.push(pth(`M${r1(cx - 6 * s)},${r1(headY + 9 * s)} Q${r1(cx)},${r1(headY + 14 * s)} ${r1(cx + 6 * s)},${r1(headY + 9 * s)}`,
    { fill: 'none', stroke: '#333', 'stroke-width': 1.8 * s, 'stroke-linecap': 'round' }));
  if (old) {
    out.push(line(cx + 30 * s, base - 62 * s, cx + 34 * s, base, { stroke: '#6D4C41', 'stroke-width': 5 * s }));
    out.push(line(cx + 20 * s, base - 62 * s, cx + 30 * s, base - 62 * s, { stroke: '#6D4C41', 'stroke-width': 5 * s }));
  }
  return out;
}

/* ===================================================================== */
/*  Les énigmes (même ordre que js/topics/fhayma.js)                     */
/* ===================================================================== */
const PUZZLES = {};

// 0 — Fruits : piments et dattes vont par deux… sauf dans la dernière ligne (13 et non 16)
PUZZLES.fruits = () => {
  const one = { o: orange, p: chili, d: dateFruit };
  const tile = (x, y) => rect(x - 30, y - 30, 60, 60, { rx: 14, fill: '#FFF3E0', stroke: '#F1D3A8', 'stroke-width': 2 });
  const item = (k, x, y) => (k.length === 2
    ? [tile(x, y), one[k[0]](x - 12, y), one[k[1]](x + 12, y)]
    : [tile(x, y), one[k](x, y)]);
  const rows = [
    [['o', '+', 'o', '+', 'o'], '30'],
    [['o', '+', 'pp', '+', 'pp'], '18'],
    [['pp', '−', 'dd'], '2'],
    [['d', '+', 'o', '+', 'p'], '?'],
  ];
  const xs = [80, 140, 200, 260, 320];
  const out = [];
  rows.forEach(([cells, result], r) => {
    const y = 48 + r * 86;
    cells.forEach((c, i) => out.push(c === '+' || c === '−' ? text(xs[i], y, c, { size: 34 }) : item(c, xs[i], y)));
    out.push(text(400, y, '=', { size: 34 }));
    out.push(text(480, y, result, { size: 44, fill: result === '?' ? C.red : C.ink }));
  });
  return svg(out);
};

// 1 — Parking : les numéros se lisent à l'envers (86, 87, 88…)
PUZZLES.parking = () => {
  const out = [rect(0, 0, W, H, { fill: '#5B616B' })];
  for (let k = 0; k <= 6; k += 1) out.push(rect(30 + 90 * k - 3, 40, 6, 275, { fill: '#F5F5F5' }));
  out.push(rect(27, 40, 546, 6, { fill: '#F5F5F5' }));
  ['16', '06', '68', '88', '', '98'].forEach((s, k) => {
    if (s) out.push(text(75 + 90 * k, 268, s, { size: 44, fill: '#FFFFFF' }));
  });
  const cx = 435;
  const cy = 190;
  out.push(g([
    rect(-38, -72, 8, 30, { rx: 3, fill: '#212121' }), rect(30, -72, 8, 30, { rx: 3, fill: '#212121' }),
    rect(-38, 40, 8, 30, { rx: 3, fill: '#212121' }), rect(30, 40, 8, 30, { rx: 3, fill: '#212121' }),
    rect(-33, -100, 66, 200, { rx: 18, fill: C.red, stroke: '#9B0010', 'stroke-width': 3 }),
    rect(-25, -74, 50, 24, { rx: 6, fill: '#9FD3FF' }),
    rect(-25, -46, 50, 56, { rx: 6, fill: '#C8000F' }),
    rect(-25, 14, 50, 32, { rx: 6, fill: '#9FD3FF' }),
    ellipse(-19, 92, 7, 4, { fill: '#FFF59D' }), ellipse(19, 92, 7, 4, { fill: '#FFF59D' }),
  ], { transform: `translate(${cx} ${cy})` }));
  return svg(out);
};

// 2 — Allumettes : 5 + 7 = 2 → 9 − 7 = 2
PUZZLES.matches = () => {
  const SEG = {
    a: [[8, 0], [52, 0]], b: [[60, 8], [60, 52]], c: [[60, 68], [60, 112]], d: [[8, 120], [52, 120]],
    e: [[0, 68], [0, 112]], f: [[0, 8], [0, 52]], g: [[8, 60], [52, 60]],
  };
  const match = (x1, y1, x2, y2) => [
    line(x1, y1, x2, y2, { stroke: '#8D6328', 'stroke-width': 11 }),
    line(x1, y1, x2, y2, { stroke: '#F0C987', 'stroke-width': 7 }),
    circle(x2, y2, 7.5, { fill: '#C62828', stroke: '#7F1010', 'stroke-width': 1.5 }),
  ];
  const digit = (x0, y0, segs) => [...segs].map((s) => {
    const [[x1, y1], [x2, y2]] = SEG[s];
    return match(x0 + x1, y0 + y1, x0 + x2, y0 + y2);
  });
  const y0 = 120;
  return svg([
    rect(40, 90, 520, 180, { rx: 22, fill: '#FFF8E7', stroke: '#EAD7AE', 'stroke-width': 2 }),
    digit(80, y0, 'afgcd'),
    match(178, 180, 222, 180), match(200, 158, 200, 202),
    digit(260, y0, 'abc'),
    match(368, 166, 412, 166), match(368, 194, 412, 194),
    digit(460, y0, 'abged'),
    text(300, 50, 'حرّك عود وقيد واحد برك', { size: 26, fill: C.blue, ar: true }),
  ]);
};

// Engrenage
function gearPath(cx, cy, r, teeth, h) {
  const step = (Math.PI * 2) / teeth;
  const list = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    [[0, r], [0.12, r + h], [0.42, r + h], [0.54, r]].forEach(([f, rr]) => {
      list.push([cx + rr * Math.cos(a + f * step), cy + rr * Math.sin(a + f * step)]);
    });
  }
  return `M${list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' L')}Z`;
}
function gear(cx, cy, { r, teeth, h, fill, dark, hub = 0.3, label = '' }) {
  return [
    pth(gearPath(cx, cy, r, teeth, h), { fill, stroke: dark, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
    circle(cx, cy, r * 0.66, { fill: 'none', stroke: dark, 'stroke-width': 2, opacity: 0.45 }),
    circle(cx, cy, r * hub, { fill: '#FFFFFF', stroke: dark, 'stroke-width': 2.5 }),
    label ? text(cx, cy, label, { size: r * hub * 1.2, fill: dark }) : '',
  ];
}

// 3 — Trois engrenages en triangle : bloqués
PUZZLES['gears-3'] = () => {
  const d = 126;
  const blue = [200, 240];
  const yellow = [blue[0] + d, 240];
  const red = [blue[0] + d / 2, 240 - (d * Math.sqrt(3)) / 2];
  return svg([
    gear(...blue, { r: 58, teeth: 14, h: 10, fill: '#4A90D9', dark: '#0E4C92' }),
    gear(...yellow, { r: 58, teeth: 14, h: 10, fill: '#F6C343', dark: '#8A6500' }),
    gear(...red, { r: 58, teeth: 14, h: 10, fill: '#E5484D', dark: '#8E1418' }),
    arcArrow(...blue, 88, 150, 212, 'ab', '#0E4C92', 7),
    text(red[0] + 92, red[1] - 40, '?', { size: 44, fill: C.red }),
  ], { defs: marker('ab', '#0E4C92') });
};

// 4 — Six engrenages en ligne : le 6ᵉ tourne dans l'autre sens
PUZZLES['gears-6'] = () => {
  const out = [];
  const dx = Math.sqrt(81 * 81 - 30 * 30);
  const centers = [...Array(6).keys()].map((i) => [112 + dx * i, i % 2 ? 195 : 165]);
  centers.forEach(([x, y], i) => {
    const color = i === 0 ? ['#4A90D9', '#0E4C92'] : i === 5 ? ['#E5484D', '#8E1418'] : ['#B0BEC5', '#546E7A'];
    out.push(gear(x, y, { r: 36, teeth: 10, h: 9, fill: color[0], dark: color[1], hub: 0.42, label: String(i + 1) }));
  });
  out.push(arcArrow(centers[0][0], centers[0][1], 62, 140, 220, 'ab', '#0E4C92', 6));
  out.push(text(centers[5][0], centers[5][1] + 80, '?', { size: 44, fill: C.red }));
  return svg(out, { defs: marker('ab', '#0E4C92') });
};

// 5 — Verres et tuyaux : le verre 2 (sortie bouchée) se remplit le premier
PUZZLES.glasses = () => {
  const pipe = (d) => [
    pth(d, { fill: 'none', stroke: '#5F6B78', 'stroke-width': 12, 'stroke-linejoin': 'round' }),
    pth(d, { fill: 'none', stroke: '#C5D0DA', 'stroke-width': 6, 'stroke-linejoin': 'round' }),
  ];
  const glass = (cx, top, bottom, label, water = 0, labelDx = 0) => {
    const tw = 40;
    const bw = 30;
    const out = [poly([[cx - tw, top], [cx - bw, bottom], [cx + bw, bottom], [cx + tw, top]], { fill: '#EEF6FF' })];
    if (water) {
      const wy = bottom - water;
      const half = tw - ((tw - bw) * (wy - top)) / (bottom - top);
      out.push(poly([[cx - half, wy], [cx - bw, bottom], [cx + bw, bottom], [cx + half, wy]], { fill: '#5DADE2' }));
    }
    out.push(polyline([[cx - tw, top], [cx - bw, bottom], [cx + bw, bottom], [cx + tw, top]], { stroke: '#4A6A94', 'stroke-width': 4 }));
    out.push(text(cx + labelDx, (top + bottom) / 2, label, { size: 34, fill: '#7F9CC4' }));
    return out;
  };
  return svg([
    pipe('M268,115 H200 V163'),
    pipe('M337,70 H400 V163'),
    pipe('M133,200 H70 V262'),
    pipe('M462,240 H530 V262'),
    glass(300, 40, 130, '1', 10, -20),
    glass(170, 170, 260, '2'),
    glass(430, 170, 260, '3'),
    glass(70, 268, 350, '4'),
    glass(530, 268, 350, '5'),
    // robinet + filet d'eau
    line(300, 30, 300, 120, { stroke: '#3498DB', 'stroke-width': 5, opacity: 0.85 }),
    rect(250, 4, 62, 14, { rx: 6, fill: '#90A4AE', stroke: '#546E7A', 'stroke-width': 2 }),
    rect(292, 12, 16, 20, { rx: 4, fill: '#90A4AE', stroke: '#546E7A', 'stroke-width': 2 }),
    // tuyau bouché
    circle(100, 200, 15, { fill: C.red, stroke: '#FFFFFF', 'stroke-width': 3 }),
    line(93, 193, 107, 207, { stroke: '#FFFFFF', 'stroke-width': 4 }),
    line(107, 193, 93, 207, { stroke: '#FFFFFF', 'stroke-width': 4 }),
  ]);
};

// 6 — Compter les triangles : 12
PUZZLES.triangles = () => svg([
  poly([[300, 30], [90, 330], [510, 330]], { fill: '#FFF3D6', stroke: C.ink, 'stroke-width': 4 }),
  line(300, 30, 230, 330, { stroke: C.ink, 'stroke-width': 4 }),
  line(300, 30, 370, 330, { stroke: C.ink, 'stroke-width': 4 }),
  line(195, 180, 405, 180, { stroke: C.ink, 'stroke-width': 4 }),
]);

// 7 — Compter les carrés : 14
PUZZLES.squares = () => {
  const out = [rect(180, 60, 240, 240, { fill: '#EAF2FB' })];
  for (let i = 0; i <= 3; i += 1) {
    out.push(line(180 + 80 * i, 60, 180 + 80 * i, 300, { stroke: C.blue, 'stroke-width': 5 }));
    out.push(line(180, 60 + 80 * i, 420, 60 + 80 * i, { stroke: C.blue, 'stroke-width': 5 }));
  }
  return svg(out);
};

// 8 — Horloge à 3 h 15 : 7,5°
PUZZLES.clock = () => {
  const cx = 300;
  const cy = 180;
  const at = (deg, R) => [cx + R * Math.sin((deg * Math.PI) / 180), cy - R * Math.cos((deg * Math.PI) / 180)];
  const out = [circle(cx, cy, 150, { fill: '#FFFFFF', stroke: C.ink, 'stroke-width': 8 })];
  for (let i = 0; i < 60; i += 1) {
    const big = i % 5 === 0;
    const [x1, y1] = at(i * 6, 142);
    const [x2, y2] = at(i * 6, big ? 126 : 134);
    out.push(line(x1, y1, x2, y2, { stroke: C.ink, 'stroke-width': big ? 4 : 1.5 }));
  }
  for (let h = 1; h <= 12; h += 1) out.push(text(...at(h * 30, 108), String(h), { size: 26 }));
  out.push(rect(cx - 38, 236, 76, 32, { rx: 8, fill: '#F1F5F9' }));
  out.push(text(cx, 252, '3:15', { size: 22, fill: C.muted }));
  out.push(line(cx, cy, ...at(90, 92), { stroke: C.ink, 'stroke-width': 6 }));
  out.push(line(cx, cy, ...at(97.5, 64), { stroke: C.blue, 'stroke-width': 11 }));
  out.push(circle(cx, cy, 8, { fill: C.red }));
  return svg(out);
};

// 9 — Trois dés empilés : faces cachées = 21 − 5 = 16
PUZZLES.dice = () => {
  const S = 90;
  const DX = 36;
  const DY = -24;
  const PIPS = {
    3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
    4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]],
    5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
    6: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.5], [0.75, 0.5], [0.25, 0.75], [0.75, 0.75]],
  };
  const die = (x, y, front, top) => {
    const out = [poly([[x + S, y], [x + S + DX, y + DY], [x + S + DX, y + S + DY], [x + S, y + S]], { fill: '#D5DCE4', stroke: C.ink, 'stroke-width': 3 })];
    if (top) {
      out.push(poly([[x, y], [x + S, y], [x + S + DX, y + DY], [x + DX, y + DY]], { fill: '#F7F9FB', stroke: C.ink, 'stroke-width': 3 }));
      PIPS[top].forEach(([u, v]) => out.push(ellipse(x + S * u + DX * (1 - v), y + DY * (1 - v), 7, 4, { fill: C.ink })));
    }
    out.push(rect(x, y, S, S, { fill: '#FFFFFF', stroke: C.ink, 'stroke-width': 3 }));
    PIPS[front].forEach(([u, v]) => out.push(circle(x + S * u, y + S * v, 7.5, { fill: C.ink })));
    return out;
  };
  const x = 220;
  const hidden = [150, 240, 330].map((y) => [
    text(178, y, '?', { size: 30, fill: C.red }),
    line(192, y, 212, y, { stroke: C.red, 'stroke-width': 3 }),
  ]);
  return svg([
    die(x, 240, 6), die(x, 150, 4), die(x, 60, 3, 5),
    hidden,
    rect(400, 100, 160, 160, { rx: 16, fill: '#F3F7FC', stroke: '#D6E2F0', 'stroke-width': 2 }),
    text(480, 135, '1 + 6 = 7', { size: 24, fill: C.muted }),
    text(480, 180, '2 + 5 = 7', { size: 24, fill: C.muted }),
    text(480, 225, '3 + 4 = 7', { size: 24, fill: C.muted }),
  ]);
};

// 10 — Âges : la sœur a toujours 3 ans de moins
PUZZLES.ages = () => svg([
  rect(18, 16, 272, 328, { rx: 20, fill: '#EEF5FF' }),
  rect(310, 16, 272, 328, { rx: 20, fill: '#FFF3E6' }),
  text(154, 46, 'قبل', { size: 28, fill: C.blue, ar: true }),
  text(446, 46, 'توّا', { size: 28, fill: C.blue, ar: true }),
  person(105, 320, { shirt: '#1E88E5' }),
  person(200, 320, { s: 0.78, shirt: '#EC407A', girl: true }),
  person(400, 320, { s: 1.06, shirt: '#5C6BC0', hair: '#BDBDBD', old: true }),
  person(505, 320, { s: 1.0, shirt: '#AB47BC', hair: '#BDBDBD', girl: true }),
  bubble(105, 150, '6'),
  bubble(200, 186, '3'),
  bubble(400, 142, '70'),
  bubble(505, 150, '?', { color: C.red }),
]);

// 11 — Casse-croûte et soda : 250 millimes
PUZZLES.sandwich = () => {
  const sandwich = (x, y) => [
    rect(x - 70, y - 24, 140, 48, { rx: 24, fill: '#E3A857', stroke: '#B07A3A', 'stroke-width': 2.5 }),
    pth(`M${x - 62},${y + 2} q10,-8 20,0 t20,0 t20,0 t20,0 t20,0 t20,0`, { fill: 'none', stroke: '#43A047', 'stroke-width': 6, 'stroke-linecap': 'round' }),
    circle(x - 36, y + 3, 7, { fill: '#E53935' }), circle(x + 4, y + 3, 7, { fill: '#E53935' }), circle(x + 42, y + 3, 7, { fill: '#E53935' }),
    line(x - 42, y - 17, x - 30, y - 11, { stroke: '#B9772F', 'stroke-width': 3 }),
    line(x - 6, y - 17, x + 6, y - 11, { stroke: '#B9772F', 'stroke-width': 3 }),
    line(x + 30, y - 17, x + 42, y - 11, { stroke: '#B9772F', 'stroke-width': 3 }),
  ];
  const can = (x, y) => [
    rect(x - 24, y - 40, 48, 80, { rx: 10, fill: C.red, stroke: '#9B0010', 'stroke-width': 2.5 }),
    ellipse(x, y - 38, 22, 6, { fill: '#CFD8DC', stroke: '#90A4AE', 'stroke-width': 2 }),
    pth(`M${x - 24},${y + 4} q12,-12 24,0 t24,0`, { fill: 'none', stroke: '#FFFFFF', 'stroke-width': 5 }),
    rect(x - 16, y - 28, 6, 56, { rx: 3, fill: '#FFFFFF', opacity: 0.35 }),
  ];
  const row = (y, ops, value) => [
    sandwich(105, y), text(205, y, ops[0], { size: 38 }), can(265, y), text(335, y, ops[1], { size: 38 }),
    text(445, y, value, { size: 44 }), text(540, y, 'د', { size: 34, ar: true }),
  ];
  return svg([
    row(105, ['+', '='], '5.500'),
    line(40, 180, 560, 180, { stroke: '#E6D9BF', 'stroke-width': 2, 'stroke-dasharray': '8 8' }),
    row(260, ['=', '+'], '5.000'),
  ]);
};

// 12 — Escargot dans un puits : 8 jours
PUZZLES.snail = () => {
  const out = [rect(0, 0, W, 110, { fill: '#DCEEFF' }), rect(0, 110, W, 250, { fill: '#E8D3A9' })];
  out.push(rect(250, 110, 100, 236, { fill: '#35424F' }));
  for (let y = 110, i = 0; y < 346; y += 18, i += 1) {
    const h = Math.min(18, 346 - y);
    out.push(rect(i % 2 ? 232 : 236, y, i % 2 ? 18 : 14, h, { fill: '#B0876A', stroke: '#7A5A44', 'stroke-width': 1.5 }));
    out.push(rect(350, y, i % 2 ? 14 : 18, h, { fill: '#B0876A', stroke: '#7A5A44', 'stroke-width': 1.5 }));
  }
  out.push(rect(220, 94, 44, 20, { rx: 6, fill: '#9E9E9E', stroke: '#616161', 'stroke-width': 2 }));
  out.push(rect(336, 94, 44, 20, { rx: 6, fill: '#9E9E9E', stroke: '#616161', 'stroke-width': 2 }));
  // escargot (ببّوش)
  out.push(ellipse(300, 337, 26, 6, { fill: '#E6C79C' }));
  out.push(circle(324, 330, 6, { fill: '#E6C79C' }));
  out.push(line(324, 326, 330, 313, { stroke: '#8D6E63', 'stroke-width': 2 }), line(321, 326, 318, 313, { stroke: '#8D6E63', 'stroke-width': 2 }));
  out.push(circle(298, 323, 14, { fill: '#D4A055', stroke: '#8D5A2B', 'stroke-width': 2 }));
  out.push(pth('M298,323 m-6,0 a6,6 0 1,1 6,6 a3,3 0 1,1 -3,-3', { fill: 'none', stroke: '#8D5A2B', 'stroke-width': 2 }));
  // jour : soleil + flèche verte ; nuit : lune + flèche rouge
  out.push(circle(170, 55, 18, { fill: C.gold }));
  for (let k = 0; k < 8; k += 1) {
    const a = (k * Math.PI) / 4;
    out.push(line(170 + 25 * Math.cos(a), 55 + 25 * Math.sin(a), 170 + 33 * Math.cos(a), 55 + 33 * Math.sin(a), { stroke: C.gold, 'stroke-width': 4 }));
  }
  out.push(circle(430, 55, 20, { fill: C.gold }), circle(441, 47, 17, { fill: '#DCEEFF' }));
  out.push(arrow(170, 320, 170, 196, 'ag', C.green, 8));
  out.push(text(108, 255, '+3 m', { size: 28, fill: C.green }));
  out.push(arrow(430, 190, 430, 296, 'ar', C.red, 8));
  out.push(text(490, 245, '−2 m', { size: 28, fill: C.red }));
  // profondeur
  out.push(line(560, 112, 560, 344, { stroke: C.ink, 'stroke-width': 3 }));
  out.push(line(550, 112, 570, 112, { stroke: C.ink, 'stroke-width': 3 }), line(550, 344, 570, 344, { stroke: C.ink, 'stroke-width': 3 }));
  out.push(rect(532, 212, 56, 32, { rx: 8, fill: '#E8D3A9' }));
  out.push(text(560, 228, '10 m', { size: 20 }));
  return svg(out, { defs: marker('ag', C.green) + marker('ar', C.red) });
};

// 13 — 17 moutons : « tous sont morts sauf 9 »
PUZZLES.sheep = () => {
  const sheep = (x, y, flip) => g([
    line(-12, 10, -12, 27, { stroke: '#3E2723', 'stroke-width': 4 }), line(-4, 12, -4, 28, { stroke: '#3E2723', 'stroke-width': 4 }),
    line(6, 12, 6, 28, { stroke: '#3E2723', 'stroke-width': 4 }), line(14, 10, 14, 27, { stroke: '#3E2723', 'stroke-width': 4 }),
    [[-14, -2, 12], [0, -7, 13], [14, -2, 12], [-8, 7, 12], [8, 7, 12]].map(([cx, cy, r]) => circle(cx, cy, r, { fill: '#FFFFFF', stroke: '#B0BEC5', 'stroke-width': 2 })),
    [[-14, -2, 10], [0, -7, 11], [14, -2, 10], [-8, 7, 10], [8, 7, 10]].map(([cx, cy, r]) => circle(cx, cy, r, { fill: '#FFFFFF' })),
    ellipse(25, -5, 9, 11, { fill: '#3E2723' }),
    ellipse(19, -13, 6, 3, { fill: '#3E2723', transform: 'rotate(-30 19 -13)' }),
    circle(28, -7, 2, { fill: '#FFFFFF' }),
  ], { transform: `translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}` });
  const out = [rect(0, 0, W, H, { fill: '#E8F5E9' })];
  [[6, 80], [6, 178], [5, 276]].forEach(([n, y], r) => {
    const start = n === 6 ? 62 : 110;
    for (let i = 0; i < n; i += 1) out.push(sheep(start + 95 * i, y, (i + r) % 3 === 1));
  });
  return svg(out);
};

// 14 — Course : on dépasse le 2ᵉ → on devient 2ᵉ
PUZZLES.race = () => {
  const runner = (x, feet, shirt, badge, badgeColor = C.ink) => [
    polyline([[x - 2, feet - 30], [x + 12, feet - 15], [x + 9, feet]], { stroke: '#37474F', 'stroke-width': 7 }),
    polyline([[x - 2, feet - 30], [x - 14, feet - 17], [x - 24, feet - 9]], { stroke: '#37474F', 'stroke-width': 7 }),
    line(x + 4, feet - 58, x - 2, feet - 30, { stroke: shirt, 'stroke-width': 12 }),
    polyline([[x - 12, feet - 42], [x + 2, feet - 54], [x + 16, feet - 42]], { stroke: C.skin, 'stroke-width': 5 }),
    circle(x + 7, feet - 70, 10, { fill: C.skin }),
    circle(x + 7, feet - 100, 15, { fill: '#FFFFFF', stroke: badgeColor, 'stroke-width': 3 }),
    text(x + 7, feet - 100, badge, { size: 18, fill: badgeColor }),
  ];
  const out = [rect(0, 0, W, H, { fill: '#8BC34A' }), rect(0, 120, W, 190, { fill: '#C8553D' })];
  [167.5, 215, 262.5].forEach((y) => out.push(line(0, y, W, y, { stroke: '#FFFFFF', 'stroke-width': 3, opacity: 0.8 })));
  for (let y = 120, i = 0; y < 310; y += 10, i += 1) {
    out.push(rect(560, y, 10, 10, { fill: i % 2 ? '#FFFFFF' : '#212121' }), rect(570, y, 10, 10, { fill: i % 2 ? '#212121' : '#FFFFFF' }));
  }
  out.push(runner(480, 160, '#1E88E5', '1'));
  out.push(runner(340, 208, '#FFB300', '2'));
  out.push([0, 14, 28].map((d) => line(318 + d / 3, 252 - 60 + d, 344 + d / 3, 252 - 60 + d, { stroke: '#FFFFFF', 'stroke-width': 3, opacity: 0.9 })));
  out.push(runner(376, 256, C.red, '?', C.red));
  out.push(runner(190, 302, '#7E57C2', '4'));
  return svg(out);
};

// 15 — Couper une bûche : 2 coupes = 6 min → 5 coupes = 15 min
PUZZLES.log = () => {
  const log = (x1, x2, y, cuts) => [
    rect(x1, y - 26, x2 - x1, 52, { rx: 12, fill: '#A1683A', stroke: '#6D4220', 'stroke-width': 3 }),
    line(x1 + 20, y - 10, x2 - 40, y - 10, { stroke: '#8A5530', 'stroke-width': 2 }),
    line(x1 + 50, y + 9, x2 - 70, y + 9, { stroke: '#8A5530', 'stroke-width': 2 }),
    ellipse(x2, y, 14, 26, { fill: '#E3B778', stroke: '#6D4220', 'stroke-width': 3 }),
    ellipse(x2, y, 8, 15, { fill: 'none', stroke: '#B5803A', 'stroke-width': 2 }),
    ellipse(x2, y, 3, 6, { fill: 'none', stroke: '#B5803A', 'stroke-width': 2 }),
    cuts.map((c) => line(c, y - 38, c, y + 38, { stroke: C.red, 'stroke-width': 3.5, 'stroke-dasharray': '7 5' })),
  ];
  return svg([
    log(50, 410, 100, [170, 290]),
    text(230, 158, '3 طراف', { size: 22, fill: C.muted, ar: true }),
    stopwatch(510, 104, '6'),
    text(510, 162, 'دقايق', { size: 18, fill: C.muted, ar: true }),
    log(50, 410, 250, [110, 170, 230, 290, 350]),
    text(230, 308, '6 طراف', { size: 22, fill: C.muted, ar: true }),
    stopwatch(510, 254, '?', C.red),
  ]);
};

// 16 — Clôture de 20 m, un poteau tous les 2 m : 11 poteaux
PUZZLES.fence = () => {
  const post = (x) => poly([[x - 8, 280], [x - 8, 172], [x, 158], [x + 8, 172], [x + 8, 280]], { fill: C.wood, stroke: C.woodDark, 'stroke-width': 2.5 });
  const rails = (x1, x2, dashed) => [195, 245].map((y) => line(x1, y, x2, y, {
    stroke: '#A1887F', 'stroke-width': dashed ? 5 : 8, 'stroke-dasharray': dashed ? '10 12' : undefined,
  }));
  return svg([
    rect(0, 0, W, 280, { fill: '#E3F2FD' }), rect(0, 280, W, 80, { fill: '#C5E1A5' }),
    rails(60, 156), rails(156, 492, true), rails(492, 540),
    [60, 108, 156, 492, 540].map(post),
    text(324, 150, '…', { size: 44, fill: C.muted }),
    arrow(84, 132, 64, 132, 'a2', C.ink, 3), arrow(84, 132, 104, 132, 'a2', C.ink, 3),
    text(84, 112, '2 m', { size: 18 }),
    arrow(300, 312, 64, 312, 'a2', C.ink, 3), arrow(300, 312, 536, 312, 'a2', C.ink, 3),
    rect(268, 298, 64, 28, { rx: 8, fill: '#C5E1A5' }),
    text(300, 312, '20 m', { size: 22 }),
  ], { defs: marker('a2', C.ink) });
};

// 17 — Boulangers : 5 minutes
PUZZLES.bakers = () => {
  const hat = (x, y) => [
    [[-16, -6, 16], [0, -16, 18], [16, -6, 16]].map(([dx, dy, r]) => circle(x + dx, y + dy, r, { fill: '#FFFFFF', stroke: '#90A4AE', 'stroke-width': 2.5 })),
    [[-16, -6, 14], [0, -16, 16], [16, -6, 14]].map(([dx, dy, r]) => circle(x + dx, y + dy, r, { fill: '#FFFFFF' })),
    rect(x - 26, y + 2, 52, 22, { rx: 4, fill: '#FFFFFF', stroke: '#90A4AE', 'stroke-width': 2.5 }),
  ];
  const bread = (x, y) => [
    circle(x, y, 30, { fill: '#E3A857', stroke: '#B9772F', 'stroke-width': 3 }),
    circle(x, y, 20, { fill: 'none', stroke: '#C98A45', 'stroke-width': 2 }),
    [[-8, -6], [6, -10], [10, 6], [-4, 10], [0, 0], [-14, 4]].map(([dx, dy]) => ellipse(x + dx, y + dy, 2.5, 1.5, { fill: '#FFF3D6' })),
  ];
  const row = (y, n, time, color) => [
    hat(80, y), text(158, y, `×${n}`, { size: 30 }),
    bread(260, y), text(338, y, `×${n}`, { size: 30 }),
    stopwatch(480, y + 4, time, color),
  ];
  return svg([
    row(100, 5, '5'),
    text(480, 160, 'دقايق', { size: 18, fill: C.muted, ar: true }),
    line(40, 182, 560, 182, { stroke: '#E6D9BF', 'stroke-width': 2, 'stroke-dasharray': '8 8' }),
    row(262, 100, '?', C.red),
  ]);
};

// 18 — Algues qui doublent chaque jour : jour 29
PUZZLES.algae = () => {
  const pad = (x, y, r, rot) => {
    const p = (a) => [x + r * Math.cos(((a + rot) * Math.PI) / 180), y + r * Math.sin(((a + rot) * Math.PI) / 180)];
    const [x1, y1] = p(20);
    const [x2, y2] = p(-20);
    return pth(`M${r1(x)},${r1(y)} L${r1(x1)},${r1(y1)} A${r},${r} 0 1 1 ${r1(x2)},${r1(y2)} Z`, { fill: '#43A047', stroke: '#2E7D32', 'stroke-width': 1.5 });
  };
  const full = [];
  for (let row = 0, y = 112; y <= 292; y += 26, row += 1) {
    for (let x = 340 + (row % 2 ? 15 : 0); x <= 562; x += 30) full.push(pad(x, y, 18, (x * 7 + y * 13) % 360));
  }
  return svg([
    text(150, 62, 'النهار 1', { size: 26, fill: C.blue, ar: true }),
    text(450, 62, 'النهار 30', { size: 26, fill: C.blue, ar: true }),
    ellipse(150, 205, 105, 85, { fill: '#4FA3D9', stroke: '#2C7FB8', 'stroke-width': 3 }),
    pad(150, 205, 18, 30),
    ellipse(450, 205, 105, 85, { fill: '#4FA3D9' }),
    g(full, { 'clip-path': 'url(#pond)' }),
    ellipse(450, 205, 105, 85, { fill: 'none', stroke: '#2C7FB8', 'stroke-width': 3 }),
    text(300, 180, '×2', { size: 30, fill: C.green }),
    text(300, 214, 'كل نهار', { size: 18, fill: C.muted, ar: true }),
    arrow(268, 244, 330, 244, 'ag', C.green, 5),
  ], { defs: `<clipPath id="pond"><ellipse cx="450" cy="205" rx="105" ry="85"/></clipPath>${marker('ag', C.green)}` });
};

// 19 — Chaussettes dans le noir : 3
PUZZLES.socks = () => {
  const sock = (x, y, rot, black, s = 1) => g([
    pth('M-10,-30 L10,-30 L10,4 Q10,10 16,10 L28,10 Q36,10 36,19 Q36,28 27,28 L0,28 Q-10,28 -10,16 Z', {
      fill: black ? '#263238' : '#FAFAFA', stroke: black ? '#000000' : '#90A4AE', 'stroke-width': 2,
    }),
    rect(-10, -30, 20, 8, { fill: black ? '#546E7A' : '#CFD8DC' }),
  ], { transform: `translate(${x} ${y}) rotate(${rot}) scale(${s})` });
  const pile = [
    [240, 150, 10, 1], [175, 175, -20, 1], [215, 186, 30, 0], [258, 170, -60, 1], [300, 182, 15, 0], [340, 172, -35, 1],
    [385, 186, 50, 0], [425, 175, -10, 1], [200, 202, 80, 0], [282, 206, -80, 1], [360, 204, 100, 0], [440, 202, 20, 0],
  ];
  return svg([
    poly([[150, 140], [450, 140], [482, 215], [118, 215]], { fill: '#3E2723' }),
    pile.map(([x, y, r, b]) => sock(x, y, r, b, 0.9)),
    rect(110, 212, 380, 108, { rx: 8, fill: C.wood, stroke: C.woodDark, 'stroke-width': 3 }),
    rect(265, 252, 70, 16, { rx: 8, fill: '#D7CCC8', stroke: C.woodDark, 'stroke-width': 2 }),
    rect(0, 0, W, H, { fill: '#0B1A33', opacity: 0.3 }),
    circle(535, 55, 22, { fill: '#FFE082' }), circle(546, 47, 19, { fill: '#4B5466' }),
    rect(26, 22, 262, 72, { rx: 16, fill: '#FFFFFF', opacity: 0.92 }),
    sock(70, 60, 0, 1, 0.75), text(125, 58, '×10', { size: 28 }),
    sock(195, 60, 0, 0, 0.75), text(250, 58, '×10', { size: 28 }),
  ], { bg: '#F3EEE6' });
};

// 20 — Famille : Sami + 3 sœurs = 4 enfants
PUZZLES.family = () => {
  const mini = (x, y) => [
    circle(x - 14, y, 10, { fill: C.skin }),
    pth(`M${x - 24},${y - 1} A10,10 0 0 1 ${x - 4},${y - 1} Q${x - 14},${y - 7} ${x - 24},${y - 1}Z`, { fill: '#3E2723' }),
    text(x + 15, y, '×1', { size: 20 }),
  ];
  const girls = [[95, '#EC407A'], [185, '#AB47BC'], [275, '#FFA726']];
  return svg([
    girls.map(([x, c]) => person(x, 318, { s: 0.85, shirt: c, girl: true })),
    girls.map(([x]) => [bubble(x, 178, '', { w: 70 }), mini(x, 178)]),
    person(420, 318, { s: 1.0, shirt: '#1E88E5' }),
    text(420, 342, 'سامي', { size: 22, fill: C.blue, ar: true }),
    text(530, 200, '?', { size: 80, fill: C.red }),
  ]);
};

// 21 — Bateau et échelle : la marée soulève le bateau
PUZZLES.boat = () => {
  const out = [rect(0, 0, W, 230, { fill: '#BFE3FF' })];
  out.push(line(320, 170, 320, 40, { stroke: '#6D4C41', 'stroke-width': 5 }));
  out.push(rect(322, 42, 38, 26, { fill: C.red }), circle(341, 55, 8, { fill: '#FFFFFF' }), circle(343, 55, 5, { fill: C.red }));
  out.push(rect(170, 120, 100, 50, { rx: 6, fill: '#FFFFFF', stroke: C.blue, 'stroke-width': 3 }));
  out.push(circle(198, 142, 8, { fill: '#9FD3FF', stroke: C.blue, 'stroke-width': 2 }), circle(242, 142, 8, { fill: '#9FD3FF', stroke: C.blue, 'stroke-width': 2 }));
  out.push(poly([[90, 170], [480, 170], [440, 250], [130, 250]], { fill: '#FFFFFF', stroke: C.blue, 'stroke-width': 4 }));
  out.push(poly([[95, 180], [475, 180], [469, 193], [101, 193]], { fill: C.blue }));
  // échelle de corde
  out.push(line(395, 128, 395, 332, { stroke: '#8D6E63', 'stroke-width': 4 }), line(425, 128, 425, 332, { stroke: '#8D6E63', 'stroke-width': 4 }));
  for (let y = 140; y <= 320; y += 20) out.push(line(395, y, 425, y, { stroke: '#A1887F', 'stroke-width': 5 }));
  out.push(line(444, 200, 444, 220, { stroke: C.ink, 'stroke-width': 2 }), line(438, 200, 450, 200, { stroke: C.ink, 'stroke-width': 2 }), line(438, 220, 450, 220, { stroke: C.ink, 'stroke-width': 2 }));
  out.push(text(452, 210, '20 cm', { size: 15, anchor: 'start' }));
  // la mer
  out.push(rect(0, 228, W, 132, { fill: '#2A7BD0', opacity: 0.88 }));
  out.push(pth('M0,236 q20,-8 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0', { fill: 'none', stroke: '#FFFFFF', 'stroke-width': 3, opacity: 0.6 }));
  out.push(arrow(545, 330, 545, 258, 'ay', C.gold, 8));
  out.push(text(545, 205, '+20 cm', { size: 22, fill: C.ink }));
  out.push(text(545, 178, 'كل ساعة', { size: 18, fill: C.muted, ar: true }));
  return svg(out, { defs: marker('ay', C.gold) });
};

// 22 — Balances : ● ▲ = 9 ■
PUZZLES.scales = () => {
  const shape = (k, x, bottom) => {
    if (k === 'c') return circle(x, bottom - 10, 10, { fill: C.red });
    if (k === 't') return poly([[x - 10, bottom], [x + 10, bottom], [x, bottom - 18]], { fill: C.blue });
    return rect(x - 8.5, bottom - 17, 17, 17, { fill: '#F2B705' });
  };
  const onPan = (px, items) => {
    if (items.length === 4) {
      return items.map((k, i) => shape(k, px + (i % 2 ? 11 : -11), i < 2 ? 186 : 166));
    }
    return items.map((k, i) => shape(k, px + (i - (items.length - 1) / 2) * 22, 186));
  };
  const balance = (cx, left, right) => {
    const lx = cx - 62;
    const rx = cx + 62;
    const pan = (px) => [
      line(px, 120, px - 28, 188, { stroke: '#90A4AE', 'stroke-width': 2 }), line(px, 120, px + 28, 188, { stroke: '#90A4AE', 'stroke-width': 2 }),
      pth(`M${px - 30},188 Q${px},214 ${px + 30},188 Z`, { fill: '#B0BEC5', stroke: '#607D8B', 'stroke-width': 2 }),
    ];
    return [
      poly([[cx - 34, 322], [cx + 34, 322], [cx + 12, 300], [cx - 12, 300]], { fill: C.wood }),
      line(cx, 300, cx, 120, { stroke: C.woodDark, 'stroke-width': 6 }),
      line(lx, 120, rx, 120, { stroke: C.woodDark, 'stroke-width': 6 }),
      circle(cx, 120, 7, { fill: C.gold, stroke: C.woodDark, 'stroke-width': 2 }),
      pan(lx), pan(rx),
      typeof left === 'string' ? left : onPan(lx, left),
      typeof right === 'string' ? right : onPan(rx, right),
    ];
  };
  return svg([
    balance(105, ['c', 'c'], ['t', 't', 't', 't']),
    balance(300, ['t'], ['s', 's', 's']),
    balance(495, ['c', 't'], [text(495 + 62 - 12, 172, '?', { size: 28, fill: C.red }), shape('s', 495 + 62 + 14, 186)].join('')),
    text(105, 60, '1', { size: 24, fill: C.muted }), text(300, 60, '2', { size: 24, fill: C.muted }), text(495, 60, '3', { size: 24, fill: C.muted }),
  ]);
};

// 23 — Triangles de nombres : bas-gauche × bas-droite − haut
PUZZLES['number-triangles'] = () => {
  const tri = (cx, top, left, right, center) => [
    poly([[cx, 70], [cx - 85, 290], [cx + 85, 290]], { fill: '#FFF8E7', stroke: C.blue, 'stroke-width': 4 }),
    text(cx, 128, top, { size: 28 }),
    text(cx - 46, 266, left, { size: 28 }),
    text(cx + 46, 266, right, { size: 28 }),
    circle(cx, 205, 25, { fill: center === '?' ? '#FFE3E3' : C.gold }),
    text(cx, 205, center, { size: 26, fill: center === '?' ? C.red : C.ink }),
  ];
  return svg([tri(110, '3', '4', '5', '17'), tri(300, '2', '6', '3', '16'), tri(490, '5', '7', '4', '?')]);
};

// 24 — Pyramide : chaque brique = somme des deux du dessous → 5
PUZZLES.pyramid = () => {
  const BW = 100;
  const BH = 56;
  const rows = [
    { y: 284, x0: 100, cells: ['3', '?', '4', '1'] },
    { y: 228, x0: 150, cells: ['', '', '5'] },
    { y: 172, x0: 200, cells: ['', ''] },
    { y: 116, x0: 250, cells: ['31'] },
  ];
  const out = [];
  rows.forEach(({ y, x0, cells }) => cells.forEach((c, i) => {
    const q = c === '?';
    out.push(rect(x0 + BW * i, y, BW, BH, { fill: q ? '#FFE3E3' : '#F4D6A0', stroke: '#B5803A', 'stroke-width': 3 }));
    if (c) out.push(text(x0 + BW * i + BW / 2, y + BH / 2, c, { size: 30, fill: q ? C.red : C.ink }));
  }));
  return svg(out);
};

// 25 — Carré magique (somme 15) : 6
PUZZLES['magic-square'] = () => {
  const cell = 76;
  const x0 = 186;
  const y0 = 66;
  const vals = { '0,0': '2', '1,1': '5', '2,1': '3', '0,2': '?' };
  const out = [rect(x0, y0, cell * 3, cell * 3, { fill: '#FFFFFF' })];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const v = vals[`${r},${c}`];
      if (v === '?') out.push(rect(x0 + c * cell, y0 + r * cell, cell, cell, { fill: '#FFE3E3' }));
      if (v) out.push(text(x0 + c * cell + cell / 2, y0 + r * cell + cell / 2, v, { size: 36, fill: v === '?' ? C.red : C.ink }));
    }
  }
  for (let i = 0; i <= 3; i += 1) {
    out.push(line(x0 + i * cell, y0, x0 + i * cell, y0 + 3 * cell, { stroke: C.blue, 'stroke-width': 4 }));
    out.push(line(x0, y0 + i * cell, x0 + 3 * cell, y0 + i * cell, { stroke: C.blue, 'stroke-width': 4 }));
  }
  const badge = (x, y) => [circle(x, y, 16, { fill: '#FFF3D6', stroke: C.gold, 'stroke-width': 2 }), text(x, y, '15', { size: 15, fill: C.muted })];
  [0, 1, 2].forEach((i) => {
    out.push(badge(x0 + 3 * cell + 30, y0 + i * cell + cell / 2));
    out.push(badge(x0 + i * cell + cell / 2, y0 + 3 * cell + 30));
  });
  out.push(badge(x0 + 3 * cell + 30, y0 + 3 * cell + 30), badge(x0 - 30, y0 + 3 * cell + 30));
  return svg(out);
};

// 26 — Suite : 2, 6, 12, 20, 30 → 42
PUZZLES.sequence = () => svg(['2', '6', '12', '20', '30', '?'].map((v, i) => {
  const x = 30 + 92 * i;
  const q = v === '?';
  return [
    rect(x + 3, 133, 78, 104, { rx: 12, fill: '#D6E2F0' }),
    rect(x, 128, 78, 104, { rx: 12, fill: q ? '#FFE3E3' : '#FFFFFF', stroke: q ? C.red : C.blue, 'stroke-width': 3 }),
    text(x + 39, 180, v, { size: 40, fill: q ? C.red : C.ink }),
  ];
}));

// 27 — Roue : chaque nombre fait 3 fois celui d'en face → 9
PUZZLES.wheel = () => {
  const cx = 300;
  const cy = 180;
  const R = 150;
  const p = (a, r = R) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const vals = ['2', '5', '3', '6', '15', '?'];
  const out = [];
  vals.forEach((v, k) => {
    const a1 = -90 + 60 * k;
    const [x1, y1] = p(a1);
    const [x2, y2] = p(a1 + 60);
    out.push(pth(`M${cx},${cy} L${r1(x1)},${r1(y1)} A${R},${R} 0 0 1 ${r1(x2)},${r1(y2)} Z`, {
      fill: v === '?' ? '#FFE3E3' : k % 2 ? '#FFF3D6' : '#EAF2FB', stroke: C.blue, 'stroke-width': 3,
    }));
    out.push(text(...p(a1 + 30, 98), v, { size: 38, fill: v === '?' ? C.red : C.ink }));
  });
  out.push(circle(cx, cy, 24, { fill: '#FFFFFF', stroke: C.blue, 'stroke-width': 3 }));
  out.push(circle(cx, cy, 7, { fill: C.red }));
  return svg(out);
};

// 28 — Tableau : a² + b² → 40
PUZZLES['number-grid'] = () => {
  const rows = [['1', '3', '10'], ['4', '1', '17'], ['3', '5', '34'], ['2', '6', '?']];
  const out = [];
  rows.forEach(([a, b, c], i) => {
    const y = 55 + 80 * i;
    const q = c === '?';
    out.push(rect(134, y - 29, 72, 58, { rx: 12, fill: '#FFFFFF', stroke: C.blue, 'stroke-width': 3 }), text(170, y, a, { size: 32 }));
    out.push(rect(224, y - 29, 72, 58, { rx: 12, fill: '#FFFFFF', stroke: C.blue, 'stroke-width': 3 }), text(260, y, b, { size: 32 }));
    out.push(arrow(318, y, 372, y, 'ab', C.muted, 5));
    out.push(rect(400, y - 29, 96, 58, { rx: 12, fill: q ? '#FFE3E3' : '#FFF3D6', stroke: q ? C.red : C.gold, 'stroke-width': 3 }));
    out.push(text(448, y, c, { size: 32, fill: q ? C.red : C.ink }));
  });
  return svg(out, { defs: marker('ab', C.muted) });
};

// 29 — Fils emmêlés : Mariem → cadeau
PUZZLES.strings = () => {
  const kids = [[120, 'سامي', '#1E88E5'], [300, 'مريم', '#EC407A'], [480, 'يوسف', '#43A047']];
  const paths = [
    'M120,70 C120,170 430,110 410,200 S480,260 480,300',
    'M300,70 C300,160 540,170 440,230 S150,230 120,300',
    'M480,70 C480,170 140,120 180,210 S300,250 300,300',
  ];
  const none = (x) => [circle(x, 322, 20, { fill: '#ECEFF1', stroke: '#B0BEC5', 'stroke-width': 3 }),
    line(x - 8, 314, x + 8, 330, { stroke: '#90A4AE', 'stroke-width': 4 }), line(x + 8, 314, x - 8, 330, { stroke: '#90A4AE', 'stroke-width': 4 })];
  return svg([
    paths.map((d) => pth(d, { fill: 'none', stroke: '#546E7A', 'stroke-width': 5, 'stroke-linecap': 'round' })),
    kids.map(([x, name, c]) => [rect(x - 50, 20, 100, 38, { rx: 19, fill: c }), text(x, 39, name, { size: 22, fill: '#FFFFFF', ar: true }),
      circle(x, 70, 7, { fill: '#546E7A' })]),
    // cadeau
    rect(96, 302, 48, 42, { rx: 4, fill: C.red }), rect(116, 302, 8, 42, { fill: C.gold }),
    rect(92, 296, 56, 12, { rx: 3, fill: '#C40010' }), rect(116, 296, 8, 12, { fill: C.gold }),
    ellipse(110, 290, 10, 6, { fill: 'none', stroke: C.gold, 'stroke-width': 4 }), ellipse(130, 290, 10, 6, { fill: 'none', stroke: C.gold, 'stroke-width': 4 }),
    none(300), none(480),
  ]);
};

// 30 — +50 % puis −50 % : 75
PUZZLES.price = () => {
  const tag = (cx, cy, label, fill, color) => [
    poly([[cx - 48, cy - 32], [cx + 28, cy - 32], [cx + 50, cy], [cx + 28, cy + 32], [cx - 48, cy + 32]], { fill, stroke: '#B5803A', 'stroke-width': 3 }),
    circle(cx + 28, cy, 6, { fill: '#FFFFFF', stroke: '#B5803A', 'stroke-width': 2 }),
    text(cx - 8, cy, label, { size: 32, fill: color }),
  ];
  return svg([
    tag(90, 180, '100', '#FFF3D6', C.ink),
    arrow(150, 180, 246, 180, 'ag', C.green, 6), text(198, 140, '+50%', { size: 26, fill: C.green }),
    tag(305, 180, '?', '#F1F5F9', C.muted),
    arrow(365, 180, 461, 180, 'ar', C.red, 6), text(413, 140, '−50%', { size: 26, fill: C.red }),
    tag(520, 180, '?', '#FFE3E3', C.red),
  ], { defs: marker('ag', C.green) + marker('ar', C.red) });
};

// 31 — Mois de 28 jours : tous !
PUZZLES.months = () => {
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return svg(days.map((d, i) => {
    const x = 30 + 140 * (i % 4);
    const y = 25 + 112 * Math.floor(i / 4);
    const feb = i === 1;
    return [
      rect(x, y, 115, 90, { rx: 10, fill: '#FFFFFF', stroke: feb ? C.gold : '#CFD8DC', 'stroke-width': feb ? 4 : 2 }),
      rect(x, y, 115, 26, { rx: 10, fill: C.red }), rect(x, y + 14, 115, 12, { fill: C.red }),
      text(x + 57.5, y + 13, String(i + 1), { size: 16, fill: '#FFFFFF' }),
      text(x + 57.5, y + 58, String(d), { size: 32, fill: feb ? C.red : C.ink }),
    ];
  }));
};

/* ---------- Énigmes 32 à 45 ---------- */
// Cartes alignées (suites de nombres)
function cards(values, { color = C.blue, w = 70, gap = 12, y = 130, h = 96, size = 38 } = {}) {
  const x0 = (W - (values.length * w + (values.length - 1) * gap)) / 2;
  return values.map((v, i) => {
    const x = x0 + (w + gap) * i;
    const q = v === '?';
    return [
      rect(x + 3, y + 5, w, h, { rx: 12, fill: '#E1D5F0' }),
      rect(x, y, w, h, { rx: 12, fill: q ? '#FFE3E3' : '#FFFFFF', stroke: q ? C.red : color, 'stroke-width': 3 }),
      text(x + w / 2, y + h / 2, v, { size: v.length > 2 ? size * 0.8 : size, fill: q ? C.red : C.ink }),
    ];
  });
}

// Petite cloche dorée
const bellIcon = (x, y, s = 1) => g([
  pth('M-14,8 Q-14,-16 0,-16 Q14,-16 14,8 L18,12 L-18,12 Z', { fill: C.gold, stroke: '#B5803A', 'stroke-width': 2 }),
  circle(0, -18, 3, { fill: '#B5803A' }),
  circle(0, 16, 4, { fill: '#B5803A' }),
], { transform: `translate(${x} ${y}) scale(${s})` });

// Balance à deux plateaux (fléau horizontal) : plateaux à cx ± half
function twoPans(cx, half, { top = 100, pan = 196, width = 62 } = {}) {
  const p = (px) => [
    line(px, top, px - width / 2 + 4, pan, { stroke: '#90A4AE', 'stroke-width': 2 }),
    line(px, top, px + width / 2 - 4, pan, { stroke: '#90A4AE', 'stroke-width': 2 }),
    pth(`M${px - width / 2},${pan} Q${px},${pan + 26} ${px + width / 2},${pan} Z`, { fill: '#B0BEC5', stroke: '#607D8B', 'stroke-width': 2 }),
  ];
  return [
    poly([[cx - 40, 330], [cx + 40, 330], [cx + 14, 306], [cx - 14, 306]], { fill: C.wood }),
    line(cx, 306, cx, top, { stroke: C.woodDark, 'stroke-width': 7 }),
    line(cx - half, top, cx + half, top, { stroke: C.woodDark, 'stroke-width': 7 }),
    circle(cx, top, 8, { fill: C.gold, stroke: C.woodDark, 'stroke-width': 2 }),
    p(cx - half), p(cx + half),
  ];
}

// 32 — Suite de Fibonacci : 1, 1, 2, 3, 5, 8 → 13
PUZZLES.fibonacci = () => svg(cards(['1', '1', '2', '3', '5', '8', '?'], { color: '#6A1B9A' }));

// 33 — Poignées de main : 5 amis → 10
PUZZLES.handshakes = () => {
  const cx = 300;
  const cy = 182;
  const shirts = ['#1E88E5', '#EC407A', '#43A047', '#FFA726', '#AB47BC'];
  const pos = shirts.map((_, k) => {
    const a = ((-90 + 72 * k) * Math.PI) / 180;
    return [cx + 175 * Math.cos(a), cy + 118 * Math.sin(a)];
  });
  const out = [];
  // Le 1er ami (en haut) serre la main des 4 autres
  pos.slice(1).forEach(([x, y]) => out.push(line(pos[0][0], pos[0][1], x, y, { stroke: C.green, 'stroke-width': 4, 'stroke-dasharray': '10 8' })));
  pos.forEach(([x, y], k) => out.push(person(x, y + 32, { s: 0.55, shirt: shirts[k], girl: k % 2 === 1 })));
  out.push(text(cx, cy + 6, '?', { size: 64, fill: C.red }));
  return svg(out);
};

// 34 — Horloge qui sonne : 6 coups en 5 s → 12 coups en 11 s
PUZZLES.bell = () => {
  const ticks = [];
  for (let k = 0; k < 12; k += 1) {
    const a = (k * 30 * Math.PI) / 180;
    ticks.push(line(110 + 62 * Math.sin(a), 180 - 62 * Math.cos(a), 110 + 72 * Math.sin(a), 180 - 72 * Math.cos(a), { stroke: C.ink, 'stroke-width': k % 3 ? 3 : 6 }));
  }
  return svg([
    circle(110, 180, 86, { fill: '#FFFFFF', stroke: C.woodDark, 'stroke-width': 10 }),
    ticks,
    line(110, 180, 110, 124, { stroke: C.ink, 'stroke-width': 5 }),
    line(110, 180, 110, 226, { stroke: C.ink, 'stroke-width': 7 }),
    circle(110, 180, 7, { fill: C.red }),
    bellIcon(260, 105), text(330, 105, '× 6', { size: 34 }), text(400, 105, '=', { size: 34 }), stopwatch(500, 110, '5s'),
    bellIcon(260, 262), text(338, 262, '× 12', { size: 34 }), text(400, 262, '=', { size: 34 }), stopwatch(500, 268, '?', C.red),
  ]);
};

// 35 — Âges : la mère 40, la fille 10 → dans 20 ans (60 = 2 × 30)
PUZZLES.mother = () => svg([
  person(190, 330, { s: 1.15, shirt: '#EC407A', girl: true }),
  bubble(190, 150, '40', { w: 76, size: 32 }),
  person(330, 330, { s: 0.72, shirt: '#FFA726', girl: true, hair: '#6D4C41' }),
  bubble(330, 206, '10', { w: 70, size: 30 }),
  text(480, 140, '×2', { size: 54, fill: C.green }),
  text(480, 240, '?', { size: 90, fill: C.red }),
]);

// 36 — Train et tunnel : 100 m + 200 m à 10 m/s → 30 s
PUZZLES.tunnel = () => {
  const ground = 268;
  // Échelle : 200 m de tunnel = 220 px → le train de 100 m fait 110 px (2 wagons + l'avant)
  const car = (x) => [
    rect(x, ground - 52, 42, 40, { rx: 6, fill: C.red, stroke: '#9B0010', 'stroke-width': 2 }),
    rect(x + 6, ground - 44, 12, 14, { rx: 3, fill: '#9FD3FF' }), rect(x + 24, ground - 44, 12, 14, { rx: 3, fill: '#9FD3FF' }),
    circle(x + 10, ground - 8, 7, { fill: '#263238' }), circle(x + 32, ground - 8, 7, { fill: '#263238' }),
  ];
  const dim = (x1, x2, y, label, color) => [
    line(x1, y, x2, y, { stroke: color, 'stroke-width': 3 }),
    line(x1, y - 9, x1, y + 9, { stroke: color, 'stroke-width': 3 }), line(x2, y - 9, x2, y + 9, { stroke: color, 'stroke-width': 3 }),
    rect((x1 + x2) / 2 - 38, y - 15, 76, 30, { rx: 8, fill: '#FFFFFF', stroke: color, 'stroke-width': 2 }),
    text((x1 + x2) / 2, y, label, { size: 18, fill: C.ink }),
  ];
  return svg([
    rect(0, 0, W, ground, { fill: '#D6ECFF' }),
    poly([[250, ground], [330, 120], [400, 70], [470, 110], [560, ground]], { fill: '#A1887F', stroke: '#6D4C41', 'stroke-width': 3 }),
    rect(300, ground - 66, 220, 66, { fill: '#3E2723' }),
    pth(`M300,${ground} L300,${ground - 50} Q300,${ground - 72} 322,${ground - 72} L322,${ground}Z`, { fill: '#5D4037' }),
    pth(`M520,${ground} L520,${ground - 50} Q520,${ground - 72} 498,${ground - 72} L498,${ground}Z`, { fill: '#5D4037' }),
    rect(0, ground, W, H - ground, { fill: '#8D6E63' }),
    line(0, ground + 2, W, ground + 2, { stroke: '#455A64', 'stroke-width': 4 }),
    car(130), car(174),
    poly([[216, ground - 52], [240, ground - 40], [240, ground - 12], [216, ground - 12]], { fill: C.red, stroke: '#9B0010', 'stroke-width': 2 }),
    dim(130, 240, 150, '100 m', C.ink),
    arrow(140, 95, 230, 95, 'at', C.green, 6), text(185, 66, '10 m/s', { size: 22, fill: C.green }),
    dim(300, 520, 312, '200 m', '#FFFFFF'),
  ], { defs: marker('at', C.green) });
};

// 37 — Escaliers : 1 → 3 = 40 marches (2 volées) ; 1 → 6 = 5 volées = 100
PUZZLES.stairs = () => {
  const lvl = (k) => 318 - (k - 1) * 54; // niveau du palier k (1 en bas, 6 en haut)
  const out = [rect(150, 30, 300, 296, { rx: 6, fill: '#ECEFF1', stroke: '#90A4AE', 'stroke-width': 3 })];
  for (let k = 1; k <= 6; k += 1) {
    out.push(line(150, lvl(k), 450, lvl(k), { stroke: '#B0BEC5', 'stroke-width': 3 }));
    out.push(circle(124, lvl(k), 16, { fill: k <= 3 ? '#E8F5E9' : '#FFF3E0', stroke: k <= 3 ? C.green : C.gold, 'stroke-width': 2 }));
    out.push(text(124, lvl(k), String(k), { size: 18 }));
  }
  // une volée = 6 petites marches, en zigzag
  for (let k = 1; k <= 5; k += 1) {
    const up = k % 2 === 1;
    const xa = up ? 190 : 410;
    const xb = up ? 410 : 190;
    const pts = [[xa, lvl(k)]];
    for (let i = 1; i <= 6; i += 1) {
      const x = xa + ((xb - xa) * i) / 6;
      const y = lvl(k) - (54 * i) / 6;
      pts.push([pts[pts.length - 1][0], y], [x, y]);
    }
    out.push(polyline(pts, { stroke: k <= 2 ? C.green : '#90A4AE', 'stroke-width': k <= 2 ? 5 : 4 }));
  }
  // accolades : 1 → 3 = 40 ; 1 → 6 = ?
  out.push(line(478, lvl(1), 478, lvl(3), { stroke: C.green, 'stroke-width': 5 }));
  out.push(line(470, lvl(1), 486, lvl(1), { stroke: C.green, 'stroke-width': 5 }), line(470, lvl(3), 486, lvl(3), { stroke: C.green, 'stroke-width': 5 }));
  out.push(text(512, (lvl(1) + lvl(3)) / 2, '40', { size: 28, fill: C.green }));
  out.push(line(548, lvl(1), 548, lvl(6), { stroke: C.red, 'stroke-width': 5 }));
  out.push(line(540, lvl(1), 556, lvl(1), { stroke: C.red, 'stroke-width': 5 }), line(540, lvl(6), 556, lvl(6), { stroke: C.red, 'stroke-width': 5 }));
  out.push(text(576, (lvl(1) + lvl(6)) / 2, '?', { size: 36, fill: C.red }));
  return svg(out);
};

// 38 — Jour de la semaine : dimanche + 100 jours → mardi
PUZZLES.weekday = () => {
  const sheet = (x, head, body, color) => [
    rect(x + 4, 88, 170, 200, { rx: 14, fill: '#D6E2F0' }),
    rect(x, 84, 170, 200, { rx: 14, fill: '#FFFFFF', stroke: '#CFD8DC', 'stroke-width': 2 }),
    rect(x, 84, 170, 50, { rx: 14, fill: color }), rect(x, 114, 170, 20, { fill: color }),
    circle(x + 45, 84, 8, { fill: '#90A4AE' }), circle(x + 125, 84, 8, { fill: '#90A4AE' }),
    text(x + 85, 109, head, { size: 24, fill: '#FFFFFF', ar: true }),
    text(x + 85, 210, body, { size: body === '?' ? 80 : 40, fill: body === '?' ? C.red : C.ink, ar: body !== '?' }),
  ];
  return svg([
    sheet(40, 'اليوم', 'الأحد', C.blue),
    arrow(236, 184, 356, 184, 'aw', C.green, 7),
    text(296, 140, '+100', { size: 32, fill: C.green }),
    text(296, 226, 'نهار', { size: 22, fill: C.muted, ar: true }),
    sheet(390, '?', '?', C.red),
  ], { defs: marker('aw', C.green) });
};

// 39 — 6 verres : pleins, pleins, pleins, vides… → on ne touche qu'un verre
PUZZLES.alternate = () => {
  const glass = (cx, full, n) => {
    const top = 120;
    const bottom = 262;
    const out = [];
    if (full) out.push(poly([[cx - 27, 150], [cx + 27, 150], [cx + 21, bottom - 4], [cx - 21, bottom - 4]], { fill: '#4FA3D9' }));
    out.push(poly([[cx - 32, top], [cx + 32, top], [cx + 24, bottom], [cx - 24, bottom]], {
      fill: full ? 'none' : '#FFFFFF', 'fill-opacity': 0.5, stroke: '#78909C', 'stroke-width': 4,
    }));
    out.push(text(cx, 296, String(n), { size: 24, fill: C.muted }));
    return out;
  };
  const target = [0, 1, 2, 3, 4, 5].map((i) => rect(262 + 30 * i, 38, 22, 30, {
    rx: 4, fill: i % 2 ? '#FFFFFF' : '#4FA3D9', stroke: '#78909C', 'stroke-width': 2,
  }));
  return svg([
    rect(150, 26, 300, 54, { rx: 14, fill: '#F1F8E9', stroke: C.green, 'stroke-width': 2 }),
    text(205, 53, 'الهدف', { size: 22, fill: C.green, ar: true }),
    target,
    [0, 1, 2, 3, 4, 5].map((i) => glass(75 + 90 * i, i < 3, i + 1)),
  ]);
};

// 40 — 9 pièces dont une plus légère : 2 pesées
PUZZLES.coins = () => {
  const coin = (x, y) => [
    circle(x, y, 27, { fill: C.gold, stroke: '#B5803A', 'stroke-width': 3 }),
    circle(x, y, 19, { fill: 'none', stroke: '#B5803A', 'stroke-width': 2 }),
    text(x, y, '1', { size: 22, fill: '#8D5B1A' }),
  ];
  const out = [];
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) out.push(coin(80 + 72 * c, 104 + 72 * r));
  out.push(twoPans(440, 90, { top: 120, pan: 214 }));
  out.push(text(440, 62, '?', { size: 56, fill: C.red }));
  return svg(out);
};

// 41 — Formes : ▲ + ■ × ⬟ = 3 + 4 × 5 = 23
PUZZLES['shape-sum'] = () => {
  const y = 180;
  const pent = [0, 1, 2, 3, 4].map((k) => {
    const a = ((-90 + 72 * k) * Math.PI) / 180;
    return [410 + 44 * Math.cos(a), y + 4 + 44 * Math.sin(a)];
  });
  return svg([
    poly([[70, y + 38], [150, y + 38], [110, y - 40]], { fill: '#90CAF9', stroke: C.blue, 'stroke-width': 4 }),
    text(185, y, '+', { size: 44 }),
    rect(222, y - 36, 72, 72, { fill: '#FFE082', stroke: '#B5803A', 'stroke-width': 4 }),
    text(328, y, '×', { size: 44 }),
    poly(pent, { fill: '#A5D6A7', stroke: C.green, 'stroke-width': 4 }),
    text(486, y, '=', { size: 44 }),
    text(548, y, '?', { size: 60, fill: C.red }),
  ]);
};

// 42 — Gâteau : 3 coupes par le centre = 6 parts ; au mieux 7
PUZZLES.cake = () => {
  const cake = (cx, cy) => [
    circle(cx, cy, 108, { fill: '#F8BBD0', stroke: '#AD1457', 'stroke-width': 5 }),
    circle(cx, cy, 86, { fill: '#FCE4EC', stroke: '#F48FB1', 'stroke-width': 3 }),
    [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
      const a = ((k * 45 + 22) * Math.PI) / 180;
      return circle(cx + 97 * Math.cos(a), cy + 97 * Math.sin(a), 6, { fill: C.red });
    }),
  ];
  const cuts = [0, 60, 120].map((d) => {
    const a = (d * Math.PI) / 180;
    return line(150 - 108 * Math.cos(a), 160 - 108 * Math.sin(a), 150 + 108 * Math.cos(a), 160 + 108 * Math.sin(a), {
      stroke: '#5D4037', 'stroke-width': 4, 'stroke-dasharray': '12 7',
    });
  });
  const knife = (x, y) => g([
    pth('M0,-6 L46,-6 Q58,-6 62,0 L0,6 Z', { fill: '#CFD8DC', stroke: '#78909C', 'stroke-width': 2 }),
    rect(-34, -7, 34, 14, { rx: 5, fill: C.woodDark }),
  ], { transform: `translate(${x} ${y})` });
  return svg([
    cake(150, 160), cuts,
    knife(70, 322), text(196, 322, '×3 = 6', { size: 30 }),
    cake(450, 160),
    text(450, 160, '?', { size: 70, fill: C.red }),
    knife(370, 322), text(496, 322, '×3 = ?', { size: 30, fill: C.red }),
  ]);
};

// 43 — Vitesse moyenne : 40 km/h à l'aller, 60 au retour → 48
PUZZLES.speed = () => {
  const city = (x, name) => [
    circle(x, 180, 30, { fill: '#FFFFFF', stroke: C.blue, 'stroke-width': 4 }),
    circle(x, 180, 10, { fill: C.blue }),
    text(x, 236, name, { size: 24, ar: true }),
  ];
  const car = (x, y, flip) => g([
    rect(-26, -12, 52, 20, { rx: 6, fill: flip ? C.blue : C.red }),
    pth('M-14,-12 L-8,-24 L10,-24 L16,-12 Z', { fill: flip ? C.blue : C.red }),
    rect(-6, -22, 14, 9, { fill: '#9FD3FF' }),
    circle(-14, 10, 6, { fill: '#263238' }), circle(14, 10, 6, { fill: '#263238' }),
  ], { transform: `translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}` });
  return svg([
    city(70, 'تونس'), city(530, 'سوسة'),
    arrow(120, 140, 474, 140, 'ag', C.red, 6), car(300, 112, false), text(300, 72, '40 km/h', { size: 26, fill: C.red }),
    arrow(480, 220, 126, 220, 'ab', C.blue, 6), car(300, 250, true), text(300, 296, '60 km/h', { size: 26, fill: C.blue }),
    rect(224, 316, 152, 38, { rx: 12, fill: '#FFE3E3', stroke: C.red, 'stroke-width': 2 }),
    text(300, 335, 'المعدّل ؟', { size: 22, fill: C.red, ar: true }),
  ], { defs: marker('ag', C.red) + marker('ab', C.blue) });
};

// 44 — De 1 à 100, combien de nombres contiennent un 9 ? → 19
PUZZLES.nines = () => svg([
  cards(['1', '2', '3', '…', '98', '99', '100'], { y: 40, h: 80, size: 32 }),
  circle(300, 238, 70, { fill: '#FFF8E1', stroke: C.ink, 'stroke-width': 9 }),
  line(352, 290, 410, 344, { stroke: C.ink, 'stroke-width': 16 }),
  text(300, 238, '9', { size: 84, fill: C.red }),
]);

// 45 — Brique = 1 kg + ½ brique → 2 kg
PUZZLES.brick = () => {
  const brick = (x, y, w) => [
    rect(x, y, w, 38, { rx: 3, fill: '#C0583A', stroke: '#7B2E1C', 'stroke-width': 2 }),
    line(x + 4, y + 19, x + w - 4, y + 19, { stroke: '#7B2E1C', 'stroke-width': 1.5, opacity: 0.6 }),
  ];
  return svg([
    twoPans(300, 150, { top: 100, pan: 210, width: 120 }),
    brick(106, 172, 88),
    text(150, 140, '?', { size: 40, fill: C.red }),
    // poids de 1 kg + une demi-brique
    poly([[386, 210], [430, 210], [422, 170], [394, 170]], { fill: '#455A64' }),
    rect(401, 160, 14, 12, { rx: 4, fill: '#455A64' }),
    text(408, 192, '1 kg', { size: 14, fill: '#FFFFFF' }),
    brick(434, 172, 44),
    text(456, 140, '½', { size: 30, fill: C.ink }),
  ]);
};

/* ---------- Écriture ---------- */
function main() {
  fs.mkdirSync(OUT, { recursive: true });
  let total = 0;
  Object.entries(PUZZLES).forEach(([name, draw]) => {
    const content = draw();
    fs.writeFileSync(path.join(OUT, `${name}.svg`), content, 'utf8');
    total += Buffer.byteLength(content);
  });
  console.log(`✅ img/puzzles/ : ${Object.keys(PUZZLES).length} images, ${(total / 1024).toFixed(0)} Ko au total`);
}

if (require.main === module) main();

module.exports = { NAMES: Object.keys(PUZZLES) };








