// どうくつの たたかいの え。てきは (0,0)=あしもと、ひだりむき。a = こうげきの うごき 0..1（0 は まっている）
import { TAU } from './draw.js?v=10';
import { drawGear } from './gear-art.js?v=33';
// けはいを ためて（〜0.25）→ とびこみ → 0.52 で あたる → もどる
const ease = (u) => u * u * (3 - 2 * u), cl = (u) => Math.max(0, Math.min(1, u));
export const HIT = 0.5;
export const reach = (a) => (a <= 0 || a >= 1 ? 0 : a < 0.26 ? -0.12 * ease(a / 0.26) : a < HIT ? -0.12 + 1.12 * ease((a - 0.26) / (HIT - 0.26)) : a < 0.62 ? 1 : 1 - ease((a - 0.62) / 0.38));

// ぶき・つるはしを ふる うで（てもとが (0,0)、ang は まうえから の かくど）
export function drawTool(c, k, ang, size = 44) {
  c.save(); c.rotate(ang);
  if (k === 'pick') { c.fillStyle = '#8a5a34'; c.fillRect(-2.2, -26, 4.4, 32); c.strokeStyle = '#c3ccd6'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-15, -20); c.quadraticCurveTo(0, -33, 15, -20); c.stroke(); }
  else { const s = size / 48; c.rotate(-0.58); drawGear(c, k, 11 * s, -16.7 * s, size); }
  c.restore();
}
export const swing = (a) => (a <= 0 || a >= 1 ? 0.35 : a < 0.3 ? 0.35 - 1.5 * ease(a / 0.3) : a < 0.56 ? -1.15 + 3.35 * ease((a - 0.3) / 0.26) : 2.2 - 1.85 * ease((a - 0.56) / 0.44));
// きった あとの ひかる すじ
export function slash(c, x, y, u, r = 62, col = '#fffbe2') {
  if (u <= 0 || u >= 1) return; c.save(); c.translate(x, y); c.globalAlpha = 1 - u; c.strokeStyle = col; c.lineCap = 'round';
  for (const [w, d] of [[13, 0], [5, 11]]) { c.lineWidth = w * (1 - u * 0.7); c.beginPath(); c.arc(-r * 0.5, 0, r - d, -1.25 + u * 0.5, 0.2 + u * 1.1); c.stroke(); } c.restore();
}
export function burst(c, x, y, u, col = '#ffe066', n = 8, r = 56) {
  if (u <= 0 || u >= 1) return; c.save(); c.translate(x, y); c.globalAlpha = 1 - u * u; c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 7 * (1 - u) + 1;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU + 0.3, p = r * (0.35 + u * 0.65); c.beginPath(); c.moveTo(Math.cos(a) * p * 0.62, Math.sin(a) * p * 0.62); c.lineTo(Math.cos(a) * p, Math.sin(a) * p); c.stroke(); } c.restore();
}
const COL = { slime: ['#78dcb7', '#4fb893'], king: ['#cb80ff', '#a157db'], fire: ['#ff8b3d', '#e35d22'], golem: ['#98a6ba', '#717f95'], dragon: ['#c23a55', '#8f2440'], bat: ['#7a69ee', '#4a3d9e'], bug: ['#6fe3f2', '#2f9fc0'] };
export const styleOf = (e) => ({ slime: 'jump', king: 'jump', bat: 'dive', golem: 'punch', fire: 'shot', dragon: 'breath' })[e.k] || 'jump';
export function drawFoe(c, e, { t = 0, a = 0, flash = false, hurt = 0, dead = 0 } = {}) {
  const [base, dark] = COL[e.k === 'bat' && /虫|むし/.test(e.name) ? 'bug' : e.k] || COL.slime, f = (x) => (flash ? '#ffffff' : x), wait = a <= 0 || a >= 1, br = Math.sin(t / 320), wind = a > 0 && a < 0.26 ? ease(a / 0.26) : 0;
  const dot = (x, y, r, col) => { c.fillStyle = f(col); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const eye = (x, y, r = 5.5) => { if (hurt || dead) { c.strokeStyle = '#201d36'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke(); return; } dot(x, y, r, '#201d36'); dot(x - 1.5, y - 2, r * 0.36, '#fff'); };
  c.save();
  if (dead) { c.globalAlpha = 1 - ease(cl((dead - 0.35) / 0.65)); c.translate(dead * 46, -Math.sin(cl(dead * 1.4) * Math.PI) * 34); c.rotate(dead * 1.5); }
  if (e.k === 'bat') {
    const flap = Math.sin(t / (wait ? 95 : 45)) * 0.75; c.translate(0, -52 + br * 6);
    for (const s of [-1, 1]) { c.save(); c.translate(s * 14, -4); c.rotate(s * flap * 0.62); c.fillStyle = f(base); c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(s * 22, -34, s * 50, -16); c.quadraticCurveTo(s * 42, -4, s * 44, 10); c.quadraticCurveTo(s * 31, 2, s * 25, 14); c.quadraticCurveTo(s * 14, 4, 0, 9); c.closePath(); c.fill(); c.restore(); }
    dot(0, 0, 23, dark); c.fillStyle = f(dark); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 5, -18); c.lineTo(s * 16, -35); c.lineTo(s * 20, -11); c.fill(); }
    dot(-13, -4, 7, '#ffe98a'); dot(5, -4, 7, '#ffe98a'); eye(-14, -4, 3.6); eye(4, -4, 3.6); c.fillStyle = '#fff'; for (const x of [-10, 0]) { c.beginPath(); c.moveTo(x - 3, 8); c.lineTo(x + 3, 8); c.lineTo(x, 15); c.fill(); }
  } else if (e.k === 'golem') {
    const lift = a > 0 && a < 0.62 ? (a < 0.3 ? ease(a / 0.3) : 1 - ease(cl((a - 0.3) / 0.2)) * 1.5) : 0, y = br * 1.5;
    c.fillStyle = f(dark); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 17 - 12, -22, 24, 24, 7); c.fill(); }
    const arm = (x, up) => { c.save(); c.translate(x, -62 + y); c.rotate(up); c.fillStyle = f(dark); c.beginPath(); c.roundRect(-8, 0, 16, 36, 8); c.fill(); c.fillStyle = f(base); c.beginPath(); c.roundRect(-14, 28, 28, 25, 9); c.fill(); c.restore(); };
    arm(34, -0.12); c.fillStyle = f(base); c.beginPath(); c.roundRect(-34, -76 + y, 68, 60, 15); c.fill(); c.fillStyle = f(dark); c.beginPath(); c.roundRect(-20, -42 + y, 40, 8, 4); c.roundRect(4, -30 + y, 22, 7, 3); c.fill();
    c.fillStyle = f(base); c.beginPath(); c.roundRect(-26, -106 + y, 46, 36, 12); c.fill(); c.fillStyle = '#273047'; c.beginPath(); c.roundRect(-23, -95 + y, 34, 14, 6); c.fill(); if (hurt || dead) { eye(-14, -88 + y, 4); eye(3, -88 + y, 4); } else { dot(-14, -88 + y, 4.5, '#45f0ff'); dot(3, -88 + y, 4.5, '#45f0ff'); } dot(6, -58 + y, 8, '#3ae8ff'); arm(-32, 0.15 + lift * 2.1);
  } else if (e.k === 'dragon') {
    const back = wind * 0.2, open = a > 0.26 && a < 0.72 ? 1 : 0; c.rotate(back);
    c.strokeStyle = f(dark); c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, -20); c.quadraticCurveTo(70, -8, 72, -42 + br * 5); c.stroke(); c.fillStyle = f('#ffbf4a'); c.beginPath(); c.moveTo(60, -42 + br * 5); c.lineTo(74, -66 + br * 5); c.lineTo(86, -40 + br * 5); c.fill();
    c.save(); c.translate(16, -62); c.rotate(-0.1 + br * 0.14 - wind * 0.4); c.fillStyle = f(dark); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(12, -58, 58, -62); c.quadraticCurveTo(48, -42, 56, -28); c.quadraticCurveTo(40, -28, 40, -10); c.quadraticCurveTo(24, -16, 14, 10); c.fill(); c.restore();
    c.fillStyle = f(dark); for (const x of [-16, 20]) { c.beginPath(); c.roundRect(x - 11, -20, 24, 22, 8); c.fill(); }
    c.fillStyle = f(base); c.beginPath(); c.ellipse(4, -40, 38, 33, 0, 0, TAU); c.fill(); c.fillStyle = f('#ffd79a'); c.beginPath(); c.ellipse(-10, -34, 22, 24, 0.2, 0, TAU); c.fill();
    c.strokeStyle = f(base); c.lineWidth = 25; c.beginPath(); c.moveTo(-8, -60); c.lineTo(-20, -86); c.stroke();
    c.save(); c.translate(-24, -96); c.fillStyle = f('#ffe9b0'); for (const x of [4, 16]) { c.beginPath(); c.moveTo(x - 4, -14); c.lineTo(x + 12, -34); c.lineTo(x + 8, -8); c.fill(); }
    c.fillStyle = f(dark); c.beginPath(); c.roundRect(-34, 2 + open * 8, 40, 12, 6); c.fill(); c.fillStyle = f(base); c.beginPath(); c.roundRect(-40, -18, 62, 27, 13); c.fill(); if (open) dot(-30, 9, 7, '#ffcf3d'); eye(-8, -7, 5); dot(-33, -8, 2.6, dark); c.restore();
  } else {
    const big = e.k === 'king' ? 1.12 : 1, air = a > 0.26 && a < 0.95 && styleOf(e) === 'jump' ? 1 : 0, sq = (wait ? br * 0.05 : 0) + wind * 0.24 - air * 0.13 + (hurt ? 0.16 : 0); c.scale(big * (1 + sq), big * (1 - sq));
    if (e.k === 'fire') { c.fillStyle = f('#ffd34e'); c.beginPath(); c.moveTo(-30, -44); for (let k = 0; k < 4; k++) { const x = -22 + k * 15; c.quadraticCurveTo(x - 3, -92 - Math.sin(t / 90 + k * 2) * 9 - (k % 2) * 16, x + 7, -62); } c.lineTo(30, -44); c.fill(); }
    c.fillStyle = f(dark); c.beginPath(); c.ellipse(0, -9, 43, 12, 0, 0, TAU); c.fill(); c.fillStyle = f(base); c.beginPath(); c.moveTo(-42, -10); c.bezierCurveTo(-42, -44, -22, -66, 0, -66); c.bezierCurveTo(22, -66, 42, -44, 42, -10); c.quadraticCurveTo(0, 5, -42, -10); c.fill();
    c.fillStyle = flash ? '#fff' : 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(15, -49, 9, 5, 0.6, 0, TAU); c.fill(); eye(-22, -32); eye(2, -32); c.strokeStyle = '#201d36'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); if (wait) c.arc(-10, -24, 6, 0.3, 2.8); else c.arc(-10, -17, 6, 3.4, 6); c.stroke(); dot(-31, -23, 4.5, 'rgba(255,120,130,.6)'); dot(12, -23, 4.5, 'rgba(255,120,130,.6)');
  }
  c.restore();
}
export const FOE_H = { slime: 68, king: 78, fire: 88, bat: 92, golem: 108, dragon: 132 };
