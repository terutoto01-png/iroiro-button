// 同じ島の全員が使う地形・星番号・50問のパズルと答え合わせ。保存済みの星番号は並べ替えない。
export const W = 168,
  H = 144,
  lake = { x: 84, y: 79 },
  start = { x: 84, y: 87 };

export const zones = [
  [84, 115, 'なぎさ', '⛵', '#273e62', '🐢', '🐚', '🦀', '🪣'],
  [84, 79, 'ほしの みずうみ', '🐋', '#1b465c', '🦦', '🪷', '🫧', '🐟'],
  [38, 79, 'ひかりの もり', '🌲', '#133a4a', '🦉', '🌳', '🪵', '🍎'],
  [38, 115, 'きのこの たに', '🍄', '#352b54', '🐿️', '🍄', '🍂', '🌰'],
  [130, 115, 'かいがらの いりえ', '🐚', '#333a60', '🐬', '🪸', '🐚', '🦐'],
  [130, 79, 'にじの たき', '🌈', '#184258', '🐸', '🌿', '💦', '🪰'],
  [38, 42, 'つきの やま', '🌙', '#2b3158', '🐇', '🪨', '❄️', '🥕'],
  [84, 42, 'てんもんだい', '🔭', '#222954', '🦊', '🪐', '☄️', '🌙'],
  [130, 42, 'すいしょう どうくつ', '💎', '#211e4c', '🦇', '💎', '🪨', '🍇'],
  [84, 12, 'くもの にわ', '☁️', '#374878', '🕊️', '☁️', '🌸', '🌾'],
].map(([x, y, name, icon, color, animal, hide, other, food], i) => ({
  x,
  y,
  name,
  icon,
  color,
  animal,
  hide,
  other,
  food,
  i,
}));

export const steps = [
  [0, 'ほしが こぼれて とべないの…'],
  [3, 'めが さめたよ！'],
  [8, 'にこにこ！ はなが さいたよ'],
  [15, 'しっぽが うごくよ！'],
  [25, 'しおを ふけたよ！'],
  [40, 'すいすい およげるように なったよ！'],
  [60, 'とべたよ！ くもの にわへ いこう'],
  [80, 'いっしょに せいざを さがそう'],
  [100, 'おかえり、ほしぞら！ ありがとう！'],
];

// アストラの体の6つの大きな星が灯る節目
export const MILESTONES = [3, 8, 15, 25, 40, 60];
export const stage = (n) => steps.findLastIndex(([k]) => n >= k);
export const areaRestored = (z, found) => Boolean(found && found[z * 10 + 8]);

export const zoneAt = (x, y) =>
  y < 25
    ? 9
    : [
        [6, 7, 8],
        [2, 1, 5],
        [3, 0, 4],
      ][y < 61 + 3 * Math.sin(x * 0.19) + 2 * Math.cos(x * 0.32) ? 0 : y < 98 + 4 * Math.cos(x * 0.14) ? 1 : 2][
        x < 61 + 2 * Math.sin(y * 0.13) ? 0 : x < 107 + 2 * Math.sin(y * 0.13) ? 1 : 2
      ];
export const river = (x, y) =>
  Math.abs(x - 61 - 2 * Math.sin(y * 0.13)) < 1.55 || Math.abs(x - 107 - 2 * Math.sin(y * 0.13)) < 1.55;
export const bridge = (y) => [42, 79, 115].some((v) => Math.abs(v - y) <= 1);
export const water = (x, y) => Math.hypot((x - 84) / 7.6, (y - 79) / 5.8) < 1;
export function land(x, y) {
  if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
  if (y < 25) return Math.hypot((x - 84) / 23, (y - 12) / 11) < 1;
  return (
    Math.pow((x - 84) / 79, 4) + Math.pow((y - 79) / 54, 4) <
    1 + 0.18 * Math.sin(x * 0.18) * Math.cos(y * 0.18) + 0.11 * Math.cos(x * 0.31 + y * 0.2) + 0.08 * Math.sin(y * 0.48)
  );
}
export const dock = (x, y) => Math.abs(x - 84) <= 1 && y >= 130 && y <= 138;
export function pass(x, y, n) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    (dock(x, y) || (land(x, y) && !water(x, y) && (y < 25 ? n >= 60 : !river(x, y) || bridge(y))))
  );
}

const offsets = [
  [0, 10],
  [-10, -5],
  [12, 7],
  [-14, 4],
  [6, -10],
  [10, -4],
  [-7, 8],
  [-4, -12],
  [15, 0],
  [-14, -9],
];
const puzzleIcons = ['⛵', '✨', '🌳', '🍄', '🐚', '🌈', '🌙', '🔭', '💎', '☁️'];

export const stars = zones.flatMap((z) =>
  offsets.map(([dx, dy], k) => {
    if (z.i !== 9 && z.i !== 0 && z.i !== 1) {
      dx *= z.i % 2 ? -1 : 1;
      dy *= z.i % 3 ? -1 : 1;
    }
    if (z.i === 6 && k === 9) dx = -5;
    if (z.i === 9) {
      dx = Math.round(dx * 0.88);
      dy = Math.round(dy * 0.58);
    }
    if (z.i === 0 && k === 0) dy = 15;
    if (z.i === 1 && k === 0) dy = 7;
    const x = z.x + dx,
      y = z.y + dy;
    const kind = k < 2 ? 'loose' : k < 4 ? 'hidden' : k < 9 ? 'puzzle' : 'sky';
    const icon = k < 2 ? '⭐' : k === 2 ? z.hide : k === 3 ? z.other : k < 9 ? puzzleIcons[z.i] : '✨';
    return { x, y, id: z.i * 10 + k, z: z.i, k, kind, icon, need: Math.max(z.i === 9 ? 60 : 0, k === 9 ? 80 : 0) };
  }),
);

export const gate = (z) => ({ x: z.x, y: z.y + (z.i === 1 ? 8 : 0) });

// 画面とサーバーで共通の開放判定（k=5..8 は1つ前の番号が解決済みであること）
export function canOpen(s, found, count) {
  if (!s || found?.[s.id] || s.need > count) return false;
  if (s.k >= 5 && s.k <= 8 && !found?.[s.id - 1]) return false;
  return true;
}

// 近い地面を選んで、川・湖の向こうには橋や岸を回る道を返す。
export function route(from, to, n) {
  const index = (x, y) => Math.round(x) + Math.round(y) * W;
  const a = index(from.x, from.y),
    b = index(to.x, to.y);
  const prev = new Int32Array(W * H).fill(-1),
    queue = [a];
  prev[a] = a;
  let closest = a,
    best = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i],
      x = v % W,
      y = Math.floor(v / W),
      d = (x - to.x) ** 2 + (y - to.y) ** 2;
    if (d < best) {
      closest = v;
      best = d;
    }
    if (v === b) break;
    for (const u of [v + 1, v - 1, v + W, v - W]) {
      if (prev[u] !== -1 || !pass(u % W, Math.floor(u / W), n)) continue;
      prev[u] = v;
      queue.push(u);
    }
  }
  const path = [];
  for (let j = closest; j !== a; j = prev[j]) path.push({ x: j % W, y: Math.floor(j / W) });
  return path.reverse();
}

// --- エリアごとのパズル定義（50問）＋ 汎用判定 solved() ---

export const DIRS8 = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

export const DIRS4 = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export function pipeMask(kind, rot) {
  const base = kind === 'I' ? 5 : kind === 'L' ? 3 : kind === 'T' ? 7 : 0;
  const r = ((rot % 4) + 4) % 4;
  let m = 0;
  for (let d = 0; d < 4; d++) if (base & (1 << d)) m |= 1 << ((d + r) % 4);
  return m;
}

export function traceLighthouse(p, dirs) {
  const rockSet = new Set((p.rocks || []).map((r) => r.x + ',' + r.y));
  const shipHits = new Map(p.ships.map((sh, i) => [sh.x + ',' + sh.y, { i, hits: 0, need: sh.need || 1 }]));
  const rays = [];
  for (let i = 0; i < p.lamps.length; i++) {
    const lamp = p.lamps[i];
    const [dx, dy] = DIRS8[dirs[i]];
    const cells = [[lamp.x, lamp.y]];
    let x = lamp.x + dx,
      y = lamp.y + dy;
    while (x >= 0 && x < p.w && y >= 0 && y < p.h) {
      const key = x + ',' + y;
      if (rockSet.has(key)) break;
      cells.push([x, y]);
      const hit = shipHits.get(key);
      if (hit) hit.hits++;
      x += dx;
      y += dy;
    }
    rays.push(cells);
  }
  const lit = p.ships.map((sh) => {
    const entry = shipHits.get(sh.x + ',' + sh.y);
    return entry.hits >= entry.need;
  });
  return { rays, lit, ok: lit.every(Boolean) };
}

export function tracePipe(p, rots) {
  const { w, h, src, dst, cells } = p;
  const masks = cells.map((cell, i) => pipeMask(cell.kind, cell.lock ? cell.init : rots[i]));
  const startIdx = src.y * w + src.x;
  const wet = new Set();
  if (masks[startIdx] & (1 << src.dir)) {
    const q = [startIdx];
    wet.add(startIdx);
    for (let qi = 0; qi < q.length; qi++) {
      const idx = q[qi];
      const x = idx % w,
        y = Math.floor(idx / w);
      for (let d = 0; d < 4; d++) {
        if (!(masks[idx] & (1 << d))) continue;
        const nx = x + DIRS4[d][0],
          ny = y + DIRS4[d][1];
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        const opp = (d + 2) % 4;
        if (!wet.has(ni) && masks[ni] & (1 << opp)) {
          wet.add(ni);
          q.push(ni);
        }
      }
    }
  }
  const endIdx = dst.y * w + dst.x;
  const ok = wet.has(endIdx) && Boolean(masks[endIdx] & (1 << dst.dir));
  return { wet, masks, ok };
}

export function traceCrystal(p, rots) {
  const { w, h, src, mirrors, targets, rocks = [] } = p;
  const rockSet = new Set(rocks.map((r) => r.x + ',' + r.y));
  const mirrorMap = new Map(mirrors.map((m, i) => [m.x + ',' + m.y, { ...m, i, rot: rots[i] }]));
  const targetSet = new Set(targets.map((t) => t.x + ',' + t.y));
  const hitTargets = new Set();
  const segments = [];
  const visited = new Set();
  const queue = [{ x: src.x, y: src.y, dir: src.dir }];

  while (queue.length) {
    const beam = queue.shift();
    let { x, y, dir } = beam;
    const pts = [[x, y]];
    for (let step = 0; step < 30; step++) {
      const stateKey = `${x},${y},${dir}`;
      if (visited.has(stateKey)) break;
      visited.add(stateKey);
      const nx = x + DIRS4[dir][0],
        ny = y + DIRS4[dir][1];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) break;
      const key = nx + ',' + ny;
      if (rockSet.has(key)) break;
      pts.push([nx, ny]);
      if (targetSet.has(key)) hitTargets.add(key);
      const m = mirrorMap.get(key);
      if (m) {
        if (m.kind === 'split') {
          if (m.rot === 0) {
            queue.push({ x: nx, y: ny, dir: (dir + 3) % 4 });
            queue.push({ x: nx, y: ny, dir: (dir + 1) % 4 });
            break;
          }
          // rot === 1 は直進
        } else {
          // rot === 0: '/' (0<->1, 2<->3), rot === 1: '\' (0<->3, 1<->2)
          dir = m.rot === 0 ? [1, 0, 3, 2][dir] : [3, 2, 1, 0][dir];
        }
      }
      x = nx;
      y = ny;
    }
    if (pts.length > 1) segments.push(pts);
  }
  return { segments, hitTargets, ok: hitTargets.size === targets.length };
}

const LIGHTHOUSE = [
  {
    title: 'とうだいを まわして ふねを てらそう',
    w: 6,
    h: 5,
    lamps: [{ x: 1, y: 2, init: 2 }],
    ships: [{ x: 4, y: 2, need: 1 }],
    rocks: [],
    sample: [0],
  },
  {
    title: 'ななめの ふねを てらそう',
    w: 6,
    h: 5,
    lamps: [{ x: 1, y: 4, init: 0 }],
    ships: [{ x: 4, y: 1, need: 1 }],
    rocks: [],
    sample: [7],
  },
  {
    title: '2つの ひかりを あわせよう',
    w: 6,
    h: 5,
    lamps: [
      { x: 1, y: 4, init: 0 },
      { x: 5, y: 4, init: 4 },
    ],
    ships: [{ x: 3, y: 2, need: 2 }],
    rocks: [],
    sample: [7, 5],
  },
  {
    title: 'いわを よけて ふねを てらそう',
    w: 6,
    h: 5,
    lamps: [
      { x: 0, y: 2, init: 2 },
      { x: 5, y: 0, init: 2 },
    ],
    ships: [
      { x: 3, y: 2, need: 1 },
      { x: 2, y: 4, need: 1 },
    ],
    rocks: [{ x: 2, y: 2 }],
    sample: [1, 3],
  },
  {
    title: 'きりの うみの ふねを たすけよう',
    w: 6,
    h: 5,
    lamps: [
      { x: 0, y: 4, init: 0 },
      { x: 5, y: 3, init: 4 },
    ],
    ships: [
      { x: 1, y: 3, need: 1 },
      { x: 3, y: 1, need: 2 },
    ],
    rocks: [
      { x: 2, y: 4 },
      { x: 3, y: 3 },
    ],
    sample: [7, 5],
  },
];

const FIT = [
  {
    title: 'おなじ かたちの ほしを はめよう',
    whale: 'astra',
    slots: [
      { x: 0.38, y: 0.48, shape: 'star4' },
      { x: 0.58, y: 0.42, shape: 'moon' },
    ],
    pieces: ['moon', 'star4'],
    sample: [1, 0],
  },
  {
    title: 'ほしの かけらを 3つ はめよう',
    whale: 'astra',
    slots: [
      { x: 0.34, y: 0.52, shape: 'star4' },
      { x: 0.5, y: 0.4, shape: 'moon' },
      { x: 0.64, y: 0.46, shape: 'diamond' },
    ],
    pieces: ['diamond', 'star4', 'moon'],
    sample: [1, 2, 0],
  },
  {
    title: 'アストラの せなかに 4つ はめよう',
    whale: 'astra',
    slots: [
      { x: 0.31, y: 0.52, shape: 'star5' },
      { x: 0.44, y: 0.42, shape: 'moon' },
      { x: 0.56, y: 0.46, shape: 'drop' },
      { x: 0.67, y: 0.38, shape: 'diamond' },
    ],
    pieces: ['drop', 'diamond', 'star5', 'moon'],
    sample: [2, 3, 0, 1],
  },
  {
    title: 'よく みて おなじ ほしを はめよう',
    whale: 'astra',
    slots: [
      { x: 0.28, y: 0.54, shape: 'star4' },
      { x: 0.39, y: 0.44, shape: 'star5' },
      { x: 0.5, y: 0.48, shape: 'diamond' },
      { x: 0.6, y: 0.38, shape: 'hex' },
      { x: 0.7, y: 0.46, shape: 'drop' },
    ],
    pieces: ['hex', 'star4', 'drop', 'star5', 'diamond'],
    sample: [1, 3, 4, 0, 2],
  },
  {
    title: '6つの ほしを ぜんぶ もどそう',
    whale: 'astra',
    slots: [
      { x: 0.27, y: 0.54, shape: 'star4' },
      { x: 0.36, y: 0.44, shape: 'star5' },
      { x: 0.45, y: 0.48, shape: 'star6' },
      { x: 0.54, y: 0.37, shape: 'diamond' },
      { x: 0.63, y: 0.44, shape: 'hex' },
      { x: 0.71, y: 0.35, shape: 'tri' },
    ],
    pieces: ['tri', 'star6', 'star4', 'hex', 'star5', 'diamond'],
    sample: [2, 4, 1, 5, 3, 0],
  },
];

const FIREFLY = [
  { title: 'ほたるが ひかった じゅんに さわろう', trees: 3, seq: [0, 2] },
  { title: 'ほたるの じゅんばんを おぼえよう', trees: 3, seq: [1, 0, 2] },
  { title: '4ほんの き、ひかった じゅんに！', trees: 4, seq: [2, 0, 3] },
  { title: '4かい ひかるよ、よく みてね', trees: 4, seq: [0, 3, 1, 2] },
  { title: 'もりの ほたるを ぜんぶ よぼう', trees: 5, seq: [2, 0, 4, 1, 3] },
];

const SORT = [
  { title: 'ちいさい じゅんに ならべよう', sizes: [78, 36, 56], sample: [1, 2, 0] },
  { title: 'きのこを ちいさい じゅんに！', sizes: [64, 86, 40], sample: [2, 0, 1] },
  { title: '4ほん ならべて かいだんに しよう', sizes: [72, 34, 90, 52], sample: [1, 3, 0, 2] },
  { title: '5ほん ならべよう', sizes: [68, 32, 88, 50, 78], sample: [1, 3, 0, 4, 2] },
  { title: 'よく くらべて ちいさい じゅんに！', sizes: [62, 54, 70, 46, 58], sample: [3, 1, 4, 0, 2] },
];

const SHELLS = [
  { title: 'おなじ おとの かいを 2つ みつけよう', groups: [0, 1, 0], pairs: 1, sample: [0, 2] },
  { title: 'おなじ おとの ペアを 2くみ！', groups: [0, 1, 1, 0], pairs: 2, sample: [0, 3, 1, 2] },
  { title: 'ゆれかたや ひかりも ヒントだよ', groups: [2, 0, 2, 0], pairs: 2, sample: [0, 2, 1, 3] },
  { title: '6つの かいから 3くみ みつけよう', groups: [0, 1, 2, 1, 2, 0], pairs: 3, sample: [0, 5, 1, 3, 2, 4] },
  { title: 'いりえの かいを ぜんぶ ひらかせよう', groups: [2, 0, 1, 2, 1, 0], pairs: 3, sample: [0, 3, 1, 5, 2, 4] },
];

const PIPE = [
  {
    title: 'いしを まわして みずを つなごう',
    w: 3,
    h: 1,
    src: { x: 0, y: 0, dir: 3 },
    dst: { x: 2, y: 0, dir: 1 },
    cells: [
      { kind: 'I', init: 0 },
      { kind: 'I', init: 1 },
      { kind: 'I', init: 0 },
    ],
    sample: [1, 1, 1],
  },
  {
    title: 'まがりかどを つなごう',
    w: 2,
    h: 2,
    src: { x: 0, y: 0, dir: 3 },
    dst: { x: 1, y: 1, dir: 1 },
    cells: [
      { kind: 'I', init: 0 },
      { kind: 'L', init: 0 },
      { kind: 'L', init: 1 },
      { kind: 'L', init: 2 },
    ],
    sample: [1, 2, 1, 0],
  },
  {
    title: 'みずの みちを たきまで つなごう',
    w: 3,
    h: 2,
    src: { x: 0, y: 0, dir: 3 },
    dst: { x: 2, y: 1, dir: 1 },
    cells: [
      { kind: 'L', init: 0 },
      { kind: 'L', init: 0 },
      { kind: 'L', init: 0 },
      { kind: 'L', init: 2 },
      { kind: 'L', init: 1 },
      { kind: 'L', init: 2 },
    ],
    sample: [2, 1, 2, 0, 3, 0],
  },
  {
    title: 'うごかない いしを つかって つなごう',
    w: 3,
    h: 3,
    src: { x: 0, y: 0, dir: 3 },
    dst: { x: 2, y: 2, dir: 1 },
    cells: [
      { kind: 'I', init: 0 },
      { kind: 'I', init: 1, lock: true },
      { kind: 'L', init: 0 },
      { kind: 'L', init: 1 },
      { kind: 'X', init: 0, lock: true },
      { kind: 'I', init: 1 },
      { kind: 'L', init: 0 },
      { kind: 'T', init: 2 },
      { kind: 'L', init: 2 },
    ],
    sample: [1, 1, 2, 1, 0, 0, 0, 2, 0],
  },
  {
    title: 'いわを まわって にじの たきを ながそう',
    w: 3,
    h: 3,
    src: { x: 0, y: 1, dir: 3 },
    dst: { x: 2, y: 1, dir: 1 },
    cells: [
      { kind: 'L', init: 0 },
      { kind: 'X', init: 0, lock: true },
      { kind: 'L', init: 0 },
      { kind: 'L', init: 0 },
      { kind: 'X', init: 0, lock: true },
      { kind: 'L', init: 3 },
      { kind: 'L', init: 2 },
      { kind: 'I', init: 0 },
      { kind: 'L', init: 0 },
    ],
    sample: [0, 0, 0, 2, 0, 1, 0, 1, 3],
  },
];

const MOON = [
  {
    title: 'つきに ぴったり あう かけらを いれよう',
    slots: ['arc'],
    pieces: ['zig', 'arc'],
    sample: [1],
  },
  {
    title: '3つから ぴったりを えらぼう',
    slots: ['wave'],
    pieces: ['arc', 'wave', 'zig'],
    sample: [1],
  },
  {
    title: 'かたちを よく みて いれよう',
    slots: ['starCut'],
    pieces: ['wave', 'arch', 'zig', 'starCut'],
    sample: [3],
  },
  {
    title: '2かしょに かけらを いれよう',
    slots: ['arc', 'zig'],
    pieces: ['zig', 'wave', 'arc'],
    sample: [2, 0],
  },
  {
    title: 'まんげつに もどそう！',
    slots: ['starCut', 'wave'],
    pieces: ['arch', 'wave', 'zig', 'starCut'],
    sample: [3, 1],
  },
];

const CONSTELLATION = [
  {
    title: 'みほんと おなじに つなごう',
    pts: [
      [0.22, 0.72],
      [0.5, 0.25],
      [0.78, 0.72],
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    title: '4つの ほしを おなじ かたちに！',
    pts: [
      [0.18, 0.65],
      [0.4, 0.28],
      [0.62, 0.68],
      [0.82, 0.3],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  {
    title: 'ひしゃくの かたちに つなごう',
    pts: [
      [0.16, 0.42],
      [0.36, 0.36],
      [0.54, 0.46],
      [0.62, 0.74],
      [0.84, 0.66],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    title: 'つかわない ほしも まざってるよ',
    pts: [
      [0.24, 0.74],
      [0.24, 0.42],
      [0.5, 0.22],
      [0.76, 0.42],
      [0.76, 0.74],
      [0.5, 0.62],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 4],
    ],
  },
  {
    title: 'よく みて せいざを かんせい させよう',
    pts: [
      [0.18, 0.56],
      [0.38, 0.3],
      [0.64, 0.34],
      [0.82, 0.58],
      [0.54, 0.72],
      [0.24, 0.22],
      [0.84, 0.24],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ],
  },
];

const CRYSTAL = [
  {
    title: 'すいしょうを まわして ほしへ とどけよう',
    w: 5,
    h: 4,
    src: { x: 0, y: 1, dir: 1 },
    mirrors: [{ x: 3, y: 1, kind: 'slash', init: 0 }],
    targets: [{ x: 3, y: 3 }],
    rocks: [],
    sample: [1],
  },
  {
    title: '2つの すいしょうで はねかえそう',
    w: 5,
    h: 4,
    src: { x: 0, y: 0, dir: 1 },
    mirrors: [
      { x: 2, y: 0, kind: 'slash', init: 0 },
      { x: 2, y: 3, kind: 'slash', init: 0 },
    ],
    targets: [{ x: 4, y: 3 }],
    rocks: [],
    sample: [1, 1],
  },
  {
    title: '3つの すいしょうを つなごう',
    w: 5,
    h: 4,
    src: { x: 0, y: 3, dir: 1 },
    mirrors: [
      { x: 1, y: 3, kind: 'slash', init: 1 },
      { x: 1, y: 0, kind: 'slash', init: 1 },
      { x: 4, y: 0, kind: 'slash', init: 0 },
    ],
    targets: [{ x: 4, y: 3 }],
    rocks: [],
    sample: [0, 0, 1],
  },
  {
    title: 'いわを よけて ひかりを とどけよう',
    w: 5,
    h: 4,
    src: { x: 0, y: 1, dir: 1 },
    mirrors: [
      { x: 1, y: 1, kind: 'slash', init: 0 },
      { x: 1, y: 3, kind: 'slash', init: 0 },
      { x: 4, y: 3, kind: 'slash', init: 1 },
    ],
    targets: [{ x: 4, y: 1 }],
    rocks: [{ x: 3, y: 1 }],
    sample: [1, 1, 0],
  },
  {
    title: 'ひかりを わけて 2つの ほしへ！',
    w: 5,
    h: 4,
    src: { x: 0, y: 2, dir: 1 },
    mirrors: [
      { x: 2, y: 2, kind: 'split', init: 1 },
      { x: 2, y: 0, kind: 'slash', init: 1 },
      { x: 2, y: 3, kind: 'slash', init: 0 },
    ],
    targets: [
      { x: 4, y: 0 },
      { x: 4, y: 3 },
    ],
    rocks: [{ x: 4, y: 2 }],
    sample: [0, 0, 1],
  },
];

const CLOUD_PUZZLES = [
  {
    type: 'lighthouse',
    title: 'くもの うみで ふねを てらそう',
    w: 6,
    h: 5,
    lamps: [
      { x: 0, y: 0, init: 0 },
      { x: 4, y: 0, init: 2 },
    ],
    ships: [
      { x: 2, y: 2, need: 2 },
      { x: 3, y: 1, need: 1 },
    ],
    rocks: [
      { x: 2, y: 0 },
      { x: 4, y: 2 },
    ],
    sample: [1, 3],
  },
  {
    type: 'firefly',
    title: 'くもの ほたるを じゅんに さわろう',
    trees: 5,
    seq: [4, 1, 3, 0],
  },
  {
    type: 'pipe',
    title: 'くもの いしで みずを つなごう',
    w: 3,
    h: 3,
    src: { x: 1, y: 0, dir: 0 },
    dst: { x: 1, y: 2, dir: 2 },
    cells: [
      { kind: 'L', init: 0 },
      { kind: 'T', init: 0 },
      { kind: 'L', init: 0 },
      { kind: 'I', init: 1 },
      { kind: 'X', init: 0, lock: true },
      { kind: 'I', init: 1 },
      { kind: 'L', init: 2 },
      { kind: 'T', init: 0 },
      { kind: 'L', init: 2 },
    ],
    sample: [1, 3, 0, 0, 0, 1, 0, 1, 2],
  },
  {
    type: 'crystal',
    title: 'くもの すいしょうで ほしを ひからせよう',
    w: 5,
    h: 4,
    src: { x: 0, y: 0, dir: 2 },
    mirrors: [
      { x: 0, y: 3, kind: 'slash', init: 0 },
      { x: 3, y: 3, kind: 'slash', init: 1 },
      { x: 3, y: 1, kind: 'slash', init: 1 },
    ],
    targets: [{ x: 4, y: 1 }],
    rocks: [{ x: 2, y: 1 }],
    sample: [1, 0, 0],
  },
  {
    type: 'fit',
    title: 'くろい くじらにも ほしを わけてあげよう',
    whale: 'shadow',
    slots: [
      { x: 0.3, y: 0.5, shape: 'star5' },
      { x: 0.42, y: 0.4, shape: 'moon' },
      { x: 0.53, y: 0.48, shape: 'star4' },
      { x: 0.63, y: 0.38, shape: 'heart' },
      { x: 0.72, y: 0.47, shape: 'star6' },
    ],
    pieces: ['heart', 'star4', 'star6', 'star5', 'moon'],
    sample: [3, 4, 1, 0, 2],
  },
];

export function puzzle(s) {
  if (!s) return null;
  if (s.kind === 'sky') {
    return {
      type: 'sky',
      title: 'ひかる ほしを つなごう',
      choices: ['⭐', '⭐', '⭐'],
      answers: [2, 0, 1],
      init: [],
      sample: [2, 0, 1],
    };
  }
  if (s.kind !== 'puzzle') return null;
  const q = s.k - 4;
  if (q < 0 || q > 4) return null;
  switch (s.z) {
    case 0:
      return { type: 'lighthouse', ...LIGHTHOUSE[q], init: LIGHTHOUSE[q].lamps.map((l) => l.init) };
    case 1:
      return { type: 'fit', ...FIT[q], init: FIT[q].slots.map(() => -1) };
    case 2:
      return { type: 'firefly', ...FIREFLY[q], init: [], sample: FIREFLY[q].seq };
    case 3:
      return { type: 'sort', ...SORT[q], init: SORT[q].sizes.map((_, i) => i) };
    case 4:
      return { type: 'shells', ...SHELLS[q], init: [] };
    case 5:
      return { type: 'pipe', ...PIPE[q], init: PIPE[q].cells.map((c) => c.init) };
    case 6:
      return { type: 'moon', ...MOON[q], init: MOON[q].slots.map(() => -1) };
    case 7: {
      const c = CONSTELLATION[q];
      return { type: 'constellation', ...c, init: [], sample: c.edges.flat() };
    }
    case 8:
      return { type: 'crystal', ...CRYSTAL[q], init: CRYSTAL[q].mirrors.map((m) => m.init) };
    case 9: {
      const p = CLOUD_PUZZLES[q];
      if (p.type === 'lighthouse') return { ...p, init: p.lamps.map((l) => l.init) };
      if (p.type === 'firefly') return { ...p, init: [], sample: p.seq };
      if (p.type === 'pipe') return { ...p, init: p.cells.map((c) => c.init) };
      if (p.type === 'crystal') return { ...p, init: p.mirrors.map((m) => m.init) };
      if (p.type === 'fit') return { ...p, init: p.slots.map(() => -1) };
      return null;
    }
    default:
      return null;
  }
}

export function solved(s, answer) {
  const p = puzzle(s);
  if (!p) return true;
  if (!Array.isArray(answer)) return false;
  if (!answer.every((v) => Number.isInteger(v))) return false;

  switch (p.type) {
    case 'sky':
      return answer.length === p.answers.length && p.answers.every((v, i) => answer[i] === v);
    case 'lighthouse':
      if (answer.length !== p.lamps.length) return false;
      if (!answer.every((d) => d >= 0 && d < 8)) return false;
      return traceLighthouse(p, answer).ok;
    case 'fit': {
      if (answer.length !== p.slots.length) return false;
      const used = new Set();
      for (let i = 0; i < p.slots.length; i++) {
        const idx = answer[i];
        if (idx < 0 || idx >= p.pieces.length || used.has(idx)) return false;
        used.add(idx);
        if (p.pieces[idx] !== p.slots[i].shape) return false;
      }
      return true;
    }
    case 'firefly':
      return answer.length === p.seq.length && p.seq.every((v, i) => answer[i] === v);
    case 'sort': {
      const n = p.sizes.length;
      if (answer.length !== n) return false;
      const used = new Set();
      for (let i = 0; i < n; i++) {
        const idx = answer[i];
        if (idx < 0 || idx >= n || used.has(idx)) return false;
        used.add(idx);
        if (i > 0 && p.sizes[answer[i - 1]] >= p.sizes[idx]) return false;
      }
      return true;
    }
    case 'shells': {
      if (answer.length !== p.pairs * 2) return false;
      const used = new Set();
      for (let i = 0; i < answer.length; i += 2) {
        const a = answer[i],
          b = answer[i + 1];
        if (a < 0 || a >= p.groups.length || b < 0 || b >= p.groups.length || a === b) return false;
        if (used.has(a) || used.has(b)) return false;
        if (p.groups[a] !== p.groups[b]) return false;
        used.add(a);
        used.add(b);
      }
      return true;
    }
    case 'pipe':
      if (answer.length !== p.cells.length) return false;
      for (let i = 0; i < p.cells.length; i++) {
        if (answer[i] < 0 || answer[i] >= 4) return false;
        if (p.cells[i].lock && answer[i] !== p.cells[i].init) return false;
      }
      return tracePipe(p, answer).ok;
    case 'moon': {
      if (answer.length !== p.slots.length) return false;
      const used = new Set();
      for (let i = 0; i < p.slots.length; i++) {
        const idx = answer[i];
        if (idx < 0 || idx >= p.pieces.length || used.has(idx)) return false;
        used.add(idx);
        if (p.pieces[idx] !== p.slots[i]) return false;
      }
      return true;
    }
    case 'constellation': {
      if (answer.length !== p.edges.length * 2) return false;
      const norm = (u, v) => (u < v ? `${u}-${v}` : `${v}-${u}`);
      const want = new Set(p.edges.map(([u, v]) => norm(u, v)));
      const got = new Set();
      for (let i = 0; i < answer.length; i += 2) {
        const u = answer[i],
          v = answer[i + 1];
        if (u < 0 || u >= p.pts.length || v < 0 || v >= p.pts.length || u === v) return false;
        const k = norm(u, v);
        if (!want.has(k) || got.has(k)) return false;
        got.add(k);
      }
      return got.size === want.size;
    }
    case 'crystal':
      if (answer.length !== p.mirrors.length) return false;
      if (!answer.every((r) => r === 0 || r === 1)) return false;
      return traceCrystal(p, answer).ok;
    default:
      return false;
  }
}
