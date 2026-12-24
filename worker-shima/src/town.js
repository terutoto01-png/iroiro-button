import * as R from '../../shima/rules.js';
import * as T from '../../shima/town.js';

// おまちの しま。いちや のりものは おぼえて いる だけで、ほぞんしない（かった ものは その ひとの ぎょうに のこる）
// しらせるのは、おまちに いる ひとに だけ
export class Town {
  constructor(life) { this.life = life; this.w = life.w; this.here = new Map(); } // pid → { x, y, t, r: のりもの, s: [たべもの, あじ, とき] }
  pub(q, now) { return { x: q.x, y: q.y, r: q.r && now < q.r.end ? q.r : undefined, s: q.s && now - q.s[2] < T.SNACK_MS ? q.s : undefined }; }
  tell(o, but) { const s = JSON.stringify(o); for (const ws of this.w.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.pid; if (id && id !== but && this.here.has(id)) this.w.send(ws, s); } }
  show(P, q, now) { this.tell({ t: 'tw', id: P.id, ...this.pub(q, now) }); }
  left(id) { if (this.here.delete(id)) this.tell({ t: 'tw', id, out: 1 }); }
  open(P) { const s = this.w.S, site = s.sites?.wharf; return site && R.finished('wharf', site) && P.in < 0 && Math.hypot(P.x - (site.door % s.W) - 0.5, P.y - Math.floor(site.door / s.W) - 0.5) <= 3; }
  enter(ws, P, m, now) {
    const back = Number.isFinite(m.x) && Number.isFinite(m.y) && T.walkable(m.x, m.y), q = { x: back ? +(+m.x).toFixed(2) : T.START.x + (this.here.size % 3 - 1) * 0.7, y: back ? +(+m.y).toFixed(2) : T.START.y, t: now };
    this.life.drop(P); this.here.set(P.id, q); this.life.place(P, 'town'); this.show(P, q, now); return q;
  }
  message(ws, P, m, now) {
    const w = this.w, reply = (o) => w.send(ws, { t: 'town', a: m.a, ...o, me: w.mine(P) });
    if (m.a === 'out') { this.left(P.id); return this.life.place(P); }
    if (!this.open(P)) { this.left(P.id); this.life.place(P); return reply({ a: 'far' }); }
    if (m.a === 'in') { const q = this.enter(ws, P, m, now); return reply({ x: q.x, y: q.y, all: [...this.here].filter(([id]) => id !== P.id).map(([id, o]) => [id, this.pub(o, now)]) }); }
    const q = this.here.get(P.id) || this.enter(ws, P, m, now); // サーバーが 休止から もどった とき
    if (m.a === 'mv') {
      const x = +m.x, y = +m.y, dt = Math.min(2000, now - q.t); if (q.r && now < q.r.end) return; q.t = now;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !T.walkable(x, y) || Math.hypot(x - q.x, y - q.y) > R.SPEED * dt / 1000 * 1.5 + 1.2) return w.send(ws, { t: 'town', a: 'pos', x: q.x, y: q.y });
      q.x = x; q.y = y; return this.tell({ t: 'tw', id: P.id, x: +x.toFixed(2), y: +y.toFixed(2), m: 1 }, P.id);
    }
    if (m.a === 'ride') {
      if (!T.nearDoor(q, 'wheel')) return reply({ why: 'far' }); if (!q.r || now >= q.r.end) q.r = T.board([...this.here.values()].filter((o) => o !== q && o.r && now < o.r.end).map((o) => o.r), now);
      this.show(P, q, now); return reply({ ok: 1 });
    }
    if (m.a === 'off') { if (!q.r) return; delete q.r; [q.x, q.y] = T.doorOf('wheel'); q.t = now; return this.show(P, q, now); }
    if (q.r && now < q.r.end) return;
    if (m.a === 'fur' || m.a === 'food') {
      const r = m.a === 'fur' ? T.buyFur(w.S, P, q, m.k, w.S.day) : T.buyFood(P, q, m.k, m.v, now); if (!r.ok) return reply(r);
      w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); if (m.a === 'food') this.show(P, q, now); return reply(r);
    }
  }
}
