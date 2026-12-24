// しまぐらし の サーバー（Cloudflare Workers + Durable Objects）
// ・あいことば 1つ = しま 1つ = Island 1つ。しまの ほんとうの ようすは ここが もつ（SQLite に のこす）
// ・がめんは 「おねがい」を おくり、ここが きまり（shima/rules.js）で たしかめて、かわった ますを みんなに くばる
// ・じかんで かわる もの（さくもつ・たいきゅうの もどり）は はじまった じかんだけ もち、みる ときに けいさんする。だれも いない あいだは うごかない
import { DurableObject } from 'cloudflare:workers';
import { initCoast, coastAction } from './coast.js';
import { Social } from './social.js';
import { Garden } from './garden.js';
import { Life } from './life.js';
import { Mates } from './mates.js';
import * as R from '../../shima/rules.js';

const W = 96, H = 80, CH = 16; // しまの おおきさ・ひとつの かたまり
const MAX_MSG = 2048, MAX_PER_SEC = 30, FLUSH_MS = 3000, POS_MS = 150;
const AVS = new Set(R.AVS);

function okOrigin(o) {
  if (!o) return false;
  if (o === 'https://terutoto01-png.github.io') return true;
  return /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)(:\d+)?$/.test(o);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/island\/([a-zA-Z0-9_-]{1,40})(\/stats)?$/);
    if (!m) return new Response('not found', { status: 404 });
    const stub = env.ISLAND.get(env.ISLAND.idFromName(m[1]));
    if (m[2]) return stub.fetch(new Request('https://x/stats'));
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    if (!okOrigin(req.headers.get('Origin'))) return new Response('forbidden', { status: 403 });
    return stub.fetch(req);
  },
};

export class Island extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.fast = +(env.FAST || 1);
    // 休止中もアプリを起こさずに接続確認へ応答する。
    ctx.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
    this.social = new Social(this);
    this.bench = {wood:0,stone:0,by:{}};
    this.bonus = Math.max(0,Number(env.START_BONUS)||0);
    this.epoch = Math.floor(Math.random() * 1e9); // この インスタンスの しるし（つなぎなおしで さぶんを おくれるか）
    this.log = []; this.rates = new Map(); this.posQ = new Set(); this.posT = 0; this.flushT = 0;
    this.dirty = { c: new Set(), p: new Set(), cr: new Set(), h: new Set(), meta: false };
    ctx.blockConcurrencyWhile(async () => this.load());
  }

  // ---- ほぞん ----
  load() {
    const q = (s, ...a) => this.sql.exec(s, ...a);
    q('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)');
    q('CREATE TABLE IF NOT EXISTS chunk (id INTEGER PRIMARY KEY, v TEXT)');
    q('CREATE TABLE IF NOT EXISTS crop (i INTEGER PRIMARY KEY, v TEXT)');
    q('CREATE TABLE IF NOT EXISTS player (id TEXT PRIMARY KEY, v TEXT)');
    q('CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, v TEXT)');
    q('CREATE TABLE IF NOT EXISTS house (i INTEGER PRIMARY KEY, v TEXT)');
    const meta = q("SELECT v FROM meta WHERE k = 'world'").toArray()[0];
    this.stock = {};
    this.players = new Map();
    if (!meta) {
      const seed = 1 + Math.floor(Math.random() * 2e9);
      this.S = R.newState(R.makeWorld(seed, W, H), this.fast); this.ver = 1;
      for (let c = 0; c < (W / CH) * (H / CH); c++) this.dirty.c.add(c);
      this.dirty.meta = true; this.flush();
    } else {
      const m = JSON.parse(meta.v), w = { W: m.W, H: m.H, seed: m.seed, g: new Uint8Array(m.W * m.H), o: new Uint8Array(m.W * m.H) };
      for (const r of q('SELECT id, v FROM chunk')) {
        const c = JSON.parse(r.v), cx = r.id % (m.W / CH), cy = Math.floor(r.id / (m.W / CH));
        for (let k = 0; k < CH * CH; k++) { const i = (cy * CH + Math.floor(k / CH)) * m.W + cx * CH + (k % CH); w.g[i] = c.g.charCodeAt(k) - 48; w.o[i] = c.o.charCodeAt(k) - 48; }
      }
      this.S = R.newState(w, this.fast); this.stock = m.stock || {}; this.S.day = m.day; this.S.sold = m.sold || {}; this.ver = m.ver; this.bench = m.bench || this.bench;
      for (const r of q('SELECT i, v FROM crop')) this.S.crop.set(r.i, JSON.parse(r.v));
      for (const r of q('SELECT i, v FROM house')) this.S.house.set(r.i, JSON.parse(r.v));
    }
    for (const r of q('SELECT id, v FROM player')) { const p = JSON.parse(r.v); R.tidyGear(p); this.players.set(r.id, p); }
    for(const [i,room] of this.S.house){
      const owner=this.players.get(room.own);
      if(owner&&R.furnishBed(room,owner)){
        this.dirty.h.add(i);this.dirty.p.add(owner.id);
      }
    }
    if(this.dirty.h.size)this.ctx.storage.transactionSync(()=>this.flush());
    this.garden = new Garden(this); // さきに よむ。あたらしい しせつが みちや かざりの うえに できない ように
    this.life = new Life(this);
    initCoast(this,meta && JSON.parse(meta.v).coast);
    this.mates = new Mates(this); if (this.S.day) this.mates.morning(this.S.day, Date.now(), true);
    this.life.ready();
    this.use('wake');
  }
  chunkOf(i) { return Math.floor(R.ty(this.S, i) / CH) * (W / CH) + Math.floor(R.tx(this.S, i) / CH); }
  markTiles(tiles) { for (const i of tiles) { this.dirty.c.add(this.chunkOf(i)); this.dirty.cr.add(i); } }
  later() { if (!this.flushT) this.flushT = setTimeout(() => { this.flushT = 0; this.flush(); }, FLUSH_MS); }
  flush() {
    const q = (s, ...a) => this.sql.exec(s, ...a); let rows = 0;
    for (const c of this.dirty.c) {
      const cx = c % (W / CH), cy = Math.floor(c / (W / CH)); let g = '', o = '';
      for (let k = 0; k < CH * CH; k++) { const i = (cy * CH + Math.floor(k / CH)) * W + cx * CH + (k % CH); g += String.fromCharCode(48 + this.S.g[i]); o += String.fromCharCode(48 + this.S.o[i]); }
      q('INSERT OR REPLACE INTO chunk (id, v) VALUES (?, ?)', c, JSON.stringify({ g, o })); rows++;
    }
    for (const i of this.dirty.cr) { const c = this.S.crop.get(i); if (c) q('INSERT OR REPLACE INTO crop (i, v) VALUES (?, ?)', i, JSON.stringify(c)); else q('DELETE FROM crop WHERE i = ?', i); rows++; }
    for (const i of this.dirty.h) { const h = this.S.house.get(i); if (h) q('INSERT OR REPLACE INTO house (i, v) VALUES (?, ?)', i, JSON.stringify(h)); else q('DELETE FROM house WHERE i = ?', i); rows++; }
    for (const id of this.dirty.p) { const p = this.players.get(id); if (p) { this.syncDex(p); q('INSERT OR REPLACE INTO player (id, v) VALUES (?, ?)', id, JSON.stringify(p)); rows++; } }
    if (this.dirty.meta || this.dirty.c.size) { const S = this.S; q("INSERT OR REPLACE INTO meta (k, v) VALUES ('world', ?)", JSON.stringify({ W: S.W, H: S.H, seed: S.seed, day: S.day, sold: S.sold, bench:this.bench, stock:this.stock, coast:this.coast, ver: this.ver })); rows++; }
    rows += (this.garden?.flush() || 0) + (this.life?.flush() || 0) + (this.mates?.flush() || 0);
    this.dirty = { c: new Set(), p: new Set(), cr: new Set(), h: new Set(), meta: false };
    if (rows) { this.use('rows', rows + 1); this.saveUse(); }
  }
  // ---- つかった りょう（むりょうわくの めやす） ----
  use(k, n = 1) { const d = new Date(Date.now() + R.JST).toISOString().slice(0, 10); if (!this.u || this.u.day !== d) this.u = { day: d, ...(this.readUse(d) || {}) }; this.u[k] = (this.u[k] || 0) + n; }
  readUse(d) { const r = this.sql.exec('SELECT v FROM usage WHERE day = ?', d).toArray()[0]; return r && JSON.parse(r.v); }
  saveUse() { if (this.u) this.sql.exec('INSERT OR REPLACE INTO usage (day, v) VALUES (?, ?)', this.u.day, JSON.stringify({ ...this.u, day: undefined })); }

  // ---- つなぐ ----
  async fetch(req) {
    if (new URL(req.url).pathname === '/stats') {
      const days = this.sql.exec('SELECT day, v FROM usage ORDER BY day DESC LIMIT 7').toArray().map(r => ({ day: r.day, ...JSON.parse(r.v) }));
      return Response.json({ ver: this.ver, players: this.players.size, online: this.ctx.getWebSockets().length, today: this.u, days });
    }
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ pid: null });
    return new Response(null, { status: 101, webSocket: client });
  }
  send(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); this.use('out'); } catch (e) {} }
  all(o, except) { const s = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== except && ws.deserializeAttachment()?.pid) this.send(ws, s); }
  pub(p) { return { id: p.id, av: p.av, x: p.x, y: p.y, in: p.in ?? -1 }; }
  syncDex(p) {
    if (!p?.bag) return;
    const set = new Set(p.dex || []);
    let changed = false;
    for (const k of Object.keys(p.bag)) if (p.bag[k] > 0 && !set.has(k)) { set.add(k); changed = true; }
    if (changed) p.dex = [...set];
  }
  ensureMissions(p, now) {
    const d = R.dayOf(now);
    if (p.ms?.day === d) return p.ms;
    p.ms = { day: d, ids: R.dailyMissions(this.S.seed, d, (id) => R.missionOpen(this.S, p, id, now)).map((m) => m.id), p: [0, 0, 0], c: [0, 0, 0] };
    this.dirty.p.add(p.id);
    return p.ms;
  }
  progMission(p, id, now, delta = 1) {
    const ms = this.ensureMissions(p, now);
    const list = R.missionList(ms, this.S.seed, ms.day);
    const idx = list.findIndex((m) => m.id === id);
    if (idx < 0 || ms.c[idx]) return;
    const next = Math.min(list[idx].need, (ms.p[idx] || 0) + delta);
    if (next !== ms.p[idx]) { ms.p[idx] = next; this.dirty.p.add(p.id); }
  }
  mine(p) { this.syncDex(p); return { grove:p.grove||null, dino:p.dino||null, yard:p.yard||{}, sea:p.sea||null, tank:p.tank||0, fr:p.fr||{}, tk:p.tk||null, xm:p.xm||null, ny:p.ny||null, leaf:p.leaf||null,hf:p.hf||null, pet:p.pet||null, wd:p.wd||[], pw:p.pw||[], dig:p.dig||null, shore:p.shore||null, met:p.met||[], pals:p.pals||[], dex:p.dex||[], ms:p.ms||null, rank:p.rank||0, stockRev:p.stockRev||0, giftRev:p.giftRev||0,craftRev:p.craftRev||0, visited:!!p.visited,rod:!!p.rod,money: p.money, bag: p.bag, hun: p.hun, lh: p.lh || 0, gv: p.gv || {} }; }
  hs(i) { const h = this.S.house.get(i), p = this.players.get(h.own); return [i, h.own, h.f, p ? p.av : '', h.wp || '', h.fl || '', h.active || [], h.lv || 0]; }

  async webSocketMessage(ws, raw) {
    this.use('in');
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const att = ws.deserializeAttachment() || {};
    const now = Date.now(), r = this.rates.get(ws);
    if (!r || now - r.t > 1000) this.rates.set(ws, { t: now, c: 1 });
    else if (++r.c > MAX_PER_SEC) { const P = att.pid && this.players.get(att.pid); if (m.t === 'do' && P && Number.isInteger(m.n)) this.send(ws, { t: 'r', n: m.n, ok: false, why: 'busy', me: this.mine(P), v: this.ver, d: [] }); return; } // しごとは かならず こたえる（がめんの さきよみが のこらない）
    if (m.t === 'hi') return this.hello(ws, m, now);
    const P = att.pid && this.players.get(att.pid); if (!P) return;
    this.advanceDay(now);
    if(att.pose?.seat?.k==='sleep')this.social.rest(ws,P,now);
    if(m.t==='rest'||m.t==='day')return;
    if(m.t==='astra')return this.life.astra.message(ws,P,m,now);
    if(m.t==='stock')return this.transferStock(ws,P,m,att);
    if(m.t==='food')return this.social.food(ws,P,m);
    if (m.t === 'wave') {
      if(now-(P.wave||0)>1000){P.wave=now;for(const peer of this.social.peers(P.in)) this.send(peer,{t:'wave',id:P.id,k:Number.isInteger(m.k)&&R.MOODS[m.k]?m.k:0});}
      return;
    }
    if (m.t === 'gd') return this.garden.message(ws, P, m, now);
    if (m.t === 'snow' || m.t === 'mk' || m.t === 'sea' || m.t === 'aq' || m.t === 'town' || m.t === 'dino') return this.life.message(ws, P, m, now);
    if (m.t === 'tr' || m.t === 'pet' || m.t === 'leaf' || m.t === 'melon' || m.t === 'song' || m.t === 'hid' || m.t === 'seek' || m.t === 'ball' || m.t === 'diary') return this.mates.message(ws, P, m, now);
    if (m.t === 'post') return this.garden.post(ws, P, m, now);
    if (m.t === 'av') { if (!AVS.has(m.av) || P.av === m.av) return; P.av = m.av; this.dirty.p.add(P.id); this.later(); return this.all({ t: 'av', id: P.id, av: P.av }, ws); }
    if (m.t === 'look') return this.garden.look(ws, P, m);
    if (m.t === 'found') return this.garden.found(P, m);
    if (m.t === 'shore') return coastAction(this,ws,P,m,now);
    if (m.t === 'pose') return this.social.move(ws,P,m);
    if (m.t === 'donate') return this.social.donate(ws,P,m);
    if (m.t === 'claim') {
      const ms = this.ensureMissions(P, now);
      const idx = m.i;
      const list = R.missionList(ms, this.S.seed, ms.day);
      if (!Number.isInteger(idx) || idx < 0 || idx >= list.length || ms.c[idx] || (ms.p[idx] || 0) < list[idx].need) {
        this.send(ws, { t: 'claim', ok: false, me: this.mine(P) });
        return;
      }
      const spec = list[idx];
      ms.c[idx] = 1;
      P.money += spec.money;
      P.bag[spec.item] = (P.bag[spec.item] || 0) + spec.itemN;
      P.rank = (P.rank || 0) + 1;
      this.dirty.p.add(P.id);
      this.ctx.storage.transactionSync(() => this.flush());
      this.send(ws, { t: 'claim', ok: true, i: idx, me: this.mine(P) });
      return;
    }
    if (m.t === 'mv') return this.move(ws, P, m, now);
    if (m.t === 'do') return this.act(ws, P, m, now);
  }

  transferStock(ws, p, m, att) {
    const { k, n, put, rev } = m;
    const reply = ok => this.send(ws, { t: 'stock', stock: this.stock, me: this.mine(p), ok });
    if (att.mining || typeof k !== 'string' || !Object.hasOwn(R.STOCK, k) ||
        typeof put !== 'boolean' || !Number.isSafeInteger(n) || n < 1 || rev !== (p.stockRev || 0)) return reply(false);
    const [from, to] = put ? [p.bag, this.stock] : [this.stock, p.bag];
    const total = (to[k] || 0) + n;
    if (!(from[k] >= n) || !Number.isSafeInteger(total)) return reply(false);
    from[k] -= n;
    if (!from[k]) delete from[k];
    to[k] = total;
    p.stockRev = rev + 1;
    this.dirty.p.add(p.id);
    this.dirty.meta = true;
    this.ctx.storage.transactionSync(() => this.flush());
    reply(true);
    this.all({ t: 'stock', stock: this.stock }, ws);
  }

  advanceDay(now) {
    const day=R.dayOf(now);
    if (this.S.day===day) return;
    const last=this.S.day, tiles=R.daily(this.S,now,this.players.values());
    if(last)this.garden.morning(last,day);
    this.life.morning(day,now);
    this.mates.morning(day,now);
    if(tiles.length)this.changed(tiles,null);
    this.dirty.meta=true;
    this.refreshMine(day);
    for(const ws of this.ctx.getWebSockets()){
      const p=this.players.get(ws.deserializeAttachment()?.pid);
      if(p)this.send(ws,{t:'day',day,sold:this.S.sold,ms:this.ensureMissions(p,now)});
    }
    this.later();
  }
  hello(ws, m, now) {
    if (typeof m.id !== 'string' || !/^[a-z0-9]{16}$/.test(m.id)) return ws.close(1008, 'id');
    for (const o of this.ctx.getWebSockets()) if (o !== ws && o.deserializeAttachment()?.pid === m.id) { o.serializeAttachment({ pid: null }); try { o.close(4000, 'again'); } catch (e) {} }
    let P = this.players.get(m.id);
    if (!P) {
      const spots=[[0,1.5],[-1.25,1.7],[1.25,1.7],[0,2.9],[-1.25,3.1],[1.25,3.1]];
      const [x,y]=spots.find(([x,y])=>[...this.online()].every(q=>q.in>=0||Math.hypot(q.x-W/2-x,q.y-H/2-y)>1))||spots[0];
      P = { id:m.id, av:'🐶', ...structuredClone(R.START), x:W/2+x, y:H/2+y, lh:0, mt:now };
      this.players.set(m.id,P);
    }
    if (AVS.has(m.av)) P.av = m.av;
    if (this.bonus && !P.dev) { P.money += this.bonus; P.dev = 1; }
    if (R.houseOf(this.S, P.id) < 0 && !(P.bag.house > 0)) P.bag.house = 1; // まえに きた ひとにも いえキット
    if (now - (P.mt || 0) > 600e3 && P.look?.form && P.look.form !== 'none') this.garden.reveal(P); // へんしんした まま かえった ひとは もとの すがたで
    P.mt = now; P.in = -1; this.dirty.p.add(P.id); this.later();
    this.advanceDay(now);
    this.ensureMissions(P, now);
    this.mates.note(P, 'come');
    ws.serializeAttachment({ pid: P.id, h:null });
    const others = [...this.online()].filter(p => p.id !== P.id).map(p => this.pub(p));
    const w = { t: 'w', stock:this.stock, coast:{...this.coast,cave:undefined}, bench:this.bench, ...this.life.all(), ...this.mates.all(), dn:this.mates.unread(P), garden:m.epoch===this.epoch&&m.gv===this.garden.ver?undefined:this.garden.all(), looks:this.garden.looks(), mail:P.mail||[], folk:[...this.players.values()].filter(p=>p.id!==P.id&&(p.look||R.houseOf(this.S,p.id)>=0)).map(p=>[p.id,p.av]), epoch: this.epoch, v: this.ver, now, fast: this.fast, me: { ...this.pub(P), ...this.mine(P) }, others, day: this.S.day, sold: this.S.sold, houses: [...this.S.house.keys()].map(i => this.hs(i)) };
    const since = m.epoch === this.epoch && this.log.length && m.v >= this.log[0].v - 1 ? m.v : -1;
    if (since >= 0) { const set = new Set(); for (const e of this.log) if (e.v > since) for (const i of e.tiles) set.add(i); w.d = [...set].map(i => R.tileInfo(this.S, i)); }
    else { const S = this.S; w.full = { W: S.W, H: S.H, seed: S.seed, g: b64(S.g), o: b64(S.o), d: [...new Set([...S.hp.keys(), ...S.crop.keys()])].map(i => R.tileInfo(S, i)) }; }
    this.send(ws, w);
    this.all({ t: 'pj', p: this.pub(P) }, ws);
  }
  *online() { for (const ws of this.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.pid, p = id && this.players.get(id); if (p) yield p; } }

  move(ws, P, m, now) {
    const x = +m.x, y = +m.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const hop = this.hops?.get(P.id); // ふねで わたった 直後に おくれて とどいた、出発まえの 位置
    if (hop && now - hop.t < 5000 && Math.hypot(x - hop.x, y - hop.y) < 2 && Math.hypot(x - P.x, y - P.y) > 4) return;
    const dt = Math.min(2000, now - (P.mt || now)), lim = R.SPEED * (P.hun > 0 ? 1 : R.HUNGRY_SPEED) * dt / 1000 * 1.5 + 1.2;
    const i = Math.floor(y) * W + Math.floor(x);
    if (x < 0 || y < 0 || x >= W || y >= H || Math.hypot(x - P.x, y - P.y) > lim || !R.walkable(this.S, i)) { this.send(ws, { t: 'pos', x: P.x, y: P.y }); P.mt = now; return; }
    const hin = Number.isInteger(m.h) && this.S.house.has(m.h) ? m.h : -1;
    if(hin>=0 && P.in!==hin && Math.hypot(x-(hin%W+R.HOUSE_W/2),y-(Math.floor(hin/W)+R.HOUSE_H+.5))>1.1){
      this.send(ws,{t:'stand',h:hin,exit:true});return;
    }
    const prev = ws.deserializeAttachment();
    if(hin===-1 && prev.pose?.key==='bench' && Math.hypot(x-P.x,y-P.y)>.01)this.social.move(ws,P,{h:-1});
    this.social.enter(ws,hin);
    this.life.moved(P, x, y, hin, now);
    P.x = x; P.y = y; P.mt = now; P.in = hin; this.dirty.p.add(P.id); this.later();
    this.posQ.add(P.id); if (!this.posT) this.posT = setTimeout(() => this.sendPos(), POS_MS);
  }
  sendPos() { this.posT = 0; const p = []; for (const id of this.posQ) { const q = this.players.get(id); if (q) p.push([id, Math.round(q.x * 100) / 100, Math.round(q.y * 100) / 100, q.in ?? -1]); } this.posQ.clear(); if (p.length) this.all({ t: 'ps', p }); }

  act(ws, P, m, now) {
    if (!Number.isInteger(m.n)) return;
    const a = { a: String(m.a), i: m.i, k: typeof m.k === 'string' ? m.k : '', c: m.c, x: m.x, y: m.y, v: m.v, m: m.m };
    this.advanceDay(now);
    let tiles = [];
    const occupied = a.a==='build' && Number.isInteger(a.i) && [...this.online()].some(q=>R.houseTiles(this.S,a.i).includes(Math.floor(q.y)*W+Math.floor(q.x)));
    const wrongRoom = ['place','take','deco','expand','style'].includes(a.a) ? P.in!==a.i : P.in>=0 && !['eat','gift','talk'].includes(a.a);
    const res = occupied||wrongRoom ? {ok:false,why:'target'} : R.apply(this.S, P, a, now);
    if(res.ok && a.a==='take')this.social.removed(a.i,this.S.house.get(a.i));
    if (res.ok) {
      if (res.broke && a.a === 'hit') this.progMission(P, 'gather', now);
      if (a.a === 'harvest') this.progMission(P, 'harvest', now);
      if (a.a === 'gift') this.progMission(P, 'gift', now);
      if (res.warm) this.mates.warm(res.warm, P);
      for (const [id, k, n] of res.gave || []) if (id !== P.id) { const q = this.players.get(id); if (q) { q.bag[k] = (q.bag[k] || 0) + n; this.dirty.p.add(id); this.giveTo(id, q); } }
      if (a.a === 'build') this.mates.note(P, 'house'); if (a.a === 'expand') this.mates.note(P, 'wide');
      if (a.a === 'build') { this.garden.clear(res.tiles); this.life.clear(res.tiles); this.mates.clear(res.tiles); }
      tiles = tiles.concat(res.tiles); if (res.sold) this.dirty.meta = true;
      for (const i of res.houses || []) { this.dirty.h.add(i); this.all({ t: 'h', h: this.hs(i) }, ws); }
    }
    this.dirty.p.add(P.id); this.later();
    if (tiles.length) this.changed(tiles, ws);
    this.send(ws, { t: 'r', n: m.n, ok: res.ok, h: res.ok && res.houses ? res.houses.map(i => this.hs(i)) : undefined, why: res.why, me: this.mine(P), v: this.ver, d: tiles.map(i => R.tileInfo(this.S, i)), sold: res.sold ? this.S.sold : undefined });
    if (res.sold) this.all({ t: 'sold', sold: this.S.sold }, ws);
  }
  giveTo(id, q) { for (const ws of this.ctx.getWebSockets()) if (ws.deserializeAttachment()?.pid === id) this.send(ws, { t: 'me', me: this.mine(q) }); }
  changed(tiles, actor) {
    this.ver++; this.log.push({ v: this.ver, tiles }); if (this.log.length > 2000) this.log.shift();
    this.markTiles(tiles); this.dirty.meta = true;
    this.all({ t: 'ch', v: this.ver, d: tiles.map(i => R.tileInfo(this.S, i)) }, actor);
  }

  async webSocketClose(ws) { this.bye(ws); }
  async webSocketError(ws) { this.bye(ws); }
  bye(ws) {
    const {pid:id,mining}=ws.deserializeAttachment()||{}; ws.serializeAttachment({ pid: null }); if(mining)this.refreshMine(); this.rates.delete(ws);
    if (id) {this.casts.delete(id); this.life.left(id); this.all({ t: 'pl', id });}
    if (![...this.online()].length) { if (this.flushT) { clearTimeout(this.flushT); this.flushT = 0; } this.flush(); }
  }
}

function b64(a) { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
