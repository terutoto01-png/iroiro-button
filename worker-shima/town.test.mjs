// node --test worker-shima/town.test.mjs
// おまちの しま
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import * as R from '../shima/rules.js';
import * as T from '../shima/town.js';
import { initCoast, coastAction } from './src/coast.js';
import { Social } from './src/social.js';
import { Garden } from './src/garden.js';
import { Life } from './src/life.js';
import { Mates } from './src/mates.js';
const src = readFileSync(new URL('./src/index.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '').replace('export default', 'const worker =').replace('export class Island', 'class Island');
const T0 = Date.now(), clock = { off: 0 }, RD = Date; // とけいは とめておく（おもい パソコンでも おなじ けっか）
class FD extends RD { constructor(...a) { a.length ? super(...a) : super(T0 + clock.off); } static now() { return T0 + clock.off; } }
const Island = Function('DurableObject', 'Social', 'initCoast', 'coastAction', 'R', 'Garden', 'Life', 'Mates', 'Date', src + '\nreturn Island')(class { constructor(c) { this.ctx = c; } }, Social, initCoast, coastAction, R, Garden, Life, Mates, FD);
Life.prototype.now = () => FD.now();
const at = (iso) => { clock.off = RD.parse(iso) - T0; };
function fixture(t) {
  const db = new DatabaseSync(':memory:'), socks = new Set(); let shut = 0; t.after(() => { shut = 1; db.close(); clock.off = 0; });
  const ctx = { storage: { sql: { exec(q, ...a) { if (shut) return Object.assign([], { toArray: () => [] }); const r = db.prepare(q).all(...a); r.toArray = () => r; return r; } }, transactionSync: (f) => f() }, getWebSockets: () => [...socks], blockConcurrencyWhile: (f) => f() };
  const make = () => new Island(ctx, {}); let w = make();
  const join = async (id) => { let a = { pid: null }; const s = { out: [], serializeAttachment(x) { a = structuredClone(x); }, deserializeAttachment: () => structuredClone(a), send(x) { s.out.push(JSON.parse(x)); }, close() {} }; socks.add(s); const send = (o) => w.webSocketMessage(s, JSON.stringify(o)); await send({ t: 'hi', id: id.repeat(16), av: '🐶' }); return { s, send, get p() { return w.players.get(id.repeat(16)); }, last: (k) => s.out.filter((m) => m.t === k).at(-1), quit() { socks.delete(s); w.webSocketClose(s); } }; };
  return { get w() { return w; }, restart() { w.flush(); w = make(); return w; }, join, finish(id) { for (const k in R.FACILITIES[id].cost) w.S.sites[id][k] = R.FACILITIES[id].cost[k]; const d = w.S.sites[id].door; return [d % 96 + 0.5, Math.floor(d / 96) + 0.5]; } };
}
const day0 = (iso) => R.dayOf(RD.parse(iso));

const seen = (a, f) => a.s.out.filter((o) => f(o));
async function trip(f, ...names) { const door = f.finish('wharf'), L = []; for (const n of names) { const a = await f.join(n); [a.p.x, a.p.y] = door; await a.send({ t: 'town', a: 'in' }); L.push(a); } return L; }
async function walk(a, f, k) { // ほんとうの はやさで あるく
  const q = f.w.life.town.here.get(a.p.id); for (const [x, y] of T.route(q.x, q.y, [T.PLACES[k].door])) { let n = 0; while (Math.hypot(x - q.x, y - q.y) > 0.01 && n++ < 99) { const d = Math.hypot(x - q.x, y - q.y), u = Math.min(1, 0.9 / d); clock.off += 200; await a.send({ t: 'town', a: 'mv', x: q.x + (x - q.x) * u, y: q.y + (y - q.y) * u }); } }
  assert(T.nearDoor(q, k), k); return q;
}
test('まちの ちず：ぜんぶの いりぐちへ みちが ある。あるく どうぶつは かべに はいらない', () => {
  for (const k in T.PLACES) { const r = T.route(T.START.x, T.START.y, [T.PLACES[k].door]); assert(r?.length, k); for (const [x, y] of r) assert(T.walkable(x, y)); }
  for (let v = 0; v < T.FOLK.length; v++) for (let n = 0; n < 900; n++) { const q = T.folkAt(v, n * 777); assert(T.walkable(q.x, q.y), v + ' ' + n); }
  assert(!T.walkable(NaN, 3) && !T.walkable(-1, 3) && !T.walkable(1e9, 3));
});
test('かぐやさんの しなものは まいあさ かわって、だいたい みんな まわってくる', () => {
  const S = { seed: 9 }, all = new Set(); let same = 0; for (let d = 100; d < 130; d++) { const q = T.stockOf(S, d); assert.equal(new Set(q).size, T.SHELF); assert.deepEqual(q, T.stockOf(S, d)); q.forEach((k) => { all.add(k); assert(R.ITEMS[k].town > R.ITEMS[k].p); }); if (q.join() === T.stockOf(S, d + 1).join()) same++; }
  assert.equal(all.size, T.FUR.length); assert(same < 2);
});
test('ふなつきばが できるまで いけない。とおくからも いけない', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), a = await f.join('a'); await a.send({ t: 'town', a: 'in' }); assert.equal(a.last('town').a, 'far');
  const [x, y] = f.finish('wharf'); a.p.x = x + 9; a.p.y = y; await a.send({ t: 'town', a: 'in' }); assert.equal(a.last('town').a, 'far'); a.p.x = x; await a.send({ t: 'town', a: 'in' }); assert.equal(a.last('town').a, 'in'); assert.deepEqual(a.last('town').all, []);
});
test('かう・たべる。おかねが たりない・ない しな・とおい ときは へらない', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a] = await trip(f, 'a'), k = T.stockOf(f.w.S, f.w.S.day)[0], other = T.FUR.find((q) => !T.stockOf(f.w.S, f.w.S.day).includes(q)); a.p.money = 9000; const ask = async (o) => { await a.send({ t: 'town', ...o }); return a.last('town'); };
  assert.equal((await ask({ a: 'fur', k })).why, 'far'); await walk(a, f, 'fur'); assert(!(await ask({ a: 'fur', k: other })).ok); for (const bad of ['__proto__', 'wood', 5, null, undefined]) assert(!(await ask({ a: 'fur', k: bad })).ok); assert.equal(a.p.money, 9000);
  assert((await ask({ a: 'fur', k })).ok); assert.equal(a.p.bag[k], 1); assert.equal(a.p.money, 9000 - R.ITEMS[k].town); a.p.money = 1; assert.equal((await ask({ a: 'fur', k })).why, 'short'); assert.equal(a.p.bag[k], 1);
  a.p.money = 500; a.p.hun = 10; await walk(a, f, 'soft'); for (const v of [-1, 4, 0.5, 'x', null]) assert(!(await ask({ a: 'food', k: 'soft', v })).ok, String(v)); assert.equal(a.p.money, 500); assert((await ask({ a: 'food', k: 'soft', v: 1 })).ok); assert(a.p.hun > 10); assert.equal(a.p.money, 500 - T.FOODS.soft.price); assert(!(await ask({ a: 'food', k: 'donut', v: 1 })).ok);
  const bag = { ...a.p.bag }, money = a.p.money; f.restart(); assert.deepEqual({ ...f.w.players.get(a.p.id).bag }, bag); assert.equal(f.w.players.get(a.p.id).money, money);
});
test('まちの うごきは まちに いる ひとに だけ。はやすぎる うごきは もどす', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), c = await f.join('c'), A = a.p.id; c.s.out.length = b.s.out.length = 0; await walk(a, f, 'wheel');
  const got = seen(b, (o) => o.t === 'tw' && o.id === A); assert(got.length > 10 && got.every((o) => o.m === 1 && JSON.stringify(o).length < 90)); assert.equal(seen(c, (o) => o.t === 'tw').length, 0);
  const q = { ...f.w.life.town.here.get(A) }; for (const [x, y] of [[5, 5], [NaN, 1], ['a', 'b'], [q.x + 9, q.y]]) { await a.send({ t: 'town', a: 'mv', x, y }); assert.equal(a.last('town').a, 'pos'); assert.equal(f.w.life.town.here.get(A).x, q.x); }
  await a.send({ t: 'town', a: 'out' }); assert(b.last('tw').out); assert(!f.w.life.town.here.has(A)); f.w.webSocketClose(b.s); assert.equal(f.w.life.town.here.size, 0);
});
test('かんらんしゃ：つづけて のると おなじ かご。4ひきまで。1しゅうで おわる', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), L = await trip(f, 'a', 'b', 'c', 'd', 'e'); for (const o of L) await walk(o, f, 'wheel'); const H = f.w.life.town.here, r = []; for (const o of L) { await o.send({ t: 'town', a: 'ride' }); r.push(H.get(o.p.id).r); }
  assert(r.slice(1, 4).every((q) => q.k === r[0].k && q.end === r[0].end)); assert(H.size === 5 && !(r[4].k === r[0].k && r[4].end === r[0].end)); const now = FD.now(); assert(r[0].end - now > 40e3 && r[0].end - now < 95e3 && r[4].k !== r[0].k); const ph = T.phase(r[0].k, r[0].end); assert(ph < 0.01 || ph > 0.99);
  const e = r[0].end; await L[0].send({ t: 'town', a: 'ride' }); assert.equal(H.get(L[0].p.id).r.end, e); await L[0].send({ t: 'town', a: 'off' }); assert(!H.get(L[0].p.id).r); assert.equal(L[1].last('tw').r, undefined);
});
test('サーバーが やすんで もどっても、いた ばしょから つづけられる', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), [x, y] = T.doorOf('wheel'); f.restart(); await a.send({ t: 'town', a: 'ride', x, y }); assert(a.last('town').ok); assert(f.w.life.town.here.get(a.p.id).r); await b.send({ t: 'town', a: 'mv', x: 32, y: 45 }); assert.equal(f.w.life.town.here.get(b.p.id).y, 45);
});
test('きしゃ：とまる じかんは うごかず、2ほんは はんたいがわ。すわる せきは 1ぽん 4つ', async (t) => {
  for (let n = 0; n < 4; n++) { const base = n * T.LEG, a = T.carOf(0, 1, base + 100), b = T.carOf(0, 1, base + T.STOP - 100); assert(Math.hypot(a.x - b.x, a.y - b.y) < 0.01); assert.equal(T.trainWait(base + 100), 0); for (const k of ['south', 'north']) { const [x, y] = T.doorOf(k); assert(T.nearTrain({ x, y }, base + 100).d < 2.5, k); } }
  let far = 0; for (let k = 0; k < 600; k++) { const p = T.trainRun(0, k * 100), q = T.trainRun(0, k * 100 + 100), d = ((q - p) % T.LONG + T.LONG) % T.LONG; assert(d < 0.6); far += d; assert(Math.abs(Math.abs(T.trainRun(1, k * 100) - p) - T.LONG / 2) < 1e-6); } assert(Math.abs(far - T.LONG) < 0.01);
  for (let k = 0; k < 60; k++) for (let c = 0; c < 4; c++) { const [x, y] = T.landing({ n: 0, c }, k * 1000); assert(T.walkable(x, y)); }
  at('2026-12-24T03:00:00Z'); const f = fixture(t), L = await trip(f, 'a', 'b', 'c', 'd', 'e'), H = f.w.life.town.here; await L[0].send({ t: 'town', a: 'train', n: 0 }); const far0 = L[0].last('town'); for (const o of L) await walk(o, f, 'south');
  clock.off += T.LEG - (FD.now() % T.LEG) + 500; const n = T.nearTrain(H.get(L[0].p.id), FD.now()).n; for (const o of L) await o.send({ t: 'town', a: 'train', n }); assert(far0.a === 'train');
  assert.deepEqual(L.slice(0, 4).map((o) => H.get(o.p.id).r.c), [0, 1, 2, 3]); assert.equal(L[4].last('town').why, 'full'); await L[4].send({ t: 'town', a: 'train', n: 1 - n }); assert.equal(L[4].last('town').why, 'far');
  const before = L[1].s.out.length; await L[0].send({ t: 'town', a: 'toot' }); await L[0].send({ t: 'town', a: 'toot' }); assert.equal(L[1].s.out.length - before, 1); assert.equal(L[1].last('tw').toot, n);
  clock.off += 15e3; await L[0].send({ t: 'town', a: 'off' }); const q = H.get(L[0].p.id); assert(!q.r && T.walkable(q.x, q.y)); await L[4].send({ t: 'town', a: 'toot' });
  clock.off += T.LEG; await walk(L[4], f, 'wheel'); await L[4].send({ t: 'town', a: 'ride' }); assert(H.get(L[4].p.id).r.k >= 0); // きしゃの ひとと まざらない
});
test('つりぼり：かかってから ひくと つれる。はやすぎ・おそすぎ・とおく・にせの ごうず は もらえない', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), H = f.w.life.town.here; await a.send({ t: 'town', a: 'cast' }); assert.equal(a.last('town').why, 'far'); await walk(a, f, 'pond'); const q = H.get(a.p.id), n = () => Object.keys(a.p.bag).filter((k) => T.CATCH.some((c) => c[0] === k)).reduce((s, k) => s + a.p.bag[k], 0);
  await a.send({ t: 'town', a: 'cast' }); const F = a.last('town').f; assert.deepEqual(b.last('tw').f, F); await a.send({ t: 'town', a: 'mv', x: q.x, y: q.y }); assert(q.f); await a.send({ t: 'town', a: 'reel', b: F[2] }); assert.equal(n(), 0); await a.send({ t: 'town', a: 'reel', b: 5 }); assert.equal(n(), 0);
  clock.off += 4500; await a.send({ t: 'town', a: 'reel', b: F[2] }); assert.equal(n(), 1); await a.send({ t: 'town', a: 'reel', b: F[2] }); assert.equal(n(), 1); assert(b.last('tw').c && !b.last('tw').f);
  await a.send({ t: 'town', a: 'cast' }); const G = a.last('town').f; clock.off += 20e3; await a.send({ t: 'town', a: 'reel', b: G[2] }); assert.equal(a.last('town').why, 'gone'); assert.equal(n(), 1); await a.send({ t: 'town', a: 'cast' }); await a.send({ t: 'town', a: 'mv', x: q.x, y: q.y, f: 0 }); assert(!q.f);
  const got = {}; for (let k = 0; k < 2000; k++) { const [i, cm] = T.hook((k + 0.5) / 2000, 0.5); got[i] = (got[i] || 0) + 1; assert(R.ITEMS[i] && R.STOCK[i] && cm > 0); } assert.equal(Object.keys(got).length, T.CATCH.length); assert(T.SPOTS.every(([x, y]) => T.walkable(x, y) && T.byPond({ x: x + 0.5, y: y + 0.5 })));
});
test('ふくやさん・ペットやさん：かった ひとだけ つけられる。にせの もの・2かいめ・とおくは だめ', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), ask = async (o) => { await a.send({ t: 'town', ...o }); return a.last('town'); }, list = T.wearOf(f.w.S, f.w.S.day), k = list[0], hat = list[3]; a.p.money = 9000; assert.equal(list.length, 6);
  await a.send({ t: 'look', k: 'fit', v: k }); await a.send({ t: 'look', k: 'hat', v: hat }); assert(!a.p.look?.fit && !a.p.look?.hat); assert.equal((await ask({ a: 'wear', k })).why, 'far'); await walk(a, f, 'cloth');
  for (const bad of ['__proto__', 'constructor', 'cap', 'none', 7, null]) assert(!(await ask({ a: 'wear', k: bad })).ok); const other = Object.keys(T.wearInfo('dress') && { dress: 1, overall: 1, sailor: 1, kimono: 1, hero: 1, space: 1 }).find((q) => !list.includes(q)); assert.equal((await ask({ a: 'wear', k: other })).why, 'day'); assert.equal(a.p.money, 9000);
  await ask({ a: 'wear', k }); assert.deepEqual(a.p.wd, [k]); assert.equal(a.p.look.fit, k); assert.deepEqual(b.last('look').L, { fit: k }); assert.equal(a.p.money, 9000 - T.wearInfo(k)[1]); assert.equal((await ask({ a: 'wear', k })).why, 'have'); await a.send({ t: 'look', k: 'fit', v: 'none' }); assert.equal(a.p.look.fit, 'none'); await b.send({ t: 'look', k: 'fit', v: k }); assert(!b.p.look?.fit);
  await walk(a, f, 'petshop'); await a.send({ t: 'pet', a: 'get', k: 'cat' }); await a.send({ t: 'pet', a: 'look', h: 'wing' }); assert(!a.p.pet.l.cat.h); for (const bad of ['__proto__', 3, undefined]) assert(!(await ask({ a: 'pw', k: bad })).ok); await ask({ a: 'pw', k: 'wing' }); assert.equal(a.p.pet.l.cat.h, 'wing'); assert.equal(b.last('pet').q.h, 'wing'); assert.equal((await ask({ a: 'pw', k: 'wing' })).why, 'have');
  await a.send({ t: 'pet', a: 'look', h: '' }); assert.equal(a.p.pet.l.cat.h, ''); const id = a.p.id; f.restart(); assert.deepEqual(f.w.players.get(id).wd, [k]); assert.deepEqual(f.w.players.get(id).pw, ['wing']);
});
test('まとあて：あたった かずだけ。0こでも 1こ。はやすぎる・にせの かずは へらす。くまは 1にち 1かい', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a] = await trip(f, 'a'), ask = async (o) => { await a.send({ t: 'town', ...o }); return a.last('town'); }; a.p.money = 260; assert.equal((await ask({ a: 'shoot' })).why, 'far'); await walk(a, f, 'shoot'); assert.equal((await ask({ a: 'prize', n: 10 })).why, 'gone');
  const play = async (n, ms = 9000) => { assert((await ask({ a: 'shoot' })).ok); clock.off += ms; const r = await ask({ a: 'prize', n }); assert(r.ok); return r.got; }; assert.equal((await play(0)).length, 1); assert.equal((await play(10, 600)).length, 2); const g = await play(10); assert.equal(g.length, 11); assert.equal(g.at(-1), 'ykuma'); assert.equal((await play(999)).length, 10); assert.equal((await play('x')).length, 1);
  assert.equal(a.p.money, 10); assert.equal((await ask({ a: 'shoot' })).why, 'short'); assert.equal((await ask({ a: 'prize', n: 10 })).why, 'gone'); assert(g.every((k) => R.ITEMS[k]));
});
test('メリーゴーランド：4にん まで、べつべつの うま。かんらんしゃとは まざらない', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), L = await trip(f, 'a', 'b', 'c', 'd', 'e'); for (const a of L) await walk(a, f, 'merry'); for (const a of L) await a.send({ t: 'town', a: 'merry' });
  const h = f.w.life.town.here, r = L.map((a) => h.get(a.p.id).r); assert.equal(new Set(r.slice(0, 4).map((q) => q.m)).size, 4); assert(!r[4]); assert.equal(L[4].last('town').why, 'full'); assert(seen(L[1], (o) => o.t === 'tw' && o.id === L[3].p.id && o.r?.m === r[3].m).length);
  await walk(L[4], f, 'wheel'); await L[4].send({ t: 'town', a: 'ride' }); assert(h.get(L[4].p.id).r.k >= 0); await L[0].send({ t: 'town', a: 'off' }); assert(!h.get(L[0].p.id).r); assert(T.nearDoor(h.get(L[0].p.id), 'merry')); for (let n = 0; n < 200; n++) for (let k = 0; k < 6; k++) { const q = T.horseAt(k, n * 333); assert(q.up >= 0 && q.up <= 1 && Math.abs(q.x - 18) < 2.4); }
});
test('ボウリングと ピザ：けいひんの かず、にせの ピザは だめ、みんなに みえる', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), ask = async (o) => { await a.send({ t: 'town', ...o }); return a.last('town'); }; a.p.money = 1000; await walk(a, f, 'bowl'); for (const g of ['__proto__', 'shoot', 5]) assert(!(await ask({ a: 'shoot', g })).ok); assert.equal(a.p.money, 1000);
  const play = async (n, ms) => { assert((await ask({ a: 'shoot', g: 'bowl' })).ok); clock.off += ms; return (await ask({ a: 'prize', n })).got; }; assert.equal((await play(0, 9e3)).length, 1); assert.equal((await play(29, 2e4)).length, 5); assert.equal((await play(30, 2e4)).at(-1), 'ypin'); assert.equal((await play(30, 2e4)).length, 6); assert.equal((await play(30, 900)).length, 2); assert.equal(a.p.money, 700);
  await walk(a, f, 'pizza'); a.p.hun = 10; for (const v of ['', '8aa', '0a', '0AA', 'x'.repeat(61), '0aa'.repeat(21), null, 3, {}]) assert(!(await ask({ a: 'food', k: 'pizza', v })).ok); assert((await ask({ a: 'food', k: 'pizza', v: '0aa7zz' })).ok); assert.equal(a.p.money, 620); assert.equal(a.p.hun, 55); assert.equal(b.last('tw').s[1], '0aa7zz');
});
test('カート：はやく はしれる。⭐を 8こ あつめると 1にち 1かい コイン。おりたら ふつうの はやさ', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), ask = async (o) => { await a.send({ t: 'town', ...o }); return a.last('town'); }, q = f.w.life.town.here.get(a.p.id); assert.equal((await ask({ a: 'kart', k: 0 })).why, 'far'); await walk(a, f, 'kart');
  for (const k of [6, -2, 0.5, '1', null]) assert(!(await ask({ a: 'kart', k })).ok); await ask({ a: 'kart', k: 5 }); assert.equal(q.k, 5); assert.equal(b.last('tw').k, 5); a.p.money = 0;
  const drive = async () => { for (const s of [[21, 36], [46, 36], [56, 24], [48, 16], [43, 9], [32, 15], [18, 16], [8, 24]]) for (const [x, y] of T.route(q.x, q.y, [s])) { let n = 0; while (Math.hypot(x - q.x, y - q.y) > 0.01 && n++ < 9) { const d = Math.hypot(x - q.x, y - q.y), u = Math.min(1, 1.5 / d); clock.off += 170; await a.send({ t: 'town', a: 'mv', x: q.x + (x - q.x) * u, y: q.y + (y - q.y) * u }); } } };
  assert(T.STARS.every(([x, y]) => T.walkable(x, y))); await drive(); assert.equal(seen(a, (o) => o.a === 'star').length, 7); assert.equal(seen(a, (o) => o.a === 'pos').length, 0); assert.equal(a.last('town').up ?? seen(a, (o) => o.a === 'lap')[0].up, T.LAP); assert.equal(a.p.money, T.LAP); clock.off += T.REST; await drive(); assert.equal(seen(a, (o) => o.a === 'lap').length, 2); assert.equal(a.p.money, T.LAP);
  const n = b.s.out.length; await a.send({ t: 'town', a: 'honk' }); await a.send({ t: 'town', a: 'honk' }); assert.equal(b.s.out.length - n, 1); await ask({ a: 'kart', k: -1 }); assert.equal(q.k, undefined); assert.equal(b.last('tw').k, undefined); await a.send({ t: 'town', a: 'honk' }); assert.equal(b.s.out.length - n, 2);
  clock.off += 200; await a.send({ t: 'town', a: 'mv', x: q.x + 2.9, y: q.y }); assert.equal(a.last('town').a, 'pos');
});
test('ふうせんと ピアノ：かうと もって あるけて、はなすと みんなに みえる。きれても もった まま', async (t) => {
  at('2026-12-24T03:00:00Z'); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), ask = async (o) => { await a.send({ t: 'town', ...o }); return a.last('town'); }; a.p.money = 65; assert.equal((await ask({ a: 'balloon', v: 1 })).why, 'far'); await walk(a, f, 'balloon');
  for (const v of [6, -1, 'x', 1.5, null]) assert(!(await ask({ a: 'balloon', v })).ok); assert((await ask({ a: 'balloon', v: 3 })).ok); assert.equal(a.p.money, 35); assert.equal(a.p.bag.yfusen, 1); assert(R.ITEMS.yfusen.fur); assert.equal(b.last('tw').b, 3);
  const [x, y] = T.doorOf('balloon'); await ask({ a: 'in', x, y, b: 3, k: 2, g: 7 }); const q = f.w.life.town.here.get(a.p.id); assert.deepEqual([q.b, q.k, q.g], [3, 2, 7]); await ask({ a: 'in', x, y, b: 99, k: 'a', g: 255 }); assert.equal(f.w.life.town.here.get(a.p.id).b, undefined);
  await ask({ a: 'balloon', v: 0 }); await a.send({ t: 'town', a: 'fly' }); assert.equal(seen(b, (o) => o.fly === 0).length, 1); assert.equal(b.last('tw').b, undefined); await a.send({ t: 'town', a: 'fly' }); assert.equal(seen(b, (o) => o.fly === 0).length, 1); assert.equal((await ask({ a: 'balloon', v: 0 })).why, 'short');
  const n = b.s.out.length; for (const k of [0, 8, -1, 'x']) { await a.send({ t: 'town', a: 'key', n: k }); clock.off += 100; } assert.equal(b.s.out.length - n, 1); assert.equal(b.last('tw').key, 0); for (let k = 0; k < 8; k++) assert.equal(T.keyAt(37.5 + k, 39), k); assert.equal(T.keyAt(36.9, 39), -1); assert(T.walkable(40, 39));
});
