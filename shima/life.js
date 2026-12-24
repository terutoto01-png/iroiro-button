// しまぐらし の くらしの きまり（ゆきだるま・じぶんの おみせ・うみ・すいぞくかん）。サーバーと がめんで おなじ ものを つかう。
// てんきは rules.js（さくもつや ミッションに かかわるので）
import * as R from './rules.js?v=51';
import { HATS, ROOFS, TINTS, WALLS, canPut } from './garden.js?v=29';
const { hash, ITEMS, DAY_MS, dayOf, G, O } = R;
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const add = (P, k, n) => { P.bag[k] = (P.bag[k] || 0) + n; if (P.bag[k] <= 0) delete P.bag[k]; };
export const canPay = (P, cost) => Object.entries(cost).every(([k, n]) => (k === 'money' ? P.money : P.bag[k] || 0) >= n);
export const pay = (P, cost, s = -1) => { for (const [k, n] of Object.entries(cost)) if (k === 'money') P.money += s * n; else add(P, k, s * n); };

// ---- ゆきだま と ゆきだるま（ふゆ だけ） ----
// ゆきだまは まいあさ 5こ。もって あるくと おおきくなり、もう 1つに のせると ゆきだるまに なる
export const BALL_N = 5, MEN_MAX = 16, ROLL = 45, FACES = 4;
export const ballR = (d) => 0.3 + 0.36 * Math.min(1, d / ROLL); // ころがした ますの かず → おおきさ（ます）
export function newBalls(S, day) {
  const out = [], cx = S.W / 2, cy = S.H / 2;
  for (let k = 0; k < 1500 && out.length < BALL_N; k++) {
    const a = hash(S.seed, day, k, 86) * Math.PI * 2, r = 10.5 + hash(S.seed, day, k, 87) * 9, x = Math.floor(cx + Math.cos(a) * r), y = Math.floor(cy + Math.sin(a) * r), i = y * S.W + x;
    if (S.g[i] !== G.GRASS || !R.walkable(S, i) || !canPut(S, i) || S.o[i] || S.garden.p.has(i) || S.garden.d.has(i) || !manSpot(S, x + 0.5, y + 0.6) || out.some((q) => Math.hypot(q.x - x, q.y - y) < 4)) continue; // どれも その ばで ゆきだるまに できる
    out.push({ x: x + 0.5, y: y + 0.6, d: 0 });
  }
  return out;
}
// ゆきだるまを たてて よい ところ（いえ・はたけ・いりぐち・みせの まえ は だめ）
export function manSpot(S, x, y) {
  const i = Math.floor(y) * S.W + Math.floor(x); if (!R.walkable(S, i) || ![G.GRASS, G.SAND, G.PLAZA].includes(S.g[i])) return false;
  const far = (j, r) => Math.hypot(j % S.W + 0.5 - x, Math.floor(j / S.W) + 0.5 - y) > r;
  for (const id in S.sites) if (!far(S.sites[id].door, 1.6)) return false;
  for (const a of S.house.keys()) if (R.houseDoor(S, a).some((j) => !far(j, 1.3))) return false;
  return far(R.shopDoor(S), 1.8) && ![R.FEST_DOOR, R.FOOD_DOOR, R.GOODS_DOOR, S.stairs].some((j) => !far(j, 1.6)) && (S.snow?.men || []).every((m) => Math.hypot(m.x - x, m.y - y) > 1.1);
}
export function dressMan(m, q) { // かざりつけ。へんな あたいは むし
  if (own(HATS, q.h)) m.h = q.h;
  if (whole(q.c, 0, TINTS.length - 1)) m.c = q.c;
  if (whole(q.f, 0, FACES - 1)) m.f = q.f;
  return m;
}

// ---- じぶんの おみせ ----
// たなに ならべると、とけいに あわせて おきゃくさんが 1こずつ かって いく。うれた ぶんは みる ときに けいさんする（だれも いなくても すすむ。つうしんも いらない）
const recipes = (id) => R.FACILITIES[id].recipes.map(([k]) => k);
export const GENRES = {
  sweet: { e: '🍰', name: 'あまいもの', items: ['cake', 'pie', 'pancake', 'candy', 'juice', 'honey', 'floss', 'kakigori', 'dango'] },
  meal: { e: '🍲', name: 'ごちそう', items: recipes('cafe').filter((k) => !['cake', 'pie', 'pancake', 'candy', 'juice'].includes(k)) },
  farm: { e: '🥕', name: 'とれたて', items: ['apple', 'carrot', 'strawberry', 'tomato', 'corn', 'pumpkin', 'egg', 'milk', 'wool', 'mush', 'redcap', 'glow', 'goldm'] },
  sea: { e: '🐟', name: 'うみのもの', items: ['shell', 'mackerel', 'butterfly', 'puffer', 'pkin', 'pdeme', 'pkoi', 'pnama', 'pnishi', 'pgold', ...R.SEA_ITEMS] },
  flower: { e: '💐', name: 'はなと みどり', items: ['bouquet', 'vase', 'plant'] },
  craft: { e: '🪑', name: 'てづくりの かぐ', items: [...recipes('mill'), ...recipes('kobo')].filter((k) => ITEMS[k].fur) },
};
const GENRE = {}; for (const g in GENRES) for (const k of GENRES[g].items) GENRE[k] = g;
export const genreOf = (k) => GENRE[k];
export const trend = (S, day) => Object.keys(GENRES)[Math.floor(hash(S.seed, day, 0, 88) * 6)]; // きょう にんきの しゅるい
export const stallPrice = (S, k, day) => Math.round(ITEMS[k].p * (trend(S, day) === GENRE[k] ? 1.6 : 1.25));
export const SHELF = [4, 6, 8], SHELF_N = 10;
export const STALL_COST = { wood: 20, stone: 8, money: 300 };
export const STALL_UP = [null, { wood: 25, stone: 10, money: 600 }, { wood: 40, gold: 2, money: 1500 }];
export const STALL_SIGNS = ['🍰', '🍲', '🐟', '💐', '🍄', '🥕', '⭐', '🐾'];
export const BOUQUET = 3; // はなの なえ 3つで 1たば
// おきゃくさんの くる かんかく。ふなつきばと 人気度で はやくなる
export const visitMs = (S) => (S.sites?.wharf && R.finished('wharf', S.sites.wharf) ? Math.max(60, 159 - 9 * R.fameLv(S.fest?.fame)) : 240) * 1000 / (S.fast || 1);
export const stallTiles = (i) => [i - 1, i, i + 1];
export function setStalls(S, id, st) { // st = null で けす。ふさがって いる ます taken も つくる
  S.stalls ||= new Map(); if (id) st ? S.stalls.set(id, st) : S.stalls.delete(id);
  S.taken = new Set([...S.stalls.values()].flatMap((q) => stallTiles(q.i)));
}
export function stallSpot(S, i, id) { // よこ 3ます ＋ まえの 3ますが あいて いる
  const W = S.W, mine = S.stalls?.get(id), x = i % W; if (!whole(i, W, W * (S.H - 2)) || x < 2 || x > W - 3 || (Math.abs(x + 0.5 - W / 2) < 3 && i > W * S.H / 2 && i < W * (S.H / 2 + 13))) return false; // みなみの みちも あける
  const busy = new Set([...(S.stalls || [])].filter(([k]) => k !== id).flatMap(([, q]) => [...stallTiles(q.i), ...stallTiles(q.i + W)]));
  for (const j of stallTiles(i)) {
    if (busy.has(j) || busy.has(j + W) || S.garden.p.has(j) || S.garden.d.has(j) || (S.taken?.has(j) && !stallTiles(mine?.i ?? -9).includes(j)) || S.o[j] || S.o[j + W] || !R.walkable(S, j) || !R.walkable(S, j + W)) return false;
    if (![G.GRASS, G.SAND].includes(S.g[j]) || S.g[j + W] === G.SOIL) return false; // ひろばは ふんすいと おまつりの ばしょ
  }
  const doors = [R.shopDoor(S), R.FEST_DOOR, R.FOOD_DOOR, R.GOODS_DOOR, S.coast?.start ?? -999, ...Object.values(S.sites || {}).map((q) => q.door), ...[...S.house.keys()].flatMap((a) => R.houseDoor(S, a))];
  return doors.every((j) => Math.abs(j % W - x) > 2 || Math.abs(Math.floor(j / W) - Math.floor(i / W)) > 1) && S.garden !== undefined;
}
export const newStall = (S, i, now) => ({ i, lv: 0, c: i % 7, w: i % 5, s: i % 6, sh: Array(SHELF[0]).fill(0), t: now, iv: visitMs(S), till: 0, n: 0 });
// いま の ようす。last = さいごに かった ひと
export function stallNow(S, st, now) {
  const q = { ...st, sh: st.sh.map((e) => (e ? [...e] : 0)) };
  while (q.t + q.iv <= now) {
    const live = q.sh.map((e, j) => (e ? j : -1)).filter((j) => j >= 0);
    if (!live.length) { q.t += Math.floor((now - q.t) / q.iv) * q.iv; break; }
    q.t += q.iv;
    const T = Math.floor(q.t / 1000), day = dayOf(q.t), hot = live.filter((j) => GENRE[q.sh[j][0]] === trend(S, day)), pool = hot.length && hash(S.seed, st.i, T, 89) < 0.5 ? hot : live;
    const j = pool[Math.floor(hash(S.seed, st.i, T, 90) * pool.length)], k = q.sh[j][0], p = stallPrice(S, k, day);
    if (!--q.sh[j][1]) q.sh[j] = 0;
    q.till += p; q.n++; q.last = { t: q.t, k, p };
  }
  return q;
}
export const stallOpen = (q) => q.sh.some(Boolean);
export const guestAt = (S, st, t) => Math.floor(hash(S.seed, st.i, Math.floor(t / 1000), 91) * R.guestKinds(R.fameLv(S.fest?.fame)));
// じぶんの みせの しごと。かえす: { ok, st, … } か { why }
export function runStall(S, P, m, now) {
  const no = (why) => ({ why }), old = S.stalls?.get(P.id);
  if (m.a === 'open') {
    if (old) return no('again'); if (!stallSpot(S, m.i, P.id)) return no('target'); if (!canPay(P, STALL_COST)) return no('short');
    pay(P, STALL_COST); return { ok: 1, st: newStall(S, m.i, now) };
  }
  if (!old) return no('none');
  const st = stallNow(S, old, now); st.iv = visitMs(S);
  if (m.a === 'shift') { if (!stallSpot(S, m.i, P.id)) return no('target'); st.i = m.i; return { ok: 1, st }; }
  if (m.a === 'put') {
    if (!GENRE[m.k] || !whole(m.c, 1, SHELF_N) || !(P.bag[m.k] > 0)) return no('item');
    let j = st.sh.findIndex((e) => e && e[0] === m.k); if (j < 0) j = st.sh.indexOf(0); if (j < 0) return no('full');
    const have = st.sh[j] ? st.sh[j][1] : 0, c = Math.min(m.c, SHELF_N - have, P.bag[m.k]); if (c < 1) return no('full');
    add(P, m.k, -c); st.sh[j] = [m.k, have + c]; return { ok: 1, st, k: m.k, c };
  }
  if (m.a === 'take') { const e = whole(m.j, 0, st.sh.length - 1) && st.sh[m.j]; if (!e || e[0] !== m.k) return no('item'); add(P, e[0], e[1]); st.sh[m.j] = 0; return { ok: 1, st }; }
  if (m.a === 'cash') { const got = st.till; if (!got) return no('item'); P.money += got; st.till = 0; return { ok: 1, st, got }; }
  if (m.a === 'up') { const cost = STALL_UP[st.lv + 1]; if (!cost) return no('max'); if (!canPay(P, cost)) return no('short'); pay(P, cost); st.lv++; while (st.sh.length < SHELF[st.lv]) st.sh.push(0); return { ok: 1, st, up: 1 }; }
  if (m.a === 'style') {
    if (whole(m.c, 0, ROOFS.length - 1) || (typeof m.c === 'string' && /^m[0-7]$/.test(m.c))) st.c = m.c;
    if (whole(m.w, 0, WALLS.length - 1)) st.w = m.w;
    if (whole(m.s, 0, STALL_SIGNS.length - 1) || (typeof m.s === 'string' && /^m[0-7]$/.test(m.s))) st.s = m.s;
    return { ok: 1, st };
  }
  return no('action');
}
export const seedlings = (P) => Object.values(P.yard || {}).reduce((a, n) => a + n, 0);
export function makeBouquet(P) { // おおく もって いる いろから つかう
  if (seedlings(P) < BOUQUET) return false;
  for (let n = 0; n < BOUQUET; n++) { const k = Object.keys(P.yard).sort((a, b) => P.yard[b] - P.yard[a])[0]; if (!--P.yard[k]) delete P.yard[k]; }
  add(P, 'bouquet', 1); return true;
}

// ---- うみに もぐる ----
// よこから みた うみ（SEA_W × ふかさ）。さかなは とけいと たねから うごくので、みんな おなじ ばしょに みえる。とれる ものは ひとりずつ べつ（まいあさ かわる）
export const SEA_W = 30, ZONES = [{ y: 0, name: 'あさい うみ' }, { y: 15, name: 'おきの うみ' }, { y: 31, name: 'ふかい うみ' }], SEA_H = 48;
export const TANKS = [
  { name: 'ふつうの タンク', depth: 15, air: 50 },
  { name: 'おおきな タンク', depth: 31, air: 75, cost: { money: 500, iron: 4 } },
  { name: 'しんかい スーツ', depth: 47, air: 110, cost: { money: 1500, silver: 4, gold: 2 } },
];
export const tankOf = (P) => Math.min(TANKS.length - 1, P.tank || 0);
// [しゅるい, でやすさ, はやさ(ます/びょう), おおきさ(ます)]
export const SEA_FISH = [
  [['kumanomi', 24, 1, 0.9], ['hagi', 22, 1.3, 1], ['butterfly', 16, 1.2, 0.95], ['ebi', 14, 0.6, 0.8], ['puffer', 13, 0.7, 1], ['tatsu', 11, 0.4, 0.95]],
  [['kurage', 25, 0.4, 1.2], ['mackerel', 20, 2.4, 1.1], ['tako', 18, 0.8, 1.2], ['ei', 17, 1.5, 1.9], ['kame', 12, 1.2, 2], ['mambo', 8, 0.8, 2.5]],
  [['ika', 30, 1.8, 1.1], ['mendako', 27, 0.5, 1.1], ['chouchin', 25, 0.8, 1.5], ['ryugu', 11, 1.4, 3.2], ['jinbei', 7, 1.1, 5]],
];
export const SPEC = {}; SEA_FISH.forEach((l, z) => l.forEach(([k, w, v, s]) => { SPEC[k] = { z, v, s }; }));
const FISH_N = [13, 11, 9]; export const SEA_FISH_N = 33, SEA_PICK_N = 9;
const pickOf = (l, r) => { let n = r * l.reduce((a, q) => a + q[1], 0); for (const q of l) if ((n -= q[1]) < 0) return q[0]; return l[0][0]; };
export function seaFish(S, day, v) { const z = v < FISH_N[0] ? 0 : v < FISH_N[0] + FISH_N[1] ? 1 : 2; return pickOf(SEA_FISH[z], hash(S.seed, day, v, 92)); }
export function fishAt(S, v, now) {
  const day = dayOf(now), k = seaFish(S, day, v), q = SPEC[k], h = (s) => hash(S.seed, day, v, s), top = ZONES[q.z].y + (q.z ? 1.5 : 2.5), room = (ZONES[q.z + 1]?.y ?? SEA_H) - 2 - top;
  const m = 1.2 + q.s / 2, span = SEA_W - 2 * m, len = span * Math.PI / 2 / q.v * 1000, a = now / len * Math.PI + h(93) * 6.28; // はしで ゆっくり おりかえす
  return { k, x: m + span * (0.5 - 0.5 * Math.cos(a)), y: top + room * h(94) + Math.sin(now / 2600 + v) * 0.55, face: Math.sin(a) >= 0 ? 1 : -1, s: q.s };
}
export function seaPick(S, day, v) { // いわだなの うえの もの。v = 0〜8
  const z = Math.floor(v / 3), h = (s) => hash(S.seed, day, v, s), side = v % 3, r = h(95);
  return { k: z === 0 ? (r < 0.5 ? 'hitode' : 'shell') : z === 1 ? (r < 0.6 ? 'sango' : 'hitode') : r < 0.45 ? 'pearl' : 'sango', x: [3.2, 15, 26.8][side] + (h(96) - 0.5) * (side === 1 ? 8 : 1.6), y: ZONES[z].y + 7 + h(97) * 6 };
}
export const seaOf = (P, day) => (P.sea?.day === day ? P.sea : { day, f: [], p: [] });
export const CATCH = 1.5; // とどく きょり（さかなの おおきさの はんぶんを たす）
// kind: 'f' さかな / 'p' ひろう もの。d = もぐって いる ひとの いち
export function seaCatch(S, P, d, kind, v, now, slack = 0) {
  const day = dayOf(now), mine = seaOf(P, day); if (!['f', 'p'].includes(kind) || !whole(v, 0, (kind === 'f' ? SEA_FISH_N : SEA_PICK_N) - 1)) return null;
  if (mine[kind].includes(v)) return { did: 'gone' };
  const q = kind === 'f' ? fishAt(S, v, now) : seaPick(S, day, v);
  if (Math.hypot(q.x - d.x, q.y - d.y) > CATCH + (q.s || 0) / 2 + slack) return { did: 'away' };
  P.sea = { ...mine, [kind]: [...mine[kind], v] }; add(P, q.k, 1); return { did: 'got', k: q.k };
}

// ---- すいぞくかん（みんなの もの） ----
export const AQUA_MAX = 6, REEF_MAX = 26; // おなじ しゅるいは 6ぴきまで / すいそう 1つの かざり
export const REEF = {
  kelp: { name: 'こんぶ', cost: { money: 15 }, tint: 1 }, grass: { name: 'みずくさ', cost: { money: 10 }, tint: 1 }, rock: { name: 'いわ', cost: { stone: 3 } }, arch: { name: 'いわの アーチ', cost: { stone: 8, money: 40 } },
  coral: { name: 'さんご', cost: { sango: 1 }, tint: 1 }, clam: { name: 'おおきな かい', cost: { shell: 4, money: 20 }, tint: 1 }, chest: { name: 'たからばこ', cost: { wood: 5, money: 60 } }, castle: { name: 'おしろ', cost: { stone: 12, money: 120 }, tint: 1 },
  jar: { name: 'つぼ', cost: { stone: 4, money: 20 }, tint: 1 }, ship: { name: 'しずんだ ふね', cost: { wood: 14, money: 100 } }, lamp: { name: 'ひかる たま', cost: { shard: 1, money: 30 }, tint: 1 }, pearl: { name: 'しんじゅの だい', cost: { pearl: 1, stone: 3 } },
};
export const newAqua = () => ({ f: {}, by: {}, d: [], n: 0 });
const frac = (v) => Number.isFinite(v) && v >= 0 && v <= 1;
export function runAqua(S, P, m, now) {
  const A = S.aqua, no = (why) => ({ why });
  if (m.a === 'give') {
    if (!own(SPEC, m.k) || !(P.bag[m.k] > 0)) return no('item'); if ((A.f[m.k] || 0) >= AQUA_MAX) return no('full');
    const first = !A.f[m.k]; add(P, m.k, -1); A.f[m.k] = (A.f[m.k] || 0) + 1; if (first) A.by[m.k] = P.av;
    R.addFame(S.fest, first ? 150 : 20, now); return { ok: 1, k: m.k, first };
  }
  if (m.a === 'deco') {
    if (!own(REEF, m.k) || !whole(m.z, 0, 2) || !frac(m.x) || !frac(m.y) || !whole(m.c, 0, TINTS.length - 1)) return no('item');
    if (A.d.filter((q) => q.z === m.z).length >= REEF_MAX) return no('full'); if (!canPay(P, REEF[m.k].cost)) return no('short');
    pay(P, REEF[m.k].cost); const q = { id: ++A.n, k: m.k, z: m.z, x: +m.x.toFixed(3), y: +m.y.toFixed(3), c: m.c, own: P.id }; A.d.push(q); return { ok: 1, d: q };
  }
  const j = A.d.findIndex((q) => q.id === m.id), q = A.d[j]; if (!q) return no('item'); if (q.own !== P.id) return no('owner');
  if (m.a === 'shift') { if (!frac(m.x) || !frac(m.y)) return no('item'); q.x = +m.x.toFixed(3); q.y = +m.y.toFixed(3); return { ok: 1, d: q }; }
  if (m.a === 'lift') { A.d.splice(j, 1); pay(P, REEF[q.k].cost, 1); return { ok: 1, del: q.id }; }
  return no('action');
}
