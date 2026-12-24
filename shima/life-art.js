// じぶんの おみせ と すいぞくかん の たてもの の え。T=48 の せかいの ざひょう
import { TAU, box, lively, oval, seen } from './draw.js?v=11';
import { FACILITIES, finished } from './rules.js?v=55';
import { ROOFS, WALLS } from './garden.js?v=33';
import { STALL_SIGNS } from './life.js?v=31';
import { designOf, mainColor, paintDesign } from './garden-art.js?v=33';
import { lantern } from './fest-art.js?v=33';
import { SEA_ART } from './sea-art.js?v=31';
import { cap, cold } from './season-art.js?v=31';
const tone = (c, f) => { const n = parseInt(c.slice(1), 16), m = (v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };

// (x, y) = まんなかの ますの したの へり。o: { emoji, icon(c,k,x,y,s), look, av, open }
export function drawStall(c, st, x, y, t, o) {
  const my = typeof st.c === 'string', pic = my && designOf(o.look, +st.c[1]), col = my ? mainColor(pic) : ROOFS[st.c], wall = WALLS[st.w], lv = st.lv, W = 66, top = -108 - lv * 7;
  c.save(); c.translate(x, y); oval(c, 0, 0, 78, 12, 'rgba(60,40,20,.22)');
  for (const s of [-1, 1]) box(c, s * (W - 5) - 4, top + 12, 8, -top - 12, 2, '#8a5a34');
  box(c, -W + 4, top + 14, W * 2 - 8, -top - 40, 3, tone(wall, -0.28)); box(c, -W + 8, top + 18, W * 2 - 16, 9, 2, 'rgba(0,0,0,.12)');
  // たな（レベルで だんが ふえる）
  const rows = lv ? 2 : 1, per = Math.ceil(st.sh.length / rows);
  for (let r = 0; r < rows; r++) {
    const sy = -33 - (rows - 1 - r) * 27, n = r === rows - 1 ? st.sh.length - per * (rows - 1) : per, gap = Math.min(29, 116 / n);
    if (r < rows - 1) box(c, -W + 4, sy - 1, W * 2 - 8, 5, 2, '#b98450');
    for (let k = 0; k < n; k++) { const e = st.sh[r * per + k]; if (e) o.icon(c, e[0], (k - (n - 1) / 2) * gap, sy - 12, 25); }
  }
  // カウンター
  box(c, -W - 4, -34, W * 2 + 8, 34, 6, tone(wall, -0.12)); box(c, -W - 4, -34, W * 2 + 8, 8, 4, '#e2b077'); for (let k = -3; k <= 3; k++) box(c, k * 19 - 1, -24, 2, 20, 1, 'rgba(120,80,40,.22)');
  // ひさし
  const n = 9, aw = (W * 2 + 20) / n; c.save(); c.beginPath(); for (let k = 0; k < n; k++) { const ax = -W - 10 + k * aw; c.moveTo(ax + 6, top); c.lineTo(ax + aw + 0.5, top); c.lineTo(ax + aw + 0.5, top + 24); c.arc(ax + aw / 2, top + 24, aw / 2, 0, Math.PI); c.lineTo(ax, top + 24); c.closePath(); }
  c.fillStyle = col; c.fill();
  if (my) { c.clip(); paintDesign(c, pic, -W - 10, top, W * 2 + 20, 42, 42); } else { c.clip(); for (let k = 1; k < n; k += 2) { c.fillStyle = 'rgba(255,255,255,.86)'; c.fillRect(-W - 10 + k * aw, top, aw, 44); } }
  c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(-W - 12, top + 20, W * 2 + 24, 3); c.restore(); box(c, -W - 8, top - 5, W * 2 + 16, 8, 4, tone(col.startsWith('#') ? col : '#d9544a', -0.25));
  cap(c, 0, top - 2, W * 2 + 14, 8, st.i % 7);
  // かんばん
  box(c, -25, top - 38, 50, 38, 9, '#8a5a34'); box(c, -21, top - 34, 42, 30, 6, '#fff6dc');
  if (typeof st.s === 'string') { c.save(); c.beginPath(); c.roundRect(-14, top - 33, 28, 28, 5); c.clip(); paintDesign(c, designOf(o.look, +st.s[1]), -14, top - 33, 28, 28); c.restore(); } else o.emoji(c, STALL_SIGNS[st.s], 0, top - 19, 25);
  if (lv) for (const s of [-1, 1]) lantern(c, s * (W + 5), top + 42 + Math.sin(t / 500 + s) * 1.5, 9, s > 0 ? '#ffd05a' : '#ff6b57');
  if (lv > 1) { for (const s of [-1, 1]) { box(c, s * (W + 2) - 9, -13, 18, 14, 4, '#c0673e'); for (let k = -1; k < 2; k++) { oval(c, s * (W + 2) + k * 6, -17 - (k ? 0 : 4), 5, 5, '#5fb255'); oval(c, s * (W + 2) + k * 6, -19 - (k ? 0 : 4), 3.4, 3.4, ['#ff94bd', '#ffd23f', '#fff'][k + 1]); } } o.emoji(c, '⭐', -36, top - 13, 18); o.emoji(c, '⭐', 36, top - 13, 18); }
  if (o.av) { oval(c, W - 12, top + 4, 12, 12, '#fff'); o.emoji(c, o.av, W - 12, top + 4, 18); }
  if (st.till > 0 && o.mine) { const b = Math.sin(t / 280) * 3; o.icon(c, 'money', W - 14, -50 + b, 27); }
  if (!o.open) { box(c, -26, -25, 52, 19, 5, '#fff6dc'); c.fillStyle = '#8a5a34'; c.font = '800 12px system-ui'; c.textAlign = 'center'; c.fillText('じゅんびちゅう', 0, -11, 46); }
  c.restore();
}

// すいぞくかん。(x, y) = いりぐちの ますの うえの へり
let T0 = 0;
export function aquaHouse(main, s, t, L, emoji) {
  T0 = t;
  const p = s.sites?.aqua; if (!p) return; const x = ((p.door % s.W) + 0.5) * 48, y = Math.floor(p.door / s.W) * 48, cost = FACILITIES.aqua.cost;
  if (!seen(x - 85, y - 150, x + 85, y + 15)) return;
  L.push([y / 48, () => { main.save(); main.translate(x, y); lively(main, 'aqua', -85, -150, 170, 165, paint, Object.keys(cost).map((k) => p[k]).join() + cold.on); main.restore(); }]);
  function paint(c, mv) {
    oval(c, 0, -2, 78, 13, 'rgba(40,50,70,.25)');
    if (!finished('aqua', p)) {
      const f = Object.keys(cost).reduce((n, k) => n + p[k] / cost[k], 0) / Object.keys(cost).length;
      box(c, -62, -16 - f * 66, 124, 16 + f * 66, 6, '#9fd3e6'); for (const a of [-62, 54]) box(c, a, -92, 8, 92, 2, '#8a5a34'); box(c, -64, -94, 128, 8, 3, '#b98450');
      box(c, -42, -60, 84, 48, 7, '#8e4e2d'); box(c, -38, -56, 76, 40, 5, '#fff0c5'); emoji(c, '🐠', -16, -39, 27); emoji(c, '🔨', 16, -39, 23); box(c, -30, -22, 60, 5, 2, '#d1bb94'); if (f) box(c, -30, -22, 60 * f, 5, 2, '#36a376'); return;
    }
    // かべと まるやね
    c.fillStyle = '#2e6f9e'; c.beginPath(); c.moveTo(-62, -74); c.bezierCurveTo(-58, -142, 58, -142, 62, -74); c.fill(); c.fillStyle = '#4f9fcb'; c.beginPath(); c.moveTo(-54, -76); c.bezierCurveTo(-50, -132, 30, -138, 46, -76); c.fill(); for (const k of [-28, 0, 28]) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(k, -76); c.quadraticCurveTo(k * 0.8, -112, k * 0.25, -124); c.stroke(); }
    box(c, -70, -80, 140, 78, 8, '#f3f8f7'); box(c, -74, -84, 148, 11, 5, '#ffcf5c'); box(c, -70, -14, 140, 13, 4, '#bcd4d8');
    // ガラスの まどに さかな
    for (const s2 of [-1, 1]) { const wx = s2 * 45; box(c, wx - 21, -67, 42, 47, 9, '#2c5876'); c.save(); c.beginPath(); c.roundRect(wx - 17, -63, 34, 39, 6); c.clip(); c.fillStyle = '#5cc5e4'; c.fillRect(wx - 18, -64, 36, 42); c.fillStyle = '#2f9fce'; c.fillRect(wx - 18, -46, 36, 24); c.fillStyle = '#f0dba6'; c.fillRect(wx - 18, -28, 36, 6);
      mv((c) => { const t = T0; c.save(); c.beginPath(); c.roundRect(wx - 17, -63, 34, 39, 6); c.clip(); const u = ((t / 5200 + (s2 > 0 ? 0.4 : 0)) % 1) * 2, d = u < 1 ? 1 : -1; c.save(); c.translate(wx + ((u < 1 ? u : 2 - u) - 0.5) * 46, -46 + Math.sin(t / 700 + s2) * 5); c.scale(d * 0.25, 0.25); SEA_ART[s2 < 0 ? 9 : 10](c, Math.sin(t / 150)); c.restore(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(wx - 14, -24); c.lineTo(wx - 4, -64); c.lineTo(wx + 3, -64); c.lineTo(wx - 7, -24); c.fill(); c.restore(); }); c.restore(); }
    // いりぐちと かんばん
    box(c, -19, -56, 38, 55, [19, 19, 2, 2], '#2c5876'); box(c, -14, -51, 28, 50, [14, 14, 2, 2], '#8fdcf0'); box(c, -1, -51, 2, 50, 0, '#2c5876');
    mv((c) => { const t = T0; c.save(); c.translate(0, -98 + Math.sin(t / 900) * 1.5); c.scale(0.62, 0.62); oval(c, 0, 0, 42, 32, '#fff6dc'); SEA_ART[9](c, Math.sin(t / 220)); c.restore(); cap(c, 0, -122, 62, 9, 3); });
    for (const q of [-56, 56]) cap(c, q, -82, 32, 6, q);
  }
}
