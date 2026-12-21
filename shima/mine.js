// 個人ごとのダンジョン（B1〜B6）。深い階ほど敵が強く、武器・防具の強化が活きる。
export const START = 38,
  EXIT = 3,
  FLOORS = 6;
export function around(i) {
  return [i - 7, i + 1, i - 1, i + 7].filter((j) => j >= 0 && j < 42 && Math.abs((i % 7) - (j % 7)) <= 1);
}
export function dungeon(seed, day, hash) {
  const floors = Array.from({ length: FLOORS }, (_, z) => {
    let n = 0;
    const rand = () => hash(seed, day, z, n++);
    const tiles = Array(42).fill(null);
    for (const row of [1, 3]) {
      const gap = Math.floor(rand() * 3),
        other = 4 + Math.floor(rand() * 3);
      for (let x = 0; x < 7; x++) if (x !== gap && x !== other) tiles[row * 7 + x] = { k: 'wall' };
    }
    const put = (k, hp, lo = 0, hi = 41) => {
      const free = tiles.map((t, i) => i).filter((i) => !tiles[i] && i !== START && i !== EXIT && i >= lo && i <= hi);
      if (!free.length) return;
      const i = free[Math.floor(rand() * free.length)];
      tiles[i] = { k, hp, max: hp };
    };
    // 各階の目標（水晶と魔物）
    put('shard', z >= 3 ? 3 : 2, 28, 41);
    if (z >= 1) put('shard', z >= 3 ? 3 : 2, 14, 20);
    if (z === 2) put('shard', 3, 0, 6);
    if (z === 1 || z === 2) put('slime', 3, 14, 20);
    if (z === 2) put('king', 5, 0, 6);
    if (z === 3) {
      put('fire', 6, 14, 20);
      put('fire', 6, 0, 6);
    }
    if (z === 4) {
      put('fire', 6, 14, 20);
      put('golem', 10, 0, 6);
    }
    if (z === 5) {
      put('golem', 10, 14, 20);
      put('dragon', 16, 0, 6);
    }
    // 岩と鉱石（深い階ほどレア鉱石）
    const rockHp = z >= 4 ? 3 : 2;
    for (let j = 0; j < (z >= 3 ? 4 : 5); j++) put('stone', rockHp);
    const oreKind = ['iron', 'silver', 'gold', 'gold', 'gold', 'gold'][z];
    const oreHp = z >= 4 ? 4 : 3;
    for (let j = 0; j < 3; j++) put(oreKind, oreHp);
    if (z >= 3) put('silver', 3);
    return tiles;
  });
  return { day, floors };
}
export const ENEMIES = new Set(['slime', 'king', 'fire', 'golem', 'dragon']);
export const enemy = (t) => !!t && ENEMIES.has(t.k);
export const boss = (t) => t?.k === 'king' || t?.k === 'golem' || t?.k === 'dragon';
export const goals = (tiles) => tiles.filter((t) => enemy(t) || t?.k === 'shard').length;
export const miner = (day) => ({ day, z: 0, pos: START, hearts: 3, seq: 0, danger: null, won: false });
export const prize = ['iron', 'silver', 'gem', 'gold', 'gem', 'star'];

// 空いているマスだけをたどる。目的が岩なら手前まで。
export function route(tiles, start, end) {
  if (!Number.isInteger(end) || end < 0 || end >= 42 || tiles[end]?.k === 'wall') return null;
  const paths = new Map([[start, []]]);
  for (const [i, path] of paths) {
    if (i === end) return path;
    for (const j of around(i)) {
      if (paths.has(j) || (tiles[j] && j !== end) || (j === EXIT && j !== end)) continue;
      paths.set(j, [...path, j]);
    }
  }
  return null;
}
export function loadout(p, items) {
  const active = (slot) => {
    const k = p.gear?.[slot];
    return p.bag[k] > 0 && items[k]?.slot === slot ? k : null;
  };
  const weapon = active('weapon'),
    armor = active('armor');
  return {
    weapon,
    armor,
    cost: items[weapon]?.cost || 3,
    power: items[weapon]?.power || 1,
    minePower: (p.bag.pick ? 2 : 1) + (weapon === 'hammer' ? 1 : 0),
    counter: armor === 'mirror' || armor === 'gold_armor' ? 3 : 1,
    blocks: armor === 'plate' || armor === 'gold_armor',
  };
}
export function play(cave, p, m, items) {
  const gear = loadout(p, items);
  const d = p.miner,
    tiles = cave.floors[d.z],
    i = m.i;
  if (!tiles || m.day !== cave.day || m.seq !== d.seq) return 'stale';
  const give = (k) => (p.bag[k] = (p.bag[k] || 0) + 1);
  const danger = d.danger !== null && enemy(tiles[d.danger]);
  let result = 'walk';
  if (m.food) {
    const food = typeof m.food === 'string' && Object.hasOwn(items, m.food) && items[m.food].food;
    if (!food || !(p.bag[m.food] > 0) || p.hun >= 100) return 'invalid';
    if (!--p.bag[m.food]) delete p.bag[m.food];
    p.hun = Math.min(100, p.hun + food);
    result = 'eat';
  } else if (m.guard) {
    if (!danger) return 'stale';
    const t = tiles[d.danger];
    t.hp -= gear.counter;
    if (t.hp <= 0) tiles[d.danger] = null;
    d.danger = null;
    result = 'guard';
  } else {
    const path = route(tiles, d.pos, i);
    if (!path?.length) return 'blocked';
    const t = tiles[i];
    if ((t?.hp || 0) !== m.hp) return 'stale';
    if (i === EXIT && (goals(tiles) || d.won)) return 'locked';
    const cost = enemy(t) ? gear.cost : 3;
    if (t && p.hun < cost) return 'hungry';
    if (danger) {
      const dmg = tiles[d.danger]?.k === 'dragon' ? 2 : 1;
      d.danger = null;
      if (gear.blocks && !d.blocked) {
        d.blocked = true;
        result = 'blockedHit';
      } else if ((d.hearts = Math.max(0, d.hearts - dmg)) === 0) {
        d.pos = START;
        d.hearts = 3;
        d.seq++;
        return 'rest';
      } else result = 'hurt';
    }
    if (i === EXIT) {
      give(prize[d.z]);
      d.pos = START;
      d.hearts = 3;
      d.danger = null;
      if (d.z === cave.floors.length - 1) {
        d.won = true;
        result = 'won';
      } else {
        d.z++;
        d.blocked = false;
        result = 'down';
      }
    } else if (t) {
      d.pos = path.at(-2) ?? d.pos;
      p.hun -= cost;
      t.hp -= enemy(t) ? gear.power : gear.minePower;
      if (t.hp <= 0) {
        tiles[i] = null;
        if (!enemy(t)) give(t.k);
        if (result === 'walk') result = enemy(t) ? 'beat' : t.k;
      } else if (enemy(t)) d.danger = i;
      else if (result === 'walk') result = 'hit';
    } else d.pos = i;
  }
  d.seq++;
  return result;
}
