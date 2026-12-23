// node --test worker-shima/social.test.mjs
// 実際の Island と SQLite を使い、Cloudflare の接続と時刻待ちだけを置き換える。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import * as R from '../shima/rules.js';
import { initCoast, coastAction } from './src/coast.js';
import { drawTide } from '../shima/tide-art.js';
import { Social } from './src/social.js';
import { Garden } from './src/garden.js';
import { Life } from './src/life.js';
import { Mates } from './src/mates.js';
import * as Gd from '../shima/garden.js';
const src = readFileSync(new URL('./src/index.js', import.meta.url), 'utf8')
  .replace(/^import .*$/gm, '')
  .replace('export default', 'const worker =')
  .replace('export class Island', 'class Island');
const Island = Function(
  'DurableObject',
  'Social',
  'initCoast',
  'coastAction',
  'R',
  'Garden',
  'Life',
  'Mates',
  src + '\nreturn Island'
)(
  class {
    constructor(ctx) {
      this.ctx = ctx;
    }
  },
  Social,
  initCoast,
  coastAction,
  R,
  Garden,
  Life,
  Mates
);
function fixture(t) {
  const db = new DatabaseSync(':memory:');
  const sockets = new Set();
  t.after(() => db.close());
  const ctx = {
    storage: {
      sql: {
        exec(sql, ...args) {
          const rows = db.prepare(sql).all(...args);
          rows.toArray = () => rows;
          return rows;
        },
      },
      transactionSync(fn) {
        db.exec('BEGIN');
        try {
          fn();
          db.exec('COMMIT');
        } catch (e) {
          db.exec('ROLLBACK');
          throw e;
        }
      },
    },
    getWebSockets: () => [...sockets],
    blockConcurrencyWhile: (fn) => fn(),
  };
  function load() {
    const w = new Island(ctx, { FAST: '30' });
    w.later = () => {};
    t.after(() => {
      clearTimeout(w.posT);
      clearTimeout(w.flushT);
    });
    return w;
  }
  function join(w, id) {
    let a = { pid: null };
    const s = {
      messages: [],
      serializeAttachment(x) {
        a = structuredClone(x);
      },
      deserializeAttachment() {
        return structuredClone(a);
      },
      send(x) {
        this.messages.push(JSON.parse(x));
      },
    };
    sockets.add(s);
    w.hello(s, { id, av: '🐶' }, Date.now());
    const p = w.players.get(id);
    w.move(s, p, { x: p.x, y: p.y, h: -1 }, Date.now());
    return {
      s,
      p,
      leave() {
        sockets.delete(s);
        w.bye(s);
      },
    };
  }
  return { load, join };
}
test('ベンチの最終枠は一度だけ消費し、直後の再起動でも両方が残る', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  for (const { p } of [a, b]) {
    assert.equal(p.money, 50);
    Object.assign(p, R.benchSite(w.S));
    p.bag = { wood: 6, stone: 3 };
    w.dirty.p.add(p.id);
  }
  const give = ({ s, p }, k, slot) => w.social.donate(s, p, { k, slot });
  for (let i = 0; i < 6; i++) give(a, 'wood', i);
  give(b, 'stone', 0);
  give(b, 'stone', 1);
  give(a, 'stone', 2);
  give(a, 'stone', 2);
  give(b, 'stone', 2);
  const restored = load();
  assert(R.complete(restored.bench));
  assert.equal(Object.keys(restored.bench.by).length, 2);
  assert.equal(restored.players.get(a.p.id).bag.stone, 2);
  assert.equal(restored.players.get(b.p.id).bag.stone, 1);
  assert(!restored.players.get(a.p.id).bag.wood);
  for (const [i, { s, p }] of [a, b].entries()) {
    w.social.move(s, p, { h: -1, use: true });
    assert.equal(s.deserializeAttachment().pose.slot, i);
  }
  assert(!R.complete(fixture(t).load().bench));
});
test('6人で室内外を分け、ソファの同時利用・途中入室・退席・撤去・照明を検証', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    peers = Array.from({ length: 6 }, (_, i) => join(w, String(i).repeat(16)));
  const h = Array.from(w.S.g.keys()).find((i) => R.canBuild(w.S, i));
  const room = {
    own: peers[0].p.id,
    f: [
      ['sofa', 2, 3],
      ['lamp', 4, 3],
      ['radio', 5, 3],
    ],
  };
  w.S.house.set(h, room);
  const enter = ({ s, p }) => {
    p.x = (h % 96) + 2;
    p.y = Math.floor(h / 96) + 3.5;
    w.move(s, p, { x: p.x, y: p.y, h }, Date.now());
  };
  const use = ({ s, p }, x) => w.social.move(s, p, { h, x: x + 0.5, y: 4.5, use: true, a: x, b: 3 });
  peers.slice(0, 3).forEach(enter);
  peers.slice(0, 3).forEach((o) => use(o, 2));
  const [a, b, c, d, e, f] = peers;
  assert.equal(a.s.deserializeAttachment().pose.slot, 0);
  assert.equal(b.s.deserializeAttachment().pose.slot, 1);
  assert.equal(c.s.messages.at(-1).t, 'stand');
  enter(d);
  assert.equal(d.s.messages.filter((m) => m.h === h && m.p?.seat).length, 2);
  assert(!e.s.messages.some((m) => m.h === h));
  assert(!f.s.messages.some((m) => m.h === h));
  b.leave();
  use(c, 2);
  assert.equal(c.s.deserializeAttachment().pose.slot, 1);
  use(d, 4);
  use(d, 5);
  w.flush();
  assert.deepEqual(load().S.house.get(h).active, ['4,3', '5,3']);
  w.act(a.s, a.p, { n: 1, a: 'take', i: h, x: 2, y: 3 }, Date.now());
  assert(!a.s.deserializeAttachment().pose.seat);
  assert(!c.s.deserializeAttachment().pose.seat);
  a.leave();
  use(c, 4);
  assert.deepEqual(room.active, ['5,3']);
});

test('500島の橋は元の海だけを使い、開通後に広場から釣り場まで歩ける', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const s = R.newState(R.makeWorld(seed, 96, 80));
    const sites = R.planSites(s, []);
    assert.deepEqual(Object.keys(sites), ['mill', 'cafe', 'mine', 'forge', 'aqua']);
    const c = R.planCoast(s);
    assert(c, 'seed ' + seed);
    const ends = [R.fishHut(s), ...R.fishingSpots(s)];
    for (const i of [...c.rows.flat(), ...c.island]) assert.equal(s.g[i], R.G.WATER);
    assert(c.supplies.length === 12);
    R.setCoast(s, c, { wood: 12, stone: 6, money: 59 });
    for (const i of [...c.rows.flat(), ...c.island]) assert(!R.walkable(s, i));
    R.setCoast(s, c, { ...R.BRIDGE_COST });
    const seen = new Set([41 * s.W + 48]);
    for (const i of seen)
      for (const j of [i + 1, i - 1, i + s.W, i - s.W])
        if (!seen.has(j) && Math.abs((i % s.W) - (j % s.W)) <= 1 && R.walkable(s, j)) seen.add(j);
    for (const i of [...ends, ...c.supplies, sites.mill.door, sites.cafe.door, sites.mine.door, sites.forge.door])
      assert(seen.has(i), 'seed ' + seed + ' goal ' + i);
  }
});
test('共同工事・日替わり採取・釣り・売却・再起動', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'cccccccccccccccc'),
    b = join(w, 'dddddddddddddddd');
  const c = w.coast.layout;
  const go = ({ p }, i) => {
    p.x = (i % 96) + 0.5;
    p.y = Math.floor(i / 96) + 0.5;
  };
  const now = Date.now();
  function run({ s, p }, m, at = now) {
    coastAction(w, s, p, m, at);
    return s.messages.at(-1);
  }
  const pick = { a: 'gather', i: c.supplies[0] };
  go(a, pick.i);
  go(b, pick.i);
  const rendered = (peer, day) => {
    const msg = peer.s.messages.findLast((m) => m.t === 'coast');
    const ctx = new Proxy({}, { get: () => () => {} });
    const items = [];
    drawTide(ctx, { ...w.S, picked: msg?.picked, day }, 0, [], (_, icon, x, y) => {
      if (icon === '🪵' || icon === '🪨') items.push(Math.floor(y / 48) * w.S.W + Math.floor(x / 48));
    }, null, peer.p, now, false);
    return items;
  };
  const day = R.dayOf(now);
  assert.deepEqual(rendered(a, day), c.supplies);
  assert.equal(run(a, pick).event, 'gather');
  for (const peer of [a, b]) {
    assert.deepEqual(rendered(peer, day), c.supplies.slice(1));
    assert.deepEqual(rendered(peer, day + 1), c.supplies);
  }
  assert.equal(run(b, pick).event, 'gone');
  assert.equal(run(b, pick, now + R.DAY_MS).event, 'gather');
  const hut = R.fishHut(w.S);
  go(a, hut);
  assert.equal(run(a, { a: 'rod' }).event, 'far');
  go(a, c.start);
  go(b, c.start);
  run(a, { a: 'visit' });
  a.p.bag.wood = 12;
  b.p.bag.stone = 6;
  go(a, 41 * 96 + 48);
  const offer = (k, n, rev) => ({ a: 'give', k, n, rev });
  run(a, offer('wood', 12, 0));
  run(b, offer('stone', 6, 1));
  run(a, offer('money', 50, 2));
  assert.equal(run(a, offer('money', 50, 2)).event, 'changed');
  assert.equal(run(b, offer('money', -1, 3)).event, 'changed');
  assert(!R.bridgeOpen(w.coast.bridge));
  run(b, offer('money', 10, 3));
  run(b, offer('money', 10, 3));
  assert.equal(b.p.money, 40);
  assert.equal(a.p.money, 0);
  assert(R.bridgeOpen(load().coast.bridge));
  go(a, hut);
  run(a, { a: 'rod' });
  const i = R.fishingSpots(w.S)[0];
  go(a, i);
  const { bite } = run(a, { a: 'cast', i }),
    reel = { a: 'reel', bite };
  const fish = run(a, reel, bite + 500).k;
  assert(R.FISH.includes(fish));
  assert.equal(run(a, reel, bite + 550).event, 'miss');
  go(a, R.shopDoor(w.S));
  w.advanceDay(bite + 2000);
  const fishPrice = R.price(w.S, fish); // 大漁の日は たかい
  w.act(a.s, a.p, { a: 'sell', k: fish, c: 1, n: 4 }, bite + 2000);
  w.flush();
  assert.equal(load().players.get(a.p.id).money, fishPrice);
});
test('橋の開通前に木工所と食堂を共同建設し、再送と再起動で材料や製品が増減しない', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  let rev = 0;
  const now = [...Array(7).keys()].map((d) => R.WEEK_MS * 100 + d * R.DAY_MS).find((d) => R.weekEvent(d).id === 'ore'); // 料理が ふえない日に きめておく
  for (const [site, spec] of Object.entries(R.FACILITIES)) {
    const target = w.S.sites[site],
      i = target.door;
    const call = ({ s, p }, m) => {
      coastAction(w, s, p, { site, ...m }, now);
      return s.messages.at(-1).event;
    };
    const first = { a: 'give', k: 'wood', n: 1, rev: 0 };
    a.p.x = a.p.y = 1;
    assert.equal(call(a, first), 'far');
    for (const { p } of [a, b]) {
      p.x = (i % 96) + 0.5;
      p.y = Math.floor(i / 96) + 0.5;
      p.money = spec.cost.money;
      p.bag.wood = spec.cost.wood;
    }
    if (!R.SEASIDE.includes(site)) assert(!R.walkable(w.S, i - 96)); // さんばしは道をふさがない
    if (spec.recipes.length) assert.equal(call(a, { a: 'make', k: spec.recipes[0][0], rev }), 'far');
    assert.equal(call(a, first), 'give');
    assert.equal(call(b, first), 'short');
    assert.equal(b.p.bag.wood, spec.cost.wood);
    for (const [k, total] of Object.entries(spec.cost)) {
      const n = total - target[k];
      if (k !== 'money') b.p.bag[k] = n;
      assert.equal(call(b, { a: 'give', k, n, rev: target.rev }), 'give');
    }
    assert.equal(b.p.money, 0);
    assert(R.finished(site, target));
    for (const [k, , needs] of spec.recipes) {
      const m = { a: 'make', k, rev };
      Object.assign(a.p.bag, needs);
      assert.equal(call(a, m), 'make');
      for (const key of Object.keys(needs)) assert(!a.p.bag[key]);
      Object.assign(a.p.bag, needs);
      assert.equal(call(a, m), 'short');
      assert.equal(a.p.bag[k], 1);
      rev++;
    }
  }
  const restored = load(),
    p = restored.players.get(a.p.id);
  assert.deepEqual(restored.S.sites, w.S.sites);
  assert.equal(p.craftRev, rev);
  assert.equal(p.bag.chair, 1);
  assert.equal(p.bag.soup, 1);
  assert(!R.bridgeOpen(restored.coast.bridge));
});

import { dungeon, miner, enterRun, play, loadout, FLOORS } from '../shima/mine.js';
test('石段と鉱山の共同採掘、再送、階ごとの宝箱、保存、翌日更新', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  const site = w.S.sites.mine;
  const now = R.WEEK_MS * 100;
  const run = (o, m, at = now) => {
    coastAction(w, o.s, o.p, { a: 'mine', ...m }, at);
    return o.s.messages.at(-1);
  };
  assert.equal(run(a, { enter: true }).event, 'far');
  Object.assign(site, R.FACILITIES.mine.cost);
  R.setSites(w.S, w.S.sites);
  assert(R.walkable(w.S, w.S.stairs));
  assert.equal(run(a, { enter: true }).event, 'far');
  for (const o of [a, b]) {
    o.p.x = (w.S.stairs % 96) + 0.5;
    o.p.y = Math.floor(w.S.stairs / 96) + 0.5;
    o.p.bag.soup = 15;
    o.p.bag.crystal_blade = 1;
    o.p.bag.gold_armor = 1;
    assert.equal(run(o, { enter: true }).result, 'enter');
  }
  const caveA = a.p.cave,
    caveB = b.p.cave;
  const hit = { week: caveA.week, seq: 0, step: true };
  assert.notEqual(run(a, hit).result, 'stale');
  assert.equal(run(a, hit).result, 'stale');
  // 個人ダンジョンなのでAが叩いてもBの盤面は変わらない
  assert.equal(a.p.miner.seq, 1);
  assert.equal(b.p.miner.seq, 0);
  for (const o of [a, b]) {
    for (let j = 0; j < 200 && !o.p.miner.won; j++) {
      const d = o.p.miner;
      if (d.hp <= 15 && o.p.bag.soup > 0) run(o, { week: d.week, seq: d.seq, food: 'soup' });
      const reply = run(o, { week: d.week, seq: d.seq, step: true });
      assert.notEqual(reply.result, 'ko');
    }
    if (o === a) assert.equal(b.p.miner.won, false);
  }
  const saved = load();
  for (const o of [a, b]) {
    const p = saved.players.get(o.p.id);
    assert(p.miner.won);
    assert.equal(p.miner.cleared, FLOORS);
    assert.equal(p.bag.star, 1);
  }
  // 翌日（同じ週）はリセットされずクリアのまま。1週間後にリセット！
  const nextDay = run(a, { enter: true }, now + R.DAY_MS);
  assert.equal(nextDay.d.won, true);
  const nextWeek = run(a, { enter: true }, now + R.WEEK_MS);
  assert.equal(nextWeek.d.z, 0);
  assert.equal(nextWeek.d.cleared, 0);
  assert.equal(nextWeek.d.won, false);
  assert.equal(nextWeek.d.week, caveA.week + 1);
});

test('鍛冶屋の装備は本人だけが製作でき、再送や再起動で消費しない', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  const site = w.S.sites.forge;
  Object.assign(site, R.FACILITIES.forge.cost);
  const act = (o, m) => {
    coastAction(w, o.s, o.p, m, Date.now());
    return o.s.messages.at(-1);
  };
  const make = { a: 'make', site: 'forge', k: 'sword', rev: 0 };
  a.p.bag = { wood: 4, iron: 2 };
  a.p.x = (site.door % 96) + 0.5;
  a.p.y = Math.floor(site.door / 96) + 0.5;
  assert.equal(act(b, make).event, 'far');
  assert.equal(act(a, make).event, 'make');
  assert.equal(act(a, make).event, 'short');
  assert.equal(act(a, { ...make, rev: 1 }).event, 'short');
  assert.deepEqual(a.p.bag, { wood: 2, iron: 1, sword: 1 });
  const restored = load().players.get(a.p.id);
  assert.equal(loadout(restored, R.ITEMS).weapon, 'sword');
  assert.equal(restored.bag.sword, 1);
  assert.equal(restored.craftRev, 1);
});
test('装備の攻撃力・防御・反撃・がんばりをサーバーの値で決める', () => {
  const cave = dungeon(1, 1, R.hash);
  const p = {
    bag: { gold_blade: 1, plate: 1 },
    miner: null,
  };
  p.miner = miner(1, p, R.ITEMS);
  enterRun(cave, p, R.ITEMS);
  assert.equal(p.miner.maxHp, 30); // base 18 + plate 12
  p.miner.node = 2;
  p.miner.target = { kind: 'enemy', k: 'golem', name: 'ゴーレム', hp: 30, max: 30, atk: 6 };
  const r1 = play(cave, p, { week: 1, seq: p.miner.seq, step: true }, R.ITEMS, 10000);
  assert.equal(r1.result, 'clash');
  assert.equal(r1.dmg, 7); // gold_blade power 7
  assert.equal(r1.edmg, 3); // atk 6 - plate def 3
  R.setGear(p, 'crystal_blade');
  R.setGear(p, 'mirror');
  assert.deepEqual(p.bag, { crystal_blade: 1, mirror: 1 }); // まえの だんは のこらない
  const best = loadout(p, R.ITEMS);
  assert.deepEqual([best.weapon, best.armor, best.minePower], ['crystal_blade', 'mirror', 2]);
  const r2 = play(cave, p, { week: 1, seq: p.miner.seq, step: true }, R.ITEMS, 11000);
  assert.equal(r2.dmg, 10); // crystal_blade power 10
  assert.equal(r2.counter, 3); // mirror counter 3
});

test('30分の朝に売値・浜を更新し、1週間イベント（豊作・おトク市・グルメ）が効く', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  assert.equal(R.DAY_MS, 1800000);
  const next = (w.S.day + 1) * R.DAY_MS;
  assert.equal(R.untilMorning(next - 100), '0:01');
  assert.equal(R.untilMorning(next), '30:00');
  assert.equal(R.islandHour(next), 6);
  assert.equal(R.islandHour(next + 1200000), 18);
  // 月曜（day%7===0）は豊作の日で成長2倍
  assert.equal(R.growMs({ ...w.S, day: 0, fast: 1 }, 'carrot'), 300000);
  assert.equal(R.growMs({ ...w.S, day: 1, fast: 1 }, 'carrot'), 600000);
  // 水曜（day%7===2）はおトク市で売値1.25倍
  assert.equal(R.price({ ...w.S, day: 2, sold: {} }, 'carrot'), Math.round(30 * 1.25));
  w.S.sold.wood = 12;
  w.coast.picked[12] = w.S.day;
  w.advanceDay(next - 1);
  assert.equal(w.S.sold.wood, 12);
  w.advanceDay(next);
  assert.deepEqual(w.S.sold, {});
  assert.notEqual(w.coast.picked[12], w.S.day);
  const n = a.s.messages.length;
  w.advanceDay(next + 50);
  assert.equal(a.s.messages.length, n);
});
test('食べ物を一個だけ渡す。重複・遠距離・別の家・別の階・退出後を拒否', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  a.p.bag.rice = 5;
  const share = (m = {}) => {
    w.social.food(a.s, a.p, { to: b.p.id, k: 'rice', h: a.p.in, rev: a.p.giftRev || 0, ...m });
    return a.s.messages.at(-1);
  };
  assert.equal(share({ k: 'house' }).why, 'item');
  assert.equal(share({ to: a.p.id }).why, 'far');
  assert.equal(share().to, b.p.av);
  assert.equal(share({ rev: 0 }).why, 'item');
  assert.equal(b.s.messages.at(-1).me.bag.rice, 1);
  b.p.x += 10;
  assert.equal(share().why, 'far');
  b.p.in = 4;
  w.social.enter(b.s, 4);
  assert.equal(share().why, 'far');
  a.p.in = 4;
  w.social.enter(a.s, 4);
  assert.equal(share().to, b.p.av);
  for (const o of [a, b]) {
    o.p.in = -1;
    o.s.serializeAttachment({ pid: o.p.id, h: -1, mining: true });
    o.p.miner = miner(5);
  }
  b.p.miner.z = 1;
  assert.equal(share({ floor: 0, day: 5 }).why, 'far');
  b.p.miner.z = 0;
  assert.equal(share({ floor: 0, day: 5 }).to, b.p.av);
  b.leave();
  assert.equal(share({ floor: 0, day: 5 }).why, 'far');
  const saved = load();
  assert.equal(saved.players.get(a.p.id).bag.rice, 2);
  assert.equal(saved.players.get(b.p.id).bag.rice, 3);
});

test('新築のベッドで毎秒2回復し、起床後や撤去後は回復しない',t=>{
 const {load,join}=fixture(t),w=load(),{s,p}=join(w,'aaaaaaaaaaaaaaaa');
 const h=Array.from(w.S.g.keys()).find(i=>R.canBuild(w.S,i));
 p.x=h%96+2;p.y=Math.floor(h/96)+3.5;
 w.act(s,p,{n:1,a:'build',k:'house',i:h},Date.now());
 assert.deepEqual(w.S.house.get(h).f,[['bed',1,1]]);
 w.move(s,p,{h,x:p.x,y:p.y},Date.now());
 const sleep=()=>{
   w.social.move(s,p,{h,x:1.5,y:2.5,a:1,b:1,use:true});
   return s.deserializeAttachment().pose.restAt;
 };
 p.hun=10;
 const start=sleep();
 w.social.rest(s,p,start+499);assert.equal(p.hun,10);
 w.social.rest(s,p,start+2000);assert.equal(p.hun,14);
 w.social.rest(s,p,start+2000);assert.equal(p.hun,14);
 w.social.move(s,p,{h,x:1.5,y:2.5});
 w.social.rest(s,p,start+40000);assert.equal(p.hun,14);
 w.social.rest(s,p,sleep()+60000);assert.equal(p.hun,100);
 p.hun=15;
 w.act(s,p,{n:2,a:'take',i:h,x:1,y:1},Date.now());
 w.social.rest(s,p,start+120000);assert.equal(p.hun,15);
 w.flush();
 const saved=load();assert.equal(saved.S.house.get(h).f.length,0);
 assert.equal(saved.players.get(p.id).bag.bed,1);
});
test('既存家具を残して一度だけベッドを補い、空きがなければ持ち物へ',()=>{
 const owner={bag:{}},room={f:[['sofa',1,1]]};
 assert(R.furnishBed(room,owner));assert(!R.furnishBed(room,owner));
 assert.deepEqual(room.f,[['sofa',1,1],['bed',6,1]]);
 const full={f:[]};
 for(let x=0;x<9;x++)for(let y=1;y<=5;y++)if(x!==4)full.f.push(['chair',x,y]);
 R.furnishBed(full,owner);R.furnishBed(full,owner);assert.equal(owner.bag.bed,1);
});

test('共通倉庫は島内で同期し、再送や最後の1個の競合で増えず、朝と再起動を越えて残る', async (t) => {
  const { load, join } = fixture(t),
    w = load();
  const a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  const move = async ({ s, p }, put, n, extra = {}) => {
    await w.webSocketMessage(s, JSON.stringify({ t: 'stock', k: 'rice', put, n, rev: p.stockRev || 0, ...extra }));
    return s.messages.at(-1);
  };
  a.p.bag.rice = 6;
  assert.equal((await move(a, true, 5)).me.bag.rice, 1);
  assert.deepEqual(b.s.messages.at(-1), { t: 'stock', stock: { rice: 5 } });
  assert.equal((await move(a, true, 1, { rev: 0 })).ok, false);
  assert.equal((await move(b, false, 4)).ok, true);
  assert.equal(w.stock.rice, 1);
  await Promise.all([move(a, false, 1), move(b, false, 1)]);
  assert.equal(a.p.bag.rice + b.p.bag.rice, 6);
  assert.deepEqual(w.stock, {});
  assert.equal((await move(b, true, 2)).ok, true);
  for (const extra of [
    { n: 0 },
    { n: -1 },
    { n: 0.5 },
    { n: 3 },
    { k: '__proto__' },
    { k: 'house' },
    { k: 'bed' },
    { k: 'sword' },
    { k: 'money' },
    { put: 'false' },
  ]) {
    assert.equal((await move(a, false, 1, extra)).ok, false);
  }
  w.advanceDay(Date.now() + R.DAY_MS);
  w.flush();
  const next = load();
  assert.equal(next.stock.rice, 2);
  assert.equal(next.players.get(a.p.id).bag.rice + next.players.get(b.p.id).bag.rice, 4);
  assert.equal(next.players.get(a.p.id).stockRev, a.p.stockRev);
  const c = join(next, 'cccccccccccccccc');
  assert.equal(c.s.messages.find((m) => m.t === 'w').stock.rice, 2);
});

test('新作物・新料理・上位装備（水晶のつるぎ・金のよろい）・新家具・ずかんの記録と永続化', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa');
  // いちごの種を植えて6分で収穫できる
  const soil = w.S.g.indexOf(R.G.SOIL);
  a.p.x = (soil % 96) + 0.5;
  a.p.y = Math.floor(soil / 96) + 0.5;
  a.p.bag.sseed = 1;
  const now = 1e12;
  assert.equal(R.apply(w.S, a.p, { a: 'plant', i: soil, k: 'sseed' }, now).ok, true);
  assert.equal(R.apply(w.S, a.p, { a: 'water', i: soil }, now).ok, true);
  const need = R.growMs(w.S, 'strawberry');
  assert.equal(R.apply(w.S, a.p, { a: 'harvest', i: soil }, now + need - 1).ok, false);
  assert.equal(R.apply(w.S, a.p, { a: 'harvest', i: soil }, now + need).ok, true);
  assert.equal(a.p.bag.strawberry, 2);

  // 食堂でしまカレーを作り、木工所で水槽とトロフィーを作る
  for (const [siteKey, items] of [
    ['cafe', { carrot: 1, tomato: 1, pumpkin: 1 }],
    ['mill', { wood: 4, shard: 2, butterfly: 1, gold: 1, gem: 1, stone: 2 }],
    ['forge', { shard: 8, silver: 8, iron: 3, gold: 6, gem: 2 }],
  ]) {
    const site = w.S.sites[siteKey];
    Object.assign(site, R.FACILITIES[siteKey].cost);
    R.setSites(w.S, w.S.sites);
    for (const [k, n] of Object.entries(items)) a.p.bag[k] = (a.p.bag[k] || 0) + n;
    a.p.x = (site.door % 96) + 0.5;
    a.p.y = Math.floor(site.door / 96) + 0.5;
  }
  const make = (site, k) => {
    const door = w.S.sites[site].door;
    a.p.x = (door % 96) + 0.5;
    a.p.y = Math.floor(door / 96) + 0.5;
    coastAction(w, a.s, a.p, { a: 'make', site, k, rev: a.p.craftRev || 0 }, now);
    return a.s.messages.at(-1);
  };
  assert.equal(make('cafe', 'curry').k, 'curry');
  assert.equal(make('mill', 'aquarium').k, 'aquarium');
  assert.equal(make('mill', 'trophy').k, 'trophy');
  assert.equal(make('forge', 'crystal_blade').event, 'short'); // だんを とばせない
  Object.assign(a.p.bag, { gold_blade: 1, mirror: 1 });
  assert.equal(make('forge', 'crystal_blade').k, 'crystal_blade');
  assert.equal(make('forge', 'gold_armor').k, 'gold_armor');

  // 水晶のつるぎ（攻撃10）と金のよろい（HP+24・防御6・反撃4）の横スクロール戦闘検証
  const cave = dungeon(1, 1, R.hash);
  a.p.miner = miner(1, a.p, R.ITEMS);
  enterRun(cave, a.p, R.ITEMS);
  assert.equal(a.p.miner.maxHp, 42);
  a.p.miner.node = cave.floors[0].length - 1;
  a.p.miner.target = { kind: 'boss', k: 'dragon', name: '古代ドラゴン', hp: 20, max: 20, atk: 12, prize: 'star' };
  const c1 = play(cave, a.p, { week: 1, seq: a.p.miner.seq, step: true }, R.ITEMS, 10000);
  assert.equal(c1.result, 'clash');
  assert.equal(c1.dmg, 10);
  assert.equal(c1.counter, 4);
  assert.equal(c1.edmg, 6); // 12 - 6
  assert.equal(a.p.miner.target.hp, 6); // 20 - 10 - 4
  const c2 = play(cave, a.p, { week: 1, seq: a.p.miner.seq, step: true }, R.ITEMS, 11000);
  assert.equal(c2.result, 'down');
  assert.equal(a.p.bag.star, 1);

  // カレーを食べてなくなっても、ずかん（dex）には残り、再起動後も保持される
  a.p.hun = 0;
  assert.equal(R.apply(w.S, a.p, { a: 'eat', k: 'curry' }, now).ok, true);
  assert.equal(a.p.hun, 100);
  assert(!a.p.bag.curry);
  w.dirty.p.add(a.p.id);
  w.flush();
  const saved = load().players.get(a.p.id);
  for (const k of ['strawberry', 'curry', 'crystal_blade', 'gold_armor']) {
    assert(saved.dex.includes(k), 'missing dex: ' + k);
  }
});

test('おうち拡張（Lv1→Lv2→Lv3）とまいにちミッションの進捗・報酬受取・永続化', async (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa');
  const lot = Array.from({ length: 96 * 80 }, (_, i) => i).find((i) => R.canBuild(w.S, i));
  a.p.x = (lot % 96) + 0.5;
  a.p.y = Math.floor(lot / 96) + R.HOUSE_H + 0.5;
  assert.equal(R.apply(w.S, a.p, { a: 'build', i: lot, k: 'house' }, 1000).ok, true);
  const h = w.S.house.get(lot);
  assert.deepEqual(R.roomSize(h), { w: 9, h: 6, doorX: 4 });
  a.p.bag.chair = 2;
  // Lv1では (10, 6) に置けない
  assert.equal(R.apply(w.S, a.p, { a: 'place', i: lot, k: 'chair', x: 10, y: 6 }, 1000).ok, false);
  // 材料不足では拡張できない
  assert.equal(R.apply(w.S, a.p, { a: 'expand', i: lot }, 1000).why, 'short');
  // Lv2へ拡張
  a.p.bag.wood = 60;
  a.p.bag.stone = 50;
  a.p.bag.gold = 5;
  a.p.money = 1500;
  assert.equal(R.apply(w.S, a.p, { a: 'expand', i: lot }, 1000).ok, true);
  assert.equal(h.lv, 1);
  assert.deepEqual(R.roomSize(h), { w: 11, h: 7, doorX: 5 });
  assert.equal(R.apply(w.S, a.p, { a: 'place', i: lot, k: 'chair', x: 10, y: 6 }, 1000).ok, true);
  // Lv3へ拡張
  assert.equal(R.apply(w.S, a.p, { a: 'expand', i: lot }, 1000).ok, true);
  assert.equal(h.lv, 2);
  assert.deepEqual(R.roomSize(h), { w: 13, h: 8, doorX: 6 });
  assert.equal(R.apply(w.S, a.p, { a: 'place', i: lot, k: 'chair', x: 12, y: 7 }, 1000).ok, true);
  assert.equal(R.apply(w.S, a.p, { a: 'expand', i: lot }, 1000).why, 'max');
  w.dirty.h.add(lot);
  w.dirty.p.add(a.p.id);
  w.flush();

  // まいにちミッション：進捗を進めて報酬を受け取り、二重受取を拒否
  const now = Date.now();
  const list = R.missionList(w.ensureMissions(a.p, now), w.S.seed, R.dayOf(now));
  assert.equal(list.length, 3);
  w.progMission(a.p, list[0].id, now, list[0].need);
  const beforeMoney = a.p.money;
  await w.webSocketMessage(a.s, JSON.stringify({ t: 'claim', i: 0 }));
  assert.equal(a.s.messages.at(-1).ok, true);
  assert.equal(a.p.money, beforeMoney + list[0].money);
  assert.equal(a.p.rank, 1);
  // 二重受取は拒否
  await w.webSocketMessage(a.s, JSON.stringify({ t: 'claim', i: 0 }));
  assert.equal(a.s.messages.at(-1).ok, false);
  // 再起動後も家のレベルと開拓ランクが残る
  const reloaded = load();
  assert.equal(reloaded.S.house.get(lot).lv, 2);
  assert.equal(reloaded.players.get(a.p.id).rank, 1);
});

test('ミッションは いま できる ことだけ。朝に決めた内容は工事が終わっても変わらない', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa');
  const first = a.s.messages.find((m) => m.t === 'w').me.ms.ids;
  assert.equal(new Set(first).size, 3);
  first.forEach((id) => assert(['gather', 'gift', 'harvest', 'shell'].includes(id)));
  const start = Math.ceil(Date.now() / R.WEEK_MS + 1) * R.WEEK_MS;
  const seen = (from) => {
    const ids = new Set();
    for (let d = from; d < from + 60; d++) {
      w.advanceDay(start + d * R.DAY_MS);
      const m = a.s.messages.findLast((q) => q.t === 'day');
      assert.equal(m.ms.day, w.S.day);
      assert.equal(new Set(m.ms.ids).size, 3);
      m.ms.ids.forEach((id) => ids.add(id));
    }
    return [...ids].sort();
  };
  assert.deepEqual(seen(0), ['gather', 'gift', 'harvest', 'shell']);
  const before = [...a.p.ms.ids];
  Object.assign(w.S.sites.cafe, R.FACILITIES.cafe.cost);
  Object.assign(w.S.sites.mine, R.FACILITIES.mine.cost);
  Object.assign(w.S.bridge, R.BRIDGE_COST);
  assert.deepEqual(w.ensureMissions(a.p, start + 59 * R.DAY_MS).ids, before);
  assert.deepEqual(seen(60), ['cook', 'fish', 'gather', 'gift', 'harvest', 'mine', 'shell']);
  // 今週の洞窟を終えた人には洞窟のお題を出さない
  const now = start + 200 * R.DAY_MS;
  a.p.miner = { week: R.weekOf(now), won: true };
  assert.equal(R.missionOpen(w.S, a.p, 'mine', now), false);
  assert.equal(R.missionOpen(w.S, a.p, 'mine', now + R.WEEK_MS), true);
});

test('洞窟のほうびはマスごとに週1回。入り直しても増えず、翌週にもどる', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const p = { bag: {}, gear: {}, money: 0 };
    const run = (week) => {
      const cave = dungeon(seed, week, R.hash);
      if (p.miner?.week !== week) p.miner = miner(week, p, R.ITEMS);
      enterRun(cave, p, R.ITEMS);
      p.miner.hp = p.miner.maxHp = 18;
      for (let j = 0; j < 100 && p.miner.target.kind !== 'boss'; j++) {
        p.miner.hp = 18;
        play(cave, p, { week, seq: p.miner.seq, step: true }, R.ITEMS, 0);
      }
      assert.equal(p.miner.target.kind, 'boss');
      return JSON.stringify([p.bag, p.money]);
    };
    const first = run(1);
    assert.notEqual(first, '[{},0]');
    p.miner = JSON.parse(JSON.stringify(p.miner)); // 保存して読み直す
    assert.equal(run(1), first);
    assert.equal(run(1), first);
    assert.notEqual(run(2), first);
  }
});

test('木と岩は元の場所に少しずつ戻り、家・店・畑・施設・人のそばには生えない', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const S = R.newState(R.makeWorld(seed, 96, 80));
    const wild = S.o.slice();
    R.planSites(S, []);
    const cut = [];
    S.o.forEach((o, i) => {
      if ([1, 3, 4].includes(o)) {
        S.o[i] = i % 3 ? 0 : R.O.STUMP;
        cut.push(i);
      }
    });
    // 切りひらいた森に家と畑
    const lot = cut.find((i) => { for (const j of R.houseTiles(S, i)) if (S.g[j] !== R.G.GRASS || S.o[j] === R.O.SHOP) return false; return true; });
    for (const j of R.houseTiles(S, lot)) S.o[j] = R.O.HOUSE;
    S.house.set(lot, { own: 'a', f: [] });
    const field = cut.find((i) => S.o[i] !== R.O.HOUSE && Math.hypot((i % 96) - (lot % 96), Math.floor(i / 96) - Math.floor(lot / 96)) > 12);
    S.o[field] = 0;
    S.g[field] = R.G.SOIL;
    const man = { x: (cut.at(-1) % 96) + 0.5, y: Math.floor(cut.at(-1) / 96) + 0.5 };
    const count = () => cut.filter((i) => S.o[i] === wild[i]).length;
    S.day = 1000;
    R.daily(S, 1001 * R.DAY_MS, [man]);
    assert(count() < cut.length * 0.03, '1朝で戻りすぎない');
    R.daily(S, 9000 * R.DAY_MS, [man]);
    assert(count() > cut.length * 0.08 && count() < cut.length * 0.3, '長い留守でも戻りすぎない');
    for (let d = 9001; d < 9700; d++) R.daily(S, d * R.DAY_MS, [man]);
    assert(count() > cut.length * 0.75);
    const far = (i, j, r) => Math.max(Math.abs((i % 96) - (j % 96)), Math.abs(Math.floor(i / 96) - Math.floor(j / 96))) > r;
    const blocked = [...S.o.keys()].filter((i) => [1, 3, 4].includes(S.o[i]));
    for (const i of blocked) {
      assert.equal(S.o[i], wild[i]);
      for (const j of R.houseTiles(S, lot)) assert(far(i, j, R.YARD));
      for (const j of S.reserved) assert(far(i, j, 2));
      assert(far(i, field, 1));
      assert(far(i, cut.at(-1), 1));
    }
  }
});

test('まえの きまりで 持っていた 装備は いちばん つよい 1つに まとまる', () => {
  const p = { bag: { sword: 1, hammer: 1, plate: 1, wood: 2 }, gear: { weapon: 'sword' }, dex: ['hammer', 'wood'] };
  R.tidyGear(p);
  assert.deepEqual(p.bag, { wood: 2, gold_blade: 1, plate: 1 });
  assert.deepEqual([...p.dex].sort(), ['gold_blade', 'plate', 'sword', 'wood']);
  assert.equal(p.gear, undefined);
  const again = structuredClone(p);
  R.tidyGear(p);
  assert.deepEqual(p, again);
  assert.deepEqual([R.gearNext(p, 'weapon'), R.gearNext(p, 'armor')], ['crystal_blade', 'mirror']);
  assert.equal(R.gearNext({ bag: { star_blade: 1 } }, 'weapon'), undefined);
  for (const slot in R.GEAR) assert.deepEqual(R.GEAR[slot], R.FACILITIES.forge.recipes.map(([k]) => k).filter((k) => R.ITEMS[k].slot === slot));
});

test('装備の説明は洞窟で使う値と同じ', () => {
  assert.equal(R.ITEMS.sword.effect, 'こうげき4');
  assert.equal(R.ITEMS.gold_blade.effect, 'こうげき7・ほる＋1');
  assert.equal(R.ITEMS.gold_armor.effect, 'HP＋24・まもり6・おかえし4');
  for (const [k, it] of Object.entries(R.ITEMS)) if (it.slot) {
    const g = loadout({ bag: { [k]: 1 } }, R.ITEMS);
    if (it.slot === 'weapon') assert.equal(g.power, it.power);
    else assert.deepEqual([g.maxHp, g.def, g.counter], [18 + it.hp, it.def, it.counter || 0]);
  }
});

test('船の乗り場は西の浜、どうぶつの島は海の上。船ができるまで渡れない', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const s = R.newState(R.makeWorld(seed, 96, 80));
    const sites = R.planFarm(s, R.planSites(s, []));
    const { port, barn } = sites;
    assert(port, 'seed ' + seed);
    assert.equal(s.g[port.door], R.G.SAND);
    for (let u = 1; u <= 4; u++) assert.equal(s.g[port.door - u], R.G.WATER);
    assert.equal(barn.door, R.BARN_DOOR);
    const reach = (from) => {
      const seen = new Set([from]);
      for (const i of seen) for (const j of [i + 1, i - 1, i + 96, i - 96]) if (!seen.has(j) && Math.abs((i % 96) - (j % 96)) <= 1 && R.walkable(s, j)) seen.add(j);
      return seen;
    };
    assert(reach(41 * 96 + 48).has(port.door));
    assert(!R.walkable(s, R.FARM_DOCK));
    Object.assign(port, R.FACILITIES.port.cost);
    R.setSites(s, sites);
    const isle = reach(R.FARM_DOCK);
    for (const i of [barn.door, ...R.FARM_TUFTS]) assert(isle.has(i), 'goal ' + i);
    assert(!R.walkable(s, barn.door - 96));
    for (let v = 0; v < 8; v++) for (let k = 0; k < 40; k++) {
      const q = R.beastPos(s, v, 1e12 + k * 3100);
      assert(isle.has(Math.floor(q.y) * 96 + Math.floor(q.x)), 'どうぶつが陸にいる');
    }
  }
});

test('どうぶつの島：渡る・小屋・えさ・ひとりずつ受け取る・なかよし・増築・再起動', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  const S = w.S;
  let now = R.DAY_MS * 50000 + 1000;
  const run = (o, m) => { coastAction(w, o.s, o.p, m, now); return o.s.messages.at(-1); };
  const stand = (o, i) => { o.p.x = (i % 96) + 0.5; o.p.y = Math.floor(i / 96) + 0.5; };
  const by = (o, v) => { const q = R.beastPos(S, v, now); o.p.x = q.x; o.p.y = q.y; };
  const care = (o, v = 0) => { by(o, v); return run(o, { a: 'care', v }); };
  const port = S.sites.port;
  stand(a, port.door);
  assert.equal(run(a, { a: 'sail' }).event, 'far');
  a.p.bag.wood = 200; a.p.bag.stone = 100; a.p.money = 5000;
  const build = (site) => { for (const [k, n] of Object.entries(R.FACILITIES[site].cost)) assert.equal(run(a, { a: 'give', site, k, n, rev: S.sites[site].rev }).event, 'give'); };
  build('port');
  stand(b, 41 * 96 + 48);
  assert.equal(run(b, { a: 'sail' }).event, 'far');
  assert.equal(run(a, { a: 'sail' }).event, 'sail');
  assert(R.onFarm(S, Math.floor(a.p.y) * 96 + Math.floor(a.p.x)));
  // 出航のあとに届いた出発前の位置は無視（位置の打ち直しで行き先を消さない）。関係ない場所なら打ち直す
  const sent = a.s.messages.length, at = [a.p.x, a.p.y];
  const x = (port.door % 96) + 0.5, y = Math.floor(port.door / 96) + 0.5;
  w.move(a.s, a.p, { x, y, h: -1 }, now + 60);
  assert.equal(a.s.messages.length, sent);
  assert.deepEqual([a.p.x, a.p.y], at);
  w.move(a.s, a.p, { x: 48.5, y: 41.5, h: -1 }, now + 80);
  assert.equal(a.s.messages.at(-1).t, 'pos');
  w.move(a.s, a.p, { x, y, h: -1 }, now + 6000);
  assert.equal(a.s.messages.at(-1).t, 'pos');
  stand(b, port.door);
  run(b, { a: 'sail' });
  assert.equal(run(b, { a: 'adopt', k: 'hen', rev: 0 }).event, 'far');
  stand(a, R.BARN_DOOR);
  build('barn');
  assert.equal(S.farm.herd.length, 1);
  assert.equal(S.farm.herd[0].k, 'hen');
  // えさが無ければ なでる → もう何もできない
  assert.equal(care(b).did, 'pet');
  assert.equal(care(b).did, 'hungry');
  // くさは島で毎朝ひろえる
  stand(b, R.FARM_TUFTS[0]);
  assert.equal(run(b, { a: 'gather', i: R.FARM_TUFTS[0] }).n, 3);
  assert.equal(run(b, { a: 'gather', i: R.FARM_TUFTS[0] }).event, 'gone');
  assert.equal(care(b).did, 'feed');
  assert.equal(b.p.bag.weed, 2);
  assert.equal(care(b).did, 'happy');
  now += R.BEAST_MS;
  assert.deepEqual([care(b).did, b.p.bag.egg], ['take', 1]);
  // 先に次のえさをあげられても、ほかの人の分は残る
  assert.equal(care(b).did, 'feed');
  now += R.BEAST_MS;
  assert.equal(care(a).did, 'take');
  assert(a.p.bag.egg >= 1 && a.p.bag.egg <= 3);
  const eggs = a.p.bag.egg;
  assert.notEqual(care(a).did, 'take');
  assert.equal(a.p.bag.egg, eggs);
  // なかよしになると2倍
  S.farm.herd[0].love = R.LOVE_MAX;
  const had = b.p.bag.egg;
  assert.equal(care(b).n, 2);
  assert.equal(b.p.bag.egg, had + 2);
  // むかえる: 古い番号・上限・増築
  stand(a, R.BARN_DOOR);
  const cost = R.beastCost(S.farm, 'hen'), before = a.p.money;
  assert(cost > R.BEASTS.hen.cost);
  assert.equal(run(a, { a: 'adopt', k: 'hen', rev: 0 }).event, 'adopt');
  assert.equal(a.p.money, before - cost);
  assert.equal(run(a, { a: 'adopt', k: 'hen', rev: 0 }).event, 'barnChanged');
  assert.equal(run(a, { a: 'adopt', k: '__proto__', rev: 1 }).event, 'short');
  run(a, { a: 'adopt', k: 'cow', rev: 1 });
  run(a, { a: 'adopt', k: 'lamb', rev: 2 });
  assert.equal(S.farm.herd.length, 4);
  assert.equal(run(a, { a: 'adopt', k: 'hen', rev: 3 }).event, 'short');
  assert.equal(run(a, { a: 'barnup', rev: 3 }).event, 'barnup');
  assert.equal(run(a, { a: 'adopt', k: 'hen', rev: 4 }).event, 'adopt');
  assert.equal(R.missionOpen(S, a.p, 'care', now), true);
  // 別の島の人の動物は遠くてさわれない
  stand(b, port.door);
  assert.equal(run(b, { a: 'care', v: 0 }).event, 'far');
  const again = load();
  assert.deepEqual(again.S.farm, S.farm);
  assert(again.S.farmland);
  stand(a, R.FARM_DOCK);
  assert.equal(run(a, { a: 'sail', back: true }).event, 'sail');
  assert.equal(Math.floor(a.p.y) * 96 + Math.floor(a.p.x), port.door);
});

test('前からある島にも乗り場と小屋があとから足され、ほかの工事は変わらない', (t) => {
  const { load } = fixture(t), w = load();
  const old = structuredClone(w.coast);
  delete old.sites.port; delete old.sites.barn; delete old.farm;
  Object.assign(old.sites.mill, R.FACILITIES.mill.cost);
  w.coast = old; w.dirty.meta = true; w.flush();
  const again = load();
  assert(again.S.sites.port && again.S.sites.barn);
  assert.deepEqual(again.S.sites.mill, old.sites.mill);
  assert.deepEqual(again.S.farm, R.newFarm());
});

test('南の乗り場ときのこの森：どの島でも置けて、きのこ・ハチの巣・工房・虫に手が届く', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const s = R.newState(R.makeWorld(seed, 96, 80)), sites = R.planFarm(s, R.planSites(s, []));
    const { port, pier, kobo } = sites;
    assert(pier && kobo, 'seed ' + seed);
    assert(Math.hypot((port.door % 96) - (pier.door % 96), Math.floor(port.door / 96) - Math.floor(pier.door / 96)) > 12);
    for (let u = 1; u <= 4; u++) assert.equal(s.g[pier.door - u], R.G.WATER);
    for (const i of R.GROVE_TILES) assert.equal(s.g[i], R.G.WATER);
    const reach = (from) => {
      const seen = new Set([from]);
      for (const i of seen) for (const j of [i + 1, i - 1, i + 96, i - 96]) if (!seen.has(j) && Math.abs((i % 96) - (j % 96)) <= 1 && R.walkable(s, j)) seen.add(j);
      return seen;
    };
    assert(reach(41 * 96 + 48).has(pier.door));
    assert(!R.walkable(s, R.GROVE_DOCK));
    Object.assign(pier, R.FACILITIES.pier.cost);
    R.setSites(s, sites);
    const isle = reach(R.GROVE_DOCK);
    for (const i of [kobo.door, ...R.MUSH_SPOTS, ...R.HIVES.map((i) => i + 96)]) assert(isle.has(i), 'goal ' + i);
    for (const i of [...R.GROVE_TREES, kobo.door - 96]) assert(!R.walkable(s, i));
    for (let v = 0; v < R.BUG_N; v++) for (let k = 0; k < 40; k++) {
      const q = R.bugPos(s, v, 1e12 + k * 5000 + 4900 - v * 1700);
      if (!q.walk) assert(isle.has(Math.floor(q.y) * 96 + Math.floor(q.x)), 'むしに届く');
    }
  }
});

test('きのこの森：毎朝かわる・1人ずつ・ハチと虫のタイミング・工房・再起動', (t) => {
  const { load, join } = fixture(t), w = load(), S = w.S,
    a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb');
  let now = R.DAY_MS * 50000 + 1000;
  const run = (o, m) => { coastAction(w, o.s, o.p, m, now); return o.s.messages.at(-1); };
  const stand = (o, i) => { o.p.x = (i % 96) + 0.5; o.p.y = Math.floor(i / 96) + 0.5; };
  const { pier, kobo } = S.sites;
  a.p.bag.wood = 300; a.p.bag.stone = 100; a.p.money = 5000;
  const build = (site) => { for (const [k, n] of Object.entries(R.FACILITIES[site].cost)) assert.equal(run(a, { a: 'give', site, k, n, rev: S.sites[site].rev }).event, 'give'); };
  stand(a, pier.door);
  assert.equal(run(a, { a: 'sail', isle: 1 }).event, 'far');
  assert.equal(R.missionOpen(S, a.p, 'forage', now), false);
  build('pier');
  for (const isle of [0, 2, -1, 'x']) assert.equal(run(a, { a: 'sail', isle }).event, 'far');
  assert.equal(run(a, { a: 'sail', isle: 1 }).event, 'sail');
  assert.equal(R.isleAt(S, Math.floor(a.p.y) * 96 + Math.floor(a.p.x)), 1);
  stand(b, pier.door); run(b, { a: 'sail', isle: 1 });
  // きのこ: 2人とも1つずつ、同じ場所は1日1回、遠くからはとれない
  stand(a, R.MUSH_SPOTS[0]); stand(b, R.MUSH_SPOTS[0]);
  const kind = R.mushAt(S, R.dayOf(now), 0);
  for (const o of [a, b]) { assert.equal(run(o, { a: 'forage', k: 'm', v: 0 }).did, 'got'); assert.equal(o.p.bag[kind], 1); assert.equal(run(o, { a: 'forage', k: 'm', v: 0 }).did, 'gone'); }
  assert.equal(run(a, { a: 'forage', k: 'm', v: 9 }).event, 'far');
  for (const v of [-1, 99, 1.5, '0']) assert.notEqual(run(a, { a: 'forage', k: 'm', v }).did, 'got');
  assert.notEqual(run(a, { a: 'forage', k: 'constructor', v: 0 }).did, 'got');
  // ハチ: 起きている間はとれず、眠ればとれる
  stand(a, R.HIVES[0] + 96);
  while (!(R.beesAwake(0, now) && R.beesAwake(0, now - 700))) now += 100;
  assert.equal(run(a, { a: 'forage', k: 'h', v: 0 }).did, 'awake');
  while (R.beesAwake(0, now)) now += 100;
  assert.equal(run(a, { a: 'forage', k: 'h', v: 0 }).did, 'got');
  assert.equal(a.p.bag.honey, 1);
  // 虫: とんでいる間は逃げる
  const at = () => { const q = R.bugPos(S, 0, now); a.p.x = q.x; a.p.y = q.y; return q; };
  while (!(R.bugPos(S, 0, now).walk && R.bugPos(S, 0, now - 700).walk)) now += 50;
  at(); assert.equal(run(a, { a: 'forage', k: 'b', v: 0 }).did, 'flew');
  while (R.bugPos(S, 0, now).walk) now += 50;
  const q = at(); assert.equal(run(a, { a: 'forage', k: 'b', v: 0 }).did, 'got');
  assert.equal(a.p.bag[q.k], 1);
  assert.equal(run(a, { a: 'forage', k: 'b', v: 0 }).did, 'gone');
  // 次の朝はまたとれて、並びもかわる
  const list = (d) => R.MUSH_SPOTS.map((_, v) => R.mushAt(S, d, v)).join();
  assert.notEqual(list(R.dayOf(now)), list(R.dayOf(now) + 1));
  now += R.DAY_MS; stand(a, R.MUSH_SPOTS[0]);
  assert.equal(run(a, { a: 'forage', k: 'm', v: 0 }).did, 'got');
  stand(a, kobo.door); build('kobo');
  Object.assign(a.p.bag, { glow: 3, wood: 9 });
  assert.equal(run(a, { a: 'make', site: 'kobo', k: 'mlamp', rev: a.p.craftRev || 0 }).event, 'make');
  assert.equal(a.p.bag.mlamp, 1); assert(!a.p.bag.glow);
  w.dirty.p.add(a.p.id); w.flush();
  const again = load();
  assert(again.S.grove); assert.deepEqual(again.players.get(a.p.id).grove, a.p.grove);
  stand(a, R.GROVE_DOCK);
  assert.equal(run(a, { a: 'sail', isle: 1, back: true }).event, 'sail');
  assert.equal(Math.floor(a.p.y) * 96 + Math.floor(a.p.x), pier.door);
});

test('売値：料理と工房の品は材料をそのまま売るより高い', () => {
  for (const site of ['cafe', 'kobo']) for (const [k, , needs] of R.FACILITIES[site].recipes) {
    const raw = Object.entries(needs).reduce((n, [q, c]) => n + (R.ITEMS[q].buy || R.ITEMS[q].p) * c, 0);
    assert(R.ITEMS[k].p > raw, k + ' ' + R.ITEMS[k].p + ' <= ' + raw);
  }
});

test('まとめて売ると木と岩だけ大きく値下がりし、少しだけなら前と同じ', () => {
  const S = { day: 1, sold: {} };
  assert.equal(R.sellValue(S, 'wood', 10), Array.from({ length: 10 }, (_, j) => Math.max(Math.ceil(R.ITEMS.wood.p / 2), Math.round(R.ITEMS.wood.p * (1 - 0.03 * j)))).reduce((a, b) => a + b));
  for (const k of ['wood', 'stone', 'apple', 'iron', 'gem', 'carrot']) {
    let last = Infinity;
    for (let n = 0; n < 400; n++) { S.sold = { [k]: n }; const p = R.price(S, k); assert(p >= 1 && p <= last); last = p; }
  }
  S.sold = {};
  assert(R.sellValue(S, 'wood', 2000) < 3500);
  S.sold = { mackerel: 300 };
  assert.equal(R.price(S, 'mackerel'), Math.ceil(R.ITEMS.mackerel.p * 0.5));
});

test('おまつり：もちより・おおまつり・屋台・花火、使いすぎや不正な値は通らない', (t) => {
  const { load, join } = fixture(t), w = load(), S = w.S,
    a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb');
  let now = R.DAY_MS * 50001 + 1000; // 日ようではない
  while (R.weekdayOf(now) !== 2) now += R.DAY_MS;
  const run = (o, m) => { coastAction(w, o.s, o.p, m, now); return o.s.messages.at(-1); };
  const stand = (o, i) => { o.p.x = (i % 96) + 0.5; o.p.y = Math.floor(i / 96) + 0.5; };
  for (const i of [R.FEST_DOOR, R.FOOD_DOOR, R.GOODS_DOOR]) assert(R.walkable(S, i));
  a.p.money = 1000; b.p.money = 9000; a.p.bag = { carrot: 4, wood: 9 };
  stand(a, 0);
  assert.equal(run(a, { a: 'fest', k: 'money', c: 100 }).event, 'far');
  stand(a, R.FEST_DOOR); stand(b, R.FEST_DOOR);
  for (const m of [{ k: 'wood', c: 1 }, { k: 'money', c: -5 }, { k: 'money', c: 0.5 }, { k: '__proto__', c: 1 }, { k: 'egg', c: 1 }, { c: 1 }]) assert.equal(run(a, { a: 'fest', ...m }).event, 'short');
  assert.equal(run(a, { a: 'fest', k: 'carrot', c: 99 }).c, 4);
  assert(!a.p.bag.carrot);
  stand(a, R.FOOD_DOOR);
  assert.equal(run(a, { a: 'stall', k: 'dango' }).event, 'far'); // まだ あいていない
  stand(a, R.FEST_DOOR);
  run(a, { a: 'fest', k: 'money', c: 500 });
  const pot = S.fest.pot, had = b.p.money, got = run(b, { a: 'fest', k: 'money', c: 9000 });
  assert(got.start);
  assert.equal(b.p.money, had - (R.FEST_GOAL - pot));
  assert.equal(S.fest.pot, 0);
  assert.equal(Object.keys(S.fest.last).length, 2);
  assert.equal(run(b, { a: 'fest', k: 'money', c: 10 }).event, 'short'); // おおまつりの あいだは もう あつめない
  stand(b, R.GOODS_DOOR);
  assert.equal(run(b, { a: 'stall', k: 'myagura' }).event, 'stall');
  assert.equal(b.p.bag.myagura, 1);
  assert.equal(run(b, { a: 'stall', k: 'bed' }).event, 'far');
  stand(b, R.FEST_DOOR);
  const m0 = b.p.money, heard = a.s.messages.length;
  assert.equal(run(b, { a: 'fire', k: 'big' }).event, 'fire');
  assert.equal(b.p.money, m0 - R.FIREWORKS.big.cost);
  assert(a.s.messages.slice(heard).some((q) => q.t === 'fw' && q.k === 'big')); // みんなに みえる
  b.p.money = 10;
  assert.equal(run(b, { a: 'fire', k: 's' }).event, 'short');
  assert.equal(run(b, { a: 'fire', k: 'toString' }).event, 'far');
  w.flush(); // 花火は まとめて ほぞんする
  assert.deepEqual(load().S.fest, S.fest);
  now += R.FEST_MS;
  assert(!R.festOpen(S.fest, now));
  while (R.weekdayOf(now) !== 6) now += R.DAY_MS;
  assert(R.festOpen(S.fest, now) && !R.festBig(S.fest, now)); // 日ようは やたいだけ でる
  assert.equal(R.festLv(S.fest, now), 0);
});

test('大きな船着き場：どの島でも置けて広場まで歩け、お客さんは人気度でふえ、あいさつは1人1回', (t) => {
  for (let seed = 1; seed <= 150; seed++) {
    const s = R.newState(R.makeWorld(seed, 96, 80)), sites = R.planFarm(s, R.planSites(s, []));
    assert(sites.wharf, 'seed ' + seed);
    Object.assign(sites.wharf, R.FACILITIES.wharf.cost); R.setSites(s, sites); s.fest = R.newFest();
    const now = (7 * 3000 + 6) * R.DAY_MS + 60e3, g = R.guests(s, now);
    assert(g.length >= 3); R.guestPos(s, g[0], now);
    assert(s.route.tiles.length, 'みち ' + seed);
  }
  const { load, join } = fixture(t), w = load(), S = w.S, a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb');
  let now = (7 * 3000 + 6) * R.DAY_MS + 1000;
  const run = (o, m) => { coastAction(w, o.s, o.p, m, now); return o.s.messages.at(-1); };
  const { wharf } = S.sites;
  a.p.x = b.p.x = (wharf.door % 96) + 0.5; a.p.y = b.p.y = Math.floor(wharf.door / 96) + 0.5;
  assert.equal(R.guests(S, now).length, 0); // ふなつきばが なければ こない
  Object.assign(a.p.bag, { wood: 80, stone: 50 }); a.p.money = 1200;
  for (const [k, n] of Object.entries(R.FACILITIES.wharf.cost)) run(a, { a: 'give', site: 'wharf', k, n, rev: wharf.rev });
  assert.equal(S.fest.fame, R.FAME.build);
  const n1 = R.guests(S, now).length;
  assert.equal(n1, R.guestCount(1));
  now += 120e3;
  for (const lv of [1, 5, 10]) {
    S.fest.fame = R.FAME_LV[lv - 1]; delete S.fest.base;
    const g = R.guests(S, now);
    assert.equal(g.length, R.guestCount(lv));
    assert.equal(new Set(g.map((q) => q.k)).size, g.length);
    assert(g.every((q) => q.k < R.guestKinds(lv)) && g.some((q) => q.k >= R.guestKinds(lv) - 2));
  }
  S.fest.fame = 0; delete S.fest.base;
  const q = R.guests(S, now)[0], at = R.guestPos(S, q, now);
  for (const { p } of [a, b]) { p.x = 1; p.y = 1; }
  assert.equal(run(a, { a: 'greet', id: q.id }).did, 'away');
  for (const o of [a, b]) {
    o.p.x = at.x; o.p.y = at.y; o.p.money = 0;
    assert.equal(run(o, { a: 'greet', id: q.id }).first, true);
    assert.equal(run(o, { a: 'greet', id: q.id }).did, 'met');
    assert.equal(o.p.money, R.GUEST_TIP);
  }
  for (const id of [undefined, 5, 'x', '__proto__']) assert.equal(run(a, { a: 'greet', id }).did, 'away');
  assert.equal(S.fest.fame, 2 * R.FAME.greet);
  // とちゅうで レベルが あがっても いまの おきゃくさんは かわらない
  const ids = R.guests(S, now).map((g) => g.id);
  R.addFame(S.fest, 9000, now);
  assert.deepEqual(R.guests(S, now).map((g) => g.id), ids);
  now += 7 * R.DAY_MS;
  assert(R.guests(S, now).length > ids.length);
  // じかんが すぎたら だれも のこらない
  assert.equal(R.guests(S, now + R.DAY_MS).length, 0);
});

test('しまづくり：おく・しまうで材料がもどり、人の物・家・畑・不正な値を守り、再起動しても残る', (t) => {
  const { load, join } = fixture(t), w = load(), S = w.S, a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb');
  const now = Date.now(), at = (x, y) => y * 96 + x, last = (o) => o.s.messages.filter((q) => q.t === 'gr').at(-1);
  const go = (o, m) => { w.garden.message(o.s, o.p, m, now); return last(o); };
  a.p.bag.stone = 5; a.p.money = 200; b.p.bag.stone = 50;
  const row = [0, 1, 2, 3, 4, 5, 6].map((k) => at(45 + k, 45));
  let r = go(a, { a: 'put', c: 'cobble', l: row });
  assert.deepEqual([r.done, r.why, a.p.bag.stone], [5, 'short', undefined]);
  assert.equal(b.s.messages.at(-1).t, 'gd'); assert.equal(b.s.messages.at(-1).d.length, 5);
  r = go(b, { a: 'put', c: 'brick', l: row }); // 人の みちは かえられない
  assert.equal(r.done, 2); assert.equal(S.garden.p.get(row[0])[0], 'cobble');
  assert.equal(go(b, { a: 'lift', l: [row[0]] }).why, 'owner');
  r = go(a, { a: 'put', c: 'lamp:3', l: [row[0]] }); // みちの うえに かざり
  assert.equal(r.why, 'short');
  assert.equal(go(a, { a: 'lift', l: row.slice(0, 5) }).done, 5); assert.equal(a.p.bag.stone, 5);
  go(a, { a: 'put', c: 'lamp:3', l: [row[0]] }); assert.deepEqual([a.p.money, a.p.bag.stone], [140, 3]);
  go(a, { a: 'put', c: 'lamp:5', l: [row[0]] }); assert.deepEqual([a.p.money, S.garden.d.get(row[0])[0]], [140, 'lamp:5']); // いろがえは ただ
  for (const c of ['lamp', 'lamp:12', 'lamp:m1', 'flag:m9', 'cobble:1', '__proto__', 'constructor:1', 'tulip:8', 'x'.repeat(99), 5, null, undefined]) assert.equal(go(a, { a: 'put', c, l: [row[6]] }).done, 0, String(c));
  assert.equal(go(a, { a: 'put', c: 'tulip:7', l: [at(46, 46)] }).why, 'short'); // にじいろは そだてないと ない
  assert.equal(go(a, { a: 'put', c: 'tulip:0', l: [at(2, 2), at(48, 40), R.FEST_DOOR, -1, 1.5, 'a', 1e9] }).done, 0);
  a.p.bag.wood = 9; go(a, { a: 'put', c: 'flag:m2', l: [at(46, 46)] }); go(a, { a: 'put', c: 'm1', l: [at(47, 46)] });
  w.flush(); const again = load();
  assert.deepEqual([...again.S.garden.d].sort(), [...S.garden.d].sort()); assert.deepEqual([...again.S.garden.p].sort(), [...S.garden.p].sort());
  assert.deepEqual(again.S.garden.seen, S.garden.seen); assert.deepEqual(S.garden.seen, ['cobble', 'brick', 'lamp', 'flag']);
  // うえを かざった ところは たがやせない・くさも はえない
  const g = [...S.g.keys()].find((i) => S.g[i] === R.G.GRASS && S.o[i] === 0 && Gd.canPut(S, i));
  S.garden.p.set(g, ['cobble', a.p.id]); a.p.x = (g % 96) + 0.5; a.p.y = Math.floor(g / 96) + 0.5;
  assert.equal(R.apply(S, a.p, { a: 'till', i: g }, now + 9999).ok, false);
  // いえの したに なる ものは もちぬしへ
  const lot = [...S.g.keys()].find((i) => R.canBuild(S, i)); S.garden.d.set(lot, ['bench:1', b.p.id]); const m0 = b.p.money;
  w.garden.clear(R.houseTiles(S, lot)); assert.equal(b.p.money, m0 + 50); assert(!S.garden.d.has(lot));
});

test('花：同じ種類が隣りあうと新しい色が咲き、水やりで増えやすい。上限をこえない', (t) => {
  const run = (watered) => {
    let born = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const S = R.newState(R.makeWorld(seed, 96, 80)); S.garden = Gd.newGarden(); S.sites = {};
      for (let k = 0; k < 4; k++) { S.garden.d.set(45 * 96 + 42 + k * 3, ['rose:0', 'a', watered ? 99 : 0]); S.garden.d.set(45 * 96 + 43 + k * 3, ['rose:2', 'a', watered ? 99 : 0]); }
      const list = Gd.bloom(S, 100); born += list.length;
      for (const [i, c] of list) { assert(['rose:3', 'rose:0', 'rose:2'].includes(c)); assert(Gd.canPut(S, i)); }
    }
    return born;
  };
  const dry = run(false), wet = run(true);
  assert(dry > 0 && wet > dry * 3, dry + ' ' + wet);
  assert.equal(Gd.mixColor(0, 2, 0.9), 3); assert.equal(Gd.mixColor(6, 4, 0), 7);
  const S = R.newState(R.makeWorld(5, 96, 80)); S.garden = Gd.newGarden(); S.sites = {};
  for (let i = 0; i < S.g.length && S.garden.d.size < 300; i++) if (Gd.canPut(S, i)) S.garden.d.set(i, ['tulip:0', 'a']);
  for (let d = 1; d < 200; d++) Gd.bloom(S, d);
  assert(S.garden.d.size <= Gd.FLOWER_MAX);
  // そだてた いろは しまうと てもちに なり、また うえられる
  const P = { id: 'a', bag: {}, money: 0 }; S.garden = Gd.newGarden(); S.garden.d.set(45 * 96 + 42, ['tulip:7', 'a']);
  Gd.lift(S, P, [45 * 96 + 42]); assert.deepEqual(P.yard, { 'tulip:7': 1 }); assert.equal(P.money, 0);
  assert.equal(Gd.put(S, P, 'tulip:7', [45 * 96 + 43, 45 * 96 + 44]).done.length, 1); assert.deepEqual(P.yard, {});
});

test('見た目：マイデザインと色はみんなに届き、変な値は入らない', (t) => {
  const { load, join } = fixture(t), w = load(), a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb');
  const set = (k, v) => w.garden.look(a.s, a.p, { k, v }), D = 'a'.repeat(256);
  set('d0', D); set('cl', 'm0'); set('hat', 'crown'); set('roof', 3);
  assert.deepEqual(b.s.messages.at(-1), { t: 'look', id: a.p.id, L: { roof: 3 } });
  const n = b.s.messages.length;
  for (const [k, v] of [['d0', 'zz'], ['d9', D], ['hat', 'toString'], ['roof', 99], ['roof', '1'], ['__proto__', 1], ['cl', 'm8'], ['wall', -1]]) set(k, v);
  assert.equal(b.s.messages.length, n);
  assert.deepEqual(a.p.look, { d0: D, cl: 'm0', hat: 'crown', roof: 3 });
  w.flush(); assert.deepEqual(load().garden.looks()[a.p.id], a.p.look);
});

test('部屋：家具の色と向きは持ち主が部屋の中でだけ変えられ、しき物は家具と重ねられる', (t) => {
  const { load, join } = fixture(t), w = load(), S = w.S, a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb');
  const h = [...S.g.keys()].find((i) => R.canBuild(S, i));
  S.house.set(h, { own: a.p.id, f: [['rug', 3, 2], ['poster', 1, 0]], starterBed: true });
  a.p.bag.chair = 1; a.p.in = b.p.in = h; let n = 0; const go = (o, m) => { w.act(o.s, o.p, { n: ++n, i: h, ...m }, Date.now()); return o.s.messages.findLast((q) => q.t === 'r').ok; };
  assert(go(a, { a: 'place', k: 'chair', x: 3, y: 2 })); // しきものの うえ
  assert(go(a, { a: 'style', x: 3, y: 2, c: 4, m: 1 })); // うえの いすが さき
  assert(go(a, { a: 'style', x: 4, y: 3, c: 'm3', m: 0 }));
  assert.deepEqual(S.house.get(h).f, [['rug', 3, 2, 'm3', 0], ['poster', 1, 0], ['chair', 3, 2, 4, 1]]);
  for (const m of [{ x: 3, y: 2, c: 'm1', m: 0 }, { x: 3, y: 2, c: 10, m: 0 }, { x: 3, y: 2, c: 1 }, { x: 8, y: 5, c: 1, m: 0 }, { x: 4, y: 3, c: 'm9', m: 0 }]) assert(!go(a, { a: 'style', ...m }));
  assert(!go(b, { a: 'style', x: 3, y: 2, c: 1, m: 0 }));
  assert(go(a, { a: 'style', x: 3, y: 2, c: null, m: 0 })); assert.equal(S.house.get(h).f[2].length, 3);
  a.p.in = -1; assert(!go(a, { a: 'style', x: 3, y: 2, c: 1, m: 0 }));
  w.flush(); assert.deepEqual(load().S.house.get(h).f, S.house.get(h).f);
});

test('かいがら：まいあさ場所が変わり、ひとりずつ拾え、びんは花の苗になる。通信は本人だけ', (t) => {
  for (let seed = 1; seed < 200; seed++) { const S = R.newState(R.makeWorld(seed, 96, 80)), a = Gd.shellSpots(S, 5), c = Gd.shellSpots(S, 6); assert.equal(new Set(a).size, 13); assert.notDeepEqual(a, c); for (const i of a) assert(R.walkable(S, i)); }
  const { load, join } = fixture(t), w = load(), S = w.S, a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb'), now = Date.now(), L = Gd.shellSpots(S, R.dayOf(now));
  const pick = (o, v) => { o.p.x = (L[v] % 96) + 0.5; o.p.y = Math.floor(L[v] / 96) + 0.5; w.garden.message(o.s, o.p, { a: 'shell', v }, now); return o.s.messages.at(-1); };
  const heard = b.s.messages.length; assert.equal(pick(a, 0).got.k, 'shell'); assert.equal(pick(a, 0).why, 'target'); assert.equal(a.p.bag.shell, 1); assert.equal(b.s.messages.length, heard);
  assert.equal(pick(b, 0).got.k, 'shell');
  const got = pick(a, Gd.SHELL_N).got; assert(Gd.spec(got.code).yard); assert.equal(a.p.yard[got.code], 1);
  a.p.x = a.p.y = 1; w.garden.message(a.s, a.p, { a: 'shell', v: 1 }, now); assert.equal(a.s.messages.at(-1).why, 'far');
});

test('えはがき：相手だけに届き、いなくても残り、12通まで。不正な絵や自分あては通らない', (t) => {
  const { load, join } = fixture(t), w = load(), a = join(w, 'aaaaaaaaaaaaaaaa'), b = join(w, 'bbbbbbbbbbbbbbbb'), c = join(w, 'cccccccccccccccc'), d = 'b'.repeat(256), now = Date.now();
  const heard = c.s.messages.length; w.garden.post(a.s, a.p, { to: b.p.id, d }, now);
  assert.equal(b.s.messages.at(-1).l.av, a.p.av); assert.equal(a.s.messages.at(-1).sent, 1); assert.equal(c.s.messages.length, heard);
  for (const m of [{ to: a.p.id, d }, { to: 'zzz', d }, { to: b.p.id, d: 'x' }, { to: b.p.id }, {}, { to: '__proto__', d }]) w.garden.post(a.s, a.p, m, now);
  assert.equal(b.p.mail.length, 1);
  for (let k = 0; k < 20; k++) w.garden.post(a.s, a.p, { to: b.p.id, d }, now);
  assert.equal(b.p.mail.length, Gd.MAIL_MAX); assert.equal(a.s.messages.at(-1).sent, 0);
  w.garden.post(b.s, b.p, { drop: 3 }, now); assert.equal(b.p.mail.length, 11);
  w.flush(); assert.equal(load().players.get(b.p.id).mail.length, 11);
});
