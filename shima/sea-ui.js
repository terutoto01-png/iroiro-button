// 🤿 うみに もぐる がめん と 🐠 すいぞくかん の がめん（どちらも #sea を いっぱいに つかう）
import * as R from './rules.js?v=42';
import * as L from './life.js?v=18';
import { TINTS } from './garden.js?v=20';
import { drawForage, isArt } from './forage-art.js?v=20';
import { REEF_ART, drawDiver } from './sea-art.js?v=18';
import { coinHTML } from './coin.js?v=18';
import { shell } from './garden-art.js?v=20';

const TAU = Math.PI * 2, rnd = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, f) => { const p = (c, s) => parseInt(c.slice(s, s + 2), 16); return '#' + [1, 3, 5].map((s) => Math.round(p(a, s) + (p(b, s) - p(a, s)) * f).toString(16).padStart(2, '0')).join(''); };
const DEEP = [[0, '#4cc4e6'], [8, '#2a9fd6'], [16, '#1b76b8'], [28, '#15498a'], [38, '#101f52'], [48, '#0a1030']];
const seaCol = (y) => { for (let k = 1; k < DEEP.length; k++) if (y <= DEEP[k][0]) return mix(DEEP[k - 1][1], DEEP[k][1], Math.max(0, (y - DEEP[k - 1][0]) / (DEEP[k][0] - DEEP[k - 1][0]))); return DEEP.at(-1)[1]; };

export function seaView({ state, bag, send, notice, sound, now, emoji, who, id, at }) {
  const el = document.querySelector('#sea'), cv = el.querySelector('canvas'), c = cv.getContext('2d'), bar = el.querySelector('nav'), tray = el.querySelector('section');
  let mode = '', W = 0, H = 0, dpr = 1, last = 0;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } };
  const btn = (to, html, on, cls = '', label = '') => { const b = document.createElement('button'); b.innerHTML = html; b.className = cls; if (label) b.setAttribute('aria-label', label); b.onclick = on; to.append(b); return b; };
  const icon = (k) => (k === 'money' ? coinHTML : R.ITEMS[k].e);
  function open(m) { mode = m; el.hidden = false; tray.hidden = true; tray.textContent = bar.textContent = ''; size(); last = performance.now(); }
  function close() { if (!mode) return; send({ t: mode === 'dive' ? 'sea' : 'aq', a: 'out' }); mode = ''; el.hidden = true; peers.clear(); hold = null; }

  // ---- もぐる ----
  const peers = new Map(); // ほかの もぐって いる ひと
  let D = null, hold = null;
  function dive() {
    open('dive'); D = { x: L.SEA_W / 2, y: 0.4, a: 0, air: 1, chase: null, wait: new Map(), sent: 0, got: [], swing: 0, up: false, hint: 0 };
    btn(bar, '⬆️ りくへ あがる', close, 'go'); notice('🤿 ゆびを おいた ほうへ およぐよ。さかなは タップ！');
  }
  const U = () => Math.max(Math.min(W, H) / 11, Math.max(W, H) / 20); // 1ますの おおきさ
  function cam() { const u = U(), hw = W / 2 / u, hh = H / 2 / u; return { u, x: hw * 2 >= L.SEA_W + 2 ? L.SEA_W / 2 : Math.max(hw - 1, Math.min(L.SEA_W + 1 - hw, D.x)), y: Math.max(hh - 3.4, Math.min(L.SEA_H + 1.6 - hh, D.y)) }; }
  function swim(dt, t) {
    const T = L.TANKS[L.tankOf(bag())], day = R.dayOf(now()); let tx = null, ty, near = 0.15;
    if (D.chase) {
      const { k, v } = D.chase, mine = L.seaOf(bag(), day)[k];
      if (mine.includes(v)) D.chase = null;
      else {
        const q = k === 'f' ? L.fishAt(state(), v, now()) : L.seaPick(state(), day, v); tx = q.x; ty = q.y; near = 0.5;
        if (ty > T.depth) { D.chase = null; tx = null; tell(t, L.tankOf(bag()) < 2); }
        else if (Math.hypot(q.x - D.x, q.y - D.y) < L.CATCH + (q.s || 0) / 2 && !(t - (D.wait.get(k + v) || -9999) < 1200)) { D.wait.set(k + v, t); D.swing = t; mv(t); send({ t: 'sea', a: 'get', k, v }); }
      }
    } else if (hold) { const q = cam(); tx = q.x + (hold.x - W / 2) / q.u; ty = q.y + (hold.y - H / 2) / q.u; }
    if (D.up) { tx = D.x; ty = 0; }
    D.move = false;
    if (tx !== null) {
      const dx = tx - D.x, dy = ty - D.y, d = Math.hypot(dx, dy), sp = (D.up ? 9 : 4.6) * dt;
      if (d > near) { const f = Math.min(1, sp / d); D.x += dx * f; D.y += dy * f; D.a = Math.atan2(dy, dx); D.move = true; }
      if (D.y > T.depth) { D.y = T.depth; if (!D.chase && ty > T.depth + 0.6) tell(t, L.tankOf(bag()) < 2); }
    }
    D.x = Math.max(0.8, Math.min(L.SEA_W - 0.8, D.x)); D.y = Math.max(0.2, D.y);
    if (D.y < 0.9) { D.air = Math.min(1, D.air + dt / 1.6); if (D.up && D.air > 0.98) { D.up = false; notice('😮‍💨 ぷはー！　また もぐれるよ'); } }
    else { D.air = Math.max(0, D.air - dt / T.air); if (!D.air && !D.up) { D.up = true; D.chase = null; sound.tone(500, 0.5, 'sine', 0.12, 0, 900); notice('🫧 ぷかぷか… いきを しに いくよ'); } }
    if (t - D.sent > 170 && (D.move || t - D.sent > 4000)) mv(t);
  }
  const mv = (t) => { D.sent = t; send({ t: 'sea', a: 'mv', x: +D.x.toFixed(2), y: +D.y.toFixed(2) }); };
  function tell(t, more) { if (!more || t - D.hint < 3500) return; D.hint = t; notice('🤿 もっと ふかくへは ' + L.TANKS[L.tankOf(bag()) + 1].name + 'が いるよ'); }
  const thing = (e, x, y, s, w) => (isArt(e) ? drawForage(c, e, x, y, s, w) : emoji(c, e, x, y, s * 0.8));
  function fish(k, x, y, s, face, t, v) { // え は みぎむき。もじの さかな（🐟🐠🐡）は ひだりむき
    c.save(); c.translate(x, y); const e = R.ITEMS[k].e; c.scale(isArt(e) ? face : -face, 1); if (k === 'tatsu' || k === 'kurage' || k === 'mendako') c.rotate(Math.sin(t / 900 + v) * 0.08); thing(e, 0, 0, s, Math.sin(t / (k === 'kurage' ? 480 : 170) + v * 2)); c.restore();
  }
  const shade = (y) => Math.max(0, Math.min(1, (y - 20) / 18));
  function drawDive(t) {
    const S = state(), { u, x: cx, y: cy } = cam(), sx = (x) => (x - cx) * u + W / 2, sy = (y) => (y - cy) * u + H / 2, day = R.dayOf(now()), mine = L.seaOf(bag(), day), top = cy - H / 2 / u;
    const g = c.createLinearGradient(0, 0, 0, H); for (let k = 0; k <= 5; k++) g.addColorStop(k / 5, seaCol(Math.max(0, top + (H / u) * k / 5))); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // すいめんと そら
    if (top < 1) {
      const Y = sy(0), sk = c.createLinearGradient(0, 0, 0, Math.max(1, Y)); sk.addColorStop(0, '#a9e2f7'); sk.addColorStop(1, '#eafaff'); c.fillStyle = sk; c.fillRect(0, 0, W, Math.max(0, Y));
      c.fillStyle = '#4cc4e6'; c.beginPath(); c.moveTo(0, Y + 30); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, Y + Math.sin(x / 46 + t / 500) * 4); c.lineTo(W, Y + 30); c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, Y + Math.sin(x / 46 + t / 500) * 4); c.stroke();
      const bx = sx(L.SEA_W / 2) - u * 2.6, by = Y + Math.sin(t / 600) * 3; c.fillStyle = '#e8503f'; c.beginPath(); c.arc(bx, by, u * 0.45, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(bx - u * 0.45, by - u * 0.12, u * 0.9, u * 0.24); emoji(c, '🚩', bx + u * 0.1, by - u * 0.75, u * 0.8);
    }
    // ひの ひかり
    c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 7; k++) { const x = sx(2 + k * 4.6 + Math.sin(t / 3000 + k) * 0.8), y0 = Math.max(0, sy(0)), y1 = sy(19); if (y1 < 0) break; const q = c.createLinearGradient(0, sy(0), 0, y1); q.addColorStop(0, `rgba(190,245,255,${0.13 + 0.05 * Math.sin(t / 1100 + k * 2)})`); q.addColorStop(1, 'rgba(190,245,255,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x, y0); c.lineTo(x + u * 1.2, y0); c.lineTo(x + u * 3.4, y1); c.lineTo(x + u * 0.4, y1); c.fill(); } c.restore();
    // とおくの むれと、ふかい ところの ちいさな ひかり
    for (let k = 0; k < 6; k++) { const y0 = [5, 11, 18, 25, 33, 41][k], d = k % 2 ? 1 : -1, X = (((d * t / 1000 * (0.7 + k * 0.1) + k * 9) % 44) + 44) % 44 - 7, Y = sy(y0 + (cy - y0) * 0.25); if (Y < -60 || Y > H + 60) continue; c.fillStyle = mix(seaCol(y0), '#ffffff', 0.13); for (let j = 0; j < 9; j++) { const x = sx(X + (j % 5) * 0.75 + rnd(j + k) * 0.5), y = Y + (j % 3 - 1) * u * 0.5 + Math.sin(t / 500 + j) * 4, s = u * 0.2; c.beginPath(); c.ellipse(x, y, s, s * 0.45, 0, 0, TAU); c.moveTo(x - d * s * 0.7, y); c.lineTo(x - d * s * 1.6, y - s * 0.5); c.lineTo(x - d * s * 1.6, y + s * 0.5); c.fill(); } }
    if (cy > 20) for (let k = 0; k < 40; k++) { const x = sx(rnd(k + 31) * L.SEA_W + Math.sin(t / 2600 + k) * 0.6), y = sy(26 + rnd(k + 77) * 21 + Math.sin(t / 3300 + k * 2) * 0.5); if (y < 0 || y > H) continue; c.globalAlpha = 0.25 + 0.3 * Math.sin(t / 700 + k * 1.7); c.fillStyle = k % 3 ? '#8fe8ff' : '#d5a8ff'; c.beginPath(); c.arc(x, y, u * 0.05, 0, TAU); c.fill(); } c.globalAlpha = 1;
    // りょうがわの いわ・そこ
    for (const s of [0, 1]) for (const [dep, dark] of [[1.1, 0.1], [0, 0.35]]) { c.fillStyle = mix(seaCol(Math.min(48, cy)), dark > 0.2 ? '#2f3f63' : '#3f6f97', 0.55); c.beginPath(); const X = (q) => (s ? sx(L.SEA_W - q) : sx(q)); c.moveTo(X(-9), -20); for (let y = Math.floor(top) - 1; y < top + H / u + 2; y++) c.lineTo(X((y < 1 ? -1.4 : 0.35 + rnd(y * 3 + s * 71) * 1.1) + dep), sy(y)); c.lineTo(X(-9), H + 20); c.fill(); }
    { const Y = sy(L.SEA_H + 0.2); if (Y < H) { c.fillStyle = '#3b3f6b'; c.fillRect(0, Y, W, H - Y); for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(sx(k * 2.4), Y + 3, u * 1.5, u * (0.35 + rnd(k) * 0.5), 0, 0, TAU); c.fill(); } } }
    // いわだなと ひろう もの
    for (let v = 0; v < L.SEA_PICK_N; v++) {
      const q = L.seaPick(S, day, v), x = sx(q.x), y = sy(q.y); if (y < -90 || y > H + 90) continue;
      c.fillStyle = mix(seaCol(q.y), '#54648c', 0.6); c.beginPath(); c.moveTo(x - u * 1.5, y + u * 0.45); c.quadraticCurveTo(x, y + u * 0.2, x + u * 1.5, y + u * 0.45); c.quadraticCurveTo(x + u * 0.5, y + u * 1.5, x, y + u * 1.4); c.quadraticCurveTo(x - u * 0.7, y + u * 1.4, x - u * 1.5, y + u * 0.45); c.fill();
      c.save(); c.translate(x - u * 0.95, y + u * 0.42); c.scale(u / 130, u / 130); REEF_ART.grass(c, t + v * 500, q.y > 30 ? '#5a6fb0' : '#3fae85'); c.restore();
      if (mine.p.includes(v)) continue; if (q.k === 'shell') shell(c, x, y, u * 0.33, '#ffc4b0'); else thing(R.ITEMS[q.k].e, x, y, u * 0.95); if (Math.sin(t / 420 + v) > 0.75) emoji(c, '✨', x + u * 0.4, y - u * 0.4, u * 0.4);
    }
    // ぶくぶく
    c.fillStyle = 'rgba(230,250,255,.35)'; for (let k = 0; k < 26; k++) { const y = (((rnd(k) * 60 - t / 1000 * (0.6 + rnd(k + 5))) % 60) + 60) % 60 - 6; if (y < 0.6) continue; const X = sx(1 + rnd(k + 9) * 28 + Math.sin(t / 700 + k) * 0.2), Y = sy(y); if (Y < 0 || Y > H) continue; c.beginPath(); c.arc(X, Y, u * (0.04 + rnd(k + 3) * 0.09), 0, TAU); c.fill(); }
    const lamps = [];
    for (let v = 0; v < L.SEA_FISH_N; v++) {
      if (mine.f.includes(v)) continue; const q = L.fishAt(S, v, now()), x = sx(q.x), y = sy(q.y), r = q.s * u; if (y < -r || y > H + r || x < -r || x > W + r) continue;
      if (D.chase?.k === 'f' && D.chase.v === v) { c.strokeStyle = 'rgba(255,240,140,.9)'; c.lineWidth = 3; c.setLineDash([8, 7]); c.lineDashOffset = -t / 40; c.beginPath(); c.arc(x, y, r * 0.62 + 6, 0, TAU); c.stroke(); c.setLineDash([]); }
      fish(q.k, x, y, r, q.face, t, v); if (['chouchin', 'ika', 'kurage'].includes(q.k)) lamps.push([x + (q.k === 'chouchin' ? q.face * r * 0.4 : 0), y - (q.k === 'chouchin' ? r * 0.24 : 0), r * 1.7]);
    }
    for (const [pid, p] of peers) { p.X += (p.x - p.X) * 0.12; p.Y += (p.y - p.Y) * 0.12; const w = who(pid), x = sx(p.X), y = sy(p.Y); if (!w.av) continue; c.save(); c.translate(x, y); c.scale(u / 48, u / 48); drawDiver(c, emoji, w.av, w.col, p.a, t, Math.hypot(p.x - p.X, p.y - p.Y) > 0.12); c.restore(); lamps.push([x, y, u * 3.6]); }
    { const w = who(id), x = sx(D.x), y = sy(D.y) + (D.y < 1 ? Math.sin(t / 500) * 3 : 0); c.save(); c.translate(x, y); c.scale(u / 48, u / 48); drawDiver(c, emoji, w.av, w.col, D.a, t, D.move);
      const q = (t - D.swing) / 420; if (q < 1) { const d = Math.cos(D.a) < 0 ? -1 : 1; c.save(); c.scale(d, 1); c.rotate(-1.1 + q * 1.9); c.fillStyle = '#e9d2a8'; c.fillRect(14, -3, 34, 5); c.strokeStyle = '#ffcf48'; c.lineWidth = 5; c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(64, 0, 17, 0, TAU); c.fill(); c.stroke(); c.restore(); } c.restore();
      for (let k = 0; k < 4 && D.y > 1; k++) { const q = (t / 1500 + k / 4) % 1; c.fillStyle = `rgba(235,252,255,${0.6 * (1 - q)})`; c.beginPath(); c.arc(x + Math.sin(q * 7 + k) * 7 + u * 0.3, y - u * 0.5 - q * u * 2, u * (0.05 + q * 0.08), 0, TAU); c.fill(); } lamps.push([x, y, u * 6]); }
    // ふかい ところは くらく、ひとと ひかる いきものの まわりだけ あかるい
    const dk = shade(cy) * 0.62; if (dk > 0.02) { dark.width = Math.ceil(W / 4); dark.height = Math.ceil(H / 4); const q = dark.getContext('2d'); q.fillStyle = `rgba(4,7,30,${dk})`; q.fillRect(0, 0, dark.width, dark.height); q.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of lamps) { const e = q.createRadialGradient(x / 4, y / 4, 0, x / 4, y / 4, r / 4); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(0.55, 'rgba(0,0,0,.7)'); e.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = e; q.fillRect((x - r) / 4, (y - r) / 4, r / 2, r / 2); } c.drawImage(dark, 0, 0, W, H); }
    // うえの ゲージ
    const s = Math.min(1.1, Math.max(0.82, W / 800)), bw = 190 * s, hx = W / 2 - bw / 2, hy = W < 620 ? 70 : 20, zone = L.ZONES.findLast((z) => D.y >= z.y);
    c.fillStyle = 'rgba(255,250,235,.92)'; c.beginPath(); c.roundRect(hx - 40 * s, hy - 4, bw + 54 * s, 52 * s, 20); c.fill(); emoji(c, '🫧', hx - 18 * s, hy + 13 * s, 24 * s); c.fillStyle = '#cfdbe0'; c.beginPath(); c.roundRect(hx, hy + 5 * s, bw, 15 * s, 8); c.fill(); c.fillStyle = D.air > 0.3 ? '#35b3e6' : Math.sin(t / 130) > 0 ? '#ff5a4a' : '#ffa79e'; c.beginPath(); c.roundRect(hx, hy + 5 * s, Math.max(8, bw * D.air), 15 * s, 8); c.fill();
    c.fillStyle = '#63472c'; c.font = `800 ${14 * s}px system-ui`; c.textAlign = 'center'; c.fillText(zone.name + '　' + Math.round(D.y * 2) + 'm　🐟 ' + mine.f.length + '/' + L.SEA_FISH_N, W / 2 - 12 * s, hy + 38 * s);
    for (const q of D.got) { const f = (t - q.t) / 1100; if (f > 1) continue; const e = f * f, x = W / 2 + (D.sx - W / 2) * (1 - e), y = hy + 60 + (H / 2 - hy - 120) * (1 - e); c.globalAlpha = Math.min(1, 3 - f * 3); fish(q.k, x, y, 74 - e * 30, 1, t, 0); c.globalAlpha = 1; } D.sx = sx(D.x);
    D.got = D.got.filter((q) => t - q.t < 1100);
  }
  const dark = document.createElement('canvas');
  function tapDive(x, y) {
    const { u, x: cx, y: cy } = cam(), wx = cx + (x - W / 2) / u, wy = cy + (y - H / 2) / u, day = R.dayOf(now()), mine = L.seaOf(bag(), day); let best = null, d0 = 1e9;
    for (let v = 0; v < L.SEA_FISH_N; v++) if (!mine.f.includes(v)) { const q = L.fishAt(state(), v, now()), d = Math.hypot(q.x - wx, q.y - wy) - q.s / 2; if (d < 0.55 && d < d0) [best, d0] = [{ k: 'f', v }, d]; }
    for (let v = 0; v < L.SEA_PICK_N; v++) if (!mine.p.includes(v)) { const q = L.seaPick(state(), day, v), d = Math.hypot(q.x - wx, q.y - wy) - 0.5; if (d < 0.4 && d < d0) [best, d0] = [{ k: 'p', v }, d]; }
    D.chase = best; return !!best;
  }

  // ---- すいぞくかん ----
  let zone = 0, tool = '', pick = 'kelp', color = 3, sel = 0, drag = null, joy = {};
  function aqua() { open('aqua'); tool = ''; sel = 0; send({ t: 'aq', a: 'in' }); aquaBar(); }
  function aquaBar() {
    bar.textContent = ''; L.ZONES.forEach((z, k) => btn(bar, ['🪸', '🐢', '🌌'][k], () => { zone = k; sel = 0; aquaBar(); sound.pop(); }, k === zone ? 'sel' : '', z.name));
    const n = Object.keys(L.SPEC).filter((k) => bag().bag[k] > 0).length;
    btn(bar, '🐟 いれる' + (n ? '<i>' + n + '</i>' : ''), () => { tool = tool === 'give' ? '' : 'give'; sel = 0; aquaBar(); }, tool === 'give' ? 'sel' : '');
    btn(bar, '🎨 かざる', () => { tool = tool === 'deco' ? '' : 'deco'; sel = 0; aquaBar(); }, tool === 'deco' ? 'sel' : ''); btn(bar, '×', close, 'x', 'とじる'); drawTray();
  }
  function drawTray() {
    const left = tray.scrollLeft; tray.textContent = ''; tray.hidden = !tool; if (!tool) return; const A = state().aqua;
    if (tool === 'give') {
      const list = Object.keys(L.SPEC).filter((k) => bag().bag[k] > 0); if (!list.length) tray.innerHTML = '<p>🤿 うみに もぐって さかなを つかまえて こよう</p>';
      for (const k of list) { const full = (A.f[k] || 0) >= L.AQUA_MAX; btn(tray, `<span>${R.ITEMS[k].e}</span><small>${A.f[k] ? (full ? 'いっぱい' : '×' + bag().bag[k]) : '✨ はじめて'}</small>`, () => { send({ t: 'aq', a: 'give', k }); }, A.f[k] ? '' : 'new', R.STOCK[k]).disabled = full; }
    } else if (sel) {
      const q = A.d.find((e) => e.id === sel); if (!q) { sel = 0; return drawTray(); }
      tray.innerHTML = '<p>' + (q.own === id ? 'なぞって うごかせるよ' : who(q.own).av + ' が おいた ものだよ') + '</p>'; if (q.own === id) btn(tray, '📦 しまう', () => { send({ t: 'aq', a: 'lift', id: sel }); sel = 0; drawTray(); }); btn(tray, 'もどる', () => { sel = 0; drawTray(); });
    } else {
      for (const [k, D] of Object.entries(L.REEF)) { const b = btn(tray, `<small>${Object.entries(D.cost).map(([a, n]) => icon(a) + n).join(' ')}</small>`, () => { pick = k; drawTray(); sound.pop(); }, k === pick ? 'sel' : '', D.name), q = document.createElement('canvas'); q.width = q.height = 104; const g = q.getContext('2d'), f = { kelp: 0.5, castle: 0.66, ship: 0.52, arch: 0.8, lamp: 0.85 }[k] || 0.95; g.translate(52, 96); g.scale(f, f); REEF_ART[k](g, 1500, TINTS[D.tint ? color : 3]); b.prepend(q); if (!L.canPay(bag(), D.cost)) b.classList.add('no'); }
      if (L.REEF[pick].tint) { const box = document.createElement('div'); TINTS.forEach((col, k) => { const b = btn(box, '', () => { color = k; drawTray(); }, 'tint' + (k === color ? ' sel' : ''), 'いろ' + (k + 1)); b.style.background = col; }); tray.append(box); }
    }
    tray.scrollLeft = left;
  }
  const geo = () => { const foot = Math.min(H * 0.2, 120) + 62, k = Math.min(W / 560, (H - foot) / 400); return { h: H - foot, k, sand: (H - foot) * 0.72, foot }; };
  const spot = (q) => { const { h, sand, k } = geo(); return [30 * k + q.x * (W - 60 * k), sand + 14 * k + q.y * (h - sand - 22 * k)]; };
  function drawAqua(t) {
    const S = state(), A = S.aqua, { h, k, sand, foot } = geo(), cols = [['#7fe3f2', '#2fa7d8', '#f5e3b4'], ['#4fb0e4', '#1c62a8', '#cfd6c0'], ['#24408c', '#0b1338', '#5b5f8f']][zone], T = now();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, W, h);
    c.save(); c.globalCompositeOperation = 'lighter'; for (let j = 0; j < 6 && zone < 2; j++) { c.fillStyle = `rgba(210,250,255,${0.07 + 0.04 * Math.sin(t / 900 + j * 2)})`; const x = W * (0.06 + j * 0.18) + Math.sin(t / 2600 + j) * 20; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 46 * k, 0); c.lineTo(x + 130 * k, h); c.lineTo(x + 10 * k, h); c.fill(); } c.restore();
    for (let j = 0; j < 7; j++) { c.fillStyle = mix(cols[1], '#5b7aa8', 0.35); c.beginPath(); c.ellipse(W * j / 6, sand + 8 * k, 74 * k, (34 + rnd(j + zone * 9) * 60) * k, 0, Math.PI, TAU); c.fill(); }
    c.fillStyle = cols[2]; c.beginPath(); c.moveTo(0, h); c.lineTo(0, sand); for (let x = 0; x <= W + 30; x += 30) c.lineTo(x, sand + Math.sin(x / 70 + zone) * 5 * k); c.lineTo(W, h); c.fill(); c.fillStyle = 'rgba(120,90,50,.18)'; for (let j = 0; j < 40; j++) c.fillRect(rnd(j) * W, sand + 14 * k + rnd(j + 60) * (h - sand - 16 * k), 4 * k, 2.4 * k);
    const list = []; // おくから てまえへ。さかなは かざりの あいだを およぐ
    for (const q of A.d) if (q.z === zone) { const [x, y] = drag?.id === q.id ? spot(drag) : spot(q); list.push([(drag?.id === q.id ? drag : q).y, () => { c.fillStyle = 'rgba(20,30,60,.2)'; c.beginPath(); c.ellipse(x, y, 46 * k, 9 * k, 0, 0, TAU); c.fill(); c.save(); c.translate(x, y); c.scale(k, k); REEF_ART[q.k](c, t + q.id * 700, TINTS[q.c]); c.restore(); if (q.id === sel) { c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.setLineDash([9, 7]); c.lineDashOffset = -t / 40; c.beginPath(); c.ellipse(x, y, 58 * k, 17 * k, 0, 0, TAU); c.stroke(); c.setLineDash([]); } }]); }
    let v = 0; const all = Object.entries(A.f).filter(([q]) => L.SPEC[q]?.z === zone);
    for (const [kind, n] of all) for (let j = 0; j < n; j++, v++) {
      const q = L.SPEC[kind], hs = (a) => R.hash(S.seed, kind.charCodeAt(0) * 31 + kind.charCodeAt(1), j, a), s = Math.min(q.s * 46 * k, W * 0.55), m = s * 0.6, len = (W - 2 * m) * Math.PI / 2 / (q.v * 42 * k) * 1000, a = T / len * Math.PI + hs(1) * TAU, x = m + (W - 2 * m) * (0.5 - 0.5 * Math.cos(a)), low = sand - s * 0.3, y = Math.min(low, s * 0.4 + 66 + (low - s * 0.4 - 66) * hs(2)) + Math.sin(T / 1700 + v) * 9 * k, hop = t - (joy[kind] || -1e9) < 1500 && j === n - 1 ? Math.sin((t - joy[kind]) / 120) * 9 : 0;
      list.push([hs(3) * 0.9, () => fish(kind, x, y + hop, s, Math.sin(a) >= 0 ? 1 : -1, t, v)]);
    }
    list.sort((a, b) => a[0] - b[0]); for (const [, f] of list) f();
    c.fillStyle = 'rgba(235,252,255,.4)'; for (let j = 0; j < 16; j++) { const q = (t / (4200 + rnd(j) * 3000) + rnd(j + 3)) % 1; c.beginPath(); c.arc(W * rnd(j + 20) + Math.sin(q * 9 + j) * 6, h - q * h, (2 + rnd(j + 7) * 4) * k, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(W * 0.08, 0); c.lineTo(W * 0.2, 0); c.lineTo(W * 0.08, h); c.lineTo(0, h); c.lineTo(0, h * 0.7); c.fill(); // ガラス
    // ゆかと みている ひと
    c.fillStyle = '#3c3357'; c.fillRect(0, h, W, foot); c.fillStyle = '#5a4d7c'; c.fillRect(0, h, W, 13); c.fillStyle = '#4a3f68'; for (let x = 0; x < W; x += 90) c.fillRect(x, h + 13, 4, foot);
    const folk = [id, ...[...at].filter(([p, w]) => w === 'aqua' && p !== id).map(([p]) => p)].slice(0, 6); folk.forEach((p, j) => { const w = who(p); if (!w.av) return; const x = W / 2 + (j - (folk.length - 1) / 2) * 56, y = h + 44; c.fillStyle = w.col; c.beginPath(); c.ellipse(x, y, 13, 14, 0, 0, TAU); c.fill(); emoji(c, w.av, x, y - 22 + Math.sin(t / 500 + j) * 1.5, 31); });
    const kinds = Object.keys(L.SPEC), n = kinds.filter((q) => A.f[q]).length, total = L.SEA_FISH[zone].length; c.font = '800 15px system-ui'; c.textAlign = 'center'; const text = L.ZONES[zone].name + '　' + all.length + ' / ' + total + ' しゅるい' + (n === kinds.length ? '　👑' : ''), w = c.measureText(text).width + 34, ty = W < 620 ? 70 : 18; c.fillStyle = 'rgba(255,250,235,.92)'; c.beginPath(); c.roundRect(W / 2 - w / 2, ty, w, 34, 17); c.fill(); c.fillStyle = '#4d3a6b'; c.fillText(text, W / 2, ty + 22);
    if (!all.length && !tool) { c.fillStyle = 'rgba(255,255,255,.9)'; c.fillText('まだ さかなが いないよ。🐟 いれる から いれよう', W / 2, h * 0.42); }
  }
  const frac = (x, y) => { const { h, sand, k } = geo(); return { x: Math.max(0, Math.min(1, (x - 30 * k) / (W - 60 * k))), y: Math.max(0, Math.min(1, (y - sand - 14 * k) / (h - sand - 22 * k))) }; };
  function downAqua(x, y) {
    const { h, k } = geo(); if (tool !== 'deco' || y > h) return; const A = state().aqua;
    const hit = A.d.filter((q) => q.z === zone).sort((a, b) => b.y - a.y).find((q) => { const [X, Y] = spot(q); return Math.abs(x - X) < 40 * k + 6 && y < Y + 14 && y > Y - 78 * k; });
    if (hit) { sel = hit.id; if (hit.own === id) { const [X, Y] = spot(hit); drag = { id: hit.id, dx: X - x, dy: Y - y, x: hit.x, y: hit.y }; } return drawTray(); }
    if (sel) { sel = 0; return drawTray(); }
    if (!L.canPay(bag(), L.REEF[pick].cost)) return notice('ざいりょうが たりないよ');
    send({ t: 'aq', a: 'deco', k: pick, z: zone, c: color, ...frac(x, y) });
  }

  cv.addEventListener('pointerdown', (e) => { if (e.isPrimary === false) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} if (mode === 'aqua') return downAqua(e.clientX, e.clientY); if (!D || D.up) return; hold = tapDive(e.clientX, e.clientY) ? null : { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', (e) => { if (drag) { Object.assign(drag, frac(e.clientX + drag.dx, e.clientY + drag.dy)); drag.moved = 1; } else if (hold) { hold.x = e.clientX; hold.y = e.clientY; } });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, () => { hold = null; if (drag) { if (drag.moved) { const q = state().aqua.d.find((e) => e.id === drag.id); if (q) { q.x = drag.x; q.y = drag.y; } send({ t: 'aq', a: 'shift', id: drag.id, x: drag.x, y: drag.y }); } drag = null; } });
  addEventListener('blur', () => { hold = null; });
  tray.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true }); bar.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });

  return {
    dive, aqua, close, get on() { return !!mode; }, get mode() { return mode; }, get D() { return D; }, fishScreen: (k, v) => { const { u, x, y } = cam(), q = k === 'f' ? L.fishAt(state(), v, now()) : L.seaPick(state(), R.dayOf(now()), v); return [(q.x - x) * u + W / 2, (q.y - y) * u + H / 2]; }, spot,
    paint(t) { if (!mode) return; size(); const dt = Math.min(0.05, (t - last) / 1000); last = t; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.textBaseline = 'alphabetic'; if (mode === 'dive') { swim(dt, t); drawDive(t); } else drawAqua(t); },
    message(m) {
      if (m.t === 'dv') { const p = peers.get(m.id); if (p) { p.a = Math.atan2(m.y - p.y, m.x - p.x) || p.a; p.x = m.x; p.y = m.y; } else peers.set(m.id, { x: m.x, y: m.y, X: m.x, Y: m.y, a: 0 }); return; }
      if (m.t === 'at') { if (m.at !== 'dive') peers.delete(m.id); return; }
      if (m.t === 'aq') {
        const A = state().aqua, s = m.set; if (s) { if (s.k) { A.f[s.k] = s.n; A.by[s.k] = s.by; joy[s.k] = performance.now(); } else if (s.del) A.d = A.d.filter((q) => q.id !== s.del); else { const j = A.d.findIndex((q) => q.id === s.d.id); if (j < 0) A.d.push(s.d); else A.d[j] = s.d; } if (mode === 'aqua') drawTray(); return; }
        if (m.ok && m.a === 'give') { sound.chime(); zone = L.SPEC[m.k].z; notice(m.first ? '🎉 ' + R.STOCK[m.k] + 'が すいぞくかんに やってきた！　⭐' : R.STOCK[m.k] + 'を いれたよ'); aquaBar(); }
        else if (m.ok) { sound.pop(); drawTray(); } else if (m.a !== 'in') { notice({ short: 'ざいりょうが たりないよ', full: 'もう いっぱい！', owner: 'ほかの ひとが おいた ものだよ' }[m.why] || 'もういちど ためしてね'); drawTray(); } return;
      }
      if (m.a === 'get' && D) { if (m.did === 'got') { D.got.push({ k: m.k, t: performance.now() }); D.chase = null; const rare = (R.ITEMS[m.k].p || 0) >= 90; rare ? sound.yay() : sound.chime(); notice((rare ? '🎉 ' : '') + R.STOCK[m.k] + 'を ' + (m.kind === 'f' ? 'つかまえた！' : 'ひろった！')); } else if (m.did === 'gone') D.chase = null; }
      if (m.a === 'far' && mode === 'dive') { mode = ''; el.hidden = true; notice('もうすこし ちかくへ'); }
    },
  };
}
