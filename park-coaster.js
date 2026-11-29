// いろいろボタン: ゆうえんち の でっかい ジェットコースター
// だれかが のると、のりばから レールが のびて ゆうえんち ぜんたいを まわる コースに なる。
// のぼりざか（カタカタ・ドキドキ）→ てっぺんで ちょっと とまる → ひゅーっと おちる → ゲートを くぐる →
// ぐるぐる らせん → ぴょんぴょん こやま（ふわっ）→ おしろの うえ → のりばに もどって 🎉
// レールも ジェットコースターの うごきも、どの きかいでも おなじ ばしょ・おなじ じかんの ながれで きまる
// （のった ことは いままでの のりもの と おなじ つうしんで つたわる）
window.ParkCoaster = (() => {
  function build(ctx, opt) {
    const { world, place, tone, board, dismount, canBoard, setRidePos } = ctx;
    const { platX, platY, cars } = opt;
    const D = ctx.dims();
    const LZ = D.zones.left;
    const HM = 2.4;          // いちばん たかい ところの たかさ（がめんの うえに ずらす ぶん）
    const GAP = 0.86;        // シャリョウの あいだ
    const BOARD_MS = 4000, BOARD_MORE = 2500, BOARD_MAX = 8000, GROW_MS = 1600, SHRINK_MS = 1400, DWELL = 0.9;

    // ---- コースの とおりみち（x, y, たかさ 0〜1, しるし） ----
    const pl1 = D.plazas[1] || D.plazas[0], pl2 = D.plazas[2] || pl1;
    const P = [
      [platX, platY, 0.05, 'st'],
      [platX, platY - 2.5, 0.12],
      [platX - 0.8, LZ.y + 18, 0.5],
      [platX - 1.2, LZ.y + 14, 0.86],
      [platX - 1.2, LZ.y + 11.4, 1.0, 'crest'],
      [LZ.x + 2.2, LZ.y + 6.6, 0.24],
      [LZ.x + 2.6, LZ.y + 2.0, 0.1],
      [LZ.x + 5.6, D.GATE - 1.5, 0.5],
      [D.BX - 6, 2.0, 0.34],
      [D.BX - 1.4, 2.55, 0.1, 'gate'],
      [D.BX + 1.8, 5.0, 0.32],
      [D.BX + 0.4, pl1[1] - 3.2, 0.55],
    ];
    // ぐるぐる らせん（ひろばの うえを 1しゅう しながら おりる）
    for (let k = 0; k <= 8; k++) {
      const a = -Math.PI / 2 + (k / 8) * Math.PI * 2;
      P.push([pl1[0] + Math.cos(a) * 1.7, pl1[1] + Math.sin(a) * 1.7, 0.5 - k * 0.04, 'helix']);
    }
    P.push(
      [D.BX + 3.5, pl1[1] + 2.5, 0.2],
      [D.XR, pl2[1], 0.3],
      [D.XR + 0.3, (pl2[1] + D.GATE) / 2, 0.55],
      [D.XR + 0.8, D.GATE + 1.2, 0.8],
      [D.W - 2.0, D.GATE + 0.2, 0.84],
      [D.W - 1.3, D.GATE + 4, 0.3],
      [D.W - 1.3, D.H * 0.4, 0.12],
      [D.W - 1.3, D.H * 0.52, 0.55, 'hill'],
      [D.W - 1.3, D.H * 0.64, 0.12],
      [D.W - 1.3, D.H * 0.76, 0.5, 'hill'],
      [D.W - 2.0, D.H - 3.0, 0.1],
      [D.BX + 5, D.H - 1.6, 0.2],
      [D.BX, D.H - 3.2, 0.62, 'hill'],
      [D.BX - 5, D.H - 1.6, 0.15],
      [D.XL, D.H - 4.5, 0.3],
      [D.XL, platY + 3.5, 0.24],
      [platX + 2.5, platY + 1.3, 0.08],
    );

    // ---- なめらかな せん に して、おなじ はば（0.05）ごとに てんを とる ----
    const dense = [];
    const n = P.length;
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      for (let k = 0; k < 24; k++) {
        const t = k / 24, t2 = t * t, t3 = t2 * t;
        const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        dense.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), Math.max(0.03, Math.min(1, cr(p0[2], p1[2], p2[2], p3[2]))), p1[3] || '']);
      }
    }
    const DS = 0.05;
    const X = [], Y = [], Hh = [], TAG = [];
    {
      let acc = 0, want = 0;
      for (let i = 0; i < dense.length; i++) {
        const a = dense[i], b = dense[(i + 1) % dense.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        while (want <= acc + len) {
          const f = len ? (want - acc) / len : 0;
          X.push(a[0] + (b[0] - a[0]) * f); Y.push(a[1] + (b[1] - a[1]) * f); Hh.push(a[2] + (b[2] - a[2]) * f); TAG.push(a[3]);
          want += DS;
        }
        acc += len;
      }
    }
    const N = X.length, L = N * DS;
    const at = (s) => { // s（ながさ）→ いち
      s = ((s % L) + L) % L;
      const i = Math.floor(s / DS), f = s / DS - i, j = (i + 1) % N;
      return [X[i] + (X[j] - X[i]) * f, Y[i] + (Y[j] - Y[i]) * f, Hh[i] + (Hh[j] - Hh[i]) * f, i];
    };
    // てっぺん（のぼりざかの おわり）
    let iC = 0;
    for (let i = 0; i < N * 0.4; i++) if (Hh[i] > Hh[iC]) iC = i;
    const sC = iC * DS;

    // ---- はやさ と じかん（どの きかいでも おなじ ひょう） ----
    const speed = (s, h) => {
      if (s < sC) return Math.min(3.3, 0.8 + s * 0.55);                // のぼりざか: カタカタ
      let v = Math.sqrt(1.44 + 186 * Math.max(0, 1 - h)) * (1 - 0.3 * (s - sC) / (L - sC));
      v = Math.max(v, 2.2);
      return Math.min(v, 1.0 + (L - s) * 1.3);                          // さいごは ブレーキ
    };
    const T = new Float64Array(N + 1), V = new Float32Array(N);
    let tDrop = 0;
    for (let i = 0; i < N; i++) {
      V[i] = speed(i * DS, Hh[i]);
      if (i === iC) { tDrop = T[i] + DWELL; T[i + 1] = T[i] + DWELL + DS / V[i]; }
      else T[i + 1] = T[i] + DS / V[i];
    }
    const TOTAL = T[N];
    const sAt = (t) => { // じかん → s
      if (t <= 0) return 0;
      if (t >= TOTAL) return L;
      let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
      if (lo === iC && t < tDrop) return lo * DS; // てっぺんで まつ
      const t0 = lo === iC ? tDrop : T[lo];
      return (lo + Math.min(1, (t - t0) / (T[lo + 1] - t0))) * DS;
    };
    // ふわっと する こやま（てっぺんの あとの やま）・ゲート・らせん の ばしょ
    const airS = [];
    for (let i = iC + 40; i < N - 40; i++) if (Hh[i] > 0.3 && Hh[i] >= Hh[i - 1] && Hh[i] > Hh[i + 1] && Hh[i] >= Hh[i - 20] && Hh[i] >= Hh[i + 20]) airS.push(i * DS);
    const gateS = TAG.indexOf('gate') * DS;

    // ---- レールを かく（じめんの かげ と、そらの レール） ----
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, cls, parent) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute('class', cls); if (parent) parent.appendChild(e); return e; };
    const gsvg = mk('svg', 'bigc-ground'), ssvg = mk('svg', 'bigc-sky');
    for (const sv of [gsvg, ssvg]) { sv.setAttribute('viewBox', `0 0 ${D.W} ${D.H}`); sv.setAttribute('preserveAspectRatio', 'none'); world.appendChild(sv); }
    const gShadow = mk('polyline', 'bc-shadow', gsvg);
    const pillarG = mk('g', 'bc-pillars', ssvg);
    const rUnder = mk('polyline', 'bc-under', ssvg), rRail = mk('polyline', 'bc-rail', ssvg), rTie = mk('polyline', 'bc-tie', ssvg);
    const STEP = 4; // 0.2 ごとに かく
    const pts = [], gpts = [];
    for (let i = 0; i < N; i += STEP) { pts.push(`${X[i].toFixed(2)},${(Y[i] - Hh[i] * HM).toFixed(2)}`); gpts.push(`${X[i].toFixed(2)},${Y[i].toFixed(2)}`); }
    pts.push(pts[0]); gpts.push(gpts[0]);
    const pillars = [];
    for (let s = 0.7; s < L; s += 1.5) {
      const [x, y, h, i] = at(s);
      if (h < 0.14) continue;
      const ln = mk('line', '', pillarG);
      ln.setAttribute('x1', x.toFixed(2)); ln.setAttribute('y1', y.toFixed(2));
      ln.setAttribute('x2', x.toFixed(2)); ln.setAttribute('y2', (y - h * HM).toFixed(2));
      pillars.push({ ln, i });
    }
    let shownK = -1;
    function reveal(f) { // f: 0〜1（のりばから どこまで レールが のびたか）
      const k = Math.round(Math.max(0, Math.min(1, f)) * pts.length);
      if (k === shownK) return;
      shownK = k;
      const a = pts.slice(0, k).join(' '), g = gpts.slice(0, k).join(' ');
      for (const pl of [rUnder, rRail, rTie]) pl.setAttribute('points', a);
      gShadow.setAttribute('points', g);
      const lim = (k / pts.length) * N;
      for (const p of pillars) p.ln.style.display = p.i < lim ? '' : 'none';
      gsvg.style.display = ssvg.style.display = k ? '' : 'none';
    }
    reveal(0);

    const speedEl = document.createElement('div'); speedEl.className = 'bc-speed'; (world.parentElement || document.body).appendChild(speedEl);
    const shadows = cars.map(() => { const e = document.createElement('i'); e.className = 'bc-carshadow'; e.hidden = true; world.appendChild(e); return e; });
    function resize(U) {
      for (const sv of [gsvg, ssvg]) { sv.style.width = (D.W * U).toFixed(1) + 'px'; sv.style.height = (D.H * U).toFixed(1) + 'px'; }
    }

    // ---- シャリョウ を おく ----
    let headPos = [platX, platY, 0];
    function placeTrain(s) {
      cars.forEach((car, i) => {
        const [x, y, h] = at(s - i * GAP);
        const [nx, ny, nh] = at(s - i * GAP + 0.12);
        const ye = y - h * HM, nye = ny - nh * HM;
        const deg = Math.atan2(nye - ye, nx - x) * 180 / Math.PI;
        car.x = x; car.y = ye; car.h = h;
        place(car.el, x, ye);
        car.el.style.transform = `translate(-50%,-50%) rotate(${deg.toFixed(1)}deg) scale(${(1 + h * 0.32).toFixed(3)})`;
        car.el.style.zIndex = String(3050 + i);
        const sh = shadows[i];
        sh.hidden = false; place(sh, x, y);
        sh.style.opacity = (0.35 - h * 0.2).toFixed(2); sh.style.scale = (1 - h * 0.35).toFixed(2);
        if (i === 0) headPos = [x, ye, h];
      });
    }

    // ---- うごき ----
    let state = 'idle', tB = 0, tLast = 0, nLast = 0, tR = 0, tX = 0, lastBell = -1, lastS = 0, fx = {};
    let shakeAmt = 0, fastNow = 0;
    const riders = (all) => all.filter(c => c.ride && c.ride.id === 3);
    const voice = (rs) => rs.find(c => c === ctx.me()) || rs[0]; // おとの もと（じぶんが のっていれば じぶん）
    function pop(em, x, y, cls = 'bc-pop') {
      const e = document.createElement('i');
      e.className = cls; e.textContent = em; place(e, x, y); world.appendChild(e);
      setTimeout(() => e.remove(), 900);
    }
    function setCls(c, cls, on) { c.el.classList.toggle(cls, on); }
    function sweat(c, on) {
      const b = c.el.querySelector('b');
      let s = b && b.querySelector('.bc-sweat');
      if (on && !s && b) { s = document.createElement('i'); s.className = 'bc-sweat'; s.textContent = '💦'; b.appendChild(s); }
      else if (!on && s) s.remove();
    }
    function clearFx(c) { for (const k of ['doki', 'wee', 'cair', 'spin']) setCls(c, k, false); sweat(c, false); }

    function tryBoard(all, now) {
      const me = ctx.me();
      if (me && canBoard(me, now) && Math.hypot(me.x - platX, me.y - platY) < 1.65) {
        const used = new Set(riders(all).map(c => c.ride.slot));
        const slot = [0, 1, 2].find(s => !used.has(s));
        if (slot === undefined) return;
        board(me, 3, slot, true);
        [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(me, f, 0.18, 'triangle', 0.16), i * 75));
      }
    }

    // かえりみち: true = この あいだは でっかい コースが うごかしている（8のじ は おやすみ）
    function tick(all, now) {
      const rs = riders(all);
      const me = ctx.me();
      if (state === 'idle') {
        if (!rs.length) return false;
        state = 'board'; tB = now; lastBell = -1; tLast = now; nLast = rs.length;
      }
      if (state === 'retract') {
        const f = 1 - (now - tX) / SHRINK_MS;
        if (rs.length) { state = 'board'; tB = now - Math.max(0, f) * GROW_MS; lastBell = -1; tLast = now; nLast = rs.length; }
        else if (f <= 0) { state = 'idle'; reveal(0); for (const s of shadows) s.hidden = true; return false; }
        else { reveal(f); placeTrain(0); tryBoard(all, now); return true; }
      }
      if (state === 'board') {
        reveal((now - tB) / GROW_MS);
        placeTrain(0);
        tryBoard(all, now);
        if (!rs.length) { state = 'retract'; tX = now - (1 - Math.min(1, (now - tB) / GROW_MS)) * SHRINK_MS; return true; }
        // あとから のった ひとが いたら すこし まつ（さいだい 8びょう）
        if (rs.length > nLast) tLast = now;
        nLast = rs.length;
        const dep = Math.min(tB + BOARD_MAX, Math.max(tB + BOARD_MS, tLast + BOARD_MORE));
        // カンカン → しゅっぱつ
        const sec = Math.floor((now - tB) / 1000);
        if (sec !== lastBell && now < dep - 600) { lastBell = sec; const v = voice(rs); tone(v, 1046, 0.22, 'triangle', 0.2); setTimeout(() => tone(v, 1318, 0.25, 'triangle', 0.18), 140); }
        rs.forEach(c => { const car = cars[c.ride.slot % cars.length]; setRidePos(c, car.x, car.y + 0.24, 3060); });
        if (now >= dep) { state = 'run'; tR = now; lastS = 0; fx = { drop: false, gate: false, air: new Set(), lastClick: 0, lastBeat: 0, lastWind: 0, lastHx: 0 }; tone(voice(rs), 140, 0.15, 'square', 0.14); }
        return true;
      }
      // ---- はしっている ----
      const tt = (now - tR) / 1000;
      const s = sAt(tt);
      placeTrain(s);
      const i = Math.min(N - 1, Math.floor(s / DS));
      const v = s < L ? V[i] : 0;
      const climbing = s < sC, waiting = Math.floor(s / DS) === iC && tt < tDrop;
      const v0 = voice(rs) || me;
      for (const c of rs) {
        const car = cars[c.ride.slot % cars.length];
        setRidePos(c, car.x, car.y + 0.24, 3060);
        setCls(c, 'doki', (climbing && s > sC * 0.55) || waiting);
        sweat(c, (climbing && s > sC * 0.55) || waiting);
        setCls(c, 'wee', !climbing && !waiting && v > 7);
        setCls(c, 'spin', TAG[i] === 'helix');
      }
      if (rs.length) {
        // のぼりざか: カタカタ、てっぺん ちかく: ドキドキ
        if (climbing && now - fx.lastClick > 150) { fx.lastClick = now; tone(v0, 1500, 0.025, 'square', 0.05); }
        if (((climbing && s > sC * 0.55) || waiting) && now - fx.lastBeat > (waiting ? 430 : 560)) {
          fx.lastBeat = now;
          tone(v0, 150, 0.12, 'sine', 0.4); setTimeout(() => tone(v0, 125, 0.14, 'sine', 0.35), 130);
          pop('❤', headPos[0] + 0.5, headPos[1] - 0.6, 'bc-pop beat');
        }
        // ひゅーっ
        if (!fx.drop && tt >= tDrop) {
          fx.drop = true;
          tone(v0, 900, 0.9, 'sawtooth', 0.05, 110); tone(v0, 520, 0.8, 'sine', 0.16, 90);
          for (let k = 0; k < 3; k++) pop('💦', headPos[0] + (k - 1) * 0.4, headPos[1] - 0.5);
        }
        if (!climbing && v > 8 && now - fx.lastWind > 150) {
          fx.lastWind = now;
          const last = cars[cars.length - 1];
          pop('💨', last.x, last.y, 'bc-pop wind');
          if (Math.random() < 0.35) tone(v0, 250 + Math.random() * 200, 0.08, 'sawtooth', 0.03, 120);
        }
        // ゲートを くぐる
        if (!fx.gate && s > gateS) { fx.gate = true; for (let k = 0; k < 5; k++) pop('✨', D.BX + (k - 2) * 0.7, D.GATE - 2.4 - Math.random() * 0.6); tone(v0, 1318, 0.2, 'sine', 0.15, 1760); }
        // ふわっ
        for (const as of airS) if (!fx.air.has(as) && s > as - 0.2) {
          fx.air.add(as);
          for (const c of rs) { setCls(c, 'cair', true); setTimeout(() => setCls(c, 'cair', false), 480); }
          tone(v0, 600, 0.3, 'sine', 0.16, 1250);
        }
        if (TAG[i] === 'helix' && now - fx.lastHx > 300) { fx.lastHx = now; tone(v0, [784, 988, 1175, 988][Math.floor(now / 300) % 4], 0.14, 'triangle', 0.1); }
      }
      // がめんの ゆれ と はやさの せん（じぶんが のっている とき）
      const meIn = me && rs.includes(me);
      fastNow = meIn && !climbing && !waiting ? Math.max(0, Math.min(1, (v - 6) / 8)) : 0;
      shakeAmt = meIn && v > 9 ? (v - 9) * 0.7 : 0;
      document.documentElement.classList.toggle('coaster-fast', fastNow > 0.05);
      document.documentElement.style.setProperty('--fast', fastNow.toFixed(2));
      lastS = s;
      if (tt >= TOTAL) {
        // とうちゃく！ 🎉
        state = 'retract'; tX = now;
        document.documentElement.classList.remove('coaster-fast');
        shakeAmt = 0; fastNow = 0;
        const v1 = voice(rs) || me;
        tone(v1, 800, 0.5, 'sawtooth', 0.04, 200);
        [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => tone(v1, f, 0.2, 'triangle', 0.18), 300 + k * 110));
        for (let k = 0; k < 6; k++) pop(k % 2 ? '✨' : '🎉', platX + (k - 2.5) * 0.6, platY - 1.4 - (k % 2) * 0.4);
        rs.forEach((c, k) => {
          clearFx(c);
          const ex = platX + 2.0 + k * 0.7, ey = platY + 0.3;
          if (c === me) { dismount(me, true, now); setRidePos(me, platX + k * 0.5, platY, undefined); ctx.walk(ex, ey); }
          else { dismount(c, false, now); c.x = platX + k * 0.5; c.y = platY; c.tx = ex; c.ty = ey; }
        });
        return true;
      }
      return true;
    }

    return {
      tick, resize,
      locked: (c) => state === 'run' && !!(c && c.ride && c.ride.id === 3),
      shake: () => shakeAmt ? [(Math.random() - 0.5) * 2 * shakeAmt, (Math.random() - 0.5) * 2 * shakeAmt] : null,
      get state() { return state; },
      info: { L, TOTAL, N, sC, tDrop, airS, gateS, P, at: (s) => at(s), HM },
    };
  }
  return { build };
})();
