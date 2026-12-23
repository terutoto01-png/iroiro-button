import * as R from '../../shima/rules.js';
import * as M from '../../shima/mates.js';
import * as G from '../../shima/song.js';

// ツリー・ペット・じゅうにんの なかよし。
// ほぞんは tree / folk の 2ぎょう。ペットと なかよしの かずは その ひとの ぎょうに いれる。
// ペットの いちは それぞれの がめんで かいぬしの うしろを あるかせるので、くばらない
export class Mates {
  constructor(island) {
    this.w = island; this.dirty = new Set(); this.hits = new Map(); const S = island.S, read = (k) => { const r = island.sql.exec('SELECT v FROM meta WHERE k = ?', k).toArray()[0]; return r && JSON.parse(r.v); };
    S.tree = read('tree') || M.newTree(0); S.melon = read('melon') || null; S.song = read('song') || G.FIRST; S.hid = read('hid') || []; S.seek = read('seek') || null; S.ball = read('ball') || null; S.diary = read('diary') || []; this.kicks = new Map(); S.folk = read('folk') || { n: 0, pts: 0, day: -1, vis: {} };
  }
  flush() { for (const k of this.dirty) this.w.sql.exec('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)', k, JSON.stringify(this.w.S[k])); const n = this.dirty.size; this.dirty.clear(); return n; }
  save(k) { this.dirty.add(k); this.w.later(); }
  all() { const S = this.w.S; return { tree: S.tree, song: S.song, seek: S.seek, ball: S.ball, hid: S.hid.map(([i, , by]) => [i, by]), melon: S.melon, vfolk: S.folk, pets: [...this.w.players.values()].map((p) => [p.id, M.petPub(p)]).filter(([, q]) => q) }; }
  morning(day, now, quiet) {
    const S = this.w.S, F = S.folk, y = M.treeYear(now);
    if (M.treeOn(now) && S.tree.y !== y) { S.tree = M.newTree(y); this.save('tree'); if (!quiet) this.w.all({ t: 'tr', tree: S.tree }); }
    if (F.day === day) return; F.day = day; S.ball = null; this.save('ball'); if (!quiet) this.w.all({ t: 'ball', ball: null }); // ⚽ あさは ひろばに もどる
    F.vis = R.planVisits(S, day, (id) => this.w.players.get(id)); this.save('folk'); if (!quiet) this.w.all({ t: 'folk', folk: F });
  }
  warm(n, P) { // なかよしが ふえると あたらしい じゅうにんが ひっこして くる
    const S = this.w.S, F = S.folk; F.pts += n; this.save('folk');
    if (F.n < R.MOVE_IN.length && F.pts >= R.MOVE_IN[F.n]) { F.n++; this.note(P, 'folk', 2 + F.n); this.w.all({ t: 'folk', folk: F, come: 2 + F.n }); }
  }
  tree(ws, P, m, now) {
    const w = this.w, S = w.S, r = P.in >= 0 || Math.hypot(P.x - M.TREE.x, P.y - M.TREE.y) > 3.4 ? { why: 'far' } : m.a === 'toshi' || m.a === 'kuji' ? M.runNew(S, P, m, now) : M.runTree(S, P, m, now);
    if (!r.ok || r.money) { if (r.money) { w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); } return w.send(ws, { t: 'tr', a: m.a, ...r, me: w.mine(P) }); }
    this.save('tree'); w.all({ t: 'tr', put: r.put, del: r.del, set: r.set });
  }
  melon(ws, P, now) {
    const w = this.w; if (now - (this.hits.get(P.id) || 0) < M.MELON_GAP - 60) return; this.hits.set(P.id, now);
    const r = M.runMelon(w.S, P, now); if (!r.ok) return w.send(ws, { t: 'melon', ...r });
    this.save('melon'); for (const id of r.open || []) { const q = w.players.get(id); if (q) { q.bag.suika = (q.bag.suika || 0) + 2; w.dirty.p.add(id); } } if (r.got) w.dirty.p.add(P.id);
    if (r.open) this.note(P, 'melon'); if (r.open || r.got) w.ctx.storage.transactionSync(() => w.flush());
    w.all({ t: 'melon', melon: w.S.melon, by: P.id, open: r.open ? 1 : undefined, got: r.got });
    if (r.open) for (const id of r.open) w.giveTo(id, w.players.get(id)); else if (r.got) w.giveTo(P.id, P);
  }
  seek(ws, P, m, now) { // 👀 どうぶつ さがし
    const w = this.w, r = m.a === 'go' ? M.startSeek(w.S, P, now) : m.a === 'got' ? M.findSeek(w.S, P, m.k, now) : null; if (!r) return;
    if (!r.ok) return w.send(ws, { t: 'seek', ...r }); this.save('seek'); if (r.left === 0) this.note(P, 'seek', w.S.seek.l.length);
    w.all(m.a === 'go' ? { t: 'seek', seek: w.S.seek } : { t: 'seek', k: m.k, by: P.id, left: r.left });
  }
  clear(tiles) { // いえの したに なった プレゼントは うめた ひとに もどす
    const w = this.w, S = w.S, on = new Set(tiles), l = S.hid.filter((q) => on.has(q[0])); if (!l.length) return;
    S.hid = S.hid.filter((q) => !on.has(q[0])); this.save('hid');
    for (const [i, k, by] of l) { const q = w.players.get(by); if (q) { q.bag[k] = (q.bag[k] || 0) + 1; w.dirty.p.add(by); w.giveTo(by, q); } w.all({ t: 'hid', del: i }); }
  }
  ball(ws, P, m, now) { // ⚽ けった ときに 1かい くばるだけ
    if (now - (this.kicks.get(P.id) || 0) < M.KICK_GAP - 200) return this.w.send(ws, { t: 'ball', ball: this.w.S.ball }); const b = M.kickBall(this.w.S, P, m.v, now, [m.x, m.y]); if (!b) return this.w.send(ws, { t: 'ball', ball: this.w.S.ball }); // だめな ときは ただしい いちを かえす
    this.kicks.set(P.id, now); this.save('ball'); this.w.all({ t: 'ball', ball: b });
  }
  note(P, k, x) { if (M.note(this.w.S, Date.now(), P.id, k, x)) this.save('diary'); } // 📅 くばらない。ひらいた ひとにだけ おくる
  unread(P) { return this.w.S.diary.filter((q) => q[0] > (P.ds || 0) && q[1] !== P.id).length; }
  diary(ws, P, now) { P.ds = now; this.w.dirty.p.add(P.id); this.w.later(); this.w.send(ws, { t: 'diary', l: this.w.S.diary }); }
  hide(ws, P, m) {
    const w = this.w; if (m.a === 'seen') { if (P.hf) { delete P.hf; w.dirty.p.add(P.id); w.later(); } return; }
    if (m.a !== 'put' && m.a !== 'dig') return; const r = M.runHide(w.S, P, m); if (!r.ok) return w.send(ws, { t: 'hid', ...r, me: w.mine(P) });
    const q = r.from && r.from !== P.id && w.players.get(r.from); if (q) { q.hf = [...(q.hf || []), [P.av, r.k]].slice(-6); this.note(P, 'hid', [q.id, r.k]); w.dirty.p.add(q.id); }
    this.save('hid'); w.dirty.p.add(P.id); w.ctx.storage.transactionSync(() => w.flush()); w.all({ t: 'hid', add: r.add, del: r.del, by: P.id }); // なかみは ほった ひとと うめた ひとだけに
    w.send(ws, { t: 'hid', k: r.k, from: r.from, put: r.add ? 1 : undefined, me: w.mine(P) }); if (q) w.giveTo(q.id, q);
  }
  song(ws, P, m, now) { // 1つの おとだけ おくりあうので、いっしょに つくっても けしあわない
    const w = this.w; if (m.play) { if (now - (this.rung || 0) < G.RING_MS || G.silent(w.S.song)) return w.send(ws, { t: 'song', why: 'wait' }); this.rung = now; return w.all({ t: 'song', play: 1, by: P.id }); }
    const s = G.setNote(w.S.song, m.i, m.v); if (!s) return; if (s !== w.S.song) { w.S.song = s; this.save('song'); } w.all({ t: 'song', i: m.i, v: m.v, by: P.id });
  }
  leaf(ws, P, m, now) {
    const w = this.w, r = M.runLeaf(w.S, P, m.i, now); if (r.ok) { w.dirty.p.add(P.id); w.later(); } w.send(ws, { t: 'leaf', ...r, me: w.mine(P) });
  }
  pet(ws, P, m, now) {
    const w = this.w, reply = (r) => w.send(ws, { t: 'pet', a: m.a, ...r, pub: undefined, me: w.mine(P) });
    if (m.a === 'sniff') { if (!M.petOf(P) || P.dig?.day === R.dayOf(now)) return; M.sniff(w.S, P, now); w.dirty.p.add(P.id); w.later(); return reply({ ok: 1 }); }
    const r = m.a === 'dig' ? M.dig(w.S, P, m.v, now) : M.runPet(w.S, P, m, now); if (!r.ok) return reply(r);
    w.dirty.p.add(P.id); if (m.a === 'get') w.ctx.storage.transactionSync(() => w.flush()); else w.later();
    if (r.pub) w.all({ t: 'pet', id: P.id, q: M.petPub(P) }, ws); reply(r);
  }
  message(ws, P, m, now) { return m.t === 'diary' ? this.diary(ws, P, now) : m.t === 'ball' ? this.ball(ws, P, m, now) : m.t === 'seek' ? this.seek(ws, P, m, now) : m.t === 'hid' ? this.hide(ws, P, m) : m.t === 'song' ? this.song(ws, P, m, now) : m.t === 'melon' ? this.melon(ws, P, now) : m.t === 'leaf' ? this.leaf(ws, P, m, now) : m.t === 'tr' ? this.tree(ws, P, m, now) : this.pet(ws, P, m, now); }
}
