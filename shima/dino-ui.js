// 🦖 きょうりゅうの しまの がめん。いく ときに はじめて よみこむ。on の あいだ main.js は しまを かかない
import * as R from './rules.js?v=55';
import * as D from './dino.js?v=2';
import * as Art from './dino-art.js?v=2';
import { drawBoat } from './town-art.js?v=8';
import { itemIcon } from './art.js?v=39';
import { drawPet } from './mate-art.js?v=30';
import { box, dot, forget, oval, setView } from './draw.js?v=11';
const S = 48, NAME = Object.fromEntries(R.DEX.flatMap((g) => g.items));

export function dinoView({ state, bag, send, notice, sound, now, id, emoji, who, ui, kit, walkTo, moods, changed }) {
  const nav = document.querySelector('#town'), sheet = document.querySelector('#voyage article'), peers = new Map(), herd = new Map(), eaten = [], fx = [], wob = new Map(), jump = new Map();
  let on = false, me = null, again = null, busy = 0, sent = 0, press = null, mark = null, rumble = 0, born = null, last = 0;
  const wipe = () => { for (const c of sheet.querySelectorAll('canvas')) c.width = c.height = 0; }, shut = () => { wipe(); ui.close(); }, frame = (s) => { wipe(); ui.frame('dino', s); sheet.querySelector('header button').onclick = shut; };
  const el = (tag, cls, html, to = sheet) => { const q = document.createElement(tag); if (cls) q.className = cls; if (html) q.innerHTML = html; to.append(q); return q; }, btn = (html, label, go, cls = '') => { const b = el('button', cls, html, nav); b.setAttribute('aria-label', label); b.onclick = () => { sound.pop(); go(); }; return b; };
  const say = (a, o = {}) => send({ t: 'dino', a, ...(me && { x: +me.x.toFixed(2), y: +me.y.toFixed(2) }), ...o }), my = () => bag().dino || D.fresh(), wait = (ms) => { const t = performance.now(); if (t - busy < ms) return true; busy = t; return false; };
  const kindOf = (o) => (o?.r ? o.r[2] : -1), pony = (r) => herd.get(r[0])?.l[r[1]], held = () => { const e = my().e; return e && e.s < 0 ? e : null; };
  function bar() {
    nav.textContent = ''; btn('✋', 'きもち', moods); const d = my();
    if (me?.r) { btn('🗺️', 'きょうりゅうの しまの ちず', places, 'map'); btn(D.KINDS[me.r[2]].power, 'きょうりゅうの ちから', power, 'go'); btn('⬇️ おりる', 'おりる', () => say('off'), 'go'); return; }
    if (held()) btn('🥚 すへ はこぶ', 'たまごを すへ はこぶ', toNest, 'go hot0'); else btn('🍓 ' + d.b, 'きのみ ' + d.b, () => (d.b ? notice('🍓 きょうりゅうを おして あげてね') : berry()));
    btn(held() ? '🗺️' : '🗺️ どこ いく？', 'きょうりゅうの しまの ちず', places, 'map'); btn(held() ? '🏝️' : '🏝️<b> かえる</b>', 'しまに かえる', () => go([D.BOAT.map((v) => v + 0.5)], home), 'go');
  }
  function show(v) { on = v; nav.hidden = !v; document.body.classList.toggle('intown', v); document.body.classList.remove('inride'); changed(); if (v) bar(); }
  function goDino() { const site = state().sites?.wharf; if (!site || !R.finished('wharf', site)) return notice('🚢 おおきな ふなつきばを つくると いけるよ'); shut(); walkTo(site.door, () => say('in')); }
  function close(keep) { shut(); again = keep && on && me ? { x: me.x, y: me.y } : null; me = null; born = null; peers.clear(); herd.clear(); show(false); }
  function home() { say('out'); close(); forget(); sound.chime(); notice('🏝️ ただいま！'); }

  // ---- うごく ----
  const stop = () => { me.path = []; me.job = null; }, mv = () => { sent = performance.now(); say('mv'); };
  const dist = ([x, y]) => Math.hypot(x - me.x, y - me.y);
  function go(goals, job) { // goals の どこかへ いって job
    if (!me || !goals.length) return; const k = kindOf(me); mark = null; me.job = job || null; if (goals.some((q) => dist(q) < 0.6)) { me.path = []; return arrive(); }
    if (D.KINDS[k]?.fly) { me.path = [goals.reduce((a, b) => (dist(a) < dist(b) ? a : b))]; return; } const p = D.route(k, me.x, me.y, goals); if (p) me.path = p; else { me.job = null; notice('そこへは いけないよ'); }
  }
  function arrive() { const j = me.job; me.job = null; mv(); j?.(); }
  const look = (x) => { me.face = x >= me.x ? 1 : -1; };
  function step(dt, t) {
    let left = R.SPEED * dt * (me.r ? D.RIDE : 1); me.go = false; while (me.path.length && left > 0) { const [x, y] = me.path[0], dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.02) me.face = dx > 0 ? 1 : -1; me.go = true; if (d <= left) { me.x = x; me.y = y; me.path.shift(); left -= d; me.wk += d; } else { me.x += dx / d * left; me.y += dy / d * left; me.wk += left; left = 0; } }
    if (me.go && t - sent > 170) mv(); if (me.was && !me.go) mv(); me.was = me.go; if (!me.path.length && me.job) { arrive(); if (!me) return; }
    if (me.go && me.r && !D.KINDS[me.r[2]].fly) { const n = Math.floor(me.wk / 1.3); if (n !== me.thud) { me.thud = n; sound.tone(me.r[2] === 4 ? 240 : 85, 0.09, 'sine', 0.13, 0, 55); } }
    const v = D.blast(now()); if (v >= 0 && v < 2000 && t - rumble > 60e3) { rumble = t; sound.noise?.(1.6, 0.2, 240); for (let k = 0; k < 6; k++) sound.tone(60 + k * 6, 0.5, 'sawtooth', 0.05, k * 0.22, 40); notice('🌋 どーん！ かざんの はなび！'); }
  }

  // ---- 🥚 たまご ----
  function toNest() { go([[D.NEST.x, D.NEST.y + 0.5], [D.NEST.x + 1, D.NEST.y], [D.NEST.x - 1, D.NEST.y]], () => { if (!wait(500)) say('nest'); }); }
  function grab(n) { if (my().e) return notice(held() ? '🥚 さきに この たまごを すへ はこぼう' : '🥚 すの たまごが さきだよ。なでて あげて'); const h = D.HIDES[my().h[n]]; go([h], () => { if (!wait(500)) say('grab', { n }); }); }
  function warm(o) { const e = herd.get(o)?.e; if (!e) return; const p = D.slotAt(e.s); if (dist(p) > 3) return go(D.beside(kindOf(me), ...p, 1.7), () => { look(p[0]); warm(o); }); const t = performance.now(); if (t - (warm.t || 0) < 125) return; warm.t = t; wob.set(o, t); hearts(...p, 1, 40); sound.tone(520 + e.h * 45, 0.09, 'triangle', 0.13); say('warm', { o }); }
  // ---- 🍓 きのみ ----
  const ripe = (n) => D.bushOn(eaten[n], now());
  function pick(n) { const b = D.BUSHES[n]; if (my().b >= D.BASKET) return notice('🍓 もう いっぱい！ きょうりゅうに あげよう'); if (!ripe(n)) return notice('🌱 また なるまで まってね'); go(D.beside(kindOf(me), ...b, 1.7), () => { look(b[0]); if (ripe(n)) say('pick', { n }); }); }
  function berry() { let b = -1; D.BUSHES.forEach((q, n) => { if (ripe(n) && (b < 0 || dist(q) < dist(D.BUSHES[b]))) b = n; }); if (b >= 0) pick(b); }
  // ---- 🦖 きょうりゅう ----
  const taken = (o, j) => [me, ...peers.values()].some((q) => q?.r && q.r[0] === o && q.r[1] === j);
  function meet(o, j, n = 0) {
    const v = herd.get(o)?.l[j]; if (!v || taken(o, j)) return; const q = D.roam(o, j, now()), p = [q.x, q.y]; if (dist(p) > 3.2) { if (n > 5) return; const goal = D.beside(kindOf(me), ...p, 2.3); return go(goal.length ? goal : [p], () => meet(o, j, n + 1)); }
    look(q.x); if (v[2] >= D.BIG && !me.r) { if (!wait(700)) say('ride', { o, j }); return; } if (v[2] < D.BIG && my().b) { if (!wait(260)) say('feed', { o, j }); return; } hearts(...p, 3); jump.set(o + j, performance.now()); chirp(v[0], v[2]); if (v[2] < D.BIG) notice('🍓 おなか すいたって。きのみを とって こよう');
  }
  const CRY = [[180, 90], [260, 200], [330, 520], [900, 1300], [420, 640], [210, 300]];
  function chirp(k, g, v = 1) { const [a, b] = CRY[k], f = 2.1 - D.stage(g) * 0.55; sound.tone(a * f, 0.28, k ? 'triangle' : 'sawtooth', (k ? 0.13 : 0.07) * v, 0, b * f); sound.tone(b * f, 0.2, 'triangle', 0.09 * v, 0.18, a * f); }
  function roar(o, v = 1) { o.ro = performance.now(); const k = o.r[2]; if (k === 0) { sound.tone(170, 0.7, 'sawtooth', 0.13 * v, 0, 60); sound.noise?.(0.6, 0.15 * v, 500); } else chirp(k, D.BIG, v); for (const [w, h] of herd) h.l.forEach((q, j) => { const p = D.roam(w, j, now()); if (Math.hypot(p.x - o.x, p.y - o.y) < 6) jump.set(w + j, performance.now() + j * 40); }); }
  const doneOf = (n) => !!(my().f >> n & 1), foot = (n) => { const [k, x, y] = D.FINDS[n]; return k === 3 ? [[x - 1.2, y + 0.3]] : D.beside(k, x, y); };
  function power() { const n = D.FINDS.findIndex(([k, x, y], n) => k === me.r[2] && !doneOf(n) && dist([x, y]) < 3); if (n >= 0) return find(n); if (performance.now() - (me.ro || 0) < 750) return; roar(me); say('roar'); }
  function find(n) {
    const [k, x, y] = D.FINDS[n], K = D.KINDS[k]; if (doneOf(n)) return notice('🌅 また あさに なったらね'); if (kindOf(me) !== k) { const big = [...herd].some(([o, h]) => h.l.some((v, j) => v[0] === k && v[2] >= D.BIG && !taken(o, j))); notice(`🦕 ${K.name}に のると ${K.hint}`); if (big) hearts(me.x, me.y, 1); return; }
    if (k === 3 && my().e) return notice('🥚 いまの たまごが うまれてからね'); go(foot(n), () => { look(x); if (!wait(500)) { roar(me); say('find', { n }); } });
  }
  const hearts = (x, y, n = 3, up = 60) => { for (let k = 0; k < n; k++) fx.push({ x: x * S + (k - (n - 1) / 2) * 20, y: y * S - up, t: performance.now() + k * 90, h: 1 }); if (fx.length > 60) fx.splice(0, fx.length - 60); }, pop = (x, y, it) => fx.push({ x: x * S, y: y * S - 70, t: performance.now(), it });
  function crumbs(n) { const [k, x, y] = D.FINDS[n], col = ['#4fb06a', '#9aa0ad', '#97694a', '#ffd23f', '#9fe3f2', '#a87c4a'][k]; for (let j = 0; j < 14; j++) fx.push({ x: x * S, y: y * S - (k === 2 ? 130 : k === 0 ? 70 : 20), t: performance.now(), c: col, u: (j / 13 - 0.5) * 150, v: 70 + (j * 37) % 60 }); if (k === 1) sound.noise?.(0.3, 0.25, 700); else if (k === 4) sound.noise?.(0.4, 0.15, 1800); else sound.noise?.(0.2, 0.1, 1200); }

  // ---- 🗺️ ちず ----
  const PINS = [['🌴', 43.5, 7.5, 0], ['💎', 49, 18, 1], ['🥥', 46, 28.5, 2], ['🦴', 14, 31, 5], ['🐚', 14.5, 19.5, 4], ['🌈', 54.5, 6, 3], ['🚢', 34, 41.5, 'boat'], ['🪵', 30, 24, 'nest']];
  function places() {
    frame('🗺️ きょうりゅうの しま'); const bx = el('div', 'twMap'), cv = el('canvas', '', '', bx); cv.width = 720; cv.height = 552; const g = cv.getContext('2d'); g.scale(0.25, 0.25); const c = kit.cold(); Art.drawGround(g, 0, c, 0, 0, 60 * S, 46 * S); Art.drawIslet(g, D.ISLET, 0); Art.drawIslet(g, D.ROCK, 1); Art.drawVolcano(g, 0, 1e5, 0); Art.drawNest(g);
    const pin = (e, x, y, name, run, dim) => { const b = ui.button(bx, e, () => { sound.pop(); shut(); run(); }); b.style.left = x / 60 * 100 + '%'; b.style.top = y / 46 * 100 + '%'; b.setAttribute('aria-label', name); el('small', '', name, b); if (dim) b.style.opacity = 0.55; return b; }, d = my();
    d.h.forEach((h, n) => { if (!(d.f >> (20 + n) & 1)) pin('🥚', ...D.HIDES[h], 'たまご', () => grab(n)).className = 'mini'; });
    for (const [e, x, y, k] of PINS) { if (k === 'boat') pin(e, x, y, 'ふね', () => go([D.BOAT.map((v) => v + 0.5)], home)); else if (k === 'nest') pin('🐣', x, y, 'たまごの す', () => (held() ? toNest() : go([[30.5, 27.5], [29.5, 27.5]]))); else { const L = D.FINDS.map((f, n) => [f[0], n]).filter((f) => f[0] === k).map((f) => f[1]), todo = L.filter((n) => !doneOf(n)); pin(e, x, y, D.KINDS[k].name, () => { if (kindOf(me) === k && todo.length) return find(todo[0]); if (k !== 3 && k !== 4) go(D.beside(kindOf(me), ...D.FINDS[L[0]].slice(1), 2.6)); if (todo.length) notice(`🦕 ${D.KINDS[k].name}に のると ${D.KINDS[k].hint}`); else notice('🌅 また あさに なったらね'); }, !todo.length); } }
    for (const [pid, o] of [...peers, [id, me]]) { const f = el('i', pid === id ? 'me' : '', who(pid).av, bx); f.style.left = o.x / 60 * 100 + '%'; f.style.top = o.y / 46 * 100 + '%'; }
    const all = [...herd].sort((a, b) => (b[0] === id) - (a[0] === id)).flatMap(([o, h]) => h.l.map((v, j) => [o, j, v])).slice(0, 24); if (!all.length) return void el('p', 'mkNote', '🥚 ゆれている くさに たまごが あるよ'); const row = el('div', 'dnRow'); for (const [o, j, v] of all) { const b = ui.button(row, '', () => { sound.pop(); shut(); if (taken(o, j)) return notice('🦕 だれかが のって いるよ'); meet(o, j); }), p = el('canvas', '', '', b); p.width = p.height = 96; const q = p.getContext('2d'); Art.drawDino(q, v[0], v[1], 48, 86, { s: [0.42, 0.5, 0.58][D.stage(v[2])] }); el('small', '', v[2] >= D.BIG ? 'のれる' : '🍓 あと ' + (D.BIG - v[2]), b); b.setAttribute('aria-label', D.KINDS[v[0]].name); if (o !== id) el('i', '', who(o).av, b); }
  }

  // ---- サーバーから ----
  const WHY = { far: 'もうすこし ちかくへ', full: '🍓 もう いっぱい！ きょうりゅうに あげよう', wait: '🌱 また なるまで まってね', egg: '🥚 さきに いまの たまごを かえそう', max: '🦖 もう いっぱい いるよ', used: '🦕 だれかが のって いるよ', small: '🍓 おおきく なったら のれるよ', none: '🍓 きのみを とって こよう', big: '😋 おなか いっぱい！' };
  const flock = ([o, l, e]) => herd.set(o, { l, e: e || null });
  function message(m) {
    if (m.t === 'at') { if (m.at !== 'dino') peers.delete(m.id); return; }
    if (m.t === 'dw') {
      if (!on) return; if (m.h) { const e = herd.get(m.h[0])?.e; if (e) { e.h = m.h[1]; if (performance.now() - (wob.get(m.h[0]) || 0) > 200) { wob.set(m.h[0], performance.now()); sound.tone(500 + e.h * 45, 0.07, 'triangle', 0.05); } } return; }
      if (m.d) { flock(m.d); if (m.ate >= 0) { const v = m.d[1][m.ate], q = D.roam(m.d[0], m.ate, now()); hearts(q.x, q.y, 3, 50); jump.set(m.d[0] + m.ate, performance.now()); chirp(v[0], v[2], dist([q.x, q.y]) < 12 ? 1 : 0.2); if (v[2] === D.MID || v[2] === D.BIG) { sound.yay(); if (dist([q.x, q.y]) < 14) notice(v[2] === D.BIG ? '🎉 ' + D.KINDS[v[0]].name + 'に のれるよ！ おして みて' : '🎉 おおきく なったよ！'); } }
        if (m.born) { const [k, c, s] = m.born; born = { k, c, s, t: performance.now(), mine: m.d[0] === id }; sound.yay(); chirp(k, 0); hearts(...D.slotAt(s), 5); notice('🐣 ' + D.KINDS[k].name + 'が うまれた！'); if (m.all && m.d[0] === id) setTimeout(() => on && notice('🏆 6しゅるい そろった！ ほねの かざりを もらったよ'), 2600); } if (m.d[0] === id) bar(); return; }
      if (m.id === id) { const had = me.r; me.r = m.r; me.c = m.c; if (!had !== !m.r) { stop(); if (m.r) { sound.chime(); chirp(m.r[2], D.BIG); notice('🦖 ' + D.KINDS[m.r[2]].hint); } } return bar(); }
      if (m.out) return void peers.delete(m.id); const t = performance.now(); let o = peers.get(m.id); if (m.roar || m.did >= 0) { if (o?.r) roar(o, dist([o.x, o.y]) < 14 ? 0.6 : 0.15); if (m.did >= 0) crumbs(m.did); return; }
      if (!o) peers.set(m.id, o = { x: m.x, y: m.y, buf: [], wk: 0, face: 1 }); if (!m.m) { o.r = m.r; o.c = m.c; } o.buf.push([t, m.x, m.y]); if (o.buf.length > 20) o.buf.shift(); return;
    }
    if (m.a === 'in') {
      me = { x: m.x, y: m.y, path: [], job: null, wk: 0, face: 1 }; peers.clear(); herd.clear(); m.herd.forEach(flock); for (const [k, q] of m.all) peers.set(k, { ...q, buf: [[performance.now(), q.x, q.y]], wk: 0, face: 1 }); shut(); const back = again; again = null; show(true);
      if (!back) { forget(); sound.yay(); notice(my().l.length || my().e ? '🦖 きょうりゅうの しまに ついたよ！' : '🥚 ゆれている くさを さがして おしてね'); } return;
    }
    if (m.a === 'far') { const was = on || again; close(); if (was) notice('🏝️ しまに もどったよ'); return; }
    if (!on) return; if (m.a === 'pos') { me.x = m.x; me.y = m.y; stop(); return; } if (m.a === 'day') { bar(); return notice('🌅 あさだよ！ あたらしい たまごが あるかも'); }
    if (!m.ok) { if (m.why === 'kind') return; if (WHY[m.why]) notice(WHY[m.why]); return bar(); }
    if (m.a === 'pick') { eaten[m.n] = now(); const [x, y] = D.BUSHES[m.n]; fx.push({ x: x * S, y: y * S - 40, t: performance.now(), e: '🍓' }); sound.tone(760, 0.08, 'square', 0.06, 0, 1100); return bar(); }
    if (m.a === 'grab') { sound.yay(); bar(); return notice('🥚 たまごだ！ すへ はこぼう'); }
    if (m.a === 'nest') { sound.chime(); bar(); return notice('🥚 たまごを たくさん なでてね'); }
    if (m.a === 'find') { crumbs(m.n); if (m.it === 'negg') { sound.yay(); bar(); return notice('🌈 にじいろの たまご！ すへ はこぼう'); } const [, x, y] = D.FINDS[m.n]; pop(x, y, m.it); sound.chime(); return notice('🎉 ' + NAME[m.it] + 'を みつけた！' + (m.it === 'dfig' ? '　🍓 ＋3' : '')); }
    if (m.a === 'feed') { busy = 0; bar(); }
  }

  // ---- さわる ----
  function cam() { const { SW, SH, Z } = kit.screen(), vw = SW / Z, vh = SH / Z, m = 2 * S, fit = (v, half, size) => (half * 2 >= size + 2 * m ? size / 2 : Math.max(half - m, Math.min(size + m - half, v))), up = Math.max(0, 1 - Math.abs(me.y - 14.5) / 4) * Math.max(0, 1 - Math.abs(me.x - 30) / 9) * Math.min(210, vh * 0.26); return { SW, SH, Z, vw, vh, cx: fit(me.x * S, vw / 2, D.W * S), cy: fit(me.y * S - 24 - up, vh / 2, D.H * S) }; }
  const spot = (px, py) => { const q = cam(); return [((px - q.SW / 2) / q.Z + q.cx) / S, ((py - q.SH / 2) / q.Z + q.cy) / S]; };
  function down(px, py, pid) {
    if (!me) return; const [x, y] = spot(px, py), n = now(), hop = (f) => { sound.pop(); f(); return true; }, d = my();
    for (const [o, h] of herd) if (h.e) { const [a, b] = D.slotAt(h.e.s); if (Math.abs(a - x) < 0.7 && y > b - 1.2 && y < b + 0.45) return warm(o); }
    if (held() && Math.hypot((x - D.NEST.x) / 1.2, y - D.NEST.y) < 3) return hop(toNest);
    let best = null; for (const [o, h] of herd) h.l.forEach((v, j) => { if (taken(o, j)) return; const q = D.roam(o, j, n), z = D.sizeOf(v[2]), t = v[0] === 2 ? 2.5 : 1.9, a = Math.abs(q.x - x), b = y - q.y; if (a < 0.45 + z * 0.75 && b < 0.35 && b > -0.5 - z * t && (!best || q.y > best[2])) best = [o, j, q.y]; }); if (best) return meet(best[0], best[1]);
    for (let k = 0; k < 2; k++) if (d.h.length && !(d.f >> (20 + k) & 1)) { const [a, b] = D.HIDES[d.h[k]]; if (Math.hypot(a - x, b - 0.3 - y) < 0.95) return hop(() => grab(k)); }
    for (const [, o] of peers) if (Math.hypot(o.x - x, o.y - 0.7 - y) < 0.6) return void moods();
    for (let k = 0; k < D.BUSHES.length; k++) { const [a, b] = D.BUSHES[k]; if (Math.hypot(a - x, b - 0.25 - y) < 0.8) return hop(() => pick(k)); }
    const tall = [2.9, 1.3, 4.1, 1.1, 0.8, 0.6]; for (let k = 0; k < D.FINDS.length; k++) { const [q, a, b] = D.FINDS[k]; if (Math.abs(a - x) < (q === 2 ? 1.1 : 1) && y < b + 0.4 && y > b - tall[q] && !(doneOf(k) && q !== 1)) return hop(() => find(k)); }
    if (x > 32 && x < 37 && y > 38.5 && y < 43.6 && kindOf(me) !== 4) return hop(() => go([D.BOAT.map((v) => v + 0.5)], home));
    press = { pid, at: performance.now() }; aim(x, y);
  }
  function aim(x, y) { const k = kindOf(me); if (!D.canGo(k, x, y)) { if (k < 0 && ((x - D.LAKE.x) / D.LAKE.rx) ** 2 + ((y - D.LAKE.y) / D.LAKE.ry) ** 2 < 1) notice('🦕 プレシオに のると およげるよ'); return; } if (D.KINDS[k]?.fly) me.path = [[x, y]]; else { const p = D.route(k, me.x, me.y, [[x, y]]); if (!p) return; me.path = p; } me.job = null; mark = { x: Math.floor(x), y: Math.floor(y), t: performance.now() }; }
  function drag(px, py, pid) { if (!press || press.pid !== pid || !me) return; const t = performance.now(); if (t - press.at < 140) return; press.at = t; const [x, y] = spot(px, py); if (mark && mark.x === Math.floor(x) && mark.y === Math.floor(y)) return; aim(x, y); }

  // ---- え ----
  const heart = (c, x, y, r) => { c.fillStyle = '#ff5f86'; c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.9, y - r * 1.3, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.9, y - r * 1.3, x + r * 1.7, y - r * 0.2, x, y + r); c.fill(); };
  function walker(c, pid, o, t) {
    const X = o.x * S, Y = o.y * S, v = o.r && pony(o.r); if (!v) { kit.person(c, X, Y, pid, o.wk, o.face, pid === id, t); if (o.c >= 0) Art.drawEgg(c, o.c, X, Y - 58 - Math.abs(Math.sin(t / 300)) * 4, 0.75, 0, Math.sin(t / 260) * 0.08); return; }
    const k = v[0], ro = (t - (o.ro || -9e9)) / 700; Art.drawDino(c, k, v[1], X, Y, { s: 0.98, face: o.face, wk: o.wk, t, roar: ro < 1 ? Math.sin(ro * Math.PI) : 0, air: D.KINDS[k].fly, wet: k === 4 && !D.walkable(o.x, o.y), sit: (g) => kit.person(g, 0, 0, pid, 0, o.face, false, t) }); if (o.c >= 0) Art.drawEgg(c, o.c, X, Y - 150, 0.7);
    if (ro < 1 && k === 0) { c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - ro)})`; c.lineWidth = 5; for (const q of [0, 0.25]) { c.beginPath(); c.arc(X + o.face * 46, Y - 78, 20 + (ro + q) * 90, -0.7 + (o.face < 0 ? Math.PI : 0), 0.7 + (o.face < 0 ? Math.PI : 0)); c.stroke(); } }
  }
  function paint(c, t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; step(dt, t); if (!on) return; const n = now(), night = kit.night(), dusk = kit.dusk(), cold = kit.cold(), dpr = kit.screen().dpr, d = my(), k0 = kindOf(me);
    const { SW, SH, Z, vw, vh, cx, cy } = cam(), x0 = cx - vw / 2, y0 = cy - vh / 2, x1 = cx + vw / 2, y1 = cy + vh / 2; c.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * (SW / 2 - cx * Z), dpr * (SH / 2 - cy * Z)); setView(c.canvas, x0, y0, x1, y1, dpr * Z, t);
    Art.drawGround(c, t, cold, x0, y0, x1, y1); Art.drawIslet(c, D.ISLET, 0); Art.drawIslet(c, D.ROCK, 1); Art.drawNest(c); if (mark && t - mark.t < 600) { c.strokeStyle = `rgba(255,255,255,${1 - (t - mark.t) / 600})`; c.lineWidth = 4; c.beginPath(); c.roundRect(mark.x * S + 3, mark.y * S + 3, S - 6, S - 6, 10); c.stroke(); }
    const L = [], see = (x, y, m = 2) => x > x0 / S - m && x < x1 / S + m && y > y0 / S - 1 && y < y1 / S + m + 2, put = (y, f) => L.push([y, f]); put(D.VOLC.y + D.VOLC.ry - 0.4, () => Art.drawVolcano(c, t, n, night)); put(43, () => drawBoat(c, t, emoji, { x: 32, y: 40 }));
    for (const [x, y, k] of D.TREES) if (see(x, y)) put(y + 0.8, () => Art.drawTree(c, x, y, k)); D.BUSHES.forEach(([x, y], k) => { if (see(x, y)) put(y + 0.1, () => Art.drawBush(c, x, y, ripe(k))); }); if (d.h.length) d.h.forEach((h, k) => { const [x, y] = D.HIDES[h]; if (!(d.f >> (20 + k) & 1) && see(x, y)) put(y, () => Art.drawHide(c, x, y, t)); });
    D.FINDS.forEach(([k, x, y], q) => { if (see(x, y, 4)) put(y, () => Art.drawFind(c, q, doneOf(q), t, k0 === k)); });
    for (const [o, h] of herd) { if (h.e && see(...D.slotAt(h.e.s))) { const [x, y] = D.slotAt(h.e.s), w = (t - (wob.get(o) || -9e9)) / 320; put(y + 0.05, () => { Art.drawEgg(c, h.e.c, x * S, y * S + 6, 1, h.e.h, (w < 1 ? Math.sin(w * 18) * 0.2 * (1 - w) : 0) + Math.sin(t / 700) * 0.02); emoji(c, who(o).av, x * S + 25, y * S - 2, 20); if (h.e.h < 3) { const q = Math.sin(t / 220) * 5; emoji(c, '👋', x * S, y * S - 62 + q, 26); } }); }
      h.l.forEach((v, j) => { if (taken(o, j) || (born && t - born.t < 1500 && j === h.l.length - 1 && v[0] === born.k)) return; const q = D.roam(o, j, n); if (!see(q.x, q.y, 3)) return; put(q.y, () => { const s = D.sizeOf(v[2]) * 0.98, u = (t - (jump.get(o + j) ?? -9e9)) / 520, up = u > 0 && u < 1 ? Math.abs(Math.sin(u * Math.PI * 2)) * 17 : 0; Art.drawDino(c, v[0], v[1], q.x * S, q.y * S - up, { s, face: q.face, wk: q.go ? t / 260 : 0, t: t + j * 700, shut: night > 0.6 && !q.go }); if (v[2] < D.BIG && Math.hypot(q.x - me.x, q.y - me.y) < 4.5 && !me.r) need(c, q.x * S, q.y * S - 40 - s * 78, v[2]); }); }); }
    if (born) { const u = (t - born.t) / 1500; if (u >= 1) born = null; else { const [x, y] = D.slotAt(born.s); put(y + 0.1, () => { c.save(); c.globalAlpha = 1 - u; for (let k = 0; k < 10; k++) Art.star(c, x * S + Math.cos(k * 0.63) * u * 80, y * S - 25 + Math.sin(k * 0.63) * u * 60, 9, ['#ffd23f', '#ff8fb8', '#7fc4ff'][k % 3], u * 3); c.restore(); const z = Math.min(1, u * 4); Art.drawDino(c, born.k, born.c, x * S, y * S - Math.abs(Math.sin(u * 9)) * 14, { s: 0.42 * z + 0.02, t }); }); } }
    for (const [pid, o] of peers) { kit.lerp(o, t); if (see(o.x, o.y, 3)) put(o.y + (kindOf(o) === 3 ? 3 : 0), () => walker(c, pid, o, t)); } put(me.y + 0.001 + (k0 === 3 ? 3 : 0), () => walker(c, id, me, t));
    for (const [pid, o] of [...peers, [id, me]]) { const p = !o.r && kit.pet(pid); if (!p) continue; const q = kit.follow(pid, o, t); put(q.y, () => drawPet(c, p, q.x * S, q.y * S, { t, face: q.face, wk: q.go ? q.wk : 0, sit: !q.go, k: 1.2 })); }
    L.sort((a, b) => a[0] - b[0]); for (const q of L) q[1]();
    for (let k = fx.length - 1; k >= 0; k--) { const q = fx[k], u = (t - q.t) / (q.it ? 2200 : 1000); if (u >= 1) { fx.splice(k, 1); continue; } if (u < 0) continue; c.globalAlpha = Math.min(1, (1 - u) * 3); if (q.h) heart(c, q.x + Math.sin(u * 5) * 6, q.y - u * 44, 8 + u * 3); else if (q.c) dot(c, q.x + q.u * u, q.y - q.v * u * 1.6 + u * u * 150, 6 * (1 - u) + 2, q.c); else if (q.e) emoji(c, q.e, q.x, q.y - u * 36, 30); else { const i = (q.pic ||= itemIcon(q.it, R.ITEMS[q.it])), z = 64 * Math.min(1, u * 8); c.fillStyle = 'rgba(255,245,180,.7)'; c.beginPath(); c.arc(q.x, q.y - 30, z * 0.72, 0, 7); c.fill(); c.drawImage(i, q.x - z / 2, q.y - 30 - z / 2, z, z); } c.globalAlpha = 1; }
    c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); if (night > 0.02 || dusk > 0.02) { c.globalCompositeOperation = 'multiply'; c.fillStyle = kit.tint(night, dusk); c.fillRect(0, 0, SW, SH); } c.restore();
    if (night > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; const glow = (x, y, r, a, col) => { if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a * night})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }, V = D.VOLC, b = (V.y + V.ry) * S; glow(V.x * S, b - 330, D.blast(n) >= 0 ? 420 : 210, 0.7, '255,140,70'); glow(V.x * S, b - 180, 190, 0.35, '255,120,60'); glow(D.NEST.x * S, D.NEST.y * S, 290, 0.34, '255,215,140'); for (const [k, x, y] of D.FINDS) if (k === 1 || k === 4) glow(x * S, y * S - 16, 90, 0.4, '150,190,255'); glow(30 * S, 40 * S, 180, 0.3, '255,215,140'); c.restore(); }
    kit.sky(c, t, cx * Z, cy * Z);
  }
  function need(c, x, y, g) { const n = D.BIG, w = 78; box(c, x - w / 2 - 5, y - 11, w + 10, 22, 11, 'rgba(255,250,240,.92)'); box(c, x - w / 2 + 16, y - 5, w - 16, 10, 5, '#e6d8c2'); box(c, x - w / 2 + 16, y - 5, Math.max(9, (w - 16) * g / n), 10, 5, '#ff7f96'); emoji(c, '🍓', x - w / 2 + 5, y, 19); }
  const back = (run) => { if (!on || !me?.r) return false; if (run) say('off'); return true; };
  return { goDino, home, back, close, paint, down, drag, up: (pid) => { if (press?.pid === pid) press = null; }, tick() {}, message, resume() { if (again) send({ t: 'dino', a: 'in', ...again }); }, nav, get on() { return on; }, get me() { return me; }, peers, herd, find, meet, grab, toNest, berry, warm, screenOf: (x, y) => { const q = cam(); return [(x * S - q.cx) * q.Z + q.SW / 2, (y * S - q.cy) * q.Z + q.SH / 2]; } };
}
