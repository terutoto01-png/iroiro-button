import * as R from '../../shima/rules.js';
import * as L from '../../shima/life.js';
import { Town } from './town.js';
import { Astra } from './astra.js';
import { Dino } from './dino.js';

// ゆきだるま・じぶんの おみせ・うみ・すいぞくかん。
// ほぞんは それぞれ 1ぎょう（snow / aqua）。みせ（P.stall）と うみの きろくは その ひとの ぎょうに いれる。
// くばるのは かわった ものだけ。うれた かず・さかなの いち・てんきは とけいから きまるので おくらない
export class Life {
  constructor(island) {
    this.w = island; this.dirty = new Set();
    this.dive = new Map(); // もぐって いる ひと pid → { x, y, t, air }
    this.at = new Map(); // どこに いるか pid → 'dive' | 'aqua' | 'town'
    this.town = new Town(this); this.dino = new Dino(this); this.astra = new Astra(this);
    const S = island.S, q = island.sql, read = (k) => { const r = q.exec('SELECT v FROM meta WHERE k = ?', k).toArray()[0]; return r && JSON.parse(r.v); };
    S.snow = read('snow') || { day: -1, balls: [], men: [], n: 0 };
    const here = new Set(island.ctx.getWebSockets().map((o) => o.deserializeAttachment()?.pid)); // 休止から もどっても、つないだままの ひとは もった まま
    for (const b of S.snow.balls) if (!here.has(b.by)) delete b.by;
    S.aqua = read('aqua') || L.newAqua();
    L.setStalls(S);
    for (const [id, p] of island.players) if (p.stall) L.setStalls(S, id, p.stall);
  }
  ready() { if (this.w.S.day) this.morning(this.w.S.day, Date.now(), true); }
  flush() {
    for (const k of this.dirty) {
      const v = this.w.S[k];
      this.w.sql.exec('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)', k, JSON.stringify(v));
    }
    const n = this.dirty.size; this.dirty.clear(); return n;
  }
  save(k) { this.dirty.add(k); this.w.later(); }
  all() { const S = this.w.S; return { snow: { balls: S.snow.balls, men: S.snow.men }, stalls: [...S.stalls], aqua: S.aqua, at: [...this.at] }; }

  // ---- あさ ----
  morning(day, now, quiet) {
    const S = this.w.S, W = S.snow; if (W.day === day) return;
    const cold = R.winter(day * R.DAY_MS), had = W.balls.length + W.men.length, held = W.balls.filter((b) => b.by);
    W.day = day; W.balls = cold ? held.concat(L.newBalls(S, day)).slice(0, L.BALL_N) : []; if (!cold) W.men = []; // はるに なると とける
    if (cold || had) { this.save('snow'); if (!quiet) this.w.all({ t: 'snow', balls: W.balls, men: W.men }); }
    if (!quiet && R.dayWeather(S, day) === 'rain') this.w.garden.rain(day);
  }

  // ---- ゆきだま ----
  ballOf(P) { return this.w.S.snow.balls.findIndex((b) => b.by === P.id); }
  moved(P, x, y, hin, now) {
    const v = this.ballOf(P); if (v < 0) return;
    if (hin >= 0) return this.drop(P);
    const S = this.w.S, b = S.snow.balls[v], g = S.g[Math.floor(y) * S.W + Math.floor(x)];
    if (g === R.G.GRASS) b.d = Math.min(L.ROLL, b.d + Math.hypot(x - P.x, y - P.y)); // ゆきの うえだけ ふとる
    b.x = x; b.y = y;
  }
  tell(v) { this.save('snow'); this.w.all({ t: 'snow', b: [v, this.w.S.snow.balls[v]] }); }
  drop(P, m) {
    const v = this.ballOf(P); if (v < 0) return; const S = this.w.S, b = S.snow.balls[v]; delete b.by; b.x = P.x; b.y = P.y;
    if (m && Number.isFinite(m.x) && Number.isFinite(m.y) && Math.hypot(m.x - P.x, m.y - P.y) < 2 && R.walkable(S, Math.floor(m.y) * S.W + Math.floor(m.x))) { b.x = +m.x.toFixed(2); b.y = +m.y.toFixed(2); }
    b.d = +b.d.toFixed(1); this.tell(v);
  }
  snow(ws, P, m) {
    const S = this.w.S, W = S.snow, no = (why) => this.w.send(ws, { t: 'snow', why }), b = W.balls[m.v], mine = this.ballOf(P);
    if (P.in >= 0) return no('far');
    if (m.a === 'drop') return this.drop(P, m);
    if (m.a === 'grab') {
      if (!b || mine >= 0) return no('gone'); if (b.by) return no('busy'); if (Math.hypot(b.x - P.x, b.y - P.y) > 2.4) return no('far');
      b.by = P.id; return this.tell(m.v);
    }
    if (m.a === 'join') { // もって いる ゆきだまを、おいて ある ゆきだまの うえに
      if (mine < 0 || !b || b.by) return no('gone'); if (Math.hypot(b.x - P.x, b.y - P.y) > 2.8) return no('far');
      if (!L.manSpot(S, b.x, b.y)) return no('spot'); if (W.men.length >= L.MEN_MAX) return no('max');
      const top = W.balls[mine], [lo, hi] = [b, top].sort((p, q) => q.d - p.d), man = { id: ++W.n, x: b.x, y: b.y, a: +L.ballR(lo.d).toFixed(2), b: +Math.max(L.ballR(lo.d) * 0.62, L.ballR(hi.d) * 0.86).toFixed(2), own: P.id, by: P.av, h: 'none', c: 0, f: 0 };
      W.men.push(man); W.balls = W.balls.filter((q) => q !== b && q !== top); R.addFame(S.fest, Math.round(60 * (man.a + man.b)), Date.now()); this.w.dirty.meta = true;
      this.save('snow'); return this.w.all({ t: 'snow', balls: W.balls, man, made: P.id });
    }
    const man = W.men.find((q) => q.id === m.id); if (!man) return no('gone'); if (Math.hypot(man.x - P.x, man.y - P.y) > 3.2) return no('far');
    if (m.a === 'dress') { L.dressMan(man, m); this.save('snow'); return this.w.all({ t: 'snow', man }); } // かざりつけは だれでも
    if (m.a === 'melt') { if (man.own !== P.id) return no('owner'); W.men = W.men.filter((q) => q !== man); this.save('snow'); return this.w.all({ t: 'snow', del: man.id }); }
  }
  clear(tiles) { // いえを たてた ところの ゆきだるま・ゆきだまは どかす
    const S = this.w.S, W = S.snow, hit = (q) => tiles.includes(Math.floor(q.y) * S.W + Math.floor(q.x)), n = W.men.length + W.balls.length;
    W.men = W.men.filter((q) => !hit(q)); W.balls = W.balls.filter((q) => !hit(q)); if (W.men.length + W.balls.length !== n) { this.save('snow'); this.w.all({ t: 'snow', balls: W.balls, men: W.men }); }
  }

  // ---- みせ ----
  shop(ws, P, m, now) {
    const w = this.w, S = w.S, reply = (o) => w.send(ws, { t: 'mk', ...o, a: m.a, me: w.mine(P) });
    if (P.in >= 0) return reply({ why: 'far' });
    const st = S.stalls.get(P.id), spot = m.a === 'open' || m.a === 'shift' ? m.i : st?.i;
    if (!Number.isInteger(spot) || Math.hypot(P.x - (spot % S.W) - 0.5, P.y - Math.floor(spot / S.W) - 0.5) > 3) return reply({ why: 'far' });
    if (m.a === 'bouquet') { const ok = L.makeBouquet(P); w.dirty.p.add(P.id); w.later(); return reply(ok ? { ok: 1 } : { why: 'item' }); }
    if ((m.a === 'open' || m.a === 'shift') && [...w.online()].some((q) => q.in < 0 && L.stallTiles(spot).includes(Math.floor(q.y) * S.W + Math.floor(q.x)) && q !== P)) return reply({ why: 'target' });
    const { st: next, ...out } = L.runStall(S, P, m, now);
    if (!out.ok) return reply(out);
    P.stall = next; L.setStalls(S, P.id, next);
    if (m.a === 'cash') { R.addFame(S.fest, Math.ceil(out.got / 20), now); w.dirty.meta = true; }
    w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush());
    w.all({ t: 'mk', id: P.id, st: next }); reply(out);
  }

  // ---- うみ ----
  place(P, where) { if (where) this.at.set(P.id, where); else this.at.delete(P.id); this.w.all({ t: 'at', id: P.id, at: where || 0 }); }
  sea(ws, P, m, now) {
    const w = this.w, S = w.S, d = this.dive.get(P.id), site = S.sites.wharf, reply = (o) => w.send(ws, { t: 'sea', ...o, me: w.mine(P) });
    if (!d && m.a === 'mv') this.dive.set(P.id, { x: +m.x || 0, y: +m.y || 0, t: now, air: now }); // 休止から もどった とき
    const near = site && R.finished('wharf', site) && P.in < 0 && Math.hypot(P.x - (site.door % S.W) - 0.5, P.y - Math.floor(site.door / S.W) - 0.5) <= 3;
    if (m.a === 'out') { this.dive.delete(P.id); return this.place(P); }
    if (!near) { this.dive.delete(P.id); this.place(P); return reply({ a: 'far' }); }
    if (m.a === 'in') {
      this.drop(P); this.dive.set(P.id, { x: L.SEA_W / 2, y: 0.4, t: now, air: now }); this.place(P, 'dive');
      reply({ a: 'in' }); for (const [id, q] of this.dive) if (id !== P.id) w.send(ws, { t: 'dv', id, x: q.x, y: q.y }); return;
    }
    if (m.a === 'tank') {
      const T = L.TANKS[L.tankOf(P) + 1]; if (!T || !L.canPay(P, T.cost)) return reply({ a: 'short' });
      L.pay(P, T.cost); P.tank = L.tankOf(P) + 1; w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); return reply({ a: 'tank', lv: P.tank });
    }
    if (!d) return;
    if (m.a === 'mv') {
      const x = +m.x, y = +m.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const dt = Math.min(2, (now - d.t) / 1000); d.t = now;
      if (x < 0 || x > L.SEA_W || y < 0 || y > L.TANKS[L.tankOf(P)].depth + 0.5 || Math.hypot(x - d.x, y - d.y) > dt * 14 + 1.5) return;
      d.x = x; d.y = y; if (y < 1) d.air = now;
      const s = JSON.stringify({ t: 'dv', id: P.id, x: +x.toFixed(2), y: +y.toFixed(2) });
      for (const o of w.ctx.getWebSockets()) { const id = o.deserializeAttachment()?.pid; if (id && id !== P.id && this.dive.has(id)) w.send(o, s); } // もぐって いる ひとに だけ
      return;
    }
    if (m.a === 'get') {
      const got = now - d.air > (L.TANKS[L.tankOf(P)].air + 8) * 1000 ? { did: 'air' } : L.seaCatch(S, P, d, m.k, m.v, now, 1.3);
      if (got?.did === 'got') { w.dirty.p.add(P.id); w.later(); if (m.k === 'f') w.progMission(P, 'fish', now); }
      return reply({ a: 'get', kind: m.k, v: m.v, ...got });
    }
  }
  // ---- すいぞくかん ----
  aqua(ws, P, m, now) {
    const w = this.w, S = w.S, site = S.sites.aqua, reply = (o) => w.send(ws, { t: 'aq', a: m.a, ...o, me: w.mine(P) });
    if (m.a === 'out') return this.place(P);
    if (!site || !R.finished('aqua', site) || P.in >= 0 || Math.hypot(P.x - (site.door % S.W) - 0.5, P.y - Math.floor(site.door / S.W) - 0.5) > 2.6) return reply({ why: 'far' });
    if (m.a === 'in') { this.drop(P); return this.place(P, 'aqua'); }
    const r = L.runAqua(S, P, m, now); if (!r.ok) return reply(r);
    this.save('aqua'); w.dirty.p.add(P.id); if (m.a === 'give') w.dirty.meta = true;
    w.ctx.storage.transactionSync(() => w.flush());
    w.all({ t: 'aq', set: m.a === 'give' ? { k: r.k, n: S.aqua.f[r.k], by: S.aqua.by[r.k] } : r.del ? { del: r.del } : { d: r.d } });
    reply(r);
  }
  message(ws, P, m, now) {
    if (m.t === 'snow') return this.snow(ws, P, m);
    if (m.t === 'mk') return this.shop(ws, P, m, now);
    if (m.t === 'aq') return this.aqua(ws, P, m, now);
    if (m.t === 'town') return this.town.message(ws, P, m, now);
    if (m.t === 'dino') return this.dino.message(ws, P, m, now);
    return this.sea(ws, P, m, now);
  }
  left(id) { this.dive.delete(id); this.town.left(id); this.dino.left(id); this.astra.left(id); const P = this.w.players.get(id); if (P) { this.drop(P); this.place(P); } }
}
