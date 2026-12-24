import * as R from './rules.js?v=54';
import { moneyText, coinHTML } from './coin.js?v=30';
import { gearIcon } from './gear-art.js?v=33';
import { caveView } from './cave-ui.js?v=51';
import { workshops } from './workshops.js?v=45';
import { itemIcon } from './art.js?v=38';
import { drawFarm, beastIcon, herdFull } from './farm-art.js?v=36';
import { drawGrove, groveLights } from './grove-art.js?v=36';
import { drawFest, drawGuests, festLights, sky as makeSky } from './fest-art.js?v=32';
import { FLOWERS, PETAL_NAMES } from './garden.js?v=32';
import { gardenIcon } from './garden-art.js?v=32';
import { drawTide, availableSupply } from './tide-art.js?v=32';

export function voyage({ melon, goMelon,
  share,
  state,
  visible,
  player,
  bag,
  send,
  task,
  notice,
  stop,
  focus,
  avatar,
  hero,
  drawEmoji,
  sound,
  now,
  beast,
  warp,
  dive,
  town,
  dino,
  aqua,
  people,
}) {
  const atlas = document.querySelector('#atlas'),
    panel = document.querySelector('#voyage'),
    sheet = panel.querySelector('article'),
    reel = document.querySelector('#reel');
  let page = '',
    cast = null,
    preview = 0,
    waiting = false,
    seen = '',
    done = false;
  const home = 41 * 96 + 48;
  const open = () => R.bridgeOpen(state().bridge);
  const near = (i, d) => Math.hypot(player.x - ((i % 96) + 0.5), player.y - (Math.floor(i / 96) + 0.5)) <= d;
  const money = (k) => (k === 'money' ? bag().money : bag().bag[k] || 0);
  const icon = (k) => (k === 'money' ? coinHTML : R.ITEMS[k].e);
  function request(a, params = {}) {
    if (waiting && performance.now() - waiting < 4000) return;
    waiting = performance.now();
    send({ t: 'shore', a, ...params });
  }
  let cave;
  function close() {
    if (cave) {
      cave = null;
      send({ t: 'shore', a: 'mine', leave: true });
    }
    page = '';
    panel.hidden = true;
    sheet.replaceChildren();
  }
  function cancel() {
    if (preview) focus(null);
    preview = 0;
    cast = null;
    reel.hidden = true;
    close();
  }
  function frame(key, title) {
    page = key;
    panel.hidden = false;
    sheet.innerHTML = '<header>' + title + '<button aria-label="とじる">×</button></header>';
    sheet.querySelector('button').onclick = close;
  }
  function label(text) {
    const b = document.createElement('small');
    moneyText(b, text);
    sheet.append(b);
  }
  function button(parent, text, run, cls = '') {
    const el = document.createElement('button');
    el.textContent = text;
    el.className = cls;
    el.onclick = run;
    parent.append(el);
    return el;
  }
  function footer() {
    const f = document.createElement('footer');
    sheet.append(f);
    return f;
  }
  sheet.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });
  panel.onclick = (e) => {
    if (e.target === panel && !cave) close();
  };
  // しまを またぐ ときは、さきに ふねへ。のった あとで もとの ばしょへ あるく
  let ahead = null;
  const sky = makeSky(sound);
  const hops = [],
    hi = {},
    flew = [];
  const herePos = (s) => R.isleAt(s, Math.floor(player.y) * s.W + Math.floor(player.x));
  const siteOpen = (s, id) => (id === 'barn' ? !!s.farmland : id === 'kobo' ? !!s.grove : true);
  function sail(n, back) {
    ahead = null;
    cancel();
    stop();
    const isle = R.ISLES[n];
    if (!task('sail', back ? isle.dock : state().sites[isle.port].door, 1.3)) notice('とおれないよ。きや いわを どけよう');
  }
  function go(kind, i, r = 1.75) {
    const s = state(),
      here = herePos(s),
      there = R.isleAt(s, i);
    if (here >= 0 && kind === R.ISLES[here].port) return sail(here, true);
    if (s.sites && here !== there) {
      // しまから しまへは、いちど ほんとうに もどってから
      const id = there >= 0 && R.ISLES[there].port;
      if (here < 0 && !R.finished(id, s.sites[id])) {
        notice(R.FACILITIES[id].icon + ' まず ' + R.FACILITIES[id].name + 'を つくろう');
        return go(id, s.sites[id].door, 1.15);
      }
      if (here >= 0) sail(here, true);
      else sail(there);
      ahead = [kind, i, r];
      return;
    }
    if (kind === 'mine' && R.finished('mine', state().sites.mine)) {
      i = state().stairs;
      r = 1;
    }
    cancel();
    stop();
    if (!task(kind, i, r)) notice('とおれないよ。きや いわを どけよう');
  }
  function shore() {
    const s = state(),
      i = s.coast.supplies.find((i) => availableSupply(s, i));
    if (i === undefined) {
      notice('あした また ひろえるよ');
      close();
      return;
    }
    go('gather', i);
  }
  // ちずの うえの みんな。いちは もう とどいて いるので、つうしんは ふえない
  let crowd = null,
    crowdT = 0;
  function markPeople() {
    const s = state(),
      all = [...people(), { me: true, av: avatar(), x: player.x, y: player.y }],
      put = [],
      { wrap, tags } = crowd;
    for (const q of all) {
      const key = q.me ? 'me' : q.id;
      let tag = tags.get(key);
      if (!tag) {
        tags.set(key, (tag = document.createElement('span')));
        tag.className = 'here' + (q.me ? '' : ' pal');
        if (q.color) tag.style.background = q.color;
        tag.append(document.createElement('b'), document.createElement('i'));
        wrap.append(tag);
      }
      if (tag.firstChild.dataset.v !== q.av) tag.firstChild.textContent = tag.firstChild.dataset.v = q.av;
      if ((tag.lastChild.dataset.v || '') !== (q.note || '')) tag.lastChild.textContent = tag.lastChild.dataset.v = q.note || '';
      // おなじ ところの ひとは よこに ならべる
      const n = put.filter(([x, y]) => Math.hypot(x - q.x, y - q.y) < 5).length;
      put.push([q.x, q.y]);
      tag.style.left = (q.x / s.W) * 100 + '%';
      tag.style.top = (q.y / s.H) * 100 + '%';
      tag.style.marginLeft = (n % 2 ? -1 : 1) * Math.ceil(n / 2) * 27 + 'px';
    }
    for (const [key, tag] of tags)
      if (!all.some((q) => (q.me ? 'me' : q.id) === key)) {
        tag.remove();
        tags.delete(key);
      }
  }
  function map() {
    cancel();
    stop();
    const s = visible(),
      b = s.bridge,
      c = s.coast;
    frame('map', 'しまの ちず');
    const wrap = document.createElement('div');
    wrap.className = 'chart';
    sheet.append(wrap);
    const cv = document.createElement('canvas');
    wrap.append(cv);
    cv.width = 576;
    cv.height = 480;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#65c2dd';
    ctx.fillRect(0, 0, 576, 480);
    const tile = (i, color) => {
      ctx.fillStyle = color;
      ctx.fillRect((i % 96) * 6, Math.floor(i / 96) * 6, 6, 6);
    };
    const [lawn, wood] = { winter: ['#eef4fa', '#9cc0ae'], spring: ['#a6de7f', ''], autumn: ['#cdd07a', ''] }[R.season(now())] || ['#9ad668', '#449a5e'], woods = R.season(now()) === 'spring' ? ['#f4a9c3', '#55a866'] : ['#d9622f', '#e9a634', '#c9b53c'];
    for (let i = 0; i < s.g.length; i++) {
      if (s.g[i]) tile(i, ['', '#f6da93', lawn, '#bd804d', '#f2d6a4'][s.g[i]]);
      if (s.o[i] === R.O.TREE) tile(i, wood || woods[Math.floor(R.hash(s.seed, i, 0, 86) * woods.length)]);
      if ([R.O.ROCK, R.O.BIG].includes(s.o[i])) tile(i, '#809790');
    }
    for (const i of c?.island || []) tile(i, '#ffe094');
    if (s.sites?.port) for (const i of R.FARM_TILES) tile(i, s.farmland ? '#a5dc72' : '#cfe8c0');
    if (s.sites?.pier) for (const i of R.GROVE_TILES) tile(i, s.grove ? '#4fa06d' : '#b5d8c4');
    for (const i of c?.rows.flat() || []) tile(i, open() ? '#ab6336' : '#bbe2df');
    for (const [i, h] of s.house)
      drawEmoji(ctx, h.own === bag().id ? '🏠' : '🏡', ((i % 96) + 2) * 6, (Math.floor(i / 96) + 1) * 6, 23);
    // 小さい画面でも隣の行き先を指で隠さないよう、近い空き位置にピンをずらす。
    const placed = [];
    const size = wrap.clientWidth;
    const pin = (i, text, title, run, main = false) => {
      const el = button(wrap, text, run, 'pin' + (main ? ' goal' : ''));
      el.title = title;
      el.setAttribute('aria-label', title);
      const x = (((i % s.W) + 0.5) * size) / s.W;
      const y = ((Math.floor(i / s.W) + 0.5) * size) / s.W;
      const r = Math.max(el.offsetWidth, el.offsetHeight) / 2 + 2;
      let px = x,
        py = y;
      search: for (let d = 0; d < size; d += 4) {
        for (let n = 0; n < 24; n++) {
          const a = (n * Math.PI) / 12;
          const u = x + d * Math.cos(a),
            v = y + d * Math.sin(a);
          if (u < r || v < r || u > size - r || v > (size * s.H) / s.W - r) continue;
          if (placed.some(([cx, cy, cr]) => Math.hypot(cx - u, cy - v) < cr + r)) continue;
          px = u;
          py = v;
          break search;
        }
      }
      placed.push([px, py, r]);
      el.style.left = (px / size) * 100 + '%';
      el.style.top = (((py / size) * s.W) / s.H) * 100 + '%';
    };
    crowd = { wrap, tags: new Map() };
    markPeople();
    const approach = () => go('visit', c.start);
    if (c)
      pin(
        open() ? R.fishHut(s) : c.start,
        open() ? '🎣' : '🔨',
        open() ? 'つりごや' : 'はしの こうじ',
        open() ? () => go('rod', R.fishHut(s)) : approach,
        true
      );
    pin(R.shopDoor(s) - 6 * s.W, '🏪', 'おみせ', () => go('shop', R.shopDoor(s), R.SHOP_REACH));
    pin(home + 5 * s.W, '⛲', 'ひろば', () => go('plaza', home));
    if (s.fest) pin(R.FEST_DOOR, '🏮', 'おまつり', () => go('fest', R.FEST_DOOR, 1.3));
    for (const [id, site] of Object.entries(s.sites)) {
      const spec = R.FACILITIES[id];
      if (!siteOpen(s, id)) continue;
      pin(site.door - s.W, spec.icon, spec.name, () => go(id, site.door, 1.15));
    }
    const ml = melon?.(); if (ml) pin(ml.i, '🍉', 'スイカわり', () => { close(); goMelon(); });
    const supply = c?.supplies.find((i) => availableSupply(state(), i));
    if (supply !== undefined) pin(supply, '🐚', 'ながれぎと いし', shore);
    // 採取先は広場からの直線距離より、今いる場所から歩ける道を優先する。
    const found = new Map(),
      seen = new Set([Math.floor(player.y) * s.W + Math.floor(player.x)]);
    for (const j of seen) {
      for (const i of [j - s.W, j + 1, j - 1, j + s.W]) {
        if (i < 0 || i >= s.o.length || Math.abs((i % s.W) - (j % s.W)) > 1 || seen.has(i)) continue;
        const k = s.o[i];
        if (!found.has(k) && ((k === R.O.TREE && i % s.W < 34) || (k === R.O.ROCK && i % s.W > 61))) found.set(k, i);
        if (R.walkable(s, i)) seen.add(i);
      }
      if (found.size === 2) break;
    }
    for (const [k, e, title] of [
      [R.O.TREE, '🌳', 'きを きる'],
      [R.O.ROCK, '🪨', 'いしを とる'],
    ]) {
      const i = found.get(k);
      if (i !== undefined) pin(i + (k === R.O.TREE ? -6 : 6), e, title, () => go('hit', i));
    }
    label('えを おすと あるいて いくよ　•　1にち 30ぷん');
    if (c)
      label(open() ? '🎣 しおだまりじま　かいつう！' : '🪵 ' + b.wood + '/12　🪨 ' + b.stone + '/6　🪙 ' + b.money + '/60');
    const f = footer();
    if (open()) button(f, '🎣 つりに いく', () => go('rod', R.fishHut(s)), 'ok');
    else if (c) {
      button(f, '🔨 はしへ', approach, 'ok');
      if (bag().visited) button(f, '⛲ きふする', () => (near(home, 8) ? build() : go('fund', home)));
    }
    for (const [id, p] of Object.entries(s.sites)) {
      const spec = R.FACILITIES[id];
      if (!siteOpen(s, id)) continue;
      button(f, spec.icon + ' ' + spec.name, () => go(id, p.door, 1.15), R.finished(id, p) ? 'ok' : '');
    }
    if (R.finished('wharf', s.sites.wharf)) { button(f, '🎡 おまち', town, 'ok'); button(f, '🦖 きょうりゅう', dino, 'ok'); }
    if (s.fest) button(f, '🏮 おまつり', () => go('fest', R.FEST_DOOR, 1.3), R.festOpen(s.fest, now()) ? 'ok' : '');
    button(f, '🏪 うりに いく', () => go('shop', R.shopDoor(s), R.SHOP_REACH));
  }
  atlas.onclick = map;
  let current = '';
  let selected,
    moving,
    stockTimer,
    feedback = '';
  function expandHouse(houseIndex, h, onExpand) {
    stop();
    const curLv = h.lv || 0;
    const cur = R.HOUSE_LV[curLv];
    const next = R.HOUSE_LV[curLv + 1];
    if (!next) return;
    frame('expand', '🏠 おうちを ひろげる');
    label(cur.name + '（' + cur.w + '×' + cur.h + '） → ' + next.name + '（' + next.w + '×' + next.h + '）');
    label('いま おいて ある かぐは そのまま のこるよ');
    let enough = true;
    const list = document.createElement('div');
    list.className = 'stockDetail';
    for (const [k, n] of Object.entries(next.cost)) {
      const has = money(k);
      if (has < n) enough = false;
      const line = document.createElement('div');
      line.style.display = 'flex';
      line.style.justifyContent = 'space-between';
      line.style.margin = '6px 4px';
      line.innerHTML =
        '<span>' +
        (k === 'money' ? coinHTML + ' おかね' : icon(k) + ' ' + (R.STOCK[k] || k)) +
        '</span><b style="color:' +
        (has >= n ? '#188467' : '#b44321') +
        '">' +
        has +
        ' / ' +
        n +
        '</b>';
      list.append(line);
    }
    sheet.append(list);
    const f = footer();
    const goBtn = button(
      f,
      enough ? '🔨 おうちを ひろく する！' : 'ざいりょう・おかねが たりないよ',
      () => {
        if (onExpand()) close();
      },
      enough ? 'ok' : ''
    );
    goBtn.disabled = !enough;
  }
  function missions() {
    stop();
    frame('missions', '📋 まいにちミッション');
    refreshMissions();
  }
  function refreshMissions() {
    if (page !== 'missions') return;
    sheet.querySelectorAll(':scope > :not(header)').forEach((el) => el.remove());
    const s = state(),
      me = bag();
    const list = R.missionList(me.ms, s.seed, s.day);
    const ms = me.ms?.day === s.day ? me.ms : { day: s.day, p: [0, 0, 0], c: [0, 0, 0] };
    const total = me.rank || 0;
    const rank = Math.floor(total / 3) + 1;
    const summary = document.createElement('div');
    summary.className = 'dexSummary';
    summary.textContent = '🏅 しまの ランク ' + rank + '（クリア ' + total + 'かい）';
    const meter = document.createElement('span');
    meter.className = 'meter';
    const fill = document.createElement('i');
    fill.style.width = ((total % 3) / 3) * 100 + '%';
    meter.append(fill);
    summary.append(meter);
    sheet.append(summary);
    list.forEach((m, idx) => {
      const prog = Math.min(m.need, ms.p?.[idx] || 0);
      const claimed = !!ms.c?.[idx];
      const ready = !claimed && prog >= m.need;
      const row = document.createElement('div');
      row.className = 'offer';
      const desc = document.createElement('span');
      desc.innerHTML =
        m.icon +
        ' ' +
        m.title +
        '<br><small style="text-align:left">いま ' +
        prog +
        ' / ' +
        m.need +
        '　｜　ごほうび ' +
        coinHTML +
        m.money +
        ' ＋ ' +
        icon(m.item) +
        '×' +
        m.itemN +
        '</small>';
      row.append(desc);
      if (claimed) {
        const b = button(row, '✅ できた', () => {});
        b.disabled = true;
      } else if (ready) {
        button(row, '🎁 うけとる', () => send({ t: 'claim', i: idx }), 'ok');
      } else {
        const b = button(row, prog + '/' + m.need, () => {});
        b.disabled = true;
      }
      sheet.append(row);
    });
    label('あさに なると（30ぷんごと）あたらしい ミッションに なるよ');
    // 1週間のイベント予定
    const todayIdx = ((s.day % 7) + 7) % 7;
    const wkHead = document.createElement('div');
    wkHead.className = 'dexHead';
    wkHead.textContent = '📅 1しゅうかんの しまイベント';
    const wkHint = document.createElement('small');
    wkHint.textContent = 'どうくつ あと ' + R.untilReset(now());
    wkHead.append(wkHint);
    sheet.append(wkHead);
    const wkGrid = document.createElement('div');
    wkGrid.className = 'weekGrid';
    R.WEEK_EVENTS.forEach((ev, i) => {
      const card = document.createElement('div');
      card.className = 'weekCard' + (i === todayIdx ? ' today' : '');
      card.innerHTML = '<b style="white-space:nowrap">' + ev.day + ' ' + ev.icon + ' ' + ev.name + '</b><span>' + ev.desc + '</span>';
      wkGrid.append(card);
    });
    sheet.append(wkGrid);
  }
  function dex() {
    stop();
    frame('dex', '📖 しまのずかん');
    const seen = new Set([...(bag().dex || []), ...Object.keys(bag().bag).filter((k) => bag().bag[k] > 0)]);
    const all = R.DEX.flatMap((g) => g.items);
    const found = all.filter(([k]) => seen.has(k)).length;
    const summary = document.createElement('div');
    summary.className = 'dexSummary';
    summary.textContent = 'みつけた かず：' + found + ' / ' + all.length + (found === all.length ? '　🎉 コンプリート！' : '');
    const meter = document.createElement('span');
    meter.className = 'meter';
    const fill = document.createElement('i');
    fill.style.width = (100 * found) / all.length + '%';
    meter.append(fill);
    summary.append(meter);
    sheet.append(summary);
    for (const cat of R.DEX) {
      const catFound = cat.items.filter(([k]) => seen.has(k)).length;
      const head = document.createElement('div');
      head.className = 'dexHead';
      head.textContent = cat.title + '（' + catFound + '/' + cat.items.length + '）';
      const hint = document.createElement('small');
      hint.textContent = cat.hint;
      head.append(hint);
      sheet.append(head);
      const grid = document.createElement('div');
      grid.className = 'dexGrid';
      for (const [k, name] of cat.items) {
        const ok = seen.has(k);
        const card = document.createElement('div');
        card.className = 'dexCard' + (ok ? ' ok' : '');
        if (ok && R.ITEMS[k]?.slot) card.append(gearIcon(k));
        else {
          const ic = document.createElement('span');
          ic.className = 'dexIcon';
          ic.textContent = ok ? R.ITEMS[k]?.e || '✨' : '❓';
          card.append(ic);
        }
        const nm = document.createElement('b');
        nm.textContent = ok ? name : '？？？';
        card.append(nm);
        grid.append(card);
      }
      sheet.append(grid);
    }
    { // 花は しま みんなの ずかん
      const got = state().garden.seen, kinds = Object.keys(FLOWERS), n = kinds.reduce((a, k) => a + PETAL_NAMES.filter((_, c) => got.includes(k + ':' + c)).length, 0);
      const head = document.createElement('div');
      head.className = 'dexHead';
      head.innerHTML = '🌷 みんなで さかせた はな（' + n + '/' + kinds.length * 8 + '）<small>おなじ しゅるいを となりに うえて みずを あげよう</small>';
      const grid = document.createElement('div');
      grid.className = 'dexGrid flowers';
      for (const k of kinds)
        for (let c = 0; c < 8; c++) {
          const ok = got.includes(k + ':' + c), card = document.createElement('div'), nm = document.createElement('b');
          card.className = 'dexCard' + (ok ? ' ok' : '');
          if (ok) card.append(gardenIcon(k + ':' + c));
          else card.innerHTML = '<span class="dexIcon">❓</span>';
          nm.textContent = ok ? PETAL_NAMES[c] + 'の ' + FLOWERS[k] : '？？？';
          card.append(nm);
          grid.append(card);
        }
      sheet.append(head, grid);
    }
  }
  function stock() {
    stop();
    frame('stock', '🧺 みんなの そうこ');
    feedback = '';
    selected = null;
    refreshStock();
  }
  function stockReply(m) {
    if (!m.me) return;
    clearTimeout(stockTimer);
    if (!moving) return;
    const { k, n, put } = moving;
    moving = null;
    feedback = m.ok
      ? R.STOCK[k] + ' ×' + n + (put ? ' を あずけたよ' : ' を とりだしたよ')
      : 'かずが かわったよ。もういちど えらんでね';
    if (m.ok) sound.pop();
  }
  function refreshStock() {
    if (page !== 'stock') return;
    const shared = state().stock,
      own = bag().bag;
    const keys = Object.keys(R.STOCK).filter((k) => own[k] || shared[k]);
    if (!selected) selected = keys.find((k) => shared[k]) || keys[0];
    const scroll = sheet.scrollTop;
    sheet.querySelectorAll(':scope > :not(header)').forEach((el) => el.remove());
    label(moving ? 'うごかして いるよ…' : feedback || 'おなじ しまの みんなで つかえるよ。ものを えらんでね');
    if (!selected) return label('まだ からっぽ。もくざいや たべものを あつめて こよう');
    const k = selected;
    const detail = document.createElement('section');
    detail.className = 'stockDetail';
    sheet.append(detail);
    const title = document.createElement('strong');
    title.textContent = icon(k) + ' ' + R.STOCK[k] + '　🎒 ' + (own[k] || 0) + '　🧺 ' + (shared[k] || 0);
    detail.append(title);
    for (const put of [true, false]) {
      const count = (put ? own : shared)[k] || 0;
      const row = document.createElement('div');
      row.append(put ? 'あずける' : 'とりだす');
      detail.append(row);
      for (const n of [1, 5, 'ぜんぶ']) {
        const qty = n === 'ぜんぶ' ? count : n;
        const btn = button(
          row,
          String(n),
          () => {
            if (moving) return;
            moving = { k, n: qty, put, rev: bag().stockRev };
            send({ t: 'stock', ...moving });
            stockTimer = setTimeout(() => {
              moving = null;
              feedback = 'つうしんを たしかめてね';
              refreshStock();
            }, 5000);
            refreshStock();
          },
          put ? '' : 'ok'
        );
        btn.disabled = !!moving || !qty || qty > count || (n === 'ぜんぶ' && count === 1);
        btn.setAttribute('aria-label', (put ? 'あずける ' : 'とりだす ') + n);
      }
    }
    label('🎒 かばん　　🧺 そうこ');
    const grid = document.createElement('section');
    grid.className = 'stockGrid';
    sheet.append(grid);
    for (const id of keys) {
      const cell = button(
        grid,
        icon(id) + ' ' + R.STOCK[id],
        () => {
          selected = id;
          feedback = '';
          refreshStock();
          sheet.scrollTop = 0;
        },
        id === k ? 'ok' : ''
      );
      const counts = document.createElement('span');
      counts.textContent = '🎒' + (own[id] || 0) + '  🧺' + (shared[id] || 0);
      cell.append(counts);
    }
    sheet.scrollTop = scroll;
  }
  function finish(loot, delayed) {
    close();
    frame('haul', '🎒 こんかいの たんけん');
    const gains = Object.entries(loot).map(([k, n]) => icon(k) + ' ×' + n);
    label(gains.length ? gains.join('　') : 'こんかいは なにも とれなかったよ');
    if (delayed) label('まだ とどいて いない ぶんは かばんで みてね');
    label('クリアした かいは こんしゅうは スキップできるよ（げつようびに もとに もどるよ）');
    button(footer(), 'とじる', close, 'ok');
  }
  function fest() {
    const f = state().fest,
      t = now(),
      big = R.festBig(f, t),
      top = sheet.scrollTop;
    current = 'fest';
    frame('fest', '🏮 ひろばの おまつり');
    if (big) label('🎉 おおまつり！ やたいに あたらしい しなが ならんだよ');
    else {
      const bar = document.createElement('span');
      bar.className = 'meter';
      const fill = document.createElement('i');
      fill.style.width = (100 * f.pot) / R.FEST_GOAL + '%';
      bar.append(fill);
      label('🪙 ' + f.pot + ' / ' + R.FEST_GOAL + '　たまると「おおまつり」が はじまるよ');
      sheet.append(bar);
      const who = Object.values(f.by).sort((a, b) => b.n - a.n);
      if (who.length) label('ありがとう　' + who.map((q) => q.av + ' ' + q.n).join('　'));
      const row = document.createElement('div');
      row.className = 'offer';
      const text = document.createElement('span');
      text.innerHTML = coinHTML + ' おかねを だす';
      row.append(text);
      const left = R.FEST_GOAL - f.pot;
      for (const n of [100, 500]) button(row, '＋' + n, () => request('fest', { k: 'money', c: n }), 'ok').disabled = money('money') < Math.min(n, left);
      sheet.append(row);
      const foods = R.ITEM_KEYS.filter((k) => money(k) > 0 && R.festGift(k));
      foods.sort((a, b) => R.festGift(b) - R.festGift(a));
      for (const k of foods.slice(0, 6)) {
        const r = document.createElement('div');
        r.className = 'offer';
        const d = document.createElement('span');
        d.textContent = icon(k) + ' ×' + money(k) + '　1こ ＋' + R.festGift(k);
        r.append(d);
        button(r, '1こ', () => request('fest', { k, c: 1 }));
        if (money(k) > 1) button(r, 'ぜんぶ', () => request('fest', { k, c: Math.min(999, money(k)) }), 'ok');
        sheet.append(r);
      }
    }
    const ships = R.finished('wharf', state().sites.wharf);
    label(ships ? '⭐ にんき ' + R.fameLv(f.fame) + '　どうぶつの おきゃくさんが ふねで くるよ' : '🚢 おおきな ふなつきばが あると、おきゃくさんが くるよ');
    button(sheet, ships ? '⭐ おきゃくさんを みる' : '🚢 ふなつきばを つくる', ships ? fameView : () => go('wharf', state().sites.wharf.door, 1.15), 'wide');
    label('🎆 はなびは いつでも うちあげられるよ');
    for (const [k, w] of Object.entries(R.FIREWORKS)) {
      const r = document.createElement('div');
      r.className = 'offer';
      r.dataset.fire = k;
      const d = document.createElement('span');
      d.innerHTML = w.icon + ' ' + w.name + '　' + coinHTML + w.cost;
      r.append(d);
      button(r, 'うちあげる', () => { close(); request('fire', { k }); }, 'ok').disabled = money('money') < w.cost;
      sheet.append(r);
    }
    sheet.scrollTop = top;
  }
  // 人気度と おきゃくさん
  function fameView() {
    const f = state().fest,
      lv = R.fameLv(f.fame),
      next = R.FAME_LV[lv],
      here = R.guests(state(), now()),
      pals = bag().pals || [];
    current = 'fame';
    frame('fame', '🚢 ふなつきば　⭐ ' + lv);
    if (near(state().sites.wharf.door, 2.9)) dive();
    else button(sheet, '🤿 うみに もぐりに いく', () => go('wharf', state().sites.wharf.door, 1.15), 'wide');
    const bar = document.createElement('span');
    bar.className = 'meter';
    const fill = document.createElement('i');
    fill.style.width = (next ? (100 * (f.fame - R.FAME_LV[lv - 1])) / (next - R.FAME_LV[lv - 1]) : 100) + '%';
    bar.append(fill);
    sheet.append(bar);
    label(next ? 'あと ' + (next - f.fame) + ' で にんき ' + (lv + 1) + '。おきゃくさんと しゅるいが ふえるよ' : '🎉 いちばん にんきの しま！');
    label('もちよりや はなび・しまの こうじ・👋 あいさつで あがるよ');
    label(here.length ? '🚢 いま ' + here.length + 'ひき きているよ。ひろばで タップして あいさつしよう' : '🚢 おまつりに なると ' + R.guestCount(lv) + 'ひき くるよ（おおまつりは ' + R.guestCount(lv, true) + 'ひき）');
    const grid = document.createElement('div');
    grid.className = 'pals';
    R.GUESTS.forEach(([e, name], k) => {
      const d = document.createElement('span');
      const met = pals.includes(k);
      d.className = met ? 'met' : '';
      d.append(met ? e : k < R.guestKinds(lv) ? '？' : '🔒');
      const small = document.createElement('small');
      small.textContent = met ? name : '⭐' + Math.max(1, Math.ceil((k - 3) / 2));
      d.append(small);
      grid.append(d);
    });
    sheet.append(grid);
    label('あいさつした どうぶつ ' + pals.length + ' / ' + R.GUESTS.length + '　はじめての こは おみやげ 🪙' + R.GUEST_TIP);
    button(footer(), '🏮 おまつり', () => go('fest', R.FEST_DOOR, 1.3), 'ok');
  }
  function stall(kind) {
    const s = state(),
      t = now(),
      lv = R.festLv(s.fest, t),
      top = sheet.scrollTop;
    if (!R.festOpen(s.fest, t)) return close();
    current = kind;
    frame(kind, kind === 'sfood' ? '🍭 たべものの やたい' : '🏮 おまつりの やたい');
    for (const [k, need] of kind === 'sfood' ? R.FEST_FOOD.map((k) => [k, 0]) : R.FEST_GOODS) {
      const it = R.ITEMS[k],
        row = document.createElement('div');
      row.className = 'offer';
      row.dataset.stall = k;
      if (it.fur) {
        const pic = itemIcon(k, it);
        pic.style.cssText = 'width:46px;height:46px' + (lv < need ? ';filter:brightness(0);opacity:.35' : '');
        row.append(pic);
      } else row.append(it.e);
      const d = document.createElement('span');
      d.innerHTML = lv < need ? '？？？<small>' + (need > 2 ? 'おおまつりで でてくるよ' : 'もっと あつまると でてくるよ') + '</small>' : R.DEX.flatMap((g) => g.items).find(([q]) => q === k)[1] + '　' + coinHTML + it.fest + (it.food ? '<small>🍙 ＋' + it.food + '</small>' : '');
      row.append(d);
      if (lv >= need) button(row, 'かう', () => request('stall', { k }), 'ok').disabled = money('money') < it.fest;
      sheet.append(row);
    }
    sheet.scrollTop = top;
  }
  function barn() {
    const s = state(),
      farm = s.farm,
      cap = R.HERD_CAP[farm.lv];
    current = 'barn';
    frame('barn', '🐄 どうぶつごや　' + farm.herd.length + ' / ' + cap);
    label(herdFull(farm) ? 'こやが いっぱい！' : 'なかまを むかえよう。🌿 くさを あげると いいものが とれるよ');
    for (const [k, b] of Object.entries(R.BEASTS)) {
      const cost = R.beastCost(farm, k),
        row = document.createElement('div');
      row.className = 'offer';
      row.dataset.beast = k;
      const desc = document.createElement('span');
      desc.innerHTML = b.name + ' ×' + farm.herd.filter((a) => a.k === k).length + '<br>🌿' + b.feed + ' → ' + icon(b.item) + '　' + coinHTML + cost;
      row.append(beastIcon(k), desc);
      button(row, 'むかえる', () => request('adopt', { k, rev: farm.rev }), 'ok').disabled = herdFull(farm) || money('money') < cost;
      sheet.append(row);
    }
    const next = R.HERD_CAP[farm.lv + 1];
    if (next) {
      const need = R.BARN_UP,
        row = document.createElement('div');
      row.className = 'offer';
      const desc = document.createElement('span');
      desc.innerHTML = '🔨 こやを ひろげる（' + next + 'ひきまで）<br>' + Object.entries(need).map(([k, n]) => icon(k) + ' ' + money(k) + '/' + n).join('　');
      row.append(desc);
      button(row, 'ひろげる', () => request('barnup', { rev: farm.rev }), 'ok').disabled = Object.entries(need).some(([k, n]) => money(k) < n);
      sheet.append(row);
    }
    label('まいにち なでると なかよし ⭐。なかよしに なると 2ばい とれるよ');
    button(footer(), '⛵ かえる', () => sail(0, true));
  }
  // 工事の がめんを ひらいたまま できあがったとき。船は かってに 出さず、できた すがたを みせる
  function built(site) {
    if ((R.SEASIDE.includes(site) || site === 'aqua') && R.finished(site, state().sites[site])) close();
    else workshop(site);
  }
  function workshop(site) {
    current = site;
    const spec = R.FACILITIES[site],
      p = state().sites[site];
    if (!R.finished(site, p)) return build(site);
    if (site === 'port' || site === 'pier') return request('sail', { isle: site === 'pier' ? 1 : 0 });
    if (site === 'wharf') return fameView();
    if (site === 'aqua') return aqua();
    if (site === 'barn') return barn();
    if (site === 'mine') {
      if (!near(state().stairs, 0.9)) return go(site, p.door);
      frame('mine', '⛏️ すいしょうどうくつ');
      cave = caveView({ finish, share, sheet, button, footer, bag, avatar, hero, send, sound, drawEmoji, now });
      send({ t: 'shore', a: 'mine', enter: true });
      return;
    }
    frame('recipes', spec.icon + ' ' + spec.name);
    label(
      site === 'forge'
        ? 'つるぎと よろいを つよくしよう'
        : site === 'mill' || site === 'kobo'
          ? 'つくったら おうちで かざろう'
          : 'たべると おなかが もどるよ'
    );
    // かじやは いまの つるぎ・よろいと、その つぎの だんだけ を みせる
    const recipes = site === 'forge' ? Object.keys(R.GEAR).map((slot) => spec.recipes.find(([k]) => k === (R.gearNext(bag(), slot) || R.GEAR[slot].at(-1)))) : spec.recipes;
    for (const [k, title, needs] of recipes) {
      const it = R.ITEMS[k], lv = it.slot ? R.gearLv(bag(), it.slot) : -1, was = lv >= 0 && R.GEAR[it.slot][lv],
        row = document.createElement('div');
      row.className = 'offer';
      row.dataset.recipe = k;
      if (it.fur) {
        const pic = itemIcon(k, it);
        pic.style.cssText = 'width:42px;height:42px';
        row.append(pic);
      } else if (!it.slot) { const dish = document.createElement('i'); dish.className = 'dish'; dish.textContent = it.e; row.append(dish); }
      else {
        if (was && was !== k) row.append(gearIcon(was), '→');
        row.append(gearIcon(k));
      }
      const desc = document.createElement('span');
      desc.append(title);
      if (it.slot) {
        const sub = document.createElement('small');
        sub.textContent = it.effect;
        sub.style.textAlign = 'left';
        const step = document.createElement('small');
        step.className = 'steps';
        step.textContent = R.GEAR[it.slot].map((_, n) => (n <= lv ? '★' : '☆')).join('');
        step.style.textAlign = 'left';
        desc.append(sub, step);
        if (was === k) {
          const own = document.createElement('b');
          own.textContent = 'さいきょう！';
          row.append(desc, own);
          sheet.append(row);
          continue;
        }
      }
      const counts = document.createElement('small');
      counts.style.textAlign = 'left';
      counts.textContent = Object.entries(needs)
        .map(([a, n]) => icon(a) + ' ' + money(a) + '/' + n)
        .join('　');
      desc.append(counts);
      row.append(desc);
      button(
        row,
        was ? 'つよく' : 'つくる',
        () => {
          frame('craft', it.e + ' ' + title);
          label(
            Object.entries(needs)
              .map(([a, n]) => icon(a) + ' ' + money(a) + ' → ' + (money(a) - n))
              .join('　')
          );
          if (it.slot) label((was ? 'いま ' + R.ITEMS[was].effect + ' → ' : '') + it.effect);
          if (k === 'pick') label('もっていると どうくつの いわと すいしょうに ２ばいの ちから！');
          if (it.food) label('🍙 ＋' + it.food);
          const f = footer();
          button(f, 'もどる', () => workshop(site));
          button(
            f,
            was ? 'つよくする' : 'つくる',
            () => {
              close();
              request('make', { site, k, rev: bag().craftRev });
            },
            'ok'
          );
        },
        'ok'
      ).disabled = Object.entries(needs).some(([a, n]) => money(a) < n);
      sheet.append(row);
    }
    label('ざいりょう　もっているかず / いるかず');
    const f = footer(), cavern = state().sites.mine;
    button(f, 'ちず', map);
    if (site === 'forge' && cavern) button(f, '⛏️ いしだんへ', () => go('mine', cavern.door, 1.15), 'ok');
  }
  function build(site = '') {
    current = site;
    if (!site && open()) {
      map();
      return;
    }
    const b = site ? state().sites[site] : state().bridge;
    const cost = site ? R.FACILITIES[site].cost : R.BRIDGE_COST;
    frame('build', '🔨 ' + (site ? R.FACILITIES[site].name : 'しおだまりじまへの はし'));
    label(
      site === 'wharf'
        ? '🚢 おまつりに おきゃくさんが くるよ。🤿 うみにも もぐれる！'
        : site === 'aqua'
        ? '🐠 つかまえた さかなが およぐよ。なかは みんなで かざろう'
        : site === 'pier'
        ? '🍄 ふねで きのこの もりへ わたれるように なるよ'
        : site === 'kobo'
        ? '🍄 きのこや むしで ふしぎな かぐを つくれるよ'
        : site === 'port'
        ? '⛵ ふねで どうぶつの しまへ わたれるように なるよ'
        : site === 'barn'
        ? '🐔 できたら にわとりが やってくるよ！'
        : site === 'forge'
        ? 'いしから ぶきと よろいを つくろう'
        : site === 'mine'
          ? 'いしだんの さきは ちか3かい！ たべものを もっていこう'
          : site === 'mill'
            ? 'きから いすや ベッドを つくろう'
            : site === 'cafe'
              ? 'やさいや さかなを りょうりしよう'
              : 'むこうの こやで つりざおが かりられるよ'
    );
    for (const k of Object.keys(cost)) {
      const total = cost[k],
        has = money(k),
        max = Math.min(total - b[k], has);
      const row = document.createElement('div');
      row.className = 'offer';
      row.dataset.k = k;
      row.innerHTML =
        '<span>' +
        icon(k) +
        ' ' +
        b[k] +
        ' / ' +
        total +
        '　🎒 ' +
        has +
        '<b class="meter"><i style="width:' +
        (b[k] / total) * 100 +
        '%"></i></b></span>';
      const offer = (n) => {
        frame('check', icon(k) + ' ' + n + ' わたす？');
        label('てもち　' + has + ' → ' + (has - n));
        const f = footer();
        button(f, 'もどる', () => build(site));
        button(
          f,
          'わたす',
          () => {
            close();
            request('give', { n, k, rev: b.rev, site: site || undefined });
          },
          'ok'
        );
      };
      const step = Math.min(max, k === 'money' ? 10 : 1);
      if (step > 0) {
        button(row, '＋' + step, () => offer(step));
        if (max > step) button(row, '＋' + max, () => offer(max), 'ok');
      } else row.append(b[k] === total ? '✅' : '－');
      sheet.append(row);
    }
    label(Object.values(b.by).join(' ') || 'すこしずつ みんなで つくろう');
    const f = footer();
    button(f, '🐚 はまで ひろう', shore);
    button(f, 'ちず', map);
  }
  function welcome(data) {
    clearTimeout(stockTimer);
    moving = null;
    waiting = false;
    cancel();
    atlas.hidden = !data?.layout;
    if (!data) return;
    const s = state();
    R.setSites(s, data.sites || {});
    s.picked = data.picked;
    s.farm = data.farm || R.newFarm();
    s.fest = data.fest || R.newFest();
    R.setCoast(s, data.layout, data.bridge);
    seen = 'shima-cross-' + s.seed;
    done = open();
    if (done && !localStorage.getItem(seen)) {
      notice('🎉 はしが できたよ！ ちずを みよう');
      localStorage.setItem(seen, '1');
    }
  }
  function update(m) {
    const s = state();
    if (m.bridge) {
      R.setCoast(s, s.coast, m.bridge);
      if (!done && open()) {
        done = true;
        localStorage.setItem(seen, '1');
        sound.chime();
        notice('🎉 はしが できたよ！');
      }
    }
    if (m.picked) s.picked = m.picked;
    if (m.farm) s.farm = m.farm;
    if (m.fest) {
      const began = m.fest.until > (s.fest?.until || 0);
      s.fest = m.fest;
      if (began) {
        if (['fest', 'sfood', 'sgoods'].includes(page)) close();
        notice('🎉 おおまつりの はじまりだ！！　🏮 ひろばに あつまれ');
        sound.yay();
        sky.fire({ k: 'star', seed: m.fest.until % 1e9 });
      } else if (page === 'fest') fest();
      else if (page === 'fame') fameView();
    }
    if (page === 'barn') barn();
    if (m.sites) {
      for (const [id, p] of Object.entries(m.sites)) {
        if (!R.finished(id, s.sites[id]) && R.finished(id, p)) {
          notice('🎉 ' + R.FACILITIES[id].name + ' が できたよ！');
          sound.chime();
        }
      }
      R.setSites(s, m.sites);
      R.setSites(visible(), m.sites);
    }
    if (page === 'build' || page === 'check') {
      if (current) {
        if (page === 'build' || R.finished(current, s.sites[current])) built(current);
      } else if (open()) close();
      else if (page === 'build') build();
    } else if (page === 'map') map();
  }
  function reply(m) {
    waiting = false;
    const s = state();
    if (m.bridge) update(m);
    if (m.t === 'cave') {
      cave?.update(m);
      return;
    }
    if (cave && m.event === 'far') close();
    switch (m.event) {
      case 'visit':
        if (open()) {
          go('rod', R.fishHut(s));
          break;
        }
        if (!localStorage.getItem(seen + '-visit')) {
          localStorage.setItem(seen + '-visit', '1');
          preview = performance.now();
          notice('むこうに つりごやが あるよ！');
        } else build();
        break;
      case 'short':
        notice('てもちを たしかめよう');
        if (page === 'fest') fest();
        else if (page === 'sfood' || page === 'sgoods') stall(page);
        else if (current && Object.hasOwn(R.FACILITIES, current)) built(current);
        break;
      case 'make':
        sound.chime();
        if (R.ITEMS[m.k].slot) {
          notice('✨ ' + R.ITEMS[m.k].name + 'に なったよ！');
          workshop('forge');
          break;
        }
        notice(
          icon(m.k) +
            (R.ITEMS[m.k].fur
              ? bag().bag.house
                ? ' できたよ！ 🏠 を たてて かざろう'
                : ' おうちで かざろう！'
              : ' できたよ！')
        );
        break;
      case 'give':
        if (m.site) {
          sound.pop();
          built(m.site);
          break;
        }
        sound.pop();
        if (!open()) build();
        else close();
        break;
      case 'gather':
        sound.pop();
        notice(icon(m.k) + ' ＋' + (m.n || 2));
        break;
      case 'sail': {
        const next = ahead;
        ahead = null;
        warp(m.x, m.y);
        sound.chime();
        notice(m.back ? '🏝️ ただいま！' : m.isle ? '🍄 きのこの もりに ついたよ！　きょうは ' + icon(R.mushTheme(state(), R.dayOf(now()))) + ' が おおいみたい' : '🐄 どうぶつの しまに ついたよ！');
        if (next) go(...next);
        break;
      }
      case 'fest':
        sound.pop();
        if (!m.start) notice('🏮 ありがとう！ ＋' + m.v);
        break;
      case 'greet':
        hi[m.id] = performance.now();
        if (m.k !== undefined) {
          const [e, name] = R.GUESTS[m.k];
          sound.chime();
          notice(m.first ? e + ' ' + name + 'と はじめまして！　おみやげ 🪙 ＋' + R.GUEST_TIP : e + ' こんにちは！　⭐ ＋' + R.FAME.greet);
        } else if (m.did === 'met') notice('💕');
        break;
      case 'fire':
        break;
      case 'stall':
        sound.chime();
        notice((R.ITEMS[m.k].fur ? '🏮 おうちで かざろう！' : icon(m.k) + ' ＋1　🍙 で たべられるよ'));
        if (page === 'sfood' || page === 'sgoods') stall(page);
        break;
      case 'forage':
        if (m.did === 'got') {
          if (m.k === 'goldm' || m.kind === 'b') sound.chime();
          else sound.pop();
          notice(m.kind === 'b' ? icon(m.k) + ' ' + R.STOCK[m.k] + 'を つかまえた！' : m.k === 'goldm' ? icon(m.k) + ' きんの きのこだ！！' : icon(m.k) + ' ＋1');
        } else if (m.did === 'awake') notice('🐝 ブーン！　💤 ねむるまで まとう');
        else if (m.did === 'flew') {
          flew[m.v] = performance.now();
          notice('💨 とんで いっちゃった！');
        } else notice('🌙 また あした');
        break;
      case 'care':
        hops[m.v] = performance.now();
        if (m.did === 'take') sound.chime();
        else sound.pop();
        notice(
          m.did === 'take'
            ? icon(m.k) + ' ＋' + m.n
            : m.did === 'feed'
              ? '🌿 もぐもぐ…　すこし まってね'
              : m.did === 'pet'
                ? m.love >= R.LOVE_MAX
                  ? '⭐ だいの なかよし！ 2ばい とれるよ'
                  : '💕 なかよし ' + m.love + ' / ' + R.LOVE_MAX
                : m.did === 'hungry'
                  ? '🌿 が ' + m.n + 'こ いるよ。くさを とってこよう'
                  : '💕'
        );
        break;
      case 'adopt':
        sound.chime();
        notice(R.BEASTS[m.k].e + ' ' + R.BEASTS[m.k].name + 'が なかまに なったよ！');
        if (page === 'barn') barn();
        break;
      case 'barnup':
        sound.chime();
        notice('🎉 こやが ひろく なったよ！');
        if (page === 'barn') barn();
        break;
      case 'barnChanged':
        if (page === 'barn') barn();
        break;
      case 'rod':
        sound.chime();
        notice('🎣 さかなの えを タップ！');
        break;
      case 'cast':
        cast = { i: m.i, bite: m.bite };
        reel.hidden = false;
        reel.classList.remove('bite');
        reel.textContent = 'まってね…';
        break;
      case 'reel':
        sound.chime();
        notice(icon(m.k) + ' つれた！　🪙 ' + R.price(s, m.k));
        break;
      case 'miss':
        notice('にげちゃった！ もういちど');
        break;
      case 'changed':
        notice('ほかの こが わたしたよ');
        if (!open()) build();
        break;
      case 'gone':
        notice('もう ひろったよ');
        break;
      default:
        notice('もうすこし ちかくへ');
    }
  }
  function arrive(kind, i) {
    if (Object.hasOwn(R.FACILITIES, kind)) {
      workshop(kind);
      return;
    }
    if (kind === 'sail') {
      const n = R.isleAt(state(), i);
      request('sail', n >= 0 ? { isle: n, back: true } : { isle: R.ISLES.findIndex((q) => state().sites[q.port]?.door === i) });
      return;
    }
    if (kind === 'fest') return fest();
    if (kind === 'sfood' || kind === 'sgoods') return stall(kind);
    if (kind === 'mush' || kind === 'hive') {
      const m = kind === 'mush';
      request('forage', { k: m ? 'm' : 'h', v: (m ? R.MUSH_SPOTS : R.HIVES).indexOf(i) });
      return;
    }
    if (kind === 'fund') {
      build();
      return;
    }
    if (kind === 'plaza') {
      notice('⛲ ひろば');
      return;
    }
    request(kind, { i });
  }
  function pull() {
    if (!cast) return;
    const bite = cast.bite;
    cast = null;
    reel.hidden = true;
    request('reel', { bite });
  }
  reel.onpointerdown = (e) => {
    e.preventDefault();
    pull();
  };
  function tap(x, y, i) {
    if (preview) {
      cancel();
      build();
      return true;
    }
    if (!state().sites) return false;
    if (Math.abs(x - 45) < 1.1 && Math.abs(y - 41) < 1.1) {
      map();
      return true;
    }
    if (cast) {
      pull();
      return true;
    }
    const s = state(),
      c = s.coast;
    if (s.farmland) {
      for (let v = s.farm.herd.length - 1; v >= 0; v--) {
        const q = R.beastPos(s, v, now());
        if (Math.hypot(x - q.x, y - q.y + 0.55) < 0.8) {
          beast(v);
          return true;
        }
      }
      if (x > 14.3 && x < 19 && Math.abs(y - 7.2) < 1.3) {
        sail(0, true);
        return true;
      }
      const hay = R.FARM_TUFTS.find((k) => availableSupply(s, k) && Math.abs((k % 96) + 0.5 - x) < 0.7 && Math.abs(Math.floor(k / 96) + 0.3 - y) < 0.7);
      if (hay !== undefined) {
        go('gather', hay);
        return true;
      }
    }
    if (s.grove && x < 20 && y > 65) {
      const mine = R.groveOf(bag(), s.day);
      let best = -1,
        near = 0.85;
      for (let v = 0; v < R.BUG_N; v++) {
        const q = R.bugPos(s, v, now()),
          d = Math.hypot(x - q.x, y - q.y + 0.25);
        if (!mine.b.includes(v) && d < near) [best, near] = [v, d];
      }
      const spot = R.MUSH_SPOTS.findIndex((k, v) => !mine.m.includes(v) && Math.hypot((k % 96) + 0.5 - x, Math.floor(k / 96) + 0.4 - y) < Math.min(0.62, near));
      if (spot >= 0) {
        go('mush', R.MUSH_SPOTS[spot], 1.3);
        return true;
      }
      if (best >= 0) {
        beast(best, true);
        return true;
      }
      const hive = R.HIVES.findIndex((k, v) => !mine.h.includes(v) && Math.abs((k % 96) + 0.85 - x) < 0.8 && Math.abs(Math.floor(k / 96) - y) < 0.95);
      if (hive >= 0) {
        go('hive', R.HIVES[hive], 1.5);
        return true;
      }
      if (x > 14.3 && x < 19 && Math.abs(y - 72.2) < 1.3) {
        sail(1, true);
        return true;
      }
    }
    let who = null,
      best = 0.75;
    for (const g of R.guests(s, now())) {
      const q = R.guestPos(s, g, now()),
        d = q ? Math.hypot(x - q.x, y - q.y + 0.45) : 9;
      if (d < best) [who, best] = [g.id, d];
    }
    if (who) {
      beast(who, 'guest');
      return true;
    }
    if (s.fest)
      for (const [kind, j] of [['fest', R.FEST_DOOR], ['sfood', R.FOOD_DOOR], ['sgoods', R.GOODS_DOOR]]) {
        if (kind !== 'fest' && !R.festOpen(s.fest, now())) continue;
        const dy = y - Math.floor(j / 96);
        if (Math.abs(x - ((j % 96) + 0.5)) < 1.25 && dy > -2.6 && dy < 0.6) {
          go(kind, j, 1.3);
          return true;
        }
      }
    const pierD = s.sites.wharf?.door;
    if (pierD !== undefined) {
      const dx = x - (pierD % 96) - 0.5,
        dy = y - Math.floor(pierD / 96),
        built = R.finished('wharf', s.sites.wharf),
        ship = R.shipAt(s, now()) === 0;
      if (dx > -1.3 && dx < (ship ? 8 : built ? 3.4 : 1) && dy > -2.6 && dy < (built ? 1.4 : 0.7)) {
        go('wharf', pierD, 1.15);
        return true;
      }
    }
    for (const { port: id } of R.ISLES) {
      const j = s.sites[id]?.door;
      if (j !== undefined && x > (j % 96) - (R.finished(id, s.sites[id]) ? 4 : 0.4) && x < (j % 96) + 1.5 && Math.abs(y - Math.floor(j / 96)) < 1.2) {
        go(id, j, 1.15);
        return true;
      }
    }
    const hit = (j, w, h) => Math.abs((j % 96) + 0.5 - x) <= w && Math.abs(Math.floor(j / 96) + 0.5 - y) <= h;
    for (const [id, p] of Object.entries(s.sites)) {
      if (R.SEASIDE.includes(id) || !siteOpen(s, id)) continue;
      const dx = x - ((p.door % 96) + 0.5),
        dy = y - Math.floor(p.door / 96);
      if (Math.abs(dx) < 1.55 && dy >= -2.5 && dy < 0.45) {
        go(id, p.door, 1.15);
        return true;
      }
    }
    if (!c) return false;
    if (hit(c.start, 1, 1.6) && (!open() || !s.crossing.has(i))) {
      go('visit', c.start);
      return true;
    }
    const j = c.supplies.find((k) => availableSupply(s, k) && hit(k, 0.65, 0.75));
    if (j !== undefined) {
      go('gather', j);
      return true;
    }
    if (open()) {
      const hut = R.fishHut(s);
      if (x > 87.8 && x < 91.2 && y > 2.8 && y < 6.8) {
        go('rod', hut);
        return true;
      }
      const spot = R.fishingSpots(s).find((k, n) => hit(k, 0.94, 1.25) || hit(k + (n === 2 ? 192 : 2), 1.15, 1.15));
      if (spot !== undefined) {
        if (!bag().rod) go('rod', hut);
        else go('cast', spot, 1.15);
        return true;
      }
    }
    return false;
  }
  let shipT = 0,
    crewKey;
  function tick(t) {
    if (cave) cave.paint(t);
    if (page === 'map' && t > crowdT) {
      crowdT = t + 250;
      markPeople();
    }
    const s = state();
    atlas.hidden = !s?.sites || player.inside >= 0;
    if (!s?.coast) return;
    // ふねが ついた ときの おしらせ（おまつり 1かいに 1ど）
    if (t > shipT) {
      shipT = t + 1000;
      const crew = R.guests(s, now()),
        key = crew.at(-1)?.id.split(':')[0];
      if (key !== undefined && key !== crewKey && crew.at(-1).t0 - 1500 < now() && R.shipAt(s, now()) === 0) {
        crewKey = key;
        notice('🚢 おきゃくさんが ' + crew.length + 'ひき ついたよ！　👋 タップで あいさつ');
        sound.chime();
      }
    }
    if (preview) {
      const f = Math.min(1, (t - preview) / 3000);
      if (f === 1) {
        preview = 0;
        focus(null);
        build();
      } else {
        const u = Math.min(1, Math.sin(Math.PI * f) * 1.3);
        focus({ x: player.x + (89 - player.x) * u, y: player.y + (6 - player.y) * u });
      }
    }
    if (cast && now() >= cast.bite) {
      if (!cast.hit) {
        cast.hit = true;
        sound.pop();
        reel.classList.add('bite');
        reel.textContent = 'いま！ タップ！';
      }
      if (now() > cast.bite + 1750) {
        cast = null;
        reel.hidden = true;
        notice('にげちゃった！');
      }
    }
  }
  function draw(c, t, L) {
    const s = state();
    workshops(c, s, L, t, drawEmoji);
    drawFarm(c, s, t, L, drawEmoji, now(), bag().id, hops);
    drawGrove(c, s, t, L, drawEmoji, now(), bag(), flew);
    drawFest(c, s, t, L, drawEmoji, now());
    drawGuests(c, s, t, L, drawEmoji, now(), bag().met || [], hi);
    drawTide(c, s, t, L, drawEmoji, cast, player, now(), open());
  }
  return {
    care: (v) => request('care', { v }),
    greet: (id) => {
      hi[id] = performance.now();
      request('greet', { id });
    },
    lights: (c, t, glow, n) => {
      groveLights(c, state(), t, glow, n, now(), bag());
      festLights(c, state(), t, glow, n, now());
    },
    ui: { frame, label, button, footer, close, get page() { return page; } },
    fame: fameView,
    firework: (m) => sky.fire(m),
    skyBusy: sky.busy,
    sky: sky.draw,
    forage: (k, v) => request('forage', { k, v }),
    expandHouse,
    missions,
    refreshMissions,
    dex,
    stock,
    stockReply,
    refreshStock,
    refreshMap: () => {
      if (page === 'map') map();
    },
    refreshFood: () => cave?.refreshFood(),
    caveTurn: () => cave?.turn,
    welcome,
    reply,
    update,
    draw,
    tick,
    arrive,
    tap,
    cancel,
    map,
  };
}
