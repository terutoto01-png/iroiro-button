// 🦆 あひる レース: みずを ぽちゃんと たたくと なみが ひろがって あひるが すすむ。うしろを たたくと まえへ
// 0: まっすぐ ながれる / 1: いわが ある / 2: うずまきが ある
Party.add((() => {
  const { TAU, clamp, emo, dot, oval, rr, Art, aimBot, box } = Party;
  const LAN = [585, 395, 205], WAL = [[40, 490, 980, 490], [220, 300, 1160, 300]];
  const WP = [[300, 585], [700, 585], [1060, 570], [1080, 395], [800, 395], [300, 395], [125, 380], [125, 205], [500, 205], [900, 205], [1120, 205]];
  const prog = (p) => p.y > 490 ? clamp(p.x, 60, 1080) : p.y > 300 ? 1080 + (1140 - clamp(p.x, 60, 1140)) : 2160 + clamp(p.x, 60, 1140);
  return {
    emoji: '🦆', hint: 'tap', time: 60, goal: 100, pl: 'x~ y~ a@100 fin*50 vx vy', lists: { W: 'id x y r~ o', L: 'id x~ y~ k' }, lead: 2,
    init(S) {
      S.v = S.r % 3; S.P.forEach((p, i) => { p.x = 90 + (i % 2) * 62; p.y = 545 + Math.floor(i / 2) * 50; p.vx = p.vy = 0; p.a = 0; p.fin = 0; p.cd = 0; p.wp = 0; }); S.W = []; S.fn = 0;
      S.O = S.v === 1 ? [[470, 548, 32], [770, 628, 32], [840, 362, 34], [470, 432, 34], [560, 246, 32], [840, 168, 32]].map(([x, y, r]) => ({ x, y, r })) : [];
      S.Z = S.v === 2 ? [[620, 590, 74], [600, 395, 74], [620, 205, 74]].map(([x, y, r]) => ({ x, y, r })) : []; S.L = []; for (let i = 0; i < 5; i++) S.L.push({ id: i, x: S.rnd(200, 1000), y: LAN[i % 3] + S.rnd(-40, 40), k: i % 2, vx: 0, vy: 0 });
    },
    tap(S, p, x, y) { if (p.cd > 0) return; p.cd = 0.4; S.W.push({ id: S.uid(), x, y, r: 6, o: p.i }); S.ev('splash', x, y); },
    wave(w, q, r0) { const dx = q.x - w.x, dy = q.y - w.y, d = Math.hypot(dx, dy) || 1; if (q.fin || d < (r0 > 6 ? r0 : 0) || d >= w.r || d > 175) return; if (WAL.some(([, wy]) => (q.y - wy) * (w.y - wy) < 0)) return; const f = (q.id !== undefined && q.k !== undefined ? 90 : q.i === w.o ? 105 : 45) * (1 - d / 230); q.vx += dx / d * f; q.vy += dy / d * f; },
    swim(S, q, dt) {
        const lane = q.y > 490 ? 0 : q.y > 300 ? 1 : 2, dir = lane === 1 ? -1 : 1; q.vx += dir * 16 * dt; q.vx *= 1 - dt * 1.15; q.vy *= 1 - dt * 1.5;
        for (const z of S.Z) { const dx = q.x - z.x, dy = q.y - z.y, d = Math.hypot(dx, dy); if (d < z.r * 1.35 && d > 4) { q.vx += (-dy / d * 190 - dx / d * 60) * dt; q.vy += (dx / d * 190 - dy / d * 60) * dt; } }
        q.x += q.vx * dt; q.y += q.vy * dt; const r = q.i === undefined ? 14 : 24;
        if (q.x < 45 + r) { q.x = 45 + r; q.vx = Math.abs(q.vx) * 0.5; } if (q.x > 1155 - r) { q.x = 1155 - r; q.vx = -Math.abs(q.vx) * 0.5; } if (q.y < 115 + r) { q.y = 115 + r; q.vy = Math.abs(q.vy) * 0.5; } if (q.y > 672 - r) { q.y = 672 - r; q.vy = -Math.abs(q.vy) * 0.5; }
        for (const [x0, wy, x1] of WAL) { const cx = clamp(q.x, x0, x1), dx = q.x - cx, dy = q.y - wy, d = Math.hypot(dx, dy) || 1; if (d < r + 12) { const nx = dx / d, ny = dy / d; q.x = cx + nx * (r + 12); q.y = wy + ny * (r + 12); const vn = q.vx * nx + q.vy * ny; if (vn < 0) { q.vx -= nx * vn * 1.5; q.vy -= ny * vn * 1.5; } } }
        for (const o of S.O) { const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < r + o.r) { const nx = dx / d, ny = dy / d; q.x = o.x + nx * (r + o.r); q.y = o.y + ny * (r + o.r); const vn = q.vx * nx + q.vy * ny; if (vn < 0) { q.vx -= nx * vn * 1.6; q.vy -= ny * vn * 1.6; } } }
    },
    // ゲスト: じぶんの なみは すぐ ひろげて、じぶんの あひるを おす
    own: {
      gain: 0.4, fix: { x: 5, y: 5, vx: 14, vy: 14 }, on: (S, p) => !p.fin, init(S, M, p) { M.vx = p._vx || 0; M.vy = p._vy || 0; M.cd = 0; M.k = undefined; S.lw = []; },
      tap(S, M, x, y, p) { if (M.cd > 0) return false; M.cd = 0.45; S.lw.push({ id: -S.uid(), x, y, r: 6, o: p.i }); S.ev('splash', x, y); },
      step(S, M, dt, p) { if (M.cd > 0) M.cd -= dt; for (const w of S.lw) { const r0 = w.r; w.r += 420 * dt; Party.G.wave(w, M, r0); } S.lw = S.lw.filter(w => w.r < 190); for (const w of S.W) if (w.o !== p.i) { const r0 = w.q === undefined ? 6 : w.q; if (w.r > r0) { Party.G.wave(w, M, r0); w.q = w.r; } } Party.G.swim(S, M, dt); if (Math.hypot(M.vx, M.vy) > 12) p.a = Math.atan2(M.vy, M.vx); },
    },
    after(S, dt, p, M) { if (M) S.W = S.W.filter(w => w.o !== p.i).concat(S.lw); },
    step(S, dt) {
      for (const w of S.W) {
        const r0 = w.r; w.r += 420 * dt;
        for (const q of [...S.P, ...S.L]) { this.wave(w, q, r0); }
      }
      S.W = S.W.filter(w => w.r < 190);
      for (const q of [...S.P, ...S.L]) {
        if (q.cd > 0) q.cd -= dt; if (q.fin) { q.x += (1120 - q.x) * dt * 2; q.y += (205 + (q.i - 1.5) * 42 - q.y) * dt * 2; continue; }
        this.swim(S, q, dt);
        if (q.i === undefined) continue; if (Math.hypot(q.vx, q.vy) > 12) q.a = Math.atan2(q.vy, q.vx); q.score = Math.round(prog(q) / 33); if (q.y < 300 && q.x > 1075) { q.fin = S.t; S.fn++; q.score = 106 - S.fn; S.ev('star', q.x, q.y); }
      }
      Party.sep(S.P.filter(p => !p.fin), 23); if (S.fn >= S.n - 1) { S.dl = (S.dl || 0) + dt; if (S.dl > 1.2) S.done = true; }
    },
    value: (S, p) => p.fin ? 10000 - p.fin : prog(p),
    bot(S, p, dt) {
      if (p.fin) return; p.th = (p.th === undefined ? Math.random() : p.th) - dt; if (p.th > 0) return; p.th = (0.95 - S.skill * 0.5) * (0.7 + Math.random() * 0.6);
      while (p.wp < WP.length - 1 && (Math.hypot(WP[p.wp][0] - p.x, WP[p.wp][1] - p.y) < 85 || prog({ x: WP[p.wp][0], y: WP[p.wp][1] }) < prog(p) - 20)) p.wp++; if (p.wp > 0 && prog({ x: WP[p.wp - 1][0], y: WP[p.wp - 1][1] }) > prog(p) + 130) p.wp--;
      const now = prog(p); p.sk = now - (p.lp || 0) < 14 ? (p.sk || 0) + 1 : 0; p.lp = now; const [tx, ty] = WP[p.wp]; let a = Math.atan2(ty - p.y, tx - p.x); for (const o of [...S.O, ...S.Z]) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < 150 && Math.cos(Math.atan2(o.y - p.y, o.x - p.x) - a) > 0.6) a += Math.sin(a - Math.atan2(o.y - p.y, o.x - p.x)) >= 0 ? 0.7 : -0.7; } a += (Math.random() - 0.5) * (1.5 - S.skill + (p.sk > 1 ? 2.6 : 0)); this.tap(S, p, p.x - Math.cos(a) * 46, p.y - Math.sin(a) * 46);
    },
    bg(c, S, R) {
      Art.sky(c, '#a6df7d', '#85cb63'); Art.tufts(c, R, 220, 'rgba(50,125,45,.45)'); Art.flowers(c, R, 40); rr(c, 24, 94, 1152, 596, 54); c.fillStyle = '#d9c08a'; c.fill(); rr(c, 38, 108, 1124, 570, 44); const g = c.createLinearGradient(0, 100, 0, 690); g.addColorStop(0, '#6fd0f5'); g.addColorStop(1, '#35a8e3'); c.fillStyle = g; c.fill(); c.save(); c.clip();
      for (let i = 0; i < 80; i++) { const x = R() * 1200, y = 110 + R() * 570; c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 8, x + 36, y); c.stroke(); } LAN.forEach((y, k) => { for (let x = 200; x < 1050; x += 170) { const d = k === 1 ? -1 : 1; c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(x + d * 22, y); c.lineTo(x - d * 14, y - 22); c.lineTo(x - d * 4, y); c.lineTo(x - d * 14, y + 22); c.fill(); } });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 15; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#3a3a4a'; c.fillRect(1072 + i * 13, 108 + j * 12.5, 13, 12.5); } c.restore();
      for (const [x0, y, x1] of WAL) { c.lineCap = 'round'; c.lineWidth = 26; c.strokeStyle = 'rgba(0,60,100,.22)'; c.beginPath(); c.moveTo(x0 + 4, y + 9); c.lineTo(x1 + 4, y + 9); c.stroke(); c.strokeStyle = '#9a6538'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.strokeStyle = '#c08a55'; c.lineWidth = 8; c.beginPath(); c.moveTo(x0, y - 6); c.lineTo(x1, y - 6); c.stroke(); const e = x0 < 100 ? x1 : x0; dot(c, e, y, 13, '#d8ab78'); dot(c, e, y, 7, '#b5814c'); }
      for (const o of S.O) { oval(c, o.x, o.y + 10, o.r + 12, o.r * 0.9, 'rgba(255,255,255,.5)'); dot(c, o.x, o.y, o.r, '#8d949b'); dot(c, o.x - 8, o.y - 10, o.r * 0.6, '#b3bac1'); }
    },
    draw(c, S, now, me) {
      for (const z of S.Z) for (let i = 0; i < 4; i++) { c.strokeStyle = `rgba(255,255,255,${0.7 - i * 0.12})`; c.lineWidth = 6; c.beginPath(); const a = now / 260 + i * 1.6; c.arc(z.x, z.y, z.r * (0.3 + i * 0.23), a, a + 3.8); c.stroke(); }
      for (const l of S.L) emo(c, l.k ? '🪷' : '🍃', l.x, l.y, 40, Math.sin(now / 700 + l.id) * 0.3);
      for (const w of S.W) { c.globalAlpha = clamp(1.2 - w.r / 185, 0, 1); for (const [d, l] of [[0, 8], [22, 4]]) if (w.r > d) { c.strokeStyle = d ? '#fff' : Party.COL[w.o]; c.lineWidth = l + 4; c.globalAlpha *= 0.9; c.strokeStyle = '#fff'; c.beginPath(); c.arc(w.x, w.y, w.r - d, 0, TAU); c.stroke(); if (!d) { c.strokeStyle = Party.COL[w.o]; c.lineWidth = 4; c.stroke(); } } c.globalAlpha = 1; }
      for (const p of S.P.slice().sort((a, b) => a.y - b.y)) {
        const b = Math.sin(now / 260 + p.i) * 2.5, f = Math.cos(p.a) < 0 ? -1 : 1; oval(c, p.x, p.y + 15, 36, 12, 'rgba(255,255,255,.45)'); if (p === me) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.ellipse(p.x, p.y + 12, 42 + Math.sin(now / 150) * 3, 22, 0, 0, TAU); c.stroke(); c.strokeStyle = p.c; c.lineWidth = 2.5; c.stroke(); }
        c.save(); c.translate(p.x, p.y + b); c.scale(f, 1); c.rotate(Math.sin(now / 300 + p.i) * 0.06); c.fillStyle = p.c; c.beginPath(); c.moveTo(-34, -10); c.quadraticCurveTo(-30, 20, 2, 20); c.quadraticCurveTo(32, 18, 28, -2); c.quadraticCurveTo(4, 4, -34, -10); c.fill(); oval(c, -4, 4, 15, 9, p.d, 0.2); dot(c, 16, -20, 19, p.c); c.fillStyle = '#ff9a2e'; c.beginPath(); c.ellipse(37, -16, 11, 5, 0.1, 0, TAU); c.fill(); dot(c, 22, -25, 5, '#fff'); dot(c, 23.5, -25, 2.6, '#222'); c.restore(); emo(c, p.av, p.x - f * 8, p.y - 18 + b, 34); if (p === me) Party.arrow(c, p, p.x, p.y - 62);
      }
    },
  };
})());
