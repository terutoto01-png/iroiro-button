// おまちの しまの え。ます × 48 の ざひょう。うごかない ものは still / stamp に まかせる
import * as T from './town.js?v=7';
import { ITEMS } from './rules.js?v=54';
import { FIT, FIT_BACK, NEW_HAT } from './town-wear.js?v=5';
import { drawPet } from './mate-art.js?v=29';
import { PET_WEAR } from './mates.js?v=29';
import { furArt } from './art.js?v=38';
import { TAU, box, dot, line, oval, pattern, poly, seen, stamp, still } from './draw.js?v=10';
const S = 48, RAIN = ['#ff6b6b', '#ff9f45', '#ffd23f', '#6bcb77', '#4d96ff', '#a77be0', '#ff8fb8', '#3fc1b0'];
const shade = (c, f) => { const n = parseInt(c.slice(1), 16), m = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
const text = (c, s, x, y, size, col, edge) => { c.font = `900 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (edge) { c.lineJoin = 'round'; c.lineWidth = size * 0.28; c.strokeStyle = edge; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); c.textBaseline = 'alphabetic'; };
// ひさし（しましま）
function awning(c, x, y, w, h, col, n) { const u = w / n; for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#fffaf2' : col; c.beginPath(); c.moveTo(x + k * u + 3, y); c.lineTo(x + (k + 1) * u - (k === n - 1 ? 3 : 0) + (k < n - 1 ? 3 : 0), y); c.lineTo(x + (k + 1) * u, y + h); c.arc(x + (k + 0.5) * u, y + h, u / 2, 0, Math.PI); c.closePath(); c.fill(); } c.fillStyle = 'rgba(60,30,20,.13)'; c.fillRect(x, y + h - 5, w, 5); }

// ---- じめん ----
const curve = (rx, ry, wob) => { const p = new Path2D(), n = 72, q = []; for (let k = 0; k < n; k++) { const a = k * TAU / n, ca = Math.cos(a), sa = Math.sin(a), r = (Math.abs(ca) ** 2.6 + Math.abs(sa) ** 2.6) ** (-1 / 2.6) + Math.sin(a * 9) * wob + Math.sin(a * 14 + 1) * wob * 0.6; q.push([(T.CX + ca * rx * r) * S, (T.CY + sa * ry * r) * S]); } q.forEach(([x, y], k) => { const [a, b] = q[(k + 1) % n]; if (!k) p.moveTo((x + q[n - 1][0]) / 2, (y + q[n - 1][1]) / 2); p.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); }); p.closePath(); return p; };
let shapes = null;
const paths = () => shapes ||= { foam: curve(T.SAND[0] + 0.9, T.SAND[1] + 0.9, 0.008), wet: curve(T.SAND[0] + 0.35, T.SAND[1] + 0.35, 0.007), sand: curve(T.SAND[0], T.SAND[1], 0.006), lawn: curve(T.LAWN[0], T.LAWN[1], 0.007), road: (() => { const p = new Path2D(); for (const [x, y, w, h] of T.ROADS) p.roundRect(x * S, y * S, w * S, h * S, 16); return p; })(), edge: (() => { const p = new Path2D(); for (const [x, y, w, h] of T.ROADS) p.roundRect(x * S - 7, y * S - 7, w * S + 14, h * S + 14, 22); return p; })() };
export function drawGround(c, t, lawn, cold, x0, y0, x1, y1) {
  const p = paths(); c.fillStyle = '#48b3dd'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (let y = Math.floor(y0 / 96) * 96; y < y1; y += 96) for (let x = Math.floor(x0 / 160) * 160; x < x1; x += 160) { const q = Math.sin(t / 900 + x * 0.7 + y) * 10, X = x + (y / 96 % 2 ? 80 : 0) + q; c.moveTo(X, y); c.quadraticCurveTo(X + 11, y - 7, X + 22, y); c.quadraticCurveTo(X + 33, y + 7, X + 44, y); } c.stroke();
  c.save(); const m = 1 + Math.sin(t / 1400) * 0.004; c.translate(T.CX * S, T.CY * S); c.scale(m, m); c.translate(-T.CX * S, -T.CY * S); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(p.foam); c.restore();
  c.fillStyle = '#dcc388'; c.fill(p.wet); c.fillStyle = cold ? '#f2ead6' : '#f6dfa4'; c.fill(p.sand); c.fillStyle = lawn[1]; c.save(); c.translate(0, 6); c.fill(p.lawn); c.restore(); c.fillStyle = lawn[0]; c.fill(p.lawn);
  c.fillStyle = pattern(c, 'tw-lawn' + lawn[0], 192, 192, (g) => { for (let k = 0; k < 16; k++) { const x = (k * 71) % 192, y = (k * 113) % 192; if (x < 12 || x > 176 || y < 14 || y > 184) continue; if (k % 4 && !cold) { g.strokeStyle = lawn[1]; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); for (const d of [-5, 0, 5]) { g.moveTo(x + d * 0.5, y); g.lineTo(x + d, y - 8 + Math.abs(d) * 0.4); } g.stroke(); } else if (!cold) { for (let j = 0; j < 5; j++) dot(g, x + Math.cos(j * 1.257) * 3.4, y + Math.sin(j * 1.257) * 3.4, 2.6, k % 8 ? '#fff' : '#ffd3e2'); dot(g, x, y, 2.2, '#ffd23f'); } else oval(g, x, y, 9, 3, 'rgba(190,210,230,.4)'); } }); c.fill(p.lawn);
  // いしの みち と まるい ひろば
  c.fillStyle = '#c9a987'; c.fill(p.edge); dot(c, T.PLAZA.x * S, T.PLAZA.y * S, T.PLAZA.r * S + 7, '#c9a987');
  c.fillStyle = pattern(c, 'tw-road', 96, 96, (g) => { box(g, 0, 0, 96, 96, 0, '#e2c8a6'); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) box(g, x * 48 + (y % 2) * 24 + 1.5, y * 24 + 1.5, 45, 21, 5, ['#f1dcbd', '#ecd3b1', '#f5e3c8'][(x * 2 + y + 6) % 3]); }); c.fill(p.road);
  { const X = T.PLAZA.x * S, Y = T.PLAZA.y * S, r = T.PLAZA.r * S; dot(c, X, Y, r, '#f3dfc1'); c.lineWidth = 15; [['#f2a48f', 0.9], ['#fff3de', 0.79], ['#8ecfc4', 0.68], ['#fff3de', 0.57]].forEach(([q, k]) => { c.strokeStyle = q; c.beginPath(); c.arc(X, Y, r * k, 0, TAU); c.stroke(); }); c.strokeStyle = 'rgba(150,105,65,.28)'; c.lineWidth = 2; c.beginPath(); for (let k = 0; k < 32; k++) { const a = k * TAU / 32; c.moveTo(X + Math.cos(a) * r * 0.5, Y + Math.sin(a) * r * 0.5); c.lineTo(X + Math.cos(a) * r * 0.97, Y + Math.sin(a) * r * 0.97); } c.stroke(); }
  // さんばし
  if (seen(T.PIER.x * S - 12, T.PIER.y * S - 4, (T.PIER.x + T.PIER.w) * S + 12, (T.PIER.y + T.PIER.h) * S + 24)) still(c, 'tw-pier', T.PIER.x * S - 12, T.PIER.y * S - 4, T.PIER.w * S + 24, T.PIER.h * S + 26, (g) => { const X = T.PIER.x * S, Y = T.PIER.y * S, w = T.PIER.w * S, h = T.PIER.h * S; for (const x of [X + 2, X + w - 14]) for (let k = 0; k < 4; k++) box(g, x, Y + 60 + k * 72, 12, 30, 4, '#7a5030'); for (let k = 0; k < 18; k++) box(g, X, Y + k * 16, w, 14.5, 3, k % 3 ? '#c99762' : '#d8aa76'); box(g, X - 6, Y, 9, h, 4, '#a9743f'); box(g, X + w - 3, Y, 9, h, 4, '#a9743f'); });
}

// ---- たてもの ----
const LOOKS = {
  fur: { name: 'かぐやさん', roof: ['#2f8f8a', '#3fae9f', '#26756f'], wall: '#fff3de', cloth: '#e8674f', door: '#d9774a', icon: (g, x, y) => { g.translate(x, y); furArt(g, 'sofa', 25, {}); } },
  cloth: { name: 'ふくやさん', roof: ['#c9527e', '#ee7da3', '#a83f66'], wall: '#fff0f4', cloth: '#a77be0', door: '#8a63c4', icon: (g, x, y) => { g.translate(x + 24, y - 13); g.scale(1.05, 1.05); FIT.dress(g); } },
  petshop: { name: 'ペットやさん', roof: ['#d98324', '#f5a742', '#b36a18'], wall: '#fffbe8', cloth: '#5fc28a', door: '#4f9e58', icon: (g, x, y) => drawPet(g, { k: 'dog', c: 2, p: 0, s: 0 }, x + 20, y, { k: 0.95 }) },
};
export function drawShop(c, key, stock, night) {
  const O = LOOKS[key], p = T.PLACES[key], x = p.x * S, y = p.y * S, w = p.w * S, b = y + p.h * S, lit = night > 0.3;
  still(c, 'tw-shop' + key, x - 24, y - 96, w + 48, p.h * S + 112, (g) => {
    oval(g, x + w / 2, b + 2, w / 2 + 14, 13, 'rgba(0,0,0,.18)'); box(g, x, y + 12, w, b - y - 12, 8, O.wall); box(g, x, b - 22, w, 22, 4, '#b98a62');
    for (let k = 0; k < 9; k++) line(g, 'rgba(190,150,105,.25)', 2, x + 8, y + 40 + k * 17, x + w - 8, y + 40 + k * 17);
    poly(g, O.roof[0], x - 18, y + 26, x + 26, y - 50, x + w - 26, y - 50, x + w + 18, y + 26); poly(g, O.roof[1], x - 6, y + 19, x + 31, y - 45, x + w - 31, y - 45, x + w + 6, y + 19); for (let k = 0; k < 4; k++) line(g, 'rgba(70,40,40,.2)', 3, x + 22 - k * 11, y - 28 + k * 15, x + w - 22 + k * 11, y - 28 + k * 15); box(g, x - 18, y + 22, w + 36, 9, 4, O.roof[2]);
    box(g, x + w - 86, y - 78, 26, 40, 4, '#b98a62'); box(g, x + w - 90, y - 84, 34, 9, 3, '#8a5f3c');
    // かんばん
    box(g, x + w / 2 - 104, y - 66, 208, 58, 14, '#7a4a2c'); box(g, x + w / 2 - 98, y - 60, 196, 46, 10, '#fff7e4'); g.save(); O.icon(g, x + w / 2 - 90, y - 19); g.restore(); text(g, O.name, x + w / 2 + 27, y - 36, O.name.length > 5 ? 20 : 23, '#7a4a2c');
    // まど 2つ と とびら
    for (const [X, W] of [[x + 14, 112], [x + w - 126, 112]]) { box(g, X - 5, y + 62, W + 10, 92, 9, '#8a5f3c'); box(g, X, y + 67, W, 82, 5, lit ? '#ffe9a8' : '#cfeefb'); box(g, X, y + 134, W, 15, 0, '#d9b284'); box(g, X - 10, y + 152, W + 20, 9, 4, '#a9743f'); }
    const D = x + w / 2; box(g, D - 34, y + 70, 68, b - y - 70, [16, 16, 0, 0], '#8a5f3c'); box(g, D - 28, y + 76, 56, b - y - 76, [12, 12, 0, 0], O.door); box(g, D - 19, y + 86, 38, 46, 8, lit ? '#ffe9a8' : '#cfeefb'); dot(g, D + 19, y + 152, 5, '#ffd23f'); box(g, D - 40, b - 8, 80, 14, 5, '#c98f5e');
    awning(g, x + 4, y + 36, w - 8, 24, O.cloth, 12);
    // まどの なか = きょうの しな
    stock.slice(0, 4).forEach((k, n) => { if (key !== 'fur') { g.save(); g.translate(x + (n < 2 ? 16 : w - 124) + (n % 2) * 54 + 27, y + 138); show(g, key, k); g.restore(); return; } const it = ITEMS[k], X = x + (n < 2 ? 16 : w - 124) + (n % 2) * 54, u = it.w > 1 ? 26 : 38; g.save(); g.translate(X + 27 - it.w * u / 2, it.wall ? y + 126 : y + 139); furArt(g, k, u, { col: '#8fc7f2', t: 0 }); g.restore(); }); for (const X of [x + 14, x + w - 126]) poly(g, 'rgba(255,255,255,.28)', X + 8, y + 149, X + 40, y + 67, X + 62, y + 67, X + 30, y + 149);
  }, stock.join() + lit);
}
function show(g, key, k) { // まどに かざる
  if (key === 'petshop') return drawPet(g, { k: ['dog', 'cat', 'rabbit', 'penguin'][Object.keys(PET_WEAR).indexOf(k) % 4], c: Object.keys(PET_WEAR).indexOf(k) % 4 === 3 ? 4 : 1, p: 0, s: -1, h: k }, -4, 0, { k: 1.15 });
  box(g, -1.5, -14, 3, 14, 0, '#a9743f'); oval(g, 0, 0, 11, 3, '#a9743f'); if (FIT[k]) { g.translate(0, -28); g.scale(1.2, 1.2); FIT_BACK[k]?.(g, 0); FIT[k](g, 0); } else { dot(g, 0, -25, 14, '#f3dfc1'); g.translate(0, -25); g.scale(0.95, 0.95); NEW_HAT[k](g, 0); }
}
// 🎯 まとあての やたい
export function drawBooth(c, t, night, emoji) {
  const p = T.PLACES.shoot, x = p.x * S, y = p.y * S, w = p.w * S, b = y + p.h * S, lit = night > 0.3; if (!seen(x - 30, y - 110, x + w + 30, b + 20)) return;
  still(c, 'tw-boothb', x - 10, y - 20, w + 20, b - y + 34, (g) => { oval(g, x + w / 2, b + 2, w / 2 + 12, 12, 'rgba(0,0,0,.18)'); box(g, x + 4, y, w - 8, b - y - 6, 6, lit ? '#a87fd0' : '#8b5bb5'); for (let k = 0; k < 9; k++) if (k % 2) box(g, x + 8 + k * (w - 16) / 9, y, (w - 16) / 9, b - y - 8, 0, 'rgba(255,255,255,.09)'); for (const q of [48, 88]) box(g, x + 8, y + q, w - 16, 7, 2, '#7a4a2c'); }, lit);
  for (let v = 0; v < 2; v++) for (let k = 0; k < 5; k++) { const W = w - 60, X = x + 30 + (((k * W / 5 + (v ? -1 : 1) * t / 55) % W) + W) % W, Y = y + 31 + v * 40; dot(c, X, Y, 16, '#fff'); dot(c, X, Y, 14.5, RAIN[(k * 2 + v) % 8]); dot(c, X, Y, 11, '#fffaf0'); emoji(c, ['🐸', '⭐', '🐷', '🍎', '🐥'][(k + v * 2) % 5], X, Y, 17); }
  still(c, 'tw-boothf', x - 26, y - 104, w + 52, b - y + 112, (g) => { for (const q of [x, x + w - 12]) box(g, q, y - 24, 12, b - y + 24, 3, '#7a4a2c'); box(g, x - 6, b - 40, w + 12, 40, 7, '#e8473f'); for (let k = 0; k < 6; k++) star2(g, x + 24 + k * (w - 48) / 5, b - 17, 10, '#ffd23f'); box(g, x - 12, b - 47, w + 24, 12, 5, '#e6b27c'); poly(g, '#c93a33', x - 18, y - 8, x + 24, y - 60, x + w - 24, y - 60, x + w + 18, y - 8); for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6.5, e = (k + 1) / 6.5; if (k % 2) continue; poly(g, '#fffaf2', x + 24 + (w - 48) * a, y - 60, x + 24 + (w - 48) * e, y - 60, x - 18 + (w + 36) * e, y - 8, x - 18 + (w + 36) * a, y - 8); } awning(g, x - 18, y - 10, w + 36, 16, '#e8473f', 13); box(g, x + w / 2 - 82, y - 98, 164, 50, 14, '#7a4a2c'); box(g, x + w / 2 - 76, y - 92, 152, 38, 10, '#fff7e4'); text(g, 'まとあて', x + w / 2 + 14, y - 72, 24, '#7a4a2c'); for (const [r, q] of [[13, '#e8473f'], [9, '#fff'], [5, '#e8473f']]) dot(g, x + w / 2 - 54, y - 73, r, q); });
}
const star2 = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const b = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); };
const STALL = { soft: ['#ff9fbd', '🐻'], donut: ['#f0a044', '🐱'], crepe: ['#a77be0', '🐰'], soda: ['#3fb6b2', '🐼'] };
export function drawStall(c, k, t, night, emoji, busy) {
  const p = T.PLACES[k], x = p.x * S, w = p.w * S, b = (p.y + p.h) * S, [col, who] = STALL[k], X = x + w / 2, lit = night > 0.3; if (!seen(x - 20, b - 210, x + w + 20, b + 20)) return;
  still(c, 'tw-back' + k, x - 8, b - 116, w + 16, 124, (g) => { oval(g, X, b + 1, w / 2 + 4, 9, 'rgba(0,0,0,.18)'); box(g, x + 6, b - 108, w - 12, 100, 6, lit ? '#ffe7b0' : shade(col, 0.72)); box(g, x + 14, b - 92, w - 28, 6, 2, shade(col, -0.2)); for (let n = 0; n < 5; n++) drawSnack(g, k, n % 4, x + 28 + n * 22, b - 94, 0.42); }, lit);
  emoji(c, who, X, b - 64 + Math.sin(t / 420 + X) * 2 - (busy ? Math.abs(Math.sin(t / 110)) * 9 : 0), 39);
  still(c, 'tw-stall' + k, x - 12, b - 204, w + 24, 212, (g) => {
    for (const q of [x + 3, x + w - 11]) box(g, q, b - 126, 8, 126, 2, '#8a5f3c'); box(g, x - 4, b - 46, w + 8, 46, 6, col); box(g, x + 4, b - 32, w - 8, 25, 5, '#fff8ea'); text(g, T.FOODS[k].shop, X, b - 19, 17, shade(col, -0.45)); box(g, x - 8, b - 52, w + 16, 11, 5, '#d8aa76');
    awning(g, x - 6, b - 134, w + 12, 25, col, 7); box(g, x - 8, b - 139, w + 16, 9, 4, shade(col, -0.25)); g.save(); g.translate(X, b - 134); drawSnack(g, k, k === 'soft' ? 1 : 0, 0, 0, 1.5); g.restore();
  });
}
// たべもの。(x, y) = そこの まんなか、s = おおきさ、left = のこり（1 → 0）
export function drawSnack(c, k, v, x, y, s = 1, left = 1) {
  const col = T.FOODS[k].v[v][1], d = shade(col, -0.16), l = shade(col, 0.4); c.save(); c.translate(x, y); c.scale(s, s);
  if (k === 'soft') { poly(c, '#e0a052', -8, -17, 8, -17, 1, 0, -1, 0); line(c, '#bd7c33', 1, -4, -17, 2, -4); line(c, '#bd7c33', 1, 4, -17, -2, -4); box(c, -9.5, -20, 19, 5, 2, '#edb568'); const n = Math.ceil(left * 4); [[0, -22, 10, 5], [0, -27, 8, 4.6], [0, -32, 5.8, 4.2], [0.6, -37, 3, 4.4]].slice(0, n).forEach(([a, b, w, h], j) => { oval(c, a, b + 1.6, w, h, d); oval(c, a, b, w, h * 0.86, j === 3 ? l : col); oval(c, a - w * 0.35, b - 0.6, w * 0.3, h * 0.3, l); }); }
  else if (k === 'donut') { const a = (1 - left) * TAU * 0.8; c.lineCap = 'butt'; for (const [w, q] of [[11, '#d99a55'], [8, col]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.arc(0, -14, 8.5, -0.9 + a, -0.9 + TAU); c.stroke(); } if (left > 0.3) for (let j = 0; j < 9; j++) { const b = -0.9 + TAU * (j + 0.6) / 9; if (b > -0.8 + a) { c.save(); c.translate(Math.cos(b) * 8.5, -14 + Math.sin(b) * 8.5); c.rotate(j * 2); box(c, -2, -0.8, 4, 1.6, 0.8, RAIN[(j * 3 + 1) % 8]); c.restore(); } } }
  else if (k === 'crepe') { c.save(); if (left < 1) { c.beginPath(); c.rect(-20, -32 * left - 4, 40, 40); c.clip(); } for (const [a, b, r] of [[-5, -27, 5.5], [5, -27, 5.5], [0, -30, 6.5]]) dot(c, a, b, r, '#fffaf2'); dot(c, -5.5, -29, 3.6, col); dot(c, 5, -30, 3.8, col); dot(c, 0, -33, 3.4, l); poly(c, '#f3cd83', -12, -27, 12, -25, 2, 0, -2, 0); poly(c, '#e2b263', 12, -25, 2, 0, -2, 0, -3, -14); poly(c, shade(col, 0.55), -8.6, -18, 8.8, -16, 2, 0, -2, 0); for (let j = 0; j < 3; j++) dot(c, -3 + j * 3, -13 + (j % 2) * 4, 1.2, '#fff'); c.restore(); }
  else { const h = 22 * left; box(c, -8, -25, 16, 25, [2, 2, 5, 5], 'rgba(235,250,255,.75)'); box(c, -7, -1 - h, 14, h, [1, 1, 4, 4], col); for (let j = 0; j < 4; j++) if (4 + j * 5 < h) dot(c, -3 + (j % 2) * 6, -4 - j * 5, 1.3, 'rgba(255,255,255,.75)'); if (left > 0.4) { dot(c, 0, -26, 6.4, '#fffaf0'); dot(c, 2, -33, 2.7, '#ee3f55'); } line(c, '#ff6b6b', 2.2, 4, -21, 8, -38); box(c, -8, -25, 4, 24, 2, 'rgba(255,255,255,.4)'); }
  c.restore();
}
export function drawClock(c, hour, night) {
  const x = (T.CLOCK.x + 1) * S, b = (T.CLOCK.y + T.CLOCK.h) * S, lit = night > 0.3; if (!seen(x - 68, b - 290, x + 68, b + 16)) return;
  still(c, 'tw-clock', x - 66, b - 286, 132, 300, (g) => {
    oval(g, x, b - 14, 60, 22, 'rgba(0,0,0,.16)'); oval(g, x, b - 18, 58, 22, '#b98a62'); oval(g, x, b - 23, 54, 19, '#6fb653'); for (let k = 0; k < 18; k++) { const a = k * TAU / 18; dot(g, x + Math.cos(a) * 47, b - 26 + Math.sin(a) * 15, 6, RAIN[(k * 3) % 8]); dot(g, x + Math.cos(a) * 47, b - 26 + Math.sin(a) * 15, 2.2, '#fff6c4'); }
    box(g, x - 27, b - 196, 54, 172, 5, '#f9e6c8'); box(g, x + 10, b - 196, 17, 172, 0, 'rgba(180,130,80,.2)'); for (let k = 0; k < 6; k++) box(g, x - 27, b - 60 - k * 24, 54, 3, 0, 'rgba(180,130,80,.22)'); box(g, x - 32, b - 40, 64, 16, 4, '#c98f6b'); box(g, x - 10, b - 118, 20, 34, [10, 10, 2, 2], lit ? '#ffe08a' : '#8fc9e0');
    box(g, x - 36, b - 226, 72, 66, 9, '#e88a6e'); dot(g, x, b - 193, 28, '#fffaf0'); g.strokeStyle = '#a9593f'; g.lineWidth = 4; g.beginPath(); g.arc(x, b - 193, 28, 0, TAU); g.stroke(); for (let k = 0; k < 12; k++) dot(g, x + Math.sin(k * TAU / 12) * 22, b - 193 - Math.cos(k * TAU / 12) * 22, k % 3 ? 1.6 : 3, '#7a4a3a');
    poly(g, '#3f7fc4', x - 44, b - 224, x, b - 274, x + 44, b - 224); poly(g, '#5b9be0', x - 34, b - 227, x, b - 268, x + 8, b - 227); dot(g, x, b - 276, 6, '#ffd23f');
  }, lit);
  const ha = hour % 12 / 12 * TAU, ma = hour % 1 * TAU, y = b - 193; line(c, '#4a2f28', 4.5, x, y, x + Math.sin(ha) * 13, y - Math.cos(ha) * 13); line(c, '#4a2f28', 3, x, y, x + Math.sin(ma) * 20, y - Math.cos(ma) * 20); dot(c, x, y, 3.5, '#e8505b');
}
export function drawWheel(c, t, now, night, riders, face) { // riders = [[かご, かお], …]
  const { x: a, y: b, r } = T.WHEEL, x = a * S, y = b * S, R = r * S, base = 13 * S; if (!seen(x - R - 60, y - R - 60, x + R + 60, base + 60)) return;
  still(c, 'tw-wheelbase', x - 200, y - 20, 400, base - y + 50, (g) => {
    oval(g, x, base, 178, 20, 'rgba(0,0,0,.16)'); for (const s of [-1, 1]) { line(g, '#c9d3e4', 15, x, y, x + s * 122, base - 6); line(g, '#f4f7fc', 6, x - 3, y, x + s * 122 - 3, base - 8); } line(g, '#c9d3e4', 9, x - 78, y + (base - y) * 0.64, x + 78, y + (base - y) * 0.64);
    box(g, x - 176, base - 30, 352, 30, 8, '#7f6bc4'); box(g, x - 176, base - 30, 352, 9, 5, '#a08de0'); for (let k = 0; k < 17; k++) dot(g, x - 164 + k * 20.5, base - 11, 4, k % 2 ? '#ffd23f' : '#fff6de'); box(g, x - 46, base - 14, 92, 26, 5, '#e2c8a6'); box(g, x - 54, base + 8, 108, 14, 5, '#cfae86');
  });
  c.strokeStyle = '#f07fa3'; c.lineWidth = 9; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.strokeStyle = '#ffd0de'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, R * 0.86, 0, TAU); c.stroke();
  const turn = now / T.REV * TAU; c.strokeStyle = 'rgba(255,250,244,.95)'; c.lineWidth = 4; c.beginPath(); for (let k = 0; k < 16; k++) { const q = turn + k * TAU / 16; c.moveTo(x, y); c.lineTo(x - Math.sin(q) * R, y + Math.cos(q) * R); } c.stroke();
  for (let k = 0; k < 32; k++) { const q = turn + (k + 0.5) * TAU / 32, on = night > 0.2 && (k + Math.floor(t / 260)) % 3 !== 0; dot(c, x - Math.sin(q) * R, y + Math.cos(q) * R, on ? 5 : 3.4, on ? ['#fff0a0', '#ffb3d1', '#a8ecff'][k % 3] : '#fff6de'); }
  dot(c, x, y, 26, '#f07fa3'); dot(c, x, y, 19, '#fff6de'); dot(c, x, y, 11, '#ffd23f');
  for (let k = 0; k < T.CARS; k++) { const [u, v] = T.carAt(k, now), X = u * S, Y = v * S, q = Math.sin(t / 700 + k * 2) * 0.05; c.save(); c.translate(X, Y); c.rotate(q); stamp(c, 'tw-car' + k, 0, 0, -31, -8, 62, 70, (g) => paintCar(g, RAIN[k])); riders.filter((o) => o[0] === k).slice(0, 3).forEach(([, av], n, l) => face(c, av, (n - (l.length - 1) / 2) * 15, 28, 21)); c.restore(); }
}
function paintCar(g, col) { line(g, '#8d97ab', 5, 0, 0, 0, 11); box(g, -25, 9, 50, 9, [9, 9, 2, 2], shade(col, -0.18)); box(g, -23, 17, 46, 22, 0, '#e6f7ff'); for (const x of [-25, 20]) box(g, x, 15, 5, 26, 0, shade(col, -0.18)); box(g, -26, 38, 52, 20, [3, 3, 13, 13], col); box(g, -20, 42, 40, 5, 2.5, shade(col, 0.45)); }
export function drawBoat(c, t, emoji, b = T.PLACES.boat) {
  const x = (b.x + 2) * S, y = (b.y + 1.7) * S + Math.sin(t / 800) * 4; if (!seen(x - 130, y - 200, x + 130, y + 70)) return; c.save(); c.translate(x, y); c.rotate(Math.sin(t / 1100) * 0.015);
  still(c, 'tw-boat', -112, -132, 224, 190, (g) => { oval(g, 0, 40, 98, 14, 'rgba(20,80,120,.25)'); g.fillStyle = '#fffaf2'; g.beginPath(); g.moveTo(-100, -14); g.lineTo(102, -14); g.quadraticCurveTo(92, 42, 60, 44); g.lineTo(-66, 44); g.quadraticCurveTo(-94, 40, -100, -14); g.fill(); g.fillStyle = '#e8674f'; g.beginPath(); g.moveTo(-94, 14); g.lineTo(96, 14); g.quadraticCurveTo(86, 42, 60, 44); g.lineTo(-66, 44); g.quadraticCurveTo(-88, 40, -94, 14); g.fill(); box(g, -106, -20, 214, 9, 4, '#3f7fc4'); box(g, -62, -68, 116, 50, 8, '#fff'); box(g, -70, -76, 132, 11, 5, '#3f7fc4'); for (let k = 0; k < 3; k++) { dot(g, -36 + k * 32, -43, 12, '#3f7fc4'); dot(g, -36 + k * 32, -43, 8.5, '#bfe9fb'); } box(g, 8, -120, 28, 46, 4, '#e8674f'); box(g, 8, -108, 28, 11, 0, '#fffaf2'); box(g, 4, -125, 36, 9, 4, '#4b4f5a'); });
  for (let k = 0; k < 3; k++) { const p = (t / 2600 + k / 3) % 1; c.globalAlpha = (1 - p) * 0.6; dot(c, 22 - p * 34, -132 - p * 48, 7 + p * 13, '#fff'); } c.globalAlpha = 1; emoji(c, '🚩', -82, -40, 34); c.restore();
}
export function drawBed(c, x, y, k) { const q = ['#ff7f96', '#ffd23f', '#ff9f45', '#a77be0'][k]; stamp(c, 'tw-bed' + k, x * S, y * S, -6, -20, 108, 76, (g) => { oval(g, 48, 34, 50, 15, 'rgba(0,0,0,.15)'); box(g, 0, 8, 96, 34, 14, '#b98a62'); box(g, 5, 7, 86, 27, 11, '#63a94d'); for (let n = 0; n < 15; n++) { const X = 12 + (n % 5) * 18 + (Math.floor(n / 5) % 2) * 6, Y = 6 + Math.floor(n / 5) * 9; for (let j = 0; j < 5; j++) dot(g, X + Math.cos(j * 1.257) * 4, Y + Math.sin(j * 1.257) * 4, 3.3, n % 3 ? q : '#fffaf4'); dot(g, X, Y, 2.6, n % 3 ? '#fff6c4' : '#ffd23f'); } }); }
export function drawBench(c, x, y) { stamp(c, 'tw-bench', x * S, y * S, -4, -12, 104, 62, (g) => { oval(g, 48, 40, 46, 7, 'rgba(0,0,0,.16)'); for (const q of [10, 80]) box(g, q, 14, 7, 27, 2, '#4b4f5a'); for (let k = 0; k < 2; k++) box(g, 3, -8 + k * 11, 90, 8.5, 4, '#d8965c'); box(g, 0, 17, 96, 11, 4, '#e6aa70'); }); }
export function drawFlags(c, t) { // みなみの とおりと ひろばを つなぐ はた
  for (const [a, b, x, y] of [[29.5, 29.6, 34.5, 29.6], [29.5, 37.6, 34.5, 37.6], [26.5, 14.6, 37.5, 14.6], [21.5, 30.9, 29.5, 29.6], [34.5, 29.6, 42.5, 30.9]]) {
    if (!seen(a * S - 20, b * S - 40, x * S + 20, y * S + 60)) continue; const n = Math.round((x - a) * 1.6); c.strokeStyle = '#8a6a50'; c.lineWidth = 2; c.beginPath(); const at = (f) => [(a + (x - a) * f) * S, (b + (y - b) * f) * S + Math.sin(f * Math.PI) * 24]; for (let k = 0; k <= n; k++) c.lineTo(...at(k / n)); c.stroke();
    for (let k = 0; k < n; k++) { const [X, Y] = at((k + 0.5) / n), q = Math.sin(t / 380 + k + a) * 3; poly(c, RAIN[k % 8], X - 9, Y, X + 9, Y, X + q, Y + 19); }
  }
}

// ---- 🎡 かごの なかから みた けしき（がめん いっぱい） ----
const rnd = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, f) => { const p = (c, s) => parseInt(c.slice(s, s + 2), 16); return '#' + [1, 3, 5].map((s) => Math.round(p(a, s) + (p(b, s) - p(a, s)) * f).toString(16).padStart(2, '0')).join(''); };
export function drawRide(c, W, H, t, now, k, night, dusk, riders, emoji, cold) {
  const ph = T.phase(k, now), h = (1 - Math.cos(ph * TAU)) / 2, side = -Math.sin(ph * TAU), M = Math.min(W, H), u = M / 100, Y0 = H * (0.36 + h * 0.08), col = (a, b, d) => mix(mix(a, d, dusk * (1 - night)), b, night);
  const sky = c.createLinearGradient(0, 0, 0, Y0); sky.addColorStop(0, col('#6cc3f2', '#10173f', '#8a86c9')); sky.addColorStop(1, col('#dff5ff', '#3b4a8c', '#ffc59a')); c.fillStyle = sky; c.fillRect(0, 0, W, Y0 + 2);
  if (night > 0.1) { for (let n = 0; n < 70; n++) { c.globalAlpha = night * (0.5 + 0.5 * Math.sin(t / 600 + n * 3)); dot(c, rnd(n) * W, rnd(n + 200) * Y0 * 0.95, (0.25 + rnd(n + 90) * 0.4) * u, '#fffbe0'); } c.globalAlpha = night; c.save(); c.translate(W * 0.82, H * 0.14); c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(0, 0, 5 * u, 0.5, Math.PI * 1.5 + 0.5); c.quadraticCurveTo(-4.2 * u, -1 * u, 5 * u * Math.cos(0.5), 5 * u * Math.sin(0.5)); c.fill(); c.restore(); c.globalAlpha = 1; }
  else dot(c, W * 0.84, H * 0.13, 5.5 * u, dusk > 0.4 ? '#ffb35c' : '#fff0a0');
  c.globalAlpha = 1 - night * 0.75; for (let n = 0; n < 6; n++) { const x = ((rnd(n) * 1.5 + t / 90000 * (1 + n % 3)) % 1.5 - 0.25) * W, y = Y0 * (0.18 + rnd(n + 5) * 0.55), s = (2.6 + rnd(n + 9) * 2.4) * u; for (const [a, b, r] of [[-1.3, 0, 0.75], [0, -0.4, 1.05], [1.3, 0, 0.8]]) dot(c, x + a * s, y + b * s, r * s, '#fff'); } c.globalAlpha = 1;
  // うみ と とおくの じぶんの しま
  const sea = c.createLinearGradient(0, Y0, 0, H); sea.addColorStop(0, col('#8fdcf2', '#2f4687', '#f0b9a0')); sea.addColorStop(0.5, col('#48b3dd', '#1d2f6b', '#7f9fc9')); c.fillStyle = sea; c.fillRect(0, Y0, W, H - Y0); for (let n = 0; n < 26; n++) { const f = rnd(n + 40), y = Y0 + f * f * H * 0.4, w = (1.5 + f * 6) * u; c.globalAlpha = 0.25 + 0.3 * Math.sin(t / 700 + n * 2); box(c, rnd(n + 60) * W, y, w, 0.35 * u + f * 0.4 * u, u, '#fff'); } c.globalAlpha = 1;
  { const x = W * 0.2, y = Y0 + (1 + h * 3) * u, s = (0.55 + h * 0.6) * u, g = col(cold ? '#eaf2f8' : '#8fd468', '#2c5550', '#a3b36a'); oval(c, x, y + 1.2 * s, 21 * s, 2.6 * s, col('#f6dfa4', '#5a6394', '#f0c79a')); oval(c, x, y, 18 * s, 2.6 * s, g); for (const [a, r] of [[-12, 2.6], [-8, 3.3], [9, 3], [13, 2.4]]) { box(c, x + a * s - 0.4 * s, y - 3 * s, 0.8 * s, 3 * s, 0, '#7a5030'); dot(c, x + a * s, y - 4.2 * s, r * s, col('#55b356', '#23494a', '#7d9a50')); } box(c, x - 3.5 * s, y - 4 * s, 7 * s, 4.4 * s, 0, '#fff3de'); poly(c, '#e8674f', x - 4.6 * s, y - 4 * s, x, y - 8 * s, x + 4.6 * s, y - 4 * s); box(c, x - 1 * s, y - 2.6 * s, 2 * s, 3 * s, 0, night > 0.3 ? '#ffe08a' : '#9a6234'); }
  { const x = ((t / 60000) % 1.3 - 0.15) * W, y = Y0 + 9 * u + h * 3 * u; box(c, x - 4 * u, y - 1.6 * u, 8 * u, 2 * u, [0, 0, u, u], '#fffaf2'); poly(c, '#ff9f8a', x - 0.4 * u, y - 2 * u, x - 0.4 * u, y - 8 * u, x + 4 * u, y - 2 * u); line(c, 'rgba(255,255,255,.7)', 0.4 * u, x - 9 * u, y + 0.6 * u, x - 4 * u, y + 0.4 * u); }
  // まちの やね（たかく なるほど したへ、ちいさく）
  const s = (1.55 - h * 0.85) * u, gy = Math.min(H * (0.86 + 0.02 * h) + (1 - h) * 6 * u, H * 0.72 + 9 * s), gx = W / 2 - side * 14 * u; c.fillStyle = col(cold ? '#e6eff7' : '#86cc62', '#23414a', '#b3b56a'); c.beginPath(); c.moveTo(-10, H + 10); c.lineTo(-10, gy - 11 * s); c.quadraticCurveTo(gx, gy - 22 * s, W + 10, gy - 11 * s); c.lineTo(W + 10, H + 10); c.fill();
  const lamp = night > 0.3 ? '#ffe08a' : '#cfeefb', n0 = Math.ceil(W / 2 / (15 * s)) + 2;
  for (let n = -n0; n <= n0; n++) { const q = n + 50, x = gx + n * 15 * s, y = gy - 9 * s + Math.abs(n) * 0.5 * s; if (q % 3 === 1) { box(c, x - 0.7 * s, y - 5 * s, 1.4 * s, 6 * s, 0, '#7a5030'); for (const [a, b, r] of [[-2.2, 6, 3.4], [2.2, 6, 3.4], [0, 9, 4]]) dot(c, x + a * s, y - b * s, r * s, col('#55b356', '#24504a', '#8fa04e')); continue; } const hh = (8 + rnd(q) * 6) * s; box(c, x - 5.5 * s, y - hh, 11 * s, hh + 3 * s, 0, col(['#fff3de', '#ffe3d6', '#e6f2ff'][q % 3], '#5a5f8f', '#ffdcb8')); poly(c, col(RAIN[q % 8], '#3d3f73', RAIN[q % 8]), x - 7 * s, y - hh, x, y - hh - 6 * s, x + 7 * s, y - hh); for (const a of [-2.6, 2.6]) box(c, x + a * s - 1.3 * s, y - hh + 2.4 * s, 2.6 * s, 2.8 * s, 0.4 * s, lamp); }
  { const x = gx + 7 * s, y = gy - 8 * s; box(c, x - 2.5 * s, y - 20 * s, 5 * s, 21 * s, 0, '#f9e6c8'); poly(c, '#5b9be0', x - 4 * s, y - 20 * s, x, y - 25 * s, x + 4 * s, y - 20 * s); dot(c, x, y - 16 * s, 2 * s, '#fffaf0'); }
  // まえを とぶ もの
  if (night < 0.4) for (let n = 0; n < 3; n++) { const x = W - ((t / (26000 + n * 7000) + n * 0.37) % 1.2 - 0.1) * W, y = H * (0.2 + n * 0.07) + Math.sin(t / 700 + n) * 2 * u, f = Math.sin(t / 130 + n * 2) * 1.6 * u; line(c, '#fff', 0.8 * u, x - 3 * u, y - f, x, y, x + 3 * u, y - f); }
  { const b = (t / 40000) % 1, x = W * (0.72 + Math.sin(t / 4000) * 0.02), y = H * (1.1 - b * 1.4); line(c, '#fff', 0.25 * u, x, y, x + Math.sin(t / 500) * u, y + 11 * u); oval(c, x, y - 4 * u, 3.8 * u, 4.6 * u, '#ff6b7d'); oval(c, x - 1.3 * u, y - 5.6 * u, 0.8 * u, 1.3 * u, 'rgba(255,255,255,.6)', 0.5); }
  if (night > 0.4) for (let n = 0; n < 3; n++) { const cyc = 4200 + n * 900, q = Math.floor(now / cyc) + n * 100, f = (now % cyc) / cyc, x = W * (0.12 + rnd(q) * 0.76), y = Y0 * (0.2 + rnd(q + 7) * 0.45), g = RAIN[Math.floor(rnd(q + 3) * 8)]; if (f < 0.25) dot(c, x, Y0 - (Y0 - y) * (f * 4), 0.6 * u, '#fff3b0'); else { const e = (f - 0.25) / 0.75, r = (1 - (1 - e) ** 3) * 13 * u; c.globalAlpha = 1 - e * e; for (let j = 0; j < 28; j++) { const a = j * TAU / 14, z = j < 14 ? 1 : 0.55; dot(c, x + Math.cos(a) * r * z, y + Math.sin(a) * r * z + e * e * 5 * u, 0.7 * u * (1 - e * 0.5), j < 14 ? g : '#fff6c4'); } c.globalAlpha = 1; } }
  // かご
  const w = Math.min(W * 0.92, 92 * u), x = W / 2, sway = Math.sin(t / 900) * 0.012, hc = RAIN[k], top = H * 0.17, bot = H * 0.72, dk = (q) => shade(q, -night * 0.4); c.save(); c.translate(x, 0); c.rotate(sway); c.translate(-x, 0);
  box(c, x - w / 2 - 2 * u, top - 9 * u, w + 4 * u, 10 * u, [9 * u, 9 * u, 2 * u, 2 * u], dk(shadeHex(hc, -0.18))); box(c, x - 1.5 * u, -20, 3 * u, top, 0, dk('#a9b3c6')); for (let n = 0; n < 9; n++) dot(c, x - w / 2 + (n + 0.5) * w / 9, top - 0.6 * u, 1.2 * u, night > 0.2 && (n + Math.floor(t / 300)) % 2 ? '#fff3a8' : '#ffe9c4');
  for (const d of [-1, 1]) box(c, x + d * w / 2 - (d > 0 ? 4.5 * u : 0), top, 4.5 * u, bot - top + 6 * u, 0, dk(shadeHex(hc, -0.12)));
  box(c, x - w / 2 + 4 * u, bot - 9 * u, w - 8 * u, 12 * u, 3 * u, dk('#e8b98a'));
  const s2 = Math.min(23 * u, w / (riders.length + 0.7)); riders.forEach((q, n) => { const X = x + (n - (riders.length - 1) / 2) * s2 * 1.08, Y = bot - 4 * u + Math.sin(t / 500 + n * 2) * 0.5 * u; q.draw(c, X, Y, s2 / 46, n); });
  box(c, x - w / 2 - u, bot, w + 2 * u, 40 * u, [3 * u, 3 * u, 16 * u, 16 * u], dk(hc)); box(c, x - w / 2 - 2 * u, bot - 1.5 * u, w + 4 * u, 5 * u, 2.5 * u, dk(shadeHex(hc, 0.4))); for (let n = 0; n < 5; n++) star(c, x + (n - 2) * w / 5.4, bot + 12 * u, 3.2 * u, dk(shadeHex(hc, 0.55))); c.restore();
}
const shadeHex = (c, f) => mix(c, f < 0 ? '#000000' : '#ffffff', Math.abs(f));
const star = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const b = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); };
