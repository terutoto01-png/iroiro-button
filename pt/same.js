// 🦈 さめが きた: ひとりが さめ（👑）。ほかの ひとは およいで ⭐ を あつめる。しまの うえは あんぜん
// しまは のって いると ぐらぐら して しずむ（しばらくすると もどる）。さめは ラウンドごとに こうたい
// 0 なんごくの うみ / 1 ながれの ある うみ / 2 ゆうやけ: しまが うごく
// 3 おおきな いかだ: みんなで 1つ。だんだん ちいさく なる / 4 たからの うみ: 💎 を もって しまに かえると 3てん（もつと おそい）
// 0〜3 は さいごの 14びょうに 🌟（3てん。さめも たべられる）が ふる
Party.add((() => {
  const { TAU, clamp, walk, sep, box, outCircle, kid, emo, dot, oval, Art, aimBot, dist } = Party;
  const I5 = [[220, 240], [980, 240], [600, 395], [220, 565], [980, 565]], LAY = [I5, I5, I5, [[600, 395]], [[600, 235], [600, 565], [600, 400]]], HOLD = 3;
  const rad = (S, t) => S.v === 3 ? clamp(196 - t * 2.7, 82, 196) : 66;
  const pos = (S, k, t) => ({ x: LAY[S.v][k][0] + (S.v === 2 ? Math.sin(t * 0.45 + k * 1.9) * 70 : 0), y: LAY[S.v][k][1] + (S.v === 2 ? Math.cos(t * 0.38 + k * 1.3) * 34 : 0) });
  return {
    emoji: '🦈', hint: 'drag', time: 50, lv: 5, goal: 14, pl: 'x~ y~ a@100 st-50 iv-50 hd', net: 'g', lists: { I: 'st*50 dn-50', C: 'id x y k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.fin = 0; S.g = (S.r + 1 + (Party.medley ? S.seed : 0)) % S.n; S.I = LAY[S.v].map(() => ({ st: 0, dn: 0 })); S.C = []; S.ct = 0; let k = 0; const at = [0, 1, 3, 4, 2];
      S.P.forEach((p) => { p.a = 0; p.st = p.iv = 0; p.vx = p.vy = 0; p.is = -1; p.hd = 0; if (p.i === S.g) { p.x = 600; p.y = 250; } else { const n = S.I.length, q = pos(S, n > 4 ? at[k % 5] : k % n, 0), a = k * 1.7, d = n === 1 ? 90 : k >= n ? 34 : 0; p.x = q.x + Math.cos(a) * d; p.y = q.y + Math.sin(a) * d * 0.7; k++; } }); for (let i = 0; i < 6; i++) this.star(S, S.rng);
    },
    star(S, R, k = S.v === 4 ? 2 : 1) { let x, y, g = 0; do { x = 90 + R() * 1020; y = 165 + R() * 480; if (S.v === 4) x = (x < 600 ? 90 : 890) + R() * 220; } while (g++ < 40 && (LAY[S.v].some((q) => Math.hypot(q[0] - x, q[1] - y) < (S.v === 3 ? 235 : S.v === 2 ? 150 : 112)) || S.C.some(o => Math.hypot(o.x - x, o.y - y) < 120))); S.C.push({ id: S.uid(), x, y, k }); },
    land(S, p) { for (let k = 0; k < S.I.length; k++) { const q = pos(S, k, S.t); if (!(S.I[k].dn > 0) && Math.hypot(p.x - q.x, (p.y - q.y) * 1.25) < rad(S, S.t)) return k; } return -1; },
    go(S, p, dt) {
      const sh = p.i === S.g, k = this.land(S, p), cp = p.cpu ? 0.84 + S.skill * 0.14 : 1; walk(p, dt, (sh ? (p.yum > 0 ? 130 : 280) : k >= 0 ? 265 : p.hd ? 172 : 214) * cp, sh ? 3.4 : 8); if (p.yum > 0) p.yum -= dt;
      if (S.v === 1 && k < 0) { p.x += Math.sin(S.t * 0.5) * 52 * dt; p.y += Math.cos(S.t * 0.37) * 26 * dt; } box(p, 60, 135, 1140, 660); if (sh) for (let i = 0; i < S.I.length; i++) if (!(S.I[i].dn > 0)) outCircle(p, pos(S, i, S.t), rad(S, S.t) + 26);
      if (Math.hypot(p.vx, p.vy) > 20) p.a = Math.atan2(p.vy, p.vx);
    },
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => !(p.st > 0), init(S, M) { M.vx = M.vy = 0; M.yum = 0; M.got = 0; },
      step(S, M, dt, p) { Party.G.go(S, M, dt); for (const o of S.C) if ((p.i !== S.g || o.k === 3) && !Party.hid(S, o.id) && !(o.k === 2 && (p.hd || M.got > S.t)) && Math.hypot(o.x - M.x, o.y - M.y) < 46) { Party.hide(S, o.id); if (o.k === 2) { M.got = S.t + 1; S.ev('pop', o.x, o.y); } else S.ev('coin', o.x, o.y, p.i + 1); } },
    },
    after(S, dt, p, M) { if (M) p.a = M.a; S.C = S.C.filter(o => !Party.hid(S, o.id)); },
    step(S, dt) {
      const g = S.P[S.g], H = S.P.filter(p => p !== g), cnt = [0, 0, 0, 0, 0], gs = S.C.find(o => o.k === 3 && dist(o, g) < 56); if (gs) { gs.g = 1; g.score += 3; S.ev('star', gs.x, gs.y); S.ev('coin', gs.x, gs.y, g.i + 1); } for (const p of S.P) { p.st = Math.max(0, p.st - dt); p.iv = Math.max(0, p.iv - dt); if (p.st > 0) { p.vx = p.vy = 0; p.go = 0; } else this.go(S, p, dt); } sep(H, 20);
      for (const h of H) { const k = this.land(S, h); if (k >= 0) cnt[k]++; h.is = k; if (h.st <= 0) { const o = S.C.find(q => !q.g && !(q.k === 2 && h.hd) && dist(q, h) < 46); if (o) { o.g = 1; if (o.k === 2) { h.hd = 1; S.ev('pop', o.x, o.y); } else { h.score += o.k; S.ev(o.k > 1 ? 'star' : 'coin', o.x, o.y, h.i + 1); } } if (h.hd && k >= 0) { h.hd = 0; h.score += 3; S.ev('star', h.x, h.y - 60); S.ev('coin', h.x, h.y - 60, h.i + 1); } } }
      if (S.v !== 3) S.I.forEach((q, k) => { if (q.dn > 0) { q.dn -= dt; return; } q.st = Math.max(0, q.st + (cnt[k] ? dt * (0.75 + 0.25 * cnt[k]) : -dt * 0.7)); if (q.st > HOLD) { q.st = 0; q.dn = 3.6; const c = pos(S, k, S.t); S.ev('splash', c.x, c.y); } });
      if (S.t > 1) for (const h of H) if (h.st <= 0 && h.iv <= 0 && h.is < 0 && dist(h, g) < 54) { h.st = S.v ? 2.1 : 1.6; h.iv = h.st + 2.4; g.score += h.hd ? 3 : S.v === 4 ? 2 : 1; h.hd = 0; g.yum = 0.75 + (S.n - 4) * 1.1; S.ev('splash', h.x, h.y); S.ev('eat', h.x, h.y - 20, g.i + 1); S.ev('bad', h.x, h.y - 60); }
      S.C = S.C.filter(o => !o.g); if (S.v !== 4 && !S.fin && S.t > 36) { S.fin = 1; for (let i = 0; i < 3; i++) this.star(S, Math.random, 3); S.ev('star', 600, 300); } S.ct -= dt; if (S.ct <= 0 && S.C.length < 4 + S.n / 2) { S.ct = 1; this.star(S, Math.random); }
    },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0 || p.st > 0) return; p.th = 0.12 + (1 - S.skill) * 0.24; const g = S.P[S.g];
      if (p === g) {
        const T = S.P.filter(h => h !== g && h.iv <= 0.3 && h.is < 0).sort((a, b) => dist(a, g) - dist(b, g))[0]; const G3 = S.C.filter(o => o.k === 3).sort((a, b) => dist(a, g) - dist(b, g))[0]; if (G3 && (!T || dist(G3, g) < dist(T, g) + 120)) { aimBot(p, G3.x, G3.y); return; } if (T) { aimBot(p, T.x + (T.vx || 0) * 0.25, T.y + (T.vy || 0) * 0.25); return; }
        const q = S.I.map((o, k) => [o.st, k]).sort((a, b) => b[0] - a[0])[0], c = pos(S, q[1], S.t), a = Math.atan2(g.y - c.y, g.x - c.x) + 0.5; aimBot(p, c.x + Math.cos(a) * 130, c.y + Math.sin(a) * 110); return;
      }
      const d = dist(p, g), L = S.I.map((o, k) => ({ o, k, c: pos(S, k, S.t) })).filter(q => !(q.o.dn > 0) && q.o.st < HOLD * 0.75 && (S.I.length < 2 || q.k !== p.is || q.o.st < 1)).sort((a, b) => dist(a.c, p) - dist(b.c, p)), safe = p.is >= 0 && S.I[p.is].st < HOLD * (0.6 + S.skill * 0.25);
      if (p.iv <= 0.5 && d < 215 && Math.random() < 0.5 + S.skill * 0.45) {
        if (safe) { aimBot(p, p.x, p.y); p.in.d = 0; p.go = 0; return; } const q = L.find(q => q.k !== p.is); if (q) { aimBot(p, q.c.x, q.c.y); return; } aimBot(p, clamp(p.x * 2 - g.x, 70, 1130), clamp(p.y * 2 - g.y, 150, 650)); return;
      }
      if (p.hd && L[0]) { aimBot(p, L[0].c.x, L[0].c.y); return; } const w = (o) => dist(o, p) - dist(o, g) * 0.5 - (o.k === 3 ? 120 : 0), o = S.C.slice().sort((a, b) => w(a) - w(b))[0]; if (o) aimBot(p, o.x, o.y);
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#5fd3ee', '#2f9fd8'], ['#57c2c9', '#2a7fa5'], ['#ff9f7a', '#b85a8a'], ['#7fd9c4', '#2c8f9c'], ['#5a86d8', '#2b4a9c']][S.v]); for (let i = 0; i < 46; i++) oval(c, V.x0 + R() * 1400, R() * 740, 50 + R() * 110, 14 + R() * 24, `rgba(255,255,255,${0.04 + R() * 0.07})`);
      c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = 3; for (let i = 0; i < 90; i++) { const x = V.x0 + R() * 1400, y = 80 + R() * 640; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 16, y - 8, x + 32, y); c.quadraticCurveTo(x + 48, y + 8, x + 64, y); c.stroke(); }
    },
    draw(c, S, now, me) {
      const t = now / 1000, g = S.P[S.g], T = S.ph === 'intro' ? 0 : S.t, L = [], L2 = [];
      if (S.v === 1) { const a = Math.atan2(Math.cos(T * 0.37) * 26, Math.sin(T * 0.5) * 52); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const u = (t * 0.5 + i / 12) % 1, x = 100 + (i * 317) % 1000 + Math.cos(a) * u * 130, y = 170 + (i * 173) % 470 + Math.sin(a) * u * 90; c.globalAlpha = Math.sin(u * Math.PI) * 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 32); c.stroke(); } c.globalAlpha = 1; }
      S.I.forEach((o, k) => {
        const IR = rad(S, T), q = pos(S, k, T), dn = o.dn > 0, u = dn ? clamp(Math.max((o.dn - 3.2) / 0.4, 1 - o.dn / 0.5), 0, 1) : 1, w = o.st / HOLD, sx = w > 0.5 ? Math.sin(now / 22) * (w - 0.5) * 14 : 0;
        if (u <= 0) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; c.setLineDash([10, 10]); c.beginPath(); c.ellipse(q.x, q.y, IR, IR / 1.25, 0, 0, TAU); c.stroke(); c.setLineDash([]); return; }
        const r = IR * (0.7 + 0.3 * u); c.save(); c.globalAlpha = u; c.translate(q.x + sx, q.y + (1 - u) * 16 + w * 6); oval(c, 0, 10, r + 16, r / 1.25 + 12, 'rgba(255,255,255,.45)'); oval(c, 0, 8, r + 4, r / 1.25 + 4, '#c99d5c'); oval(c, 0, 0, r + 4, r / 1.25 + 4, w > 0.6 ? '#f2c28a' : '#f9e2a6'); oval(c, -6, -6, r * 0.6, r * 0.44, '#8ed16b'); c.restore();
        L.push({ y: q.y - 18, f: () => { c.globalAlpha = u; emo(c, '🌴', q.x - (S.v === 3 ? IR * 0.55 : 26) + sx, q.y - 52 + w * 6, 78, sx * 0.02); c.globalAlpha = 1; } });
      });
      for (const o of S.C) L.push({ y: o.y, f: () => { oval(c, o.x, o.y + 10, 24, 8, 'rgba(255,255,255,.45)'); emo(c, o.k === 2 ? '💎' : o.k === 3 ? '🌟' : '⭐', o.x, o.y - 4 + Math.sin(t * 3 + o.id) * 5, o.k === 3 ? 60 : o.k === 2 ? 46 : 40, Math.sin(t * 2 + o.id) * 0.2); } });
      for (const p of S.P) if (p !== g) L.push({ y: p.y, f: () => {
        if (p.iv > 0 && p.st <= 0 && Math.sin(now / 45) < -0.3) return; if (p.hd) L2.push(p); if (this.land(S, p) >= 0) { kid(c, p, p.x, p.y, { me: p === me }); return; }
        const b = Math.sin(t * 5 + p.i) * 3; c.save(); c.beginPath(); c.rect(p.x - 90, p.y - 220, 180, 214); c.clip(); kid(c, p, p.x, p.y + 20 + b, { noShadow: 1, arms: 'up', dizzy: p.st > 0, rot: p.st > 0 ? now / 120 : 0, noArrow: 1 }); c.restore();
        oval(c, p.x, p.y - 4, 33, 12, 'rgba(255,255,255,.55)'); c.strokeStyle = '#ff5a5a'; c.lineWidth = 9; c.beginPath(); c.ellipse(p.x, p.y - 8 + b * 0.5, 27, 11, 0, 0.1, Math.PI - 0.1); c.stroke(); c.strokeStyle = '#fff'; c.setLineDash([9, 12]); c.stroke(); c.setLineDash([]);
        if (p === me) { c.strokeStyle = p.c; c.lineWidth = 4; c.beginPath(); c.ellipse(p.x, p.y, 42 + Math.sin(t * 6) * 3, 18, 0, 0, TAU); c.stroke(); Party.arrow(c, p, p.x, p.y - 80); }
      } });
      L.push({ y: g.y, f: () => {
        const f = Math.cos(g.a) < 0 ? 1 : -1, b = Math.sin(t * 4) * 4, k = g.yum > 0 ? 1.15 : 1; oval(c, g.x, g.y + 14, 62, 18, 'rgba(0,40,80,.3)'); for (let i = 0; i < 3; i++) oval(c, g.x - Math.cos(g.a) * (50 + i * 24), g.y + 10 - Math.sin(g.a) * (40 + i * 18), 16 - i * 4, 6, `rgba(255,255,255,${0.5 - i * 0.14})`);
        c.save(); c.translate(g.x, g.y - 12 + b); c.scale(f * k, k); c.rotate(-clamp(Math.sin(g.a) * 0.5, -0.5, 0.5)); emo(c, '🦈', 0, 0, 112); c.restore(); const X = g.x + f * 12, Y = g.y - 60 + b; dot(c, X, Y, 23, g.c); dot(c, X, Y, 19, '#fff'); emo(c, g.av, X, Y, 32); emo(c, '👑', X, Y - 30, 26);
        if (g === me) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.ellipse(g.x, g.y + 12, 66 + Math.sin(t * 6) * 3, 22, 0, 0, TAU); c.stroke(); Party.arrow(c, g, X, Y - 52); }
      } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); for (const p of L2) emo(c, '💎', p.x + 30, p.y - 48 + Math.sin(t * 5) * 3, 38); if (S.ph === 'intro') { const z = 1 + Math.sin(now / 160) * 0.06; dot(c, 880, 300, 66 * z, g.c); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(880, 300, 66 * z, 0, TAU); c.stroke(); emo(c, g.av, 880, 300, 80 * z); emo(c, '🦈', 960, 250, 88); }
    },
  };
})());
