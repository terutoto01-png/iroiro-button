// 🎡 おまちの しまの がめん。しまと おなじ canvas に かく（on の あいだ main.js は しまを かかない）
import * as R from './rules.js?v=49';
import * as T from './town.js?v=2';
import * as Art from './town-art.js?v=2';
import { furArt, itemIcon } from './art.js?v=33';
import { coinHTML } from './coin.js?v=25';
import { setView, stamp } from './draw.js?v=5';
import { grass, treeCols } from './turn-art.js?v=22';
const S = 48, SAYS = ['きょうは いい ひだね', 'アイス たべた？', 'かんらんしゃ たのしいよ', 'かぐやさんは まいあさ かわるよ', 'ドーナツ だいすき！', 'おまちへ ようこそ', 'うえから しまが みえるよ', 'また あそびに きてね'];
const NAME = Object.fromEntries(R.DEX.flatMap((g) => g.items));

// kit = main.js の どうぐ { person, tree, lamp, tint, lerp, screen, night, dusk, hour, cold, air, sky, mood }
export function townView({ state, bag, send, notice, sound, now, id, emoji, who, ui, kit, walkTo, moods, changed }) {
  const nav = document.querySelector('#town'), sheet = document.querySelector('#voyage article'), peers = new Map();
  let on = false, me = null, again = null, busy = 0, ride = null, sent = 0, press = null, mark = null, said = null, pick = '', top = false, food = null;
  const say = (a, o = {}) => send({ t: 'town', a, ...(me && { x: +me.x.toFixed(2), y: +me.y.toFixed(2) }), ...o });
  const el = (tag, cls, html, to = sheet) => { const q = document.createElement(tag); if (cls) q.className = cls; if (html) q.innerHTML = html; to.append(q); return q; };
  const btn = (html, label, go, cls = '') => { const b = el('button', cls, html, nav); b.setAttribute('aria-label', label); b.onclick = () => { sound.pop(); go(); }; return b; };
  function bar() {
    nav.textContent = '';
    if (ride) { btn('✋', 'きもち', moods); btn('⬇️ おりる', 'おりる', leave, 'go'); return; }
    btn('✋', 'きもち', moods); btn('🎡', 'かんらんしゃ', () => visit('wheel')); btn('🛋️', 'かぐやさん', () => visit('fur')); btn('🍦', 'アイスやさん', () => visit('soft')); btn('🏝️ かえる', 'しまに かえる', () => visit('boat'), 'go');
  }
  function show(v) { on = v; nav.hidden = !v; document.body.classList.toggle('intown', v); document.body.classList.toggle('inride', !!(v && ride)); changed(); if (v) bar(); }
  function goTown() { // ふなつきばまで あるいて ふねに のる
    const site = state().sites?.wharf; if (!site || !R.finished('wharf', site)) return notice('🚢 おおきな ふなつきばを つくると いけるよ');
    ui.close(); walkTo(site.door, () => say('in'));
  }
  function close(keep) { ui.close(); again = keep && on && me ? { x: me.x, y: me.y } : null; ride = null; me = null; peers.clear(); show(false); }
  function home() { say('out'); close(); sound.chime(); notice('🏝️ ただいま！'); }

  // ---- あるく ----
  const stop = () => { me.path = []; me.job = null; };
  function visit(k) { ui.close(); me.job = k; if (T.nearDoor(me, k, 1.1)) { me.path = []; return arrive(); } const p = T.route(me.x, me.y, [T.PLACES[k].door]); if (p) me.path = p; else me.job = null; }
  function arrive() {
    const k = me.job; me.job = null; if (!k) return; const p = T.PLACES[k]; me.face = p.x + p.w / 2 >= me.x ? 1 : -1; mv();
    if (k === 'boat') return home(); if (k === 'wheel') { if (performance.now() - busy > 2500) { busy = performance.now(); say('ride'); } return; }
    if (k === 'fur') { pick = ''; return shop(); } stall(k);
  }
  const mv = () => { sent = performance.now(); say('mv'); };
  function step(dt, t) {
    if (ride) { if (now() >= ride.end) leave(); else { const h = T.phase(ride.k, now()); if (!top && h > 0.46 && h < 0.54) { top = true; sound.yay(); notice('🎉 いちばん うえだよ！'); } } return; }
    let left = R.SPEED * dt; me.go = false; while (me.path.length && left > 0) { const [x, y] = me.path[0], dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.02) me.face = dx > 0 ? 1 : -1; me.go = true; if (d <= left) { me.x = x; me.y = y; me.path.shift(); left -= d; me.wk += d; } else { me.x += dx / d * left; me.y += dy / d * left; me.wk += left; left = 0; } }
    if (me.go && t - sent > 170) mv(); if (me.was && !me.go) mv(); me.was = me.go; if (!me.path.length && me.job) arrive();
  }
  function leave() { if (!ride) return; say('off'); ride = null; const q = who(id); if (q) [me.x, me.y] = T.doorOf('wheel'); show(true); sound.chime(); }

  // ---- かいもの ----
  let shown = '', painter = 0;
  function shop() {
    const S_ = state(), stock = T.stockOf(S_, S_.day), B = bag(); if (!stock.includes(pick)) pick = stock[0]; shown = S_.day + ':' + B.money;
    ui.frame('town', '🛋️ かぐやさん'); el('p', 'mkNote', 'まいあさ しなものが かわるよ'); const cv = el('canvas', 'furPic'); cv.width = 440; cv.height = 300;
    const it = R.ITEMS[pick], have = B.bag[pick] || 0, row = el('div', 'offer'); el('span', '', NAME[pick] + '<small>' + (have ? '🎒 ' + have : 'おうちに かざれるよ') + '</small>', row);
    const b = ui.button(row, '', () => { if (performance.now() - busy < 2500) return; busy = performance.now(); b.disabled = true; say('fur', { k: pick }); }, 'ok'); b.innerHTML = coinHTML + ' ' + it.town + ' かう'; b.disabled = B.money < it.town;
    if (b.disabled) el('p', 'mkNote', 'あと ' + coinHTML + (it.town - B.money) + ' で かえるよ');
    const grid = el('div', 'mkGrid furGrid'); for (const k of stock) { const q = ui.button(grid, '', () => { pick = k; sound.pop(); shop(); }, k === pick ? 'sel' : ''); q.append(itemIcon(k, R.ITEMS[k])); el('small', '', coinHTML + R.ITEMS[k].town, q); q.setAttribute('aria-label', NAME[k]); }
  }
  function stall(k) {
    const f = T.FOODS[k], B = bag(); food = k; shown = k; ui.frame('town', T.PLACES[k].name); el('p', 'mkNote', 'どれに する？　' + coinHTML + ' ' + f.price); const grid = el('div', 'mkGrid snackGrid');
    f.v.forEach(([name], v) => { const b = ui.button(grid, '', () => { if (performance.now() - busy < 2500) return; busy = performance.now(); say('food', { k, v }); ui.close(); }); const p = el('canvas', '', '', b); p.width = p.height = 132; const g = p.getContext('2d'); g.translate(66, 124); Art.drawSnack(g, k, v, 0, 0, 2.85); el('small', '', name, b); b.disabled = B.money < f.price; });
    if (B.money < f.price) el('p', 'mkNote', 'おかねが たりないよ。しまで やさいを うろう');
  }
  function message(m) {
    if (m.t === 'at') { if (m.at !== 'town') peers.delete(m.id); return; }
    if (m.t === 'tw') {
      if (m.id === id) { if (!on) return; if (m.r) { if (!ride) { ride = m.r; top = false; stop(); press = null; ui.close(); show(true); sound.chime(); notice('🎡 しゅっぱつ！'); } } me.s = m.s; return; }
      if (m.out) return void peers.delete(m.id); const t = performance.now(); let o = peers.get(m.id); if (!o) peers.set(m.id, o = { x: m.x, y: m.y, buf: [], wk: 0, face: 1 });
      if (!m.m) { if (m.r && on && !o.r) notice(who(m.id).av + ' が かんらんしゃに のったよ'); o.r = m.r; o.s = m.s; } o.buf.push([t, m.x, m.y]); if (o.buf.length > 20) o.buf.shift(); return;
    }
    if (m.a === 'in') {
      me = { x: m.x, y: m.y, path: [], job: null, wk: 0, face: 1 }; ride = null; peers.clear(); for (const [k, q] of m.all) peers.set(k, { x: q.x, y: q.y, buf: [[performance.now(), q.x, q.y]], wk: 0, face: 1, r: q.r, s: q.s });
      ui.close(); const back = again; again = null; show(true); if (!back) { sound.yay(); notice('🎡 おまちの しまに ついたよ！'); } return;
    }
    if (m.a === 'far') { const was = on || again; close(); if (was) notice('🏝️ しまに もどったよ'); return; }
    if (!on) return;
    if (m.a === 'pos') { me.x = m.x; me.y = m.y; stop(); return; }
    busy = 0;
    if (!m.ok) { notice({ short: 'おかねが たりないよ', day: 'あさに なって しなものが かわったよ', far: 'もうすこし ちかくへ' }[m.why] || 'もういちど'); if (ui.page === 'town' && m.a === 'fur') shop(); return; }
    if (m.a === 'fur') { sound.yay(); notice('🎉 ' + NAME[m.k] + 'を かったよ！ おうちに かざろう'); if (ui.page === 'town') shop(); }
    if (m.a === 'food') { sound.chime(); notice('😋 ' + T.FOODS[m.k].v[m.v][0] + 'の ' + T.FOODS[m.k].name + '！' + (m.up ? '　🍙 ＋' + Math.round(m.up) : '')); }
  }

  // ---- さわる ----
  const LOOK = { wheel: [3.8, 7], fur: [2.5, 4], soft: [1.7, 3], donut: [1.7, 3], crepe: [1.7, 3], soda: [1.7, 3] }; // たてものの まえでは すこし うえを みる
  const lift = () => { let up = 0; for (const k in LOOK) { const [x, y] = T.doorOf(k), [n, r] = LOOK[k]; up = Math.max(up, n * Math.max(0, Math.min(1, 1.35 - Math.hypot(x - me.x, y - me.y) / r))); } return up * S; };
  function cam() { const { SW, SH, Z } = kit.screen(), vw = SW / Z, vh = SH / Z, m = 3 * S, fit = (v, half, size) => (half * 2 >= size + 2 * m ? size / 2 : Math.max(half - m, Math.min(size + m - half, v))); return { SW, SH, Z, vw, vh, cx: fit(me.x * S, vw / 2, T.W * S), cy: fit(me.y * S - 20 - Math.max(0, Math.min(lift(), vh / 2 - 125 / Z - 20)), vh / 2, T.H * S) }; }
  const spot = (px, py) => { const q = cam(); return [((px - q.SW / 2) / q.Z + q.cx) / S, ((py - q.SH / 2) / q.Z + q.cy) / S]; };
  function down(px, py, pid) {
    if (!me || ride) return; const [x, y] = spot(px, py), n = now(), tall = { fur: 2.2, soft: 2.6, donut: 2.6, crepe: 2.6, soda: 2.6, wheel: 7.6, boat: 1.6 };
    for (const [k] of peers) { const o = peers.get(k); if (!o.r && Math.hypot(o.x - x, o.y - 0.6 - y) < 0.55) { moods(); return; } }
    for (let v = 0; v < T.FOLK.length; v++) { const q = T.folkAt(v, n); if (Math.hypot(q.x - x, q.y - 0.5 - y) < 0.7) { said = { v, t: performance.now(), s: SAYS[(v + Math.floor(n / 9000)) % SAYS.length] }; for (let k = 0; k < 5; k++) sound.tone(420 + Math.random() * 340, 0.06, 'triangle', 0.07, k * 0.075, 320 + Math.random() * 480); return; } }
    for (const k in T.PLACES) { const p = T.PLACES[k]; if (x > p.x - 0.2 && x < p.x + p.w + 0.2 && y > p.y - tall[k] && y < p.y + p.h + 0.3) { sound.pop(); return visit(k); } }
    press = { pid, at: 0 }; aim(x, y);
  }
  function aim(x, y) { if (!T.walkable(x, y)) return; const p = T.route(me.x, me.y, [[x, y]]); if (!p) return; me.job = null; me.path = p; mark = { x: Math.floor(x), y: Math.floor(y), t: performance.now() }; }
  function drag(px, py, pid) { if (!press || press.pid !== pid || !me || ride) return; const t = performance.now(); if (t - press.at < 120) return; press.at = t; const [x, y] = spot(px, py); if (mark && mark.x === Math.floor(x) && mark.y === Math.floor(y)) return; aim(x, y); }

  // ---- え ----
  const snackOf = (s) => { if (!s) return null; const u = (now() - s[2]) / T.SNACK_MS; return u < 1 ? [s[0], s[1], Math.max(0.15, 1 - Math.floor(u * 6) / 6)] : null; };
  function walker(c, pid, o, t) { kit.person(c, o.x * S, o.y * S, pid, o.wk, o.face, pid === id, t); const s = snackOf(o.s); if (s) Art.drawSnack(c, ...s.slice(0, 2), o.x * S + o.face * 17, o.y * S - 7, 0.72, s[2]); }
  let last = 0;
  function paint(c, t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; const { SW, SH, dpr } = kit.screen(), n = now(), night = kit.night(), dusk = kit.dusk(), cold = kit.cold();
    const riders = [...peers].filter(([, o]) => o.r && n < o.r.end).map(([k, o]) => [o.r.k, k, o.r.end]);
    step(dt, t); if (!on) return;
    if (ride) {
      const list = [id, ...riders.filter((q) => q[0] === ride.k && Math.abs(q[2] - ride.end) < 2000).map((q) => q[1])].sort();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); return Art.drawRide(c, SW, SH, t, n, ride.k, night, dusk, list.map((k) => ({ draw(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); kit.person(g, 0, 0, k, 0, 1, false, t); const q = k === id ? me : peers.get(k), f = snackOf(q?.s); if (f) Art.drawSnack(g, f[0], f[1], 17, -7, 0.72, f[2]); g.restore(); } })), emoji, cold);
    }
    const { Z, vw, vh, cx, cy } = cam(), x0 = cx - vw / 2, y0 = cy - vh / 2, x1 = cx + vw / 2, y1 = cy + vh / 2; c.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * (SW / 2 - cx * Z), dpr * (SH / 2 - cy * Z)); setView(c.canvas, x0, y0, x1, y1, dpr * Z, t);
    const lawn = cold ? ['#eef4fa', '#d3e0ea'] : grass(); Art.drawGround(c, t, lawn, cold, x0, y0, x1, y1);
    if (mark && t - mark.t < 600) { c.strokeStyle = `rgba(255,255,255,${1 - (t - mark.t) / 600})`; c.lineWidth = 4; c.beginPath(); c.roundRect(mark.x * S + 3, mark.y * S + 3, S - 6, S - 6, 10); c.stroke(); }
    const L = [], see = (x, y, m = 2) => x > x0 / S - m && x < x1 / S + m && y > y0 / S - 1 && y < y1 / S + m + 1, put = (y, f) => L.push([y, f]);
    for (const [x, y, k] of T.TREES) if (see(x, y)) put(y + 0.8, () => kit.tree(x * S + 24, y * S + 24, treeCols(77 + k, x * 64 + y, false)));
    for (const [x, y] of T.LAMPS) if (see(x, y)) put(y + 0.75, () => kit.lamp(x + 0.5, y + 0.5)); for (const [x, y, k] of T.BEDS) if (see(x, y)) put(y + 0.8, () => Art.drawBed(c, x, y, k)); for (const [x, y] of T.BENCHES) if (see(x, y)) put(y + 0.8, () => Art.drawBench(c, x, y));
    const f = T.PLACES.fur; if (x1 > (f.x - 1) * S && x0 < (f.x + f.w + 1) * S && y0 < (f.y + f.h + 1) * S && y1 > (f.y - 2) * S) put(f.y + f.h, () => Art.drawFurShop(c, T.stockOf(state(), state().day), night));
    for (const k in T.FOODS) put(T.PLACES[k].y + 1.95, () => Art.drawStall(c, k, t, night, emoji, me.s && me.s[0] === k && n - me.s[2] < 1500));
    put(24.95, () => Art.drawClock(c, kit.hour(), night)); put(13, () => Art.drawWheel(c, t, n, night, riders.map(([k, pid]) => [k, who(pid).av]), emoji)); put(46, () => Art.drawBoat(c, t, emoji)); put(37.9, () => Art.drawFlags(c, t));
    for (let v = 0; v < T.FOLK.length; v++) { const q = T.folkAt(v, n); if (see(q.x, q.y)) put(q.y, () => folk(c, v, q, t)); }
    for (const [pid, o] of peers) { kit.lerp(o, t); if (!(o.r && n < o.r.end)) put(o.y, () => walker(c, pid, o, t)); } put(me.y + 0.001, () => walker(c, id, me, t));
    L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();
    // よる
    c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); if (night > 0.02 || dusk > 0.02) { c.globalCompositeOperation = 'multiply'; c.fillStyle = kit.tint(night, dusk); c.fillRect(0, 0, SW, SH); } c.restore();
    if (night > 0.05) {
      c.save(); c.globalCompositeOperation = 'lighter'; const glow = (x, y, r, a, col = '255,200,110') => { if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a * night})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
      for (const [x, y] of T.LAMPS) glow((x + 0.5) * S, (y + 0.5) * S - 52, 110, 0.5); for (const d of [70, 266]) glow(f.x * S + d, f.y * S + 108, 95, 0.55); for (const k in T.FOODS) glow((T.PLACES[k].x + 1.5) * S, T.PLACES[k].y * S + 20, 110, 0.5); glow(32 * S, 25 * S - 193, 60, 0.4);
      const w = T.WHEEL, hue = ['255,150,190', '255,220,120', '140,220,255'][Math.floor(t / 1400) % 3]; glow(w.x * S, w.y * S, w.r * S * 1.45, 0.24, hue); c.restore();
    }
    if (said) { const q = T.folkAt(said.v, n), u = t - said.t; if (u > 3600) said = null; else bubble(c, said.s, q.x * S, q.y * S - 70, Math.min(1, u / 140)); }
    kit.sky(c, t, cx * Z, cy * Z);
  }
  function folk(c, v, q, t) { const X = q.x * S, Y = q.y * S, hop = Math.abs(Math.sin(t / 170 + v)) * 5, e = R.GUESTS[T.FOLK[v][1]][0]; c.fillStyle = 'rgba(0,0,0,.17)'; c.beginPath(); c.ellipse(X, Y + 2, 16, 5, 0, 0, 7); c.fill(); c.save(); c.translate(X, Y - 20 - hop); c.scale(-q.face, 1); emoji(c, e, 0, 0, 42); c.restore(); }
  function bubble(c, s, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); c.font = '800 16px system-ui'; c.textAlign = 'center'; const w = c.measureText(s).width + 28; c.fillStyle = '#fffaf0'; c.strokeStyle = '#c9a26d'; c.lineWidth = 3; c.beginPath(); c.roundRect(-w / 2, -36, w, 34, 15); c.stroke(); c.fill(); c.beginPath(); c.moveTo(-7, -4); c.lineTo(0, 7); c.lineTo(7, -4); c.fill(); c.fillStyle = '#5f4326'; c.fillText(s, 0, -13); c.restore(); }
  function tick(t) { // みせの がめんの おおきな え。あさに なったら ならべなおす
    if (!on || ui.page !== 'town') return; const cv = sheet.querySelector('.furPic'); if (!cv) return; if (shown !== state().day + ':' + bag().money) return shop();
    if (t - painter < 33) return; painter = t; const g = cv.getContext('2d'), it = R.ITEMS[pick], u = it.w > 1 ? 150 : 175; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 440, 300); g.fillStyle = '#ffeccb'; g.fillRect(0, 0, 440, 216); g.fillStyle = '#e4bd8a'; g.fillRect(0, 216, 440, 84); g.translate(220 - it.w * u / 2, it.wall ? 222 : 272); furArt(g, pick, u, { on: ['lamp', 'music'].includes(it.use), col: who(id).col, t });
  }
  return { goTown, home, close, paint, down, drag, up: (pid) => { if (press?.pid === pid) press = null; }, tick, message, resume() { if (again) send({ t: 'town', a: 'in', ...again }); }, nav, get on() { return on; }, get ride() { return ride; }, get me() { return me; }, visit, peers, screenOf: (x, y) => { const q = cam(); return [(x * S - q.cx) * q.Z + q.SW / 2, (y * S - q.cy) * q.Z + q.SH / 2]; } };
}
