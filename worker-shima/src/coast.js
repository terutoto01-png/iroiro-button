import * as R from '../../shima/rules.js';

import { dungeon, miner, enterRun, play } from '../../shima/mine.js';
// 施工と釣りはサーバーで確定してから画面へ伝える。
export function initCoast(world, saved) {
  const s = world.S;
  const upgrade = Object.keys(R.FACILITIES).some((k) => !saved?.sites?.[k]) || !saved?.farm;
  const sites = upgrade ? R.planFarm(s, R.planSites(s, world.players.values(), saved?.sites || {})) : saved.sites;
  R.setSites(s, sites);
  const layout = saved?.layout || R.planCoast(s);
  const bridge = saved?.bridge || { wood: 0, stone: 0, money: 0, rev: 0, by: {} };
  world.coast = { sites, layout, bridge, picked: saved?.picked || {}, farm: saved?.farm || R.newFarm(), fest: saved?.fest || R.newFest() };
  s.fest = world.coast.fest;
  // 人気度が できる まえの しまは、いま ある しせつの ぶんから はじめる
  s.fest.fame ??= Object.keys(sites).filter((k) => R.finished(k, sites[k])).length * R.FAME.build;
  s.farm = world.coast.farm;
  R.setCoast(s, layout, bridge);
  world.casts = new Map();
  world.refreshMine = (day) => {
    if (day !== undefined) {
      const week = Math.floor(day / 7);
      let changed = false;
      for (const socket of world.ctx.getWebSockets()) {
        const att = socket.deserializeAttachment();
        const other = att?.mining && world.players.get(att.pid);
        if (other && ensureCave(world, other, week)) {
          enterRun(other.cave, other, R.ITEMS);
          changed = true;
        }
      }
      if (!changed) return;
      world.ctx.storage.transactionSync(() => world.flush());
      publishMine(world);
    }
  };
  if (upgrade) {
    world.dirty.meta = true;
    world.flush();
  }
}

export function coastAction(w, ws, p, m, now) {
  const { layout: c, bridge: b, picked } = w.coast,
    s = w.S;
  const answer = (event, data = {}) => w.send(ws, { t: 'shore', event, me: w.mine(p), ...data });
  const near = (i, r = 2.15) => Math.hypot(p.x - ((i % s.W) + 0.5), p.y - (Math.floor(i / s.W) + 0.5)) <= r;
  if (m.a === 'mine') return mineAction(w, ws, p, m, now, near);
  if (p.in !== -1 || (!c && m.a !== 'equip' && !(m.site && (m.a === 'make' || m.a === 'give')))) return answer('far');
  if (m.site !== undefined && typeof m.site !== 'string') return answer('far');
  let shared = false,
    event = m.a,
    extra = {};
  switch (m.a) {
    case 'visit':
      if (!near(c.start)) return answer('far');
      p.visited = true;
      break;
    case 'equip': {
      const item = typeof m.k === 'string' && Object.hasOwn(R.ITEMS, m.k) && R.ITEMS[m.k];
      if (!item?.slot || !p.bag[m.k] || m.rev !== (p.craftRev || 0) || ws.deserializeAttachment()?.mining)
        return answer('gearChanged');
      p.gear ??= {};
      p.gear[item.slot] = m.remove ? null : m.k;
      p.craftRev = (p.craftRev || 0) + 1;
      break;
    }
    case 'make': {
      if (!Object.hasOwn(s.sites, m.site)) return answer('far');
      const site = s.sites[m.site],
        spec = R.FACILITIES[m.site];
      if (!near(site.door) || !R.finished(m.site, site)) return answer('far');
      const recipe = spec.recipes.find(([k]) => k === m.k);
      if (!recipe || m.rev !== (p.craftRev || 0)) return answer('short');
      const slot = R.ITEMS[m.k].slot;
      if (slot && p.bag[m.k]) return answer('short');
      const needs = Object.entries(recipe[2]);
      if (needs.some(([k, n]) => !(p.bag[k] >= n))) return answer('short');
      for (const [k, n] of needs) {
        p.bag[k] -= n;
        if (!p.bag[k]) delete p.bag[k];
      }
      const qty = m.site === 'cafe' && R.weekEvent(now).id === 'cook' ? 2 : 1;
      p.bag[m.k] = (p.bag[m.k] || 0) + qty;
      if (slot) {
        p.gear ??= {};
        p.gear[slot] = m.k;
      }
      p.craftRev = (p.craftRev || 0) + 1;
      if (m.site === 'cafe') w.progMission(p, 'cook', now);
      extra = { site: m.site, k: m.k, qty };
      break;
    }
    case 'give': {
      const local = m.site !== undefined;
      if (local && !Object.hasOwn(s.sites, m.site)) return answer('far');
      const target = local ? s.sites[m.site] : b;
      const cost = local ? R.FACILITIES[m.site].cost : R.BRIDGE_COST;
      if (local && !near(target.door)) return answer('far');
      if (!local && !near(c.start) && !(p.visited && near(41 * s.W + 48, 8))) return answer('far');
      const k = m.k;
      if (!Object.hasOwn(cost, k) || m.rev !== target.rev) return answer(local ? 'short' : 'changed', { bridge: b });
      const left = cost[k] - target[k];
      const has = (k === 'money' ? p.money : p.bag[k]) || 0;
      if (!Number.isInteger(m.n) || m.n < 1 || m.n > left || m.n > has)
        return answer(local ? 'short' : 'changed', { bridge: b });
      if (k === 'money') p.money -= m.n;
      else {
        p.bag[k] -= m.n;
        if (!p.bag[k]) delete p.bag[k];
      }
      target[k] += m.n;
      target.rev++;
      target.by[p.id] = p.av;
      if (local) {
        extra = { site: m.site };
        if (R.finished(m.site, target)) R.addFame(s.fest, R.FAME.build, now);
        R.setSites(s, s.sites);
        // こやが できたら、にわとりが 1わ やってくる
        if (m.site === 'barn' && R.finished('barn', target) && !s.farm.herd.length) s.farm.herd.push(R.newBeast('hen', p.id));
      }
      shared = true;
      if (!local && R.bridgeOpen(b)) R.setCoast(s, c, b);
      break;
    }
    case 'gather': {
      const j = c.supplies.indexOf(m.i),
        hay = s.farmland && R.FARM_TUFTS.includes(m.i);
      if ((j < 0 && !hay) || !near(m.i)) return answer('far');
      if (picked[m.i] === R.dayOf(now)) return answer('gone');
      picked[m.i] = R.dayOf(now);
      shared = true;
      const k = hay ? 'weed' : j % 3 === 2 ? 'stone' : 'wood',
        n = hay ? 3 : 2;
      p.bag[k] = (p.bag[k] || 0) + n;
      extra = { k, n };
      break;
    }
    case 'sail': {
      const isle = R.ISLES[m.isle ?? 0],
        site = isle && s.sites[isle.port];
      if (!site || !R.finished(isle.port, site)) return answer('far');
      const [from, to] = m.back ? [isle.dock, site.door] : [site.door, isle.dock];
      if (!near(from, 1.6)) return answer('far');
      (w.hops ||= new Map()).set(p.id, { x: p.x, y: p.y, t: now }); // このあと とどく 出発まえの 位置を むしする
      p.x = (to % s.W) + 0.5;
      p.y = Math.floor(to / s.W) + 0.5;
      p.mt = now;
      w.posQ.add(p.id);
      w.posT ||= setTimeout(() => w.sendPos(), 150);
      extra = { x: p.x, y: p.y, back: !!m.back, isle: m.isle ?? 0 };
      break;
    }
    case 'fest': {
      if (!near(R.FEST_DOOR)) return answer('far');
      const got = R.festGive(s, p, m.k, m.c, now);
      if (!got) return answer('short');
      shared = 'fest';
      extra = { k: m.k, ...got };
      break;
    }
    case 'fire': {
      const spec = typeof m.k === 'string' && Object.hasOwn(R.FIREWORKS, m.k) && R.FIREWORKS[m.k];
      if (!spec || !near(R.FEST_DOOR)) return answer('far');
      if (p.money < spec.cost) return answer('short');
      p.money -= spec.cost;
      R.addFame(s.fest, spec.cost, now);
      shared = 'fest';
      w.all({ t: 'fw', k: m.k, seed: Math.floor(Math.random() * 1e9), av: p.av });
      break;
    }
    case 'greet': {
      const q = typeof m.id === 'string' && R.guests(s, now).find((g) => g.id === m.id);
      const at = q && R.guestPos(s, q, now);
      if (!at || Math.hypot(p.x - at.x, p.y - at.y) > 3.2) return answer('greet', { id: m.id, did: 'away' });
      const did = R.greet(s, p, m.id, now);
      if (!did) return answer('greet', { id: m.id, did: 'met' });
      shared = 'fest';
      extra = { id: m.id, ...did };
      break;
    }
    case 'stall': {
      const good = R.FEST_GOODS.find(([k]) => k === m.k),
        food = R.FEST_FOOD.includes(m.k);
      if ((!good && !food) || !near(food ? R.FOOD_DOOR : R.GOODS_DOOR) || !R.festOpen(s.fest, now)) return answer('far');
      const cost = R.ITEMS[m.k].fest;
      if ((good && R.festLv(s.fest, now) < good[1]) || p.money < cost) return answer('short');
      p.money -= cost;
      p.bag[m.k] = (p.bag[m.k] || 0) + 1;
      extra = { k: m.k };
      break;
    }
    case 'forage': {
      if (!s.grove || !['m', 'h', 'b'].includes(m.k) || !Number.isInteger(m.v)) return answer('far');
      if (m.k === 'b') {
        const q = R.bugPos(s, m.v, now);
        if (m.v < 0 || m.v >= R.BUG_N || Math.hypot(p.x - q.x, p.y - q.y) > 3) return answer('forage', { kind: 'b', v: m.v, did: 'flew' });
      } else if (!near((m.k === 'm' ? R.MUSH_SPOTS : R.HIVES)[m.v])) return answer('far');
      const did = R.forage(s, p, m.k, m.v, now, 700);
      if (did?.did !== 'got') return answer('forage', { kind: m.k, v: m.v, ...did });
      w.progMission(p, 'forage', now);
      extra = { kind: m.k, v: m.v, ...did };
      break;
    }
    case 'care': {
      if (!s.farmland || !Number.isInteger(m.v) || !s.farm.herd[m.v]) return answer('far');
      const q = R.beastPos(s, m.v, now);
      if (Math.hypot(p.x - q.x, p.y - q.y) > 2.9) return answer('far');
      const did = R.careFor(s, p, m.v, now);
      if (did.did === 'happy' || did.did === 'hungry') return answer('care', { v: m.v, ...did });
      w.progMission(p, 'care', now);
      shared = true;
      extra = { v: m.v, ...did };
      break;
    }
    case 'adopt':
    case 'barnup': {
      const farm = s.farm;
      if (!s.farmland || !near(R.BARN_DOOR) || !R.finished('barn', s.sites.barn)) return answer('far');
      if (m.rev !== farm.rev) return answer('barnChanged');
      if (m.a === 'adopt') {
        if (typeof m.k !== 'string' || !Object.hasOwn(R.BEASTS, m.k) || farm.herd.length >= R.HERD_CAP[farm.lv]) return answer('short');
        const cost = R.beastCost(farm, m.k);
        if (p.money < cost) return answer('short');
        p.money -= cost;
        farm.herd.push(R.newBeast(m.k, p.id));
        extra = { k: m.k };
      } else {
        const need = R.BARN_UP;
        if (farm.lv + 1 >= R.HERD_CAP.length || p.money < need.money || !(p.bag.wood >= need.wood) || !(p.bag.stone >= need.stone)) return answer('short');
        p.money -= need.money;
        for (const k of ['wood', 'stone']) if (!(p.bag[k] -= need[k])) delete p.bag[k];
        farm.lv++;
      }
      farm.rev++;
      shared = true;
      break;
    }
    case 'rod':
      if (!R.bridgeOpen(b) || !near(R.fishHut(s))) return answer('far');
      p.rod = true;
      break;
    case 'cast': {
      if (!p.rod || !R.bridgeOpen(b) || !R.fishingSpots(s).includes(m.i) || !near(m.i)) return answer('far');
      const cast = { i: m.i, bite: now + Math.round(1600 + Math.random() * 2000) };
      w.casts.set(p.id, cast);
      return answer('cast', cast);
    }
    case 'reel': {
      const cast = w.casts.get(p.id);
      if (!cast || m.bite !== cast.bite) return answer('miss');
      w.casts.delete(p.id);
      if (now < cast.bite || now > cast.bite + 1800 || !near(cast.i)) return answer('miss');
      const j = R.fishingSpots(s).indexOf(cast.i),
        u = Math.random();
      const fishBonus = R.weekEvent(now).id === 'fish';
      const k = fishBonus
        ? R.FISH[u < 0.25 ? 0 : u < 0.65 ? 1 : 2]
        : R.FISH[u < 0.55 ? j : u < 0.85 ? (j + 1) % 3 : (j + 2) % 3];
      p.bag[k] = (p.bag[k] || 0) + 1;
      w.progMission(p, 'fish', now);
      extra = { k };
      break;
    }
    default:
      return;
  }
  w.dirty.p.add(p.id);
  if (shared) w.dirty.meta = true;
  // 花火と あいさつは つづけて おこるので、ほぞんは まとめる（3びょうに 1ど）
  if (m.a === 'fire' || m.a === 'greet') w.later();
  else w.ctx.storage.transactionSync(() => w.flush());
  // かわった ところだけ くばる
  if (shared === 'fest') w.all({ t: 'coast', fest: s.fest });
  else if (shared) w.all({ t: 'coast', bridge: b, picked, sites: s.sites, farm: s.farm, fest: s.fest });
  answer(event, extra);
}

function ensureCave(w, p, week) {
  if (p.miner?.week === week && p.cave?.week === week && p.cave.floors?.[0]?.length >= 7) return false;
  p.miner = miner(week, p, R.ITEMS);
  p.cave = dungeon(w.S.seed, week, R.hash);
  w.dirty.p.add(p.id);
  return true;
}
function publishMine(w, actor, result, outcome) {
  for (const socket of w.ctx.getWebSockets()) {
    const a = socket.deserializeAttachment();
    const p = a?.mining && w.players.get(a.pid);
    if (!p?.miner || !p?.cave || p.cave.week !== p.miner.week) continue;
    if (actor && socket !== actor) continue;
    const d = p.miner;
    w.send(socket, {
      t: 'cave',
      d,
      floor: p.cave.floors[d.z],
      result: socket === actor ? result : 'reset',
      outcome: socket === actor ? outcome : undefined,
      me: w.mine(p),
    });
  }
}
function mineAction(w, ws, p, m, now, near) {
  const site = w.S.sites.mine,
    a = ws.deserializeAttachment();
  if (m.leave || p.in !== -1 || !site || !R.finished('mine', site) || !near(site.door - w.S.W, 1.1)) {
    ws.serializeAttachment({ ...a, mining: false });
    if (!m.leave) w.send(ws, { t: 'shore', event: 'far', me: w.mine(p) });
    return;
  }
  if (!a.mining && !m.enter) return;
  const week = R.weekOf(now);
  ensureCave(w, p, week);
  ws.serializeAttachment({ ...a, mining: true });
  const before = p.miner.seq;
  let result = 'enter',
    outcome;
  if (m.enter) {
    enterRun(p.cave, p, R.ITEMS);
    w.dirty.p.add(p.id);
  } else {
    outcome = play(p.cave, p, m, R.ITEMS, now, R.weekEvent(now).id);
    result = outcome.result;
    if (['mined', 'beat', 'down', 'won'].includes(result)) w.progMission(p, 'mine', now);
  }
  if (p.miner.seq !== before) w.dirty.p.add(p.id);
  if (w.dirty.meta || w.dirty.p.size) w.ctx.storage.transactionSync(() => w.flush());
  publishMine(w, ws, result, outcome);
}
