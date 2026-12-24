// node --test worker-shima/life.test.mjs
// てんき・ゆきだるま・じぶんの おみせ・うみ・すいぞくかん
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import * as R from '../shima/rules.js';
import * as L from '../shima/life.js';
import { initCoast, coastAction } from './src/coast.js';
import { Social } from './src/social.js';
import { Garden } from './src/garden.js';
import { Life } from './src/life.js';
import { Mates } from './src/mates.js';
const src = readFileSync(new URL('./src/index.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '').replace('export default', 'const worker =').replace('export class Island', 'class Island');
const T0 = Date.now(), clock = { off: 0 }, RD = Date; // とけいは とめておく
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

test('てんきは こよみと たねで きまる', () => {
  const S = { seed: 7 }, kinds = (iso) => { const o = {}; for (let k = 0; k < 40; k++) { const q = R.dayWeather(S, day0(iso) + k); o[q] = (o[q] || 0) + 1; } return o; };
  assert.deepEqual(Object.keys(kinds('2026-12-24T03:00:00Z')), ['snow']);
  const jan = kinds('2027-01-15T03:00:00Z'), jul = kinds('2027-07-15T03:00:00Z'); assert(jan.snow && jan.rain && jan.clear && !jul.snow && jul.rain && jul.clear);
  assert.equal(R.winter(RD.parse('2027-02-28T14:00:00Z')), true); assert.equal(R.winter(RD.parse('2027-02-28T16:00:00Z')), false);
  for (let d = day0('2027-07-15T03:00:00Z'), n = 0; n < 60; n++) { if (R.dayWeather(S, d + n) !== 'rain') continue; let bow = 0; for (let k = 0; k < 180; k++) { const q = R.skyAt(S, (d + n) * R.DAY_MS + k * 1e4); assert(q.f >= 0 && q.f <= 1 && q.bow >= 0 && q.bow <= 1); bow = Math.max(bow, q.bow); } assert(bow > 0.9); }
});
test('あめの あさは はたけに みずが かかる', (t) => {
  const S = R.newState(R.makeWorld(5, 96, 80)); let d = day0('2027-07-15T03:00:00Z'); while (R.dayWeather(S, d) !== 'rain') d++;
  S.day = d - 1; const i = [...S.g.keys()].find((j) => S.g[j] === R.G.SOIL); S.o[i] = R.O.CROP; S.crop.set(i, { k: 'carrot', own: 'a', gr: 0, u: 0, w: 0 });
  assert(R.daily(S, d * R.DAY_MS, []).includes(i)); assert(R.cropWet(S.crop.get(i), d * R.DAY_MS + 1e6));
});
test('ゆきだま 2つで ゆきだるま。はるに とける', async (t) => {
  at('2027-01-20T03:10:00Z'); const f = fixture(t), a = await f.join('a'), b = await f.join('b'), W = f.w.S.snow; assert.equal(W.balls.length, 5);
  const [x, y] = [W.balls[0], W.balls[1]]; const go = (P, q) => { P.p.x = q.x; P.p.y = q.y; };
  await b.send({ t: 'snow', a: 'grab', v: 0 }); assert.equal(b.last('snow').why, 'far');
  go(a, x); await a.send({ t: 'snow', a: 'grab', v: 0 }); assert.equal(x.by, a.p.id); go(b, x); await b.send({ t: 'snow', a: 'grab', v: 0 }); assert.equal(b.last('snow').why, 'busy');
  a.p.mt = 0; const [dx, dy] = [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].find(([p, q]) => { const j = Math.floor(x.y + q) * 96 + Math.floor(x.x + p); return R.walkable(f.w.S, j) && f.w.S.g[j] === R.G.GRASS; }); await a.send({ t: 'mv', x: x.x + dx, y: x.y + dy, h: -1 }); assert(x.d > 0.3);
  f.restart(); const W2 = f.w.S.snow; assert.equal(W2.balls[0].by, a.p.id, 'つないだままなら もった まま'); W2.balls[0].d = 45;
  go(a, W2.balls[1]); await a.send({ t: 'snow', a: 'join', v: 1 }); assert.equal(W2.men.length, 1, JSON.stringify(a.last('snow'))); assert.equal(W2.balls.length, 3); const m = W2.men[0]; assert(m.b >= m.a * 0.6);
  go(b, m); await b.send({ t: 'snow', a: 'dress', id: m.id, h: 'knit', c: 3, f: 2 }); assert.deepEqual([m.h, m.c, m.f], ['knit', 3, 2]);
  await b.send({ t: 'snow', a: 'dress', id: m.id, h: '__proto__', c: 99, f: -1 }); assert.deepEqual([m.h, m.c, m.f], ['knit', 3, 2]); await b.send({ t: 'snow', a: 'melt', id: m.id }); assert.equal(b.last('snow').why, 'owner');
  go(a, W2.balls[0]); await a.send({ t: 'snow', a: 'grab', v: 0 }); a.quit(); assert.equal(W2.balls[0].by, undefined, 'きれたら おとす');
  at('2027-03-02T03:00:00Z'); await b.send({ t: 'day' }); assert.equal(f.w.S.snow.men.length + f.w.S.snow.balls.length, 0);
});
test('みせは るすの あいだも うれて、うりあげは 1ど だけ', async (t) => {
  at('2027-07-20T03:00:00Z'); const f = fixture(t), a = await f.join('a'), b = await f.join('b'), S = f.w.S, P = a.p, i = [...S.g.keys()].find((j) => L.stallSpot(S, j, P.id));
  P.x = i % 96 + 0.5; P.y = Math.floor(i / 96) + 1.5; await a.send({ t: 'mk', a: 'open', i }); assert.equal(a.last('mk').why, 'short');
  P.money = 1000; P.bag.wood = 50; P.bag.stone = 50; P.bag.curry = 12; await a.send({ t: 'mk', a: 'open', i }); assert(P.stall && S.taken.has(i)); assert.equal(P.money, 700);
  assert.equal(R.canBuild(S, i - 96 - 1), false); assert.equal(L.stallSpot(S, i, b.p.id), false);
  await a.send({ t: 'mk', a: 'put', k: 'curry', c: 99 }); assert.equal(a.last('mk').why, 'item'); await a.send({ t: 'mk', a: 'put', k: 'curry', c: 10 }); assert.equal(P.bag.curry, 2); await a.send({ t: 'mk', a: 'put', k: 'curry', c: 2 }); assert.equal(a.last('mk').why, 'full'); await a.send({ t: 'mk', a: 'put', k: 'house', c: 1 }); assert.equal(a.last('mk').why, 'item');
  await b.send({ t: 'mk', a: 'cash' }); assert.equal(b.last('mk').why, 'far');
  f.restart(); clock.off += 20 * 6e4; const q = L.stallNow(f.w.S, a.p.stall, FD.now()); assert.equal(q.n, 5); assert.deepEqual(q.sh[0], ['curry', 5]);
  const m0 = a.p.money; await a.send({ t: 'mk', a: 'cash' }); assert.equal(a.p.money, m0 + q.till); assert(q.till >= 5 * 300 && q.till <= 5 * 384); await a.send({ t: 'mk', a: 'cash' }); assert.equal(a.p.money, m0 + q.till);
  clock.off += 9 * 36e5; const e = L.stallNow(f.w.S, a.p.stall, FD.now()); assert(!L.stallOpen(e) && e.n === 10 && FD.now() - e.t < e.iv, 'からでも とけいは すすむ');
  await a.send({ t: 'mk', a: 'style', c: 'm3', s: 'm9', w: 77 }); assert.equal(a.p.stall.c, 'm3'); assert.notEqual(a.p.stall.w, 77);
  a.p.yard = { r0: 2, r1: 1 }; await a.send({ t: 'mk', a: 'bouquet' }); assert.equal(a.p.bag.bouquet, 1); assert.deepEqual(a.p.yard, {});
});
test('みせの うりあげは いつ みても おなじ', () => {
  const S = { seed: 9, W: 96, H: 80, sites: {} }, st = { ...L.newStall(S, 3000, 1e12), sh: [['curry', 10], ['cake', 7], 0, ['chair', 3]] }, once = L.stallNow(S, st, 1e12 + 5e6); let q = st; for (let k = 1; k <= 50; k++) q = L.stallNow(S, q, 1e12 + k * 1e5); assert.deepEqual(q, once);
});
test('もぐる・つかまえる・すいぞくかん', async (t) => {
  at('2027-07-20T03:05:00Z'); const f = fixture(t), a = await f.join('a'), b = await f.join('b'), P = a.p;
  await a.send({ t: 'sea', a: 'in' }); assert.equal(a.last('sea').a, 'far'); const [x, y] = f.finish('wharf'); P.x = x; P.y = y; await a.send({ t: 'sea', a: 'in' }); assert.equal(a.last('sea').a, 'in'); assert.equal(b.last('at').at, 'dive');
  const L0 = f.w.life, now = FD.now(), me = L0.dive.get(P.id), far = (n) => { const e = L.fishAt(f.w.S, n, now); return Math.hypot(e.x - me.x, e.y - me.y); }, v = [0, 1, 2, 3, 4, 5].sort((m, n) => far(n) - far(m))[0], q = L.fishAt(f.w.S, v, now); await a.send({ t: 'sea', a: 'get', k: 'f', v }); assert.equal(a.last('sea').did, 'away');
  Object.assign(L0.dive.get(P.id), { x: q.x, y: q.y }); const n0 = P.bag[q.k] || 0; await a.send({ t: 'sea', a: 'get', k: 'f', v }); assert.equal(a.last('sea').did, 'got'); assert.equal(P.bag[q.k], n0 + 1); await a.send({ t: 'sea', a: 'get', k: 'f', v }); assert.equal(a.last('sea').did, 'gone'); assert.equal(P.bag[q.k], n0 + 1);
  await a.send({ t: 'sea', a: 'mv', x: q.x, y: 40 }); assert(L0.dive.get(P.id).y < 16, 'タンクより ふかくは いけない'); L0.dive.get(P.id).air = now - 1e6; await a.send({ t: 'sea', a: 'get', k: 'p', v: 0 }); assert.equal(a.last('sea').did, 'air');
  await a.send({ t: 'sea', a: 'tank' }); assert.equal(a.last('sea').a, 'short'); P.money = 600; P.bag.iron = 4; await a.send({ t: 'sea', a: 'tank' }); assert.equal(P.tank, 1); assert.equal(P.money, 100); await a.send({ t: 'sea', a: 'out' }); assert.equal(L0.dive.size, 0);
  const [ax, ay] = f.finish('aqua'); P.x = ax; P.y = ay; for (let k = 0; k < 8; k++) { P.bag.kumanomi = 1; await a.send({ t: 'aq', a: 'give', k: 'kumanomi' }); } assert.equal(f.w.S.aqua.f.kumanomi, 6); assert.equal(P.bag.kumanomi, 1);
  P.bag.sango = 1; await a.send({ t: 'aq', a: 'deco', k: 'coral', z: 0, x: 0.5, y: 0.5, c: 2 }); const d = f.w.S.aqua.d[0]; assert(d && !P.bag.sango); b.p.x = ax; b.p.y = ay; await b.send({ t: 'aq', a: 'lift', id: d.id }); assert.equal(b.last('aq').why, 'owner'); await b.send({ t: 'aq', a: 'deco', k: 'constructor', z: 0, x: 0.5, y: 0.5, c: 2 }); assert.equal(b.last('aq').why, 'item');
  f.restart(); assert.equal(f.w.S.aqua.f.kumanomi, 6); await a.send({ t: 'aq', a: 'lift', id: d.id }); assert.equal(a.p.bag.sango, 1); assert.equal(f.w.S.aqua.d.length, 0);
});
test('うみの さかなは とぎれず およぎ、がめんの なかに いる', () => {
  const S = { seed: 3 }, t0 = Math.floor(1.8e12 / R.DAY_MS) * R.DAY_MS + 5000; for (let v = 0; v < L.SEA_FISH_N; v++) for (let k = 0; k < 300; k++) { const a = L.fishAt(S, v, t0 + k * 200), b = L.fishAt(S, v, t0 + k * 200 + 200); assert(a.x > 0.5 && a.x < L.SEA_W - 0.5 && a.y > 1 && a.y < L.SEA_H, a.k + a.y); assert(Math.hypot(a.x - b.x, a.y - b.y) < 0.8, a.k); }
  for (let v = 0; v < L.SEA_PICK_N; v++) { const q = L.seaPick(S, 5, v); assert(q.y < L.TANKS[Math.floor(v / 3)].depth && R.ITEMS[q.k]); }
});
