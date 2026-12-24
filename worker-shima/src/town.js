import * as R from '../../shima/rules.js';
import * as T from '../../shima/town.js';
import { wearSlot } from '../../shima/garden.js';

// おまちの しま。いちや のりものは おぼえて いる だけで、ほぞんしない（かった ものは その ひとの ぎょうに のこる）
// しらせるのは、おまちに いる ひとに だけ
export class Town {
  constructor(life) { this.life = life; this.w = life.w; this.here = new Map(); } // pid → { x, y, t, r: のりもの, s: [たべもの, あじ, とき] }
  pub(q, now) { return { x: q.x, y: q.y, r: q.r && now < q.r.end ? q.r : undefined, s: q.s && now - q.s[2] < T.SNACK_MS ? q.s : undefined, f: q.f, c: q.c && now - q.c[1] < T.SHOW_MS ? q.c : undefined, k: q.k, b: q.b }; }
  tell(o, but) { const s = JSON.stringify(o); for (const ws of this.w.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.pid; if (id && id !== but && this.here.has(id)) this.w.send(ws, s); } }
  show(P, q, now) { this.tell({ t: 'tw', id: P.id, ...this.pub(q, now) }); }
  left(id) { if (this.here.delete(id)) this.tell({ t: 'tw', id, out: 1 }); }
  open(P) { const s = this.w.S, site = s.sites?.wharf; return site && R.finished('wharf', site) && P.in < 0 && Math.hypot(P.x - (site.door % s.W) - 0.5, P.y - Math.floor(site.door / s.W) - 0.5) <= 3; }
  enter(ws, P, m, now) {
    const back = Number.isFinite(m.x) && Number.isFinite(m.y) && T.walkable(m.x, m.y), q = { x: back ? +(+m.x).toFixed(2) : T.START.x + (this.here.size % 3 - 1) * 0.7, y: back ? +(+m.y).toFixed(2) : T.START.y, t: now };
    if (back) { if (T.isKart(m.k)) { q.k = m.k; q.g = Number.isInteger(m.g) && m.g > 0 && m.g < T.ALL ? m.g : 0; } if (T.isBalloon(m.b)) q.b = m.b; } // つながりが きれる まえの つづき
    this.life.drop(P); this.here.set(P.id, q); this.life.place(P, 'town'); this.show(P, q, now); return q;
  }
  star(ws, P, q, now) { // 🏎️ ⭐を とおった
    const k = T.starAt(q.x, q.y, q.g); if (k < 0) return; q.g |= 1 << k; const w = this.w; if (q.g !== T.ALL) return w.send(ws, { t: 'town', a: 'star', g: q.g });
    q.g = 0; q.z = now + T.REST; const up = P.td === w.S.day ? 0 : T.LAP; if (up) { P.td = w.S.day; P.money += up; w.dirty.p.add(P.id); w.later(); } w.send(ws, { t: 'town', a: 'lap', up, me: w.mine(P) });
  }
  message(ws, P, m, now) {
    const w = this.w, reply = (o) => w.send(ws, { t: 'town', a: m.a, ...o, me: w.mine(P) });
    if (m.a === 'out') { this.left(P.id); return this.life.place(P); }
    if (!this.open(P)) { this.left(P.id); this.life.place(P); return reply({ a: 'far' }); }
    if (m.a === 'in') { const q = this.enter(ws, P, m, now); return reply({ x: q.x, y: q.y, all: [...this.here].filter(([id]) => id !== P.id).map(([id, o]) => [id, this.pub(o, now)]) }); }
    const q = this.here.get(P.id) || this.enter(ws, P, m, now); // サーバーが 休止から もどった とき
    if (m.a === 'mv') {
      const x = +m.x, y = +m.y, dt = Math.min(2000, now - q.t); if (q.r && now < q.r.end) return; q.t = now;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !T.walkable(x, y) || Math.hypot(x - q.x, y - q.y) > R.SPEED * (q.k >= 0 ? T.KART_SPEED : 1) * dt / 1000 * 1.5 + 1.2) return w.send(ws, { t: 'town', a: 'pos', x: q.x, y: q.y });
      const step = Math.hypot(x - q.x, y - q.y); q.x = x; q.y = y; if (q.k >= 0 && !(now < q.z)) this.star(ws, P, q, now); if (q.f && (step > 0.1 || m.f === 0)) { delete q.f; this.show(P, q, now); } return this.tell({ t: 'tw', id: P.id, x: +x.toFixed(2), y: +y.toFixed(2), m: 1 }, P.id);
    }
    if (m.a === 'key') { if (!Number.isInteger(m.n) || m.n < 0 || m.n > 7 || now - (q.p || 0) < 60) return; q.p = now; return this.tell({ t: 'tw', id: P.id, key: m.n }, P.id); }
    if (m.a === 'honk') { if (!(q.k >= 0) || now - (q.h || 0) < 500) return; q.h = now; return this.tell({ t: 'tw', id: P.id, honk: q.k }, P.id); }
    if (m.a === 'fly') { if (!(q.b >= 0)) return; const v = q.b; delete q.b; this.tell({ t: 'tw', id: P.id, fly: v, x: q.x, y: q.y }, P.id); return this.show(P, q, now); }
    if (m.a === 'kart') {
      if (q.r && now < q.r.end) return; if (m.k === -1) { delete q.k; delete q.g; } else { if (!T.isKart(m.k)) return reply({ why: 'item' }); if (!T.nearDoor(q, 'kart')) return reply({ why: 'far' }); q.k = m.k; q.g = 0; delete q.f; }
      this.show(P, q, now); return reply({ ok: 1, k: q.k });
    }
    if (m.a === 'ride') {
      if (!T.nearDoor(q, 'wheel')) return reply({ why: 'far' }); if (!q.r || now >= q.r.end) q.r = T.board([...this.here.values()].filter((o) => o !== q && o.r?.k >= 0 && now < o.r.end).map((o) => o.r), now);
      this.show(P, q, now); return reply({ ok: 1 });
    }
    if (m.a === 'train') {
      if (q.r && now < q.r.end) return; const n = m.n === 1 ? 1 : 0; if (![1, 2].some((c) => { const p = T.carOf(n, c, now); return Math.hypot(p.x - q.x, p.y - q.y) < 5; })) return reply({ why: 'far' });
      const r = T.boardTrain([...this.here.values()].filter((o) => o !== q && o.r).map((o) => o.r), n, now); if (!r) return reply({ why: 'full' }); q.r = r; delete q.f; this.show(P, q, now); return reply({ ok: 1 });
    }
    if (m.a === 'merry') { if (q.r && now < q.r.end) return; if (!T.nearDoor(q, 'merry')) return reply({ why: 'far' }); const r = T.boardMerry([...this.here.values()].filter((o) => o !== q && o.r).map((o) => o.r), now); if (!r) return reply({ why: 'full' }); q.r = r; this.show(P, q, now); return reply({ ok: 1 }); }
    if (m.a === 'toot') { if (!(q.r?.n >= 0) || now - (q.h || 0) < 900) return; q.h = now; return this.tell({ t: 'tw', id: P.id, toot: q.r.n }, P.id); }
    if (m.a === 'off') { if (!q.r) return; const at = q.r.n >= 0 ? T.landing(q.r, now) : T.doorOf(q.r.m >= 0 ? 'merry' : 'wheel'); delete q.r; [q.x, q.y] = at; q.t = now; w.send(ws, { t: 'town', a: 'pos', x: q.x, y: q.y }); return this.show(P, q, now); }
    if (q.r && now < q.r.end) return;
    if (m.a === 'cast') { if (!T.byPond(q)) return reply({ why: 'far' }); if (q.f && now < q.f[2]) return; q.f = [...T.floatOf(q), now + Math.round(1900 + Math.random() * 2300)]; delete q.c; this.show(P, q, now); return w.send(ws, { t: 'town', a: 'cast', ok: 1, f: q.f }); }
    if (m.a === 'reel') {
      const f = q.f; if (!f || m.b !== f[2] || now < f[2] - 80) return; delete q.f; if (now > f[2] + T.BITE_MS + 1200) { this.show(P, q, now); return reply({ why: 'gone' }); }
      const [k, cm] = T.hook(Math.random(), Math.random()); q.c = [k, now, cm]; P.bag[k] = (P.bag[k] || 0) + 1; w.progMission(P, 'fish', now); w.dirty.p.add(P.id); w.later(); this.show(P, q, now); return reply({ ok: 1, k, cm });
    }
    if (m.a === 'shoot') { const r = T.startShoot(P, q, now, m.g); if (r.ok) { w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); } return reply(r); }
    if (m.a === 'prize') { const r = T.prizes(P, m.n, now, w.S.day); if (!r.ok) return reply(r); q.c = [r.got.at(-1), now, 0]; w.dirty.p.add(P.id); w.later(); this.show(P, q, now); return reply(r); }
    if (m.a === 'balloon') { const r = T.buyBalloon(P, q, m.v); if (!r.ok) return reply(r); w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); this.show(P, q, now); return reply(r); }
    if (m.a === 'wear' || m.a === 'pw') {
      const r = m.a === 'wear' ? T.buyWear(w.S, P, q, m.k, w.S.day) : T.buyPetWear(P, q, m.k); if (!r.ok) return reply(r);
      w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); reply(r); if (m.a === 'wear') return w.garden.look(ws, P, { k: wearSlot(m.k), v: m.k }); if (P.pet?.a) w.mates.pet(ws, P, { a: 'look', h: m.k }, now); return;
    }
    if (m.a === 'fur' || m.a === 'food') {
      const r = m.a === 'fur' ? T.buyFur(w.S, P, q, m.k, w.S.day) : T.buyFood(P, q, m.k, m.v, now); if (!r.ok) return reply(r);
      w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); if (m.a === 'food') this.show(P, q, now); return reply(r);
    }
  }
}
