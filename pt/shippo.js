// 🦝 しっぽとり: うしろから ちかづいて しっぽを とる。たくさん つけて いた ひとの かち
// とられた ひとは すこしの あいだ まるい バリア（sh）。しっぽが おおいほど おそく なる
// さいごの 14びょうは ✨きんの しっぽ（2ほんぶん）が まんなかに ふる
// 0 はらっぱ: ひらけた ところ。うしろへ まわりこむ れんしゅう
// 1 いけがき: まがりかどで まちぶせ。まっすぐ おいかけると ひっかかる
// 2 ふしぎな あな: まんなかは いけがきで とおれない。むこうへ いくには あなだけ。でて きた ひとの うしろを とれる
// 3 どろんこ: ごほうびは どろの なか。はいると おそくて ねらわれる
// 4 おおだぬき: ねて いる ボスの しっぽを とる。とると おきて おいかけて くる（つかまると 2ほん かえす）
Party.add((() => {
  const { TAU, turn, walk, sep, box, outCircle, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const row = (x0, y0, x1, y1) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 46); return Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 30]); };
  const HEDGE = [[], [...row(250, 270, 440, 270), ...row(760, 270, 950, 270), ...row(250, 530, 440, 530), ...row(760, 530, 950, 530), ...row(600, 320, 600, 480)], row(600, 140, 600, 655), [], []];
  const NOOK = [[345, 205], [855, 205], [345, 595], [855, 595], [130, 400], [1070, 400], [480, 400], [720, 400]]; // 1: しっぽが はえて くる ところ（いけがきの うら）
  const MUD = { x: 600, y: 400, a: 265, b: 150 }, inMud = (S, p) => S.v === 3 && Math.hypot((p.x - MUD.x) / MUD.a, (p.y - MUD.y) / MUD.b) < 1;
  const HOLE = [[190, 215], [1010, 590], [1010, 215], [190, 590]]; // 0-1 と 2-3 が つながる
  const tip = (p) => ({ x: p.x - Math.cos(p.a) * 42, y: p.y - Math.sin(p.a) * 34 });
  return {
    emoji: '🦝', hint: 'drag', time: 55, lv: 5, goal: 6, pl: 'x~ y~ a@100 tl sh-50', net: 'bx~ by~ ba@100 bt bc-50 bz-50', lists: { I: 'id x y k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.O = HEDGE[S.v].map(([x, y, r]) => ({ x, y, r })); S.I = []; S.it = S.v === 3 ? 2 : S.v === 1 ? 1 : 7; S.fin = 0; S.bx = 600; S.by = 400; S.ba = 0; S.bt = S.v === 4 ? 8 + S.n * 2 : 0; S.bc = 0; S.bz = 2; S.bg = -1;
      S.P.forEach((p, i) => { const a = i / S.n * TAU + 0.5; p.x = 600 + Math.cos(a) * 390; p.y = 400 + Math.sin(a) * 205; p.a = Party.turn(a); p.tl = p.score = [2, 1, 2, 2, 0][S.v]; p.sh = 1.5; p.vx = p.vy = 0; p.wc = 0; p.cd = 0; });
    },
    go(S, p, dt) {
      walk(p, dt, (282 - Math.min(9, p.tl) * 9) * (inMud(S, p) ? 0.52 : 1) * (p.cpu ? 0.82 + S.skill * 0.16 : 1), 9); box(p, 60, 130, 1140, 660); for (const o of S.O) outCircle(p, o, o.r + 16);
      if (Math.hypot(p.vx, p.vy) > 25) p.a = turn(p.a + turn(Math.atan2(p.vy, p.vx) - p.a) * Math.min(1, dt * 10));
      if (p.wc > 0) p.wc -= dt; else if (S.v === 2) for (let k = 0; k < 4; k++) if (Math.hypot(p.x - HOLE[k][0], p.y - HOLE[k][1]) < 30) { [p.x, p.y] = HOLE[k ^ 1]; p.wc = 2; p.go = 0; S.ev('whoosh', p.x, p.y); break; }
    },
    own: { fix: { x: 4, y: 4 }, init(S, M) { M.wc = 0; M.vx = M.vy = 0; }, step(S, M, dt, p) { M.tl = p.tl; Party.G.go(S, M, dt); } },
    after(S, dt, p, M) { if (M) p.a = M.a; },
    step(S, dt) {
      for (const p of S.P) { p.sh = Math.max(0, p.sh - dt); p.cd -= dt; this.go(S, p, dt); } sep(S.P, 21);
      for (const p of S.P) if (p.cd <= 0) for (const q of S.P) {
        if (q === p || q.tl <= 0 || q.sh > 0) continue; const t = tip(q); if (Math.hypot(p.x - t.x, p.y - t.y) > 36 + q.tl * 5) continue; // しっぽが おおいと とられやすい
        q.tl--; p.tl++; q.sh = 2.6; p.cd = 0.8; S.ev('coin', t.x, t.y, p.i + 1); S.ev('bad', q.x, q.y - 50); break;
      }
      if (S.v === 4) this.boss(S, dt);
      S.it -= dt; if (S.it <= 0 && S.I.length < (S.v === 1 ? 4 : 3)) { S.it = [8, 1.7, 8, 3.6, 9][S.v]; this.drop(S, 1); } if (!S.fin && S.t > 41) { S.fin = 1; for (let i = 0; i < 3; i++) this.drop(S, 2, i); S.ev('fan', 600, 400); }
      S.I = S.I.filter(o => { const p = S.P.find(q => dist(q, o) < 46); if (!p) return true; p.tl += o.k; S.ev('star', o.x, o.y); return false; });
      for (const p of S.P) p.score = p.tl;
    },
    drop(S, k, i) { let x, y, g = 0; do { if (S.v === 3) { const a = Math.random() * TAU, r = Math.random() * 0.7; x = MUD.x + Math.cos(a) * MUD.a * r; y = MUD.y + Math.sin(a) * MUD.b * r; } else if (k > 1) { x = 600 + (i - 1) * 170; y = 400 + (Math.random() - 0.5) * 140; } else if (S.v === 1) { [x, y] = NOOK[S.nk = ((S.nk || 0) + 1 + Math.floor(Math.random() * 5)) % NOOK.length]; } else { x = 200 + Math.random() * 800; y = 200 + Math.random() * 400; } } while (g++ < 30 && (S.I.some(o => Math.hypot(o.x - x, o.y - y) < 40) || S.O.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 34))); S.I.push({ id: S.uid(), x, y, k }); S.ev('pop', x, y); },
    // おおだぬき: bz ねて いる / bc おこって おいかける
    boss(S, dt) {
      if (S.bc > 0) {
        S.bc -= dt; const q = S.P[S.bg], d = Math.hypot(q.x - S.bx, q.y - S.by) || 1; S.ba = turn(S.ba + turn(Math.atan2(q.y - S.by, q.x - S.bx) - S.ba) * Math.min(1, dt * 5)); S.bx += Math.cos(S.ba) * 258 * dt; S.by += Math.sin(S.ba) * 258 * dt;
        if (d < 62 && q.sh <= 0) { const n = Math.min(S.bt > 9 ? 1 : 2, q.tl); q.tl -= n; S.bt += n; q.sh = 2.6; S.ev('hit', q.x, q.y - 40); S.ev('bad', q.x, q.y - 60); S.bc = 0; S.bz = 2.2; } else if (S.bc <= 0) S.bz = 2.6;
      } else if (S.bz > 0) S.bz -= dt; else { const tx = 600 + Math.cos(S.t * 0.5) * 250, ty = 400 + Math.sin(S.t * 0.5) * 120, d = Math.hypot(tx - S.bx, ty - S.by) || 1; if (d > 20) { S.ba = turn(S.ba + turn(Math.atan2(ty - S.by, tx - S.bx) - S.ba) * Math.min(1, dt * 3)); S.bx += (tx - S.bx) / d * 80 * dt; S.by += (ty - S.by) / d * 80 * dt; } }
      S.bx = Math.min(1080, Math.max(120, S.bx)); S.by = Math.min(630, Math.max(170, S.by)); const T = this.btip(S); if (S.bt > 0 && S.bc <= 0) for (const p of S.P) if (p.cd <= 0 && Math.hypot(p.x - T.x, p.y - T.y) < 58) { S.bt -= Math.min(2, S.bt); p.tl += 2; p.cd = 0.9; p.sh = Math.max(p.sh, 1); S.bc = 1.9; S.bz = 0; S.bg = p.i; S.ev('coin', T.x, T.y, p.i + 1); S.ev('drum', S.bx, S.by); break; }
      for (const p of S.P) outCircle(p, { x: S.bx, y: S.by }, 52);
    },
    btip: (S) => ({ x: S.bx - Math.cos(S.ba) * 88, y: S.by - Math.sin(S.ba) * 70 }),
    bot(S, p, dt) { this.think(S, p, dt); if (S.v === 2 && p.in.d && (p.in.x - 600) * (p.x - 600) < 0) { const h = HOLE.filter(q => (q[0] - 600) * (p.x - 600) > 0).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[p.wc > 0.2 ? 1 : 0]; aimBot(p, h[0], h[1]); } },
    think(S, p, dt) {
      p.th = (p.th || 0) - dt; p.tt = (p.tt || 0) - dt; if (p.th > 0) return; p.th = 0.12 + (1 - S.skill) * 0.25;
      const E = S.P.filter(q => q !== p), nr = E.slice().sort((a, b) => dist(a, p) - dist(b, p))[0];
      if (p.tl > 0 && p.sh <= 0 && dist(nr, p) < 120 && Math.random() < 0.1 + S.skill * 0.25) { // にげる
        let b = null; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, x = p.x + Math.cos(a) * 170, y = p.y + Math.sin(a) * 170; if (x < 80 || x > 1120 || y < 150 || y > 640) continue; const v = Math.hypot(x - nr.x, y - nr.y) - Math.hypot(x - 600, y - 400) * 0.2 + Math.random() * 60; if (!b || v > b.v) b = { v, x, y }; }
        if (b) { aimBot(p, b.x, b.y); p.th = 0.35; return; }
      }
      if (S.v === 4 && S.bc > 0 && S.bg === p.i && p.sh <= 0) { const a = Math.atan2(p.y - S.by, p.x - S.bx) + 0.5; aimBot(p, Math.min(1120, Math.max(80, p.x + Math.cos(a) * 200)), Math.min(650, Math.max(140, p.y + Math.sin(a) * 200))); return; }
      if (S.v === 4 && S.bt > 0 && S.bc <= 0 && (p.i + Math.floor(S.t / 5)) % 2 === 0) { const T = this.btip(S), a = Math.atan2(p.y - S.by, p.x - S.bx), b = Math.atan2(T.y - S.by, T.x - S.bx), e = turn(b - a); if (Math.abs(e) > 0.6) aimBot(p, S.bx + Math.cos(a + Math.sign(e) * 0.7) * 130, S.by + Math.sin(a + Math.sign(e) * 0.7) * 115); else aimBot(p, T.x, T.y); return; }
      if (p.sh > 1.2 && S.v !== 3) { const w = S.t * 0.4 + p.i / S.n * TAU; aimBot(p, 600 + Math.cos(w) * 440, 400 + Math.sin(w) * 215); p.th = 0.3; return; } // まもられて いる あいだに ひろがる
      const it = S.I.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]; if (it && dist(it, p) < (S.v === 3 ? 260 : 300) + it.k * 60 && !(S.v === 3 && p.tl > 4)) { aimBot(p, it.x, it.y); return; }
      const C = E.filter(q => q.tl > 0 && q.sh < 0.7); let t = C.find(q => q.i === p.tg); // ねらう ひとを きめて しばらく おいかける
      if (!t || p.tt <= 0) { const w = (q) => dist(q, p) + (S.v === 2 && (q.x - 600) * (p.x - 600) < 0 ? 260 : 0) + Math.random() * 380 + E.filter(r => r.tg === q.i && r.cpu).length * 420; t = C.map(q => [w(q), q]).sort((a, b) => a[0] - b[0]).map(q => q[1])[0]; p.tg = t ? t.i : -1; p.tt = 3; }
      if (t) { const q = tip(t), e = 70 * (1 - S.skill); aimBot(p, q.x - Math.cos(t.a) * 14 + (Math.random() - 0.5) * e, q.y - Math.sin(t.a) * 14 + (Math.random() - 0.5) * e); } else aimBot(p, 600 + Math.cos(S.t * 0.5 + p.i * 2) * 360, 400 + Math.sin(S.t * 0.5 + p.i * 2) * 180);
    },
    bg(c, S, R) {
      Art.sky(c, ...[['#b4e58a', '#86cc60'], ['#a3d98a', '#6fb864'], ['#cdb6f2', '#9d86d8'], ['#d6d98a', '#a8b45c'], ['#f2cf9a', '#d9a064']][S.v]); for (let i = 0; i < 36; i++) oval(c, R() * 1300 - 50, 90 + R() * 620, 60 + R() * 90, 18 + R() * 26, 'rgba(255,255,255,.08)');
      Art.tufts(c, R, 280, ['rgba(50,125,45,.45)', 'rgba(20,90,45,.5)', 'rgba(90,60,160,.4)', 'rgba(90,100,30,.45)', 'rgba(140,80,30,.4)'][S.v]); Art.flowers(c, R, 46, undefined, 100);
      rr(c, 36, 106, 1128, 576, 54); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 8; c.setLineDash([26, 18]); c.stroke(); c.setLineDash([]); for (let i = 0; i < 9; i++) Art.bush(c, 60 + i * 136, 102, 1, ['#57b058', '#3f8f55', '#7d63c4', '#8f9a3a', '#c4713a'][S.v]);
      if (S.v === 3) { oval(c, MUD.x, MUD.y, MUD.a + 14, MUD.b + 12, '#a5803f'); oval(c, MUD.x, MUD.y, MUD.a, MUD.b, '#7d5a30'); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.85; oval(c, MUD.x + Math.cos(a) * MUD.a * r, MUD.y + Math.sin(a) * MUD.b * r, 18 + R() * 26, 6 + R() * 8, i % 2 ? 'rgba(255,230,180,.13)' : 'rgba(50,30,10,.2)'); } }
      if (S.v === 4) { oval(c, 600, 400, 320, 178, 'rgba(255,255,255,.14)'); for (let i = 0; i < 40; i++) oval(c, 60 + R() * 1080, 130 + R() * 530, 11, 5, ['#e0703a', '#f2a53a', '#c9482a'][i % 3], R() * 3); }
      if (S.v === 2) HOLE.forEach(([x, y], k) => { const q = k < 2 ? ['#ff8a3d', '#ffc48a'] : ['#3fb6e8', '#a9e4ff']; oval(c, x, y + 6, 54, 34, 'rgba(0,0,0,.2)'); oval(c, x, y, 52, 32, q[0]); oval(c, x, y, 43, 25, q[1]); oval(c, x, y, 35, 19, '#2c1f4a'); });
    },
    draw(c, S, now, me) {
      if (S.v === 2) HOLE.forEach(([x, y], k) => { c.strokeStyle = k < 2 ? '#ffd9a8' : '#d3f3ff'; c.lineWidth = 3; for (let j = 0; j < 2; j++) { const u = (now / 900 + j / 2 + k * 0.2) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.ellipse(x, y, 35 * (1 - u), 19 * (1 - u), 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; });
      const tail = (p) => { const n = Math.min(8, p.tl); for (let k = 0; k < n; k++) { const a = p.a + Math.PI + (k - (n - 1) / 2) * 0.36 + Math.sin(now / 130 + k + p.i) * 0.13; for (const o of [3, 0]) for (let j = 0; j < 6; j++) { const r = 12 + j * 8.5, w = [7, 10, 12.5, 13, 10, 6][j]; dot(c, p.x + Math.cos(a) * r, p.y - 16 + Math.sin(a) * r * 0.72 - j * 1.6, w + o, o ? p.d : j % 2 ? '#fff3d8' : p.c); } } };
      const L = []; const HC = S.v === 2 ? ['#6a4fb0', '#8468cc', '#a58ae0'] : ['#2f7a46', '#46a05a', '#6cc47a']; for (const o of S.O) L.push({ y: o.y, f: () => { oval(c, o.x + 4, o.y + 20, 33, 13, 'rgba(0,0,0,.18)'); dot(c, o.x, o.y - 4, 33, HC[0]); dot(c, o.x, o.y - 12, 28, HC[1]); dot(c, o.x - 8, o.y - 20, 14, HC[2]); if ((o.x * 7 + o.y) % 3 < 1) dot(c, o.x + 10, o.y - 6, 5, '#ff7aa8'); } });
      for (const o of S.I) L.push({ y: o.y, f: () => { if (o.k > 1) { dot(c, o.x, o.y - 10, 54 + Math.sin(now / 110) * 6, 'rgba(255,245,170,.6)'); emo(c, '🌟', o.x - 26, o.y - 34, 30); } dot(c, o.x, o.y - 10, 36 + Math.sin(now / 150) * 4, 'rgba(255,235,120,.55)'); for (let j = 0; j < 6; j++) dot(c, o.x - 24 + j * 9, o.y - 4 - Math.sin(j * 0.7 + now / 200) * 9, [6, 9, 11, 12, 9, 6][j], j % 2 ? '#fff6cf' : '#ffc21f'); emo(c, '✨', o.x + 22, o.y - 30, 24); } });
      for (const p of S.P) L.push({ y: p.y, f: () => {
        const up = Math.sin(p.a) < 0.1; if (!up) tail(p); kid(c, p, p.x, p.y, { me: p === me }); if (up) tail(p);
        if (p.sh > 0 && (p.sh > 0.8 || Math.sin(now / 45) > 0)) { dot(c, p.x, p.y - 34, 64, 'rgba(120,205,255,.26)'); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y - 34, 64, 0, TAU); c.stroke(); }
      } });
      if (S.v === 4) L.push({ y: S.by + 10, f: () => { // おおだぬき
        const X = S.bx, Y = S.by - 30, an = S.bc > 0, sl = S.bz > 0 && !an, up = Math.sin(S.ba) < 0.1, hop = an ? Math.abs(Math.sin(now / 70)) * 14 : Math.sin(now / 400) * 3, tl = () => { const n = Math.min(10, S.bt); for (let k = 0; k < n; k++) { const a = S.ba + Math.PI + (k - (n - 1) / 2) * 0.22 + Math.sin(now / 160 + k) * 0.08; for (let j = 0; j < 7; j++) { const r = 34 + j * 13; dot(c, X + Math.cos(a) * r, Y + 14 + Math.sin(a) * r * 0.74 - j * 2, [11, 15, 18, 19, 17, 13, 8][j], j % 2 ? '#f2dfba' : '#7a5230'); } } };
        oval(c, X, S.by + 22, 62, 20, 'rgba(0,0,0,.25)'); if (!up) tl(); oval(c, X, Y - hop, 56, 50, '#9a6b40'); oval(c, X, Y + 10 - hop, 36, 32, '#f2dfba'); emo(c, '🦝', X + Math.cos(S.ba) * 20, Y - 46 - hop, 104); if (up) tl(); if (an) { emo(c, '💢', X + 46, Y - 100 - hop, 44); } else if (sl) emo(c, '💤', X + 50, Y - 96 + Math.sin(now / 300) * 8, 42);
      } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); const mx = Math.max(...S.P.map(p => p.tl)), T = S.P.filter(p => p.tl === mx); if (T.length === 1 && S.ph === 'play' && T[0] !== me) emo(c, '👑', T[0].x, T[0].y - 98 + Math.sin(now / 200) * 4, 32);
    },
  };
})());
