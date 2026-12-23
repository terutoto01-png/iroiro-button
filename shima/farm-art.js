// どうぶつの島（ちけい・こや・ふね・どうぶつ）の え。T=48 の せかいの ざひょう
import { BARN_DOOR, BEASTS, FACILITIES, FARM, FARM_DOCK, FARM_TUFTS, HERD_CAP, LOVE_MAX, beastPos, beastState, finished } from './rules.js?v=43';

import { cap, isleSnow } from './season-art.js?v=19';

const TAU = Math.PI * 2;
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const line = (c, x, y, X, Y, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); };
const at = (i) => [((i % 96) + 0.5) * 48, (Math.floor(i / 96) + 0.5) * 48];
const hay = (s, i) => s.picked?.[i] !== s.day;

// さんばし（x, y から ひだり dir=-1 / みぎ 1 へ）
export function pier(c, x, y, dir) {
  for (let k = 0; k < 7; k++) {
    const X = x + dir * (6 + k * 13);
    box(c, X - 6, y - 17, 12, 37, 2, '#78402b');
    box(c, X - 6, y - 19, 12, 34, 2, k % 2 ? '#d9924f' : '#edaf64');
  }
  for (const k of [2, 6]) for (const d of [-19, 18]) {
    const X = x + dir * (6 + k * 13);
    box(c, X - 5, y + d - 14, 10, 20, 4, '#76442d');
    oval(c, X, y + d - 14, 5, 3.5, '#f4c075');
  }
}
export function boat(c, x, y, t) {
  const b = Math.sin(t / 520) * 2.5;
  oval(c, x, y + 13, 50, 10, '#ffffff55');
  c.save(); c.translate(x, y + b); c.rotate(Math.sin(t / 700) * 0.025);
  c.fillStyle = '#a4502f'; c.beginPath(); c.moveTo(-47, -9); c.quadraticCurveTo(-36, 19, -10, 19); c.lineTo(16, 19); c.quadraticCurveTo(38, 18, 48, -11); c.closePath(); c.fill();
  c.fillStyle = '#d77a45'; c.beginPath(); c.moveTo(-47, -9); c.quadraticCurveTo(-42, 3, -36, 6); c.lineTo(39, 6); c.quadraticCurveTo(46, 0, 48, -11); c.closePath(); c.fill();
  box(c, -44, -13, 90, 7, 3, '#ffdf9d');
  box(c, -4, -84, 6, 74, 3, '#7e4d38');
  const s = Math.sin(t / 430) * 4;
  c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(4, -80); c.quadraticCurveTo(42 + s, -48, 38, -22); c.lineTo(4, -22); c.closePath(); c.fill();
  poly(c, '#ff8a6b', 4, -50, 31 + s * 0.7, -50, 37 + s * 0.4, -36, 4, -36);
  poly(c, '#7fd0c4', -6, -70, -30 - s * 0.6, -24, -6, -24);
  poly(c, '#ffcf48', 0, -84, 18, -90 + s * 0.5, 0, -97);
  c.restore();
}
function barn(c, x, y, t, site, farm, emoji) {
  const done = finished('barn', site), f = done ? 1 : ['wood', 'stone', 'money'].reduce((n, k) => n + site[k] / { wood: 24, stone: 12, money: 200 }[k], 0) / 3;
  c.save(); c.translate(x, y);
  oval(c, 0, -2, 86, 15, '#5f7a3a55');
  if (!done) {
    for (const a of [-60, 52]) box(c, a, -34 - f * 62, 9, 34 + f * 62, 2, '#8a4b2d');
    if (f > 0.3) box(c, -62, -98, 124, 10, 3, '#8a4b2d');
    if (f > 0.6) for (let k = 0; k < 6; k++) box(c, -50 + k * 17, -86, 15, 60, 2, k % 2 ? '#c4503d' : '#d8614a');
    box(c, -40, -52, 80, 46, 6, '#fff0c5'); emoji(c, '🐄', -14, -31, 27); emoji(c, '🔨', 16, -31, 25);
    box(c, -31, -14, 62, 5, 2, '#d1bb94'); box(c, -31, -14, 62 * f, 5, 2, '#36a376');
    c.restore(); return;
  }
  if (farm.lv) { // ひろげた ぶんの はなれ
    box(c, 52, -66, 46, 62, 4, '#b34434'); for (let k = 0; k < 3; k++) box(c, 54 + k * 15, -64, 13, 59, 2, k % 2 ? '#c4503d' : '#d8614a');
    poly(c, '#5b4a63', 46, -64, 75, -92, 104, -64); box(c, 62, -40, 26, 36, 12, '#5c2a20'); box(c, 58, -9, 34, 6, 2, '#f1c765');
  }
  box(c, -66, -86, 132, 84, 4, '#a53c2e');
  for (let k = 0; k < 9; k++) box(c, -64 + k * 14.4, -84, 13, 80, 2, k % 2 ? '#c4503d' : '#d8614a');
  // やね（ギャンブレル）
  poly(c, '#41364d', -78, -80, -62, -114, 0, -142, 62, -114, 78, -80);
  poly(c, '#6d5a78', -70, -84, -57, -110, 0, -135, 57, -110, 70, -84);
  poly(c, '#d8614a', -54, -84, -46, -106, 0, -126, 46, -106, 54, -84);
  c.strokeStyle = '#fff3dc'; c.lineWidth = 4; c.beginPath(); c.moveTo(-54, -84); c.lineTo(-46, -106); c.lineTo(0, -126); c.lineTo(46, -106); c.lineTo(54, -84); c.closePath(); c.stroke();
  oval(c, 0, -101, 13, 13, '#fff3dc'); oval(c, 0, -101, 9.5, 9.5, '#5c2a20'); poly(c, '#f1c765', -9, -98, 9, -98, 6, -93, -6, -93);
  // とびら
  box(c, -30, -62, 60, 60, 3, '#5c2a20');
  for (const d of [-1, 1]) { box(c, d < 0 ? -47 : 19, -62, 28, 60, 3, '#fff3dc'); box(c, d < 0 ? -44 : 22, -59, 22, 54, 2, '#c4503d'); line(c, d * 23, -57, d * 43, -8, 3.5, '#fff3dc'); line(c, d * 43, -57, d * 23, -8, 3.5, '#fff3dc'); }
  oval(c, -7, -5, 13, 6, '#f1c765'); oval(c, 6, -7, 12, 7, '#ffdb7c');
  line(c, 0, -142, 0, -160, 3, '#41364d'); c.save(); c.translate(0, -158); c.scale(Math.cos(t / 900), 1); poly(c, '#ffcf48', -13, -4, 13, -9, 13, 1); c.restore();
  c.restore();
}
// ---- どうぶつ（みぎむき。あしもとが (0,0)） ----
const DRAW = {
  hen(c, w) {
    for (const d of [-4, 4]) line(c, d, -8, d + Math.sin(w + d) * 3, 0, 2.5, '#f08a2c');
    poly(c, '#e9e0d2', -13, -20, -25, -31, -21, -15);
    oval(c, 0, -17, 15, 12, '#fffdf6'); oval(c, -3, -16, 8, 6, '#eadfcd', 0.2);
    oval(c, 11, -29, 8, 9, '#fffdf6'); for (const [a, b] of [[7, -38], [11, -40], [15, -37]]) oval(c, a, b, 3.2, 3.6, '#ee4b3c');
    poly(c, '#f6a52d', 18, -31, 26, -28, 18, -25); oval(c, 17, -23, 2.5, 3.6, '#ee4b3c'); oval(c, 13, -31, 1.8, 2, '#33261d');
  },
  cow(c, w) {
    for (const d of [-17, -9, 9, 17]) box(c, d - 3.5 + Math.sin(w + d) * 2, -13, 7, 13, 2, '#f7f1e8'), box(c, d - 3.5 + Math.sin(w + d) * 2, -4, 7, 4, 1.5, '#51413a');
    line(c, -25, -33, -31, -18 + Math.sin(w) * 2, 3, '#f0e6da'); oval(c, -31, -16, 3.5, 5, '#51413a');
    box(c, -26, -41, 52, 31, 14, '#fffaf2'); oval(c, -11, -32, 10, 8, '#51413a', 0.3); oval(c, 8, -20, 8, 6, '#51413a', -0.3); oval(c, -3, -11, 7, 4, '#ffb7b5');
    oval(c, 29, -40, 13, 13, '#fffaf2'); oval(c, 23, -47, 6, 7, '#51413a', 0.4); oval(c, 34, -33, 10, 7, '#ffc3bd');
    oval(c, 16, -45, 7, 4, '#f0e6da', 0.4); for (const d of [22, 34]) poly(c, '#ddc28e', d - 3, -51, d, -60, d + 3, -51);
    oval(c, 32, -42, 2.1, 2.6, '#33261d'); for (const d of [31, 37]) oval(c, d, -33, 1.3, 1.8, '#c46f6f'); oval(c, 20, -27, 4, 5, '#f7c648');
  },
  lamb(c, w, wool) {
    for (const d of [-12, -5, 7, 14]) box(c, d - 3 + Math.sin(w + d) * 2, -12, 6, 12, 2, '#544540');
    if (wool) { for (const [a, b, r] of [[-16, -24, 11], [-7, -33, 12], [6, -34, 12], [15, -26, 11], [-9, -16, 11], [7, -16, 11], [0, -25, 15]]) oval(c, a, b, r, r * 0.92, '#fffaf0'); for (const [a, b] of [[-9, -29], [3, -30], [-3, -19], [10, -22]]) { c.strokeStyle = '#e6dac8'; c.lineWidth = 2; c.beginPath(); c.arc(a, b, 4, 0.4, 3.6); c.stroke(); } }
    else { box(c, -21, -33, 41, 23, 11, '#f5e7d8'); for (let k = 0; k < 4; k++) line(c, -13 + k * 9, -28, -14 + k * 9, -17, 1.6, '#dfcbb6'); }
    oval(c, 22, -33, 9, 10.5, '#5d4d47'); oval(c, 13, -36, 6, 3.4, '#5d4d47', 0.5); oval(c, 20, -42, 8, 5.5, '#fffaf0'); oval(c, 25, -34, 2, 2.4, '#fff'); oval(c, 25.4, -34, 1.2, 1.6, '#211a17');
  },
};
export function drawBeast(c, k, x, y, face, walk, t, o = {}) {
  const hop = o.hop || 0;
  c.save(); c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x, y + 1, k === 'hen' ? 14 : 27, 6, 0, 0, TAU); c.fill();
  c.translate(x, y - hop - (walk ? Math.abs(Math.sin(t / 130)) * 2.5 : 0)); c.scale(face * (o.size || 1.08), o.size || 1.08);
  DRAW[k](c, walk ? t / 90 : 0, o.wool ?? true); c.restore();
}

// ---- のりば（ほんとう）。id = port / pier ----
export function drawPort(c, s, id, t, layers, emoji) {
  const port = s.sites[id], cost = FACILITIES[id].cost, e = FACILITIES[id].icon, [px, py] = at(port.door), open = finished(id, port);
  if (open) { pier(c, px - 20, py, -1); layers.push([py / 48 - 0.1, () => boat(c, px - 150, py - 2, t)]); }
  layers.push([py / 48 - 0.55, () => {
    c.save(); c.translate(px, py - 14);
    if (open) { box(c, 14, -44, 6, 46, 2, '#76442d'); box(c, -4, -60, 42, 26, 6, '#8e4e2d'); box(c, -1, -57, 36, 20, 4, '#fff0c5'); emoji(c, id === 'pier' ? '🍄' : '🐄', 17, -47, 18); }
    else {
      const f = Object.keys(cost).reduce((n, k) => n + port[k] / cost[k], 0) / 3;
      for (let k = 0; k < Math.min(6, Math.ceil(port.wood / 5)); k++) box(c, 22, -4 - k * 5, 34, 5, 2, k % 2 ? '#a5673a' : '#d59a5c');
      for (const d of [-28, 28]) box(c, d - 4, -18, 8, 20, 2, '#76442d');
      box(c, -38, -58, 76, 46, 7, '#8e4e2d'); box(c, -34, -54, 68, 38, 5, '#fff0c5'); emoji(c, e, -14, -38, 26); emoji(c, '🔨', 15, -38, 23);
      box(c, -28, -22, 56, 5, 2, '#d1bb94'); if (f) box(c, -28, -22, 56 * f, 5, 2, '#36a376');
    }
    c.restore();
  }]);
}
export function drawFarm(c, s, t, layers, emoji, now, pid, hearts) {
  const port = s.sites?.port; if (!port) return;
  const open = finished('port', port);
  drawPort(c, s, 'port', t, layers, emoji);
  // ---- しま（のりばが できる まえも とおくに みえる） ----
  const X = (FARM.x + 0.5) * 48, Y = (FARM.y + 0.5) * 48, RX = FARM.rx * 48, RY = FARM.ry * 48;
  for (const [rx, ry, col] of [[52, 50, '#50c8cf88'], [37 + Math.sin(t / 600) * 4, 33, '#a6ebe6'], [25, 23, '#effff3'], [20, 18, '#f4cf85'], [17, 12, '#ffe4a9'], [-22, -30, '#82be58'], [-24, -37, '#9fd968']]) oval(c, X, Y, RX + rx, RY + ry, col);
  for (let k = 0; k < 34; k++) { const a = k * 2.4, r = 0.25 + (k % 7) / 9; line(c, X + Math.cos(a) * RX * r * 0.86, Y + Math.sin(a) * RY * r * 0.8, X + Math.cos(a) * RX * r * 0.86 + 3, Y + Math.sin(a) * RY * r * 0.8 - 7, 2.5, '#6fb44a88'); }
  for (let k = 0; k < 9; k++) { const a = k * 2.1 + 0.6, x = X + Math.cos(a) * RX * 0.8, y = Y + Math.sin(a) * RY * 0.74; for (let j = 0; j < 5; j++) oval(c, x + Math.cos(j * 1.257) * 4, y + Math.sin(j * 1.257) * 4, 3.3, 3.3, ['#fff', '#ffd1e6', '#ffe27a'][k % 3]); oval(c, x, y, 2.3, 2.3, '#ffb300'); }
  isleSnow(c, [[X, Y, RX, RY]]);
  const [dx, dy] = at(FARM_DOCK), [bx, by] = at(BARN_DOOR);
  c.strokeStyle = '#f2d59a'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx, dy); c.quadraticCurveTo(dx - 110, dy + 8, bx, by - 6); c.stroke();
  if (open) { pier(c, dx + 22, dy, 1); layers.push([dy / 48 - 0.1, () => boat(c, dx + 154, dy - 2, t + 900)]); }
  // さく（まきばの うえの へり。みちの ところは あける）
  for (let k = 0; k < 10; k++) { const x = 3.2 * 48 + k * 40, gap = Math.abs(x - bx) < 62; if (!gap) layers.push([7.35, () => { box(c, x - 3, 7.35 * 48 - 25, 7, 27, 2, '#fff8ea'); if (k < 9 && Math.abs(x + 40 - bx) >= 62) for (const h of [-20, -10]) box(c, x, 7.35 * 48 + h, 40, 5, 2, '#fff8ea'); }]); }
  if (s.sites.barn) layers.push([by / 48 - 0.7, () => barn(c, bx, by - 20, t, s.sites.barn, s.farm, emoji)]);
  if (!open) return;
  for (const i of FARM_TUFTS) if (hay(s, i)) { const [x, y] = at(i); layers.push([y / 48, () => { oval(c, x, y + 7, 19, 6, '#5f7a3a55'); for (const [a, h] of [[-13, 13], [-7, 21], [0, 25], [7, 20], [13, 12]]) line(c, x + a * 0.5, y + 7, x + a + Math.sin(t / 600 + a) * 2, y + 5 - h, 5, a % 2 ? '#3f9a3a' : '#5cb84a'); emoji(c, '✨', x + 14, y - 18 + 3 * Math.sin(t / 320 + i), 14); }]); }
  s.farm.herd.forEach((a, v) => {
    const q = beastPos(s, v, now), st = beastState(s, a, pid, now), x = q.x * 48, y = q.y * 48, jump = Math.max(0, 1 - (t - (hearts[v] ?? -1e9)) / 520);
    layers.push([q.y, () => {
      drawBeast(c, a.k, x, y, q.face, q.walk, t, { hop: Math.sin(jump * Math.PI) * 20, wool: a.k !== 'lamb' || !st.busy });
      const top = y - (a.k === 'hen' ? 58 : 76), e = st.have ? BEASTS[a.k].item : !st.busy ? 'weed' : st.pet ? 'love' : '';
      if (e) { const b = Math.sin(t / 380 + v) * 2; c.fillStyle = st.have ? '#fff3b0' : 'rgba(255,255,255,.94)'; c.beginPath(); c.roundRect(x - 17, top - 17 + b, 34, 31, 13); c.fill(); poly(c, st.have ? '#fff3b0' : 'rgba(255,255,255,.94)', x - 5, top + 13 + b, x + 5, top + 13 + b, x, top + 20 + b); emoji(c, { egg: '🥚', milk: '🥛', wool: '🧶', weed: '🌿', love: '💕' }[e], x, top - 1 + b, st.have ? 23 : 19); if (st.have > 1) { c.font = '900 14px system-ui'; c.textAlign = 'center'; c.fillStyle = '#7a4a1e'; c.fillText('×' + st.have, x + 23, top + 14 + b); } }
      if (a.love >= LOVE_MAX) emoji(c, '⭐', x - 22, y - 8, 14);
    }]);
  });
}
// こやの がめんに だす ちいさな え
export function beastIcon(k) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 120; cv.style.cssText = 'width:56px;height:56px;flex:none;border-radius:14px;background:#cfeaa6';
  const c = cv.getContext('2d'); drawBeast(c, k, k === 'hen' ? 54 : 52, 100, 1, false, 0, { size: k === 'hen' ? 2.05 : 1.55 }); return cv;
}
export const herdFull = (f) => f.herd.length >= HERD_CAP[f.lv];
