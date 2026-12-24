// おまちの メリーゴーランド・ボウリングじょう・ピザやさん の え（たてものと、てに もつ ピザ）
import { TAU, box, dot, line, oval, poly, seen, still } from './draw.js?v=10';
import * as T from './town.js?v=7';
const S = 48, RAIN = ['#ff6b6b', '#ff9f45', '#ffd23f', '#6bcb77', '#4d96ff', '#a77be0'];
const text = (c, s, x, y, size, col) => { c.font = `900 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); c.textBaseline = 'alphabetic'; };
const sign = (g, x, y, w, s) => { box(g, x - w / 2 - 6, y - 25, w + 12, 50, 14, '#7a4a2c'); box(g, x - w / 2, y - 19, w, 38, 10, '#fff7e4'); text(g, s, x + 14, y + 1, 21, '#7a4a2c'); };

// ---- 🎠 ----
const COATS = [['#fffaf2', '#ff8fb8', '#ee4458'], ['#f3cf9a', '#a9683a', '#4d96ff'], ['#d9ecff', '#6fa8e8', '#ffb03a'], ['#ffe3ee', '#c77be0', '#2f9e8f'], ['#e8dccb', '#7a5a45', '#a77be0'], ['#fff3c4', '#f0a63c', '#5fb86a']];
function horse(g, k, face, legs) { // (0, 0) = おなかの した
  const [a, m, s] = COATS[k]; g.save(); g.scale(face, 1);
  for (const [x, d] of [[-14, -5], [-9, 4], [10, -4], [15, 6]]) { line(g, a, 5.5, x, -8, x + d + legs, 4, x + d * 1.5 + legs, 9); dot(g, x + d * 1.5 + legs, 10, 3.2, m); }
  g.strokeStyle = m; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-20, -18); g.quadraticCurveTo(-33, -18, -30, -1); g.stroke();
  oval(g, 0, -14, 22, 11, a); poly(g, a, 8, -18, 18, -40, 28, -38, 21, -10); oval(g, 27, -39, 11, 6.6, a, 0.35); poly(g, a, 18, -43, 20, -52, 25, -44); oval(g, 34, -36, 4, 3.6, m, 0.3);
  for (let j = 0; j < 4; j++) dot(g, 15 - j * 2, -42 + j * 7, 4.6, m); dot(g, 27, -41, 1.9, '#2b2430'); dot(g, 27.6, -41.7, 0.7, '#fff');
  oval(g, -1, -23, 11, 4.6, s); box(g, -9, -23, 16, 9, 4, s); dot(g, -1, -17, 2.2, '#ffd23f'); line(g, s, 2, 33, -39, 17, -29); g.restore();
}
// who(k) = その うまに のって いる ものを かく (g, x, y, むき)
export function drawMerry(c, t, now, night, who) {
  const { x: X0, y: Y0 } = T.MERRY, x = X0 * S, y = Y0 * S, lit = night > 0.3; if (!seen(x - 170, y - 260, x + 170, y + 90)) return;
  still(c, 'tw-merry0', x - 150, y - 90, 300, 175, (g) => { oval(g, x, y + 16, 146, 62, 'rgba(0,0,0,.16)'); oval(g, x, y + 10, 142, 60, '#c9527e'); oval(g, x, y, 142, 60, '#ffd9e6'); oval(g, x, y, 128, 52, '#f7b7cd'); for (let k = 0; k < 24; k++) { const a = k * TAU / 24; dot(g, x + Math.cos(a) * 135, y + Math.sin(a) * 56, 3, k % 2 ? '#fff' : '#ffd23f'); } });
  const L = Array.from({ length: T.HORSES }, (_, k) => ({ k, ...T.horseAt(k, now) })).sort((a, b) => a.y - b.y), one = (q) => {
    const X = q.x * S, Y = q.y * S, up = q.up * 9, s = 0.92 + (q.y - Y0) * 0.1; oval(c, X, Y + 8, 20, 6, 'rgba(120,40,70,.2)'); line(c, '#e9b949', 4, X, Y + 6, X, Y - 160); line(c, '#fff0b8', 1.4, X - 1, Y + 6, X - 1, Y - 160);
    c.save(); c.translate(X, Y - 10 - up); c.scale(s, s); who(q.k, c, 0, -12, q.face); horse(c, q.k, q.face, q.up * 2); c.restore();
  };
  for (const q of L) if (q.y < Y0) one(q);
  still(c, 'tw-merry1', x - 34, y - 180, 68, 195, (g) => { box(g, x - 30, y - 178, 60, 186, 8, '#fff3de'); for (let k = 0; k < 3; k++) { box(g, x - 24 + k * 17, y - 150, 13, 120, 6, ['#ffd0de', '#cfe8ff', '#fff0a8'][k]); dot(g, x - 17.5 + k * 17, y - 92, 4.5, RAIN[k * 2]); } box(g, x - 34, y - 8, 68, 20, 7, '#c9527e'); });
  for (const q of L) if (q.y >= Y0) one(q);
  still(c, 'tw-merry2', x - 160, y - 268, 320, 130, (g) => { // やね
    const n = 12; for (let k = 0; k < n; k++) { const a = -152 + k * 304 / n, b = a + 304 / n; poly(g, k % 2 ? '#fffaf2' : '#ee6f97', x + a, y - 172, x + a * 0.05, y - 246, x + b * 0.05, y - 246, x + b, y - 172); }
    for (let k = 0; k < n; k++) { g.fillStyle = k % 2 ? '#ffd23f' : '#c9527e'; g.beginPath(); g.moveTo(x - 152 + k * 304 / n, y - 174); g.lineTo(x - 152 + (k + 1) * 304 / n, y - 174); g.arc(x - 152 + (k + 0.5) * 304 / n, y - 162, 304 / n / 2, 0, Math.PI); g.fill(); }
    box(g, x - 156, y - 180, 312, 11, 5, '#fff3de'); poly(g, '#ffd23f', x, y - 250, x, y - 266, x + 20, y - 258); line(g, '#a9743f', 3, x, y - 244, x, y - 266);
  });
  for (let k = 0; k < 13; k++) dot(c, x - 144 + k * 24, y - 174.5, 3.6, (Math.floor(t / 260) + k) % 3 ? (lit ? '#fff3b0' : '#ffe6a0') : RAIN[k % 6]);
}

// ---- 🎳 ボウリングじょう ----
export function pin(g, x, y, s, band = '#ee4458') { // (x, y) = あし
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fffdf8'; g.strokeStyle = '#cfc6bb'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(-13, -16, -11, -26, -5, -34); g.bezierCurveTo(-4, -38, -7, -42, -6, -46); g.bezierCurveTo(-4, -54, 4, -54, 6, -46); g.bezierCurveTo(7, -42, 4, -38, 5, -34); g.bezierCurveTo(11, -26, 13, -16, 6, 0); g.closePath(); g.fill(); g.stroke(); box(g, -5, -38, 10, 2.6, 1, band); box(g, -5.6, -33.6, 11.2, 2.6, 1, band); g.restore();
}
export function drawHall(c, night) {
  const p = T.PLACES.bowl, x = p.x * S, y = p.y * S, w = p.w * S, b = y + p.h * S, m = x + w / 2, lit = night > 0.3; if (!seen(x - 30, y - 150, x + w + 30, b + 20)) return;
  still(c, 'tw-hall', x - 22, y - 128, w + 44, b - y + 146, (g) => {
    oval(g, m, b, w / 2 + 16, 13, 'rgba(0,0,0,.17)'); box(g, x + 2, y - 8, w - 4, b - y + 8, 8, '#dff1ff'); box(g, x + 2, b - 22, w - 4, 22, [0, 0, 8, 8], '#5a7fc0'); poly(g, '#33508f', x - 14, y + 6, x + 14, y - 52, x + w - 14, y - 52, x + w + 14, y + 6); poly(g, '#4a6fb8', x - 2, y - 2, x + 20, y - 46, x + w - 20, y - 46, x + w + 2, y - 2);
    for (const q of [x + 22, x + w - 100]) { box(g, q, y + 38, 78, 58, 8, '#fff'); box(g, q + 5, y + 43, 68, 48, 5, lit ? '#ffe08a' : '#a9dcf2'); pin(g, q + 22, y + 90, 0.72); pin(g, q + 40, y + 90, 0.72, '#4d96ff'); dot(g, q + 59, y + 81, 10, '#a77be0'); for (const [u, v] of [[-3, -3], [2, -4], [0, 1]]) dot(g, q + 59 + u, y + 81 + v, 1.5, '#4a2f70'); }
    box(g, m - 33, y + 34, 66, b - y - 34, [14, 14, 0, 0], '#ffb03a'); box(g, m - 27, y + 40, 25, b - y - 40, [10, 2, 0, 0], lit ? '#fff0b0' : '#cfeefb'); box(g, m + 2, y + 40, 25, b - y - 40, [2, 10, 0, 0], lit ? '#fff0b0' : '#cfeefb'); dot(g, m - 6, b - 46, 2.6, '#7a4a2c'); dot(g, m + 6, b - 46, 2.6, '#7a4a2c');
    sign(g, m, y - 22, 178, 'ボウリング'); pin(g, m - 70, y - 5, 0.66); pin(g, x + 22, y - 44, 1.45); dot(g, x + w - 30, y - 68, 25, '#ee4458'); dot(g, x + w - 38, y - 77, 6, 'rgba(255,255,255,.4)'); for (const [u, v] of [[-6, -4], [4, -7], [1, 4]]) dot(g, x + w - 28 + u, y - 68 + v, 3.2, '#8a1f2e');
  }, lit);
}

// ---- 🍕 ピザ ----
export const TOPS = ['トマト', 'サラミ', 'コーン', 'ピーマン', 'きのこ', 'エビ', 'バジル', 'パイナップル'];
export function topping(g, k, x, y, r, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(r / 10, r / 10);
  if (k === 0) { dot(g, 0, 0, 10, '#d8323c'); dot(g, 0, 0, 8.2, '#ff6f5e'); for (let j = 0; j < 4; j++) { const b = j * TAU / 4 + 0.4; oval(g, Math.cos(b) * 4.2, Math.sin(b) * 4.2, 2.8, 2, '#ffd0a0', b); } }
  else if (k === 1) { dot(g, 0, 0, 10, '#a52a2a'); dot(g, 0, 0, 8.6, '#d3524a'); for (const [u, v] of [[-4, -2], [3, -4], [1, 3], [5, 3], [-3, 5]]) dot(g, u, v, 1.4, '#f3b0a0'); }
  else if (k === 2) for (const [u, v] of [[-5, -3], [2, -6], [6, 0], [-2, 3], [3, 6], [-7, 5]]) { oval(g, u, v, 3.5, 2.8, '#e0a21c', u); oval(g, u, v - 0.5, 2.9, 2.2, '#ffd93a', u); }
  else if (k === 3) { g.strokeStyle = '#2f8f45'; g.lineWidth = 4; g.beginPath(); for (let j = 0; j <= 24; j++) { const b = j * TAU / 24, q = 7.4 + Math.cos(b * 4) * 1.3; g.lineTo(Math.cos(b) * q, Math.sin(b) * q); } g.stroke(); g.strokeStyle = '#7bd06a'; g.lineWidth = 1.6; g.stroke(); }
  else if (k === 4) { box(g, -3, -1, 6, 10, 2.6, '#fff3df'); g.fillStyle = '#c39468'; g.beginPath(); g.arc(0, 0, 9.4, Math.PI, 0); g.quadraticCurveTo(0, 4, -9.4, 0); g.fill(); g.fillStyle = '#f7e2c4'; g.beginPath(); g.ellipse(0, -0.6, 7, 2, 0, 0, TAU); g.fill(); }
  else if (k === 5) { g.strokeStyle = '#ff8d6b'; g.lineWidth = 6.4; g.lineCap = 'round'; g.beginPath(); g.arc(0, 1, 6, 2.6, 6.5); g.stroke(); g.strokeStyle = '#ffd8c4'; g.lineWidth = 1.5; for (let j = 0; j < 4; j++) { const b = 3 + j * 0.9; g.beginPath(); g.moveTo(Math.cos(b) * 3.6, 1 + Math.sin(b) * 3.6); g.lineTo(Math.cos(b) * 8.4, 1 + Math.sin(b) * 8.4); g.stroke(); } poly(g, '#e2542f', 5, 2, 10, 8, 3, 8); }
  else if (k === 6) { for (const s of [-1, 1]) { oval(g, s * 4.4, 0, 6.4, 4, '#3f9e4d', s * 0.5); line(g, '#8fd88a', 0.9, s * 0.6, -1.4, s * 8, 2); } }
  else { poly(g, '#ffcf3a', -8, -7, 8, -7, 4, 8, -4, 8); poly(g, '#ffe68a', -6, -5, 6, -5, 4.6, 0, -4.6, 0); line(g, '#e0a21c', 1.1, -4, -4, 3, 6); line(g, '#e0a21c', 1.1, 4, -4, -3, 6); }
  g.restore();
}
export const topsOf = (v) => Array.from({ length: v.length / 3 }, (_, j) => [+v[j * 3], (parseInt(v[j * 3 + 1], 36) - 17.5) / 17.5, (parseInt(v[j * 3 + 2], 36) - 17.5) / 17.5]);
// (0, 0) = まんなか、r = はんけい、left = のこり、bake = 0 なま 〜 1 やけた
export function drawPizza(g, v, r, left = 1, bake = 1) {
  g.save(); if (left < 1) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 1.1, -Math.PI / 2 + (1 - left) * TAU, Math.PI * 1.5); g.closePath(); g.clip(); }
  dot(g, 0, 0, r, bake > 0.5 ? '#c9823c' : '#ecd3a0'); dot(g, 0, 0, r * 0.95, bake > 0.5 ? '#e8ab5c' : '#f8e6bd'); dot(g, 0, 0, r * 0.83, '#d8482f'); dot(g, 0, 0, r * 0.79, bake > 0.5 ? '#ffd463' : '#fff0b4');
  if (r > 24) for (let j = 0; j < 9; j++) { const a = j * 2.4, d = r * 0.7 * Math.sqrt((j + 0.5) / 9); oval(g, Math.cos(a) * d, Math.sin(a) * d, r * 0.13, r * 0.09, bake > 0.5 ? (j % 3 ? '#ffe79a' : '#eda43c') : '#fffbe2', a); }
  topsOf(v).forEach(([k, x, y], j) => topping(g, k, x * r * 0.7, y * r * 0.7, r * 0.15, j * 1.3)); g.restore();
}
export function drawPizzeria(c, t, night) {
  const p = T.PLACES.pizza, x = p.x * S, y = p.y * S, w = p.w * S, b = y + p.h * S, m = x + w / 2, lit = night > 0.3; if (!seen(x - 30, y - 150, x + w + 30, b + 20)) return;
  still(c, 'tw-pizza', x - 20, y - 118, w + 40, b - y + 136, (g) => {
    oval(g, m, b, w / 2 + 14, 12, 'rgba(0,0,0,.17)'); box(g, x + w - 58, y - 88, 30, 60, 4, '#b5654a'); box(g, x + w - 62, y - 94, 38, 11, 4, '#8f4a35'); box(g, x + 2, y - 6, w - 4, b - y + 6, 8, '#fff1d6'); for (const [u, v] of [[14, 30], [30, 104], [w - 40, 20], [w - 28, 110]]) box(g, x + u, y + v, 18, 8, 3, '#e3b98c');
    poly(g, '#b8402f', x - 12, y + 8, x + 16, y - 50, x + w - 16, y - 50, x + w + 12, y + 8); poly(g, '#d95a43', x - 1, y - 1, x + 21, y - 45, x + w - 21, y - 45, x + w + 1, y - 1);
    box(g, x + 14, y + 42, 80, 56, 8, '#7a4a2c'); box(g, x + 19, y + 47, 70, 46, 5, lit ? '#ffe08a' : '#bfe8f7'); g.save(); g.translate(x + 54, y + 71); drawPizza(g, '05f1fa2ii3bk680', 19); g.restore();
    box(g, m - 17, y + 40, 56, b - y - 40, [26, 26, 0, 0], '#4f9e58'); box(g, m - 6, y + 52, 34, 32, [16, 16, 3, 3], lit ? '#fff0b0' : '#cfeefb'); dot(g, m + 30, b - 38, 3, '#ffd23f');
    box(g, x + w - 68, y + 58, 58, b - y - 62, [28, 28, 4, 4], '#c98f6b'); box(g, x + w - 58, y + 74, 38, 42, [19, 19, 0, 0], '#5a2a1c'); poly(g, '#ff9f45', x + w - 52, y + 115, x + w - 45, y + 88, x + w - 39, y + 104, x + w - 32, y + 84, x + w - 25, y + 115); poly(g, '#ffd23f', x + w - 46, y + 115, x + w - 39, y + 98, x + w - 31, y + 115);
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fffaf2' : '#5fb86a'; const u = w / 8; g.beginPath(); g.moveTo(x + k * u, y + 4); g.lineTo(x + (k + 1) * u, y + 4); g.arc(x + (k + 0.5) * u, y + 22, u / 2, 0, Math.PI); g.fill(); }
    sign(g, m, y - 21, 156, 'ピザやさん'); g.save(); g.translate(m - 61, y - 21); drawPizza(g, '05f1fa2ii', 14); g.restore();
  }, lit);
  for (let k = 0; k < 3; k++) { const f = (t / 2600 + k / 3) % 1; dot(c, x + w - 43 + Math.sin(f * 5 + k) * 8, y - 98 - f * 50, 6 + f * 9, `rgba(255,255,255,${0.5 * (1 - f)})`); }
}
