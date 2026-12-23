import { FLOORS, FLOOR_NAMES, GANBARI_CD, NODE_ICONS, NODE_LABELS, loadout } from './mine.js?v=37';
import { FOE_H, HIT, burst, drawFoe, drawTool, reach, slash, styleOf, swing } from './cave-art.js?v=23';
import { ITEMS, untilReset } from './rules.js?v=48';

const oreColors = { iron: '#f49a63', silver: '#c0edff', gold: '#ffd34e', shard: '#45eaff' };
const oreNames = { iron: 'てつ', silver: 'ぎん', gold: 'きん', shard: 'すいしょう', gem: 'ほうせき', star: 'ほしのかけら' };
const palettes = [
  ['#2b233d', '#3b3154', '#524468'],
  ['#1d3848', '#274d61', '#38677d'],
  ['#252c52', '#333d6e', '#46548f'],
  ['#421f22', '#5b2a2d', '#75383a'],
  ['#27224d', '#373069', '#4c438a'],
  ['#291828', '#3e233c', '#573252'],
];

export function caveView({ finish, sheet, button, footer, bag, avatar, hero, send, sound, drawEmoji, now }) {
  const el = (tag, cls = '') => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  };
  const back = sheet.querySelector('header button');
  back.textContent = '🏠 しまに かえる';
  back.setAttribute('aria-label', 'しまに かえる');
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
  board.width = 1400; // 700×310 を 2ばいで かく（iPad・スマホで ぼやけない）
  board.height = 620;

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

  const ganbariBtn = button(ganbariRow, '🔥 がんばり！（つぎは つよいよ）', () => {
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
    shown = null, // いま えに でている ところ。サーバーの こたえ（state）に、うごきに あわせて おいつく
    cues = [],
    move = null, // いま うごいている ほう { who: 'me'|'foe'|'mine', at, ms }
    walkAt = -9999,
    fadeAt = -9999,
    hitFoe = -9999,
    hitMe = -9999,
    deadAt = 0,
    openAt = 0,
    foeHp = 0,
    lastT = 0,
    bannerMsg = 'どうくつへ しゅっぱつ！';

  const WALK = 700, SWING = 440, FOE_AT = 520, FOE_MS = 560;
  const sync = () => { shown = { d: structuredClone(state.d), floor: state.floor }; };
  const cue = (ms, f) => cues.push({ at: performance.now() + ms, f });
  const flush = () => { for (const q of cues.splice(0)) q.f(performance.now()); };
  const say = (text) => { bannerMsg = text; refresh(); };
  const isFoe = (e) => e?.kind === 'enemy' || e?.kind === 'boss';
  const targetX = (e) => (isFoe(e) ? 478 : 330); // てきとは はなれて むきあう。ほかは すぐ そばまで いく
  // つぎの ところへ あるく
  function walk(ms = 0) { cue(ms, (t) => { sync(); walkAt = t; deadAt = openAt = 0; move = null; foeHp = shown.d.target?.hp || 0; refresh(); }); return ms + WALK; }
  function addPopup(x, y, text, color = '#fff7cc') {
    popups.push({ x, y: Math.max(56, y), text, color, born: performance.now() });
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
    const prevWeek = state?.d?.week, tNow = performance.now(), { d, outcome } = m, r = outcome?.result;
    if (cues.length && (m.result === 'enter' || (r && !['eat', 'ganbari', 'cd', 'invalid'].includes(r)) || (prevWeek !== undefined && prevWeek !== d.week))) flush();
    state = m;
    if ((prevWeek !== undefined && prevWeek !== d.week) || m.result === 'enter' || !shown) {
      cues.length = 0; koAt = 0; pending = false;
      bannerMsg = prevWeek !== undefined && prevWeek !== d.week ? '🌅 あたらしい 1しゅうかん！ ちか1かいから スタート！'
        : d.won ? '🏆 こんしゅうの どうくつは ぜんぶ クリア！ つぎの げつようびに また あそべるよ'
          : d.cleared > 0 ? '⏭️ B' + d.cleared + 'まで スキップ！ ちか' + (d.z + 1) + 'かいから スタート' : '🏃 ちか1かい スタート！ じぶんで すすむよ';
      sync(); walkAt = tNow; deadAt = openAt = 0; move = null; foeHp = d.target?.hp || 0; nextStep = tNow + WALK + 80;
    } else if (r === 'eat') {
      if (cues.length) shown.d.hp = Math.min(d.maxHp, shown.d.hp + outcome.heal); else sync();
      addPopup(185, 120, (ITEMS[outcome.food]?.e || '🍙') + ' HP+' + outcome.heal, '#98f5b1');
      bannerMsg = (ITEMS[outcome.food]?.e || '🍙') + ' を たべて HPが ' + outcome.heal + ' かいふく！'; sound.pop();
    } else if (r === 'ganbari') {
      shown.d.ganbari = d.ganbari; shown.d.ganbariAt = d.ganbariAt;
      addPopup(185, 110, '🔥 がんばり！', '#ffcf56'); bannerMsg = '🔥 がんばり！ つぎの こうげきと まもりが アップ！'; sound.chime();
    } else if (r && r !== 'cd' && r !== 'invalid') { pending = false; if (r === 'stale') { sync(); nextStep = tNow + 400; } else nextStep = tNow + act(outcome); }
    refresh();
  }

  // サーバーの けっか 1つを、じゅんばんの ある うごきに する。もどりち = つぎを たのむ までの ミリびょう
  function act(o) {
    const r = o.result, e = shown.d.target || {}, item = o.item && (ITEMS[o.item]?.e || '🎁'), tx = targetX(e), top = 232 - (FOE_H[e.k] || 60) * (e.kind === 'boss' ? 1.55 : 1.28), go = (who, ms) => { move = { who, at: performance.now(), ms }; };
    if (o.item) loot[o.item] = (loot[o.item] || 0) + (o.qty || 1);
    if (r === 'mineHit' || r === 'mined') {
      go('mine', 420);
      cue(420 * HIT, (t) => { hitFoe = t; shown.d.target.hp = Math.max(0, shown.d.target.hp - o.dmg); shown.d.ganbari = 0; sound.pop(); if (r === 'mined') { deadAt = t; addPopup(tx, 130, item + ' +' + o.qty, '#ffe66d'); say('⛏️ ' + (oreNames[o.item] || 'いし') + ' ×' + o.qty + ' をゲット！'); } else { addPopup(tx, 150, '-' + o.dmg, '#fff0a8'); say('⛏️ いわを ほって いるよ！'); } });
      return r === 'mined' ? walk(640) + 60 : 520;
    }
    if (r === 'chest') {
      openAt = performance.now(); cue(260, () => { addPopup(tx, 120, item + ' +' + o.qty, '#ffe66d'); sound.chime(); say('🎁 たからばこから ' + (oreNames[o.item] || 'おたから') + ' ×' + o.qty + '！'); }); return walk(950) + 60;
    }
    if (o.ev) { // できごと（落石で たおれる ときも）
      if (o.ev === 'done') { say('👣 ここは もう とった あと。 さきへ すすもう！'); return walk(120) + 60; }
      openAt = performance.now();
      const [mine, text, col, msg] = {
        spring: [1, '💧 HP+' + o.heal, '#7ce8ff', '💧 いやしの いずみ！ HPが ' + o.heal + ' かいふくした！'], vein: [0, '🔷 +1', '#7ce8ff', '✨ キラキラの いわ！ すいしょうを みつけた！'], pouch: [0, '🍙 +1', '#ffe66d', '🎒 たびびとの わすれもの！ おにぎりを ひろった！'],
        coins: [0, '🪙 +' + o.money, '#ffe66d', '🪙 おちて いた コイン！ ' + o.money + 'えんを ゲット！'], campfire: [1, '🔥 げんき UP！', '#ffcf56', '🔥 げんきの たきび！ じぶんで がんばるよ！'], box: [0, item + ' +1', '#ffe66d', '📦 ふしぎな こばこから ' + (oreNames[o.item] || 'おたから') + '！'],
        herbs: [1, '🌿 HP+' + o.heal + (o.item ? ' 🍎+1' : ''), '#98f5b1', o.item ? '🌿 やくそうの しげみ！ HP かいふく＆りんごゲット！' : '🌿 やくそうの しげみ！ HPが かいふくした！'],
        rockfall: [1, o.edmg > 0 ? '-' + o.edmg : '🛡️ ガード！', o.edmg > 0 ? '#ff7d6b' : '#9ee8ff', o.edmg > 0 ? '🪨 いしが おちて きた！ HP -' + o.edmg : '🛡️ いしを しっかり ふせいだ！'],
      }[o.ev];
      cue(o.ev === 'rockfall' ? 420 : 240, (t) => { addPopup(mine ? 185 : tx, 120, text, col); if (o.heal) shown.d.hp = Math.min(shown.d.maxHp, shown.d.hp + o.heal); if (o.ev === 'rockfall') { hitMe = t; shown.d.hp = Math.max(0, shown.d.hp - o.edmg); sound.pop(); } else sound.chime(); say(msg); if (r === 'ko') faint(); });
      return r === 'ko' ? 3000 : walk(850) + 60;
    }
    // ---- たたかい: ① こちらの ばん → ② てきの ばん（→ よろいの はんげき）----
    const end = ['beat', 'down', 'won'].includes(r), first = end && o.edmg === undefined, name = e.name || 'てき';
    go('me', SWING); say((o.boosted ? '🔥 がんばり こうげき！' : '⚔️ きみの こうげき！'));
    const defeat = (ms) => {
      cue(ms, (t) => { deadAt = t; shown.d.target.hp = 0; sound.chime(); addPopup(tx, top + 14, r === 'won' ? '🌟 ぜんぶ クリア！' : r === 'down' ? '🎉 クリア！' : '💥 たおした！', '#ffe66d'); if (item) addPopup(tx, top + 50, item + ' +' + o.qty, '#ffe66d'); say(r === 'won' ? '🏆 ちか6かい こだいドラゴンを たおした！ こんしゅう クリア！' : r === 'down' ? '🎉 ボスを たおした！ ちか' + (state.d.z + 1) + 'かいへ！' : '💥 ' + name + 'を たおした！ さきへ すすもう！'); });
      if (r === 'beat') return walk(ms + 520) + 60;
      if (r === 'won') { cue(ms + 900, () => { sync(); refresh(); }); return ms + 1000; }
      cue(ms + 900, (t) => { fadeAt = t; }); return walk(ms + 1200) + 60; // くらく なっている あいだに つぎの かいへ
    };
    cue(SWING * HIT, (t) => { hitFoe = t; shown.d.ganbari = 0; shown.d.target.hp = Math.max(0, shown.d.target.hp - o.dmg); addPopup(tx + 56, top + 14, (o.boosted ? '🔥 ' : '') + '-' + o.dmg, o.boosted ? '#ffd34e' : '#fff0a8'); sound.pop(); });
    if (first) return defeat(SWING * HIT + 60);
    cue(FOE_AT, () => { go('foe', FOE_MS); say('👾 ' + name + 'の こうげき！'); });
    const hit = FOE_AT + FOE_MS * HIT;
    cue(hit, (t) => { hitMe = t; shown.d.hp = Math.max(0, shown.d.hp - o.edmg); addPopup(185, 100, '-' + o.edmg, '#ff7d6b'); sound.pop(); refresh(); if (r === 'ko') faint(); });
    if (r === 'ko') return 4000;
    if (o.counter) cue(hit + 130, (t) => { hitFoe = t; shown.d.target.hp = Math.max(0, shown.d.target.hp - o.counter); addPopup(tx + 40, top + 30, '🛡️ はんげき -' + o.counter, '#9ee8ff'); });
    if (end) return defeat(hit + 200);
    cue(FOE_AT + FOE_MS + 60, () => { move = null; sync(); refresh(); }); return FOE_AT + FOE_MS + 100;
  }
  function faint() { cue(260, (t) => { koAt = t; say('💫 HPが 0に！ くるくるして しまに もどるよ…'); sound.pop(); }); }

  function refresh() {
    if (!shown) return;
    const { d, floor } = shown;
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
      if (d.won) button(bannerActions, '🏠 しまに かえる', leave, 'ok');
    }

    // 5. 収穫トレイ
    const entries = Object.entries(loot);
    const lKey = JSON.stringify(entries);
    if (lootEl.dataset.key !== lKey) {
      lootEl.dataset.key = lKey;
      lootEl.textContent = entries.length
        ? '🎒 こんかい とったもの：' + entries.map(([k, n]) => (ITEMS[k]?.e || '') + '×' + n).join('　')
        : '🎒 こんかい とったもの：まだ ないよ';
    }

    // 6. ごはんボタン（HP回復）
    const foods = Object.keys(bag().bag).filter((k) => ITEMS[k]?.food && bag().bag[k] > 0);
    const foodKey = JSON.stringify([foods.map((k) => [k, bag().bag[k]]), d.hp >= d.maxHp, !!koAt, !!d.won]);
    if (foodRow.dataset.key !== foodKey) {
      foodRow.dataset.key = foodKey;
      foodRow.replaceChildren();
      if (!foods.length) {
        const empty = el('small');
        empty.textContent = '🍙 ごはんが ないよ（おみせや しょくどうで よういしよう）';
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
  c.scale(2, 2);
  function paint(t) {
    t = performance.now(); // うごきの はじまりと おなじ とけいで はかる（rAF の t は すこし まえ）
    if (!shown) return;
    for (let k; (k = cues.findIndex((q) => q.at <= t && !cues.some((o) => o.at < q.at))) >= 0; ) cues.splice(k, 1)[0].f(t);
    const { d } = shown, dt = Math.min(60, t - lastT); lastT = t;
    const gear = loadout(bag(), ITEMS), walking = t - walkAt < WALK;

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
      if (!returning && !document.hidden && !pending && !cues.length && !d.won && t >= nextStep) step();
    }

    // がんばりボタンのクールタイム表示更新
    const stamp = now();
    const cdLeft = Math.max(0, GANBARI_CD - (stamp - (d.ganbariAt || 0)));
    if (d.ganbari) {
      ganbariBtn.textContent = '🔥 がんばって いるよ！（つぎは つよいよ）';
      ganbariBtn.disabled = true;
      ganbariBtn.className = 'ganbari active';
    } else if (cdLeft > 0) {
      ganbariBtn.textContent = '⏳ がんばり（あと ' + Math.ceil(cdLeft / 1000) + 'びょう）';
      ganbariBtn.disabled = true;
      ganbariBtn.className = 'ganbari';
    } else {
      ganbariBtn.textContent = '🔥 がんばり！（つぎは つよいよ）';
      ganbariBtn.disabled = !!koAt || !!d.won;
      ganbariBtn.className = 'ganbari ready';
    }

    const sec = Math.floor(stamp / 1000);
    if (lastSec !== sec) {
      lastSec = sec;
      clock.textContent = 'どうくつが あたらしく なるまで ' + untilReset(stamp);
    }

    // ---- 横スクロール描画 ----
    const [bg, wall, ground] = palettes[d.z] || palettes[0];
    if (walking) scrollX = (scrollX + (dt * 330) / WALK) % 1400; // あるいて いる ときだけ すすむ
    const wave = Math.sin(t / 180);

    c.save();
    const jolt = Math.max(0, 1 - (t - Math.max(hitMe, hitFoe)) / 170) * 5;
    c.translate(Math.sin(t / 11) * jolt, Math.cos(t / 9) * jolt * 0.6);
    c.fillStyle = bg;
    c.fillRect(-10, -10, 720, 330);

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
    c.fillRect(-10, 232, 720, 90);
    c.fillStyle = '#ffffff18';
    c.fillRect(-10, 232, 720, 6);
    c.fillStyle = '#00000024';
    for (let x = -(scrollX % 70); x < 840; x += 70) {
      c.beginPath();
      c.roundRect(x + 12, 252, 44, 14, 6);
      c.fill();
    }

    // うごきの ぐあい
    const FY = 246, target = d.won ? null : d.target, foe = isFoe(target), tx0 = targetX(target), wp = Math.min(1, (t - walkAt) / WALK), tx = tx0 + (1 - wp) * 330;
    const ph = (who) => (move?.who === who ? Math.min(1, (t - move.at) / move.ms) : 0), am = ph('me'), af = ph('foe'), pick = ph('mine');
    const boss = !foe ? 1 : target.kind === 'boss' ? 1.55 : 1.28, ko = koAt ? Math.min(1, (t - koAt) / 1450) : 0;
    const hurtMe = Math.max(0, 1 - (t - hitMe) / 300), hurtFoe = Math.max(0, 1 - (t - hitFoe) / 260), style = foe ? styleOf(target) : '';

    function drawHero() {
      const x = 185 + reach(am) * (tx0 - 185 - 66 * boss) - Math.sin(hurtMe * Math.PI) * 24, hop = d.won ? Math.abs(Math.sin(t / 190)) * 22 : am > 0.26 && am < HIT ? Math.sin(((am - 0.26) / (HIT - 0.26)) * Math.PI) * 26 : 0;
      c.fillStyle = '#00000045'; if (!koAt) { c.beginPath(); c.ellipse(x, FY + 3, 34 - hop * 0.4, 9, 0, 0, Math.PI * 2); c.fill(); }
      c.save(); c.translate(x - ko * 215, FY - hop - Math.sin(ko * Math.PI) * 60);
      if (koAt) { c.translate(0, -55); c.rotate(-ko * Math.PI * 6); c.translate(0, 55); }
      if (d.ganbari && !koAt) { const g = c.createRadialGradient(0, -48, 20, 0, -48, 76 + wave * 5); g.addColorStop(0, 'rgba(255,190,50,.75)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -48, 84, 0, Math.PI * 2); c.fill(); }
      if (hurtMe > 0 && Math.floor(t / 55) % 2) c.globalAlpha = 0.45;
      c.rotate(-hurtMe * 0.22 + (am > 0.26 && am < 0.62 ? 0.16 : walking ? 0.05 : 0)); c.scale(2.25, 2.25);
      const lift = hero(c, walking ? t / 95 : 0, walking || koAt ? 0 : Math.sin(t / 330) * 0.8);
      if (gear.armor) { c.save(); c.translate(0, -13 - lift); drawTool(c, gear.armor, 0.58, 21); c.restore(); }
      if (!koAt) { const p = pick || am, k = target?.kind === 'mine' ? 'pick' : gear.weapon || 'pick'; c.save(); c.translate(13, -16 - lift); drawTool(c, k, walking ? 0.3 + Math.sin(t / 95) * 0.1 : swing(p), 34); c.fillStyle = '#ffe0bd'; c.beginPath(); c.arc(0, 0, 4, 0, Math.PI * 2); c.fill(); c.restore(); }
      else drawEmoji(c, '💫', 0, -60, 22);
      c.restore(); return x;
    }
    function drawTarget() {
      const gone = deadAt ? Math.min(1, (t - deadAt) / 480) : 0, open = openAt ? Math.min(1, (t - openAt) / 300) : 0, bye = openAt ? Math.max(0, Math.min(1, (t - openAt - 650) / 280)) : 0;
      const near = style === 'shot' || style === 'breath' ? 0.12 : 1, rx = reach(af) * near, jump = style === 'jump' && af > 0.26 && af < 0.95 ? (af < HIT ? Math.sin(((af - 0.26) / (HIT - 0.26)) * Math.PI) * 78 + ((af - 0.26) / (HIT - 0.26)) * 26 : (1 - (af - HIT) / 0.45) * 26 + Math.sin(((af - HIT) / 0.45) * Math.PI) * 30) : style === 'dive' && af > 0 && af < 1 ? Math.sin(Math.min(1, af / HIT) * Math.PI) * 60 - Math.max(0, reach(af)) * 14 : 0;
      const x = tx - rx * (tx0 - 185 - 62 * boss) + Math.sin(hurtFoe * Math.PI) * 22;
      if (!gone || foe) { c.fillStyle = '#00000045'; c.globalAlpha = 1 - Math.max(gone, bye); c.beginPath(); c.ellipse(x, FY + 3, Math.max(8, 40 * boss - Math.max(0, jump) * 0.2), 10, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
      c.save(); c.translate(x, FY - jump);
      if (foe) {
        c.scale(boss, boss); drawFoe(c, target, { t, a: af, flash: t - hitFoe < 90, hurt: hurtFoe, dead: gone });
        if (target.kind === 'boss' && !gone) drawEmoji(c, '👑', target.k === 'dragon' ? -12 : 0, -(FOE_H[target.k] || 60) - 10 + wave * 2, 27);
      } else if (target.kind === 'mine') {
        if (gone) for (let k = 0; k < 7; k++) { const u = gone, a = k * 0.9; c.globalAlpha = 1 - u; c.fillStyle = k % 2 ? '#747087' : oreColors[target.ore] || '#f49a63'; c.beginPath(); c.arc(Math.cos(a) * 62 * u, -26 - Math.sin(u * 3) * 46 + Math.sin(a) * 26, 9, 0, 7); c.fill(); }
        else { c.translate(Math.sin(t / 14) * hurtFoe * 5, 0); c.fillStyle = '#747087'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(-40, -42); c.lineTo(-14, -62); c.lineTo(22, -58); c.lineTo(44, -30); c.lineTo(48, 0); c.closePath(); c.fill(); c.fillStyle = '#8e8aa3'; c.beginPath(); c.moveTo(-36, -38); c.lineTo(-14, -56); c.lineTo(16, -52); c.lineTo(-6, -36); c.closePath(); c.fill(); c.fillStyle = oreColors[target.ore] || '#f49a63'; for (const [dx, dy, k] of [[-20, -18, 1], [16, -30, 1.1], [26, -8, 0.7]]) { c.beginPath(); c.moveTo(dx - 11 * k, dy + 5 * k); c.lineTo(dx, dy - 15 * k); c.lineTo(dx + 11 * k, dy); c.lineTo(dx + 2 * k, dy + 13 * k); c.closePath(); c.fill(); } }
      } else if (target.kind === 'chest') {
        c.globalAlpha = 1 - bye; if (open) { const g = c.createRadialGradient(0, -36, 4, 0, -36, 78 * open); g.addColorStop(0, 'rgba(255,236,140,.95)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -36, 80, 0, 7); c.fill(); }
        c.fillStyle = '#763e29'; c.beginPath(); c.roundRect(-38, -38, 76, 40, 8); c.fill(); c.save(); c.translate(38, -34); c.rotate(open * 0.62); c.fillStyle = '#f99c38'; c.beginPath(); c.roundRect(-78, -26, 80, 28, [16, 16, 4, 4]); c.fill(); c.fillStyle = '#ffd363'; c.fillRect(-66, -26, 10, 28); c.fillRect(-20, -26, 10, 28); c.restore(); c.fillStyle = '#ffd363'; c.fillRect(-28, -34, 10, 36); c.fillRect(18, -34, 10, 36); c.fillRect(-7, -38, 14, 14); if (!open) drawEmoji(c, '✨', 32, -66, 24);
      } else {
        const fall = target.ev === 'rockfall', y = fall && openAt ? -34 : -36 - Math.sin(t / 260) * 4; c.globalAlpha = 1 - bye;
        if (fall) for (let k = 0; k < 4; k++) { const u = openAt ? Math.max(0, Math.min(1, (t - openAt - k * 60) / 330)) : 0; if (u > 0 && u < 1) drawEmoji(c, '🪨', 185 - x + (k - 1.5) * 26, -230 + u * u * 165, 30); }
        c.fillStyle = '#ffffff22'; c.beginPath(); c.arc(0, y, 44 + wave * 3, 0, Math.PI * 2); c.fill(); drawEmoji(c, target.icon || '✨', 0, y - open * 10, 56 + Math.sin(open * Math.PI) * 18);
      }
      c.restore(); return { x, gone };
    }

    // こうげきする ほうを まえに かく
    let hx, T = null; if (target && af > 0 && af < 1) { hx = drawHero(); T = drawTarget(); } else { if (target) T = drawTarget(); hx = drawHero(); }
    // とびどうぐ・きった あと・あたった ひかり
    const midF = FY - (FOE_H[target?.k] || 60) * boss * 0.5;
    if (foe && af > 0.24 && af < HIT + 0.02 && style === 'shot') { const u = (af - 0.24) / (HIT - 0.24), x = tx - 40 * boss - u * (tx0 - 215 - 40 * boss), y = FY - 50 - Math.sin(u * Math.PI) * 30; for (let k = 4; k >= 0; k--) { c.globalAlpha = 1 - k * 0.19; c.fillStyle = k ? '#ff8b2d' : '#ffe27a'; c.beginPath(); c.arc(x + k * 13, y + Math.sin(t / 40 + k) * 3, 17 - k * 2.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (foe && af > 0.28 && af < 0.74 && style === 'breath') { const u = Math.min(1, (af - 0.28) / 0.2), sx = tx - 72 * boss, sy = FY - 88 * boss; for (let k = 0; k < 16; k++) { const p = (k / 16 + t / 420) % 1; if (p > u) continue; c.globalAlpha = (1 - p * 0.5) * Math.min(1, (0.74 - af) / 0.12); c.fillStyle = ['#ff6a2b', '#ffb02e', '#ffe27a'][k % 3]; c.beginPath(); c.arc(sx + (195 - sx) * p, sy + (FY - 55 - sy) * p + Math.sin(k * 5 + t / 60) * 20 * p, 9 + p * 17, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (foe && am > 0.3) slash(c, tx - 6, midF, (t - hitFoe) / 260 > 0 && t - hitFoe < 260 ? (t - hitFoe) / 260 : 0, 62 * boss, gear.weapon === 'crystal_blade' ? '#9ff6ff' : gear.weapon === 'star_blade' ? '#ffe98a' : '#fffbe2');
    if (target && (am > 0 || pick > 0 || af > 0)) burst(c, T.x, target.kind === 'mine' ? FY - 32 : midF, (t - hitFoe) / 320, '#ffe066', 9, 58 * boss);
    burst(c, hx + 16, FY - 62, (t - hitMe) / 320, '#ff8d6e', 8, 58);
    // いま だれの ばんか
    const turn = am > 0 && am < 1 ? [hx, FY - 146, '#ffe066'] : af > 0 && af < 1 ? [T.x, Math.max(24, FY - (FOE_H[target?.k] || 60) * boss - (target.kind === 'boss' ? 58 : 34)), '#ff8d7a'] : null;
    if (turn && foe) { const y = turn[1] + Math.sin(t / 70) * 4; c.fillStyle = turn[2]; c.strokeStyle = '#1c1830'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(turn[0] - 13, y - 9); c.lineTo(turn[0] + 13, y - 9); c.lineTo(turn[0], y + 9); c.closePath(); c.stroke(); c.fill(); }

    if (target) {
      if (target.max > 0) {
        const bw = foe ? 130 * Math.min(1.3, boss) : 100, w = (h) => ((bw - 4) * Math.max(0, h)) / target.max; foeHp += (target.hp - foeHp) * Math.min(1, dt / 130);
        c.fillStyle = '#1b172e'; c.beginPath(); c.roundRect(tx - bw / 2, 260, bw, 14, 7); c.fill();
        c.fillStyle = '#fff3c9'; if (foeHp > target.hp + 0.05) { c.beginPath(); c.roundRect(tx - bw / 2 + 2, 262, w(foeHp), 10, 5); c.fill(); }
        c.fillStyle = target.kind === 'mine' ? '#ffd34e' : '#ff7a66'; if (target.hp > 0) { c.beginPath(); c.roundRect(tx - bw / 2 + 2, 262, w(target.hp), 10, 5); c.fill(); }
      }
      const label = target.name || target.label || (target.kind === 'chest' ? 'たからばこ' : (oreNames[target.ore] || '') + 'の いわ');
      c.font = '800 18px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff7e0';
      c.fillText(label + (target.atk ? '  ⚔️' + target.atk : ''), tx, 297);
    }
    c.restore();
    const dark = t - fadeAt; if (dark < 700) { c.fillStyle = 'rgba(12,8,22,' + (dark < 300 ? dark / 300 : 1 - (dark - 300) / 400) + ')'; c.fillRect(0, 0, 700, 310); }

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
    get turn() { return { shown, move, cues: cues.length, pending, koAt, at: performance.now() }; },
  };
}
