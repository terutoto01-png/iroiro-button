import { stars, pass, start, canOpen, solved, zoneAt, gate, zones } from '../../shima/astra-world.js';

// meta は部屋ごとの SQLite。採集と保存を同期して同時発見を一度だけ数える。
export class Astra {
  constructor(life) {
    this.life = life;
    this.w = life.w;
    this.here = new Map();
    const row = this.w.sql.exec("SELECT v FROM meta WHERE k='astra'").toArray()[0];
    this.found = row ? JSON.parse(row.v) : {};
    this.count = Object.keys(this.found).length;
  }
  tell(o, except) {
    const body = JSON.stringify({ ...o, t: 'astra' });
    for (const ws of this.w.ctx.getWebSockets()) {
      const id = ws.deserializeAttachment()?.pid;
      if (this.here.has(id) && id !== except) this.w.send(ws, body);
    }
  }
  left(id) {
    if (this.here.delete(id)) this.tell({ a: 'left', id });
  }
  message(ws, p, m, now) {
    const id = p.id,
      reply = (o) => this.w.send(ws, { ...o, t: 'astra' });
    if (m.a === 'out') {
      this.left(id);
      if (this.life.at.get(id) === 'astra') this.life.place(p);
      return;
    }
    if (!this.life.town.open(p)) {
      this.left(id);
      if (this.life.at.get(id) === 'astra') this.life.place(p);
      return reply({ a: 'far' });
    }
    let q = this.here.get(id);
    if (m.a === 'in' || !q) {
      this.life.drop(p);
      q = { ...start, av: p.av, movedAt: now, seen: [1] };
      this.here.set(id, q);
      this.life.place(p, 'astra');
      reply({ a: 'in', found: this.found, all: [...this.here] });
      this.tell({ a: 'move', id, ...q }, id);
      return;
    }
    if (m.a === 'warp') {
      const z = zones[m.z];
      if (!z || !Number.isInteger(m.z) || !(q.seen.includes(m.z) || (m.z === 9 && this.count >= 60))) return;
      Object.assign(q, gate(z));
      q.movedAt = now;
      if (!q.seen.includes(m.z)) q.seen.push(m.z);
      return this.tell({ a: 'warp', id, ...q });
    }
    if (m.a === 'move') {
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y) || !pass(Math.round(m.x), Math.round(m.y), this.count)) return;
      if (Math.hypot(q.x - m.x, q.y - m.y) > 2 + (now - q.movedAt) * 0.012) return reply({ a: 'warp', id, ...q });
      Object.assign(q, { x: m.x, y: m.y, movedAt: now });
      const z = zoneAt(q.x, q.y);
      if (!q.seen.includes(z)) q.seen.push(z);
      return this.tell({ a: 'move', id, x: q.x, y: q.y, av: q.av }, id);
    }
    if (m.a !== 'find' || !Number.isInteger(m.i)) return;
    const s = stars[m.i];
    if (!s || !canOpen(s, this.found, this.count) || Math.hypot(q.x - s.x, q.y - s.y) > 2)
      return reply({ a: 'sync', found: this.found });
    // 古い画面が残っていても止まらないよう、合わない答えには いまの星を返す
    if (!solved(s, m.answer)) return reply({ a: 'sync', found: this.found });
    const who = { id, av: p.av };
    const found = { ...this.found, [m.i]: who };
    this.w.sql.exec("INSERT OR REPLACE INTO meta (k,v) VALUES ('astra',?)", JSON.stringify(found));
    this.found = found;
    this.count++;
    this.tell({ a: 'found', i: m.i, who });
  }
}
