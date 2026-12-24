// しまぐらし の がめん。しまの ほんとうの ようすは サーバー（worker-shima）が もつ。
// ・ここは 「サーバーから きた しま（auth）」に、まだ こたえが きて いない じぶんの しごと（pending）を かさねて みせる（view）
// ・あるくのは じぶんの がめんで うごかし、いちを ときどき おくる
import { ballAt, ballOf, KICK_GAP, kickBall, rollOf, SEEK_MS } from './mates.js?v=30';
import {meals} from './meals.js?v=43';
import * as R from './rules.js?v=55';
import { voyage } from './voyage.js?v=62';
import { coinHTML, coinReady, moneyText, drawCoin } from './coin.js?v=31';
import * as A from './art.js?v=39';
import { drawForage, isArt, watchText } from './forage-art.js?v=33';
import * as Dw from './draw.js?v=11';
import { drawDino } from './mate-art.js?v=30';
// きのこ・むしは 文字でなく えで かく
const drawEmoji = (c, e, x, y, s) => (isArt(e) ? drawForage(c, e, x, y, s * 1.2) : e === '🦖' || e === '🦕' ? drawDino(c, e, x, y, s) : globalThis.drawEmoji(c, e, x, y, s));
watchText();

import * as Gd from './garden.js?v=33';
import { BEAT_MS, playBeat } from './song.js?v=26';
import { SIT, decorLights, designOf, designPic, drawDecor, drawHat, drawPaves, drawSteam, mainColor, paintDecor, paintDesign, shell, stalePaves } from './garden-art.js?v=33';
import { blow, drawBubbles, drawHold, drawKite, popBubble } from './hold-art.js?v=25';
import { confetti, drawNotes, drawPlay, drawRace, glide, paveAt, racing, secs, tread } from './play-art.js?v=26';
import { atelier } from './atelier.js?v=33';
import {plaza,drawBench} from './plaza.js?v=33';
import { lifeView } from './life-ui.js?v=31';
import * as Lf from './life.js?v=31';
import { mateView } from './mate-ui.js?v=30';
import { FIT, FIT_BACK } from './town-wear.js?v=6';
import { townView } from './town-ui.js?v=8';
import { guide as makeGuide } from './guide.js?v=29';
import { drawAir, drawFall, drawPiles, grass as grassCols, kick, litter, tinted, treeCols, turn } from './turn-art.js?v=28';
import { cap, cold, drawSky, drawSteps, roofSnow } from './season-art.js?v=31';
const cv = document.getElementById('cv'); let ctx = cv.getContext('2d');
const T = 48; // 1ます の おおきさ（せかいの ます）
const TAU = Math.PI * 2;
const ZMIN = 0.5, ZMAX = 1.6; // みぎしたの むしめがね・ホイールで かえる（PC でも ひろく みられる）
let zoomMul = Math.max(ZMIN, Math.min(ZMAX, +localStorage.getItem('shima-zoom') || 1)), zTo = zoomMul;
let dpr = fitCanvas(cv, ctx), SW = innerWidth, SH = innerHeight, Z = 1;
// ながい ほうに 21ます・みじかい ほうに 13ます（スマホの たても よこも おなじ おおきさ）× むしめがね
const calcZ = () => { Z = Math.max(Math.max(SW, SH) / 21, Math.min(SW, SH) / 13) / T * zoomMul; };
const layout = () => { dpr = fitCanvas(cv, ctx); SW = innerWidth; SH = innerHeight; calcZ(); };
layout(); addEventListener('resize', layout);

// ---- じぶん ----
const store = (k, make) => { try { let v = localStorage.getItem(k); if (!v) { v = make(); localStorage.setItem(k, v); } return v; } catch (e) { return make(); } };
const devId = store('shima-id', () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); });
let myAv = store('shima-av', () => { const a = new Uint8Array(1); crypto.getRandomValues(a); return R.AVS[a[0] % R.AVS0]; }); // へやでは Math.random が そろうので crypto
const room = (() => { try { const r = (localStorage.getItem('iroiro-room') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 30); if (r) return r; } catch (e) {} return 'solo-' + devId; })();
const COL = ['#ff6b6b', '#4d96ff', '#ffc93c', '#6bcb77', '#b388eb', '#ff9f45'];
const LOOKS = new Map(), lookOf = (id) => LOOKS.get(id); // id → ふく・ぼうし・いえの いろ・マイデザイン
const colOf = (id) => { const L = LOOKS.get(id), c = L?.cl; return c === undefined ? COL[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length] : typeof c === 'number' ? Gd.ROOFS[c] : mainColor(designOf(L, +c[1])); };
const myPic = (id, v) => (typeof v === 'string' ? designOf(LOOKS.get(id), +v[1]) : null);

// ---- サーバー ----
const wsUrl = (() => {
  const q = new URLSearchParams(location.search).get('shws'); if (q) return q.replace(/\/$/, '') + '/island/' + room;
  const h = location.hostname;
  if (/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)$/.test(h)) return `ws://${h}:8788/island/${room}`;
  return `wss://iroiro-shima.teruto-to01.workers.dev/island/${room}`;
})();

let S = null, V = null; // auth（サーバーの しま）/ view（さきよみ こみ）
let me = null, Vme = null; // じぶんの おかね・かばん・おなか
let pending = [], seq = 0, epoch = 0, ver = 0, ws = null, online = false, retry = 0, tOff = 0;
const others = new Map(); // id → { av, buf: [[t, x, y]], x, y, in }
const avOf = new Map(); // いえの もちぬし → どうぶつ（いえの はた）
function setHouse([i, own, f, av, wp, fl, active=[], lv=0]) { if(P.inside===i){syncLights(active);if(IP.pose&&!f.some(([,x,y])=>x===IP.pose.a&&y===IP.pose.b))IP.pose=null;} S.house.set(i, { own, f, active, lv, wp: wp || undefined, fl: fl || undefined }); if (av) avOf.set(own, av); }
const now = () => Date.now() + tOff; // サーバーの とけいに あわせる

let reconnectTimer, probeTimer, deadline, superseded = false;
function stopProbe() {
  clearTimeout(probeTimer);
  clearTimeout(deadline);
}
function disconnect(socket, code) {
  if (socket !== ws) return;
  ws = null;
  stopProbe();
  if (socket.readyState < 2) socket.close();
  stars?.offline();online=false;pending=[];project.hidden=true;trip.cancel();life.sea.close();town.close(true);dino?.close(true);resetPlan();P.task=null;P.path=[];IP.path=[];IP.job=null;
  resetInput();foodMenu.close();craft.hideAll();
  if(S)rebuild();
  if (code === 4000) {
    superseded = true;
    notice('べつの がめんで あそんでいるよ');
    return;
  }
  if(!document.hidden) reconnectTimer=setTimeout(connect,Math.min(5000,600*2**retry++));
}
function probe() {
  stopProbe();
  const socket=ws;
  if(!socket||document.hidden)return;
  if(online)send({t:'ping'});
  deadline=setTimeout(()=>disconnect(socket),online?6500:12000);
}
function connect() {
  clearTimeout(reconnectTimer);
  if (ws || superseded || document.hidden) return;
  const socket = ws = new WebSocket(wsUrl);
  online=false;
  probe();
  socket.onopen = () => {
    if(socket===ws)send({ t: 'hi', id: devId, av: myAv, epoch, v: ver, gv: gver });
  };
  socket.onmessage = (e) => {
    if(socket!==ws)return;
    let m; try { m = JSON.parse(e.data); } catch (err) { return; }
    if(m.t==='w'||m.t==='pong'){
      retry=0;
      stopProbe();
      if(!document.hidden)probeTimer=setTimeout(probe,15000);
    }
    if(m.t!=='pong')onMsg(m); if(m.t==='w'||m.t==='pj'||m.t==='pl'||m.t==='av')faces();
  };
  socket.onclose = e => disconnect(socket,e.code);
}
function resumeConnection(){
  if(document.hidden)return;
  if(!ws)connect();
  else probe();
}
document.addEventListener('visibilitychange',()=>{
  resetInput();
  if(document.hidden)stopProbe();
  else resumeConnection();
});
addEventListener('pageshow',e=>{if(e.persisted)resumeConnection()});
addEventListener('online',resumeConnection);
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function onMsg(m) {
  if (m.t === 'astra') return stars?.message(m);
  if (m.t === 'w') {
    tOff = m.now - Date.now(); epoch = m.epoch; ver = m.v; online = true;
    const kept = S?.garden;
    if (m.full) {
      const f = m.full, un = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
      S = R.newState({ W: f.W, H: f.H, seed: f.seed, g: un(f.g), o: un(f.o) }, m.fast);
      for (const d of f.d) R.setTile(S, d);
    } else for (const d of m.d) R.setTile(S, d);
    S.stock = m.stock || {};
    S.snow = m.snow; S.aqua = m.aqua; S.stalls = new Map(); Lf.setStalls(S); for (const [id, st] of m.stalls || []) Lf.setStalls(S, id, st); at.clear(); for (const [id, w] of m.at || []) at.set(id, w);
    S.garden = kept || Gd.newGarden();
    if (m.garden) { const q = m.garden, un = (a) => new Map(a.map(([i, c, o, w]) => [i, w ? [c, q.own[o], w] : [c, q.own[o]]])); S.garden = { p: un(q.p), d: un(q.d), seen: q.seen }; gver = q.v; }
    mail = m.mail || []; for (const [id, av] of m.folk || []) avOf.set(id, av);
    LOOKS.clear(); for (const id in m.looks) LOOKS.set(id, m.looks[id]);
    S.song = m.song; mate.load(m); craft.reset(); stalePaves(S);
    S.day = m.day; S.sold = m.sold; me = m.me; avOf.set(devId, myAv);
    S.house = new Map(); for (const h of m.houses) setHouse(h);
    if (P.inside >= 0 && !S.house.has(P.inside)) P.inside = -1;
    if (!P.ready || Math.hypot(P.x - m.me.x, P.y - m.me.y) > 3) { P.x = m.me.x; P.y = m.me.y; P.path = []; }
    P.ready = true; others.clear(); for (const o of m.others) { others.set(o.id, { av: o.av, buf: [[performance.now(), o.x, o.y]], x: o.x, y: o.y, in: o.in }); avOf.set(o.id, o.av); }
    bench=m.bench; seated=null; IP.pose=null;
    sendMv(); if(P.inside>=0)sendPose();
    announceBench();trip.welcome(m.coast);
    pending = []; rebuild(); bagUi(); if (guide.step === null) guide.start(); stars?.resume(); town.resume(); dino?.resume(); newTown(); return;
  }
  if (!S) return;
  if (m.t === 'ball') { const b = S.ball, n = m.ball; if (b && n && n.by === devId && b.by === devId && b.x === n.x && b.y === n.y && b.a === n.a) return; S.ball = n; // じぶんの けりは もう うごいて いる
    if (m.ball && m.ball.by !== devId) kickSnd(m.ball); return; }
  if (['tr', 'pet', 'folk', 'leaf', 'melon', 'hid', 'seek', 'ball', 'diary'].includes(m.t)) { if (m.me) { me = { ...me, ...m.me }; rebuild(); } if (mate.message(m) === 'rebuild') rebuild(); return; }
  if (m.t === 'town' || m.t === 'tw') { if (m.me) { me = { ...me, ...m.me }; rebuild(); } return town.message(m); }
  if (m.t === 'dino' || m.t === 'dw') { if (m.me) { me = { ...me, ...m.me }; rebuild(); } return dino?.message(m); }
  if (m.t === 'at') { town.message(m); dino?.message(m); }
  if (['snow', 'mk', 'at', 'sea', 'aq', 'dv'].includes(m.t)) { if (m.me) { me = { ...me, ...m.me }; rebuild(); } const r = life.message(m); if (r === 'rebuild') rebuild(); if (r === 'fame') trip.fame(); return; }
  if (m.t === 'song') return craft.song(m);
  if (m.t === 'gd') { setGarden(m.d); gver = m.v; if (m.seen) S.garden.seen.push(...m.seen); if (m.born) notice(m.bloom ? '🌈 はじめての いろが さいた！　' + craft.name(m.bloom[0]) : '🌷 あたらしい はなが さいたよ'); rebuild(); return; }
  if (m.t === 'gr') { me = { ...me, ...m.me, ...(m.ms && { ms: m.ms }), ...(m.shore && { shore: m.shore }) }; if (m.d) setGarden(m.d); rebuild(); craft.render();
    if (m.got?.code) craft.letter(m.got.code, m.got.note); else if (m.got) { Sfx.tone(980, 0.09, 'sine', 0.13, 0, 1400); notice('🐚 ＋1'); }
    if (m.done === 0 && m.why === 'owner') notice((m.who || '') + ' ほかの ひとが おいた ものだよ'); return; }
  if (m.t === 'av') { avOf.set(m.id, m.av); const o = others.get(m.id); if (o) o.av = m.av; return; }
  if (m.t === 'mail') { if (m.l) { mail.push(m.l); Sfx.chime(); notice('💌 ' + m.l.av + ' から えはがきが きたよ'); bagUi(); } else notice(m.sent ? '💌 ' + m.av + ' に とどいたよ' : m.av + ' の ポストが いっぱい！'); return; }
  if (m.t === 'found') { // 🌳 みつけた！
    const o = others.get(m.id), by = others.get(m.by); waves.set(m.id, { t: performance.now(), k: 3 });
    if (m.id === devId) { Sfx.tone(700, 0.3, 'triangle', 0.14, 0, 300); notice('👀 ' + (by?.av || '') + ' に みつかっちゃった！'); } else if (m.by === devId) { Sfx.chime(); notice('🎉 ' + (o?.av || '') + ' みーつけた！'); }
    return;
  }
  if (m.t === 'look') { LOOKS.set(m.id, { ...LOOKS.get(m.id), ...m.L }); if (/^d\d/.test(Object.keys(m.L)[0])) stalePaves(S); return; }
  if (m.t === 'claim') {
    if (m.me) me = { ...me, ...m.me };
    if (m.ok) Sfx.chime();
    rebuild();
    trip.refreshMissions();
    return;
  }
  if (m.t === 'stock') {
    S.stock = m.stock;
    if (m.me) me = { ...me, ...m.me };
    trip.stockReply(m);
    rebuild();
    return;
  }
  if(m.t==='food'){
    me={...me,...m.me};rebuild();trip.refreshFood();foodMenu.reply(m);if(!m.why)Sfx.pop();return;
  }
  if(m.t==='day'){
    foodMenu.close();
    craft.morning();S.day=m.day;S.sold=m.sold;if(m.ms)me={...me,ms:m.ms};rebuild();trip.refreshMap();trip.refreshMissions();
    { const k = R.dayWeather(S, S.day); notice(k === 'rain' ? '🌧️ きょうは あめ。はたけの みずやりは おやすみ！' : k === 'snow' ? '❄️ ゆきが ふって いるよ。⛄ ゆきだまを ころがそう！' : '☀️ あさだよ！ すなはまと どうくつが あたらしく なったよ'); }
    return;
  }
  if(m.t==='fw'){trip.firework(m);return}
  if(m.t==='coast'){trip.update(m);rebuild();return}
  if(m.t==='cave'){if(m.me){me={...me,...m.me};rebuild()}trip.reply(m);return}
  if(m.t==='shore'){me={...me,...m.me};rebuild();trip.reply(m);return}
  if(m.t==='bench'){bench=m.b;announceBench();if(!project.hidden)showProject();return;}
  if(m.t==='wave'){{const k=R.MOODS[m.k]?m.k:0;waves.set(m.id,{t:performance.now(),k});const o=others.get(m.id),far=m.id===devId||P.inside>=0||!o?0:Math.hypot(o.x-P.x,o.y-P.y);if(k&&far<10&&!(k===4&&playOf(m.id)>=0))moodSnd(k,1-far/13);}return;}
  if(m.t==='stand' && m.h===P.inside){if(m.exit)exitHouse();else {stand();bump();notice('まんせきだよ');}return;}
  if(m.t==='pose'){
    if(m.h!==P.inside)return;
    if(m.id===devId){
      if(m.h<0)seated=m.p?.slot??null;
      else if(IP.pose && m.p?.seat)IP.pose.slot=m.p.slot;
      else if(IP.pose && !m.p?.seat && !S.house.get(P.inside)?.f.some(([,x,y])=>x===IP.pose.a&&y===IP.pose.b))IP.pose=null;
    }else{
      const o=others.get(m.id);
      if(o){o.social=m.p; o.h=m.h; if(!m.p)o.room=null;}
    }
    return;
  }
  if (m.t === 'r') {
    for (const d of m.d) R.setTile(S, d); if (m.v) ver = Math.max(ver, m.v); if (m.sold) S.sold = m.sold; for (const h of m.h || []) setHouse(h);
    me = { ...me, ...m.me }; pending = pending.filter(p => p.n > m.n);
    if (!m.ok) {bump();if(pendingBuild===m.n)notice('そこには たてられないよ');}
    else if(pendingBuild===m.n)built(R.houseOf(S,devId));
    rebuild(); return;
  }
  if (m.t === 'ch') { for (const d of m.d) R.setTile(S, d); ver = m.v; rebuild(); return; }
  if (m.t === 'me') { me = { ...me, ...m.me }; rebuild(); mate.found(); if(!project.hidden)showProject();return; }
  if (m.t === 'sold') { S.sold = m.sold; rebuild(); return; }
  if (m.t === 'h') {
    setHouse(m.h);rebuild();
    if(m.h[0]===P.inside&&!IP.pose&&!roomFree(V.house.get(P.inside),Math.floor(IP.x),Math.floor(IP.y))){nudge();sendPose()}
    return;
  }
  if (m.t === 'pos') { P.x = m.x; P.y = m.y; P.path = []; P.task = null; return; }
  if (m.t === 'ps') { const t = performance.now(); for (const [id, x, y, hin] of m.p) { const o = others.get(id); if (o) { o.buf.push([t, x, y]); if (o.buf.length > 20) o.buf.shift(); if (hin >= 0 && hin === P.inside && o.in !== hin) craft.chime(S.house.get(hin)?.own); o.in = hin; } } return; }
  if (m.t === 'pj') { others.set(m.p.id, { av: m.p.av, buf: [[performance.now(), m.p.x, m.p.y]], x: m.p.x, y: m.p.y, in: m.p.in }); avOf.set(m.p.id, m.p.av); return; }
  if (m.t === 'pl') {waves.delete(m.id); others.delete(m.id); return; }
}
let gver = -1, mail = [];
const at = new Map(); // うみ・すいぞくかんに いる ひと
function setGarden(d) { const g = S.garden; for (const [i, p, q] of d) { stalePaves(S, i); if (p) g.p.set(i, p); else g.p.delete(i); if (q) g.d.set(i, q); else g.d.delete(i); } }
// view = auth ＋ まだの しごと
function rebuild() {
  V = R.cloneState(S); Vme = { id: devId, ...me, bag: { ...me.bag }, gv: { ...me.gv } };
  for (const p of pending) { Vme.x = p.x; Vme.y = p.y; Vme.in = p.in; R.apply(V, Vme, p.a, p.t); }
  bagUi();
  trip.refreshStock();
  trip.refreshMissions();
}

// ---- しごと ----
function act(a) {
  if(!online)return {ok:false};
  const n = ++seq, t = now();
  sendMv();
  const Q = { ...Vme, bag: { ...Vme.bag }, gv: { ...Vme.gv }, x: P.x, y: P.y, in: P.inside }, res = R.apply(R.cloneState(V), Q, a, t);
  if (!res.ok) return res;
  pending.push({ n, a, t, x: P.x, y: P.y, in: P.inside }); send({ t: 'do', n, ...a });
  rebuild(); fxFor(a, res); if (res.ok && (a.a !== 'hit' || res.broke)) guide?.did(a.a); return res;
}

let pendingBuild=-1, seated=null, bench, nextPose=0;
const waves=new Map();
// ---- ✋ きもち ----
// 🎸 がっきを もって 🎵を だすと、しまの うたを えんそうする
const playOf = (id) => { const k = lookOf(id)?.hold; return k && Object.hasOwn(Gd.PLAYS, k) && !formOf(id) ? Gd.PLAYS[k] : -1; };
let beat = 0;
function band() {
  const k = Math.floor(now() / BEAT_MS); if (k === beat) return; beat = k; const t = performance.now();
  for (const [id, w] of waves) { if (w.k !== 4 || t - w.t > R.MOODS[4][2]) continue; const v = playOf(id); if (v < 0) continue; const o = id === devId ? null : others.get(id); if (id !== devId && (!o || (P.inside < 0 ? o.in >= 0 : o.h !== P.inside))) continue; const vol = o && P.inside < 0 ? 1 - Math.hypot(o.x - P.x, o.y - P.y) / 13 : 1; if (vol > 0) playBeat(Sfx, S.song, k, v, vol * 0.9); }
}
const mood = (id, t) => { const w = waves.get(id); if (!w) return null; const u = t - w.t; if (u < R.MOODS[w.k][2]) return { k: w.k, u }; waves.delete(id); return null; };
function moodSnd(k, v) { const f = (h, d, w = 0, y = 'sine', to) => Sfx.tone(h, d, y, 0.12 * v, w, to); if (k === 1) { f(660, 0.15); f(880, 0.25, 0.12); } else if (k === 2) for (let n = 0; n < 4; n++) f(620 - n * 40, 0.08, n * 0.1, 'triangle'); else if (k === 3) f(420, 0.25, 0, 'triangle', 980); else if (k === 4) [523, 659, 784, 659, 523, 659, 784, 1047].forEach((h, n) => f(h, 0.16, n * 0.2, 'triangle')); else if (k === 5) for (let n = 0; n < 6; n++) Sfx.noise(0.06, 0.14 * v, 1900, n * 0.13, 'highpass'); else if (k === 6) [523, 659, 784, 1047].forEach((h, n) => f(h, 0.2, n * 0.08)); else if (k === 7) f(300, 0.7, 0, 'sine', 190); else if (k === 8) f(440, 0.22, 0, 'triangle', 700); }
function drawMood(id, x, y, s, t) { // (x, y) = かおの よこ、s = え の おおきさ
  const m = mood(id, t); if (!m) return; const e = R.MOODS[m.k][0], u = m.u / 1000;
  if (!m.k) return drawEmoji(ctx, e, x, y + Math.sin(t / 65) * 6, s); const n = m.k === 1 || m.k === 4 || m.k === 7 ? 3 : 1;
  for (let j = 0; j < n; j++) { const v = n > 1 ? (u / 1.5 + j / n) % 1 : 0, p = Math.min(1, m.u / 160); ctx.globalAlpha = n > 1 ? Math.sin(v * Math.PI) : 1; drawEmoji(ctx, e, x + (n > 1 ? Math.sin(v * 5 + j * 2) * s * 0.35 : 0), y - s * 0.35 - (n > 1 ? v * s * 1.4 : Math.abs(Math.sin(t / 130)) * s * 0.18), s * (n > 1 ? 0.85 : 1.25) * p); } ctx.globalAlpha = 1;
}
function moodPose(id, t) { // からだの うごき [かたむき, うえへ]
  const m = mood(id, t); if (!m) return null; const b = Math.abs(Math.sin(t / 125));
  return m.k === 4 ? [Math.sin(t / 200) * 0.24, Math.abs(Math.sin(t / 200)) * 9] : m.k === 2 ? [Math.sin(t / 60) * 0.06, b * 4] : m.k === 3 ? [0, m.u < 320 ? Math.sin(m.u / 320 * Math.PI) * 20 : 0] : m.k === 6 ? [0, b * 13] : m.k === 7 ? [0.2 + Math.sin(t / 700) * 0.05, 0] : m.k === 8 ? [-0.16, 0] : null;
}
function openHide() { // ⛏️ うめる プレゼントを えらぶ
  closeMood(); moodBar = document.createElement('div'); moodBar.id = 'mood'; moodBar.className = 'hide'; const p = document.createElement('p'); p.textContent = '🎁 どれを うめる？'; moodBar.append(p);
  for (const k of R.ITEM_KEYS.filter((k) => Vme.bag[k] > 0 && Object.hasOwn(R.STOCK, k))) { const b = document.createElement('button'), n = document.createElement('b'); n.textContent = Vme.bag[k]; b.append(iconOf(k), n); b.setAttribute('aria-label', k); b.onclick = () => { closeMood(); mate.hide(k); }; moodBar.append(b); }
  moodBar.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true }); moodBar.style.bottom = innerHeight - bagEl.getBoundingClientRect().top + 8 + 'px'; document.body.append(moodBar);
}
let moodBar = null;
function closeMood() { moodBar?.remove(); moodBar = null; }
function openMood() {
  if (moodBar) return closeMood(); moodBar = document.createElement('div'); moodBar.id = 'mood';
  R.MOODS.forEach(([e, name], k) => { const b = document.createElement('button'); b.textContent = e; b.setAttribute('aria-label', name); b.onclick = () => { send({ t: 'wave', k }); closeMood(); }; moodBar.append(b); });
  if (P.inside < 0 && !away()) { const b = document.createElement('button'); b.textContent = '🌳'; b.setAttribute('aria-label', 'へんしん'); b.style.background = '#d9f2d0'; b.onclick = openForms; moodBar.append(b); }
  moodBar.style.bottom = innerHeight - (away() ? town.nav : bagEl).getBoundingClientRect().top + 8 + 'px'; document.body.append(moodBar);
}
function sendPose(a,b){
  nextPose=performance.now()+165;
  send({t:'pose',h:P.inside,x:+IP.x.toFixed(2),y:+IP.y.toFixed(2),face:IP.face,use:a!==undefined,a,b});
}
function syncLights(active=[]){on.clear();for(const id of active)on.add(id)}
function sendMv() { send({ t: 'mv', x: +P.x.toFixed(2), y: +P.y.toFixed(2), h: P.inside }); P.sent = performance.now(); }

// ---- うごき ----
// mode: hand（さわる）/ till（クワ）/ build（いえを たてる）/ item（かぐを おく。sel）/ take（かぐを しまう）
const P = { x: 32, y: 26, path: [], task: null, face: 1, wk: 0, ready: false, sent: 0, sx: 0, sy: 0, hitT: 0, mode: 'hand', sel: '', inside: -1 };
const idx = (x, y) => y * V.W + x;
// A*（8ほうこう。かどは すりぬけない）
function findPath(sx, sy, goals) {
  const W = V.W, H = V.H, start = idx(sx, sy), G = new Map([[start, 0]]), from = new Map(), open = [[0, start]], goal = new Set(goals);
  if (!goal.size) return null;
  const hx = goals.map(i => [i % W, Math.floor(i / W)]), h = (i) => Math.min(...hx.map(([x, y]) => Math.hypot(x - i % W, y - Math.floor(i / W))));
  let n = 0;
  while (open.length && n++ < 6000) {
    let b = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[b][0]) b = k;
    const [, i] = open.splice(b, 1)[0];
    if (goal.has(i)) { const out = []; let c = i; while (c !== start) { out.unshift(c); c = from.get(c); } return out; }
    const x = i % W, y = Math.floor(i / W);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = idx(nx, ny); if (!R.walkable(V, j)) continue;
      if (dx && dy && (!R.walkable(V, idx(x + dx, y)) || !R.walkable(V, idx(x, y + dy)))) continue;
      const g = G.get(i) + (dx && dy ? 1.414 : 1);
      if (!G.has(j) || g < G.get(j)) { G.set(j, g); from.set(j, i); open.push([g + h(j), j]); }
    }
  }
  return null;
}
function goTo(goals) {
  const p = findPath(Math.floor(P.x), Math.floor(P.y), goals); if (!p) return false;
  P.path = p.map(i => [i % V.W + 0.5, Math.floor(i / V.W) + 0.5]); return true;
}
// とどく ところに たてる ます
function standFor(i, r, ex) {
  const W = V.W, x = i % W, y = Math.floor(i / W), out = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const j = idx(x + dx, y + dy); if (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= V.H || !R.walkable(V, j) || (ex && ex.includes(j))) continue;
    if (Math.hypot(dx, dy) <= r - 0.2) out.push(j);
  }
  return out;
}
const canReach = (i, r) => Math.hypot(P.x - (i % V.W + 0.5), P.y - (Math.floor(i / V.W) + 0.5)) <= r - 0.15;

function tapTile(i) {
  if (!V || !online) return;
  const o = V.o[i], g = V.g[i], t = now(); P.task = null; mark = { i, t: performance.now() };
  if (P.mode === 'build') {
    const c = buildSpots(i).find(c => R.canBuild(V, c));
    if(c===undefined){previewLot(buildSpots(i)[0]??i);bump();return}
    return previewLot(c); // たてる ところの うえには たたない
  }
  if (o === R.O.HOUSE) { const a = R.houseAt(V, i); if (a >= 0) return goEnter(a); }
  if (R.HITS.includes(o)) return setTask({ a: 'hit', i, rep: true });
  if (o === R.O.SHOP) return setTask({ a: 'shop', i: R.shopDoor(V), r: R.SHOP_REACH });
  if (o === R.O.CROP) {
    const c = V.crop.get(i); if (!c) return;
    if (R.cropRipe(V, c, t)) return c.own === devId ? setTask({ a: 'harvest', i }) : walkTo(i);
    if (!R.cropWet(c, t)) return setTask({ a: 'water', i });
    return walkTo(i);
  }
  if (P.mode === 'till' && g === R.G.SOIL && o === R.O.NONE) return setTask({ a: 'level', i }); // くわで はたけを くさちに もどす
  if (g === R.G.SOIL && o === R.O.NONE) { const k = P.seed && Vme.bag[P.seed] > 0 ? P.seed : Object.keys(Vme.bag).find(k => R.SEED_TO_CROP[k]); if (k) return setTask({ a: 'plant', i, k }); }
  if (P.mode === 'till' && g === R.G.GRASS && o === R.O.NONE) return setTask({ a: 'till', i });
  const fl = S.garden.d.get(i); if (Gd.isFlower(fl) && fl[2] !== S.day) return setTask({ a: 'gd', i, k: { a: 'wet', i } });
  const sh = shells().find((q) => q.i === i || q.i === i - V.W); if (sh) return setTask({ a: 'gd', i: sh.i, k: { a: 'shell', v: sh.v } });
  walkTo(i);
}
// きょうの かいがら（じぶんが まだ ひろって いない もの）
function shells() { const day = R.dayOf(now()), got = Gd.shoreOf(Vme, day).got; return Gd.shellSpots(S, day).map((i, v) => ({ i, v })).filter((q) => !got.includes(q.v)); }
// たっぷした ますが いえの まんなか あたりに くる ひだりうえ（ちかい じゅん）
function buildSpots(i) {
  const x = i % V.W, y = Math.floor(i / V.W), out = [];
  for (let dy = 0; dy < R.HOUSE_H; dy++) for (let dx = 0; dx < R.HOUSE_W; dx++) if (x - dx >= 0 && y - dy >= 0) out.push([Math.hypot(dx + 0.5 - R.HOUSE_W / 2, dy + 0.5 - R.HOUSE_H / 2), i - dy * V.W - dx]);
  return out.sort((a, b) => a[0] - b[0]).map(e => e[1]);
}
function walkTo(i) { if (R.walkable(V, i)) goTo([i]); }
const okHere = (k, r) => canReach(k.i, r) && !(k.ex && k.ex.includes(idx(Math.floor(P.x), Math.floor(P.y))));
function setTask(k) { const r = k.r || R.REACH; P.task = { ...k, r }; if (okHere(k, r)) { P.path = []; return; } if (!goTo(standFor(k.i, r, k.ex))) P.task = null; }
function goEnter(a) {
  const d = R.houseDoor(V, a).filter(j => R.walkable(V, j));
  P.task = { a: 'enter', i: a }; if (atDoor(a)) { P.path = []; return; } if (!goTo(d)) P.task = null;
}
const atDoor = (a) => Math.hypot(P.x - (a % V.W + R.HOUSE_W / 2), P.y - (Math.floor(a / V.W) + R.HOUSE_H + 0.5)) < 0.85;
function doTask() {
  const k = P.task; if (!k || P.path.length) return;
  if (k.a === 'enter') { P.task = null; if (atDoor(k.i)) enterHouse(k.i); return; }
  if (k.a === 'vill') return villTask(k);
  if (k.a === 'beast') return beastTask(k);
  if (!okHere(k, k.r)) { if (!goTo(standFor(k.i, k.r, k.ex))) P.task = null; return; }
  // 通信で前の打撃時刻が補正されたら、連続作業を解除せず次の打撃を待つ。
  if (k.rep && (pending.some(p => p.a.a === 'hit') || now() - (Vme.lh || 0) < R.HIT_GAP)) return;
  const tt = performance.now(); if (tt - P.hitT < 420) return; P.hitT = tt;
  if (k.a === 'gd') { P.task = null; P.face = (k.i % V.W + 0.5) >= P.x ? 1 : -1; sendMv(); send({ t: 'gd', ...k.k }); if (k.k.a === 'wet') { Sfx.noise(0.3, 0.12, 2400); const x = (k.i % V.W + 0.5) * T, y = Math.floor(k.i / V.W) * T; for (let q = 0; q < 14; q++) fx.push({ x: x + (Math.random() - 0.5) * 90, y: y - 26, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 80, c: '#7fd0ff', life: 0.5 }); } return; }
  if (k.a === 'life') { P.task = null; sendMv(); k.go(); return; }
  if(k.a==='coast'){P.task=null;sendMv();trip.arrive(k.kind,k.i);return}
  if(k.a==='bench'){P.task=null;sendMv();if(R.complete(bench))sendPose(0,0);else showProject();return;}
  if (k.a === 'shop') { P.task = null; openShop(); return; }
  if (k.a === 'build') { P.task = null; const res = act({ a: 'build', i: k.h, k: 'house' }); if (res.ok) { P.mode = 'hand'; ghost = null; pendingBuild=seq;bagUi(); } else bump(); return; }
  if (k.a === 'hit' && !R.HITS.includes(V.o[k.i])) { P.task = null; return; }
  P.face = (k.i % V.W + 0.5) >= P.x ? 1 : -1; P.swing = tt;
  const res = act({ a: k.a, i: k.i, k: k.k });
  if (!k.rep || !res.ok || res.broke) P.task = null;
}
function move(dt) {
  if (!V) return;
  if (P.inside >= 0) return moveRoom(dt);
  const sp = R.SPEED * (Vme.hun > 0 ? 1 : R.HUNGRY_SPEED) * (paveAt(S, P.x, P.y)?.ice ? 1.3 : 1); // こおりは すいすい
  let left = sp * dt, moved = false;
  while (left > 0 && P.path.length) {
    const [tx, ty] = P.path[0], dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy);
    if (d <= left) { P.x = tx; P.y = ty; left -= d; P.path.shift(); } else { P.x += dx / d * left; P.y += dy / d * left; left = 0; }
    if (Math.abs(dx) > 0.01) P.face = dx > 0 ? 1 : -1; moved = true;
  }
  if (moved) P.wk += sp * dt;
  const t = performance.now();
  if ((moved && t - P.sent > 160) || (!moved && P.wasMoving)) sendMv();
  P.wasMoving = moved;
  doTask();
}

// ---- こうか ----
const fx = [];
let mark = null;
function fxFor(a, res) {
  if (['build', 'place', 'take', 'deco', 'style', 'expand', 'gift', 'eat', 'buy', 'sell'].includes(a.a)) { if (a.a === 'sell') Sfx.tone(1180, 0.1, 'square', 0.06); return; }
  const x = (a.i % V.W + 0.5) * T, y = (Math.floor(a.i / V.W) + 0.5) * T;
  if (a.a === 'hit') { const o = S.o[a.i]; Sfx.tone(o === R.O.TREE || o === R.O.STUMP ? 220 : 520, 0.08, 'square', 0.08, 0, o === R.O.TREE ? 160 : 380); for (let k = 0; k < 5; k++) fx.push({ x, y: y - 20, vx: (Math.random() - 0.5) * 220, vy: -120 - Math.random() * 160, c: o === R.O.ROCK || o === R.O.BIG ? '#a8a29a' : o === R.O.WEED ? '#6cbf4a' : '#c58a4a', life: 0.6 }); }
  if (a.a === 'till' || a.a === 'level') { Sfx.tone(160, 0.1, 'triangle', 0.15, 0, 90); for (let k = 0; k < 6; k++) fx.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: -80 - Math.random() * 120, c: a.a === 'level' && k % 2 ? '#7cc94e' : '#8a5a32', life: 0.5 }); }
  if (a.a === 'plant') Sfx.tone(660, 0.12, 'sine', 0.12, 0, 900);
  if (a.a === 'water') { Sfx.noise(0.3, 0.12, 2400); for (let k = 0; k < 8; k++) fx.push({ x: x + (Math.random() - 0.5) * 30, y: y - 40, vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 80, c: '#7fd0ff', life: 0.5 }); }
  for (const [id, k, n] of res.gave || []) if (id === devId) { pop.push({ x, y: y - 40, e: R.ITEMS[k].e, n, life: 1.4 }); Sfx.tone(880, 0.08, 'square', 0.06); Sfx.tone(1320, 0.14, 'square', 0.06, 0.06); }
  if (a.a === 'sell') Sfx.tone(1180, 0.1, 'square', 0.06);
}
const pop = [];
function bump() { Sfx.tone(200, 0.15, 'sawtooth', 0.06, 0, 120); }

// ---- え ----
const hr = (i, k = 0) => R.hash(S ? S.seed : 1, i, k, 5);
// なめらかな でこぼこ（くさの いろむら）
function vnoise(x, y, sc, k) {
  const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, h = (a, b) => R.hash(S.seed, a, b, k);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), A = h(ix, iy), B = h(ix + 1, iy), C = h(ix, iy + 1), D = h(ix + 1, iy + 1);
  return A + (B - A) * su + (C - A) * sv + (A - B - C + D) * su * sv;
}
const mix = (a, b, f) => { const p = (c, s) => parseInt(c.slice(s, s + 2), 16); return '#' + [1, 3, 5].map(s => Math.round(p(a, s) + (p(b, s) - p(a, s)) * f).toString(16).padStart(2, '0')).join(''); };
const isW = (i) => V.g[i] === R.G.WATER;
// じめんの いろは たねと きせつだけで きまる。まいフレーム けいさんしないで おぼえておく
let hueKey = '', hues = [];
function hue(i, x, y, sand, lawn) {
  const k = i * 2 + (sand ? 1 : 0); if (hues[k]) return hues[k];
  if (sand) return hues[k] = cold.on ? mix('#f1ead6', '#e6dcc0', vnoise(x, y, 4, 3)) : mix('#f4e2ad', '#ecd393', vnoise(x, y, 4, 3));
  const nz = vnoise(x, y, 5, 1) * 0.7 + vnoise(x, y, 2, 2) * 0.3; return hues[k] = cold.on ? mix('#fafcff', '#e6eef7', nz) : mix(...lawn, nz);
}
// じめんの いろは 1ます = 1がその ちいさな え（base）を ひきのばす。いしだたみ・くさ・はな は はんこを ならべる（おおきな えを ためないので メモリを つかわない）
const LOT = 8, plots = new Map(), base = document.createElement('canvas'); let bg = null, ahead = 0;
function spread(l, x, y) { const p = l.at(-1); if (p && p[1] === y && p[0] + p[2] === x) p[2]++; else l.push([x, y, 1, 1]); } // よこに つづく ますを まとめる
const stack = (l) => { const o = []; for (const q of l) { const p = o.find((p) => p[0] === q[0] && p[2] === q[2] && p[1] + p[3] === q[1]); if (p) p[3] += q[3]; else o.push(q); } return o; }; // たてに つづく ものも まとめる
// くさ・はな は 12×12 ます ごとに おなじ ならび。ちいさく みて いる ときは それを 1まいの もように して ぬる
const LEA = 12;
function sprout(x, y, put) { // (x, y) の くさちに はえる もの
  const i = (y % LEA) * LEA + x % LEA, v = hr(i, 2);
  if (cold.on) { if (v > 0.9) put('sprig', 8 + hr(i, 4) * 32, 14 + hr(i, 5) * 26); else if (v < 0.14) put('drift', 24, 14 + hr(i, 5) * 22); return; }
  if (v > 0.8) put('tuft', 8 + hr(i, 4) * (T - 16), 14 + hr(i, 5) * (T - 22)); if (v < 0.035) put('bloom' + Math.floor(hr(i, 8) * 4), 10 + hr(i, 6) * 28, 10 + hr(i, 7) * 28);
}
const paintLea = (g) => { for (let k = 0; k < LEA * LEA; k++) { const x = k % LEA, y = Math.floor(k / LEA); sprout(x, y, (n, dx, dy) => { g.save(); g.translate(x * T + dx, y * T + dy); SEALS[n][4](g); g.restore(); }); } };
function lotAt(a, b, fallen, lawn) { // なかみが かわったら（はたけ・みち・木）つくりなおす
  const x0 = a * LOT, y0 = b * LOT, W = V.W; let h = 7;
  for (let y = y0 - 3; y < y0 + LOT + 3; y++) for (let x = x0 - 3; x < x0 + LOT + 3; x++) h = (Math.imul(h, 31) + (x < 0 || y < 0 || x >= W || y >= V.H ? 99 : V.g[y * W + x])) | 0;
  const k = a + ',' + b, was = plots.get(k); if (was && was.h === h) return was;
  const q = { h, wave: [], foam: [], soil: [], shine: [], bits: [], fall: [], slab: [], sand: [], lea: [] }; plots.set(k, q);
  for (let y = Math.max(0, y0); y < Math.min(V.H, y0 + LOT); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + LOT); x++) {
    const i = y * W + x, g = V.g[i], X = x * T, Y = y * T, v = hr(i, 2), put = (n, dx, dy) => q.bits.push([n, X + dx, Y + dy, x, y]);
    if (g === R.G.WATER) {
      let d = 9; for (let k = 1; k < 4 && d === 9; k++) for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) { const j = (y + b) * W + x + a; if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < V.H && !isW(j)) { d = k; break; } }
      bg.fillStyle = d === 1 ? '#6cc6e6' : d === 2 ? '#4fb3df' : d === 3 ? '#43a5d6' : '#3896cc'; bg.fillRect(x, y, 1, 1); if (hr(i) < 0.12) q.wave.push([i, x, y]); continue;
    }
    bg.fillStyle = g === R.G.PLAZA ? '#dcc6a4' : hue(i, x, y, g === R.G.SAND, lawn); bg.fillRect(x, y, 1, 1);
    if (g === R.G.SAND) spread(q.sand, x, y); else if (g === R.G.PLAZA) spread(q.slab, x, y);
    else if (g === R.G.SOIL) q.soil.push([i, x, y]);
    else if (g === R.G.GRASS) { spread(q.lea, x, y); sprout(x, y, put); if (cold.on) { if (v < 0.05) q.shine.push([i, x, y]); } else if (fallen) q.fall.push([i, x, y]); }
    const n = y > 0 && isW(i - W), s = y < V.H - 1 && isW(i + W), w = x > 0 && isW(i - 1), e = x < W - 1 && isW(i + 1); if (n || s || w || e) q.foam.push([x, y, n, s, w, e]);
  }
  for (const k of ['sand', 'slab', 'lea']) q[k] = stack(q[k]);
  return q;
}
// はんこ: [x, y, はば, たかさ, かきかた]。(0,0) = おく ところ
const hairs = (col, ...p) => (g) => { g.strokeStyle = col; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); for (let k = 0; k < p.length; k += 4) { g.moveTo(p[k], p[k + 1]); g.lineTo(p[k + 2], p[k + 3]); } g.stroke(); };
const SEALS = { tuft: [-7, -12, 14, 14, hairs('rgba(50,120,35,.45)', -5, -7, -1, 0, 0, -10, 0, 0, 5, -7, 1, 0)], sprig: [-6, -10, 13, 12, hairs('#a9c79a', -4, -6, -1, 0, 1, -8, 0, 0, 5, -5, 1, 0)], drift: [-16, -5, 32, 10, (g) => Dw.oval(g, 0, 0, 15, 4, 'rgba(165,190,220,.3)')] };
['#ffffff', '#ffd1e6', '#ffe27a', '#d8c8ff'].forEach((c, n) => { SEALS['bloom' + n] = [-8, -8, 16, 16, (g) => { for (let k = 0; k < 5; k++) Dw.dot(g, Math.cos(k * 1.257) * 4, Math.sin(k * 1.257) * 4, 3.4, c); Dw.dot(g, 0, 0, 2.4, '#ffb300'); }]; });
// もよう（4×4 ます ごとに くりかえす）
const every = (fn) => (g) => { for (let k = 0; k < 16; k++) fn(g, k % 4 * T, (k >> 2) * T, k); };
const slabs = every((g, X, Y, k) => { Dw.box(g, X + 0.55, Y + 0.55, T - 1, T - 1, 5, R.hash(k, 3, 7, 5) < 0.5 ? '#eadcc0' : '#e8d8ba'); Dw.box(g, X + 5, Y + 4, T - 14, 6, 3, 'rgba(255,255,255,.35)'); });
const grains = every((g, X, Y, n) => { g.fillStyle = 'rgba(190,150,90,.28)'; for (let k = 0; k < 3; k++) g.fillRect(X + R.hash(n, k, 3, 5) * (T - 4), Y + R.hash(n, k, 6, 5) * (T - 4), 3, 3); });
function drawGround(x0, y0, x1, y1, t) {
  const lawn = grassCols(), fallen = tinted(), see = [];
  { const k = S.seed + turn.s + cold.on + V.W; if (k !== hueKey) { hueKey = k; hues = []; plots.clear(); ahead = 0; base.width = V.W; base.height = V.H; bg = base.getContext('2d'); } }
  for (let b = Math.floor(y0 / LOT); b * LOT < y1; b++) for (let a = Math.floor(x0 / LOT); a * LOT < x1; a++) see.push(lotAt(a, b, fallen, lawn));
  { const w = Math.ceil(V.W / LOT), n = w * Math.ceil(V.H / LOT); if (ahead < n) { lotAt(ahead % w, Math.floor(ahead / w), fallen, lawn); ahead++; } } // まだ みえない ところも 1コマに 1つずつ つくって おく（あるいた ときに まとめて つくらない）
  ctx.imageSmoothingEnabled = false; ctx.drawImage(base, x0, y0, x1 - x0, y1 - y0, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T); ctx.imageSmoothingEnabled = true;
  const lay = (k, key, paint, n = 4) => { ctx.fillStyle = Dw.pattern(ctx, key, n * T, n * T, paint); for (const q of see) for (const [x, y, w, h] of q[k]) ctx.fillRect(x * T, y * T, w * T, h * T); };
  if (see.some((q) => q.sand.length)) lay('sand', 'sand', grains); if (see.some((q) => q.slab.length)) lay('slab', 'slab', slabs);
  const far = dpr * Z < 1.7; if (far && see.some((q) => q.lea.length)) lay('lea', 'lea' + cold.on + S.seed, paintLea, LEA);
  const inn = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1, got = {};
  for (const q of see) {
    if (!far) for (const [n, X, Y, x, y] of q.bits) if (inn(x, y)) { const s = SEALS[n]; ctx.drawImage(got[n] ||= Dw.picture(null, n, ...s), X + s[0], Y + s[1], s[2], s[3]); }
    for (const [i, x, y] of q.fall) if (inn(x, y)) litter(ctx, V, i, x * T, y * T);
    for (const [i, x, y] of q.wave) if (inn(x, y)) { const X = x * T, Y = y * T, s = Math.sin(t / 700 + hr(i, 1) * 9); ctx.strokeStyle = `rgba(255,255,255,${0.25 + s * 0.15})`; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(X + 10 + s * 4, Y + 24); ctx.quadraticCurveTo(X + 24 + s * 4, Y + 18, X + 38 + s * 4, Y + 24); ctx.stroke(); }
    for (const [i, x, y] of q.shine) if (inn(x, y) && Math.sin(t / 500 + i) > 0.4) { ctx.fillStyle = '#fff'; ctx.fillRect(x * T + hr(i, 6) * 40, y * T + hr(i, 7) * 40, 3, 3); }
    for (const [i, x, y] of q.soil) if (inn(x, y)) drawSoil(i, x * T, y * T);
    for (const [x, y, n, s, w, e] of q.foam) if (inn(x, y)) { // なみうちぎわ
      const X = x * T, Y = y * T, f = Math.sin(t / 600 + x * 0.7 + y * 0.4), o = 1 - f * 2; ctx.strokeStyle = `rgba(255,255,255,${0.6 + f * 0.2})`; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath();
      if (n) { ctx.moveTo(X + 2, Y + o); ctx.lineTo(X + T - 2, Y + o); } if (s) { ctx.moveTo(X + 2, Y + T - o); ctx.lineTo(X + T - 2, Y + T - o); } if (w) { ctx.moveTo(X + o, Y + 2); ctx.lineTo(X + o, Y + T - 2); } if (e) { ctx.moveTo(X + T - o, Y + 2); ctx.lineTo(X + T - o, Y + T - 2); } ctx.stroke();
    }
  }
}
function drawSoil(i, X, Y) { const c = V.crop.get(i), wet = !!(c && R.cropWet(c, now())); Dw.stamp(ctx, 'soil' + wet, X, Y, 0, 0, T, T, (g) => paintSoil(g, wet)); }
function paintSoil(ctx, wet) {
  const X = 0, Y = 0;
  ctx.fillStyle = wet ? '#6b4528' : '#a5744a'; ctx.beginPath(); ctx.roundRect(X + 2, Y + 2, T - 4, T - 4, 6); ctx.fill();
  ctx.strokeStyle = wet ? 'rgba(30,15,5,.3)' : 'rgba(95,58,28,.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); for (let k = 0; k < 3; k++) { ctx.moveTo(X + 9, Y + 12 + k * 12); ctx.lineTo(X + T - 9, Y + 12 + k * 12); } ctx.stroke();
}
const shadow = (x, y, rx, ry) => { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
// 木は おなじ すがたが たくさん ならぶので、はんこに して はる（ゆれて いる ときだけ じかに かく）
const woods = [new Map(), new Map()]; // この 1コマで つかう 木の え（おなじ 木を なんども さがさない）
function stampTree(x, y, cs, apple) {
  const m = woods[+apple]; let pic = m.get(cs); if (!pic?.width) m.set(cs, pic = Dw.picture(null, 'tree' + cs[0] + apple, -40, -86, 80, 116, (g) => { const keep = ctx; ctx = g; try { paintTree(0, 0, 0, cs, apple); } finally { ctx = keep; } }, cold.on));
  ctx.drawImage(pic, x - 40, y - 86, 80, 116);
}
function paintTree(x, y, sh, cs, apple) {
  shadow(x + 6, y + 16, 26, 9); ctx.fillStyle = '#8a5a34'; ctx.fillRect(x - 6 + sh * 0.3, y - 22, 12, 36);
  for (const [dx, dy, r, c] of [[-14, -34, 20, 0], [14, -34, 20, 0], [0, -48, 24, 1], [-6, -54, 12, 2]]) dot(x + dx + sh, y + dy, r, cs[c]);
  if (cold.on) { ctx.fillStyle = '#fbfdff'; for (const [a, b, r] of [[-17, -46, 11], [15, -45, 11], [-2, -64, 16], [-9, -58, 11], [9, -60, 11]]) { ctx.beginPath(); ctx.ellipse(x + a + sh, y + b, r, r * 0.62, 0, 0, TAU); ctx.fill(); } }
  if (apple) for (let k = 0; k < 3; k++) dot(x - 12 + k * 12 + sh, y - 36 - (k % 2) * 12, 4.5, '#e84a3a');
}
function paintRock(ctx, x, y, sh, big, gem) {
    const s = big ? 1.6 : 1, dot = (...a) => Dw.dot(ctx, ...a); Dw.oval(ctx, x + 4, y + 13 * s, 22 * s, 8 * s, 'rgba(0,0,0,.18)');
    ctx.fillStyle = '#8f949b'; ctx.beginPath(); ctx.moveTo(x - 20 * s + sh, y + 10 * s); ctx.lineTo(x - 16 * s + sh, y - 10 * s); ctx.lineTo(x - 2 * s + sh, y - 20 * s); ctx.lineTo(x + 15 * s + sh, y - 13 * s); ctx.lineTo(x + 21 * s + sh, y + 6 * s); ctx.lineTo(x + 10 * s + sh, y + 13 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b4b9bf'; ctx.beginPath(); ctx.moveTo(x - 12 * s + sh, y - 8 * s); ctx.lineTo(x - 1 * s + sh, y - 16 * s); ctx.lineTo(x + 10 * s + sh, y - 10 * s); ctx.lineTo(x + sh, y - 3 * s); ctx.closePath(); ctx.fill();
    if (cold.on) { ctx.fillStyle = '#fbfdff'; ctx.beginPath(); ctx.moveTo(x - 16 * s + sh, y - 8 * s); ctx.quadraticCurveTo(x - 8 * s + sh, y - 23 * s, x - s + sh, y - 22 * s); ctx.quadraticCurveTo(x + 14 * s + sh, y - 20 * s, x + 16 * s + sh, y - 10 * s); ctx.quadraticCurveTo(x + 8 * s + sh, y - 13 * s, x + 3 * s + sh, y - 9 * s); ctx.quadraticCurveTo(x - 6 * s + sh, y - 14 * s, x - 16 * s + sh, y - 8 * s); ctx.fill(); }
    else if (big) { dot(x + 12 * s + sh, y - 9 * s, 7, '#7fb35a'); dot(x + 18 * s + sh, y - 4 * s, 5, '#7fb35a'); if (gem) dot(x - 6 + sh, y + 2, 4, '#7fd6ff'); }
}
function paintWeed(ctx, x, y, sh) {
    ctx.strokeStyle = '#4a9a34'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); for (const [a, b] of [[-10, -14], [-3, -20], [5, -17], [11, -11]]) { ctx.moveTo(x + a * 0.4, y + 8); ctx.quadraticCurveTo(x + a * 0.7, y - 2, x + a + sh, y + b + 4); } ctx.stroke();
}
function drawObj(i, t, serverTime) {
  const o = V.o[i], x = (i % V.W + 0.5) * T, y = (Math.floor(i / V.W) + 0.5) * T, e = V.hp.get(i);
  // e.t はサーバー時刻。描画フレームの時刻とは原点が異なる。
  const age = e ? serverTime - e.t : Infinity;
  const sh = age >= 0 && age < 220 ? Math.sin(age / 18) * 4 * (1 - age / 220) : 0; // たたいた ときの ゆれ
  if (o === R.O.TREE) {
    const apple = R.hasApple(V, i), cs = treeCols(V.seed, i, apple);
    if (sh) paintTree(x, y, sh, cs, apple); else stampTree(x, y, cs, apple);
  } else if (o === R.O.STUMP) {
    shadow(x + 3, y + 12, 20, 7); ctx.fillStyle = '#7a4c2a'; ctx.beginPath(); ctx.ellipse(x + sh, y + 4, 17, 11, 0, 0, Math.PI); ctx.fill(); ctx.fillRect(x - 17 + sh, y - 6, 34, 10);
    ctx.fillStyle = '#d9a86a'; ctx.beginPath(); ctx.ellipse(x + sh, y - 6, 17, 9, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,70,30,.5)'; ctx.lineWidth = 2; for (const r of [11, 6]) { ctx.beginPath(); ctx.ellipse(x + sh, y - 6, r, r * 0.52, 0, 0, TAU); ctx.stroke(); }
  } else if (o === R.O.ROCK || o === R.O.BIG) {
    const big = o === R.O.BIG, gem = big && hr(i, 12) < 0.5; if (sh) paintRock(ctx, x, y, sh, big, gem); else Dw.stamp(ctx, 'rock' + big + gem, x, y, -40, -42, 84, 80, (g) => paintRock(g, 0, 0, 0, big, gem), cold.on);
  } else if (o === R.O.WEED) {
    if (sh) paintWeed(ctx, x, y, sh); else Dw.stamp(ctx, 'weed', x, y, -14, -24, 30, 36, (g) => paintWeed(g, 0, 0, 0));
  } else if (o === R.O.CROP) {
    const c = V.crop.get(i); if (!c) return; const f = Math.min(1, R.cropGrown(V, c, now()) / R.growMs(V, c.k)), ripe = f >= 1;
    if (f < 0.2) { for (let k = 0; k < 3; k++) dot(x - 10 + k * 10, y + 4, 3, '#5a3a1e'); dot(x, y - 2, 4, '#7cc94e'); }
    else {
      const sway = Math.sin(t / 600 + i) * 0.1;
      const h = (c.k === 'corn' ? 12 + f * 24 : 8 + f * 18);
      ctx.strokeStyle = '#4caf3a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
      for (const a of [-0.5, 0, 0.5]) { ctx.moveTo(x, y + 6); ctx.lineTo(x + Math.sin(a + sway) * h, y + 6 - Math.cos(a) * h); }
      ctx.stroke();
      if (ripe) {
        if (c.k === 'strawberry') {
          dot(x - 8, y + 2, 5, '#f04e68'); dot(x + 7, y + 4, 5, '#f04e68'); dot(x, y - 4, 5, '#ff6b81');
        } else if (c.k === 'tomato') {
          dot(x - 7, y - 5, 6, '#e64539'); dot(x + 8, y - 2, 6, '#e64539'); dot(x, y + 5, 6, '#ff5c4d');
        } else if (c.k === 'corn') {
          ctx.fillStyle = '#f5c83b'; ctx.beginPath(); ctx.ellipse(x + 2, y - 10, 6, 12, 0.15, 0, TAU); ctx.fill();
        } else if (c.k === 'pumpkin') {
          ctx.fillStyle = '#e57c23'; ctx.beginPath(); ctx.ellipse(x, y + 6, 13, 10, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#f39836'; ctx.beginPath(); ctx.ellipse(x, y + 6, 7, 10, 0, 0, TAU); ctx.fill();
          dot(x, y - 5, 3, '#4c8f36');
        } else {
          ctx.fillStyle = '#ff8c2a'; ctx.beginPath(); ctx.ellipse(x, y + 9, 9, 6, 0, 0, TAU); ctx.fill();
        }
        if (Math.sin(t / 200 + i) > 0.2) drawEmoji(ctx, '✨', x + 16, y - 18, 16);
      }
    }
    if(ripe)drawEmoji(ctx,avOf.get(c.own)||'🌱',x+14,y-37,18);
    if (!ripe && !R.cropWet(c, now())) { const b = Math.sin(t / 250) * 3; drawEmoji(ctx, '💧', x + 15, y - 22 + b, 18); }
  }
}
function hpBar(i, t) {
  const e = V.hp.get(i), max = R.OBJ[V.o[i]] && R.OBJ[V.o[i]].hp; if (!e || !max) return; const h = R.hpNow(V, i, t); if (h >= max) return;
  const x = (i % V.W + 0.5) * T, y = Math.floor(i / V.W) * T - (V.o[i] === R.O.TREE ? 52 : V.o[i] === R.O.BIG ? 26 : 10), w = V.o[i] === R.O.BIG ? 70 : 52, f = h / max;
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 2, y - 2, w + 4, 11, 6); ctx.fill();
  ctx.fillStyle = f > 0.5 ? '#5fd35a' : f > 0.25 ? '#ffc93c' : '#ff6b5a'; ctx.beginPath(); ctx.roundRect(x - w / 2, y, Math.max(6, w * f), 7, 4); ctx.fill();
  ctx.font = '800 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(Math.ceil(h), x, y - 4); ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(h), x, y - 4);
}
// ♨️ おんせんに つかる。5びょう つかると、でてからも しばらく ぽかぽか
const baths = new Map(), WARM_IN = 5000, WARM_OUT = 40000;
function drawBath(x, y, av, col, isMe, t, id, water) {
  let b = baths.get(id); if (!b || t - b.last > 400) { b = { from: t, last: t }; baths.set(id, b); if (Math.hypot(x / T - P.x, y / T - P.y) < 9) Sfx.noise(0.3, 0.1, 900, 0); } b.last = t; const sit = Math.sin(t / 700 + x) * 1.2;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - 90, 80, 86); ctx.clip(); bodyFill(id, col, x, y - 3 + sit, 12, 13); ctx.restore();
  ctx.strokeStyle = water[1]; ctx.lineWidth = 2.5; for (const k of [0, 1]) { const u = (t / 1900 + k / 2) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(x, y - 4, 14 + u * 13, 5 + u * 5, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
  if (isMe) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 4, 20 + Math.sin(t / 160) * 1.5, 8, 0, 0, TAU); ctx.stroke(); }
  drawEmoji(ctx, av, x, y - 23 + sit, 30); const h = lookOf(id)?.hat; if (h && h !== 'none') hatOn(id, x, y - 23 + sit, 1);
  else { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c9d3dc'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x - 10, y - 44 + sit, 20, 8, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff9db5'; ctx.fillRect(x + 4, y - 43 + sit, 3, 6); }
  drawMood(id, x + 21, y - 22, 21, t);
}
function warmth(x, y, t, id) { // ほっぺと ゆげ
  const b = baths.get(id); if (!b || b.last - b.from < WARM_IN) return; const u = t - b.last; if (u > WARM_OUT) return void baths.delete(id);
  ctx.globalAlpha = Math.min(0.55, (WARM_OUT - u) / 9000); for (const k of [-1, 1]) dot(x + k * 9, y - 32, 3.6, '#ff6f8b');
  for (let k = 0; k < 2; k++) { const v = (t / 1500 + k / 2) % 1; ctx.globalAlpha = Math.sin(v * Math.PI) * 0.5; dot(x + (k ? 9 : -8) + Math.sin(v * 5) * 3, y - 50 - v * 22, 4 + v * 4, '#fff'); } ctx.globalAlpha = 1;
}
function raced(s) { // じぶんの いちばんは この たんまつに、ゴールの ますごとに おぼえる
  const k = `shima-race-${room}-${Math.floor(P.y) * S.W + Math.floor(P.x)}`; let b = 0; try { b = +localStorage.getItem(k) || 0; if (!b || s < b) localStorage.setItem(k, s.toFixed(2)); } catch (e) {}
  Sfx.chime(); notice(!b || s < b ? '🏁 ゴール！　' + secs(s) + (b ? '　いままでで いちばん はやい！' : '') : '🏁 ゴール！　' + secs(s) + '（いちばんは ' + secs(b) + '）');
}
let gliding = false; const kites = []; // たこは 木の うえに でるので、さいごに かく
const kitePic = (id) => (g, n) => paintDesign(g, designOf(lookOf(id), 0), 0, 0, n, n);
const popSnd = (v) => Sfx.tone(900 + Math.random() * 500, 0.05, 'sine', 0.13 * v, 0, 1900);
function faces() { try { if (parent !== window) parent.IroShell?.faces?.(window, [myAv, ...[...others.values()].map((o) => o.av)]); } catch (e) {} } // みぎうえの なかま
function setAv(v) { if (!online) { bump(); return; } if (!R.AVS.includes(v) || v === myAv) return; myAv = v; avOf.set(devId, v); try { localStorage.setItem('shima-av', v); } catch (e) {} send({ t: 'av', av: v }); faces(); Sfx.pop(); }
function setMyLook(k, v) { if (!online) { bump(); return false; } const q = { look: { ...LOOKS.get(devId) }, wd: Vme.wd }; if (!Gd.setLook(q, k, v)) return false; LOOKS.set(devId, q.look); if (/^d\d/.test(k)) stalePaves(S); send({ t: 'look', k, v }); if (k === 'hold' && Object.hasOwn(Gd.PLAYS, v)) notice('🎵 じぶんを おすと えんそうするよ'); return true; }
// ---- 🌳 へんしん（かくれんぼ） ----
const formOf = (id) => { const f = lookOf(id)?.form; return f && f !== 'none' ? f : null; };
const EYES = { tree: -46, apple: -46, rock: -4, grass: 0, box: -10, snowman: 0, lamp: -30, bear: -26 }, formAt = new Map();
function paintForm(f, x, y, t, i = 0) { // (x, y) = ますの まんなか
  if (f === 'tree' || f === 'apple') { const a = f === 'apple'; stampTree(x, y, treeCols(V.seed, i, a), a); }
  else if (f === 'rock') paintRock(ctx, x, y, 0, false, false); else if (f === 'grass') paintWeed(ctx, x, y, 0);
  else if (f === 'box') { shadow(x, y + 14, 17, 6); drawEmoji(ctx, '🎁', x, y, 36); }
  else { ctx.save(); ctx.translate(x, y + 16); paintDecor(ctx, f + ':0', { t, n: nightF() }); ctx.restore(); }
}
function drawForm(f, id, x, y, isMe, t) { // とまると ますに ぴったり。うごくと あしが でて、ときどき めを あける
  let q = formAt.get(id); if (!q) formAt.set(id, q = { x, y, t: -999 }); if (Math.hypot(x - q.x, y - q.y) > 0.4) { q.x = x; q.y = y; q.t = t; }
  const go = t - q.t < 220, X = go ? x : (Math.floor(x / T) + 0.5) * T, Y = go ? y - 14 : (Math.floor(y / T) + 0.5) * T, i = Math.floor(y / T) * V.W + Math.floor(x / T), hop = go ? Math.abs(Math.sin(t / 70)) * 5 : 0;
  if (isMe) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(X, Y + 15, 24, 9, 0, 0, TAU); ctx.stroke(); }
  if (go) for (const k of [-1, 1]) dot(X + k * 7, Y + 15 - Math.max(0, Math.sin(t / 70) * k) * 5, 5, shade(colOf(id)));
  paintForm(f, X, Y - hop, t, i);
  let h = 0; for (const c of id) h = h * 31 + c.charCodeAt(0) | 0; const ey = Y - hop + EYES[f];
  if (f !== 'snowman' && (go || isMe || (t + Math.abs(h) % 6000) % 6000 < 650)) for (const k of [-1, 1]) { dot(X + k * 7, ey, 5, '#fff'); dot(X + k * 7 + 1, ey + 0.5, 2.6, '#2d2a32'); }
  drawMood(id, X + 21, Y - 24, 21, t);
}
const formHit = (id, o, x, y) => { const f = formOf(id), X = Math.floor(o.x) + 0.5, Y = Math.floor(o.y) + 0.5, tall = f === 'tree' || f === 'apple' || f === 'lamp' ? 1.6 : 0.8; return Math.abs(x - X) < 0.55 && y < Y + 0.5 && y > Y - tall; };
function drawSeek(t, L) { // 👀 かくれた どうぶつ。みつかると とびだして かえる
  const q = S.seek; if (!q || now() - q.t > SEEK_MS) return;
  q.l.forEach(([i, f, av, by, at0], k) => {
    const x = (i % V.W + 0.5) * T, y = (Math.floor(i / V.W) + 0.5) * T, u = t - at0; if (by && !(u < 2600)) return;
    L.push([y / T + 0.3, () => {
      if (by) { const h = Math.abs(Math.sin(u / 170)) * 22; ctx.globalAlpha = Math.min(1, (2600 - u) / 500); shadow(x, y + 14, 15, 6); drawEmoji(ctx, av, x, y - 6 - h, 38); ctx.globalAlpha = 1; return; }
      const w = (t + k * 1370) % 5200, shake = w < 700 ? Math.sin(w / 28) * 2.2 : 0; paintForm(f, x + shake, y, t, i);
      if (w < 900 && f !== 'snowman') for (const e of [-1, 1]) { dot(x + e * 7, y + EYES[f], 5, '#fff'); dot(x + e * 7 + 1, y + EYES[f] + 0.5, 2.6, '#2d2a32'); }
    }]);
  });
}
// ---- ⚽ みんなの ボール ----
const kickSnd = (b) => { const v = P.inside >= 0 ? 0 : 1 - Math.hypot(b.x - P.x, b.y - P.y) / 13; if (v > 0) { Sfx.tone(210, 0.09, 'triangle', 0.2 * v, 0, 90); } };
const bs = { x: 0, y: 0, ox: 0, oy: 0, b: null, t: 0, kt: 0, late: 0, spin: 0, goal: null };
function drawBall(t, L) {
  const b = ballOf(S), dt = Math.min(60, t - bs.t), real = now(); bs.t = t; if (bs.b !== b) bs.late = b.by !== devId && real - b.t < 1000 ? Math.max(0, real - b.t) : 0; else bs.late *= Math.exp(-dt / 350); // おくれて とどいた ぶんは すこしずつ おいつく
  const ms = real - bs.late, q = ballAt(S, ms);
  if (bs.b !== b) { const far = Math.hypot(bs.x - q.x, bs.y - q.y); bs.ox = bs.b && far < 4 ? bs.x - q.x : 0; bs.oy = bs.b && far < 4 ? bs.y - q.y : 0; bs.b = b; } // ずれは なめらかに よせる
  const k = Math.exp(-dt / 130); bs.ox *= k; bs.oy *= k; const x = q.x + bs.ox, y = q.y + bs.oy; bs.spin += (x - bs.x) * 3.4; bs.x = x; bs.y = y;
  const g = rollOf(S, b).goal; if (g >= 0 && q.n >= g && bs.goal !== b) { bs.goal = b; if (ms - b.t < 4000) { confetti(x * T, y * T - 20, t); if (Math.hypot(x - P.x, y - P.y) < 13) { [523, 659, 784, 1047].forEach((h, n) => Sfx.tone(h, 0.18, 'triangle', 0.13, n * 0.09)); const who = b.by === devId ? myAv : others.get(b.by)?.av || ''; notice('⚽ ' + who + ' ゴール！'); } } }
  if (online && P.path.length && t - bs.kt > KICK_GAP && Math.hypot(x - P.x, y - P.y) < 0.6) { // あるいて ぶつかると ける
    let a = Math.atan2(y - P.y, x - P.x); if (Math.hypot(x - P.x, y - P.y) < 0.12) a = P.face < 0 ? Math.PI : 0;
    if (kickBall(S, { id: devId, x: P.x, y: P.y, in: -1 }, a, real, [x, y])) { bs.kt = t; send({ t: 'ball', v: S.ball.a, x: S.ball.x, y: S.ball.y }); kickSnd(b); }
  }
  const hop = q.go ? Math.abs(Math.sin((ms - b.t) / 105)) * Math.max(0, 13 - (ms - b.t) / 95) : 0;
  L.push([y + 0.12, () => { const X = x * T, Y = y * T; shadow(X, Y + 7, 11, 4); ctx.save(); ctx.translate(X, Y - 4 - hop); ctx.rotate(bs.spin); drawEmoji(ctx, '⚽', 0, 0, 24); ctx.restore(); }]);
}
function openForms() {
  closeMood(); moodBar = document.createElement('div'); moodBar.id = 'mood'; moodBar.className = 'hide'; const p = document.createElement('p'); p.textContent = '🌳 なにに へんしん する？'; moodBar.append(p);
  for (const [k, name] of Object.entries(Gd.FORMS)) {
    const b = document.createElement('button'); b.setAttribute('aria-label', name); if (k === (formOf(devId) || 'none')) b.style.boxShadow = '0 0 0 3px #3fae5a';
    if (k === 'none') { const e = document.createElement('span'); e.textContent = myAv; b.append(e); } else { const cv = document.createElement('canvas'), z = k === 'tree' || k === 'apple' ? 0.92 : k === 'lamp' || k === 'snowman' || k === 'bear' ? 1.15 : 1.5; cv.width = cv.height = 96; const keep = ctx; ctx = cv.getContext('2d'); ctx.scale(z, z); try { paintForm(k, 48 / z, (k === 'rock' || k === 'grass' || k === 'box' ? 50 : 72) / z, 0); } finally { ctx = keep; } b.append(cv); }
    b.onclick = () => { closeMood(); if (setMyLook('form', k)) { Sfx.pop(); if (k !== 'none') notice('🌳 へんしん！　とまると みつからないよ'); } }; moodBar.append(b);
  }
  { const b = document.createElement('button'); b.className = 'wide'; b.textContent = '👀 どうぶつを さがす'; b.onclick = () => { closeMood(); send({ t: 'seek', a: 'go' }); }; moodBar.append(b); }
  moodBar.style.bottom = innerHeight - bagEl.getBoundingClientRect().top + 8 + 'px'; document.body.append(moodBar);
}
function drawPlayer(x, y, av, col, wk, face, isMe, t, swing, pid) {
  { const f = S && P.inside < 0 && (x || y) && formOf(pid ?? devId); if (f) return drawForm(f, pid ?? devId, x, y, isMe, t); }
  const water = S && P.inside < 0 && !(x === 0 && y === 0) && Gd.spaAt(S, x / T, y / T); if (water) return drawBath(x, y, av, col, isMe, t, pid ?? devId, water);
  const ice = S && P.inside < 0 && !(x === 0 && y === 0) && paveAt(S, x / T, y / T)?.ice, run = ice ? 0.4 : Math.sin(wk * 3), bob = ice ? 0 : Math.abs(run) * 3;
  { const mp = !gliding && !ice && (pid || isMe) && moodPose(pid ?? devId, t); if (mp) { gliding = true; ctx.save(); ctx.translate(x, y - mp[1]); ctx.rotate(mp[0]); ctx.translate(-x, -y); try { drawPlayer(x, y, av, col, wk, face, isMe, t, swing, pid); } finally { ctx.restore(); gliding = false; } return; } }
  if (ice && !gliding) { const q = glide(pid ?? devId, t); gliding = true; ctx.save(); ctx.translate(x, y); ctx.rotate(q.lean); ctx.scale(q.spin, 1); ctx.translate(-x, -y); ctx.fillStyle = '#8296a8'; for (const k of [-1, 1]) ctx.fillRect(x + k * 7 - 6, y + 2, 12, 2.5); try { drawPlayer(x, y, av, col, wk, face, isMe, t, swing, pid); } finally { ctx.restore(); gliding = false; } return; }
  shadow(x, y + 2, 16, 6);
  if (isMe) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y + 2, 21 + Math.sin(t / 160) * 2, 8, 0, 0, TAU); ctx.stroke(); }
  for (const k of [-1, 1]) dot(x + k * 6 + run * k * 2, y - 2, 5, shade(col));
  bodyFill(pid ?? devId, col, x, y - 15 - bob, 12, 13);
  dot(x - 3, y - 18 - bob, 4, 'rgba(255,255,255,.35)');
  if (swing && t - swing < 260) { const a = (t - swing) / 260; ctx.save(); ctx.translate(x + face * 12, y - 22 - bob); ctx.rotate(face * (-1.2 + a * 2.2)); ctx.fillStyle = '#8a5a34'; ctx.fillRect(-2, -18, 4, 20); ctx.fillStyle = '#9aa3ad'; ctx.fillRect(-7 * face, -20, 9, 6); ctx.restore(); }
  drawEmoji(ctx, av, x, y - 36 - bob, 30); hatOn(pid ?? devId, x, y - 36 - bob, 1); if (baths.size) warmth(x, y - bob, t, pid ?? devId);
  { const id = pid ?? devId, k = lookOf(id)?.hold; if (k === 'kite') { if (P.inside < 0 && (x || y)) kites.push([id, x, y - bob, face]); else drawKite(ctx, 'v' + id, x, y, face, t, kitePic(id)); } else if (k && k !== 'none') { ctx.save(); ctx.translate(x, y - bob); drawHold(ctx, k, { s: face, c: col, t }); ctx.restore(); if (k === 'bubble' && P.inside < 0 && (x || y)) blow(id, x, y - bob, face, t); } }
  drawMood(pid??(isMe?devId:''),x+21,y-35,21,t);
}
function bodyFill(id, col, x, y, rx, ry) {
  const fit = lookOf(id)?.fit, wear = (f) => { if (!f) return; ctx.save(); ctx.translate(x, y); ctx.scale(rx / 12, ry / 13); f(ctx, performance.now()); ctx.restore(); }; if (FIT[fit]) { wear(FIT_BACK[fit]); return wear(FIT[fit]); }
  const pic = myPic(id, lookOf(id)?.cl); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
  if (pic) { ctx.save(); ctx.clip(); paintDesign(ctx, pic, x - ry, y - ry, ry * 2, ry * 2); ctx.restore(); }
}
function hatOn(id, x, y, k) { const h = lookOf(id)?.hat; if (!h || h === 'none') return; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); drawHat(ctx, h, colOf(id)); ctx.restore(); }
// そとの いす・ブランコに たちどまると すわる（つうしん なしで みんな おなじに みえる）
const seatAt = (x, y) => { const i = Math.floor(y) * V.W + Math.floor(x), c = S.garden.d.get(i); return c && SIT.includes(Gd.kindOf(c[0])) ? { i, k: Gd.kindOf(c[0]) } : null; };
const swingOf = (i, t) => Math.sin(t / 520 + i) * 13;
function drawSitting(q, id, av, t) {
  const x = (q.i % V.W + 0.5) * T + (q.k === 'swing' ? swingOf(q.i, t) : 0), y = Math.floor(q.i / V.W) * T + 40 - (q.k === 'stool' ? 24 : 27), c = colOf(id);
  bodyFill(id, c, x, y, 12, 13); for (const s of [-1, 1]) dot(x + s * 6, y + 13, 5, shade(c)); drawEmoji(ctx, av, x, y - 21 + Math.sin(t / 600) * 1.2, 30); hatOn(id, x, y - 21, 1);
  drawMood(id, x + 21, y - 20, 21, t);
}
const shade = (c) => { const n = parseInt(c.slice(1), 16), f = (v) => Math.max(0, Math.round(v * 0.72)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

function draw(t) {
  if (S && waves.size) band();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#3896cc'; ctx.fillRect(0, 0, SW, SH);
  if (life.sea.on) return life.sea.paint(t);
  if (!V) { const a = t / 300; for (let k = 0; k < 3; k++) dot(SW / 2 + (k - 1) * 30, SH / 2 + Math.sin(a + k) * 8, 8, '#fff'); drawEmoji(ctx, '🏝️', SW / 2, SH / 2 - 70, 80); return; }
  if (P.inside >= 0) { drawRoom(t); if (!snapping) hud(t); return; }
  if (away()) { const town = spotNow(); turn.s = seasonSet || R.season(now()); cold.on = coldSet ?? turn.s === 'winter'; woods[0].clear(); woods[1].clear(); town.paint(ctx, t); if (!town.ride && !snapping) hud(t); return; }
  // カメラ
  const {vw,vh,cx,cy} = camera();
  ctx.setTransform(dpr * Z, 0, 0, dpr * Z, dpr * (SW / 2 - cx * Z), dpr * (SH / 2 - cy * Z));
  const x0 = Math.max(0, Math.floor((cx - vw / 2) / T) - 1), x1 = Math.min(V.W, Math.ceil((cx + vw / 2) / T) + 1), y0 = Math.max(0, Math.floor((cy - vh / 2) / T) - 1), y1 = Math.min(V.H, Math.ceil((cy + vh / 2) / T) + 2);
  const air = skySet || R.skyAt(S, now()); turn.s = seasonSet || R.season(now()); cold.on = coldSet ?? turn.s === 'winter';
  Dw.setView(cv, cx - vw / 2, cy - vh / 2, cx + vw / 2, cy + vh / 2, dpr * Z, t); woods[0].clear(); woods[1].clear(); drawGround(x0, y0, x1, y1, t);
  const L = [], G_ = S.garden.d, nf = nightF(), busy = new Set();
  const seat = (x, y) => { const q = seatAt(x, y); if (q && !busy.has(q.i)) { busy.add(q.i); return q; } return null; };
  for (const q of shells()) { const X = (q.i % V.W + 0.5) * T, Y = (Math.floor(q.i / V.W) + 0.6) * T; if (q.v < Gd.SHELL_N) { ctx.save(); ctx.translate(X, Y); ctx.rotate(hr(q.i) * 2 - 1); Dw.still(ctx, 'shell' + q.v % 4, -12, -12, 24, 24, (g) => shell(g, 0, 0, 10, ['#ffc4b0', '#fff3e6', '#f5a9b8', '#ffd98f'][q.v % 4])); ctx.restore(); } else drawEmoji(ctx, '🍾', X, Y + Math.sin(t / 500) * 3, 26); if (Math.sin(t / 420 + q.v * 2) > 0.93) drawEmoji(ctx, '✨', X + 10, Y - 12, 14); }
  plaza(ctx, V, T, L, drawEmoji);
  trip.draw(ctx,t,L);
  drawPaves(ctx, S, x0, y0, x1, y1, lookOf);
  if (S.garden.p.size) { const got = tread(S, devId, P.x, P.y, t, Sfx, 0); if (got) raced(got); for (const [k, o] of others) if (!(o.in >= 0) && !at.has(k)) tread(S, k, o.x, o.y, t, Sfx, Math.hypot(o.x - P.x, o.y - P.y)); drawPlay(ctx, S, t); }
  if (tinted()) {
    const day = R.dayOf(now()); drawPiles(ctx, V, x0, y0, x1, y1, day);
    if (kick(V, P.x, P.y, day)) { Sfx.noise(0.22, 0.09, 3800, 0, 'highpass'); mate.leaf(); }
    for (const [k, o] of others) if (!(o.in >= 0)) kick(V, o.x, o.y, day, k);
  }
  if (cold.on) drawSteps(ctx, t, air.k === 'snow' ? air.f : 0, [x0 * T, y0 * T, x1 * T, y1 * T]);
  life.draw(ctx, t, L, snowy); mate.draw(ctx, t, L); drawSeek(t, L); drawBall(t, L);
  if (mark && t - mark.t < 600) { const i = mark.i, a = 1 - (t - mark.t) / 600; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(i % V.W * T + 3, Math.floor(i / V.W) * T + 3, T - 6, T - 6, 10); ctx.stroke(); }
  // ものと ひとを 足もとの Y 座標で奥から順に描く
  for (let y = y0 - R.SHOP_H; y < y1; y++) for (let x = x0 - R.SHOP_W; x < x1; x++) { // おおきい ものは ひだりうえの ますで かく（がめんの そとでも）
    if (x < 0 || y < 0) continue; const i = y * V.W + x, o = V.o[i];
    if (x >= x0 - 1 && G_.has(i)) { const k = Gd.kindOf(G_.get(i)[0]); L.push([y + (k === 'pond' ? 0.05 : SIT.includes(k) ? 0.4 : 0.83), () => drawDecor(ctx, S, i, t, nf, lookOf, busy.has(i) ? swingOf(i, t) : 0)]); }
    if (!o) continue; if (V.house.has(i)) L.push([y + R.HOUSE_H - 0.3, () => drawHouse(i, t)]);
    else if (o === R.O.SHOP) { if (V.o[i - 1] !== R.O.SHOP && V.o[i - V.W] !== R.O.SHOP) L.push([y + R.SHOP_H - 0.4, () => drawShop(i)]); }
    else if (o === R.O.FOUNT) { if (V.o[i - 1] !== R.O.FOUNT && V.o[i - V.W] !== R.O.FOUNT) L.push([y + 1.6, () => drawFount(i, t)]); }
    else if (o !== R.O.HOUSE && x >= x0 && y >= y0) L.push([y + (o === R.O.CROP ? 0.3 : 0.6), i]);
  }
  const site=R.benchSite(V);
  L.push([site.y,()=>drawBench(ctx,site,T,bench,t,drawEmoji)]);
  function sitter(slot,id,av){
    const x=(site.x+ (slot? .46:-.46))*T,y=site.y*T-15;
    L.push([site.y+.1,()=>{bodyFill(id,colOf(id),x,y-8,13,13);for(const dx of [-7,7])dot(x+dx,y+2,5,shade(colOf(id)));drawEmoji(ctx,av,x,y-28,30);hatOn(id,x,y-28,1);
      drawMood(id,x+19,y-23,20,t);
    }]);
  }
  for (const [lx, ly] of lamps()) L.push([ly + 12 / T, () => drawLamp(lx, ly)]);
  const tn = now(), villagers = R.VILL.slice(0, R.villN(V)).map((_, v) => R.villHome(V, v, tn) >= 0 ? null : R.villPos(V, v, tn)); // いえに あそびに いって いる ときは null
  const dancers = [...waves].filter(([, w]) => w.k === 4 && t - w.t < 6000).map(([id]) => id === devId ? P : others.get(id)).filter(Boolean);
  villagers.forEach((q, v) => { if (!q) return; if (dancers.length && t - vjump[v] > 620 && dancers.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 5)) vjump[v] = t; // いっしょに はねる
    if (S.garden.p.size) tread(S, 'v' + v, q.x, q.y, t, Sfx, Math.hypot(q.x - P.x, q.y - P.y) + 4); L.push([q.y, () => drawVill(v, q, t)]); }); // どうぶつも おとを ならす（すこし ちいさく）
  for (const [id, o] of others) { const [x, y] = lerpBuf(o, t); if (o.in >= 0 || at.has(id)) continue; if(o.h===-1&&o.social?.key==='bench'){sitter(o.social.slot,id,o.av);continue} if (t - (o.mt || 0) > 260 && !formOf(id)) { const q = seat(x, y); if (q) { L.push([y, () => drawSitting(q, id, o.av, t)]); continue; } } L.push([y, () => drawPlayer(x * T, y * T, o.av, colOf(id), o.wk || 0, o.face || 1, false, t,undefined,id)]); }
  if (ghost && P.mode==='build') { const g = ghost, X = g.i % V.W * T, Y = Math.floor(g.i / V.W) * T; ctx.fillStyle = g.ok ? 'rgba(120,255,140,.35)' : 'rgba(255,90,90,.35)'; ctx.strokeStyle = g.ok ? '#fff' : '#ff5a5a'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.roundRect(X + 3, Y + 3, R.HOUSE_W * T - 6, R.HOUSE_H * T - 6, 12); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
  if(ghost&&P.mode==='build'){
    const a=ghost.i,x=a%V.W*T,y=Math.floor(a/V.W)*T;
    ctx.save();ctx.globalAlpha=.62;
    ctx.strokeStyle=ghost.ok?'white':'#e4332d';ctx.lineWidth=4;ctx.setLineDash([7,7]);ctx.strokeRect(x-T,y-T,6*T,6*T);ctx.setLineDash([]);
    if(ghost.ok)drawHouse(a,t,{own:devId});
    else for(let j=-1;j<5;j++)for(let k=-1;k<5;k++){
      const i=a+j*V.W+k;
      if(V.o[i]||V.g[i]!==R.G.GRASS)dot(x+(k+.5)*T,y+(j+.5)*T,12,'#ff4949');
    }
    drawEmoji(ctx,'⬆️',x+2*T,y+3.55*T,34);ctx.restore();
  }
  if(seated!==null)sitter(seated,devId,myAv);
  else { const q = !formOf(devId) && !P.path.length && !(P.swing && t - P.swing < 260) && seat(P.x, P.y); if (q) L.push([P.y, () => drawSitting(q, devId, myAv, t)]); else L.push([P.y, () => drawPlayer(P.x * T, P.y * T, myAv, colOf(devId), P.wk, P.face, true, t, P.swing)]); }
  L.sort((a, b) => a[0] - b[0]); for (const [y, f] of L) if (y > V.H || (y > y0 - 4 && y < y1 + 8)) typeof f === 'number' ? drawObj(f, t, tn) : f(); /* がめんの うえ・したに はずれた ものは かかない */ for (const [id, x, y, s] of kites.splice(0)) drawKite(ctx, id, x, y, s, t, kitePic(id)); drawNotes(ctx, S, t); { const n = drawBubbles(ctx, t, [[devId, P.x * T, P.y * T], ...[...others].filter(([, o]) => !(o.in >= 0)).map(([id, o]) => [id, o.x * T, o.y * T])]); if (n && !snapping) popSnd(0.4); } drawRace(ctx, t); drawSteam(ctx, S, x0, y0, x1, y1, t);
  if (!cold.on && !air.f) drawBugs(t, false);
  night(t, x0, y0, x1, y1, cx, cy, vw, vh);
  if (!cold.on && !air.f) drawBugs(t, true);
  if (tinted()) { drawAir(ctx, t); if (!air.f) { ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawFall(ctx, t, SW, SH, cx * Z, cy * Z); ctx.restore(); } }
  if (air.f || air.bow) { ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawSky(ctx, t, air, SW, SH, cx * Z, cy * Z, nightF()); ctx.restore(); }
  ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); mate.sky(ctx, t, SW, SH); ctx.restore();
  { const g = R.festOpen(V.fest, tn) ? 0.85 : trip.skyBusy(t) ? 0.8 : 0; festDark += (g - festDark) * 0.05; if (Math.abs(g - festDark) < 0.01) festDark = g; }
  trip.sky(ctx, t, cx, cy, vw, vh);
  villagers.forEach((q, v) => q && drawVillBubble(v, q, t));
  for (const i of V.hp.keys()) { const x = i % V.W, y = Math.floor(i / V.W); if (x >= x0 && x < x1 && y >= y0 && y < y1) hpBar(i, tn); }
  for (const f of fx) { ctx.globalAlpha = Math.min(1, f.life * 2.5); dot(f.x, f.y, 4, f.c); } ctx.globalAlpha = 1;
  for (const p of hearts) if (!p.room) { ctx.globalAlpha = Math.min(1, p.life * 2); drawEmoji(ctx, '💕', p.x, p.y - (1.2 - p.life) * 50, 22); } ctx.globalAlpha = 1;
  for (const p of pop) { ctx.globalAlpha = Math.min(1, p.life * 2); const py=p.y-(1.4-p.life)*40; if(p.e==='🪙')drawCoin(ctx,p.x-10,py,26);else drawEmoji(ctx,p.e,p.x-10,py,26); ctx.font = '900 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.strokeText('+' + p.n, p.x + 6, p.y + 6 - (1.4 - p.life) * 40); ctx.fillStyle = '#fff'; ctx.fillText('+' + p.n, p.x + 6, p.y + 6 - (1.4 - p.life) * 40); } ctx.globalAlpha = 1;
  if (!snapping) hud(t);
}
let snapping = false, skySet = null, coldSet = null, seasonSet = null;
// ゆきの つもって いる ところ（あしあとが つく）
const snowy = (x, y) => { const i = Math.floor(y) * V.W + Math.floor(x); return V.g[i] === R.G.GRASS && !S.garden.p.has(i) || !!V.farmland?.has(i) || !!V.grove?.has(i); };
function lerpBuf(o, t) { // ほかの ひとは 0.15びょう まえの いちを なめらかに
  const tt = t - 170, b = o.buf; let x = b[b.length - 1][1], y = b[b.length - 1][2];
  for (let k = b.length - 1; k > 0; k--) if (b[k - 1][0] <= tt) { const [t0, x0, y0] = b[k - 1], [t1, x1, y1] = b[k], u = Math.min(1, (tt - t0) / Math.max(1, t1 - t0)); x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * u; break; }
  const d = Math.hypot(x - o.x, y - o.y); if (d > 0.001) { o.mt = t; o.wk = (o.wk || 0) + d; if (Math.abs(x - o.x) > 0.001) o.face = x > o.x ? 1 : -1; } o.x = x; o.y = y; return [x, y];
}
// うえの おかね・おなか。せまい がめんでは シェルの ボタン（🏠・🔊）の したに さげる
function hudGeo() { const s = Math.min(1.15, Math.max(0.8, SW / 900)), top = SW < 620 ? 66 : 14; return { s, y: top + 24 * s, bottom: top + 48 * s }; }
let hungerBox;
function hud(t) { // なかみが かわった ときだけ かきなおす
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { s, y } = hudGeo();
  const money = String(Vme.money), w = (150 + money.length * 14) * s, x = SW < 620 ? 12 : SW / 2 - (w + 164 * s) / 2; // せまい ときは ひだりに よせる（みぎうえは かぞくの しるし）
  const hx = x + w + 14 * s, hw = 150 * s, f = Vme.hun / 100, bw = hw - 62 * s; hungerBox = { hx, hw, y, r: 24 * s };
  const cy=y+41*s, cx=x+(w+164*s)/2, fo=R.festOpen(S.fest,now()), ev=R.festBig(S.fest,now())?{day:'🏮',icon:'',name:'おおまつり'}:R.weekEvent(now());
  const air=skySet||R.skyAt(S,now());
  const sleeping=P.inside>=0&&IP.pose?.k==='sleep';
  const sign = air.k==='snow'?'❄️':air.k==='rain'?'🌧️':nightF()>.5?'🌙':air.bow>.3?'🌈':'☀️', say = sleeping?(Vme.hun>=100?'おなか いっぱい！':'かいふく ちゅう '+Math.floor(Vme.hun)+' / 100'):fo&&R.festBig(S.fest,now())?'🏮 おおまつり '+mmss(R.festEnd(S.fest,now())-now()):ev.day+'・'+ev.icon+ev.name+' '+R.untilMorning(now()), blink = f <= 0.15 && Math.sin(t / 150) > 0;
  Dw.still(ctx, 'hud', x - 6, y - 26 * s, w + 164 * s + 12, 86 * s, (g) => { const keep = ctx; ctx = g; try { paintHud(); } finally { ctx = keep; } }, [money, Math.round(bw * f), blink, sign, say, x, s, coinReady()].join());
  function paintHud() {
  ctx.fillStyle = 'rgba(255,250,235,.88)'; ctx.beginPath(); ctx.roundRect(x, y - 24 * s, w, 48 * s, 24 * s); ctx.fill();
  drawCoin(ctx, x + 26 * s, y, 28 * s); ctx.font = `900 ${26 * s}px system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#6b4a12'; ctx.fillText(money, x + 48 * s, y + 1);
  // おなか
  ctx.fillStyle = 'rgba(255,250,235,.88)'; ctx.beginPath(); ctx.roundRect(hx, y - 24 * s, hw, 48 * s, 24 * s); ctx.fill();
  drawEmoji(ctx, '🍙', hx + 25 * s, y, 26 * s); 
  ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.roundRect(hx + 48 * s, y - 8 * s, bw, 16 * s, 8 * s); ctx.fill();
  ctx.fillStyle = f > 0.4 ? '#ffb347' : f > 0.15 ? '#ff8a4a' : (blink ? '#ff4a4a' : '#ff9a9a'); ctx.beginPath(); ctx.roundRect(hx + 48 * s, y - 8 * s, Math.max(8 * s, bw * f), 16 * s, 8 * s); ctx.fill();
  const bw2=264*s;
  ctx.fillStyle='rgba(255,250,235,.91)';ctx.beginPath();ctx.roundRect(cx-bw2/2,cy-14*s,bw2,28*s,14*s);ctx.fill();
  drawEmoji(ctx,sign,cx-bw2/2+18*s,cy,18*s);
  ctx.font='800 '+14.5*s+'px system-ui';ctx.fillStyle='#68421e';ctx.textAlign='center';
  ctx.fillText(say,cx+12*s,cy);
  ctx.textBaseline = 'alphabetic';
  }
  if (!online) { dot(SW - 110, y, 20, 'rgba(255,255,255,.85)'); drawEmoji(ctx, '⏳', SW - 110, y, 24); }
}

// ---- いえ（しまの うえ） ----
let ghost = null;
const tip=document.querySelector('#tip'),project=document.querySelector('#project'),confirmBar=document.querySelector('#confirm');
let guide=null, tipTimer, plan=null, lots=[], lot=0, focus=null, pendingFurniture=null;
function notice(text){
  moneyText(tip,text);tip.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>tip.hidden=true,2600);
}
function announceBench(){
  if(!bench||!R.complete(bench))return;
  const key='shima-bench-'+room+'-'+S.seed;
  if(localStorage.getItem(key))return;
  localStorage.setItem(key,'1');notice('✨ ふんすいの よこに ベンチが できたよ！');Sfx.chime();
}
function showProject(){
  const done=R.complete(bench);
  project.hidden=false;
  project.innerHTML='<strong>🔨 みんなの ベンチ</strong>';
  for(const [k,n] of Object.entries(R.benchCost)){
    const button=document.createElement('button'),count=Vme.bag[k]||0;
    button.className='material '+k;
    button.innerHTML=R.ITEMS[k].e+'<span>'+Array.from({length:n},(_,i)=>'<i class="'+(i<bench[k]?'filled':'')+'"></i>').join('')+'</span><small>'+bench[k]+'/'+n+'</small><small>🎒'+count+'</small>';
    button.disabled=!count||bench[k]>=n;
    button.onclick=()=>{button.disabled=true;send({t:'donate',k,slot:bench[k]})};
    project.append(button);
  }
  const status=document.createElement('small');
  status.textContent=Object.values(bench.by).join(' ') || '🪵 ← にし　　ひがし → 🪨';
  project.append(status);
  const close=document.createElement('button');close.textContent=done?'すわる':'×';
  close.onclick=()=>{project.hidden=true;if(done)sendPose(0,0)};project.append(close);
}
function resetPlan(){
  plan=null;ghost=null;focus=null;pendingFurniture=null;confirmBar.hidden=true;
}
function confirmAction(label,go,valid=true){
  plan=go;confirmBar.hidden=false;
  confirmBar.querySelector('span').textContent=label;confirmBar.lastElementChild.disabled=!valid;
}
confirmBar.firstElementChild.onclick=()=>{life.cancel();resetPlan();P.mode='hand';bagUi()};
confirmBar.lastElementChild.onclick=()=>{if(online&&plan)plan()};
function previewLot(i){
  P.path=[];P.task=null;
  const ok=R.canBuild(V,i);
  ghost={i,ok,t:performance.now()};
  focus={x:i%V.W+2,y:Math.floor(i/V.W)+1.5};
  confirmAction(ok?'ここに たてる？':'あいている ところへ',()=>{
    if(!R.canBuild(V,i)){previewLot(i);return}
    resetPlan();P.mode='hand';bagUi();
    setTask({a:'build',i:i+(R.HOUSE_H-1)*V.W+1,h:i,ex:R.houseTiles(V,i),k:'house',r:R.REACH+.6});
    if(!P.task)notice('ここまで いけないよ');
  },ok);
}
function suggestLot(){
  if(P.mode!=='build'||!lots.length){
    const dist=(i,j)=>Math.hypot(i%V.W-j%V.W,Math.floor(i/V.W)-Math.floor(j/V.W));
    const origin=Math.floor(P.y)*V.W+Math.floor(P.x);
    const all=Array.from(V.g.keys()).filter(i=>R.canBuild(V,i)).sort((a,b)=>dist(a,origin)-dist(b,origin));
    lots=[];lot=0;
    for(const i of all){if(lots.every(j=>dist(i,j)>8))lots.push(i);if(lots.length===3)break}
  }else lot=(lot+1)%lots.length;
  P.mode='build';bagUi();
  if(lots.length){previewLot(lots[lot]);notice('🏠 で ほかの ばしょへ')}
  else notice('まず きや いわを どけよう');
}
function tradeItem(k,p,buy,run){
  const panel=shopEl.querySelector('.trade'),it=R.ITEMS[k],before=Vme.money;
  // まとめて うる・かう（1こ・5こ・ぜんぶ）。うるほど さがる ねだんも あわせて けいさんする
  const have=Vme.bag[k]||0, total=c=>buy?p*c:R.sellValue(V,k,c), most=buy?(it.seed||it.food?Math.min(24,Math.floor(before/p)):1):have;
  const counts=[...new Set([1,5,most])].filter(c=>c===1||c>0&&c<=most).sort((a,b)=>a-b);let count=1;
  panel.hidden=false;panel.innerHTML='<section><div></div><p class="sum" style="margin:4px"></p>'+(counts.length>1?'<nav>'+counts.map(c=>'<button data-c="'+c+'">'+(c===most&&!buy?'ぜんぶ ':'')+'×'+c+'</button>').join('')+'</nav>':'')+'<button>×</button><button class="go">'+(buy?'かう':'うる')+'</button></section>';
  const show=()=>{panel.querySelector('.sum').innerHTML=coinHTML+' '+before+' → '+(before+(buy?-1:1)*total(count));for(const b of panel.querySelectorAll('nav button'))b.style.outline=+b.dataset.c===count?'4px solid #f2a93b':'none'};
  for(const b of panel.querySelectorAll('nav button'))b.onclick=()=>{count=+b.dataset.c;show();Sfx.pop()};
  show();
  const pic=panel.querySelector('div');pic.append(it.fur||it.deco||it.seed?A.itemIcon(k,it):it.e);
  panel.querySelector('section>button').onclick=()=>panel.hidden=true;
  const yes=panel.querySelector('.go');yes.disabled=buy&&p>before;
  if(yes.disabled)yes.textContent='たりない';
  yes.onclick=()=>{
    panel.hidden=true;
    if(!online||before!==Vme.money||(!buy&&(R.price(V,k)!==p||!(Vme.bag[k]>=count)))){notice('ねだんを たしかめてね');return}
    if(buy){
      const copy=it.fur||it.deco||it.seed?A.itemIcon(k,it):document.createElement('span');
      if(!it.fur&&!it.deco&&!it.seed&&!it.art)copy.textContent=it.e;
      copy.style.cssText='position:fixed;left:calc(50% - 25px);top:45%;width:50px;height:50px;font-size:32px;z-index:48;pointer-events:none';
      document.body.append(copy);copy.animate([{transform:'scale(1.5)'},{transform:'translateY(42vh) scale(.5)'}],450).onfinish=()=>copy.remove();
    }
    run(count)
  }
}

function drawHouse(a, t,h=V.house.get(a)) {
  const X = a % V.W * T, Y = Math.floor(a / V.W) * T, c = colOf(h.own), n = nightF(), HW = R.HOUSE_W * T, HH = R.HOUSE_H * T;
  shadow(X + HW / 2, Y + HH - 2, HW * 0.54, 16);
  // かべ（いたばり）と どだい
  const wl = X + 14, wr = X + HW - 14, wt = Y + 34, wb = Y + HH - 4;
  const lk = lookOf(h.own) || {}, roof = lk.roof, rc = roof === undefined ? c : typeof roof === 'number' ? Gd.ROOFS[roof] : mainColor(designOf(lk, +roof[1]));
  ctx.fillStyle = Gd.WALLS[lk.wall || 0]; ctx.beginPath(); ctx.roundRect(wl, wt, wr - wl, wb - wt, 8); ctx.fill();
  ctx.fillStyle = 'rgba(170,120,60,.12)'; for (let yy = wt + 30; yy < wb - 16; yy += 15) ctx.fillRect(wl, yy, wr - wl, 2);
  ctx.fillStyle = '#d9bf95'; ctx.fillRect(wl, wb - 16, wr - wl, 16); ctx.fillStyle = '#c4a67a'; for (let xx = wl + 16; xx < wr; xx += 26) ctx.fillRect(xx, wb - 16, 2, 16);
  // まど（よるは あかるい）と はなばこ
  for (const wx of [X + 26, X + HW - 70]) {
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(wx - 4, Y + 64, 52, 44, 5); ctx.fill();
    ctx.fillStyle = n > 0.3 ? '#ffd98a' : '#bfe6ff'; ctx.fillRect(wx, Y + 68, 44, 36);
    if (n <= 0.3) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(wx + 6, Y + 100); ctx.lineTo(wx + 20, Y + 72); ctx.lineTo(wx + 27, Y + 72); ctx.lineTo(wx + 13, Y + 100); ctx.fill(); }
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(wx + 21, Y + 68, 3, 36); ctx.fillRect(wx, Y + 85, 44, 3);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(wx, Y + 68); ctx.lineTo(wx + 14, Y + 68); ctx.lineTo(wx, Y + 94); ctx.fill(); ctx.beginPath(); ctx.moveTo(wx + 44, Y + 68); ctx.lineTo(wx + 30, Y + 68); ctx.lineTo(wx + 44, Y + 94); ctx.fill();
    ctx.fillStyle = '#a0683a'; ctx.beginPath(); ctx.roundRect(wx - 6, Y + 108, 56, 12, 4); ctx.fill();
    for (let k = 0; k < 5; k++) { dot(wx + 2 + k * 10, Y + 106, 6, '#5fb84f'); dot(wx + 2 + k * 10, Y + 104, 3.5, ['#ff7a8a', '#ffd23f', '#ff9ad5', '#fff', '#ff8a4a'][(k + a) % 5]); }
  }
  // ドア と ランプ
  const dx = X + HW / 2;
  ctx.fillStyle = '#c4a67a'; ctx.fillRect(dx - 26, wb - 6, 52, 8);
  ctx.fillStyle = Gd.DOORS[lk.door || 0]; ctx.beginPath(); ctx.roundRect(dx - 19, wb - 62, 38, 58, [19, 19, 0, 0]); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(dx - 12, wb - 50, 8, 40); ctx.fillRect(dx + 4, wb - 50, 8, 40); dot(dx + 11, wb - 30, 3, '#ffd23f');
  ctx.fillStyle = c; dot(dx, wb - 46, 6, c);
  ctx.fillStyle = '#4b4f5a'; ctx.fillRect(dx + 28, wb - 66, 4, 12); ctx.fillStyle = n > 0.3 ? '#ffe9a0' : '#f4f0e0'; ctx.beginPath(); ctx.roundRect(dx + 24, wb - 56, 12, 14, 3); ctx.fill();
  // えんとつ と けむり
  ctx.fillStyle = '#b5654a'; ctx.fillRect(X + HW - 58, Y - 40, 20, 44); ctx.fillStyle = '#9a5038'; ctx.fillRect(X + HW - 61, Y - 44, 26, 8);
  if (n > 0.2 || Math.floor(t / 4000 + a) % 3 === 0) for (let k = 0; k < 3; k++) { const u = (t / 2200 + k / 3 + a * 0.13) % 1; ctx.globalAlpha = 0.5 * (1 - u); dot(X + HW - 48 + Math.sin(u * 6 + k) * 7, Y - 48 - u * 50, 7 + u * 10, '#fff'); } ctx.globalAlpha = 1;
  // やね（もちぬしの いろ）
  const lv = h.lv || 0;
  ctx.fillStyle = shade(rc); ctx.beginPath(); ctx.moveTo(X - 12, Y + 52); ctx.lineTo(X + 26, Y - 26); ctx.lineTo(X + HW - 26, Y - 26); ctx.lineTo(X + HW + 12, Y + 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rc; ctx.beginPath(); ctx.moveTo(X - 7, Y + 45); ctx.lineTo(X + 28, Y - 20); ctx.lineTo(X + HW - 28, Y - 20); ctx.lineTo(X + HW + 7, Y + 45); ctx.closePath(); ctx.fill();
  if (typeof roof === 'string') { ctx.save(); ctx.clip(); paintDesign(ctx, designOf(lk, +roof[1]), X - 7, Y - 20, HW + 14, 65, 65); ctx.restore(); }
  ctx.strokeStyle = 'rgba(255,255,255,.26)'; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 5; k++) { const yy = Y - 10 + k * 12; ctx.moveTo(X + 24 - k * 6.5, yy); ctx.lineTo(X + HW - 24 + k * 6.5, yy); } ctx.stroke();
  roofSnow(ctx, X + 28, X + HW - 28, Y - 20, X - 7, X + HW + 7, Y + 45, 0.36);
  if (lv >= 2) {
    // Lv.3: 2階ふうの屋根窓と金飾り
    ctx.fillStyle = '#fff4df'; ctx.beginPath(); ctx.roundRect(X + HW / 2 - 22, Y - 4, 44, 34, [10, 10, 4, 4]); ctx.fill();
    ctx.fillStyle = n > 0.3 ? '#ffd98a' : '#bfe6ff'; ctx.fillRect(X + HW / 2 - 14, Y + 4, 28, 20);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(X + HW / 2 - 1, Y + 4, 3, 20); ctx.fillRect(X + HW / 2 - 14, Y + 13, 28, 3);
    drawEmoji(ctx, '👑', X + HW / 2, Y - 50, 24);
  } else if (lv === 1) {
    // Lv.2: 星のエンブレム
    drawEmoji(ctx, '⭐', X + HW / 2, Y + 14, 22);
  }
  // もちぬしの はた
  const av = avOf.get(h.own); dot(X + HW / 2, Y - 26, 19, '#fff'); if (av) drawEmoji(ctx, av, X + HW / 2, Y - 26, 28);
  // ゆうびんうけ
  const mx = X + HW - 4, my = Y + HH + 6; ctx.fillStyle = '#8a5a34'; ctx.fillRect(mx - 2, my - 26, 4, 28); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(mx - 11, my - 40, 22, 16, [8, 8, 2, 2]); ctx.fill();
  // なかに いる ひと
  const inn = [...others].filter(([, o]) => o.in === a).map(([, o]) => o.av); if (P.inside === a) inn.push(myAv);
  inn.forEach((e, k) => { const bx = X + HW + 10 + k * 24, by = Y + 12 + Math.sin(t / 300 + k) * 2; dot(bx, by, 13, 'rgba(255,255,255,.9)'); drawEmoji(ctx, e, bx, by, 18); });
}
// おみせ（SHOP_W×SHOP_H）
function drawShop(i) {
  const n = nightF() > 0.3 ? 1 : 0, w = R.SHOP_W * T + 48, h = R.SHOP_H * T + 84; ctx.save(); ctx.translate(i % V.W * T, Math.floor(i / V.W) * T);
  Dw.still(ctx, 'shop', -24, -62, w, h, (g) => { const keep = ctx; ctx = g; try { paintShop(n); } finally { ctx = keep; } }, [n, cold.on, coinReady()].join()); ctx.restore();
}
function paintShop(n) {
  const X = 0, Y = 0, SW_ = R.SHOP_W * T, SH_ = R.SHOP_H * T, cx = X + SW_ / 2;
  shadow(cx, Y + SH_ - 2, SW_ * 0.54, 16);
  const wl = X + 12, wr = X + SW_ - 12, wt = Y + 22, wb = Y + SH_ - 4;
  ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.roundRect(wl, wt, wr - wl, wb - wt, 8); ctx.fill();
  ctx.fillStyle = '#e6c99a'; ctx.fillRect(wl, wb - 14, wr - wl, 14);
  // やね
  ctx.fillStyle = '#b8443b'; ctx.beginPath(); ctx.moveTo(X - 10, Y + 30); ctx.lineTo(X + 30, Y - 30); ctx.lineTo(X + SW_ - 30, Y - 30); ctx.lineTo(X + SW_ + 10, Y + 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9544a'; ctx.beginPath(); ctx.moveTo(X - 5, Y + 24); ctx.lineTo(X + 32, Y - 24); ctx.lineTo(X + SW_ - 32, Y - 24); ctx.lineTo(X + SW_ + 5, Y + 24); ctx.closePath(); ctx.fill();
  roofSnow(ctx, X + 32, X + SW_ - 32, Y - 24, X - 5, X + SW_ + 5, Y + 24, 0.5);
  // しまもようの ひさし
  const nA = 12, aw = (wr - wl + 16) / nA;
  for (let k = 0; k < nA; k++) { const ax = wl - 8 + k * aw; ctx.fillStyle = k % 2 ? '#fff' : '#ff8a7a'; ctx.beginPath(); ctx.moveTo(ax, Y + 30); ctx.lineTo(ax + aw, Y + 30); ctx.lineTo(ax + aw, Y + 46); ctx.arc(ax + aw / 2, Y + 46, aw / 2, 0, Math.PI); ctx.fill(); }
  // かざりまど（くだもの と はこ）
  for (const wx of [X + 24, X + SW_ - 96]) {
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(wx - 4, Y + 62, 80, 52, 6); ctx.fill();
    ctx.fillStyle = n > 0.3 ? '#ffe1a0' : '#cdeeff'; ctx.fillRect(wx, Y + 66, 72, 44);
    ctx.fillStyle = '#c99a62'; ctx.fillRect(wx + 4, Y + 96, 64, 12);
    for (let k = 0; k < 4; k++) dot(wx + 14 + k * 15, Y + 92, 7, ['#e8453c', '#ffb030', '#7cc94e', '#e8453c'][k]);
  }
  // ドア
  ctx.fillStyle = '#c9a874'; ctx.fillRect(cx - 30, wb - 4, 60, 8);
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(cx - 24, wb - 66, 48, 62, [10, 10, 0, 0]); ctx.fill();
  ctx.fillStyle = n > 0.3 ? '#ffe9a0' : '#bfe6ff'; ctx.fillRect(cx - 18, wb - 58, 15, 26); ctx.fillRect(cx + 3, wb - 58, 15, 26); dot(cx + 16, wb - 24, 3, '#ffd23f');
  // かんばん
  dot(cx, Y - 30, 24, '#fff'); ctx.strokeStyle = '#d9544a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, Y - 30, 24, 0, TAU); ctx.stroke(); drawCoin(ctx, cx, Y - 30, 32);
  // みせさきの たる
  for (const bx of [X + 4, X + SW_ - 4]) { ctx.fillStyle = '#a0683a'; ctx.beginPath(); ctx.roundRect(bx - 14, wb - 30, 28, 32, 6); ctx.fill(); ctx.fillStyle = '#6b4428'; ctx.fillRect(bx - 14, wb - 22, 28, 3); ctx.fillRect(bx - 14, wb - 8, 28, 3); for (let k = 0; k < 3; k++) dot(bx - 8 + k * 8, wb - 32, 6, bx < cx ? '#ffb030' : '#e8453c'); }
}
// ひろばの ふんすい（2×2）
function drawFount(i, t) {
  const X = i % V.W * T + T, Y = Math.floor(i / V.W) * T + T * 1.1;
  shadow(X, Y + 30, T * 1.02, 16);
  ctx.fillStyle = '#b9b2a6'; ctx.beginPath(); ctx.ellipse(X, Y + 14, T * 0.98, T * 0.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#d8d2c6'; ctx.beginPath(); ctx.ellipse(X, Y + 4, T * 0.98, T * 0.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5ab4e8'; ctx.beginPath(); ctx.ellipse(X, Y + 4, T * 0.82, T * 0.38, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let k = 0; k < 2; k++) { const u = (t / 1600 + k / 2) % 1; ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.ellipse(X, Y + 4, T * (0.2 + u * 0.55), T * (0.09 + u * 0.25), 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
  ctx.fillStyle = '#cfc8bb'; ctx.fillRect(X - 7, Y - 34, 14, 38); ctx.fillStyle = '#d8d2c6'; ctx.beginPath(); ctx.ellipse(X, Y - 34, 22, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#7cc8f0'; ctx.beginPath(); ctx.ellipse(X, Y - 35, 17, 5, 0, 0, TAU); ctx.fill();
  for (let k = 0; k < 10; k++) { const u = (t / 900 + k / 10) % 1, ang = k / 10 * TAU, r = 6 + u * 34; ctx.globalAlpha = 0.85 * (1 - u); dot(X + Math.cos(ang) * r, Y - 40 - Math.sin(u * Math.PI) * 26 + u * 40 + Math.sin(ang) * r * 0.35, 3.2, '#e6f6ff'); } ctx.globalAlpha = 1;
}
function built(a) {
  const X = (a % V.W + R.HOUSE_W / 2) * T, Y = (Math.floor(a / V.W) + 1) * T;
  for (let k = 0; k < 30; k++) fx.push({ x: X + (Math.random() - 0.5) * 60, y: Y - 20, vx: (Math.random() - 0.5) * 420, vy: -200 - Math.random() * 300, c: COL[k % COL.length], life: 1.1 });
  Sfx.yay();
}

// ---- よる と ひる ----
const hourQ = new URLSearchParams(location.search).get('hour');
let hourSet = hourQ !== null ? +hourQ : null;
function hourNow() { return hourSet ?? R.islandHour(now()); }
const mmss = (ms) => Math.floor(ms / 60e3) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
const ramp = (h, a, b) => Math.max(0, Math.min(1, (h - a) / (b - a)));
let festDark = 0; // おまつりと 花火の あいだは よるの くらさ
function nightF() { const h = hourNow(); return Math.max(festDark, h >= 12 ? ramp(h, 17.5, 19.5) : 1 - ramp(h, 4.5, 6.5)); }
function duskF() { const h = hourNow(); return Math.max(0, 1 - Math.abs(h - 17.8) / 1.4, 1 - Math.abs(h - 5.6) / 1.1); }
function tintCol(n, d, k = 1) { return mix(mix('#ffffff', '#ffc596', d * 0.8 * k), '#4b58a6', n * k); }
// ひろばの がいとう
function lamps() {
  const cx = Math.floor(V.W / 2), cy = Math.floor(V.H / 2), out = [];
  for (const [dx, dy] of [[-4, -6], [4, -6], [-8, -1], [7, -1], [-6, 4], [5, 4], [-2, 6], [1, 6]]) { const x = cx + dx, y = cy + dy, i = y * V.W + x; if (V.g[i] === R.G.PLAZA && !V.o[i]) out.push([x + 0.5, y + 0.5]); }
  return out;
}
function drawLamp(x, y) { const n = nightF() > 0.3; Dw.stamp(ctx, 'lamp', x * T, y * T, -12, -66, 24, 84, (g) => paintLamp(g, n), n); }
function paintLamp(ctx, n) {
  const X = 0, Y = 0; Dw.oval(ctx, X, Y + 12, 10, 4, 'rgba(0,0,0,.18)'); ctx.fillStyle = '#4b4f5a'; ctx.fillRect(X - 3, Y - 44, 6, 56); ctx.fillRect(X - 8, Y + 6, 16, 6);
  ctx.fillStyle = '#3a3d45'; ctx.beginPath(); ctx.roundRect(X - 11, Y - 64, 22, 22, 5); ctx.fill(); ctx.fillStyle = n ? '#ffe9a0' : '#e8f4ff'; ctx.fillRect(X - 7, Y - 60, 14, 14);
}
function night(t, x0, y0, x1, y1, cx, cy, vw, vh) {
  const n = nightF(), d = duskF(); if (n < 0.02 && d < 0.02) return;
  const m = ctx.getTransform(); ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = tintCol(n, d); ctx.fillRect(0, 0, SW, SH); ctx.restore();
  if (n < 0.05) return;
  ctx.save(); ctx.setTransform(m); ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, a, c = '255,200,110') => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const a of V.house.keys()) { const X = a % V.W * T, Y = Math.floor(a / V.W) * T, HW = R.HOUSE_W * T, HH = R.HOUSE_H * T; glow(X + 48, Y + 86, 60, 0.55 * n); glow(X + HW - 48, Y + 86, 60, 0.55 * n); glow(X + HW / 2 + 30, Y + HH - 53, 50, 0.45 * n); glow(X + HW / 2, Y + HH + 8, 56, 0.25 * n); }
  { const a = V.o.indexOf(R.O.SHOP), X = a % V.W * T, Y = Math.floor(a / V.W) * T, SW_ = R.SHOP_W * T; glow(X + 60, Y + 88, 70, 0.5 * n); glow(X + SW_ - 60, Y + 88, 70, 0.5 * n); glow(X + SW_ / 2, Y + R.SHOP_H * T, 60, 0.35 * n); }
  for (const [x, y] of lamps()) glow(x * T, y * T - 52, 95, 0.5 * n);
  decorLights(S, x0, y0, x1, y1, glow, n, t);
  for (const [id, o] of [[devId, P], ...others]) if (lookOf(id)?.hold === 'lantern' && !formOf(id) && !(o.in >= 0) && !at.has(id)) glow(o.x * T + (o.face || 1) * 26, o.y * T - 20, 105, 0.6 * n);
  for (const [id, o] of [[devId, P], ...others]) if (lookOf(id)?.hold === 'sparkler' && !formOf(id) && !(o.in >= 0) && !at.has(id)) glow(o.x * T + (o.face || 1) * 29, o.y * T - 33, 92 + Math.sin(t / 47) * 9, 0.62 * n, '255,210,120');
  trip.lights(ctx, t, glow, n); life.lights(glow, n); mate.lights(glow, n);
  ctx.restore();
}
// ちょうちょ（ひる）と ほたる（よる）
const bugs = [];
function drawBugs(t, after) {
  const n = nightF();
  if (bugs.length < 7) bugs.push({ x: P.x + (Math.random() - 0.5) * 16, y: P.y + (Math.random() - 0.5) * 10, a: Math.random() * TAU, s: Math.random(), e: ['🦋', '🦋', '🐝'][Math.floor(Math.random() * 3)] });
  for (const b of bugs) {
    b.a += (Math.random() - 0.5) * 0.15; b.x += Math.cos(b.a) * 0.012; b.y += Math.sin(b.a) * 0.008;
    if (Math.hypot(b.x - P.x, b.y - P.y) > 14) { b.x = P.x + (Math.random() - 0.5) * 16; b.y = P.y + (Math.random() - 0.5) * 10; }
    const X = b.x * T, Y = b.y * T - 30 + Math.sin(t / 300 + b.s * 9) * 8;
    if (!after && n < 0.6) { ctx.save(); ctx.globalAlpha = 1 - n; ctx.translate(X, Y); ctx.scale(0.55 + Math.abs(Math.sin(t / 90 + b.s * 7)) * 0.45, 1); drawEmoji(ctx, b.e, 0, 0, 20); ctx.restore(); }
    if (after && n > 0.4) { const f = (Math.sin(t / 400 + b.s * 20) + 1) / 2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(X, Y, 0, X, Y, 16); g.addColorStop(0, `rgba(220,255,120,${0.9 * f * n})`); g.addColorStop(1, 'rgba(220,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(X - 16, Y - 16, 32, 32); ctx.restore(); }
  }
}

// ---- じゅうにん ----
const vjump = R.VILL.map(() => 0), vtalk = R.VILL.map(() => 0);
const gaveToday = (v) => Vme.gv && Vme.gv[v] === R.dayOf(now());
function drawVill(v, q, t) {
  const X = q.x * T, Y = q.y * T, j = Math.max(0, 1 - (t - vjump[v]) / 500), hop = Math.sin(j * Math.PI) * 26 + (q.walk ? Math.abs(Math.sin(t / 110)) * 4 : 0);
  const wet = Gd.spaAt(S, q.x, q.y); if (!wet) shadow(X, Y + 2, 15, 5);
  ctx.save(); if (wet) { ctx.beginPath(); ctx.rect(X - 40, Y - 100, 80, 95); ctx.clip(); } ctx.translate(X, Y - (wet ? 10 : 18) - hop); ctx.scale(-q.face, 1); drawEmoji(ctx, R.VILL[v].e, 0, 0, 38); ctx.restore();
}
function drawVillBubble(v, q, t) {
  if (q.walk && !(v===0&&Vme.bag.house)) return;
  const X = q.x * T, Y = q.y * T;
  const k = R.villWant(V, v, now()), talk = t - vtalk[v] < 1600, bx = X + 22, by = Y - 66 + Math.sin(t / 400 + v) * 2;
  ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.roundRect(bx - 20, by - 18, 40, 34, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx - 12, by + 14); ctx.lineTo(bx - 20, by + 26); ctx.lineTo(bx - 2, by + 14); ctx.fill();
  drawEmoji(ctx, v===0&&Vme.bag.house?'🏠':talk || gaveToday(v) ? '💕' : R.ITEMS[k].e, bx, by - 1, 22);
}
function villTask(k) {
  const t = now(), q = R.villPos(V, k.v, t), tt = performance.now();
  if (tt - k.t0 > 9000) { P.task = null; return; }
  if (Math.hypot(P.x - q.x, P.y - q.y) <= 1.9) {
    P.task = null; P.path = []; P.face = q.x >= P.x ? 1 : -1;
    if(k.v===0&&Vme.bag.house){suggestLot();return}
    vtalk[k.v] = tt; vjump[k.v] = tt - 100; babble(); mate.meet(k.v);
    return;
  }
  if (!P.path.length || tt - k.pt > 700) { k.pt = tt; const i = Math.floor(q.y) * V.W + Math.floor(q.x); if (!goTo(standFor(i, 1.8))) goTo([i]); }
}
// おまつりの おきゃくさんに あいさつ
function guestTask(k) {
  const g = R.guests(V, now()).find((g) => g.id === k.v), q = g && R.guestPos(V, g, now()), tt = performance.now();
  if (!q || tt - k.t0 > 14000) { P.task = null; return; }
  if (Math.hypot(P.x - q.x, P.y - q.y) <= 1.8) { P.task = null; P.path = []; P.face = q.x >= P.x ? 1 : -1; sendMv(); trip.greet(k.v); return; }
  if (!P.path.length || tt - k.pt > 700) { k.pt = tt; if (!goTo(standFor(Math.floor(q.y) * V.W + Math.floor(q.x), 1.6))) P.task = null; }
}
// うごいて いる どうぶつの そばまで いって さわる
function beastTask(k) {
  if (k.bug === 'guest') return guestTask(k);
  const q = k.bug ? R.bugPos(V, k.v, now()) : R.beastPos(V, k.v, now()), tt = performance.now();
  if (tt - k.t0 > (k.bug ? 14000 : 9000) || !(k.bug ? V.grove : V.farm?.herd[k.v])) { P.task = null; return; }
  // むしは とまるまで おいかける
  if (k.bug && !q.walk && Math.hypot(P.x - q.x, P.y - q.y) <= 1.7) { P.task = null; P.path = []; P.face = q.x >= P.x ? 1 : -1; sendMv(); trip.forage('b', k.v); return; }
  if (!k.bug && Math.hypot(P.x - q.x, P.y - q.y) <= 1.7) { P.task = null; P.path = []; P.face = q.x >= P.x ? 1 : -1; sendMv(); trip.care(k.v); return; }
  if (!P.path.length || tt - k.pt > 700) { k.pt = tt; const i = Math.floor(q.y) * V.W + Math.floor(q.x); if (!goTo(standFor(i, 1.6))) P.task = null; }
}
const hearts = [];
function babble() { for (let k = 0; k < 5; k++) Sfx.tone(380 + Math.random() * 380, 0.06, 'triangle', 0.07, k * 0.075, 300 + Math.random() * 500); }

// ---- いえの なか ----
// へやは Lv.1=9×6, Lv.2=11×7, Lv.3=13×8。y = 0 は かべ、ゆかは y = 1〜RH-1。ドアは したの まんなか
const roomDims = (h = V?.house?.get(P.inside)) => R.roomSize(h);
const IP = { x: 4.5, y: 4.5, path: [], face: 1, wk: 0, job: null, pose: null };
const on = new Set(); // 室内の共有スイッチ
function clearGuests(){for(const o of others.values()){o.room=null;o.social=null;o.h=null}}
function enterHouse(a) { const { h: RH, doorX } = roomDims(S.house.get(a)); clearGuests();P.inside = a; P.path = []; P.task = null; Object.assign(IP, { x: doorX + 0.5, y: RH - 1.5, path: [], job: null, pose: null, face: 1 }); P.mode = P.mode === 'item' && R.ITEMS[P.sel] ? 'item' : 'hand'; shopEl.hidden = true; syncLights(S.house.get(a)?.active); sendMv(); sendPose(); bagKey = ''; bagUi(); doorSnd(); craft.chime(S.house.get(a)?.own); }
function exitHouse() {if(craft.mode==='room')craft.close();clearGuests();resetPlan(); P.inside = -1; IP.pose=null; on.clear(); P.mode = 'hand'; sendMv(); bagKey = ''; bagUi(); doorSnd(); }
function doorSnd() { Sfx.tone(330, 0.12, 'triangle', 0.12); Sfx.tone(494, 0.16, 'triangle', 0.12, 0.1); }
// 下の バーの たかさ（かばん か 🎨 の パネル。しゃしんの ときは なし）
function roomFloor() { for (const e of [bagEl, document.getElementById('craft')]) { const r = e.getBoundingClientRect(); if (r.height) return SH - r.top; } return 20; }
function roomGeo(h = V?.house?.get(P.inside)) { const { w: RW, h: RH } = roomDims(h); const top = hudGeo().bottom + 10, bot = roomFloor() + 4, av = SH - top - bot, C = Math.min((SW - 24) / (RW + 0.4), av / (RH + 2.3)); return { C, RW, RH, X0: (SW - RW * C) / 2, Y0: top + (av - (RH + 2.3) * C) / 2 + 1.5 * C }; }
const myRoom = () => { const h = V.house.get(P.inside); return h && h.own === devId; };
function roomFree(h, x, y) { const { w: RW, h: RH } = roomDims(h); if (x < 0 || x >= RW || y < 1 || y >= RH) return false; const j = R.furAt(h, x, y); return j < 0 || R.ITEMS[h.f[j][0]].wall || !!R.ITEMS[h.f[j][0]].flat; }
function roomPath(h, goals) { // ゆかを 4ほうこうで
  const { w: RW } = roomDims(h);
  const sx = Math.floor(IP.x), sy = Math.floor(IP.y), key = (x, y) => y * RW + x, from = new Map([[key(sx, sy), -1]]), q = [[sx, sy]], G = new Set(goals.map(([x, y]) => key(x, y)));
  while (q.length) { const [x, y] = q.shift(); if (G.has(key(x, y))) { const out = []; let c = key(x, y); while (c !== key(sx, sy)) { out.unshift([c % RW + 0.5, Math.floor(c / RW) + 0.5]); c = from.get(c); } return out; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (roomFree(h, nx, ny) && !from.has(key(nx, ny))) { from.set(key(nx, ny), key(x, y)); q.push([nx, ny]); } } }
  return null;
}
function roomTap(px, py) {
  const h = V.house.get(P.inside); if (!h) { exitHouse(); return; }
  const { w: RW, h: RH, doorX } = roomDims(h);
  const { C, X0, Y0 } = roomGeo(h), fx = (px - X0) / C, fy = (py - Y0) / C, x = Math.floor(fx), y = fy < 0 && fy > -1.5 ? 0 : Math.floor(fy);
  resetPlan();
  if (Math.abs(fx - (doorX + 0.5)) < 0.7 && fy > RH - 0.8 && fy < RH + 1) { stand(); IP.path = roomPath(h, [[doorX, RH - 1]]) || []; IP.job = { exit: 1 }; return; } // ドア
  if (x < 0 || x >= RW || y < 0 || y >= RH) return;
  if (P.mode === 'hand' && craft.mode !== 'room' && mate.roomTap(fx, fy)) return;
  const mine = h.own === devId;
  if (P.mode === 'item' && mine && R.ITEMS[P.sel] && R.ITEMS[P.sel].fur) {
    const k=P.sel,it=R.ITEMS[k],yy=it.wall?0:Math.max(1,y);
    const valid=[x,...(it.w>1?[x-1]:[])].find(a=>R.furFree(h,k,a,yy));
    if(valid===undefined){resetPlan();flashC={x,y:yy,t:performance.now()};bump();return}
    pendingFurniture={k,x:valid,y:yy};
    confirmAction('ここに おく？',()=>{resetPlan();placeFurniture(valid,yy)});return;
  }
  function placeFurniture(x,y){
    const it = R.ITEMS[P.sel], yy = it.wall ? 0 : Math.max(1, y);
    let res = null; for (const xx of it.w > 1 ? [x, x - 1] : [x]) { res = act({ a: 'place', i: P.inside, k: P.sel, x: xx, y: yy }); if (res.ok) break; }
    if (!res.ok) { flashC = { x, y: yy, t: performance.now() }; bump(); return; }
    Sfx.tone(523, 0.08, 'triangle', 0.14); Sfx.tone(784, 0.12, 'triangle', 0.14, 0.07); puff(x, yy);
    if (!(Vme.bag[P.sel] > 0)) P.mode = 'hand'; if (!roomFree(V.house.get(P.inside), Math.floor(IP.x), Math.floor(IP.y))) nudge(); bagUi(); return;
  }
  const j = R.furAt(h, x, y);
  if (craft.mode === 'room' && mine && j >= 0) return craft.pick(x, y);
  if (P.mode === 'take' && mine) { if (j < 0) return; const k = h.f[j][0], res = act({ a: 'take', i: P.inside, x, y }); if (!res.ok) { bump(); return; } on.delete(h.f[j][1] + ',' + h.f[j][2]); Sfx.tone(700, 0.08, 'sine', 0.14, 0, 400); puff(x, y); P.mode = 'item'; P.sel = k; stand(); bagUi(); return; }
  if (j >= 0 && !R.ITEMS[h.f[j][0]].flat) { const [k, a, b] = h.f[j], it = R.ITEMS[k], goals = []; for (let xx = a - 1; xx <= a + it.w; xx++) for (let yy = b - 1; yy <= b + it.h; yy++) if (roomFree(h, xx, yy) && (xx < a || xx >= a + it.w || yy < b || yy >= b + it.h) && (xx >= a && xx < a + it.w || yy >= b && yy < b + it.h)) goals.push([xx, yy]);
    stand(); const p = roomPath(h, goals); if (!p) { useFur(h, j); return; } IP.path = p; IP.job = { use: k + ',' + a + ',' + b }; return; }
  if (roomFree(h, x, y)) { stand(); IP.path = roomPath(h, [[x, y]]) || []; IP.job = null; }
}
let flashC = null;
const rpuff = [];
function puff(x, y) { const { C, X0, Y0 } = roomGeo(); for (let k = 0; k < 10; k++) rpuff.push({ x: X0 + (x + 0.5) * C, y: Y0 + (y + 0.6) * C, vx: (Math.random() - 0.5) * 200, vy: -60 - Math.random() * 120, life: 0.6 }); }
function stand() { if (IP.pose) { IP.x = IP.pose.sx; IP.y = IP.pose.sy; IP.pose = null; sendPose(); } }
function nudge() { const h = V.house.get(P.inside); for (let r = 1; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (roomFree(h, Math.floor(IP.x) + dx, Math.floor(IP.y) + dy)) { IP.x = Math.floor(IP.x) + dx + 0.5; IP.y = Math.floor(IP.y) + dy + 0.5; IP.path = []; return; } }
function useFur(h, j) {
  const [k, a, b] = h.f[j], it = R.ITEMS[k], id = a + ',' + b, tt = performance.now(), { C, X0, Y0 } = roomGeo();
  if(it.use==='sleep'){notice('💤 おなかが いっぱいに なるよ！ ゆかで おきる');nextRest=tt+2000}
  if(['sleep','sit','bath','tv','lamp','music'].includes(it.use))sendPose(a,b);
  IP.face = a + it.w / 2 >= IP.x ? 1 : -1; wig.set(id, tt);
  if (['sleep', 'sit', 'bath'].includes(it.use)) { IP.pose = { k: it.use, a, b, w: it.w, sx: IP.x, sy: IP.y, t: tt }; Sfx.tone(it.use === 'sleep' ? 300 : 440, 0.25, 'sine', 0.12, 0, it.use === 'sleep' ? 200 : 520); return; }
  if (it.use === 'hug') { for (let n = 0; n < 6; n++) hearts.push({ x: X0 + (a + 0.5) * C + (Math.random() - 0.5) * 30, y: Y0 + b * C, vx: (Math.random() - 0.5) * 80, life: 1.2, room: 1 }); Sfx.tone(600, 0.15, 'sine', 0.14, 0, 900); return; }
  if (['tv', 'lamp', 'music'].includes(it.use)) { if (on.has(id)) on.delete(id); else on.add(id); Sfx.tone(on.has(id) ? 880 : 440, 0.06, 'square', 0.06); return; }
  if (it.use === 'drum') { Sfx.tone(150, 0.28, 'sine', 0.5, 0, 62); Sfx.noise(0.08, 0.2, 900); notes.push({ x: X0 + (a + 0.5) * C, y: Y0 + (b - 0.5) * C, e: '💥', life: 0.7 }); return; }
  if (it.use === 'play') { const sc = [0, 2, 4, 7, 9, 12, 14], s = sc[(pianoN++ * 3 + Math.floor(Math.random() * 2)) % sc.length]; Sfx.tone(392 * 2 ** (s / 12), 0.5, 'triangle', 0.16); notes.push({ x: X0 + (a + 1) * C, y: Y0 + b * C, life: 1.2, e: Math.random() < 0.5 ? '🎵' : '🎶' }); return; }
  Sfx.tone(990, 0.06, 'sine', 0.08); notes.push({ x: X0 + (a + it.w / 2) * C, y: Y0 + b * C, life: 0.9, e: '✨' });
}
let pianoN = 0;
const wig = new Map(), notes = [];
function moveRoom(dt) {
  const h = V.house.get(P.inside); if (!h) { exitHouse(); return; }
  let left = 3.4 * dt, moved = false;
  while (left > 0 && IP.path.length) { const [tx, ty] = IP.path[0], dx = tx - IP.x, dy = ty - IP.y, d = Math.hypot(dx, dy); if (d <= left) { IP.x = tx; IP.y = ty; left -= d; IP.path.shift(); } else { IP.x += dx / d * left; IP.y += dy / d * left; left = 0; } if (Math.abs(dx) > 0.01) IP.face = dx > 0 ? 1 : -1; moved = true; }
  if (moved) IP.wk += 3.4 * dt;
  if ((moved && performance.now()>=nextPose)||(!IP.path.length && moved))sendPose();
  if (!IP.path.length && IP.job) { const jb = IP.job; IP.job = null; if (jb.exit) { exitHouse(); return; } const j = h.f.findIndex(([k, a, b]) => k + ',' + a + ',' + b === jb.use); if (j >= 0) useFur(h, j); }
  if(IP.pose?.k==='sleep'&&online&&Vme.hun<100&&performance.now()>=nextRest){
    nextRest=performance.now()+2000;send({t:'rest'});
  }
  // ラジオの きょく
  const tt = performance.now(); if ([...on].some(id => { const j = R.furAt(h, ...id.split(',').map(Number)); return j >= 0 && R.ITEMS[h.f[j][0]].use === 'music'; }) && tt - radioT > 330) { radioT = tt; const tune = [0, 4, 7, 4, 5, 9, 7, -1, 0, 4, 7, 12, 9, 7, 4, -1]; const s = tune[radioN++ % tune.length]; if (s >= 0) Sfx.tone(523 * 2 ** (s / 12), 0.25, 'triangle', 0.05); }
}
let radioT = 0, radioN = 0, nextRest=0;
function drawRoom(t) {
  const h = V.house.get(P.inside); if (!h) return;
  const { doorX } = roomDims(h);
  const { C, RW, RH, X0, Y0 } = roomGeo(h), n = nightF(), d = duskF(), c = colOf(h.own), mine = h.own === devId;
  ctx.fillStyle = '#4a3428'; ctx.fillRect(0, 0, SW, SH);
  // かべ
  const WT = Y0 - 1.5 * C; A.paintWall(ctx, h.wp, X0, WT, RW * C, 2.5 * C, C);
  const lk = lookOf(h.own) || {}, coat = (v, x, y, w, hh, floor) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'string') return paintDesign(ctx, designOf(lk, +v[1]), x, y, w, hh, C * 1.25);
    ctx.fillStyle = A.lighten(Gd.ROOFS[v], floor ? 0.12 : 0.42); ctx.fillRect(x, y, w, hh); ctx.fillStyle = 'rgba(255,255,255,.16)';
    if (floor) { ctx.fillStyle = 'rgba(60,35,15,.13)'; for (let k = 1; k * C / 2 < hh; k++) ctx.fillRect(x, y + k * C / 2, w, 2); } else for (let k = 0; k * C / 2 < w; k += 2) ctx.fillRect(x + k * C / 2, y, C / 2, hh);
  };
  coat(lk.rw, X0, WT, RW * C, 2.5 * C);
  ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(X0, WT, RW * C, C * 0.12);
  // まど
  for (const wx of [1.1, RW - 2.7]) { const x = X0 + wx * C, y = WT + 0.25 * C, w = 1.6 * C, hh = 1.05 * C;
    ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.roundRect(x - 5, y - 5, w + 10, hh + 10, 8); ctx.fill();
    const sky = ctx.createLinearGradient(0, y, 0, y + hh); sky.addColorStop(0, mix(mix('#7cc8f8', '#ff9a6a', d), '#141d48', n)); sky.addColorStop(1, mix(mix('#cfeeff', '#ffd59a', d), '#2a3570', n)); ctx.fillStyle = sky; ctx.fillRect(x, y, w, hh);
    if (n > 0.5) { dot(x + w * 0.7, y + hh * 0.32, C * 0.14, '#fff6c8'); dot(x + w * 0.76, y + hh * 0.27, C * 0.12, mix('#141d48', '#2a3570', 0.3)); for (let k = 0; k < 4; k++) dot(x + w * (0.15 + k * 0.17), y + hh * (0.2 + (k % 2) * 0.4), 1.6, '#fff'); }
    else { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, hh); ctx.clip(); dot(x + w * 0.78, y + hh * 0.28, C * 0.13, '#ffe27a'); const cx = x + ((t / 90 + wx * 40) % (w + 60)) - 30; dot(cx, y + hh * 0.45, C * 0.13, '#fff'); dot(cx + C * 0.15, y + hh * 0.4, C * 0.16, '#fff'); dot(cx + C * 0.32, y + hh * 0.47, C * 0.11, '#fff'); ctx.restore(); }
    ctx.save(); ctx.beginPath(); ctx.rect(x - 5, y - 5, w + 10, hh + 10); ctx.clip(); ctx.fillStyle = '#8a5a34'; ctx.fillRect(x + w / 2 - 2, y, 4, hh); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.quadraticCurveTo(x + w * 0.2, y + hh * 0.4, x + w * 0.08, y + hh + 4); ctx.lineTo(x - 4, y + hh + 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + w + 4, y - 4); ctx.quadraticCurveTo(x + w * 0.8, y + hh * 0.4, x + w * 0.92, y + hh + 4); ctx.lineTo(x + w + 4, y + hh + 4); ctx.fill(); ctx.restore(); }
  // ゆか
  const FY = Y0 + C; A.paintFloor(ctx, h.fl, X0, FY, RW * C, (RH - 1) * C, C); coat(lk.rf, X0, FY, RW * C, (RH - 1) * C, 1);
  ctx.fillStyle = '#b07a48'; ctx.fillRect(X0, FY - 0.12 * C, RW * C, 0.14 * C); // はばき
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(X0, FY, RW * C, 0.18 * C);
  // わく と ドア
  ctx.strokeStyle = '#6b4428'; ctx.lineWidth = 0.22 * C; ctx.strokeRect(X0 - 0.11 * C, WT - 0.11 * C, RW * C + 0.22 * C, (RH + 1.5) * C + 0.22 * C);
  ctx.fillStyle = '#c84a3e'; ctx.beginPath(); ctx.roundRect(X0 + (doorX + 0.05) * C, Y0 + (RH - 0.85) * C, 0.9 * C, 0.75 * C, 8); ctx.fill(); ctx.fillStyle = '#4a3428'; ctx.fillRect(X0 + doorX * C, Y0 + RH * C - 2, C, 0.25 * C);
  drawEmoji(ctx, '🚪', X0 + (doorX + 0.5) * C, Y0 + (RH + 0.45) * C + Math.sin(t / 400) * 2, C * 0.62);
  // おく ところの めやす
  if (P.mode === 'item' && mine) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.beginPath(); for (let k = 0; k <= RW; k++) { ctx.moveTo(X0 + k * C, R.ITEMS[P.sel] && R.ITEMS[P.sel].wall ? Y0 : FY); ctx.lineTo(X0 + k * C, R.ITEMS[P.sel] && R.ITEMS[P.sel].wall ? FY : Y0 + RH * C); } for (let k = R.ITEMS[P.sel] && R.ITEMS[P.sel].wall ? 0 : 1; k <= (R.ITEMS[P.sel] && R.ITEMS[P.sel].wall ? 1 : RH); k++) { ctx.moveTo(X0, Y0 + k * C); ctx.lineTo(X0 + RW * C, Y0 + k * C); } ctx.stroke(); ctx.setLineDash([]); }
  if(pendingFurniture){
    ctx.save();ctx.globalAlpha=.68;const {k,x,y}=pendingFurniture;drawFur(k,x,y,C,X0,Y0,t,c);ctx.restore()
  }
  if (flashC && t - flashC.t < 500) { ctx.fillStyle = `rgba(255,80,80,${0.5 * (1 - (t - flashC.t) / 500)})`; ctx.fillRect(X0 + flashC.x * C, Y0 + flashC.y * C, C, C); }
  // かぐ と ひと を したから
  const L = [];
  for (const [k, a, b, st, fl] of h.f) { const it = R.ITEMS[k]; L.push([it.wall ? -1 : it.flat ? -0.5 : b + it.h, () => drawFur(k, a, b, C, X0, Y0, t, c, st, fl, h.own)]); }
  if (craft.mode === 'room' && craft.target) { const f = h.f[R.furAt(h, ...craft.target)]; if (f) L.push([99, () => { const it = R.ITEMS[f[0]]; ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t / 40; ctx.beginPath(); ctx.roundRect(X0 + f[1] * C + 2, Y0 + f[2] * C + 2, it.w * C - 4, it.h * C - 4, 8); ctx.stroke(); ctx.setLineDash([]); }]); }
  L.push([IP.pose ? IP.pose.b + 1.01 : IP.y + 0.45, () => drawMeRoom(C, X0, Y0, t, c,IP,myAv,devId)]);
  for (const [id,o] of others) if(o.h===P.inside && o.social){
    const p=o.social,q=o.room??={x:p.x,y:p.y,wk:0};
    const f=1-Math.exp(-Math.max(0,t-(q.t||t))/70);
    q.t=t; q.wk+=Math.hypot(p.x-q.x,p.y-q.y)*f;
    q.x+=(p.x-q.x)*f;q.y+=(p.y-q.y)*f;q.face=p.face;q.pose=p.seat;
    L.push([q.pose?q.pose.b+1.01:q.y+.45,()=>drawMeRoom(C,X0,Y0,t,c,q,o.av,id)]);
  }
  mate.drawRoom(ctx, P.inside, h, { C, X0, Y0, RW, RH }, L, t);
  L.sort((p, q) => p[0] - q[0]); for (const [, f] of L) f();
  for (const p of rpuff) { ctx.globalAlpha = Math.min(1, p.life * 2); dot(p.x, p.y, 5, '#fff'); } ctx.globalAlpha = 1;
  for (const p of notes) { ctx.globalAlpha = Math.min(1, p.life * 2); drawEmoji(ctx, p.e, p.x + Math.sin(p.life * 8) * 8, p.y - (1.2 - p.life) * 60, C * 0.4); } ctx.globalAlpha = 1;
  for (const p of hearts) if (p.room) { ctx.globalAlpha = Math.min(1, p.life * 2); drawEmoji(ctx, '💕', p.x, p.y - (1.2 - p.life) * 60, C * 0.35); } ctx.globalAlpha = 1;
  // よるは すこし くらく、あかりは あたたかく
  if (n > 0.02 || d > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = tintCol(n, d, 0.45); ctx.fillRect(0, 0, SW, SH); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const id of on) { const [a, b] = id.split(',').map(Number), j = R.furAt(h, a, b); if (j < 0) continue; const it = R.ITEMS[h.f[j][0]]; if (it.use === 'music') continue; const x = X0 + (a + it.w / 2) * C, y = Y0 + (b + 0.3) * C, r = (it.use === 'lamp' ? 2.6 : 1.6) * C, g = ctx.createRadialGradient(x, y, 0, x, y, r), col = it.use === 'lamp' ? '255,190,100' : '120,190,255'; g.addColorStop(0, `rgba(${col},${0.25 + 0.3 * n})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
  ctx.restore();
  if (IP.pose && IP.pose.k === 'sleep' && t - IP.pose.t > 800) { ctx.fillStyle = `rgba(10,15,50,${Math.min(0.35, (t - IP.pose.t - 800) / 4000)})`; ctx.fillRect(0, 0, SW, SH); }
}
// いろを かえた かぐ: べつの かみに かいて いろを かさねる
const dye = document.createElement('canvas'), dg = dye.getContext('2d');
function dyed(k, C, o, tint) {
  const it = R.ITEMS[k], W = Math.ceil((it.w + 0.6) * C * dpr), H = Math.ceil((A.ART_H[k] + 0.8) * C * dpr); if (dye.width < W) dye.width = W; if (dye.height < H) dye.height = H;
  dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, dye.width, dye.height);
  const put = () => { dg.setTransform(dpr, 0, 0, dpr, 0.3 * C * dpr, H - 0.2 * C * dpr); A.furArt(dg, k, C, o); }; put();
  dg.setTransform(1, 0, 0, 1, 0, 0); dg.globalCompositeOperation = 'color'; dg.globalAlpha = 0.82; dg.fillStyle = tint; dg.fillRect(0, 0, W, H); dg.globalAlpha = 1;
  dg.globalCompositeOperation = 'destination-in'; const m = dyeMask(k, C, W, H, o); dg.drawImage(m, 0, 0); dg.globalCompositeOperation = 'source-over';
  ctx.drawImage(dye, 0, 0, W, H, -0.3 * C, 0.2 * C - H / dpr, W / dpr, H / dpr);
}
const masks = new Map();
function dyeMask(k, C, W, H, o) { const key = k + W + (o.on ? 1 : 0); let c = masks.get(key); if (!c) { if (masks.size > 80) masks.clear(); c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0.3 * C * dpr, H - 0.2 * C * dpr); A.furArt(g, k, C, o); masks.set(key, c); } return c; }
function drawFur(k, a, b, C, X0, Y0, t, col, st = null, fl = 0, own = '') {
  const it = R.ITEMS[k], id = a + ',' + b, w = wig.get(id), wg = w && t - w < 400 ? Math.sin((t - w) / 40) * 0.06 * (1 - (t - w) / 400) : 0;
  const W = it.w * C, ox = X0 + a * C, oy = it.wall ? Y0 + C : Y0 + (b + it.h) * C;
  if (!it.wall && !it.flat) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(ox + W / 2, oy - 0.06 * C, W * 0.46, 0.14 * C, 0, 0, TAU); ctx.fill(); }
  ctx.save(); ctx.translate(ox + W / 2, oy); ctx.rotate(wg); ctx.translate(-W / 2, 0);
  if (fl) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  const tint = typeof st === 'number' ? Gd.TINTS[st] : null, o = { on: on.has(id), col, t, hour: hourNow(), tint, pic: typeof st === 'string' ? designPic(designOf(lookOf(own), +st[1])) : null };
  if (tint && !it.my) dyed(k, C, o, tint); else A.furArt(ctx, k, C, o); ctx.restore();
  if (k === 'radio' && on.has(id) && Math.floor(t / 330) % 2) drawEmoji(ctx, '🎵', ox + C * 0.85, oy - C * (1.1 + (t % 660) / 1200), C * 0.3);
}
function drawMeRoom(C, X0, Y0, t, col, IP, myAv, id) {
  const ps = IP.pose, k = C / 44;
  if (!ps) { ctx.save(); ctx.translate(X0 + IP.x * C, Y0 + IP.y * C + 0.35 * C); ctx.scale(k, k); drawPlayer(0, 0, myAv, colOf(id), IP.wk, IP.face, id===devId, t,undefined,id); ctx.restore(); return; }
  const x = X0 + ps.a * C, y = Y0 + (ps.b + 1) * C; // かぐの ひだりした
  if (ps.k === 'sleep') {
    ctx.fillStyle = A.lighten(col, 0.2); ctx.beginPath(); ctx.ellipse(x + 1.3 * C, y - 0.72 * C, 0.52 * C, 0.13 * C, 0, Math.PI, TAU); ctx.fill();
    ctx.save(); ctx.translate(x + 0.56 * C, y - 0.8 * C); ctx.rotate(-0.5); drawEmoji(ctx, myAv, 0, 0, 0.6 * C); ctx.restore();
    drawEmoji(ctx, '💤', x + 0.9 * C + Math.sin(t / 500) * 4, y - 1.2 * C - (t % 2000) / 2000 * 0.4 * C, 0.4 * C);
  } else if (ps.k === 'bath') {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y - 2 * C, 2 * C, 1.36 * C); ctx.clip(); drawEmoji(ctx, myAv, x + 1.05 * C, y - 0.98 * C, 0.62 * C); ctx.restore();
    for (let n = 0; n < 4; n++) { const u = (t / 1400 + n / 4) % 1; ctx.globalAlpha = 1 - u; drawEmoji(ctx, '🫧', x + (0.6 + n * 0.3) * C, y - (0.75 + u * 0.8) * C, 0.3 * C); } ctx.globalAlpha = 1;
  } else { // すわる
    const cx = x + ps.w * C / 2 + (ps.w > 1 ? (ps.slot?0.4:-0.4)*C : 0), sy = y - 0.52 * C;
    bodyFill(id, colOf(id), cx, sy - 0.14 * C, 0.27 * C, 0.27 * C); for (const s of [-1, 1]) dot(cx + s * 0.13 * C, sy + 0.08 * C, 0.1 * C, shade(colOf(id)));
    drawMood(id,cx+.42*C,sy-.6*C,.4*C,t);
    drawEmoji(ctx, myAv, cx, sy - 0.62 * C + Math.sin(t / 600) * 1.5, 0.66 * C); hatOn(id, cx, sy - 0.62 * C, 0.022 * C);
  }
}

// ---- かばん ----
const bagEl = document.getElementById('bag');
// common.js は ページの touchmove を とめるので、かばんと おみせの なかだけ ゆびで スクロールさせる
const sackEl = document.getElementById('sack');
for (const el of [bagEl, sackEl, ...document.querySelectorAll('#shop .col')]) el.addEventListener('touchmove', (e) => { if (e.touches.length === 1) e.stopPropagation(); }, { passive: true });
let bagKey = '';
function bagUi() {
  if (!Vme) return;
  const inn = P.inside >= 0, mine = inn && myRoom(); for (const b of zBtns) b.hidden = inn; // いえの なかは むしめがね なし
  const isFur = (k) => R.ITEMS[k].fur || R.ITEMS[k].deco, home = R.houseOf(V, devId);
  const keys = R.ITEM_KEYS.filter(k => Vme.bag[k] > 0 && !R.ITEMS[k].slot);
  const furN = R.ITEM_KEYS.reduce((n, k) => n + (isFur(k) ? Vme.bag[k] || 0 : 0), 0);
  const key = [mail.length, inn, mine, home, furN, Vme.ms?.day === S.day && JSON.stringify([Vme.ms.p, Vme.ms.c]), mine && V.house.get(P.inside)?.lv, P.mode, P.sel, P.seed, keys.map(k => k + Vme.bag[k]).join()].join('|');
  if (key === bagKey) return; bagKey = key; bagEl.textContent = '';
  const btn = (e, n, sel, on) => { const b = document.createElement('button'); if (typeof e === 'string') b.textContent = e; else b.append(e); if (n) { const c = document.createElement('b'); c.textContent = n; b.append(c); } if (sel) b.className = 'sel'; b.onclick = () => {trip.cancel();resetPlan();project.hidden=true;if(seated!==null){seated=null;sendPose()} on(); Sfx.pop(); }; bagEl.append(b); return b; };
  btn('✋', 0, P.mode === 'hand', () => { if(P.mode==='hand')return openMood(); P.mode = 'hand'; bagUi(); });
  if (!inn) { const hoe = btn('', 0, P.mode === 'till', () => { P.mode = P.mode === 'till' ? 'hand' : 'till'; if (P.mode === 'till') notice('くさちを おすと はたけ、はたけを おすと くさちに もどるよ'); bagUi(); }); hoe.append(hoeIcon()); }
  // したの バーは いま つかう ものだけ。ほかの どうぐと もちものは 🎒 の なか（ふえても バーは ながく ならない）
  const seeds = keys.filter(k => R.SEED_TO_CROP[k]), kit = keys.find(k => R.ITEMS[k].kit);
  const picked = inn ? (P.mode === 'item' && Vme.bag[P.sel] > 0 ? P.sel : '') : seeds.includes(P.seed) ? P.seed : seeds[0];
  if (mine) btn('📦', 0, P.mode === 'take', () => { P.mode = P.mode === 'take' ? 'hand' : 'take'; bagUi(); });
  if (picked) named(btn(iconOf(picked), Vme.bag[picked], P.mode === 'item' || (!inn && P.seed === picked), () => openSack()), 'つかう ものを えらぶ');
  if (kit && !inn && home < 0) named(btn(R.ITEMS[kit].e, Vme.bag[kit], P.mode === 'build', suggestLot), 'いえを たてる');
  const ms = Vme.ms, ready = !ms || ms.day !== S.day ? 0 : R.missionList(ms, S.seed, S.day).filter((m, idx) => !ms.c?.[idx] && (ms.p?.[idx] || 0) >= m.need).length;
  named(btn('🎨', 0, false, () => { if (!online) return; P.task = null; P.path = []; P.mode = inn ? 'hand' : 'garden'; craft.open(inn ? (mine ? 'room' : 'dress') : 'garden'); if (!inn) notice('🎨 なぞって おこう'); }), 'じぶんの いろに する');
  named(btn('📋', ready, false, () => trip.missions()), 'まいにちミッション');
  const sack = named(btn('🎒', 0, false, () => openSack()), 'かばん');
  if (mail.length) { const c = document.createElement('i'); c.textContent = mail.length; sack.append(c); }
  if (!inn && home >= 0) named(btn('🏠', furN, false, () => goEnter(home)), 'おうちへ'); // かぐは なかで だす
  sackUi();
}
const named = (b, t) => { b.title = t; b.setAttribute('aria-label', t); return b; };
const iconOf = (k) => { const it = R.ITEMS[k]; return it.fur || it.deco || it.seed || it.art ? A.itemIcon(k, it) : it.e; };
// 🎒 を ひらいた ところ（うえ = どうぐ、した = しゅるいごとの もちもの）
function openSack() { sackEl.hidden = false; sackUi(); sackEl.firstElementChild.scrollTop = 0; }
function closeSack() { sackEl.hidden = true; }
sackEl.onclick = (e) => { if (e.target === sackEl) closeSack(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSack(); });
function sackUi() {
  if (sackEl.hidden || !Vme) return;
  const box = sackEl.firstElementChild, top = box.scrollTop, inn = P.inside >= 0, mine = inn && myRoom(), has = R.ITEM_KEYS.filter(k => Vme.bag[k] > 0);
  box.textContent = '';
  const el = (tag, cls, text, to = box) => { const q = document.createElement(tag); if (cls) q.className = cls; if (text) q.textContent = text; to.append(q); return q; };
  const head = el('header', '', '🎒 かばん'), x = el('button', 'x', '×', head); x.setAttribute('aria-label', 'とじる'); x.onclick = closeSack;
  const tools = el('div', 'tools'), tool = (e, name, n, on) => { const b = el('button', '', '', tools); el('span', '', e, b); el('small', '', name, b); if (n) el('i', '', String(n), b); b.onclick = () => { closeSack(); trip.cancel(); resetPlan(); project.hidden = true; if (seated !== null) { seated = null; sendPose(); } on(); Sfx.pop(); }; };
  tool('🧺', 'そうこ', 0, () => online ? trip.stock() : notice('つなぎなおしているよ'));
  tool('📖', 'ずかん', 0, () => trip.dex());
  if (!inn) tool('🏪', 'じぶんの みせ', 0, () => life.goStall());
  tool('🐾', 'ペット', Vme.pet ? mate.spots().length : 1, () => mate.pet());
  if (!inn && has.some(k => Object.hasOwn(R.STOCK, k))) tool('⛏️', 'うめる', 0, openHide);
  tool('📅', 'にっき', S.dn || 0, () => mate.diary());
  tool('💛', 'なかま', 0, () => mate.folk());
  if (has.some(k => R.ITEMS[k].food)) tool('🎁', 'あげる', 0, () => openMeals(null, true));
  if (mail.length) tool('💌', 'えはがき', mail.length, () => craft.mail());
  const h = mine && V.house.get(P.inside);
  if (h && (h.lv || 0) < R.HOUSE_LV.length - 1) tool('🔨', 'ひろくする', 0, () => trip.expandHouse(P.inside, h, () => {
    const r = act({ a: 'expand', i: P.inside });
    if (r.ok) { Sfx.chime(); notice('🏠 おうちが ひろく なったよ！'); } else bump();
    return r.ok;
  }));
  const kind = (k) => { const it = R.ITEMS[k]; return it.slot || it.kit ? '' : it.fur || it.deco ? 'かぐ' : R.SEED_TO_CROP[k] ? 'たね' : it.food ? 'たべもの' : 'ざいりょう'; };
  let any = false;
  for (const name of inn ? ['かぐ', 'たべもの', 'ざいりょう'] : ['たね', 'たべもの', 'ざいりょう', 'かぐ']) {
    if (name === 'かぐ' && !(mine || (!inn && R.houseOf(V, devId) >= 0))) continue;
    const list = has.filter(k => kind(k) === name); if (!list.length) continue;
    any = true; el('h3', '', name); const grid = el('div', 'grid');
    for (const k of list) { const b = el('button', (name === 'たね' ? P.seed === k : P.mode === 'item' && P.sel === k) ? 'sel' : '', '', grid); b.append(iconOf(k)); el('b', '', String(Vme.bag[k]), b); b.onclick = () => { useItem(k); Sfx.pop(); }; }
  }
  if (!any) el('p', '', 'まだ からっぽ');
  box.scrollTop = top;
}
function useItem(k) {
  const it = R.ITEMS[k], inn = P.inside >= 0;
  if (it.food) return eat(k); // つづけて たべられるように あけたまま
  if (R.SEED_TO_CROP[k]) { P.seed = k; P.mode = 'hand'; closeSack(); return bagUi(); }
  if (!it.fur && !it.deco) return notice(it.e + (R.STOCK[k] ? ' ' + R.STOCK[k] : '') + ' ×' + Vme.bag[k]);
  closeSack(); if (seated !== null) { seated = null; sendPose(); }
  if (!inn) return goHome(k);
  if (it.deco) { const r = act({ a: 'deco', i: P.inside, k }); if (r.ok) Sfx.chime(); else bump(); return; }
  P.mode = 'item'; P.sel = k; bagUi();
}
// しまで かぐを えらんだら じぶんの いえへ
function goHome(k) { const a = R.houseOf(V, devId); if (a < 0) { bump(); return; } P.mode = R.ITEMS[k].fur ? 'item' : 'hand'; P.sel = k; goEnter(a); bagUi(); }
function hoeIcon() { // クワ の えもじが ないので かく
  const c = document.createElement('canvas'); c.width = c.height = 96; c.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none'; const g = c.getContext('2d');
  g.translate(48, 48); g.rotate(-0.6); g.fillStyle = '#9a6a3a'; g.fillRect(-5, -30, 10, 62); g.fillStyle = '#8f99a4'; g.beginPath(); g.moveTo(-5, -34); g.lineTo(26, -34); g.lineTo(22, -18); g.lineTo(-5, -24); g.fill(); return c;
}

// ---- おみせ ----
const shopEl = document.getElementById('shop'), sellEl = shopEl.querySelector('.sell'), buyEl = shopEl.querySelector('.buy');
function openShop() {shopEl.querySelector('.trade').hidden=true; shopEl.hidden = false; shopKey = ''; shopUi(); Sfx.tone(700, 0.1, 'sine', 0.1); }
shopEl.querySelector('.x').onpointerdown = (e) => { e.preventDefault(); shopEl.hidden = true; };
shopEl.onpointerdown = (e) => { if (e.target === shopEl) shopEl.hidden = true; };
let shopKey = '';
function openShopKey() { return R.ITEM_KEYS.map(k => (Vme.bag[k] || 0) + ':' + R.price(V, k)).join() + '|' + Vme.money; }
function shopUi() {
  if (shopEl.hidden) return;
  const key = openShopKey(); if (key === shopKey) return; shopKey = key; // かわった ときだけ つくりなおす（おしている とちゅうの ボタンを けさない）
  sellEl.innerHTML = `<header>🎒 → ${coinHTML}　うる</header>`;
  buyEl.innerHTML = `<header>${coinHTML} → 🎒　かう</header>`;
  const card = (el, k, n, p, down, on, off) => { const it = R.ITEMS[k], b = document.createElement('button'); b.className = 'it' + (off ? ' no' : ''); b.innerHTML = `${it.fur || it.deco || it.seed ? '' : it.e}<span class="n">${n === '' ? '' : '×' + n}</span><span class="p${down ? ' down' : ''}">${coinHTML}${p}${down ? '⬇' : ''}</span>`; if (it.fur || it.deco || it.seed) b.prepend(A.itemIcon(k, it)); b.onclick = () => tradeItem(k,p,el===buyEl,on); el.append(b); };
  for (const k of R.ITEM_KEYS) if (Vme.bag[k] > 0 && !R.ITEMS[k].kit && !R.ITEMS[k].slot) { const p = R.price(V, k); card(sellEl, k, Vme.bag[k], p, p < R.ITEMS[k].p, (c = 1) => { const r = act({ a: 'sell', k, c }); if (!r.ok) bump(); shopUi(); }); }
  for (const k of R.SHOP_SELLS) { const it = R.ITEMS[k]; card(buyEl, k, '', it.buy, false, (c = 1) => { const r = act({ a: 'buy', k, c }); if (!r.ok) bump(); shopUi(); }, Vme.money < it.buy); }
}

// ---- ゆび ----
function camera() {
  const vw=SW/Z,vh=SH/Z,target=focus??P;
  // 釣り場では海側にも余白を取り、魚影と浮きを画面内に残す。
  const edge=Math.max(V.coast?Math.max(0,Math.min(1,(target.x-78)/6,(17-target.y)/6)):0, V.farmland?Math.max(0,Math.min(1,(21-target.x)/6,(18-target.y)/6)):0, V.grove?Math.max(0,Math.min(1,(21-target.x)/6,(target.y-61)/6)):0);
  const clampX=Math.max(vw/2,Math.min(V.W*T-vw/2,target.x*T));
  const clampY=Math.max(vh/2-40,Math.min(V.H*T-vh/2+60,target.y*T));
  const cx=clampX+(target.x*T-clampX)*edge, cy=clampY+(target.y*T-clampY)*edge;
  return {vw,vh,cx,cy};
}
function toWorld(px, py) {
  const {cx,cy} = camera();
  return [(px - SW / 2) / Z + cx, (py - SH / 2) / Z + cy];
}
// ---- むしめがね（ざこばこ・くずしと おなじ ボタン。1かいで すこし、おしっぱなしで ずっと） ----
const zBtns = [document.getElementById('zoomIn'), document.getElementById('zoomOut')], zHold = {};
function paintZoom() {
  for (const b of zBtns) {
    const id = b.id, cnv = b.querySelector('canvas'), r = cnv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (!r.width) continue;
    cnv.width = Math.max(1, r.width * d); cnv.height = Math.max(1, r.height * d);
    const g = cnv.getContext('2d'), W = cnv.width, c = W / 2, Rr = W * 0.2, cx = c - W * 0.06, cy = c - W * 0.06; g.clearRect(0, 0, W, W); g.lineCap = 'round';
    g.strokeStyle = '#8a5a2e'; g.lineWidth = W * 0.1; g.beginPath(); g.moveTo(cx + Rr * 0.75, cy + Rr * 0.75); g.lineTo(c + W * 0.27, c + W * 0.27); g.stroke();
    g.fillStyle = '#cfefff'; g.strokeStyle = '#3a4a5c'; g.lineWidth = W * 0.06; g.beginPath(); g.arc(cx, cy, Rr, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = id === 'zoomIn' ? '#2a7d3a' : '#c0392b'; g.lineWidth = W * 0.07; g.beginPath(); g.moveTo(cx - Rr * 0.55, cy); g.lineTo(cx + Rr * 0.55, cy);
    if (id === 'zoomIn') { g.moveTo(cx, cy - Rr * 0.55); g.lineTo(cx, cy + Rr * 0.55); }
    g.stroke();
  }
}
const zStep = (id, k) => { zTo = Math.max(ZMIN, Math.min(ZMAX, zTo * Math.pow(id === 'zoomIn' ? 1.3 : 1 / 1.3, k))); };
for (const b of zBtns) {
  for (const ev of ['pointermove', 'touchstart', 'click']) b.addEventListener(ev, (e) => e.stopPropagation());
  b.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) {}
    zHold[b.id] = 0.0001; zStep(b.id, 1); Sfx.tone(b.id === 'zoomOut' ? 500 : 650, 0.07, 'sine', 0.12, 0, b.id === 'zoomOut' ? 350 : 900);
  });
  const stop = (e) => { e.stopPropagation(); delete zHold[b.id]; };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stop);
}
function updZoom(dt) {
  for (const id in zHold) { zHold[id] += dt; if (zHold[id] > 0.3) zStep(id, dt * 3); }
  if (zTo === zoomMul) return;
  zoomMul += (zTo - zoomMul) * Math.min(1, dt * 10); if (Math.abs(zTo - zoomMul) < 0.002) { zoomMul = zTo; localStorage.setItem('shima-zoom', zoomMul.toFixed(3)); }
  calcZ();
}
cv.addEventListener('wheel', (e) => { e.preventDefault(); if (P.inside < 0) zTo = Math.max(ZMIN, Math.min(ZMAX, zTo * Math.exp(-e.deltaY * 0.0015))); }, { passive: false });
paintZoom(); addEventListener('resize', paintZoom);
let hold = null;
function resetInput(){
  hold=null;if(painting!==null){painting=null;craft.up()}
  for(const id in zHold)delete zHold[id];
}
addEventListener('blur',resetInput);
addEventListener('pagehide',resetInput);
addEventListener('touchcancel',resetInput,{passive:true});
cv.addEventListener('pointerdown', (e) => {
  // 前回の pointerup が欠けても、次の主指から操作を再開する。
  if (!V || e.isPrimary===false) return;
  hold=null;closeMood();
  Sfx.unlock && Sfx.unlock();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  if(!project.hidden){project.hidden=true;return}
  if(seated!==null){seated=null;sendPose()}
  if(!online)return;
  if(hungerBox){
    const {hx,hw,y,r}=hungerBox;
    if(e.clientX>=hx&&e.clientX<=hx+hw&&Math.abs(e.clientY-y)<=r)return openMeals();
  }
  if (P.inside >= 0) return roomTap(e.clientX, e.clientY);
  if (away()) return spotNow().down(e.clientX, e.clientY, e.pointerId);
  const [wx, wy] = toWorld(e.clientX, e.clientY), x = Math.floor(wx / T), y = Math.floor(wy / T);
  if (x < 0 || y < 0 || x >= V.W || y >= V.H) return;
  if (craft.mode === 'garden') { if (craft.paints) { craft.down(x, y); painting = e.pointerId; return; } walkTo(y * V.W + x); mark = { i: y * V.W + x, t: performance.now() }; hold = { id: e.pointerId, t: performance.now(), i: y * V.W + x, at: 0 }; return; }
  { const j = y * V.W + x; if (P.mode === 'hand' && racing(devId, performance.now()) && R.walkable(V, j)) { P.task = null; walkTo(j); mark = { i: j, t: performance.now() }; hold = { id: e.pointerId, t: performance.now(), i: j, at: 0 }; return; } } // かけっこ中は ひとや どうぶつを おしても はしりつづける
  if (P.mode === 'hand' && mate.skyTap(e.clientX, e.clientY, SW, SH)) return;
  if (P.mode === 'hand' && playOf(devId) >= 0 && Math.hypot(wx / T - P.x, wy / T - P.y + 0.45) < 0.55) { send({ t: 'wave', k: 4 }); return; } // じぶんを おしても えんそう
  if (P.mode === 'hand' && popBubble(wx, wy, performance.now())) { popSnd(1); return; }
  if (P.mode === 'hand' && mate.seekTap(wx / T, wy / T, now())) return;
  if(P.mode==='hand'){
    for(const [id,o] of others){
      if(formOf(id)&&o.in<0&&!at.has(id)){if(formHit(id,o,wx/T,wy/T)&&Math.hypot(o.x-P.x,o.y-P.y)<Gd.FIND_REACH){send({t:'found',id});return}continue}
      if(o.in<0&&Math.hypot(wx/T-o.x,wy/T-o.y+.58)<.48)return openMeals(id,true);
    }
  }
  if (P.mode !== 'build' && P.mode !== 'till' && life.tap(wx / T, wy / T)) return;
  if (P.mode === 'hand' && online && mate.tap(wx / T, wy / T)) return;
  if(P.mode!=='build'&&trip.tap(wx/T,wy/T,y*V.W+x))return;
  // ものは すこし うえに はみだして いるので、すぐ したの ますの ものを ゆうせん
  let i = y * V.W + x; const below = (y + 1) * V.W + x; if (!V.o[i] && y + 1 < V.H && [R.O.TREE, R.O.BIG, R.O.HOUSE, R.O.SHOP, R.O.FOUNT].includes(V.o[below]) && wy % T > T * 0.35) i = below;
  const site=R.benchSite(V);
  if(online&&P.mode!=='build'&&Math.abs(wx/T-site.x)<1.2&&wy/T>=site.y-2&&wy/T<=site.y+.4){
    setTask({a:'bench',i:Math.floor(site.y)*V.W+site.x,r:1.9});return;
  }
  if (online && P.mode !== 'build') { const t = now(); for (let v = 0; v < R.villN(V); v++) { if (R.villHome(V, v, t) >= 0) continue; const q = R.villPos(V, v, t); if(v===0&&Vme.bag.house&&Math.hypot(wx/T-q.x-.45,wy/T-q.y+1.35)<.65){suggestLot();return}
  if (Math.hypot(wx / T - q.x, wy / T - (q.y - 0.45)) < 0.7) { P.task = { a: 'vill', v, t0: performance.now(), pt: 0 }; mark = null; return; } } }
  tapTile(i);
  if (!P.task && P.mode !== 'build') hold = { id: e.pointerId, t: performance.now(), i, at: 0 }; // おしたまま うごかすと ついて いく
});
let painting = null;
cv.addEventListener('pointermove', (e) => {
  if (painting === e.pointerId && V) { const [a, b] = toWorld(e.clientX, e.clientY), x = Math.floor(a / T), y = Math.floor(b / T); if (x >= 0 && y >= 0 && x < V.W && y < V.H) craft.drag(x, y); return; }
  if (away()) return spotNow().drag(e.clientX, e.clientY, e.pointerId);
  if (!hold || hold.id !== e.pointerId || P.inside >= 0) return;
  const tt = performance.now(); if (tt - hold.at < 120) return;
  const [wx, wy] = toWorld(e.clientX, e.clientY), x = Math.floor(wx / T), y = Math.floor(wy / T); if (x < 0 || y < 0 || x >= V.W || y >= V.H) return;
  const i = y * V.W + x; if (i === hold.i) return; hold.i = i; hold.at = tt;
  P.task = null; if (R.walkable(V, i)) { goTo([i]); mark = { i, t: tt }; }
});
const up = e => { town.up(e.pointerId); dino?.up(e.pointerId); if (painting === e.pointerId) { painting = null; craft.up(); } if (hold?.id === e.pointerId) hold = null; };
for(const ev of ['pointerup','pointercancel','lostpointercapture'])addEventListener(ev,up,true);

// ---- まわす ----
let last = performance.now(), nextDayCheck=0, guideT=0;
function loop(t) {
  if (stars) { requestAnimationFrame(loop); stars.paint(t); return; }
  // 操作がなくても、区切りを迎えた時だけサーバーへ更新を依頼する。
  if(online&&S&&S.day<R.dayOf(now())&&t>=nextDayCheck){send({t:'day'});nextDayCheck=t+2000;}
  const dt = Math.min(0.05, (t - last) / 1000); last = t;
  move(dt); updZoom(dt);trip.tick(t);if(S){life.tick(t);mate.tick(t);town.tick(t);if(t-guideT>300){guideT=t;guide.tick();}}craft.tick(t);
  for (const f of fx) { f.life -= dt; f.vy += 500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; } for (let k = fx.length - 1; k >= 0; k--) if (fx[k].life <= 0) fx.splice(k, 1);
  for (const p of pop) p.life -= dt; for (let k = pop.length - 1; k >= 0; k--) if (pop[k].life <= 0) pop.splice(k, 1);
  for (const L of [hearts, notes, rpuff]) { for (const p of L) { p.life -= dt; if (p.vx) p.x += p.vx * dt; if (p.vy !== undefined) { p.vy += 500 * dt; p.y += p.vy * dt; } } for (let k = L.length - 1; k >= 0; k--) if (L[k].life <= 0) L.splice(k, 1); }
  if (!shopEl.hidden && Math.floor(t / 500) !== Math.floor((t - dt * 1000) / 500)) shopUi();
  requestAnimationFrame(loop); draw(t);
}
function eat(k){
  const before=Vme.hun;
  if(before>=100){notice('🍙 おなか いっぱい！');return}
  if(act({a:'eat',k}).ok){
    notice(R.ITEMS[k].e+'　🍙 ＋'+(Vme.hun-before));
    Sfx.tone(520,.1,'sine',.15,0,780);
  }else bump();
}
function findApple(){
  const seen=new Set([Math.floor(P.y)*V.W+Math.floor(P.x)]);
  for(const i of seen)for(const j of [i+1,i-1,i+V.W,i-V.W]){
    if(j<0||j>=V.o.length||Math.abs(i%V.W-j%V.W)>1||seen.has(j))continue;
    if(R.hasApple(V,j))return tapTile(j);
    if(R.walkable(V,j))seen.add(j);
  }
  notice('🍎 きが ないよ。おみせで 🍙 を かおう');
}
const foodMenu=meals({bag:()=>Vme,send,eat,apple:findApple,notice,color:colOf});
function openMeals(id,share=false){
  if(!online)return;
  trip.cancel();resetPlan();P.task=null;P.path=[];IP.path=[];IP.job=null;hold=null;project.hidden=true;
  sendMv();
  const peers=[];
  for(const [pid,o] of away()?[]:others){
    const dx=o.x-P.x,dy=o.y-P.y;
    if(P.inside<0?(o.in>=0||!!formOf(pid)||Math.hypot(dx,dy)>4):(o.h!==P.inside||!o.social))continue;
    const where=P.inside>=0?'':Math.abs(dx)>Math.abs(dy)?(dx>0?'→':'←'):(dy>0?'↓':'↑');
    peers.push({id:pid,av:o.av,where});
  }
  const chosen=peers.find(q=>q.id===id);
  if(id&&!chosen){notice('もうすこし ちかづいてね');return}
  foodMenu.open(peers,{h:P.inside},chosen,share);
}
const craft = atelier({
  id: devId, looks: LOOKS, S: () => S, online: () => online, me: () => Vme, player: P, send, move: sendMv, notice, bump, sound: Sfx, act, items: R.ITEMS, color: colOf,
  item: (k) => R.ITEMS[k].e, avatar: (id) => avOf.get(id) || '', inside: () => P.inside, fur: ([x, y]) => { const h = V.house.get(P.inside), j = h ? R.furAt(h, x, y) : -1; return j < 0 ? null : h.f[j]; },
  folk: () => [...avOf].filter(([id]) => id !== devId), letters: () => mail, drop(n) { mail = mail.filter((q) => q.n !== n); send({ t: 'post', drop: n }); bagKey = ''; bagUi(); },
  wallet: () => ({ id: devId, money: me.money, bag: { ...me.bag }, yard: { ...me.yard } }), spend(q) { me = { ...me, money: q.money, bag: q.bag, yard: q.yard }; rebuild(); },
  puff(i, lift) { stalePaves(S, i); const x = (i % V.W + 0.5) * T, y = (Math.floor(i / V.W) + 0.5) * T; for (let k = 0; k < 4; k++) fx.push({ x, y, vx: (Math.random() - 0.5) * 140, vy: -50 - Math.random() * 90, c: lift ? '#fff' : '#ffe27a', life: 0.35 }); },
  setLook: setMyLook, setAv, myAv: () => myAv, drawEmoji,
  closed() { if (P.mode === 'garden') P.mode = 'hand'; bagKey = ''; if (Vme) bagUi(); }, photo(v) { snapping = v; if (v && P.mode === 'garden') P.mode = 'hand'; },
  snap() { const c = document.createElement('canvas'), s = Math.min(cv.width, cv.height); c.width = c.height = 900; snapping = true; draw(performance.now()); c.getContext('2d').drawImage(cv, (cv.width - s) / 2, (cv.height - s) / 2, s, s, 0, 0, 900, 900); return c; },
  model(g, t) { const was = ctx; ctx = g; g.save(); g.translate(110, 250); g.scale(3, 3); drawPlayer(0, 0, myAv, colOf(devId), 0, 1, false, t, undefined, devId); g.restore(); g.save(); g.translate(290, 78); g.scale(1.12, 1.12); drawHouse(0, t, { own: devId, lv: V.house.get(R.houseOf(V, devId))?.lv || 0 }); g.restore(); ctx = was; },
});
const trip=voyage({ melon: () => mate.melonAt(), goMelon: () => mate.goMelon(),
  // どうくつの じぶん（しまと おなじ ふく・ぼうし。(0,0)=あしもと）。もどりち = からだの うきあがり
  hero(c, wk, br = 0) { const keep = ctx, run = Math.sin(wk), up = Math.abs(run) * 3 + br; ctx = c; try { for (const k of [-1, 1]) dot(k * 6 + run * k * 3, -2, 5, shade(colOf(devId))); bodyFill(devId, colOf(devId), 0, -15 - up, 12, 13); drawEmoji(ctx, myAv, 0, -36 - up, 30); hatOn(devId, 0, -36 - up, 1); } finally { ctx = keep; } return up; },
  share:(peers,d)=>foodMenu.open(peers,{floor:d.z,day:d.day},null,true),
  state:()=>S,visible:()=>V,player:P,bag:()=>Vme,send,notice,now,avatar:()=>myAv,drawEmoji,sound:Sfx,
  stop(){
    if(seated!==null){seated=null;sendPose()}
    P.task=null;P.path=[];P.mode='hand';hold=null;project.hidden=true;resetPlan();bagUi();
  },
  focus:q=>{focus=q},
  people:()=>[...others].filter(([id,o])=>!formOf(id)||o.in>=0).map(([id,o])=>{const b=o.buf.at(-1)||[0,o.x,o.y],h=o.in>=0?o.in:-1;return {id,av:o.av,color:colOf(id),x:h<0?b[1]:h%S.W+2,y:h<0?b[2]:Math.floor(h/S.W)+2,note:h>=0?'🏠':at.get(id)==='dive'?'🤿':at.get(id)==='aqua'?'🐠':at.get(id)==='town'?'🎡':at.get(id)==='astra'?'🌠':at.get(id)==='dino'?'🦖':''}}),
  dive:()=>{townRow();life.diveRow()},town:()=>town.goTown(),dino:goDino,aqua:()=>life.aqua(),
  beast(v, bug){ P.path = []; P.task = { a: 'beast', v, bug, t0: performance.now(), pt: 0 }; mark = null; },
  warp(x,y){ P.x = x; P.y = y; P.path = []; P.task = null; },
  task(kind,i,r){
    if(!online)return false;
    const a=kind==='shop'||kind==='hit'?kind:'coast';
    setTask({a,kind,i,r,rep:kind==='hit'});return !!P.task;
  }
});
const life = lifeView({
  state: () => S, bag: () => Vme, send, notice, sound: Sfx, now, id: devId, player: P, others, emoji: drawEmoji, look: lookOf, ui: trip.ui, at,
  who: (id) => ({ av: id === devId ? myAv : others.get(id)?.av || avOf.get(id) || '', col: colOf(id) }),
  task({ i, r, go }) { if (!online) return false; setTask({ a: 'life', i, r, go }); return !!P.task; },
  confirm: (label, go, ok) => confirmAction(label, () => { resetPlan(); go(); bagUi(); }, ok),
  stop() { if (seated !== null) { seated = null; sendPose(); } P.task = null; P.path = []; P.mode = 'hand'; hold = null; project.hidden = true; resetPlan(); bagUi(); },
});
const mate = mateView({
  state: () => S, bag: () => Vme, send, act, notice, sound: Sfx, now, id: devId, player: P, room: IP, others, at, emoji: drawEmoji, ui: trip.ui, night: nightF, mood: (id, t) => mood(id, t), fire: (m) => trip.firework(m),
  who: (id) => ({ av: id === devId ? myAv : others.get(id)?.av || avOf.get(id) || '' }),
  task({ i, r, go }) { if (!online) return false; setTask({ a: 'life', i, r, go }); return !!P.task; },
  swing() { P.swing = performance.now(); P.face = 1; },
  stop() { if (seated !== null) { seated = null; sendPose(); } P.task = null; P.path = []; P.mode = 'hand'; hold = null; project.hidden = true; resetPlan(); bagUi(); },
  free: (h, x, y) => roomFree(h, x, y),
  cheer(x, y, n, money, inRoom, e, c) {
    const g = inRoom && roomGeo(), X = g ? g.X0 + x * g.C : x * T, Y = g ? g.Y0 + y * g.C : y * T;
    for (let k = 0; k < n; k++) hearts.push({ x: X + (Math.random() - 0.5) * 30, y: Y - 40, vx: (Math.random() - 0.5) * 80, life: 1.2, ...(g && { room: 1 }) });
    if (money || e) pop.push({ x: X, y: Y - 60, e: e || '🪙', n: money || c, life: 1.6 });
  },
});
let dino = null; const away = () => town.on || !!dino?.on, spotNow = () => (dino?.on ? dino : town), OUT = {
  state: () => S, bag: () => Vme, send, notice, sound: Sfx, now, id: devId, emoji: drawEmoji, ui: trip.ui, moods: openMood,
  who: (id) => ({ av: id === devId ? myAv : others.get(id)?.av || avOf.get(id) || '', col: colOf(id) }),
  walkTo(i, go) { if (!online) return; if (P.inside >= 0 || R.isleAt(S, Math.floor(P.y) * S.W + Math.floor(P.x)) >= 0) return notice('🏝️ じぶんの しまに かえってからね'); trip.cancel(); P.path = []; P.mode = 'hand'; hold = null; resetPlan(); bagUi(); setTask({ a: 'life', i, r: 1.6, go }); if (!P.task) notice('とおれないよ。きや いわを どけよう'); },
  changed() { if (away() && craft.paints) craft.hideAll(); closeMood(); hold = null; resetInput(); requestAnimationFrame(paintZoom); },
  kit: {
    screen: () => ({ SW, SH, Z, dpr }), lerp: lerpBuf, tint: tintCol, night: nightF, dusk: duskF, hour: hourNow, cold: () => cold.on, tree: (x, y, cs) => stampTree(x, y, cs, false), lamp: drawLamp,
    pet: (id) => mate.petFor(id), follow: (id, o, t) => mate.follow(id, o, t), adopt: () => mate.pet(), wear: (k, v) => setMyLook(k, v),
    person(c, x, y, id, wk, face, mine, t, trying) { const keep = ctx, was = LOOKS.get(id); if (trying) LOOKS.set(id, { ...was, [trying[0]]: trying[1] }); ctx = c; c.save(); c.translate(x, y); try { drawPlayer(0, 0, id === devId ? myAv : others.get(id)?.av || avOf.get(id) || '', colOf(id), wk, face, mine, t, undefined, id); } finally { c.restore(); ctx = keep; if (trying) was ? LOOKS.set(id, was) : LOOKS.delete(id); } },
    sky(c, t, x, y) { const air = skySet || R.skyAt(S, now()); if (!air.f && !air.bow) return; c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); drawSky(c, t, air, SW, SH, x, y, nightF()); c.restore(); },
  },
}, town = townView(OUT);
async function goDino() { try { dino ||= (await import('./dino-ui.js?v=2')).dinoView(OUT); } catch { return notice('つながりを たしかめて もういちど'); } if (!away()) dino.goDino(); }
let stars = null;
async function goAstra() {
  try {
    const { starIsland } = await import('./astra.js?v=5');
    const pier = S?.sites?.wharf;
    if (stars || away() || trip.ui.page !== 'fame' || !pier || !R.finished('wharf', pier)) return;
    trip.cancel();
    resetInput();
    P.path = []; P.task = null;
    stars = starIsland(room, OUT, () => { stars = null; last = performance.now(); });
  } catch (e) { console.error(e); notice('もういちど おしてね'); }
}
function townRow() {
  const f = document.querySelector('#voyage article');
  for (const [title, detail, go] of [
    ['🎡 おまちの しま', 'かいもの・おやつ・かんらんしゃ', () => town.goTown()],
    ['🦖 きょうりゅうの しま', 'たまご・そだてる・のる', goDino],
    ['🌠 アストラの ほしぞらじま', 'ほしを あつめて くじらを たすけよう', goAstra],
  ]) {
    const row = document.createElement('div');
    row.className = 'offer';
    row.innerHTML = '<span>' + title + '<small>' + detail + '</small></span>';
    f.append(row);
    trip.ui.button(row, 'いく', go, 'ok');
  }
}
function newTown() { const w = S.sites?.wharf, k = ['shima-town-', 'shima-dino-'].find((v) => !localStorage.getItem(v + room)); if (away() || !k || !w || !R.finished('wharf', w)) return; localStorage.setItem(k + room, '1'); setTimeout(() => away() || notice(k === 'shima-town-' ? '🎡 おまちの しまへ ふねが でるよ！ 🚢 ふなつきばへ' : '🦖 きょうりゅうの しまへ ふねが でるよ！ 🚢 ふなつきばへ'), 1500); }
guide = makeGuide({
  key: 'shima-guide-' + room, view: () => V, me: () => Vme, id: devId, player: P, now, build: suggestLot, map: () => trip.map(), sound: Sfx, notice,
  go(k) { trip.cancel(); resetPlan(); P.mode = 'hand'; hold = null; bagUi(); setTask(k.a === 'shop' ? { a: 'shop', i: R.shopDoor(V), r: R.SHOP_REACH } : k); if (!P.task) notice('とおれないよ'); },
  busy: () => !online || P.inside >= 0 || P.mode === 'build' || !!plan || craft.mode || life.sea.on || away() || !project.hidden || !shopEl.hidden || !document.querySelector('#voyage').hidden || !document.querySelector('#sack').hidden,
});
// ---- 🏠: ひらいて いる ものを とじる → ✋ に もどる → なにも なければ ホームへ。うえに ある ものから じゅんばん ----
const $ = (q) => document.querySelector(q), shown = (q) => { const e = $(q); return !!e && !e.hidden; }, press = (q) => () => $(q)?.click();
const BACK = [
  [() => !!stars, () => stars.back()],
  [() => !!moodBar, closeMood],
  [() => shown('#meals'), press('#meals .dismiss')],
  [() => shown('#shutter'), press('#shutter .no')],
  [() => shown('#salon'), press('#salon header button')],
  [() => !shopEl.hidden && !shopEl.querySelector('.trade').hidden, () => { shopEl.querySelector('.trade').hidden = true; }],
  [() => !shopEl.hidden, () => { shopEl.hidden = true; }],
  [() => !sackEl.hidden, closeSack],
  [() => shown('#voyage'), press('#voyage header button')],
  [() => life.sea.on, () => life.sea.close()],
  [() => away() && spotNow().back(), () => spotNow().back(true)],
  [() => !away() && !project.hidden, () => { project.hidden = true; }],
  [() => !away() && !confirmBar.hidden, () => confirmBar.firstElementChild.click()],
  [() => !!craft.mode, () => craft.close()],
  [() => !away() && shown('#reel'), () => trip.cancel()],
  [() => !away() && P.mode !== 'hand', () => { resetPlan(); P.mode = 'hand'; bagUi(); }],
];
window.IroBack = () => { if (!online || !Vme) return false; const q = BACK.find(([on]) => on()); if (!q) return false; q[1](); Sfx.pop(); backIcon(); return true; }; // つながって いない ときは いつでも ホームへ
function backIcon() { const a = $('.back'), t = online && Vme && BACK.some(([on]) => on()) ? '✖️' : '🏠'; if (a && a.textContent !== t) { a.textContent = t; a.setAttribute('aria-label', t === '🏠' ? 'ホームへ' : 'とじる'); } }
setInterval(backIcon, 200);
connect(); requestAnimationFrame(loop);
window.__shima = { town, get dino() { return dino; }, goDino, ball: bs, craft, life, mate, trip, get guide() { return guide; }, set sky(v) { skySet = v; }, set cold(v) { coldSet = v; }, set season(v) { seasonSet = v; }, warp(ms) { tOff += ms; }, drawNow: () => draw(performance.now()), Gd, looks: LOOKS, shells, get S() { return S; }, get V() { return V; }, get me() { return Vme; }, R, P, IP, set hour(v) { hourSet = v; }, tapTile, roomTap, roomGeo, enterHouse, exitHouse, act, others, on, toScreen:(x,y)=>{const {cx,cy}=camera();return [(x*T-cx)*Z+SW/2,(y*T-cy)*Z+SH/2]}, get online() { return online; }, room };
