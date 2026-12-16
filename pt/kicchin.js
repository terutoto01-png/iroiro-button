// 🍛 みんなで キッチン: はこから ざいりょうを とって → フライパンで やいて → おなかの すいた おきゃくさんへ。みんなで 💕 を ためる
// さわるだけで とる・いれる・はこぶ。ざいりょうは 3つまで いれられて、どの くみあわせも ちゃんと りょうりに なる（まちがいは ない）
// おおきな りょうりほど 💕 が おおい。やきすぎると もえる（ちかくに いると けせる）。30びょうすぎに 👑 の おきゃくさん（2ばい）
// 0 ふつうの キッチン / 1 つよい ひ: すぐ やけて すぐ こげる。いれたら そばで まつ
// 2 はらぺこの ぎょうれつ: すぐ おこって かえる。ちいさく はやく だす
// 3 🐘 おおきな おきゃくさん: 2ひきしか こない。3つ いれた おおきな りょうりを だす
// 4 かべの キッチン: ひだりと みぎに わかれる。まどから わたしあう（🟢 は ざいりょう・🟠 は りょうり）
Party.add((() => {
  const { TAU, clamp, walk, sep, box, outCircle, kid, emo, dot, oval, rr, Art, aimBot } = Party;
  const ING = [0, '🥚', '🥩', '🐟', '🍅', '🍚'];
  // ざいりょうの くみあわせ（たまご1 おにく2 さかな4 トマト8 ごはん16 の たしざん）→ りょうり
  const DISH = { 1: '🍳', 2: '🍖', 4: '🍤', 8: '🍝', 16: '🍙', 3: '🥪', 5: '🥟', 9: '🌮', 17: '🥞', 6: '🥘', 10: '🍔', 18: '🍛', 12: '🍲', 20: '🍣', 24: '🍕', 7: '🍢', 11: '🌭', 19: '🍱', 13: '🥗', 21: '🍱', 25: '🍛', 14: '🍲', 22: '🍜', 26: '🌯', 28: '🥘' };
  const AN = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🦊', '🐧', '🐷', '🐥', '🐨', '🐵'], BIG = ['🐘', '🦛', '🦒'];
  const RB = 36, RS = 44, RC = 46, RH = 34, REACH = 32;
  const col = (x, ys) => ys.map((y, i) => [x, y, [1, 2, 4, 3, 5][i]]), at = (xs, y) => xs.map((x, i) => [x, y, [1, 2, 4, 3, 5][i]]);
  // B はこ / V コンロ / C せき / H まど [x, y, むき（1 = ざいりょうを みぎへ, -1 = りょうりを ひだりへ）]
  const MAP = [
    { B: col(70, [190, 295, 400, 505, 610]), V: [[470, 270], [470, 530], [700, 270], [700, 530]], C: [[1110, 190], [1110, 325], [1110, 460], [1110, 595]] },
    { B: at([360, 480, 600, 720, 840], 640), V: [[360, 250], [520, 210], [680, 210], [840, 250]], C: [[90, 290], [90, 480], [1110, 290], [1110, 480]] },
    { B: col(600, [190, 295, 400, 505, 610]), V: [[370, 290], [370, 510], [830, 290], [830, 510]], C: [[90, 210], [90, 390], [90, 570], [1110, 210], [1110, 390], [1110, 570]] },
    { B: col(70, [190, 295, 400, 505, 610]), V: [[400, 250], [400, 550], [640, 250], [640, 550]], C: [[1070, 270], [1070, 540]] },
    { B: at([70, 190, 310, 430], 640), V: [[800, 230], [980, 310], [800, 570], [980, 490]], C: [[90, 210], [230, 210], [370, 210], [90, 430]], H: [[600, 200, 1], [600, 320, -1], [600, 440, 1], [600, 560, -1]] },
  ];
  const COOK = [1, 0.5, 1, 1, 0.9], SAFE = [8, 1.5, 8, 9, 8], WAIT = [24, 24, 9, 34, 34], GAP = [1.6, 1.6, 0.3, 3.2, 1.6], NEED = [64, 58, 82, 84, 33];
  const need = (S, o) => (1.4 + o.n * 1.5) * COOK[S.v], ready = (S, o) => o.n > 0 && !(o.fr > 0) && o.t >= need(S, o);
  const pts = (S, n) => (S.v === 3 ? [0, 1, 3, 8] : S.v === 2 ? [0, 3, 4, 5] : [0, 2, 4, 7])[n];
  const big = (d) => Math.floor((d - 10) / 32), mask = (d) => (d - 10) % 32, food = (o) => 10 + o.n * 32 + o.m;
  const side = (S, p) => S.v === 4 ? ((p.i + S.seed) % 2 ? 1 : -1) : 0, mySide = (S, p, x) => S.v !== 4 || (x - 600) * side(S, p) > -5;
  const hit = (p, q, r) => Math.hypot(p.x - q[0], p.y - q[1]) < r + REACH;
  // いま さわって いて できる こと
  const find = (S, p) => {
    const M = MAP[S.v], c = p.cr, hid = (k) => Party.hid(S, k);
    for (let i = 0; i < M.V.length; i++) if (hit(p, M.V[i], RS) && !hid('s' + i)) { const o = S.St[i]; if (o.fr > 0) continue; if (c === 0 && ready(S, o)) return { a: 'take', i, q: M.V[i] }; if (c > 0 && c < 10 && (o.n < 3 || ready(S, o))) return { a: 'put', i, q: M.V[i] }; }
    if (c >= 10) for (let i = 0; i < M.C.length; i++) if (hit(p, M.C[i], RC) && S.C[i].k && !(S.C[i].e > 0) && !hid('c' + i)) return { a: 'give', i, q: M.C[i] };
    if (M.H) for (let i = 0; i < M.H.length; i++) if (hit(p, M.H[i], RH) && !hid('h' + i)) { const w = M.H[i][2], k = S.H[i].k, from = side(S, p) === -w; if (from && !k && (w > 0 ? c > 0 && c < 10 : c >= 10)) return { a: 'pass', i, q: M.H[i] }; if (!from && k && (c === 0 || (w < 0 && c < 10))) return { a: 'get', i, q: M.H[i] }; }
    if (c < 10) for (let i = 0; i < M.B.length; i++) if (hit(p, M.B[i], RB) && c !== M.B[i][2]) return { a: 'box', i, q: M.B[i] };
    return null;
  };
  return {
    emoji: '🍛', hint: 'drag', time: 60, lv: 5, coop: 1, pl: 'x~ y~ cr', net: 'sc', lists: { St: 'n m t+50 fr*100', C: 'k w-50 e-50 d', H: 'k' }, lead: 2,
    init(S) {
      S.v = S.r % 5; const M = MAP[S.v]; S.sc = 0; S.kg = 0; S.nd = Math.max(8, Math.round(NEED[S.v] * (S.n * 0.25) * (1 - Math.min(0.5, Party.ease * 0.15))));
      S.St = M.V.map(() => ({ n: 0, m: 0, t: 0, fr: 0 })); S.H = (M.H || []).map(() => ({ k: 0 })); S.C = M.C.map((q, i) => ({ k: 0, w: 0, e: 0, d: 0, g: i * 0.9 })); S.C.forEach((o, i) => { if (i < 2) this.come(S, o, S.rng); });
      const L = [0, 0]; S.P.forEach((p, i) => { const s = side(S, p), k = s > 0 ? 1 : 0; p.x = s ? 600 + s * (190 + L[k] * 90) : 600 + (i - (S.n - 1) / 2) * 80 + (S.v === 2 ? (i < S.n / 2 ? -70 : 70) : 0); p.y = s ? 400 + L[k] * 40 : S.v === 3 ? 400 : 400; L[k]++; p.cr = 0; p.vx = p.vy = 0; p.dt = 0; p.jb = -1; p.tr = i; });
    },
    come(S, o, R) { let k; const n = S.v === 3 ? BIG.length : AN.length; do k = 1 + Math.floor(R() * n); while (S.C.some(q => q !== o && q.k % 50 === k)); if (!S.kg && S.t > 30) { S.kg = 1; k += 50; } o.k = k; o.w = WAIT[S.v] * (k > 50 ? 1.5 : 1); o.e = 0; o.d = 0; },
    go(S, p, dt) {
      walk(p, dt, 300 * (p.cpu ? 0.8 + S.skill * 0.15 : 1)); const s = side(S, p); box(p, s > 0 ? 646 : 40, 150, s < 0 ? 554 : 1160, 672); const M = MAP[S.v];
      for (const [L, r] of [[M.B, RB], [M.V, RS], [M.C, RC]]) for (const q of L) { const o = { x: q[0], y: q[1] }; if (!outCircle(p, o, r + 16)) continue; const ix = p.in.x - o.x, iy = p.in.y - o.y; if (!(p.in.d || p.go) || Math.hypot(ix, iy) < r + 26) continue; const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, g = dx * iy - dy * ix >= 0 ? 1 : -1; p.x -= dy / d * g * 190 * dt; p.y += dx / d * g * 190 * dt; } // むこうへ いきたい ときは まわりこむ
    },
    // ゲスト: とった・いれた・だした は すぐ みせる（S.pc = てに もって いる はずの もの）
    before(S, dt, p, lt, now) { if (S.cq !== S.sn) { S.cq = S.sn; S.c0 = p.cr; } if (S.pc) { const a = now - S.pc.t; if (a > Math.min(1.1, Party.rtt + 0.45) || (a > Party.rtt * 0.8 && S.c0 === S.pc.v)) S.pc = null; } }, // 子の こたえが おなじに なるまで もつ
    own: {
      fix: { x: 4, y: 4 }, init(S, M) { M.vx = M.vy = 0; M.dt = 0; S.pc = null; },
      step(S, M, dt, p) {
        M.cr = S.pc ? S.pc.v : S.c0; Party.G.go(S, M, dt); M.dt -= dt; if (M.dt > 0) return; const f = find(S, M); if (!f) return; M.dt = 0.35; let v = 0; const o = S.St[f.i];
        if (f.a === 'take') { v = food(o); Party.hide(S, 's' + f.i, 0.6); } else if (f.a === 'put') { if (o.n >= 3) { v = food(o); Party.hide(S, 's' + f.i, 0.6); } else S.ad = { i: f.i, k: M.cr, n: o.n, t: S.t }; } else if (f.a === 'give') Party.hide(S, 'c' + f.i, 0.6); else if (f.a === 'get') { v = S.H[f.i].k; Party.hide(S, 'h' + f.i, 0.6); } else if (f.a === 'pass') Party.hide(S, 'h' + f.i, 0.5); else v = MAP[S.v].B[f.i][2];
        S.pc = { v, t: performance.now() / 1000 }; S.ev(f.a === 'give' ? 'eat' : 'pop', f.q[0], f.q[1] - 20, p.i + 1);
      },
    },
    after(S, dt, p) { p.cr = S.pc ? S.pc.v : S.c0; },
    step(S, dt) {
      const M = MAP[S.v];
      for (const p of S.P) {
        this.go(S, p, dt); p.dt -= dt; if (p.dt > 0) continue; const f = find(S, p); if (!f) continue; p.dt = 0.35; const o = S.St[f.i], [x, y] = f.q, c = p.cr;
        if (f.a === 'take') { p.cr = food(o); o.n = o.m = o.t = 0; S.ev('pop', x, y - 20, p.i + 1); S.ev('ding', x, y, 500); }
        else if (f.a === 'put') { if (o.n >= 3) { p.cr = food(o); o.n = o.m = o.t = 0; } else { p.cr = 0; if (o.n) o.t = Math.min(o.t, need(S, o)); } const b = 2 ** (c - 1); if (!(Math.floor(o.m / b) % 2)) o.m += b; o.n++; S.ev('pop', x, y - 20, p.i + 1); S.ev('splash', x, y - 10); }
        else if (f.a === 'give') { const q = S.C[f.i], v = pts(S, big(c)) * (q.k > 50 ? 2 : 1); p.cr = 0; q.d = c; q.e = 1.3; S.sc += v; p.score += v; S.ev('eat', x, y - 20, p.i + 1); S.ev('heart', x, y - 50); if (big(c) > 2 || q.k > 50) S.ev('star', x, y - 50); }
        else if (f.a === 'pass') { S.H[f.i].k = c; p.cr = 0; S.ev('pop', x, y - 20, p.i + 1); }
        else if (f.a === 'get') { p.cr = S.H[f.i].k; S.H[f.i].k = 0; S.ev('pop', x, y - 20, p.i + 1); }
        else { p.cr = M.B[f.i][2]; S.ev('pop', x, y - 20, p.i + 1); }
      } sep(S.P, 16); for (const p of S.P) { const s = side(S, p); if (s) p.x = s > 0 ? Math.max(646, p.x) : Math.min(554, p.x); }
      S.St.forEach((o, i) => {
        if (o.fr > 0) { const k = S.P.filter(p => hit(p, M.V[i], RS + 14)).length; o.fr = Math.max(0, o.fr - k * 0.75 * dt); if (o.fr <= 0) { S.ev('splash', M.V[i][0], M.V[i][1] - 20); S.ev('poof', M.V[i][0], M.V[i][1] - 20); } return; }
        if (!o.n) return; const a = o.t, e = need(S, o); o.t += dt; if (a < e && o.t >= e) S.ev('ding', M.V[i][0], M.V[i][1], 650); if (o.t > e + SAFE[S.v]) { o.n = o.m = o.t = 0; o.fr = 1; S.ev('bad', M.V[i][0], M.V[i][1] - 30); S.ev('boom', M.V[i][0], M.V[i][1] - 20); }
      });
      S.C.forEach((o, i) => {
        if (!o.k) { o.g -= dt; if (o.g <= 0) { this.come(S, o, Math.random); S.ev(o.k > 50 ? 'star' : 'ding', M.C[i][0], M.C[i][1] - 40, o.k > 50 ? 0 : 300); } return; }
        if (o.e > 0) { o.e -= dt; if (o.e <= 0) { o.e = 0; o.k = 0; o.g = GAP[S.v]; } return; }
        o.w -= dt; if (o.w <= 0) { o.w = 0; o.k = 0; o.g = GAP[S.v] + 1; S.sc = Math.max(0, S.sc - 2); S.ev('bad', M.C[i][0], M.C[i][1] - 40); }
      });
      if (S.sc >= S.nd) { S.win = 1; S.done = true; S.ev('star', 600, 380); }
    },
    // CPU: もって いる ものに あわせて いちばん ちかい しごとへ。ほかの CPU と おなじ しごとは えらばない（p.jb）
    bot(S, p, dt) {
      p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.2 + (1 - S.skill) * (0.2 + Math.random() * 0.5); const M = MAP[S.v], c = p.cr, J = [], d = (q) => Math.hypot(q[0] - p.x, q[1] - p.y), busy = (j) => S.P.some(q => q !== p && q.jb === j) ? 1 : 0, add = (j, q, w) => { if (mySide(S, p, q[0])) J.push({ j, q, w: (w + busy(j) * 420) * (0.82 + Math.random() * 0.36) }); };
      const want = p.want || [2, 2, 1, 3, 2][S.v];
      if (c >= 10) { M.C.forEach((q, i) => { const o = S.C[i]; if (o.k && !(o.e > 0)) add(200 + i, q, d(q) + o.w * 8 - (o.k > 50 ? 200 : 0)); else add(200 + i, q, d(q) + 700); }); if (M.H) M.H.forEach((q, i) => { if (q[2] < 0 && side(S, p) > 0) add(400 + i, q, d(q) + (S.H[i].k ? 300 : 0)); }); }
      else if (c > 0) { M.V.forEach((q, i) => { const o = S.St[i]; if (o.fr > 0) add(100 + i, q, d(q) + 300); else add(100 + i, q, d(q) + (o.n === 0 ? 60 : o.n < want ? -60 : o.n < 3 ? 240 : ready(S, o) ? 120 : 500)); }); if (M.H) M.H.forEach((q, i) => { if (q[2] > 0 && side(S, p) < 0) add(400 + i, q, d(q) + (S.H[i].k ? 300 : 0)); else if (q[2] < 0 && side(S, p) < 0 && S.H[i].k && M.H.every((z, j) => z[2] < 0 || S.H[j].k)) add(400 + i, q, d(q) - 200); }); }
      else {
        M.V.forEach((q, i) => { const o = S.St[i]; if (o.fr > 0) { add(100 + i, q, d(q) - 120); return; } if (!o.n) return; const e = Math.max(0, need(S, o) - o.t - d(q) / 280), late = o.t - need(S, o) > SAFE[S.v] * 0.4; add(100 + i, q, d(q) + e * 190 + (o.n < want && !late ? 230 : 0) - (late ? 250 : 0)); });
        const room = S.St.reduce((a, o) => a + (o.fr > 0 ? 0 : Math.max(0, want - o.n)), 0) - S.P.filter(q => q.cr > 0 && q.cr < 10).length; p.tr = p.tr || 0; M.B.forEach((q, i) => { if (i === p.tr % M.B.length) { if (mySide(S, p, q[0])) J.push({ j: 300, q, w: d(q) * 0.7 + (room > 0 ? 60 : 420) }); } });
        if (M.H) M.H.forEach((q, i) => { if (S.H[i].k && side(S, p) === q[2]) add(400 + i, q, d(q) - 160); else if (side(S, p) === q[2] && q[2] > 0) add(400 + i, q, d(q) + 500); });
      }
      J.sort((a, b) => a.w - b.w); const b = J[0]; if (!b) return; if (b.j === 300 && p.jb !== 300) p.tr += 1 + Math.floor(Math.random() * 4); p.jb = b.j; aimBot(p, b.q[0], b.q[1]);
    },
    bg(c, S, R) {
      const V = Party.V, M = MAP[S.v], F = [['#fff3dc', '#f7dfb5', '#e0703a'], ['#ffe2cf', '#f6bfa0', '#b8402a'], ['#e2f3ff', '#bfe0f5', '#2f7fb5'], ['#e9f6d8', '#cbe6aa', '#5a8f3a'], ['#efe6ff', '#d6c6f2', '#6f52a8']][S.v];
      c.fillStyle = F[0]; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); c.fillStyle = F[1]; for (let y = 120, j = 0; y < V.y1; y += 60, j++) for (let x = Math.floor(V.x0 / 60) - 1; x * 60 < V.x1; x++) if ((x + j) % 2 === 0) c.fillRect(x * 60, y, 60, 60);
      c.fillStyle = F[2]; c.fillRect(V.x0, V.y0, V.x1 - V.x0, 112 - V.y0); c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 40; i++) c.fillRect(V.x0 + i * 46, V.y0, 23, 112 - V.y0); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(V.x0, 112, V.x1 - V.x0, 8);
      for (const [x, y] of M.C) { oval(c, x, y, 150, 96, 'rgba(255,255,255,.35)'); }
      if (S.v === 4) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(574, 112, 66, 800); for (let y = 112, j = 0; y < V.y1; y += 24, j++) { c.fillStyle = j % 2 ? '#c98a78' : '#d79a88'; c.fillRect(574, y, 52, 22); c.fillStyle = 'rgba(90,40,30,.3)'; c.fillRect(j % 2 ? 598 : 586, y, 3, 22); } }
      M.B.forEach(([x, y, k]) => { oval(c, x, y + 30, 44, 12, 'rgba(0,0,0,.2)'); c.fillStyle = '#b97f48'; rr(c, x - 40, y - 12, 80, 46, 8); c.fill(); for (const [a, b] of [[-18, -16], [18, -16], [0, -26]]) emo(c, ING[k], x + a, y + b, 38); c.fillStyle = '#d9a066'; rr(c, x - 42, y, 84, 34, 8); c.fill(); c.strokeStyle = 'rgba(120,70,30,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 38, y + 17); c.lineTo(x + 38, y + 17); c.stroke(); });
      M.V.forEach(([x, y]) => { oval(c, x, y + 34, 54, 14, 'rgba(0,0,0,.2)'); c.fillStyle = '#8d96a3'; rr(c, x - 48, y - 30, 96, 68, 12); c.fill(); c.fillStyle = '#e9edf2'; rr(c, x - 48, y - 34, 96, 54, 12); c.fill(); for (const s of [-1, 0, 1]) dot(c, x + s * 22, y + 29, 5, s ? '#5b6470' : S.v === 1 ? '#ff5a3a' : '#ffb03a'); });
    },
    draw(c, S, now, me) {
      const M = MAP[S.v], L = [], plate = (d, x, y, s = 1) => { const n = big(d), z = (30 + n * 9) * s; oval(c, x, y + z * 0.36, z * 0.72, z * 0.24, '#c9d2de'); oval(c, x, y + z * 0.31, z * 0.7, z * 0.22, '#fff'); emo(c, DISH[mask(d)], x, y, z); if (n > 2) for (let k = 0; k < 2; k++) emo(c, '✨', x + (k ? z * 0.62 : -z * 0.62), y - 10 - Math.sin(now / 160 + k * 2) * 7, 18); };
      const ring = (x, y, r, f, col) => { c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(f, 0.001, 1)); c.stroke(); };
      M.V.forEach(([x, y], i) => L.push({ y: y + 10, f: () => {
        const o = S.St[i], e = need(S, o), gone = Party.hid(S, 's' + i), n = gone ? 0 : o.n, ok = n && ready(S, o), late = ok ? (o.t - e) / SAFE[S.v] : 0, hot = n && !ok, sh = hot ? Math.sin(now / 45 + i) * 1.6 : 0;
        if (n) for (let k = 0; k < 5; k++) { const h = (S.v === 1 ? 22 : 13) + Math.sin(now / 60 + k * 2) * 5; c.fillStyle = k % 2 ? '#ffd23f' : '#ff7a2f'; c.beginPath(); c.ellipse(x - 28 + k * 14, y + 8 - h * 0.3, 6, h, 0, 0, TAU); c.fill(); }
        c.strokeStyle = '#4a3a34'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 34, y - 12 + sh); c.lineTo(x + 62, y - 22 + sh); c.stroke(); oval(c, x, y - 8 + sh, 42, 20, '#2e3238'); oval(c, x, y - 11 + sh, 36, 15, '#4b525c');
        if (o.fr > 0) { for (let k = 0; k < 3; k++) emo(c, '🔥', x + (k - 1) * 24, y - 26 - (k === 1 ? 14 : 0) + Math.sin(now / 70 + k * 2) * 4, 30 + 26 * o.fr); emo(c, '💨', x + 30, y - 78 + Math.sin(now / 200) * 6, 30); if (Math.sin(now / 90) > -0.3) emo(c, '🧯', x - 46, y - 66, 34); return; }
        if (S.ad && S.ad.i === i && o.n === S.ad.n && S.t - S.ad.t < 0.6 && !gone) emo(c, ING[S.ad.k], x, y - 18, 28); if (!n) return;
        if (ok) { const hop = Math.abs(Math.sin(now / 170)) * 9, w = late > 0.5 && Math.sin(now / 55) > 0; dot(c, x, y - 26, 44, w ? 'rgba(255,70,50,.55)' : 'rgba(255,235,120,.6)'); plate(food(o), x, y - 26 - hop, 1.05); if (late > 0.5) { emo(c, '💨', x + 34, y - 70 + Math.sin(now / 90) * 5, 30); emo(c, '❗', x - 36, y - 74, 38); } }
        else { let k = 0; for (let b = 0; b < 5; b++) if (Math.floor(o.m / 2 ** b) % 2) { emo(c, ING[b + 1], x + (k - 0.5) * 22 * (o.n > 1 ? 1 : 0), y - 20 + sh - (k % 2) * 4 - Math.abs(Math.sin(now / 120 + k * 2)) * 6, 30); k++; } ring(x, y - 72, 16, o.t / e, '#ffb03a'); }
        if (n < 3) for (let k = 0; k < 3; k++) dot(c, x - 16 + k * 16, y + 13, 5.5, k < n ? '#ff8a3d' : '#b9c1cc');
      } }));
      M.C.forEach(([x, y], i) => { const o = S.C[i], s = S.v === 3 ? 1.55 : 1; if (o.k !== o.pk) { o.pk = o.k; o.at = now; } L.push({ y: y + 6, f: () => {
        const dir = x < 600 ? -1 : 1, u = clamp((now - (o.at || 0)) / 450, 0, 1), top = S.v === 4 && y < 300, X = x + (top ? 0 : dir * (1 - u) * 130), Y = y - 22 - (top ? (1 - u) * 90 : 0), fed = o.e > 0 || Party.hid(S, 'c' + i);
        if (o.k) { const a = o.k % 50 - 1, f = o.w / (WAIT[S.v] * (o.k > 50 ? 1.5 : 1)), cross = f < 0.3 && !fed, hop = fed ? Math.abs(Math.sin(now / 90)) * 12 : cross ? Math.sin(now / 40) * 2 : Math.sin(now / 260 + i) * 3; oval(c, X, y + 24, 34 * s, 10, 'rgba(0,0,0,.2)'); if (o.k > 50) dot(c, X, Y - 8, 50 * s, 'rgba(255,220,80,.55)'); emo(c, (S.v === 3 ? BIG : AN)[a], X + (cross ? hop : 0), Y - (S.v === 3 ? 22 : 8) - (cross ? 0 : hop), 66 * s); if (o.k > 50) emo(c, '👑', X, Y - 48 * s - hop, 38); if (cross) emo(c, '💢', X + 30 * s, Y - 38 * s, 30); }
        c.fillStyle = '#c98a4a'; rr(c, x - 46 * s, y + 10, 92 * s, 32, 10); c.fill(); c.fillStyle = '#f3c88b'; rr(c, x - 48 * s, y + 4, 96 * s, 24, 10); c.fill(); oval(c, x, y + 15, 24 * s, 8, '#fff');
        if (!o.k) return; if (fed) { if (o.d) plate(o.d, x, y + 2, 0.9); emo(c, '💕', x + 36 * s, y - 54 * s - Math.sin(now / 120) * 5, 32); return; }
        const f = clamp(o.w / (WAIT[S.v] * (o.k > 50 ? 1.5 : 1)), 0, 1), bx = x - dir * 62 * s, by = y - 40; if (top) { rr(c, x - 36, y + 46, 72, 12, 6); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill(); rr(c, x - 36, y + 46, Math.max(12, 72 * f), 12, 6); } else { rr(c, bx - 6, y - 34, 12, 68, 6); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill(); rr(c, bx - 6, y - 34 + 68 * (1 - f), 12, Math.max(12, 68 * f) - (68 * f < 12 ? 12 - 68 * f : 0), 6); } c.fillStyle = f > 0.55 ? '#4fc463' : f > 0.3 ? '#ffc21f' : '#ff5a4a'; c.fill();
      } }); });
      if (M.H) M.H.forEach(([x, y, w], i) => L.push({ y: y + 14, f: () => {
        c.fillStyle = '#6b4636'; rr(c, x - 40, y - 46, 80, 84, 10); c.fill(); c.fillStyle = w > 0 ? '#bdf0b0' : '#ffd9a0'; rr(c, x - 33, y - 39, 66, 66, 7); c.fill(); for (let k = 0; k < 3; k++) { const u = (now / 900 + k / 3) % 1, X = x + w * (-26 + u * 52); c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = w > 0 ? '#3fa84f' : '#f08a2a'; c.beginPath(); c.moveTo(X - w * 7, y - 33); c.lineTo(X + w * 7, y - 25); c.lineTo(X - w * 7, y - 17); c.fill(); c.globalAlpha = 1; } c.fillStyle = '#e8b98a'; rr(c, x - 46, y + 14, 92, 18, 8); c.fill();
        const k = S.H[i].k; if (!k || Party.hid(S, 'h' + i)) return; if (k < 10) emo(c, ING[k], x, y + 2, 38); else plate(k, x, y, 0.85);
      } }));
      for (const p of S.P) L.push({ y: p.y, f: () => { kid(c, p, p.x, p.y, { me: p === me, arms: p.cr ? 'up' : 0, noArrow: 1 }); const z = p.cr ? 1 : 0; if (z) { if (p.cr < 10) emo(c, ING[p.cr], p.x, p.y - 98, 40); else plate(p.cr, p.x, p.y - 102, 0.95); } if (p === me) Party.arrow(c, p, p.x, p.y - 104 - z * 36); } });
      L.sort((a, b) => a.y - b.y).forEach(o => o.f());
      const f = clamp(S.sc / S.nd, 0, 1); rr(c, 330, 76, 540, 24, 12); c.fillStyle = 'rgba(0,0,0,.3)'; c.fill(); if (f > 0) { rr(c, 330, 76, Math.max(24, 540 * f), 24, 12); c.fillStyle = '#ff7fa8'; c.fill(); } emo(c, '💕', 330 + 540 * f, 86, 44); emo(c, '🎉', 900, 84, 42);
    },
  };
})());
