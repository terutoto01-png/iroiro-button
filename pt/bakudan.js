// 💣 ばくだん おにごっこ: 💣 を もった ひとが だれかに タッチして わたす。どかん！で 💙 が へる
// わたした ひとは すこしの あいだ まるい バリア（sh）で まもられる。すぐには かえせない
// 0: こうえん / 1: いけの ある にわ（ばくだん 2こ）/ 2: つるつる こおり
Party.add((() => {
  const { TAU, walk, sep, box, outCircle, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const OBS = [[[300, 270, 44], [900, 270, 44], [600, 400, 52], [300, 540, 44], [900, 540, 44]], [[600, 390, 120], [250, 400, 46], [950, 400, 46]], [[420, 300, 50], [780, 300, 50], [420, 520, 50], [780, 520, 50]]];
  return {
    emoji: '💣', hint: 'drag', time: 70, hearts: 3, pl: 'x~ y~ st-50 sh-50', lists: { B: 'o fz-50' }, lead: 2,
    init(S) {
      S.v = S.r % 3; S.O = OBS[S.v].map(([x, y, r]) => ({ x, y, r })); S.B = [{ o: -1, f: 1.2, fz: 9 }]; if (S.v === 1) S.B.push({ o: -1, f: 4, fz: 9 });
      S.P.forEach((p, i) => { const a = i / S.n * TAU + 0.6; p.x = 600 + Math.cos(a) * 400; p.y = 400 + Math.sin(a) * 210; p.st = p.sh = 0; p.vx = p.vy = 0; });
    },
    go(S, p, dt) { const has = S.B.some(b => b.o === p.i); walk(p, dt, (has ? 300 : 258) * (p.cpu ? 0.84 + S.skill * 0.16 : 1), S.v === 2 ? 2.2 : 10); box(p, 60, 130, 1140, 660); for (const o of S.O) outCircle(p, o, o.r + 22); },
    own: { fix: { x: 4, y: 4 }, on: (S, p) => !p.out && !(p.st > 0), step: (S, M, dt) => Party.G.go(S, M, dt) },
    step(S, dt) {
      const alive = S.P.filter(p => !p.out);
      for (const p of S.P) {
        p.sh = Math.max(0, p.sh - dt); if (p.out) continue; if (p.st > 0) { p.st -= dt; p.vx *= 0.9; p.vy *= 0.9; continue; }
        this.go(S, p, dt);
      }
      sep(S.P, 24);
      for (const b of S.B) {
        if (b.o < 0) {
          b.f -= dt; if (b.f > 0 || alive.length < 2) continue;
          const free = alive.filter(p => !S.B.some(q => q.o === p.i)), mx = Math.max(...free.map(p => p.hp)), top = free.filter(p => p.hp === mx); if (!top.length) continue;
          const p = top[Math.floor(Math.random() * top.length)]; b.o = p.i; b.fz = 7 + Math.random() * 5; b.cd = 0.8; S.ev('whoosh', p.x, p.y); continue;
        }
        const h = S.P[b.o]; b.fz -= dt; b.cd -= dt; b.tk = (b.tk || 0) - dt; if (b.tk <= 0) { S.ev('tick', h.x, h.y); b.tk = Math.max(0.12, b.fz * 0.11); }
        if (b.fz <= 0) { S.ev('boom', h.x, h.y - 40); h.hp--; h.st = 1.7; if (h.hp <= 0) { h.out = 1; h.ot = S.t; } b.o = -1; b.f = 1.6; for (const p of alive) if (p !== h && dist(p, h) < 130) { const a = Math.atan2(p.y - h.y, p.x - h.x); p.vx = Math.cos(a) * 500; p.vy = Math.sin(a) * 500; } continue; }
        if (b.cd <= 0) for (const p of alive) if (p !== h && !S.B.some(q => q.o === p.i) && p.st <= 0 && p.sh <= 0 && dist(p, h) < 62) { b.o = p.i; b.cd = 0.8; p.st = 0.35; p.sh = 0; h.sh = alive.length > 2 ? 3.5 : 2; S.ev('ding', p.x, p.y, 300); S.ev('pop', p.x, p.y - 60, p.i + 1); break; }
      }
      if (S.P.filter(p => !p.out).length <= 1) S.done = true;
    },
    value: (S, p) => p.out ? p.ot : 1000 + p.hp,
    bot(S, p, dt) {
      const has = S.B.some(b => b.o === p.i); if (has && !p.had) { p.th = 0.5 + (1 - S.skill) * 0.4; p.in.d = 0; p.tg = -1; p.tt = 0; } p.had = has; // もらった ときは ちょっと あわてる
      p.th = (p.th || 0) - dt; p.tt = (p.tt || 0) - dt; if (p.th > 0 || p.out) return; p.th = 0.12 + (1 - S.skill) * 0.25; const A = S.P.filter(q => !q.out && q !== p);
      if (has) {
        const C = A.filter(q => !S.B.some(b => b.o === q.i)), O = C.filter(q => q.sh < 0.6); let t = O.find(q => q.i === p.tg); // ねらう ひとを きめて しばらく おいかける
        if (!t || p.tt <= 0) { const w = q => dist(q, p) + Math.random() * 320; t = (O.length ? O : C).map(q => [w(q), q]).sort((a, b) => a[0] - b[0]).map(q => q[1])[0]; p.tg = t ? t.i : -1; p.tt = 2.5; }
        if (t) aimBot(p, t.x + (t.vx || 0) * 0.15, t.y + (t.vy || 0) * 0.15); return;
      }
      let best = null; for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU, x = p.x + Math.cos(a) * 130, y = p.y + Math.sin(a) * 130; if (x < 80 || x > 1120 || y < 150 || y > 640) continue; let v = Math.random() * (60 + 100 * (1 - S.skill)) - Math.hypot(x - 600, y - 400) * 0.16;
        for (const b of S.B) if (b.o >= 0) { const h = S.P[b.o]; v += Math.min(420, Math.hypot(x - h.x, y - h.y)); } for (const o of S.O) if (Math.hypot(x - o.x, y - o.y) < o.r + 40) v -= 200; if (!best || v > best.v) best = { v, x, y };
      }
      if (best) aimBot(p, best.x, best.y);
    },
    bg(c, S, R) {
      if (S.v === 2) { Art.sky(c, '#dff4ff', '#b7e2f7'); rr(c, 30, 100, 1140, 590, 60); c.fillStyle = '#c9ecfb'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 16; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = 60 + R() * 1050, y = 130 + R() * 530; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 50, y - 34); c.stroke(); } }
      else {
        Art.sky(c, '#a5dd7c', '#82c75f'); Art.tufts(c, R, 260, 'rgba(60,130,50,.4)'); rr(c, 30, 100, 1140, 590, 60); c.fillStyle = S.v ? '#b6e58d' : '#ecd9a6'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.setLineDash([26, 18]); c.stroke(); c.setLineDash([]);
        Art.flowers(c, R, 34, 50, 120, 1150, 670); for (let i = 0; i < 9; i++) Art.bush(c, i * 150 + R() * 40, 98, 1.1);
      }
      for (const o of S.O) {
        if (S.v === 1 && o.r > 100) { dot(c, o.x, o.y + 6, o.r + 8, '#c9b489'); dot(c, o.x, o.y, o.r, '#5cc3ee'); oval(c, o.x - 24, o.y - 30, 50, 20, 'rgba(255,255,255,.4)'); emo(c, '🪷', o.x + 40, o.y + 34, 46); emo(c, '🦆', o.x - 26, o.y + 8, 52); }
        else if (S.v === 2) { oval(c, o.x + 4, o.y + 30, o.r, 20, 'rgba(0,60,100,.18)'); emo(c, '⛄', o.x, o.y - 16, 112); }
        else Art.tree(c, o.x, o.y + 22, o.r / 32, 0);
      }
      Art.crowd(c, R, 92, 4);
    },
    draw(c, S, now, me) {
      const L = S.P.filter(p => !p.out).sort((a, b) => a.y - b.y);
      for (const p of L) {
        const b = S.B.find(q => q.o === p.i), hot = b && b.fz < 2.5; if (b) { const q = 46 + Math.sin(now / (hot ? 40 : 120)) * 6; dot(c, p.x, p.y - 30, q, hot ? 'rgba(255,60,40,.35)' : 'rgba(255,160,60,.28)'); }
        const soot = p.st > 0.4; kid(c, p, p.x, p.y, { me: p === me, dizzy: soot, arms: b ? 'up' : 0 }); if (p.sh > 0 && (p.sh > 0.8 || Math.sin(now / 45) > 0)) { dot(c, p.x, p.y - 34, 62, 'rgba(120,205,255,.28)'); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y - 34, 62, 0, TAU); c.stroke(); oval(c, p.x - 24, p.y - 66, 14, 8, 'rgba(255,255,255,.8)'); } if (soot) { c.globalAlpha = 0.35; dot(c, p.x, p.y - 50, 26, '#222'); c.globalAlpha = 1; }
        if (b) { const s = 46 * (1 + (hot ? Math.abs(Math.sin(now / 60)) * 0.3 : Math.sin(now / 200) * 0.05)); emo(c, '💣', p.x, p.y - 108, s); if (Math.sin(now / 50) > 0) emo(c, '✨', p.x + 20, p.y - 128, 24); }
      }
    },
  };
})());
