import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stars,
  zones,
  gate,
  stage,
  route,
  pass,
  islandTrails,
  terraces,
  bridge,
  river,
  water,
  land,
  puzzle,
  solved,
  canOpen,
  zoneAt,
  start,
} from '../shima/astra-world.js';
import { MISSIONS, NAMES, nameOf } from '../shima/astra-stars.js';
import { progressSummary, extractFinders, bookDuration, BOOK_DURATION } from '../shima/astra-book.js';
import { Astra } from './src/astra.js';

test('all 100 stars and ten gates reachable from lake start, including clouds after 60', () => {
  assert.deepEqual(start, gate(zones[1]));
  assert.equal(stars.length, 100);
  assert.equal(new Set(stars.map((s) => s.x + ',' + s.y)).size, 100);
  assert.equal(new Set(stars.map((s) => s.id)).size, 100);
  for (const z of zones) {
    assert.equal(stars.filter((s) => s.z === z.i).length, 10);
    const g = gate(z);
    assert.ok(pass(g.x, g.y, 100));
  }
  for (const s of stars) {
    assert.equal(zoneAt(s.x, s.y), s.z);
    const p = route(s.z === 9 ? gate(zones[9]) : start, s, s.need);
    assert.deepEqual(p.at(-1), { x: s.x, y: s.y }, 'star ' + s.id);
    assert.ok(p.every((q) => pass(q.x, q.y, s.need)));
  }
  assert.equal(pass(84, 12, 59), false);
  assert.equal(pass(84, 12, 60), true);
});

test('mountain stream connects the falls, lake and sea, with walkable crossings', () => {
  const pending = [[40, 42]], seen = new Set();
  let sea = false;
  for (const [x, y] of pending) {
    const key = x + ',' + y;
    if (seen.has(key)) continue;
    if (!land(x, y)) sea = true;
    if (!river(x, y) && !water(x, y)) continue;
    seen.add(key);
    assert.equal(pass(x, y, 100), bridge(x, y), key);
    pending.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
  }
  for (const key of ['130,76', '84,79', '59,125']) assert.ok(seen.has(key), key);
  assert.ok(sea);
  for (const z of zones.slice(0, 9)) {
    const dest = gate(z);
    if (z.i !== 1) assert.deepEqual(route(start, dest, 0).at(-1), dest);
  }
});

test('mainland paths join all gates on foot, using stairs and bridges', () => {
  const paths = islandTrails();
  const roads = new Set();
  for (const path of paths) {
    for (const [i, { x, y }] of path.entries()) {
      assert.ok(pass(x, y, 0), 'blocked road ' + [x, y]);
      if (river(x, y) || water(x, y)) assert.ok(bridge(x, y));
      if (i) assert.equal(Math.abs(path[i - 1].x - x) + Math.abs(path[i - 1].y - y), 1);
      roads.add(x + ',' + y);
    }
  }
  const pending = [start];
  for (const { x, y } of pending) {
    if (!roads.delete(x + ',' + y)) continue;
    pending.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
  }
  assert.equal(roads.size, 0, 'disconnected trail');
  for (const z of zones.slice(0, 9)) {
    const g = gate(z);
    assert.ok(paths.flat().some(p => p.x === g.x && p.y === g.y), z.name);
  }
  for (const [left, right, top, height, stairs] of terraces)
    for (let y = top; y < top + height; y++)
      for (let x = left; x <= right; x++)
        assert.equal(pass(x, y, 0), stairs.includes(x), 'cliff ' + [x, y]);
});

test('all 50 area puzzles (and 10 sky puzzles) have valid solution and unsolved initial state', () => {
  const areaPuzzles = stars.filter((s) => s.kind === 'puzzle');
  assert.equal(areaPuzzles.length, 50);
  for (const s of [...areaPuzzles, ...stars.filter((s) => s.kind === 'sky')]) {
    const p = puzzle(s);
    assert.ok(p, 'missing puzzle for ' + s.id);
    assert.equal(solved(s, p.init), false, 'init must be unsolved for ' + s.id);
    assert.equal(solved(s, p.sample), true, 'sample must solve ' + s.id);
    // まちがい・短すぎる・型がちがう答えは拒否
    assert.equal(solved(s, null), false);
    assert.equal(solved(s, 'bad'), false);
    assert.equal(solved(s, []), false);
    assert.equal(solved(s, ['0']), false);
    assert.equal(solved(s, [999]), false);
  }
});

test('every star has its own name, and all 40 island missions are laid out on walkable ground', () => {
  assert.equal(new Set(stars.map(nameOf)).size, 100);
  assert.equal(NAMES.flat().length, 100);
  const world = stars.filter((s) => s.kind === 'world');
  assert.equal(world.length, 40);
  for (const s of world) {
    const q = MISSIONS[s.id];
    // 10 は 歩いて ひろうだけの さいしょの星
    assert.ok(q && (q.how || s.id === 10), 'missing mission for ' + s.id);
    assert.equal(puzzle(s), null);
    for (const [x, y] of [...(q.at || []), ...(q.post ? [q.post] : [])]) {
      const p = { x: s.x + x, y: s.y + y };
      assert.ok(pass(p.x, p.y, 100), 'blocked spot in ' + s.id);
      assert.deepEqual(route(s, p, 100).at(-1) ?? { x: s.x, y: s.y }, p, 'unreachable spot in ' + s.id);
    }
  }
});

test('the constellation of an area opens only after its last puzzle', () => {
  for (const z of zones) {
    const sky = stars[z.i * 10 + 9];
    assert.equal(sky.kind, 'sky');
    assert.equal(canOpen(sky, {}, 100), false);
    assert.equal(canOpen(sky, { [sky.id - 1]: {} }, 100), true);
  }
});

function setup(initialFound = null) {
  const players = ['a', 'b'].map((id, i) => ({ id, av: i ? '🐷' : '🐶' }));
  const ws = players.map(({ id }) => ({ messages: [], deserializeAttachment: () => ({ pid: id }) }));
  let saved = initialFound ? JSON.stringify(initialFound) : undefined;
  const life = {
    town: { open: () => true },
    drop() {},
    at: new Map(),
    place(p, z) {
      this.at.set(p.id, z);
    },
    w: {
      ctx: { getWebSockets: () => ws },
      send(s, m) {
        s.messages.push(typeof m === 'string' ? JSON.parse(m) : m);
      },
      sql: {
        exec(q, v) {
          if (v) saved = v;
          return { toArray: () => (saved ? [{ v: saved }] : []) };
        },
      },
    },
  };
  const game = new Astra(life);
  let now = 0;
  const send = (i, a, data = {}) => game.message(ws[i], players[i], { a, ...data }, (now += 20000));
  send(0, 'in');
  send(1, 'in');
  return { game, ws, send, life };
}

test('sequential unlock, invalid answers rejected, reach 100 via open stars only, and late join persists', () => {
  const { game, ws, send, life } = setup();
  // 遠い星・開放前の星・1つ前未解決のパズルは取れない
  send(0, 'find', { i: 1 });
  assert.equal(game.count, 0);
  send(0, 'warp', { z: 9 });
  assert.equal(game.here.get('a').y, start.y);

  // k=5 (番号15) は k=4 (番号14) 未解決のうちはサーバーも受けつけない
  const s15 = stars[15];
  send(0, 'move', { x: s15.x, y: s15.y });
  send(0, 'find', { i: s15.id, answer: puzzle(s15).sample });
  assert.equal(game.count, 0);

  // 開いている星だけを順に取り続けて 100個まで止まらず進める（60個・80個の壁も越える）
  const seen = new Set([stage(0)]);
  while (game.count < 100) {
    const next = stars.find((s) => canOpen(s, game.found, game.count));
    assert.ok(next, `stuck at count=${game.count}`);
    const n = game.count;
    const p = puzzle(next);
    for (const i of [0, 1]) send(i, 'move', { x: next.x, y: next.y });
    if (p) {
      send(0, 'find', { i: next.id, answer: p.init });
      send(0, 'find', { i: next.id, answer: [999] });
      send(0, 'find', { i: next.id, answer: 'invalid' });
      assert.equal(ws[0].messages.at(-1).a, 'sync');
      assert.equal(game.count, n);
    }
    send(0, 'find', { i: next.id, answer: p?.sample });
    send(1, 'find', { i: next.id, answer: p?.sample });
    assert.equal(game.count, n + 1);
    assert.equal(game.found[next.id].av, '🐶');
    seen.add(stage(game.count));
  }
  assert.equal(game.count, 100);
  assert.equal(seen.size, 9);
  assert.equal(ws[1].messages.filter((m) => m.a === 'found').length, 100);

  const fresh = new Astra(life);
  assert.equal(fresh.count, 100);
  assert.deepEqual(fresh.found, game.found);
  send(0, 'out');
  assert.equal(game.here.size, 1);
});

test('legacy save with k=5..8 already found can still reach 100 stars', () => {
  const legacy = {};
  for (let z = 0; z < 9; z++) {
    legacy[z * 10 + 6] = { id: 'old', av: '🐻' };
    legacy[z * 10 + 8] = { id: 'old', av: '🐻' };
  }
  const { game, send } = setup(legacy);
  assert.equal(game.count, 18);
  while (game.count < 100) {
    const next = stars.find((s) => canOpen(s, game.found, game.count));
    assert.ok(next, `legacy save stuck at count=${game.count}`);
    const before = game.count;
    send(0, 'move', { x: next.x, y: next.y });
    send(0, 'find', { i: next.id, answer: puzzle(next)?.sample });
    assert.equal(game.count, before + 1, 'blocked legacy star ' + next.id);
  }
  assert.equal(game.count, 100);
});

test('wharf must be complete and near', () => {
  const { life, send, game, ws } = setup();
  life.town.open = () => false;
  send(0, 'in');
  assert.equal(ws[0].messages.at(-1).a, 'far');
  assert.equal(game.here.has('a'), false);
});

test('warp and peer position events use the island message type and lake is initially seen', () => {
  const { game, send, ws } = setup();
  assert.equal(ws[0].messages.at(-1).t, 'astra');
  assert.deepEqual(game.here.get('a').seen, [1]);
  game.count = 60;
  send(0, 'warp', { z: 9 });
  for (const client of ws) {
    const event = client.messages.at(-1);
    assert.equal(event.t, 'astra');
    assert.equal(event.a, 'warp');
    assert.equal(event.y, zones[9].y);
  }
  send(0, 'warp', { z: 1 });
  assert.equal(ws[0].messages.at(-1).y, gate(zones[1]).y);
});

test('storybook epilogue adapts to shared star progress and unique finders', () => {
  assert.equal(progressSummary(0, {}), null);
  assert.equal(bookDuration(0), BOOK_DURATION);
  assert.ok(bookDuration(1) > BOOK_DURATION);

  const found = {
    0: { id: 'a', av: '🐶' },
    1: { id: 'a', av: '🐶' },
    2: { id: 'b', av: '🐱' },
    3: { id: 'c', av: '🐰' },
  };
  assert.deepEqual(extractFinders(found), ['🐶', '🐱', '🐰']);

  const t1 = progressSummary(12, found);
  assert.equal(t1.tier, 1);
  assert.equal(t1.count, 12);
  assert.match(t1.headline, /12/);

  const t2 = progressSummary(35, found);
  assert.equal(t2.tier, 2);
  assert.match(t2.headline, /35/);

  const t3 = progressSummary(72, found);
  assert.equal(t3.tier, 3);
  assert.equal(t3.left, 28);
  assert.match(t3.subline, /28/);

  const t4 = progressSummary(100, found);
  assert.equal(t4.tier, 4);
  assert.equal(t4.left, 0);
});
