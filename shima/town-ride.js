// おまちの カート・ふうせんやさん・ピアノの みち の え。ぜんぶ まちの けしきの なかに かく
import { TAU, box, dot, line, oval, poly, seen, still } from './draw.js?v=10';
import * as T from './town.js?v=7';
import { drawBalloon } from './town-wear.js?v=5';
const S = 48, RAIN = ['#ff6b6b', '#ff9f45', '#ffd23f', '#6bcb77', '#3fc1b0', '#4d96ff', '#a77be0', '#ff8fb8'];
const text = (c, s, x, y, size, col) => { c.font = `900 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); c.textBaseline = 'alphabetic'; };
export const star = (g, x, y, r, col, edge, a = 0) => { g.beginPath(); for (let k = 0; k < 10; k++) { const b = a - Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.52 : r; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); if (edge) { g.lineJoin = 'round'; g.lineWidth = r * 0.36; g.strokeStyle = edge; g.stroke(); } g.fillStyle = col; g.fill(); };

// ---- 🏎️ カート ----
const BODY = [['#ee4458', '#b92a40'], ['#ffd640', '#e8a92a'], ['#6fce6a', '#3f9f4c'], ['#ffc0d6', '#f285ac'], ['#ff5a68', '#cf3347'], ['#45bfb0', '#2a8f86']];
const eye = (g, x, y, r = 3.4) => { dot(g, x, y, r, '#2b2430'); dot(g, x + r * 0.3, y - r * 0.35, r * 0.36, '#fff'); };
const wheel = (g, x, y, a) => { dot(g, x, y, 8.6, '#3b3f4a'); dot(g, x, y, 4.6, '#e8ecf4'); for (let k = 0; k < 3; k++) line(g, '#8d97ab', 1.4, x, y, x + Math.cos(a + k * TAU / 3) * 4.2, y + Math.sin(a + k * TAU / 3) * 4.2); };
function sideOf(g, k, roll) { // みぎむき。(0, 0) = じめん
  const [a, d] = BODY[k];
  if (k === 5) for (let j = 0; j < 4; j++) poly(g, '#ffd23f', -34 + j * 6, -20 - j, -30 + j * 6, -32 - j, -25 + j * 6, -21 - j);
  if (k === 3) { dot(g, -35, -17, 6.5, '#fff'); for (const [x, r] of [[20, -0.12], [27, 0.16]]) { oval(g, x, -41, 4.6, 14, a, r); oval(g, x, -41, 2.2, 10, '#ff8fb8', r); } }
  if (k === 1) poly(g, d, -31, -20, -43, -29, -32, -11);
  if (k === 0) { box(g, -39, -35, 7, 18, 2, d); box(g, -44, -38, 17, 5, 2.5, d); }
  g.fillStyle = d; g.beginPath(); g.moveTo(-34, -7); g.lineTo(-34, -20); g.quadraticCurveTo(-34, -28, -25, -28); g.lineTo(-22, -20); g.lineTo(9, -20); g.quadraticCurveTo(13, -30, 24, -30); g.quadraticCurveTo(39, -29, 39, -15); g.quadraticCurveTo(39, -6, 30, -6); g.lineTo(-28, -6); g.closePath(); g.fill();
  g.save(); g.translate(0, -1.6); g.scale(0.96, 0.92); g.fillStyle = a; g.fill(); g.restore();
  if (k === 0) { box(g, -31, -14, 66, 4, 2, '#fff6de'); dot(g, 34, -20, 4, '#fff0a0'); dot(g, -8, -13, 7.5, '#fff'); star(g, -8, -13, 5.6, '#ffb52e'); }
  else if (k === 4) { for (const [x, y] of [[-27, -13], [-14, -11], [-2, -14], [9, -11], [18, -24], [31, -10], [22, -11]]) oval(g, x, y, 1.3, 2.2, '#ffe9a8'); eye(g, 29, -20); for (const r of [-0.6, 0, 0.6]) oval(g, 22 + r * 9, -32, 3, 6.5, '#5fb86a', r); }
  else { eye(g, 29, -20); if (k === 1) { poly(g, '#ff8a2b', 36, -21, 47, -16, 36, -12); oval(g, -6, -13, 10, 5, d, 0.15); } if (k === 2) { dot(g, 24, -32, 7.5, a); dot(g, 24, -32.5, 5.2, '#fff'); eye(g, 25.5, -32.5, 3); g.strokeStyle = '#2f7d3b'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(31, -17, 7, 0.4, 1.9); g.stroke(); dot(g, 29, -20, 3.6, a); } if (k === 3) { dot(g, 39, -17, 2.8, '#ff6f9c'); oval(g, 28, -13, 4, 2.4, 'rgba(255,90,140,.4)'); } if (k === 5) { for (let j = 0; j < 3; j++) poly(g, '#fff', 25 + j * 5, -11, 27.5 + j * 5, -6, 30 + j * 5, -11); dot(g, 37, -21, 1.4, '#1f6f68'); } }
  wheel(g, -21, -5, roll); wheel(g, 21, -5, roll);
}
function endOf(g, k, front) { // まえ・うしろ
  const [a, d] = BODY[k]; for (const x of [-25, 17]) box(g, x, -14, 9, 15, 4, '#3b3f4a');
  if (k === 3) { for (const s of [-1, 1]) { oval(g, s * 10, -38, 4.8, 14, a, s * 0.14); if (front) oval(g, s * 10, -38, 2.2, 10, '#ff8fb8', s * 0.14); } } if (k === 0) { box(g, -24, -35, 48, 5, 2.5, d); for (const x of [-14, 10]) box(g, x, -33, 4, 9, 1, d); } if (k === 5) for (const x of [-9, 0, 9]) poly(g, '#ffd23f', x - 5, -25, x, -36 + Math.abs(x) * 0.4, x + 5, -25); if (k === 4) for (const r of [-0.9, -0.3, 0.3, 0.9]) oval(g, r * 10, -28, 3.2, 7, '#5fb86a', r);
  box(g, -22, -28, 44, 25, 12, d); box(g, -20.5, -28, 41, 21.5, 11, a); if (k === 2) for (const s of [-1, 1]) { dot(g, s * 11, -29, 7.5, a); if (front) { dot(g, s * 11, -29.5, 5.2, '#fff'); eye(g, s * 11, -29, 3); } }
  if (k === 4) for (const [x, y] of [[-14, -20], [-5, -24], [5, -24], [14, -20], [-10, -11], [10, -11]]) oval(g, x, y, 1.3, 2.2, '#ffe9a8');
  if (!front) { if (k === 3) dot(g, 0, -15, 7, '#fff'); else if (k === 1) poly(g, d, -6, -14, 0, -27, 6, -14); else for (const s of [-1, 1]) dot(g, s * 14, -15, 3.2, '#ff8f7a'); return; }
  if (k === 0) { for (const s of [-1, 1]) dot(g, s * 13, -17, 4.6, '#fff0a0'); box(g, -7, -13, 14, 4, 2, '#fff6de'); return; }
  if (k !== 2) for (const s of [-1, 1]) eye(g, s * 9, -18, 3.4); if (k === 1) poly(g, '#ff8a2b', -6, -15, 6, -15, 0, -7); else if (k === 3) dot(g, 0, -13.5, 3, '#ff6f9c'); else if (k === 5) for (let j = -1; j < 2; j++) poly(g, '#fff', j * 7 - 3, -12, j * 7, -7, j * 7 + 3, -12); else { g.strokeStyle = 'rgba(60,30,30,.7)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(0, -15, 5.5, 0.5, Math.PI - 0.5); g.stroke(); }
}
// way: 0 = よこ、1 = まえ（したへ）、2 = うしろ（うえへ）。sit(g) = のって いる ひと
export function drawKart(c, k, x, y, o, sit) {
  const { way = 0, face = 1, roll = 0, go, t = 0 } = o, hop = go ? Math.abs(Math.sin(t / 70)) * 1.6 : 0; c.save(); c.translate(x, y); oval(c, 0, 1, way ? 27 : 40, way ? 8 : 9, 'rgba(0,0,0,.2)');
  if (go && !way) for (let j = 0; j < 3; j++) { const f = (t / 420 + j / 3) % 1; dot(c, -face * (42 + f * 22), -4 - f * 9, 3 + f * 4, `rgba(255,255,255,${0.55 * (1 - f)})`); }
  c.translate(0, -hop); if (sit) { c.save(); c.beginPath(); c.rect(-60, -130, 120, 113); c.clip(); c.translate(way ? 0 : -face * 5, -9); sit(c); c.restore(); }
  if (way) endOf(c, k, way === 1); else { c.scale(face, 1); sideOf(c, k, roll); } c.restore();
}
export function drawGarage(c) {
  const p = T.PLACES.kart, x = p.x * S, y = p.y * S, w = p.w * S, b = y + p.h * S, m = x + w / 2; if (!seen(x - 30, y - 90, x + w + 30, b + 20)) return;
  still(c, 'tw-garage', x - 22, y - 78, w + 44, b - y + 92, (g) => {
    oval(g, m, b, w / 2 + 14, 11, 'rgba(0,0,0,.17)'); box(g, x + 4, y - 6, w - 8, b - y + 4, 8, '#6d7c99'); box(g, x + 12, b - 34, w - 24, 30, 3, '#c9d1de'); for (let v = 0; v < 2; v++) for (let u = 0; u < 12; u++) if ((u + v) % 2) box(g, x + 12 + u * 18, b - 34 + v * 15, 18, 15, 0, '#eef2f8');
    [1, 0, 2].forEach((k, n) => { g.save(); g.translate(x + 48 + n * 72, b - 10); g.scale(0.74, 0.74); oval(g, 0, 1, 38, 7, 'rgba(0,0,0,.25)'); sideOf(g, k, n); g.restore(); });
    for (const q of [x, x + w - 12]) box(g, q, y - 10, 12, b - y + 10, 3, '#3f4b66'); for (let v = 0; v < 2; v++) for (let u = 0; u < 20; u++) box(g, x - 10 + u * (w + 20) / 20, y - 12 + v * 12, (w + 20) / 20 + 0.5, 12.5, 0, (u + v) % 2 ? '#fffaf2' : '#2f3850'); box(g, x - 14, y - 18, w + 28, 8, 4, '#ee4458');
    box(g, m - 76, y - 66, 152, 50, 14, '#7a4a2c'); box(g, m - 70, y - 60, 140, 38, 10, '#fff7e4'); text(g, 'カート', m + 22, y - 40, 24, '#7a4a2c'); g.save(); g.translate(m - 40, y - 28); g.scale(0.62, 0.62); sideOf(g, 0, 0.4); g.restore();
  });
}
export function drawStars(c, g, t, x0, y0, x1, y1) { // ⭐ まだ とって いない もの
  T.STARS.forEach(([a, b], k) => { if (g >> k & 1) return; const x = a * S, y = b * S; if (x < x0 - 50 || x > x1 + 50 || y < y0 - 60 || y > y1 + 90) return; const f = Math.sin(t / 380 + k); oval(c, x, y, 30, 11, 'rgba(255,214,60,.45)'); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 30 + f * 3, 11 + f, 0, 0, TAU); c.stroke(); c.save(); c.translate(x, y - 44 - f * 5); c.scale(Math.cos(t / 600 + k) * 0.25 + 0.8, 1); star(c, 0, 0, 23, '#ffd23f', '#fffbe6'); star(c, -4, -4, 8, '#fff3b0'); c.restore(); });
}
export function drawPointer(c, x, y, g, t) { // いちばん ちかい ⭐の ほうこう
  let best = null; T.STARS.forEach(([a, b], k) => { if (g >> k & 1) return; const d = Math.hypot(a * S - x, b * S - y); if (!best || d < best[0]) best = [d, a * S - x, b * S - y]; }); if (!best || best[0] < 150) return;
  const [d, dx, dy] = best, r = 86 + Math.sin(t / 200) * 5; c.save(); c.translate(x + dx / d * r, y - 22 + dy / d * r); c.save(); c.rotate(Math.atan2(dy, dx)); poly(c, '#fffbe6', 12, -13, 29, 0, 12, 13); poly(c, '#ff9f45', 15, -8, 25, 0, 15, 8); c.restore(); star(c, 0, 0, 12, '#ffd23f', '#fffbe6'); c.restore();
}

// ---- 🎈 ふうせんやさん ----
const HELD = { x: 0, y: -96 };
export function drawHeld(c, v, x, y, side, sway, t, col = '#8a7a70') { // (x, y) = あし。side = てを だす ほう
  const hx = x + side * 14, hy = y - 17, bx = hx + side * 7 + sway + Math.sin(t / 620 + x / 90) * 3, by = y + HELD.y + Math.abs(sway) * 0.35 + Math.sin(t / 800) * 2; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx + side * 6 + sway * 0.2, (hy + by) / 2 + 14, bx, by + 19); c.stroke(); dot(c, hx, hy, 3, '#ffe3c4'); drawBalloon(c, v, bx, by, 1, sway * 0.012);
}
export function drawSeller(c, t, emoji) {
  const p = T.PLACES.balloon, x = p.x * S, b = (p.y + p.h) * S, m = x + S; if (!seen(x - 40, b - 190, x + 140, b + 20)) return;
  [[0, -26, -138], [1, 6, -158], [5, 38, -134], [3, -50, -112], [2, 62, -108], [4, 14, -120]].forEach(([v, u, h], j) => { const q = Math.sin(t / 700 + j * 1.3) * 3; line(c, 'rgba(120,100,90,.8)', 1.3, m + 30, b - 48, m + u + q, b + h + 17); drawBalloon(c, v, m + u + q, b + h + Math.cos(t / 900 + j) * 2, 0.92, q * 0.02); });
  emoji(c, '🦊', m - 16, b - 60 + Math.sin(t / 430) * 1.6, 36);
  still(c, 'tw-seller', x - 14, b - 52, 124, 62, (g) => { oval(g, m, b, 56, 9, 'rgba(0,0,0,.18)'); box(g, x - 4, b - 42, 104, 34, 7, '#ff8fb8'); for (let k = 0; k < 5; k++) box(g, x + 4 + k * 20, b - 42, 9, 34, 0, '#ffd9e6'); box(g, x - 8, b - 48, 112, 10, 5, '#e6b27c'); box(g, x + 7, b - 33, 82, 21, 7, '#fff7e4'); text(g, 'ふうせん', m, b - 22, 16, '#7a4a2c'); for (const q of [x + 12, x + 84]) { dot(g, q, b - 4, 9, '#7a4a2c'); dot(g, q, b - 4, 5, '#e6b27c'); } });
}
export function drawFly(c, q, t) { // そらへ とんで いく
  const f = (t - q.t) / 6500; if (f >= 1) return false; const x = q.x * S + Math.sin(f * 9) * 22 * f + f * 60, y = q.y * S + HELD.y - f * f * 620 - f * 160; c.save(); c.globalAlpha = Math.min(1, (1 - f) * 4); c.strokeStyle = '#8a7a70'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + 18); c.quadraticCurveTo(x + Math.sin(t / 160) * 7, y + 40, x + Math.sin(t / 200) * 4, y + 66); c.stroke(); drawBalloon(c, q.v, x, y, 1, Math.sin(t / 400) * 0.12); c.restore(); return true;
}

// ---- 🎹 ピアノの みち ----
export function drawPiano(c, lit, t) { // lit[n] = なった とき
  const p = T.PLACES.piano, x = p.x * S, y = p.y * S, w = p.w * S, h = p.h * S; if (!seen(x - 20, y - 20, x + w + 20, y + h + 30)) return;
  still(c, 'tw-piano', x - 12, y - 8, w + 24, h + 24, (g) => { box(g, x - 9, y - 4, w + 18, h + 17, 16, '#4a3550'); box(g, x - 9, y - 6, w + 18, h + 13, 16, '#6b4d73'); for (let k = 0; k < 8; k++) { box(g, x + k * S + 2, y + 2, S - 4, h - 4, 9, '#d8cfe0'); box(g, x + k * S + 2, y + 2, S - 4, h - 10, 9, '#fffdf8'); box(g, x + k * S + 7, y + h - 52, S - 14, 34, 9, RAIN[k]); dot(g, x + k * S + S / 2, y + h - 35, 6, 'rgba(255,255,255,.75)'); } });
  for (let k = 0; k < 8; k++) { const f = (t - (lit[k] ?? -1e9)) / 520; if (f >= 1) continue; c.globalAlpha = 1 - f; box(c, x + k * S + 2, y + 6, S - 4, h - 10, 9, RAIN[k]); c.globalAlpha = 1; }
}
export function drawNotes(c, notes, t) { for (const q of notes) { const f = (t - q.t) / 1100, x = q.x + Math.sin(f * 6 + q.n) * 9, y = q.y - f * 74; c.globalAlpha = Math.min(1, (1 - f) * 2.5); line(c, '#fff', 7, x + 6, y, x + 6, y - 22, x + 15, y - 17); oval(c, x, y, 10, 8, '#fff', -0.3); line(c, RAIN[q.n], 3.4, x + 6, y, x + 6, y - 22, x + 15, y - 17); oval(c, x, y, 7.4, 5.6, RAIN[q.n], -0.3); c.globalAlpha = 1; } }
