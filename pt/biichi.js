// 🏐 ビーチバレー: ゆびの ほうへ はしる。ボールに さわると かってに うつ。タップで ジャンプして さわると スパイク！
// ぐうすうの ラウンドは ひとどうし なかま、きすうは たたかう。0: うみべ / 1: ボール 2つ / 2: つき（ふわふわ）
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const GY = 590, NET = 190, NX = 600, TO = 3;
  const gv = (S) => S.v === 2 ? 260 : 435, pg = (S) => S.v === 2 ? 760 : 1500, side = (p, x) => p.tm ? clamp(x, NX + 36, 1140) : clamp(x, 60, NX - 36), sg = (S, b) => b.tm < 0 ? 170 : gv(S);
  const landX = (S, b) => { const g = sg(S, b), h = GY - 30 - b.y, t = (-b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * g * h))) / g; return [clamp(b.x + b.vx * t, 60, 1140), t]; };
  return {
    emoji: '🏐', hint: 'drag', time: 90, goal: TO, pl: 'x~ y~ tm vx vy hc100', net: 'a b sv', lists: { B: 'id x~ y~ r@50 vx vy n h tm hold100' },
    init(S) {
      S.v = S.r % 3; S.a = S.b = 0; S.B = []; let hu = 0; const cnt = [0, 0], cap = Math.ceil(S.n / 2); S.P.forEach((p, i) => { p.tm = -1; }); const H = S.P.filter(p => !p.cpu), C = S.P.filter(p => p.cpu); H.forEach((p, i) => { p.tm = S.r % 2 ? i % 2 : cnt[0] < cap ? 0 : 1; cnt[p.tm]++; }); C.forEach(p => { p.tm = cnt[0] <= cnt[1] ? 0 : 1; cnt[p.tm]++; });
      for (const k of [0, 1]) S.P.filter(p => p.tm === k).forEach((p, i, A) => { p.sl = i; p.hx = k ? 1200 - (170 + (i + 0.5) / A.length * 360) : 170 + (i + 0.5) / A.length * 360; p.x = p.hx; }); S.P.forEach(p => { p.y = GY; p.vy = 0; p.vx = 0; p.hc = 0; }); S.sv = 0; S.wt = 0.4; this.serve(S, 0); if (S.v === 1) S.w2 = 5;
    },
    serve(S, side) { S.B.push({ id: S.uid(), x: side ? 900 : 300, y: 200, vx: 0, vy: -100, r: 0, w: 40, n: 0, h: 0, tm: -1, hold: 0.9 }); },
    tap(S, p) { if (p.y >= GY - 1) { p.vy = S.v === 2 ? -520 : -660; S.ev('jump', p.x, p.y, p.i + 1); } },
    localTap(S, p) { const M = S.M; if (!S.host && M && M.y >= GY - 1) { M.vy = S.v === 2 ? -520 : -660; Party.early('jump', M.x, M.y, p.i + 1); } },
    shoot(S, b, tx, T) { const g = gv(S), y1 = GY - 40; for (let k = 0; k < 30; k++) { b.vx = (tx - b.x) / T; b.vy = (y1 - b.y - 0.5 * g * T * T) / T; if ((b.x < NX) === (tx < NX)) break; const t = (NX - b.x) / b.vx, y = b.y + b.vy * t + 0.5 * g * t * t; if (y < GY - NET - 42) break; T += 0.06; } },
    // ひとり ぶんの うごき（子も ゲストの さきよみも おなじ けいさん）
    run(S, p, dt) {
      if (p.hc > 0) p.hc -= dt; const on = p.in.d || p.go, dx = p.in.x - p.x, v = p.cpu ? 155 + S.skill * 95 : 370; if (!p.in.d && Math.abs(dx) < 8) p.go = 0; const w = on && Math.abs(dx) > 6 ? Math.sign(dx) * Math.min(v, Math.abs(dx) * 7) : 0; p.vx += (w - p.vx) * Math.min(1, dt * 12); p.x += p.vx * dt; p.x = side(p, p.x);
      p.vy += pg(S) * dt; p.y += p.vy * dt; if (p.y > GY) { p.y = GY; p.vy = 0; }
    },
    // ボール 1つ ぶん。うつ ほうこうは seed と うった かずで きまる（どの きかいでも おなじ ところへ とぶ）
    fly(S, b, dt, P, ev) {
      if (b.hold > 0) { b.hold -= dt; b.y = 200 + Math.sin(b.hold * 8) * 8; if (b.hold <= 0) b.vy = -30; return; } b.vy += sg(S, b) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vx * dt * 0.02; if (b.x < 40) { b.x = 40; b.vx = Math.abs(b.vx); } if (b.x > 1160) { b.x = 1160; b.vx = -Math.abs(b.vx); }
      if (Math.abs(b.x - NX) < 34 && b.y > GY - NET - 20) { if (b.y < GY - NET && b.vy > 0) { b.vy = -Math.abs(b.vy) * 0.5; b.vx += (b.x < NX ? -1 : 1) * 60; } else { b.x = NX + (b.x < NX ? -34 : 34); b.vx = -b.vx * 0.4; } }
      for (const p of P) { if (p.hc > 0) continue; const d = Math.hypot(b.x - p.x, b.y - (p.y - 52)); if (d > 72 || (b.vy < -60 && b.tm === p.tm)) continue;
        p.hc = 0.4; const R = Party.mulberry(S.seed * 7919 + b.id * 613 + b.h), air = p.y < GY - 26, k = p.tm, n = b.tm === k ? b.n + 1 : 1; b.h++; b.tm = k; b.n = n; const far = k ? [90, 520] : [680, 1110], mate = P.filter(q => q.tm === k && q !== p)[0], slow = S.v === 2 ? 1.62 : 1.25;
        if (air) { const o = P.filter(q => q.tm !== k), near = (x) => Math.min(...o.map(q => Math.abs(q.x - x))), xs = [0.08, 0.3, 0.55, 0.8, 0.96].map(u => far[0] + (far[1] - far[0]) * u), tx = xs.sort((a, c) => near(c) - near(a))[Math.floor(R() * (p.cpu ? 3 : 2))]; this.shoot(S, b, tx, (p.cpu ? 1.05 : 0.85) * slow); ev('hit', b.x, b.y, p.i + 1); ev('whoosh', b.x, b.y, p.i + 1); } else if (n === 1 && mate && Math.abs(mate.x - p.x) > 60 && R() < 0.6) { this.shoot(S, b, clamp(mate.x + (k ? -40 : 40), k ? 680 : 90, k ? 1110 : 520), 1.45 * slow); ev('pop', b.x, b.y, p.i + 1); } else { this.shoot(S, b, far[0] + R() * (far[1] - far[0]), 1.75 * slow); ev('pop', b.x, b.y, p.i + 1); } }
    },
    step(S, dt) {
      if (S.v === 1 && S.w2 > 0) { S.w2 -= dt; if (S.w2 <= 0) this.serve(S, 1); }
      for (const p of S.P) this.run(S, p, dt);
      for (const k of [0, 1]) { const A = S.P.filter(p => p.tm === k); for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const d = A[j].x - A[i].x, o = 44 - Math.abs(d); if (o > 0 && Math.abs(A[i].y - A[j].y) < 60) { const s = d >= 0 ? 1 : -1; A[i].x -= s * o / 2; A[j].x += s * o / 2; } } }
      for (const b of S.B) {
        this.fly(S, b, dt, S.P, S.ev);
        if (b.y > GY - 24) { const w = b.x < NX ? 1 : 0; if (w) S.b++; else S.a++; for (const p of S.P) p.score = p.tm ? S.b : S.a; S.ev('poof', b.x, GY - 10); S.ev('coin', w ? 900 : 300, 250); S.ev('drum', b.x, GY); b.g = 1; if (S.a >= TO || S.b >= TO) S.fin = 0.9; else S.q = (S.q || []).concat([[1.1, w ? 0 : 1]]); }
      }
      S.B = S.B.filter(b => !b.g); if (S.q) { for (const q of S.q) q[0] -= dt; for (const q of S.q) if (q[0] <= 0) this.serve(S, q[1]); S.q = S.q.filter(q => q[0] > 0); } if (S.fin) { S.B = []; S.q = null; S.fin -= dt; if (S.fin <= 0) S.done = true; }
    },
    // ---- ゲストの さきよみ ----
    // じぶんは ゆびの とおりに すぐ うごかす。ボールと ほかの 人は L びょう（おうふくの じかん）さきを みせる → じぶんの がめんで さわれば、子の けいさんでも さわれる
    guest(S, dt, me, L) {
      const now = performance.now() / 1000, quiet = () => {}; let M = S.M;
      if (!M) { M = S.M = { i: me.i, x: me._x, y: me._y, vx: 0, vy: 0, hc: 0, cpu: 0, ox: 0 }; S.H = []; S.gb = new Map(); S.gs = 0; }
      M.in = me.in; M.go = me.go; M.tm = me.tm; this.run(S, M, dt); me.go = M.go; S.H.push({ t: now, x: M.x, y: M.y }); while (S.H.length > 90) S.H.shift();
      const was = (t) => { const H = S.H; let i = H.length - 1; while (i > 0 && H[i].t > t) i--; return H[i]; };
      const at = (p, t) => { const x = side(p, p._x + p.vx * (1 - Math.exp(-t * 4)) / 4), y = Math.min(GY, p._y + p.vy * t + 0.5 * pg(S) * t * t); return [x, p._y >= GY - 1 && p.vy >= 0 ? GY : y]; };
      if (S.gs !== S.sn) { S.gs = S.sn;
        const e = me._x - was(now - L).x, c = Math.abs(e) > 220 ? e : Math.abs(e) > 5 ? e * 0.25 : 0; if (c) { const x = side(M, M.x + c), q = x - M.x; M.x = x; M.ox -= q; for (const h of S.H) h.x += q; }
        S.gp = S.P.map(p => ({ i: p.i, tm: p.tm, cpu: p.cpu, p, hc: p.hc, x: 0, y: 0 })); const gb = new Map(), G = S.B.map(b => ({ id: b.id, x: b._x, y: b._y, vx: b.vx, vy: b.vy, n: b.n, h: b.h, tm: b.tm, hold: b.hold, r: 0, ox: 0, oy: 0 })), N = Math.max(1, Math.round(L * 60)), d = L / N;
        for (let k = 1; k <= N; k++) { for (const q of S.gp) { if (q.hc > 0) q.hc -= d; if (q.p === me) { const h = was(now - L + k * d); q.x = h.x; q.y = h.y; } else [q.x, q.y] = at(q.p, k * d); } for (const g of G) if (g.y < GY - 24) this.fly(S, g, d, S.gp, quiet); }
        for (const g of G) { const o = S.gb.get(g.id); if (o) { g.ox = o.x + o.ox - g.x; g.oy = o.y + o.oy - g.y; } gb.set(g.id, g); } S.gb = gb;
      }
      const age = now - S.snA, f = Math.exp(-dt * 11); M.ox *= f;
      for (const q of S.gp) { const p = q.p; if (q.hc > 0) q.hc -= dt; if (p === me) { q.x = M.x; q.y = M.y; p.x = M.x + M.ox; p.y = M.y; continue; } [q.x, q.y] = at(p, Math.min(0.7, L + age)); if (p.qx === undefined) { p.qx = p.x; p.qy = p.y; } const k = 1 - Math.exp(-dt * 14); p.qx += (q.x - p.qx) * k; p.qy += (q.y - p.qy) * Math.min(1, k * 1.6); p.x = p.qx; p.y = p.qy; }
      for (const b of S.B) { const g = S.gb.get(b.id); if (!g) continue; if (g.y < GY - 24) this.fly(S, g, dt, S.gp, Party.early); g.y = Math.min(g.y, GY - 24); g.ox *= f; g.oy *= f; b.x = g.x + g.ox; b.y = g.y + g.oy; }
    },
    value: (S, p) => p.tm ? S.b : S.a,
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.1 + (1 - S.skill) * 0.22; let b = null, bt = 9, bx = 0; for (const q of S.B) { if (q.hold > 0) { if ((q.x > NX ? 1 : 0) === p.tm && bt === 9) { b = q; bx = q.x; bt = 2; } continue; } const [x, t] = landX(S, q); if ((x > NX ? 1 : 0) === p.tm && t < bt) { bt = t; b = q; bx = x; } }
      if (!b) { p.in.x = p.hx; p.in.d = 1; return; } const M = S.P.filter(q => q.tm === p.tm), mineB = M.every(q => q === p || Math.abs(q.x - bx) >= Math.abs(p.x - bx) - 1) || M.some(q => q !== p && !q.cpu && p.cpu && Math.abs(p.x - bx) < 90); if (p.eb !== b.id + b.n * 7 + b.tm * 50) { p.eb = b.id + b.n * 7 + b.tm * 50; p.er = (Math.random() + Math.random() - 1) * (b.tm < 0 ? 40 : b.tm === p.tm ? 95 : (230 - S.skill * 150) * (S.v === 2 ? 1.5 : 1) * (0.5 + S.n * 0.125)); } p.in.x = mineB ? bx + p.er : p.hx + (bx - p.hx) * 0.15; p.in.d = 1;
      if (mineB && !b.hold && p.y >= GY - 1 && b.vy > 0 && Math.abs(b.x - p.x) < 90 && b.y > GY - 330 && b.y < GY - 190 && Math.random() < 0.1 + S.skill * 0.35) this.tap(S, p);
    },
    bg(c, S, R) {
      const V = Party.V, m = S.v === 2; Art.sky(c, ...[['#4fc1f2', '#c9f1ff'], ['#ff9f6b', '#ffe3b0'], ['#0f1434', '#2c2f66']][S.v]); if (m) { for (let i = 0; i < 90; i++) dot(c, V.x0 + R() * 1400, R() * 440, 1 + R() * 2, '#fff'); emo(c, '🌍', 960, 190, 150); } else { emo(c, '☀️', 170, 170, 110); for (let i = 0; i < 4; i++) Art.cloud(c, 330 + i * 250, 130 + R() * 70, 0.8 + R() * 0.4, 0.9); c.fillStyle = S.v ? '#c8708a' : '#2fa0dc'; c.fillRect(V.x0, 390, 3000, 110); for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(V.x0 + R() * 1400, 400 + R() * 80, 30 + R() * 40, 3); } emo(c, '⛵', 780, 400, 70); }
      Art.hills(c, 486, m ? '#8d90a8' : '#f2d893', 5, 1); c.fillStyle = m ? '#b4b7cc' : '#ffe9b0'; c.beginPath(); c.moveTo(120, 548); c.lineTo(1080, 548); c.lineTo(1170, 640); c.lineTo(30, 640); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(120, 548); c.lineTo(1080, 548); c.lineTo(1170, 640); c.lineTo(30, 640); c.closePath(); c.stroke(); for (let i = 0; i < 80; i++) dot(c, V.x0 + R() * 1400, 500 + R() * 220, 1.5 + R() * 3, m ? 'rgba(70,70,110,.3)' : 'rgba(190,150,80,.35)'); if (m) for (let i = 0; i < 7; i++) oval(c, 60 + i * 180, 520 + (i % 2) * 140, 40, 12, 'rgba(70,70,110,.25)'); else { emo(c, '🌴', 70, 430, 170); emo(c, '🌴', 1130, 430, 170); emo(c, '🍉', 90, 670, 50); emo(c, '🐚', 1110, 672, 40); emo(c, '🦀', 640, 676, 40); }
    },
    draw(c, S, now, me) {
      for (const k of [0, 1]) { const x = k ? 900 : 300, s = k ? S.b : S.a, P = S.P.filter(p => p.tm === k); for (let i = 0; i < TO; i++) { dot(c, x + (i - (TO - 1) / 2) * 46, 104, 18, 'rgba(255,255,255,.5)'); if (i < s) dot(c, x + (i - (TO - 1) / 2) * 46, 104, 15, k ? '#3f8cff' : '#ff5a5a'); } c.fillStyle = k ? 'rgba(63,140,255,.2)' : 'rgba(255,90,90,.2)'; c.beginPath(); if (k) { c.moveTo(600, 548); c.lineTo(1080, 548); c.lineTo(1170, 640); c.lineTo(600, 640); } else { c.moveTo(120, 548); c.lineTo(600, 548); c.lineTo(600, 640); c.lineTo(30, 640); } c.fill(); }
      for (const b of S.B) { const u = clamp(1 - (GY - b.y) / 620, 0.25, 1); oval(c, b.x, GY + 6, 34 * u, 10 * u, 'rgba(0,0,0,.28)'); if (me && (b.x > NX ? 1 : 0) === me.tm) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); c.ellipse(b.x, GY + 6, 46, 15, 0, 0, TAU); c.stroke(); } }
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(594, 600, 46, 8); c.fillStyle = '#b98046'; c.fillRect(592, GY - NET - 14, 10, NET + 4); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 7; i++) { c.moveTo(597, GY - NET + i * 14); c.lineTo(618, GY - NET + 24 + i * 14); } for (let i = 0; i <= 3; i++) { c.moveTo(597 + i * 7, GY - NET + i * 8); c.lineTo(597 + i * 7, GY - NET + 98 + i * 8); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.moveTo(595, GY - NET); c.lineTo(620, GY - NET + 26); c.stroke(); c.fillStyle = '#d79a5b'; c.fillRect(614, GY - NET + 10, 12, NET + 40);
      for (const p of S.P) { const z = GY - p.y; c.save(); if (p.tm >= 0) oval(c, p.x, GY + 8, 34, 11, p.tm ? 'rgba(63,140,255,.65)' : 'rgba(255,90,90,.65)'); c.restore(); kid(c, p, p.x, GY + 8, { z, s: 1.25, me: p === me, arms: z > 16 || S.B.some(b => Math.abs(b.x - p.x) < 110 && b.y < p.y - 60 && b.y > p.y - 260) ? 'up' : 0 }); }
      for (const b of S.B) { if (b.y < 60) emo(c, '👇', b.x, 110, 40); emo(c, S.v === 2 ? '🌟' : S.v === 1 && b.id % 2 === 0 ? '🍉' : '🏐', b.x, b.y, 66, b.r); if (b.hold > 0 || S.ph === 'intro') { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(b.x, b.y, 42 + Math.sin(now / 100) * 5, 0, TAU); c.stroke(); } }
    },
  };
})());
