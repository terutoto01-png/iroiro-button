// ためしの ゆうえんち: おばけやしき（いえの なかの がめん）
// くらい へやを ゆびで てらすと、かくれている おばけが「ばあ！」と でてくる。さわると ぱっと きらきらに なる。
// かぞくべや では いっしょに はいっている ひとの あかりも みえる。おばけの ばしょは id が いちばん ちいさい 1台が きめて おくる。
window.LandObake = (() => {
  const root = document.getElementById('obake');
  // よこむき と たてむき で へやの かたちを かえる（かくれる ものの じゅんばんは おなじ）
  const EMO = ['🎃', '🧸', '🎁', '🍄', '🕯️', '🌙', '🍭', '🧁'];
  const LAYOUTS = {
    wide: { RW: 16, RH: 10, wall: 0.74, win: [6.6, 0.9, 2.6, 2.6], shelfA: [2.2, 5.0, 2.4], shelfB: [9.8, 5.1, 5.4],
      spots: [[2.4, 8.4], [5.3, 8.6], [8.9, 8.5], [12.1, 8.6], [14.2, 5.5], [7.9, 2.6], [3.4, 5.0], [11.0, 5.1]] },
    tall: { RW: 10, RH: 15, wall: 0.72, win: [3.7, 1.6, 2.6, 2.6], shelfA: [1.0, 7.0, 3.4], shelfB: [5.2, 9.4, 4.2],
      spots: [[2.0, 13.4], [5.0, 14.3], [8.0, 13.4], [5.0, 11.9], [8.6, 9.4], [5.0, 3.3], [2.6, 7.0], [6.5, 9.4]] },
  };
  let LY = LAYOUTS.wide, RW = 16, RH = 10, SPOTS = LY.spots;
  let api = null, opened = false, built = false;
  let stage, top, cv, ctx, exitBtn;
  let wave = 0, ghosts = [], celebrateAt = 0;
  const lights = new Map(); // id → { x, y, el, hu }
  let my = { x: RW / 2, y: RH * 0.55 }, sentAt = 0;
  let raf = 0, S = 1, ox = 0, oy = 0;
  const snd = (f) => { try { f(); } catch (e) {} };

  function build() {
    built = true;
    root.innerHTML = '<div class="ob-room"><i class="ob-wall"></i><i class="ob-floor"></i><i class="ob-win"></i><i class="ob-shelf a"></i><i class="ob-shelf b"></i><i class="ob-curtain l"></i><i class="ob-curtain r"></i></div><canvas class="ob-dark"></canvas><div class="ob-top"></div><button class="ob-exit" aria-label="でる"><span>⬅️</span></button>';
    stage = root.querySelector('.ob-room'); top = root.querySelector('.ob-top');
    cv = root.querySelector('.ob-dark'); ctx = cv.getContext('2d');
    exitBtn = root.querySelector('.ob-exit');
    EMO.forEach((e) => { const s = document.createElement('i'); s.className = 'ob-spot'; s.textContent = e; stage.appendChild(s); });
    for (let i = 0; i < 2; i++) { const b = document.createElement('i'); b.className = 'ob-bat'; b.textContent = '🦇'; b.style.animationDelay = (-i * 4.5) + 's'; stage.appendChild(b); }
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    exitBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); snd(() => Sfx.pop()); close(); });
    addEventListener('resize', () => opened && fit());
  }
  function fit() {
    const w = innerWidth, h = innerHeight;
    const ly = h > w * 1.1 ? LAYOUTS.tall : LAYOUTS.wide;
    if (ly !== LY) { LY = ly; RW = ly.RW; RH = ly.RH; SPOTS = ly.spots; my = { x: RW / 2, y: RH * 0.55 }; }
    S = Math.min(w / RW, h / RH); ox = (w - RW * S) / 2; oy = (h - RH * S) / 2;
    for (const el of [stage, top]) { el.style.left = ox + 'px'; el.style.top = oy + 'px'; el.style.width = RW * S + 'px'; el.style.height = RH * S + 'px'; }
    root.style.setProperty('--s', S + 'px');
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // へやの もの
    const px = (v) => (v * S) + 'px';
    stage.querySelector('.ob-wall').style.height = (LY.wall * 100) + '%';
    stage.querySelector('.ob-floor').style.height = ((1 - LY.wall) * 100) + '%';
    const wi = stage.querySelector('.ob-win').style; [wi.left, wi.top, wi.width, wi.height] = LY.win.map(px);
    for (const [k, v] of [['a', LY.shelfA], ['b', LY.shelfB]]) { const sh = stage.querySelector('.ob-shelf.' + k).style; [sh.left, sh.top, sh.width] = v.map(px); }
    stage.querySelectorAll('.ob-spot').forEach((el, i) => { const [x, y] = SPOTS[i]; el.style.left = (x / RW * 100) + '%'; el.style.top = (y / RH * 100) + '%'; el.style.zIndex = String(20 + Math.round(y * 2)); });
    for (const g of ghosts) { [g.x, g.y] = SPOTS[g.i]; if (g.st === 1) { g.el.style.left = (g.x / RW * 100) + '%'; g.el.style.top = (g.y / RH * 100) + '%'; g.el.style.zIndex = String(19 + Math.round(g.y * 2)); } }
  }
  const toRoom = (cx, cy) => [Math.max(0, Math.min(RW, (cx - ox) / S)), Math.max(0, Math.min(RH, (cy - oy) / S))];

  // ---- あかり ----
  function lightEl(id, av, hu) {
    let L = lights.get(id);
    if (!L) {
      const el = document.createElement('i'); el.className = 'ob-light' + (id === 'me' ? ' me' : '');
      el.textContent = av || '🧒'; el.style.setProperty('--c', `hsl(${hu ?? 200}, 95%, 65%)`);
      top.appendChild(el);
      L = { x: RW / 2, y: RH * 0.55, el, hu };
      lights.set(id, L);
    }
    return L;
  }
  function moveLight(cx, cy) {
    [my.x, my.y] = toRoom(cx, cy);
    const now = performance.now();
    if (now - sentAt > 90) {
      // へやの かたちが ちがっても おなじ ものの そばに でる ように「いちばん ちかい もの ＋ ずれ」で おくる
      let k = 0, bd = 1e9;
      SPOTS.forEach(([x, y], i) => { const d = Math.hypot(my.x - x, my.y - y); if (d < bd) { bd = d; k = i; } });
      sentAt = now; api.send(10, [k, Math.round((my.x - SPOTS[k][0]) * 100) / 100, Math.round((my.y - SPOTS[k][1]) * 100) / 100], 0);
    }
  }
  let downId = null;
  function onDown(e) {
    if (!opened) return;
    const g = e.target.closest && e.target.closest('.ob-ghost.out');
    if (g) { pop(+g.dataset.i, true); return; }
    downId = e.pointerId;
    moveLight(e.clientX, e.clientY);
  }
  function onMove(e) { if (opened && e.pointerId === downId && e.buttons !== 0) moveLight(e.clientX, e.clientY); }
  addEventListener('pointerup', (e) => { if (e.pointerId === downId) downId = null; });

  // ---- おばけ ----
  const ids = () => [api.myId() || 'me', ...api.inside().map(p => p.id)].sort();
  const amAuth = () => ids()[0] === (api.myId() || 'me');
  function setWave(w, mask, out = 0, popped = 0) {
    wave = w;
    for (const g of ghosts) g.el.remove();
    ghosts = [];
    SPOTS.forEach(([x, y], i) => {
      if (!(mask & (1 << i))) return;
      const el = document.createElement('i'); el.className = 'ob-ghost'; el.textContent = '👻'; el.dataset.i = i;
      el.style.left = (x / RW * 100) + '%'; el.style.top = (y / RH * 100) + '%';
      el.style.zIndex = String(19 + Math.round(y * 2));
      el.style.animationDelay = (-i * 0.7) + 's';
      stage.appendChild(el);
      ghosts.push({ i, el, st: 1, x, y, t0: 0 });
    });
    for (const g of ghosts) { if (popped & (1 << g.i)) { g.st = 3; g.el.remove(); } else if (out & (1 << g.i)) reveal(g.i, false, true); }
    celebrateAt = 0;
  }
  function newWave(w) {
    const n = Math.min(5, 2 + w);
    const pool = SPOTS.map((_, i) => i);
    let mask = 0;
    for (let k = 0; k < n; k++) { const j = Math.floor(Math.random() * pool.length); mask |= 1 << pool.splice(j, 1)[0]; }
    setWave(w, mask);
    sendState();
  }
  function sendState() {
    let mask = 0, out = 0, popped = 0;
    for (const g of ghosts) { mask |= 1 << g.i; if (g.st === 2) out |= 1 << g.i; if (g.st === 3) { popped |= 1 << g.i; } }
    // けした おばけも mask に のこす（どこに いたか わかる ように）
    for (const g of ghosts) if (g.st === 3) mask |= 1 << g.i;
    api.send(8, [wave, mask, out, popped], 0);
  }
  function reveal(i, send, quiet) {
    const g = ghosts.find(g => g.i === i);
    if (!g || g.st !== 1) return;
    g.st = 2; g.t0 = performance.now();
    g.el.classList.add('out');
    top.appendChild(g.el);
    if (!quiet) snd(() => { Sfx.tone(620, 0.32, 'sine', 0.22, 0, 300); Sfx.tone(820, 0.18, 'triangle', 0.1, 0.32, 1100); });
    if (send) api.send(9, [wave, i, 2], 0);
  }
  function pop(i, send) {
    const g = ghosts.find(g => g.i === i);
    if (!g || g.st === 3) return;
    if (g.st === 1) reveal(i, false, true);
    g.st = 3;
    const r = g.el.getBoundingClientRect();
    const cx = r.left + r.width / 2 - ox, cy = r.top + r.height / 2 - oy;
    g.el.remove();
    ['✨', '🍬', '⭐', '🍭', '✨', '🍬'].forEach((e, k) => {
      const p = document.createElement('i'); p.className = 'ob-pop'; p.textContent = e;
      p.style.left = cx + 'px'; p.style.top = cy + 'px';
      const a = k / 6 * Math.PI * 2;
      p.style.setProperty('--dx', (Math.cos(a) * 1.6 * S).toFixed(0) + 'px'); p.style.setProperty('--dy', (Math.sin(a) * 1.3 * S).toFixed(0) + 'px');
      top.appendChild(p); setTimeout(() => p.remove(), 900);
    });
    snd(() => { Sfx.pop(); Sfx.tone(1046, 0.25, 'triangle', 0.12, 0.08); });
    if (send) api.send(9, [wave, i, 3], 0);
    if (ghosts.every(g => g.st === 3)) celebrate();
  }
  function celebrate() {
    celebrateAt = performance.now();
    snd(() => Sfx.yay());
    for (let k = 0; k < 8; k++) {
      const p = document.createElement('i'); p.className = 'ob-party'; p.textContent = ['🎉', '✨', '⭐', '🍬'][k % 4];
      p.style.left = (10 + k * 11) + '%'; p.style.animationDelay = (k * 0.06) + 's';
      top.appendChild(p); setTimeout(() => p.remove(), 1800);
    }
  }

  function frame(now) {
    raf = opened ? requestAnimationFrame(frame) : 0;
    if (!opened) return;
    const me = lightEl('me', api.av(), api.hue());
    me.x += (my.x - me.x) * 0.35; me.y += (my.y - me.y) * 0.35;
    // あかりで てらすと でてくる（じぶんの あかり だけで きめて、なかまに しらせる）
    for (const g of ghosts) if (g.st === 1 && Math.hypot(me.x - g.x, me.y - (g.y - 0.4)) < 1.7) reveal(g.i, true);
    // でてきた おばけは ふわふわ
    const t = now / 1000;
    for (const g of ghosts) if (g.st === 2) {
      const k = Math.min(1, (now - g.t0) / 600);
      const x = g.x + Math.sin(t * 0.8 + g.i * 1.3) * 1.4 * k, y = g.y - 1.9 * k + Math.sin(t * 1.3 + g.i) * 0.5 * k;
      g.el.style.left = (Math.max(0.8, Math.min(RW - 0.8, x)) / RW * 100) + '%'; g.el.style.top = (Math.max(1.4, y) / RH * 100) + '%';
    }
    if (celebrateAt && now - celebrateAt > 2600 && amAuth()) { celebrateAt = 0; newWave(wave + 1); }
    // くらやみ
    const w = innerWidth, h = innerHeight;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(14, 6, 38, 0.9)';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => {
      const px = ox + x * S, py = oy + y * S, R = r * S;
      const gr = ctx.createRadialGradient(px, py, R * 0.15, px, py, R);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.85})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, R, 0, Math.PI * 2); ctx.fill();
    };
    hole(SPOTS[4][0], SPOTS[4][1] - 0.3, 1.1 + Math.sin(t * 9) * 0.05, 0.55); // ろうそく
    hole(LY.win[0] + LY.win[2] / 2, LY.win[1] + LY.win[3] / 2, 1.3, 0.35); // まど
    for (const L of lights.values()) {
      hole(L.x, L.y, 2.4);
      L.el.style.left = (L.x * S) + 'px'; L.el.style.top = (L.y * S) + 'px';
    }
  }

  function open(a) {
    api = a;
    if (!built) build();
    opened = true;
    root.hidden = false;
    document.documentElement.classList.add('in-obake');
    fit();
    my = { x: RW / 2, y: RH * 0.55 };
    lights.forEach(L => L.el.remove()); lights.clear();
    for (const L of lights.values()) L.el.remove();
    lights.clear();
    wave = 0; ghosts.forEach(g => g.el.remove()); ghosts = [];
    // ひとりなら すぐ はじめる。だれか いれば その ひとから いまの ようすを もらう
    if (amAuth()) newWave(1);
    peersChanged();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function close() {
    if (!opened) return;
    opened = false;
    root.hidden = true;
    document.documentElement.classList.remove('in-obake');
    api.exit();
  }
  let knownInside = new Set();
  function peersChanged() {
    if (!opened || !api) return;
    const ins = api.inside();
    const now = new Set(ins.map(p => p.id));
    for (const [id, L] of lights) if (id !== 'me' && !now.has(id)) { L.el.remove(); lights.delete(id); }
    for (const p of ins) lightEl(p.id, p.av, p.hu);
    const fresh = [...now].some(id => !knownInside.has(id));
    knownInside = now;
    if (amAuth()) { if (!wave) newWave(1); else if (fresh) sendState(); }
  }
  function onAct(i, v, from) {
    if (!opened) return;
    if (i === 10) {
      const p = api.inside().find(p => p.id === from), L = lightEl(from, p && p.av, p && p.hu), sp = SPOTS[v[0] | 0];
      if (!sp) return;
      L.x = Math.max(0, Math.min(RW, sp[0] + v[1])); L.y = Math.max(0, Math.min(RH, sp[1] + v[2]));
      return;
    }
    if (i === 8) { if (ids()[0] === from || v[0] !== wave) setWave(v[0], v[1], v[2], v[3]); return; }
    if (i === 9 && v[0] === wave) { if (v[2] === 2) reveal(v[1], false); else if (v[2] === 3) pop(v[1], false); }
  }

  return {
    open, close, onAct, peersChanged,
    get state() { return { opened, wave, ghosts: ghosts.map(g => ({ i: g.i, st: g.st })) }; },
    reveal: (i) => reveal(i, true), pop: (i) => pop(i, true), light: (x, y) => { my.x = x; my.y = y; },
  };
})();
