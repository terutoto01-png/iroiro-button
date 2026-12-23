// きせつと てんきの え（ゆきの じめん・あしあと・ふる ゆき・あめ・にじ・ゆきだま・ゆきだるま）。T=48 の せかいの ざひょう
import { drawHat } from './garden-art.js?v=18';
import { TINTS } from './garden.js?v=18';
import { ballR } from './life.js?v=16';
const T = 48, TAU = Math.PI * 2;
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
export const cold = { on: false }; // いま ゆきげしき か（まいフレーム main.js が きめる）

// やねや 木に つもった ゆき。まんなか (x, y)、はば w。したは ふぞろいに たれる
export function cap(c, x, y, w, h = 9, seed = 0) {
  if (!cold.on) return;
  const n = Math.max(3, Math.round(w / 15)), s = w / n, l = x - w / 2;
  const path = (d) => { c.beginPath(); c.moveTo(l, y + d); c.quadraticCurveTo(l + 2, y - h + d, l + s, y - h + d); c.lineTo(l + w - s, y - h + d); c.quadraticCurveTo(l + w - 2, y - h + d, l + w, y + d); for (let k = n - 1; k >= 0; k--) { const q = 4 + ((k * 7 + seed * 3) % 5) * 1.3; c.quadraticCurveTo(l + (k + 0.5) * s, y + q * 2 + d, l + k * s, y + d); } c.fill(); };
  c.fillStyle = 'rgba(120,150,190,.35)'; path(2); c.fillStyle = '#fbfdff'; path(0);
}
// 台形の やね（うえ x1〜x2 の y1、した x3〜x4 の y2）を うえから f まで ゆきで おおう
export function roofSnow(c, x1, x2, y1, x3, x4, y2, f = 0.62) {
  if (!cold.on) return;
  const l = x1 + (x3 - x1) * f, r = x2 + (x4 - x2) * f, y = y1 + (y2 - y1) * f, n = Math.round((r - l) / 19);
  c.fillStyle = '#fbfdff'; c.beginPath(); c.moveTo(x1, y1 - 5); c.lineTo(x2, y1 - 5); c.lineTo(r, y); for (let k = n - 1; k >= 0; k--) c.quadraticCurveTo(l + (k + 0.5) * (r - l) / n, y + 9 + (k % 3) * 4, l + k * (r - l) / n, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(150,180,215,.28)'; c.beginPath(); c.ellipse((l + r) / 2, y - 3, (r - l) * 0.42, 4, 0, 0, TAU); c.fill();
}
export function isleSnow(c, isles) { // ほかの しまは じめんの うえに うすく
  if (!cold.on) return;
  for (const [x, y, rx, ry] of isles) { oval(c, x, y, rx - 20, ry - 29, 'rgba(238,245,252,.9)'); for (let k = 0; k < 9; k++) oval(c, x + Math.cos(k * 2.3) * rx * 0.55, y - 14 + Math.sin(k * 2.9) * ry * 0.5, 34, 11, 'rgba(255,255,255,.7)'); }
}

// ---- あしあと（ゆきの うえだけ。それぞれの がめんで つけるので つうしんは いらない） ----
const steps = [], lastStep = new Map();
export function step(id, x, y, snowy, t, deep = 1) {
  const q = lastStep.get(id); if (!q) { lastStep.set(id, { x, y, n: 0 }); return; }
  const dx = x - q.x, dy = y - q.y, d = Math.hypot(dx, dy); if (d < 0.34) return;
  if (d < 2 && snowy) { const a = Math.atan2(dy, dx), s = q.n % 2 ? 1 : -1; steps.push([x * T - Math.sin(a) * 5 * s, y * T + 4 + Math.cos(a) * 4 * s, a, t, deep]); if (steps.length > 900) steps.splice(0, 150); }
  lastStep.set(id, { x, y, n: q.n + 1 });
}
export function trail(x, y, r, a, t) { steps.push([x * T, y * T + 6, a, t, -r]); if (steps.length > 900) steps.splice(0, 150); } // ゆきだまの とおった あと
export function drawSteps(c, t, f, box) {
  const life = f > 0 ? 45e3 : 120e3; // ふって いると はやく きえる
  while (steps.length && t - steps[0][3] > life) steps.shift();
  for (const [x, y, a, t0, k] of steps) {
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
    c.globalAlpha = Math.min(1, (life - t + t0) / 15e3) * (k < 0 ? 0.55 : 0.5);
    if (k < 0) oval(c, x, y, -k * 40, -k * 26, '#cddcec', a); else oval(c, x, y, 5.6 * k, 3.7 * k, '#9fb8d4', a);
  }
  c.globalAlpha = 1;
}

// ---- そら（がめんの ざひょう。W, H は CSS px） ----
const rnd = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
export function drawSky(c, t, sky, W, H, cx, cy, night) {
  const N = Math.round(Math.min(150, W * H / 7000));
  if (sky.k === 'snow') {
    c.fillStyle = `rgba(190,205,225,${0.12 * sky.f})`; c.fillRect(0, 0, W, H);
    for (const layer of [0, 1, 2]) {
      const r = 1.5 + layer * 1.1, sp = 26 + layer * 20, par = 0.35 + layer * 0.3; c.fillStyle = `rgba(255,255,255,${0.6 + layer * 0.13})`; c.beginPath();
      for (let k = layer; k < N * sky.f; k += 3) { const x = (((rnd(k) * (W + 60) + Math.sin(t / 1300 + k) * 16 + t * 0.012 - cx * par) % (W + 60)) + W + 60) % (W + 60) - 30, y = (((rnd(k + 500) * (H + 40) + t * sp / 1000 * (0.8 + rnd(k + 9) * 0.5) - cy * par) % (H + 40)) + H + 40) % (H + 40) - 20, q = r * (0.7 + rnd(k + 77) * 0.7); c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); }
      c.fill();
    }
  } else if (sky.f > 0) {
    c.fillStyle = `rgba(70,95,130,${0.24 * sky.f})`; c.fillRect(0, 0, W, H);
    c.strokeStyle = `rgba(210,232,255,${0.5 * sky.f})`; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
    for (let k = 0; k < N; k++) { const u = (t / 620 + rnd(k)) % 1, n = Math.floor(t / 620 + rnd(k)), x = rnd(k + n * 3.7) * (W + 60), y = u * (H + 60) - 40; c.moveTo(x, y); c.lineTo(x - 5, y + 21); } c.stroke();
    c.beginPath(); c.lineWidth = 1.4; for (let k = 0; k < N / 3; k++) { const v = t / 700 + rnd(k + 40), u = v % 1, n = Math.floor(v), x = rnd(k + n * 5.1) * W, y = rnd(k + n * 2.3 + 8) * H, r = 2 + u * 9; c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.45, 0, 0, TAU); } c.stroke();
  }
  if (sky.bow > 0 && night < 0.5) {
    const R = Math.max(W * 0.62, H * 0.75), x = W * 0.5, y = H * 0.2 + R, w = R * 0.028; c.save(); c.lineWidth = w + 1;
    ['#ff6b6b', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#748ffc', '#c594f5'].forEach((col, k) => { c.globalAlpha = 0.36 * sky.bow * (1 - night * 2); c.strokeStyle = col; c.beginPath(); c.arc(x, y, R - k * w, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }); c.restore();
  }
}

// ---- ゆきだま・ゆきだるま ----
const lump = (c, x, y, r) => { dot(c, x, y, r + 1.5, '#8fa9c6'); dot(c, x, y, r, '#c9d9ea'); dot(c, x - r * 0.05, y - r * 0.07, r * 0.94, '#f3f8fd'); oval(c, x - r * 0.3, y - r * 0.36, r * 0.5, r * 0.4, '#ffffff', -0.5); };
export function drawBall(c, x, y, d, t, roll = 0) {
  const r = ballR(d) * T; oval(c, x, y + 3, r * 1.05, r * 0.38, 'rgba(70,95,130,.25)'); lump(c, x, y - r * 0.8, r);
  if (roll) { c.save(); c.beginPath(); c.arc(x, y - r * 0.8, r * 0.92, 0, TAU); c.clip(); for (let k = 0; k < 3; k++) { const a = roll * 2.2 + k * 2.1; oval(c, x + Math.sin(a) * r * 0.8, y - r * 0.8 + Math.cos(k * 3) * r * 0.4, r * 0.18, r * 0.12, 'rgba(160,185,215,.6)'); } c.restore(); }
}
export function drawMan(c, m, x, y, t, k = 1) { // (x, y) = あしもと
  c.save(); c.translate(x, y); c.scale(k, k);
  const a = m.a * T, b = m.b * T, h = -a * 1.72 - b * 0.7, col = TINTS[m.c] || TINTS[0];
  oval(c, 0, 2, a * 1.08, a * 0.34, 'rgba(70,95,130,.28)'); lump(c, 0, -a * 0.86, a);
  c.strokeStyle = '#7a5434'; c.lineCap = 'round'; for (const s of [-1, 1]) { const w = s > 0 ? Math.sin(t / 700 + m.id) * 0.08 : 0; c.lineWidth = Math.max(2.5, a * 0.1); c.beginPath(); c.moveTo(s * a * 0.8, -a * 1.1); const X = s * (a * 1.45), Y = -a * (1.75 + w * 4); c.lineTo(X, Y); c.moveTo(s * a * 1.2, -a * 1.5); c.lineTo(s * a * 1.55, -a * 1.42); c.stroke(); }
  for (const q of [0.55, 0.95, 1.32]) dot(c, a * 0.03, -a * q, Math.max(1.8, a * 0.075), '#3c4250');
  lump(c, 0, h, b);
  c.fillStyle = col; c.beginPath(); c.roundRect(-b * 0.92, h + b * 0.62, b * 1.84, b * 0.42, b * 0.2); c.fill(); c.beginPath(); c.roundRect(b * 0.28, h + b * 0.75, b * 0.42, b * 1.05, b * 0.12); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(b * 0.28, h + b * 1.35, b * 0.42, b * 0.13);
  const e = (s, r = 0.1) => dot(c, s * b * 0.36, h - b * 0.12, b * r, '#2f3440'), arc = (X, Y, r, p, q) => { c.strokeStyle = '#2f3440'; c.lineWidth = Math.max(1.6, b * 0.08); c.beginPath(); c.arc(X, Y, r, p, q); c.stroke(); };
  if (m.f === 1) for (const s of [-1, 1]) arc(s * b * 0.36, h - b * 0.05, b * 0.15, Math.PI, 0); else if (m.f === 3) { e(-1); arc(b * 0.36, h - b * 0.05, b * 0.15, Math.PI, 0); } else for (const s of [-1, 1]) e(s, m.f === 2 ? 0.15 : 0.1);
  if (m.f === 2) { for (const s of [-1, 1]) dot(c, s * b * 0.32, h - b * 0.17, b * 0.05, '#fff'); oval(c, 0, h + b * 0.42, b * 0.12, b * 0.13, '#d8574c'); } else arc(0, h + b * 0.22, b * 0.3, 0.35, Math.PI - 0.35);
  for (const s of [-1, 1]) oval(c, s * b * 0.62, h + b * 0.2, b * 0.15, b * 0.1, 'rgba(255,140,150,.5)');
  c.fillStyle = '#ff9238'; c.beginPath(); c.moveTo(-b * 0.05, h - b * 0.05); c.lineTo(b * 0.55, h + b * 0.12); c.lineTo(-b * 0.05, h + b * 0.2); c.fill();
  c.save(); c.translate(0, h - b * 0.12); c.scale(b / 15, b / 15); drawHat(c, m.h, col); c.restore();
  c.restore();
}
