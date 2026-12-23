// え を かく ための きょうつうの どうぐ。c = 2D の ctx、col = いろ
export const TAU = Math.PI * 2;
export const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
export const oval = (c, x, y, w, h, col, a = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w, h, a, 0, TAU); c.fill(); };
export const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); c.fill(); };
export const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let k = 0; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); };
export const seg = (c, x, y, X, Y, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); };

// ---- いま うつって いる はんい（しまの ざひょう）。うつらない ものは かかない ----
let view = null, scale = 0, since = 0;
export function setView(x0, y0, x1, y1, s, t) { view = [x0, y0, x1, y1]; if (s !== scale) { scale = s; since = t; } calm = t - since > 220; prev = clock; clock = t; }
export const seen = (x0, y0, x1, y1) => !view || (x1 > view[0] && x0 < view[2] && y1 > view[1] && y0 < view[3]);

// ---- うごかない えは 1かい かいて つかいまわす ----
// key が おなじ あいだは おなじ え。(x, y, w, h) = えが おさまる はんい。ズームの とちゅうは まえの えを のばし、とまったら かきなおす
const kept = new Map(), LIMIT = 10e6; let total = 0, calm = true, clock = 0, prev = 0;
export function still(c, key, x, y, w, h, paint) {
  const m = c.getTransform(), s = Math.hypot(m.a, m.b) || 1; let q = kept.get(key);
  if (!q || (q.s !== s && (calm || q.s < s * 0.6 || q.s > s * 2.5))) {
    const cv = q?.cv || document.createElement('canvas'); if (q) total -= cv.width * cv.height; cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); total += cv.width * cv.height;
    const g = cv.getContext('2d'); g.setTransform(cv.width / w, 0, 0, cv.height / h, -x * cv.width / w, -y * cv.height / h); paint(g); kept.set(key, q = { cv, s, used: clock }); if (total > LIMIT) sweep();
  }
  q.used = clock; c.drawImage(q.cv, x, y, w, h);
}
function drop(k, q) { total -= q.cv.width * q.cv.height; q.cv.width = q.cv.height = 0; kept.delete(k); }
function sweep() { for (const [k, q] of [...kept].sort((a, b) => a[1].used - b[1].used)) { if (total < LIMIT * 0.7 || q.used >= prev) return; drop(k, q); } }
export function forget() { for (const [k, q] of [...kept]) drop(k, q); }
export const keptPixels = () => total;
if (globalThis.document?.fonts) document.fonts.addEventListener('loadingdone', forget); // えもじの フォントが とどいたら かきなおす
