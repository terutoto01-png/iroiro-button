// node --test worker-shima/dino.test.mjs
// きょうりゅうの しま
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import * as R from '../shima/rules.js';
import * as D from '../shima/dino.js';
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
async function trip(f, ...names) { const door = f.finish('wharf'), L = []; for (const n of names) { const a = await f.join(n); [a.p.x, a.p.y] = door; await a.send({ t: 'dino', a: 'in' }); L.push(a); } return L; }
const pos = (a, f) => f.w.life.dino.here.get(a.p.id);
async function walk(a, f, goals) { // ほんとうの はやさで いく
  const q = pos(a, f), k = q.r ? q.r[2] : -1, sp = q.r ? D.RIDE : 1, r = k === 3 ? [goals[0]] : D.route(k, q.x, q.y, goals); assert(r, 'みちが ない'); for (const [x, y] of r) { let n = 0; while (Math.hypot(x - q.x, y - q.y) > 0.01 && n++ < 99) { const d = Math.hypot(x - q.x, y - q.y), u = Math.min(1, 0.9 * sp / d); clock.off += 200; await a.send({ t: 'dino', a: 'mv', x: q.x + (x - q.x) * u, y: q.y + (y - q.y) * u }); } } assert.equal(seen(a, (o) => o.a === 'pos').length, 0); return q;
}
const ask = async (a, o) => { await a.send({ t: 'dino', ...o }); return a.last('dino'); };
const DAY = '2026-12-24T03:00:00Z';
test('ちず：たまご・きのみ・す・たから ぜんぶに いける。のらないと いけない ところが ある', () => {
  for (const h of D.HIDES) assert(D.route(-1, 30, 42, [h])); for (const b of D.BUSHES) assert(D.route(-1, 30, 42, D.beside(-1, ...b))); for (let s = 0; s < D.SLOTS; s++) assert(D.walkable(...D.slotAt(s)));
  D.FINDS.forEach(([k, x, y], n) => { const goal = D.beside(k, x, y); assert(goal.length, 'find' + n); assert(D.route(k, 30, 42, goal), 'find' + n); if (k === 3 || k === 4) assert.equal(D.beside(-1, x, y).length, 0, 'あるいて いけては だめ ' + n); });
  for (let j = 0; j < D.MAX; j++) for (let n = 0; n < 300; n++) { const q = D.roam('dog', j, n * 777); assert(q.go || D.walkable(q.x, q.y)); } for (const [x, y] of [[NaN, 1], [-5, 3], [1e9, 0]]) for (const k of [-1, 3, 4]) assert(!D.canGo(k, x, y));
  for (const [x, y] of [[14, 20], [3, 3], [56, 6]]) assert(D.walkable(...D.landing(x, y)));
});
test('たまご：みつけて すで なでると うまれる。だれの たまごでも てつだえる。もちぬしは かわらない', async (t) => {
  at(DAY); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), d = a.p.dino; assert.equal((await ask(a, { a: 'grab', n: 0 })).why, 'far'); assert.equal(d.h[0], 0); await walk(a, f, [D.HIDES[d.h[0]]]); assert((await ask(a, { a: 'grab', n: 0 })).ok); assert.equal(b.last('dw').c, d.e.c); assert.equal((await ask(a, { a: 'grab', n: 0 })).why, 'gone');
  assert.equal((await ask(a, { a: 'nest' })).why, 'far'); await a.send({ t: 'dino', a: 'warm', o: a.p.id }); assert.equal(d.e.h, 0); await walk(a, f, [[30, 25]]); assert((await ask(a, { a: 'nest' })).ok); assert.deepEqual(b.last('dw').d[2], d.e); const k = d.e.k; await b.send({ t: 'dino', a: 'warm', o: a.p.id }); assert.equal(d.e.h, 0); await walk(b, f, [[31, 26]]);
  for (let n = 0; n < 6; n++) { clock.off += 120; await a.send({ t: 'dino', a: 'warm', o: a.p.id }); await a.send({ t: 'dino', a: 'warm', o: a.p.id }); await b.send({ t: 'dino', a: 'warm', o: a.p.id }); } assert.equal(d.e, undefined); assert.deepEqual(d.l.map((v) => [v[0], v[2]]), [[k, 0]]); assert.deepEqual(b.p.dino.l, []); assert.equal(b.last('dw').born[0], k); for (const o of ['__proto__', 5, null, 'zz']) await a.send({ t: 'dino', a: 'warm', o });
  const id = a.p.id; f.restart(); assert.deepEqual(f.w.players.get(id).dino.l, d.l);
});
test('きのみで そだつ。おおきく なったら のれる。ひとりずつ', async (t) => {
  at(DAY); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), d = a.p.dino; d.l.push([1, 0, 0]); const id = a.p.id, near = async (o) => { const r = D.roam(id, 0, FD.now()); await walk(o, f, [[r.x, r.y]]); }; await near(a); assert.equal((await ask(a, { a: 'feed', o: id, j: 0 })).why, 'none'); assert.equal((await ask(a, { a: 'ride', o: id, j: 0 })).why, 'small');
  await walk(a, f, D.beside(-1, ...D.BUSHES[0])); assert((await ask(a, { a: 'pick', n: 0 })).ok); assert.equal((await ask(a, { a: 'pick', n: 0 })).why, 'wait'); assert.equal((await ask(a, { a: 'pick', n: 9 })).why, 'far'); clock.off += D.REGROW; assert((await ask(a, { a: 'pick', n: 0 })).ok); assert.equal(d.b, 2); d.b = 9; clock.off += D.REGROW; assert.equal((await ask(a, { a: 'pick', n: 0 })).why, 'full');
  await near(a); for (let n = 0; n < 8; n++) assert((await ask(a, { a: 'feed', o: id, j: 0 })).ok); assert.equal(d.l[0][2], D.BIG); assert.equal(d.b, 1); assert.equal((await ask(a, { a: 'feed', o: id, j: 0 })).why, 'big'); for (const j of [-1, 1, 'x', null]) assert(!(await ask(a, { a: 'ride', o: id, j })).ok); await near(b); assert((await ask(b, { a: 'ride', o: id, j: 0 })).ok); assert.deepEqual(a.last('dw').r, [id, 0, 1]); await near(a); assert.equal((await ask(a, { a: 'ride', o: id, j: 0 })).why, 'used'); await b.send({ t: 'dino', a: 'off' }); await near(a); assert((await ask(a, { a: 'ride', o: id, j: 0 })).ok);
});
test('ちから：あう きょうりゅうだけ、1にち 1かい。みずの うえで おりたら りくへ もどる', async (t) => {
  at(DAY); const f = fixture(t), [a] = await trip(f, 'a'), d = a.p.dino, q = pos(a, f); let sum = 0;
  for (let n = 0; n < D.FINDS.length; n++) { const [k, x, y] = D.FINDS[n]; q.r = [a.p.id, 0, (k + 1) % 6]; assert.equal((await ask(a, { a: 'find', n })).why, 'kind'); q.r = [a.p.id, 0, k]; if (Math.hypot(q.x - x, q.y - y) > 3.3) assert.equal((await ask(a, { a: 'find', n })).why, 'far'); await walk(a, f, k === 3 ? [[x - 1, y]] : D.beside(k, x, y)); const r = await ask(a, { a: 'find', n }); assert(r.ok, n); if (k !== 3) sum += R.ITEMS[r.it].p; assert.equal((await ask(a, { a: 'find', n })).why, 'gone'); if (k === 3) assert.equal(d.e.c, D.RAINBOW); if (k === 4) { await a.send({ t: 'dino', a: 'off' }); assert(D.walkable(q.x, q.y)); a.s.out.length = 0; } }
  assert(sum > 400 && sum < 900, sum); for (const n of [-1, 99, 'x', 1.5, null]) assert(!(await ask(a, { a: 'find', n })).ok); D.dayOf(a.p, d.day + 1); assert.equal(d.f, 0); assert(d.e); assert.notEqual(d.h[0], d.h[1]);
});
test('6しゅるい そろうと ほねの かざり（1かいだけ）。はやすぎる うごき・でると みんなに つたわる', async (t) => {
  at(DAY); const f = fixture(t), [a, b] = await trip(f, 'a', 'b'), d = a.p.dino, got = []; for (let n = 0; n < 7; n++) { const k = D.newKind(d, 0.99); got.push(k); d.e = { k, c: 0, h: D.WARM - 1, s: 0 }; pos(a, f).x = 30; pos(a, f).y = 25; clock.off += 200; await a.send({ t: 'dino', a: 'warm', o: a.p.id }); } assert.equal(new Set(got.slice(0, 6)).size, 6); assert.equal(a.p.bag.dfos, 1); assert(R.ITEMS.dfos.fur);
  await a.send({ t: 'dino', a: 'mv', x: 50, y: 25 }); assert.equal(a.last('dino').a, 'pos'); await a.send({ t: 'dino', a: 'out' }); assert(b.last('dw').out); assert(!f.w.life.dino.here.has(a.p.id)); const n = a.s.out.length; await b.send({ t: 'dino', a: 'mv', x: 30, y: 42 }); assert.equal(seen({ s: { out: a.s.out.slice(n) } }, (o) => o.t === 'dw').length, 0);
});
