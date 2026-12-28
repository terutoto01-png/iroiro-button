// たまころ だいぼうけんの え（tamakoro.html で つかう）。まうえから みた 2D。
// たかさの ある ものは、かたむきと がめんの まんなかからの はなれぐあいで すこし ずらして、おぼんの ように みせる
const px = (x, h) => x + h * (vt.x * 0.34 + (x - cam.x) * 0.0007), py = (y, h) => y + h * (vt.y * 0.34 + (y - cam.y) * 0.0007);
function toScreen(x, y, h) { return [(px(x, h) - cam.x) * S + W / 2, (py(y, h) - cam.y) * S + H / 2]; }
const seen = (x, y, m) => Math.abs(x - cam.x) < W / S / 2 + m && Math.abs(y - cam.y) < H / S / 2 + m;
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const oval = (x, y, a, b, c, rot = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, rot, 0, TAU); ctx.fill(); };
function box(x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
const SHADE = 'rgba(40,40,70,.2)';

// よく つかう えは いちど だけ かいて つかいまわす
const arts = new Map();
function art(key, size, fn) {
  let c = arts.get(key);
  if (!c) { const k = Math.min(2, DPR * Math.max(1, S)); c = document.createElement('canvas'); c.width = c.height = Math.ceil(size * k); const g = c.getContext('2d'); g.scale(k, k); g.translate(size / 2, size / 2); fn(g); c.size = size; arts.set(key, c); }
  return c;
}
addEventListener('resize', () => arts.clear());
const stamp = (c, x, y, k = 1) => { const s = c.size * k; ctx.drawImage(c, x - s / 2, y - s / 2, s, s); };
const blob = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

function grass(th) { // くさはらの じめん（くりかえしの もよう）
  return art('grass' + st.thName, 256, (g) => {
    g.translate(-128, -128); g.fillStyle = th.g1; g.fillRect(0, 0, 256, 256); g.fillStyle = th.g2; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128);
    g.strokeStyle = th.dark ? 'rgba(170,160,255,.22)' : st.thName === 'snow' ? 'rgba(130,160,200,.25)' : 'rgba(40,90,40,.17)'; g.lineWidth = 3; g.lineCap = 'round';
    for (const [x, y] of [[30, 40], [170, 30], [95, 110], [215, 95], [45, 180], [140, 200], [225, 215]]) { g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x - 3, y); g.moveTo(x, y - 10); g.lineTo(x, y); g.moveTo(x + 7, y - 7); g.lineTo(x + 3, y); g.stroke(); }
  });
}
function strokeSegs(list, e, c, dy = 0) {
  ctx.strokeStyle = c; ctx.lineCap = 'round';
  for (const s of list) {
    const m = s.w + 40; if (Math.max(s.x1, s.x2) + m < cam.x - W / S / 2 || Math.min(s.x1, s.x2) - m > cam.x + W / S / 2 || Math.max(s.y1, s.y2) + m < cam.y - H / S / 2 || Math.min(s.y1, s.y2) - m > cam.y + H / S / 2) continue;
    ctx.lineWidth = (s.w + e) * 2; ctx.beginPath(); ctx.moveTo(s.x1, s.y1 + dy); ctx.lineTo(s.x2 + 0.01, s.y2 + dy); ctx.stroke();
  }
}
function at(o, fn, a = o.a) { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(a); fn(); ctx.restore(); }

// たに・かわ: ほそながく、はしが すぼまる
function gorge(o, e) {
  const g = o.gap / 2 + e, L = PIT_LEN + e, n = 14; ctx.beginPath();
  for (let i = -n; i <= n; i++) { const v = i / n * L, k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(i / n), 5)), 0.5), wob = Math.abs(v) < o.w + 30 ? 0 : Math.sin(v * 0.05) * 10; ctx.lineTo(-g * k + wob * k, v); }
  for (let i = n; i >= -n; i--) { const v = i / n * L, k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(i / n), 5)), 0.5), wob = Math.abs(v) < o.w + 30 ? 0 : Math.sin(v * 0.05 + 1) * 10; ctx.lineTo(g * k + wob * k, v); }
  ctx.closePath();
}
function drawPit(o, th) {
  at(o, () => {
    const spin = o.kind === 'spin', shape = (e) => { if (spin) { ctx.beginPath(); ctx.arc(0, 0, o.R + e, 0, TAU); } else gorge(o, e); };
    ctx.fillStyle = o.wet ? '#fff4d0' : th.p2; shape(9); ctx.fill();
    ctx.save(); shape(0); ctx.clip();
    if (o.wet) {
      ctx.fillStyle = th.liquid || '#43aef0'; ctx.fillRect(-o.gap, -PIT_LEN - 20, o.gap * 2, PIT_LEN * 2 + 40);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) { const v = ((i * 97 + T * 90) % (PIT_LEN * 2 + 60)) - PIT_LEN - 30, u = Math.sin(i * 2.3) * o.gap * 0.32; ctx.beginPath(); ctx.moveTo(u, v); ctx.quadraticCurveTo(u + 9, v + 18, u, v + 36); ctx.stroke(); }
      if (o.full) { const k = smooth(o.k), w = o.w + 40; box(-o.gap / 2 - 12, -w * k, o.gap + 24, w * 2 * k, 40, '#cfe3f2'); box(-o.gap / 2 - 12, -w * k - 7, o.gap + 24, w * 2 * k - 8, 40, '#ffffff'); }
    } else { // ふかい たに。そこは はんたいに ずれる
      const sx = -vt.x * 24, sy = -vt.y * 24, c = Math.cos(-o.a), s = Math.sin(-o.a), dx = sx * c - sy * s, dy = sx * s + sy * c;
      ctx.fillStyle = th.pit[0]; ctx.fillRect(-900, -500, 1800, 1000);
      ctx.save(); ctx.translate(dx, dy); ctx.fillStyle = th.pit[1]; shape(-26); ctx.fill();
      for (let i = 0; i < 5; i++) { const v = spin ? Math.sin(i * 2.6 + T * 0.1) * o.R * 0.6 : ((i * 190 + T * 14) % (PIT_LEN * 2)) - PIT_LEN, u = Math.cos(i * 4.1) * (spin ? o.R * 0.5 : o.gap * 0.2); ctx.globalAlpha = 0.2; oval(u, v, 34, 24, '#fff'); oval(u + 22, v + 12, 24, 18, '#fff'); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    ctx.restore();
  });
}
function plank(len, w, c, c2, lift = 0) { // いたの はし（よこむき）
  box(-len / 2, -w, len, w * 2, 14, c); ctx.strokeStyle = c2; ctx.lineWidth = 4; ctx.beginPath(); for (let u = -len / 2 + 36; u < len / 2 - 10; u += 36) { ctx.moveTo(u, -w + 5); ctx.lineTo(u, w - 5); } ctx.stroke();
}
const floorArt = { // みちの うえに ひらたく ある もの
  jump(o, th) {
    drawPit(o, th);
    for (const side of o.two ? [1, -1] : [1]) at(o, () => { // ジャンプだい: むこうへ とぶ やじるしが ながれる
      ctx.scale(side, 1);
      const u = -o.gap / 2 - 42, w = o.w - 14, up = Math.max(0, 1 - (T - (o.pop || -9)) * 3) * 12 * ((o.side || 1) === side);
      box(u - 34, -w + 8, 72, w * 2, 18, SHADE); box(u - 34 + up, -w, 70, w * 2, 18, '#ff5a7a'); box(u - 28 + up, -w + 6, 58, w * 2 - 12, 14, '#ff8aa2');
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 11; ctx.lineCap = ctx.lineJoin = 'round';
      const n = Math.floor((w - 24) / 62); for (let i = -n; i <= n; i++) { const k = Math.sin(T * 6 - Math.abs(i)) * 5 + up; ctx.beginPath(); ctx.moveTo(u - 8 + k, i * 62 - 13); ctx.lineTo(u + 7 + k, i * 62); ctx.lineTo(u - 8 + k, i * 62 + 13); ctx.stroke(); }
    });
  },
  river(o, th) { drawPit(o, th); },
  gap(o, th) { drawPit(o, th); },
  raft(o, th) { // まるたの いかだ
    drawPit(o, th);
    at(o, () => { ctx.translate(o.u, Math.sin(T * 2.2) * 3); const L = o.len / 2, n = 6, h = o.w * 2 / n; box(-L + 6, -o.w + 12, L * 2, o.w * 2, 16, 'rgba(0,30,60,.25)');
      for (let i = 0; i < n; i++) { box(-L, -o.w + h * i, L * 2, h - 2, h / 2, i % 2 ? '#c98a4c' : '#b9783c'); dot(L - h / 2, -o.w + h * (i + 0.5) - 1, h * 0.3, '#f0c890'); dot(-L + h / 2, -o.w + h * (i + 0.5) - 1, h * 0.3, '#f0c890'); }
      for (const u of [-L * 0.55, L * 0.55]) box(u - 6, -o.w - 3, 12, o.w * 2 + 4, 6, '#fff0cf');
      for (const m of [-1, 1]) box(-L + 8, m * o.w - 6, L * 2 - 16, 12, 6, o.dock ? '#4fc66a' : '#ff6f61'); }); // みどり = のりおり できる
  },
  belt(o) {
    at(o, () => { const L = o.len / 2, w = o.w, f = o.pow > 0; box(-L, -w, L * 2, w * 2, 22, f ? '#4aa8f0' : '#f0708a'); box(-L + 8, -w + 8, L * 2 - 16, w * 2 - 16, 16, f ? '#6fc2ff' : '#ff97ab');
      ctx.save(); ctx.beginPath(); ctx.rect(-L + 8, -w + 8, L * 2 - 16, w * 2 - 16); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 13; ctx.lineCap = ctx.lineJoin = 'round'; const s = f ? 1 : -1, off = (T * (f ? 260 : 130)) % 90;
      for (let u = -L - 90; u < L + 180; u += 90) { const x = u + off * s; ctx.beginPath(); ctx.moveTo(x - 20 * s, -w * 0.5); ctx.lineTo(x + 16 * s, 0); ctx.lineTo(x - 20 * s, w * 0.5); ctx.stroke(); } ctx.restore(); });
  },
  pad(o) {
    const { x, y } = o, b = o.form === 'balloon'; oval(x, y + 6, 66, 62, SHADE); dot(x, y, 62, b ? '#ff8fae' : '#8a7d72'); dot(x, y, 52, b ? '#ffd6e2' : '#cdbfb0'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 44 + Math.sin(T * 5) * 5, 0, TAU); ctx.stroke();
    if (b) for (const [i, c] of [[-1, '#ffd23f'], [1, '#5bc0ff'], [0, '#ff5a7a']]) { const h = 58 + Math.sin(T * 2 + i) * 6, X = px(x + i * 20, h), Y = py(y - Math.abs(i) * -6, h) - 26; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y + 20); ctx.stroke(); oval(X, Y, 19, 23, c); oval(X - 6, Y - 8, 5, 7, 'rgba(255,255,255,.7)'); }
    else { const Y = y - 4 - Math.abs(Math.sin(T * 2.4)) * 9; boulder(x, Y, 31); }
  },
  sw(o) {
    const c = COLS[o.id], d = o.down ? 0 : 9, t = st.open[o.id], on = t > T; dot(o.x, o.y + 5, 60, SHADE); dot(o.x, o.y, 58, '#5a5468'); dot(o.x, o.y, 50, '#fff');
    dot(o.x, o.y + 3, 42, c[1]); dot(px(o.x, d), py(o.y, d) - d * 0.6, 42, on ? '#fff3a0' : c[0]); star(px(o.x, d), py(o.y, d) - d * 0.6, 22, on ? c[0] : '#fff');
    if (on && o.time) { ctx.strokeStyle = c[0]; ctx.lineWidth = 11; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(o.x, o.y, 70, -TAU / 4, -TAU / 4 + TAU * (t - T) / o.time); ctx.stroke(); }
  },
  warp(o) { // うずまきの どかん。おなじ いろ どうしが つながる
    const c = PIPES[o.id]; oval(o.x + 4, o.y + 8, 68, 66, SHADE); dot(o.x, o.y, 64, c[1]); dot(o.x, o.y - 3, 58, c[0]); dot(o.x, o.y, 44, '#2a2048');
    ctx.strokeStyle = c[0]; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = 0; i <= 14; i++) { const a = i * 0.24 - T * 4 + k * TAU / 3, d = 5 + i * 2.5; ctx.lineTo(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d); } ctx.stroke(); }
  },
  geyser(o) {
    dot(o.x, o.y + 3, 56, 'rgba(40,10,10,.35)'); dot(o.x, o.y, 52, '#6a4a48'); dot(o.x, o.y, 40, '#3a2220'); const w = o.warn ? 0.6 + Math.sin(T * 30) * 0.4 : 0.25; ctx.globalAlpha = w; dot(o.x, o.y, 33, '#ff8a1f'); ctx.globalAlpha = 1;
    if (o.warn) { ctx.strokeStyle = '#ff4d2e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(o.x, o.y, 62, 0, TAU); ctx.stroke(); }
  },
  seesaw(o, th) {
    drawPit(o, th);
    at(o, () => { // さがった がわは ちいさく くらく、あがった がわは おおきく あかるく
      const L = o.len / 2, k = o.tip, n = 9, cs = Math.cos(o.a), sn = Math.sin(o.a);
      const P = (u, v) => { const h = -u / L * k * 30 + 14, m = 1 + h * 0.0045; return [u + h * 0.5 * (vt.x * cs + vt.y * sn), v * m + h * 0.5 * (-vt.x * sn + vt.y * cs)]; };
      ctx.fillStyle = 'rgba(0,0,20,.25)'; ctx.fillRect(-L + 20, -o.w + 16, L * 2 - 40, o.w * 2);
      box(-14, -o.w - 26, 28, o.w * 2 + 52, 12, '#6a5a8a');
      for (let i = 0; i < n * 2; i++) {
        const u0 = -L + i * L / n, u1 = u0 + L / n, a = P(u0, -o.w), b = P(u1, -o.w), c = P(u1, o.w), d = P(u0, o.w), up = -(u0 + u1) / 2 / L * k;
        ctx.fillStyle = `hsl(${i % 2 ? 40 : 46}, 92%, ${62 + up * 13}%)`; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.fill();
      }
      ctx.lineCap = 'round'; ctx.lineWidth = o.rail ? 13 : 7; ctx.strokeStyle = o.rail ? '#ff6f61' : '#e08a2c';
      for (const m of [-1, 1]) { ctx.beginPath(); ctx.moveTo(...P(-L + 6, o.w * m)); ctx.lineTo(...P(L - 6, o.w * m)); ctx.stroke(); }
      const [cx, cy] = P(0, 0); dot(cx, cy, 15, '#6a5a8a'); dot(cx - 3, cy - 3, 7, '#b9a8dc');
    });
  },
  spin(o, th) {
    drawPit(o, th);
    at(o, () => { const w = o.w; ctx.save(); ctx.translate(vt.x * 4, vt.y * 4); box(-o.R + 8, -w + 14, o.R * 2 - 16, w * 2, 14, 'rgba(0,0,20,.28)'); ctx.restore();
      plank(o.R * 2 + 6, w, '#ffd36b', '#e6ab3e'); const c = o.moving ? '#ff6f61' : '#4fc66a'; // とまっている = みどり
      for (const m of [-1, 1]) { box(-o.R + 4, w * m - 7, o.R * 2 - 8, 14, 7, c); }
      dot(0, 0, 24, '#6a5a8a'); dot(-4, -4, 11, '#b9a8dc'); }, o.r);
  },
  fan(o) { at(o, () => { ctx.strokeStyle = 'rgba(90,150,210,.22)'; ctx.lineWidth = 9; ctx.lineCap = ctx.lineJoin = 'round'; for (let u = o.len / 2 - 60; u > -o.len / 2; u -= 130) { ctx.beginPath(); ctx.moveTo(u + 14, -26); ctx.lineTo(u - 12, 0); ctx.lineTo(u + 14, 26); ctx.stroke(); } }); },
  fire(o) {
    const { x, y } = o; oval(x, y + 6, 66, 62, SHADE); dot(x, y, 62, '#7a5a4a');
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; dot(x + Math.cos(a) * 55, y + Math.sin(a) * 55, 15, i % 2 ? '#a9a4a0' : '#c2bdb8'); }
    dot(x, y, 42, '#ff7a2a'); dot(x, y, 34 + Math.sin(T * 9) * 3, '#ffb52e'); dot(x, y, 20 + Math.sin(T * 13) * 3, '#fff0a0');
    if (seen(x, y, 80) && Math.random() < 0.35) puff(x + rand(-24, 24), y + rand(-24, 24), 1, { c: ['#ffd23f', '#ff8a1f', '#ff5a2e'], v: 20, vz: 170, r: 17, life: 0.7 });
  },
  cat(o) { oval(o.x, o.y + 12, 132, 116, SHADE); oval(o.x, o.y, 130, 116, '#ff8fb0'); oval(o.x, o.y, 112, 99, '#ffb7cc'); },
};
const COLS = { r: ['#ff5a5a', '#b52f3a'], b: ['#4a90f0', '#2658a8'], g: ['#4fc66a', '#268040'], y: ['#ffb52e', '#c07a10'] };
const PIPES = { a: ['#5fd07a', '#2c8a48'], b: ['#5bb8ff', '#2a72b8'], c: ['#ffb84a', '#c07a1a'], d: ['#ff7ab0', '#b83a70'], x: ['#ffe14d', '#c09a10'] };
function boulder(x, y, r) { dot(x + 2, y + 4, r, '#6a5f58'); dot(x, y, r, '#9c9088'); oval(x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.28, '#bdb2a8'); ctx.strokeStyle = '#6a5f58'; ctx.lineWidth = r * 0.1; ctx.beginPath(); ctx.moveTo(x + r * 0.2, y - r * 0.6); ctx.lineTo(x + r * 0.4, y - r * 0.1); ctx.lineTo(x + r * 0.15, y + r * 0.3); ctx.stroke(); }
const tallArt = {
  block(o) { // れんがの ブロック
    if (o.hp <= 0) return; const n = Math.round(o.w * 2 / 62), w = o.w * 2 / n;
    for (const [h, a, b] of [[0, '#8a4f2c', 0], [20, '#b86f3c', 0], [40, '#d9925a', '#eeb07a']]) for (let i = 0; i < n; i++) { const [x, y] = world(o, 0, -o.w + w * (i + 0.5)); ctx.save(); ctx.translate(px(x, h), py(y, h)); ctx.rotate(o.a); box(-28, -w / 2, 56, w - 3, 8, a); if (b) { box(-20, -w / 2 + 7, 40, w - 17, 5, b); ctx.strokeStyle = '#8a4f2c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(3, 0); ctx.lineTo(-4, 11); ctx.stroke(); } ctx.restore(); }
  },
  gate(o) { // さくの とびら: あくと りょうがわへ ひっこむ
    const c = COLS[o.id], n = 6, w = o.w * 2 / n; for (const h of [0, 34]) for (let i = 0; i < n; i++) {
      const side = i < n / 2 ? -1 : 1, v0 = -o.w + w * (i + 0.5), v = lerp(v0, side * (o.w + 14), smooth(o.k)), [x, y] = world(o, 0, v); ctx.save(); ctx.translate(px(x, h), py(y, h)); ctx.rotate(o.a); box(-15, -w / 2 + 2, 30, w - 4, 9, h ? c[0] : c[1]); if (h) dot(0, 0, 6, '#fff'); ctx.restore(); }
    if (o.k < 0.4) { const X = px(o.x, 40), Y = py(o.y, 40); dot(X, Y, 25, '#fff'); star(X, Y, 19, c[0]); }
  },
  walker(o) {
    const h = 22, hopY = Math.abs(Math.sin(o.t * 9 / o.spd)) * 7, X = px(o.x, h), Y = py(o.y, h) - hopY, r = o.r, hit = T - (o.pop || -9) < 0.5; oval(o.x + 4, o.y + 10, r, r * 0.85, SHADE);
    const face = (y, ink = '#3a2a28') => { for (const s of [-1, 1]) { if (hit) { ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(X + s * 7, Y + y - 4); ctx.lineTo(X + s * 14, Y + y + 3); ctx.stroke(); } else dot(X + s * 10, Y + y, 4.5, ink); oval(X + s * 17, Y + y + 8, 5, 3.5, 'rgba(255,110,130,.55)'); } };
    if (o.skin === 'penguin') { oval(X - 31, Y + 4, 9, 19, '#2a3a5a', 0.4); oval(X + 31, Y + 4, 9, 19, '#2a3a5a', -0.4); oval(X, Y, 31, 35, '#33476e'); oval(X, Y + 6, 23, 26, '#fff'); face(-6); oval(X, Y + 3, 8, 5, '#ffb02e'); }
    else if (o.skin === 'frog') { oval(X, Y + 4, 36, 29, '#4fb84a'); for (const s of [-1, 1]) { dot(X + s * 17, Y - 20, 13, '#4fb84a'); dot(X + s * 17, Y - 21, 9, '#fff'); dot(X + s * 17, Y - 20, 5, '#2a3a28'); oval(X + s * 24, Y + 8, 6, 4, 'rgba(255,120,120,.6)'); } oval(X, Y + 12, 26, 15, '#d5f0a0'); ctx.strokeStyle = '#2a6a2a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(X, Y + 1, 13, 0.3, Math.PI - 0.3); ctx.stroke(); }
    else if (o.skin === 'alien') { ctx.strokeStyle = '#8be04a'; ctx.lineWidth = 5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(X + s * 10, Y - 24); ctx.lineTo(X + s * 18, Y - 44); ctx.stroke(); dot(X + s * 18, Y - 46, 7, '#ffe14d'); } oval(X, Y, 35, 32, '#a5f06a'); for (const s of [-1, 1]) { oval(X + s * 13, Y - 4, 9, 12, '#26304a', s * 0.3); dot(X + s * 11, Y - 9, 3, '#fff'); } ctx.strokeStyle = '#3a7a2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X, Y + 9, 8, 0.3, Math.PI - 0.3); ctx.stroke(); }
    else { for (let i = 0; i < 9; i++) dot(X + Math.cos(i * 0.698) * r * 0.72, Y + Math.sin(i * 0.698) * r * 0.62, 14, '#fff'); oval(X, Y, r * 0.8, r * 0.7, '#fff'); for (const s of [-1, 1]) oval(X + s * 25, Y + 1, 11, 6, '#f2c8b0', s * 0.35); oval(X, Y + 5, 21, 20, '#ffe3d0'); face(2); oval(X, Y + 11, 5, 3.5, '#d98a80'); for (const d of [-9, 0, 9]) dot(X + d, Y - 14, 8, '#fff'); }
  },
  geyser(o) { if (o.blow > 0) for (let i = 0; i < 7; i++) { const h = i * 26 * o.blow, m = Math.sin(T * 20 + i) * 5; ctx.globalAlpha = 0.85 - i * 0.08; dot(px(o.x, h) + m, py(o.y, h) - h * 0.25, (44 - i * 3.5) * o.blow, ['#ff4d2e', '#ff6a1f', '#ff8a1f', '#ffa52a', '#ffc23a', '#ffd95a', '#fff0a0'][i]); } ctx.globalAlpha = 1; }, // みちの うえに たつ もの
  ice(o) {
    if (o.hp <= 0) return; const n = Math.round(o.w * 2 / 62), w = o.w * 2 / n, k = 0.55 + o.hp * 0.45;
    for (let i = 0; i < n; i++) {
      const [x, y] = world(o, 0, -o.w + w * (i + 0.5));
      const cube = (h, a, b) => { ctx.save(); ctx.translate(px(x, h), py(y, h)); ctx.rotate(o.a); const m = k * (1 + h * 0.001); box(-27 * m, -w / 2 * m, 54 * m, w * m - 3, 11, a); if (b) { box(-19 * m, -w / 2 * m + 8, 38 * m, w * m - 19, 7, b); box(-14, -w / 2 * m + 12, 8, w * m * 0.4, 4, '#fff'); } ctx.restore(); };
      cube(0, '#5fb0d8'); cube(18, '#7cc6e8'); cube(36, 'rgba(178,232,250,.96)', 'rgba(222,246,255,.95)');
    }
  },
  bump(o) { // ぼよんと はねる きのこ
    const k = 1 + Math.max(0, 1 - (T - (o.pop || -9)) * 3) * 0.3 * Math.abs(Math.sin((T - (o.pop || 0)) * 22)), h = 26, x = px(o.x, h), y = py(o.y, h);
    oval(o.x + 5, o.y + 9, o.r, o.r, SHADE); dot(o.x, o.y, o.r * 0.6, '#fff3dc'); dot(x, y, (o.r + 3) * k, '#d93a4c'); dot(x - 2, y - 2, o.r * k, '#ff5668');
    for (let i = 0; i < 5; i++) dot(x + Math.cos(i * 1.257 + 0.4) * o.r * 0.62 * k, y + Math.sin(i * 1.257 + 0.4) * o.r * 0.62 * k, o.r * 0.17, '#fff'); dot(x, y, o.r * 0.25, '#fff');
  },
  fan(o) { // みちの おくで まわる せんぷうき（とりの いろの はね）
    const d = o.len / 2 + o.w + 62, [x, y] = world(o, d, 0), a = o.a + Math.PI / 2; if (!seen(x, y, 200)) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); // した（+y）が かぜの でる ほう
    box(-104, -8, 208, 66, 30, SHADE); box(-104, -26, 208, 72, 32, '#4a90d9'); box(-96, -26, 192, 52, 26, '#6fb1ef');
    dot(-42, -6, 9, '#2d3a55'); dot(42, -6, 9, '#2d3a55'); dot(-39, -9, 3, '#fff'); dot(39, -9, 3, '#fff'); oval(-62, 10, 11, 7, '#ff9db4'); oval(62, 10, 11, 7, '#ff9db4');
    const m = o.blow; oval(0, 14, 13 + m * 9, 8 + m * 12, '#2d3a55');
    ctx.restore();
    const [fx, fy] = world(o, d - 62, 0); ctx.save(); ctx.translate(px(fx, 30), py(fy, 30)); ctx.rotate(a);
    ctx.scale(1, 0.42); ctx.rotate(o.rot); for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); oval(38, 0, 38, 19, ['#ff6f61', '#ffd23f', '#5fd07a', '#b88cff'][i]); } dot(0, 0, 13, '#fff'); ctx.restore();
  },
  cat(o) {
    const br = Math.sin(T * 2) * 2, awake = o.st !== 'sleep', warn = o.ear > 0.35, x = px(o.x, 24), y = py(o.y, 24), c = '#ffa94d', c2 = '#e8842a';
    oval(o.x + 5, o.y + 12, 92, 80, SHADE);
    ctx.save(); ctx.translate(x, y); if (o.st === 'wake') ctx.translate(rand(-2, 2), rand(-2, 2));
    ctx.lineCap = 'round'; ctx.lineWidth = 25; ctx.strokeStyle = c2; ctx.beginPath(); ctx.arc(0, 8, 78, 0.25, 1.9 + Math.sin(T * 1.5) * 0.08); ctx.stroke(); // しっぽ
    oval(0, 0, 86 + br, 76 + br, c); ctx.lineWidth = 10; ctx.strokeStyle = c2; for (const a of [-0.75, -0.42, -0.1]) { ctx.beginPath(); ctx.arc(0, 0, 68, a - 0.06, a + 0.06); ctx.stroke(); ctx.beginPath(); ctx.moveTo(Math.cos(a) * 78, Math.sin(a) * 68); ctx.lineTo(Math.cos(a) * 52, Math.sin(a) * 46); ctx.stroke(); }
    const hx = -22, hy = 14 - (awake ? 14 : 0); ctx.translate(hx, hy); // かお
    const ear = warn || awake ? 1.15 : 1; for (const m of [-1, 1]) { ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(m * 50, -18); ctx.lineTo(m * 44 * ear, -66 * ear); ctx.lineTo(m * 12, -42); ctx.fill(); ctx.fillStyle = '#ffc4d4'; ctx.beginPath(); ctx.moveTo(m * 42, -28); ctx.lineTo(m * 40 * ear, -54 * ear); ctx.lineTo(m * 22, -42); ctx.fill(); }
    oval(0, 0, 54, 46, '#ffbd6e'); oval(0, 16, 25, 18, '#fff3e0'); ctx.lineWidth = 5; ctx.strokeStyle = '#5a3a2a';
    for (const m of [-1, 1]) {
      if (awake) { oval(m * 23, -6, 12, 14, '#fff'); oval(m * 23, -4, 6, 11, '#3a2a20'); }
      else if (warn) { ctx.beginPath(); ctx.moveTo(m * 23 - 11, -5); ctx.lineTo(m * 23 + 11, -5); ctx.stroke(); oval(m * 23, -1, 6, 5, '#3a2a20'); }
      else { ctx.beginPath(); ctx.arc(m * 23, -9, 10, 0.3, Math.PI - 0.3); ctx.stroke(); }
      ctx.lineWidth = 3; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(m * 34, 14 + k * 4); ctx.lineTo(m * 62, 12 + k * 9); ctx.stroke(); } ctx.lineWidth = 5; oval(m * 38, 11, 9, 6, 'rgba(255,120,140,.5)');
    }
    oval(0, 8, 7, 5, '#ff7a90'); if (awake) oval(0, 24, 12, o.st === 'wake' ? 14 : 8, '#b83a4a'); else { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-6, 14, 6, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.beginPath(); ctx.arc(6, 14, 6, 0.2, Math.PI - 0.2); ctx.stroke(); }
    ctx.restore();
    if (o.paw > 0) { const a = Math.atan2(o.back[1] - o.y, o.back[0] - o.x), k = Math.sin(o.paw * Math.PI) * 90 + 60, qx = o.x + Math.cos(a) * k, qy = o.y + Math.sin(a) * k; ctx.lineWidth = 34; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(qx, qy); ctx.stroke(); dot(qx, qy, 25, '#fff3e0'); }
    if (!awake) { // zzz。はやく ころがると だんだん あかい ！に なる
      if (warn) { ctx.font = `bold ${50 + o.ear * 30}px sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 9; ctx.strokeStyle = '#fff'; ctx.strokeText('！', x + 60, y - 62); ctx.fillStyle = '#ff3b3b'; ctx.fillText('！', x + 60, y - 62); }
      else for (let i = 0; i < 3; i++) { const k = (T * 0.45 + i / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); ctx.font = `bold ${22 + k * 24}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#6a5a8a'; ctx.lineWidth = 6; ctx.strokeText('z', x + 44 + k * 44, y - 46 - k * 70); ctx.fillText('z', x + 44 + k * 44, y - 46 - k * 70); ctx.globalAlpha = 1; }
    }
  },
};

function drawGoal() {
  const g = st.goal; if (!seen(g.x, g.y, 260)) return;
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#ff6f7f'; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, 122, i / 16 * TAU + T * 0.15, (i + 1) / 16 * TAU + T * 0.15); ctx.fill(); }
  dot(g.x, g.y, 98, '#fff6d8'); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(g.x, g.y, 72 + Math.sin(T * 4) * 6, 0, TAU); ctx.stroke();
  dot(g.x, g.y, 53, '#8a6a45'); dot(g.x + vt.x * 4, g.y + 4 + vt.y * 4, 45, '#3a2a20');
}
function drawFlag() {
  const g = st.goal; if (!seen(g.x, g.y, 300)) return; const x = g.x + Math.cos(g.a) * 122, y = g.y + Math.sin(g.a) * 122;
  if (st.castle && mode !== 'menu') { castle(g.x + Math.cos(g.a) * (g.r + 105), g.y + Math.sin(g.a) * (g.r + 105)); }
  const tx = px(x, 120), ty = py(y, 120) - 92; oval(x + 4, y + 5, 15, 11, SHADE); ctx.lineCap = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + 34, ty - 12 + Math.sin(T * 5) * 8, tx + 76, ty + 24 + Math.sin(T * 5 + 1) * 8); ctx.quadraticCurveTo(tx + 30, ty + 34, tx, ty + 50); ctx.fill(); dot(tx, ty - 3, 9, '#ffd23f');
}
function castle(x, y) {
  oval(x, y + 30, 170, 70, SHADE); box(x - 130, y - 80, 260, 120, 12, '#f3e8ff'); box(x - 130, y + 18, 260, 24, 10, '#cdb6ea');
  for (let i = -3; i <= 3; i++) box(x + i * 38 - 11, y - 98, 22, 26, 5, '#f3e8ff');
  for (const [d, h, c] of [[-120, 60, '#ff7ab0'], [120, 60, '#ff7ab0'], [0, 105, '#7a8cff']]) { box(x + d - 32, y - 60 - h, 64, 90 + h, 10, '#fff7ff'); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + d - 44, y - 58 - h); ctx.lineTo(x + d, y - 140 - h); ctx.lineTo(x + d + 44, y - 58 - h); ctx.fill(); box(x + d - 9, y - 30 - h, 18, 28, 9, '#ffd76a'); }
  box(x - 25, y - 16, 50, 58, 24, '#8a5a3a');
}

function star(x, y, r, c, rot = 0) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = rot + i * TAU / 10 - TAU / 4, k = i % 2 ? r * 0.5 : r; ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } ctx.closePath(); ctx.fill(); }

// ボール: もようは ほんとうに ころがり、かおは いつも こっちを むく
const DOTS = []; { const p = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, p); for (const a of [-1, 1]) for (const b of [-p, p]) DOTS.push([0, a / l, b / l], [a / l, b / l, 0], [b / l, 0, a / l]); }
function drawBall() {
  const b = ball, f = b.form; let r = b.r, h = b.z, al = 1, x = b.x, y = b.y;
  if (b.st === 'fall') { const k = Math.min(1, b.t / 0.75); r *= 1 - k * 0.8; al = 1 - k * k; }
  if (b.st === 'warp') { const k = b.t < 0.4 ? 1 - b.t / 0.4 : b.t < 0.75 ? 0 : Math.min(1, (b.t - 0.75) / 0.35); if (k <= 0) return; r *= k; }
  h += b.lift;
  if (b.st === 'goal') r *= 1 - smooth(b.t / 1.2) * 0.75;
  if (al <= 0.02 || (b.st === 'goal' && b.t > 1.2)) return;
  for (const o of st.things) if (o.kind === 'seesaw' && b.st === 'roll') { const [u, v] = local(o, x, y); if (Math.abs(u) < o.len / 2 && Math.abs(v) < o.w + 10) h += 14 - u / (o.len / 2) * o.tip * 30; }
  if (b.st !== 'fall') { ctx.globalAlpha = Math.max(0.08, 0.27 - h * 0.0006); oval(x + 5 + h * 0.12, y + r * 0.34 + h * 0.18, r * 0.98, r * 0.86, '#201830'); }
  if (f === 'balloon') { // ふうせんに ぶらさがる。のこり じかんが すくないと ちいさく なって ふるえる
    ctx.globalAlpha = al; const left = b.ft / FLY, m = (0.62 + left * 0.38) * 46, wob = b.ft < 2.5 ? Math.sin(T * 40) * 4 : Math.sin(T * 3) * 3, X = px(x, h + r) + wob, Y = py(y, h + r) - h * 0.35 - r - m - 34;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px(x, h + r), py(y, h + r) - h * 0.35 - r * 0.6); ctx.lineTo(X, Y + m); ctx.stroke();
    const c = b.ft < 2.5 && Math.sin(T * 16) > 0 ? '#ffd0da' : '#ff5a7a'; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(X, Y + m); ctx.lineTo(X - 9, Y + m + 13); ctx.lineTo(X + 9, Y + m + 13); ctx.fill(); oval(X, Y, m * 0.9, m * 1.06, c); oval(X - m * 0.32, Y - m * 0.4, m * 0.18, m * 0.28, 'rgba(255,255,255,.75)');
  }
  const X = px(x, h + r), Y = py(y, h + r) - h * 0.35, k = r * (1 + h * 0.0022), q = b.sq > 0 ? Math.sin(b.sq * 40) * b.sq * 0.7 : 0;
  ctx.globalAlpha = al; ctx.save(); ctx.translate(X, Y); ctx.scale(1 + q, 1 - q);
  if (f === 'fire') { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + T * 2, m = k * (1.05 + Math.sin(T * 14 + i * 2) * 0.12), vx = -b.vx * 0.03, vy = -b.vy * 0.03; dot(Math.cos(a) * m * 0.62 + vx, Math.sin(a) * m * 0.62 + vy, k * 0.62, i % 2 ? 'rgba(255,90,30,.75)' : 'rgba(255,170,30,.75)'); } if (Math.random() < 0.5) puff(b.x, b.y, 1, { c: ['#ffd23f', '#ff8a1f', '#ff5a2e'], v: 50, r: 16, z: 20, vz: 90, life: 0.5 }); }
  const C = f === 'fire' ? ['#fff0a0', '#ffb01f', '#f0521a'] : f === 'snow' ? ['#ffffff', '#f2f9ff', '#a9c8e6'] : f === 'rock' ? ['#d5cac0', '#a3978d', '#665b54'] : ['#ffd08a', '#ff9a3c', '#dd661a'];
  const g = ctx.createRadialGradient(-k * 0.35, -k * 0.4, k * 0.08, 0, 0, k); g.addColorStop(0, C[0]); g.addColorStop(0.5, C[1]); g.addColorStop(1, C[2]);
  dot(0, 0, k, g);
  const dc = f === 'fire' ? 'rgba(255,245,170,.7)' : f === 'snow' ? 'rgba(170,205,235,.65)' : f === 'rock' ? 'rgba(90,78,70,.6)' : 'rgba(255,248,226,.92)', m = b.m;
  for (const d of DOTS) { const dx = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], dy = m[3] * d[0] + m[4] * d[1] + m[5] * d[2], dz = m[6] * d[0] + m[7] * d[1] + m[8] * d[2]; if (dz > 0.08) oval(dx * k * 0.96, dy * k * 0.96, k * 0.21 * dz, k * 0.21, dc, Math.atan2(dy, dx)); }
  // かお
  const v = Math.hypot(b.vx, b.vy), tx = v > 20 ? b.vx / 600 : 0, ty = v > 20 ? b.vy / 600 : 0; b.look[0] += (tx - b.look[0]) * 0.15; b.look[1] += (ty - b.look[1]) * 0.15;
  const fx = b.look[0] * k * 0.42, fy = b.look[1] * k * 0.42, scared = b.st === 'fall' || b.st === 'air', ink = '#3a2418';
  for (const s of [-1, 1]) {
    const ex = fx + s * k * 0.33, ey = fy - k * 0.08;
    if (b.blink < 0 && !scared) { ctx.strokeStyle = ink; ctx.lineWidth = k * 0.08; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - k * 0.13, ey); ctx.lineTo(ex + k * 0.13, ey); ctx.stroke(); }
    else { oval(ex, ey, k * 0.2, k * (scared ? 0.29 : 0.25), '#fff'); oval(ex + b.look[0] * k * 0.12, ey + b.look[1] * k * 0.12, k * 0.12, k * 0.165, ink); dot(ex - k * 0.04, ey - k * 0.08, k * 0.05, '#fff'); }
    oval(fx + s * k * 0.56, fy + k * 0.2, k * 0.12, k * 0.08, 'rgba(255,90,110,.55)');
  }
  if (scared) oval(fx, fy + k * 0.38, k * 0.13, k * 0.17, '#8a2a30'); else { ctx.fillStyle = '#8a2a30'; ctx.beginPath(); ctx.arc(fx, fy + k * 0.24, k * 0.2, 0, Math.PI); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
  if (b.st === 'bird' || b.st === 'drop') bird(X, Y - k - 34, b.st === 'drop' ? b.t : 0);
}
function bird(x, y, up) { // たすけに くる とり
  y -= up * 900; const w = Math.sin(T * 22) * 0.7; ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 9, 18); ctx.lineTo(s * 13, 38); ctx.stroke(); }
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 20, -4); ctx.rotate(s * w); oval(s * 32, 0, 36, 16, '#3aa0e8'); ctx.restore(); }
  oval(0, 0, 31, 29, '#5cc0ff'); oval(0, 9, 20, 17, '#e8f7ff'); for (const s of [-1, 1]) { dot(s * 11, -8, 5, '#2a2a3a'); dot(s * 11 - 1.5, -10, 1.8, '#fff'); }
  ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(-7, -2); ctx.lineTo(7, -2); ctx.lineTo(0, 9); ctx.fill(); ctx.restore();
}

function draw() {
  if (!st) return; const th = st.th, sh = shake > 0 ? shake * 14 : 0;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.save(); ctx.translate(W / 2 + rand(-sh, sh), H / 2 + rand(-sh, sh)); ctx.scale(S, S); ctx.translate(-cam.x, -cam.y);
  const vw = W / S, vh = H / S, x0 = cam.x - vw / 2 - 20, y0 = cam.y - vh / 2 - 20, tile = grass(th);
  for (let x = Math.floor(x0 / 256) * 256; x < x0 + vw + 40; x += 256) for (let y = Math.floor(y0 / 256) * 256; y < y0 + vh + 40; y += 256) ctx.drawImage(tile, x, y, 257, 257);
  for (const f of st.flowers) if (seen(f.x, f.y, 20)) stamp(art('fl' + st.thName + f.c, 40, (g) => { for (let i = 0; i < 5; i++) blob(g, Math.cos(i * 1.257) * 8, Math.sin(i * 1.257) * 8, 6.5, th.fl[f.c]); blob(g, 0, 0, 5, '#ffc83a'); }), f.x, f.y, f.r / 9);
  strokeSegs(st.segs, 13, th.dark ? 'rgba(10,8,40,.35)' : 'rgba(60,80,60,.2)', 9); strokeSegs(st.segs, 8, th.p2); strokeSegs(st.segs, 0, th.p1);
  if (st.snow.length) { strokeSegs(st.snow, 5, '#c5dbee'); strokeSegs(st.snow, 0, '#ffffff'); for (const s of st.snow) for (let i = 0; i < 12; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 12) * s.w * 0.85, k = i / 12, x = lerp(s.x1, s.x2, k) + Math.cos(a) * d, y = lerp(s.y1, s.y2, k) + Math.sin(a) * d, tw = Math.sin(T * 3 + i * 1.7); if (tw > 0 && seen(x, y, 20)) star(x, y, tw * 9, '#a8d4f5'); } }
  if (st.slip.length) { // つるつるの こおり
    strokeSegs(st.slip, 5, '#8fcfe6'); strokeSegs(st.slip, 0, '#c4eefb'); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineCap = 'round'; ctx.lineWidth = 8;
    for (const s of st.slip) for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, a = i * 2.4, d = Math.sqrt(k) * s.w * 0.75, x = lerp(s.x1, s.x2, k) + Math.cos(a) * d, y = lerp(s.y1, s.y2, k) + Math.sin(a) * d; if (seen(x, y, 60)) { ctx.beginPath(); ctx.moveTo(x - 24, y + 18); ctx.lineTo(x + 10, y - 8); ctx.moveTo(x + 4, y + 20); ctx.lineTo(x + 22, y + 6); ctx.stroke(); } }
  }
  for (const o of st.things) if (floorArt[o.kind] && seen(o.x, o.y, PIT_LEN + 80)) floorArt[o.kind](o, th);
  drawGoal();
  for (const s of st.stars) if (!s.got && seen(s.x, s.y, 50)) { const h = 22 + Math.sin(T * 3 + s.x) * 7, X = px(s.x, h), Y = py(s.y, h) - h * 0.4; oval(s.x + 3, s.y + 12, 21, 13, SHADE); star(X, Y, 33, '#e8960c', Math.sin(T * 2 + s.y) * 0.2); star(X, Y - 2, 26, '#ffd93b', Math.sin(T * 2 + s.y) * 0.2); dot(X - 6, Y - 4, 2.6, '#5a3a10'); dot(X + 6, Y - 4, 2.6, '#5a3a10'); }
  const low = (ball.st === 'roll' && ball.lift < 20) || ball.st === 'warp' || ball.st === 'fall' || ball.st === 'goal';
  for (const o of st.things) if (tallArt[o.kind] && o.kind !== 'fan' && seen(o.x, o.y, 300)) tallArt[o.kind](o);
  if (low) drawBall();
  // しげみと き: 3まい かさねて ずらすと ふくらんで みえる
  const bs = st.bushes.filter(b => seen(b.x, b.y, 60)), ts = st.trees.filter(t => seen(t.x, t.y, 160));
  const A = (n, c) => art('b' + n + st.thName, 80, (g) => { for (let i = 0; i < 6; i++) blob(g, Math.cos(i * 1.047) * 13, Math.sin(i * 1.047) * 13, 14, c); blob(g, 0, 0, 20, c); });
  const b1 = A(1, th.b1), b2 = A(2, th.b2), b3 = art('b3' + st.thName, 80, (g) => { for (const [x, y, r] of [[-6, -7, 9], [6, -9, 6], [-11, 3, 5]]) blob(g, x, y, r, th.b3); });
  for (const b of bs) stamp(b1, b.x + 2, b.y + 5, b.r / 25);
  for (const b of bs) { stamp(b2, px(b.x, 16), py(b.y, 16), b.r / 28); stamp(b3, px(b.x, 26), py(b.y, 26), b.r / 28); }
  for (const t of ts) { oval(t.x + 12, t.y + 16, t.r * 1.02, t.r * 0.95, SHADE); dot(t.x, t.y, t.r * 0.28, '#7a5236'); }
  const TR = (n, c) => art('t' + n + st.thName, 200, (g) => { for (let i = 0; i < 9; i++) blob(g, Math.cos(i * 0.698) * 48, Math.sin(i * 0.698) * 48, 27, c); blob(g, 0, 0, 56, c); });
  const t1 = TR(1, th.t1), t2 = TR(2, th.t2), t3 = art('t3' + st.thName, 200, (g) => { for (const [x, y, r] of [[-14, -16, 24], [14, -22, 15], [-26, 10, 13], [12, 6, 9]]) blob(g, x, y, r, th.t3); });
  for (const t of ts) { stamp(t1, px(t.x, 36), py(t.y, 36), t.r / 72); stamp(t2, px(t.x, 76), py(t.y, 76), t.r / 88); stamp(t3, px(t.x, 104), py(t.y, 104), t.r / 88); if (st.thName === 'night') for (let i = 0; i < 3; i++) dot(px(t.x + Math.cos(i * 2 + t.x) * t.r * 0.45, 100), py(t.y + Math.sin(i * 2 + t.x) * t.r * 0.45, 100), 5 + Math.sin(T * 3 + i + t.y) * 2, '#ffe58a'); }
  for (const o of st.things) if (o.kind === 'fan') tallArt.fan(o);
  drawFlag();
  if (!low) drawBall();
  for (const p of parts) {
    if (!seen(p.x, p.y, 80)) continue; const k = p.t / p.life, X = px(p.x, p.z), Y = py(p.y, p.z) - p.z * 0.4;
    if (p.k === 'wind') { ctx.globalAlpha = Math.sin(k * Math.PI) * 0.75; ctx.strokeStyle = th.dark ? '#ffffff' : '#7fbbe6'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + Math.cos(p.rot) * p.r * 2.6, Y + Math.sin(p.rot) * p.r * 2.6); ctx.stroke(); }
    else if (p.k === 'paper') { ctx.globalAlpha = 1 - k * k; ctx.save(); ctx.translate(X, Y); ctx.rotate(p.rot + p.t * 6); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r * 0.5 * Math.cos(p.t * 9), p.r * 2, p.r * Math.cos(p.t * 9)); ctx.restore(); }
    else { ctx.globalAlpha = (p.k === 'soft' ? 0.6 : 0.95) * (1 - k); dot(X, Y, p.r * (p.k === 'soft' ? 0.6 + k : 1 - k * 0.6), p.c); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (th.dark && mode !== 'menu') { const [x, y] = toScreen(ball.x, ball.y, 0), g = ctx.createRadialGradient(x, y, 150 * S, x, y, 620 * S); g.addColorStop(0, 'rgba(16,10,60,0)'); g.addColorStop(1, 'rgba(16,10,60,.42)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  // かたむきの めじるし（ひだりした）: いま どっちへ かたむいて いるか
  if (mode === 'play') { const x = 52, y = H - 52; ctx.globalAlpha = 0.85; dot(x, y, 34, 'rgba(255,255,255,.75)'); dot(x, y, 7, 'rgba(90,70,50,.25)'); dot(x + ix * 21, y + iy * 21, 12, '#ff9a3c'); ctx.globalAlpha = 1; }
  if (mode === 'play' && finger && !tilt.on) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(finger.x, finger.y, 34 + Math.sin(T * 8) * 4, 0, TAU); ctx.stroke(); }
  if (mode === 'menu') { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, 0, W, H); }
}
