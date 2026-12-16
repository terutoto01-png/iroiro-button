// 🍡 ぺったん もちつき（きょうりょく）: まるが わっかに かさなった とき タップ！ みんなの ぺったんで おもちが ふくらむ
// たいこの おとは じぶんの がめんの とけいで ならすので、はなれて いても ずれない
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const LX = 270, LY = 612, SP = 330;
  const PAT = [[[0, 1, 2, 3], [0, 1, 2, 2.5, 3], [0, 1, 1.5, 2, 3], [0, 2, 3]], [[0, 1, 2, 2.5, 3], [0, 0.5, 1, 2, 3], [0, 1, 1.5, 2, 2.5, 3], [0, 1, 2, 3, 3.5]], [[0, 0.5, 1, 2, 2.5, 3], [0, 1, 1.5, 2, 3, 3.5], [0, 0.5, 1, 1.5, 2, 3], [0, 1, 2, 2.5, 3, 3.5]]];
  return {
    emoji: '🍡', hint: 'tap', time: 42, coop: true, pl: 'hm*50 ju', net: 'g~10',
    init(S) { S.v = S.r % 3; S.bt = [0.74, 0.68, 0.62][S.v]; S.N = []; for (let b = 0, t = 2.2; t < 38; b++, t += S.bt * 4) for (const q of PAT[S.v][b === 0 ? 0 : Math.floor(S.rng() * 4)]) if (t + q * S.bt < 39) S.N.push(t + q * S.bt); S.g = 0; S.need = S.N.length * 1.02; S.mute = 1; S.P.forEach((p, i) => { p.hm = 0; p.ju = 0; p.nx = 0; p.hit = {}; p.x = 0; p.y = 0; }); S.dn = 0; },
    tap(S, p, x, y, tt) {
      if (p.hm > 0.22) return; p.hm = 0.34; let b = -1, bd = 9; S.N.forEach((t, i) => { const d = Math.abs(t - tt); if (d < bd && !p.hit[i]) { bd = d; b = i; } }); const X = 600, Y = 420;
      if (bd < 0.23) { p.hit[b] = 1; const g = bd < 0.1 ? 2 : 1; p.ju = g; p.score += g; const w = 0.2; S.g += g * (p.cpu ? w : 1) / (S.n - S.P.filter(q => q.cpu).length * (1 - w)) * 1.02; S.ev(g === 2 ? 'coin' : 'pop', X + (Math.random() - 0.5) * 120, Y - 40, p.i + 1); } else { p.ju = 3; S.ev('crack', X, Y); }
    },
    // ゲスト: きねと おとは すぐ（あたりの きまりは tap と おなじ。じこくを おくるので こたえも おなじ）
    own: {
      init(S, M) { M.hm = 0; M.ju = 0; M.hit = {}; }, step(S, M, dt) { if (M.hm > 0) M.hm -= dt; },
      tap(S, M, x, y, p) { if (M.hm > 0.22) return false; M.hm = 0.34; let b = -1, bd = 9; S.N.forEach((t, i) => { const d = Math.abs(t - S.t); if (d < bd && !M.hit[i]) { bd = d; b = i; } }); if (bd < 0.23) { M.hit[b] = 1; M.ju = bd < 0.1 ? 2 : 1; S.ev(M.ju === 2 ? 'coin' : 'pop', 600, 380, p.i + 1); } else { M.ju = 3; S.ev('crack', 600, 420); } },
    },
    after(S, dt, p, M) { if (M) { p.hm = Math.max(0, M.hm); p.ju = M.ju; } },
    step(S, dt) { for (const p of S.P) if (p.hm > 0) p.hm -= dt; if (S.t > 40.2) { S.win = S.g >= S.need * (1 - Math.min(0.5, Party.ease * 0.15)) ? 1 : 0; S.done = true; } },
    anim(S) { if (S.ph !== 'play') { S.dn = 0; return; } while (S.dn < S.N.length && S.N[S.dn] <= S.t) { if (S.t - S.N[S.dn] < 0.2) { Sfx.tone(120, 0.16, 'sine', 0.3, 0, 60); Sfx.tone([523, 587, 659, 784, 880][S.dn * 7 % 5], 0.2, 'triangle', 0.1); S.bp = performance.now(); } S.dn++; } },
    bot(S, p) { while (p.nx < S.N.length && S.N[p.nx] < S.t - 0.25) { p.nx++; p.er = undefined; } const t = S.N[p.nx]; if (t === undefined) return; if (p.er === undefined) p.er = Math.random() < 0.06 + (1 - S.skill) * 0.2 ? 9 : (Math.random() + Math.random() - 1) * (0.26 - S.skill * 0.14); if (S.t >= t + p.er) { this.tap(S, p, 0, 0, S.t); p.nx++; p.er = undefined; } },
    bg(c, S, R) {
      Art.sky(c, ...[['#ffd9a0', '#fff3d6'], ['#1d2a5c', '#4f6aa8'], ['#ffb7cf', '#ffeef3']][S.v]); const V = Party.V; if (S.v === 1) { for (let i = 0; i < 60; i++) dot(c, V.x0 + R() * 1400, R() * 330, 1 + R() * 2, '#fff'); dot(c, 940, 190, 74, '#ffeeb0'); emo(c, '🐇', 940, 196, 70); } else for (let i = 0; i < 4; i++) Art.cloud(c, 120 + i * 320, 130 + R() * 60, 0.9, 0.8);
      Art.hills(c, 360, S.v === 1 ? '#2f4672' : '#b7d68a', 22, 1); for (let i = 0; i < 9; i++) { const x = i * 150 - 10; c.fillStyle = S.v === 1 ? '#243a5f' : '#8cbf6a'; c.beginPath(); c.arc(x, 420, 70, Math.PI, 0); c.fill(); } c.fillStyle = S.v === 1 ? '#8f7657' : '#e8c88f'; c.fillRect(V.x0, 418, 3000, 400); c.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 9; i++) c.fillRect(V.x0, 430 + i * 32, 3000, 3); if (S.v === 2) for (let i = 0; i < 40; i++) emo(c, '🌸', V.x0 + R() * 1400, 90 + R() * 420, 18 + R() * 20, R() * 6);
      for (const x of [90, 1110]) { c.fillStyle = '#7a4b24'; c.fillRect(x - 6, 190, 12, 250); for (let k = 0; k < 2; k++) { dot(c, x, 220 + k * 92, 38, '#ff6b4a'); oval(c, x, 220 + k * 92, 17, 38, '#ff9a6b'); c.fillStyle = '#4a2b16'; c.fillRect(x - 15, 180 + k * 92, 30, 8); c.fillRect(x - 15, 252 + k * 92, 30, 8); } }
    },
    draw(c, S, now, me) {
      const X = 600, Y = 455, u = clamp(S.g / S.need, 0, 1.15), bop = clamp(1 - (now - (S.bp || 0)) / 180, 0, 1), n = S.n; const full = u >= 1;
      const back = S.P.filter((p, i) => i % 2 === 0), fr = S.P.filter((p, i) => i % 2 === 1); const man = (p, k, s) => {
        const L = S.P.filter((q, i) => i % 2 === p.i % 2), j = L.indexOf(p), side = p.i % 2 ? 1 : -1, x = X + side * (185 + j * 118), y = Y + 46 - j * 34, h = p.hm > 0 ? clamp((0.34 - p.hm) / 0.09, 0, 1) * clamp(p.hm / 0.12, 0, 1) : 0, f = -side; p.face = f; kid(c, p, x, y, { s: 1.3, me: p === me, arms: 'front', z: h * 10 });
        const hx = x + f * 24, hy = y - 46, a = f * (-0.9 + h * 1.75), len = 112; c.save(); c.translate(hx, hy); c.rotate(a); c.strokeStyle = '#c98d55'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 10); c.lineTo(0, -len); c.stroke(); c.fillStyle = '#e3b57c'; rr(c, -34, -len - 22, 68, 42, 12); c.fill(); c.fillStyle = p.c; c.fillRect(-34 + (f > 0 ? 54 : 0), -len - 22, 14, 42); c.restore(); if (p.hm > 0.02 && p.ju) emo(c, p.ju === 2 ? '🌟' : p.ju === 1 ? '🎵' : '💨', x, y - 150 - (0.34 - p.hm) * 80, p.ju === 2 ? 50 : 38);
      };
      S.P.forEach(p => man(p)); oval(c, X, Y + 66, 142, 34, 'rgba(0,0,0,.2)'); c.fillStyle = '#8a5a34'; c.beginPath(); c.moveTo(X - 122, Y - 34); c.quadraticCurveTo(X - 104, Y + 70, X - 70, Y + 72); c.lineTo(X + 70, Y + 72); c.quadraticCurveTo(X + 104, Y + 70, X + 122, Y - 34); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(X - 96, Y - 14); c.quadraticCurveTo(X - 82, Y + 56, X - 60, Y + 60); c.lineTo(X - 40, Y + 60); c.quadraticCurveTo(X - 66, Y + 30, X - 72, Y - 14); c.fill(); oval(c, X, Y - 34, 122, 34, '#6d4526'); oval(c, X, Y - 34, 104, 26, '#4f3019');
      const mw = 62 + u * 46, mh = 26 + u * 104 - bop * 10, my = Y - 30; c.fillStyle = full ? '#fff9d8' : '#fff'; c.beginPath(); c.moveTo(X - mw - bop * 8, my); c.bezierCurveTo(X - mw - 12, my - mh * 1.1, X - mw * 0.4, my - mh * 1.25, X, my - mh * 1.25); c.bezierCurveTo(X + mw * 0.4, my - mh * 1.25, X + mw + 12, my - mh * 1.1, X + mw + bop * 8, my); c.quadraticCurveTo(X, my + 30, X - mw - bop * 8, my); c.fill(); for (const s of [-1, 1]) { dot(c, X + s * 20, my - mh * 0.55, 5.5, '#54404a'); oval(c, X + s * 36, my - mh * 0.42, 10, 6, 'rgba(255,130,150,.55)'); } c.strokeStyle = '#54404a'; c.lineWidth = 4; c.beginPath(); c.arc(X, my - mh * 0.5, 9, 0.2, Math.PI - 0.2); c.stroke(); if (full) emo(c, '👑', X, my - mh * 1.25 - 22, 50);
      c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, 420, 112, 360, 24, 12); c.fill(); c.fillStyle = full ? '#ffcf33' : '#ff8fb8'; rr(c, 423, 115, Math.max(12, 354 * Math.min(1, u)), 18, 9); c.fill(); emo(c, '🍡', 788, 124, 46);
      rr(c, 110, LY - 46, 980, 92, 46); c.fillStyle = 'rgba(60,40,30,.8)'; c.fill(); c.strokeStyle = me ? me.c : '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(LX, LY, 42 + bop * 7, 0, TAU); c.stroke(); dot(c, LX, LY, 35, 'rgba(255,255,255,.16)'); const t = S.ph === 'play' ? S.t : S.ph === 'intro' ? S.pt - 3.2 : 99;
      S.N.forEach((q, i) => { const x = LX + (q - t) * SP; if (x < 130 || x > 1070 || (q < t - 0.06)) return; const hot = Math.abs(q - t) < 0.12; dot(c, x, LY, hot ? 36 : 31, hot ? '#ffe36b' : '#fff'); emo(c, '🍡', x, LY, 40); }); if (me && me.lt && now - me.lt < 160) { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(LX, LY, 46 + (now - me.lt) / 6, 0, TAU); c.stroke(); }
    },
    localTap(S, p) { p.lt = performance.now(); },
  };
})());
