// うみの いきものと すいそうの かざりの え。いきものは みぎむき、100×100 の まんなかが (0,0)
const TAU = Math.PI * 2;
const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
const dot = (c, x, y, r, col) => oval(c, x, y, r, r, col);
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fill(); };
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };
const curve = (c, col, w, x, y, a, b, X, Y) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(a, b, X, Y); c.stroke(); };
const eye = (c, x, y, r = 5) => { dot(c, x, y, r, '#fff'); dot(c, x + r * 0.25, y, r * 0.62, '#26293a'); dot(c, x + r * 0.45, y - r * 0.3, r * 0.22, '#fff'); };
const smile = (c, x, y, r) => { c.strokeStyle = 'rgba(50,30,40,.7)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, 0.3, 1.7); c.stroke(); };
// w = ひれの ゆれ（-1〜1）
export const SEA_ART = {
  9(c, w) { // クマノミ
    c.save(); c.translate(-28, 0); c.transform(1, w * 0.18, 0, 1, 0, 0); poly(c, '#2f2a38', 6, 0, -20, -19, -15, 0, -20, 19); poly(c, '#ff8a2b', 6, 0, -16, -14, -12, 0, -16, 14); c.restore();
    oval(c, -2, -20, 20, 12, '#2f2a38'); oval(c, -2, -19, 17, 10, '#ff8a2b'); oval(c, 0, 19, 13, 9, '#ff8a2b');
    c.save(); c.beginPath(); c.ellipse(2, 0, 33, 22, 0, 0, TAU); c.fillStyle = '#ff8a2b'; c.fill(); c.clip(); for (const [x, q] of [[-20, 7], [-1, 9], [18, 7]]) { box(c, x - q / 2 - 2, -26, q + 4, 52, 4, '#2f2a38'); box(c, x - q / 2, -26, q, 52, 3, '#fff'); } oval(c, 0, -14, 28, 6, 'rgba(255,255,255,.25)'); c.restore();
    oval(c, 5, 7, 9, 5, '#ffb066', 0.5 + w * 0.3); eye(c, 26, -5); smile(c, 28, 5, 5);
  },
  10(c, w) { // ナンヨウハギ
    c.save(); c.translate(-30, 0); c.transform(1, w * 0.18, 0, 1, 0, 0); poly(c, '#ffd52e', 8, 0, -17, -17, -10, 0, -17, 17); c.restore();
    oval(c, 0, 0, 34, 24, '#1c2c74'); oval(c, 1, 0, 31, 21, '#2f6fe8'); c.fillStyle = '#1c2355'; c.beginPath(); c.moveTo(24, -9); c.quadraticCurveTo(0, -24, -26, -6); c.quadraticCurveTo(-34, 0, -24, 5); c.quadraticCurveTo(-12, 14, -4, 4); c.quadraticCurveTo(4, -6, 24, -9); c.fill(); oval(c, -10, -1, 8, 5, '#2f6fe8', 0.2);
    oval(c, 8, 7, 8, 4.5, '#ffd52e', 0.5 + w * 0.3); eye(c, 24, -3); smile(c, 27, 6, 4);
  },
  11(c, w) { // タツノオトシゴ
    c.strokeStyle = '#e59a1c'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-3, 10); c.bezierCurveTo(-12, 28, 2, 44, 10, 36); c.bezierCurveTo(15, 28, 5, 24, 4, 31); c.stroke();
    oval(c, -3, 0, 15, 21, '#f4b52e', 0.1); oval(c, 2, 2, 8, 15, '#ffdf83'); for (let k = 0; k < 4; k++) curve(c, '#e59a1c', 2, -4, -10 + k * 7, 4, -8 + k * 7, 9, -11 + k * 7);
    oval(c, 2, -28, 13, 11, '#f4b52e'); box(c, 9, -29, 22, 7, 3.5, '#f4b52e'); poly(c, '#e2651f', -7, -34, -9, -46, 0, -39, 6, -48, 9, -36); poly(c, '#ff9850', -17, -6 + w * 3, -30, -12 + w * 5, -27, 6 + w * 3, -15, 6); eye(c, 5, -29, 4.4);
  },
  12(c, w) { // クラゲ
    for (let k = 0; k < 5; k++) curve(c, ['#f3b6ee', '#c9a5f5', '#f8cdf2'][k % 3], 4.5, -20 + k * 10, 0, -28 + k * 12 + w * 9, 20, -20 + k * 10 - w * 6, 38 + (k % 2) * 7);
    c.fillStyle = '#d99cf0e6'; c.beginPath(); c.moveTo(-32 - w * 2, 4); c.bezierCurveTo(-34, -48, 34, -48, 32 + w * 2, 4); for (let k = 4; k > 0; k--) c.quadraticCurveTo(-32 + k * 16 - 8, 14, -32 + (k - 1) * 16, 4); c.fill(); oval(c, -10, -22, 11, 7, 'rgba(255,255,255,.55)', -0.4); for (const s of [-1, 1]) { dot(c, s * 9, -7, 3.2, '#46315c'); oval(c, s * 17, -1, 4, 2.6, '#ff9fc5'); } smile(c, -1.5, -5, 5);
  },
  13(c, w) { // ウミガメ
    oval(c, -24, 14, 13, 6, '#4f9c5f', 0.5 - w * 0.4); oval(c, 14, 18, 20, 7.5, '#5bb06d', 1.1 + w * 0.45); oval(c, 37, -5, 12, 10, '#6cc07c'); eye(c, 41, -7, 4.2); smile(c, 41, -2, 5);
    c.fillStyle = '#6b4a2b'; c.beginPath(); c.moveTo(-34, 9); c.bezierCurveTo(-28, -34, 24, -34, 30, 9); c.quadraticCurveTo(0, 18, -34, 9); c.fill(); c.fillStyle = '#a97b3f'; c.beginPath(); c.moveTo(-29, 5); c.bezierCurveTo(-24, -28, 20, -28, 25, 5); c.quadraticCurveTo(0, 11, -29, 5); c.fill();
    for (const [x, y, r] of [[-14, -5, 8], [3, -11, 9], [16, -2, 6]]) oval(c, x, y, r, r * 0.8, '#cf9f58'); oval(c, -4, 11, 28, 5, '#efdba0');
  },
  14(c, w) { // エイ
    curve(c, '#4c638f', 4, -14, 4, -34, 8 + w * 6, -47, 2 - w * 8); c.fillStyle = '#4c638f'; c.beginPath(); c.moveTo(36, 2); c.quadraticCurveTo(14, -10, 2, -34 - w * 12); c.quadraticCurveTo(-12, -12, -22, 2); c.quadraticCurveTo(-10, 14, 4, 30 - w * 9); c.quadraticCurveTo(16, 12, 36, 2); c.fill();
    c.fillStyle = '#6d88ba'; c.beginPath(); c.moveTo(33, 1); c.quadraticCurveTo(14, -8, 2, -28 - w * 11); c.quadraticCurveTo(-8, -10, -17, 1); c.quadraticCurveTo(8, 9, 33, 1); c.fill(); for (const [x, y] of [[0, -14], [-6, -4], [9, -5], [3, 3]]) dot(c, x, y, 2.6, '#d5e2f8'); eye(c, 24, -4, 4); smile(c, 26, 3, 4);
  },
  15(c, w) { // マンボウ
    oval(c, -9, -33, 8, 19, '#7f95ab', 0.25 + w * 0.12); oval(c, -9, 33, 8, 19, '#7f95ab', -0.25 - w * 0.12); for (let k = 0; k < 5; k++) dot(c, -30, -18 + k * 9, 6.5, '#7f95ab');
    oval(c, 0, 0, 32, 28, '#94a9be'); oval(c, 5, 7, 26, 20, '#c6d5e2'); oval(c, -4, -11, 20, 9, 'rgba(255,255,255,.22)'); oval(c, 0, 4, 8, 5, '#7f95ab', w * 0.4); eye(c, 18, -6, 5.5); oval(c, 31, 2, 4, 5, '#e79a9a'); oval(c, 21, 5, 4.5, 3, '#ffb0b8');
  },
  16(c, w) { // ホタルイカ
    for (let k = 0; k < 5; k++) curve(c, '#c7567d', 4, -16, -8 + k * 4, -30, -14 + k * 7 + w * 5, -44 + (k % 2) * 6, -16 + k * 8 - w * 4); poly(c, '#d96a90', 8, 0, 30, -23, 46, 0, 30, 23); oval(c, 8, 0, 31, 14, '#ef86a5'); oval(c, 12, -5, 21, 5, 'rgba(255,255,255,.35)');
    for (const [x, y] of [[-8, 7], [2, 9], [12, 9], [22, 6], [30, 1], [-2, -8], [9, -9]]) { dot(c, x, y, 5, '#7ef0ff55'); dot(c, x, y, 2.4, '#b8fbff'); } eye(c, -13, -2, 5);
  },
  17(c, w) { // メンダコ
    for (const s of [-1, 1]) oval(c, s * 22, -26, 10, 6, '#e8604f', s * (0.4 + w * 0.5)); c.fillStyle = '#d64c3e'; c.beginPath(); c.moveTo(-38, 14); c.bezierCurveTo(-36, -40, 36, -40, 38, 14); for (let k = 5; k > 0; k--) c.quadraticCurveTo(-38 + k * 15.2 - 7.6, 28 + w * 4, -38 + (k - 1) * 15.2, 14); c.fill(); c.fillStyle = '#f4806b'; c.beginPath(); c.moveTo(-32, 9); c.bezierCurveTo(-30, -34, 30, -34, 32, 9); c.quadraticCurveTo(0, 18, -32, 9); c.fill();
    for (const s of [-1, 1]) { eye(c, s * 11, -5, 6.5); oval(c, s * 20, 4, 4.5, 3, '#ffb3a4'); } smile(c, -1, 1, 5);
  },
  18(c, w) { // チョウチンアンコウ
    c.save(); c.translate(-30, 0); c.transform(1, w * 0.2, 0, 1, 0, 0); poly(c, '#46305f', 6, 0, -17, -16, -12, 0, -17, 16); c.restore(); poly(c, '#5b3f7a', -16, -20, -2, -36, 10, -22); oval(c, 0, 2, 32, 26, '#5b3f7a'); oval(c, 3, -6, 24, 14, '#7a589f'); c.fillStyle = '#2b1b3d'; c.beginPath(); c.moveTo(31, 4); c.quadraticCurveTo(12, 20, 4, 9); c.quadraticCurveTo(18, 8, 31, 4); c.fill(); for (let k = 0; k < 4; k++) poly(c, '#fff', 9 + k * 5, 9.5 - k * 1.2, 13 + k * 5, 8.6 - k * 1.2, 11.5 + k * 5, 14 - k * 1.2);
    curve(c, '#8d6bb3', 3.4, 8, -21, 26, -48, 39, -27 + w * 3); dot(c, 40, -24 + w * 3, 14, '#fff2a04a'); dot(c, 40, -24 + w * 3, 7, '#ffe56b'); dot(c, 38, -26 + w * 3, 2.6, '#fff'); eye(c, 15, -8, 6); oval(c, -4, 9, 8, 5, '#46305f', 0.4 + w * 0.4);
  },
  19(c, w) { // リュウグウノツカイ
    const y = (x) => Math.sin(x / 13 + w * 1.4) * 8, p = []; for (let x = -47; x <= 32; x += 4) p.push(x, y(x) * (1 - (x + 47) / 110)); line(c, '#ff5470', 19, ...p.map((v, k) => (k % 2 ? v - 3 : v))); line(c, '#dfe8f2', 13, ...p); line(c, '#ffffff', 4, ...p.map((v, k) => (k % 2 ? v - 3 : v))); for (let k = 2; k < p.length - 2; k += 6) dot(c, p[k], p[k + 1] + 3, 1.8, '#8fa5bd');
    const Y = p.at(-1); oval(c, 36, Y, 11, 9, '#dfe8f2'); for (const k of [0, 1, 2]) curve(c, '#ff5470', 3, 32, Y - 7, 26 - k * 6, Y - 26, 14 - k * 7, Y - 27 + k * 5 + w * 3); curve(c, '#ff5470', 2.5, 30, Y + 7, 26, Y + 20, 14, Y + 25); eye(c, 38, Y - 1, 4.4);
  },
  20(c, w) { // ジンベエザメ
    c.save(); c.translate(-38, -2); c.transform(1, w * 0.16, 0, 1, 0, 0); poly(c, '#35587f', 6, 0, -9, -22, -5, 0, -8, 14); c.restore(); poly(c, '#35587f', -10, -13, -14, -28, 5, -15); c.fillStyle = '#3f6893'; c.beginPath(); c.moveTo(-42, -1); c.quadraticCurveTo(-10, -22, 30, -16); c.quadraticCurveTo(47, -12, 46, 1); c.quadraticCurveTo(40, 15, 10, 16); c.quadraticCurveTo(-18, 15, -42, -1); c.fill(); c.fillStyle = '#e8f1f6'; c.beginPath(); c.moveTo(46, 3); c.quadraticCurveTo(38, 16, 10, 16); c.quadraticCurveTo(-14, 15, -32, 4); c.quadraticCurveTo(10, 10, 46, 3); c.fill();
    for (let k = 0; k < 22; k++) dot(c, -26 + (k % 8) * 7.6 + (k >> 3) * 3, -10 + (k >> 3) * 5.4 - Math.max(0, (k % 8) - 1) * 0.35, 1.5, '#cfe4f2'); poly(c, '#35587f', 10, 9, -6, 23 + w * 4, 20, 12); line(c, '#26405e', 2, 45, 2, 35, 4); eye(c, 35, -4, 3.2);
  },
  21(c) { // ヒトデ
    for (const [r, col] of [[42, '#d9622b'], [37, '#ff8d4a']]) { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 5; k++) { const a = k * TAU / 5 - TAU / 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(0, 0, Math.cos(a + TAU / 10) * r * 0.52, Math.sin(a + TAU / 10) * r * 0.52); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = col; c.stroke(); c.fill(); }
    for (let k = 0; k < 5; k++) for (const r of [14, 25]) dot(c, Math.cos(k * TAU / 5 - TAU / 4) * r, Math.sin(k * TAU / 5 - TAU / 4) * r, 2.6, '#ffd0a3'); for (const s of [-1, 1]) dot(c, s * 6, 1, 3, '#4c2718'); smile(c, -1.5, 3, 5);
  },
  22(c) { coral(c, '#ff6f91', 1); },
  23(c) { // しんじゅ
    c.fillStyle = '#c58aa6'; c.beginPath(); c.ellipse(0, 14, 40, 22, 0, 0, Math.PI); c.fill(); c.fillStyle = '#e9b3c9'; c.beginPath(); c.moveTo(-40, 10); c.bezierCurveTo(-40, -44, 40, -44, 40, 10); c.fill(); for (const k of [-24, -8, 8, 24]) line(c, '#c58aa6', 2.5, k * 0.5, 6, k, -24 + Math.abs(k) * 0.35); oval(c, 0, 13, 36, 9, '#7c4b66'); dot(c, 0, 7, 14, '#e5e0f0'); dot(c, -1, 5, 12, '#fff'); dot(c, 4, 9, 6, '#ffe0ee'); dot(c, -5, 1, 3.5, '#fff');
  },
  24(c, w) { // タコ
    for (let k = 0; k < 6; k++) curve(c, k % 2 ? '#d94f63' : '#ef6b7d', 9, -20 + k * 8, 8, -30 + k * 12 + w * 4, 26, -36 + k * 14 - w * 3, 34 - (k % 2) * 6); oval(c, 0, -12, 27, 27, '#ef6b7d'); oval(c, -9, -25, 9, 6, 'rgba(255,255,255,.35)', -0.5); for (const s of [-1, 1]) { eye(c, s * 10, -8, 6); oval(c, s * 18, 1, 4.5, 3, '#ffb0b8'); } dot(c, 0, 4, 5, '#c23d52'); dot(c, 0, 4, 2.4, '#6e1f2e');
  },
  25(c, w) { // エビ
    for (const s of [0, 1]) curve(c, '#d9512f', 2, 26, -12, 40, -34 - s * 6, 12 - s * 14, -44 + w * 3); for (let k = 0; k < 4; k++) line(c, '#d9512f', 3, -4 + k * 8, 8, -8 + k * 8 + w * 4, 24); poly(c, '#ff9c66', -30, 16, -46, 8, -42, 22, -46, 32, -28, 24);
    for (let k = 0; k < 6; k++) { const a = k / 5, x = -28 + a * 52, y = 16 - Math.sin(a * 2.2) * 24; oval(c, x, y, 13 - a * 0.5, 12 + a * 2, k % 2 ? '#ff7f4d' : '#ff9566', -0.4 + a * 0.5); } eye(c, 27, -12, 4.6);
  },
};
export function coral(c, col, seed = 0) {
  c.strokeStyle = col; c.lineCap = 'round'; const br = (x, y, a, l, w) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); if (l > 9) { br(X, Y, a - 0.48 - (seed % 3) * 0.06, l * 0.7, w * 0.76); br(X, Y, a + 0.44, l * 0.72, w * 0.76); } };
  br(0, 40, -1.57, 27, 13); br(-5, 34, -2.4, 17, 9); br(5, 34, -0.75, 17, 9);
}
const tone = (c, f) => { const n = parseInt(c.slice(1), 16), m = (v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
// すいそうの かざり。(0,0) = ねもと、おおよそ はば 100
const ROCK = '#7d8496', ROCK2 = '#a2a9ba', WOOD = '#8b5a34';
export const REEF_ART = {
  kelp(c, t, col) { for (const [x, h, q] of [[-20, 120, 0], [0, 165, 1], [19, 135, 2]]) { const s = (y) => Math.sin(t / 900 + q + y / 40) * (y / h) * 16; const p = []; for (let y = 0; y <= h; y += 12) p.push(x + s(y), -y); line(c, tone(col, -0.25), 6, ...p); for (let y = 20, k = 0; y < h; y += 17, k++) oval(c, x + s(y) + (k % 2 ? 11 : -11), -y, 13, 5.5, k % 2 ? col : tone(col, 0.15), k % 2 ? -0.5 : 0.5); } },
  grass(c, t, col) { for (let k = 0; k < 9; k++) { const x = -32 + k * 8, h = 34 + ((k * 13) % 27), w = Math.sin(t / 800 + k * 0.7) * 8; curve(c, k % 2 ? col : tone(col, -0.2), 7, x, 0, x + w * 0.4, -h * 0.6, x + w, -h); } },
  rock(c) { oval(c, 0, -14, 48, 25, ROCK); oval(c, -14, -28, 28, 24, ROCK); oval(c, -18, -34, 18, 13, ROCK2); oval(c, 22, -22, 16, 9, ROCK2); dot(c, 8, -20, 5, '#69b98a'); dot(c, 34, -12, 6, '#69b98a'); },
  arch(c) { c.strokeStyle = ROCK; c.lineWidth = 32; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-52, 2); c.lineTo(-50, -48); c.bezierCurveTo(-42, -98, 42, -98, 50, -48); c.lineTo(52, 2); c.stroke(); c.strokeStyle = ROCK2; c.lineWidth = 11; c.beginPath(); c.moveTo(-56, -14); c.lineTo(-54, -50); c.bezierCurveTo(-46, -102, 34, -104, 46, -62); c.stroke(); for (const [x, y] of [[-40, -70], [22, -86], [52, -30]]) dot(c, x, y, 7, '#69b98a'); },
  coral(c, t, col) { c.save(); c.translate(0, -42); c.scale(1.15, 1.15); coral(c, tone(col, -0.12), 2); c.restore(); },
  clam(c, t, col) { const o = 0.5 + 0.5 * Math.sin(t / 1500); c.fillStyle = tone(col, -0.25); c.beginPath(); c.ellipse(0, -14, 46, 22, 0, 0, Math.PI); c.fill(); oval(c, 0, -15, 44, 9, '#6b3f66'); if (o > 0.3) dot(c, 0, -18, 10, '#fff7fd'); c.save(); c.translate(0, -16); c.scale(1, 0.55 + o * 0.45); c.fillStyle = col; c.beginPath(); c.moveTo(-46, -o * 12); c.bezierCurveTo(-48, -62, 48, -62, 46, -o * 12); c.quadraticCurveTo(0, 4 - o * 12, -46, -o * 12); c.fill(); for (const k of [-26, -9, 9, 26]) line(c, tone(col, -0.2), 3, k * 0.6, -10 - o * 8, k, -40 + Math.abs(k) * 0.4); c.restore(); },
  chest(c, t) { const o = Math.max(0, Math.sin(t / 2100)); box(c, -40, -36, 80, 36, 5, '#6d4326'); box(c, -36, -33, 72, 30, 4, '#a4683a'); if (o > 0.05) { oval(c, 0, -37, 34, 9, '#ffd34e'); for (const [x, y] of [[-16, -42], [2, -46], [18, -42]]) dot(c, x, y, 7, '#ffe58a'); } c.save(); c.translate(-40, -36); c.rotate(-o * 0.55); c.fillStyle = '#6d4326'; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(4, -28, 40, -28); c.quadraticCurveTo(76, -28, 80, 2); c.fill(); c.fillStyle = '#b87843'; c.beginPath(); c.moveTo(5, -1); c.quadraticCurveTo(10, -23, 40, -23); c.quadraticCurveTo(70, -23, 75, -1); c.fill(); c.restore(); for (const x of [-26, 20]) box(c, x, -36, 7, 36, 1, '#e8b93f'); box(c, -8, -36, 16, 15, 3, '#e8b93f'); dot(c, 0, -28, 3, '#6d4326'); },
  castle(c, t, col) { for (const [x, w, h] of [[-38, 26, 72], [12, 26, 72], [-15, 32, 104]]) { box(c, x, -h, w, h, 3, col); box(c, x, -h, w * 0.35, h, 3, tone(col, 0.3)); for (let k = 0; k < 3; k++) box(c, x + k * (w - 6) / 2, -h - 7, 7, 10, 1, tone(col, -0.15)); poly(c, tone(col, -0.35), x - 3, -h - 5, x + w / 2, -h - 32, x + w + 3, -h - 5); box(c, x + w / 2 - 4, -h + 15, 8, 14, [4, 4, 0, 0], '#39405a'); } box(c, -9, -26, 20, 26, [10, 10, 0, 0], '#39405a'); },
  jar(c, t, col) { c.save(); c.rotate(-0.22); box(c, -15, -72, 30, 12, 5, tone(col, -0.2)); box(c, -11, -62, 22, 12, 2, tone(col, -0.3)); oval(c, 0, -28, 32, 30, col); oval(c, -11, -36, 10, 15, tone(col, 0.35), 0.3); c.strokeStyle = tone(col, -0.3); c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 20, -52, 11, s > 0 ? -1.8 : 1.4, s > 0 ? 1.8 : 4.9); c.stroke(); } oval(c, 0, -73, 13, 4, '#39313e'); c.restore(); },
  ship(c) { c.save(); c.rotate(-0.1); c.fillStyle = '#5d3a22'; c.beginPath(); c.moveTo(-84, -52); c.quadraticCurveTo(-70, 4, -28, 8); c.lineTo(48, 8); c.quadraticCurveTo(78, -6, 88, -50); c.closePath(); c.fill(); c.save(); c.clip(); for (let y = -48; y < 10; y += 13) { c.fillStyle = '#8b5a34'; c.fillRect(-90, y, 180, 9); } c.restore(); box(c, -88, -58, 178, 10, 4, '#a9713f'); for (const x of [-34, 2, 38]) { dot(c, x, -26, 9, '#e8b93f'); dot(c, x, -26, 6, '#23304a'); } box(c, -18, -140, 9, 86, 3, WOOD); c.fillStyle = 'rgba(245,238,220,.85)'; c.beginPath(); c.moveTo(-8, -134); c.quadraticCurveTo(46, -120, 34, -76); c.lineTo(14, -84); c.lineTo(-8, -72); c.fill(); c.restore(); dot(c, -60, -4, 9, '#69b98a'); dot(c, 58, -10, 11, '#69b98a'); },
  lamp(c, t, col) { const s = 0.75 + 0.25 * Math.sin(t / 700); const g = c.createRadialGradient(0, -52, 6, 0, -52, 76); g.addColorStop(0, tone(col, 0.5).replace('rgb', 'rgba').replace(')', `,${0.6 * s})`)); g.addColorStop(1, tone(col, 0.5).replace('rgb', 'rgba').replace(')', ',0)')); c.fillStyle = g; c.fillRect(-76, -128, 152, 152); poly(c, ROCK, -24, 0, -13, -30, 13, -30, 24, 0); dot(c, 0, -52, 25, tone(col, 0.25)); dot(c, 0, -52, 19, tone(col, 0.55)); dot(c, -7, -60, 6, '#fff'); },
  pearl(c) { box(c, -30, -12, 60, 12, 4, '#c9b48c'); box(c, -20, -42, 40, 32, 3, '#e6d5ae'); box(c, -26, -48, 52, 9, 4, '#f4e8c9'); dot(c, 0, -68, 22, '#d9d3ea'); dot(c, -1, -70, 20, '#fff'); dot(c, 6, -63, 10, '#ffdeed'); dot(c, -8, -77, 6, '#fff'); },
};
// もぐって いる ひと。(0,0) = からだの まんなか、a = すすむ むき
export function drawDiver(c, emoji, av, col, a, t, moving, label) {
  const f = Math.cos(a) < 0 ? -1 : 1, tilt = moving ? Math.max(-0.9, Math.min(0.9, Math.asin(Math.sin(a)))) : 0, k = Math.sin(t / (moving ? 95 : 420)) * (moving ? 0.5 : 0.25);
  c.save(); c.scale(f, 1); c.rotate(tilt);
  for (const s of [-1, 1]) { c.save(); c.translate(-13, s * 4); c.rotate(k * s); box(c, -16, -3.5, 18, 7, 3, '#2d3b55'); poly(c, '#ffcf48', -14, -4, -31, -10, -31, 10, -14, 4); c.restore(); }
  box(c, -14, -17, 22, 10, 5, '#f0a53a'); box(c, 5, -15, 5, 6, 2, '#8c5a1f'); oval(c, 0, 0, 17, 11, col); oval(c, 3, 4, 9, 4, 'rgba(255,255,255,.25)'); c.save(); c.translate(10, 7); c.rotate(0.5 + k * 0.5); box(c, -3, 0, 6, 12, 3, col); c.restore();
  c.restore(); emoji(c, av, f * 21 * Math.cos(tilt), Math.sin(tilt) * 21 - 4, 31); const x = f * 21 * Math.cos(tilt), y = Math.sin(tilt) * 21 - 6; c.strokeStyle = '#2d3b55'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 12, y - 6, 24, 12, 6); c.stroke(); c.fillStyle = 'rgba(160,225,255,.28)'; c.fill(); if (label) emoji(c, label, x + 14, y - 22, 16);
}
