// 🎳 ボウリング の がめん（あそぶ ときだけ よみこむ）。おした ほうへ ボールが ころがる。3かいせん、ピンの ならびが ちがう
import { TAU, box, dot, line, oval, poly } from './draw.js?v=10';
import { gifts } from './town-shoot.js?v=5';
import { pin } from './town-more.js?v=4';
const L0 = 6.2, BR = 0.2, PR = 0.105, SETS = [
  () => { const o = []; for (let v = 0; v < 4; v++) for (let u = 0; u <= v; u++) o.push([(u - v / 2) * 0.42, L0 + v * 0.38]); return o; }, // さんかく
  () => Array.from({ length: 10 }, (_, k) => [(k % 5 - 2) * 0.24, L0 + 0.2 + Math.floor(k / 5) * 0.5]), // よこに ならんで ゆらゆら
  () => Array.from({ length: 10 }, (_, k) => { const a = (k % 5) * TAU / 5; return [(k < 5 ? -0.56 : 0.56) + Math.cos(a) * 0.23, L0 + 0.55 + Math.sin(a) * 0.36]; }), // ふたつの まる
], NAMES = ['1かいせん', '2かいせん　ペンギンが ゆらゆら', '3かいせん　ふたつの まる'];
export function bowlGame({ sound, emoji, done }) {
  let set = -1, pins = [], ball = null, throws = 0, total = 0, last = 0, wait = 0, ended = 0, won = null, say = null, trail = 0; const got = [0, 0, 0], born = performance.now();
  const next = (t) => { set++; throws = 0; pins = SETS[set]().map(([x, d]) => ({ x, d, x0: x, vx: 0, vd: 0, down: 0 })); say = { s: NAMES[set], t }; }; next(born);
  const geo = (W, H) => { const h = Math.min(W * 0.46, H * 0.5), s = (d) => 1 / (1 + d * 0.16), n = Math.min(H * 0.86, H - 112), f = H * 0.2, sf = s(9); return { h, s, at: (x, d) => [W / 2 + x * h * s(d), f + (n - f) * ((s(d) - sf) / (1 - sf))] }; };
  const rest = (t) => Math.sin((t - born) / 900) * 0.55;
  function tap(px, py, W, H) {
    if (ball || ended || wait || py > H * 0.93) return; const g = geo(W, H), t = performance.now(), x = rest(t); let a = 0, b = 9; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; if (g.at(0, m)[1] > py) a = m; else b = m; }
    const d = Math.max(1.5, a), X = (px - W / 2) / (g.h * g.s(d)), k = Math.max(-0.3, Math.min(0.3, (X - x) / d)); ball = { x, d: 0, vx: 6.4 * k, vd: 6.4, roll: 0, t }; throws++; sound.tone(110, 0.5, 'sine', 0.16, 0, 90);
  }
  const fall = (p, vx, vd, t) => { if (!p.down) { p.down = t; sound.tone(620 + Math.random() * 420, 0.07, 'square', 0.05); sound.noise?.(0.05, 0.08, 2600); } p.vx += vx; p.vd += vd; };
  function sim(dt, t) {
    if (set === 1 && !pins.some((p) => p.down)) for (const p of pins) p.x = p.x0 + Math.sin((t - born) / 700) * 0.32;
    if (ball) { ball.x += ball.vx * dt; ball.d += ball.vd * dt; ball.roll += dt * 9; if (Math.abs(ball.x) > 1 - BR) { ball.x = Math.sign(ball.x) * (1 - BR); ball.vx *= -0.7; sound.tone(200, 0.08, 'sine', 0.1); }
      for (const p of pins) { if (p.gone) continue; const x = p.x - ball.x, d = p.d - ball.d, q = Math.hypot(x, d); if (q < BR + PR && q > 0) { const u = x / q, v = d / q, k = (ball.vx - p.vx) * u + (ball.vd - p.vd) * v; if (k > 0) { fall(p, u * k * 1.5, v * k * 1.5, t); ball.vx -= u * k * 0.16; ball.vd -= v * k * 0.12; } } } }
    for (const p of pins) { if (!p.down || p.gone) continue; p.x += p.vx * dt; p.d += p.vd * dt; const f = Math.exp(-dt * 2.6); p.vx *= f; p.vd *= f; if (Math.abs(p.x) > 1) { p.x = Math.sign(p.x); p.vx *= -0.6; } if (p.d > 9) { p.d = 9; p.vd *= -0.3; }
      for (const o of pins) { if (o === p || o.gone) continue; const x = o.x - p.x, d = o.d - p.d, q = Math.hypot(x, d); if (q < PR * (o.down ? 2 : 2.1) && q > 0) { const u = x / q, v = d / q, k = (p.vx - o.vx) * u + (p.vd - o.vd) * v; if (k > 0.5) { fall(o, u * k * 0.8, v * k * 0.8, t); p.vx -= u * k * 0.8; p.vd -= v * k * 0.8; } } } }
    if (ball && (ball.d > 9.2 || t - ball.t > 4000)) { ball = null; wait = t + 900; }
  }
  function settle(t) {
    wait = 0; const n = pins.filter((p) => p.down && !p.gone).length, up = pins.filter((p) => !p.down).length; for (const p of pins) if (p.down) p.gone = 1; got[set] += n; total += n;
    if (!up) { say = { s: throws === 1 ? 'ストライク！' : 'ぜんぶ たおした！', t, big: 1 }; sound.yay(); } else say = { s: n ? n + 'ほん！' : 'おしい！', t, big: 1 };
    if (!up || throws > 1) trail = t + 1300;
  }
  function stop() { if (!ended) { ended = performance.now(); ball = null; done(total); } }
  function paint(c, W, H, t, icon) {
    let dt = Math.min(0.1, (t - (last || t)) / 1000); last = t; if (!ended) { while (dt > 0) { sim(Math.min(dt, 0.008), t); dt -= 0.008; } if (wait && t > wait) settle(t); if (trail && t > trail) { trail = 0; if (set < 2) next(t); else stop(); } }
    const g = geo(W, H), { h, s, at } = g, u = Math.min(W, H) / 100, P = (col, ...q) => poly(c, col, ...q.flatMap(([x, d]) => at(x, d)));
    c.fillStyle = '#35467f'; c.fillRect(0, 0, W, H); for (let k = 0; k < 26; k++) dot(c, (k * 97.3 % 100) / 100 * W, (k * 37.7 % 62) / 100 * H, (k % 3 + 1) * 0.55 * u, RAIN[k % 5]);
    P('#2a3766', [-1.5, -1.9], [-1.5, 9], [1.5, 9], [1.5, -1.9]); P('#e9b87c', [-1.1, -1.9], [-1.1, 9], [1.1, 9], [1.1, -1.9]); for (let k = -5; k < 5; k++) if (k % 2) P('#f1c78f', [k * 0.22, -1.9], [k * 0.22, 9], [(k + 1) * 0.22, 9], [(k + 1) * 0.22, -1.9]);
    for (const q of [-1, 1]) P('#ff8fb8', [q * 1.1, -1.9], [q * 1.1, 9], [q * 1.24, 9], [q * 1.24, -1.9]); for (let k = -2; k < 3; k++) P('#b8713e', [k * 0.36 - 0.06, 2.4 - Math.abs(k) * 0.3], [k * 0.36, 2.9 - Math.abs(k) * 0.3], [k * 0.36 + 0.06, 2.4 - Math.abs(k) * 0.3]);
    const [bx, by] = at(-1.24, 9), [ex] = at(1.24, 9); box(c, bx, by - h * 0.44, ex - bx, h * 0.46, 0, '#1f2850'); box(c, bx - 2 * u, by - h * 0.56, ex - bx + 4 * u, h * 0.15, 2 * u, '#ee6f97'); for (let k = 0; k < 5; k++) star(c, bx + (ex - bx) * (k + 0.5) / 5, by - h * 0.485, h * 0.04, '#ffd23f');
    const L = pins.filter((p) => !p.gone || p.d < 9.1 && t < wait + 600).filter((p) => !p.gone).map((p) => [p.d, () => { const [x, y] = at(p.x, p.d), z = s(p.d) * h * 0.0092, f = p.down ? Math.min(1, (t - p.down) / 260) : 0; oval(c, x, y, 10 * z, 4 * z, 'rgba(70,35,10,.25)'); c.save(); c.translate(x, y); c.rotate(f * 1.5 * (p.vx < 0 || (p.vx === 0 && p.x < 0) ? -1 : 1)); if (set === 1) { emoji(c, '🐧', 0, -23 * z, 48 * z); } else pin(c, 0, 0, z, set ? '#4d96ff' : '#ee4458'); c.restore(); }]);
    const B = ball || (!ended && !wait && !trail ? { x: rest(t), d: 0, roll: 0, idle: 1 } : null); if (B) L.push([B.d, () => { const [x, y] = at(B.x, B.d), r = BR * h * s(B.d); oval(c, x, y + r * 0.1, r * 1.05, r * 0.35, 'rgba(70,35,10,.3)'); dot(c, x, y - r * 0.8, r, '#7a4fc0'); c.save(); c.beginPath(); c.arc(x, y - r * 0.8, r, 0, TAU); c.clip(); for (const [a, b] of [[-0.25, 0], [0.25, 0.1], [0, 0.45]]) { const q = B.roll + b; if (Math.cos(q) > -0.1) dot(c, x + a * r, y - r * 0.8 - Math.sin(q) * r * 0.8 - r * 0.2, r * 0.13, '#3c2468'); } c.restore(); oval(c, x - r * 0.35, y - r * 1.2, r * 0.28, r * 0.18, 'rgba(255,255,255,.55)', -0.6); if (B.idle) { const a = (t / 500) % 1; c.globalAlpha = 1 - a; poly(c, '#fff', x - r * 0.5, y - r * (2.2 + a), x + r * 0.5, y - r * (2.2 + a), x, y - r * (2.8 + a)); c.globalAlpha = 1; } }]);
    L.sort((a, b) => b[0] - a[0]); for (const q of L) q[1]();
    // てんすう
    const w = Math.min(15 * u, W / 8), y0 = H > W ? H * 0.115 : 2.5 * u; for (let k = 0; k < 3; k++) { const x = W / 2 + (k - 1) * (w + 2 * u); box(c, x - w / 2, y0, w, 11 * u, 2.5 * u, k === set ? '#ffd23f' : '#fff7e4'); word(c, k > set ? '−' : String(got[k]), x, y0 + 5.7 * u, 7 * u, '#6b4423'); }
    if (say && t - say.t < 1500) { const a = t - say.t, k = Math.min(1, a / 160), z = (say.big ? 12 : 6.6) * u; c.save(); c.translate(W / 2, H * 0.5); c.scale(k, k); c.globalAlpha = Math.min(1, (1500 - a) / 250); c.lineJoin = 'round'; c.lineWidth = z * 0.28; c.strokeStyle = '#c93a5e'; word(c, say.s, 0, 0, Math.min(z, W * 0.92 / say.s.length), '#fff', 1); c.restore(); if (say.s[0] === 'ス' || say.s[0] === 'ぜ') for (let j = 0; j < 24; j++) { const q = a / 1500, v = j * 2.399; dot(c, W / 2 + Math.cos(v) * q * W * 0.45, H * 0.5 + Math.sin(v) * q * H * 0.4 + q * q * H * 0.2, 1.4 * u, RAIN[j % 5]); } }
    if (won) gifts(c, W, H, t, { u }, icon, won, sound, won.n + 'ほん たおした！');
  }
  return { kind: 'bowl', tap, paint, stop, prize(r) { won = { ...r, t: performance.now(), seen: 0 }; }, get hits() { return total; }, get over() { return !!ended; }, get won() { return won; }, get state() { return { set, throws, total, up: pins.filter((p) => !p.down).map((p) => p.x), ready: !ball && !wait && !trail && !ended }; }, geo, rest };
}
const RAIN = ['#ff8fb8', '#ffd23f', '#6bcb77', '#7fc4ff', '#ff9f45'];
const star = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < 10; k++) { const b = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } c.closePath(); c.fill(); };
const word = (c, s, x, y, z, col, edge) => { c.font = `900 ${z}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (edge) c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); c.textBaseline = 'alphabetic'; };
