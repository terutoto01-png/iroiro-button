// 🐷 どろんこ シャワー: ゆびの ところへ みずが とぶ。どろんこの どうぶつを ぴかぴかに あらおう。🐱 は みずが きらい！
// どうぶつは はしから はしまで あるくので、どの せきの まえも おなじだけ とおる
// きれいに なった どうぶつは よろこんで はしって かえる（🐱 も ぬれると にげる）。かわりに つぎの どろんこが くる
// さいごに 🦄（はやい・8てん）が はしる
// 0 ぼくじょう / 1 じぐざぐ / 2 あめ: ほうって おくと また どろんこ
// 3 しげみ: しげみの うしろに いる あいだは みずが とどかない。でて くる ところを ねらう
// 4 おおきな 🦛: みんなで あらう。ときどき ぶるぶる して どろを とばす。その ときだけ みずを とめる
Party.add((() => {
  const { clamp, kid, emo, dot, oval, rr, Art, TAU } = Party;
  const KD = [{ e: '🐷', hp: 1.5, r: 66 }, { e: '🐘', hp: 3.2, r: 92 }, { e: '🐱', hp: 0, r: 58 }, { e: '🐶', hp: 1, r: 58 }, { e: '🦄', hp: 0.9, r: 62 }, { e: '🦛', hp: 1, r: 150 }];
  const BU = [[350, 225], [850, 225], [600, 345], [190, 345], [1010, 345], [420, 465], [780, 465]], bush = (S, q, o) => S.v === 3 && BU.some(b => Math.abs(b[0] - q.x) < 88 && Math.abs(b[1] - o.y) < 50);
  // 🦛: 5.6びょうごとに ぶるぶる（まえぶれ 1.1びょう → どろ 0.5びょう）
  const HT = 15, shake = (t) => { const u = (t - HT - 1) % 5.6; return t < HT + 3 ? 0 : u > 4 && u < 5.1 ? 1 : u >= 5.1 ? 2 : 0; };
  const sx = (S, i) => 600 + (i - (S.n - 1) / 2) * Math.min(230, 1000 / S.n), GY = 596;
  const path = (S, o, t) => { const u = t - o.t; if (o.k === 5) return { x: 600 + Math.sin(u * 0.32) * 400 * Math.min(1, u / 4), y: Math.min(345, -120 + u * 170) }; return { x: o.d > 0 ? -90 + o.v * u : 1290 - o.v * u, y: o.y + (S.v === 1 ? Math.sin(u * 2.1 + o.ph) * 58 : 0) }; };
  // D.w = くばる かず: どろの のこり×100。きれいに なったら -(だれが×800 + じかん×16)。うえの 3つに もどして つかう（m どろ / c だれが / q いつ）
  const enc = (D) => { D.w = D.q ? -((D.c - 1) * 800 + Math.round(D.q * 16)) : Math.ceil(D.m * 100); }, dec = (D) => { if (D.w < 0) { D.m = 0; D.c = 1 + Math.floor(-D.w / 800); D.q = (-D.w % 800) / 16; } else { D.m = D.w / 100; D.c = D.q = 0; } };
  const pos = (S, o, t) => { const D = S.D && S.D[o.i], e = D && D.q ? t - D.q : 0; if (!(e > 0)) return path(S, o, t); const a = path(S, o, D.q), g = o.k === 5 ? (a.x < 600 ? -1 : 1) : o.d; return { x: a.x + g * (90 * e + 620 * e * e), y: a.y }; };
  const hpo = (o) => o.hp || KD[o.k].hp;
  const live = (o, t) => t > o.t && (o.k === 5 || o.v * (t - o.t) < 1380);
  return {
    pos, live, shake, bush, emoji: '🐷', hint: 'drag', time: 48, lv: 5, goal: 110, pl: 'ax~ ay~ on st-50', lists: { D: 'w' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.A = []; let k = 0; const rows = [215, 335, 455]; for (let t = -8; t < 46; t += (S.v === 4 && t > HT - 2 ? 4 : 1.9) / S.n) { const q = S.rng(); S.A.push({ t: t + S.rng() * 0.4, y: rows[k % 3] - 8 + S.rng() * 40, d: (k % 3) % 2 ? -1 : 1, v: 105 + S.rng() * 40 + Math.max(0, t) * 0.8, k: t < 3 ? (q < 0.3 ? 3 : 0) : q < 0.12 ? 2 : q < 0.28 ? 1 : q < 0.58 ? 3 : 0, ph: S.rng() * 6 }); k++; }
      if (S.v === 4) S.A.push({ t: HT, y: 345, d: 1, v: 0, k: 5, ph: 0, hp: 7 * S.n }); else for (let i = 0; i < 4; i++) S.A.push({ t: 36 + i * 2.2, y: rows[(i + 1) % 3] + 10, d: i % 2 ? -1 : 1, v: 265, k: 4, ph: i });
      S.A.forEach((o, i) => { o.i = i; }); S.D = S.A.map(o => { const D = { m: hpo(o), c: 0, q: 0 }; enc(D); return D; }); S.P.forEach((p, i) => { p.x = sx(S, i); p.y = 668; p.ax = p.x; p.ay = 380; p.on = 0; p.st = 0; p.hs = 0; p.ct = 0; });
    },
    aim(S, p, dt) { p.on = p.in.d && !(p.st > 0) ? 1 : 0; if (!p.in.d) return; const tx = clamp(p.in.x, 20, 1180), ty = clamp(p.in.y, 130, 560), dx = tx - p.ax, dy = ty - p.ay, d = Math.hypot(dx, dy), m = 1500 * (p.cpu ? 0.3 + S.skill * 0.3 + p.i * 0.05 : 1) * dt; if (d <= m) { p.ax = tx; p.ay = ty; } else { p.ax += dx / d * m; p.ay += dy / d * m; } },
    hit(S, p) { let b = -1, bd = 999; S.A.forEach((o, i) => { if (!live(o, S.t)) return; const q = pos(S, o, S.t), d = Math.hypot(q.x - p.ax, (q.y - 20) - p.ay); if (d < KD[o.k].r && d < bd && (o.k === 2 ? !S.D[i].q : S.D[i].m > 0) && !bush(S, q, o)) { b = i; bd = d; } }); return b; },
    own: { fix: { ax: 8, ay: 8 }, on: (S, p) => !(p.st > 0), step(S, M, dt) { Party.G.aim(S, M, dt); } },
    before(S) { S.D.forEach(dec); },
    after(S, dt, p, M) { if (M) p.on = M.on; },
    step(S, dt) {
      const W = new Set(); for (const p of S.P) {
        if (p.st > 0) p.st -= dt; this.aim(S, p, dt); if (!p.on) { p.ct = 0; continue; } const i = this.hit(S, p); if (i < 0) { p.ct = 0; continue; } const o = S.A[i], D = S.D[i], q = pos(S, o, S.t);
        if (o.k === 2) { p.ct += dt; if (p.ct > 0.28) { p.ct = 0; p.st = 1.5; p.score = Math.max(0, p.score - 2); D.c = p.i + 1; D.q = S.t; S.ev('bad', p.x, p.y - 70); S.ev('hit', q.x, q.y); } continue; }
        if (o.k === 5 && shake(S.t) === 2) { p.st = 1.5; p.score = Math.max(0, p.score - 3); S.ev('bad', p.x, p.y - 70); S.ev('splash', p.x, p.y - 60); continue; }
        p.ct = 0; W.add(i); D.m = Math.max(0, D.m - dt * (o.k === 5 ? 0.6 : 1.15)); p.hs += dt; if (p.hs > 0.4) { p.hs -= 0.4; p.score++; } if (D.m <= 0) { D.c = p.i + 1; D.q = S.t; p.score += o.k === 4 ? 8 : o.k === 5 ? 6 : 3; if (o.k === 5) { S.ev('boom', q.x, q.y); S.ev('heart', q.x, q.y - 100); } S.ev('coin', q.x, q.y - 30, p.i + 1); S.ev('star', q.x, q.y - 40); }
      }
      if (S.v === 2) S.A.forEach((o, i) => { const D = S.D[i]; if (D.m > 0 && !W.has(i)) D.m = Math.min(hpo(o), D.m + dt * 0.34); }); S.D.forEach(enc);
    },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.st > 0) { p.in.d = 0; return; } const cat = S.A.some((o, i) => o.k === 2 && !S.D[i].q && live(o, S.t) && Math.hypot(pos(S, o, S.t).x - p.ax, pos(S, o, S.t).y - 20 - p.ay) < 66); if (cat && Math.random() < dt * (3 + S.skill * 14)) { p.in.d = 0; p.th = 0.35; return; }
      const o = S.A[p.tg]; if (o && o.k === 5 && shake(S.t)) { p.ss = p.ss || (Math.random() < 0.3 + S.skill * 0.6 ? 1 : 2); if (p.ss === 1) { p.in.d = 0; return; } } else p.ss = 0; if (o && live(o, S.t) && S.D[p.tg].m > 0 && p.th > 0) { const q = pos(S, o, S.t + 0.06); p.in.x = q.x + p.ex; p.in.y = q.y - 20 + p.ey; p.in.d = 1; return; } if (o && o.k < 5 && S.D[p.tg].q) { p.tg = -1; p.th = (0.25 + Math.random() * 0.9) * (1.25 - S.skill); } if (p.tg === -1 && p.th > 0) { if (Math.random() < dt * 3) p.in.d = 0; return; } if (p.th > 0 && !o) return;
      if (p.ly === undefined || Math.random() < 0.12) { p.ly = [215, 335, 455][Math.floor(Math.random() * 3)]; p.lk = [0, 1, 3][Math.floor(Math.random() * 3)]; } let b = null; S.A.forEach((a, i) => { if (a.k === 2 || !live(a, S.t) || S.D[i].m <= 0) return; const q = pos(S, a, S.t); if (bush(S, q, a)) return; if (q.x < 60 || q.x > 1140) return; const w = Math.hypot(q.x - p.ax, q.y - p.ay) + Math.abs(q.x - p.x) * 0.5 + Math.random() * 160 - (a.k === 4 ? 300 : 0) + S.P.reduce((n, r) => { if (r === p || a.k === 5) return n; const z = r.cpu && r.tg >= 0 ? pos(S, S.A[r.tg], S.t) : { x: r.ax, y: r.ay }; return n + (r.cpu && r.tg === i ? 400 : 0) + Math.max(0, 300 - Math.hypot(z.x - q.x, (z.y - q.y) * 1.4)); }, 0) + Math.abs(q.y - p.ly) * 0.9 - (a.k === p.lk ? 160 : 0); if (!b || w < b.w) b = { w, i }; }); if (!b) { p.in.d = 0; p.tg = -1; p.th = 0.2; return; } p.tg = b.i; p.th = S.v === 3 ? 0.9 : 1.6 + Math.random() * 1.2; const e = 80 * (1 - S.skill); p.ex = (Math.random() - 0.5) * e; p.ey = (Math.random() - 0.5) * e;
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#a9e4ff', '#e3f8ff'], ['#ffd9b0', '#fff1d0'], ['#8a9bb8', '#c2cede'], ['#b8ecd0', '#eafbe6'], ['#ffc2a0', '#ffeccf']][S.v]); for (let i = 0; i < 5; i++) Art.cloud(c, i * 270 + R() * 80, 90 + R() * 26, 0.7 + R() * 0.4, S.v === 2 ? 0.55 : 0.85); Art.hills(c, 150, ['#9edb80', '#b9d97a', '#7fae7a', '#6fbf7a', '#c9c06a'][S.v], 10, 1); c.fillStyle = ['#8fcf6a', '#a8cc62', '#73a56a', '#7cc276', '#b9b860'][S.v]; c.fillRect(V.x0, 165, V.x1 - V.x0, 600); Art.tufts(c, R, 160, 'rgba(40,110,40,.4)', V.x0, 170);
      for (const y of [240, 360, 480]) { oval(c, 600, y + 14, 800, 34, 'rgba(120,80,40,.30)'); for (let i = 0; i < 22; i++) oval(c, V.x0 + R() * 1400, y + R() * 28, 24 + R() * 34, 7 + R() * 6, 'rgba(110,70,35,.35)'); } for (let x = V.x0; x < V.x1; x += 74) { c.fillStyle = '#fff'; rr(c, x, 142, 14, 46, 5); c.fill(); } c.fillRect(V.x0, 152, V.x1 - V.x0, 9); c.fillRect(V.x0, 170, V.x1 - V.x0, 9); Art.plank(c, V.x0 - 10, 620, V.x1 - V.x0 + 20, 140, '#c9965c');
    },
    draw(c, S, now, me) {
      const t = S.t, L = []; if (!S.host) S.D.forEach(dec); S.A.forEach((o, i) => { if (!live(o, t) || (S.D[i].q && t > S.D[i].q + 1.7)) return; const q = pos(S, o, t), K = KD[o.k], D = S.D[i], m = K.hp ? D.m / hpo(o) : 0, sk = o.k === 5 && !D.c ? shake(t) : 0, s = K.r * 1.35, clean = K.hp && D.m <= 0, b = Math.abs(Math.sin(now / 130 + i)) * (clean ? 34 : 6); L.push({ y: q.y, f: () => {
        oval(c, q.x, q.y + s * 0.42, s * 0.42, 11, 'rgba(0,0,0,.22)'); if (o.k === 4) dot(c, q.x, q.y - b, 58, 'rgba(255,230,110,.45)'); if (sk === 2) for (let k = 0; k < 14; k++) { const a = k * 0.45, r = 110 + ((t * 5.6) % 1) * 150; dot(c, q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.7, 13, '#7a4e2b'); } if (sk) emo(c, '❗', q.x, q.y - 160, 80); c.save(); c.translate(q.x + (sk ? Math.sin(now / 16) * 9 : 0), q.y - b); c.scale(o.k === 5 ? (Math.cos((t - o.t) * 0.32) > 0 ? -1 : 1) : o.d > 0 ? -1 : 1, 1); emo(c, o.k === 2 && D.c ? '😾' : K.e, 0, 0, s); c.restore(); if (m > 0) { c.globalAlpha = clamp(0.35 + m, 0, 1); for (let k = 0; k < 9; k++) { const a = k * 2.4 + i, r = s * 0.36 * Math.sqrt((k + 0.5) / 9), z = s * 0.14 * (0.35 + m * 0.75) * (k % 3 ? 1 : 1.35); if (k / 9 < 0.25 + m * 0.75) { dot(c, q.x + Math.cos(a) * r, q.y - b + Math.sin(a) * r, z, '#7a4e2b'); dot(c, q.x + Math.cos(a) * r - z * 0.25, q.y - b + Math.sin(a) * r - z * 0.3, z * 0.45, '#9a6a40'); } } c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.25)'; const bw = o.k === 5 ? 110 : 34; rr(c, q.x - bw, q.y - s * 0.62 - 10, bw * 2, 10, 5); c.fill(); c.fillStyle = '#5ac1ff'; rr(c, q.x - bw + 2, q.y - s * 0.62 - 8, Math.max(4, (bw * 2 - 4) * (1 - m)), 6, 3); c.fill(); } else if (clean) { if (Math.sin(now / 140 + i) > -0.2) emo(c, '✨', q.x + Math.sin(now / 200 + i) * 40, q.y - 36, 28); if (D.c) { c.strokeStyle = Party.COL[D.c - 1]; c.lineWidth = 5; c.beginPath(); c.ellipse(q.x, q.y + s * 0.42, s * 0.46, 13, 0, 0, TAU); c.stroke(); } } else if (o.k === 2 && !D.c) emo(c, '💦', q.x + 30, q.y - 46, 20), emo(c, '❌', q.x + 30, q.y - 46, 24);
      } }); }); if (S.v === 3) for (const [x, y] of BU) L.push({ y: y + 24, f: () => { oval(c, x, y + 46, 100, 16, 'rgba(0,0,0,.18)'); for (const [dx, dy, r, col] of [[-56, 8, 42, '#3f9152'], [56, 8, 42, '#3f9152'], [0, -6, 56, '#4aa55e'], [-30, -24, 34, '#5cba6e'], [32, -20, 34, '#5cba6e']]) dot(c, x + dx, y + dy, r, col); for (let k = 0; k < 5; k++) dot(c, x - 60 + k * 30, y - 10 + (k % 2) * 24, 6, '#ff7aa8'); } }); L.sort((a, b) => a.y - b.y).forEach(o => o.f());
      for (const p of S.P) {
        const gx = p.x, gy = GY; if (p.on && S.ph === 'play') { const mx = (gx + p.ax) / 2, my = Math.min(gy, p.ay) - 60 - Math.abs(gx - p.ax) * 0.1; c.lineCap = 'round'; for (const [w, col] of [[20, 'rgba(255,255,255,.55)'], [14, '#6fd0ff'], [5, '#e3f7ff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(mx, my, p.ax, p.ay); c.stroke(); } for (let k = 0; k < 7; k++) { const u = (now / 420 + k / 7) % 1, v = 1 - u, x = v * v * gx + 2 * v * u * mx + u * u * p.ax, y = v * v * gy + 2 * v * u * my + u * u * p.ay; dot(c, x + Math.sin(k * 9) * 8, y + Math.cos(k * 7) * 8, 5, '#c9efff'); } for (let k = 0; k < 6; k++) { const a = k * 1.05 + now / 160, r = 18 + (now / 9 + k * 13) % 26; dot(c, p.ax + Math.cos(a) * r, p.ay + Math.sin(a) * r * 0.7, 6 - r * 0.08, '#fff'); } }
        c.strokeStyle = p.c; c.lineWidth = p === me ? 6 : 3; c.globalAlpha = p === me ? 0.95 : 0.45; c.beginPath(); c.arc(p.ax, p.ay, p === me ? 34 : 24, 0, TAU); c.stroke(); c.globalAlpha = 1;
        kid(c, p, p.x, p.y, { me: p === me, s: 1.1, arms: 'up', dizzy: p.st > 0 }); const a = Math.atan2(p.ay - gy, p.ax - gx); c.save(); c.translate(gx, gy + 12); c.rotate(a); c.fillStyle = p.d; rr(c, -8, -11, 46, 22, 9); c.fill(); c.fillStyle = '#ffd23f'; rr(c, 30, -14, 14, 28, 6); c.fill(); c.restore(); if (p.st > 0) emo(c, S.v === 4 ? '💦' : '🐱', p.x + 40, p.y - 96, 46, Math.sin(now / 60) * 0.3);
      }
      if (S.v === 2) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < 60; i++) { const x = (i * 137.5 + now * 0.06) % 1400 - 100, y = (i * 71 + now * 0.75) % 760; c.moveTo(x, y); c.lineTo(x - 5, y + 22); } c.stroke(); }
    },
  };
})());
