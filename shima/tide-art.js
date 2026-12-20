// 海の上だけに置く地形と建物。T=48 のローカル座標。
function box(c, x, y, w, h, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function oval(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fill();
}
function line(c, x, y, X, Y, w, col) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
function triangle(c, x, y, a, b, d, e, col) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.lineTo(d, e);
  c.fill();
}
function post(c, x, y) {
  box(c, x - 6, y - 16, 12, 22, 4, '#76442d');
  oval(c, x, y - 15, 6, 4, '#f4c075');
  oval(c, x, y - 15, 3, 2, '#ae693c');
}
function fishShape(c, x, y, col, size) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  triangle(c, -8, 0, -19, 8, -19, -8, col);
  oval(c, 0, 0, 12, 7, col);
  oval(c, 6, -1, 1.6, 1.6, '#fff');
  c.restore();
}
function hut(c, t) {
  c.save();
  c.translate(89.5 * 48, 6 * 48);
  oval(c, 0, 0, 87, 16, '#88503444');
  for (let i = 0; i < 11; i++) box(c, i * 14 - 77, -15, 13, 28, 2, i % 2 ? '#ce884c' : '#e1a96b');
  box(c, -66, -94, 132, 93, 6, '#8b5a37');
  for (let i = 0; i < 7; i++) box(c, -63, -90 + i * 12, 126, 11, 2, i % 2 ? '#ffe1a7' : '#ffedc9');
  box(c, -18, -53, 36, 52, 5, '#83432d');
  box(c, -14, -49, 28, 48, 5, '#40a399');
  oval(c, 7, -21, 3, 3, '#ffd164');
  for (const x of [-42, 42]) {
    box(c, x - 15, -54, 30, 31, 4, '#934e30');
    box(c, x - 12, -51, 24, 24, 2, '#7bd5e2');
    line(c, x, -51, x, -27, 3, '#fff9df');
    line(c, x - 12, -39, x + 12, -39, 3, '#fff9df');
    box(c, x - 19, -26, 38, 5, 2, '#af6338');
  }
  line(c, 44, -110, 44, -166, 4, '#7e4d38');
  triangle(c, 45, -165, 45, -141, 82 + Math.sin(t / 260) * 4, -158, '#ff6655');
  for (let i = 0; i < 6; i++) {
    const w = 117 + i * 8;
    box(c, -w / 2, -123 + i * 10, w, 16, 7, '#12586b');
    box(c, -w / 2, -124 + i * 10, w, 12, 6, i % 2 ? '#219496' : '#32b2aa');
  }
  box(c, -38, -96, 76, 38, 15, '#854d32');
  box(c, -35, -94, 70, 32, 14, '#fff6d0');
  fishShape(c, 3, -78, '#ea6143', 1.48);
  for (const x of [-69, 69]) post(c, x, 9);
  oval(c, -62, -6, 15, 15, '#fff5d4');
  oval(c, -62, -6, 8, 8, '#9d603c');
  for (const s of [-1, 1]) {
    box(c, -65, -10 + s * 11, 6, 8, 1, '#ee6150');
    box(c, -66 + s * 11, -9, 8, 6, 1, '#ee6150');
  }
  c.restore();
}
// 全員がサーバーから受け取った同じ島の日付で、表示とタップを判定する。
export const availableSupply = (s, i) => s.picked?.[i] !== s.day;

export function drawTide(c, s, t, layers, emoji, cast, player, now, open) {
  const coast = s.coast;
  if (!coast) return;
  const b = s.bridge,
    W = s.W;
  const at = (i) => [((i % W) + 0.5) * 48, (Math.floor(i / W) + 0.5) * 48];
  const [sx, sy] = at(coast.start);
  layers.push([
    41.5,
    () => {
      c.save();
      c.translate(45 * 48, 41.5 * 48);
      oval(c, 0, 1, 41, 7, '#7a573538');
      for (const dx of [-28, 28]) box(c, dx - 4, -39, 8, 42, 3, '#824322');
      box(c, -41, -62, 82, 53, 6, '#8e4e2d');
      box(c, -36, -57, 72, 43, 4, '#ffe5a7');
      box(c, -33, -54, 66, 37, 4, '#67c9de');
      oval(c, -6, -35, 22, 14, '#fbe49f');
      oval(c, -6, -35, 19, 12, '#91c957');
      oval(c, 23, -47, 6, 4, '#a6da58');
      for (let i = 0; i < 4; i++) oval(c, 4 + 4 * i, -35 - 3 * i, 1.7, 1.7, '#fffbdb');
      triangle(c, -9, -37, 1, -37, -4, -29, '#d64c3d');
      oval(c, -4, -39, 6, 6, '#ef5642');
      oval(c, -4, -39, 2, 2, 'white');
      box(c, -45, -67, 90, 9, 4, '#b96338');
      c.restore();
    },
  ]);
  c.save();
  // 白波、浜、芝生
  const x = 89 * 48,
    y = 6.5 * 48;
  for (const [rx, ry, col] of [
    [286, 259, '#50c8cf88'],
    [266 + Math.sin(t / 600) * 4, 241, '#a6ebe6'],
    [251, 227, '#effff3'],
    [246, 222, '#f4cf85'],
    [244, 215, '#ffe4a9'],
    [194, 163, '#82be58'],
    [193, 156, '#9fd968'],
  ])
    oval(c, x, y, rx, ry, col);
  for (let k = 0; k < 30; k++) {
    const a = k * 2.4;
    oval(c, x + Math.cos(a) * 216, y + Math.sin(a) * 182, 3 + (k % 4), 2, '#dfa96788');
  }
  // 橋から小屋へ続く砂道
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = '#ffe4a9';
  c.lineWidth = 75;
  c.beginPath();
  c.moveTo(86 * 48, 10.2 * 48);
  c.bezierCurveTo(86 * 48, 7.5 * 48, 89.5 * 48, 8.5 * 48, 89.5 * 48, 6.4 * 48);
  c.stroke();
  c.restore();
  for (let j = 0; j < 6; j++) {
    const u = j / 5;
    oval(c, 86.2 * 48 + u * 146, 9.7 * 48 - u * 123 + Math.sin(j * 4) * 7, 11, 6, '#e9ba79');
  }
  for (const [dx, dy] of [
    [-3, -1.6],
    [2.5, -2.2],
    [-3.6, 0.8],
    [2, 1.6],
  ]) {
    const X = x + dx * 48,
      Y = y + dy * 48;
    oval(c, X, Y, 24, 10, '#66863c55');
    for (let i = 0; i < 5; i++) oval(c, X + (i - 2) * 8, Y - 7 - 4 * Math.sin(i), 9, 9, i % 2 ? '#518e43' : '#65ab52');
    for (const i of [-1, 0, 1]) oval(c, X + i * 11, Y - 10 + i * 3, 4, 4, i ? '#fff' : '#ff946d');
  }
  layers.push([6, () => hut(c, t)]);
  const n = coast.rows.length,
    deck = open ? n : Math.min(n - 1, Math.floor((n * b.wood) / 12));
  coast.rows.forEach((row, j) => {
    const [u, v] = at(row[0]),
      vertical = row[1] - row[0] === 1;
    c.save();
    c.translate(u, v);
    if (!vertical) c.rotate(Math.PI / 2);
    if (j < deck) {
      box(c, -24, -24, 96, 54, 3, '#78402b');
      for (let i = 0; i < 4; i++) {
        box(c, -24, i * 12 - 24, 96, 11, 2, (i + j) % 2 ? '#d9924f' : '#edaf64');
        for (const X of [-16, 64]) oval(c, X, i * 12 - 19, 1.7, 1.7, '#7b482c');
      }
    } else {
      box(c, -22, -22, 92, 44, 8, '#ccfff32a');
    }
    c.restore();
    if (j < Math.ceil((b.stone * n) / 6) && j % 2 === 0) {
      for (const i of row) {
        let [X, Y] = at(i);
        if (vertical) X += i === row[0] ? -20 : 20;
        else Y += i === row[0] ? -20 : 20;
        if (j >= deck) box(c, X - 10, Y - 5, 20, 15, 5, '#869e9a');
        post(c, X, Y);
      }
    }
  });
  layers.push([
    sy / 48,
    () => {
      c.save();
      c.translate(sx, sy);
      if (!open) {
        for (const d of [-28, 28]) post(c, d, 0);
        box(c, -37, -30, 74, 20, 4, '#a55b33');
        box(c, -37, -32, 74, 17, 4, '#ffe1a0');
        for (let i = -28; i < 35; i += 16) line(c, i, -30, i - 7, -17, 6, '#ee7245');
        oval(c, 0, -57, 24, 23, '#fff7d8');
        emoji(c, '🔨', 0, -57, 30);
      } else {
        post(c, -18, -3);
        triangle(c, -18, -43, -18, -21, 10, -33, '#fc6854');
        line(c, -18, -43, -18, -8, 3, '#794129');
      }
      c.restore();
    },
  ]);
  const spots = [4 * W + 92, 7 * W + 93, 10 * W + 90];
  for (const [j, i] of spots.entries()) {
    const [X, Y] = at(i),
      fx = X + (j === 2 ? 0 : 74),
      fy = Y + (j === 2 ? 73 : 0);
    for (let k = -1; k <= 1; k++) box(c, X - 22, Y - 19 + k * 12, 44, 11, 3, '#cc8447');
    for (const d of [-1, 1]) post(c, X + d * 18, Y + 14);
    const active = cast?.i === i,
      biting = active && now >= cast.bite;
    fishShape(c, fx + Math.sin(t / 560 + j) * 13, fy + Math.cos(t / 540) * 7, '#155575b9', 1.25);
    if (active) {
      const bob = biting ? 10 : Math.sin(t / 180) * 3;
      const px = player.x * 48,
        py = player.y * 48 - 16;
      line(c, px, py, px + 32, py - 55, 4, '#754628');
      line(c, px + 32, py - 55, fx, fy + bob, 1.7, 'white');
      oval(c, fx, fy + 5, 21 + Math.sin(t / 100) * 3, 6, '#ffffff70');
      oval(c, fx, fy + bob, 8, 10, '#fff');
      oval(c, fx, fy - 5 + bob, 8, 6, '#f44');
      if (biting) emoji(c, '❗', fx, fy - 37 + Math.sin(t / 60) * 5, 38);
    } else if (open) {
      oval(c, X, Y - 35, 15, 15, '#fff7d4');
      fishShape(c, X + 2, Y - 35, '#21839c', 0.72);
    }
  }
  for (const [j, i] of coast.supplies.entries()) {
    if (!availableSupply(s, i)) continue;
    const [X, Y] = at(i);
    oval(c, X, Y + 6, 17, 6, '#9e683e55');
    emoji(c, j % 3 === 2 ? '🪨' : '🪵', X, Y - 8, 30);
    emoji(c, '✨', X + 11, Y - 21 + 3 * Math.sin(t / 320 + j), 14);
  }
  c.restore();
}
