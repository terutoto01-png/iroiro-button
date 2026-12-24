import { seen, still } from './draw.js?v=11';
// ひろばの道と植栽。位置は噴水からのマス数で指定する。
export function plaza(main, s, T, layers, emoji) {
  const cx = s.W / 2,
    cy = s.H / 2;
  let c = main;
  // 動かない絵は still() に まかせる（中では c = その絵の ctx）
  const keep = (key, x, y, w, h, paint) => still(main, key, x, y, w, h, (g) => { c = g; try { paint(); } finally { c = main; } });
  const box = (x, y, w, h, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const oval = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const gold = '#f5bd50',
    dark = '#81492d';
  // 土の道は2マスちょうどの はばで まっすぐ（ならべた道や花と そろうように）。角を丸めるのは両はしだけ
  const road = (y) => y >= 2 && y < 12 && !(s.o[(cy + y) * s.W + cx] || s.o[(cy + y) * s.W + cx - 1] || s.g[(cy + y) * s.W + cx] === 3);
  let bits = ''; for (let y = 2; y < 12; y++) bits += road(y) ? 1 : 0;
  main.save();
  main.translate(cx * T, cy * T);
  if (seen(cx * T - 110, cy * T - 110, cx * T + 110, cy * T + 110)) keep('ring', -106, -106, 212, 212, () => {
  // 噴水のまわりのモザイクと、店に続く敷石
  for (const [r, w, col] of [
    [97, 14, '#cd9563'],
    [97, 9, '#f4ba75'],
    [83, 5, '#fff6d2'],
  ]) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    oval(97 * Math.cos(a), 97 * Math.sin(a), 3, 3, '#fff6cf');
  }
  });
  if (seen(cx * T - 66, (cy - 7) * T, cx * T + 66, (cy - 2) * T)) keep('shopway', -66, -7 * T, 132, 5 * T, () => {
  for (let y = -7; y < -2; y++)
    for (let i = -2; i < 2; i++) {
      box(i * 32 + 1, y * T + 1, 30, 46, 6, (i + y) % 2 ? '#f1c689' : '#f7d7a5');
    }
  });
  if (seen(cx * T - T, (cy + 2) * T, cx * T + T, (cy + 12) * T)) keep('road' + bits, -T, 2 * T, 2 * T, 10 * T + 1, () => {
  for (let y = 2; y < 12; y++) {
    if (!road(y)) continue;
    const up = road(y - 1) ? 0 : 8, dn = road(y + 1) ? 0 : 8;
    box(-T, y * T, 2 * T, T + (dn ? 0 : 1), [up, up, dn, dn], '#e7ba78');
    for (let k = 0; k < 6; k++)
      oval(38 * Math.sin(y * 5 + k * 7), y * T + 5 + k * 7, 4, 2, k % 2 ? '#f5cd8e' : '#d6a568');
  }
  });
  main.restore();
  // 道だけを地面に描き、立体物は接地点の高さで住人と一緒に並べる。
  const bed = (x, y, seed) => { main.save(); main.translate((cx + x) * T, (cy + y) * T); keep('bed' + seed, -72, -44, 144, 68, () => paintBed(seed)); main.restore(); };
  function paintBed(seed) {
    oval(0, 6, 68, 15, '#6c4c292f');
    box(-62, -24, 124, 32, 10, '#a4603e');
    box(-62, -29, 124, 30, 10, '#d78e58');
    box(-57, -25, 114, 19, 9, '#784b35');
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 10,
        y = -17 - 5 * Math.sin(i * 7 + seed);
      oval(x, y, 11, 9, i % 2 ? '#48964c' : '#6eb750');
      const col = ['#fff5df', '#fa7062', gold, '#ff9baa'][(i + seed) % 4];
      for (let j = 0; j < 5; j++) oval(x + 4 * Math.cos(j * 1.257), y - 5 + 4 * Math.sin(j * 1.257), 3.4, 3.4, col);
      oval(x, y - 5, 2.4, 2.4, '#eb973e');
    }
  }
  function sign(side) {
    c.save();
    c.translate(cx * T, cy * T);
    const x = side * 6 * T;
    box(x - 5, -34, 10, 65, 3, dark);
    box(x - 35, -45, 70, 41, 9, dark);
    box(x - 35, -49, 70, 41, 9, '#dfa55d');
    emoji(c, side < 0 ? '🪵' : '🪨', x - side * 10, -29, 26);
    c.fillStyle = '#fff3cb';
    c.beginPath();
    c.moveTo(x + side * 28, -29);
    c.lineTo(x + side * 15, -39);
    c.lineTo(x + side * 15, -19);
    c.fill();
    c.restore();
  }
  for (const side of [-1, 1]) {
    layers.push([cy - 3.4 + 8 / T, () => bed(side * 4.5, -3.4, side + 2)]);
    layers.push([cy + 5.2 + 8 / T, () => bed(side * 3.5, 5.2, side + 3)]);
    layers.push([cy + 31 / T, () => sign(side)]);
  }
}

export function drawBench(c, site, T, b, t, emoji) {
  c.save();
  c.translate(site.x * T, site.y * T);
  still(c, 'bench', -60, -58, 120, 74, (g) => paintBench(g, b, emoji), [b.wood, b.stone, ...Object.values(b.by)].join());
  if (b.wood < 6 || b.stone < 3) {
    const y = -80 + Math.sin(t / 350) * 3;
    c.fillStyle = '#fff9da';
    c.beginPath();
    c.roundRect(-34, y - 17, 68, 34, 16);
    c.fill();
    emoji(c, '🔨', -15, y, 23);
    c.fillStyle = '#87512d';
    c.font = 'bold 17px system-ui';
    c.textAlign = 'center';
    c.fillText(b.wood + b.stone + '/9', 12, y + 6);
  }
  c.restore();
}
function paintBench(c, b, emoji) {
  const box = (x, y, w, h, r, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const done = b.wood === 6 && b.stone === 3;
  box(-56, -5, 112, 17, 9, '#73432633');
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 40;
    box(x - 7, -20, 14, 27, 4, i < b.stone ? '#73777b' : '#ffffff91');
    box(x - 7, -21, 14, 21, 4, i < b.stone ? '#b2b6b4' : '#ffffff52');
  }
  for (const x of [-42, 37]) box(x, -50, 6, 40, 3, '#864323');
  for (let i = 0; i < 6; i++) {
    const y = i < 3 ? -20 + i * 4 : -52 + (i - 3) * 10;
    box(-52, y, 104, i < 3 ? 5 : 9, 3, i < b.wood ? '#a4552a' : '#fffbebac');
    if (i < b.wood) box(-52, y, 104, i < 3 ? 3 : 6, 2, '#f2a94e');
  }
  if (done) {
    const a = Object.values(b.by);
    a.forEach((av, i) => emoji(c, av, (i - (a.length - 1) / 2) * 15, 4, 14));
  }
}
