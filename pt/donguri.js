// 🐿️ どんぐり どろぼう: 🌰 を ひろって じぶんの きりかぶへ はこぶ。るすの きりかぶからは とって いける
// もちぬしが いる きりかぶからは とれない。たくさん もつほど おそく なる（4こ まで）
// 0 あきの もり / 1 どんぐりの あめ / 2 よる: 🦉 が たくさん もって いる ひとを ねらう
// 3 かわ: まんなかの かわは はし 2つでしか わたれない（むこうぎしを ゆびさすと きしに そって はしへ いく）。どんぐりは かわの むこうに かたまって おちる（ひだり・みぎ こうたい）
// 4 おおきな き: 木に さわると ゆれて どんぐりが おちる（みんなで ゆらすと はやい）。さいごに きんの どんぐり（3こぶん。はこばなくて いい）
Party.add((() => {
  const { TAU, clamp, walk, sep, box, outCircle, kid, emo, dot, oval, Art, aimBot, dist } = Party;
  const NEST = [[125, 200], [1075, 600], [1075, 200], [125, 600], [600, 625], [600, 165]], NR = 74, MAX = 4;
  const RK = [[400, 280, 38], [800, 280, 38], [400, 520, 38], [800, 520, 38]], ROCK = [RK, [[600, 400, 56]], [[420, 400, 46], [780, 400, 46]], [], [[600, 390, 74]]];
  const BR = [270, 530], BW = 46, RV = 62; // 3: はしの y・はばの はんぶん・かわの はばの はんぶん
  const river = (S, p, dt) => { if (S.v !== 3) return; const b = BR.some(y => Math.abs(p.y - y) < BW), d = p.x - 600; if (Math.abs(d) >= RV) return; if (b) return; const near = BR.slice().sort((a, b) => Math.abs(a - p.y) - Math.abs(b - p.y))[0], e = Math.abs(p.y - near) - BW; if (e < RV - Math.abs(d)) p.y = near + Math.sign(p.y - near) * BW; else { p.x = 600 + (d < 0 ? -RV : RV); if ((p.in.x - 600) * d < 0) p.y += Math.sign(near - p.y) * Math.min(Math.abs(near - p.y), 230 * dt); } };
  return {
    emoji: '🐿️', hint: 'drag', time: 58, lv: 5, goal: 28, pl: 'x~ y~ cn ns st-50', net: 'ox~ oy~ oz~ rx ry rt-50 sk*50', lists: { A: 'id x y k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.sk = 0; S.sd = S.rng() < 0.5 ? 0 : 1; S.fin = 0; S.O = ROCK[S.v].map(([x, y, r]) => ({ x, y, r })); S.A = []; S.at = 0; S.ox = 600; S.oy = -240; S.oz = 200; S.ot = 7; S.og = -1; S.rx = 600; S.ry = 400; S.rt = 0; S.rn = 9;
      S.P.forEach((p, i) => { [p.hx, p.hy] = NEST[i]; p.x = p.hx + (600 - p.hx) * 0.2; p.y = p.hy + (400 - p.hy) * 0.2; p.cn = 0; p.ns = 0; p.st = 0; p.vx = p.vy = 0; p.dt = 0; }); for (let i = 0; i < 9; i++) this.nut(S, S.rng);
    },
    nut(S, R, x0, y0, k = 0) { let x, y, g = 0; if (S.v === 3 && x0 === undefined) { const s = R() < 0.8 ? S.sd : 1 - S.sd; x0 = s ? 800 + R() * 60 : 400 - R() * 60; y0 = 400 + (R() - 0.5) * 260; } if (S.v === 4 && x0 === undefined) { const a = R() * TAU; x0 = 600 + Math.cos(a) * 330; y0 = 400 + Math.sin(a) * 170; } do { x = x0 === undefined ? 270 + R() * 660 : x0 + (R() - 0.5) * 190; y = y0 === undefined ? 235 + R() * 330 : y0 + (R() - 0.5) * 150; } while (g++ < 30 && (S.O.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 26) || S.A.some(o => Math.hypot(o.x - x, o.y - y) < 34))); S.A.push({ id: S.uid(), x: clamp(x, 80, 1120), y: clamp(y, 160, 640), k }); },
    go(S, p, dt) { walk(p, dt, (292 - p.cn * 27) * (p.cpu ? 0.82 + S.skill * 0.15 : 1)); box(p, 55, 130, 1145, 665); for (const o of S.O) outCircle(p, o, o.r + 18); river(S, p, dt); },
    // ゲスト: ひろった ぶんは すぐ あたまに のせる（S.pk = まだ 子の こたえが きて いない ぶん、S.cr = 子の こたえ）
    before(S, dt, p) { if (S.cq !== S.sn) { S.cq = S.sn; S.cr = p.cn; } const L = Math.min(0.6, Party.rtt + 0.1); S.pk = (S.pk || []).filter(t => S.t - t < L && S.t >= t); },
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => !(p.st > 0), init(S, M) { M.vx = M.vy = 0; },
      step(S, M, dt, p) { M.cn = Math.min(MAX, S.cr + S.pk.length); Party.G.go(S, M, dt); if (M.cn < MAX) for (const o of S.A) if (!Party.hid(S, o.id) && Math.hypot(o.x - M.x, o.y - M.y) < 44) { Party.hide(S, o.id); if (!o.k) S.pk.push(S.t); S.ev('pop', o.x, o.y, p.i + 1); break; } },
    },
    after(S, dt, p) { S.A = S.A.filter(o => !Party.hid(S, o.id)); p.cn = Math.min(MAX, S.cr + S.pk.length); },
    step(S, dt) {
      for (const p of S.P) {
        if (p.st > 0) { p.st -= dt; p.go = 0; p.vx = p.vy = 0; continue; } this.go(S, p, dt); p.dt -= dt;
        if (p.cn < MAX) { const o = S.A.find(q => !q.g && dist(q, p) < 44); if (o) { o.g = 1; if (o.k) { p.ns += 3; S.ev('star', o.x, o.y); S.ev('coin', o.x, o.y, p.i + 1); } else { p.cn++; S.ev('pop', o.x, o.y, p.i + 1); } } }
        if (p.dt <= 0) for (const q of S.P) if (Math.hypot(p.x - q.hx, p.y - q.hy) < NR) {
          if (q === p) { if (p.cn > 0) { p.cn--; p.ns++; p.dt = 0.11; S.ev('coin', p.hx, p.hy - 20, p.i + 1); } }
          else if (q.ns > 0 && p.cn < MAX && Math.hypot(q.x - q.hx, q.y - q.hy) > NR + 8) { q.ns--; p.cn++; p.dt = 0.45; S.ev('whoosh', q.hx, q.hy); S.ev('heart', p.x, p.y - 70); }
        }
      } S.A = S.A.filter(o => !o.g); sep(S.P, 21); for (const p of S.P) p.score = p.ns;
      S.at -= dt; if (S.at <= 0 && S.A.length < 7 + S.n) { S.at = (S.v === 4 ? 1.25 : 0.62) - S.n * 0.03; this.nut(S, Math.random); }
      if (S.v === 3) { const k = Math.floor(S.t / 12); if (k !== S.sk) { S.sk = k; S.sd = 1 - S.sd; for (let i = 0; i < 6; i++) this.nut(S, Math.random); S.ev('ding', S.sd ? 830 : 370, 400, 300); } }
      if (S.v === 4) { const n = S.P.filter(p => !(p.st > 0) && Math.hypot(p.x - 600, p.y - 390) < 112).length; S.sk += dt * (n ? 0.3 + n * 0.3 : -0.4); if (S.sk < 0) S.sk = 0; if (S.sk >= 1) { S.sk = 0; if (S.A.length < 22) for (let i = 0; i < 4 + n; i++) { const a = Math.random() * TAU, d = 165 + Math.random() * 50; this.nut(S, Math.random, 600 + Math.cos(a) * d, 390 + Math.sin(a) * d * 0.8); } S.ev('boom', 600, 330); } }
      if (!S.fin && S.t > 44) { S.fin = 1; for (let i = 0; i < 2; i++) this.nut(S, Math.random, S.v === 3 ? (i ? 760 : 440) : 600 + (i ? 210 : -210), 400, 1); S.ev('star', 600, 400); }
      if (S.v === 1) {
        S.rn -= dt; if (S.rt > 0) { S.rt -= dt; if (S.rt <= 0) { for (let i = 0; i < 8; i++) this.nut(S, Math.random, S.rx, S.ry); S.ev('boom', S.rx, S.ry); } }
        else if (S.rn <= 0) { S.rn = 11; S.rt = 1.8; S.rx = 300 + Math.random() * 600; S.ry = 260 + Math.random() * 280; S.ev('ding', S.rx, S.ry, 300); }
      }
      if (S.v === 2) {
        S.ot -= dt; if (S.og < 0 && S.ot <= 0) { const q = S.P.slice().sort((a, b) => b.cn - a.cn)[0]; if (q.cn >= 2) { S.og = q.i; S.oz = 230; S.ox = q.x < 600 ? 1280 : -80; S.oy = q.y - 60; S.ob = 0; S.ol = 0; S.ev('whoosh', q.x, q.y); } }
        if (S.og >= 0) {
          const q = S.P[S.og], d = Math.hypot(q.x - S.ox, q.y - S.oy) || 1; S.ol += dt;
          if (!S.ob) { S.ox += (q.x - S.ox) / d * 300 * dt; S.oy += (q.y - S.oy) / d * 300 * dt; S.oz += (clamp(d * 0.5, 20, 230) - S.oz) * Math.min(1, dt * 5); if (d < 46) { S.ob = 1; const n = q.cn; q.cn = 0; q.st = 0.9; for (let i = 0; i < n; i++) this.nut(S, Math.random, q.x, q.y); S.ev('hit', q.x, q.y - 40); S.ev('bad', q.x, q.y - 60); } else if (S.ol > 4.5 || q.cn === 0) S.ob = 1; }
          else { S.oz += 190 * dt; S.oy -= 260 * dt; if (S.oy < -240) { S.og = -1; S.ot = 6; } }
        }
      }
    },
    // 3: かわを こえる ときは ちかい はしへ / 4: どんぐりが たりないと 木を ゆらす
    bot(S, p, dt) {
      const lx = p.in.x; p.in.x = null; this.think(S, p, dt); if (p.in.x !== null) { p.gx = p.in.x; p.gy = p.in.y; } else p.in.x = lx; if (S.v !== 3 || !p.in.d || p.gx === undefined) return; const tx = p.gx, s = Math.sign(p.x - 600) || 1;
      if ((tx - 600) * s < 0 || Math.abs(p.x - 600) < RV + 4) { const g = (y) => Math.abs(y - p.y) + Math.abs(y - p.gy), y = BR.slice().sort((a, b) => g(a) - g(b))[0], on = Math.abs(p.y - y) < BW - 12; aimBot(p, on ? 600 + Math.sign(tx - 600) * (RV + 50) : 600 + s * (RV + 22), y); p.th = Math.min(p.th, 0.12); }
    },
    think(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0 || p.st > 0) return; p.th = 0.18 + (1 - S.skill) * 0.3; const home = () => aimBot(p, p.hx, p.hy), left = this.time - S.t;
      if (p.cn >= 2 + Math.round(S.skill * 2) || (p.cn > 0 && (left < 6 || p.hm || Math.hypot(p.x - p.hx, p.y - p.hy) < 190))) { p.hm = true; home(); return; } p.hm = false;
      if (!(p.sc > S.t)) { p.sc = S.t + 2.5; const w = (q) => Math.hypot(q.hx - p.x, q.hy - p.y), R = S.P.filter(q => q !== p && q.ns >= 3 && Math.hypot(q.x - q.hx, q.y - q.hy) > 240).sort((a, b) => w(a) - w(b))[0]; p.sl = R && Math.random() < 0.22 + S.skill * 0.15 ? R.i : -1; }
      if (p.sl >= 0) { const q = S.P[p.sl]; if (q.ns > 0 && Math.hypot(q.x - q.hx, q.y - q.hy) > 150) { aimBot(p, q.hx, q.hy); return; } p.sl = -1; }
      const w = (o) => dist(o, p) - o.k * 200 + (S.v === 3 && (o.x - 600) * (p.x - 600) < 0 ? 150 : 0) + (o.id * 13 + p.i * 37) % 70, o = S.A.slice().sort((a, b) => w(a) - w(b))[0]; if (S.v === 4 && (!o || dist(o, p) > 260) && (p.i + Math.floor(S.t / 6)) % 2) { const a = Math.atan2(p.y - 390, p.x - 600); aimBot(p, 600 + Math.cos(a) * 96, 390 + Math.sin(a) * 96); } else if (o) aimBot(p, o.x, o.y); else home();
    },
    bg(c, S, R) {
      Art.sky(c, ...[['#f0c878', '#d99a4e'], ['#c9d070', '#93a84a'], ['#4f5f8f', '#39456f'], ['#b9d077', '#86a94e'], ['#f3b56a', '#cf8040']][S.v]); for (let i = 0; i < 130; i++) { const x = Party.V.x0 + R() * 1400, y = 90 + R() * 620; oval(c, x, y, 9 + R() * 6, 5, [['#d9662a', '#e8a12f', '#b5501f'], ['#7f9a3a', '#b7bf50', '#d9a13a'], ['#5f6fa5', '#48578a', '#7a6a9a'], ['#8fae4a', '#c9c25a', '#d9a13a'], ['#e0602a', '#f0a12f', '#c0441f']][S.v][i % 3], R() * 3); }
      Art.tufts(c, R, 120, 'rgba(90,60,20,.3)'); for (let i = 0; i < 10; i++) Art.tree(c, 20 + i * 130, 108, 0.85, S.v === 2 ? 1 : i % 2); if (S.v !== 3) oval(c, 600, 400, 380, 220, 'rgba(255,255,255,.1)');
      if (S.v === 3) {
        c.fillStyle = '#c9a86a'; c.fillRect(600 - RV - 12, 118, RV * 2 + 24, 700); c.fillStyle = '#58b4e6'; c.fillRect(600 - RV, 118, RV * 2, 700); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 4; for (let i = 0; i < 26; i++) { const x = 600 - RV + 10 + R() * (RV * 2 - 40), y = 140 + R() * 540; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y + 12, x, y + 24); c.stroke(); }
        for (const y of BR) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(600 - RV - 20, y - BW + 8, RV * 2 + 40, BW * 2); for (let x = 600 - RV - 22; x < 600 + RV + 20; x += 21) { c.fillStyle = '#b97f48'; c.fillRect(x, y - BW, 19, BW * 2); } c.fillStyle = '#7d4f28'; c.fillRect(600 - RV - 26, y - BW - 6, RV * 2 + 52, 9); c.fillRect(600 - RV - 26, y + BW - 3, RV * 2 + 52, 9); }
      }
      S.P.forEach(p => {
        oval(c, p.hx, p.hy + 12, NR + 12, 52, 'rgba(0,0,0,.18)'); c.strokeStyle = p.c; c.lineWidth = 6; c.setLineDash([16, 12]); c.beginPath(); c.ellipse(p.hx, p.hy, NR + 6, NR * 0.8, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = '#8a5a34'; c.fillRect(p.hx - 54, p.hy - 6, 108, 30); oval(c, p.hx, p.hy + 24, 54, 22, '#7a4c2a'); oval(c, p.hx, p.hy - 6, 54, 24, '#e6bd86');
        c.strokeStyle = 'rgba(140,90,45,.5)'; c.lineWidth = 3; for (const r of [40, 27, 14]) { c.beginPath(); c.ellipse(p.hx, p.hy - 6, r, r * 0.44, 0, 0, TAU); c.stroke(); }
      });
      if (S.v !== 4) for (const o of S.O) { oval(c, o.x + 4, o.y + 20, o.r, 17, 'rgba(0,0,0,.2)'); dot(c, o.x, o.y, o.r - 2, '#9aa0a6'); dot(c, o.x - 9, o.y - 11, o.r * 0.6, '#b8bec4'); oval(c, o.x + 8, o.y - o.r + 12, 18, 8, '#7fb35a'); }
    },
    draw(c, S, now, me) {
      if (S.v === 1 && S.rt > 0) { const z = 110 + Math.sin(now / 90) * 8; c.strokeStyle = 'rgba(255,240,140,.9)'; c.lineWidth = 7; c.setLineDash([18, 12]); c.beginPath(); c.ellipse(S.rx, S.ry, z, z * 0.75, 0, 0, TAU); c.stroke(); c.setLineDash([]); for (let i = 0; i < 8; i++) emo(c, '🌰', S.rx + Math.cos(i * 2.4) * 70, S.ry - S.rt * 420 + Math.sin(i * 2.4) * 44, 32, now / 200 + i); }
      const L = S.A.map(o => ({ y: o.y, f: () => { oval(c, o.x, o.y + 12, 14, 5, 'rgba(0,0,0,.25)'); if (o.k) { dot(c, o.x, o.y, 32 + Math.sin(now / 130) * 4, 'rgba(255,225,90,.6)'); emo(c, '🌟', o.x + 20, o.y - 22, 26); } emo(c, '🌰', o.x, o.y, o.k ? 52 : 33); } }));
      if (S.v === 4) L.push({ y: 420, f: () => { const w = S.sk > 0.02 ? Math.sin(now / 28) * (3 + S.sk * 9) : 0; oval(c, 600, 432, 110, 34, 'rgba(0,0,0,.2)'); c.save(); c.translate(600 + w, 430); Art.tree(c, 0, 0, 2.7, 1); for (let i = 0; i < 7; i++) emo(c, '🌰', -70 + i * 23 + w * 0.5, -150 - (i * 37) % 70, 28); c.restore(); if (S.sk > 0.02) { c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(600, 400, 30, 0, TAU); c.stroke(); c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(600, 400, 30, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, S.sk)); c.stroke(); } } });
      for (const p of S.P) {
        L.push({ y: p.hy - 4, f: () => { for (let k = 0, r = 0, a = 0; k < Math.min(21, p.ns); k++) { const w = 6 - r; emo(c, '🌰', p.hx + (a - (w - 1) / 2) * 17, p.hy - 12 - r * 14, 25); if (++a >= w) { a = 0; r++; } } } });
        L.push({ y: p.y, f: () => { kid(c, p, p.x, p.y, { me: p === me, arms: p.cn ? 'up' : 0, dizzy: p.st > 0, noArrow: 1 }); for (let k = 0; k < p.cn; k++) emo(c, '🌰', p.x + Math.sin(now / 130 + k) * k * 1.4, p.y - 94 - k * 21, 32); if (p === me) Party.arrow(c, p, p.x, p.y - 104 - p.cn * 21); } });
      }
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); for (const p of S.P) { dot(c, p.hx + 60, p.hy - 34, 18, '#fff'); c.strokeStyle = p.c; c.lineWidth = 4; c.beginPath(); c.arc(p.hx + 60, p.hy - 34, 18, 0, TAU); c.stroke(); emo(c, p.av, p.hx + 60, p.hy - 34, 25); }
      if (S.v === 2) { c.fillStyle = 'rgba(20,20,70,.22)'; c.fillRect(Party.V.x0 - 10, Party.V.y0 - 10, 3000, 3000); if (S.oy > -230) { oval(c, S.ox, S.oy + 6, 34, 12, 'rgba(0,0,0,.35)'); emo(c, '🦉', S.ox, S.oy - 30 - S.oz * 0.6 + Math.sin(now / 80) * 10, 92); if (Math.sin(now / 70) > 0) emo(c, '❗', S.ox, S.oy - 100 - S.oz * 0.6, 40); } }
    },
  };
})());
