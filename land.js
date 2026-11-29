// ためしの おおきな ゆうえんち（POC）
// ひろい ゆうえんちに テーマの ちいきが いくつも あり、それぞれに めだまの のりものが ある。
// いどうも あそび: きしゃ（ぐるっと 1しゅう・4えき）、ロープウェイ、ボート、ジップライン、ダッシュばん、ジャンプだい。
// のりものの うごきは「いつ のったか」だけで きまるので、かぞくべやの 2台でも おなじに みえる。
(() => {
  const W = 150, H = 120;
  let U = 64;
  const view = document.getElementById('view'), world = document.getElementById('world');
  const ground = document.getElementById('ground'), spaceEl = document.getElementById('space');
  const mapEl = document.getElementById('map'), mapG = document.getElementById('mapg');
  const AVS = new Set(['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🦊', '🐧', '🐷', '🐥', '🦁', '🐨', '🧒']);
  const r2 = (v) => Math.round(v * 100) / 100;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const smooth = (t) => t * t * (3 - 2 * t);
  const snd = (f) => { try { f(); } catch (e) {} };
  const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const NS = 'http://www.w3.org/2000/svg';

  // ---- せん（Catmull-Rom で なめらかに して、ながさで すすめる） ----
  function track(pts, closed, sub = 10) {
    const n = pts.length, get = (i) => closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)];
    const xs = [], ys = [];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      for (let k = 0; k < sub; k++) {
        const t = k / sub, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        xs.push(f(p0[0], p1[0], p2[0], p3[0])); ys.push(f(p0[1], p1[1], p2[1], p3[1]));
      }
    }
    if (closed) { xs.push(xs[0]); ys.push(ys[0]); } else { const l = get(n - 1); xs.push(l[0]); ys.push(l[1]); }
    const ls = [0];
    for (let i = 1; i < xs.length; i++) ls.push(ls[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
    const L = ls[ls.length - 1];
    function at(s) {
      s = closed ? ((s % L) + L) % L : clamp(s, 0, L);
      let lo = 0, hi = ls.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ls[m] <= s) lo = m; else hi = m; }
      const t = (s - ls[lo]) / ((ls[hi] - ls[lo]) || 1);
      return [lerp(xs[lo], xs[hi], t), lerp(ys[lo], ys[hi], t), xs[hi] - xs[lo], ys[hi] - ys[lo]];
    }
    function nearS(x, y) { let b = 0, bd = 1e9; for (let i = 0; i < xs.length; i++) { const d = Math.hypot(xs[i] - x, ys[i] - y); if (d < bd) { bd = d; b = i; } } return ls[b]; }
    return { xs, ys, ls, L, at, nearS, closed };
  }
  const svgPts = (xs, ys, hf) => xs.map((x, i) => `${x.toFixed(2)},${(ys[i] - (hf ? hf(i) : 0)).toFixed(2)}`).join(' ');

  // ================= ちず（せかいの たんい = ます） =================
  const SPAWN = [75, 113.6];
  const ELL = (x, y, rx, ry) => ({ x, y, rx, ry });
  const LANDS = [ // じめんの いろ
    { k: 'pirate', ...ELL(27, 72, 21, 16), c: '#f6e2a8' },
    { k: 'candy', ...ELL(32, 101, 20, 8.6), c: '#ffd9ea' },
    { k: 'jungle', ...ELL(28, 30, 23, 20), c: '#5fb04a' },
    { k: 'snow', ...ELL(75, 26, 19, 19), c: '#eef6ff' },
    { k: 'space', ...ELL(122, 29, 22, 20), c: '#dcd3f7' },
    { k: 'ghost', ...ELL(125, 76, 19, 14), c: '#d5cbe3' },
    { k: 'harbor', ...ELL(118, 104, 22, 11), c: '#f6e2a8' },
  ];
  const LAGOON = ELL(24, 70, 12, 8);
  const SEA = ELL(134, 116, 26, 11);
  const JRING = (() => { const p = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + Math.PI / 2; p.push([28 + Math.cos(a) * 13, 30 + Math.sin(a) * 10]); } return track(p, true, 8); })();
  const JRIVER_W = 3.2;
  const MOUNT = ELL(75, 27, 15.5, 16.5);
  const PATHS = [
    [[75, 120], [75, 74]],
    [[75, 74], [58, 73], [42, 72]],
    [[75, 74], [60, 86], [46, 96], [33, 101]],
    [[75, 74], [62, 60], [50, 48], [42, 44]],
    [[42, 44], [34, 43.6], [28, 43.6]],
    [[75, 74], [75, 46]],
    [[75, 74], [92, 62], [106, 52], [113, 49]],
    [[75, 74], [95, 76], [112, 78], [124, 79]],
    [[75, 74], [90, 86], [104, 96], [112, 98]],
    [[40, 70], [42, 48]],
    [[78, 46], [100, 45], [113, 49]],
    [[124, 79], [120, 52], [113, 49]],
    [[112, 98], [122, 82]],
    [[33, 101], [36, 78], [40, 74]],
    [[9, 58], [24, 58], [40, 70]],
    [[75, 9], [75, 14]],
    [[141, 58], [131, 64], [124, 79]],
    [[141, 58], [130, 50], [113, 49]],
    [[112, 98], [118, 97.6]],
    [[75, 107.8], [88, 107.8]],
  ];
  const PLAZAS = [[75, 74, 6.5], [75, 112, 3], [40, 72, 3.4], [33, 101, 4], [42, 44, 3], [78, 46, 3.2], [113, 49, 3.4], [124, 79, 3.4], [112, 98, 3.6], [104, 94, 2.8]];
  const WIDE = new Set([0]); // おおどおり（ふとい みち）

  // きしゃ（ゆうえんちを ぐるっと 1しゅう）
  const RAIL = track([
    [75, 110], [40, 110], [12, 110], [6.6, 108.4], [5, 103], [5, 58], [5, 12], [6.6, 6.6], [12, 5], [75, 5], [138, 5], [143.4, 6.6], [145, 12], [145, 58], [145, 103], [143.4, 108.4], [138, 110], [110, 110],
  ], true, 6);
  const STATIONS = [ // じゅんばん = きしゃの すすむ じゅん
    { k: 'trainS', x: 88, y: 110, ex: 88, ey: 107.8, ox: 90.4, oy: 106.6, side: 1 },
    { k: 'trainW', x: 5, y: 58, ex: 9, ey: 58, ox: 11, oy: 60.2, side: 0 },
    { k: 'trainN', x: 75, y: 5, ex: 75, ey: 9, ox: 77.2, oy: 11, side: 1 },
    { k: 'trainE', x: 145, y: 58, ex: 141, ey: 58, ox: 139, oy: 60.2, side: 0 },
  ];
  STATIONS.forEach(s => { s.s = RAIL.nearS(s.x, s.y); });

  // ダッシュばん・ジャンプだい
  const DASH = [
    { x: 75, y: 106, dx: 0, dy: -1, len: 10 },
    { x: 75, y: 96, dx: 0, dy: -1, len: 10 },
    { x: 75, y: 62.6, dx: 0, dy: -1, len: 12 },
    { x: 84.6, y: 74.4, dx: 0.995, dy: 0.1, len: 12 },
    { x: 65.4, y: 73.6, dx: -1, dy: -0.06, len: 12 },
    { x: 84, y: 67.5, dx: 0.82, dy: -0.57, len: 10 },
    { x: 66.4, y: 82.6, dx: -0.77, dy: 0.64, len: 10 },
    { x: 82.4, y: 80.6, dx: 0.76, dy: 0.65, len: 10 },
    { x: 67.3, y: 66.2, dx: -0.7, dy: -0.71, len: 10 },
  ];
  const JUMP = [[24, 60.6], [24, 79.8], [45, 30], [36.4, 30], [20, 41.4], [22, 33.4]];

  // のりもの（ばしょ）
  const WHEEL = { x: 104, y: 84.6, r: 4.6, n: 10, per: 22 };
  const ROCKET = { x: 134, y: 19 };
  const SHIP = { x: 41, y: 81.6, arm: 2.6 };
  const CARO = { x: 23, y: 100, rx: 2.5, ry: 1.25, n: 6, per: 9 };
  const CUPS = { x: 43.5, y: 103, r: 2.2, n: 4, per: 7 };
  const UFO = { x: 113, y: 26, r: 2.6, n: 5, per: 3.2 };
  const HOUSE = { x: 126, y: 74 };
  const CASTLE = { x: 75, y: 64 };
  const ZIP = { a: [47.6, 20.4], b: [31, 57.4], base: [47.6, 24.4] };
  const ROPE = { a: [118, 95.6], b: [86, 44.2], h: 4.4 };
  const LIFT = { a: [81.6, 44.6], b: [75.6, 14.4] };
  const SLED = track([[75, 14.6], [70, 18.6], [80, 22.6], [69, 28.2], [80.4, 33.2], [70.4, 38.4], [71.2, 44.4]], false, 12);
  const LAG = track([[37.2, 70.4], [31, 65.6], [23, 66.2], [16, 71.4], [11.8, 70.6]], false, 10);
  const JDOCK_S = JRING.nearS(28, 40);
  // ジェットコースター（うちゅうの まわりを ぐるっと。たかさの きふく つき）
  const COAST = track([[113, 47], [105, 44.4], [102.4, 37], [104, 27], [109.6, 16.6], [119.6, 11.4], [131.6, 10.4], [140.4, 15.6], [141.4, 25.6], [136.6, 33.2], [128.4, 30.4], [122, 35.6], [127.6, 41.6], [136.4, 44.2], [131.4, 48.6], [121, 49.4]], true, 14);
  const COAST_H = [[0, 0.5], [0.03, 0.7], [0.2, 7.6], [0.25, 7.8], [0.33, 1.0], [0.41, 4.6], [0.47, 1.1], [0.55, 4.0], [0.61, 0.9], [0.69, 3.0], [0.77, 0.9], [0.85, 2.2], [0.93, 0.6], [1, 0.5]];
  const coastH = (f) => {
    for (let i = 1; i < COAST_H.length; i++) if (f <= COAST_H[i][0]) { const [f0, h0] = COAST_H[i - 1], [f1, h1] = COAST_H[i]; return lerp(h0, h1, smooth((f - f0) / (f1 - f0))); }
    return COAST_H[COAST_H.length - 1][1];
  };
  const COAST_T = (() => { // ながさ → じかん の ひょう（のぼりは ゆっくり、てっぺんから はやく）
    const N = 900, ts = [0];
    const crest = 7.8;
    let t = 0;
    for (let i = 1; i <= N; i++) {
      const f = i / N, h = coastH(f), ds = COAST.L / N;
      let v = f < 0.23 ? 2.4 : Math.sqrt(2.6 * 2.6 + 2 * 7 * Math.max(0, crest - h));
      if (f > 0.94) v = Math.min(v, 2.6);
      t += ds / Math.max(1.2, v); ts.push(t);
    }
    return { ts, T: t, N };
  })();
  const coastAt = (sec) => { // じかん → ながさの わりあい
    const { ts, N } = COAST_T;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m] <= sec) lo = m; else hi = m; }
    return (lo + clamp((sec - ts[lo]) / ((ts[hi] - ts[lo]) || 1), 0, 1)) / N;
  };

  // のりばの いりぐち（ここで とまると のる）
  const ENTRY = [
    ...STATIONS.map((s, i) => ({ k: s.k, ride: 'train', id: i, x: s.ex, y: s.ey, hit: [s.x, s.y, 3], e: '🚂' })),
    { k: 'rope', ride: 'rope', id: 0, x: ROPE.a[0], y: ROPE.a[1] + 1.6, hit: [ROPE.a[0], ROPE.a[1] - 1, 2.2], e: '🌈' },
    { k: 'ropeB', ride: 'rope', id: 1, x: ROPE.b[0] - 1.6, y: ROPE.b[1] + 1.2, hit: [ROPE.b[0], ROPE.b[1] - 1, 2.2] },
    { k: 'sled', ride: 'sled', id: 0, x: LIFT.a[0], y: LIFT.a[1] + 1.2, hit: [LIFT.a[0], LIFT.a[1] - 0.6, 1.8], e: '☃️' },
    { k: 'jboat', ride: 'jboat', id: 0, x: 28, y: 43.6, hit: [28, 41.2, 2.0], e: '🦖' },
    { k: 'lagE', ride: 'lag', id: 0, x: 38.4, y: 72.2, hit: [37.4, 70.6, 1.4], e: '🚢' },
    { k: 'lagW', ride: 'lag', id: 1, x: 10.6, y: 72.4, hit: [11.8, 70.8, 1.4] },
    { k: 'zip', ride: 'zip', id: 0, x: ZIP.base[0], y: ZIP.base[1] + 1.4, hit: [ZIP.base[0], ZIP.base[1] - 1.6, 1.8] },
    { k: 'wheel', ride: 'wheel', id: 0, x: WHEEL.x, y: WHEEL.y + WHEEL.r + 4.6, hit: [WHEEL.x, WHEEL.y + 1.6, WHEEL.r + 1.6], e: '🎡' },
    { k: 'rocket', ride: 'rocket', id: 0, x: ROCKET.x, y: ROCKET.y + 2.6, hit: [ROCKET.x, ROCKET.y - 0.6, 2.0], e: '🚀' },
    { k: 'ufo', ride: 'ufo', id: 0, x: UFO.x, y: UFO.y + 3.6, hit: [UFO.x, UFO.y, 3.2], e: '🛸' },
    { k: 'coaster', ride: 'coaster', id: 0, x: 113.6, y: 49.8, hit: [113, 47, 1.8], e: '🌌' },
    { k: 'ship', ride: 'ship', id: 0, x: SHIP.x, y: SHIP.y + 5.2, hit: [SHIP.x, SHIP.y + 2.2, 3.0], e: '🦜' },
    { k: 'caro', ride: 'caro', id: 0, x: CARO.x, y: CARO.y + 3.2, hit: [CARO.x, CARO.y - 0.4, 3.2], e: '🦄' },
    { k: 'cups', ride: 'cups', id: 0, x: CUPS.x, y: CUPS.y + 3.6, hit: [CUPS.x, CUPS.y, 3.4], e: '🍩' },
    { k: 'obake', ride: '', id: 0, x: HOUSE.x, y: HOUSE.y + 1.2, hit: [HOUSE.x, HOUSE.y - 1.4, 3.0], e: '👻' },
  ];

  const segDist = (px, py, ax, ay, bx, by) => {
    const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
    const t = l2 ? clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1) : 0;
    return Math.hypot(px - ax - vx * t, py - ay - vy * t);
  };
  const polyDist = (px, py, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(px, py, ...pts[i - 1], ...pts[i])); return d; };
  const trackDist = (px, py, T) => { let d = 1e9; for (let i = 1; i < T.xs.length; i += 1) d = Math.min(d, segDist(px, py, T.xs[i - 1], T.ys[i - 1], T.xs[i], T.ys[i])); return d; };
  const inEll = (x, y, e, m = 0) => ((x - e.x) / (e.rx + m)) ** 2 + ((y - e.y) / (e.ry + m)) ** 2 < 1;
  const inWater = (x, y) => inEll(x, y, LAGOON) || inEll(x, y, SEA) || trackDist(x, y, JRING) < JRIVER_W / 2;
  const onPath = (x, y, m = 0) => PATHS.some((p, i) => polyDist(x, y, p) < (WIDE.has(i) ? 1.9 : 1.0) + m) || PLAZAS.some(([px, py, r]) => Math.hypot(x - px, y - py) < r + m);
  const inWorld = (x, y) => [clamp(x, 0.8, W - 0.8), clamp(y, 1.2, H - 0.6)];
  const zOf = (y) => 100 + Math.round(y * 10);

  // ================= じめん（SVG） =================
  const pts = (p) => p.map(q => q.join(',')).join(' ');
  function groundSvg(full) {
    const id = full ? 'a' : 'b';
    let s = `<defs><radialGradient id="gg${id}" cx="50%" cy="55%" r="75%"><stop offset="0" stop-color="#a2e47f"/><stop offset="1" stop-color="#69c554"/></radialGradient>`
      + `<radialGradient id="mt${id}" cx="50%" cy="35%" r="60%"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e4f1ff"/><stop offset="1" stop-color="#b9d3ee"/></radialGradient></defs>`;
    s += `<rect x="0" y="0" width="${W}" height="${H}" fill="url(#gg${id})"/>`;
    for (const l of LANDS) s += `<ellipse cx="${l.x}" cy="${l.y}" rx="${l.rx}" ry="${l.ry}" fill="${l.c}"/>`;
    // ゆきやま
    s += `<ellipse cx="${MOUNT.x}" cy="${MOUNT.y}" rx="${MOUNT.rx}" ry="${MOUNT.ry}" fill="url(#mt${id})" stroke="#a9c6e6" stroke-width=".3"/>`;
    if (full) for (const k of [0.75, 0.5, 0.26]) s += `<ellipse cx="${MOUNT.x}" cy="${MOUNT.y - (1 - k) * 6}" rx="${MOUNT.rx * k}" ry="${MOUNT.ry * k}" fill="none" stroke="#c9dcf2" stroke-width=".22"/>`;
    s += `<polyline points="${svgPts(SLED.xs, SLED.ys)}" fill="none" stroke="#9fd4f5" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (full) s += `<polyline points="${svgPts(SLED.xs, SLED.ys)}" fill="none" stroke="#d8f0ff" stroke-width=".6" stroke-linecap="round" stroke-linejoin="round"/>`;
    // みち
    const pw = (i) => WIDE.has(i) ? 3.8 : 2.0;
    PATHS.forEach((p, i) => { s += `<polyline points="${pts(p)}" fill="none" stroke="#e2c58c" stroke-width="${pw(i) + 0.4}" stroke-linecap="round" stroke-linejoin="round"/>`; });
    for (const [x, y, r] of PLAZAS) s += `<circle cx="${x}" cy="${y}" r="${r + 0.2}" fill="#e2c58c"/>`;
    PATHS.forEach((p, i) => { s += `<polyline points="${pts(p)}" fill="none" stroke="#fbe8c0" stroke-width="${pw(i)}" stroke-linecap="round" stroke-linejoin="round"/>`; });
    for (const [x, y, r] of PLAZAS) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fbe8c0"/>`;
    if (full) {
      for (const [x, y, r] of PLAZAS) s += `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="none" stroke="#f3d79d" stroke-width=".16" stroke-dasharray=".5 .4"/>`;
      s += `<polyline points="75,119 75,84" fill="none" stroke="#f6d9a2" stroke-width=".25" stroke-dasharray="1.2 1"/>`;
    }
    // みず
    const water = (inner) => {
      const c = inner ? '#4fc0ef' : '#f2dc9e', m = inner ? 0 : 0.4;
      let w = `<ellipse cx="${LAGOON.x}" cy="${LAGOON.y}" rx="${LAGOON.rx + m}" ry="${LAGOON.ry + m}" fill="${c}"/>`;
      w += `<ellipse cx="${SEA.x}" cy="${SEA.y}" rx="${SEA.rx + m}" ry="${SEA.ry + m}" fill="${inner ? '#3fa9e6' : c}"/>`;
      w += `<polyline points="${svgPts(JRING.xs, JRING.ys)}" fill="none" stroke="${inner ? '#45b2a8' : '#3f8f36'}" stroke-width="${JRIVER_W + m * 2}" stroke-linejoin="round"/>`;
      return w;
    };
    s += water(false) + water(true);
    if (full) {
      s += `<ellipse class="shine" cx="${LAGOON.x}" cy="${LAGOON.y}" rx="${LAGOON.rx * 0.7}" ry="${LAGOON.ry * 0.62}" fill="none" stroke="#bdeeff" stroke-width=".22" stroke-dasharray="1 1.8"/>`;
      s += `<polyline class="shine" points="${svgPts(JRING.xs, JRING.ys)}" fill="none" stroke="#a6eee6" stroke-width=".22" stroke-dasharray="1 2.4"/>`;
      s += `<ellipse class="shine" cx="${SEA.x}" cy="${SEA.y - 3}" rx="${SEA.rx * 0.8}" ry="${SEA.ry * 0.55}" fill="none" stroke="#bdeeff" stroke-width=".25" stroke-dasharray="1.2 2"/>`;
      // さんばし
      for (const [x, y] of [[37.6, 70.4], [11.6, 70.8], [28, 41.4]]) s += `<rect x="${x - 0.9}" y="${y - 1.1}" width="1.8" height="2.2" rx=".2" fill="#c98a4b" stroke="#9a6532" stroke-width=".1"/>`;
    }
    // せんろ
    s += `<polyline points="${svgPts(RAIL.xs, RAIL.ys)}" fill="none" stroke="#a7825c" stroke-width="${full ? 1.3 : 0.9}" stroke-linejoin="round"/>`;
    if (full) {
      s += `<polyline points="${svgPts(RAIL.xs, RAIL.ys)}" fill="none" stroke="#7a5a3a" stroke-width="1.1" stroke-dasharray=".22 .5"/>`;
      s += `<polyline points="${svgPts(RAIL.xs, RAIL.ys)}" fill="none" stroke="#9aa3ad" stroke-width=".8"/><polyline points="${svgPts(RAIL.xs, RAIL.ys)}" fill="none" stroke="#a7825c" stroke-width=".55"/>`;
      // コースターの かげ
      s += `<polyline points="${svgPts(COAST.xs, COAST.ys)}" fill="none" stroke="rgba(60,40,120,.14)" stroke-width=".7" stroke-linejoin="round"/>`;
    }
    return s;
  }

  // ================= もの =================
  const els = []; // { el, x, y, cull }
  function put(el, x, y, z, cull = false) {
    el.style.zIndex = String(z ?? zOf(y));
    world.appendChild(el); els.push({ el, x, y, cull });
    return el;
  }
  function prop(e, x, y, s, cls = '', cull = true) {
    const d = document.createElement('i');
    d.className = 'prop' + (cls ? ' ' + cls : ''); d.textContent = e;
    d.style.setProperty('--s', s);
    return put(d, x, y, undefined, cull);
  }
  function div(cls, x, y, html = '', z) {
    const d = document.createElement('div');
    d.className = cls; if (html) d.innerHTML = html;
    return put(d, x, y, z);
  }
  const flowers = [];
  const parts = { wheel: null, gondolas: [], rim: null, ship: null, horses: [], cups: [], ufos: [], rocket: null, castle: null };

  function overlaySvg(z, inner) {
    const sv = document.createElementNS(NS, 'svg'); sv.classList.add('over');
    sv.setAttribute('viewBox', `0 0 ${W} ${H}`); sv.setAttribute('preserveAspectRatio', 'none');
    sv.innerHTML = inner;
    put(sv, 0, 0, z); els[els.length - 1].full = true;
    return sv;
  }

  // おしろ（SVG。はば 160 × たかさ 150 = 16ます × 15ます。した まんなか が もんの まえ）
  function castleSvg() {
    const tower = (x, w, top, roofH, roof, win = true) => {
      const l = x - w / 2;
      let s = `<rect x="${l}" y="${top}" width="${w}" height="${150 - top}" fill="url(#cw)"/>`;
      s += `<rect x="${l}" y="${top}" width="${w}" height="5" fill="#f4c4dc"/>`;
      s += `<path d="M${l - 4} ${top + 1} L${x} ${top - roofH} L${l + w + 4} ${top + 1} Z" fill="url(#${roof})"/>`;
      s += `<path d="M${l - 4} ${top + 1} L${l + w + 4} ${top + 1} L${l + w + 2} ${top + 5} L${l - 2} ${top + 5} Z" fill="#ffd23f"/>`;
      s += `<circle cx="${x}" cy="${top - roofH}" r="2.6" fill="#ffd23f"/>`;
      s += `<g class="pen" style="transform-origin:${x}px ${top - roofH - 14}px"><line x1="${x}" y1="${top - roofH}" x2="${x}" y2="${top - roofH - 16}" stroke="#b08a3a" stroke-width="1.2"/><path d="M${x} ${top - roofH - 16} l13 4 l-13 4 Z" fill="${roof === 'rp' ? '#ffd23f' : '#ff5a8a'}"/></g>`;
      if (win) s += `<path class="cwin" d="M${x - 3.5} ${top + 22} v-6 a3.5 3.5 0 0 1 7 0 v6 Z" fill="#ffe27a"/>`;
      return s;
    };
    let s = `<svg class="castle-svg" viewBox="0 0 160 150" xmlns="${NS}"><defs>`
      + `<linearGradient id="cw" x1="0" x2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff0f7"/><stop offset="1" stop-color="#f3d2e4"/></linearGradient>`
      + `<linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#a9b8ff"/><stop offset=".5" stop-color="#6f86f0"/><stop offset="1" stop-color="#4c5fd0"/></linearGradient>`
      + `<linearGradient id="rp" x1="0" x2="1"><stop offset="0" stop-color="#ffb3da"/><stop offset=".5" stop-color="#ff6fae"/><stop offset="1" stop-color="#d9408a"/></linearGradient>`
      + `<linearGradient id="gate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4a8a"/><stop offset="1" stop-color="#b48ac8"/></linearGradient>`
      + `<radialGradient id="glow"><stop offset="0" stop-color="#fff6b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient></defs>`;
    // うしろの ほそい とう
    s += tower(48, 12, 46, 30, 'rb') + tower(112, 12, 46, 30, 'rb');
    // まんなかの たかい とう
    s += tower(80, 26, 30, 44, 'rp', false);
    s += `<circle cx="80" cy="50" r="7" fill="#ffe27a" stroke="#ffd23f" stroke-width="2"/><path class="cwin" d="M80 44.5 l1.6 3.6 3.9 .4 -2.9 2.6 .9 3.8 -3.5 -2 -3.5 2 .9 -3.8 -2.9 -2.6 3.9 -.4 Z" fill="#ff8fc0"/>`;
    s += `<path class="cwin" d="M75 76 v-7 a5 5 0 0 1 10 0 v7 Z" fill="#ffe27a"/>`;
    // まえの かべ（ぎざぎざ）
    s += `<rect x="20" y="88" width="120" height="62" fill="url(#cw)"/>`;
    for (let x = 20; x < 140; x += 10) s += `<rect x="${x}" y="82" width="6" height="7" fill="#fff6fb"/>`;
    s += `<rect x="20" y="88" width="120" height="4" fill="#f4c4dc"/>`;
    for (const x of [38, 54, 106, 122]) s += `<path class="cwin" d="M${x - 3} 112 v-7 a3 3 0 0 1 6 0 v7 Z" fill="#ffe27a"/>`;
    s += `<path d="M20 141 H140 V150 H20 Z" fill="#f0c3da"/>`;
    // まえの まるい とう
    s += tower(16, 18, 70, 30, 'rb') + tower(144, 18, 70, 30, 'rb');
    // もん（くぐれる）
    s += `<path d="M64 150 V126 a16 16 0 0 1 32 0 V150 Z" fill="#ffd23f"/><path d="M67 150 V127 a13 13 0 0 1 26 0 V150 Z" fill="url(#gate)"/>`;
    s += `<path d="M68 150 V128 a12 12 0 0 1 24 0 V150 Z" fill="#fbe8c0" opacity=".9"/>`;
    s += `<circle cx="80" cy="108" r="5" fill="#ff6fae"/><path d="M80 105.2 c-1.6-2.4-5 -1 -3.6 1.6 l3.6 3.6 3.6-3.6 c1.4-2.6-2-4-3.6-1.6 Z" fill="#fff"/>`;
    s += `<circle class="cglow" cx="80" cy="60" r="60" fill="url(#glow)"/>`;
    return s + '</svg>';
  }

  function build() {
    for (const g of [ground, mapG]) { g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.setAttribute('preserveAspectRatio', 'none'); }
    ground.innerHTML = groundSvg(true);
    mapG.innerHTML = groundSvg(false);

    // ---- いりぐち と おおどおり ----
    div('gate', 75, 118.4, '<i class="post l"></i><i class="post r"></i><b><span>🎈</span><span>🎡</span><span>🎈</span></b>');
    for (const [i, y] of [[0, 90], [1, 97], [2, 104]]) {
      const ems = [['🍿', '🍦'], ['🎈', '🍭'], ['🌭', '🍩']][i];
      div('booth', 69.6, y, `<i class="roof" style="--c1:${['#ff6f91', '#4fc3f7', '#ffb84a'][i]}"></i><i class="desk"></i><span>${ems[0]}</span>`);
      div('booth', 80.4, y, `<i class="roof" style="--c1:${['#8fce73', '#b388ff', '#ff6f91'][i]}"></i><i class="desk"></i><span>${ems[1]}</span>`);
    }
    for (let y = 86; y <= 112; y += 6) { prop('🌳', 66.6, y + 2, 1.0); prop('🌳', 83.4, y + 2, 1.0); }
    // ---- おしろ（くぐると はなび） ----
    parts.castle = div('castle', CASTLE.x, CASTLE.y, castleSvg() + '<i class="sp a">✨</i><i class="sp b">✨</i><i class="sp c">⭐</i>');
    div('fountain', 75, 78.4, '<i class="pool"></i><i class="spray"></i><i class="spray s2"></i>');
    // ---- えき と きしゃ ----
    STATIONS.forEach((s) => div('station' + (s.side ? '' : ' v'), s.x, s.y, '<i class="plat"></i><i class="roof"></i><span>🚂</span>', zOf(s.y) - 4));
    // ---- ダッシュばん・ジャンプだい ----
    DASH.forEach((d) => { const el = div('dash', d.x, d.y, '<i></i><i></i><i></i>', 60); el.style.setProperty('--rot', Math.atan2(d.dy, d.dx) * 180 / Math.PI + 90 + 'deg'); });
    JUMP.forEach((j) => div('jpad', j[0], j[1], '<i></i>', 61));
    // ---- うえの せん（ロープウェイ・リフト・ジップライン・コースター） ----
    const ch = (i) => coastH(COAST.ls[i] / COAST.L);
    let sup = '';
    for (let i = 0; i < COAST.xs.length; i += 9) { const h = ch(i); if (h > 0.9) sup += `<line x1="${COAST.xs[i].toFixed(2)}" y1="${COAST.ys[i].toFixed(2)}" x2="${COAST.xs[i].toFixed(2)}" y2="${(COAST.ys[i] - h).toFixed(2)}" stroke="#9b8bd6" stroke-width=".22"/>`; }
    overlaySvg(5150, sup
      + `<polyline points="${svgPts(COAST.xs, COAST.ys, ch)}" fill="none" stroke="#5a3fb0" stroke-width=".62" stroke-linejoin="round"/>`
      + `<polyline points="${svgPts(COAST.xs, COAST.ys, ch)}" fill="none" stroke="#ff7ab8" stroke-width=".26" stroke-linejoin="round"/>`
      + `<line x1="${ROPE.a[0]}" y1="${ROPE.a[1] - ROPE.h}" x2="${ROPE.b[0]}" y2="${ROPE.b[1] - ROPE.h}" stroke="#555" stroke-width=".1"/>`
      + `<line x1="${LIFT.a[0]}" y1="${LIFT.a[1] - 2.2}" x2="${LIFT.b[0]}" y2="${LIFT.b[1] - 2.2}" stroke="#666" stroke-width=".09"/>`
      + `<line x1="${ZIP.a[0]}" y1="${ZIP.a[1]}" x2="${ZIP.b[0]}" y2="${ZIP.b[1]}" stroke="#6b4a2e" stroke-width=".09"/>`);
    div('tower', ROPE.a[0], ROPE.a[1], '<i class="leg l"></i><i class="leg r"></i><i class="top"></i>').style.setProperty('--th', ROPE.h);
    div('tower', ROPE.b[0], ROPE.b[1], '<i class="leg l"></i><i class="leg r"></i><i class="top"></i>').style.setProperty('--th', ROPE.h);
    div('pole', LIFT.a[0], LIFT.a[1], '<i></i>').style.setProperty('--th', 2.2);
    div('pole', LIFT.b[0], LIFT.b[1], '<i></i>').style.setProperty('--th', 2.2);
    div('tower', ZIP.base[0], ZIP.base[1], '<i class="leg l"></i><i class="leg r"></i><i class="top"></i>').style.setProperty('--th', ZIP.base[1] - ZIP.a[1]);
    div('pole', ZIP.b[0], ZIP.b[1] + 1.2, '<i></i>').style.setProperty('--th', 1.3);
    div('cstation', 113, 47, '<i class="roof"></i><span>🌌</span>');
    // ---- かんらんしゃ ----
    const wh = div('fwheel', WHEEL.x, WHEEL.y, '<i class="wleg a"></i><i class="wleg b"></i><div class="rim"></div>', zOf(WHEEL.y + WHEEL.r + 1.2));
    wh.style.setProperty('--r', WHEEL.r);
    parts.wheel = wh; parts.rim = wh.querySelector('.rim');
    for (let i = 0; i < WHEEL.n; i++) {
      const sp = document.createElement('i'); sp.className = 'spoke'; sp.style.rotate = (i * 360 / WHEEL.n) + 'deg'; parts.rim.appendChild(sp);
      const g = document.createElement('i'); g.className = 'gondola'; g.style.setProperty('--gc', `hsl(${i * 36}, 85%, 62%)`); wh.appendChild(g); parts.gondolas.push(g);
    }
    // ---- ロケット・ＵＦＯ ----
    div('rpad', ROCKET.x, ROCKET.y + 0.9, '<i></i>', zOf(ROCKET.y) - 5);
    parts.rocket = prop('🚀', ROCKET.x, ROCKET.y + 0.7, 2.2, 'rocket', false);
    div('ufo-base', UFO.x, UFO.y, '<i class="floor"></i><i class="pole"></i>', zOf(UFO.y - 1));
    for (let i = 0; i < UFO.n; i++) { const u = document.createElement('i'); u.className = 'ufo'; u.innerHTML = '<span>🛸</span>'; world.appendChild(u); parts.ufos.push(u); }
    // ---- かいぞくせん ----
    div('shipframe', SHIP.x, SHIP.y, '<i class="l"></i><i class="r"></i>', zOf(SHIP.y + SHIP.arm) - 3);
    parts.ship = div('ship', SHIP.x, SHIP.y, '<i class="arm l"></i><i class="arm r"></i><b class="hull"><i class="mast"></i><i class="sail"></i><span class="parrot">🦜</span></b>', zOf(SHIP.y + SHIP.arm) - 1);
    // ---- メリーゴーランド・コーヒーカップ ----
    div('caro-base', CARO.x, CARO.y, '<i class="floor"></i>', zOf(CARO.y - CARO.ry) - 5);
    div('caro-top', CARO.x, CARO.y, '<i class="pole"></i><i class="roof"></i><span>⭐</span>', zOf(CARO.y + CARO.ry) + 4);
    for (let i = 0; i < CARO.n; i++) { const h = document.createElement('i'); h.className = 'horse'; h.innerHTML = '<i class="hp"></i><span>🦄</span>'; world.appendChild(h); parts.horses.push(h); }
    div('cups-base', CUPS.x, CUPS.y, '<i class="floor"></i>', zOf(CUPS.y - 2));
    for (let i = 0; i < CUPS.n; i++) { const c = document.createElement('i'); c.className = 'cup'; c.style.setProperty('--cc', `hsl(${i * 90 + 330}, 85%, 68%)`); world.appendChild(c); parts.cups.push(c); }
    // ---- おばけやしき ----
    div('house', HOUSE.x, HOUSE.y, '<i class="roof"></i><i class="wall"></i><i class="win l"></i><i class="win r"></i><i class="door"></i><span class="b1">🦇</span><span class="b2">🦇</span><span class="peek">👻</span>');

    // ---- ちいきの かざり ----
    const R = rng(11);
    const scatter = (land, emojis, n, size, cls = '', avoid = 0.8) => {
      let k = 0;
      for (let i = 0; i < n * 30 && k < n; i++) {
        const a = R() * Math.PI * 2, r = Math.sqrt(R());
        const x = land.x + Math.cos(a) * land.rx * r * 0.95, y = land.y + Math.sin(a) * land.ry * r * 0.95;
        if (!free(x, y, avoid)) continue;
        prop(emojis[Math.floor(R() * emojis.length)], x, y, size * (0.85 + R() * 0.3), cls); k++;
      }
    };
    const L = Object.fromEntries(LANDS.map(l => [l.k, l]));
    scatter(L.jungle, ['🌴', '🌴', '🌳', '🌺', '🦋'], 75, 1.3);
    prop('🌋', 28, 30.4, 3.2, 'big'); prop('🦕', 24, 33.6, 1.7, 'dino'); prop('🦖', 33, 31.8, 1.5, 'dino r'); prop('🐊', 16.8, 40.8, 0.9, 'bob');
    scatter(L.pirate, ['🌴', '🐚', '🦀', '🌴', '🦜'], 36, 1.0);
    prop('🐙', 21, 66, 1.1, 'bob'); prop('🦈', 28, 73.6, 0.9, 'swim'); prop('🐢', 16, 69, 0.7, 'bob');
    scatter(L.candy, ['🍭', '🍬', '🧁', '🍩', '🍫', '🍪', '🎂', '🍓'], 55, 0.9);
    scatter(L.snow, ['☃️', '❄️', '🧊', '🌲', '🌲'], 40, 1.0, '', 1.0);
    scatter(L.space, ['👾', '🤖', '⭐', '🌟', '💫'], 42, 0.9, 'float');
    prop('🪐', 105, 13, 1.8, 'float'); prop('🌠', 140, 36, 1.2, 'float');
    scatter(L.ghost, ['🌲', '🎃', '🕯️', '🔮', '🌲', '🦇'], 50, 1.1, 'spooky');
    scatter(L.harbor, ['🐚', '🦀', '🌴', '🦩', '🐚'], 34, 1.0);
    prop('🐳', 140, 113, 2.0, 'bob'); prop('🐬', 127, 111.6, 1.2, 'jump'); prop('🚢', 147, 104, 1.8, 'bob');
    // ふつうの 木と はな
    let n = 0;
    for (let i = 0; i < 4000 && n < 340; i++) {
      const edge = i % 3 === 0;
      const x = edge ? (R() < 0.5 ? 1 + R() * 2.4 : W - 1 - R() * 2.4) : 1 + R() * (W - 2), y = edge ? 2 + R() * (H - 4) : 2 + R() * (H - 4);
      if (!free(x, y, 1.0) || LANDS.some(l => inEll(x, y, l, -1))) continue;
      prop(R() < 0.55 ? '🌳' : '🌲', x, y, 1.1 + R() * 0.5); n++;
    }
    const FL = ['🌷', '🌸', '🌼', '🌻', '🍄', '🌷'];
    for (let i = 0, m = 0; i < 6000 && m < 460; i++) {
      const x = 1 + R() * (W - 2), y = 2 + R() * (H - 3);
      if (!free(x, y, 0.3) || inEll(x, y, MOUNT)) continue;
      const f = prop(FL[Math.floor(R() * FL.length)], x, y, 0.42 + R() * 0.14, 'flower');
      flowers.push({ el: f, x, y, t: 0 }); m++;
    }
    for (let i = 0; i < 8; i++) {
      const sh = document.createElement('i'); sh.className = 'cshadow'; world.appendChild(sh);
      clouds.push({ sh, x: R() * W, y: 4 + R() * (H - 8), v: 0.35 + R() * 0.3, s: 1.2 + R() * 1.2 });
    }
    // ミニマップの めじるし
    for (const e of ENTRY) if (e.e) {
      const m = document.createElement('i'); m.className = 'mk'; m.textContent = e.e;
      m.style.left = (e.hit[0] / W * 100) + '%'; m.style.top = (e.hit[1] / H * 100) + '%';
      mapEl.appendChild(m);
    }
    const mc = document.createElement('i'); mc.className = 'mk castle'; mc.textContent = '🏰';
    mc.style.left = (CASTLE.x / W * 100) + '%'; mc.style.top = ((CASTLE.y - 1) / H * 100) + '%'; mapEl.appendChild(mc);
  }
  const clouds = [];
  // かざりを おいて いい ところ（みち・みず・のりもの・せんろ の うえは だめ）
  function free(x, y, m) {
    if (inWater(x, y) || inWater(x, y + 0.6) || onPath(x, y, m)) return false;
    if (trackDist(x, y, RAIL) < 1.4 + m * 0.5) return false;
    if (ENTRY.some(e => Math.hypot(e.hit[0] - x, e.hit[1] - y) < e.hit[2] + 1.6 || Math.hypot(e.x - x, e.y - y) < 1.6)) return false;
    if (Math.hypot(x - CASTLE.x, y - CASTLE.y + 1) < 8 || Math.hypot(x - HOUSE.x, y - HOUSE.y + 1) < 4.5) return false;
    if (Math.hypot(x - WHEEL.x, y - WHEEL.y - 3) < 7 || Math.hypot(x - CARO.x, y - CARO.y) < 4.4 || Math.hypot(x - CUPS.x, y - CUPS.y) < 4.2 || Math.hypot(x - UFO.x, y - UFO.y) < 4.4) return false;
    if (Math.hypot(x - SHIP.x, y - SHIP.y - 2) < 5 || trackDist(x, y, SLED) < 1.6 || segDist(x, y, ...LIFT.a, ...LIFT.b) < 1.2) return false;
    if (trackDist(x, y, COAST) < 1.6 || segDist(x, y, ...ZIP.a, ...ZIP.b) < 1.2 || segDist(x, y, ...ROPE.a, ...ROPE.b) < 1.0) return false;
    if (JUMP.some(j => Math.hypot(j[0] - x, j[1] - y) < 1.4) || DASH.some(d => Math.hypot(d.x - x, d.y - y) < 1.4)) return false;
    if (Math.abs(x - 75) < 9 && y > 84) return false; // おおどおり
    return true;
  }

  // ================= キャラクター =================
  function makeChr(av, hu, isMe) {
    const el = document.createElement('div');
    el.className = 'chr' + (isMe ? ' me' : '');
    el.innerHTML = '<i class="shadow"></i><div class="lift"><i class="lead"></i><i class="veh"></i><b><span></span></b></div><i class="ring"></i>';
    el.querySelector('span').textContent = av;
    el.style.setProperty('--c', `hsl(${hu ?? 200}, 95%, 60%)`);
    world.appendChild(el);
    const dot = document.createElement('i'); dot.className = 'dot' + (isMe ? ' me' : ''); dot.style.setProperty('--c', `hsl(${hu ?? 200}, 95%, 55%)`);
    mapEl.appendChild(dot);
    return { el, dot, veh: el.querySelector('.veh'), lead: el.querySelector('.lead'), x: 0, y: 0, tx: 0, ty: 0, face: 1, av, hu, ride: null, lastPad: -1, lastJump: -1, cool: 0, inside: false, run: false, route: [], inCastle: false };
  }
  function setAv(c, av, hu) {
    if (c.av !== av) { c.av = av; c.el.querySelector('span').textContent = av; }
    if (c.hu !== hu) { c.hu = hu; c.el.style.setProperty('--c', `hsl(${hu ?? 200}, 95%, 60%)`); c.dot.style.setProperty('--c', `hsl(${hu ?? 200}, 95%, 55%)`); }
  }
  const place = (el, x, y) => { el.style.left = (x * U).toFixed(1) + 'px'; el.style.top = (y * U).toFixed(1) + 'px'; };
  function draw(c, x, y, h, z) {
    place(c.el, x, y);
    c.el.style.setProperty('--h', (h * U).toFixed(1) + 'px');
    c.el.style.setProperty('--sh', (1 / (1 + h * 0.25)).toFixed(3));
    c.el.style.zIndex = String(z ?? zOf(y));
    c.el.style.setProperty('--face', c.face);
    c.dot.style.left = (x / W * 100) + '%'; c.dot.style.top = ((y - h) / H * 100) + '%';
  }

  let me = null;
  const peers = new Map();

  // ================= のりもの =================
  // r = { k, id, slot, t0, dur }。at(r, t, now) → { x, y, h, z, cls, dir, zoom, sky }（t は 0..1）
  const KINDS = ['', 'dash', 'jump', 'zip', 'train', 'rope', 'sled', 'jboat', 'lag', 'wheel', 'rocket', 'ufo', 'coaster', 'ship', 'caro', 'cups'];
  const CLS = ['dashing', 'flying', 'climb', 'hang', 'boating', 'gondola', 'rocketing', 'ready', 'shipping', 'horsey', 'training', 'roping', 'sitlift', 'sledding', 'coasting', 'cupping', 'ufoing'];
  const ship = { t0: -1e9, dur: 11 };
  const shipAngle = (now) => {
    const T = (now - ship.t0) / 1000;
    if (T < 0 || T > ship.dur) return 0;
    return 58 * Math.pow(Math.sin(Math.PI * T / ship.dur), 0.8) * Math.sin(2 * Math.PI * T / 2.7) * Math.PI / 180;
  };
  const spin = (now, per) => (now / 1000 / per) * Math.PI * 2;
  const trainLeg = (id) => { const a = STATIONS[id].s, b = STATIONS[(id + 1) % 4].s; return (b - a + RAIL.L) % RAIL.L; };
  const ropeLen = Math.hypot(ROPE.b[0] - ROPE.a[0], ROPE.b[1] - ROPE.a[1]);
  const liftLen = Math.hypot(LIFT.b[0] - LIFT.a[0], LIFT.b[1] - LIFT.a[1]);
  const SLED_T = 7.5, LIFT_T = liftLen / 3.6;

  const RIDE = {
    dash: {
      dur: (id) => 0.32 + DASH[id].len * 0.055,
      at(r, t) { const d = DASH[r.id], s = 1 - (1 - t) * (1 - t); return { x: d.x + d.dx * d.len * s, y: d.y + d.dy * d.len * s, h: Math.sin(Math.PI * t) * 0.25, cls: 'dashing' }; },
      end(r) { const d = DASH[r.id]; return [d.x + d.dx * d.len, d.y + d.dy * d.len]; },
    },
    jump: {
      dur: (id) => { const a = JUMP[id], b = JUMP[id ^ 1]; return 0.85 + Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.05; },
      at(r, t) {
        const a = JUMP[r.id], b = JUMP[r.id ^ 1], D = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), h: (1.6 + D * 0.24) * 4 * t * (1 - t), cls: 'flying', z: 5000, zoom: 1 - 0.18 * Math.sin(Math.PI * t) * Math.min(1, D / 12) };
      },
      end(r) { return JUMP[r.id ^ 1]; },
    },
    zip: {
      dur: () => 7.2,
      at(r, t) {
        const T = t * 7.2, top = ZIP.base[1] - ZIP.a[1];
        if (T < 1.2) { const k = ease(T / 1.2); return { x: ZIP.base[0], y: ZIP.base[1], h: k * (top - 0.95), cls: 'climb', z: 5500 }; }
        const k = Math.pow((T - 1.2) / 6.0, 1.3);
        const x = lerp(ZIP.a[0], ZIP.b[0], k), yv = lerp(ZIP.a[1], ZIP.b[1], k) + 0.95;
        const gy = lerp(ZIP.base[1], ZIP.b[1] + 1.2, k), h = Math.max(0, gy - yv);
        return { x, y: gy, h, cls: 'hang', z: 5500, zoom: 0.85 };
      },
      end() { return [ZIP.b[0] + 1.2, ZIP.b[1] + 2.4]; },
    },
    train: {
      dur: (id) => 1.6 + trainLeg(id) / 8.5,
      at(r, t) {
        const s = STATIONS[r.id].s + trainLeg(r.id) * ease(t);
        const [x, y, dx] = RAIL.at(s), [lx, ly] = RAIL.at(s + 1.5);
        return { x, y, h: 0.15, cls: 'training', dir: dx, lead: [lx - x, ly - y], z: zOf(y) + 3, zoom: 0.85 };
      },
      end(r) { const s = STATIONS[(r.id + 1) % 4]; return [s.ox, s.oy]; }, // のりばの となり（すぐ また のらない）
    },
    rope: {
      dur: () => 2.4 + ropeLen / 4.2,
      at(r, t) {
        const T = t * (2.4 + ropeLen / 4.2), mid = ropeLen / 4.2;
        const [A, B] = r.id ? [ROPE.b, ROPE.a] : [ROPE.a, ROPE.b];
        const hTop = ROPE.h - 1.0;
        if (T < 1.2) return { x: A[0], y: A[1], h: hTop * ease(T / 1.2), cls: 'roping', z: 5300 };
        if (T > 1.2 + mid) { const k = (T - 1.2 - mid) / 1.2; return { x: B[0], y: B[1], h: hTop * (1 - ease(k)), cls: 'roping', z: 5300 }; }
        const k = ease((T - 1.2) / mid);
        return { x: lerp(A[0], B[0], k), y: lerp(A[1], B[1], k), h: hTop, cls: 'roping', z: 5300, zoom: 1 - 0.38 * Math.sin(Math.PI * k), dir: B[0] - A[0] };
      },
      end(r) { return r.id ? [ROPE.a[0] - 1.6, ROPE.a[1] + 1.8] : [ROPE.b[0] + 1.4, ROPE.b[1] + 1.6]; },
    },
    sled: {
      dur: () => LIFT_T + SLED_T,
      at(r, t) {
        const T = t * (LIFT_T + SLED_T);
        if (T < LIFT_T) { const k = T / LIFT_T; return { x: lerp(LIFT.a[0], LIFT.b[0], k), y: lerp(LIFT.a[1], LIFT.b[1], k), h: 1.25, cls: 'sitlift', z: 5250, zoom: 0.9 }; }
        const k = (T - LIFT_T) / SLED_T, s = SLED.L * (k < 0.15 ? 0.5 * k * k / 0.15 : 0.075 + (k - 0.15) * (0.925 / 0.85));
        const [x, y, dx] = SLED.at(s);
        return { x, y, h: 0.1, cls: 'sledding', dir: dx, zoom: 0.92 };
      },
      end() { return [72.6, 46.6]; },
    },
    jboat: {
      dur: () => JRING.L / 3.2,
      at(r, t) { const [x, y, dx] = JRING.at(JDOCK_S - JRING.L * smooth(t)); return { x, y, h: 0, cls: 'boating', dir: -dx }; },
      end() { return [30.4, 44.6]; },
    },
    lag: {
      dur: () => LAG.L / 3.0,
      at(r, t) { const s = LAG.L * ease(t), [x, y, dx] = LAG.at(r.id ? LAG.L - s : s); return { x, y, h: 0, cls: 'boating', dir: r.id ? -dx : dx }; },
      end(r) { return r.id ? [39.4, 73.4] : [9.8, 73.8]; },
    },
    wheel: {
      dur: () => WHEEL.per,
      at(r, t, now) {
        const a = spin(now, WHEEL.per) + r.slot * Math.PI * 2 / WHEEL.n;
        const gx = WHEEL.x + Math.cos(a) * WHEEL.r, gy = WHEEL.y + Math.sin(a) * WHEEL.r + 0.5;
        const base = WHEEL.y + WHEEL.r + 4.0;
        const z = zOf(WHEEL.y + WHEEL.r + 1.2) + 2;
        if (t < 0.04) { const k = t / 0.04; return { x: lerp(WHEEL.x, gx, k), y: base, h: lerp(0, base - gy, k), cls: 'gondola', z }; }
        return { x: gx, y: base, h: base - gy, cls: 'gondola', z, zoom: 1 - 0.55 * Math.sin(Math.PI * clamp((t - 0.05) / 0.9, 0, 1)) };
      },
      end() { return [WHEEL.x + 1.8, WHEEL.y + WHEEL.r + 4.8]; },
    },
    rocket: {
      dur: () => 10,
      at(r, t) {
        const T = t * 10, top = 18;
        let h = 0;
        if (T < 1.6) h = 0;
        else if (T < 4.0) h = top * Math.pow((T - 1.6) / 2.4, 2.2);
        else if (T < 6.2) h = top + Math.sin((T - 4.0) * 3) * 0.6;
        else h = top * (1 - ease((T - 6.2) / 3.8));
        return { x: ROCKET.x, y: ROCKET.y + 0.4, h, cls: T < 1.6 ? 'rocketing ready' : 'rocketing', z: 5600, sky: clamp(h / top, 0, 1), zoom: 1 - 0.22 * clamp(h / top, 0, 1) };
      },
      end() { return [ROCKET.x + 1.8, ROCKET.y + 3]; },
    },
    ufo: {
      dur: () => 12,
      at(r, t, now) {
        const a = spin(now, UFO.per) + r.slot * Math.PI * 2 / UFO.n, up = Math.sin(Math.PI * clamp(t * 1.15 - 0.05, 0, 1));
        const R = UFO.r + up * 1.4, x = UFO.x + Math.cos(a) * R, y = UFO.y + Math.sin(a) * R * 0.5;
        if (t < 0.04) { const k = t / 0.04; return { x: lerp(UFO.x, x, k), y: lerp(UFO.y + 3.6, y, k), h: 0.4 * k, cls: 'ufoing', z: zOf(y) + 2 }; }
        return { x, y, h: 0.4 + up * 2.6, cls: 'ufoing', z: zOf(y) + 2, dir: -Math.sin(a) };
      },
      end() { return [UFO.x + 1.8, UFO.y + 4]; },
    },
    coaster: {
      dur: () => COAST_T.T + 0.8,
      at(r, t) {
        const sec = Math.max(0, t * (COAST_T.T + 0.8) - 0.8);
        const f = coastAt(sec), [x, y, dx] = COAST.at(f * COAST.L), h = coastH(f);
        const fast = f > 0.25 && f < 0.93;
        return { x, y, h: h + 0.2, cls: 'coasting', z: 5600, dir: dx, zoom: fast ? 0.8 : 0.9 };
      },
      end() { return [115, 50.6]; },
    },
    ship: {
      dur: () => 11,
      at(r, t, now) {
        const a = shipAngle(now), sx = (r.slot - 1) * 0.95, sy = SHIP.arm + 0.15;
        const x = SHIP.x + sx * Math.cos(a) - sy * Math.sin(a), y = SHIP.y + sx * Math.sin(a) + sy * Math.cos(a);
        return { x, y, h: 0, cls: 'shipping', z: zOf(SHIP.y + SHIP.arm) + 1 };
      },
      end(r) { return [SHIP.x + (r.slot - 1) * 1.1, SHIP.y + 6.4]; },
    },
    caro: {
      dur: () => 13,
      at(r, t, now) {
        const a = spin(now, CARO.per) + r.slot * Math.PI * 2 / CARO.n;
        const x = CARO.x + Math.cos(a) * CARO.rx, y = CARO.y + Math.sin(a) * CARO.ry;
        const h = 0.35 + 0.22 * Math.sin(now / 420 + r.slot * 1.7);
        if (t < 0.05) { const k = t / 0.05; return { x: lerp(CARO.x, x, k), y: lerp(CARO.y + 3.2, y, k), h: h * k, cls: 'horsey', z: zOf(y) + 2 }; }
        return { x, y, h, cls: 'horsey', z: zOf(y) + 2, dir: -Math.sin(a) };
      },
      end() { return [CARO.x + 1.6, CARO.y + 3.6]; },
    },
    cups: {
      dur: () => 12,
      at(r, t, now) {
        const [x, y] = cupPos(r.slot, now);
        if (t < 0.05) { const k = t / 0.05; return { x: lerp(CUPS.x, x, k), y: lerp(CUPS.y + 3.6, y, k), h: 0, cls: 'cupping', z: zOf(y) + 2 }; }
        return { x, y, h: 0.05, cls: 'cupping', z: zOf(y) + 2 };
      },
      end() { return [CUPS.x + 1.6, CUPS.y + 4]; },
    },
  };
  const cupPos = (i, now) => {
    const a = spin(now, CUPS.per) + i * Math.PI * 2 / CUPS.n, b = spin(now, 1.6) * (i % 2 ? -1 : 1);
    return [CUPS.x + Math.cos(a) * CUPS.r + Math.cos(b) * 0.35, CUPS.y + Math.sin(a) * CUPS.r * 0.55 + Math.sin(b) * 0.2];
  };

  function pickSlot(k, now, n, cur) {
    const used = new Set([me, ...peers.values()].filter(o => o && o.ride && o.ride.k === k).map(o => o.ride.slot));
    let best = 0, bd = 9;
    for (let i = 0; i < n; i++) {
      if (used.has(i)) continue;
      const a = cur(i), d = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function startRide(c, k, id, slot, send) {
    if (!RIDE[k]) return;
    const now = performance.now();
    if (c.ride) endRide(c, false);
    if (c === me && k !== 'dash' && k !== 'jump') me.dest = null;
    let dur = RIDE[k].dur(id) * 1000;
    if (k === 'ship') {
      const left = ship.t0 + ship.dur * 1000 - now;
      if (left < 2500) ship.t0 = now; else dur = left;
      if (slot < 0) { const used = new Set([me, ...peers.values()].filter(o => o && o.ride && o.ride.k === 'ship').map(o => o.ride.slot)); slot = [1, 0, 2].find(s => !used.has(s)) ?? 1; }
    }
    if (slot < 0) {
      if (k === 'wheel') slot = pickSlot(k, now, WHEEL.n, (i) => spin(now, WHEEL.per) + i * Math.PI * 2 / WHEEL.n);
      else if (k === 'caro') slot = pickSlot(k, now, CARO.n, (i) => spin(now, CARO.per) + i * Math.PI * 2 / CARO.n);
      else if (k === 'ufo') slot = pickSlot(k, now, UFO.n, (i) => spin(now, UFO.per) + i * Math.PI * 2 / UFO.n);
      else if (k === 'cups') slot = pickSlot(k, now, CUPS.n, (i) => spin(now, CUPS.per) + i * Math.PI * 2 / CUPS.n);
      else slot = 0;
    }
    c.ride = { k, id, slot, t0: now, dur };
    c.route = [];
    c.el.classList.remove('walk', 'swim', 'running');
    c.veh.textContent = { lag: '🚢', jboat: '🐊', rocket: '🚀', train: '🚃' }[k] || '';
    c.lead.textContent = k === 'train' ? '🚂' : '';
    if (k === 'rocket') parts.rocket.classList.add('gone');
    if (c === me || near(c)) rideSound(k, c === me);
    if (send && Multi.group) Multi.send({ a: 'g', i: 3, m: [KINDS.indexOf(k), id, slot] }, 0);
  }
  function endRide(c, natural) {
    const r = c.ride; if (!r) return;
    c.ride = null;
    const [x, y] = RIDE[r.k].end(r);
    c.x = c.tx = x; c.y = c.ty = y;
    for (const k of CLS) c.el.classList.remove(k);
    c.veh.textContent = ''; c.lead.textContent = '';
    c.cool = performance.now() + 900;
    if (r.k === 'rocket' && ![me, ...peers.values()].some(o => o && o.ride && o.ride.k === 'rocket')) parts.rocket.classList.remove('gone');
    if (natural && (r.k === 'jump' || r.k === 'zip')) land(c);
    if (c === me) {
      cam.zoomT = 1;
      if (Multi.group) Multi.send({ a: 'g', i: 2, m: [r2(c.x), r2(c.y), r2(c.x), r2(c.y)] }, 0);
      // ダッシュ・ジャンプで とちゅうに とんだ ときは、いきたかった ところへ また むかう
      const d = me.dest; me.dest = null;
      if (d && d[2] && (r.k === 'dash' || r.k === 'jump') && Math.hypot(d[0] - c.x, d[1] - c.y) > 1) go(d[0], d[1], d[2]);
    }
  }
  const near = (c) => me && Math.hypot(c.x - me.x, c.y - me.y) < 10;
  function rideSound(k, mine) {
    const v = mine ? 1 : 0.45;
    snd(() => {
      if (k === 'dash') { Sfx.noise(0.35, 0.22 * v, 2400, 0, 'bandpass'); Sfx.tone(500, 0.25, 'sine', 0.12 * v, 0, 1100); }
      else if (k === 'jump') Sfx.tone(200, 0.5, 'triangle', 0.25 * v, 0, 700);
      else if (k === 'zip') { Sfx.tone(520, 0.12, 'sine', 0.15 * v); Sfx.noise(5.5, 0.07 * v, 3200, 1.2, 'bandpass'); }
      else if (k === 'train') { Sfx.tone(620, 0.35, 'square', 0.06 * v); Sfx.tone(780, 0.5, 'square', 0.06 * v, 0.35); }
      else if (k === 'rope' || k === 'sled') [0, 7, 12].forEach((s, i) => Sfx.tone(440 * Math.pow(2, s / 12), 0.3, 'triangle', 0.1 * v, i * 0.12));
      else if (k === 'jboat' || k === 'lag') [0, 4, 7].forEach((s, i) => Sfx.tone(392 * Math.pow(2, s / 12), 0.3, 'triangle', 0.12 * v, i * 0.1));
      else if (k === 'wheel') Sfx.chime();
      else if (k === 'rocket') { [0, 0.5, 1.0].forEach((w, i) => Sfx.tone(440 + i * 110, 0.15, 'square', 0.07 * v, w)); Sfx.tone(880, 0.3, 'square', 0.08 * v, 1.6); Sfx.noise(2.4, 0.3 * v, 600, 1.6); }
      else if (k === 'coaster') Sfx.tone(330, 0.4, 'triangle', 0.12 * v, 0, 660);
      else if (k === 'ship') Sfx.tone(330, 0.3, 'triangle', 0.14 * v, 0, 520);
      else if (k === 'ufo') Sfx.tone(700, 0.8, 'sine', 0.1 * v, 0, 1400);
      else if (k === 'caro' || k === 'cups') [0, 4, 7, 12, 7, 4].forEach((s, i) => Sfx.tone(523 * Math.pow(2, s / 12), 0.25, 'sine', 0.1 * v, i * 0.18));
    });
  }
  function land(c) {
    c.el.classList.remove('landed'); void c.el.offsetWidth; c.el.classList.add('landed');
    puff(c.x, c.y);
    if (c === me) snd(() => Sfx.tone(160, 0.15, 'sine', 0.2));
  }
  function puff(x, y, e = '💨') {
    const p = document.createElement('i'); p.className = 'puff'; p.textContent = e;
    place(p, x, y); p.style.zIndex = String(zOf(y) + 3); world.appendChild(p);
    setTimeout(() => p.remove(), 700);
  }

  // ================= うごき =================
  const SPEED = 4.6;
  let lastJungle = 0;
  function step(c, dt, now) {
    if (c.ride) {
      const r = c.ride, t = (now - r.t0) / r.dur;
      if (t >= 1) { endRide(c, true); return false; }
      const p = RIDE[r.k].at(r, clamp(t, 0, 1), now);
      if (p.dir !== undefined && Math.abs(p.dir) > 0.01) c.face = p.dir < 0 ? -1 : 1;
      c.x = p.x; c.y = p.y;
      const cl = p.cls.split(' ');
      for (const k of CLS) c.el.classList.toggle(k, cl.includes(k));
      if (p.lead) { c.lead.style.translate = `calc(-50% + ${(p.lead[0] * U).toFixed(1)}px) ${(p.lead[1] * U).toFixed(1)}px`; c.lead.style.zIndex = p.lead[1] > 0 ? '3' : '0'; }
      draw(c, p.x, p.y, p.h, p.z);
      if (c === me) { cam.zoomT = p.zoom ?? 1; cam.sky = p.sky ?? 0; cam.h = p.h; }
      if (r.k === 'dash' && Math.random() < dt * 22) puff(p.x - DASH[r.id].dx * 0.5, p.y - DASH[r.id].dy * 0.5 + 0.1);
      if (r.k === 'jboat' && c === me && now - lastJungle > 3800 && t > 0.08 && t < 0.92) { lastJungle = now; dinoRoar(); }
      if ((r.k === 'lag' || r.k === 'jboat') && Math.random() < dt * 4) ripple(p.x, p.y + 0.2, 'wake');
      return true;
    }
    if (c === me) { cam.zoomT = 1; cam.sky = 0; cam.h = 0; }
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
    const wet = inWater(c.x, c.y);
    const far = c.route.length > 0 || d > 12;
    const sp = (c.run || far ? 7.2 : SPEED) * (wet ? 0.55 : 1);
    if (d > 0.001) {
      const m = Math.min(d, sp * dt);
      c.x += dx / d * m; c.y += dy / d * m;
      if (Math.abs(dx) > 0.05) c.face = dx < 0 ? -1 : 1;
    } else if (c.route.length) { const n = c.route.shift(); c.tx = n[0]; c.ty = n[1]; }
    const walking = d > 0.02;
    c.el.classList.toggle('walk', walking && !wet);
    c.el.classList.toggle('running', walking && !wet && (c.run || far));
    c.el.classList.toggle('swim', wet);
    if (wet && walking && Math.random() < dt * 5) ripple(c.x, c.y + 0.1, 'wake');
    draw(c, c.x, c.y, 0);
    for (const f of flowers) if (Math.abs(f.x - c.x) < 0.6 && Math.abs(f.y - c.y) < 0.5 && now - f.t > 900) { f.t = now; f.el.classList.remove('bounce'); void f.el.offsetWidth; f.el.classList.add('bounce'); }
    // おしろの もんを くぐる → はなび
    const inGate = Math.abs(c.x - CASTLE.x) < 1.6 && Math.abs(c.y - (CASTLE.y + 0.4)) < 1.2;
    if (c === me) parts.castle.classList.toggle('thru', Math.abs(c.x - CASTLE.x) < 8.5 && c.y < CASTLE.y - 0.2 && c.y > CASTLE.y - 15);
    if (inGate && !c.inCastle) castleMagic();
    c.inCastle = inGate;
    return walking;
  }
  let castleAt = 0;
  function castleMagic() {
    const now = performance.now();
    if (now - castleAt < 2500) return;
    castleAt = now;
    parts.castle.classList.remove('magic'); void parts.castle.offsetWidth; parts.castle.classList.add('magic');
    for (let k = 0; k < 4; k++) setTimeout(() => firework(CASTLE.x + (k - 1.5) * 3.2, CASTLE.y - 9 - (k % 2) * 2.4, k), k * 260);
    if (me && Math.hypot(me.x - CASTLE.x, me.y - CASTLE.y) < 14) snd(() => Sfx.chime());
  }
  function firework(x, y, k) {
    const f = document.createElement('i'); f.className = 'fw'; f.style.setProperty('--fc', `hsl(${(k * 83 + 20) % 360}, 95%, 62%)`);
    for (let i = 0; i < 12; i++) { const p = document.createElement('i'); p.style.rotate = (i * 30) + 'deg'; f.appendChild(p); }
    place(f, x, y); f.style.zIndex = '7000'; world.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  }
  function dinoRoar() {
    const d = document.createElement('i'); d.className = 'roar'; d.textContent = Math.random() < 0.5 ? '🦖' : '🦕';
    const [x, y] = [28 + (Math.random() - 0.5) * 8, 30 + (Math.random() - 0.5) * 5];
    place(d, x, y); d.style.zIndex = String(zOf(y) + 5); world.appendChild(d);
    setTimeout(() => d.remove(), 1600);
    snd(() => { Sfx.tone(150, 0.5, 'sawtooth', 0.08, 0, 90); Sfx.noise(0.5, 0.12, 500); });
  }

  // じぶんの ゆびで うごく キャラ だけ: ダッシュばん・ジャンプだい・のりば を しらべる
  function triggers(now) {
    if (me.ride || me.inside) return;
    const di = DASH.findIndex(d => Math.hypot(me.x - d.x, me.y - d.y) < 0.7);
    if (di >= 0 && di !== me.lastPad) { me.lastPad = di; startRide(me, 'dash', di, 0, true); return; }
    if (di < 0) me.lastPad = -1;
    const ji = JUMP.findIndex(j => Math.hypot(me.x - j[0], me.y - j[1]) < 0.7);
    if (ji >= 0 && ji !== me.lastJump && now > me.cool) { me.lastJump = ji ^ 1; startRide(me, 'jump', ji, 0, true); return; }
    if (ji < 0) me.lastJump = -1;
    const moving = Math.hypot(me.tx - me.x, me.ty - me.y) > 0.03 || me.route.length;
    if (moving || now < me.cool) return;
    const e = ENTRY.find(e => Math.hypot(me.x - e.x, me.y - e.y) < 0.8);
    if (!e) return;
    if (e.k === 'obake') { enterHouse(); return; }
    startRide(me, e.ride, e.id, -1, true);
  }

  // ================= カメラ =================
  const cam = { x: SPAWN[0], y: SPAWN[1], z: 1, zoomT: 1, snap: true, sky: 0, h: 0, skyV: 0 };
  let frameEl = null;
  function camera(dt) {
    const vw = innerWidth, vh = innerHeight;
    cam.z += ((cam.fixed ? cam.fixed[2] : cam.zoomT) - cam.z) * Math.min(1, cam.fixed ? 1 : dt * 1.8);
    const z = cam.z, S = U * z;
    const half = (v, size, view) => size * S <= view ? size / 2 : clamp(v, view / 2 / S - 0.2, size - view / 2 / S + 0.2);
    // ロケットで たかく あがる ときは ゆうえんちの うえ（そら）まで ついていく
    const ty = me.y - cam.h * 0.8, gx = half(me.x, W, vw), gy = cam.h > 0.3 ? Math.min(ty, half(ty, H, vh)) : half(ty, H, vh);
    if (cam.fixed) { cam.x = cam.fixed[0]; cam.y = cam.fixed[1]; }
    else if (cam.snap) { cam.x = gx; cam.y = gy; cam.snap = false; }
    else { const k = Math.min(1, dt * (me.ride ? 6 : 3.6)); cam.x += (gx - cam.x) * k; cam.y += (gy - cam.y) * k; }
    world.style.transform = `translate3d(${(vw / 2 - cam.x * S).toFixed(1)}px, ${(vh / 2 - cam.y * S).toFixed(1)}px, 0) scale(${z.toFixed(4)})`;
    cam.skyV += (cam.sky - cam.skyV) * Math.min(1, dt * 3);
    spaceEl.style.opacity = cam.skyV.toFixed(3);
    if (!frameEl) { frameEl = document.createElement('i'); frameEl.className = 'frame'; mapEl.appendChild(frameEl); }
    const fw = vw / S, fh = vh / S;
    frameEl.style.left = ((cam.x - fw / 2) / W * 100) + '%'; frameEl.style.top = ((cam.y - fh / 2) / H * 100) + '%';
    frameEl.style.width = (fw / W * 100) + '%'; frameEl.style.height = (fh / H * 100) + '%';
  }
  const toWorld = (cx, cy) => { const S = U * cam.z; return [cam.x + (cx - innerWidth / 2) / S, cam.y + (cy - innerHeight / 2) / S]; };
  // がめんの そとの かざりは かかない（iPad でも かるく）
  let cullAt = 0;
  function cull(now) {
    if (now - cullAt < 250) return;
    cullAt = now;
    const S = U * cam.z, hw = innerWidth / 2 / S + 4, hh = innerHeight / 2 / S + 5;
    for (const p of els) if (p.cull) {
      const off = Math.abs(p.x - cam.x) > hw || Math.abs(p.y - cam.y) > hh;
      if (off !== p.off) { p.off = off; p.el.style.display = off ? 'none' : ''; }
    }
  }

  // ================= ゆうぐの アニメ =================
  function animate(now, dt) {
    const wa = spin(now, WHEEL.per);
    parts.rim.style.rotate = (wa * 180 / Math.PI).toFixed(2) + 'deg';
    parts.gondolas.forEach((g, i) => {
      const a = wa + i * Math.PI * 2 / WHEEL.n;
      g.style.translate = `${(Math.cos(a) * WHEEL.r * U).toFixed(1)}px ${(Math.sin(a) * WHEEL.r * U).toFixed(1)}px`;
    });
    parts.ship.style.rotate = (shipAngle(now) * 180 / Math.PI).toFixed(2) + 'deg';
    const riders = [me, ...peers.values()].filter(o => o && o.ride);
    parts.horses.forEach((h, i) => {
      const a = spin(now, CARO.per) + i * Math.PI * 2 / CARO.n;
      const x = CARO.x + Math.cos(a) * CARO.rx, y = CARO.y + Math.sin(a) * CARO.ry;
      place(h, x, y); h.style.zIndex = String(zOf(y) + 1);
      h.style.setProperty('--bob', ((0.35 + 0.22 * Math.sin(now / 420 + i * 1.7)) * U).toFixed(1) + 'px');
      h.style.setProperty('--hf', -Math.sin(a) < 0 ? -1 : 1);
    });
    parts.cups.forEach((c, i) => {
      const [x, y] = cupPos(i, now);
      place(c, x, y); c.style.zIndex = String(zOf(y) + 1);
      c.style.rotate = ((spin(now, 1.6) * (i % 2 ? -1 : 1)) * 180 / Math.PI).toFixed(1) + 'deg';
    });
    parts.ufos.forEach((u, i) => {
      const a = spin(now, UFO.per) + i * Math.PI * 2 / UFO.n;
      const rider = riders.find(o => o.ride.k === 'ufo' && o.ride.slot === i);
      let up = 0;
      if (rider) up = Math.sin(Math.PI * clamp((now - rider.ride.t0) / rider.ride.dur * 1.15 - 0.05, 0, 1));
      const R = UFO.r + up * 1.4, x = UFO.x + Math.cos(a) * R, y = UFO.y + Math.sin(a) * R * 0.5;
      place(u, x, y); u.style.zIndex = String(zOf(y) + 1);
      u.style.setProperty('--uh', ((0.4 + up * 2.6) * U).toFixed(1) + 'px');
    });
    for (const c of clouds) {
      c.x += c.v * dt; if (c.x > W + 5) c.x = -5;
      place(c.sh, c.x, c.y); c.sh.style.setProperty('--cs', c.s);
    }
  }

  function ripple(x, y, cls = '') {
    const r = document.createElement('i'); r.className = 'ripple' + (cls ? ' ' + cls : '');
    place(r, x, y); r.style.zIndex = String(zOf(y) - 1); world.appendChild(r);
    setTimeout(() => r.remove(), 700);
  }

  // ================= みちの ネットワーク（とおくへ いく とき） =================
  const graph = (() => {
    const nodes = [], edges = [];
    const nodeOf = (p) => { let i = nodes.findIndex(n => Math.hypot(n[0] - p[0], n[1] - p[1]) < 0.8); if (i < 0) { nodes.push(p); edges.push([]); i = nodes.length - 1; } return i; };
    // ほかの みちの はし が この みちの とちゅう に あれば、そこで わける
    const ends = PATHS.flatMap(p => [p[0], p[p.length - 1]]);
    for (const p of PATHS) {
      const seq = [];
      for (let i = 0; i < p.length; i++) {
        seq.push(p[i]);
        if (i < p.length - 1) {
          const a = p[i], b = p[i + 1];
          const mids = ends.filter(e => segDist(e[0], e[1], a[0], a[1], b[0], b[1]) < 0.6 && Math.hypot(e[0] - a[0], e[1] - a[1]) > 0.8 && Math.hypot(e[0] - b[0], e[1] - b[1]) > 0.8);
          mids.sort((m, n) => Math.hypot(m[0] - a[0], m[1] - a[1]) - Math.hypot(n[0] - a[0], n[1] - a[1]));
          seq.push(...mids);
        }
      }
      for (let i = 1; i < seq.length; i++) {
        const u = nodeOf(seq[i - 1]), v = nodeOf(seq[i]), d = Math.hypot(seq[i][0] - seq[i - 1][0], seq[i][1] - seq[i - 1][1]);
        edges[u].push([v, d]); edges[v].push([u, d]);
      }
    }
    return { nodes, edges };
  })();
  function route(fx, fy, tx, ty) {
    const { nodes, edges } = graph;
    const nearest = (x, y) => { let b = 0, bd = 1e9; nodes.forEach((n, i) => { const d = Math.hypot(n[0] - x, n[1] - y); if (d < bd) { bd = d; b = i; } }); return [b, bd]; };
    const [s, ds] = nearest(fx, fy), [g, dg] = nearest(tx, ty);
    if (Math.hypot(tx - fx, ty - fy) < ds + dg + 4) return [[tx, ty]];
    const dist = nodes.map(() => 1e9), prev = nodes.map(() => -1), done = nodes.map(() => false);
    dist[s] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < nodes.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || dist[u] >= 1e9 || u === g) break;
      done[u] = true;
      for (const [v, w] of edges[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
    if (dist[g] >= 1e9) return [[tx, ty]];
    const out = [];
    for (let v = g; v >= 0; v = prev[v]) out.unshift(nodes[v]);
    out.push([tx, ty]);
    return out;
  }

  // ================= さわる =================
  let hold = null;
  function go(x, y, viaRoads = false) {
    if (!me || me.inside || me.ride) return;
    [x, y] = inWorld(x, y);
    me.run = false;
    me.dest = [x, y, viaRoads];
    if (viaRoads) {
      const r = route(me.x, me.y, x, y);
      const f = r.shift();
      me.tx = f[0]; me.ty = f[1]; me.route = r;
    } else { me.route = []; me.tx = x; me.ty = y; }
    if (Multi.group) Multi.send({ a: 'g', i: 1, m: [r2(me.tx), r2(me.ty), 0, ...me.route.flat().map(r2).slice(0, 40)] }, 0);
  }
  function chrAt(x, y) {
    let best = null, bd = 0.8;
    for (const c of peers.values()) { if (c.el.hidden || c.ride || c.inside) continue; const d = Math.hypot(c.x - x, c.y - 0.4 - y); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  function hop(c, send) {
    c.el.classList.remove('hi'); void c.el.offsetWidth; c.el.classList.add('hi');
    const h = document.createElement('i'); h.className = 'heart'; h.textContent = ['💕', '✨', '💖'][Math.floor(Math.random() * 3)];
    place(h, c.x, c.y - 1.3); h.style.zIndex = '6000'; world.appendChild(h);
    setTimeout(() => h.remove(), 1000);
    snd(() => Sfx.tone(660, 0.12, 'sine', 0.18, 0, 990));
    if (send && Multi.group) Multi.send({ a: 'g', i: 4, m: [r2(c.x), r2(c.y)] }, 0);
  }
  function tapAt(cx, cy) {
    const [x, y] = toWorld(cx, cy);
    const c = chrAt(x, y);
    if (c) { hop(c, true); return; }
    const e = ENTRY.find(e => Math.hypot(e.hit[0] - x, e.hit[1] - y) < e.hit[2]);
    if (e) { ripple(e.x, e.y); go(e.x, e.y, Math.hypot(e.x - me.x, e.y - me.y) > 14); return; }
    ripple(x, y);
    go(x, y);
  }
  view.addEventListener('pointerdown', (e) => {
    if (hold || !me || (e.pointerType === 'mouse' && e.button !== 0)) return;
    snd(() => Sfx.ac());
    hold = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), drag: false, sent: 0 };
  });
  view.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  addEventListener('pointermove', (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    hold.x = e.clientX; hold.y = e.clientY;
    if (!hold.drag && Math.hypot(hold.x - hold.x0, hold.y - hold.y0) > 14) hold.drag = true;
  });
  addEventListener('pointerup', (e) => {
    if (!hold || e.pointerId !== hold.id) return;
    const h = hold; hold = null;
    if (!me) return;
    me.run = false;
    if (h.drag) { if (!me.ride) go(me.tx, me.ty); return; }
    tapAt(h.x, h.y);
  });
  addEventListener('pointercancel', (e) => { if (hold && e.pointerId === hold.id) { hold = null; if (me) me.run = false; } });
  function holdTick(now) {
    if (!hold) return;
    if (!hold.drag && now - hold.t0 > 380) hold.drag = true;
    if (!hold.drag || me.ride || me.inside) return;
    const [x, y] = inWorld(...toWorld(hold.x, hold.y));
    me.tx = x; me.ty = y; me.route = []; me.run = true; me.dest = null;
    if (Multi.group && now - hold.sent > 150) { hold.sent = now; Multi.send({ a: 'g', i: 1, m: [r2(x), r2(y), 1] }, 0); }
  }
  // ミニマップ: さわった ところへ（のりものの ちかくなら いりぐちへ）。みちを とおって はしる
  mapEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    if (!me || me.ride || me.inside) return;
    const r = mapEl.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    let en = null, bd = 6;
    for (const n of ENTRY) { const d = Math.hypot(n.hit[0] - x, n.hit[1] - y); if (d < bd) { bd = d; en = n; } }
    snd(() => Sfx.pop());
    if (en) { go(en.x, en.y, true); ripple(en.x, en.y); }
    else { go(x, y, true); ripple(...inWorld(x, y)); }
  });

  // ================= おばけやしき（べつの がめん） =================
  function enterHouse() {
    if (me.inside) return;
    me.inside = true;
    me.el.classList.add('inside');
    if (Multi.group) Multi.send({ a: 'g', i: 7, m: [1] }, 0);
    snd(() => Sfx.tone(300, 0.5, 'sine', 0.2, 0, 150));
    LandObake.open({
      myId: () => Multi.myId, av: () => Multi.myAvatar, hue: () => Multi.myHue,
      inside: () => [...peers.entries()].filter(([, c]) => c.inside && !c.el.hidden).map(([id, c]) => ({ id, av: c.av, hu: c.hu })),
      send: (i, m, gap = 0) => { if (Multi.group) Multi.send({ a: 'g', i, m }, gap); },
      exit: leaveHouse,
    });
  }
  function leaveHouse() {
    if (!me.inside) return;
    me.inside = false;
    me.el.classList.remove('inside');
    me.x = me.tx = HOUSE.x + 1.8; me.y = me.ty = HOUSE.y + 2.8; me.cool = performance.now() + 1200;
    cam.snap = true;
    if (Multi.group) { Multi.send({ a: 'g', i: 7, m: [0] }, 0); Multi.send({ a: 'g', i: 2, m: [r2(me.x), r2(me.y), r2(me.x), r2(me.y)] }, 0); }
  }

  // ================= かぞくべや =================
  const HERE = 'land';
  function peerOf(msg, x, y) {
    let c = peers.get(msg.from);
    if (!c) {
      c = makeChr(AVS.has(msg.av) ? msg.av : '🧒', msg.hu, false);
      c.x = c.tx = x ?? SPAWN[0]; c.y = c.ty = y ?? SPAWN[1];
      peers.set(msg.from, c);
    }
    setAv(c, AVS.has(msg.av) ? msg.av : '🧒', msg.hu);
    return c;
  }
  function snapshot() {
    if (!me || !Multi.group) return;
    Multi.send({ a: 'g', i: 2, m: [r2(me.x), r2(me.y), r2(me.tx), r2(me.ty)] }, 0);
    if (me.inside) Multi.send({ a: 'g', i: 7, m: [1] }, 0);
    if (me.ride) {
      const r = me.ride, el = performance.now() - r.t0;
      Multi.send({ a: 'g', i: 3, m: [KINDS.indexOf(r.k), r.id, r.slot, Math.round(el)] }, 0);
    }
  }
  function onPageAct(msg) {
    if (msg.a !== 'g' || !Array.isArray(msg.m) || typeof msg.from !== 'string') return;
    const v = msg.m.map(n => +n || 0);
    if (msg.i >= 8 && msg.i <= 12) { LandObake.onAct(msg.i, v, msg.from); return; }
    if (msg.i === 6) { snapshot(); return; }
    const c = peerOf(msg, v[0], v[1]);
    c.el.hidden = false;
    if (msg.i === 1) {
      if (!c.ride) {
        [c.tx, c.ty] = inWorld(v[0], v[1]); c.run = !!v[2];
        c.route = []; for (let i = 3; i + 1 < v.length; i += 2) c.route.push(inWorld(v[i], v[i + 1]));
      }
    } else if (msg.i === 2) {
      if (c.ride) endRide(c, false);
      const [x, y] = inWorld(v[0], v[1]);
      if (Math.hypot(x - c.x, y - c.y) > 2.5) { c.x = x; c.y = y; }
      [c.tx, c.ty] = inWorld(v[2] ?? x, v[3] ?? y); c.run = false; c.route = [];
    } else if (msg.i === 3) {
      const k = KINDS[v[0]];
      if (!k) return;
      if (k === 'dash') { const d = DASH[v[1]]; if (d) { c.x = d.x; c.y = d.y; } }
      if (k === 'jump') { const j = JUMP[v[1]]; if (j) { c.x = j[0]; c.y = j[1]; } }
      startRide(c, k, v[1] | 0, v[2] | 0, false);
      if (v[3] > 0 && c.ride) c.ride.t0 -= Math.min(v[3], c.ride.dur - 50); // とちゅうから（あとから きた とき）
    } else if (msg.i === 4) { if (Math.hypot(v[0] - me.x, v[1] - me.y) < 1.2) hop(me, false); }
    else if (msg.i === 7) {
      c.inside = !!v[0];
      c.el.classList.toggle('inside', c.inside);
      LandObake.peersChanged();
    }
  }
  function onMembers(list) {
    const here = new Set(list.filter(m => m.p === HERE).map(m => m.id));
    for (const [id, c] of peers) if (!here.has(id)) { c.el.remove(); c.dot.remove(); peers.delete(id); }
    let came = false;
    for (const m of list) if (m.p === HERE && !peers.has(m.id)) {
      const c = makeChr(AVS.has(m.av) ? m.av : '🧒', m.hu, false);
      c.x = c.tx = SPAWN[0] + (Math.random() - 0.5); c.y = c.ty = SPAWN[1];
      draw(c, c.x, c.y, 0);
      peers.set(m.id, c); came = true;
    }
    if (came) setTimeout(snapshot, 150);
    LandObake.peersChanged();
  }

  // ================= おおきさ =================
  function resize() {
    U = clamp(Math.min(innerWidth, innerHeight) / 18, 36, 64);
    document.documentElement.style.setProperty('--u', U + 'px');
    world.style.width = W * U + 'px'; world.style.height = H * U + 'px';
    ground.setAttribute('width', W * U); ground.setAttribute('height', H * U);
    for (const p of els) {
      if (p.full) { p.el.setAttribute('width', W * U); p.el.setAttribute('height', H * U); p.el.style.left = '0px'; p.el.style.top = '0px'; continue; }
      place(p.el, p.x, p.y);
    }
    const mw = clamp(Math.min(innerWidth, innerHeight) * 0.3, 130, 240);
    mapEl.style.width = mw + 'px'; mapEl.style.height = (mw * H / W) + 'px';
    cam.snap = true; cullAt = 0;
  }

  // ================= ループ =================
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!me) return;
    setAv(me, Multi.myAvatar, Multi.myHue);
    holdTick(now);
    if (!me.inside) { step(me, dt, now); triggers(now); }
    for (const c of peers.values()) if (!c.el.hidden) step(c, dt, now);
    animate(now, dt);
    if (!me.inside) { camera(dt); cull(now); }
  }

  build();
  me = makeChr(Multi.myAvatar, Multi.myHue, true);
  let pos = null;
  try { pos = JSON.parse(sessionStorage.getItem('land-pos2')); } catch (e) {}
  [me.x, me.y] = Array.isArray(pos) && pos.length === 2 ? inWorld(+pos[0] || SPAWN[0], +pos[1] || SPAWN[1]) : SPAWN;
  me.tx = me.x; me.ty = me.y;
  addEventListener('pagehide', () => { try { sessionStorage.setItem('land-pos2', JSON.stringify([r2(me.x), r2(me.y)])); } catch (e) {} });
  addEventListener('resize', resize);
  resize();
  Multi.init({ onMembers, onPageAct, onGo() {}, onStart() {}, onMenuAct() {} });
  Multi.setHere(HERE, false, 0);
  let wasOpen = false;
  setInterval(() => { const o = Multi.connected; if (o && !wasOpen) setTimeout(() => { snapshot(); if (Multi.group) Multi.send({ a: 'g', i: 6, m: [1] }, 0); }, 300); wasOpen = o; }, 500);
  requestAnimationFrame(loop);

  // テスト・デバッグ むけ
  window.Land = {
    get me() { return me; }, get peers() { return peers; }, get U() { return U; }, get cam() { return cam; },
    DASH, JUMP, ENTRY, STATIONS, WHEEL, ROCKET, SHIP, CARO, CUPS, UFO, ZIP, ROPE, LIFT, HOUSE, CASTLE, W, H, COAST_T,
    go, inWater, toWorld, route,
    scr: (x, y) => { const S = U * cam.z; return [innerWidth / 2 + (x - cam.x) * S, innerHeight / 2 + (y - cam.y) * S]; },
    entry: (k) => ENTRY.find(e => e.k === k),
    enterHouse, leaveHouse,
    peek: (x, y, z) => { cam.fixed = x === undefined ? null : [x, y, z || 1]; },
  };
})();
