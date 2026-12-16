// 🥕 もぐらの にんじん どろぼう: ひとりが もぐら（👑）。あなを タップして でてきて にんじんを たべる
// ほかの ひとは ピコピコ ハンマーで ぽかっ。もぐらは ラウンドごとに こうたい
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art } = Party;
  const HX = (k) => 240 + (k % 4) * 240, HY = (k) => 240 + Math.floor(k / 4) * 165;
  const near = (x, y) => { let b = -1, bd = 125; for (let k = 0; k < 12; k++) { const d = Math.hypot(HX(k) - x, (HY(k) - 30 - y)); if (d < bd) { bd = d; b = k; } } return b; };
  return {
    emoji: '🥕', hint: 'tap', time: 45, goal: 10, pl: 'hh ht*50', lists: { H: 'ca', N: 'id h up~50 st*50' }, net: 'mh mu~50 ms*50 mt*50', // lead なし
    init(S) {
      S.v = S.r % 3; S.m = (S.r + 1) % S.n; S.H = Array.from({ length: 12 }, () => ({ ca: 1, t: 0 })); S.N = []; S.nt = 0.5; S.mh = 5; S.mu = 0; S.ms = 0; S.mt = 0; S.go = -1; S.hy = []; S.ko = new Set(); S.P.forEach((p, i) => { p.hh = -1; p.ht = 0; p.x = 600; p.y = 600; });
      S.P.forEach((p, i) => { const L = S.P.filter((_, j) => j !== S.m), k = L.indexOf(p); p.x = k < 0 ? -200 : k % 2 ? 1130 - Math.floor(k / 2) * 10 : 70 + Math.floor(k / 2) * 10; p.y = 330 + Math.floor(k / 2) * 190; });
    },
    tap(S, p, x, y, tt) {
      const k = near(x, y); if (k < 0) return;
      if (p.i === S.m) { if (S.ms <= 0 && S.mt <= 0) { if (k !== S.mh || S.mu < 0.1) { S.go = k; S.mt = 0.3; S.eat = 0; } } return; }
      if (p.ht > 0) return; p.hh = k; p.ht = 0.5; p.lag = tt === undefined ? 0 : clamp(S.t - tt, 0, 0.6); S.ev('whoosh', HX(k), HY(k));
    },
    // もぐらの うごき（子は Q = S、もぐらの ゲストは Q = さきよみ）
    dig(S, Q, dt, ct) {
      if (Q.ms > 0) { Q.ms -= dt; if (Q.ms < 0.9) Q.mu = Math.max(0, Q.mu - dt * 4); }
      else if (Q.mt > 0) { Q.mt -= dt; Q.mu = Math.max(0, Q.mu - dt * 9); if (Q.mt <= 0) { Q.mh = Q.go; Q.mu = 0.01; Q.up = 1; Q.eat = 0; S.ev('pop', HX(Q.mh), HY(Q.mh)); } }
      else if (Q.up) { Q.mu = Math.min(1, Q.mu + dt * 5); const h = S.H[Q.mh]; Q.eat += dt; if (Q.eat > 0.75 && h.ca) { h.ca = 0; h.t = ct; if (S.host) S.P[S.m].score += 1; S.ev('eat', HX(Q.mh), HY(Q.mh) - 30, S.m + 1); Q.eat = -0.35; } if (Q.eat > 0.3 && !h.ca) Q.up = 0; } else Q.mu = Math.max(0, Q.mu - dt * 5);
    },
    // ハンマーが あたった もの。おくれて とどいた ゲストの ぶんは、その ひとに みえて いた ときの あなも みる
    struck(S, p) {
      const k = p.hh, seen = p.lag > 0.04 ? S.hy.filter(h => Math.abs(S.t - p.lag - 0.04 - h.t) < 0.07) : []; let n = S.N.find(q => q.h === k && q.up > 0.3 && q.st <= 0), gone = false, m = S.mh === k && S.mu > 0.3 && S.ms <= 0;
      if (!n) for (const h of seen) { const o = h.N.find(q => q[0] === k && q[1] > 0.3 && q[2] <= 0); if (o && !S.ko.has(o[3])) { n = S.N.find(q => q.id === o[3]); gone = !n; if (gone) S.ko.add(o[3]); if (n && n.st > 0) n = null; break; } }
      if (!m && S.ms <= 0) m = seen.some(h => h.mh === k && h.mu > 0.3 && h.ms <= 0); if (n) S.ko.add(n.id); return { n, hit: !!n || gone, m };
    },
    step(S, dt) {
      this.dig(S, S, dt, 5);
      for (const h of S.H) if (!h.ca) { h.t -= dt; if (h.t <= 0) h.ca = 1; }
      S.nt -= dt; if (S.nt <= 0 && S.N.length < 3) { S.nt = 0.9 + Math.random() * 0.8; const k = Math.floor(Math.random() * 12); if (k !== S.mh && !S.N.some(n => n.h === k)) S.N.push({ id: S.uid(), h: k, up: 0, st: 0, t: 0 }); }
      for (const n of S.N) { n.t += dt; if (n.st > 0) { n.st -= dt; if (n.st <= 0) n.dead = 1; } else { n.up = n.t < 1.4 ? Math.min(1, n.up + dt * 4) : n.up - dt * 4; if (n.up <= 0 && n.t > 1) n.dead = 1; } } S.N = S.N.filter(n => !n.dead);
      S.hy.push({ t: S.t, mh: S.mh, mu: S.mu, ms: S.ms, N: S.N.map(n => [n.h, n.up, n.st, n.id]) }); if (S.hy.length > 60) S.hy.shift();
      for (const p of S.P) if (p.ht > 0) {
        const a = p.ht; p.ht -= dt; if (a > 0.36 && p.ht <= 0.36) { const x = HX(p.hh), y = HY(p.hh) - 30; const { n, hit, m } = this.struck(S, p); if (n) n.st = 0.6; if (hit) { p.score += 1; S.ev('hit', x, y); S.ev('coin', x, y, p.i + 1); } if (m) { S.ms = 1.6; S.up = 0; S.mt = 0; p.score += 2; S.ev('hit', x, y); S.ev('star', x, y); } else if (!hit) S.ev('drum', x, y); }
      }
    },
    own: {
      init(S, M, p) { M.hh = p.hh; M.ht = 0; M.Q = { mh: S._mh, mu: S.mu, mt: 0, ms: 0, up: 0, eat: 0, go: -1 }; M.bad = 0; S.hc = {}; },
      tap(S, M, x, y, p) { const k = near(x, y), Q = M.Q; if (k < 0) return; if (p.i === S.m) { if (Q.ms <= 0 && Q.mt <= 0 && (k !== Q.mh || Q.mu < 0.1)) { Q.go = k; Q.mt = 0.3; Q.eat = 0; return; } return false; } if (M.ht > 0) return false; M.hh = k; M.ht = 0.54; S.ev('whoosh', HX(k), HY(k)); },
      step(S, M, dt, p) {
        const now = performance.now() / 1000, Q = M.Q; for (const k in S.hc) if (S.hc[k] > now) S.H[k].ca = 0;
        if (p.i === S.m) {
          if (S._ms > 0) { Q.ms = S._ms; Q.mh = S._mh; Q.mu = S.mu; Q.mt = 0; Q.up = 0; } else { if (Q.ms > 0) Q.ms = 0; const was = S.H.map(h => h.ca); Party.G.dig(S, Q, dt, 0); S.H.forEach((h, k) => { if (was[k] && !h.ca) S.hc[k] = now + 0.8; }); M.bad = S._mh !== Q.mh && Q.mt <= 0 && S._mt <= 0 ? M.bad + dt : 0; if (M.bad > 0.9) { M.bad = 0; Q.mh = S._mh; Q.mu = S._mu; Q.up = 0; } }
          S.mh = Q.mh; S.mu = Q.mu; S.mt = Q.mt; return;
        }
        if (M.ht > 0) {
          const a = M.ht; M.ht -= dt; if (a > 0.4 && M.ht <= 0.4) { const x = HX(M.hh), y = HY(M.hh) - 30, n = S.N.find(q => q.h === M.hh && q.up > 0.3 && q.st <= 0 && !Party.hid(S, 'n' + q.id)); if (n) { Party.hide(S, 'n' + n.id, 0.6); S.ev('hit', x, y); S.ev('coin', x, y, p.i + 1); } if (S.mh === M.hh && S.mu > 0.3 && S.ms <= 0) { Party.hide(S, 'mole', 0.5); S.ev('hit', x, y); S.ev('star', x, y); } else if (!n) S.ev('drum', x, y); }
        }
      },
    },
    after(S, dt, p, M) { if (p.i !== S.m) { p.hh = M.hh; p.ht = Math.max(0, M.ht - 0.04); if (Party.hid(S, 'mole') && S.ms <= 0) S.ms = 0.5; } for (const n of S.N) if (Party.hid(S, 'n' + n.id)) n.st = Math.max(n.st, 0.3); },
    bot(S, p, dt) {
      p.th = (p.th === undefined ? 0.6 + Math.random() : p.th) - dt; if (p.th > 0) return;
      if (p.i === S.m) { if (S.ms > 0 || S.mt > 0 || (S.up && S.eat > 0 && S.H[S.mh].ca)) { p.th = 0.1; return; } p.th = 0.35 + (1 - S.skill) * 0.9 * Math.random(); const L = S.H.map((h, k) => k).filter(k => S.H[k].ca && !S.N.some(n => n.h === k)); const k = L[Math.floor(Math.random() * L.length)]; if (k !== undefined) this.tap(S, p, HX(k), HY(k) - 30); return; }
      p.th = 0.12; let k = -1; if (S.mu > 0.35 && S.ms <= 0 && S.up) k = S.mh; else { const n = S.N.find(q => q.up > 0.5 && q.st <= 0); if (n) k = n.h; } if (k < 0) { p.se = 0; return; } p.se = (p.se || 0) + 0.12; if (p.se > 0.36 + (1 - S.skill) * 0.7 + Math.random() * 0.4) { p.se = 0; p.th = 0.7 + (1 - S.skill) * 0.7; this.tap(S, p, HX(k), HY(k) - 30); }
    },
    bg(c, S, R) {
      Art.sky(c, ...[['#8fdcff', '#d9f5ff'], ['#ffb37a', '#ffe2b0'], ['#2a2f66', '#6a6bb0']][S.v]); Art.hills(c, 120, ['#8bcf6a', '#e0a457', '#4f7d6a'][S.v], 8, 1); c.fillStyle = ['#b98350', '#a9764a', '#6d5a7a'][S.v]; rr(c, 110, 130, 980, 570, 60); c.fill();
      for (let j = 0; j < 4; j++) { c.fillStyle = 'rgba(0,0,0,.08)'; rr(c, 120, 160 + j * 165 - 10, 960, 26, 13); c.fill(); } for (let i = 0; i < 170; i++) dot(c, Party.V.x0 + R() * 1400, 130 + R() * 570, 2 + R() * 4, R() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.12)'); for (let i = 0; i < 12; i++) Art.bush(c, i * 110 + R() * 30, 128, 0.9, S.v === 2 ? '#3f6b5a' : '#5cae52');
      for (let k = 0; k < 12; k++) { oval(c, HX(k), HY(k) + 6, 76, 33, '#7a4e2b'); oval(c, HX(k), HY(k), 68, 27, '#8f5f37'); oval(c, HX(k), HY(k), 56, 21, '#2b1a0f'); }
    },
    draw(c, S, now, me) {
      const iAm = me && me.i === S.m, mp = S.P[S.m];
      for (let k = 0; k < 12; k++) {
        const x = HX(k), y = HY(k), h = S.H[k]; if (iAm && S.ph === 'play' && h.ca && k !== S.mh) { c.strokeStyle = `rgba(255,240,150,${0.35 + 0.3 * Math.sin(now / 200 + k)})`; c.lineWidth = 5; c.beginPath(); c.ellipse(x, y, 64, 26, 0, 0, TAU); c.stroke(); }
        const body = (up, dz, col, king) => { c.save(); c.beginPath(); c.rect(x - 70, y - 190, 140, 190); c.ellipse(x, y, 56, 21, 0, 0, Math.PI); c.clip(); const Y = y + 92 - up * 92; c.fillStyle = col; rr(c, x - 36, Y - 70, 72, 150, 36); c.fill(); oval(c, x, Y - 18, 23, 32, 'rgba(255,255,255,.25)'); if (king) emo(c, mp.av, x, Y - 46, 62); else { oval(c, x, Y - 36, 17, 12, '#e8c9a8'); dot(c, x, Y - 42, 7, '#ff8f9c'); for (const s of [-1, 1]) { dot(c, x + s * 15, Y - 54, 5, '#1c1210'); dot(c, x + s * 15 + 1.5, Y - 56, 1.8, '#fff'); } } if (king) emo(c, '👑', x, Y - 88, 36); c.restore(); if (dz) for (let q = 0; q < 3; q++) emo(c, '💫', x + Math.cos(now / 160 + q * 2) * 32, y - 84 + Math.sin(now / 160 + q * 2) * 8, 22); };
        for (const n of S.N) if (n.h === k) body(n.up, n.st > 0, '#8a6a52', 0); if (S.mh === k && S.mu > 0.02) body(S.mu, S.ms > 0, mp.c, 1);
        if (iAm && S.mh === k && S.mu < 0.3) { c.globalAlpha = 0.75; emo(c, mp.av, x, y - 2, 40); c.globalAlpha = 1; } if (S.mt > 0 && iAm) { /* もぐって いどうちゅう */ }
        if (h.ca) { emo(c, '🥕', x + 62, y + 4, 46); } else { oval(c, x + 62, y + 18, 13, 5, 'rgba(0,0,0,.25)'); }
      }
      for (const p of S.P) { if (p.i === S.m) continue; kid(c, p, p.x, p.y, { s: 1.15, me: p === me, arms: 'front' }); if (p.ht > 0 && p.hh >= 0) { const u = clamp((0.5 - p.ht) / 0.14, 0, 1), x = HX(p.hh), y = HY(p.hh) - 60, a = -1.3 + u * 1.3; c.save(); c.translate(x + 70, y + 30); c.rotate(a); c.strokeStyle = '#c98d55'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-74, -16); c.stroke(); c.fillStyle = p.c; rr(c, -108, -52, 46, 74, 14); c.fill(); c.fillStyle = p.d; rr(c, -108, 4, 46, 18, 8); c.fill(); rr(c, -108, -52, 46, 16, 8); c.fill(); emo(c, p.av, -85, -16, 28, -a); c.restore(); } }
      if (S.ph === 'intro') { const z = 1 + Math.sin(now / 160) * 0.06; dot(c, 880, 280, 66 * z, mp.c); c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.arc(880, 280, 66 * z, 0, TAU); c.stroke(); emo(c, mp.av, 880, 280, 80 * z); emo(c, '👑', 880, 210, 54); emo(c, '🥕', 944, 330, 60); emo(c, '🔨', 320, 280, 110, Math.sin(now / 120) * 0.4); }
    },
  };
})());
