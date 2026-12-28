// たまころ だいぼうけんの コース（tamakoro.html で つかう）
// 「まえへ すすむ・まがる・しかけを おく」を ならべて みちを つくる。むきは 0 = みぎ、turn は とけいまわりが プラス。
//
// むずかしさの かんがえかた: 1つの ステージで おぼえる ことは 1〜2こ。はじめて でる しかけは やさしい かたちで だし、
// つぎに ひとひねりして もういちど だす。みちの はばは だんだん せまく（150 → 104）。
//   1 くさはら … かたむけて ころがす・まがる・ジャンプ（みちはば ぜんぶが ジャンプだいで、しっぱい しない）
//   2 ねこ     … そっと ころがす。シーソーは はじめ てすりつき、2かいめは てすりなし
//   3 こおり   … さきに こおりを みせて、わきみちの 火を とりに いかせる。かぜは タイミング
//   4 ゆきやま … ゆきだまを そだてて 川を うめる。まわる はしは ながく とまる
//   5 おしろ   … ぜんぶ でる。まわる はしは はやく、シーソーは ほそく、ねこは ゴールの まえ
class Course {
  constructor(w) { this.w = w; this.x = 0; this.y = 0; this.d = 0; this.segs = []; this.things = []; this.stars = []; this.snow = []; }
  at(f, s = 0) { const c = Math.cos(this.d), q = Math.sin(this.d); return [this.x + c * f - q * s, this.y + q * f + c * s]; }
  turn(deg) { this.d += deg * Math.PI / 180; return this; }
  seg(len, w = this.w) { const [x, y] = this.at(len); this.segs.push({ x1: this.x, y1: this.y, x2: x, y2: y, w }); return this; }
  go(len) { [this.x, this.y] = this.at(len); return this; }
  f(len, o = {}) { // みち。s: ほしの かず、side: ほしを さゆうに ずらす
    this.seg(len, o.w); const n = o.s || 0;
    for (let i = 0; i < n; i++) { const [x, y] = this.at(len * (i + 1) / (n + 1), (o.side || 0) * (i % 2 ? -1 : 1)); this.stars.push({ x, y }); }
    return this.go(len);
  }
  plaza(r) { this.segs.push({ x1: this.x, y1: this.y, x2: this.x, y2: this.y, w: r }); return this; }
  put(kind, o = {}, f = 0, s = 0) { const [x, y] = this.at(f, s), t = { kind, x, y, a: this.d, t: 0, ...o }; this.things.push(t); return t; }
  branch(deg, fn) { const k = [this.x, this.y, this.d]; this.turn(deg); fn(this); [this.x, this.y, this.d] = k; return this; }
  bump(f, s, r = 34) { this.put('bump', { r }, f, s); return this; }
  jump(gap = 230, two = false) { // two: いって もどる みち
    const L = 130 + gap + 130; this.put('jump', { gap, two, w: this.w, back: this.at(-30), front: this.at(L + 10) }, L / 2);
    return this.seg(L).go(L);
  }
  seesaw(len, w, rail) { // rail: みちを いたの はばに しぼるので おちない
    const m = this.w * 0.9, L = m * 2 + len;
    this.put('seesaw', { len, gap: len - 30, w, rail, tip: -1, vel: 0, k0: -1, back: this.at(-40), front: this.at(L + 40) }, L / 2);
    return this.seg(L, rail ? w + 6 : this.w).go(L);
  }
  spin(R, w, stop, turn) {
    const m = this.w * 0.9, L = m * 2 + R * 2, o = this.put('spin', { R, w, stop, turn, r: this.d, base: this.d, back: this.at(-40), front: this.at(L + 40) }, L / 2);
    this.segs.push({ x1: o.x, y1: o.y, x2: o.x, y2: o.y, w: R + 6 }); return this.seg(L, w + 26).go(L);
  }
  river(gap = 170) { const L = gap + 240; this.put('river', { gap, w: this.w, wet: 1, k: 0, back: this.at(-120), front: this.at(L + 40) }, L / 2); return this.seg(L).go(L); }
  fan(len, on, off, pow, s = 0) { this.put('fan', { len, w: this.w, on, off, pow, blow: 0, rot: 0 }, len / 2); return this.f(len, { s, side: 40 }); }
  ice() { this.put('ice', { w: this.w, hp: 1 }); return this; }
  fire() { this.put('fire'); return this; }
  cat(r) { this.plaza(r); this.put('cat', { st: 'sleep', ear: 0, paw: 0, n: 0, back: this.at(-r - 130), r }); return this; }
  snowF(len, o) { const [x, y] = this.at(len); this.snow.push({ x1: this.x, y1: this.y, x2: x, y2: y, w: this.w - 12 }); return this.f(len, o); }
  snowP(r) { this.snow.push({ x1: this.x, y1: this.y, x2: this.x, y2: this.y, w: r - 12 }); return this.plaza(r); }
  end(r = 200) { this.plaza(r); this.goal = { x: this.x, y: this.y, r, a: this.d }; return this; }
}

const STAGES = [
  { name: 'はじめての くさはら', e: '🌼', c1: '#7ccf5e', c2: '#3f8a33', w: 150, th: 'grass', make: (c) => c
    .plaza(190).f(620, { s: 3 }).turn(-50).f(480, { s: 2, side: 50 }).turn(50).f(200)
    .plaza(220).bump(20, 0, 40).f(480, { s: 1 }).turn(-90).f(420, { s: 2, side: 60 }).jump(220).f(260, { s: 1 })
    .turn(-60).f(520, { s: 2, side: 60 }).turn(60).f(420).end(220) },
  { name: 'ねこの さんぽみち', e: '🐱', c1: '#ffb35c', c2: '#c9742a', w: 130, th: 'autumn', make: (c) => c
    .plaza(180).f(480, { s: 2 }).turn(-90).f(560, { s: 1 }).cat(265).f(560, { s: 2, side: 40 })
    .seesaw(380, 82, true).f(200).turn(70).f(560, { s: 3, side: 55 }).bump(-380, 45, 30).bump(-190, -45, 30)
    .turn(-70).f(220).seesaw(380, 88).f(260).turn(-75).f(520, { s: 1 }).cat(250).turn(40).f(600, { s: 1 }).end(210) },
  { name: 'こおりと ひのたま', e: '🔥', c1: '#ff6a3d', c2: '#b8401c', w: 122, th: 'ice', make: (c) => c
    .plaza(175).f(520, { s: 2 }).plaza(190).branch(80, (b) => b.f(430, { s: 1 }).plaza(160).fire())
    .f(330).ice().f(330, { s: 1 }).turn(-80).f(330).fan(680, 1.6, 2.3, 900, 2).turn(80).f(420, { s: 1 }).plaza(190)
    .branch(-80, (b) => b.f(420, { s: 1 }).plaza(160).fire()).f(300).ice().f(170).ice().f(170).ice().f(300, { s: 1 })
    .turn(85).f(360).fan(700, 2, 2, 1050, 1).turn(-85).f(300).jump(240).f(280).end(200) },
  { name: 'ゆきだま やま', e: '⛄', c1: '#6db8ff', c2: '#2f74bd', w: 116, th: 'snow', make: (c) => c
    .plaza(175).f(420, { s: 2 }).snowF(520, { s: 2, side: 40 }).snowP(250).f(420).river(170).f(260, { s: 1 })
    .turn(-90).f(360, { s: 1 }).spin(210, 66, 3, 3.2).f(420, { s: 2, side: 35 }).turn(-80).f(360)
    .bump(-240, 42, 28).bump(-90, -42, 28).snowF(420, { s: 1 }).snowP(230).turn(80).f(470).river(190).f(240)
    .spin(220, 62, 2.4, 2.8).f(380, { s: 1 }).end(200) },
  { name: 'おしろへ だいぼうけん', e: '🏰', c1: '#9b5cff', c2: '#5a2bb3', w: 108, th: 'night', make: (c) => c
    .plaza(170).f(420, { s: 1 }).plaza(185).branch(-85, (b) => b.f(260).jump(210, true).f(120).plaza(160).fire())
    .f(320).ice().f(280, { s: 1 }).ice().f(300).turn(-75).f(320).spin(215, 58, 2, 2.5).f(300, { s: 1 })
    .turn(75).f(300).fan(720, 2.1, 1.9, 1100, 1).turn(-75).f(320).seesaw(420, 74).f(280, { s: 1 })
    .turn(-85).f(420).snowF(520, { s: 2, side: 35 }).snowP(240).f(430).river(190).f(300, { s: 1 })
    .turn(85).f(380).jump(250).f(240).spin(225, 56, 1.8, 2.2).f(420, { s: 1 }).cat(245).f(560, { s: 1 }).end(210) },
];

// いろ: g1,g2 くさ / p1 みち / p2 みちの ふち / b1〜b3 しげみ（かげ・なか・ひかり） / t1〜t3 き / pit たに / wa みず
const THEMES = {
  grass:  { g1: '#8ed36a', g2: '#82c95f', p1: '#f6e6b4', p2: '#d9bd7c', b1: '#3f8f3c', b2: '#58b04c', b3: '#86d469', t1: '#2f8040', t2: '#4aa650', t3: '#7fce68', pit: ['#5a7f6a', '#2f5a5c'], fl: ['#ffffff', '#ffd84f', '#ff9ac0'] },
  autumn: { g1: '#e2c26a', g2: '#d8b65d', p1: '#fbeccb', p2: '#d3a56a', b1: '#b4552a', b2: '#db7a35', b3: '#f6a84c', t1: '#a83e26', t2: '#d9602f', t3: '#f5963f', pit: ['#8a6a52', '#54403f'], fl: ['#ff7a4a', '#fff1c0', '#d9482f'] },
  ice:    { g1: '#a8dfe6', g2: '#9bd5df', p1: '#f1f6fb', p2: '#93b9d6', b1: '#3c86a8', b2: '#57aecb', b3: '#9be0ee', t1: '#2d7596', t2: '#469fbc', t3: '#8bd5e4', pit: ['#4f86a8', '#25486f'], fl: ['#ffffff', '#d2f6ff', '#b9a8ff'] },
  snow:   { g1: '#e4eff7', g2: '#d9e7f2', p1: '#e9cfa3', p2: '#b98f5e', b1: '#4f8a76', b2: '#6fae92', b3: '#f4fbff', t1: '#2f6f5e', t2: '#4d9078', t3: '#ffffff', pit: ['#7d95b5', '#42587f'], fl: ['#ffffff', '#ffffff', '#c4dcf2'] },
  night:  { g1: '#4a4d92', g2: '#434688', p1: '#e3d3f7', p2: '#8d74c4', b1: '#33306f', b2: '#5a4aa8', b3: '#a07be8', t1: '#2b2a66', t2: '#4b3f98', t3: '#8f6ee0', pit: ['#26244f', '#12122e'], fl: ['#fff3a0', '#ffd0f4', '#a8f0ff'], dark: 1 },
};

function buildStage(n) {
  const s = STAGES[n], c = new Course(s.w); s.make(c);
  const st = { name: s.name, th: THEMES[s.th], thName: s.th, segs: c.segs, things: c.things, stars: c.stars, snow: c.snow, goal: c.goal, start: [0, 0], bushes: [], trees: [], flowers: [] };
  // かざり。まいかい おなじ ように ならぶ らんすう
  let a = 7919 * (n + 1); const rnd = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
  const inside = (x, y) => { let b = -1e9; for (const g of st.segs) { const dx = g.x2 - g.x1, dy = g.y2 - g.y1, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((x - g.x1) * dx + (y - g.y1) * dy) / l)) : 0; b = Math.max(b, g.w - Math.hypot(x - g.x1 - dx * k, y - g.y1 - dy * k)); } return b; };
  const pits = st.things.filter(o => /jump|seesaw|spin|river/.test(o.kind));
  const inPit = (x, y, m) => pits.some(o => { const dx = x - o.x, dy = y - o.y; if (o.kind === 'spin') return Math.hypot(dx, dy) < o.R + m; const u = dx * Math.cos(o.a) + dy * Math.sin(o.a), v = -dx * Math.sin(o.a) + dy * Math.cos(o.a); return Math.abs(u) < o.gap / 2 + m && Math.abs(v) < PIT_LEN + m; });
  const OUT = 20, near = new Map(), key = (x, y) => Math.round(x / 40) + ',' + Math.round(y / 40);
  const bush = (x, y) => {
    if (inside(x, y) > -OUT + 2 || inPit(x, y, 12)) return;
    const i = Math.round(x / 40), j = Math.round(y / 40); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const b of near.get((i + p) + ',' + (j + q)) || []) if (Math.hypot(b.x - x, b.y - y) < 33) return;
    const b = { x, y, r: 25 + rnd() * 8 }; st.bushes.push(b); const k = key(x, y); near.has(k) ? near.get(k).push(b) : near.set(k, [b]);
  };
  for (const g of st.segs) {
    const d = Math.atan2(g.y2 - g.y1, g.x2 - g.x1), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1), w = g.w + OUT;
    for (let t = 0; t <= L; t += 38) for (const m of [-1, 1]) bush(g.x1 + Math.cos(d) * t - Math.sin(d) * w * m, g.y1 + Math.sin(d) * t + Math.cos(d) * w * m);
    const k = Math.ceil(w * Math.PI * 2 / 38); for (const [x, y] of [[g.x1, g.y1], [g.x2, g.y2]]) for (let i = 0; i < k; i++) bush(x + Math.cos(i / k * Math.PI * 2) * w, y + Math.sin(i / k * Math.PI * 2) * w);
  }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const g of st.segs) { x0 = Math.min(x0, g.x1, g.x2); x1 = Math.max(x1, g.x1, g.x2); y0 = Math.min(y0, g.y1, g.y2); y1 = Math.max(y1, g.y1, g.y2); }
  st.box = [x0, y0, x1, y1];
  const M = 800, N = (x1 - x0 + M * 2) * (y1 - y0 + M * 2) / 26000;
  const fans = st.things.filter(o => o.kind === 'fan');
  for (let i = 0; i < N; i++) {
    const x = x0 - M + rnd() * (x1 - x0 + M * 2), y = y0 - M + rnd() * (y1 - y0 + M * 2), d = -inside(x, y);
    if (d > 1100 || d < 62 || inPit(x, y, 60)) continue;
    if (fans.some(o => Math.hypot(x - o.x - Math.cos(o.a) * (o.len / 2 + o.w + 70), y - o.y - Math.sin(o.a) * (o.len / 2 + o.w + 70)) < 190)) continue;
    if (d > 105 && rnd() < 0.5 && !st.trees.some(t => Math.hypot(t.x - x, t.y - y) < 105)) st.trees.push({ x, y, r: 52 + rnd() * 26, k: Math.floor(rnd() * 3) });
    else st.flowers.push({ x, y, c: Math.floor(rnd() * 3), r: 7 + rnd() * 4 });
  }
  return st;
}
const PIT_LEN = 420; // たに・かわの ながさの はんぶん
