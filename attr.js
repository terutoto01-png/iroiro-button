// アトラクションの きょうつう ぶひん（WebGPU の three.js と いっしょに つかう ES モジュール）
// ・NPC の おきゃくさんと れつに ならぶ（すくない ときも おおい ときも）。のりものが でる たびに れつが すすむ
// ・💨 ボタンで まわりの NPC を ふきとばす（しばらくして うしろに ならびなおす）
// ・ばんが きたら のる → おわったら でぐちへ あるいて ホームへ もどる
// ・かぞくべや: 「子」の きかいが れつを きめて おくる。ふたりは となりに ならび、おなじ のりものに のる
//
// つかいかた（ページ がわ）:
//   const A = createAttraction(THREE, { key, scene, camera, NB, CAP, RIDE, queuePath, entrance, exit, seatPose, rideCam, ... });
//   まいフレーム: のりものを うごかす → A.update(dt, now) → renderer.render()
// のりものは「k ばんめ の しゅっぱつ」ごとに きまった じかん（tDep(k) = T0 + k * DEP）に でて、RIDE びょうで もどる。
// どの きかいでも おなじ じかん T を つかうので、うごきは 2台で おなじに なる。

const hash = (n) => { let t = (n * 0x9E3779B1) >>> 0; t ^= t >>> 15; t = Math.imul(t, 0x85EBCA77) >>> 0; t ^= t >>> 13; return (t >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const snd = (f) => { try { f(); } catch (e) {} };
export const NPC_AV = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🦊', '🐧', '🐷', '🐥', '🦁', '🐨', '🐮', '🐯', '🐵', '🐹', '🐭', '🐔'];

// えもじを まるい いたに した テクスチャ
const texCache = new Map();
export function emojiTex(THREE, e, ring, bg = '#ffffff') {
  const key = e + '|' + (ring || '') + '|' + bg;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  if (bg) { x.beginPath(); x.arc(64, 64, 58, 0, Math.PI * 2); x.fillStyle = bg; x.fill(); x.lineWidth = ring ? 9 : 4; x.strokeStyle = ring || 'rgba(0,0,0,.12)'; x.stroke(); }
  x.font = `${bg ? 76 : 104}px ${getComputedStyle(document.body).fontFamily}`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(e, 64, bg ? 70 : 72);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t); return t;
}
// えもじの フォントが よめるまで まつ（Apple 以外は Noto の きりだし）
// さいしょの えの まえに シェーダーを まとめて よういする（1まいめで ながく とまらない ように）。おわったら シェルの まくを とる
export async function warmUp(renderer, scene, camera) {
  const fc = []; scene.traverse(o => { if (o.frustumCulled) { fc.push(o); o.frustumCulled = false; } });
  // three r170 の compileAsync は とうめいな ものが あると ひきすうが ずれて おちる（そのあと えが でなく なる）ので、とうめいな ものは 1まいめで つくる
  const tr = renderer.transparent; renderer.transparent = false;
  try { await renderer.compileAsync(scene, camera); } catch (e) { console.warn('warmUp', e); } finally { renderer.transparent = tr; }
  for (const o of fc) o.frustumCulled = true;
  window.__ready3d = true;
}
export async function fontsReady() {
  try { await document.fonts.ready; if (document.documentElement.classList.contains('emoji-font')) await document.fonts.load('76px "IroEmoji"', '🐶🐱🐰👻'); } catch (e) {}
}

export function createAttraction(THREE, o) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const { scene, camera, key } = o;
  const NB = o.NB, CAP = o.CAP, RIDE = o.RIDE, LOAD = o.LOAD ?? 6, T0 = o.T0 ?? 7, LEAD = o.LEAD ?? 3.2;
  const DEP = o.DEP ?? (RIDE + LOAD) / NB;
  const tDep = (k) => T0 + k * DEP;
  const ENTRANCE = o.entrance, EXIT = o.exit;
  const SLOT = o.slot ?? 0.95;
  const QP = o.queuePath, QSEG = []; for (let i = 1; i < QP.length; i++) QSEG.push(QP[i].distanceTo(QP[i - 1]));
  function qPos(slot) { let s = slot * SLOT; for (let i = 0; i < QSEG.length; i++) { if (s <= QSEG[i] || i === QSEG.length - 1) return QP[i].clone().lerp(QP[i + 1], clamp(s / QSEG[i], 0, 1.4)); s -= QSEG[i]; } return QP[QP.length - 1].clone(); }
  const isP = (id) => id === 1 || id === 2;

  // ---- じかん と れつ ----
  const players = { 1: { av: '🧒', hu: 200 }, 2: { av: '🧒', hu: 330 } };
  let seedSalt = 0, role = 'solo', myId = 1;
  const st = { queue: [], trains: new Map(), blown: [], nextId: 10, boarded: -2, unloaded: -2, done: new Set() };
  let clock0 = performance.now(), off = 0;
  const nowT = () => (performance.now() - clock0) / 1000 + off;
  const auth = () => role !== 'oya';
  const R = (() => { let a = (Math.floor(Math.random() * 1e9) + 1) | 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const [qMin, qMax] = o.initQueue || [2, 16];
  function setupQueue() {
    st.queue = []; st.trains.clear(); st.blown = []; st.nextId = 10;
    const n = qMin + Math.floor(R() * (qMax - qMin + 1)); // すくない ときも おおい ときも
    for (let i = 0; i < n; i++) st.queue.push(st.nextId++);
    st.queue.push(1); if (role !== 'solo') st.queue.push(2);
    for (let i = 0, m = Math.floor(R() * 4); i < m; i++) st.queue.push(st.nextId++);
    // さいしょから はしっている のりもの にも おきゃくさん
    let k = -1;
    for (; tDep(k) > -RIDE && k > -NB - 2; k--) {
      const fill = Math.max(1, Math.round(CAP * (0.5 + R() * 0.5)));
      st.trains.set(k, Array.from({ length: CAP }, (_, i) => i < fill ? st.nextId++ : 0));
    }
    st.boarded = -1; st.unloaded = k;
  }
  const inQueue = (id) => st.queue.indexOf(id);
  function riding(id) { if (!id) return null; for (const [k, r] of st.trains) { const i = r.indexOf(id); if (i >= 0) return [k, i]; } return null; }
  function authTick(T) {
    let changed = false;
    const kb = Math.floor((T + LEAD - T0) / DEP);
    if (kb > st.boarded) {
      for (let k = st.boarded + 1; k <= kb; k++) {
        // ふたりは おなじ のりものに。はいりきらない ときは つぎに する
        let n = Math.min(CAP, st.queue.length);
        const i1 = st.queue.indexOf(1), i2 = st.queue.indexOf(2);
        if (i1 >= 0 && i2 >= 0) { const lo = Math.min(i1, i2), hi = Math.max(i1, i2); if (lo < n && hi >= n) n = lo; }
        // せき（0 = あき）。プレイヤーは かならず まえの せき、のこりは まえから つめる
        const got = st.queue.splice(0, n), seats = new Array(CAP).fill(0);
        const ps = got.filter(isP), ns = got.filter(id => !isP(id));
        ps.forEach((id, i) => { seats[i] = id; });
        ns.forEach((id, i) => { seats[ps.length + i] = id; });
        st.trains.set(k, seats);
        const add = st.queue.length > (o.maxQueue ?? 17) ? 0 : Math.floor(R() * (o.arrive ?? 5));
        for (let i = 0; i < add; i++) st.queue.push(st.nextId++);
      }
      st.boarded = kb; changed = true;
    }
    const ku = Math.floor((T - RIDE - T0) / DEP);
    if (ku > st.unloaded) {
      for (let k = st.unloaded + 1; k <= ku; k++) {
        const r = st.trains.get(k); if (!r) continue;
        for (const id of r) if (isP(id)) st.done.add(id); // のりおわったら でぐちへ（ずっと のりつづけない）
        st.trains.delete(k);
      }
      st.unloaded = ku; changed = true;
    }
    for (let i = st.blown.length - 1; i >= 0; i--) if (T - st.blown[i][1] > 3.6) { st.queue.push(st.blown[i][0]); st.blown.splice(i, 1); changed = true; }
    if (role !== 'solo' && inQueue(2) < 0 && !riding(2) && !st.done.has(2) && !st.done.has(1)) { const i1 = inQueue(1); if (i1 >= 0) st.queue.splice(i1 + 1, 0, 2); else st.queue.unshift(2); changed = true; }
    if (role === 'solo' && inQueue(2) >= 0) { st.queue.splice(inQueue(2), 1); changed = true; }
    return changed;
  }
  function blowAround(pid, T) {
    const qi = inQueue(pid);
    const center = people.get(pid) ? people.get(pid).pos : qPos(Math.max(0, qi));
    const out = [];
    for (const id of st.queue) {
      if (isP(id)) continue;
      const p = people.get(id), at = p ? p.pos : qPos(st.queue.indexOf(id));
      if (at.distanceTo(center) < 4.2 || (qi >= 0 && Math.abs(st.queue.indexOf(id) - qi) <= 4)) out.push(id);
    }
    for (const id of out.slice(0, Math.max(0, 12 - st.blown.length))) { st.queue.splice(st.queue.indexOf(id), 1); st.blown.push([id, T, pid]); }
    return out.length;
  }
  // ---- おくる / うけとる（i=1 れつ、i=2 のりもの、i=3 ください、i=4 ふきとばして。5 から うえは ページ が つかう） ----
  const r2 = (v) => Math.round(v * 100) / 100;
  function broadcast(T) {
    if (role === 'solo') return;
    const q = st.queue.slice(0, 30);
    const m1 = [r2(T), st.nextId, st.boarded, st.unloaded, q.length, ...q, st.blown.length];
    for (const [id, t, p] of st.blown) m1.push(id * (p === 2 ? -1 : 1), r2(t));
    Multi.send({ a: 'g', i: 1, m: m1.slice(0, 96) }, 0);
    const m2 = [r2(T)], tr = [...st.trains.entries()].filter(([k]) => k > st.unloaded).slice(-(Math.floor(94 / (CAP + 2))));
    m2.push(tr.length); for (const [k, r] of tr) m2.push(k, r.length, ...r);
    Multi.send({ a: 'g', i: 2, m: m2.slice(0, 96) }, 0);
    sentAt = performance.now();
  }
  // とけいあわせ: とどいた じかんは おくれて つく（つうしんの まち じかんが まいかい ちがう）。
  // さいきん 20びょうで いちばん はやく ついた もの（おくれが いちばん すくない もの）を しんじて、
  // とけいは とばさずに すこしずつ よせる（のりものが がたがた とばない ように）
  const clk = []; let offWant = null;
  function syncClock(T) {
    const loc = (performance.now() - clock0) / 1000, smp = T + 0.03 - loc;
    clk.push([loc, smp]); while (clk.length > 1 && loc - clk[0][0] > 20) clk.shift();
    let best = -Infinity; for (const c of clk) if (c[1] > best) best = c[1];
    if (offWant === null || Math.abs(best - off) > 1.5) off = best;
    offWant = best;
  }
  function slewClock(dt) { if (offWant === null || role === 'solo' || auth()) return; const d = offWant - off, m = 0.08 * dt; off += Math.max(-m, Math.min(m, d)); }
  function decode1(m) {
    let i = 0; const T = m[i++];
    st.nextId = m[i++]; st.boarded = m[i++]; st.unloaded = m[i++];
    const ql = m[i++]; st.queue = m.slice(i, i + ql); i += ql;
    const nb = m[i++] || 0, prev = new Set(st.blown.map(b => b[0])); st.blown = [];
    for (let k = 0; k < nb; k++) { const a = m[i++], t = m[i++]; const b = [Math.abs(a), t, a < 0 ? 2 : 1]; st.blown.push(b); if (!prev.has(b[0])) startBlow(b); }
    syncClock(T);
  }
  function decode2(m) {
    let i = 0; const T = m[i++];
    const nt = m[i++] || 0; st.trains.clear();
    for (let k = 0; k < nt; k++) { const kk = m[i++], n = m[i++]; st.trains.set(kk, m.slice(i, i + n)); i += n; }
    syncClock(T);
  }
  let sentAt = 0;

  // ---- ひと（えもじの いた） ----
  const planeG = new THREE.PlaneGeometry(1, 1), blobG = new THREE.CircleGeometry(0.42, 16); blobG.rotateX(-Math.PI / 2);
  const blobM = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false });
  const people = new Map();
  const personAv = (id) => isP(id) ? players[id].av : NPC_AV[Math.floor(hash(id * 31 + seedSalt) * NPC_AV.length)];
  function makePerson(id, at) {
    const ring = isP(id) ? `hsl(${players[id].hu}, 95%, 55%)` : null;
    const m = new THREE.Mesh(planeG, new THREE.MeshBasicMaterial({ map: emojiTex(THREE, personAv(id), ring), transparent: true, alphaTest: 0.1, fog: o.spriteFog ?? true }));
    const s = isP(id) ? 1.15 : 0.95; m.scale.set(s, s, s);
    const blob = new THREE.Mesh(blobG, blobM);
    scene.add(m, blob);
    let rg = null;
    if (ring) { rg = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 24), new THREE.MeshBasicMaterial({ color: ring })); rg.rotation.x = Math.PI / 2; scene.add(rg); }
    const p = { id, mesh: m, blob, ring: rg, pos: (at || ENTRANCE).clone(), walk: 0, spin: 0, s, sitUp: null };
    people.set(id, p); return p;
  }
  function dropPerson(id) { const p = people.get(id); if (!p) return; scene.remove(p.mesh, p.blob); if (p.ring) scene.remove(p.ring); people.delete(id); }

  // ---- ふきとばし ----
  const blowBtn = document.getElementById('blow'), flash = document.getElementById('flash');
  let blowCool = 0, shake = 0;
  const flights = new Map();
  function startBlow(b) {
    const [id, t, pid] = b, p = people.get(id); if (!p) return;
    const c = people.get(pid) ? people.get(pid).pos : p.pos;
    const d = p.pos.clone().sub(c); d.y = 0; if (d.lengthSq() < 0.01) d.set(hash(id) - 0.5, 0, hash(id + 1) - 0.5); d.normalize();
    flights.set(id, { from: p.pos.clone(), vel: d.multiplyScalar(5 + hash(id * 3) * 4).setY(6 + hash(id * 7) * 3), t0: t, spin: (hash(id) - 0.5) * 30 });
    snd(() => Sfx.tone(500 + hash(id) * 400, 0.25, 'sine', 0.08, 0, 1200));
  }
  const gusts = [], gustM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false });
  function gust(at) {
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.05), gustM.clone());
      const a = i / 14 * Math.PI * 2;
      m.position.copy(at).add(V(Math.cos(a) * 0.6, 0.6 + (i % 3) * 0.25, Math.sin(a) * 0.6)); m.rotation.y = -a;
      scene.add(m); gusts.push({ m, a, t: 0 });
    }
  }
  if (blowBtn) blowBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const now = performance.now();
    if (now < blowCool) return;
    blowCool = now + 1600;
    snd(() => { Sfx.noise(0.7, 0.35, 1800, 0, 'bandpass'); Sfx.tone(300, 0.4, 'triangle', 0.2, 0, 900); });
    shake = 0.6;
    if (flash) { flash.classList.add('on'); requestAnimationFrame(() => flash.classList.remove('on')); }
    gust(people.get(myId) ? people.get(myId).pos : QP[0]);
    if (auth()) { if (blowAround(myId, nowT())) broadcast(nowT()); }
    else Multi.send({ a: 'g', i: 4, m: [1] }, 0);
  });

  // ---- でぐち ----
  let leaving = false;
  function leave() {
    if (leaving) return;
    leaving = true;
    snd(() => Sfx.chime());
    if (o.onLeave) o.onLeave();
    // でたら ゆうえんちの ひろばへ（その アトラクションの でぐちから でてくる）
    try { sessionStorage.setItem('hiroba-from', key); } catch (e) {}
    setTimeout(() => { if (typeof SHELL !== 'undefined' && SHELL) { if (SHELL.go) SHELL.go('hiroba'); else SHELL.home(); } else location.href = 'hiroba.html'; }, 700);
  }
  if (o.exitArch !== false) {
    const g = new THREE.Group(), mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
    for (const dz of [-1.3, 1.3]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3, 10), mat('#ffffff')); post.position.set(0, 1.5, dz); post.castShadow = true; g.add(post); }
    const top = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.16, 8, 24, Math.PI), mat(o.exitColor || '#8fce73')); top.position.y = 3; top.rotation.y = Math.PI / 2; g.add(top);
    for (const [dz, c] of [[-1.3, '#ff5a8a'], [1.3, '#4fc3f7']]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), mat(c)); b.position.set(0, 3.6, dz); g.add(b); }
    g.position.copy(EXIT); g.rotation.y = o.exitYaw ?? 0; scene.add(g);
  }

  // ---- かぞくべや ----
  Multi.duo(key, {
    swap: false,
    onRole(r, info) {
      const was = role;
      role = r; myId = r === 'oya' ? 2 : 1;
      const ko = info.ko || info.me || {}, me = info.me || {}, other = info.other || {};
      players[1] = { av: (r === 'oya' ? ko.av : me.av) || '🧒', hu: (r === 'oya' ? ko.hu : me.hu) ?? 200 };
      players[2] = { av: (r === 'oya' ? me.av : other.av) || '🧒', hu: (r === 'oya' ? me.hu : other.hu) ?? 330 };
      for (const id of [1, 2]) if (people.has(id)) { const p = people.get(id); dropPerson(id); makePerson(id, p.pos); }
      if (o.onRole) o.onRole(r);
      if (r === 'oya') { Multi.send({ a: 'g', i: 3, m: [1] }, 0); return; } // いまの れつを ください
      if (was === 'oya' && r !== 'oya') { clock0 = performance.now() - nowT() * 1000; off = 0; clk.length = 0; offWant = null; }
      if (r !== 'solo') broadcast(nowT());
    },
    onMsg(msg) {
      if (msg.a !== 'g' || !Array.isArray(msg.m)) return;
      const m = msg.m.map(Number);
      if (msg.i === 1 && role === 'oya') decode1(m);
      else if (msg.i === 2 && role === 'oya') decode2(m);
      else if (msg.i === 3 && auth()) broadcast(nowT());
      else if (msg.i === 4 && auth()) { if (blowAround(2, nowT())) broadcast(nowT()); }
      else if (msg.i >= 5 && o.onMsg) o.onMsg(msg.i, m);
    },
  });
  seedSalt = (typeof SHELL !== 'undefined' && SHELL && SHELL.seed && SHELL.seed()) || 0;
  setupQueue();

  // ---- まいフレーム ----
  let camMode = 'queue', camBlend = 1;
  const camPos = (o.camStart || V(0, 6, 14)).clone(), camLook = V(0, 1, 0), camUp = V(0, 1, 0), tmp = V(0, 0, 0);
  const qCam = o.queueCam || ((at, port) => ({ pos: at.clone().add(V(port ? 1.5 : 3, port ? 7.5 : 6.5, port ? 13 : 11)), look: at.clone().add(V(port ? 3 : 5, 2.6, -9)) }));
  const rideRange = o.rideCamRange || ((tau) => tau > 0 && tau < RIDE - 2.2);
  function update(dt, now) {
    slewClock(dt);
    const T = nowT();
    if (auth() && authTick(T)) broadcast(T);
    if (role !== 'solo' && auth() && performance.now() - sentAt > 1500) broadcast(T);
    // ひと
    const want = new Set([...st.queue, ...st.blown.map(b => b[0])]);
    for (const [, r] of st.trains) for (const id of r) if (id) want.add(id);
    for (const id of want) if (!people.has(id)) {
      const rk = riding(id);
      makePerson(id, rk && T > tDep(rk[0]) ? o.seatPose(rk[0], rk[1], T, id).p : (st.queue.indexOf(id) >= 0 && T < 4 ? qPos(st.queue.indexOf(id)) : ENTRANCE));
    }
    for (const [id, p] of people) {
      let target = null, sit = null, speed = 2.6;
      const qi = st.queue.indexOf(id), rk = riding(id), fl = flights.get(id);
      if (fl) {
        const tt = T - fl.t0;
        if (tt < 0 || !st.blown.some(b => b[0] === id)) flights.delete(id);
        else {
          const ft = Math.min(tt, 1.3);
          p.pos.copy(fl.from).addScaledVector(fl.vel, ft); p.pos.y = Math.max(0, fl.from.y + fl.vel.y * ft - 0.5 * 12 * ft * ft);
          p.spin = tt < 1.3 ? fl.spin * tt : p.spin * 0.9;
        }
      }
      if (fl && flights.has(id)) { /* とんでいる */ }
      else if (qi >= 0) { target = qPos(qi); speed = isP(id) ? 5 : 2.6; }
      else if (rk) {
        const [k, seat] = rk, tau = T - tDep(k);
        const sp = o.seatPose(k, seat, T, id);
        if (tau >= -0.4) { sit = sp; p.rode = true; p.wi = 0; p.wfrom = null; } else { target = sp.p.clone(); target.y = o.groundY ?? 0; speed = 3.2; }
      } else if (!st.blown.some(b => b[0] === id)) {
        // おりた ひとは o.exitWay（だいの うえ → かいだん など）を とおって でぐちへ。たかさは みちに そって なめらかに
        const way = p.rode && o.exitWay ? o.exitWay : null;
        if (way && p.wi < way.length) {
          const w = way[p.wi], dh = Math.hypot(w.x - p.pos.x, w.z - p.pos.z);
          if (dh < 0.2) { p.wfrom = w; p.wi++; }
          target = w.clone(); speed = 2.6;
          if (p.wfrom) { const seg = Math.hypot(w.x - p.wfrom.x, w.z - p.wfrom.z) || 1; target.y = p.wfrom.y + (w.y - p.wfrom.y) * Math.min(1, Math.max(0, 1 - dh / seg)); p.exactY = true; }
        } else {
        p.exactY = false;
        target = EXIT; speed = 3;
        if (p.pos.distanceTo(EXIT) < 0.7) {
          if (id === myId) leave();
          else if (!isP(id)) { dropPerson(id); continue; }
        }
        }
      }
      if (sit) { p.pos.copy(sit.p); p.sitUp = sit.up; }
      else if (target) {
        p.sitUp = null;
        tmp.copy(target).sub(p.pos); tmp.y = 0; const d = tmp.length();
        if (d > 0.02) { p.pos.addScaledVector(tmp.normalize(), Math.min(d, speed * dt)); p.walk += dt * 9; } else p.walk = 0;
        const gy = target.y; p.pos.y = p.exactY ? gy : p.pos.y > gy ? Math.max(gy, p.pos.y - dt * 6) : gy;
        p.spin *= 0.85;
      }
      const bob = p.sitUp ? 0 : Math.abs(Math.sin(p.walk)) * 0.12;
      p.mesh.position.copy(p.pos);
      if (p.sitUp) p.mesh.position.addScaledVector(p.sitUp, o.sitLift ?? 0.35); else p.mesh.position.y += 0.62 * p.s + bob;
      p.mesh.quaternion.copy(camera.quaternion);
      // のっている あいだは じぶんと おなじ れつの ひと（NPC も もう ひとりの プレイヤーも）を うつさない（めの まえで おおきく なって じゃまに なる）
      const myR = camMode === 'ride' ? riding(myId) : null;
      p.mesh.visible = !(myR && ((id === myId && o.hideMeInRide !== false) || (o.hideRowMates !== false && rk && rk[0] === myR[0] && Math.floor(rk[1] / 2) === Math.floor(myR[1] / 2))));
      let wob = p.spin;
      if (p.sitUp && rk && o.riderWobble) wob += o.riderWobble(rk[0], rk[1], T, id, now);
      else if (!p.sitUp) wob += Math.sin(p.walk) * 0.08;
      p.mesh.rotateZ(wob);
      p.blob.visible = !p.sitUp; p.blob.position.set(p.pos.x, p.pos.y > 0.3 && !fl ? p.pos.y + 0.02 : (o.groundY ?? 0) + 0.02, p.pos.z);
      const hs = 1 / (1 + Math.max(0, p.pos.y - (o.groundY ?? 0)) * 0.4); p.blob.scale.set(hs, 1, hs);
      if (p.ring) { p.ring.visible = !p.sitUp; p.ring.position.set(p.pos.x, p.pos.y + 0.05, p.pos.z); }
    }
    for (let i = gusts.length - 1; i >= 0; i--) {
      const g = gusts[i]; g.t += dt;
      g.m.position.x += Math.cos(g.a) * dt * 9; g.m.position.z += Math.sin(g.a) * dt * 9;
      g.m.material.opacity = Math.max(0, 0.8 - g.t * 1.6); g.m.scale.x = 1 + g.t * 3;
      if (g.t > 0.5) { scene.remove(g.m); gusts.splice(i, 1); }
    }
    // カメラ
    const me = people.get(myId), mr = riding(myId);
    const myTau = mr ? T - tDep(mr[0]) : -1;
    const mode = mr && rideRange(myTau) ? 'ride' : 'queue';
    if (mode !== camMode) { camMode = mode; camBlend = 0; }
    camBlend = Math.min(1, camBlend + dt * 1.4);
    const port = innerWidth < innerHeight;
    let c;
    if (mode === 'ride') c = o.rideCam(mr[0], mr[1], T, myTau, dt, now);
    else c = qCam(me ? me.pos : QP[0], port);
    const fov = c.fov ?? (port ? 62 : 52);
    const k = camBlend < 1 ? ease(camBlend) * 0.25 + 0.04 : (mode === 'ride' ? (c.follow ?? 0.5) : 0.08);
    camPos.lerp(c.pos, k); camLook.lerp(c.look, mode === 'ride' ? (c.follow ?? 0.5) : 0.12); camUp.lerp(c.up || V(0, 1, 0), mode === 'ride' ? 0.3 : 0.1).normalize();
    camera.position.copy(camPos);
    if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 1.5); }
    camera.up.copy(camUp); camera.lookAt(camLook);
    if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, 0.1); camera.updateProjectionMatrix(); }
    if (blowBtn) {
      const cd = clamp((blowCool - now) / 1600, 0, 1);
      blowBtn.style.setProperty('--cd', cd.toFixed(3)); blowBtn.classList.toggle('wait', cd > 0);
      blowBtn.style.display = (mr && myTau > -LEAD) || (!mr && st.queue.indexOf(myId) < 0) ? 'none' : '';
    }
    return { T, mode, mr, myTau };
  }

  const api = {
    update, tDep, DEP, NB, CAP, RIDE, T0, LEAD, st, people, players, qPos, riding, inQueue, rideCam: o.rideCam, seatPose: o.seatPose, scene,
    get T() { return nowT(); }, get role() { return role; }, get myId() { return myId; }, get cam() { return camMode; },
    get auth() { return auth(); },
    // いま j ばんめ の のりもの が うけもっている しゅっぱつ ばんごう k
    vehicleK(j, T) { let k = Math.floor((T - T0) / DEP); while (((k % NB) + NB) % NB !== j) k--; return k; },
    send(i, m, gap = 0) { if (role !== 'solo') Multi.send({ a: 'g', i, m }, gap); },
    shake(v) { shake = Math.max(shake, v); },
    pos: (id) => people.get(id) && people.get(id).pos.toArray(),
    isPlayer: isP,
  };
  window.__attr = api;
  return api;
}
