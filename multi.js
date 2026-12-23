// いろいろボタン 共通マルチプレイ（WebSocket / Cloudflare Workers + Durable Objects 対応）
//
// しくみ:
//   ・メニュー（index.html）が「いれもの（シェル）」で、ボタンの ページは その中の iframe で ひらく。
//   ・せつぞくは シェルが 1本だけ もつ。ページを いききしても きれない。
//   ・ページ側の Multi は シェルに たのむだけ（つかいかたは いままでと おなじ）。
//
// ページでの つかいかた:
//   Multi.join('hanabi', (msg) => { ... }, (state) => { ... });
//   Multi.send({ a: 'fire', x: 0.5, y: 0.3 });
//   Multi.showPeer(msg, x, y); // 相手の動物アイコンと波紋をふわっと表示
//
// ゲームの ページ（家族部屋で 親と 子に わかれて あそぶ）:
//   Multi.duo('daruma', { onRole(role, info) { ... }, onMsg(msg) { ... } });
//     role: 'solo'（ひとり / 家族部屋 でない）| 'ko'（いままでの ゲームを あそぶ）| 'oya'（あたらしい そうさ）
//     info: { ko: { id, av, hu }, me: { id, av, hu }, other: { id, av, hu }, mates: [{ id, av, hu }]（じぶん いがいの みんな）, n }
//     msg.from で だれから とどいたか わかる（mates の id）。3人いじょうでは 子 1人 ＋ 親 なんにんか。
//     { max: 2 } で 2人せんよう（3人めからは ひとりで あそぶ）
//     さいしょは その ページを ひらいた 人が 子、あとから ついてきた 人が 親。みぎの いれかえボタンで こうたい。
//     { swap: false } で いれかえボタンを ださない（2人とも おなじ ことを する ページ）。
//   Multi.send({ a: 'g', i: 1, x: 0.3, m: [1, 2, 3] }, 0); // ゲームの うごき（i ごとに まびく）
//
// 部屋:
//   ・?room=kazuki のように 合言葉を つけて ひらくと 家族の グループ部屋（この きかいに おぼえる。?room= で けす）。
//     グループ部屋では メニューも ふくめて ずっと つながり、だれかが ボタンに はいると みんな いっしょに いどうする。
//   ・合言葉なしの ときは いままで どおり、マルチ たいおうの ページに いる あいだだけ そのページの 部屋に つながる。
//   ・?ws=ws://localhost:8787 で 開発用サーバーに つなぐ（このタブの あいだだけ）。
//   ・オフラインやサーバー未設定時はそのまま1人プレイとして動く。

const Multi = (() => {
  const SAFE_AVATARS = new Set(['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🦊', '🐧', '🐷', '🐥', '🦁', '🐨', '🧒']);
  const safeAvatar = (v) => (typeof v === 'string' && SAFE_AVATARS.has(v)) ? v : '🧒';

  // 全端末で同じ乱数列を作るためのシード付き PRNG（Mulberry32）
  function seed() { return Math.floor(Math.random() * 2147483646) + 1; }
  function rng(s) {
    let a = (s >>> 0) || 1;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function injectStyle(document = window.document) {
    if (document.getElementById('multi-style')) return;
    const st = document.createElement('style');
    st.id = 'multi-style';
    st.textContent = `
      .multi-pill {
        position: fixed; top: calc(max(12px, env(safe-area-inset-top)) + 54px); right: max(12px, env(safe-area-inset-right));
        z-index: 1010; border: none; border-radius: 999px; background: rgba(255,255,255,.92); color: #333;
        font-family: inherit; font-size: 16px; font-weight: bold; padding: 6px 12px;
        box-shadow: 0 4px 0 rgba(0,0,0,.18); cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
        transition: opacity .25s, transform .08s, box-shadow .25s;
      }
      .multi-pill[hidden] { display: none; }
      .multi-pill::after { content: ''; position: absolute; inset: -10px; }
      .multi-pill:active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(0,0,0,.18); }
      .multi-pill.live { box-shadow: 0 4px 0 rgba(0,0,0,.18), 0 0 0 3px #42e695; }
      .multi-pill.solo { opacity: .68; }
      .multi-pill.off  { opacity: .55; background: rgba(255,255,255,.78); }
      .multi-pause-btn {
        position: fixed; top: calc(max(12px, env(safe-area-inset-top)) + 98px); right: max(12px, env(safe-area-inset-right));
        z-index: 2020; border: none; border-radius: 999px; background: rgba(255,255,255,.94); color: #333;
        font-family: inherit; font-size: 15px; font-weight: bold; padding: 6px 12px;
        box-shadow: 0 4px 0 rgba(0,0,0,.22); cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
        touch-action: manipulation; -webkit-tap-highlight-color: transparent;
      }
      .multi-pause-btn[hidden] { display: none; }
      .multi-pause-btn::after { content: ''; position: absolute; inset: -8px; }
      .multi-pause-btn:active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(0,0,0,.22); }
      .multi-pause-btn.paused { background: #ff9800; color: #fff; box-shadow: 0 4px 0 #c66900, 0 0 0 3px #fff; }
      .multi-pause-btn.offline { opacity: .45; }
      .multi-pause-overlay {
        position: fixed; inset: 0; z-index: 2010; background: rgba(15, 22, 38, .86);
        backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px;
        color: #fff; text-align: center; padding: 24px; touch-action: none; user-select: none;
      }
      .multi-pause-overlay[hidden] { display: none; }
      .multi-pause-overlay .icon { font-size: 76px; line-height: 1; filter: drop-shadow(0 6px 18px rgba(0,0,0,.35)); }
      .multi-pause-overlay .title { font-size: clamp(24px, 6vw, 34px); font-weight: 800; letter-spacing: .04em; }
      .multi-pause-overlay .sub { font-size: clamp(15px, 4vw, 18px); opacity: .82; }
      .multi-pause-overlay .resume {
        margin-top: 10px; border: none; border-radius: 999px; background: #42e695; color: #0e3b24;
        font-family: inherit; font-size: 20px; font-weight: 800; padding: 14px 32px;
        box-shadow: 0 5px 0 #1f9b5e; cursor: pointer; touch-action: manipulation;
      }
      .multi-pause-overlay .resume:active { transform: translateY(3px); box-shadow: 0 2px 0 #1f9b5e; }
      .multi-peer-fx {
        position: fixed; z-index: 35; pointer-events: none; transform: translate(-50%, -50%);
        animation: multiPeerPop .75s ease-out forwards; font-size: 30px; line-height: 1;
      }
      .multi-peer-ring {
        position: fixed; z-index: 34; pointer-events: none; border-radius: 50%; border: 4px solid var(--c, #fff);
        transform: translate(-50%, -50%); width: 24px; height: 24px;
        animation: multiRingPop .65s ease-out forwards;
      }
      @keyframes multiPeerPop {
        0%   { opacity: 0; transform: translate(-50%, -50%) scale(.4); }
        25%  { opacity: 1; transform: translate(-50%, -85%) scale(1.15); }
        100% { opacity: 0; transform: translate(-50%, -150%) scale(.95); }
      }
      @keyframes multiRingPop {
        0%   { opacity: .9; width: 22px; height: 22px; }
        100% { opacity: 0; width: 110px; height: 110px; }
      }
      .multi-ghost {
        position: fixed; z-index: 36; pointer-events: none; transform: translate(-50%, -115%); font-size: 30px; line-height: 1;
        filter: drop-shadow(0 0 4px var(--c, #fff)) drop-shadow(0 3px 0 rgba(0,0,0,.2)); transition: opacity .3s;
      }
      .multi-ghost.bye { opacity: 0; }
      .multi-swap {
        position: fixed; top: calc(max(12px, var(--sat, 0px)) + 112px); right: max(12px, var(--sar, 0px)); z-index: 60;
        width: 78px; height: 78px; border: none; border-radius: 50%; padding: 0; cursor: pointer;
        background: radial-gradient(circle at 35% 30%, #fff 0 40%, #f3f0ff 41%); box-shadow: 0 5px 0 rgba(0,0,0,.2);
        touch-action: none; -webkit-tap-highlight-color: transparent; transition: transform .08s, box-shadow .08s, opacity .3s;
      }
      .multi-swap[hidden] { display: none; }
      .multi-swap::after { content: ''; position: absolute; inset: -12px; }
      .multi-swap:active { transform: translateY(4px); box-shadow: 0 1px 0 rgba(0,0,0,.2); }
      .multi-swap span {
        position: absolute; font-size: 30px; line-height: 1; transition: left .45s cubic-bezier(.5,-0.4,.5,1.4), top .45s cubic-bezier(.5,-0.4,.5,1.4);
        transform: translate(-50%, -50%); filter: drop-shadow(0 0 3px var(--c, #fff));
      }
      .multi-swap span.a { left: 32%; top: 36%; }
      .multi-swap span.b { left: 68%; top: 64%; }
      .multi-swap.flip span.a { left: 68%; top: 64%; }
      .multi-swap.flip span.b { left: 32%; top: 36%; }
    `;
    document.head.appendChild(st);
  }

  function showPeer(msg, x, y) { showPeerIn(window, msg, x, y); }
  function showPeerIn(win, msg, x, y) {
    const document = win.document;
    injectStyle(document);
    const cx = Math.max(24, Math.min(win.innerWidth - 24, x));
    const cy = Math.max(54, Math.min(win.innerHeight - 24, y));
    const ring = document.createElement('div');
    ring.className = 'multi-peer-ring';
    ring.style.left = cx + 'px'; ring.style.top = cy + 'px';
    ring.style.setProperty('--c', `hsl(${msg.hu ?? 200}, 95%, 65%)`);
    document.body.appendChild(ring);
    setTimeout(() => ring.remove(), 700);

    const av = document.createElement('div');
    av.className = 'multi-peer-fx';
    av.textContent = safeAvatar(msg.av);
    av.style.left = cx + 'px'; av.style.top = cy + 'px';
    document.body.appendChild(av);
    setTimeout(() => av.remove(), 800);
  }

  // ページ側でも シェル側でも つかう「おなじ アクションを みじかい あいだに なんども おくらない」
  function throttler() {
    const last = new Map();
    return (k, gap) => {
      const now = performance.now();
      if (now - (last.get(k) || 0) < gap) return false;
      last.set(k, now);
      return true;
    };
  }

  let shell = null;
  try { if (window.parent !== window && window.parent.IroShell) shell = window.parent.IroShell; } catch (e) {}

  // ================= ページ側（iframe の中）: シェルに たのむ だけ =================
  if (shell) {
    const ok = throttler();
    let onAction = null, onState = null;
    let role = 'solo', roleInfo = {}, onRole = null, swapBtn = null;
    function renderSwap() {
      if (!swapBtn) return;
      swapBtn.hidden = role === 'solo';
      if (role === 'solo') return;
      // じぶん（a）と なかま（b）。いれかわる たびに くるっと ばしょを かえる
      const me = roleInfo.me || {}, other = roleInfo.other || {};
      const [a, b] = swapBtn.children;
      a.textContent = safeAvatar(me.av); a.style.setProperty('--c', `hsl(${me.hu ?? 200}, 95%, 60%)`);
      b.textContent = safeAvatar(other.av); b.style.setProperty('--c', `hsl(${other.hu ?? 200}, 95%, 60%)`);
      swapBtn.classList.toggle('flip', role === 'oya');
    }
    function makeSwap() {
      if (swapBtn || !document.body) return;
      injectStyle(document);
      swapBtn = document.createElement('button');
      swapBtn.className = 'multi-swap'; swapBtn.hidden = true;
      swapBtn.setAttribute('aria-label', 'いれかえ');
      swapBtn.innerHTML = '<span class="a"></span><span class="b"></span>';
      // ゲームの タッチに ならない ように ここで とめる
      for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'click']) swapBtn.addEventListener(ev, (e) => e.stopPropagation());
      swapBtn.addEventListener('pointerdown', () => { try { Sfx.pop(); } catch (e) {} shell.multi.swapRole(window); });
      document.body.appendChild(swapBtn);
      renderSwap();
    }
    // シェルからは JSON の もじれつで うけとり、この ページの なかで よみなおす（ページの オブジェクトとして あつかえるように）
    const port = {
      act(raw) { if (!onAction) return; let m; try { m = JSON.parse(raw); } catch (e) { return; } try { onAction(m); } catch (e) { console.error(e); } },
      state(raw) { if (!onState) return; let s = null; try { s = JSON.parse(raw); } catch (e) {} try { onState(s || {}, {}); } catch (e) { console.error(e); } },
      role(raw) {
        let r; try { r = JSON.parse(raw); } catch (e) { return; }
        const prev = role;
        role = r.r === 'ko' || r.r === 'oya' ? r.r : 'solo'; roleInfo = r;
        renderSwap();
        if (onRole) { try { onRole(role, roleInfo, prev); } catch (e) { console.error(e); } }
      },
    };
    return {
      join(key, act, st) { onAction = act; onState = st || null; shell.multi.attach(window, key, port); },
      // ゲームの ページ: 家族部屋の ときだけ つながり、親・子の やくを もらう（ゆびの うつしは しない）
      duo(key, opts = {}) {
        onAction = opts.onMsg || null; onRole = opts.onRole || null;
        if (opts.swap !== false) { if (document.body) makeSwap(); else addEventListener('DOMContentLoaded', makeSwap); }
        shell.multi.attach(window, key, port, { duo: true, max: opts.max || 0 });
      },
      get role() { return role; },
      get roleInfo() { return roleInfo; },        // { ko:{av,hu}, me:{av,hu}, other:{av,hu}, n }
      swap() { shell.multi.swapRole(window); },   // こうたい（ボウリングの じゅんばん など）
      send(data, minGapMs = 60) { if (data && ok(data.a === 'g' ? 'g' + (data.i ?? '') : (data.a || '_'), minGapMs)) shell.multi.relay(window, data); },
      showPeer, seed, rng,
      get peers() { return shell.multi.peersHere; },
      get enabled() { return shell.multi.enabled; },
    };
  }

  // ================= シェル側（メニュー）: せつぞくを もつ =================
  // Cloudflare Workers 本番 URL（?ws=ws://localhost:8787 のみ開発用に許可）
  const PROD_WS = 'wss://iroiro-multi.teruto-to01.workers.dev';
  const LOCAL_WS_RE = /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
  const qs = new URLSearchParams(location.search);
  function cleanRoom(raw) {
    const t = String(raw || '').trim();
    if (!t) return '';
    const ascii = t.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
    if (ascii) return ascii;
    // にほんご など ひらがな・かんじの あいことば も おなじ ハッシュの へやめい に へんかん（から で けさない）
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'r' + (h >>> 0).toString(36);
  }
  try {
    // まえは このタブの あいだだけ おぼえていた。ホームがめんの アプリでも つづくように きかいに おぼえる
    const old = sessionStorage.getItem('iroiro-room');
    if (old && !localStorage.getItem('iroiro-room')) localStorage.setItem('iroiro-room', old);
    sessionStorage.removeItem('iroiro-room');
    if (qs.has('room')) {
      const r = cleanRoom(qs.get('room'));
      if (r) localStorage.setItem('iroiro-room', r);
      else localStorage.removeItem('iroiro-room');
    }
    if (qs.has('ctrl')) {
      const c = String(qs.get('ctrl') || '').trim().toLowerCase();
      if (c === '1' || c === 'true' || c === 'on') localStorage.setItem('iroiro-ctrl', '1');
      else localStorage.removeItem('iroiro-ctrl');
    }
    if (qs.has('ws')) {
      const w = qs.get('ws').trim().replace(/\/$/, '');
      if (LOCAL_WS_RE.test(w)) sessionStorage.setItem('iroiro-ws', w);
      else sessionStorage.removeItem('iroiro-ws');
    }
  } catch (e) {}

  function wsBase() {
    try {
      const s = sessionStorage.getItem('iroiro-ws');
      if (s && LOCAL_WS_RE.test(s)) return s;
    } catch (e) {}
    return PROD_WS;
  }
  let roomCode = '';
  try { roomCode = cleanRoom(localStorage.getItem('iroiro-room') || ''); } catch (e) {}
  const group = !!roomCode;
  let isCtrl = false;
  try { isCtrl = localStorage.getItem('iroiro-ctrl') === '1'; } catch (e) {}
  let paused = false, pauseBtn = null, pauseOverlay = null;

  let enabled = true;
  try { if (localStorage.getItem('iroiro-multi-off') === '1') enabled = false; } catch (e) {}

  let ws = null, pill = null, myId = '', myAvatar = '🧒', myHue = 200;
  let retryMs = 1500, retryTm = 0, pingIv = 0, pongTm = 0, connTm = 0, destroyed = document.hidden, hideTm = 0;
  let here = '';            // いま ひらいている ページ（'' は メニュー）
  let frame = null;         // { win, key, port } … いま ひらいている ページが join したら
  let pendingState = null;  // join より さきに とどいた そのページの 共有状態（JSON もじれつ）
  // じぶんの いどう（go）で、まだ サーバーの へんじが ない もの。
  // サーバーは だれかが メニューへ もどった ちょくごの go を 2〜4びょう ことわる（メニューへ の go が かえってくる）。
  // メニューに もどって すぐ ボタンを おすと 1かいめが きかないので、ことわられたら すこし まって おくりなおす
  let asked = null, askTm = 0, lastN = 0;
  function ask() { asked = { p: here, at: asked && asked.p === here ? asked.at : Date.now() }; raw({ t: 'go', p: here, s: hereSeed }); }
  // この go は ことわられた へんじか（あたらしい いどうなら n が ふえている）
  function refused(msg) {
    const n = Number.isInteger(msg.n) ? msg.n : 0, old = n <= lastN; lastN = Math.max(lastN, n);
    if (!asked) return false;
    if (msg.p === '' && asked.p !== '' && asked.p === here && Date.now() - asked.at < 5000) {
      // n が あたらしい なら、おす まえの「メニューへ」が おくれて とどいた だけ。じぶんの へんじを まつ
      if (old) { clearTimeout(askTm); askTm = setTimeout(() => { if (asked && asked.p === here && isOpen()) ask(); }, 350); }
      return true;
    }
    asked = null; return false;
  }
  let dirty = false;        // つながっていない あいだに じぶんで いどうした
  let members = [];         // [{ id, av, hu, p }]
  let ko = '', koP = null; // ゲームの ページの 子（その ページを ひらいた 人 → いれかえで かわる）
  let roleKey = '';
  let peersN = 1;           // ふるい サーバー むけ（同じページの 人数）
  let hooks = {};           // シェル（index.html）の よびだしさき: onGo(p, msg), onMembers(list), onMenuAct(msg)
  const ok = throttler();

  const isOpen = () => ws && ws.readyState === WebSocket.OPEN;
  const raw = (o) => { if (isOpen()) { try { ws.send(JSON.stringify(o)); } catch (e) {} } };

  // ---- 端末の画面サイズ診断（家族部屋で相手端末の拡大・PWA/Safariバーをコンソール確認する用。画面UIには一切出さない） ----
  const peerScreens = new Map();
  let lastScreenSig = '', screenTm = 0, knownHerePeers = '';
  function myScreenVec() {
    const vv = window.visualViewport;
    const standalone = (window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)) ? 1 : 0;
    return [
      Math.round(window.innerWidth || 0),
      Math.round(window.innerHeight || 0),
      Math.round(screen.width || 0),
      Math.round(screen.height || 0),
      Math.round((window.devicePixelRatio || 1) * 100),
      Math.round(vv ? vv.width : (window.innerWidth || 0)),
      Math.round(vv ? vv.height : (window.innerHeight || 0)),
      Math.round((vv ? vv.scale : 1) * 100),
      standalone,
      Math.min(20, navigator.maxTouchPoints || 0),
      Math.round(window.outerWidth || 0),
      Math.round(window.outerHeight || 0),
    ];
  }
  function describeScreen(id, av, m) {
    const [iw = 0, ih = 0, sw = 0, sh = 0, dpr100 = 100, vvw = iw, vvh = ih, vvScale100 = 100, standalone = 0, touch = 0, ow = 0, oh = 0] = m;
    const dpr = dpr100 / 100, vvScale = vvScale100 / 100;
    const sLong = Math.max(sw, sh), sShort = Math.min(sw, sh);
    const land = iw >= ih;
    const expW = land ? sLong : sShort, expH = land ? sShort : sLong;
    const wZoom = iw > 0 && expW > 0 ? expW / iw : 1;
    const hZoom = ih > 0 && expH > 0 ? expH / ih : 1;
    let zoomNote = '100%（等倍）';
    if (vvScale > 1.03 || vvScale < 0.97) {
      zoomNote = `ピンチ/viewport ${Math.round(vvScale * 100)}%`;
    } else if (touch > 0 && wZoom > 1.04) {
      zoomNote = hZoom >= wZoom - 0.05
        ? `拡大の可能性 約${Math.round(wZoom * 100)}%（またはSplit View）`
        : `幅縮小/Split View（幅比 ${Math.round(wZoom * 100)}%）`;
    } else if (touch > 0 && wZoom < 0.96) {
      zoomNote = `縮小表示 約${Math.round(wZoom * 100)}%`;
    }
    const barPx = (!standalone && touch > 0 && expH > 0 && wZoom > 0)
      ? Math.max(0, Math.round(expH / Math.max(1, wZoom) - ih)) : 0;
    const mode = standalone ? 'PWA全画面' : (touch > 0 ? `ブラウザ(バー約${barPx}px)` : 'PCブラウザ');
    return { id, av, view: `${iw}x${ih}`, screen: `${sw}x${sh}`, outer: `${ow}x${oh}`, dpr, vv: `${vvw}x${vvh}`, vvScale, mode, zoomNote, touch, at: new Date().toLocaleTimeString() };
  }
  function sendScreenInfo(force = false) {
    if (!group || !enabled || !isOpen() || peersHere() < 2) return;
    const m = myScreenVec();
    const sig = m.join(',');
    if (!force && sig === lastScreenSig) return;
    lastScreenSig = sig;
    send({ a: 'g', i: -9, m });
  }
  function scheduleScreenInfo(force = false, delay = 200) {
    clearTimeout(screenTm);
    screenTm = setTimeout(() => sendScreenInfo(force), delay);
  }
  function checkHerePeersChanged() {
    if (!group || !isOpen()) { knownHerePeers = ''; return; }
    Mirror.prune(new Set(members.filter(m => m.p === here).map(m => m.id)));
    const liveIds = new Set(members.map(m => m.id));
    for (const id of peerScreens.keys()) if (!liveIds.has(id)) peerScreens.delete(id);
    const ids = members.filter(m => m.id !== myId && m.p === here).map(m => m.id).sort().join(',');
    if (ids && ids !== knownHerePeers) { knownHerePeers = ids; scheduleScreenInfo(true, 180); setTimeout(sendErrors, 400); }
    else if (!ids) knownHerePeers = '';
  }
  function logPeerScreen(msg) {
    const info = describeScreen(msg.from || '?', safeAvatar(msg.av), msg.m);
    const prev = peerScreens.get(info.id);
    peerScreens.set(info.id, info);
    if (!prev || prev.view !== info.view || prev.screen !== info.screen || prev.vvScale !== info.vvScale || prev.mode !== info.mode) {
      console.info(`[iroiro-screen] ${info.av} (${info.id}) | ${info.view} (screen ${info.screen}, dpr ${info.dpr}) | ${info.zoomNote} | ${info.mode} | touch=${info.touch}`);
    }
  }
  // ---- ページで おきた エラー（iPad など その ばで コンソールが みられない 端末 よう）。なかまの コンソールに だす。画面には ださない ----
  const myErrors = [];
  function sendErrors() {
    if (!group || !enabled || !isOpen() || peersHere() < 2) return;
    for (const t of myErrors) send({ a: 'g', i: -7, m: [...t].slice(0, 96).map(c => c.codePointAt(0) % 100000) });
  }
  function reportError(text) {
    const t = String(text).slice(0, 96);
    if (myErrors.includes(t) || myErrors.length >= 6) return;
    myErrors.push(t);
    sendErrors();
  }
  function logPeerError(msg) {
    let t = ''; try { t = String.fromCodePoint(...msg.m.filter(n => Number.isInteger(n) && n > 0)); } catch (e) { return; }
    console.error(`[iroiro-error] ${safeAvatar(msg.av)} (${msg.from || '?'}) ${t}`);
  }
  window.iroScreens = () => {
    const rows = [describeScreen(myId || 'me', myAvatar, myScreenVec()), ...peerScreens.values()];
    try { console.table(rows); } catch (e) { console.log(rows); }
    if (group && enabled && isOpen() && peersHere() >= 2) send({ a: 'g', i: -8, m: [1] });
    return rows;
  };
  window.addEventListener('resize', () => scheduleScreenInfo(false, 450));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => scheduleScreenInfo(false, 450));
  // じぶんと おなじ ところに いる 人（じぶんを ふくむ）
  const peersHere = () => {
    if (!isOpen()) return 0;
    if (!group) return peersN;
    return 1 + members.filter(m => m.id !== myId && m.p === here).length;
  };
  // つながる べき か: グループ部屋なら いつでも。合言葉なしなら マルチたいおうの ページが join している あいだだけ
  const wanted = () => enabled && !destroyed && (group || (!!frame && !frame.duo));
  const roomName = () => group ? `group--${roomCode}` : `${frame.key}`;

  // ゲームの ページへ いまの やくを しらせる（かわった ときだけ）
  function roleNow() {
    if (!frame || !frame.duo || !group || !enabled || !isOpen() || !myId) return { r: 'solo' };
    const here_ = [{ id: myId, av: myAvatar, hu: myHue }, ...members.filter(m => m.id !== myId && m.p === here).map(m => ({ id: m.id, av: safeAvatar(m.av), hu: m.hu }))];
    if (here_.length < 2) return { r: 'solo' };
    const ids = here_.map(m => m.id);
    // 子が いなく なったら id の じゅん（あとから きた 人も おなじ こたえに なる）
    const k = koP === here && ids.includes(ko) ? ko : ids.slice().sort()[0];
    // あそぶ 人: 子 ＋ のこりを id の じゅん（2人せんようの ゲームは 2人まで。はいれない 人は ひとりで あそぶ）
    const kom = here_.find(m => m.id === k);
    const play = [kom, ...here_.filter(m => m.id !== k).sort((a, b) => a.id < b.id ? -1 : 1)].slice(0, frame.max || 99);
    if (!play.some(m => m.id === myId)) return { r: 'solo' };
    const mates = play.filter(m => m.id !== myId), other = mates.find(m => m.id === k) || mates[0];
    return { r: k === myId ? 'ko' : 'oya', ko: { id: k, av: kom.av, hu: kom.hu }, me: { id: myId, av: myAvatar, hu: myHue }, other: { id: other.id, av: other.av, hu: other.hu },
      mates: mates.map(m => ({ id: m.id, av: m.av, hu: m.hu })), n: play.length };
  }
  function playing(id) { // この ゲームで いっしょに あそんで いる 人か（じぶんも はいって いる とき）
    const r = roleNow(); return r.r !== 'solo' && (r.mates || []).some(m => m.id === id);
  }
  function pushRole() {
    if (!frame || !frame.duo) return;
    const key = JSON.stringify(roleNow());
    if (key === roleKey) return;
    roleKey = key;
    try { frame.port.role(key); } catch (e) {}
  }
  function renderPause() {
    if (pauseBtn) {
      pauseBtn.hidden = !(group && isCtrl);
      pauseBtn.textContent = paused ? '▶ 再開' : '⏸ 停止';
      pauseBtn.className = 'multi-pause-btn' + (paused ? ' paused' : '') + (!isOpen() ? ' offline' : '');
      pauseBtn.setAttribute('aria-pressed', String(paused));
    }
    if (pauseOverlay) {
      pauseOverlay.hidden = !paused;
      const resumeBtn = pauseOverlay.querySelector('.resume');
      if (resumeBtn) resumeBtn.hidden = !isCtrl;
    }
  }
  function setPaused(v) {
    const next = !!v;
    if (paused === next) { renderPause(); return; }
    paused = next;
    renderPause();
    if (hooks.onPause) hooks.onPause(paused);
  }
  function togglePause() {
    if (!group || !isCtrl || !isOpen()) return;
    raw({ t: 'pause', v: paused ? 0 : 1 });
  }
  function renderPill() { renderPill0(); renderPause(); pushRole(); }
  let pageFaces = null; // ページが じぶんで きめた かお（しまぐらし）。{ p, l: [じぶん, なかま…] }
  function renderPill0() {
    if (!pill) return;
    pill.hidden = !(group || (frame && !frame.duo));
    // グループ部屋では ボタンの なかの ピルは みるだけ（あそぶ ところの はしを さわって きれない ように）。きりかえは メニューで
    pill.style.pointerEvents = group && here !== '' ? 'none' : '';
    if (!enabled) { pill.textContent = '💤'; pill.className = 'multi-pill off'; return; }
    if (!isOpen()) { pill.textContent = '🔄'; pill.className = 'multi-pill solo'; return; }
    const own = pageFaces && pageFaces.p === here ? pageFaces.l : null, n = own ? own.length : peersHere();
    if (own) pill.textContent = n <= 4 ? own.join('') : `${own[0]} ${n}`;
    else if (group && n <= 4) {
      // おなじ ところに いる なかまの どうぶつを ならべる（じぶんが さいしょ）
      pill.textContent = [myAvatar, ...members.filter(m => m.id !== myId && m.p === here).map(m => safeAvatar(m.av))].join('');
    } else {
      pill.textContent = `${myAvatar} ${n}`;
    }
    pill.className = 'multi-pill ' + (n >= 2 ? 'live' : 'solo');
  }

  function ensurePill() {
    if (pill) return;
    injectStyle();
    pill = document.createElement('button');
    pill.className = 'multi-pill solo';
    pill.hidden = true;
    pill.setAttribute('aria-label', 'マルチプレイのオンオフ');
    pill.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      enabled = !enabled;
      try { localStorage.setItem('iroiro-multi-off', enabled ? '0' : '1'); } catch (err) {}
      if (enabled) { retryMs = 1500; dirty = false; sync(); Sfx.pop(); }
      else { closeSocket(); members = []; if (hooks.onMembers) hooks.onMembers([]); Sfx.tone(360, 0.1, 'sine', 0.12, 0, 220); }
      renderPill();
    });
    document.body.appendChild(pill);
    if (group && !pauseOverlay) {
      pauseOverlay = document.createElement('div');
      pauseOverlay.className = 'multi-pause-overlay';
      pauseOverlay.hidden = true;
      pauseOverlay.setAttribute('role', 'dialog');
      pauseOverlay.setAttribute('aria-modal', 'true');
      pauseOverlay.innerHTML = '<div class="icon">⏸️</div><div class="title">おやすみちゅう</div><div class="sub">ちょっと まってね</div>';
      const resume = document.createElement('button');
      resume.className = 'resume';
      resume.textContent = '▶ さいかいする';
      resume.hidden = !isCtrl;
      resume.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (paused) togglePause(); });
      pauseOverlay.appendChild(resume);
      document.body.appendChild(pauseOverlay);
    }
    if (group && isCtrl && !pauseBtn) {
      pauseBtn = document.createElement('button');
      pauseBtn.className = 'multi-pause-btn';
      pauseBtn.hidden = false;
      pauseBtn.setAttribute('aria-label', '全員を一時停止・再開');
      pauseBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); togglePause(); });
      document.body.appendChild(pauseBtn);
    }
    renderPause();
  }

  function closeSocket() {
    Mirror.prune(new Set());
    clearTimeout(retryTm); retryTm = 0;
    clearInterval(pingIv); pingIv = 0;
    clearTimeout(pongTm); pongTm = 0;
    clearTimeout(connTm); connTm = 0;
    clearTimeout(screenTm); screenTm = 0;
    knownHerePeers = ''; lastScreenSig = ''; peerScreens.clear();
    if (asked) { dirty = true; asked = null; } // へんじの ない いどうは、つなぎなおしてから もういちど つたえる
    if (ws) { try { ws.onclose = ws.onerror = ws.onmessage = ws.onopen = null; ws.close(); } catch (e) {} ws = null; }
    peersN = 1;
  }
  function sendPing(timeoutMs = 6000) {
    if (!isOpen()) return;
    raw({ t: 'ping' });
    clearTimeout(pongTm);
    pongTm = setTimeout(() => {
      // ゾンビせつぞく（スリープ・きりかえで へんじが こない）を すぐ つなぎなおす
      closeSocket(); connectedRoom = ''; members = [];
      if (hooks.onMembers) hooks.onMembers([]);
      renderPill(); retryMs = 1500; sync();
    }, timeoutMs);
  }

  let connectedRoom = '';
  // いまの じょうたいに あわせて つなぐ / きる / つなぎなおす
  function sync() {
    if (!wanted()) { if (ws) { closeSocket(); connectedRoom = ''; } renderPill(); return; }
    const want = roomName();
    if (ws && connectedRoom === want) { renderPill(); return; }
    connect(want);
  }

  function connect(room) {
    closeSocket();
    connectedRoom = room;
    try { ws = new WebSocket(`${wsBase()}/ws/${encodeURIComponent(room)}`); }
    catch (e) { scheduleRetry(); return; }
    // せつぞくちゅう（CONNECTING）のまま 固まった ときの ウォッチドッグ
    connTm = setTimeout(() => {
      if (ws && ws.readyState === WebSocket.CONNECTING) {
        closeSocket(); connectedRoom = ''; renderPill(); scheduleRetry();
      }
    }, 8000);
    renderPill();

    ws.onopen = () => {
      clearTimeout(connTm); connTm = 0;
      retryMs = 1500;
      renderPill();
      pingIv = setInterval(() => sendPing(6000), 20000);
    };
    ws.onmessage = (ev) => {
      clearTimeout(pongTm); pongTm = 0;
      let msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'hello') {
        myId = String(msg.id || ''); myAvatar = safeAvatar(msg.avatar); myHue = msg.hue ?? 200;
        peersN = msg.n || 1;
        members = Array.isArray(msg.members) ? msg.members : [];
        roleKey = ''; lastN = Number.isInteger(msg.pn) ? msg.pn : 0;
        if (group) setPaused(!!msg.paused);
        if (group) {
          const place = typeof msg.place === 'string' ? msg.place : null;
          const others = members.filter(m => m.id !== myId);
          // サーバーに のこった ふるい place に だれも いない ときは、かってに べつの ページへ とばない！
          const placeActive = place !== null && (place === '' ? others.length > 0 : others.some(m => m.p === place));
          if (placeActive && typeof msg.pko === 'string') { ko = msg.pko; koP = place; } else { ko = ''; koP = null; }
          if (dirty || !placeActive || place === here) {
            // じぶんが うごいていた / place に だれも いない / おなじ ところ → いまの ばしょを つたえる
            const healStale = !dirty && place !== null && !placeActive && place !== here && others.length === 0;
            if (dirty || healStale) ask(); else raw({ t: 'at', p: here });
          } else {
            // みんなが いる ところへ いく（シェルが うごかして、あとで setHere → at が おくられる）
            raw({ t: 'at', p: here });
            if (hooks.onGo) hooks.onGo(place, { av: msg.pav, hu: msg.phu, s: msg.ps, n: msg.pn, w: msg.pw, fromHello: 1 });
          }
          dirty = false;
        } else {
          raw({ t: 'at', p: here });
        }
        if (hooks.onMembers) hooks.onMembers(members.filter(m => m.id !== myId));
        renderPill();
        checkHerePeersChanged();
      } else if (msg.t === 'peers') {
        if (typeof msg.n === 'number') peersN = msg.n;
        if (Array.isArray(msg.members)) {
          members = msg.members;
          if (hooks.onMembers) hooks.onMembers(members.filter(m => m.id !== myId));
        }
        renderPill();
        checkHerePeersChanged();
      } else if (msg.t === 'pong') {
        if (typeof msg.n === 'number') peersN = msg.n;
        renderPill();
      } else if (msg.t === 'state') {
        if (msg.p !== here) return;
        // サーバーが「子は だれか」を おくって こない 入りかた（リンクで ちょくせつ ひらいた・みんな きれて つなぎなおした）:
        // じぶんが 入った ときに まだ だれも いなければ じぶんが 子、ひとり いれば その人が 子（サーバーの place と おなじ）
        if (group && koP !== here) {
          const there = members.filter(m => m.id !== myId && m.p === here);
          if (there.length < 2) { ko = there.length ? there[0].id : myId; koP = here; renderPill(); }
        }
        const s = JSON.stringify(msg.s || {});
        if (frame) frame.port.state(s); else pendingState = s;
      } else if (msg.t === 'go') {
        if (group && typeof msg.p === 'string' && !refused(msg)) {
          if (typeof msg.from === 'string') { ko = typeof msg.ko === 'string' ? msg.ko : msg.from; koP = msg.p; }
          if (hooks.onGo) hooks.onGo(msg.p, msg);
          renderPill();
        }
      } else if (msg.t === 'role') {
        if (typeof msg.ko === 'string' && typeof msg.p === 'string') { ko = msg.ko; koP = msg.p; renderPill(); }
      } else if (msg.t === 'start') {
        if (group && hooks.onStart) hooks.onStart(msg.n);
      } else if (msg.t === 'pause') {
        if (group) setPaused(!!msg.v);
      } else if (msg.t === 'act') {
        if (msg.a === 'g' && msg.i === -9 && Array.isArray(msg.m)) { logPeerScreen(msg); return; }
        if (msg.a === 'g' && msg.i === -8) { sendScreenInfo(true); sendErrors(); return; }
        if (msg.a === 'g' && msg.i === -7 && Array.isArray(msg.m)) { logPeerError(msg); return; }
        if (here === '') { if (hooks.onMenuAct) hooks.onMenuAct(msg); }
        else if (msg.a === 'in') Mirror.receive(msg);
        else if (frame) { if (!frame.duo || playing(msg.from)) frame.port.act(ev.data); } // 2人せんようで はいれない 人の ぶんは わたさない
        else if (hooks.onPageAct) hooks.onPageAct(msg); // シェルでは ない ページ（ためしの ゆうえんち など）が じぶんで うけとる
      }
    };
    ws.onclose = () => { closeSocket(); members = []; if (hooks.onMembers) hooks.onMembers([]); renderPill(); scheduleRetry(); };
    ws.onerror = () => { try { ws && ws.close(); } catch (e) {} };
  }

  function scheduleRetry() {
    if (!wanted()) return;
    clearTimeout(retryTm);
    retryTm = setTimeout(() => { connectedRoom = ''; sync(); }, retryMs);
    retryMs = Math.min(15000, Math.round(retryMs * 1.6));
  }

  // シェルが ページを かえた とき。announce = じぶんで えらんだ（みんなを つれていく）
  let hereSeed = 0;
  function setHere(p, announce, s) {
    if (p !== here) { frame = null; pendingState = null; Mirror.reset(); }
    here = p;
    hereSeed = s || 0;
    renderPill();
    if (group) {
      if (!announce) asked = null;
      if (isOpen()) { if (announce) ask(); else raw({ t: 'at', p }); }
      else if (announce && enabled) dirty = true;
      knownHerePeers = '';
      scheduleScreenInfo(true, 250);
    }
    sync();
  }

  // ページの Multi.join から
  function attach(win, key, port, opts) {
    if (!win || win.parent !== window) return;
    frame = { win, key: String(key).toLowerCase().replace(/[^a-z0-9]/g, ''), port, duo: !!(opts && opts.duo), max: (opts && opts.max) || 0 };
    roleKey = '';
    if (pendingState !== null) { const s = pendingState; pendingState = null; port.state(s); }
    sync();
  }

  function send(data) {
    if (!enabled || !isOpen() || !data) return;
    const out = { t: 'act', a: data.a };
    for (const key of ['x', 'y', 'x2', 'y2', 'h']) {
      if (typeof data[key] === 'number' && Number.isFinite(data[key])) out[key] = Math.round(data[key] * 1000) / 1000;
    }
    if (typeof data.i === 'number') out.i = Math.round(data.i);
    if (typeof data.s === 'number' && Number.isFinite(data.s)) out.s = Math.abs(Math.trunc(data.s)) % 2147483647;
    if (typeof data.k === 'number' && Number.isFinite(data.k)) out.k = Math.abs(Math.trunc(data.k)) % 2147483647;
    if (typeof data.e === 'string') out.e = data.e;
    if (typeof data.p === 'string') out.p = data.p;
    if (data.m && typeof data.m === 'object') out.m = data.m;
    try { ws.send(JSON.stringify(out)); } catch (e) {}
  }

  // ================= みんなの ゆびを うつす（ぜんぶの ページ きょうつうの マルチ） =================
  // グループ部屋で、ボタンの ページが じぶんで Multi.join して いない とき（＝ せんようの 同期が ない ページ）は、
  // ゆびの うごき（おす・うごかす・はなす）を そのまま なかまへ おくり、なかまの がめんでは おなじ ところに
  // 「にせの ゆび」の PointerEvent を ながす。ページの つくりは かえなくて よい。
  //   ・いち: ゆびを おいた ようそ（ボタンなど）が どちらの がめんにも あれば、その ようその なかの おなじ ところ。
  //           なければ がめんの わりあい（x / はば, y / たかさ）。うごかす ときは おいた ところからの ずれ。
  //   ・ページの らんすうは シェルが そろえる（おなじ たねで Math.random を はじめる）ので、めいろ などの はいちも おなじ。
  const Mirror = (() => {
    const SYN = 9000;                    // にせの ゆびの pointerId（ほんものと かぶらない）
    const SKIP = '.back, .vol, .update-toast, .multi-pill';
    const TRANSIENT = '.multi-peer-fx, .multi-peer-ring, .multi-ghost, .multi-swap, .pop-text, .update-toast';
    // 2台で ずれない よう、一時的な エフェクト要素をのぞいた DOM リストで インデックスを そろえる
    const stableEls = () => doc && doc.body ? [...doc.body.getElementsByTagName('*')].filter(e => !(e.closest && e.closest(TRANSIENT))) : [];
    let win = null, doc = null;
    const mine = new Map();              // じぶんの pointerId → { slot, pts, tm }
    const theirs = new Map();            // 'なかまid:slot' → いまの ゆび { target, pid, sx, sy, rx, ry, ghost }
    const lanes = new Map();             // 'なかまid:slot' → { q, busy }（つぎの ゆびは まえの ゆびを ながし おわってから）
    const peerNo = new Map();
    const tagCode = (el) => { let h = 0; for (const c of el.tagName) h = (h * 31 + c.charCodeAt(0)) % 359; return h; };
    // つかえる とき: グループ部屋で つながっていて、ボタンの ページを ひらいていて、その ページに せんようの 同期が ない
    const active = () => group && enabled && isOpen() && !!win && !frame && here !== '';
    const r3 = (v) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000;

    function attach(w) {
      reset();
      win = w; doc = w.document;
      w.addEventListener('pointerdown', onDown, true);
      w.addEventListener('pointermove', onMove, true);
      w.addEventListener('pointerup', (e) => onEnd(e, 2), true);
      w.addEventListener('pointercancel', (e) => onEnd(e, 3), true);
    }
    function reset() {
      for (const st of mine.values()) clearTimeout(st.tm);
      for (const st of theirs.values()) if (st.ghost) st.ghost.remove();
      mine.clear(); theirs.clear(); lanes.clear();
      win = null; doc = null;
    }
    // 切断で pointerup が来ないときも、押しっぱなしの指を離す。
    function prune(ids) {
      for (const [key, st] of theirs) {
        if (ids.has(key.split(':')[0])) continue;
        theirs.delete(key);
        push(key, st, 'pointercancel', st.rx, st.ry);
      }
    }

    // ---- じぶんの ゆび → なかまへ ----
    function onDown(e) {
      if (!e.isTrusted || !active()) return;
      if (e.target && e.target.closest && e.target.closest(SKIP)) return;
      const used = new Set([...mine.values()].map(v => v.slot));
      let slot = 0; while (used.has(slot)) slot++;
      if (slot > 3) return;
      const W = win.innerWidth, H = win.innerHeight;
      const data = { a: 'in', i: slot * 4, x: r3(e.clientX / W), y: r3(e.clientY / H) };
      const el = e.target;
      // うごく もの を つかんだ ときは「なんばんの もの か」を おくる（ページが iroGrab で おしえて くれる とき）
      let k = null, kp = null;
      try { const G = win.IroGrab; if (G) { k = G.pick(e.clientX, e.clientY); if (k !== null) kp = G.where(k); } } catch (err) { k = null; }
      if (k !== null && kp) {
        data.k = k; data.x2 = r3(kp[0] / W); data.y2 = r3(kp[1] / H);
      } else if (el && el.nodeType === 1 && doc.body) {
        const idx = stableEls().indexOf(el);
        const r = el.getBoundingClientRect();
        if (idx >= 0 && r.width > 0 && r.height > 0) {
          data.s = idx; data.h = tagCode(el);
          data.x2 = r3((e.clientX - r.left) / r.width); data.y2 = r3((e.clientY - r.top) / r.height);
        }
      }
      send(data);
      mine.set(e.pointerId, { slot, pts: [], tm: 0 });
    }
    function flush(st) {
      clearTimeout(st.tm); st.tm = 0;
      if (!st.pts.length) return;
      let pts = st.pts; st.pts = [];
      if (pts.length > 16) { const k = pts.length / 16; pts = Array.from({ length: 16 }, (_, i) => pts[Math.min(pts.length - 1, Math.round((i + 1) * k) - 1)]); }
      send({ a: 'in', i: st.slot * 4 + 1, m: pts });
    }
    function onMove(e) {
      const st = mine.get(e.pointerId);
      if (!st || !e.isTrusted) return;
      if (!active()) { mine.delete(e.pointerId); return; }
      st.pts.push([r3(e.clientX / win.innerWidth), r3(e.clientY / win.innerHeight)]);
      if (!st.tm) st.tm = setTimeout(() => flush(st), 150);
    }
    function onEnd(e, type) {
      const st = mine.get(e.pointerId);
      if (!st || !e.isTrusted) return;
      mine.delete(e.pointerId);
      if (!active()) return;
      flush(st);
      send({ a: 'in', i: st.slot * 4 + type, x: r3(e.clientX / win.innerWidth), y: r3(e.clientY / win.innerHeight) });
    }

    // ---- なかまの ゆび → じぶんの がめんへ ----
    function fire(st, type, x, y) {
      if (!win) return;
      const end = type === 'pointerup' || type === 'pointercancel';
      let ev;
      try {
        ev = new win.PointerEvent(type, {
          bubbles: true, cancelable: true, composed: true, view: win,
          clientX: x, clientY: y, screenX: x, screenY: y,
          pointerId: st.pid, pointerType: 'touch', isPrimary: st.slot === 0,
          button: type === 'pointermove' ? -1 : 0, buttons: end ? 0 : 1, pressure: end ? 0 : 0.5, width: 22, height: 22,
        });
      } catch (err) { return; }
      // タッチと おなじく、うごかす・はなすは おいた ようそへ（きえていたら ドキュメントへ）
      const t = st.target && st.target.isConnected ? st.target : doc;
      try { t.dispatchEvent(ev); } catch (err) { console.error(err); }
      if (st.ghost) {
        st.ghost.style.left = x + 'px'; st.ghost.style.top = y + 'px';
        if (end) { const g = st.ghost; st.ghost = null; g.classList.add('bye'); setTimeout(() => g.remove(), 320); }
      }
    }
    // うごきは すこしずつ ながす（いっぺんに ながすと はやさが 0 に なる ページが ある）
    function push(key, st, type, x, y) {
      let ln = lanes.get(key);
      if (!ln) { ln = { q: [], busy: false }; lanes.set(key, ln); }
      ln.q.push([st, type, x, y]);
      if (ln.busy) return;
      const step = () => {
        if (lanes.get(key) !== ln) return; // ページが かわった
        const it = ln.q.shift();
        if (!it) { ln.busy = false; return; }
        fire(it[0], it[1], it[2], it[3]);
        setTimeout(step, it[1] === 'pointermove' ? 16 : 0);
      };
      ln.busy = true; step();
    }
    // ページの けっか（iroSay）: i は 64〜79。ゆびと おなじ みちで おくるので、じゅんばんが いれかわらない
    function say(w, n, k, s) {
      if (!active() || w !== win) return;
      send({ a: 'in', i: 64 + (n & 15), k: Math.max(0, k | 0), s: Math.max(0, s | 0) });
    }
    function receive(msg) {
      if (!win || frame || !doc || !doc.body) return;
      if (typeof msg.i !== 'number') return;
      if (msg.i >= 64) {
        if (msg.i < 80 && typeof win.IroHear === 'function') { try { win.IroHear(msg.i - 64, msg.k ?? 0, msg.s ?? 0); } catch (err) { console.error(err); } }
        return;
      }
      const type = msg.i & 3, slot = msg.i >> 2, key = msg.from + ':' + slot;
      const W = win.innerWidth, H = win.innerHeight;
      if (type === 0) {
        const old = theirs.get(key);
        if (old) { theirs.delete(key); push(key, old, 'pointercancel', old.rx, old.ry); }
        let cx = (msg.x ?? 0.5) * W, cy = (msg.y ?? 0.5) * H, target = null;
        if (typeof msg.k === 'number') {
          // なかまが つかんだ もの が、じぶんの がめんで いま いる ところ を おす（画面はばがちがっても はずさない よう ずれを おさえる）
          let p = null;
          try { p = win.IroGrab ? win.IroGrab.where(msg.k) : null; } catch (err) {}
          if (p) {
            const S = Math.min(W, H);
            const dx = Math.max(-14, Math.min(14, ((msg.x ?? 0.5) - (msg.x2 ?? 0.5)) * S));
            const dy = Math.max(-14, Math.min(14, ((msg.y ?? 0.5) - (msg.y2 ?? 0.5)) * S));
            cx = p[0] + dx; cy = p[1] + dy;
            target = doc.elementFromPoint(Math.max(0, Math.min(W - 1, cx)), Math.max(0, Math.min(H - 1, cy)));
          }
        } else if (typeof msg.s === 'number') {
          const el = stableEls()[msg.s];
          if (el && tagCode(el) === msg.h) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.height > 0) {
              const px = r.left + (msg.x2 ?? 0.5) * r.width, py = r.top + (msg.y2 ?? 0.5) * r.height;
              const hit = doc.elementFromPoint(px, py);
              if (hit && (hit === el || el.contains(hit))) { cx = px; cy = py; target = hit; }
            }
          }
        }
        if (!target) target = doc.elementFromPoint(cx, cy);
        if (!target || (target.closest && target.closest(SKIP))) return;
        if (!peerNo.has(msg.from)) peerNo.set(msg.from, peerNo.size % 200);
        const st = { target, slot, pid: SYN + peerNo.get(msg.from) * 4 + slot, sx: msg.x ?? 0.5, sy: msg.y ?? 0.5, rx: cx, ry: cy, ghost: null };
        theirs.set(key, st);
        showPeerIn(win, msg, cx, cy);
        const g = doc.createElement('div');
        g.className = 'multi-ghost'; g.textContent = safeAvatar(msg.av);
        g.style.setProperty('--c', `hsl(${msg.hu ?? 200}, 95%, 65%)`);
        doc.body.appendChild(g); st.ghost = g;
        g.style.left = cx + 'px'; g.style.top = cy + 'px';
        push(key, st, 'pointerdown', cx, cy);
        return;
      }
      const st = theirs.get(key);
      if (!st) return;
      const at = (x, y) => [st.rx + ((x ?? st.sx) - st.sx) * W, st.ry + ((y ?? st.sy) - st.sy) * H];
      if (type === 1) {
        if (!Array.isArray(msg.m)) return;
        for (const p of msg.m) if (Array.isArray(p)) push(key, st, 'pointermove', ...at(p[0], p[1]));
      } else {
        theirs.delete(key);
        push(key, st, type === 2 ? 'pointerup' : 'pointercancel', ...at(msg.x, msg.y));
      }
    }
    return { attach, reset, receive, say, prune };
  })();

  function wakeReconnect() {
    if (document.hidden) return;
    clearTimeout(hideTm);
    destroyed = false;
    if (!wanted()) return;
    if (isOpen()) { sendPing(4000); return; }
    // きれていた / せつぞくまち が ながびいていた ら すぐ つなぎなおす
    retryMs = 1500;
    if (!ws || ws.readyState !== WebSocket.CONNECTING) { connectedRoom = ''; sync(); }
  }
  function suspend() {
    clearTimeout(hideTm);
    destroyed = true;
    closeSocket();
    connectedRoom = '';
    members = [];
    if (hooks.onMembers) hooks.onMembers([]);
    renderPill();
  }
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', () => { wakeReconnect(); });
  document.addEventListener('visibilitychange', () => {
    clearTimeout(hideTm);
    if (!document.hidden) wakeReconnect();
    else hideTm = setTimeout(() => { if (document.hidden) suspend(); }, 8000);
  });
  window.addEventListener('online', () => { wakeReconnect(); });

  function init(h) {
    hooks = h || {};
    if (document.body) ensurePill(); else window.addEventListener('DOMContentLoaded', ensurePill);
    sync();
  }

  return {
    // シェル（index.html）むけ
    init, setHere, attach,
    mirror(win) { if (win && win.parent === window) Mirror.attach(win); }, // ボタンの ページの common.js から
    say(win, n, k, s) { Mirror.say(win, n, k, s); },                     // ボタンの ページの けっか（iroSay）
    faces(win, l) { if (win && win.parent === window && Array.isArray(l) && l.length) { pageFaces = { p: here, l: l.map(e => String(e).slice(0, 8)) }; renderPill(); } },
    reportError,                                                          // ページの エラーを なかまの コンソールへ
    relay(win, data) { if (frame && frame.win === win) send(data); }, // ページから（まびきは ページ側で すんでいる）
    swapRole(win) { if (frame && frame.win === win && frame.duo && group) raw({ t: 'role' }); }, // ゲームの ページの いれかえボタン
    send(data, minGapMs = 60) { if (data && ok(data.a || '_', minGapMs)) send(data); },
    get group() { return group; },
    get paused() { return paused; },
    get connected() { return isOpen(); },
    get myId() { return myId; },
    get myAvatar() { return myAvatar; },
    get myHue() { return myHue; },
    // いどうさきの じゅんびが できた（グループ部屋で みんなで そろって ひらく ため）
    ready(n) { if (group && Number.isInteger(n)) raw({ t: 'ready', n }); },
    get enabled() { return enabled; },
    get peersHere() { return peersHere(); },
    // ページ むけと おなじ もの
    join() {}, duo() {}, role: 'solo', showPeer, seed, rng,
    get peers() { return peersHere(); },
  };
})();
