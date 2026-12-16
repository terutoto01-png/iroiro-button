// 🛶 みんなで ボート（きょうりょく）: ひだりを タップで ひだりの オール、みぎを タップで みぎの オール。いわを よけて ゴールの しまへ
// 0: ゆるい かわ / 1: いわと わに / 2: はやい ながれ
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const LEN = [4600, 5200, 6000], BY = 520;
  const cxAt = (S, d) => 600 + Math.sin(d / 430 + S.o1) * 150 * Math.min(1, d / 600) + Math.sin(d / 190 + S.o2) * 46 * Math.min(1, d / 600), WD = 235;
  return {
    emoji: '🛶', hint: 'lr', time: 75, coop: true, pl: 'ro-50 sd', net: 'd~ x~ a@100 sp~ sx hit-50 got', lists: { T: 'g' }, lead: 2,
    init(S) {
      S.v = S.r % 3; S.L = LEN[S.v]; S.o1 = S.rnd(0, 6); S.o2 = S.rnd(0, 6); S.d = 0; S.x = cxAt(S, 0); S.a = 0; S.sp = 0; S.hit = 0; S.got = 0; S.sx = 0; S.P.forEach((p, i) => { p.ro = 0; p.sd = i % 2; p.cd = 0; });
      S.K = []; for (let d = 620; d < S.L - 300; d += S.rnd(210, 330) - S.v * 34) { const s = S.rng() < 0.5 ? -1 : 1; S.K.push({ d, x: cxAt(S, d) + s * S.rnd(50, 170), r: S.rnd(30, 44), k: S.v === 1 && S.rng() < 0.35 ? 1 : 0, ph: S.rnd(0, 6) }); }
      S.I = []; S.T = []; for (let d = 420; d < S.L - 200; d += 190) { const x = cxAt(S, d) + S.rnd(-130, 130); if (S.K.some(k => Math.abs(k.d - d) < 90 && Math.abs(k.x - x) < 80)) continue; S.I.push({ d, x }); S.T.push({ g: 0 }); }
    },
    rx: (S, k) => k.k ? k.x + Math.sin(S.t * 0.9 + k.ph) * 70 : k.x,
    row(S, p, sd) { if (p.cd > 0) return; p.cd = 0.16; p.sd = sd; p.ro = 0.4; const f = p.cpu ? 0.62 : 1.5; S.sp += 23 * f; S.sx += (sd ? -1 : 1) * 30 * f; S.ev('splash', S.x + (sd ? 70 : -70), BY + 20); },
    tap(S, p, x) { this.row(S, p, x < 600 ? 0 : 1); },
    // ふねの うごき（子は B = S、ゲストは B = さきよみ）
    sail(S, B, dt) {
      const flow = [48, 55, 88][S.v]; B.sp *= 1 - dt * 0.95; B.sp = Math.min(B.sp, 170); B.sx *= 1 - dt * 1.5; B.a += (clamp(B.sx / 150, -0.7, 0.7) - B.a) * Math.min(1, dt * 5); if (B.hit > 0) B.hit -= dt;
      B.d += (B.sp * Math.cos(B.a) + flow) * dt * (B.hit > 0.8 ? -0.25 : 1); B.d = Math.max(0, B.d); B.x += (B.sx * 1.25 + (cxAt(S, B.d + 20) - cxAt(S, B.d)) / 20 * flow * 0.55) * dt; const c = cxAt(S, B.d), lim = WD - 62; if (B.x > c + lim) { B.x = c + lim; B.sx = -Math.abs(B.sx) * 0.5 - 22; } if (B.x < c - lim) { B.x = c - lim; B.sx = Math.abs(B.sx) * 0.5 + 22; }
      for (const k of S.K) { const dx = B.x - this.rx(S, k), dy = (B.d - k.d); if (B.hit <= 0 && Math.abs(dy) < k.r + 42 && Math.hypot(dx, dy * 0.8) < k.r + 40) { B.hit = 1.1; B.sp = 0; B.sx = (dx >= 0 ? 1 : -1) * 150; S.ev('hit', B.x, BY - 50); S.ev('bad', B.x, BY - 60); } }
    },
    own: {
      team: 1, fix: { d: 5, x: 5, a: 0.05, sp: 7, sx: 9 }, init(S, M) { M.hit = 0; M.cd = 0; M.ro = 0; M.sd = 0; },
      tap(S, M, x, y, p) { if (M.cd > 0) return false; M.cd = 0.19; M.sd = x < 600 ? 0 : 1; M.ro = 0.4; M.sp += 23 * 1.5; M.sx += (M.sd ? -1 : 1) * 30 * 1.5; S.ev('splash', M.x + (M.sd ? 70 : -70), BY + 20); },
      step(S, M, dt, p) { if (M.cd > 0) M.cd -= dt; if (M.ro > 0) M.ro -= dt; Party.G.sail(S, M, dt); S.I.forEach((it, i) => { if (!S.T[i]._g && !Party.hid(S, i) && Math.abs(M.d - it.d + 10) < 52 && Math.abs(M.x - it.x) < 62) { Party.hide(S, i, 1.2); S.ev('coin', M.x, BY - 60); } if (Party.hid(S, i)) S.T[i].g = 1; }); },
    },
    after(S, dt, p, M) { if (M) { p.ro = Math.max(0, M.ro); if (M.ro > 0) p.sd = M.sd; S.hit = Math.max(M.hit, S._hit > 0 ? S.hit : 0); } },
    step(S, dt) {
      for (const p of S.P) { if (p.cd > 0) p.cd -= dt; if (p.ro > 0) p.ro -= dt; } this.sail(S, S, dt);
      S.I.forEach((it, i) => { if (!S.T[i].g && Math.abs(S.d - it.d + 10) < 52 && Math.abs(S.x - it.x) < 62) { S.T[i].g = 1; S.got++; S.ev('coin', S.x, BY - 60); } }); for (const p of S.P) p.score = Math.round(S.d / S.L * 100); if (S.d >= S.L) { S.win = 1; S.done = true; S.ev('star', S.x, BY); }
    },
    bot(S, p, dt) {
      const human = p.cpu && S.P.some(q => !q.cpu); p.th = (p.th === undefined ? 0.4 + Math.random() : p.th) - dt; if (p.th > 0) return; p.th = (human ? 1.3 : 0.75) - S.skill * 0.2 + Math.random() * 0.4;
      let tx = cxAt(S, S.d + 190); for (const k of S.K) { const ah = k.d - S.d; if (ah > 0 && ah < 300) { const kx = this.rx(S, k), c = cxAt(S, k.d); if (Math.abs(kx - tx) < k.r + 72) tx = kx + (kx > c ? -1 : 1) * (k.r + 82); } } const e = tx - S.x - S.sx * 0.5; this.row(S, p, Math.abs(e) < 16 ? (S.lst = 1 - (S.lst || 0)) : e > 0 ? 0 : 1);
    },
    bg(c, S, R) { Art.sky(c, ...[['#a4dd7b', '#86cb62'], ['#7fbf6a', '#5fa552'], ['#cfe0a0', '#a9c97c']][S.v]); },
    draw(c, S, now, me) {
      const V = Party.V, y = (d) => BY - (d - S.d), d0 = S.d - (V.y1 - BY) - 60, d1 = S.d + BY - V.y0 + 120, edge = (s, w) => { for (let d = d0; d <= d1; d += 24) c.lineTo(cxAt(S, d) + s * (WD + w), y(d)); }, back = (s, w) => { for (let d = d1; d >= d0; d -= 24) c.lineTo(cxAt(S, d) + s * (WD + w), y(d)); };
      for (let k = Math.floor(d0 / 60); k < d1 / 60; k++) { const r = Party.mulberry(k + 5000), s = k % 2 ? 1 : -1, d = k * 60, x = cxAt(S, d) + s * (WD + 60 + r() * 270); c.strokeStyle = 'rgba(40,110,40,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 5, y(d) - 40); c.lineTo(x, y(d) - 30); c.lineTo(x + 5, y(d) - 42); c.stroke(); }
      c.fillStyle = '#e2c98f'; c.beginPath(); edge(-1, 20); back(1, 20); c.fill(); c.fillStyle = S.v === 2 ? '#3f9fd8' : '#55bce8'; c.beginPath(); edge(-1, 0); back(1, 0); c.fill(); c.save(); c.clip(); for (let k = Math.floor(d0 / 46); k < d1 / 46; k++) { const r = Party.mulberry(k + 900), d = k * 46 - (now / 1000 * [48, 55, 88][S.v]) % 46, x = cxAt(S, d) + (r() - 0.5) * WD * 1.8, l = S.v === 2 ? 44 : 22; c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y(d)); c.lineTo(x + 3, y(d) - l); c.stroke(); } c.restore();
      if (d1 > S.L - 200) { const Y = y(S.L) - 130; oval(c, cxAt(S, S.L), Y, 420, 150, '#e9d29a'); oval(c, cxAt(S, S.L), Y - 20, 370, 120, '#8ed16b'); for (const k of [-230, -120, 120, 230]) emo(c, '🌴', cxAt(S, S.L) + k, Y - 60, 110); emo(c, '🏁', cxAt(S, S.L), Y - 30, 110); } if (S.d < 400) for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#fff' : '#ff5a5a'; c.fillRect(cxAt(S, 60) - WD + i * WD / 7, y(60), WD / 7, 12); }
      S.I.forEach((it, i) => { const Y = y(it.d); if (S.T[i] && !S.T[i].g && Y > V.y0 - 50 && Y < V.y1 + 50) { oval(c, it.x, Y + 18, 24, 8, 'rgba(0,50,90,.18)'); emo(c, i % 5 === 4 ? '💎' : '🍎', it.x, Y + Math.sin(now / 260 + i) * 5, 46); } });
      for (const k of S.K) { const Y = y(k.d); if (Y < V.y0 - 80 || Y > V.y1 + 80) continue; const x = this.rx(S, k); oval(c, x, Y + 12, k.r + 12, k.r * 0.8, 'rgba(255,255,255,.5)'); if (k.k) emo(c, '🐊', x, Y, k.r * 2.7); else { dot(c, x, Y, k.r, '#7f868d'); dot(c, x - 8, Y - 10, k.r * 0.66, '#a7aeb5'); dot(c, x - 12, Y - 15, k.r * 0.25, '#c9ced3'); } }
      for (let k = Math.floor(d0 / 150); k < d1 / 150; k++) { const r = Party.mulberry(k + 77); for (const s of [-1, 1]) { const x = cxAt(S, k * 150) + s * (WD + 70 + r() * 130), Y = y(k * 150 + r() * 80); if (r() < 0.7) Art.tree(c, x, Y, 0.9 + r() * 0.5, k % 2 ? 1 : 0); else emo(c, pickE(r()), x, Y, 46); } }
      c.save(); c.translate(S.x + (S.hit > 0.6 ? Math.sin(now / 20) * 6 : 0), BY); c.rotate(S.a * 0.7); oval(c, 6, 14, 64, 112, 'rgba(0,50,90,.2)'); c.fillStyle = '#8a4f27'; c.beginPath(); c.moveTo(0, -128); c.quadraticCurveTo(74, -60, 58, 70); c.quadraticCurveTo(40, 112, 0, 114); c.quadraticCurveTo(-40, 112, -58, 70); c.quadraticCurveTo(-74, -60, 0, -128); c.fill(); c.fillStyle = '#d79a5b'; c.beginPath(); c.moveTo(0, -108); c.quadraticCurveTo(56, -50, 44, 64); c.quadraticCurveTo(30, 96, 0, 98); c.quadraticCurveTo(-30, 96, -44, 64); c.quadraticCurveTo(-56, -50, 0, -108); c.fill(); c.fillStyle = '#a96a38'; for (const q of [-42, 10, 60]) c.fillRect(-46, q, 92, 9);
      S.P.forEach((p, i) => { const s = p.sd ? 1 : -1, row = Math.floor(i / 2), rows = Math.ceil(S.n / 2), Y = -38 + row * (rows > 2 ? 46 : 72), u = p.ro > 0 ? Math.sin((0.4 - p.ro) / 0.4 * Math.PI) : 0; c.strokeStyle = '#f0d3a0'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 18, Y - 14); c.lineTo(s * 106, Y - 26 + u * 60); c.stroke(); oval(c, s * 112, Y - 24 + u * 60, 17, 9, p.c); });
      S.P.forEach((p, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), rows = Math.ceil(S.n / 2); kid(c, p, s * 20, 4 + row * (rows > 2 ? 46 : 72), { s: 0.86, noShadow: 1, me: p === me, arms: 'front', dizzy: S.hit > 0.5 }); }); c.restore();
      c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, 1120, 150, 18, 480, 9); c.fill(); emo(c, '🏁', 1130, 140, 40); dot(c, 1129, 630 - 480 * clamp(S.d / S.L, 0, 1), 20, '#fff'); emo(c, '🛶', 1129, 630 - 480 * clamp(S.d / S.L, 0, 1), 40);
      if (S.ph !== 'result') for (const s of [-1, 1]) { const x = 600 + s * 480, on = me && now - (me.lt || 0) < 130 && me.ls === s, Y = 610; if (s === 1) { } dot(c, x - (s === 1 ? 60 : 0), Y, on ? 46 : 54, on && me ? me.c : 'rgba(255,255,255,.85)'); emo(c, '👆', x - (s === 1 ? 60 : 0), Y + 4, 54); }
    },
    localTap(S, p, x) { p.lt = performance.now(); p.ls = x < 600 ? -1 : 1; },
  };
  function pickE(q) { return ['🦆', '🐰', '🦊', '🌻', '🍄'][Math.floor(q * 4.99)]; }
})());
