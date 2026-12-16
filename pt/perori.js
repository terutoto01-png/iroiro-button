// 👅 ぺろりんちょ: とんでいる むしを タップ。べろが のびて ぱくっ！ 🐝 は びりびり
// むしは うえから おりてきて、だれの まえにも おなじだけ くる
// 0: ひるの いけ / 1: はっぱが うごく / 2: よるの ほたる
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, Art } = Party;
  const hx = (S, i) => 600 + (i - (S.n - 1) / 2) * Math.min(250, 980 / S.n);
  const E = ['🪰', '🦋', '🐝', '🌟'], PT = [1, 2, 0, 5];
  return {
    emoji: '👅', hint: 'tap', time: 45, goal: 14, pl: 'x~ tn+50 tx ty st-50', lists: { F: 'id x~ y~ k' }, lead: 0.5,
    init(S) { S.v = S.r % 3; S.P.forEach((p, i) => { p.x = hx(S, i); p.y = 640; p.tn = 0; p.tx = 0; p.ty = 0; p.st = 0; }); S.F = []; S.sp = 0.2; for (let i = 0; i < 6; i++) this.spawn(S, S.rng); },
    span: (S) => { const h = (hx(S, 1) - hx(S, 0)) * 0.68; return [hx(S, 0) - h, hx(S, S.n - 1) + h]; },
    spawn(S, R) { const q = R(), k = q < 0.5 ? 0 : q < 0.76 ? 1 : q < 0.94 ? 2 : 3, l = R() < 0.5, [a, b] = this.span(S); S.F.push({ id: S.uid(), k, a: S.t ? 0 : 1.2, li: (k === 3 ? 4 : 7) + R() * 4, x: a + R() * (b - a), y: -300, vx: (l ? 1 : -1) * (60 + R() * 80) * (k === 3 ? 1.8 : 1) * (S.v === 1 ? 1.25 : 1), ph: R() * 6, by: 130 + R() * 330 }); },
    tap(S, p, x, y) { if (p.tn > 0 || p.st > 0) return; this.aim(p, x, y); S.ev('whoosh', p.x, 580); },
    aim(p, x, y) { const a = Math.atan2(y - 580, x - p.x), d = clamp(Math.hypot(x - p.x, y - 580), 60, 620); p.tx = p.x + Math.cos(a) * d; p.ty = 580 + Math.sin(a) * d; if (p.ty > 560) p.ty = 560; p.tn = 0.001; p.got = 0; },
    ext: (p) => p.tn <= 0 ? 0 : p.tn < 0.16 ? p.tn / 0.16 : Math.max(0, 1 - (p.tn - 0.16) / 0.24),
    before(S) { if (S.v === 1) for (const p of S.P) p.x = hx(S, p.i) + Math.sin(S.t * 0.7 + p.i * 2) * 55; },
    own: {
      on: (S, p) => !(p.st > 0), init(S, M) { M.tn = 0; M.lk = 0; },
      tap(S, M, x, y) { if (M.tn > 0 || M.lk > 0) return false; M.lk = 0.45; Party.G.aim(M, x, y); S.ev('whoosh', M.x, 580); },
      step(S, M, dt, p) {
        M.x = p.x; if (M.lk > 0) M.lk -= dt; if (M.tn <= 0) return; M.tn += dt; const e = Party.G.ext(M), x = M.x + (M.tx - M.x) * e, y = 580 + (M.ty - 580) * e;
        if (M.tn < 0.24) for (const f of S.F) if (!Party.hid(S, f.id) && Math.hypot(f.x - x, f.y - y) < 50 && M.got < 2) { Party.hide(S, f.id); M.got++; if (f.k === 2) S.ev('hit', x, y); else S.ev(f.k === 3 ? 'star' : 'eat', f.x, f.y, p.i + 1); } if (M.tn > 0.4) M.tn = 0;
      },
    },
    after(S, dt, p, M) { S.F = S.F.filter(f => !Party.hid(S, f.id)); if (M) { p.tn = M.tn; p.tx = M.tx; p.ty = M.ty; } },
    step(S, dt) {
      S.sp -= dt; if (S.sp <= 0 && S.F.length < 13) { S.sp = 0.55; this.spawn(S, Math.random); }
      const [lo, hi] = this.span(S); for (const f of S.F) { f.a += dt; f.x += f.vx * dt; if (f.x < lo) f.vx = Math.abs(f.vx); if (f.x > hi) f.vx = -Math.abs(f.vx); f.y = f.by + Math.sin(S.t * 2.2 + f.ph) * 46 - Math.max(0, 1.2 - f.a) ** 2 * 500 - Math.max(0, f.a - f.li) ** 2 * 500; } S.F = S.F.filter(f => f.a < f.li + 1.2);
      for (const p of S.P) {
        if (S.v === 1) p.x = hx(S, p.i) + Math.sin(S.t * 0.7 + p.i * 2) * 55; if (p.st > 0) p.st -= dt; if (p.tn <= 0) continue; p.tn += dt; const e = this.ext(p), x = p.x + (p.tx - p.x) * e, y = 580 + (p.ty - 580) * e;
        if (p.tn < 0.24) for (const f of S.F) if (!f.dead && Math.hypot(f.x - x, f.y - y) < 50 && p.got < 2) { f.dead = 1; p.got++; if (f.k === 2) { p.st = 1.5; S.ev('bad', p.x, 570); S.ev('hit', x, y); } else { p.score += PT[f.k]; S.ev(f.k === 3 ? 'star' : 'eat', f.x, f.y, p.i + 1); } }
        if (p.tn > 0.4) p.tn = 0;
      }
      S.F = S.F.filter(f => !f.dead);
    },
    bot(S, p, dt) {
      p.th = (p.th === undefined ? 0.5 + Math.random() : p.th) - dt; if (p.th > 0 || p.st > 0) return; p.th = 1.25 - S.skill * 0.7 + Math.random() * 0.5; const F = S.F.filter(f => (f.k !== 2 || Math.random() > 0.7 + S.skill * 0.3) && Math.hypot(f.x - p.x, f.y - 580) < 590).sort((a, b) => (Math.abs(a.x - p.x) - PT[a.k] * 60) - (Math.abs(b.x - p.x) - PT[b.k] * 60)); const f = F[0]; if (!f) return; const e = 105 - S.skill * 70; this.tap(S, p, f.x + f.vx * 0.15 * S.skill + (Math.random() - 0.5) * 2 * e, f.y + (Math.random() - 0.5) * e);
    },
    bg(c, S, R) {
      const N = S.v === 2; Art.sky(c, ...(N ? ['#14204d', '#31477f', '#4e6d8f'] : S.v ? ['#ffc38f', '#ffe7bd'] : ['#9fe3ff', '#e6fbff'])); if (N) { for (let i = 0; i < 70; i++) dot(c, R() * 1300 - 50, R() * 330, 1 + R() * 2, '#fff'); dot(c, 1020, 150, 46, '#fff3c4'); dot(c, 1002, 142, 40, '#1b2a5c'); } else for (let i = 0; i < 5; i++) Art.cloud(c, i * 280 + R() * 90, 130 + R() * 110, 0.8 + R() * 0.5, 0.8);
      Art.hills(c, 420, N ? '#274a5c' : '#a6db93', 30, 2); Art.hills(c, 465, N ? '#1f3d4c' : '#86c977', 18, 5); for (let i = 0; i < 26; i++) { const x = i * 52 - 60 + R() * 30, h = 60 + R() * 70; c.strokeStyle = N ? '#2c5a50' : '#5aa653'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 520); c.quadraticCurveTo(x + 4, 490, x + R() * 24 - 12, 520 - h); c.stroke(); if (i % 4 === 0) oval(c, x, 520 - h, 7, 19, '#8a5a34'); }
      c.fillStyle = N ? '#23557a' : '#54bfe8'; c.fillRect(Party.V.x0, 515, 3000, 400); for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; const x = R() * 1300 - 50, y = 530 + R() * 170; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 7, x + 36, y); c.stroke(); }
    },
    draw(c, S, now, me) {
      for (const p of S.P) {
        const e = this.ext(p); oval(c, p.x, 662, 88, 25, 'rgba(0,40,60,.25)'); oval(c, p.x, 655, 84, 23, '#3f9d4f'); oval(c, p.x, 651, 78, 19, '#62c26c'); c.strokeStyle = '#3f9d4f'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; c.beginPath(); c.moveTo(p.x, 651); c.lineTo(p.x + Math.cos(a) * 70, 651 + Math.sin(a) * 16); c.stroke(); }
        kid(c, p, p.x, 652, { s: 1.45, me: p === me, hat: 0, dizzy: p.st > 0, sq: e > 0 ? 0.94 : 1 });
        if (e > 0) { const x = p.x + (p.tx - p.x) * e, y = 580 + (p.ty - 580) * e; c.lineCap = 'round'; for (const [w, q] of [[22, '#c93a63'], [15, '#ff7fa3']]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(p.x, 584); c.lineTo(x, y); c.stroke(); } dot(c, x, y, 23, '#c93a63'); dot(c, x, y, 18, '#ff7fa3'); dot(c, x - 5, y - 6, 6, 'rgba(255,255,255,.6)'); }
        if (p.st > 0 && Math.sin(now / 30) > 0) emo(c, '⚡', p.x + 30, 560, 44);
      }
      for (const f of S.F) { const b = Math.sin(now / 40 + f.id) * 4; if (S.v === 2) { const g = c.createRadialGradient(f.x, f.y, 4, f.x, f.y, 50); g.addColorStop(0, f.k === 2 ? 'rgba(255,120,80,.55)' : 'rgba(255,250,150,.75)'); g.addColorStop(1, 'rgba(255,250,150,0)'); c.fillStyle = g; c.fillRect(f.x - 50, f.y - 50, 100, 100); } emo(c, E[f.k], f.x, f.y + b, f.k === 3 ? 64 : 54, Math.sin(now / 90 + f.id) * 0.16); }
    },
  };
})());
