import { goals, enemy, route, EXIT, FLOORS, prize, loadout } from './mine.js?v=4';
import { plan, modes } from './explore.js?v=5';
import { drawGear } from './gear-art.js?v=3';
import { ITEMS, untilMorning } from './rules.js?v=16';

const colors = { stone: '#a09ba9', iron: '#f49a63', silver: '#c0edff', gold: '#ffd34e', shard: '#45eaff' };
const names = ['ひかりの坑道', '銀の岩場', '王さまの間', 'マグマの回廊', 'まほうの遺跡', 'ドラゴンのねどこ'];
const floorPalettes = [
  ['#51415a', '#5d4b63'],
  ['#28566a', '#325e74'],
  ['#563c67', '#684673'],
  ['#6a312c', '#7c3a32'],
  ['#33366e', '#3e4280'],
  ['#422a3e', '#52344a'],
];
const enemyNames = { slime: 'スライム', king: 'スライム王', fire: '炎スライム', golem: 'ゴーレム', dragon: '古代ドラゴン' };
const ores = { shard: '水晶', silver: '銀', iron: '鉄', gold: '金', stone: '石' };
const messages = {
  blocked: '手前の 岩を ほるよ',
  stale: 'なかまが 先に ほったよ',
  blockedHit: '🛡️ よろいが 守ってくれた！',
  guard: '🛡️ 盾で はねかえした！',
  hurt: 'いたっ！',
  rest: 'ひとやすみ。宝物は そのまま！',
  beat: '💥 まものを たおした！',
  hungry: '🍙 おなかが すいたよ',
  eat: '🍙 ごはんを食べて 回復！',
  locked: '💎 水晶と 👾 まものを さがそう',
  won: '🎉 地下6階クリア！ 🌟 ほしのかけらゲット！',
  hit: 'もうすこし！',
  invalid: 'もちものを 確認中…',
};

export function caveView({ finish, share, sheet, button, footer, bag, avatar, send, sound, drawEmoji, now }) {
  const el = (tag, cls = '') => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  };
  const back = sheet.querySelector('header button');
  back.textContent = '🏠 島に帰る';
  back.setAttribute('aria-label', '島に帰る');
  back.onclick = leave;

  // 1. 階層＆目標バー
  const hud = el('div', 'caveHud');
  const floorsEl = el('div', 'caveFloors');
  const goalsEl = el('div', 'caveGoals');
  hud.append(floorsEl, goalsEl);

  // 2. 体力・満腹・ごはん残数
  const vitals = el('div', 'caveVitals');
  const heartsEl = el('span', 'caveHearts');
  const hunWrap = el('span', 'caveHun');
  const hunMeter = el('span', 'caveMeter');
  const hunFill = el('i');
  hunMeter.append(hunFill);
  const hunNum = el('b');
  hunWrap.append('🍙', hunMeter, hunNum);
  const foodCountEl = el('span', 'caveFoodCount');
  vitals.append(heartsEl, hunWrap, foodCountEl);

  // 3. 今の行動バナー（完了・空腹時のアクション付き）
  const banner = el('div', 'caveBanner');
  const bannerText = el('span');
  const bannerActions = el('div', 'caveBannerActions');
  banner.append(bannerText, bannerActions);

  // 4. 盤面キャンバス
  const board = el('canvas', 'cavern');
  board.width = 700;
  board.height = 600;

  // 5. リアルタイム収穫トレイ
  const lootEl = el('div', 'caveLoot');

  // 6. 方針ボタン & 再生/速度/シェアボタン
  sheet.append(hud, vitals, banner, board, lootEl);
  const choices = footer();
  choices.className = 'caveModes';
  const controls = footer();
  controls.className = 'caveControls';
  const meta = el('small', 'caveMeta');
  const clock = el('small', 'caveClock');
  sheet.append(meta, clock);

  const gear = loadout(bag(), ITEMS);
  const loot = {};
  const popups = [];
  let mode = 'balanced',
    paused = false,
    fast = false,
    state,
    priority = null,
    action = null,
    returning = false,
    hungry = false,
    gathered = false,
    step = null;
  let next = 0,
    lastSecond = -1,
    last = '',
    time = 0,
    trail = [],
    locked = 0;

  const xy = (i) => [(i % 7) * 100 + 50, Math.floor(i / 7) * 100 + 50];
  function popup(tileIndex, text, color = '#fff7cc') {
    const [x, y] = xy(tileIndex);
    popups.push({ x, y: y - 16, text, color, born: performance.now() });
    if (popups.length > 8) popups.shift();
  }

  const options = Object.entries(modes).map(([key, name]) => {
    const b = button(choices, name, () => {
      if (!state || returning) return;
      mode = key;
      paused = false;
      priority = null;
      last = '';
      next = performance.now() + 260;
      refresh();
    });
    return { key, name, el: b };
  });

  const pauseBtn = button(controls, '⏸ 一時停止', () => {
    if (!state || returning) return;
    paused = !paused;
    if (!paused) {
      if (state.d.won && mode !== 'mining') mode = 'mining';
      next = performance.now() + 220;
    }
    refresh();
  });
  const speedBtn = button(controls, '▶ 1倍速', () => {
    fast = !fast;
    if (!paused && next > performance.now() + 300) next = performance.now() + 220;
    refresh();
  });
  const shareBtn = button(controls, '🎁 ごはんを渡す', () => {
    if (!state || returning) return;
    paused = true;
    priority = null;
    refresh();
    share(state.peers, state.d);
  });
  shareBtn.hidden = true;

  function leave() {
    returning = true;
    if (!action) return finish(loot);
    bannerText.textContent = '最後の ひと仕事を 確認中…';
  }
  function act(m) {
    if (!state || action || returning) return;
    const payload = m.food ? { food: m.food } : m.guard ? { guard: true } : { i: m.i, hp: m.hp };
    action = { ...payload, target: m.target ?? m.i ?? state.d.pos };
    locked = performance.now();
    send({ t: 'shore', a: 'mine', seq: state.d.seq, day: state.d.day, ...payload });
  }

  board.onclick = (e) => {
    if (!state || returning) return;
    const r = board.getBoundingClientRect(),
      i = Math.floor(((e.clientX - r.left) * 7) / r.width) + 7 * Math.floor(((e.clientY - r.top) * 6) / r.height);
    if (i === EXIT && (goals(state.tiles) || state.d.won)) {
      last = state.d.won ? '今日の 宝箱は 開けたよ' : '💎 水晶と 👾 まものが あと ' + goals(state.tiles) + 'つ';
      refresh();
      return;
    }
    if (i !== EXIT && !state.tiles[i]?.hp) return;
    priority = i;
    paused = false;
    next = performance.now() + 100;
    refresh();
  };

  function update(m) {
    const { d, tiles, result } = m;
    const prevAct = action;
    if (state && state.d.day !== d.day) {
      trail = [];
      last = '新しい朝！ 地下1階から 自動スタート';
      mode = 'balanced';
      paused = false;
      priority = action = null;
      gathered = false;
      next = performance.now() + 550;
    } else if (result === 'enter') {
      action = null;
      paused = !!d.won;
      next = performance.now() + 450;
      last = d.won ? '今日の 宝箱は クリア済み！' : '自動で 探検スタート！';
    } else if (result) {
      action = null;
      time = performance.now();
      const baseDelay = result === 'down' ? 1050 : result === 'eat' ? 520 : 580;
      next = time + (fast ? Math.round(baseDelay * 0.55) : baseDelay);
      const from = state?.d.pos ?? d.pos;
      trail = state?.d.z === d.z && result !== 'rest' ? [from, ...(route(tiles, from, d.pos) || [])] : [];
      const item = result === 'down' ? prize[d.z - 1] : result === 'won' ? prize[d.z] : colors[result] ? result : null;
      if (item) loot[item] = (loot[item] || 0) + 1;
      if (['iron', 'silver', 'gold'].includes(result)) gathered = true;
      const fxPos = prevAct?.target ?? d.pos;
      if (result === 'down') {
        priority = null;
        gathered = false;
        popup(d.pos, '🎉 地下' + (d.z + 1) + '階へ！', '#ffe66d');
      } else if (result === 'won') {
        priority = null;
        gathered = false;
        paused = true;
        popup(d.pos, '🌟 ほしのかけら！', '#ffe66d');
      } else if (result === 'eat') {
        const fk = prevAct?.food;
        popup(d.pos, (ITEMS[fk]?.e || '🍙') + ' +' + (ITEMS[fk]?.food || ''), '#98f5b1');
      } else if (result === 'guard') {
        popup(fxPos, '🛡️ -' + gear.counter, '#9ee8ff');
      } else if (result === 'blockedHit') {
        popup(d.pos, '🛡️ よろい！', '#cfe4ff');
      } else if (result === 'beat') {
        popup(fxPos, '💥 たおした！', '#ffb399');
      } else if (result === 'hit' || (result === 'walk' && enemy(state?.tiles?.[fxPos]))) {
        const wasEnemy = enemy(state?.tiles?.[fxPos]);
        popup(fxPos, wasEnemy ? '⚔️ -' + gear.power : '⛏️ -' + gear.minePower, wasEnemy ? '#ffb399' : '#fff0a8');
      } else if (item && ores[item]) {
        popup(fxPos, ITEMS[item].e + ' +' + ores[item], '#ffe985');
      }
      last = messages[result] || (item ? ITEMS[item].e + ' ' + (ores[item] || '') + ' ＋1' : '');
      if (result === 'won' || result === 'down' || result === 'beat') sound.chime();
      else sound.pop();
    }
    state = m;
    if (returning && !action) return finish(loot);
    if (priority != null && priority !== EXIT && !tiles[priority]) priority = null;
    refresh();
  }

  function hasRemainingOre(tiles) {
    return tiles.some((t) => ['iron', 'silver', 'gold'].includes(t?.k));
  }

  function refresh() {
    const { d, tiles, peers } = state;
    const crystals = tiles.filter((t) => t?.k === 'shard').length;
    const monsters = tiles.filter((t) => enemy(t)).length;
    const left = crystals + monsters;
    const active = !paused || priority != null;
    step = active ? plan(state, bag(), ITEMS, mode, priority, gathered, true) : null;
    hungry = !!step?.hungry;
    if (active && !step && !action) {
      paused = true;
      priority = null;
    }

    // 1. 階層ステッパー & 目標バッジ
    const floorKey = d.z + ':' + d.won + ':' + crystals + ':' + monsters;
    if (hud.dataset.key !== floorKey) {
      hud.dataset.key = floorKey;
      floorsEl.replaceChildren();
      for (let z = 0; z < FLOORS; z++) {
        const pill = el('span', z < d.z || (z === FLOORS - 1 && d.won) ? 'done' : z === d.z ? 'cur' : '');
        pill.textContent = (z < d.z || (z === FLOORS - 1 && d.won) ? '✓' : '') + 'B' + (z + 1);
        floorsEl.append(pill);
      }
      const floorName = el('span', 'floorName');
      floorName.textContent = names[d.z];
      floorsEl.append(floorName);

      goalsEl.replaceChildren();
      if (d.won) {
        const g = el('span', 'open');
        g.textContent = '🎉 本日クリア！';
        goalsEl.append(g);
      } else if (!left) {
        const g = el('span', 'open');
        g.textContent = '🎁 宝箱オープン！';
        goalsEl.append(g);
      } else {
        const cBadge = el('span', crystals ? '' : 'done');
        cBadge.textContent = crystals ? '💎 水晶 あと' + crystals : '💎 OK';
        goalsEl.append(cBadge);
        if (d.z > 0) {
          const mBadge = el('span', monsters ? '' : 'done');
          mBadge.textContent = monsters ? '👾 まもの あと' + monsters : '👾 OK';
          goalsEl.append(mBadge);
        }
      }
    }

    // 2. 体力・満腹バー・ごはん残数
    const hun = Math.floor(bag().hun);
    const foodTotal = Object.keys(bag().bag).reduce((sum, k) => sum + (ITEMS[k]?.food ? bag().bag[k] : 0), 0);
    heartsEl.textContent = '❤️'.repeat(d.hearts) + '🤍'.repeat(Math.max(0, 3 - d.hearts));
    hunFill.style.width = Math.max(0, Math.min(100, hun)) + '%';
    hunFill.style.background = hun < 15 ? '#d9534f' : hun < 40 ? '#e89b3c' : '#24896b';
    hunNum.textContent = String(hun);
    foodCountEl.textContent = foodTotal ? '🍱 ごはん×' + foodTotal : '🍱 なし';
    foodCountEl.className = 'caveFoodCount' + (foodTotal ? '' : ' empty');

    // 3. 今の行動バナー
    const targetTile = tiles[step?.i];
    let statusMsg = '';
    if (hungry) {
      statusMsg = '🍙 ごはんがなくなったよ！ 島に帰って食べよう';
    } else if (d.won && paused) {
      statusMsg = hasRemainingOre(tiles)
        ? '🎉 地下6階クリア！ 残りの鉱石もほれるよ'
        : '🎉 今日のどうくつは ぜんぶクリア！';
    } else if (paused) {
      statusMsg = '⏸ 一時停止中（▶ 再開でつづきから）';
    } else if (step?.guard) {
      statusMsg = '🛡️ まものの攻撃！ 盾で はねかえすよ（-' + gear.counter + '）';
    } else if (step?.food) {
      statusMsg = (ITEMS[step.food]?.e || '🍙') + ' ごはんを食べて 回復中…';
    } else if (priority != null) {
      statusMsg = '👆 えらんだ場所へ むかっているよ';
    } else if (step?.i === EXIT) {
      statusMsg = d.z === FLOORS - 1 ? '🎁 宝箱をあけて 🌟 ほしのかけらゲット！' : '🎁 宝箱をあけて 地下' + (d.z + 2) + '階へ！';
    } else if (targetTile) {
      statusMsg = enemy(targetTile)
        ? '⚔️ ' + (enemyNames[targetTile.k] || 'まもの') + 'と 戦っているよ（攻撃' + gear.power + '）'
        : '⛏️ ' + (ores[targetTile.k] || '岩') + 'を ほっているよ';
    } else if (last) {
      statusMsg = last;
    } else {
      statusMsg = '✨ 自動で 探検しているよ';
    }
    banner.className = 'caveBanner' + (hungry ? ' warn' : d.won && paused ? ' clear' : '');
    bannerText.textContent = statusMsg;

    const showReturn = hungry || (d.won && paused);
    const showMineMore = d.won && paused && hasRemainingOre(tiles) && !hungry;
    const actKey = showReturn + ':' + showMineMore;
    if (bannerActions.dataset.key !== actKey) {
      bannerActions.dataset.key = actKey;
      bannerActions.replaceChildren();
      if (showReturn) button(bannerActions, '🏠 島に帰る', leave, 'ok');
      if (showMineMore) {
        button(bannerActions, '⛏️ 残りの鉱石をほる', () => {
          mode = 'mining';
          paused = false;
          next = performance.now() + 200;
          refresh();
        });
      }
    }

    // 4. 収穫トレイ
    const lootEntries = Object.entries(loot);
    const lootKey = JSON.stringify(lootEntries);
    if (lootEl.dataset.key !== lootKey) {
      lootEl.dataset.key = lootKey;
      lootEl.textContent = lootEntries.length
        ? '🎒 今回の収穫：' + lootEntries.map(([k, n]) => (ITEMS[k]?.e || '') + '×' + n).join('　')
        : '🎒 今回の収穫：まだなし（自動で集めるよ）';
    }

    // 5. ボタン状態
    for (const { key, el: b } of options) {
      b.className = mode === key ? 'ok' : '';
      b.setAttribute('aria-pressed', String(mode === key));
    }
    pauseBtn.textContent = paused ? '▶ 再開' : '⏸ 一時停止';
    pauseBtn.className = paused ? 'ok' : '';
    speedBtn.textContent = fast ? '⚡ 2倍速' : '▶ 1倍速';
    speedBtn.className = fast ? 'ok' : '';
    shareBtn.hidden = !(peers.length && foodTotal > 0);

    meta.textContent =
      '⛏️ 採掘' +
      gear.minePower +
      '　⚔️ 攻撃' +
      gear.power +
      '　🛡️ 反撃' +
      gear.counter +
      (d.z >= 3 && gear.power < 2 ? '　｜　💡 かじやで武器を作るとラクになるよ' : '　｜　岩や敵をタップで優先');
  }

  function advance(t) {
    if (action && t - locked > 5000) {
      if (returning) return finish(loot, true);
      action = priority = null;
      paused = true;
      last = '通信を確認してね';
      refresh();
    }
    if (returning || document.hidden || action || !step || hungry || t < next) return;
    act(step);
  }

  const c = board.getContext('2d');
  function paint(t) {
    if (!state) return;
    advance(t);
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
      rect(-48, -48, 96, 96, 14, (floorPalettes[d.z] || floorPalettes[0])[i % 2]);
      circle(-29, 24, 4, '#ffffff15');
      circle(-19, 29, 2, '#ffffff24');
      if (i === EXIT) {
        if (!left && !d.won) circle(0, 0, 44 + wave * 3, '#ffd25388');
        rect(-36, -29, 72, 56, 8, '#763e29');
        rect(-35, -30, 70, 24, 6, '#f99c38');
        for (const xx of [-27, 17]) rect(xx, -30, 10, 57, 3, '#ffd363');
        rect(-10, -8, 20, 20, 4, '#ffdc78');
        circle(0, 0, 4, dark);
        if (left || d.won) drawEmoji(c, d.won ? '✅' : '🔒', 19, 16, 35);
        else drawEmoji(c, '✨', 24, -22, 30);
      } else if (a?.k === 'wall') {
        rect(-50, -47, 100, 96, 9, '#29263e');
        rect(-49, -48, 98, 67, 13, '#403d54');
        rect(-42, -41, 77, 10, 5, '#535269');
        rect(-17, 24, 10, 21, 4, dark);
      } else if (enemy(a)) {
        const king = a.k === 'king',
          fire = a.k === 'fire',
          golem = a.k === 'golem',
          dragon = a.k === 'dragon',
          alert = d.danger === i;
        c.translate(0, wave * 4);
        if (golem) {
          const body = alert ? '#ff6c56' : '#8d9cb0';
          rect(-36, -32, 72, 60, 12, body);
          rect(-28, -24, 56, 16, 6, alert ? '#ff9985' : '#b2c2d6');
          circle(-14, -10, 6, '#3ae8ff');
          circle(14, -10, 6, '#3ae8ff');
          rect(-14, 8, 28, 6, 3, dark);
        } else if (dragon) {
          const body = alert ? '#ff4f42' : '#9c2c44';
          poly([[-42, -8], [-22, -32], [-10, -4], [-34, 16]], '#d9534f');
          poly([[42, -8], [22, -32], [10, -4], [34, 16]], '#d9534f');
          circle(0, 2, 34, body);
          rect(-36, 4, 72, 24, 12, body);
          circle(-14, -4, 6, '#ffe052');
          circle(14, -4, 6, '#ffe052');
          circle(-14, -4, 3, dark);
          circle(14, -4, 3, dark);
          rect(-12, 10, 24, 6, 3, '#ffd54f');
          drawEmoji(c, '👑', 0, -31, 36);
        } else {
          const body = alert ? '#ff6c56' : fire ? '#ff8b3d' : king ? '#cb80ff' : '#78dcb7';
          circle(0, 1, 34, body);
          rect(-40, 4, 80, 26, 13, body);
          circle(-15, -2, 5, dark);
          circle(15, -2, 5, dark);
          rect(-5, 6, 10, 5, 2, dark);
          circle(-14, -18, 6, '#ffffff99');
          if (king) drawEmoji(c, '👑', 0, -29, 39);
          if (fire) drawEmoji(c, '🔥', 0, -29, 32);
        }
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
      if (step?.i === i || (step?.guard && d.danger === i)) {
        c.strokeStyle = step?.guard ? '#7ce8ff' : '#fff1a2';
        c.lineWidth = 5 + wave;
        c.beginPath();
        c.roundRect(-45, -45, 90, 90, 15);
        c.stroke();
      }
      if (priority === i) drawEmoji(c, '📍', -28, -26, 28);
      if (a?.hp) {
        rect(-33, 32, 66, 10, 5, dark);
        rect(-31, 34, (62 * a.hp) / a.max, 6, 3, enemy(a) ? '#ff836e' : '#ffda75');
      }
      c.restore();
    });

    // 予定ルートを点線で描画（どこに向かっているか一目でわかる）
    if (step?.path?.length > 1) {
      c.save();
      c.strokeStyle = '#ffe985bb';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.setLineDash([12, 12]);
      c.lineDashOffset = -(t / 35);
      c.beginPath();
      step.path.forEach((idx, n) => {
        const [px, py] = xy(idx);
        if (n === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      });
      c.stroke();
      c.restore();
    }

    let [x, y] = xy(d.pos);
    if (trail.length > 1) {
      const u = Math.min(1, Math.max(0, (t - time) / Math.min(360, trail.length * 60))) * (trail.length - 1),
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

    // フローティング演出テキスト
    for (let k = popups.length - 1; k >= 0; k--) {
      const p = popups[k],
        age = t - p.born;
      if (age > 950) {
        popups.splice(k, 1);
        continue;
      }
      const prog = age / 950;
      c.save();
      c.globalAlpha = 1 - prog * prog;
      c.font = '900 28px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 6;
      c.strokeStyle = '#201d36';
      c.strokeText(p.text, p.x, p.y - prog * 36);
      c.fillStyle = p.color;
      c.fillText(p.text, p.x, p.y - prog * 36);
      c.restore();
    }
  }

  return {
    refreshFood() {
      if (state) update({ ...state, result: undefined });
    },
    update,
    paint,
  };
}
