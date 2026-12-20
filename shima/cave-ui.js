import { goals, enemy, route, EXIT, prize, loadout } from './mine.js?v=2';
import { drawGear } from './gear-art.js?v=1';
import { ITEMS, untilMorning } from './rules.js?v=11';

const colors = { stone: '#a09ba9', iron: '#f49a63', silver: '#c0edff', gold: '#ffd34e', shard: '#45eaff' };
const names = ['ひかりの坑道', '銀の岩場', '王さまの間'];
const ores = { shard: '水晶', silver: '銀', iron: '鉄', gold: '金', stone: '石' };
const messages = {
  blocked: '手前の 岩を こわそう',
  stale: 'なかまが 先に ほったよ',
  blockedHit: 'よろいが 守ってくれた！',
  guard: '盾で はねかえした！',
  hurt: 'いたっ！ 赤いときは 盾だよ',
  rest: 'ひとやすみ。宝物は そのまま！',
  beat: 'まものを たおした！',
  hungry: 'おなかが すいたよ。ごはんを たべよう',
  eat: 'おなか かいふく！',
  locked: '水晶と まものを さがそう',
  won: '💎 宝石ゲット！ また あした！',
  hit: 'もうすこし！',
  invalid: 'もちものを みてみよう',
};
export function caveView({ share, sheet, label, button, footer, bag, avatar, send, sound, drawEmoji, now }) {
  const board = document.createElement('canvas');
  board.width = 700;
  board.height = 600;
  board.className = 'cavern';
  const status = document.createElement('small'),
    guide = document.createElement('small');
  const gear = loadout(bag(), ITEMS);
  const stats = document.createElement('small');
  sheet.append(status, stats, board, guide);
  const controls = footer();
  label((bag().bag.pick ? '⛏️ 採掘力２倍　' : '') + '赤い敵には盾　×で帰る');
  const clock = document.createElement('small');
  sheet.append(clock);
  let lastSecond = -1;
  let state,
    locked = 0,
    last = '',
    time = 0,
    from,
    trail = [];
  function act(m) {
    if (!state || (performance.now() - locked < 1800 && locked)) return;
    locked = performance.now();
    send({ t: 'shore', a: 'mine', seq: state.d.seq, day: state.d.day, ...m });
  }
  board.onclick = (e) => {
    if (!state) return;
    const r = board.getBoundingClientRect(),
      i = Math.floor(((e.clientX - r.left) * 7) / r.width) + 7 * Math.floor(((e.clientY - r.top) * 6) / r.height);
    const path = route(state.tiles, state.d.pos, i);
    if (!path) {
      guide.textContent = '手前の 岩を こわして 道をつくろう';
      return;
    }
    if (!path.length) return;
    act({ i, hp: state.tiles[i]?.hp || 0 });
  };
  function update(m) {
    const { d, tiles, peers, result } = m;
    if (state && state.d.day !== d.day) {
      trail = [];
      last = '新しい朝！ 地下１階から スタート';
      locked = 0;
    } else if (result) {
      locked = 0;
      time = performance.now();
      from = state?.d.pos ?? d.pos;
      trail = state?.d.z === d.z && result !== 'rest' ? [from, ...(route(tiles, from, d.pos) || [])] : [];
      last =
        messages[result] ||
        (result === 'down' ? ITEMS[prize[d.z - 1]].e + ' ゲット！' : colors[result] ? ores[result] + ' ＋1' : '');
      if (result === 'won' || result === 'down' || result === 'beat') sound.chime();
      else sound.pop();
    }
    state = m;
    const left = goals(tiles),
      danger = d.danger !== null && enemy(tiles[d.danger]);
    status.textContent =
      '地下' + (d.z + 1) + '階　' + names[d.z] + '　' + '❤️'.repeat(d.hearts) + '　🍙 ' + Math.floor(bag().hun);
    stats.textContent =
      (gear.weapon ? ITEMS[gear.weapon].e : '⚔️') +
      ' 攻撃' +
      gear.power +
      ' (🍙−' +
      gear.cost +
      ')　🛡️ 反撃' +
      gear.counter +
      (gear.armor === 'plate' ? (d.blocked ? '　防御ずみ' : '　防御１回') : '');
    const hint = d.won
      ? '今日の冒険はクリア！ 残った鉱石も掘れるよ'
      : left
        ? (d.z ? '水晶と まもの' : '光る水晶') + '　あと ' + left + '　タップで進もう！'
        : '上の 宝箱を タップ！';
    guide.textContent = danger ? '⚠️ つぎに 攻撃がくるよ！ 盾を おそう' : (last ? last + '　' : '') + hint;
    guide.style.color = danger ? '#be3d27' : '';
    controls.replaceChildren();
    const shield = button(controls, '🛡️ 盾', () => act({ guard: true }), danger ? 'ok' : '');
    shield.disabled = !danger;
    const food = Object.keys(bag().bag).filter((k) => ITEMS[k]?.food && bag().bag[k] > 0);
    if (peers.length && food.length) button(controls, '🎁', () => share(peers, d));
    if (!food.length) button(controls, '🍙 食料なし', () => {}).disabled = true;
    for (const k of food) {
      const b = button(controls, ITEMS[k].e + ' ×' + bag().bag[k], () => act({ food: k }));
      b.disabled = bag().hun >= 100;
      b.title = 'おなか ＋' + ITEMS[k].food;
    }
    paint(time);
  }
  const c = board.getContext('2d');
  function paint(t) {
    if (!state) return;
    const stamp = now(),
      second = Math.floor(stamp / 1000);
    if (lastSecond !== second) {
      lastSecond = second;
      clock.textContent = '朝の入れかえまで ' + untilMorning(stamp);
      clock.style.color = untilMorning(stamp).startsWith('0:') ? '#b44321' : '';
    }
    const { d, tiles, peers } = state;
    const rect = (x, y, w, h, r, color) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fillStyle = color;
      c.fill();
    };
    const circle = (x, y, r, color) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    const poly = (points, color) => {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    };
    const wave = Math.sin(t / 230),
      dark = '#201d36';
    c.fillStyle = dark;
    c.fillRect(0, 0, 700, 600);
    const left = goals(tiles);
    tiles.forEach((a, i) => {
      const x = (i % 7) * 100 + 50,
        y = Math.floor(i / 7) * 100 + 50;
      c.save();
      c.translate(x, y);
      rect(
        -48,
        -48,
        96,
        96,
        14,
        [
          ['#51415a', '#5d4b63'],
          ['#28566a', '#325e74'],
          ['#563c67', '#684673'],
        ][d.z][i % 2]
      );
      circle(-29, 24, 4, '#ffffff15');
      circle(-19, 29, 2, '#ffffff24');
      if (i === EXIT) {
        if (!left && !d.won) circle(0, 0, 44, '#ffd25377');
        rect(-36, -29, 72, 56, 8, '#763e29');
        rect(-35, -30, 70, 24, 6, '#f99c38');
        for (const xx of [-27, 17]) rect(xx, -30, 10, 57, 3, '#ffd363');
        rect(-10, -8, 20, 20, 4, '#ffdc78');
        circle(0, 0, 4, dark);
        if (left || d.won) drawEmoji(c, d.won ? '✅' : '🔒', 19, 16, 35);
      } else if (a?.k === 'wall') {
        rect(-50, -47, 100, 96, 9, '#29263e');
        rect(-49, -48, 98, 67, 13, '#403d54');
        rect(-42, -41, 77, 10, 5, '#535269');
        rect(-17, 24, 10, 21, 4, dark);
      } else if (enemy(a)) {
        const king = a.k === 'king',
          alert = d.danger === i;
        c.translate(0, wave * 4);
        circle(0, 1, 34, alert ? '#ff6c56' : king ? '#cb80ff' : '#78dcb7');
        rect(-40, 4, 80, 26, 13, alert ? '#ff6c56' : king ? '#cb80ff' : '#78dcb7');
        circle(-15, -2, 5, dark);
        circle(15, -2, 5, dark);
        rect(-5, 6, 10, 5, 2, dark);
        circle(-14, -18, 6, '#ffffff99');
        if (king) drawEmoji(c, '👑', 0, -29, 39);
        if (alert) drawEmoji(c, '❗', 31, -22, 38);
      } else if (a) {
        poly(
          [
            [-41, 12],
            [-28, -19],
            [4, -30],
            [34, -14],
            [42, 18],
            [23, 30],
            [-29, 29],
          ],
          '#747087'
        );
        poly(
          [
            [-41, 12],
            [-28, -19],
            [4, -30],
            [34, -14],
            [6, 0],
          ],
          '#aaa4b8'
        );
        if (a.k !== 'stone') {
          const crystal = a.k === 'shard';
          if (crystal) {
            c.shadowColor = '#3cf2ff';
            c.shadowBlur = 16 + wave * 8;
          }
          for (const dx of [-18, 12]) {
            const h = crystal ? 40 : 20;
            poly(
              [
                [dx - 13, 3],
                [dx, -h],
                [dx + 16, -7],
                [dx + 5, 18],
              ],
              colors[a.k]
            );
            poly(
              [
                [dx - 13, 3],
                [dx, -h],
                [dx + 1, 6],
              ],
              '#ffffffac'
            );
          }
          c.shadowBlur = 0;
          if (crystal) drawEmoji(c, '✨', 25, -28, 27);
        }
      }
      if (a?.hp) {
        rect(-33, 32, 66, 10, 5, dark);
        rect(-31, 34, (62 * a.hp) / a.max, 6, 3, enemy(a) ? '#ff836e' : '#ffda75');
      }
      c.restore();
    });
    const xy = (i) => [(i % 7) * 100 + 50, Math.floor(i / 7) * 100 + 50];
    let [x, y] = xy(d.pos);
    if (trail.length > 1) {
      const u = Math.min(1, Math.max(0, (t - time) / Math.min(420, trail.length * 70))) * (trail.length - 1),
        j = Math.floor(u);
      const [a, b] = xy(trail[j]),
        [e, f] = xy(trail[j + 1] ?? trail[j]);
      x = a + (e - a) * (u - j);
      y = b + (f - b) * (u - j);
    }
    circle(x, y, 39, '#f9d36c');
    circle(x, y, 33, '#fff4ce');
    drawEmoji(c, avatar, x, y + wave * 2, 54);
    if (gear.weapon) drawGear(c, gear.weapon, x + 27, y + 5, 48);
    if (gear.armor && !(gear.armor === 'plate' && d.blocked)) drawGear(c, gear.armor, x - 23, y + 19, 39);
    peers.forEach(({ av, pos }, j) => {
      const [a, b] = xy(pos);
      const dx = ((j % 3) - 1) * 26;
      circle(a + dx, b + 26, 19, '#99ebff');
      drawEmoji(c, av, a + dx, b + 26, 31);
    });
  }
  return {
    refreshFood() {
      if (state) update({ ...state, result: undefined });
    },
    update,
    paint,
  };
}
