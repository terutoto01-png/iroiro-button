// ミニゲームしゅう（パーティ）の どだい。ゲームは pt/*.js が Party.add({...}) で はいる。
// ・せかいは 1200×700（がめんに おさめる。たてながの がめんでは 90ど まわす）
// ・あそぶ ひとは 4にん から 6にん。たりない ぶんは どうぶつの CPU
// ・家族部屋: 子（ko）の がめんが ぜんぶ けいさんして、すうじだけ 1びょうに 12かい くばる。ほかの ひとは ゆびの いちを おくる
// ・ながれ: intro（かぞえる）→ play → end → result（ひょうしょうだい）→ ⭐ 3つで cup（🏆）
//
// ゲームの かたち:
//   emoji, hint: 'drag'|'tap'|'lr'|'flick', time（びょう）, coop, hearts, goal（てんすうの めやす）
//   lv: ステージの かず（S.r % lv。ないときは 3）
//   pl:  プレイヤーの おくる もの  'x~ y~ a@100 st'（~ なめらかに / @ かくど / うしろの すうじは ばいりつ）
//   net: S の おくる もの / lists: { なまえ: 'id x~ y~ k' }
//   init(S) … S.rnd だけを つかう（なかまの がめんでも おなじに なる）/ step(S,dt)・bot(S,p,dt)・tap(S,p,x,y,tt)・flick(S,p,x0,y0,x1,y1,びょう) … 子だけ
//   bg(c,S,R) … 1かいだけ かく / draw(c,S,now,me) / anim(S,dt) … どの がめんでも
const Party = (() => {
  const W = 1200, H = 700, TAU = Math.PI * 2;
  const COL = ['#ff5a5a', '#3f8cff', '#ffc21f', '#3fbf5a', '#b06bff', '#ff8a3d'];
  const DARK = ['#c22f2f', '#1f5cc2', '#c98f00', '#23873b', '#7a3cc7', '#c25a14'];
  const AVS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🦊', '🐧', '🐷', '🐥', '🦁', '🐨', '🧒'];
  const PH = ['intro', 'play', 'end', 'result', 'cup', 'wheel'];
  const INTRO = 3.2, GOAL = 3, MEDLEY = 5;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, k) => a + (b - a) * k;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hash = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 4999; return h + 1; };
  const mulberry = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const list = [];
  let G = null, S = null, medley = false, auto = false;
  let cv, ctx, dpr = 1, SW = 0, SH = 0, SK = 1, SX = 0, SY = 0, ROT = false, V = { x0: 0, y0: 0, x1: W, y1: H };
  let minN = 4, role = 'solo', myId = 'me', myAv = '🐶', skill = 0.3;
  let bg = null, bgKey = '';
  let fx = [], conf = [], shake = 0, muteFx = false;

  // ---- がめん ----
  function layout() {
    dpr = fitCanvas(cv, ctx); SW = innerWidth; SH = innerHeight; ROT = SH > SW * 1.15;
    const a = ROT ? SH : SW, b = ROT ? SW : SH;
    SK = Math.min(a / W, b / H); SX = (SW - (ROT ? H : W) * SK) / 2; SY = (SH - (ROT ? W : H) * SK) / 2;
    const mx = (a - W * SK) / 2 / SK, my = (b - H * SK) / 2 / SK;
    V = { x0: -mx - 2, y0: -my - 2, x1: W + mx + 2, y1: H + my + 2 }; bgKey = '';
  }
  const tf = (c, d) => ROT ? c.setTransform(0, d * SK, -d * SK, 0, d * (SX + H * SK), d * SY) : c.setTransform(d * SK, 0, 0, d * SK, d * SX, d * SY);
  const toWorld = (e) => ROT ? [(e.clientY - SY) / SK, H - (e.clientX - SX) / SK] : [(e.clientX - SX) / SK, (e.clientY - SY) / SK];

  // ---- あそぶ ひと ----
  const humans = () => {
    if (role === 'solo') return [{ id: 'me', av: myAv }];
    const R = Multi.roleInfo || {}, all = [R.me, ...(R.mates || [])].filter(Boolean), k = R.ko && R.ko.id;
    return all.sort((a, b) => a.id === k ? -1 : b.id === k ? 1 : a.id < b.id ? -1 : 1).slice(0, 6);
  };
  const newP = (i, o) => ({ i, c: COL[i], d: DARK[i], id: '', h: 0, cpu: 1, av: '🐻', stars: 0, score: 0, rank: 0, x: W / 2, y: H / 2, wk: 0, mv: 0, face: 1, in: { x: W / 2, y: H / 2, d: 0 }, ...o });
  function roster(old) { // あたらしい ラウンドの かおぶれ
    const hs = humans(), n = Math.max(minN, hs.length), P = [];
    const keep = new Map((old || []).filter(p => p.h).map(p => [p.h, p]));
    hs.forEach((h, i) => { const o = keep.get(hash(h.id)); P.push(newP(i, { id: h.id, h: hash(h.id), cpu: 0, av: h.av, stars: o ? o.stars : 0 })); });
    const cpus = (old || []).filter(p => p.cpu), used = new Set(P.map(p => p.av));
    while (P.length < n) {
      const o = cpus.shift(); let av = o && !used.has(o.av) ? o.av : null;
      if (!av) { const free = AVS.slice(0, 12).filter(a => !used.has(a)); av = free[Math.floor(Math.random() * free.length)]; }
      used.add(av); P.push(newP(P.length, { av, stars: o ? o.stars : 0 }));
    }
    return P;
  }
  function syncHumans() { // とちゅうで きた ひとは CPU と かわる。いなく なったら CPU に なる
    if (!S || !S.host) return;
    const hs = humans();
    for (const p of S.P) if (!p.cpu && !hs.some(h => h.id === p.id)) { p.cpu = 1; p.id = ''; p.h = 0; }
    for (const h of hs) if (!S.P.some(p => p.id === h.id)) { const p = S.P.find(q => q.cpu); if (p) { p.cpu = 0; p.id = h.id; p.h = hash(h.id); p.av = h.av; p.in = { x: p.x, y: p.y, d: 0 }; p.inN = undefined; } }
    for (const p of S.P) if (p.cpu && S.P.some(q => q !== p && q.av === p.av)) { const f = AVS.slice(0, 12).filter(a => !S.P.some(q => q.av === a)); p.av = f[Math.floor(Math.random() * f.length)]; } // おなじ かおの CPU は きがえる
  }
  const mine = () => role === 'solo' ? 'me' : myId;
  const me = () => S && (S.host ? S.P.find(p => p.id === mine()) : S.P.find(p => p.h && p.h === hash(myId)));

  // ---- ラウンド ----
  function makeState(gi, r, seed, P, host) {
    G = list[gi]; fx = [];
    const s = { gi, r, seed, P, n: P.length, host, ph: 'intro', pt: 0, t: 0, win: 0, done: false, skill, uidN: 0, rng: mulberry(seed * 7919 + r) };
    s.uid = () => (s.uidN = s.uidN % 4000 + 1);
    s.rnd = (a, b) => a + s.rng() * (b - a);
    s.ev = (k, x, y, v = 0) => event(k, x, y, v);
    for (const p of P) { p.hp = G.hearts || 0; p.out = 0; }
    S = s; G.init(s); bgKey = '';
    for (const p of P) { p._x = p.x; p._y = p.y; p.in.x = p.x; p.in.y = p.y; }
  }
  function newRound(gi, r) {
    const old = S ? S.P : [], mn = S ? S.mn || 0 : 0, ez = S ? S.ease || 0 : 0;
    preEase = ez; makeState(gi, r, 1 + Math.floor(Math.random() * 4900), roster(old), true); S.mn = mn; S.ease = ez;
  }
  let preEase = 0;
  function finish() {
    S.ph = 'end'; S.pt = 0;
    if (G.coop) { for (const p of S.P) p.rank = S.win ? 1 : 2; S.ease = S.win ? 0 : (S.ease || 0) + 1; }
    else {
      const val = G.value ? (p) => G.value(S, p) : (p) => p.score;
      for (const p of S.P) p.rank = 1 + S.P.filter(q => val(q) > val(p) + 1e-6).length;
      // ひとりの ときは じょうずさに あわせて CPU が すこし つよく・よわく なる
      const m = me(); if (m && role === 'solo' && !auto) { skill = clamp(skill + (m.rank === 1 ? 0.07 : m.rank >= 3 ? -0.08 : 0), 0.12, 0.9); try { localStorage.setItem('pt-skill', skill.toFixed(2)); } catch (e) {} }
    }
    event('whistle', W / 2, H / 2, 0);
  }
  function stepHost(dt) {
    S.pt += dt;
    if (S.ph === 'intro') { if (S.pt >= INTRO) { S.ph = 'play'; S.pt = 0; event('go', W / 2, H / 2, 0); } }
    else if (S.ph === 'play') {
      S.t += dt; S.skill = skill;
      for (const p of S.P) if (p.cpu || (auto && p.id === mine())) G.bot(S, p, dt);
      G.step(S, dt);
      if (S.done || S.t >= G.time) finish();
    } else if (S.ph === 'end') {
      if (S.pt > 1.1) {
        S.ph = 'result'; S.pt = 0; const ok = !G.coop || S.win;
        for (const p of S.P) if (ok && p.rank === 1) p.stars += medley ? 2 : 1; else if (medley && p.rank === 2 && ok) p.stars += 1;
        event(ok ? 'fan' : 'aww', W / 2, H / 2, 0);
      }
    } else if (S.ph === 'result') {
      if (S.pt > 4.4) {
        const last = medley ? (S.mn || 0) + 1 >= MEDLEY : S.P.some(p => p.stars >= GOAL);
        if (last) { S.ph = 'cup'; S.pt = 0; event('cup', W / 2, H / 2, 0); }
        else if (medley) wheel(); else newRound(S.gi, S.win || !G.coop ? S.r + 1 : S.r);
      }
    } else if (S.ph === 'cup') {
      if (S.pt > 6.5) { for (const p of S.P) p.stars = 0; S.mn = -1; if (medley) wheel(); else newRound(S.gi, S.r + 1); }
    } else if (S.ph === 'wheel') { if (S.pt > 3.8) newRound(S.next, Math.floor(Math.random() * (list[S.next].lv || 3))); }
  }
  let recent = [];
  function wheel() {
    S.mn = (S.mn || 0) + 1; const c = list.map((g, i) => i).filter(i => !recent.includes(i));
    S.next = c[Math.floor(Math.random() * c.length)]; recent.push(S.next); if (recent.length > list.length - 6) recent.shift();
    S.ph = 'wheel'; S.pt = 0;
  }

  // ---- つうしん ----
  const specs = new Map();
  function spec(str) {
    if (!str) return []; let r = specs.get(str);
    if (!r) { r = str.trim().split(/\s+/).map(t => { const q = t.match(/^([A-Za-z]+)([~@*+-]?)(\d*)$/); if (!q) throw new Error('spec ' + t); return { f: q[1], m: q[2], s: +(q[3] || 1) }; }); specs.set(str, r); }
    return r;
  }
  function pack() {
    const v = [], put = (x) => v.push(clamp(Math.round(+x || 0), -5000, 4999) + 5000);
    const obj = (o, sp) => { for (const q of sp) put(+o[q.f] * q.s); };
    [S.gi, S.r, S.seed, PH.indexOf(S.ph), S.pt * 100, S.t * 50, S.win, S.n, S.mn || 0, S.next || 0, medley ? 1 : 0, preEase].forEach(put);
    for (const p of S.P) { [p.h, AVS.indexOf(p.av), p.stars, p.score, p.rank, p.cpu, p.hp, p.out].forEach(put); obj(p, spec(G.pl)); }
    obj(S, spec(G.net));
    for (const k in G.lists || {}) { const L = S[k]; put(L.length); for (const o of L) obj(o, spec(G.lists[k])); }
    return v;
  }
  let seq = 0, snapT = 0;
  function sendSnap() {
    const v = pack(), nums = []; for (let i = 0; i < v.length; i += 2) nums.push((v[i] * 10000 + (v[i + 1] === undefined ? 5000 : v[i + 1])) / 1000); // サーバーは しょうすう 3けたまで
    seq = (seq + 1) % 900; const N = Math.ceil(nums.length / 94);
    for (let k = 0; k < N; k++) Multi.send({ a: 'g', i: 10 + k, m: [seq * 100 + N * 10 + k, ...nums.slice(k * 94, k * 94 + 94)] }, 0);
  }
  let parts = { sq: -1, a: [] };
  function recvSnap(m) {
    const h = Math.round(m[0]), sq = Math.floor(h / 100), N = Math.floor(h / 10) % 10, k = h % 10;
    if (parts.sq !== sq) parts = { sq, a: [] };
    parts.a[k] = m.slice(1);
    for (let i = 0; i < N; i++) if (!parts.a[i]) return;
    const v = []; for (const n of parts.a.flat()) { const q = Math.round(n * 1000), a = Math.floor(q / 10000); v.push(a - 5000, q - a * 10000 - 5000); }
    parts = { sq: -1, a: [] }; unpack(v);
  }
  function unpack(v) {
    let i = 0; const get = () => v[i++];
    const [gi, r, seed, ph, pt, t, win, n, mn, next, med, ez] = Array.from({ length: 12 }, get);
    if (!list[gi]) return; medley = !!med; preEase = ez;
    const fresh = !S || S.gi !== gi || S.r !== r || S.seed !== seed || S.n !== n || S.mn !== mn;
    if (fresh) makeState(gi, r, seed, Array.from({ length: n }, (_, k) => newP(k, {})), false);
    const ph0 = S.ph; S.ph = PH[ph]; S.win = win; S.mn = mn; S.next = next;
    S.pt = ph0 !== S.ph || Math.abs(S.pt - pt / 100) > 0.3 ? pt / 100 : S.pt;
    const ht = t / 50, dh = fresh || S.ht === undefined ? 0 : ht - S.ht, tt = ht + (S.ph === 'play' && (G.lead || G.guest) ? Math.min(0.6, rtt + 0.03) : 0); S.ht = ht; S.t = Math.abs(S.t - tt) > 0.3 ? tt : S.t + (tt - S.t) * 0.1;
    const obj = (o, sp, snap) => { for (const q of sp) {
      const x = get() / q.s, was = o['_' + q.f];
      if ((q.m === '~' || q.m === '@') && G.lead && dh > 0.02 && was !== undefined) { let d = x - was; if (q.m === '@') d = turn(d); const v = Math.abs(d) > (q.m === '@' ? 2.5 : 160) ? 0 : d / dh, p = o['$' + q.f]; o['$' + q.f] = p === undefined ? v : p * 0.35 + v * 0.65; }
      if (!q.m || q.m === '*' || q.m === '+' || q.m === '-' || snap || o[q.f] === undefined || (q.m === '~' && Math.abs(o[q.f] - x) > 260)) { o[q.f] = x; o['_' + q.f] = x; } else o['_' + q.f] = x;
    } };
    for (const p of S.P) { p.h = get(); p.av = AVS[get()] || '🧒'; p.stars = get(); p.score = get(); p.rank = get(); p.cpu = get(); p.hp = get(); p.out = get(); obj(p, spec(G.pl), fresh); }
    obj(S, spec(G.net), fresh);
    S.sn = (S.sn || 0) + 1; S.snA = performance.now() / 1000;
    for (const k in G.lists || {}) {
      const len = get(), sp = spec(G.lists[k]), idq = sp.findIndex(q => q.f === 'id'), old = S[k] || [], out = [];
      const byId = idq >= 0 ? new Map(old.map(o => [o.id, o])) : null;
      for (let j = 0; j < len; j++) { const o = (byId ? byId.get(v[i + idq]) : old[j]) || {}; obj(o, sp, fresh); out.push(o); }
      S[k] = out;
    }
  }
  const turn = (d) => { d %= TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
  // ~ いち・@ むき は なめらかに（lt = なんびょう さきを みせるか）。+ ふえる とけい / - へる とけい
  const ease = (o, sp, k, lt) => { for (const q of sp) {
    const t = o['_' + q.f]; if (t === undefined) continue; const v = lt ? (o['$' + q.f] || 0) * (1 - Math.exp(-G.lead * lt)) / G.lead : 0;
    if (q.m === '~') o[q.f] += (t + v - o[q.f]) * k;
    else if (q.m === '@') o[q.f] += turn(t + v - o[q.f]) * k;
    else if (lt && q.m === '+') o[q.f] = t > 0 ? t + lt : t;
    else if (lt && q.m === '-') o[q.f] = t > 0 ? Math.max(0, t - lt) : t;
  } };
  // ---- ゲストの さきよみ ----
  // しらせは おくれて とどき、ゆびも おくれて とどく。だから ゲストの がめんでは
  //   lead … ほかの ひと・ものを L びょう（おうふくの じかん）さきへ のばして みせる（かずは のばしすぎを おさえる つよさ）
  //   own  … じぶんの ぶんは ここで すぐ うごかして、子の こたえとの ずれを すこしずつ なおす
  // こうすると「じぶんの がめんで さわった」が「子の けいさんで さわった」に なる
  //   own: { on(S, p) うごかせるか, step(S, M, dt, p), tap(S, M, x, y, p), flick(S, M, f, p), fix: { x: 4 }（なおす ものと みのがす はば）, team: S の もの（みんなの ふね など）, init, sync }
  // とった ものは すぐ けして みせる（子の こたえが くるまで 0.8びょう）
  const hide = (S, id, sec = 0.8) => { (S.hm = S.hm || new Map()).set(id, performance.now() + sec * 1000); }, hid = (S, id) => S.hm && S.hm.get(id) > performance.now();
  const loud = (fn) => { const ev = S.ev; S.ev = (k, x, y, v = 0) => early(k, x, y, v); try { return fn(); } finally { S.ev = ev; } };
  function stepGuest(dt) {
    S.pt += dt; if (S.ph === 'play') S.t += dt;
    const now = performance.now() / 1000, L = Math.min(0.6, rtt + 0.03), m = S.ph === 'play' && S.sn ? me() : null, lt = m && G.lead ? Math.min(0.8, L + now - S.snA) : 0;
    const k = 1 - Math.exp(-dt * 15);
    for (const p of S.P) ease(p, spec(G.pl), k, lt);
    ease(S, spec(G.net), k, lt);
    for (const n in G.lists || {}) for (const o of S[n]) ease(o, spec(G.lists[n]), k, lt);
    if (!m) return;
    if (!auto) { if (IN.d) { m.in.x = IN.x; m.in.y = IN.y; } m.in.d = IN.d; }
    if (G.before) G.before(S, dt, m, lt, now);
    if (G.guest) G.guest(S, dt, m, L);
    if (G.own) ownStep(dt, m, L, now);
    if (G.after) G.after(S, dt, m, S._me, lt, now);
  }
  function ownStep(dt, m, L, now) {
    const o = G.own, T = o.team ? S : m, fix = o.fix || {};
    if (o.on && !o.on(S, m)) { S._me = null; return; }
    let M = S._me;
    if (!M) { M = S._me = { ...m, off: {} }; for (const f in fix) { M[f] = T[f]; M.off[f] = 0; } S._hi = []; if (o.init) o.init(S, M, m); }
    M.in = m.in; M.go = m.go; loud(() => o.step(S, M, dt, m)); m.go = M.go;
    const h = { t: now }; for (const f in fix) h[f] = M[f]; S._hi.push(h); while (S._hi.length > 120) S._hi.shift();
    if (S.osn !== S.sn) {
      S.osn = S.sn; let i = S._hi.length - 1; while (i > 0 && S._hi[i].t > now - L) i--; const was = S._hi[i];
      const add = (f, c) => { M[f] += c; M.off[f] -= c; for (const q of S._hi) q[f] += c; };
      if (was.t <= now - L + 0.03) {
        if (o.sync) o.sync(S, M, was, T, add);
        else {
          const err = (f) => { const e = T['_' + f] - was[f]; return f === 'a' ? turn(e) : e; }, pos = ['x', 'y', 'bx', 'by', 'd'].filter(f => f in fix && T['_' + f] !== undefined), big = Math.max(0, ...pos.map(f => Math.abs(err(f))));
          S._bad = big > 70 ? (S._bad || 0) + 1 : 0;
          if (big > (o.far || 220) || S._bad > 8) { // はなれすぎ（かべの むこう など）: 子の こたえから やりなおす
            for (const f in fix) if (T['_' + f] !== undefined) { M[f] = T['_' + f]; M.off[f] = 0; } for (const f of pos) if (big < 220) M.off[f] = T[f] - M[f]; S._hi = []; S._bad = 0;
          } else for (const f in fix) { if (T['_' + f] === undefined) continue; const e = err(f); if (Math.abs(e) > fix[f]) add(f, e * (o.gain || 0.25) * (/^v|^s/.test(f) ? 0.6 : 1)); }
        }
      }
    }
    const q = Math.exp(-dt * 11); for (const f in fix) { M.off[f] *= q; T[f] = M[f] + M.off[f]; }
  }
  // おうふくの じかん（G.guest = ゲストが さきよみ する ゲームだけ はかる）
  let rtt = 0.25, rtts = [], pingT = 0;
  const clock = () => Math.round(performance.now()) % 90000;
  function pong(t) { const d = (clock() - t + 90000) % 90000; if (d > 3000) return; rtts.push(d / 1000); if (rtts.length > 7) rtts.shift(); rtt = rtts.slice().sort((a, b) => a - b)[rtts.length >> 1]; }
  // さきに ならした おとは、あとから とどいても ならさない
  function early(k, x, y, v) { if (muteFx) return; (S.sup = S.sup || {})[k + v] = performance.now() + 1200; play(k, x, y, v); }
  function late(k, x, y, v) { const q = S && S.sup && S.sup[k + v]; if (q && q > performance.now()) { S.sup[k + v] = 0; return; } play(k, x, y, v); }

  // ---- できごと（おと と つぶつぶ）。子が だして みんなに くばる ----
  const EV = ['pop', 'coin', 'boom', 'splash', 'poof', 'hit', 'jump', 'ding', 'bad', 'whoosh', 'heart', 'star', 'go', 'whistle', 'fan', 'aww', 'cup', 'tick', 'crack', 'drum', 'eat'];
  let evQ = [];
  function event(k, x, y, v) {
    if (!S || !S.host) return;
    if (role === 'ko' && evQ.length < 90) evQ.push(EV.indexOf(k), Math.round(x), Math.round(y), Math.round(v));
    play(k, x, y, v);
  }
  const bit = (x, y, n, sp, o) => {
    if (fx.length > 260) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = sp * (0.4 + Math.random() * 0.6); fx.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life: 0.7, g: 0, r: 4 + Math.random() * 5, ...(typeof o === 'function' ? o(i) : o) }); }
  };
  function play(k, x, y, v) {
    if (muteFx) return;
    const c = v >= 1 && v <= 6 ? COL[v - 1] : null;
    switch (k) {
      case 'pop': Sfx.pop(); bit(x, y, 7, 150, { c: c || '#fff' }); break;
      case 'coin': Sfx.tone(880, 0.08, 'square', 0.07); Sfx.tone(1320, 0.16, 'square', 0.07, 0.06); bit(x, y, 5, 130, { e: '✨', s: 22 }); if (c) fx.push({ x, y, ring: 1, r: 14, c, life: 0.4 }); break;
      case 'boom': Sfx.noise(0.6, 0.5, 700); Sfx.tone(120, 0.5, 'sine', 0.4, 0, 40); bit(x, y, 18, 420, (i) => ({ c: ['#ff9a3d', '#ffd23f', '#555', '#fff'][i % 4], r: 8 + Math.random() * 14 })); fx.push({ x, y, ring: 1, r: 30, c: '#fff', life: 0.4 }); shake = 0.35; break;
      case 'splash': Sfx.noise(0.35, 0.25, 900); bit(x, y, 12, 200, (i) => ({ c: i % 3 ? '#a9e4ff' : '#fff', g: 600, vy: -120 - Math.random() * 180 })); break;
      case 'poof': Sfx.noise(0.2, 0.12, 1500); bit(x, y, 8, 110, { c: 'rgba(255,255,255,.85)', r: 12 }); break;
      case 'hit': Sfx.noise(0.12, 0.35, 2200); Sfx.tone(200, 0.15, 'square', 0.12, 0, 90); bit(x, y, 4, 200, { e: '💥', s: 26 }); break;
      case 'jump': Sfx.tone(320, 0.16, 'sine', 0.16, 0, 720); break;
      case 'ding': Sfx.tone(v ? 400 + v : 1047, 0.3, 'triangle', 0.18); break;
      case 'bad': Sfx.tone(300, 0.35, 'sawtooth', 0.07, 0, 140); bit(x, y, 4, 90, { e: '💫', s: 26 }); break;
      case 'whoosh': Sfx.noise(0.25, 0.14, 1800, 0, 'bandpass'); break;
      case 'heart': bit(x, y, 4, 100, { e: '💕', s: 24 }); Sfx.tone(700, 0.15, 'sine', 0.14, 0, 1000); break;
      case 'star': Sfx.chime(); bit(x, y, 10, 240, { e: '🌟', s: 26 }); break;
      case 'go': [523, 784, 1047].forEach((f, i) => Sfx.tone(f, 0.3, 'square', 0.1, i * 0.02)); break;
      case 'whistle': Sfx.tone(2100, 0.12, 'square', 0.06); Sfx.tone(2100, 0.4, 'square', 0.06, 0.18); break;
      case 'fan': Sfx.yay(); confetti(90); break;
      case 'aww': [440, 415, 392, 330].forEach((f, i) => Sfx.tone(f, 0.28, 'triangle', 0.14, i * 0.2)); break;
      case 'cup': Sfx.yay(); Sfx.chime(); confetti(220); break;
      case 'tick': Sfx.tone(900, 0.04, 'square', 0.04); break;
      case 'crack': Sfx.noise(0.08, 0.12, 3500, 0, 'highpass'); break;
      case 'drum': Sfx.tone(130, 0.2, 'sine', 0.4, 0, 60); Sfx.noise(0.06, 0.12, 900); break;
      case 'eat': Sfx.noise(0.08, 0.15, 1300); Sfx.tone(500, 0.1, 'sine', 0.16, 0.03, 800); bit(x, y, 5, 130, { c: c || '#ffd23f' }); break;
    }
  }
  function confetti(n) { for (let i = 0; i < n; i++) conf.push({ x: V.x0 + Math.random() * (V.x1 - V.x0), y: -Math.random() * 420, vx: Math.random() * 80 - 40, vy: 140 + Math.random() * 160, a: Math.random() * 6, va: Math.random() * 10 - 5, c: COL[i % 6], life: 5 }); }

  // ---- BGM（かるい くりかえし）----
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  const TUNES = ['0.24.5.42.0.2.4.', '4.4.2.4.7...5.4.', '7.5.4.2.4.5.7.5.', '0024.4.2.0.2.2..', '2.4.2.4.5.6.5.4.', '5.5.7.6.4.2.4...'];
  let nextN = 0, nextT = 0;
  function music() {
    if (!S || Sfx.level === 0 || !(S.ph === 'play' || S.ph === 'intro' || S.ph === 'wheel') || S.mute) { nextT = 0; return; }
    let c; try { c = Sfx.ac(); } catch (e) { return; }
    if (c.state !== 'running') return;
    if (!nextT || nextT < c.currentTime) nextT = c.currentTime + 0.05;
    const tune = TUNES[(S.gi + S.r) % TUNES.length], key = 48 + (S.gi * 5) % 7, f = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const beat = (S.ph === 'play' && G.time - S.t < 8 ? 0.125 : 0.16) / (S.tempo || 1);
    while (nextT < c.currentTime + 0.12) {
      const w = nextT - c.currentTime, i = nextN % 16, bar = Math.floor(nextN / 16) % 4, ch = tune[i], root = key + [0, 5, 7, 0][bar];
      if (i % 4 === 0) Sfx.tone(f(root), 0.16, 'triangle', 0.09, w);
      if (i % 4 === 2) Sfx.tone(f(root + 12), 0.06, 'square', 0.018, w);
      if (ch !== '.') Sfx.tone(f(key + 24 + SCALE[(+ch + bar) % 8]), 0.12, 'square', 0.026, w);
      nextN++; nextT += beat;
    }
  }

  // ---- ゆび ----
  const IN = { x: W / 2, y: H / 2, d: 0, tn: 0, tx: 0, ty: 0, tt: 0, fn: 0, f: [0, 0, 0, 0, 0] };
  let pid = null, down = null, inDirty = false, inT = 0;
  const doTap = (p, x, y, tt) => { if (S.ph === 'play' && G.tap) G.tap(S, p, x, y, tt); };
  const doFlick = (p, f) => { if (S.ph === 'play' && G.flick) G.flick(S, p, ...f); };
  function tapNow(x, y) {
    const p = me(), own = !S.host && p && S._me && S.ph === 'play' && G.own;
    if (own && own.tap && loud(() => own.tap(S, S._me, Math.round(x), Math.round(y), p)) === false) { sendIn(true); return; } // うけつけない タップは おくらない（子と こたえが ずれないように）
    IN.tn = (IN.tn + 1) % 900; IN.tx = x; IN.ty = y; IN.tt = S.t;
    if (S.host) { if (p) doTap(p, x, y, S.t); } else sendIn(true);
    if (G.localTap && p && S.ph === 'play') G.localTap(S, p, x, y);
  }
  function bindInput() {
    cv.addEventListener('pointerdown', (e) => { if (!S) return; const [x, y] = toWorld(e); pid = e.pointerId; down = { x, y, t: performance.now() }; IN.x = x; IN.y = y; IN.d = 1; local(); tapNow(x, y); });
    cv.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; const [x, y] = toWorld(e); IN.x = x; IN.y = y; inDirty = true; local(); });
    const up = (e) => {
      if (e.pointerId !== pid || !S || !down) return; pid = null; const [x, y] = toWorld(e); IN.d = 0; IN.x = x; IN.y = y;
      IN.f = [down.x, down.y, x, y, Math.min(2, (performance.now() - down.t) / 1000)]; local(); const p = me();
      if (!S.host && p && S._me && S.ph === 'play' && G.own && G.own.flick && loud(() => G.own.flick(S, S._me, IN.f.map((v, i) => i < 4 ? Math.round(v) : +v.toFixed(2)), p)) === false) { sendIn(true); return; }
      IN.fn = (IN.fn + 1) % 900; if (S.host) { if (p) doFlick(p, IN.f); } else sendIn(true);
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function local() { const p = me(); if (p && !auto) { p.in.x = IN.x; p.in.y = IN.y; p.in.d = IN.d; p.go = 1; } }
  function sendIn(force) {
    if (role !== 'oya') return; inDirty = false; inT = 0;
    Multi.send({ a: 'g', i: 2, m: [Math.round(IN.x), Math.round(IN.y), IN.d, IN.tn, Math.round(IN.tx), Math.round(IN.ty), Math.round(IN.tt * 100), IN.fn, ...IN.f.map((v, i) => i < 4 ? Math.round(v) : +v.toFixed(2))] }, force ? 0 : 60);
  }
  function recvIn(id, m) {
    const p = S && S.host && S.P.find(q => q.id === id); if (!p) return;
    if (p.inN === undefined) { p.inN = m[3]; p.flN = m[7]; return; } // まえの ぶんは かぞえない
    if (m[2] || p.in.d) { p.in.x = m[0]; p.in.y = m[1]; }
    p.in.d = m[2]; if (p.in.d) p.go = 1;
    if (m[3] !== p.inN) { p.inN = m[3]; p.go = 1; p.in.x = m[0]; p.in.y = m[1]; doTap(p, m[4], m[5], m[6] / 100); }
    if (m[7] !== p.flN) { p.flN = m[7]; doFlick(p, m.slice(8, 13)); }
  }

  // ---- うごきの どうぐ ----
  // ゆびの ところへ あるく（はなしても そこまで いく）
  function walk(p, dt, sp, acc = 10) {
    const dx = p.in.x - p.x, dy = p.in.y - p.y, d = Math.hypot(dx, dy), on = (p.in.d || p.go) && d > 8;
    if (!on && !p.in.d) p.go = 0;
    const s = on ? Math.min(sp, d * 6) : 0, k = Math.min(1, dt * acc);
    p.vx = (p.vx || 0) + ((on ? dx / d * s : 0) - (p.vx || 0)) * k; p.vy = (p.vy || 0) + ((on ? dy / d * s : 0) - (p.vy || 0)) * k;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  function sep(A, r, mass) {
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; if (a.out || b.out || a.dn || b.dn) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = r * 2 - d;
      if (o > 0) { const k = mass ? mass(b) / (mass(a) + mass(b)) : 0.5; a.x -= dx / d * o * k; a.y -= dy / d * o * k; b.x += dx / d * o * (1 - k); b.y += dy / d * o * (1 - k); }
    }
  }
  const box = (p, x0, y0, x1, y1) => { p.x = clamp(p.x, x0, x1); p.y = clamp(p.y, y0, y1); };
  function outCircle(p, o, r) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < r) { p.x = o.x + dx / d * r; p.y = o.y + dy / d * r; return true; } return false; }
  const aimBot = (p, x, y) => { p.in.x = x; p.in.y = y; p.in.d = 1; };

  // ---- え ----
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
  const oval = (c, x, y, a, b, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); c.fill(); };
  const grad = (c, y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q)); return g; };
  const emo = (c, e, x, y, s, a = 0) => { if (a) { c.save(); c.translate(x, y); c.rotate(a); drawEmoji(c, e, 0, 0, s); c.restore(); } else drawEmoji(c, e, x, y, s); };
  // キャラ: いろの ふく ＋ どうぶつの かお。x,y は あしもと。z は たかさ
  function kid(c, p, x, y, o = {}) {
    const s = o.s || 1, z = o.z || 0, t = performance.now() / 1000, w = p.wk / 16, run = clamp(p.mv / 120, 0, 1), fc = p.face || 1;
    if (!o.noShadow) oval(c, x, y, 25 * s * (1 - Math.min(0.5, z / 300)), 9 * s * (1 - Math.min(0.5, z / 300)), 'rgba(0,0,0,.2)');
    if (o.me) {
      const q = Math.sin(t * 6); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.ellipse(x, y, 34 * s + q * 3, 14 * s + q, 0, 0, TAU); c.stroke(); c.strokeStyle = p.c; c.lineWidth = 2.5; c.stroke();
    }
    c.save(); c.translate(x, y - z); c.scale(s, s);
    if (o.rot) { c.translate(0, -36); c.rotate(o.rot); c.translate(0, 36); }
    if (o.sq) c.scale(1 / o.sq, o.sq);
    const bob = Math.abs(Math.sin(w)) * 5 * run, f = Math.sin(w) * 9 * run;
    for (const k of [-1, 1]) oval(c, k * 9 + fc * f * k * 0.5, -5 - Math.max(0, f * k) * 0.7, 9, 6, p.d);
    c.translate(0, -bob);
    for (const k of [-1, 1]) {
      const up = o.arms === 'up', fr = o.arms === 'front', ay = up ? -58 - Math.sin(t * 14 + k) * 4 : fr ? -32 : -22 + f * k * 0.6, ax = up ? k * 25 : fr ? fc * 24 + k * 5 : k * 22;
      c.strokeStyle = p.d; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(k * 14, -31); c.lineTo(ax, ay); c.stroke();
    }
    c.fillStyle = grad(c, -44, -4, p.c, p.d); c.beginPath(); c.ellipse(0, -23, 18, 20, 0, 0, TAU); c.fill();
    oval(c, 0, -19, 10, 11, 'rgba(255,255,255,.4)');
    emo(c, p.av, 0, -56, 44, fc * run * 0.08);
    if (o.hat) emo(c, o.hat, 0, -86, 28);
    c.restore();
    if (o.dizzy) for (let k = 0; k < 3; k++) emo(c, '💫', x + Math.cos(t * 5 + k * 2.1) * 26 * s, y - z - 92 * s + Math.sin(t * 5 + k * 2.1) * 7, 18 * s);
    if (o.me && !o.noArrow) arrow(c, p, x, y - z - (o.hat ? 112 : 96) * s - 8);
  }
  function arrow(c, p, x, y0) { const y = y0 + Math.sin(performance.now() / 160) * 5; c.fillStyle = p.c; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 13, y - 14); c.lineTo(x + 13, y - 14); c.lineTo(x, y + 4); c.closePath(); c.stroke(); c.fill(); }
  const Art = {
    sky(c, ...cs) { c.fillStyle = grad(c, V.y0, V.y1, ...cs); c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); },
    cloud(c, x, y, s, a = 0.9) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); for (const [dx, dy, r] of [[-38, 6, 24], [-10, -10, 34], [26, -2, 28], [50, 10, 18], [4, 10, 30]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } c.fill(); },
    hills(c, y, col, amp, ph) { c.fillStyle = col; c.beginPath(); c.moveTo(V.x0, V.y1); for (let x = V.x0; x <= V.x1 + 20; x += 20) c.lineTo(x, y + Math.sin(x / 170 + ph) * amp + Math.sin(x / 71 + ph * 2) * amp * 0.3); c.lineTo(V.x1 + 20, V.y1); c.fill(); },
    tree(c, x, y, s, k = 0) { oval(c, x + 8 * s, y + 3, 36 * s, 11 * s, 'rgba(0,0,0,.18)'); c.fillStyle = '#8a5a34'; c.fillRect(x - 6 * s, y - 40 * s, 12 * s, 42 * s); const cs = k ? ['#2f7a46', '#3c9158', '#56ad70'] : ['#3d9a45', '#51b556', '#7bd071']; for (const [dx, dy, r, q] of [[-20, -58, 26, 0], [20, -58, 26, 0], [0, -78, 32, 1], [-9, -86, 17, 2]]) dot(c, x + dx * s, y + dy * s, r * s, cs[q]); },
    bush(c, x, y, s, col = '#57b058') { c.fillStyle = col; for (const [dx, r] of [[-18, 16], [0, 22], [18, 16]]) { c.beginPath(); c.arc(x + dx * s, y, r * s, Math.PI, 0); c.fill(); } },
    tufts(c, R, n, col, x0 = V.x0, y0 = V.y0, x1 = V.x1, y1 = V.y1) { c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); c.moveTo(x - 4, y - 6); c.lineTo(x, y); c.lineTo(x + 4, y - 7); } c.stroke(); },
    flowers(c, R, n, x0 = V.x0, y0 = V.y0, x1 = V.x1, y1 = V.y1) { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), col = ['#fff', '#ffd1e6', '#ffe27a', '#d8c8ff'][i % 4]; for (let k = 0; k < 5; k++) dot(c, x + Math.cos(k * 1.257) * 5, y + Math.sin(k * 1.257) * 5, 4, col); dot(c, x, y, 3, '#ffb300'); } },
    crowd(c, R, y, n = 16) { for (let i = 0; i < n; i++) { const x = V.x0 + (i + 0.5) / n * (V.x1 - V.x0); emo(c, AVS[Math.floor(R() * 12)], x, y + R() * 8, 34); } },
    plank(c, x, y, w, h, col = '#d9a066', line = 'rgba(120,70,30,.35)') { c.fillStyle = col; rr(c, x, y, w, h, 10); c.fill(); c.strokeStyle = line; c.lineWidth = 2; for (let q = x + 40; q < x + w - 8; q += 40) { c.beginPath(); c.moveTo(q, y + 3); c.lineTo(q, y + h - 3); c.stroke(); } },
  };
  function drawBg() {
    const key = [S.gi, S.r, S.seed, SW, SH, dpr].join();
    if (bgKey !== key) {
      bgKey = key; if (!bg) bg = document.createElement('canvas');
      if (bg.width !== cv.width || bg.height !== cv.height) { bg.width = cv.width; bg.height = cv.height; }
      const c = bg.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, bg.width, bg.height); tf(c, dpr); c.save(); G.bg(c, S, mulberry(S.seed + 99)); c.restore();
      // えもじの フォントが あとから とどいた とき かきなおす
      if (EMOJI_FONT && document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => setTimeout(() => { bgKey = ''; }, 100));
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
  }
  function hud(now) {
    const n = S.n, w = 104, x0 = W / 2 - n * w / 2 - 24, top = 0, mx = Math.max(G.goal || 1, ...S.P.map(p => p.score)), m = me();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; rr(ctx, x0 - 8, top + 6, n * w + 64, 58, 29); ctx.fill();
    S.P.forEach((p, i) => {
      const x = x0 + i * w + 30, y = top + 35;
      ctx.globalAlpha = p.out ? 0.4 : 1; dot(ctx, x, y, 24, p === m ? '#fff6c9' : '#fff'); ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.stroke();
      ctx.strokeStyle = p.c; ctx.beginPath(); ctx.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + TAU * (G.coop || G.hearts ? 1 : clamp(p.score / mx, 0, 1))); ctx.stroke();
      emo(ctx, p.av, x, y, 32);
      if (p === m) arrow(ctx, p, x, y + 44 + 0);
      ctx.globalAlpha = 1;
      if (G.hearts) for (let k = 0; k < G.hearts; k++) { ctx.globalAlpha = k < p.hp ? 1 : 0.2; emo(ctx, '💙', x + 38, y - 17 + k * 17, 16); ctx.globalAlpha = 1; }
      else if (!medley) for (let k = 0; k < GOAL; k++) { ctx.globalAlpha = k < p.stars ? 1 : 0.18; emo(ctx, '⭐', x + 38, y - 17 + k * 17, 15); ctx.globalAlpha = 1; }
    });
    const x = x0 + n * w + 26, y = top + 35, f = clamp(1 - S.t / G.time, 0, 1); dot(ctx, x, y, 21, '#e6e0d8');
    ctx.fillStyle = f < 0.25 ? '#ff5a5a' : '#5ac1ff'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 18 + (f < 0.25 ? Math.sin(now / 80) * 2 : 0), -Math.PI / 2 - TAU * f, -Math.PI / 2); ctx.fill(); dot(ctx, x, y, 4, '#fff');
  }
  function hand(now) { // あそびかた: ゆびの うごきを みせる
    const t = (now / 1000) % 1.6, h = G.hint, y0 = H * 0.68, p = me(); let x = W / 2, y = y0, d = 0;
    if (h === 'drag') { const a = t / 1.6 * TAU; x += Math.cos(a) * 110; y += Math.sin(a) * 50; d = 1; }
    else if (h === 'tap') d = t % 0.8 < 0.25 ? 1 : 0;
    else if (h === 'lr') { x += t < 0.8 ? -220 : 220; d = t % 0.8 < 0.3 ? 1 : 0; }
    else if (h === 'flick') { const k = clamp(t / 0.5, 0, 1); y = y0 + 60 - k * 190; d = t < 0.5 ? 1 : 0; }
    if (d) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 34 + Math.sin(now / 60) * 4, 0, TAU); ctx.stroke(); dot(ctx, x, y, 22, 'rgba(255,255,255,.45)'); }
    emo(ctx, '👆', x + 14, y + 44 - (d ? 8 : 0), 76);
    if (p) { dot(ctx, W / 2, H * 0.4, 58, p.c); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, H * 0.4, 58, 0, TAU); ctx.stroke(); emo(ctx, p.av, W / 2, H * 0.4, 76); }
  }
  function podium(now) {
    const k = clamp(S.pt * 3, 0, 1), t = now / 1000; ctx.fillStyle = `rgba(30,24,70,${0.5 * k})`; ctx.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    const A = S.P.slice().sort((a, b) => a.rank - b.rank || a.i - b.i), n = A.length, w = 170, base = H * 0.88, ok = !G.coop || S.win, m = me();
    const ord = []; A.forEach((p, i) => i % 2 ? ord.push(p) : ord.unshift(p)); // 1い が まんなか
    ord.forEach((p, i) => {
      const x = W / 2 + (i - (n - 1) / 2) * w, hh = Math.max(4, (G.coop ? 130 : [60, 230, 165, 115, 80, 60, 50][p.rank]) * clamp(S.pt * 2.2 - i * 0.1, 0, 1));
      ctx.fillStyle = grad(ctx, base - hh, base + 60, p.c, p.d); rr(ctx, x - w / 2 + 8, base - hh, w - 16, hh + 200, [14, 14, 0, 0]); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - w / 2 + 8, base - hh + 10, w - 16, 8);
      const top = p.rank === 1 && ok, z = top ? Math.abs(Math.sin(t * 5 + i)) * 46 : Math.abs(Math.sin(t * 3 + i)) * 8;
      kid(ctx, p, x, base - hh, { s: 1.35, z, me: p === m, noArrow: 1, arms: top ? 'up' : 0, hat: top ? '👑' : 0 });
      if (!top && ok) emo(ctx, '👏', x + 40, base - hh - 44 + Math.sin(t * 16) * 4, 30);
      if (!ok) emo(ctx, '💦', x + 36, base - hh - 100, 26);
      const got = top ? (medley ? 2 : 1) : medley && ok && p.rank === 2 ? 1 : 0, sy = base - hh + 42;
      if (medley) for (let q = 0; q < p.stars; q++) { const f = q >= p.stars - got ? clamp((S.pt - 0.6) / 0.8, 0, 1) : 1; emo(ctx, '⭐', x - 44 + (q % 4) * 29, sy + Math.floor(q / 4) * 26 - (1 - f) * 260, 24 + (1 - f) * 60); }
      else for (let q = 0; q < GOAL; q++) { const f = got && q === p.stars - 1 ? clamp((S.pt - 0.6) / 0.8, 0, 1) : 1; ctx.globalAlpha = q < p.stars ? 1 : 0.25; emo(ctx, '⭐', x - 34 + q * 34, sy - (1 - f) * 260, 28 + (1 - f) * 70, (1 - f) * 6); ctx.globalAlpha = 1; }
    });
    if (!ok) emo(ctx, '🔄', W / 2, H * 0.22, 90, t * 2); else emo(ctx, G.coop ? '🎉' : '🎊', W / 2, H * 0.14 + Math.sin(t * 4) * 8, 80);
  }
  function cup(now) {
    const t = now / 1000, mx = Math.max(...S.P.map(p => p.stars)), win = S.P.filter(p => p.stars >= mx), rest = S.P.filter(p => p.stars < mx), m = me();
    Art.sky.call(null, ctx, '#3b2a7a', '#7a4bb8', '#ff9ac2');
    ctx.save(); ctx.translate(W / 2, H * 0.42); ctx.rotate(t * 0.25); for (let i = 0; i < 14; i++) { ctx.rotate(TAU / 14); ctx.fillStyle = i % 2 ? 'rgba(255,240,170,.16)' : 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1100, -130); ctx.lineTo(1100, 130); ctx.fill(); } ctx.restore();
    oval(ctx, W / 2, H * 0.83, 430, 70, '#ffd98a'); oval(ctx, W / 2, H * 0.81, 400, 58, '#fff1c4');
    emo(ctx, '🏆', W / 2, H * 0.24 + Math.sin(t * 3) * 8, 190 * clamp(S.pt * 2.5, 0, 1), Math.sin(t * 2) * 0.06);
    win.forEach((p, i) => kid(ctx, p, W / 2 + (i - (win.length - 1) / 2) * 150, H * 0.83, { s: 1.8, z: Math.abs(Math.sin(t * 5 + i)) * 40, arms: 'up', hat: '👑', me: p === m, noArrow: 1 }));
    rest.forEach((p, i) => { const side = i % 2 ? 1 : -1, x = W / 2 + side * (400 + Math.floor(i / 2) * 110); kid(ctx, p, x, H * 0.93, { s: 1.2, z: Math.abs(Math.sin(t * 4 + i)) * 12 }); emo(ctx, '👏', x - side * 44, H * 0.93 - 60 + Math.sin(t * 15) * 5, 34); });
  }
  function wheelDraw(now) {
    const t = now / 1000; Art.sky(ctx, '#ff6fa3', '#ffb347'); // たくさん あるので はんぶん（つぎの ゲームが いる ほう）だけ ならべる
    for (let i = 0; i < 24; i += 2) { ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.moveTo(W / 2, H * 0.5); ctx.arc(W / 2, H * 0.5, 1200, i / 24 * TAU + t * 0.1, (i + 1) / 24 * TAU + t * 0.1); ctx.fill(); }
    const L = list.map((g, i) => i).filter(i => i % 2 === S.next % 2), n = L.length, R = 248, k = clamp(S.pt / 2.5, 0, 1), e = 1 - Math.pow(1 - k, 3), rot = -(L.indexOf(S.next) / n) * TAU - TAU * 3 * (1 - e) - Math.PI / 2, cy = H * 0.51; dot(ctx, W / 2, cy, R + 48, '#fff'); dot(ctx, W / 2, cy, R + 38, '#ffe9a8');
    for (let i = 0; i < n; i++) { const a = rot + i / n * TAU; emo(ctx, list[L[i]].emoji, W / 2 + Math.cos(a) * R, cy + Math.sin(a) * R, 46); }
    if (k >= 1) { dot(ctx, W / 2, cy, 140, '#fff'); emo(ctx, list[S.next].emoji, W / 2, cy, 170 + Math.sin(t * 9) * 8); } else emo(ctx, '🎪', W / 2, cy, 190);
    emo(ctx, '👇', W / 2, cy - R - 62 + Math.sin(t * 8) * 4, 60);
    for (let i = 0; i < MEDLEY; i++) dot(ctx, W / 2 + (i - (MEDLEY - 1) / 2) * 44, H - 20, i === S.mn ? 14 : 10, i <= S.mn ? '#fff' : 'rgba(255,255,255,.4)');
    S.P.forEach((p, i) => { const left = i % 2 === 0, x = left ? 110 + Math.floor(i / 2) * 120 : W - 110 - Math.floor(i / 2) * 120; kid(ctx, p, x, H - 60, { s: 1.15, z: Math.abs(Math.sin(t * 5 + i)) * 14, me: p === me(), noArrow: 1 }); for (let q = 0; q < p.stars; q++) emo(ctx, '⭐', x - 32 + (q % 3) * 32, H - 200 - Math.floor(q / 3) * 28, 26); });
  }
  let beep = -1;
  function draw(now) {
    const scene = S.ph !== 'cup' && S.ph !== 'wheel';
    if (scene) { drawBg(); tf(ctx, dpr); ctx.save(); if (shake > 0) ctx.translate(Math.sin(now / 17) * shake * 30, Math.cos(now / 13) * shake * 30); G.draw(ctx, S, now, me()); ctx.restore(); } else tf(ctx, dpr);
    if (S.ph === 'cup') cup(now); if (S.ph === 'wheel') wheelDraw(now);
    if (S.ph === 'play' && IN.d && G.hint === 'drag') { const p = me(); if (p) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(IN.x, IN.y, 26 + Math.sin(now / 90) * 3, 0, TAU); ctx.stroke(); ctx.strokeStyle = p.c; ctx.lineWidth = 3.5; ctx.stroke(); } }
    for (const f of fx) { ctx.globalAlpha = Math.min(1, f.life * 2.4); if (f.ring) { ctx.strokeStyle = f.c; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.stroke(); } else if (f.e) emo(ctx, f.e, f.x, f.y, f.s); else dot(ctx, f.x, f.y, f.r * Math.min(1, f.life * 2), f.c); } ctx.globalAlpha = 1;
    if (scene && S.ph !== 'result') hud(now);
    if (S.ph === 'intro') {
      hand(now); const n = Math.floor(clamp((S.pt - 0.6) / 0.8, 0, 3)), y = H * 0.2; rr(ctx, W / 2 - 130, y - 40, 260, 80, 40); ctx.fillStyle = 'rgba(40,30,70,.75)'; ctx.fill();
      for (let i = 0; i < 3; i++) dot(ctx, W / 2 + (i - 1) * 76, y, 27, i < n ? ['#ff5a5a', '#ffc21f', '#3fdf6a'][i] : 'rgba(255,255,255,.2)');
      if (n !== beep) { beep = n; if (n && !muteFx) Sfx.tone(n === 3 ? 700 : 440, 0.18, 'square', 0.09); }
    } else beep = -1;
    if (S.ph === 'play' && S.t < 0.7) emo(ctx, '🚩', W / 2, H * 0.4, 200 * (1 + S.t), Math.sin(S.t * 20) * 0.2);
    if (S.ph === 'end') emo(ctx, '🏁', W / 2, H * 0.42, 170 * clamp(S.pt * 5, 0, 1), Math.sin(now / 130) * 0.15);
    if (S.ph === 'result') podium(now);
    for (const q of conf) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a); ctx.fillStyle = q.c; ctx.fillRect(-7, -4, 14, 8); ctx.restore(); }
  }
  function anim(dt) { // どの がめんでも: あるきの ようす・つぶつぶ
    for (const p of S.P) {
      const vx = p.x - (p.px === undefined ? p.x : p.px), vy = p.y - (p.py === undefined ? p.y : p.py), d = Math.hypot(vx, vy); p.px = p.x; p.py = p.y;
      if (d < 120) { p.wk += d; p.mv = lerp(p.mv, d / Math.max(dt, 0.001), 0.2); if (Math.abs(vx) > 0.6) p.face = Math.sign(vx); }
    }
    for (const f of fx) { f.life -= dt; if (f.ring) f.r += dt * 130; else { f.vy += (f.g || 0) * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.97; f.vy *= 0.97; } } fx = fx.filter(f => f.life > 0);
    for (const q of conf) { q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.life -= dt; } conf = conf.filter(q => q.life > 0); if (shake > 0) shake -= dt;
    if (G.anim) G.anim(S, dt);
  }
  let acc = 0;
  function tick(dt) {
    if (S.host) { acc = Math.min(0.1, acc + dt); while (acc >= 1 / 60) { acc -= 1 / 60; stepHost(1 / 60); } } else stepGuest(dt);
    anim(dt);
  }
  function net(dt) {
    if (role === 'ko' && S.host) { snapT -= dt; if (snapT <= 0) { snapT = S.ph === 'play' ? 0.085 : 0.2; sendSnap(); if (evQ.length) Multi.send({ a: 'g', i: 3, m: evQ.splice(0, 96) }, 0); } }
    if (role === 'oya' && (G.guest || G.lead || G.own) && (pingT -= dt) <= 0) { pingT = rtts.length < 5 ? 0.3 : 1.5; const p = me(); if (p) Multi.send({ a: 'g', i: 4, m: [p.i, clock()] }, 0); }
    if (role === 'oya') { inT += dt; if ((inDirty && inT > 0.07) || inT > 0.5) sendIn(false); }
  }
  let last = 0;
  function loop(now) { const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; tick(dt); net(dt); draw(now); music(); requestAnimationFrame(loop); }

  function run(opt = {}) {
    medley = !!opt.medley; cv = document.createElement('canvas'); cv.id = 'cv'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;touch-action:none'; document.body.prepend(cv); ctx = cv.getContext('2d');
    layout(); addEventListener('resize', layout); bindInput();
    try { myAv = localStorage.getItem('pt-av') || ''; if (!AVS.includes(myAv)) { myAv = AVS[Math.floor(Math.random() * 12)]; localStorage.setItem('pt-av', myAv); } const k = parseFloat(localStorage.getItem('pt-skill')); if (k) skill = k; } catch (e) {}
    newRound(0, 0); if (medley) { S.mn = -1; wheel(); }
    Multi.duo(PAGE_NAME, { swap: false,
      onRole(r, info) {
        const pm = me(); role = r; myId = (info.me && info.me.id) || 'me'; parts = { sq: -1, a: [] }; evQ = [];
        if (pm && !S.host && r !== 'oya') pm.h = hash(mine()); // ⭐ を ひきつぐ
        if (r === 'oya') { S.host = false; return; }
        if (!S.host) { const st = S; st.ph === 'wheel' || medley ? (newRound(st.gi, st.r)) : newRound(st.gi, st.r); return; } // 子が いなく なった → つづきは ここから
        if (!me()) { const p = S.P.find(q => !q.cpu) || S.P[0]; p.id = mine(); p.h = hash(p.id); p.cpu = 0; if (r !== 'solo') p.av = info.me.av; }
        syncHumans();
      },
      onMsg(d) {
        if (d.a !== 'g' || !Array.isArray(d.m)) return;
        if (d.i >= 10 && d.i < 20) { if (role === 'oya') recvSnap(d.m); }
        else if (d.i === 2) recvIn(d.from, d.m);
        else if (d.i === 4) { if (role === 'ko') Multi.send({ a: 'g', i: 5, m: d.m }, 0); }
        else if (d.i === 5) { const p = me(); if (role === 'oya' && p && p.i === d.m[0]) pong(d.m[1]); }
        else if (d.i === 3 && role === 'oya') for (let i = 0; i + 3 < d.m.length; i += 4) late(EV[d.m[i]], d.m[i + 1], d.m[i + 2], d.m[i + 3]);
      } });
    requestAnimationFrame(loop);
  }
  window.__pt = {
    get S() { return S; }, get G() { return G; }, get role() { return role; }, get rtt() { return rtt; }, list, me, newRound, pack, unpack, drawNow: () => draw(performance.now()), finish,
    set auto(v) { auto = v; }, set skill(v) { skill = v; }, set minN(v) { minN = v; }, get V() { return V; }, toScreen: (x, y) => ROT ? [SX + (H - y) * SK, SY + x * SK] : [SX + x * SK, SY + y * SK],
    sim(sec) { const m = muteFx; muteFx = true; for (let i = 0; i < sec * 60; i++) { stepHost(1 / 60); anim(1 / 60); } muteFx = m; },
  };
  return { early, turn, hide, hid, get G() { return G; }, get rtt() { return rtt; }, W, H, TAU, COL, DARK, AVS, add: (g) => { list.push(g); return g; }, run, me, clamp, lerp, dist, walk, sep, box, outCircle, aimBot, kid, arrow, emo, dot, oval, rr, grad, Art, get V() { return V; }, get role() { return role; }, get medley() { return medley; }, get ease() { return preEase; }, mulberry };
})();
