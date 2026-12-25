import {
  W,
  H,
  zones,
  zoneAt,
  stars,
  start,
  route,
  stage,
  steps,
  MILESTONES,
  areaRestored,
  canOpen,
  nextStar,
  puzzle,
  islandTrails,
  terraces,
  river,
  bridge,
  land,
  dock,
  water,
  gate,
  SKY,
} from './astra-world.js?v=4';
import { MISSIONS, nameOf } from './astra-stars.js?v=1';
import { createMissions } from './astra-missions.js?v=3';

export function starIsland(room, { kit, id, send, notice, sound }, leave) {
  const root = document.createElement('div');
  root.id = 'astra';
  root.innerHTML = `<style>
  #astra{position:fixed;inset:0;z-index:120;background:#091329;color:white;touch-action:none;font:800 16px system-ui;user-select:none;-webkit-user-select:none}
  #astra>canvas{position:absolute;inset:0;width:100%;height:100%}
  #astra header,#astra footer{position:absolute;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));display:flex;align-items:center;gap:8px;pointer-events:none}
  #astra header{top:max(12px,env(safe-area-inset-top));justify-content:space-between}
  #astra footer{bottom:max(14px,env(safe-area-inset-bottom));justify-content:center;flex-wrap:wrap}
  #astra button,#astra output{font:inherit;color:#fff7e0;background:#0e1938de;border:1px solid #ffe39a66;border-radius:24px;min-height:46px;padding:0 17px;box-shadow:0 4px 0 #070d2075;white-space:nowrap}
  #astra button{pointer-events:auto;cursor:pointer;touch-action:manipulation}
  #astra button:active{transform:translateY(3px)}
  #astra button.gold{background:linear-gradient(#fff4a6,#ffbb55);color:#4d2d3e;border-color:#fff8cb;box-shadow:0 4px #bd6746,0 0 22px #ffbc4540}
  #astra output{display:flex;align-items:center;justify-content:center}
  #astra h2{position:absolute;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);margin:0;width:auto;background:#0c1736d6;border:1px solid #ffe39a44;padding:6px 16px;border-radius:20px;white-space:nowrap;text-align:center;font:900 16px system-ui;line-height:1.25;text-shadow:0 2px 5px #070d20;cursor:pointer;touch-action:manipulation}
  #astra .goal{position:absolute;top:calc(max(10px,env(safe-area-inset-top)) + 62px);left:50%;transform:translateX(-50%);width:max-content;max-width:min(560px,92%);box-sizing:border-box;padding:7px 18px 9px;border-radius:20px;background:#fff7e2f2;color:#27294b;text-align:center;pointer-events:none;box-shadow:0 5px 0 #10132e55}
  #astra .goal b{display:block;font-size:12px;color:#b5562f}
  #astra .goal span{font-size:clamp(14px,2.3vw,18px);line-height:1.35}
  #astra .list{display:grid;gap:5px;margin:8px 0 2px}
  #astra .sheet .list button{display:flex;align-items:center;gap:9px;margin:0;padding:0 14px;min-height:44px;font-size:16px;text-align:left;background:#24346b;white-space:normal}
  #astra .sheet .list button.got{background:#6a5426;color:#fff1b8}
  #astra .sheet .list button.shut{opacity:.55}
  #astra .list i{font-style:normal;min-width:24px;text-align:center}
  #astra .turn{display:flex;align-items:center;justify-content:space-between;gap:6px}
  #astra .turn b{font-size:18px}
  #astra h2 small{display:block;font:700 12px system-ui;letter-spacing:1px;color:#ffe694}
  @media(max-width:570px),(max-height:440px){#astra h2{display:none}#astra button,#astra output{padding:0 10px;font-size:13px}#astra footer{gap:4px}}
  #astra .sheet{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(460px,94%);padding:16px;box-sizing:border-box;border:2px solid #ffe39a88;border-radius:28px;text-align:center;background:linear-gradient(#1b2956f7,#0d1430fa);box-shadow:0 14px 65px #050718b5;max-height:92%;overflow:auto;touch-action:pan-y}
  #astra .sheet button{margin:6px;font-size:18px;min-width:48px;min-height:44px;padding:5px 14px}
  #astra .sheet .choice{font-size:36px;min-height:72px;min-width:72px;border-radius:20px;background:#3e4b8d;position:relative}
  #astra .choice.point:after{content:'👆';position:absolute;bottom:-14px;right:-7px;font-size:28px;animation:astraBob 1.2s ease-in-out infinite;pointer-events:none}
  #astra .sheet .lit{box-shadow:0 0 18px gold;border:3px solid gold}
  #astra .sheet p{font-size:19px;margin:10px auto;white-space:pre-line}
  #astra .sheet .x{float:right;margin:0;min-width:44px}
  #astra .sheet.puzzle-sheet{padding:10px 14px 12px;width:min(620px,96%,calc((100dvh - 176px)*1.4 + 28px));min-width:min(300px,96%)}
  #astra .pz-head{display:flex;align-items:center;gap:10px;margin-bottom:8px;text-align:left}
  #astra .pz-animal{font-size:34px;line-height:1;flex:0 0 auto;display:inline-block}
  #astra .pz-animal.cheer{animation:astraCheer .4s ease-in-out infinite}
  @keyframes astraCheer{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-8px) scale(1.16)}}
  #astra .pz-title{flex:1;min-width:0}
  #astra .pz-title small{display:block;font-size:12px;color:#ffe69a;margin-bottom:2px}
  #astra .pz-title b{display:block;font-size:clamp(14px,2.4vw,17px);color:#fff7e3;line-height:1.25}
  #astra .pz-head .x{float:none;flex:0 0 auto;background:#1e2c59;color:#fff6dc;min-height:44px;min-width:44px;padding:0}
  #astra .pz-stage{margin:2px 0}
  #astra .pz-stage canvas{position:static;display:block;width:100%;height:auto;margin:0 auto}
  #astra .sheet .pz-note{margin:5px auto 0;min-height:22px;font-size:15px;line-height:22px;color:#ffe9b0}
  #astra .pz-controls button.point{outline:4px solid #fff0a0;animation:astraBob 1s infinite}
  #astra .pz-controls{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px}
  #astra .pz-controls:empty{display:none}
  #astra .pz-controls button{font-size:15px;min-height:46px;margin:0;padding:0 16px;background:#1d2e5c}
  #astra .pz-controls button.gold{background:linear-gradient(#fff4a6,#ffbb55);color:#4d2d3e}
  #astra.talking footer,#astra.talking header,#astra.talking h2,#astra.intro-wait footer,#astra.intro-wait header,#astra.intro-wait h2,#astra.intro-open footer,#astra.intro-open header,#astra.intro-open h2,#astra.talking .goal,#astra.intro-open .goal{display:none}
  #astra.talking .sheet{top:55%;left:50%;transform:translate(-50%,min(0px,45dvh - 100% - max(10px,env(safe-area-inset-bottom))));width:min(520px,93%);padding:0;max-height:none;overflow:visible;background:none;border:none;box-shadow:none}
  #astra.talking .sheet button{font-size:15px;margin:4px 3px;padding:5px 12px}
  #astra.talking .sheet .x{position:absolute;right:5px;top:4px;background:#ebdfc9;color:#34315d;box-shadow:none;z-index:1;min-width:44px}
  #astra.talking .sheet p{position:relative;color:#27294b;font-size:clamp(16px,2.5vw,21px);margin:0 0 12px;padding:14px 15px 18px;background:#fff7e2;border-radius:30px;box-shadow:0 6px 0 #10132e55;line-height:1.45}
  #astra.talking .sheet p:before{content:'';position:absolute;bottom:99%;left:53%;border:16px solid transparent;border-bottom:25px solid #fff7e2;transform:skewX(-20deg)}
  #astra .pictures{display:flex;align-items:center;justify-content:center;gap:12px;font-size:clamp(28px,4.5vw,42px);margin:0 22px 6px}
  #astra .pictures span{animation:astraBob 2s ease-in-out infinite}
  #astra .pictures span:last-child{animation-delay:.55s}
  #astra .new{position:relative}
  #astra .new:after{content:'!';position:absolute;top:-13px;right:-4px;border:2px solid white;border-radius:50%;width:25px;height:25px;color:white;background:#ea5550;font:900 19px/25px system-ui;animation:astraBob 1.6s infinite}
  #astra .opening{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 44%,#21304a,#080e1b 74%);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
  #astra .opening canvas{position:static;display:block;width:min(100%,calc(100dvh * 16 / 9));height:auto;max-width:100%;max-height:100%;aspect-ratio:16/9;box-shadow:0 16px 48px #020715ab;border-radius:8px}
  #astra .opening .hud{position:absolute;top:max(12px,env(safe-area-inset-top));left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));display:flex;justify-content:space-between;align-items:center;gap:8px;pointer-events:none}
  #astra .opening .hud button{pointer-events:auto;background:#121944cc;border:1px solid #ffe39a88;color:#fff6dc;min-height:44px;padding:0 16px;font-size:15px}
  #astra .opening .hud button.gold{background:linear-gradient(#fff4a6,#ffbb55);color:#4d2d3e;border-color:#fff8cb}
  #astra .opening .hud .spacer{flex:1}
  #astra .opening .meter{position:absolute;left:max(16px,env(safe-area-inset-left));right:max(16px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));height:4px;border-radius:99px;background:#ffffff24;overflow:hidden;pointer-events:none}
  #astra .opening .meter i{display:block;height:100%;width:0%;background:linear-gradient(90deg,#ffe39a,#ffbc57);border-radius:99px}
  #astra .pip{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:22;width:min(360px,88%);padding:14px 16px;border-radius:26px;background:linear-gradient(#1a2b58f2,#0d1734f5);border:2px solid #ffe39aaa;box-shadow:0 14px 50px #030714cc;text-align:center;cursor:pointer}
  #astra .pip.big{width:min(440px,92%);padding:18px 20px}
  #astra .pip canvas{position:static;display:block;width:100%;height:auto;border-radius:16px;margin-bottom:8px}
  #astra .pip p{margin:0;font-size:clamp(15px,2.6vw,19px);color:#fff7df;line-height:1.4}
  #astra .pip small{display:block;margin-top:4px;font-size:12px;color:#ffe39a}
  @keyframes astraBob{0%,48%,100%{transform:translateY(0)}22%{transform:translateY(-5px)}}
  @media(orientation:landscape){#astra.talking .sheet{top:62%;left:46%;width:49%;max-width:570px;transform:translateY(min(-42%,38dvh - 100% - max(10px,env(safe-area-inset-bottom))))}
  #astra.talking .sheet p:before{top:48%;bottom:auto;left:auto;right:99%;border:14px solid transparent;border-right:32px solid #fff7e2;transform:skewY(-15deg)}}
  @media(max-height:590px),(max-width:520px){#astra.talking .sheet p{padding:10px 8px;font-size:15px}#astra.talking .sheet button{font-size:13px;padding:4px 9px;min-width:42px}#astra .pictures{font-size:27px;gap:6px}}
  @media(orientation:landscape) and (max-height:440px){
    #astra.talking .sheet{left:45%;width:53%}
    #astra.talking .sheet button{margin:3px 2px;padding:4px 7px}
  }
  @media(prefers-reduced-motion:reduce){#astra .pictures span,#astra .new:after,#astra .pz-animal.cheer{animation:none}}
  </style><canvas aria-label="ほしぞらじま"></canvas><h2><small>ASTRA</small>ほしぞらじま</h2><header></header><footer aria-live="polite"></footer>`;

  const canvas = root.querySelector('canvas'),
    c = canvas.getContext('2d');
  const top = root.querySelector('header'),
    bar = root.querySelector('footer');
  const tau = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos,
    clamp = (x, l, r) => Math.max(l, Math.min(r, x));
  const random = (i) => {
    const v = sin(i * 834.71 + 8) * 47586;
    return v - Math.floor(v);
  };
  const button = (row, text, run, gold = false) => {
    const el = document.createElement('button');
    el.textContent = text;
    el.onclick = run;
    if (gold) el.className = 'gold';
    row.append(el);
    return el;
  };
  function gradient(y, z, ...colors) {
    const g = c.createLinearGradient(0, y, 0, z);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function oval(x, y, a, b, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, tau);
    c.fill();
  }
  function poly(color, ...p) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  }

  // パフォーマンス対策：光の円・絵文字・ラベル・木などの静的飾りは事前焼き込みスプライトを再利用
  // 5問目を解いた直後は、まだ変わる前の景色を見せてから 光を戻す
  let reveal = null;
  const restored = (z) => areaRestored(z, found) && !(reveal?.z === z && time < reveal.t + 1.5);
  const glowCache = new Map();
  const emojiCache = new Map();
  const labelCache = new Map();
  const decorCache = new Map();
  function glowSprite(hex) {
    const keyCol = hex.slice(0, 7);
    let sp = glowCache.get(keyCol);
    if (sp) return sp;
    sp = document.createElement('canvas');
    sp.width = sp.height = 64;
    const g = sp.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, keyCol + 'cc');
    rg.addColorStop(0.4, keyCol + '55');
    rg.addColorStop(1, keyCol + '00');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    glowCache.set(keyCol, sp);
    return sp;
  }
  function halo(x, y, r, color) {
    c.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  }
  function makeSprite(keyName, w0, h0, draw) {
    let sp = decorCache.get(keyName);
    if (sp) return sp;
    sp = document.createElement('canvas');
    sp.width = w0;
    sp.height = h0;
    draw(sp.getContext('2d'));
    decorCache.set(keyName, sp);
    return sp;
  }
  // 毎フレーム同じグラデーションを作らないようキャッシュ
  const whaleBodyGrad = c.createLinearGradient(0, -38, 0, 36);
  whaleBodyGrad.addColorStop(0, '#8de3d3');
  whaleBodyGrad.addColorStop(0.38, '#409eaf');
  whaleBodyGrad.addColorStop(0.75, '#275d8a');
  whaleBodyGrad.addColorStop(1, '#1a3e6c');
  const whaleBellyGrad = c.createLinearGradient(0, 8, 0, 38);
  whaleBellyGrad.addColorStop(0, '#fff3cf');
  whaleBellyGrad.addColorStop(1, '#c7dfd2');
  const shadowWhaleGrad = c.createLinearGradient(0, -38, 0, 36);
  shadowWhaleGrad.addColorStop(0, '#644d8a');
  shadowWhaleGrad.addColorStop(0.5, '#2b2050');
  shadowWhaleGrad.addColorStop(1, '#151232');
  const sailGrad = c.createLinearGradient(0, -96, 0, -16);
  sailGrad.addColorStop(0, '#fff0c2');
  sailGrad.addColorStop(1, '#ffb265');
  function star(x, y, r, color, n = 4) {
    c.beginPath();
    c.fillStyle = color;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n,
        d = i % 2 ? r * (n === 4 ? 0.27 : 0.54) : r;
      c.lineTo(x + sin(a) * d, y - cos(a) * d);
    }
    c.fill();
  }

  // アストラの体に灯る100個の星座標（星番号ごとに固定）と6つの大きな星座星（絵本 dots 準拠）
  const bodyDots = [
    [-34, 4],
    [-21, -8],
    [-10, -4],
    [2, -18],
    [15, -12],
    [24, -24],
  ];
  const bodyStars = Array.from({ length: 100 }, (_, i) => {
    const a = i * 2.39996;
    const rad = Math.sqrt((i + 0.5) / 100);
    return [-6 + cos(a) * rad * 44, -8 + sin(a) * rad * 21];
  });

  function world() {
    const u = unit,
      t = time;
    if (talking) {
      c.fillStyle = gradient(0, sea, '#09102e', '#1c2459', '#493c7a', '#b67d89');
      c.fillRect(0, 0, w, sea + 1);
      // オーロラのひだ（ステップ数を抑えて軽量化）
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 64; i++) {
          const x = i / 64,
            a = sin(x * 7 + t * 0.24 + j) + 0.36 * sin(x * 16 - t * 0.4);
          const y = sea * (0.4 + 0.14 * a + 0.18 * j);
          const g = gradient(y - sea * 0.46, y, '#352a8000', j ? '#785aff50' : '#32edce72', '#6cffc900');
          c.globalAlpha = 0.58 + 0.22 * cos(x * 33 + t);
          poly(
            g,
            x * w,
            y,
            (x + 0.018) * w,
            y + sin(x * 12) * 2,
            (x + 0.105) * w,
            y - sea * 0.46,
            (x + 0.087) * w,
            y - sea * 0.46,
          );
        }
      }
      c.restore();
      const skyStars = restored(7) ? 210 : 140;
      for (let i = 1; i < skyStars; i++) {
        const x = random(i) * w,
          y = random(i + 451) * sea * 0.92;
        c.globalAlpha = 0.6 + 0.34 * sin(i + t * 1.7);
        if (i % 11) oval(x, y, i % 3 ? 0.9 : 1.5, 1.1, '#e6fcff');
        else star(x, y, 2.2 + random(i + 22) * 4, '#fff4c8');
      }
      c.globalAlpha = 1;
      // つきの やま（68）解決で満月、未解決は三日月
      const mx = w * 0.15,
        my = sea * 0.52,
        r = Math.min(u * 0.043, sea * 0.175);
      halo(mx, my, 3.2 * r, '#ffe1ae');
      if (restored(6)) {
        c.strokeStyle = '#ffd79e77';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(mx, my, r * 1.24, 0, tau);
        c.stroke();
        oval(mx, my, r, r, '#ffefb6');
      } else {
        c.fillStyle = '#fff1bb';
        c.beginPath();
        c.arc(mx, my, r, -0.35, 4.36);
        c.quadraticCurveTo(mx - r * 0.43, my + r * 0.53, mx + r * cos(-0.35), my + r * sin(-0.35));
        c.fill();
      }
      for (let j = 0; j < 2; j++) {
        c.beginPath();
        c.moveTo(0, sea);
        for (let i = 0; i <= 70; i++) {
          const x = i / 70;
          c.lineTo(
            w * x,
            sea -
              sea *
                (0.055 +
                  0.025 * cos(17 * x + j * 3) +
                  0.02 * sin(29 * x) +
                  0.012 * random(i) +
                  0.12 * Math.abs(x - 0.5) -
                  j * 0.038),
          );
        }
        c.lineTo(w, sea);
        c.fillStyle = j ? '#1b2650' : '#35376a';
        c.fill();
      }
    }
    // 湖まわりなど画面全域が陸地で覆われているときは、見えない海とさざ波をスキップ
    if (!talking && !overview) {
      const x0 = -cx / zoom - 2,
        x1 = (w - cx) / zoom + 2,
        y0 = -cy / zoom - 2,
        y1 = (h - cy) / zoom + 2;
      if (x0 >= 31 && x1 <= 142 && y0 >= 35 && y1 <= 118) return;
    }
    c.fillStyle = talking
      ? gradient(sea, h, '#48527d', '#1c3e68', '#0e2c4e', '#08172f')
      : gradient(0, h, '#0b1936', '#122c52', '#0a1b38');
    c.fillRect(0, sea, w, h - sea);
    // 夜の海面のさざ波（色ごとに1回のパスへバッチ化）
    for (let passIdx = 0; passIdx < 2; passIdx++) {
      c.fillStyle = passIdx ? '#ffe39a2a' : '#7ad8e835';
      c.beginPath();
      for (let i = passIdx; i < 54; i += 2) {
        const d = random(i + 271),
          y = sea + d * (h - sea);
        const x = random(i + 230) * w + sin(t + i) * 5;
        const rx = 3 + random(i + 538) * u * 0.032,
          ry = 0.7 + d * 0.7;
        c.moveTo(x + rx, y);
        c.ellipse(x, y, rx, ry, 0, 0, tau);
      }
      c.fill();
    }
    if (talking) {
      for (let j = 0; j < 2; j++) {
        c.fillStyle = j ? '#9ce8f552' : '#ffe89c66';
        c.beginPath();
        for (let i = 0; i < 20; i++) {
          const d = i / 20,
            x = (j ? 0.81 : 0.19) * w + sin(t * 2 + i * 8) * u * 0.03,
            y = sea + d * (h - sea) * 0.85,
            rx = u * (0.018 + 0.055 * random(i + 23)) * (1 - d);
          c.moveTo(x + rx, y);
          c.ellipse(x, y, rx, 1.4, 0, 0, tau);
        }
        c.fill();
      }
    }
  }

  function lighthouse(x, y, s, lit) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    oval(0, 3, 134, 8, '#7ad8e858');
    oval(0, 0, 126, 8, '#172142');
    poly('#131b38', -125, 0, -87, -24, -48, -29, -23, -46, 44, -33, 82, -16, 120, 0);
    poly('#33406d', -125, 0, -86, -24, -51, -28, -70, -6, -94, -9);
    for (let i = 0; i < 9; i++) {
      const a = i * 18 - 72,
        b = -14 - 14 * sin((i / 9) * Math.PI),
        z = 26 + random(i) * 44;
      for (let m = 0; m < 2; m++) {
        const l = b - z + m * z * 0.25;
        poly(i % 2 ? '#111d3c' : '#1b2b4d', a, l, a - 12 - m * 3, l + z * 0.58, a + 12 + m * 3, l + z * 0.58);
      }
    }
    poly('#f8e8c1', -26, -33, -15, -131, 14, -131, 25, -33);
    poly('#c75a4b', -22, -72, 18, -93, 21, -70, -24, -50);
    poly('#b94c47', -18, -112, 15, -129, 17, -108, -20, -89);
    c.fillStyle = '#182346';
    c.fillRect(-6, -54, 12, 21);
    c.fillRect(-23, -134, 46, 7);
    c.fillStyle = lit ? '#ffef98' : '#3a4b6b';
    c.fillRect(-14, -159, 28, 25);
    poly('#1b264a', -24, -159, 0, -181, 24, -159);
    if (lit) {
      c.save();
      c.translate(0, -146);
      c.rotate(sin(time * 0.9) * 0.35);
      c.fillStyle = 'rgba(255,242,175,0.22)';
      c.beginPath();
      c.moveTo(0, -10);
      c.lineTo(280, -68);
      c.lineTo(280, 68);
      c.lineTo(0, 10);
      c.closePath();
      c.fill();
      c.restore();
      halo(0, -146, 62, '#ffd966');
      star(0, -146, 20, '#fffbd3');
    } else {
      // 未解決時は霧が漂う
      for (let i = 0; i < 4; i++) {
        oval(sin(time * 0.4 + i * 2) * 85, -55 - i * 28, 120, 26, 'rgba(182,202,220,0.22)');
      }
    }
    star(0, -186, 9, '#ffd45e', 5);
    c.restore();
  }

  // 絵本パレットのアストラ（星を1つ取るごとに体の光が増え、6つの節目で大きな星が線で結ばれる）
  function whale(x, y, scale, ctxOverride = null, stateOverride = null) {
    const g = ctxOverride || c;
    const cnt = stateOverride ? stateOverride.count : count;
    const fnd = stateOverride ? stateOverride.found : found;
    const t = time;
    g.save();
    g.translate(x, y);
    g.scale(dir * scale, scale);
    g.rotate(0.045 * sin(t * 2.5));
    // 尾びれ
    g.save();
    g.translate(-46, -3);
    g.rotate((cnt >= 15 ? 0.32 : 0.05) * sin(t * 3.8));
    g.fillStyle = '#409eaf';
    g.strokeStyle = '#9ddace';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(5, 6);
    g.bezierCurveTo(-22, 6, -34, -13, -33, -25);
    g.quadraticCurveTo(-13, -25, -8, -10);
    g.quadraticCurveTo(-9, -31, 9, -35);
    g.quadraticCurveTo(18, -18, 5, 6);
    g.fill();
    g.stroke();
    g.restore();
    // 本体（絵本カラー・キャッシュ済みグラデーション）
    let bodyGrad = whaleBodyGrad;
    let bellyGrad = whaleBellyGrad;
    if (ctxOverride) {
      bodyGrad = g.createLinearGradient(0, -38, 0, 36);
      bodyGrad.addColorStop(0, '#8de3d3');
      bodyGrad.addColorStop(0.38, '#409eaf');
      bodyGrad.addColorStop(0.75, '#275d8a');
      bodyGrad.addColorStop(1, '#1a3e6c');
      bellyGrad = g.createLinearGradient(0, 8, 0, 38);
      bellyGrad.addColorStop(0, '#fff3cf');
      bellyGrad.addColorStop(1, '#c7dfd2');
    }
    g.fillStyle = bodyGrad;
    g.strokeStyle = '#c1ebd9';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-62, -10);
    g.bezierCurveTo(-24, 9, -35, -42, 15, -38);
    g.bezierCurveTo(78, -35, 74, 38, 13, 34);
    g.quadraticCurveTo(-39, 33, -62, -10);
    g.fill();
    g.stroke();
    // お腹
    g.fillStyle = bellyGrad;
    g.beginPath();
    g.moveTo(-33, 17);
    g.quadraticCurveTo(16, 23, 58, 3);
    g.bezierCurveTo(50, 39, -2, 45, -33, 17);
    g.fill();
    // 目とほっぺと口
    g.fillStyle = '#0d1b35';
    g.beginPath();
    g.ellipse(24, -6, 5, cnt < 3 ? 1.2 : 6, 0, 0, tau);
    g.fill();
    if (cnt >= 3) {
      g.fillStyle = '#ffefd0';
      g.beginPath();
      g.ellipse(25.5, -8, 1.8, 2, 0, 0, tau);
      g.fill();
    }
    g.fillStyle = '#ffa49eaa';
    g.beginPath();
    g.ellipse(19, 4, 7, 3.4, 0, 0, tau);
    g.fill();
    g.strokeStyle = '#183653';
    g.lineWidth = 2.4;
    g.beginPath();
    if (cnt < 8) g.arc(42, 7, 5, 3.4, 6.1);
    else g.arc(42, 0, 5, 0.15, 3);
    g.stroke();
    // 胸びれ
    g.save();
    g.translate(-5, 10);
    g.rotate(-0.55 + sin(t * 3.5) * 0.22);
    g.fillStyle = '#275d8a';
    g.strokeStyle = '#82c8cc';
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(-10, 0, 17, 7.5, 0, 0, tau);
    g.fill();
    g.stroke();
    g.restore();

    // 見つけた星1つごとに体の光点が1つ増える（1回のパスにバッチ化して高速描画）
    if (cnt > 0 && fnd) {
      g.fillStyle = '#fff4b0';
      g.beginPath();
      for (let i = 0; i < 100; i++) {
        if (!fnd[i]) continue;
        const [bx, by] = bodyStars[i];
        const r = 1.15 + 0.45 * sin(t * 2.5 + i);
        g.moveTo(bx + r, by);
        g.arc(bx, by, r, 0, tau);
      }
      g.fill();
    }
    // 6つの大きな星は節目（3・8・15・25・40・60）で灯り、線で結ばれる
    const litBig = MILESTONES.filter((m) => cnt >= m).length;
    if (litBig > 0) {
      if (litBig > 1) {
        g.strokeStyle = '#fff0b2bb';
        g.lineWidth = 1.3;
        g.beginPath();
        for (let i = 0; i < litBig; i++) {
          const [dx, dy] = bodyDots[i];
          i ? g.lineTo(dx, dy) : g.moveTo(dx, dy);
        }
        g.stroke();
      }
      for (let i = 0; i < litBig; i++) {
        const [dx, dy] = bodyDots[i];
        const sr = i === 3 ? 6.5 : 4.6;
        g.fillStyle = '#fff6b8';
        g.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4;
          const d = j % 2 ? sr * 0.3 : sr;
          j ? g.lineTo(dx + sin(a) * d, dy - cos(a) * d) : g.moveTo(dx + sin(a) * d, dy - cos(a) * d);
        }
        g.fill();
      }
    }
    g.restore();
  }

  // やさしい黒いクジラ（くもの にわ・98番解決で星が灯って仲直り）
  function shadowWhale(x, y, scale, friendly = false) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(0.04 * sin(time * 2.2 + 1));
    const g = shadowWhaleGrad;
    // 尾びれ
    c.save();
    c.translate(-46, -2);
    c.rotate((friendly ? 0.28 : 0.08) * sin(time * 3.4));
    c.fillStyle = g;
    c.strokeStyle = '#bba3d9';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(5, 6);
    c.bezierCurveTo(-22, 6, -34, -13, -33, -25);
    c.quadraticCurveTo(-13, -25, -8, -10);
    c.quadraticCurveTo(-9, -31, 9, -35);
    c.quadraticCurveTo(18, -18, 5, 6);
    c.fill();
    c.stroke();
    c.restore();
    // 本体
    c.fillStyle = g;
    c.strokeStyle = '#c4ade2';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-60, -8);
    c.bezierCurveTo(-24, 9, -34, -40, 15, -36);
    c.bezierCurveTo(74, -33, 70, 36, 12, 33);
    c.quadraticCurveTo(-38, 32, -60, -8);
    c.fill();
    c.stroke();
    // やさしい目
    oval(24, -6, 5.2, friendly ? 6 : 4, '#ffe194');
    oval(25, -6, 2.2, friendly ? 2.8 : 2, '#2a1638');
    if (friendly) oval(26.5, -8.5, 1.4, 1.4, '#ffffff');
    oval(19, 4, 6.5, 3, '#d68cc288');
    c.strokeStyle = '#d8c7ef';
    c.lineWidth = 2.2;
    c.beginPath();
    if (friendly) c.arc(40, 2, 5, 0.15, 3);
    else c.arc(40, 9, 5, 3.4, 6.1);
    c.stroke();
    if (friendly) {
      const sd = [
        [-28, -4],
        [-14, -14],
        [0, -18],
        [14, -10],
        [-4, -2],
      ];
      c.strokeStyle = '#ffeaa899';
      c.lineWidth = 1.3;
      c.beginPath();
      sd.forEach(([sx, sy], i) => (i ? c.lineTo(sx, sy) : c.moveTo(sx, sy)));
      c.stroke();
      sd.forEach(([sx, sy]) => star(sx, sy, 4.5, '#fff4b0'));
    }
    c.restore();
  }

  function constellation(points, x, y, k, light) {
    c.lineWidth = light ? 3 : 1.4;
    c.strokeStyle = light ? '#fff3ae' : '#dafdff92';
    c.lineJoin = 'round';
    c.beginPath();
    for (const [a, b] of points) c.lineTo(x + a * k, y + b * k);
    c.stroke();
    for (const [a, b] of points) {
      const px = x + a * k,
        py = y + b * k;
      if (light) halo(px, py, 16, '#ffa635');
      star(px, py, light ? 7 + sin(time * 3 + a * 8) * 2 : 3, light ? '#fff9c4' : '#fffdeb');
    }
  }

  function tree(x, y, i) {
    const lit = i % 2 === 0;
    const sp = makeSprite(lit ? 'tree1' : 'tree0', 112, 128, (g) => {
      g.translate(56, 110);
      g.fillStyle = '#0a142e66';
      g.beginPath();
      g.ellipse(0, 0, 39, 13, 0, 0, tau);
      g.fill();
      g.fillStyle = '#33243e';
      g.fillRect(-7, -62, 14, 62);
      for (let j = 0; j < 3; j++) {
        const a = -36 - j * 23,
          r = 42 - j * 7;
        g.fillStyle = '#0d2239';
        g.beginPath();
        g.ellipse(0, a, r, r * 0.7, 0, 0, tau);
        g.fill();
        g.fillStyle = ['#11354c', '#184b5f', '#256c78'][j];
        g.beginPath();
        g.ellipse(0, a - 7, r, r * 0.64, 0, 0, tau);
        g.fill();
        g.fillStyle = '#79d6c635';
        g.beginPath();
        g.ellipse(-10, a - 14, r * 0.5, r * 0.24, 0, 0, tau);
        g.fill();
      }
      if (lit) {
        g.fillStyle = '#ffeaa0';
        g.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4,
            d = k % 2 ? 1.3 : 4.5;
          k ? g.lineTo(14 + sin(a) * d, -58 - cos(a) * d) : g.moveTo(14 + sin(a) * d, -58 - cos(a) * d);
        }
        g.fill();
      }
    });
    c.drawImage(sp, x - 56, y - 110);
  }

  const me = { ...start, face: 1, wk: 0 },
    peers = new Map(),
    visited = new Set([1]),
    bursts = [];
  const title = root.querySelector('h2');
  const sheet = document.createElement('section');
  sheet.className = 'sheet';
  sheet.hidden = true;
  root.append(sheet);

  const goal = document.createElement('div');
  goal.className = 'goal';
  goal.hidden = true;
  goal.append(document.createElement('b'), document.createElement('span'));
  root.append(goal);
  const missions = createMissions({
    me,
    tile: 42,
    pen: { c, oval, star, halo, icon, label, poly },
    available: (s) => available(s),
    find: (s) => find(s),
    walk: (p, avoid) => go(p, null, avoid),
    halt() {
      const moving = path.length > 0;
      path = [];
      job = null;
      if (moving) moveNow();
      return moving;
    },
    tone: (f, d) => {
      try {
        sound?.tone?.(f, d, 'sine', 0.13);
      } catch {}
    },
    panel(name, text) {
      const on = goal.hidden;
      goal.hidden = !name;
      if (name && text) {
        goal.firstChild.textContent = '⭐ ' + name;
        goal.lastChild.textContent = text;
      }
      if (on !== goal.hidden || !name) ui();
    },
  });

  let w,
    h,
    unit,
    sea,
    zoom,
    cx,
    cy,
    time = 0,
    lastTime,
    dir = 1;
  let count = 0,
    found = {},
    online = false,
    overview = false,
    area = 1,
    path = [],
    job = null,
    moveAt = 0;
  let last = '',
    nextGo = null,
    frozen = false;
  let hint = '',
    until = 0,
    story = -1,
    challenge = null,
    activePuzzle = null,
    pending = null,
    drawMode = false;
  let selected = -1,
    trail = [],
    book = [];

  const key = 'astra-v1-' + room;
  try {
    const data = JSON.parse(localStorage.getItem(key));
    const valid = (a) =>
      Array.isArray(a) &&
      a.length <= 80 &&
      a.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
    if (Array.isArray(data?.book)) book = data.book.filter(valid).slice(-24);
    if (valid(data?.trail)) trail = data.trail;
    selected = book.length - 1;
  } catch {}
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ book, trail }));
    } catch {
      tell('せいざを ほぞん できなかったよ');
    }
  }
  const say = (a, data = {}) => send({ t: 'astra', a, ...data });
  const tell = (s, d = 3) => {
    hint = s;
    until = time + d;
  };
  const distance = (p, q = me) => Math.hypot(p.x - q.x, p.y - q.y);
  const available = (s) => canOpen(s, found, count);

  let talking = false,
    read = -1,
    helpTimer;
  const introKey = key + '-intro';
  const endingKey = key + '-ending';
  let seenIntro = false,
    seenEnding = false,
    introTried = false,
    opening = null,
    bookModPromise = null,
    bookMod = null,
    puzzleModPromise = null,
    puzzleMod = null;

  const loadBook = () => {
    if (bookMod) return Promise.resolve(bookMod);
    bookModPromise ||= import('./astra-book.js?v=2').then((m) => (bookMod = m));
    return bookModPromise;
  };
  const loadPuzzles = () => {
    if (puzzleMod) return Promise.resolve(puzzleMod);
    puzzleModPromise ||= import('./astra-puzzles.js?v=4').then((m) => (puzzleMod = m));
    return puzzleModPromise;
  };

  try {
    read = Number(localStorage.getItem(key + '-heard') ?? -1);
    seenIntro = localStorage.getItem(introKey) === '1';
    seenEnding = localStorage.getItem(endingKey) === '1';
  } catch {}
  if (!seenIntro) {
    root.classList.add('intro-wait');
    loadBook().catch(() => {});
  }
  function markIntroSeen() {
    seenIntro = true;
    try {
      localStorage.setItem(introKey, '1');
    } catch {}
  }
  function markEndingSeen() {
    seenEnding = true;
    try {
      localStorage.setItem(endingKey, '1');
    } catch {}
  }

  // 成長演出の小窓（3・8・15・25・40・60個）
  let pipEl = null,
    pipTimer = 0,
    pendingMilestone = null;
  function clearPip() {
    clearTimeout(pipTimer);
    pipTimer = 0;
    if (pipEl) {
      pipEl.remove();
      pipEl = null;
    }
  }
  function showMilestonePip(m) {
    if (!root.isConnected || opening) return;
    if (!sheet.hidden) {
      pendingMilestone = m;
      return;
    }
    clearPip();
    const isWake = m === 3;
    const el = document.createElement('div');
    el.className = 'pip' + (isWake ? ' big' : '');
    const cv = document.createElement('canvas');
    cv.width = 480;
    cv.height = isWake ? 240 : 190;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, cv.height);
    bg.addColorStop(0, '#0e1d42');
    bg.addColorStop(1, '#1e4268');
    g.fillStyle = bg;
    g.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 36; i++) {
      g.fillStyle = '#fff4c288';
      g.beginPath();
      g.arc(random(i + m) * cv.width, random(i + 80) * cv.height * 0.65, 1.5, 0, tau);
      g.fill();
    }
    whale(cv.width * 0.5, cv.height * 0.58, isWake ? 2.2 : 1.75, g, { count, found });
    const stIdx = stage(m);
    const pEl = document.createElement('p');
    pEl.textContent = '🐋 ' + steps[stIdx][1];
    const sm = document.createElement('small');
    sm.textContent = `★ ${count} / 100　アストラの ほしが ひとつ ともったよ`;
    el.append(cv, pEl, sm);
    el.onclick = clearPip;
    root.append(el);
    pipEl = el;
    pipTimer = setTimeout(clearPip, isWake ? 3400 : 2700);
  }

  const audioSrc = new URL('./astra-opening.m4a?v=1', import.meta.url).href;
  function closeOpening(mark = false) {
    if (!opening) {
      root.classList.remove('intro-wait', 'intro-open');
      return;
    }
    const cur = opening;
    opening = null;
    document.removeEventListener('visibilitychange', cur.onVis);
    if (cur.audio) {
      try {
        cur.audio.pause();
        cur.audio.removeAttribute('src');
        cur.audio.load();
      } catch {}
    }
    cur.el.remove();
    for (const v of cur.pages) v.width = v.height = 0;
    root.classList.remove('intro-wait', 'intro-open');
    if (mark) {
      if (cur.mode === 'intro') {
        markIntroSeen();
        if (count >= 100) markEndingSeen();
      } else if (cur.mode === 'ending') {
        markEndingSeen();
      }
    }
    if (cur.mode === 'intro' && online && root.isConnected) {
      tell(count ? '🐋 ' + steps[story][1] : '🐋 たすけて…　すぐ そこに いるよ', 6);
    }
  }

  // mode: 'intro' | 'replay' | 'ending' | 'current'
  function startOpening(mod, mode) {
    if (!root.isConnected) return;
    closeOpening(false);
    clearPip();
    close();
    root.classList.remove('intro-wait');
    root.classList.add('intro-open');
    const el = document.createElement('section');
    el.className = 'opening';
    el.setAttribute('aria-label', 'アストラの ほしぞらじま えほん');
    const cv = document.createElement('canvas');
    cv.width = 1600;
    cv.height = 900;
    const hud = document.createElement('div');
    hud.className = 'hud';
    const soundBtn = document.createElement('button');
    soundBtn.textContent = '🔊 おとを だす';
    soundBtn.hidden = true;
    const spacer = document.createElement('span');
    spacer.className = 'spacer';
    const skipBtn = document.createElement('button');
    const epilogueOnly = mode === 'ending' || mode === 'current';
    skipBtn.textContent =
      mode === 'intro' ? '⏭️ とばす' : mode === 'ending' ? '⛵ しまへ もどる' : '✕ とじる';
    if (mode === 'ending') skipBtn.classList.add('gold');
    skipBtn.onclick = () => closeOpening(true);
    hud.append(soundBtn, spacer, skipBtn);
    const meter = document.createElement('div');
    meter.className = 'meter';
    const fill = document.createElement('i');
    meter.append(fill);
    if (epilogueOnly) meter.hidden = true;
    el.append(cv, hud, meter);
    root.append(el);
    const pages = [cv];
    const render = mod.createBook(
      cv,
      () => {
        const v = document.createElement('canvas');
        pages.push(v);
        return v;
      },
      () => ({ count, found }),
    );
    const audio = epilogueOnly ? null : new Audio(audioSrc);
    if (audio) {
      audio.preload = 'auto';
      audio.playsInline = true;
    }
    const startSec = epilogueOnly ? mod.BOOK_DURATION : 0;
    const state = {
      el,
      pages,
      cv,
      render,
      mod,
      audio,
      fill,
      skipBtn,
      soundBtn,
      mode,
      epilogueOnly,
      t: startSec,
      audioOn: false,
      endedAudio: epilogueOnly,
      lastMs: 0,
      onVis: () => {
        if (!opening || opening !== state) return;
        if (document.hidden) {
          state.lastMs = 0;
          if (state.audioOn && audio) audio.pause();
        } else if (state.audioOn && audio && !state.endedAudio && state.t < mod.BOOK_DURATION) {
          audio.play().catch(() => {});
        }
      },
    };
    if (audio) {
      audio.onended = () => {
        state.endedAudio = true;
        state.t = Math.max(state.t, mod.BOOK_DURATION);
      };
    }
    const tryPlayAudio = () => {
      if (!audio || state.endedAudio || state.t >= mod.BOOK_DURATION) return;
      try {
        audio.currentTime = Math.min(state.t, mod.BOOK_DURATION - 0.1);
      } catch {}
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (opening !== state) return;
          state.audioOn = true;
          soundBtn.hidden = true;
        }).catch(() => {
          if (opening !== state) return;
          state.audioOn = false;
          soundBtn.hidden = false;
        });
      }
    };
    soundBtn.onclick = tryPlayAudio;
    document.addEventListener('visibilitychange', state.onVis);
    opening = state;
    render(startSec);
    tryPlayAudio();
  }

  function openBook(mode = 'replay') {
    if (bookMod) {
      startOpening(bookMod, mode);
      return;
    }
    loadBook()
      .then((mod) => {
        if (!root.isConnected) return;
        if (mode === 'intro' && seenIntro) return;
        startOpening(mod, mode);
      })
      .catch((e) => {
        console.error(e);
        root.classList.remove('intro-wait');
        if (mode === 'intro' && online) tell(count ? '🐋 ' + steps[story][1] : '🐋 たすけて…　すぐ そこに いるよ', 6);
      });
  }

  function stepOpening(ms) {
    const s = opening;
    if (!s) return;
    const dt = s.lastMs ? Math.min(0.1, (ms - s.lastMs) / 1000) : 0;
    s.lastMs = ms;
    const total = s.mod.bookDuration(count);
    if (!document.hidden) {
      if (s.audioOn && s.audio && !s.endedAudio && !s.audio.paused && s.t < s.mod.BOOK_DURATION) {
        if (Number.isFinite(s.audio.currentTime) && s.audio.currentTime > s.t) s.t = s.audio.currentTime;
        else s.t += dt;
      } else {
        s.t += dt;
      }
    }
    const inEpilogue = count > 0 && s.t >= s.mod.BOOK_DURATION;
    if (inEpilogue && !s.epilogueOnly) {
      s.soundBtn.hidden = true;
      s.skipBtn.textContent = s.mode === 'intro' ? '⛵ しまへ おりる' : '✕ とじる';
      s.skipBtn.classList.toggle('gold', s.mode === 'intro');
    }
    if (!s.epilogueOnly) s.fill.style.width = Math.min(100, (s.t / total) * 100).toFixed(2) + '%';
    s.render(s.t);
    // 結末（ending）や現在ページ閲覧（current）や100個到達時は自動で閉じず、ボタンで閉じる
    const keepOpen = s.epilogueOnly || count >= 100;
    if (!keepOpen && s.t >= total) closeOpening(true);
  }

  const pictures = [
    ['🌠', '➜', '🐋💧'],
    ['⭐', '➜', '👀'],
    ['🌷', '🐋', '💕'],
    ['🐋', '➜', '✨'],
    ['🐋', '💦', '🌈'],
    ['🌊', '🐋', '🌊'],
    ['🐋', '➜', '☁️'],
    ['🔭', '➜', '🌌'],
    ['🎉', '🐋', '🎆'],
  ];
  const lines = [
    'そらから おちて ほしが ばらばら…\nいっしょに さがして くれる？',
    'きみの ほし、みえたよ！\nもう すこし あつめたいな',
    'みて！ きみが あるいた ところに\nおはなが さいたよ',
    'しっぽが うごいたよ！\nもりの ほたるも ひかってる',
    'ぷしゅーっ！ わたしの しおふきで\nにじが できたよ',
    'すいすい およげるように なったよ！\nみずうみが とっても きもちいいの',
    'とべたよ！ こんどは わたしも\nくもの にわまで ついていくよ',
    'きらきらを つないで みよう！\nどんな せいざに なるかな？',
    'ぜんぶの ほしが もどったよ！\nわたしと あそんで くれて ありがとう',
  ];

  const close = () => {
    clearTimeout(helpTimer);
    if (activePuzzle) {
      activePuzzle.destroy();
      activePuzzle = null;
    }
    talking = false;
    root.classList.remove('talking');
    sheet.hidden = true;
    sheet.replaceChildren();
    challenge = null;
    if (pendingMilestone !== null) {
      const m = pendingMilestone;
      pendingMilestone = null;
      showMilestonePip(m);
    }
  };
  function dialog(text) {
    close();
    sheet.hidden = false;
    button(sheet, '×', close).className = 'x';
    const p = document.createElement('p');
    p.textContent = text;
    sheet.append(p);
    return p;
  }
  function back() {
    if (opening) return closeOpening(true);
    if (pipEl) return clearPip();
    if (!sheet.hidden) return close();
    if (missions.active) return missions.stop();
    if (overview || drawMode) {
      overview = drawMode = false;
      ui();
      return;
    }
    exit();
  }
  function exit() {
    closeOpening(false);
    clearPip();
    close();
    say('out');
    root.remove();
    // iPad は画面から外しただけだと絵の置き場がしばらく残るので、大きさを0にして手放す
    for (const v of [canvas, terrain, ...glowCache.values(), ...decorCache.values()]) v.width = v.height = 0;
    for (const e of emojiCache.values()) e.cv.width = e.cv.height = 0;
    for (const l of labelCache.values()) l.cv.width = l.cv.height = 0;
    glowCache.clear();
    decorCache.clear();
    emojiCache.clear();
    labelCache.clear();
    leave();
  }
  function resume() {
    say('in');
  }
  function offline() {
    online = false;
    pending = null;
    path = [];
    job = null;
    reveal = nextGo = null;
    missions.stop();
    if (!opening) root.classList.remove('intro-wait');
    close();
    ui();
  }
  const moveNow = () => {
    say('move', { x: +me.x.toFixed(2), y: +me.y.toFixed(2) });
    moveAt = time + 0.18;
  };

  // 大きな場面は、パズル・会話・絵本・歩いている途中には割りこまず、終わってから順に見せる
  const scenes = [];
  function nextScene() {
    if (!scenes.length || !online || opening || pipEl || reveal || !sheet.hidden || path.length || pending !== null) return;
    scenes.shift()();
  }

  function showReconcile() {
    const p = dialog('くろい くじら「きらきらが ほしかったの。ごめんね」\nアストラ「いっしょに ひかろう」\nくろい くじら「ありがとう。もう さみしくないよ」');
    const row = document.createElement('div');
    row.className = 'pictures';
    for (const sym of ['🐋', '✨', '🌟']) {
      const sp = document.createElement('span');
      sp.textContent = sym;
      row.append(sp);
    }
    p.prepend(row);
    button(sheet, '❤️ よかったね', close, true);
  }

  function talkShadowWhale() {
    const solvedCloud = [94, 95, 96, 97].filter((i) => found[i]).length;
    if (restored(9)) {
      showReconcile();
      return;
    }
    const msg =
      solvedCloud === 0
        ? 'くろい くじら「……きらきらが ほしかったの。\nでも ぼくだけ まっくらなんだ……」'
        : solvedCloud < 4
          ? `くろい くじら「すこしずつ ちかづいて きたよ……\nくもの パズル、あと ${4 - solvedCloud}つ かな」`
          : 'くろい くじら「ぼくにも ほしを わけて くれるの……？」';
    const p = dialog(msg);
    const row = document.createElement('div');
    row.className = 'pictures';
    for (const sym of ['☁️', '🐋', '✨']) {
      const sp = document.createElement('span');
      sp.textContent = sym;
      row.append(sp);
    }
    p.prepend(row);
    button(sheet, '⭐ さがす', () => {
      close();
      guide();
    }, true);
  }

  function message(m) {
    if (m.a === 'far') {
      exit();
      notice('おおきな ふなつきばから でかけよう');
      return;
    }
    if (m.a === 'in') {
      found = m.found;
      count = Object.keys(found).length;
      online = true;
      visited.clear();
      visited.add(1);
      area = 1;
      peers.clear();
      reveal = nextGo = null;
      missions.stop();
      for (const [pid, p] of m.all) if (pid !== id) peers.set(pid, p);
      Object.assign(me, start);
      overview = false;
      path = [];
      job = null;
      story = stage(count);
      ui();
      if (!seenIntro && !introTried) {
        introTried = true;
        openBook('intro');
      } else if (count >= 100 && !seenEnding) {
        root.classList.remove('intro-wait');
        openBook('ending');
      } else {
        root.classList.remove('intro-wait');
        tell(count ? '🐋 ' + steps[story][1] : '🐋 たすけて…　すぐ そこに いるよ', 6);
      }
    }
    if (m.a === 'left') peers.delete(m.id);
    if (m.a === 'move' || m.a === 'warp') {
      if (m.id !== id) {
        peers.set(m.id, m);
        return;
      }
      Object.assign(me, { x: m.x, y: m.y });
      path = [];
      job = null;
      overview = false;
      for (const z of m.seen || []) visited.add(z);
      area = zoneAt(me.x, me.y);
      ui();
      tell(zones[area].icon + ' ' + zones[area].name);
      if (nextGo) {
        const s = nextGo;
        nextGo = null;
        head(s);
      }
    }
    if (m.a === 'sync') {
      if (pending !== null && !m.found[pending]) tell('もういちど ためしてね');
      found = m.found;
      count = Object.keys(found).length;
      pending = null;
      ui();
    }
    if (m.a === 'found' && !found[m.i]) {
      const s = stars[m.i],
        beforeCount = count,
        before = stage(count);
      found[m.i] = m.who;
      count++;
      if (pending === m.i) pending = null;
      if (challenge === m.i) close();
      if (job?.id === m.i) {
        job = null;
        path = [];
      }
      if (!opening) bursts.push({ s, t: time, remote: m.who.id !== id });
      if (m.who.id === id) last = s.kind;
      if (!opening) tell(m.who.av + '　★ ' + count + ' / 100');
      if (s.kind === 'sky') {
        memory = s.z;
        selected = -1;
        if (!opening) tell(shapes[s.z][1] + ' ' + shapes[s.z][0] + 'ざを みつけた！', 5);
      }
      if (s.k === 8 && !opening && area === s.z && !missions.active && !overview) {
        reveal = { z: s.z, t: time, lit: false };
        path = [];
        job = null;
      } else if (s.k === 8 && !opening) tell('✨ ' + zones[s.z].name + ' に ひかりが もどったよ！', 5);
      if (s.id === 98) scenes.push(showReconcile);
      if (stage(count) > before) {
        story = stage(count);
        const hitMilestone = MILESTONES.find((v) => beforeCount < v && count >= v);
        if (hitMilestone && !opening) {
          if (reveal) scenes.unshift(() => showMilestonePip(hitMilestone));
          else showMilestonePip(hitMilestone);
        } else if (!opening) {
          tell('🐋 ' + steps[story][1], 5);
        }
      }
      ui();
      if (count >= 100) scenes.push(() => seenEnding || openBook('ending'));
    }
  }

  function regionCount(z) {
    return stars.filter((s) => s.z === z && found[s.id]).length;
  }

  function ui() {
    top.replaceChildren();
    bar.replaceChildren();
    button(top, '⛵ かえる', exit);
    button(top, overview ? '＋ もどる' : '🗺️ ちず', () => {
      overview = !overview;
      if (overview) {
        path = [];
        job = null;
        moveNow();
        tell('✦ は ワープ　ほかは あるいて いくよ');
      }
      ui();
    });
    title.innerHTML = '<small>★ ' + count + ' / 100　☰ いちらん</small>' + zones[area].name + '　' + regionCount(area) + '/10';
    if (!online) {
      button(bar, 'つないで いるよ…', resume);
      return;
    }
    if (overview) {
      button(bar, '⭐ いちらん', () => starList(area));
      button(bar, '🐋 みずうみへ', () => {
        overview = false;
        ui();
        if (visited.has(1)) say('warp', { z: 1 });
        else go(gate(zones[1]), { talk: true });
      });
      return;
    }
    if (drawMode) {
      button(
        bar,
        '★ おく',
        () => {
          const p = [(me.x - 84) / 168, (me.y - 79) / 168],
            end = trail.at(-1);
          if (end && Math.hypot(p[0] - end[0], p[1] - end[1]) < 0.006) return tell('すこし あるこう');
          if (trail.length < 80) trail.push(p);
          save();
          ui();
        },
        true,
      );
      if (trail.length)
        button(bar, '↶', () => {
          trail.pop();
          save();
          ui();
        });
      if (trail.length >= 3)
        button(
          bar,
          'そらへ',
          () => {
            book.push(trail);
            if (book.length > 24) book.shift();
            selected = book.length - 1;
            memory = -1;
            trail = [];
            save();
            drawMode = false;
            ui();
            tell('🐋 おはなし して そらを みよう');
          },
          true,
        );
      button(bar, 'もどる', () => {
        drawMode = false;
        ui();
      });
      return;
    }
    const talk = button(bar, '🐋 ' + count + '/100', () => whaleStory(stage(count)));
    if (read < stage(count)) talk.classList.add('new');
    if (missions.active) {
      button(bar, '💡 おしえて', () => missions.guide(), true);
      button(bar, 'やめる', () => missions.stop());
    } else if (count < 100) button(bar, '⭐ さがす', guide, true);
    if (count >= 80)
      button(bar, '✧ せいざ', () => {
        drawMode = true;
        ui();
      });
  }

  function whaleStory(i) {
    const bubble = dialog(lines[i]);
    const scene = document.createElement('div');
    scene.className = 'pictures';
    for (const symbol of pictures[i]) {
      const item = document.createElement('span');
      item.textContent = symbol;
      scene.append(item);
    }
    bubble.prepend(scene);
    talking = true;
    root.classList.add('talking');
    path = [];
    job = null;
    moveNow();
    until = 0;
    read = Math.max(read, i);
    try {
      localStorage.setItem(key + '-heard', String(read));
    } catch {}
    ui();
    if (i > 0) button(sheet, '◀', () => whaleStory(i - 1));
    if (distance(zones[1]) > 11 && count < 60)
      button(sheet, '🐋 あいに いく', () => {
        close();
        go(gate(zones[1]), { talk: true });
      });
    if (count < 100)
      button(
        sheet,
        '⭐ さがす',
        () => {
          close();
          guide();
        },
        true,
      );
    else button(sheet, '❤️', close, true);
    if (i < stage(count)) button(sheet, '▶', () => whaleStory(i + 1));
    button(sheet, '📖 えほん', () => {
      close();
      openBook('replay');
    });
    if (count >= 1)
      button(sheet, '✨ いまの ページ', () => {
        close();
        openBook('current');
      });
    if (book.length || shapes.some((_, j) => found[j * 10 + 9])) button(sheet, '✧ せいざ', nextSky);
    if (count >= 60 && area !== 9)
      button(sheet, '☁️ くもの にわ', () => {
        close();
        say('warp', { z: 9 });
      });
  }

  function go(p, task = null, avoid = []) {
    if (!online) return;
    if (p.y < 25 !== me.y < 25) {
      if (count < 60) return tell('★ 60 で くもの にわへ');
      return say('warp', { z: p.y < 25 ? 9 : 1 });
    }
    path = route(me, p, count, avoid);
    job = task;
    if (!path.length) arrive();
  }
  // 星のある所（島の上のお題は、はじまりの立てふだ）へ向かう。雲の上と下は、ワープしてから続きを歩く
  const spotOf = (s) => (s.kind === 'world' ? missions.postOf(s) : s);
  function head(s) {
    if (s.z !== area && (s.z === 9 || area === 9 || visited.has(s.z))) {
      nextGo = s;
      return say('warp', { z: visited.has(s.z) || s.z === 9 ? s.z : 1 });
    }
    tell('⭐ ' + nameOf(s), 4);
    go(spotOf(s), s);
  }
  function guide() {
    if (reveal) return;
    const s = nextStar(me, area, found, count, last);
    if (s) head(s);
  }

  // 100個の星の名前。まだの星を選ぶと、そこまで歩いていく
  function starList(z) {
    dialog('').remove();
    const row = document.createElement('div');
    row.className = 'turn';
    sheet.append(row);
    button(row, '◀', () => starList((z + 9) % 10));
    const name = document.createElement('b');
    name.textContent = `${zones[z].icon} ${zones[z].name}　${regionCount(z)}/10`;
    row.append(name);
    button(row, '▶', () => starList((z + 1) % 10));
    const list = document.createElement('div');
    list.className = 'list';
    sheet.append(list);
    for (const s of stars.filter((v) => v.z === z)) {
      const got = found[s.id],
        open = available(s);
      const b = button(list, '', () => {
        if (got) return tell('⭐ ' + nameOf(s) + '　' + got.av);
        if (s.need > count) return tell('★ 60 で くもの にわへ');
        if (!open) return tell('ひとつ まえの ほしを さきに みつけよう');
        close();
        overview = false;
        missions.stop();
        ui();
        head(s);
      });
      b.className = got ? 'got' : open ? '' : 'shut';
      const mark = document.createElement('i');
      mark.textContent = got ? got.av : open ? '☆' : '🔒';
      b.append(mark, `${s.k + 1}　${nameOf(s)}`);
    }
  }
  title.onclick = () => online && !reveal && starList(area);

  function find(s, answer) {
    if (!online || !available(s) || pending !== null) return;
    moveNow();
    pending = s.id;
    say('find', { i: s.id, answer });
    close();
  }

  function interact(s) {
    if (!available(s) || pending !== null) return;
    const game = puzzle(s);
    if (!game) {
      find(s);
      return;
    }
    close();
    sheet.hidden = false;
    challenge = s.id;
    loadPuzzles()
      .then((mod) => {
        if (challenge !== s.id || !root.isConnected || !available(s)) return;
        activePuzzle = mod.mountPuzzle(sheet, s, game, {
          zone: zones[s.z],
          sound,
          onSolve: (answer) => find(s, answer),
          onClose: close,
        });
        frozen = false;
      })
      .catch((e) => {
        console.error(e);
        close();
        tell('もういちど タッチしてね');
      });
  }

  function arrive() {
    const task = job;
    job = null;
    moveNow();
    if (task?.talk) {
      tell('🐋 タッチして おはなし しよう');
      bursts.push({ s: { x: 84, y: 79 }, t: time });
    } else if (task?.kind === 'world') {
      if (available(task) && distance(spotOf(task)) < 1.6 && missions.active?.s !== task) {
        if (task.id === 10) find(task);
        else missions.start(task);
      }
    } else if (task && distance(task) < 1.6) interact(task);
  }

  function move(dt) {
    if (!online) return;
    const moving = path.length > 0;
    let speed = dt * 7.4 * missions.pace;
    while (path.length && speed > 0) {
      const p = path[0],
        d = distance(p),
        f = Math.min(speed, d);
      if (Math.abs(p.x - me.x) > 0.01) me.face = Math.sign(p.x - me.x);
      if (d <= speed) {
        Object.assign(me, p);
        path.shift();
      } else {
        me.x += ((p.x - me.x) * f) / d;
        me.y += ((p.y - me.y) * f) / d;
      }
      speed -= f;
      me.wk += f;
      if (!path.length) arrive();
    }
    if (!path.length) me.wk = 0;
    else if (time >= moveAt) moveNow();
    const z = zoneAt(me.x, me.y);
    if (z !== area) {
      area = z;
      visited.add(z);
      moveNow();
      ui();
      tell(zones[z].icon + ' ' + zones[z].name);
    }
    if (sheet.hidden && !overview) missions.step(dt, moving, time);
  }

  const tile = 42;
  const terrain = document.createElement('canvas'),
    scale = 16;
  terrain.width = W * scale;
  terrain.height = H * scale;
  const trails = islandTrails();
  const reserved = new Uint8Array(W * H);
  for (const path of trails)
    for (const { x, y } of path)
      for (let j = -1; j <= 1; j++) reserved.fill(1, (y + j) * W + x - 1, (y + j) * W + x + 2);

  function drawTerraces(g) {
    for (const [left, right, top, height, stairs] of terraces) {
      const lip = top - 0.5;
      const rock = g.createLinearGradient(0, lip, 0, lip + height);
      rock.addColorStop(0, '#63597d');
      rock.addColorStop(0.55, '#403959');
      rock.addColorStop(1, '#201f41');
      for (let x = left; x <= right; x++) {
        for (let j = top; j < top + height; j++) reserved[j * W + x] = 1;
        if (river(x, top)) continue;
        const u = x - 0.5;
        if (stairs.includes(x)) {
          g.fillStyle = '#47364a';
          g.fillRect(u, lip, 1, height);
          for (let j = 0; j < height * 4; j++) {
            g.fillStyle = j % 2 ? '#c7a77e' : '#dbbf91';
            g.fillRect(u, lip + j / 4, 1, 0.17);
            g.fillStyle = '#ffe0a1';
            g.fillRect(u, lip + j / 4, 1, 0.05);
          }
          continue;
        }
        g.fillStyle = '#09152d70';
        g.fillRect(u, lip + height, 1, 0.19);
        g.fillStyle = rock;
        g.fillRect(u, lip, 1, height);
        const f = random(x + top * W);
        g.fillStyle = '#14193572';
        g.beginPath();
        g.moveTo(u, lip);
        g.lineTo(u + 0.24 + f * 0.32, lip + height * 0.48);
        g.lineTo(u + f * 0.3, lip + height);
        g.lineTo(u, lip + height);
        g.fill();
        g.fillStyle = '#a190ac5e';
        g.fillRect(u + 0.78, lip + 0.15, 0.1, height * f * 0.47);
        g.fillStyle = top < 60 ? '#7393af' : '#45918a';
        g.fillRect(u, lip, 1, 0.19);
        g.fillStyle = top < 60 ? '#c6d7e0' : '#a5d4a4';
        g.fillRect(u, lip, 1, 0.06);
        g.fillStyle = top < 60 ? '#87a6bd' : '#438777';
        g.beginPath();
        g.ellipse(x, lip + 0.12, 0.38, 0.1 + f * 0.19, 0, 0, tau);
        g.fill();
      }
    }
  }

  function build() {
    const g = terrain.getContext('2d');
    g.scale(scale, scale);
    g.translate(0.5, 0.5);
    const wet = (x, y) => river(x, y) || water(x, y);
    // 境界をマスの辺の中点どうしで結ぶ。角は丸めても、マスの中心は判定と一致する。
    const dry = (x, y) => land(x, y) && !wet(x, y);
    const banks = new Path2D(), shore = new Path2D(), planks = [];
    function edge(path, inside, x, y) {
      const a = inside(x, y), b = inside(x + 1, y);
      const c = inside(x + 1, y + 1), d = inside(x, y + 1);
      if (a === b && b === c && c === d) return;
      if (a !== b) {
        path.moveTo(x + 0.5, y);
        if (b !== c) path.quadraticCurveTo(x + 0.5, y + 0.5, x + 1, y + 0.5);
        else if (a !== d) path.quadraticCurveTo(x + 0.5, y + 0.5, x, y + 0.5);
        else path.lineTo(x + 0.5, y + 1);
      }
      if (c !== d && (a === b || (a !== d && b !== c))) {
        path.moveTo(x + 0.5, y + 1);
        path.quadraticCurveTo(x + 0.5, y + 0.5, x + (a !== d ? 0 : 1), y + 0.5);
      }
      if (a === b && c === d) {
        path.moveTo(x, y + 0.5);
        path.lineTo(x + 1, y + 0.5);
      }
    }
    const deep = g.createRadialGradient(83, 79, 1, 83, 79, 10);
    deep.addColorStop(0, '#123868');
    deep.addColorStop(0.6, '#145685');
    deep.addColorStop(1, '#197a9c');
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (y >= 24) {
          edge(shore, y >= 124 ? dry : land, x, y);
          if (y < 124) edge(banks, wet, x, y);
        }
        if (!land(x, y) && !dock(x, y)) continue;
        const z = zoneAt(x, y),
          sand = y >= 25 && (!land(x + 2, y) || !land(x - 2, y) || !land(x, y + 2) || !land(x, y - 2));
        const pool = wet(x, y);
        g.fillStyle = pool ? deep : sand ? '#746880' : zones[z].color;
        g.fillRect(x - 0.5, y - 0.5, 1.03, 1.03);
        if (dock(x, y) || bridge(x, y)) {
          planks.push([x, y]);
        } else if (pool) {
          const seed = x + y * W;
          if (random(seed) > 0.72) {
            const v = y + (random(seed + 20) - 0.5) * 0.5;
            g.lineWidth = 0.075;
            g.lineCap = 'round';
            g.strokeStyle = random(seed + 17) > 0.82 ? '#ffedafad' : '#9debff99';
            g.beginPath();
            g.moveTo(x - 0.35, v);
            g.quadraticCurveTo(x - 0.17, v + 0.12, x, v);
            g.quadraticCurveTo(x + 0.17, v + 0.12, x + 0.35, v);
            g.stroke();
          }
        } else {
          g.fillStyle = random(x + y * W) > 0.5 ? '#ffe7a624' : '#080e2444';
          for (let j = 0; j < 2; j++) {
            const v = x + y * W + j * 488;
            g.beginPath();
            g.ellipse(x + random(v) - 0.5, y + random(v + 41) - 0.5, 0.068, 0.036, 0, 0, tau);
            g.fill();
          }
        }
      }
    // 水際と橋も地形キャッシュに描き、毎フレームの処理は増やさない。
    g.lineCap = 'round';
    for (const [path, width, color] of [
      [shore, 0.54, '#336285'], [shore, 0.12, '#a1dedd'],
      [banks, 0.86, '#288ca2'], [banks, 0.46, '#52b8bd'], [banks, 0.12, '#bff4df'],
    ]) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke(path);
    }
    // 先に岸、次に歩ける道、最後に石段と橋。水際に道が埋もれない順に重ねる。
    for (const path of trails) {
      g.beginPath();
      g.moveTo(path[0].x, path[0].y);
      for (const { x, y } of path) g.lineTo(x, y);
      g.lineJoin = 'round';
      g.lineWidth = 0.74;
      g.strokeStyle = '#424958';
      g.stroke();
    }
    g.fillStyle = '#948975';
    for (const path of trails)
      for (const { x, y } of path) {
        g.beginPath();
        g.ellipse(x, y, 0.39, 0.32, random(y * W + x) - 0.5, 0, tau);
        g.fill();
      }
    drawTerraces(g);
    for (const [x, y] of planks) {
      g.fillStyle = '#704543';
      g.fillRect(x - 0.5, y - 0.5, 1, 1);
      g.fillStyle = '#c69162';
      for (let j = 0; j < 3; j++) g.fillRect(x - 0.5, y - 0.5 + j / 3, 0.96, 0.28);
    }
  }

  // パフォーマンス対策：decor を 16×16 マスの空間バケットに分割して画面内だけ描画
  const BUCKET = 16;
  const BW = Math.ceil(W / BUCKET),
    BH = Math.ceil(H / BUCKET);
  build();
  const clear = Object.entries(MISSIONS).flatMap(([i, q]) => {
    const s = stars[i],
      cups = Array.from({ length: q.cups || 0 }, (_, k) => [(k - (q.cups - 1) / 2) * 2, -2]);
    return [...q.at, ...(q.post ? [q.post] : []), ...cups, ...(q.rocks || []), ...(q.doors || []), ...(q.mud || []), ...(q.props || []).map((v) => v.slice(1))].map(([x, y]) => ({ x: s.x + x, y: s.y + y }));
  });
  const decor = [];
  const buckets = Array.from({ length: BW * BH }, () => []);
  for (let i = 1; i <= 2100; i++) {
    const x = 2 + random(i + 433) * 164,
      y = 2 + random(i + 5444) * 140,
      z = zoneAt(x, y);
    if (
      !land(x, y) ||
      water(x, y) ||
      river(x, y + 0.65) ||
      river(x, y) ||
      bridge(x, y) ||
      reserved[Math.round(y) * W + Math.round(x)] ||
      (Math.abs(x - 130) < 5 && y > 72 && y < 79) ||
      stars.some((p) => distance(p, { x, y }) < 2) ||
      clear.some((p) => distance(p, { x, y }) < 1.4) ||
      zones.some((p) => distance(p, { x, y }) < 3.4) ||
      Math.hypot(x - start.x, y - start.y) < 3.5
    )
      continue;
    const item = { x, y, z, i };
    decor.push(item);
    buckets[Math.floor(x / BUCKET) + Math.floor(y / BUCKET) * BW].push(item);
  }

  function icon(s, x, y, size) {
    const bucket = Math.min(144, Math.max(24, Math.ceil(size / 12) * 12));
    const k = s + '@' + bucket;
    let ent = emojiCache.get(k);
    if (!ent) {
      if (emojiCache.size > 110) {
        const firstKey = emojiCache.keys().next().value;
        const old = emojiCache.get(firstKey);
        old.cv.width = old.cv.height = 0;
        emojiCache.delete(firstKey);
      }
      const cv = document.createElement('canvas');
      const g = cv.getContext('2d');
      const px = bucket * 1.5;
      g.font = px + 'px "Apple Color Emoji","Segoe UI Emoji",system-ui';
      const mw = Math.ceil(g.measureText(s).width);
      const cw = Math.max(Math.ceil(px * 1.35), mw + 12);
      const ch = Math.ceil(px * 1.35);
      cv.width = cw;
      cv.height = ch;
      g.font = px + 'px "Apple Color Emoji","Segoe UI Emoji",system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText(s, cw / 2, ch / 2 + px * 0.04);
      ent = { cv, w: cw / 1.5, h: ch / 1.5, bucket };
      emojiCache.set(k, ent);
    }
    const sc = size / ent.bucket;
    const dw = ent.w * sc,
      dh = ent.h * sc;
    c.drawImage(ent.cv, x - dw / 2, y - dh / 2, dw, dh);
  }
  function label(s, x, y, size = 14, color = '#0e1939e0') {
    const sz = Math.round(size);
    const k = s + '|' + sz + '|' + color;
    let ent = labelCache.get(k);
    if (!ent) {
      if (labelCache.size > 48) {
        const firstKey = labelCache.keys().next().value;
        const old = labelCache.get(firstKey);
        old.cv.width = old.cv.height = 0;
        labelCache.delete(firstKey);
      }
      const cv = document.createElement('canvas');
      const g = cv.getContext('2d');
      const sc = 1.5;
      g.font = '800 ' + sz + 'px system-ui';
      const lw = Math.ceil(g.measureText(s).width + 20);
      const lh = Math.ceil(sz * 1.92);
      cv.width = Math.ceil(lw * sc);
      cv.height = Math.ceil(lh * sc);
      g.scale(sc, sc);
      g.fillStyle = color;
      g.beginPath();
      g.roundRect(0, 0, lw, lh, 14);
      g.fill();
      g.font = '800 ' + sz + 'px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff7e0';
      g.fillText(s, lw / 2, lh / 2);
      ent = { cv, w: lw, h: lh };
      labelCache.set(k, ent);
    }
    c.drawImage(ent.cv, x - ent.w / 2, y - ent.h / 2, ent.w, ent.h);
  }

  function ornament({ x, y, z, i }) {
    const X0 = x * tile,
      Y0 = y * tile,
      r = 10 + random(i + 1000) * 16;
    const fade = distance({ x, y }) < 1.8;
    if (fade) {
      c.save();
      c.globalAlpha = 0.4;
    }
    if ((z === 2 || z === 1) && i % 3) {
      const k = r / 34;
      const sp = makeSprite(i % 2 === 0 ? 'tree1' : 'tree0', 112, 128, (g) => {
        g.translate(56, 110);
        g.fillStyle = '#0a142e66';
        g.beginPath();
        g.ellipse(0, 0, 39, 13, 0, 0, tau);
        g.fill();
        g.fillStyle = '#33243e';
        g.fillRect(-7, -62, 14, 62);
        for (let j = 0; j < 3; j++) {
          const a = -36 - j * 23,
            rr = 42 - j * 7;
          g.fillStyle = '#0d2239';
          g.beginPath();
          g.ellipse(0, a, rr, rr * 0.7, 0, 0, tau);
          g.fill();
          g.fillStyle = ['#11354c', '#184b5f', '#256c78'][j];
          g.beginPath();
          g.ellipse(0, a - 7, rr, rr * 0.64, 0, 0, tau);
          g.fill();
          g.fillStyle = '#79d6c635';
          g.beginPath();
          g.ellipse(-10, a - 14, rr * 0.5, rr * 0.24, 0, 0, tau);
          g.fill();
        }
        if (i % 2 === 0) {
          g.fillStyle = '#ffeaa0';
          g.beginPath();
          for (let q = 0; q < 8; q++) {
            const a = (q * Math.PI) / 4,
              d = q % 2 ? 1.3 : 4.5;
            q ? g.lineTo(14 + sin(a) * d, -58 - cos(a) * d) : g.moveTo(14 + sin(a) * d, -58 - cos(a) * d);
          }
          g.fill();
        }
      });
      c.drawImage(sp, X0 - 56 * k, Y0 - 110 * k, 112 * k, 128 * k);
    } else if (z === 3) {
      const k = r / 20;
      const sp = makeSprite(i % 2 ? 'mush1' : 'mush0', 68, 72, (g) => {
        g.translate(34, 62);
        g.fillStyle = '#100c2455';
        g.beginPath();
        g.ellipse(0, 0, 14.6, 6, 0, 0, tau);
        g.fill();
        g.fillStyle = '#f4e6b8';
        g.beginPath();
        g.ellipse(0, -13, 6.4, 13.6, 0, 0, tau);
        g.fill();
        g.fillStyle = i % 2 ? '#d66470' : '#df9850';
        g.beginPath();
        g.ellipse(0, -26, 20, 15, 0, 0, tau);
        g.fill();
        g.fillStyle = '#fffad3';
        for (const a of [-0.6, 0, 0.6]) {
          g.beginPath();
          g.ellipse(20 * a, -20 * (1.67 - a * a), 3.4, 3, 0, 0, tau);
          g.fill();
        }
      });
      c.drawImage(sp, X0 - 34 * k, Y0 - 62 * k, 68 * k, 72 * k);
    } else if (z === 8 || z === 6) {
      const litCrystal = z === 8 && restored(8);
      const col = z === 6 ? (restored(6) ? '#c9d7ee' : '#6c7da3') : litCrystal ? '#92f3ff' : '#4a7fa8';
      const k = r / 20;
      const sp = makeSprite('cry_' + col, 64, 72, (g) => {
        g.translate(32, 62);
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(-20, 0);
        g.lineTo(-4, -46);
        g.lineTo(12, -12);
        g.lineTo(20, 0);
        g.closePath();
        g.fill();
        g.fillStyle = '#2f2f6a';
        g.beginPath();
        g.moveTo(-4, -46);
        g.lineTo(12, -12);
        g.lineTo(20, 0);
        g.lineTo(0, 0);
        g.closePath();
        g.fill();
      });
      c.drawImage(sp, X0 - 32 * k, Y0 - 62 * k, 64 * k, 72 * k);
      if (litCrystal && i % 3 === 0) halo(X0, Y0 - r * 1.3, r * 1.5, '#84f0ff');
    } else if (z === 9) {
      const k = r / 20;
      const sp = makeSprite('cloud', 96, 56, (g) => {
        g.translate(48, 38);
        g.fillStyle = '#e2e6fb';
        for (const q of [-1, 0, 1]) {
          g.beginPath();
          g.ellipse(q * 16, -20 * (q ? 0 : 0.6), 20, 14, 0, 0, tau);
          g.fill();
        }
      });
      c.drawImage(sp, X0 - 48 * k, Y0 - 38 * k, 96 * k, 56 * k);
    } else {
      const icons = ['🐚🌴', '🌿🌷', '🍃🌲', '🍄🌱', '🪸🐚', '🌿🌼', '🪨🌲', '🌸🪻', '💎🪨', '🌷🌸'];
      icon([...icons[z]][i % 2], X0, Y0 - r * 0.55, r * 1.48);
    }
    if (count >= 8 && i % 5 === 0) icon('🌼', X0 + r, Y0, 16);
    if ((count >= 15 || (z === 2 && restored(2))) && i % (z === 2 && restored(2) ? 2 : 3) === 0) {
      const a = time + i;
      const fx = X0 + r * sin(a),
        fy = Y0 - 30 + 14 * cos(a);
      halo(fx, fy, 11, '#ffed75');
    }
    if (fade) c.restore();
  }

  // 絵本の小さな帆船（湖の南岸そばに停泊）
  const BOAT_POS = { x: 89.2, y: 85.1 };
  function sailboat(x, y) {
    c.save();
    c.translate(x, y + 3.5 * sin(time * 2));
    c.rotate(sin(time * 1.7) * 0.035);
    oval(0, 16, 72, 13, '#8de8f052');
    // 船体
    c.fillStyle = '#361e37';
    c.strokeStyle = '#ffe39a';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-66, -12);
    c.quadraticCurveTo(-2, -3, 68, -16);
    c.quadraticCurveTo(45, 16, 20, 16);
    c.lineTo(-34, 16);
    c.quadraticCurveTo(-55, 10, -66, -12);
    c.closePath();
    c.fill();
    c.stroke();
    // マストと帆
    c.strokeStyle = '#2d1a33';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-12, -8);
    c.lineTo(-12, -106);
    c.stroke();
    c.fillStyle = sailGrad;
    c.strokeStyle = '#ffe39a';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-8, -100);
    c.quadraticCurveTo(34, -76, 42, -22);
    c.quadraticCurveTo(14, -16, -8, -22);
    c.closePath();
    c.fill();
    c.stroke();
    poly('#cf6a50', -16, -86, -50, -18, -16, -21);
    // 旗
    poly('#ed705c', -12, -105, -44, -99, -26, -98, -12, -96);
    // ランタン
    c.strokeStyle = '#0d1b35';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(52, -11);
    c.lineTo(52, -40);
    c.stroke();
    halo(52, -39, 36, '#ffcf68');
    oval(52, -39, 5.5, 7.5, '#ffef98');
    c.restore();
  }

  function cetacean(x, y, k) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    whale(0, 0, 1);
    if (count >= 25) {
      c.fillStyle = '#aefbff';
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const f = (time * 0.62 + i / 12) % 1;
        const sx = -8 + (i % 2 ? 1 : -1) * 24 * f,
          sy = -39 - 145 * f * (1 - f);
        c.moveTo(sx + 2, sy);
        c.ellipse(sx, sy, 2, 3, 0, 0, tau);
      }
      c.fill();
    } else if (count < 3) oval(29, 4 + sin(time) * 2, 3, 5, '#74efff');
    c.restore();
  }

  // くもの にわ の黒いクジラの現在座標（94..97を解くごとに近くへ来る）
  function shadowWhalePos() {
    const solvedCloud = [94, 95, 96, 97].filter((i) => found[i]).length;
    return { x: 84 + (4 - solvedCloud) * 3.2, y: 4.5 + solvedCloud * 1.4 };
  }

  function waterfall(lit) {
    return makeSprite('falls-' + lit, 410, 286, (g) => {
      g.translate(205, 268);
      function shape(color, d) {
        g.fillStyle = color;
        g.fill(new Path2D(d));
      }
      function pool(x, y, w, h, color) {
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(x, y, w, h, 0, 0, tau);
        g.fill();
      }
      pool(0, -68, 163, 41, '#123e68');
      pool(0, -72, 150, 36, '#238bb0');
      pool(0, -69, 128, 27, '#55c6cd');
      // 水の両脇に重なる岩棚と苔。手前ほど低く描く。
      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        for (let j = 0; j < 4; j++) {
          g.save();
          g.translate(120 + [8, 38, -12, 21][j] + side * 13, -153 + j * 28);
          g.scale(1 - j * 0.09, 1 - j * 0.1);
          shape('#1b2441', 'M-55 6 L-48 -59 L-20 -83 L38 -78 L53 -40 L61 5 L8 19 Z');
          shape('#454265', 'M-48 -59 L-20 -83 L39 -76 L19 -23 L-4 11 L-55 6 Z');
          shape('#626080', 'M-48 -59 L-20 -83 L5 -68 L-18 -12 L-27 -50 Z');
          shape('#24616a', 'M-54 -58 Q-45 -94 5 -86 Q47 -89 49 -63 Q16 -68 11 -47 L-2 -62 Q-25 -49 -54 -58');
          shape('#62aa96', 'M-53 -62 Q-27 -105 44 -72 Q6 -78 -8 -65 Z');
          for (let k = 0; k < 5; k++) {
            const u = random(80 * side + 15 * j + k) * 63 - 29;
            pool(u, -78 + sin(k * 7) * 5, 3, 3, k % 2 ? '#ffcd91' : '#e5cfff');
          }
          g.restore();
        }
        g.restore();
      }
      const flow = g.createLinearGradient(0, -232, 0, -55);
      for (const [t, col] of [[0, '#ccfff1'], [0.17, '#6cdbeb'], [0.63, '#3285c4'], [1, '#b3f9fa']])
        flow.addColorStop(t, col);
      g.save();
      g.translate(23, 0);
      g.scale(lit ? 1.16 : 0.8, 1);
      shape(flow, 'M-51 -230 Q3 -244 78 -228 C48 -204 64 -172 38 -143 Q24 -114 62 -57 L-111 -57 C-68 -118 -83 -158 -62 -184 Q-48 -207 -51 -230');
      shape('#e4fffbb0', 'M-51 -230 Q-44 -201 -62 -184 Q-77 -164 -74 -119 Q-68 -164 -50 -182 Q-25 -207 -27 -230 Z');
      shape('#e4fffba1', 'M22 -232 Q25 -200 4 -165 Q-13 -136 5 -85 Q-5 -135 17 -163 Q43 -202 39 -232 Z');
      shape('#a2efffd1', 'M-21 -166 Q-54 -118 -72 -59 L-47 -59 Q-43 -106 -21 -166');
      pool(13, -229, 65, 7, '#d5fff6');
      g.restore();
      for (let i = 0; i < 26; i++) {
        const u = (i - 12.5) * (lit ? 8 : 5.5);
        pool(u, -55 - random(i + 17) * 10, 15, 5 + random(i + 8) * 10, i % 3 ? '#c6f8fa' : '#eefeff');
      }
      for (let j = 0; j < 3; j++) {
        g.strokeStyle = '#b5fff5a6';
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(0, -61, 83 + j * 23, 12 + j * 6, 0, 0.25, 2.88);
        g.stroke();
      }
      if (lit) {
        g.save();
        g.translate(0, -65);
        g.scale(1, 0.72);
        for (const [i, col] of ['#ff8597','#ffc174','#fff6a3','#81efc2','#91c9ff','#c4a2ff'].entries()) {
          g.strokeStyle = col;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(0, 0, 155 - i * 6, Math.PI, tau);
          g.stroke();
        }
        g.restore();
      }
    });
  }

  function landmark(z) {
    const x = z.x * tile,
      y = z.y * tile;
    if (z.i === 1) {
      const lakeLit = restored(1);
      const ripN = lakeLit ? 26 : 18;
      for (let p = 0; p < (lakeLit ? 2 : 1); p++) {
        c.fillStyle = p ? '#ffe99499' : '#8de8f058';
        c.beginPath();
        for (let i = p; i < ripN; i += lakeLit ? 2 : 1) {
          const rx = x + sin(i * 7 + time * 0.21) * 198,
            ry = y + cos(i * 3) * 140;
          c.moveTo(rx + 14, ry);
          c.ellipse(rx, ry, 14, 2, 0, 0, tau);
        }
        c.fill();
      }
      if (lakeLit) {
        for (let i = 0; i < 8; i++) {
          const sx = x + sin(i * 2.1 + time * 0.3) * 165,
            sy = y + cos(i * 3.3) * 105;
          star(sx, sy, 5 + sin(time * 3 + i) * 2, '#fff4b0');
        }
      }
      if (count < 60) cetacean(x + (count >= 40 ? sin(time) * 96 : 0), y + 7 * sin(time * 1.6), 2.5);
      else star(x, y, 42, '#fff3ae', 5);
      if (count >= 25)
        for (let j = 0; j < 5; j++) {
          c.strokeStyle = ['#ff7d90', '#ffc767', '#fcff9d', '#75edd2', '#92a6ff'][j];
          c.lineWidth = 6.5;
          c.beginPath();
          c.arc(x, y - 10, 175 - j * 7, Math.PI, tau);
          c.stroke();
        }
      return;
    }
    if (z.i === 0) {
      lighthouse(x - 106, y - 44, 0.8, restored(0));
      return;
    }
    if (z.i === 3) {
      // きのこの たに：38解決できのこの階段が光る
      if (restored(3)) {
        for (let i = 0; i < 5; i++) {
          const sx = x - 84 + i * 42,
            sy = y + 18 - i * 24;
          oval(sx, sy, 22, 11, i % 2 ? '#e59d52' : '#e06b74');
          halo(sx, sy - 6, 20, '#ffe388');
        }
        star(x + 92, y - 108, 18, '#fff5b0', 5);
      } else {
        oval(x, y, 92, 20, '#100c2455');
        icon(z.icon, x, y - 72, 136);
      }
      return;
    }
    if (z.i === 4) {
      // かいがらの いりえ：48解決で開いた貝と真珠が光る
      if (restored(4)) {
        for (let i = 0; i < 4; i++) {
          const sx = x - 78 + i * 52,
            sy = y - 18 + (i % 2) * 16;
          oval(sx, sy, 24, 15, '#f2d9c9');
          halo(sx, sy - 4, 24, '#ffe998');
          oval(sx, sy - 4, 9, 9, '#fff9e6');
        }
      } else {
        oval(x, y, 92, 20, '#100c2455');
        icon(z.icon, x, y - 72, 136);
      }
      return;
    }
    if (z.i === 5) {
      const lit = restored(5);
      c.drawImage(waterfall(lit), x - 205, y - 268);
      // 流れの筋と飛沫だけを動かす。
      c.beginPath();
      for (let i = 0; i < (lit ? 25 : 14); i++) {
        const t = (time * 0.92 + random(i)) % 1;
        const u = x + 39 - t * 38 + (random(i + 111) - 0.5) * (lit ? 115 : 62);
        const v = y - 216 + t * 145;
        c.moveTo(u, v);
        c.lineTo(u - 2, v + 5 + 13 * t);
      }
      c.lineWidth = 2;
      c.strokeStyle = '#edffff9c';
      c.stroke();
      for (let i = 0; i < (lit ? 20 : 10); i++) {
        const t = (time * 1.3 + random(i + 88)) % 1;
        const u = x + (random(i + 34) - 0.5) * (lit ? 165 : 100) * (1 + t * 0.38);
        oval(u, y - 55 - sin(Math.PI * t) * (11 + random(i) * 25), 2, 2, '#e0fffbe0');
      }
      return;
    }
    if (z.i === 6) {
      // つきの やま：68解決で満月光
      if (restored(6)) {
        halo(x, y - 78, 120, '#ffe89c');
        oval(x, y - 78, 46, 46, '#fff3bf');
      } else {
        oval(x, y, 92, 20, '#100c2455');
        icon(z.icon, x, y - 72, 136);
      }
      return;
    }
    if (z.i === 7) {
      const active = restored(7);
      oval(x, y - 55, 95, 90, '#7c88bf');
      c.fillStyle = '#332d68';
      c.fillRect(x - 95, y - 60, 190, 66);
      c.fillStyle = '#ffd480';
      c.fillRect(x - 18, y - 42, 36, 48);
      c.save();
      c.translate(x, y - 115);
      if (active) c.rotate(sin(time * 0.9) * 0.18);
      icon('🔭', 0, 0, 102);
      c.restore();
      if (active) {
        for (let i = 0; i < 6; i++) {
          star(x + cos(time + i * 1.1) * 110, y - 120 + sin(time + i) * 35, 7, '#fff4ad');
        }
      }
      return;
    }
    if (z.i === 8) {
      const lit = restored(8);
      if (lit) halo(x, y - 64, 130, '#7defff');
      oval(x, y, 92, 20, '#100c2455');
      icon(z.icon, x, y - 72, 136);
      return;
    }
    if (z.i === 9) {
      // くもの にわ：奥の雲に黒いクジラ（98未解決時）
      oval(x, y, 92, 20, '#222d5544');
      icon(z.icon, x, y - 72, 136);
      if (count >= 60 && !restored(9)) {
        const sp = shadowWhalePos();
        shadowWhale(sp.x * tile, sp.y * tile + sin(time * 1.6) * 8, 1.55, false);
      }
      return;
    }
    oval(x, y, 92, 20, '#100c2455');
    icon(z.icon, x, y - 72, 136);
  }

  function collectible(s) {
    const x = s.x * tile,
      y = s.y * tile,
      v = y - 21 + 5 * sin(time * 2 + s.id);
    if (found[s.id]) {
      oval(x, y, 17, 8, '#10203a66');
      icon(found[s.id].av, x, y - 10, 21);
      star(x + 12, y - 20, 7, '#fffbae');
      return;
    }
    if (s.kind === 'world' || !available(s)) return;
    oval(x, y, 23, 7, '#0d153266');
    halo(x, v, 36, '#ffe588');
    icon(s.icon, x, v, 44);
    star(x + 17, v - 22, 6 + sin(time * 4) * 2.5, '#fffa94');
    if (distance(s) < 7) label(nameOf(s), x, y - 64, 13, '#14244bee');
    else if (s.kind === 'puzzle') label(`${s.k - 3}/5`, x, y - 62, 12, '#14244be0');
  }

  const X = (x) => cx + x * zoom,
    Y = (y) => cy + y * zoom;

  function mapView() {
    for (const p of decor) {
      if (p.i % 4 !== 0) continue;
      const x = X(p.x),
        y = Y(p.y),
        r = zoom * 0.93;
      if (p.z === 6 || p.z === 8) poly('#b9c6f088', x - r, y, x, y - 2 * r, x + r, y);
      else if (p.z === 2 || p.z === 1) poly('#104754a1', x - r, y, x, y - 2 * r, x + r, y);
      else oval(x, y, r * 0.66, r * 0.5, '#ffe7a666');
    }
    const compact = zoom < 3.35;
    const shortNames = ['なぎさ', 'みずうみ', 'もり', 'たに', 'いりえ', 'たき', 'やま', 'てんもんだい', 'どうくつ', 'くも'];
    const px = X(me.x);
    let py = Y(me.y);
    for (const z of zones) {
      const x = X(z.x),
        y = Y(z.y),
        open = visited.has(z.i) || (z.i === 9 && count >= 60);
      // 現在地が地名と重なる場合だけ、印を地名の上へ逃がす。
      if (Math.abs(px - x) < (compact ? 46 : 84) && Math.abs(py - y - 13) < 23) py = y - 8;
      icon(z.i === 9 && !open ? '🔒' : z.icon, x, y - 14, compact ? 21 : 27);
      label(
        (open ? '✦ ' : '') + (compact ? shortNames[z.i] : z.name + ' ' + regionCount(z.i) + '/10'),
        x,
        y + 13,
        clamp(zoom * 2.45, 10, 14),
        open ? '#1a5a68' : '#151e45dc',
      );
    }
    oval(px, py, 7, 7, 'white');
    oval(px, py, 5, 5, '#ff594a');
  }

  let away = 0;
  function scene(ms) {
    c.save();
    c.beginPath();
    c.rect(0, sea, w, h - sea);
    c.clip();
    c.imageSmoothingEnabled = true;
    // 可視範囲だけ切り出して転送（巨大地形テクスチャ全体のサンプリングを防ぐ）
    const wx0 = Math.max(-0.5, -cx / zoom),
      wx1 = Math.min(W - 0.5, (w - cx) / zoom);
    const wy0 = Math.max(-0.5, (sea - cy) / zoom),
      wy1 = Math.min(H - 0.5, (h - cy) / zoom);
    if (wx1 > wx0 && wy1 > wy0) {
      c.drawImage(
        terrain,
        (wx0 + 0.5) * scale,
        (wy0 + 0.5) * scale,
        (wx1 - wx0) * scale,
        (wy1 - wy0) * scale,
        X(wx0),
        Y(wy0),
        (wx1 - wx0) * zoom,
        (wy1 - wy0) * zoom,
      );
    }
    if (overview) {
      mapView();
      c.restore();
      return;
    }
    c.save();
    c.translate(cx, cy);
    c.scale(zoom / tile, zoom / tile);
    const visible = (p) => X(p.x) > -210 && X(p.x) < w + 210 && Y(p.y) > sea - 180 && Y(p.y) < h + 240;
    if (path.length) {
      for (let i = 0; i < path.length; i += 2) oval(path[i].x * tile, path[i].y * tile, 5, 5, '#fff6b5');
      const p = path.at(-1);
      star(p.x * tile, p.y * tile, 16, '#fff4aa');
    }
    if (trail.length) constellation(trail, 84 * tile, 79 * tile, 168 * tile, true);
    if (visible(BOAT_POS)) sailboat(BOAT_POS.x * tile, BOAT_POS.y * tile);
    for (const z of zones) if (visible(z)) landmark(z);
    // 可視範囲の空間バケットだけ走査して高速描画
    const minBx = Math.max(0, Math.floor((-cx / zoom - 6) / BUCKET));
    const maxBx = Math.min(BW - 1, Math.floor(((w - cx) / zoom + 6) / BUCKET));
    const minBy = Math.max(0, Math.floor(((sea - cy) / zoom - 6) / BUCKET));
    const maxBy = Math.min(BH - 1, Math.floor(((h - cy) / zoom + 6) / BUCKET));
    for (let by = minBy; by <= maxBy; by++) {
      for (let bx = minBx; bx <= maxBx; bx++) {
        const list = buckets[bx + by * BW];
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          if (visible(p)) ornament(p);
        }
      }
    }
    for (const s of stars) if (visible(s)) collectible(s);
    missions.draw(visible);
    for (const [pid, p] of peers) if (visible(p)) kit.person(c, p.x * tile, p.y * tile, pid, 0, 1, false, ms);
    kit.person(c, me.x * tile, me.y * tile, id, me.wk, me.face, true, ms);
    // お題の あいだは、じゃまに ならないよう くじらたちは 空へ よけている
    away += ((missions.active ? 1 : 0) - away) * 0.08;
    if (count >= 60 && away < 0.97) {
      c.save();
      c.globalAlpha = 1 - away;
      c.translate(0, -110 * away);
      cetacean(me.x * tile - 74, me.y * tile - 82 + 8 * sin(time * 2), 0.89);
      if (restored(9)) {
        shadowWhale(me.x * tile + 76, me.y * tile - 92 + 8 * sin(time * 2 + 1.2), 0.78, true);
      }
      c.restore();
    }
    missions.over();
    c.restore();
    c.restore();
  }

  function aim(e) {
    if (opening || pipEl) return;
    if (reveal) {
      if (time > reveal.t + 0.4) reveal.t = Math.min(reveal.t, time - 3.4);
      return;
    }
    if (talking) {
      if (e.clientY < sea) nextSky();
      return;
    }
    if (!online || !sheet.hidden) return;
    const x = e.clientX,
      y = e.clientY;
    if (overview) {
      const z = zones.find(
        (p) => Math.abs(x - X(p.x)) < Math.min(80, zoom * 21) && Math.abs(y - Y(p.y)) < Math.min(34, zoom * 14),
      );
      if (!z) return;
      if (visited.has(z.i) || (z.i === 9 && count >= 60)) {
        say('warp', { z: z.i });
        return;
      }
      if (z.i === 9) return tell('★ 60 で くもの にわへ');
      overview = false;
      ui();
      go(gate(z));
      return;
    }

    // お題の最中は、足元の絵や船にさわっても 会話や帰りにならない
    const at = { x: (x - cx) / zoom, y: (y - cy) / zoom };
    if (missions.active) {
      if (missions.tap(at)) return;
      return go({ x: clamp(Math.round(at.x), 1, W - 2), y: clamp(Math.round(at.y), 1, H - 2) });
    }
    const call = callout();
    if (call && Math.hypot(x - call.x, y - call.y) < 54) return whaleStory(stage(count));
    if (
      Math.hypot(x - X(84), y - Y(79)) < Math.min(120, zoom * 4) ||
      (count >= 60 && away < 0.5 && Math.hypot(x - X(me.x) + (74 * zoom) / tile, y - Y(me.y) + (82 * zoom) / tile) < 48)
    )
      return whaleStory(stage(count));
    // くもの にわ の黒いクジラに話しかける
    if (area === 9 && count >= 60) {
      const sp = shadowWhalePos();
      if (!restored(9) && Math.hypot(x - X(sp.x), y - Y(sp.y)) < Math.min(95, zoom * 3.5)) {
        return talkShadowWhale();
      }
      if (restored(9) && away < 0.5 && Math.hypot(x - X(me.x) - (76 * zoom) / tile, y - Y(me.y) + (92 * zoom) / tile) < 48) {
        return talkShadowWhale();
      }
    }
    // 湖の南岸の帆船タップで帰る
    if (Math.hypot(x - X(BOAT_POS.x), y - Y(BOAT_POS.y) + 22) < 62) return exit();
    const s = stars.find((p) => available(p) && Math.hypot(X(spotOf(p).x) - x, Y(spotOf(p).y) - y - (24 * zoom) / tile) < 44);
    if (s) return go(spotOf(s), s);
    const dest = { x: clamp(Math.round((x - cx) / zoom), 1, W - 2), y: clamp(Math.round((y - cy) / zoom), 1, H - 2) };
    go(dest);
  }
  canvas.onpointerdown = aim;

  const shapes = SKY.map((q) => [q.name, q.icon, q.path.map((i) => q.pts[i])]);
  let memory = -1;
  function nextSky() {
    const list = shapes.flatMap((_, i) => (found[i * 10 + 9] ? [i] : []));
    const choices = [...list, ...book.map((_, i) => 10 + i)];
    if (!choices.length) return tell('パズルを 5つ とくと せいざが でるよ');
    const current = memory >= 0 ? memory : selected >= 0 ? 10 + selected : -1;
    const n = choices[(choices.indexOf(current) + 1) % choices.length];
    memory = n < 10 ? n : -1;
    selected = n >= 10 ? n - 10 : -1;
    tell(memory >= 0 ? shapes[n][1] + ' ' + shapes[n][0] + 'ざ' : 'きみの せいざ ' + (selected + 1));
  }
  function callout() {
    if (talking || overview || count >= 60 || area !== 1) return null;
    const x = X(84) + (count >= 40 ? (sin(time) * 96 * zoom) / tile : 0),
      y = Y(79);
    if (x < 0 || x > w || y < 35 || y > h - 60) return null;
    return { x: Math.min(w - 50, x + 4 * zoom + 39), y: clamp(y - zoom * 1.5, 95, h - 90) + 3 * sin(time * 3) };
  }

  // 星が飛んでいく目標点（アストラの位置。画面外ならその方向へ）
  function whaleTargetScreen() {
    const tx = count >= 60 ? X(me.x) - (74 * zoom) / tile : X(84);
    const ty = count >= 60 ? Y(me.y) - (82 * zoom) / tile : Y(79);
    if (tx >= 20 && tx <= w - 20 && ty >= 20 && ty <= h - 20) return { x: tx, y: ty };
    const dx = tx - w * 0.5,
      dy = ty - h * 0.5;
    const len = Math.hypot(dx, dy) || 1;
    return { x: w * 0.5 + (dx / len) * (w * 0.58), y: h * 0.5 + (dy / len) * (h * 0.58) };
  }

  function sky() {
    if (overview) {
      bursts.length = 0;
      return;
    }
    const call = callout();
    if (call) {
      const { x, y } = call;
      c.fillStyle = '#fff7e2';
      c.beginPath();
      c.roundRect(x - 42, y - 22, 84, 44, 22);
      c.fill();
      poly('#fff7e2', x - 28, y + 9, x - 55, y + 24, x - 9, y + 18);
      icon(read < stage(count) ? '⭐❗' : '💬', x, y, 24);
    }
    if (talking && selected >= 0 && book[selected]?.length) {
      const a = book[selected],
        xs = a.map((p) => p[0]),
        ys = a.map((p) => p[1]);
      const l = Math.min(...xs),
        r = Math.max(...xs),
        b = Math.max(...ys),
        t = Math.min(...ys);
      const k = Math.min((0.44 * w) / Math.max(0.01, r - l), Math.max(36, sea - 72) / Math.max(0.01, b - t), unit * 3);
      constellation(a, w * 0.5 - (k * (l + r)) / 2, sea * 0.5 + 22 - (k * (t + b)) / 2, k, true);
    } else if (talking && count) {
      const a = shapes[memory >= 0 ? memory : area][2],
        u = Math.min(sea * 0.135, w * 0.047);
      constellation(a.slice(0, Math.min(a.length, Math.ceil(count / 3))), w / 2, sea * 0.65, u, true);
    }
    if (talking) {
      const x = w > h ? w * 0.28 : w * 0.5,
        y = h * (w > h ? 0.61 : 0.437) + sin(time * 1.5) * 5;
      const k = w > h ? Math.min(w / 451, h / 280, 3) : Math.min(w / 253, h / 470, 2.6);
      oval(x, y + 28 * k, 84 * k, 10 * k, '#9beff266');
      cetacean(x, y, k);
      label('★ ' + count + ' / 100', w * 0.5, 28, 16);
    }
    if (count === 100)
      for (let i = 0; i < 28; i++) star(random(i) * w, h * ((time * 0.12 + random(i + 322)) % 1), 6, '#fff3ae');
    const target = bursts.length ? whaleTargetScreen() : null;
    for (let i = bursts.length - 1; i >= 0; i--) {
      const { s, t, remote } = bursts[i],
        a = (time - t) / 1.25;
      if (a > 1) {
        bursts.splice(i, 1);
        continue;
      }
      const sx = remote ? 24 : X(s.x),
        sy = remote ? h * 0.6 : Y(s.y);
      const x = sx * (1 - a) + target.x * a,
        y = sy * (1 - a) + target.y * a - 82 * sin(a * Math.PI);
      halo(x, y, 52, '#ffd565');
      star(x, y, 20, '#fff5aa', 5);
      for (let j = 0; j < 10; j++) star(x + sin(j * 2.4) * a * 54, y + cos(j * 2.4) * a * 54, 5 * (1 - a), '#fff3a1');
    }
    if (time < until) {
      label(hint, w * 0.5, talking ? sea - 16 : h - 103, clamp(w / 28, 12, 16));
    }
  }

  function paint(ms) {
    if (opening) {
      stepOpening(ms);
      return;
    }
    if (w !== root.clientWidth || h !== root.clientHeight) {
      frozen = false;
      w = root.clientWidth;
      h = root.clientHeight;
      unit = Math.min(w, h);
      const d = Math.min(2, devicePixelRatio, Math.sqrt(1600000 / Math.max(1, w * h)));
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    }
    // パズルの間は、うしろの島を1回だけ描いて止める
    if (activePuzzle && frozen) {
      lastTime = ms;
      return;
    }
    const dt = lastTime ? Math.min(0.07, (ms - lastTime) / 1000) : 0;
    lastTime = ms;
    time += dt;
    move(dt);
    nextScene();
    sea = talking ? h * (w > h ? 0.46 : 0.33) : 0;
    const shortMap = h < 600 && w > h;
    zoom = overview ? Math.min((w - 18) / W, (h - (shortMap ? 116 : 145)) / H) : clamp(unit / 16.5, 29, 53);
    // 5問目のあと：カメラが場所のまんなかへ行き、光が戻るのを見せて、自分の所へ帰る
    const eye = { x: me.x, y: me.y };
    if (reveal) {
      const a = time - reveal.t,
        k = clamp(Math.min(a / 0.9, (3.8 - a) / 0.8), 0, 1),
        e = k * k * (3 - 2 * k),
        z = zones[reveal.z];
      eye.x += (z.x - me.x) * e;
      eye.y += (z.y - 1.2 - me.y) * e;
      if (a > 1.5 && !reveal.lit) {
        reveal.lit = true;
        [392, 523, 659, 784].forEach((f, i) => setTimeout(() => sound?.tone?.(f, 0.3, 'sine', 0.14), i * 110));
        tell('✨ ' + z.name + ' に ひかりが もどったよ！', 3);
      }
      if (a > 3.8) reveal = null;
    }
    // 横長画面でも到着地点からクジラ・滝の上端までを収める。
    if (!overview && area === 1) {
      const lakeZoom = Math.min(zoom * 0.69, (h * 0.595 - 28) / 11.5);
      zoom += (lakeZoom - zoom) * clamp((18 - distance(zones[1], eye)) / 7, 0, 1);
    }
    if (!overview && area === 5) {
      const fallsZoom = Math.min(zoom, (h * 0.5 - 26) / 6.2);
      zoom += (fallsZoom - zoom) * clamp((12 - distance(zones[5], eye)) / 7, 0, 1);
    }
    cx = w / 2 - (overview ? 84 : eye.x) * zoom;
    cy = overview ? (h - 10) / 2 - 72 * zoom : (h + sea) * 0.5 - 10 - eye.y * zoom;
    if (!overview && !talking && area === 1) cy += clamp((14 - distance(zones[1], eye)) / 5, 0, 1) * h * 0.095;
    world();
    if (!talking) scene(ms);
    if (reveal?.lit) {
      const a = time - reveal.t - 1.5,
        z = zones[reveal.z];
      if (a < 1.2) {
        halo(X(z.x), Y(z.y - 1.2), (0.3 + a) * unit * 0.75, '#fff3b0');
        for (let i = 0; i < 16; i++) star(X(z.x) + cos(i * 2.4) * a * unit * 0.42, Y(z.y - 1.2) + sin(i * 2.4) * a * unit * 0.34, 12 * (1.2 - a), '#fff6b8');
      }
    }
    sky();
    if (activePuzzle) {
      c.fillStyle = '#060b1f99';
      c.fillRect(0, 0, w, h);
      frozen = true;
    }
    if (overview && time < until) label(hint, w / 2, shortMap ? 21 : h - 88, shortMap ? 12 : 14);
  }

  root.probe = () => ({ me, path, missions, busy: pending !== null || reveal || nextGo, area, count, found, X, Y }); // 自動テストの入口
  document.body.append(root);
  ui();
  resume();
  return { paint, back, resume, offline, message };
}
