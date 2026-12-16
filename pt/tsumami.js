// 🍪 つまみぐい: ねて いる あいだに タップで クッキーを ぱくぱく。おきたら てを とめて！ みつかると 5こ おとす
// いつ おきるかは はじめに ぜんぶ きめて ある（S.Q）ので、どの がめんでも おなじ しゅんかんに おきる
// さいごの 9びょうは ごちそう: ひとくち 2てん
// 0 🐶 クッキー / 1 🐻 はちみつ: おきる ふりが おおい（むにゃで とめると そん）/ 2 🦁 おにく: むにゃが みじかい
// 3 🐼 きんの ドーナツ: むにゃの あいだ だけ ひとくち 3てん。みつかると 10こ おとす / 4 🐱 リズム: ねる・むにゃ・おきるが おなじ はやさで くりかえす
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const FOOD = ['🍪', '🍯', '🍖', '🍩', '🍓'], FIN = 36, sx = (S, i) => 600 + (i - (S.n - 1) / 2) * Math.min(230, 1020 / S.n);
  // k: 0 ねてる / 1 むにゃ（おきそう）/ 2 おきた
  const now_ = (S, t) => { let q = S.Q[0]; for (const o of S.Q) { if (o.t > t) break; q = o; } return { k: q.k, u: t - q.t, left: q.t + q.l - t }; };
  return {
    emoji: '🍪', hint: 'tap', time: 45, lv: 5, goal: 90, now_, lead: 3, pl: 'bt st-50',
    init(S) {
      S.v = S.r % 5; S.Q = []; let t = 0; const add = (k, l) => { S.Q.push({ t, k, l }); t += l; }; add(0, S.rnd(2.6, 3.8)); if (S.v === 4) while (t < 52) { const z = t < 15 ? 1 : t < 30 ? 0.82 : 0.68; for (let i = 0; i < 4; i++) { add(0, 1.5 * z); add(1, 0.5 * z); add(2, 1 * z); } }
      while (t < 52) { const q = clamp(t / 45, 0, 1); if (S.rng() < [0.25, 0.5, 0.3, 0.3][S.v]) { add(1, S.rnd(0.5, 0.9)); add(0, S.rnd(0.7, 2)); } else { add(1, Math.max(0.5, S.rnd(0.85, 1.15) - q * 0.3 - (S.v === 2 ? 0.12 : 0) + (S.v === 3 ? 0.35 : 0))); add(2, S.rnd(1.2, 2.1)); add(0, S.rnd(1.6, 4.2 - q * 1.4)); } }
      S.P.forEach((p, i) => { p.x = sx(S, i); p.y = 662; p.bt = 0; p.st = 0; p.cd = 0; p.em = 0; });
    },
    val: (S, t) => (t > FIN ? 2 : 1) * (S.v === 3 && now_(S, t).k === 1 ? 3 : 1),
    // たべる。t = その ひとが おした とき
    bite(S, p, t) { if (p.st > 0 || p.cd > 0) return 0; const q = now_(S, t); p.cd = 0.085; if (q.k === 2 && q.u > 0.2) { p.st = 1.5; return 2; } p.bt = (p.bt + 1) % 1000; return 1; },
    tap(S, p, x, y, tt) { const r = this.bite(S, p, tt === undefined ? S.t : clamp(tt, S.t - 0.6, S.t + 0.1)); if (r === 2) { p.score = Math.max(0, p.score - (S.v === 3 ? 10 : 5)); S.ev('bad', p.x, 570); S.ev('hit', 600, 300); } else if (r === 1) { p.score += this.val(S, tt === undefined ? S.t : clamp(tt, S.t - 0.6, S.t + 0.1)); if (p === Party.me()) Party.early('eat', p.x, 585, p.i + 1); } },
    own: {
      init(S, M, p) { M.bt = p.bt; M.st = M.cd = 0; }, tap(S, M, x, y, p) { const r = Party.G.bite(S, M, S.t); if (!r) return false; if (r === 2) S.ev('bad', p.x, 570); else S.ev('eat', p.x, 585, p.i + 1); },
      step(S, M, dt) { if (M.cd > 0) M.cd -= dt; if (M.st > 0) M.st -= dt; },
    },
    after(S, dt, p, M) { if (M) { p.bt = M.bt; p.st = Math.max(0, M.st); } },
    step(S, dt) { for (const p of S.P) { if (p.st > 0) p.st -= dt; if (p.cd > 0) p.cd -= dt; } const q = now_(S, S.t); if (q.k !== S.lk) { S.lk = q.k; if (q.k === 2) S.ev('whistle', 600, 300); else if (q.k === 1) S.ev('drum', 600, 300); } if (!S.fz && S.t > FIN) { S.fz = 1; S.ev('star', 600, 560); } },
    anim(S, dt) { const k = S.ph === 'play' ? now_(S, S.t).k : 0; S.mute = k === 2; for (const p of S.P) { if (p.bt !== p.b0) { if (p.b0 !== undefined) p.em = 0.16; p.b0 = p.bt; } if (p.em > 0) p.em -= dt; } },
    bot(S, p, dt) {
      p.th = (p.th === undefined ? Math.random() * 0.4 : p.th) - dt; const q = now_(S, S.t); if (q.k !== p.lk) { p.lk = q.k; p.rt = q.k === 1 ? 0.2 + Math.random() * (1.05 - S.skill * 0.6) : q.k === 2 ? 0.08 + Math.random() * 0.3 : 0.15 + Math.random() * (0.8 - S.skill * 0.5); p.br = q.k === 2 ? 0 : p.br; } p.rt -= dt;
      if (p.th > 0 || p.st > 0) return; const stop = q.k === 2 ? p.rt <= 0 || p.qt : q.k === 1 ? p.rt <= 0 : p.rt > 0 && p.qt; p.qt = stop; if (stop) return; p.th = (0.34 - S.skill * 0.16) * (0.75 + Math.random() * 0.5); this.tap(S, p);
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#ffe3b8', '#ffd09a'], ['#bfe6a8', '#8fcf86'], ['#ffc48a', '#e8966a'], ['#c9f0e0', '#8fd6b8'], ['#e3d2ff', '#c3a5f0']][S.v]); if (S.v === 1 || S.v === 3) { for (let i = 0; i < 9; i++) Art.tree(c, i * 150 - 20, 330, 1.7, i % 2); Art.tufts(c, R, 120, 'rgba(30,100,40,.4)', V.x0, 340); } else { for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(V.x0 + i * 80, V.y0, 40, 430 - V.y0); } for (const x of [150, 1050]) { rr(c, x - 76, 130, 152, 170, 14); c.fillStyle = '#fff'; c.fill(); rr(c, x - 64, 142, 128, 146, 8); c.fillStyle = S.v === 2 ? '#ff9a5a' : S.v === 4 ? '#3b3a78' : '#8fd8ff'; c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 4, 142, 8, 146); c.fillRect(x - 64, 210, 128, 8); } }
      c.fillStyle = ['#c98d55', '#7cb55f', '#a85f3f', '#6fb78f', '#a07fd0'][S.v]; c.fillRect(V.x0, 430, V.x1 - V.x0, 400); oval(c, 600, 452, 430, 62, 'rgba(255,255,255,.2)'); oval(c, 600, 440, 250, 48, ['#e0607f', '#5a9a48', '#b03a4a', '#4f9f78', '#e06fb0'][S.v]); oval(c, 600, 432, 230, 38, ['#ff8aa5', '#7fc46a', '#d95a64', '#86d0a6', '#ffa0d2'][S.v]);
    },
    draw(c, S, now, me) {
      const t = S.t, q = S.ph === 'play' ? now_(S, t) : { k: 0, u: 9, left: 9 }, C = [['#d99a5c', '#a86a34', '#fff0dc'], ['#a5713f', '#7a4e26', '#f2d9b5'], ['#f2b04a', '#c4661f', '#fff0cf'], ['#ffffff', '#3d4250', '#ffffff'], ['#b9bfcc', '#8a92a3', '#f3f5fa']][S.v], aw = q.k === 2, br = Math.sin(now / 620), sh = q.k === 1 ? Math.sin(now / 26) * 6 : 0, up = aw ? Math.min(1, q.u * 7) * 26 : 0, X = 600 + sh, Y = 300 - up + br * 4;
      // からだと かお
      oval(c, X, 420, 190, 56 + br * 4, C[1]); oval(c, X, 400 - up * 0.4, 170, 76 + br * 5, C[0]); if (S.v === 2) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; dot(c, X + Math.cos(a) * 124, Y + Math.sin(a) * 112, 34, i % 2 ? C[1] : '#a8501a'); }
      for (const s of [-1, 1]) { if (S.v === 0) { c.save(); c.translate(X + s * 92, Y - 40); c.rotate(s * (aw ? -0.5 : 0.25 + (q.k === 1 ? Math.sin(now / 60) * 0.3 : 0))); oval(c, s * 10, 34, 30, 62, C[1]); c.restore(); } else { dot(c, X + s * 84, Y - 84, 38, C[1]); dot(c, X + s * 84, Y - 80, 22, C[2]); } } oval(c, X, Y, 124, 108, C[0]); oval(c, X, Y + 38, 64, 48, C[2]); oval(c, X, Y + 14, 22, 15, '#3a2418'); oval(c, X - 6, Y + 9, 7, 4, 'rgba(255,255,255,.6)');
      if (S.v === 3) for (const s of [-1, 1]) { c.save(); c.translate(X + s * 54, Y - 16); c.rotate(s * 0.5); oval(c, 0, 0, 33, 42, C[1]); c.restore(); }
      const gold = S.v === 3 && q.k === 1 || S.ph === 'play' && t > FIN && !aw, dk = S.v === 3 ? '#fff' : '#3a2418';
      for (const s of [-1, 1]) { const ex = X + s * 52, ey = Y - 22; if (aw) { dot(c, ex, ey, 27, '#fff'); const look = Math.sin(now / 240) * 9; dot(c, ex + look, ey + 6, 14, '#2a1a12'); dot(c, ex + look + 5, ey, 5, '#fff'); c.strokeStyle = '#5a3318'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(ex + s * 24, ey - 42); c.lineTo(ex - s * 20, ey - 30); c.stroke(); } else { c.strokeStyle = dk; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); if (q.k === 1 && s > 0) { c.stroke(); dot(c, ex, ey, 15, '#fff'); dot(c, ex, ey + 3, 8, '#2a1a12'); oval(c, ex, ey - 11, 19, 10, C[0]); } else { c.arc(ex, ey - 8, 20, 0.35, Math.PI - 0.35); c.stroke(); } } oval(c, X + s * 84, Y + 24, 18, 11, 'rgba(255,110,110,.4)'); }
      if (aw) oval(c, X, Y + 50, 20, 15, '#7a2a2a'); else { c.strokeStyle = '#3a2418'; c.lineWidth = 5; c.beginPath(); c.arc(X - 11, Y + 34, 11, 0.2, Math.PI - 0.2); c.arc(X + 11, Y + 34, 11, 0.2, Math.PI - 0.2); c.stroke(); } if (q.k === 0 && S.ph !== 'result') { for (let i = 0; i < 3; i++) { const u = (now / 2400 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI); emo(c, '💤', X + 130 + u * 90 + Math.sin(u * 8) * 12, Y - 40 - u * 130, 34 + u * 30); } c.globalAlpha = 1; dot(c, X + 30, Y + 30, 10 + (br + 1) * 11, 'rgba(190,230,255,.75)'); }
      if (q.k === 1) emo(c, '❓', X + 150, Y - 90, 80, Math.sin(now / 90) * 0.2); if (aw) { emo(c, '❗', X - 170, Y - 70, 100 + Math.sin(now / 60) * 8); emo(c, '❗', X + 170, Y - 70, 100 + Math.sin(now / 60) * 8); c.fillStyle = 'rgba(255,60,60,.10)'; c.fillRect(Party.V.x0 - 10, Party.V.y0 - 10, 3000, 3000); }
      // つくえと みんな
      for (const p of S.P) { const eat = p.em > 0, hurt = p.st > 0; kid(c, p, p.x, p.y - 4 + (eat ? -5 : 0), { s: 1.35, me: 0, dizzy: hurt, arms: hurt ? 'up' : eat ? 'front' : 0, noShadow: 1, sq: eat ? 0.95 : 1 }); if (eat) { emo(c, FOOD[S.v], p.x + (p.face || 1) * 18, p.y - 52, gold ? 50 : 36); for (let k = 0; k < 4; k++) dot(c, p.x + 14 + Math.cos(k * 1.7) * (30 - p.em * 120), p.y - 50 + Math.sin(k * 1.7) * 16 + (0.16 - p.em) * 160, 3.5, '#c98d55'); } else if (aw && !hurt) emo(c, '🎵', p.x + 34, p.y - 104 + Math.sin(now / 150 + p.i) * 5, 26); if (p === me) Party.arrow(c, p, p.x, p.y - 138); }
      Art.plank(c, Party.V.x0 - 10, 640, Party.V.x1 - Party.V.x0 + 20, 100, ['#e9b878', '#b98048', '#d98a5c', '#d9b27a', '#c79be0'][S.v], 'rgba(90,50,20,.25)'); for (const p of S.P) { oval(c, p.x, 668, 62, 18, 'rgba(0,0,0,.14)'); oval(c, p.x, 662, 60, 17, '#fff'); c.strokeStyle = p.c; c.lineWidth = p === me ? 6 : 4; c.beginPath(); c.ellipse(p.x, 662, 54, 14, 0, 0, TAU); c.stroke(); if (gold) { dot(c, p.x, 648, 62 + Math.sin(now / 70) * 5, 'rgba(255,220,60,.55)'); if (Math.sin(now / 110 + p.i) > 0) emo(c, '✨', p.x + 46, 622, 30); } for (let k = 0; k < 5; k++) emo(c, FOOD[S.v], p.x + (k - 2) * 19, 652 - (k % 2) * 11 - (2 - Math.abs(k - 2)) * 5, gold ? 38 : 30); }
    },
  };
})());
