import test from 'node:test';
import { caveView } from '../shima/cave-ui.js';
import assert from 'node:assert/strict';
import { plan, modes, pickFood } from '../shima/explore.js';
import { dungeon, miner, play } from '../shima/mine.js';
import { ITEMS, hash } from '../shima/rules.js';

const adventurer = (id) => ({ id, miner: miner(100), hun: 100, bag: { rice: 10 } });
for (const mode of Object.keys(modes))
  for (const count of [1, 4]) {
    test(mode + ' × ' + count + '（完全自動・自動食事込み）', () => {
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
              const step = plan({ d, tiles, peers }, p, ITEMS, mode, null, p.gathered, true);
              assert(step && !step.hungry);
              if (step.food) meals++;
              const payload = step.food ? { food: step.food } : step.guard ? { guard: true } : { i: step.i, hp: step.hp };
              return [p, { day: 100, seq: d.seq, ...payload }];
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

test('指定の鉱石まで岩を掘り、空腹時は自動で食べ、食料ゼロで止まり、危険時は先に盾を使う', () => {
  const p = adventurer('a'),
    d = p.miner,
    tiles = Array(42).fill(null);
  p.bag = { apple: 1, stew: 1 };
  tiles[31] = { k: 'stone', hp: 2 };
  tiles[37] = tiles[39] = { k: 'wall' };
  tiles[24] = { k: 'gold', hp: 3 };
  const choose = () => plan({ d, tiles, peers: [] }, p, ITEMS, 'adventure', 24);
  const firstStep = choose();
  assert.equal(firstStep.i, 31);
  assert.deepEqual(firstStep.path, [38, 31, 24]);
  tiles[31] = null;
  assert.equal(choose().i, 24);
  p.hun = 0;
  // 小さめの食べ物（りんご）から自動で選ぶ
  assert.equal(pickFood(p.bag, p.hun, ITEMS), 'apple');
  assert.deepEqual(choose(), { food: 'apple' });
  // 食料がなくなったら空腹で停止
  p.bag = {};
  assert(choose().hungry);
  // 危険時は空腹でも盾を優先
  tiles[31] = { k: 'king', hp: 3 };
  d.danger = 31;
  assert(choose().guard);
});

test('入洞で自動スタート・自動食事・一時停止/再開・速度切替・採掘中の帰還と収穫確認', (t) => {
  const noop = () => {};
  const ctx = new Proxy({}, { get: () => noop });
  const element = () => ({
    style: {},
    dataset: {},
    className: '',
    textContent: '',
    hidden: false,
    append: noop,
    setAttribute: noop,
    replaceChildren: noop,
    getContext: () => ctx,
  });
  globalThis.document = { createElement: element, hidden: false };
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
    avatar: '🐶',
    send: (m) => sent.push(m),
    sound: { pop: noop, chime: noop },
    drawEmoji: noop,
    now: Date.now,
    finish: (items) => {
      loot = items;
    },
  });
  const update = (result) => view.update(structuredClone({ d: p.miner, tiles: cave.floors[0], peers: [], result }));
  let clock = performance.now();
  const tick = (ms = 2000) => {
    clock += ms;
    view.paint(clock);
  };

  // 入洞しただけで自動スタートし、空腹なら自動で食べる
  update('enter');
  tick();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].food, 'rice');
  update(play(cave, p, sent.shift(), ITEMS));

  // 一時停止中は動かない
  const pauseBtn = buttons.find((b) => b.textContent.includes('一時停止'));
  pauseBtn.onclick();
  tick();
  assert.equal(sent.length, 0);

  // 2倍速トグル＆再開で水晶を採掘
  const speedBtn = buttons.find((b) => b.textContent.includes('1倍速'));
  speedBtn.onclick();
  assert(speedBtn.textContent.includes('2倍速'));
  pauseBtn.onclick();
  tick();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].i, 31);

  // 採掘通信中に帰還を押しても完了を待ってから収穫を返す
  back.onclick();
  assert(!loot);
  update(play(cave, p, sent.shift(), ITEMS));
  assert.deepEqual(loot, { shard: 1 });
  tick();
  assert.equal(sent.length, 0);
});
