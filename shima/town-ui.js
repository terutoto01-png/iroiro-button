// 🎡 おまちの しまの がめん。しまと おなじ canvas に かく（on の あいだ main.js は しまを かかない）
import * as R from './rules.js?v=55';
import * as T from './town.js?v=8';
import * as Art from './town-art.js?v=8';
import * as More from './town-more.js?v=5';
import { FIT, FIT_BACK, NEW_HAT, drawBalloon } from './town-wear.js?v=6';
import { drawPet } from './mate-art.js?v=30';
import { PETS, PET_WEAR } from './mates.js?v=30';
import { wearSlot } from './garden.js?v=33';
import * as Play from './town-play.js?v=7';
import { furArt, itemIcon } from './art.js?v=39';
import * as Ride from './town-ride.js?v=3';
import { coinHTML } from './coin.js?v=31';
import { forget, setView, stamp } from './draw.js?v=11';
import { grass, treeCols } from './turn-art.js?v=28';
const S = 48, SAYS = ['きょうは いい ひだね', 'アイス たべた？', 'かんらんしゃ たのしいよ', 'かぐやさんは まいあさ かわるよ', 'ドーナツ だいすき！', 'おまちへ ようこそ', 'うえから しまが みえるよ', 'また あそびに きてね'];
const NAME = Object.fromEntries(R.DEX.flatMap((g) => g.items));

// kit = main.js の どうぐ { person, tree, lamp, tint, lerp, screen, night, dusk, hour, cold, air, sky, mood }
export function townView({ state, bag, send, notice, sound, now, id, emoji, who, ui, kit, walkTo, moods, changed }) {
  const nav = document.querySelector('#town'), sheet = document.querySelector('#voyage article'), peers = new Map();
  let on = false, me = null, again = null, busy = 0, ride = null, sent = 0, press = null, mark = null, said = null, pick = '', top = false, food = null, rail = null, wait = null, pond = false, cast = null, spin = null, game = null, chug = 0, toots = [], flies = [], notes = [], lit = [], hops = [], tapped = [-1, 0], swipe = null;
  // ひろい がめんの あそびは、あそぶ ときに はじめて よみこむ（メモリの せつやく）
  const LOAD = { shoot: () => import('./town-shoot.js?v=6'), bowl: () => import('./town-bowl.js?v=5'), pizza: () => import('./town-pizza.js?v=5') }, mods = {};
  const load = async (k) => { try { return (mods[k] ||= await LOAD[k]()); } catch { notice('つながりを たしかめて もういちど'); return null; } };
  const frame = (title) => { wipe(); ui.frame('town', title); sheet.querySelector('header button').onclick = shut; }, shut = () => { wipe(); ui.close(); }, wipe = () => { for (const c of sheet.querySelectorAll('canvas')) c.width = c.height = 0; }; // まえの えを すぐ かえす
  const say = (a, o = {}) => send({ t: 'town', a, ...(me && { x: +me.x.toFixed(2), y: +me.y.toFixed(2) }), ...ware(me), ...o }), ware = (q) => ({ ...(q?.k >= 0 && { k: q.k, g: q.g }), ...(q?.b >= 0 && { b: q.b }) }); // カートと ふうせんも おぼえて おく
  const el = (tag, cls, html, to = sheet) => { const q = document.createElement(tag); if (cls) q.className = cls; if (html) q.innerHTML = html; to.append(q); return q; };
  const btn = (html, label, go, cls = '') => { const b = el('button', cls, html, nav); b.setAttribute('aria-label', label); b.onclick = () => { sound.pop(); go(); }; return b; };
  function bar() {
    nav.textContent = '';
    if (game?.kind === 'pizza') { const g = game; if (g.ready) return void btn('😋 たべる　' + T.PIZZA.price, 'たべる', eat, 'go'); if (g.baking) return void btn('🔥 やいて いるよ', 'やいて いる', () => {}, 'go dim'); btn('🚪', 'やめる', () => { game = null; show(true); }); const u = btn('↩️', 'ひとつ もどす', () => g.back()); u.disabled = !g.v; btn('🔥 やく', 'やく', () => g.bake(), 'go').disabled = !g.v; return; }
    if (game) { if (!game.over) btn('🚪 おわる', 'おわる', () => game.stop(), 'go'); else if (game.won) { const k = game.kind, { cost } = T.GAMES[k]; btn((k === 'bowl' ? '🎳' : '🎯') + ' もういっかい ' + cost, 'もういっかい', () => say('shoot', { g: k }), 'go').disabled = bag().money < cost; btn('👋 おしまい', 'おしまい', quitGame, 'go'); } return; }
    if (rail) { btn('✋', 'きもち', moods); btn('🚂 ぽっぽー', 'きてきを ならす', toot, 'go'); btn('⬇️ おりる', 'おりる', leave, 'go'); return; }
    if (pond) { btn('✋', 'きもち', moods); const hot = cast && cast.hit; btn(!cast ? '🎣 なげる' : hot ? '🎣 ひっぱる！' : '🎣 まってね', 'つりざお', hook, 'go' + (hot ? ' hot' : cast ? ' dim' : '')); btn('👣', 'つりを おしまいに する', () => { quitPond(); bar(); }); return; }
    if (ride || spin) { btn('✋', 'きもち', moods); btn('⬇️ おりる', 'おりる', leave, 'go'); return; }
    if (me.k >= 0) { btn('✋', 'きもち', moods); btn('🗺️', 'おまちの ちず', places, 'map'); btn('🔔 ぷっぷー', 'ならす', honk, 'go'); btn('⬇️ おりる', 'カートを おりる', () => say('kart', { k: -1 }), 'go'); return; }
    btn('✋', 'きもち', moods); btn('🗺️ どこ いく？', 'おまちの ちず', places, 'map'); btn('🏝️<b> かえる</b>', 'しまに かえる', () => visit('boat'), 'go');
  }
  function show(v) { on = v; nav.hidden = !v; document.body.classList.toggle('intown', v); document.body.classList.toggle('inride', !!(v && (ride || game))); changed(); if (v) bar(); }
  function goTown() { // ふなつきばまで あるいて ふねに のる
    const site = state().sites?.wharf; if (!site || !R.finished('wharf', site)) return notice('🚢 おおきな ふなつきばを つくると いけるよ');
    shut(); walkTo(site.door, () => say('in'));
  }
  function close(keep) { shut(); again = keep && on && me ? (spin ? { x: T.doorOf('merry')[0], y: T.doorOf('merry')[1], ...ware(me) } : { x: me.x, y: me.y, ...ware(me) }) : null; swipe = null; flies = []; notes = []; spin = ride = rail = wait = cast = null; if (!again) game = null; pond = false; me = null; peers.clear(); show(false); }
  function home() { say('out'); close(); forget(); sound.chime(); notice('🏝️ ただいま！'); }

  // ---- あるく ----
  const stop = () => { me.path = []; me.job = null; };
  const quitPond = () => { const had = cast; pond = false; cast = null; if (had) { me.f = null; mv(); } };
  // ---- きしゃ ----
  const whistle = (v = 1) => { for (const [f, w] of [[0, 0], [0.32, 0.34]]) for (const q of [587, 740]) sound.tone(q, w ? 0.55 : 0.24, 'triangle', 0.07 * v, f, q * 0.97); };
  function toot() { if (performance.now() - chug < 900) return; chug = performance.now(); whistle(); toots.push([rail.n, performance.now()]); say('toot'); }
  // ---- つり ----
  function hook() { if (!cast) return throwLine(); if (cast.hit && !cast.sent) { cast.sent = performance.now(); say('reel', { b: cast.f[2] }); } else if (!cast.hit) sound.tone(300, 0.08, 'sine', 0.08); }
  function throwLine() { if (performance.now() - busy < 700) return; busy = performance.now(); me.path = []; say('cast'); }
  function angle() { if (!cast) return; const n = now(); if (cast.sent) { if (performance.now() - cast.sent > 4000) { cast = null; bar(); } return; } if (!cast.hit && n >= cast.f[2]) { cast.hit = true; bar(); sound.tone(700, 0.09, 'square', 0.06); sound.tone(980, 0.14, 'square', 0.06, 0.1); } if (n > cast.f[2] + T.BITE_MS) { cast = null; me.f = null; mv(true); bar(); notice('💨 にげちゃった。もういっかい！'); } }
  function visit(k) {
    shut(); quitPond(); wait = null; if (LOAD[k]) load(k); if (k === 'train') { const d = (q) => { const [x, y] = T.doorOf(q); return Math.hypot(x - me.x, y - me.y); }; k = d('south') < d('north') ? 'south' : 'north'; }
    bar(); me.job = k; if (k === 'pond') { const free = T.SPOTS.filter(([x, y]) => ![...peers.values()].some((o) => Math.hypot(o.x - x - 0.5, o.y - y - 0.5) < 0.8)), p = T.route(me.x, me.y, free.length ? free : T.SPOTS); if (p) me.path = p; if (!p?.length) arrive(); return; }
    if (T.nearDoor(me, k, 1.1)) { me.path = []; return arrive(); } const p = T.route(me.x, me.y, [T.PLACES[k].door]); if (p) me.path = p; else me.job = null; }
  function arrive() {
    const k = me.job; me.job = null; if (!k) return; const p = T.PLACES[k]; me.face = p.x + p.w / 2 >= me.x ? 1 : -1; mv();
    if (k === 'pond') { pond = true; bar(); return throwLine(); } if (p.st >= 0) { wait = k; if (T.trainWait(now()) > 0) notice('🚂 きしゃを まっているよ'); return; }
    if (k === 'boat') return home(); if (k === 'wheel') { if (performance.now() - busy > 2500) { busy = performance.now(); say('ride'); } return; }
    if (k === 'fur') { pick = ''; return shop(); } if (k === 'cloth') { pick = ''; return closet(); } if (k === 'petshop') { pick = ''; return pets(); } if (k === 'shoot' || k === 'bowl') return booth(k); if (k === 'merry') { if (performance.now() - busy > 2500) { busy = performance.now(); say('merry'); } return; } if (k === 'pizza') return cook(); if (k === 'kart') return karts(); if (k === 'balloon') return balloons(); if (k === 'piano') return notice('🎹 おしたり ふんだり すると なるよ'); stall(k);
  }
  const mv = (drop) => { sent = performance.now(); say('mv', pond && !drop ? {} : { f: 0 }); }; // つって いる あいだの「とまった」で いとを きらない
  function step(dt, t) {
    if (ride) { if (now() >= ride.end) leave(); else { const h = T.phase(ride.k, now()); if (!top && h > 0.46 && h < 0.54) { top = true; sound.yay(); notice('🎉 いちばん うえだよ！'); } } return; }
    if (rail) { const q = T.seatAt(rail, now()); if (Math.abs(q.x - me.x) > 0.004) me.face = q.x > me.x ? 1 : -1; me.x = q.x; me.y = q.y; if (now() >= rail.end) leave(); else if (T.trainWait(now()) > 0 && T.trainWait(now()) < 1.2e3 && t - chug > 5000) { chug = t; whistle(0.6); } return; }
    if (spin) { const q = T.horseAt(spin.m, now()); me.x = T.MERRY.x + (q.x - T.MERRY.x) * 0.35; me.y = T.MERRY.y; tune(); if (now() >= spin.end) leave(); return; }
    if (wait && t - busy > 1500) { const q = T.nearTrain(me, now()); if (q.d < 3) { busy = t; say('train', { n: q.n }); } }
    if (pond) angle();
    let left = R.SPEED * dt * (me.k >= 0 ? T.KART_SPEED : 1); me.go = false; while (me.path.length && left > 0) { const [x, y] = me.path[0], dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.02) me.face = dx > 0 ? 1 : -1; me.go = true; if (d <= left) { me.x = x; me.y = y; me.path.shift(); left -= d; me.wk += d; } else { me.x += dx / d * left; me.y += dy / d * left; me.wk += left; left = 0; } }
    if (me.go && t - sent > 170) mv(); if (me.was && !me.go) mv(); me.was = me.go; if (!me.path.length && me.job) arrive();
  }
  // おるごーる（とけいに あわせるので、いっしょに のると おなじ きょくが きこえる）
  const TUNE = [72, 76, 79, 84, 79, 76, 74, 77, 81, 79, 0, 76, 72, 76, 79, 83, 81, 77, 76, 74, 71, 72, 0, 0], BASS = [48, 55, 55, 50, 57, 57, 48, 55, 55, 43, 55, 50], hz = (n) => 440 * 2 ** ((n - 69) / 12); let beat = -1;
  function tune() { const b = Math.floor(now() / 290); if (b === beat) return; beat = b; const a = TUNE[b % 24], d = BASS[b % 12]; if (a) sound.tone(hz(a), 0.4, 'triangle', 0.075); sound.tone(hz(d), 0.22, 'sine', b % 3 ? 0.03 : 0.06); }
  let gotOff = null; // おりた ばしょ。サーバーの へんじ（pos）が おくれて きても、そのあと えらんだ いきさきを けさない
  function leave() { getOff(); if (me) gotOff = { x: me.x, y: me.y, t: performance.now() }; }
  function getOff() { if (spin) { say('off'); spin = null; [me.x, me.y] = T.doorOf('merry'); stop(); show(true); return sound.chime(); } if (rail) { const at = T.landing(rail, now()); say('off'); rail = null; [me.x, me.y] = at; stop(); bar(); return sound.chime(); } if (!ride) return; say('off'); ride = null; const q = who(id); if (q) [me.x, me.y] = T.doorOf('wheel'); show(true); sound.chime(); }

  // ---- 🏎️ カート・🎈 ふうせん・🎹 ピアノ ----
  const HORN = [[392, 494], [880, 1175], [196, 165], [659, 880], [523, 784], [147, 110]];
  function beep(k, q, v = 1) { HORN[k].forEach((f, j) => sound.tone(f, 0.15, k === 5 ? 'sawtooth' : 'square', 0.05 * v, j * 0.17)); const t = performance.now(); T.FOLK.forEach((_, n) => { const p = T.folkAt(n, now()); if (Math.hypot(p.x - q.x, p.y - q.y) < 4.5) hops[n] = t; }); }
  function honk() { if (performance.now() - chug < 550) return; chug = performance.now(); beep(me.k, me); say('honk'); }
  function key(n, v = 1) { const t = performance.now(), p = T.PLACES.piano; lit[n] = t; notes.push({ n, t, x: (p.x + n + 0.4) * S, y: (p.y + 0.9) * S }); if (notes.length > 24) notes.shift(); const f = hz([72, 74, 76, 77, 79, 81, 83, 84][n]); sound.tone(f, 0.55, 'triangle', 0.16 * v); sound.tone(f * 2, 0.28, 'sine', 0.05 * v); }
  function press_(n) { if (tapped[0] === n && performance.now() - tapped[1] < 90) return; tapped = [n, performance.now()]; key(n); say('key', { n }); }
  function steps(t) { // けんばんを ふんだら なる（みんなの ぶんも それぞれの がめんで）
    for (const o of [me, ...peers.values()]) { const n = o.r && now() < o.r.end ? -1 : T.keyAt(o.x, o.y); if (n === o.kn) continue; o.kn = n; if (n >= 0 && !(o === me && rail)) key(n, o === me ? 1 : 0.6); }
  }
  function karts() { frame('🏎️ カート'); el('p', 'mkNote', 'ただで のれるよ。⭐を 8こ あつめると<br>1にち 1かい コイン ' + T.LAP + '！'); const g = el('div', 'mkGrid snackGrid kartGrid'); T.KARTS.forEach((name, k) => { const b = ui.button(g, '', () => { if (performance.now() - busy < 1200) return; busy = performance.now(); say('kart', { k }); }), p = el('canvas', '', '', b); p.width = p.height = 132; const q = p.getContext('2d'); q.scale(1.42, 1.42); Ride.drawKart(q, k, 46, 70, {}); el('small', '', name, b); b.setAttribute('aria-label', name); }); }
  function balloons() { frame('🎈 ふうせんやさん'); el('p', 'mkNote', 'もって あるけるよ。おうちにも かざれるよ　' + coinHTML + ' ' + T.BALLOON); const g = el('div', 'mkGrid snackGrid kartGrid'), poor = bag().money < T.BALLOON; T.BALLOONS.forEach(([name], v) => { const b = ui.button(g, '', () => { if (performance.now() - busy < 2000) return; busy = performance.now(); say('balloon', { v }); }), p = el('canvas', '', '', b); p.width = p.height = 132; const q = p.getContext('2d'); q.translate(66, 68); q.scale(2.1, 2.1); drawBalloon(q, v, 0, 2, 1); el('small', '', name, b); b.setAttribute('aria-label', name); b.disabled = poor; }); if (poor) el('p', 'mkNote', 'おかねが たりないよ。しまで やさいを うろう'); }
  function release() { flies.push({ v: me.b, x: me.x, y: me.y, t: performance.now() }); delete me.b; say('fly'); sound.tone(500, 0.5, 'sine', 0.1, 0, 1500); notice('🎈 ばいばーい！'); }

  // ---- 🎯 まとあて ----
  async function cook() { if (!(await load('pizza')) || !on || game) return; if (bag().money < T.PIZZA.price) notice('おかねが たりないよ。ピザは ' + T.PIZZA.price); else { forget(); game = mods.pizza.pizzaGame({ max: T.PIZZA.max, sound, changed: bar }); stop(); press = null; show(true); notice('🍕 すきな ものを のせてね　' + T.PIZZA.price); } }
  function eat() { if (performance.now() - busy < 1500) return; busy = performance.now(); say('food', { k: 'pizza', v: game.v }); }
  function quitGame() { game = null; show(true); if (me.c) notice('🎁 けいひんは かばんに いれたよ'); }
  function booth(k) {
    const G = T.GAMES[k], B = k === 'bowl'; load(k); frame(B ? '🎳 ボウリング' : '🎯 まとあて'); el('p', 'mkNote', B ? 'おした ほうへ ボールが ころがるよ。3かいせん！<br>ぜんぶ たおすと 1にち 1かい おおきな ピン！' : 'ボール 10こ。あてた かずだけ けいひんが もらえるよ<br>ぜんぶ あてると 1にち 1かい おおきな くま！'); const g = el('div', 'mkGrid snackGrid'); for (const k of ['ybead', 'ycar', 'yrobo', G.top]) { const d = el('div', 'gift', '', g); d.append(itemIcon(k, R.ITEMS[k])); }
    const f = ui.footer(), b = ui.button(f, '', () => { if (performance.now() - busy < 1500) return; busy = performance.now(); say('shoot', { g: k }); }, 'ok'); b.innerHTML = (B ? '🎳' : '🎯') + ' あそぶ　' + coinHTML + ' ' + G.cost; b.disabled = bag().money < G.cost;
  }
  // ---- 👕 ふくやさん・🐾 ペットやさん ----
  function goods(title, note, stock, info, mine, paint, act, wear) {
    const B = bag(); if (!stock.includes(pick)) pick = stock[0]; frame(title); el('p', 'mkNote', note); const cv = el('canvas', 'furPic wearPic'); cv.width = 440; cv.height = 250; const [name, price] = info(pick), has = mine.includes(pick), row = el('div', 'offer'); el('span', '', name + '<small>' + (has ? 'もう もっているよ' : 'しちゃく してみたよ') + '</small>', row);
    const b = ui.button(row, '', () => { if (has) { wear(pick); return; } if (performance.now() - busy < 2500) return; busy = performance.now(); b.disabled = true; say(act, { k: pick }); }, 'ok'); b.innerHTML = has ? '👕 つける' : coinHTML + ' ' + price + ' かう'; b.disabled = !has && B.money < price; if (b.disabled) el('p', 'mkNote', 'あと ' + coinHTML + (price - B.money) + ' で かえるよ');
    const g = el('div', 'mkGrid furGrid' + (stock.length === 6 ? ' six' : '')); for (const k of stock) { const q = ui.button(g, '', () => { pick = k; sound.pop(); goods(title, note, stock, info, mine, paint, act, wear); }, k === pick ? 'sel' : ''), p = el('canvas', '', '', q); p.width = p.height = 120; paint(p.getContext('2d'), k); el('small', '', mine.includes(k) ? 'もってる' : coinHTML + info(k)[1], q); q.setAttribute('aria-label', info(k)[0]); }
  }
  const icon = (g, k) => { g.translate(60, 66); if (FIT[k]) { g.scale(3, 3); FIT_BACK[k]?.(g, 0); FIT[k](g, 0); } else { g.translate(0, 18); g.scale(2.5, 2.5); emoji(g, who(id).av, 0, 0, 30); NEW_HAT[k](g, 0); } };
  function closet() { shown = 'wear'; goods('👕 ふくやさん', 'まいあさ しなものが かわるよ', T.wearOf(state(), state().day), T.wearInfo, bag().wd || [], icon, 'wear', (k) => { if (kit.wear(wearSlot(k), k)) { sound.chime(); notice('👕 きがえたよ！'); } }); }
  function pets() {
    const Q = kit.pet(id); if (!Q) { frame('🐾 ペットやさん'); el('p', 'mkNote', 'ペットと いっしょに くらそう。はじめの 1ぴきは ただ！'); const g = el('div', 'mkGrid snackGrid'); ['dog', 'cat', 'rabbit', 'penguin'].forEach((k, n) => { const c = el('canvas', '', '', el('div', 'gift', '', g)); c.width = c.height = 120; drawPet(c.getContext('2d'), { k, c: n === 3 ? 4 : 2 - n, p: 0, s: 0 }, 54, 100, { k: 2.3 }); }); return void ui.button(ui.footer(), '🐾 おむかえする', () => kit.adopt(), 'ok'); }
    shown = 'pet'; goods('🐾 ペットやさん', PETS[Q.k] + 'に つけて みよう', Object.keys(PET_WEAR), (k) => PET_WEAR[k], bag().pw || [], (g, k) => drawPet(g, { ...Q, h: k }, 52, 104, { k: 2.4 }), 'pw', (k) => { send({ t: 'pet', a: 'look', h: k }); const l = bag().pet.l[Q.k]; l.h = k; sound.chime(); notice('🐾 にあうね！'); });
  }
  // ---- 🗺️ いきさき ----
  const PINS = [['merry', '🐴', 17, 8], ['wheel', '🎡', 28, 8], ['north', '🚂', 39, 7], ['bowl', '🎳', 50, 8], ['fur', '🛋️', 10, 17.5], ['pizza', '🍕', 22, 20], ['cloth', '👕', 43, 20], ['petshop', '🐾', 54, 18.5], ['shoot', '🎯', 10, 30], ['soft', '🍦', 32, 33], ['pond', '🎣', 53, 29.5], ['kart', '🏎️', 20, 39], ['balloon', '🎈', 32, 20.5], ['piano', '🎹', 46.5, 40], ['boat', '🚢', 36.5, 44]];
  function places() {
    frame('🗺️ おまちの ちず'); const box = el('div', 'twMap'), cv = el('canvas', '', '', box); cv.width = 768; cv.height = 576; const g = cv.getContext('2d'); g.scale(0.25, 0.25); Art.drawGround(g, 0, kit.cold() ? ['#eef4fa', '#d3e0ea'] : grass(), kit.cold(), 0, 0, 64 * S, 48 * S); Play.drawRails(g); Play.drawPond(g, 0, kit.cold());
    for (const [k, e, x, y] of PINS) { const b = ui.button(box, e, () => { sound.pop(); visit(k === 'north' ? 'train' : k); }); b.style.left = x / 64 * 100 + '%'; b.style.top = y / 48 * 100 + '%'; const t = { north: 'きしゃ', soft: 'おやつ', boat: 'ふね', merry: 'おうま', wheel: 'かんらん', bowl: 'ボウル', piano: 'ピアノ' }[k] || T.PLACES[k].name.replace('やさん', ''); b.setAttribute('aria-label', t); el('small', '', t, b); }
    for (const [pid, o] of [...peers, [id, me]]) { const f = el('i', pid === id ? 'me' : '', who(pid).av, box); f.style.left = o.x / 64 * 100 + '%'; f.style.top = o.y / 48 * 100 + '%'; }
  }

  // ---- かいもの ----
  let shown = '', painter = 0;
  function shop() {
    const S_ = state(), stock = T.stockOf(S_, S_.day), B = bag(); if (!stock.includes(pick)) pick = stock[0]; shown = S_.day + ':' + B.money;
    frame('🛋️ かぐやさん'); el('p', 'mkNote', 'まいあさ しなものが かわるよ'); const cv = el('canvas', 'furPic'); cv.width = 440; cv.height = 300;
    const it = R.ITEMS[pick], have = B.bag[pick] || 0, row = el('div', 'offer'); el('span', '', NAME[pick] + '<small>' + (have ? '🎒 ' + have : 'おうちに かざれるよ') + '</small>', row);
    const b = ui.button(row, '', () => { if (performance.now() - busy < 2500) return; busy = performance.now(); b.disabled = true; say('fur', { k: pick }); }, 'ok'); b.innerHTML = coinHTML + ' ' + it.town + ' かう'; b.disabled = B.money < it.town;
    if (b.disabled) el('p', 'mkNote', 'あと ' + coinHTML + (it.town - B.money) + ' で かえるよ');
    const grid = el('div', 'mkGrid furGrid'); for (const k of stock) { const q = ui.button(grid, '', () => { pick = k; sound.pop(); shop(); }, k === pick ? 'sel' : ''); q.append(itemIcon(k, R.ITEMS[k])); el('small', '', coinHTML + R.ITEMS[k].town, q); q.setAttribute('aria-label', NAME[k]); }
  }
  function stall(k) {
    const f = T.FOODS[k], B = bag(); food = k; shown = k; frame(T.PLACES[k].name); el('p', 'mkNote', 'どれに する？　' + coinHTML + ' ' + f.price); const grid = el('div', 'mkGrid snackGrid');
    f.v.forEach(([name], v) => { const b = ui.button(grid, '', () => { if (performance.now() - busy < 2500) return; busy = performance.now(); say('food', { k, v }); shut(); }); const p = el('canvas', '', '', b); p.width = p.height = 132; const g = p.getContext('2d'); g.translate(66, 124); Art.drawSnack(g, k, v, 0, 0, 2.85); el('small', '', name, b); b.disabled = B.money < f.price; });
    if (B.money < f.price) el('p', 'mkNote', 'おかねが たりないよ。しまで やさいを うろう');
  }
  function message(m) {
    if (m.t === 'at') { if (m.at !== 'town') peers.delete(m.id); return; }
    if (m.t === 'tw') {
      if (m.toot >= 0) { if (on) { const q = T.carOf(m.toot, 0, now()), d = Math.hypot(q.x - me.x, q.y - me.y); toots.push([m.toot, performance.now()]); whistle(d < 12 ? 0.8 : 0.3); } return; }
      if (m.key >= 0 || m.honk >= 0 || m.fly >= 0) { const o = peers.get(m.id); if (!on || !o) return; const far = Math.hypot(o.x - me.x, o.y - me.y); if (m.key >= 0) key(m.key, far < 14 ? 0.7 : 0.2); else if (m.honk >= 0) beep(m.honk, o, far < 14 ? 0.7 : 0.2); else { flies.push({ v: m.fly, x: m.x, y: m.y, t: performance.now() }); delete o.b; } return; }
      if (m.id === id) { if (!on) return; if (m.r?.n >= 0) { if (!rail) { rail = m.r; wait = null; stop(); quitPond(); shut(); bar(); whistle(); notice('🚂 しゅっぱつ しんこう！'); } } else if (m.r?.m >= 0) { if (!spin) { spin = m.r; stop(); press = null; shut(); show(true); sound.chime(); notice('🐴 しゅっぱつ！'); } } else if (m.r) { if (!ride) { ride = m.r; top = false; stop(); press = null; shut(); show(true); sound.chime(); notice('🎡 しゅっぱつ！'); } } me.s = m.s; me.f = m.f; me.c = m.c; me.b = m.b; if (me.k !== m.k) { me.k = m.k; me.g = 0; bar(); } return; }
      if (m.out) return void peers.delete(m.id); const t = performance.now(); let o = peers.get(m.id); if (!o) peers.set(m.id, o = { x: m.x, y: m.y, buf: [], wk: 0, face: 1 });
      if (!m.m) { if (m.r && on && !o.r) notice(who(m.id).av + (m.r.m >= 0 ? ' が おうまに のったよ' : m.r.n >= 0 ? ' が きしゃに のったよ' : ' が かんらんしゃに のったよ')); o.r = m.r; o.k = m.k; o.b = m.b; o.s = m.s; o.f = m.f; o.c = m.c; if (m.c && on && now() - m.c[1] < 900) notice(who(m.id).av + ' が ' + NAME[m.c[0]] + (m.c[2] ? 'を つったよ！' : 'を もらったよ！')); } o.buf.push([t, m.x, m.y]); if (o.buf.length > 20) o.buf.shift(); return;
    }
    if (m.a === 'in') {
      me = { x: m.x, y: m.y, path: [], job: null, wk: 0, face: 1, kn: T.keyAt(m.x, m.y), ...(again && ware(again)) }; ride = null; peers.clear(); for (const [k, q] of m.all) peers.set(k, { x: q.x, y: q.y, buf: [[performance.now(), q.x, q.y]], wk: 0, face: 1, r: q.r, s: q.s, f: q.f, c: q.c, k: q.k, b: q.b, kn: T.keyAt(q.x, q.y) });
      shut(); const back = again; again = null; show(true); if (game?.over && !game.won) say('prize', { n: game.hits }); /* つながりが きれて いた */ if (!back) { sound.yay(); notice('🎡 おまちに ついたよ！'); } return;
    }
    if (m.a === 'far') { const was = on || again; close(); if (was) notice('🏝️ しまに もどったよ'); return; }
    if (!on) return;
    if (m.a === 'pos') { const o = gotOff; gotOff = null; if (o && performance.now() - o.t < 5000 && Math.hypot(m.x - o.x, m.y - o.y) < 0.3) return; me.x = m.x; me.y = m.y; stop(); return; }
    if (m.a === 'shoot') { busy = 0; if (!m.ok) return notice(m.why === 'short' ? 'おかねが たりないよ' : 'もうすこし ちかくへ'); shut(); stop(); press = null; const made = (k, M) => { forget(); game = M[k + 'Game']({ balls: T.BALLS, sound, emoji, done: (n) => { bar(); say('prize', { n }); } }); show(true); sound.chime(); }; if (mods[m.g]) made(m.g, mods[m.g]); else load(m.g).then((M) => { if (on && !game && M) made(m.g, M); }); return; }
    if (m.a === 'prize') { if (!game) return; if (!m.ok) { quitGame(); return notice('🎁 けいひんは かばんを みてね'); } game.prize(m); if (m.n) sound.yay(); return bar(); }
    if (m.a === 'star') { me.g = m.g; let n = 0; for (let k = 0; k < 8; k++) n += m.g >> k & 1; sound.tone(hz([72, 74, 76, 79, 81, 84, 86, 88][n - 1]), 0.3, 'triangle', 0.18); sound.tone(hz([76, 79, 81, 84, 86, 88, 91, 93][n - 1]), 0.4, 'triangle', 0.12, 0.09); me.cheer = performance.now(); return notice('⭐ あと ' + (8 - n) + 'こ'); }
    if (m.a === 'lap') { me.g = 0; me.z = performance.now() + T.REST; me.cheer = performance.now(); sound.yay(); return notice('🎉 ⭐ ぜんぶ あつめた！' + (m.up ? '　コイン ＋' + m.up : '')); }
    if (m.a === 'kart') { busy = 0; if (!m.ok) return notice('もうすこし ちかくへ'); if (m.k >= 0) { me.k = m.k; me.g = 0; stop(); shut(); beep(m.k, me); notice('🏎️ いきたい ところを おしてね'); } else { delete me.k; sound.chime(); } return bar(); }
    if (m.a === 'cast') { if (m.ok) { cast = { f: m.f, hit: false }; me.f = m.f; me.face = m.f[0] >= me.x ? 1 : -1; sound.tone(500, 0.18, 'sine', 0.1, 0, 180); bar(); } else { pond = false; bar(); } return; }
    if (m.a === 'reel') { cast = null; me.f = null; bar(); if (!m.ok) return notice('💨 にげちゃった。もういっかい！'); (m.k === 'pgold' ? sound.yay : sound.chime)(); return notice(m.k === 'pboot' ? '👢 ながぐつが つれちゃった！' : '🎉 ' + NAME[m.k] + 'が つれた！　' + m.cm + 'センチ'); }
    if (m.a === 'merry') { busy = 0; if (m.why === 'full') notice('🐴 まんいんだよ。すこし まってね'); return; }
    if (m.a === 'train') { if (!m.ok && m.why === 'full') notice('🚂 まんいんだよ。つぎの きしゃを まとう'); return; }
    busy = 0;
    if (!m.ok) { notice({ short: 'おかねが たりないよ', day: 'あさに なって しなものが かわったよ', have: 'もう もっているよ', far: 'もうすこし ちかくへ' }[m.why] || 'もういちど'); if (ui.page === 'town' && m.a === 'fur') shop(); return; }
    if (m.a === 'wear' || m.a === 'pw') { sound.yay(); notice('🎉 ' + (m.a === 'wear' ? T.wearInfo(m.k) : PET_WEAR[m.k])[0] + (m.a === 'wear' ? (wearSlot(m.k) === 'fit' ? 'を きたよ！' : 'を つけたよ！') : 'を つけたよ！')); if (ui.page === 'town') setTimeout(() => { if (on && ui.page === 'town') (m.a === 'wear' ? closet : pets)(); }, 250); return; }
    if (m.a === 'balloon') { me.b = m.v; shut(); sound.yay(); return notice('🎈 じぶんを おすと そらへ とばせるよ'); }
    if (m.a === 'fur') { sound.yay(); notice('🎉 ' + NAME[m.k] + 'を かったよ！ おうちに かざろう'); if (ui.page === 'town') shop(); }
    if (m.a === 'food' && m.k === 'pizza') { game = null; show(true); sound.yay(); return notice('😋 おいしい！' + (m.up ? '　🍙 ＋' + Math.round(m.up) : '')); }
    if (m.a === 'food') { sound.chime(); notice('😋 ' + T.FOODS[m.k].v[m.v][0] + 'の ' + T.FOODS[m.k].name + '！' + (m.up ? '　🍙 ＋' + Math.round(m.up) : '')); }
  }

  // ---- さわる ----
  const LOOK = { kart: [0.8, 4], balloon: [1.6, 4], merry: [3.2, 5], bowl: [2.5, 4], pizza: [2.3, 4], wheel: [3.8, 7], fur: [2.5, 4], cloth: [2.5, 4], petshop: [2.5, 4], shoot: [2.3, 4], soft: [1.7, 3], donut: [1.7, 3], crepe: [1.7, 3], soda: [1.7, 3] }; // たてものの まえでは すこし うえを みる
  const lift = () => { let up = 0; for (const k in LOOK) { const [x, y] = T.doorOf(k), [n, r] = LOOK[k]; up = Math.max(up, n * Math.max(0, Math.min(1, 1.35 - Math.hypot(x - me.x, y - me.y) / r))); } return up * S; };
  function cam() { const { SW, SH, Z } = kit.screen(), vw = SW / Z, vh = SH / Z, m = 3 * S, fit = (v, half, size) => (half * 2 >= size + 2 * m ? size / 2 : Math.max(half - m, Math.min(size + m - half, v))); return { SW, SH, Z, vw, vh, cx: fit(me.x * S, vw / 2, T.W * S), cy: fit(me.y * S - 20 - Math.max(0, Math.min(lift(), vh / 2 - 125 / Z - 20)), vh / 2, T.H * S) }; }
  const spot = (px, py) => { const q = cam(); return [((px - q.SW / 2) / q.Z + q.cx) / S, ((py - q.SH / 2) / q.Z + q.cy) / S]; };
  function down(px, py, pid) {
    if (game) { const { SW, SH } = kit.screen(); game.tap(px, py, SW, SH); return; } if (!me || ride || rail || spin) return; const [x, y] = spot(px, py), n = now(); if (pond && (cast || Math.hypot((x - T.POND.x) / T.POND.rx, (y - T.POND.y) / T.POND.ry) < 1)) return hook();
    for (let v = 0; v < T.TRAINS; v++) for (let k = 0; k < 4; k++) { const q = T.carOf(v, k, n); if (Math.hypot(q.x - x, q.y - 0.4 - y) < 1.1) { sound.pop(); if (T.nearTrain(me, n).d < 4 && T.nearTrain(me, n).n === v) { busy = performance.now(); quitPond(); say('train', { n: v }); } else visit('train'); return; } }
    if (me.b >= 0 && !pond && Math.abs(me.x - x) < 0.6 && y < me.y + 0.3 && y > me.y - 2.6) return release();
    { const k = T.keyAt(x, y); if (k >= 0) { swipe = pid; press_(k); return; } }
    const tall = { kart: 1.2, balloon: 3, pond: 0.4, cloth: 2.2, petshop: 2.2, shoot: 2.2, merry: 4, bowl: 2, pizza: 2, south: 1.6, north: 1.6, fur: 2.2, soft: 2.6, donut: 2.6, crepe: 2.6, soda: 2.6, wheel: 7.6, boat: 1.6 };
    for (const [k] of peers) { const o = peers.get(k); if (!o.r && Math.hypot(o.x - x, o.y - 0.6 - y) < 0.55) { moods(); return; } }
    for (let v = 0; v < T.FOLK.length; v++) { const q = T.folkAt(v, n); if (Math.hypot(q.x - x, q.y - 0.5 - y) < 0.7) { said = { v, t: performance.now(), s: SAYS[(v + Math.floor(n / 9000)) % SAYS.length] }; for (let k = 0; k < 5; k++) sound.tone(420 + Math.random() * 340, 0.06, 'triangle', 0.07, k * 0.075, 320 + Math.random() * 480); return; } }
    for (const k in T.PLACES) { const p = T.PLACES[k]; if (x > p.x - 0.2 && x < p.x + p.w + 0.2 && y > p.y - tall[k] && y < p.y + p.h + 0.3) { sound.pop(); return visit(k); } }
    press = { pid, at: 0 }; aim(x, y);
  }
  function aim(x, y) { if (!T.walkable(x, y)) return; const p = T.route(me.x, me.y, [[x, y]]); if (!p) return; if (pond) { quitPond(); bar(); } wait = null; me.job = null; me.path = p; mark = { x: Math.floor(x), y: Math.floor(y), t: performance.now() }; }
  function drag(px, py, pid) { if (swipe === pid && on && me && !game) { const k = T.keyAt(...spot(px, py)); if (k >= 0 && k !== tapped[0]) press_(k); return; } if (!press || press.pid !== pid || !me || ride || rail || spin || game) return; const t = performance.now(); if (t - press.at < 120) return; press.at = t; const [x, y] = spot(px, py); if (mark && mark.x === Math.floor(x) && mark.y === Math.floor(y)) return; aim(x, y); }

  // ---- え ----
  const snackOf = (s) => { if (!s) return null; const u = (now() - s[2]) / T.SNACK_MS; return u < 1 ? [s[0], s[1], Math.max(0.15, 1 - Math.floor(u * 6) / 6)] : null; };
  const snack = (c, s, x, y) => { if (s[0] !== 'pizza') return Art.drawSnack(c, s[0], s[1], x, y, 0.72, s[2]); c.save(); c.translate(x, y - 9); More.drawPizza(c, s[1], 15, s[2]); c.restore(); };
  function walker(c, pid, o, t) { const n = now(); if (o.f && n < o.f[2] + T.BITE_MS + 1500) { o.face = o.f[0] >= o.x ? 1 : -1; Play.drawFloat(c, o.x * S, o.y * S, o.face, o.f, t, n, pid === id); } const gone = performance.now(), dx = o.x - (o.px ?? o.x), dy = o.y - (o.py ?? o.y), dtm = Math.max(1, gone - (o.pt || gone)); o.px = o.x; o.py = o.y; o.pt = gone; if (Math.hypot(dx, dy) > 0.004) { o.way = Math.abs(dx) >= Math.abs(dy) * 0.8 ? 0 : dy > 0 ? 1 : 2; o.gt = gone; } o.sw = (o.sw || 0) + (Math.max(-30, Math.min(30, -dx / dtm * 5200)) - (o.sw || 0)) * Math.min(1, dtm / 260);
    if (o.k >= 0) { const pet = kit.pet(pid); Ride.drawKart(c, o.k, o.x * S, o.y * S, { way: o.way, face: o.face, roll: o.wk * 5, go: gone - (o.gt || -999) < 120, t }, (g) => { if (pet) drawPet(g, pet, -o.face * (o.way ? 17 : 19), -12, { t, face: o.face, wk: 0, sit: 1, k: 0.85 }); kit.person(g, 0, 0, pid, 0, o.face, false, t); }); } else kit.person(c, o.x * S, o.y * S, pid, o.wk, o.face, pid === id, t);
    if (o.b >= 0) Ride.drawHeld(c, o.b, o.x * S, o.y * S - (o.k >= 0 ? 12 : 0), -o.face, o.sw, t); const s = snackOf(o.s); if (s) snack(c, s, o.x * S + o.face * 17, o.y * S - 7); if (o.c && n - o.c[1] < T.SHOW_MS) trophy(c, o, (n - o.c[1]) / T.SHOW_MS, t); }
  function trophy(c, o, f, t) { const k = Math.min(1, f * 7), e = k < 1 ? k * (1.9 - 0.9 * k) : 1, u = o.c[0] === 'pboot' ? 58 : 52 + Math.min(1, o.c[2] / 90) * 40, X = o.x * S, Y = o.y * S - 74; c.save(); c.globalAlpha = Math.min(1, (1 - f) * 6); c.translate(X, Y); c.scale(e, e); c.fillStyle = 'rgba(255,245,180,.6)'; for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 + t / 1500; c.beginPath(); c.moveTo(0, -u * 0.4); c.arc(0, -u * 0.4, u * 0.85, a, a + 0.32); c.fill(); } c.rotate(Math.sin(t / 90) * 0.12); c.translate(-u / 2, 0); furArt(c, o.c[0], u, {}); c.restore(); }
  let last = 0;
  function paint(c, t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; const { SW, SH, dpr } = kit.screen(), n = now(), night = kit.night(), dusk = kit.dusk(), cold = kit.cold();
    const riders = [...peers].filter(([, o]) => o.r && o.r.k >= 0 && n < o.r.end).map(([k, o]) => [o.r.k, k, o.r.end]);
    step(dt, t); if (!on) return;
    if (game) { c.setTransform(dpr, 0, 0, dpr, 0, 0); return game.paint(c, SW, SH, t, (g, k, x, y, u) => { g.save(); g.translate(x, y); if (k === 'ykuma' || k === 'ypin') { g.translate(u * 0.11, 0); u *= 0.78; } furArt(g, k, u, {}); g.restore(); }); }
    if (ride) {
      const list = [id, ...riders.filter((q) => q[0] === ride.k && Math.abs(q[2] - ride.end) < 2000).map((q) => q[1])].sort();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); return Art.drawRide(c, SW, SH, t, n, ride.k, night, dusk, list.map((k) => ({ draw(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); kit.person(g, 0, 0, k, 0, 1, false, t); const q = k === id ? me : peers.get(k), f = snackOf(q?.s); if (f) snack(g, f, 17, -7); g.restore(); } })), emoji, cold);
    }
    const { Z, vw, vh, cx, cy } = cam(), x0 = cx - vw / 2, y0 = cy - vh / 2, x1 = cx + vw / 2, y1 = cy + vh / 2; c.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * (SW / 2 - cx * Z), dpr * (SH / 2 - cy * Z)); setView(c.canvas, x0, y0, x1, y1, dpr * Z, t);
    const lawn = cold ? ['#eef4fa', '#d3e0ea'] : grass(); Art.drawGround(c, t, lawn, cold, x0, y0, x1, y1); Play.drawRails(c); Play.drawPond(c, t, cold); steps(t); Ride.drawPiano(c, lit, t);
    if (mark && t - mark.t < 600) { c.strokeStyle = `rgba(255,255,255,${1 - (t - mark.t) / 600})`; c.lineWidth = 4; c.beginPath(); c.roundRect(mark.x * S + 3, mark.y * S + 3, S - 6, S - 6, 10); c.stroke(); }
    const L = [], see = (x, y, m = 2) => x > x0 / S - m && x < x1 / S + m && y > y0 / S - 1 && y < y1 / S + m + 1, put = (y, f) => L.push([y, f]);
    for (const [x, y, k] of T.TREES) if (see(x, y)) put(y + 0.8, () => kit.tree(x * S + 24, y * S + 24, treeCols(77 + k, x * 64 + y, false)));
    for (const [x, y] of T.LAMPS) if (see(x, y)) put(y + 0.75, () => kit.lamp(x + 0.5, y + 0.5)); for (const [x, y, k] of T.BEDS) if (see(x, y)) put(y + 0.8, () => Art.drawBed(c, x, y, k)); for (const [x, y] of T.BENCHES) if (see(x, y)) put(y + 0.8, () => Art.drawBench(c, x, y));
    const f = T.PLACES.fur, shopOn = (k, stock) => { const f = T.PLACES[k]; if (x1 > (f.x - 1) * S && x0 < (f.x + f.w + 1) * S && y0 < (f.y + f.h + 1) * S && y1 > (f.y - 2) * S) put(f.y + f.h, () => Art.drawShop(c, k, stock, night)); }; { const s = state(); shopOn('fur', T.stockOf(s, s.day)); const w = T.wearOf(s, s.day); shopOn('cloth', [w[0], w[3], w[1], w[4]]); shopOn('petshop', Object.keys(PET_WEAR).slice(s.day % 7, s.day % 7 + 4)); } put(32, () => Art.drawBooth(c, t, night, emoji)); put(14, () => More.drawHall(c, night)); put(37, () => Ride.drawGarage(c)); put(27, () => Ride.drawSeller(c, t, emoji)); const hunt = me.k >= 0 && !rail && !spin && !(t < me.z); if (hunt) put(0, () => Ride.drawStars(c, me.g || 0, t, x0, y0, x1, y1)); put(19, () => More.drawPizzeria(c, t, night)); { const on_ = [...peers].filter(([, o]) => o.r?.m >= 0 && n < o.r.end).map(([k, o]) => [o.r.m, k]); if (spin) on_.push([spin.m, id]); put(13, () => More.drawMerry(c, t, n, night, (k, g, x, y, face) => { if (k === 1 || k === 4) return emoji(g, k === 1 ? '🐰' : '🐻', x, y - 32, 36); const p = on_.find((q) => q[0] === k); if (p) kit.person(g, x, y, p[1], 0, face, false, t); })); }
    for (const k in T.FOODS) put(T.PLACES[k].y + 1.95, () => Art.drawStall(c, k, t, night, emoji, me.s && me.s[0] === k && n - me.s[2] < 1500));
    for (const k of ['south', 'north']) put(T.PLACES[k].y + 1, () => Play.drawStation(c, k, night)); put(29.95, () => Play.drawPondSign(c));
    const sit = [...peers].filter(([, o]) => o.r?.n >= 0 && n < o.r.end).map(([k, o]) => [k, o.r]); if (rail) sit.push([id, rail]);
    for (let v = 0; v < T.TRAINS; v++) for (let k = 0; k < 4; k++) { const q = T.carOf(v, k, n); if (see(q.x, q.y, 3)) put(q.y + 0.4, () => Play.drawCar(c, v, k, q, t, (g, s, x, y) => { if (k === 3) return emoji(g, ['🐨', '🐻', '🐼', '🐸'][v * 2 + s], x, y - 20, 36); const p = sit.find(([, r]) => r.n === v && r.c === (k - 1) * 2 + s); if (!p) return; g.save(); g.beginPath(); g.rect(x - 40, y - 90, 80, 86); g.clip(); g.translate(x, y); g.scale(0.92, 0.92); kit.person(g, 0, 0, p[0], 0, me.face, false, t); g.restore(); })); }
    put(24.95, () => Art.drawClock(c, kit.hour(), night)); put(13, () => Art.drawWheel(c, t, n, night, riders.map(([k, pid]) => [k, who(pid).av]), emoji)); put(46, () => Art.drawBoat(c, t, emoji)); put(37.9, () => Art.drawFlags(c, t));
    for (let v = 0; v < T.FOLK.length; v++) { const q = T.folkAt(v, n); if (see(q.x, q.y)) put(q.y, () => folk(c, v, q, t)); }
    for (const [pid, o] of peers) { kit.lerp(o, t); if (!(o.r && n < o.r.end)) put(o.y, () => walker(c, pid, o, t)); } if (!rail && !spin) put(me.y + 0.001, () => walker(c, id, me, t));
    for (const [pid, o] of [...peers, [id, me]]) { const p = kit.pet(pid); if (!p || (pid === id ? rail || spin : o.r && n < o.r.end) || o.k >= 0) continue; const q = kit.follow(pid, o, t); put(q.y, () => drawPet(c, p, q.x * S, q.y * S, { t, face: q.face, wk: q.go ? q.wk : 0, sit: !q.go, k: 1.2 })); }
    L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();
    for (let v = 0; v < T.TRAINS; v++) { const q = T.carOf(v, 0, n); if (see(q.x, q.y, 9)) Play.drawSmoke(c, v, n); }
    notes = notes.filter((q) => t - q.t < 1100); Ride.drawNotes(c, notes, t); flies = flies.filter((q) => Ride.drawFly(c, q, t)); if (hunt) Ride.drawPointer(c, me.x * S, me.y * S, me.g || 0, t); if (t - me.cheer < 900) for (let j = 0; j < 12; j++) { const f = (t - me.cheer) / 900, a = j * 2.4; Ride.star(c, me.x * S + Math.cos(a) * f * 90, me.y * S - 40 + Math.sin(a) * f * 70, 8 * (1 - f) + 2, ['#ffd23f', '#ff8fb8', '#7fc4ff'][j % 3]); }
    toots = toots.filter((q) => t - q[1] < 1500); for (const [v, s] of toots) { const q = T.carOf(v, 0, n); bubble(c, 'ぽっぽー！', q.x * S, q.y * S - 62 - (t - s) * 0.012, Math.min(1, (t - s) / 120)); }
    if (wait) { const s = Math.ceil(T.trainWait(n) / 1000); bubble(c, s ? 'きしゃが くるまで ' + s : 'きしゃが きたよ', me.x * S, me.y * S - 66, 1); }
    // よる
    c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); if (night > 0.02 || dusk > 0.02) { c.globalCompositeOperation = 'multiply'; c.fillStyle = kit.tint(night, dusk); c.fillRect(0, 0, SW, SH); } c.restore();
    if (night > 0.05) {
      c.save(); c.globalCompositeOperation = 'lighter'; const glow = (x, y, r, a, col = '255,200,110') => { if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a * night})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
      for (const [x, y] of T.LAMPS) glow((x + 0.5) * S, (y + 0.5) * S - 52, 110, 0.5); for (const k of ['fur', 'cloth', 'petshop']) for (const d of [70, 266]) glow(T.PLACES[k].x * S + d, T.PLACES[k].y * S + 108, 95, 0.55); glow(12 * S, 30 * S + 20, 170, 0.45); glow(T.MERRY.x * S, T.MERRY.y * S - 90, 210, 0.5); for (const d of [60, 230]) glow(45 * S + d, 11 * S + 66, 90, 0.5); glow(22 * S, 17 * S + 20, 85, 0.5); for (const k in T.FOODS) glow((T.PLACES[k].x + 1.5) * S, T.PLACES[k].y * S + 20, 110, 0.5); glow(32 * S, 25 * S - 193, 60, 0.4); for (const k of ['south', 'north']) glow((T.PLACES[k].x + 1.5) * S, T.PLACES[k].y * S + 6, 100, 0.5); for (let v = 0; v < T.TRAINS; v++) { const q = T.carOf(v, 0, n); glow((q.x + Math.cos(q.dir) * 1.5) * S, (q.y + Math.sin(q.dir) * 1.5) * S - 12, 105, 0.6, '255,235,160'); }
      const w = T.WHEEL, hue = ['255,150,190', '255,220,120', '140,220,255'][Math.floor(t / 1400) % 3]; glow(w.x * S, w.y * S, w.r * S * 1.45, 0.24, hue); c.restore();
    }
    if (said) { const q = T.folkAt(said.v, n), u = t - said.t; if (u > 3600) said = null; else bubble(c, said.s, q.x * S, q.y * S - 70, Math.min(1, u / 140)); }
    kit.sky(c, t, cx * Z, cy * Z);
  }
  function folk(c, v, q, t) { const X = q.x * S, Y = q.y * S, jump = t - (hops[v] ?? -1e9), hop = jump < 900 ? Math.abs(Math.sin(jump / 900 * Math.PI * 3)) * 26 : Math.abs(Math.sin(t / 170 + v)) * 5, e = R.GUESTS[T.FOLK[v][1]][0]; c.fillStyle = 'rgba(0,0,0,.17)'; c.beginPath(); c.ellipse(X, Y + 2, 16, 5, 0, 0, 7); c.fill(); c.save(); c.translate(X, Y - 20 - hop); c.scale(-q.face, 1); emoji(c, e, 0, 0, 42); c.restore(); }
  function bubble(c, s, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.font = '800 16px system-ui'; c.textAlign = 'center'; const w = c.measureText(s).width + 28; c.fillStyle = '#fffaf0'; c.strokeStyle = '#c9a26d'; c.lineWidth = 3; c.beginPath(); c.roundRect(-w / 2, -36, w, 34, 15); c.stroke(); c.fill(); c.beginPath(); c.moveTo(-7, -4); c.lineTo(0, 7); c.lineTo(7, -4); c.fill(); c.fillStyle = '#5f4326'; c.fillText(s, 0, -13); c.restore(); }
  function tick(t) { // みせの がめんの おおきな え。あさに なったら ならべなおす
    if (!on || ui.page !== 'town') return; const cv = sheet.querySelector('.furPic'); if (!cv) return; if (cv.classList.contains('wearPic')) return model(cv, t); if (shown !== state().day + ':' + bag().money) return shop();
    if (t - painter < 33) return; painter = t; const g = cv.getContext('2d'), it = R.ITEMS[pick], u = it.w > 1 ? 150 : 175; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 440, 300); g.fillStyle = '#ffeccb'; g.fillRect(0, 0, 440, 216); g.fillStyle = '#e4bd8a'; g.fillRect(0, 216, 440, 84); g.translate(220 - it.w * u / 2, it.wall ? 222 : 272); furArt(g, pick, u, { on: ['lamp', 'music'].includes(it.use), col: who(id).col, t });
  }
  function model(cv, t) { // しちゃく
    if (t - painter < 33) return; painter = t; const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = shown === 'pet' ? '#dff3d0' : '#ffe3ec'; g.fillRect(0, 0, 440, 250); g.fillStyle = shown === 'pet' ? '#b9dfa0' : '#f3b9cc'; g.beginPath(); g.ellipse(220, 218, 150, 26, 0, 0, 7); g.fill();
    if (shown === 'pet') { const Q = kit.pet(id); if (Q) drawPet(g, { ...Q, h: pick }, 210, 218, { t, k: 4.6, wag: 1 }); return; } g.translate(220, 214); g.scale(3.5, 3.5); kit.person(g, 0, 0, id, 0, 1, false, t, [wearSlot(pick), pick]);
  }
  // 🏠: のって いる・あそんで いる ものを ひとつ もどす（する ことが なければ false）
  function back(run) {
    if (!on || !me || !(game || rail || pond || ride || spin || me.k >= 0)) return false; if (!run) return true;
    if (game?.kind === 'pizza') { if (!game.baking || game.ready) { game = null; show(true); } } else if (game) { if (game.over) quitGame(); else game.stop(); } else if (rail || ride || spin) leave(); else if (pond) { quitPond(); bar(); } else say('kart', { k: -1 }); return true;
  }
  return { goTown, home, back, close, paint, down, drag, up: (pid) => { if (swipe === pid) swipe = null; if (press?.pid === pid) press = null; }, tick, message, resume() { if (again) send({ t: 'town', a: 'in', ...again }); }, nav, get on() { return on; }, get ride() { return ride || game; }, get spin() { return spin; }, get game() { return game; }, get rail() { return rail; }, get pond() { return pond; }, get cast() { return cast; }, get me() { return me; }, visit, peers, screenOf: (x, y) => { const q = cam(); return [(x * S - q.cx) * q.Z + q.SW / 2, (y * S - q.cy) * q.Z + q.SH / 2]; } };
}
