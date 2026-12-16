// 🤹 みんなで バランス（きょうりょく）: おおきな おさらに のって、かたむき すぎない ように ⭐ を あつめる
// おもい ほうへ かたむく。だれかが はしへ いったら、はんたいの はしへ いこう
// 0 🎃 が おちて くる / 1 かぜが ふく / 2 🐘 が まわりを さんぽ
// 3 ふたごぼし: りょうはしに 2つ いっしょに でる。3びょう いないに りょうほう とると おまけ +1（はんたいに わかれるのが いい）
// 4 こおりの おさら: すべって きゅうに とまれない。おさらの かたむきも はやい
// どの ステージも 7わり あつめると 🍉 が おちて きて、かたむいた ほうへ ころがる
Party.add((() => {
  const { TAU, clamp, walk, kid, emo, dot, oval, rr, Art, aimBot } = Party;
  const CX = 600, CY = 385, KY = 0.56, R = 335;
  const lift = (S, x, y) => -((x - CX) / R * S.tx + (y - CY) / KY / R * S.ty) * -62; // かたむきで さがる ぶん
  return {
    emoji: '🤹', hint: 'drag', time: 70, lv: 5, coop: true, pl: 'x~ y~ st-50', net: 'tx~1000 ty~1000 dr-50 got nd wx*100', lists: { C: 'id x y k', K: 'id x~ y~ z~ k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; S.fin = 0; S.pr = 0; S.pt = 0; S.nd = Math.max(6, (24 + S.n * 2) * (S.v === 3 ? 1.5 : 1) - Party.ease * 5); S.got = 0; S.tx = S.ty = 0; S.dr = 0; S.wx = 0; S.C = []; S.K = []; S.ct = 0.4; S.kt = 5; S.ea = 0; this.put(S); if (S.v === 2) S.K.push({ id: S.uid(), x: CX + R * 0.6, y: CY, z: 0, k: 2, t: 9999, w: 1.7 });
    },
    put(S) { S.P.forEach((p, i) => { const a = i / S.n * TAU + 0.6; p.x = CX + Math.cos(a) * 130; p.y = CY + Math.sin(a) * 130 * KY; p.vx = p.vy = 0; p.st = 0; p.go = 0; }); },
    rim(p, r) { const u = p.x - CX, w = (p.y - CY) / KY, d = Math.hypot(u, w); if (d > r) { p.x = CX + u / d * r; p.y = CY + w / d * r * KY; return true; } return false; },
    go(S, p, dt) { walk(p, dt, 262 * (p.cpu ? 0.85 + S.skill * 0.15 : 1), S.v === 4 ? 2.3 : 8); p.x += S.tx * 78 * dt; p.y += S.ty * 78 * KY * dt; this.rim(p, R - 24); },
    load(S, skip) { let x = 0, y = 0; const add = (o, w) => { x += (o.x - CX) / R * w; y += (o.y - CY) / KY / R * w; }; for (const p of S.P) if (p !== skip) add(p, 1); for (const k of S.K) if (k.z <= 0) add(k, k.w); return [x, y]; },
    own: { fix: { x: 4, y: 4 }, on: (S, p) => !(S._dr > 0) && !(p.st > 0), init(S, M) { M.vx = M.vy = 0; }, step(S, M, dt, p) { Party.G.go(S, M, dt); for (const o of S.C) if (!Party.hid(S, o.id) && Math.hypot(o.x - M.x, (o.y - M.y) / KY) < 46) { Party.hide(S, o.id); S.ev('coin', o.x, o.y, p.i + 1); } } },
    after(S) { S.C = S.C.filter(o => !Party.hid(S, o.id)); },
    step(S, dt) {
      if (S.dr > 0) { S.dr -= dt; S.tx *= 1 - dt * 2.5; S.ty *= 1 - dt * 2.5; if (S.dr <= 0) { S.tx = S.ty = 0; this.put(S); S.ev('pop', CX, CY); } return; }
      const W0 = S.n * 0.27, [lx, ly] = this.load(S); S.wx = S.v === 1 ? Math.max(0, Math.sin(S.t * 0.75)) * (Math.sin(S.t * 0.3 + 1) > 0 ? 1 : -1) : 0; const k = Math.min(1, dt * (S.v === 4 ? 1.5 : 1.15)); S.tx += (lx / W0 + S.wx * 0.5 - S.tx) * k; S.ty += (ly / W0 - S.ty) * k;
      for (const p of S.P) { if (p.st > 0) { p.st -= dt; p.go = 0; continue; } this.go(S, p, dt); for (const o of S.C) if (!o.g && Math.hypot(o.x - p.x, (o.y - p.y) / KY) < 46) { o.g = 1; S.got++; p.score++; S.ev('coin', o.x, o.y, p.i + 1); if (o.k) { if (S.pr === o.k) { S.got++; p.score++; S.ev('heart', o.x, o.y - 40); S.ev('star', CX, CY - 60); S.pr = 0; } else { S.pr = o.k; S.pt = 2.6; } } } }
      if (S.pr && (S.pt -= dt) <= 0) { for (const o of S.C) if (o.k === S.pr) { o.g = 1; S.ev('poof', o.x, o.y); } S.pr = 0; } if (!S.fin && S.got >= S.nd * 0.7) { S.fin = 1; S.K.push({ id: S.uid(), x: CX, y: CY, z: 460, k: 3, t: 9999, w: 1.3, vx: 0, vy: 0 }); S.ev('whoosh', CX, 150); }
      S.C = S.C.filter(o => !o.g); if (S.got >= S.nd) { S.win = 1; S.done = true; S.ev('star', CX, CY - 60); return; }
      S.ct -= dt; if (S.v === 3 && S.ct <= 0 && !S.C.length && !S.pr) { S.ct = 1.1; const a = Math.random() * TAU, r = R * 0.84, k = 1 + S.uid() % 900; for (const s of [0, Math.PI]) S.C.push({ id: S.uid(), x: CX + Math.cos(a + s) * r, y: CY + Math.sin(a + s) * r * KY, k }); S.ev('ding', CX, CY, 500); } else if (S.v !== 3 && S.ct <= 0 && S.C.length < 3) { S.ct = 1.25; const a = Math.random() * TAU, r = R * (0.58 + Math.random() * 0.33); S.C.push({ id: S.uid(), x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * KY, k: 0 }); S.ev('ding', CX, CY, 500); }
      S.kt -= dt; if (S.kt <= 0 && (S.v < 2 || S.v === 4)) { S.kt = S.v ? 9 : 5.5; const a = Math.random() * TAU, r = R * (0.45 + Math.random() * 0.35); S.K.push({ id: S.uid(), x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * KY, z: 460, k: S.v ? 1 : 0, t: S.v ? 6 : 8, w: 1.25 }); S.ev('whoosh', CX, 150); }
      for (const o of S.K) {
        if (o.k === 2) { S.ea += dt * 0.34; o.x = CX + Math.cos(S.ea) * R * 0.62; o.y = CY + Math.sin(S.ea) * R * 0.62 * KY; continue; }
        if (o.z > 0) { o.z -= 400 * dt; if (o.z <= 0) { o.z = 0; S.ev('drum', o.x, o.y); S.ev('poof', o.x, o.y); for (const p of S.P) if (Math.hypot(p.x - o.x, (p.y - o.y) / KY) < 44) { p.st = 0.9; S.ev('bad', p.x, p.y - 50); } } continue; }
        if (o.k === 3) { o.vx += (S.tx * 300 - o.vx * 0.9) * dt; o.vy += (S.ty * 300 - o.vy * 0.9) * dt; o.x += o.vx * dt; o.y += o.vy * KY * dt; if (this.rim(o, R - 40)) { o.vx *= 0.3; o.vy *= 0.3; } continue; }
        o.t -= dt; o.x += S.tx * 34 * dt; o.y += S.ty * 34 * KY * dt; if (o.t <= 0) { o.g = 1; S.ev('poof', o.x, o.y); } else if (Math.hypot(o.x - CX, (o.y - CY) / KY) > R) { o.g = 1; S.ev('splash', o.x, o.y + 120); }
      } S.K = S.K.filter(o => !o.g);
      if (Math.hypot(S.tx, S.ty) > 1 + Party.ease * 0.08) { S.dr = 2.1; S.got = Math.max(0, S.got - 2); S.C = []; S.K = S.K.filter(o => o.k === 2); S.fin = 0; S.pr = 0; S.ev('splash', CX - 150, 640); S.ev('splash', CX + 150, 640); S.ev('aww', CX, CY); }
    },
    // ひとり: ⭐ を とりに いく ひとと、はんたいで ささえる ひとに わかれる
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0 || p.st > 0 || S.dr > 0) return; p.th = 0.16 + (1 - S.skill) * 0.22; const B = S.P.filter(q => q.cpu || q === p), T = Math.hypot(S.tx, S.ty); let o = S.C.find(q => q.id === p.job);
      if (!o && T < 0.5) { o = S.C.filter(q => !S.P.some(r => r !== p && r.job === q.id)).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (o && B.filter(q => q.job && S.C.some(r => r.id === q.job)).length >= Math.ceil(B.length / 2)) o = null; p.job = o ? o.id : 0; }
      const W0 = S.n * 0.27, [ox, oy] = this.load(S, p); if (o && T > 0.78) { p.job = 0; o = null; }
      if (o) { const nx = ox + (o.x - CX) / R, ny = oy + (o.y - CY) / KY / R; if (Math.hypot(nx, ny) / W0 < 0.85 || Math.hypot(nx, ny) < Math.hypot(ox, oy)) { aimBot(p, o.x, o.y); return; } aimBot(p, p.x * 0.9 + CX * 0.1, p.y * 0.9 + CY * 0.1); return; }
      const m = B.filter(q => !(q.job && S.C.some(r => r.id === q.job))), [ax, ay] = this.load(S); let sx = ax, sy = ay; for (const q of m) { sx -= (q.x - CX) / R; sy -= (q.y - CY) / KY / R; } sx += S.wx * 0.5 * W0; const n = m.length || 1, d = Math.max(1, Math.hypot(sx, sy) / n / 0.88), a = p.i * 2.1; aimBot(p, CX - sx / n / d * R + Math.cos(a) * 30, CY - sy / n / d * R * KY + Math.sin(a) * 20);
    },
    bg(c, S, R0) {
      const V = Party.V; Art.sky(c, ...[['#ffd9ec', '#fff3cf'], ['#9fdcff', '#e6f8ff'], ['#ffb27a', '#ffe6b0'], ['#8d7fe0', '#ffc9e8'], ['#b9d4f5', '#f4faff']][S.v]); for (let i = 0; i < 18; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.26)' : 'rgba(255,255,255,0)'; c.beginPath(); c.moveTo(600, -80); const a0 = i / 18 * Math.PI, a1 = (i + 1) / 18 * Math.PI; c.lineTo(600 + Math.cos(a0) * 1500, -80 + Math.sin(a0) * 1500); c.lineTo(600 + Math.cos(a1) * 1500, -80 + Math.sin(a1) * 1500); c.fill(); }
      for (let i = 0; i < 5; i++) Art.cloud(c, 60 + i * 270 + R0() * 60, 120 + R0() * 60, 0.7 + R0() * 0.4, 0.8); c.fillStyle = '#4fb8e6'; c.fillRect(V.x0, 632, V.x1 - V.x0, 200); Art.hills(c, 640, '#3fa6d8', 8, 2); for (let i = 0; i < 24; i++) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; const x = V.x0 + R0() * 1400, y = 655 + R0() * 50; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 16, y - 7, x + 32, y); c.stroke(); }
    },
    draw(c, S, now, me) {
      const T = Math.hypot(S.tx, S.ty), dz = T > 0.62, sh = dz && !(S.dr > 0) ? Math.sin(now / 24) * (T - 0.6) * 12 : 0, dr = S.dr > 0, ly = (x, y) => y + lift(S, x, y);
      oval(c, CX, 700, 150, 30, 'rgba(0,60,110,.3)'); emo(c, '🐳', CX, 640 + Math.sin(now / 500) * 5, 170); dot(c, CX, 552, 34, '#ff6f9f'); dot(c, CX - 9, 543, 13, '#ffb3cc');
      const ell = (r, dy, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r * KY; c.lineTo(x + sh, ly(x, y) + dy); } c.fill(); };
      const ic = S.v === 4; ell(R + 4, 34, 'rgba(0,0,0,.12)'); ell(R, 22, ic ? '#5fa6d6' : '#c9812f'); ell(R, 12, ic ? '#86c6ec' : '#e39a41'); ell(R, 0, ic ? '#d3efff' : '#ffe3a6'); ell(R - 26, 0, ic ? '#eefaff' : '#fff3d0'); ell(R * 0.55, 0, dz && Math.sin(now / 70) > 0 ? '#ffb3a0' : ic ? '#d9f2ff' : '#ffe9b8'); ell(R * 0.2, 0, ic ? '#b5e0fa' : '#ffd27a');
      if (S.C.length === 2 && S.C[0].k && S.C[0].k === S.C[1].k) { const [a, b] = S.C; c.strokeStyle = 'rgba(255,140,200,.6)'; c.lineWidth = 6; c.setLineDash([4, 16]); c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, ly(a.x, a.y)); c.lineTo(b.x, ly(b.x, b.y)); c.stroke(); c.setLineDash([]); }
      if (T > 0.3 && !dr) { const a = Math.atan2(S.ty, S.tx), r = R * 0.9, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r * KY; c.globalAlpha = clamp((T - 0.3) * 2, 0, 1); emo(c, dz ? '❗' : '👇', x, ly(x, y) - 46 + Math.sin(now / 90) * 6, dz ? 64 : 44); c.globalAlpha = 1; }
      const L = []; for (const o of S.C) L.push({ y: o.y, f: () => { const Y = ly(o.x, o.y); oval(c, o.x, Y + 8, 20, 7, 'rgba(0,0,0,.2)'); if (o.k) dot(c, o.x, Y - 20, 34 + Math.sin(now / 120) * 3, 'rgba(255,130,200,.5)'); emo(c, o.k ? '🌟' : '⭐', o.x, Y - 16 - Math.abs(Math.sin(now / 240 + o.id)) * 12, o.k ? 54 : 46); } });
      for (const o of S.K) L.push({ y: o.y, f: () => { const Y = ly(o.x, o.y); oval(c, o.x, Y + 6, 40, 14, 'rgba(0,0,0,.25)'); if (o.z > 0) { c.strokeStyle = '#ff5a5a'; c.lineWidth = 5; c.setLineDash([10, 8]); c.beginPath(); c.ellipse(o.x, Y, 46, 25, 0, 0, TAU); c.stroke(); c.setLineDash([]); } if (o.k === 2) { const f = -Math.sin(S.ea || Math.atan2(o.y - CY, o.x - CX)) > 0 ? -1 : 1; c.save(); c.translate(o.x, Y - 46 - Math.abs(Math.sin(now / 170)) * 6); c.scale(f, 1); emo(c, '🐘', 0, 0, 118); c.restore(); } else emo(c, ['🎃', '🧊', 0, '🍉'][o.k], o.x, Y - 30 - o.z, 78, o.k === 3 ? o.x / 40 : 0); } });
      for (const p of S.P) L.push({ y: p.y, f: () => { const u = dr ? clamp(2.1 - S.dr, 0, 1.2) : 0, Y = ly(p.x, p.y); if (dr) { kid(c, p, p.x + (p.x - CX) * u * 0.5, Y + u * u * 300 - u * 120, { rot: now / 130, arms: 'up', noShadow: 1, noArrow: 1 }); return; } kid(c, p, p.x, Y, { me: p === me, dizzy: p.st > 0, arms: T > 0.5 ? 'up' : 0, rot: S.tx * 0.2 }); } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f()); const f = clamp(S.got / S.nd, 0, 1); rr(c, 330, 78, 540, 22, 11); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill(); if (f > 0) { rr(c, 330, 78, Math.max(22, 540 * f), 22, 11); c.fillStyle = '#ffd23f'; c.fill(); } emo(c, '⭐', 330 + 540 * f, 88, 44); emo(c, '🏁', 894, 86, 40);
      if (Math.abs(S.wx) > 0.1) { c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 10; i++) { const u = ((now / 800 * Math.sign(S.wx) + i * 0.37) % 1 + 1) % 1; c.globalAlpha = Math.abs(S.wx) * 0.7; c.beginPath(); c.moveTo(u * 1300 - 50, 150 + i * 46); c.lineTo(u * 1300 + 40, 150 + i * 46); c.stroke(); } c.globalAlpha = 1; }
    },
  };
})());
