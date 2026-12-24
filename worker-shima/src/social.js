import * as R from '../../shima/rules.js';

// 室内の動きと席は接続に紐づける。休眠から復帰しても残り、切断で消える。
export class Social {
  constructor(island) {
    this.world = island;
  }
  peers(h) {
    return this.world.ctx.getWebSockets().filter((s) => {
      const a = s.deserializeAttachment();
      return a?.pid && (a.h ?? -1) === h;
    });
  }
  // 同じ場所にいる相手へ1個。両者の持ち物と送信番号を同時に保存する。
  food(ws, p, m) {
    const w = this.world,
      a = ws.deserializeAttachment();
    const reject = (why) => w.send(ws, { t: 'food', why, me: w.mine(p) });
    if (
      typeof m.k !== 'string' ||
      !Object.hasOwn(R.ITEMS, m.k) ||
      !R.ITEMS[m.k].food ||
      !(p.bag[m.k] > 0) ||
      m.rev !== (p.giftRev || 0)
    )
      return reject('item');
    const peer = this.peers(p.in).find((s) => s !== ws && s.deserializeAttachment().pid === m.to);
    const q = peer && w.players.get(m.to);
    if (!q || q === p || p.in !== q.in) return reject('far');
    const b = peer.deserializeAttachment();
    if (!!a.mining !== !!b.mining) return reject('far');
    if (a.mining) {
      if (
        !p.miner ||
        !q.miner ||
        p.miner.week !== q.miner.week ||
        p.miner.z !== m.floor ||
        q.miner.z !== m.floor
      )
        return reject('far');
    } else if (m.floor !== undefined || p.in !== m.h || (p.in === -1 && Math.hypot(p.x - q.x, p.y - q.y) > 4.5))
      return reject('far');
    if (!--p.bag[m.k]) delete p.bag[m.k];
    q.bag[m.k] = (q.bag[m.k] || 0) + 1;
    p.giftRev = (p.giftRev || 0) + 1;
    w.dirty.p.add(p.id);
    w.dirty.p.add(q.id);
    w.ctx.storage.transactionSync(() => w.flush());
    w.send(ws, { t: 'food', k: m.k, to: q.av, me: w.mine(p) });
    w.send(peer, { t: 'food', k: m.k, from: p.av, me: w.mine(q) });
  }
  rest(ws,p,now){
    const a=ws.deserializeAttachment(),pose=a?.pose;
    if(!p||pose?.seat?.k!=='sleep'||p.in!==a.h||!Number.isFinite(pose.restAt))return;
    const elapsed=Math.floor((now-pose.restAt)/R.REST_MS);
    if(elapsed<=0)return;
    pose.restAt+=elapsed*R.REST_MS;
    ws.serializeAttachment(a);
    if(p.hun>=100)return;
    p.hun=Math.min(100,p.hun+elapsed);
    this.world.dirty.p.add(p.id);
    this.world.later();
    this.world.send(ws,{t:'me',me:this.world.mine(p)});
  }
  emit(ws) {
    const { pid, h, pose } = ws.deserializeAttachment();
    for (const other of this.peers(h)) this.world.send(other, { t: 'pose', id: pid, h, p: pose });
  }
  enter(ws, h) {
    const a = ws.deserializeAttachment();
    if (a.h === h) return;
    const old = a.h ?? -1;
    ws.serializeAttachment({ pid: a.pid, h });
    for (const other of this.peers(old)) this.world.send(other, { t: 'pose', id: a.pid, h: old, p: null });
    for (const other of this.peers(h)) {
      const b = other.deserializeAttachment();
      if (b.pose) this.world.send(ws, { t: 'pose', id: b.pid, h, p: b.pose });
    }
  }
  move(ws, P, m) {
    const a = ws.deserializeAttachment(),
      h = a.h;
    if (h !== m.h) return;
    const s = this.world.S,
      room = s.house.get(h);
    const pose = {};
    let slots = 0,
      key;
    if (room) {
      const { w: RW, h: RH } = R.roomSize(room);
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y) || m.x < 0 || m.x >= RW || m.y < 1 || m.y >= RH)
        return;
      Object.assign(pose, { x: m.x, y: m.y, face: m.face < 0 ? -1 : 1 });
      if (m.use) {
        const f = room.f.find(([k, x, y]) => x === m.a && y === m.b && !R.ITEMS[k].flat);
        if (!f) return this.world.send(ws, { t: 'stand', h });
        const [k, x, y] = f,
          it = R.ITEMS[k];
        if (Math.abs(x + it.w / 2 - m.x) > it.w / 2 + 1.1 || Math.abs(y + it.h / 2 - m.y) > it.h / 2 + 1.1)
          return this.world.send(ws, { t: 'stand', h });
        key = x + ',' + y;
        if (['lamp', 'music', 'tv'].includes(it.use)) {
          const active = new Set(room.active);
          if (active.has(key)) active.delete(key);
          else active.add(key);
          room.active = [...active];
          this.world.dirty.h.add(h);
          this.world.later();
          this.world.all({ t: 'h', h: this.world.hs(h) });
        } else if (['sit', 'sleep', 'bath'].includes(it.use)) {
          slots = k === 'sofa' || k === 'tfrog' ? 2 : 1;
          pose.seat = { k: it.use, a: x, b: y, w: it.w };
        }
      }
    } else if (h === -1) {
      if (m.use) {
        const site = R.benchSite(s);
        if (!R.complete(this.world.bench) || Math.hypot(site.x - P.x, site.y - P.y) > 2.4)
          return this.world.send(ws, { t: 'stand', h });
        key = 'bench';
        slots = 2;
      }
    } else return;
    if (slots) {
      const taken = this.peers(h)
        .filter((o) => o !== ws)
        .map((o) => o.deserializeAttachment().pose)
        .filter((p) => p?.key === key);
      const slot = [0, 1].find((i) => i < slots && !taken.some((p) => p.slot === i));
      if (slot === undefined) return this.world.send(ws, { t: 'stand', h });
      Object.assign(pose, { key, slot });
      if (pose.seat) pose.seat.slot = slot;
    }
    if(pose.seat?.k==='sleep')pose.restAt=Date.now();
    ws.serializeAttachment({ ...a, pose });
    this.emit(ws);
  }
  removed(h, room) {
    const exists = (key) => room.f.some(([, x, y]) => x + ',' + y === key);
    room.active = (room.active || []).filter(exists);
    for (const ws of this.peers(h)) {
      const a = ws.deserializeAttachment();
      if (a.pose?.key && !exists(a.pose.key)) {
        delete a.pose.key;
        delete a.pose.slot;
        delete a.pose.seat;
        ws.serializeAttachment(a);
        this.emit(ws);
      }
    }
  }
  donate(ws, P, m) {
    const w = this.world,
      b = w.bench,
      site = R.benchSite(w.S),
      k = m.k;
    // 指定した材料の次の空き枠だけを受理。同じ枠への再送では消費しない。
    if (
      (k === 'wood' || k === 'stone') &&
      P.in === -1 &&
      Math.hypot(site.x - P.x, site.y - P.y) <= 2.4 &&
      b[k] === m.slot &&
      b[k] < R.benchCost[k] &&
      P.bag[k] > 0
    ) {
      if (!--P.bag[k]) delete P.bag[k];
      b[k]++;
      b.by[P.id] = P.av;
      w.dirty.p.add(P.id);
      w.dirty.meta = true;
      w.ctx.storage.transactionSync(() => w.flush());
      w.all({ t: 'bench', b });
    }
    w.send(ws, { t: 'me', me: w.mine(P) });
  }
}
