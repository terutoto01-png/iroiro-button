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
  else if (k === 'bubble') { line(g, '#4aa3f0', 2.6, X, Y, X + s * 9, -30); g.strokeStyle = '#4aa3f0'; g.lineWidth = 2.6; g.beginPath(); g.arc(X + s * 12, -35, 5.5, 0, TAU); g.stroke(); oval(g, X + s * 12, -35, 4.4, 4.4, 'rgba(190,235,255,.6)'); }
  else if (k === 'sparkler') {
    const x = X + s * 15, y = -33; line(g, '#8a6a4a', 2, X, Y, x, y); const n = Math.floor(t / 55);
    for (let j = 0; j < 14; j++) { const a = rnd(n, j) * TAU, r = 7 + rnd(j, n) * 15; line(g, ['#fff3b0', '#ffd23f', '#ff9a4a', '#fff'][j % 4], 1.6, x + Math.cos(a) * 3, y + Math.sin(a) * 3, x + Math.cos(a) * r, y + Math.sin(a) * r); }
    for (let j = 0; j < 4; j++) { const u = (t / 620 + j / 4) % 1; g.globalAlpha = 1 - u; oval(g, x + Math.sin(j * 2.4 + Math.floor(t / 620 + j / 4)) * 13 * u, y + u * u * 30, 1.8, 1.8, '#ffc23f'); } g.globalAlpha = 1; oval(g, x, y, 4.5, 4.5, '#fffbe0');
  }
  else if (k === 'guitar') { g.save(); g.translate(s * 5, -17); g.scale(s, 1); g.rotate(-0.42); line(g, '#7a4c2c', 4, 4, 0, 27, 0); line(g, '#4a3020', 6, 27, 0, 31, 0); oval(g, -5, 0, 9.5, 9, '#d98a3d'); oval(g, 5, 0, 7, 7, '#d98a3d'); oval(g, 0, 0, 3.4, 3.4, '#4a3020'); line(g, '#fff3d8', 0.9, -9, -1, 28, -1); line(g, '#fff3d8', 0.9, -9, 1.2, 28, 1.2); g.restore(); hand(g, 0, -15, c); }
  else if (k === 'trumpet') { g.save(); g.translate(s * 9, -27); g.scale(s, 1); g.rotate(-0.14); line(g, '#e0a520', 3.4, 0, 0, 20, 0); line(g, '#e0a520', 2.4, 5, 0, 5, 5, 14, 5, 14, 0); g.fillStyle = '#ffce3a'; g.beginPath(); g.moveTo(17, -2); g.quadraticCurveTo(24, -3, 28, -9); g.lineTo(28, 9); g.quadraticCurveTo(24, 3, 17, 2); g.fill(); oval(g, 28, 0, 2.6, 9, '#c98f1a'); g.restore(); }
  else if (k === 'drum') { oval(g, 0, -5, 14, 5, '#a83a34'); g.fillStyle = '#e8564a'; g.fillRect(-14, -15, 28, 10); for (let n = -2; n < 3; n++) line(g, '#ffe27a', 1.4, n * 6 - 2, -14, n * 6 + 2, -5); oval(g, 0, -15, 14, 5, '#fff6e2'); const h = Math.sin(t / 105) * 4; for (const u of [-1, 1]) { line(g, '#8a5a34', 2.4, u * 15, -24 + h * u, u * 4, -17 + Math.max(0, h * u)); hand(g, u * 15, -24 + h * u, c); } return; }
  else if (k === 'bell') { const a = Math.sin(t / 120) * 0.3; g.save(); g.translate(X + s * 3, -24); g.rotate(a); line(g, '#8a5a34', 4, 0, 4, 0, -5); g.fillStyle = '#ffce3a'; g.beginPath(); g.moveTo(-3, -5); g.quadraticCurveTo(-6, -12, -9, -20); g.lineTo(9, -20); g.quadraticCurveTo(6, -12, 3, -5); g.fill(); oval(g, 0, -20, 9, 3, '#e0a520'); oval(g, 0, -23, 2.6, 2.6, '#a8741a'); g.restore(); }
  else return; hand(g, k === 'umbrella' ? s * 9 : X, Y, c);
}
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// 🫧 しゃぼんだま。それぞれの がめんで うかべるだけ（おすか、ひとが ふれると はじける）
const bubbles = [], blown = new Map(), LIFE = 5200;
export function blow(id, x, y, s, t) {
  const q = blown.get(id) || 0; if (t - q < 420 && t >= q) return; blown.set(id, t); if (bubbles.length >= 70) bubbles.shift();
  const n = Math.floor(t / 420); bubbles.push({ id, x: x + s * 27, y: y - 36, t, r: 6 + rnd(n, 3) * 8, vx: s * (3 + rnd(n, 5) * 34), vy: -2 - rnd(n, 7) * 24, h: rnd(n, 9) * 360 });
}
const spot = (b, t) => { const u = (t - b.t) / 1000; return [b.x + b.vx * u + Math.sin(u * 1.9 + b.h) * 7, b.y + b.vy * u + Math.sin(u * 2.6 + b.h) * 3]; };
const burst = (b, t) => { if (!b.pop) b.pop = t; };
export function popBubble(x, y, t) { for (let k = bubbles.length - 1; k >= 0; k--) { const b = bubbles[k]; if (b.pop) continue; const [a, c] = spot(b, t); if (Math.hypot(a - x, c - y) < b.r + 11) { burst(b, t); return true; } } return false; }
export function drawBubbles(g, t, folk) { // folk = [[だれ, x, y]]。はじけた かずを かえす
  let n = 0;
  for (let k = bubbles.length - 1; k >= 0; k--) {
    const b = bubbles[k], age = t - b.t; if (age < 0 || b.pop && t - b.pop > 220 || age > LIFE + 300) { bubbles.splice(k, 1); continue; }
    const [x, y] = spot(b, b.pop || t), r = b.r * Math.min(1, age / 260);
    if (!b.pop) { if (age > LIFE) burst(b, t); else if (folk.some(([id, px, py]) => (id !== b.id || age > 1800) && Math.hypot(px - x, py - 26 - y) < 17 + r)) { burst(b, t); n++; } }
    if (b.pop) { const u = (t - b.pop) / 220; g.globalAlpha = 1 - u; for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; oval(g, x + Math.cos(a) * r * (1 + u), y + Math.sin(a) * r * (1 + u), 1.8, 1.8, '#fff'); } g.globalAlpha = 1; continue; }
    oval(g, x, y, r, r, 'rgba(200,238,255,.26)'); g.lineWidth = 1.8; g.strokeStyle = `hsla(${(b.h + age / 14) % 360},85%,72%,.9)`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(120,170,215,.55)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, r + 1.2, 0, TAU); g.stroke(); oval(g, x - r * 0.38, y - r * 0.42, r * 0.26, r * 0.16, 'rgba(255,255,255,.95)', -0.7);
  }
  return n;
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
