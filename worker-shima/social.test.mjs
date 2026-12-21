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
  R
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
    assert.deepEqual(Object.keys(sites), ['mill', 'cafe', 'mine', 'forge']);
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
  w.act(a.s, a.p, { a: 'sell', k: fish, c: 1, n: 4 }, bite + 2000);
  w.flush();
  assert.equal(load().players.get(a.p.id).money, R.ITEMS[fish].p);
});
test('橋の開通前に木工所と食堂を共同建設し、再送と再起動で材料や製品が増減しない', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  let rev = 0;
  for (const [site, spec] of Object.entries(R.FACILITIES)) {
    const target = w.S.sites[site],
      i = target.door;
    const call = ({ s, p }, m) => {
      coastAction(w, s, p, { site, ...m }, Date.now());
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
    assert(!R.walkable(w.S, i - 96));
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

import { enemy, route, EXIT } from '../shima/mine.js';
import { target } from './mine-sim.mjs';
test('石段と鉱山の共同採掘、再送、階ごとの宝箱、保存、翌日更新', (t) => {
  const { load, join } = fixture(t),
    w = load(),
    a = join(w, 'aaaaaaaaaaaaaaaa'),
    b = join(w, 'bbbbbbbbbbbbbbbb');
  const site = w.S.sites.mine;
  const now = Date.now();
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
    assert.equal(run(o, { enter: true }).result, 'enter');
  }
  assert.equal(a.s.messages.at(-1).peers.length, 1);
  const caveA = a.p.cave,
    caveB = b.p.cave;
  const m = { day: caveA.day, seq: 0, i: EXIT, hp: 0 };
  assert(['locked', 'blocked'].includes(run(a, m).result));
  const i = target(a.p.miner, caveA.floors[0]),
    hp = caveA.floors[0][i].hp;
  assert(route(caveA.floors[0], 38, i));
  const hit = { ...m, i, hp };
  assert.equal(run(a, hit).result, 'hit');
  assert.equal(run(a, hit).result, 'stale');
  // 個人ダンジョンなのでAが叩いてもBの盤面は変わらない
  assert.equal(caveA.floors[0][i].hp, hp - 1);
  assert.equal(caveB.floors[0][i].hp, hp);
  assert.equal(run(b, hit).result, 'hit');
  assert.equal(caveB.floors[0][i].hp, hp - 1);
  for (const o of [a, b]) {
    for (let j = 0; j < 350 && !o.p.miner.won; j++) {
      const d = o.p.miner,
        tiles = o.p.cave.floors[d.z],
        ti = target(d, tiles);
      const move = { day: d.day, seq: d.seq, i: ti, hp: tiles[ti]?.hp || 0 };
      if (d.danger !== null && enemy(tiles[d.danger])) move.guard = true;
      else if (move.hp && o.p.hun < 3) move.food = 'soup';
      const reply = run(o, move);
      assert.equal(d.seq, move.seq + 1, reply.result);
      if (reply.result === 'won') assert.equal(run(o, move).result, 'stale');
    }
    // Aがクリアした直後もBの盤面は独立して残っている
    if (o === a) assert.equal(b.p.miner.won, false);
  }
  const saved = load();
  for (const o of [a, b]) {
    const p = saved.players.get(o.p.id);
    assert(p.miner.won);
    assert.equal(p.bag.gem, 2);
    assert.equal(p.bag.star, 1);
    assert.deepEqual(p.cave, o.p.cave);
  }
  run(b, { leave: true });
  assert.equal(a.s.messages.at(-1).peers.length, 0);
  const next = run(a, { enter: true }, now + R.DAY_MS);
  assert.equal(next.d.z, 0);
  assert.equal(next.d.won, false);
  assert.equal(next.d.day, caveA.day + 1);
  assert.equal(a.p.bag.gem, 2);
  assert.equal(a.p.bag.star, 1);
});

import { miner, play } from '../shima/mine.js';
test('鍛冶屋の装備は本人だけが製作・着脱でき、再送や再起動で消費しない', (t) => {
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
  const equip = { a: 'equip', k: 'sword', rev: 1, remove: true };
  a.p.bag = { wood: 4, iron: 2 };
  a.p.x = (site.door % 96) + 0.5;
  a.p.y = Math.floor(site.door / 96) + 0.5;
  assert.equal(act(a, make).me.gear.weapon, 'sword');
  assert.equal(act(a, { ...make, rev: 1 }).event, 'short');
  assert.deepEqual(a.p.bag, { wood: 2, iron: 1, sword: 1 });
  assert.equal(act(b, { ...equip, rev: 0, remove: false }).event, 'gearChanged');
  assert.equal(act(a, { ...equip, k: 'hammer', remove: false }).event, 'gearChanged');
  assert.equal(act(a, equip).me.gear.weapon, null);
  assert.equal(act(a, { ...equip, remove: false }).event, 'gearChanged');
  assert.equal(act(a, { ...equip, rev: 2, remove: false }).me.gear.weapon, 'sword');
  const restored = load().players.get(a.p.id);
  assert.equal(restored.gear.weapon, 'sword');
  assert.equal(restored.bag.sword, 1);
  assert.equal(restored.craftRev, 3);
});
test('装備の消費・防御回数・反撃をサーバーの値で決める', () => {
  const tiles = Array(42).fill(null),
    cave = { day: 1, floors: [tiles] };
  const p = {
    miner: miner(1),
    bag: { hammer: 1, plate: 1, sword: 1, mirror: 1 },
    gear: { weapon: 'hammer', armor: 'plate' },
    hun: 4,
  };
  const hit = (args = {}) => play(cave, p, { day: 1, seq: p.miner.seq, i: 31, hp: tiles[31]?.hp || 0, ...args }, R.ITEMS);
  tiles[31] = { k: 'king', hp: 5 };
  assert.equal(hit({ power: 99 }), 'hungry');
  p.hun = 100;
  hit();
  assert.equal(tiles[31].hp, 2);
  assert.equal(p.hun, 95);
  assert.equal(hit(), 'blockedHit');
  assert.equal(p.miner.hearts, 3);
  tiles[31] = { k: 'king', hp: 5 };
  hit();
  hit();
  assert.equal(p.miner.hearts, 2);
  p.gear = { weapon: 'sword', armor: 'mirror' };
  tiles[31] = { k: 'king', hp: 5 };
  hit();
  assert.equal(tiles[31].hp, 3);
  assert.equal(hit({ guard: true }), 'guard');
  assert.equal(tiles[31], null);
  assert.equal(p.hun, 77);
});

test('30分の朝に二人の売値・浜・洞窟を更新し、所持品と畑は残す', (t) => {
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
  assert.equal(R.growMs({ ...w.S, fast: 1 }, 'carrot'), 600000);
  const site = w.S.sites.mine;
  Object.assign(site, R.FACILITIES.mine.cost);
  R.setSites(w.S, w.S.sites);
  for (const o of [a, b]) {
    o.p.x = (w.S.stairs % 96) + 0.5;
    o.p.y = Math.floor(w.S.stairs / 96) + 0.5;
    coastAction(w, o.s, o.p, { a: 'mine', enter: true }, next - 200);
    o.p.miner.z = 2;
    o.p.bag.gem = 2;
  }
  w.S.sold.wood = 12;
  w.coast.picked[12] = w.S.day;
  w.advanceDay(next - 1);
  assert.equal(w.S.sold.wood, 12);
  w.advanceDay(next);
  assert.deepEqual(w.S.sold, {});
  assert.notEqual(w.coast.picked[12], w.S.day);
  for (const o of [a, b]) {
    assert.equal(o.p.miner.z, 0);
    assert.equal(o.p.bag.gem, 2);
    assert.equal(o.s.messages.at(-1).day, w.S.day);
    assert.equal(o.s.messages.at(-2).t, 'cave');
  }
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
  assert.equal(a.p.bag.strawberry, 1);

  // 食堂でしまカレーを作り、木工所で水槽とトロフィーを作る
  for (const [siteKey, items] of [
    ['cafe', { carrot: 1, tomato: 1, pumpkin: 1 }],
    ['mill', { wood: 4, shard: 2, butterfly: 1, gold: 1, gem: 1, stone: 2 }],
    ['forge', { shard: 3, silver: 3, iron: 1, gold: 2, gem: 1 }],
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
  assert.equal(make('forge', 'crystal_blade').k, 'crystal_blade');
  assert.equal(make('forge', 'gold_armor').k, 'gold_armor');

  // 水晶のつるぎ（攻撃3・消費3）と金のよろい（各階1回防御＋反撃3）の戦闘検証
  const tiles = Array(42).fill(null);
  tiles[31] = { k: 'king', hp: 6, max: 6 };
  const cave = { day: 1, floors: [tiles] };
  a.p.miner = miner(1);
  a.p.hun = 20;
  assert.equal(play(cave, a.p, { day: 1, seq: 0, i: 31, hp: 6 }, R.ITEMS), 'walk');
  assert.equal(tiles[31].hp, 2);
  assert.equal(a.p.hun, 17); // 消費3
  assert.equal(a.p.miner.danger, 31);
  // 盾で反撃すると3ダメージで撃破
  assert.equal(play(cave, a.p, { day: 1, seq: 1, guard: true }, R.ITEMS), 'guard');
  assert.equal(tiles[31], null);
  // 別の敵で予告中に無防備でも金のよろいが1回防ぐ
  tiles[31] = { k: 'slime', hp: 4, max: 4 };
  a.p.miner.danger = 31;
  assert.equal(play(cave, a.p, { day: 1, seq: 2, i: 31, hp: 4 }, R.ITEMS), 'blockedHit');
  assert.equal(a.p.miner.hearts, 3);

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
  const list = R.dailyMissions(w.S.seed, R.dayOf(now));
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
