// 横スクロール自動探検ダンジョン（B1〜B6・週間ランダム生成・7〜9ノード・踏破階スキップ）
export const FLOORS = 6;
export const GANBARI_CD = 5000;
export const NODE_ICONS = { mine: '⛏️', event: '✨', enemy: '👾', chest: '🎁', boss: '👑' };
export const NODE_LABELS = { mine: 'いわ', event: 'ｲﾍﾞﾝﾄ', enemy: 'まもの', chest: 'たから', boss: 'ボス' };
export const FLOOR_NAMES = ['ひかりの トンネル', 'ぎんの いわば', 'すいしょうの いずみ', 'マグマの みち', 'まほうの いせき', 'ドラゴンのねどこ'];
export const prize = ['iron', 'silver', 'gem', 'gold', 'gem', 'star'];

const FLOOR_SPEC = [
  {
    len: 7,
    ores: ['iron', 'iron', 'shard'],
    oreHp: 2,
    enemies: [
      ['slime', 'スライム', 3, 2],
      ['bat', 'どうくつコウモリ', 3, 2],
    ],
    chests: ['iron', 'shard'],
    boss: ['king', 'スライム おやぶん', 5, 3],
  },
  {
    len: 7,
    ores: ['silver', 'iron', 'shard'],
    oreHp: 2,
    enemies: [
      ['slime', 'どうくつスライム', 7, 5],
      ['bat', 'おおコウモリ', 6, 6],
    ],
    chests: ['silver', 'iron'],
    boss: ['king', 'スライムの おうさま', 12, 7],
  },
  {
    len: 8,
    ores: ['shard', 'silver', 'gold'],
    oreHp: 3,
    enemies: [
      ['fire', 'ほのおスライム', 10, 7],
      ['bat', 'クリスタルむし', 9, 8],
    ],
    chests: ['shard', 'silver'],
    boss: ['fire', 'ほのおの ばんにん', 17, 9],
  },
  {
    len: 8,
    ores: ['gold', 'silver', 'shard'],
    oreHp: 3,
    enemies: [
      ['fire', 'マグマスライム', 14, 9],
      ['golem', 'いわゴーレム', 16, 8],
    ],
    chests: ['gold', 'silver'],
    boss: ['golem', 'マグマゴーレム', 22, 11],
  },
  {
    len: 9,
    ores: ['gold', 'shard', 'silver'],
    oreHp: 4,
    enemies: [
      ['golem', 'いしゴーレム', 18, 10],
      ['fire', 'ダークほのお', 17, 11],
    ],
    chests: ['gem', 'gold'],
    boss: ['golem', 'こだいゴーレム', 28, 12],
  },
  {
    len: 9,
    ores: ['gold', 'gold', 'shard'],
    oreHp: 4,
    enemies: [
      ['golem', 'りゅうの ばんぺい', 22, 12],
      ['fire', 'まっかな スライム', 20, 13],
    ],
    chests: ['gem', 'gold'],
    boss: ['dragon', 'こだいドラゴン', 38, 15],
  },
];

// 週間で各フロアにランダム割り当てされるテーマ
const THEMES = [
  { id: 'balanced', tag: '🧭 バランス', weights: ['mine', 'enemy', 'event', 'mine', 'enemy', 'chest', 'event', 'enemy'] },
  { id: 'ore', tag: '⛏️ いわが いっぱい', weights: ['mine', 'mine', 'event', 'enemy', 'mine', 'chest', 'mine', 'enemy'] },
  { id: 'battle', tag: '⚔️ まもの いっぱい', weights: ['enemy', 'mine', 'enemy', 'event', 'enemy', 'chest', 'event', 'enemy'] },
  { id: 'treasure', tag: '🎁 おたからの みち', weights: ['mine', 'event', 'chest', 'enemy', 'event', 'chest', 'mine', 'enemy'] },
  { id: 'mystery', tag: '✨ ふしぎな ばしょ', weights: ['event', 'mine', 'event', 'enemy', 'event', 'chest', 'mine', 'enemy'] },
];

const EVENTS = [
  { ev: 'spring', icon: '💧', label: 'いやしの いずみ' },
  { ev: 'vein', icon: '🔷', label: 'キラキラの いわ' },
  { ev: 'pouch', icon: '🍙', label: 'たびびとの わすれもの' },
  { ev: 'coins', icon: '🪙', label: 'おちて いた コイン' },
  { ev: 'rockfall', icon: '🪨', label: 'パラパラ おちる いし' },
  { ev: 'campfire', icon: '🔥', label: 'げんきの たきび' },
  { ev: 'box', icon: '📦', label: 'ふしぎな こばこ' },
  { ev: 'herbs', icon: '🌿', label: 'やくそうの しげみ' },
];

// 深い階ほど 装備と 料理が いる（B1〜B6 の HP・攻撃の ばいりつ。hp×atk は 装備ごとの シミュレーションで きめた）
const DEEP = [[1, 1], [1, 1], [1.1, 1.05], [1.3, 1.1], [1.55, 1.2], [1.8, 1.3]];

export function dungeon(seed, week, hash) {
  const floors = FLOOR_SPEC.map((spec, z) => {
    let r = 0;
    const rand = () => hash(seed, week, z, 100 + r++);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const [mh, ma] = DEEP[z];
    const theme = pick(THEMES);
    const bodyLen = spec.len - 1; // 最後の1マスは必ずボス
    const kinds = theme.weights.slice(0, bodyLen);
    // 週間ごとに順番をしっかりシャッフル（ただし最初と最後に変化が出るように）
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const nodes = kinds.map((kind) => {
      if (kind === 'mine') {
        const ore = pick(spec.ores);
        return { kind: 'mine', ore, hp: spec.oreHp, max: spec.oreHp };
      }
      if (kind === 'event') return { kind: 'event', ...pick(EVENTS) };
      if (kind === 'chest') return { kind: 'chest', item: pick(spec.chests) };
      const e = pick(spec.enemies);
      return { kind: 'enemy', k: e[0], name: e[1], hp: Math.round(e[2] * mh), max: Math.round(e[2] * mh), atk: Math.round(e[3] * ma) };
    });
    nodes.push({
      kind: 'boss',
      k: spec.boss[0],
      name: spec.boss[1],
      hp: Math.round(spec.boss[2] * mh),
      max: Math.round(spec.boss[2] * mh),
      atk: Math.round(spec.boss[3] * ma),
      prize: prize[z],
      theme: theme.tag,
    });
    return nodes;
  });
  return { week, floors };
}

// つるぎ1本と よろい1つ（rules.js の GEAR）。つよさは ITEMS に かく
export function loadout(p, items) {
  const of = (slot, v) => Object.keys(p.bag || {}).filter((k) => p.bag[k] > 0 && items[k]?.slot === slot).sort((a, b) => items[b][v] - items[a][v])[0] || null;
  const weapon = of('weapon', 'power'),
    armor = of('armor', 'hp');
  const w = items[weapon] || {}, a = items[armor] || {};
  return {
    weapon,
    armor,
    power: w.power || 1,
    minePower: (p.bag?.pick ? 2 : 1) + (w.dig || 0),
    maxHp: 18 + (a.hp || 0),
    def: a.def || 0,
    counter: a.counter || 0,
  };
}

export function miner(week, p, items) {
  const maxHp = p && items ? loadout(p, items).maxHp : 18;
  return { week, cleared: 0, z: 0, node: 0, hp: maxHp, maxHp, seq: 0, ganbari: 0, ganbariAt: 0, won: false, target: null };
}

// ほうび（鉱石・宝箱・コイン・ひろいもの）は マスごとに 週1回。d.got = いまの 階で もう とった マス
// （おわった 階には もどれないので、階を おりたら からに する）
const PRIZE_EV = ['vein', 'pouch', 'coins', 'box'];
function arrive(d, floor) {
  const t = structuredClone(floor[d.node]);
  d.got ??= [];
  if (!d.got.includes(d.node)) return t;
  if (t.kind === 'mine' || t.kind === 'chest' || PRIZE_EV.includes(t.ev)) return { kind: 'event', ev: 'done', icon: '🪨', label: 'もう とった あと' };
  return { ...t, taken: true }; // 薬草は HPだけ もどる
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
  d.target = d.won ? null : arrive(d, cave.floors[d.z]);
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
  if (!d.target) d.target = arrive(d, floor);
  const t = d.target;
  const took = () => { if (!(d.got ??= []).includes(d.node)) d.got.push(d.node); };

  const advanceNode = () => {
    if (d.node + 1 < floor.length) {
      d.node++;
      d.target = arrive(d, floor);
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
    d.got = [];
    d.target = arrive(d, cave.floors[d.z]);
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
      took();
      advanceNode();
      return { result: 'mined', item: t.ore, qty, dmg };
    }
    return { result: 'mineHit', dmg };
  }

  if (t.kind === 'event') {
    d.seq++;
    let out;
    if (PRIZE_EV.includes(t.ev) || t.ev === 'herbs') took();
    if (t.ev === 'done') {
      out = { result: 'event', ev: 'done' };
    } else if (t.ev === 'spring') {
      const before = d.hp;
      d.hp = Math.min(d.maxHp, d.hp + 10);
      out = { result: 'event', ev: 'spring', heal: d.hp - before };
    } else if (t.ev === 'vein') {
      give('shard', 1);
      out = { result: 'event', ev: 'vein', item: 'shard', qty: 1 };
    } else if (t.ev === 'pouch') {
      give('rice', 1);
      out = { result: 'event', ev: 'pouch', item: 'rice', qty: 1 };
    } else if (t.ev === 'coins') {
      p.money = (p.money || 0) + 40;
      out = { result: 'event', ev: 'coins', money: 40 };
    } else if (t.ev === 'campfire') {
      d.ganbari = 1;
      out = { result: 'event', ev: 'campfire' };
    } else if (t.ev === 'box') {
      const ore = ['iron', 'silver', 'gold'][Math.min(2, Math.floor(d.z / 2))];
      give(ore, 1);
      out = { result: 'event', ev: 'box', item: ore, qty: 1 };
    } else if (t.ev === 'herbs') {
      const before = d.hp;
      d.hp = Math.min(d.maxHp, d.hp + 6);
      out = { result: 'event', ev: 'herbs', heal: d.hp - before };
      if (!t.taken) {
        give('apple', 1);
        out.item = 'apple';
        out.qty = 1;
      }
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
    took();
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
