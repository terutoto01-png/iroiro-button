// 🍰 みんなで ケーキはこび（きょうりょく）: おおきな おぼんを みんなで もって、おとさない ように ごちそうの テーブルへ
// 0: まがりみち / 1: かぜが ふく / 2: ほそい はし と ねこ。3だん のせたら せいこう
Party.add((() => {
  const { TAU, clamp, kid, emo, dot, oval, rr, Art, aimBot } = Party;
  const ROAD = [[[130, 585], [420, 585], [520, 420], [760, 420], [860, 240], [1040, 240]], [[130, 250], [400, 250], [480, 560], [740, 560], [820, 300], [1050, 300]], [[130, 590], [330, 590], [330, 270], [640, 270], [640, 560], [960, 560], [1040, 330]]];
  const WID = [92, 92, 80], NEED = 3;
  const seg = (P, x, y) => { let b = null; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1), X = ax + dx * t, Y = ay + dy * t, d = Math.hypot(x - X, y - Y); if (!b || d < b.d - 0.01) b = { d, X, Y, i, t }; } return b; };
  return {
    emoji: '🍰', hint: 'drag', time: 80, coop: true, pl: 'x~ y~ hx*100 hy*100 hw*10', net: 'bx~ by~ cx~ cy~ ok nd dr-50 wx*100 kx~ ky~', lead: 2,
    init(S) { S.v = S.r % 3; S.R = ROAD[S.v]; S.ok = 0; S.nd = Math.max(1, NEED - Party.ease); [S.bx, S.by] = S.R[0]; S.vx = S.vy = 0; S.cx = S.cy = 0; S.cu = S.cw = 0; S.dr = 0; S.ck = 0; S.wx = 0; S.kx = 485; S.ky = 270; S.lv = [0, 0]; this.hold(S); },
    hold(S) { S.P.forEach((p, i) => { const a = i / S.n * TAU + Math.PI / 4; p.x = S.bx + Math.cos(a) * 96; p.y = S.by + Math.sin(a) * 46 + 12; }); },
    // ひとりの おす ちから（hw = おもみ）
    push(S, p, B) { const dx = p.in.x - B.bx, dy = p.in.y - B.by, d = Math.hypot(dx, dy), on = p.in.d || p.go; p.hx = p.hy = p.hw = 0; if (!p.in.d && d < 30) p.go = 0; if (on && d > 14) { const w = p.cpu ? 0.5 : 1.6, k = Math.min(1, d / 120); p.hx = dx / d * k * w; p.hy = dy / d * k * w; p.hw = w; } else if (!p.cpu) p.hw = 0.8; },
    // おぼんと ケーキの うごき。かえりち: みちの どこか
    tray(S, B, dt) {
      let sx = 0, sy = 0, n = 0; for (const p of S.P) { sx += p.hx || 0; sy += p.hy || 0; n += p.hw || 0; }
      const tx = n ? sx / n * 175 : 0, ty = n ? sy / n * 175 : 0, ox = B.vx, oy = B.vy, k = Math.min(1, dt * 4); B.vx += (tx - B.vx) * k; B.vy += (ty - B.vy) * k; S.wx = S.v === 1 ? Math.max(0, Math.sin(S.t * 0.8)) * Math.sin(S.t * 0.31 + 1) * 1.6 : 0;
      B.bx += B.vx * dt; B.by += B.vy * dt; const q = seg(S.R, B.bx, B.by), lim = WID[S.v] - 46; if (q.d > lim) { const nx = (B.bx - q.X) / q.d, ny = (B.by - q.Y) / q.d; B.bx = q.X + nx * lim; B.by = q.Y + ny * lim; const vn = B.vx * nx + B.vy * ny; if (vn > 40 && !(S.dr > 0)) { B.cu += nx * vn * 0.35; B.cw += ny * vn * 0.35; } if (vn > 0) { B.vx -= nx * vn; B.vy -= ny * vn; } }
      if (S.v === 2) { S.kx = 485; S.ky = 270 + Math.sin(S.t * 0.8) * 165; if (!(S.dr > 0) && Math.hypot(S.kx - B.bx, S.ky - B.by) < 66 && !(B.hit > 0)) { B.hit = 1.2; B.cu += (B.bx > S.kx ? 1 : -1) * 78; B.cw += 40; S.ev('hit', S.kx, S.ky); } } if (B.hit > 0) B.hit -= dt;
      if (S.dr > 0) return q; const ax = (B.vx - ox) / dt, ay = (B.vy - oy) / dt; B.cu += (-ax * 0.5 - B.cx * 3.6 + S.wx * 150 + Math.sin(S.t * 2.3) * 10) * dt; B.cw += (-ay * 0.5 - B.cy * 3.6) * dt; B.cu *= 1 - dt * 1.3; B.cw *= 1 - dt * 1.3; B.cx += B.cu * dt; B.cy += B.cw * dt; return q;
    },
    step(S, dt) {
      for (const p of S.P) this.push(S, p, S); const q = this.tray(S, S, dt), lim = WID[S.v] - 46; this.hold(S);
      if (S.dr > 0) { S.dr -= dt; if (S.dr <= 0) { S.cx = S.cy = S.cu = S.cw = 0; const i = S.ck; [S.bx, S.by] = S.R[i]; S.vx = S.vy = 0; S.ev('pop', S.bx, S.by); for (const p of S.P) p.go = 0; } return; }
      const cd = Math.hypot(S.cx, S.cy * 1.35); if (cd > 56 + Party.ease * 10) { S.dr = 1.5; S.ev('splash', S.bx + S.cx, S.by + S.cy); S.ev('aww', S.bx, S.by); return; }
      if (q.i > S.ck && q.d < lim + 2) S.ck = q.i; const e = S.R[S.R.length - 1]; if (Math.hypot(S.bx - e[0], S.by - e[1]) < 60) { S.ok++; for (const p of S.P) { p.score = S.ok; p.go = 0; } S.ev('star', e[0], e[1] - 60); S.ck = 0; if (S.ok >= S.nd) { S.win = 1; S.done = true; } else { [S.bx, S.by] = S.R[0]; S.vx = S.vy = S.cx = S.cy = S.cu = S.cw = 0; this.hold(S); } }
    },
    own: {
      team: 1, far: 260, fix: { bx: 4, by: 4, cx: 3, cy: 3 }, on: (S) => !(S._dr > 0), init(S, M) { M.vx = M.vy = M.cu = M.cw = M.hit = 0; for (const f of ['bx', 'by', 'cx', 'cy']) M[f] = S['_' + f]; },
      step(S, M, dt, p) { p.go = M.go; Party.G.push(S, p, M); M.go = p.go; Party.G.tray(S, M, dt); },
    },
    after(S) { this.hold(S); },
    bot(S, p) { // ひとが うごいて いる ほうへ ついて いく（ひとが いない ときは じぶんで はこぶ）
      const H = S.P.filter(q => !q.cpu && q !== p && (q.in.d || q.go)); if (p.cpu && S.P.some(q => !q.cpu) && !(window.__pt && __pt.autoOn)) { if (!H.length) { p.in.d = 0; p.go = 0; return; } const h = H[0]; aimBot(p, h.in.x, h.in.y); return; }
      const q = seg(S.R, S.bx, S.by); let i = q.i + 1; const [x, y] = S.R[i]; const d = Math.hypot(x - S.bx, y - S.by); if (d < 34 && i < S.R.length - 1) i++; const [X, Y] = S.R[i], D = Math.hypot(X - S.bx, Y - S.by) || 1, f = 62 + S.skill * 50; const slow = S.v === 2 && Math.hypot(S.kx - S.bx - (X - S.bx) / D * 70, S.ky - S.by - (Y - S.by) / D * 70) < 95; aimBot(p, S.bx + (X - S.bx) / D * (slow ? -20 : f), S.by + (Y - S.by) / D * (slow ? -20 : f));
    },
    bg(c, S, R) {
      const g = S.v; Art.sky(c, ...[['#a9e07f', '#84cc62'], ['#f3dc9e', '#e7c77d'], ['#68c6ec', '#3fa6da']][g]); if (g < 2) { Art.tufts(c, R, 260, g ? 'rgba(170,130,60,.4)' : 'rgba(50,125,45,.45)'); Art.flowers(c, R, 40); } else for (let i = 0; i < 80; i++) { c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; const x = R() * 1300 - 50, y = R() * 700; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 18, y - 8, x + 36, y); c.stroke(); }
      if (g === 2) { c.fillStyle = 'rgba(0,50,90,.2)'; c.fillRect(449, 92, 80, 366); Art.plank(c, 445, 84, 80, 366, '#c99a63'); c.strokeStyle = 'rgba(120,70,30,.3)'; c.lineWidth = 3; for (let y = 104; y < 440; y += 26) { c.beginPath(); c.moveTo(448, y); c.lineTo(522, y); c.stroke(); } }
      const W = WID[g] * 2, path = () => { c.beginPath(); S.R.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); }; c.lineCap = c.lineJoin = 'round'; c.save(); c.translate(0, 12); path(); c.strokeStyle = g === 2 ? '#8a5a34' : 'rgba(0,0,0,.14)'; c.lineWidth = W + 12; c.stroke(); c.restore(); path(); c.strokeStyle = ['#fff6da', '#fff3d6', '#b98046'][g]; c.lineWidth = W + 12; c.stroke(); path(); c.strokeStyle = ['#eed6a2', '#e0a868', '#d9a565'][g]; c.lineWidth = W; c.stroke(); path(); c.strokeStyle = g === 2 ? 'rgba(120,70,30,.28)' : 'rgba(255,255,255,.5)'; c.lineWidth = g === 2 ? W : 7; c.setLineDash(g === 2 ? [3, 34] : [20, 26]); c.lineCap = 'butt'; c.stroke(); c.setLineDash([]);
      const cl = (x, y) => seg(S.R, x, y).d > WID[g] + 55; for (let i = 0, n = 0; i < 160 && n < 24; i++) { const x = 20 + R() * 1160, y = 120 + R() * 570; if (!cl(x, y) || !cl(x, y - 60)) continue; n++; if (g === 2) emo(c, ['🪷', '🐟', '🦆'][n % 3], x, y, 38); else if (n % 3) Art.tree(c, x, y, 0.8 + R() * 0.3, n % 2); else Art.bush(c, x, y, 1); }
      const [sx, sy] = S.R[0]; emo(c, '🍳', sx - 70, sy - 70, 60);
    },
    draw(c, S, now, me) {
      const e = S.R[S.R.length - 1]; oval(c, e[0], e[1] + 30, 96, 34, 'rgba(0,0,0,.2)'); oval(c, e[0], e[1] + 14, 92, 34, '#e9eef6'); oval(c, e[0], e[1] + 4, 92, 34, '#fff'); for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#ff8fb8' : '#fff'; c.beginPath(); c.moveTo(e[0] - 92 + i * 18.4, e[1] + 8); c.lineTo(e[0] - 73.6 + i * 18.4, e[1] + 8); c.lineTo(e[0] - 83 + i * 18.4, e[1] + 40); c.fill(); }
      const cake = (x, y, k, s, a) => { c.save(); c.translate(x, y); c.rotate(a || 0); const w = 60 * s, h = 32 * s; c.fillStyle = ['#f7d794', '#8a5a34', '#ffd0e0'][k % 3]; rr(c, -w / 2, -h, w, h, 8 * s); c.fill(); c.fillStyle = ['#fff', '#ffe9c9', '#ff8fb8'][k % 3]; rr(c, -w / 2 - 2 * s, -h - 6 * s, w + 4 * s, 15 * s, 8 * s); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-w / 2 + (i + 0.5) * w / 4, -h + 9 * s, 7 * s, 0, Math.PI); c.fill(); } for (let i = 0; i < 3; i++) emo(c, '🍓', (i - 1) * 18 * s, -h - 12 * s, 19 * s); c.restore(); };
      for (let i = 0; i < S.nd; i++) { c.globalAlpha = i < S.ok ? 1 : 0.2; cake(e[0], e[1] + 8 - i * 40, i, 1.5 - i * 0.28, 0); c.globalAlpha = 1; } if (S.ok < S.nd) emo(c, '👇', e[0], e[1] - 60 - S.nd * 34 + Math.sin(now / 170) * 8, 52);
      if (S.v === 1 && Math.abs(S.wx) > 0.1) for (let i = 0; i < 12; i++) { const u = ((now / 900 * Math.sign(S.wx) + i / 12) % 1 + 1) % 1; c.globalAlpha = Math.min(1, Math.abs(S.wx)) * 0.7; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(u * 1300 - 50, 130 + i * 47); c.lineTo(u * 1300 + 20, 130 + i * 47); c.stroke(); c.globalAlpha = 1; }
      const L = []; S.P.forEach(p => L.push({ y: p.y, f: () => kid(c, p, p.x, p.y, { me: p === me, arms: 'up', s: 0.95, noArrow: p !== me }) })); const back = L.filter(o => o.y < S.by + 14), fr = L.filter(o => o.y >= S.by + 14); back.forEach(o => o.f());
      const ty = S.by - 46; oval(c, S.bx, ty + 5, 74, 34, '#b9c3d2'); oval(c, S.bx, ty, 74, 34, '#eef3fa'); oval(c, S.bx, ty, 60, 26, '#fff'); if (S.dr > 0) emo(c, '💦', S.bx + S.cx, S.by + 20, 50); else { const d = Math.hypot(S.cx, S.cy); cake(S.bx + S.cx, ty + S.cy * 0.6 + 8, S.ok, 1.15, S.cx * 0.008 + (d > 36 ? Math.sin(now / 40) * 0.08 : 0)); if (d > 34) emo(c, '❗', S.bx + S.cx, ty - 76, 36); } fr.forEach(o => o.f());
      if (S.v === 2) { oval(c, S.kx, S.ky + 26, 32, 11, 'rgba(0,0,0,.2)'); emo(c, '🐈', S.kx, S.ky - Math.abs(Math.sin(now / 110)) * 7, 68); }
    },
  };
})());
