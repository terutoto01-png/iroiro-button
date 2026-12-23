import { FLOORS, FLOOR_NAMES, GANBARI_CD, NODE_ICONS, NODE_LABELS, loadout } from './mine.js?v=15';
import { drawGear } from './gear-art.js?v=5';
import { ITEMS, untilReset } from './rules.js?v=26';

const oreColors = { iron: '#f49a63', silver: '#c0edff', gold: '#ffd34e', shard: '#45eaff' };
const oreNames = { iron: '鉄', silver: '銀', gold: '金', shard: '水晶', gem: '宝石', star: 'ほしのかけら' };
const palettes = [
  ['#2b233d', '#3b3154', '#524468'],
  ['#1d3848', '#274d61', '#38677d'],
  ['#252c52', '#333d6e', '#46548f'],
  ['#421f22', '#5b2a2d', '#75383a'],
  ['#27224d', '#373069', '#4c438a'],
  ['#291828', '#3e233c', '#573252'],
];

export function caveView({ finish, sheet, button, footer, bag, avatar, send, sound, drawEmoji, now }) {
  const el = (tag, cls = '') => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  };
  const back = sheet.querySelector('header button');
  back.textContent = '🏠 島に帰る';
  back.setAttribute('aria-label', '島に帰る');
  back.onclick = leave;

  // 1. フロア進行（B1〜B6）
  const hud = el('div', 'caveHud');
  const floorsEl = el('div', 'caveFloors');
  hud.append(floorsEl);

  // 2. ノードマップ（鉱山 → イベント → 敵 → 宝 → ボス）
  const mapEl = el('div', 'caveNodeMap');

  // 3. ダンジョン専用HPバー
  const hpBar = el('div', 'caveVitals');
  const hpLabel = el('span', 'caveHpText');
  const hpMeter = el('span', 'caveMeter');
  const hpFill = el('i');
  hpMeter.append(hpFill);
  const statsBadge = el('span', 'caveFoodCount');
  hpBar.append(hpLabel, hpMeter, statsBadge);

  // 4. ライブ状況バナー
  const banner = el('div', 'caveBanner');
  const bannerText = el('span');
  const bannerActions = el('div', 'caveBannerActions');
  banner.append(bannerText, bannerActions);

  // 5. 横スクロールキャンバス
  const board = el('canvas', 'cavern side');
  board.width = 700;
  board.height = 310;

  // 6. 今回の収穫
  const lootEl = el('div', 'caveLoot');

  // 7. プレイヤー操作：がんばりボタン ＋ ごはんボタン
  sheet.append(hud, mapEl, hpBar, banner, board, lootEl);
  const ganbariRow = footer();
  ganbariRow.className = 'caveGanbariRow';
  const foodRow = footer();
  foodRow.className = 'caveFoodRow';
  const clock = el('small', 'caveClock');
  sheet.append(clock);

  const ganbariBtn = button(ganbariRow, '🔥 がんばり！（次の攻防UP）', () => {
    if (!state || returning || koAt || state.d.won) return;
    if (state.d.ganbari || now() - (state.d.ganbariAt || 0) < GANBARI_CD) return;
    send({ t: 'shore', a: 'mine', seq: state.d.seq, week: state.d.week, ganbari: true });
  }, 'ganbari');

  const loot = {};
  const popups = [];
  let state = null,
    pending = false,
    returning = false,
    koAt = 0,
    nextStep = 0,
    lockedAt = 0,
    lastSec = -1,
    scrollX = 0,
    lungeAt = 0,
    hurtAt = 0,
    enterNodeAt = 0,
    bannerMsg = 'どうくつへ 出発！';

  function addPopup(x, y, text, color = '#fff7cc') {
    popups.push({ x, y, text, color, born: performance.now() });
    if (popups.length > 10) popups.shift();
  }

  function leave() {
    if (returning) return;
    returning = true;
    finish(loot);
  }

  function step() {
    if (!state || pending || returning || koAt || state.d.won || state.d.hp <= 0) return;
    pending = true;
    lockedAt = performance.now();
    send({ t: 'shore', a: 'mine', seq: state.d.seq, week: state.d.week, step: true });
  }

  function update(m) {
    const prevZ = state?.d?.z;
    const prevNode = state?.d?.node;
    const prevWeek = state?.d?.week;
    state = m;
    const { d, outcome } = m;
    const tNow = performance.now();

    if (prevWeek !== undefined && prevWeek !== d.week) {
      koAt = 0;
      pending = false;
      bannerMsg = '🌅 新しい1週間！ 地下1階から スタート！';
      nextStep = tNow + 700;
    } else if (m.result === 'enter') {
      pending = false;
      koAt = 0;
      enterNodeAt = tNow;
      nextStep = tNow + 650;
      bannerMsg = d.won
        ? '🏆 今週のダンジョンは 制覇済み！ 次の月曜にリセット'
        : d.cleared > 0
          ? '⏭️ B' + d.cleared + 'までスキップ！ 地下' + (d.z + 1) + '階から スタート'
          : '🏃 地下1階 スタート！ 自動で 進むよ';
    } else if (outcome) {
      const r = outcome.result;
      if (r === 'eat') {
        addPopup(185, 165, (ITEMS[outcome.food]?.e || '🍙') + ' HP+' + outcome.heal, '#98f5b1');
        bannerMsg = (ITEMS[outcome.food]?.e || '🍙') + ' を食べて HPが ' + outcome.heal + ' 回復！';
        sound.pop();
      } else if (r === 'ganbari') {
        addPopup(185, 150, '🔥 がんばり！', '#ffcf56');
        bannerMsg = '🔥 がんばり発動！ 次の攻撃と防御がアップ！';
        sound.chime();
      } else if (r !== 'cd' && r !== 'invalid') {
        pending = false;
        if (outcome.item) loot[outcome.item] = (loot[outcome.item] || 0) + (outcome.qty || 1);
        if (r === 'mineHit') {
          lungeAt = tNow;
          addPopup(490, 175, '⛏️ -' + outcome.dmg, '#fff0a8');
          bannerMsg = '⛏️ 鉱脈を ほっているよ！';
          sound.pop();
        } else if (r === 'mined') {
          lungeAt = tNow;
          addPopup(490, 165, (ITEMS[outcome.item]?.e || '⛏️') + ' +' + outcome.qty, '#ffe66d');
          bannerMsg = '⛏️ ' + (oreNames[outcome.item] || '鉱石') + ' ×' + outcome.qty + ' をゲット！';
          sound.pop();
        } else if (r === 'event') {
          if (outcome.ev === 'spring') {
            addPopup(185, 165, '💧 HP+' + outcome.heal, '#7ce8ff');
            bannerMsg = '💧 いやしの泉！ HPが ' + outcome.heal + ' 回復した！';
            sound.chime();
          } else if (outcome.ev === 'vein') {
            addPopup(490, 165, '🔷 +1', '#7ce8ff');
            bannerMsg = '✨ キラキラ鉱脈！ 水晶を みつけた！';
            sound.chime();
          } else if (outcome.ev === 'pouch') {
            addPopup(490, 165, '🍙 +1', '#ffe66d');
            bannerMsg = '🎒 旅人のわすれもの！ おにぎりを 拾った！';
            sound.chime();
          } else if (outcome.ev === 'coins') {
            addPopup(490, 165, '🪙 +' + outcome.money, '#ffe66d');
            bannerMsg = '🪙 落ちていたコイン！ ' + outcome.money + '円を ゲット！';
            sound.chime();
          } else if (outcome.ev === 'campfire') {
            addPopup(185, 155, '🔥 勇気UP！', '#ffcf56');
            bannerMsg = '🔥 勇気のたき火！ 自動で がんばり発動！';
            sound.chime();
          } else if (outcome.ev === 'box') {
            addPopup(490, 165, (ITEMS[outcome.item]?.e || '📦') + ' +1', '#ffe66d');
            bannerMsg = '📦 ふしぎな小箱から ' + (oreNames[outcome.item] || 'お宝') + '！';
            sound.chime();
          } else if (outcome.ev === 'done') {
            bannerMsg = '👣 ここは もう とった あと。 先へ進もう！';
          } else if (outcome.ev === 'herbs') {
            addPopup(185, 165, '🌿 HP+' + outcome.heal + (outcome.item ? ' 🍎+1' : ''), '#98f5b1');
            bannerMsg = outcome.item ? '🌿 薬草のしげみ！ HP回復＆りんごゲット！' : '🌿 薬草のしげみ！ HPが 回復した！';
            sound.chime();
          } else {
            if (outcome.edmg > 0) {
              hurtAt = tNow;
              addPopup(185, 165, '-' + outcome.edmg, '#ff7d6b');
              bannerMsg = '🪨 落石！ HP -' + outcome.edmg;
            } else {
              addPopup(185, 165, '🛡️ ガード！', '#9ee8ff');
              bannerMsg = '🛡️ 落石を しっかり防いだ！';
            }
            sound.pop();
          }
        } else if (r === 'chest') {
          addPopup(490, 160, (ITEMS[outcome.item]?.e || '🎁') + ' +' + outcome.qty, '#ffe66d');
          bannerMsg = '🎁 宝箱から ' + (oreNames[outcome.item] || 'お宝') + ' ×' + outcome.qty + '！';
          sound.chime();
        } else if (r === 'clash') {
          lungeAt = tNow;
          hurtAt = tNow;
          addPopup(490, 165, (outcome.boosted ? '🔥 ' : '⚔️ ') + '-' + outcome.dmg, outcome.boosted ? '#ffd34e' : '#ffb399');
          if (outcome.counter) addPopup(490, 130, '🛡️ 反撃-' + outcome.counter, '#9ee8ff');
          addPopup(185, 165, '-' + outcome.edmg, '#ff7d6b');
          bannerMsg = '⚔️ 攻撃 -' + outcome.dmg + ' ／ ダメージ -' + outcome.edmg;
          sound.pop();
        } else if (r === 'beat') {
          lungeAt = tNow;
          addPopup(490, 160, '💥 たおした！', '#ffe66d');
          bannerMsg = '💥 敵を たおした！ 先へ進もう！';
          sound.chime();
        } else if (r === 'down') {
          lungeAt = tNow;
          addPopup(490, 150, '🎉 フロア突破！', '#ffe66d');
          bannerMsg = '🎉 ボス撃破！ 地下' + (d.z + 1) + '階へ！';
          sound.chime();
        } else if (r === 'won') {
          lungeAt = tNow;
          addPopup(490, 145, '🌟 全踏破！', '#ffe66d');
          bannerMsg = '🏆 地下6階 古代ドラゴン撃破！ 今週クリア！';
          sound.chime();
        } else if (r === 'ko') {
          hurtAt = tNow;
          koAt = tNow;
          addPopup(185, 155, '💫 くるくる…', '#ffb399');
          bannerMsg = '💫 HPが0に！ くるくるして 島に戻るよ…';
          sound.pop();
        }
        nextStep = tNow + (r === 'down' ? 1150 : 820);
      }
    }

    if (prevZ !== d.z || prevNode !== d.node) enterNodeAt = tNow;
    refresh();
  }

  function refresh() {
    if (!state) return;
    const { d, floor } = state;
    const gear = loadout(bag(), ITEMS);

    // 1. フロアピル（B1〜B6）
    const fKey = d.z + ':' + d.cleared + ':' + d.won;
    if (hud.dataset.key !== fKey) {
      hud.dataset.key = fKey;
      floorsEl.replaceChildren();
      for (let z = 0; z < FLOORS; z++) {
        const done = z < d.cleared;
        const pill = el('span', done ? 'done' : z === d.z ? 'cur' : '');
        pill.textContent = (done ? '✓' : '') + 'B' + (z + 1);
        floorsEl.append(pill);
      }
      const fname = el('span', 'floorName');
      const themeTag = floor?.at(-1)?.theme || '';
      fname.textContent = (FLOOR_NAMES[d.z] || '') + (themeTag ? '　' + themeTag : '');
      floorsEl.append(fname);
    }

    // 2. ノードマップ（鉱山 → イベント → 敵 → 宝 → ボス）
    const nKey = d.z + ':' + d.node + ':' + d.won + ':' + (d.got || []);
    if (mapEl.dataset.key !== nKey) {
      mapEl.dataset.key = nKey;
      mapEl.replaceChildren();
      (floor || []).forEach((n, idx) => {
        if (idx > 0) {
          const arrow = el('i', 'nodeArrow');
          arrow.textContent = '›';
          mapEl.append(arrow);
        }
        const done = d.won || idx < d.node;
        const cur = !d.won && idx === d.node;
        const pill = el('span', 'nodePill' + (done ? ' done' : cur ? ' cur' : ''));
        pill.textContent = done ? '✓' : NODE_ICONS[n.kind] + (n.kind === 'boss' ? 'ボス' : '');
        pill.title = NODE_LABELS[n.kind];
        if (!done && !cur && n.kind !== 'boss' && d.got?.includes(idx)) pill.style.opacity = 0.4; // もう とった
        mapEl.append(pill);
      });
    }

    // 3. HPバー＆装備ステータス
    hpLabel.textContent = '❤️ HP ' + d.hp + '/' + d.maxHp;
    const ratio = d.maxHp ? (100 * d.hp) / d.maxHp : 0;
    hpFill.style.width = Math.max(0, Math.min(100, ratio)) + '%';
    hpFill.style.background = ratio <= 25 ? '#e04f4f' : ratio <= 55 ? '#eb9b38' : '#24996e';
    statsBadge.textContent = '⚔️' + gear.power + ' 🛡️' + gear.def;

    // 4. バナー
    banner.className = 'caveBanner' + (koAt ? ' warn' : d.won ? ' clear' : '');
    bannerText.textContent = bannerMsg;
    const actKey = String(!!d.won);
    if (bannerActions.dataset.key !== actKey) {
      bannerActions.dataset.key = actKey;
      bannerActions.replaceChildren();
      if (d.won) button(bannerActions, '🏠 島に帰る', leave, 'ok');
    }

    // 5. 収穫トレイ
    const entries = Object.entries(loot);
    const lKey = JSON.stringify(entries);
    if (lootEl.dataset.key !== lKey) {
      lootEl.dataset.key = lKey;
      lootEl.textContent = entries.length
        ? '🎒 今回の収穫：' + entries.map(([k, n]) => (ITEMS[k]?.e || '') + '×' + n).join('　')
        : '🎒 今回の収穫：まだなし';
    }

    // 6. ごはんボタン（HP回復）
    const foods = Object.keys(bag().bag).filter((k) => ITEMS[k]?.food && bag().bag[k] > 0);
    const foodKey = JSON.stringify([foods.map((k) => [k, bag().bag[k]]), d.hp >= d.maxHp, !!koAt, !!d.won]);
    if (foodRow.dataset.key !== foodKey) {
      foodRow.dataset.key = foodKey;
      foodRow.replaceChildren();
      if (!foods.length) {
        const empty = el('small');
        empty.textContent = '🍙 ごはんを持っていないよ（売店や食堂で用意しよう）';
        foodRow.append(empty);
      } else {
        for (const k of foods) {
          const heal = Math.max(4, Math.round(ITEMS[k].food * 0.35));
          const b = button(foodRow, ITEMS[k].e + '×' + bag().bag[k] + ' +' + heal, () => {
            if (!state || returning || koAt || state.d.won) return;
            send({ t: 'shore', a: 'mine', seq: state.d.seq, week: state.d.week, food: k });
          });
          b.disabled = d.hp >= d.maxHp || !!koAt || !!d.won;
          b.title = 'HP +' + heal;
        }
      }
    }
  }

  const c = board.getContext('2d');
  function paint(t) {
    if (!state) return;
    const { d } = state;
    const gear = loadout(bag(), ITEMS);

    // KO くるくる演出が終わったら自動で島へ帰還
    if (koAt) {
      if (t - koAt > 1450) {
        leave();
        return;
      }
    } else {
      if (pending && t - lockedAt > 5000) {
        pending = false;
        nextStep = t + 400;
      }
      if (!returning && !document.hidden && !pending && !d.won && t >= nextStep) step();
    }

    // がんばりボタンのクールタイム表示更新
    const stamp = now();
    const cdLeft = Math.max(0, GANBARI_CD - (stamp - (d.ganbariAt || 0)));
    if (d.ganbari) {
      ganbariBtn.textContent = '🔥 がんばり発動中！（次の攻防UP）';
      ganbariBtn.disabled = true;
      ganbariBtn.className = 'ganbari active';
    } else if (cdLeft > 0) {
      ganbariBtn.textContent = '⏳ がんばり（あと ' + Math.ceil(cdLeft / 1000) + '秒）';
      ganbariBtn.disabled = true;
      ganbariBtn.className = 'ganbari';
    } else {
      ganbariBtn.textContent = '🔥 がんばり！（次の攻防UP）';
      ganbariBtn.disabled = !!koAt || !!d.won;
      ganbariBtn.className = 'ganbari ready';
    }

    const sec = Math.floor(stamp / 1000);
    if (lastSec !== sec) {
      lastSec = sec;
      clock.textContent = 'ダンジョン週間リセットまで ' + untilReset(stamp);
    }

    // ---- 横スクロール描画 ----
    const [bg, wall, ground] = palettes[d.z] || palettes[0];
    if (!koAt && !d.won) scrollX = (scrollX + 1.4) % 140;
    const wave = Math.sin(t / 180);

    c.fillStyle = bg;
    c.fillRect(0, 0, 700, 310);

    // 奥の鍾乳洞アーチ（パララックス）
    c.fillStyle = wall;
    for (let x = -((scrollX * 0.5) % 140); x < 840; x += 140) {
      c.beginPath();
      c.roundRect(x + 14, 18, 112, 215, [56, 56, 0, 0]);
      c.fill();
      // 壁のたいまつ
      c.fillStyle = '#824b2c';
      c.fillRect(x + 67, 102, 6, 26);
      c.fillStyle = '#ffbe3d66';
      c.beginPath();
      c.arc(x + 70, 96, 16 + wave * 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffdf6b';
      c.beginPath();
      c.arc(x + 70, 96, 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = wall;
    }

    // 地面
    c.fillStyle = ground;
    c.fillRect(0, 232, 700, 78);
    c.fillStyle = '#ffffff18';
    c.fillRect(0, 232, 700, 6);
    c.fillStyle = '#00000024';
    for (let x = -scrollX; x < 840; x += 70) {
      c.beginPath();
      c.roundRect(x + 12, 252, 44, 14, 6);
      c.fill();
    }

    // プレイヤー描画（左）
    const lunge = Math.max(0, 1 - (t - lungeAt) / 260);
    const hurt = Math.max(0, 1 - (t - hurtAt) / 260);
    let px = 185 + Math.sin(lunge * Math.PI) * 58 - Math.sin(hurt * Math.PI) * 18;
    let py = 200 + Math.abs(wave) * -5;
    c.save();
    if (koAt) {
      const k = Math.min(1, (t - koAt) / 1450);
      px = 185 - k * 210;
      py = 195 - Math.sin(k * Math.PI) * 45;
      c.translate(px, py);
      c.rotate(-k * Math.PI * 6); // くるくる回転！
    } else {
      c.translate(px, py);
    }
    // 影
    if (!koAt) {
      c.fillStyle = '#00000045';
      c.beginPath();
      c.ellipse(0, 34, 34, 10, 0, 0, Math.PI * 2);
      c.fill();
    }
    // がんばりオーラ
    if (d.ganbari && !koAt) {
      c.strokeStyle = '#ffcf48';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(0, 0, 44 + wave * 3, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = hurt > 0.2 ? '#ff8b7b' : '#f9d36c';
    c.beginPath();
    c.arc(0, 0, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff4ce';
    c.beginPath();
    c.arc(0, 0, 29, 0, Math.PI * 2);
    c.fill();
    drawEmoji(c, avatar, 0, 2, 48);
    if (gear.weapon) drawGear(c, gear.weapon, 28, 4, 44);
    if (gear.armor) drawGear(c, gear.armor, -24, 14, 36);
    if (koAt) drawEmoji(c, '💫', 0, -44, 34);
    c.restore();

    // 遭遇ターゲット描画（右からスライドイン）
    const target = d.target;
    if (target && !d.won) {
      const slide = Math.min(1, (t - enterNodeAt) / 280);
      const tx = 490 + (1 - slide) * 180;
      const ty = 198;
      c.save();
      c.translate(tx, ty);
      c.fillStyle = '#00000045';
      c.beginPath();
      c.ellipse(0, 36, 40, 11, 0, 0, Math.PI * 2);
      c.fill();

      if (target.kind === 'mine') {
        const col = oreColors[target.ore] || '#f49a63';
        c.fillStyle = '#747087';
        c.beginPath();
        c.roundRect(-42, -26, 84, 60, 18);
        c.fill();
        c.fillStyle = col;
        for (const dx of [-18, 12]) {
          c.beginPath();
          c.moveTo(dx - 12, 8);
          c.lineTo(dx, -36);
          c.lineTo(dx + 14, -4);
          c.lineTo(dx + 4, 18);
          c.closePath();
          c.fill();
        }
        drawEmoji(c, '⛏️', 0, -48 + wave * 3, 30);
      } else if (target.kind === 'event') {
        c.fillStyle = '#ffffff22';
        c.beginPath();
        c.arc(0, -4, 42 + wave * 3, 0, Math.PI * 2);
        c.fill();
        drawEmoji(c, target.icon || '✨', 0, 0, 56);
      } else if (target.kind === 'chest') {
        c.fillStyle = '#ffd25355';
        c.beginPath();
        c.arc(0, 0, 44 + wave * 3, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#763e29';
        c.beginPath();
        c.roundRect(-36, -24, 72, 54, 10);
        c.fill();
        c.fillStyle = '#f99c38';
        c.beginPath();
        c.roundRect(-35, -26, 70, 22, 8);
        c.fill();
        c.fillStyle = '#ffd363';
        c.fillRect(-26, -26, 10, 54);
        c.fillRect(16, -26, 10, 54);
        drawEmoji(c, '✨', 28, -32, 26);
      } else {
        // 敵・ボス
        const big = target.kind === 'boss' ? 1.18 : 1;
        c.scale(big, big);
        c.translate(0, wave * 4);
        const k = target.k;
        if (k === 'golem') {
          c.fillStyle = '#8d9cb0';
          c.beginPath();
          c.roundRect(-34, -34, 68, 62, 12);
          c.fill();
          c.fillStyle = '#3ae8ff';
          c.beginPath();
          c.arc(-13, -12, 6, 0, Math.PI * 2);
          c.arc(13, -12, 6, 0, Math.PI * 2);
          c.fill();
        } else if (k === 'dragon') {
          c.fillStyle = '#9c2c44';
          c.beginPath();
          c.arc(0, -2, 34, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ffe052';
          c.beginPath();
          c.arc(-13, -8, 6, 0, Math.PI * 2);
          c.arc(13, -8, 6, 0, Math.PI * 2);
          c.fill();
          drawEmoji(c, '🐉', 0, -4, 52);
        } else if (k === 'bat') {
          c.fillStyle = '#6c5ce7';
          c.beginPath();
          c.moveTo(-46, -12); c.quadraticCurveTo(-24, -34, -10, -8); c.lineTo(-34, 14); c.closePath();
          c.moveTo(46, -12); c.quadraticCurveTo(24, -34, 10, -8); c.lineTo(34, 14); c.closePath();
          c.fill();
          c.fillStyle = '#4a3d9e';
          c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ffe052';
          c.beginPath(); c.arc(-8, -4, 4, 0, Math.PI * 2); c.arc(8, -4, 4, 0, Math.PI * 2); c.fill();
        } else {
          const col = k === 'fire' ? '#ff8b3d' : k === 'king' ? '#cb80ff' : '#78dcb7';
          c.fillStyle = col;
          c.beginPath();
          c.arc(0, -2, 32, 0, Math.PI * 2);
          c.fill();
          c.beginPath();
          c.roundRect(-38, 2, 76, 26, 13);
          c.fill();
          c.fillStyle = '#201d36';
          c.beginPath();
          c.arc(-13, -4, 5, 0, Math.PI * 2);
          c.arc(13, -4, 5, 0, Math.PI * 2);
          c.fill();
        }
        if (target.kind === 'boss') drawEmoji(c, '👑', 0, -38, 34);
      }
      c.restore();

      // ターゲット名 & HPバー
      if (target.hp > 0) {
        const bw = 110;
        c.fillStyle = '#1b172e';
        c.beginPath();
        c.roundRect(tx - bw / 2, 246, bw, 12, 6);
        c.fill();
        c.fillStyle = target.kind === 'mine' ? '#ffd34e' : '#ff7a66';
        c.beginPath();
        c.roundRect(tx - bw / 2 + 2, 248, ((bw - 4) * Math.max(0, target.hp)) / target.max, 8, 4);
        c.fill();
      }
      const label = target.name || target.label || (target.kind === 'chest' ? 'たからばこ' : (oreNames[target.ore] || '') + 'の鉱脈');
      c.font = '800 18px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = '#fff7e0';
      c.fillText(label + (target.atk ? '  ⚔️' + target.atk : ''), tx, 282);
    }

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
      c.font = '900 26px system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 6;
      c.strokeStyle = '#1c1830';
      c.strokeText(p.text, p.x, p.y - prog * 36);
      c.fillStyle = p.color;
      c.fillText(p.text, p.x, p.y - prog * 36);
      c.restore();
    }
  }

  return {
    refreshFood() {
      if (state) refresh();
    },
    update,
    paint,
  };
}
