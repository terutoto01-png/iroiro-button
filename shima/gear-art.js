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
  if (k === 'sword' || k === 'hammer' || k === 'crystal_blade' || k === 'star_blade') {
    c.rotate(0.58);
    poly(
      [
        [-3, -8],
        [3, -8],
        [3, 21],
        [-3, 21],
      ],
      k === 'star_blade' ? '#5c3c8a' : k === 'crystal_blade' ? '#4a4e78' : '#995233'
    );
    if (k === 'sword' || k === 'crystal_blade' || k === 'star_blade') {
      const crystal = k === 'crystal_blade',
        star = k === 'star_blade';
      poly(
        [
          [-6, 8],
          [-6, -15],
          [0, -27],
          [6, -15],
          [6, 8],
        ],
        star ? '#ffe052' : crystal ? '#3ae8ff' : '#86c7e1',
        2.5
      );
      poly(
        [
          [-4, 6],
          [-4, -14],
          [0, -24],
          [0, 6],
        ],
        star ? '#fffbe0' : crystal ? '#d8ffff' : '#f2ffff',
        0
      );
      poly(
        [
          [-13, 2],
          [-5, 6],
          [5, 6],
          [13, 2],
          [11, 10],
          [-11, 10],
        ],
        star ? '#ff8a2b' : crystal ? '#c0edff' : gold
      );
      poly(
        [
          [-4, 19],
          [4, 19],
          [3, 24],
          [-3, 24],
        ],
        star ? '#3ae8ff' : crystal ? '#9b5dff' : gold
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
    const mirror = k === 'mirror',
      royal = k === 'gold_armor';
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
      royal ? '#ffd34e' : mirror ? '#b2f5fc' : '#8396b4',
      2.5
    );
    poly(
      [
        [0, -11],
        [12, -9],
        [9, 14],
        [0, 17],
      ],
      royal ? '#df9922' : mirror ? '#69badd' : '#556785',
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
        royal ? '#fff1a2' : mirror ? '#f3fffc' : '#bdcede'
      );
    poly(
      [
        [0, -9],
        [8, 1],
        [0, 12],
        [-8, 1],
      ],
      royal ? '#3ae8ff' : mirror ? '#9b5dff' : gold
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
