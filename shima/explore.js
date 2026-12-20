import { around, enemy, EXIT, goals, loadout } from './mine.js?v=2';

export const modes = { balanced: '✨ おまかせ', mining: '⛏️ 鉱石重視', adventure: '⚔️ 最速クリア' };
const ore = (t) => ['iron', 'silver', 'gold'].includes(t?.k);

export function pickFood(bag, hun, items) {
  if (hun >= 100) return null;
  const foods = Object.keys(bag || {}).filter((k) => items[k]?.food > 0 && bag[k] > 0);
  if (!foods.length) return null;
  // 満腹をあふれさせにくい、小さめの食べ物から優先して使う
  foods.sort((a, b) => {
    const fa = items[a].food,
      fb = items[b].food;
    const wa = Math.max(0, hun + fa - 100),
      wb = Math.max(0, hun + fb - 100);
    return wa - wb || fa - fb;
  });
  return foods[0];
}

// Targets can be behind rocks. Only send the first reachable action, then replan
// against the next authoritative board (another explorer may have cleared it).
export function plan({ d, tiles, peers }, p, items, mode, priority, gathered = false, autoEat = true) {
  const gear = loadout(p, items);
  if (enemy(tiles[d.danger])) return { guard: true, target: d.danger };
  const left = goals(tiles);
  const cost = Array(42).fill(Infinity),
    first = [],
    prev = [],
    queue = [d.pos];
  cost[d.pos] = 0;
  while (queue.length) {
    queue.sort((a, b) => cost[b] - cost[a]);
    const i = queue.pop();
    if (i === EXIT) continue;
    for (const j of around(i)) {
      const a = tiles[j];
      if (a?.k === 'wall' || (j === EXIT && (left || d.won))) continue;
      const hits = enemy(a)
        ? Math.ceil(a.hp / (gear.power + gear.counter))
        : Math.ceil((a?.hp || 0) / (p.bag.pick ? 2 : 1));
      const next = cost[i] + hits * (enemy(a) ? gear.cost : 3) + 0.08;
      if (next >= cost[j]) continue;
      cost[j] = next;
      prev[j] = i;
      first[j] = first[i] ?? (a ? j : undefined);
      queue.push(j);
    }
  }
  let target = priority;
  if (target == null) {
    const party = [p.id, ...peers.map((o) => o.id)].sort();
    const rank = party.indexOf(p.id);
    const minerals = tiles.flatMap((a, i) => (ore(a) ? [i] : []));
    const dig = mode === 'mining' || (mode === 'balanced' && !gathered && p.hun >= 40);
    const candidates = minerals.filter((i) => dig && (mode === 'mining' || cost[i] < 12));
    const objectives = tiles.flatMap((a, i) => (enemy(a) || a?.k === 'shard' ? [i] : []));
    // Split ore veins by stable player order. Regroup on the king.
    const assigned = candidates.filter((_, j) => j % party.length === rank);
    const best = (list) => list.slice().sort((a, b) => cost[a] - cost[b])[0];
    const king = objectives.find((i) => tiles[i].k === 'king');
    const duties = objectives.filter((_, j) => (j + candidates.length) % party.length === rank);
    target = king ?? best(assigned) ?? best(duties) ?? best(objectives) ?? best(candidates) ?? (d.won ? null : EXIT);
  }
  if (target == null || !Number.isFinite(cost[target])) return null;
  const i = first[target] ?? target;
  const tile = tiles[i];
  if (tile && p.hun < (enemy(tile) ? gear.cost : 3)) {
    if (autoEat) {
      const food = pickFood(p.bag, p.hun, items);
      if (food) return { food };
    }
    return { hungry: true };
  }
  const path = [];
  for (let cur = target; cur !== undefined; cur = prev[cur]) path.push(cur);
  path.reverse();
  return { i, hp: tile?.hp || 0, target, path };
}
