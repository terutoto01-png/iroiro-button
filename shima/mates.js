// しまぐらし の なかまの きまり（クリスマスツリー・ペット）。サーバーと がめんで おなじ ものを つかう。
// じゅうにんの なかよしは rules.js（プレゼントの しごとと いっしょに すすむので）
import * as R from './rules.js?v=51';
import { TINTS } from './garden.js?v=29';
const { hash, ITEMS, dayOf, G } = R;
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const add = (P, k, n) => { P.bag[k] = (P.bag[k] || 0) + n; if (P.bag[k] <= 0) delete P.bag[k]; };

// ---- 🎄 みんなの ツリー（ほんとうの 12月 だけ） ----
export const TREE = { x: 44.3, y: 38 }, TREE_MAX = 60, TREE_EACH = 15;
export const ORNS = { ball: 'たま', star: 'ほし', bell: 'ベル', candy: 'あめの つえ', heart: 'ハート', sock: 'くつした', flake: 'ゆきの けっしょう', bow: 'リボン' };
export const LIGHTS = ['にじいろ', 'あたたかい いろ', 'ゆきの いろ', 'けす'];
const jst = (now) => new Date(now + R.JST);
export const treeOn = (now) => jst(now).getUTCMonth() === 11;
export const treeYear = (now) => jst(now).getUTCFullYear();
export const GIFTS = [{ d: 24, k: 'mtree', money: 300 }, { d: 25, k: 'globe', money: 300 }]; // 24にちと 25にちから（12月の あいだは あとからでも もらえる）
export const giftReady = (now, n) => treeOn(now) && jst(now).getUTCDate() >= GIFTS[n].d;
export const gotGift = (P, now, n) => P.xm?.y === treeYear(now) && P.xm.g.includes(n);
export const eve = (now) => treeOn(now) && [24, 25].includes(jst(now).getUTCDate());
export const newTree = (y) => ({ y, o: [], n: 0, top: 2, li: 0 });
export function runTree(S, P, m, now) {
  const no = (why) => ({ why }), Q = S.tree; if (!treeOn(now)) return no('off');
  if (m.a === 'put') {
    if (!own(ORNS, m.k) || !whole(m.c, 0, TINTS.length - 1) || !Number.isFinite(m.x) || !Number.isFinite(m.y) || Math.abs(m.x) > 1 || m.y < 0 || m.y > 1) return no('item');
    if (Q.o.length >= TREE_MAX) return no('full'); if (Q.o.filter((e) => e.own === P.id).length >= TREE_EACH) return no('each');
    const e = { id: ++Q.n, k: m.k, x: +m.x.toFixed(3), y: +m.y.toFixed(3), c: m.c, own: P.id }; Q.o.push(e); return { ok: 1, put: e };
  }
  if (m.a === 'lift') { const e = Q.o.find((q) => q.id === m.id); if (!e) return no('gone'); if (e.own !== P.id) return no('owner'); Q.o = Q.o.filter((q) => q !== e); return { ok: 1, del: e.id }; }
  if (m.a === 'set') { if (whole(m.top, 0, TINTS.length - 1)) Q.top = m.top; if (whole(m.li, 0, LIGHTS.length - 1)) Q.li = m.li; return { ok: 1, set: { top: Q.top, li: Q.li } }; }
  if (m.a === 'gift') {
    const g = whole(m.n, 0, GIFTS.length - 1) && GIFTS[m.n]; if (!g || !giftReady(now, m.n)) return no('wait'); if (gotGift(P, now, m.n)) return no('again');
    const y = treeYear(now); P.xm = P.xm?.y === y ? P.xm : { y, g: [] }; P.xm.g.push(m.n); add(P, g.k, 1); P.money += g.money; return { ok: 1, got: g.k, money: g.money };
  }
  return no('item');
}

// ---- 🎍 おしょうがつ（ほんとうの 1がつ 1〜7にち。ツリーと おなじ ところ） ----
export const nyOn = (now) => jst(now).getUTCMonth() === 0 && jst(now).getUTCDate() <= 7;
export const KUJI = [['だいきち', 300, 'さいこうの 1ねんに なりそう！'], ['ちゅうきち', 200, 'いいこと いっぱい！'], ['しょうきち', 150, 'ちいさな しあわせ みつかるよ'], ['きち', 120, 'のんびり いこう'], ['すえきち', 100, 'これから どんどん よくなるよ']];
export const TOSHI = 500, KUJI_MOCHI = 3; // おとしだま・おみくじ 3かいめで かがみもち
const nyOf = (P, now) => (P.ny?.y === treeYear(now) ? P.ny : { y: treeYear(now), t: 0, d: 0, n: 0 });
export const gotToshi = (P, now) => !!nyOf(P, now).t;
export const drewKuji = (P, now) => nyOf(P, now).d === jst(now).getUTCDate();
export const kujiLeft = (P, now) => Math.max(0, KUJI_MOCHI - nyOf(P, now).n);
export function runNew(S, P, m, now) {
  if (!nyOn(now)) return { why: 'off' }; const q = nyOf(P, now), d = jst(now).getUTCDate();
  if (m.a === 'toshi') { if (q.t) return { why: 'again' }; P.ny = { ...q, t: 1 }; P.money += TOSHI; add(P, 'kado', 1); return { ok: 1, got: 'kado', money: TOSHI }; }
  if (q.d === d) return { why: 'again' };
  let id = 0; for (const c of String(P.id)) id = (id * 31 + c.charCodeAt(0)) % 99991;
  const k = Math.min(KUJI.length - 1, Math.floor(hash(S.seed, id, q.y * 400 + d, 93) * KUJI.length)), n = q.n + 1;
  P.ny = { ...q, d, n }; P.money += KUJI[k][1]; if (n === KUJI_MOCHI) add(P, 'mochi', 1);
  return { ok: 1, kuji: k, money: KUJI[k][1], got: n === KUJI_MOCHI ? 'mochi' : undefined };
}
// としこし: 12/31 の さいごの 1ぷんは かずを かぞえ、1/1 は 0じに 1ぷんかん、そのあと 1じかんごとに 20びょう 花火。とけいで きまるので つうしんは いらない
const DAY_REAL = 86400000;
export const countdown = (now) => { const l = DAY_REAL - ((now + R.JST) % DAY_REAL), j = jst(now); return j.getUTCMonth() === 11 && j.getUTCDate() === 31 && l <= 60000 ? Math.ceil(l / 1000) : 0; };
export const nyFire = (now) => { const j = jst(now); return j.getUTCMonth() === 0 && j.getUTCDate() === 1 && (now + R.JST) % 3600000 < (j.getUTCHours() ? 20000 : 60000); };

// ---- 🐾 ペット ----
// ひとり 6しゅるいまで。1ぴきが いっしょに あるき、ほかの こは いえで まっている
export const PETS = { dog: 'いぬ', cat: 'ねこ', rabbit: 'うさぎ', chick: 'ひよこ', penguin: 'ペンギン', hamster: 'ハムスター' };
export const COATS = ['#fff6e6', '#f2c48a', '#d98a4a', '#8a5a3c', '#4a4550', '#b9bcc6', '#ffd95c', '#ffb3c6', '#9ad4f0', '#b8a0e8'];
export const MARKS = ['むじ', 'ぶち', 'しま', 'くつした'];
export const PET_WEAR = { bow: ['リボン', 150], bell: ['すずの くびわ', 120], tie: ['ちょうネクタイ', 150], crown: ['おうかん', 500], cap: ['ぼうし', 200], flower: ['おはな', 120], wing: ['てんしの はね', 600], glass: ['まるめがね', 250], bag: ['リュック', 300], santa: ['サンタぼうし', 250] }; // 🐾 おまちの ペットやさん [なまえ, ねだん]
export const PET_COST = [0, 600, 1200, 2000, 3000, 4000];
export const LOVE = [0, 4, 12, 24]; // なかよしの だんかい（ほりだせる かずが ふえる）
export const petLv = (q) => { let l = 0; while (l + 1 < LOVE.length && (q?.n || 0) >= LOVE[l + 1]) l++; return l; };
export const petOf = (P) => (P?.pet?.a ? { k: P.pet.a, ...P.pet.l[P.pet.a] } : null);
export const petPub = (P) => { const q = petOf(P); return q ? { k: q.k, c: q.c, p: q.p, s: q.s, h: q.h, home: Object.entries(P.pet.l).filter(([k]) => k !== q.k).map(([k, e]) => ({ k, c: e.c, p: e.p, s: e.s, h: e.h })) } : null; };
export const nextPetCost = (P) => PET_COST[Object.keys(P.pet?.l || {}).length];
export function runPet(S, P, m, now) {
  const no = (why) => ({ why }), day = dayOf(now), L = P.pet?.l, cur = P.pet?.a && L[P.pet.a];
  if (m.a === 'get') {
    if (!own(PETS, m.k) || (L && own(L, m.k))) return no('item'); const c = nextPetCost(P); if (P.money < c) return no('short');
    P.money -= c; P.pet ||= { a: '', l: {} }; P.pet.l[m.k] = { c: { dog: 2, cat: 1, rabbit: 0, chick: 6, penguin: 4, hamster: 1 }[m.k], p: 0, s: 0, n: 0 }; P.pet.a = m.k; return { ok: 1, pub: 1 };
  }
  if (!cur) return no('item');
  if (m.a === 'go') { if (!own(L, m.k)) return no('item'); P.pet.a = m.k; return { ok: 1, pub: 1 }; }
  if (m.a === 'look') { if (whole(m.c, 0, COATS.length - 1)) cur.c = m.c; if (whole(m.p, 0, MARKS.length - 1)) cur.p = m.p; if (whole(m.s, -1, TINTS.length - 1)) cur.s = m.s; if (m.h === '' || (typeof m.h === 'string' && own(PET_WEAR, m.h) && P.pw?.includes(m.h))) cur.h = m.h; return { ok: 1, pub: 1 }; }
  if (m.a === 'pat') { if (cur.d === day) return no('again'); cur.d = day; cur.n += 1; return { ok: 1, n: 1 }; }
  if (m.a === 'feed') { if (!own(ITEMS, m.k) || !ITEMS[m.k].food || !(P.bag[m.k] > 0)) return no('item'); if (cur.f === day) return no('again'); add(P, m.k, -1); cur.f = day; cur.n += 2; return { ok: 1, n: 2 }; }
  return no('item');
}
// ---- 🍂 はる・あきの やま（木の そばに たまる はなびら・はっぱ）。どこに なにが あるかは たねから きまるので、みつけた ときだけ おくる ----
export const LEAF_MAX = 6; // 1にち（しまの 1日）に みつかる かず
export function pileAt(S, i, day) {
  if (S.g[i] !== G.GRASS || S.o[i] || hash(S.seed, i, day, 91) >= 0.34 || S.garden?.p.has(i) || S.garden?.d.has(i)) return false;
  let tr = 0, no = 0; for (const d of [-S.W - 1, -S.W, -S.W + 1, -1, 1, S.W - 1, S.W, S.W + 1]) { const o = S.o[i + d]; if (o === R.O.TREE) tr++; if (o) no++; } return tr > 0 && no < 4; // あるいて いける ひらけた ところ
}
export const leafOf = (P, day) => (P.leaf?.day === day ? P.leaf : { day, got: [] });
export function leafAt(S, P, i, now) { // この ひとが この やまで みつける もの
  const day = dayOf(now), q = R.season(now); if (q !== 'spring' && q !== 'autumn' || !pileAt(S, i, day)) return null;
  const L = leafOf(P, day); if (L.got.length >= LEAF_MAX || L.got.includes(i)) return null;
  let id = 0; for (const c of String(P.id)) id = (id * 31 + c.charCodeAt(0)) % 99991; const h = hash(S.seed, i, day * 7 + id, 94);
  return h < 0.22 ? (q === 'spring' ? 'yamana' : 'kuri') : h < 0.45 ? (q === 'spring' ? 'sakura' : 'momiji') : null;
}
export function runLeaf(S, P, i, now) {
  if (!whole(i, 0, S.W * S.H - 1) || P.in >= 0 || Math.hypot((i % S.W) + 0.5 - P.x, Math.floor(i / S.W) + 0.5 - P.y) > 2) return { why: 'far' };
  const k = leafAt(S, P, i, now); if (!k) return { why: 'gone' }; const L = leafOf(P, dayOf(now)); P.leaf = { day: L.day, got: [...L.got, i] }; add(P, k, 1); return { ok: 1, got: k };
}
// ---- 📅 しまの にっき。S.diary = [[とき, だれ, できごと, なに]] あたらしい ものが うしろ ----
export const DIARY_MAX = 60;
export function note(S, now, id, k, x) {
  const l = (S.diary ||= []); if (k === 'come' && l.some((q) => q[1] === id && q[2] === 'come' && now - q[0] < 6 * 3600e3)) return false;
  l.push(x === undefined ? [now, id, k] : [now, id, k, x]); if (l.length > DIARY_MAX) l.splice(0, l.length - DIARY_MAX); return true;
}
// ---- ⚽ みんなの ボール。S.ball = { x, y, a: けった むき, t: けった とき, by }。とちゅうの みちすじは どの がめんでも おなじに けいさんする ----
export const BALL_R = 0.28, KICK_GAP = 280; const FPS = 60;
export const rollable = (S, x, y) => x > 0.5 && y > 0.5 && x < S.W - 0.5 && y < S.H - 0.5 && R.walkable(S, Math.floor(y) * S.W + Math.floor(x));
export function ballHome(S) { for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = S.W / 2 + 2.5 + dx, y = S.H / 2 + 7.5 + dy; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && rollable(S, x, y) && !S.reserved?.has(Math.floor(y) * S.W + Math.floor(x))) return { x, y, a: null, t: 0 }; } return { x: S.W / 2, y: S.H / 2 + 5, a: null, t: 0 }; }
export const ballOf = (S) => (S.ball && rollable(S, S.ball.x, S.ball.y) ? S.ball : (S.ball = ballHome(S)));
const rolls = new WeakMap(), isNet = (S, i) => S.garden?.d.get(i)?.[0].startsWith('net:');
export function rollOf(S, b) { // [x, y, x, y …] と ゴールに はいった コマ
  let q = rolls.get(b); if (q) return q; const p = [b.x, b.y]; q = { p, goal: -1 }; rolls.set(b, q); if (b.a === null) return q;
  let x = b.x, y = b.y, dx = Math.cos(b.a), dy = Math.sin(b.a); const from = Math.floor(y) * S.W + Math.floor(x);
  for (let n = 1; n < 170; n++) {
    const v = 9.5 * Math.exp(-1.65 * n / FPS) / FPS; if (v * FPS < 0.6) break;
    if (rollable(S, x + dx * v + Math.sign(dx) * BALL_R, y)) x += dx * v; else dx = -dx; if (rollable(S, x, y + dy * v + Math.sign(dy) * BALL_R)) y += dy * v; else dy = -dy;
    p.push(x, y); const i = Math.floor(y) * S.W + Math.floor(x); if (i !== from && isNet(S, i)) { q.goal = n; for (let k = 1; k < 9; k++) p.push(x + ((i % S.W) + 0.5 - x) * k / 8, y + (Math.floor(i / S.W) + 0.6 - y) * k / 8); break; }
  }
  return q;
}
export function ballAt(S, now) { const b = ballOf(S), { p } = rollOf(S, b), n = Math.max(0, Math.min(p.length / 2 - 1, (now - b.t) / 1000 * FPS)), k = Math.floor(n), j = Math.min(p.length / 2 - 1, k + 1), u = n - k; return { x: p[k * 2] + (p[j * 2] - p[k * 2]) * u, y: p[k * 2 + 1] + (p[j * 2 + 1] - p[k * 2 + 1]) * u, go: n < p.length / 2 - 1, n }; }
export function kickBall(S, P, a, now, at) { // at = けった ひとの がめんでの いち（ちかければ そのまま つかうので、みちすじが みんな おなじに なる）
  if (typeof a !== 'number' || !Number.isFinite(a) || P.in >= 0) return null; let q = ballAt(S, now); if (Array.isArray(at) && at.every(Number.isFinite) && Math.hypot(at[0] - q.x, at[1] - q.y) < 2 && rollable(S, at[0], at[1])) q = { x: at[0], y: at[1] }; if (!(Math.hypot(q.x - P.x, q.y - P.y) < 3)) return null;
  const r = (v) => Math.round(v * 1000) / 1000; return (S.ball = { x: r(q.x), y: r(q.y), a: r(a % (Math.PI * 2)), t: now, by: P.id });
}
// ---- 👀 どうぶつ さがし。S.seek = { t: はじめた とき, by, l: [[ます, すがた, どうぶつ, みつけた ひと]] }。みんなで 1つ ----
export const SEEK_N = 5, SEEK_MS = 300e3, SEEK_FORMS = ['tree', 'apple', 'rock', 'grass', 'box', 'snowman', 'lamp', 'bear'], SEEK_AV = ['🐨', '🐯', '🐮', '🐷', '🐭', '🐺', '🐔', '🐴', '🐑'];
export const seekOn = (S, now) => !!S.seek && now - S.seek.t < SEEK_MS && S.seek.l.some((q) => !q[3]);
export function startSeek(S, P, now, rnd = Math.random) {
  if (P.in >= 0) return { why: 'far' }; if (seekOn(S, now)) return { why: 'busy' };
  const from = Math.floor(P.y) * S.W + Math.floor(P.x), seen = new Map([[from, 0]]), q = [from], ok = []; // あるいて いける ところだけに かくれる
  for (let k = 0; k < q.length && q.length < 1500; k++) { const i = q[k], d = seen.get(i); if (d >= 5 && hideOk(S, i)) ok.push(i); if (d < 17) for (const j of [i - 1, i + 1, i - S.W, i + S.W]) if (!seen.has(j) && Math.abs(j % S.W - i % S.W) <= 1 && R.walkable(S, j)) { seen.set(j, d + 1); q.push(j); } }
  const pick = (l) => l.splice(Math.floor(rnd() * l.length), 1)[0], fs = [...SEEK_FORMS], avs = [...SEEK_AV], l = [];
  while (l.length < SEEK_N && ok.length) { const i = pick(ok), x = i % S.W, y = Math.floor(i / S.W); if (l.every((e) => Math.hypot(e[0] % S.W - x, Math.floor(e[0] / S.W) - y) >= 3.5)) l.push([i, pick(fs), pick(avs), 0]); }
  if (l.length < 3) return { why: 'spot' }; S.seek = { t: now, by: P.id, l }; return { ok: 1 };
}
export function findSeek(S, P, k, now) {
  if (!seekOn(S, now) || !whole(k, 0, S.seek.l.length - 1)) return { why: 'gone' }; const q = S.seek.l[k]; if (q[3]) return { why: 'gone' };
  if (!nearTo(S, P, q[0], 3.2)) return { why: 'far' }; q[3] = P.id; return { ok: 1, left: S.seek.l.filter((e) => !e[3]).length };
}
// ---- 🎁 うめる プレゼント。S.hid = [ます, しなもの, うめた ひと]。なかみは ほるまで だれにも おくらない ----
export const HIDE_EACH = 5, HIDE_MAX = 40;
export const hideOk = (S, i) => whole(i, 0, S.W * S.H - 1) && [G.GRASS, G.SAND].includes(S.g[i]) && !S.o[i] && R.walkable(S, i) && !S.reserved?.has(i) && !S.taken?.has(i) && !S.garden?.p.has(i) && !S.garden?.d.has(i) && !S.hid?.some((q) => q[0] === i);
const nearTo = (S, P, i, r) => !(P.in >= 0) && Math.hypot((i % S.W) + 0.5 - P.x, Math.floor(i / S.W) + 0.5 - P.y) <= r;
export function runHide(S, P, m) {
  S.hid ||= []; if (!whole(m.i, 0, S.W * S.H - 1) || !nearTo(S, P, m.i, 2.4)) return { why: 'far' };
  if (m.a === 'put') {
    if (typeof m.k !== 'string' || !Object.hasOwn(R.STOCK, m.k) || !(P.bag[m.k] > 0)) return { why: 'item' };
    if (S.hid.length >= HIDE_MAX || S.hid.filter((q) => q[2] === P.id).length >= HIDE_EACH) return { why: 'max' }; if (!hideOk(S, m.i)) return { why: 'spot' };
    add(P, m.k, -1); S.hid.push([m.i, m.k, P.id]); return { ok: 1, add: [m.i, P.id] };
  }
  const j = S.hid.findIndex((q) => q[0] === m.i); if (j < 0) return { why: 'gone' }; const [[i, k, by]] = S.hid.splice(j, 1); add(P, k, 1); return { ok: 1, del: i, k, from: by };
}
// ---- 🍉 スイカわり（7・8月）。しまの 1日に 1つ すなはまに でて、みんなで たたいて わる ----
export const MELON_HP = 20, MELON_GAP = 380; // 1かいごとに すこし まつ（ひとりで 8びょう くらい）
export const melonOn = (now) => [6, 7].includes(jst(now).getUTCMonth());
export const melonOf = (S, now) => (S.melon?.day === dayOf(now) ? S.melon : { day: dayOf(now), hp: MELON_HP, by: [], ate: [] });
let sands = null;
export function melonSpot(S, day) { // みなみの すなはまの、ひろばから あるいて いける ひらけた ところ
  const sup = S.coast?.supplies; if (sands?.S !== S || sands.sup !== sup) {
    const st = Math.floor(S.H / 2 + 6) * S.W + S.W / 2, seen = new Set([st]), l = [];
    for (const i of seen) for (const j of [i - 1, i + 1, i - S.W, i + S.W]) if (!seen.has(j) && S.g[j] && S.g[j] !== G.WATER) seen.add(j);
    for (const i of seen) if (S.g[i] === G.SAND && i / S.W > S.H * 0.66 && [0, -1, 1, -S.W, S.W, S.W - 1, S.W + 1, -S.W - 1, 1 - S.W].every((d) => S.g[i + d] !== G.WATER && !S.o[i + d] && !S.reserved?.has(i + d) && !sup?.includes(i + d))) l.push(i);
    sands = { S, sup, l: l.sort((a, b) => a - b) };
  }
  const l = sands.l, a = Math.floor(hash(S.seed, day, 0, 95) * l.length); // かざりや みちが あれば となりの ところへ
  for (let k = 0; k < l.length; k++) { const i = l[(a + k) % l.length]; if (!S.garden?.d.has(i) && !S.garden?.p.has(i)) return i; }
  return -1;
}
export function runMelon(S, P, now) { // たたく。われた あとは、まだ たべて いない ひとが 1きれ もらえる
  if (!melonOn(now)) return { why: 'off' }; const Q = melonOf(S, now), i = melonSpot(S, Q.day);
  if (i < 0 || P.in >= 0 || Math.hypot((i % S.W) + 0.5 - P.x, Math.floor(i / S.W) + 0.5 - P.y) > 2.2) return { why: 'far' };
  if (Q.hp > 0) { S.melon = { ...Q, hp: Q.hp - 1, by: Q.by.includes(P.id) ? Q.by : [...Q.by, P.id] }; if (S.melon.hp) return { ok: 1 }; S.melon.ate = S.melon.by; return { ok: 1, open: S.melon.by }; }
  if (Q.ate.includes(P.id)) return { why: 'again' }; S.melon = { ...Q, ate: [...Q.ate, P.id] }; add(P, 'suika', 1); return { ok: 1, got: 1 };
}
// ここほれ: あさ ごとに ひとりずつ べつの ところ。あるいて いける ところ だけ（サーバーが きめて ほぞん）
export function sniff(S, P, now) {
  const day = dayOf(now), n = 3 + petLv(petOf(P)); if (P.dig?.day === day) return P.dig;
  const from = Math.floor(S.H / 2 + 4) * S.W + Math.floor(S.W / 2), seen = new Set([from]);
  for (const j of seen) for (const i of [j - S.W, j + 1, j - 1, j + S.W]) if (!seen.has(i) && Math.abs(i % S.W - j % S.W) < 2 && R.walkable(S, i)) seen.add(i);
  const ok = [...seen].filter((i) => [G.GRASS, G.SAND].includes(S.g[i]) && !S.o[i] && R.isleAt(S, i) < 0 && !S.taken?.has(i) && !S.garden?.d.has(i) && !S.garden?.p.has(i) && Math.hypot(i % S.W - S.W / 2, Math.floor(i / S.W) - S.H / 2) > 11), s = [];
  const me = [...P.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1e6, 7);
  for (let k = 0; k < 400 && s.length < n && ok.length; k++) { const i = ok[Math.floor(hash(S.seed, day, me, k) * ok.length)]; if (s.every((j) => Math.hypot(i % S.W - j % S.W, Math.floor(i / S.W) - Math.floor(j / S.W)) > 9)) s.push(i); }
  return (P.dig = { day, s, g: [] });
}
const LOOT = [['shell', 3, 18], ['wood', 5, 16], ['stone', 5, 16], ['money', 80, 18], ['iron', 2, 9], ['tseed', 2, 8], ['silver', 1, 7], ['gold', 1, 4], ['gem', 1, 3], ['pearl', 1, 1]];
export function dig(S, P, v, now) {
  const D = P.dig; if (!petOf(P) || D?.day !== dayOf(now) || !whole(v, 0, D.s.length - 1) || D.g.includes(v)) return { why: 'gone' };
  const i = D.s[v]; if ((P.in ?? -1) >= 0 || Math.hypot(P.x - (i % S.W) - 0.5, P.y - Math.floor(i / S.W) - 0.5) > 2.8) return { why: 'far' };
  let r = hash(S.seed, D.day, i, 90) * 100, e = LOOT[0]; for (const q of LOOT) if ((r -= q[2]) < 0) { e = q; break; }
  D.g.push(v); if (e[0] === 'money') P.money += e[1]; else add(P, e[0], e[1]);
  return { ok: 1, v, got: e[0], c: e[1] };
}
