// 🐑 ひつじ あつめ: ひつじは ちかづくと にげる。うしろから おいかけて じぶんの いろの さくへ いれる
// 3つの ばめん: はじめの むれ → よこから あたらしい むれ → ゆうがた、でっかい ひつじ（5てん）と きんいろ
// 0: まきば / 1: いわが ある・きんいろの こひつじ / 2: おおかみが さくの ひつじを おどかす
Party.add((() => {
  const { TAU, clamp, walk, sep, box, outCircle, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const PT = [1, 3, 5]; // しろ / きんいろ / でっかい
  const PW = 210, PH = 150, PEN = [[125, 180], [1075, 585], [1075, 180], [125, 585], [600, 600], [600, 165]];
  const inPen = (S, o, m = 0) => S.P.findIndex(p => Math.abs(o.x - p.hx) < PW / 2 - m && Math.abs(o.y - p.hy) < PH / 2 - m);
  return {
    emoji: '🐑', hint: 'drag', time: 72, goal: 14, pl: 'x~ y~', lists: { A: 'id x~ y~ k pn f' }, net: 'wx~ wy~ wv', lead: 2,
    init(S) {
      S.v = S.r % 3; S.P.forEach((p, i) => { [p.hx, p.hy] = PEN[i]; p.x = p.hx + (600 - p.hx) * 0.4; p.y = p.hy + (390 - p.hy) * 0.4; p.vx = p.vy = 0; });
      S.A = []; for (let i = 0; i < 8 + S.n; i++) { const a = S.rnd(0, TAU), r = S.rnd(30, 190); S.A.push({ id: i, x: 600 + Math.cos(a) * r * 1.4, y: 390 + Math.sin(a) * r * 0.8, k: S.v && i < 2 ? 1 : 0, pn: -1, f: 1, vx: 0, vy: 0, w: S.rnd(0, 6) }); }
      S.O = S.v === 1 ? [{ x: 380, y: 290, r: 46 }, { x: 820, y: 290, r: 46 }, { x: 380, y: 500, r: 46 }, { x: 820, y: 500, r: 46 }] : []; S.wx = -100; S.wy = 390; S.wt = 12; S.wg = null; S.wv = 0; S.wz = 0;
    },
    // つぎの むれが りょうがわから はいってくる
    wave(S) {
      S.wv++; S.wz = S.t; const K = S.wv === 1 ? (S.v === 1 ? [0, 1, 0, 1, 0, 0] : [0, 0, 0, 0, 1, 0]) : S.v === 1 ? [2, 2, 1, 1, 0, 0] : S.v === 2 ? [2, 0, 1, 0, 0, 1] : [2, 1, 0, 1, 0, 0]; if (S.n > 4) K.push(0, 0);
      const l0 = Math.random() < 0.5 ? 1 : 0; K.forEach((k, j) => { const l = (j + l0) % 2, q = Math.floor(j / 2); S.A.push({ id: S.A.length, x: l ? -110 - q * 55 : 1310 + q * 55, y: 345 + q * 45, k, pn: -1, f: l ? 1 : -1, vx: 0, vy: 0, w: Math.random() * 6, en: 1 }); });
      S.ev('whistle', 600, 390);
    },
    go(S, p, dt) { walk(p, dt, 250 * (p.cpu ? 0.75 + S.skill * 0.25 : 1)); box(p, 40, 110, 1160, 670); for (const o of S.O) outCircle(p, o, o.r + 20); },
    own: { fix: { x: 4, y: 4 }, step: (S, M, dt) => Party.G.go(S, M, dt) },
    step(S, dt) {
      for (const p of S.P) { this.go(S, p, dt); p.score = 0; } sep(S.P, 24);
      if (S.v === 2) { // おおかみ
        S.wt -= dt; if (!S.wg && S.wt <= 0) { const c = S.P.slice().sort((a, b) => b.sc - a.sc)[0]; if (c && c.sc) { S.wg = c; S.wx = c.hx < 600 ? -60 : 1260; S.wy = c.hy; S.ev('bad', c.hx, c.hy); } S.wt = 13; }
        if (S.wg) { const g = S.wg, d = Math.hypot(g.hx - S.wx, g.hy - S.wy); S.wl = (S.wl || 0) + dt; if (d > 20 && !S.wb) { S.wx += (g.hx - S.wx) / d * 150 * dt; S.wy += (g.hy - S.wy) / d * 150 * dt; } else S.wb = 1; if (S.wb) { S.wx += (g.hx < 600 ? -1 : 1) * 220 * dt; if (S.wx < -80 || S.wx > 1280) { S.wg = null; S.wb = 0; } } if (S.P.some(p => Math.hypot(p.x - S.wx, p.y - S.wy) < 60) && !S.wb) { S.wb = 1; S.ev('hit', S.wx, S.wy); } }
      }
      let free = 0; if (S.wv === 2) S.wt -= S.v === 2 ? dt * 0.2 : 0;
      for (const a of S.A) {
        const was = a.pn; a.pn = inPen(S, a, was >= 0 ? 4 : 14); let ax = 0, ay = 0; a.w += dt; const sp = [1, 1.35, 0.62][a.k];
        if (a.en) { free++; a.pn = -1; a.x += a.f * 190 * dt; if (a.x > 170 && a.x < 1030) { a.en = 0; a.vx = a.f * 150; } continue; }
        if (a.pn >= 0) {
          const p = S.P[a.pn]; p.score += PT[a.k]; if (was !== a.pn) { S.ev('coin', a.x, a.y - 20, a.pn + 1); } ax = (p.hx - a.x) * 1.6 + Math.sin(a.w * 1.3 + a.id) * 30; ay = (p.hy - a.y) * 1.6 + Math.cos(a.w + a.id) * 30;
          if (S.wg && Math.hypot(a.x - S.wx, a.y - S.wy) < 110) { ax = (600 - a.x) * 4; ay = (390 - a.y) * 4; a.x += (600 - a.x) * dt * 0.9; a.y += (390 - a.y) * dt * 0.9; }
        } else {
          free++; ax = Math.sin(a.w * 0.7 + a.id * 2) * 46; ay = Math.cos(a.w * 0.6 + a.id) * 40; let fl = 0;
          for (const p of S.P) { const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 135) { const f = (1 - d / 135) * 900 * sp + 130; ax += dx / d * f; ay += dy / d * f; fl = 1; } }
          if (fl) { if (a.x < 100) ax += 260; if (a.x > 1100) ax -= 260; if (a.y < 160) ay += 260; if (a.y > 620) ay -= 260; }
        }
        for (const b of S.A) if (b !== a) { const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; const R = a.k === 2 || b.k === 2 ? 56 : 40; if (d < R) { ax += dx / d * (R - d) * 14; ay += dy / d * (R - d) * 14; } }
        a.vx += (ax - a.vx) * Math.min(1, dt * 5); a.vy += (ay - a.vy) * Math.min(1, dt * 5); const v = Math.hypot(a.vx, a.vy), mx = 205 * sp; if (v > mx) { a.vx *= mx / v; a.vy *= mx / v; }
        a.x += a.vx * dt; a.y += a.vy * dt; box(a, 48, 120, 1152, 662); for (const o of S.O) outCircle(a, o, o.r + 18); if (Math.abs(a.vx) > 12) a.f = Math.sign(a.vx);
      }
      for (const p of S.P) p.sc = p.score; if (S.wv < 2 && (S.t > S.wz + 20 || free <= 2)) { this.wave(S); return; } if (!free && !S.wg) { S.dl = (S.dl || 0) + dt; if (S.dl > 1) S.done = true; } else S.dl = 0;
    },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.1 + (1 - S.skill) * 0.22; const F = S.A.filter(a => a.pn < 0 && !a.en); if (!F.length) { aimBot(p, 600, 390); return; }
      const far = (u) => dist(u, p) + Math.hypot(u.x - p.hx, u.y - p.hy) * 0.5 - (PT[u.k] - 1) * 45, a = F.sort((u, v) => far(u) - far(v))[0];
      const dx = a.x - p.hx, dy = a.y - p.hy, d = Math.hypot(dx, dy) || 1, bx = a.x + dx / d * 85, by = a.y + dy / d * 85, al = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dist(p, a) || 1) / d;
      if (al > 0.75) aimBot(p, a.x + dx / d * 46 + (Math.random() - 0.5) * 50 * (1 - S.skill), a.y + dy / d * 46); else { const s = Math.sign((p.x - a.x) * dy - (p.y - a.y) * dx) || 1; aimBot(p, clamp(bx + dy / d * s * 110, 50, 1150), clamp(by - dx / d * s * 110, 120, 660)); }
    },
    bg(c, S, R) {
      Art.sky(c, '#a9e07f', '#7fca5d'); for (let i = 0; i < 30; i++) oval(c, R() * 1300 - 50, 90 + R() * 620, 60 + R() * 90, 18 + R() * 26, 'rgba(255,255,255,.07)'); Art.tufts(c, R, 320, 'rgba(50,125,45,.45)'); Art.flowers(c, R, 40, undefined, 100);
      S.P.forEach(p => { const x = p.hx - PW / 2, y = p.hy - PH / 2; rr(c, x, y, PW, PH, 18); c.fillStyle = p.c + '55'; c.fill(); for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(230,190,90,.7)'; c.lineWidth = 3; const a = x + 20 + R() * (PW - 40), b = y + 20 + R() * (PH - 40); c.beginPath(); c.moveTo(a, b); c.lineTo(a + 14, b - 6); c.stroke(); } c.strokeStyle = '#fff'; c.lineWidth = 9; rr(c, x, y, PW, PH, 18); c.setLineDash([14, 12]); c.stroke(); c.setLineDash([]); c.strokeStyle = p.c; c.lineWidth = 5; c.stroke(); });
      for (const o of S.O) { oval(c, o.x + 5, o.y + 26, o.r, 20, 'rgba(0,0,0,.18)'); dot(c, o.x, o.y, o.r - 2, '#9aa0a6'); dot(c, o.x - 10, o.y - 12, o.r * 0.6, '#b8bec4'); } for (let i = 0; i < 8; i++) Art.tree(c, 260 + i * 100 + R() * 30, 108, 0.75, i % 2);
    },
    draw(c, S, now, me) {
      const sheep = (a) => {
        const w = now / 90 + a.id, mv = Math.hypot(a.x - (a.ox || a.x), a.y - (a.oy || a.y)); a.ox = a.x; a.oy = a.y; a.m = (a.m || 0) * 0.85 + mv * 0.15; const b = Math.min(1, a.m) * Math.abs(Math.sin(w)) * 6, gd = a.k === 1, s = [1, 0.8, 1.75][a.k], f = a.f || 1;
        oval(c, a.x, a.y + 14, 24 * s, 8 * s, 'rgba(0,0,0,.18)'); c.save(); c.translate(a.x, a.y - b - (a.k === 2 ? 10 : 0)); c.scale(f * s, s); c.fillStyle = '#4a4550'; for (const k of [-11, -4, 6, 12]) c.fillRect(k - 2, 6, 5, 10); const wool = gd ? '#ffd95a' : '#fff', sh = gd ? '#e6ac22' : '#dfe5ee';
        for (const [x, y, r] of [[-14, 0, 11], [0, 5, 13], [12, 1, 11]]) dot(c, x, y + 2, r, sh); for (const [x, y, r] of [[-13, -4, 11], [-3, -9, 13], [9, -7, 12], [2, 2, 13]]) dot(c, x, y, r, wool); oval(c, 20, -7, 8, 10, '#4a4550'); oval(c, 13, -13, 6, 3, '#4a4550', 0.5); dot(c, 22, -9, 2.4, '#fff'); dot(c, 23, -9, 1.3, '#000'); c.restore(); if (gd && Math.sin(now / 200 + a.id) > 0.8) emo(c, '✨', a.x, a.y - 26, 22);
      };
      if (S.wv) { c.fillStyle = S.wv === 1 ? 'rgba(255,205,90,.13)' : 'rgba(255,120,50,.2)'; c.fillRect(Party.V.x0 - 10, Party.V.y0 - 10, Party.V.x1 - Party.V.x0 + 20, 3000); }
      const L = [...S.A.map(a => ({ y: a.y, f: () => sheep(a) })), ...S.P.map(p => ({ y: p.y, f: () => kid(c, p, p.x, p.y, { me: p === me }) }))]; if (S.v === 2 && S.wx > -70 && S.wx < 1270) L.push({ y: S.wy, f: () => { oval(c, S.wx, S.wy + 24, 34, 11, 'rgba(0,0,0,.2)'); emo(c, '🐺', S.wx, S.wy - 8 - Math.abs(Math.sin(now / 90)) * 8, 70); } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f());
      S.P.forEach(p => { dot(c, p.hx, p.hy - PH / 2 + 2, 19, '#fff'); c.strokeStyle = p.c; c.lineWidth = 4; c.beginPath(); c.arc(p.hx, p.hy - PH / 2 + 2, 19, 0, TAU); c.stroke(); emo(c, p.av, p.hx, p.hy - PH / 2 + 2, 26); });
    },
  };
})());
