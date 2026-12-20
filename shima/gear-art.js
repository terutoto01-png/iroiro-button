// 鍛冶屋と洞窟で同じ装備を描く。基準は48×48。
export function drawGear(c, k, x, y, size) {
  c.save();
  c.translate(x, y);
  c.scale(size / 48, size / 48);
  const ink = '#342939',
    gold = '#ffbc36',
    cream = '#fff3ba';
  function poly(points, color, outline = 2) {
    c.beginPath();
    for (const [a, b] of points) c.lineTo(a, b);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    if (outline) {
      c.lineJoin = 'round';
      c.lineWidth = outline;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  if (k === 'sword' || k === 'hammer') {
    c.rotate(0.58);
    poly(
      [
        [-3, -8],
        [3, -8],
        [3, 21],
        [-3, 21],
      ],
      '#995233'
    );
    if (k === 'sword') {
      poly(
        [
          [-5, 8],
          [-5, -14],
          [0, -25],
          [5, -14],
          [5, 8],
        ],
        '#86c7e1',
        2.5
      );
      poly(
        [
          [-4, 6],
          [-4, -14],
          [0, -22],
          [0, 6],
        ],
        '#f2ffff',
        0
      );
      poly(
        [
          [-12, 3],
          [-5, 6],
          [5, 6],
          [12, 3],
          [11, 10],
          [-11, 10],
        ],
        gold
      );
      poly(
        [
          [-4, 19],
          [4, 19],
          [3, 24],
          [-3, 24],
        ],
        gold
      );
    } else {
      poly(
        [
          [-15, -18],
          [15, -18],
          [15, -2],
          [-15, -2],
        ],
        gold
      );
      poly(
        [
          [-12, -17],
          [13, -17],
          [13, -12],
          [-12, -12],
        ],
        cream,
        0
      );
      for (const a of [-18, 12])
        poly(
          [
            [a, -20],
            [a + 6, -20],
            [a + 6, 0],
            [a, 0],
          ],
          '#df7f26'
        );
      poly(
        [
          [0, -17],
          [6, -10],
          [0, -3],
          [-6, -10],
        ],
        '#ff644b'
      );
    }
  } else {
    const mirror = k === 'mirror';
    poly(
      [
        [-20, -12],
        [-10, -20],
        [-6, -14],
        [6, -14],
        [10, -20],
        [20, -12],
        [15, -2],
        [13, 17],
        [0, 21],
        [-13, 17],
        [-15, -2],
      ],
      mirror ? '#b2f5fc' : '#8396b4',
      2.5
    );
    poly(
      [
        [0, -11],
        [12, -9],
        [9, 14],
        [0, 17],
      ],
      mirror ? '#69badd' : '#556785',
      0
    );
    for (const s of [-1, 1])
      poly(
        [
          [s * 10, -19],
          [s * 19, -17],
          [s * 22, -5],
          [s * 12, -7],
        ],
        mirror ? '#f3fffc' : '#bdcede'
      );
    poly(
      [
        [0, -9],
        [8, 1],
        [0, 12],
        [-8, 1],
      ],
      mirror ? '#9b5dff' : gold
    );
    poly(
      [
        [0, -6],
        [0, 2],
        [-5, 1],
      ],
      cream,
      0
    );
  }
  c.restore();
}
export function gearIcon(k) {
  const el = document.createElement('canvas');
  el.width = el.height = 96;
  el.style.cssText = 'width:40px;height:40px;flex:none';
  drawGear(el.getContext('2d'), k, 48, 48, 88);
  return el;
}
