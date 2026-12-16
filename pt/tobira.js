// 🚪 どきどき とびら: すきな とびらの まえに たって まつ。ひらいたら 🍬 💰 …か 👻！ 💰 は おなじ とびらの ひとで わけっこ
// なかみも いれかえも はじめに ぜんぶ きめて じかんで うごかすので、どの がめんでも おなじ しゅんかんに ひらく
// さいごの 1かいは きんの とびら（てんが 2ばい）
// 0 👻 の めが ちらっと ひかる / 1 なかみを みせてから とびらが いれかわる / 2 はやく たくさん いれかわる
// 3 まるみえ: なかみは ずっと みえる。でも おなじ とびらの ひとで わけっこ（💰 に あつまると すこしずつ）
// 4 おばけ やしき: 👻 が 2つ。💰 は 10てん
Party.add((() => {
  const { TAU, clamp, walk, sep, box, kid, emo, dot, oval, rr, Art, aimBot } = Party;
  const DY = 330, VAL = [-3, 2, 3, 6], EM = ['👻', '🍬', '🍭', '💰'];
  // いちラウンドの じかん: みせる → いれかえ → えらぶ → ひらく（LT）→ おわり（LEN）
  const TM = [{ show: 0, sw: 0, n: 0, LT: 5.2, LEN: 7.8 }, { show: 2, sw: 0.95, n: 3, LT: 8.2, LEN: 10.8 }, { show: 1.8, sw: 0.7, n: 5, LT: 8.4, LEN: 11 }, { show: 0, sw: 0, n: 0, LT: 5.8, LEN: 8.4 }, { show: 2.2, sw: 0.9, n: 4, LT: 9, LEN: 11.6 }], V3 = [0, 4, 6, 9];
  const sx = (S, k) => 600 + (k - (S.nd - 1) / 2) * (S.nd > 4 ? 205 : 235), cur = (S, t) => { const q = TM[S.v], r = Math.floor(t / q.LEN); return { r, u: t - r * q.LEN, q }; };
  // とびら d が いま どこに いるか（x と てまえに でる ぶん）
  const where = (S, r, d, u) => { const q = TM[S.v], R = S.R[r]; let pos = d, x = sx(S, d), z = 0; for (let j = 0; j < q.n; j++) { const [a, b] = R.sw[j], k = (u - q.show - 0.15 - j * q.sw) / (q.sw * 0.9); if (k <= 0) break; if (pos !== a && pos !== b) continue; const to = pos === a ? b : a, e = k >= 1 ? 1 : k * k * (3 - 2 * k); x = sx(S, pos) + (sx(S, to) - sx(S, pos)) * e; z = k < 1 ? Math.sin(e * Math.PI) * (pos === a ? 1 : -1) : 0; if (k < 1) return { x, z, pos: to }; pos = to; } return { x: sx(S, pos), z: 0, pos }; };
  return {
    emoji: '🚪', hint: 'drag', time: 62, lv: 5, goal: 18, where, cur, pl: 'x~ y~ st-50 gt gn', lead: 2,
    init(S) {
      S.v = S.r % 5; S.nd = S.n > 4 ? 5 : 4; const N = Math.floor(60 / TM[S.v].LEN); S.R = []; for (let r = 0; r < N; r++) { const C = S.v === 3 ? (S.nd > 4 ? [1, 1, 2, 2, 3] : [1, 1, 2, 3]) : S.v === 4 ? (S.nd > 4 ? [0, 0, 0, 2, 3] : [0, 0, 2, 3]) : S.nd > 4 ? [0, 0, 1, 2, 3] : [0, 1, 2, 3]; for (let i = C.length - 1; i > 0; i--) { const j = Math.floor(S.rng() * (i + 1)); [C[i], C[j]] = [C[j], C[i]]; } const sw = []; let last = -1; for (let j = 0; j < TM[S.v].n; j++) { let a, b, g = 0; do { a = Math.floor(S.rng() * S.nd); b = Math.floor(S.rng() * S.nd); } while (g++ < 50 && (a === b || a * 10 + b === last || b * 10 + a === last)); last = a * 10 + b; sw.push([a, b]); } S.R.push({ C, sw }); }
      S.LT = -1; S.P.forEach((p, i) => { p.x = 600 + (i - (S.n - 1) / 2) * 190; p.y = 590; p.vx = p.vy = 0; p.st = 0; p.gt = 0; p.gn = 0; });
    },
    go(S, p, dt) { walk(p, dt, 330 * (p.cpu ? 0.85 + S.skill * 0.15 : 1)); box(p, 60, 420, 1140, 664); },
    own: { fix: { x: 4, y: 4 }, on: (S, p) => !(p.st > 0), init(S, M) { M.vx = M.vy = 0; }, step(S, M, dt) { Party.G.go(S, M, dt); } },
    pick(S, r, x) { let b = 0, bd = 9999; for (let d = 0; d < S.nd; d++) { const q = Math.abs(where(S, r, d, 99).x - x); if (q < bd) { bd = q; b = d; } } return b; },
    step(S, dt) {
      const { r, u, q } = cur(S, S.t); for (const p of S.P) { if (p.st > 0) { p.st -= dt; p.go = 0; } else this.go(S, p, dt); } sep(S.P, 22); if (r >= S.R.length) { S.done = true; return; }
      if (u >= q.LT && S.LT < r) {
        S.LT = r; const T = S.P.map(p => this.pick(S, r, p.x)); S.P.forEach((p, i) => { const k = S.R[r].C[T[i]], n = T.filter(d => d === T[i]).length, x2 = r === S.R.length - 1 ? 2 : 1, v = x2 * (S.v === 3 ? Math.max(1, Math.ceil(V3[k] / n)) : k === 3 ? Math.max(2, Math.ceil((S.v === 4 ? 10 : VAL[3]) / n)) : VAL[k]); p.gt = v; p.gn = (p.gn + 1) % 100; p.score = Math.max(0, p.score + v); if (k) S.ev('coin', p.x, p.y - 60, p.i + 1); else { p.st = 1.3; S.ev('bad', p.x, p.y - 60); } });
        for (let d = 0; d < S.nd; d++) if (S.R[r].C[d] === 0 && T.includes(d)) S.ev('boom', where(S, r, d, 99).x, DY); if (T.some(d => S.R[r].C[d] === 3)) S.ev('star', where(S, r, S.R[r].C.indexOf(3), 99).x, DY - 40); S.ev('whoosh', 600, DY);
      }
    },
    bot(S, p, dt) {
      const { r, u, q } = cur(S, S.t); if (r >= S.R.length || u > q.LT) return;
      if (S.v === 3) { p.th = (p.th || 0) - dt; if (p.th > 0) return; p.th = 0.5 + Math.random() * (1.5 - S.skill); const C = S.R[r].C, w = C.map((k, d) => [V3[k] / (1 + S.P.filter(o => o !== p && this.pick(S, r, o.x) === d).length) + Math.random() * 3 * (1.2 - S.skill), d]).sort((a, b) => b[0] - a[0])[0]; if (p.hk !== r) { p.hk = r; p.hm = Math.random() < 0.38; } p.bd = p.hm ? C.indexOf(3) : w[1]; aimBot(p, where(S, r, p.bd, 99).x + (p.i - 2) * 18, 460 + p.i * 22); return; }
      if (p.br !== r) { p.br = r; p.bt = q.show + q.n * q.sw + 0.2 + Math.random() * (2.4 - S.skill); p.bd = -1; } if (p.bd < 0 && u > p.bt) { const C = S.R[r].C, know = Math.random() < (S.v === 0 ? 0.2 : S.v === 1 ? 0.35 : S.v === 4 ? 0.3 : 0.2) + S.skill * 0.5, L = C.map((k, d) => d).filter(d => !know || C[d] > 0); p.bd = know && Math.random() < S.skill * 0.6 ? C.indexOf(3) : L[Math.floor(Math.random() * L.length)]; p.bo = (Math.random() - 0.5) * 70; p.by = 450 + Math.random() * 90; }
      if (p.bd >= 0) aimBot(p, where(S, r, p.bd, 99).x + p.bo, p.by); else if (S.v && u > q.show) { const w = where(S, r, p.i % S.nd, u); aimBot(p, w.x, 540); }
    },
    bg(c, S, R) {
      const V = Party.V, q = [['#8a6ad0', '#6a4ab0', '#7a58c0'], ['#e08a5a', '#b8643a', '#cc7448'], ['#3f6fa8', '#2a4f80', '#356094'], ['#4fa88a', '#347a62', '#459a7e'], ['#4a3a6a', '#2f2348', '#41325e']][S.v]; c.fillStyle = q[0]; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? q[2] : q[0]; c.fillRect(V.x0 + i * 60, V.y0, 60, 420 - V.y0); } c.fillStyle = '#fff3d6'; c.fillRect(V.x0, 398, V.x1 - V.x0, 14); c.fillStyle = q[1]; c.fillRect(V.x0, 412, V.x1 - V.x0, 8);
      c.fillStyle = '#d9a066'; c.fillRect(V.x0, 420, V.x1 - V.x0, 400); c.strokeStyle = 'rgba(120,70,30,.28)'; c.lineWidth = 3; for (let y = 452; y < V.y1; y += 40) { c.beginPath(); c.moveTo(V.x0, y); c.lineTo(V.x1, y); c.stroke(); } oval(c, 600, 560, 560, 92, 'rgba(200,50,90,.5)'); oval(c, 600, 560, 525, 76, 'rgba(235,90,120,.55)'); for (let i = 0; i < 7; i++) { const x = 70 + i * 177; dot(c, x, 118, 26, 'rgba(255,230,140,.25)'); emo(c, '🕯️', x, 112, 40); }
    },
    draw(c, S, now, me) {
      const T = S.ph === 'intro' ? 0 : S.t; let { r, u, q } = cur(S, T); if (r >= S.R.length) { r = S.R.length - 1; u = q.LEN; } if (S.ph === 'intro') u = 0; const R = S.R[r], op = u >= q.LT ? clamp((u - q.LT) * 5, 0, 1) * clamp((q.LEN - u) * 5, 0, 1) : u < q.show ? clamp((q.show - u) * 5, 0, 1) : 0, pick = me && u < q.LT && u > q.show + q.n * q.sw ? this.pick(S, r, me.x) : -1;
      const W = R.C.map((k, d) => ({ k, d, ...where(S, r, d, u) })).sort((a, b) => a.z - b.z); for (const o of W) {
        const s = 1 + o.z * 0.12, x = o.x, y = DY + 84 + o.z * 26; c.save(); c.translate(x, y); c.scale(s, s); oval(c, 0, 4, 92, 14, 'rgba(0,0,0,.28)'); c.fillStyle = '#6b3f22'; rr(c, -82, -232, 164, 236, [70, 70, 6, 6]); c.fill(); c.fillStyle = r === S.R.length - 1 && Math.sin(now / 120) > -0.3 ? '#fff6a0' : pick === o.d ? '#ffe27a' : '#f2c14a'; rr(c, -76, -226, 152, 230, [66, 66, 4, 4]); c.fill(); c.save(); rr(c, -64, -214, 128, 216, [56, 56, 2, 2]); c.clip(); c.fillStyle = o.k === 0 ? '#1c1238' : o.k === 3 ? '#fff0b0' : '#ffd9ea'; c.fillRect(-70, -220, 140, 226);
        if (op > 0.02) { if (o.k) for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(0, -100); const a = i / 10 * TAU + now / 900; c.lineTo(Math.cos(a) * 200, -100 + Math.sin(a) * 200); c.lineTo(Math.cos(a + 0.3) * 200, -100 + Math.sin(a + 0.3) * 200); c.fill(); } emo(c, EM[o.k], 0, -96 + Math.sin(now / 130) * 6, o.k === 3 ? 112 : 96, o.k ? Math.sin(now / 200) * 0.1 : 0); }
        const w = 128 * (1 - op * 0.86); c.fillStyle = ['#a8623a', '#c97a48', '#8a5a9a', '#5f9f6a', '#5a4a7a'][S.v]; c.fillRect(-64, -214, w, 218); c.fillStyle = 'rgba(0,0,0,.14)'; if (w > 40) { rr(c, -64 + w * 0.14, -120, w * 0.72, 104, 8); c.fill(); } c.restore(); if (op < 0.5) { const wx = -64 + w / 2; dot(c, wx, -158, 27 * (w / 128), '#4a2c18'); dot(c, wx, -158, 22 * (w / 128), '#2a1c4a'); if (S.v === 3) { dot(c, wx, -150, 46 * (w / 128), '#fff6d8'); emo(c, EM[o.k], wx, -150, 64); for (let i = 0, n = V3[o.k]; i < n; i++) dot(c, wx + (i % 5 - (Math.min(5, n) - 1) / 2) * 15, -84 + Math.floor(i / 5) * 15, 6, '#ffe27a'); } const pk = S.v === 0 && S.ph === 'play' && ((u > 1.3 && u < 2) || (u > 3.3 && u < 3.8)); if (pk && o.k === 0) { for (const e of [-8, 8]) { dot(c, wx + e, -158, 6.5, '#fff46a'); dot(c, wx + e + 1, -157, 3, '#c22f2f'); } } else if (pk && o.k === 3) emo(c, '✨', wx, -158, 34); dot(c, -64 + w * 0.86, -98, 8, '#ffe27a'); } if (op > 0.5 && o.k === 0 && u >= q.LT) emo(c, '👻', Math.sin(now / 70) * 14, -70 + Math.sin(now / 110) * 10, 150); c.restore();
      }
      if (r === S.R.length - 1 && u < q.LT) for (const x of [90, 1110]) emo(c, '👑', x, 210 + Math.sin(now / 160) * 8, 70);
      if (pick >= 0) { const w = W.find(o => o.d === pick); emo(c, '👇', w.x, DY - 176 + Math.sin(now / 130) * 7, 46); } if (u > q.show && u < q.LT && S.ph === 'play') { const left = q.LT - u, n = Math.ceil(left); if (left < 3) { const z = 1 + (left % 1) * 0.35; for (let i = 0; i < 3; i++) dot(c, 600 + (i - 1) * 46, 92, i < n ? 15 * (i === n - 1 ? z : 1) : 9, i < n ? '#ffe27a' : 'rgba(255,255,255,.35)'); } }
      S.P.slice().sort((a, b) => a.y - b.y).forEach(p => {
        const hap = u >= q.LT && p.gt > 0 && S.LTv !== 0; kid(c, p, p.x, p.y, { me: p === me, dizzy: p.st > 0, arms: hap || p.st > 0 ? 'up' : 0, z: hap ? Math.abs(Math.sin(now / 110 + p.i)) * 20 : 0 }); if (p.gn !== p.g0) { if (p.g0 !== undefined) p.gz = now; p.g0 = p.gn; } if (p.gz && now - p.gz < 1700) { const v = (now - p.gz) / 1700, n = Math.min(6, Math.abs(p.gt)), a = v > 0.8 ? (1 - v) * 5 : 1; c.globalAlpha = a; if (p.gt > 0) for (let k = 0; k < n; k++) emo(c, '⭐', p.x + (k - (n - 1) / 2) * 23, p.y - 112 - Math.min(1, v * 6) * 18 - Math.abs(Math.sin(v * 9 + k)) * 8, 25); else emo(c, '💦', p.x, p.y - 124, 44); c.globalAlpha = 1; }
      });
    },
  };
})());
