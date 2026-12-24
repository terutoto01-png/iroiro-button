// え を かく ための きょうつうの どうぐ。c = 2D の ctx、col = いろ
export const TAU = Math.PI * 2;
export const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
export const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
export const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fill(); };
export const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };
export const seg = (c, x, y, X, Y, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); };

// ---- いま うつって いる はんい（しまの ざひょう）。うつらない ものは かかない ----
let view = null, home = null, scale = 0, since = 0, calm = true, clock = 0, prev = 0, tidy = 0;
export function setView(cv, x0, y0, x1, y1, s, t) { home = cv; view = [x0, y0, x1, y1]; if (s !== scale) { scale = s; since = t; } calm = t - since > 220; prev = clock; clock = t; if (t - tidy > 4000) { tidy = t; for (const [k, q] of [...kept]) if (t - q.used > 12000) drop(k, q); } } // しばらく うつって いない えは かたづける
export const seen = (x0, y0, x1, y1) => !view || (x1 > view[0] && x0 < view[2] && y1 > view[1] && y0 < view[3]);

// ---- うごかない えは 1かい かいて つかいまわす ----
// key が おなじで ver も おなじ あいだは おなじ え。(x, y, w, h) = えが おさまる はんい。ズームの とちゅうは まえの えを のばし、とまったら かきなおす
// c = null は「しまの ざひょうの まま」（ばいりつを しらべないので はやい）
// LIMIT = ためて よい がその かず（3e6 = 12MB）。MAX = これより こまかくは かかない
const kept = new Map(), LIMIT = 3e6, MAX = 2.6; let total = 0;
export function picture(c, key, x, y, w, h, paint, ver = '') {
  let s = scale; if (c) { const m = c.getTransform(); s = Math.hypot(m.a, m.b); } s = Math.min(MAX, s || 1); let q = kept.get(key);
  if (!q || q.ver !== ver || (q.s !== s && (calm || q.s < s * 0.6 || q.s > s * 2.5))) {
    const cv = q?.cv || document.createElement('canvas'); if (q) total -= cv.width * cv.height; cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); total += cv.width * cv.height;
    const g = cv.getContext('2d'); g.setTransform(cv.width / w, 0, 0, cv.height / h, -x * cv.width / w, -y * cv.height / h); paint(g); kept.set(key, q = { cv, s, ver, used: clock }); if (total > LIMIT) sweep();
  }
  q.used = clock; return q.cv;
}
// しまの がめん いがい（アイコン・えの なかの え）には そのまま かく
export function still(c, key, x, y, w, h, paint, ver) { if (c.canvas !== home) paint(c); else c.drawImage(picture(c, key, x, y, w, h, paint, ver), x, y, w, h); }
// うごかない ところは つかいまわし、mv(fn) の なかだけ まいフレーム かく。paint(g, mv)
const moves = new WeakMap();
export function lively(c, key, x, y, w, h, paint, ver) {
  let list = []; const mv = (fn) => list.push(fn);
  if (c.canvas !== home) paint(c, mv); else { let fresh = false; const cv = picture(c, key, x, y, w, h, (g) => { fresh = true; paint(g, mv); }, ver); if (fresh) moves.set(cv, list); else list = moves.get(cv); c.drawImage(cv, x, y, w, h); }
  for (const fn of list) fn(c);
}
// もよう: (w, h) ごとに くりかえす ぬりかた。おなじ ものを たくさん ならべる より ずっと はやい
const cloth = new Map();
export function pattern(c, key, w, h, paint) {
  const cv = picture(c, key, 0, 0, w, h, paint); let q = cloth.get(key);
  if (!q || q.cv !== cv || q.w !== cv.width) { const p = c.createPattern(cv, 'repeat'); p.setTransform(new DOMMatrix([w / cv.width, 0, 0, h / cv.height, 0, 0])); cloth.set(key, q = { cv, w: cv.width, p }); }
  return q.p;
}
function drop(k, q) { total -= q.cv.width * q.cv.height; q.cv.width = q.cv.height = 0; kept.delete(k); }
function sweep() { for (const [k, q] of [...kept].sort((a, b) => a[1].used - b[1].used)) { if (total < LIMIT * 0.7 || q.used >= prev) return; drop(k, q); } }
export function forget() { for (const [k, q] of [...kept]) drop(k, q); }
export const keptPixels = () => total;
// しまの ざひょうの (X, Y) に はる。木・岩・くさ など たくさん ならぶ もの
export function stamp(c, key, X, Y, x, y, w, h, paint, ver) { c.drawImage(picture(null, key, x, y, w, h, paint, ver), X + x, Y + y, w, h); }
if (globalThis.document) document.addEventListener('visibilitychange', () => { if (document.hidden) forget(); }); // うらに まわったら メモリを かえす
if (globalThis.document?.fonts) document.fonts.addEventListener('loadingdone', forget); // えもじの フォントが とどいたら かきなおす
