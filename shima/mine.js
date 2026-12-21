// 横スクロール自動探検ダンジョン（B1〜B6・週間リセット・踏破階スキップ）
export const FLOORS = 6;
export const GANBARI_CD = 5000;
export const NODE_ICONS = { mine: '⛏️', event: '✨', enemy: '👾', chest: '🎁', boss: '👑' };
export const NODE_LABELS = { mine: '鉱山', event: 'イベント', enemy: '敵', chest: '宝', boss: 'ボス' };
export const FLOOR_NAMES = ['ひかりの坑道', '銀の岩場', '水晶の泉', 'マグマの回廊', 'まほうの遺跡', 'ドラゴンのねどこ'];
export const prize = ['iron', 'silver', 'gem', 'gold', 'gem', 'star'];

const FLOOR_SPEC = [
  { ore: 'iron', oreHp: 2, enemy: ['slime', 'スライム', 3, 2], chest: 'iron', boss: ['king', 'スライム親分', 5, 3] },
  { ore: 'silver', oreHp: 2, enemy: ['slime', '洞窟スライム', 8, 6], chest: 'silver', boss: ['king', 'スライム王', 14, 8] },
  { ore: 'shard', oreHp: 3, enemy: ['fire', '炎スライム', 12, 8], chest: 'shard', boss: ['fire', 'ほのおの番人', 20, 10] },
  { ore: 'gold', oreHp: 3, enemy: ['fire', 'マグマスライム', 16, 10], chest: 'gold', boss: ['golem', 'マグマゴーレム', 26, 12] },
  { ore: 'gold', oreHp: 4, enemy: ['golem', '石ゴーレム', 22, 12], chest: 'gem', boss: ['golem', '古代ゴーレム', 34, 14] },
  { ore: 'gold', oreHp: 4, enemy: ['golem', '竜の番兵', 28, 14], chest: 'gem', boss: ['dragon', '古代ドラゴン', 46, 17] },
];

const EVENTS = [
  { ev: 'spring', icon: '💧', label: 'いやしの泉' },
  { ev: 'vein', icon: '🔷', label: 'キラキラ鉱脈' },
  { ev: 'pouch', icon: '🍙', label: '旅人のわすれもの' },
  { ev: 'rockfall', icon: '🪨', label: 'パラパラ落石' },
];

export function dungeon(seed, week, hash) {
  const floors = FLOOR_SPEC.map((spec, z) => {
    const ev = EVENTS[Math.floor(hash(seed, week, z, 31) * EVENTS.length)];
    return [
      { kind: 'mine', ore: spec.ore, hp: spec.oreHp, max: spec.oreHp },
      { kind: 'event', ...ev },
      { kind: 'enemy', k: spec.enemy[0], name: spec.enemy[1], hp: spec.enemy[2], max: spec.enemy[2], atk: spec.enemy[3] },
      { kind: 'chest', item: spec.chest },
      { kind: 'boss', k: spec.boss[0], name: spec.boss[1], hp: spec.boss[2], max: spec.boss[2], atk: spec.boss[3], prize: prize[z] },
    ];
  });
  return { week, floors };
}

export function loadout(p, items) {
  const active = (slot) => {
    const k = p.gear?.[slot];
    return p.bag?.[k] > 0 && items[k]?.slot === slot ? k : null;
  };
  const weapon = active('weapon'),
    armor = active('armor');
  const powerMap = { sword: 4, hammer: 7, crystal_blade: 10, star_blade: 15 };
  const hpBonus = armor === 'gold_armor' ? 24 : armor === 'mirror' ? 16 : armor === 'plate' ? 12 : 0;
  const def = armor === 'gold_armor' ? 6 : armor === 'mirror' ? 4 : armor === 'plate' ? 3 : 0;
  const counter = armor === 'gold_armor' ? 4 : armor === 'mirror' ? 3 : 0;
  return {
    weapon,
    armor,
    power: powerMap[weapon] || 1,
    minePower: (p.bag?.pick ? 2 : 1) + (weapon === 'hammer' ? 1 : 0),
    maxHp: 18 + hpBonus,
    def,
    counter,
  };
}

export function miner(week, p, items) {
  const maxHp = p && items ? loadout(p, items).maxHp : 20;
  return { week, cleared: 0, z: 0, node: 0, hp: maxHp, maxHp, seq: 0, ganbari: 0, ganbariAt: 0, won: false, target: null };
}

export function enterRun(cave, p, items) {
  const gear = loadout(p, items);
  const d = p.miner;
  d.maxHp = gear.maxHp;
  d.hp = gear.maxHp;
  d.ganbari = 0;
  d.ganbariAt = 0;
  d.won = d.cleared >= FLOORS;
  d.z = d.won ? FLOORS - 1 : Math.max(0, Math.min(d.cleared, FLOORS - 1));
  d.node = 0;
  d.target = d.won ? null : structuredClone(cave.floors[d.z][0]);
  return d;
}

export function play(cave, p, m, items, now = Date.now(), eventId = '') {
  const gear = loadout(p, items);
  const d = p.miner;
  if (!d || m.week !== cave.week || m.seq !== d.seq) return { result: 'stale' };
  const give = (k, n = 1) => {
    p.bag[k] = (p.bag[k] || 0) + n;
  };
  d.maxHp = gear.maxHp;
  d.hp = Math.min(d.hp, d.maxHp);

  if (m.food) {
    const food = typeof m.food === 'string' && Object.hasOwn(items, m.food) && items[m.food].food;
    if (!food || !(p.bag[m.food] > 0) || d.hp >= d.maxHp || d.hp <= 0) return { result: 'invalid' };
    if (!--p.bag[m.food]) delete p.bag[m.food];
    const heal = Math.max(4, Math.round(food * 0.35));
    const before = d.hp;
    d.hp = Math.min(d.maxHp, d.hp + heal);
    d.seq++;
    return { result: 'eat', food: m.food, heal: d.hp - before };
  }

  if (m.ganbari) {
    if (d.hp <= 0 || d.won || d.ganbari || now - (d.ganbariAt || 0) < GANBARI_CD) return { result: 'cd' };
    d.ganbari = 1;
    d.ganbariAt = now;
    d.seq++;
    return { result: 'ganbari' };
  }

  if (!m.step || d.won || d.hp <= 0) return { result: 'stale' };
  const floor = cave.floors[d.z];
  if (!floor) return { result: 'stale' };
  if (!d.target) d.target = structuredClone(floor[d.node]);
  const t = d.target;

  const advanceNode = () => {
    if (d.node + 1 < floor.length) {
      d.node++;
      d.target = structuredClone(floor[d.node]);
      return false;
    }
    d.cleared = Math.max(d.cleared, d.z + 1);
    if (d.z + 1 >= FLOORS) {
      d.won = true;
      d.target = null;
      return 'won';
    }
    d.z++;
    d.node = 0;
    d.target = structuredClone(cave.floors[d.z][0]);
    return 'down';
  };

  if (t.kind === 'mine') {
    const dmg = gear.minePower + (d.ganbari ? 1 : 0);
    d.ganbari = 0;
    t.hp -= dmg;
    d.seq++;
    if (t.hp <= 0) {
      const qty = eventId === 'ore' ? 2 : 1;
      give(t.ore, qty);
      advanceNode();
      return { result: 'mined', item: t.ore, qty, dmg };
    }
    return { result: 'mineHit', dmg };
  }

  if (t.kind === 'event') {
    d.seq++;
    let out;
    if (t.ev === 'spring') {
      const before = d.hp;
      d.hp = Math.min(d.maxHp, d.hp + 8);
      out = { result: 'event', ev: 'spring', heal: d.hp - before };
    } else if (t.ev === 'vein') {
      give('shard', 1);
      out = { result: 'event', ev: 'vein', item: 'shard', qty: 1 };
    } else if (t.ev === 'pouch') {
      give('rice', 1);
      out = { result: 'event', ev: 'pouch', item: 'rice', qty: 1 };
    } else {
      const edmg = Math.max(0, 4 - gear.def - (d.ganbari ? 3 : 0));
      d.ganbari = 0;
      d.hp = Math.max(0, d.hp - edmg);
      if (d.hp <= 0) return { result: 'ko', ev: 'rockfall', edmg };
      out = { result: 'event', ev: 'rockfall', edmg };
    }
    advanceNode();
    return out;
  }

  if (t.kind === 'chest') {
    const qty = eventId === 'star' ? 2 : 1;
    give(t.item, qty);
    advanceNode();
    d.seq++;
    return { result: 'chest', item: t.item, qty };
  }

  if (t.kind === 'enemy' || t.kind === 'boss') {
    const boosted = !!d.ganbari;
    const dmg = gear.power + (boosted ? Math.max(2, Math.ceil(gear.power * 0.5)) : 0);
    d.ganbari = 0;
    t.hp -= dmg;
    d.seq++;
    if (t.hp <= 0) {
      let item = null;
      if (t.kind === 'boss') {
        item = t.prize;
        give(item, 1);
      }
      const next = advanceNode();
      if (next === 'won') return { result: 'won', item, qty: 1, dmg, boosted };
      if (next === 'down') return { result: 'down', item, qty: 1, dmg, boosted };
      return { result: 'beat', dmg, boosted };
    }
    // 敵の反撃
    const edmg = Math.max(1, t.atk - gear.def - (boosted ? 3 : 0));
    d.hp = Math.max(0, d.hp - edmg);
    let counter = 0;
    if (d.hp > 0 && gear.counter > 0) {
      counter = gear.counter;
      t.hp -= counter;
      if (t.hp <= 0) {
        let item = null;
        if (t.kind === 'boss') {
          item = t.prize;
          give(item, 1);
        }
        const next = advanceNode();
        if (next === 'won') return { result: 'won', item, qty: 1, dmg, edmg, counter, boosted };
        if (next === 'down') return { result: 'down', item, qty: 1, dmg, edmg, counter, boosted };
        return { result: 'beat', dmg, edmg, counter, boosted };
      }
    }
    if (d.hp <= 0) return { result: 'ko', dmg, edmg, boosted };
    return { result: 'clash', dmg, edmg, counter, boosted };
  }

  return { result: 'stale' };
}
