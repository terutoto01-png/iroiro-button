// ゆきだま・ゆきだるま、じぶんの おみせ、うみと すいぞくかんの いりぐち（しまの うえの えと がめん）
import * as R from './rules.js?v=55';
import * as L from './life.js?v=31';
import { HATS, ROOFS, TINTS, WALLS } from './garden.js?v=33';
import { drawHat, designPic, designOf } from './garden-art.js?v=33';
import { ITEMS } from './rules.js?v=55';
import { itemIcon } from './art.js?v=39';
import { coinHTML, drawCoin } from './coin.js?v=31';
import { drawBall, drawMan, step, trail, cold } from './season-art.js?v=31';
import { aquaHouse, drawStall } from './life-art.js?v=31';
import { seaView } from './sea-ui.js?v=31';

const T = 48, mmss = (ms) => Math.floor(ms / 6e4) + ':' + String(Math.ceil(ms / 1e3) % 60).padStart(2, '0');
const nameOf = (k) => R.STOCK[k] || R.DEX.flatMap((g) => g.items).find(([q]) => q === k)?.[1] || R.FACILITIES.mill.recipes.concat(R.FACILITIES.kobo.recipes).find(([q]) => q === k)?.[1] || '';

export function lifeView({ state, bag, send, notice, sound, now, id, player, others, emoji, who, look, ui, task, confirm, stop, home, at }) {
  const sea = seaView({ state, bag, send, notice, sound, now, emoji, who, id, at }), roll = document.querySelector('#roll');
  const near = (x, y, d) => Math.hypot(player.x - x, player.y - y) <= d, sheet = document.querySelector('#voyage article');
  const el = (tag, cls, html, to) => { const q = document.createElement(tag); if (cls) q.className = cls; if (html !== undefined) q.innerHTML = html; (to || sheet).append(q); return q; };
  const pics = new Map();
  const pic = (k) => { if (!pics.has(k)) pics.set(k, itemIcon(k, ITEMS[k])); return pics.get(k); };
  const drawn = (k) => ITEMS[k].fur; // えもじの ない かぐは えで
  const icon = (c, k, x, y, s) => (k === 'money' ? drawCoin(c, x, y, s) : drawn(k) ? c.drawImage(pic(k), x - s * 0.55, y - s * 0.6, s * 1.1, s * 1.1) : emoji(c, ITEMS[k].e, x, y, s));
  const face = (k) => { if (!drawn(k)) { const q = document.createElement('span'); q.textContent = ITEMS[k].e; return q; } return itemIcon(k, ITEMS[k]); };
  const price = (cost) => Object.entries(cost).map(([k, n]) => (k === 'money' ? coinHTML : ITEMS[k].e) + (k === 'money' ? bag().money : bag().bag[k] || 0) + '/' + n).join('　');

  // ---- ゆきだま ----
  const balls = () => state().snow?.balls || [], mineBall = () => balls().findIndex((b) => b.by === id);
  const push = new Map(); // もって いる ひとごとの ころがし（まえの いち・むき・まわった りょう）
  function where(pid) { return pid === id ? player : others.get(pid); }
  function rollBalls(t) {
    for (const b of balls()) {
      if (!b.by) continue; const h = where(b.by); if (!h) continue; let q = push.get(b.by); if (!q) push.set(b.by, (q = { x: h.x, y: h.y, a: 0, n: 0, m: 0 }));
      const dx = h.x - q.x, dy = h.y - q.y, d = Math.hypot(dx, dy);
      if (d > 0.002 && d < 2) { q.a = Math.atan2(dy, dx); q.n += d; q.m += d; if (state().g[Math.floor(h.y) * state().W + Math.floor(h.x)] === R.G.GRASS) b.d = Math.min(L.ROLL, b.d + d); }
      q.x = h.x; q.y = h.y; const r = L.ballR(b.d); b.x = h.x + Math.cos(q.a) * (0.42 + r * 0.8); b.y = h.y + Math.sin(q.a) * (0.3 + r * 0.6) + 0.02; b.roll = q.n; if (q.m > 0.28) { q.m = 0; trail(b.x, b.y, r, q.a, t); }
    }
  }
  roll.querySelector('button').onclick = () => { const b = balls()[mineBall()]; if (b) send({ t: 'snow', a: 'drop', x: b.x, y: b.y }); };

  // ---- ゆきだるまの かざりつけ ----
  let manId = 0;
  function dress(mid) {
    manId = mid; const m = state().snow.men.find((q) => q.id === mid); if (!m) return ui.close();
    ui.frame('man', '⛄ ゆきだるま　' + m.by); const cv = el('canvas', 'manPic'); cv.width = 400; cv.height = 360;
    const set = (q) => { Object.assign(m, q); send({ t: 'snow', a: 'dress', id: mid, ...q }); sound.pop(); mark(); };
    const row = el('div', 'choices'); for (const k in HATS) { const b = ui.button(row, k === 'none' ? '−' : '', () => set({ h: k }), 'pick'); b.dataset.h = k; b.setAttribute('aria-label', HATS[k]); if (k !== 'none') { const p = el('canvas', '', '', b); p.width = p.height = 88; const g = p.getContext('2d'); g.translate(44, 74); g.scale(1.75, 1.75); drawHat(g, k, TINTS[m.c]); } }
    const cols = el('div', 'choices'); TINTS.forEach((c, k) => { const b = ui.button(cols, '', () => { set({ c: k }); dress(mid); }, 'dot'); b.style.background = c; b.dataset.c = k; b.setAttribute('aria-label', 'いろ' + (k + 1)); });
    const faces = el('div', 'choices'); for (let k = 0; k < L.FACES; k++) { const b = ui.button(faces, '', () => set({ f: k }), 'pick'); b.dataset.f = k; b.setAttribute('aria-label', 'かお' + (k + 1)); const p = el('canvas', '', '', b); p.width = p.height = 88; const g = p.getContext('2d'); drawMan(g, { ...m, f: k, h: 'none', a: 0.5, b: 0.6 }, 44, 106, 0, 1.15); }
    const f = ui.footer(); if (m.own === id) ui.button(f, '💧 とかす', () => { send({ t: 'snow', a: 'melt', id: mid }); ui.close(); }); ui.button(f, 'できあがり！', ui.close, 'ok');
    const mark = () => { for (const b of sheet.querySelectorAll('.choices button')) b.classList.toggle('sel', b.dataset.h === m.h || +b.dataset.c === m.c || +b.dataset.f === m.f); }; mark();
  }

  // ---- じぶんの みせ ----
  const mine = () => state().stalls?.get(id);
  let slot = -1, shown = '', ghost = null;
  function goStall() { const st = mine(); if (!st) return stall(); if (state().W && player.inside >= 0) return notice('そとに でてからね'); if (near(st.i % 96 + 0.5, Math.floor(st.i / 96) + 0.5, 2.6)) return stall(); stop(); if (!task({ i: st.i + 96, r: 1.6, go: stall })) notice('とおれないよ。きや いわを どけよう'); }
  function stall() {
    const S = state(), raw = mine(), day = R.dayOf(now()), top = sheet.scrollTop, same = ui.page === 'mk';
    ui.frame('mk', '🏪 じぶんの おみせ');
    if (!raw) {
      el('p', 'mkNote', 'ならべて おくと、おきゃくさんが かって いくよ。<br>しまに いない あいだも うれる！'); el('p', 'mkNote', price(L.STALL_COST));
      const b = ui.button(ui.footer(), '📍 ばしょを えらぶ', () => { ui.close(); choose(); }, 'ok'); b.disabled = !L.canPay(bag(), L.STALL_COST); return;
    }
    const q = L.stallNow(S, raw, now()), hot = L.GENRES[L.trend(S, day)]; shown = q.n + ':' + JSON.stringify(q.sh);
    el('p', 'mkNote', 'きょうの にんき ' + hot.e + ' ' + hot.name + '　<b>たかく うれる！</b>');
    const till = el('div', 'offer'); el('span', '', coinHTML + ' <b>' + q.till + '</b><small data-next></small>', till); ui.button(till, 'うけとる', () => send({ t: 'mk', a: 'cash' }), 'ok').disabled = !q.till;
    const grid = el('div', 'mkGrid'); q.sh.forEach((e, j) => { const b = ui.button(grid, '', () => { slot = slot === j ? -1 : j; stall(); sound.pop(); }, slot === j ? 'sel' : ''); if (e) { b.append(face(e[0])); el('small', L.genreOf(e[0]) === L.trend(S, day) ? 'hot' : '', '×' + e[1] + '　' + coinHTML + L.stallPrice(S, e[0], day), b); b.setAttribute('aria-label', nameOf(e[0])); } else { b.classList.add('none'); b.textContent = '＋'; } });
    if (slot >= 0) shelf(q, day);
    const f = ui.footer(); f.classList.add('wrap');
    ui.button(f, '💐 はなたば', () => bouquet()); ui.button(f, '🎨 みため', () => style()); if (L.STALL_UP[q.lv + 1]) ui.button(f, '🔨 ひろげる', () => grow()); ui.button(f, '📦 ひっこし', () => { ui.close(); choose(); });
    if (same) sheet.scrollTop = top; clock();
  }
  function shelf(q, day) {
    const S = state(), e = q.sh[slot], box = el('div', 'mkPick');
    if (e) { const n = bag().bag[e[0]] || 0, more = Math.min(n, L.SHELF_N - e[1]); el('b', '', nameOf(e[0]) + ' ×' + e[1], box); if (more > 0) ui.button(box, 'たす ＋' + more, () => put(e[0], more), 'ok'); ui.button(box, '🎒 もどす', () => send({ t: 'mk', a: 'take', j: slot, k: e[0] })); return; }
    const list = Object.values(L.GENRES).flatMap((g) => g.items).filter((k) => bag().bag[k] > 0 && !q.sh.some((s) => s && s[0] === k)); if (!list.length) { el('b', '', 'ならべる ものが ないよ。りょうりや さかなを あつめよう', box); return; }
    for (const k of list) { const r = el('div', 'offer', undefined, box); r.dataset.k = k; r.append(face(k)); el('span', '', '×' + bag().bag[k] + '<small class="' + (L.genreOf(k) === L.trend(S, day) ? 'hot' : '') + '">' + coinHTML + L.stallPrice(S, k, day) + '</small>', r); const n = Math.min(L.SHELF_N, bag().bag[k]); ui.button(r, '＋1', () => put(k, 1)); if (n > 1) ui.button(r, '＋' + n, () => put(k, n), 'ok'); }
  }
  const put = (k, c) => send({ t: 'mk', a: 'put', k, c });
  function clock() { const e = sheet.querySelector('[data-next]'), st = mine(); if (!e || !st) return; const q = L.stallNow(state(), st, now()); e.textContent = L.stallOpen(q) ? 'つぎの おきゃくさん ' + mmss(q.t + q.iv - now()) : 'たなが からっぽだよ'; }
  function bouquet() { ui.frame('mkb', '💐 はなたば'); el('p', 'mkNote', '🌷 なえ ' + L.BOUQUET + 'つで 1たば。いま ' + L.seedlings(bag()) + 'つ'); const f = ui.footer(); ui.button(f, 'もどる', stall); ui.button(f, 'つくる', () => send({ t: 'mk', a: 'bouquet' }), 'ok').disabled = L.seedlings(bag()) < L.BOUQUET; }
  function grow() { const lv = mine().lv + 1; ui.frame('mku', '🔨 おみせを ひろげる'); el('p', 'mkNote', 'たな ' + L.SHELF[lv - 1] + ' → ' + L.SHELF[lv]); el('p', 'mkNote', price(L.STALL_UP[lv])); const f = ui.footer(); ui.button(f, 'もどる', stall); ui.button(f, 'ひろげる', () => send({ t: 'mk', a: 'up' }), 'ok').disabled = !L.canPay(bag(), L.STALL_UP[lv]); }
  function style() {
    const st = mine(); ui.frame('mks', '🎨 おみせの みため'); const cv = el('canvas', 'manPic'); cv.width = 400; cv.height = 340;
    const my = (row, key) => { for (let k = 0; k < 8; k++) { const b = ui.button(row, '', () => set({ [key]: 'm' + k }), 'dot'); b.dataset[key] = 'm' + k; b.setAttribute('aria-label', 'マイデザイン' + (k + 1)); const d = designPic(designOf(look(id), k)), p = el('canvas', '', '', b); p.width = p.height = 60; p.getContext('2d').imageSmoothingEnabled = false; p.getContext('2d').drawImage(d, 0, 0, 60, 60); } };
    const set = (q) => { Object.assign(st, q); send({ t: 'mk', a: 'style', ...q }); sound.pop(); mark(); };
    el('small', '', 'やね'); const a = el('div', 'choices'); ROOFS.forEach((c, k) => { const b = ui.button(a, '', () => set({ c: k }), 'dot'); b.style.background = c; b.dataset.c = k; b.setAttribute('aria-label', 'やね' + (k + 1)); }); my(a, 'c');
    el('small', '', 'カウンター'); const w = el('div', 'choices'); WALLS.forEach((c, k) => { const b = ui.button(w, '', () => set({ w: k }), 'dot'); b.style.background = c; b.dataset.w = k; b.setAttribute('aria-label', 'かべ' + (k + 1)); });
    el('small', '', 'かんばん'); const s = el('div', 'choices'); L.STALL_SIGNS.forEach((e, k) => { ui.button(s, e, () => set({ s: k }), 'dot').dataset.s = k; }); my(s, 's');
    const mark = () => { for (const b of sheet.querySelectorAll('.choices button')) b.classList.toggle('sel', b.dataset.c === String(st.c) || b.dataset.w === String(st.w) || b.dataset.s === String(st.s)); }; mark();
    ui.button(ui.footer(), 'できあがり！', stall, 'ok');
  }
  // ばしょえらび
  function choose() {
    if (player.inside >= 0) return notice('そとに でてからね'); const S = state(); if (R.isleAt(S, Math.floor(player.y) * S.W + Math.floor(player.x)) >= 0) return notice('🏝️ じぶんの しまに かえってからね'); stop(); player.mode = 'stall';
    const i = spotNear(player.x, player.y, 14); if (i < 0) { player.mode = 'hand'; return notice('まわりを すこし あけてね'); } aim(i); notice('🏪 おきたい ところを タップ！');
  }
  function spotNear(x, y, r) { const S = state(); let best = -1, d0 = 1e9; for (let b = Math.max(1, Math.floor(y - r)); b < Math.min(S.H - 2, y + r); b++) for (let a = Math.max(2, Math.floor(x - r)); a < Math.min(S.W - 2, x + r); a++) { const d = Math.hypot(a + 0.5 - x, b + 0.5 - y); if (d < d0 && d <= r && L.stallSpot(S, b * S.W + a, id)) [best, d0] = [b * S.W + a, d]; } return best; }
  function aim(i) {
    const ok = L.stallSpot(state(), i, id); ghost = { i, ok };
    confirm(ok ? 'ここに ひらく？' : 'あいている ところへ', () => { stop(); player.mode = 'hand'; ghost = null; if (!task({ i: i + 96, r: 1.9, go: () => send({ t: 'mk', a: mine() ? 'shift' : 'open', i }) })) notice('ここまで いけないよ'); }, ok);
  }

  function tap(x, y) {
    const S = state(), hx = Math.floor(x), hy = Math.floor(y);
    if (player.mode === 'stall') { const i = hy * S.W + hx; aim(L.stallSpot(S, i, id) ? i : (spotNear(x, y, 1.6) + 1 || i + 1) - 1); return true; }
    const have = mineBall();
    for (let v = 0; v < balls().length; v++) {
      const b = balls()[v], r = L.ballR(b.d); if (Math.hypot(x - b.x, y - (b.y - r * 0.8)) > r + 0.3) continue;
      if (b.by === id) { roll.querySelector('button').onclick(); return true; }
      if (b.by) { notice('ころがして いる ところだよ'); return true; }
      stop(); if (!task({ i: Math.floor(b.y) * S.W + Math.floor(b.x), r: 1.75, go: () => send({ t: 'snow', a: have >= 0 ? 'join' : 'grab', v }) })) notice('とおれないよ'); return true;
    }
    const m = (S.snow?.men || []).find((q) => Math.abs(x - q.x) < q.a + 0.15 && y < q.y + 0.2 && y > q.y - (q.a * 1.72 + q.b * 1.8));
    if (m) { stop(); task({ i: Math.floor(m.y) * S.W + Math.floor(m.x), r: 1.9, go: () => dress(m.id) }); return true; }
    for (const [own, st] of S.stalls || []) { const dx = x - (st.i % S.W) - 0.5, dy = y - Math.floor(st.i / S.W) - 1; if (Math.abs(dx) < 1.4 && dy < 0.05 && dy > -2.6) { if (own === id) { slot = -1; goStall(); } else { const q = L.stallNow(S, st, now()); notice(who(own).av + ' の おみせ　' + (q.sh.filter(Boolean).map((e) => (drawn(e[0]) ? nameOf(e[0]) : ITEMS[e[0]].e) + '×' + e[1]).slice(0, 5).join(' ') || 'じゅんびちゅう')); } return true; } }
    return false;
  }

  function message(m) {
    const S = state();
    if (m.t === 'snow') {
      if (m.why) { notice({ busy: 'ころがして いる ところだよ', far: 'もうすこし ちかくへ', spot: 'ここは とおりみちだよ。すこし どかそう', max: '⛄ しまが ゆきだるまで いっぱい！', gone: 'あれ？ もう ないよ', owner: 'つくった ひとだけ とかせるよ' }[m.why] || 'もういちど'); return; }
      if (m.balls) S.snow.balls = m.balls; if (m.men) S.snow.men = m.men; if (m.b) { S.snow.balls[m.b[0]] = m.b[1]; if (m.b[1].by) push.delete(m.b[1].by); if (m.b[1].by === id) { sound.pop(); if (!localStorage.getItem('shima-roll')) { localStorage.setItem('shima-roll', '1'); notice('⛄ あるくと おおきく なるよ！'); } } }
      if (m.del) S.snow.men = S.snow.men.filter((q) => q.id !== m.del);
      if (m.man) { const j = S.snow.men.findIndex((q) => q.id === m.man.id); if (j < 0) S.snow.men.push(m.man); else S.snow.men[j] = m.man; if (m.made) { sound.yay(); notice('⛄ ゆきだるまが できたよ！'); if (m.made === id) dress(m.man.id); } }
      return;
    }
    if (m.t === 'mk') {
      if (m.st) { L.setStalls(S, m.id, m.st); return 'rebuild'; }
      if (!m.ok) { notice({ far: 'もうすこし ちかくへ', target: 'そこには おけないよ', short: 'ざいりょうが たりないよ', full: 'たなが いっぱい！', item: 'かずが かわったよ' }[m.why] || 'もういちど'); if (ui.page === 'mk') stall(); return; }
      if (m.a === 'cash') { sound.chime(); notice('🪙 ＋' + m.got); } else if (m.a === 'up') { sound.yay(); notice('🎉 おみせが ひろく なったよ！'); } else if (m.a === 'open') { sound.yay(); notice('🎉 おみせが ひらいたよ！'); slot = 0; } else if (m.a === 'bouquet') { sound.chime(); notice('💐 はなたばが できたよ！'); return bouquet(); } else sound.pop();
      if (['put', 'take'].includes(m.a)) slot = -1; if (m.a === 'shift' || m.a === 'style') return; stall(); return;
    }
    if (m.t === 'at') { m.at ? at.set(m.id, m.at) : at.delete(m.id); return sea.message(m); }
    if (m.t === 'sea' && m.a === 'in') { ui.close(); return sea.dive(); }
    if (m.t === 'sea' && m.a === 'tank') { sound.yay(); notice('🤿 ' + L.TANKS[m.lv].name + 'に なったよ！ もっと ふかく いける'); return 'fame'; }
    sea.message(m);
  }
  const dive = () => send({ t: 'sea', a: 'in' }), tank = () => send({ t: 'sea', a: 'tank' });
  function diveRow() { // ふなつきばの がめんの なか
    const lv = L.tankOf(bag()), next = L.TANKS[lv + 1], box = el('div', 'offer'); el('span', '', '🤿 うみに もぐる<small>' + L.TANKS[lv].name + '・' + L.ZONES[lv].name + 'まで</small>', box); ui.button(box, 'もぐる', dive, 'ok');
    if (next) { const r = el('div', 'offer'); el('span', '', '⬆️ ' + next.name + '<small>' + L.ZONES[lv + 1].name + 'へ いける</small><small>' + price(next.cost) + '</small>', r); ui.button(r, 'つくる', tank, 'ok').disabled = !L.canPay(bag(), next.cost); }
  }

  // ---- え ----
  let sec = 0;
  function draw(c, t, Ls, snowy) {
    const S = state(), n = now(); rollBalls(t);
    if (cold.on) { for (const [pid, o] of [[id, player], ...others]) if (!(o.in >= 0) && !(o.inside >= 0) && !at.has(pid)) step(pid, o.x, o.y, snowy(o.x, o.y), t); }
    for (const b of balls()) Ls.push([b.y, () => { drawBall(c, b.x * T, b.y * T, b.d, t, b.by ? b.roll || 0 : 0); if (!b.by && Math.sin(t / 380 + b.x) > 0.2) emoji(c, '✨', b.x * T + 15, b.y * T - 30, 17); if (!b.by && mineBall() >= 0) { const r = L.ballR(b.d) * T; emoji(c, '⬇️', b.x * T, b.y * T - r * 2 - 16 + Math.sin(t / 180) * 4, 22); } }]);
    for (const m of S.snow?.men || []) Ls.push([m.y, () => drawMan(c, m, m.x * T, m.y * T, t)]);
    aquaHouse(c, S, t, Ls, emoji);
    for (const [own, st] of S.stalls || []) {
      const q = L.stallNow(S, st, n), x = (st.i % S.W + 0.5) * T, y = (Math.floor(st.i / S.W) + 1) * T, open = L.stallOpen(q);
      Ls.push([y / T - 0.02, () => drawStall(c, q, x, y - 4, t, { emoji, icon, look: look(own), av: who(own).av, open, mine: own === id })]);
      const wait = q.t + q.iv - n, gone = q.last ? n - q.last.t : 1e9, side = L.guestAt(S, st, q.t) % 2 ? 1 : -1; // あるいて きて、かって、かえる
      if (open && wait < 9000 && gone > 6000) guest(c, Ls, S, st, q.t + q.iv, x, y, Math.min(1, (9000 - wait) / 4500), t, '', side);
      else if (gone < 6000) guest(c, Ls, S, st, q.last.t, x, y, gone < 1800 ? 1 : 1 + (gone - 1800) / 4200, t, q.last.k, side);
    }
    if (ghost && player.mode === 'stall') { const x = (ghost.i % S.W + 0.5) * T, y = (Math.floor(ghost.i / S.W) + 1) * T; Ls.push([190, () => { c.save(); c.globalAlpha = 0.72; c.fillStyle = ghost.ok ? 'rgba(120,255,140,.45)' : 'rgba(255,90,90,.45)'; c.fillRect(x - 1.5 * T, y - T, 3 * T, 2 * T); if (ghost.ok) drawStall(c, mine() || L.newStall(S, ghost.i, n), x, y - 4, t, { emoji, icon, look: look(id), av: who(id).av, open: true }); c.restore(); }]); } else if (player.mode !== 'stall') ghost = null;
    const doors = { dive: S.sites?.wharf?.door, aqua: S.sites?.aqua?.door, town: S.sites?.wharf?.door, dino: S.sites?.wharf?.door }; let k = 0;
    for (const [pid, w] of at) if (pid !== id && doors[w] !== undefined) { const X = (doors[w] % S.W + 0.5) * T + (w !== 'aqua' ? 200 + k * 34 : -20 + k * 34), Y = Math.floor(doors[w] / S.W) * T + (w !== 'aqua' ? 60 : -130); k++; Ls.push([180, () => { emoji(c, who(pid).av, X, Y + Math.sin(t / 400 + X) * 3, 25); emoji(c, { dive: '🫧', aqua: '🐠', town: '🎡', dino: '🦖' }[w], X + 12, Y - 16, 15); }]); }
  }
  function guest(c, Ls, S, st, at0, x, y, f, t, bought, side) {
    const g = R.GUESTS[L.guestAt(S, st, at0)], out = f > 1, u = out ? f - 1 : 1 - f, X = x + side * (out ? 1 : -1) * u * 190 + (f === 1 ? 0 : 0), Y = y + 24 + u * 14, dir = out ? side : side, hop = Math.abs(Math.sin(t / (u ? 110 : 300))) * 5; if (f < 0) return;
    Ls.push([Y / T, () => { c.globalAlpha = Math.max(0, Math.min(1, (1 - u) * 4)); c.fillStyle = 'rgba(60,40,20,.22)'; c.beginPath(); c.ellipse(X, Y + 2, 16, 5, 0, 0, 7); c.fill(); c.save(); c.translate(X, Y - 19 - hop); c.scale(-dir, 1); emoji(c, g[0], 0, 0, 41); c.restore(); if (bought) { icon(c, bought, X + 18, Y - 50, 25); emoji(c, '💕', X - 12, Y - 52 - ((t / 40) % 14), 16); } c.globalAlpha = 1; }]);
  }
  function tick(t) {
    const v = mineBall(); if (roll.hidden === (v >= 0 && player.inside < 0)) { roll.hidden = !roll.hidden; }
    if (t > sec) { sec = t + 500; const st = mine(); if (ui.page === 'mk' && st) { const q = L.stallNow(state(), st, now()); if (shown !== q.n + ':' + JSON.stringify(q.sh)) stall(); else clock(); } }
    const cv = sheet.querySelector('.manPic'); if (!cv) return; const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    if (ui.page === 'man') { const m = state().snow.men.find((q) => q.id === manId); if (!m) return ui.close(); const h = (m.a * 1.72 + m.b * 2.5) * T; drawMan(g, m, 200, 338, t, Math.min(3.4, 300 / h)); }
    if (ui.page === 'mks' && mine()) { g.translate(200, 320); g.scale(1.75, 1.75); drawStall(g, L.stallNow(state(), mine(), now()), 0, 0, t, { emoji, icon, look: look(id), av: who(id).av, open: true }); }
  }
  function lights(glow, n) { const S = state(); for (const st of S.stalls?.values() || []) glow((st.i % S.W + 0.5) * T, Math.floor(st.i / S.W) * T - 20, 105, 0.5 * n); const p = S.sites?.aqua; if (p && R.finished('aqua', p)) for (const d of [-45, 0, 45]) glow((p.door % S.W + 0.5) * T + d, Math.floor(p.door / S.W) * T - 45, 70, 0.45 * n); }
  return { tap, message, draw, tick, lights, goStall, sea, diveRow, aqua: () => { ui.close(); sea.aqua(); }, cancel() { ghost = null; }, get ghost() { return ghost; } };
}
