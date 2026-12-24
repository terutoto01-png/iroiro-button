// 🎯 まとあて の がめん（がめん いっぱい）。まとは とけいで うごく。おした ところへ ボールが とぶ
import { TAU, box, dot, line, oval, poly } from './draw.js?v=10';
const FACE = ['🐸', '⭐', '🐷', '🍎', '🐥', '🎈', '🐻', '🍩'], RAIN = ['#ff6b6b', '#ff9f45', '#ffd23f', '#6bcb77', '#4d96ff', '#a77be0'], FLY = 340, BACK = 1500;
export function shootGame({ balls, sound, emoji, done }) {
  const born = performance.now(), down = new Map(), fly = [], pops = []; let left = balls, hits = 0, ended = 0, box_ = null;
  const geo = (W, H) => { const u = Math.min(W, H) / 100, r = Math.min(11.5 * u, W / 9), y0 = H * 0.25, gap = Math.min(H * 0.17, r * 2.7); return { u, r, gap, y0, rows: [y0, y0 + gap, y0 + gap * 2], step: r * 3 }; };
  const spots = (W, H, t) => { const g = geo(W, H), out = [], s = (t - born) / 1000; g.rows.forEach((y, v) => { const n = Math.ceil(W / g.step) + 2, all = n * g.step, dir = v % 2 ? -1 : 1; for (let k = 0; k < n; k++) { const x = ((k * g.step + dir * s * g.r * (0.75 + v * 0.18)) % all + all) % all - g.step; out.push({ id: v + ':' + k, v, k, x, y: y + Math.sin(s * 2 + k * 1.7) * g.r * 0.1 }); } }); return out; };
  function tap(x, y, W, H) { if (left <= 0 || y > H * 0.8) return; left--; fly.push({ x, y: Math.max(y, 10), t: performance.now() }); sound.tone(420, 0.16, 'triangle', 0.12, 0, 900); }
  function land(b, W, H, t) {
    const g = geo(W, H), q = spots(W, H, t).filter((s) => !(t - (down.get(s.id) ?? -1e9) < BACK)).map((s) => [Math.hypot(s.x - b.x, s.y - b.y), s]).sort((a, c) => a[0] - c[0])[0];
    if (q && q[0] < g.r * 1.5) { hits++; down.set(q[1].id, t); pops.push({ x: q[1].x, y: q[1].y, t, ok: 1 }); sound.tone(660, 0.08, 'square', 0.07); sound.tone(990, 0.14, 'square', 0.07, 0.07); } else { pops.push({ x: b.x, y: b.y, t }); sound.tone(150, 0.12, 'sine', 0.14); }
  }
  function stop() { if (!ended) { ended = performance.now(); left = 0; done(hits); } }
  function paint(c, W, H, t, icon) {
    const g = geo(W, H), { u, r } = g; for (let k = fly.length - 1; k >= 0; k--) if (t - fly[k].t >= FLY) { land(fly[k], W, H, t); fly.splice(k, 1); }
    if (!left && !fly.length && !ended && t - (pops.at(-1)?.t || 0) > 700) stop();
    c.fillStyle = '#8b5bb5'; c.fillRect(0, 0, W, H); const w = 11 * u; for (let k = 0; k * w < W; k++) if (k % 2) { c.fillStyle = '#9a6cc4'; c.fillRect(k * w, 0, w, H); }
    for (const [v, y] of g.rows.entries()) { const Y = y + r * 1.12; box(c, 0, Y, W, 2.6 * u, 0, '#7a4a2c'); box(c, 0, Y, W, 0.9 * u, 0, '#b98a62'); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, Y + 2.6 * u, W, u); }
    for (const s of spots(W, H, t)) { const a = t - (down.get(s.id) ?? -1e9), k = a < 200 ? 1 - a / 200 : a < BACK ? 0 : Math.min(1, (a - BACK) / 200); if (k <= 0 || s.x < -r * 2 || s.x > W + r * 2) continue; c.save(); c.translate(s.x, s.y + r * 1.12); c.scale(1, k); c.translate(0, -r * 1.12); box(c, -0.12 * r, r * 0.8, 0.24 * r, r * 0.4, 0, '#7a4a2c'); dot(c, 0, 0, r, '#fff'); dot(c, 0, 0, r * 0.93, RAIN[(s.k * 2 + s.v) % 6]); dot(c, 0, 0, r * 0.74, '#fffaf0'); emoji(c, FACE[(s.k * 3 + s.v * 2) % 8], 0, 0, r * 1.12); c.restore(); }
    // ひさし と カウンター
    const n = Math.max(6, Math.round(W / (13 * u))), aw = W / n; for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#fffaf2' : '#e8473f'; c.beginPath(); c.moveTo(k * aw, 0); c.lineTo((k + 1) * aw, 0); c.lineTo((k + 1) * aw, H * 0.075); c.arc((k + 0.5) * aw, H * 0.075, aw / 2, 0, Math.PI); c.fill(); }
    const cy = H * 0.8; box(c, 0, cy, W, H * 0.2 + 4, 0, '#c98f5e'); box(c, 0, cy, W, 2.4 * u, 0, '#e6b27c'); for (let k = 0; k * 16 * u < W; k++) line(c, 'rgba(110,65,30,.25)', 0.4 * u, k * 16 * u, cy + 3 * u, k * 16 * u, H);
    const bw = Math.min(5.6 * u, W / (balls + 3)); for (let k = 0; k < balls; k++) { const x = (W > H * 1.6 ? W * 0.2 : W / 2) + (k - (balls - 1) / 2) * bw, y = cy + 1.2 * u; if (k < left) { dot(c, x, y, bw * 0.4, '#fff'); dot(c, x + bw * 0.03, y + bw * 0.03, bw * 0.36, '#ffb03a'); dot(c, x - bw * 0.1, y - bw * 0.12, bw * 0.1, '#fff3d0'); } else dot(c, x, y + bw * 0.1, bw * 0.13, 'rgba(110,65,30,.35)'); }
    for (const b of fly) { const f = (t - b.t) / FLY, x = W / 2 + (b.x - W / 2) * f, y = H * 0.86 + (b.y - H * 0.86) * f - Math.sin(f * Math.PI) * H * 0.1, s = (4.8 - f * 2.4) * u; dot(c, x, y, s, '#fff'); dot(c, x, y, s * 0.88, '#ffb03a'); }
    for (let k = pops.length - 1; k >= 0; k--) { const p = pops[k], f = (t - p.t) / 620; if (f > 1) { if (k < pops.length - 1) pops.splice(k, 1); continue; } c.globalAlpha = 1 - f; if (p.ok) { for (let j = 0; j < 12; j++) { const a = j * TAU / 12, d = r * (0.5 + f * 1.7); dot(c, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d + f * f * r, r * 0.13, RAIN[j % 6]); } c.fillStyle = '#fff'; c.strokeStyle = '#e8473f'; c.lineWidth = u; c.lineJoin = 'round'; c.font = `900 ${r * 0.9}px system-ui, sans-serif`; c.textAlign = 'center'; c.strokeText('あたり！', p.x, p.y - f * r); c.fillText('あたり！', p.x, p.y - f * r); } else { c.strokeStyle = '#fff'; c.lineWidth = u * 0.6; c.beginPath(); c.arc(p.x, p.y, r * (0.2 + f * 0.7), 0, TAU); c.stroke(); } c.globalAlpha = 1; }
    if (box_) gifts(c, W, H, t, g, icon, box_, sound, box_.n + 'こ あたり！');
  }
  return { kind: 'shoot', tap, paint, stop, prize(r) { box_ = { ...r, t: performance.now(), seen: 0 }; }, get left() { return left; }, get hits() { return hits; }, get over() { return !!ended; }, get won() { return box_; }, spots };
}
export function gifts(c, W, H, t, g, icon, box_, sound, title) { // けいひんが 1こずつ とびだす
  const a = (t - box_.t) / 1000, { u } = g; c.fillStyle = `rgba(50,25,75,${Math.min(0.72, a * 2)})`; c.fillRect(0, 0, W, H); const N = box_.got.length, cols = Math.min(N, W > H ? 6 : 4), s = Math.min(W * 0.9 / cols, H * 0.6 / Math.ceil(N / cols), 24 * u), rows = Math.ceil(N / cols), y0 = H * 0.5 - rows * s / 2;
  c.font = `900 ${Math.min(9 * u, W / 13)}px system-ui, sans-serif`; c.textAlign = 'center'; c.fillStyle = '#ffe27a'; c.fillText(box_.n ? title : 'ざんねんしょう！', W / 2, y0 - 5 * u);
  box_.got.forEach((k, j) => { const f = Math.min(1, Math.max(0, (a - 0.25 - j * 0.16) * 4)); if (f <= 0) return; if (box_.seen <= j) { box_.seen = j + 1; sound.tone(520 + j * 60, 0.1, 'triangle', 0.14); if ((k === 'ykuma' || k === 'ypin')) sound.yay(); } const row = Math.floor(j / cols), inRow = Math.min(cols, N - row * cols), x = W / 2 + (j % cols - (inRow - 1) / 2) * s, y = y0 + (row + 0.5) * s, z = s * 0.9 * f * (1.6 - 0.6 * f); if ((k === 'ykuma' || k === 'ypin')) dot(c, x, y, z * (0.62 + Math.sin(t / 200) * 0.03), '#ffd23f'); box(c, x - z / 2, y - z / 2, z, z, z * 0.2, '#fffaf0'); icon(c, k, x - z * 0.36, y + z * 0.36, z * 0.72); });
}
