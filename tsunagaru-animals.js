// つながる がめん: じぶんで かいた どうぶつ（えもじは つかわない）
//   drawAnimal(ctx, ばんごう, x, y, おおきさ, うれしい?) … (x, y) が かおの まんなか
//   0 うさぎ 1 くま 2 ひよこ 3 いぬ 4 ねこ 5 パンダ 6 かえる 7 きつね 8 ペンギン 9 ぶた 10 ライオン 11 コアラ / 12 うし 13 ひつじ 14 にわとり（はらっぱに いる ぜんしん）
const drawAnimal = (() => {
  const BASE = 180, cache = new Map(), INK = '#3b2f36';
  function paint(c, k, happy) { // かおの はんけい が 1 の おおきさで かく
    const line = 0.075;
    const shape = (fill, edge, fn) => { c.beginPath(); fn(); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = line; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
    const el = (x, y, a, b, fill, edge, rot = 0) => shape(fill, edge, () => c.ellipse(x, y, a, b, rot, 0, 7));
    const two = (fn) => { fn(-1); fn(1); };
    const stroke = (col, w, fn) => { c.beginPath(); fn(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    const eyes = (dx = 0.38, y = -0.02, r = 0.125) => two(s => {
      if (happy) stroke(INK, 0.085, () => c.arc(s * dx, y + 0.06, r * 1.15, Math.PI * 1.08, Math.PI * 1.92));
      else { el(s * dx, y, r, r * 1.18, INK); el(s * dx + 0.04, y - 0.055, r * 0.36, r * 0.36, '#fff'); }
    });
    const cheeks = (col = 'rgba(255,120,140,.5)', dx = 0.62, y = 0.27) => two(s => el(s * dx, y, 0.15, 0.1, col));
    const mouth = (y = 0.36, w = 0.13) => { if (happy) shape('#d9455f', INK, () => { c.moveTo(-w * 1.25, y); c.quadraticCurveTo(0, y + 0.42, w * 1.25, y); c.closePath(); }); else stroke(INK, 0.06, () => { c.moveTo(-w * 1.5, y); c.quadraticCurveTo(-w * 0.75, y + 0.12, 0, y); c.quadraticCurveTo(w * 0.75, y + 0.12, w * 1.5, y); }); };
    const nose = (y = 0.23, col = INK, a = 0.12, b = 0.085) => el(0, y, a, b, col);
    const head = (fill, edge, a = 1, b = 0.88) => el(0, 0.05, a, b, fill, edge);
    if (k === 0) { // うさぎ
      two(s => { el(s * 0.4, -1.12, 0.24, 0.62, '#fff', '#d3c3cf', s * 0.14); el(s * 0.41, -1.08, 0.11, 0.42, '#ffb9cc', null, s * 0.14); });
      head('#fff', '#d3c3cf', 0.94, 0.84); eyes(); cheeks(); nose(0.22, '#ff8fa8', 0.09, 0.065); mouth(0.31, 0.1); if (!happy) shape('#fff', '#d3c3cf', () => c.rect(-0.07, 0.4, 0.14, 0.13));
    } else if (k === 1) { // くま
      two(s => { el(s * 0.7, -0.66, 0.3, 0.3, '#a9713f', '#7d4f28'); el(s * 0.7, -0.64, 0.15, 0.15, '#e5b98a'); });
      head('#b97e49', '#7d4f28'); el(0, 0.36, 0.42, 0.32, '#f0d2a8'); eyes(0.42, -0.06); nose(0.22, INK, 0.15, 0.1); mouth(0.38, 0.11); cheeks('rgba(255,110,110,.4)', 0.7, 0.24);
    } else if (k === 2) { // ひよこ
      stroke('#e0a010', 0.1, () => { c.moveTo(0, -0.8); c.quadraticCurveTo(-0.05, -1.1, -0.26, -1.14); c.moveTo(0, -0.8); c.quadraticCurveTo(0.04, -1.16, 0.24, -1.2); });
      two(s => el(s * 0.95, 0.3, 0.2, 0.32, '#ffd447', '#e0a010', s * -0.5)); head('#ffe066', '#e0a010', 0.96, 0.92); eyes(0.4, -0.08); cheeks('rgba(255,120,80,.5)', 0.64, 0.18);
      if (happy) { shape('#ff9a2e', '#cf6d10', () => { c.moveTo(-0.24, 0.12); c.lineTo(0, -0.04); c.lineTo(0.24, 0.12); c.closePath(); }); shape('#d9455f', '#cf6d10', () => { c.moveTo(-0.2, 0.16); c.quadraticCurveTo(0, 0.56, 0.2, 0.16); c.closePath(); }); }
      else shape('#ff9a2e', '#cf6d10', () => { c.moveTo(-0.22, 0.14); c.quadraticCurveTo(0, -0.08, 0.22, 0.14); c.quadraticCurveTo(0, 0.38, -0.22, 0.14); });
    } else if (k === 3) { // いぬ
      head('#fdf3e3', '#b98d5e', 0.92, 0.86); c.save(); c.beginPath(); c.ellipse(0, 0.05, 0.89, 0.83, 0, 0, 7); c.clip(); el(0.5, -0.2, 0.46, 0.5, '#d59a5c'); c.restore();
      two(s => el(s * 0.86, -0.12, 0.26, 0.56, '#a8693a', '#7a4722', s * -0.24)); eyes(0.36, -0.05); nose(0.2, INK, 0.16, 0.11); mouth(0.35, 0.12); if (!happy) el(0, 0.54, 0.1, 0.13, '#ff7f96', '#cf4c66'); cheeks();
    } else if (k === 4) { // ねこ
      two(s => { shape('#ffab4a', '#c9721b', () => { c.moveTo(s * 0.9, -0.2); c.lineTo(s * 0.84, -1.12); c.quadraticCurveTo(s * 0.4, -0.95, s * 0.2, -0.72); c.closePath(); }); shape('#ffd2dc', null, () => { c.moveTo(s * 0.74, -0.5); c.lineTo(s * 0.73, -0.9); c.lineTo(s * 0.46, -0.7); c.closePath(); }); });
      head('#ffb75c', '#c9721b', 0.98, 0.84); stroke('#d97f22', 0.1, () => { for (const x of [-0.2, 0, 0.2]) { c.moveTo(x, -0.7); c.lineTo(x * 0.85, -0.46); } }); el(0, 0.38, 0.36, 0.24, '#fff1dc'); eyes(0.42); nose(0.24, '#f0607c', 0.09, 0.065); mouth(0.32, 0.11);
      stroke('#a65c14', 0.045, () => { for (const s of [-1, 1]) { c.moveTo(s * 0.66, 0.3); c.lineTo(s * 1.16, 0.2); c.moveTo(s * 0.66, 0.42); c.lineTo(s * 1.14, 0.48); } });
    } else if (k === 5) { // パンダ
      two(s => el(s * 0.72, -0.64, 0.3, 0.3, '#3d3a44', '#25232b')); head('#fff', '#8d8a96'); two(s => el(s * 0.42, 0, 0.23, 0.3, '#3d3a44', null, s * 0.5));
      two(s => { if (happy) stroke('#fff', 0.08, () => c.arc(s * 0.4, 0.05, 0.13, Math.PI * 1.08, Math.PI * 1.92)); else { el(s * 0.39, -0.02, 0.11, 0.12, '#fff'); el(s * 0.38, 0, 0.065, 0.075, INK); } }); nose(0.27); mouth(0.37, 0.1); cheeks('rgba(255,130,150,.5)', 0.68, 0.36);
    } else if (k === 6) { // かえる
      two(s => el(s * 0.5, -0.66, 0.33, 0.33, '#7ccb4b', '#4a8f28')); head('#8bd957', '#4a8f28', 1.02, 0.8); two(s => el(s * 0.5, -0.62, 0.26, 0.26, '#8bd957'));
      two(s => { el(s * 0.5, -0.66, 0.22, 0.22, '#fff'); if (happy) stroke(INK, 0.08, () => c.arc(s * 0.5, -0.6, 0.12, Math.PI * 1.08, Math.PI * 1.92)); else { el(s * 0.48, -0.64, 0.12, 0.13, INK); el(s * 0.48 + 0.04, -0.7, 0.04, 0.04, '#fff'); } });
      el(0, 0.44, 0.6, 0.3, '#d5f2b0'); two(s => el(s * 0.09, 0.02, 0.03, 0.03, '#4a8f28')); if (happy) shape('#d9455f', INK, () => { c.moveTo(-0.5, 0.24); c.quadraticCurveTo(0, 0.85, 0.5, 0.24); c.closePath(); }); else stroke(INK, 0.07, () => { c.moveTo(-0.52, 0.22); c.quadraticCurveTo(0, 0.56, 0.52, 0.22); }); cheeks('rgba(255,130,120,.55)', 0.74, 0.22);
    } else if (k === 7) { // きつね
      two(s => { shape('#f0763a', '#b04c18', () => { c.moveTo(s * 0.95, -0.1); c.lineTo(s * 0.88, -1.22); c.quadraticCurveTo(s * 0.45, -1, s * 0.18, -0.68); c.closePath(); }); shape('#5a3426', null, () => { c.moveTo(s * 0.83, -0.68); c.lineTo(s * 0.83, -1.1); c.lineTo(s * 0.54, -0.86); c.closePath(); }); });
      shape('#ff8a4a', '#b04c18', () => { c.moveTo(-1.04, 0); c.quadraticCurveTo(-0.9, -0.84, 0, -0.82); c.quadraticCurveTo(0.9, -0.84, 1.04, 0); c.quadraticCurveTo(0.72, 0.72, 0, 0.92); c.quadraticCurveTo(-0.72, 0.72, -1.04, 0); });
      two(s => shape('#fff6ea', null, () => { c.moveTo(s * 0.98, 0.04); c.quadraticCurveTo(s * 0.4, 0.05, 0, 0.42); c.lineTo(0, 0.88); c.quadraticCurveTo(s * 0.68, 0.68, s * 0.98, 0.04); })); eyes(0.4, -0.08); nose(0.4, INK, 0.13, 0.095); if (happy) mouth(0.52, 0.09);
    } else if (k === 8) { // ペンギン
      head('#3f5f96', '#263d68', 0.98, 0.92); two(s => el(s * 0.33, 0.06, 0.44, 0.5, '#fff')); el(0, 0.42, 0.62, 0.42, '#fff'); eyes(0.36, -0.02); cheeks('rgba(255,130,150,.55)', 0.56, 0.28);
      shape('#ffb02e', '#d1790a', () => { c.moveTo(-0.2, 0.18); c.quadraticCurveTo(0, 0.02, 0.2, 0.18); c.quadraticCurveTo(0, happy ? 0.58 : 0.4, -0.2, 0.18); }); stroke('#263d68', 0.09, () => { c.moveTo(0, -0.86); c.lineTo(-0.1, -1.06); c.moveTo(0, -0.86); c.lineTo(0.12, -1.04); });
    } else if (k === 9) { // ぶた
      two(s => shape('#ff9db5', '#cf6480', () => { c.moveTo(s * 0.9, -0.36); c.quadraticCurveTo(s * 1.08, -1, s * 0.74, -0.98); c.quadraticCurveTo(s * 0.4, -0.92, s * 0.32, -0.66); c.closePath(); })); head('#ffbccb', '#cf6480'); eyes(0.46, -0.08); el(0, 0.24, 0.32, 0.23, '#ff93ae', '#cf6480'); two(s => el(s * 0.11, 0.24, 0.05, 0.085, '#a8405c')); mouth(0.55, 0.1); cheeks('rgba(255,90,120,.4)', 0.72, 0.22);
    } else if (k === 10) { // ライオン
      for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2; el(Math.cos(a) * 0.86, 0.02 + Math.sin(a) * 0.82, 0.34, 0.34, '#c2662a', '#8f4315'); } el(0, 0.04, 0.95, 0.92, '#c2662a');
      two(s => { el(s * 0.56, -0.56, 0.2, 0.2, '#f5bb52', '#b9781d'); }); el(0, 0.08, 0.76, 0.7, '#ffcf6b', '#b9781d'); el(0, 0.38, 0.32, 0.22, '#fff0cf'); eyes(0.33, 0, 0.11); nose(0.24, '#8a4a2a', 0.12, 0.08); mouth(0.36, 0.1); cheeks('rgba(255,110,90,.45)', 0.54, 0.26);
    } else if (k === 11) { // コアラ
      two(s => { el(s * 0.88, -0.38, 0.42, 0.42, '#9aa5b8', '#6b7488'); el(s * 0.88, -0.34, 0.26, 0.26, '#f3d3dc'); }); head('#aeb8c9', '#6b7488', 0.92, 0.86); eyes(0.42, -0.02); el(0, 0.16, 0.17, 0.27, '#4a4654'); el(-0.05, 0.04, 0.05, 0.07, 'rgba(255,255,255,.45)'); mouth(0.5, 0.1); cheeks('rgba(255,130,150,.45)', 0.62, 0.3);
    } else { // はらっぱの どうぶつ（よこむき）
      const legs = (col, xs, y) => { for (const x of xs) shape(col, null, () => c.roundRect(x - 0.08, y, 0.16, 0.4, 0.06)); };
      if (k === 12) { legs('#d9c9bd', [-0.62, -0.32, 0.28, 0.58], 0.42); el(0, 0.12, 0.88, 0.5, '#fff', '#8a7a76'); c.save(); c.beginPath(); c.ellipse(0, 0.12, 0.84, 0.46, 0, 0, 7); c.clip(); el(-0.4, -0.1, 0.3, 0.25, '#4a3f42'); el(0.25, 0.32, 0.28, 0.2, '#4a3f42'); c.restore(); stroke('#8a7a76', 0.07, () => { c.moveTo(-0.84, 0); c.quadraticCurveTo(-1.1, 0.1, -1.02, 0.42); }); two(s => el(0.78 + s * 0.38, -0.44, 0.18, 0.1, '#4a3f42', null, s * 0.3)); two(s => el(0.78 + s * 0.2, -0.7, 0.07, 0.14, '#f2e2c0')); el(0.78, -0.3, 0.36, 0.38, '#fff', '#8a7a76'); el(0.78, -0.1, 0.32, 0.2, '#ffb9c6', '#c9808f'); two(s => { el(0.78 + s * 0.15, -0.4, 0.055, 0.075, INK); el(0.78 + s * 0.11, -0.1, 0.035, 0.05, '#a8405c'); }); }
      else if (k === 13) { legs('#5b5058', [-0.4, -0.14, 0.2, 0.46], 0.42); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; el(Math.cos(a) * 0.58, 0.08 + Math.sin(a) * 0.34, 0.27, 0.27, '#fffaf0', '#c9bca8'); } el(0, 0.08, 0.66, 0.42, '#fffaf0'); two(s => el(0.72 + s * 0.3, -0.14, 0.15, 0.08, '#5b5058', null, s * 0.4)); el(0.72, -0.06, 0.26, 0.32, '#6b5f68'); two(s => { el(0.72 + s * 0.1, -0.08, 0.06, 0.07, '#fff'); el(0.72 + s * 0.09, -0.07, 0.035, 0.045, INK); }); for (const x of [0.55, 0.72, 0.89]) el(x, -0.34, 0.14, 0.13, '#fffaf0'); }
      else { stroke('#ff9a2e', 0.09, () => { for (const x of [-0.12, 0.16]) { c.moveTo(x, 0.5); c.lineTo(x, 0.78); c.lineTo(x + 0.16, 0.8); } }); shape('#fff', '#b9aaa2', () => { c.moveTo(0.3, -0.6); c.quadraticCurveTo(0.1, -0.1, -0.5, -0.2); c.lineTo(-0.86, -0.5); c.quadraticCurveTo(-1, 0.6, 0, 0.62); c.quadraticCurveTo(0.8, 0.5, 0.72, -0.5); }); el(-0.12, 0.18, 0.34, 0.22, '#eee2da', '#b9aaa2', 0.2); for (const [x, y] of [[0.3, -0.86], [0.48, -0.94], [0.66, -0.86]]) el(x, y, 0.12, 0.14, '#f0483e'); el(0.5, -0.56, 0.3, 0.3, '#fff', '#b9aaa2'); el(0.5, -0.56, 0.27, 0.27, '#fff'); shape('#ffb02e', '#cf7a10', () => { c.moveTo(0.76, -0.64); c.lineTo(1.04, -0.52); c.lineTo(0.76, -0.42); c.closePath(); }); el(0.72, -0.32, 0.08, 0.12, '#f0483e'); el(0.58, -0.6, 0.05, 0.065, INK); }
    }
  }
  return (ctx, k, x, y, size, happy = false) => {
    const key = k * 2 + (happy ? 1 : 0); let s = cache.get(key);
    if (!s) { s = document.createElement('canvas'); s.width = s.height = BASE; const c = s.getContext('2d'); c.translate(BASE / 2, BASE * 0.6); c.scale(BASE / 3.7, BASE / 3.7); paint(c, k, happy); cache.set(key, s); }
    const w = size * 1.72; ctx.drawImage(s, x - w / 2, y - w * 0.6, w, w); // かおの はば が だいたい size
  };
})();
