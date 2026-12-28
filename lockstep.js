// みんなで おなじ ものを うごかす しくみ（juuki.html / doseki.html）。common.js と multi.js の あと、ページの module より さきに よむ。
//
// しくみ（家族部屋の とき だけ。ひとりの ときは なにも しない → Lock.on が false）:
//   ・ページの うごきを 1/60 びょうの「コマ」で すすめる。おなじ はじまり（snap）＋ おなじ らんすう ＋ おなじ コマに おなじ ゆび なら、
//     どの がめんでも まったく おなじ けっかに なる。だから おくるのは「どの コマで だれが どこを さわったか」だけ。
//   ・親（lead = さいしょに ひらいた 人。Multi の 'ko'）が コマを きめる。ほかの 人（follow）は ゆびを 親へ おくり、
//     親から かえって きた きろくを なぞる。
//   ・ひとくぎり（epoch）= snap ＋ それからの きろく。とちゅうから きた 人には これを おくり、はやおくりで おいつく。
//   ・親が いなく なったら、のこった 人の ひとりが きろくの つづきから 親に なる。
//   ・きかいに よって さいごの けたが ちがう Math.sin などは、おなじ こたえに なる ものに いれかえる。
//
// ページの つくりかた: Lock.start({
//   snap()        いまの はじまりを ふつうの オブジェクトで かえす（JSON に なる もの）
//   prep(o)       load の まえの じゅんび（らんすうが ずれても よい もの。なくても よい）
//   load(o)       snap から はじめる
//   tick(evs)     1コマ すすめる。evs = [[しゅるい 0〜30, だれ, すうじ…（せいすう）], …]
//   sum()         いまの ようすを 1つの すうじに（ずれて いないか たしかめる）
//   limit()       とちゅうから きた 人が はやおくりする コマの かずの うえげん。こえたら snap から はじめなおす
//   ready(end)    つぎの くぎりに うつって よいか（end = いまの きろくを ぜんぶ なぞった）
//   move, keyed   「うごかす」の しゅるい。つづいたら さいごの 1つだけ おくる（keyed なら 1つめの すうじが おなじ ものだけ）
//   down()        じぶんの ゆびが いま なにかを もって いるか
//   ups()         いま おして いる 人の「はなす」できごと [[しゅるい, だれ, …], …]（いなく なった 人の ぶんを 親が はなす）
// }); まいフレーム Lock.frame(びょう) → すすんだ コマの かず。ゆびは Lock.put([しゅるい, すうじ…])。

const Lock = (() => {
  let on = false; try { on = !!(typeof SHELL !== 'undefined' && SHELL && SHELL.seed()); } catch (e) {}
  // うごきの らんすう。ページの なかで `const { rand, pick, random } = Lock;` として つかう。
  // （Math.random を そのまま いれかえると、three.js が ものを つくる たびに つかう ぶんで かずが ずれる）
  let rs = 1, inSim = false;
  const random = () => { if (!inSim) return Math.random(); rs = (rs + 0x6D2B79F5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const L = { on, random, rand: (a, b) => a + random() * (b - a), pick: (l) => l[Math.floor(random() * l.length)], ff: false, free: (fn) => fn(), put() {}, frame() { return 0; }, start() {}, begin() {}, lead: true, me: 1 };
  if (!on) return L;

  // ================= どの きかいでも おなじ こたえに なる さんすう（+ - * / と √ だけで つくる） =================
  {
    const M = Math, f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer), nat = { pow: M.pow, exp: M.exp, log: M.log };
    const kS = (x) => { const z = x * x; return x + x * z * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
    const kC = (x) => { const z = x * x; return 1 - 0.5 * z + z * z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11))))); };
    const red = (x, q) => { const n = M.round(x * 0.6366197723675814), y = (x - n * 1.57079632673412561417) - n * 6.07710050650619224932e-11, m = (((n + q) % 4) + 4) % 4; return m === 0 ? kS(y) : m === 1 ? kC(y) : m === 2 ? -kS(y) : -kC(y); };
    const aT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
    const atan = (x) => {
      if (x < 0) return -atan(-x); let b = 0;
      if (x > 2.4375) { b = 1.5707963267948966; x = -1 / x; } else if (x > 1.1875) { b = 0.982793723247329; x = (x - 1.5) / (1 + 1.5 * x); } else if (x > 0.6875) { b = 0.7853981633974483; x = (x - 1) / (x + 1); } else if (x > 0.4375) { b = 0.4636476090008061; x = (2 * x - 1) / (2 + x); }
      const z = x * x; let s = 0; for (let i = 10; i >= 0; i--) s = aT[i] + z * s; return b + (x - x * z * s);
    };
    const exp = (x) => {
      if (x !== x || x > 709 || x < -708) return nat.exp(x);
      const k = M.round(x * 1.4426950408889634), hi = x - k * 6.93147180369123816490e-01, lo = k * 1.90821492927058770002e-10, r = hi - lo, t = r * r;
      const c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
      u32[0] = 0; u32[1] = (k + 1023) << 20; return (1 - ((lo - (r * c) / (2 - c)) - hi)) * f64[0];
    };
    const log = (x) => {
      if (!(x > 2.3e-308) || x === Infinity) return nat.log(x);
      f64[0] = x; let k = (u32[1] >>> 20) - 1023; u32[1] = (u32[1] & 0xfffff) | 0x3ff00000; let m = f64[0]; if (m > 1.4142135623730951) { m /= 2; k++; }
      const f = m - 1, s = f / (2 + f), z = s * s, R = z * (6.666666666666735130e-01 + z * (3.999999999940941908e-01 + z * (2.857142874366239149e-01 + z * (2.222219843214978396e-01 + z * (1.818357216161805012e-01 + z * (1.531383769920937332e-01 + z * 1.479819860511658591e-01))))));
      return k * 6.93147180369123816490e-01 + ((f - s * (f - R)) + k * 1.90821492927058770002e-10);
    };
    const pow = (a, b) => {
      if (b === 0.5 && a >= 0) return M.sqrt(a);
      if (M.floor(b) === b && b >= -64 && b <= 64) { let r = 1, n = b < 0 ? -b : b, q = a; while (n) { if (n & 1) r *= q; q *= q; n >>= 1; } return b < 0 ? 1 / r : r; }
      return a > 0 && a < Infinity && b > -1e9 && b < 1e9 ? exp(b * log(a)) : nat.pow(a, b);
    };
    const atan2 = (y, x) => {
      if (x !== x || y !== y) return NaN;
      if (y === 0) return x > 0 || (x === 0 && 1 / x > 0) ? y : (1 / y < 0 ? -M.PI : M.PI);
      if (x === 0) return y > 0 ? M.PI / 2 : -M.PI / 2;
      const a = atan(M.abs(y / x)), r = x > 0 ? a : M.PI - a; return y > 0 ? r : -r;
    };
    M.sin = (x) => red(+x, 0); M.cos = (x) => red(+x, 1); M.tan = (x) => red(+x, 0) / red(+x, 1); M.atan = (x) => atan(+x); M.atan2 = (y, x) => atan2(+y, +x);
    M.asin = (x) => atan2(+x, M.sqrt(1 - x * x)); M.acos = (x) => atan2(M.sqrt(1 - x * x), +x); M.exp = (x) => exp(+x); M.log = (x) => log(+x); M.pow = (a, b) => pow(+a, +b);
    M.hypot = (...v) => { let s = 0; for (const q of v) s += q * q; return M.sqrt(s); };
  }

  // ================= らんすうと おと: うごきの なかで つかう ものは そろえ、おとの ぶんは べつに する =================
  const as = (v, fn) => { const was = inSim; inSim = v; try { return fn(); } finally { inSim = was; } }, sim = (fn) => as(true, fn);
  L.free = (fn) => as(false, fn);
  for (const k of ['tone', 'noise', 'pop', 'boing', 'chime', 'yay']) { const f = Sfx[k]; Sfx[k] = (...a) => { if (!L.ff) f(...a); }; } // はやおくりの あいだは ならさない

  // ================= すうじの つめこみ（サーバーを とおるのは 1かいに すうじ 96こ） =================
  const B24 = (v) => (v - 8388608) / 1000, U24 = (n) => Math.round(n * 1000) + 8388608;
  const toNums = (b) => { const m = [b.length]; for (let i = 0; i < b.length; i += 3) m.push(B24((b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0))); return m; };
  const toBytes = (m) => { const n = m[0], b = []; for (let i = 1; i < m.length; i++) { const v = U24(m[i]); b.push(v >> 16 & 255, v >> 8 & 255, v & 255); } b.length = Math.min(n, b.length); return b; };
  const CHUNK = 285;
  const wv = (b, v) => { while (v > 127) { b.push(v % 128 + 128); v = Math.floor(v / 128); } b.push(v); }, wz = (b, v) => wv(b, v < 0 ? -v * 2 - 1 : v * 2);
  const rd = (b) => { let p = 0; const v = () => { let r = 0, k = 1, q; do { q = b[p++]; r += (q & 127) * k; k *= 128; } while (q > 127); return r; }; return { v, z: () => { const q = v(); return q % 2 ? -(q + 1) / 2 : q / 2; }, more: () => p < b.length }; };
  // できごと [コマ, しゅるい, だれ, すうじ…]。おなじ 人の おなじ かずの すうじは、まえとの さ だけ かく
  function encEv(b, list, t0) { const last = new Map(); wv(b, list.length); for (const [t, k, u, ...a] of list) { wv(b, t - t0); t0 = t; wv(b, k * 8 + a.length); wv(b, u); const key = u + ':' + a.length, o = last.get(key); a.forEach((q, i) => wz(b, o ? q - o[i] : q)); last.set(key, a); } }
  function decEv(r, t) { const last = new Map(), out = []; for (let n = r.v(); n > 0; n--) { t += r.v(); const h = r.v(), u = r.v(), a = [], key = u + ':' + h % 8, o = last.get(key); for (let i = 0; i < h % 8; i++) a.push((o ? o[i] : 0) + r.z()); last.set(key, a); out.push([t, Math.floor(h / 8), u, ...a]); } return out; }
  // もじれつ（JSON。ASCII だけ）を みじかく（LZW）
  function zip(s) { const d = new Map(), b = []; let w = ''; const put = (w) => { const c = w.length === 1 ? w.charCodeAt(0) : d.get(w); b.push(c >> 8, c & 255); }; for (const c of s) { if (!w || d.has(w + c)) { w += c; continue; } put(w); if (d.size < 65000) d.set(w + c, 256 + d.size); w = c; } if (w) put(w); return b; }
  function unzip(b) { const d = []; let out = '', w = ''; for (let i = 0; i < b.length; i += 2) { const c = b[i] * 256 + b[i + 1], e = c < 256 ? String.fromCharCode(c) : d[c - 256] ?? w + w[0]; out += e; if (w && d.length < 65000) d.push(w + e[0]); w = e; } return out; }

  // ================= すすめる =================
  const HASH = 31; // できごと 31 = ずれて いないか の しるし
  let pg = null, ep = null, n = 0, acc = 0, queue = [], role = 'solo', boss = '', synced = false, seq = 0, sent = 0, out = [], outAt = 0, chunks = [], chunkAt = 0, sendingTo = false;
  let helloAt = 0, gotAt = 0, blob = null, next = null, waitLive = [], resyncAt = 0, follow = false, mine = [], mineAt = 0, goneAt = 0, yielded = false, ranAt = 0, bornAt = 0, clashAt = 0, heardAt = 0, lostAt = 0;
  const uid = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 59999; return h + 1; };
  const now = () => performance.now(), hash32 = (h, v) => Math.imul(h ^ (v | 0), 16777619) >>> 0;
  const sumNow = () => hash32(hash32(2166136261, rs), Math.round(pg.sum() * 1000)) % 1000000007;
  const newId = () => Math.floor(Math.random() * 2147483000) + 1;
  function play(str) { const o = JSON.parse(str); if (pg.prep) pg.prep(o); rs = o.seed | 0; n = 0; acc = 0; sim(() => pg.load(o)); }
  function tick(evs) { n++; sim(() => pg.tick(evs)); }

  // 親: あたらしい くぎりを はじめる
  L.begin = (extra) => {
    const o = { ...pg.snap(extra), seed: newId() }; ep = { id: newId(), str: JSON.stringify(o), log: [] };
    queue = []; out = []; seq = 0; sent = 0; if (role !== 'oya') synced = true; follow = false; play(ep.str); if (role === 'ko') sendBlob();
  };
  function sendBlob() {
    flushOut(); const z = zip(ep.str), b = []; wv(b, z.length); for (const c of z) b.push(c); wv(b, n); wv(b, seq); encEv(b, ep.log, 0);
    const N = Math.ceil(b.length / CHUNK); chunks = []; for (let i = 0; i < N; i++) chunks.push({ a: 'g', i: 2, s: ep.id, k: i * 4096 + N, m: toNums(b.slice(i * CHUNK, (i + 1) * CHUNK)) });
  }
  // コマの きろくを みんなへ（すうじが おおければ わけて おくる）
  function flushOut() {
    if (role !== 'ko' || !ep) { out = []; sent = n; return; }
    if (n === sent && !out.length) return;
    do { let part = out.slice(0, 40), b; for (;;) { b = []; const end = part.length < out.length ? part[part.length - 1][0] : n; wv(b, sent); wv(b, end); encEv(b, part, sent); if (b.length <= CHUNK) { sent = end; break; } part = part.slice(0, part.length >> 1); } out = out.slice(part.length); Multi.send({ a: 'g', i: 3, s: ep.id, k: seq++, m: toNums(b) }, 0); } while (out.length);
    sent = n;
  }
  L.put = (ev) => { const e = [ev[0], L.me, ...ev.slice(1).map(Math.round)]; if (follow) mine.push(e); else queue.push(e); };

  function lead(dt) {
    acc = Math.min(acc + dt * 60, 4); let k = 0;
    while (acc >= 1) { acc--; k++;
      const evs = queue; queue = []; const t = n + 1;
      if (role === 'ko' && t % 120 === 0) { tick(evs); evs.push([HASH, 0, sumNow()]); } else tick(evs);
      for (const e of evs) { ep.log.push([t, ...e]); out.push([t, ...e]); }
    }
    const T = now();
    if (role === 'ko') {
      if (T - outAt > 95) { outAt = T; flushOut(); }
      if (chunks.length && T - chunkAt > 40) { chunkAt = T; Multi.send(chunks.shift(), 0); }
    } else { out = []; sent = n; }
    if (T - goneAt > 1000) { goneAt = T; const here = new Set([L.me, ...((Multi.roleInfo && Multi.roleInfo.mates) || []).map(m => uid(m.id))]); for (const e of pg.ups()) if (!here.has(e[1])) queue.push(e); }
    return k;
  }
  function run1() { // きろくの 1コマ
    const evs = [], t = n + 1; let h = null; while (ep.at < ep.log.length && ep.log[ep.at][0] <= t) { const e = ep.log[ep.at++].slice(1); if (e[0] === HASH) h = e[2]; else evs.push(e); }
    tick(evs); if (h !== null && h !== sumNow() && now() - resyncAt > 20000) { resyncAt = now(); lose(); console.warn('[lockstep] ずれたので とりなおす', n); }
  }
  function hello() { // 親に「いまの ようすを ください」。へんじが ないまま なら じぶんが 親に なって つづける（とまった ままに しない）
    const T = now(); if (synced) { if (follow && T - heardAt > 3000) lose(); return; }
    if (T - lostAt > 5000 && T - gotAt > 3000 && !next) { promote('ko'); return; }
    if ( T - helloAt > 1500 && T - gotAt > 1500) { helloAt = T; Multi.send({ a: 'g', i: 1, k: 1 }, 0); }
  }
  function followFrame(dt) {
    const T = now(); let k = 0;
    if (next && (next.now || pg.ready(n >= ep.end))) { ep = next; next = null; play(ep.str); for (const m of waitLive.splice(0)) live(m); }
    hello(); if (!follow) return k;
    if (mine.length && T - mineAt > 45) { mineAt = T; const b = []; encEv(b, compact(mine.splice(0)).map(e => [0, ...e]), 0); if (b.length <= CHUNK) Multi.send({ a: 'g', i: 4, s: ep.id, m: toNums(b) }, 0); }
    const left = ep.end - n;
    if (left > 150) { L.ff = true; while (n < ep.end - 6 && now() - T < 24) { run1(); k++; } if (n >= ep.end - 6) L.ff = false; acc = 0; return k; }
    L.ff = false; acc = Math.min(acc + dt * 60 * (left > 40 ? 2 : left > 15 ? 1.15 : left < 5 ? 0.9 : 1), 6);
    while (acc >= 1 && n < ep.end) { acc--; run1(); k++; } if (n >= ep.end) acc = Math.min(acc, 1);
    return k;
  }
  // おなじ 人の つづいた「うごかす」は さいごの 1つに
  const compact = (l) => l.filter((e, i) => { const q = l[i + 1]; return !(q && e[0] === pg.move && q[0] === e[0] && (!pg.keyed || q[2] === e[2])); });
  // 親が かわる ときに「はなす」が とどかないと、はなした ものが もった ままに なる → もう いちど おくる
  let upAt = 0, upN = 0;
  function reUp() { const T = now(); if (T - upAt < 700) return; upAt = T; const l = pg.down() ? [] : pg.ups().filter(e => e[1] === L.me); upN = l.length ? upN + 1 : 0; if (upN > 1) { upN = 0; for (const e of l) L.put([e[0], ...e.slice(2)]); } }
  L.frame = (dt) => {
    if (!ep) return 0; reUp(); if (follow) return followFrame(dt);
    if (role === 'oya') { hello(); if (next) { follow = true; queue = []; next.now = true; return followFrame(dt); } } // きろくが とどくまでは ひとりで うごく
    if (dt > 0.09 && now() - ranAt > 3000) bornAt = now(); ranAt = now(); // ながく とまって いた 親は、そのあいだに かわった 親に ゆずる
    return lead(dt);
  };

  function live(m) {
    if (!ep || m.s !== ep.id || !follow) { waitLive.push(m); if (waitLive.length > 400) waitLive.shift(); return; }
    if (m.k < ep.seq) return; if (m.k > ep.seq) { lose(); return; } // ぬけた → とりなおす
    ep.seq++; const r = rd(toBytes(m.m)), t0 = r.v(), end = r.v(); for (const e of decEv(r, t0)) ep.log.push(e); ep.end = end;
  }
  function gotBlob(b, id) {
    const r0 = rd(b), zl = r0.v(), z = []; for (let i = 0; i < zl; i++) z.push(0); let p = 1, q = zl; while (q > 127) { p++; q = Math.floor(q / 128); }
    const str = unzip(b.slice(p, p + zl)), r = rd(b.slice(p + zl)), end = r.v(), sq = r.v(), log = decEv(r, 0);
    if (follow && ep && ep.id === id && synced) return; // もう もって いる
    const jump = !synced || end > 0; synced = true; heardAt = now(); next = { id, str, log, at: 0, end, seq: sq, now: jump }; waitLive = waitLive.filter(m => m.s === id);
  }
  function onMsg(m) {
    if (m.a !== 'g' || !pg || !ep) return;
    const boss1 = role === 'ko' && !follow; // じぶんが 親の つもり
    if (m.i === 1) { if (boss1 && !chunks.length) { if (n > pg.limit()) L.begin(); else sendBlob(); } return; }
    if (m.i === 4) { if (boss1 && m.s === ep.id && Array.isArray(m.m)) { const u = uid(m.from); for (const e of decEv(rd(toBytes(m.m)), 0)) if (e[1] < HASH) queue.push([e[1], u, ...e.slice(3)]); } return; }
    if (m.i === 5) { if (boss1 && m.k > now() - bornAt) { role = 'oya'; yielded = true; lose(); } return; }
    if (!Array.isArray(m.m)) return;
    if (boss1) { if (now() - clashAt > 1000) { clashAt = now(); Multi.send({ a: 'g', i: 5, k: Math.round(now() - bornAt) }, 0); } return; } // 親が ふたり → ながく いる ほうに そろえる
    if (role !== 'oya') return;
    if (m.i === 3) { if (follow && m.from === boss) heardAt = now(); live(m); }
    else if (m.i === 2) {
      if (synced && follow && (m.from !== boss || ep.id === m.s)) return;
      const N = m.k % 4096, i = Math.floor(m.k / 4096); gotAt = heardAt = now();
      if (!blob || blob.id !== m.s || i === 0) blob = { id: m.s, l: [], N }; if (blob.l.length !== i) { blob = null; return; }
      blob.l.push(toBytes(m.m)); if (blob.l.length === N) { const b = blob.l.flat(); blob = null; gotAt = 0; boss = m.from; gotBlob(b, m.s); }
    }
  }
  function lose() { if (synced) lostAt = now(); synced = false; helloAt = now() - 1200; gotAt = 0; blob = null; chunks = []; } // 親の きろくを もって いない
  // 親が だれかは Multi の やくで きめるが、とちゅうから きた 人には ちがって みえる ことが ある。いちど ついて いった 親が いる あいだは かえない
  function onRole(r, info) {
    const here = new Set(((info && info.mates) || []).map(m => m.id)); if (info && info.me) L.me = uid(info.me.id);
    if (!ep) { role = r; return; }
    if (r !== 'solo' && follow && here.has(boss)) { role = 'oya'; return; }
    if (r === 'ko' && yielded && !follow) return;
    yielded = false; if (r === 'oya') { if (role !== 'oya' || follow) lose(); role = r; return; }
    promote(r);
  }
  function promote(r) { // じぶんが 親（または ひとり）に なる
    const was = role; role = r; yielded = false; lostAt = 0;
    if (follow) { // きろくの さいごまで すすめて、つづきから
      if (next) { ep = next; next = null; play(ep.str); } L.ff = true; const T = now(); while (n < ep.end && now() - T < 4000) run1(); L.ff = false;
      ep = { id: newId(), str: ep.str, log: ep.log.filter(e => e[0] <= n) }; follow = false; queue = []; mine = []; waitLive = []; seq = 0; out = []; sent = n; acc = 0; goneAt = 0;
    }
    synced = true; if (r === 'solo') chunks = []; else if (was !== 'ko') sendBlob();
  }
  Object.defineProperties(L, {
    lead: { get: () => !follow }, tick: { get: () => n }, role: { get: () => role }, synced: { get: () => synced },
    // その ばんごうの 人（じぶん なら null）
    who: { value: (u) => u === L.me ? null : ((Multi.roleInfo && Multi.roleInfo.mates) || []).find(m => uid(m.id) === u) || null },
    debug: { get: () => ({ role, boss, me: L.me, follow, synced, n, end: ep && ep.end, id: ep && ep.id, rs, log: ep && ep.log.length, str: ep && ep.str.length, chunks: chunks.length }) },
    // テスト用: いまの くぎりを はじめから k コマ なぞりなおす（fn は 1コマごとに よぶ）
    replay: { value: (k, fn) => { L.ff = true; const at = ep.at, log = ep.log; play(ep.str); ep.at = 0; while (n < k) { run1(); if (fn) fn(rs); } L.ff = false; ep.at = at ?? 0; } },
  });
  L.start = (page) => { pg = { limit: () => 18000, ups: () => [], down: () => true, ready: (end) => end, ...page }; bornAt = ranAt = now(); L.begin(); Multi.duo(PAGE_NAME, { swap: false, onMsg, onRole }); };
  return L;
})();
