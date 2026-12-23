// きのこの森の しなもの（きのこ・むし）の え。(x, y) = まんなか、s = おおきさ。
// ITEMS の e が 私用文字（U+E1xx）の ものは、文字の ところも この えに おきかえる
import { SEA_ART } from './sea-art.js?v=15';
const TAU = Math.PI * 2;
const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };

export function shroom(c, cap, dark, spot, stem = '#fff3dc') {
  c.fillStyle = '#e2cba6'; c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-9, 22, -16, 40); c.quadraticCurveTo(0, 48, 16, 40); c.quadraticCurveTo(9, 22, 13, 0); c.fill();
  c.fillStyle = stem; c.beginPath(); c.moveTo(-13, 0); c.quadraticCurveTo(-9, 22, -16, 40); c.quadraticCurveTo(-4, 46, 7, 43); c.quadraticCurveTo(3, 22, 7, 0); c.fill();
  c.fillStyle = dark; c.beginPath(); c.moveTo(-43, 2); c.bezierCurveTo(-42, -58, 42, -58, 43, 2); c.quadraticCurveTo(0, 20, -43, 2); c.fill();
  c.fillStyle = cap; c.beginPath(); c.moveTo(-43, -1); c.bezierCurveTo(-42, -58, 42, -58, 43, -1); c.quadraticCurveTo(0, 11, -43, -1); c.fill();
  if (spot) for (const [x, y, r] of [[-22, -16, 7], [2, -30, 8.5], [24, -14, 6.5], [1, -8, 5]]) oval(c, x, y, r, r * 0.85, spot);
  oval(c, -17, -32, 10, 4.5, 'rgba(255,255,255,.35)', -0.5);
}
function beetle(c, body, dark, horn) {
  for (const s of [-1, 1]) for (const [y, Y] of [[-6, -16], [8, 8], [20, 32]]) line(c, dark, 5, s * 16, y, s * 34, Y, s * 39, Y + 9);
  horn();
  oval(c, 0, -21, 17, 12, dark); oval(c, 0, 12, 25, 31, dark); oval(c, -2, 11, 22, 28, body); line(c, dark, 3, 0, -14, 0, 40);
  oval(c, -11, 0, 5, 11, 'rgba(255,255,255,.3)', 0.25); for (const s of [-1, 1]) oval(c, s * 9, -26, 3, 3, '#fff');
}
const ART = {
  ...SEA_ART,
  1: (c) => shroom(c, '#c08552', '#93592f', '#d9a878'),
  2: (c) => shroom(c, '#ec4b3f', '#b52f2b', '#fff6ea'),
  3: (c) => { const g = c.createRadialGradient(0, -8, 8, 0, -8, 50); g.addColorStop(0, '#8ff7ffaa'); g.addColorStop(1, '#8ff7ff00'); c.fillStyle = g; c.fillRect(-50, -58, 100, 100); c.save(); c.scale(0.88, 0.88); shroom(c, '#49cfe0', '#2a93c4', '#d9ffff', '#dcfbff'); c.restore(); },
  4: (c) => { shroom(c, '#ffd23f', '#e09c1a', '#fffbd8', '#fff0b3'); for (const [x, y, r] of [[-38, -36, 7], [38, -32, 9], [34, 32, 6]]) { c.fillStyle = '#fff6a8'; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * TAU / 8, q = k % 2 ? r * 0.35 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); } },
  5: (c) => beetle(c, '#7c4425', '#4a2614', () => { line(c, '#4a2614', 8, 0, -28, 0, -44); line(c, '#4a2614', 6, -12, -52, 0, -43, 12, -52); }),
  6: (c) => beetle(c, '#3d3a4a', '#1f1d29', () => { for (const s of [-1, 1]) { line(c, '#1f1d29', 6, s * 7, -28, s * 19, -39, s * 12, -53); line(c, '#1f1d29', 4, s * 17, -40, s * 9, -42); } }),
  7: (c) => { const g = c.createRadialGradient(0, 24, 4, 0, 24, 30); g.addColorStop(0, '#f4ff7add'); g.addColorStop(1, '#f4ff7a00'); c.fillStyle = g; c.fillRect(-34, -8, 68, 62); for (const s of [-1, 1]) line(c, '#2e2a35', 3, s * 5, -30, s * 14, -45); oval(c, 0, 22, 13, 17, '#eaff5c'); for (const s of [-1, 1]) oval(c, s * 9, 3, 11, 25, '#3b3644', s * -0.18); oval(c, 0, -21, 14, 11, '#ff6d5a'); oval(c, 0, -31, 8, 6, '#2e2a35'); },
  8: (c) => {
    for (const s of [-1, 1]) {
      for (const [col, k] of [['#1d3f8f', 1], ['#3fa0f5', 0.8]]) { oval(c, s * 24, -17, 23 * k, 27 * k, col, s * 0.65); oval(c, s * 19, 20, 17 * k, 20 * k, col, s * -0.5); }
      oval(c, s * 26, -20, 9, 12, '#a5e2ff', s * 0.65); oval(c, s * 20, 22, 6, 7, '#a5e2ff'); line(c, '#22283f', 3, s * 2, -24, s * 11, -44);
    }
    oval(c, 0, 0, 5.5, 27, '#22283f');
  },
};
export const isArt = (e) => typeof e === 'string' && e.charCodeAt(0) >= 0xe101 && e.charCodeAt(0) <= 0xe119;
export function drawForage(c, e, x, y, s, w = 0) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); ART[e.charCodeAt(0) - 0xe100](c, w); c.restore(); }
const urls = {};
function url(e) {
  if (!urls[e]) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; drawForage(cv.getContext('2d'), e, 48, 50, 88); urls[e] = cv.toDataURL(); }
  return urls[e];
}
// がめんの 文字に まざった 私用文字を、ずっと えに おきかえる（ペイントの まえに おわる）
export function watchText(root = document.body) {
  const re = /[\ue101-\ue119]/;
  const swap = (n) => {
    if (n.nodeType === 1) { if (re.test(n.textContent)) for (const q of [...n.childNodes]) swap(q); return; }
    if (n.nodeType !== 3 || !re.test(n.data) || !n.parentNode) return;
    const f = document.createDocumentFragment();
    for (const part of n.data.split(/([\ue101-\ue119])/)) if (re.test(part)) { const im = new Image(); im.src = url(part); im.alt = ''; im.draggable = false; im.style.cssText = 'width:1.25em;height:1.25em;vertical-align:-.25em;pointer-events:none'; f.append(im); } else if (part) f.append(part);
    n.replaceWith(f);
  };
  swap(root);
  new MutationObserver((l) => { for (const m of l) if (m.type === 'characterData') swap(m.target); else m.addedNodes.forEach(swap); }).observe(root, { childList: true, characterData: true, subtree: true });
}
