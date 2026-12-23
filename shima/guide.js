// 🐿️ はじめての てびき。いえを たてる ところから 1つずつ「つぎは」を だす（この たんまつだけ。つうしん なし・おわったら でない）
import * as R from './rules.js?v=30';
const STEPS = [
  ['build', '🏠 いえを たてよう'],
  ['plant', '🌱 はたけに たねを まこう'],
  ['water', '💧 おみずを あげよう'],
  ['hit', '🪵 木を きってみよう'],
  ['sell', '🏪 おみせで うってみよう'],
  ['map', '🗺️ ちずを ひらいて みよう'],
];
export function guide({ key, view, me, id, player, now, go, build, map, busy, sound, notice }) {
  const el = document.querySelector('#guide'); let n = null, shown = ''; const early = new Set(); // さきに やった こと（その ばんに なったら とばす）
  const save = () => { try { localStorage.setItem(key, n); } catch {} };
  const near = (ok) => { const V = view(); let best = -1, d = 1e9; for (let i = 0; i < V.o.length; i++) if (ok(i, V)) { const q = Math.hypot((i % V.W) + 0.5 - player.x, Math.floor(i / V.W) + 0.5 - player.y); if (q < d) { d = q; best = i; } } return best; };
  const seed = () => Object.keys(me().bag).find((k) => R.SEED_TO_CROP[k]);
  const dry = (i, V) => { const c = V.crop.get(i); return !!c && c.own === id && !R.cropRipe(V, c, now()) && !R.cropWet(c, now()); };
  const goods = () => R.ITEM_KEYS.some((k) => me().bag[k] > 0 && ['wood', 'apple', 'weed', 'stone'].includes(k));
  // いま できない ことは とばす（あめで ぬれて いる・たねが ない など）
  const can = { build: () => R.houseOf(view(), id) < 0 && me().bag.house > 0, plant: () => !!seed() && near((i, V) => V.g[i] === R.G.SOIL && !V.o[i]) >= 0, water: () => near(dry) >= 0, hit: () => true, sell: goods, map: () => true };
  function start() { // さいしょから はじめた ひと だけ
    const had = localStorage.getItem(key); n = had !== null ? +had : can.build() && me().money <= 50 ? 0 : STEPS.length; save();
  }
  function did(a) { if (n === null || n >= STEPS.length) return; const at = STEPS.findIndex(([k]) => k === a); if (at !== n) { early.add(a); return; } n = at + 1; save(); if (n >= STEPS.length) { sound.yay(); setTimeout(() => notice('🐿️ これで だいじょうぶ！ すきに くらしてね'), 500); } }
  function tick() {
    if (n === null) return; while (n < STEPS.length && (early.has(STEPS[n][0]) || !can[STEPS[n][0]]())) { n++; save(); }
    const text = n < STEPS.length && !busy() ? '🐿️ ' + STEPS[n][1] : ''; if (text === shown) return; shown = text; el.hidden = !text; el.textContent = text;
  }
  el.onclick = () => {
    const a = STEPS[n]?.[0]; if (!a) return; sound.pop();
    if (a === 'build') return build(); if (a === 'map') { did('map'); return map(); } if (a === 'sell') return go({ a: 'shop' });
    const i = a === 'plant' ? near((j, V) => V.g[j] === R.G.SOIL && !V.o[j]) : a === 'water' ? near(dry) : near((j, V) => V.o[j] === R.O.TREE); if (i >= 0) go({ a, i, k: a === 'plant' ? seed() : undefined, rep: a === 'hit' });
  };
  return { start, did, tick, busy, get step() { return n; } };
}
