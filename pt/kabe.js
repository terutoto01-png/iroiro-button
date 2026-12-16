// 🪟 かべぬけ: まどの あいた かべが せまってくる。まどの ところへ はしって くぐりぬけよう
// かべは じかんだけで うごくので、どの がめんでも おなじ ところに ある
// どの ステージも はじめの 3まいは ゆっくり → なかほどで 💙 つきの せまい まど → さいごは まどが ひとつ
// 0 レンガ: みぎ ひだりへ じゅんばんに / 1 うごく まど: さきを よんで まつ / 2 よこからも: たてと よこ りょうほうを みる
// 3 しまる まど: はやく いきすぎると しまる。どれが のこるか みてから はしる
// 4 にれんぞく: 1まいめを ぬけたら すぐ となりへ。のんびりは まにあわない
Party.add((() => {
  const { clamp, walk, sep, box, kid, emo, rr, Art, aimBot } = Party;
  const at = (w, t) => (w.d ? -50 : 60) + w.v * (t - w.t);
  const shut = (w, g, t) => g.cl && at(w, t) > 225;
  const gap = (S, w, g, t) => g.x + (S.v === 1 ? Math.sin(t * 1.15 + g.ph) * (w.d ? 60 : 110) : 0);
  const CS = [['#e0735a', '#b94f3c', '#f7a48e'], ['#5aa9e0', '#3a7cb5', '#a3d6f7'], ['#63b96a', '#3f8f4a', '#a6e0a8'], ['#e0a63a', '#b87d18', '#ffd98a']];
  return {
    emoji: '🪟', hint: 'drag', time: 58, lv: 5, hearts: 3, pl: 'x~ y~ st-50 iv-50', lead: 2,
    init(S) {
      S.v = S.r % 5; S.W = []; let t = 0.8, last = 600, k = 0, hp = 0; if (S.v > 2) this.plan(S); else while (t < 54) {
        const q = clamp(t / 50, 0, 1), d = S.v === 2 && k % 2 ? 1 : 0, v = (190 + q * 150) * (d ? 1.25 : 1), n = q < 0.3 ? 2 : q < 0.6 ? (S.rng() < 0.5 ? 2 : 1) : 1, gs = [], lo = d ? 250 : 160, hi = d ? 590 : 1040, w = (d ? 168 : 190) - q * 64 + (S.n > 4 ? 14 : 0);
        for (let i = 0; i < n; i++) { let x, g = 0; do { x = lo + S.rng() * (hi - lo); } while (g++ < 40 && (gs.some(o => Math.abs(o.x - x) < w + 70) || (i === 0 && !d && Math.abs(x - last) > 470))); if (!gs.some(o => Math.abs(o.x - x) < w + 20)) gs.push({ x, w, ph: S.rng() * 6 }); }
        if (!d) last = gs[0].x; if (!hp && t > 26 && !d && gs.length) { hp = 1; this.gift(gs); } S.W.push({ t, v, d, gs: gs.sort((a, b) => a.x - b.x), c: k % 4 }); t += 3.1 - q * 1.35 + (S.v === 2 ? 0.25 : 0); k++;
      }
      S.P.forEach((p, i) => { p.x = 600 + (i - (S.n - 1) / 2) * 150; p.y = 520; p.vx = p.vy = 0; p.st = p.iv = 0; p.sd = {}; });
    },
    // 💙 つきの せまい まどを ふつうの まどの はなれた ところに つける
    gift(gs) { const a = gs[0].x, x = a < 600 ? Math.min(1060, a + 380) : Math.max(140, a - 380); gs.length = 1; gs.push({ x, w: 92, ph: 2, h: 1 }); },
    plan(S) {
      let t = 0.8, last = 600, hp = 0; for (let k = 0; t < 54; k++) {
        const q = clamp(t / 50, 0, 1), v = 185 + q * 135, far = (a, m, M) => { for (let i = 0; i < 60; i++) { const x = 160 + S.rng() * 880, d = Math.abs(x - a); if (d >= m && d <= M) return x; } return a < 600 ? a + m : a - m; };
        if (S.v === 3) { const w = 180 - q * 56, a = far(last, 60, 330), b = far(a, w + 90, 400), gs = [{ x: a, w, ph: 0 }, { x: b, w, ph: 0, cl: 1 }], c = a < b ? (b + w + 100 < 1080 ? b + w + 100 : a - w - 100) : (b - w - 100 > 120 ? b - w - 100 : a + w + 100); if (q > 0.3 && c > 120 && c < 1080) gs.push({ x: c, w, ph: 0, cl: 1 }); if (k < 2) gs[1].cl = 0; if (!hp && t > 26) { hp = 1; this.gift(gs); } last = a; S.W.push({ t, v, d: 0, gs: gs.sort((m, n) => m.x - n.x), c: k % 4 }); t += 3.2 - q * 1.2; }
        else { const w = 200 - q * 56, a = far(last, 30, 420), off = 150 + q * 135, b = a + (a < 600 ? off : -off), m = k < 2 ? 1.5 : 1.08 - q * 0.2, A = [{ x: a, w, ph: 0 }], B = [{ x: b, w, ph: 0 }]; if (!hp && t > 26) { hp = 1; this.gift(B); } S.W.push({ t, v, d: 0, gs: A, c: k % 4 }, { t: t + m, v, d: 0, gs: B, c: k % 4 }); last = b; if (q > 0.55) { const x = b + (b < 600 ? off : -off) * 0.9; S.W.push({ t: t + m * 2, v, d: 0, gs: [{ x, w, ph: 0 }], c: k % 4 }); last = x; t += m; } t += 4 - q * 0.9; }
      }
    },
    go(S, p, dt) { walk(p, dt, (p.st > 0 ? 110 : 320) * (p.cpu ? 0.85 + S.skill * 0.15 : 1), 11); box(p, 55, 175, 1145, 664); },
    // かべを またいだ とき まどの なかか。ぶつかったら true
    hit(S, p, t) {
      let h = false; S.W.forEach((w, k) => {
        if (t < w.t || at(w, t) > (w.d ? 1300 : 780)) return; const a = w.d ? p.x : p.y, s = a > at(w, t) ? 1 : -1, b = p.sd[k]; p.sd[k] = s; if (b === undefined || b === s) return;
        const u = w.d ? p.y - 12 : p.x; const g = w.gs.find(g => !shut(w, g, t) && Math.abs(gap(S, w, g, t) - u) < g.w / 2 - 4); if (!g) h = true; else if (g.h) { S.ev('heart', p.x, p.y - 60); if (S.host && p.hp < 3) p.hp++; }
      });
      if (!h || p.iv > 0) return false; p.iv = 1.7; p.st = 0.7; S.ev('hit', p.x, p.y - 40); S.ev('bad', p.x, p.y - 60); return true;
    },
    own: {
      fix: { x: 4, y: 4 }, on: (S, p) => !p.out, init(S, M) { M.sd = {}; M.vx = M.vy = 0; M.st = M.iv = 0; },
      step(S, M, dt) { M.st = Math.max(0, M.st - dt); M.iv = Math.max(0, M.iv - dt); Party.G.go(S, M, dt); Party.G.hit(S, M, S.t); },
    },
    after(S, dt, p, M) { if (M) { p.st = M.st; p.iv = M.iv; } },
    step(S, dt) {
      for (const p of S.P) { if (p.out) continue; p.st = Math.max(0, p.st - dt); p.iv = Math.max(0, p.iv - dt); this.go(S, p, dt); }
      sep(S.P, 21); for (const p of S.P) if (!p.out && this.hit(S, p, S.t)) { p.hp--; if (p.hp <= 0) { p.out = 1; p.ot = S.t; S.ev('poof', p.x, p.y - 30); } }
      const al = S.P.filter(p => !p.out); if (al.length <= 1) { S.dl = (S.dl || 0) + dt; if (S.dl > 0.5) S.done = true; }
    },
    value: (S, p) => p.out ? p.ot : 1000 + p.hp,
    bot(S, p, dt) {
      if (p.out) return; p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.14 + (1 - S.skill) * 0.2; let best = null;
      S.W.forEach((w, k) => { const a = at(w, S.t), m = w.d ? p.x : p.y; if (S.t < w.t + 0.35 + (1 - S.skill) * 0.5 || a > m - 4) return; const e = (m - a) / w.v; if (!best || e < best.e) best = { e, w, k }; });
      if (!best) { aimBot(p, clamp(p.x + (Math.random() - 0.5) * 60, 200, 1000), 480 + (p.i % 3) * 50); return; }
      const { w, e, k } = best, u = w.d ? p.y : p.x; if (p.bk !== k) { p.bk = k; p.be = (Math.random() + Math.random() - 1) * (1.15 - S.skill) * 165; }
      const G0 = w.gs.filter(o => !shut(w, o, S.t) && (!o.h || p.hp < 3)), g = G0.map(o => gap(S, w, o, S.t + e) + (w.d ? 12 : 0)).sort((a, b) => Math.abs(a - u) - Math.abs(b - u))[0]; if (w.d) aimBot(p, clamp(p.x, 380, 900), g + p.be * 0.7); else aimBot(p, g + p.be, 470 + (p.i % 3) * 55);
    },
    bg(c, S, R) {
      const V = Party.V; Art.sky(c, ...[['#ffd79a', '#ffb37a'], ['#a9d8ff', '#7cb4f2'], ['#8a78d8', '#5b4aa8'], ['#ffc2d1', '#f58fb0'], ['#9fe3c4', '#5fbf98']][S.v]); const q = [['#fff0d0', '#ffe2b0'], ['#e6f5ff', '#cfe9fb'], ['#cfc4ff', '#b9abf5'], ['#fff0f4', '#ffdde6'], ['#eafff4', '#cdf3e0']][S.v];
      rr(c, 24, 84, 1152, 640, 26); c.fillStyle = 'rgba(0,0,0,.14)'; c.fill(); c.save(); rr(c, 30, 78, 1140, 640, 24); c.clip(); for (let j = 0; j < 9; j++) for (let i = 0; i < 16; i++) { c.fillStyle = q[(i + j) % 2]; c.fillRect(30 + i * 72, 78 + j * 72, 72, 72); } c.restore();
      for (let i = 0; i < 24; i++) emo(c, ['🌵', '☁️', '⭐', '🌸', '🍀'][S.v], i % 2 ? V.x0 + R() * 50 : V.x1 - R() * 50, 100 + R() * 600, 24 + R() * 20);
    },
    draw(c, S, now, me) {
      const t = S.ph === 'intro' ? 0 : S.t, L = [];
      for (const w of S.W) {
        const a = at(w, t), lim = w.d ? 1250 : 742; if (t < w.t || a > lim) continue; const [c1, c2, c3] = CS[w.c], fade = clamp((lim - a) / 50, 0, 1), G = w.gs.map(g => [gap(S, w, g, t), g.w, g.h, g.cl ? clamp((at(w, t) - 165) / 60, 0, 1) : 0]);
        if (!w.d) {
          const seg = (x0, x1) => {
            if (x1 - x0 < 3) return; c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x0, a, x1 - x0, 14); c.fillStyle = c1; c.fillRect(x0, a - 84, x1 - x0, 86); c.fillStyle = c3; c.fillRect(x0, a - 98, x1 - x0, 16);
            c.strokeStyle = c2; c.lineWidth = 2.5; c.beginPath(); for (let j = 0; j < 4; j++) { const y = a - 82 + j * 21, o = 34 + (j % 2) * 22; c.moveTo(x0, y); c.lineTo(x1, y); for (let X = o + Math.ceil((x0 - o) / 44) * 44; X < x1; X += 44) { c.moveTo(X, y); c.lineTo(X, y + 21); } } c.stroke();
          };
          L.push({ y: a, f: () => {
            c.globalAlpha = fade; let x = 34; for (const [g, gw] of G) { seg(x, g - gw / 2); x = g + gw / 2; } seg(x, 1166);
            for (const [g, gw, h, cl] of G) { if (cl > 0) { c.fillStyle = '#7a8496'; c.fillRect(g - gw / 2, a - 84, gw, 88 * cl); c.strokeStyle = '#5a6374'; c.lineWidth = 3; c.beginPath(); for (let y = a - 74; y < a - 84 + 88 * cl; y += 13) { c.moveTo(g - gw / 2, y); c.lineTo(g + gw / 2, y); } c.stroke(); if (cl >= 1) { emo(c, '❌', g, a - 40, 50); continue; } } c.fillStyle = `rgba(255,255,160,${0.28 + 0.2 * Math.sin(now / 130)})`; c.fillRect(g - gw / 2, a - 84, gw, 88); c.fillStyle = '#fff'; c.fillRect(g - gw / 2 - 9, a - 98, 10, 102); c.fillRect(g + gw / 2 - 1, a - 98, 10, 102); if (h) emo(c, '💙', g, a - 44 + Math.sin(now / 120) * 5, 50); } c.globalAlpha = 1;
          } });
          L.push({ y: a + 46, f: () => { c.globalAlpha = fade; for (const [g, gw] of G) { c.fillStyle = '#fff'; c.fillRect(g - gw / 2 - 9, a - 104, gw + 18, 16); c.fillStyle = c3; c.fillRect(g - gw / 2 - 5, a - 100, gw + 10, 6); } c.globalAlpha = 1; } });
        } else {
          let y = 110; const seg = (y0, y1) => { if (y1 - y0 < 4) return; L.push({ y: y1, f: () => {
            c.globalAlpha = fade; c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(a + 16, y0 - 10, 16, y1 - y0 + 8); c.fillStyle = c3; c.fillRect(a - 17, y0 - 60, 34, y1 - y0); c.fillStyle = c1; c.fillRect(a - 17, y1 - 62, 34, 62); c.strokeStyle = c2; c.lineWidth = 2.5; c.strokeRect(a - 17, y1 - 62, 34, 62); c.beginPath(); for (let Y = y0 - 30; Y < y1 - 64; Y += 32) { c.moveTo(a - 17, Y); c.lineTo(a + 17, Y); } c.stroke(); c.globalAlpha = 1;
          } }); };
          for (const [g, gw] of G) { seg(y, g - gw / 2); y = g + gw / 2; c.fillStyle = `rgba(255,255,150,${fade * (0.4 + 0.2 * Math.sin(now / 130))})`; c.fillRect(a - 22, g - gw / 2, 44, gw); } seg(y, 712);
        }
        if (a < (w.d ? 70 : 140)) for (const [g, , h] of G) if (!h) L.push({ y: 2000, f: () => emo(c, w.d ? '👉' : '👇', w.d ? Math.max(a, 20) + 70 : g, w.d ? g - 10 : a + 46 + Math.sin(now / 90) * 6, 44) });
      }
      for (const p of S.P) if (!p.out) L.push({ y: p.y, f: () => { if (p.iv > 0 && p.st <= 0 && Math.sin(now / 40) < -0.2) return; kid(c, p, p.x, p.y, { me: p === me, dizzy: p.st > 0, sq: p.st > 0.2 ? 0.55 : 1, arms: p.st > 0 ? 'up' : 0 }); } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); S.P.filter(p => p.out).forEach((p, i) => { c.globalAlpha = 0.75; kid(c, p, i % 2 ? 1120 - Math.floor(i / 2) * 60 : 80 + Math.floor(i / 2) * 60, 700, { s: 0.8, me: p === me }); c.globalAlpha = 1; });
    },
  };
})());
