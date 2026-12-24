// アストラの ほしぞらじま：10エリアの絵本パズルUI（Canvas自前描画・タップ＆ドラッグ両対応・消音対応）
import { DIRS8, DIRS4, pipeMask, traceLighthouse, tracePipe, traceCrystal, solved } from './astra-world.js?v=2';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;

function playTone(sound, freq, dur = 0.25, type = 'sine', vol = 0.14) {
  try {
    sound?.tone?.(freq, dur, type, vol);
  } catch {}
}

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

function drawMoonCutout(c, kind, x, y, r, fill, stroke = '#fff4bf', lw = 2.2) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  if (kind === 'arc') {
    c.arc(0, 0, r, -PI * 0.65, PI * 0.65);
    c.quadraticCurveTo(-r * 0.15, 0, cos(-PI * 0.65) * r, sin(-PI * 0.65) * r);
    c.closePath();
  } else if (kind === 'zig') {
    c.moveTo(-r * 0.7, -r * 0.85);
    c.lineTo(r * 0.75, -r * 0.65);
    c.lineTo(r * 0.2, 0);
    c.lineTo(r * 0.78, r * 0.72);
    c.lineTo(-r * 0.7, r * 0.85);
    c.lineTo(-r * 0.2, 0);
    c.closePath();
  } else if (kind === 'wave') {
    c.moveTo(-r * 0.8, -r * 0.65);
    c.bezierCurveTo(-r * 0.2, -r * 1.15, r * 0.2, -r * 0.15, r * 0.8, -r * 0.65);
    c.lineTo(r * 0.8, r * 0.65);
    c.bezierCurveTo(r * 0.2, r * 0.15, -r * 0.2, r * 1.15, -r * 0.8, r * 0.65);
    c.closePath();
  } else if (kind === 'arch') {
    c.moveTo(-r * 0.82, r * 0.72);
    c.lineTo(-r * 0.82, -r * 0.1);
    c.arc(0, -r * 0.1, r * 0.82, PI, 0, false);
    c.lineTo(r * 0.82, r * 0.72);
    c.quadraticCurveTo(0, r * 0.25, -r * 0.82, r * 0.72);
    c.closePath();
  } else {
    // starCut: 5芒の切り欠き片
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5 - PI / 2;
      const d = i % 2 ? r * 0.48 : r * 0.96;
      i ? c.lineTo(cos(a) * d, sin(a) * d) : c.moveTo(cos(a) * d, sin(a) * d);
    }
    c.closePath();
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
  c.restore();
}

function drawHintRing(c, x, y, t, r = 24) {
  const pulse = 0.5 + 0.5 * sin(t * 5);
  c.save();
  c.strokeStyle = `rgba(255,235,148,${0.45 + 0.45 * pulse})`;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, r + pulse * 6, 0, TAU);
  c.stroke();
  c.font = '24px "Apple Color Emoji","Segoe UI Emoji",system-ui';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('👆', x + 12, y + 18 - pulse * 5);
  c.restore();
}

function drawMiniWhale(c, w, h, isShadow, t) {
  c.save();
  c.translate(w * 0.5, h * 0.44);
  const sc = Math.min(w / 460, h / 250);
  c.scale(sc, sc);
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

export function mountPuzzle(sheet, s, p, { zone, sound, onSolve, onClose }) {
  sheet.replaceChildren();
  sheet.classList.add('puzzle-sheet');

  const head = document.createElement('div');
  head.className = 'pz-head';
  const badge = document.createElement('span');
  badge.className = 'pz-animal';
  badge.textContent = zone.animal;
  const info = document.createElement('div');
  info.className = 'pz-title';
  const stepNum = s.k - 3;
  const sub = document.createElement('small');
  sub.textContent = `${zone.icon} ${zone.name}  ${stepNum} / 5${stepNum === 5 ? ' ✨' : ''}`;
  const mainTitle = document.createElement('b');
  mainTitle.textContent = p.title;
  info.append(sub, mainTitle);
  const closeBtn = document.createElement('button');
  closeBtn.className = 'x';
  closeBtn.textContent = '×';
  closeBtn.onclick = () => onClose();
  head.append(badge, info, closeBtn);
  sheet.append(head);

  const stageWrap = document.createElement('div');
  stageWrap.className = 'pz-stage';
  const cv = document.createElement('canvas');
  const W = 420;
  const H = 300;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  cv.style.width = '100%';
  cv.style.maxWidth = '420px';
  cv.style.aspectRatio = `${W} / ${H}`;
  cv.style.display = 'block';
  cv.style.margin = '0 auto';
  cv.style.touchAction = 'none';
  cv.style.borderRadius = '18px';
  stageWrap.append(cv);
  sheet.append(stageWrap);

  const controls = document.createElement('div');
  controls.className = 'pz-controls';
  sheet.append(controls);

  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let destroyed = false;
  let won = false;
  let rafId = 0;
  let timers = [];
  let idleSince = performance.now();
  let shakeAt = 0;

  const later = (fn, ms) => {
    const id = setTimeout(() => {
      if (!destroyed) fn();
    }, ms);
    timers.push(id);
    return id;
  };
  const touchNow = () => {
    idleSince = performance.now();
  };
  const triggerShake = () => {
    shakeAt = performance.now();
    playTone(sound, 190, 0.14, 'triangle', 0.08);
    cv.animate(
      [{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
      { duration: 220 },
    );
  };
  const finish = (answer) => {
    if (won || destroyed) return;
    if (!solved(s, answer)) return;
    won = true;
    badge.classList.add('cheer');
    playTone(sound, 523.3, 0.16, 'sine', 0.16);
    later(() => playTone(sound, 659.3, 0.18, 'sine', 0.16), 90);
    later(() => playTone(sound, 784, 0.3, 'sine', 0.18), 180);
    later(() => onSolve(answer), 420);
  };

  const toCanvas = (e) => {
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H,
    };
  };

  let drawFn = () => {};
  let needsContinuous = false;

  // --- 1. 灯台パズル（なぎさ・くもの にわ） ---
  if (p.type === 'lighthouse') {
    const dirs = p.lamps.map((l) => l.init);
    const padX = 30,
      padY = 24;
    const cw = (W - padX * 2) / p.w,
      ch = (H - padY * 2) / p.h;
    const cx = (gx) => padX + (gx + 0.5) * cw;
    const cy = (gy) => padY + (gy + 0.5) * ch;

    drawFn = (t, hintOn) => {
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
          ctx.font = 'bold 12px system-ui';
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
      if (hintOn && !won) {
        const idx = dirs.findIndex((d, i) => d !== p.sample[i]);
        if (idx >= 0) drawHintRing(ctx, cx(p.lamps[idx].x), cy(p.lamps[idx].y), t, 26);
      }
    };

    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
      let best = -1,
        bestD = 44;
      p.lamps.forEach((l, i) => {
        const d = Math.hypot(pt.x - cx(l.x), pt.y - cy(l.y));
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) return;
      dirs[best] = (dirs[best] + 1) % 8;
      playTone(sound, 330 + dirs[best] * 35, 0.1, 'sine', 0.1);
      if (solved(s, dirs)) finish([...dirs]);
    };
    needsContinuous = true;
  }

  // --- 2. 星のかけらをはめる（ほしの みずうみ・くもの にわ 5問目） ---
  else if (p.type === 'fit') {
    const placed = p.slots.map(() => -1);
    let selected = -1;
    let drag = null;
    const slotPos = (i) => ({ x: p.slots[i].x * W, y: p.slots[i].y * H * 0.84 + 8 });
    const trayPos = (i) => {
      const n = p.pieces.length;
      const gap = Math.min(64, (W - 50) / Math.max(1, n));
      const x0 = W / 2 - ((n - 1) * gap) / 2;
      return { x: x0 + i * gap, y: H - 40 };
    };
    const pieceUsed = (pi) => placed.includes(pi);

    drawFn = (t, hintOn) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#101d40');
      g.addColorStop(1, '#1e3a60');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      drawMiniWhale(ctx, W, H, p.whale === 'shadow', t);
      // 穴（スロット）
      p.slots.forEach((sl, i) => {
        const pos = slotPos(i);
        const filled = placed[i] >= 0;
        drawShape(
          ctx,
          sl.shape,
          pos.x,
          pos.y,
          19,
          filled ? '#ffdf78' : 'rgba(9,16,38,0.68)',
          filled ? '#fffbe0' : '#ffe39a99',
          filled ? 2.5 : 2,
        );
      });
      // トレイ背景
      ctx.fillStyle = 'rgba(10,18,40,0.68)';
      ctx.beginPath();
      ctx.roundRect(16, H - 72, W - 32, 62, 20);
      ctx.fill();
      p.pieces.forEach((sh, i) => {
        if (pieceUsed(i) || drag?.idx === i) return;
        const pos = trayPos(i);
        const isSel = selected === i;
        if (isSel) {
          ctx.fillStyle = 'rgba(255,232,140,0.28)';
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 26, 0, TAU);
          ctx.fill();
        }
        drawShape(ctx, sh, pos.x, pos.y, isSel ? 22 : 19, '#ffd76a', isSel ? '#ffffff' : '#fff4c2', isSel ? 3 : 2);
      });
      if (drag) {
        drawShape(ctx, p.pieces[drag.idx], drag.x, drag.y, 23, '#ffe484', '#ffffff', 3);
      }
      if (hintOn && !won) {
        const si = placed.findIndex((v) => v < 0);
        if (si >= 0) {
          const wantShape = p.slots[si].shape;
          const pi = p.pieces.findIndex((sh, i) => !pieceUsed(i) && sh === wantShape);
          if (selected === pi) {
            const pos = slotPos(si);
            drawHintRing(ctx, pos.x, pos.y, t, 22);
          } else if (pi >= 0) {
            const pos = trayPos(pi);
            drawHintRing(ctx, pos.x, pos.y, t, 22);
          }
        }
      }
    };

    const tryDrop = (pi, x, y) => {
      let best = -1,
        bestD = 38;
      p.slots.forEach((_, i) => {
        if (placed[i] >= 0) return;
        const pos = slotPos(i);
        const d = Math.hypot(x - pos.x, y - pos.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) return false;
      if (p.pieces[pi] === p.slots[best].shape) {
        placed[best] = pi;
        selected = -1;
        playTone(sound, 440 + best * 55, 0.16, 'sine', 0.14);
        if (solved(s, placed)) finish([...placed]);
        return true;
      }
      triggerShake();
      return false;
    };

    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
      // まずトレイのかけらに当たったか
      for (let i = 0; i < p.pieces.length; i++) {
        if (pieceUsed(i)) continue;
        const pos = trayPos(i);
        if (Math.hypot(pt.x - pos.x, pt.y - pos.y) < 30) {
          selected = i;
          drag = { idx: i, x: pt.x, y: pt.y, sx: pt.x, sy: pt.y, moved: false };
          cv.setPointerCapture?.(e.pointerId);
          playTone(sound, 380, 0.08, 'sine', 0.08);
          return;
        }
      }
      // 選択中ならスロットタップではめる
      if (selected >= 0) {
        tryDrop(selected, pt.x, pt.y);
      }
    };
    cv.onpointermove = (e) => {
      if (!drag) return;
      const pt = toCanvas(e);
      // ゆっくり動かしても引っぱったとわかるよう、押した場所からの距離で見る
      if (Math.hypot(pt.x - drag.sx, pt.y - drag.sy) > 6) drag.moved = true;
      drag.x = pt.x;
      drag.y = pt.y;
    };
    cv.onpointerup = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      const pt = toCanvas(e);
      if (d.moved) tryDrop(d.idx, pt.x, pt.y);
    };
    needsContinuous = true;
  }

  // --- 3. ほたるの光る順（ひかりの もり・くもの にわ） ---
  else if (p.type === 'firefly') {
    let input = [];
    let showing = false;
    let litTree = -1;
    let demoAt = 0;
    const tones = [330, 392, 440, 523.3, 587.3];
    const treePos = (i) => {
      const gap = (W - 76) / Math.max(1, p.trees - 1);
      return { x: 38 + i * gap, y: 185 + (i % 2 ? 18 : -8) };
    };

    const replayBtn = document.createElement('button');
    replayBtn.textContent = '✨ もういちど みる';
    controls.append(replayBtn);

    const playDemo = () => {
      if (won || destroyed) return;
      showing = true;
      input = [];
      litTree = -1;
      demoAt = performance.now();
      p.seq.forEach((ti, step) => {
        later(() => {
          litTree = ti;
          playTone(sound, tones[ti % tones.length], 0.3, 'sine', 0.14);
        }, 260 + step * 680);
        later(() => {
          if (litTree === ti) litTree = -1;
        }, 260 + step * 680 + 440);
      });
      later(() => {
        showing = false;
        litTree = -1;
        touchNow();
      }, 260 + p.seq.length * 680 + 180);
    };
    replayBtn.onclick = () => {
      if (!showing) playDemo();
    };
    later(playDemo, 260);

    drawFn = (t, hintOn) => {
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
      if (!showing && hintOn && !won) {
        const nextTree = p.seq[input.length];
        if (nextTree !== undefined) {
          const pos = treePos(nextTree);
          drawHintRing(ctx, pos.x, pos.y - 24, t, 28);
        }
      }
    };

    cv.onpointerdown = (e) => {
      if (won || showing) return;
      touchNow();
      const pt = toCanvas(e);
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
        playTone(sound, tones[best % tones.length], 0.22, 'sine', 0.14);
        input.push(best);
        if (input.length === p.seq.length) finish([...input]);
      } else {
        input = [];
        triggerShake();
      }
    };
    needsContinuous = true;
  }

  // --- 4. きのこを大きさ順に並べる（きのこの たに） ---
  else if (p.type === 'sort') {
    const order = p.sizes.map((_, i) => i);
    let selected = -1;
    let drag = null;
    const n = order.length;
    const slotX = (posIdx) => {
      const gap = (W - 60) / Math.max(1, n);
      return 30 + (posIdx + 0.5) * gap;
    };
    const baseY = H - 52;

    const drawMushroom = (x, y, sz, sel, idx) => {
      const h = sz * 1.95;
      const capW = 18 + sz * 0.26;
      const capH = 14 + sz * 0.22;
      ctx.save();
      ctx.translate(x, y);
      if (sel) {
        ctx.fillStyle = 'rgba(255,232,140,0.22)';
        ctx.beginPath();
        ctx.ellipse(0, -h * 0.5, capW + 10, h * 0.62, 0, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#f8ebc2';
      ctx.strokeStyle = '#6c5145';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-capW * 0.34, -h + capH * 0.5, capW * 0.68, h - capH * 0.5, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = idx % 2 ? '#e06b74' : '#e59d52';
      ctx.strokeStyle = sel ? '#ffffff' : '#ffe9b8';
      ctx.lineWidth = sel ? 3 : 2;
      ctx.beginPath();
      ctx.ellipse(0, -h + capH * 0.65, capW, capH, 0, PI, TAU);
      ctx.quadraticCurveTo(0, -h + capH * 1.05, -capW, -h + capH * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff5d4';
      for (const ox of [-0.42, 0, 0.42]) {
        ctx.beginPath();
        ctx.arc(capW * ox, -h + capH * (0.28 + ox * ox * 0.5), 3.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    };

    drawFn = (t, hintOn) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1a183b');
      g.addColorStop(1, '#362b56');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // 地面と「小 → 大」ガイド矢印
      ctx.fillStyle = '#241e44';
      ctx.fillRect(0, baseY, W, H - baseY);
      ctx.strokeStyle = '#ffe39a66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, H - 22);
      ctx.lineTo(W - 40, H - 22);
      ctx.lineTo(W - 50, H - 28);
      ctx.moveTo(W - 40, H - 22);
      ctx.lineTo(W - 50, H - 16);
      ctx.stroke();
      ctx.fillStyle = '#ffe8a8';
      ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('ちいさい', 36, H - 29);
      ctx.textAlign = 'right';
      ctx.fillText('おおきい', W - 36, H - 29);

      order.forEach((id, pos) => {
        if (drag?.pos === pos) return;
        drawMushroom(slotX(pos), baseY, p.sizes[id], selected === pos, id);
      });
      if (drag) drawMushroom(drag.x, baseY - 12, p.sizes[order[drag.pos]], true, order[drag.pos]);

      if (hintOn && !won) {
        const bad = order.findIndex((id, i) => id !== p.sample[i]);
        if (bad >= 0) {
          const targetPos = selected === bad ? order.indexOf(p.sample[bad]) : bad;
          drawHintRing(ctx, slotX(targetPos), baseY - 45, t, 24);
        }
      }
    };

    const swap = (a, b) => {
      if (a === b || a < 0 || b < 0) return;
      [order[a], order[b]] = [order[b], order[a]];
      selected = -1;
      playTone(sound, 360 + b * 40, 0.12, 'sine', 0.12);
      if (solved(s, order)) finish([...order]);
    };

    const hitPos = (x) => {
      let best = 0,
        bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(x - slotX(i));
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    };

    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
      const pos = hitPos(pt.x);
      drag = { pos, x: pt.x, moved: false };
      cv.setPointerCapture?.(e.pointerId);
    };
    cv.onpointermove = (e) => {
      if (!drag) return;
      const pt = toCanvas(e);
      if (Math.abs(pt.x - slotX(drag.pos)) > 14) drag.moved = true;
      drag.x = pt.x;
    };
    cv.onpointerup = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      const pt = toCanvas(e);
      const target = hitPos(pt.x);
      if (d.moved && target !== d.pos) {
        swap(d.pos, target);
      } else if (selected < 0) {
        selected = d.pos;
        playTone(sound, 330, 0.08, 'sine', 0.08);
      } else if (selected === d.pos) {
        selected = -1;
      } else {
        swap(selected, d.pos);
      }
    };
    needsContinuous = true;
  }

  // --- 5. 同じ音の貝を2つ見つける（かいがらの いりえ・消音でも完全対応） ---
  else if (p.type === 'shells') {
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

    drawFn = (t, hintOn) => {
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

      if (hintOn && !won && !locking) {
        let targetIdx = -1;
        if (open.length === 1) {
          const g0 = p.groups[open[0]];
          targetIdx = p.groups.findIndex((g, i) => i !== open[0] && !matchedSet.has(i) && g === g0);
        }
        if (targetIdx < 0) {
          for (let i = 0; i < p.groups.length; i++) {
            if (matchedSet.has(i)) continue;
            if (p.groups.some((g, j) => j !== i && !matchedSet.has(j) && g === p.groups[i])) {
              targetIdx = i;
              break;
            }
          }
        }
        if (targetIdx >= 0) {
          const pos = shellPos(targetIdx);
          drawHintRing(ctx, pos.x, pos.y, t, 30);
        }
      }
    };

    cv.onpointerdown = (e) => {
      if (won || locking) return;
      touchNow();
      const pt = toCanvas(e);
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
      playTone(sound, freqs[p.groups[hit] % freqs.length], 0.34, 'sine', 0.16);
      if (open.length === 2) {
        const [a, b] = open;
        if (p.groups[a] === p.groups[b]) {
          matchedSet.add(a);
          matchedSet.add(b);
          matched.push(a, b);
          open = [];
          later(() => playTone(sound, freqs[p.groups[a] % freqs.length] * 1.25, 0.25, 'sine', 0.14), 100);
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
    needsContinuous = true;
  }

  // --- 6. 石を回して水の道をつなぐ（にじの たき・くもの にわ） ---
  else if (p.type === 'pipe') {
    const rots = p.cells.map((c) => c.init);
    const cellSize = Math.min(78, Math.floor((W - 110) / p.w), Math.floor((H - 56) / p.h));
    const ox = (W - cellSize * p.w) / 2;
    const oy = (H - cellSize * p.h) / 2;
    const cx = (gx) => ox + (gx + 0.5) * cellSize;
    const cy = (gy) => oy + (gy + 0.5) * cellSize;

    drawFn = (t, hintOn) => {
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
      drawPort(p.src, '#7deeff', 'IN');
      drawPort(p.dst, res.ok ? '#ffe585' : '#6f89b0', '★');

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

      if (hintOn && !won) {
        const idx = rots.findIndex((r, i) => !p.cells[i].lock && r !== p.sample[i]);
        if (idx >= 0) drawHintRing(ctx, cx(idx % p.w), cy(Math.floor(idx / p.w)), t, cellSize * 0.36);
      }
    };

    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
      const gx = Math.floor((pt.x - ox) / cellSize);
      const gy = Math.floor((pt.y - oy) / cellSize);
      if (gx < 0 || gx >= p.w || gy < 0 || gy >= p.h) return;
      const idx = gy * p.w + gx;
      if (p.cells[idx].lock) {
        triggerShake();
        return;
      }
      rots[idx] = (rots[idx] + 1) % 4;
      playTone(sound, 300 + rots[idx] * 45, 0.1, 'triangle', 0.1);
      if (solved(s, rots)) finish([...rots]);
    };
    needsContinuous = true;
  }

  // --- 7. 月の欠けに合うかけらを入れる（つきの やま） ---
  else if (p.type === 'moon') {
    const placed = p.slots.map(() => -1);
    let selected = -1;
    let drag = null;
    const moonX = W * 0.5,
      moonY = 112,
      moonR = 76;
    const slotPos = (i) =>
      p.slots.length === 1
        ? { x: moonX + 18, y: moonY }
        : { x: moonX + (i === 0 ? -30 : 32), y: moonY + (i === 0 ? -8 : 10) };
    const trayPos = (i) => {
      const n = p.pieces.length;
      const gap = Math.min(82, (W - 60) / Math.max(1, n));
      return { x: W / 2 - ((n - 1) * gap) / 2 + i * gap, y: H - 46 };
    };
    const pieceUsed = (pi) => placed.includes(pi);

    drawFn = (t, hintOn) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#101536');
      g.addColorStop(1, '#262d59');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // 満月のベース
      ctx.fillStyle = 'rgba(255,226,148,0.18)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR + 18, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffe9a6';
      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, TAU);
      ctx.fill();
      ctx.stroke();

      p.slots.forEach((kind, i) => {
        const pos = slotPos(i);
        const ok = placed[i] >= 0;
        drawMoonCutout(ctx, kind, pos.x, pos.y, 26, ok ? '#fff5c4' : '#181e43', ok ? '#ffd562' : '#ffea9c', 2.4);
      });

      ctx.fillStyle = 'rgba(10,16,40,0.65)';
      ctx.beginPath();
      ctx.roundRect(18, H - 80, W - 36, 68, 20);
      ctx.fill();

      p.pieces.forEach((kind, i) => {
        if (pieceUsed(i) || drag?.idx === i) return;
        const pos = trayPos(i);
        const isSel = selected === i;
        drawMoonCutout(ctx, kind, pos.x, pos.y, isSel ? 26 : 23, '#ffe48e', isSel ? '#ffffff' : '#fff4c2', isSel ? 3 : 2);
      });
      if (drag) drawMoonCutout(ctx, p.pieces[drag.idx], drag.x, drag.y, 26, '#ffec9e', '#ffffff', 3);

      if (hintOn && !won) {
        const si = placed.findIndex((v) => v < 0);
        if (si >= 0) {
          const pi = p.pieces.findIndex((k, i) => !pieceUsed(i) && k === p.slots[si]);
          const pos = selected === pi ? slotPos(si) : trayPos(pi);
          drawHintRing(ctx, pos.x, pos.y, t, 26);
        }
      }
    };

    const tryDrop = (pi, x, y) => {
      let best = -1,
        bestD = 42;
      p.slots.forEach((_, i) => {
        if (placed[i] >= 0) return;
        const pos = slotPos(i);
        const d = Math.hypot(x - pos.x, y - pos.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) return false;
      if (p.pieces[pi] === p.slots[best]) {
        placed[best] = pi;
        selected = -1;
        playTone(sound, 480 + best * 70, 0.18, 'sine', 0.14);
        if (solved(s, placed)) finish([...placed]);
        return true;
      }
      triggerShake();
      return false;
    };

    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
      for (let i = 0; i < p.pieces.length; i++) {
        if (pieceUsed(i)) continue;
        const pos = trayPos(i);
        if (Math.hypot(pt.x - pos.x, pt.y - pos.y) < 34) {
          selected = i;
          drag = { idx: i, x: pt.x, y: pt.y, sx: pt.x, sy: pt.y, moved: false };
          cv.setPointerCapture?.(e.pointerId);
          playTone(sound, 390, 0.08, 'sine', 0.08);
          return;
        }
      }
      if (selected >= 0) tryDrop(selected, pt.x, pt.y);
    };
    cv.onpointermove = (e) => {
      if (!drag) return;
      const pt = toCanvas(e);
      // ゆっくり動かしても引っぱったとわかるよう、押した場所からの距離で見る
      if (Math.hypot(pt.x - drag.sx, pt.y - drag.sy) > 6) drag.moved = true;
      drag.x = pt.x;
      drag.y = pt.y;
    };
    cv.onpointerup = (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      const pt = toCanvas(e);
      if (d.moved) tryDrop(d.idx, pt.x, pt.y);
    };
    needsContinuous = true;
  }

  // --- 8. 見本と同じ星座をつなぐ（てんもんだい） ---
  else if (p.type === 'constellation') {
    let edges = [];
    let active = -1;
    let pointer = null;
    const norm = (u, v) => (u < v ? `${u}-${v}` : `${v}-${u}`);
    const refBox = { x: 16, y: 12, w: 124, h: 86 };
    const playBox = { x: 24, y: 102, w: W - 48, h: H - 114 };
    const ptIn = (box, [nx, ny]) => ({ x: box.x + nx * box.w, y: box.y + ny * box.h });

    const clearBtn = document.createElement('button');
    clearBtn.textContent = '↺ やりなおす';
    clearBtn.onclick = () => {
      if (won) return;
      edges = [];
      active = -1;
      touchNow();
    };
    controls.append(clearBtn);

    drawFn = (t, hintOn) => {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a1233');
      g.addColorStop(1, '#1d275a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // 左上に「みほん」小窓
      ctx.fillStyle = 'rgba(13,22,55,0.88)';
      ctx.strokeStyle = '#ffe39a88';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(refBox.x, refBox.y, refBox.w, refBox.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe6a3';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('みほん', refBox.x + 8, refBox.y + 14);
      ctx.strokeStyle = '#ffe58f';
      ctx.lineWidth = 2;
      for (const [u, v] of p.edges) {
        const a = ptIn(refBox, p.pts[u]),
          b = ptIn(refBox, p.pts[v]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (const pt of p.pts) {
        const q = ptIn(refBox, pt);
        ctx.fillStyle = '#fff5bd';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.2, 0, TAU);
        ctx.fill();
      }

      // プレイヤーが引いた線
      ctx.strokeStyle = '#ffe994';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const [u, v] of edges) {
        const a = ptIn(playBox, p.pts[u]),
          b = ptIn(playBox, p.pts[v]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (active >= 0 && pointer) {
        const a = ptIn(playBox, p.pts[active]);
        ctx.strokeStyle = '#ffe99488';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
      }
      p.pts.forEach((pt, i) => {
        const q = ptIn(playBox, pt);
        const sel = active === i;
        drawShape(ctx, 'star4', q.x, q.y, sel ? 16 : 12, sel ? '#ffffff' : '#ffea94', '#fffbd0', 1.6);
      });

      if (hintOn && !won) {
        const have = new Set(edges.map(([u, v]) => norm(u, v)));
        const missing = p.edges.find(([u, v]) => !have.has(norm(u, v)));
        if (missing) {
          const targetIdx = active === missing[0] ? missing[1] : missing[0];
          const q = ptIn(playBox, p.pts[targetIdx]);
          drawHintRing(ctx, q.x, q.y, t, 20);
        }
      }
    };

    const hitStar = (x, y) => {
      let best = -1,
        bestD = 28;
      p.pts.forEach((pt, i) => {
        const q = ptIn(playBox, pt);
        const d = Math.hypot(x - q.x, y - q.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      return best;
    };

    // みほんに ない線は引かない（余分な線が残ると、どこが違うのかわからなくなる）
    const wanted = new Set(p.edges.map(([u, v]) => norm(u, v)));
    const addEdge = (u, v) => {
      const key = norm(u, v);
      if (!wanted.has(key)) {
        triggerShake();
        return false;
      }
      if (edges.some(([a, b]) => norm(a, b) === key)) return true;
      edges.push([u, v]);
      playTone(sound, 440 + edges.length * 45, 0.14, 'sine', 0.12);
      const flat = edges.flat();
      if (solved(s, flat)) finish(flat);
      return true;
    };

    let dragStart = -1,
      refused = -1;
    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
      const i = hitStar(pt.x, pt.y);
      if (i < 0) {
        active = -1;
        return;
      }
      if (active >= 0 && active !== i) {
        addEdge(active, i);
        active = i;
      } else {
        active = i;
        playTone(sound, 392, 0.08, 'sine', 0.08);
      }
      dragStart = i;
      refused = -1;
      pointer = pt;
      cv.setPointerCapture?.(e.pointerId);
    };
    cv.onpointermove = (e) => {
      if (dragStart < 0) return;
      const pt = toCanvas(e);
      pointer = pt;
      const i = hitStar(pt.x, pt.y);
      if (i < 0) refused = -1;
      else if (i !== active && i !== refused && !won) {
        if (addEdge(active, i)) active = i;
        else refused = i;
      }
    };
    cv.onpointerup = () => {
      dragStart = -1;
      pointer = null;
    };
    needsContinuous = true;
  }

  // --- 9. 水晶を回して光を星へ届ける（すいしょう どうくつ・くもの にわ） ---
  else if (p.type === 'crystal') {
    const rots = p.mirrors.map((m) => m.init);
    const cellSize = Math.min(68, Math.floor((W - 44) / p.w), Math.floor((H - 36) / p.h));
    const ox = (W - cellSize * p.w) / 2;
    const oy = (H - cellSize * p.h) / 2;
    const cx = (gx) => ox + (gx + 0.5) * cellSize;
    const cy = (gy) => oy + (gy + 0.5) * cellSize;

    drawFn = (t, hintOn) => {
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

      if (hintOn && !won) {
        const idx = rots.findIndex((r, i) => r !== p.sample[i]);
        if (idx >= 0) drawHintRing(ctx, cx(p.mirrors[idx].x), cy(p.mirrors[idx].y), t, 26);
      }
    };

    cv.onpointerdown = (e) => {
      if (won) return;
      touchNow();
      const pt = toCanvas(e);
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
      playTone(sound, rots[best] ? 587.3 : 493.9, 0.12, 'sine', 0.12);
      if (solved(s, rots)) finish([...rots]);
    };
    needsContinuous = true;
  }

  // アニメーションループ（パズルが開いている間だけ動作・閉じたら即停止）
  const loop = (ms) => {
    if (destroyed) return;
    const t = ms / 1000;
    const hintOn = ms - idleSince > 3400;
    drawFn(t, hintOn);
    if (won) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,244,180,0.22)';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + t * 2;
        drawShape(ctx, 'star4', W / 2 + cos(a) * 95, H / 2 + sin(a) * 65, 11, '#fff6a8', '#ffffff', 1.4);
      }
      ctx.restore();
    }
    if (needsContinuous) rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      timers.forEach(clearTimeout);
      timers = [];
      sheet.classList.remove('puzzle-sheet');
    },
  };
}
