// 🐍 にょろにょろ: ゆびの ほうへ すすむ。たべると ながく なる。だれかの からだに ぶつかると しっぽが くだものに なって こぼれる
// 0: はらっぱ / 1: いわの にわ / 2: よる（にげる かえるが いる）
Party.add((() => {
  const { TAU, clamp, emo, dot, oval, rr, Art, dist } = Party;
  const X0 = 40, Y0 = 100, X1 = 1160, Y1 = 672, FR = ['🍎', '🍊', '🍇', '🍓', '🍌', '🐸'], GAP = 9;
  const ROCK = [[[300, 280, 52], [900, 280, 52], [600, 400, 70], [300, 540, 46], [900, 540, 46]], [[430, 330, 46], [770, 330, 46], [430, 500, 46], [770, 500, 46]]];
  return {
    emoji: '🐍', hint: 'drag', time: 55, goal: 25, pl: 'x~ y~ a@100 ln st-50', lists: { F: 'id x y k' }, lead: 2,
    init(S) {
      S.v = S.r % 3; S.K = S.v === 1 ? ROCK[Math.floor(S.rng() * 2)] : []; const w = [[150, 220, 0], [1050, 560, Math.PI], [1050, 220, Math.PI], [150, 560, 0], [600, 170, Math.PI / 2], [600, 620, -Math.PI / 2]]; S.P.forEach((p, i) => { [p.x, p.y, p.a] = w[i]; p.ln = 10; p.st = 0; p.iv = 1.5; p.tr = []; for (let k = 0; k < 10; k++) p.tr.push([p.x - Math.cos(p.a) * k * GAP, p.y - Math.sin(p.a) * k * GAP]); p.score = 0; }); S.F = []; for (let i = 0; i < 12; i++) this.fruit(S, S.rng);
    },
    fruit(S, R, x, y) { let k = Math.floor(R() * 5), t = 0; if (x === undefined) { if (S.v === 2 && R() < 0.22) k = 5; do { x = X0 + 50 + R() * (X1 - X0 - 100); y = Y0 + 40 + R() * (Y1 - Y0 - 80); } while (t++ < 20 && S.K.some(o => Math.hypot(o[0] - x, o[1] - y) < o[2] + 30)); } S.F.push({ id: S.uid(), x, y, k, h: 0 }); },
    grow(p) { // からだは あたまの とおった あと（どの がめんでも じぶんで つくる）
      if (!p.tr) p.tr = []; const h = p.tr[0]; if (!h || Math.hypot(p.x - h[0], p.y - h[1]) > 150) { p.tr = [[p.x, p.y]]; return; } let d = Math.hypot(p.x - h[0], p.y - h[1]), x = h[0], y = h[1]; const ux = (p.x - x) / (d || 1), uy = (p.y - y) / (d || 1); while (d >= GAP) { x += ux * GAP; y += uy * GAP; p.tr.unshift([x, y]); d -= GAP; } while (p.tr.length > p.ln) p.tr.pop();
    },
    anim(S) { if (!S.host) for (const p of S.P) this.grow(p); },
    head(S, p, dt) {
        if (p.in.d || p.go) { const dx = p.in.x - p.x, dy = p.in.y - p.y; if (Math.hypot(dx, dy) > 26) { let q = (Math.atan2(dy, dx) - p.a) % TAU; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; p.a += clamp(q, -4.6 * dt, 4.6 * dt); } else p.go = 0; }
        const v = p.cpu ? 158 + S.skill * 26 : 188; p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt; if (p.x < X0 + 16 || p.x > X1 - 16) { p.a = Math.PI - p.a; p.go = 0; } if (p.y < Y0 + 16 || p.y > Y1 - 16) { p.a = -p.a; p.go = 0; } p.x = clamp(p.x, X0 + 16, X1 - 16); p.y = clamp(p.y, Y0 + 16, Y1 - 16); for (const o of S.K) if (Party.outCircle(p, { x: o[0], y: o[1] }, o[2] + 17)) { const n = Math.atan2(p.y - o[1], p.x - o[0]); let q = (p.a - n) % TAU; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; if (Math.abs(q) > Math.PI / 2) p.a = n + Math.sign(q) * Math.PI / 2; }
    },
    own: {
      fix: { x: 5, y: 5, a: 0.12 }, on: (S, p) => !(p._st > 0), init(S, M, p) { M.x = p._x; M.y = p._y; M.a = p._a; for (const f of ['x', 'y']) M.off[f] = Math.abs(p[f] - M[f]) < 90 ? p[f] - M[f] : 0; },
      step(S, M, dt, p) { Party.G.head(S, M, dt); for (const f of S.F) if (!Party.hid(S, f.id) && Math.hypot(f.x - M.x, f.y - M.y) < 36) { Party.hide(S, f.id); S.ev('eat', f.x, f.y, p.i + 1); } },
    },
    after(S) { S.F = S.F.filter(f => !Party.hid(S, f.id)); },
    step(S, dt) {
      for (const p of S.P) {
        if (p.iv > 0) p.iv -= dt; if (p.st > 0) { p.st -= dt; continue; } this.head(S, p, dt);
        this.grow(p); for (const f of S.F) if (!f.g && Math.hypot(f.x - p.x, f.y - p.y) < 36) { f.g = 1; p.ln = Math.min(80, p.ln + (f.k === 5 ? 6 : 2)); S.ev('eat', f.x, f.y, p.i + 1); }
      }
      for (const p of S.P) { if (p.st > 0 || p.iv > 0) continue; for (const q of S.P) { if (q === p || q.iv > 0) continue; for (let k = 2; k < q.tr.length; k += 2) if (Math.hypot(q.tr[k][0] - p.x, q.tr[k][1] - p.y) < 24) { this.crash(S, p); S.ev('heart', q.x, q.y - 30); break; } if (p.st > 0) break; } }
      S.F = S.F.filter(f => !f.g); while (S.F.length < 12) this.fruit(S, Math.random); for (const f of S.F) if (f.k === 5) { f.h -= dt; if (f.h <= 0) { f.h = 0.8 + Math.random(); const n = S.P.slice().sort((a, b) => dist(a, f) - dist(b, f))[0], a = dist(n, f) < 170 ? Math.atan2(f.y - n.y, f.x - n.x) : Math.random() * TAU; f.x = clamp(f.x + Math.cos(a) * 62, X0 + 30, X1 - 30); f.y = clamp(f.y + Math.sin(a) * 62, Y0 + 30, Y1 - 30); } } for (const p of S.P) p.score = Math.floor((p.ln - 10) / 2);
    },
    crash(S, p) { const lose = Math.floor(Math.max(0, p.ln - 10) * 0.45 / 2) * 2, T = p.tr.slice(Math.max(0, p.tr.length - lose)); for (let k = 0; k < T.length && S.F.length < 34; k += 4) this.fruit(S, Math.random, T[k][0], T[k][1]); p.ln = Math.max(10, p.ln - lose); p.tr.length = Math.min(p.tr.length, p.ln); p.st = 1; p.iv = 2.8; p.a += Math.PI; p.go = 0; S.ev('hit', p.x, p.y); S.ev('bad', p.x, p.y); },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.14 + (1 - S.skill) * 0.2; const f = S.F.slice().sort((a, b) => dist(a, p) - (a.k === 5 ? 90 : 0) - dist(b, p) + (b.k === 5 ? 90 : 0))[p.i % 2 && S.F.length > 3 ? 1 : 0]; let best = null; const ta = f ? Math.atan2(f.y - p.y, f.x - p.x) : p.a;
      for (let k = -4; k <= 4; k++) { const a = p.a + k * 0.42; let q = Math.abs((ta - a) % TAU); if (q > Math.PI) q = TAU - q; let s = q; for (const d of [36, 72, 112]) { const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (x < X0 + 20 || x > X1 - 20 || y < Y0 + 20 || y > Y1 - 20) s += 2; for (const o of S.K) if (Math.hypot(o[0] - x, o[1] - y) < o[2] + 22) s += 2; for (const e of S.P) if (e !== p) for (let j = 0; j < e.tr.length; j += 3) if (Math.hypot(e.tr[j][0] - x, e.tr[j][1] - y) < 32) { s += (4 - d / 40) * (0.5 + S.skill); break; } } if (!best || s < best.s) best = { s, a }; } p.in.x = p.x + Math.cos(best.a) * 130; p.in.y = p.y + Math.sin(best.a) * 130; p.in.d = 1;
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#78c653', '#5db045'], ['#e0b878', '#cf9f5d'], ['#1f2d55', '#26406b']][S.v]); Art.tufts(c, R, 150, ['rgba(30,100,30,.4)', 'rgba(130,80,30,.35)', 'rgba(130,170,255,.3)'][S.v]); c.fillStyle = 'rgba(0,0,0,.15)'; rr(c, X0 - 10, Y0 - 2, X1 - X0 + 20, Y1 - Y0 + 14, 34); c.fill(); c.fillStyle = ['#a7e07a', '#f5dca6', '#34548a'][S.v]; rr(c, X0 - 8, Y0 - 8, X1 - X0 + 16, Y1 - Y0 + 16, 34); c.fill(); c.save(); c.clip(); for (let y = 0; y < 11; y++) for (let x = 0; x < 20; x++) if ((x + y) % 2) { c.fillStyle = ['rgba(255,255,255,.16)', 'rgba(255,255,255,.22)', 'rgba(255,255,255,.05)'][S.v]; c.fillRect(X0 - 8 + x * 57, Y0 - 8 + y * 57, 57, 57); } Art.tufts(c, R, 60, 'rgba(0,60,0,.15)'); c.restore(); c.strokeStyle = ['#fff', '#fff3d6', '#8fb4ff'][S.v]; c.lineWidth = 7; rr(c, X0 - 8, Y0 - 8, X1 - X0 + 16, Y1 - Y0 + 16, 34); c.stroke(); if (S.v === 2) for (let i = 0; i < 40; i++) dot(c, V.x0 + R() * 1400, V.y0 + R() * 700, 2 + R() * 3, 'rgba(255,245,150,.5)');
      for (const [x, y, r] of S.K) { oval(c, x + 6, y + 10, r * 1.05, r * 0.95, 'rgba(0,0,0,.2)'); dot(c, x, y, r, '#8c8f99'); dot(c, x - r * 0.15, y - r * 0.2, r * 0.75, '#a9acb5'); dot(c, x - r * 0.3, y - r * 0.4, r * 0.3, '#c8cbd2'); emo(c, '🌿', x + r * 0.6, y + r * 0.6, 34); }
    },
    draw(c, S, now, me) {
      for (const f of S.F) { const b = Math.sin(now / 250 + f.id) * 3; oval(c, f.x, f.y + 17, 15, 5, 'rgba(0,0,0,.2)'); emo(c, FR[f.k], f.x, f.y + b, f.k === 5 ? 46 : 36); }
      for (const p of S.P.slice().sort((a, b) => a.y - b.y)) {
        if (!p.tr) continue; const T = p.tr, n = T.length; c.globalAlpha = p.iv > 0 && p.st <= 0 && S.ph === 'play' ? 0.65 : 1; const wd = (k) => 15 * (k > n - 7 ? 0.35 + 0.65 * (n - k) / 7 : 1); for (let k = n - 1; k >= 0; k--) dot(c, T[k][0] + 3, T[k][1] + 9, wd(k), 'rgba(0,0,0,.1)'); for (let k = n - 1; k >= 0; k--) dot(c, T[k][0], T[k][1], wd(k) + 2.5, p.d); for (let k = n - 1; k >= 0; k--) dot(c, T[k][0], T[k][1], wd(k), Math.floor(k / 3) % 2 ? p.c : '#fff6dd'); for (let k = n - 1; k >= 0; k -= 1) if (Math.floor(k / 3) % 2 === 0) dot(c, T[k][0], T[k][1], wd(k) * 0.62, p.c);
        const tx = Math.cos(p.a), ty = Math.sin(p.a); if (Math.sin(now / 130 + p.i) > 0.4) { c.strokeStyle = '#ff4a6a'; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x + tx * 20, p.y + ty * 20); c.lineTo(p.x + tx * 36, p.y + ty * 36); c.stroke(); } dot(c, p.x, p.y, 25, p.d); dot(c, p.x, p.y, 22, p.c); emo(c, p.av, p.x, p.y - 2, 42); if (p.st > 0) for (let k = 0; k < 3; k++) emo(c, '💫', p.x + Math.cos(now / 200 + k * 2.1) * 30, p.y - 26 + Math.sin(now / 200 + k * 2.1) * 8, 22); c.globalAlpha = 1; if (p === me) Party.arrow(c, p, p.x, p.y - 36);
      }
    },
  };
})());
