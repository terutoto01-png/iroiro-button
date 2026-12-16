// 🪑 いすとり: おんがくが とまったら いすへ はしれ！ すわれなかった ひとは みる ばん
// 0: まるく ならんだ いす / 1: かめの せなか（うごく）/ 2: いすが ちらばる
Party.add((() => {
  const { TAU, walk, sep, box, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const CX = 600, CY = 395;
  return {
    emoji: '🪑', hint: 'drag', time: 100, goal: 1, pl: 'x~ y~ si ox', lists: { C: 'x~ y~ o a@50' }, net: 'q mute qt-50', lead: 2,
    init(S) { S.v = S.r % 3; S.P.forEach((p, i) => { p.an = i / S.n * TAU; p.x = CX + Math.cos(p.an) * 330; p.y = CY + Math.sin(p.an) * 215; p.si = -1; p.vx = p.vy = 0; p.ox = 0; }); S.no = 0; this.seats(S, S.rng); S.q = 0; S.qt = S.rnd(3, 5.5); S.mute = 0; },
    seats(S, R) {
      const n = S.P.filter(p => !p.out).length - 1; S.C = []; const L = []; for (let i = 0; i < n; i++) { let x, y, a = i / n * TAU + R() * 0.4; if (S.v === 2) { let t = 0; do { x = 330 + R() * 540; y = 270 + R() * 250; } while (t++ < 60 && L.some(q => Math.hypot(q.x - x, q.y - y) < 110)); } else { const r = n === 1 ? 0 : 92; x = CX + Math.cos(a) * r * 1.35; y = CY + Math.sin(a) * r; } L.push({ x, y, o: -1, a, h: R() * TAU }); } S.C = L;
    },
    go(S, p, dt) { walk(p, dt, 300 * (p.cpu ? 0.8 + S.skill * 0.2 : 1)); box(p, 60, 130, 1140, 660); },
    // ゲスト: おんがくの とまる ときは さきに しらせて あるので（qt）、みんなと おなじ しゅんかんに とまる
    before(S, dt, p, lt) {
      if (S._q === 0) { const g = Math.max(0, Math.min(lt, S._qt)) * 0.95, k = 1 - Math.exp(-dt * 15); for (const q of S.P) if (!q.out) { const u = (q._x - CX) / 330, v = (q._y - CY) / 215, r = Math.hypot(u, v), a = Math.atan2(v, u) + g; if (q.rx === undefined) { q.rx = q.x; q.ry = q.y; } q.rx += (CX + Math.cos(a) * 330 * r - q.rx) * k; q.ry += (CY + Math.sin(a) * 215 * r - q.ry) * k; q.x = q.rx; q.y = q.ry; } } else for (const q of S.P) q.rx = undefined;
      if (S._q === 0) { if (S._qt - lt <= 0) { S.q = 1; S.mute = 1; if (!S.wh) { S.wh = 1; Party.early('whistle', CX, CY, 0); } } else { S.q = 0; S.wh = 0; p.go = 0; S.ban = -1; } }
    },
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => S.q === 1 && !p.out && !(p._si >= 0), init(S, M) { M.vx = M.vy = 0; M.si = -1; M.sq = 0; },
      step(S, M, dt, p) {
        if (M.si >= 0) { const c = S.C[M.si]; M.sq += dt; if (!c || M.sq > 0.9 || (c._o >= 0 && c._o !== p.i)) { S.ban = M.si; M.si = -1; } else { M.x = c.x; M.y = c.y; return; } }
        Party.G.go(S, M, dt); for (let i = 0; i < S.C.length; i++) { const c = S.C[i]; if (c._o < 0 && i !== S.ban && Math.hypot(M.x - c.x, M.y - c.y) < 46) { M.si = i; M.sq = 0; S.ev('coin', c.x, c.y - 40, p.i + 1); break; } }
      },
    },
    after(S, dt, p, M) { if (M && M.si >= 0) { p.si = M.si; if (S.C[M.si]) S.C[M.si].o = p.i; } else if (M) p.si = -1; },
    step(S, dt) {
      const A = S.P.filter(p => !p.out); S.qt -= dt;
      if (S.v === 1 && S.q < 2) for (const c of S.C) { c.h += Math.sin(S.t * 1.3 + c.a * 5) * dt * 1.6; c.x += Math.cos(c.h) * 42 * dt; c.y += Math.sin(c.h) * 34 * dt; if (Math.hypot(c.x - CX, (c.y - CY) * 1.4) > 190) c.h = Math.atan2(CY - c.y, CX - c.x); c.a = c.h; for (const b of S.C) if (b !== c && dist(b, c) < 90) { const d = dist(b, c) || 1; c.x += (c.x - b.x) / d * 60 * dt; c.y += (c.y - b.y) / d * 60 * dt; } }
      if (S.q === 0) { // まわる
        for (const p of A) { p.an += dt * 0.95; const x = CX + Math.cos(p.an) * 330, y = CY + Math.sin(p.an) * 215, k = Math.min(1, dt * 5); p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.go = 0; p.rt = undefined; }
        if (S.qt <= 0) { S.q = 1; S.mute = 1; S.qt = 9; S.ev('whistle', CX, CY); for (const p of A) { p.vx = p.vy = 0; if (p.cpu) p.in.d = 0; } }
      } else if (S.q === 1) {
        for (const p of A) {
          if (p.si >= 0) { const c = S.C[p.si]; p.x = c.x; p.y = c.y; continue; } this.go(S, p, dt);
          for (let i = 0; i < S.C.length; i++) { const c = S.C[i]; if (c.o < 0 && Math.hypot(p.x - c.x, p.y - c.y) < 46) { c.o = p.i; p.si = i; S.ev('coin', c.x, c.y - 40, p.i + 1); break; } }
        }
        sep(A.filter(p => p.si < 0), 23); if (S.C.every(c => c.o >= 0) || S.qt <= 0) { S.q = 2; S.qt = 1.6; for (const p of A) if (p.si < 0) { p.out = 1; p.ot = S.t; p.score = S.no; S.ev('bad', p.x, p.y - 50); } S.no++; }
      } else if (S.qt <= 0) {
        const L = S.P.filter(p => !p.out); if (L.length <= 1) { for (const p of L) p.score = 9; S.done = true; return; } for (const p of L) { p.si = -1; p.an = Math.atan2((p.y - CY) / 215, (p.x - CX) / 330); } L.sort((a, b) => a.an - b.an).forEach((p, i) => { p.an = L[0].an + i / L.length * TAU; }); this.seats(S, Math.random); S.q = 0; S.mute = 0; S.qt = 2.8 + Math.random() * 3.6;
      }
      S.P.filter(p => p.out).forEach((p, i) => { p.ox = 1; p.x += ((i % 2 ? 1120 : 80) - p.x) * Math.min(1, dt * 3); p.y += (560 - Math.floor(i / 2) * 110 - p.y) * Math.min(1, dt * 3); });
    },
    value: (S, p) => p.out ? p.ot : 1000,
    bot(S, p, dt) { if (S.q !== 1 || p.out || p.si >= 0) return; if (p.rt === undefined) p.rt = 0.18 + (1 - S.skill) * (0.25 + Math.random() * 0.75); p.rt -= dt; if (p.rt > 0) return; const c = S.C.filter(q => q.o < 0).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (c) aimBot(p, c.x, c.y); },
    bg(c, S, R) {
      Art.sky(c, ...[['#ffcfe0', '#ffe9c9'], ['#9fdcc0', '#d6f3c4'], ['#4a3d8f', '#8a5fc0']][S.v]); for (let i = 0; i < 50; i++) dot(c, Party.V.x0 + R() * 1400, R() * 720, 8 + R() * 26, 'rgba(255,255,255,.13)');
      oval(c, CX, CY + 22, 480, 296, 'rgba(0,0,0,.14)'); oval(c, CX, CY + 10, 470, 285, ['#e76a8b', '#5fae6a', '#3a2f78'][S.v]); for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? ['#ffa8bd', '#8fd08a', '#5a48a8'][S.v] : ['#ffd3de', '#b4e3a4', '#6d58c0'][S.v]; c.beginPath(); c.moveTo(CX, CY + 10); c.ellipse(CX, CY + 10, 450, 268, 0, i / 20 * TAU, (i + 1) / 20 * TAU); c.fill(); } oval(c, CX, CY + 10, 250, 148, ['#fff3f6', '#e7f7d8', '#8d78dd'][S.v]); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 6; c.setLineDash([22, 16]); c.beginPath(); c.ellipse(CX, CY + 4, 330, 215, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      for (let i = 0; i < 9; i++) { const x = 60 + i * 135, y = 88 + (i % 2) * 8; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 68, 84); c.quadraticCurveTo(x, 104, x + 68, 84); c.stroke(); c.fillStyle = Party.COL[i % 6]; c.beginPath(); c.moveTo(x - 17, y); c.lineTo(x + 17, y); c.lineTo(x, y + 30); c.fill(); }
      emo(c, '🎺', 70, 190, 60); emo(c, '🥁', 1130, 190, 64);
    },
    draw(c, S, now, me) {
      const L = []; S.C.forEach((q, i) => L.push({ y: q.y - 6, f: () => {
        if (S.q === 1 && q.o < 0) { const g = 46 + Math.sin(now / 90) * 8; c.strokeStyle = 'rgba(255,245,120,.95)'; c.lineWidth = 7; c.beginPath(); c.ellipse(q.x, q.y + 6, g, g * 0.5, 0, 0, TAU); c.stroke(); }
        oval(c, q.x, q.y + 14, 40, 14, 'rgba(0,0,0,.2)'); if (S.v === 1) { const f = Math.cos(q.a) < 0 ? 1 : -1; c.save(); c.translate(q.x, q.y - 4); c.scale(f, 1); emo(c, '🐢', 0, 0, 86); c.restore(); }
        else { const col = ['#ff7aa8', 0, '#ffd23f'][S.v]; for (const k of [-24, 18]) { c.fillStyle = '#8a5a34'; c.fillRect(q.x + k, q.y - 8, 7, 24); } c.fillStyle = '#a97345'; rr(c, q.x - 29, q.y - 62, 58, 48, 12); c.fill(); c.fillStyle = col; rr(c, q.x - 22, q.y - 55, 44, 30, 9); c.fill(); oval(c, q.x, q.y - 10, 34, 13, '#8a5a34'); oval(c, q.x, q.y - 14, 32, 12, col); }
      } }));
      for (const p of S.P) L.push({ y: p.y, f: () => { c.globalAlpha = p.out ? 0.7 : 1; kid(c, p, p.x, p.y - (p.si >= 0 ? (S.v === 1 ? 26 : 12) : 0), { me: p === me, arms: p.si >= 0 ? 'up' : 0, s: p.out ? 0.9 : 1, noShadow: p.si >= 0 }); c.globalAlpha = 1; } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); if (S.ph === 'play' && S.q === 0) for (let i = 0; i < 5; i++) { const u = (now / 2600 + i / 5) % 1; c.globalAlpha = Math.sin(u * Math.PI); emo(c, i % 2 ? '🎵' : '🎶', 190 + i * 205 + Math.sin(u * 9 + i) * 26, 650 - u * 480, 44); c.globalAlpha = 1; }
      if (S.ph === 'play' && S.q === 1) { const z = 1 + Math.sin(now / 80) * 0.1; emo(c, '❗', CX, 135, 86 * z); }
    },
  };
})());
