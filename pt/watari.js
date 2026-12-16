// 🐔 みちわたり: いきたい ほうを タップして ぴょん。くるまを よけて うえの おうちまで いくと 🥚。なんども いこう
// くるまも まるたも でんしゃも じかんだけで うごくので、どの がめんでも おなじ
// おうちに つくと 3てん。🌽 は 1てん（9びょうごとに ばしょが かわる。ひとりずつ べつに とれる）。さいごは 🌽 が 2てんに なる
// 0 みち: ひとやすみの くさが ある / 1 まるたの かわ / 2 ふみきり
// 3 おおどおり: やすむ ところが ない 7しゃせん。となりの しゃせんと ならんで すすむ / 4 よるの たび: かわ・みち・でんしゃが こうたいで でる
Party.add((() => {
  const { clamp, kid, emo, dot, oval, rr, Art } = Party;
  const RH = 58, Y = (r) => 650 - r * RH, TOP = 9, LEN = 1560, HOP = 0.15;
  // g くさ / r みち / w かわ / t せんろ / e ゴール
  const MAP = ['grrrgrrgre', 'grrgwwwgre', 'grtrgwtrge', 'grrrrrrrge', 'gwrtwgrwte'];
  const CAR = ['🚗', '🚕', '🚙', '🚌', '🚚'];
  const sx = (S, i) => 600 + (i - (S.n - 1) / 2) * Math.min(150, 840 / S.n);
  const wrap = (x) => ((x % LEN) + LEN) % LEN - 180;
  const train = (l, t) => { const u = (t + l.o) % l.p; return { x: l.d > 0 ? -900 + (u - 1.4) * 1250 : 2100 - (u - 1.4) * 1250, u }; };
  return {
    emoji: '🐔', hint: 'tap', time: 50, lv: 5, goal: 14, pl: 'x~ rw st-50 gl-50 eg', lead: 3,
    init(S) {
      S.v = S.r % 5; S.L = [...MAP[S.v]].map((k, r) => { const d = r % 2 ? 1 : -1, l = { k, d, v: 0, C: [] }; if (k === 'r') { l.v = d * (S.v === 3 ? S.rnd(95, 150) : S.rnd(105, 190)); const n = S.rng() < 0.5 ? 3 : 4, e = Math.floor(S.rng() * 5); l.C = Array.from({ length: n }, (_, i) => ({ x: i * LEN / n + S.rnd(-50, 50), w: e > 2 ? 46 : 34, e })); } else if (k === 'w') { l.v = d * S.rnd(55, 95); const o = S.rnd(0, 300); l.C = Array.from({ length: 4 }, (_, i) => ({ x: o + i * LEN / 4 + S.rnd(-20, 20), w: 112, e: i % 3 === 2 && r === 6 ? 1 : 0 })); } else if (k === 't') { l.p = S.rnd(6.2, 7.6); l.o = S.rnd(0, 4); } return l; });
      const Q = S.L.map((l, r) => r).filter(r => r > 1 && 'rtg'.includes(S.L[r].k)); S.Z = Array.from({ length: 6 }, () => Array.from({ length: 3 }, (_, i) => ({ r: Q[Math.floor(S.rng() * Q.length)], x: 190 + i * 300 + S.rng() * 220 })));
      S.P.forEach((p, i) => { p.x = sx(S, i); p.rw = 0; p.st = 0; p.gl = 0; p.hz = 0; p.eg = 0; p.ate = new Set(); p.y = p.qy = Y(0); p.qx = p.x; p.up = 0; });
    },
    // t の とき あぶないか。0 だいじょうぶ / 1 ぶつかる / 2 みずに おちる
    bad(S, r, x, t, m = 0) {
      const l = S.L[r]; if (l.k === 'r') return l.C.some(q => Math.abs(wrap(q.x + l.v * t) - x) < q.w + 15 + m) ? 1 : 0;
      if (l.k === 'w') return x < 24 || x > 1176 || !l.C.some(q => Math.abs(wrap(q.x + l.v * t) - x) < q.w + 6 - m) ? 2 : 0;
      if (l.k === 't') { const q = train(l, t); return q.u > 1.4 && Math.abs(q.x - x) < 300 + m ? 1 : 0; } return 0;
    },
    jump(S, p, x, y) {
      if (p.st > 0 || p.gl > 0 || p.hz > 0.03) return false; const dx = x - p.x, dy = y - Y(p.rw) + 20; if (Math.hypot(dx, dy) < 12) return false;
      if (Math.abs(dy) > Math.abs(dx) * 0.75) { if (dy < 0) p.rw++; else if (p.rw > 0) p.rw--; else return false; } else { const nx = clamp(p.x + Math.sign(dx) * 76, 36, 1164); if (nx === p.x) return false; p.x = nx; } p.hz = HOP; return true;
    },
    slot: (t) => Math.min(5, Math.floor(t / 9)),
    corn(S, p) { if (p.hz > 0 || p.st > 0 || p.gl > 0) return; const k = this.slot(S.t); S.Z[k].forEach((z, i) => { const id = k * 10 + i; if (z.r === p.rw && Math.abs(z.x - p.x) < 44 && !p.ate.has(id)) { p.ate.add(id); S.ev('eat', p.x, Y(p.rw) - 20, p.i + 1); if (S.host) p.score += k > 3 ? 2 : 1; } }); },
    live(S, p, dt) {
      this.corn(S, p);
      if (p.hz > 0) p.hz -= dt; if (p.st > 0) { p.st -= dt; return; } if (p.gl > 0) { p.gl -= dt; if (p.gl <= 0) { p.rw = 0; p.x = sx(S, p.i); } return; }
      if (p.rw >= TOP) { p.gl = 0.8; S.ev('star', p.x, Y(TOP) - 30); S.ev('coin', p.x, Y(TOP), p.i + 1); if (S.host) { p.score += 3; p.eg++; } return; } const l = S.L[p.rw]; if (l.k === 'w') p.x += l.v * dt; if (p.hz > 0) return;
      const b = this.bad(S, p.rw, p.x, S.t); if (b) { S.ev(b === 1 ? 'hit' : 'splash', p.x, Y(p.rw) - 20); S.ev('bad', p.x, Y(p.rw) - 40); p.st = 0.9; p.rw = 0; p.x = sx(S, p.i); p.hz = 0; }
    },
    tap(S, p, x, y) { if (this.jump(S, p, x, y) && p === Party.me()) Party.early('jump', p.x, Y(p.rw), 0); },
    // ゲスト: すぐ とぶ。れつ（rw）が ずれつづけた ときだけ 子に あわせる
    own: {
      fix: { x: 6, rw: 1 }, init(S, M, p) { M.x = p._x === undefined ? p.x : p._x; M.rw = p._rw === undefined ? p.rw : p._rw; M.st = M.gl = M.hz = 0; M.ate = p.ate; S.kb = 0; },
      sync(S, M, was, p, add) { const e = p._rw - was.rw, d = p._x - was.x; if (e || Math.abs(d) > 60) { if (++S.kb >= 5) { M.rw = p._rw; M.x = p._x; M.off.x = M.off.rw = 0; for (const q of S._hi) { q.rw = M.rw; q.x = M.x; } S.kb = 0; M.st = p.st; M.gl = p.gl; } } else { S.kb = 0; if (Math.abs(d) > 6) add('x', d * 0.25); } },
      tap(S, M, x, y) { if (!Party.G.jump(S, M, x, y)) return false; S.ev('jump', M.x, Y(M.rw)); }, step(S, M, dt) { Party.G.live(S, M, dt); },
    },
    after(S, dt, p, M) { if (M) { p.rw = M.rw; p.st = Math.max(0, M.st); p.gl = Math.max(0, M.gl); } },
    step(S, dt) { for (const p of S.P) this.live(S, p, dt); },
    anim(S, dt) { for (const p of S.P) { const y = Y(p.rw), d = Math.hypot(p.x - p.qx, y - p.qy); if (d > 130) { p.qx = p.x; p.qy = y; p.up = 0; } else { if (d > 30 && p.up <= 0) p.up = HOP + 0.03; const k = Math.min(1, dt * 22); p.qx += (p.x - p.qx) * k; p.qy += (y - p.qy) * k; } if (p.up > 0) p.up -= dt; p.y = p.qy; } },
    bot(S, p, dt) {
      p.th = (p.th === undefined ? 0.3 + Math.random() * 0.5 : p.th) - dt; if (p.th > 0 || p.st > 0 || p.gl > 0) return; p.th = (0.34 - S.skill * 0.2) * (0.7 + Math.random() * 0.7); const g = (dr, dx) => this.tap(S, p, p.x + dx, Y(p.rw) - 20 - dr * RH);
      const ok = (r, x, h) => { const l = S.L[r], v = l.k === 'w' ? l.v : 0; for (let u = HOP; u <= h; u += 0.1) if (this.bad(S, r, x + v * (u - HOP), S.t + u, l.k === 'w' ? 16 : 10)) return false; return true; }, sloppy = Math.random() < 0.16 * (1 - S.skill); const zt = S.Z[this.slot(S.t)].map((z, i) => ({ z, id: this.slot(S.t) * 10 + i })).find(q => q.z.r === p.rw && !p.ate.has(q.id) && Math.abs(q.z.x - p.x) < 260 && (q.id + p.i) % 2 === 0); if (zt && Math.abs(zt.z.x - p.x) > 43 && ok(p.rw, p.x + Math.sign(zt.z.x - p.x) * 76, 0.6)) { g(0, Math.sign(zt.z.x - p.x) * 80); return; }
      const now = S.L[p.rw].k, safe = now === 'g' || ok(p.rw, p.x, 0.55 + p.th);
      if (ok(p.rw + 1, p.x, 0.5 + p.th * 0.6) || (sloppy && safe)) { g(1, 0); p.wt = 0; return; } p.wt = (p.wt || 0) + 1; if (!safe) { const s = p.x < 600 ? 1 : -1; if (p.rw > 0 && ok(p.rw - 1, p.x, 0.5)) g(-1, 0); else if (ok(p.rw, p.x + s * 76, 0.6)) g(0, s * 80); else if (ok(p.rw, p.x - s * 76, 0.6)) g(0, -s * 80); } else if (p.wt > 6 && Math.random() < 0.4) { const s = p.x < 300 ? 1 : p.x > 900 ? -1 : Math.random() < 0.5 ? 1 : -1; if (ok(p.rw, p.x + s * 76, 0.5)) g(0, s * 80); p.wt = 0; }
    },
    bg(c, S, R) {
      const V = Party.V, w = V.x1 - V.x0; Art.sky(c, '#9fdb78', '#86cb62'); S.L.forEach((l, r) => {
        const y = Y(r) - RH + 16; if (l.k === 'g' || l.k === 'e') { c.fillStyle = l.k === 'e' ? '#ffe9a8' : r % 2 ? '#93d26d' : '#a6e07e'; c.fillRect(V.x0, y, w, RH); if (l.k === 'g') { Art.tufts(c, R, 40, 'rgba(50,125,45,.45)', V.x0, y + 8, V.x1, y + RH); Art.flowers(c, R, 8, V.x0, y + 10, V.x1, y + RH - 8); } }
        else if (l.k === 'r') { c.fillStyle = '#5d6472'; c.fillRect(V.x0, y, w, RH); c.fillStyle = 'rgba(255,255,255,.75)'; if (S.L[r + 1] && S.L[r + 1].k === 'r') for (let x = V.x0; x < V.x1; x += 70) c.fillRect(x, y - 2, 36, 4); else c.fillRect(V.x0, y, w, 4); if (S.L[r - 1].k !== 'r') c.fillRect(V.x0, y + RH - 4, w, 4); }
        else if (l.k === 'w') { c.fillStyle = r % 2 ? '#4fb8e6' : '#46add9'; c.fillRect(V.x0, y, w, RH); for (let i = 0; i < 18; i++) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; const x = V.x0 + R() * w, q = y + 10 + R() * 40; c.beginPath(); c.moveTo(x, q); c.quadraticCurveTo(x + 14, q - 6, x + 28, q); c.stroke(); } }
        else { c.fillStyle = '#c9b48f'; c.fillRect(V.x0, y, w, RH); c.fillStyle = '#8a5a34'; for (let x = V.x0; x < V.x1; x += 34) c.fillRect(x, y + 9, 16, RH - 18); c.fillStyle = '#9aa3b0'; c.fillRect(V.x0, y + 16, w, 6); c.fillRect(V.x0, y + RH - 22, w, 6); }
      }); for (let i = 0; i < 7; i++) emo(c, i % 2 ? '🌳' : '🏡', 60 + i * 180, Y(TOP) - 46, 62); c.fillStyle = '#9fdb78'; c.fillRect(V.x0, Y(0) + 16, w, 200);
    },
    draw(c, S, now, me) {
      const t = S.ph === 'intro' ? 0 : S.t, V = Party.V, done = (r) => { for (const p of S.P) if (Math.abs(p.qy - Y(r)) <= RH / 2) kidAt(p); }, kidAt = (p) => { const u = p.up > 0 ? Math.sin(clamp(p.up / (HOP + 0.03), 0, 1) * Math.PI) * 26 : 0; kid(c, p, p.qx, p.qy, { me: p === me, s: 0.8, z: u + (p.gl > 0 ? Math.abs(Math.sin(now / 90)) * 22 : 0), dizzy: p.st > 0, arms: u > 2 || p.gl > 0 ? 'up' : 0 }); };
      for (let r = TOP; r >= 0; r--) {
        const l = S.L[r], y = Y(r); if (l.k === 'w') for (const q of l.C) { const x = wrap(q.x + l.v * t); if (x < V.x0 - 140 || x > V.x1 + 140) continue; if (q.e) { c.save(); c.translate(x, y - 12); c.scale(l.d > 0 ? -1 : 1, 1); for (const k of [-70, 0, 70]) emo(c, '🐢', k, 0, 70); c.restore(); } else { c.fillStyle = 'rgba(0,50,90,.25)'; rr(c, x - q.w, y - 24, q.w * 2, 34, 17); c.fill(); c.fillStyle = '#9a6538'; rr(c, x - q.w, y - 31, q.w * 2, 34, 17); c.fill(); c.fillStyle = '#b98048'; rr(c, x - q.w + 8, y - 28, q.w * 2 - 26, 10, 5); c.fill(); oval(c, x + q.w - 12, y - 14, 11, 16, '#e0b583'); oval(c, x + q.w - 12, y - 14, 6, 9, '#b98048'); } }
        if (l.k === 'r') { for (const q of l.C) { const x = wrap(q.x + l.v * t); if (x < V.x0 - 90 || x > V.x1 + 90) continue; oval(c, x, y + 2, q.w * 0.95, 9, 'rgba(0,0,0,.3)'); c.save(); c.translate(x, y - 20); c.scale(l.d > 0 ? -1 : 1, 1); emo(c, CAR[q.e], 0, 0, q.w > 40 ? 82 : 68); c.restore(); } }
        if (l.k === 't') { const q = train(l, t), warn = q.u < 1.4 || Math.abs(q.x - 600) < 1000; for (const x of [34, 1166]) { c.fillStyle = '#39424e'; c.fillRect(x - 4, y - 56, 8, 58); for (const k of [-1, 1]) dot(c, x + k * 11, y - 60, 10, warn && (Math.sin(now / 70) > 0) === (k > 0) ? '#ff3b3b' : '#5a2020'); } done(r); if (q.u > 1.4 && q.x > V.x0 - 400 && q.x < V.x1 + 400) { c.save(); c.translate(q.x, y - 26); c.scale(l.d > 0 ? -1 : 1, 1); for (let k = 0; k < 5; k++) emo(c, k ? '🚃' : '🚂', -240 + k * 118, 0, 118); c.restore(); } if (warn && q.u < 1.4) emo(c, '❗', l.d > 0 ? 80 : 1120, y - 22, 44); }
        else done(r);
      } if (S.v === 4) { c.fillStyle = 'rgba(24,22,80,.3)'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
      const k = this.slot(t); if (S.ph !== 'result') S.Z[k].forEach((z, i) => { if (me && me.ate.has(k * 10 + i)) return; const u = clamp((9 - t % 9) / 0.5, 0, 1), q = k === 5 ? 1 : Math.min(u, clamp(t % 9 / 0.3, 0, 1)), y = Y(z.r) - 24 - Math.abs(Math.sin(now / 220 + i)) * 10; if (k > 3) dot(c, z.x, y, 34 + Math.sin(now / 110) * 4, 'rgba(255,230,90,.6)'); else dot(c, z.x, y, 25, 'rgba(255,255,255,.55)'); emo(c, '🌽', z.x, y, (k > 3 ? 54 : 40) * q); });
      for (const p of S.P) for (let k = 0; k < Math.min(8, p.eg); k++) emo(c, '🥚', sx(S, p.i) + (k - (Math.min(8, p.eg) - 1) / 2) * 17, 688, 22);
    },
  };
})());
