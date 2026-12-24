// しまづくりの きまり（みち・はな・そとの かざり・マイデザイン・いえと ふくの いろ）。サーバーと がめんで おなじ ものを つかう。
// ・みち p と かざり d は 1ますに 1つずつ。おいた ひとの もので、しまうと ざいりょうは ぜんぶ もどる（なんどでも ためせる）
// ・かざりは とおれる（だれかの みちを ふさがない）
import * as R from './rules.js?v=55';
import { isSong } from './song.js?v=26';

// みち。cost は 1ます ぶん。'm0'〜'm7' は おいた ひとの マイデザイン
export const PAVE = {
  cobble: { name: 'いしだたみ', cost: { stone: 1 } }, plank: { name: 'きの みち', cost: { wood: 1 } }, brick: { name: 'れんが', cost: { stone: 2 } },
  gravel: { name: 'じゃり', cost: { stone: 1 } }, sandy: { name: 'すなの みち', cost: { stone: 1 } }, check: { name: 'いちまつ', cost: { stone: 2 } },
  petal: { name: 'はなびら', cost: { weed: 1 } }, tile: { name: 'みずいろタイル', cost: { stone: 2 } }, shellway: { name: 'かいがらの みち', cost: { shell: 1 } }, stump: { name: 'きりかぶの とびいし', cost: { wood: 1 } },
  // ふむと なる みち（1〜8 = ひくい〜たかい、song.js と おなじ おと）と スケートリンク（play-art.js）
  ...Object.fromEntries(['ド', 'レ', 'ミ', 'ソ', 'ラ', 'たかい ド', 'たかい レ', 'たかい ミ'].map((n, k) => ['note' + (k + 1), { name: 'おとの みち「' + n + '」', cost: { stone: 1 }, note: k + 1 }])),
  start: { name: 'かけっこの スタート', cost: { stone: 1 }, race: 1 }, goal: { name: 'かけっこの ゴール', cost: { stone: 1 }, race: 2 },
  rink: { name: 'スケートリンク', cost: { stone: 1, money: 5 }, ice: 1 },
  // ♨️ なぞった かたちの おんせんに なる。はいると つかる（ばしょから きまるので つうしん なし）。となりの ひとの おゆとも つながる
  spa: { name: 'みどりの おんせん', cost: { stone: 2, money: 10 }, spa: ['#7fd6c2', '#a8ebdb'] }, milkspa: { name: 'しろい おんせん', cost: { stone: 2, money: 10 }, spa: ['#d5e6ea', '#f3fafb'] }, rosespa: { name: 'さくらの おんせん', cost: { stone: 2, money: 10 }, spa: ['#f3b3c8', '#ffd5e1'] },
};
export const DESIGN_COST = { wood: 1, stone: 1 };
export const TINTS = ['#e8564a', '#ff9a3d', '#ffd23f', '#6cc065', '#45b8c9', '#4d86e0', '#a77be0', '#ff8fb8', '#fffaf0', '#6b4a35']; // かざりの いろ
export const PETALS = ['#ee4b4b', '#ffcf33', '#fffdf5', '#ff94bd', '#ff9340', '#a56be0', '#4f8df0', 'rainbow'];
export const PETAL_NAMES = ['あか', 'きいろ', 'しろ', 'ピンク', 'オレンジ', 'むらさき', 'あお', 'にじ'];
export const FLOWERS = { tulip: 'チューリップ', cosmos: 'コスモス', rose: 'バラ', pansy: 'パンジー' };
const money = (n, wood = 0, stone = 0) => ({ money: n, ...(wood && { wood }), ...(stone && { stone }) });
// tint = いろを えらべる、my = マイデザインを はれる、glow = よる ひかる、sit = すわれる、big = おおきい
export const DECOR = {
  fence: { name: 'さく', cost: { wood: 1 }, tint: 1 }, hedge: { name: 'いけがき', cost: { weed: 2 } }, wall: { name: 'いしの へい', cost: { stone: 2 } },
  lamp: { name: 'がいとう', cost: money(60, 0, 2), tint: 1, glow: 1 }, garland: { name: 'あかりの ガーランド', cost: money(40, 1), glow: 1 }, candle: { name: 'キャンドル', cost: money(30), glow: 1 },
  bench: { name: 'ベンチ', cost: money(50, 4), tint: 1, sit: 1 }, stool: { name: 'まるいす', cost: money(20, 2), tint: 1, sit: 1 }, parasol: { name: 'パラソル', cost: money(90, 3), tint: 1 },
  swing: { name: 'ブランコ', cost: money(160, 6), tint: 1, sit: 1, big: 1 }, tent: { name: 'テント', cost: money(180, 4), tint: 1, big: 1 }, fire: { name: 'たきび', cost: money(60, 5, 3), glow: 1 },
  flag: { name: 'はた', cost: money(50, 2), tint: 1, my: 1 }, board: { name: 'え の かんばん', cost: money(40, 3), my: 1 }, balloon: { name: 'ふうせん', cost: money(30), tint: 1 },
  arch: { name: 'はなの アーチ', cost: money(140, 6), tint: 1, big: 1 }, planter: { name: 'はなばこ', cost: money(40, 2), tint: 1 }, pond: { name: 'ちいさな いけ', cost: money(120, 0, 6), big: 1 },
  bird: { name: 'とりの すばこ', cost: money(70, 3), tint: 1 }, mill: { name: 'かざぐるま', cost: money(35, 1), tint: 1 }, bear: { name: 'くまの せきぞう', cost: money(200, 0, 10) }, snowman: { name: 'ゆきだるま', cost: money(80) }, net: { name: 'サッカー ゴール', cost: money(80, 3), tint: 1, big: 1 },
  shelllamp: { name: 'かいがらランプ', cost: { shell: 6, money: 20 }, glow: 1 }, sandcastle: { name: 'すなの おしろ', cost: { shell: 4 }, big: 1 },
  sakura: { name: 'さくら', cost: money(150), big: 1 }, momiji: { name: 'もみじ', cost: money(150), big: 1 }, pine: { name: 'かざりの もみのき', cost: money(220), big: 1, glow: 1 }, palm: { name: 'ヤシのき', cost: money(150), big: 1 },
};
export const FLOWER_COST = { money: 10 };
export const GARDEN_MAX = 2400, MINE_MAX = 900, STROKE = 48, GARDEN_REACH = 22, FLOWER_MAX = 420, MY_N = 8;
const isMy = (v) => /^m[0-7]$/.test(v || '');
const own = (o, k) => Object.hasOwn(o, k);
const TINT = /^[0-9]$/;
// code → { layer, cost, yard } か null
export function spec(code) {
  if (typeof code !== 'string' || code.length > 16) return null;
  if (own(PAVE, code)) return { layer: 'p', cost: PAVE[code].cost };
  if (isMy(code)) return { layer: 'p', cost: DESIGN_COST };
  const [k, v] = code.split(':');
  if (own(FLOWERS, k)) return /^[0-7]$/.test(v || '') ? { layer: 'd', flower: k, color: +v, ...(+v < 3 ? { cost: FLOWER_COST } : { cost: {}, yard: 1 }) } : null;
  if (!own(DECOR, k)) return null;
  const D = DECOR[k];
  if (v === undefined ? D.tint || D.my : !((D.tint && TINT.test(v)) || (D.my && isMy(v)))) return null;
  return { layer: 'd', cost: D.cost };
}
export const spaAt = (S, x, y) => { const c = S.garden.p.get(Math.floor(y) * S.W + Math.floor(x)); return (c && own(PAVE, c[0]) && PAVE[c[0]].spa) || null; };
export const kindOf = (code) => code.split(':')[0];
export const newGarden = () => ({ p: new Map(), d: new Map(), seen: [] });
export const gardenSize = (g) => g.p.size + g.d.size;

export function canPut(S, i) {
  if (!Number.isInteger(i) || i < 0 || i >= S.W * S.H || S.reserved?.has(i) || S.taken?.has(i)) return false;
  const g = S.g[i], o = S.o[i];
  if ((g !== R.G.GRASS && g !== R.G.SAND && g !== R.G.PLAZA) || (o !== R.O.NONE && o !== R.O.WEED)) return false;
  if (i === R.FEST_DOOR || i === R.FOOD_DOOR || i === R.GOODS_DOOR || i === S.coast?.start) return false;
  for (const id in S.sites) if (S.sites[id].door === i) return false;
  return i !== R.shopDoor(S);
}
const has = (P, k) => (k === 'money' ? P.money : P.bag[k] || 0);
const pay = (P, cost, s) => { for (const k in cost) if (k === 'money') P.money += s * cost[k]; else { P.bag[k] = (P.bag[k] || 0) + s * cost[k]; if (P.bag[k] <= 0) delete P.bag[k]; } };
export const affords = (P, code) => { const q = spec(code); return !!q && (q.yard ? (P.yard?.[code] || 0) > 0 : Object.keys(q.cost).every((k) => has(P, k) >= q.cost[k])); };
export function refund(P, code) { const q = spec(code); if (!q) return; if (q.yard) (P.yard ||= {})[code] = (P.yard[code] || 0) + 1; else pay(P, q.cost, 1); }

// おく。list の まえから じゅんに。かえす: { done: [ます], weeds: [くさを とった ます], why }
export function put(S, P, code, list) {
  const q = spec(code), g = S.garden, out = { done: [], weeds: [] }; if (!q) return { ...out, why: 'item' };
  const L = g[q.layer]; let mine = 0; for (const M of [g.p, g.d]) for (const c of M.values()) if (c[1] === P.id) mine++;
  for (const i of list) {
    const old = L.get(i);
    if (!canPut(S, i)) { out.why ||= 'target'; continue; }
    if (old && old[1] !== P.id) { out.why ||= 'owner'; continue; }
    if (old?.[0] === code) continue;
    if (!old && (mine >= MINE_MAX || gardenSize(g) >= GARDEN_MAX)) { out.why = 'max'; break; }
    if (old) refund(P, old[0]);
    if (!affords(P, code)) { if (old) { if (spec(old[0]).yard) P.yard[old[0]]--; else pay(P, spec(old[0]).cost, -1); } out.why = 'short'; break; }
    if (q.yard) { if (!--P.yard[code]) delete P.yard[code]; } else pay(P, q.cost, -1);
    if (!old) mine++;
    L.set(i, [code, P.id]); if (S.o[i] === R.O.WEED) { S.o[i] = R.O.NONE; out.weeds.push(i); }
    out.done.push(i);
  }
  return out;
}
// しまう（かざり → みちの じゅん）
export function lift(S, P, list) {
  const g = S.garden, out = { done: [] };
  for (const i of list) {
    const L = g.d.has(i) ? g.d : g.p, c = L.get(i); if (!c) continue;
    if (c[1] !== P.id) { out.why ||= 'owner'; out.who = c[1]; continue; }
    refund(P, c[0]); L.delete(i); out.done.push(i);
  }
  return out;
}
// くさちに もどす: なにも うえて いない はたけ と、じぶんの みち（ざいりょうは もどる）。はな・かざりは そのまま
export function grass(S, P, list) {
  const g = S.garden, out = { done: [], paves: [], soil: [] };
  for (const i of list) {
    const c = g.p.get(i);
    if (c) { if (c[1] !== P.id) { out.why ||= 'owner'; out.who = c[1]; continue; } refund(P, c[0]); g.p.delete(i); out.paves.push(i); }
    else if (S.g[i] === R.G.SOIL) { if (S.o[i] !== R.O.NONE) { out.why ||= 'crop'; continue; } S.g[i] = R.G.GRASS; out.soil.push(i); }
    else continue;
    out.done.push(i);
  }
  return out;
}
export const isFlower = (c) => !!c && own(FLOWERS, kindOf(c[0]));
export function wet(S, i, day) { const c = S.garden.d.get(i); if (!isFlower(c) || c[2] === day) return false; c[2] = day; return true; }
// となりどうしの 2りんから うまれる いろ
const MIX = { '0,2': 3, '0,1': 4, '1,2': 1, '3,4': 5, '2,5': 6, '4,6': 7 };
export const mixColor = (a, b, r) => MIX[[a, b].sort().join()] ?? (r < 0.5 ? a : b);
// あさ: おなじ しゅるいの はなが となりに いると、そばに あたらしい はなが さく（みずを あげた はなは さきやすい）
export function bloom(S, day) {
  const g = S.garden, born = [], fl = [...g.d].filter(([, c]) => isFlower(c)); let n = fl.length;
  for (const [i, c] of fl) {
    if (n >= FLOWER_MAX || gardenSize(g) >= GARDEN_MAX) break;
    const k = kindOf(c[0]), mates = [i - 1, i + 1, i - S.W, i + S.W].map((j) => [j, g.d.get(j)]).filter(([, q]) => q && kindOf(q[0]) === k);
    if (!mates.length) continue;
    const r = (s) => R.hash(S.seed, i, day, s), wetN = c[2] === day - 1 || mates.some(([, q]) => q[2] === day - 1);
    if (r(91) >= (wetN ? 0.34 : 0.07)) continue;
    const mate = mates[Math.floor(r(92) * mates.length)][1], spots = [];
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const j = i + v * S.W + u; if ((u || v) && canPut(S, j) && S.o[j] === R.O.NONE && !g.d.has(j) && !g.p.has(j)) spots.push(j); }
    if (!spots.length) continue;
    const j = spots[Math.floor(r(93) * spots.length)], code = k + ':' + mixColor(+c[0].split(':')[1], +mate[0].split(':')[1], r(94));
    g.d.set(j, [code, c[1]]); born.push([j, code]); n++;
  }
  return born;
}

// ---- すなはま ----
// まいあさ ちがう ところに かいがらが でる（ひとりずつ べつ。とりあいに ならず、くばる ことも ない）。さいごの 1つは てがみの びん
export const SHELL_N = 12;
let beach = { S: 0 };
export function shellSpots(S, day) {
  if (beach.S === S.seed && beach.day === day) return beach.l;
  if (beach.S !== S.seed) { // しまの まんなかから あるいて いける なみうちぎわ
    const start = Math.floor(S.H / 2) * S.W + S.W / 2 + 6 * S.W, seen = new Set([start]), all = [];
    for (const i of seen) for (const j of [i - 1, i + 1, i - S.W, i + S.W]) if (S.g[j] === R.G.WATER) { if (S.g[i] === R.G.SAND && all.at(-1) !== i) all.push(i); } else if (S.g[j] !== undefined && !seen.has(j)) seen.add(j);
    beach = { S: S.seed, all: all.sort((a, b) => a - b) };
  }
  const L = beach.all, l = [];
  for (let k = 0; k <= SHELL_N && L.length; k++) { // しまの まわりに ちらす
    const a = Math.floor(R.hash(S.seed, day, k, 71) * L.length);
    for (let q = 0; q < L.length; q++) { const i = L[(a + q) % L.length]; if (!l.includes(i) && !S.reserved?.has(i)) { l.push(i); break; } }
  }
  beach.day = day; return beach.l = l;
}
export const shoreOf = (P, day) => (P.shore?.day === day ? P.shore : { day, got: [] });
export function pickShell(S, P, v, day) {
  const mine = shoreOf(P, day); if (!Number.isInteger(v) || v < 0 || v > SHELL_N || mine.got.includes(v) || shellSpots(S, day)[v] === undefined) return null;
  P.shore = { day, got: [...mine.got, v] };
  if (v < SHELL_N) { P.bag.shell = (P.bag.shell || 0) + 1; return { k: 'shell' }; }
  const r = (s) => R.hash(S.seed, day, s, [...P.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 9973), code = Object.keys(FLOWERS)[Math.floor(r(1) * 4)] + ':' + (3 + Math.floor(r(2) * 4));
  (P.yard ||= {})[code] = (P.yard[code] || 0) + 1; return { code, note: Math.floor(r(3) * 12) };
}

// ---- じぶんの いろ（みんなに みえる） ----
export const DESIGN_PX = 16;
export const DESIGN_COLORS = ['#fffdf6', '#2d2a32', '#8a5a3a', '#d9a066', '#e8453c', '#ff8a3d', '#ffd23f', '#7fce5a', '#2f9e5b', '#8fe0e0', '#4aa3f0', '#3a56b8', '#a56be0', '#ff8fc0', '#ffd1dc', '#a9adb8'];
export const HOLDS = { none: 'なし', kite: 'たこ', balloon: 'ふうせん', umbrella: 'かさ', lantern: 'ちょうちん', pinwheel: 'かざぐるま', bubble: 'しゃぼんだま', sparkler: 'てもち はなび', guitar: 'ギター', trumpet: 'らっぱ', drum: 'たいこ', bell: 'すず' };
export const PLAYS = { guitar: 3, trumpet: 2, drum: 9, bell: 0 }; // 🎸 がっき → ねいろ（song.js。9 = たいこ） // てに もつもの（hold-art.js）
// 🌳 へんしん（かくれんぼ）。みんなの ちずに でなくなり、ちかくで おされると もとに もどる
export const FORMS = { none: 'もどる', tree: 'き', apple: 'りんごの き', rock: 'いわ', grass: 'くさ', box: 'プレゼント', snowman: 'ゆきだるま', lamp: 'がいとう', bear: 'くまの ぞう' };
export const FIND_REACH = 2.4;
export const hidden = (look) => !!look?.form && look.form !== 'none';
export const HATS = { none: 'なし', cap: 'キャップ', straw: 'むぎわら', crown: 'おうかん', ribbon: 'リボン', flower: 'はなかんむり', wizard: 'まほう', party: 'パーティー', knit: 'ニット', chef: 'コック', cat: 'ねこみみ', santa: 'サンタ', deer: 'トナカイ' };
export const ROOFS = ['#ff6b6b', '#ff9f45', '#ffc93c', '#6bcb77', '#3fb6b2', '#4d96ff', '#b388eb', '#ff9ac1', '#8a6a55', '#59606e', '#fff3e0', '#2f8f6b'];
export const WALLS = ['#fff4df', '#ffe1d6', '#ffeeb0', '#dff3d0', '#d5eef5', '#e6dcf7', '#c99a6b', '#b9bec7'];
export const DOORS = ['#9a6234', '#d9544a', '#f0a030', '#4f9e58', '#3f87c9', '#8a63c4', '#ff8fb5', '#f7f0e0'];
const DESIGN = /^[0-9a-f]{256}$/, range = (n) => (v) => Number.isInteger(v) && v >= 0 && v < n;
// 👕 おまちの ふくやさんで かう もの（かった ひとだけ きられる）。[なまえ, ねだん]
export const FITS = { dress: ['ワンピース', 400], overall: ['オーバーオール', 350], sailor: ['セーラーふく', 450], kimono: ['きもの', 700], hero: ['ヒーロー', 800], space: ['うちゅうふく', 900], stripe: ['しましま', 250], dino: ['きょうりゅう', 850], bee: ['みつばち', 600], tux: ['タキシード', 750] };
export const NEW_HATS = { pirate: ['かいぞく', 500], bunny: ['うさみみ', 300], frog: ['カエル', 350], astro: ['ヘルメット', 600], tophat: ['シルクハット', 450], beret: ['ベレーぼう', 250], mask: ['ヒーローの マスク', 400], dinoh: ['きょうりゅうの フード', 550], starb: ['ほしの カチューシャ', 300], shades: ['サングラス', 350] };
export const wearSlot = (k) => (typeof k !== 'string' ? null : own(FITS, k) ? 'fit' : own(NEW_HATS, k) ? 'hat' : null);
export const LOOK_OK = {
  fit: (v) => v === 'none' || wearSlot(v) === 'fit',
  hold: (v) => typeof v === 'string' && own(HOLDS, v), form: (v) => typeof v === 'string' && own(FORMS, v),
  song: (v) => v === null || isSong(v), // 🎵 げんかんの うた
  cl: (v) => range(ROOFS.length)(v) || isMy(v), hat: (v) => typeof v === 'string' && (own(HATS, v) || own(NEW_HATS, v)),
  rw: (v) => v === null || range(ROOFS.length)(v) || isMy(v), rf: (v) => v === null || range(ROOFS.length)(v) || isMy(v), // へやの かべ・ゆか（null = もとの かべがみ）
  roof: (v) => range(ROOFS.length)(v) || isMy(v), wall: (v) => range(WALLS.length)(v), door: (v) => range(DOORS.length)(v),
};
export const isDesign = (v) => typeof v === 'string' && DESIGN.test(v);
export const MAIL_MAX = 12; // 💌 えはがき。よむまで とっておける かず
// k = 'cl' など、または 'd0'〜'd7'（マイデザイン。null で けす）
export function setLook(P, k, v) {
  const L = (P.look ||= {});
  if (/^d[0-7]$/.test(k)) { if (v !== null && !(typeof v === 'string' && DESIGN.test(v))) return false; if (v === null) delete L[k]; else L[k] = v; return true; }
  if (!own(LOOK_OK, k) || !LOOK_OK[k](v)) return false;
  if ((k === 'fit' || k === 'hat') && wearSlot(v) && !P.wd?.includes(v)) return false;
  L[k] = v; return true;
}
