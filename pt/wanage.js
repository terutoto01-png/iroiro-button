// 🦩 わなげ: フラミンゴの くびに わっかを なげる。シュッと はじくか、ねらった ところを タップ
// 0: ゆっくり（きりんは みぎ ひだりへ あるいて、どの せきの まえにも おなじだけ くる） / 1: レールで うごく / 2: メリーゴーランド。きんいろは 3てん
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const px = (S, i) => 600 + (i - (S.n - 1) / 2) * Math.min(230, 920 / S.n);
  return {
    emoji: '🦩', hint: 'flick', time: 45, goal: 12, pl: 'cd-50', lists: { G: 'id x~ y~ k w-50', O: 'id x~ y~ z~ o st g' }, lead: 4,
    init(S) { S.v = S.r % 3; S.P.forEach((p, i) => { p.x = px(S, i); p.y = 652; p.cd = 0; }); S.G = []; const n = 8; for (let i = 0; i < n; i++) S.G.push({ id: i, x: 600, y: 300, k: i === 2 || (S.v && i === 6) ? 1 : 0, w: 0, ph: i / n * TAU, ph0: S.r * 0.37 % 1 }); S.O = []; this.move(S, 0); },
    move(S, t) { S.G.forEach((g, i) => { if (S.v === 2) { const a = g.ph + t * 0.34; g.x = 600 + Math.cos(a) * 390; g.y = 310 + Math.sin(a) * 135; } else if (S.v === 1) { const row = i % 2, k = Math.floor(i / 2), u = ((k * 300 + (row ? -1 : 1) * t * 74) % 1200 + 1200) % 1200; g.x = u; g.y = row ? 400 : 235; } else if (i === 2) { const u = (t / 16 + g.ph0) % 1; g.x = 190 + (u < 0.5 ? u : 1 - u) * 2 * 820; g.y = 335; } else { g.x = [210, 470, 600, 730, 990, 340, 860, 600][i] + Math.sin(t * 0.8 + i * 2) * 34; g.y = [250, 220, 350, 220, 250, 420, 420, 470][i]; } }); },
    throwTo(S, p, x, y, O = S.O) { if (p.cd > 0) return; p.cd = O === S.O ? 0.55 : 0.6; x = clamp(x, 60, 1140); y = clamp(y, 130, 570); O.push({ id: S.uid(), x: p.x, y: 610, z: 40, o: p.i, st: 0, g: -1, sx: p.x, sy: 610, tx: x, ty: y, t: 0 }); S.ev('whoosh', p.x, 600); },
    flick(S, p, x0, y0, x1, y1, dt, O) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const L = Math.hypot(x1 - x0, y1 - y0), sh = (q) => (Math.sin(q * 12.9898) * 43758.5453 % 1) * 17; if (L < 34) { this.throwTo(S, p, x1 + sh(x1 + y1 * 1.7), y1 + sh(x1 * 2.3 + y1), O); return; } // ばらつきは ばしょで きまる（どの がめんでも おなじ）
      let a = Math.atan2(y1 - y0, x1 - x0); if (Math.sin(a) > -0.15) return; const v = L / Math.max(0.05, +dt.toFixed(2)), D = 130 + clamp(v / 1900, 0.1, 1) * 480; this.throwTo(S, p, p.x + Math.cos(a) * D, 610 + Math.sin(a) * D, O);
    },
    ring(S, o, dt) {
        o.t += dt; if (o.st === 0) {
          const u = Math.min(1, o.t / 0.62); o.x = o.sx + (o.tx - o.sx) * u; o.y = o.sy + (o.ty - o.sy) * u; o.z = 40 * (1 - u) + Math.sin(u * Math.PI) * 130;
          if (u >= 1) { let b = null, bd = 56; for (const g of S.G) { const d = Math.hypot((g.x - o.x), (g.y - o.y) * 1.15); if (d < bd && g.w <= 0) { bd = d; b = g; } } o.t = 0; if (b) { o.st = 1; o.g = b.id; b.w = 1.1; const pt = b.k ? 3 : 1; if (S.host) S.P[o.o].score += pt; S.ev(b.k ? 'star' : 'coin', b.x, b.y - 60, o.o + 1); } else { o.st = 2; o.z = 0; S.ev('pop', o.x, o.y); } }
        } else if (o.st === 1) { const g = S.G[o.g]; o.x = g.x; o.y = g.y; o.z = Math.max(8, 70 - o.t * 260); } else { o.z = Math.abs(Math.sin(o.t * 14)) * 16 * Math.max(0, 1 - o.t * 2); }
    },
    // ゲスト: フラミンゴは じかんで きまるので じぶんで うごかす。じぶんの わっかも すぐ なげる
    before(S, dt, p, lt, now) { this.move(S, S.t); for (const g of S.G) { g.w = Math.max(g.w, 0); if (g.lw > now) g.w = Math.max(g.w, g.lw - now); } },
    own: {
      init(S, M) { M.cd = 0; S.lo = []; }, flick(S, M, f) { if (M.cd > 0) return false; Party.G.flick(S, M, ...f, S.lo); },
      step(S, M, dt) { if (M.cd > 0) M.cd -= dt; for (const o of S.lo) { const s0 = o.st; Party.G.ring(S, o, dt); if (!s0 && o.st === 1) S.G[o.g].lw = performance.now() / 1000 + 1.1; } S.lo = S.lo.filter(o => o.st === 0 || o.t < (o.st === 1 ? 1.1 : 0.6)); },
    },
    after(S, dt, p, M) { if (M) { S.O = S.O.filter(o => o.o !== p.i).concat(S.lo); p.cd = M.cd; } },
    step(S, dt) {
      this.move(S, S.t);
      for (const p of S.P) if (p.cd > 0) p.cd -= dt; for (const g of S.G) if (g.w > 0) g.w -= dt;
      for (const o of S.O) this.ring(S, o, dt);
      S.O = S.O.filter(o => o.st === 0 || o.t < (o.st === 1 ? 1.1 : 0.6));
    },
    bot(S, p, dt) {
      p.th = (p.th === undefined ? 0.4 + Math.random() : p.th) - dt; if (p.th > 0) return; p.th = 1.5 - S.skill * 0.75 + Math.random() * 0.7; const G = S.G.filter(g => g.w <= 0).sort((a, b) => Math.abs(a.x - p.x) - (a.k ? 260 * S.skill : 0) - Math.abs(b.x - p.x) + (b.k ? 260 * S.skill : 0)), g = G[Math.floor(Math.random() * 2)]; if (!g) return;
      const e = 120 - S.skill * 74, x0 = g.x, y0 = g.y; this.move(S, S.t + 0.62 * S.skill); const x = g.x, y = g.y; this.move(S, S.t); this.throwTo(S, p, x + (Math.random() - 0.5) * 2 * e, y + (Math.random() - 0.5) * 2 * e);
    },
    bg(c, S, R) {
      Art.sky(c, ...[['#ffe1ec', '#ffd0c2'], ['#c9efff', '#b8e6d0'], ['#4b2d7d', '#b24f9e']][S.v]); const V = Party.V; for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fff' : ['#ff7aa8', '#3fb6e8', '#ffb83f'][S.v]; const w = (V.x1 - V.x0) / 16, x = V.x0 + i * w; c.beginPath(); c.moveTo(x, V.y0); c.lineTo(x + w, V.y0); c.lineTo(x + w, 88); c.arc(x + w / 2, 88, w / 2, 0, Math.PI); c.fill(); }
      rr(c, 30, 150, 1140, 450, 46); c.fillStyle = 'rgba(0,0,0,.12)'; c.fill(); rr(c, 30, 140, 1140, 450, 46); c.fillStyle = ['#8fd8f0', '#f5dfae', '#6f48a8'][S.v]; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke();
      if (S.v === 0) for (let i = 0; i < 46; i++) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; const x = 60 + R() * 1060, y = 165 + R() * 400; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 8, x + 36, y); c.stroke(); }
      if (S.v === 1) for (const y of [250, 415]) { c.strokeStyle = '#b98c50'; c.lineWidth = 12; c.beginPath(); c.moveTo(40, y); c.lineTo(1160, y); c.stroke(); c.strokeStyle = '#e8c98c'; c.lineWidth = 4; c.stroke(); }
      if (S.v === 2) { oval(c, 600, 330, 480, 200, '#ffd98a'); oval(c, 600, 322, 464, 186, '#fff0c9'); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#ffb7d2' : '#ffe9a8'; c.beginPath(); c.moveTo(600, 322); c.ellipse(600, 322, 300, 116, 0, i / 12 * TAU, (i + 1) / 12 * TAU); c.fill(); } oval(c, 600, 310, 90, 36, '#e86aa0'); }
      Art.plank(c, V.x0, 612, V.x1 - V.x0, 110, '#c98d55');
    },
    draw(c, S, now, me) {
      const ringF = (x, y, col, s, half) => { for (const [w, q] of [[13, 'rgba(0,0,0,.18)'], [11, col], [4, 'rgba(255,255,255,.65)']]) { c.strokeStyle = q; c.lineWidth = w * s; c.beginPath(); c.ellipse(x, y + (w === 13 ? 3 : 0), 34 * s, 15 * s, 0, half === 0 ? Math.PI : 0, half === 0 ? TAU : half === 1 ? Math.PI : TAU); c.stroke(); } };
      const L = S.G.map(g => ({ y: g.y, f: () => {
        const on = S.O.filter(o => o.st === 1 && o.g === g.id); oval(c, g.x, g.y + 12, 34, 12, 'rgba(0,0,0,.2)'); for (const o of on) ringF(g.x, g.y - o.z + 4, Party.COL[o.o], 1, 0); if (g.k) { dot(c, g.x, g.y - 40, 52 + Math.sin(now / 160) * 4, 'rgba(255,225,90,.5)'); }
        c.save(); if (g.k) c.filter = 'none'; emo(c, g.k ? '🦒' : '🦩', g.x, g.y - 38 - (g.w > 0 ? Math.abs(Math.sin(now / 70)) * 10 : 0), g.k ? 112 : 100, Math.sin(now / 500 + g.id) * 0.05); c.restore(); if (g.k) emo(c, '👑', g.x - 12, g.y - 102, 30); for (const o of on) ringF(g.x, g.y - o.z + 4, Party.COL[o.o], 1, 1);
      } }));
      for (const o of S.O) if (o.st !== 1) L.push({ y: o.y + (o.st ? 0 : 60), f: () => { oval(c, o.x, o.y + 8, 30, 11, 'rgba(0,0,0,.15)'); ringF(o.x, o.y - o.z, Party.COL[o.o], 1); } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); for (const p of S.P) { kid(c, p, p.x, p.y + 20, { me: p === me, s: 1.2, arms: p.cd > 0.35 ? 'up' : 'front' }); if (p.cd <= 0) ringF(p.x + 32, p.y - 22, p.c, 0.8); }
    },
  };
})());
