// 🛒 トロッコ だいぼうけん: みぎ・ひだりを タップで レールを かえる。コインを とって いわを よけよう（ぶつかると 3まい おとす）
// コースは みんな おなじ。おなじ レールに いれば みんな とれる（とりあいに ならないので おくれても ずれない）
// さいごの 6びょうは コインの あめ（いわは でない）
// 0 こうざん / 1 おかしの くに: コインが となりへ となりへ ながれる / 2 うちゅう: いわが となりへ ころがる
// 3 トンネル: くらい あいだは ちかくしか みえない / 4 いわの かべ: 4れつの いわが いちどに くる。あいて いる 2れつへ はやめに うつる
Party.add((() => {
  const { clamp, kid, emo, dot, oval, rr, Art } = Party;
  const NL = 6, SEE = 2.5, FIN = 39, HY = 165, BY = 602;
  const per = (l, z) => { const k = 1 / (1 + z * 4.2); return { k, x: 600 + (l - (NL - 1) / 2) * 178 * k, y: HY + (BY - HY) * k }; };
  const lane = (S, o, t) => o.r ? clamp(o.l - o.r * clamp((o.t - t - 0.35) / 1.1, 0, 1), 0, NL - 1) : o.l;
  return {
    emoji: '🛒', hint: 'lr', time: 46, lv: 5, goal: 45, lead: 3, pl: 'ln iv-50',
    init(S) {
      S.v = S.r % 5; S.O = []; let a = 1, b = 4, da = 1, db = -1; const D = S.v === 2 ? 0.44 : 0.5; for (let t = 1.6, j = 0; t < 45; t += D, j++) {
        if (t > FIN) { for (const l of [0, 1, 2, 3, 4, 5]) if (S.rng() < 0.6) S.O.push({ t, l, k: S.rng() < 0.12 ? 2 : 0 }); continue; }
        if (S.v === 1) { if (a + da < 0 || a + da > 5) da = -da; if (b + db < 0 || b + db > 5) db = -db; }
        const mv = (s) => S.v === 1 ? s + (j % 2 ? (s === a ? da : db) : 0) : S.rng() < 0.42 ? clamp(s + (S.rng() < 0.5 ? -1 : 1), 0, NL - 1) : s, a0 = a, b0 = b; a = mv(a); b = mv(b); const q = clamp(t / 45, 0, 1), used = new Set([a, b, a0, b0]); S.O.push({ t, l: a, k: S.rng() < 0.07 ? 2 : 0 }); if (S.rng() < 0.75 && b !== a) S.O.push({ t, l: b, k: 0 });
        if (S.v === 4) { if (j > 3 && j % 5 === 4) for (const l of [0, 1, 2, 3, 4, 5]) if (l !== a && l !== b) S.O.push({ t: t + 0.06, l, k: 1, r: 0 }); if (j % 5 === 1) { const l = Math.floor(S.rng() * 6); if (!used.has(l)) S.O.push({ t, l, k: 2 }); } }
        else if (j > 2 && j % 2) { const F = [0, 1, 2, 3, 4, 5].filter(l => !used.has(l)), n = Math.min(F.length, 1 + Math.floor(S.rng() * (1.4 + q * 2))); for (let i = 0; i < n; i++) { const l = F.splice(Math.floor(S.rng() * F.length), 1)[0]; let r = 0; if (S.v === 2 && S.rng() < 0.5) { r = l > 2 ? -1 : 1; } S.O.push({ t: t + (r ? 0 : S.rng() * 0.1), l, k: 1, r }); } }
      } S.O.sort((x, y) => x.t - y.t); S.P.forEach((p, i) => { p.ln = Math.min(NL - 1, Math.floor(i * NL / S.n + 0.5)); p.x = per(p.ln, 0).x; p.y = BY + 40; p.iv = 0; p.cd = 0; p.nx = 0; p.got = new Set(); });
    },
    turn(p, x) { if (p.cd > 0) return false; const d = x < per(p.ln, 0).x ? -1 : 1, n = clamp(p.ln + d, 0, NL - 1); if (n === p.ln) return false; p.ln = n; p.cd = 0.07; return true; },
    dark(S, t) { if (S.v !== 3) return 0; const u = (t - 5) % 12; return t < 5 || t > FIN ? 0 : clamp(Math.min(u * 1.5, (8 - u) * 1.5), 0, 1); },
    tap(S, p, x) { if (this.turn(p, x) && p === Party.me()) Party.early('whoosh', p.x, p.y, 0); },
    // とおりすぎた ものを とる・ぶつかる（p.nx = つぎに みる もの）
    pass(S, p, dt) { if (p.cd > 0) p.cd -= dt; if (p.iv > 0) p.iv -= dt; while (p.nx < S.O.length && S.O[p.nx].t <= S.t) { const i = p.nx++, o = S.O[i]; if (o.l !== p.ln || S.t - o.t > 0.3) continue; const X = per(o.l, 0).x; if (o.k === 1) { if (p.iv > 0) continue; p.iv = 1.3; S.ev('hit', X, BY); S.ev('bad', X, BY - 60); if (S.host) p.score = Math.max(0, p.score - 3); } else { p.got.add(i); S.ev(o.k === 2 ? 'star' : 'coin', X, BY - 20, o.k === 2 ? 0 : p.i + 1); if (S.host) p.score += o.k === 2 ? 4 : 1; } } },
    own: {
      fix: { ln: 1 }, init(S, M, p) { M.ln = p._ln === undefined ? p.ln : p._ln; M.cd = 0; M.iv = p.iv; M.nx = S.O.findIndex(o => o.t > S.t); if (M.nx < 0) M.nx = S.O.length; M.got = p.got; S.kb = 0; },
      sync(S, M, was, p) { const e = p._ln - was.ln; S.kb = e ? S.kb + 1 : 0; if (S.kb >= 5) { M.ln = p._ln; M.off.ln = 0; for (const q of S._hi) q.ln = M.ln; S.kb = 0; } },
      tap(S, M, x) { if (!Party.G.turn(M, x)) return false; S.ev('whoosh', per(M.ln, 0).x, BY); }, step(S, M, dt) { Party.G.pass(S, M, dt); },
    },
    after(S, dt, p, M) { if (M) { p.ln = M.ln; p.iv = M.iv; } },
    step(S, dt) { for (const p of S.P) this.pass(S, p, dt); },
    anim(S, dt) { for (const p of S.P) { const C = S.P.filter(q => q.ln === p.ln), j = C.indexOf(p), off = (j - (C.length - 1) / 2) * Math.min(52, 130 / C.length), tx = per(p.ln, 0).x + off; p.x += (tx - p.x) * Math.min(1, dt * 15); p.tl = (tx - p.x) / 260; } },
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.14 + (1 - S.skill) * 0.2; const H = (0.75 + S.skill * 0.5) * (1 - this.dark(S, S.t) * 0.3), V = [-1, 0, 1].map(d => { const l = p.ln + d; if (l < 0 || l >= NL) return [-99, d]; let v = d ? -0.4 : 0; for (const o of S.O) { const e = o.t - S.t; if (e < 0.04 || e > H) continue; const n = Math.abs(o.l - l); if (n === 0) v += o.k === 1 ? (e < 0.7 ? -7 : -3) : (o.k === 2 ? 3 : 1) * (1.3 - e); else if (n === 1 && o.k !== 1) v += 0.15; } const q = S.P.filter(r => r !== p && r.ln === l).length; return [v - q * 0.25 + Math.random() * (1.5 - S.skill * 1.2), d]; }).sort((a, b) => b[0] - a[0])[0]; if (V[1]) this.tap(S, p, per(p.ln, 0).x + V[1] * 100);
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#f5b06a', '#ffe2b5'], ['#ffc0dd', '#fff3dc'], ['#17133f', '#4b3a8a'], ['#8fc0b0', '#d8efe0'], ['#e87a5a', '#ffd0a0']][S.v]); if (S.v === 2) for (let i = 0; i < 110; i++) dot(c, V.x0 + R() * 1400, V.y0 + R() * 250, 1 + R() * 2.4, 'rgba(255,255,230,.85)'); else for (let i = 0; i < 4; i++) Art.cloud(c, 120 + i * 320 + R() * 60, 100 + R() * 30, 0.7, 0.7);
      for (let i = 0; i < 10; i++) { const x = V.x0 + i * 150 + R() * 40, h = 40 + R() * 70; if (S.v === 2) emo(c, ['🪐', '🌍', '🌙', '⭐'][i % 4], x, 130 - R() * 70, 34 + R() * 30); else { c.fillStyle = S.v === 3 ? ['#5a8a7a', '#6f9f8c', '#4a7568'][i % 3] : S.v === 4 ? ['#a8452f', '#c45a3a', '#8f3a28'][i % 3] : S.v ? ['#ff9fc4', '#ffd98a', '#a8e0d0'][i % 3] : ['#b9683a', '#a3562f', '#c97a48'][i % 3]; c.beginPath(); c.moveTo(x - 110, HY + 4); c.quadraticCurveTo(x, HY - h * 2, x + 110, HY + 4); c.fill(); } } c.fillStyle = ['#d18a4c', '#ffd9ea', '#3a2f70', '#7fae8f', '#c9663f'][S.v]; c.fillRect(V.x0, HY, V.x1 - V.x0, 700);
    },
    draw(c, S, now, me) {
      const V = Party.V, t = S.ph === 'intro' ? 0 : S.t, rail = [['#8a5a34', '#6b4226', '#b9c3d2'], ['#ff9fc4', '#fff', '#ff5a8f'], ['#5a6bd8', '#3a2f70', '#8ff0ff'], ['#6b5a48', '#4a3d30', '#c9d2d9'], ['#7a3a24', '#5a2a1a', '#ffc9a0']][S.v], a0 = per(-0.75, 0), a1 = per(NL - 0.25, 0), z0 = per(-0.75, 1), z1 = per(NL - 0.25, 1);
      c.fillStyle = ['#b9753c', '#ffc9de', '#2c2560', '#6f8f7a', '#a84f30'][S.v]; c.beginPath(); c.moveTo(z0.x, z0.y); c.lineTo(z1.x, z1.y); c.lineTo(a1.x + (a1.x - z1.x) * 0.4, a1.y + (a1.y - z1.y) * 0.4); c.lineTo(a0.x + (a0.x - z0.x) * 0.4, a0.y + (a0.y - z0.y) * 0.4); c.fill();
      for (let i = 16; i >= -1; i--) { const z = (i + 1 - (t * 3.2) % 1) / 16 - 0.06; if (z < -0.11 || z > 1) continue; const q = per(0, z), w = 178 * q.k; c.fillStyle = rail[i % 2 ? 0 : 0]; for (let l = 0; l < NL; l++) { const p = per(l, z); c.fillRect(p.x - w * 0.36, p.y - 6 * q.k, w * 0.72, 12 * q.k); } } c.strokeStyle = rail[2]; c.lineCap = 'round'; for (let l = 0; l < NL; l++) for (const s of [-0.24, 0.24]) { const p = per(l + s, 1), q = per(l + s, -0.085); c.lineWidth = 5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
      for (let i = 0; i < 14; i++) { const z = ((i / 14 - t * 0.2) % 1 + 1) % 1, s = i % 2 ? 1 : -1, p = per(s > 0 ? NL + 0.6 + (i * 7 % 5) * 0.4 : -1.6 - (i * 7 % 5) * 0.4, z); if (p.y > HY + 8) { c.globalAlpha = clamp((1 - z) * 5, 0, 1); emo(c, [['🌵', '🪨'], ['🍭', '🧁'], ['⭐', '🛸'], ['🌲', '🍄'], ['🌋', '🪨']][S.v][i % 3 ? 0 : 1], p.x, p.y - 50 * p.k, 150 * p.k); c.globalAlpha = 1; } }
      const Z = []; S.O.forEach((o, i) => { const z = (o.t - t) / SEE; if (z > 1 || z < -0.09 || (me && me.got.has(i))) return; Z.push([z, o, i]); }); Z.sort((a, b) => b[0] - a[0]); const item = ([z, o, i]) => { const p = per(lane(S, o, t), z), s = p.k; c.globalAlpha = clamp((1 - z) * 5, 0, 1) * (z < 0 ? clamp(1 + z * 11, 0, 1) : 1); oval(c, p.x, p.y + 4 * s, 50 * s, 13 * s, 'rgba(0,0,0,.25)'); if (o.k === 1) { const r = o.r ? now / 90 * o.r : 0; emo(c, S.v === 1 ? '🍩' : '🪨', p.x, p.y - 44 * s, 124 * s, r); } else if (o.k === 2) { dot(c, p.x, p.y - 56 * s, 56 * s, 'rgba(255,255,255,.45)'); emo(c, '💎', p.x, p.y - 56 * s + Math.sin(now / 150) * 5 * s, 88 * s); } else { const q = Math.abs(Math.cos(now / 190 + o.t * 3)); oval(c, p.x, p.y - 48 * s, 32 * s * (0.25 + q * 0.75), 32 * s, '#d99a10'); oval(c, p.x, p.y - 49 * s, 27 * s * (0.2 + q * 0.8), 27 * s, '#ffd23f'); oval(c, p.x, p.y - 49 * s, 13 * s * q, 17 * s, '#ffe98a'); } c.globalAlpha = 1; }; Z.filter(q => q[0] >= 0).forEach(item);
      const D = this.dark(S, t); if (D > 0) { const x = me ? me.x : 600, q = c.createRadialGradient(x, 640, 150, x, 640, 440); q.addColorStop(0, 'rgba(10,8,24,0)'); q.addColorStop(0.75, `rgba(10,8,24,${0.8 * D})`); q.addColorStop(1, `rgba(10,8,24,${0.96 * D})`); c.fillStyle = q; c.fillRect(V.x0 - 5, V.y0 - 5, V.x1 - V.x0 + 10, V.y1 - V.y0 + 10); for (let i = 0; i < 6; i++) { const z = ((i / 6 - t * 0.2) % 1 + 1) % 1, k = per(0, z).k; for (const s of [-0.9, NL - 0.1]) { const p = per(s, z); c.globalAlpha = D * (1 - z); dot(c, p.x, p.y - 190 * k, 30 * k, 'rgba(255,200,90,.5)'); dot(c, p.x, p.y - 190 * k, 13 * k, '#ffe9a0'); } } c.globalAlpha = 1; }
      for (const p of S.P.slice().sort((a) => a === me ? 1 : -1)) {
        if (p.iv > 0 && Math.sin(now / 40) < -0.3) continue; const x = p.x, y = BY + 34 + (p === me ? 8 : 0) + Math.sin(now / 45 + p.i) * 2, s = p === me ? 1 : 0.84; kid(c, p, x, y - 22 * s, { s: 0.98 * s, noShadow: 1, arms: Math.abs(p.tl) > 0.1 ? 'up' : 'front', dizzy: p.iv > 0.5, noArrow: 1, rot: p.tl * 0.5 }); c.save(); c.translate(x, y); c.rotate(p.tl * 0.35); c.scale(s, s); oval(c, 0, 14, 56, 10, 'rgba(0,0,0,.3)'); c.fillStyle = p.d; c.beginPath(); c.moveTo(-54, -40); c.lineTo(54, -40); c.lineTo(42, 6); c.lineTo(-42, 6); c.fill(); c.fillStyle = p.c; c.beginPath(); c.moveTo(-48, -35); c.lineTo(48, -35); c.lineTo(38, 1); c.lineTo(-38, 1); c.fill(); c.fillStyle = '#fff'; rr(c, -58, -46, 116, 10, 5); c.fill(); for (const k of [-26, 26]) { dot(c, k, 9, 13, '#39424e'); dot(c, k, 9, 6, '#b9c3d2'); } emo(c, '⭐', 0, -17, 26); c.restore(); if (p === me) Party.arrow(c, p, x, y - 124);
      } Z.filter(q => q[0] < 0).forEach(item);
      if (me && S.ph !== 'result') for (const d of [-1, 1]) { const x = 600 + d * 530, on = S.ph === 'play' && now - (me.lt || 0) < 130 && me.ls === d; c.globalAlpha = 0.85; dot(c, x, 400, on ? 40 : 46, on ? me.c : '#fff'); c.globalAlpha = 1; c.strokeStyle = me.c; c.lineWidth = 6; c.beginPath(); c.arc(x, 400, 46, 0, 7); c.stroke(); c.fillStyle = on ? '#fff' : me.d; c.beginPath(); c.moveTo(x + d * 20, 400); c.lineTo(x - d * 12, 380); c.lineTo(x - d * 12, 420); c.fill(); }
    },
    localTap(S, p, x) { p.lt = performance.now(); p.ls = x < p.x ? -1 : 1; },
  };
})());
