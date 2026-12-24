// クリスマスツリー・かざり・ペット・おくりものの かぐ の え
import { petGear } from './town-wear.js?v=6';
import { box, dot, line as ln, lively, oval, poly, TAU } from './draw.js?v=11';
import { TINTS } from './garden.js?v=33';
import { COATS } from './mates.js?v=30';
import { VILL } from './rules.js?v=55';
import { cold } from './season-art.js?v=31';
const dark = (c, k = 0.75) => { const n = parseInt(c.slice(1), 16), f = (v) => Math.round(v * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
export function starShape(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

// ---- ツリー。(0,0) = ねもと。たかさ 200、したの はば ±78 ----
const TOP = -188, BOT = -30, HALF = 78;
export const treeAt = (x, y) => { const v = y; return [x * (8 + (HALF - 14) * v), TOP + 14 + v * (BOT - TOP - 24)]; };
export const treePos = (X, Y) => { const v = (Y - TOP - 14) / (BOT - TOP - 24); return { x: X / (8 + (HALF - 14) * v), y: v }; };
export function ornament(c, k, x, y, col, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
  if (k === 'ball') { box(c, -2, -10, 4, 4, 1, '#d9a82e'); dot(c, 0, 0, 7.5, col); oval(c, -2.4, -2.6, 2.6, 1.9, 'rgba(255,255,255,.65)', -0.6); }
  else if (k === 'star') { starShape(c, 0, 0, 10, dark(col)); starShape(c, 0, -0.5, 8.4, col); }
  else if (k === 'bell') { c.fillStyle = col; c.beginPath(); c.moveTo(-8, 5); c.quadraticCurveTo(-5, 2, -5, -3); c.quadraticCurveTo(-5, -9, 0, -9); c.quadraticCurveTo(5, -9, 5, -3); c.quadraticCurveTo(5, 2, 8, 5); c.closePath(); c.fill(); box(c, -9, 4, 18, 3, 1.5, dark(col)); dot(c, 0, 8, 2.6, '#d9a82e'); }
  else if (k === 'candy') { for (const [w, q] of [[6, '#fff'], [6, col]]) { c.strokeStyle = q; c.lineWidth = w; if (q === col) c.setLineDash([3.5, 6]); c.beginPath(); c.moveTo(3, 10); c.lineTo(3, -4); c.arc(-2, -4, 5, 0, Math.PI, true); c.stroke(); } }
  else if (k === 'heart') { c.fillStyle = col; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -6, -11, 0, -4); c.bezierCurveTo(6, -11, 14, -2, 0, 8); c.fill(); oval(c, -4, -3, 2, 1.4, 'rgba(255,255,255,.6)', -0.6); }
  else if (k === 'sock') { c.fillStyle = col; c.beginPath(); c.moveTo(-5, -8); c.lineTo(3, -8); c.lineTo(3, 1); c.quadraticCurveTo(10, 2, 9, 6); c.quadraticCurveTo(8, 9, 2, 9); c.lineTo(-2, 9); c.quadraticCurveTo(-6, 8, -5, 3); c.closePath(); c.fill(); box(c, -7, -11, 12, 5, 2.5, '#fff'); }
  else if (k === 'flake') { for (const [w, q] of [[4.6, col], [2, '#fff']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3, X = Math.cos(a), Y = Math.sin(a); c.moveTo(0, 0); c.lineTo(X * 9, Y * 9); c.moveTo(X * 5.5 - Y * 3, Y * 5.5 + X * 3); c.lineTo(X * 7, Y * 7); } c.stroke(); } }
  else { c.fillStyle = col; for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(s2 * 11, -9, s2 * 10, 0); c.quadraticCurveTo(s2 * 11, 6, 0, 1); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(s2 * 7, 11); c.lineTo(s2 * 2, 10); c.closePath(); c.fill(); } dot(c, 0, 0, 3, dark(col)); }
  c.restore();
}
const BULB = [['#ff5a5a', '#ffd84d', '#6fe07a', '#6bb7ff', '#ff8fe0'], ['#ffe9a8', '#ffcf66'], ['#dff4ff', '#a8dcff']];
function present(c, x, y, w, col, rib, open) { box(c, x - w / 2, y - w * 0.8, w, w * 0.8, 3, col); box(c, x - w * 0.09, y - w * 0.8, w * 0.18, w * 0.8, 0, rib); if (!open) { box(c, x - w * 0.56, y - w * 0.92, w * 1.12, w * 0.24, 3, dark(col, 0.88)); box(c, x - w * 0.09, y - w * 0.92, w * 0.18, w * 0.24, 0, rib); ornament(c, 'bow', x, y - w * 0.98, rib, w / 34); } else oval(c, x, y - w * 0.8, w * 0.44, w * 0.1, dark(col, 0.55)); }
let T0 = 0; // ツリーの いまの じかん（うごく ところが つかう）
export function drawTree(main, Q, t, gifts = [], hide = 0) { // gifts = [まって いる, もらえる, もらった] の かず 0〜2 の ならび
  T0 = t; lively(main, 'xmas', -84, TOP - 34, 168, 66 - TOP, (c, mv) => paintXmas(c, Q, gifts, hide, mv), [cold.on, Q.li, Q.top, hide, gifts.join('.'), Q.o.map((e) => [e.id, e.k, e.c, e.x, e.y].join('.')).join()].join('/'));
}
function paintXmas(c, Q, gifts, hide, mv) {
  c.save(); c.lineJoin = 'round';
  oval(c, 0, 2, 74, 17, 'rgba(40,50,40,.25)'); box(c, -11, -34, 22, 36, 4, '#7b4f30'); box(c, -24, -8, 48, 14, 6, '#c9473c'); box(c, -24, -8, 48, 5, 3, '#e8685c');
  const sway = 0;
  for (const [y, h, w, col] of [[BOT, 74, HALF, '#1f7049'], [BOT - 44, 66, 62, '#27835a'], [BOT - 84, 58, 45, '#30966a']]) {
    const n = 6, edge = (d, x0) => { c.beginPath(); c.moveTo(sway, y - h + d); c.quadraticCurveTo(w * 0.45, y - h * 0.42 + d, w - x0, y + d); for (let k = n - 1; k >= 0; k--) c.quadraticCurveTo(-w + x0 + (k + 0.5) * (2 * w - 2 * x0) / n, y + 13 + d, -w + x0 + k * (2 * w - 2 * x0) / n, y + d); c.quadraticCurveTo(-w * 0.45, y - h * 0.42 + d, sway, y - h + d); c.fill(); };
    c.fillStyle = dark('#1f7049', 0.7); edge(4, 0); c.fillStyle = col; edge(0, 0);
    c.fillStyle = 'rgba(255,255,255,.07)'; c.beginPath(); c.moveTo(sway, y - h); c.quadraticCurveTo(-w * 0.45, y - h * 0.42, -w, y); c.lineTo(-w * 0.35, y + 4); c.fill();
    if (cold.on) { c.fillStyle = '#f7fbff'; c.beginPath(); c.moveTo(sway, y - h - 3); c.quadraticCurveTo(w * 0.3, y - h * 0.5, w * 0.42, y - h * 0.44); c.quadraticCurveTo(w * 0.25, y - h * 0.34, w * 0.14, y - h * 0.52); c.quadraticCurveTo(0, y - h * 0.3, -w * 0.12, y - h * 0.5); c.quadraticCurveTo(-w * 0.26, y - h * 0.32, -w * 0.42, y - h * 0.44); c.quadraticCurveTo(-w * 0.3, y - h * 0.5, sway, y - h - 3); c.fill(); }
  }
  if (Q.li < 3) {
    const cols = BULB[Q.li], lit = [], hid = Q.o.filter((e) => e.id !== hide).map((e) => treeAt(e.x, e.y));
    for (let r = 0; r < 5; r++) {
      const y0 = -160 + r * 30, w = 8 + r * 15.5, n = 3 + r * 2; c.strokeStyle = 'rgba(20,60,40,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-w, y0); c.quadraticCurveTo(0, y0 + 17, w, y0 + 3); c.stroke();
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, X = -w + 2 * w * u, Y = y0 + 3 * u + 34 * u * (1 - u) * 0.95, col = cols[(k + r) % cols.length]; dot(c, X, Y, 2.9, dark(col, 0.6)); if (!hid.some(([a, b]) => Math.hypot(a - X, b - Y) < 11)) lit.push([X, Y, col, k * 2.1 + r * 1.3]); } // かざりの うしろの でんきゅうは ひからせない
    }
    mv((c) => { // いろごとに まとめて ぬる
      const on = lit.filter((e) => Math.sin(T0 / 420 + e[3]) > -0.35);
      for (const [a, r] of [[0.32, 7.5], [1, 2.9]]) { c.globalAlpha = a; for (const col of new Set(cols)) { c.fillStyle = col; c.beginPath(); for (const [X, Y, k] of on) if (k === col) { c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } c.fill(); } }
    });
  }
  for (const e of Q.o) { if (e.id === hide) continue; const [X, Y] = treeAt(e.x, e.y); ornament(c, e.k, X, Y, TINTS[e.c], 0.95); }
  mv((c) => { c.globalAlpha = 0.3; dot(c, 0, TOP - 2, 25 * (1 + Math.sin(T0 / 500) * 0.06), '#fff3a8'); c.globalAlpha = 1; });
  mv((c) => Star(c)); function Star(c) { starShape(c, sway, TOP - 2, 19, dark(TINTS[Q.top], 0.8)); starShape(c, sway, TOP - 3, 16, TINTS[Q.top]); oval(c, sway - 4, TOP - 7, 3, 2, 'rgba(255,255,255,.7)', -0.5); }
  for (const [k, X, w, a, b] of [[0, -44, 30, '#4d86e0', '#ffd23f'], [1, 42, 34, '#e8564a', '#fffaf0']]) {
    const g = gifts[k] ?? 0; if (g !== 1) { present(c, X, 10, w, a, b, g === 2); continue; }
    mv((c) => { const hop = Math.abs(Math.sin(T0 / 260 + k)) * 6; present(c, X, 10 - hop, w, a, b, false); starShape(c, X + 13, -28 - hop - Math.sin(T0 / 200) * 3, 5, '#fff3a8'); });
  }
  present(c, -4, 14, 22, '#6cc065', '#ff8fb8'); c.restore();
}

// ---- ペット。(x, y) = あしもと。おおきさは たかさ 34 くらい ----
export function drawPet(c, q, x, y, o = {}) {
  const { t = 0, face = 1, wk = 0, sit = 0, dig = 0, wag = 0, k = 1 } = o, C = COATS[q.c] || COATS[0], D = dark(C, 0.78), up = q.k === 'chick' || q.k === 'penguin', run = Math.sin(wk * 7), bob = wk ? Math.abs(run) * 2.5 : 0, light = '#fffaf0', eye = '#33291f';
  c.save(); c.translate(x, y); c.scale(face * k, k); oval(c, 0, 1, 14, 4.5, 'rgba(40,30,20,.22)'); c.translate(0, -bob); if (dig) c.rotate(0.25 + Math.sin(t / 45) * 0.1);
  const mark = (cx, cy, w, h) => { // もようは からだの かたちで きりぬく
    if (!q.p) return; c.save(); c.beginPath(); c.ellipse(cx, cy, w, h, 0, 0, TAU); c.clip(); const col = q.c === 0 ? '#d98a4a' : q.p === 3 ? light : D;
    if (q.p === 1) { dot(c, cx - w * 0.35, cy - h * 0.4, w * 0.42, col); dot(c, cx + w * 0.5, cy + h * 0.15, w * 0.3, col); } else if (q.p === 2) for (let j = -1; j < 3; j++) { c.fillStyle = col; c.fillRect(cx - w * 0.75 + j * w * 0.5, cy - h * 1.1, w * 0.18, h * 1.25); } else if (up) oval(c, cx, cy + h * 0.9, w, h * 0.5, col);
    c.restore();
  };
  const scarf = (cx, cy, w) => { if (q.s < 0) return; const S = TINTS[q.s] || TINTS[0]; box(c, cx - w, cy - 2, w * 2, 5, 2.5, S); poly(c, S, cx - w + 1, cy + 1, cx - w - 5, cy + 9 + Math.sin(t / 160 + wk) * 1.5, cx - w + 5, cy + 9); };
  if (up) {
    const P = q.k === 'penguin', w = P ? 11 : 11.5, h = P ? 15 : 12; for (const s of [-1, 1]) oval(c, s * 5 + run * s * 2, 0, 4.4, 2.2, '#ff9d3a');
    const flap = wk || wag ? Math.sin(t / 70) * 0.5 : 0; for (const s of [-1, 1]) oval(c, s * (w - 0.5), -h * 0.95, 3.6, P ? 8 : 5.5, D, s * (-0.45 - flap)); oval(c, 0, -h, w, h, C); mark(0, -h, w, h); if (P) { oval(c, 1.5, -h * 0.82, w * 0.72, h * 0.72, light); }
    const Y = P ? -h * 1.42 : -h * 1.35; if (P) oval(c, 2, Y + 1, 7.4, 6.2, light); else { c.strokeStyle = D; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -h * 2); c.quadraticCurveTo(2, -h * 2.4, 5, -h * 2.25); c.stroke(); }
    dot(c, -1.6, Y, 1.8, eye); dot(c, 6, Y, 1.8, eye); dot(c, -1.1, Y - 0.7, 0.7, '#fff'); dot(c, 6.5, Y - 0.7, 0.7, '#fff'); poly(c, '#ff9d3a', 0.4, Y + 2, 5, Y + 2, 2.8, Y + 6); for (const s of [-1, 1]) oval(c, 2.2 + s * 6.4, Y + 3.4, 2, 1.3, 'rgba(255,130,130,.5)'); scarf(0.5, P ? -h * 0.98 : -h * 0.8, w * 0.86); if (q.h) petGear(c, q.h, { hx: 1.5, hy: Y, hr: P ? 9 : 8, nx: 0.5, ny: P ? -h * 0.98 : -h * 0.8, bx: -2, by: -h * 0.9, ex: 2.2, ey: Y }, t); c.restore(); return;
  }
  const H = q.k === 'hamster', B = q.k === 'rabbit', K = q.k === 'cat', bw = H ? 12 : 13, by = H ? -10 : -11.5, bh = H ? 9.5 : 8.6, w2 = wag || !wk ? Math.sin(t / (wag ? 70 : 260)) * (wag ? 0.6 : 0.25) : run * 0.2;
  if (K) { c.strokeStyle = D; c.lineWidth = 4.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-11, by); c.quadraticCurveTo(-20, by - 2, -18 + w2 * 6, by - 15); c.stroke(); c.strokeStyle = C; c.lineWidth = 3; c.stroke(); } else if (B || H) dot(c, -bw - 1, by + 1, B ? 4.6 : 2.4, B ? light : D); else { c.save(); c.translate(-11, by - 3); c.rotate(-0.7 + w2); oval(c, -6, 0, 7.5, 3.4, D); c.restore(); }
  const foot = q.p === 3 ? light : D; for (const [X, s] of [[-7.5, 1], [-3, -1], [5, -1], [9, 1]]) { const lift = sit ? 0 : run * s * 2.6; box(c, X - 2.6 + lift, -7, 5.2, 7.4, 2.5, foot); if (dig && X > 0) oval(c, X + 6, -2 + Math.sin(t / 40 + s) * 4, 3.4, 2.4, foot); }
  oval(c, 0, by, bw, bh, C); mark(0, by, bw, bh); oval(c, 1, by + bh * 0.62, bw * 0.62, bh * 0.36, 'rgba(255,255,255,.4)');
  const hx = 9, hy = (H ? -17 : -20) + (sit ? Math.sin(t / 600) * 0.7 : 0), hr = H ? 9.6 : 9.2;
  if (B) for (const s of [-1, 1]) { c.save(); c.translate(hx + s * 3.6, hy - 6); c.rotate(s * 0.16 + w2 * 0.2); oval(c, 0, -8, 3.4, 10, s < 0 ? D : C); oval(c, 0, -8, 1.7, 7, '#ffb7c5'); c.restore(); }
  else if (K) for (const s of [-1, 1]) { poly(c, s < 0 ? D : C, hx + s * 8, hy - 1, hx + s * 7.4, hy - 13, hx + s * 0.6, hy - 7); poly(c, '#ffb7c5', hx + s * 6.4, hy - 4, hx + s * 6.4, hy - 10, hx + s * 2.8, hy - 6.5); }
  else if (H) for (const s of [-1, 1]) { dot(c, hx + s * 6.8, hy - 7.4, 3.9, s < 0 ? D : C); dot(c, hx + s * 6.8, hy - 7.2, 2.1, '#ffb7c5'); }
  dot(c, hx, hy, hr, C); if (q.p === 1) { c.save(); c.beginPath(); c.arc(hx, hy, hr, 0, TAU); c.clip(); dot(c, hx - 5, hy - 3, 5, q.c === 0 ? '#d98a4a' : D); c.restore(); }
  if (!K && !B && !H) for (const s of [-1, 1]) oval(c, hx + s * 8.4, hy - 1.5, 3.4, 6.6, D, s * -0.28);
  oval(c, hx + 2.5, hy + 3.6, H ? 6.4 : 5.4, 3.9, light); for (const s of [-1, 1]) { dot(c, hx + 1.6 + s * 4, hy - 1.2, 1.8, eye); dot(c, hx + 2.1 + s * 4, hy - 1.9, 0.7, '#fff'); oval(c, hx + 1.8 + s * 6.8, hy + 2.4, 1.9, 1.2, 'rgba(255,120,120,.45)'); }
  oval(c, hx + 2.8, hy + 1.9, 1.9, 1.4, K || B || H ? '#f08a96' : '#3a2c26'); if (wag) oval(c, hx + 3, hy + 6, 1.9, 2.6, '#f58a96'); scarf(hx - 1, hy + hr - 1.5, 7.6); if (q.h) petGear(c, q.h, { hx, hy, hr, nx: hx - 1, ny: hy + hr - 1, bx: -2, by: by - 1, ex: hx + 1.6, ey: hy - 1.2 }, t); c.restore();
}

// ---- おくりものの かぐ（u = 1ますの おおきさ、(0,0) = ひだりした） ----
const photo = (v) => (g, u) => { box(g, 0.06 * u, -0.92 * u, 0.88 * u, 0.86 * u, 0.06 * u, '#b9803f'); box(g, 0.13 * u, -0.85 * u, 0.74 * u, 0.72 * u, 0.03 * u, ['#ffe3b8', '#ffd3dc', '#cfeedd', '#c9d3f7', '#fff0a8', '#d9efc4', '#c4e8f7'][v]); oval(g, 0.5 * u, -0.15 * u, 0.33 * u, 0.1 * u, 'rgba(90,140,80,.45)'); globalThis.drawEmoji?.(g, VILL[v].e, 0.5 * u, -0.44 * u, 0.5 * u); g.save(); g.translate(0.8 * u, -0.8 * u); g.scale(u / 100, u / 100); ornament(g, 'heart', 0, 0, '#ff6f8f', 1.3); g.restore(); };
// ---- おしょうがつ（(0,0) = あしもと） ----
export function drawKado(c, x, y, s = 1) { // かどまつ。たかさ 74
  c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 1, 25, 7, 'rgba(40,40,30,.22)');
  for (const [X, h, w] of [[-9, 56, 11], [10, 50, 11], [0, 72, 13]]) { box(c, X - w / 2, -h + 5, w, h - 8, 2, '#5aa84f'); box(c, X - w / 2 + 2, -h + 7, 3, h - 12, 1.5, '#8fd07a'); for (const j of [0.4, 0.68]) box(c, X - w / 2 - 0.5, -h * j - 6, w + 1, 2.4, 1, '#3d8240'); oval(c, X, -h + 5, w / 2, 5.4, '#f3f7d0', -0.35); oval(c, X, -h + 5, w / 4, 2.8, '#cfe0a0', -0.35); }
  for (let k = 0; k < 9; k++) { const a = -Math.PI * (0.06 + 0.11 * k); c.strokeStyle = k % 2 ? '#2c7a4b' : '#23653e'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(Math.cos(a) * 9, -20 + Math.sin(a) * 4); c.lineTo(Math.cos(a) * 24, -20 + Math.sin(a) * 17); c.stroke(); }
  box(c, -17, -24, 34, 25, 5, '#d9b26a'); for (let k = 0; k < 6; k++) box(c, -14 + k * 5.4, -23, 1.6, 23, 0.8, '#bd9148'); box(c, -18, -17, 36, 4, 2, '#fff7e0'); box(c, -18, -8, 36, 4, 2, '#fff7e0');
  for (const [X, Y] of [[-13, -27], [13, -28], [-4, -31]]) { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; dot(c, X + Math.cos(a) * 3.4, Y + Math.sin(a) * 3.4, 2.7, '#ee4f63'); } dot(c, X, Y, 2, '#ffe07a'); }
  c.restore();
}
export function drawMochi(c, x, y, s = 1) { // かがみもち。たかさ 58
  c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 1, 28, 6, 'rgba(40,40,30,.2)'); poly(c, '#c98f52', -17, -14, 17, -14, 20, 0, -20, 0); dot(c, 0, -7, 4, '#8a5a32'); box(c, -27, -19, 54, 7, 2, '#e2ad6c');
  poly(c, '#fff', -20, -19, 20, -19, 13, -7, 0, -13, -13, -7); c.strokeStyle = '#e5484d'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-17, -18); c.lineTo(-12, -9.5); c.moveTo(17, -18); c.lineTo(12, -9.5); c.stroke();
  oval(c, 0, -27, 23, 9.5, '#e9e2d4'); oval(c, 0, -28.5, 23, 9, '#fffdf6'); oval(c, 0, -39, 16.5, 7.6, '#e9e2d4'); oval(c, 0, -40.5, 16.5, 7.2, '#fffdf6');
  dot(c, 0, -51, 7.6, '#f5912e'); oval(c, -2.6, -54, 2.4, 1.7, 'rgba(255,255,255,.6)', -0.6); oval(c, 6, -58.5, 5.4, 2.5, '#4c9a4c', -0.35); box(c, -0.8, -60.5, 1.8, 4, 0.8, '#7b4f30'); c.restore();
}
export function drawNew(c, t, ask = [0, 0]) { // ひろばの おしょうがつ かざり。ask = [おとしだま, おみくじ] が まだ なら 1
  oval(c, 0, 4, 84, 17, 'rgba(40,40,30,.2)'); box(c, -50, -30, 100, 34, 5, '#a83a35'); box(c, -54, -36, 108, 13, 5, '#d9504a'); box(c, -54, -36, 108, 4, 2, '#f07b70');
  for (const X of [-46, 46]) { box(c, X - 3, -130, 6, 98, 2, '#b8483f'); } box(c, -62, -140, 124, 11, 5, '#d9504a'); box(c, -56, -122, 112, 6, 2, '#b8483f');
  c.strokeStyle = '#e4c885'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-42, -114); c.quadraticCurveTo(0, -96, 42, -114); c.stroke(); for (const X of [-24, 0, 24]) { const Y = -105 + (X ? -3 : 0), w = Math.sin(t / 700 + X) * 2; poly(c, '#fff', X - 4, Y, X + 4, Y, X + 1 + w, Y + 8, X + 6 + w, Y + 8, X + w, Y + 19, X - 5 + w, Y + 10, X - 1, Y + 9); }
  drawMochi(c, -20, -34, 0.95);
  const hop = ask[1] ? Math.sin(t / 130) * Math.max(0, Math.sin(t / 900)) * 0.09 : 0; c.save(); c.translate(26, -34); c.rotate(hop); box(c, -13, -38, 26, 38, 4, '#8a5a32'); box(c, -13, -38, 26, 7, 3, '#b0774a'); box(c, -3, -46, 2.6, 11, 1, '#f3deb0'); box(c, 1.4, -49, 2.6, 13, 1, '#f3deb0'); box(c, -8, -27, 16, 21, 2, '#fff7e0'); starShape(c, 0, -16.5, 6, '#e5484d'); c.restore();
  drawKado(c, -72, 8, 1.12); drawKado(c, 72, 8, 1.12);
  if (ask[0]) { const h = Math.abs(Math.sin(t / 260)) * 6; box(c, -13, -4 - h, 26, 18, 2.5, '#fffaf0'); box(c, -13, -4 - h, 26, 5, 2, '#e5484d'); dot(c, 0, 6 - h, 3.4, '#e5484d'); }
}

export function drawMelon(c, x, y, hp, max, shake = 0) { // スイカ。hp 0 = われた
  const slice = (X, Y, a, s = 1) => { c.save(); c.translate(X, Y); c.rotate(a); c.scale(s, s); for (const [r, q] of [[17, '#2f8a43'], [15, '#e9f5cf'], [13, '#ef5350']]) { c.fillStyle = q; c.beginPath(); c.arc(0, -4, r, 0, Math.PI); c.closePath(); c.fill(); } for (const [u, v] of [[-7, 0], [0, 4], [7, 0], [-2, -1]]) oval(c, u, v, 1.2, 1.9, '#3a2a26'); c.restore(); };
  c.save(); c.translate(x + shake, y); c.scale(1.4, 1.4); box(c, -34, -8, 68, 26, 4, '#5aa7d6'); for (let k = 0; k < 4; k++) box(c, -34 + k * 18, -8, 8, 26, 0, '#eaf6fd');
  if (hp <= 0) { slice(-17, 0, -0.35); slice(16, 1, 0.3); slice(0, 8, 0.02, 0.9); c.restore(); return; }
  oval(c, 0, 6, 25, 7, 'rgba(30,50,60,.25)'); dot(c, 0, -13, 23, '#3fa254'); c.save(); c.beginPath(); c.arc(0, -13, 23, 0, TAU); c.clip(); c.strokeStyle = '#1f6536'; c.lineWidth = 4.5; for (const s of [-18, -9, 0, 9, 18]) { c.beginPath(); c.moveTo(s * 0.35, -38); for (let k = 0; k < 6; k++) c.lineTo(s * Math.sin(0.4 + (k + 0.5) * 0.42) * 1.15 + (k % 2 ? 2.4 : -2.4), -32 + k * 8); c.stroke(); } oval(c, -8, -24, 7, 4, 'rgba(255,255,255,.32)', -0.5);
  const n = Math.floor((1 - hp / max) * 5); c.strokeStyle = '#ffd9d2'; c.lineWidth = 2.6; c.lineJoin = 'round'; for (let k = 0; k < n; k++) { const a = -1.9 + k * 0.62; c.beginPath(); c.moveTo(0, -30); c.lineTo(Math.cos(a + 1.6) * 9 - 2, -22 + k); c.lineTo(Math.cos(a + 1.6) * 15 + 3, -12 + k * 2); c.stroke(); }
  c.restore(); c.strokeStyle = '#4f7a35'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -35); c.quadraticCurveTo(1, -42, 7, -42); c.stroke(); c.restore();
}

export const MATE_ART = {
  kado(g, u) { drawKado(g, 0.5 * u, -0.06 * u, u * 1.4 / 76); },
  mochi(g, u) { drawMochi(g, 0.5 * u, -0.1 * u, u * 0.9 / 58); },
  mtree(g, u, o) { g.save(); g.translate(0.5 * u, -0.04 * u); const s = u * 1.42 / 215; g.scale(s, s); const was = cold.on; cold.on = false; drawTree(g, { o: [['ball', -0.6, 0.8, 0], ['ball', 0.5, 0.55, 5], ['heart', -0.2, 0.45, 7], ['star', 0.4, 0.9, 2], ['ball', 0.1, 0.72, 2]].map(([k, x, y, c], id) => ({ id: id + 1, k, x, y, c })), top: 2, li: o.on === false ? 3 : 0 }, o.t || 0, [2, 2]); cold.on = was; g.restore(); },
  globe(g, u, o) { box(g, 0.16 * u, -0.26 * u, 0.68 * u, 0.24 * u, 0.06 * u, '#a5443c'); box(g, 0.22 * u, -0.32 * u, 0.56 * u, 0.1 * u, 0.04 * u, '#d9a82e'); dot(g, 0.5 * u, -0.64 * u, 0.36 * u, '#8fc6ea'); g.save(); g.beginPath(); g.arc(0.5 * u, -0.64 * u, 0.35 * u, 0, TAU); g.clip(); oval(g, 0.5 * u, -0.32 * u, 0.4 * u, 0.16 * u, '#fff'); dot(g, 0.44 * u, -0.5 * u, 0.1 * u, '#fff'); dot(g, 0.44 * u, -0.65 * u, 0.07 * u, '#fff'); poly(g, '#e8564a', 0.38 * u, -0.7 * u, 0.5 * u, -0.7 * u, 0.45 * u, -0.83 * u); poly(g, '#27835a', 0.58 * u, -0.42 * u, 0.78 * u, -0.42 * u, 0.68 * u, -0.72 * u); for (let k = 0; k < 9; k++) dot(g, (0.2 + ((k * 0.37) % 0.6)) * u, (-0.96 + (((o.t || 0) / 5000 + k * 0.13) % 0.62)) * u, 0.014 * u, '#fff'); g.restore(); oval(g, 0.37 * u, -0.8 * u, 0.1 * u, 0.06 * u, 'rgba(255,255,255,.6)', -0.7); },
  fr0(g, u) { box(g, 0.2 * u, -0.16 * u, 0.12 * u, 0.16 * u, 0.03 * u, '#7b4f30'); box(g, 0.68 * u, -0.16 * u, 0.12 * u, 0.16 * u, 0.03 * u, '#7b4f30'); oval(g, 0.5 * u, -0.34 * u, 0.38 * u, 0.26 * u, '#c98545'); oval(g, 0.42 * u, -0.38 * u, 0.12 * u, 0.09 * u, 'rgba(255,255,255,.25)'); oval(g, 0.5 * u, -0.54 * u, 0.42 * u, 0.15 * u, '#7b5232'); oval(g, 0.5 * u, -0.57 * u, 0.34 * u, 0.1 * u, '#95683f'); box(g, 0.47 * u, -0.8 * u, 0.06 * u, 0.2 * u, 0.02 * u, '#7b5232'); },
  fr1(g, u) { poly(g, '#d9764a', 0.24 * u, -0.34 * u, 0.76 * u, -0.34 * u, 0.68 * u, 0, 0.32 * u, 0); box(g, 0.2 * u, -0.4 * u, 0.6 * u, 0.11 * u, 0.03 * u, '#ec8f62'); box(g, 0.36 * u, -1.04 * u, 0.28 * u, 0.68 * u, 0.14 * u, '#4fa868'); box(g, 0.14 * u, -0.8 * u, 0.16 * u, 0.26 * u, 0.08 * u, '#4fa868'); box(g, 0.18 * u, -0.64 * u, 0.24 * u, 0.12 * u, 0.06 * u, '#4fa868'); box(g, 0.7 * u, -0.92 * u, 0.16 * u, 0.28 * u, 0.08 * u, '#4fa868'); box(g, 0.58 * u, -0.74 * u, 0.24 * u, 0.12 * u, 0.06 * u, '#4fa868'); for (let k = 0; k < 7; k++) dot(g, (0.44 + (k % 2) * 0.12) * u, (-0.96 + k * 0.08) * u, 0.012 * u, '#e9ffd9'); g.save(); g.translate(0.5 * u, -1.05 * u); g.scale(u / 80, u / 80); for (let k = 0; k < 5; k++) dot(g, Math.cos(k * 1.257) * 6, Math.sin(k * 1.257) * 6, 5, '#ff8fb8'); dot(g, 0, 0, 4, '#ffd23f'); g.restore(); },
  fr2(g, u, o) { oval(g, 0.5 * u, -0.2 * u, 0.44 * u, 0.2 * u, '#5a7f95'); oval(g, 0.5 * u, -0.34 * u, 0.44 * u, 0.17 * u, '#86aabd'); oval(g, 0.5 * u, -0.35 * u, 0.37 * u, 0.13 * u, '#4fb3d9'); oval(g, 0.32 * u, -0.34 * u, 0.13 * u, 0.05 * u, '#3f9a5c'); oval(g, 0.68 * u, -0.31 * u, 0.12 * u, 0.045 * u, '#3f9a5c'); const y = -0.46 * u + Math.sin((o.t || 0) / 700) * 0.01 * u; for (const [a, col] of [[-0.9, '#ffb3cf'], [0.9, '#ffb3cf'], [-0.45, '#ffc9dd'], [0.45, '#ffc9dd'], [0, '#ffe0ec']]) { g.save(); g.translate(0.5 * u, y + 0.08 * u); g.rotate(a); oval(g, 0, -0.13 * u, 0.065 * u, 0.15 * u, col); g.restore(); } },
  fr3(g, u, o) { box(g, 0.28 * u, -0.1 * u, 0.44 * u, 0.1 * u, 0.04 * u, '#6a5a8f'); box(g, 0.46 * u, -0.42 * u, 0.08 * u, 0.34 * u, 0.02 * u, '#8a78b5'); if (o.on !== false) { g.globalAlpha = 0.28; dot(g, 0.5 * u, -0.78 * u, 0.46 * u, '#fff0a0'); g.globalAlpha = 1; } g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(0.5 * u, -0.78 * u, 0.34 * u, 0.9, 5.6); g.arc(0.63 * u, -0.8 * u, 0.25 * u, 5.2, 1.3, true); g.fill(); starShape(g, 0.7 * u, -0.82 * u, 0.1 * u, '#fff'); },
  fr4(g, u, o) { poly(g, '#4d86e0', 0.26 * u, -0.32 * u, 0.74 * u, -0.32 * u, 0.67 * u, 0, 0.33 * u, 0); box(g, 0.22 * u, -0.38 * u, 0.56 * u, 0.1 * u, 0.03 * u, '#7aa8f0'); box(g, 0.47 * u, -0.84 * u, 0.06 * u, 0.48 * u, 0.02 * u, '#4c9a4e'); oval(g, 0.34 * u, -0.54 * u, 0.15 * u, 0.07 * u, '#5cb35e', 0.5); oval(g, 0.66 * u, -0.6 * u, 0.15 * u, 0.07 * u, '#5cb35e', -0.5); g.save(); g.translate(0.5 * u, -0.96 * u); g.rotate(Math.sin((o.t || 0) / 900) * 0.06); for (let k = 0; k < 14; k++) { g.save(); g.rotate(k * TAU / 14); oval(g, 0, -0.25 * u, 0.055 * u, 0.13 * u, k % 2 ? '#ffc928' : '#ffdc55'); g.restore(); } dot(g, 0, 0, 0.18 * u, '#7a4b2a'); dot(g, 0, 0, 0.12 * u, '#91603a'); g.restore(); },
  fr5(g, u) { for (const x of [0.12, 1.88]) { box(g, (x - 0.05) * u, -1.05 * u, 0.1 * u, 1.05 * u, 0.04 * u, '#8a5a34'); dot(g, x * u, -1.05 * u, 0.08 * u, '#a9713f'); } g.strokeStyle = '#e8d6ae'; g.lineWidth = 0.035 * u; for (const q of [-0.92, -0.84]) { g.beginPath(); g.moveTo(0.14 * u, q * u); g.lineTo(0.45 * u, -0.62 * u); g.moveTo(1.86 * u, q * u); g.lineTo(1.55 * u, -0.62 * u); g.stroke(); } const band = (d, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0.36 * u, -0.68 * u + d); g.quadraticCurveTo(u, -0.24 * u + d, 1.64 * u, -0.68 * u + d); g.lineTo(1.6 * u, -0.5 * u + d); g.quadraticCurveTo(u, -0.02 * u + d, 0.4 * u, -0.5 * u + d); g.closePath(); g.fill(); }; band(0.05 * u, '#3b8a5c'); band(0, '#6cc48a'); g.strokeStyle = '#fff6d8'; g.lineWidth = 0.05 * u; g.beginPath(); g.moveTo(0.4 * u, -0.6 * u); g.quadraticCurveTo(u, -0.14 * u, 1.6 * u, -0.6 * u); g.stroke(); oval(g, 0.56 * u, -0.6 * u, 0.17 * u, 0.09 * u, '#fffaf0', 0.45); },
  fr6(g, u) { oval(g, 0.5 * u, -0.12 * u, 0.4 * u, 0.12 * u, '#c9789a'); for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.08 + k * 0.14); g.save(); g.translate(0.5 * u, -0.22 * u); g.rotate(a + Math.PI / 2); oval(g, 0, -0.36 * u, 0.11 * u, 0.38 * u, k % 2 ? '#ffb3cf' : '#ffc9dd'); g.restore(); } oval(g, 0.5 * u, -0.24 * u, 0.42 * u, 0.15 * u, '#fff0f5'); oval(g, 0.5 * u, -0.28 * u, 0.34 * u, 0.1 * u, '#ffe0ec'); dot(g, 0.86 * u, -0.2 * u, 0.05 * u, '#fff'); },
};
for (let v = 0; v < 7; v++) MATE_ART['ph' + v] = photo(v);
export const MATE_H = { kado: 1.5, mochi: 1.08, mtree: 1.5, globe: 1.04, fr0: 0.84, fr1: 1.22, fr2: 0.74, fr3: 1.2, fr4: 1.4, fr5: 1.18, fr6: 1 }; for (let v = 0; v < 7; v++) MATE_H['ph' + v] = 0.96;

// ---- 🎅 そらとぶ サンタ（ひだりむき）。(0,0) = せんとうの トナカイの おなか、そりは +168 ----
function deer(c, x, y, t, red) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t / 150) * 0.05); const g = Math.sin(t / 95), F = '#b9804e', D = '#8f5d36', L = '#e9cba4';
  for (const [a, s, col] of [[-9, g, D], [11, -g, D], [-12, -g, F], [8, g, F]]) { ln(c, col, 5, a, 5, a + s * 6, 14, a + s * 11 - 1, 21); ln(c, '#4f3524', 5, a + s * 11 - 1, 21, a + s * 11 - 2, 22.5); }
  oval(c, 18, -5, 5, 3.4, L, -0.7); oval(c, 0, 0, 18, 11, F); oval(c, 1, 5, 12, 5, L); for (const [a, b] of [[5, -6], [10, -3], [1, -4]]) dot(c, a, b, 1.5, L);
  poly(c, F, -16, 3, -6, -7, -14, -22, -22, -17); for (const [q, col] of [[4, D], [0, '#a87038']]) { ln(c, col, 2.8, -15 + q, -27, -11 + q, -36, -13 + q, -44); ln(c, col, 2.4, -11.5 + q, -35, -4 + q, -40); ln(c, col, 2.2, -12 + q, -39, -18 + q, -42); }
  oval(c, -10, -25, 5.5, 2.8, D, -0.35); oval(c, -18, -21, 9, 7.5, F); oval(c, -25, -18, 6, 4.8, L); dot(c, -30, -19.5, red ? 3.7 : 2.6, red ? '#ee3b35' : '#4f3524'); if (red) dot(c, -31, -20.8, 1.1, '#fff'); dot(c, -20, -23, 1.8, '#33241a'); dot(c, -20.5, -23.6, 0.6, '#fff');
  ln(c, '#d9362f', 4.4, -18.5, -8, -8, -11); dot(c, -14, -5.5, 3, '#ffce3a'); ln(c, '#d9362f', 3, -3, -10.5, -1, 0, -3, 10); c.restore();
}
export function drawGift(c, k, x, y, a = 0, s = 1) { // そらから ふる プレゼント
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); if (k === 1) { starShape(c, 0, 0, 12, '#e0a520'); starShape(c, 0, -0.6, 9.6, '#ffd94a'); }
  else { const [m, r] = [['#e8564a', '#ffe27a'], 0, ['#3fae6a', '#fff6e2'], ['#4d96ff', '#ffd1dc']][k]; box(c, -11, -7, 22, 18, 2.5, dark(m, 0.86)); box(c, -11, -7, 22, 15, 2.5, m); box(c, -13, -11, 26, 7, 2.5, m); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-12, -10, 24, 2.4); c.fillStyle = r; c.fillRect(-2.6, -11, 5.2, 22); for (const u of [-1, 1]) oval(c, u * 5, -14, 5.4, 3.4, r, u * -0.45); dot(c, 0, -13, 2.6, dark(r, 0.88)); }
  c.restore();
}
export function drawSanta(c, x, y, t, hi) { // hi = てを ふって いる
  const by = Math.sin(t / 260) * 3, X = x + 168, Y = y + 6 + by; oval(c, x + 84, y + 104, 112, 9, 'rgba(20,20,50,.13)');
  for (let k = 0; k < 11; k++) { const u = (k + t / 260 % 1) / 11; c.globalAlpha = (1 - u) * 0.95; starShape(c, X + 44 + u * 175, Y + 14 + Math.sin(t / 240 - k * 0.9) * 9 * (0.4 + u), 7.5 * (1 - u) + 1.5, k % 3 ? '#ffd94a' : '#fff6cf'); } c.globalAlpha = 1;
  const d1 = y + Math.sin(t / 170) * 4, d2 = y + Math.sin(t / 170 + 1.5) * 4; c.strokeStyle = '#a3322c'; c.lineWidth = 2.2; for (const q of [-7, 1]) { c.beginPath(); c.moveTo(x - 2, d1 + q); c.quadraticCurveTo(x + 30, (d1 + d2) / 2 + q + 6, x + 60, d2 + q); c.quadraticCurveTo(x + 98, Y + q + 12, X - 35, Y + q + 5); c.stroke(); }
  deer(c, x + 62, d2, t + 160, 0); deer(c, x, d1, t, 1);
  c.save(); c.translate(X, Y); c.rotate(Math.sin(t / 260) * 0.03);
  // ふくろと おくりもの
  oval(c, 23, -13, 17, 19, '#a9743f'); oval(c, 21, -15, 14, 16, '#c28e54'); drawGift(c, 2, 23, -36, -0.1, 0.72); drawGift(c, 3, 35, -27, 0.35, 0.62); ln(c, '#8d5c2e', 3, 9, -26, 23, -22, 37, -21);
  // サンタ
  const j = hi ? Math.abs(Math.sin(t / 130)) * 4 : 0; c.save(); c.translate(-7, -j); oval(c, 0, -10, 14.5, 17, '#dd3a34'); oval(c, -3, -7, 10, 13, '#ec4b42'); box(c, -14, -7, 28, 5, 2, '#3a2a26'); box(c, -7.5, -8, 7.5, 7, 1.5, '#ffce3a'); c.fillStyle = '#3a2a26'; c.fillRect(-5.5, -6, 3.5, 3);
  if (hi) { const a = Math.sin(t / 85) * 0.35; c.save(); c.translate(-11, -17); c.rotate(-0.75 + a); ln(c, '#c9312b', 8.5, 0, 0, -1, -17); box(c, -6.5, -23, 11, 5, 2.5, '#fffaf2'); dot(c, -1, -27, 5, '#3fae6a'); c.restore(); } { ln(c, '#c9312b', 8, 9, -17, 2, -7, -9, -6); }
  if (!hi) { ln(c, '#c9312b', 8, -9, -17, -15, -8, -21, -6); box(c, -24, -10, 5, 9, 2.4, '#fffaf2'); dot(c, -26, -5.5, 4.6, '#3fae6a'); }
  dot(c, -1, -33, 11.5, '#ffd9b8'); for (const [a, b, r] of [[-10, -28, 5.5], [8, -28, 5.5], [-6, -22, 6.5], [4, -22, 6.5], [-1, -18, 7]]) dot(c, a, b, r, '#fffdf8'); oval(c, -5, -29.4, 4.6, 2.5, '#fff', 0.25); oval(c, 3, -29.4, 4.6, 2.5, '#fff', -0.25); c.strokeStyle = 'rgba(150,140,150,.35)'; c.lineWidth = 0.9; c.beginPath(); c.arc(-1, -27.5, 3, 0.4, 2.7); c.stroke();
  dot(c, -1.4, -32, 2.6, '#f2a183'); for (const u of [-1, 1]) { dot(c, -1.4 + u * 4.6, -35, 1.6, '#33241a'); dot(c, -1 + u * 7.6, -32, 2.1, 'rgba(240,120,110,.45)'); }
  c.fillStyle = '#dd3a34'; c.beginPath(); c.moveTo(-12, -40); c.quadraticCurveTo(-8, -58, 6, -56); c.quadraticCurveTo(18, -54, 20, -40); c.quadraticCurveTo(13, -47, 10, -40); c.fill(); box(c, -14, -43, 26, 6.6, 3.3, '#fffaf2'); dot(c, 20, -38, 4.6, '#fffaf2'); c.restore();
  // そり
  for (const [q, col] of [[3, '#a8741a'], [0, '#ffce3a']]) { c.strokeStyle = col; c.lineWidth = 3.8; c.beginPath(); c.moveTo(42, 23 - q); c.lineTo(-30, 24 - q); c.quadraticCurveTo(-49, 23 - q, -46, 9 - q); c.quadraticCurveTo(-42, 3 - q, -38, 9 - q); c.stroke(); } for (const a of [-20, 24]) ln(c, '#a8741a', 3.4, a, 11, a, 23);
  c.beginPath(); c.moveTo(-38, -12); c.quadraticCurveTo(-46, -13, -45, -6); c.quadraticCurveTo(-42, 15, -24, 15); c.lineTo(28, 15); c.quadraticCurveTo(43, 14, 45, -21); c.quadraticCurveTo(45, -27, 38, -24); c.quadraticCurveTo(34, -6, 16, -5); c.lineTo(-20, -5); c.quadraticCurveTo(-32, -5, -33, -8); c.quadraticCurveTo(-34, -12, -38, -12); c.closePath(); c.fillStyle = '#c62f2c'; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(80,0,20,.2)'; c.fillRect(-50, 8, 100, 10); c.restore(); c.strokeStyle = '#ffce3a'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
  starShape(c, 3, 5, 6.5, '#ffe27a'); for (const a of [-20, 24]) dot(c, a, 5, 2.4, '#ffe27a'); c.restore();
}

// ---- 🦖🦕 きょうりゅうの かお（まえむき）。ほかの どうぶつと おなじ「かおだけ」に そろえる ----
export function drawDino(c, k, x, y, size) {
  const rex = k === '🦖', M = rex ? '#6cbf4b' : '#58b4d8', D = rex ? '#4c9a35' : '#3b8fb8', L = rex ? '#b9e58c' : '#bfe8f5', H = rex ? '#ff9f45' : '#ffd166'; c.save(); c.translate(x, y); c.scale(size / 32, size / 32);
  for (const [a, b, r] of rex ? [[-7.5, -11.5, 3], [0, -14.2, 3.8], [7.5, -11.5, 3]] : [[-7, -10.5, 3.4], [0, -13, 4.2], [7, -10.5, 3.4]]) { if (rex) poly(c, H, a - r, b + 2.6, a + a * 0.12, b - r, a + r, b + 2.6); else { dot(c, a, b, r, '#e8ab3a'); dot(c, a, b - 0.5, r - 0.9, H); } }
  if (rex) { oval(c, 0, -4, 12.6, 10, M); oval(c, 0, 5.5, 14.4, 8.6, M); oval(c, 0, 8, 12.4, 5.8, L); } else { oval(c, 0, -2.5, 11.6, 11, M); oval(c, 0, 5, 14, 9, M); oval(c, 0, 9.4, 9.5, 4.4, L); for (const [a, b, q] of [[-11, 6, 1.5], [11, 6, 1.5], [0, -9, 1.5], [-3.4, -10, 1]]) dot(c, a, b, q, D); }
  for (const u of [-1, 1]) { dot(c, u * 9.2, -8.6 + (rex ? 0 : 1), 1.5, D); dot(c, u * 5.8, -4.2, 3.7, '#fff'); dot(c, u * 5.4, -3.8, 2.3, '#2f2a2a'); dot(c, u * 5.4 - 0.7, -4.6, 0.8, '#fff'); oval(c, u * 2.6, 2.4, 0.9, 1.2, D); dot(c, u * 10, 3, 2, 'rgba(255,130,120,.45)'); if (rex) ln(c, D, 1.7, u * 8.8, -8.4, u * 3.4, -7.6); }
  c.strokeStyle = '#3f5a35'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); if (rex) { c.moveTo(-9, 6.4); c.quadraticCurveTo(0, 11.4, 9, 6.4); } else { c.strokeStyle = '#35677d'; c.arc(0, 4.4, 5, 0.3, Math.PI - 0.3); } c.stroke();
  if (rex) for (const [a, b] of [[-5.6, 8], [-1.9, 8.9], [1.9, 8.9], [5.6, 8]]) poly(c, '#fff', a - 1.6, b - 0.3, a, b + 3, a + 1.6, b - 0.3);
  c.restore();
}
