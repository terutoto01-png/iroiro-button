// 🪁 てに もつもの。みための いろ（look.hold）と おなじに くばるので、もっている あいだの つうしんは ない
const TAU = Math.PI * 2;
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
const oval = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
const hand = (g, x, y, c) => oval(g, x, y, 4.2, 4.2, c);
// (0,0) = あしもと、s = むき、c = ふくの いろ、t = じかん
export function drawHold(g, k, { s = 1, c = '#e8564a', t = 0 }) {
  const X = s * 14, Y = -17;
  if (k === 'balloon') { const w = Math.sin(t / 700) * 5, bx = X + s * 5 + w, by = -76 + Math.sin(t / 520) * 3; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + s * 3, -40, bx, by + 17); g.stroke(); oval(g, bx, by, 13, 16, c); oval(g, bx - 4, by - 6, 3.4, 5, 'rgba(255,255,255,.55)', 0.5); g.fillStyle = c; g.beginPath(); g.moveTo(bx, by + 14); g.lineTo(bx - 4, by + 20); g.lineTo(bx + 4, by + 20); g.fill(); }
  else if (k === 'umbrella') { const x = s * 9; line(g, '#8a5a34', 2.6, x, Y + 5, x, -66); for (let n = 0; n < 6; n++) { g.fillStyle = n % 2 ? '#fffdf5' : c; g.beginPath(); g.moveTo(x, -76); g.lineTo(x - 27 + n * 9, -54); g.quadraticCurveTo(x - 22.5 + n * 9, -59, x - 18 + n * 9, -54); g.fill(); } g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x, -76); g.lineTo(x - 27, -54); g.lineTo(x - 9, -54); g.fill(); oval(g, x, -77, 2.2, 2.2, '#8a5a34'); }
  else if (k === 'lantern') { const w = Math.sin(t / 480) * 0.12; line(g, '#7a4c2c', 2.8, X, Y, X + s * 12, -34); g.save(); g.translate(X + s * 12, -34); g.rotate(w); line(g, '#4a3a30', 1.4, 0, 0, 0, 6); oval(g, 0, 16, 9.5, 11, '#ff7a4a'); oval(g, 0, 16, 6, 10, '#ffb45e'); for (const y of [11, 16, 21]) line(g, 'rgba(160,50,20,.4)', 1, -8, y, 8, y); g.fillStyle = '#4a3a30'; g.fillRect(-5, 4, 10, 3); g.fillRect(-5, 26, 10, 3); g.restore(); }
  else if (k === 'pinwheel') { line(g, '#c79a5c', 2.6, X, Y + 4, X + s * 4, -42); g.save(); g.translate(X + s * 4, -43); g.rotate(t / 260); for (let n = 0; n < 4; n++) { g.rotate(TAU / 4); g.fillStyle = ['#ff7f7f', '#ffd23f', '#7fce5a', '#5fb2f0'][n]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(3, -13, 13, -10); g.lineTo(0, 0); g.fill(); } oval(g, 0, 0, 2.4, 2.4, '#fff'); g.restore(); }
  else return; hand(g, k === 'umbrella' ? s * 9 : X, Y, c);
}
const fly = new Map();
export function drawKite(g, id, x, y, s, t, pic) { // たこ: はしると たかく あがる。pic(g, おおきさ) = マイデザイン 1ばん
  let q = fly.get(id); if (!q || t - q.t > 1500) { q = { x, y, t, up: 0.4, dx: s * 40 }; fly.set(id, q); }
  const dt = Math.min(60, t - q.t), go = Math.hypot(x - q.x, y - q.y) > 0.3; q.up += ((go ? 1 : 0.55) - q.up) * dt / 900; q.dx += ((go ? -s * 62 : s * 40) - q.dx) * dt / 700; Object.assign(q, { x, y, t });
  const kx = x + q.dx + Math.sin(t / 800) * 9, ky = y - 52 - q.up * 110 + Math.sin(t / 560) * 5, hx = x + s * 14, hy = y - 18; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo((hx + kx) / 2 + 8, (hy + ky) / 2 + 16, kx, ky); g.stroke();
  kiteAt(g, kx, ky, 1, t, pic, Math.sin(t / 640) * 0.16 + q.dx / 420);
}
export function kiteAt(g, x, y, k, t, pic, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); for (const u of [-9, 9]) { g.strokeStyle = u < 0 ? '#ff7f7f' : '#5fb2f0'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(u, 17); for (let n = 1; n < 6; n++) g.lineTo(u + Math.sin(t / 170 + n * 1.1) * 3.2, 17 + n * 6); g.stroke(); }
  g.save(); g.translate(-18, -20); pic(g, 36); g.restore(); g.strokeStyle = '#8a5a34'; g.lineWidth = 2; g.strokeRect(-18, -20, 36, 36); g.restore();
}
