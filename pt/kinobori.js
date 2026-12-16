// 🐒 きのぼり きょうそう: がめんの ひだり・みぎを タップして のぼる。とげ・はちのすの ある ほうを さけて！
// 0: じゃんぐる / 1: ゆきの き（とまって いると すべる）/ 2: おかしの とう（じゃまが おおい）
Party.add((() => {
  const { clamp, kid, emo, dot, oval, rr, grad, Art, aimBot } = Party;
  const TOP = 42, SH = 74, GY = 590;
  return {
    emoji: '🐒', hint: 'lr', time: 50, goal: TOP, pl: 'k~10 sd st*50 fin*50',
    init(S) {
      S.v = S.r % 3; S.H = []; let last = 0; for (let k = 0; k <= TOP; k++) { const de = S.v === 2 ? 0.5 : S.v === 1 ? 0.34 : 0.26 + k * 0.004; let h = k < 3 || k > TOP - 2 ? 0 : S.rng() < de ? (S.rng() < 0.5 ? 1 : 2) : 0; if (h && last && h !== last && k > 0 && S.rng() < 0.6) h = last; S.H.push(h); if (h) last = h; }
      S.P.forEach((p, i) => { p.x = 200 + i * 150; p.y = GY; p.k = 0; p.sd = i % 2; p.st = 0; p.fin = 0; p.cam = 0; p.cd = 0; p.sl = 0; }); S.fn = 0;
    },
    tap(S, p, x) {
      if (p.st > 0 || p.fin || p.cd > 0) return; p.cd = 0.09; p.sl = 0; p.sd = x < 600 ? 0 : 1; p.k = Math.floor(p.k) + 1;
      if (S.H[p.k] === p.sd + 1) { p.st = 0.85; p.k = Math.max(0, p.k - 1); p.er = 1; S.ev('hit', this.cx(S, p), 380); }
      else if (p.k >= TOP) { p.fin = S.t; S.fn++; p.score = TOP + 20 - S.fn * 3; S.ev('star', this.cx(S, p), 260); } else S.ev('ding', this.cx(S, p), -50, p.k * 14);
    },
    slip(S, p, dt) { if (S.v === 1 && !p.fin && p.k > 0) { p.sl += dt; if (p.sl > 0.8) { p.k = Math.max(0, p.k - dt * 2.2); } } },
    // ゲスト: すぐ のぼる。木の とげは みんな おなじ なので こたえも おなじ。ずれが つづいた ときだけ 子に あわせる
    own: {
      fix: { k: 1 }, on: (S, p) => !p.fin, init(S, M, p) { M.k = p._k || 0; M.st = 0; M.cd = 0; M.sl = 0; S.kb = 0; },
      sync(S, M, was, p, add) { const e = p._k - was.k; S.kb = Math.abs(e) > 0.7 ? S.kb + 1 : 0; if (S.kb >= 5) { add('k', e); S.kb = 0; M.st = 0; } },
      tap(S, M, x, y, p) {
        if (M.st > 0 || M.cd > 0 || M.k >= TOP) return false; M.cd = 0.12; M.sl = 0; M.sd = x < 600 ? 0 : 1; M.k = Math.floor(M.k) + 1; const X = Party.G.cx(S, p);
        if (S.H[M.k] === M.sd + 1) { M.st = 0.9; M.k = Math.max(0, M.k - 1); S.ev('hit', X, 380); } else if (M.k >= TOP) S.ev('star', X, 260); else S.ev('ding', X, -50, M.k * 14);
      },
      step(S, M, dt, p) { if (M.st > 0) M.st -= dt; if (M.cd > 0) M.cd -= dt; if (M.k < TOP) Party.G.slip(S, M, dt); },
    },
    after(S, dt, p, M) { if (M) { p.sd = M.sd; p.st = Math.max(0, M.st); } },
    step(S, dt) {
      for (const p of S.P) { if (p.st > 0) p.st -= dt; if (p.cd > 0) p.cd -= dt; this.slip(S, p, dt); if (!p.fin) p.score = Math.floor(p.k); }
      if (S.fn >= S.n - 1) { S.dl = (S.dl || 0) + dt; if (S.dl > 1.2) S.done = true; }
    },
    value: (S, p) => p.fin ? 1000 - p.fin : p.k,
    bot(S, p, dt) {
      if (p.fin || p.st > 0) return; p.th = (p.th === undefined ? 0.5 : p.th) - dt; if (p.th > 0) return; p.th = (0.50 - S.skill * 0.27) * (0.7 + Math.random() * 0.6); const h = S.H[Math.floor(p.k) + 1]; let sd = h === 1 ? 1 : h === 2 ? 0 : Math.random() < 0.5 ? 0 : 1; if (h && Math.random() < 0.17 * (1 - S.skill)) sd = 1 - sd; this.tap(S, p, sd ? 900 : 300);
    },
    // じぶんの きは まんなかに おおきく、ほかの ひとは りょうわき
    lay(S, p) { const m = Party.me() || S.P[0]; if (p === m) return { x: 600, w: 430, s: 1 }; const o = S.P.filter(q => q !== m), i = o.indexOf(p), n = o.length, half = Math.ceil(n / 2), L = i < half, k = L ? i : i - half, cnt = L ? half : n - half, span = 360, x0 = L ? 10 : 830; return { x: x0 + span * (k + 0.5) / cnt, w: span / cnt - 12, s: Math.min(0.72, span / cnt / 240) }; },
    cx(S, p) { return this.lay(S, p).x; },
    anim(S, dt) { for (const p of S.P) { p.cam += (p.k - p.cam) * Math.min(1, dt * 9); p.wk += Math.abs(p.k - (p.ok || 0)) * 22; p.ok = p.k; } },
    bg(c, S, R) {
      Art.sky(c, ...[['#8be0c8', '#d4f7dd'], ['#a9cdf2', '#eef7ff'], ['#ffc4e2', '#fff0d8']][S.v]);
      for (let i = 0; i < 46; i++) { const x = Party.V.x0 + R() * 1400, y = R() * 720, r = 50 + R() * 90; dot(c, x, y, r, [`rgba(60,160,110,${0.06 + R() * 0.1})`, `rgba(255,255,255,${0.12 + R() * 0.2})`, `rgba(255,255,255,${0.14 + R() * 0.2})`][S.v]); } for (let i = 0; i < 5; i++) Art.cloud(c, i * 290 + R() * 100, 120 + R() * 480, 0.8 + R() * 0.8, 0.5);
    },
    draw(c, S, now, me) {
      const th = [['#8a5a34', '#a97345', '#6d4526'], ['#7d8fa8', '#a7b8cd', '#5f7089'], ['#ff8fb8', '#ffd0e2', '#e0608f']][S.v];
      for (const p of S.P.slice().sort((a) => a === me ? 1 : -1)) {
        const { x, w, s } = this.lay(S, p), st = SH * s, y = (k) => 470 - (k - p.cam) * st, tw = 64 * s, mine = p === me;
        c.save(); rr(c, x - w / 2, 84, w, 620, 22); c.clip(); c.fillStyle = mine ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.22)'; c.fillRect(x - w / 2, 80, w, 640);
        const gy = y(0) + 40 * s; c.fillStyle = S.v === 1 ? '#f7fbff' : S.v === 2 ? '#c98d55' : '#73bb5b'; c.fillRect(x - w / 2, gy, w, 900);
        const ty = y(TOP) - 20 * s; c.fillStyle = th[0]; c.fillRect(x - tw / 2, Math.max(60, ty), tw, Math.min(800, gy + 8) - Math.max(60, ty)); c.fillStyle = th[1]; c.fillRect(x - tw / 2 + 8 * s, Math.max(60, ty), 13 * s, Math.min(800, gy) - Math.max(60, ty));
        const k0 = Math.max(0, Math.floor(p.cam - 5 / s)), k1 = Math.min(TOP, Math.ceil(p.cam + 7 / s));
        for (let k = k0; k <= k1; k++) {
          const Y = y(k); if (S.v === 2) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(x - tw / 2, Y + 18 * s); c.lineTo(x + tw / 2, Y - 10 * s); c.lineTo(x + tw / 2, Y + 8 * s); c.lineTo(x - tw / 2, Y + 36 * s); c.fill(); } else { c.strokeStyle = th[2]; c.lineWidth = 3 * s; c.beginPath(); c.arc(x, Y - 8 * s, tw * 0.38, 0.35, Math.PI - 0.35); c.stroke(); }
          const h = S.H[k]; if (h) { const d = h === 1 ? -1 : 1, bx = x + d * 88 * s; c.strokeStyle = th[0]; c.lineWidth = 15 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + d * tw * 0.4, Y - 24 * s); c.lineTo(bx, Y - 36 * s); c.stroke(); emo(c, S.v === 0 ? '🐝' : S.v === 1 ? '🧊' : '🌵', bx, Y - 40 * s, 62 * s); if (S.v === 0) dot(c, bx, Y - 40 * s, 0, '#000'); }
        }
        if (ty > 40) { const G = S.v === 2 ? '🍰' : S.v === 1 ? '🌟' : '🍌'; for (const [dx, dy, r] of [[-60, 6, 48], [60, 6, 48], [0, -26, 64]]) dot(c, x + dx * s, ty + dy * s, r * s, S.v === 2 ? '#ffe2ef' : S.v === 1 ? '#fff' : '#4fb05a'); emo(c, G, x, ty - 26 * s, 84 * s, Math.sin(now / 300) * 0.1); }
        const d = p.sd ? 1 : -1, f = p.fin > 0; if (f) kid(c, p, x, ty - 60 * s, { s: 1.5 * s, arms: 'up', z: Math.abs(Math.sin(now / 130)) * 26 * s, noShadow: 1, me: 0 });
        else { const hurt = p.st > 0; kid(c, p, x + d * 34 * s, y(p.k) + 34 * s + (hurt ? Math.sin(now / 25) * 4 : 0), { s: 1.45 * s, rot: hurt ? d * 0.5 : -d * 0.16, arms: 'up', noShadow: 1, dizzy: hurt }); }
        c.restore(); c.strokeStyle = p.c; c.lineWidth = mine ? 8 : 5; rr(c, x - w / 2, 84, w, 620, 22); c.stroke();
        const gx = x + w / 2 - 15; c.fillStyle = 'rgba(0,0,0,.15)'; rr(c, gx - 5, 130, 10, 540, 5); c.fill(); dot(c, gx, 130, 8, '#ffd23f'); dot(c, gx, 670 - 540 * clamp(p.k / TOP, 0, 1), 9, p.c);
      }
      if (S.ph !== 'result') for (const d of [-1, 1]) { const on = me && S.ph === 'play' && now - (me.lt || 0) < 130 && me.ls === d, x = 600 + d * 170, y = 630; dot(c, x, y, on ? 40 : 46, on ? me.c : 'rgba(255,255,255,.85)'); c.strokeStyle = me ? me.c : '#888'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 46, 0, 7); c.stroke(); c.fillStyle = on ? '#fff' : me ? me.d : '#666'; c.beginPath(); c.moveTo(x - 18, y + 10); c.lineTo(x + 18, y + 10); c.lineTo(x, y - 20); c.fill(); }
    },
    localTap(S, p, x) { p.lt = performance.now(); p.ls = x < 600 ? -1 : 1; },
  };
})());
