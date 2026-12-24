// 🎨 じぶんの いろに する パネル（しまづくり・へやの いろ・きせかえ・マイデザイン・しゃしん）
import * as G from './garden.js?v=33';
import { AVS } from './rules.js?v=55';
import { drawHold, kiteAt } from './hold-art.js?v=25';
import { FIT, FIT_BACK } from './town-wear.js?v=6';
import * as Sg from './song.js?v=26';
import { coinHTML } from './coin.js?v=31';
import { PRESETS, designOf, drawHat, gardenIcon, paintDesign } from './garden-art.js?v=33';

const LINE = new Set(['fence', 'hedge', 'wall', 'garland', ...Object.keys(G.FLOWERS)]); // なぞって ならべられる
const FUN = (k) => G.PAVE[k].spa || G.PAVE[k].note || G.PAVE[k].ice || G.PAVE[k].race;
const TABS = {
  path: ['みち', () => Object.keys(G.PAVE).filter((k) => !FUN(k))],
  spa: ['おんせん', () => Object.keys(G.PAVE).filter((k) => G.PAVE[k].spa)],
  fun: ['あそぶ ゆか', () => Object.keys(G.PAVE).filter((k) => FUN(k) && !G.PAVE[k].spa)],
  flower: ['はな', (me) => [...Object.keys(G.FLOWERS).flatMap((k) => [0, 1, 2].map((c) => k + ':' + c)), ...Object.keys(me.yard || {}).sort()]],
  deco: ['かざり', () => Object.keys(G.DECOR).filter((k) => !G.DECOR[k].glow && !G.DECOR[k].big)],
  big: ['おおきい', () => Object.keys(G.DECOR).filter((k) => G.DECOR[k].big && !G.DECOR[k].glow)],
  glow: ['あかり', () => Object.keys(G.DECOR).filter((k) => G.DECOR[k].glow)],
  my: ['マイデザイン', () => [...Array(8).keys()].map((k) => 'm' + k)],
};
const NOTES = [
  'きょうも いい かぜ。きみの しまの はなが ここまで におってくるよ。', 'うみの むこうで ひるねを しています。あなたも のんびりね。', 'この たねは ばあばの にわの はな。きれいに さきますように。',
  'まんまるの つきを みながら かいています。そちらからも みえますか？', 'さかなに てがみを たのんだら たべられそうに なりました。', 'いつか その しまに あそびに いくね。ベンチを ひとつ あけておいて。',
  'パンを やいたら もくもくに なりました。でも おいしかったよ。', 'きょうは なにも しない ひに しました。さいこうです。', 'はなは おなじ しゅるいを となりに うえると なかよく なるんだって。',
  'なみの おとを きくと よく ねむれるよ。おやすみなさい。', 'この びんは 3どめの たびです。ひろって くれて ありがとう。', 'あたらしい ぼうしを かったよ。きみは どんな いろが すき？',
];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const swatch = (bg, on, go, name) => { const b = el('button', 'sw' + (on ? ' sel' : '')); b.style.background = bg; b.setAttribute('aria-label', name); b.onclick = go; return b; };

export function atelier(W) { // W: main.js から わたす どうぐ（S・me・id・looks など）
  const bar = document.querySelector('#craft'), salon = document.querySelector('#salon'), sheet = salon.querySelector('article');
  let mode = '', tab = 'path', tool = 'put', sel = 'cobble', target = null, stroke = null, queue = null, qT = 0, n = 0, warned = 0, keyWas = '';
  const color = {}, look = () => W.looks.get(W.id) || {};
  const pics = (g) => { for (const c of [g]) { c.style.pointerEvents = 'none'; } return g; };
  const set = (k, v) => { if (W.setLook(k, v)) { W.sound.tone(660, 0.08, 'sine', 0.1, 0, 880); render(true); } };
  // かざりの コード（いろつき・マイデザインつき）
  const codeOf = (k) => { const D = G.DECOR[k]; if (!D || !(D.tint || D.my)) return k; const c = color[k] ?? (D.my && !D.tint ? 'm0' : [0, 3, 5, 7, 2][Object.keys(G.DECOR).indexOf(k) % 5]); return k + ':' + c; };
  const costHTML = (code) => { const q = G.spec(code), me = W.me(); if (q.yard) return '🌱×' + (me.yard?.[code] || 0); return Object.entries(q.cost).map(([k, v]) => `<i class="${(k === 'money' ? me.money : me.bag[k] || 0) < v ? 'low' : ''}">${k === 'money' ? coinHTML : W.item(k)}${v}</i>`).join(' ') || '🌱'; };

  function open(m) { mode = m; target = null; tool = m === 'garden' ? 'put' : ''; if (m === 'room') tab = 'rw'; else if (m === 'garden' && !TABS[tab]) tab = 'path'; bar.hidden = false; document.body.classList.add('craft'); render(true); }
  function close() { flush(); mode = ''; bar.hidden = true; document.body.classList.remove('craft', 'snap'); closeSalon(); W.closed(); }
  function button(text, on, go, cls = '') { const b = el('button', cls + (on ? ' sel' : ''), text); b.onclick = () => { W.sound.pop(); go(); }; return b; }

  // よこに つづきが ある とき、はしに ‹ › を だす
  function rail(r) {
    const box = el('div', 'slider ' + (r.className || r.tagName.toLowerCase()) + 'R'), ar = [-1, 1].map((d) => { const b = el('button', 'more ' + (d < 0 ? 'l' : 'r'), d < 0 ? '‹' : '›'); b.hidden = true; b.setAttribute('aria-label', d < 0 ? 'まえ' : 'つづき'); b.onclick = () => { W.sound.pop(); r.scrollBy({ left: d * r.clientWidth * 0.7, behavior: 'smooth' }); }; return b; });
    const see = () => { ar[0].hidden = r.scrollLeft < 6; ar[1].hidden = r.scrollLeft > r.scrollWidth - r.clientWidth - 6; };
    r.addEventListener('scroll', see, { passive: true }); new ResizeObserver(see).observe(r); box.append(r, ...ar); return box;
  }
  function render(force) {
    if (!mode || mode === 'photo') return;
    const me = W.me(), key = [mode, tab, tool, sel, JSON.stringify(color), target?.join(), me.money, JSON.stringify(me.bag), JSON.stringify(me.yard)].join('|');
    if (!force && key === keyWas) return;
    keyWas = key;
    const old = bar.querySelector('.items'), at = old?.dataset.tab === tab ? old.scrollLeft : 0, oldNav = bar.querySelector('nav')?.scrollLeft || 0;
    bar.textContent = '';
    const nav = el('nav'), items = el('div', 'items'), opts = el('div', 'opts'); items.dataset.tab = tab;
    if (mode === 'garden') {
      nav.append(button('🚶', tool === 'walk', () => { tool = tool === 'walk' ? 'put' : 'walk'; render(true); }, 'tool'), button('🧽', tool === 'lift', () => { tool = tool === 'lift' ? 'put' : 'lift'; W.notice(tool === 'lift' ? '🧽 なぞって しまう（ざいりょうは もどるよ）' : '🎨 なぞって おこう'); render(true); }, 'tool'));
      for (const k in TABS) nav.append(button(TABS[k][0], tab === k && (tool === 'put' || tool === 'grass'), () => { tab = k; tool = 'put'; sel = TABS[k][1](me)[0]; render(true); }));
      if (tab === 'path') { // くさちに もどす（はたけ・じぶんの みち）
        const b = el('button', 'it' + (tool === 'grass' ? ' sel' : '')), c = el('canvas'), q = c.getContext('2d'); c.width = c.height = 96; q.fillStyle = '#8fce5c'; q.beginPath(); q.roundRect(6, 6, 84, 84, 16); q.fill(); q.strokeStyle = '#4a9a34'; q.lineWidth = 6; q.lineCap = 'round';
        for (const [x, y] of [[30, 44], [62, 36], [48, 74]]) for (const d of [-9, 0, 9]) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + d, y - 16 + Math.abs(d) * 0.4); q.stroke(); }
        b.append(c, el('small', '', 'もどす')); b.setAttribute('aria-label', 'くさちに もどす'); b.onclick = () => { W.sound.pop(); tool = 'grass'; W.notice('🌱 なぞると くさちに もどるよ（はたけ・じぶんの みち）'); render(true); }; items.append(b);
      }
      for (const k of TABS[tab][1](me)) {
        const code = tab === 'my' ? k : codeOf(k), b = el('button', 'it' + (sel === k && tool === 'put' ? ' sel' : '') + (G.affords(me, code) ? '' : ' no'));
        b.append(pics(gardenIcon(code, look()))); b.append(el('small', '', costHTML(code))); b.setAttribute('aria-label', name(k));
        b.onclick = () => { W.sound.pop(); if (tab === 'my' && sel === k && tool === 'put') return editor(+k[1]); sel = k; tool = 'put'; if (G.PAVE[k]?.note) Sg.note(W.sound, G.PAVE[k].note, +(W.S().song?.[16] || 0)); W.notice(name(k) + (tab === 'my' ? '　もういちど おすと かけるよ' : '')); render(true); };
        items.append(b);
      }
      const D = G.DECOR[sel];
      if (tool === 'put' && D && (D.tint || D.my)) {
        const cur = codeOf(sel).split(':')[1];
        if (D.tint) G.TINTS.forEach((c, k) => opts.append(swatch(c, cur === String(k), () => { color[sel] = k; render(true); }, 'いろ' + (k + 1))));
        if (D.my) for (let k = 0; k < 8; k++) opts.append(designSwatch(k, cur === 'm' + k, () => { color[sel] = 'm' + k; render(true); }));
      }
    } else if (mode === 'room') {
      for (const [k, t] of [['rw', 'かべ'], ['rf', 'ゆか'], ['fur', 'かぐ']]) nav.append(button(t, tab === k, () => { tab = k; if (k !== 'fur') target = null; else W.notice('いろを かえたい かぐを タップ'); render(true); }));
      if (tab === 'fur') {
        const f = target && W.fur(target); if (!f) { target = null; items.append(el('p', '', 'かぐを タップしてね')); } else {
          const [k, x, y, c = null, m = 0] = f, style = (c2, m2) => { if (W.act({ a: 'style', i: W.inside(), x, y, c: c2, m: m2 }).ok) W.sound.tone(660, 0.08, 'sine', 0.1, 0, 880); render(true); };
          items.append(button('もと', c === null, () => style(null, m), 'txt'), ...G.TINTS.map((q, j) => swatch(q, c === j, () => style(j, m), 'いろ' + (j + 1))));
          if (W.items[k].my) for (let j = 0; j < 8; j++) items.append(designSwatch(j, c === 'm' + j, () => style('m' + j, m)));
          opts.append(button('⇄ むき', false, () => style(c, m ? 0 : 1), 'txt'), button('📦 しまう', false, () => { if (W.act({ a: 'take', i: W.inside(), x, y }).ok) { target = null; W.sound.pop(); } render(true); }, 'txt'));
        }
      } else {
        const cur = look()[tab] ?? null;
        items.append(button('もと', cur === null, () => set(tab, null), 'txt'), ...G.ROOFS.map((q, j) => swatch(q, cur === j, () => set(tab, j), 'いろ' + (j + 1))));
        for (let j = 0; j < 8; j++) items.append(designSwatch(j, cur === 'm' + j, () => set(tab, 'm' + j)));
      }
    } else nav.append(el('span', '', '🎨'));
    nav.append(button('👕', false, wardrobe, 'tool'), button('🖍️', false, () => editor(0), 'tool'), button('🎵', false, () => songs(), 'tool'), button('📷', false, photo, 'tool'), button('×', false, close, 'tool x'));
    bar.append(rail(nav)); if (opts.childNodes.length) bar.append(rail(opts)); if (items.childNodes.length) bar.append(rail(items));
    items.scrollLeft = at; nav.scrollLeft = oldNav; document.body.style.setProperty('--ch', bar.offsetHeight + 'px');
  }
  const name = (k) => { if (/^m\d$/.test(k)) return 'マイデザイン ' + (+k[1] + 1); const [a, c] = k.split(':'); return G.FLOWERS[a] ? G.PETAL_NAMES[+c] + 'の ' + G.FLOWERS[a] : (G.PAVE[k] || G.DECOR[k]).name; };
  function designSwatch(k, on, go) { const b = swatch('#fff', on, go, 'マイデザイン ' + (k + 1)), c = document.createElement('canvas'); c.width = c.height = 48; paintDesign(c.getContext('2d'), designOf(look(), k), 0, 0, 48, 48); b.append(pics(c)); return b; }

  for (const q of [bar, sheet, document.querySelector('#bag')]) q.addEventListener('wheel', (e) => { // PC の ホイールで よこに おくる
    const r = e.target.closest('nav,.items,.opts,.row,#bag') || e.target.closest('.slider')?.firstChild; if (!r || r.scrollWidth <= r.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; r.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });
  // common.js が ページの touchmove を とめるので、なかだけ とおす
  for (const q of [bar, sheet]) q.addEventListener('touchmove', (e) => { if (e.touches.length === 1 && !e.target.closest('.pixels,.notes')) e.stopPropagation(); }, { passive: true });

  // ---- しまに おく ----
  const paints = () => mode === 'garden' && tool !== 'walk';
  const code = () => (tab === 'my' ? sel : codeOf(sel));
  function warn(r, i) {
    if (!r.why || performance.now() - warned < 1200) return; warned = performance.now(); W.bump();
    const who = (S) => W.avatar((S.garden.d.get(i) || S.garden.p.get(i))?.[1]);
    W.notice(r.why === 'crop' ? '🥕 とりいれて から もどしてね' : r.why === 'short' ? 'ざいりょうが たりないよ' : r.why === 'owner' ? (who(W.S()) || '') + ' ほかの ひとが おいた ものだよ' : r.why === 'max' ? 'もう いっぱい！ すこし しまってね' : 'そこには おけないよ');
  }
  function touch(i) {
    if (stroke.has(i)) return; stroke.add(i);
    const S = W.S(), P = W.wallet(), far = Math.hypot(W.player.x - (i % S.W) - 0.5, W.player.y - Math.floor(i / S.W) - 0.5) > G.GARDEN_REACH - 0.5;
    if (far) return;
    const back = tool === 'grass', lift = back || tool === 'lift', c = back ? '*' : lift ? '' : code(), r = back ? G.grass(S, P, [i]) : lift ? G.lift(S, P, [i]) : G.put(S, P, c, [i]);
    if (!r.done.length) return warn(r, i);
    W.spend(P); W.sound.tone(lift ? 420 : 560 + Math.random() * 120, 0.05, 'triangle', 0.09); W.puff(i, lift);
    if (queue && (queue.c !== c || queue.l.length >= G.STROKE)) flush();
    if (!queue) { queue = { c, l: [] }; qT = performance.now(); }
    queue.l.push(i); render();
  }
  function flush() { if (!queue) return; W.move(); W.send({ t: 'gd', n: ++n, ...(queue.c === '*' ? { a: 'grass' } : queue.c ? { a: 'put', c: queue.c } : { a: 'lift' }), l: queue.l }); queue = null; }
  let lastXY;
  function down(x, y) { stroke = new Set(); lastXY = [x, y]; touch(y * W.S().W + x); }
  function drag(x, y) { // すばやく なぞっても とぎれない
    if (!stroke || (tool === 'put' && !(G.spec(code())?.layer === 'p' || LINE.has(G.kindOf(sel))))) return;
    let [a, b] = lastXY; while (a !== x || b !== y) { if (Math.abs(x - a) >= Math.abs(y - b)) a += Math.sign(x - a); else b += Math.sign(y - b); touch(b * W.S().W + a); } lastXY = [x, y];
  }
  function up() { stroke = null; flush(); }

  // ---- おおきい がめん（きせかえ・マイデザイン・しゃしん・てがみ） ----
  let leave = null;
  function page(title, cls = '') { leave?.(); leave = null; salon.hidden = false; document.querySelector('#tip').hidden = true; sheet.className = cls; sheet.innerHTML = '<header><span></span><button aria-label="とじる">×</button></header>'; sheet.querySelector('span').textContent = title; sheet.querySelector('header button').onclick = closeSalon; sheet.scrollTop = 0; }
  function closeSalon() { leave?.(); leave = null; salon.hidden = true; sheet.textContent = ''; render(true); }
  salon.onpointerdown = (e) => { if (e.target === salon && !sheet.classList.contains('edit')) closeSalon(); };

  // ---- 🎵 うた（しまの うた = みんなで 1つ、げんかんの うた = じぶんの いえ） ----
  let repaint = null;
  function songs(mine = false) {
    page('🎵 ' + (mine ? 'げんかんの うた' : 'しまの うた'), 'song');
    const cur = () => (mine ? look().song || Sg.EMPTY : W.S().song), top = el('div', 'row'), grid = el('div', 'notes'), foot = el('div', 'row'), cells = [];
    top.append(button('🏝️ しま', !mine, () => songs(false), 'txt'), button('🏠 げんかん', mine, () => songs(true), 'txt'));
    const put = (i, v) => { const s = Sg.setNote(cur(), i, v); if (!s || s === cur()) return; if (mine) W.setLook('song', s); else if (W.online()) { W.S().song = s; W.send({ t: 'song', i, v }); } else W.bump(); paint(); };
    for (let c = 0; c < Sg.SONG_LEN; c++) { const col = el('div', 'col'); for (let v = Sg.PITCH; v; v--) { const b = el('i'); b.dataset.c = c; b.dataset.v = v; b.style.setProperty('--c', `hsl(${(v - 1) * 42} 80% 62%)`); col.append(b); cells.push(b); } grid.append(col); }
    const voice = Sg.VOICES.map(([e, t], k) => { const b = button(e, false, () => { put(Sg.SONG_LEN, k); Sg.note(W.sound, 5, k); }, 'txt'); b.setAttribute('aria-label', t); return b; });
    const play = button('▶ きく', false, () => { if (play.classList.contains('sel')) { Sg.stopSong(); beat(-1); return play.classList.remove('sel'); } play.classList.add('sel'); Sg.playSong(W.sound, cur, { step: beat, end: () => play.classList.remove('sel') }); }, 'txt');
    const last = mine ? button('けす', false, () => { W.setLook('song', null); paint(); }, 'txt') : button('🎵 みんなに', false, () => W.send({ t: 'song', play: 1 }), 'txt');
    foot.append(play, last, ...voice); sheet.append(el('p', '', mine ? 'だれかが いえに はいると なるよ' : 'みんなで つくる うた。あさに なるよ'), top, grid, foot);
    function beat(k) { [...grid.children].forEach((q, j) => q.classList.toggle('now', j === k)); }
    let held = null; // なぞっている れつ。はなすか となりへ うつると おくる
    function paint() { const s = cur(); for (const b of cells) b.classList.toggle('on', (held?.c === +b.dataset.c ? held.v : +s[b.dataset.c]) === +b.dataset.v); voice.forEach((b, k) => b.classList.toggle('sel', +s[Sg.SONG_LEN] === k)); }
    const at = (e) => { const b = document.elementFromPoint(e.clientX, e.clientY); return b?.dataset?.v && grid.contains(b) ? [+b.dataset.c, +b.dataset.v] : null; };
    const done = () => { if (held) { const q = held; held = null; put(q.c, q.v); paint(); } }, hold = (c, v) => { if (held && held.c !== c) done(); if (held?.v === v) return; held = { c, v }; if (v) Sg.note(W.sound, v, +cur()[Sg.SONG_LEN]); paint(); };
    let down = false; grid.onpointerdown = (e) => { const q = at(e); if (!q) return; e.preventDefault(); down = true; hold(q[0], +cur()[q[0]] === q[1] ? 0 : q[1]); };
    const move = (e) => { if (!down) return; const q = at(e); if (q && !(held && held.v === 0 && held.c === q[0])) hold(...q); }, up = () => { down = false; done(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    repaint = paint; leave = () => { up(); Sg.stopSong(); repaint = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; paint();
  }
  function song(m) { // サーバーから
    if (m.why) return W.notice('🎵 すこし まってね'); const S = W.S();
    if (m.play) { if (m.by !== W.id) W.notice('🎵 ' + (W.avatar(m.by) || '') + ' が しまの うたを ながしたよ'); return Sg.playSong(W.sound, () => S.song); }
    S.song = Sg.setNote(S.song, m.i, m.v) || S.song; repaint?.();
  }
  const chime = (id, wait = 300) => { const s = W.looks.get(id)?.song; if (!Sg.silent(s) && salon.hidden) Sg.playSong(W.sound, () => s, { vol: 0.8, wait }); };
  const morning = () => { const S = W.S(); if (!Sg.silent(S.song) && salon.hidden) Sg.playSong(W.sound, () => S.song, { vol: 0.8, wait: 900 }); };

  function wardrobe() {
    page('👕 きせかえ', 'dress');
    const view = el('canvas', 'dressView'); view.width = 640; view.height = 300; sheet.append(view);
    const sec = (title, key, list, paint, my) => {
      const h = el('b', '', title), row = el('div', 'row');
      list.forEach((q, j) => { const v = key === 'hat' || key === 'hold' || key === 'fit' ? q : j, b = paint(q, (look()[key] ?? null) === v, () => { set(key, v); wardrobe2(); }); b.dataset.k = key + v; row.append(b); });
      if (my) for (let k = 0; k < 8; k++) row.append(designSwatch(k, look()[key] === 'm' + k, () => { set(key, 'm' + k); wardrobe2(); }));
      sheet.append(h, rail(row));
    };
    const wardrobe2 = () => { const at = sheet.scrollTop, rows = [...sheet.querySelectorAll('.row')].map((r) => r.scrollLeft); wardrobe(); sheet.scrollTop = at; [...sheet.querySelectorAll('.row')].forEach((r, k) => { r.scrollLeft = rows[k]; }); };
    { const h = el('b', '', 'かお'), row = el('div', 'row'); for (const v of AVS) { const b = swatch('#fffdf6', W.myAv() === v, () => { W.setAv(v); wardrobe2(); }, 'かお ' + v), c = document.createElement('canvas'); b.classList.add('hat'); b.dataset.k = 'av' + v; c.width = c.height = 96; W.drawEmoji(c.getContext('2d'), v, 48, 50, 68); b.append(pics(c)); row.append(b); } sheet.append(h, rail(row)); }
    const plain = (c, on, go) => swatch(c, on, go, c);
    sec('ふく', 'cl', G.ROOFS, plain, 1);
    { const mine = W.me().wd || [], own = mine.filter((k) => G.FITS[k]); if (own.length) sec('おでかけの ふく', 'fit', ['none', ...own], (k, on, go) => { const b = swatch('#fffdf6', on || (k === 'none' && !look().fit), go, k === 'none' ? 'なし' : G.FITS[k][0]), c = document.createElement('canvas'), g = c.getContext('2d'); b.classList.add('hat'); c.width = c.height = 96; g.scale(2, 2); g.translate(24, 24); if (k === 'none') { g.font = '700 13px system-ui'; g.textAlign = 'center'; g.fillStyle = '#8a6a45'; g.fillText('なし', 0, 5); } else { g.scale(1.25, 1.25); FIT_BACK[k]?.(g, 0); FIT[k](g, 0); } b.append(pics(c)); return b; }); }
    sec('ぼうし', 'hat', [...Object.keys(G.HATS), ...(W.me().wd || []).filter((k) => G.NEW_HATS[k])], (k, on, go) => { const b = swatch('#fffdf6', on || (k === 'none' && !look().hat), go, G.HATS[k] || G.NEW_HATS[k][0]); b.classList.add('hat'); const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(2, 2); g.translate(24, 38); if (k === 'none') { g.font = '700 13px system-ui'; g.textAlign = 'center'; g.fillStyle = '#8a6a45'; g.fillText('なし', 0, -9); } else drawHat(g, k, W.color(W.id)); b.append(pics(c)); return b; });
    sec('てに もつもの', 'hold', Object.keys(G.HOLDS), (k, on, go) => { const b = swatch('#cfeaf5', on || (k === 'none' && !look().hold), go, G.HOLDS[k]); b.classList.add('hat'); const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.scale(2, 2); if (k === 'none') { g.font = '700 13px system-ui'; g.textAlign = 'center'; g.fillStyle = '#6a5a45'; g.fillText('なし', 24, 28); } else if (k === 'kite') kiteAt(g, 24, 20, 0.62, 0, (q, n) => paintDesign(q, designOf(look(), 0), 0, 0, n, n)); else { const [x, y, z] = { balloon: [8, 74, 0.78], umbrella: [17, 66, 0.72], lantern: [2, 54, 1], pinwheel: [5, 66, 1], bubble: [-4, 56, 1.15], sparkler: [-6, 52, 1], guitar: [18, 52, 1.35], trumpet: [0, 60, 1.25], drum: [24, 46, 1.35], bell: [3, 58, 1.2] }[k]; g.translate(x, y); g.scale(z, z); drawHold(g, k, { c: W.color(W.id) }); } b.append(pics(c)); return b; });
    sec('やね', 'roof', G.ROOFS, plain, 1); sec('いえの かべ', 'wall', G.WALLS, plain); sec('ドア', 'door', G.DOORS, plain);
    let on = true; leave = () => { on = false; };
    const tick = (t) => { if (!on || !view.isConnected) return; const g = view.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#a9dcf2'; g.fillRect(0, 0, 640, 300); g.fillStyle = '#8fd468'; g.fillRect(0, 214, 640, 86); W.model(g, t); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  // マイデザイン: 16×16 の おえかき
  function editor(slot, from) {
    let px = [...(from || designOf(look(), slot))], pen = 4, fill = false, mirror = false, back = [], dirty = false;
    const save = () => { if (dirty) { W.setLook('d' + slot, px.join('')); dirty = false; } };
    page('🖍️ マイデザイン', 'edit'); leave = () => { save(); removeEventListener('pointerup', stop); };
    const slots = el('div', 'row slots'), cv = el('canvas', 'pixels'), pal = el('div', 'pal'), tools = el('div', 'tools'), side = el('div', 'side');
    cv.width = cv.height = 512; const g = cv.getContext('2d');
    const draw = () => { paintDesign(g, px.join(''), 0, 0, 512, 512); g.strokeStyle = 'rgba(80,60,40,.16)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= 16; k++) { g.moveTo(k * 32, 0); g.lineTo(k * 32, 512); g.moveTo(0, k * 32); g.lineTo(512, k * 32); } g.stroke(); if (mirror) { g.strokeStyle = '#ff6b8a'; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke(); g.setLineDash([]); } };
    const slotsUi = () => { slots.textContent = ''; for (let k = 0; k < 8; k++) { const b = designSwatch(k, k === slot, () => { save(); editor(k); }); slots.append(b); } };
    const dot = (x, y) => { for (const a of mirror ? [x, 15 - x] : [x]) px[y * 16 + a] = pen.toString(16); };
    const flood = (x, y) => { const was = px[y * 16 + x], c = pen.toString(16); if (was === c) return; const q = [[x, y]]; while (q.length) { const [a, b] = q.pop(); if (a < 0 || b < 0 || a > 15 || b > 15 || px[b * 16 + a] !== was) continue; px[b * 16 + a] = c; q.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } };
    let at = null;
    const cell = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(15, Math.floor((e.clientX - r.left) / r.width * 16))), Math.max(0, Math.min(15, Math.floor((e.clientY - r.top) / r.height * 16)))]; };
    const keep = () => { back.push(px.slice()); if (back.length > 40) back.shift(); dirty = true; };
    cv.onpointerdown = (e) => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); keep(); at = cell(e); if (fill) { flood(...at); at = null; } else dot(...at); draw(); };
    cv.onpointermove = (e) => { if (!at) return; const to = cell(e), d = Math.max(Math.abs(to[0] - at[0]), Math.abs(to[1] - at[1])); for (let k = 1; k <= d; k++) dot(Math.round(at[0] + (to[0] - at[0]) * k / d), Math.round(at[1] + (to[1] - at[1]) * k / d)); at = to; if (d) draw(); };
    const stop = () => { if (at) W.sound.pop(); at = null; }; addEventListener('pointerup', stop);
    const palUi = () => { pal.textContent = ''; G.DESIGN_COLORS.forEach((c, k) => pal.append(swatch(c, k === pen, () => { pen = k; palUi(); }, 'いろ' + (k + 1)))); };
    const toolsUi = () => { tools.textContent = ''; tools.append(
      button('✏️', !fill, () => { fill = false; toolsUi(); }), button('ぬる', fill, () => { fill = true; toolsUi(); }), button('⇄', mirror, () => { mirror = !mirror; toolsUi(); draw(); }),
      button('↩️', false, () => { if (back.length) { px = back.pop(); dirty = true; draw(); } }), button('みほん', false, () => { keep(); px = [...PRESETS[Math.floor(Math.random() * 8)]]; draw(); }), button('けす', false, () => { keep(); px = Array(256).fill('0'); draw(); }),
      button('💌 おくる', false, () => { if (from) dirty = true; const d = px.join(''); save(); address(d); }),
      button('できた！', false, () => { if (from) dirty = true; save(); W.sound.chime(); closeSalon(); W.notice('🎨 みち・ふく・やね・へやに つかえるよ'); }, 'ok')); };
    slotsUi(); palUi(); toolsUi(); draw(); side.append(pal, tools); const work = el('div', 'work'); work.append(cv, side); sheet.append(slots, work);
  }

  // しゃしん
  function photo() {
    flush(); mode = 'photo'; bar.textContent = ''; bar.hidden = true; document.body.classList.add('snap'); W.photo(true);
    const box = document.querySelector('#shutter'); box.hidden = false;
    const end = () => { box.hidden = true; W.photo(false); document.body.classList.remove('snap'); close(); };
    box.querySelector('.no').onclick = end;
    box.querySelector('.go').onclick = () => { W.sound.noise(0.09, 0.2, 5000); const shot = W.snap(); end(); album(shot); };
  }
  function album(cv) { // cv: 900×900
    const c = document.createElement('canvas'); c.width = 980; c.height = 1130; const g = c.getContext('2d');
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 980, 1130); g.drawImage(cv, 40, 40, 900, 900); g.fillStyle = '#6b4a2c'; g.font = '800 52px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('しまぐらし', 490, 1000);
    const d = new Date(); g.font = '700 34px system-ui, sans-serif'; g.fillStyle = '#a5835c'; g.fillText(d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate(), 490, 1068);
    page('📷 しゃしん', 'photo'); const img = el('img'); img.src = c.toDataURL('image/jpeg', 0.9); img.alt = 'しゃしん'; sheet.append(img);
    const foot = el('footer');
    foot.append(button('ほぞん', false, () => c.toBlob(async (b) => {
      const f = new File([b], 'shima.jpg', { type: 'image/jpeg' });
      try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
      const a = el('a'); a.href = URL.createObjectURL(b); a.download = 'shima.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    }, 'image/jpeg', 0.9), 'ok'), button('🖍️ マイデザインに する', false, () => { const free = [...Array(8).keys()].find((k) => !look()['d' + k]); editor(free ?? 7, pixelate(cv)); }));
    sheet.append(foot, el('small', '', 'しゃしんを ながおししても ほぞんできるよ'));
  }
  function pixelate(cv) { // しゃしん → 16×16・16しょく
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 250, 220, 400, 400, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data, P = G.DESIGN_COLORS.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))); let s = '';
    for (let i = 0; i < 1024; i += 4) { let b = 0, m = 1e9; P.forEach(([r, gg, bb], k) => { const q = (r - d[i]) ** 2 * 0.3 + (gg - d[i + 1]) ** 2 * 0.59 + (bb - d[i + 2]) ** 2 * 0.11; if (q < m) { m = q; b = k; } }); s += b.toString(16); }
    return s;
  }
  // 💌 えはがき（かいた えを かぞくに おくる。よむのは あとでも よい）
  function address(d) {
    page('💌 だれに おくる？', 'letter'); const c = el('canvas', 'card'); c.width = c.height = 256; paintDesign(c.getContext('2d'), d, 0, 0, 256, 256); sheet.append(c);
    const row = el('div', 'row folk'), all = W.folk();
    for (const [id, av] of all) { const b = button(av, false, () => { W.send({ t: 'post', to: id, d }); closeSalon(); }); b.style.background = W.color(id); row.append(b); }
    sheet.append(all.length ? row : el('p', '', 'まだ だれも いないよ。かぞくが しまに きたら おくれるよ'));
  }
  function mail() {
    const l = W.letters()[0]; if (!l) return closeSalon();
    page('💌 ' + l.av + ' から', 'letter'); const c = el('canvas', 'card'); c.width = c.height = 256; paintDesign(c.getContext('2d'), l.d, 0, 0, 256, 256); sheet.append(c);
    const foot = el('footer'), rest = W.letters().length - 1, free = () => [...Array(8).keys()].find((k) => !look()['d' + k]) ?? 7;
    foot.append(button('🖍️ マイデザインに する', false, () => { W.drop(l.n); editor(free(), l.d); }), button('おへんじ', false, () => { W.drop(l.n); editor(free()); }), button(rest ? 'つぎ' : 'よんだよ', false, () => { W.drop(l.n); mail(); }, 'ok'));
    sheet.append(foot);
  }
  function letter(code, note) {
    page('🍾 びんの てがみ', 'letter'); sheet.append(el('p', '', NOTES[note] || NOTES[0])); const c = gardenIcon(code, look()); sheet.append(c, el('b', '', name(code) + 'の なえを もらった！'));
    sheet.append(button('ありがとう', false, closeSalon, 'ok')); W.sound.chime();
  }
  return {
    get mode() { return mode; }, get paints() { return paints(); }, get tab() { return tab; }, get target() { return target; }, open, close, render, songs, song, chime, morning, down, drag, up, letter, mail, name,
    tick(t) { if (queue && t - qT > 220) flush(); },
    pick(x, y) { target = [x, y]; tab = 'fur'; W.sound.pop(); render(true); },
    reset() { queue = null; stroke = null; }, // つなぎなおした とき
    hideAll() { if (mode === 'photo') { document.querySelector('#shutter').hidden = true; W.photo(false); } if (mode) { queue = null; close(); } else if (!salon.hidden) closeSalon(); },
    ghost: () => (paints() && stroke ? stroke : null), color,
  };
}
