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
// 6 からは あたらしい しかけで もういちど やさしく（ひろい みち）はじめ、10 と 15 で まとめる。
//   6 みずうみ … つるつるの ゆか（とまりにくい）
//   7 そら     … ふうせんで たにを こえる。あとの ほうは たにが ひろく、かぜも ふく
//   8 ジャングル … いかだに のる。さいごは 2つ つづけて のりつぐ
//   9 どうくつ … いわに なると ブロックを くだけて、かぜにも まけない
//  10 ゆうえんち … うごく ゆか ＋ 6〜9 の まとめ
//  11 まほうの もり … ワープ。わきみちの ワープの さきには ほしが ある
//  12 おもちゃの しろ … スイッチと とびら。とちゅうから じかんで しまる
//  13 ひつじの のはら … よこぎる ひつじを よけて すすむ
//  14 かざん   … ふきだす ほのおの タイミング。いわと ほそい はしも でる
//  15 うちゅう … ぜんぶの まとめ
class Course {
  constructor(w) { this.w = w; this.x = 0; this.y = 0; this.d = 0; this.segs = []; this.things = []; this.stars = []; this.snow = []; this.slip = []; this.opt = 0; }
  at(f, s = 0) { const c = Math.cos(this.d), q = Math.sin(this.d); return [this.x + c * f - q * s, this.y + q * f + c * s]; }
  turn(deg) { this.d += deg * Math.PI / 180; return this; }
  seg(len, w = this.w) { const [x, y] = this.at(len); this.segs.push({ x1: this.x, y1: this.y, x2: x, y2: y, w, opt: this.opt }); return this; }
  go(len) { [this.x, this.y] = this.at(len); return this; }
  f(len, o = {}) { // みち。s: ほしの かず、side: ほしを さゆうに ずらす
    this.seg(len, o.w); const n = o.s || 0;
    for (let i = 0; i < n; i++) { const [x, y] = this.at(len * (i + 1) / (n + 1), (o.side || 0) * (i % 2 ? -1 : 1)); this.stars.push({ x, y }); }
    return this.go(len);
  }
  plaza(r) { this.segs.push({ x1: this.x, y1: this.y, x2: this.x, y2: this.y, w: r, opt: this.opt }); return this; }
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
  fan(len, on, off, pow, s = 0) { return this.fanAt(len, on, off, pow).f(len, { s, side: 40 }); }
  fanAt(len, on, off, pow) { this.put('fan', { len, w: this.w, on, off, pow, blow: 0, rot: 0 }, len / 2); return this; }
  ice() { this.put('ice', { w: this.w, hp: 1 }); return this; }
  fire() { this.put('fire'); return this; }
  cat(r) { this.plaza(r); this.put('cat', { st: 'sleep', ear: 0, paw: 0, n: 0, back: this.at(-r - 130), r }); return this; }
  snowF(len, o) { const [x, y] = this.at(len); this.snow.push({ x1: this.x, y1: this.y, x2: x, y2: y, w: this.w - 12 }); return this.f(len, o); }
  snowP(r) { this.snow.push({ x1: this.x, y1: this.y, x2: this.x, y2: this.y, w: r - 12 }); return this.plaza(r); }
  slipF(len, o) { const [x, y] = this.at(len); this.slip.push({ x1: this.x, y1: this.y, x2: x, y2: y, w: this.w - 12 }); return this.f(len, o); }
  slipP(r) { this.slip.push({ x1: this.x, y1: this.y, x2: this.x, y2: this.y, w: r - 12 }); return this.plaza(r); }
  gap(gap, s = 0) { // ふうせんで こえる ひろい たに
    const L = gap + 120; this.put('gap', { gap, w: this.w, back: this.at(-this.lead || -120), front: this.at(L + 60) }, L / 2);
    return this.f(L, { s, side: 30 });
  }
  balloon(lead) { this.lead = lead + 150; this.put('pad', { form: 'balloon' }); return this.f(lead); } // lead: たに までの みち
  rock() { this.put('pad', { form: 'rock' }); return this; }
  block() { this.put('block', { w: this.w, hp: 1 }); return this; }
  raft(gap, len, w, stop, move) {
    const m = this.w * 0.9, L = m * 2 + gap; this.put('raft', { gap, len, w, stop, move, wet: 1, u: -gap / 2 + len / 2, du: 0, back: this.at(-40), front: this.at(L + 40) }, L / 2);
    return this.seg(L, w + 24).go(L);
  }
  belt(len, pow, s = 0) { this.put('belt', { len, w: this.w - 10, pow }, len / 2); return this.f(len, { s, side: 40 }); } // pow が マイナスなら ぎゃくむき
  pipe(id) { this.plaza(150); this.put('warp', { id }); return this; }
  move(x, y) { this.x += x; this.y += y; return this; }
  sw(id, time = 0) { this.put('sw', { id, time }); return this; } // time: ひらいて いる びょうすう（0 は ずっと）
  gate(id) { this.put('gate', { id, w: this.w, k: 0 }); return this; }
  walker(f, span, spd, phase = 0, skin = 'sheep') { this.put('walker', { span, spd, phase, skin, r: 36, v: 0 }, f); return this; }
  geyser(f, on, off, phase = 0, s = 0) { this.put('geyser', { on, off, phase, r: 62, back: this.at(f - 190), blow: 0 }, f, s); return this; }
  side(deg, fn) { this.opt = 1; this.branch(deg, fn); this.opt = 0; return this; } // よりみち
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
  { name: 'おしろへ だいぼうけん', e: '🏰', c1: '#9b5cff', c2: '#5a2bb3', w: 108, th: 'night', castle: 1, make: (c) => c
    .plaza(170).f(420, { s: 1 }).plaza(185).branch(-85, (b) => b.f(260).jump(210, true).f(120).plaza(160).fire())
    .f(320).ice().f(280, { s: 1 }).ice().f(300).turn(-75).f(320).spin(215, 58, 2, 2.5).f(300, { s: 1 })
    .turn(75).f(300).fan(720, 2.1, 1.9, 1100, 1).turn(-75).f(320).seesaw(420, 74).f(280, { s: 1 })
    .turn(-85).f(420).snowF(520, { s: 2, side: 35 }).snowP(240).f(430).river(190).f(300, { s: 1 })
    .turn(85).f(380).jump(250).f(240).spin(225, 56, 1.8, 2.2).f(420, { s: 1 }).cat(245).f(560, { s: 1 }).end(210) },
  { name: 'つるつる みずうみ', e: '🐧', c1: '#5bc8e8', c2: '#2585a8', w: 150, th: 'lake', make: (c) => c
    .plaza(190).f(350, { s: 1 }).slipF(600, { s: 2, side: 50 }).f(260).turn(-90).f(300).slipF(700, { s: 2, side: 60 }).bump(-350, 0, 34).bump(-90, 40, 34)
    .f(260).turn(90).f(380).slipP(300).bump(0, 0, 44).slipF(520, { s: 2, side: 50 }).walker(-170, 80, 1, 0, 'penguin').f(280).turn(-90).f(260).jump(230).f(300, { s: 1 })
    .slipF(420, { s: 2, side: 50 }).f(260).end(220) },
  { name: 'ふうせん そらの たび', e: '🎈', c1: '#ff7a9c', c2: '#c43e63', w: 142, th: 'sky', make: (c) => c
    .plaza(190).f(400, { s: 2 }).balloon(200).gap(420).f(320, { s: 1 }).turn(-90).f(360, { s: 1 }).plaza(190).balloon(190).gap(760, 2).f(320)
    .turn(80).f(360, { s: 1 }).fanAt(900, 1.7, 2.2, 620).balloon(200).gap(460, 1).f(120).turn(-80).f(330).bump(-150, 0, 34).f(260, { s: 1 }).balloon(180).gap(520, 1).f(300).end(210) },
  { name: 'いかだの ジャングル', e: '🐸', c1: '#4fb86a', c2: '#26783c', w: 134, th: 'jungle', make: (c) => c
    .plaza(180).f(380, { s: 2 }).raft(420, 200, 84, 2.4, 2.6).f(300, { s: 1 }).turn(-90).f(520, { s: 2, side: 50 }).bump(-340, 45, 32).bump(-160, -45, 32)
    .raft(560, 190, 78, 2, 3).f(280, { s: 1 }).turn(80).f(460, { s: 1 }).walker(-190, 70, 1.1, 0, 'frog').raft(400, 180, 76, 2, 2.2).f(120).raft(420, 170, 72, 1.8, 2.2)
    .f(300, { s: 1 }).turn(-80).f(420, { s: 1 }).jump(240).f(260, { s: 1 }).end(200) },
  { name: 'ごろごろ いわの どうくつ', e: '🪨', c1: '#a08a78', c2: '#68564a', w: 128, th: 'cave', make: (c) => c
    .plaza(180).f(440, { s: 1 }).plaza(190).branch(85, (b) => b.f(420, { s: 1 }).plaza(165).rock()).f(320).block().f(300, { s: 1 }).turn(-85).f(320)
    .fan(700, 3, 1.2, 1500, 2).turn(85).f(320).block().f(170).block().f(170).block().f(320, { s: 1 }).seesaw(400, 84, true).f(260).turn(-80).f(360, { s: 1 })
    .jump(240).f(260).plaza(190).branch(85, (b) => b.f(400, { s: 1 }).plaza(165).rock()).f(320).block().f(260, { s: 2 }).block().f(260).end(200) },
  { name: 'びゅんびゅん ゆうえんち', e: '🎡', c1: '#ff8a3c', c2: '#c25512', w: 124, th: 'park', make: (c) => c
    .plaza(180).f(300, { s: 1 }).belt(520, 900, 2).f(60).jump(280).f(320).turn(-90).f(300).belt(420, -380, 1).f(240).spin(215, 64, 2.4, 2.8).f(320, { s: 1 })
    .turn(85).f(320).slipF(520, { s: 2, side: 40 }).bump(-340, 40, 30).bump(-150, -40, 30).f(320).balloon(180).gap(520, 1).f(300).turn(-85).f(320).raft(460, 180, 74, 1.9, 2.3)
    .f(260).belt(460, 800, 2).f(280).end(210) },
  { name: 'ワープの まほうの もり', e: '🍄', c1: '#c06be0', c2: '#7f35a0', w: 136, th: 'magic', make: (c) => c
    .plaza(180).f(420, { s: 2 }).pipe('a').move(900, 0).pipe('a').f(480, { s: 2 }).turn(-90).f(420).plaza(210).side(90, (b) => b.f(420).pipe('x').move(900, 0).pipe('x').f(420, { s: 2 }).plaza(170))
    .f(460, { s: 1 }).pipe('b').move(-1300, 0).pipe('b').f(420, { s: 1 }).bump(-200, 0, 34).turn(-80).f(420).pipe('c').move(0, -1000).pipe('c').turn(80).f(420, { s: 1 })
    .spin(215, 62, 2.4, 2.6).f(360, { s: 1 }).turn(80).f(420).pipe('d').move(1000, 0).pipe('d').turn(-80).f(420).end(200) },
  { name: 'スイッチ おもちゃの しろ', e: '🧸', c1: '#4a90e2', c2: '#28589a', w: 122, th: 'toy', castle: 1, make: (c) => c
    .plaza(180).f(460, { s: 1 }).plaza(185).branch(85, (b) => b.f(400, { s: 1 }).plaza(160).sw('r')).f(320).gate('r').f(420, { s: 1 }).turn(-85).f(300).sw('b', 7).f(560, { s: 2, side: 40 }).gate('b')
    .f(360).turn(85).f(360).plaza(185).branch(-85, (b) => b.f(260).jump(220, true).f(140, { s: 1 }).plaza(165).sw('g')).f(340).gate('g').f(300, { s: 1 }).seesaw(400, 80).f(280).turn(-85).f(300)
    .sw('y', 6).f(560, { s: 2, side: 40 }).bump(-380, 40, 28).bump(-190, -40, 28).gate('y').f(300, { s: 1 }).end(210) },
  { name: 'ひつじの おさんぽみち', e: '🐑', c1: '#8fcf6a', c2: '#4f8f34', w: 132, th: 'spring', make: (c) => c
    .plaza(180).f(700, { s: 2 }).walker(-280, 80, 0.9).turn(-85).f(860, { s: 2, side: 40 }).walker(-560, 82, 1.2).walker(-260, 82, 1.2, 3.14).turn(85).f(320)
    .belt(560, 620, 2).walker(-60, 82, 1.4).f(320).cat(255).f(600, { s: 1 }).turn(-85).f(300).seesaw(400, 78).f(260, { s: 1 }).turn(-80).f(980, { s: 2, side: 40 })
    .walker(-720, 84, 1.6).walker(-490, 84, 1.6, 2.1).walker(-260, 84, 1.6, 4.2).turn(80).f(360).end(210) },
  { name: 'どっかん かざん', e: '🌋', c1: '#ff5a2e', c2: '#a82a10', w: 114, th: 'volcano', make: (c) => c
    .plaza(175).f(640, { s: 2 }).geyser(-260, 1.4, 2.4).turn(-85).f(900, { s: 2, side: 40 }).geyser(-600, 1.3, 2.1).geyser(-280, 1.3, 2.1, 1.7).jump(250).f(300, { s: 1 }).spin(215, 58, 2, 2.4).f(320)
    .turn(80).f(340).plaza(185).branch(85, (b) => b.f(400, { s: 1 }).plaza(160).rock()).f(320).block().f(260).block().f(280, { s: 1 }).seesaw(420, 74).f(300).turn(-80).f(300)
    .raft(480, 170, 70, 1.7, 2.1).f(980, { s: 2, side: 30 }).geyser(-760, 1.2, 1.8).geyser(-500, 1.2, 1.8, 1).geyser(-240, 1.2, 1.8, 2).f(200, { s: 1 }).end(200) },
  { name: 'にじいろ うちゅう', e: '🚀', c1: '#6a5cff', c2: '#33269e', w: 108, th: 'space', castle: 1, make: (c) => c
    .plaza(175).f(280).belt(460, 900, 1).f(60).jump(280).f(300).turn(-85).f(320, { s: 1 }).plaza(185).branch(-85, (b) => b.f(400, { s: 1 }).plaza(160).rock()).f(320).block().f(200).fan(760, 2.6, 1.4, 1500, 1)
    .turn(85).f(320).sw('r', 7).f(600, { s: 1 }).walker(-300, 60, 1.4, 0, 'alien').gate('r').f(340).pipe('a').move(900, 0).pipe('a').turn(-85).f(360).slipF(520, { s: 1 }).bump(-260, 0, 30).f(260)
    .snowF(560, { s: 1 }).snowP(240).f(420).river(190).f(300).turn(-85).f(340, { s: 1 }).raft(480, 170, 68, 1.6, 2).f(320).turn(85).f(300).balloon(180).gap(640, 1).f(620, { s: 1 }).geyser(-420, 1.2, 1.8).geyser(-180, 1.2, 1.8, 1.2)
    .spin(225, 56, 1.8, 2.1).f(420, { s: 1 }).cat(245).f(600, { s: 1 }).end(220) },
];

// いろ: g1,g2 くさ / p1 みち / p2 みちの ふち / b1〜b3 しげみ（かげ・なか・ひかり） / t1〜t3 き / pit たに / wa みず
const THEMES = {
  grass:  { g1: '#8ed36a', g2: '#82c95f', p1: '#f6e6b4', p2: '#d9bd7c', b1: '#3f8f3c', b2: '#58b04c', b3: '#86d469', t1: '#2f8040', t2: '#4aa650', t3: '#7fce68', pit: ['#5a7f6a', '#2f5a5c'], fl: ['#ffffff', '#ffd84f', '#ff9ac0'] },
  autumn: { g1: '#e2c26a', g2: '#d8b65d', p1: '#fbeccb', p2: '#d3a56a', b1: '#b4552a', b2: '#db7a35', b3: '#f6a84c', t1: '#a83e26', t2: '#d9602f', t3: '#f5963f', pit: ['#8a6a52', '#54403f'], fl: ['#ff7a4a', '#fff1c0', '#d9482f'] },
  ice:    { g1: '#a8dfe6', g2: '#9bd5df', p1: '#f1f6fb', p2: '#93b9d6', b1: '#3c86a8', b2: '#57aecb', b3: '#9be0ee', t1: '#2d7596', t2: '#469fbc', t3: '#8bd5e4', pit: ['#4f86a8', '#25486f'], fl: ['#ffffff', '#d2f6ff', '#b9a8ff'] },
  snow:   { g1: '#e4eff7', g2: '#d9e7f2', p1: '#e9cfa3', p2: '#b98f5e', b1: '#4f8a76', b2: '#6fae92', b3: '#f4fbff', t1: '#2f6f5e', t2: '#4d9078', t3: '#ffffff', pit: ['#7d95b5', '#42587f'], fl: ['#ffffff', '#ffffff', '#c4dcf2'] },
  lake:   { g1: '#bfe6ee', g2: '#b2dde8', p1: '#fdf3dc', p2: '#d8bd90', b1: '#3f8f9c', b2: '#5cb5bd', b3: '#f2fdff', t1: '#2f7f86', t2: '#4aa5a6', t3: '#eafcff', pit: ['#4a8fb0', '#235a80'], fl: ['#ffffff', '#ffe28a', '#ffb3d0'] },
  sky:    { g1: '#8fd0ff', g2: '#84c8fb', p1: '#fffaf0', p2: '#f2c9d8', b1: '#c3dcf5', b2: '#ffffff', b3: '#ffe3ee', t1: '#b5d3f2', t2: '#ffffff', t3: '#ffe9f2', pit: ['#5aa5e8', '#2f78c8'], fl: ['#ffffff', '#fff2a8', '#ffc2da'] },
  jungle: { g1: '#5fb85a', g2: '#55ac51', p1: '#ecd6a0', p2: '#b98d4f', b1: '#1f6b3a', b2: '#2f8f4a', b3: '#7ed053', t1: '#17563a', t2: '#26804a', t3: '#5fc05a', pit: ['#4f7a4a', '#26482f'], fl: ['#ff6f91', '#ffd23f', '#ff9a3c'] },
  cave:   { g1: '#7d7488', g2: '#746b80', p1: '#e6d9c8', p2: '#a68f7c', b1: '#4a4358', b2: '#685e78', b3: '#a598b8', t1: '#433c50', t2: '#5f566e', t3: '#8fd8e0', pit: ['#4a4058', '#221c30'], fl: ['#9fe8f0', '#ffd98a', '#d6b3ff'] },
  park:   { g1: '#ffd9a0', g2: '#ffcf8e', p1: '#fffdf4', p2: '#ff9fb0', b1: '#d8477a', b2: '#ff6f9f', b3: '#ffd0e0', t1: '#2f9fb8', t2: '#4cc6d8', t3: '#fff3a0', pit: ['#8a6ac8', '#533a94'], fl: ['#ffffff', '#ff8aa8', '#6fd6e8'] },
  magic:  { g1: '#79b58c', g2: '#6eaa82', p1: '#f4e6fb', p2: '#b78ad0', b1: '#6a3a90', b2: '#9456c0', b3: '#dca6f5', t1: '#4a3480', t2: '#7450b0', t3: '#ff9ad8', pit: ['#5a4a88', '#2f2458'], fl: ['#ffb3e6', '#fff3a0', '#a8f5e0'] },
  toy:    { g1: '#a5dcc8', g2: '#98d3bd', p1: '#fff3d6', p2: '#e0a05a', b1: '#c23b3b', b2: '#ec5a55', b3: '#ffb3a0', t1: '#2f62b8', t2: '#4a86e0', t3: '#ffdf5a', pit: ['#6a82b8', '#3a4c80'], fl: ['#ffffff', '#ffdf5a', '#ff8a80'] },
  spring: { g1: '#a6de7c', g2: '#9ad66f', p1: '#fdf0cf', p2: '#d6b97c', b1: '#4d9a4a', b2: '#6dbb5a', b3: '#ffc6dd', t1: '#d8709a', t2: '#f59abd', t3: '#ffdbe8', pit: ['#6a9478', '#3a6660'], fl: ['#ffffff', '#ffd84f', '#ff9ac0'] },
  volcano: { g1: '#6a4a48', g2: '#614241', p1: '#ecd0b0', p2: '#a86a48', b1: '#3a2628', b2: '#5a3a38', b3: '#ff8a4a', t1: '#33211f', t2: '#523431', t3: '#ff7a3a', pit: ['#ff7a2a', '#e03a14'], liquid: '#ff6a1f', fl: ['#ffb04a', '#ff7a4a', '#ffe08a'] },
  space:  { g1: '#241f52', g2: '#1f1a49', p1: '#dfe6ff', p2: '#7f9cff', b1: '#3a2f8a', b2: '#6a5ce0', b3: '#7ff0e8', t1: '#7a3a9a', t2: '#c45ac0', t3: '#ffc0f0', pit: ['#141034', '#07051a'], fl: ['#fff3a0', '#ffffff', '#8ff0ff'], dark: 1 },
  night:  { g1: '#4a4d92', g2: '#434688', p1: '#e3d3f7', p2: '#8d74c4', b1: '#33306f', b2: '#5a4aa8', b3: '#a07be8', t1: '#2b2a66', t2: '#4b3f98', t3: '#8f6ee0', pit: ['#26244f', '#12122e'], fl: ['#fff3a0', '#ffd0f4', '#a8f0ff'], dark: 1 },
};

function buildStage(n) {
  const s = STAGES[n], c = new Course(s.w); s.make(c);
  const st = { name: s.name, th: THEMES[s.th], thName: s.th, castle: s.castle, slip: c.slip, segs: c.segs, things: c.things, stars: c.stars, snow: c.snow, goal: c.goal, start: [0, 0], bushes: [], trees: [], flowers: [] };
  // かざり。まいかい おなじ ように ならぶ らんすう
  let a = 7919 * (n + 1); const rnd = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
  const inside = (x, y) => { let b = -1e9; for (const g of st.segs) { const dx = g.x2 - g.x1, dy = g.y2 - g.y1, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((x - g.x1) * dx + (y - g.y1) * dy) / l)) : 0; b = Math.max(b, g.w - Math.hypot(x - g.x1 - dx * k, y - g.y1 - dy * k)); } return b; };
  // ほしが きのこに かくれたら、ちかくの あいている ところへ ずらす
  const free = (x, y) => inside(x, y) > 34 && !st.things.some(o => o.kind === 'bump' && Math.hypot(o.x - x, o.y - y) < o.r + 52);
  for (const p of st.stars) if (!free(p.x, p.y)) find: for (let d = 20; d < 200; d += 15) for (let i = 0; i < 12; i++) { const x = p.x + Math.cos(i * Math.PI / 6) * d, y = p.y + Math.sin(i * Math.PI / 6) * d; if (free(x, y)) { p.x = x; p.y = y; break find; } }
  const pits = st.things.filter(o => /jump|seesaw|spin|river|gap|raft/.test(o.kind));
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
