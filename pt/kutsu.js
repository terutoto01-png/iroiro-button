// 🥾 くつとばし: ブランコが まえへ ふれた ときに タップ！ くつが とんで いく。とおいほど たかい てん、🎁 に のると +4
// とぶ きょりは「おした とき（tt）」だけで きまるので、どの がめんでも おなじ ところに おちる
// さいごの 9びょうは てんが 2ばい
// 0 こうえん / 1 かぜ: おいかぜ・むかいかぜ / 2 つき: ブランコが はやく なったり ゆっくりに なったり
// 3 いけ: とおくに いけが 2つ。おちると 0てん（いちばん とおくか、てまえか）/ 4 うごく 🎁: ゆっくり いったりきたり。のると +6
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const X0 = 150, BX = 4.5, HIT = 50, FIN = 33, POND = [[500, 640], [760, 880]], wet = (S, d) => S.v === 3 && POND.some(q => d > q[0] && d < q[1]);
  const rowY = (S, i) => 168 + (i + 0.5) * (520 / S.n), LEN = (S) => Math.min(74, 330 / S.n);
  const phi = (S, p, t) => (S.v === 2 ? t * 2.45 + Math.sin(t * 0.9 + p.i) * 1.1 : t * 2.55) + p.i * 0.7;
  const wind = (S, t) => S.v === 1 ? Math.sin(t * 0.55 + S.wp) * 190 : 0;
  const far = (S, p, t) => { const f = phi(S, p, t), k = Math.cos(f); if (k <= 0.05) return 70; const d = k * Math.sin(2 * clamp(0.35 + 0.75 * Math.sin(f), 0, Math.PI / 2)); return Math.round(clamp(70 + d * 1010 + wind(S, t) * d, 70, 1010)); };
  const gift = (S, t) => S.v === 4 ? 780 + Math.sin(t * 0.8 + S.wp) * 300 : S.X[Math.min(S.X.length - 1, Math.floor(t / BX))], pts = (d) => d > 860 ? 4 : d > 640 ? 3 : d > 380 ? 2 : 1, fly = (d) => 0.45 + d / 1500;
  return {
    emoji: '🥾', hint: 'tap', time: 42, lv: 5, goal: 46, far, gift, pl: 'sz*50 ds gk', lead: 3,
    init(S) { S.v = S.r % 5; S.wp = S.rnd(0, 6); S.X = []; let x = 0; for (let i = 0; i < 12; i++) { let q; do q = S.rnd(430, 1080); while (Math.abs(q - x) < 170 || (S.v === 3 && POND.some(o => q - X0 > o[0] - 40 && q - X0 < o[1] + 40))); S.X.push(x = q); } S.P.forEach((p, i) => { p.x = X0; p.y = rowY(S, i); p.sz = -9; p.ds = 0; p.ld = 1; p.gk = 0; }); },
    kick(S, p, t) { if (t < 0.15 || t < p.sz + fly(p.ds) + 0.4) return false; p.sz = t; p.ds = far(S, p, t); p.ld = 0; return true; },
    tap(S, p, x, y, tt) { if (this.kick(S, p, tt === undefined ? S.t : clamp(tt, S.t - 0.6, S.t + 0.1)) && p === Party.me()) Party.early('whoosh', X0, p.y - 30, 0); },
    // くつが おちた
    land(S, p) { if (p.ld || S.t < p.sz + fly(p.ds)) return; p.ld = 1; const T = p.sz + fly(p.ds), k = Math.floor(T / BX) + 1, x = X0 + p.ds, g = p.gk !== k && Math.abs(gift(S, T) - x) < HIT; if (g) p.gk = k; const w = !g && wet(S, p.ds), v = w ? 0 : (pts(p.ds) + (g ? (S.v === 4 ? 6 : 4) : 0)) * (T > FIN ? 2 : 1); if (w) { S.ev('splash', x, p.y); return; } if (S.host) p.score += v; S.ev('drum', x, p.y); S.ev(g ? 'star' : 'coin', x, p.y - 10, g ? 0 : p.i + 1); },
    own: {
      init(S, M, p) { M.sz = p.sz; M.ds = p.ds; M.ld = 1; M.gk = p.gk; },
      tap(S, M, x, y, p) { if (!Party.G.kick(S, M, Math.round(S.t * 100) / 100)) return false; S.ev('whoosh', X0, p.y - 30); }, step(S, M) { Party.G.land(S, M); },
    },
    after(S, dt, p, M) { if (M) { p.sz = M.sz; p.ds = M.ds; p.gk = M.gk; } },
    step(S) { for (const p of S.P) this.land(S, p); },
    bot(S, p) {
      if (S.t < p.sz + fly(p.ds) + 0.5) return; if (p.bz !== p.sz) { p.bz = p.sz; p.bt = S.t; const k = Math.floor((S.t + 1.2) / BX) + 1, e = (Math.random() + Math.random() - 1) * (1.3 - S.skill) * 330; p.bd = p.gk !== k && Math.random() < 0.35 + S.skill * 0.5 ? gift(S, S.t + 1.2) - X0 + e * 0.6 : 900 - Math.abs(e) * 1.2; p.bw = S.t + Math.random() * 1.1; if (wet(S, p.bd) && Math.random() < 0.3 + S.skill * 0.7) p.bd = p.bd > 700 ? 930 : 440; }
      if (S.t > p.bw && (Math.abs(far(S, p, S.t) - p.bd) < 45 || S.t > p.bt + 4.5)) this.tap(S, p);
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#8fdcff', '#d8f5ff'], ['#ffcf9a', '#fff0cf'], ['#191544', '#3f3a86'], ['#a8e8f0', '#e4fbf6'], ['#d8c8ff', '#f8f0ff']][S.v]); if (S.v === 2) { for (let i = 0; i < 100; i++) dot(c, V.x0 + R() * 1400, V.y0 + R() * 700, 1 + R() * 2.2, 'rgba(255,255,230,.8)'); emo(c, '🌍', 1090, 120, 80); } else for (let i = 0; i < 4; i++) Art.cloud(c, 160 + i * 300 + R() * 60, 110 + R() * 24, 0.6, 0.8);
      const h = 520 / S.n; for (const p of S.P) {
        const y = rowY(S, p.i); c.fillStyle = [['#8fd06a', '#7fc45c'], ['#e6c67a', '#dcb866'], ['#9a94c4', '#8a84b6'], ['#86cf8a', '#76c07c'], ['#b0dc80', '#a0cf70']][S.v][p.i % 2]; c.fillRect(V.x0, y + 4, V.x1 - V.x0, h * 0.46); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(V.x0, y + 4, V.x1 - V.x0, 4);
        for (const [d0, d1, a] of [[380, 640, 0.14], [640, 860, 0.28], [860, 1040, 0.46]]) { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(X0 + d0, y + 4, d1 - d0, h * 0.4); for (let k = 0, n = pts(d0 + 10); k < n; k++) emo(c, '⭐', X0 + d0 + 24 + k * 22, y + h * 0.24, 18); }
        if (S.v === 3) for (const [a, b] of POND) { rr(c, X0 + a, y + 2, b - a, h * 0.42, 18); c.fillStyle = '#3f9fd8'; c.fill(); rr(c, X0 + a + 7, y + 7, b - a - 14, h * 0.42 - 12, 14); c.fillStyle = '#6cc4ee'; c.fill(); emo(c, '🐊', X0 + (a + b) / 2, y + h * 0.2, Math.min(56, h * 0.5)); }
      }
    },
    draw(c, S, now, me) {
      const t = S.ph === 'intro' ? 0 : S.t, h = 520 / S.n, L = LEN(S), s = L / 74, gx = gift(S, t), gl = BX - t % BX, w = wind(S, t);
      for (const p of S.P) {
        const y = p.y, mine = p === me, th = Math.sin(phi(S, p, t)) * 1.0, px = X0 - 20, py = y - L - 14 * s; if (mine) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(Party.V.x0 - 5, y - h * 0.5, 2600, h * 0.96); c.strokeStyle = p.c; c.lineWidth = 5; c.strokeRect(Party.V.x0 - 5, y - h * 0.5, 2600, h * 0.96); }
        if (!(p.gk === Math.floor(t / BX) + 1)) { const z = gl < 0.4 ? gl / 0.4 : Math.min(1, (BX - gl) * 4), bz = gl < 1.2 ? Math.sin(now / 40) * 3 : 0; oval(c, gx, y + 12, 38, 10, 'rgba(255,220,60,.55)'); emo(c, '🎁', gx + bz, y - 8 - Math.abs(Math.sin(now / 260)) * 5, (44 * s + 10) * z); }
        c.strokeStyle = p.d; c.lineWidth = 7 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(px - 32 * s, y + 8); c.lineTo(px, py); c.lineTo(px + 32 * s, y + 8); c.stroke(); const bx = px + Math.sin(th) * L, by = py + Math.cos(th) * L; c.strokeStyle = '#6b5a48'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke(); c.save(); c.translate(bx, by); c.rotate(-th); c.fillStyle = '#c98d55'; c.fillRect(-22 * s, -2, 44 * s, 6); c.restore(); p.face = 1;
        const T = fly(p.ds), u = (t - p.sz) / T, on = u >= 0 && u < 1 && S.ph !== 'intro'; kid(c, p, bx, by + 6 * s, { s: 0.82 * s, rot: -th * 0.8, noShadow: 1, arms: on ? 'up' : 'front' }); if (!on) emo(c, S.v === 2 ? '🚀' : '🥾', bx + 20 * s * Math.cos(th), by + 8 * s - 20 * s * Math.sin(th), 26 * s + 4, -th); if (mine) Party.arrow(c, p, bx, by - 84 * s);
        if (S.ph !== 'intro' && p.sz > -1) { const x = X0 + p.ds * clamp(u, 0, 1), z = u < 1 ? Math.sin(clamp(u, 0, 1) * Math.PI) * (h * 0.5 + p.ds * 0.05) : 0; if (u < 1 || t - p.sz - T < 1.1) { const a = u < 1 ? 1 : 1 - (t - p.sz - T) / 1.1; c.globalAlpha = a; oval(c, x, y + 12, 18, 5, 'rgba(0,0,0,.25)'); emo(c, S.v === 2 ? '🚀' : '🥾', x, y - 4 - z, 34 * s + 8, u < 1 ? u * 12 : 0); if (u >= 1) for (let k = 0, n = wet(S, p.ds) ? 0 : pts(p.ds); k < n; k++) emo(c, '⭐', x + (k - (n - 1) / 2) * 22, y - 34 - (1 - a) * 24, 24); c.globalAlpha = 1; } }
        if (mine && S.ph === 'play' && !on) { const f = Math.cos(phi(S, p, t)); c.globalAlpha = 0.85; const gx0 = 270, q = (far(S, p, t) - 70) / 940; rr(c, gx0, y - h * 0.36, 130, 13, 6); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill(); if (f > 0) { rr(c, gx0, y - h * 0.36, 130 * clamp(q, 0.05, 1), 13, 6); c.fillStyle = q > 0.83 ? '#ff5a5a' : q > 0.6 ? '#ffc21f' : '#5ac15a'; c.fill(); } c.globalAlpha = 1; }
      }
      if (S.ph === 'play' && t > FIN) for (const x of [60, 1140]) emo(c, '👑', x, 112 + Math.sin(now / 150) * 6, 58);
      if (S.v === 1) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 14; i++) { const u = ((now / 900 * Math.sign(w) * 0.9 + i * 0.37) % 1 + 1) % 1; c.globalAlpha = Math.abs(w) / 190 * 0.8; c.beginPath(); c.moveTo(u * 1300 - 50, 140 + i * 40); c.lineTo(u * 1300 + 20, 140 + i * 40); c.stroke(); } c.globalAlpha = 1; emo(c, '🎏', 1130, 118, 60, -w / 300); }
    },
  };
})());
