// 🦇 ぱたぱた どうくつ: タップで はばたく。はしらの すきまを くぐって くだものを たべよう。ぶつかると 2てん おとす
// どうくつは みんな おなじ。くだものは ひとりずつ べつに とれる（とりあいに ならないので おくれても ずれない）
// どの ステージも かいだん → じぐざぐ → トンネル（おなじ たかさが つづく）→ くだものの なみ（はしらなし）の じゅんに すすむ
// 0 どうくつ / 1 すきまが うえしたに うごく / 2 きらきら すいしょう: はやい
// 3 まっくら: じぶんの まわりしか みえない / 4 みずの なか: ふわふわ ゆっくり おちる。🐡 が うえしたに およぐ
Party.add((() => {
  const { clamp, emo, dot, oval, rr, Art } = Party;
  const TOPY = 92, BOT = 668, HW = 36, SP = [196, 190, 238, 172, 178], GR = [1240, 1240, 1240, 1240, 680], FV = [425, 425, 425, 425, 310];
  const gy = (S, g, t) => g.y + (S.v === 1 ? Math.sin(t * 1.3 + g.ph) * 72 : 0);
  return {
    emoji: '🦇', hint: 'tap', time: 46, lv: 5, goal: 34, pl: 'y~ vy iv-50', lead: 3,
    init(S) {
      S.v = S.r % 5; S.G = []; S.F = []; S.B = []; const L = SP[S.v] * 48 + 700, E = SP[S.v] * 37 + 500; let y = 380, n = 0, up = S.rng() < 0.5 ? 1 : -1; const lo = S.v === 1 ? 290 : 225, hi = S.v === 1 ? 470 : 535;
      for (let d = E; d < L; d += 58) S.F.push({ d, y: 380 + Math.sin((d - E) / (S.v === 4 ? 210 : 170)) * 165, k: Math.floor((d - E) / 58) % 7 === 6 ? 1 : 0 });
      for (let d = 900; d < E - 120; d += S.v === 2 ? 385 : 335, n++) { const q = d / E; if (q < 0.45) { y += up * S.rnd(70, 115); if (y < lo || y > hi) { up = -up; y = clamp(y, lo, hi); } } else if (q < 0.75) y = (n % 2 ? hi - 10 : lo + 10) + S.rnd(-30, 30); else if (y < 300 || y > 460) y = S.rnd(310, 450); if (S.v === 4 && n % 3 === 1) S.B.push({ d: d + 168, ph: S.rnd(0, 6) }); const g = { d, y, h: 262 - q * 56 + (S.v === 3 ? 22 : 0) + (S.v === 2 ? 8 : 0), ph: S.rnd(0, 6) }; S.G.push(g); S.F.push({ d, y: 0, g, k: 0 }); if (S.v === 4 && n % 3 === 1) continue; const m = S.rng(), y2 = S.rnd(160, 600); if (m < 0.34) S.F.push({ d: d + 168, y: S.rng() < 0.5 ? 135 : 625, k: 1 }); else for (let i = 0; i < 2; i++) S.F.push({ d: d + 130 + i * 62, y: y2, k: 0 }); }
      S.F.forEach((f, i) => { f.i = i; f.e = ['🍎', '🍌', '🍇', '🍓', '🍊'][i % 5]; }); S.P.forEach((p, i) => { p.x = 215 + i * 52; p.y = 360 + (i % 2) * 40; p.vy = -200; p.iv = 1; p.ate = new Set(); p.fl = 0; });
    },
    X: (S, t) => t * SP[S.v],
    fy: (S, f, t) => f.g ? gy(S, f.g, t) : f.y,
    flap(p, S) { p.vy = -FV[S.v]; p.fl = 0.22; },
    by: (b, t) => 380 + Math.sin(t * 1.25 + b.ph) * 200,
    // からだの うごきと あたりはんてい（てんすうは 子だけ）
    fly(S, p, dt) {
      const px = 215 + p.i * 52, w = this.X(S, S.t) + px; p.vy = Math.min(520, p.vy + GR[S.v] * dt); p.y += p.vy * dt; if (p.iv > 0) p.iv -= dt; if (p.fl > 0) p.fl -= dt; if (p.y < TOPY + 26) { p.y = TOPY + 26; p.vy = Math.max(0, p.vy); } if (p.y > BOT - 24) { p.y = BOT - 24; p.vy = -330; }
      for (const g of S.G) if (Math.abs(g.d - w) < HW + 17 && p.iv <= 0 && Math.abs(p.y - gy(S, g, S.t)) > g.h / 2 - 19) { p.iv = 1.6; p.vy = p.y > gy(S, g, S.t) ? -360 : 60; S.ev('hit', px, p.y); if (S.host) { if (p.score) S.ev('bad', px, p.y); p.score = Math.max(0, p.score - 2); } }
      for (const b of S.B) if (Math.abs(b.d - w) < 46 && p.iv <= 0 && Math.abs(this.by(b, S.t) - p.y) < 52) { p.iv = 1.6; p.vy = p.y > this.by(b, S.t) ? 120 : -300; S.ev('hit', px, p.y); if (S.host) { if (p.score) S.ev('bad', px, p.y); p.score = Math.max(0, p.score - 2); } }
      for (const f of S.F) if (Math.abs(f.d - w) < 30 && !p.ate.has(f.i) && Math.abs(this.fy(S, f, S.t) - p.y) < 48) { p.ate.add(f.i); S.ev(f.k ? 'star' : 'eat', px, p.y, f.k ? 0 : p.i + 1); if (S.host) p.score += f.k ? 3 : 1; }
    },
    // ゲストの タップは すこし ずれて とどくので、おした とき（tt）に はばたいた ことに する
    tap(S, p, x, y, tt) { const d = tt === undefined ? 0 : clamp(S.t - tt, -0.12, 0.2), v = p.vy; this.flap(p, S); p.y += (-FV[S.v] - v) * d; p.vy += GR[S.v] * d; if (p === Party.me()) Party.early('whoosh', p.x, p.y, 0); },
    own: {
      gain: 0.35, fix: { y: 9, vy: 50 }, init(S, M, p) { M.vy = p._vy || 0; M.y = p._y; M.iv = p._iv > 0 ? p._iv : 0; M.ate = p.ate; M.fl = 0; },
      tap(S, M) { Party.G.flap(M, S); S.ev('whoosh', M.x, M.y); }, step(S, M, dt) { Party.G.fly(S, M, dt); },
    },
    after(S, dt, p, M) { if (M) { p.iv = M.iv; p.fl = M.fl; } },
    step(S, dt) { for (const p of S.P) this.fly(S, p, dt); },
    bot(S, p) {
      const w = this.X(S, S.t) + p.x, g = S.G.find(q => q.d > w - HW - 30); if (p.bg !== g) { p.bg = g; p.be = (Math.random() + Math.random() - 1) * (1.2 - S.skill) * 130; } const f = S.F.find(q => q.d > w + 6 && !q.g); let ty = g ? gy(S, g, S.t + 0.2) : 380; if (f && (!g || f.d < g.d) && (f.k === 0 || (p.i + f.i) % 3 < 1 + S.skill)) ty = f.y; const b = S.B.find(b => b.d > w - 50 && b.d < w + 190); if (b) { const q = this.by(b, S.t + 0.5); ty = q > 380 ? 210 : 540; } ty += p.be || 0;
      if (p.y > ty + 34 && p.vy > -40) this.tap(S, p);
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#4a3f78', '#7a5a94'], ['#2f5f78', '#4f9a94'], ['#3a2a78', '#b05aa8'], ['#2b2740', '#4a4468'], ['#2a7fc0', '#7fd6e8']][S.v]); for (let i = 0; i < 40; i++) oval(c, V.x0 + R() * 1400, R() * 720, 50 + R() * 100, 30 + R() * 60, 'rgba(255,255,255,.035)'); for (let i = 0; i < 60; i++) dot(c, V.x0 + R() * 1400, 90 + R() * 560, 1 + R() * 2.4, S.v === 2 ? 'rgba(255,220,255,.7)' : 'rgba(255,240,180,.35)');
    },
    draw(c, S, now, me) {
      const V = Party.V, t = S.ph === 'intro' ? 0 : S.t, X = this.X(S, t), [c1, c2, c3] = [['#6b5a48', '#8f7a62', '#4a3d30'], ['#4f7a5a', '#6fa57a', '#33543d'], ['#b86cf0', '#e0aaff', '#8a44c4'], ['#5a5570', '#7d7896', '#3a3650'], ['#3f8f8a', '#6cc2b4', '#2a6664']][S.v];
      for (let i = 0; i < 16; i++) { const x = V.x0 + (((i * 103 - X * 0.35) % 1650) + 1650) % 1650 - 60, h = 60 + (i * 67) % 90; c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.moveTo(x - 46, TOPY); c.lineTo(x, TOPY + h); c.lineTo(x + 46, TOPY); c.fill(); c.beginPath(); c.moveTo(x - 20, BOT); c.lineTo(x + 30, BOT - h * 0.8); c.lineTo(x + 80, BOT); c.fill(); }
      const edge = (y, s) => { c.fillStyle = c3; c.beginPath(); c.moveTo(V.x0, s < 0 ? V.y0 : V.y1); for (let x = V.x0; x <= V.x1 + 30; x += 26) c.lineTo(x, y + Math.sin((x + X) / 47) * 7 + Math.sin((x + X) / 19) * 4); c.lineTo(V.x1 + 30, s < 0 ? V.y0 : V.y1); c.fill(); }; edge(TOPY, -1); edge(BOT, 1);
      for (const g of S.G) {
        const x = g.d - X; if (x < V.x0 - 80 || x > V.x1 + 80) continue; const y = gy(S, g, t), a = y - g.h / 2, b = y + g.h / 2; for (const [y0, y1, tip] of [[V.y0, a, a], [b, V.y1, b]]) { const s = tip === a ? -1 : 1, tp = (w, o) => { c.beginPath(); c.moveTo(x - w, s < 0 ? y0 : y1); c.lineTo(x - w * 0.86, tip + s * 30); c.quadraticCurveTo(x - w * 0.7, tip + s * 2, x + o, tip); c.quadraticCurveTo(x + w * 0.7, tip + s * 2, x + w * 0.86, tip + s * 30); c.lineTo(x + w, s < 0 ? y0 : y1); c.fill(); }; c.fillStyle = c3; tp(HW + 7, 0); c.fillStyle = c1; tp(HW, 0); c.fillStyle = c2; rr(c, x - HW * 0.6, Math.min(tip + s * 34, s < 0 ? y0 : y1), 11, Math.abs((s < 0 ? y0 : y1) - tip) - 34, 5); c.fill(); if (S.v === 2) emo(c, '✨', x + 10, tip + s * 50, 24); }
      }
      for (const f of S.F) { const x = f.d - X; if (x < V.x0 - 40 || x > V.x1 + 40 || (me && me.ate.has(f.i))) continue; const y = this.fy(S, f, t); if (f.k) { dot(c, x, y, 34 + Math.sin(now / 130) * 4, 'rgba(255,240,130,.35)'); emo(c, '🌟', x, y, 46, Math.sin(now / 300) * 0.2); } else emo(c, f.e, x, y + Math.sin(now / 260 + f.i) * 4, 36); }
      for (const b of S.B) { const x = b.d - X; if (x > V.x0 - 60 && x < V.x1 + 60) emo(c, '🐡', x, this.by(b, t), 92, Math.sin(now / 300) * 0.15); } if (S.v === 4) for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.5; c.beginPath(); c.arc(V.x0 + (((i * 137 - X * 0.6) % 1400) + 1400) % 1400, 660 - (now / 14 + i * 83) % 560, 5 + i % 4 * 2, 0, 7); c.stroke(); }
      if (S.v === 3) { const x = me ? me.x + 70 : 600, y = me ? me.y : 380, k = S.ph === 'intro' ? 0.5 : me ? 0.94 : 0.5, q = c.createRadialGradient(x, y, 120, x, y, 330 + Math.sin(now / 200) * 8); q.addColorStop(0, 'rgba(12,8,36,0)'); q.addColorStop(1, `rgba(12,8,36,${k})`); c.fillStyle = q; c.fillRect(V.x0 - 5, V.y0 - 5, V.x1 - V.x0 + 10, V.y1 - V.y0 + 10); }
      for (const p of S.P.slice().sort((a) => a === me ? 1 : -1)) {
        if (p.iv > 0 && S.ph === 'play' && Math.sin(now / 40) < -0.35) continue; const wv = p.fl > 0 ? 1 - p.fl / 0.22 * 2 : Math.sin(now / 90 + p.i) * 0.5 - 0.2, tl = clamp(p.vy / 900, -0.4, 0.5), Y = p.y; p.vq = p.vy; if (p === me) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(p.x, Y, 38, 0, 7); c.stroke(); c.strokeStyle = p.c; c.lineWidth = 2.5; c.stroke(); }
        c.save(); c.translate(p.x, Y); c.rotate(tl); for (const s of [-1, 1]) { c.fillStyle = p.d; c.beginPath(); c.moveTo(s * 10, -4); c.quadraticCurveTo(s * 34, -34 - wv * 20, s * 58, -12 + wv * 26); c.quadraticCurveTo(s * 46, -2 + wv * 14, s * 42, 10 + wv * 12); c.quadraticCurveTo(s * 32, 2, s * 26, 14); c.quadraticCurveTo(s * 18, 6, s * 10, 12); c.fill(); } oval(c, 0, 8, 18, 19, p.c); oval(c, 0, 12, 10, 11, 'rgba(255,255,255,.4)'); emo(c, p.av, 0, -10, 42); c.restore(); if (p === me) Party.arrow(c, p, p.x, Y - 46);
      }
    },
  };
})());
