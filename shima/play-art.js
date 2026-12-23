// 🎵 ふむと なる みちと ⛸ スケートリンク。だれが どの ますに いるかだけで きまるので、つうしんは いらない
import { PAVE } from './garden.js?v=22';
import { note } from './song.js?v=15';
const T = 48, WHO = new Map(), hits = [], KEEP = 6000;
export const paveAt = (S, x, y) => { const c = S.garden.p.get(Math.floor(y) * S.W + Math.floor(x)); return (c && Object.hasOwn(PAVE, c[0]) && PAVE[c[0]]) || null; };
export function tread(S, id, x, y, t, sound, far) { // まいフレーム ひとりずつ。far = じぶんからの きょり
  let q = WHO.get(id); const i = Math.floor(y) * S.W + Math.floor(x);
  if (!q || t - q.t > 1000 || Math.hypot(x - q.x, y - q.y) > 3) { q = { i, x, y, t, go: -9999, stop: -9999, vx: 0, line: [] }; WHO.set(id, q); return; }
  const d = Math.hypot(x - q.x, y - q.y), D = paveAt(S, x, y);
  if (d > 0.004) { if (t - q.go > 300) q.start = t; q.go = t; q.vx += (Math.sign(x - q.x) * Math.min(1, Math.abs(x - q.x) / d) - q.vx) * 0.15; }
  if (D?.ice) { const l = q.line, e = l.at(-1); if (!e || Math.hypot(e[0] - x, e[1] - y) > 0.12) { l.push([x, y, t]); if (l.length > 90) l.shift(); } } else if (q.line.length && q.line.at(-1)[2]) q.line.push([x, y, 0]); // 0 = きれめ
  if (i !== q.i && D?.note) { hits.push({ i, v: D.note, t }); if (hits.length > 40) hits.shift(); if (far < 11) note(sound, D.note, +(S.song?.[16] || 0), Math.max(0.25, 1 - far / 12)); }
  let got = 0; // 🏁 スタートを でた ときから はかる。ゴールを ふむと おわり
  if (D?.race === 1) { q.run = t; if (i !== q.i && far < 8) sound.tone(880, 0.12, 'square', 0.05); } else if (q.run) { if (D?.race === 2) { got = (t - q.run) / 1000; q.run = 0; q.res = { t, s: got }; if (far < 12) for (let k = 0; k < 26; k++) bits.push({ t, x: x * T, y: y * T - 30, a: Math.random() * 6.3, v: 60 + Math.random() * 130, c: `hsl(${k * 47} 85% 62%)` }); } else if (t - q.run > RACE_MAX) q.run = 0; }
  Object.assign(q, { i, x, y, t }); return got;
}
export const racing = (id, t) => { const q = WHO.get(id); return !!q?.run && t - q.run > 0 && t - q.t < 400 && t - q.go < 2500; }; // かけっこの とちゅう（とまって しばらく したら ふつうに もどる）
export const confetti = (x, y, t) => { for (let k = 0; k < 40; k++) bits.push({ t, x, y, a: Math.random() * 6.28, v: 50 + Math.random() * 110, c: ['#ff5a5a', '#ffd23f', '#5ad06f', '#4aa3f0', '#e06be0'][k % 5] }); };
const bits = [], RACE_MAX = 120000;
export const secs = (s) => s.toFixed(1) + 'びょう';
export function drawRace(g, t) { // あたまの うえの じかんと かみふぶき
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const q of WHO.values()) {
    if (t - q.t > 400) continue; const run = q.run && t - q.run > 150, done = q.res && t - q.res.t < 5000; if (!run && !done) continue;
    const s = secs(run ? (t - q.run) / 1000 : q.res.s), x = q.x * T, y = q.y * T - 78; g.font = `800 ${run ? 17 : 21}px system-ui`; const w = g.measureText(s).width + 20; g.fillStyle = run ? 'rgba(255,255,255,.93)' : '#ffd84d'; g.beginPath(); g.roundRect(x - w / 2, y - 15, w, 30, 15); g.fill(); g.fillStyle = '#4a3622'; g.fillText(s, x, y + 1);
  }
  while (bits.length && t - bits[0].t > 1300) bits.shift();
  for (const b of bits) { const u = (t - b.t) / 1000; g.globalAlpha = Math.max(0, 1 - u / 1.3); g.fillStyle = b.c; g.fillRect(b.x + Math.cos(b.a) * b.v * u - 3, b.y + Math.sin(b.a) * b.v * u + 150 * u * u - 3, 7, 5); } g.globalAlpha = 1;
}
export function glide(id, t) { // すべる すがた: かたむきと、とまった ときの くるり
  const q = WHO.get(id); if (!q) return { lean: 0, spin: 1 }; const u = t - q.go; if (u < 120) return { lean: q.vx * 0.2, spin: 1 };
  if (q.go - (q.start ?? q.go) > 500 && u < 1300) { const c = Math.cos((u - 120) / 1180 * Math.PI * 4); return { lean: 0, spin: Math.abs(c) < 0.15 ? 0.15 : c }; } return { lean: 0, spin: 1 };
}
export function drawPlay(g, S, t) {
  g.lineCap = 'round'; g.lineWidth = 2;
  for (const [id, q] of WHO) {
    if (t - q.t > KEEP) { WHO.delete(id); continue; } const l = q.line; while (l.length && (l[0][2] ? t - l[0][2] > KEEP : l.length === 1 || t - (l[1][2] || 0) > KEEP)) l.shift();
    for (let k = 1; k < l.length; k++) { const a = l[k - 1], b = l[k]; if (!a[2] || !b[2]) continue; g.strokeStyle = `rgba(110,160,205,${0.65 * (1 - (t - b[2]) / KEEP)})`; for (const s of [-4, 4]) { g.beginPath(); g.moveTo(a[0] * T + s, a[1] * T); g.lineTo(b[0] * T + s, b[1] * T); g.stroke(); } }
  }
  while (hits.length && t - hits[0].t > 900) hits.shift();
  for (const h of hits) { const u = (t - h.t) / 900, x = (h.i % S.W) * T, y = Math.floor(h.i / S.W) * T; g.globalAlpha = (1 - u) * 0.75; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 3, y + 3, T - 6, T - 6, 10); g.fill(); }
  g.globalAlpha = 1;
}
export function drawNotes(g, S, t) { // おとの うえに とぶ おんぷ
  for (const h of hits) { const u = (t - h.t) / 900; g.globalAlpha = 1 - u; quaver(g, (h.i % S.W + 0.5) * T + 16 + Math.sin(u * 6) * 5, (Math.floor(h.i / S.W) + 0.5) * T - 30 - u * 46, 1.3, hue(h.v)); } g.globalAlpha = 1;
}
export const hue = (v) => `hsl(${(v - 1) * 42} 80% 62%)`;
export function quaver(g, x, y, k, c) { g.fillStyle = g.strokeStyle = c; g.lineWidth = 2.6 * k; g.lineCap = 'round'; g.beginPath(); g.ellipse(x - 3 * k, y + 7 * k, 5 * k, 3.8 * k, -0.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 1.4 * k, y + 6 * k); g.lineTo(x + 1.4 * k, y - 8 * k); g.quadraticCurveTo(x + 3 * k, y - 3 * k, x + 8 * k, y - 2 * k); g.stroke(); }
