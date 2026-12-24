// ASTRA • 星の海の絵本（本編用レンダラー＋進行度に応じた最後の見開き）
const W = 1600;
const H = 900;
export const BOOK_DURATION = 55;
export const EPILOGUE_TURN = 1;
export const EPILOGUE_HOLD = 6.5;

const { sin, cos, PI, sqrt } = Math;
const TAU = PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

function smooth(a, b, t) {
  const p = clamp((t - a) / (b - a));
  return p * p * (3 - 2 * p);
}

function rand(n) {
  const v = sin(n * 173.29 + 12.42) * 27313.173;
  return v - Math.floor(v);
}

export function extractFinders(found = {}, limit = 6) {
  const seen = new Set();
  const list = [];
  for (const who of Object.values(found || {})) {
    const av = who?.av;
    if (!av || seen.has(av)) continue;
    seen.add(av);
    list.push(av);
    if (list.length >= limit) break;
  }
  return list;
}

export function progressSummary(count = 0, found = {}) {
  const n = Math.max(0, Math.min(100, Math.floor(Number(count) || 0)));
  if (n <= 0) return null;
  const finders = extractFinders(found);
  const left = 100 - n;
  if (n < 25) {
    return {
      tier: 1,
      count: n,
      left,
      finders,
      headline: `もう ${n}この ほしが みつかってるよ`,
      subline: finders.length ? 'なかまたちと いっしょに つづきを さがそう' : '湖に ひかりが もどり はじめたよ',
    };
  }
  if (n < 60) {
    return {
      tier: 2,
      count: n,
      left,
      finders,
      headline: `もう ${n}こ！ くじらが げんきに なってきたよ`,
      subline: 'にじの かかる しまを いっしょに たんけん しよう',
    };
  }
  if (n < 100) {
    return {
      tier: 3,
      count: n,
      left,
      finders,
      headline: 'くじらは もういちど そらを とべるように なったよ',
      subline: `ほしは ${n}こ！ あと ${left}こで ほしぞらが もどるよ`,
    };
  }
  return {
    tier: 4,
    count: 100,
    left: 0,
    finders,
    headline: 'こうして ほしぞらは もどってきました',
    subline: '100この ほしが かがやく しまへ ようこそ',
  };
}

export function bookDuration(count = 0) {
  return count > 0 ? BOOK_DURATION + EPILOGUE_TURN + EPILOGUE_HOLD : BOOK_DURATION;
}

export function createBook(canvas, makeCanvas, getState = () => ({ count: 0, found: {} }), Path = globalThis.Path2D) {
  let c = canvas.getContext('2d');
  const make = (w, h) => {
    const a = makeCanvas();
    a.width = w;
    a.height = h;
    return a;
  };
  const paths = new Map();
  function path(d, color, stroke, width = 1) {
    if (!paths.has(d)) paths.set(d, new Path(d));
    const p = paths.get(d);
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
  }
  function group(x, y, r, k, fn) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(k, k);
    fn();
    c.restore();
  }
  function rect(x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  }
  function oval(x, y, w, h, col) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, TAU);
    c.fillStyle = col;
    c.fill();
  }
  function line(x, y, u, v, col, l = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = col;
    c.lineWidth = l;
    c.stroke();
  }
  function grad(x, y, u, v, ...a) {
    const g = c.createLinearGradient(x, y, u, v);
    a.forEach((s, i) => g.addColorStop(i / (a.length - 1), s));
    return g;
  }
  const sky = (...a) => grad(0, 0, 0, H, ...a);
  function glow(x, y, r, col = '#ffcf68') {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + 'bb');
    g.addColorStop(0.34, col + '44');
    g.addColorStop(1, col + '00');
    rect(x - r, y - r, r * 2, r * 2, g);
  }
  function ring(x, y, r, col, w = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  const gold = '#ffe39a';
  const ivory = '#ffefd0';
  const ink = '#0d1b35';

  function sparkle(x, y, r, col = gold, a = 0) {
    group(x, y, a, r / 16, () => path('M0 -20 Q2 -3 14 0 Q2 2 0 20 Q-2 2 -14 0 Q-2 -3 0 -20Z', col));
  }
  function star(x, y, r, a = 0) {
    group(x, y, a, r / 30, () => {
      path('M0 -32 L9 -10 31 -8 14 6 19 28 0 16 -20 28 -14 6 -31 -8 -9 -10Z', '#ffda72', '#fff7c2', 1.5);
      path('M0 0 L0 -32 9 -10 31 -8 M0 0 L14 6 19 28 0 16 M0 0 L-20 28 -14 6 -31 -8Z', '#fff4a8');
    });
  }
  function text(s, x, y, size, col, spacing = 0) {
    c.font = 'bold ' + size + 'px "Yu Mincho","Hiragino Mincho ProN","MS Mincho",serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = col;
    const a = Array.from(s);
    const widths = a.map((v) => c.measureText(v).width + spacing);
    let l = x - widths.reduce((p, q) => p + q, 0) / 2;
    a.forEach((v, i) => {
      c.fillText(v, l + widths[i] / 2, y);
      l += widths[i];
    });
  }
  function emoji(s, x, y, size) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = size + 'px "Apple Color Emoji","Segoe UI Emoji",system-ui';
    c.fillStyle = '#fff';
    c.fillText(s, x, y);
  }

  // 軽量な和紙テクスチャ（スマホ・タブレットでの初回生成スパイクを抑える）
  const gw = 400,
    gh = 225;
  const grain = make(gw, gh);
  {
    const g = grain.getContext('2d');
    const im = g.createImageData(gw, gh);
    let seed = 4567;
    const rnd = () => (((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296);
    for (let i = 0; i < im.data.length; i += 4) {
      const n = rnd();
      im.data[i] = im.data[i + 1] = im.data[i + 2] = n > 0.53 ? 255 : 0;
      im.data[i + 3] = rnd() ** 2 * 30;
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 2200; i++) {
      const x = rnd() * gw;
      const y = rnd() * gh;
      g.strokeStyle = i % 2 ? '#fff7bb16' : '#060b3515';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 5 * rnd(), y + 1.5 * rnd() - 0.75);
      g.stroke();
    }
  }

  function stars(t, n = 200, bottom = 650) {
    for (let i = 0; i < n; i++) {
      const x = rand(i) * W;
      const y = rand(i + 500) * bottom;
      const k = 0.7 + 0.3 * sin(i + 2 * t);
      if (i % 13 === 0) sparkle(x, y, (4 + rand(i + 89) * 7) * k, i % 2 ? gold : ivory);
      else oval(x, y, 1 + rand(i + 260) * 1.7, k * 2, i % 3 ? '#ffdf9db3' : '#bfedefb8');
    }
  }
  function moon(x, y, r) {
    glow(x, y, r * 2.5, '#f9c579');
    ring(x, y, r * 1.23, '#ffd79e70', 1.6);
    ring(x, y, r * 1.3, '#ffea9d66', 1);
    oval(x, y, r, r, grad(x, y - r, x, y + r, '#fffbd1', '#ffe8a0', '#ffc57d'));
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4;
      const d = r * sqrt(rand(999 + i)) * 0.89;
      oval(x + cos(a) * d, y + sin(a) * d, r * 0.062, r * 0.036, '#e99c5d21');
    }
  }
  function cloud(x, y, s, col, edge) {
    group(x, y, 0, s, () => {
      path(
        'M-326 30 Q-314 -4 -236 0 Q-204 -58 -147 -34 Q-133 -103 -54 -76 C-18 -183 109 -151 120 -61 Q186 -84 208 -19 Q280 -36 309 28Z',
        col,
        edge,
        2,
      );
      path('M-245 9 Q-183 -5 -108 3 M-60 -23 Q14 -34 121 -22 M155 7 L246 10', null, '#ffedbe39', 3);
    });
  }
  function whale(x, y, scale, angle, t, health = 1, carry = 1) {
    group(x, y, angle, scale, () => {
      const wave = sin(t * 2.05);
      const blue = grad(-45, -132, 10, 154, '#8de3d3', '#409eaf', '#275d8a', '#1a3e6c');
      group(-201, 20, 0.28 * wave, 1, () => {
        path(
          'M22 -19 C-66 3 -91 -26 -125 -68 Q-153 -123 -225 -114 Q-204 -47 -140 -39 Q-214 -21 -216 36 Q-144 47 -113 -13 Q-51 71 35 49Z',
          blue,
          '#9ddace',
          3,
        );
        path('M-128 -56 Q-160 -92 -204 -102 M-126 -33 Q-168 -23 -200 17', null, '#caf0d68c', 3);
      });
      group(-27, 62, 0.45 + 0.14 * wave, 0.9, () => path('M0 0 Q-33 94 -142 104 Q-98 26 -55 -7Z', '#183e68'));
      const outline =
        'M-244 21 C-146 9 -127 -108 -3 -134 C148 -167 274 -85 275 21 C276 123 144 163 25 139 Q-87 120 -169 70 Q-221 48 -244 46Z';
      path(outline, blue, '#c1ebd9', 3);
      c.save();
      c.clip(paths.get(outline));
      path(
        'M-251 42 C-93 34 -34 109 90 80 Q210 58 291 13 L270 195 -212 136Z',
        grad(0, 50, 0, 148, '#fff3cf', '#c7dfd2'),
      );
      for (let i = 0; i < 12; i++) {
        const lx = -85 + 30 * i;
        c.beginPath();
        c.moveTo(lx, 65);
        c.quadraticCurveTo(lx + 5, 115, lx + 60, 158);
        c.strokeStyle = '#588a9c66';
        c.lineWidth = 2;
        c.stroke();
      }
      for (let i = 0; i < 180; i++) {
        const a = rand(i + 200) * 490 - 205;
        const b = rand(i + 653) * 220 - 136;
        oval(a, b, rand(i) * 4 + 0.8, 1 + rand(i) * 1.5, i % 2 ? '#fdffe337' : '#17437b29');
      }
      path('M-165 -24 Q50 -237 237 -64 C122 -126 20 -105 -44 -69 Q-113 -24 -165 -24Z', '#c4fff12b');
      c.restore();
      if (health >= 0.4) path('M191 50 Q229 49 255 32', null, '#183653', 4);
      if (health < 0.4) path('M186 54 Q204 44 219 54', null, '#17324b', 4);
      if (health < 0.4 || sin(3.4 * t) > 0.985) path('M127 5 Q141 17 156 5', null, ink, 6);
      else {
        oval(143, 3, 13, 16, ink);
        oval(147, -3, 4, 5, ivory);
      }
      oval(142, 30, 25, 9, '#ffa49eaa');
      group(14, 60, 0.32 * wave - 0.05, 1, () => {
        path(
          'M17 -12 C-7 9 -75 32 -121 111 Q-17 123 46 13',
          grad(-40, 0, 23, 90, '#4193a8', '#214d7f'),
          '#79bdc3',
          2,
        );
        path('M21 10 Q-36 86 -106 103', null, '#80c4c98c', 3);
      });
      const dots = [
        [-144, 17],
        [-88, -31],
        [-42, -18],
        [5, -73],
        [58, -51],
        [91, -98],
      ];
      if (carry > 0) {
        c.save();
        c.globalAlpha *= carry;
        for (let i = 0; i < dots.length; i++) {
          const [a, b] = dots[i];
          if (i) line(...dots[i - 1], a, b, '#fff1bdb8', 1.7);
          glow(a, b, 29);
          sparkle(a, b, i === 3 ? 16 : 8);
        }
        c.restore();
      }
      if (health < 0.4) {
        const drop = (t * 0.43) % 1;
        c.save();
        c.globalAlpha *= sin(drop * PI);
        oval(158, 14 + drop * 68, 6, 10, '#a4f8ff');
        c.restore();
      }
    });
  }
  function comet(x, y, size, a, k = 1) {
    group(x, y, a, size, () => {
      const g = grad(-270, 0, 0, 0, '#ffe99100', '#ffc75651', '#fff7a9');
      path('M-270 -10 Q-118 -19 0 -6 L0 5 Q-152 8 -270 -10', g);
      glow(0, 0, 46);
      star(0, 0, 13, k);
    });
  }
  function wind(t) {
    for (let j = 0; j < 5; j++) {
      c.beginPath();
      c.moveTo(-10, 190 + 32 * j);
      c.bezierCurveTo(430, 540 + 80 * sin(t * 0.6) + j * 15, 1150, 10 + j * 53, 1630, 225 + j * 38);
      c.strokeStyle = j === 2 ? '#ffe7aa7d' : '#c5fdff30';
      c.lineWidth = j === 2 ? 2 : 1;
      c.stroke();
    }
  }
  function speech(x, y, w, lines, tailX, tailY, alpha) {
    if (alpha <= 0) return;
    const height = 48 + lines.length * 53;
    c.save();
    c.globalAlpha = alpha;
    const bx = x - w / 2;
    const by = y - height / 2;
    const anchor = Math.max(bx + 56, Math.min(bx + w - 56, tailX));
    const edge = y + (tailY < by ? -1 : 1) * (height / 2 - 8);
    c.fillStyle = '#ffefd1';
    c.beginPath();
    c.roundRect(bx, by, w, height, 36);
    c.shadowColor = '#080f3255';
    c.shadowBlur = 13;
    c.shadowOffsetY = 8;
    c.fill();
    c.shadowColor = 'transparent';
    c.beginPath();
    c.moveTo(anchor - 23, edge);
    c.quadraticCurveTo(anchor, edge + 6, tailX, tailY);
    c.lineTo(anchor + 22, edge);
    c.fill();
    lines.forEach((s, i) => text(s, x, by + 52 + i * 53, 41, '#1c3050', 1));
    c.restore();
  }
  const cue = (t, a, b) => smooth(a, a + 0.3, t) * (1 - smooth(b - 0.32, b, t));
  function rocks(x, y, k) {
    group(x, y, 0, k, () => {
      oval(0, 0, 159, 14, '#9acddd78');
      path('M-151 0 L-81 -53 -48 -52 -19 -103 26 -71 38 -39 97 -61 150 0Z', '#131e39');
      path('M-81 -53 L-100 -10 -151 0 M-19 -103 L-45 -19 -62 -38 M97 -61 L69 -34 150 0Z', '#455975');
    });
  }
  function mist(t, opacity) {
    c.save();
    c.globalAlpha = opacity;
    for (let i = 0; i < 8; i++) {
      const x = 800 + sin(t * 0.33 + i * 3) * 757;
      const y = 336 + i * 58;
      c.save();
      c.translate(x, y);
      c.scale(5, 1);
      glow(0, 0, 159, '#bed0d9');
      c.restore();
    }
    c.restore();
  }
  function sea(t, horizon) {
    rect(0, horizon, W, H - horizon, grad(0, horizon, 0, H, '#58829b', '#215070', '#101e3b'));
    for (let j = 0; j < 126; j++) {
      const x = rand(j + 70) * W + sin(j + t * 1.1) * 17;
      const y = horizon + rand(921 + j) * (H - horizon);
      oval(x, y, 19 + rand(j) * 82, 1.7, '#94ccdc65');
    }
  }
  function pine(x, y, k, col) {
    group(x, y, 0, k, () => {
      path(
        'M-7 0 L-7 -26 -56 -20 -27 -64 -47 -57 -21 -102 -36 -94 -13 -135 -22 -132 0 -189 24 -126 12 -131 42 -85 23 -91 52 -52 31 -62 63 -14 8 -25 8 0Z',
        col,
      );
      path('M-2 -168 L4 -32 M-28 -42 L1 -70 32 -47 M-21 -88 L0 -101 18 -87', null, '#ffe5b825', 2.5);
    });
  }
  function hills(level) {
    const base = 410 + level * 61;
    const col = ['#63577c', '#344c71', '#1d385b', '#0d293e'][level];
    function y(x) {
      return base - 102 * cos(x * 0.004 + level * 0.9) - 47 * sin(x * 0.008 + level) - Math.abs(x - 800) * 0.13;
    }
    c.beginPath();
    c.moveTo(0, 620);
    for (let x = 0; x <= 1620; x += 18) c.lineTo(x, y(x) - rand(x + level) * 14);
    c.lineTo(1620, 620);
    c.fillStyle = col;
    c.fill();
    for (let i = 0; i < 90; i++) {
      const x = i * 18;
      if (y(x) > 588) continue;
      pine(x, y(x) + 6, (0.12 + level * 0.055) * (0.6 + rand(i + 400 * level)), col);
    }
  }
  function boat(x, y, k, t) {
    group(x, y, sin(t * 1.77) * 0.04, k, () => {
      path('M-91 -18 Q-4 -6 94 -24 Q62 20 27 21 L-48 22 Q-77 12 -91 -18Z', '#361e37', gold, 3);
      line(-18, -11, -18, -149, '#331d38', 5);
      path('M-12 -142 Q44 -107 57 -34 Q20 -25 -11 -33Z', grad(10, -131, 0, -22, '#fff0c2', '#ffb265'), gold, 2);
      path('M-24 -123 L-72 -27 -25 -31Z', '#cf6a50', '#ffe5a7', 2);
      path('M-18 -147 Q-46 -157 -64 -141 L-38 -141 -18 -136Z', '#ed705c');
      group(18, -36, 0.05 * sin(t), 1, () => {
        oval(0, 9, 13, 14, '#22436b');
        for (const s of [-1, 1]) oval(s * 11, -20, 6, 6, '#ad603e');
        oval(0, -11, 16, 14, '#db9860');
        oval(7, -7, 8, 6, '#ffda9b');
        for (const ex of [-3, 10]) oval(ex, -14, 1.9, 2.5, ink);
        oval(8, -9, 3, 2, ink);
        oval(0, 2, 15, 4, '#ee523d');
        path('M-9 0 Q-21 -6 -33 0 L-22 4 -28 7 -10 5Z', '#ea4b39');
      });
      line(73, -16, 73, -57, ink, 4);
      glow(73, -54, 59);
      oval(73, -54, 8, 11, '#ffef98');
      for (let i = 0; i < 5; i++) oval(-14 + i * 3, 32 + i * 9, 90 - i * 12, 2.4, '#ffcf8a5a');
    });
  }
  function lost(t) {
    const fog = smooth(0.65, 4, t);
    const near = smooth(1, 6.6, t);
    rect(0, 0, W, H, sky('#172a4d', '#577092', '#dc9d95'));
    stars(t, 85, 400);
    moon(312, 208, 96);
    hills(0);
    sea(t, 458);
    c.save();
    c.globalAlpha = 1 - smooth(1.2, 4.1, t);
    rocks(1322, 471, 1.13);
    rect(1291, 257, 51, 176, ivory);
    for (let i = 0; i < 3; i++) rect(1291, 283 + i * 56, 51, 24, '#b95443');
    rect(1278, 248, 78, 10, ink);
    rect(1290, 204, 54, 44, gold);
    path('M1272 202 L1317 167 1363 202Z', ink);
    glow(1317, 225, 95);
    group(1317, 224, sin(t * 1.4) * 0.23, 1, () =>
      path('M0 0 L-1030 -98 -1030 98Z', grad(0, 0, -1030, 0, '#fff6beac', '#fff6be00')),
    );
    c.restore();
    rect(0, 0, W, H, 'rgba(46,65,90,' + fog * 0.7 + ')');
    mist(t, 0.45 + 0.53 * fog);
    const x = 306 + 531 * near - 136 * smooth(5.5, 7.4, t);
    const y = 655 + 23 * sin(t * 2.45) + 18 * cos(t * 3.2);
    group(x, y, 0.12 * sin(t * 2) + 0.18 * smooth(5.15, 5.9, t), 1, () => boat(0, 0, 1.62 + 0.33 * near, t));
    rocks(1476 - near * 288, 719, 1.67);
    rocks(145 - near * 92, 842, 1.45);
    mist(t + 6, 0.49 * fog);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.9;
      c.beginPath();
      c.moveTo(0, 742 + i * 30);
      for (let j = 0; j <= 80; j++) c.lineTo(j * 20, 747 + i * 30 + 20 * sin(j * 0.29 + t * 2 + a));
      c.strokeStyle = '#acc9d865';
      c.lineWidth = 3;
      c.stroke();
    }
    speech(449, 237, 517, ['あれ？　とうだいが', 'みえないよ……'], x + 45, y - 124, cue(t, 2.05, 5.55));
    if (t > 5.45) {
      const p = smooth(5.45, 7.9, t);
      glow(989, 600, 170 * p);
      sparkle(989, 600, 27 * p);
      for (let i = 0; i < 9; i++) sparkle(989 + 37 * i, 600 - 36 * sin(i * 0.4), 13 * smooth(0.1, 0.42, p - i * 0.07));
    }
  }
  function rescue(t) {
    const sail = smooth(2, 9.3, t);
    rect(0, 0, W, H, sky('#0c1639', '#233e67', '#a1848d', '#f8ae7a'));
    moon(1330, 214, 99);
    stars(t, 91, 444);
    for (let j = 0; j < 3; j++) hills(j);
    sea(t, 561);
    rocks(568, 789, 1.14);
    rocks(1153, 597, 0.57);
    c.save();
    c.globalAlpha = smooth(4.6, 7.6, t);
    group(1440, 558, 0, 0.75, () => {
      rocks(0, 0, 1.2);
      rect(-25, -222, 50, 183, ivory);
      for (let i = 0; i < 3; i++) rect(-25, -200 + i * 54, 50, 24, '#b95443');
      rect(-40, -232, 80, 11, ink);
      rect(-26, -278, 52, 46, gold);
      path('M-44 -278 L0 -314 44 -278Z', ink);
      glow(0, -252, 114);
    });
    c.restore();
    mist(t, 0.82 * (1 - smooth(0.5, 6, t)));
    const x = 207 + 87 * t;
    const y = 279 + sin(t * 1.14) * 33;
    whale(x, y, 0.96, -0.035 + 0.085 * cos(t * 1.2), t);
    for (let i = 0; i < 49; i++) {
      const z = i / 48;
      const u = 264 + z * 1180;
      const v = 715 - 88 * sin(z * PI) + 17 * cos(2 * TAU * z + t * 0.76);
      const light = smooth(0, 0.52, t - z * 6.5 + 0.7) * (1 - smooth(0.1, 0.32, sail - z));
      if (light <= 0) continue;
      c.save();
      c.globalAlpha = light;
      glow(u, v, 47);
      sparkle(u, v, 9 + 5 * sin(i + t * 3));
      oval(u, v + 17, 15, 2, gold);
      c.restore();
    }
    const shipX = 198 + sail * 1170;
    const shipY = 685 + 11 * sin(t * 2.2) - 57 * sin(sail * PI);
    boat(shipX, shipY, 1.1, t);
    speech(1148, 201, 531, ['もう だいじょうぶよ。', 'わたしに ついてきて。'], x + 262, y + 30, cue(t, 0.16, 4.18));
    speech(1200, 470, 460, ['ほら、みえてきた。'], x + 249, y + 56, cue(t, 7.34, 10.48));
  }
  function shadow(x, y, k, t, open) {
    group(x, y, 0.035 * sin(t * 1.7), k, () => {
      const violet = grad(0, -160, 0, 180, '#59447a', '#251a46', '#110e29');
      group(287, 49, -0.24 * sin(t * 2), 1, () => {
        path(
          'M-51 -20 Q54 -8 83 -92 Q112 -160 192 -151 Q185 -83 123 -57 Q201 -55 228 19 Q146 42 87 -15 Q18 91 -50 55Z',
          violet,
          '#b68dc9',
          3,
        );
      });
      path(
        'M-343 18 C-332 -161 -106 -213 35 -139 C133 -87 200 24 316 22 Q333 87 211 119 C102 148 0 198 -183 164 Q-327 139 -343 18Z',
        violet,
        '#b7a1d8',
        4,
      );
      path('M-261 -67 Q-107 -203 23 -106 Q-94 -155 -261 -67 M-193 113 Q-55 172 117 123 Q-64 201 -193 113', '#9273af66');
      for (let i = 0; i < 27; i++) oval(-134 + rand(i + 701) * 245, -74 + rand(i) * 145, 2 + rand(i) * 3, 3, '#b791cb55');
      group(32, 78, 0.17 * sin(t * 2), 1, () => path('M-54 0 Q24 120 163 119 Q121 41 58 -7', '#231737', '#9980ba', 3));
      oval(-301, 44, 43, 6 + 78 * open, '#100a25');
      oval(-301, 53, 30, 3 + 54 * open, '#09091e');
      glow(-192, -30, 58, '#ff8841');
      oval(-192, -30, 24, 19, '#ffcf77');
      oval(-202, -28, 10, 14, '#31162d');
      path('M-232 -63 Q-177 -30 -144 -50 Q-199 -44 -232 -78Z', '#170f31');
    });
  }
  function clash(t) {
    const pull = smooth(3.3, 8.2, t);
    const burst = smooth(8.31, 8.97, t);
    const fall = smooth(10.2, 14, t);
    rect(0, 0, W, H, sky('#100f30', '#372858', '#795982', '#ed9178'));
    stars(t, 196, 788);
    moon(345, 192, 105);
    wind(t);
    for (let i = 0; i < 5; i++) cloud(i * 397 + 46 * sin(t * 0.37 + i), 747 + cos(i) * 89, 1.52, '#443966', '#bd88a250');
    const x = 374 + t * 16 + 189 * fall;
    const y = 516 + sin(t * 1.1) * 21 + 457 * fall;
    const vx = 2071 - 838 * smooth(0.9, 3.73, t) + 782 * smooth(8.55, 11.2, t);
    const vy = 271 + sin(t) * 16;
    whale(x, y, 1.02, 0.07 * sin(t * 1.5) - 0.18 * pull + 0.95 * fall, t, 1 - 0.9 * pull, 1 - pull);
    if (t < 2.4) {
      c.save();
      c.globalAlpha = cue(t, 0.44, 2.35);
      glow(1260, 196, 67, '#ffc077');
      oval(1260, 196, 21, 13, gold);
      oval(1254, 196, 8, 11, ink);
      c.restore();
    }
    shadow(vx, vy, 1.06, t, smooth(3, 4.5, t) * (1 - burst));
    if (t > 3 && t < 8.92) {
      c.save();
      c.globalAlpha = cue(t, 3, 8.92);
      for (let i = 0; i < 10; i++) {
        const q = (i * 0.1 + t * 0.45) % 1;
        const rad = 105 * (1 - q) + 9;
        c.beginPath();
        c.ellipse(lerp(x + 42, vx - 319, q), lerp(y - 57, vy + 42, q), rad * 0.32, rad, 0.32, 0, TAU);
        c.strokeStyle = '#dacaff73';
        c.lineWidth = 2.3;
        c.stroke();
      }
      c.restore();
    }
    for (let i = 0; i < 100; i++) {
      const q = smooth(3.38 + rand(i) * 3.21, 8.31, t);
      if (!q) continue;
      const r = rand(i + 308);
      const a = i * 2.4;
      const launch = clamp((t - 8.49 - rand(i + 504) * 0.56) / 4.22);
      const px = lerp(x - 140 + rand(i + 953) * 210, 768 + cos(a) * r * 89, q);
      const py = lerp(y - 74, 342 + sin(a) * r * 71, q) + sin(q * TAU + a) * 42 * sin(q * PI);
      const xp = lerp(px, 766, burst) + cos(a) * (400 + 960 * r) * launch;
      const yp = lerp(py, 344, burst) + sin(a) * (290 + 510 * r) * launch + 1160 * launch ** 2 - 440 * launch;
      if (yp > 930 || xp < 0 || xp > W) continue;
      c.save();
      c.globalAlpha = clamp(q * 5);
      if (i % 3 === 0) {
        glow(xp, yp, 33);
        star(xp, yp, 8 + r * 7, a + t);
      } else sparkle(xp, yp, 6 + r * 6);
      c.restore();
    }
    if (t > 7.67 && t < 10.8) {
      const v = smooth(7.67, 8.48, t);
      const p = smooth(8.48, 10.8, t);
      c.save();
      c.globalAlpha = 1 - p;
      for (let j = 0; j < 48; j++) {
        const a = j * 2.4;
        const q = rand(j + 120);
        const d = clamp(v * 1.5 - q * 0.52);
        c.beginPath();
        c.moveTo(x + 59, y - 137);
        c.quadraticCurveTo(x + 132, y - 344, lerp(x + 59, 771, d) + d * (q - 0.5) * 104, lerp(y - 137, 334, d) - sin(d * PI) * 142);
        c.strokeStyle = j % 2 ? '#c1faff9a' : '#58cee98a';
        c.lineWidth = 2 + q * 4;
        c.stroke();
        oval(768 + cos(a) * p * 380 * q, 327 + sin(a) * p * 235 + 330 * p * p, 5, 10, '#ccffff');
      }
      c.restore();
      const shine = sin(PI * smooth(8.27, 9.69, t));
      if (shine > 0.001) {
        glow(766, 340, 530 * shine);
        sparkle(766, 340, 161 * shine, ivory, 0.24);
      }
    }
    for (let i = 0; i < 5; i++) cloud(i * 460 - 60, 943 - 115 * fall + 44 * cos(i), 1.28, '#121c3d', '#786092');
    speech(433, 259, 364, ['あっ、ほしが！'], x + 184, y - 49, cue(t, 4.6, 7.35));
  }
  function shower(t) {
    rect(0, 0, W, H, sky('#161639', '#474579', '#eba17d', '#ffc28a'));
    stars(t, 121, 422);
    moon(1263, 184, 81);
    for (let j = 0; j < 4; j++) hills(j);
    sea(t, 591);
    for (let j = 0; j < 37; j++) {
      const x = rand(j + 98) * 1610;
      const y = 746 + cos(j * 0.48) * 98;
      if (x < 460 || x > 1030) pine(x, y, 1 + rand(j) * 0.86, '#132843');
    }
    path('M0 588 Q278 568 421 682 Q580 810 954 753 Q1186 629 1610 673 L1610 900 0 900Z', '#123746');
    path('M425 900 Q617 798 979 788 Q1256 775 1479 665 Q1354 812 1095 842 L910 900Z', '#bb8a78');
    pine(296, 810, 2.84, '#0b2336');
    pine(60, 865, 1.93, '#101a34');
    for (let i = 0; i < 62; i++) {
      const u = clamp((t - rand(i) * 2.65) / 2.19);
      const x = rand(i + 61) * 1630 - 255 * u;
      const y = -109 + u * (473 + rand(i + 193) * 357);
      if (u > 0 && u < 1) comet(x, y, 0.36 + rand(i) * 0.59, 1.89, t);
    }
    for (const [i, x, y] of [
      [0, 220, 563],
      [1, 856, 663],
      [2, 1114, 795],
    ]) {
      const q = smooth(0.65 + i * 0.86, 2.57 + i * 0.86, t);
      const a = x + 265 * (1 - q);
      const b = lerp(-84, y, q);
      if (q < 0.99) comet(a, b, 1.32, 1.91, t);
      else {
        glow(x, y, 99);
        star(x, y, 25 + 0.9 * sin(t * 4), 0.25);
        ring(x, y, 32 + ((t * 63) % 84), '#ffe09058', 2);
      }
    }
  }
  function lake(t) {
    rect(0, 0, W, H, sky('#132344', '#505782', '#f4a482', '#ffe2a1'));
    stars(t, 123, 426);
    moon(1145, 316, 141);
    for (let j = 0; j < 4; j++) hills(j);
    rect(0, 559, W, 352, grad(0, 559, 0, 900, '#4d7392', '#174363', '#09243a'));
    for (let i = 0; i < 171; i++) {
      const d = rand(i + 64);
      const y = 560 + d * 340;
      oval(
        i % 3 ? rand(i + 90) * W : 1140 + sin(i * 17) * d * 160 + 12 * sin(t + i),
        y,
        7 + rand(i) * 93,
        1 + rand(i + 91) * 2.5,
        i % 3 ? '#9de4ef40' : '#ffd89791',
      );
    }
    for (let i = 0; i < 13; i++) {
      const p = clamp((t - 0.11 * i) / 2.65);
      if (p > 0 && p < 1) comet(200 + rand(i + 26) * 1420 - 198 * p, 10 + p * (430 + rand(i + 670) * 123), 0.77, 1.99, i + t);
    }
    const drop = smooth(0.25, 1.96, t);
    const settle = smooth(1.98, 3.05, t);
    const x = 963 - 42 * drop + sin(t * 0.6) * 21;
    const y = -218 + 950 * drop - 160 * settle + sin(t * 2) * 6;
    c.save();
    c.beginPath();
    c.rect(0, -400, W, 1052);
    c.clip();
    c.translate(x, y);
    c.scale(-1, 1);
    whale(0, 0, 0.99, -0.47 * (1 - drop) + 0.052, t, 0.2 + 0.42 * smooth(5.1, 5.45, t), 0);
    c.restore();
    if (t > 1.54) {
      const p = clamp((t - 1.54) / 2.4);
      for (let i = 0; i < 80; i++) {
        const a = rand(i + 61) * 2 - 1;
        const dy = 4 * p * (1 - p) * (100 + 200 * rand(i + 258));
        oval(x + a * (192 + 259 * p), 647 - dy, 7 * (1 - p), 16 * (1 - p), '#9ce1ed');
      }
      for (let i = 0; i < 8; i++) {
        const u = ((t - 1.54) * 0.27 + i * 0.125) % 1;
        c.save();
        c.globalAlpha = (1 - u) * 0.7;
        c.beginPath();
        c.ellipse(x, 655, 170 + 306 * u, 6 + 51 * u, 0, 0, PI);
        c.strokeStyle = '#c4f0ed';
        c.lineWidth = 3.5;
        c.stroke();
        c.restore();
      }
    }
    if (t > 3.2) {
      const p = smooth(3.2, 8.1, t);
      boat(104 + p * 413, 740 - 25 * p + sin(t * 2.3) * 5, 0.8 + 0.16 * p, t);
      const q = smooth(4, 8, t);
      const px = 1180 - 556 * q;
      const py = 16 + 568 * q + sin(t * 2) * 11;
      glow(px, py, 115);
      star(px, py, 23, 0.1 + sin(t) * 0.24);
    }
    for (let k = 0; k < 2; k++) {
      group(k ? W : 0, 0, 0, 1, () => {
        if (k) c.scale(-1, 1);
        path('M0 519 Q77 655 144 743 T415 872 L443 900 0 900Z', '#06182d');
        for (let i = 0; i < 8; i++) pine(i * 38 - 6, 721 + i * 24, 2.6 - 0.29 * i + rand(i + 9) * 0.31, '#0a1c32');
        for (let i = 0; i < 38; i++) {
          const rx = rand(i + 342) * 365;
          const ry = 880 - rand(i + 789) * 116;
          group(rx, ry, sin(i) * 0.6, 0.45 + rand(i + 188) * 0.83, () => {
            path('M0 85 Q-24 38 -8 -12 Q21 5 0 85Z', i % 2 ? '#164259' : '#12314a', '#5fac9e80', 1.5);
          });
        }
      });
    }
    for (let j = 0; j < 42; j++) {
      const fx = rand(154 + j) * W;
      const fy = 440 + 320 * rand(23 + j) + sin(t * 1.5 + j) * 10;
      if (fx > 520 && fx < 1110) continue;
      glow(fx, fy, 12);
      oval(fx, fy, 2.5, 2.5, gold);
    }
    speech(429, 345, 562, ['……あなた、', 'さっきの ふねの……'], 690, 560, cue(t, 5.2, 8.55));
    const end = smooth(8.7, 10.5, t);
    if (end > 0) {
      c.save();
      c.globalAlpha = end;
      rect(0, 0, W, 479, grad(0, 0, 0, 479, '#091935ed', '#102247dd', '#0f1d3e00'));
      text('アストラの', 800, 169, 44, gold, 13);
      text('ほしぞらじま', 800, 275, 94, ivory, 16);
      for (const k of [-1, 1]) {
        line(800 + k * 166, 170, 800 + k * 281, 170, gold, 1.4);
        sparkle(800 + 300 * k, 170, 10);
      }
      c.restore();
    }
  }
  function aurora(t, alpha = 0.65) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 84; i++) {
        const u = i / 84;
        const wave = sin(u * 6 + t * 0.4 + j * 1.6) + 0.35 * sin(u * 13 - t * 0.6);
        const y = 260 + wave * 68 + j * 70;
        const g = grad(0, y - 220, 0, y, '#352a8000', j ? '#7d62ff66' : '#3eead17a', '#6cffc900');
        c.globalAlpha = alpha * (0.55 + 0.3 * cos(u * 20 + t));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(u * W, y);
        c.lineTo((u + 0.015) * W, y + 6);
        c.lineTo((u + 0.11) * W, y - 220);
        c.lineTo((u + 0.095) * W, y - 220);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
  }
  function drawSkyConstellation(points, x, y, k, t) {
    c.save();
    c.lineWidth = 2.6;
    c.strokeStyle = '#fff0b2c4';
    c.lineJoin = 'round';
    c.beginPath();
    for (const [px, py] of points) c.lineTo(x + px * k, y + py * k);
    c.stroke();
    for (const [px, py] of points) {
      glow(x + px * k, y + py * k, 24);
      sparkle(x + px * k, y + py * k, 9 + 2 * sin(t * 2.5 + px * 2));
    }
    c.restore();
  }
  function epilogue(t) {
    const { count = 0, found = {} } = getState() || {};
    const info = progressSummary(count, found) || progressSummary(1, found);
    const { tier, finders, headline, subline } = info;
    const appear = smooth(0, 0.9, t);

    if (tier === 1) {
      rect(0, 0, W, H, sky('#112042', '#354f7a', '#b68989', '#f1c794'));
      stars(t, 150, 460);
      moon(270, 196, 90);
      for (let j = 0; j < 4; j++) hills(j);
      rect(0, 540, W, 360, grad(0, 540, 0, 900, '#4d7c9c', '#1c4d70', '#0b2740'));
      for (let i = 0; i < 110; i++) {
        const d = rand(i + 20);
        oval(rand(i + 50) * W, 550 + d * 320, 12 + rand(i) * 70, 1.8, i % 3 ? '#9fe8f242' : '#ffe29c77');
      }
      // 集まった星が湖のまわりで光る
      const shown = Math.min(info.count, 24);
      for (let i = 0; i < shown; i++) {
        const a = (i / Math.max(1, shown)) * PI;
        const sx = 800 + cos(a - PI) * (310 + rand(i + 3) * 260);
        const sy = 485 - sin(a) * (150 + rand(i + 19) * 140) + sin(t * 2 + i) * 9;
        glow(sx, sy, 34);
        star(sx, sy, 10 + rand(i) * 6, t * 0.6 + i);
      }
      c.save();
      c.beginPath();
      c.rect(0, 0, W, 608);
      c.clip();
      whale(830, 512 + sin(t * 1.8) * 10, 0.92, 0.04 * sin(t * 1.4), t, 0.85, Math.min(0.45, info.count / 30));
      c.restore();
      for (let i = 0; i < 5; i++) {
        const u = ((t * 0.24 + i * 0.2) % 1);
        c.save();
        c.globalAlpha = (1 - u) * 0.65;
        c.beginPath();
        c.ellipse(830, 595, 180 + 250 * u, 8 + 34 * u, 0, 0, PI);
        c.strokeStyle = '#c4f8f5';
        c.lineWidth = 3;
        c.stroke();
        c.restore();
      }
    } else if (tier === 2) {
      rect(0, 0, W, H, sky('#132450', '#38578e', '#cc908d', '#ffd39d'));
      stars(t, 190, 480);
      moon(270, 185, 86);
      // 虹
      c.save();
      c.globalAlpha = 0.72;
      const colors = ['#ff8596', '#ffc76b', '#fff59c', '#74ecd0', '#96adff'];
      colors.forEach((col, i) => {
        c.strokeStyle = col;
        c.lineWidth = 14;
        c.beginPath();
        c.arc(820, 560, 420 - i * 16, PI, TAU);
        c.stroke();
      });
      c.restore();
      for (let j = 0; j < 4; j++) hills(j);
      rect(0, 540, W, 360, grad(0, 540, 0, 900, '#4f85a6', '#1e5478', '#0c2842'));
      const wx = 820 + sin(t * 0.9) * 32;
      const wy = 486 + sin(t * 1.8) * 10;
      whale(wx, wy, 0.92, -0.05 + 0.05 * cos(t * 1.5), t, 1, 0.68);
      // 潮吹き＋星しぶき
      for (let i = 0; i < 34; i++) {
        const f = (t * 0.6 + i / 34) % 1;
        const side = i % 2 ? 1 : -1;
        const sx = wx + 88 + side * (16 + 175 * f) * (0.55 + 0.5 * rand(i));
        const sy = wy - 108 - 255 * f * (1 - f * 0.58) + 90 * f * f;
        c.save();
        c.globalAlpha = 1 - f * 0.92;
        glow(sx, sy, 24, '#a7f6ff');
        if (i % 3 === 0) sparkle(sx, sy, 11, gold);
        else oval(sx, sy, 6, 10, '#d2fcff');
        c.restore();
      }
      for (let i = 0; i < 24; i++) {
        const fx = 120 + rand(i + 80) * 1360;
        const fy = 430 + rand(i + 150) * 200 + sin(t * 2 + i) * 12;
        glow(fx, fy, 16, '#ffe97a');
        oval(fx, fy, 3.2, 3.2, '#fff9bd');
      }
    } else if (tier === 3) {
      rect(0, 0, W, H, sky('#0d163c', '#263a75', '#685999', '#e59c8b'));
      aurora(t, 0.6);
      stars(t, 240, 620);
      moon(260, 178, 84);
      wind(t);
      for (let i = 0; i < 6; i++) {
        cloud(((i * 340 - t * 24 + 2400) % 2100) - 240, 560 + (i % 2) * 85, 1.12 + (i % 3) * 0.14, '#364d84', '#ffe9be66');
      }
      const wx = 780 + sin(t * 0.8) * 56;
      const wy = 365 + sin(t * 1.5) * 22;
      whale(wx, wy, 1.05, -0.06 + 0.05 * cos(t * 1.4), t, 1, 0.9);
      for (let i = 0; i < 18; i++) {
        const px = wx - 220 - i * 32;
        const py = wy + 40 + sin(t * 2 + i * 0.6) * 28;
        if (px < 50) continue;
        glow(px, py, 24);
        sparkle(px, py, 7 + (i % 3) * 3);
      }
      for (let i = 0; i < 4; i++) {
        cloud(210 + i * 410 + sin(t * 0.5 + i) * 18, 700 + (i % 2) * 36, 1.05, '#f2e8ff', '#ffd9987a');
      }
    } else {
      rect(0, 0, W, H, sky('#091030', '#1d2b64', '#5c468c', '#d58b8b'));
      aurora(t, 0.88);
      stars(t, 320, 680);
      moon(250, 172, 80);
      // 戻ってきた星座たち
      drawSkyConstellation(
        [
          [-1, 1],
          [-1.5, 0],
          [-1, -2],
          [0, -0.5],
          [1, -2],
          [1.5, 0],
          [1, 1],
          [-1, 1],
        ],
        460,
        245,
        46,
        t,
      );
      drawSkyConstellation(
        [
          [-2, 1],
          [2, 1],
          [3, 0],
          [-3, 0],
          [-2, 1],
          [0, 1],
          [0, -2],
          [2, 0],
        ],
        1205,
        245,
        40,
        t,
      );
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.25 + i * 0.19) % 1;
        comet(1560 - p * 1400, 90 + p * 360 + (i % 3) * 70, 0.65, 1.85, t + i);
      }
      for (let j = 0; j < 4; j++) hills(j);
      rect(0, 585, W, 315, grad(0, 585, 0, 900, '#365e8a', '#16395e', '#091b33'));
      // 仲直りして星が灯った黒いクジラ（左上で優しく微笑みながら並んで泳ぐ）
      group(435 + sin(t * 0.8 + 1) * 20, 322 + sin(t * 1.4 + 0.8) * 12, 0.04 * cos(t * 1.2), 0.66, () => {
        c.scale(-1, 1);
        const violet = grad(0, -160, 0, 180, '#695391', '#2f2357', '#171336');
        group(287, 49, -0.22 * sin(t * 2), 1, () => {
          path(
            'M-51 -20 Q54 -8 83 -92 Q112 -160 192 -151 Q185 -83 123 -57 Q201 -55 228 19 Q146 42 87 -15 Q18 91 -50 55Z',
            violet,
            '#c9aee6',
            3,
          );
        });
        path(
          'M-343 18 C-332 -161 -106 -213 35 -139 C133 -87 200 24 316 22 Q333 87 211 119 C102 148 0 198 -183 164 Q-327 139 -343 18Z',
          violet,
          '#d1bce8',
          4,
        );
        group(32, 78, 0.16 * sin(t * 2), 1, () => path('M-54 0 Q24 120 163 119 Q121 41 58 -7', '#2b1e48', '#b19ad4', 3));
        // やさしい丸い目と笑顔
        oval(-192, -16, 17, 19, '#ffe294');
        oval(-196, -18, 7, 9, '#2a1638');
        oval(-189, -22, 4, 4, '#ffffff');
        oval(-176, 18, 22, 9, '#d68cc288');
        path('M-266 36 Q-222 58 -184 36', null, '#d7c4ed', 5);
        // 仲直りして分けてもらった星たち
        const sdots = [
          [-95, -75],
          [-25, -92],
          [38, -58],
          [102, -32],
          [20, -14],
        ];
        for (let i = 0; i < sdots.length; i++) {
          const [sx, sy] = sdots[i];
          if (i) line(...sdots[i - 1], sx, sy, '#ffeab099', 2);
          glow(sx, sy, 28, '#ffd978');
          sparkle(sx, sy, 11, gold);
        }
      });
      whale(1070 + sin(t * 0.9) * 24, 405 + sin(t * 1.6) * 14, 0.9, -0.05 + 0.04 * cos(t * 1.3), t, 1, 1);
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * TAU + t * 0.2;
        const sx = 820 + cos(a) * (350 + 95 * sin(i * 3));
        const sy = 380 + sin(a) * (170 + 45 * cos(i * 2));
        glow(sx, sy, 24);
        star(sx, sy, 9 + (i % 4) * 2.5, t + i);
      }
    }

    // すでに星を見つけた仲間たちのメダル
    if (finders.length) {
      const gap = 112;
      const startX = 800 - ((finders.length - 1) * gap) / 2;
      const cy = 626;
      c.save();
      c.globalAlpha = appear;
      finders.forEach((av, i) => {
        const mx = startX + i * gap;
        const my = cy + sin(t * 2.4 + i * 0.9) * 6;
        glow(mx, my, 48, '#ffd978');
        oval(mx, my, 38, 38, '#13244ce6');
        ring(mx, my, 38, gold, 2.6);
        emoji(av, mx, my + 2, 42);
        star(mx + 29, my - 26, 12, t + i);
      });
      c.restore();
    }

    // 上部中央の進行度バッジ（右上の操作ボタンと重ならない位置）
    c.save();
    c.globalAlpha = appear;
    c.fillStyle = '#0f1c3ee0';
    c.strokeStyle = gold;
    c.lineWidth = 2.4;
    c.beginPath();
    c.roundRect(655, 56, 290, 68, 34);
    c.fill();
    c.stroke();
    text(`★ ${info.count} / 100`, 800, 91, 34, gold, 2);
    c.restore();

    // 下部の絵本文ボックス
    c.save();
    c.globalAlpha = appear;
    c.fillStyle = '#0c1836e3';
    c.strokeStyle = '#ffe39a9c';
    c.lineWidth = 2.2;
    c.beginPath();
    c.roundRect(150, 694, 1300, 152, 34);
    c.fill();
    c.stroke();
    text(headline, 800, 748, 42, ivory, 2);
    text(subline, 800, 806, 28, gold, 1.5);
    for (const side of [-1, 1]) sparkle(800 + side * 612, 770, 11, gold);
    c.restore();
  }

  function cover(t) {
    rect(0, 0, W, H, sky('#192e4c', '#102444', '#071929'));
    stars(t, 125, H);
    for (const r of [240, 275, 294]) ring(800, 430, r, '#d7ae6380', 2);
    for (let i = 0; i < 60; i++) {
      const a = (TAU * i) / 60;
      const r = i % 5 ? 282 : 274;
      line(800 + cos(a) * r, 430 + sin(a) * r, 800 + cos(a) * 294, 430 + sin(a) * 294, gold, 1.35);
    }
    group(800, 430, 0, 1, () => {
      path(
        'M-198 50 Q-116 66 -92 -65 Q-194 -86 -203 -163 Q-137 -163 -93 -112 Q-66 -178 -17 -180 Q-1 -94 -66 -64 Q-69 6 -33 26 Q98 92 176 -52 Q203 -3 172 70 Q98 222 -84 143 Q-151 118 -198 50Z',
        grad(0, -174, 0, 155, '#fff5aa', '#c9904b', '#ffe3a1'),
      );
      path('M-146 68 Q43 204 163 2', null, '#776145', 3);
      oval(120, 60, 6, 6, ink);
      glow(21, -47, 100);
      sparkle(21, -47, 48);
      sparkle(100, -124, 13);
    });
    text('アストラの   ほしぞらじま', 800, 791, 42, gold, 8);
    text('A S T R A', 800, 78, 24, gold, 8);
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        group(800 + k * 738, 450 + j * 380, k < 0 ? 0 : PI, 1, () => {
          if (j * k < 0) c.scale(1, -1);
          path('M0 154 L0 0 153 0 M0 75 Q8 8 75 0 M0 126 Q38 24 126 0', null, '#cfac6a', 2);
          sparkle(32, 32, 12);
        });
      }
    }
  }

  const a = make(W, H);
  const b = make(W, H);
  const scenes = [cover, lost, rescue, clash, shower, lake, epilogue];

  function spread(out, i, t) {
    const ctx = c;
    c = out.getContext('2d');
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    scenes[i](t);
    c.drawImage(grain, 0, 0, W, H);
    if (i) {
      const paper = grad(0, 0, W, 0, '#dfbc83', '#fff1cd', '#e7c695', '#fff3d5', '#e4c28c');
      for (const [x, y, w, h] of [
        [0, 0, W, 22],
        [0, 878, W, 22],
        [0, 0, 27, H],
        [1573, 0, 27, H],
      ])
        rect(x, y, w, h, paper);
      c.strokeStyle = '#ffdf9280';
      c.lineWidth = 1.4;
      c.strokeRect(40, 35, 1520, 830);
      c.save();
      c.globalAlpha = i === 5 ? 1 - 0.75 * smooth(7.2, 10, t) : i === 6 ? 0.35 : 1;
      rect(
        703,
        0,
        194,
        H,
        grad(703, 0, 897, 0, '#0a112500', '#060f2212', '#040d2055', '#08102211', '#08102200'),
      );
      rect(792, 0, 18, H, grad(792, 0, 810, 0, '#00000000', '#100f1e5c', '#fffbd024', '#00000000'));
      c.restore();
      for (const x of [55, 1545]) for (const y of [49, 851]) sparkle(x, y, 8);
    } else {
      c.lineWidth = 2;
      c.strokeStyle = '#d9ae6d';
      c.strokeRect(32, 30, 1536, 840);
    }
    c.restore();
    c = ctx;
  }

  function turn(p) {
    const x = 1790 - p * 2100;
    const tilt = 164 * sin(p * PI);
    const width = 270 * sin(p * PI);
    c.drawImage(b, 0, 0);
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(x + tilt, 0);
    c.lineTo(x - tilt, H);
    c.lineTo(0, H);
    c.clip();
    c.drawImage(a, 0, 0);
    c.restore();
    c.save();
    c.transform(1, 0, (-2 * tilt) / H, 1, x + tilt, 0);
    rect(0, 0, 150, H, grad(0, 0, 150, 0, '#050b21aa', '#080c2200'));
    if (width > 1) {
      rect(-width, 0, width, H, grad(-width, 0, 0, 0, '#997454', '#e6c393', '#fff3d1', '#ffeabc', '#c09667'));
      rect(-width + 12, 0, 2, H, '#96745080');
      rect(-width + 17, 0, 1, H, '#96745080');
      rect(-width - 78, 0, 78, H, grad(-width - 78, 0, -width, 0, '#120c2400', '#110d2377'));
    }
    c.restore();
  }

  return function render(sec) {
    const { count = 0 } = getState() || {};
    const hasEpilogue = count > 0;
    const t = Math.max(0, sec);
    const times = hasEpilogue ? [0, 2.35, 11, 23, 37, 43, BOOK_DURATION + EPILOGUE_TURN] : [0, 2.35, 11, 23, 37, 43];
    const index = times.filter((start) => start <= t).length - 1;
    const next = times[index + 1] ?? 999999;
    const p = smooth(next - 1, next, t);
    c.save();
    c.scale(canvas.width / W, canvas.height / H);
    spread(a, index, t - times[index]);
    if (p > 0 && index + 1 < scenes.length) {
      spread(b, index + 1, 0);
      turn(p);
    } else {
      c.drawImage(a, 0, 0);
    }
    c.restore();
  };
}
