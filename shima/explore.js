import { around, enemy, EXIT, goals, loadout } from './mine.js?v=2';

export const modes = { balanced: '✨ おまかせ', mining: '⛏️ 採掘', adventure: '⚔️ 冒険' };
const ore = (t) => ['iron', 'silver', 'gold'].includes(t?.k);

// Targets can be behind rocks. Only send the first reachable action, then replan
// against the next authoritative board (another explorer may have cleared it).
export function plan({ d, tiles, peers }, p, items, mode, priority, gathered = false) {
  const gear = loadout(p, items);
  if (enemy(tiles[d.danger])) return { guard: true };
  const left = goals(tiles);
  const cost = Array(42).fill(Infinity),
    first = [],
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
  if (tile && p.hun < (enemy(tile) ? gear.cost : 3)) return { hungry: true };
  return { i, hp: tile?.hp || 0 };
}
