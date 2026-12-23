import test from 'node:test';
import assert from 'node:assert/strict';
import { caveView } from '../shima/cave-ui.js';
import { dungeon, miner, enterRun, play, FLOORS, GANBARI_CD } from '../shima/mine.js';
import { ITEMS, hash } from '../shima/rules.js';

test('横スクロールダンジョン：B1〜B6を自動進行し、装備とごはん・がんばりで踏破できる', () => {
  for (let seed = 0; seed < 50; seed++) {
    const cave = dungeon(seed, 10, hash);
    const p = {
      id: 'a',
      bag: { curry: 8, star_blade: 1, gold_armor: 1, pick: 1 },
      miner: null,
    };
    p.miner = miner(10, p, ITEMS);
    enterRun(cave, p, ITEMS);
    let now = 10000;
    for (let turn = 0; turn < 200 && !p.miner.won; turn++) {
      now += 1000;
      if (p.miner.hp <= 20 && p.bag.curry > 0) {
        const eat = play(cave, p, { week: 10, seq: p.miner.seq, food: 'curry' }, ITEMS, now);
        assert.equal(eat.result, 'eat');
      }
      if (!p.miner.ganbari && now - p.miner.ganbariAt >= GANBARI_CD) {
        const g = play(cave, p, { week: 10, seq: p.miner.seq, ganbari: true }, ITEMS, now);
        assert.equal(g.result, 'ganbari');
      }
      const out = play(cave, p, { week: 10, seq: p.miner.seq, step: true }, ITEMS, now);
      assert.notEqual(out.result, 'ko', 'seed ' + seed);
    }
    assert.equal(p.miner.won, true, 'seed ' + seed);
    assert.equal(p.miner.cleared, FLOORS);
    assert.equal(p.bag.star, 1);
  }
});

test('深い階は装備の段階と料理で届く所が変わる（料理なしの水晶の剣では制覇できない）', () => {
  const depth = (weapon, armor, food, n) => {
    let sum = 0;
    for (let week = 0; week < 60; week++) {
      const cave = dungeon(5, week, hash), p = { bag: { [weapon]: 1, [armor]: 1 }, money: 0 };
      if (n) p.bag[food] = n;
      p.miner = miner(week, p, ITEMS);
      for (let run = 0; run < 4 && !p.miner.won; run++) {
        enterRun(cave, p, ITEMS);
        let now = 1e6 * (run + 1);
        for (let j = 0; j < 500 && !p.miner.won && p.miner.hp > 0; j++) {
          now += 820;
          const q = (m) => play(cave, p, { week, seq: p.miner.seq, ...m }, ITEMS, now);
          if (p.bag[food] && p.miner.target.atk && p.miner.hp <= p.miner.maxHp - 28) q({ food });
          q({ ganbari: true });
          q({ step: true });
        }
      }
      sum += p.miner.cleared;
    }
    return sum / 60;
  };
  const iron = depth('sword', 'plate'), silver = depth('gold_blade', 'mirror'), crystal = depth('crystal_blade', 'gold_armor'), curry = depth('crystal_blade', 'gold_armor', 'curry', 5);
  assert(iron > 2 && iron < silver && silver < crystal && crystal < 5.5, [iron, silver, crystal].join());
  assert(curry > 5.4, String(curry)); // ほしのつるぎの材料に手が届く
});

test('踏破したフロアはスキップされ、HP0でKO、がんばりクールタイムも効く', () => {
  const cave = dungeon(7, 5, hash);
  const p = { id: 'a', bag: { rice: 3 }, gear: {}, miner: null };
  p.miner = miner(5, p, ITEMS);
  enterRun(cave, p, ITEMS);
  // B1をクリア済みにする
  p.miner.cleared = 2;
  enterRun(cave, p, ITEMS);
  assert.equal(p.miner.z, 2);
  assert.equal(p.miner.node, 0);
  assert.equal(p.miner.hp, 18);

  // がんばりボタンは発動後5秒のクールタイム
  const now = 20000;
  p.miner.target = { kind: 'mine', ore: 'iron', hp: 2, max: 2 };
  assert.equal(play(cave, p, { week: 5, seq: p.miner.seq, ganbari: true }, ITEMS, now).result, 'ganbari');
  assert.equal(play(cave, p, { week: 5, seq: p.miner.seq, ganbari: true }, ITEMS, now + 1000).result, 'cd');
  // 採掘でがんばりを消費しても5秒以内は再発動できない
  play(cave, p, { week: 5, seq: p.miner.seq, step: true }, ITEMS, now + 1200);
  assert.equal(play(cave, p, { week: 5, seq: p.miner.seq, ganbari: true }, ITEMS, now + 2000).result, 'cd');
  assert.equal(play(cave, p, { week: 5, seq: p.miner.seq, ganbari: true }, ITEMS, now + GANBARI_CD).result, 'ganbari');

  // 週が変わるとレイアウトがランダムに変わる
  const otherWeek = dungeon(7, 6, hash);
  assert.notEqual(
    JSON.stringify(cave.floors.map((f) => f.map((n) => n.kind))),
    JSON.stringify(otherWeek.floors.map((f) => f.map((n) => n.kind)))
  );

  // HPが1のときに敵と戦うとKOになる
  p.miner.node = 2;
  p.miner.target = { kind: 'enemy', k: 'fire', name: '炎スライム', hp: 20, max: 20, atk: 5 };
  p.miner.hp = 1;
  p.miner.ganbari = 0;
  const ko = play(cave, p, { week: 5, seq: p.miner.seq, step: true }, ITEMS, now + 6000);
  assert.equal(ko.result, 'ko');
  assert.equal(p.miner.hp, 0);
});

test('caveView：自動進行・がんばり・ごはん回復・KOくるくる後の自動帰還', (t) => {
  const noop = () => {};
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: noop }), set: () => true });
  let tick = 1000; // うごきの とけいを じぶんで すすめる
  t.mock.method(performance, 'now', () => tick);
  const run = (ms, each) => { for (const end = tick + ms; tick < end; ) { tick += 16; view.paint(tick); each?.(); } };
  const element = () => ({
    style: {},
    dataset: {},
    className: '',
    textContent: '',
    hidden: false,
    disabled: false,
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
  const cave = dungeon(42, 3, hash);
  const p = { id: 'a', bag: { rice: 2 }, gear: {}, miner: null };
  p.miner = miner(3, p, ITEMS);
  enterRun(cave, p, ITEMS);
  let clock = 50000;
  let finishedLoot = null;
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
    hero: () => 0,
    send: (m) => sent.push(m),
    sound: { pop: noop, chime: noop },
    drawEmoji: noop,
    now: () => clock,
    finish: (items) => {
      finishedLoot = items;
    },
  });
  const push = (result, outcome) =>
    view.update(structuredClone({ d: p.miner, floor: cave.floors[p.miner.z], result, outcome }));
  push('enter');

  // あるいて ついてから 自動ステップ送信
  run(400);
  assert.equal(sent.length, 0);
  run(500);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].step, true);
  sent.length = 0;

  // こうげきは こうたい: さきに てきの HP、あとから じぶんの HP が へる
  p.miner.target = { kind: 'enemy', k: 'golem', name: 'ゴーレム', hp: 90, max: 90, atk: 4 };
  push('enter');
  run(900);
  const hp0 = p.miner.hp, out = play(cave, p, sent.shift(), ITEMS, clock), log = [];
  assert.equal(out.result, 'clash');
  push(out.result, out);
  run(1000, () => { const { d } = view.turn.shown, k = d.target.hp + ',' + d.hp; if (log.at(-1) !== k) log.push(k); });
  assert.deepEqual(log, ['90,' + hp0, 90 - out.dmg + ',' + hp0, 90 - out.dmg + ',' + (hp0 - out.edmg)]);
  assert.equal(sent.length, 0, 'てきの ばんが おわるまで つぎへ いかない');
  run(300);
  assert.equal(sent.length, 1);
  sent.length = 0;

  // がんばりボタン送信
  const gBtn = buttons.find((b) => b.textContent.includes('がんばり'));
  gBtn.onclick();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].ganbari, true);
  const gOut = play(cave, p, sent.shift(), ITEMS, clock);
  push(gOut.result, gOut);

  // KO受信後、くるくる演出時間経過で自動帰還
  p.miner.hp = 0;
  push('ko', { result: 'ko', dmg: 1, edmg: 5 });
  run(1000);
  assert.equal(finishedLoot, null);
  run(2200);
  assert(finishedLoot !== null);
});
