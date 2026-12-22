// node worker-shima/mine-sim.mjs 500
import assert from 'node:assert/strict';
import * as R from '../shima/rules.js';
import { dungeon, miner, play, enemy, around, EXIT, goals, prize } from '../shima/mine.js';

// 見えている目標に向かい、必要な打数が少ない道を優先する。
export function target(d, tiles) {
  const left = goals(tiles);
  const cost = Array(42).fill(Infinity),
    queue = [d.pos],
    first = [];
  cost[d.pos] = 0;
  while (queue.length) {
    queue.sort((a, b) => cost[b] - cost[a]);
    const i = queue.pop(),
      t = tiles[i];
    if (left ? enemy(t) || t?.k === 'shard' : i === EXIT) return first[i] ?? i;
    for (const j of around(i)) {
      const a = tiles[j];
      if (a?.k === 'wall' || (j === EXIT && left)) continue;
      const n = cost[i] + (a?.hp || 0) + 0.05;
      if (cost[j] <= n) continue;
      cost[j] = n;
      first[j] = first[i] ?? (a ? j : undefined);
      queue.push(j);
    }
  }
  throw Error('no path');
}
export function simulate(seed, count, guard = true, pick = false, gear = {}) {
  const cave = dungeon(seed, 100, R.hash);
  const party = Array.from({ length: count }, () => ({
    miner: miner(100),
    gear,
    bag: { ...(pick ? { pick: 1 } : {}), ...Object.fromEntries(Object.values(gear).map((k) => [k, 1])) },
    hun: 100,
  }));
  let meals = 0,
    rests = 0,
    hits = 0,
    turns = 0,
    energy = 0;
  for (; turns < 250 && !party.every((p) => p.miner.won); turns++) {
    const p = party[turns % count],
      d = p.miner;
    if (d.won) continue;
    const tiles = cave.floors[d.z],
      i = target(d, tiles);
    const m = { seq: d.seq, day: 100, i, hp: tiles[i]?.hp || 0 };
    if (guard && d.danger !== null && enemy(tiles[d.danger])) m.guard = true;
    else if (m.hp && p.hun < (enemy(tiles[i]) ? R.ITEMS[gear.weapon]?.cost || 3 : 3)) {
      p.bag.soup = 1;
      m.food = 'soup';
      meals++;
    }
    const before = p.hun;
    const result = play(cave, p, m, R.ITEMS);
    assert(d.seq > m.seq, seed + ' ' + result);
    energy += Math.max(0, before - p.hun);
    if (result === 'rest') rests++;
    if (result === 'hurt') hits++;
  }
  assert(
    party.every((p) => p.miner.won && prize.every((k) => p.bag[k] >= 1)),
    seed + ' did not finish'
  );
  const market = { sold: {} };
  let value = 0;
  for (const p of party)
    for (const [k, n] of Object.entries(p.bag)) {
      if (k === 'pick' || R.ITEMS[k].slot) continue;
      value += R.sellValue(market, k, n);
      market.sold[k] = (market.sold[k] || 0) + n;
    }
  return { turns, energy, meals, rests, hits, value };
}
if (import.meta.main) {
  const n = Number(process.argv[2] || 500);
  for (const [count, guard, pick = false, gear = {}] of [
    [1, true],
    [2, true],
    [4, true],
    [1, false],
    [1, true, true],
    [1, true, false, { weapon: 'sword' }],
    [1, true, false, { weapon: 'gold_blade' }],
    [1, false, false, { armor: 'plate' }],
    [1, true, false, { weapon: 'sword', armor: 'mirror' }],
    [1, true, false, { weapon: 'gold_blade', armor: 'mirror' }],
  ]) {
    const runs = Array.from({ length: n }, (_, i) => simulate(i + 1, count, guard, pick, gear));
    console.log({
      count,
      guard,
      pick,
      gear,
      n,
      noFood: runs.filter((r) => !r.meals).length,
      ...Object.fromEntries(
        Object.keys(runs[0]).map((k) => {
          const v = runs.map((r) => r[k]);
          return [k, [Math.min(...v), +(v.reduce((a, b) => a + b) / n).toFixed(2), Math.max(...v)]];
        })
      ),
    });
  }
}
