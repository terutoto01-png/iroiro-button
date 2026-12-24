// しまぐらし の おまちの しま（かいものと あそびの まち）。サーバーと がめんで おなじ ものを つかう。
// ・ほんとうの しまとは べつの ちず。どの あいことばでも おなじ まちなみで、ほぞんする ものは ない（かった かぐは かばんへ）
// ・かんらんしゃ・あるく どうぶつ・しなぞろえは とけいと たねから きまるので、くばらない
import * as R from './rules.js?v=54';
import { FITS, NEW_HATS, wearSlot } from './garden.js?v=32';
import { PET_WEAR } from './mates.js?v=29';
const TAU = Math.PI * 2;
export const W = 64, H = 48, CX = 32, CY = 24;
export const START = { x: 32, y: 45.4 };

// ---- ちず ----
const blob = (x, y, rx, ry) => (Math.abs(x - CX) / rx) ** 2.6 + (Math.abs(y - CY) / ry) ** 2.6;
export const SAND = [29, 20], LAWN = [26.6, 17.6];
export const onLawn = (x, y, k = 1) => blob(x, y, LAWN[0] * k, LAWN[1] * k) < 1;
export const PIER = { x: 30, y: 42, w: 4, h: 6 };
export const PLAZA = { x: 32, y: 24, r: 7.6 };
// いしの みち [x, y, w, h]
export const ROADS = [[6, 22, 20, 4], [38, 22, 20, 4], [30, 30, 4, 13], [30, 13, 4, 5], [20, 35, 28, 3], [27, 13, 10, 3], [22, 37, 3, 4], [22, 40, 5, 2], [36, 13, 8, 2], [42, 6, 2, 8], [38, 6, 6, 2], [16, 26, 2, 8], [9, 32, 9, 2], [17, 14, 2, 8], [47, 14, 2, 8], [23, 19, 2, 3], [14, 37, 6, 2]];
export const onRoad = (x, y) => Math.hypot(x - PLAZA.x, y - PLAZA.y) < PLAZA.r || ROADS.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);

// たてもの。x, y, w, h = ふさぐ ます、door = たつ ところ
export const FOODS = {
  soft: { name: 'ソフトクリーム', shop: 'アイス', price: 40, food: 20, v: [['バニラ', '#fff6df'], ['いちご', '#ffb3c8'], ['チョコ', '#8a5a3c'], ['メロン', '#b9e59a']] },
  donut: { name: 'ドーナツ', shop: 'ドーナツ', price: 30, food: 25, v: [['いちご', '#ff9dbb'], ['チョコ', '#7a4a30'], ['レモン', '#ffe27a'], ['そらいろ', '#9fd8f5']] },
  crepe: { name: 'クレープ', shop: 'クレープ', price: 60, food: 35, v: [['いちご', '#f04e68'], ['バナナ', '#ffd95c'], ['チョコ', '#7a4a30'], ['ブルーベリー', '#6f6fd0']] },
  soda: { name: 'クリームソーダ', shop: 'ジュース', price: 50, food: 15, v: [['メロン', '#5fd08a'], ['いちご', '#ff7f96'], ['あおい うみ', '#58b9f0'], ['ぶどう', '#a77be0']] },
};
export const PLACES = {
  fur: { x: 9, y: 17, w: 7, h: 4, door: [12, 21], name: 'かぐやさん' },
  wheel: { x: 28, y: 10, w: 8, h: 3, door: [32, 14], name: 'かんらんしゃ' },
  soft: { x: 21, y: 32, w: 3, h: 2, door: [22, 35], name: 'アイスやさん', food: 1 },
  donut: { x: 26, y: 32, w: 3, h: 2, door: [27, 35], name: 'ドーナツやさん', food: 1 },
  crepe: { x: 35, y: 32, w: 3, h: 2, door: [36, 35], name: 'クレープやさん', food: 1 },
  soda: { x: 40, y: 32, w: 3, h: 2, door: [41, 35], name: 'ジュースやさん', food: 1 },
  cloth: { x: 40, y: 17, w: 7, h: 4, door: [43, 21], name: 'ふくやさん' },
  petshop: { x: 49, y: 17, w: 7, h: 4, door: [52, 21], name: 'ペットやさん' },
  shoot: { x: 9, y: 29, w: 6, h: 3, door: [12, 32], name: 'まとあて' },
  merry: { x: 15, y: 10, w: 6, h: 3, door: [17, 14], name: 'メリーゴーランド' },
  bowl: { x: 45, y: 11, w: 6, h: 3, door: [47, 14], name: 'ボウリング' },
  pizza: { x: 21, y: 16, w: 5, h: 3, door: [23, 19], name: 'ピザやさん' },
  kart: { x: 14, y: 35, w: 5, h: 2, door: [16, 37], name: 'カート' },
  balloon: { x: 37, y: 26, w: 2, h: 1, door: [38, 27], name: 'ふうせんやさん' },
  piano: { x: 37, y: 38, w: 8, h: 3, door: [40, 38], name: 'ピアノの みち', open: 1 },
  pond: { x: 46, y: 30, w: 9, h: 5, door: [46, 35], name: 'つりぼり', open: 1 },
  south: { x: 19, y: 39, w: 3, h: 1, door: [24, 41], name: 'みなみえき', st: 0 },
  north: { x: 39, y: 10, w: 3, h: 1, door: [40, 6], name: 'きたえき', st: 1 },
  boat: { x: 34, y: 44, w: 4, h: 3, door: [33, 45], name: 'ふね' },
};
export const doorOf = (k) => [PLACES[k].door[0] + 0.5, PLACES[k].door[1] + 0.5];
export const CLOCK = { x: 31, y: 23, w: 2, h: 2 };
export const LAMPS = [[7, 21], [16, 21], [24, 26], [39, 26], [39, 20], [57, 21], [29, 31], [34, 31], [29, 39], [34, 39], [26, 38], [48, 38], [44, 8], [27, 16], [36, 16], [7, 26], [57, 26]];
// はなの かだん [x, y, いろ] と ベンチ
export const BEDS = [[27, 20, 0], [35, 20, 1], [27, 28, 2], [35, 28, 3], [18, 27, 1], [44, 27, 2], [11, 27, 3], [51, 27, 0]];
export const BENCHES = [[20, 20], [37, 28], [14, 27], [48, 27], [28, 41], [35, 41]];
// 🎣 つりぼりの いけ（だえん）
export const POND = { x: 50.5, y: 32.6, rx: 4.4, ry: 2.8 };
const pondAt = (x, y) => ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2;
export const SPOTS = [[46, 35], [48, 35], [45, 33], [45, 31], [51, 36], [53, 35]];
// 🚂 せんろ。しまを ひとまわり
export const RAIL = [27.8, 18.8];
const railGap = (x, y) => Math.abs(((Math.abs(x - CX) / RAIL[0]) ** 2.6 + (Math.abs(y - CY) / RAIL[1]) ** 2.6) ** (1 / 2.6) - 1) * 20;
const hit = (q, x, y, m = 0) => x >= q.x - m && x < q.x + q.w + m && y >= q.y - m && y < q.y + q.h + m;
export const TREES = [];
for (let y = 6; y < 42; y++) for (let x = 4; x < 60; x++) {
  const X = x + 0.5, Y = y + 0.5, q = R.hash(77, x, y, 3); if (!onLawn(X, Y, 0.96) || q > 0.3) continue;
  let road = false; for (let v = -1; v <= 2; v++) for (let u = -1; u <= 1; u++) if (onRoad(X + u, Y + v)) road = true;
  if (road || railGap(X, Y) < 2 || pondAt(X, Y) < 2.4 || Object.values(PLACES).some((p) => hit(p, x, y, 1) || (x >= p.x - 1 && x <= p.x + p.w && y >= p.y && y < p.y + p.h + 3)) || BEDS.some(([a, b]) => Math.hypot(a - x, b - y) < 2.4) || BENCHES.some(([a, b]) => Math.hypot(a - x, b - y) < 2.4) || LAMPS.some(([a, b]) => Math.hypot(a - x, b - y) < 1.6) || TREES.some(([a, b]) => Math.hypot(a - x, b - y) < 2.2)) continue;
  TREES.push([x, y, Math.floor(R.hash(77, x, y, 4) * 3)]);
}
const SOLID = new Uint8Array(W * H);
const fill = ({ x, y, w = 1, h = 1 }) => { for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) SOLID[(y + v) * W + x + u] = 1; };
for (const p of Object.values(PLACES)) if (!p.open) fill(p); fill(CLOCK);
for (let y = 28; y < 37; y++) for (let x = 44; x < 57; x++) if (pondAt(x + 0.5, y + 0.5) < 1.1) fill({ x, y });
for (const [x, y] of LAMPS) fill({ x, y }); for (const [x, y] of TREES) fill({ x, y }); for (const [x, y] of BEDS) fill({ x, y, w: 2 }); for (const [x, y] of BENCHES) fill({ x, y, w: 2 });
export const walkable = (x, y) => {
  x = Math.floor(x); y = Math.floor(y); if (!(x >= 0 && y >= 0 && x < W && y < H) || SOLID[y * W + x]) return false;
  return blob(x + 0.5, y + 0.5, SAND[0] * 0.97, SAND[1] * 0.97) < 1 || (x >= PIER.x && x < PIER.x + PIER.w && y >= PIER.y && y < PIER.y + PIER.h);
};
// いちばん ちかい みち（かどは すりぬけない）。goals = [[x, y], …]
export const route = (sx, sy, goals) => pathOn(W, walkable, sx, sy, goals);
export function pathOn(W, walkable, sx, sy, goals) {
  sx = Math.floor(sx); sy = Math.floor(sy); const want = new Set(goals.map(([x, y]) => Math.floor(y) * W + Math.floor(x))), from = new Map([[sy * W + sx, -1]]), cost = new Map([[sy * W + sx, 0]]), open = [sy * W + sx], done = new Set();
  const far = (i) => Math.min(...[...want].map((j) => Math.hypot(j % W - i % W, Math.floor(j / W) - Math.floor(i / W))));
  while (open.length) {
    let b = 0, low = Infinity; for (let k = 0; k < open.length; k++) { const f = cost.get(open[k]) + far(open[k]); if (f < low) { low = f; b = k; } }
    const i = open.splice(b, 1)[0]; if (done.has(i)) continue; done.add(i);
    if (want.has(i)) { const out = []; for (let c = i; from.get(c) !== -1; c = from.get(c)) out.unshift([c % W + 0.5, Math.floor(c / W) + 0.5]); return out; }
    const x = i % W, y = Math.floor(i / W);
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      if ((!u && !v) || !walkable(x + u, y + v) || (u && v && !(walkable(x + u, y) && walkable(x, y + v)))) continue;
      const j = (y + v) * W + x + u, n = cost.get(i) + Math.hypot(u, v); if (n < (cost.get(j) ?? Infinity)) { cost.set(j, n); from.set(j, i); open.push(j); }
    }
  }
  return null;
}

// ---- 🛋️ かぐやさん（まいあさ かわる） ----
export const FUR = R.ITEM_KEYS.filter((k) => R.ITEMS[k].town), SHELF = 5;
const turn = (list, n, seed, tag, day) => { const lap = Math.floor(day * n / list.length), order = (l) => list.map((k, i) => [R.hash(seed, l, i, tag), k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), out = []; for (let l = lap, k = day * n - lap * list.length; out.length < n; k++) { if (k >= list.length) { k = 0; l++; } const q = order(l)[k]; if (!out.includes(q)) out.push(q); } return out; };
export const wearOf = (S, day) => [...turn(Object.keys(FITS), 3, S.seed, 92, day), ...turn(Object.keys(NEW_HATS), 3, S.seed, 93, day)]; // 👕 ふく 3つと ぼうし 3つ
export const wearInfo = (k) => (wearSlot(k) === 'fit' ? FITS : NEW_HATS)[k];
export const stockOf = (S, day) => turn(FUR, SHELF, S.seed, 91, day);

// ---- 🎡 かんらんしゃ ----
export const CARS = 8, REV = 60e3, SEATS = 4, JOIN = 8000;
export const WHEEL = { x: 32, y: 7.4, r: 4.4 };
export const phase = (k, now) => (((now / REV + k / CARS) % 1) + 1) % 1; // 0 = いちばん した、0.5 = いちばん うえ
export const carAt = (k, now) => { const a = phase(k, now) * TAU; return [WHEEL.x - Math.sin(a) * WHEEL.r, WHEEL.y + Math.cos(a) * WHEEL.r]; };
export function board(riders, now) { // さきに のった ひとが いれば おなじ かごへ
  const pal = riders.find((q) => now - q.t < JOIN && riders.filter((p) => p.k === q.k && p.end === q.end).length < SEATS); if (pal) return { ...pal };
  const d = (n) => Math.abs((phase(n, now) + 0.5) % 1 - 0.5) + (riders.filter((p) => p.k === n && now < p.end).length >= SEATS ? 1 : 0); // いっぱいの かごは とばす
  let k = 0; for (let j = 1; j < CARS; j++) if (d(j) < d(k)) k = j;
  const p = phase(k, now); return { k, t: now, end: Math.round(now + ((p < 0.5 ? 1 : 2) - p) * REV) };
}

// ---- 🐴 メリーゴーランド（とけいで まわる。1と 4の うまには どうぶつが のって いる） ----
export const MERRY = { x: 18, y: 11.6, rx: 2.35, ry: 0.92 }, HORSES = 6, SPIN = 15e3, MERRY_MS = 45e3, SADDLES = [0, 3, 2, 5];
export const horseAt = (k, now) => { const a = (now % SPIN) / SPIN * TAU + k * TAU / HORSES; return { x: MERRY.x + Math.cos(a) * MERRY.rx, y: MERRY.y + Math.sin(a) * MERRY.ry, up: Math.sin(now % 2000 / 2000 * TAU + k * 2.1) * 0.5 + 0.5, face: Math.sin(a) > 0 ? -1 : 1 }; };
export function boardMerry(riders, now) { const free = SADDLES.filter((k) => !riders.some((r) => r.m === k && now < r.end)); if (!free.length) return null; return { m: free.sort((a, b) => horseAt(b, now).y - horseAt(a, now).y)[0], t: now, end: now + MERRY_MS }; }

// ---- 🚂 きしゃ（とけいで うごく。2ほんが いつも はんたいがわを はしる） ----
export const TRAINS = 2, LEG = 30e3, STOP = 6e3, WAGON = 4, TOUR = 180e3; // えきから えきまで（とまる じかんも いれて）、せきの かず、いちどに のれる ながさ
const LINE = [], RUN = []; let long = 0;
{ const raw = []; for (let k = 0; k < 1440; k++) { const a = Math.PI / 2 + k * TAU / 1440, s = (v) => Math.sign(v) * Math.abs(v) ** (2 / 2.6); raw.push([CX + s(Math.cos(a)) * RAIL[0], CY + s(Math.sin(a)) * RAIL[1]]); }
  const from = raw.findIndex(([x]) => x <= 24.5); for (let k = 0; k <= 1440; k++) { const p = raw[(from + k) % 1440], q = LINE.at(-1); if (q) long += Math.hypot(p[0] - q[0], p[1] - q[1]); LINE.push(p); RUN.push(long); } }
export const LONG = long;
export function railAt(d) { // d = えきからの みちのり（ます）
  d = ((d % long) + long) % long; let a = 0, b = 1440; while (b - a > 1) { const m = (a + b) >> 1; if (RUN[m] <= d) a = m; else b = m; }
  const p = LINE[a], q = LINE[b], f = (d - RUN[a]) / (RUN[b] - RUN[a]); return { x: p[0] + (q[0] - p[0]) * f, y: p[1] + (q[1] - p[1]) * f, dir: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}
const glide = (x, a = 0.15) => (x < a ? x * x / (2 * a * (1 - a)) : x > 1 - a ? 1 - (1 - x) ** 2 / (2 * a * (1 - a)) : (x - a / 2) / (1 - a));
export const trainRun = (n, now) => { const u = now / LEG + n, leg = Math.floor(u), v = (u - leg) * LEG; return ((leg % 2) + (v < STOP ? 0 : glide((v - STOP) / (LEG - STOP)))) * long / 2; };
export const CARGAP = 2.05, carOf = (n, c, now) => railAt(trainRun(n, now) + (1.5 - c) * CARGAP); // c: 0 = きかんしゃ、1・2 = ひとが のる、3 = どうぶつ
export const seatAt = (r, now) => { const q = carOf(r.n, 1 + (r.c >> 1), now), s = r.c % 2 ? -0.42 : 0.42; return { x: q.x + Math.cos(q.dir) * s, y: q.y + Math.sin(q.dir) * s, dir: q.dir }; };
export const trainWait = (now) => { const v = ((now % LEG) + LEG) % LEG; return v < STOP ? 0 : LEG - v; };
export function nearTrain(q, now) { let best = null; for (let n = 0; n < TRAINS; n++) for (let c = 1; c < 3; c++) { const p = carOf(n, c, now), d = Math.hypot(p.x - q.x, p.y - q.y); if (!best || d < best.d) best = { n, d }; } return best; }
export function boardTrain(riders, n, now) { for (let c = 0; c < WAGON; c++) if (!riders.some((r) => r.n === n && r.c === c && now < r.end)) return { n, c, t: now, end: now + TOUR }; return null; }
export function landing(r, now) { const p = seatAt(r, now); for (let k = 0.95; k > 0.6; k -= 0.02) { const x = CX + (p.x - CX) * k, y = CY + (p.y - CY) * k; if (walkable(x, y) && route(x, y, [PLACES.boat.door])) return [+x.toFixed(2), +y.toFixed(2)]; } return doorOf('south'); }

// ---- 🎣 つりぼり ----
export const CATCH = [['pkin', 28, 4, 9], ['pdeme', 20, 5, 11], ['pkoi', 20, 30, 62], ['pnama', 13, 35, 80], ['pnishi', 9, 40, 75], ['pboot', 6, 24, 24], ['pgold', 4, 60, 99]]; // [しな, でやすさ, いちばん ちいさい, おおきい]
export const BITE_MS = 3600, SHOW_MS = 2800;
export const byPond = (q) => pondAt(q.x, q.y) < 2.3;
export const floatOf = (q) => { const dx = POND.x - q.x, dy = POND.y - q.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, 2.5 / d); return [+(q.x + dx * k).toFixed(2), +(q.y + dy * k).toFixed(2)]; };
export function hook(u, v) { let s = CATCH.reduce((a, q) => a + q[1], 0) * u; for (const [k, w, a, b] of CATCH) { if (s < w) return [k, Math.round(a + (b - a) * v)]; s -= w; } return ['pkin', 6]; }

// ---- 🏎️ カート（のったまま まちを はしる。⭐を 8こ あつめると、1にち 1かい コイン） ----
export const KARTS = ['くるま', 'ひよこ', 'かえる', 'うさぎ', 'いちご', 'きょうりゅう'], KART_SPEED = 2, LAP = 100, REST = 6000; // REST = ぜんぶ あつめてから つぎが でるまで
export const STARS = [[8, 24], [18, 16], [32, 15.5], [43, 9], [48, 16], [56, 24], [46, 36.5], [21, 36.5]], ALL = 255;
export const starAt = (x, y, g = 0) => STARS.findIndex(([a, b], k) => !(g >> k & 1) && Math.hypot(a - x, b - y) < 1.7);
export const isKart = (k) => Number.isInteger(k) && k >= 0 && k < KARTS.length;

// ---- 🎈 ふうせん（もって あるける。はなすと そらへ） ----
export const BALLOONS = [['まる', '#ff5f6d'], ['ハート', '#ff86b5'], ['ほし', '#ffcf3a'], ['いぬ', '#c98a4e'], ['うさぎ', '#f7f1fb'], ['さかな', '#4fb4ee']], BALLOON = 30;
export const isBalloon = (v) => Number.isInteger(v) && v >= 0 && v < BALLOONS.length;
export function buyBalloon(P, q, v) { if (!isBalloon(v)) return { why: 'item' }; if (!nearDoor(q, 'balloon')) return { why: 'far' }; if (P.money < BALLOON) return { why: 'short' }; P.money -= BALLOON; P.bag.yfusen = (P.bag.yfusen || 0) + 1; q.b = v; return { ok: 1, v }; }

// ---- 🎹 ピアノの みち ----
export const keyAt = (x, y) => { const p = PLACES.piano; return x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h ? Math.floor(x - p.x) : -1; };

// ---- 🍦 やたい ----
export const SNACK_MS = 45e3;

// ---- まちを あるく どうぶつ（とけいで きまる） ----
const ring = Array.from({ length: 12 }, (_, k) => [32 + Math.cos(k * TAU / 12) * 4.2, 24 + Math.sin(k * TAU / 12) * 4.2]);
const WALKS = [ring, [[8, 23.2], [24, 23.2], [24, 24.8], [8, 24.8]], [[40, 24.8], [56, 24.8], [56, 23.2], [40, 23.2]], [[31, 31], [31, 36], [22, 36.4], [42, 36.4], [33, 36], [33, 31]], [...ring].reverse(), [[31.2, 41], [31.2, 32], [32.8, 32], [32.8, 41]]];
export const FOLK = [[0, 0, 0.9], [1, 1, 0.8], [2, 4, 0.85], [3, 6, 0.8], [4, 9, 0.7], [5, 11, 0.75], [0, 14, 0.9], [2, 17, 0.7]]; // [みち, どうぶつ, はやさ]
export function folkAt(v, now) {
  const [w, , sp] = FOLK[v], p = WALKS[w], len = p.map((q, k) => { const n = p[(k + 1) % p.length]; return Math.hypot(n[0] - q[0], n[1] - q[1]); }), all = len.reduce((a, b) => a + b, 0);
  let u = (now / 1000 * sp + v * 7.3) % all; for (let k = 0; k < p.length; k++) { if (u < len[k]) { const a = p[k], b = p[(k + 1) % p.length], f = u / len[k]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, face: b[0] > a[0] + 0.01 ? 1 : b[0] < a[0] - 0.01 ? -1 : 1 }; } u -= len[k]; }
  return { x: p[0][0], y: p[0][1], face: 1 };
}

// ---- サーバーの しごと（かいもの） ----
export const nearDoor = (q, k, r = 2.4) => { const [x, y] = doorOf(k); return Math.hypot(q.x - x, q.y - y) <= r; };
export function buyFur(S, P, q, k, day) {
  if (!stockOf(S, day).includes(k)) return { why: 'day' }; if (!nearDoor(q, 'fur')) return { why: 'far' };
  const cost = R.ITEMS[k].town; if (P.money < cost) return { why: 'short' };
  P.money -= cost; P.bag[k] = (P.bag[k] || 0) + 1; return { ok: 1, k };
}
export function buyWear(S, P, q, k, day) {
  if (!wearSlot(k) || !wearOf(S, day).includes(k)) return { why: 'day' }; if (P.wd?.includes(k)) return { why: 'have' }; if (!nearDoor(q, 'cloth')) return { why: 'far' };
  const cost = wearInfo(k)[1]; if (P.money < cost) return { why: 'short' }; P.money -= cost; (P.wd ||= []).push(k); return { ok: 1, k };
}
export function buyPetWear(P, q, k) {
  if (typeof k !== 'string' || !Object.hasOwn(PET_WEAR, k)) return { why: 'item' }; if (P.pw?.includes(k)) return { why: 'have' }; if (!nearDoor(q, 'petshop')) return { why: 'far' };
  const cost = PET_WEAR[k][1]; if (P.money < cost) return { why: 'short' }; P.money -= cost; (P.pw ||= []).push(k); return { ok: 1, k };
}
// 🎯 まとあて。あたった かずだけ けいひん（0こでも 1こ）。ぜんぶ あたると 1にち 1かい おおきな くま
export const BALLS = 10, SHOOT = 50, TOYS = [['ybead', 26], ['yball', 22], ['ycrane', 20], ['ycar', 14], ['yyoyo', 14], ['yrobo', 4]];
export const GAMES = { shoot: { cost: SHOOT, max: BALLS, each: 250, top: 'ykuma', day: 'tb' }, bowl: { cost: 60, max: 30, each: 150, top: 'ypin', day: 'tn' } }; // 🎳 ボウリングは 6ぽんで 1こ ふえる
export function startShoot(P, q, now, g = 'shoot') { if (typeof g !== 'string' || !Object.hasOwn(GAMES, g)) return { why: 'item' }; if (!nearDoor(q, g)) return { why: 'far' }; const { cost } = GAMES[g]; if (P.money < cost) return { why: 'short' }; P.money -= cost; P.tg = now; P.tk = g; return { ok: 1, g }; }
export function prizes(P, n, now, day, rnd = Math.random) {
  if (!P.tg) return { why: 'gone' }; const G = GAMES[P.tk] || GAMES.shoot; n = Math.max(0, Math.min(G.max, Number.isInteger(n) ? n : 0, Math.floor((now - P.tg) / G.each))); delete P.tg; delete P.tk;
  const got = []; for (let j = 0; j < (G === GAMES.bowl ? 1 + Math.floor(n / 6) : Math.max(1, n)); j++) { let u = rnd() * 100; const k = TOYS.find(([, w]) => (u -= w) < 0)?.[0] || 'ybead'; got.push(k); }
  if (n === G.max && P[G.day] !== day) { P[G.day] = day; got.push(G.top); } for (const k of got) P.bag[k] = (P.bag[k] || 0) + 1; return { ok: 1, n, got };
}
// 🍕 v = のせた もの（1つ 3もじ: しゅるい・よこ・たて）
export const PIZZA = { price: 80, food: 45, max: 20 }, pizzaOk = (v) => typeof v === 'string' && /^(?:[0-7][0-9a-z]{2}){1,20}$/.test(v);
export function buyFood(P, q, k, v, now) {
  if (k === 'pizza') { if (!pizzaOk(v)) return { why: 'item' }; if (!nearDoor(q, k)) return { why: 'far' }; if (P.money < PIZZA.price) return { why: 'short' }; P.money -= PIZZA.price; const up = Math.min(100, P.hun + PIZZA.food) - P.hun; P.hun += up; q.s = [k, v, now]; return { ok: 1, k, v, up }; }
  const f = Object.hasOwn(FOODS, k) && FOODS[k]; if (!f || !f.v[v]) return { why: 'item' }; if (!nearDoor(q, k)) return { why: 'far' };
  if (P.money < f.price) return { why: 'short' };
  P.money -= f.price; const up = Math.min(100, P.hun + f.food) - P.hun; P.hun += up; q.s = [k, v, now]; return { ok: 1, k, v, up };
}
