import * as R from '../../shima/rules.js';
import * as D from '../../shima/dino.js';

// きょうりゅうの しま。いちと のって いる ものは おぼえて いる だけ。そだてた ものは P.dino（その ひとの ぎょう）
// しらせるのは、この しまに いる ひとに だけ
export class Dino {
  constructor(life) { this.life = life; this.w = life.w; this.here = new Map(); } // pid → { x, y, t, r: [もちぬし, なんばんめ, しゅるい], u: { きのみ: とき } }
  kind(q) { return q.r ? q.r[2] : -1; }
  pub(id, q) { const e = this.w.players.get(id)?.dino?.e; return { x: q.x, y: q.y, r: q.r, c: e && e.s < 0 ? e.c : undefined }; }
  tell(o, but) { const s = JSON.stringify(o); for (const ws of this.w.ctx.getWebSockets()) { const id = ws.deserializeAttachment()?.pid; if (id && id !== but && this.here.has(id)) this.w.send(ws, s); } }
  show(P, q) { this.tell({ t: 'dw', id: P.id, ...this.pub(P.id, q) }); }
  herd(P) { return [P.id, P.dino.l, P.dino.e?.s >= 0 ? P.dino.e : 0]; }
  news(P, o) { this.tell({ t: 'dw', d: this.herd(P), ...o }); }
  save(P) { this.w.dirty.p.add(P.id); this.w.later(); }
  left(id) { if (this.here.delete(id)) this.tell({ t: 'dw', id, out: 1 }); }
  open(P) { const s = this.w.S, site = s.sites?.wharf; return site && R.finished('wharf', site) && P.in < 0 && Math.hypot(P.x - (site.door % s.W) - 0.5, P.y - Math.floor(site.door / s.W) - 0.5) <= 3; }
  enter(P, m, now) {
    const back = Number.isFinite(m.x) && Number.isFinite(m.y) && D.walkable(m.x, m.y), q = { x: back ? +(+m.x).toFixed(2) : D.START.x + (this.here.size % 3 - 1) * 0.7, y: back ? +(+m.y).toFixed(2) : D.START.y, t: now, u: {} };
    this.life.drop(P); this.here.set(P.id, q); this.life.place(P, 'dino'); this.show(P, q); return q;
  }
  message(ws, P, m, now) {
    const w = this.w, reply = (o) => w.send(ws, { t: 'dino', a: m.a, ...o, me: w.mine(P) });
    if (m.a === 'out') { this.left(P.id); return this.life.place(P); }
    if (!this.open(P)) { this.left(P.id); this.life.place(P); return reply({ a: 'far' }); }
    const old = P.dino?.day, d = D.dayOf(P, w.S.day); if (old !== d.day) this.save(P);
    if (m.a === 'in') { const q = this.enter(P, m, now); return reply({ x: q.x, y: q.y, herd: [...w.players.values()].filter((p) => p.dino?.l.length || p.dino?.e).map((p) => this.herd(p)), all: [...this.here].filter(([id]) => id !== P.id).map(([id, o]) => [id, this.pub(id, o)]) }); }
    const q = this.here.get(P.id) || this.enter(P, m, now);
    if (old !== d.day && m.a === 'mv') reply({ a: 'day' });
    if (m.a === 'mv') {
      const x = +m.x, y = +m.y, dt = Math.min(2000, now - q.t); q.t = now;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !D.canGo(this.kind(q), x, y) || Math.hypot(x - q.x, y - q.y) > R.SPEED * (q.r ? D.RIDE : 1) * dt / 1000 * 1.5 + 1.2) return w.send(ws, { t: 'dino', a: 'pos', x: q.x, y: q.y });
      q.x = x; q.y = y; return this.tell({ t: 'dw', id: P.id, x: +x.toFixed(2), y: +y.toFixed(2), m: 1 }, P.id);
    }
    if (m.a === 'roar') { if (!q.r || now - (q.h || 0) < 700) return; q.h = now; return this.tell({ t: 'dw', id: P.id, roar: 1 }, P.id); }
    if (m.a === 'pick') { // 🍓
      const b = Number.isInteger(m.n) && D.BUSHES[m.n]; if (!b || !D.close(q, ...b)) return reply({ why: 'far' }); if (d.b >= D.BASKET) return reply({ why: 'full' }); if (!D.bushOn(q.u[m.n], now)) return reply({ why: 'wait' });
      q.u[m.n] = now; d.b++; this.save(P); return reply({ ok: 1, n: m.n });
    }
    if (m.a === 'grab') { // 🥚 くさの なか
      const n = m.n === 1 ? 1 : 0; if (d.f >> (20 + n) & 1) return reply({ why: 'gone' }); if (!D.close(q, ...D.HIDES[d.h[n]])) return reply({ why: 'far' }); if (d.e) return reply({ why: 'egg' }); if (d.l.length >= D.MAX) return reply({ why: 'max' });
      d.f |= 1 << (20 + n); d.e = { k: D.newKind(d, Math.random()), c: Math.floor(Math.random() * D.COLORS), h: 0, s: -1 }; this.save(P); this.show(P, q); return reply({ ok: 1 });
    }
    if (m.a === 'nest') {
      if (!d.e || d.e.s >= 0) return reply({ why: 'gone' }); if (!D.close(q, D.NEST.x, D.NEST.y, D.NEST.r + 1)) return reply({ why: 'far' }); const used = new Set(); for (const p of w.players.values()) if (p.dino?.e?.s >= 0) used.add(p.dino.e.s);
      let s = 0; while (s < D.SLOTS - 1 && used.has(s)) s++; d.e.s = s; this.save(P); this.show(P, q); this.news(P); return reply({ ok: 1, s });
    }
    if (m.a === 'warm') { // だれの たまごでも なでられる
      const O = typeof m.o === 'string' && w.players.get(m.o), e = O && O.dino?.e; if (!e || e.s < 0 || now - (q.w || 0) < 110 || !D.close(q, ...D.slotAt(e.s), 3.4)) return; q.w = now; e.h++; this.save(O); if (e.h < D.WARM) return this.tell({ t: 'dw', h: [O.id, e.h] });
      const L = O.dino; L.l.push([e.k, e.c, 0]); delete L.e; let all = 0; if (!L.g && new Set(L.l.map((v) => v[0])).size === D.KINDS.length) { L.g = 1; all = 1; O.bag.dfos = (O.bag.dfos || 0) + 1; }
      w.ctx.storage.transactionSync(() => w.flush()); w.giveTo(O.id, O); return this.news(O, { born: [e.k, e.c, e.s], all });
    }
    if (m.a === 'feed' || m.a === 'ride') {
      const O = typeof m.o === 'string' && w.players.get(m.o), v = O && Number.isInteger(m.j) && O.dino?.l[m.j]; if (!v) return reply({ why: 'gone' }); if ([...this.here.values()].some((o) => o.r && o.r[0] === O.id && o.r[1] === m.j)) return reply({ why: 'used' });
      const at = D.roam(O.id, m.j, now); if (!D.close(q, at.x, at.y, 4.2)) return reply({ why: 'far' });
      if (m.a === 'ride') { if (v[2] < D.BIG) return reply({ why: 'small' }); if (q.r) return; q.r = [O.id, m.j, v[0]]; this.show(P, q); return reply({ ok: 1 }); }
      if (v[2] >= D.BIG) return reply({ why: 'big' }); if (!d.b) return reply({ why: 'none' }); d.b--; v[2]++; this.save(P); this.save(O); if (O !== P) w.giveTo(O.id, O); this.news(O, { ate: m.j }); return reply({ ok: 1, o: O.id, j: m.j, g: v[2] });
    }
    if (m.a === 'off') { if (!q.r) return; delete q.r; if (!D.walkable(q.x, q.y)) [q.x, q.y] = D.landing(q.x, q.y); q.t = now; w.send(ws, { t: 'dino', a: 'pos', x: q.x, y: q.y }); return this.show(P, q); }
    if (m.a === 'find') { // きょうりゅうの ちから
      const f = Number.isInteger(m.n) && D.FINDS[m.n]; if (!f) return reply({ why: 'gone' }); if (this.kind(q) !== f[0]) return reply({ why: 'kind', k: f[0] }); if (d.f >> m.n & 1) return reply({ why: 'gone' }); if (!D.close(q, f[1], f[2], 3.2)) return reply({ why: 'far' });
      const it = D.KINDS[f[0]].item; if (it === 'negg') { if (d.e) return reply({ why: 'egg' }); if (d.l.length >= D.MAX) return reply({ why: 'max' }); d.e = { k: D.newKind(d, Math.random()), c: D.RAINBOW, h: 0, s: -1 }; } else P.bag[it] = (P.bag[it] || 0) + 1;
      if (f[0] === 0) d.b = Math.min(D.BASKET, d.b + 3); d.f |= 1 << m.n; this.save(P); this.show(P, q); this.tell({ t: 'dw', id: P.id, did: m.n }, P.id); return reply({ ok: 1, n: m.n, it });
    }
  }
}
