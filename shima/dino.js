// しまぐらし の きょうりゅうの しま。サーバーと がめんで おなじ ものを つかう。
// ・たまごを みつける → すで みんなで なでる → うまれる → きのみで おおきくなる → のれる
// ・きょうりゅうごとに いける ところが ちがう。ほぞんは その ひとの ぎょう P.dino だけ
// ・あるいて いる きょうりゅう・きのみ・かざんは とけいと たねから きまるので、くばらない
import * as R from './rules.js?v=54';
import { pathOn } from './town.js?v=7';
const TAU = Math.PI * 2;
export const W = 60, H = 46, CX = 30, CY = 22, START = { x: 30, y: 42.6 };
const blob = (x, y, rx, ry, cx = CX, cy = CY) => (Math.abs(x - cx) / rx) ** 2.4 + (Math.abs(y - cy) / ry) ** 2.4;
export const SAND = [27, 18.6], LAWN = [24.6, 16.2], PIER = { x: 28, y: 39, w: 4, h: 5 };
export const VOLC = { x: 30, y: 9.4, rx: 7, ry: 3.4 }, LAKE = { x: 14.5, y: 20, rx: 6.2, ry: 4.2 }, ISLET = { x: 14.5, y: 19.6, rx: 1.7, ry: 1.1 }, NEST = { x: 30, y: 25, r: 4.6 };
export const DOCK = { x: 27, y: 42 }, BOAT = [30, 41];
const oval = (q, x, y, k = 1) => ((x - q.x) / q.rx / k) ** 2 + ((y - q.y) / q.ry / k) ** 2 < 1;
export const onLawn = (x, y, k = 1) => blob(x, y, LAWN[0] * k, LAWN[1] * k) < 1;

// ---- きょうりゅう ----
export const KINDS = [
  { name: 'ティラノ', power: 'がおー！', e: '🌴', hint: 'おおきな きを ゆらせるよ', item: 'dfig' },
  { name: 'トリケラ', power: 'どーん！', e: '🪨', hint: 'おおきな いわを われるよ', item: 'dgem' },
  { name: 'ブラキオ', power: 'ぱくっ！', e: '🥥', hint: 'たかい ヤシの みに とどくよ', item: 'dcoco' },
  { name: 'プテラ', power: 'ばさばさ！', e: '🥚', hint: 'そらを とんで うみの すへ いけるよ', item: 'negg', fly: 1 },
  { name: 'プレシオ', power: 'ざぶーん！', e: '🐚', hint: 'みずの うえを およげるよ', item: 'dpearl', swim: 1 },
  { name: 'アンキロ', power: 'ぶんぶん！', e: '🦴', hint: 'しっぽで じめんを ほれるよ', item: 'dbone' },
];
export const COLORS = 5, RAINBOW = 5, MID = 3, BIG = 8, MAX = 12, WARM = 12, SLOTS = 8, BASKET = 9, RIDE = 1.6;
export const stage = (g) => (g >= BIG ? 2 : g >= MID ? 1 : 0), sizeOf = (g) => (g >= BIG ? 1 : g >= MID ? 0.5 + (g - MID) * 0.04 : 0.32 + g * 0.05);
// じぶんで はこぶ ところ: [しゅるい, x, y]（x, y = ばしょの まんなか。たつ ところは near）
export const FINDS = [
  [0, 43.5, 9.5], [0, 47.5, 12.5], [0, 39.5, 12],
  [1, 46.5, 18.5], [1, 50.5, 20.5], [1, 47.5, 23],
  [2, 41.5, 31.5], [2, 45.5, 29.5], [2, 48.5, 27.5],
  [5, 12.5, 28.5], [5, 16.5, 31], [5, 20.5, 33],
  [4, 14.5, 19.6], [4, 6.2, 41], [4, 55, 38.5],
  [3, 55.5, 5.5],
];
export const ROCK = { x: 55.5, y: 5.5, rx: 2.4, ry: 1.7 }; // うみの うえの す（とべる こだけ）
export const HIDES = [[25.5, 34.5], [35.5, 34], [22.5, 28.5], [37.5, 27.5], [19.5, 13.5], [24.5, 15.5], [36.5, 16.5], [41.5, 20.5], [9.5, 25.5], [30.5, 17.5], [40.5, 25.5], [16.5, 11.5]]; // たまごの かくれる くさ
export const BUSHES = [[26, 31], [33, 32], [21, 24], [38, 22], [24, 19], [35, 19.5], [44, 26], [18, 27], [11, 14], [22, 10], [42, 15], [29, 36], [36, 30], [8, 29], [51, 16], [25, 13]].map(([x, y]) => [x + 0.5, y + 0.5]);
export const REGROW = 45e3; // きのみが また なるまで

// ---- あるける ところ ----
const near = (list, x, y, r) => list.some((q) => Math.hypot(q.at(-2) - x, q.at(-1) - y) < r);
export const TREES = [];
for (let y = 6; y < 39; y++) for (let x = 5; x < 55; x++) {
  const X = x + 0.5, Y = y + 0.5, u = R.hash(91, x, y, 5); if (!onLawn(X, Y, 0.95) || u > (Math.hypot(X - 30, (Y - 25) * 1.2) > 14 ? 0.34 : 0.1)) continue;
  if (oval(VOLC, X, Y, 1.35) || oval(LAKE, X, Y, 1.35) || Math.hypot(X - NEST.x, Y - NEST.y) < NEST.r + 2 || (Math.abs(X - 30) < 2.4 && Y > 24) || near(FINDS, X, Y, 2.2) || near(HIDES, X, Y, 1.7) || near(BUSHES, X, Y, 1.7) || TREES.some(([a, b]) => Math.hypot(a - x, b - y) < 2.3)) continue;
  TREES.push([x, y, Math.floor(R.hash(91, x, y, 6) * 3)]);
}
const SOLID = new Uint8Array(W * H), put = (x, y) => { SOLID[Math.floor(y) * W + Math.floor(x)] = 1; };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (oval(VOLC, x + 0.5, y + 0.5) || oval(LAKE, x + 0.5, y + 0.5)) put(x, y);
for (const [x, y] of TREES) put(x, y); for (const [x, y] of BUSHES) put(x, y); for (const [k, x, y] of FINDS) if (k < 3) put(x, y);
const land = (x, y) => blob(x + 0.5, y + 0.5, SAND[0] * 0.97, SAND[1] * 0.97) < 1 || (x >= PIER.x && x < PIER.x + PIER.w && y >= PIER.y && y < PIER.y + PIER.h);
const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !SOLID[y * W + x] && land(x, y);
const OPEN = new Uint8Array(W * H); { const q = [[Math.floor(START.x), Math.floor(START.y)]]; OPEN[q[0][1] * W + q[0][0]] = 1; while (q.length) { const [x, y] = q.pop(); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(x + u, y + v) && !OPEN[(y + v) * W + x + u]) { OPEN[(y + v) * W + x + u] = 1; q.push([x + u, y + v]); } } }
export const walkable = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < W && y < H && !!OPEN[y * W + x]; };
const inMap = (x, y) => x >= 1.5 && y >= 2.5 && x < W - 1.5 && y < H - 1;
const wet = (x, y) => { const X = Math.floor(x) + 0.5, Y = Math.floor(y) + 0.5; return inMap(X, Y) && ((oval(LAKE, X, Y) || !land(Math.floor(x), Math.floor(y))) && !oval(ROCK, X, Y, 1.2)); };
export const canGo = (k, x, y) => (KINDS[k]?.fly ? inMap(x, y) : walkable(x, y) || (!!KINDS[k]?.swim && wet(x, y))); // k = のって いる しゅるい（-1 = あるき）
export const route = (k, sx, sy, goals) => pathOn(W, (x, y) => canGo(k, x, y), sx, sy, goals);
export function landing(x, y) { let best = null; for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) if (OPEN[v * W + u]) { const d = Math.hypot(u + 0.5 - x, v + 0.5 - y); if (!best || d < best[0]) best = [d, u + 0.5, v + 0.5]; } return [best[1], best[2]]; }
// (x, y) の となりで たてる ところ
export function beside(k, x, y, r = 2.1) { const out = []; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const X = Math.floor(x + u) + 0.5, Y = Math.floor(y + v) + 0.5, d = Math.hypot(X - x, Y - y); if (d <= r && d > 0.6 && canGo(k, X, Y)) out.push([X, Y]); } return out; }

// ---- たまご ----
export const slotAt = (s) => { const a = s * TAU / SLOTS + 0.4; return [NEST.x + Math.cos(a) * 2.7, NEST.y + Math.sin(a) * 2.1]; };
export const fresh = () => ({ l: [], b: 0, day: -1, f: 0, h: [] }); // l = [しゅるい, いろ, おおきさ]、b = きのみ、f = その日 みつけた もの、h = たまごの くさ
const hashId = (id) => { let h = 7; for (let k = 0; k < id.length; k++) h = (h * 31 + id.charCodeAt(k)) >>> 0; return h % 100003; };
export function dayOf(P, day) { // まいあさ くさと たからが もどる。はじめての ひとは さんばしの ちかく
  const D = (P.dino ||= fresh()); if (D.day === day) return D; const id = hashId(P.id), n = HIDES.length, a = D.l.length || D.e ? Math.floor(R.hash(id, day, 1, 71) * n) : 0, b = (a + 1 + Math.floor(R.hash(id, day, 2, 71) * (n - 1))) % n; D.day = day; D.f = 0; D.h = [a, b]; return D;
}
export function newKind(D, u) { const have = D.l.map((q) => q[0]), rest = KINDS.map((_, k) => k).filter((k) => !have.includes(k)), pool = rest.length ? rest : KINDS.map((_, k) => k); return pool[Math.min(pool.length - 1, Math.floor(u * pool.length))]; }
export const close = (q, x, y, r = 2.7) => Math.hypot(q.x - x, q.y - y) <= r;
export const bushOn = (last, now) => !(now - last < REGROW);

// ---- しまを あるく きょうりゅう ----
const PASTURE = []; for (let k = 0; PASTURE.length < 48 && k < 4000; k++) { const x = 8 + R.hash(5, k, 1, 9) * 44, y = 9 + R.hash(5, k, 2, 9) * 27; if (onLawn(x, y, 0.92) && [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([u, v]) => walkable(x + u, y + v)) && Math.hypot(x - NEST.x, y - NEST.y) > NEST.r && !near(PASTURE, x, y, 2.6)) PASTURE.push([x, y]); }
const STEP = 9000;
export function roam(id, j, now) {
  const h = hashId(id), [X, Y] = PASTURE[(h + j * 7) % PASTURE.length], u = now / STEP + h * 0.37 + j * 0.61, n = Math.floor(u), f = Math.min(1, (u - n) / 0.45), at = (n) => { const x = X + (R.hash(h, j, n, 41) - 0.5) * 3, y = Y + (R.hash(h, j, n, 42) - 0.5) * 3; return walkable(x, y) ? [x, y] : [X, Y]; }, a = at(n), b = at(n + 1);
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, go: f < 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.1, face: b[0] >= a[0] ? 1 : -1 };
}

// ---- 🌋 かざん（とけいで どーん。いろとりどりの ひが とぶだけ） ----
export const BLOW = 150e3, BLOW_MS = 14e3;
export const blast = (now) => { const v = now % BLOW; return v < BLOW_MS ? v : -1; };
