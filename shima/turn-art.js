// 🌸 はる（3・4月）と 🍁 あき（10・11月）の え。T=48 の せかいの ざひょう。
// どこに なにが あるかは たねと 日づけから きまり、ふんだ ときの まいあがりは それぞれの がめんで だすので つうしんは いらない
import * as R from './rules.js?v=37';
import { pileAt } from './mates.js?v=12';
const T = 48, TAU = Math.PI * 2;
const PETAL = ['#ffd3e1', '#ffb9d0', '#fff0f5'], LEAF = ['#e2572f', '#f08a2c', '#f5bd38', '#c9402f', '#b5743a'];
const GREEN = ['#3d9a45', '#51b556', '#76cc6c'], CHERRY = ['#e892b0', '#f7b3ca', '#ffd9e5'], FALL = [['#c4452c', '#dd5f36', '#f08a55'], ['#cf7420', '#ea952f', '#fbbd58'], ['#c99a1e', '#e6bb35', '#f8dc70'], ['#7d9a35', '#9cb545', '#c3d068']];
export const turn = { s: 'summer' }; // いまの きせつ（まいフレーム main.js が きめる）
export const tinted = () => turn.s === 'spring' || turn.s === 'autumn';
export const grass = () => ({ spring: ['#9bdb76', '#7cc75b'], autumn: ['#c9cf72', '#a9b657'] })[turn.s] || ['#8fd468', '#71bd52'];
export function treeCols(seed, i, apple) { // みの なる 木は みが みえる いろに
  const h = R.hash(seed, i, 0, 86);
  if (turn.s === 'spring') return !apple && h < 0.6 ? CHERRY : GREEN;
  if (turn.s === 'autumn') return FALL[apple ? 2 + (h < 0.5) : Math.floor(h * 3.4)];
  return GREEN;
}
export function bit(c, x, y, r, a, k) { // はなびら 1まい・はっぱ 1まい
  const sp = turn.s === 'spring'; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = sp ? PETAL[k % 3] : LEAF[k % 5]; c.beginPath();
  if (sp) { c.moveTo(0, r); c.quadraticCurveTo(-r * 1.1, -r * 0.2, -r * 0.35, -r); c.lineTo(0, -r * 0.6); c.lineTo(r * 0.35, -r); c.quadraticCurveTo(r * 1.1, -r * 0.2, 0, r); c.fill(); }
  else { c.moveTo(0, -r * 1.2); c.quadraticCurveTo(r, -r * 0.3, 0, r); c.quadraticCurveTo(-r, -r * 0.3, 0, -r * 1.2); c.fill(); c.strokeStyle = 'rgba(110,60,25,.55)'; c.lineWidth = Math.max(0.8, r * 0.16); c.beginPath(); c.moveTo(0, -r * 0.7); c.lineTo(0, r * 1.5); c.stroke(); }
  c.restore();
}
const nearTree = (V, i) => [1, -1, V.W, -V.W, V.W + 1, V.W - 1].some((d) => V.o[i + d] === R.O.TREE);
// まいフレーム 1まいずつ かくと おもいので、さきに 2ばいの おおきさで えに して はるだけに する
const art = new Map();
function stamp(key, w, h, paint) { const k = turn.s + key; let q = art.get(k); if (!q) { q = document.createElement('canvas'); q.width = w * 2; q.height = h * 2; const g = q.getContext('2d'); g.scale(2, 2); paint(g); art.set(k, q); } return q; }
export function litter(c, V, i, X, Y) { // じめんに ちった はなびら・はっぱ（木の そばに おおい）
  const h = R.hash(V.seed, i, 1, 86), n = !V.o[i] && nearTree(V, i) ? 1 + Math.floor(h * 3.5) : h > 0.93 ? 1 : 0;
  if (!n) return; const v = Math.floor(R.hash(V.seed, i, 2, 86) * 8);
  c.drawImage(stamp('l' + n + v, T, T, (g) => { for (let k = 0; k < n; k++) bit(g, 6 + R.hash(v, n, k, 87) * 36, 6 + R.hash(v, n, k, 88) * 36, 4.2, R.hash(v, n, k, 89) * TAU, Math.floor(R.hash(v, n, k, 90) * 15)); }), X, Y, T, T);
}
// ---- やま: 木の したに たまる。とおると ふわっと まいあがり、つぎの あさ また たまる ----
const kicked = new Set(), air = []; let kickDay = -1;
export function drawPiles(c, V, x0, y0, x1, y1, day) {
  if (day !== kickDay) { kickDay = day; kicked.clear(); }
  for (let y = Math.max(1, y0); y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = y * V.W + x; if (kicked.has(i) || !pileAt(V, i, day)) continue; const X = (x + 0.5) * T, Y = (y + 0.55) * T;
    c.drawImage(stamp('p' + i % 4, 64, 44, (g) => {
      g.translate(32, 24); g.fillStyle = turn.s === 'spring' ? 'rgba(190,110,140,.28)' : 'rgba(110,70,25,.3)'; g.beginPath(); g.ellipse(0, 7, 23, 9, 0, 0, TAU); g.fill();
      for (let k = 0; k < 26; k++) { const f = k / 26, a = k * 2.4 + i % 4, r = 21 * Math.sqrt(1 - f); bit(g, Math.cos(a) * r, 6 + Math.sin(a) * r * 0.36 - f * 13, 5.4, a * 1.7, k + i); }
    }), X - 32, Y - 24, 64, 44);
  }
}
export function kick(V, x, y, day, who = '') { // だれかが とおった。まいあがったら true。きえるのは じぶんが ふんだ やまだけ（ほかの ひとの ぶんは のこる）
  const i = Math.floor(y) * V.W + Math.floor(x); const key = who ? who + i : i; if (day !== kickDay || kicked.has(key) || !pileAt(V, i, day)) return false; kicked.add(key);
  for (let k = 0; k < 22; k++) air.push({ x: x * T + (Math.random() - 0.5) * 30, y: y * T, g: y * T + (Math.random() - 0.3) * 24, vx: (Math.random() - 0.5) * 150, vy: -90 - Math.random() * 130, a: Math.random() * 6, k, l: 0 });
  if (air.length > 200) air.splice(0, air.length - 200); return true;
}
let last = 0;
export function drawAir(c, t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  for (let j = air.length - 1; j >= 0; j--) { const p = air[j]; p.l += dt; if (p.l > 3.2) { air.splice(j, 1); continue; } if (p.y < p.g || p.vy < 0) { p.vy = Math.min(46, p.vy + 260 * dt); p.vx *= 1 - 1.6 * dt; p.x += (p.vx + Math.sin(p.l * 5 + p.k) * 22) * dt; p.y += p.vy * dt; p.a += dt * 3; } c.globalAlpha = Math.min(1, (3.2 - p.l) * 1.5); bit(c, p.x, p.y, 5.2, p.a, p.k); }
  c.globalAlpha = 1;
}
const rnd = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
export function drawFall(c, t, W, H, cx, cy) { // そらから ひらひら（がめんの ざひょう）
  const n = Math.round(Math.min(26, W * H / 26000)), w = W + 60, h = H + 50, m = (v, q) => ((v % q) + q) % q;
  for (let k = 0; k < n; k++) { const z = 0.6 + rnd(k + 3) * 0.5; bit(c, m(rnd(k) * w + t * 0.016 + Math.sin(t / 900 + k * 2) * 26 - cx * z, w) - 30, m(rnd(k + 50) * h + t * 0.03 * z - cy * z, h) - 25, 4 + z * 2.4, t / 800 * (k % 2 ? 1 : -1) + k + Math.sin(t / 500 + k), k); }
}
