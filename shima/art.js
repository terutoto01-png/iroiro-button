// しまぐらし の かぐの え（えもじは つかわず かく）
// furArt(g, k, u, o): ひだりした（ゆかの てまえの へり）が (0, 0)。よこは w ます × u、うえ（マイナス）へ のびる
//   かべの もの（frame・clock）は かべの ます（0..u, -u..0）の なかに かく
//   o = { on, col, t, hour }（on = つけた、col = もちぬしの いろ、t = ミリびょう、hour = とけい）
import { drawForage } from './forage-art.js?v=19';
import { MATE_ART, MATE_H } from './mate-art.js?v=16';
const TAU = Math.PI * 2;
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.closePath(); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
const lighten = (c, f) => { const n = parseInt(c.slice(1), 16), m = (v) => Math.round(v + (255 - v) * f); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
const darken = (c, f) => { const n = parseInt(c.slice(1), 16), m = (v) => Math.round(v * (1 - f)); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };

// きのこの かさ（したの まんなかが (x, y)）
function cap(g, x, y, w, h, c, d) {
  for (const [k, q] of [[d, 0], [c, 0.1]]) { g.fillStyle = k; g.beginPath(); g.moveTo(x - w, y - q * h); g.bezierCurveTo(x - w, y - h * 1.36, x + w, y - h * 1.36, x + w, y - q * h); g.quadraticCurveTo(x, y + h * (0.22 - q), x - w, y - q * h); g.fill(); }
  for (const [a, b, r] of [[-0.5, 0.42, 0.13], [0.05, 0.72, 0.16], [0.54, 0.4, 0.12], [0.06, 0.24, 0.1]]) oval(g, x + a * w, y - b * h, r * w, r * w * 0.8, '#fff6ea');
}

const pixels = (g, pic, x, y, s) => { const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(pic, x, y, s, s); g.imageSmoothingEnabled = was; };
function rugArt(g, w, h, u, o) {
  const c = o.tint || '#e58a8a', p = 0.05 * u; for (let k = 0; k * 0.12 * u < w - 2 * p - 0.05 * u; k++) for (const y of [-h + 0.02 * u, -0.07 * u]) box(g, p + 0.04 * u + k * 0.12 * u, y, 0.05 * u, 0.06 * u, 0, '#fff3df');
  box(g, p, -h + p, w - 2 * p, h - 2 * p, 0.1 * u, c); g.strokeStyle = '#fff3df'; g.lineWidth = 0.04 * u; g.beginPath(); g.roundRect(p + 0.08 * u, -h + p + 0.08 * u, w - 2 * p - 0.16 * u, h - 2 * p - 0.16 * u, 0.06 * u); g.stroke();
  if (o.pic) pixels(g, o.pic, p + 0.12 * u, -h + p + 0.12 * u, w - 2 * p - 0.24 * u); else { oval(g, w / 2, -h / 2, w * 0.27, h * 0.27, lighten(c.startsWith('#') ? c : '#e58a8a', 0.45)); oval(g, w / 2, -h / 2, w * 0.16, h * 0.16, c); }
}

const WOOD = '#c58a4a', WOOD_D = '#9a6234', WOOD_L = '#ddb07a';

const ART = {
  bed(g, u, o) {
    const col = o.col || '#6fa8dc';
    box(g, 0.1 * u, -0.2 * u, 0.1 * u, 0.2 * u, 0.03 * u, WOOD_D); box(g, 1.8 * u, -0.2 * u, 0.1 * u, 0.2 * u, 0.03 * u, WOOD_D);
    box(g, 0.05 * u, -0.44 * u, 1.9 * u, 0.28 * u, 0.06 * u, WOOD);
    box(g, 0.02 * u, -1.08 * u, 0.32 * u, 0.98 * u, [0.16 * u, 0.16 * u, 0.04 * u, 0.04 * u], WOOD_D);
    box(g, 0.08 * u, -1.0 * u, 0.2 * u, 0.1 * u, 0.04 * u, WOOD);
    box(g, 0.26 * u, -0.66 * u, 1.66 * u, 0.28 * u, 0.1 * u, '#fffaf0');
    box(g, 0.33 * u, -0.84 * u, 0.44 * u, 0.3 * u, 0.13 * u, '#ffffff'); line(g, 'rgba(0,0,0,.08)', 0.03 * u, 0.4 * u, -0.66 * u, 0.7 * u, -0.66 * u);
    box(g, 0.74 * u, -0.74 * u, 1.22 * u, 0.44 * u, 0.12 * u, col); box(g, 0.74 * u, -0.74 * u, 1.22 * u, 0.12 * u, [0.12 * u, 0.12 * u, 0, 0], lighten(col, 0.45));
    for (let k = 0; k < 3; k++) dot(g, 1.0 * u + k * 0.34 * u, -0.48 * u, 0.04 * u, lighten(col, 0.3));
    box(g, 1.84 * u, -0.66 * u, 0.15 * u, 0.52 * u, 0.06 * u, WOOD_D);
  },
  sofa(g, u) {
    const b = '#e98a6b', d = '#cf6f52', l = '#f7a98d';
    for (const x of [0.16, 1.76]) box(g, x * u, -0.16 * u, 0.08 * u, 0.16 * u, 0.02 * u, '#6b4a2c');
    box(g, 0.12 * u, -1.02 * u, 1.76 * u, 0.6 * u, 0.22 * u, d);
    box(g, 0.24 * u, -0.94 * u, 0.74 * u, 0.42 * u, 0.16 * u, b); box(g, 1.02 * u, -0.94 * u, 0.74 * u, 0.42 * u, 0.16 * u, b);
    box(g, 0.12 * u, -0.56 * u, 1.76 * u, 0.42 * u, 0.12 * u, d);
    box(g, 0.24 * u, -0.6 * u, 0.74 * u, 0.24 * u, 0.1 * u, l); box(g, 1.02 * u, -0.6 * u, 0.74 * u, 0.24 * u, 0.1 * u, l);
    box(g, 0, -0.78 * u, 0.3 * u, 0.66 * u, 0.15 * u, b); box(g, 1.7 * u, -0.78 * u, 0.3 * u, 0.66 * u, 0.15 * u, b);
    box(g, 0.05 * u, -0.74 * u, 0.2 * u, 0.08 * u, 0.04 * u, l); box(g, 1.75 * u, -0.74 * u, 0.2 * u, 0.08 * u, 0.04 * u, l);
  },
  chair(g, u) {
    for (const x of [0.24, 0.68]) box(g, x * u, -1.08 * u, 0.08 * u, 0.62 * u, 0.03 * u, WOOD_D);
    box(g, 0.2 * u, -1.12 * u, 0.6 * u, 0.15 * u, 0.06 * u, WOOD);
    for (const x of [0.38, 0.54]) box(g, x * u, -0.98 * u, 0.06 * u, 0.48 * u, 0.02 * u, WOOD);
    for (const x of [0.2, 0.72]) box(g, x * u, -0.38 * u, 0.08 * u, 0.38 * u, 0.03 * u, WOOD_D);
    box(g, 0.14 * u, -0.54 * u, 0.72 * u, 0.2 * u, 0.05 * u, WOOD_L); box(g, 0.14 * u, -0.4 * u, 0.72 * u, 0.06 * u, 0.03 * u, WOOD);
  },
  tv(g, u, o) {
    box(g, 0.04 * u, -0.36 * u, 0.92 * u, 0.36 * u, 0.06 * u, WOOD); box(g, 0.1 * u, -0.3 * u, 0.36 * u, 0.24 * u, 0.04 * u, WOOD_D); box(g, 0.54 * u, -0.3 * u, 0.36 * u, 0.24 * u, 0.04 * u, WOOD_D);
    dot(g, 0.42 * u, -0.18 * u, 0.025 * u, '#ffd23f'); dot(g, 0.58 * u, -0.18 * u, 0.025 * u, '#ffd23f');
    line(g, '#555b66', 0.03 * u, 0.5 * u, -1.0 * u, 0.3 * u, -1.3 * u); line(g, '#555b66', 0.03 * u, 0.5 * u, -1.0 * u, 0.72 * u, -1.32 * u);
    dot(g, 0.3 * u, -1.3 * u, 0.04 * u, '#ff6b6b'); dot(g, 0.72 * u, -1.32 * u, 0.04 * u, '#ff6b6b');
    box(g, 0.1 * u, -1.04 * u, 0.8 * u, 0.66 * u, 0.12 * u, '#3d4250');
    const c = o.on ? ['#7fd0ff', '#ffd36b', '#b3f08a', '#ff9fc0'][Math.floor((o.t || 0) / 600) % 4] : '#252a35';
    box(g, 0.17 * u, -0.97 * u, 0.58 * u, 0.52 * u, 0.08 * u, c);
    if (o.on) { const k = Math.floor((o.t || 0) / 600) % 4; dot(g, (0.35 + k * 0.05) * u, -0.68 * u, 0.09 * u, 'rgba(255,255,255,.7)'); poly(g, 'rgba(255,255,255,.5)', 0.17 * u, -0.5 * u, 0.4 * u, -0.66 * u, 0.6 * u, -0.5 * u); }
    box(g, 0.22 * u, -0.93 * u, 0.2 * u, 0.06 * u, 0.03 * u, 'rgba(255,255,255,.25)');
    dot(g, 0.82 * u, -0.86 * u, 0.035 * u, '#aab'); dot(g, 0.82 * u, -0.74 * u, 0.035 * u, '#aab');
  },
  plant(g, u, o) {
    const s = Math.sin((o.t || 0) / 900) * 0.06;
    const lv = [[-1.1, '#3d9a45'], [-0.55, '#51b556'], [0, '#3d9a45'], [0.55, '#51b556'], [1.1, '#3d9a45'], [-0.3, '#76cc6c'], [0.3, '#76cc6c']];
    for (const [a, c] of lv) { const r = a * 0.55 + s; oval(g, 0.5 * u + Math.sin(r) * 0.26 * u, -0.42 * u - Math.cos(r) * 0.3 * u, 0.09 * u, 0.24 * u, c, r); }
    poly(g, '#d9774a', 0.27 * u, -0.4 * u, 0.73 * u, -0.4 * u, 0.66 * u, 0, 0.34 * u, 0);
    box(g, 0.24 * u, -0.46 * u, 0.52 * u, 0.1 * u, 0.04 * u, '#e88d5f'); box(g, 0.32 * u, -0.28 * u, 0.06 * u, 0.2 * u, 0.03 * u, 'rgba(255,255,255,.2)');
  },
  bear(g, u) {
    const b = '#b5774a', l = '#e8bf92', d = '#4a2c1a';
    oval(g, 0.5 * u, -0.3 * u, 0.3 * u, 0.28 * u, b); oval(g, 0.5 * u, -0.28 * u, 0.17 * u, 0.16 * u, l);
    oval(g, 0.22 * u, -0.38 * u, 0.09 * u, 0.15 * u, b, 0.5); oval(g, 0.78 * u, -0.38 * u, 0.09 * u, 0.15 * u, b, -0.5);
    oval(g, 0.3 * u, -0.07 * u, 0.12 * u, 0.08 * u, b); oval(g, 0.7 * u, -0.07 * u, 0.12 * u, 0.08 * u, b); dot(g, 0.3 * u, -0.07 * u, 0.05 * u, l); dot(g, 0.7 * u, -0.07 * u, 0.05 * u, l);
    dot(g, 0.29 * u, -0.92 * u, 0.09 * u, b); dot(g, 0.71 * u, -0.92 * u, 0.09 * u, b); dot(g, 0.29 * u, -0.92 * u, 0.045 * u, l); dot(g, 0.71 * u, -0.92 * u, 0.045 * u, l);
    dot(g, 0.5 * u, -0.72 * u, 0.24 * u, b); oval(g, 0.5 * u, -0.65 * u, 0.1 * u, 0.08 * u, l);
    oval(g, 0.5 * u, -0.69 * u, 0.04 * u, 0.03 * u, d); dot(g, 0.41 * u, -0.78 * u, 0.028 * u, d); dot(g, 0.59 * u, -0.78 * u, 0.028 * u, d);
    poly(g, '#e84a5f', 0.5 * u, -0.5 * u, 0.36 * u, -0.58 * u, 0.36 * u, -0.43 * u); poly(g, '#e84a5f', 0.5 * u, -0.5 * u, 0.64 * u, -0.58 * u, 0.64 * u, -0.43 * u); dot(g, 0.5 * u, -0.5 * u, 0.04 * u, '#c73a4e');
  },
  frame(g, u) {
    box(g, 0.1 * u, -0.88 * u, 0.8 * u, 0.66 * u, 0.04 * u, WOOD_D);
    g.save(); g.beginPath(); g.rect(0.17 * u, -0.81 * u, 0.66 * u, 0.52 * u); g.clip();
    g.fillStyle = '#a8dcf5'; g.fillRect(0.17 * u, -0.81 * u, 0.66 * u, 0.52 * u);
    dot(g, 0.66 * u, -0.68 * u, 0.07 * u, '#ffd23f'); oval(g, 0.32 * u, -0.3 * u, 0.32 * u, 0.2 * u, '#6cbf4a'); oval(g, 0.7 * u, -0.28 * u, 0.3 * u, 0.15 * u, '#4fa63a');
    dot(g, 0.3 * u, -0.66 * u, 0.05 * u, '#fff'); dot(g, 0.36 * u, -0.68 * u, 0.06 * u, '#fff');
    g.restore();
  },
  poster(g, u, o) { // マイデザインを はれる
    box(g, 0.08 * u, -0.92 * u, 0.84 * u, 0.84 * u, 0.04 * u, o.tint || '#fffaf0'); box(g, 0.14 * u, -0.86 * u, 0.72 * u, 0.72 * u, 0, '#ffe9a8');
    if (o.pic) pixels(g, o.pic, 0.14 * u, -0.86 * u, 0.72 * u); else { dot(g, 0.5 * u, -0.5 * u, 0.2 * u, '#ff8fb8'); dot(g, 0.5 * u, -0.5 * u, 0.09 * u, '#ffd23f'); }
    dot(g, 0.5 * u, -0.89 * u, 0.03 * u, '#d9544a');
  },
  rug(g, u, o) { rugArt(g, 2 * u, 2 * u, u, o); },
  mat(g, u, o) { rugArt(g, u, u, u, o); },
  clock(g, u, o) {
    dot(g, 0.5 * u, -0.54 * u, 0.32 * u, WOOD_D); dot(g, 0.5 * u, -0.54 * u, 0.26 * u, '#fffaf0');
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; dot(g, 0.5 * u + Math.sin(a) * 0.2 * u, -0.54 * u - Math.cos(a) * 0.2 * u, k % 3 ? 0.012 * u : 0.024 * u, '#6b4a2c'); }
    const h = o.hour === undefined ? 10.1 : o.hour, ha = (h % 12) / 12 * TAU, ma = (h % 1) * TAU;
    line(g, '#3a2a20', 0.035 * u, 0.5 * u, -0.54 * u, 0.5 * u + Math.sin(ha) * 0.12 * u, -0.54 * u - Math.cos(ha) * 0.12 * u);
    line(g, '#3a2a20', 0.025 * u, 0.5 * u, -0.54 * u, 0.5 * u + Math.sin(ma) * 0.19 * u, -0.54 * u - Math.cos(ma) * 0.19 * u);
    dot(g, 0.5 * u, -0.54 * u, 0.03 * u, '#e84a5f');
  },
  bath(g, u, o) {
    for (const x of [0.25, 1.65]) box(g, x * u, -0.2 * u, 0.12 * u, 0.2 * u, 0.04 * u, '#e0b84a');
    box(g, 0.06 * u, -0.66 * u, 0.16 * u, 0.34 * u, 0.05 * u, '#c9cfd6'); box(g, 0.06 * u, -0.7 * u, 0.3 * u, 0.08 * u, 0.04 * u, '#c9cfd6');
    box(g, 0.1 * u, -0.66 * u, 1.84 * u, 0.5 * u, [0.06 * u, 0.06 * u, 0.26 * u, 0.26 * u], '#ffffff');
    box(g, 0.1 * u, -0.66 * u, 1.84 * u, 0.12 * u, 0.06 * u, '#eef4f8');
    box(g, 0.2 * u, -0.64 * u, 1.64 * u, 0.08 * u, 0.04 * u, '#8fd3f5');
    box(g, 0.2 * u, -0.42 * u, 1.6 * u, 0.06 * u, 0.03 * u, 'rgba(150,180,200,.25)');
    const t = o.t || 0; for (let k = 0; k < 5; k++) dot(g, (0.5 + k * 0.3) * u, -0.66 * u - Math.abs(Math.sin(t / 700 + k)) * 0.06 * u, (0.06 + (k % 2) * 0.03) * u, 'rgba(255,255,255,.95)');
  },
  lamp(g, u, o) {
    oval(g, 0.5 * u, -0.05 * u, 0.2 * u, 0.06 * u, '#5a5f6a'); box(g, 0.47 * u, -1.05 * u, 0.06 * u, 1.0 * u, 0.03 * u, '#7a808c');
    if (o.on) dot(g, 0.5 * u, -1.02 * u, 0.12 * u, '#fff6c8');
    poly(g, o.on ? '#ffe9a8' : '#f2cf86', 0.32 * u, -1.42 * u, 0.68 * u, -1.42 * u, 0.8 * u, -1.0 * u, 0.2 * u, -1.0 * u);
    box(g, 0.2 * u, -1.04 * u, 0.6 * u, 0.06 * u, 0.03 * u, o.on ? '#ffd56b' : '#d9ab5a');
  },
  piano(g, u) {
    const b = '#4e3324', l = '#6b4630';
    box(g, 0.12 * u, -0.22 * u, 0.1 * u, 0.22 * u, 0.02 * u, '#3a261a'); box(g, 1.78 * u, -0.22 * u, 0.1 * u, 0.22 * u, 0.02 * u, '#3a261a');
    box(g, 0.05 * u, -1.32 * u, 1.9 * u, 1.14 * u, 0.08 * u, b); box(g, 0, -1.38 * u, 2 * u, 0.12 * u, 0.04 * u, l);
    box(g, 0.3 * u, -1.18 * u, 1.4 * u, 0.36 * u, 0.06 * u, l);
    box(g, 0.78 * u, -1.14 * u, 0.44 * u, 0.3 * u, 0.02 * u, '#fffaf0'); for (let k = 0; k < 4; k++) line(g, '#bba', 0.012 * u, 0.82 * u, (-1.08 + k * 0.06) * u, 1.18 * u, (-1.08 + k * 0.06) * u);
    box(g, 0.0, -0.74 * u, 2 * u, 0.12 * u, 0.03 * u, l);
    box(g, 0.1 * u, -0.66 * u, 1.8 * u, 0.2 * u, 0.02 * u, '#fffaf0');
    for (let k = 1; k < 14; k++) line(g, 'rgba(0,0,0,.18)', 0.01 * u, (0.1 + k * 1.8 / 14) * u, -0.66 * u, (0.1 + k * 1.8 / 14) * u, -0.46 * u);
    for (let k = 0; k < 13; k++) if (k % 7 !== 2 && k % 7 !== 6) box(g, (0.1 + (k + 0.7) * 1.8 / 14) * u, -0.66 * u, 0.07 * u, 0.12 * u, 0.01 * u, '#222');
    box(g, 0.2 * u, -0.4 * u, 1.6 * u, 0.12 * u, 0.03 * u, l);
  },
  radio(g, u) {
    line(g, '#7a808c', 0.025 * u, 0.74 * u, -0.6 * u, 0.86 * u, -1.0 * u); dot(g, 0.86 * u, -1.0 * u, 0.03 * u, '#7a808c');
    g.strokeStyle = '#7a4a34'; g.lineWidth = 0.05 * u; g.beginPath(); g.arc(0.5 * u, -0.6 * u, 0.2 * u, Math.PI, 0); g.stroke();
    box(g, 0.1 * u, -0.62 * u, 0.8 * u, 0.56 * u, 0.12 * u, '#e07a5f'); box(g, 0.1 * u, -0.62 * u, 0.8 * u, 0.1 * u, [0.12 * u, 0.12 * u, 0, 0], '#ec967d');
    dot(g, 0.36 * u, -0.32 * u, 0.15 * u, '#5a3a2a'); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; dot(g, 0.36 * u + Math.cos(a) * 0.08 * u, -0.32 * u + Math.sin(a) * 0.08 * u, 0.018 * u, '#8a6a5a'); }
    box(g, 0.58 * u, -0.48 * u, 0.24 * u, 0.12 * u, 0.03 * u, '#fffaf0'); line(g, '#e84a5f', 0.015 * u, 0.66 * u, -0.47 * u, 0.66 * u, -0.37 * u);
    dot(g, 0.64 * u, -0.22 * u, 0.05 * u, '#fffaf0'); dot(g, 0.78 * u, -0.22 * u, 0.05 * u, '#fffaf0');
    box(g, 0.16 * u, -0.08 * u, 0.1 * u, 0.06 * u, 0.02 * u, '#5a3a2a'); box(g, 0.74 * u, -0.08 * u, 0.1 * u, 0.06 * u, 0.02 * u, '#5a3a2a');
  },
  vase(g, u, o) {
    const s = Math.sin((o.t || 0) / 1100) * 0.04;
    const fl = [[0.32, -0.95, '#ff8fb1'], [0.5, -1.08, '#ffd23f'], [0.68, -0.96, '#b388eb'], [0.42, -0.84, '#ff6b6b'], [0.6, -0.84, '#ffffff']];
    for (const [x, y] of fl) line(g, '#4caf3a', 0.025 * u, 0.5 * u, -0.45 * u, (x + s) * u, y * u);
    oval(g, 0.36 * u, -0.72 * u, 0.08 * u, 0.04 * u, '#51b556', -0.6); oval(g, 0.64 * u, -0.7 * u, 0.08 * u, 0.04 * u, '#51b556', 0.6);
    for (const [x, y, c] of fl) { for (let k = 0; k < 5; k++) dot(g, (x + s) * u + Math.cos(k * 1.257) * 0.045 * u, y * u + Math.sin(k * 1.257) * 0.045 * u, 0.04 * u, c); dot(g, (x + s) * u, y * u, 0.03 * u, '#ffb300'); }
    g.fillStyle = 'rgba(160,215,240,.85)'; g.beginPath(); g.moveTo(0.38 * u, -0.5 * u); g.quadraticCurveTo(0.22 * u, -0.2 * u, 0.34 * u, 0); g.lineTo(0.66 * u, 0); g.quadraticCurveTo(0.78 * u, -0.2 * u, 0.62 * u, -0.5 * u); g.closePath(); g.fill();
    box(g, 0.35 * u, -0.54 * u, 0.3 * u, 0.06 * u, 0.03 * u, 'rgba(190,230,250,.95)'); box(g, 0.33 * u, -0.38 * u, 0.05 * u, 0.24 * u, 0.025 * u, 'rgba(255,255,255,.55)');
  },
  aquarium(g, u, o) {
    const t = o.t || 0;
    // 木の台とガラス水槽
    box(g, 0.06 * u, -0.4 * u, 1.88 * u, 0.4 * u, 0.05 * u, WOOD_D);
    box(g, 0.14 * u, -0.33 * u, 0.78 * u, 0.26 * u, 0.04 * u, WOOD);
    box(g, 1.08 * u, -0.33 * u, 0.78 * u, 0.26 * u, 0.04 * u, WOOD);
    box(g, 0.08 * u, -1.24 * u, 1.84 * u, 0.86 * u, 0.08 * u, '#2a4a66');
    box(g, 0.14 * u, -1.18 * u, 1.72 * u, 0.74 * u, 0.05 * u, '#4fc3f7');
    box(g, 0.14 * u, -0.56 * u, 1.72 * u, 0.12 * u, 0.03 * u, '#e8cf94');
    // 水草
    for (const wx of [0.34, 1.62]) {
      const sway = Math.sin(t / 700 + wx) * 0.05 * u;
      line(g, '#2e9e5b', 0.05 * u, wx * u, -0.52 * u, wx * u + sway, -0.92 * u);
    }
    // 泳ぐ魚 2匹
    const fx1 = (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 900))) * u;
    const fy1 = (-0.9 + Math.sin(t / 500) * 0.06) * u;
    oval(g, fx1, fy1, 0.13 * u, 0.07 * u, '#ffb703');
    poly(g, '#ff8800', fx1 - 0.12 * u, fy1, fx1 - 0.22 * u, fy1 - 0.07 * u, fx1 - 0.22 * u, fy1 + 0.07 * u);
    dot(g, fx1 + 0.06 * u, fy1 - 0.01 * u, 0.02 * u, '#222');
    const fx2 = (1.55 - 0.55 * (0.5 + 0.5 * Math.cos(t / 1100))) * u;
    const fy2 = (-0.72 + Math.cos(t / 600) * 0.05) * u;
    oval(g, fx2, fy2, 0.11 * u, 0.06 * u, '#ff6b9d');
    poly(g, '#ff477e', fx2 + 0.1 * u, fy2, fx2 + 0.19 * u, fy2 - 0.06 * u, fx2 + 0.19 * u, fy2 + 0.06 * u);
    dot(g, fx2 - 0.05 * u, fy2 - 0.01 * u, 0.018 * u, '#222');
    // 泡
    for (let k = 0; k < 3; k++) {
      const p = ((t / 1400 + k * 0.33) % 1);
      dot(g, (0.38 + k * 0.55) * u, (-0.58 - p * 0.52) * u, 0.03 * u, 'rgba(255,255,255,.72)');
    }
    box(g, 0.2 * u, -1.14 * u, 0.12 * u, 0.55 * u, 0.04 * u, 'rgba(255,255,255,.22)');
  },
  sheep(g, u) {
    // ひつじの ぬいぐるみ（しょうめん）
    for (const x of [0.32, 0.68]) oval(g, x * u, -0.07 * u, 0.12 * u, 0.08 * u, '#5d4d47');
    for (const [x, y, r] of [[0.24, 0.3, 0.17], [0.76, 0.3, 0.17], [0.34, 0.16, 0.16], [0.66, 0.16, 0.16], [0.5, 0.3, 0.26], [0.3, 0.46, 0.15], [0.7, 0.46, 0.15]]) dot(g, x * u, -y * u, r * u, '#fffaf0');
    for (const s of [-1, 1]) oval(g, (0.5 + s * 0.27) * u, -0.68 * u, 0.12 * u, 0.06 * u, '#5d4d47', s * 0.4);
    oval(g, 0.5 * u, -0.64 * u, 0.2 * u, 0.22 * u, '#6b5a53');
    for (const [x, y, r] of [[0.36, 0.84, 0.11], [0.5, 0.88, 0.13], [0.64, 0.84, 0.11]]) dot(g, x * u, -y * u, r * u, '#fffaf0');
    for (const s of [-1, 1]) { dot(g, (0.5 + s * 0.08) * u, -0.66 * u, 0.035 * u, '#fff'); dot(g, (0.5 + s * 0.08) * u, -0.655 * u, 0.02 * u, '#211a17'); }
    oval(g, 0.5 * u, -0.55 * u, 0.045 * u, 0.03 * u, '#ffb0a8');
    poly(g, '#ff8a6b', 0.5 * u, -0.41 * u, 0.36 * u, -0.48 * u, 0.36 * u, -0.34 * u); poly(g, '#ff8a6b', 0.5 * u, -0.41 * u, 0.64 * u, -0.48 * u, 0.64 * u, -0.34 * u); dot(g, 0.5 * u, -0.41 * u, 0.04 * u, '#ffd54f');
  },
  flantern(g, u, o) {
    if (o.on) dot(g, 0.5 * u, -0.72 * u, 0.62 * u, 'rgba(255,180,90,.28)');
    oval(g, 0.5 * u, -0.05 * u, 0.3 * u, 0.06 * u, WOOD_D); box(g, 0.77 * u, -1.24 * u, 0.06 * u, 1.2 * u, 0.02 * u, WOOD_D); box(g, 0.42 * u, -1.26 * u, 0.41 * u, 0.06 * u, 0.02 * u, WOOD_D); line(g, WOOD_D, 0.05 * u, 0.5 * u, -0.05 * u, 0.8 * u, -0.05 * u);
    box(g, 0.36 * u, -1.13 * u, 0.2 * u, 0.08 * u, 0.02 * u, '#4a3029'); oval(g, 0.46 * u, -0.74 * u, 0.3 * u, 0.34 * u, o.on ? '#ff8a5c' : '#ec5a48');
    for (const k of [-0.2, -0.07, 0.07, 0.2]) line(g, 'rgba(90,30,20,.25)', 0.015 * u, (0.46 - 0.27 * Math.sqrt(1 - (k / 0.34) ** 2)) * u, (-0.74 + k) * u, (0.46 + 0.27 * Math.sqrt(1 - (k / 0.34) ** 2)) * u, (-0.74 + k) * u);
    dot(g, 0.46 * u, -0.74 * u, 0.13 * u, o.on ? '#fff3b0' : '#fff3d6'); box(g, 0.36 * u, -0.43 * u, 0.2 * u, 0.07 * u, 0.02 * u, '#4a3029');
  },
  gbowl(g, u, o) {
    const s = Math.sin((o.t || 0) / 500) * 0.06;
    box(g, 0.14 * u, -0.14 * u, 0.72 * u, 0.14 * u, 0.04 * u, WOOD); dot(g, 0.5 * u, -0.5 * u, 0.4 * u, '#bfeaf7'); g.save(); g.beginPath(); g.arc(0.5 * u, -0.5 * u, 0.37 * u, 0, TAU); g.clip(); box(g, 0, -0.7 * u, u, 0.7 * u, 0, '#6fcbe6'); box(g, 0, -0.2 * u, u, 0.2 * u, 0, '#ffe0a0');
    line(g, '#4fae5a', 0.045 * u, 0.26 * u, -0.18 * u, 0.22 * u, -0.34 * u, 0.28 * u, -0.48 * u);
    for (const [x, y, c, d] of [[0.42 + s, 0.52, '#ff6b4a', 1], [0.64 - s, 0.36, '#ffa53d', -1]]) { poly(g, c, (x - d * 0.1) * u, -y * u, (x - d * 0.22) * u, (-y - 0.08) * u, (x - d * 0.22) * u, (-y + 0.08) * u); oval(g, x * u, -y * u, 0.12 * u, 0.075 * u, c); dot(g, (x + d * 0.06) * u, (-y - 0.015) * u, 0.016 * u, '#2a2030'); }
    g.restore(); oval(g, 0.5 * u, -0.87 * u, 0.24 * u, 0.045 * u, '#e8f8fc'); oval(g, 0.3 * u, -0.62 * u, 0.04 * u, 0.12 * u, 'rgba(255,255,255,.7)', 0.4);
  },
  mask(g, u) {
    for (const s of [-1, 1]) { poly(g, '#fffaf0', (0.5 + s * 0.1) * u, -0.74 * u, (0.5 + s * 0.34) * u, -0.95 * u, (0.5 + s * 0.36) * u, -0.55 * u); poly(g, '#ec5a48', (0.5 + s * 0.2) * u, -0.74 * u, (0.5 + s * 0.31) * u, -0.86 * u, (0.5 + s * 0.31) * u, -0.66 * u); }
    g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(0.13 * u, -0.6 * u); g.bezierCurveTo(0.2 * u, -0.86 * u, 0.8 * u, -0.86 * u, 0.87 * u, -0.6 * u); g.bezierCurveTo(0.82 * u, -0.34 * u, 0.62 * u, -0.26 * u, 0.5 * u, -0.14 * u); g.bezierCurveTo(0.38 * u, -0.26 * u, 0.18 * u, -0.34 * u, 0.13 * u, -0.6 * u); g.fill();
    for (const s of [-1, 1]) { line(g, '#2f2430', 0.05 * u, (0.5 + s * 0.12) * u, -0.49 * u, (0.5 + s * 0.22) * u, -0.55 * u, (0.5 + s * 0.29) * u, -0.55 * u); line(g, '#ec5a48', 0.035 * u, (0.5 + s * 0.17) * u, -0.38 * u, (0.5 + s * 0.3) * u, -0.42 * u); }
    oval(g, 0.5 * u, -0.7 * u, 0.045 * u, 0.08 * u, '#ec5a48'); oval(g, 0.5 * u, -0.22 * u, 0.05 * u, 0.035 * u, '#2f2430');
  },
  taiko(g, u) {
    line(g, WOOD_D, 0.09 * u, 0.18 * u, -0.04 * u, 0.36 * u, -0.34 * u); line(g, WOOD_D, 0.09 * u, 0.82 * u, -0.04 * u, 0.64 * u, -0.34 * u); box(g, 0.12 * u, -0.1 * u, 0.76 * u, 0.09 * u, 0.03 * u, WOOD);
    dot(g, 0.5 * u, -0.62 * u, 0.42 * u, '#a83f2b'); dot(g, 0.5 * u, -0.62 * u, 0.33 * u, '#fff3d6'); for (let k = 0; k < 16; k++) dot(g, (0.5 + Math.cos(k * TAU / 16) * 0.375) * u, (-0.62 + Math.sin(k * TAU / 16) * 0.375) * u, 0.02 * u, '#ffd34e');
    for (let k = 0; k < 3; k++) { const a = k * TAU / 3; oval(g, (0.5 + Math.cos(a) * 0.1) * u, (-0.62 + Math.sin(a) * 0.1) * u, 0.09 * u, 0.06 * u, '#e8503f', a); }
    line(g, WOOD_L, 0.05 * u, 0.1 * u, -0.98 * u, 0.42 * u, -0.72 * u); line(g, WOOD_L, 0.05 * u, 0.92 * u, -0.98 * u, 0.6 * u, -0.7 * u);
  },
  myagura(g, u) {
    for (const x of [0.36, 1.54]) box(g, x * u, -0.95 * u, 0.1 * u, 0.95 * u, 0.02 * u, WOOD_D); line(g, WOOD, 0.05 * u, 0.42 * u, -0.5 * u, 1.58 * u, -0.03 * u); line(g, WOOD, 0.05 * u, 1.58 * u, -0.5 * u, 0.42 * u, -0.03 * u);
    box(g, 0.24 * u, -0.66 * u, 1.52 * u, 0.12 * u, 0.03 * u, WOOD_L); for (let k = 0; k < 8; k++) box(g, (0.26 + k * 0.185) * u, -0.55 * u, 0.185 * u, 0.2 * u, [0, 0, 0.06 * u, 0.06 * u], k % 2 ? '#fff8ec' : '#e8503f');
    oval(g, u, -0.82 * u, 0.23 * u, 0.2 * u, '#a83f2b'); oval(g, u, -0.82 * u, 0.17 * u, 0.145 * u, '#fff3d6'); dot(g, u, -0.82 * u, 0.05 * u, '#e8503f');
    poly(g, '#33507e', 0.1 * u, -1.05 * u, 0.62 * u, -1.42 * u, 1.38 * u, -1.42 * u, 1.9 * u, -1.05 * u); poly(g, '#4a6ca5', 0.22 * u, -1.08 * u, 0.66 * u, -1.38 * u, 1.34 * u, -1.38 * u, 1.78 * u, -1.08 * u); box(g, 0.58 * u, -1.47 * u, 0.84 * u, 0.08 * u, 0.03 * u, '#ffcf48');
    [0.4, 0.72, 1.28, 1.6].forEach((x, k) => { oval(g, x * u, -0.94 * u, 0.085 * u, 0.1 * u, ['#ff6b57', '#ffd05a', '#8fd9c8', '#ff9bb0'][k]); box(g, (x - 0.04) * u, -1.06 * u, 0.08 * u, 0.03 * u, 0, '#4a3029'); });
  },
  mstool(g, u) {
    box(g, 0.36 * u, -0.5 * u, 0.28 * u, 0.5 * u, 0.1 * u, '#fff3dc'); box(g, 0.54 * u, -0.5 * u, 0.1 * u, 0.5 * u, 0.05 * u, '#e2cba6'); oval(g, 0.5 * u, -0.03 * u, 0.26 * u, 0.06 * u, '#e2cba6');
    cap(g, 0.5 * u, -0.44 * u, 0.47 * u, 0.4 * u, '#ec4b3f', '#b52f2b');
  },
  mlamp(g, u, o) {
    if (o.on) dot(g, 0.5 * u, -0.95 * u, 0.62 * u, 'rgba(143,247,255,.25)');
    oval(g, 0.5 * u, -0.05 * u, 0.26 * u, 0.07 * u, '#7a5238'); box(g, 0.43 * u, -0.85 * u, 0.14 * u, 0.82 * u, 0.06 * u, '#dcfbff'); box(g, 0.52 * u, -0.85 * u, 0.05 * u, 0.82 * u, 0.02 * u, '#a9dfe8');
    cap(g, 0.5 * u, -0.78 * u, 0.43 * u, 0.56 * u, o.on ? '#8ff7ff' : '#49cfe0', '#2a93c4');
    box(g, 0.2 * u, -0.26 * u, 0.07 * u, 0.22 * u, 0.03 * u, '#dcfbff'); cap(g, 0.235 * u, -0.22 * u, 0.15 * u, 0.2 * u, o.on ? '#8ff7ff' : '#49cfe0', '#2a93c4');
  },
  bugbox(g, u) {
    box(g, 0.05 * u, -0.92 * u, 0.9 * u, 0.74 * u, 0.05 * u, WOOD_D); box(g, 0.12 * u, -0.85 * u, 0.76 * u, 0.6 * u, 0.03 * u, '#fffaf0');
    drawForage(g, '\ue105', 0.32 * u, -0.54 * u, 0.42 * u); drawForage(g, '\ue106', 0.69 * u, -0.54 * u, 0.42 * u);
    for (const x of [0.32, 0.69]) box(g, (x - 0.1) * u, -0.31 * u, 0.2 * u, 0.035 * u, 0.01 * u, '#d9c79f');
  },
  goldshroom(g, u) {
    box(g, 0.18 * u, -0.2 * u, 0.64 * u, 0.2 * u, 0.04 * u, '#8b8f9c'); box(g, 0.24 * u, -0.28 * u, 0.52 * u, 0.1 * u, 0.03 * u, '#a9adba'); drawForage(g, '\ue104', 0.5 * u, -0.66 * u, 0.92 * u);
  },
  trophy(g, u) {
    // 台座と金のトロフィー
    box(g, 0.22 * u, -0.24 * u, 0.56 * u, 0.24 * u, 0.05 * u, '#5c3824');
    box(g, 0.3 * u, -0.17 * u, 0.4 * u, 0.1 * u, 0.02 * u, '#ffd54f');
    box(g, 0.43 * u, -0.5 * u, 0.14 * u, 0.28 * u, 0.04 * u, '#e8a825');
    oval(g, 0.5 * u, -0.26 * u, 0.16 * u, 0.06 * u, '#ffd54f');
    // 取っ手
    g.strokeStyle = '#e8a825'; g.lineWidth = 0.07 * u;
    g.beginPath(); g.arc(0.24 * u, -0.78 * u, 0.14 * u, Math.PI * 0.5, Math.PI * 1.5); g.stroke();
    g.beginPath(); g.arc(0.76 * u, -0.78 * u, 0.14 * u, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
    // カップ本体
    poly(g, '#ffca28', 0.24 * u, -1.04 * u, 0.76 * u, -1.04 * u, 0.66 * u, -0.5 * u, 0.34 * u, -0.5 * u);
    box(g, 0.22 * u, -1.08 * u, 0.56 * u, 0.09 * u, 0.04 * u, '#ffe082');
    poly(g, '#fff3b0', 0.3 * u, -0.96 * u, 0.42 * u, -0.96 * u, 0.4 * u, -0.56 * u, 0.34 * u, -0.56 * u);
    dot(g, 0.5 * u, -0.78 * u, 0.09 * u, '#45eaff');
  },
  dragon_statue(g, u) {
    // 石の台座と黄金のドラゴン像
    box(g, 0.1 * u, -0.32 * u, 1.8 * u, 0.32 * u, 0.06 * u, '#78808c');
    box(g, 0.2 * u, -0.24 * u, 1.6 * u, 0.14 * u, 0.03 * u, '#9ca5b2');
    // 翼
    poly(g, '#e69d24', 0.95 * u, -0.82 * u, 0.25 * u, -1.28 * u, 0.48 * u, -0.66 * u);
    poly(g, '#e69d24', 1.05 * u, -0.82 * u, 1.75 * u, -1.28 * u, 1.52 * u, -0.66 * u);
    // 胴体と尻尾
    oval(g, 1.0 * u, -0.58 * u, 0.32 * u, 0.28 * u, '#ffca28');
    poly(g, '#f0a820', 0.72 * u, -0.42 * u, 0.32 * u, -0.36 * u, 0.52 * u, -0.56 * u);
    // 頭と角
    dot(g, 1.0 * u, -0.96 * u, 0.2 * u, '#ffd54f');
    poly(g, '#fff3b0', 0.88 * u, -1.1 * u, 0.76 * u, -1.32 * u, 0.95 * u, -1.16 * u);
    poly(g, '#fff3b0', 1.12 * u, -1.1 * u, 1.24 * u, -1.32 * u, 1.05 * u, -1.16 * u);
    dot(g, 0.93 * u, -0.98 * u, 0.035 * u, '#3ae8ff');
    dot(g, 1.07 * u, -0.98 * u, 0.035 * u, '#3ae8ff');
    dot(g, 1.0 * u, -0.58 * u, 0.08 * u, '#3ae8ff');
  },
};
export const ART_H = { bed: 1.1, sofa: 1.05, chair: 1.15, tv: 1.35, plant: 0.95, bear: 1.02, frame: 0.9, clock: 0.9, poster: 0.94, rug: 2, mat: 1, bath: 0.75, lamp: 1.45, piano: 1.4, radio: 1.05, vase: 1.15, aquarium: 1.28, trophy: 1.12, mstool: 0.86, mlamp: 1.36, bugbox: 0.94, goldshroom: 1.14, flantern: 1.3, gbowl: 0.94, mask: 0.96, taiko: 1.08, myagura: 1.5, sheep: 1.04, dragon_statue: 1.36 };
Object.assign(ART, MATE_ART); Object.assign(ART_H, MATE_H);
export function furArt(g, k, u, o = {}) { ART[k](g, u, o); }

// ---- かべがみ と ゆか ----
const WP = { '': ['#f6e7c8', '#efdcb6'], wp1: ['#ffe0ea', '#ffc7d8'], wp2: ['#3f4f93', '#34437f'], wp3: ['#fff3b0', '#ffe46b'] };
const FL = { '': ['#d9a86a', '#c99658'], fl1: ['#f4b2c4', '#ec9fb4'], fl2: ['#c2dc8e', '#aecb78'], fl3: ['#e2f2ff', '#c8e4fa'] };
function flower(g, x, y, r) { for (let k = 0; k < 5; k++) dot(g, x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * 0.8, '#ff9fbf'); dot(g, x, y, r * 0.6, '#ffe27a'); }
function star(g, x, y, r) { g.fillStyle = '#ffe27a'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
export function paintWall(g, key, x, y, w, h, u) {
  const c = WP[key || '']; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = c[0]; g.fillRect(x, y, w, h);
  if (!key) { g.fillStyle = c[1]; for (let k = 1; k * u / 2 < w; k += 2) g.fillRect(x + k * u / 2, y, u / 2, h); }
  else if (key === 'wp3') { g.fillStyle = c[1]; for (let k = 0; k * u / 3 < w; k += 2) g.fillRect(x + k * u / 3, y, u / 3, h); }
  else for (let yy = 0; yy * u * 0.8 < h; yy++) for (let xx = 0; xx * u / 1.5 < w + u; xx++) { const px = x + (xx + (yy % 2) * 0.5 + 0.35) * u / 1.5, py = y + (yy + 0.4) * u * 0.8; key === 'wp1' ? flower(g, px, py, u * 0.09) : star(g, px, py, u * 0.11); }
  g.restore();
}
export function paintFloor(g, key, x, y, w, h, u) {
  const c = FL[key || '']; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = c[0]; g.fillRect(x, y, w, h);
  if (!key) { g.strokeStyle = 'rgba(110,70,30,.25)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k * u / 2 <= h; k++) { g.moveTo(x, y + k * u / 2); g.lineTo(x + w, y + k * u / 2); for (let m = 0; m < 4; m++) { const xx = x + ((m * 2.3 + (k % 2) * 1.2) % (w / u)) * u; g.moveTo(xx, y + k * u / 2); g.lineTo(xx, y + (k + 1) * u / 2); } } g.stroke(); }
  else if (key === 'fl3') { g.fillStyle = c[1]; for (let yy = 0; yy * u < h; yy++) for (let xx = 0; xx * u < w; xx++) if ((xx + yy) % 2) g.fillRect(x + xx * u, y + yy * u, u, u); }
  else if (key === 'fl2') { g.strokeStyle = c[1]; g.lineWidth = Math.max(2, u * 0.05); for (let yy = 0; yy * u < h; yy++) for (let xx = -1; xx * u < w; xx += 2) g.strokeRect(x + (xx + (yy % 2)) * u, y + yy * u, 2 * u, u); }
  else for (let yy = 0; yy * u / 2 < h; yy++) for (let xx = 0; xx * u / 2 < w; xx++) if ((xx + yy) % 2) dot(g, x + (xx + 0.5) * u / 2, y + (yy + 0.5) * u / 2, u * 0.07, c[1]);
  g.restore();
}

// ---- かばん・おみせの アイコン（canvas） ----
const icons = new Map();
const SEED_BADGE = {
  carrot: ['#ff8c2a', '🥕'],
  strawberry: ['#f04e68', '🍓'],
  tomato: ['#e64539', '🍅'],
  corn: ['#f2c230', '🌽'],
  pumpkin: ['#e57c23', '🎃'],
};
export function itemIcon(k, it) {
  if (icons.has(k)) return copy(icons.get(k));
  const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d');
  if (it.seed && SEED_BADGE[it.seed]) {
    const [col, em] = SEED_BADGE[it.seed];
    box(g, 18, 12, 84, 96, 16, '#efe0be');
    box(g, 18, 12, 84, 24, [16, 16, 0, 0], col);
    g.strokeStyle = '#9a7545'; g.lineWidth = 5; g.beginPath(); g.roundRect(18, 12, 84, 96, 16); g.stroke();
    g.font = '50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(em, 60, 68);
    g.font = '28px system-ui, sans-serif';
    g.fillText('🌱', 88, 92);
  } else if (it.deco) {
    g.beginPath(); g.roundRect(14, 14, 92, 92, 18); g.clip();
    if (it.deco === 'wp') paintWall(g, k, 14, 14, 92, 92, 70); else paintFloor(g, k, 14, 14, 92, 92, 46);
    g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 6; g.strokeRect(14, 14, 92, 92);
  } else {
    const h = ART_H[k], u = Math.min(104 / it.w, 104 / h); g.translate((120 - it.w * u) / 2, 120 - (120 - h * u) / 2);
    furArt(g, k, u, { hour: 10.1, col: '#6fa8dc' });
  }
  icons.set(k, c); return copy(c);
}
function copy(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
export { lighten, darken };
