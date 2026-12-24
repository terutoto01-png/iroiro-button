// みんなの ツリー・ペット・じゅうにんと なかよし（しまと へやの えと がめん）
import * as R from './rules.js?v=53';
import * as M from './mates.js?v=28';
import { TINTS } from './garden.js?v=31';
import { itemIcon } from './art.js?v=37';
import { coinHTML } from './coin.js?v=29';
import { drawGift, drawMelon, drawNew, drawSanta, drawPet, drawTree, ornament, treeAt, treePos } from './mate-art.js?v=28';
const T = 48, NAMES = new Map(R.DEX.flatMap((g) => g.items)), nameOf = (k) => (k === 'money' ? 'おかね' : R.STOCK[k] || NAMES.get(k) || '');
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export function mateView({ state, bag, send, act, notice, sound, now, id, player, room, others, at, emoji, ui, task, stop, swing, cheer, free, night, who, fire, mood }) {
  const sheet = document.querySelector('#voyage article'), pets = new Map(), sims = new Map();
  const el = (tag, cls, html, to) => { const q = document.createElement(tag); if (cls) q.className = cls; if (html !== undefined) q.innerHTML = html; (to || sheet).append(q); return q; };
  const btn = (to, text, on, cls) => ui.button(to, text, on, cls), dist = (x, y) => Math.hypot(player.x - x, player.y - y);
  const face = (k) => { if (!R.ITEMS[k]?.fur) { const q = document.createElement('span'); q.textContent = R.ITEMS[k].e; return q; } return itemIcon(k, R.ITEMS[k]); };
  const canvas = (w, h, cls) => { const c = el('canvas', cls); c.width = w; c.height = h; return c; };
  const mine = () => M.petOf(bag()), S = () => state();

  // ---- 🎄 ツリー ----
  let orn = 'ball', col = 0, tab = 'orn', hold = null;
  const treeOn = () => M.treeOn(now()) && S().tree;
  const gifts = () => M.GIFTS.map((_, n) => (M.gotGift(bag(), now(), n) ? 2 : M.giftReady(now(), n) ? 1 : 0));
  const VW = 440, VH = 480, VK = 2.02, VX = 220, VY = 440; // がめんの なかの ツリー
  function tree() {
    ui.frame('tree', '🎄 みんなの ツリー'); const n = S().tree.o.filter((e) => e.own === id).length, cv = canvas(VW, VH, 'treePic');
    const at0 = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * VW - VX) / VK, ((e.clientY - r.top) / r.height * VH - VY) / VK]; };
    cv.onpointerdown = (e) => {
      const [X, Y] = at0(e), Q = S().tree;
      const g = gifts(); for (const [k, x] of [[0, -44], [1, 42]]) if (Math.hypot(X - x, Y + 6) < 21) { if (g[k] === 1) send({ t: 'tr', a: 'gift', n: k }); else notice(g[k] ? '🎁 もう あけたよ' : '🎁 ' + M.GIFTS[k].d + 'にちに あけよう！'); return; }
      const near = Q.o.map((q) => [q, Math.hypot(...treeAt(q.x, q.y).map((v, j) => v - [X, Y][j]))]).filter(([, d]) => d < 9).sort((a, b) => a[1] - b[1])[0];
      if (near) { if (near[0].own === id) { send({ t: 'tr', a: 'lift', id: near[0].id }); sound.pop(); } else notice(who(near[0].own).av + ' の かざりだよ'); return; }
      const p = M.TREE && treePos(X, Y); if (p.y < -0.04 || p.y > 1.04 || Math.abs(p.x) > 1.12) return;
      hold = { k: orn, c: col, x: Math.max(-1, Math.min(1, p.x)), y: Math.max(0, Math.min(1, p.y)) }; send({ t: 'tr', a: 'put', ...hold }); sound.pop();
    };
    const tabs = el('div', 'choices'); for (const [k, e] of [['orn', '🎀 かざり'], ['top', '⭐ ほし'], ['li', '💡 あかり']]) btn(tabs, e, () => { tab = k; tree(); sound.pop(); }, tab === k ? 'sel' : '');
    if (tab === 'orn') {
      const row = el('div', 'choices'); for (const k in M.ORNS) { const b = btn(row, '', () => { orn = k; tree(); sound.pop(); }, 'pick' + (orn === k ? ' sel' : '')); b.setAttribute('aria-label', M.ORNS[k]); const c = el('canvas', '', undefined, b); c.width = c.height = 88; ornament(c.getContext('2d'), k, 44, 44, TINTS[col], 3.1); }
    }
    if (tab !== 'li') { const row = el('div', 'choices'); TINTS.forEach((c, k) => { const b = btn(row, '', () => { if (tab === 'top') send({ t: 'tr', a: 'set', top: k }); else { col = k; tree(); } sound.pop(); }, 'dot' + ((tab === 'top' ? S().tree.top : col) === k ? ' sel' : '')); b.style.background = c; b.setAttribute('aria-label', 'いろ' + (k + 1)); }); }
    else { const row = el('div', 'choices'); M.LIGHTS.forEach((c, k) => btn(row, c, () => { send({ t: 'tr', a: 'set', li: k }); sound.pop(); }, S().tree.li === k ? 'sel' : '')); }
    ui.label(tab === 'orn' ? 'ツリーを おすと つくよ。じぶんの かざりは おすと とれる　' + n + '/' + M.TREE_EACH : 'みんなの ツリーに つくよ');
  }
  // ---- 🎍 おしょうがつ ----
  const nyOn = () => M.nyOn(now()), asks = () => [M.gotToshi(bag(), now()) ? 0 : 1, M.drewKuji(bag(), now()) ? 0 : 1];
  function newYear() {
    ui.frame('ny', '🎍 あけまして おめでとう'); canvas(VW, 330, 'treePic nyPic'); const [a, b] = asks(), left = M.kujiLeft(bag(), now());
    const row = el('div', 'choices'); btn(row, a ? '💌 おとしだまを もらう' : '💌 おとしだまは もらったよ', () => { send({ t: 'tr', a: 'toshi' }); }, a ? 'ok' : '').disabled = !a; btn(row, b ? '🥢 おみくじを ひく' : '🥢 おみくじは また あした', () => { send({ t: 'tr', a: 'kuji' }); }, b ? 'ok' : '').disabled = !b;
    ui.label('1がつ 7にちまで。おみくじは 1にち 1かい' + (left ? '　あと ' + left + 'かい ひくと かがみもち' : ''));
  }
  // ---- 🍉 スイカわり ----
  let bonk = -9999, bonkN = 0, lastHit = -9999; const juice = [];
  const melonAt = () => { if (!M.melonOn(now())) return null; const i = M.melonSpot(S(), R.dayOf(now())); return i < 0 ? null : { i, x: i % S().W + 0.5, y: Math.floor(i / S().W) + 0.5, q: M.melonOf(S(), now()) }; };
  function goMelon() {
    const m = melonAt(); if (!m) return; const go = () => { const q = melonAt()?.q, t = performance.now(); if (!q || q.hp > 0 && t - lastHit < M.MELON_GAP) return; lastHit = t; if (q.hp > 0) { swing(); sound.tone(150, 0.09, 'triangle', 0.16, 0, 90); } send({ t: 'melon' }); };
    if (dist(m.x, m.y) < 1.8) return go(); stop(); if (!task({ i: m.i, r: 1.5, go })) notice('とおれないよ');
  }
  let lastFire = -1, lastTick = 0;
  function yearSky(c, w, h) { // としこしの かずと 花火
    const n = M.countdown(now()); if (n) { if (n <= 10 && n !== lastTick) { lastTick = n; sound.pop(); } const big = n <= 10, s = big ? Math.min(w, h) * 0.3 : 26, y = big ? h * 0.36 : Math.max(118, h * 0.2), text = big ? n : 'あたらしい としまで ' + n; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '900 ' + s + 'px system-ui'; c.lineWidth = s * 0.16; c.strokeStyle = 'rgba(60,40,80,.7)'; c.strokeText(text, w / 2, y); c.fillStyle = '#ffe27a'; c.fillText(text, w / 2, y); c.restore(); return; }
    if (!M.nyFire(now())) return; const k = Math.floor(now() / 900); if (k === lastFire) return; lastFire = k; fire({ k: ['s', 'big', 'heart', 's', 'big'][k % 5], seed: k % 1e6 });
  }
  function goTree() { stop(); if (!task({ i: Math.floor(M.TREE.y) * S().W + Math.floor(M.TREE.x), r: 2.4, go: () => (nyOn() ? newYear() : tree()) })) notice('とおれないよ'); }

  // ---- 🐾 ペット ----
  let digging = null, wagT = -9999, lastDay = -1;
  const spots = () => { const D = bag().dig; return mine() && D?.day === R.dayOf(now()) ? D.s.map((i, v) => ({ v, x: i % S().W + 0.5, y: Math.floor(i / S().W) + 0.5 })).filter((q) => !D.g.includes(q.v)) : []; };
  const nearest = () => spots().map((q) => [q, dist(q.x, q.y)]).sort((a, b) => a[1] - b[1])[0];
  function petUi(pickNew) {
    const Q = mine(), L = bag().pet?.l || {}; ui.frame('pet', '🐾 ペット');
    if (!Q || pickNew) {
      const cost = M.nextPetCost(bag()); el('p', 'mkNote', Q ? 'もう 1ぴき おむかえする？　' + coinHTML + bag().money + '/' + cost : 'どのこと くらす？　はじめの 1ぴきは ただ！');
      const g = el('div', 'mkGrid petGrid'); for (const k in M.PETS) { if (L[k]) continue; const b = btn(g, '', () => send({ t: 'pet', a: 'get', k })); b.disabled = bag().money < cost; b.setAttribute('aria-label', M.PETS[k]); const c = el('canvas', '', undefined, b); c.width = c.height = 120; drawPet(c.getContext('2d'), { k, c: { dog: 2, cat: 1, rabbit: 0, chick: 6, penguin: 4, hamster: 1 }[k], p: 0, s: 0 }, 56, 100, { k: 2.4 }); el('small', '', M.PETS[k], b); }
      if (Q) btn(ui.footer(), 'もどる', () => petUi()); return;
    }
    sheet.firstChild.classList.add('petHead'); const cv = canvas(400, 230, 'manPic petPic'); cv.onclick = pat; const l = L[Q.k], day = R.dayOf(now()), lv = M.petLv(l);
    el('p', 'mkNote', '<b>' + '💛'.repeat(lv + 1) + '🤍'.repeat(M.LOVE.length - 1 - lv) + '</b>　' + (bag().dig?.day === day ? '🦴 ここほれ ' + spots().length + 'かしょ' : ''));
    const names = Object.keys(L); if (names.length > 1) { const row = el('div', 'choices'); for (const k of names) { const b = btn(row, '', () => { send({ t: 'pet', a: 'go', k }); sound.pop(); }, 'pick' + (k === Q.k ? ' sel' : '')); b.setAttribute('aria-label', M.PETS[k]); const c = el('canvas', '', undefined, b); c.width = c.height = 88; drawPet(c.getContext('2d'), { k, ...L[k] }, 40, 76, { k: 1.8 }); } }
    const set = (q) => { Object.assign(l, q); send({ t: 'pet', a: 'look', ...q }); sound.pop(); mark(); };
    const row = (label, list, key, paint) => { const r = el('div', 'choices'); el('small', 'rowName', label, r); list.forEach((c, k) => { const v = key === 's' ? k - 1 : k, b = btn(r, key === 's' && !k ? '−' : '', () => set({ [key]: v }), key === 'p' ? '' : 'dot'); b.dataset[key] = v; paint(b, c); }); };
    row('け', M.COATS, 'c', (b, c) => (b.style.background = c)); row('もよう', M.MARKS, 'p', (b, c) => (b.textContent = c)); row('マフラー', [null, ...TINTS], 's', (b, c) => c && (b.style.background = c));
    if (bag().pw?.length) { const r = el('div', 'choices'); el('small', 'rowName', 'おしゃれ', r); for (const k of ['', ...bag().pw]) { const b = btn(r, k ? '' : '−', () => set({ h: k }), 'pick'); b.dataset.h = k; b.setAttribute('aria-label', k ? M.PET_WEAR[k][0] : 'なし'); if (k) { const c = el('canvas', '', undefined, b); c.width = c.height = 88; drawPet(c.getContext('2d'), { k: Q.k, ...l, h: k }, 38, 80, { k: 1.8 }); } } }
    const mark = () => { for (const b of sheet.querySelectorAll('.choices button')) b.classList.toggle('sel', b.dataset.h !== undefined ? b.dataset.h === (l.h || '') : b.dataset.c ? +b.dataset.c === l.c : b.dataset.p ? +b.dataset.p === l.p : b.dataset.s ? +b.dataset.s === l.s : b.classList.contains('sel')); }; mark();
    const f = ui.footer(); f.classList.add('wrap'); btn(f, '✋ なでる', pat, 'ok'); btn(f, l.f === day ? '🍖 おなか いっぱい' : '🍖 ごはん', feedUi).disabled = l.f === day; if (names.length < Object.keys(M.PETS).length) btn(f, '➕ おむかえ', () => petUi(true));
  }
  function pat() { const Q = mine(); if (!Q) return; wagT = performance.now(); sound.chime(); if (ui.page !== 'pet') { const q = sims.get(id); if (q && player.inside < 0) cheer(q.x, q.y, 5); } if (Q.d !== R.dayOf(now())) send({ t: 'pet', a: 'pat' }); }
  function feedUi() { const list = R.ITEM_KEYS.filter((k) => R.ITEMS[k].food && bag().bag[k] > 0); ui.frame('petf', '🍖 なにを あげる？'); if (!list.length) el('p', 'mkNote', 'たべものが ないよ。はたけや しょくどうへ いこう'); const g = el('div', 'mkGrid'); for (const k of list) { const b = btn(g, '', () => { send({ t: 'pet', a: 'feed', k }); }); b.append(face(k)); el('small', '', '×' + bag().bag[k], b); b.setAttribute('aria-label', nameOf(k)); } btn(ui.footer(), 'もどる', () => petUi()); }
  function goDig(q) { stop(); if (!task({ i: Math.floor(q.y) * S().W + Math.floor(q.x), r: 1.75, go: () => { digging = { ...q, t: performance.now(), sent: 0 }; } })) notice('とおれないよ。きや いわを どけよう'); }

  // ひとり ぶんの ペットの うごき（かいぬしの うしろ。じぶんの こは ここほれの ほうへ すこし さきに いく）
  function walk(pid, o, t, key = pid) {
    let q = sims.get(key); if (!q || Math.hypot(q.x - o.x, q.y - o.y) > 6) sims.set(key, (q = { x: o.x - 0.9, y: o.y + 0.15, face: 1, wk: 0, t, ox: o.x, oy: o.y, hx: -0.9, hy: 0.15 }));
    const dt = Math.min(0.1, (t - q.t) / 1000), dx = o.x - q.ox, dy = o.y - q.oy, d = Math.hypot(dx, dy); q.t = t; if (d > 0.01) { q.hx += (-dx / d * 0.95 - q.hx) * Math.min(1, dt * 5); q.hy += (-dy / d * 0.7 + 0.12 - q.hy) * Math.min(1, dt * 5); } q.ox = o.x; q.oy = o.y;
    let gx = o.x + q.hx, gy = o.y + q.hy, fast = 1; q.find = 0;
    if (pid === id && key === pid) { if (digging) { gx = digging.x - 0.35; gy = digging.y + 0.1; fast = 1.6; } else { const n = nearest(); if (n && n[1] < 8) { const u = Math.min(1, 2 / Math.max(0.1, n[1])); gx = o.x + (n[0].x - o.x) * u - 0.3; gy = o.y + (n[0].y - o.y) * u + 0.1; q.find = 1; } } }
    q.play = 0; if (key === pid && !(pid === id && digging) && !(o.in >= 0 || o.inside >= 0)) { const s = S(), b = s.ball, ms = now(); if (b && b.a !== null && ms - b.t < 5500) { const w = M.ballAt(s, ms); if (Math.hypot(w.x - o.x, w.y - o.y) < 5.3) { gx = w.x - (q.x > w.x ? -0.45 : 0.45); gy = w.y + 0.05; fast = 1.5; q.find = 0; q.play = 1; } } } // ⚽ ころがる ボールを おいかける
    const ex = gx - q.x, ey = gy - q.y, e = Math.hypot(ex, ey), sp = Math.min(e, dt * Math.max(2, e * 5) * fast); if (e > 0.06) { q.x += ex / e * sp; q.y += ey / e * sp; if (Math.abs(ex) > 0.05) q.face = ex > 0 ? 1 : -1; q.wk += sp; q.go = sp > 0.004; } else q.go = false; return q;
  }
  function draw(c, t, Ls) {
    const s = S(), n = night(); if (treeOn()) Ls.push([M.TREE.y + 0.2, () => { c.save(); c.translate(M.TREE.x * T, M.TREE.y * T + 6); drawTree(c, s.tree, t, gifts()); c.restore(); }]); else if (nyOn()) Ls.push([M.TREE.y + 0.2, () => { c.save(); c.translate(M.TREE.x * T, M.TREE.y * T + 6); drawNew(c, t, asks()); c.restore(); }]);
    for (const [i, by] of S().hid || []) { const x = (i % S().W + 0.5) * T, y = (Math.floor(i / S().W) + 0.6) * T; Ls.push([y / T - 0.3, () => { // もりあがった つちと ✕
      c.fillStyle = '#a8764a'; c.beginPath(); c.ellipse(x, y, 17, 9, 0, 0, 7); c.fill(); c.fillStyle = '#c08d5c'; c.beginPath(); c.ellipse(x, y - 3, 13, 6, 0, 0, 7); c.fill(); c.strokeStyle = by === id ? '#fff3d8' : '#e8453c'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 6, y - 7); c.lineTo(x + 6, y); c.moveTo(x + 6, y - 7); c.lineTo(x - 6, y); c.stroke();
      if (by !== id) { const u = Math.sin(t / 300 + i); if (u > 0) emoji(c, '✨', x + 14, y - 14, 14 * u + 4); } }]); }
    const ml = melonAt(); if (ml) { Ls.push([ml.y, () => { const u = t - bonk; drawMelon(c, ml.x * T, ml.y * T, ml.q.hp, M.MELON_HP, u < 240 ? Math.sin(u / 16) * 5 * (1 - u / 240) : 0); const can = ml.q.hp <= 0 && !ml.q.ate.includes(id); if (can || ml.q.hp === M.MELON_HP) emoji(c, can ? '👇' : '💥', ml.x * T, ml.y * T - 80 + Math.sin(t / 260) * 4, 24); }]); }
    if (juice.length) Ls.push([999, () => { for (let k = juice.length - 1; k >= 0; k--) { const p = juice[k], u = (t - p.t) / 1000; if (u > 0.9) { juice.splice(k, 1); continue; } c.globalAlpha = Math.min(1, (0.9 - u) * 3); c.fillStyle = p.c; c.beginPath(); c.arc(p.x + p.vx * u, p.y + p.vy * u + 420 * u * u, p.r, 0, 7); c.fill(); } c.globalAlpha = 1; }]);
    const day = R.dayOf(now()); if (mine() && day !== lastDay && s.day === day) { lastDay = day; if (bag().dig?.day !== day) send({ t: 'pet', a: 'sniff' }); }
    for (const q of spots()) if (dist(q.x, q.y) < 6) Ls.push([q.y - 0.3, () => { const X = q.x * T, Y = q.y * T; c.fillStyle = 'rgba(120,80,45,.55)'; c.beginPath(); c.ellipse(X, Y + 5, 17, 8, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,250,220,.9)'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - 6, Y); c.lineTo(X + 6, Y + 9); c.moveTo(X + 6, Y); c.lineTo(X - 6, Y + 9); c.stroke(); if (Math.sin(t / 260 + q.v) > 0) emoji(c, '✨', X + 14, Y - 12, 17); }]);
    if (digging) { const f = t - digging.t; if (f > 1300 && !digging.sent) { digging.sent = 1; send({ t: 'pet', a: 'dig', v: digging.v }); } if (f > 4000) digging = null; }
    for (const [pid, o, inn] of [[id, player, player.inside], ...[...others].map(([k, o]) => [k, o, o.in])]) {
      const p = pid === id ? M.petPub(bag()) : pets.get(pid); if (!p || inn >= 0 || at.has(pid)) { sims.delete(pid); continue; }
      const q = walk(pid, o, t), dg = pid === id && digging && !digging.done && Math.hypot(q.x - digging.x, q.y - digging.y) < 0.7;
      const mk = q.go ? null : mood(pid, t), md = mk?.k, b2 = Math.abs(Math.sin(t / 135)), up = md === 4 ? b2 * 10 : md === 6 ? b2 * 14 : md === 3 && mk.u < 320 ? Math.sin(mk.u / 320 * Math.PI) * 16 : 0, tip = md === 4 ? Math.sin(t / 200) * 0.22 : md === 7 ? 0.12 : md === 8 ? -0.2 : 0; // ✋ かいぬしの きもちに あわせる
      Ls.push([q.y, () => { if (md) { c.save(); c.translate(q.x * T, q.y * T - up); c.rotate(tip); if (md === 7) c.scale(1.08, 0.8 + Math.sin(t / 700) * 0.03); c.translate(-q.x * T, -q.y * T); } drawPet(c, p, q.x * T, q.y * T, { t, face: q.face, wk: q.go ? q.wk : 0, sit: !q.go, dig: dg, wag: q.play || md && md !== 7 || q.find || (pid === id && t - wagT < 1600), k: 1.2 }); if (md) c.restore(); if (md === 7 || md === 1) { const u = (t / 1400) % 1; c.globalAlpha = Math.sin(u * Math.PI); emoji(c, md === 7 ? '💤' : '💕', q.x * T + 12 + Math.sin(u * 5) * 5, q.y * T - 34 - u * 22, 17); c.globalAlpha = 1; } if (dg) for (let k = 0; k < 4; k++) { const u = (t / 300 + k / 4) % 1; c.fillStyle = '#94683f'; c.beginPath(); c.arc(q.x * T + 14 + q.face * u * 16 + k * 3, q.y * T - Math.sin(u * 3.1) * 24, 3, 0, 7); c.fill(); } else if (q.find && !q.go) emoji(c, '❗', q.x * T + 8, q.y * T - 46 + Math.sin(t / 130) * 3, 20); }]);
    }
  }
  function lights(glow, n) { if (nyOn()) glow(M.TREE.x * T, M.TREE.y * T - 60, 150, 0.4 * n); if (!treeOn()) return; const s = S().tree; glow(M.TREE.x * T, M.TREE.y * T - 185, 62, 0.22 * n); if (s.li < 3) glow(M.TREE.x * T, M.TREE.y * T - 80, 170, 0.32 * n); }
  let waved = -9999, rang = -1; const dropped = [];
  function santaAt(w, h) { const u = (now() % 75000) / 14000; return u > 1 ? null : [w + 180 - u * (w + 460), 150 + h * 0.07 - Math.sin(u * 3.1) * h * 0.03, u]; }
  function skyTap(x, y, w, h) { // 🎅 サンタに てを ふる
    const p = M.eve(now()) && santaAt(w, h), t = performance.now(); if (!p || x < p[0] - 40 || x > p[0] + 225 || y < p[1] - 66 || y > p[1] + 46) return false; if (t - waved < 1200) return true; waved = t;
    for (let k = 0; k < 7; k++) dropped.push({ t: t + k * 130, x: p[0] + 176 - k * 16, y: p[1] + 16, e: k % 4, v: (k % 3 - 1) * 22 }); [784, 784, 784, 0, 784, 784, 784, 0, 784, 1175, 988, 1047, 784].forEach((q, k) => q && sound.tone(q, 0.14, 'triangle', 0.11, k * 0.15)); notice('🎅 メリー クリスマス！'); return true;
  }
  function drawGifts(c, t, h) { for (let k = dropped.length - 1; k >= 0; k--) { const g = dropped[k], u = (t - g.t) / 1000; if (u < 0) continue; const y = g.y + u * 95; if (u > 5 || y > h * 0.82) { dropped.splice(k, 1); continue; } c.globalAlpha = Math.min(1, (h * 0.82 - y) / 60); drawGift(c, g.e, g.x + g.v * u + Math.sin(u * 3 + g.v) * 10, y, Math.sin(u * 3 + g.v) * 0.3, 1.15); c.globalAlpha = 1; } }
  function sky(c, t, w, h) { // 24・25にちの サンタ（とけいで きまるので みんな おなじ ときに みえる）
    yearSky(c, w, h); const n = now(); if (!M.eve(n)) return; drawGifts(c, t, h); const p = santaAt(w, h); if (!p) return; const [x, y, u] = p, turnNo = Math.floor(n / 75000); if (rang !== turnNo) { rang = turnNo; if (u < 0.3) for (let k = 0; k < 8; k++) for (const q of [2093, 2637]) sound.tone(q, 0.07, 'sine', 0.035, k * 0.17); } // りんりん♪
    drawSanta(c, x, y, t, t - waved < 1800);
  }

  // ---- 💛 じゅうにん ----
  let vill = -1, line = '';
  const lvOf = (v) => R.friendLv(bag().fr?.[v]), hearts = (v) => { const l = lvOf(v); return '❤️'.repeat(l) + '🤍'.repeat(5 - l); };
  const gave = (v) => bag().gv?.[v] === R.dayOf(now());
  function words(v) {
    const s = S(), w = R.skyAt(s, now()), l = lvOf(v), love = R.VILL[v].love, own = [['きのみを どこに うめたか わすれちゃった', 'しっぽが あると あったかいよ'], ['まるまると ころがるのが とくい！', 'とげとげ だけど やさしいよ'], ['ゆっくり いくのが すきなんだ', 'こうらの なかは しずかだよ'], ['よるの ほうが よく みえるんだ', 'ほしが きれいな しまだね'], ['ほっぺに いっぱい はいるよ', 'ぐるぐる はしるの だいすき！'], ['……ねむいなあ', 'ゆっくり おいで……'], ['きょうは なに つれるかな', 'いしを てで ころがすのが すき']][v];
    const out = [...own, ...own]; if (w.k === 'snow') out.push('ゆきだ！　ゆきだるま つくろうよ', 'てが つめたいね'); if (w.k === 'rain' && w.f) out.push('あめの あとは にじが でるかも', 'はたけが よろこんでるね'); { const g = S().garden, ks = new Set([...g.p.values()].map((c) => c[0].replace(/\d$/, ''))), l = S().song; // 🎨の あそび: ある ものは たのしみ、ない ものは おしえる
      out.push(['spa', 'milkspa', 'rosespa'].some((k) => ks.has(k)) ? 'おんせん、ぽかぽかで さいこう！' : '🎨で なぞると おんせんが つくれるよ', ks.has('note') ? 'おとの みち、ぼくも ふんじゃった！' : '🎨に ふむと なる みちが あるよ', ks.has('rink') ? 'こおりの うえ、すいすい だね！' : '🎨で スケートリンクも つくれるよ', l ? 'しまの うた、おぼえちゃった♪' : ''); if (!out.at(-1)) out.pop(); }
    { const other = (s.hid || []).some(([, by]) => by !== id), tips = ['✋を もういちど おすと、きもちを だせるよ', '✋の 🌳で、きや いわに へんしん できるよ', '🌳から かくれんぼを はじめられるよ', '🎒の ⛏️で プレゼントを うめられるよ', '👕で しゃぼんだまを もてるよ', 'ひろばの ボール、けってみた？'];
      out.push(pick(tips), other ? 'つちが もりあがってる ところ、なにか あるかも！' : pick(tips)); if (M.seekOn(s, now())) out.push('しーっ！ だれか かくれてるよ', 'ときどき めが あくんだって'); } // あたらしい あそびを おしえる
    { const q = R.season(now()); if (q === 'spring') out.push('さくらが きれいだね！', 'はなびらの やまを とおると ふわっと するよ'); if (M.melonOn(now())) out.push('すなはまに おおきな スイカが あるよ！', 'みんなで スイカわり しよう！'); if (q === 'autumn') out.push('はっぱが まっかだね！', 'はっぱの やま、ふむと たのしいよ'); } if (treeOn()) out.push('ツリー、きれいだね！', 'サンタさん くるかな？'); if (nyOn()) out.push('あけまして おめでとう！', 'おもち たべた？', 'おみくじ、なにが でた？');
    if (R.festOpen(s.fest, now())) out.push('おまつり たのしいね！'); if (mine()) out.push('そのこ、かわいいね！', 'ペットは たからものの においが わかるんだって'); if (s.stalls?.size) out.push('おみせ、のぞいて みたよ'); if (!mine()) out.push('🎒の 🐾から ペットを おむかえ できるよ', '🎒の 🐾から ペットを おむかえ できるよ'); if (l >= 1) out.push('じつはね、' + nameOf(love[0]) + 'が だいすき'); if (l >= 2) out.push(nameOf(love[1]) + 'も すきなんだ', 'こんど おうちに あそびに いくね'); if (l >= 4) out.push('きみと あえて よかった！', 'ずっと ともだちだよ'); return pick(out);
  }
  function meet(v, fresh = true) { // v と むきあった
    vill = v; if (fresh) { line = words(v); const tk = bag().tk; if (!(tk?.d === R.dayOf(now()) && tk.v.includes(v))) { const r = act({ a: 'talk', v }); if (r.ok && r.up) return letter(v, r.up); } }
    ui.frame('vl', R.VILL[v].name); const top = el('div', 'villTop'); el('span', 'villFace', R.VILL[v].e, top); const n = bag().fr?.[v] || 0, l = lvOf(v), a = l ? R.FRIEND[l - 1] : 0, b = R.FRIEND[l]; const q = el('div', '', '<b class="villHeart">' + hearts(v) + '</b><i class="villBar"><i style="width:' + (b ? Math.round((n - a) / (b - a) * 100) : 100) + '%"></i></i>', top); el('p', 'villSay', line, q);
    if (gave(v)) el('p', 'mkNote', '💕 プレゼント ありがとう！　また あした ね');
    else { const want = R.villWant(S(), v, now()), list = [...new Set([want, ...R.VILL[v].love.filter((k) => bag().bag[k] > 0)])], g = el('div', 'mkGrid'); el('p', 'mkNote', 'きょう ほしいもの', g).style.gridColumn = '1/-1'; for (const k of list) { const have = bag().bag[k] || 0, x = btn(g, '', () => give(v, k)); x.disabled = !have; x.append(face(k)); el('small', R.VILL[v].love.includes(k) ? 'hot' : '', (R.VILL[v].love.includes(k) ? '💛 ' : '') + coinHTML + R.giftValue(k, R.dayOf(now())), x); x.setAttribute('aria-label', nameOf(k)); } if (!(bag().bag[want] > 0)) ui.label(nameOf(want) + 'を もって きてね'); }
    const f = ui.footer(); btn(f, '💛 みんな', folk); btn(f, 'またね', ui.close, 'ok');
  }
  function give(v, k) {
    const r = act({ a: 'gift', v, k }); if (!r.ok) { notice(r.why === 'far' ? 'もうすこし ちかくへ' : 'もういちど'); return; }
    sound.chime(); const q = R.villPos(S(), v, now()); if (player.inside < 0) cheer(q.x, q.y, 8, R.giftValue(k, R.dayOf(now()))); line = r.love ? pick(['わあ！ だいすきな ' + nameOf(k) + 'だ！', 'これ、いちばん すき！']) : pick(['ありがとう！　うれしいな', 'ちょうど ほしかったんだ！']); if (r.up) letter(v, r.up); else meet(v, false);
  }
  const WORDS = ['', 'なかよく してくれて ありがとう。\nこれ、すこしだけど つかってね', 'また おはなし しようね。\nこんど おうちに あそびに いくよ！', 'きみの おへやに にあうと おもって\nこれを つくったよ', 'きみが いると しまが たのしい！\nおれいを うけとってね', 'いちばんの ともだちへ。\nいっしょの しゃしんを かざってね'];
  function letter(v, lv) {
    sound.yay(); ui.frame('let', '💌 ' + R.VILL[v].name + ' から'); const p = el('div', 'letter'); el('span', 'villFace', R.VILL[v].e, p); el('p', '', WORDS[lv].replace('\n', '<br>'), p); el('b', 'villHeart', '❤️'.repeat(lv) + '🤍'.repeat(5 - lv), p);
    const g = el('div', 'gotRow'); for (const [k, n] of Object.entries(R.friendGift(v, lv))) { const x = el('div', '', undefined, g); if (k === 'money') x.innerHTML = '<span>' + coinHTML + '</span>'; else x.append(face(k)); el('small', '', (k === 'money' ? '' : nameOf(k)) + ' ＋' + n, x); } btn(ui.footer(), 'ありがとう！', () => meet(v, false), 'ok');
  }
  function folk() {
    ui.frame('folk', '💛 しまの なかま'); const n = R.villN(S()); for (let v = 0; v < R.VILL.length; v++) { const r = el('div', 'offer folkRow'); if (v >= n) { el('span', 'villFace dim', '？', r); el('span', '', 'まだ きて いないよ<small>' + (v === n ? 'みんなと なかよく すると ひっこして くる　' + Math.min(S().folk.pts, R.MOVE_IN[v - 3]) + '/' + R.MOVE_IN[v - 3] : '') + '</small>', r); if (v > n) { r.remove(); break; } continue; }
      const h = R.villHome(S(), v, now()), l = lvOf(v); el('span', 'villFace', R.VILL[v].e, r); el('span', '', R.VILL[v].name + '<br><b class="villHeart">' + hearts(v) + '</b><small>' + (h >= 0 ? '🏠 ' + (S().house.get(h).own === id ? 'きみの おうちに きてるよ！' : who(S().house.get(h).own).av + ' の おうちに いるよ') : gave(v) ? '💕 きょうは もう あげたよ' : l ? 'すき: ' + R.VILL[v].love.slice(0, l).map(nameOf).join('・') : 'すきな ものは なにかな？') + '</small>', r); }
    btn(ui.footer(), 'とじる', ui.close, 'ok');
  }
  // ---- 📅 しまの にっき ----
  function showDiary(l) {
    const it = (k) => (R.ITEMS[k]?.e || '') + ' ' + nameOf(k), av = (i) => (i === id ? 'きみ' : who(i).av || 'だれか'), day = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return +d; }, today = day(now());
    const SAY = { come: ['👋', () => 'あそびに きたよ'], house: ['🏠', () => 'おうちを たてたよ'], wide: ['🔨', () => 'おうちを ひろく したよ'], melon: ['🍉', () => 'さいごの ひとうちで スイカが われたよ！'], hid: ['🎁', ([q, k]) => av(q) + ' が うめた ' + it(k) + 'を みつけたよ'], seek: ['👀', () => 'かくれた どうぶつを ぜんぶ みつけたよ'], found: ['🌳', (q) => 'へんしん してた ' + av(q) + ' を みつけたよ'], folk: ['💛', (v) => R.VILL[v].e + ' ' + R.VILL[v].name + 'が ひっこして きたよ'] };
    ui.frame('diary', '📅 しまの にっき'); let last = null;
    for (const [t, by, k, x] of [...l].reverse()) {
      if (!SAY[k]) continue; const d = day(t); if (d !== last) { last = d; const n = Math.round((today - d) / 864e5), q = new Date(t); ui.label(n <= 0 ? 'きょう' : n === 1 ? 'きのう' : (q.getMonth() + 1) + 'がつ ' + q.getDate() + 'にち'); }
      const r = el('div', 'offer folkRow'), q = new Date(t); el('span', 'villFace', who(by).av || '🐾', r); const b = el('span', '', '', r); b.textContent = SAY[k][0] + ' ' + SAY[k][1](x); const s = document.createElement('small'); s.textContent = q.getHours() + ':' + String(q.getMinutes()).padStart(2, '0'); b.append(s);
    }
    if (!l.length) ui.label('まだ なにも ないよ'); btn(ui.footer(), 'とじる', ui.close, 'ok');
  }
  // へやの なか: あそびに きた じゅうにんと ペット。g = { C, X0, Y0, RW, RH }
  const guestsIn = (a) => { const s = S(), out = []; for (let v = 0; v < R.villN(s); v++) if (R.villHome(s, v, now()) === a) out.push(v); return out; };
  function roam(h, key, g, t) { // かぐの ない ますを あるく
    const k0 = Math.floor(now() / 7000), sp = (k) => { for (let j = 0; j < 12; j++) { const x = Math.floor(R.hash(key, k, j, 5) * g.RW), y = 1 + Math.floor(R.hash(key, k, j, 6) * (g.RH - 1)); if (free(h, x, y)) return [x + 0.5, y + 0.55]; } return [g.RW / 2, g.RH - 0.6]; }, a = sp(k0), b = sp(k0 + 1), u = Math.max(0, Math.min(1, ((now() % 7000) / 7000 - 0.6) / 0.4)), e = u * u * (3 - 2 * u); return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e, go: u > 0 && u < 1 && (a[0] !== b[0] || a[1] !== b[1]), face: b[0] >= a[0] ? 1 : -1 };
  }
  const roomNow = [];
  function drawRoom(c, a, h, g, Ls, t) {
    roomNow.length = 0; const { C, X0, Y0 } = g, k = C / 48 * 1.1;
    for (const v of guestsIn(a)) { const q = roam(h, v + 1, g, t), X = X0 + q.x * C, Y = Y0 + q.y * C; roomNow.push({ v, x: q.x, y: q.y }); Ls.push([q.y + 0.4, () => { const hop = q.go ? Math.abs(Math.sin(t / 110)) * 5 : Math.sin(t / 500) * 1.5; c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(X, Y + 0.3 * C, 0.3 * C, 0.1 * C, 0, 0, 7); c.fill(); c.save(); c.translate(X, Y - 0.1 * C - hop); c.scale(-q.face, 1); emoji(c, R.VILL[v].e, 0, 0, C * 0.86); c.restore(); if (!q.go) emoji(c, gave(v) ? '💕' : '💬', X + 0.4 * C, Y - 0.72 * C, C * 0.36); }]); }
    const list = []; const O = h.own === id ? M.petPub(bag()) : pets.get(h.own), out = O && (h.own === id ? player.inside === a : others.get(h.own)?.in === a); if (O) for (const [j, p] of O.home.entries()) list.push([p, 40 + j]); if (O && !out && h.own !== id && !others.has(h.own)) list.push([O, 39]);
    for (const [p, key] of list) { const q = roam(h, key, g, t); Ls.push([q.y + 0.3, () => drawPet(c, p, X0 + q.x * C, Y0 + (q.y + 0.3) * C, { t, face: q.face, wk: q.go ? t / 300 : 0, sit: !q.go, k })]); }
    for (const [pid, o] of [[id, room], ...[...others].filter(([, o]) => o.h === a && o.room).map(([k, o]) => [k, o.room])]) { const p = pid === id ? M.petPub(bag()) : pets.get(pid); if (!p) continue; const q = walk(pid, o, t, 'r' + pid), x = Math.max(0.4, Math.min(g.RW - 0.4, q.x)), y = Math.max(1.3, Math.min(g.RH - 0.3, q.y + 0.35)); if (pid === id) roomNow.push({ pet: 1, x, y: y - 0.3 }); Ls.push([y, () => drawPet(c, p, X0 + x * C, Y0 + y * C, { t, face: q.face, wk: q.go ? q.wk : 0, sit: !q.go, wag: pid === id && t - wagT < 1600, k })]); }
  }
  function roomTap(x, y) { const q = roomNow.find((e) => Math.hypot(e.x - x, e.y - y - 0.1) < 0.6); if (!q) return false; if (q.pet) { pat(); cheer(q.x, q.y, 5, 0, true); } else meet(q.v); return true; }

  function tap(x, y) {
    { const h = (S().hid || []).find(([i]) => Math.hypot(x - (i % S().W + 0.5), y - (Math.floor(i / S().W) + 0.55)) < 0.6); if (h) { digHid(h[0]); return true; } }
    { const m = melonAt(); if (m && Math.abs(x - m.x) < 1 && y < m.y + 0.55 && y > m.y - 1.4) { goMelon(); return true; } }
    if ((treeOn() || nyOn()) && Math.abs(x - M.TREE.x) < 1.35 && y < M.TREE.y + 0.4 && y > M.TREE.y - 4) { goTree(); return true; }
    for (const q of spots()) if (Math.hypot(x - q.x, y - q.y) < 0.75 && dist(q.x, q.y) < 6.5) { goDig(q); return true; }
    const p = sims.get(id); if (p && mine() && Math.hypot(x - p.x, y - p.y + 0.35) < 0.55) { const n = nearest(); if (n && n[1] < 8) goDig(n[0]); else pat(); return true; }
    for (const [pid, q] of sims) if (pid !== id && pets.has(pid) && Math.hypot(x - q.x, y - q.y + 0.35) < 0.5) { cheer(q.x, q.y, 3); sound.pop(); return true; }
    return false;
  }
  // ---- 👀 どうぶつ さがし ----
  function digSeek(k) { const s = S(), i = s.seek.l[k][0], go = () => send({ t: 'seek', a: 'got', k }), x = i % s.W + 0.5, y = Math.floor(i / s.W) + 0.5; if (dist(x, y) < 2.2) return go(); stop(); if (!task({ i, r: 1.8, go })) notice('とおれないよ'); }
  function seekTap(x, y, now) { const s = S(); if (!M.seekOn(s, now)) return false; const k = s.seek.l.findIndex(([i, f, , by]) => !by && Math.abs(x - i % s.W - 0.5) < 0.55 && y < Math.floor(i / s.W) + 1 && y > Math.floor(i / s.W) + 0.5 - (['tree', 'apple', 'lamp'].includes(f) ? 1.6 : 0.8)); if (k < 0) return false; digSeek(k); return true; }
  // ---- 🎁 うめる プレゼント ----
  function hide(k) {
    const s = S(), x = Math.floor(player.x), y = Math.floor(player.y), l = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => (y + b) * s.W + x + a), i = l.find((j) => M.hideOk(s, j));
    if (i === undefined) return notice('くさや すなの うえで うめてね'); send({ t: 'hid', a: 'put', i, k });
  }
  function digHid(i) { const s = S(), go = () => { sound.tone(160, 0.1, 'triangle', 0.15, 0, 90); send({ t: 'hid', a: 'dig', i }); }, x = i % s.W + 0.5, y = Math.floor(i / s.W) + 0.5; if (dist(x, y) < 1.8) return go(); stop(); if (!task({ i, r: 1.6, go })) notice('とおれないよ'); }
  function found() { const l = bag()?.hf; if (!l?.length) return; const [av, k] = l.at(-1); sound.chime(); notice('🎁 ' + av + ' が ' + R.ITEMS[k].e + ' を みつけて くれたよ！' + (l.length > 1 ? '（ぜんぶで ' + l.length + 'こ）' : '')); send({ t: 'hid', a: 'seen' }); }
  function leaf() { const i = Math.floor(player.y) * S().W + Math.floor(player.x); if (M.leafAt(S(), { ...bag(), id }, i, now())) send({ t: 'leaf', i }); } // やまを ふんだ。なにか ある ときだけ おくる
  function message(m) {
    const s = S();
    if (m.t === 'melon') {
      if (m.why) { if (m.why !== 'far') notice(m.why === 'again' ? '🍉 おいしかったね！　また あした' : 'もういちど'); return; }
      s.melon = m.melon; const q = melonAt(); if (!q) return; const near = player.inside < 0 && dist(q.x, q.y) < 14; if (m.got) { if (m.by === id) { sound.chime(); notice('🍉 すいかを もらった！'); } return; }
      bonk = performance.now(); bonkN = m.open ? 46 : 5; for (let k = 0; k < bonkN; k++) juice.push({ t: bonk, x: q.x * T, y: q.y * T - 18, vx: (Math.random() - 0.5) * (m.open ? 420 : 200), vy: -80 - Math.random() * (m.open ? 300 : 120), r: 2 + Math.random() * 3, c: k % 5 ? '#ef5350' : k % 2 ? '#3a2a26' : '#8fd07a' });
      if (m.open) { if (near) sound.yay(); const mineToo = m.melon.by.includes(id); notice(mineToo ? '🍉 われた！　すいか ＋2' : '🍉 すなはまの スイカが われたよ！'); } else if (near && m.by !== id) sound.tone(150, 0.09, 'triangle', 0.08, 0, 90); return;
    }
    if (m.t === 'diary') { s.dn = 0; return showDiary(m.l); }
    if (m.t === 'seek') {
      if (m.why) return m.why === 'gone' ? undefined : notice({ busy: '👀 いま さがして いる ところだよ', far: 'もうすこし ちかくへ' }[m.why] || 'もっと ひろい ところで やろう');
      if (m.seek) { s.seek = m.seek; sound.chime(); return notice('👀 どうぶつが ' + m.seek.l.length + 'ひき かくれたよ。さがそう！'); }
      const q = s.seek?.l[m.k]; if (!q) return; q[3] = m.by; q[4] = performance.now(); sound.pop(); sound.chime(); cheer(q[0] % s.W + 0.5, Math.floor(q[0] / s.W), m.left ? 4 : 14, 0, !m.left);
      return notice(m.left ? '🎉 ' + q[2] + ' みーつけた！　あと ' + m.left + 'ひき' : '🎊 ' + q[2] + ' みーつけた！　ぜんぶ みつけたよ！');
    }
    if (m.t === 'hid') {
      if (m.why) return notice({ max: 'うめられるのは 5こまで。ほって もらおう！', gone: 'もう ほって あったよ', far: 'もうすこし ちかくへ' }[m.why] || 'ここには うめられないよ');
      if (m.add) s.hid.push(m.add); if (m.del !== undefined) s.hid = s.hid.filter((q) => q[0] !== m.del); if (m.put) { sound.tone(200, 0.12, 'triangle', 0.15, 0, 110); notice('🎁 うめたよ。だれが みつけるかな？'); }
      if (m.k) { sound.chime(); cheer(player.x, player.y - 0.4, 0, 0, false, R.ITEMS[m.k].e, 1); notice(m.from === id ? R.ITEMS[m.k].e + ' を ほりだした' : '🎁 ' + R.ITEMS[m.k].e + ' ' + nameOf(m.k) + 'が でてきた！'); } return;
    }
    if (m.t === 'leaf') { if (m.got) { sound.chime(); cheer(player.x, player.y - 0.4, 0, 0, false, R.ITEMS[m.got].e, 1); const n = M.leafOf(bag(), R.dayOf(now())).got.length; notice(R.ITEMS[m.got].e + ' ' + nameOf(m.got) + 'を みつけた！' + (n >= M.LEAF_MAX ? '　きょうは これで ぜんぶ' : '')); } return; }
    if (m.t === 'folk') { s.folk = m.folk; if (m.come !== undefined) { const v = R.VILL[m.come]; sound.yay(); notice('🎉 ' + v.e + ' ' + v.name + 'が ひっこして きたよ！'); } if (ui.page === 'folk') folk(); return 'rebuild'; }
    if (m.t === 'tr') {
      if (m.tree) s.tree = m.tree; if (m.put) { s.tree.o.push(m.put); if (m.put.own === id) hold = null; } if (m.del) s.tree.o = s.tree.o.filter((e) => e.id !== m.del); if (m.set) Object.assign(s.tree, m.set);
      if (m.why && (m.a === 'toshi' || m.a === 'kuji')) { notice({ far: 'もうすこし ちかくへ', again: 'もう もらったよ' }[m.why] || 'おしょうがつは おわったよ'); return; }
      if (m.why) { hold = null; notice({ far: 'もうすこし ちかくへ', full: '🎄 かざりで いっぱい！', each: 'ひとり ' + M.TREE_EACH + 'こ まで。じぶんの かざりを とって みよう', wait: '🎁 まだ あけられないよ', again: '🎁 もう あけたよ' }[m.why] || 'もういちど'); return; }
      if (m.got || m.kuji !== undefined) { sound.yay(); if (m.kuji !== undefined) { const q = M.KUJI[m.kuji]; ui.frame('let', '🥢 おみくじ'); const p = el('div', 'letter kuji'); el('b', '', q[0], p); el('p', '', q[2], p); } else ui.frame('let', nyOn() ? '💌 おとしだま' : '🎁 メリークリスマス！'); const g = el('div', 'gotRow big'), a = m.got && el('div', '', undefined, g); if (a) { a.append(face(m.got)); el('small', '', nameOf(m.got), a); } el('div', '', '<span>' + coinHTML + '</span><small>＋' + m.money + '</small>', g); btn(ui.footer(), 'やったー！', nyOn() ? newYear : tree, 'ok'); return; }
      if (ui.page === 'tree') { const y = sheet.scrollTop; tree(); sheet.scrollTop = y; } return;
    }
    if (m.id) { m.q ? pets.set(m.id, m.q) : pets.delete(m.id); return; }
    if (!m.ok) { if (m.a === 'dig') digging = null; if (m.why !== 'again') notice({ short: 'おかねが たりないよ', far: 'もうすこし ちかくへ', gone: 'もう ほったよ' }[m.why] || 'もういちど'); return; }
    if (m.a === 'get') { lastDay = -1; sound.yay(); notice('🐾 ' + M.PETS[bag().pet.a] + 'が なかまに なったよ！'); return petUi(); }
    if (m.a === 'dig') { if (digging) digging.done = 1; digging = null; sound.chime(); cheer(player.x, player.y - 0.4, 3, 0, false, m.got === 'money' ? '🪙' : R.ITEMS[m.got].e, m.c); notice('🦴 ' + (m.got === 'money' ? 'おかね' : nameOf(m.got)) + ' ＋' + m.c + (spots().length ? '　あと ' + spots().length + 'かしょ' : '　きょうの ぶんは ぜんぶ みつけた！')); return; }
    if (m.a === 'feed') { wagT = performance.now(); sound.yay(); notice('💛 おいしい！'); } if ((m.a === 'feed' || m.a === 'go' || m.a === 'pat') && ['pet', 'petf'].includes(ui.page)) petUi();
  }
  function tick(t) {
    const cv = sheet.querySelector('.treePic, .petPic'); if (!cv || document.querySelector('#voyage').hidden) return; const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    if (cv.classList.contains('nyPic')) { if (!nyOn()) return ui.close(); const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#ffcf8a'); g.addColorStop(0.76, '#ffeccb'); g.addColorStop(0.77, '#e9cfae'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, VW, 330, 26); c.fill(); c.fillStyle = 'rgba(240,90,70,.75)'; c.beginPath(); c.arc(VX, 128, 92, 0, 7); c.fill(); c.translate(VX, 292); c.scale(1.85, 1.85); drawNew(c, t, asks()); }
    else if (cv.classList.contains('treePic')) { if (!treeOn()) return ui.close(); const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#26356f'); g.addColorStop(0.8, '#5b6fb5'); g.addColorStop(0.81, '#eef5fd'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, VW, VH, 26); c.fill(); for (let k = 0; k < 26; k++) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc((k * 97) % VW + Math.sin(t / 900 + k) * 8, ((k * 61 + t / 34) % (VH - 60)), 1.6 + (k % 3), 0, 7); c.fill(); } c.translate(VX, VY); c.scale(VK, VK); drawTree(c, hold ? { ...S().tree, o: [...S().tree.o, hold] } : S().tree, t, gifts()); }
    else if (mine()) { c.fillStyle = '#d8efc0'; c.beginPath(); c.roundRect(0, 0, 400, 230, 24); c.fill(); c.fillStyle = '#c3e2a4'; c.beginPath(); c.ellipse(200, 200, 150, 24, 0, 0, 7); c.fill(); const w = t - wagT < 1600; drawPet(c, mine(), 190, 200 - (w ? Math.abs(Math.sin(t / 130)) * 16 : 0), { t, k: 4.3, sit: 1, wag: w }); if (w) for (let k = 0; k < 4; k++) emoji(c, '💛', 110 + k * 62, 90 - ((t - wagT) / 1600) * 60 + (k % 2) * 22, 32); }
  }
  return { follow: (pid, o, t) => walk(pid, o, t, 't' + pid), petFor: (pid) => (pid === id ? M.petPub(bag()) : pets.get(pid)), skyTap, diary: () => send({ t: 'diary' }), hide, found, seekTap, leaf, goMelon, melonAt, draw, drawRoom, roomTap, tap, tick, lights, sky, message, meet, folk, pet: () => petUi(), tree, goTree, sims, pets, spots, goDig, get vill() { return vill; }, load(m) { pets.clear(); for (const [k, q] of m.pets || []) if (k !== id) pets.set(k, q); const s = S(); s.tree = m.tree; s.melon = m.melon; s.hid = m.hid || []; s.seek = m.seek || null; s.ball = m.ball || null; s.dn = m.dn || 0; setTimeout(found, 1500); s.folk = m.vfolk; lastDay = -1; digging = null; } };
}
