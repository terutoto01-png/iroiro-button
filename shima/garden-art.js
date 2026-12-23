// しまづくりの え（みち・はな・そとの かざり・ぼうし・マイデザイン）。1ます = 48
// うごかない かざりは いちど かいて とっておく（iPad でも かるい）。
import { DECOR, DESIGN_COLORS, FLOWERS, PAVE, PETALS, TINTS, kindOf } from './garden.js?v=19';
const T = 48, TAU = Math.PI * 2;
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill(); };
const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.closePath(); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
const tone = (c, f) => { const n = parseInt(c.slice(1), 16), m = (v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
const shadow = (g, rx, ry = 6, y = -1) => oval(g, 0, y, rx, ry, 'rgba(20,40,10,.2)');
const W1 = '#b87d48', W2 = '#8f5a30', W3 = '#d9a873', ST = '#a9adb5', ST2 = '#83878f', ST3 = '#c9cdd4';
const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- マイデザイン（16×16。1もじ = 1いろ） ----
const grid = (f) => { let s = ''; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) s += f(x, y).toString(16); return s; };
const HEART = [0, 0, 0x1c38, 0x3e7c, 0x7ffe, 0x7ffe, 0x7ffe, 0x7ffe, 0x3ffc, 0x1ff8, 0x0ff0, 0x07e0, 0x03c0, 0x0180, 0, 0];
const heart = (x, y) => HEART[y] >> (15 - x) & 1;
export const PRESETS = [
  grid((x, y) => (heart(x, y) ? (x > 2 && x < 6 && y > 3 && y < 6 ? 14 : 4) : 14)),
  grid((x, y) => ((x >> 2) + (y >> 2)) % 2 ? 9 : 0),
  grid((x, y) => { const a = Math.atan2(y - 7.8, x - 7.5) + Math.PI / 2, r = Math.hypot(x - 7.5, y - 7.8), q = ((a / TAU * 5) % 1 + 1) % 1; return r < 3 + 4.4 * Math.abs(q - 0.5) * 2 ? 6 : 11; }),
  grid((x, y) => [4, 5, 6, 7, 10, 12][Math.floor((x + y) / 2.7) % 6]),
  grid((x, y) => { const r = Math.hypot(x - 7.5, y - 7.5); return r > 7.4 ? 9 : (y === 6 || y === 5) && (x === 5 || x === 10) ? 1 : y > 8 && r > 3.6 && r < 5 ? 1 : 6; }),
  grid((x, y) => { const u = (x % 8) - 3.5, v = (y % 8) - 3.5, r = Math.hypot(u, v); return r < 1.3 ? 6 : r < 3.6 && Math.abs(Math.sin(Math.atan2(v, u) * 2.5)) > 0.35 ? 13 : 7; }),
  grid((x, y) => { const k = (y + Math.round(Math.sin(x / 16 * TAU) * 1.6) + 16) % 8; return k < 3 ? 10 : k < 4 ? 0 : k < 7 ? 11 : 9; }),
  grid((x, y) => { const k = (x % 8 === 0) + (y % 8 === 0); return k === 2 ? 4 : k ? 14 : 0; }),
];
const pics = new Map();
export function designPic(s) {
  let c = pics.get(s); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  for (let i = 0; i < 256; i++) { g.fillStyle = DESIGN_COLORS[parseInt(s[i], 16)]; g.fillRect(i % 16, i >> 4, 1, 1); }
  if (pics.size > 300) pics.clear(); pics.set(s, c); return c;
}
export const designOf = (look, k) => look?.['d' + k] || PRESETS[k];
const mains = new Map();
export function mainColor(s) { // いちばん おおい いろ
  let c = mains.get(s); if (c) return c;
  const n = {}; for (const q of s) n[q] = (n[q] || 0) + 1;
  c = DESIGN_COLORS[parseInt(Object.keys(n).sort((a, b) => n[b] - n[a])[0], 16)]; if (mains.size > 300) mains.clear(); mains.set(s, c); return c;
}
export function paintDesign(g, s, x, y, w, h, u = w) { // u の おおきさで しきつめる
  const p = designPic(s), was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  if (u >= w && u >= h) g.drawImage(p, x, y, w, h);
  else { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let b = 0; b < h; b += u) for (let a = 0; a < w; a += u) g.drawImage(p, x + a, y + b, u + 0.5, u + 0.5); g.restore(); }
  g.imageSmoothingEnabled = was;
}

// ---- みち（mask: 1うえ 2みぎ 4した 8ひだり に おなじ みちが ある） ----
function corners(m, r = 13) { return [m & 1 || m & 8 ? 0 : r, m & 1 || m & 2 ? 0 : r, m & 4 || m & 2 ? 0 : r, m & 4 || m & 8 ? 0 : r]; }
const PAVES = {
  cobble(g, r) { g.fillStyle = '#b9b2a4'; g.fillRect(0, 0, T, T); for (const [x, y, w, h] of [[2, 2, 20, 14], [25, 3, 21, 17], [2, 19, 14, 15], [19, 23, 15, 12], [37, 23, 10, 13], [3, 37, 18, 10], [24, 38, 22, 9]]) { box(g, x, y, w, h, 6, ['#d8d2c5', '#cbc4b6', '#e2ddd0'][Math.floor(r(x + y) * 3)]); box(g, x + 3, y + 2, w - 9, 3, 2, 'rgba(255,255,255,.45)'); } },
  plank(g, r) { g.fillStyle = '#8f6238'; g.fillRect(0, 0, T, T); for (let k = 0; k < 3; k++) { box(g, 0, k * 16 + 1, T, 14, 1, ['#c99a62', '#bf8e57', '#d2a56e'][Math.floor(r(k) * 3)]); line(g, 'rgba(100,60,25,.3)', 1.5, 4 + r(k + 3) * 10, k * 16 + 6, 20 + r(k + 5) * 20, k * 16 + 6); dot(g, 4, k * 16 + 8, 1.5, '#7a5230'); dot(g, 44, k * 16 + 8, 1.5, '#7a5230'); } },
  brick(g, r) { g.fillStyle = '#d9bba5'; g.fillRect(0, 0, T, T); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) box(g, x * 24 + (y % 2) * 12 + 1, y * 12 + 1, 22, 10, 2, ['#c9674c', '#bd5a42', '#d67a5c'][Math.floor(r(x * 3 + y) * 3)]); },
  gravel(g, r) { g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, T, T); for (let k = 0; k < 46; k++) oval(g, r(k) * T, r(k + 50) * T, 2 + r(k + 9) * 2.4, 1.6 + r(k + 7) * 1.6, ['#bdb4a3', '#eee8da', '#a9a293', '#cbb99f'][k % 4]); },
  sandy(g, r) { g.fillStyle = '#e9cf95'; g.fillRect(0, 0, T, T); for (let k = 0; k < 12; k++) dot(g, r(k) * T, r(k + 20) * T, 1.4, k % 2 ? '#d3b272' : '#f8e6ba'); },
  check(g) { for (let k = 0; k < 4; k++) { g.fillStyle = k % 3 ? '#f6f1e8' : '#6d7a86'; g.fillRect((k % 2) * 24, (k >> 1) * 24, 24, 24); } g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(3, 3, 14, 3); g.fillRect(27, 27, 14, 3); },
  petal(g, r) { for (let k = 0; k < 22; k++) oval(g, 4 + r(k) * 40, 4 + r(k + 31) * 40, 4.4, 2.6, ['#ffb7d2', '#ff9cc0', '#ffd7e6', '#fff1f6'][k % 4], r(k + 60) * 3); },
  tile(g, r) { g.fillStyle = '#e8f7f8'; g.fillRect(0, 0, T, T); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { box(g, x * 16 + 1, y * 16 + 1, 14, 14, 3, ['#7fd0d8', '#97dbe0', '#68bfd0'][Math.floor(r(x + y * 3) * 3)]); box(g, x * 16 + 3, y * 16 + 3, 7, 2, 1, 'rgba(255,255,255,.5)'); } },
  stump(g, r) { for (const [x, y, q] of [[15, 16, 12], [35, 33, 10]]) { oval(g, x, y + 3, q, q * 0.82, '#7a5230'); oval(g, x, y, q, q * 0.82, '#dcb27c'); g.strokeStyle = '#a9743f'; g.lineWidth = 1.5; for (const f of [0.68, 0.36]) { g.beginPath(); g.ellipse(x, y, q * f, q * 0.82 * f, 0, 0, TAU); g.stroke(); } } },
  shellway(g, r) { g.fillStyle = '#f7e6c9'; g.fillRect(0, 0, T, T); for (let k = 0; k < 7; k++) shell(g, 7 + (k % 3) * 17 + r(k) * 5, 9 + Math.floor(k / 3) * 16 + r(k + 4) * 4, 5.5, ['#ffc4b0', '#fff3e6', '#f5a9b8'][k % 3], r(k + 9) * 3 - 1.5); },
};
const BARE = { petal: 1, stump: 1 };
function spaCell(g, [deep, lite], m, r) { // おゆ。となりが おなじ おゆで ない がわに いわを ならべる
  g.beginPath(); g.roundRect(0, 0, T, T, corners(m)); g.save(); g.clip(); g.fillStyle = deep; g.fillRect(0, 0, T, T);
  for (let k = 0; k < 3; k++) { g.strokeStyle = lite; g.lineWidth = 2.4; g.lineCap = 'round'; const x = 8 + r(k) * 22, y = 10 + k * 14 + r(k + 5) * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 3, x + 13, y); g.stroke(); }
  if (!(m & 1)) { g.fillStyle = 'rgba(40,70,80,.2)'; g.fillRect(0, 0, T, 17); } g.restore();
  const rock = (x, y, a, b, k) => { oval(g, x, y + 2, a, b, '#6f747d'); oval(g, x, y, a, b, ['#a4a9b1', '#959aa3', '#b1b5bb'][k % 3]); oval(g, x - a * 0.25, y - b * 0.35, a * 0.45, b * 0.3, 'rgba(255,255,255,.35)'); };
  if (!(m & 1)) for (let k = 0; k < 3; k++) rock(8 + k * 16, 6 + r(k) * 2, 9, 6.5, k + 1);
  if (!(m & 8)) for (let k = 0; k < 3; k++) rock(5.5 + r(k + 2), 8 + k * 16, 6, 8.5, k);
  if (!(m & 2)) for (let k = 0; k < 3; k++) rock(42.5 - r(k + 4), 8 + k * 16, 6, 8.5, k + 2);
  if (!(m & 4)) for (let k = 0; k < 3; k++) rock(8 + k * 16, 41 - r(k + 6), 9, 6.5, k);
}
function noteCell(g, v) {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, T, T); g.fillStyle = `hsl(${(v - 1) * 42} 80% 62%)`; g.beginPath(); g.roundRect(4, 4, 40, 40, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(8, 7, 32, 8, 4); g.fill();
  oval(g, 20, 33, 6, 4.6, '#fff', -0.4); line(g, '#fff', 3, 25, 31, 25, 15, 33, 21);
}
function rinkCell(g, m, r) {
  g.beginPath(); g.roundRect(0, 0, T, T, corners(m)); g.save(); g.clip(); g.fillStyle = '#c5e6f5'; g.fillRect(0, 0, T, T); for (let k = 0; k < 3; k++) { const x = r(k) * 34, y = 8 + k * 14; line(g, 'rgba(255,255,255,.75)', 2, x, y + 7, x + 9, y); }
  g.fillStyle = '#fbfdff'; if (!(m & 1)) g.fillRect(0, 0, T, 6); if (!(m & 4)) { g.fillRect(0, 42, T, 6); g.fillStyle = '#cfdbe8'; g.fillRect(0, 46, T, 2); g.fillStyle = '#fbfdff'; } if (!(m & 2)) g.fillRect(42, 0, 6, T); if (!(m & 8)) g.fillRect(0, 0, 6, T); g.restore();
}
function raceCell(g, v) { // 1 = スタート（みどりに しろい はた）、2 = ゴール（いちまつ）
  g.fillStyle = v === 1 ? '#58b957' : '#fff'; g.fillRect(0, 0, T, T);
  if (v === 1) { oval(g, 24, 24, 17, 17, 'rgba(255,255,255,.28)'); line(g, '#fff', 3.4, 17, 37, 17, 11); poly(g, '#fff', 18, 11, 36, 18, 18, 26); } else { g.fillStyle = '#3c4048'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) g.fillRect(x * 12, y * 12, 12, 12); }
}
let puff = null;
export function drawSteam(g, S, x0, y0, x1, y1, t) { // ゆげ。1まいの えを うすく はるだけ
  if (!S.garden.p.size) return; let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const c = S.garden.p.get(y * S.W + x); if (!c || !PAVE[c[0]]?.spa || rnd(x, y) > 0.6) continue; if (++n > 40) return;
    if (!puff) { puff = mk(64, 64); const q = puff.getContext('2d'), h = q.createRadialGradient(32, 32, 2, 32, 32, 32); h.addColorStop(0, 'rgba(255,255,255,.8)'); h.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = h; q.fillRect(0, 0, 64, 64); }
    const u = (t / 3200 + rnd(y, x)) % 1, s = 26 + u * 34; g.globalAlpha = Math.sin(u * Math.PI) * 0.5; g.drawImage(puff, (x + 0.5) * T + Math.sin(t / 900 + x * 2 + u * 3) * 8 - s / 2, (y + 0.4) * T - u * 50 - s / 2, s, s);
  }
  g.globalAlpha = 1;
}
export function shell(g, x, y, r, c, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, r * 0.9); g.arc(0, 0, r, Math.PI * 0.86, Math.PI * 0.14); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(150,80,60,.4)'; g.lineWidth = Math.max(0.8, r * 0.13); g.beginPath(); for (const q of [-0.62, -0.2, 0.2, 0.62]) { g.moveTo(0, r * 0.75); g.lineTo(Math.sin(q * 1.4) * r * 0.86, -Math.cos(q * 1.4) * r * 0.86); } g.stroke(); g.restore();
}
const cells = new Map();
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function paveCell(code, m, v) {
  const key = code + m + '.' + v; let c = cells.get(key); if (c) return c;
  c = mk(96, 96); const g = c.getContext('2d'); g.scale(2, 2); const r = (k) => rnd(k + v * 17, 3);
  if (PAVE[code].ice) { rinkCell(g, m, r); cells.set(key, c); return c; }
  if (PAVE[code].spa) { spaCell(g, PAVE[code].spa, m, r); cells.set(key, c); return c; }
  if (!BARE[code]) { g.beginPath(); g.roundRect(0, 0, T, T, corners(m)); g.clip(); }
  if (PAVE[code].race) raceCell(g, PAVE[code].race); else if (PAVE[code].note) noteCell(g, PAVE[code].note); else PAVES[code](g, r);
  if (!BARE[code]) { g.fillStyle = 'rgba(70,45,20,.22)'; if (!(m & 1)) g.fillRect(0, 0, T, 2); if (!(m & 4)) g.fillRect(0, 45, T, 3); if (!(m & 2)) g.fillRect(46, 0, 2, T); if (!(m & 8)) g.fillRect(0, 0, 2, T); }
  cells.set(key, c); return c;
}
// 8×8 ますごとに 1まいに まとめて とっておく。かわった ところだけ かきなおす（みちだらけの しまでも かるい）
const CH = 8, SC = 1.75, sheets = new Map();
export function stalePaves(S, i) { // i の まわりを つくりなおす。i が なければ ぜんぶ
  if (i === undefined) return sheets.clear();
  const x = i % S.W, y = Math.floor(i / S.W); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) sheets.delete(Math.floor((x + a) / CH) + ',' + Math.floor((y + b) / CH));
}
function paveSheet(S, cx, cy, look) {
  const key = cx + ',' + cy; let c = sheets.get(key); if (c !== undefined) { sheets.delete(key); sheets.set(key, c); return c; }
  const M = S.garden.p, W = S.W; let g = null; c = null;
  for (let y = cy * CH; y < cy * CH + CH; y++) for (let x = cx * CH; x < cx * CH + CH; x++) {
    const i = y * W + x, q = x < W && M.get(i); if (!q) continue;
    if (!g) { c = mk(CH * T * SC, CH * T * SC); g = c.getContext('2d'); g.scale(SC, SC); g.translate(-cx * CH * T, -cy * CH * T); }
    const same = (j) => { const e = M.get(j); return !!e && e[0] === q[0]; };
    if (/^m\d$/.test(q[0])) paintDesign(g, designOf(look(q[1]), +q[0][1]), x * T, y * T, T + 0.5, T + 0.5);
    else if (PAVE[q[0]]) g.drawImage(paveCell(q[0], same(i - W) | same(i + 1) << 1 | same(i + W) << 2 | same(i - 1) << 3, Math.floor(rnd(x, y) * 3)), x * T, y * T, T + 0.5, T + 0.5);
  }
  sheets.set(key, c); let n = 0; for (const e of sheets.values()) if (e) n++;
  if (n > 40) for (const [k, e] of sheets) { sheets.delete(k); if (e) break; }
  return c;
}
export function drawPaves(g, S, x0, y0, x1, y1, look) {
  if (!S.garden.p.size) return;
  for (let y = Math.floor(y0 / CH); y * CH < y1; y++) for (let x = Math.floor(x0 / CH); x * CH < x1; x++) { const c = paveSheet(S, x, y, look); if (c) g.drawImage(c, x * CH * T, y * CH * T, CH * T, CH * T); }
}

// ---- はな ----
const petalC = (k, a) => (k === 7 ? `hsl(${(a / TAU) * 360},85%,66%)` : PETALS[k]);
const BLOOM = {
  tulip(g, x, y, k, s) { for (const a of [-1, 1, 0]) oval(g, x + a * 3.6 * s, y, 3.8 * s, 6.6 * s, k === 7 ? petalC(7, a * 2 + 3) : tone(PETALS[k], a ? -0.12 : 0.08), a * 0.28); },
  cosmos(g, x, y, k, s) { for (let a = 0; a < 6; a++) oval(g, x + Math.cos(a * 1.047) * 4.6 * s, y + Math.sin(a * 1.047) * 4.6 * s, 4 * s, 2.7 * s, petalC(k, a * 1.047), a * 1.047); dot(g, x, y, 2.6 * s, '#ffb21a'); },
  rose(g, x, y, k, s) { for (let a = 0; a < 5; a++) dot(g, x + Math.cos(a * 1.257) * 3.4 * s, y + Math.sin(a * 1.257) * 3.4 * s, 4 * s, petalC(k, a * 1.257)); const c = k === 7 ? '#ffd1ec' : tone(PETALS[k], -0.2); g.strokeStyle = c; g.lineWidth = 1.5 * s; g.beginPath(); for (let a = 0; a < 11; a++) { const r = a * 0.42 * s; g.lineTo(x + Math.cos(a * 0.95) * r, y + Math.sin(a * 0.95) * r); } g.stroke(); },
  pansy(g, x, y, k, s) { for (const [a, b] of [[-3.4, -3], [3.4, -3], [-4, 2], [4, 2], [0, 4.4]]) dot(g, x + a * s, y + b * s, 4 * s, k === 7 ? petalC(7, Math.atan2(b, a) + 3) : b < 0 ? tone(PETALS[k], -0.14) : PETALS[k]); oval(g, x, y + 1 * s, 3.4 * s, 2.4 * s, 'rgba(60,20,70,.55)'); dot(g, x, y + 1 * s, 1.5 * s, '#ffd23f'); },
};
function flower(g, k, color) {
  shadow(g, 17, 5, -2);
  for (const [x, y, s] of [[-10, -23, 1], [10, -20, 0.95], [0, -31, 1.12]]) {
    line(g, '#4b9a3c', 2.4, x * 0.45, -3, x, y); oval(g, x * 0.75 - 3.5, y * 0.45, 5, 2.2, '#62b54c', 0.6); oval(g, x * 0.75 + 3.5, y * 0.38, 5, 2.2, '#57a843', -0.6);
    BLOOM[k](g, x, y - 2, color, s);
  }
}

// ---- かざり（あしもとの まんなかが (0,0)。c = いろ、o = { t, n, mask, pic }） ----
const post = (g, x, h, c = W1, w = 6) => { box(g, x - w / 2, -h, w, h, 2, c); box(g, x - w / 2, -h, w / 3, h, 1, 'rgba(255,255,255,.18)'); };
const DRAW = {
  fence(g, c, o) { const m = o.mask || 0, d = tone(c, -0.22); if (m & 1) for (const y of [-44, -36]) box(g, -2.5, y - 4, 5, 30, 1, d); for (const s of [-1, 1]) if (m & (s < 0 ? 8 : 2) || !(m & 10)) { const w = m & 10 ? 25 : 15; for (const y of [-22, -12]) box(g, s < 0 ? -w : 0, y, w, 5, 1, d); box(g, s * 13 - 3.5, -29, 7, 28, [4, 4, 1, 1], c); } box(g, -4, -32, 8, 31, [5, 5, 1, 1], c); box(g, -2.5, -28, 2, 20, 1, 'rgba(255,255,255,.35)'); },
  hedge(g, c, o) { const m = o.mask || 0, l = m & 8 ? 24 : 20, r = m & 2 ? 24 : 20; box(g, -l, -27, l + r, 27, [m & 8 ? 0 : 9, m & 2 ? 0 : 9, 4, 4], '#3f8f42'); box(g, -l, -33, l + r, 20, [m & 8 ? 0 : 10, m & 2 ? 0 : 10, 5, 5], '#5cb353'); for (let k = 0; k < 9; k++) dot(g, -l + 4 + k * 5, -29 + rnd(k) * 12, 3, k % 2 ? '#74c866' : '#4aa047'); },
  wall(g, c, o) { const m = o.mask || 0, l = m & 8 ? 24 : 21, r = m & 2 ? 24 : 21; box(g, -l, -26, l + r, 26, 3, ST2); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const a = -l + x * 16 + (y % 2) * 5, w = Math.min(14, r - a); if (w > 2) box(g, a + 1, -25 + y * 9, w, 7.5, 2.5, y % 2 ^ x % 2 ? ST : ST3); } box(g, -l, -30, l + r, 6, 2, ST3); },
  lamp(g, c, o) { shadow(g, 11); post(g, 0, 48, '#4c515c', 5); box(g, -8, -5, 16, 5, 2, '#3b404a'); poly(g, c, -14, -52, 14, -52, 8, -64, -8, -64); box(g, -9, -52, 18, 14, [0, 0, 6, 6], o.n > 0.3 ? '#fff0a8' : '#eef6fb'); dot(g, 0, -66, 3, tone(c, -0.2)); },
  garland(g, c, o) { shadow(g, 7); post(g, 0, 46, W2, 5); const m = o.mask || 0, cs = ['#ff6b6b', '#ffd23f', '#6fd08c', '#6cb8ff', '#ff9ad5']; for (const s of [-1, 1]) if (m & (s < 0 ? 8 : 2) || !(m & 10)) { const w = m & 10 ? 24 : 15, q = m & 10 ? 11 : 24; line(g, '#5a4a40', 1.5, 0, -44, s * w * 0.5, -44 + q * 0.75, s * w, -44 + q); for (let k = 1; k < 4; k++) { const u = k / 3.4, X = s * w * u, Y = -41 + q * Math.min(1, u * 1.25); if (o.n > 0.3) dot(g, X, Y + 2, 6.5, 'rgba(255,240,170,.35)'); dot(g, X, Y + 2, 3.4, cs[(k + (s > 0 ? 2 : 0)) % 5]); } } },
  candle(g, c, o) { shadow(g, 14, 5); for (const [x, h, q] of [[-9, 13, 6], [9, 17, 6], [0, 9, 7]]) { box(g, x - q, -h - 2, q * 2, h, 3, '#fff6e6'); oval(g, x, -h - 2, q, 2.4, '#ffe9c4'); const f = Math.sin((o.t || 0) / 130 + x) * 1.2; oval(g, x + f * 0.4, -h - 8, 2.7, 5 + f * 0.6, '#ffae35'); oval(g, x, -h - 6.5, 1.4, 2.8, '#fff3b0'); } },
  bench(g, c) { shadow(g, 23, 6); for (const x of [-18, 18]) post(g, x, 15, '#5b5f69', 5); for (const x of [-18, 18]) box(g, x - 2, -34, 4, 24, 1, '#5b5f69'); for (const y of [-34, -26]) box(g, -23, y, 46, 6, 2, c); box(g, -23, -16, 46, 8, 3, tone(c, 0.18)); box(g, -23, -10, 46, 3, 1, tone(c, -0.25)); },
  stool(g, c) { shadow(g, 13, 5); for (const x of [-8, 8]) post(g, x, 13, W2, 4); oval(g, 0, -12, 13, 6, tone(c, -0.25)); oval(g, 0, -15, 13, 6, c); oval(g, -3, -16.5, 6, 2, 'rgba(255,255,255,.35)'); },
  parasol(g, c) { shadow(g, 25, 8); post(g, 0, 58, '#f3ead9', 4); for (let k = 0; k < 6; k++) { const a = -30 + k * 10; g.fillStyle = k % 2 ? '#fffaf0' : c; g.beginPath(); g.moveTo(0, -78); g.quadraticCurveTo(a * 0.75, -72, a, -50); g.quadraticCurveTo(a + 5, -46, a + 10, -50); g.quadraticCurveTo((a + 10) * 0.75, -72, 0, -78); g.fill(); } dot(g, 0, -79, 3, tone(c, -0.2)); },
  swing(g, c, o) { shadow(g, 28, 6); for (const s of [-1, 1]) { line(g, tone(c, -0.12), 5, s * 24, 0, s * 17, -66); line(g, c, 5, s * 12, -4, s * 17, -66); } line(g, tone(c, -0.2), 6, -21, -66, 21, -66); const q = o.sw || 0; for (const s of [-1, 1]) line(g, '#6c5a4a', 2, s * 9, -64, s * 9 + q, -17); box(g, -12 + q, -18, 24, 5, 2, W1); },
  tent(g, c) { shadow(g, 34, 9); poly(g, tone(c, -0.18), -34, 0, 0, -54, 34, 0); poly(g, c, -34, 0, 0, -54, -12, 0); poly(g, tone(c, 0.22), 34, 0, 0, -54, 20, 0); poly(g, '#5a4034', -11, 0, 0, -40, 11, 0); poly(g, '#fff1d8', -11, 0, 0, -40, -5, 0); line(g, W2, 3, 0, -53, 0, -62); poly(g, '#ffd23f', 0, -62, 12, -58, 0, -54); },
  fire(g, c, o) { shadow(g, 20, 8); for (let k = 0; k < 8; k++) oval(g, Math.cos(k * 0.785) * 17, -4 + Math.sin(k * 0.785) * 6, 5, 3.6, k % 2 ? ST : ST2); line(g, W2, 6, -11, -4, 9, -11); line(g, W1, 6, 11, -4, -9, -11); const f = (k) => Math.sin((o.t || 0) / 110 + k) * 2.4; for (const [x, h, w, col] of [[-5, 20, 7, '#ff7a2a'], [6, 23, 7, '#ff8f2e'], [0, 31, 8, '#ff9f30'], [0, 18, 5, '#ffe27a']]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w, -8); g.quadraticCurveTo(x - w, -8 - h * 0.5, x + f(x + h), -8 - h); g.quadraticCurveTo(x + w, -8 - h * 0.5, x + w, -8); g.fill(); } },
  flag(g, c, o) { shadow(g, 8, 4); post(g, -15, 66, '#efe6d6', 4); dot(g, -15, -67, 3.4, '#ffd23f'); const N = 8, w = 36, h = 26, f = (u) => Math.sin((o.t || 0) / 260 + u * 5) * 2.6 * u; for (let k = 0; k < N; k++) { const u = k / N, x = -13 + u * w, y = -64 + f(u); if (o.pic) { const s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(o.pic, k * 2, 0, 2, 16, x, y, w / N + 0.6, h); g.imageSmoothingEnabled = s; } else { g.fillStyle = c; g.fillRect(x, y, w / N + 0.6, h); } } },
  board(g, c, o) { shadow(g, 20, 5); for (const x of [-14, 14]) post(g, x, 22, W2, 5); box(g, -23, -54, 46, 40, 4, W2); box(g, -20, -51, 40, 34, 2, '#fffaf0'); if (o.pic) { const s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(o.pic, -17, -51, 34, 34); g.imageSmoothingEnabled = s; } },
  balloon(g, c, o) { shadow(g, 9, 4); box(g, -4, -5, 8, 5, 2, W2); const q = Math.sin((o.t || 0) / 700) * 2; for (const [x, y, k] of [[-10, -46, 0.2], [10, -48, -0.14], [0, -58, 0]]) { line(g, 'rgba(90,80,80,.5)', 1, 0, -5, x + q, y + 10); oval(g, x + q, y, 9.5, 11.5, tone(c, k)); oval(g, x - 3 + q, y - 4, 2.4, 3.6, 'rgba(255,255,255,.5)'); } },
  arch(g, c) { shadow(g, 30, 6); g.strokeStyle = '#f7f0e2'; g.lineWidth = 6; g.beginPath(); g.moveTo(-25, 0); g.lineTo(-25, -42); g.arc(0, -42, 25, Math.PI, 0); g.lineTo(25, 0); g.stroke(); for (let k = 0; k < 19; k++) { const u = k / 18, a = Math.PI * (1 + (u - 0.28) / 0.44), x = u < 0.28 ? -25 : u > 0.72 ? 25 : Math.cos(a) * 25, y = u < 0.28 ? -4 - u / 0.28 * 38 : u > 0.72 ? -4 - (1 - u) / 0.28 * 38 : -42 + Math.sin(a) * 25; dot(g, x + rnd(k) * 6 - 3, y, 6, k % 2 ? '#5fb255' : '#4a9d45'); if (k % 2 === 0) { dot(g, x, y, 4.6, c); dot(g, x, y, 1.6, '#fff6c8'); } } },
  planter(g, c) { shadow(g, 20, 5); for (let k = 0; k < 7; k++) { dot(g, -15 + k * 5, -17 - (k % 2) * 4, 6, k % 2 ? '#64b957' : '#4fa348'); } for (let k = 0; k < 6; k++) { dot(g, -14 + k * 5.6, -21 - (k % 2) * 4, 3.8, k % 3 ? c : tone(c, 0.45)); dot(g, -14 + k * 5.6, -21 - (k % 2) * 4, 1.3, '#fff3b0'); } box(g, -20, -15, 40, 14, 3, W1); box(g, -22, -17, 44, 5, 2, W3); },
  pond(g, c, o) { oval(g, 0, -12, 27, 17, ST2); for (let k = 0; k < 12; k++) oval(g, Math.cos(k * 0.524) * 25, -12 + Math.sin(k * 0.524) * 15, 6, 4.4, k % 2 ? ST : ST3); oval(g, 0, -12, 20, 11, '#55b8dc'); oval(g, -5, -15, 10, 3.4, 'rgba(255,255,255,.4)'); const a = (o.t || 0) / 1500; g.save(); g.translate(Math.cos(a) * 10, -11 + Math.sin(a) * 4.6); g.scale(Math.sin(a) > 0 ? 1 : -1, 1); oval(g, 0, 0, 4.6, 2.4, '#ff7a3d'); poly(g, '#ff7a3d', 4, 0, 8, -2.6, 8, 2.6); g.restore(); oval(g, 10, -8, 6, 3, '#5fb255'); dot(g, 10, -10, 2.7, '#ffb1d2'); },
  bird(g, c) { shadow(g, 9, 4); post(g, 0, 40, W2, 5); box(g, -12, -58, 24, 22, 3, '#fff3df'); poly(g, c, -17, -56, 0, -72, 17, -56); dot(g, 0, -48, 5, '#5a4034'); line(g, W2, 2.5, 0, -40, 0, -36); oval(g, 9, -73, 5, 4, '#6cb8ff'); dot(g, 13, -76, 3, '#6cb8ff'); poly(g, '#ffb21a', 15.5, -77, 19, -75.6, 15.5, -74.5); },
  mill(g, c, o) { shadow(g, 7, 3); post(g, 0, 42, '#f3ead9', 3.5); g.save(); g.translate(0, -44); g.rotate((o.t || 0) / 500); for (let k = 0; k < 4; k++) { g.rotate(TAU / 4); g.fillStyle = k % 2 ? tone(c, 0.5) : c; g.beginPath(); g.moveTo(0, 0); g.lineTo(3, -17); g.quadraticCurveTo(14, -14, 11, -5); g.closePath(); g.fill(); } g.restore(); dot(g, 0, -44, 3, '#fff'); },
  bear(g) { shadow(g, 19, 6); box(g, -18, -10, 36, 10, 3, ST2); box(g, -16, -13, 32, 6, 2, ST3); oval(g, 0, -27, 13, 15, ST); for (const s of [-1, 1]) { dot(g, s * 9, -54, 5, ST); dot(g, s * 9, -54, 2.4, ST2); oval(g, s * 9, -15, 6, 4.4, ST3); oval(g, s * 11, -30, 4, 8, ST2, s * 0.4); } dot(g, 0, -46, 12, ST); oval(g, 0, -42, 6, 4.4, ST3); for (const s of [-1, 1]) dot(g, s * 5, -48, 1.8, '#565a62'); oval(g, 0, -44, 2.4, 1.7, '#565a62'); oval(g, 0, -26, 7, 9, ST3); },
  snowman(g) { shadow(g, 18, 6); dot(g, 0, -14, 15, '#fff'); dot(g, 0, -37, 11, '#fff'); oval(g, -5, -20, 5, 8, 'rgba(140,180,220,.2)'); box(g, -10, -31, 20, 5, 2, '#e8564a'); box(g, 4, -30, 5, 12, 2, '#e8564a'); for (const s of [-1, 1]) { dot(g, s * 4, -40, 1.7, '#33363c'); line(g, W2, 2.4, s * 13, -18, s * 23, -29); } poly(g, '#ff9a3d', -1, -37, 9, -35, -1, -33.5); dot(g, 0, -19, 1.7, '#33363c'); dot(g, 0, -12, 1.7, '#33363c'); box(g, -10, -49, 20, 3.4, 1, '#3c4a63'); box(g, -7, -61, 14, 13, 2, '#3c4a63'); },
  net(g, c) { shadow(g, 25, 6); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; g.beginPath(); for (let k = -18; k <= 18; k += 6) { g.moveTo(k * 0.86, -34); g.lineTo(k, -8); } for (let y = -34; y <= -8; y += 6.5) { g.moveTo(-18, y); g.lineTo(18, y); } g.stroke(); for (const s of [-1, 1]) line(g, tone(c, -0.2), 3, s * 18, -34, s * 18, -8, s * 22, 0); line(g, c, 5, -22, 0, -22, -36, 22, -36, 22, 0); line(g, 'rgba(255,255,255,.5)', 1.6, -19, -37, 19, -37); },
  sakura(g) { bush(g, ['#f59fc0', '#ffc2d8', '#ffdfea'], '#8a5a48'); },
  momiji(g) { bush(g, ['#d8502e', '#f07a35', '#ffb24a'], '#7a5038'); },
  pine(g, c, o) { shadow(g, 20, 6); box(g, -4, -12, 8, 12, 2, W2); for (const [y, w] of [[-10, 25], [-30, 20], [-48, 14]]) { poly(g, '#2f7d4a', -w, y, 0, y - 32, w, y); poly(g, '#3f9a5c', -w, y, 0, y - 32, -w * 0.1, y); } const cs = ['#ff6b6b', '#ffd23f', '#6cb8ff', '#ff9ad5']; for (let k = 0; k < 9; k++) { const y = -14 - k * 7.4, w = (1 - k / 11) * 17, x = Math.sin(k * 2.2) * w, on = o.n > 0.3 && Math.sin((o.t || 0) / 420 + k * 1.7) > -0.2; if (on) dot(g, x, y, 6, 'rgba(255,240,170,.4)'); dot(g, x, y, 3, cs[k % 4]); } star(g, 0, -82, 7, '#ffd23f'); },
  palm(g) { shadow(g, 17, 6); g.strokeStyle = '#a97a48'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(-4, -34, 7, -62); g.stroke(); for (let k = 1; k < 6; k++) line(g, '#8a5f36', 1.6, -5 + k * 0.6, -k * 11, 4 + k * 0.7, -k * 11 - 1); for (const [a, l] of [[-2.9, 30], [-2.3, 27], [-0.85, 27], [-0.2, 30], [0.35, 25], [2.75, 25]]) { const x = 7 + Math.cos(a) * l, y = -62 + Math.sin(a) * l * 0.7 + 9; g.fillStyle = Math.abs(a) < 1.6 ? '#58b356' : '#46a04c'; g.beginPath(); g.moveTo(7, -64); g.quadraticCurveTo((7 + x) / 2, y - 21, x, y); g.quadraticCurveTo((7 + x) / 2, y - 9, 7, -60); g.fill(); } dot(g, 3, -59, 4, '#8a5a34'); dot(g, 11, -58, 4, '#9a6a40'); },
  shelllamp(g, c, o) { shadow(g, 13, 5); box(g, -9, -8, 18, 8, 3, '#e9d2a8'); shell(g, 0, -20, 15, o.n > 0.3 ? '#fff0b8' : '#ffd9c4'); dot(g, 0, -9, 3.4, '#fff'); },
  sandcastle(g) { shadow(g, 24, 6); box(g, -20, -17, 40, 17, 2, '#e3c07c'); for (const x of [-18, 0, 18]) { const h = x ? 30 : 40; box(g, x - 7, -h, 14, h, 2, '#efd294'); poly(g, '#d9b26a', x - 8, -h, x, -h - 11, x + 8, -h); } box(g, -4.5, -12, 9, 12, [5, 5, 0, 0], '#a67c40'); line(g, W2, 1.6, 0, -50, 0, -61); poly(g, '#ff6b6b', 0, -61, 10, -57.5, 0, -54); shell(g, -12, -8, 3.6, '#ffc4b0'); shell(g, 12, -8, 3.6, '#fff3e6'); },
};
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.628 - 1.571, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
function bush(g, cs, wood) {
  shadow(g, 24, 7); g.strokeStyle = wood; g.lineCap = 'round'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -34); g.stroke(); line(g, wood, 4, 0, -24, -13, -40); line(g, wood, 4, 0, -26, 13, -42);
  for (const [x, y, r, k] of [[-19, -46, 14, 0], [19, -47, 14, 0], [0, -44, 17, 0], [-12, -58, 15, 1], [13, -59, 15, 1], [0, -70, 14, 1], [-6, -66, 9, 2], [10, -66, 7, 2], [-19, -52, 7, 2], [20, -53, 6, 2]]) dot(g, x, y, r, cs[k]);
}
const ALIVE = { candle: 1, swing: 1, fire: 1, flag: 1, balloon: 1, pond: 1, mill: 1, pine: 1 };
const LINKS = { fence: 1, hedge: 1, wall: 1, garland: 1 };
export const SIT = Object.keys(DECOR).filter((k) => DECOR[k].sit);
export const paintDecor = (g, code, o = {}) => paint(g, code, o);
function paint(g, code, o) { // (0,0) = あしもと
  const [k, v] = code.split(':');
  if (FLOWERS[k]) return flower(g, k, +v);
  DRAW[k]?.(g, v?.[0] === 'm' ? '#fff' : TINTS[+v] || TINTS[0], o);
}
const stamps = new Map(), SW = 84, SH = 100;
export function drawDecor(g, S, i, t, n, look, sw) {
  const c = S.garden.d.get(i), k = kindOf(c[0]), W = S.W, X = (i % W + 0.5) * T, Y = Math.floor(i / W) * T + 40, v = c[0].split(':')[1];
  let mask = 0; if (LINKS[k]) { const q = (j) => { const e = S.garden.d.get(j); return !!e && kindOf(e[0]) === k; }; mask = q(i - W) | q(i + 1) << 1 | q(i + W) << 2 | q(i - 1) << 3; }
  const pic = v?.[0] === 'm' ? designPic(designOf(look(c[1]), +v[1])) : null;
  if (ALIVE[k] || pic) { g.save(); g.translate(X, Y); paint(g, c[0], { t: t + i * 97, n, mask, pic, sw }); g.restore(); return; }
  const lit = n > 0.3 && DECOR[k]?.glow ? 1 : 0, key = c[0] + mask + lit; let s = stamps.get(key);
  if (!s) { s = mk(SW * 2, SH * 2); const q = s.getContext('2d'); q.scale(2, 2); q.translate(SW / 2, SH - 10); paint(q, c[0], { t: 0, n: lit, mask }); stamps.set(key, s); }
  if (FLOWERS[k]) { g.save(); g.translate(X, Y); g.transform(1, 0, Math.sin(t / 900 + i) * 0.05, 1, 0, 0); g.drawImage(s, -SW / 2, 10 - SH, SW, SH); g.restore(); if (c[2]) wetMark(g, X, Y, i); } else g.drawImage(s, X - SW / 2, Y + 10 - SH, SW, SH);
}
function wetMark(g, X, Y, i) { for (let k = 0; k < 3; k++) dot(g, X - 9 + k * 9, Y - 17 - rnd(i, k) * 12, 1.8, 'rgba(160,225,255,.95)'); }
export function decorLights(S, x0, y0, x1, y1, glow, n, t) {
  if (S.garden.p.size) { let k = 0; for (let y = y0; y < y1 && k < 10; y++) for (let x = x0; x < x1 && k < 10; x++) { const c = S.garden.p.get(y * S.W + x); if (c && PAVE[c[0]]?.spa && rnd(x, y + 9) < 0.35) { k++; glow((x + 0.5) * T, (y + 0.5) * T, 90, 0.3 * n, '150,235,220'); } } } // おんせんの ほのかな あかり
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const c = S.garden.d.get(y * S.W + x); if (!c) continue; const k = kindOf(c[0]); if (!DECOR[k]?.glow) continue;
    const X = (x + 0.5) * T, Y = y * T + 40, f = k === 'fire' || k === 'candle' ? 1 + Math.sin(t / 120 + x) * 0.06 : 1;
    if (k === 'fire') glow(X, Y - 14, 120 * f, 0.55 * n, '255,150,70'); else if (k === 'lamp') glow(X, Y - 46, 88, 0.45 * n); else if (k === 'garland') glow(X, Y - 36, 52, 0.32 * n, '255,215,150'); else glow(X, Y - (k === 'pine' ? 42 : 14), (k === 'pine' ? 66 : 50) * f, 0.36 * n);
  }
}
const icons = new Map();
export function gardenIcon(code, look) { // パレットの え
  const my = code.match(/(?:^|:)m(\d)$/), key = code + (my ? designOf(look, +my[1]) : ''); let c = icons.get(key);
  if (!c) {
    c = mk(112, 112); const g = c.getContext('2d');
    if (code.length === 2 && my) { g.beginPath(); g.roundRect(8, 8, 96, 96, 12); g.clip(); paintDesign(g, designOf(look, +my[1]), 8, 8, 96, 96); }
    else if (PAVE[code]) { g.translate(8, 8); g.drawImage(paveCell(code, 0, 0), 0, 0); }
    else { const k = kindOf(code), tall = { pine: 90, sakura: 86, momiji: 86, parasol: 84, palm: 86, bird: 82, swing: 72, flag: 74, balloon: 72, lamp: 70, arch: 74, snowman: 63, tent: 64, sandcastle: 63 }[k] || (FLOWERS[k] ? 44 : 60), u = Math.min(1.9, 104 / tall); g.translate(56, 104); g.scale(u, u); paint(g, code, { t: 0, n: 0, pic: my ? designPic(designOf(look, +my[1])) : null }); }
    if (icons.size > 400) icons.clear(); icons.set(key, c);
  }
  const o = mk(112, 112); o.getContext('2d').drawImage(c, 0, 0); return o;
}

// ---- ぼうし（かおの まんなかが (0,0)、かおの おおきさ 30） ----
export function drawHat(g, k, c = '#e8564a') {
  if (k === 'cap') { g.fillStyle = c; g.beginPath(); g.arc(0, -8, 11, Math.PI, 0); g.fill(); box(g, -1, -10, 19, 4, 2, tone(c, -0.25)); dot(g, 0, -19, 2, '#fff'); }
  else if (k === 'straw') { oval(g, 0, -10, 20, 5, '#e2b65a'); g.fillStyle = '#f0cc78'; g.beginPath(); g.ellipse(0, -11, 11, 11, 0, Math.PI, 0); g.fill(); box(g, -11, -14, 22, 4, 1, c); }
  else if (k === 'crown') { poly(g, '#ffce3a', -11, -9, -12, -22, -5, -16, 0, -25, 5, -16, 12, -22, 11, -9); for (const [x, y] of [[-12, -22], [0, -25], [12, -22]]) dot(g, x, y, 2, '#fff2b0'); dot(g, 0, -13, 2.4, c); }
  else if (k === 'ribbon') { for (const s of [-1, 1]) { oval(g, s * 7, -16, 7.5, 5, c, s * -0.35); oval(g, s * 7, -16, 3.6, 2, tone(c, -0.22), s * -0.35); } dot(g, 0, -15.5, 3.4, tone(c, 0.25)); }
  else if (k === 'flower') { for (let a = 0; a < 7; a++) { const x = -13 + a * 4.4, y = -9 - Math.sin((a + 0.5) / 7 * Math.PI) * 6; dot(g, x, y, 4, '#5fb255'); dot(g, x, y - 1, 3.4, ['#ff94bd', '#ffd23f', '#fff', '#a56be0'][a % 4]); dot(g, x, y - 1, 1.2, '#ffb21a'); } }
  else if (k === 'wizard') { oval(g, 0, -9, 18, 4.4, tone(c, -0.3)); poly(g, c, -11, -9, 3, -39, 11, -9); star(g, 1, -18, 4, '#ffe27a'); dot(g, 3, -39, 2.4, '#ffe27a'); }
  else if (k === 'party') { poly(g, c, -9, -9, 0, -34, 9, -9); line(g, '#fff', 2.4, -6, -17, 5, -14); line(g, '#ffe27a', 2.4, -3.4, -24, 2.8, -22); dot(g, 0, -34, 4, '#ffe27a'); }
  else if (k === 'knit') { g.fillStyle = c; g.beginPath(); g.ellipse(0, -9, 13, 14, 0, Math.PI, 0); g.fill(); box(g, -14, -12, 28, 6, 3, '#fff6ea'); dot(g, 0, -24, 4.6, '#fff6ea'); }
  else if (k === 'chef') { for (const [x, y, r] of [[-8, -21, 7], [8, -21, 7], [0, -25, 8]]) dot(g, x, y, r, '#fff'); box(g, -10, -19, 20, 11, 2, '#f4f1ec'); }
  else if (k === 'santa') { g.fillStyle = '#e23b35'; g.beginPath(); g.moveTo(-12, -11); g.quadraticCurveTo(-8, -32, 6, -31); g.quadraticCurveTo(17, -29, 18, -15); g.quadraticCurveTo(12, -21, 11, -11); g.fill(); box(g, -14, -14, 28, 7, 3.5, '#fffaf2'); dot(g, 18, -13, 4.4, '#fffaf2'); }
  else if (k === 'deer') { for (const s of [-1, 1]) { line(g, '#8a5a34', 3, s * 6, -11, s * 10, -22, s * 9, -31); line(g, '#8a5a34', 2.6, s * 10, -21, s * 17, -26); oval(g, s * 13, -10, 5, 2.8, '#b07a4a', s * 0.4); } dot(g, 0, -13, 3.2, '#e23b35'); }
  else if (k === 'cat') for (const s of [-1, 1]) { poly(g, tone(c, -0.1), s * 3, -13, s * 12, -25, s * 14, -8); poly(g, '#ffd1dc', s * 6, -13, s * 11, -20, s * 12, -10); }
}
