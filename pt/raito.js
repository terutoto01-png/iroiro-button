// 🔦 おばけと ライト: ひとりが おばけ（👻）。ほかの ひとは まっくらな へやで 🍬 を あつめる
// おばけは ライトに あたった ときだけ みえる（おばけの ひとの がめんでは いつも みえる）。てらしつづけると やっつけられる
// さいごの 12びょうは 🍭（3てん）が まんなかに でる
// 0 こどもべや: ひろくて みとおしが いい / 1 よるの もり: 木が ひかりを さえぎる。おばけは かげに かくれられる
// 2 かみなり: ぴかっと した ときに おぼえる / 3 ろうそく: 🕯️ に さわると ずっと あかるい。おばけが さわると きえる
// 4 ふたつの へや: かべで わかれて いて、とおりみちで まちぶせ される（おばけは かべを ぬける）
Party.add((() => {
  const { TAU, clamp, turn, walk, sep, box, outCircle, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const OB = [[[330, 290, 44, '🧸'], [870, 290, 44, '🪑'], [600, 430, 54, '🛋️'], [330, 560, 44, '🪴'], [870, 560, 44, '📺']], [[300, 270, 44, 0], [900, 270, 44, 0], [600, 400, 48, 0], [420, 560, 44, 0], [780, 560, 44, 0]], [[420, 330, 46, '🏺'], [780, 330, 46, '🏺'], [420, 540, 46, '🪴'], [780, 540, 46, '🪴']], [], [...[150, 208, 266, 400, 534, 592, 650].map(y => [600, y, 32, 1])]];
  const CAN = [[290, 250], [910, 250], [290, 560], [910, 560], [600, 405]], CR = 125; // 3: ろうそく
  // 1 と 4: 木や かべの むこうには ひかりが とどかない
  const block = (S, x0, y0, x1, y1) => (S.v === 1 || S.v === 4) && S.O.some(o => { const dx = x1 - x0, dy = y1 - y0, u = clamp(((o.x - x0) * dx + (o.y - 14 - y0) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x0 + dx * u - o.x, y0 + dy * u - o.y + 14) < o.r * 0.72; });

  const RAY = 285, WID = 0.46;
  const inRay = (h, g, S) => { const dx = g.x - h.x, dy = (g.y - 34) - (h.y - 30), d = Math.hypot(dx, dy); return d < RAY && (d < 46 || Math.abs(turn(Math.atan2(dy, dx) - h.a)) < WID) && !(S && block(S, h.x, h.y - 30, g.x, g.y - 34)); };
  const onC = (S, p) => S.v === 3 && CAN.some((q, k) => (S.cb >> k) % 2 && Math.hypot(q[0] - p.x, q[1] - p.y) < CR);
  let dk = null, dx = null;
  return {
    emoji: '🔦', hint: 'drag', time: 50, lv: 5, goal: 24, pl: 'x~ y~ a@100 st-50 iv-50', net: 'g li*50 gs-50 cb', lists: { C: 'id x y k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.cb = 0; S.fin = 0; S.g = (S.r + 1 + (Party.medley ? S.seed : 0)) % S.n; S.O = OB[S.v].map(([x, y, r, e]) => ({ x, y, r, e })); S.li = 0; S.gs = 2.5; S.C = []; S.ct = 0; let k = 0;
      S.P.forEach((p) => { p.st = p.iv = 0; p.vx = p.vy = 0; p.lc = 0; if (p.i === S.g) { p.x = 600; p.y = 180; p.a = 1.57; } else { const a = 0.4 + k++ / (S.n - 1) * 2.4; p.x = 600 + Math.cos(a) * 430; p.y = 400 + Math.sin(a) * 215; p.a = Math.atan2(400 - p.y, 600 - p.x); } });
      for (let i = 0; i < 5; i++) this.candy(S, S.rng);
    },
    candy(S, R, k = 1) { let x, y, g = 0; do { x = k > 1 ? 480 + R() * 240 : 110 + R() * 980; y = k > 1 ? 300 + R() * 220 : 170 + R() * 470; } while (g++ < 30 && ((k === 1 && S.v === 3 && CAN.some(q => Math.hypot(q[0] - x, q[1] - y) < CR * 0.8)) || S.O.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 34) || S.C.some(o => Math.hypot(o.x - x, o.y - y) < (k > 1 ? 50 : 150)))); S.C.push({ id: S.uid(), x, y, k }); },
    go(S, p, dt) {
      const gh = p.i === S.g; walk(p, dt, (gh ? (S.li > 0.1 ? 190 : S.v === 4 ? 244 : 268) : 222) * (p.cpu ? 0.82 + S.skill * 0.16 : 1), 9); box(p, 60, 135, 1140, 660); if (!gh) for (const o of S.O) outCircle(p, o, o.r + 18);
      const ax = p.in.x - p.x, ay = p.in.y - p.y + 20; if ((p.in.d || p.go) && Math.hypot(ax, ay) > 22) p.a = turn(p.a + turn(Math.atan2(ay, ax) - p.a) * Math.min(1, dt * 9));
    },
    can: (S, p) => !(p.st > 0) && !(p.i === S.g && S.gs > 0),
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => Party.G.can(S, p) && !(p.i === S.g && S._gs > 0), init(S, M) { M.vx = M.vy = 0; },
      step(S, M, dt, p) { Party.G.go(S, M, dt); if (p.i !== S.g) for (const o of S.C) if (!Party.hid(S, o.id) && Math.hypot(o.x - M.x, o.y - M.y) < 46) { Party.hide(S, o.id); S.ev('eat', o.x, o.y, p.i + 1); } },
    },
    after(S, dt, p, M) { if (M) p.a = M.a; S.C = S.C.filter(o => !Party.hid(S, o.id)); },
    step(S, dt) {
      const g = S.P[S.g], H = S.P.filter(p => p !== g); if (S.gs > 0) S.gs -= dt;
      for (const p of S.P) { p.st = Math.max(0, p.st - dt); p.iv = Math.max(0, p.iv - dt); if (this.can(S, p)) this.go(S, p, dt); else { p.vx = p.vy = 0; p.go = 0; } } sep(H, 21);
      if (S.gs <= 0) {
        let n = 0; for (const h of H) if (h.st <= 0 && inRay(h, g, S)) { n++; h.lc += dt; } const cl = onC(S, g); if (S.v === 3) CAN.forEach((q, k) => { const b = 1 << k, on = S.cb & b; if (!on) { const h = H.find(h => h.st <= 0 && Math.hypot(h.x - q[0], h.y - q[1]) < 52); if (h && !(S.cq && S.cq[k] > S.t)) { S.cb |= b; h.score++; S.ev('ding', q[0], q[1], 300); } } else if (S.li < 0.3 && Math.hypot(g.x - q[0], g.y - q[1]) < 44) { S.cb &= ~b; (S.cq = S.cq || [])[k] = S.t + 4; g.score += 2; S.ev('poof', q[0], q[1] - 40); } }); S.li = clamp(S.li + (n ? dt * (0.75 + n * 0.25 + (cl ? 0.5 : 0)) : -dt * 0.55), 0, 1); if (!n && S.li <= 0) for (const h of H) h.lc = 0;
        if (n) { S.tk = (S.tk || 0) - dt; if (S.tk <= 0) { S.tk = 0.16; S.ev('tick', g.x, g.y); } }
        if (S.li >= 0.9) {
          for (const h of H) { if (h.lc > 0.2) { h.score += 3; S.ev('coin', h.x, h.y - 70, h.i + 1); } h.lc = 0; } S.ev('poof', g.x, g.y - 30); S.ev('star', g.x, g.y - 40); S.li = 0; S.gs = 2;
          const far = [[130, 190], [1070, 190], [130, 620], [1070, 620], [600, 180]].map(([x, y]) => [Math.min(...H.map(h => Math.hypot(h.x - x, h.y - y))), x, y]).sort((a, b) => b[0] - a[0])[0]; g.x = far[1]; g.y = far[2];
        } else for (const h of H) if (h.st <= 0 && h.iv <= 0 && dist(h, g) < 48) { h.st = 1.4; h.iv = 3.6; h.lc = 0; g.score += S.v === 1 ? 2 : 3; S.ev('bad', h.x, h.y - 60); S.ev('coin', g.x, g.y - 70, g.i + 1); }
      }
      for (const h of H) if (h.st <= 0) { const o = S.C.find(q => !q.g && Math.hypot(q.x - h.x, q.y - h.y) < 46); if (o) { o.g = 1; h.score += o.k; S.ev('eat', o.x, o.y, h.i + 1); } }
      S.C = S.C.filter(o => !o.g); if (!S.fin && S.t > 38) { S.fin = 1; for (let i = 0; i < 3; i++) this.candy(S, Math.random, 3); S.ev('star', 600, 400); } S.ct -= dt; if (S.ct <= 0 && S.C.length < 3 + S.n / 2) { S.ct = 1.3; this.candy(S, Math.random); }
    },
    // 4: へやを こえる ときは とおりみち（うえ・した）を とおる
    bot(S, p, dt) { this.think(S, p, dt); if (S.v === 4 && p.i !== S.g && p.in.d && (p.in.x - 600) * (p.x - 600) < 0 && Math.abs(p.x - 600) > 8) { const y = Math.abs(p.y - 333) < Math.abs(p.y - 467) ? 333 : 467; aimBot(p, Math.abs(p.y - y) < 26 ? 600 + Math.sign(p.in.x - p.x) * 70 : 600 + Math.sign(p.x - 600) * 72, y); } },
    think(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.12 + (1 - S.skill) * 0.22; const g = S.P[S.g];
      if (p === g) {
        if (S.li > 0.15) { const h = S.P.filter(q => q !== g).sort((a, b) => dist(a, g) - dist(b, g))[0], a = h.a + (turn(Math.atan2(g.y - h.y, g.x - h.x) - h.a) > 0 ? 1.7 : -1.7); aimBot(p, clamp(p.x + Math.cos(a) * 200, 70, 1130), clamp(p.y + Math.sin(a) * 200, 140, 650)); p.th = 0.35; return; }
        if (S.v === 3 && S.cb) { const q = CAN.filter((_, k) => (S.cb >> k) % 2).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0]; if (Math.hypot(q[0] - p.x, q[1] - p.y) < 220) { aimBot(p, q[0], q[1]); return; } }
        const w = (q) => dist(q, g) + (inRay(q, g, S) ? 200 : 0), h = S.P.filter(q => q !== g && q.iv <= 0 && q.st <= 0).sort((a, b) => w(a) - w(b))[0]; if (!h) { aimBot(p, 600, 400); return; }
        const bx = h.x - Math.cos(h.a) * 70, by = h.y - Math.sin(h.a) * 70, near = Math.hypot(bx - g.x, by - g.y) < 60 || dist(h, g) < 75; aimBot(p, near ? h.x : bx, near ? h.y : by); return;
      }
      if (p.st > 0) return; const d = dist(p, g), lit = S.li > 0.05;
      if (S.gs <= 0 && (lit ? d < 420 : d < 130 + S.skill * 70) && Math.random() < 0.35 + S.skill * 0.5) { if (d < 110 && p.iv <= 0 && Math.random() < 0.3) aimBot(p, clamp(p.x * 2 - g.x, 70, 1130), clamp(p.y * 2 - g.y, 140, 650)); else aimBot(p, g.x, g.y - 16); return; }
      if (S.v === 3 && (p.i + Math.floor(S.t / 4)) % 3 === 0) { const q = CAN.filter((_, k) => !((S.cb >> k) % 2)).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0]; if (q) { aimBot(p, q[0], q[1]); return; } }
      const w = (o) => dist(o, p) - o.k * 30 + (S.v === 4 && (o.x - 600) * (p.x - 600) < 0 ? 180 : 0) + (o.id * 7 + p.i * 31) % 90, o = S.C.slice().sort((a, b) => w(a) - w(b))[0]; if (o) aimBot(p, o.x, o.y); else aimBot(p, 600 + Math.cos(S.t + p.i * 2) * 300, 400 + Math.sin(S.t + p.i * 2) * 150);
    },
    bg(c, S, R) {
      const V = Party.V; if (S.v === 1) { Art.sky(c, '#6fae6c', '#4f9058'); Art.tufts(c, R, 300, 'rgba(20,80,45,.5)'); Art.flowers(c, R, 40, undefined, 110); for (let i = 0; i < 9; i++) Art.tree(c, 40 + i * 140, 112, 0.9, i % 2); return; }
      Art.sky(c, ['#f2c894', 0, '#8a6aa8', '#b08a6a', '#7fa0b8'][S.v], ['#e0ab6e', 0, '#6d5090', '#8f6a4c', '#5f7f98'][S.v]); c.strokeStyle = 'rgba(60,30,20,.16)'; c.lineWidth = 3; for (let y = 120, j = 0; y < V.y1; y += 46, j++) for (let x = V.x0 - (j % 2) * 70; x < V.x1; x += 140) c.strokeRect(x, y, 140, 46);
      c.fillStyle = S.v ? '#5a3f7d' : '#9fd0e8'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, 112 - V.y0); c.fillStyle = S.v ? '#3d2a5a' : '#fff'; c.fillRect(V.x0, 106, V.x1 - V.x0, 12);
      for (let i = 0; i < 5; i++) { const x = 130 + i * 235; rr(c, x - 36, 22, 72, 70, 10); c.fillStyle = '#fff'; c.fill(); rr(c, x - 29, 29, 58, 56, 6); c.fillStyle = '#263a78'; c.fill(); if (i % 2) emo(c, '🌙', x, 56, 28); }
      oval(c, 600, 420, 330, 170, S.v ? 'rgba(170,60,90,.45)' : 'rgba(90,160,220,.5)'); oval(c, 600, 420, 290, 142, S.v ? 'rgba(210,90,110,.45)' : 'rgba(150,210,245,.55)');
    },
    draw(c, S, now, me) {
      const V = Party.V, g = S.P[S.g], iAm = me && me.i === S.g, H = S.P.filter(p => p !== g), lit = S.gs <= 0 && H.some(h => !(h.st > 0) && inRay(h, g, S)), fl = S.v === 2 ? S.t % 8 : 9, flash = fl > 6 && fl < 6.5, t = now / 1000;
      const L = S.O.map(o => ({ y: o.y, f: () => { if (o.e === 1) { c.fillStyle = '#5c6f86'; c.fillRect(o.x - 24, o.y - 74, 48, 90); c.fillStyle = '#8ba2ba'; c.fillRect(o.x - 24, o.y - 86, 48, 22); return; } if (!o.e) { Art.tree(c, o.x, o.y + 8, 1.2, 1); return; } oval(c, o.x, o.y + 12, o.r * 0.95, 15, 'rgba(0,0,0,.25)'); emo(c, o.e, o.x, o.y - 18, o.r * 2); } }));
      for (const o of S.C) L.push({ y: o.y, f: () => { oval(c, o.x, o.y + 12, 16, 6, 'rgba(0,0,0,.25)'); emo(c, o.k > 1 ? '🍭' : '🍬', o.x, o.y - 6 - Math.abs(Math.sin(t * 3 + o.id)) * 8, o.k > 1 ? 56 : 38); } }); if (S.v === 3) CAN.forEach((q, k) => L.push({ y: q[1], f: () => { oval(c, q[0], q[1] + 4, 30, 11, 'rgba(0,0,0,.3)'); emo(c, '🕯️', q[0], q[1] - 30, 70); if (!((S.cb >> k) % 2)) { oval(c, q[0], q[1] - 56, 13, 15, 'rgba(60,44,40,.9)'); } } }));
      for (const p of H) L.push({ y: p.y, f: () => {
        if (p.iv > 0 && p.st <= 0 && Math.sin(now / 45) < -0.3) return; kid(c, p, p.x, p.y, { me: p === me, dizzy: p.st > 0, arms: p.st > 0 ? 'up' : 0 }); if (p.st > 0) return;
        c.save(); c.translate(p.x + Math.cos(p.a) * 26, p.y - 26 + Math.sin(p.a) * 18); c.rotate(p.a); c.fillStyle = '#39424e'; rr(c, -12, -5, 20, 10, 4); c.fill(); c.fillStyle = '#ffd23f'; rr(c, 6, -8, 9, 16, 4); c.fill(); c.restore();
      } }); L.sort((a, b) => a.y - b.y).forEach(o => o.f());
      // くらやみ。ライトの ところだけ けす（はんぶんの こまかさで かく）
      const w = Math.ceil((V.x1 - V.x0) / 2), h = Math.ceil((V.y1 - V.y0) / 2), D = flash ? 0.15 : iAm ? 0.5 : S.ph === 'intro' ? 0.45 : 0.86; if (!dk) { dk = document.createElement('canvas'); dx = dk.getContext('2d'); } if (dk.width !== w || dk.height !== h) { dk.width = w; dk.height = h; }
      dx.setTransform(1, 0, 0, 1, 0, 0); dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, w, h); dx.fillStyle = `rgba(14,10,44,${D})`; dx.fillRect(0, 0, w, h); dx.setTransform(0.5, 0, 0, 0.5, -V.x0 / 2, -V.y0 / 2); dx.globalCompositeOperation = 'destination-out';
      const ray = (k, p, wd, al) => { const X = p.x + Math.cos(p.a) * 10, Y = p.y - 30, q = k.createRadialGradient(X, Y, 10, X, Y, RAY + 25); q.addColorStop(0, al(1)); q.addColorStop(0.7, al(0.8)); q.addColorStop(1, al(0)); k.fillStyle = q; k.beginPath(); k.moveTo(X, Y); k.arc(X, Y, RAY + 25, p.a - wd, p.a + wd); k.fill(); };
      for (const p of H) {
        const q = dx.createRadialGradient(p.x, p.y - 30, 8, p.x, p.y - 30, 74); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = q; dx.beginPath(); dx.arc(p.x, p.y - 30, 74, 0, TAU); dx.fill();
        if (!(p.st > 0)) { ray(dx, p, WID + 0.09, (a) => `rgba(0,0,0,${0.5 * a})`); ray(dx, p, WID - 0.02, (a) => `rgba(0,0,0,${a})`); }
      }
      if (S.v === 3) CAN.forEach((q, k) => { const on = (S.cb >> k) % 2, r = on ? CR + Math.sin(now / 90 + k) * 4 : 44, f = dx.createRadialGradient(q[0], q[1] - 20, 8, q[0], q[1] - 20, r); f.addColorStop(0, on ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,.55)'); f.addColorStop(0.75, on ? 'rgba(0,0,0,.85)' : 'rgba(0,0,0,.2)'); f.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = f; dx.beginPath(); dx.arc(q[0], q[1] - 20, r, 0, TAU); dx.fill(); });
      c.drawImage(dk, V.x0, V.y0, w * 2, h * 2); for (const p of H) if (!(p.st > 0)) ray(c, p, WID, (a) => `rgba(255,236,150,${0.2 * a})`);
      const peek = S.t % 3.4 < 0.28, vis = iAm || S.ph !== 'play' ? 1 : lit || flash || onC(S, g) ? 1 : peek ? 0.28 : 0; S.ga = (S.ga || 0) + (vis - (S.ga || 0)) * 0.22;
      if (S.ga > 0.03) {
        const bl = S.gs > 0 && S.ph === 'play' ? 0.35 + 0.25 * Math.sin(now / 60) : 1, sh = S.li > 0.05 ? Math.sin(now / 18) * 5 : 0, z = Math.sin(t * 3) * 6; c.globalAlpha = S.ga * bl; dot(c, g.x, g.y - 40, 52, 'rgba(190,150,255,.3)'); emo(c, '👻', g.x + sh, g.y - 42 + z, 92); dot(c, g.x + 26 + sh, g.y - 78 + z, 19, '#fff'); emo(c, g.av, g.x + 26 + sh, g.y - 78 + z, 30);
        if (iAm) { c.strokeStyle = g.c; c.lineWidth = 4; c.beginPath(); c.ellipse(g.x, g.y + 8, 38, 14, 0, 0, TAU); c.stroke(); Party.arrow(c, g, g.x, g.y - 108 + z); }
        if (S.li > 0.02 && S.ph !== 'intro') { c.lineWidth = 9; c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(g.x, g.y - 42, 60, 0, TAU); c.stroke(); c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(g.x, g.y - 42, 60, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(S.li / 0.9, 0, 1)); c.stroke(); } c.globalAlpha = 1;
      }
      if (S.ph === 'intro') { const z = 1 + Math.sin(now / 160) * 0.06; dot(c, 880, 290, 66 * z, g.c); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(880, 290, 66 * z, 0, TAU); c.stroke(); emo(c, g.av, 880, 290, 80 * z); emo(c, '👻', 948, 234, 74); emo(c, '🔦', 320, 290, 110, Math.sin(now / 200) * 0.3); }
    },
  };
})());
