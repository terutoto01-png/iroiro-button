// つながる がめん: でんしゃ いがいの あそび（tsunagaru.html から よむ。せかい・とけい・つうしんは そちらの もの）
//   1 ⚽ はじいて ドカン … ゆびで ボールを はじいて、はこや つぼを こわす。ボールは となりの がめんへ とんで いく
//   2 👻 おばけ まてまて … タッチすると 2つに わかれて、べつの がめんへ にげる。ちいさいのを タッチすると ほしに なる
//   3 🦖 かいじゅうに パイ … ゆびで ひっぱって はなすと パイが とぶ。かいじゅうは べちゃっと なげかえす（ゆびで こすって ふく）
//   4 🔍 さがしっこ … うえの カードと おなじ こを、ぜんぶの がめんの ひとごみから さがす。5ひき みつけたら おまつり
//
// しくみ: host が ただしい うごきを きめて、1びょうに 15かい いちと はやさ（snapshot）を おくる。
//   ほかの がめんも おなじ うごきを じぶんで けいさんして すすめ、とどいた ものとの ずれだけ なめらかに なおす。
//   つうしんを またないので、さわった しゅんかんに うごく（まえは 0.15びょう まえの えを だして いて、つうしんが おくれると かたまった）。
//   「あたったか」は さわった がめんが みえている いちで きめて host に つたえる（からぶりに みえない ように）。
const Games = (() => {
  const SNAP = 1 / 15;
  let mode = 0, ents = [], items = [], sentAt = 0, win = 0, round = 0, nid = 1, kind = 0;
  let shown = [], shownItems = [], queue = [], confettiAt = -99, shake = -9;   // いま みせて いる もの
  let gone = new Map();                          // host より さきに こわした はこ・つかまえた おばけ
  let goo = [], shots = [], aim = null, swipe = null, nextGoo = 0, goal = null, hitAt = -9;
  const R = Math.random, rnd = (a, b) => a + R() * (b - a);

  // ---- うごける ところ: がめんの なか ＋ となりへの とおりみち（r = ものの はんけい） ----
  let areaKey = '', areaMemo = new Map();
  function checkAreas() { let key = ''; for (const o of devs.values()) key += o.x + ',' + o.y + ',' + o.w + ',' + o.h + ';'; if (key !== areaKey) { areaKey = key; areaMemo = new Map(); } } // 1コマに 1かい だけ
  function areas(r) {
    if (areaMemo.has(r)) return areaMemo.get(r);
    const l = rects(), out = l.map(o => [o.x + r, o.y + r, o.x + o.w - r, o.y + o.h - r]);
    for (const a of l) for (const b of l) {
      if (a === b) continue;
      const dx = b.x - a.x - a.w, dy = b.y - a.y - a.h, y0 = Math.max(a.y, b.y) + r, y1 = Math.min(a.y + a.h, b.y + b.h) - r, x0 = Math.max(a.x, b.x) + r, x1 = Math.min(a.x + a.w, b.x + b.w) - r;
      if (Math.abs(dx - GAP) < 30 && y1 > y0) out.push([a.x + a.w - r - 1, y0, b.x + r + 1, y1]);
      if (Math.abs(dy - GAP) < 30 && x1 > x0) out.push([x0, a.y + a.h - r - 1, x1, b.y + r + 1]);
      if (Math.abs(dy - GAP) < 30) { // ななめ
        if (Math.abs(dx - GAP) < 30) out.push([a.x + a.w - r - 30, a.y + a.h - r - 30, b.x + r + 30, b.y + r + 30]);
        if (Math.abs(a.x - b.x - b.w - GAP) < 30) out.push([b.x + b.w - r - 30, a.y + a.h - r - 30, a.x + r + 30, b.y + r + 30]);
      }
    }
    areaMemo.set(r, out); return out;
  }
  const free = (x, y, r) => { for (const a of areas(r)) if (x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]) return true; return false; };
  function slide(o, r, dt) { // うごいて、はしで はねかえる。はねたら true
    let hit = false; const n = Math.max(1, Math.ceil(Math.hypot(o.vx, o.vy) * dt / 14));
    if (!free(o.x, o.y, r)) { // そとに いたら いちばん ちかい ところへ
      let b = null, bd = 1e9; for (const a of areas(r)) { const x = clamp(o.x, a[0], a[2]), y = clamp(o.y, a[1], a[3]), d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; b = [x, y]; } } if (b) [o.x, o.y] = b;
    }
    for (let i = 0; i < n; i++) {
      const x = o.x + o.vx * dt / n, y = o.y + o.vy * dt / n;
      if (free(x, o.y, r)) o.x = x; else { o.vx *= -0.86; hit = true; }
      if (free(o.x, y, r)) o.y = y; else { o.vy *= -0.86; hit = true; }
    }
    return hit;
  }
  const inRect = (q, m) => [q.x + m + R() * Math.max(1, q.w - m * 2), q.y + m + 40 + R() * Math.max(1, q.h - m * 2 - 60)];

  // ================= host: はじめる・うごかす =================
  function start(m) {
    mode = m; ents = []; items = []; win = 0; gone = new Map(); checkAreas(); queue = []; shown = []; shownItems = []; goo = []; shots = []; aim = swipe = null; confettiAt = -99;
    if (m && isHost() && devs.size) { round = 0; setup(); }
  }
  function setup() {
    win = 0; items = []; ents = []; round++;
    const l = rects();
    if (mode === 1) {
      for (const r of l) { const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]; if (ents.length < 4) ents.push({ id: nid++, x, y, vx: 0, vy: 0, a: ents.length, b: 0 }); }
      const per = clamp(Math.floor(26 / l.length), 3, 7);
      for (const r of l) for (let i = 0, t = 0; i < per && t < 60; t++) { const [x, y] = inRect(r, 55); if ([...items, ...ents].some(o => Math.hypot(o.x - x, o.y - y) < 92)) continue; items.push({ x, y, k: Math.floor(R() * 4) * 16 + Math.floor(R() * ANIMALS.length) }); i++; }
    } else if (mode === 2) {
      const n = clamp(l.length, 1, 3); for (let i = 0; i < n; i++) { const r = l[i % l.length]; ents.push({ id: nid++, x: r.x + r.w / 2, y: r.y + r.h / 2, vx: rnd(-150, 150), vy: rnd(-150, 150), a: 2, b: 0, h: 0 }); }
    } else if (mode === 4) { items = [{ x: Math.floor(R() * 90000), y: round, k: 0 }]; // たね・なんかいめ・みつけた かず（ひとごみは たねから みんな おなじに つくる）
    } else {
      kind = (kind + 1) % 4; const r = pick(l); ents.push({ id: nid++, x: r.x + r.w / 2, y: r.y + r.h / 2, vx: 0, vy: 0, a: 0, b: kind }); goal = null; nextGoo = clock() + 5;
    }
    sendItems(); snapshot();
  }
  function roll(o, dt) { const f = Math.exp(-0.55 * dt); o.vx *= f; o.vy *= f; if (Math.hypot(o.vx, o.vy) < 12) o.vx = o.vy = 0; slide(o, 38, dt); }
  function balls(l, dt) {
    for (const o of l) roll(o, dt);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { // ボールどうし
      const a = l[i], b = l[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d > 76) continue;
      const nx = dx / d, ny = dy / d, v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, p = (76 - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
      if (v > 0) { a.vx -= v * nx; a.vy -= v * ny; b.vx += v * nx; b.vy += v * ny; }
    }
  }
  const drift = (o, dt) => { if (mode === 1) roll(o, dt); else if (mode === 2) slide(o, 34, dt); else { o.x += o.vx * dt; o.y += o.vy * dt; } };
  const ahead = (o, sec) => { for (let t = clamp(sec, 0, 0.4); t > 0; t -= 1 / 60) drift(o, Math.min(t, 1 / 60)); };
  function follow(dt) { // host で ない がめん: つぎの しらせまで じぶんで すすめる
    const k = clock();
    if (mode === 1) {
      balls(ents, dt);
      for (const o of ents) if (Math.hypot(o.vx, o.vy) > 60) shownItems = shownItems.filter(t => { if (Math.hypot(t.x - o.x, t.y - o.y) > 70) return true; o.vx *= 0.93; o.vy *= 0.93; gone.set(t.x + '/' + t.y, k); smash(t); return false; });
    } else for (const o of ents) if (o.a !== 99) drift(o, dt);
    const f = Math.exp(-9 * dt); for (const o of ents) { o.ex *= f; o.ey *= f; }
  }
  const pies = () => Math.min(25, 8 + devs.size * 3);                      // たおすのに いる パイの かず（items は 25 まで）
  function victory() { win = clock(); sendItems(); }
  const RAD = [30, 44, 64];
  function step(dt) {
    const k = clock();
    if (win) { if (k > win + 5) setup(); else if (mode === 1) { balls(ents, dt); if (k - sentAt >= SNAP) snapshot(); } return; }
    if (mode === 1) {
      balls(ents, dt);
      const n = items.length;
      for (const o of ents) if (Math.hypot(o.vx, o.vy) > 60) items = items.filter(t => { if (Math.hypot(t.x - o.x, t.y - o.y) > 70) return true; o.vx *= 0.93; o.vy *= 0.93; return false; });
      if (items.length !== n) { if (items.length) sendItems(); else victory(); }
    } else if (mode === 2) {
      for (const o of ents) {
        const max = [265, 205, 135][o.a] * (o.b ? 1.9 : 1); o.b = o.b && k < o.t ? 1 : 0;
        if (R() < dt * 0.9) { const g = R() < 0.5 ? pick(rects()) : null, a = g ? Math.atan2(g.y + g.h / 2 - o.y, g.x + g.w / 2 - o.x) : R() * 6.283; o.h = a; }
        o.vx += (Math.cos(o.h) * max - o.vx) * dt * 1.6; o.vy += (Math.sin(o.h) * max - o.vy) * dt * 1.6;
        if (slide(o, 34, dt)) o.h = Math.atan2(o.vy, o.vx);
      }
      if (!ents.length) victory();
    } else if (mode === 3) {
      const o = ents[0]; if (!o) return;
      if (!goal || Math.hypot(goal[0] - o.x, goal[1] - o.y) < 20) { const h = under(o.x, o.y), l = [...devs.keys()].filter(i => i !== h); goal = inRect(devs.get(l.length && R() < 0.75 ? pick(l) : h), 90); }
      const d = Math.hypot(goal[0] - o.x, goal[1] - o.y) || 1, v = 95; o.vx = (goal[0] - o.x) / d * v; o.vy = (goal[1] - o.y) / d * v; o.x += o.vx * dt; o.y += o.vy * dt;
      for (const s of shots) if (!s.done && k > s.t0 + 0.12) { const p = shotAt(s, k); if (!p) continue; const dx = p.x - o.x, dy = p.y - o.y; if (Math.hypot(dx / 105, dy / 120) < 1) { hitMonster(s, dx, dy); break; } }
      if (k > nextGoo) { nextGoo = k + rnd(4.5, 7); const id = pick([...devs.keys()]), m = [...(net ? idNum(id) : [0, 0]), R(), R(), Math.floor(R() * 6)]; tell(15, m); if (id === myId()) splash(m); }
    }
    if (k - sentAt >= SNAP) snapshot();
  }
  function hitMonster(s, dx, dy) {
    s.done = true; const o = ents[0]; tell(14, [s.id]); splatFx(s);
    if (items.length < 25) items.push({ x: clamp(dx * 0.72 + rnd(-38, 38), -70, 70), y: clamp(dy * 0.72 + rnd(-45, 45), -85, 85), k: s.k }); o.a = items.length;
    if (items.length >= pies()) { o.a = 99; snapshot(); victory(); } else sendItems();
  }
  // さわった がめんから とどいた こと: 1 [id, vx, vy] ボール / 2 [id] おばけ
  function act(m) {
    if (win) return;
    if (mode === 4) { if (m[0] === 4 && items[0] && m[1] === items[0].k) { items = [{ ...items[0], k: m[1] + 1 }]; if (items[0].k >= FIND) victory(); else sendItems(); } return; }
    const o = ents.find(e => e.id === m[1]); if (!o) return;
    if (mode === 1 && m[0] === 1) { if (m.length > 6) { o.x = m[4]; o.y = m[5]; } o.vx = clamp(m[2], -1700, 1700); o.vy = clamp(m[3], -1700, 1700); if (m.length > 6) ahead(o, clock() - m[6]); snapshot(); } // とどくまでの ぶんも すすめる
    if (mode === 2 && m[0] === 2) {
      ents = ents.filter(e => e !== o);
      if (o.a > 0) { const a = R() * 6.283, k = clock(); for (const s of [0, 1]) { const h = a + s * Math.PI; ents.push({ id: nid++, x: o.x, y: o.y, vx: Math.cos(h) * 480, vy: Math.sin(h) * 480, h, a: o.a - 1, b: 1, t: k + 1.1 }); } }
      snapshot();
    }
  }
  const send = (m) => {
    if (isHost()) { act(m); return; }
    const o = ents.find(e => e.id === m[1]);
    if (mode === 1 && o) { o.x += o.ex; o.y += o.ey; o.ex = o.ey = 0; o.vx = m[2]; o.vy = m[3]; o.own = clock(); m = [...m, Math.round(o.x), Math.round(o.y), o.own]; } // すぐ うごかす
    if (mode === 2 && o) { gone.set(o.id, clock()); ents = ents.filter(e => e !== o); }
    tell(12, m);
  };

  // ================= つうしん =================
  function snapshot() {
    sentAt = clock(); if (!net) return;
    const m = [mode, sentAt]; for (const o of ents) m.push(o.id, Math.round(o.x), Math.round(o.y), o.a, o.b, Math.round(o.vx), Math.round(o.vy)); tell(11, m);
  }
  function hearSnap(m) {
    const k = clock(), lag = k - m[1], l = [];
    for (let i = 2; i + 6 < m.length; i += 7) {
      const q = { id: m[i], x: m[i + 1], y: m[i + 2], a: m[i + 3], b: m[i + 4], vx: m[i + 5], vy: m[i + 6], ex: 0, ey: 0 }, o = ents.find(e => e.id === q.id);
      if (mode === 2 && k - (gone.get(q.id) ?? -9) < 0.8) continue;
      if (o && o.own && k < o.own + 0.35) { l.push(o); continue; }       // いま じぶんで はじいた ばかり
      if (q.a !== 99) ahead(q, lag);
      if (o) { q.ex = o.x + o.ex - q.x; q.ey = o.y + o.ey - q.y; if (Math.hypot(q.ex, q.ey) > 420) q.ex = q.ey = 0; }
      l.push(q);
    }
    ents = l;
  }
  function sendItems() { const m = [mode, clock(), win]; for (const o of items) m.push(Math.round(o.x), Math.round(o.y), o.k); tell(13, m); queue.push(m); }
  function hear(i, m, fromHost) {
    if (i === 12) { if (isHost()) act(m); return; }
    if (i === 16) { addShot(m); return; }
    if (!fromHost) return;
    if ((i === 11 || i === 13) && m[0] !== mode) return;
    if (i === 11) hearSnap(m);
    if (i === 13) queue.push(m);
    if (i === 14) { const s = shots.find(s => s.id === m[0]); if (s && !s.done) { s.done = true; splatFx(s); } }
    if (i === 15 && idOf(m[0], m[1]) === net.id) splash(m);
  }
  function resend() { if (mode && isHost()) { const m = [mode, clock(), win]; for (const o of items) m.push(Math.round(o.x), Math.round(o.y), o.k); tell(13, m); } }

  // ================= みせる ものを きめる =================
  function present() {
    const k = clock();
    while (queue.length) {
      const m = queue.shift(), l = []; for (let i = 3; i + 2 < m.length; i += 3) { const at = m[i] + '/' + m[i + 1]; if (mode === 1 && k - (gone.get(at) ?? -9) < 0.8) continue; l.push({ x: m[i], y: m[i + 1], k: m[i + 2] }); }
      if (mode === 1) for (const o of shownItems) if (!l.some(n => n.x === o.x && n.y === o.y)) smash(o);
      if (m[2] && m[2] !== confettiAt) { confettiAt = m[2]; if (k - m[2] < 2) [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => Sfx.tone(392 * Math.pow(2, s / 12), 0.3, 'square', 0.08, 0.2 + i * 0.13)); }
      if (mode === 4 && l[0]) { const o = shownItems[0]; if (o && o.x === l[0].x && l[0].k > o.k) foundFx(l[0].k - 1); if (!o || o.x !== l[0].x || o.k !== l[0].k) foundAt = now(); }
      shownItems = l;
    }
    const prev = shown;
    shown = ents.map(o => { const p = prev.find(q => q.id === o.id), x = o.x + (o.ex || 0), y = o.y + (o.ey || 0); return { id: o.id, a: o.a, b: o.b, x, y, dx: o.vx * 0.05, r: p ? p.r : 0, born: p ? p.born : now(), px: p ? p.x : x, py: p ? p.y : y }; });
    if (mode === 2) for (const p of prev) if (!shown.some(o => o.id === p.id)) popGhost(p);
  }
  const seen = (o, m = 0) => inside(me(), o.x, o.y, -m);
  function smash(o) { burst(o.x, o.y, 16, 260); shots.push({ free: true, x: o.x, y: o.y, e: o.k % 16, t0: now(), s: R() < 0.5 ? -1 : 1 }); if (seen(o)) { shake = now(); Sfx.noise(0.22, 0.5, 900); Sfx.tone(180, 0.2, 'square', 0.12, 0, 70); Sfx.tone(880, 0.25, 'triangle', 0.18, 0.08, 1320); } }
  function popGhost(p) { burst(p.x, p.y, p.a ? 12 : 20, 220); if (seen(p, 40)) { Sfx.pop(); if (!p.a) Sfx.tone(988, 0.3, 'triangle', 0.2, 0.05, 1568); else Sfx.tone(700, 0.35, 'sine', 0.2, 0, 220); } }

  // ================= ゆび =================
  function shotAt(s, k) { const u = (k - s.t0) / s.T; return u < 0 || u > 1 ? null : { x: s.x + s.vx * u, y: s.y + s.vy * u, z: Math.sin(u * Math.PI) * (50 + s.T * 90), u }; }
  function addShot(m) { shots.push({ id: m[0], x: m[1], y: m[2], vx: m[3], vy: m[4], t0: m[5], T: m[6], k: m[7] }); if (inside(me() || { x: 0, y: 0, w: 0, h: 0 }, m[1], m[2], 0)) Sfx.tone(300, 0.3, 'sine', 0.22, 0, 900); }
  function throwPie(x, y, vx, vy) {
    const d = Math.hypot(vx, vy); if (d > 1700) { vx *= 1700 / d; vy *= 1700 / d; }
    const m = [Math.floor(R() * 90000), Math.round(x), Math.round(y), Math.round(vx), Math.round(vy), clock(), clamp(Math.hypot(vx, vy) / 850, 0.4, 1.5), Math.floor(R() * 4)];
    addShot(m); tell(16, m);
  }
  const wpos = (e) => [e.clientX + me().x, e.clientY + me().y];
  function down(e) {
    if (!me() || !synced) return; const [x, y] = wpos(e);
    if (mode === 3) {
      if (goo.some(g => Math.hypot(g.x - e.clientX, g.y - e.clientY) < g.r)) { swipe = { id: e.pointerId, wipe: true }; wipe(e); return; }
      if (!aim) aim = { id: e.pointerId, x, y, tx: x, ty: y };
    } else if (mode === 4) { lookAt(x, y);
    } else if (mode === 2) {
      const l = shown.filter(o => !o.gone && Math.hypot(o.x - x, o.y - y) < RAD[o.a] + 26).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
      if (l.length) { send([2, l[0].id]); } else { marks.push({ x: e.clientX, y: e.clientY, t: now(), d: -1 }); Sfx.tone(260, 0.1, 'sine', 0.15); }
    } else { swipe = { id: e.pointerId, l: [[x, y, now()]], hit: new Set() }; kick(x, y); }
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function kick(x, y) { // ゆびの とおった ところに ボールが あれば、ゆびの はやさで はじく
    const l = swipe.l, p = l[0], q = l[l.length - 1], T = Math.max(0.016, q[2] - p[2]), vx = (q[0] - p[0]) / T, vy = (q[1] - p[1]) / T, v = Math.hypot(vx, vy); if (v < 130) return;
    for (const o of shown) { if (swipe.hit.has(o.id) || Math.hypot(o.x - x, o.y - y) > 72) continue; swipe.hit.add(o.id); const g = clamp(v * 1.25, 420, 1600) / v; send([1, o.id, vx * g, vy * g]); Sfx.tone(140, 0.16, 'sine', 0.5, 0, 70); Sfx.noise(0.06, 0.4, 1400); burst(x, y, 6); }
  }
  function move(e) {
    if (aim && aim.id === e.pointerId) { [aim.tx, aim.ty] = wpos(e); return; }
    if (!swipe || swipe.id !== e.pointerId) return;
    if (swipe.wipe) { wipe(e); return; }
    const [x, y] = wpos(e), t = now(), a = swipe.l[swipe.l.length - 1], n = Math.max(1, Math.ceil(Math.hypot(x - a[0], y - a[1]) / 30));
    swipe.l.push([x, y, t]); while (swipe.l.length > 2 && t - swipe.l[0][2] > 0.09) swipe.l.shift();
    for (let i = 1; i <= n; i++) kick(a[0] + (x - a[0]) * i / n, a[1] + (y - a[1]) * i / n);
  }
  function up(e, cancel) {
    if (swipe && swipe.id === e.pointerId) { // うごかさずに ボールを おした だけ でも、ぽんと はじく
      if (!swipe.wipe && !cancel && !swipe.hit.size) { const [x, y] = wpos(e), o = shown.find(o => Math.hypot(o.x - x, o.y - y) < 62); if (o) { const a = Math.hypot(o.x - x, o.y - y) > 8 ? Math.atan2(o.y - y, o.x - x) : R() * 6.283; send([1, o.id, Math.cos(a) * 620, Math.sin(a) * 620]); Sfx.tone(140, 0.16, 'sine', 0.5, 0, 70); } }
      swipe = null;
    }
    if (aim && aim.id === e.pointerId) {
      const a = aim; aim = null; if (cancel) return; const dx = a.x - a.tx, dy = a.y - a.ty, d = Math.hypot(dx, dy);
      if (d > 24) throwPie(a.tx, a.ty, dx * 6.5, dy * 6.5);
      else { const o = shown[0]; if (o) { const q = Math.hypot(o.x - a.x, o.y - a.y); if (q > 90) throwPie(a.x, a.y, (o.x - a.x) * 1.15, (o.y - a.y) * 1.15); else throwPie(a.x, a.y + 60, 0, -120); } } // おした だけ なら かいじゅうへ
    }
  }
  function splash(m) { // この がめんに べちゃ
    const c = ['#ff6f61', '#c77dff', '#ff8fc7', '#5cd6e0', '#ffc94d', '#ff8a5c'][m[4] % 6], s = Math.min(W, H);
    for (let i = 0; i < 3; i++) goo.push({ x: clamp(m[2] * W + (i - 1) * s * 0.23, 60, W - 60), y: clamp(m[3] * H + (i % 2) * s * 0.2, 110, H - 60), r: s * (0.17 - i * 0.02), full: s * 0.17, c, t: now(), n: i });
    shake = now(); Sfx.noise(0.35, 0.5, 700); Sfx.tone(240, 0.35, 'sawtooth', 0.07, 0, 90);
  }
  function wipe(e) { let any = false; for (const g of goo) if (Math.hypot(g.x - e.clientX, g.y - e.clientY) < g.r + 20) { g.r -= g.full * 0.075; any = true; } goo = goo.filter(g => { if (g.r > g.full * 0.35) return true; const v = me(); burst(g.x + v.x, g.y + v.y, 8); Sfx.tone(900, 0.15, 'triangle', 0.18, 0, 1500); return false; }); if (any) snd('wipe', 0.09, () => Sfx.noise(0.08, 0.18, 2600, 0, 'bandpass')); }
  const sT = {}; const snd = (key, gap, fn) => { const t = now(); if (t - (sT[key] || 0) < gap) return; sT[key] = t; fn(); };
  function splatFx(s) { const p = shotAt(s, clock()); if (!p) return; burst(p.x, p.y - p.z * 0.3, 14, 220); hitAt = now(); if (seen(p, 60)) { Sfx.noise(0.18, 0.5, 1000); Sfx.tone(330, 0.3, 'triangle', 0.25, 0, 660); } }

  // ================= 🔍 さがしっこ =================
  const FIND = 5, CLOTH = [['#ff5a4f', '#fff'], ['#3f9df0', '#fff'], ['#ffc928', '#ff8a2a'], ['#4fbf5b', '#e6ffd0'], ['#a56bf0', '#ffd9f7'], ['#ff8fb8', '#fff']];
  let crowd = null, crowdKey = '', foundAt = 0, hops = new Map();
  // かお e・ふく c・ぼうし h が ぜんぶ おなじ こは 1ぴき だけ。かいが すすむほど にた こが ふえる
  function people() {
    const o = shownItems[0]; if (!o) return null;
    const key = o.x + '/' + o.y + '/' + rects().map(q => [q.x, q.y, q.w, q.h].join()).join(); if (key === crowdKey) return crowd;
    crowdKey = key; hops = new Map(); let n = 0; const rr1 = () => hash(o.x * 977 + n++ * 13), ri = (m) => Math.min(m - 1, Math.floor(rr1() * m)), list = [];
    rects().forEach((q, d) => {
      const cols = Math.max(1, Math.floor((q.w - 40) / 77)), rows = Math.max(1, Math.floor((q.h - 130) / 86)), cw = (q.w - 40) / cols, ch = (q.h - 145) / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = 20 + (i + 0.5 + (j % 2 ? 0.16 : -0.16)) * cw + (rr1() - 0.5) * 16, y = 160 + j * ch + (rr1() - 0.5) * 18; if ((x < 95 && y > q.h - 85) || (y < 200 && Math.abs(x - (q.w < 620 ? 228 : q.w / 2)) < 78)) continue; // ちずの ボタンと カードの うしろ
        list.push({ x: q.x + x, y: q.y + y, d, e: ri(12), c: ri(6), h: ri(5), p: rr1() * 6.283 });
      }
    });
    const same = (a, b) => a.e === b.e && a.c === b.c && a.h === b.h, want = [];
    for (let t = 0; t < 400 && want.length < Math.min(FIND, list.length); t++) { // つぎの こは なるべく べつの がめんに
      const a = list[ri(list.length)]; if (want.includes(a) || want.some(w => same(w, a)) || (t < 200 && want.length && devs.size > 1 && want[want.length - 1].d === a.d)) continue; want.push(a);
    }
    const near = Math.min(0.55, 0.06 + (o.y - 1) * 0.12);
    for (const a of list) { if (want.includes(a)) continue; if (rr1() < near && want.length) { const w = want[ri(want.length)], k = ri(3); if (k !== 0) a.e = w.e; if (k !== 1) a.c = w.c; if (k !== 2) a.h = w.h; } for (let t = 0; t < 40 && want.some(w => same(w, a)); t++) { a.e = ri(12); a.c = ri(6); } }
    crowd = { list: list.sort((a, b) => a.y - b.y), want }; return crowd;
  }
  const sway = (a, k) => ({ x: a.x + Math.sin(k * 0.7 + a.p) * 7, y: a.y });
  function lookAt(x, y) {
    const g = people(), o = shownItems[0]; if (!g || !o || o.k >= FIND) return; const k = clock();
    let b = null, bd = 48; for (const a of g.list) { const p = sway(a, k), d = Math.hypot(p.x - x, p.y - 6 - y); if (d < bd) { bd = d; b = a; } } if (!b) return;
    if (b === g.want[o.k]) { send([4, o.k]); Sfx.pop(); } else { hops.set(b, now()); Sfx.tone(rnd(300, 420), 0.13, 'sine', 0.2, 0, 520); } // ちがう こは ぴょんと するだけ
  }
  function foundFx(i) {
    const g = people(), a = g && g.want[i]; if (!a) return; hops.set(a, now()); burst(a.x, a.y - 20, 34, 300);
    const v = seen(a) ? 1 : 0.5; [0, 4, 7, 12].forEach((s, j) => Sfx.tone(523 * Math.pow(2, s / 12), 0.35, 'triangle', 0.2 * v, j * 0.08));
  }
  function person(a, x, y, s, wave) {
    const [c1, c2] = CLOTH[a.c]; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = c1; for (const q of [-1, 1]) { ctx.save(); ctx.translate(q * 15, 15); ctx.rotate(q * (wave ? -2.4 + Math.sin(now() * 14) * 0.3 : -0.5)); rr(ctx, -5, 0, 10, 20, 5); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#5a6472'; rr(ctx, -12, 34, 9, 12, 4); ctx.fill(); rr(ctx, 3, 34, 9, 12, 4); ctx.fill();
    ctx.fillStyle = c1; rr(ctx, -18, 8, 36, 31, 12); ctx.fill(); ctx.fillStyle = c2; ctx.fillRect(-17.5, 24, 35, 6);
    drawAnimal(ctx, a.e, 0, -6, 40, wave);
    if (a.h === 1) { ctx.fillStyle = '#ff5a8a'; ctx.beginPath(); ctx.moveTo(-14, -25); ctx.lineTo(0, -54); ctx.lineTo(14, -25); ctx.fill(); dot(0, -54, 5, '#ffe66b'); dot(-3, -34, 2.6, '#fff'); dot(5, -30, 2.6, '#fff'); }
    else if (a.h === 2) { ctx.fillStyle = '#ffc928'; ctx.beginPath(); ctx.moveTo(-16, -23); ctx.lineTo(-19, -45); ctx.lineTo(-8, -35); ctx.lineTo(0, -48); ctx.lineTo(8, -35); ctx.lineTo(19, -45); ctx.lineTo(16, -23); ctx.fill(); dot(0, -30, 3.4, '#ff5a4f'); }
    else if (a.h === 3) { ctx.fillStyle = '#2f7de0'; ctx.beginPath(); ctx.arc(0, -25, 18, Math.PI, 0); ctx.fill(); rr(ctx, -2, -29, 32, 7, 3.5); ctx.fill(); }
    else if (a.h === 4) { for (let i = 0; i < 5; i++) dot(14 + Math.cos(i * 1.257) * 8, -27 + Math.sin(i * 1.257) * 8, 6, '#ff8fd0'); dot(14, -27, 5, '#ffe66b'); }
    ctx.restore();
  }
  function drawCrowd(t) {
    const g = people(), o = shownItems[0], k = clock(); if (!g) return; const idle = t - foundAt;
    for (const a of g.list) {
      if (!seen(a, 60)) continue; const p = sway(a, k), i = g.want.indexOf(a), done = i >= 0 && i < o.k, tgt = i === o.k;
      const u = clamp((t - (hops.get(a) ?? -9)) / (done ? 1.6 : 0.45), 0, 1), hint = tgt && idle > 14 ? Math.max(0, Math.sin(t * 5)) * (idle > 26 ? 26 : 13) : 0; // みつからない ときは ぴょんぴょん して おしえる
      const j = (u < 1 ? Math.abs(Math.sin(u * Math.PI * (done ? 4 : 1))) * (done ? 34 : 20) : Math.max(0, Math.sin(k * 3 + a.p * 3)) * 4) + hint + (o.k >= FIND ? Math.abs(Math.sin(t * 6 + a.p)) * 16 : 0);
      oval(p.x, p.y + 45, 23, 8, 'rgba(40,70,30,.25)');
      if (done) { ctx.globalAlpha = 0.8; dot(p.x, p.y + 2, 44, '#fff6b8'); ctx.globalAlpha = 1; }
      person(a, p.x, p.y - j, done && u < 1 ? 1.35 : 1, (done && u < 1) || hint > 0);
      if (done) drawEmoji(ctx, '⭐', p.x + 24, p.y - 34 - j, 24);
    }
  }
  function drawCard(t) { // さがす こ の カード
    const g = people(), o = shownItems[0]; if (!g) return; const a = g.want[Math.min(o.k, g.want.length - 1)], x = W < 620 ? 228 : W / 2, u = clamp((t - foundAt) / 0.35, 0, 1), z = 0.6 + 0.4 * u;
    ctx.save(); ctx.translate(x, 64); ctx.scale(z, z); ctx.fillStyle = 'rgba(0,0,0,.2)'; rr(ctx, -60, -56, 120, 124, 22); ctx.fill(); ctx.fillStyle = '#fff'; rr(ctx, -60, -60, 120, 124, 22); ctx.fill(); ctx.strokeStyle = '#ff8a00'; ctx.lineWidth = 5; ctx.stroke();
    if (o.k < FIND) person(a, 0, 0, 1.08, false); else drawEmoji(ctx, '🎉', 0, -4, 66);
    for (let i = 0; i < FIND; i++) dot(-32 + i * 16, 55, 5, i < o.k ? '#ffb703' : '#dfe4ea'); ctx.restore();
    if (o.k < FIND && t - foundAt > 26 && seen(a)) { ctx.strokeStyle = `rgba(255,214,60,${0.35 + 0.35 * Math.sin(t * 5)})`; ctx.lineWidth = 22; ctx.strokeRect(0, 0, W, H); } // この がめんに いるよ
  }

  // ================= え =================
  const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const oval = (x, y, a, b, c, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, 7); ctx.fill(); };
  function drawItem(o) {
    const k = Math.floor(o.k / 16) % 4, box = (x, y, w, h, r, c) => { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); };
    ctx.save(); ctx.translate(o.x, o.y); oval(3, 28, 36, 13, 'rgba(40,70,30,.28)');
    if (k === 0) { box(-32, -32, 64, 62, 8, '#a8713d'); box(-32, -34, 64, 56, 8, '#d79a59'); ctx.strokeStyle = '#a8713d'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-26, -28); ctx.lineTo(26, 16); ctx.moveTo(26, -28); ctx.lineTo(-26, 16); ctx.stroke(); }
    else if (k === 1) { oval(0, 0, 33, 32, '#c4573c'); oval(0, -3, 32, 28, '#e67a58'); box(-18, -38, 36, 12, 5, '#c4573c'); ctx.fillStyle = '#ffe2b8'; ctx.fillRect(-30, -6, 60, 6); }
    else if (k === 2) { box(-32, -26, 64, 56, 8, '#d23f6e'); box(-32, -28, 64, 50, 8, '#ff6b98'); ctx.fillStyle = '#ffe66b'; ctx.fillRect(-6, -28, 12, 52); ctx.fillRect(-32, -8, 64, 11); oval(-11, -33, 12, 7, '#ffe66b', 0.4); oval(11, -33, 12, 7, '#ffe66b', -0.4); }
    else { ctx.globalAlpha = 0.9; box(-32, -30, 64, 60, 10, '#5fb8e8'); box(-32, -32, 64, 52, 10, '#a9e3fb'); ctx.globalAlpha = 0.55; drawAnimal(ctx, o.k % 16 % ANIMALS.length, 0, -3, 32); ctx.globalAlpha = 1; box(-25, -27, 14, 7, 3, '#fff'); }
    ctx.restore();
  }
  function drawBall(o, dt) {
    const v = Math.hypot(o.x - o.px, o.y - o.py); o.r += v / 38 * (o.dx < 0 ? -1 : 1);
    if (v > 7) { const n = 5; for (let i = n; i > 0; i--) { ctx.globalAlpha = 0.09 * (n - i + 1); dot(o.x - (o.x - o.px) * i * 1.3, o.y - (o.y - o.py) * i * 1.3, 36 - i * 4, '#fff'); } ctx.globalAlpha = 1; }
    oval(o.x + 5, o.y + 12, 38, 34, 'rgba(40,70,30,.3)');
    const c = [['#ff5a4f', '#fff'], ['#3f9df0', '#ffe66b'], ['#a56bf0', '#fff'], ['#ff9a3d', '#fff']][o.a % 4];
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r); dot(0, 0, 38, c[1]); ctx.fillStyle = c[0]; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 38, i * 2.094, i * 2.094 + 1.047); ctx.fill(); } dot(0, 0, 9, '#fff'); ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(o.x, o.y, 36, 0, 7); ctx.stroke(); oval(o.x - 13, o.y - 17, 11, 7, 'rgba(255,255,255,.65)', -0.6);
  }
  // なんども かく ものは 1かい えに しておく
  const sprites = new Map();
  function sprite(key, w, h, fn) { let c = sprites.get(key); if (!c) { c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); fn(x); sprites.set(key, c); } return c; }
  const glow = () => sprite('glow', 64, 64, x => { const g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  function drawGhost(o) {
    const t = now(), u = clamp((t - o.born) / 0.3, 0, 1), r = RAD[o.a] * (0.4 + 0.6 * u), y = o.y + Math.sin(t * 3 + o.id) * 7, col = ['#ffd9f0', '#d3f3ff', '#ffffff'][o.a];
    ctx.drawImage(glow(), o.x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.save(); ctx.translate(o.x, y); ctx.rotate(clamp(o.dx / 60, -0.35, 0.35)); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -r * 0.1, r, Math.PI, 0);
    for (let i = 0; i <= 6; i++) { const x = r - i * r / 3; ctx.quadraticCurveTo(x + r / 6, r * (0.95 + 0.22 * (i % 2 ? 1 : -0.3) + Math.sin(t * 8 + i) * 0.06), x, r * 0.85); } ctx.closePath(); ctx.fill();
    const f = clamp(o.dx / 14, -1, 1) * r * 0.14;
    if (o.b) { ctx.strokeStyle = '#333'; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round'; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(s * r * 0.5 + f, -r * 0.36); ctx.lineTo(s * r * 0.22 + f, -r * 0.2); ctx.lineTo(s * r * 0.5 + f, -r * 0.04); } ctx.stroke(); oval(f, r * 0.36, r * 0.17, r * 0.22, '#333'); }
    else { for (const s of [-1, 1]) { oval(s * r * 0.34 + f, -r * 0.2, r * 0.13, r * 0.2, '#333'); dot(s * r * 0.34 + f + r * 0.04, -r * 0.28, r * 0.05, '#fff'); oval(s * r * 0.58 + f, r * 0.12, r * 0.13, r * 0.08, '#ff9fc0'); } ctx.fillStyle = '#e0506e'; ctx.beginPath(); ctx.arc(f, r * 0.12, r * 0.2, 0, Math.PI); ctx.fill(); }
    ctx.restore();
  }
  const MON = [['#62c95a', '#3f9a3c', '#d9f2a8'], ['#b083f0', '#8558c9', '#f0dcff'], ['#ff9250', '#d9682a', '#ffe6bd'], ['#4fb5e8', '#2a86b8', '#d6f4ff']];
  function drawPie(x, y, k, r) { dot(x, y, r, '#d9984f'); dot(x, y, r * 0.84, ['#fff', '#ffb3d1', '#fff0a8', '#c8f5d0'][k % 4]); for (let i = 0; i < 6; i++) dot(x + Math.cos(i * 1.047) * r * 0.56, y + Math.sin(i * 1.047) * r * 0.56, r * 0.2, '#fff'); dot(x, y, r * 0.27, '#ff4d5e'); }
  function drawMonster(o) {
    const t = now(), c = MON[o.b % 4], w = Math.sin(t * 6), fall = win || o.a === 99 ? clamp((t - fellAt) / 1, 0, 1) : (fellAt = t, 0), sq = 1 + Math.max(0, 0.22 - (t - hitAt)) * 0.8 * Math.sin((t - hitAt) * 40), f = o.dx < 0 ? -1 : 1;
    oval(o.x, o.y + 118, 112, 30, 'rgba(30,60,30,.3)');
    ctx.save(); ctx.translate(o.x, o.y + 110); ctx.rotate(fall * 1.5 * f * -1 + w * 0.035); ctx.scale(sq * f, 2 - sq); ctx.translate(0, -110);
    ctx.fillStyle = c[1]; ctx.beginPath(); ctx.moveTo(-60, 100); ctx.quadraticCurveTo(-150, 110, -165, 40 + w * 10); ctx.quadraticCurveTo(-120, 60, -70, 20); ctx.fill();                   // しっぽ
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-92 + i * 9, 44 - i * 38); ctx.lineTo(-118 + i * 14, 14 - i * 40); ctx.lineTo(-70 + i * 14, 8 - i * 38); ctx.fill(); } // せびれ
    oval(-44, 106 - Math.max(0, w) * 14, 36, 22, c[1]); oval(44, 106 - Math.max(0, -w) * 14, 36, 22, c[1]);
    ctx.fillStyle = c[0]; rr(ctx, -95, -120, 190, 232, 92); ctx.fill(); oval(12, 42, 62, 66, c[2]);
    oval(-88, 20 + w * 6, 17, 36, c[1], 0.5); oval(90, 20 - w * 6, 17, 36, c[1], -0.5);
    for (const s of [-1, 1]) { ctx.fillStyle = '#fff3dc'; ctx.beginPath(); ctx.moveTo(s * 34, -112); ctx.lineTo(s * 56, -152); ctx.lineTo(s * 64, -98); ctx.fill(); }
    const hurt = t - hitAt < 0.4 || fall > 0;
    for (const s of [-1, 1]) { const x = 14 + s * 38; if (hurt) { ctx.strokeStyle = '#333'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 12, -72); ctx.lineTo(x + 12, -52); ctx.moveTo(x + 12, -72); ctx.lineTo(x - 12, -52); ctx.stroke(); } else { dot(x, -62, 23, '#fff'); dot(x + 6, -60, 12, '#333'); dot(x + 10, -66, 4.5, '#fff'); } oval(x + s * 22, -28, 13, 8, 'rgba(255,120,130,.6)'); }
    ctx.fillStyle = '#8f2d3d'; ctx.beginPath(); if (hurt) ctx.ellipse(14, -16, 17, 20, 0, 0, 7); else ctx.arc(14, -28, 32, 0.1, Math.PI - 0.1); ctx.fill();
    if (!hurt) { ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(14 + s * 20, -25); ctx.lineTo(14 + s * 8, -25); ctx.lineTo(14 + s * 14, -11); ctx.fill(); } }
    ctx.scale(f, 1); for (const p of shownItems) { ctx.fillStyle = ['#fff', '#ffb3d1', '#fff0a8', '#c8f5d0'][p.k % 4]; for (let i = 0; i < 7; i++) { const a = i * 0.9 + p.x; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 17, p.y + Math.sin(a) * 15, 9 + (i % 3) * 3, 0, 7); ctx.fill(); } dot(p.x, p.y, 18, ctx.fillStyle); dot(p.x + 2, p.y - 2, 6.5, '#ff4d5e'); }
    ctx.restore();
    if (fall >= 1) for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.571; drawEmoji(ctx, '⭐', o.x + f * -100 + Math.cos(a) * 60, o.y + 20 + Math.sin(a) * 18, 30); }
  }
  let fellAt = 0;
  function frame(t, dt) { // せかいの えを かく（よぶ がわで いちを あわせてある）
    checkAreas(); if (isHost()) step(dt); else follow(dt); present(); const k = clock(), v = me();
    if (mode === 1) {
      for (const o of shownItems) if (seen(o, 60)) drawItem(o);
      for (const o of shown) drawBall(o, dt);
    } else if (mode === 2) {
      const S = 150; ctx.fillStyle = '#fff6b8'; for (let j = Math.floor(v.y / S); j * S < v.y + H; j++) for (let i = Math.floor(v.x / S); i * S < v.x + W; i++) { ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 2 + hash2(i, j, 51) * 9); ctx.beginPath(); ctx.arc((i + hash2(i, j, 52)) * S, (j + hash2(i, j, 53)) * S, 1.5 + hash2(i, j, 54) * 2.5, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      for (const o of shown.slice().sort((a, b) => b.a - a.a)) if (seen(o, 150)) drawGhost(o);
    } else if (mode === 4) drawCrowd(t);
    else {
      for (const o of shown) if (seen(o, 260)) drawMonster(o);
      if (aim) { // ひっぱって ねらう
        const dx = aim.x - aim.tx, dy = aim.y - aim.ty; ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(aim.x - 24, aim.y); ctx.lineTo(aim.tx, aim.ty); ctx.lineTo(aim.x + 24, aim.y); ctx.stroke(); dot(aim.x - 24, aim.y, 9, '#8a5a34'); dot(aim.x + 24, aim.y, 9, '#8a5a34');
        if (Math.hypot(dx, dy) > 24) for (let i = 1; i < 9; i++) dot(aim.tx + dx * 0.55 * i, aim.ty + dy * 0.55 * i, 8 - i * 0.6, 'rgba(255,255,255,.85)');
        drawPie(aim.tx, aim.ty, 0, 30);
      }
      for (const s of shots) { if (s.free || s.done) continue; const p = shotAt(s, k); if (!p) { if (k > s.t0 + s.T) { s.done = true; const q = { x: s.x + s.vx, y: s.y + s.vy }; burst(q.x, q.y, 8); if (seen(q)) Sfx.noise(0.12, 0.25, 800); } continue; } oval(p.x, p.y + 10, 24, 11, 'rgba(40,70,30,.25)'); drawPie(p.x, p.y - p.z * 0.5, s.k, 28 + p.z * 0.06); }
    }
    for (const s of shots) if (s.free) { const u = (t - s.t0) / 1.1; if (u > 1) { s.done = true; continue; } ctx.globalAlpha = 1 - u * u; drawAnimal(ctx, s.e % ANIMALS.length, s.x + s.s * u * 80, s.y - Math.sin(u * Math.PI) * 110, 44, true); ctx.globalAlpha = 1; } // はこから でた どうぶつ
    shots = shots.filter(s => !s.done || (!s.free && k < s.t0 + 3));
  }
  function overlay(t) { // がめんの いち で かく もの
    if (mode === 4) drawCard(t);
    for (const g of goo) { const u = clamp((t - g.t) / 0.15, 0, 1), r = g.r * u; ctx.globalAlpha = 0.93; dot(g.x, g.y, r, g.c); for (let i = 0; i < 9; i++) { const a = i * 0.698 + g.n; dot(g.x + Math.cos(a) * r * 0.95, g.y + Math.sin(a) * r * 0.95, r * (0.2 + 0.13 * (i % 3)), g.c); } ctx.fillStyle = g.c; rr(ctx, g.x - r * 0.3, g.y, r * 0.3, r * (1.2 + Math.min(0.7, (t - g.t) * 0.12)), r * 0.15); ctx.fill(); ctx.globalAlpha = 1; oval(g.x - r * 0.35, g.y - r * 0.4, r * 0.22, r * 0.12, 'rgba(255,255,255,.6)', -0.6); }
    goo = goo.filter(g => t - g.t < 14);
    if (confettiAt > 0 && clock() < confettiAt + 4.5) confetti(t);
  }
  return { start, frame, overlay, down, move, up, hear, resend, get mode() { return mode; }, get shaking() { return Math.max(0, 0.25 - (now() - shake)) * 4; },
    get debug() { return { ents, items, shown, shownItems, goo, win, round, areas, shots, people, sway }; } };
})();
