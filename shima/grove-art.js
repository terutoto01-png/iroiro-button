// きのこの森の島の え。T=48 の せかいの ざひょう
import { BUG_N, FACILITIES, GROVE, GROVE_BIG, GROVE_DOCK, GROVE_TREES, HIVES, ITEMS, KOBO_DOOR, MUSH_SPOTS, beesAwake, bugPos, finished, groveOf, mushAt } from './rules.js?v=39';
import { boat, drawPort, pier } from './farm-art.js?v=21';
import { drawForage, isArt, shroom } from './forage-art.js?v=17';

import { cold, isleSnow } from './season-art.js?v=15';

const TAU = Math.PI * 2;
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
const line = (c, x, y, X, Y, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); };
const at = (i) => [((i % 96) + 0.5) * 48, (Math.floor(i / 96) + 0.5) * 48];
export const drawThing = (c, emoji, e, x, y, s) => (isArt(e) ? drawForage(c, e, x, y, s) : emoji(c, e, x, y, s * 0.8));

function tree(c, x, y, t, k) {
  const s = Math.sin(t / 1100 + k) * 2;
  oval(c, x, y + 17, 34, 10, '#1d4a4155');
  box(c, x - 9, y - 30, 18, 48, 6, '#6b4531'); box(c, x - 9, y - 30, 7, 48, 5, '#855a40');
  for (const [a, b, r, col] of [[0, -44, 38, '#1f6b5c'], [-20, -54, 25, '#267a66'], [21, -56, 24, '#267a66'], [0, -74, 29, '#2f8c71'], [-8, -80, 16, '#49a884']]) oval(c, x + a + s * (b < -60 ? 1.4 : 0.7), y + b, r, r * 0.86, col);
  if (cold.on) for (const [a, b, r] of [[-24, -66, 15], [24, -68, 14], [0, -92, 19], [-10, -78, 13], [10, -80, 13]]) oval(c, x + a + s, y + b, r, r * 0.55, '#fbfdff');
  for (let j = 0; j < 5; j++) { const a = 0.35 + 0.35 * Math.sin(t / 700 + j * 2 + k); c.globalAlpha = a; oval(c, x - 24 + j * 12 + s, y - 50 - ((j * 17) % 34), 3, 3, '#d8ff9a'); } c.globalAlpha = 1;
}
function hive(c, x, y, t, v, now, got, emoji) {
  const up = beesAwake(v, now), X = x + 25, Y = y - 24 + (up && !got ? Math.sin(t / 45) * 1.5 : 0);
  line(c, x + 8, y - 44, X, Y - 18, 5, '#6b4531');
  for (const [a, w] of [[-13, 11], [-5, 16], [4, 17], [12, 12]]) oval(c, X, Y + a, w, 6.5, got ? '#b99b6a' : '#e8a92f');
  for (const [a, w] of [[-14, 9], [-6, 14], [3, 15], [11, 10]]) oval(c, X - 1, Y + a, w, 3.2, got ? '#cdb388' : '#ffd05a');
  oval(c, X, Y + 5, 5, 5, '#6b3f1c');
  if (got) return;
  if (up) for (let j = 0; j < 4; j++) { const a = t / 260 + j * 1.6; emoji(c, '🐝', X + Math.cos(a) * 30, Y + Math.sin(a * 1.3) * 20, 17); }
  else { emoji(c, '💤', X + 17, Y - 26 + Math.sin(t / 400) * 3, 20); emoji(c, '🍯', X - 2, Y - 1 + Math.sin(t / 300) * 1.5, 21); }
}
function big(c, x, y, t, k) {
  oval(c, x, y + 15, 32, 9, '#1d4a4155'); c.save(); c.translate(x, y - 18); c.scale(0.86 + Math.sin(t / 900 + k) * 0.01, 0.86); shroom(c, k ? '#b58be0' : '#ff8fa8', k ? '#7f58b5' : '#d65f80', '#fff6ea'); c.restore();
}
function kobo(c, x, y, t, site, emoji) {
  const cost = FACILITIES.kobo.cost, f = Object.keys(cost).reduce((n, k) => n + site[k] / cost[k], 0) / 3;
  c.save(); c.translate(x, y); oval(c, 0, -2, 70, 14, '#1d4a4155');
  if (!finished('kobo', site)) {
    for (const a of [-50, 42]) box(c, a, -30 - f * 50, 9, 32 + f * 50, 2, '#8a4b2d');
    if (f > 0.3) box(c, -52, -84, 104, 9, 3, '#8a4b2d');
    if (f > 0.6) box(c, -40, -76, 80, 60, 12, '#fff3dc');
    box(c, -40, -52, 80, 46, 6, '#fff0c5'); emoji(c, '🍄', -14, -31, 26); emoji(c, '🔨', 16, -31, 24);
    box(c, -31, -14, 62, 5, 2, '#d1bb94'); if (f) box(c, -31, -14, 62 * f, 5, 2, '#36a376');
    c.restore(); return;
  }
  // きのこの いえ
  c.fillStyle = '#e4cda5'; c.beginPath(); c.moveTo(-38, -66); c.quadraticCurveTo(-34, -30, -48, -2); c.lineTo(48, -2); c.quadraticCurveTo(34, -30, 38, -66); c.fill();
  c.fillStyle = '#fff3dc'; c.beginPath(); c.moveTo(-38, -66); c.quadraticCurveTo(-34, -30, -48, -2); c.lineTo(34, -2); c.quadraticCurveTo(24, -30, 28, -66); c.fill();
  box(c, -16, -45, 32, 43, [16, 16, 2, 2], '#6b4531'); box(c, -12, -41, 24, 39, [12, 12, 2, 2], '#a8693f'); oval(c, 7, -20, 2.5, 2.5, '#ffd34e');
  for (const s of [-1, 1]) { oval(c, s * 28, -36, 8, 9, '#6b4531'); oval(c, s * 28, -36, 5.5, 6.5, '#ffe58a'); }
  c.fillStyle = '#b52f2b'; c.beginPath(); c.moveTo(-82, -62); c.bezierCurveTo(-76, -160, 76, -160, 82, -62); c.quadraticCurveTo(0, -36, -82, -62); c.fill();
  c.fillStyle = '#ec4b3f'; c.beginPath(); c.moveTo(-82, -67); c.bezierCurveTo(-76, -160, 76, -160, 82, -67); c.quadraticCurveTo(0, -48, -82, -67); c.fill();
  for (const [a, b, r] of [[-46, -84, 12], [-12, -112, 14], [30, -108, 10], [52, -80, 11], [6, -76, 10]]) oval(c, a, b, r, r * 0.8, '#fff6ea');
  box(c, 38, -152, 13, 34, 3, '#8b7a70'); for (let j = 0; j < 3; j++) { const q = (t / 1700 + j / 3) % 1; c.globalAlpha = 0.5 * (1 - q); oval(c, 45 + Math.sin(q * 6) * 6, -154 - q * 34, 5 + q * 7, 5 + q * 6, '#fff'); } c.globalAlpha = 1;
  c.restore();
}

export function drawGrove(c, s, t, layers, emoji, now, me, flew) {
  if (!s.sites?.pier) return;
  const open = !!s.grove, X = (GROVE.x + 0.5) * 48, Y = (GROVE.y + 0.5) * 48, RX = GROVE.rx * 48, RY = GROVE.ry * 48;
  drawPort(c, s, 'pier', t, layers, emoji);
  for (const [rx, ry, col] of [[52, 50, '#50c8cf88'], [37 + Math.sin(t / 600) * 4, 33, '#a6ebe6'], [25, 23, '#effff3'], [20, 18, '#d6b578'], [17, 12, '#ecd09a'], [-14, -20, '#3f8f63'], [-17, -28, '#55a873']]) oval(c, X, Y, RX + rx, RY + ry, col);
  for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 0.2 + (k % 7) / 9.5, x = X + Math.cos(a) * RX * r * 0.9, y = Y + Math.sin(a) * RY * r * 0.84; if (k % 3) line(c, x, y, x + 3, y - 7, 2.5, '#3f8f63'); else oval(c, x, y, 17, 9, '#4a9b6a'); }
  isleSnow(c, [[X, Y, RX, RY]]);
  const [dx, dy] = at(GROVE_DOCK), [bx, by] = at(KOBO_DOOR);
  c.strokeStyle = '#c9b183'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx, dy); c.quadraticCurveTo((dx + bx) / 2, dy + 16, bx, by - 4); c.stroke();
  if (open) { pier(c, dx + 22, dy, 1); layers.push([dy / 48 - 0.1, () => boat(c, dx + 154, dy - 2, t + 500)]); }
  const day = s.day, mine = groveOf(me, day);
  GROVE_TREES.forEach((i, k) => { const [x, y] = at(i), v = HIVES.indexOf(i); layers.push([y / 48 + 0.2, () => { tree(c, x, y, t, k); if (v >= 0) hive(c, x, y, t, v, now, !open || mine.h.includes(v), emoji); }]); });
  GROVE_BIG.forEach((i, k) => { const [x, y] = at(i); layers.push([y / 48 + 0.2, () => big(c, x, y, t, k)]); });
  if (s.sites.kobo) layers.push([by / 48 - 0.7, () => kobo(c, bx, by - 20, t, s.sites.kobo, emoji)]);
  // ふわふわ ただよう ひかり
  layers.push([200, () => { for (let k = 0; k < 14; k++) { const a = k * 2.3 + t / 9000, r = 0.35 + (k % 5) / 8; c.globalAlpha = 0.3 + 0.3 * Math.sin(t / 600 + k * 1.9); oval(c, X + Math.cos(a) * RX * r, Y + Math.sin(a * 1.2) * RY * r - 26 + Math.sin(t / 900 + k) * 10, 3.4, 3.4, '#eaffa8'); } c.globalAlpha = 1; }]);
  if (!open) return;
  MUSH_SPOTS.forEach((i, v) => {
    if (mine.m.includes(v)) return;
    const [x, y] = at(i), k = mushAt(s, day, v), q = 1 + Math.sin(t / 420 + v * 1.7) * 0.04;
    layers.push([y / 48 + 0.1, () => { oval(c, x, y + 13, 17, 5, '#1d4a4155'); c.save(); c.translate(x, y + 15); c.scale(2 - q, q); drawForage(c, ITEMS[k].e, 0, -20, k === 'goldm' ? 46 : 41); c.restore(); if (k === 'goldm') emoji(c, '✨', x + 17, y - 22 + Math.sin(t / 260) * 3, 15); }]);
  });
  for (let v = 0; v < BUG_N; v++) {
    if (mine.b.includes(v)) continue;
    const q = bugPos(s, v, now), x = q.x * 48, y = q.y * 48, wing = q.k === 'bluefly' ? 0.45 + 0.55 * Math.abs(Math.sin(t / (q.walk ? 60 : 260))) : 1, up = q.walk ? 26 + Math.sin(t / 90 + v) * 5 : 6;
    layers.push([q.y + 0.15, () => {
      oval(c, x, y + 3, 11, 4, '#1d4a4155');
      c.save(); c.translate(x, y - up); c.scale((q.k === 'hopper' ? -q.face : 1) * wing, 1); if (q.walk && isArt(ITEMS[q.k].e)) { c.globalAlpha = 0.6; for (const d of [-1, 1]) oval(c, d * 14, -3, 13, 5 + 4 * Math.abs(Math.sin(t / 30)), '#ffffff', d * 0.5); c.globalAlpha = 1; } drawThing(c, emoji, ITEMS[q.k].e, 0, 0, 36); c.restore();
      if (t - (flew[v] ?? -1e9) < 900) emoji(c, '💨', x - q.face * 26, y - up, 20);
    }]);
  }
}

// よるの うえに のせる あかり。ひかりきのこ・ほたる・こうぼうの まどが もりを てらす
export function groveLights(c, s, t, glow, n, now, me) {
  if (!s.grove || n < 0.05) return;
  const day = s.day, mine = groveOf(me, day), soft = 0.85 + 0.15 * Math.sin(t / 700), put = (e, x, y, z) => { c.globalAlpha = n * 0.9; drawForage(c, e, x, y, z); c.globalAlpha = 1; };
  GROVE_TREES.forEach((i, k) => { const [x, y] = at(i); glow(x, y - 40, 120, 0.2 * n * soft, k % 2 ? '150,255,190' : '140,220,255'); });
  GROVE_BIG.forEach((i, k) => { const [x, y] = at(i); glow(x, y - 28, 105, 0.42 * n * soft, k ? '205,150,255' : '255,150,190'); });
  if (s.sites.kobo && finished('kobo', s.sites.kobo)) { const [x, y] = at(KOBO_DOOR); for (const d of [-28, 28]) glow(x + d, y - 56, 62, 0.6 * n); glow(x, y - 20, 90, 0.35 * n); }
  MUSH_SPOTS.forEach((i, v) => {
    if (mine.m.includes(v)) return;
    const [x, y] = at(i), k = mushAt(s, day, v);
    glow(x, y - 6, k === 'glow' ? 100 : k === 'goldm' ? 88 : 44, (k === 'glow' ? 0.6 : k === 'goldm' ? 0.55 : 0.3) * n * soft, k === 'glow' ? '120,240,255' : k === 'goldm' ? '255,220,110' : '255,230,190');
    if (k === 'glow' || k === 'goldm') put(ITEMS[k].e, x, y - 5, k === 'glow' ? 41 : 46);
  });
  for (let v = 0; v < BUG_N; v++) if (!mine.b.includes(v)) { const q = bugPos(s, v, now), h = q.k === 'hotaru', y = q.y * 48 - (q.walk ? 26 : 6); glow(q.x * 48, y, h ? 85 : 40, (h ? 0.7 * (0.6 + 0.4 * Math.sin(t / 420 + v)) : 0.28) * n, h ? '230,255,110' : '255,240,200'); if (h) put(ITEMS.hotaru.e, q.x * 48, y, 36); }
}
