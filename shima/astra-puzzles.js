// アストラの ほしぞらじま：パズルの枠と、光・音・水のパズル（タップ＆ドラッグ両対応・音がなくても解ける）
import { DIRS8, DIRS4, traceLighthouse, tracePipe, traceCrystal, solved } from './astra-world.js?v=4';
import { nameOf } from './astra-stars.js?v=1';
import { LESSONS } from './astra-lessons.js?v=2';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji",system-ui';

function drawShape(c, shape, x, y, r, fill, stroke = '#fff7c8', lw = 2) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  if (shape === 'star4') {
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 - PI / 2;
      const d = i % 2 ? r * 0.36 : r;
      i ? c.lineTo(cos(a) * d, sin(a) * d) : c.moveTo(cos(a) * d, sin(a) * d);
    }
    c.closePath();
  } else if (shape === 'star5') {
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5 - PI / 2;
      const d = i % 2 ? r * 0.45 : r;
      i ? c.lineTo(cos(a) * d, sin(a) * d) : c.moveTo(cos(a) * d, sin(a) * d);
    }
    c.closePath();
  } else if (shape === 'star6') {
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6 - PI / 2;
      const d = i % 2 ? r * 0.54 : r;
      i ? c.lineTo(cos(a) * d, sin(a) * d) : c.moveTo(cos(a) * d, sin(a) * d);
    }
    c.closePath();
  } else if (shape === 'moon') {
    c.arc(0, 0, r * 0.9, 0.35, TAU - 0.85, false);
    c.quadraticCurveTo(-r * 0.1, 0, cos(0.35) * r * 0.9, sin(0.35) * r * 0.9);
    c.closePath();
  } else if (shape === 'diamond') {
    c.moveTo(0, -r);
    c.lineTo(r * 0.72, 0);
    c.lineTo(0, r);
    c.lineTo(-r * 0.72, 0);
    c.closePath();
  } else if (shape === 'drop') {
    c.moveTo(0, -r);
    c.bezierCurveTo(r * 0.85, -r * 0.1, r * 0.82, r * 0.9, 0, r * 0.92);
    c.bezierCurveTo(-r * 0.82, r * 0.9, -r * 0.85, -r * 0.1, 0, -r);
    c.closePath();
  } else if (shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 - PI / 6;
      i ? c.lineTo(cos(a) * r * 0.92, sin(a) * r * 0.92) : c.moveTo(cos(a) * r * 0.92, sin(a) * r * 0.92);
    }
    c.closePath();
  } else if (shape === 'tri') {
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3 - PI / 2;
      i ? c.lineTo(cos(a) * r, sin(a) * r) : c.moveTo(cos(a) * r, sin(a) * r);
    }
    c.closePath();
  } else if (shape === 'heart') {
    c.moveTo(0, r * 0.82);
    c.bezierCurveTo(-r * 1.15, r * 0.1, -r * 0.95, -r * 0.9, 0, -r * 0.32);
    c.bezierCurveTo(r * 0.95, -r * 0.9, r * 1.15, r * 0.1, 0, r * 0.82);
    c.closePath();
  } else {
    c.arc(0, 0, r * 0.85, 0, TAU);
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.stroke();
  }
  c.restore();
}

function drawWhale(c, x, y, k, isShadow, t) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const g = c.createLinearGradient(0, -90, 0, 90);
  if (isShadow) {
    g.addColorStop(0, '#59447a');
    g.addColorStop(0.6, '#2a1f4f');
    g.addColorStop(1, '#14112e');
  } else {
    g.addColorStop(0, '#8de3d3');
    g.addColorStop(0.5, '#3b95a9');
    g.addColorStop(1, '#1d4572');
  }
  // 尾びれ
  c.save();
  c.translate(-156, 12);
  c.rotate(sin(t * 2) * 0.08);
  c.fillStyle = g;
  c.strokeStyle = isShadow ? '#b69ad6' : '#b7ebd9';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(10, -10);
  c.quadraticCurveTo(-45, -18, -68, -56);
  c.quadraticCurveTo(-45, -32, -26, -10);
  c.quadraticCurveTo(-55, -2, -62, 34);
  c.quadraticCurveTo(-30, 32, -8, 10);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
  // 本体
  c.fillStyle = g;
  c.strokeStyle = isShadow ? '#b69ad6' : '#c6f1df';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-164, 16);
  c.bezierCurveTo(-115, 5, -90, -78, 8, -88);
  c.bezierCurveTo(120, -98, 198, -42, 196, 22);
  c.bezierCurveTo(194, 86, 98, 104, 12, 92);
  c.quadraticCurveTo(-88, 80, -164, 16);
  c.closePath();
  c.fill();
  c.stroke();
  // お腹
  c.fillStyle = isShadow ? '#392d5e' : '#f7ebc8';
  c.beginPath();
  c.moveTo(-88, 52);
  c.quadraticCurveTo(42, 78, 186, 24);
  c.bezierCurveTo(165, 88, 22, 108, -88, 52);
  c.fill();
  // やさしい目とほっぺ
  c.fillStyle = isShadow ? '#ffd280' : '#0f1f3d';
  c.beginPath();
  c.ellipse(134, 8, 9, 10, 0, 0, TAU);
  c.fill();
  c.fillStyle = isShadow ? '#311a3b' : '#fff8df';
  c.beginPath();
  c.arc(137, 4, 3.2, 0, TAU);
  c.fill();
  c.fillStyle = isShadow ? '#b786cc88' : '#ffa4a4aa';
  c.beginPath();
  c.ellipse(132, 26, 15, 6, 0, 0, TAU);
  c.fill();
  c.strokeStyle = isShadow ? '#c9b3e6' : '#183653';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(166, 28, 14, 0.2, 1.9);
  c.stroke();
  c.restore();
}

// 灯台：1つの光で 何せきも てらす。岩の むこうは 見えない
function lighthouse({ p, ctx, W, H, tone, finish }) {
  const dirs = p.lamps.map((l) => l.init);
  const padX = 30,
    padY = 24;
  const cw = (W - padX * 2) / p.w,
    ch = (H - padY * 2) / p.h;
  const cx = (gx) => padX + (gx + 0.5) * cw;
  const cy = (gy) => padY + (gy + 0.5) * ch;

  const draw = (t) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f1c3a');
    g.addColorStop(1, '#1a385c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 薄い格子点
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        ctx.fillStyle = '#ffffff18';
        ctx.beginPath();
        ctx.arc(cx(x), cy(y), 2.2, 0, TAU);
        ctx.fill();
      }
    const res = traceLighthouse(p, dirs);
    // 光ビーム
    res.rays.forEach((cells, li) => {
      const last = cells.at(-1);
      const sx = cx(p.lamps[li].x),
        sy = cy(p.lamps[li].y);
      const [dx, dy] = DIRS8[dirs[li]];
      const ex = cx(last[0]) + dx * cw * 0.42;
      const ey = cy(last[1]) + dy * ch * 0.42;
      const ang = Math.atan2(ey - sy, ex - sx);
      const len = Math.hypot(ex - sx, ey - sy);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(ang);
      const bg = ctx.createLinearGradient(0, 0, len, 0);
      bg.addColorStop(0, 'rgba(255,244,176,0.72)');
      bg.addColorStop(1, 'rgba(255,222,120,0.16)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(len, -26);
      ctx.lineTo(len, 26);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    // 岩
    for (const rk of p.rocks || []) {
      const x = cx(rk.x),
        y = cy(rk.y);
      ctx.fillStyle = '#25314d';
      ctx.strokeStyle = '#6b7ea4';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 16);
      ctx.lineTo(x - 10, y - 16);
      ctx.lineTo(x + 8, y - 12);
      ctx.lineTo(x + 22, y + 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // 船
    p.ships.forEach((sh, i) => {
      const x = cx(sh.x),
        y = cy(sh.y);
      const ok = res.lit[i];
      ctx.save();
      ctx.translate(x, y + sin(t * 2 + i) * 2.5);
      if (ok) {
        ctx.fillStyle = 'rgba(255,232,140,0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = ok ? '#5a3245' : '#182542';
      ctx.strokeStyle = ok ? '#ffe596' : '#6c85ad';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, 4);
      ctx.lineTo(20, 4);
      ctx.lineTo(13, 15);
      ctx.lineTo(-14, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ok ? '#fff0ba' : '#3a4f74';
      ctx.beginPath();
      ctx.moveTo(-2, -18);
      ctx.lineTo(14, 2);
      ctx.lineTo(-2, 2);
      ctx.closePath();
      ctx.fill();
      if (sh.need === 2 && !ok) {
        ctx.fillStyle = '#ffd97a';
        ctx.font = 'bold 15px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('×2', 0, -22);
      }
      ctx.restore();
    });
    // 灯台
    p.lamps.forEach((l, i) => {
      const x = cx(l.x),
        y = cy(l.y);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#f8e6ba';
      ctx.strokeStyle = '#1b2c4e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 18);
      ctx.lineTo(-7, -14);
      ctx.lineTo(7, -14);
      ctx.lineTo(12, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c8584b';
      ctx.fillRect(-9, -4, 18, 8);
      ctx.fillStyle = '#ffe98c';
      ctx.beginPath();
      ctx.arc(0, -14, 8, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffe690';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, TAU);
      ctx.stroke();
      ctx.restore();
    });
  };

  // ひっぱると その向きへ、タッチだけなら 1つ まわる。答え合わせは 指を はなしたとき
  let held = -1,
    turned = false;
  return {
    draw,
    down(pt) {
      let near = 44;
      held = -1;
      turned = false;
      p.lamps.forEach((l, i) => {
        const d = Math.hypot(pt.x - cx(l.x), pt.y - cy(l.y));
        if (d < near) {
          near = d;
          held = i;
        }
      });
    },
    move(pt) {
      if (held < 0) return;
      const dx = pt.x - cx(p.lamps[held].x),
        dy = pt.y - cy(p.lamps[held].y);
      if (Math.hypot(dx, dy) < 26) return;
      turned = true;
      const a = Math.atan2(dy, dx);
      let best = 0,
        gap = 9;
      DIRS8.forEach(([x, y], k) => {
        const d = Math.abs(Math.atan2(sin(a - Math.atan2(y * ch, x * cw)), cos(a - Math.atan2(y * ch, x * cw))));
        if (d < gap) {
          gap = d;
          best = k;
        }
      });
      if (dirs[held] === best) return;
      dirs[held] = best;
      tone(330 + best * 35, 0.08);
    },
    up() {
      if (held < 0) return;
      if (!turned) {
        dirs[held] = (dirs[held] + 1) % 8;
        tone(330 + dirs[held] * 35, 0.1);
      }
      held = -1;
      finish([...dirs]);
    },
    hint() {
      const i = dirs.findIndex((d, k) => d !== p.sample[k]);
      if (i < 0) return null;
      const o = { x: cx(p.lamps[i].x), y: cy(p.lamps[i].y) },
        [x, y] = DIRS8[p.sample[i]];
      return { from: o, to: { x: o.x + x * cw * 0.8, y: o.y + y * ch * 0.8 } };
    },
  };
}

// ほたるの光る順
function firefly({ p, ctx, W, H, tone, shake, finish, later, over, touch, button }) {
  let input = [];
  let showing = false;
  let litTree = -1;
  let demoAt = 0;
  const tones = [330, 392, 440, 523.3, 587.3];
  const treePos = (i) => {
    const gap = (W - 76) / Math.max(1, p.trees - 1);
    return { x: 38 + i * gap, y: 185 + (i % 2 ? 18 : -8) };
  };

  const playDemo = () => {
    if (over()) return;
    showing = true;
    input = [];
    litTree = -1;
    demoAt = performance.now();
    p.seq.forEach((ti, step) => {
      later(() => {
        litTree = ti;
        tone(tones[ti % tones.length], 0.3);
      }, 260 + step * 680);
      later(() => {
        if (litTree === ti) litTree = -1;
      }, 260 + step * 680 + 440);
    });
    later(() => {
      showing = false;
      litTree = -1;
      touch();
    }, 260 + p.seq.length * 680 + 180);
  };
  button('✨ もういちど みる', () => showing || playDemo());
  later(playDemo, 260);

  const draw = (t) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c1b30');
    g.addColorStop(1, '#143848');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 進行ドット
    for (let i = 0; i < p.seq.length; i++) {
      const dx = W / 2 - ((p.seq.length - 1) * 24) / 2 + i * 24;
      ctx.fillStyle = i < input.length ? '#ffe47a' : '#ffffff33';
      ctx.beginPath();
      ctx.arc(dx, 26, 6, 0, TAU);
      ctx.fill();
    }
    // 木とホタル
    for (let i = 0; i < p.trees; i++) {
      const pos = treePos(i);
      const lit = litTree === i;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.fillStyle = '#3b2b44';
      ctx.fillRect(-7, 8, 14, 42);
      const cols = lit ? ['#288a8f', '#44c2b1', '#8ef4cf'] : ['#102e44', '#18455c', '#246273'];
      for (let lv = 0; lv < 3; lv++) {
        ctx.fillStyle = cols[lv];
        ctx.beginPath();
        ctx.moveTo(0, -68 + lv * 22);
        ctx.lineTo(-28 - lv * 6, -16 + lv * 20);
        ctx.lineTo(28 + lv * 6, -16 + lv * 20);
        ctx.closePath();
        ctx.fill();
      }
      if (lit) {
        ctx.fillStyle = 'rgba(255,240,145,0.34)';
        ctx.beginPath();
        ctx.arc(0, -34, 42, 0, TAU);
        ctx.fill();
        drawShape(ctx, 'star4', 0, -36 + sin(t * 10) * 3, 18, '#fff6a8', '#ffffff', 2);
      }
      ctx.restore();
    }
  };

  const down = (pt) => {
    if (showing) return;
    let best = -1,
      bestD = 46;
    for (let i = 0; i < p.trees; i++) {
      const pos = treePos(i);
      const d = Math.hypot(pt.x - pos.x, pt.y - (pos.y - 16));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best < 0) return;
    litTree = best;
    later(() => {
      if (!showing && litTree === best) litTree = -1;
    }, 260);
    if (best === p.seq[input.length]) {
      tone(tones[best % tones.length], 0.22);
      input.push(best);
      if (input.length === p.seq.length) finish([...input]);
    } else {
      input = [];
      shake('ちがう きだったよ。はじめから もういちど');
    }
  };
  return {
    draw,
    down,
    hint() {
      if (showing) return null;
      const pos = treePos(p.seq[input.length] ?? 0);
      return input.length < p.seq.length ? { tap: { x: pos.x, y: pos.y - 24 } } : null;
    },
  };
}

// 同じ音の貝（模様と動きでも見分けられる）
function shells({ p, ctx, W, H, tone, finish, later }) {
  const matched = [];
  const matchedSet = new Set();
  let open = [];
  let locking = false;
  const freqs = [392, 523.3, 659.3];
  const groupStyle = [
    { col: '#ffe285', wave: 1, motion: 'bob' },
    { col: '#ff9fc4', wave: 2, motion: 'sway' },
    { col: '#84f0ff', wave: 3, motion: 'spin' },
  ];
  const shellPos = (i) => {
    const n = p.groups.length;
    if (n <= 4) {
      const gap = (W - 64) / Math.max(1, n);
      return { x: 32 + (i + 0.5) * gap, y: H * 0.54 };
    }
    const col = i % 3,
      row = Math.floor(i / 3);
    return { x: 90 + col * 120, y: 98 + row * 120 };
  };

  const draw = (t) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#132044');
    g.addColorStop(1, '#263a62');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // さざ波
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = '#9fe7ff22';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 48 + i * 44);
      ctx.quadraticCurveTo(W / 2, 40 + i * 44 + sin(t + i) * 6, W - 20, 48 + i * 44);
      ctx.stroke();
    }
    p.groups.forEach((grp, i) => {
      const pos = shellPos(i);
      const isMatched = matchedSet.has(i);
      const isOpen = isMatched || open.includes(i);
      const st = groupStyle[grp % groupStyle.length];
      let ox = 0,
        oy = 0,
        rot = 0;
      if (isOpen) {
        if (st.motion === 'bob') oy = -Math.abs(sin(t * 7)) * 10;
        else if (st.motion === 'sway') rot = sin(t * 8) * 0.24;
        else {
          ox = cos(t * 6) * 5;
          oy = sin(t * 6) * 5;
        }
      }
      ctx.save();
      ctx.translate(pos.x + ox, pos.y + oy);
      ctx.rotate(rot);
      // 音の波紋（消音でも見分けられるよう本数と色を変える）
      if (isOpen) {
        for (let w = 0; w < st.wave; w++) {
          ctx.strokeStyle = st.col;
          ctx.globalAlpha = 0.7 - w * 0.18;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 34 + w * 8 + sin(t * 5) * 2, 0, TAU);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // 貝殻本体
      ctx.fillStyle = isOpen ? '#f4e0cf' : '#6577a6';
      ctx.strokeStyle = isOpen ? st.col : '#c8d6f0';
      ctx.lineWidth = isOpen ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 6, 28, PI, TAU);
      ctx.lineTo(14, 24);
      ctx.lineTo(-14, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 筋
      ctx.strokeStyle = isOpen ? '#c69e8c88' : '#32426e88';
      ctx.lineWidth = 1.6;
      for (const a of [-0.55, -0.2, 0.2, 0.55]) {
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(sin(a) * 24, 6 - cos(a) * 24);
        ctx.stroke();
      }
      if (isOpen) {
        // 中に光る真珠（色＋模様の数で識別可能）
        ctx.fillStyle = st.col;
        ctx.beginPath();
        ctx.arc(0, 4, 11, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-3, 1, 3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    });

  };

  const down = (pt) => {
    if (locking) return;
    let hit = -1,
      bestD = 42;
    for (let i = 0; i < p.groups.length; i++) {
      const pos = shellPos(i);
      const d = Math.hypot(pt.x - pos.x, pt.y - pos.y);
      if (d < bestD) {
        bestD = d;
        hit = i;
      }
    }
    if (hit < 0 || matchedSet.has(hit) || open.includes(hit)) return;
    open.push(hit);
    tone(freqs[p.groups[hit] % freqs.length], 0.34);
    if (open.length === 2) {
      const [a, b] = open;
      if (p.groups[a] === p.groups[b]) {
        matchedSet.add(a);
        matchedSet.add(b);
        matched.push(a, b);
        open = [];
        later(() => tone(freqs[p.groups[a] % freqs.length] * 1.25, 0.25), 100);
        if (matched.length === p.pairs * 2) finish([...matched]);
      } else {
        locking = true;
        later(() => {
          open = [];
          locking = false;
        }, 720);
      }
    }
  };
  return {
    draw,
    down,
    hint() {
      if (locking) return null;
      const left = p.groups.flatMap((g, i) => (matchedSet.has(i) ? [] : [i]));
      const mate = (i) => left.find((j) => j !== i && p.groups[j] === p.groups[i]);
      const i = open.length && mate(open[0]) !== undefined ? mate(open[0]) : left.find((j) => !open.includes(j) && mate(j) !== undefined);
      return i === undefined ? null : { tap: shellPos(i) };
    },
  };
}

// 石を回して水の道をつなぐ
function pipe({ p, ctx, W, H, tone, shake, finish }) {
  const rots = p.cells.map((c) => c.init);
  const cellSize = Math.min(78, Math.floor((W - 110) / p.w), Math.floor((H - 56) / p.h));
  const ox = (W - cellSize * p.w) / 2;
  const oy = (H - cellSize * p.h) / 2;
  const cx = (gx) => ox + (gx + 0.5) * cellSize;
  const cy = (gy) => oy + (gy + 0.5) * cellSize;

  const draw = (t) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0f223d');
    g.addColorStop(1, '#1a435d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const res = tracePipe(p, rots);
    // 水源と出口のマーカー
    const drawPort = (port, col, label) => {
      const x = cx(port.x) + DIRS4[port.dir][0] * (cellSize * 0.68);
      const y = cy(port.y) + DIRS4[port.dir][1] * (cellSize * 0.68);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0e1d36';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y);
    };
    drawPort(p.src, '#7deeff', '💧');
    p.dsts.forEach((d, i) => drawPort(d, res.out[i] ? '#ffe585' : '#6f89b0', '★'));

    p.cells.forEach((cell, i) => {
      const gx = i % p.w,
        gy = Math.floor(i / p.w);
      const x = ox + gx * cellSize,
        y = oy + gy * cellSize;
      const m = res.masks[i];
      const wet = res.wet.has(i);
      ctx.fillStyle = cell.kind === 'X' ? '#242b47' : cell.lock ? '#2c3d5e' : '#354c72';
      ctx.strokeStyle = cell.lock ? '#8ea0c2' : '#ffe39a80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, cellSize - 8, cellSize - 8, 12);
      ctx.fill();
      ctx.stroke();

      if (cell.kind === 'X') {
        ctx.fillStyle = '#4f5d7d';
        ctx.beginPath();
        ctx.moveTo(x + cellSize * 0.24, y + cellSize * 0.72);
        ctx.lineTo(x + cellSize * 0.45, y + cellSize * 0.28);
        ctx.lineTo(x + cellSize * 0.76, y + cellSize * 0.72);
        ctx.closePath();
        ctx.fill();
        return;
      }
      // 水路の溝＋水流
      const mx = x + cellSize / 2,
        my = y + cellSize / 2;
      const drawArms = (col, width) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let d = 0; d < 4; d++) {
          if (!(m & (1 << d))) continue;
          ctx.moveTo(mx, my);
          ctx.lineTo(mx + DIRS4[d][0] * (cellSize * 0.45), my + DIRS4[d][1] * (cellSize * 0.45));
        }
        ctx.stroke();
      };
      drawArms('#13243f', cellSize * 0.34);
      drawArms(wet ? '#66e4ff' : '#4a668a', cellSize * 0.2);
      if (wet) drawArms('#e0fcff', cellSize * 0.07);
      if (cell.lock) {
        ctx.fillStyle = '#d6e2ff';
        ctx.beginPath();
        ctx.arc(x + 13, y + 13, 4, 0, TAU);
        ctx.fill();
      }
    });

  };

  const down = (pt) => {
    const gx = Math.floor((pt.x - ox) / cellSize);
    const gy = Math.floor((pt.y - oy) / cellSize);
    if (gx < 0 || gx >= p.w || gy < 0 || gy >= p.h) return;
    const idx = gy * p.w + gx;
    if (p.cells[idx].lock) {
      shake('その いしは うごかないよ');
      return;
    }
    rots[idx] = (rots[idx] + 1) % 4;
    tone(300 + rots[idx] * 45, 0.1);
    finish([...rots]);
  };
  return {
    draw,
    down,
    hint() {
      const goal = tracePipe(p, p.sample),
        { masks } = tracePipe(p, rots);
      const i = [...goal.wet].find((k) => masks[k] !== goal.masks[k]);
      return i === undefined ? null : { tap: { x: cx(i % p.w), y: cy(Math.floor(i / p.w)) } };
    },
  };
}

// 水晶を回して光を星へ届ける
function crystal({ p, ctx, W, H, tone, finish }) {
  const rots = p.mirrors.map((m) => m.init);
  const cellSize = Math.min(68, Math.floor((W - 44) / p.w), Math.floor((H - 36) / p.h));
  const ox = (W - cellSize * p.w) / 2;
  const oy = (H - cellSize * p.h) / 2;
  const cx = (gx) => ox + (gx + 0.5) * cellSize;
  const cy = (gy) => oy + (gy + 0.5) * cellSize;

  const draw = () => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120f30');
    g.addColorStop(1, '#261f54');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        ctx.strokeStyle = '#ffffff14';
        ctx.lineWidth = 1;
        ctx.strokeRect(ox + x * cellSize, oy + y * cellSize, cellSize, cellSize);
      }
    const res = traceCrystal(p, rots);
    // 光ビーム
    for (const pts of res.segments) {
      ctx.strokeStyle = 'rgba(130,242,255,0.35)';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(cx(x), cy(y)) : ctx.moveTo(cx(x), cy(y))));
      ctx.stroke();
      ctx.strokeStyle = '#e2ffff';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    // 光源
    const sx = cx(p.src.x),
      sy = cy(p.src.y);
    drawShape(ctx, 'star6', sx, sy, 18, '#88f3ff', '#ffffff', 2);
    // 岩
    for (const rk of p.rocks || []) {
      const x = cx(rk.x),
        y = cy(rk.y);
      ctx.fillStyle = '#36325e';
      ctx.strokeStyle = '#7b74a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 20, y - 20, 40, 40, 10);
      ctx.fill();
      ctx.stroke();
    }
    // 目標の星
    for (const tg of p.targets) {
      const x = cx(tg.x),
        y = cy(tg.y);
      const lit = res.hitTargets.has(tg.x + ',' + tg.y);
      drawShape(ctx, 'star5', x, y, lit ? 22 : 18, lit ? '#ffe678' : '#3d4570', lit ? '#ffffff' : '#ffe39a99', 2.2);
    }
    // 水晶（タップで向き切替）
    p.mirrors.forEach((m, i) => {
      const x = cx(m.x),
        y = cy(m.y);
      const r = rots[i];
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(136,226,255,0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, TAU);
      ctx.fill();
      if (m.kind === 'split') {
        ctx.fillStyle = r === 0 ? '#a7f5ff' : '#7ea8dc';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        drawShape(ctx, 'diamond', 0, 0, 18, r === 0 ? '#a7f5ff' : '#6c8dc2', '#ffffff', 2);
        ctx.fillStyle = '#142044';
        ctx.font = 'bold 12px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r === 0 ? '⇅' : '→', 0, 1);
      } else {
        ctx.rotate(r === 0 ? -PI / 4 : PI / 4);
        ctx.fillStyle = '#8fe8ff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-24, -6, 48, 12, 6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });

  };

  const down = (pt) => {
    let best = -1,
      bestD = 38;
    p.mirrors.forEach((m, i) => {
      const d = Math.hypot(pt.x - cx(m.x), pt.y - cy(m.y));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) return;
    rots[best] = rots[best] ? 0 : 1;
    tone(rots[best] ? 587.3 : 493.9, 0.12);
    finish([...rots]);
  };
  return {
    draw,
    down,
    hint() {
      const i = rots.findIndex((r, k) => r !== p.sample[k]);
      return i < 0 ? null : { tap: { x: cx(p.mirrors[i].x), y: cy(p.mirrors[i].y) } };
    },
  };
}

const GAMES = { ...LESSONS, lighthouse, firefly, shells, pipe, crystal };

// 👆：タッチは その場で はずみ、ひっぱる所は 矢印の道を 動いて見せる
function finger(c, at, t) {
  const hand = (x, y) => {
    c.font = '34px ' + EMOJI;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    c.fillText('👆', x + 8, y + 22);
  };
  c.save();
  c.strokeStyle = '#fff0a0';
  c.lineWidth = 4;
  if (at.tap) {
    const k = 0.5 + 0.5 * sin(t * 6);
    c.beginPath();
    c.arc(at.tap.x, at.tap.y, 24 + k * 8, 0, TAU);
    c.stroke();
    hand(at.tap.x, at.tap.y - k * 6);
  } else {
    const k = Math.min(1, ((t * 0.7) % 1) * 1.35),
      e = k * k * (3 - 2 * k);
    c.setLineDash([3, 10]);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(at.from.x, at.from.y);
    c.lineTo(at.to.x, at.to.y);
    c.stroke();
    hand(at.from.x + (at.to.x - at.from.x) * e, at.from.y + (at.to.y - at.from.y) * e);
  }
  c.restore();
}

export function mountPuzzle(sheet, s, p, { zone, sound, onSolve, onClose }) {
  sheet.replaceChildren();
  sheet.classList.add('puzzle-sheet');
  const make = (tag, cls, text, into) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    into.append(el);
    return el;
  };
  const head = make('div', 'pz-head', '', sheet);
  const badge = make('span', 'pz-animal', zone.animal, head);
  const info = make('div', 'pz-title', '', head);
  make('small', '', `${zone.icon} ${zone.name}　${s.k === 9 ? '✨ せいざ' : `パズル ${s.k - 3} / 5`}　${nameOf(s)}`, info);
  make('b', '', p.title, info);
  const bulb = make('button', 'x bulb', '💡', head);
  bulb.setAttribute('aria-label', 'ヒント');
  const shut = make('button', 'x', '×', head);
  shut.setAttribute('aria-label', 'とじる');
  shut.onclick = () => onClose();

  const cv = make('canvas', '', '', make('div', 'pz-stage', '', sheet));
  const W = 420,
    H = 300,
    d = Math.min(2, window.devicePixelRatio || 1) * 1.35;
  cv.width = W * d;
  cv.height = H * d;
  cv.style.cssText = 'touch-action:none;border-radius:18px;aspect-ratio:7/5';
  const note = make('p', 'pz-note', '', sheet);
  const controls = make('div', 'pz-controls', '', sheet);
  const ctx = cv.getContext('2d');
  ctx.setTransform(d, 0, 0, d, 0, 0);

  let gone = false,
    won = false,
    raf = 0,
    idle = performance.now(),
    lit = 0,
    wrong = 0,
    last = null;
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (!gone) fn();
    }, ms);
    timers.add(id);
  };
  const tone = (f, len) => {
    try {
      sound?.tone?.(f, len, 'sine', 0.14);
    } catch {}
  };
  const say = (text) => {
    note.textContent = text;
  };
  const touch = () => {
    idle = performance.now();
    lit = 0;
  };
  const shake = (text) => {
    wrong++;
    if (text) say(text);
    tone(190, 0.14);
    cv.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 220);
  };
  // 正しいときだけ終わる。ちがう答えは そのまま続けられる
  const finish = (answer) => {
    const a = [...answer];
    if (won || gone || !solved(s, a)) return;
    won = true;
    say('できた！');
    badge.classList.add('cheer');
    [523, 659, 784].forEach((f, i) => later(() => tone(f, 0.24), i * 100));
    later(() => onSolve(a), 1000);
  };
  const button = (text, run, gold) => {
    const el = make('button', gold ? 'gold' : '', text, controls);
    el.onclick = () => {
      if (won) return;
      touch();
      run();
    };
    return el;
  };
  const text = (str, x, y, size, color, align = 'center') => {
    ctx.font = `800 ${size}px system-ui`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  };
  const game = GAMES[p.type]({
    s,
    p,
    c: ctx,
    ctx,
    W,
    H,
    tone,
    say,
    shake,
    finish,
    later,
    touch,
    button,
    text,
    over: () => won || gone,
    bg(a, b) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    emoji(e, x, y, size) {
      ctx.font = `${size}px ${EMOJI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(e, x, y);
    },
    shape: (...a) => drawShape(ctx, ...a),
    whale: (...a) => drawWhale(ctx, ...a),
  });

  const point = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const on = (type, run) =>
    cv.addEventListener(type, (e) => {
      if (won || (type === 'pointermove' && !e.buttons)) return;
      touch();
      last = type === 'pointercancel' ? last : point(e);
      run(last, e);
    });
  on('pointerdown', (pt, e) => {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    game.down?.(pt);
  });
  on('pointermove', (pt) => game.move?.(pt));
  on('pointerup', (pt) => game.up?.(pt));
  on('pointercancel', (pt) => game.up?.(pt));
  bulb.onclick = () => {
    idle = performance.now();
    lit = idle + 5000;
  };

  const loop = (ms) => {
    if (gone) return;
    const t = ms / 1000;
    ctx.save();
    game.draw(t);
    ctx.restore();
    // こまっているときだけ教える（💡を押す・しばらく手が止まる・何度もまちがえる）
    const hint = !won && (ms < lit || ms - idle > (wrong > 3 ? 7000 : 16000)) ? game.hint() : null;
    if (hint && !hint.btn) finger(ctx, hint, t);
    for (const el of controls.children) el.classList.toggle('point', el === hint?.btn);
    if (won) {
      ctx.fillStyle = 'rgba(255,244,180,0.18)';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + t * 2;
        drawShape(ctx, 'star4', W / 2 + cos(a) * 130, H / 2 + sin(a) * 90, 13, '#fff6a8', '#ffffff', 1.4);
      }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  cv.hint = () => (won ? null : game.hint()); // 自動テストの入口（👆と同じもの）
  return {
    destroy() {
      gone = true;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      cv.width = cv.height = 0;
      sheet.classList.remove('puzzle-sheet');
    },
  };
}
