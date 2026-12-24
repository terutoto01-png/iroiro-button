// おまちの かぐやさんの かぐの え。art.js の furArt と おなじ やくそく（ひだりした = (0, 0)、うえは マイナス、1ます = u）
import { TAU, box, dot, line, oval, poly } from './draw.js?v=10';
const RAIN = ['#ff6b6b', '#ff9f45', '#ffd23f', '#6bcb77', '#4d96ff', '#a77be0'];
const star = (g, x, y, r, c, a = 0) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const b = a - Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); };
const eye = (g, x, y, r) => { dot(g, x, y, r, '#2b2430'); dot(g, x - r * 0.3, y - r * 0.35, r * 0.35, '#fff'); };

export const TOWN_FUR = {
  thorse(g, u, o) { // ゆらゆら うま
    g.save(); g.translate(0.5 * u, 0); g.rotate(Math.sin((o.t || 0) / 700) * 0.04); g.translate(-0.5 * u, 0);
    g.strokeStyle = '#c0563f'; g.lineWidth = 0.08 * u; g.lineCap = 'round'; g.beginPath(); g.arc(0.5 * u, -0.86 * u, 0.82 * u, Math.PI * 0.32, Math.PI * 0.68); g.stroke();
    for (const x of [0.3, 0.66]) line(g, '#e0b27a', 0.1 * u, x * u, -0.12 * u, (x + (x < 0.5 ? 0.05 : -0.03)) * u, -0.42 * u);
    line(g, '#7a4a30', 0.08 * u, 0.2 * u, -0.56 * u, 0.1 * u, -0.42 * u, 0.1 * u, -0.28 * u);
    oval(g, 0.48 * u, -0.52 * u, 0.31 * u, 0.18 * u, '#f2cb94'); poly(g, '#f2cb94', 0.6 * u, -0.6 * u, 0.7 * u, -0.98 * u, 0.84 * u, -0.9 * u, 0.78 * u, -0.5 * u);
    oval(g, 0.82 * u, -0.95 * u, 0.17 * u, 0.12 * u, '#f2cb94', 0.35); oval(g, 0.93 * u, -0.9 * u, 0.07 * u, 0.07 * u, '#fff0d8'); poly(g, '#f2cb94', 0.7 * u, -1.04 * u, 0.73 * u, -1.2 * u, 0.8 * u, -1.05 * u);
    for (let k = 0; k < 5; k++) dot(g, (0.6 + k * 0.025) * u, (-0.62 - k * 0.1) * u, 0.075 * u, '#7a4a30'); eye(g, 0.82 * u, -0.98 * u, 0.026 * u);
    box(g, 0.34 * u, -0.72 * u, 0.24 * u, 0.2 * u, 0.06 * u, '#4d96ff'); box(g, 0.34 * u, -0.72 * u, 0.24 * u, 0.05 * u, 0.02 * u, '#ffd23f'); g.restore();
  },
  tjuke(g, u, o) { // ジュークボックス
    const t = o.t || 0, on = o.on;
    box(g, 0.1 * u, -0.1 * u, 0.8 * u, 0.1 * u, 0.03 * u, '#5c3424'); box(g, 0.08 * u, -1.36 * u, 0.84 * u, 1.3 * u, [0.42 * u, 0.42 * u, 0.06 * u, 0.06 * u], '#b5493c');
    const c = on ? RAIN[Math.floor(t / 220) % 6] : '#ffd98a'; g.lineCap = 'round'; for (const [r, k] of [[0.36, c], [0.31, on ? RAIN[(Math.floor(t / 220) + 2) % 6] : '#ffb86b']]) { g.strokeStyle = k; g.lineWidth = 0.045 * u; g.beginPath(); g.moveTo((0.5 - r) * u, -0.16 * u); g.lineTo((0.5 - r) * u, -0.94 * u); g.arc(0.5 * u, -0.94 * u, r * u, Math.PI, 0); g.lineTo((0.5 + r) * u, -0.16 * u); g.stroke(); }
    box(g, 0.25 * u, -1.12 * u, 0.5 * u, 0.42 * u, [0.22 * u, 0.22 * u, 0.04 * u, 0.04 * u], '#3a2a44'); dot(g, 0.5 * u, -0.88 * u, 0.15 * u, '#15121c'); dot(g, 0.5 * u, -0.88 * u, 0.055 * u, '#ff8fb8'); { const a = on ? t / 260 : 0.6; line(g, 'rgba(255,255,255,.5)', 0.012 * u, (0.5 + Math.cos(a) * 0.08) * u, (-0.88 + Math.sin(a) * 0.08) * u, (0.5 + Math.cos(a) * 0.13) * u, (-0.88 + Math.sin(a) * 0.13) * u); }
    box(g, 0.25 * u, -0.66 * u, 0.5 * u, 0.09 * u, 0.02 * u, '#fff3d6'); for (let k = 0; k < 5; k++) box(g, (0.28 + k * 0.09) * u, -0.64 * u, 0.06 * u, 0.05 * u, 0.01 * u, RAIN[k]);
    for (let k = 0; k < 5; k++) box(g, (0.28 + k * 0.095) * u, -0.52 * u, 0.045 * u, 0.36 * u, 0.02 * u, k % 2 ? '#d9b25a' : '#ffe39a');
  },
  tgacha(g, u) { // ガチャガチャ
    box(g, 0.2 * u, -0.08 * u, 0.6 * u, 0.08 * u, 0.03 * u, '#8f2f35'); box(g, 0.22 * u, -0.6 * u, 0.56 * u, 0.54 * u, 0.07 * u, '#e8505b'); box(g, 0.27 * u, -0.55 * u, 0.08 * u, 0.42 * u, 0.03 * u, 'rgba(255,255,255,.28)');
    box(g, 0.2 * u, -1.24 * u, 0.6 * u, 0.66 * u, 0.12 * u, '#dff4ff'); g.save(); g.beginPath(); g.roundRect(0.24 * u, -1.2 * u, 0.52 * u, 0.6 * u, 0.09 * u); g.clip(); box(g, 0.2 * u, -1.24 * u, 0.6 * u, 0.7 * u, 0, '#c3e8fa');
    for (let k = 0; k < 17; k++) { const x = (0.29 + (k % 5) * 0.105 + (Math.floor(k / 5) % 2) * 0.05) * u, y = (-0.66 - Math.floor(k / 5) * 0.11) * u; dot(g, x, y, 0.062 * u, RAIN[(k * 5 + 2) % 6]); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x, y, 0.062 * u, Math.PI, 0); g.fill(); } g.restore();
    box(g, 0.18 * u, -1.33 * u, 0.64 * u, 0.13 * u, 0.06 * u, '#e8505b'); box(g, 0.27 * u, -1.15 * u, 0.06 * u, 0.4 * u, 0.03 * u, 'rgba(255,255,255,.6)');
    dot(g, 0.42 * u, -0.38 * u, 0.11 * u, '#fff3d6'); line(g, '#a9adba', 0.05 * u, 0.35 * u, -0.42 * u, 0.49 * u, -0.34 * u); box(g, 0.57 * u, -0.3 * u, 0.15 * u, 0.15 * u, 0.03 * u, '#4a2430'); dot(g, 0.645 * u, -0.2 * u, 0.045 * u, '#ffd23f');
  },
  tneon(g, u, o) { // ひかる ほし（かべ）
    const a = o.on ? 1 : 0.55, p = o.on ? 0.5 + 0.5 * Math.sin((o.t || 0) / 300) : 0; g.lineJoin = 'round';
    const run = (r, c, w) => { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); for (let k = 0; k < 10; k++) { const b = -Math.PI / 2 + k * Math.PI / 5, q = (k % 2 ? r * 0.5 : r) * u; g.lineTo(0.5 * u + Math.cos(b) * q, -0.52 * u + Math.sin(b) * q); } g.closePath(); g.stroke(); };
    if (o.on) { run(0.38, `rgba(255,220,90,${0.18 + p * 0.15})`, 0.22); } run(0.38, '#d99b2e', 0.075); run(0.38, o.on ? '#fff6c4' : '#ffd76a', 0.04); g.globalAlpha *= a; run(0.2, o.on ? '#ffb3d9' : '#e58ab5', 0.04); g.globalAlpha /= a;
  },
  tfrog(g, u, o) { // カエルの ソファ
    const G = '#6cc05a', D = '#4f9c44', L = '#8fdb78';
    for (const x of [0.2, 1.62]) oval(g, (x + 0.09) * u, -0.07 * u, 0.2 * u, 0.09 * u, D);
    for (const x of [0.5, 1.5]) { dot(g, x * u, -1.06 * u, 0.2 * u, D); dot(g, x * u, -1.07 * u, 0.17 * u, G); dot(g, x * u, -1.07 * u, 0.115 * u, '#fff'); eye(g, x * u, -1.05 * u, 0.065 * u); }
    box(g, 0.12 * u, -1.02 * u, 1.76 * u, 0.86 * u, 0.36 * u, G); g.strokeStyle = D; g.lineWidth = 0.035 * u; g.lineCap = 'round'; g.beginPath(); g.arc(1 * u, -0.96 * u, 0.36 * u, 0.35, Math.PI - 0.35); g.stroke(); for (const x of [0.42, 1.58]) oval(g, x * u, -0.76 * u, 0.09 * u, 0.055 * u, '#ff9fb0');
    box(g, 0.24 * u, -0.56 * u, 0.75 * u, 0.26 * u, 0.12 * u, '#f8f2c4'); box(g, 1.01 * u, -0.56 * u, 0.75 * u, 0.26 * u, 0.12 * u, '#f8f2c4'); box(g, 0.16 * u, -0.38 * u, 1.68 * u, 0.26 * u, 0.12 * u, D);
    for (const x of [0, 1.68]) { box(g, x * u, -0.7 * u, 0.32 * u, 0.56 * u, 0.16 * u, G); box(g, (x + 0.05) * u, -0.67 * u, 0.2 * u, 0.08 * u, 0.04 * u, L); for (let k = 0; k < 3; k++) dot(g, (x + 0.07 + k * 0.09) * u, -0.13 * u, 0.055 * u, L); }
  },
  trocket(g, u, o) { // ロケット ランプ
    const t = o.t || 0; if (o.on) dot(g, 0.5 * u, -0.84 * u, 0.6 * u, 'rgba(255,214,120,.25)');
    oval(g, 0.5 * u, -0.05 * u, 0.3 * u, 0.06 * u, '#7d86a0'); for (const s of [-1, 1]) line(g, '#a9b1c9', 0.045 * u, (0.5 + s * 0.24) * u, -0.06 * u, (0.5 + s * 0.12) * u, -0.42 * u);
    if (o.on) for (const [w, c] of [[0.1, '#ff8a3d'], [0.055, '#ffe27a']]) { const h = 0.24 + Math.sin(t / 60) * 0.04; poly(g, c, (0.5 - w) * u, -0.42 * u, 0.5 * u, (-0.42 + h * (w / 0.1)) * u, (0.5 + w) * u, -0.42 * u); }
    for (const s of [-1, 1]) poly(g, '#e8505b', (0.5 + s * 0.17) * u, -0.76 * u, (0.5 + s * 0.36) * u, -0.42 * u, (0.5 + s * 0.13) * u, -0.46 * u);
    g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(0.34 * u, -0.42 * u); g.bezierCurveTo(0.22 * u, -0.9 * u, 0.36 * u, -1.2 * u, 0.5 * u, -1.4 * u); g.bezierCurveTo(0.64 * u, -1.2 * u, 0.78 * u, -0.9 * u, 0.66 * u, -0.42 * u); g.fill();
    g.fillStyle = '#e8505b'; g.beginPath(); g.moveTo(0.355 * u, -1.15 * u); g.quadraticCurveTo(0.41 * u, -1.3 * u, 0.5 * u, -1.4 * u); g.quadraticCurveTo(0.59 * u, -1.3 * u, 0.645 * u, -1.15 * u); g.fill(); box(g, 0.33 * u, -0.5 * u, 0.34 * u, 0.08 * u, 0.02 * u, '#4d96ff');
    dot(g, 0.5 * u, -0.88 * u, 0.13 * u, '#4d96ff'); dot(g, 0.5 * u, -0.88 * u, 0.09 * u, o.on ? '#fff3b0' : '#bfe7fb'); dot(g, 0.47 * u, -0.91 * u, 0.025 * u, '#fff');
  },
  tpeng(g, u) { // おおきな ペンギン
    const B = '#46597d'; for (const x of [0.36, 0.64]) oval(g, x * u, -0.05 * u, 0.13 * u, 0.06 * u, '#ffab3d'); for (const s of [-1, 1]) oval(g, (0.5 + s * 0.36) * u, -0.46 * u, 0.08 * u, 0.24 * u, '#394a69', s * -0.35);
    oval(g, 0.5 * u, -0.42 * u, 0.34 * u, 0.39 * u, B); oval(g, 0.5 * u, -0.36 * u, 0.24 * u, 0.3 * u, '#fffaf4'); dot(g, 0.5 * u, -0.9 * u, 0.29 * u, B); for (const s of [-1, 1]) oval(g, (0.5 + s * 0.1) * u, -0.85 * u, 0.13 * u, 0.17 * u, '#fffaf4');
    for (const s of [-1, 1]) { eye(g, (0.5 + s * 0.11) * u, -0.91 * u, 0.034 * u); oval(g, (0.5 + s * 0.18) * u, -0.81 * u, 0.045 * u, 0.028 * u, '#ffb0bd'); } poly(g, '#ffab3d', 0.44 * u, -0.86 * u, 0.56 * u, -0.86 * u, 0.5 * u, -0.77 * u);
    box(g, 0.25 * u, -0.69 * u, 0.5 * u, 0.1 * u, 0.05 * u, '#e8505b'); box(g, 0.6 * u, -0.66 * u, 0.1 * u, 0.25 * u, 0.03 * u, '#e8505b'); for (let k = 0; k < 2; k++) box(g, 0.6 * u, (-0.6 + k * 0.1) * u, 0.1 * u, 0.04 * u, 0, '#fffaf4');
  },
  ttrain(g, u, o) { // きしゃの おもちゃ
    const t = o.t || 0, s = Math.sin(t / 800) * 0.1; box(g, 0.03 * u, -0.06 * u, 1.94 * u, 0.045 * u, 0.02 * u, '#8a929f'); for (let k = 0; k < 9; k++) box(g, (0.08 + k * 0.215) * u, -0.03 * u, 0.1 * u, 0.03 * u, 0.01 * u, '#9a6234');
    g.save(); g.translate(s * u, 0); const wheel = (x, r) => { dot(g, x * u, (-0.06 - r) * u, r * u, '#4a3a44'); dot(g, x * u, (-0.06 - r) * u, r * 0.5 * u, '#ffd23f'); };
    line(g, '#6b5a5a', 0.04 * u, 0.7 * u, -0.2 * u, 1.05 * u, -0.2 * u); box(g, 0.22 * u, -0.48 * u, 0.56 * u, 0.32 * u, 0.05 * u, '#4d96ff'); box(g, 0.18 * u, -0.52 * u, 0.64 * u, 0.08 * u, 0.03 * u, '#3a78d6'); [['#ff6b6b', 0.34], ['#ffd23f', 0.5], ['#6bcb77', 0.66]].forEach(([c, x]) => dot(g, x * u, -0.57 * u, 0.09 * u, c)); box(g, 0.2 * u, -0.5 * u, 0.6 * u, 0.1 * u, 0.02 * u, '#3a78d6');
    box(g, 1.0 * u, -0.84 * u, 0.36 * u, 0.68 * u, 0.04 * u, '#e8505b'); box(g, 0.95 * u, -0.92 * u, 0.46 * u, 0.1 * u, 0.04 * u, '#b83a46'); box(g, 1.07 * u, -0.74 * u, 0.22 * u, 0.22 * u, 0.04 * u, '#dff4ff'); box(g, 1.3 * u, -0.56 * u, 0.42 * u, 0.4 * u, [0.04 * u, 0.18 * u, 0.1 * u, 0.04 * u], '#5fbf6a'); box(g, 1.52 * u, -0.8 * u, 0.12 * u, 0.26 * u, 0.02 * u, '#4a3a44'); box(g, 1.48 * u, -0.86 * u, 0.2 * u, 0.08 * u, 0.03 * u, '#ffd23f'); dot(g, 1.71 * u, -0.38 * u, 0.055 * u, '#fff3b0');
    for (const x of [0.35, 0.65, 1.42, 1.62]) wheel(x, 0.085); wheel(1.15, 0.125); for (let k = 0; k < 3; k++) { const p = (t / 1600 + k / 3) % 1; g.globalAlpha = (1 - p) * 0.8; dot(g, (1.58 - p * 0.3) * u, (-0.92 - p * 0.3) * u, (0.04 + p * 0.07) * u, '#fff'); } g.globalAlpha = 1; g.restore();
  },
  tcloud(g, u, o) { // くもの ベッド
    const c = o.col || '#8fc7f2'; for (const [x, y, r] of [[0.25, 0.2, 0.2], [0.6, 0.16, 0.18], [1, 0.16, 0.18], [1.4, 0.16, 0.18], [1.75, 0.2, 0.2]]) dot(g, x * u, -y * u, r * u, '#d5e6f5');
    for (const [x, y, r] of [[0.16, 0.88, 0.2], [0.34, 1.02, 0.18]]) dot(g, x * u, -y * u, r * u, '#e6f1fb'); box(g, 0.02 * u, -0.92 * u, 0.42 * u, 0.7 * u, 0.18 * u, '#e6f1fb');
    box(g, 0.1 * u, -0.66 * u, 1.82 * u, 0.44 * u, 0.2 * u, '#ffffff'); oval(g, 0.56 * u, -0.72 * u, 0.27 * u, 0.14 * u, '#fff8e0'); box(g, 0.78 * u, -0.76 * u, 1.18 * u, 0.44 * u, 0.18 * u, c); box(g, 0.78 * u, -0.76 * u, 1.18 * u, 0.13 * u, 0.06 * u, '#fff'); for (const [x, y] of [[1.02, 0.5], [1.36, 0.46], [1.7, 0.52]]) star(g, x * u, -y * u, 0.075 * u, '#fff3b0');
    for (const [x, r] of [[0.2, 0.14], [0.5, 0.12], [0.8, 0.13], [1.12, 0.12], [1.45, 0.14], [1.78, 0.14]]) dot(g, x * u, -0.17 * u, r * u, '#fff');
  },
  train(g, u) { // にじの かざり（かべ）
    g.lineCap = 'butt'; RAIN.forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 0.062 * u; g.beginPath(); g.arc(0.5 * u, -0.34 * u, (0.4 - k * 0.055) * u, Math.PI, 0); g.stroke(); });
    for (const x of [0.17, 0.83]) for (const [a, b, r] of [[-0.09, 0, 0.075], [0.08, 0, 0.075], [0, 0.05, 0.095]]) dot(g, (x + a) * u, (-0.3 - b) * u, r * u, '#fff'); for (const x of [0.17, 0.83]) { dot(g, (x - 0.035) * u, -0.33 * u, 0.012 * u, '#5a4a60'); dot(g, (x + 0.035) * u, -0.33 * u, 0.012 * u, '#5a4a60'); }
  },
  tcake(g, u) { // ケーキの テーブル
    oval(g, 0.5 * u, -0.06 * u, 0.27 * u, 0.06 * u, '#e6d4c0'); box(g, 0.43 * u, -0.4 * u, 0.14 * u, 0.36 * u, 0.05 * u, '#fff3e0'); oval(g, 0.5 * u, -0.4 * u, 0.47 * u, 0.12 * u, '#fff'); oval(g, 0.5 * u, -0.42 * u, 0.42 * u, 0.09 * u, '#ffe3ea');
    box(g, 0.14 * u, -0.72 * u, 0.72 * u, 0.32 * u, 0.08 * u, '#ffdf9e'); box(g, 0.14 * u, -0.58 * u, 0.72 * u, 0.07 * u, 0, '#ff9db5'); oval(g, 0.5 * u, -0.72 * u, 0.36 * u, 0.1 * u, '#fffaf4'); for (let k = 0; k < 6; k++) box(g, (0.14 + k * 0.12) * u, -0.73 * u, 0.12 * u, (0.1 + (k % 2) * 0.07) * u, 0.05 * u, '#fffaf4');
    for (const [x, y] of [[0.28, 0.78], [0.5, 0.75], [0.72, 0.78], [0.5, 0.88]]) { dot(g, x * u, -y * u, 0.07 * u, '#ee3f55'); poly(g, '#5fb450', (x - 0.05) * u, (-y - 0.05) * u, (x + 0.05) * u, (-y - 0.05) * u, x * u, (-y - 0.005) * u); for (const d of [-0.025, 0.025]) dot(g, (x + d) * u, (-y + 0.02) * u, 0.008 * u, '#ffe9a0'); }
  },
  tice(g, u) { // アイスの いす（コーンの あしと まるい アイスの ざぶとん）
    poly(g, '#e5a95c', 0.24 * u, -0.46 * u, 0.76 * u, -0.46 * u, 0.6 * u, -0.02 * u, 0.4 * u, -0.02 * u); for (let k = 0; k < 4; k++) { line(g, '#c2843c', 0.014 * u, (0.28 + k * 0.13) * u, -0.45 * u, (0.4 + k * 0.05) * u, -0.04 * u); line(g, '#c2843c', 0.014 * u, (0.72 - k * 0.13) * u, -0.45 * u, (0.6 - k * 0.05) * u, -0.04 * u); }
    box(g, 0.2 * u, -1.1 * u, 0.6 * u, 0.62 * u, [0.3 * u, 0.3 * u, 0.1 * u, 0.1 * u], '#fff2cf'); box(g, 0.27 * u, -1.03 * u, 0.12 * u, 0.3 * u, 0.06 * u, 'rgba(255,255,255,.8)');
    for (let k = 0; k < 5; k++) dot(g, (0.2 + k * 0.15) * u, -0.44 * u, 0.09 * u, '#f590ab'); box(g, 0.13 * u, -0.62 * u, 0.74 * u, 0.2 * u, 0.1 * u, '#ffb3c8'); RAIN.forEach((c, k) => line(g, c, 0.025 * u, (0.22 + k * 0.105) * u, (-0.56 + (k % 2) * 0.05) * u, (0.25 + k * 0.105) * u, (-0.53 + (k % 3) * 0.03) * u)); dot(g, 0.5 * u, -1.12 * u, 0.075 * u, '#ee3f55');
  },
  twheel(g, u, o) { // ミニ かんらんしゃ
    const a = (o.t || 0) / 3200, x = 0.5 * u, y = -0.78 * u, r = 0.42 * u; box(g, 0.14 * u, -0.1 * u, 0.72 * u, 0.1 * u, 0.03 * u, '#7a5bb0'); for (const s of [-1, 1]) line(g, '#fffaf4', 0.05 * u, x, y, x + s * 0.26 * u, -0.09 * u);
    g.strokeStyle = '#ff8fb8'; g.lineWidth = 0.04 * u; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); for (let k = 0; k < 6; k++) { const b = a + k * TAU / 6; line(g, '#ffd1e2', 0.018 * u, x, y, x + Math.cos(b) * r, y + Math.sin(b) * r); }
    for (let k = 0; k < 6; k++) { const b = a + k * TAU / 6, X = x + Math.cos(b) * r, Y = y + Math.sin(b) * r; box(g, X - 0.075 * u, Y - 0.01 * u, 0.15 * u, 0.12 * u, 0.04 * u, RAIN[k]); box(g, X - 0.05 * u, Y + 0.01 * u, 0.1 * u, 0.045 * u, 0.01 * u, '#eaf8ff'); } dot(g, x, y, 0.06 * u, '#ffd23f');
  },
  tsky(g, u, o) { // よるの まど（かべ）
    const t = o.t || 0; box(g, 0.08 * u, -0.95 * u, 0.84 * u, 0.82 * u, 0.06 * u, '#c58a4a'); g.save(); g.beginPath(); g.roundRect(0.15 * u, -0.88 * u, 0.7 * u, 0.66 * u, 0.03 * u); g.clip(); box(g, 0.15 * u, -0.88 * u, 0.7 * u, 0.66 * u, 0, '#26326b'); box(g, 0.15 * u, -0.5 * u, 0.7 * u, 0.3 * u, 0, '#3d4f94');
    dot(g, 0.66 * u, -0.7 * u, 0.1 * u, '#fff0b0'); dot(g, 0.7 * u, -0.73 * u, 0.09 * u, '#26326b'); for (const [x, y, k] of [[0.24, 0.78, 0], [0.4, 0.68, 1], [0.3, 0.55, 2], [0.52, 0.8, 3], [0.76, 0.5, 4]]) { g.globalAlpha = 0.6 + 0.4 * Math.sin(t / 420 + k * 2); star(g, x * u, -y * u, 0.03 * u, '#fff'); } g.globalAlpha = 1; oval(g, 0.35 * u, -0.2 * u, 0.3 * u, 0.13 * u, '#2f7d5a'); oval(g, 0.75 * u, -0.2 * u, 0.25 * u, 0.1 * u, '#27694c'); g.restore();
    box(g, 0.48 * u, -0.9 * u, 0.04 * u, 0.7 * u, 0, '#c58a4a'); box(g, 0.12 * u, -0.57 * u, 0.76 * u, 0.04 * u, 0, '#c58a4a'); box(g, 0.04 * u, -0.2 * u, 0.92 * u, 0.08 * u, 0.03 * u, '#9a6234');
  },
};
export const TOWN_H = { thorse: 1.22, tjuke: 1.4, tgacha: 1.36, tneon: 0.96, tfrog: 1.3, trocket: 1.44, tpeng: 1.22, ttrain: 1.3, tcloud: 1.24, train: 0.92, tcake: 1.0, tice: 1.22, twheel: 1.28, tsky: 0.98 };
