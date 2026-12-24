// おまちの しまの きしゃ・えき・つりぼりの え
import * as T from './town.js?v=7';
import { TAU, box, dot, line, oval, poly, seen, stamp, still } from './draw.js?v=10';
const S = 48;
// ---- さかな（art.js の かぐと おなじ やくそく） ----
const fish = (g, u, body, belly, fin, o = {}) => { const w = (o.w || 0.38) * u, h = (o.h || 0.2) * u, y = -0.46 * u, x = 0.47 * u; poly(g, fin, x + w * 0.75, y, x + w * 1.38, y - h * 1.2, x + w * 1.18, y, x + w * 1.38, y + h * 1.2); poly(g, fin, x - w * 0.2, y - h * 0.8, x + w * 0.2, y - h * 1.65, x + w * 0.55, y - h * 0.6); poly(g, fin, x - w * 0.1, y + h * 0.7, x + w * 0.2, y + h * 1.5, x + w * 0.4, y + h * 0.6); oval(g, x, y, w, h, body); g.save(); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); g.clip(); oval(g, x - w * 0.1, y + h * 0.75, w, h * 0.55, belly); for (const [a, b, r, c] of o.spots || []) dot(g, x + a * w, y + b * h, r * h, c); g.restore(); dot(g, x - w * 0.62, y - h * 0.2, (o.eye || 0.045) * u, '#fff'); dot(g, x - w * 0.65, y - h * 0.18, (o.eye || 0.045) * 0.62 * u, '#2b2430'); g.strokeStyle = 'rgba(60,30,30,.6)'; g.lineWidth = 0.02 * u; g.beginPath(); g.arc(x - w * 0.86, y + h * 0.2, 0.05 * u, -0.4, 1.1); g.stroke(); };
export const POND_ART = {
  pkin: (g, u) => fish(g, u, '#ff7a45', '#ffd0a0', '#ffa06b', { w: 0.29, h: 0.2 }),
  pdeme: (g, u) => { fish(g, u, '#4a4458', '#7b7390', '#6a6280', { w: 0.29, h: 0.23, eye: 0.075 }); },
  pkoi: (g, u) => fish(g, u, '#7d8a78', '#d9dcc4', '#66735f', { h: 0.19, spots: [[-0.1, -0.5, 0.18, '#69765f'], [0.25, -0.4, 0.18, '#69765f'], [0.5, -0.2, 0.16, '#69765f']] }),
  pnama: (g, u) => { fish(g, u, '#6b5a52', '#c9b49c', '#57483f', { w: 0.4, h: 0.17, eye: 0.03 }); for (const d of [-1, 1]) { g.strokeStyle = '#57483f'; g.lineWidth = 0.022 * u; g.beginPath(); g.moveTo(0.12 * u, -0.44 * u); g.quadraticCurveTo(0.02 * u, (-0.44 + d * 0.12) * u, 0.06 * u, (-0.44 + d * 0.24) * u); g.stroke(); } },
  pnishi: (g, u) => fish(g, u, '#fffaf2', '#ffffff', '#ffd9cf', { h: 0.2, spots: [[-0.35, -0.5, 0.55, '#f0503c'], [0.2, -0.3, 0.6, '#f0503c'], [0.7, 0, 0.35, '#3a3440'], [-0.02, 0.1, 0.2, '#3a3440']] }),
  pgold: (g, u) => { fish(g, u, '#ffc928', '#fff0a0', '#f0a010', { h: 0.21, spots: [[0, -0.5, 0.3, '#ffe680'], [0.4, -0.3, 0.25, '#ffe680']] }); for (const [x, y, r] of [[0.14, -0.82, 0.07], [0.8, -0.2, 0.06], [0.66, -0.88, 0.05]]) poly(g, '#fff6c4', x * u, (y - r) * u, (x + r * 0.35) * u, y * u, x * u, (y + r) * u, (x - r * 0.35) * u, y * u); },
  pboot: (g, u) => { g.fillStyle = '#3f8f6b'; g.beginPath(); g.moveTo(0.34 * u, -0.86 * u); g.lineTo(0.64 * u, -0.86 * u); g.lineTo(0.64 * u, -0.38 * u); g.quadraticCurveTo(0.95 * u, -0.36 * u, 0.92 * u, -0.12 * u); g.lineTo(0.34 * u, -0.12 * u); g.fill(); box(g, 0.3 * u, -0.92 * u, 0.38 * u, 0.12 * u, 0.04 * u, '#5cb58c'); box(g, 0.31 * u, -0.16 * u, 0.63 * u, 0.09 * u, 0.03 * u, '#2c6a4e'); box(g, 0.4 * u, -0.72 * u, 0.06 * u, 0.4 * u, 0.03 * u, 'rgba(255,255,255,.35)'); },
};
export const POND_H = Object.fromEntries(Object.keys(POND_ART).map((k) => [k, 1]));

// ---- せんろ ----
let rails = null;
const track = () => { if (rails) return rails; const make = (off) => { const p = new Path2D(); for (let k = 0; k < 360; k++) { const q = T.railAt(k * T.LONG / 360), x = (q.x - Math.sin(q.dir) * off) * S, y = (q.y + Math.cos(q.dir) * off) * S; k ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); return p; }; return rails = [make(0), make(-0.27), make(0.27)]; };
export function drawRails(c) {
  const [m, a, b] = track(); c.lineJoin = 'round'; c.lineCap = 'butt'; c.strokeStyle = '#cdb48c'; c.lineWidth = 50; c.stroke(m); c.strokeStyle = '#96683f'; c.lineWidth = 40; c.setLineDash([9, 13]); c.stroke(m); c.setLineDash([]);
  const p = T.PIER; if (seen(p.x * S, 2000, (p.x + p.w) * S, 2100)) box(c, p.x * S, 42.15 * S, p.w * S, 1.3 * S, 6, '#e8cfa4'); // ふみきり
  for (const q of [a, b]) { c.strokeStyle = '#6f7683'; c.lineWidth = 6; c.stroke(q); c.strokeStyle = '#c6ccd8'; c.lineWidth = 2.5; c.stroke(q); }
}
// ---- えき ----
export function drawStation(c, k, night) {
  const p = T.PLACES[k], x = p.x * S, b = (p.y + p.h) * S, w = p.w * S, lit = night > 0.3, col = k === 'south' ? '#e8674f' : '#4d8fd6'; if (!seen(x - 20, b - 130, x + w + 20, b + 14)) return; still(c, 'tw-st' + k, x - 16, b - 126, w + 32, 136, (g) => {
    oval(g, x + w / 2, b, w / 2 + 8, 9, 'rgba(0,0,0,.18)'); box(g, x, b - 78, w, 78, 5, '#fff3de'); box(g, x, b - 14, w, 14, 3, '#b98a62'); box(g, x + 12, b - 60, 36, 32, 5, lit ? '#ffe9a8' : '#cfeefb'); box(g, x + w - 48, b - 60, 36, 32, 5, lit ? '#ffe9a8' : '#cfeefb'); box(g, x + w / 2 - 17, b - 58, 34, 58, [10, 10, 0, 0], '#9a6234'); poly(g, col, x - 14, b - 74, x + 14, b - 108, x + w - 14, b - 108, x + w + 14, b - 74); box(g, x - 14, b - 78, w + 28, 7, 3, 'rgba(0,0,0,.22)');
    box(g, x + 18, b - 122, w - 36, 26, 7, '#7a4a2c'); box(g, x + 21, b - 119, w - 42, 20, 5, '#fff7e4'); g.fillStyle = '#5f4326'; g.font = '900 15px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(p.name, x + w / 2, b - 103);
  }, lit);
}
// ---- きしゃ。うすい いたを つみかさねて、どの むきでも りったいに みえる ----
function slab(c, x, y, dir, z0, z1, l, w, off, side, top, r) { for (let z = z0; ; z = Math.min(z1, z + 4)) { c.save(); c.translate(x, y - z); c.rotate(dir); box(c, off - l / 2, -w / 2, l, w, r, z === z1 ? top : side); c.restore(); if (z === z1) return; } }
const COL = [['#d9473f', '#f0675c'], ['#2f7fc4', '#57a3e4']], CARC = [['#ffcf4a', '#ffe08a'], ['#5fc28a', '#8fdcb0'], ['#f58fb4', '#ffb9d0']];
export function drawCar(c, n, k, q, t, people) { // people(c, せき, x, y) = のっている ひと
  const x = q.x * S, y = q.y * S, d = q.dir, jog = Math.sin(t / 90 + k * 2) * 0.6; if (!seen(x - 70, y - 90, x + 70, y + 40)) return;
  c.save(); c.translate(x + 5, y + 5); c.rotate(d); box(c, -45, -25, 90, 50, 10, 'rgba(0,0,0,.2)'); c.restore();
  slab(c, x, y, d, 2, 8, k ? 86 : 90, 34, 0, '#3a3d48', '#4b4f5c', 5);
  if (!k) {
    const [a, b] = COL[n]; slab(c, x, y - jog, d, 9, 15, 92, 42, 0, a, b, 8); slab(c, x, y - jog, d, 16, 30, 48, 30, 19, '#33506e', '#4d7094', 13); slab(c, x, y - jog, d, 16, 38, 32, 42, -27, a, '#ffe9b8', 6); slab(c, x, y - jog, d, 39, 45, 42, 50, -27, '#8f2f2a', b, 9);
    const cx = x + Math.cos(d) * 33, cy = y + Math.sin(d) * 33 - jog; for (let z = 30; z <= 46; z += 4) dot(c, cx, cy - z, z > 42 ? 9.5 : 7, z > 42 ? '#ffcf4a' : '#2b2e38'); dot(c, cx, cy - 47, 5, '#15161c'); dot(c, x + Math.cos(d) * 10, y + Math.sin(d) * 10 - 34, 7, '#ffcf4a');
    const fx = x + Math.cos(d) * 47, fy = y + Math.sin(d) * 47 - 19; if (Math.sin(d) > -0.5) { dot(c, fx, fy, 6.5, '#8a6a2a'); dot(c, fx, fy, 4.8, '#fff3b0'); }
  } else {
    const [a, b] = CARC[k - 1]; slab(c, x, y - jog, d, 9, 14, 88, 44, 0, a, '#8a5f3c', 8); const far = [], P = [0, 1].map((s) => { const o = s ? -20 : 20; return [s, x + Math.cos(d) * o, y + Math.sin(d) * o]; }).sort((u, v) => u[2] - v[2]);
    const wall = (front) => { for (const [ox, oy, l, w] of [[0, 1, 88, 6], [0, -1, 88, 6], [1, 0, 6, 44], [-1, 0, 6, 44]]) { const px = Math.cos(d) * ox * 41 - Math.sin(d) * oy * 19, py = Math.sin(d) * ox * 41 + Math.cos(d) * oy * 19; if ((py > 0.5) !== front) continue; for (let z = 14; z <= 26; z += 4) { c.save(); c.translate(x + px, y + py - z - jog); c.rotate(d); box(c, -l / 2, -w / 2, l, w, 3, z > 24 ? b : a); c.restore(); } } }; wall(false); for (const [s, px, py] of P) people(c, s, px, py - 12 - jog); wall(true);
  }
}
export function drawSmoke(c, n, now) { for (let k = 0; k < 7; k++) { const age = (now % 420) + k * 420, q = T.carOf(n, 0, now - age), f = age / 2940; c.globalAlpha = (1 - f) * 0.7; dot(c, (q.x + Math.cos(q.dir) * 0.69) * S + Math.sin(k * 3 + age / 500) * 4, (q.y + Math.sin(q.dir) * 0.69) * S - 52 - age * 0.016, 6 + f * 14, '#fff'); } c.globalAlpha = 1; }

// ---- いけ ----
export function drawPond(c, t, cold) {
  const { x, y, rx, ry } = T.POND, X = x * S, Y = y * S, a = rx * S, b = ry * S; if (!seen(X - a - 40, Y - b - 90, X + a + 40, Y + b + 40)) return;
  still(c, 'tw-pond', X - a - 30, Y - b - 30, a * 2 + 60, b * 2 + 64, (g) => { oval(g, X, Y + 5, a + 18, b + 18, 'rgba(70,90,50,.28)'); for (let k = 0; k < 46; k++) { const q = k * TAU / 46; oval(g, X + Math.cos(q) * (a + 4), Y + Math.sin(q) * (b + 4), 17, 13, ['#a9adb8', '#bcc0ca', '#989dab'][k % 3], q); oval(g, X + Math.cos(q) * (a + 3), Y + Math.sin(q) * (b + 1), 11, 6, 'rgba(255,255,255,.3)', q); } oval(g, X, Y, a - 6, b - 6, '#3a9cc4'); oval(g, X, Y + 5, a - 14, b - 14, '#55b8da'); oval(g, X - a * 0.2, Y - b * 0.1, a * 0.62, b * 0.6, 'rgba(255,255,255,.1)'); });
  for (let k = 0; k < 7; k++) { const q = t / (5200 + k * 700) * (k % 2 ? 1 : -1) + k * 2.1, r = 0.35 + (k % 4) * 0.13, px = X + Math.cos(q) * a * r, py = Y + Math.sin(q) * b * r, dir = Math.atan2(Math.cos(q) * b * (k % 2 ? 1 : -1), -Math.sin(q) * a * (k % 2 ? 1 : -1)); shadow(c, px, py, dir, 0.8 + (k % 3) * 0.25, t + k * 300); }
  for (const [u, v, r] of [[-0.62, -0.45, 15], [-0.5, -0.62, 11], [0.6, 0.5, 15], [0.72, 0.3, 11], [0.35, -0.7, 13]]) { const px = X + u * a, py = Y + v * b + Math.sin(t / 900 + u * 9) * 1.5; c.fillStyle = cold ? '#b8d3c4' : '#58ab5c'; c.beginPath(); c.moveTo(px, py); c.ellipse(px, py, r, r * 0.72, 0, 0.5, TAU - 0.1); c.fill(); if (r > 14 && !cold) for (let j = 0; j < 5; j++) dot(c, px + Math.cos(j * 1.257) * 4.5, py - 4 + Math.sin(j * 1.257) * 3.5, 3.6, j % 2 ? '#ffb3cf' : '#ffd3e2'); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { const f = (t / 3000 + k / 3) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(X + (k - 1) * a * 0.45, Y + (k % 2 ? 0.25 : -0.2) * b, 4 + f * 20, 3 + f * 12, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
}
export function drawPondSign(c) { stamp(c, 'tw-psign', T.POND.x * S, 29.9 * S, -56, -66, 112, 72, (g) => { for (const q of [-36, 30]) box(g, q, -34, 7, 36, 2, '#8a5f3c'); box(g, -52, -62, 104, 34, 8, '#7a4a2c'); box(g, -48, -58, 96, 26, 6, '#fff7e4'); g.fillStyle = '#5f4326'; g.font = '900 18px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('つりぼり', 0, -38); }); }
function shadow(c, x, y, dir, s, t) { c.save(); c.translate(x, y); c.rotate(dir); c.scale(s, s); oval(c, 0, 0, 15, 5.5, 'rgba(20,60,95,.42)'); poly(c, 'rgba(20,60,95,.42)', -12, 0, -23, -6 + Math.sin(t / 130) * 3, -19, 0, -23, 6 + Math.sin(t / 130) * 3); c.restore(); }
export function drawFloat(c, px, py, face, f, t, now, mine) { // つりざおと うき。f = [x, y, かかる とき]
  const x = f[0] * S, y = f[1] * S, left = f[2] - now, bite = left <= 0, nib = !bite && left < 1500 && Math.sin(left / 60) > 0.4 && Math.floor(left / 400) % 2, sink = bite ? 7 + Math.sin(t / 45) * 3 : nib ? 3 : Math.sin(t / 380) * 1.5, tx = px + face * 34, ty = py - 62 + (bite ? Math.sin(t / 50) * 3 + 7 : 0);
  line(c, '#a9743f', 4, px + face * 13, py - 18, tx, ty); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo((tx + x) / 2, (ty + y) / 2 + (bite ? 0 : 22), x, y - 9 + sink); c.stroke();
  if (left < 2200) { const k = Math.max(0, left) / 2200, a = x * 0.7 + 1; shadow(c, x + Math.cos(a) * (12 + k * 85), y + 4 + Math.sin(a) * (6 + k * 45), a + Math.PI, 1.25, t); }
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.beginPath(); const r = (t / (bite ? 260 : 1300)) % 1; c.ellipse(x, y + 2, 6 + r * (bite ? 26 : 12), 4 + r * (bite ? 15 : 7), 0, 0, TAU); c.stroke(); c.save(); c.beginPath(); c.rect(x - 14, y - 30, 28, 33); c.clip(); dot(c, x, y - 4 + sink, 7, '#fff'); c.fillStyle = '#ee4458'; c.beginPath(); c.arc(x, y - 4 + sink, 7, Math.PI, 0); c.fill(); line(c, '#ee4458', 2.4, x, y - 11 + sink, x, y - 17 + sink); c.restore();
  if (bite && mine) { const k = 1 + Math.sin(t / 80) * 0.12; c.save(); c.translate(x, y - 48); c.scale(k, k); dot(c, 0, 0, 21, '#fff'); dot(c, 0, 0, 18, '#ff5a5a'); box(c, -3.5, -11, 7, 13, 3.5, '#fff'); dot(c, 0, 8, 3.8, '#fff'); c.restore(); }
}
