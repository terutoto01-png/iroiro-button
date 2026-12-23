import * as R from '../../shima/rules.js';
import * as G from '../../shima/garden.js';

// しまづくり。ほぞんは 16×16 ますの かたまりごとに 1ぎょう（なぞって おいても かきこみは すこし）、
// くばるのは かわった ますだけ。みち・かざりの ない ますは もたない。
const CH = 16;
export class Garden {
  constructor(island) {
    this.w = island; this.ver = 1;
    this.dirty = new Set();
    const S = island.S, g = (S.garden = G.newGarden()), q = island.sql;
    q.exec('CREATE TABLE IF NOT EXISTS garden (id INTEGER PRIMARY KEY, v TEXT)');
    for (const r of q.exec('SELECT id, v FROM garden').toArray()) {
      const v = JSON.parse(r.v);
      if (r.id < 0) { g.seen = v; continue; }
      for (const [i, p, d] of v) { if (p) g.p.set(i, p); if (d) g.d.set(i, d); }
    }
  }
  chunk(i) { const W = this.w.S.W; return Math.floor(i / W / CH) * Math.ceil(W / CH) + Math.floor((i % W) / CH); }
  flush() { // かきこんだ ぎょうの かず
    if (!this.dirty.size) return 0;
    const S = this.w.S, g = S.garden, rows = new Map([...this.dirty].filter((id) => id >= 0).map((id) => [id, []]));
    for (const i of new Set([...g.p.keys(), ...g.d.keys()])) rows.get(this.chunk(i))?.push([i, g.p.get(i) || 0, g.d.get(i) || 0]);
    for (const [id, v] of rows) if (v.length) this.w.sql.exec('INSERT OR REPLACE INTO garden (id, v) VALUES (?, ?)', id, JSON.stringify(v)); else this.w.sql.exec('DELETE FROM garden WHERE id = ?', id);
    if (this.dirty.has(-1)) this.w.sql.exec('INSERT OR REPLACE INTO garden (id, v) VALUES (?, ?)', -1, JSON.stringify(g.seen));
    const n = this.dirty.size; this.dirty.clear(); return n;
  }
  // はじめて つないだ ときに ぜんぶ おくる（もちぬしは ばんごうで みじかく）
  all() {
    const g = this.w.S.garden, own = [], at = (id) => { let k = own.indexOf(id); if (k < 0) k = own.push(id) - 1; return k; }, pack = (M) => [...M].map(([i, c]) => (c[2] ? [i, c[0], at(c[1]), c[2]] : [i, c[0], at(c[1])]));
    return { p: pack(g.p), d: pack(g.d), own, seen: g.seen, v: this.ver };
  }
  cells(list) { const g = this.w.S.garden; return list.map((i) => [i, g.p.get(i) || 0, g.d.get(i) || 0]); }
  changed(list, extra = {}) { if (!list.length) return; for (const i of list) this.dirty.add(this.chunk(i)); this.w.later(); this.w.all({ t: 'gd', v: ++this.ver, d: this.cells(list), ...extra }); }
  see(list) { // はじめての かざり（いろちがいは おなじ）・はなの いろは、しまの 人気度に なる
    const codes = list.map((c) => (G.isFlower([c]) ? c : /^note\d$/.test(c) ? 'note' : /spa$/.test(c) ? 'spa' : c === 'goal' ? 'start' : G.kindOf(c))), g = this.w.S.garden, fresh = [...new Set(codes)].filter((c) => !/^m\d$/.test(c) && !g.seen.includes(c)); if (!fresh.length) return;
    g.seen.push(...fresh); this.dirty.add(-1); R.addFame(this.w.S.fest, fresh.length * 30, Date.now()); this.w.dirty.meta = true;
    return fresh;
  }
  message(ws, P, m, now) {
    const w = this.w, S = w.S, reply = (o) => { w.dirty.p.add(P.id); w.later(); w.send(ws, { t: 'gr', n: m.n, ...o, me: { money: P.money, bag: P.bag, yard: P.yard || {} } }); };
    const near = (i) => Number.isInteger(i) && Math.hypot(P.x - (i % S.W) - 0.5, P.y - Math.floor(i / S.W) - 0.5) <= 2.6;
    if (P.in >= 0) return reply({ why: 'far' });
    if (m.a === 'wet') {
      const day = R.dayOf(now);
      if (!near(m.i)) return reply({ why: 'far' });
      const list = []; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (G.wet(S, m.i + v * S.W + u, day)) list.push(m.i + v * S.W + u); // まわりの はなにも かかる
      if (!list.length) return reply({ why: 'target' });
      w.progMission(P, 'flower', now, list.length); this.changed(list);
      return reply({ wet: list.length, ms: P.ms });
    }
    if (m.a === 'shell') {
      const day = R.dayOf(now); if (!near(G.shellSpots(S, day)[m.v])) return reply({ why: 'far' });
      const got = G.pickShell(S, P, m.v, day); if (!got) return reply({ why: 'target' });
      if (got.k) w.progMission(P, 'shell', now);
      return reply({ got, shore: P.shore, ms: P.ms });
    }
    const list = Array.isArray(m.l) ? m.l.slice(0, G.STROKE).filter((i) => Number.isInteger(i) && Math.hypot(P.x - (i % S.W) - 0.5, P.y - Math.floor(i / S.W) - 0.5) <= G.GARDEN_REACH) : [];
    if (m.a === 'lift') { const r = G.lift(S, P, list); this.changed(r.done); return reply({ done: r.done.length, why: r.why, who: r.who && w.players.get(r.who)?.av, ...(r.done.length < m.l?.length && { d: this.cells(list) }) }); }
    if (m.a === 'grass') {
      const r = G.grass(S, P, list), miss = (m.l || []).slice?.(0, G.STROKE).filter((i) => Number.isInteger(i) && i >= 0 && i < S.g.length && !r.done.includes(i)) || [];
      this.changed(r.paves); if (r.soil.length || miss.length) w.changed([...r.soil, ...miss], null); // さきよみと ちがった ますは ほんとうの ようすを くばる
      return reply({ done: r.done.length, why: r.why, who: r.who && w.players.get(r.who)?.av, ...(miss.length && { d: this.cells(miss) }) });
    }
    if (m.a !== 'put') return;
    const r = G.put(S, P, m.c, list), fresh = r.done.length ? this.see([m.c]) : undefined;
    if (r.weeds.length) w.changed(r.weeds, null);
    this.changed(r.done, fresh && { seen: fresh });
    reply({ done: r.done.length, why: list.length ? r.why : 'far', ...(r.done.length < m.l?.length && { d: this.cells(list) }) }); // さきよみと ちがう ときだけ ほんとうの ようすも
  }
  // いえを たてた ところに あった ものは もちぬしに かえす
  clear(tiles) {
    const g = this.w.S.garden, done = [];
    for (const i of tiles) for (const M of [g.d, g.p]) { const c = M.get(i), q = c && this.w.players.get(c[1]); if (!c) continue; if (q) { G.refund(q, c[0]); this.w.dirty.p.add(q.id); this.w.giveTo(q.id, q); } M.delete(i); done.push(i); }
    this.changed([...new Set(done)]);
  }
  morning(from, day) { // るすが つづいても 3あさ ぶんまで
    let born = [];
    for (let d = Math.max(from + 1, day - 2); d <= day; d++) born = born.concat(G.bloom(this.w.S, d));
    if (!born.length) return;
    const fresh = this.see(born.map((q) => q[1]));
    this.changed([...new Set(born.map((q) => q[0]))], { born: born.length, ...(fresh && { seen: fresh, bloom: fresh }) });
  }
  rain(day) { const S = this.w.S, l = [...S.garden.d.keys()].filter((i) => G.wet(S, i, day)); this.changed(l); } // あめの ひの あさは はな ぜんぶに みず
  look(ws, P, m) {
    if (typeof m.k !== 'string' || !G.setLook(P, m.k, m.v)) return;
    this.w.dirty.p.add(P.id); this.w.later();
    this.w.all({ t: 'look', id: P.id, L: { [m.k]: m.v } });
  }
  found(P, m) { // 🌳 へんしん している ひとを みつけた
    const q = typeof m.id === 'string' && m.id !== P.id && this.w.players.get(m.id);
    if (!q || !G.hidden(q.look) || P.in >= 0 || q.in >= 0 || !(Math.hypot(P.x - q.x, P.y - q.y) < G.FIND_REACH + 1.6)) return;
    this.reveal(q); this.w.all({ t: 'found', id: q.id, by: P.id }); this.w.mates.note(P, 'found', q.id);
  }
  reveal(q) { q.look.form = 'none'; this.w.dirty.p.add(q.id); this.w.later(); this.w.all({ t: 'look', id: q.id, L: { form: 'none' } }); }
  // 💌 えはがき: { to, d } で おくる / { drop: ばんごう } で よみおわる。もちぬしに だけ とどく
  post(ws, P, m, now) {
    const w = this.w, tell = (id, o) => { for (const s of w.ctx.getWebSockets()) if (s.deserializeAttachment()?.pid === id) w.send(s, o); };
    if (Number.isInteger(m.drop)) { P.mail = (P.mail || []).filter((q) => q.n !== m.drop); w.dirty.p.add(P.id); w.later(); return; }
    const q = typeof m.to === 'string' && m.to !== P.id && w.players.get(m.to);
    if (!q || !G.isDesign(m.d)) return;
    q.mail ||= [];
    if (q.mail.length >= G.MAIL_MAX) return w.send(ws, { t: 'mail', sent: 0, av: q.av });
    const l = { n: (q.mail.at(-1)?.n || 0) + 1, id: P.id, av: P.av, d: m.d, day: R.dayOf(now) };
    q.mail.push(l); w.dirty.p.add(q.id); w.later();
    tell(q.id, { t: 'mail', l }); w.send(ws, { t: 'mail', sent: 1, av: q.av });
  }
  looks() { const out = {}; for (const [id, p] of this.w.players) if (p.look) out[id] = p.look; return out; }
}
