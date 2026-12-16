// 🗼 ぐらぐら タワー: ゆれる ブロックを タップで おとして つみあげる。まんなかに ぴったりだと きんいろで 2かい ぶん
// ブロックの いちは「おした とき（tt）」で きまるので、子の けいさんも ゲストの がめんも おなじ こたえに なる
// さいごの 9びょうは きんきんタイム（きんいろに なる はばが ひろい）
// 0 ビル / 1 ケーキ: 4だんめごとに おおきくて のせやすい / 2 うちゅう: ゆれかたが ふくざつ
// 3 かぜ: よこかぜで ながされて のる（てんてんの せんが おちる ところ）/ 4 つみき: おおきい ちいさいが ばらばら
Party.add((() => {
  const { clamp, kid, emo, dot, oval, rr, Art } = Party;
  const BW = 124, FH = 46, AMP = 150, NS = 8, FIN = 33;
  // j だんめの はば / よこかぜ / ぴったりの はば
  const wd = (S, j) => S.v === 1 ? (j % 4 === 0 ? 1.45 : 0.9) : S.v === 4 ? [1.3, 0.62, 1, 0.5, 1.4, 0.75][j % 6] : 1, wind = (S, t) => S.v === 3 ? Math.sin(t * 0.85) * 92 : 0, gold = (t) => t > FIN ? 24 : 13;
  const swing = (S, p, t) => { const w = 1.9 + Math.min(1.7, p.nf * 0.055), s = p.nf % 2 ? -1 : 1, u = (t - p.tz) * w; return AMP * s * (S.v === 2 ? Math.cos(u) * 0.72 + Math.cos(u * 1.73) * 0.28 : Math.cos(u)); };
  return {
    emoji: '🗼', hint: 'tap', time: 42, lv: 5, swing, wind, wd, gold, goal: 26, lead: 3, pl: 'nf ms mo tz*50 ' + Array.from({ length: NS }, (_, k) => 'o' + 'abcdefgh'[k]).join(' '),
    init(S) { S.v = S.r % 5; S.P.forEach((p, i) => { p.x = 200 + i * 150; p.y = 590; p.nf = 0; p.F = [0]; p.g = [0]; p.tz = 0.15; p.ms = 0; p.mo = 0; p.cam = 0; this.put(p); }); },
    put(p) { for (let k = 0; k < NS; k++) { const j = p.F.length - 1 - k; p['o' + 'abcdefgh'[k]] = j < 0 ? 999 : Math.round(p.F[j]) + (p.g[j] ? 1000 : 0); } },
    // おとす。かえりち 0: まだ / 1: のった / 2: ぴったり / 3: おちた
    drop(S, p, t) {
      if (t < p.tz + 0.12) return 0; const x = clamp(swing(S, p, t) + wind(S, t), -190, 190), top = p.F[p.F.length - 1], d = Math.abs(x - top); if (d > BW * 0.27 * (wd(S, p.nf) + wd(S, p.nf + 1))) { p.ms = (p.ms + 1) % 100; p.mo = Math.round(x); p.tz = t + 0.75; return 3; }
      const ok = d < gold(t); for (let k = 0; k < (ok ? 2 : 1); k++) { p.F.push(ok ? top : x); p.g.push(ok ? 1 : 0); p.nf++; } p.tz = t + 0.34; return ok ? 2 : 1;
    },
    say(S, p, r) { const x = this.lay(S, p).x; if (r === 3) S.ev('bad', x, 360); else if (r === 2) { S.ev('star', x, 420); } else S.ev('drum', x, 470); },
    tap(S, p, x, y, tt) { const r = this.drop(S, p, tt === undefined ? S.t : clamp(tt, S.t - 0.6, S.t + 0.1)); if (!r) return; this.put(p); p.score = p.nf; if (p === Party.me() || r === 2) this.say(S, p, r); },
    own: {
      fix: { nf: 1 }, init(S, M, p) { M.F = p.F.slice(); M.g = p.g.slice(); M.nf = p._nf === undefined ? p.nf : p._nf; M.tz = p.tz; M.ms = p.ms; S.kb = 0; if (M.F.length !== M.nf + 1) Party.G.load(M, p); },
      tap(S, M, x, y, p) { const r = Party.G.drop(S, M, Math.round(S.t * 100) / 100); if (!r) return false; Party.G.say(S, p, r); }, step() {},
      sync(S, M, was, p) { const e = p._nf - was.nf; S.kb = e ? S.kb + 1 : 0; if (S.kb >= 6) { M.nf = p._nf; Party.G.load(M, p); M.tz = S.t + 0.2; M.off.nf = 0; for (const q of S._hi) q.nf = M.nf; S.kb = 0; } },
    },
    load(M, p) { const F = [], g = []; for (let k = NS - 1; k >= 0; k--) { const v = p['_o' + 'abcdefgh'[k]]; if (v === undefined || v === 999) continue; F.push(v > 500 ? v - 1000 : v); g.push(v > 500 ? 1 : 0); } M.F = Array(Math.max(0, M.nf + 1 - F.length)).fill(F[0] || 0).concat(F); M.g = Array(M.F.length - g.length).fill(0).concat(g); },
    after(S, dt, m, M) { for (const p of S.P) if (p === m && M) { p.nf = M.nf; p.F = M.F; p.g = M.g; p.tz = M.tz; p.ms = M.ms; p.mo = M.mo; } else if (p.oa !== undefined && p.F.length !== p.nf + 1) this.load(p, p); },
    step() {},
    anim(S, dt) { for (const p of S.P) { p.cam += (p.nf - p.cam) * Math.min(1, dt * 7); if (p.nf !== p.n0) { if (p.n0 !== undefined) p.sq = 0.2; p.n0 = p.nf; } if (p.sq > 0) p.sq -= dt; if (p.ms !== p.m0) { if (p.m0 !== undefined) p.fa = 0.001; p.m0 = p.ms; } if (p.fa > 0) { p.fa += dt; if (p.fa > 1) p.fa = 0; } } },
    bot(S, p) {
      if (S.t < p.tz + 0.2) return; if (p.bn !== p.tz) { p.bn = p.tz; p.bw = S.t + Math.random() * (1.6 - S.skill * 1.2); p.be = (Math.random() + Math.random() - 1) * (1.25 - S.skill) * 78; } if (S.t < p.bw) return;
      const top = p.F[p.F.length - 1], a = swing(S, p, S.t - 0.017) + wind(S, S.t - 0.017) - top - p.be, b = swing(S, p, S.t) + wind(S, S.t) - top - p.be; if (a * b <= 0 || S.t > p.bw + 4) this.tap(S, p);
    },
    // じぶんの タワーは まんなかに おおきく、ほかの ひとは りょうわき
    lay(S, p) { const m = Party.me() || S.P[0]; if (p === m) return { x: 600, w: 430, s: 1 }; const o = S.P.filter(q => q !== m), i = o.indexOf(p), n = o.length, half = Math.ceil(n / 2), L = i < half, k = L ? i : i - half, cnt = L ? half : n - half, span = 360, x0 = L ? 10 : 830; return { x: x0 + span * (k + 0.5) / cnt, w: span / cnt - 12, s: Math.min(0.62, span / cnt / 380 + 0.05) }; },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#8fd3ff', '#e0f5ff'], ['#ffc4dc', '#fff0d8'], ['#1f1b54', '#5a3f94'], ['#a8e0d8', '#e8faf0'], ['#ffe39a', '#fff6d8']][S.v]); if (S.v === 2) { for (let i = 0; i < 130; i++) dot(c, V.x0 + R() * 1400, V.y0 + R() * 740, 1 + R() * 2.4, 'rgba(255,255,230,.85)'); emo(c, '🪐', 420, 170, 70); } else for (let i = 0; i < 8; i++) Art.cloud(c, i * 180 + R() * 60, 120 + R() * 420, 0.7 + R() * 0.7, 0.6);
    },
    draw(c, S, now, me) {
      if (S.v === 3) { const w = wind(S, S.ph === 'play' ? S.t : 0) / 92; c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const u = ((now / 900 * Math.sign(w) + i * 0.37) % 1 + 1) % 1; c.globalAlpha = Math.abs(w) * 0.8; c.beginPath(); c.moveTo(u * 1400 - 100, 120 + i * 48); c.lineTo(u * 1400 - 20, 120 + i * 48); c.stroke(); } c.globalAlpha = 1; }
      const PAL = [['#f2b15a', '#c97f2a', '#8fd8ff'], ['#f7d794', '#d9a860', '#ff8fb8'], ['#aab6d8', '#7a86b0', '#ffe27a'], ['#f58a7a', '#c45a4c', '#fff2d8'], ['#7ac0f0', '#4a8cc4', '#ff9ab0']][S.v];
      for (const p of S.P.slice().sort((a) => a === me ? 1 : -1)) {
        const { x, w, s } = this.lay(S, p), fh = FH * s, bw = BW * s, mine = p === me, y = (j) => 560 - (j - p.cam) * fh - Math.max(0, 0) * fh, drop = Math.min(p.cam, 2.6) * fh, Y = (j) => y(j) - fh * 2.6 + fh * 0 + (fh * 2.6 - drop);
        c.save(); rr(c, x - w / 2, 84, w, 620, 22); c.clip(); c.fillStyle = mine ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.18)'; c.fillRect(x - w / 2, 80, w, 640); const g = Y(0) + fh; c.fillStyle = ['#73bb5b', '#c98d55', '#8d86b8', '#7cc47a', '#e0a868'][S.v]; c.fillRect(x - w / 2, g, w, 900); if (S.v === 0) for (let i = -2; i < 3; i++) Art.bush(c, x + i * 80 * s, g, s, '#4f9e4a');
        const sw = (p.sq > 0 ? Math.sin(p.sq * 50) * p.sq * 18 : 0) + Math.sin(now / 700 + p.i) * Math.min(5, p.nf * 0.25) * s, block = (X, T, gold, j, a) => {
          const bw = BW * s * wd(S, j), PA = S.v === 4 ? [['#ff8a8a', '#d05a5a'], ['#7ac0f0', '#4a8cc4'], ['#8ed67a', '#5aa848'], ['#ffcf5a', '#d99a20'], ['#c79af0', '#9464c8'], ['#ffa566', '#d4743a']][j % 6].concat(PAL[2]) : PAL; c.save(); c.translate(X, T + fh / 2); if (a) c.rotate(a); const h = bw / 2, t = -fh / 2; c.fillStyle = gold ? '#e0a010' : PA[1]; rr(c, -h, t, bw, fh, 6 * s); c.fill(); c.fillStyle = gold ? '#ffd23f' : PA[0]; rr(c, -h, t, bw, fh - 7 * s, 6 * s); c.fill();
          if (S.v === 1) { c.fillStyle = j % 3 === 1 ? '#8a5a34' : PAL[2]; rr(c, -h - 2 * s, t - 3 * s, bw + 4 * s, 13 * s, 6 * s); c.fill(); for (let i = 0; i < 5; i++) dot(c, -h + (i + 0.5) * bw / 5, t + 9 * s, 8 * s, j % 3 === 1 ? '#8a5a34' : PAL[2]); if (gold) emo(c, '🍓', 0, t + 26 * s, 22 * s); } else for (let i = 0; i < 4; i++) { c.fillStyle = gold ? '#fff6c0' : (i + j) % 3 ? PAL[2] : '#fff6c0'; rr(c, -h + (i + 0.5) * bw / 4 - 9 * s, t + 10 * s, 18 * s, 20 * s, 4 * s); c.fill(); } c.restore();
        };
        for (let j = Math.max(0, Math.floor(p.cam - 8 / s)); j < p.F.length; j++) { const k = p.F.length - 1 - j, T = Y(j); if (T > 720) continue; block(x + p.F[j] * s + sw * Math.max(0, 1 - k * 0.09), T, p.g[j], j); } const ty = Y(p.F.length - 1), tx = x + p.F[p.F.length - 1] * s + sw; kid(c, p, tx, ty + 3 * s, { s: 0.92 * s, noShadow: 1, arms: p.fa > 0 ? 'up' : 0, dizzy: p.fa > 0, me: 0 });
        const hy = Y(p.nf) - fh * 5.2 + 0; c.strokeStyle = 'rgba(60,60,80,.55)'; c.lineWidth = 5 * s; if (S.ph !== 'result') { c.beginPath(); c.moveTo(x - w / 2, 106); c.lineTo(x + w / 2, 106); c.stroke(); if (S.ph !== 'play' || S.t >= p.tz) { const bx = x + swing(S, p, S.ph === 'play' ? Math.max(S.t, p.tz) : p.tz) * s, by = Math.max(150, hy); c.beginPath(); c.moveTo(bx, 106); c.lineTo(bx, by); c.stroke(); c.fillStyle = '#5a6070'; rr(c, bx - 16 * s, 98, 32 * s, 16, 6); c.fill(); block(bx, by, 0, p.nf + 1); if (mine && S.ph === 'play') { const top = x + p.F[p.F.length - 1] * s, wx = x + clamp(swing(S, p, Math.max(S.t, p.tz)) + wind(S, S.t), -190, 190) * s, dd = Math.abs(wx - top), near = dd < BW * 0.27 * (wd(S, p.nf) + wd(S, p.nf + 1)); c.strokeStyle = S.t > FIN && dd < 24 ? '#ffd23f' : near ? 'rgba(90,220,110,.85)' : 'rgba(255,255,255,.4)'; c.lineWidth = S.t > FIN ? 8 : 4; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(bx, by + fh + 6); c.lineTo(wx, ty - 84 * s); c.stroke(); c.setLineDash([]); } } }
        if (p.fa > 0) block(x + p.mo * s * (1 + p.fa * 0.3), hy + fh + p.fa * p.fa * 900, 0, 0, p.fa * 4 * Math.sign(p.mo || 1)); c.restore(); c.strokeStyle = p.c; c.lineWidth = mine ? 8 : 5; rr(c, x - w / 2, 84, w, 620, 22); c.stroke(); if (mine) Party.arrow(c, p, tx, ty - 84);
        const mx = Math.max(26, ...S.P.map(q => q.nf)), gx = x + w / 2 - 15; c.fillStyle = 'rgba(0,0,0,.15)'; rr(c, gx - 5, 130, 10, 540, 5); c.fill(); dot(c, gx, 670 - 540 * clamp(p.nf / mx, 0, 1), 9, p.c); if (p.nf && p.nf === Math.max(...S.P.map(q => q.nf))) emo(c, '👑', x - w / 2 + 24, 118, 30);
      }
    },
  };
})());
