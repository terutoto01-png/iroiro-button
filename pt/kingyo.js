// 🐟 きんぎょすくい: ゆびで ポイを うごかして、はなすと すくう。かみは だんだん ぬれて やぶれる（すこし まつと あたらしく なる）
// 0: きんぎょ / 1: かめと ふぐ（はやい）/ 2: よるの ひかる さかな
Party.add((() => {
  const { TAU, clamp, emo, dot, oval, rr, Art, dist } = Party;
  const X0 = 110, Y0 = 130, X1 = 1090, Y1 = 590; // みず
  // しゅるい: てん・おおきさ・はやさ・かみの いたみ
  const K = [[1, 24, 60, 1, '#ff5f3a', '#ff9a6b'], [2, 28, 85, 1, '#33333d', '#6a6a7a'], [4, 38, 70, 2, '#ffc21f', '#fff0a0'], [3, 34, 34, 2, '#3f9a5a', '#8ad08f']];
  const C = [[0, 0, 0, 1, 0, 1, 2], [3, 0, 1, 1, 3, 0, 2], [0, 1, 2, 1, 0, 2, 1]];
  return {
    emoji: '🐟', hint: 'drag', time: 45, goal: 12, pl: 'x~ y~ w br-50 dp-50', lists: { F: 'id x~ y~ a@100 k' }, lead: 4,
    init(S) { S.v = S.r % 3; S.F = []; for (let i = 0; i < 15; i++) S.F.push(this.fish(S, S.rng, i < 12)); S.P.forEach((p, i) => { p.x = 260 + i * 680 / (S.n - 1); p.y = 470; p.w = 0; p.br = 0; p.dp = 0; }); S.ft = 1; },
    fish(S, R, inn) { const k = C[S.v][Math.floor(R() * 7)], s = R() < 0.5 ? 0 : 1; return { id: S.uid(), x: inn ? X0 + 60 + R() * (X1 - X0 - 120) : s ? X1 + 30 : X0 - 30, y: Y0 + 50 + R() * (Y1 - Y0 - 100), a: inn ? R() * TAU : s ? Math.PI : 0, k, w: R() * 9, fl: 0 }; },
    flick(S, p, x0, y0, x1, y1) { this.scoop(p, x1, y1); },
    scoop(p, x, y) { if (p.br > 0 || p.dp > 0 || p.sc) return; p.sc = 1; p.in.x = x; p.in.y = y; p.sct = 0; },
    // ポイの うごき。すくう しゅんかんに true
    poi(S, p, dt) {
        if (p.br > 0) { p.br -= dt; if (p.br <= 0) { p.w = 0; p.sc = 0; S.ev('pop', p.x, p.y, p.i + 1); } } const on = p.in.d || p.sc; const dx = p.in.x - p.x, dy = p.in.y - p.y, d = Math.hypot(dx, dy); p.sp = 0; if (on && d > 2 && p.dp <= 0) { const m = Math.min(d, 620 * dt); p.x += dx / d * m; p.y += dy / d * m; p.sp = m / dt; } p.x = clamp(p.x, X0 + 20, X1 - 20); p.y = clamp(p.y, Y0 + 10, Y1 - 10);
        if (p.dp > 0) { p.dp -= dt; return false; } if (!p.sc) return false; p.sct += dt; if (Math.hypot(clamp(p.in.x, X0 + 20, X1 - 20) - p.x, clamp(p.in.y, Y0 + 10, Y1 - 10) - p.y) > 8 && p.sct < 1.2) return false;
        p.sc = 0; return true;
    },
    under: (S, p) => S.F.filter(f => !f.g && !Party.hid(S, f.id) && Math.hypot(f.x - p.x, f.y - p.y) < 40 + K[f.k][1] * 0.35).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 2),
    own: {
      fix: { x: 4, y: 4 }, init(S, M) { M.sc = 0; M.dp = 0; M.sct = 0; },
      step(S, M, dt, p) { M.br = p.br; if (Party.G.poi(S, M, dt)) { M.dp = 0.45; S.ev('splash', M.x, M.y); for (const f of Party.G.under(S, M)) { Party.hide(S, f.id, 0.9); S.ev('coin', f.x, f.y, p.i + 1); } } },
      flick(S, M, f) { if (M.br > 0 || M.dp > 0 || M.sc) return false; Party.G.scoop(M, f[2], f[3]); },
    },
    after(S, dt, p, M) { S.F = S.F.filter(f => !Party.hid(S, f.id)); if (M) p.dp = M.dp > 0 ? M.dp : 0; },
    step(S, dt) {
      for (const p of S.P) {
        if (!this.poi(S, p, dt)) continue;
        p.sc = 0; p.dp = 0.45; const G = this.under(S, p); S.ev('splash', p.x, p.y); p.w += 0.5; for (const f of G) { p.w += K[f.k][3]; f.g = 1; p.score += K[f.k][0]; S.ev('coin', f.x, f.y, p.i + 1); } if (p.w >= 5) { p.br = 2.4; p.w = 0; S.ev('bad', p.x, p.y); S.ev('crack', p.x, p.y); }
      }
      S.F = S.F.filter(f => !f.g); S.ft -= dt; if (S.F.length < 15 && S.ft <= 0) { S.ft = 0.45; S.F.push(this.fish(S, Math.random, false)); }
      for (const f of S.F) {
        f.w += dt; f.fl = Math.max(0, f.fl - dt); let ta = f.a + Math.sin(f.w * 1.7 + f.id) * 1.3; for (const p of S.P) { const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < 120 && (p.sp > 330 || p.dp > 0.3) && p.br <= 0) { ta = Math.atan2(f.y - p.y, f.x - p.x); f.fl = 0.7; } }
        if (f.x < X0 + 70 || f.x > X1 - 70 || f.y < Y0 + 50 || f.y > Y1 - 50) ta = Math.atan2(360 - f.y + Math.sin(f.id * 2.3) * 150, 600 - f.x + Math.cos(f.id * 1.7) * 330); let q = (ta - f.a) % TAU; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; f.a += q * Math.min(1, dt * 3.2); const v = K[f.k][2] * (1 + S.v * 0.15) * (f.fl > 0 ? 2.4 : 1); f.x += Math.cos(f.a) * v * dt; f.y += Math.sin(f.a) * v * dt;
      }
    },
    bot(S, p, dt) {
      if (p.br > 0 || p.dp > 0 || p.sc) return; p.th = (p.th === undefined ? 0.6 : p.th) - dt; if (p.th > 0) return; let f = S.F.find(q => q.id === p.tg); if (!f) { f = S.F.slice().sort((a, b) => dist(a, p) - K[a.k][0] * 40 - dist(b, p) + K[b.k][0] * 40)[Math.floor(Math.random() * 3)]; if (!f) return; p.tg = f.id; p.er = [(Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2]; }
      const d = dist(f, p), lead = d / 620 + 0.05, er = 62 - S.skill * 34, x = f.x + Math.cos(f.a) * K[f.k][2] * lead + p.er[0] * er, y = f.y + Math.sin(f.a) * K[f.k][2] * lead + p.er[1] * er; p.in.x = p.x + clamp(x - p.x, -60, 60); p.in.y = p.y + clamp(y - p.y, -60, 60); p.in.d = 1; if (d < 70) { this.scoop(p, x, y); p.in.d = 0; p.tg = 0; p.th = 0.9 + (1 - S.skill) * 1.2 + Math.random() * 0.6; }
    },
    bg(c, S, R) {
      const V = Party.V, n = S.v === 2; Art.sky(c, ...[['#ff8f5a', '#ffd08a'], ['#6cc5a0', '#c9efc0'], ['#241f52', '#4b3b86']][S.v]); for (let x = V.x0 - 20; x < V.x1; x += 90) { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x, V.y0, 45, 900); } for (let i = 0; i < 10; i++) { const x = 30 + i * 127; c.fillStyle = '#7a4b24'; c.fillRect(x - 2, 64, 4, 18); dot(c, x, 98, 20, i % 2 ? '#ff5a4a' : '#ffd23f'); oval(c, x, 98, 9, 20, 'rgba(255,255,255,.35)'); if (n) dot(c, x, 98, 42, 'rgba(255,200,90,.16)'); }
      c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, X0 - 36, Y0 - 16, X1 - X0 + 72, Y1 - Y0 + 70, 60); c.fill(); c.fillStyle = ['#2f7fd0', '#3a8f6d', '#3a3270'][S.v]; rr(c, X0 - 36, Y0 - 30, X1 - X0 + 72, Y1 - Y0 + 66, 60); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, X0 - 24, Y0 - 24, X1 - X0 + 48, 12, 6); c.fill(); const g = c.createLinearGradient(0, Y0, 0, Y1); const q = [['#bfeeff', '#7fd0f2'], ['#b9f0dc', '#74c9b4'], ['#2f4f9a', '#1c2f6b']][S.v]; g.addColorStop(0, q[0]); g.addColorStop(1, q[1]); c.fillStyle = g; rr(c, X0 - 14, Y0 - 12, X1 - X0 + 28, Y1 - Y0 + 24, 44); c.fill();
      for (let i = 0; i < 46; i++) { const x = X0 + R() * (X1 - X0), y = Y0 + R() * (Y1 - Y0); oval(c, x, y, 12 + R() * 18, 7 + R() * 8, n ? 'rgba(120,160,255,.1)' : 'rgba(60,120,170,.1)'); } for (let i = 0; i < 4; i++) emo(c, ['🪷', '🍃'][i % 2], X0 + 60 + (i % 2) * (X1 - X0 - 120), Y0 + 50 + Math.floor(i / 2) * (Y1 - Y0 - 100), 46);
    },
    draw(c, S, now, me) {
      const t = now / 1000; c.lineWidth = 3; for (let i = 0; i < 9; i++) { const u = (t * 0.22 + i * 0.37) % 1; c.strokeStyle = `rgba(255,255,255,${0.4 * (1 - u)})`; c.beginPath(); c.ellipse(X0 + 80 + (i * 331) % 820, Y0 + 60 + (i * 197) % 340, 14 + u * 44, 7 + u * 24, 0, 0, TAU); c.stroke(); }
      for (const f of S.F) {
        const [, r, , , c1, c2] = K[f.k], w = Math.sin(t * 9 + f.id) * 0.35; c.save(); c.translate(f.x + 5, f.y + 11); c.rotate(f.a); oval(c, 0, 0, r, r * 0.5, 'rgba(0,40,80,.18)'); c.restore(); c.save(); c.translate(f.x, f.y); c.rotate(f.a); if (S.v === 2) dot(c, 0, 0, r * 1.5, f.k === 2 ? 'rgba(255,220,90,.28)' : 'rgba(130,220,255,.22)');
        if (f.k === 3) { for (const [a, b] of [[14, 20], [14, -20], [-16, 19], [-16, -19]]) oval(c, a, b + Math.sin(t * 6 + a) * 4, 10, 6, '#7cc47a'); dot(c, r * 0.95, 0, 11, '#8ad08f'); dot(c, r * 1.1, -5, 2.5, '#222'); dot(c, r * 1.1, 5, 2.5, '#222'); oval(c, 0, 0, r * 0.86, r * 0.72, c1); c.strokeStyle = c2; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, r * 0.45, r * 0.38, 0, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.38); c.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.66); c.stroke(); } }
        else { c.fillStyle = c2; c.save(); c.translate(-r * 0.75, 0); c.rotate(w); c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(-r * 0.6, -r * 0.8, -r * 1.05, -r * 0.5); c.quadraticCurveTo(-r * 0.6, 0, -r * 1.05, r * 0.5); c.quadraticCurveTo(-r * 0.6, r * 0.8, 6, 0); c.fill(); c.restore(); for (const s of [-1, 1]) oval(c, r * 0.1, s * r * 0.48, r * 0.34, r * 0.15, c2, s * (0.6 + w * 0.5)); oval(c, 0, 0, r, r * 0.52, c1); oval(c, -r * 0.1, -r * 0.05, r * 0.5, r * 0.22, c2); for (const s of [-1, 1]) { dot(c, r * 0.62, s * r * 0.34, r * 0.17, '#fff'); dot(c, r * 0.67, s * r * 0.36, r * 0.09, '#222'); } } c.restore();
      }
      S.P.forEach((p, i) => { const w = 660 / S.n, x = 600 + (i - (S.n - 1) / 2) * Math.min(160, w + 30), y = 655; oval(c, x, y + 16, 66, 16, 'rgba(0,0,0,.2)'); c.fillStyle = p.c; c.beginPath(); c.moveTo(x - 62, y - 14); c.quadraticCurveTo(x - 52, y + 26, x - 24, y + 28); c.lineTo(x + 24, y + 28); c.quadraticCurveTo(x + 52, y + 26, x + 62, y - 14); c.fill(); oval(c, x, y - 14, 62, 17, '#d5f3ff'); for (let k = 0; k < Math.min(9, Math.ceil(p.score / 2)); k++) oval(c, x - 36 + (k % 5) * 18, y - 18 + Math.floor(k / 5) * 9, 8, 4.5, k % 3 === 2 ? '#ffc21f' : '#ff6f4a', Math.sin(t * 2 + k) * 0.4); emo(c, p.av, x, y + 8, 34); if (p === me) Party.arrow(c, p, x, y - 46); });
      for (const p of S.P.slice().sort((a, b) => (a === me ? 1 : 0) - (b === me ? 1 : 0))) {
        const dip = p.dp > 0 ? Math.sin(clamp(p.dp / 0.45, 0, 1) * Math.PI) : 0, z = 26 * (1 - dip), x = p.x, y = p.y - z; oval(c, p.x + 4, p.y + 8, 40, 30, 'rgba(0,30,70,.22)'); c.strokeStyle = p.d; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 27, y + 27); c.lineTo(x + 66, y + 66); c.stroke(); c.strokeStyle = p.c; c.lineWidth = 6; c.stroke(); if (p.br > 0) { c.globalAlpha = 0.6; } else { c.fillStyle = `rgba(255,255,255,${0.82 - p.w * 0.09})`; c.beginPath(); c.arc(x, y, 37, 0, TAU); c.fill(); for (let k = 0; k < Math.floor(p.w); k++) dot(c, x + Math.cos(k * 2.4) * 17, y + Math.sin(k * 2.4) * 17, 8, 'rgba(110,190,230,.6)'); if (p.w >= 3.5) { c.strokeStyle = 'rgba(70,120,160,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 20, y - 10); c.lineTo(x - 4, y + 2); c.lineTo(x - 10, y + 12); c.lineTo(x + 12, y + 20); c.stroke(); } }
        c.strokeStyle = '#fff'; c.lineWidth = 11; c.beginPath(); c.arc(x, y, 38, 0, TAU); c.stroke(); c.strokeStyle = p.c; c.lineWidth = 7; c.stroke(); if (p.br > 0) { c.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 6; k++) { const a = k * 1.05; c.beginPath(); c.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); c.lineTo(x + Math.cos(a + 0.4) * 34, y + Math.sin(a + 0.4) * 34); c.lineTo(x + Math.cos(a + 0.2) * 20, y + Math.sin(a + 0.2) * 20); c.fill(); } c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 50, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.br / 2.4)); c.stroke(); }
        emo(c, p.av, x + 72, y + 72, 36); if (p === me) Party.arrow(c, p, x, y - 52);
      }
    },
  };
})());
