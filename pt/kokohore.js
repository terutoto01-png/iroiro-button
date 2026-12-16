// 🦴 ここほれ わんわん: たからは つちの なか。ちかづくと あたまの うえの はなが くんくん（あかく・はやく）なる
// とまると ほりはじめる。さいごの 13びょうは まんなかの ✨ の したに 👑 が 3つ
// 0 すなはま / 1 はらっぱ: たからが そっと うごく / 2 ゆき: 👑 が でやすいが、はなが ちかくでしか きかない
// 3 かたい つち: たからは 3かい ほって でる。とちゅうの たからは みんなに みえる（1かいごとに 1てん・さいごの ひとが たから）
// 4 ばくだん: 💣 も うまって いて、はなは 💣 にも あつく なる。ちかいと むらさきに なるので わかる。ほると ドカン。でも まわりの たからが みえる
Party.add((() => {
  const { TAU, clamp, walk, sep, box, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const PT = [2, 3, 6], EM = ['🦴', '💎', '👑'], REACH = 68;
  return {
    emoji: '🦴', hint: 'drag', time: 55, lv: 5, goal: 16, pl: 'x~ y~ dg*100 gt st-50', lists: { T: 'id x~ y~ k d s', B: 'id x y', O: 'id x y k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.fin = 0; S.B = []; S.bt = 0; S.T = []; S.O = []; S.tt = 0; S.P.forEach((p, i) => { const a = i / S.n * TAU + 0.8; p.x = 600 + Math.cos(a) * 230; p.y = 400 + Math.sin(a) * 130; p.vx = p.vy = 0; p.dg = 0; p.sl = 0; p.lx = -999; p.ly = -999; p.gt = 0; p.cl = 0; p.st = 0; });
      for (let i = 0; i < 5 + Math.ceil(S.n / 2); i++) this.bury(S, S.rng); if (S.v === 4) for (let i = 0; i < 6; i++) this.bomb(S, S.rng);
    },
    bomb(S, R) { let x, y, g = 0; do { x = 110 + R() * 980; y = 180 + R() * 450; } while (g++ < 40 && (S.B.some(o => Math.hypot(o.x - x, o.y - y) < 210) || S.T.some(o => Math.hypot(o.x - x, o.y - y) < 130) || S.P.some(p => Math.hypot(p.x - x, p.y - y) < 120))); S.B.push({ id: S.uid(), x, y }); },
    bury(S, R, c) { if (c) { S.T.push({ id: S.uid(), x: 600 + (c - 2) * 170, y: 400 + (c % 2 ? -60 : 70), k: 2, h: 0, d: 1, s: 1 }); return; } let x, y, g = 0; do { x = 90 + R() * 1020; y = 165 + R() * 480; } while (g++ < 40 && (S.T.some(o => Math.hypot(o.x - x, o.y - y) < 190) || S.P.some(p => Math.hypot(p.x - x, p.y - y) < 120) || S.B.some(o => Math.hypot(o.x - x, o.y - y) < 130))); const q = R(), b = S.v === 2 ? 0.28 : 0.16; S.T.push({ id: S.uid(), x, y, k: q < b ? 2 : q < b + 0.32 ? 1 : 0, h: R() * TAU, d: S.v === 3 ? 3 : 1, s: 0 }); },
    // あるいて とまったら ほる。ほりおわったら true
    go(S, p, dt) {
      // ほりはじめたら すこし おされても ほりつづける（2人で おなじ ところを ほると どちらも ほれなく なるため）
      if (p.sl > 0 && Math.hypot(p.in.x - p.x, p.in.y - p.y) < 48) { p.vx = p.vy = 0; p.go = 0; } else walk(p, dt, 268 * (p.cpu ? 0.82 + S.skill * 0.16 : 1)); box(p, 55, 135, 1145, 665); const mv = Math.hypot(p.vx, p.vy) > 34; if (mv) { p.sl = 0; p.dg = 0; return false; }
      p.sl += dt; if (p.sl < 0.12 || (p.sl < (S.v === 3 ? 0.2 : 1.1) && Math.hypot(p.x - p.lx, p.y - p.ly) < 34)) { p.dg = 0; return false; } const d0 = p.dg; p.dg += dt / 0.75; if (Math.floor(p.dg * 4) !== Math.floor(d0 * 4)) S.ev('crack', p.x, p.y); if (p.dg < 1) return false; p.dg = 0; p.sl = 0; p.lx = p.x; p.ly = p.y; return true;
    },
    near(S, p, L = S.T) { let b = 9999; for (const o of L === S.T && S.v === 4 ? S.T.concat(S.B) : L) if (!Party.hid(S, o.id)) b = Math.min(b, Math.hypot(o.x - p.x, o.y - p.y)); return clamp(1 - (b - 40) / (L !== S.T ? 110 : S.v === 2 ? 190 : 340), 0, 1); },
    // ほった ばしょの ばくだん（たからより ちかい とき）
    hitB(S, p, o) { const q = S.B.filter(q => !Party.hid(S, q.id)).sort((a, b) => dist(a, p) - dist(b, p))[0]; return q && dist(q, p) < 56 && (!o || dist(q, p) < dist(o, p)) ? q : null; },
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => !(p.st > 0), init(S, M) { M.vx = M.vy = 0; M.sl = 0; M.dg = 0; M.lx = M.ly = -999; },
      step(S, M, dt) { if (!Party.G.go(S, M, dt)) return; const o = S.T.filter(q => !Party.hid(S, q.id)).sort((a, b) => dist(a, M) - dist(b, M))[0], q = Party.G.hitB(S, M, o); if (q) { Party.hide(S, q.id); S.ev('boom', q.x, q.y); } else if (o && dist(o, M) < REACH - 4) { if (!(o.d > 1)) Party.hide(S, o.id); S.ev(o.k === 2 ? 'star' : 'coin', M.x, M.y - 30, M.i + 1); } else S.ev('poof', M.x, M.y); },
    },
    after(S, dt, p, M) { if (M) p.dg = M.dg; },
    step(S, dt) {
      if (S.v === 1) for (const o of S.T) { o.h += Math.sin(S.t * 0.8 + o.id) * dt; o.x += Math.cos(o.h) * 24 * dt; o.y += Math.sin(o.h) * 24 * dt; if (o.s) continue; if (o.x < 80 || o.x > 1120 || o.y < 155 || o.y > 650) o.h = Math.atan2(400 - o.y, 600 - o.x); }
      for (const p of S.P) {
        if (p.st > 0) { p.st -= dt; p.vx = p.vy = 0; p.go = 0; p.dg = 0; continue; } if (!this.go(S, p, dt)) continue; const o = S.T.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]; let k = 9; const B = this.hitB(S, p, o);
        if (B) { S.B = S.B.filter(q => q !== B); S.bt = 5; for (const q of S.P) if (dist(q, B) < 120) { q.st = 1.8; if (q === p) q.score = Math.max(0, q.score - 3); S.ev('bad', q.x, q.y - 60); } for (const q of S.T) if (dist(q, B) < 330) q.s = 1; S.ev('boom', B.x, B.y); }
        else if (o && dist(o, p) < REACH && o.d > 1) { o.d--; o.s = 1; p.score++; S.ev('coin', p.x, p.y - 30, p.i + 1); continue; }
        else if (o && dist(o, p) < REACH) { k = o.k; S.T = S.T.filter(q => q !== o); p.score += PT[k]; p.gt = (p.gt + 1) % 100; S.tt = Math.min(S.tt, 0.6); S.ev(k === 2 ? 'star' : 'coin', p.x, p.y - 30, p.i + 1); } else S.ev('poof', p.x, p.y);
        S.O.push({ id: S.uid(), x: p.x, y: p.y + 4, k }); if (S.O.length > 16) S.O.shift();
      } if (!S.fin && S.t > 42) { S.fin = 1; for (let i = 1; i < 4; i++) this.bury(S, 0, i); S.ev('star', 600, 400); } if (S.v === 4 && S.B.length < 6 && (S.bt -= dt) <= 0) { S.bt = 5; this.bomb(S, Math.random); } sep(S.P, 21); S.tt -= dt; if (S.tt <= 0) { S.tt = 0.7; if (S.T.length < 5 + Math.ceil(S.n / 2)) this.bury(S, Math.random); }
    },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.2; if (p.st > 0) return; const o = S.T.find(q => q.id === p.tg); if (p.dg > 0) return;
      if (!o) { const w = (q) => dist(q, p) + Math.random() * 260 - q.k * 40 - (q.s ? 220 : 0) + S.P.filter(r => r !== p && r.tg === q.id).length * 320, t = S.T.map(q => [w(q), q]).sort((a, b) => a[0] - b[0])[0]; if (!t) return; p.tg = t[1].id; p.er = t[1].s ? 20 : 70 + (1 - S.skill) * 150 + (S.v === 2 ? 40 : 0); p.ea = Math.random() * TAU; p.ld = p.lx; }
      else { if (o.s) p.er = Math.min(p.er, 24); if (S.v === 4 && Math.random() < S.skill * 0.6) { const X = o.x + Math.cos(p.ea) * p.er, Y = o.y + Math.sin(p.ea) * p.er; if (S.B.some(b => Math.hypot(b.x - X, b.y - Y) < 60)) p.ea += 1.6; } if (p.lx !== p.ld) { p.ld = p.lx; if (Math.random() < 0.25) { p.tg = -1; return; } p.er *= 0.35 + (1 - S.skill) * 0.3; p.ea = Math.random() * TAU; p.th = 0.25 + (1 - S.skill) * 0.4; } aimBot(p, clamp(o.x + Math.cos(p.ea) * p.er, 70, 1130), clamp(o.y + Math.sin(p.ea) * p.er, 150, 650)); if (Math.hypot(p.in.x - p.x, p.in.y - p.y) < 12 && Math.hypot(p.x - p.lx, p.y - p.ly) < 34) p.ea += 1.2; }
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#f8e3ac', '#eac87c'], ['#b0e08a', '#86c663'], ['#f2f8ff', '#cfe2f5'], ['#dba777', '#b67c4d'], ['#d9c9a0', '#a9b07a']][S.v]); for (let i = 0; i < 40; i++) oval(c, V.x0 + R() * 1400, 90 + R() * 640, 60 + R() * 90, 16 + R() * 20, ['rgba(255,255,255,.22)', 'rgba(255,255,255,.1)', 'rgba(150,190,230,.16)', 'rgba(120,60,20,.14)', 'rgba(255,255,255,.14)'][S.v]);
      if (S.v === 1) { Art.tufts(c, R, 320, 'rgba(50,125,45,.45)'); Art.flowers(c, R, 50, undefined, 110); } else for (let i = 0; i < 220; i++) dot(c, V.x0 + R() * 1400, 90 + R() * 630, 1.5 + R() * 3, S.v === 2 ? 'rgba(130,170,215,.35)' : S.v === 3 ? 'rgba(110,60,25,.4)' : 'rgba(180,135,65,.35)');
      for (let i = 0; i < 12; i++) { const x = 30 + i * 108; if (S.v === 3) emo(c, i % 2 ? '🪨' : '🌵', x, i % 2 ? 104 : 80, i % 2 ? 50 : 78); else if (S.v === 0) emo(c, i % 2 ? '🌴' : '🐚', x, i % 2 ? 78 : 112, i % 2 ? 84 : 30); else Art.tree(c, x, 112, 0.8, S.v === 2 ? 1 : i % 2); if (S.v === 2) for (const [dx, dy, r] of [[-12, -62, 15], [12, -60, 15], [0, -74, 17]]) dot(c, x + dx, 112 + dy, r, '#fff'); }
      rr(c, 34, 124, 1132, 560, 50); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 7; c.setLineDash([24, 18]); c.stroke(); c.setLineDash([]);
    },
    draw(c, S, now, me) {
      const dirt = [['#d6ab5c', '#a87c36', '#7d5a24'], ['#a9743f', '#7f5228', '#563516'], ['#dbe8f6', '#a9c3de', '#7d9dbf'], ['#b87a48', '#8a5229', '#5e3414'], ['#b99a62', '#8a6c3a', '#5c4520']][S.v], t = now / 1000;
      for (const o of S.O) { oval(c, o.x, o.y, 42, 22, dirt[0]); oval(c, o.x, o.y, 32, 15, dirt[1]); oval(c, o.x, o.y + 2, 26, 11, dirt[2]); if (o.k === 9) emo(c, o.id % 3 ? '🪱' : '🪨', o.x, o.y - 5, 24); }
      for (const o of S.T) if (o.s) { if (S.v === 3 && o.d < 3) { const r = o.d === 2 ? 0.8 : 1; oval(c, o.x, o.y, 46 * r, 24 * r, dirt[0]); oval(c, o.x, o.y + 1, 36 * r, 17 * r, dirt[2]); emo(c, EM[o.k], o.x, o.y - (3 - o.d) * 5, 30 + (3 - o.d) * 8); for (let k = 0; k < o.d; k++) dot(c, o.x - 8 + k * 18 - (o.d === 1 ? -8 : 0), o.y + 32, 6, '#fff'); } else { const z = 1 + Math.sin(now / 160 + o.id) * 0.15; c.strokeStyle = '#ffe14d'; c.lineWidth = 5; c.beginPath(); c.ellipse(o.x, o.y, 40 * z, 22 * z, 0, 0, TAU); c.stroke(); emo(c, '✨', o.x, o.y - 8, 40 * z); } } else { const q = Math.sin(S.t * 1.05 + o.id * 2.3); if (q > 0.975 && S.ph === 'play') emo(c, '✨', o.x, o.y - 6, 30); }
      for (const p of S.P.slice().sort((a, b) => a.y - b.y)) {
        const dig = p.dg > 0; if (dig) { oval(c, p.x, p.y + 6, 30 * p.dg + 12, 14 * p.dg + 6, dirt[1]); for (let i = 0; i < 6; i++) { const u = (t * 2.4 + i / 6) % 1, s = i % 2 ? 1 : -1; dot(c, p.x + s * (14 + u * 44), p.y - Math.sin(u * Math.PI) * 46, 6 - u * 3, dirt[0]); } }
        kid(c, p, p.x, p.y + (dig ? Math.sin(now / 38) * 4 : 0), { me: p === me, noArrow: 1, arms: p.st > 0 ? 'up' : dig ? 'front' : 0, dizzy: p.st > 0, rot: dig ? Math.sin(now / 60) * 0.12 : 0 });
        const cl = S.ph === 'play' ? this.near(S, p) : 0; p.cl += (cl - p.cl) * 0.15; const big = p === me ? 1 : 0.66, X = p.x, Y = p.y - 96 - big * 22; if (p.cl > 0.04 || p === me) {
          const hot = p.cl, bm = S.v === 4 ? this.near(S, p, S.B) : 0, col = bm > 0.3 ? '#8a3fd1' : `hsl(${210 - hot * 210}, 95%, ${62 - hot * 8}%)`, b = 1 + Math.sin(now / (150 - hot * 105)) * 0.16 * (0.3 + hot); for (let k = 0; k < 2; k++) { const u = (t * (0.7 + hot * 2.2) + k / 2) % 1; c.globalAlpha = (1 - u) * hot; c.strokeStyle = col; c.lineWidth = 5 * big; c.beginPath(); c.arc(X, Y, (24 + u * 34) * big, 0, TAU); c.stroke(); } c.globalAlpha = 1;
          dot(c, X, Y, 26 * big * b, '#fff'); dot(c, X, Y, 22 * big * b, col); emo(c, bm > 0.3 ? '💣' : '👃', X + (bm > 0.3 ? Math.sin(now / 24) * 4 : 0), Y, 27 * big * b); if (p === me) { for (let k = 0; k < 5; k++) dot(c, X + (k - 2) * 15, Y - 37, 6, hot * 5 > k + 0.3 ? col : 'rgba(255,255,255,.75)'); Party.arrow(c, p, X, Y - 50); }
        }
        if (p.gt !== p.g0) { if (p.g0 !== undefined) { p.gz = now; const o = S.O.filter(q => q.k < 9).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; p.gk = o ? o.k : 0; } p.g0 = p.gt; } if (p.gz && now - p.gz < 1100) { const u = (now - p.gz) / 1100; emo(c, EM[p.gk] || EM[0], p.x + 46, p.y - 70 - u * 60, 54 * Math.min(1, u * 6) * (u > 0.8 ? (1 - u) * 5 : 1)); }
      }
    },
  };
})());
