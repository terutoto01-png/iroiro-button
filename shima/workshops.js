import { FACILITIES, finished } from './rules.js?v=55';
import { lively, seen } from './draw.js?v=11';
import { cap, cold } from './season-art.js?v=31';

let T0 = 0; // いまの じかん（うごく ところが つかう）
export function workshops(main, s, layers, t, emoji) {
  T0 = t;
  for (const [name, p] of Object.entries(s.sites || {})) {
    if (['port', 'barn', 'pier', 'kobo', 'wharf', 'aqua'].includes(name)) continue; // farm-art.js・grove-art.js
    const x = ((p.door % s.W) + 0.5) * 48,
      y = Math.floor(p.door / s.W) * 48;
    if (!seen(x - 90, y - 180, x + 90, y + 25)) continue;
    layers.push([
      y / 48 - (name === 'mine' ? 1 : 0),
      () => {
        const need = Object.keys(FACILITIES[name].cost);
        main.save();
        main.translate(x, y);
        lively(main, 'work' + name, -90, -180, 180, 205, paint, need.map((k) => p[k]).join() + cold.on);
        main.restore();
        function paint(c, mv) {
        const move = (fn) => mv((m) => { const keep = c; c = m; try { fn(); } finally { c = keep; } });
        const rect = (x, y, w, h, color, r = 3) => {
          c.fillStyle = color;
          c.beginPath();
          c.roundRect(x, y, w, h, r);
          c.fill();
        };
        const dot = (x, y, r, color) => {
          c.fillStyle = color;
          c.beginPath();
          c.arc(x, y, r, 0, 2 * Math.PI);
          c.fill();
        };
        const line = (x, y, a, b, w, col) => {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(a, b);
          c.stroke();
        };
        const mill = name === 'mill',
          wood = '#804024',
          light = '#f0b266',
          cream = '#fff0c5',
          roof = mill ? '#19675e' : '#bc4838';
        const spec = FACILITIES[name],
          cost = Object.entries(spec.cost),
          f = cost.reduce((sum, [k, n]) => sum + p[k] / n, 0) / cost.length;
        if (name === 'mine') {
          for (let i = -1; i <= 1; i++) {
            const a = i * 46,
              b = -96 + (i ? 14 : 0);
            rect(a - 26, b, 52, -b, '#524960', 12);
            rect(a - 25, b - 12, 50, 55, '#847d91', 14);
            rect(a - 21, b - 11, 42, 10, '#aea7b6', 5);
          }
          rect(-29, -96, 58, 55, '#241e36', 20);
          for (const a of [-30, 22]) rect(a, -90, 9, 51, wood, 3);
          rect(-38, -96, 76, 10, light, 3);
          for (let i = 0; i < 6; i++) {
            const w = 22 + i * 3;
            if (i >= 6 - Math.round(f * 6)) {
              rect(-w, -49 + i * 8, w * 2, 10, '#696172', 2);
              rect(-w, -49 + i * 8, w * 2, 5, '#c4c3cf', 2);
            }
          }
          for (const a of [-52, 52]) {
            rect(a - 3, -53, 6, 41, wood, 2);
            dot(a, -54, 13, '#ffd25c55');
            dot(a, -54, 7, '#ffda71');
          }
          if (!finished(name, p)) {
            rect(-40, -44, 80, 41, cream, 6);
            emoji(c, '⛏️', -14, -27, 27);
            emoji(c, '🔨', 14, -27, 27);
            rect(-32, -11, 64, 5, '#c3aa80', 2);
            if (f) rect(-32, -11, 64 * f, 5, '#309775', 2);
          } else emoji(c, '🔷', 0, -102, 29);
          return;
        }
        rect(-73, -83, 146, 91, '#66301940', 14);
        for (let i = 0; i < 8; i++) rect(-68 + i * 17, -86, 16, 86, i % 2 ? '#ce904e' : '#dfa964');
        if (!finished(name, p)) {
          for (const a of [-64, 64]) {
            rect(a - 4, -54 - f * 48, 8, 54 + f * 48, wood);
            if (f > 0.22) line(a, -8, -a, -70, 6, light);
          }
          if (f > 0.45) rect(-68, -86, 136, 12, wood);
          if (f > 0.7) rect(-72, -98, 144, 15, roof);
          for (let j = 0; j < Math.min(p.stone, 5); j++)
            rect(-65 + (j % 2) * 17, -13 - Math.floor(j / 2) * 11, 16, 11, '#818b98');
          for (let j = 0; j < Math.min(p.wood, 7); j++) rect(25, -10 - j * 5, 37, 5, j % 2 ? wood : light);
          rect(-41, -66, 82, 55, wood, 7);
          rect(-38, -63, 76, 49, cream, 6);
          emoji(c, spec.icon, -14, -41, 29);
          move(() => emoji(c, '🔨', 15, -42 + Math.sin(T0 / 300) * 3, 25));
          rect(-31, -24, 62, 6, '#d1bb94');
          if (f) rect(-31, -24, 62 * f, 6, '#36a376');
        } else if (name === 'forge') {
          // レンガの炉と金床
          rect(-62, -91, 124, 85, '#512f37', 7);
          for (let j = 0; j < 6; j++) {
            for (let i = 0; i < 5; i++) rect(-60 + i * 24, -90 + j * 14, 23, 13, (i + j) % 2 ? '#ad5840' : '#c47150', 2);
          }
          rect(24, -147, 28, 60, '#864135');
          for (let j = 0; j < 5; j++) rect(24, -145 + j * 10, 28, 3, '#bc7051');
          rect(20, -147, 36, 9, '#3b354d');
          move(() => {
            for (let j = 0; j < 3; j++) {
              const u = (T0 / 2100 + j / 3) % 1;
              dot(38 + u * 12, -150 - u * 24, 4 + u * 7, 'rgba(222,209,194,' + (0.75 - u * 0.7) + ')');
            }
          });
          for (let j = 0; j < 4; j++) {
            rect(-51 - j * 7, -120 + j * 11, 102 + j * 14, 16, '#313047', 6);
            rect(-51 - j * 7, -120 + j * 11, 102 + j * 14, 9, j % 2 ? '#4e586a' : '#606e80', 5);
          }
          rect(-49, -65, 56, 55, '#623e44', 20);
          rect(-43, -59, 44, 49, '#281f34', 17);
          const ledge = () => {
            rect(-54, -19, 67, 12, '#71382a');
            rect(-54, -20, 67, 6, '#efa653');
          };
          ledge();
          move(() => {
            for (let j = 0; j < 5; j++) {
              const a = -38 + j * 8,
                h = 8 + Math.sin(T0 / 142 + j) * 5 + (2 - Math.abs(j - 2)) * 6;
              rect(a, -22 - h, 9, h + 8, '#fa6927', 5);
              rect(a, -21 - h * 0.55, 9, h * 0.55 + 5, '#ffd961', 5);
            }
            ledge();
          });
          rect(24, -36, 23, 30, wood);
          rect(17, -16, 37, 10, '#522c30');
          rect(27, -43, 18, 12, '#343447');
          rect(12, -49, 47, 10, '#627489');
          rect(12, -50, 47, 4, '#a5c2d6');
          move(() => {
            c.save();
            c.translate(57, -56);
            c.rotate(0.45 + Math.sin(T0 / 280) * 0.5);
            rect(-28, -2, 30, 5, light);
            rect(-32, -9, 12, 19, '#393c50');
            c.restore();
          });
          rect(-23, -118, 46, 38, wood);
          rect(-20, -115, 40, 32, cream);
          emoji(c, spec.icon, 0, -99, 26);
        } else {
          rect(-64, -88, 128, 81, wood);
          for (let j = 0; j < 7; j++) rect(-61, -86 + j * 11, 122, 10, j % 2 ? light : '#f9cc86');
          rect(-51, -62, 102, 46, '#603729');
          for (const a of [-59, 52]) rect(a, -71, 8, 66, wood);
          if (mill) {
            for (let j = 0; j < 5; j++) {
              rect(-54 - j * 5, -121 + j * 10, 108 + j * 10, 16, '#144f49', 5);
              rect(-54 - j * 5, -122 + j * 10, 108 + j * 10, 11, j % 2 ? '#359587' : '#267d71', 5);
            }
            for (let j = 0; j < 5; j++) rect(-46 + j * 7, -48 - (j % 3) * 6, 6, 25 + (j % 3) * 6, light);
            dot(15, -42, 17, '#d0d6ce');
            dot(15, -42, 11, '#97aab2');
            dot(15, -42, 4, wood);
            for (let j = 0; j < 4; j++) {
              dot(52 + (j % 2) * 14, -9 - Math.floor(j / 2) * 13, 8, wood);
              dot(52 + (j % 2) * 14, -9 - Math.floor(j / 2) * 13, 6, light);
            }
          } else {
            for (let j = 0; j < 10; j++) {
              const k = j % 2 ? '#ffead0' : '#e15b43';
              rect(-70 + j * 14, -102, 14, 38, k, 2);
              dot(-63 + j * 14, -65, 7, k);
            }
            const pot = () => {
              rect(3, -41, 30, 16, '#a3c0bc', 6);
              rect(0, -43, 36, 4, cream);
            };
            pot();
            move(() => {
              for (let j = 0; j < 3; j++) {
                const u = (T0 / 1400 + j / 3) % 1;
                dot(18 + Math.sin(u * 6) * 5, -43 - u * 23, 4 + u * 3, 'rgba(255,255,255,' + (1 - u) * 0.74 + ')');
              }
              pot();
            });
            emoji(c, '🥕', -25, -39, 24);
          }
          rect(-50, -26, 100, 20, wood);
          rect(-54, -29, 108, 8, light);
          for (let i = -2; i <= 2; i++) rect(i * 18 - 8, -19, 16, 11, '#c58247');
          rect(-24, -115, 48, 40, wood, 9);
          rect(-21, -112, 42, 34, cream, 8);
          emoji(c, mill ? '🔨' : '🍲', 0, -95, 28);
          if (!mill)
            for (const a of [-35, 35]) {
              rect(a - 6, -5, 12, 10, wood);
              rect(a - 10, -9, 20, 8, roof);
            }
        }
        if (f === 1) { const [y, w] = { mill: [-119, 112], cafe: [-99, 140], forge: [-117, 106] }[name]; cap(c, 0, y, w, 9, 4); }
        }
      },
    ]);
  }
}
