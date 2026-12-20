import test from 'node:test';
import { caveView } from '../shima/cave-ui.js';
import assert from 'node:assert/strict';
import { plan, modes } from '../shima/explore.js';
import { dungeon, miner, play } from '../shima/mine.js';
import { ITEMS, hash } from '../shima/rules.js';

const adventurer = (id) => ({ id, miner: miner(100), hun: 100, bag: { rice: 10 } });
for (const mode of Object.keys(modes))
  for (const count of [1, 4]) {
    test(mode + ' × ' + count, () => {
      let meals = 0,
        moves = 0;
      for (let seed = 0; seed < 100; seed++) {
        const cave = dungeon(seed, 100, hash);
        const party = Array.from({ length: count }, (_, i) => adventurer(String(i)));
        for (let turn = 0; turn < 120 && party.some((p) => !p.miner.won); turn++) {
          // Simultaneous decisions: other players can change the target before execution.
          const pending = party
            .filter((p) => !p.miner.won)
            .map((p) => {
              const d = p.miner,
                tiles = cave.floors[d.z];
              const peers = party.filter((q) => q !== p && q.miner.z === d.z);
              const step = plan({ d, tiles, peers }, p, ITEMS, mode, null, p.gathered);
              assert(step);
              if (step.hungry) meals++;
              return [p, { day: 100, seq: d.seq, ...(step.hungry ? { food: 'rice' } : step) }];
            });
          for (const [p, m] of pending) {
            const result = play(cave, p, m, ITEMS);
            moves++;
            assert(!['hungry', 'blocked', 'locked', 'invalid', 'hurt', 'rest'].includes(result), result);
            if (['iron', 'silver', 'gold'].includes(result)) p.gathered = true;
            if (result === 'down') p.gathered = false;
          }
        }
        for (const p of party) assert.equal(p.bag.gem, 1, 'seed ' + seed);
        if (mode === 'mining') assert(!cave.floors.flat().some((t) => ['iron', 'silver', 'gold'].includes(t?.k)));
      }
      console.log(mode, count, 'moves', moves, 'meals', meals);
    });
  }
test('指定の鉱石まで岩を掘り、空腹では止まり、危険時は先に盾を使う', () => {
  const p = adventurer('a'),
    d = p.miner,
    tiles = Array(42).fill(null);
  tiles[31] = { k: 'stone', hp: 2 };
  tiles[37] = tiles[39] = { k: 'wall' };
  tiles[24] = { k: 'gold', hp: 3 };
  const choose = () => plan({ d, tiles, peers: [] }, p, ITEMS, 'adventure', 24);
  assert.equal(choose().i, 31);
  tiles[31] = null;
  assert.equal(choose().i, 24);
  p.hun = 0;
  assert(choose().hungry);
  tiles[31] = { k: 'king', hp: 3 };
  d.danger = 31;
  assert(choose().guard);
  assert.equal(p.bag.rice, 10);
});
test('探検の開始・一時停止・食事・採掘中の帰還と収穫確認', (t) => {
  const noop = () => {};
  const ctx = new Proxy({}, { get: () => noop });
  const element = () => ({ style: {}, dataset: {}, setAttribute: noop, replaceChildren: noop, getContext: () => ctx });
  globalThis.document = { createElement: element };
  t.after(() => {
    delete globalThis.document;
  });
  const back = element(),
    buttons = [],
    sent = [];
  const p = adventurer('a');
  p.hun = 0;
  const cave = dungeon(123, 100, hash);
  cave.floors[0].fill(null);
  cave.floors[0][31] = { k: 'shard', hp: 1, max: 1 };
  let loot;
  const view = caveView({
    sheet: { append: noop, querySelector: () => back },
    footer: element,
    button(_, text, onclick) {
      const b = { ...element(), textContent: text, onclick };
      buttons.push(b);
      return b;
    },
    bag: () => p,
    send: (m) => sent.push(m),
    sound: { pop: noop, chime: noop },
    drawEmoji: noop,
    now: Date.now,
    finish: (items) => {
      loot = items;
    },
  });
  const update = (result) => view.update(structuredClone({ d: p.miner, tiles: cave.floors[0], peers: [], result }));
  const tick = () => view.paint(performance.now() + 2000);
  update('enter');
  tick();
  assert.equal(sent.length, 0);
  buttons[0].onclick();
  tick();
  assert.equal(sent.length, 0);
  buttons.find((b) => b.textContent.includes('🍙')).onclick();
  update(play(cave, p, sent.shift(), ITEMS));
  buttons[0].onclick();
  tick();
  assert.equal(sent.length, 0);
  buttons[0].onclick();
  tick();
  tick();
  assert.equal(sent.length, 1);
  back.onclick();
  assert(!loot);
  update(play(cave, p, sent.shift(), ITEMS));
  assert.deepEqual(loot, { shard: 1 });
  tick();
  assert.equal(sent.length, 0);
});
