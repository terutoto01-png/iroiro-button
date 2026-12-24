// 広場の おまつり（やぐら・やたい・ちょうちん）と 花火の え
import { box, lively, oval, poly, still, TAU } from './draw.js?v=11';
import { FACILITIES, FEST_DOOR, FEST_FOOD, FEST_GOAL, FOOD_DOOR, GOODS_DOOR, GUESTS, ITEMS, fameLv, festBig, festLv, festOpen, finished, guestPos, guests, hash, shipAt } from './rules.js?v=55';

const at = (i) => [((i % 96) + 0.5) * 48, (Math.floor(i / 96) + 0.5) * 48];
const LAN = ['#ff6b57', '#ffd05a', '#ff9bb0', '#8fd9c8'];

export const lantern = (c, x, y, r, col) => still(c, 'lan' + r + col, x - r * 1.3, y - r * 1.6, r * 2.6, r * 3.2, (g) => paintLantern(g, x, y, r, col));
function paintLantern(c, x, y, r, col) {
  box(c, x - r * 0.5, y - r * 1.3, r, r * 0.35, 1, '#4a3029'); oval(c, x, y, r, r * 1.08, col);
  c.strokeStyle = 'rgba(90,30,20,.22)'; c.lineWidth = 1.2; for (const k of [-0.45, 0, 0.45]) { c.beginPath(); c.ellipse(x, y + k * r, r * Math.sqrt(1 - k * k), r * 0.16, 0, 0, Math.PI); c.stroke(); }
  oval(c, x - r * 0.35, y - r * 0.35, r * 0.2, r * 0.36, 'rgba(255,255,255,.5)'); box(c, x - r * 0.4, y + r * 0.95, r * 0.8, r * 0.3, 1, '#4a3029');
}
let T0 = 0; // いまの じかん（うごく ところが つかう）
function yagura(main, x, y, t, f, open, lv, emoji) {
  T0 = t; main.save(); main.translate(x, y); lively(main, 'yagura', -80, -156, 160, 176, (c, mv) => paintYagura(c, mv, f, open, lv, emoji), [open, lv, f.pot].join()); main.restore();
}
function paintYagura(c, mv, f, open, lv, emoji) {
  oval(c, 0, 2, 70, 14, '#6c4c2933');
  // やぐらの あし・だい
  for (const a of [-50, 42]) box(c, a, -92, 9, 94, 2, '#9b5731');
  c.strokeStyle = '#b86d3f'; c.lineWidth = 5; for (const [a, b] of [[-44, 44], [44, -44]]) { c.beginPath(); c.moveTo(a, -52); c.lineTo(b, 0); c.stroke(); }
  box(c, -60, -62, 120, 11, 3, '#d98f50'); 
  mv((c) => { for (const o of [0, 1]) { c.fillStyle = o ? '#fff8ec' : '#e8503f'; c.beginPath(); for (let k = o; k < 8; k += 2) c.roundRect(-58 + k * 14.5, -52, 14.5, 20 + 2 * Math.sin(T0 / 400 + k), [0, 0, 6, 6]); c.fill(); } });
  // たいこ
  const beatNow = () => open ? Math.max(0, Math.sin(T0 / 190)) ** 6 : 0;
  box(c, -8, -70, 16, 10, 2, '#7a4329'); (open ? mv : (fn) => fn(c))((c) => { const beat = beatNow(); oval(c, 0, -80, 23 + beat * 2, 19 + beat * 2, '#a83f2b'); oval(c, 0, -80, 17 + beat * 2, 14 + beat * 2, '#fff3d6'); oval(c, 0, -80, 5, 4.5, '#e8503f'); });
  // やね
  box(c, -50, -110, 100, 7, 2, '#d98f50'); poly(c, '#33507e', -72, -106, -30, -144, 30, -144, 72, -106); poly(c, '#4a6ca5', -64, -109, -27, -140, 27, -140, 64, -109); box(c, -33, -149, 66, 8, 3, '#ffcf48');
  mv((c) => { for (const a of [-52, -26, 26, 52]) lantern(c, a, -93 + Math.sin(T0 / 500 + a) * 1.5, 9, open ? LAN[(a + 78) / 26 % 4 | 0] : '#d9c6b0'); });
  // あつまった ぶん
  if (!open || lv < 3) { const q = Math.min(1, f.pot / FEST_GOAL); box(c, -39, -27, 78, 25, 7, '#8e4e2d'); box(c, -36, -24, 72, 19, 5, '#fff0c5'); emoji(c, '🏮', -26, -15, 15); box(c, -14, -18, 45, 7, 3, '#d1bb94'); if (q) box(c, -14, -18, Math.max(6, 45 * q), 7, 3, '#ff7a4f'); }
  else mv((c) => emoji(c, '🎉', 0, -14 - beatNow() * 5, 27));
}
function stall(main, x, y, t, a, b, goods, emoji) {
  T0 = t; main.save(); main.translate(x, y); lively(main, 'stall' + a, -72, -112, 144, 128, (c, mv) => paintStall(c, mv, a, b, goods, emoji)); main.restore();
}
function paintStall(c, mv, a, b, goods, emoji) {
  oval(c, 0, 1, 66, 12, '#6c4c2933');
  for (const d of [-54, 47]) box(c, d, -88, 7, 88, 2, '#8a4b2d');
  box(c, -52, -66, 104, 40, 2, '#5b3a30'); box(c, -58, -38, 116, 36, 5, '#b86d3f'); box(c, -58, -41, 116, 9, 3, '#f0b569');
  mv((c) => goods.forEach((e, k) => emoji(c, e, (k - (goods.length - 1) / 2) * 31, -52 + Math.sin(T0 / 420 + k) * 1.5, 27)));
  for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff8ec' : a; c.beginPath(); c.moveTo(-52 + k * 13, -104); c.lineTo(-39 + k * 13, -104); c.lineTo(-48 + k * 16, -78); c.arc(-56 + k * 16, -78, 8, 0, Math.PI); c.fill(); }
  box(c, -56, -109, 112, 8, 3, b);
  mv((c) => { for (const d of [-60, 60]) lantern(c, d, -70 + Math.sin(T0 / 480 + d) * 1.5, 9, '#ff6b57'); });
}
// ちょうちんの つな（ひろばを ひとまわり）
const POLES = [[41.2, 36], [48, 34.4], [54.8, 36], [55.6, 41], [54.8, 46], [48, 47.4], [41.2, 46], [40.4, 41]];
function lanterns(lv, t) {
  const out = [], gap = lv >= 3 ? 1.05 : lv >= 1 ? 1.4 : 2;
  POLES.forEach(([x, y], k) => { const [X, Y] = POLES[(k + 1) % POLES.length], n = Math.round(Math.hypot(X - x, Y - y) / gap); for (let j = 1; j <= n; j++) { const u = j / (n + 1); out.push([(x + (X - x) * u) * 48, (y + (Y - y) * u) * 48 - 74 + Math.sin(u * Math.PI) * 20 + Math.sin(t / 700 + k + j) * 1.5, LAN[(k + j) % 4]]); } });
  return out;
}
// おおきな ふなつきばと 客船
function ferry(c, x, y, t, sail) {
  const b = Math.sin(t / 640) * 2;
  oval(c, x + 118, y + 26, 128, 14, '#ffffff66');
  if (sail > 0.01) for (let k = 0; k < 4; k++) oval(c, x + 232 + k * 17, y + 24 + Math.sin(t / 130 + k) * 2, 15 - k * 2, 5, '#ffffffaa');
  c.save(); c.translate(x, y + b);
  // けむりと えんとつ
  for (let k = 0; k < 4; k++) { const u = (t / 2600 + k / 4) % 1; c.globalAlpha = 0.5 * (1 - u); oval(c, 158 + u * 34, -122 - u * 34, 7 + u * 11, 6 + u * 9, '#fff'); } c.globalAlpha = 1;
  box(c, 146, -116, 24, 44, 4, '#e8503f'); box(c, 146, -106, 24, 9, 0, '#fff8ec'); box(c, 143, -119, 30, 7, 3, '#33507e');
  // きゃくしつ
  box(c, 62, -78, 122, 30, 8, '#fffaf0'); box(c, 58, -82, 130, 8, 4, '#ff9f5a'); box(c, 38, -50, 166, 36, 7, '#fffaf0'); box(c, 33, -54, 176, 8, 4, '#4aa3df');
  for (let k = 0; k < 5; k++) box(c, 72 + k * 22, -69, 14, 14, 4, '#ffe39a'); for (let k = 0; k < 7; k++) { oval(c, 56 + k * 21, -30, 7.5, 7.5, '#33507e'); oval(c, 56 + k * 21, -30, 5.2, 5.2, '#a8e4f5'); }
  // せんたい
  c.fillStyle = '#33507e'; c.beginPath(); c.moveTo(2, -20); c.lineTo(236, -20); c.quadraticCurveTo(232, 26, 200, 26); c.lineTo(46, 26); c.quadraticCurveTo(16, 24, 2, -20); c.fill();
  c.fillStyle = '#e8503f'; c.beginPath(); c.moveTo(22, 12); c.lineTo(224, 12); c.quadraticCurveTo(216, 26, 200, 26); c.lineTo(46, 26); c.quadraticCurveTo(31, 24, 22, 12); c.fill();
  box(c, 0, -23, 238, 8, 3, '#fff8ec');
  // はたかざり
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, -22); c.lineTo(68, -104); c.lineTo(146, -116); c.moveTo(170, -116); c.lineTo(226, -22); c.stroke(); box(c, 66, -106, 4, 30, 1, '#7e4d38');
  for (let k = 1; k < 6; k++) { const X = 12 + (56 * k) / 6, Y = -22 - (82 * k) / 6; poly(c, LAN[k % 4], X - 5, Y, X + 7, Y + 2, X + 1, Y + 12); const U = 170 + (56 * k) / 6, V = -116 + (94 * k) / 6; poly(c, LAN[(k + 2) % 4], U - 5, V, U + 7, V + 2, U + 1, V + 12); }
  c.restore();
}
function wharf(c, s, t, L, emoji, now) {
  const w = s.sites?.wharf; if (!w) return;
  const cost = FACILITIES.wharf.cost, [x, y] = at(w.door), open = finished('wharf', w);
  if (!open) {
    const f = Object.keys(cost).reduce((n, k) => n + w[k] / cost[k], 0) / 3;
    for (let k = 0; k < 10; k++) if (k < f * 10) { box(c, x + 24 + k * 13, y - 34, 12, 66, 2, '#78402b'); box(c, x + 24 + k * 13, y - 36, 12, 62, 2, k % 2 ? '#d9924f' : '#edaf64'); }
    L.push([y / 48 - 0.55, () => { c.save(); c.translate(x, y - 14); for (const d of [-30, 30]) box(c, d - 4, -18, 8, 20, 2, '#76442d'); box(c, -42, -62, 84, 50, 7, '#8e4e2d'); box(c, -38, -58, 76, 42, 5, '#fff0c5'); emoji(c, '🚢', -15, -41, 28); emoji(c, '🔨', 17, -41, 23); box(c, -30, -23, 60, 5, 2, '#d1bb94'); if (f) box(c, -30, -23, 60 * f, 5, 2, '#36a376'); c.restore(); }]);
    return;
  }
  c.save(); c.translate(x, y); still(c, 'wharf', 14, -70, 152, 122, (c) => {
    for (let k = 0; k < 11; k++) { box(c, 18 + k * 13, -42, 12, 88, 2, '#6d3a27'); box(c, 18 + k * 13, -45, 12, 84, 2, k % 2 ? '#d9924f' : '#edaf64'); }
    for (const k of [2, 6, 10]) for (const d of [-46, 40]) { box(c, 18 + k * 13, d - 16, 12, 24, 4, '#76442d'); oval(c, 24 + k * 13, d - 16, 6, 4, '#f4c075'); }
  }); c.restore();
  // もんと 人気度の ほし
  L.push([y / 48 - 1.05, () => {
    for (const d of [-44, 44]) { box(c, x + d - 5, y - 122, 10, 104, 3, '#8a4b2d'); lantern(c, x + d, y - 74 + Math.sin(t / 500 + d) * 1.5, 10, '#ff6b57'); }
    box(c, x - 62, y - 134, 124, 32, 8, '#8e4e2d'); box(c, x - 58, y - 131, 116, 26, 6, '#fff0c5'); emoji(c, '🚢', x - 38, y - 118, 21); emoji(c, '⭐', x + 2, y - 118, 19);
    c.fillStyle = '#87512d'; c.font = '900 20px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(fameLv(s.fest?.fame), x + 32, y - 117); c.textBaseline = 'alphabetic';
  }]);
  const far = shipAt(s, now);
  if (far !== null && far < 1) L.push([y / 48 - 0.95, () => { c.globalAlpha = Math.min(1, (1 - far) * 4); ferry(c, x + 160 + far * far * 300, y + 4, t, far); if (far < 0.01) { box(c, x + 150, y - 4, 32, 14, 2, '#8a4b2d'); box(c, x + 150, y - 7, 32, 13, 2, '#f0b569'); } c.globalAlpha = 1; }]);
}
export function drawGuests(c, s, t, L, emoji, now, met, hops) {
  for (const q of guests(s, now)) {
    const p = guestPos(s, q, now); if (!p) continue;
    L.push([p.y, () => {
      const x = p.x * 48, y = p.y * 48, j = Math.max(0, 1 - (t - (hops[q.id] ?? -1e9)) / 520), hop = Math.sin(j * Math.PI) * 24 + Math.abs(Math.sin(t / (p.walk ? 110 : 260) + q.n)) * (p.walk ? 5 : 3);
      oval(c, x, y + 2, 16, 5, 'rgba(60,40,20,.22)');
      c.save(); c.translate(x, y - 19 - hop); c.scale(-p.face, 1); emoji(c, GUESTS[q.k][0], 0, 0, 41); c.restore();
      const hi = !met.includes(q.id), e = hi ? '👋' : p.shop ? ITEMS[FEST_FOOD[q.k % 3]].e : '';
      if (e) { const by = y - 62 + Math.sin(t / 400 + q.n) * 2; c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect(x + 2, by - 15, 32, 29, 12); c.fill(); poly(c, 'rgba(255,255,255,.95)', x + 8, by + 11, x + 17, by + 12, x + 5, by + 20); emoji(c, e, x + 18, by - 1, 19); }
    }]);
  }
}
export function drawFest(c, s, t, L, emoji, now) {
  wharf(c, s, t, L, emoji, now);
  const f = s.fest; if (!f) return;
  const open = festOpen(f, now), lv = festLv(f, now), [x, y] = at(FEST_DOOR);
  L.push([y / 48 - 0.45, () => yagura(c, x, y - 14, t, f, open, lv, emoji)]);
  if (!open) return;
  const [a, b] = at(FOOD_DOOR), [p, q] = at(GOODS_DOOR);
  L.push([b / 48 - 0.45, () => stall(c, a, b - 14, t, '#ff7fa0', '#e8503f', ['🍭', '🍧', '🍡'], emoji)]);
  L.push([q / 48 - 0.45, () => stall(c, p, q - 14, t, '#4aa3df', '#33507e', ['🏮', '🐠', '🦊'], emoji)]);
  for (const [X, Y] of POLES) if (X !== 48) L.push([Y, () => { box(c, X * 48 - 4, Y * 48 - 84, 8, 88, 3, '#8a4b2d'); oval(c, X * 48, Y * 48 - 86, 6, 6, '#ffcf48'); }]);
  L.push([190, () => {
    c.strokeStyle = '#6d4632'; c.lineWidth = 2.5;
    POLES.forEach(([X, Y], k) => { const [U, V] = POLES[(k + 1) % POLES.length]; c.beginPath(); c.moveTo(X * 48, Y * 48 - 84); c.quadraticCurveTo((X + U) * 24, (Y + V) * 24 - 46, U * 48, V * 48 - 84); c.stroke(); });
    for (const [X, Y, col] of lanterns(lv, t)) lantern(c, X, Y, 10, col);
    if (lv >= 3) for (let k = 0; k < 34; k++) { const u = (t / 5200 + k * 0.137) % 1, X = 48 * (40 + ((k * 7.3) % 16)) + Math.sin(t / 500 + k) * 16; c.save(); c.translate(X, 48 * (34 + u * 13)); c.rotate(t / 300 + k); c.globalAlpha = Math.sin(u * Math.PI); box(c, -4, -2.5, 8, 5, 1, LAN[k % 4]); c.restore(); }
  }]);
}
export function festLights(c, s, t, glow, n, now) {
  if (s.sites?.wharf && finished('wharf', s.sites.wharf)) { const [x, y] = at(s.sites.wharf.door); for (const d of [-44, 44]) glow(x + d, y - 74, 80, 0.6 * n); if (shipAt(s, now) < 0.01 && shipAt(s, now) !== null) glow(x + 285, y - 50, 150, 0.6 * n); }
  if (!festOpen(s.fest, now)) return;
  for (const [x, y, col] of lanterns(festLv(s.fest, now), t)) { glow(x, y, 40, 0.24 * n); c.globalAlpha = 0.75 * n; oval(c, x, y, 8, 8.5, col); c.globalAlpha = 1; }
  for (const i of [FEST_DOOR, FOOD_DOOR, GOODS_DOOR]) { const [x, y] = at(i); glow(x, y - 60, 125, 0.5 * n); }
  for (const q of guests(s, now)) { const p = guestPos(s, q, now); if (p) glow(p.x * 48, p.y * 48 - 18, 62, 0.5 * n); }
}

// ---- 花火（がめんの そらに あがる。どの しまに いても みえる） ----
const COLS = ['#ff6b6b', '#ffd34e', '#7be0ff', '#a6ff8a', '#ff9be8', '#c8a2ff', '#ffb062'];
export function sky(sound) {
  const shots = []; // { t, x, y, k, size, col, seed, up, pop }
  let until = 0;
  const one = (t, k, seed, j, size) => shots.push({ t, k, seed: seed + j * 77, size, x: 0.16 + 0.68 * hash(seed, j, 1, 61), y: 0.2 + 0.17 * hash(seed, j, 2, 61), col: Math.floor(hash(seed, j, 3, 61) * COLS.length) });
  return {
    busy: (t) => t < until,
    fire({ k, seed }) {
      const t = performance.now();
      if (k === 'star') { for (let j = 0; j < 12; j++) one(t + j * 330, j % 4 === 3 ? 'heart' : j > 9 ? 'big' : 's', seed, j, j > 9 ? 1.35 : 0.8 + 0.4 * hash(seed, j, 4, 61)); }
      else one(t, k, seed, 0, { s: 0.7, heart: 1, big: 1.55 }[k] || 1);
      until = Math.max(until, t + (k === 'star' ? 6800 : 3000));
      if (shots.length > 60) shots.splice(0, shots.length - 60);
    },
    draw(c, t, cx, cy, vw, vh) {
      for (let i = shots.length - 1; i >= 0; i--) {
        const q = shots[i], u = (t - q.t) / 1000; if (u < 0) continue; if (u > 3) { shots.splice(i, 1); continue; }
        const X = cx + (q.x - 0.5) * vw, Y = cy + (q.y - 0.5) * vh, R = Math.min(vw, vh) * 0.17 * q.size, col = COLS[q.col], RISE = 0.85;
        if (!q.up) { q.up = 1; sound.tone(420, 0.7, 'sine', 0.05, 0, 1500); }
        c.save(); c.globalCompositeOperation = 'lighter';
        if (u < RISE) { const e = 1 - (1 - u / RISE) ** 2, y = cy + vh * 0.42 + (Y - cy - vh * 0.42) * e; for (let j = 0; j < 9; j++) { c.globalAlpha = 0.8 - j * 0.085; oval(c, X + Math.sin(u * 20 + j) * 1.6, y + j * 9, 4 - j * 0.3, 6 - j * 0.4, j ? '#ffd9a0' : '#fff'); } c.restore(); continue; }
        if (!q.pop) { q.pop = 1; sound.noise(0.5 * q.size, 0.28, 700); sound.noise(0.9, 0.06, 5200, 0.25, 'highpass'); }
        const v = u - RISE, ease = 1 - Math.exp(-3.4 * v), fade = Math.max(0, 1 - v / 1.95), fall = v * v * R * 0.13;
        if (v < 0.25) { c.globalAlpha = (0.25 - v) * 2.4; oval(c, X, Y, R * 0.9, R * 0.9, col); }
        const rings = q.k === 'big' ? [1, 0.68, 0.36] : q.k === 'heart' ? [1, 0.62] : [1, 0.5];
        rings.forEach((r, m) => {
          const N = q.k === 'heart' ? 34 : q.k === 'big' ? 38 - m * 9 : 24 - m * 8, C = m === 1 ? COLS[(q.col + 2) % 7] : m === 2 ? '#fffbe0' : col;
          for (let j = 0; j < N; j++) {
            const a = (j / N) * TAU + m * 0.2; let dx = Math.cos(a), dy = Math.sin(a);
            if (q.k === 'heart') { dx = Math.sin(a) ** 3; dy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.5; }
            for (let b = 0; b < 4; b++) { const e = Math.max(0, ease - b * 0.05), tw = v > 1 && (j + Math.floor(t / 70)) % 3 === 0 ? 0.25 : 1; c.globalAlpha = fade * (1 - b * 0.24) * tw; oval(c, X + dx * R * r * e, Y + dy * R * r * e + fall * (1 - b * 0.12), 4.2 * (1 - b * 0.18) * fade + 0.8, 4.2 * (1 - b * 0.18) * fade + 0.8, b ? C : v < 0.5 ? '#fff' : C); }
          }
        });
        c.restore();
      }
    },
  };
}
