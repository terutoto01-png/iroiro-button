// ほしぞらじまのパズル画面（その2）：はめこみ・引っこし・重さ・買い物・時計・しりとり・小さな事件・星座など。
// どれも { draw(t), down, move, up, hint } を返す。hint は「つぎの正しい1手」で、👆の案内と自動テストが同じものを使う。
import { solved, roomStep, hanoiNext, chainLink, clueOk } from './astra-world.js?v=3';

const { sin, cos, PI, hypot, min, max, floor, round } = Math;
const TAU = PI * 2;
const COLORS = ['#ffd76a', '#8de3d3', '#ff9fb8', '#b9a5ff', '#9fdc8c', '#ffb072'];
const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);

// 「つまんで動かす」と「タッチでえらぶ」の両方に使う
function hands(pick, drop, tap, empty) {
  const me = {
    drag: null,
    down(pt) {
      const i = pick(pt);
      if (i < 0) return empty?.(pt);
      me.drag = { i, x: pt.x, y: pt.y, sx: pt.x, sy: pt.y, moved: false };
    },
    move(pt) {
      const d = me.drag;
      if (!d) return;
      if (hypot(pt.x - d.sx, pt.y - d.sy) > 7) d.moved = true;
      d.x = pt.x;
      d.y = pt.y;
    },
    up(pt) {
      const d = me.drag;
      me.drag = null;
      if (!d) return;
      d.moved ? drop(d.i, pt, d) : tap(d.i, pt);
    },
  };
  return me;
}

// 0..k-1 を n 個ならべた答えを全部しらべ、いまの置き方に いちばん近いものを返す
function nearestAnswer(s, n, k) {
  let list = null;
  return (at) => {
    if (!list) {
      list = [];
      const a = Array(n).fill(0);
      for (let i = 0; i < n; ) {
        if (solved(s, a)) list.push([...a]);
        for (i = 0; i < n && ++a[i] >= k; i++) a[i] = 0;
      }
    }
    const score = (b) => b.reduce((v, x, i) => v + (x === at[i] ? 1 : 0), 0);
    return list.reduce((best, b) => (!best || score(b) > score(best) ? b : best), null);
  };
}

function box(c, x, y, w, h, r, fill, stroke, lw = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}
function wrap(c, text, width) {
  const lines = [''];
  for (const part of text.split(/(?<=[\s　])/)) {
    if (c.measureText(lines.at(-1) + part.trimEnd()).width > width && lines.at(-1)) lines.push('');
    lines[lines.length - 1] += part;
  }
  return lines;
}

// --- かけらを すきまなく はめる ---
function pack({ s, p, c, W, H, tone, shake, finish, bg, whale }) {
  const rows = p.rows.length,
    cols = p.rows[0].length;
  const cell = min(46, floor(204 / cols), floor(262 / rows));
  const ox = 108 - (cols * cell) / 2,
    oy = H / 2 - (rows * cell) / 2;
  const small = 24;
  const at = p.pieces.map(() => null);
  const size = p.pieces.map((a) => ({ w: max(...a.map((v) => v[0])) + 1, h: max(...a.map((v) => v[1])) + 1 }));
  const per = p.pieces.length > 4 ? 3 : 2;
  const slot = (i) => ({ x: 268 + (i % 2) * 96, y: H / 2 + (floor(i / 2) - (per - 1) / 2) * 94 });
  const origin = (i) => {
    if (at[i]) return { x: ox + at[i][0] * cell, y: oy + at[i][1] * cell, k: cell };
    const q = slot(i);
    return { x: q.x - (size[i].w * small) / 2, y: q.y - (size[i].h * small) / 2, k: small };
  };
  const hole = (x, y) => p.rows[y]?.[x] === '#';
  const taken = (x, y, not) =>
    p.pieces.some((a, j) => j !== not && at[j] && a.some(([u, v]) => u + at[j][0] === x && v + at[j][1] === y));
  let grab = null;
  const h = hands(
    (pt) => {
      let best = -1,
        near = 30;
      p.pieces.forEach((a, i) => {
        const o = origin(i);
        for (const [x, y] of a) {
          const d = hypot(pt.x - o.x - (x + 0.5) * o.k, pt.y - o.y - (y + 0.5) * o.k);
          if (d < near) {
            near = d;
            best = i;
          }
        }
      });
      if (best >= 0) {
        const o = origin(best);
        grab = { x: (pt.x - o.x) / o.k, y: (pt.y - o.y) / o.k, was: at[best] };
        at[best] = null;
        tone(380, 0.08);
      }
      return best;
    },
    (i, pt) => {
      const x = round((pt.x - grab.x * cell - ox) / cell),
        y = round((pt.y - grab.y * cell - oy) / cell);
      if (pt.x > 222) return;
      if (!p.pieces[i].every(([u, v]) => hole(u + x, v + y) && !taken(u + x, v + y, i))) return shake('そこには はいらないみたい');
      at[i] = [x, y];
      tone(440 + i * 55, 0.16);
      if (at.every(Boolean)) finish(at.flat());
    },
    (i) => {
      at[i] = grab.was;
    },
  );
  const piece = (i, o, lift) => {
    for (const [x, y] of p.pieces[i]) box(c, o.x + x * o.k + 1, o.y + y * o.k + 1, o.k - 2, o.k - 2, o.k * 0.2, COLORS[i % 6], lift ? '#fff' : '#fff8dc');
    for (const [x, y] of p.pieces[i]) {
      c.fillStyle = '#ffffff66';
      c.beginPath();
      c.arc(o.x + (x + 0.33) * o.k, o.y + (y + 0.33) * o.k, o.k * 0.11, 0, TAU);
      c.fill();
    }
  };
  const mid = (i, o) => ({ x: o.x + (p.pieces[i][0][0] + 0.5) * o.k, y: o.y + (p.pieces[i][0][1] + 0.5) * o.k });
  return {
    ...h,
    draw(t) {
      bg('#0f1b40', '#1e3a60');
      if (p.theme === 'astra' || p.theme === 'shadow') whale(108, H / 2, max((cols * cell) / 300, (rows * cell) / 165), p.theme === 'shadow', t);
      else if (p.theme === 'moon') {
        c.fillStyle = '#ffe9a6';
        c.beginPath();
        c.arc(108, H / 2, hypot(cols, rows) * cell * 0.44, 0, TAU);
        c.fill();
      } else box(c, ox - 12, oy - 12, cols * cell + 24, rows * cell + 24, 18, '#a8562f', '#ffd9a0', 3);
      p.rows.forEach((r, y) =>
        [...r].forEach((v, x) => v === '#' && box(c, ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2, 6, '#0a1230d8', '#ffe39a66', 1.4)),
      );
      box(c, 220, 8, 192, H - 16, 20, '#0a1230cc');
      p.pieces.forEach((_, i) => h.drag?.i !== i && piece(i, origin(i)));
      if (h.drag) piece(h.drag.i, { x: h.drag.x - grab.x * cell, y: h.drag.y - grab.y * cell, k: cell }, true);
    },
    hint() {
      const goal = (i) => p.sample.slice(i * 2, i * 2 + 2);
      const bad = at.findIndex((v, i) => v && v.join() !== goal(i).join());
      if (bad >= 0) return { from: mid(bad, origin(bad)), to: slot(bad) };
      const i = at.findIndex((v) => !v);
      if (i < 0) return null;
      const [x, y] = goal(i);
      return { from: mid(i, origin(i)), to: mid(i, { x: ox + x * cell, y: oy + y * cell, k: cell }) };
    },
  };
}

// --- 小さい物の上に大きい物は のせられない引っこし ---
function hanoi({ p, c, H, tone, shake, finish, bg, shape }) {
  const at = [...p.init],
    log = [];
  let from = -1;
  const pegX = (i) => 76 + i * 134,
    base = H - 52;
  const stack = (i) => at.flatMap((v, k) => (v === i ? [k] : [])).reverse();
  const y = (i, k) => base - 14 - stack(i).indexOf(k) * 38;
  const put = (a, b) => {
    from = -1;
    if (a === b) return;
    const d = at.indexOf(a),
      e = at.indexOf(b);
    if (e >= 0 && e < d) return shake('ちいさい きのこの うえには のれないよ');
    at[d] = b;
    log.push(a, b);
    tone(330 + d * 60, 0.14);
    if (at.every((v) => v === p.goal)) finish(log);
  };
  const peg = (pt) => max(0, min(2, round((pt.x - 76) / 134)));
  const h = hands(
    (pt) => {
      const i = peg(pt);
      if (from >= 0) {
        put(from, i);
        return -1;
      }
      return at.includes(i) ? i : -1;
    },
    (i, pt) => put(i, peg(pt)),
    (i) => {
      from = i;
      tone(300, 0.08);
    },
  );
  const cap = (x, yy, k, up) => {
    const r = 24 + k * 11;
    box(c, x - r * 0.36, yy - 12, r * 0.72, 24, 7, '#f8ebc2', '#6c5145');
    c.beginPath();
    c.ellipse(x, yy - 8, r, 22, 0, PI, TAU);
    c.quadraticCurveTo(x, yy + 1, x - r, yy - 8);
    c.fillStyle = ['#e06b74', '#e59d52', '#a783e0', '#57b6a4'][k];
    c.fill();
    c.strokeStyle = up ? '#fff' : '#ffe9b8';
    c.lineWidth = up ? 3 : 2;
    c.stroke();
    c.fillStyle = '#fff5d4';
    for (const o of [-0.5, 0, 0.5]) {
      c.beginPath();
      c.arc(x + r * o, yy - 17 + Math.abs(o) * 7, 3.4, 0, TAU);
      c.fill();
    }
  };
  return {
    ...h,
    draw(t) {
      bg('#1a183b', '#3a2c58');
      for (let i = 0; i < 3; i++) {
        c.fillStyle = i === p.goal ? '#ffe39a' : '#5b4a80';
        c.beginPath();
        c.ellipse(pegX(i), base + 8, 63, 15, 0, 0, TAU);
        c.fill();
        if (i === p.goal) shape('star5', pegX(i), base + 32, 11, '#ffd45e');
        const list = stack(i);
        list.forEach((k, j) => {
          const top = j === list.length - 1;
          if (top && h.drag?.i === i) return;
          cap(pegX(i), y(i, k) - (top && from === i ? 16 + sin(t * 6) * 3 : 0), k, top && from === i);
        });
      }
      if (h.drag) cap(h.drag.x, h.drag.y, at.indexOf(h.drag.i), true);
    },
    hint() {
      const m = hanoiNext(at, p.goal);
      if (!m) return null;
      if (from >= 0) return { tap: { x: pegX(from === m[0] ? m[1] : from), y: base - 30 } };
      return { from: { x: pegX(m[0]), y: y(m[0], m[2]) }, to: { x: pegX(m[1]), y: base - 70 } };
    },
  };
}

// --- さわると となりも変わる月 ---
function flip({ p, c, W, H, tone, finish, bg }) {
  const n = p.init.length,
    lit = [...p.init],
    push = Array(n).fill(0);
  let last = -1,
    since = 0,
    now = 0;
  const pos = (i) => ({ x: W / 2 + sin((i / n) * TAU) * 128, y: H / 2 + 8 - cos((i / n) * TAU) * 100 });
  return {
    down(pt) {
      const i = p.init.findIndex((_, j) => dist(pos(j), pt) < 46);
      if (i < 0) return;
      push[i] ^= 1;
      for (const j of [i, (i + 1) % n, (i + n - 1) % n]) lit[j] ^= 1;
      last = i;
      since = now;
      tone(360 + lit.reduce((a, b) => a + b, 0) * 70, 0.16);
      if (lit.every(Boolean)) finish(push);
    },
    draw(t) {
      now = t;
      bg('#101536', '#2b3164');
      c.strokeStyle = '#ffe39a55';
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(W / 2, H / 2 + 8, 128, 100, 0, 0, TAU);
      c.stroke();
      lit.forEach((v, i) => {
        const q = pos(i),
          hot = last >= 0 && t - since < 0.45 && [last, (last + 1) % n, (last + n - 1) % n].includes(i);
        const r = 34 + (hot ? 5 : 0);
        if (v) {
          c.fillStyle = '#ffe89c44';
          c.beginPath();
          c.arc(q.x, q.y, r + 12, 0, TAU);
          c.fill();
        }
        c.fillStyle = v ? '#fff0a8' : '#38426f';
        c.strokeStyle = hot ? '#fff' : '#fff9d699';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(q.x, q.y, r, 0, TAU);
        c.fill();
        c.stroke();
        if (!v) return;
        c.fillStyle = '#e8c96f77';
        for (const [x, y, k] of [[-11, -8, 7], [10, 6, 9], [-6, 14, 5]]) {
          c.beginPath();
          c.arc(q.x + x, q.y + y, k, 0, TAU);
          c.fill();
        }
      });
    },
    hint() {
      const i = push.findIndex((v, j) => v !== p.sample[j]);
      return i < 0 ? null : { tap: pos(i) };
    },
  };
}

// --- 小さな事件：物をさわって順に解決する ---
function room({ p, c, W, H, tone, shake, finish, later, bg, emoji, text }) {
  const done = new Set(),
    log = [];
  let line = p.start,
    over = false,
    now = 0,
    from = { x: 210, y: 128 },
    to = from,
    since = 0,
    touched = -1;
  const shown = (o) => !(o.on && !done.has(o.on)) && !(o.off && done.has(o.off));
  return {
    down(pt) {
      if (over) return;
      let i = -1,
        near = 40;
      p.objs.forEach((o, j) => {
        const d = hypot(pt.x - o.x, pt.y - o.y - 6);
        if (shown(o) && d < near) {
          near = d;
          i = j;
        }
      });
      if (i < 0) return;
      from = to;
      to = { x: p.objs[i].x + (p.objs[i].x > 210 ? -34 : 34), y: p.objs[i].y + 8 };
      since = now;
      touched = i;
      const a = roomStep(p, done, i);
      if (!a) {
        line = p.no[i] || 'いまは ちがうみたい';
        return shake();
      }
      done.add(a.set);
      log.push(i);
      line = a.say;
      tone(392 + log.length * 45, 0.18);
      if (a.set === 'out') {
        over = true;
        later(() => finish(log), 1500);
      }
    },
    draw(t) {
      now = t;
      bg('#40416f', '#575a8c');
      c.fillStyle = '#8c6d62';
      c.fillRect(0, 118, W, H - 118);
      c.fillStyle = '#ffffff12';
      for (let i = 0; i < 6; i++) c.fillRect(0, 118 + i * 20, W, 2);
      p.objs.forEach((o, i) => {
        if (!shown(o)) return;
        const hop = touched === i && t - since < 0.5 ? Math.abs(sin((t - since) * 12)) * 7 : 0;
        c.fillStyle = '#ffffff26';
        c.beginPath();
        c.arc(o.x, o.y - 2, 30, 0, TAU);
        c.fill();
        emoji(o.e, o.x, o.y - 3 - hop, 42);
        text(o.n, o.x, o.y + 32, 11, '#fff7df');
      });
      const k = min(1, (t - since) / 0.4),
        e = k * k * (3 - 2 * k);
      emoji(p.who, from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - Math.abs(sin(k * PI * 3)) * 6, 34);
      box(c, 8, H - 62, W - 16, 56, 16, '#fff7e2');
      c.font = '800 14.5px system-ui';
      const lines = wrap(c, line, W - 48);
      lines.forEach((l, i) => text(l, W / 2, H - 34 + (i - (lines.length - 1) / 2) * 20, 14.5, '#27294b'));
    },
    hint() {
      const a = p.acts.find((v) => !done.has(v.set) && v.need.every((n) => done.has(n)));
      return a && !over ? { tap: { x: p.objs[a.o].x, y: p.objs[a.o].y } } : null;
    },
  };
}

// --- 予定どおりに時計を合わせる ---
const clockText = (v) => `${floor(v / 2) || 12}じ${v % 2 ? 'はん' : ''}`;
function clock({ p, c, H, tone, shake, finish, bg, text, button }) {
  let now = p.from,
    k = 0,
    held = false,
    seen = now;
  const step = p.half ? 1 : 2,
    o = { x: 122, y: H / 2 },
    R = 104;
  const turn = (d) => {
    now = (now + d + 24) % 24;
    tone(300 + now * 12, 0.06);
  };
  const back = button('◀ もどす', () => turn(-step)),
    next = button('すすめる ▶', () => turn(step));
  const ok = button(
    '⭕ この じかん',
    () => {
      if (now !== p.steps[k].goal) return shake('ちがうみたい。もういちど かぞえて みよう');
      tone(523 + k * 90, 0.25);
      if (++k === p.steps.length) finish(p.steps.map((q) => q.goal));
    },
    true,
  );
  const point = (pt) => {
    const a = (Math.atan2(pt.x - o.x, o.y - pt.y) + TAU) % TAU;
    const v = (round(((a / TAU) * 24) / step) * step) % 24;
    if (v !== now) {
      now = v;
      tone(300 + now * 12, 0.05);
    }
  };
  const hand = (a, l, w, col) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(o.x, o.y);
    c.lineTo(o.x + sin(a) * l, o.y - cos(a) * l);
    c.stroke();
  };
  return {
    down(pt) {
      held = dist(pt, o) < R + 14;
      if (held) point(pt);
    },
    move: (pt) => held && point(pt),
    up() {
      held = false;
    },
    draw() {
      bg('#152149', '#30406f');
      // みじかい針がくるっと回って見えるように、近いほうから追いかける
      const gap = ((now - seen + 36) % 24) - 12;
      seen = (seen + gap * 0.25 + 24) % 24;
      c.fillStyle = '#fff7e2';
      c.strokeStyle = '#ffd27a';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(o.x, o.y, R, 0, TAU);
      c.fill();
      c.stroke();
      const was = k ? p.steps[k - 1].goal : p.from;
      if (k) {
        const a = (was / 24) * TAU - PI / 2,
          len = ((now - was + 24) % 24) / 24;
        c.fillStyle = '#ffc65a55';
        c.beginPath();
        c.moveTo(o.x, o.y);
        if (len <= 0.5) c.arc(o.x, o.y, R - 34, a, a + len * TAU);
        else c.arc(o.x, o.y, R - 34, a - (1 - len) * TAU, a);
        c.fill();
      }
      for (let i = 1; i <= 12; i++) text(String(i), o.x + sin((i / 12) * TAU) * (R - 20), o.y - cos((i / 12) * TAU) * (R - 20), 18, '#33406f');
      hand((now % 2) * PI, R - 34, 5, '#5f8fd0');
      hand((seen / 24) * TAU, R - 52, 9, '#e2574c');
      c.fillStyle = '#33406f';
      c.beginPath();
      c.arc(o.x, o.y, 7, 0, TAU);
      c.fill();
      let y = 34;
      p.steps.slice(0, k + 1).forEach((q, i) => {
        const cur = i === k;
        c.font = '800 14px system-ui';
        const lines = wrap(c, q.say, 160);
        box(c, 240, y - 16, 174, lines.length * 19 + 14, 13, cur ? '#fff7e2' : '#ffffff1f');
        lines.forEach((l, j) => text(l, 249, y + j * 19, 14, cur ? '#27294b' : '#dfe6ff', 'left'));
        y += lines.length * 19 + 20;
        if (!cur) {
          text('→ ' + clockText(q.goal), 249, y - 2, 14, '#ffe28a', 'left');
          y += 22;
        }
      });
      text('いま ' + clockText(now), 327, H - 20, 20, '#ffe9a6');
    },
    hint() {
      if (k >= p.steps.length) return null;
      const gap = (p.steps[k].goal - now + 24) % 24;
      return { btn: !gap ? ok : gap <= 12 ? next : back };
    },
  };
}

// --- わけっこ・ごみの分別 ---
function bins({ s, p, c, H, tone, shake, finish, bg, emoji, text }) {
  const n = p.items.length,
    at = Array(n).fill(-1);
  const best = nearestAnswer(s, n, p.bins.length);
  let sel = -1;
  const bx = (b) => 76 + b * 134;
  const pos = (i) => {
    if (at[i] >= 0) {
      const k = at.slice(0, i).filter((v) => v === at[i]).length;
      return { x: bx(at[i]) + (k - 1) * 38, y: 134 };
    }
    const top = n > 6 ? 5 : n,
      row = i < top ? 0 : 1,
      cnt = row ? n - top : top;
    return { x: 210 + ((row ? i - top : i) - (cnt - 1) / 2) * 70, y: n > 6 ? 202 + row * 60 : 232 };
  };
  const put = (i, b) => {
    sel = -1;
    const q = p.bins[b];
    if (at[i] === b) return;
    if (!q.ok.includes(p.items[i])) return shake(p.need ? `${q.t}は たべないみたい` : 'それは べつの はこ じゃない？');
    if (p.need && at.filter((v) => v === b).length >= p.need) return shake(`${q.t}は もう ${p.need}つ もってるよ`);
    at[i] = b;
    tone(392 + b * 70, 0.16);
    if (!at.includes(-1)) finish(at);
  };
  const zone = (pt) => (pt.y < 168 ? max(0, min(2, round((pt.x - 76) / 134))) : -1);
  const h = hands(
    (pt) => {
      let k = -1,
        near = 32;
      p.items.forEach((_, i) => {
        const d = dist(pos(i), pt);
        if (d < near) {
          near = d;
          k = i;
        }
      });
      return k;
    },
    (i, pt) => {
      const b = zone(pt);
      if (b >= 0) put(i, b);
      else at[i] = -1;
    },
    (i) => {
      if (at[i] >= 0) at[i] = sel = -1;
      else sel = sel === i ? -1 : i;
      tone(330, 0.07);
    },
    (pt) => sel >= 0 && zone(pt) >= 0 && put(sel, zone(pt)),
  );
  return {
    ...h,
    draw(t) {
      bg('#1b2b55', '#36527d');
      p.bins.forEach((q, b) => {
        box(c, bx(b) - 63, 8, 126, 152, 18, '#0d1a3dbb', '#ffe39a88');
        emoji(q.e, bx(b) - (p.need ? 34 : 0), 34, 36);
        text(q.t, bx(b) + (p.need ? 20 : 0), p.need ? 34 : 64, 13, '#fff7df');
        if (!p.need) return;
        text('すき', bx(b) - 44, 72, 11, '#ffe28a');
        q.ok.forEach((e, i) => emoji(e, bx(b) - 14 + i * 21, 72, 19));
        for (let i = 0; i < p.need; i++) {
          c.strokeStyle = '#ffffff44';
          c.lineWidth = 2;
          c.setLineDash([4, 4]);
          c.beginPath();
          c.arc(bx(b) + (i - 1) * 38, 134, 17, 0, TAU);
          c.stroke();
          c.setLineDash([]);
        }
      });
      p.items.forEach((e, i) => {
        if (h.drag?.i === i) return;
        const q = pos(i);
        if (sel === i) {
          c.fillStyle = '#ffe28a55';
          c.beginPath();
          c.arc(q.x, q.y, 29, 0, TAU);
          c.fill();
        }
        emoji(e, q.x, q.y + (sel === i ? sin(t * 8) * 3 : 0), at[i] < 0 ? 42 : 30);
      });
      if (h.drag) emoji(p.items[h.drag.i], h.drag.x, h.drag.y, 48);
    },
    hint() {
      const b = best(at),
        bad = at.findIndex((v, i) => v >= 0 && v !== b[i]);
      if (bad >= 0) return { tap: pos(bad) };
      const i = at.indexOf(-1);
      return i < 0 ? null : { from: pos(i), to: { x: bx(b[i]), y: 100 } };
    },
  };
}

// --- 全部のせて つり合わせる ---
function scale({ s, p, c, W, tone, finish, say, bg, emoji, text }) {
  const n = p.items.length,
    at = Array(n).fill(-1);
  const best = nearestAnswer(s, n, 2);
  let sel = -1,
    tilt = 0;
  const diff = () => p.items.reduce((v, it, i) => v + (at[i] < 0 ? 0 : at[i] ? it.v : -it.v), 0);
  const pan = (b) => ({ x: W / 2 + (b ? 1 : -1) * 112 * cos(tilt), y: 128 + (b ? 1 : -1) * 112 * sin(tilt) });
  const pos = (i) => {
    if (at[i] < 0) return { x: W / 2 + (i - (n - 1) / 2) * 68, y: 254 };
    const k = at.slice(0, i).filter((v) => v === at[i]).length,
      q = pan(at[i]);
    return { x: q.x + ((k % 3) - 1) * 36, y: q.y - 24 - floor(k / 3) * 34 };
  };
  const put = (i, b) => {
    sel = -1;
    at[i] = b;
    tone(300 + p.items[i].v * 20, 0.16);
    if (at.includes(-1)) return;
    if (solved(s, at)) finish(at);
    else say('ぜんぶ のったけど かたむいてる。いれかえて みよう');
  };
  const h = hands(
    (pt) => {
      let k = -1,
        near = 32;
      p.items.forEach((_, i) => {
        const d = dist(pos(i), pt);
        if (d < near) {
          near = d;
          k = i;
        }
      });
      return k;
    },
    (i, pt) => (pt.y < 206 ? put(i, pt.x < W / 2 ? 0 : 1) : (at[i] = -1)),
    (i) => {
      if (at[i] >= 0) at[i] = sel = -1;
      else sel = sel === i ? -1 : i;
      tone(330, 0.07);
    },
    (pt) => sel >= 0 && pt.y < 206 && put(sel, pt.x < W / 2 ? 0 : 1),
  );
  return {
    ...h,
    draw(t) {
      bg('#1d2650', '#43457c');
      const d = diff();
      tilt += (max(-0.42, min(0.42, d * 0.055)) - tilt) * 0.12;
      c.fillStyle = '#d9a86a';
      c.beginPath();
      c.moveTo(W / 2, 122);
      c.lineTo(W / 2 - 30, 204);
      c.lineTo(W / 2 + 30, 204);
      c.fill();
      const [a, b] = [pan(0), pan(1)];
      c.strokeStyle = '#ffe0a2';
      c.lineWidth = 11;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
      [a, b].forEach((q, i) => {
        c.fillStyle = '#8fb4e8';
        c.beginPath();
        c.ellipse(q.x, q.y, 58, 12, 0, 0, TAU);
        c.fill();
        emoji(p.pans[i], q.x + (i ? 76 : -76), q.y - 14, 32);
      });
      // どれだけ重いかを つぶの数で見せる
      if (d) {
        const x = W / 2 + (d > 0 ? 1 : -1) * 112;
        for (let i = 0; i < Math.abs(d); i++) {
          c.fillStyle = '#ffb34d';
          c.beginPath();
          c.arc(x + ((i % 10) - (min(10, Math.abs(d)) - 1) / 2) * 13, 24 + floor(i / 10) * 13, 5, 0, TAU);
          c.fill();
        }
        text('おもい', x, 44, 12, '#ffd9a0');
      } else if (at.some((v) => v >= 0)) text('ぴったり！', W / 2, 24, 16, '#a8f0b8');
      box(c, 20, 222, W - 40, 64, 20, '#0a1230aa');
      p.items.forEach((it, i) => {
        if (h.drag?.i === i) return;
        const q = pos(i);
        if (sel === i) {
          c.fillStyle = '#ffe28a55';
          c.beginPath();
          c.arc(q.x, q.y, 28, 0, TAU);
          c.fill();
        }
        emoji(it.e, q.x, q.y + (sel === i ? sin(t * 8) * 3 : 0), at[i] < 0 ? 42 : 33);
      });
      if (h.drag) emoji(p.items[h.drag.i].e, h.drag.x, h.drag.y, 46);
    },
    hint() {
      const b = best(at),
        bad = at.findIndex((v, i) => v >= 0 && v !== b[i]);
      if (bad >= 0) return { tap: pos(bad) };
      const i = at.indexOf(-1);
      return i < 0 ? null : { from: pos(i), to: { x: W / 2 + (b[i] ? 112 : -112), y: 96 } };
    },
  };
}

// --- ちょうど の かいもの・おだんご ---
function shop({ s, p, c, W, H, tone, shake, finish, bg, emoji, text, button }) {
  const n = p.goods.length,
    on = Array(n).fill(0),
    best = nearestAnswer(s, n, 2),
    yen = p.unit === 'えん';
  const pos = (i) => {
    const row = floor(i / 3),
      cnt = min(3, n - row * 3);
    return { x: W / 2 + ((i % 3) - (cnt - 1) / 2) * 134, y: 54 + row * 96 };
  };
  const buy = button(
    yen ? '🛒 ください！' : '🍡 これに する',
    () => {
      const cnt = on.reduce((a, b) => a + b, 0),
        sum = p.goods.reduce((v, g, i) => v + (on[i] ? g.v : 0), 0);
      if (cnt < p.pick) return shake(`あと ${p.pick - cnt}つ えらぼう`);
      if (sum !== p.total) return shake(`${sum}${p.unit}に なったよ。${sum < p.total ? 'すこし たりない' : 'ちょっと おおい'}`);
      finish(on);
    },
    true,
  );
  return {
    down(pt) {
      const i = p.goods.findIndex((_, j) => Math.abs(pos(j).x - pt.x) < 62 && Math.abs(pos(j).y - pt.y) < 44);
      if (i < 0) return;
      if (!on[i] && on.reduce((a, b) => a + b, 0) >= p.pick) return shake(`${p.pick}つまで だよ。どれか もどそう`);
      on[i] ^= 1;
      tone(on[i] ? 440 : 300, 0.12);
    },
    draw() {
      bg('#23406b', '#3f6d8c');
      p.goods.forEach((g, i) => {
        const q = pos(i);
        box(c, q.x - 61, q.y - 44, 122, 88, 16, on[i] ? '#fff0b8' : '#f4ead6', on[i] ? '#ff9f43' : '#ffffff66', on[i] ? 5 : 2);
        if (yen) {
          emoji(g.e, q.x, q.y - 10, 42);
          text(g.v + p.unit, q.x, q.y + 28, 17, '#a5432f');
        } else {
          c.fillStyle = '#7fa3c9';
          c.beginPath();
          c.ellipse(q.x, q.y + 24, 48, 9, 0, 0, TAU);
          c.fill();
          for (let k = 0; k < g.v; k++) {
            c.fillStyle = ['#ff9fb8', '#fffdf4', '#9fdc8c'][k % 3];
            c.strokeStyle = '#7a5a4c66';
            c.lineWidth = 1.5;
            c.beginPath();
            c.arc(q.x + ((k % 4) - (min(4, g.v - floor(k / 4) * 4) - 1) / 2) * 23, q.y + 12 - floor(k / 4) * 22, 11, 0, TAU);
            c.fill();
            c.stroke();
          }
        }
      });
      box(c, 20, 206, W - 40, H - 214, 20, '#0a1230bb');
      const list = p.goods.filter((_, i) => on[i]).map((g) => g.v + p.unit);
      while (list.length < p.pick) list.push('？');
      text(list.join(' ＋ '), W / 2, 232, 20, '#fff7df');
      text('＝ ' + p.total + p.unit, W / 2, 264, 20, '#ffe28a');
    },
    hint() {
      const b = best(on),
        off = on.findIndex((v, i) => v && !b[i]);
      const i = off >= 0 ? off : on.findIndex((v, j) => !v && b[j]);
      return i < 0 ? { btn: buy } : { tap: pos(i) };
    },
  };
}

// --- お願いを聞いて ならぶ ---
function seat({ s, p, c, W, tone, finish, bg, emoji, text }) {
  const n = p.who.length,
    at = p.who.map((_, i) => i),
    line = p.clues.some((q) => q[0] === 'first');
  let list = null,
    sel = -1;
  const x = (i) => W / 2 + (i - (n - 1) / 2) * 80,
    Y = 58;
  const say = ([kind, a, b]) => {
    const A = p.who[a],
      B = p.who[b];
    if (kind === 'first') return `${A}「いちばん まえ！」`;
    if (kind === 'end') return `${A}「はしっこが いいな」`;
    if (kind === 'adj') return `${A}「${B}の となり！」`;
    if (kind === 'far') return `${A}「${B}の となりは いや」`;
    return `${A}「${B}より ${line ? 'まえ' : 'ひだり'}！」`;
  };
  const swap = (a, b) => {
    sel = -1;
    if (a === b) return;
    [at[a], at[b]] = [at[b], at[a]];
    tone(360 + b * 50, 0.14);
    if (solved(s, at)) finish(at);
  };
  const spot = (pt) => max(0, min(n - 1, round((pt.x - W / 2) / 80 + (n - 1) / 2)));
  const h = hands(
    (pt) => {
      if (pt.y > 104) return -1;
      const i = spot(pt);
      if (sel >= 0) {
        swap(sel, i);
        return -1;
      }
      return i;
    },
    (i, pt) => pt.y < 150 && swap(i, spot(pt)),
    (i) => {
      sel = i;
      tone(330, 0.07);
    },
  );
  return {
    ...h,
    draw(t) {
      bg('#1d2450', '#3f4a85');
      box(c, 6, 14, W - 12, 88, 24, line ? '#dfe7f5' : '#e9cfa2', '#ffffff88', 3);
      text(line ? '🚀 まえ' : 'ひだり', 36, 26, 11, '#4a4d6e');
      text(line ? 'うしろ' : 'みぎ', W - 36, 26, 11, '#4a4d6e');
      at.forEach((v, i) => {
        c.fillStyle = sel === i ? '#ffe28a' : '#ffffffaa';
        c.beginPath();
        c.arc(x(i), Y + 4, 32, 0, TAU);
        c.fill();
        if (h.drag?.i !== i) emoji(p.who[v], x(i), Y + 4 + (sel === i ? sin(t * 8) * 3 : 0), 44);
      });
      const cols = p.clues.length > 4 ? 2 : 1,
        rows = Math.ceil(p.clues.length / cols),
        gap = min(46, 178 / rows);
      p.clues.forEach((q, i) => {
        const ok = clueOk(at, q),
          cx = cols === 1 ? W / 2 : i % 2 ? 314 : 106,
          y = 136 + floor(i / cols) * gap;
        const w = cols === 1 ? 300 : 202;
        box(c, cx - w / 2, y - 18, w, 36, 16, ok ? '#c9f5cf' : '#fff7e2', ok ? '#58b86d' : null, 3);
        text((ok ? '✓ ' : '') + say(q), cx, y, cols === 1 ? 16 : 13.5, '#27294b');
      });
      if (h.drag) emoji(p.who[at[h.drag.i]], h.drag.x, h.drag.y, 50);
    },
    hint() {
      if (!list) {
        list = [];
        (function go(a) {
          if (a.length === n) return solved(s, a) && list.push(a);
          for (let i = 0; i < n; i++) if (!a.includes(i)) go([...a, i]);
        })([]);
      }
      const score = (b) => b.filter((v, i) => v === at[i]).length;
      const b = list.reduce((m, v) => (score(v) > score(m) ? v : m));
      const i = at.findIndex((v, j) => v !== b[j]);
      if (i < 0) return null;
      if (sel >= 0) return { tap: { x: x(sel), y: Y } };
      return { from: { x: x(at.indexOf(b[i])), y: Y }, to: { x: x(i), y: Y } };
    },
  };
}

// --- しりとり・かずの とびいし ---
function chain({ s, p, c, W, H, tone, shake, finish, say, bg, emoji, text, button }) {
  const n = p.cards.length,
    line = [0];
  const pos = (i) => {
    if (p.jumps) return { x: [48, 136, 150, 236, 322, 372][i], y: [140, 58, 214, 134, 56, 200][i] };
    return i < 4 ? { x: 58 + i * 101, y: 52 } : { x: 108 + (i - 4) * 101, y: 150 };
  };
  const undo = () => {
    if (line.length < 2) return;
    line.pop();
    tone(280, 0.1);
  };
  const back = button('↶ 1つ もどる', undo);
  // いまの並びから 最後まで行ける道
  const rest = (a) => {
    if (a.length === n) return a;
    for (let i = 0; i < n; i++) if (!a.includes(i) && chainLink(p, a.at(-1), i)) {
      const r = rest([...a, i]);
      if (r) return r;
    }
    return null;
  };
  return {
    down(pt) {
      const i = p.cards.findIndex((_, j) => dist(pos(j), pt) < 48);
      if (i < 0) return;
      if (line.includes(i)) return i === line.at(-1) ? undo() : undefined;
      if (!chainLink(p, line.at(-1), i)) return shake(p.jumps ? 'そこへは とどかないよ' : 'おわりの もじから はじまる ことばは？');
      line.push(i);
      tone(392 + line.length * 50, 0.16);
      if (line.length === n) return finish(line);
      if (!p.cards.some((_, j) => !line.includes(j) && chainLink(p, i, j))) say('いきどまり！ もどって べつの みちを さがそう');
    },
    draw(t) {
      p.jumps ? bg('#12304d', '#1d5a72') : bg('#17334a', '#28576a');
      c.strokeStyle = '#ffe28a';
      c.lineWidth = 7;
      c.lineJoin = 'round';
      c.beginPath();
      line.forEach((i, k) => (k ? c.lineTo(pos(i).x, pos(i).y) : c.moveTo(pos(i).x, pos(i).y)));
      c.stroke();
      p.cards.forEach((q, i) => {
        const o = pos(i),
          k = line.indexOf(i),
          end = i === line.at(-1);
        if (p.jumps) {
          c.fillStyle = k >= 0 ? '#ffe9a6' : '#8a93b8';
          c.strokeStyle = end ? '#ff8d5c' : '#ffffff88';
          c.lineWidth = end ? 5 : 2;
          c.beginPath();
          c.ellipse(o.x, o.y, 38, 30, 0, 0, TAU);
          c.fill();
          c.stroke();
          text(String(q.t), o.x, o.y, 30, k >= 0 ? '#5b3a2e' : '#fff');
          if (end) emoji('🦇', o.x, o.y - 40 + sin(t * 4) * 3, 28);
          return;
        }
        box(c, o.x - 46, o.y - 42, 92, 84, 16, k >= 0 ? '#ffe9a6' : '#f7efe0', end ? '#ff8d5c' : '#ffffff66', end ? 5 : 2);
        emoji(q.e, o.x, o.y - 13, 38);
        text(q.t, o.x, o.y + 27, 16, '#33304f');
        if (k >= 0) {
          c.fillStyle = '#ff8d5c';
          c.beginPath();
          c.arc(o.x - 38, o.y - 34, 12, 0, TAU);
          c.fill();
          text(String(k + 1), o.x - 38, o.y - 34, 13, '#fff');
        }
      });
      const last = p.cards[line.at(-1)].t;
      box(c, 30, H - (p.jumps ? 38 : 68), W - 60, p.jumps ? 32 : 54, 16, '#0a1230bb');
      if (p.jumps) text(`いま ${last}。${p.rule}`, W / 2, H - 22, 14, '#fff7df');
      else {
        text(p.rule, W / 2, H - 53, 13, '#cfe6ff');
        text(`${last} → 「${[...last].at(-1)}」から はじまるのは？`, W / 2, H - 29, 16, '#ffe28a');
      }
    },
    hint() {
      const r = rest(line);
      if (!r) return { btn: back };
      return line.length < n ? { tap: pos(r[line.length]) } : null;
    },
  };
}

// --- 絵を見て文字を入れる ---
function cross({ p, c, W, tone, shake, finish, bg, emoji, text }) {
  const cell = 43,
    cols = max(...p.cells.map((v) => v[0])) + 1,
    rows = max(...p.cells.map((v) => v[1])) + 1;
  const ox = (W - (cols + 1) * cell) / 2 + cell,
    oy = 8 + cell + (4 - rows) * 14;
  const at = p.cells.map(() => -1),
    done = new Set();
  let sel = 0;
  const cp = (i) => ({ x: ox + (p.cells[i][0] + 0.5) * cell, y: oy + (p.cells[i][1] + 0.5) * cell });
  const tp = (t) => ({ x: W / 2 + (t - (p.tiles.length - 1) / 2) * 41, y: 268 });
  const near = (list, pt, r) => {
    let k = -1;
    list.forEach((q, i) => {
      const d = q ? dist(q, pt) : 99;
      if (d < r) {
        r = d;
        k = i;
      }
    });
    return k;
  };
  const nextEmpty = () => at.indexOf(-1);
  const put = (t, i) => {
    if (i < 0) return;
    at[i] = t;
    tone(392 + t * 25, 0.12);
    for (const [k, w] of p.words.entries()) {
      if (!w.at.includes(i) || w.at.some((v) => at[v] < 0)) continue;
      if (w.at.every((v) => p.tiles[at[v]] === p.ans[v])) {
        if (!done.has(k)) tone(660, 0.25);
        done.add(k);
        continue;
      }
      // できていない ことばの、まちがえた文字だけ もどす
      for (const v of w.at) if (p.tiles[at[v]] !== p.ans[v]) at[v] = -1;
      shake('その ことばでは ないみたい');
    }
    if (!at.includes(-1)) return finish(at);
    sel = nextEmpty();
  };
  const h = hands(
    (pt) => near(p.tiles.map((_, t) => (at.includes(t) ? null : tp(t))), pt, 26),
    (t, pt) => put(t, near(p.cells.map((_, i) => (at[i] < 0 ? cp(i) : null)), pt, 34)),
    (t) => put(t, at[sel] < 0 ? sel : nextEmpty()),
    (pt) => {
      const i = near(p.cells.map((_, j) => cp(j)), pt, 26);
      if (i < 0) return;
      const fixed = p.words.some((w, k) => done.has(k) && w.at.includes(i));
      if (at[i] >= 0 && !fixed) at[i] = -1;
      if (at[i] < 0) sel = i;
      tone(330, 0.06);
    },
  );
  const tile = (ch, x, y, up) => {
    box(c, x - 18, y - 18, 36, 36, 9, up ? '#fff' : '#ffe9b0', '#b98242', 2);
    text(ch, x, y + 1, 22, '#4b2f2a');
  };
  return {
    ...h,
    draw(t) {
      bg('#182650', '#35508a');
      p.words.forEach((w, k) => {
        const [a, b] = [p.cells[w.at[0]], p.cells[w.at[1]]];
        const down = a[0] === b[0],
          x = ox + (a[0] + (down ? 0.5 : -0.5)) * cell,
          y = oy + (a[1] + (down ? -0.5 : 0.5)) * cell;
        c.fillStyle = done.has(k) ? '#ffe28a88' : '#ffffff22';
        c.beginPath();
        c.arc(x, y, 19, 0, TAU);
        c.fill();
        emoji(w.e, x, y - (done.has(k) ? Math.abs(sin(t * 5)) * 4 : 0), 28);
        text(down ? '▼' : '▶', x + (down ? 0 : 17), y + (down ? 18 : 0), 9, '#ffe28a');
      });
      p.cells.forEach((_, i) => {
        const q = cp(i),
          ok = p.words.some((w, k) => done.has(k) && w.at.includes(i));
        box(c, q.x - 20, q.y - 20, 40, 40, 8, ok ? '#c9f5cf' : '#f7f0e2', sel === i && at[i] < 0 ? '#ff8d5c' : '#7f93c9', sel === i && at[i] < 0 ? 4 : 2);
        if (at[i] >= 0) text(p.tiles[at[i]], q.x, q.y + 1, 24, '#2c2f55');
      });
      box(c, 4, 243, W - 8, 50, 16, '#0a1230aa');
      p.tiles.forEach((ch, i) => !at.includes(i) && h.drag?.i !== i && tile(ch, tp(i).x, tp(i).y));
      if (h.drag) tile(p.tiles[h.drag.i], h.drag.x, h.drag.y, true);
    },
    hint() {
      const bad = at.findIndex((v, i) => v >= 0 && p.tiles[v] !== p.ans[i]);
      if (bad >= 0) return { tap: cp(bad) };
      const i = nextEmpty();
      if (i < 0) return null;
      return { from: tp(p.tiles.findIndex((ch, t) => ch === p.ans[i] && !at.includes(t))), to: cp(i) };
    },
  };
}

// --- 信号と車を見て 3つの道を渡る ---
const LANES = [
  // 1つめ：てんめつ→あか→あお と変わるのを待つ
  { period: 9, start: 4.2, green: 4, blink: 5.6, cars: [6.1, 7.5] },
  // 2つめ：あおでも、まがってくる車がいる
  { period: 9.5, start: 0, green: 6, blink: 7.4, cars: [0.4, 1.5, 8] },
  // 3つめ：信号がない。みぎ・ひだりを見て、車がいない間に渡る
  { period: 7.5, start: 0, cars: [0, 1.4, 2.6] },
];
function signal({ p, c, H, tone, shake, finish, say, bg, emoji, text, button }) {
  let lane = 0,
    now = null,
    begin = 0,
    walk = null,
    looked = -9;
  const stop = (i) => 26 + i * 122.7,
    road = (i) => 87 + i * 122.7,
    Y = 196,
    pass = 1.5;
  const phase = (i) => {
    const q = LANES[i];
    return (now - (i === lane ? begin : i * 2) + (i === lane ? q.start : 0)) % q.period;
  };
  const light = (i) => {
    const q = LANES[i],
      f = phase(i);
    return !q.green ? null : f < q.green ? 'go' : f < q.blink ? 'blink' : 'stop';
  };
  // 渡り終わるまでに車が横断歩道へ来るか
  const carNear = (i, span) => {
    const q = LANES[i],
      f = phase(i);
    return q.cars.some((a) => [a, a + q.period].some((v) => f + span > v + 0.25 && f < v + 1.15));
  };
  const go = button(
    '🚶 わたる',
    () => {
      if (walk || lane > 2 || now === null) return;
      const l = light(lane);
      if (l === 'stop') return shake('あかだよ。とまって まとう');
      if (l === 'blink') return shake('ちかちかは もうすぐ あか。つぎの あおで わたろう');
      if (!l && now - looked > 4) return shake('しんごうが ないよ。みぎと ひだりを みよう');
      if (carNear(lane, 1)) return shake(l ? 'あおでも くるまが まがって くるよ！' : 'くるまが きてるよ。いって しまうまで まとう');
      walk = now;
      tone(440, 0.12);
    },
    true,
  );
  const look = button('👀 みぎ・ひだり', () => {
    looked = now ?? 0;
    tone(520, 0.08);
    if (lane < 3) say(carNear(lane, 1) ? 'くるまが いるよ' : 'くるまは いないみたい');
  });
  return {
    draw(t) {
      if (now === null) begin = t;
      now = t;
      if (walk !== null && now - walk > 1) {
        walk = null;
        lane++;
        begin = now;
        looked = -9;
        tone(523 + lane * 80, 0.25);
        if (lane === p.lanes) finish(Array(p.lanes).fill(1));
        else say(lane === 1 ? 'つぎの みち。あおでも くるまを みてね' : 'さいごの みちには しんごうが ないよ');
      }
      bg('#7fb3c8', '#a9c9b0');
      for (let i = 0; i < 3; i++) {
        c.fillStyle = '#4a4f66';
        c.fillRect(road(i) - 39, 0, 78, H);
        c.fillStyle = '#f4f1e4';
        for (let k = 0; k < 5; k++) c.fillRect(road(i) - 34 + k * 14.5, Y - 26, 9, 58);
        c.fillStyle = '#ffffff55';
        for (let k = 0; k < 9; k++) if (k < 4 || k > 6) c.fillRect(road(i) - 1.5, k * 36, 3, 18);
        if (i >= lane)
          LANES[i].cars.forEach((a, k) => {
            const f = (phase(i) - a) / pass;
            if (f < 0 || f > 1) return;
            // 2つめの道の最初の車は、信号が青の間に まがってくる
            const y = -40 + f * (H + 80),
              x = road(i) + (k % 2 ? 17 : -17);
            emoji(['🚗', '🚕', '🚙'][(i + k) % 3], x, y, 44);
          });
        const l = i < lane ? 'go' : light(i),
          x = road(i) + 48;
        if (LANES[i].green) {
          box(c, x - 13, 20, 26, 52, 8, '#22263c', '#ffffff66');
          c.fillStyle = l === 'stop' ? '#ff5a4d' : '#5a2f35';
          c.beginPath();
          c.arc(x, 34, 9, 0, TAU);
          c.fill();
          c.fillStyle = l === 'go' || (l === 'blink' && sin(t * 14) > 0) ? '#5dffa0' : '#22503a';
          c.beginPath();
          c.arc(x, 58, 9, 0, TAU);
          c.fill();
        }
      }
      const k = walk === null ? 0 : now - walk;
      const x = lane > 2 ? stop(3) : stop(lane) + (stop(1) - stop(0)) * k;
      emoji('🐢', x, Y - Math.abs(sin(k * 14)) * 5, 42);
      if (now - looked < 1.2) text(sin((now - looked) * 8) > 0 ? '👀 ➜' : '⬅ 👀', x, Y - 44, 16, '#27294b');
      emoji('🏠', 400, Y - 74, 34);
    },
    hint() {
      if (walk !== null || lane > 2 || now === null) return null;
      const l = light(lane);
      if (l === 'stop' || l === 'blink' || carNear(lane, 1.3)) return null;
      return { btn: !l && now - looked > 2.5 ? look : go };
    },
  };
}

// --- 星をつないで星座をかく（なぞる・ひとふで・おぼえる・見本どおり・さかさま・はんぶん） ---
function lines({ p, c, W, H, tone, shake, finish, later, say, bg, shape, text, button, whale }) {
  const sky = p.type === 'sky',
    mode = p.mode || (p.mirror ? 'flip' : 'copy');
  const one = mode === 'stroke',
    memory = mode === 'flash';
  const name = (u, v) => min(u, v) + '-' + max(u, v);
  const mine = mode === 'mirror' ? p.edges.slice(0, 4) : p.edges;
  const want = new Set(mine.map(([u, v]) => name(u, v)));
  const have = [],
    got = new Set();
  let on = -1,
    held = false,
    refused = -1,
    finger = null,
    show = 0,
    now = 0,
    auto = false;
  const at = (i) => {
    const [x, y] = p.pts[i];
    return sky ? { x: W / 2 + x * 63, y: H / 2 + 4 + y * 62 } : { x: 24 + x * (W - 48), y: 104 + y * (H - 118) };
  };
  const again = () => {
    if (auto) return;
    have.length = 0;
    got.clear();
    on = -1;
  };
  const reset = button('↺ はじめから', again);
  const peek = memory && button('✨ もういちど みる', () => (show = now));
  const free = (u) => mine.filter(([a, b]) => (a === u || b === u) && !got.has(name(a, b)));
  const add = (u, v) => {
    const key = name(u, v);
    if (got.has(key)) return one ? false : true;
    if (!want.has(key)) return false;
    got.add(key);
    have.push(u, v);
    tone(392 + have.length * 22, 0.14);
    if (got.size === want.size) {
      if (mode !== 'mirror') {
        finish(have);
        return true;
      }
      auto = true;
      say('くろい くじらが のこりを かいて くれるよ');
      p.edges.slice(4).forEach(([a, b], i) =>
        later(() => {
          have.push(a, b);
          got.add(name(a, b));
          tone(330 + i * 60, 0.2);
          if (i === p.edges.length - 5) later(() => finish(have), 500);
        }, 600 + i * 420),
      );
    } else if (one && !free(v).length) say('いきどまり！ はじめる ほしを かえて みよう');
    return true;
  };
  const star = (pt, r = 30) => {
    let k = -1;
    p.pts.forEach((_, i) => {
      const d = dist(at(i), pt);
      if (d < r) {
        r = d;
        k = i;
      }
    });
    return k;
  };
  const hidden = () => memory && now - show < 2.4;
  // ひとふでで 最後まで行ける道
  const finishPath = (u, left) => {
    if (!left.length) return [];
    for (const e of left) {
      if (e[0] !== u && e[1] !== u) continue;
      const v = e[0] === u ? e[1] : e[0],
        r = finishPath(v, left.filter((q) => q !== e));
      if (r) return [v, ...r];
    }
    return null;
  };
  const draw = (list, map, col, w) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    for (const [u, v] of list) {
      const a = map(u),
        b = map(v);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
  };
  return {
    down(pt) {
      if (auto || hidden()) return;
      const i = star(pt);
      held = i >= 0;
      if (i < 0) {
        if (!one) on = -1;
        return;
      }
      refused = -1;
      finger = pt;
      if (on >= 0 && on !== i) {
        if (add(on, i)) on = i;
        else if (one && have.length) shake('いまの ほしから つづけて かこう');
        else on = i;
      } else on = i;
    },
    move(pt) {
      if (!held || auto) return;
      finger = pt;
      const i = star(pt, 26);
      if (i < 0) refused = -1;
      else if (i !== on && i !== refused) {
        if (add(on, i)) on = i;
        else {
          refused = i;
          if (!got.has(name(on, i))) shake('そこは つながらないみたい');
        }
      }
    },
    up() {
      held = false;
      finger = null;
    },
    draw(t) {
      if (!show) show = t;
      now = t;
      bg('#0a1233', '#212b62');
      if (mode === 'mirror') whale(338, 246, 0.24, true, t);
      if (!sky) {
        box(c, 12, 8, 136, 92, 12, '#0d1637e8', '#ffe39a88');
        const map = (i) => ({ x: 24 + p.pts[i][0] * 112, y: 24 + (p.mirror ? 1 - p.pts[i][1] : p.pts[i][1]) * 68 });
        draw(p.edges, map, '#ffe58f', 2);
        p.pts.forEach((_, i) => shape('star4', map(i).x, map(i).y, 5, '#fff5bd', null));
        text(p.mirror ? 'みずに うつった せいざ' : 'みほん', p.mirror ? 160 : 160, 22, 13, '#ffe6a3', 'left');
        if (p.mirror) {
          c.strokeStyle = '#7ad8e866';
          c.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            c.beginPath();
            c.moveTo(18, 30 + i * 18);
            c.quadraticCurveTo(80, 30 + i * 18 + sin(t * 2 + i) * 5, 142, 30 + i * 18);
            c.stroke();
          }
        }
      }
      if (mode === 'trace' || one || mode === 'mirror') draw(mine, at, '#ffffff33', 4);
      if (hidden()) {
        c.globalAlpha = 0.5 + 0.5 * sin(t * 5) ** 2;
        draw(p.edges, at, '#ffe994', 6);
        c.globalAlpha = 1;
      }
      const pairs = [];
      for (let i = 0; i < have.length; i += 2) pairs.push([have[i], have[i + 1]]);
      draw(pairs.slice(0, auto ? 4 : undefined), at, '#ffe994', 5);
      if (auto) draw(pairs.slice(4), at, '#c3a4ff', 5);
      if (finger && on >= 0) {
        c.strokeStyle = '#ffe99488';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(at(on).x, at(on).y);
        c.lineTo(finger.x, finger.y);
        c.stroke();
      }
      p.pts.forEach((_, i) => {
        const q = at(i);
        shape('star4', q.x, q.y, on === i ? 19 : 14, on === i ? '#fff' : '#ffea94', '#fffbd0', 1.6);
      });
    },
    hint() {
      if (auto || hidden() || got.size === want.size) return null;
      const left = mine.filter(([u, v]) => !got.has(name(u, v)));
      if (one) {
        if (!have.length) return { from: at(p.path[0]), to: at(p.path[1]) };
        const r = finishPath(have.at(-1), left);
        return r ? { from: at(have.at(-1)), to: at(r[0]) } : { btn: reset };
      }
      return { from: at(left[0][0]), to: at(left[0][1]) };
    },
  };
}

export const LESSONS = {
  pack,
  hanoi,
  flip,
  room,
  clock,
  bins,
  scale,
  shop,
  seat,
  chain,
  cross,
  signal,
  sky: lines,
  constellation: lines,
};
