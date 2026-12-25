// 同じ島の全員が使う地形・星番号・50問のパズルと10の星座、答え合わせ。保存済みの星番号は並べ替えない。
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
  [80, 'きみの せいざも つくれるよ！'],
  [100, 'おかえり、ほしぞら！ ありがとう！'],
];

// アストラの体の6つの大きな星が灯る節目
export const MILESTONES = [3, 8, 15, 25, 40, 60];
export const stage = (n) => steps.findLastIndex(([k]) => n >= k);
// 「さがす」が案内する順。くもの にわ(9)は60個で開くので、6つの場所を終えるとちょうど着く
export const ORDER = [1, 2, 3, 0, 4, 5, 9, 8, 7, 6];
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
// 描画・経路探索・サーバーの移動判定で同じマスを使う。
const GROUND = 1, STREAM = 2, LAKE = 4, BRIDGE = 8, CLIFF = 16;
// 左端、右端、上端、高さ、石段の列。段をずらして山裾と海岸の丘を作る。
export const terraces = [
  [22, 32, 45, 1, [27]], [33, 39, 44, 2, [37, 38]], [42, 55, 44, 1, [49]],
  [23, 31, 56, 2, [27]], [32, 42, 55, 2, [37, 38]],
  [68, 78, 49, 1, [72]], [79, 88, 50, 2, [84, 85]], [89, 103, 49, 1, [95]],
  [112, 123, 55, 2, [118]], [124, 135, 56, 2, [130, 131]], [136, 145, 55, 2, [141]],
  [122, 138, 74, 2, [124, 137]],
  [25, 35, 95, 1, [29]], [36, 48, 96, 2, [38, 39, 46]], [49, 55, 95, 1, [52]],
  [73, 78, 98, 1, [76]], [79, 90, 99, 1, [83, 84]], [91, 101, 98, 1, [96]],
  [112, 124, 96, 2, [118]], [125, 134, 95, 2, [129, 130]], [135, 141, 96, 1, [139]],
];
const tiles = new Uint8Array(W * H);
function tileAt(x, y) {
  x = Math.round(x);
  y = Math.round(y);
  return x >= 0 && x < W && y >= 0 && y < H ? tiles[y * W + x] : 0;
}
export const river = (x, y) => !!(tileAt(x, y) & STREAM);
export const bridge = (x, y) => !!(tileAt(x, y) & BRIDGE);
export const water = (x, y) => !!(tileAt(x, y) & LAKE);
export const land = (x, y) => !!(tileAt(x, y) & GROUND);
export const dock = (x, y) => Math.abs(x - 84) <= 1 && y >= 130 && y <= 138;
export function pass(x, y, n) {
  const t = tileAt(x, y);
  return dock(x, y) || (!!(t & GROUND) && (y < 25 ? n >= 60 : !(t & (STREAM | LAKE | CLIFF)) || !!(t & BRIDGE)));
}

function buildIsland() {
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const inside = (cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
      if (y < 25) {
        if (inside(84, 12, 23, 11)) tiles[i] = GROUND;
        continue;
      }
      const coast = 1 + 0.18 * Math.sin(x * 0.18) * Math.cos(y * 0.18)
        + 0.11 * Math.cos(x * 0.31 + y * 0.2) + 0.08 * Math.sin(y * 0.48);
      if (((x - 84) / 79) ** 4 + ((y - 79) / 54) ** 4 >= coast) continue;
      // 森の岬、山あいの湾、貝殻の入り江と南の河口
      if (inside(4, 61, 18, 9) || inside(8, 101, 12, 13) || inside(55, 24, 11, 9)
        || inside(163, 60, 16, 10) || inside(161, 98, 17, 9) || inside(147, 132, 11, 13)
        || inside(60, 136, 11, 11) || inside(109, 135, 9, 9)) continue;
      tiles[i] = GROUND;
      if (inside(83, 79, 10.4, 6.55) || inside(89, 77, 5, 4) || inside(78, 81, 6, 4))
        tiles[i] |= LAKE;
    }
  }

  // 月の山の湧き水 → 虹の滝 → 星の湖 → なぎさ。各点の3番目は川幅の半分。
  const course = [
    [40, 42, 1.2], [41, 50, 1.2], [45, 55, 1.5], [54, 57, 1.6],
    [62, 53, 1.4], [69, 54, 1.5], [77, 59, 1.8], [86, 59, 1.7],
    [96, 56, 1.6], [105, 57, 2], [113, 62, 1.6], [124, 62, 1.8],
    [132, 65, 1.5], [132, 71, 1.25], [131, 74, 1.6], [130, 76.5, 1.9], [125, 77.7, 1.35], [121, 77.5, 1.35],
    [115, 75, 1.7], [106, 73, 1.8], [101, 74, 1.6], [95, 78, 1.8],
    [91, 79, 2], [76, 79, 2], [68, 79, 1.8], [63, 83, 1.6],
    [62, 90, 2], [67, 96, 2.2], [66, 100, 1.9], [61, 106, 1.8],
    [63, 114, 2], [63, 119, 2.4], [59, 126, 3.6], [59, 131, 5],
  ];
  for (let i = 1; i < course.length; i++) {
    const [a, b, r] = course[i - 1], [c, d, end] = course[i];
    const steps = Math.ceil(Math.hypot(c - a, d - b) * 4);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, cx = a + (c - a) * t, cy = b + (d - b) * t, radius = r + (end - r) * t;
      for (let y = Math.ceil(cy - radius); y <= cy + radius; y++)
        for (let x = Math.ceil(cx - radius); x <= cx + radius; x++) {
          const k = y * W + x;
          if (tiles[k] === GROUND && (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) tiles[k] |= STREAM;
        }
    }
  }
  for (const [left, right, top, height, stairs] of terraces)
    for (let y = top; y < top + height; y++)
      for (let x = left; x <= right; x++)
        if (!stairs.includes(x) && !river(x, y)) tiles[y * W + x] |= CLIFF;

  // 滝つぼの左右に張り出す岩。描画の下に歩き込ませない。
  for (let y = 76; y <= 78; y++)
    for (let x = 126; x <= 134; x++)
      if (!river(x, y)) tiles[y * W + x] |= CLIFF;

  // 橋は両岸まで届くよう、渡る方向ごとに範囲を指定。
  for (const [cx, cy, rx, ry] of [
    [54, 57, 1, 2], [85, 59, 1, 2], [118, 62, 1, 2], [132, 68, 3, 1],
    [124, 78, 0, 2], [111, 74, 1, 2], [69, 79, 1, 2], [65, 94, 4, 1], [63, 115, 4, 1],
  ]) {
    for (let y = cy - ry; y <= cy + ry; y++)
      for (let x = cx - rx; x <= cx + rx; x++)
        tiles[y * W + x] |= BRIDGE;
  }
}
buildIsland();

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
    const kind = k < 4 ? 'world' : k < 9 ? 'puzzle' : 'sky';
    const icon = k < 4 ? '⭐' : k < 9 ? puzzleIcons[z.i] : '✨';
    return { x, y, id: z.i * 10 + k, z: z.i, k, kind, icon, need: z.i === 9 ? 60 : 0 };
  }),
);

export const gate = (z) => ({ x: z.x, y: z.y + (z.i === 1 ? 8 : 0) });

// 画面とサーバーで共通の開放判定（k=5..8 のパズルと k=9 の星座は、1つ前の番号が解決済みであること）
export function canOpen(s, found, count) {
  if (!s || found?.[s.id] || s.need > count) return false;
  if (s.k >= 5 && !found?.[s.id - 1]) return false;
  return true;
}

// 「さがす」の行き先。いまの場所を終えてから次へ行き、パズルの次は なるべく べつの星さがしにする
export function nextStar(me, area, found, count, last) {
  const open = stars.filter((s) => canOpen(s, found, count));
  const here = (z) => open.some((s) => s.z === z);
  const z =
    count < 3 && here(1) ? 1 : here(area) ? area : count >= 60 && !found[98] && here(9) ? 9 : ORDER.find(here);
  const cost = (s) =>
    Math.hypot(s.x - me.x, s.y - me.y) + (last && (s.kind === 'puzzle') === (last === 'puzzle') ? 14 : 0);
  return open.filter((s) => s.z === z).sort((a, b) => cost(a) - cost(b))[0];
}

// 近い地面を選んで、川・湖の向こうには橋や岸を回る道を返す。
// avoid=[{x,y,r}] を渡すと、そこに近づかない道だけを使う（行き止まりなら いちばん近い所まで）。
export function route(from, to, n, avoid = []) {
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
      if (avoid.length && u !== b && avoid.some((q) => Math.hypot(u % W - q.x, Math.floor(u / W) - q.y) < q.r)) continue;
      prev[u] = v;
      queue.push(u);
    }
  }
  const path = [];
  for (let j = closest; j !== a; j = prev[j]) path.push({ x: j % W, y: Math.floor(j / W) });
  return path.reverse();
}

// 道の途中もプレイヤーと同じ経路探索を通す。岸から離した中継点を置く。
export function islandTrails() {
  return [
    [[38,42],[38,40],[55,40],[69,40],[69,42],[84,42],[101,42],[101,44],[115,44],[115,42],[130,42]],
    [[38,42],[38,56],[38,79],[38,97],[38,115]],
    [[84,42],[85,51],[85,59],[85,70],[84,70]],
    [[130,42],[130,58],[136,58],[136,68],[137,68],[137,77],[137,80],[130,80],[130,79]],
    [[38,79],[56,79],[58,76],[69,76],[69,82],[72,82]],
    [[84,70],[76,70],[76,72],[69,72],[69,82],[72,82],[72,85],[76,85],[76,87],[84,87],
      [92,87],[92,84],[96,84],[96,81],[111,81],[111,71],[96,71],[96,72],[92,72],[92,70],[84,70]],
    [[111,81],[111,80],[124,80],[130,80]],
    [[124,80],[124,72]], [[129,68],[137,68]],
    [[84,87],[84,100],[84,115],[84,130]], [[130,79],[130,96],[130,115]],
    [[38,115],[63,115],[84,115],[102,115],[102,117],[117,117],[117,115],[130,115]],
  ].map(([first, ...points]) => {
    const path = [{ x: first[0], y: first[1] }];
    for (const [x, y] of points) path.push(...route(path.at(-1), { x, y }, 0));
    return path;
  });
}

// --- 場所ごとのパズル定義（50問）＋ 答え合わせ solved() ---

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
  const { w, h, src, dsts, cells } = p;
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
  const out = dsts.map((d) => wet.has(d.y * w + d.x) && Boolean(masks[d.y * w + d.x] & (1 << d.dir)));
  return { wet, masks, out, ok: out.every(Boolean) };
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

// 場所ごとの5問。同じ場所では、同じお題を続けない（1問目で場所の仕掛けに出会い、5問目で使いこなす）
const EPISODES = [
  // なぎさ
  [
    {
      type: 'lighthouse',
      // 右下の灯台から左上の船は、まんなかの岩で見えない。近いほうの船を先に選ぶと行きづまる
      title: 'いわが じゃま！ どっちが どっちを てらす？',
      w: 6,
      h: 5,
      lamps: [
        { x: 4, y: 4, init: 2 },
        { x: 0, y: 2, init: 2 },
      ],
      ships: [
        { x: 1, y: 1, need: 1 },
        { x: 0, y: 4, need: 1 },
      ],
      rocks: [{ x: 2, y: 2 }],
      sample: [4, 7],
    },
    {
      type: 'signal',
      title: 'くるまに きを つけて 3つの みちを わたろう',
      lanes: 3,
    },
    {
      type: 'lighthouse',
      title: '×2の ふねは 2つの ひかりで てらそう',
      w: 6,
      h: 5,
      lamps: [
        { x: 0, y: 4, init: 4 },
        { x: 5, y: 3, init: 2 },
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
    {
      type: 'room',
      title: 'トイレの だいじけん',
      who: '🐢',
      start: 'かめさん「もれちゃう！ トイレは ここ？」',
      objs: [
        { e: '🚪', n: 'ドア', x: 44, y: 150 },
        { e: '🚿', n: 'てあらい', x: 116, y: 84 },
        { e: '🫧', n: 'せっけん', x: 52, y: 66 },
        { e: '🚽', n: 'トイレ', x: 214, y: 160 },
        { e: '💧', n: 'ながす レバー', x: 282, y: 96 },
        { e: '🧺', n: 'たな', x: 364, y: 84 },
        { e: '🧻', n: 'トイレットペーパー', x: 364, y: 160, on: 'shelf', off: 'wipe' },
      ],
      acts: [
        { o: 0, need: [], set: 'knock', say: 'コンコン。「はいってまーす」 あれ、だれか いるみたい' },
        { o: 0, need: ['knock'], set: 'in', say: 'もういちど コンコン。「おまたせ、どうぞ」' },
        { o: 3, need: ['in'], set: 'sit', say: 'ふぅ、まにあった！ …あれ？ かみが ない！' },
        { o: 5, need: ['sit'], set: 'shelf', say: 'たなの なかに あたらしい かみが あったよ' },
        { o: 6, need: ['shelf'], set: 'wipe', say: 'くるくる。まえから うしろへ ふけたよ' },
        { o: 4, need: ['wipe'], set: 'flush', say: 'じゃーーっ！ きれいに ながれたよ' },
        { o: 2, need: ['flush'], set: 'soap', say: 'せっけんで あわあわ。ゆびの あいだも' },
        { o: 1, need: ['soap'], set: 'rinse', say: 'みずで あわを ながして、ぴかぴか！' },
        { o: 0, need: ['rinse'], set: 'out', say: 'ドアを あけて「つぎの かた、どうぞ」' },
      ],
      no: {
        0: 'まだ でられないよ。わすれている ことは ない？',
        1: 'せっけんを つけてから あらおう',
        2: 'てを あらうのは さいごだよ',
        3: 'ノックを してから はいろう',
        4: 'まだ ながせないよ',
        5: 'いまは つかわないよ',
        6: 'いまは つかわないよ',
      },
    },
    {
      type: 'lighthouse',
      // 1つずつ「一番たくさん当たる向き」にしても解けない
      title: '3つの とうだいで ぜんぶ たすけよう',
      w: 6,
      h: 5,
      lamps: [
        { x: 0, y: 1, init: 6 },
        { x: 3, y: 1, init: 2 },
        { x: 3, y: 3, init: 2 },
      ],
      ships: [
        { x: 1, y: 1, need: 2 },
        { x: 3, y: 4, need: 1 },
        { x: 0, y: 0, need: 1 },
        { x: 2, y: 2, need: 1 },
      ],
      rocks: [
        { x: 3, y: 2 },
        { x: 1, y: 0 },
      ],
      sample: [1, 4, 5],
    },
  ],
  // ほしの みずうみ
  [
    {
      type: 'pack',
      title: 'せなかの あなを かけらで うめよう',
      theme: 'astra',
      rows: ['.###.', '#####', '.##..'],
      pieces: [
        [[0, 0], [1, 0], [1, 1]],
        [[0, 0], [1, 0], [1, 1], [1, 2]],
        [[0, 0], [0, 1], [1, 1]],
      ],
      sample: [0, 1, 1, 0, 3, 0],
    },
    {
      type: 'room',
      title: 'ラッコの あさの したく',
      who: '🦦',
      start: 'ラッコ「むにゃ… もう あさ？ でかける じかんだ！」',
      objs: [
        { e: '🔔', n: 'めざまし', x: 54, y: 70 },
        { e: '🛏', n: 'ふとん', x: 150, y: 164 },
        { e: '👕', n: 'ふく', x: 238, y: 176, on: 'bed', off: 'wear' },
        { e: '🍞', n: 'あさごはん', x: 238, y: 80 },
        { e: '🪥', n: 'はブラシ', x: 146, y: 70 },
        { e: '🎒', n: 'かばん', x: 316, y: 176 },
        { e: '📦', n: 'おもちゃばこ', x: 54, y: 170 },
        { e: '👟', n: 'くつ', x: 318, y: 80, on: 'shoe', off: 'shoes' },
        { e: '🚪', n: 'げんかん', x: 378, y: 130 },
      ],
      acts: [
        { o: 0, need: [], set: 'up', say: 'ジリリリ… とめたよ。おきなくちゃ' },
        { o: 1, need: ['up'], set: 'bed', say: 'ふとんを たたんだら、したから ふくが でてきた！' },
        { o: 2, need: ['bed'], set: 'wear', say: 'ボタンを ひとつずつ とめて、きがえたよ' },
        { o: 3, need: ['wear'], set: 'eat', say: 'もぐもぐ。くちの まわりが パンくずだらけ' },
        { o: 4, need: ['eat'], set: 'brush', say: 'しゃかしゃか。はも くちも ぴかぴか' },
        { o: 5, need: ['brush'], set: 'bag', say: 'かばんは もった！ …あれ？ くつが ない！' },
        { o: 6, need: ['bag'], set: 'shoe', say: 'おもちゃばこの なかに くつが かくれてた！' },
        { o: 7, need: ['shoe'], set: 'shoes', say: 'みぎ、ひだり。ちゃんと はけたよ' },
        { o: 8, need: ['shoes'], set: 'out', say: 'いってきまーす！' },
      ],
      no: {
        0: 'もう とめたよ',
        1: 'まず めざましを とめよう',
        3: 'きがえてから たべよう',
        4: 'はみがきは ごはんの あとが いいね',
        5: 'まだ したくが のこってるよ',
        6: 'いまは あそばないよ',
        8: 'まだ でかけられないよ。なにが たりない？',
      },
    },
    {
      type: 'bins',
      title: 'みんな すきな ものを 2つずつ',
      items: ['🐟', '🍓', '🥕', '🐟', '🐚', '🍓'],
      need: 2,
      bins: [
        { e: '🦦', t: 'ラッコ', ok: ['🐟', '🐚'] },
        { e: '🐢', t: 'かめ', ok: ['🐟', '🍓'] },
        { e: '🐇', t: 'うさぎ', ok: ['🥕', '🍓'] },
      ],
    },
    {
      type: 'cross',
      title: 'えを みて もじを いれよう',
      cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [2, 3]],
      ans: ['ほ', 'し', 'か', 'め', 'だ', 'か'],
      words: [
        { e: '🌟', at: [0, 1] },
        { e: '🦌', at: [1, 2] },
        { e: '🐢', at: [2, 3] },
        { e: '🐟', at: [3, 4, 5] },
      ],
      tiles: ['か', 'め', 'す', 'ほ', 'だ', 'し', 'き', 'か'],
    },
    {
      type: 'pack',
      title: '5つの かけらを ぴったり はめよう',
      theme: 'astra',
      rows: ['..###.', '.#####', '######', '.###..'],
      pieces: [
        [[1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [1, 1], [2, 1]],
        [[0, 0], [1, 0], [1, 1]],
        [[0, 0], [1, 0], [2, 0], [1, 1]],
        [[0, 0], [1, 0], [0, 1]],
      ],
      sample: [1, 0, 0, 2, 4, 1, 2, 2, 3, 0],
    },
  ],
  // ひかりの もり
  [
    {
      type: 'firefly',
      title: 'ひかった じゅんばんを おぼえよう',
      trees: 4,
      seq: [0, 3, 1, 2],
    },
    {
      type: 'clock',
      title: 'ふくろうの よていひょう',
      from: 12,
      half: false,
      steps: [
        { say: 'ふくろうは よる 7じに おきるよ', goal: 14 },
        { say: 'ごはんは おきてから 2じかん あと', goal: 18 },
        { say: 'おさんぽは ごはんの 3じかん あと', goal: 0 },
      ],
    },
    {
      type: 'bins',
      title: 'すてる まえに よく みて わけよう',
      items: ['🧸', '🍌', '🥫', '🍂', '📖', '🍾', '🎒', '🥚', '🔋'],
      need: 0,
      bins: [
        { e: '🔥', t: 'もえる', ok: ['🍌', '🍂', '🥚'] },
        { e: '🥫', t: 'かん・びん・でんち', ok: ['🥫', '🍾', '🔋'] },
        { e: '💗', t: 'まだ つかえる', ok: ['🧸', '📖', '🎒'] },
      ],
    },
    {
      type: 'chain',
      title: 'ぜんぶ つかって しりとりを つなごう',
      rule: 'さいごの もじから はじまる ことば',
      cards: [
        { e: '🦌', t: 'しか' },
        { e: '🍣', t: 'すし' },
        { e: '🐿️', t: 'りす' },
        { e: '🦀', t: 'かに' },
        { e: '🐦', t: 'からす' },
        { e: '🐔', t: 'にわとり' },
        { e: '🍉', t: 'すいか' },
      ],
      sample: [0, 3, 5, 2, 6, 4, 1],
    },
    {
      type: 'firefly',
      title: 'おなじ きが 2かい ひかる ことも あるよ',
      trees: 5,
      seq: [2, 0, 4, 1, 3, 1],
    },
  ],
  // きのこの たに
  [
    {
      type: 'hanoi',
      title: 'ちいさい きのこの うえに おおきい きのこは のらないよ',
      init: [0, 0, 0],
      goal: 2,
    },
    {
      type: 'bins',
      title: 'みんなに すきな ものを 3つずつ',
      items: ['🍎', '🌰', '🍓', '🐟', '🥕', '🍄', '🍎', '🌰', '🥕'],
      need: 3,
      bins: [
        { e: '🐿️', t: 'リス', ok: ['🌰', '🍄'] },
        { e: '🐻', t: 'くま', ok: ['🐟', '🍎', '🍄', '🌰'] },
        { e: '🐇', t: 'うさぎ', ok: ['🥕', '🍓', '🍎'] },
      ],
    },
    {
      type: 'room',
      title: 'きのこスープの レシピ',
      who: '🐿️',
      start: 'リス「おいしい スープを つくりたいな。どう やるんだっけ？」',
      objs: [
        { e: '📖', n: 'レシピ', x: 50, y: 74 },
        { e: '💧', n: 'みず', x: 124, y: 66 },
        { e: '🍲', n: 'なべ', x: 210, y: 120 },
        { e: '🔥', n: 'コンロの ひ', x: 210, y: 196 },
        { e: '🍄', n: 'きのこ', x: 50, y: 170 },
        { e: '🥕', n: 'にんじん', x: 118, y: 176 },
        { e: '🧅', n: 'たまねぎ', x: 300, y: 72 },
        { e: '🥄', n: 'おたま', x: 306, y: 172 },
        { e: '🥣', n: 'おさら', x: 374, y: 120 },
      ],
      acts: [
        { o: 0, need: [], set: 'read', say: '「みずを わかして、きのこ 2つ、にんじん 1つ。たまねぎは なし」' },
        { o: 1, need: ['read'], set: 'water', say: 'なべに みずを いれたよ' },
        { o: 3, need: ['water'], set: 'fire', say: 'ひを つけたら ぶくぶく わいてきた' },
        { o: 4, need: ['fire'], set: 'm1', say: 'きのこを ぽちゃん。いくつ いれるんだっけ？' },
        { o: 4, need: ['m1'], set: 'm2', say: 'きのこを もう ひとつ、ぽちゃん' },
        { o: 5, need: ['fire'], set: 'carrot', say: 'にんじんを ぽちゃん' },
        { o: 7, need: ['m2', 'carrot'], set: 'stir', say: 'ぐるぐる まぜたら いい におい！' },
        { o: 3, need: ['stir'], set: 'off', say: 'ひを けしたよ。これで あんぜん' },
        { o: 8, need: ['off'], set: 'out', say: 'ふーふー して いただきます！' },
      ],
      no: {
        0: 'もう いちど よむと「きのこ 2つ、にんじん 1つ」',
        1: 'まず レシピを みてみよう',
        2: 'なにから いれるのかな？',
        3: 'いまは さわると あついよ',
        4: 'おゆが わいてから 2つだけ',
        5: 'おゆが わいてから 1つだけ',
        6: 'たまねぎは いれないって かいて あったよ',
        7: 'ざいりょうが まだ そろってないよ',
        8: 'ひを けしてから よそおう',
      },
    },
    {
      type: 'scale',
      title: 'ぜんぶ のせて シーソーを まっすぐに',
      items: [
        { e: '🌰', v: 1 },
        { e: '🍄', v: 2 },
        { e: '🍎', v: 3 },
        { e: '🪨', v: 4 },
      ],
      pans: ['🐿️', '🐿️'],
    },
    {
      type: 'hanoi',
      title: 'ばらばらの きのこを みぎの しまへ',
      init: [1, 0, 0, 1],
      goal: 2,
    },
  ],
  // かいがらの いりえ
  [
    {
      type: 'shells',
      title: 'ひとつだけ なかまの いない かいが あるよ',
      groups: [2, 0, 1, 0, 2],
      pairs: 2,
    },
    {
      type: 'shop',
      title: '100えんで ちょうど 3つ かおう',
      total: 100,
      pick: 3,
      unit: 'えん',
      goods: [
        { e: '🍡', v: 15 },
        { e: '🍧', v: 25 },
        { e: '🍉', v: 30 },
        { e: '🎈', v: 40 },
        { e: '⛵', v: 45 },
        { e: '🧸', v: 60 },
      ],
    },
    {
      type: 'pack',
      title: 'すきまの ない おべんとうを つくろう',
      theme: 'bento',
      rows: ['####', '####', '####'],
      pieces: [
        [[0, 0], [1, 0], [1, 1]],
        [[0, 0], [0, 1], [1, 1]],
        [[1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [0, 1]],
      ],
      sample: [0, 0, 0, 1, 2, 1, 2, 0],
    },
    {
      type: 'seat',
      title: 'みんなの おねがいを きいて ならぼう',
      who: ['🐰', '🐸', '🐢', '🐱'],
      clues: [['end', 1], ['adj', 0, 1], ['left', 0, 1], ['far', 2, 0]],
    },
    {
      type: 'shells',
      title: 'いりえの かいの がっしょうだん',
      groups: [2, 0, 1, 2, 1, 0],
      pairs: 3,
    },
  ],
  // にじの たき
  [
    {
      type: 'pipe',
      title: 'つかわない いしも あるよ',
      w: 3,
      h: 2,
      src: { x: 0, y: 1, dir: 3 },
      dsts: [{ x: 2, y: 0, dir: 1 }],
      cells: [
        { kind: 'I', init: 3 },
        { kind: 'L', init: 2 },
        { kind: 'I', init: 0 },
        { kind: 'I', init: 0 },
        { kind: 'L', init: 3 },
        { kind: 'I', init: 0 },
      ],
      sample: [3, 1, 1, 1, 3, 0],
    },
    {
      type: 'room',
      title: 'どろんこ かえるの おやつ',
      who: '🐸',
      start: 'かえる「いっぱい あそんだ！ おなか ぺこぺこ、おにぎり たべたい」',
      objs: [
        { e: '👟', n: 'どろんこの くつ', x: 50, y: 176 },
        { e: '👕', n: 'どろんこの ふく', x: 128, y: 176, on: 'shoe', off: 'basket' },
        { e: '🧺', n: 'せんたくかご', x: 206, y: 180 },
        { e: '🚿', n: 'すいどう', x: 104, y: 76 },
        { e: '🫧', n: 'せっけん', x: 182, y: 72 },
        { e: '🧻', n: 'タオル', x: 262, y: 76 },
        { e: '🍙', n: 'おにぎり', x: 356, y: 124 },
      ],
      acts: [
        { o: 0, need: [], set: 'shoe', say: 'くつを ぬいで そろえたよ。ふくも どろんこだ' },
        { o: 1, need: ['shoe'], set: 'shirt', say: 'どろんこの ふくを ぬいだよ。どこへ おこう？' },
        { o: 2, need: ['shirt'], set: 'basket', say: 'せんたくかごに ぽい！' },
        { o: 3, need: ['basket'], set: 'wet', say: 'まず みずで てを ぬらして…' },
        { o: 4, need: ['wet'], set: 'foam', say: 'てのひら、てのこう、ゆびの あいだ、つめの さき！' },
        { o: 3, need: ['foam'], set: 'rinse', say: 'あわを ぜんぶ ながしたよ。ぽたぽた…' },
        { o: 5, need: ['rinse'], set: 'dry', say: 'タオルで ふきふき。これで さっぱり' },
        { o: 6, need: ['dry'], set: 'out', say: 'ぱくっ！ きれいな てで たべると おいしいね' },
      ],
      no: {
        0: 'もう そろえて あるよ',
        1: 'いまは だいじょうぶ',
        2: 'なにを いれるのかな？',
        3: 'どろんこの まま はいると ゆかが よごれちゃう',
        4: 'てを ぬらしてから つかおう',
        5: 'まだ ふかなくて いいよ',
        6: 'その てで たべるの？ ばいきんが いっぱいだよ！',
      },
    },
    {
      type: 'pipe',
      title: 'うごかない いしと いわを よく みよう',
      w: 3,
      h: 3,
      src: { x: 0, y: 2, dir: 3 },
      dsts: [{ x: 2, y: 1, dir: 1 }],
      cells: [
        { kind: 'L', init: 1 },
        { kind: 'I', init: 0 },
        { kind: 'L', init: 3 },
        { kind: 'I', init: 0 },
        { kind: 'X', init: 0, lock: true },
        { kind: 'L', init: 2 },
        { kind: 'L', init: 3, lock: true },
        { kind: 'I', init: 1 },
        { kind: 'I', init: 2 },
      ],
      sample: [1, 1, 2, 0, 0, 0, 3, 1, 2],
    },
    {
      type: 'clock',
      title: 'かえるの おひるの よてい',
      from: 22,
      half: true,
      steps: [
        { say: 'おひるごはんは 12じ。おひるねは その 1じかん あと', goal: 2 },
        { say: 'おひるねは 1じかんはん。なんじに おきる？', goal: 5 },
        { say: 'おやつは おきてから 30ぷん あと', goal: 6 },
      ],
    },
    {
      type: 'pipe',
      title: 'みずを わけて 2つの たきへ ながそう',
      w: 3,
      h: 3,
      src: { x: 0, y: 0, dir: 3 },
      dsts: [
        { x: 2, y: 2, dir: 1 },
        { x: 2, y: 1, dir: 1 },
      ],
      cells: [
        { kind: 'L', init: 2 },
        { kind: 'X', init: 0, lock: true },
        { kind: 'I', init: 3 },
        { kind: 'T', init: 1 },
        { kind: 'I', init: 2 },
        { kind: 'I', init: 2 },
        { kind: 'L', init: 3 },
        { kind: 'I', init: 2 },
        { kind: 'I', init: 1 },
      ],
      sample: [2, 0, 3, 0, 1, 1, 0, 1, 1],
    },
  ],
  // つきの やま
  [
    {
      type: 'pack',
      title: 'かけた つきを 4つの かけらで うめよう',
      theme: 'moon',
      rows: ['.##.', '####', '####', '.##.'],
      pieces: [
        [[0, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [0, 1]],
        [[1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 0], [1, 1]],
      ],
      sample: [2, 0, 2, 2, 0, 0, 0, 2],
    },
    {
      type: 'room',
      title: 'おやすみまえの ぼうけん',
      who: '🐇',
      start: 'うさぎ「まだ ねむくないもん。…ふわぁ」',
      objs: [
        { e: '🧸', n: 'おもちゃ', x: 50, y: 180 },
        { e: '🛁', n: 'おふろ', x: 56, y: 80 },
        { e: '👕', n: 'パジャマ', x: 130, y: 72 },
        { e: '🪥', n: 'はブラシ', x: 198, y: 70 },
        { e: '🚽', n: 'トイレ', x: 130, y: 176 },
        { e: '📖', n: 'えほん', x: 206, y: 176 },
        { e: '💡', n: 'でんき', x: 272, y: 66 },
        { e: '🌙', n: 'まど', x: 356, y: 72 },
        { e: '🛏', n: 'ベッド', x: 330, y: 174 },
      ],
      acts: [
        { o: 0, need: [], set: 'tidy', say: 'おもちゃを はこに かえして、ゆかが ぴかぴか' },
        { o: 1, need: ['tidy'], set: 'bath', say: 'ざぶーん！ 10まで かぞえて あったまったよ' },
        { o: 2, need: ['bath'], set: 'pj', say: 'ほかほかの うちに パジャマを きよう' },
        { o: 3, need: ['pj'], set: 'teeth', say: 'しゃかしゃか。おくばも わすれずに' },
        { o: 4, need: ['teeth'], set: 'pee', say: 'ねる まえに トイレも いったよ' },
        { o: 5, need: ['pee'], set: 'book', say: 'むかし むかし あるところに… ふわぁ' },
        { o: 6, need: ['book'], set: 'dark', say: 'ぱちっ。…まっくらで ちょっと こわいな' },
        { o: 7, need: ['dark'], set: 'moon', say: 'カーテンを あけたら おつきさまが みてて くれた' },
        { o: 8, need: ['moon'], set: 'out', say: 'おやすみなさい。また あした' },
      ],
      no: {
        0: 'もう かたづいたよ',
        1: 'おもちゃが ころがってて あぶないよ',
        2: 'おふろの あとに きよう',
        3: 'パジャマに きがえてからね',
        4: 'はみがきの あとに いこう',
        5: 'ねる したくが すんだら よもう',
        6: 'まだ けすと あぶないよ',
        7: 'いまは カーテンが しまってるよ',
        8: 'まだ ねむれないよ。なにか わすれてる？',
      },
    },
    {
      type: 'flip',
      title: 'さわると となりの つきも いっしょに かわるよ',
      init: [0, 1, 1, 1, 0],
      sample: [1, 1, 0, 1, 1],
    },
    {
      type: 'shop',
      title: 'おさら 3まいで だんごを ぴったり 10こに',
      total: 10,
      pick: 3,
      unit: 'こ',
      goods: [
        { e: '🍡', v: 4 },
        { e: '🍡', v: 1 },
        { e: '🍡', v: 8 },
        { e: '🍡', v: 3 },
        { e: '🍡', v: 6 },
      ],
    },
    {
      type: 'pack',
      title: 'まんげつに もどそう',
      theme: 'moon',
      rows: ['.###.', '#####', '#####', '#####', '.###.'],
      pieces: [
        [[0, 0], [0, 1], [1, 1]],
        [[1, 0], [1, 1], [0, 2], [1, 2]],
        [[0, 0], [0, 1], [1, 1], [0, 2], [1, 2]],
        [[0, 0], [1, 0], [0, 1]],
        [[0, 0], [1, 0], [1, 1]],
        [[1, 0], [0, 1], [1, 1]],
      ],
      sample: [1, 0, 1, 2, 0, 1, 3, 3, 2, 0, 3, 1],
    },
  ],
  // てんもんだい
  [
    {
      type: 'constellation',
      title: 'つかわない ほしに まどわされないで',
      pts: [
        [0.24, 0.74],
        [0.24, 0.42],
        [0.5, 0.22],
        [0.76, 0.42],
        [0.76, 0.74],
        [0.5, 0.58],
        [0.08, 0.2],
        [0.92, 0.2],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 0],
      ],
    },
    {
      type: 'clock',
      title: 'ロケット はっしゃの じかん',
      from: 18,
      half: true,
      steps: [
        { say: 'はっしゃは 8じ。その 1じかん まえに のりこもう', goal: 14 },
        { say: 'のりこむ 30ぷん まえに ごはん', goal: 13 },
        { say: 'ごはんの 2じかんはん まえに おきるよ', goal: 8 },
      ],
    },
    {
      type: 'seat',
      title: 'ロケットの せきを きめよう',
      who: ['🐱', '🐻', '🐸', '🦊', '🐰'],
      clues: [['first', 3], ['far', 0, 3], ['adj', 1, 0], ['left', 4, 1], ['adj', 2, 4], ['left', 2, 4]],
    },
    {
      type: 'cross',
      title: 'よぞらの クロスワード',
      cells: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [2, 2], [3, 2], [4, 2]],
      ans: ['く', 'じ', 'ら', 'も', 'っ', 'ぱ', 'ん', 'だ'],
      words: [
        { e: '🐋', at: [0, 1, 2] },
        { e: '☁️', at: [0, 3] },
        { e: '🎺', at: [2, 4, 5] },
        { e: '🐼', at: [5, 6, 7] },
      ],
      tiles: ['ん', 'も', 'く', 'ぱ', 'ば', 'だ', 'じ', 'っ', 'ろ', 'ら'],
    },
    {
      type: 'constellation',
      title: 'みほんは みずに うつった さかさまの せいざ',
      mirror: true,
      pts: [
        [0.16, 0.3],
        [0.34, 0.62],
        [0.52, 0.28],
        [0.62, 0.72],
        [0.82, 0.5],
        [0.16, 0.8],
        [0.8, 0.16],
        [0.42, 0.9],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 2],
      ],
    },
  ],
  // すいしょう どうくつ
  [
    {
      type: 'crystal',
      title: '3つの すいしょうで いわを よけよう',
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
      type: 'scale',
      title: 'おもさを くらべて ぜんぶ のせよう',
      items: [
        { e: '💎', v: 5 },
        { e: '💎', v: 2 },
        { e: '💎', v: 6 },
        { e: '💎', v: 3 },
        { e: '💎', v: 4 },
      ],
      pans: ['🦇', '🦇'],
    },
    {
      type: 'crystal',
      // 1つめの水晶の向こうに見えている星へは、島を1周しないと届かない
      title: 'ぐるっと まわって うらからも はねかえそう',
      w: 6,
      h: 4,
      src: { x: 0, y: 3, dir: 1 },
      mirrors: [
        { x: 1, y: 3, kind: 'slash', init: 1 },
        { x: 4, y: 3, kind: 'slash', init: 1 },
        { x: 1, y: 0, kind: 'slash', init: 1 },
        { x: 4, y: 0, kind: 'slash', init: 1 },
      ],
      targets: [{ x: 3, y: 3 }],
      rocks: [
        { x: 0, y: 2 },
        { x: 5, y: 3 },
      ],
      sample: [0, 0, 0, 1],
    },
    {
      type: 'chain',
      title: 'ぜんぶの いしを とんで わたろう',
      rule: '2つか 3つ ちがいの かずへ とべるよ',
      jumps: [2, 3],
      cards: [
        { t: 3 },
        { t: 5 },
        { t: 8 },
        { t: 6 },
        { t: 1 },
        { t: 4 },
      ],
      sample: [0, 1, 2, 3, 5, 4],
    },
    {
      type: 'crystal',
      // まんなかの水晶は、光が おもてと うらの 2回 当たる
      title: 'ひかりを わけて 2つの ほしへ！',
      w: 6,
      h: 4,
      src: { x: 0, y: 1, dir: 1 },
      mirrors: [
        { x: 3, y: 3, kind: 'split', init: 1 },
        { x: 4, y: 1, kind: 'slash', init: 0 },
        { x: 3, y: 1, kind: 'slash', init: 0 },
        { x: 3, y: 0, kind: 'slash', init: 1 },
        { x: 4, y: 3, kind: 'slash', init: 1 },
      ],
      targets: [
        { x: 4, y: 2 },
        { x: 4, y: 0 },
      ],
      rocks: [
        { x: 0, y: 2 },
        { x: 2, y: 0 },
      ],
      sample: [0, 1, 1, 0, 0],
    },
  ],
  // くもの にわ
  [
    {
      type: 'lighthouse',
      title: 'くもの うみの ふねを ぜんぶ てらそう',
      w: 6,
      h: 5,
      lamps: [
        { x: 0, y: 4, init: 6 },
        { x: 2, y: 2, init: 6 },
        { x: 4, y: 2, init: 2 },
      ],
      ships: [
        { x: 4, y: 4, need: 2 },
        { x: 3, y: 1, need: 1 },
        { x: 1, y: 4, need: 1 },
        { x: 2, y: 4, need: 1 },
        { x: 3, y: 4, need: 1 },
      ],
      rocks: [
        { x: 4, y: 3 },
        { x: 0, y: 0 },
      ],
      sample: [0, 1, 5],
    },
    {
      type: 'room',
      title: 'ことりの けんか',
      who: '🕊️',
      start: 'ことりが 2わ、ぬいぐるみを ひっぱりあって いるよ',
      objs: [
        { e: '🕊️', n: 'しろい ことり', x: 80, y: 96 },
        { e: '🐦', n: 'あおい ことり', x: 210, y: 96 },
        { e: '🧸', n: 'ぬいぐるみ', x: 146, y: 176 },
        { e: '📦', n: 'さいほうばこ', x: 270, y: 180 },
        { e: '🔔', n: 'すず', x: 334, y: 82 },
        { e: '🐳', n: 'くろい くじら', x: 370, y: 176 },
      ],
      acts: [
        { o: 0, need: [], set: 'a', say: 'しろい ことり「ぼくが さきに あそんでたの！」' },
        { o: 1, need: ['a'], set: 'b', say: 'あおい ことり「わたしも つかいたかったの…」' },
        { o: 2, need: ['b'], set: 'torn', say: 'あっ！ ひっぱったから うでが とれちゃってる' },
        { o: 0, need: ['torn'], set: 's1', say: 'しろい ことり「ひっぱって ごめんね」' },
        { o: 1, need: ['s1'], set: 's2', say: 'あおい ことり「わたしも、ごめんね」' },
        { o: 3, need: ['s2'], set: 'fix', say: 'ふたりで ちくちく。ぬいぐるみが なおったよ' },
        { o: 4, need: ['fix'], set: 'turn', say: 'すずが なったら こうたい。これなら けんかに ならないね' },
        { o: 5, need: ['turn'], set: 'out', say: 'くろい くじら「…ごめんね、って いえば いいんだね」' },
      ],
      no: {
        0: 'あおい ことりの はなしも きいて みよう',
        1: 'しろい ことりの はなしも きいて みよう',
        2: 'ふたりの はなしを きいてから',
        3: 'なかなおりが さきだよ',
        4: 'まだ あそべないよ',
        5: 'くろい くじらは とおくから じっと みているよ',
      },
    },
    {
      type: 'pipe',
      title: 'くもの いしで 2つの たきへ ながそう',
      w: 4,
      h: 3,
      src: { x: 0, y: 2, dir: 3 },
      dsts: [
        { x: 3, y: 2, dir: 1 },
        { x: 3, y: 0, dir: 1 },
      ],
      cells: [
        { kind: 'L', init: 1 },
        { kind: 'I', init: 3 },
        { kind: 'I', init: 2 },
        { kind: 'I', init: 3 },
        { kind: 'T', init: 1 },
        { kind: 'L', init: 0 },
        { kind: 'X', init: 0, lock: true },
        { kind: 'X', init: 0, lock: true },
        { kind: 'L', init: 3, lock: true },
        { kind: 'L', init: 0, lock: true },
        { kind: 'I', init: 2 },
        { kind: 'I', init: 2 },
      ],
      sample: [1, 3, 3, 3, 0, 2, 0, 0, 3, 0, 3, 3],
    },
    {
      type: 'scale',
      title: 'ほしの おもさを はんぶんこ しよう',
      items: [
        { e: '⭐', v: 6 },
        { e: '⭐', v: 8 },
        { e: '⭐', v: 4 },
        { e: '⭐', v: 7 },
        { e: '⭐', v: 5 },
      ],
      pans: ['🐋', '🐳'],
    },
    {
      type: 'pack',
      title: 'くろい くじらにも ほしを わけて あげよう',
      theme: 'shadow',
      rows: ['.####.', '######', '######', '.##...'],
      pieces: [
        [[2, 0], [0, 1], [1, 1], [2, 1]],
        [[0, 0], [0, 1], [1, 1]],
        [[1, 0], [0, 1], [1, 1]],
        [[1, 0], [0, 1], [1, 1], [0, 2]],
        [[0, 0], [1, 0], [0, 1], [0, 2]],
      ],
      sample: [3, 1, 1, 2, 3, 0, 0, 0, 2, 0],
    },
  ],
];

// 場所ごとの星座。path は全部の線を1回ずつ通る道すじ。
// trace=うすい線をなぞる / stroke=ひとふでがき（はじめの星しだいで行きどまり） / flash=光った形をおぼえてつなぐ / mirror=半分かくと黒いクジラが半分かく
export const SKY = [
  {
    name: 'ふね',
    icon: '⛵',
    mode: 'stroke',
    title: 'ひとふでで ふねを かこう',
    pts: [
      [-3, 0],
      [-1.7, 1.3],
      [1.7, 1.3],
      [3, 0],
      [0, 0],
      [0, -2],
    ],
    path: [3, 5, 4, 0, 1, 2, 3, 4],
  },
  {
    name: 'くじら',
    icon: '🐋',
    mode: 'trace',
    title: 'ほしを なぞって くじらを よぼう',
    pts: [
      [-2, 0],
      [-1, -1.2],
      [1, -1.2],
      [3, 0],
      [2, 1.2],
      [-1, 1.2],
      [-3, -1.1],
      [-3, 1.1],
    ],
    path: [0, 1, 2, 3, 4, 5, 0, 6, 7, 0],
  },
  {
    name: 'ねこ',
    icon: '🐱',
    mode: 'stroke',
    title: 'ひとふでで ねこを かこう',
    pts: [
      [-2, 0],
      [-2, -2],
      [-1, -1],
      [1, -1],
      [2, -2],
      [2, 0],
      [1, 1.2],
      [-1, 1.2],
    ],
    path: [0, 1, 2, 3, 4, 5, 6, 7, 0],
  },
  {
    name: 'きのこ',
    icon: '🍄',
    mode: 'flash',
    title: 'ひかった かたちを おぼえて つなごう',
    pts: [
      [-2.2, 0],
      [0, -1.8],
      [2.2, 0],
      [0.7, 0],
      [0.7, 1.5],
      [-0.7, 1.5],
      [-0.7, 0],
    ],
    path: [0, 1, 2, 3, 4, 5, 6, 0],
  },
  {
    name: 'さかな',
    icon: '🐟',
    mode: 'flash',
    title: 'つかわない ほしが まざってるよ',
    pts: [
      [-2.2, -1.2],
      [1, 1.2],
      [2.6, 0],
      [1, -1.2],
      [-2.2, 1.2],
      [-0.6, -1.6],
      [-0.6, 1.6],
    ],
    path: [0, 1, 2, 3, 4, 0],
  },
  {
    name: 'ちょうちょ',
    icon: '🦋',
    mode: 'stroke',
    title: 'どこから かくと とべるかな？',
    pts: [
      [0, 0.2],
      [-0.8, -1.6],
      [-2.4, -1.3],
      [-2.7, 0.3],
      [-1.3, 1.5],
      [1.3, 1.5],
      [2.7, 0.3],
      [2.4, -1.3],
      [0.8, -1.6],
    ],
    path: [1, 0, 2, 3, 4, 0, 5, 6, 7, 0, 8],
  },
  {
    name: 'うさぎ',
    icon: '🐰',
    mode: 'stroke',
    title: 'みみも かおも ひとふでで かこう',
    pts: [
      [-1.7, 0],
      [-1.4, -2],
      [0, -0.5],
      [1.4, -2],
      [1.7, 0],
      [1, 1.5],
      [-1, 1.5],
    ],
    path: [0, 1, 2, 3, 4, 2, 0, 6, 5, 4],
  },
  {
    name: 'ロケット',
    icon: '🚀',
    mode: 'flash',
    title: 'よぞらの なかから ロケットを さがそう',
    pts: [
      [0, -2],
      [1, -0.6],
      [1.8, 1.4],
      [0, 0.7],
      [-1.8, 1.4],
      [-1, -0.6],
      [-2.6, -1.5],
      [2.6, -1.5],
      [2.9, 0.4],
      [-2.9, 0.3],
    ],
    path: [0, 1, 2, 3, 4, 5, 0],
  },
  {
    name: 'ダイヤ',
    icon: '💎',
    mode: 'stroke',
    title: 'まんなかの せんも ひとふでで',
    pts: [
      [-2.4, -0.5],
      [-1.2, -1.7],
      [1.2, -1.7],
      [2.4, -0.5],
      [0, 1.7],
      [0, -0.5],
    ],
    path: [0, 1, 2, 3, 4, 0, 5, 3],
  },
  {
    name: 'ハート',
    icon: '💗',
    mode: 'mirror',
    title: 'はんぶん かくと くろい くじらが はんぶん かくよ',
    pts: [
      [0, -0.7],
      [-1.2, -1.7],
      [-2.4, -0.8],
      [-1.7, 0.7],
      [0, 1.8],
      [1.7, 0.7],
      [2.4, -0.8],
      [1.2, -1.7],
    ],
    path: [0, 1, 2, 3, 4, 5, 6, 7, 0],
  },
].map((q) => ({ ...q, edges: q.path.slice(1).map((v, i) => [q.path[i], v]) }));

const made = new Map();
export function puzzle(s) {
  if (!s || s.kind === 'world') return null;
  if (!made.has(s.id)) made.set(s.id, build(s));
  return made.get(s.id);
}
function build(s) {
  const p = s.kind === 'sky' ? { type: 'sky', ...SKY[s.z] } : EPISODES[s.z][s.k - 4];
  const start = { lighthouse: p.lamps, pipe: p.cells, crystal: p.mirrors }[p.type]?.map((v) => v.init);
  let sample = p.sample;
  // 見本の答えは、ヒントを出すときに はじめて探す
  return {
    ...p,
    init: p.init || start || [],
    get sample() {
      return (sample ||= findSample(p));
    },
  };
}

// 答えを1つ探す（ヒントとテストに使う。どれも小さいので その場で全部ためせる）
function findSample(p) {
  const all = (n, k) => {
    for (let m = 0; m < k ** n; m++) {
      const a = Array.from({ length: n }, (_, i) => Math.floor(m / k ** i) % k);
      if (check(p, a)) return a;
    }
    return null;
  };
  if (p.type === 'firefly') return p.seq;
  if (p.type === 'sky' || p.type === 'constellation') return p.edges.flat();
  if (p.type === 'room') return p.acts.map((a) => a.o);
  if (p.type === 'clock') return p.steps.map((q) => q.goal);
  if (p.type === 'signal') return Array(p.lanes).fill(1);
  if (p.type === 'bins') return all(p.items.length, p.bins.length);
  if (p.type === 'scale') return all(p.items.length, 2);
  if (p.type === 'shop') return all(p.goods.length, 2);
  if (p.type === 'seat') return order(p.who.length, (a) => check(p, a));
  if (p.type === 'cross') {
    const used = new Set();
    return p.ans.map((ch) => {
      const i = p.tiles.findIndex((t, j) => t === ch && !used.has(j));
      used.add(i);
      return i;
    });
  }
  if (p.type === 'shells')
    return p.groups.flatMap((g, i) => {
      const j = p.groups.indexOf(g, i + 1);
      return j < 0 ? [] : [i, j];
    });
  if (p.type === 'hanoi') {
    const moves = [];
    const at = [...p.init];
    for (let m; (m = hanoiNext(at, p.goal)); at[m[2]] = m[1]) moves.push(m[0], m[1]);
    return moves;
  }
  return p.sample;
}
function order(n, ok, a = []) {
  if (a.length === n) return ok(a) ? a : null;
  for (let i = 0; i < n; i++) {
    const r = !a.includes(i) && order(n, ok, [...a, i]);
    if (r) return r;
  }
  return null;
}

// きのこの引っこし：at[大きさ]=いまの島。いちばん短い手順の次の1手 [から, へ, 大きさ]
export function hanoiNext(at, goal) {
  const key = at.join();
  const end = at.map(() => goal).join();
  if (key === end) return null;
  const from = new Map([[key, null]]);
  const queue = [at];
  for (const s of queue) {
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++) {
        const d = s.indexOf(a),
          e = s.indexOf(b);
        if (a === b || d < 0 || (e >= 0 && e < d)) continue;
        const t = [...s];
        t[d] = b;
        if (from.has(t.join())) continue;
        from.set(t.join(), { prev: s.join(), move: [a, b, d] });
        if (t.join() === end) {
          let step = from.get(end);
          while (step.prev !== key) step = from.get(step.prev);
          return step.move;
        }
        queue.push(t);
      }
  }
  return null;
}
export const chainLink = (p, a, b) => {
  const u = p.cards[a].t,
    v = p.cards[b].t;
  return p.jumps ? p.jumps.includes(Math.abs(u - v)) : [...u].at(-1) === [...v][0];
};
export const clueOk = (at, [kind, a, b]) => {
  const x = at.indexOf(a),
    y = at.indexOf(b);
  if (x < 0 || (b !== undefined && y < 0)) return false;
  if (kind === 'first') return x === 0;
  if (kind === 'end') return x === 0 || x === at.length - 1;
  if (kind === 'adj') return Math.abs(x - y) === 1;
  if (kind === 'far') return Math.abs(x - y) > 1;
  return x < y;
};
// 小さな事件：さわった物の順に進める。できる手だけが進み、最後の手まで行けたら解決
export function roomStep(p, done, o) {
  return p.acts.find((a) => a.o === o && !done.has(a.set) && a.need.every((n) => done.has(n)));
}

export function solved(s, answer) {
  const p = puzzle(s);
  if (!p) return true;
  return Array.isArray(answer) && answer.every((v) => Number.isInteger(v)) && check(p, answer);
}

function check(p, answer) {
  const n = answer.length;
  const within = (k) => answer.every((v) => v >= 0 && v < k);
  const distinct = () => new Set(answer).size === n;
  switch (p.type) {
    case 'lighthouse':
      return n === p.lamps.length && within(8) && traceLighthouse(p, answer).ok;
    case 'crystal':
      return n === p.mirrors.length && within(2) && traceCrystal(p, answer).ok;
    case 'pipe':
      return (
        n === p.cells.length &&
        within(4) &&
        p.cells.every((c, i) => !c.lock || answer[i] === c.init) &&
        tracePipe(p, answer).ok
      );
    case 'firefly':
      return n === p.seq.length && p.seq.every((v, i) => answer[i] === v);
    case 'shells': {
      if (n !== p.pairs * 2 || !within(p.groups.length) || !distinct()) return false;
      return answer.every((v, i) => p.groups[v] === p.groups[answer[i ^ 1]]);
    }
    case 'sky':
    case 'constellation': {
      if (n !== p.edges.length * 2 || !within(p.pts.length)) return false;
      // ひとふでがきは、前の線の終わりから次の線が始まること
      if (p.mode === 'stroke') for (let i = 2; i < n; i += 2) if (answer[i] !== answer[i - 1]) return false;
      const name = (u, v) => Math.min(u, v) + '-' + Math.max(u, v);
      const left = new Set(p.edges.map(([u, v]) => name(u, v)));
      for (let i = 0; i < n; i += 2) if (!left.delete(name(answer[i], answer[i + 1]))) return false;
      return !left.size;
    }
    case 'pack': {
      if (n !== p.pieces.length * 2) return false;
      const free = new Set(p.rows.flatMap((r, y) => [...r].flatMap((c, x) => (c === '#' ? [x + ',' + y] : []))));
      return (
        p.pieces.every((a, i) => a.every(([x, y]) => free.delete(x + answer[i * 2] + ',' + (y + answer[i * 2 + 1])))) &&
        !free.size
      );
    }
    case 'room': {
      const done = new Set();
      for (const o of answer) {
        const a = roomStep(p, done, o);
        if (!a) return false;
        done.add(a.set);
      }
      return done.has('out');
    }
    case 'clock':
      return n === p.steps.length && p.steps.every((q, i) => q.goal === answer[i]);
    case 'signal':
      return n === p.lanes && answer.every((v) => v === 1);
    case 'bins':
      return (
        n === p.items.length &&
        within(p.bins.length) &&
        answer.every((b, i) => p.bins[b].ok.includes(p.items[i])) &&
        (!p.need || p.bins.every((_, b) => answer.filter((v) => v === b).length === p.need))
      );
    case 'cross':
      return n === p.ans.length && within(p.tiles.length) && distinct() && answer.every((t, i) => p.tiles[t] === p.ans[i]);
    case 'chain':
      return (
        n === p.cards.length &&
        within(n) &&
        distinct() &&
        answer[0] === 0 &&
        answer.every((v, i) => !i || chainLink(p, answer[i - 1], v))
      );
    case 'hanoi': {
      const at = [...p.init];
      if (n % 2 || n > 2000 || !within(3)) return false;
      for (let i = 0; i < n; i += 2) {
        const d = at.indexOf(answer[i]),
          e = at.indexOf(answer[i + 1]);
        if (d < 0 || (e >= 0 && e <= d)) return false;
        at[d] = answer[i + 1];
      }
      return at.every((v) => v === p.goal);
    }
    case 'scale':
      return (
        n === p.items.length && within(2) && p.items.reduce((sum, it, i) => sum + (answer[i] ? it.v : -it.v), 0) === 0
      );
    case 'flip':
      return (
        n === p.init.length &&
        within(2) &&
        p.init.every((v, i) => (v + answer[i] + answer[(i + 1) % n] + answer[(i + n - 1) % n]) % 2 === 1)
      );
    case 'shop':
      return (
        n === p.goods.length &&
        within(2) &&
        answer.reduce((a, b) => a + b, 0) === p.pick &&
        p.goods.reduce((sum, g, i) => sum + (answer[i] ? g.v : 0), 0) === p.total
      );
    case 'seat':
      return n === p.who.length && within(n) && distinct() && p.clues.every((c) => clueOk(answer, c));
    default:
      return false;
  }
}
