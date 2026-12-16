// 🧊 ゆかが われる: のった ゆかは すぐ われて おちる。さいごまで のこった ひとの かち
// 0: こおり / 1: クッキー（さいしょから あなが ある）/ 2: よるの こおり（おおきな ゆきだまが ころがる）
Party.add((() => {
  const { clamp, walk, sep, box, kid, emo, dot, oval, rr, Art, aimBot } = Party;
  const C = 10, RW = 5, TW = 104, TH = 100, X0 = 80, Y0 = 130;
  const at = (S, x, y) => { const i = Math.floor((x - X0) / TW), j = Math.floor((y - Y0) / TH); return i < 0 || j < 0 || i >= C || j >= RW ? -1 : j * C + i; };
  const mid = (k) => [X0 + (k % C + 0.5) * TW, Y0 + (Math.floor(k / C) + 0.5) * TH];
  return {
    emoji: '🧊', hint: 'drag', time: 55, hearts: 3, pl: 'x~ y~ dn+50 iv-50', lists: { T: 'k' }, net: 'bx~ by~ bv', lead: 2,
    init(S) {
      S.v = S.r % 3; S.T = []; for (let i = 0; i < C * RW; i++) S.T.push({ k: 0, t: 0 });
      if (S.v === 1) for (const k of [12, 17, 22, 27, 32, 37, 4, 45]) S.T[k] = { k: 3, t: -1e9 };
      S.P.forEach((p, i) => { const [x, y] = mid([11, 18, 31, 38, 14, 35][i]); p.x = x; p.y = y; p.dn = 0; p.iv = 1; p.vx = p.vy = 0; });
      S.bx = -200; S.by = 0; S.bv = 0; S.bt = 5;
    },
    go(p, dt) { walk(p, dt, 245); box(p, X0 + 12, Y0 + 12, X0 + C * TW - 12, Y0 + RW * TH - 8); },
    fast: (S) => (1 - Math.min(0.45, S.t / 90)) * (0.4 + S.n * 0.15),
    step(S, dt) {
      const fast = this.fast(S);
      for (const t of S.T) {
        if (t.k === 1 || t.k === 2) { t.t += dt; if (t.k === 1 && t.t > 0.8 * fast) t.k = 2; if (t.t > 1.8 * fast) { t.k = 3; t.t = 0; } }
        else if (t.k === 3) { t.t += dt; if (t.t > 4.5) { t.k = 0; t.t = 0; } }
      }
      for (const p of S.P) {
        if (p.out) continue;
        if (p.dn > 0) {
          p.dn += dt;
          if (p.dn > 1.5) {
            if (p.hp <= 0) { p.out = 1; p.ot = S.t; continue; }
            const ok = S.T.map((t, k) => k).filter(k => S.T[k].k === 0); const k = ok.length ? ok[Math.floor(Math.random() * ok.length)] : 24; if (!ok.length) S.T[k] = { k: 0, t: 0 };
            [p.x, p.y] = mid(k); p.dn = 0; p.iv = 1.6; p.vx = p.vy = 0; p.go = 0; p.in.x = p.x; p.in.y = p.y; S.ev('poof', p.x, p.y - 20);
          }
          continue;
        }
        if (p.iv > 0) p.iv -= dt;
        this.go(p, dt);
        const k = at(S, p.x, p.y), t = S.T[k]; if (!t) continue;
        if (t.k === 0 && p.iv <= 0) { t.k = 1; t.t = 0; S.ev('crack', p.x, p.y); }
        if (t.k === 3 && p.iv <= 0) { p.dn = 0.01; p.hp--; S.ev(S.v === 1 ? 'bad' : 'splash', p.x, p.y); }
      }
      sep(S.P, 25);
      if (S.v === 2) { // ゆきだま
        if (!S.bv) { S.bt -= dt; if (S.bt <= 0) { const j = Math.floor(Math.random() * RW), d = Math.random() < 0.5 ? 1 : -1; S.by = Y0 + (j + 0.5) * TH; S.bx = d > 0 ? -90 : 1290; S.bv = d * 330; S.ev('whoosh', 600, S.by); } }
        else {
          S.bx += S.bv * dt; if (S.bx < -160 || S.bx > 1360) { S.bv = 0; S.bt = 2.5 + Math.random() * 2; }
          for (const p of S.P) if (!p.out && !p.dn && Math.hypot(p.x - S.bx, p.y - S.by) < 74) { if (!p.ht || S.t - p.ht > 0.8) { p.ht = S.t; S.ev('hit', p.x, p.y - 30); } p.x += S.bv * dt * 1.4; p.y += (p.y > S.by ? 1 : -1) * 260 * dt; p.vx = S.bv; }
        }
      }
      if (S.P.filter(p => !p.out).length <= 1) S.done = true;
    },
    // ゲストの さきよみ: ゆかの われる じかんも じぶんで すすめる。あなに のったら すぐ おちて みせる（子が ちがうと いえば もどる）
    before(S, dt) {
      const fast = this.fast(S); if (!S.tk) S.tk = S.T.map(t => ({ k: t._k, t: 0, o: 0 })); const L = performance.now() / 1000 - S.snA + Math.min(0.6, Party.rtt + 0.03), nw = S.tsn !== S.sn; S.tsn = S.sn;
      S.T.forEach((t, i) => { const a = S.tk[i]; if (!a) return; if (nw && t._k !== a.k) { a.t = (t._k === 2 ? 0.8 * fast : 0) + L; a.k = t._k; a.o = 0; } else { a.t += dt; if (a.o > 0) a.o = a.o > 1 ? 0 : a.o + dt; } let k = a.k, u = a.t; if (!k && a.o > 0) { k = 1; u = a.o; } if (k === 1 && u > 0.8 * fast) k = 2; if (k === 2 && u > 1.8 * fast) k = 3; t.k = k; });
    },
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => !p.out && !(p._dn > 0), init(S, M, p) { M.x = p._x; M.y = p._y; M.off.x = Math.abs(p.x - M.x) < 90 ? p.x - M.x : 0; M.off.y = Math.abs(p.y - M.y) < 90 ? p.y - M.y : 0; M.vx = M.vy = 0; M.fall = 0; },
      step(S, M, dt, p) {
        if (M.fall > 0) { M.fall += dt; if (M.fall > 0.8) M.fall = 0; else return; } Party.G.go(M, dt); const k = at(S, M.x, M.y), t = S.T[k], a = S.tk && S.tk[k]; if (!t || !a || p.iv > 0) return;
        if (t.k === 0 && !a.o) { a.o = 0.001; S.ev('crack', M.x, M.y); } else if (t.k === 3 && M.fall === 0) { M.fall = 0.01; S.ev(S.v === 1 ? 'bad' : 'splash', M.x, M.y); }
      },
    },
    after(S, dt, p, M) { if (M && M.fall > 0) p.dn = M.fall; },
    value: (S, p) => p.out ? p.ot : 1000 + p.hp,
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; const k = at(S, p.x, p.y), cur = S.T[k]; if (p.th > 0 && !(cur && cur.k === 2 && p.th < 0.25)) return;
      p.th = 0.28 + (1 - S.skill) * 0.45 * Math.random(); let best = null;
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
        const i = k % C + dx, j = Math.floor(k / C) + dy; if (i < 0 || j < 0 || i >= C || j >= RW || (!dx && !dy)) continue;
        const q = j * C + i; if (S.T[q].k) continue; let free = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(S, mid(q)[0] + a * TW, mid(q)[1] + b * TH); if (n >= 0 && !S.T[n].k) free++; }
        let path = 0; const s = Math.max(Math.abs(dx), Math.abs(dy)); if (s === 2 && S.T[at(S, (p.x + mid(q)[0]) / 2, (p.y + mid(q)[1]) / 2)]?.k === 3) path = 5;
        const ball = S.bv && Math.abs(mid(q)[1] - S.by) < 60 ? 3 : 0; const v = free * 0.8 - s * 0.7 - path - ball + Math.random() * (2.6 - S.skill * 1.8); if (!best || v > best.v) best = { v, q };
      }
      if (best) aimBot(p, ...mid(best.q));
    },
    bg(c, S, R) {
      if (S.v === 1) { Art.sky(c, '#7a4a2b', '#b5713d', '#8a5530'); for (let i = 0; i < 60; i++) oval(c, R() * 1400 - 100, R() * 700, 30 + R() * 70, 8 + R() * 12, 'rgba(255,220,170,.10)'); for (let i = 0; i < 26; i++) emo(c, ['🍓', '🍒', '🍬', '🍫'][i % 4], R() < 0.5 ? R() * 60 - 40 : 1150 + R() * 80, 90 + R() * 600, 34, R() * 2 - 1); }
      else {
        Art.sky(c, ...(S.v ? ['#0f2350', '#1d4b82', '#2d7aa8'] : ['#57c4ee', '#2b9bd8', '#1f7cc0']));
        for (let i = 0; i < 70; i++) { c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 3; const x = R() * 1500 - 150, y = R() * 720; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20, y - 9, x + 40, y); c.stroke(); }
        for (let i = 0; i < 9; i++) { const x = i * 160 - 40 + R() * 60, y = 78 + R() * 26; c.fillStyle = '#e9f8ff'; c.beginPath(); c.moveTo(x - 60, y + 24); c.lineTo(x - 16, y - 34 - R() * 22); c.lineTo(x + 18, y - 8); c.lineTo(x + 58, y + 24); c.fill(); c.fillStyle = '#b8e2f5'; c.beginPath(); c.moveTo(x - 16, y - 34); c.lineTo(x + 18, y - 8); c.lineTo(x + 58, y + 24); c.lineTo(x, y + 24); c.fill(); }
        for (const [x, y, e] of [[30, 420, '🐧'], [1170, 300, '🐧'], [1168, 560, '🦭'], [34, 620, '🦭']]) { oval(c, x, y + 22, 46, 14, '#f2fbff'); emo(c, e, x, y, 44); }
      }
    },
    draw(c, S, now, me) {
      const t = now / 1000, cookie = S.v === 1, top = cookie ? '#f0bd77' : S.v ? '#cfeaff' : '#e8faff', side = cookie ? '#b97a3c' : '#86c8e6', under = (k) => S.T[k] && S.T[k].k !== 3;
      for (const p of S.P) if (p.dn > 0) { const k = Math.min(1, p.dn / 0.6); if (k < 1) { c.globalAlpha = 1 - k; kid(c, p, p.x, p.y + k * 30, { s: 1 - k * 0.6, rot: k * 6, arms: 'up', noShadow: 1 }); c.globalAlpha = 1; } }
      S.T.forEach((q, k) => {
        if (q.k === 3) return; const [x, y] = mid(k), sh = q.k === 2 ? Math.sin(now / 22 + k) * 3 : 0, l = x - TW / 2 + 3 + sh, u = y - TH / 2 + 3;
        c.fillStyle = side; rr(c, l, u + 12, TW - 6, TH - 6, 16); c.fill(); c.fillStyle = q.k === 2 ? (cookie ? '#d69a55' : '#b9dff2') : top; rr(c, l, u, TW - 6, TH - 6, 16); c.fill();
        c.fillStyle = 'rgba(255,255,255,.65)'; rr(c, l + 9, u + 8, cookie ? 0 : 36, 8, 4); c.fill();
        if (cookie) for (const [a, b] of [[24, 28], [64, 22], [44, 56], [76, 66], [20, 72]]) dot(c, l + a, u + b, 6, '#6b3f1f');
        if (q.k) { c.strokeStyle = cookie ? '#7a4a22' : '#4d9cc4'; c.lineWidth = q.k === 2 ? 4 : 2.5; c.beginPath(); c.moveTo(x + sh, y); for (const a of q.k === 2 ? [0.3, 1.6, 2.7, 3.9, 5.2] : [0.6, 2.8, 4.6]) { c.moveTo(x + sh, y); c.lineTo(x + sh + Math.cos(a) * 22, y + Math.sin(a) * 20); c.lineTo(x + sh + Math.cos(a + 0.3) * 42, y + Math.sin(a + 0.3) * 38); } c.stroke(); }
      });
      const L = S.P.filter(p => !p.out && !(p.dn > 0)).map(p => ({ y: p.y, f: () => { if (p.iv > 0 && S.ph === 'play' && Math.sin(now / 50) > 0.3) c.globalAlpha = 0.5; kid(c, p, p.x, p.y, { me: p === me }); c.globalAlpha = 1; } }));
      if (S.bv) L.push({ y: S.by + 30, f: () => { oval(c, S.bx, S.by + 46, 56, 16, 'rgba(0,0,0,.2)'); dot(c, S.bx, S.by, 58, '#fff'); dot(c, S.bx - 10, S.by - 12, 40, '#f3fbff'); c.strokeStyle = '#cfe6f2'; c.lineWidth = 4; for (let i = 0; i < 3; i++) { const a = S.bx / 58 + i * 2.1; c.beginPath(); c.arc(S.bx + Math.cos(a) * 26, S.by + Math.sin(a) * 26, 14, a, a + 2); c.stroke(); } } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f());
    },
  };
})());
