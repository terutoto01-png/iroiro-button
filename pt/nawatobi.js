// 🪢 おおなわ: みんなで ならんで ぴょん。なわに あたると 💙 が へる
// 0: だんだん はやく / 1: はやさが かわる / 2: なわが 2ほん
Party.add((() => {
  const { TAU, kid, emo, dot, oval, Art } = Party;
  const GY = 560, HY = 400, L = 150, R0 = 1050;
  const px = (S, i) => 600 + (i - (S.n - 1) / 2) * Math.min(150, 600 / (S.n - 1));
  return {
    emoji: '🪢', hint: 'tap', time: 55, hearts: 3, pl: 'z~ st-50', net: 'a@100 w*100 ps-50',
    init(S) { S.v = S.r % 3; S.a = -Math.PI / 2; S.w = 2.6; S.ps = 0.6; S.cr = 0; S.P.forEach((p, i) => { p.x = px(S, i); p.y = GY; p.z = 0; p.vz = 0; p.st = 0; p.bf = 0; }); },
    tap(S, p) { p.bf = 0.16; },
    hop(S, p, dt) {
      if (p.bf > 0) p.bf -= dt; if (p.z <= 0 && p.bf > 0 && !p.out && !(p.st > 0.3)) { p.vz = 590; p.z = 1; p.bf = 0; S.ev('jump', p.x, p.y); }
      if (p.z > 0) { p.z += p.vz * dt; p.vz -= 1950 * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } }
    },
    own: { on: (S, p) => !p.out, init(S, M) { M.z = M.vz = M.bf = 0; }, step(S, M, dt, p) { M.st = p.st; Party.G.hop(S, M, dt); p.z = M.z; }, tap(S, M) { M.bf = 0.16; } },
    // ゲスト: なわを おうふくの じかんだけ さきへ。じぶんの ジャンプは すぐ。ほかの ひとは なわに あわせて とんで みせる
    after(S, dt, me, M) {
      const L = Math.min(0.6, Party.rtt + 0.03), nw = S.asn !== S.sn; S.asn = S.sn; if (S.ra === undefined) S.ra = S._a + S._w * L;
      if (S.rz > 0) S.rz -= dt; const stop = S._ps > 0 || S.rz > 0, a0 = S.ra; if (S._ps > 0) S.rz = 0;
      if (!stop) { S.ra += S._w * dt; if (nw) { const e = Party.turn(S._a + S._w * L - S.ra); S.ra += Math.abs(e) > 1 ? e : e * 0.3; } }
      const two = S.v === 2; if (!stop && M && M.z < 14) for (const off of two ? [0, Math.PI] : [0]) if (S.ra > a0 && Math.floor((a0 + off - Math.PI / 2) / TAU) !== Math.floor((S.ra + off - Math.PI / 2) / TAU)) { S.rz = 0.8; Party.early('bad', me.x, me.y - 60, 0); }
      S.a = S.ra; let d = (Math.PI / 2 - S.ra) % TAU; if (d < 0) d += TAU; if (two) d %= Math.PI; const left = S._w > 0.5 && !stop ? d / S._w : 9;
      for (const p of S.P) { if (p === me) continue; if (p.fz === undefined) p.fz = p.fv = 0; if (!p.out && p.fz <= 0 && !(p.st > 0.3) && left < 0.25 + (p.i * 7 % 5) * 0.02 && left > 0.1) { p.fv = 590; p.fz = 1; } if (p.fz > 0) { p.fz += p.fv * dt; p.fv -= 1950 * dt; if (p.fz < 0) p.fz = 0; } p.z = p.fz; }
    },
    step(S, dt) {
      const two = S.v === 2, base = two ? 2.1 + Math.min(1.5, S.t * 0.035) : 2.7 + Math.min(3.1, S.t * 0.08);
      if (S.ps > 0) { S.ps -= dt; S.w = 0; if (S.ps <= 0) S.a = -Math.PI / 2; }
      else {
        const tgt = S.v === 1 ? base * (Math.sin(S.t * 0.9) > 0.25 ? 1.45 : 0.8) : base; S.w += (tgt - S.w) * Math.min(1, dt * 3);
        const a0 = S.a; S.a += S.w * dt; let hit = false, pass = false;
        for (const off of two ? [0, Math.PI] : [0]) if (Math.floor((a0 + off - Math.PI / 2) / TAU) !== Math.floor((S.a + off - Math.PI / 2) / TAU)) {
          pass = true; for (const p of S.P) if (!p.out && p.z < 14) { p.hp--; p.st = 1; hit = true; S.ev('bad', p.x, p.y - 60); if (p.hp <= 0) { p.out = 1; p.ot = S.t; } } else if (!p.out) p.score = Math.min(99, p.score + 1);
        }
        if (pass) { S.cr++; S.ev(hit ? 'hit' : 'drum', 600, GY); for (const p of S.P) p.er = undefined; }
        if (hit) S.ps = 1.1;
      }
      for (const p of S.P) {
        if (p.st > 0) p.st -= dt; this.hop(S, p, dt);
      }
      if (S.P.filter(p => !p.out).length <= 1) S.done = true;
    },
    value: (S, p) => p.out ? p.ot : 1000 + p.hp,
    bot(S, p) {
      if (p.out || S.ps > 0 || S.w < 0.5) return;
      if (p.er === undefined) p.er = 0.27 + (Math.random() + Math.random() - 1) * (0.2 + (1 - S.skill) * 0.17 + S.t * 0.002);
      let d = (Math.PI / 2 - S.a) % TAU; if (d < 0) d += TAU; if (S.v === 2) d = d % Math.PI;
      if (d / S.w < p.er && p.z <= 0 && !p.jd) { p.jd = 1; this.tap(S, p); } if (d / S.w > p.er + 0.1) p.jd = 0;
    },
    bg(c, S, R) {
      Art.sky(c, ...[['#8fdcff', '#dff6ff'], ['#ffb08a', '#ffe9b8'], ['#b9a2ff', '#ffe1f3']][S.v]); for (let i = 0; i < 6; i++) Art.cloud(c, i * 240 + R() * 80, 120 + R() * 90, 0.7 + R() * 0.6, 0.85);
      Art.hills(c, 400, '#a9dd8b', 26, 1); Art.hills(c, 440, '#8fd071', 16, 4); for (let i = 0; i < 7; i++) Art.tree(c, i * 210 - 40 + R() * 60, 468 + R() * 8, 0.9 + R() * 0.3, i % 2);
      c.fillStyle = '#7cc25f'; c.fillRect(Party.V.x0, 470, 3000, 400); Art.crowd(c, R, 486, 22);
      oval(c, 600, GY + 22, 560, 74, '#e9cf9c'); oval(c, 600, GY + 16, 545, 64, '#f4dfb2'); Art.tufts(c, R, 60, '#5fa84a', undefined, 640); Art.flowers(c, R, 16, undefined, 660);
    },
    draw(c, S, now, me) {
      const rope = (a, front) => {
        if ((Math.cos(a) > 0) !== front) return; const s = Math.sin(a), d = s > 0 ? GY + 4 - HY : 250, y = HY + s * d * 1.33;
        c.lineCap = 'round'; for (const [w, col] of [[11, '#a2522b'], [7, '#ffb35c']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(L + 26, HY); c.bezierCurveTo(L + 170, y, R0 - 170, y, R0 - 26, HY); c.stroke(); }
        if (s > 0.2) { c.strokeStyle = `rgba(0,0,0,${0.16 * s})`; c.lineWidth = 8; c.beginPath(); c.moveTo(260, GY + 18); c.lineTo(940, GY + 18); c.stroke(); }
      };
      const both = (f) => { rope(S.a, f); if (S.v === 2) rope(S.a + Math.PI, f); };
      both(false);
      for (const [x, e, f] of [[L - 40, '🐘', 1], [R0 + 40, '🦒', -1]]) { oval(c, x, GY + 10, 62, 16, 'rgba(0,0,0,.2)'); c.save(); c.translate(x, GY - 62 + Math.sin(S.a) * 6); c.scale(-f, 1); emo(c, e, 0, 0, 132); c.restore(); c.strokeStyle = '#8f9bb0'; if (e === '🦒') c.strokeStyle = '#e8b04a'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + f * 26, GY - 72); c.lineTo(x + f * 64 + Math.cos(S.a) * 4, HY + Math.sin(S.a) * 14); c.stroke(); }
      for (const p of S.P) { const sit = p.out; c.globalAlpha = sit ? 0.55 : 1; kid(c, p, p.x, sit ? GY + 70 : GY, { z: p.z, me: p === me, arms: p.z > 4 ? 'up' : 0, dizzy: p.st > 0, s: 1.25, sq: p.z > 0 ? 1.06 : 1 }); c.globalAlpha = 1; }
      both(true);
    },
  };
})());
