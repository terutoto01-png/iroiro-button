// 🤸 トランポリン たすけたい（きょうりょく）: とんで くる どうぶつの したへ いって、ぽよーんと はねさせて みぎの しまへ おくる
// とぶ みちは はじめに ぜんぶ きめて ある（S.Q）ので、どの がめんでも おなじ ところへ おちる。たすかったか どうかだけ 子が きめる
// さいごの 🦄 は 3びき ぶん
// 0 かわ / 1 みぎ ひだりに ジグザグ（4かい）/ 2 🐘 は ふたりで うける
// 3 ふわふわと びゅーん: 🐢 は たかく ゆっくり、🐇 は ひくく はやい。さきに おちる ほうを みわける / 4 りょうほうから: みぎの しまからも とんで くる
Party.add((() => {
  const { TAU, clamp, walk, kid, emo, dot, oval, rr, Art, aimBot } = Party;
  // ひとが たちどまった ままだと まもりきれない ように、ステージで おちる ばしょの かずを かえる
  const COLS = (S) => S.n > 4 ? [250, 385, 520, 655, 790, 925] : S.v ? [250, 410, 570, 730, 900] : [270, 480, 690, 900], GY = 590, TOP = GY - 62, T0 = 1.5, TB = 1.75, REACH = 82, EX = 1095;
  const AN = ['🐭', '🐹', '🐰', '🐿️', '🐨', '🦊', '🐸', '🐷'];
  const land = (q, j) => q.t + T0 + j * q.tb; // j かいめに おちて くる とき
  return {
    emoji: '🤸', hint: 'drag', time: 68, lv: 5, coop: true, land, COLS, pl: 'x~', net: 'got nd', lists: { A: 'i b f' }, lead: 2,
    init(S) {
      S.v = S.r % 5; const COLX = COLS(S), NC = COLX.length; S.got = 0; S.Q = []; let t = 0.6; const nb = S.v === 1 ? 4 : 3; while (t < this.time - 2.2 - T0 - nb * (S.v === 3 ? 2.5 : TB)) { const X = []; const rev = S.v === 4 && S.Q.length % 2; let c = Math.floor(S.rng() * 2); for (let j = 0; j < nb; j++) { X.push(COLX[c]); if (S.v === 1) { let n; do n = Math.floor(S.rng() * NC); while (n === c || Math.abs(n - c) > 3); c = n; } else { c = Math.min(NC - 1, c + 1 + (NC > 4 && S.rng() < 0.4 ? 1 : 0)); } } if (rev) X.forEach((x, j) => { X[j] = 1150 - x; }); const big = S.v === 2 && S.Q.length % 4 === 3; const sl = S.v === 3 ? S.Q.length % 3 : 9; S.Q.push({ t, X, d: rev ? -1 : 1, v: 1, tb: sl === 0 ? 2.5 : sl === 1 ? 1.25 : TB, e: big ? '🐘' : sl === 0 ? '🐢' : sl === 1 ? '🐇' : AN[Math.floor(S.rng() * AN.length)], w: big ? 2 : 1, i: S.Q.length }); const q = t / this.time; t += (S.rnd(2.3, 3) - q * 0.75) * (S.n > 4 ? 0.86 : 1) * (S.v === 1 ? 1.2 : 1) * (big ? 1.3 : 1); }
      const z = S.Q[S.Q.length - 1]; z.e = '🦄'; z.v = 3; z.w = 1; S.A = S.Q.map(q => ({ i: q.i, b: 0, f: 0 })); S.A.length = 0; S.sp = 0; S.nd = Math.max(5, Math.ceil(S.Q.length * (0.8 - Party.ease * 0.12))); S.P.forEach((p, i) => { p.x = 600 + (i - (S.n - 1) / 2) * 130; p.y = GY; p.vx = p.vy = 0; p.sq = 0; });
    },
    go(S, p, dt) { p.y = GY; p.in.y = GY; walk(p, dt, 430 * (p.cpu ? 0.8 + S.skill * 0.2 : 1), 12); p.y = GY; p.vy = 0; p.x = clamp(p.x, 190, 985); },
    own: { fix: { x: 5 }, init(S, M) { M.vx = M.vy = 0; M.y = GY; }, step(S, M, dt) { Party.G.go(S, M, dt); } },
    under: (S, q, j) => S.P.filter(p => Math.abs(p.x - q.X[j]) < REACH),
    step(S, dt) {
      for (const p of S.P) this.go(S, p, dt); while (S.sp < S.Q.length && S.Q[S.sp].t <= S.t) { S.A.push({ i: S.sp, b: 0, f: 0 }); S.sp++; S.ev('jump', S.Q[S.sp - 1].d > 0 ? 70 : 1100, S.Q[S.sp - 1].d > 0 ? 300 : 430); }
      for (const a of S.A) {
        const q = S.Q[a.i]; if (a.f) { if (S.t > a.ft + 1.2) a.g = 1; continue; }
        if (a.b < q.X.length) { if (S.t < land(q, a.b)) continue; const U = this.under(S, q, a.b); if (U.length >= q.w) { U.forEach(p => p.score++); a.b++; S.ev('jump', q.X[a.b - 1], TOP); S.ev('pop', q.X[a.b - 1], TOP, U[0].i + 1); } else if (S.t > land(q, a.b) + 0.06) { a.f = a.b + 1; a.ft = S.t; S.ev('splash', q.X[a.b], GY + 20); S.ev('bad', q.X[a.b], GY - 30); } }
        else if (S.t >= land(q, a.b) - q.tb * 0.12) { a.g = 1; S.got += q.v; S.ev('star', q.d > 0 ? EX : 80, q.d > 0 ? 420 : 280); if (S.got >= S.nd) { S.win = 1; S.done = true; } }
      } S.A = S.A.filter(a => !a.g); if (!S.A.length && S.sp >= S.Q.length) S.done = true;
    },
    // いまの ばしょ。まだ こたえが こない ときは、したに だれか いれば さきに はねる。いなければ すこし まって みる
    where(S, a) {
      const q = S.Q[a.i], t = S.t; a.ok = a.ok || []; let b = a.b; if (!S.host && !a.f) while (b < q.X.length && t >= land(q, b)) { if (a.ok[b] || this.under(S, q, b).length >= q.w) { a.ok[b] = 1; b++; } else break; }
      if (a.f) { if (a.fs === undefined) a.fs = t; return { x: q.X[a.f - 1], y: TOP + 40, u: 1, f: clamp(t - a.fs, 0, 1.2) }; } const n = q.X.length, R = q.d < 0, TB = q.tb, sx = b ? q.X[b - 1] : R ? EX : 80, ex = b < n ? q.X[b] : R ? 80 : EX, t0 = b ? land(q, b - 1) : q.t, T = b ? TB : T0, y0 = b ? TOP : R ? 430 : 285, y1 = b < n ? TOP : R ? 285 : 430, u = clamp((t - t0) / T, 0, 1), h = b ? 265 * (TB > 2 ? 1.35 : TB < 1.5 ? 0.6 : 1) : 90; return { x: sx + (ex - sx) * u, y: y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * h, u, b, f: 0, nx: b < n ? ex : 0 };
    },
    anim(S, dt) { for (const p of S.P) if (p.sq > 0) p.sq -= dt; for (const a of S.A || []) { const w = this.where(S, a); if (a.lb !== undefined && w.b > a.lb) { for (const p of this.under(S, S.Q[a.i], a.lb)) p.sq = 0.3; if (!S.host && this.under(S, S.Q[a.i], a.lb).includes(Party.me())) Party.early('jump', w.x, TOP, 0); } if (w.b !== undefined) a.lb = w.b; a.w = w; } },
    // ひとり: はやく おちて くる ところから じゅんに うけもつ（🐘 は ふたり）
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.12 + (1 - S.skill) * 0.28; const J = []; for (const a of S.A) { const q = S.Q[a.i]; if (a.f || a.b >= q.X.length) continue; for (let k = a.b; k < Math.min(q.X.length, a.b + 2); k++) for (let w = 0; w < q.w; w++) J.push({ x: q.X[k] + (q.w > 1 ? (w ? 40 : -40) : 0), e: land(q, k) - S.t, k: a.i * 10 + k }); } J.sort((a, b) => a.e - b.e); const free = new Set(S.P); for (const o of J) { const q = [...free].filter(r => r.cpu || r === p || Math.abs(r.x - o.x) < REACH).sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0]; if (!q) break; free.delete(q); if (q === p) { if (p.jb !== o.k) { p.jb = o.k; p.th = Math.random() * (1.1 - S.skill) * 0.9; p.je = (Math.random() + Math.random() - 1) * (1.2 - S.skill) * 75; if (p.th > 0.1) return; } aimBot(p, o.x + p.je, GY); return; } }
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#8fdcff', '#e3f8ff'], ['#ffb3cf', '#fff0d0'], ['#ffc46a', '#fff3cf'], ['#b8c8ff', '#f0f0ff'], ['#9ae8d0', '#effff4']][S.v]); for (let i = 0; i < 5; i++) Art.cloud(c, 130 + i * 250 + R() * 60, 130 + R() * 90, 0.6 + R() * 0.5, 0.85); Art.hills(c, 520, ['#9fd68a', '#b8d98a', '#d6c66a', '#a8c8a0', '#7fc89a'][S.v], 22, 1); c.fillStyle = '#4fb8e6'; c.fillRect(V.x0, 606, V.x1 - V.x0, 200); for (let i = 0; i < 34; i++) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; const x = V.x0 + R() * 1400, y = 628 + R() * 76; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 16, y - 7, x + 32, y); c.stroke(); } Art.plank(c, 170, 586, 835, 26, '#d9a066');
      c.fillStyle = '#8a6a48'; rr(c, V.x0 - 20, 320, 130 - V.x0, 500, 26); c.fill(); c.fillStyle = '#7cc45a'; rr(c, V.x0 - 20, 312, 136 - V.x0, 34, 16); c.fill(); c.fillStyle = '#8a6a48'; rr(c, 1030, 466, V.x1 - 1010, 400, 26); c.fill(); c.fillStyle = '#7cc45a'; rr(c, 1022, 456, V.x1 - 1000, 34, 16); c.fill(); Art.tree(c, 1160, 466, 1, 0); emo(c, '🏠', 30, 280, 80);
    },
    draw(c, S, now, me) {
      const L = S.ph === 'intro' ? [] : S.A; for (const a of L) { const w = a.w || this.where(S, a); if (!w.nx || w.f) continue; const k = clamp(w.u, 0, 1), big = S.Q[a.i].w > 1, r = (big ? 92 : 66) * (1.5 - k * 0.5); c.globalAlpha = 0.35 + k * 0.6; c.strokeStyle = big ? '#ff5a5a' : S.Q[a.i].v > 1 ? '#ffd23f' : '#fff'; c.lineWidth = 6; c.setLineDash([14, 10]); c.beginPath(); c.ellipse(w.nx, GY + 8, r, r * 0.26, 0, 0, TAU); c.stroke(); c.setLineDash([]); emo(c, '👇', w.nx, GY - 130 + Math.sin(now / 110) * 6, 34 + k * 16); c.globalAlpha = 1; }
      for (const p of S.P.slice().sort((a) => a === me ? 1 : -1)) { const q = p.sq > 0 ? Math.sin(p.sq / 0.3 * Math.PI) : 0; kid(c, p, p.x, p.y, { me: p === me, arms: 'up', noArrow: 1, s: 0.92 }); const y = TOP - 30 + 24; c.strokeStyle = p.d; c.lineWidth = 8; c.beginPath(); c.ellipse(p.x, y, 56, 13, 0, 0, TAU); c.stroke(); oval(c, p.x, y + q * 12, 52, 11 + q * 12, p.c); oval(c, p.x, y + q * 12 - 2, 36, 6 + q * 7, 'rgba(255,255,255,.5)'); if (p === me) Party.arrow(c, p, p.x, y + 100 > 0 ? y - 26 : 0); }
      for (const a of L) { const w = a.w || this.where(S, a), q = S.Q[a.i], s = q.w > 1 ? 96 : 62; if (w.f) { if (w.f < 1.15) { const y = GY + 46 - Math.abs(Math.sin(w.f * 5)) * 16; emo(c, q.e, w.x, y, s * 0.9, Math.sin(now / 120) * 0.2); emo(c, '💦', w.x + 36, y - 34, 30); } continue; } emo(c, q.e, w.x, w.y - s * 0.42, s, w.b ? (w.u * TAU) * (w.b % 2 ? 1 : -1) : Math.sin(now / 90) * 0.2); }
      const n = S.got; for (let i = 0; i < Math.min(5, n); i++) emo(c, AN[(i + n) % AN.length], 1052 + i * 26, 440 - Math.abs(Math.sin(now / 160 + i)) * 12, 34); const f = clamp(S.got / S.nd, 0, 1); rr(c, 330, 78, 540, 22, 11); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill(); if (f > 0) { rr(c, 330, 78, Math.max(22, 540 * f), 22, 11); c.fillStyle = '#ffd23f'; c.fill(); } emo(c, '🐰', 330 + 540 * f, 88, 42); emo(c, '🏝️', 896, 86, 46);
    },
  };
})());
