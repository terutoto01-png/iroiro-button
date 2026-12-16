// 🖌️ ペンキ ぬり: はしった ところが じぶんの いろに なる。いちばん ひろく ぬった ひとの かち
// 0: ひろば / 1: はこが ある / 2: おそうじ ロボが けして まわる。🪣 を とると ふとく ぬれる
Party.add((() => {
  const { TAU, walk, sep, box, kid, emo, dot, oval, rr, Art, aimBot, dist } = Party;
  const C = 30, R0 = 15, Q = 38, X0 = 30, Y0 = 112, N = C * R0;
  let pc = null, px = null;
  const BOX = [[300, 260, 150, 90], [750, 260, 150, 90], [525, 470, 150, 90]];
  return {
    emoji: '🖌️', hint: 'drag', time: 45, goal: 30, pl: 'x~ y~ pw*20', lists: { K: 'v', I: 'id x y' }, net: 'rx~ ry~ ra@100', lead: 2,
    init(S) {
      S.v = S.r % 3; S.c = new Uint8Array(N); S.dr = new Uint8Array(N); S.K = Array.from({ length: Math.ceil(N / 4) }, () => ({ v: 0 })); S.I = []; S.it = 4; S.bx = S.v === 1 ? BOX : [];
      const st = [[130, 200], [1070, 610], [1070, 200], [130, 610], [600, 640], [600, 180]]; S.P.forEach((p, i) => { [p.x, p.y] = st[i]; p.pw = 0; p.vx = p.vy = 0; });
      S.rx = 600; S.ry = 390; S.ra = 0; if (!pc) { pc = document.createElement('canvas'); pc.width = 1200; pc.height = 700; px = pc.getContext('2d'); } px.clearRect(0, 0, 1200, 700); S.pid = Math.random();
    },
    go(S, p, dt) {
      walk(p, dt, 285 * (p.cpu ? 0.78 + S.skill * 0.22 : 1)); box(p, 50, 130, 1150, 665);
        for (const [x, y, w, h] of S.bx) if (p.x > x - 20 && p.x < x + w + 20 && p.y > y - 8 && p.y < y + h + 18) { const a = [p.x - x + 20, x + w + 20 - p.x, p.y - y + 8, y + h + 18 - p.y], m = Math.min(...a), k = a.indexOf(m); if (k === 0) p.x = x - 20; else if (k === 1) p.x = x + w + 20; else if (k === 2) p.y = y - 8; else p.y = y + h + 18; }
    },
    // ゲスト: じぶんの ふでの あとは すぐ ぬって みせる（S.lp = いつまで みせるか）
    own: { fix: { x: 4, y: 4 }, step(S, M, dt, p) { Party.G.go(S, M, dt); if (!S.lp) S.lp = new Float64Array(N); const r = p.pw > 0 ? 92 : 46, t = performance.now() + 900; for (let i = 0; i < N; i++) if (Math.hypot(X0 + (i % C + 0.5) * Q - M.x, Y0 + (Math.floor(i / C) + 0.5) * Q - M.y) < r) S.lp[i] = t; S.lv = p.i + 1; } },
    step(S, dt) {
      const cell = (x, y, r, v) => { for (let j = Math.max(0, Math.floor((y - r - Y0) / Q)); j <= Math.min(R0 - 1, (y + r - Y0) / Q); j++) for (let i = Math.max(0, Math.floor((x - r - X0) / Q)); i <= Math.min(C - 1, (x + r - X0) / Q); i++) if (Math.hypot(X0 + (i + 0.5) * Q - x, Y0 + (j + 0.5) * Q - y) < r) S.c[j * C + i] = v; };
      for (const p of S.P) {
        if (p.pw > 0) p.pw -= dt; this.go(S, p, dt);
        cell(p.x, p.y, p.pw > 0 ? 92 : 46, p.i + 1);
      }
      sep(S.P, 24);
      if (S.v === 2) { S.ra += Math.sin(S.t * 0.7) * dt * 1.4; S.rx += Math.cos(S.ra) * 130 * dt; S.ry += Math.sin(S.ra) * 130 * dt; if (S.rx < 90 || S.rx > 1110 || S.ry < 170 || S.ry > 640) { S.ra = Math.atan2(390 - S.ry, 600 - S.rx) + (Math.random() - 0.5); S.rx += Math.cos(S.ra) * 12; S.ry += Math.sin(S.ra) * 12; } cell(S.rx, S.ry, 56, 0); }
      S.it -= dt; if (S.it <= 0 && S.I.length < 2) { S.it = 6; let x, y; do { x = 120 + Math.random() * 960; y = 180 + Math.random() * 440; } while (S.bx.some(b => x > b[0] - 40 && x < b[0] + b[2] + 40 && y > b[1] - 40 && y < b[1] + b[3] + 40)); S.I.push({ id: S.uid(), x, y }); S.ev('pop', x, y); }
      for (const p of S.P) S.I = S.I.filter(o => { if (dist(p, o) > 48) return true; p.pw = 5; S.ev('star', o.x, o.y); return false; });
      const n = new Array(8).fill(0); for (let i = 0; i < N; i++) n[S.c[i]]++; for (const p of S.P) p.score = Math.round(n[p.i + 1] / N * 100);
      for (let i = 0; i < S.K.length; i++) { let v = 0; for (let k = 3; k >= 0; k--) v = v * 7 + (S.c[i * 4 + k] || 0); S.K[i].v = v; }
    },
    anim(S) { // ぬられた ところに まるい しみを かく
      if (!S.host) for (let i = 0; i < S.K.length; i++) { let v = S.K[i].v; for (let k = 0; k < 4; k++) { if (i * 4 + k < N) S.c[i * 4 + k] = v % 7; v = Math.floor(v / 7); } }
      if (!S.host && S.lp) { const t = performance.now(); for (let i = 0; i < N; i++) if (S.lp[i] > t) S.c[i] = S.lv; }
      for (let i = 0; i < N; i++) if (S.c[i] !== S.dr[i]) { S.dr[i] = S.c[i]; const x = X0 + (i % C + 0.5) * Q, y = Y0 + (Math.floor(i / C) + 0.5) * Q, h = (i * 37) % 11; if (!S.c[i]) { px.globalCompositeOperation = 'destination-out'; dot(px, x, y, 31, '#000'); px.globalCompositeOperation = 'source-over'; } else { const col = Party.COL[S.c[i] - 1]; dot(px, x + h % 5 - 2, y + h % 3 - 1, 28 + h % 4, col); if (h > 8) dot(px, x + 24 - h * 4, y - 22 + h * 2, 7, col); } }
    },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0 && Math.hypot(p.in.x - p.x, p.in.y - p.y) > 30) return; p.th = 0.9; let best = null; const it = S.I[0]; if (it && dist(it, p) < 330) { aimBot(p, it.x, it.y); return; }
      for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, d = 110 + Math.random() * 200, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (x < 60 || x > 1140 || y < 140 || y > 660) continue; let v = Math.random() * 6 * (1 - S.skill); for (let u = 0.2; u <= 1; u += 0.16) { const i = Math.floor((p.x + (x - p.x) * u - X0) / Q), j = Math.floor((p.y + (y - p.y) * u - Y0) / Q), q = S.c[j * C + i]; v += q === p.i + 1 ? 0 : q ? 1.4 : 1; } if (!best || v > best.v) best = { v, x, y }; }
      if (best) aimBot(p, best.x, best.y);
    },
    bg(c, S, R) {
      Art.sky(c, '#7a86b8', '#5d6a9c'); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(255,255,255,${0.03 + R() * 0.05})`; c.fillRect(Party.V.x0 + i * 60, Party.V.y0, 30, 900); }
      rr(c, 18, 98, 1164, 596, 26); c.fillStyle = '#3f4a78'; c.fill(); rr(c, 28, 104, 1144, 580, 20); c.fillStyle = '#fbf8f1'; c.fill(); c.strokeStyle = '#e7e1d3'; c.lineWidth = 2; for (let i = 1; i < 15; i++) { c.beginPath(); c.moveTo(28 + i * 76, 106); c.lineTo(28 + i * 76, 682); c.stroke(); } for (let j = 1; j < 8; j++) { c.beginPath(); c.moveTo(30, 104 + j * 76); c.lineTo(1170, 104 + j * 76); c.stroke(); }
    },
    draw(c, S, now, me) {
      c.save(); rr(c, 28, 104, 1144, 580, 20); c.clip(); c.drawImage(pc, 0, 0); c.restore();
      for (const [x, y, w, h] of S.bx) { c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, x + 8, y + 14, w, h, 10); c.fill(); c.fillStyle = '#b98046'; rr(c, x, y, w, h, 10); c.fill(); c.fillStyle = '#dca765'; rr(c, x, y - 22, w, h - 10, 10); c.fill(); c.strokeStyle = '#a06a35'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 10, y - 12); c.lineTo(x + w - 10, y + h - 42); c.moveTo(x + w - 10, y - 12); c.lineTo(x + 10, y + h - 42); c.stroke(); }
      for (const o of S.I) { oval(c, o.x, o.y + 24, 26, 8, 'rgba(0,0,0,.2)'); dot(c, o.x, o.y, 36 + Math.sin(now / 150) * 4, 'rgba(255,255,255,.6)'); emo(c, '🪣', o.x, o.y - 4 + Math.sin(now / 250) * 4, 52); }
      const L = S.P.map(p => ({ y: p.y, f: () => { const big = p.pw > 0, s = big ? 1.25 : 1; oval(c, p.x - (p.face || 1) * -30 * s, p.y + 2, 26 * s, 12 * s, p.d); c.strokeStyle = '#8a5a34'; c.lineWidth = 6; c.beginPath(); c.moveTo(p.x + (p.face || 1) * 16, p.y - 34); c.lineTo(p.x + (p.face || 1) * 30 * s, p.y - 4); c.stroke(); oval(c, p.x + (p.face || 1) * 30 * s, p.y, 24 * s, 11 * s, p.c); kid(c, p, p.x, p.y, { me: p === me, arms: 'front', s: big ? 1.2 : 1 }); } }));
      if (S.v === 2) L.push({ y: S.ry, f: () => { oval(c, S.rx, S.ry + 26, 52, 18, 'rgba(0,0,0,.2)'); for (let i = 0; i < 8; i++) { const a = now / 70 + i * TAU / 8; dot(c, S.rx + Math.cos(a) * 44, S.ry + 14 + Math.sin(a) * 16, 8, '#bfe9ff'); } c.fillStyle = '#e9eef4'; rr(c, S.rx - 38, S.ry - 34, 76, 54, 24); c.fill(); c.fillStyle = '#39424e'; rr(c, S.rx - 26, S.ry - 22, 52, 22, 11); c.fill(); for (const k of [-11, 11]) dot(c, S.rx + k, S.ry - 11, 6, '#6ff2ff'); emo(c, '🧽', S.rx + 34, S.ry + 12, 30); } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f());
    },
  };
})());
