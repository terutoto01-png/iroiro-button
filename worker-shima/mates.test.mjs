// node --test worker-shima/mates.test.mjs
// ツリー・ペット・じゅうにんと なかよし
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import * as R from '../shima/rules.js';
import * as M from '../shima/mates.js';
import * as Gd from '../shima/garden.js';
import * as Sg from '../shima/song.js';
import { initCoast, coastAction } from './src/coast.js';
import { Social } from './src/social.js';
import { Garden } from './src/garden.js';
import { Life } from './src/life.js';
import { Mates } from './src/mates.js';
const src = readFileSync(new URL('./src/index.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '').replace('export default', 'const worker =').replace('export class Island', 'class Island');
const clock = { off: 0 }, RD = Date;
class FD extends RD { constructor(...a) { a.length ? super(...a) : super(RD.now() + clock.off); } static now() { return RD.now() + clock.off; } }
const Island = Function('DurableObject', 'Social', 'initCoast', 'coastAction', 'R', 'Garden', 'Life', 'Mates', 'Date', src + '\nreturn Island')(class { constructor(c) { this.ctx = c; } }, Social, initCoast, coastAction, R, Garden, Life, Mates, FD);
const at = (iso) => { clock.off = RD.parse(iso) - RD.now(); };
function fixture(t) {
  const db = new DatabaseSync(':memory:'), socks = new Set(); let shut = 0; t.after(() => { shut = 1; db.close(); clock.off = 0; });
  const ctx = { storage: { sql: { exec(q, ...a) { if (shut) return Object.assign([], { toArray: () => [] }); const r = db.prepare(q).all(...a); r.toArray = () => r; return r; } }, transactionSync: (f) => f() }, getWebSockets: () => [...socks], blockConcurrencyWhile: (f) => f() };
  const make = () => new Island(ctx, {}); let w = make();
  const join = async (id) => { let a = { pid: null }; const s = { out: [], serializeAttachment(x) { a = structuredClone(x); }, deserializeAttachment: () => structuredClone(a), send(x) { s.out.push(JSON.parse(x)); }, close() {} }; socks.add(s); const send = (o) => w.webSocketMessage(s, JSON.stringify(o)); await send({ t: 'hi', id: id.repeat(16), av: '🐶' }); return { s, send, get p() { return w.players.get(id.repeat(16)); }, last: (k) => s.out.filter((m) => m.t === k).at(-1), quit() { socks.delete(s); w.webSocketClose(s); } }; };
  return { get w() { return w; }, restart() { w.flush(); w = make(); return w; }, join, finish(id) { for (const k in R.FACILITIES[id].cost) w.S.sites[id][k] = R.FACILITIES[id].cost[k]; const d = w.S.sites[id].door; return [d % 96 + 0.5, Math.floor(d / 96) + 0.5]; } };
}
const day0 = (iso) => R.dayOf(RD.parse(iso));

test('ツリーは 12月だけ。かざりは じぶんの ものだけ とれて、プレゼントは 1ど だけ', async (t) => {
  at('2026-12-23T03:00:00Z'); const f = fixture(t), a = await f.join('a'), b = await f.join('b'); for (const q of [a, b]) Object.assign(q.p, { x: M.TREE.x, y: M.TREE.y + 1 });
  assert.equal(f.w.S.tree.y, 2026); const put = (q, o) => q.send({ t: 'tr', a: 'put', k: 'ball', c: 1, x: 0.2, y: 0.5, ...o });
  await put(a); await put(a, { x: 5 }); await put(a, { k: '__proto__' }); await put(a, { c: 99 }); assert.equal(f.w.S.tree.o.length, 1); const e = f.w.S.tree.o[0];
  await b.send({ t: 'tr', a: 'lift', id: e.id }); assert.equal(b.last('tr').why, 'owner'); for (let k = 0; k < 20; k++) await put(b); assert.equal(f.w.S.tree.o.length, 1 + M.TREE_EACH); assert.equal(b.last('tr').why, 'each');
  await a.send({ t: 'tr', a: 'gift', n: 0 }); assert.equal(a.last('tr').why, 'wait'); at('2026-12-24T03:00:00Z'); await a.send({ t: 'tr', a: 'gift', n: 0 }); await a.send({ t: 'tr', a: 'gift', n: 0 }); assert.equal(a.p.bag.mtree, 1); assert.equal(a.last('tr').why, 'again'); await a.send({ t: 'tr', a: 'gift', n: 1 }); assert.equal(a.last('tr').why, 'wait');
  f.restart(); assert.equal(f.w.S.tree.o.length, 1 + M.TREE_EACH); await a.send({ t: 'tr', a: 'lift', id: e.id }); assert.equal(f.w.S.tree.o.length, M.TREE_EACH);
  a.p.x += 9; await a.send({ t: 'tr', a: 'set', li: 2 }); assert.equal(a.last('tr').why, 'far'); at('2027-01-05T03:00:00Z'); a.p.x -= 9; await put(a); assert.equal(a.last('tr').why, 'off'); at('2027-12-02T03:00:00Z'); await a.send({ t: 'day' }); assert.equal(f.w.S.tree.o.length, 0);
});
test('ペットは はじめ ただ。ここほれは あさごとに 1ど ずつ、あるいて いける ところ', async (t) => {
  at('2027-05-10T03:01:00Z'); const f = fixture(t), a = await f.join('a'), b = await f.join('b'), P = a.p; await a.send({ t: 'pet', a: 'sniff' }); assert.equal(P.dig, undefined);
  await a.send({ t: 'pet', a: 'get', k: 'dog' }); assert.equal(P.money, 50); assert.equal(b.last('pet').q.k, 'dog'); await a.send({ t: 'pet', a: 'get', k: 'cat' }); assert.equal(a.last('pet').why, 'short'); await a.send({ t: 'pet', a: 'get', k: 'toString' }); assert.equal(a.last('pet').why, 'item'); P.money = 700; await a.send({ t: 'pet', a: 'get', k: 'cat' }); assert.equal(P.money, 100);
  await a.send({ t: 'pet', a: 'go', k: 'dog' }); await a.send({ t: 'pet', a: 'look', c: 5, p: 2, s: -1 }); assert.deepEqual([P.pet.l.dog.c, P.pet.l.dog.p, P.pet.l.dog.s], [5, 2, -1]); assert.equal(b.last('pet').q.home[0].k, 'cat'); await a.send({ t: 'pet', a: 'look', c: 500 }); assert.equal(P.pet.l.dog.c, 5);
  await a.send({ t: 'pet', a: 'pat' }); await a.send({ t: 'pet', a: 'pat' }); assert.equal(P.pet.l.dog.n, 1); P.bag.curry = 2; await a.send({ t: 'pet', a: 'feed', k: 'wood' }); await a.send({ t: 'pet', a: 'feed', k: 'curry' }); await a.send({ t: 'pet', a: 'feed', k: 'curry' }); assert.equal(P.pet.l.dog.n, 3); assert.equal(P.bag.curry, 1);
  await a.send({ t: 'pet', a: 'sniff' }); const D = P.dig; assert.equal(D.s.length, 3); assert(D.s.every((i) => R.walkable(f.w.S, i))); await a.send({ t: 'pet', a: 'dig', v: 0 }); assert.equal(a.last('pet').why, 'far');
  Object.assign(P, { x: D.s[0] % 96 + 0.5, y: Math.floor(D.s[0] / 96) + 0.5 }); const m0 = P.money + Object.values(P.bag).reduce((x, y) => x + y); await a.send({ t: 'pet', a: 'dig', v: 0 }); await a.send({ t: 'pet', a: 'dig', v: 0 }); assert.equal(a.last('pet').why, 'gone'); assert(P.money + Object.values(P.bag).reduce((x, y) => x + y) > m0); assert.deepEqual(P.dig.g, [0]);
  f.restart(); await a.send({ t: 'pet', a: 'sniff' }); assert.deepEqual(a.p.dig.g, [0]); clock.off += R.DAY_MS; await a.send({ t: 'pet', a: 'sniff' }); assert.deepEqual(a.p.dig.g, []);
});
test('なかよしに なると おくりもの・ひっこし・おうちに くる', async (t) => {
  at('2027-05-10T03:01:00Z'); const f = fixture(t), a = await f.join('a'), S = () => f.w.S; let n = 0; const act = async (o) => { await a.send({ t: 'do', n: ++n, ...o }); return a.last('r'); }, stand = (v) => { const q = R.villPos(S(), v, FD.now()); a.p.x = q.x; a.p.y = q.y; };
  const lot = [...S().g.keys()].find((i) => R.canBuild(S(), i)); Object.assign(a.p, { x: lot % 96 + 2, y: Math.floor(lot / 96) + 4 }); assert((await act({ a: 'build', k: 'house', i: lot })).ok);
  stand(0); assert((await act({ a: 'talk', v: 0 })).ok); assert.equal((await act({ a: 'talk', v: 0 })).why, 'again'); assert.equal((await act({ a: 'talk', v: 5 })).why, 'item'); a.p.bag.pie = 90; const m0 = a.p.money; assert((await act({ a: 'gift', v: 0, k: 'pie' })).ok); assert(a.p.money > m0 + 100, 'プレゼントの おれい ＋ ❤️1の おくりもの'); assert.equal(a.p.fr[0], 4); assert.equal(R.friendLv(4), 1);
  a.p.x = 5; assert.equal((await act({ a: 'gift', v: 1, k: 'cake' })).ok, false);
  for (let d = 0; d < 10; d++) { clock.off += R.DAY_MS; await a.send({ t: 'day' }); a.p.in = -1; f.w.rates.clear(); stand(0); assert((await act({ a: 'talk', v: 0 })).ok); assert((await act({ a: 'gift', v: 0, k: 'pie' })).ok); }
  assert.equal(a.p.fr[0], 44); assert.equal(a.p.bag.fr0, 1); assert.equal(a.p.bag.ph0, 1); assert.equal(R.villN(S()), 5); f.restart(); assert.equal(R.villN(S()), 5); const c = await f.join('c'), hi = c.last('w'); assert.equal(hi.vfolk.n, 2); assert(Array.isArray(hi.folk)); assert.equal(hi.tree.y !== undefined, true);
  let came = 0; for (let d = 0; d < 14 && !came; d++) { clock.off += R.DAY_MS; await a.send({ t: 'day' }); if (S().folk.vis[0] !== lot) continue; came = 1; clock.off += 7 * 6e4; assert.equal(R.villHome(S(), 0, FD.now()), lot); f.w.rates.clear(); a.p.in = -1; stand(0); assert.equal((await act({ a: 'talk', v: 0 })).why, 'far', 'おうちに いる ときは そとに いない'); a.p.in = lot; assert((await act({ a: 'talk', v: 0 })).ok); }
  assert(came);
});
test('はたけは くわで くさちに もどせる（うえた ところは もどせない・再起動しても のこる）', async (t) => {
  at('2027-05-10T03:01:00Z'); const f = fixture(t), a = await f.join('a'), S = () => f.w.S; let n = 0; const act = async (o) => { clock.off += 1000; await a.send({ t: 'do', n: ++n, ...o }); return a.last('r'); };
  const soil = [...S().g.keys()].filter((i) => S().g[i] === R.G.SOIL && !S().o[i]), [i, j] = soil; Object.assign(a.p, { x: i % 96 + 0.5, y: Math.floor(i / 96) + 0.5 });
  const seed = Object.keys(a.p.bag).find((k) => R.SEED_TO_CROP[k]); assert((await act({ a: 'plant', i: j, k: seed })).ok); assert.equal((await act({ a: 'level', i: j })).why, 'target');
  assert((await act({ a: 'level', i })).ok); assert.equal(S().g[i], R.G.GRASS); assert.equal((await act({ a: 'level', i })).why, 'target'); assert.equal((await act({ a: 'level', i: soil.at(-1) + 960 })).ok, false);
  f.restart(); assert.equal(S().g[i], R.G.GRASS); assert.equal(S().g[j], R.G.SOIL); assert((await act({ a: 'till', i })).ok); assert.equal(S().g[i], R.G.SOIL);
});
test('みちモードの「もどす」: はたけと じぶんの みちが くさちに。うえた ところ・ひとの みち・とおい ますは そのまま', async (t) => {
  at('2027-05-10T03:01:00Z'); const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = () => f.w.S, W = 96; let n = 0;
  const soil = [...S().g.keys()].filter((i) => S().g[i] === R.G.SOIL).slice(0, 4); for (const q of [a, b]) Object.assign(q.p, { x: soil[0] % W + 0.5, y: Math.floor(soil[0] / W) + 0.5, money: 500 });
  const free = [...S().g.keys()].filter((i) => Gd.canPut(S(), i) && S().g[i] === R.G.GRASS && Math.hypot(a.p.x - i % W - 0.5, a.p.y - Math.floor(i / W) - 0.5) < 4), code = Object.keys(Gd.PAVE).find((k) => Object.keys(Gd.spec(k).cost).every((c) => c === 'money' || (a.p.bag[c] = b.p.bag[c] = 20)));
  const gd = (q, o) => { clock.off += 1000; return q.send({ t: 'gd', n: ++n, ...o }); }, has = () => JSON.stringify([a.p.money, a.p.bag]), before = has();
  await gd(a, { a: 'put', c: code, l: [free[0]] }); await gd(b, { a: 'put', c: code, l: [free[1]] }); assert.equal(S().garden.p.size, 2);
  S().o[soil[1]] = R.O.CROP; S().crop.set(soil[1], { k: 'carrot', own: 'a', gr: 0, u: FD.now(), w: 0 }); const far = [...S().g.keys()].filter((i) => S().g[i] === R.G.SOIL).at(-1);
  await gd(a, { a: 'grass', l: [soil[0], soil[1], soil[2], free[0], free[1], -5, 1e9, 'x', null] }); assert.deepEqual([S().g[soil[0]], S().g[soil[1]], S().g[soil[2]], S().g[soil[3]]], [2, 3, 2, 3]);
  assert.deepEqual([S().garden.p.has(free[0]), S().garden.p.has(free[1])], [false, true]); assert.equal(has(), before, 'ざいりょうが もどる'); assert.equal(a.last('gr').done, 3); assert(b.last('d') || b.last('gd'));
  a.p.x = 5; a.p.y = 5; await gd(a, { a: 'grass', l: [far] }); assert.equal(S().g[far], R.G.SOIL); await gd(a, { a: 'grass' }); f.restart(); assert.deepEqual([S().g[soil[0]], S().g[soil[1]], S().garden.p.size], [2, 3, 1]);
});
test('ひろばから はたけへの みちには いえを たてられない（たてる ところは どの しまにも ある）', () => {
  for (let seed = 1; seed <= 25; seed++) { const S = R.newState(R.makeWorld(seed, 96, 80)), all = [...S.g.keys()].filter((i) => R.canBuild(S, i)); assert(all.length > 3); assert(!all.some((i) => R.houseTiles(S, i).some((j) => R.onRoad(S, j)))); }
});
test('おしょうがつ: おとしだまは 1ど、おみくじは 1にち 1かい・3かいめで かがみもち、7にちまで', async (t) => {
  at('2026-12-31T14:59:30Z'); const f = fixture(t), a = await f.join('a'); Object.assign(a.p, { x: M.TREE.x, y: M.TREE.y + 1 }); const go = (k) => { a.send({ t: 'tr', a: k }); return a.last('tr'); };
  assert.equal(M.countdown(Date.parse('2026-12-31T14:59:30Z')), 30); assert.equal(go('toshi').why, 'off');
  at('2026-12-31T15:00:05Z'); assert(M.nyFire(Date.parse('2026-12-31T15:00:05Z'))); const m0 = a.p.money; assert.equal(go('toshi').got, 'kado'); assert.equal(a.p.money, m0 + M.TOSHI); assert.equal(go('toshi').why, 'again');
  assert(go('kuji').money >= 100); assert.equal(go('kuji').why, 'again');
  for (const d of ['02', '03']) { at('2027-01-' + d + 'T03:00:00Z'); assert(go('kuji').ok); } assert.equal(a.p.bag.mochi, 1); assert.equal(a.p.bag.kado, 1);
  f.restart(); assert.equal((await f.join('a')).p.ny.n, 3); at('2027-01-07T03:00:00Z'); assert(M.nyOn(Date.parse('2027-01-07T03:00:00Z')) && !M.nyOn(Date.parse('2027-01-07T15:00:00Z')));
});
test('はっぱの やま: あきと はるだけ、みつけものは 1つの やまで 1ど・1日 6こまで', async (t) => {
  at('2026-11-05T03:20:00Z'); const f = fixture(t), a = await f.join('a'), S = f.w.S, now = Date.parse('2026-11-05T03:20:00Z'), day = R.dayOf(now), piles = [...S.g.keys()].filter((i) => M.pileAt(S, i, day)), has = piles.filter((i) => M.leafAt(S, a.p, i, now));
  assert(piles.length > 20 && has.length > M.LEAF_MAX); const go = (i) => { Object.assign(a.p, { x: i % 96 + 0.5, y: Math.floor(i / 96) + 0.5 }); a.send({ t: 'leaf', i }); return a.last('leaf'); };
  a.send({ t: 'leaf', i: has[0] }); if (Math.hypot(has[0] % 96 - a.p.x, Math.floor(has[0] / 96) - a.p.y) > 3) assert.equal(a.last('leaf').why, 'far');
  assert(['kuri', 'momiji'].includes(go(has[0]).got)); assert.equal(go(has[0]).why, 'gone'); for (const i of has.slice(1, 6)) assert(go(i).ok); assert.equal(go(has[6]).why, 'gone'); assert.equal((a.p.bag.kuri || 0) + (a.p.bag.momiji || 0), 6);
  for (const bad of [-1, 1e9, 'x', null]) { a.send({ t: 'leaf', i: bad }); assert(a.last('leaf').why); }
  assert.equal(M.leafAt(S, { id: 'z' }, has[0], Date.parse('2027-07-05T03:20:00Z')), null); assert.equal(R.season(Date.parse('2027-04-05T03:00:00Z')), 'spring');
});
test('スイカわり: 7・8月だけ。みんなで たたいて、たたいた ひとは 2こ・あとから きた ひとは 1こ', async (t) => {
  at('2027-07-20T03:00:10Z'); const T0 = Date.parse('2027-07-20T03:00:10Z'), f = fixture(t), a = await f.join('a'), b = await f.join('b'), c = await f.join('c'), S = f.w.S, i = M.melonSpot(S, R.dayOf(T0)); assert(i > 0 && S.g[i] === R.G.SAND && !S.coast.supplies.includes(i) && !S.coast.supplies.includes(i + 1));
  a.send({ t: 'melon' }); assert.equal(a.last('melon').why, 'far'); for (const q of [a, b, c]) Object.assign(q.p, { x: i % 96 + 1.4, y: Math.floor(i / 96) + 0.5 });
  S.garden.d.set(i, ['x', 'a']); assert.notEqual(M.melonSpot(S, R.dayOf(T0)), i); S.garden.d.delete(i);
  let n = T0 + 1000; const hit = (q) => { n += 400; at(new Date(n).toISOString()); q.send({ t: 'melon' }); }; hit(a); const h = S.melon.hp; a.send({ t: 'melon' }); assert.equal(S.melon.hp, h, 'はやすぎる れんだは むし');
  while (S.melon.hp > 0) { hit(b); if (S.melon.hp > 0) hit(a); } assert.equal(a.p.bag.suika, 2); assert.equal(b.p.bag.suika, 2); hit(a); assert.equal(a.last('melon').why, 'again'); hit(c); assert.equal(c.p.bag.suika, 1); hit(c); assert.equal(c.p.bag.suika, 1);
  const w = f.restart(); assert.equal(w.S.melon.hp, 0); assert.equal(M.melonOf(w.S, n + R.DAY_MS).hp, M.MELON_HP); assert(!M.melonOn(Date.parse('2027-10-01T03:00:00Z')));
  for (let seed = 1; seed <= 25; seed++) assert(M.melonSpot(R.newState(R.makeWorld(seed, 96, 80)), 5) > 0, 'たね ' + seed);
});

test('しまの うた: おとを 1つずつ かえて みんなに とどき、つなぎなおしても のこる。げんかんの うたは じぶんだけ', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'); let s = f.w.S.song; assert(Sg.isSong(s));
  await a.send({ t: 'song', i: 1, v: 8 }); await b.send({ t: 'song', i: 2, v: 0 }); await b.send({ t: 'song', i: 16, v: 2 });
  s = f.w.S.song; assert.equal(s[1] + s[2] + s[16], '802'); assert.equal(a.last('song').v, 2);
  for (const [i, v] of [[-1, 1], [17, 1], [0, 9], [16, 4], [0.5, 1], ['0', 1], [0, '1'], [0, null]]) await a.send({ t: 'song', i, v }); assert.equal(f.w.S.song, s);
  await a.send({ t: 'song', play: 1 }); assert.equal(b.last('song').play, 1); await b.send({ t: 'song', play: 1 }); assert.equal(b.last('song').why, 'wait');
  await a.send({ t: 'look', k: 'song', v: s }); assert.equal(a.p.look.song, s); await a.send({ t: 'look', k: 'song', v: s + '1' }); assert.equal(a.p.look.song, s);
  const w = f.restart(); assert.equal(w.S.song, s); assert.equal(w.mates.all().song, s);
});

test('おんせんは みちと おなじ きまり。おいた ますに いると つかる', () => {
  const S = R.newState(R.makeWorld(7, 96, 80)); S.garden = Gd.newGarden(); const l = []; for (let i = 96 * 30; l.length < 3; i++) if (Gd.canPut(S, i)) l.push(i);
  const P = { id: 'a', money: 25, bag: { stone: 9 } }, r = Gd.put(S, P, 'spa', l); assert.equal(r.done.length, 2); assert.equal(r.why, 'short'); assert.deepEqual([P.money, P.bag.stone], [5, 5]);
  assert(Gd.spaAt(S, l[0] % 96 + 0.5, Math.floor(l[0] / 96) + 0.5)); assert.equal(Gd.spaAt(S, 1, 1), null); Gd.lift(S, P, l); assert.deepEqual([P.money, P.bag.stone], [25, 9]);
});

test('いろちがいの おと・おんせんは 1しゅるいと かぞえる', async (t) => {
  const f = fixture(t), a = await f.join('a'); a.p.money = 999; a.p.bag.stone = 99; const S = f.w.S, X = Math.floor(a.p.x), Y = Math.floor(a.p.y), l = []; for (let y = Y - 9; y < Y + 9; y++) for (let x = X - 9; x < X + 9; x++) if (Gd.canPut(S, y * 96 + x)) l.push(y * 96 + x);
  const n0 = S.fest.fame || 0; let k = 0; for (const c of ['note1', 'note5', 'note8', 'spa', 'milkspa', 'rosespa', 'rink', 'start', 'goal']) await a.send({ t: 'gd', n: ++k, a: 'put', c, l: [l[k * 3]] });
  assert.equal(S.garden.p.size, 9); assert.deepEqual(S.garden.seen, ['note', 'spa', 'rink', 'start']); assert.equal(S.fest.fame - n0, 120);
});
test('てに もつものは きまった ものだけ', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'); await a.send({ t: 'look', k: 'hold', v: 'kite' }); assert.equal(a.p.look.hold, 'kite'); assert.equal(b.last('look').L.hold, 'kite');
  for (const v of ['bubble', 'sparkler', 'guitar', 'trumpet', 'drum', 'bell', 'kite']) { await a.send({ t: 'look', k: 'hold', v }); assert.equal(b.last('look').L.hold, v); } for (const v of ['toString', '__proto__', 'gun', 1, null]) await a.send({ t: 'look', k: 'hold', v }); assert.equal(a.p.look.hold, 'kite');
});
test('きもちは きまった ばんごうだけ とどく', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'); await a.send({ t: 'wave', k: 4 }); assert.equal(b.last('wave').k, 4); await a.send({ t: 'wave', k: 2 }); assert.equal(b.last('wave').k, 4);
  for (const k of [99, -1, '1', 1.5, undefined]) { a.p.wave = 0; await a.send({ t: 'wave', k }); assert.equal(b.last('wave').k, 0); }
});
test('うめる プレゼント: なかみは かくれ、ほった ひとの ものに なる。ものは ふえも へりも しない', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = f.w.S; let i = 0; while (!M.hideOk(S, i)) i++; const x = i % 96 + 0.5, y = Math.floor(i / 96) + 0.5; for (const q of [a, b]) Object.assign(q.p, { x, y, in: -1 }); a.p.bag.wood = 9; b.p.bag.wood = 0;
  const total = () => (a.p.bag.wood || 0) + (b.p.bag.wood || 0) + S.hid.filter((q) => q[1] === 'wood').length, put = (o) => a.send({ t: 'hid', a: 'put', i, k: 'wood', ...o });
  await put(); assert.equal(S.hid.length, 1); assert.equal(total(), 9); assert(!JSON.stringify(b.last('hid')).includes('wood')); await put(); assert.equal(a.last('hid').why, 'spot');
  for (const o of [{ k: 'toString' }, { k: 'gold' }, { i: -1 }, { i: 1e9 }, { i: '5' }, { i: 5 }]) await put(o); assert.equal(S.hid.length, 1); assert.equal(total(), 9);
  const near = []; for (let d = -2; d <= 2; d++) for (let e = -2; e <= 2; e++) { const j = i + d * 96 + e; if (Math.hypot(d, e) <= 2 && M.hideOk(S, j)) near.push(j); } for (const j of near.slice(0, 6)) await put({ i: j }); assert(S.hid.length <= M.HIDE_EACH); assert.equal(total(), 9);
  const w = f.restart(); assert.equal(w.S.hid[0][1], 'wood'); assert(!JSON.stringify(w.mates.all().hid).includes('wood'));
});
test('うめる プレゼント: ほると うめた ひとに しらせが のこる', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = f.w.S; let i = 0; while (!M.hideOk(S, i)) i++; for (const q of [a, b]) Object.assign(q.p, { x: i % 96 + 0.5, y: Math.floor(i / 96) + 0.5, in: -1 }); a.p.bag.wood = 1; const n = b.p.bag.wood || 0;
  await a.send({ t: 'hid', a: 'put', i, k: 'wood' }); await b.send({ t: 'hid', a: 'dig', i }); await b.send({ t: 'hid', a: 'dig', i }); assert.equal(b.last('hid').why, 'gone'); assert.equal(b.p.bag.wood, n + 1); assert.equal(a.p.bag.wood || 0, 0);
  assert.deepEqual(a.p.hf, [[b.p.av, 'wood']]); await a.send({ t: 'hid', a: 'seen' }); assert.equal(a.p.hf, undefined);
});
test('へんしん: ちかくの へんしん中の ひとだけ みつけられる', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'); Object.assign(a.p, { x: 48.5, y: 50.5, in: -1 }); Object.assign(b.p, { x: 49.5, y: 50.5, in: -1 });
  for (const v of ['toString', '__proto__', 'car', 1, null]) await a.send({ t: 'look', k: 'form', v }); assert.equal(a.p.look?.form, undefined);
  await b.send({ t: 'found', id: a.p.id }); assert.equal(b.last('found'), undefined);
  await a.send({ t: 'look', k: 'form', v: 'tree' }); assert.equal(b.last('look').L.form, 'tree'); await a.send({ t: 'found', id: a.p.id }); b.p.x = 60; for (const id of [a.p.id, 'toString', 5, null]) await b.send({ t: 'found', id }); assert.equal(a.p.look.form, 'tree');
  b.p.x = 49.5; await b.send({ t: 'found', id: a.p.id }); assert.equal(a.p.look.form, 'none'); assert.equal(a.last('found').by, b.p.id); assert.equal(b.last('look').L.form, 'none');
});
test('どうぶつ さがし: いける ところに かくれ、ちかくの ひとが 1どだけ みつける', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = f.w.S; Object.assign(a.p, { x: 48.5, y: 50.5, in: -1 });
  await a.send({ t: 'seek', a: 'go' }); assert.equal(b.last('seek').seek.l.length, M.SEEK_N); for (const [i, k] of S.seek.l) { assert(M.hideOk({ ...S, hid: [] }, i)); assert(M.SEEK_FORMS.includes(k)); }
  await b.send({ t: 'seek', a: 'go' }); assert.equal(b.last('seek').why, 'busy'); b.p.in = -1;
  for (const k of [-1, 9, '0', null, 1.5]) await b.send({ t: 'seek', a: 'got', k }); assert(S.seek.l.every((q) => !q[3]));
  for (let k = 0; k < M.SEEK_N; k++) { const i = S.seek.l[k][0]; Object.assign(b.p, { x: i % 96 + 20.5, y: Math.floor(i / 96) + 0.5 }); await b.send({ t: 'seek', a: 'got', k }); assert.equal(S.seek.l[k][3], 0); b.p.x -= 20; await b.send({ t: 'seek', a: 'got', k }); assert.equal(a.last('seek').left, M.SEEK_N - 1 - k); await b.send({ t: 'seek', a: 'got', k }); assert.equal(b.last('seek').why, 'gone'); }
  assert(!M.seekOn(S, Date.now())); Object.assign(a.p, { x: 48.5, y: 50.5, in: -1 }); await a.send({ t: 'seek', a: 'go' }); assert(S.seek.l.every((q) => !q[3])); assert.equal(f.restart().S.seek.l.length, M.SEEK_N);
});
test('みんなの ボール: ちかくの ひとだけ けれて、うみや いえに はいらない', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = f.w.S, h = M.ballHome(S); assert(M.rollable(S, h.x, h.y));
  for (let k = 0; k < 400; k++) { const o = { ...M.ballHome(S), a: k * 0.7, t: 0, by: 'x' }, { p } = M.rollOf(S, o); assert(p.length < 400); for (let j = 0; j < p.length; j += 2) assert(M.rollable(S, p[j], p[j + 1])); }
  Object.assign(a.p, { x: 5, y: 5, in: -1 }); await a.send({ t: 'ball', v: 0 }); assert.equal(b.last('ball'), undefined); Object.assign(a.p, { x: h.x - 0.5, y: h.y });
  for (const v of ['0', null, NaN, Infinity, undefined]) await a.send({ t: 'ball', v }); assert.equal(b.last('ball'), undefined);
  await a.send({ t: 'ball', v: 0 }); assert.equal(b.last('ball').ball.by, a.p.id); assert(M.ballAt(S, S.ball.t + 3000).x !== h.x); assert.deepEqual(f.restart().S.ball, S.ball);
  const S2 = { ...S, garden: { ...S.garden, d: new Map([[Math.floor(h.y) * S.W + Math.floor(h.x) + 2, ['net:0', 'a']]]) } }, r = M.rollOf(S2, { ...h, a: 0, t: 0 }); assert(r.goal > 0); assert.equal(Math.floor(r.p.at(-2)), Math.floor(h.x) + 2);
});
test('しまの にっき: できごとが のこり、るすの あいだの かずが わかる', async (t) => {
  const f = fixture(t), a = await f.join('a'), S = f.w.S; assert.deepEqual(S.diary.map((q) => q[2]), ['come']); const b = await f.join('b'); assert.equal(f.w.mates.unread(a.p), 1); assert.equal(f.w.mates.unread(b.p), 1);
  await a.send({ t: 'diary' }); assert.equal(a.last('diary').l.length, 2); assert.equal(f.w.mates.unread(a.p), 0);
  let i = 0; while (!M.hideOk(S, i)) i++; for (const q of [a, b]) Object.assign(q.p, { x: i % 96 + 0.5, y: Math.floor(i / 96) + 0.5, in: -1 }); a.p.bag.wood = 1; await a.send({ t: 'hid', a: 'put', i, k: 'wood' }); await new Promise((r) => setTimeout(r, 5)); await b.send({ t: 'hid', a: 'dig', i });
  assert.deepEqual(S.diary.at(-1).slice(1), [b.p.id, 'hid', [a.p.id, 'wood']]); assert.equal(f.w.mates.unread(a.p), 1);
  for (let k = 0; k < 90; k++) f.w.mates.note(a.p, 'house'); assert.equal(S.diary.length, M.DIARY_MAX); assert.equal(M.note(S, Date.now(), 'zz', 'come'), true); assert.equal(M.note(S, Date.now(), 'zz', 'come'), false); assert.equal(f.restart().S.diary.length, M.DIARY_MAX);
});
test('うめた うえに いえを たてると、プレゼントは うめた ひとに もどる', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = f.w.S; let lot = 0; while (!R.canBuild(S, lot) || !M.hideOk(S, lot + 96 + 1)) lot++;
  const i = lot + 97; Object.assign(a.p, { x: i % 96 + 0.5, y: Math.floor(i / 96) + 0.5, in: -1 }); a.p.bag.wood = 1; await a.send({ t: 'hid', a: 'put', i, k: 'wood' }); assert.equal(S.hid.length, 1); assert.equal(a.p.bag.wood || 0, 0);
  a.p.x = 90.5; Object.assign(b.p, { x: lot % 96 + 2, y: Math.floor(lot / 96) + 4, in: -1 }); await b.send({ t: 'do', n: 1, a: 'build', k: 'house', i: lot }); assert(b.last('r').ok, b.last('r').why);
  assert.equal(S.hid.length, 0); assert.equal(a.p.bag.wood, 1); assert.equal(b.last('hid').del, i);
});
test('みんなの ボール: けった ひとの いちを つかうが、とおい いちや うみは つかわない', async (t) => {
  const f = fixture(t), a = await f.join('a'), S = f.w.S, h = M.ballHome(S), go = async (x, y) => { S.ball = null; f.w.mates.kicks.clear(); Object.assign(a.p, { x: h.x, y: h.y, in: -1 }); await a.send({ t: 'ball', v: 1, x, y }); return [S.ball.x, S.ball.y]; };
  assert.deepEqual(await go(h.x + 0.2, h.y), [h.x + 0.2, h.y]); for (const [x, y] of [[h.x + 9, h.y], ['1', 2], [NaN, 1], [undefined, undefined], [null, {}]]) assert.deepEqual(await go(x, y), [h.x, h.y]);
});
test('かおを かえると みんなに とどき、はいりなおしても のこる', async (t) => {
  const f = fixture(t), a = await f.join('a'), b = await f.join('b'), was = a.p.av;
  await a.send({ t: 'av', av: '💩' }); assert.equal(a.p.av, was); await a.send({ t: 'av' }); assert.equal(a.p.av, was);
  await a.send({ t: 'av', av: '🦖' }); assert.equal(a.p.av, '🦖'); assert.deepEqual(b.last('av'), { t: 'av', id: a.p.id, av: '🦖' }); f.restart(); assert.equal(f.w.players.get(a.p.id).av, '🦖');
});
