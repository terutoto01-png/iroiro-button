// じゅうき（juuki.html）の おもちゃこうじょう と まち。
//  たな（つくる ものを えらぶ）→ かた（タンクを おして いろを ながす・ふたを ひきあげる）→ スプレー → くみたて（はめる）→ はしれ（うしろに ひいて はなす）→ まち
import { THREE, PI, TAU, clamp, lerp, smooth, span, V3, renderer, camera, plastic, matte, kit, node, mkDigger, mkDump } from './toykit.js?v=1';
import { mkTrain } from './juuki-doboku.js?v=2';
import { cookieGeo, okC } from './juuki-okashi.js?v=2';
const { rand, random } = Lock; // みんなで あそぶ とき そろう らんすう（lockstep.js）

export const PAL = ['#ff4a4a', '#ff8a2a', '#ffd23f', '#5fd04a', '#38a8ff', '#9b6bff', '#ff7ab8', '#fbf6ea'].map(c => new THREE.Color(c));
const HEX = ['#ff4a4a', '#ff8a2a', '#ffd23f', '#5fd04a', '#38a8ff', '#9b6bff', '#ff7ab8', '#fbf6ea'];
const WHITE = 7;
const eye = (k, x, y, z, r = 0.2) => { for (const s of [-1, 1]) k.sph(r, x, y, s * z, '#ffffff').sph(r * 0.55, x + r * 0.55, y, s * (z + r * 0.45), '#20242c'); return k; };
const wheel = (c) => { const k = kit().cyl(0.09, 0.09, 1.7, 0, 0, 0, '#59616f', { ax: 'z' }); for (const s of [-1, 1]) { k.cyl(0.46, 0.46, 0.34, 0, 0, s * 0.86, '#2b2f38', { ax: 'z', seg: 24 }).cyl(0.29, 0.29, 0.38, 0, 0, s * 0.86, c, { ax: 'z' }); for (let i = 0; i < 4; i++) k.sph(0.06, Math.cos(i * PI / 2) * 0.17, Math.sin(i * PI / 2) * 0.17, s * 1.06, '#ffffff'); } return k; };
const pair = (fn) => { const k = kit(); fn(k, -1); fn(k, 1); return k; };

// body: いろが つく ところ / det: かざり / A・B: はめる ぶひん [かたち, x, y, z] / top: てっぺん / ax: タイヤの x
export const TOYS = [
  { // くるま
    body: () => kit().box(3.2, 0.85, 1.4, 0, 0.42, 0, '#fff', { r: 0.3 }).box(1.7, 0.85, 1.25, -0.2, 1.1, 0, '#fff', { r: 0.3 }), ax: [-0.95, 0.95], top: [-0.2, 1.93],
    det: () => { const k = kit(); for (const s of [-1, 1]) k.box(0.62, 0.45, 0.06, -0.6, 1.25, s * 0.62, '#bfeaff', { r: 0.02 }).box(0.62, 0.45, 0.06, 0.18, 1.25, s * 0.62, '#bfeaff', { r: 0.02 }); return k.box(0.06, 0.5, 0.95, 0.64, 1.24, 0, '#bfeaff', { r: 0.02 }); },
    A: [() => kit().box(0.55, 0.12, 1.7, 0, 0.35, 0, '#20242c', { r: 0.05 }).box(0.14, 0.4, 0.14, 0.05, 0, 0.5, '#59616f').box(0.14, 0.4, 0.14, 0.05, 0, -0.5, '#59616f'), -1.4, 1.2, 0],
    B: [() => pair((k, s) => k.sph(0.27, 0, 0, s * 0.42, '#fff6b0').cyl(0.31, 0.31, 0.16, -0.08, 0, s * 0.42, '#c3ccd6', { ax: 'x' })), 1.6, 0.9, 0] },
  { // ひこうき
    body: () => kit().sph(0.8, 0, 1.15, 0, '#fff', { s: [2.2, 0.88, 0.88] }).box(0.75, 0.95, 0.2, -1.35, 1.35, 0, '#fff', { r: 0.09, rz: 0.35 }).box(0.6, 0.16, 1.7, -1.4, 1.2, 0, '#fff', { r: 0.07 }), ax: [-0.75, 0.75], top: [0, 1.8],
    det: () => eye(kit(), 1.05, 1.42, 0.38, 0.2).sph(0.42, 0.5, 1.7, 0, '#bfeaff', { s: [1.3, 0.8, 0.9] }),
    A: [() => kit().box(1, 0.16, 4, 0, -0.08, 0, '#ffd23f', { r: 0.07 }).box(0.3, 0.18, 0.5, 0.2, -0.09, 1.6, '#ff4a4a', { r: 0.05 }).box(0.3, 0.18, 0.5, 0.2, -0.09, -1.6, '#ff4a4a', { r: 0.05 }), 0.1, 1.12, 0],
    B: [() => kit().sph(0.24, 0.05, 0, 0, '#ff4a4a').box(0.1, 1.9, 0.26, 0, 0, 0, '#dfe5ea', { r: 0.04, mid: 1 }).box(0.1, 0.26, 1.9, 0, 0, 0, '#dfe5ea', { r: 0.04, mid: 1 }), 1.82, 1.15, 0, 'spin'] },
  { // きょうりゅう
    body: () => kit().sph(0.85, 0, 1.1, 0, '#fff', { s: [1.5, 0.85, 0.85] }).cyl(0.34, 0.52, 1.3, 0.95, 1.85, 0, '#fff', { rz: -0.25 }).sph(0.52, 1.35, 2.6, 0, '#fff', { s: [1.3, 0.9, 1] }), ax: [-0.7, 0.75], top: [1.25, 3.02],
    det: () => { const k = eye(kit(), 1.4, 2.78, 0.4, 0.17); for (const s of [-1, 1]) k.sph(0.1, 1.72, 2.5, s * 0.33, '#ff9fc0'); return k; },
    A: [() => { const k = kit(); [[-0.75, -0.18, 0.4], [-0.3, 0, 0.55], [0.2, 0, 0.5]].forEach(([x, y, h], i) => k.cyl(0.02, 0.26, h, x, y + h / 2 - 0.05, 0, ['#ff8a2a', '#ffd23f', '#ff4a4a'][i], { seg: 5 })); return k; }, -0.15, 1.75, 0],
    B: [() => kit().cyl(0.04, 0.42, 1.4, -0.5, 0.12, 0, '#5fd04a', { rz: 1.25 }).sph(0.14, -1.15, 0.34, 0, '#ffd23f'), -1.05, 1.1, 0] },
  { // あひる
    body: () => kit().sph(0.95, -0.1, 1.15, 0, '#fff', { s: [1.4, 0.88, 0.95] }).sph(0.72, 0.8, 2.2, 0, '#fff').cyl(0.05, 0.4, 0.7, -1.35, 1.6, 0, '#fff', { rz: 0.8 }), ax: [-0.7, 0.7], top: [0.75, 2.87],
    det: () => { const k = eye(kit(), 1.15, 2.42, 0.42, 0.18); for (const s of [-1, 1]) k.sph(0.12, 1.15, 2.05, s * 0.55, '#ff9fc0'); return k; },
    A: [() => kit().box(0.7, 0.18, 0.75, 0.2, 0, 0, '#ff8a2a', { r: 0.08 }).box(0.6, 0.15, 0.65, 0.16, -0.17, 0, '#e86a10', { r: 0.07 }), 1.42, 2.1, 0],
    B: [() => pair((k, s) => k.sph(0.55, 0, 0, s * 0.92, '#ffffff', { s: [1.3, 0.7, 0.35], rz: 0.25 })), -0.3, 1.3, 0] },
  { // きかんしゃ
    body: () => kit().box(3.1, 0.5, 1.4, 0, 0.4, 0, '#fff', { r: 0.16 }).cyl(0.62, 0.62, 1.9, 0.5, 1.4, 0, '#fff', { ax: 'x', seg: 26 }).box(1.1, 1.7, 1.4, -0.95, 0.8, 0, '#fff', { r: 0.18 }), ax: [-0.95, 0.9], top: [-0.95, 2.62],
    det: () => { const k = kit().box(1.4, 0.16, 1.7, -0.95, 2.48, 0, '#33373f', { r: 0.06 }); for (const s of [-1, 1]) k.box(0.55, 0.55, 0.08, -0.95, 1.65, s * 0.69, '#fff6b0', { r: 0.04 }); k.cyl(0.52, 0.52, 0.1, 1.48, 1.4, 0, '#ffe9c9', { ax: 'x' }); for (const s of [-1, 1]) k.sph(0.13, 1.52, 1.55, s * 0.2, '#20242c'); return k.sph(0.1, 1.56, 1.33, 0, '#ff8a8a'); },
    A: [() => kit().cyl(0.2, 0.2, 0.6, 0, 0.3, 0, '#33373f').cyl(0.36, 0.22, 0.32, 0, 0.7, 0, '#ff4a4a'), 0.95, 1.95, 0],
    B: [() => { const k = kit().box(0.2, 0.2, 1.4, 0, 0.1, 0, '#ff4a4a', { r: 0.06 }); for (let i = -2; i <= 2; i++) k.box(0.55, 0.12, 0.13, 0.18, -0.08, i * 0.3, '#ffd23f', { r: 0.04, rz: -0.6 }); return k; }, 1.6, 0.5, 0] },
  { // ロボット
    body: () => kit().box(1.7, 1.35, 1.3, 0, 0.5, 0, '#fff', { r: 0.2 }).box(1.5, 1.05, 1.2, 0, 1.92, 0, '#fff', { r: 0.24 }), ax: [-0.6, 0.6], top: [0, 2.95],
    det: () => { const k = kit().box(0.12, 0.62, 0.95, 0.74, 2.12, 0, '#20242c', { r: 0.05 }).box(0.1, 0.6, 0.8, 0.84, 0.85, 0, '#ffe9c9', { r: 0.04 }); for (const s of [-1, 1]) k.sph(0.16, 0.82, 2.48, s * 0.24, '#7ff0ff').cyl(0.22, 0.22, 0.14, 0, 2.45, s * 0.66, '#ffd23f', { ax: 'z' }); k.box(0.08, 0.08, 0.45, 0.82, 2.22, 0, '#7ff0ff', { r: 0.03 }); [['#ff4a4a', -0.22], ['#ffd23f', 0], ['#5fd04a', 0.22]].forEach(([c, z]) => k.sph(0.09, 0.9, 1.15, z, c)); return k; },
    A: [() => pair((k, s) => k.sph(0.27, 0, 0, s * 0.8, '#59616f').cyl(0.15, 0.17, 0.9, 0.4, 0.05, s * 0.88, '#ff8a2a', { rz: -1.35 }).sph(0.26, 0.9, 0.16, s * 0.88, '#ffd23f')), 0, 1.45, 0],
    B: [() => pair((k, s) => k.cyl(0.24, 0.24, 0.85, -0.25, 0.1, s * 0.33, '#c3ccd6').cyl(0.03, 0.24, 0.3, -0.25, 0.66, s * 0.33, '#ff4a4a').cyl(0.22, 0.05, 0.4, -0.25, -0.5, s * 0.33, '#ffb52a')), -0.95, 1.3, 0] },
  { // ぞう
    body: () => kit().sph(0.95, -0.2, 1.25, 0, '#fff', { s: [1.4, 0.95, 0.95] }).sph(0.72, 1, 1.75, 0, '#fff'), ax: [-0.8, 0.65], top: [0.95, 2.42],
    det: () => { const k = eye(kit(), 1.45, 1.98, 0.4, 0.16); for (const s of [-1, 1]) k.cyl(0.02, 0.1, 0.45, 1.65, 1.35, s * 0.33, '#fff6e2', { rz: -1.9 }); return k.cyl(0.05, 0.05, 0.5, -1.55, 1.35, 0, '#59616f', { rz: 0.8 }); },
    A: [() => pair((k, s) => k.sph(0.62, 0, 0, s * 0.72, '#ff9fc0', { s: [0.85, 1, 0.22], ry: s * 0.5 })), 0.65, 1.8, 0],
    B: [() => { const k = kit(); for (let i = 0; i < 7; i++) { const a = i / 6 * 2.2; k.sph(0.24 - i * 0.012, Math.sin(a) * 0.5, -0.62 + Math.cos(a) * 0.62 + (i > 4 ? (i - 4) * 0.2 : 0), 0, i % 2 ? '#7fb6ef' : '#5a9be0'); } return k; }, 1.62, 1.65, 0] },
  { // ロケット
    body: () => kit().cyl(0.72, 0.8, 2.1, -0.2, 1.2, 0, '#fff', { ax: 'x', seg: 26 }).cyl(0.04, 0.72, 1.3, 1.5, 1.2, 0, '#fff', { ax: 'x', seg: 26 }), ax: [-0.85, 0.75], top: [-0.1, 1.95],
    det: () => { const k = kit(); for (const s of [-1, 1]) k.cyl(0.36, 0.36, 0.1, 0.1, 1.35, s * 0.72, '#ffd23f', { ax: 'z' }).cyl(0.26, 0.26, 0.14, 0.1, 1.35, s * 0.73, '#7fd4ff', { ax: 'z' }); return k.cyl(0.83, 0.83, 0.16, -1.2, 1.2, 0, '#59616f', { ax: 'x', seg: 26 }); },
    A: [() => pair((k, s) => k.box(0.8, 0.14, 0.95, 0, 0, s * 1.0, '#ff4a4a', { r: 0.06, ry: s * 0.5 })).box(0.75, 0.85, 0.14, -0.05, 0.6, 0, '#ff4a4a', { r: 0.06, rz: 0.45 }), -0.85, 1.2, 0],
    B: [() => kit().cyl(0.45, 0.62, 0.4, -0.1, 0, 0, '#59616f', { ax: 'x' }).cyl(0.42, 0.02, 1, -0.75, 0, 0, '#ff8a2a', { ax: 'x' }).cyl(0.26, 0.02, 0.75, -0.62, 0, 0.12, '#ffd23f', { ax: 'x' }), -1.35, 1.2, 0] },
];
export const TOPS = [
  () => { const k = kit().cyl(0.45, 0.4, 0.3, 0, 0.15, 0, '#ffd23f'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.cyl(0.01, 0.13, 0.32, Math.cos(a) * 0.38, 0.42, Math.sin(a) * 0.38, '#ffd23f', { seg: 5 }).sph(0.07, Math.cos(a) * 0.44, 0.16, Math.sin(a) * 0.44, ['#ff4a4a', '#38a8ff'][i % 2]); } return k; },
  () => kit().cyl(0.02, 0.4, 0.95, 0, 0.47, 0, '#ff7ab8').tor(0.33, 0.06, 0, 0.18, 0, '#ffffff', { rx: PI / 2 }).tor(0.2, 0.05, 0, 0.5, 0, '#ffd23f', { rx: PI / 2 }).sph(0.15, 0, 0.98, 0, '#ffffff'),
  () => { const k = kit().cyl(0.05, 0.05, 0.6, 0, 0.3, 0, '#3fae5a').sph(0.2, 0, 0.8, 0.06, '#ffd23f'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.sph(0.2, Math.cos(a) * 0.32, 0.8 + Math.sin(a) * 0.32, 0, '#ff7ab8', { s: [1, 1, 0.5] }); } return k; },
  () => kit().cyl(0.05, 0.05, 1.2, 0, 0.6, 0, '#dfe5ea').box(0.75, 0.5, 0.07, -0.38, 0.68, 0, '#ff4a4a', { r: 0.02 }).sph(0.12, -0.38, 0.93, 0.06, '#ffffff').sph(0.09, 0, 1.22, 0, '#ffd23f'),
  () => { const k = kit().cyl(0.05, 0.05, 0.35, 0, 0.17, 0, '#59616f'); for (let j = 0; j < 5; j++) { const a = PI / 2 + j * TAU / 5; k.cyl(0.01, 0.2, 0.48, Math.cos(a) * 0.25, 0.72 + Math.sin(a) * 0.25, 0, '#ffd23f', { rz: a - PI / 2, seg: 4 }); } return k.sph(0.22, 0, 0.72, 0, '#ffd23f', { s: [1, 1, 0.7] }); },
  () => { const k = kit(); k.geo(new THREE.SphereGeometry(0.42, 16, 8, 0, TAU, 0, PI / 2), 0, 0, 0, '#38a8ff'); return k.cyl(0.05, 0.05, 0.4, 0, 0.55, 0, '#59616f').box(1.3, 0.07, 0.2, 0, 0.72, 0, '#ff4a4a', { r: 0.03 }).box(0.2, 0.07, 1.3, 0, 0.72, 0, '#ffd23f', { r: 0.03 }).sph(0.09, 0, 0.8, 0, '#ffffff'); },
];

// ---- いろの つく からだ: こまかい めに わって、てんごとに いろを もたせる ----
function dense(g, max) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, pos = [], nor = [], idx = [], map = new Map();
  const vert = (k) => [P.getX(k), P.getY(k), P.getZ(k), N.getX(k), N.getY(k), N.getZ(k)], put = (v) => { const key = v.map((q, i) => Math.round(q * (i < 3 ? 500 : 20))).join(); let n = map.get(key); if (n === undefined) { n = pos.length / 3; map.set(key, n); pos.push(v[0], v[1], v[2]); nor.push(v[3], v[4], v[5]); } return n; };
  const st = []; for (let i = 0; i < I.length; i += 3) st.push([vert(I[i]), vert(I[i + 1]), vert(I[i + 2])]); const L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  while (st.length) { const [a, b, c] = st.pop(), ab = L(a, b), bc = L(b, c), ca = L(c, a), m = Math.max(ab, bc, ca); if (m <= max) { if (Math.min(ab, bc, ca) > 1e-4) idx.push(put(a), put(b), put(c)); continue; } const mid = (p, q) => { const r = p.map((x, i) => (x + q[i]) / 2), l = Math.hypot(r[3], r[4], r[5]) || 1; r[3] /= l; r[4] /= l; r[5] /= l; return r; }; if (m === ab) { const d = mid(a, b); st.push([a, d, c], [d, b, c]); } else if (m === bc) { const d = mid(b, c); st.push([a, b, d], [a, d, c]); } else { const d = mid(c, a); st.push([a, b, d], [d, b, c]); } }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(idx); o.computeBoundingBox(); o.computeBoundingSphere(); return o;
}
const bodyG = [], partG = {}, get = (key, fn) => partG[key] || (partG[key] = fn().g);
const bodyGeo = (t) => bodyG[t] || (bodyG[t] = dense(TOYS[t].body().g, 0.17));
export const verts = (t) => bodyGeo(t).attributes.position.count;
const mesh = (geo, parent, mat = plastic) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
function bodyMesh(rec, parent, mat) { const g = bodyGeo(rec.type).clone(), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const m = mesh(g, parent, mat); tint(m, rec.ix); m.userData.own = 1; return m; }
function tint(m, ix) { const c = m.geometry.attributes.color, A = c.array; for (let i = 0; i < c.count; i++) { const p = PAL[ix[i]] || PAL[WHITE]; A[i * 3] = p.r; A[i * 3 + 1] = p.g; A[i * 3 + 2] = p.b; } c.needsUpdate = true; }
const partsOf = (rec) => { const d = TOYS[rec.type]; return [
  { kind: 'w', geo: get('w' + rec.wc, () => wheel(HEX[rec.wc])), x: d.ax[0], y: 0.46, z: 0 }, { kind: 'w', geo: get('w' + rec.wc, () => wheel(HEX[rec.wc])), x: d.ax[1], y: 0.46, z: 0 },
  { kind: 'A', geo: get(rec.type + 'A', d.A[0]), x: d.A[1], y: d.A[2], z: d.A[3] }, { kind: 'B', geo: get(rec.type + 'B', d.B[0]), x: d.B[1], y: d.B[2], z: d.B[3], spin: d.B[4] === 'spin' }]; };
const topGeo = (i) => get('top' + i, TOPS[i]), detGeo = (t) => get(t + 'd', TOYS[t].det);
// できあがりの おもちゃ
function mkToy(rec, parent) {
  const g = node(parent), body = bodyMesh(rec, g); mesh(detGeo(rec.type), g); const wheels = [], spin = [];
  for (const p of partsOf(rec)) { const m = mesh(p.geo, g); m.position.set(p.x, p.y, p.z); if (p.kind === 'w') wheels.push(m); if (p.spin) spin.push(m); }
  if (rec.top >= 0) { const m = mesh(topGeo(rec.top), g), t = TOYS[rec.type].top; m.position.set(t[0], t[1], 0); }
  return { g, body, roll(d) { for (const w of wheels) w.rotation.z -= d / 0.46; for (const s of spin) s.rotation.x += d * 2; } };
}
const drop = (o, parent) => { if (!o) return; parent.remove(o.g || o); (o.body || o).geometry && (o.body || o).userData.own && (o.body || o).geometry.dispose(); };

// ---- まちに かざる もの（この ブラウザに おぼえる） ----
const KEY = 'iroiro-juuki-town', enc = (ix) => Array.from(ix, v => String(v)).join(''), dec = (s) => Uint8Array.from(s, c => +c);
const trimC = (c) => ({ s: c.s, f: c.f, d: c.d.slice(0, 150), p: c.p.slice(0, 60) });
// guest: なかまの まちで あそんで いる。じぶんの まちには うわがき しないで、いっしょに つくった ものを たす（key は ばめんごとの しるし。はやおくりで なんども たさない ように）
const readHome = () => { let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} d = d && typeof d === 'object' ? d : {};
  return { towers: (Array.isArray(d.towers) ? d.towers : []).filter(Number.isInteger).slice(-3), toys: (Array.isArray(d.toys) ? d.toys : []).filter(r => r && TOYS[r.type] && typeof r.ix === 'string' && r.ix.length === verts(r.type) && /^[0-7]+$/.test(r.ix) && r.wc >= 0 && r.wc < 7 && (r.top === -1 || TOPS[r.top])).slice(-5),
    cookies: (Array.isArray(d.cookies) ? d.cookies : []).filter(okC).slice(-4), trains: d.trains > 0 ? Math.min(99, Math.floor(d.trains)) : 0 }; };
export const home = (() => { const added = new Set();
  return { ...readHome(), guest: false, key: 0, cnt: 0, mine() { this.guest = false; Object.assign(this, readHome()); },
    addCookie(c) { this.cookies.push(trimC(c)); this.cookies = this.cookies.slice(-4); this.save('cookies', 4); }, addTrain() { this.trains++; this.save('trains'); },
    save(kind, max) {
      if (this.guest) { const id = `${this.key}:${++this.cnt}`; if (added.has(id)) return; added.add(id); const m = readHome(); if (kind === 'trains') m.trains++; else m[kind] = [...m[kind], this[kind][this[kind].length - 1]].slice(-max); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} return; }
      try { localStorage.setItem(KEY, JSON.stringify({ towers: this.towers, toys: this.toys, cookies: this.cookies, trains: this.trains })); } catch (e) {} },
    addTower(t) { this.towers.push(t); this.towers = this.towers.slice(-3); this.save('towers', 3); }, addToy(r) { this.toys.push({ type: r.type, ix: enc(r.ix), wc: r.wc, top: r.top }); this.toys = this.toys.slice(-5); this.save('toys', 5); } }; })();
const revive = (r) => ({ ...r, ix: dec(r.ix) });

export function toyScenes(K) {
  const { base, crowd, hop, P, at, follow, S, snd, puff, party, debris, later, win, scenes } = K;
  const ids = [], push = (sc) => { ids.push(scenes.length); scenes.push(sc); };
  const fresh = (type) => ({ type, ix: new Uint8Array(verts(type)).fill(WHITE), wc: Math.floor(random() * 7), top: -1 });
  let rec = fresh(0), H; H = bodyGeo(0).boundingBox; { const p = bodyGeo(0).attributes.position; for (let i = 0; i < p.count; i++) rec.ix[i] = p.getY(i) < 1.15 ? 0 : 2; } rec.wc = 2; rec.top = 0;
  const ghost = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.42, roughness: 0.6, depthWrite: false });
  K.keep.toy = { get: () => ({ type: rec.type, ix: enc(rec.ix), wc: rec.wc, top: rec.top }), set: (r) => { rec = revive(r); } };
  K.riders = (parent, n) => home.toys.slice(-n).map(r => mkToy(revive(r), parent)); K.dropToy = (t, parent) => parent && drop(t, parent); K.home = home;
  const factory = (g) => { const k = kit().box(30, 9, 0.5, 0, 0, -5.2, '#ffe3b3', { r: 0.1 }); for (let i = -4; i <= 4; i++) k.box(2, 2.4, 0.2, i * 3.4, 4.2, -4.9, '#ffffff', { r: 0.2 }).box(1.7, 2.1, 0.2, i * 3.4, 4.35, -4.84, '#a9e2ff', { r: 0.15 }); k.box(30, 0.5, 0.3, 0, 2.6, -4.85, '#ff9f5a', { r: 0.05 }).box(30, 1.2, 0.3, 0, 0, -4.85, '#7fcfd6', { r: 0.05 }); const m = k.mesh(g, matte); m.castShadow = false; return m; };

  // ================= たな: どれを つくる？ =================
  {
    const g = base('#ffe9c9', '#e9c99a', { bare: 1 }), sc = { g, cam: () => ({ x: 0, y: 3.35, z: 0, w: 14.6, h: 7.6 }), shot: [0, 3.2, 9] }; factory(g);
    const k = kit(); for (const y of [0.1, 3.4]) k.box(14.4, 0.28, 3, 0, y, -0.4, '#d98f4e', { r: 0.08 }).box(14.4, 0.12, 0.12, 0, y + 0.28, 1, '#ffd23f', { r: 0.04 }); for (const x of [-7.2, 7.2]) k.box(0.4, 6.9, 3, x, 0, -0.4, '#c0763a', { r: 0.1 }); k.mesh(g);
    const it = TOYS.map((_, i) => { const n = node(g, -5.2 + (i % 4) * 3.47, i < 4 ? 3.68 : 0.38, 0), r = { type: i, ix: new Uint8Array(verts(i)).fill(WHITE), wc: (i * 3) % 7, top: -1 }; { const p = bodyGeo(i).attributes.position, bb = bodyGeo(i).boundingBox; for (let v = 0; v < p.count; v++) r.ix[v] = (i + (p.getY(v) > (bb.min.y + bb.max.y) / 2 ? 2 : 0)) % 7; } const t = mkToy(r, n); n.scale.setScalar(0.78); return { n, t, i }; });
    let sel = -1, t = 0;
    sc.enter = () => { sel = -1; t = 0; for (const o of it) { o.n.position.set(-5.2 + (o.i % 4) * 3.47, o.i < 4 ? 3.68 : 0.38, 0); o.n.scale.setScalar(0.78); } };
    sc.down = () => { if (sel >= 0) return; const p = at(0.4), o = it.reduce((a, b) => (d => d(a) <= d(b) ? a : b)(q => Math.hypot(q.n.position.x - p.x, (q.n.position.y + 1.1 - p.y) * 1.1))); sel = o.i; rec = fresh(sel); if (!K.FAST) Sfx.chime(); win(sc, o.n.position.x, o.n.position.y + 2, 1.5, 1.7); };
    sc.step = (dt) => { const T = K.T; if (sel >= 0) t += dt; for (const o of it) { if (o.i === sel) { const q = span(t, 0, 0.6); o.n.position.x = lerp(-5.2 + (o.i % 4) * 3.47, 0, q); o.n.position.y = lerp(o.i < 4 ? 3.68 : 0.38, 2, q) + Math.abs(Math.sin(t * 7)) * 0.4; o.n.position.z = q * 3; o.n.scale.setScalar(0.78 + q * 0.75); o.n.rotation.y = -0.35 + q * Math.sin(t * 5) * 0.4; } else { o.n.position.z = 0; o.n.rotation.y = -0.35 + Math.sin(T * 1.6 + o.i) * 0.3; o.n.position.y = (o.i < 4 ? 3.68 : 0.38) + (Math.sin(T * 2 + o.i * 1.9) > 0.93 ? 0.15 : 0); o.t.roll(dt * 0.6); } } };
    sc.hint = (k) => { const i = Math.floor(K.T * 0.55) % 8; return [-5.2 + (i % 4) * 3.47, (i < 4 ? 4.6 : 1.3) - k * 0.2, 1]; }; sc.info = () => ({ sel, type: rec.type }); push(sc);
  }

  // ================= かた: タンクを おして いろを ながす → ふたを ひきあげる =================
  {
    renderer.localClippingEnabled = true;
    const g = base('#d8f0ff', '#d6c3a4', { bare: 1 }), sc = { g, cam: () => ({ x: 0, y: 3.55, z: 0, w: 10, h: 8.2 }), shot: [0, 3.2, 7.4] }; factory(g); const pegs = crowd(g, [[-4.6, -1.5], [4.7, -1.5], [5.4, -0.4]]);
    kit().box(6, 0.5, 3.2, 0, 0, 0, '#2fa6a0', { r: 0.14 }).box(5.6, 4.3, 0.4, 0, 0.45, -1.35, '#3cc4bd', { r: 0.16 }).box(5, 3.7, 0.12, 0, 0.7, -1.14, '#2b5f73', { r: 0.1 }).box(0.45, 4.3, 1.2, -2.75, 0.45, -0.9, '#2fa6a0', { r: 0.14 }).box(0.45, 4.3, 1.2, 2.75, 0.45, -0.9, '#2fa6a0', { r: 0.14 }).cyl(0.75, 0.28, 0.75, 0, 4.95, 0, '#ffd23f').cyl(0.24, 0.24, 0.5, 0, 4.4, 0, '#59616f').mesh(g);
    const tanks = [0, 1, 2, 3, 4, 5, 6].map(i => { const x = (i - 3) * 1.38, n = node(g, x, 5.75 + Math.abs(i - 3) * -0.04, 0.3); kit().cyl(0.56, 0.56, 1.15, 0, 0.75, 0, HEX[i], { seg: 26 }).sph(0.56, 0, 1.32, 0, HEX[i], { s: [1, 0.5, 1] }).cyl(0.6, 0.6, 0.14, 0, 0.2, 0, '#ffffff', { seg: 26 }).cyl(0.5, 0.18, 0.35, 0, 0, 0, '#c3ccd6').sph(0.13, -0.17, 0.95, 0.52, '#ffffff').sph(0.13, 0.17, 0.95, 0.52, '#ffffff').sph(0.07, -0.15, 0.95, 0.63, '#20242c').sph(0.07, 0.19, 0.95, 0.63, '#20242c').mesh(n); return { n, x, q: 0 }; });
    const lid = node(g, 0, 0.6, 1.25); kit().box(5.3, 3.9, 0.45, 0, 0, 0, '#ff9f5a', { r: 0.2 }).box(4.4, 3, 0.1, 0, 0.45, 0.22, '#ffb57e', { r: 0.1 }).cyl(0.17, 0.17, 2.6, 0, 1.5, 0.75, '#ff3b50', { ax: 'x' }).sph(0.3, -1.35, 1.5, 0.75, '#ff3b50').sph(0.3, 1.35, 1.5, 0.75, '#ff3b50').box(0.25, 0.25, 0.6, -0.9, 1.38, 0.45, '#59616f').box(0.25, 0.25, 0.6, 0.9, 1.38, 0.45, '#59616f').mesh(lid);
    const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1), fillM = plastic.clone(); fillM.clippingPlanes = [clip]; fillM.side = THREE.DoubleSide;
    const SC = 1.12, OY = 0.62; let n = null, body = null, gh = null, lv = 0, c = -1, minT = 0, st = 'fill', t = 0, ly = 0, grab = false, gy = 0, y0 = 0, lv0 = 0;
    const bb = () => bodyGeo(rec.type).boundingBox;
    sc.enter = () => { if (n) { if (body) body.geometry.dispose(); g.remove(n); } n = node(g, 0, OY, 0); n.scale.setScalar(SC); rec = K.thumbs ? rec : { ...fresh(rec.type) }; body = bodyMesh(rec, n, fillM); gh = mesh(bodyGeo(rec.type), n, ghost); gh.castShadow = gh.receiveShadow = false; lv = K.thumbs ? 0.7 : 0; c = -1; st = 'fill'; t = minT = 0; ly = 6.5; lid.rotation.set(0, 0, 0); };
    sc.down = () => { const p = at(0.8); if (st === 'fill') { const T0 = tanks.reduce((a, b) => Math.abs(a.x - p.x) < Math.abs(b.x - p.x) ? a : b); c = tanks.indexOf(T0); minT = 0.4; S.clunk(300 + c * 60); } else if (st === 'pull') { grab = true; gy = at(1.8).y; y0 = ly; } };
    sc.up = () => { grab = false; };
    sc.step = (dt) => {
      t += dt; minT -= dt; const T = K.T; if (st === 'fill' && P.on && c >= 0) { const p = at(0.8); if (p.y > 4.6) c = tanks.indexOf(tanks.reduce((a, b) => Math.abs(a.x - p.x) < Math.abs(b.x - p.x) ? a : b)); }
      const on = st === 'fill' && c >= 0 && (P.on || minT > 0), B = bb();
      tanks.forEach((o, i) => { o.q = lerp(o.q, on && i === c ? 1 : 0, Math.min(1, dt * 12)); const w = o.q * (0.12 + Math.sin(T * 26) * 0.04); o.n.scale.set(1 + w, 1 - w * 1.3, 1 + w); o.n.rotation.z = o.x ? -Math.sign(-o.x) * -0.0 + Math.sign(o.x) * o.q * 0.3 : 0; });
      if (on) { const o = tanks[c]; for (let i = 0; i < 2; i++) { const f = 0.42; debris(o.x * 0.94 + rand(-0.08, 0.08), 5.62, 0.3, -o.x * 0.94 / f * 0.95, 1.4, -0.4, rand(0.2, 0.32), PAL[c], 0, 0.36); debris(rand(-0.07, 0.07), 4.4, 0, 0, -4, 0, rand(0.18, 0.28), PAL[c], 0, 0.45); } snd('gl', 0.13, () => Sfx.tone(180 + lv * 420 + rand(-20, 20), 0.12, 'sine', 0.2, 0, 260 + lv * 420)); lv0 = lv; lv = Math.min(1, lv + dt * 0.21);
        const A = body.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const h = (A.getY(i) - B.min.y) / (B.max.y - B.min.y) + Math.sin(A.getX(i) * 3 + A.getZ(i) * 2) * 0.012; if (h >= lv0 - 0.02 && h <= lv + 0.05) rec.ix[i] = c; } tint(body, rec.ix); if (lv >= 1) { st = 'shut'; t = 0; c = -1; if (!K.FAST) Sfx.chime(); K.cheer(0.8); } }
      clip.constant = OY + SC * lerp(B.min.y - 0.01, B.max.y + 0.05, lv); if (st !== 'fill') clip.constant = 99; gh.visible = st === 'fill';
      if (st === 'fill') ly = 9; else if (st === 'shut') { ly = follow(ly, 0.6, 16, dt); if (ly < 0.62 && t < 5) { S.thud(0.5); K.shake(0.5); puff(-2.4, 1, 1.6, 6); puff(2.4, 1, 1.6, 6); t = 5; } if (t > 5) { K.shake(0.16); snd('st', 0.12, () => Sfx.noise(0.18, 0.2, 2800)); if (random() < 0.5) puff(rand(-2.4, 2.4), 4.6, 0.8, 1, { up: 3, c: PAL[WHITE] }); if (t > 6.1) { st = 'pull'; t = 0; } } }
      else if (st === 'pull') { const o = ly; ly = follow(ly, grab ? clamp(y0 + (at(1.8).y - gy) * 1.05, 0.6, 5) : 0.6 + Math.max(0, Math.sin(T * 6)) * 0.08, grab ? 14 : 7, dt); if (Math.abs(ly - o) > 0.02) snd('kk', 0.06, () => Sfx.tone(200 + ly * 90, 0.06, 'square', 0.07)); if (ly > 2.1) { st = 'out'; t = 0; grab = false; S.clunk(500); K.shake(0.7); K.zoom(1); puff(0, 2.4, 1.6, 20, { v: 4, up: 3, r: 1.6, c: PAL[WHITE] }); win(sc, 0, 4, 1.5, 2.8); } }
      else if (st === 'out') { ly += dt * 16; lid.rotation.z += dt * 2; }
      lid.visible = st !== 'fill' && ly < 13; lid.position.y = ly; const hop1 = st === 'out' ? Math.abs(Math.sin(t * 5)) * 0.5 * Math.max(0.2, 1 - t * 0.4) : 0; n.position.y = OY + hop1; n.position.z = st === 'out' ? span(t, 0, 0.5) * 1.8 : 0; n.rotation.y = st === 'out' ? smooth(clamp(t / 1.3, 0, 1)) * TAU : 0; const q = st === 'out' ? Math.sin(t * 16) * Math.max(0, 1 - t) * 0.14 : 0; n.scale.set(SC * (1 - q), SC * (1 + q), SC * (1 - q)); hop(pegs);
    };
    sc.hint = (k) => st === 'fill' ? [tanks[Math.floor(K.T * 0.55) % 7].x, 6.4 - Math.min(k * 3, 1) * 0.3, 1] : st === 'pull' && [0, 2.1 + k * 2.6, 2]; sc.info = () => ({ st, lv, ly, type: rec.type }); push(sc);
  }

  // ================= スプレー: ゆびで いろを ふきつける =================
  {
    const g = base('#e6dcff', '#cdbfe6', { bare: 1 }), sc = { g, cam: () => ({ x: 0, y: 2.45, z: 0, w: 10.4, h: 7 }), shot: [0, 2, 6.2] }; factory(g); const pegs = crowd(g, [[-4.9, -2], [4.9, -2]]);
    kit().cyl(2.5, 2.7, 0.5, 0, 0.25, 0, '#8f70ee', { seg: 40 }).cyl(2.35, 2.35, 0.56, 0, 0.29, 0, '#fff3dc', { seg: 40 }).mesh(g);
    const pots = [0, 1, 2, 3, 4, 5, 6, 8].map((c, i) => { const n = node(g, (i - 3.5) * 1.24, 0, 3), k = kit().cyl(0.48, 0.4, 0.75, 0, 0.38, 0, '#f4f7fa').cyl(0.42, 0.42, 0.1, 0, 0.74, 0, c < 7 ? HEX[c] : '#ffffff').tor(0.47, 0.06, 0, 0.74, 0, '#c3ccd6', { rx: PI / 2 }); if (c < 7) k.box(0.62, 0.36, 0.1, 0, 0.2, 0.4, HEX[c], { r: 0.05 }); else for (let j = 0; j < 7; j++) k.sph(0.15, j < 6 ? Math.cos(j / 6 * TAU) * 0.27 : 0, 0.79, j < 6 ? Math.sin(j / 6 * TAU) * 0.27 : 0, HEX[j]).box(0.09, 0.4, 0.1, (j - 3) * 0.09, 0.18, 0.4, HEX[j], { r: 0.02 }); k.mesh(n); return { n, c }; });
    const gun = node(g), tipM = new THREE.MeshStandardMaterial({ roughness: 0.3 }); kit().box(0.36, 0.95, 0.4, 0.25, -1.05, 0.2, '#33373f', { r: 0.12, rz: 0.25 }).box(1.05, 0.42, 0.42, 0.3, -0.35, 0.2, '#ff8a2a', { r: 0.14, rz: -0.5 }).cyl(0.1, 0.15, 0.35, -0.24, 0.12, 0.1, '#dfe5ea', { rz: 0.9 }).mesh(gun); const can = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 12), tipM); can.position.set(0.55, 0.35, 0.25); can.castShadow = true; gun.add(can);
    let n = null, body = null, col = 0, hit = null, cnt = 0, rot = -0.4, ok = 0, spray = false; const SC = 1.28, inv = new THREE.Matrix4(), o = V3(), d = V3(), pp = V3();
    sc.enter = () => { if (n) { body.geometry.dispose(); g.remove(n); } n = node(g, 0, 0.5, 0); n.scale.setScalar(SC); if (!K.thumbs) rec.top = -1; body = bodyMesh(rec, n); mesh(detGeo(rec.type), n); hit = new Uint8Array(rec.ix.length); cnt = 0; ok = 0; rot = -0.4; col = Math.floor(rand(0, 7)); spray = false; gun.position.set(2.6, 2.6, 2.6); };
    const potAt = () => { const p = at(3.1); return p.y < 1.05 ? pots.reduce((a, b) => Math.abs(a.n.position.x - p.x) < Math.abs(b.n.position.x - p.x) ? a : b) : null; };
    sc.down = () => { const q = potAt(); if (q) { col = q.c; q.hop = 1; spray = false; if (!K.FAST) Sfx.tone([523, 587, 659, 698, 784, 880, 988, 0, 1047][col], 0.25, 'triangle', 0.2); party(q.n.position.x, 1.2, 3.2, 6); } else spray = true; }; sc.up = () => { spray = false; };
    sc.step = (dt) => {
      const T = K.T; rot += dt * (sc.done ? 4 : P.on && spray ? 0.55 : 0.9); n.rotation.y = rot; n.position.y = 0.5 + (sc.done ? Math.abs(Math.sin(T * 8)) * 0.35 : 0); const c = col === 8 ? Math.floor(T * 4) % 7 : col; tipM.color.copy(PAL[c]);
      if (P.on) { const p = at(2.6); gun.position.x = follow(gun.position.x, p.x + 1.15, 40, dt); gun.position.y = follow(gun.position.y, Math.max(1.3, p.y - 0.75), 40, dt); gun.position.z = 2.6; }
      if (P.on && spray && !sc.done) {
        const w = at(1.2); for (let i = 0; i < 2; i++) debris(gun.position.x - 0.35, gun.position.y + 0.25, 2.3, (w.x - gun.position.x + 0.35) * 4 + rand(-1, 1), (w.y - gun.position.y) * 4 + rand(-0.2, 1.6), -7, rand(0.07, 0.17), PAL[c]); snd('ss', 0.1, () => Sfx.noise(0.14, 0.17, 5200, 0, 'highpass'));
        n.updateWorldMatrix(true, false); inv.copy(n.matrixWorld).invert(); if (P.r) { o.copy(at(20)).applyMatrix4(inv); d.copy(at(0)).applyMatrix4(inv).sub(o).normalize(); } else { o.copy(camera.position).applyMatrix4(inv); d.set(P.x / innerWidth * 2 - 1, 1 - P.y / innerHeight * 2, 0.5).unproject(camera).applyMatrix4(inv).sub(o).normalize(); }
        const A = body.geometry.attributes.position.array, N = body.geometry.attributes.normal.array, Q = body.geometry.attributes.color, R = 0.46 * 0.46; let ch = 0; for (let i = 0; i < hit.length; i++) { const j = i * 3; if (N[j] * d.x + N[j + 1] * d.y + N[j + 2] * d.z > 0.12) continue; pp.set(A[j] - o.x, A[j + 1] - o.y, A[j + 2] - o.z); const u = pp.dot(d); if (pp.lengthSq() - u * u > R) continue; if (rec.ix[i] !== c || !hit[i]) { rec.ix[i] = c; const q = PAL[c]; Q.array[j] = q.r; Q.array[j + 1] = q.g; Q.array[j + 2] = q.b; ch = 1; if (!hit[i]) { hit[i] = 1; cnt++; } } } if (ch) Q.needsUpdate = true;
      }
      if (!sc.done && cnt > hit.length * 0.62) { ok += dt; if (ok > (P.on ? 5 : 1.3)) win(sc, 0, 4.4, 1.5, 2.6); }
      for (const q of pots) { q.hop = Math.max(0, (q.hop || 0) - dt * 2); q.n.position.y = Math.sin(q.hop * PI) * 0.5 + (q.c === col ? 0.12 + Math.sin(T * 5) * 0.05 : 0); q.n.scale.setScalar(q.c === col ? 1.18 : 1); } hop(pegs);
    };
    sc.hint = (k) => [Math.sin(k * TAU) * 1.5, 1.9 + Math.sin(k * TAU * 2) * 0.6, 1.2]; sc.info = () => ({ cov: cnt / hit.length, col }); push(sc);
  }

  // ================= くみたて: ぶひんを はめる → てっぺんの かざりを えらぶ =================
  {
    const g = base('#fff0b8', '#e2c48f', { bare: 1 }), sc = { g, cam: () => ({ x: 0.9, y: 2.85, z: 0, w: 12.6, h: 7.4 }), shot: [-1.2, 2, 7] }; factory(g); const pegs = crowd(g, [[-5, -1.8], [-4.4, -3]]);
    kit().box(5.6, 0.6, 3.2, -1.4, 0, 0, '#ff9f5a', { r: 0.16 }).box(5.2, 0.1, 2.9, -1.4, 0.55, 0, '#fff3dc', { r: 0.04 }).box(4.7, 5.7, 0.3, 4.45, 0, -0.9, '#7fcfd6', { r: 0.16 }).box(4.5, 0.2, 1.6, 4.45, 0.35, -0.1, '#ffffff', { r: 0.06 }).box(4.5, 0.2, 1.6, 4.45, 2.95, -0.1, '#ffffff', { r: 0.06 }).mesh(g);
    const SC = 1.2, OX = -1.4, OY = 0.66; let n = null, body = null, it = [], slots = [], held = null, mode = 0, t = 0;
    const mkIt = (geo, x, y, o) => { const m = mesh(geo, g), b = geo.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y, s = Math.min(SC, 1.95 / w, 2 / h); const q = { m, hx: x - (b.max.x + b.min.x) / 2 * s, hy: y - b.min.y * s, s, cy: (b.max.y + b.min.y) / 2, cx: (b.max.x + b.min.x) / 2, st: 'h', k: 0, ...o }; q.x = q.hx; q.y = q.hy; q.z = 0.3; it.push(q); return q; };
    const slot = (p) => { const m = mesh(p.geo, n, ghost); m.castShadow = m.receiveShadow = false; m.position.set(p.x, p.y, p.z); const q = { ...p, m, free: true }; slots.push(q); return q; };
    const tops = () => { mode = 1; t = 0; const tp = TOYS[rec.type].top; for (let i = 0; i < 6; i++) { const q = mkIt(topGeo(i), 3.05 + (i % 3) * 1.42, i < 3 ? 3.15 : 0.55, { kind: 'T', i }); q.s = Math.min(q.s, 1.05); q.pop = -i * 0.08; } slots.push({ kind: 'T', x: tp[0], y: tp[1], z: 0, free: true }); };
    sc.enter = () => { if (n) { body.geometry.dispose(); g.remove(n); } for (const q of it) g.remove(q.m); it = []; slots = []; held = null; mode = 0; t = 0; n = node(g, OX, OY, 0); n.scale.setScalar(SC); if (!K.thumbs) rec.top = -1; body = bodyMesh(rec, n); mesh(detGeo(rec.type), n); const PS = partsOf(rec); PS.forEach((p) => slot(p)); [0, 2, 3, 1].forEach((i, k) => mkIt(PS[i].geo, 3.4 + (k % 2) * 2.15, k < 2 ? 3.15 : 0.55, { kind: PS[i].kind, spin: PS[i].spin })); };
    const near = (q) => { const p = V3(q.x + q.cx * q.s, q.y + q.cy * q.s, 0); let best = null, bd = 9; for (const s of slots) if (s.free && s.kind === q.kind) { const D = Math.hypot(OX + (s.x + q.cx) * SC - p.x, OY + (s.y + q.cy) * SC - p.y); if (D < bd) { bd = D; best = s; } } return [best, bd]; };
    sc.down = () => { if (sc.done) return; const p = at(1); let b = null, bd = 1.5; for (const q of it) if (q.st === 'h') { const D = Math.hypot(q.x + q.cx * q.s - p.x, q.y + q.cy * q.s - p.y); if (D < bd) { bd = D; b = q; } } if (b) { held = b; b.st = 'd'; b.k = 0; if (!K.FAST) Sfx.pop(); } };
    sc.up = () => { if (held) { const [s, D] = near(held); if (s && D < 1.7) snap(held, s); else held.st = 'b'; held = null; } };
    function snap(q, s) { q.st = 's'; q.k = 0; q.fx = q.x; q.fy = q.y; q.fz = q.z; q.fs = q.m.scale.x; q.slot = s; s.free = false; if (held === q) held = null; }
    sc.step = (dt) => {
      const T = K.T; t += dt; if (held && P.on) { const p = at(1.4); held.k = Math.min(1, held.k + dt * 6); held.s1 = lerp(held.s, SC, held.k); held.x = follow(held.x, p.x - held.cx * held.s1, 40, dt); held.y = follow(held.y, p.y + 0.25 - held.cy * held.s1, 40, dt); held.z = lerp(held.z, 1.4, held.k); const [s, D] = near(held); if (s && D < 0.62 && held.k >= 1) snap(held, s); }
      for (const q of it) {
        if (q.st === 'b') { q.x = follow(q.x, q.hx, 26, dt); q.y = follow(q.y, q.hy, 26, dt); q.z = lerp(q.z, 0.3, Math.min(1, dt * 10)); if (Math.hypot(q.x - q.hx, q.y - q.hy) < 0.05) { q.st = 'h'; q.x = q.hx; q.y = q.hy; q.z = 0.3; } }
        if (q.st === 's') { q.k = Math.min(1, q.k + dt * 7); const s = q.slot, X = OX + s.x * SC, Y = OY + s.y * SC; q.x = lerp(q.fx, X, q.k); q.y = lerp(q.fy, Y, q.k); q.z = lerp(q.fz, s.z * SC, q.k); if (q.k >= 1) { q.st = 'x'; if (s.m) n.remove(s.m); g.remove(q.m); n.add(q.m); q.m.position.set(s.x, s.y, s.z); q.m.scale.setScalar(1); q.sq = 1; S.clunk(q.kind === 'T' ? 700 : 340); if (!K.FAST) Sfx.tone(q.kind === 'T' ? 1047 : 523 + slots.filter(v => !v.free).length * 90, 0.35, 'triangle', 0.22, 0.05); K.shake(0.3); party(X, Y + 0.4, 1.6, 16); K.cheer(0.7);
          if (mode === 0 && slots.every(v => !v.free)) later(0.6, tops); if (q.kind === 'T') { rec.top = q.i; if (!K.thumbs) home.addToy(rec); for (const v of it) if (v.st !== 'x') { v.st = 'o'; } win(sc, OX, 4.4, 1.5, 2.8); } } }
        if (q.st === 'o') { q.y -= dt * 9; }
        if (q.st !== 'x') { let s = q.st === 'd' ? q.s1 : q.st === 's' ? lerp(q.fs, SC, q.k) : q.s; if (q.pop !== undefined && q.pop < 1) { q.pop += dt * 3; s *= Math.max(0.01, smooth(clamp(q.pop, 0, 1)) * (1 + Math.sin(clamp(q.pop, 0, 1) * PI) * 0.3)); } q.m.scale.setScalar(s); q.m.position.set(q.x, q.y + (q.st === 'h' ? Math.max(0, Math.sin(T * 3 - q.hx - q.hy)) * 0.1 : 0), q.z); q.m.rotation.z = q.st === 'd' ? Math.sin(T * 9) * 0.05 : 0; if (q.spin && q.st !== 's') q.m.rotation.y = 0.9; else q.m.rotation.y = 0; }
        else if (q.spin) q.m.rotation.x += dt * 5;
      }
      ghost.opacity = 0.34 + Math.sin(T * 5) * 0.16; const e = sc.done ? 1 : 0; n.position.y = OY + e * Math.abs(Math.sin(T * 7)) * 0.45; n.rotation.y = e ? Math.sin(T * 4) * 0.35 : 0; const sq = it.reduce((a, q) => { if (q.sq) q.sq = Math.max(0, q.sq - dt * 2); return Math.max(a, q.sq || 0); }, 0), w = Math.sin(sq * PI * 3) * sq * 0.07; n.scale.set(SC * (1 + w), SC * (1 - w), SC * (1 + w)); hop(pegs);
    };
    sc.hint = (k) => { const q = it.find(v => v.st === 'h'), s = q && near(q)[0]; return s && [lerp(q.x + q.cx * q.s, OX + (s.x + q.cx) * SC, k), lerp(q.y + q.cy * q.s, OY + (s.y + q.cy) * SC, k), 1.4]; };
    sc.info = () => ({ mode, left: slots.filter(s => s.free).length, held: held && held.kind, items: it.filter(q => q.st === 'h').map(q => [+(q.x + q.cx * q.s).toFixed(2), +(q.y + q.cy * q.s).toFixed(2), +(OX + ((near(q)[0] || {}).x + q.cx) * SC).toFixed(2), +(OY + ((near(q)[0] || {}).y + q.cy) * SC).toFixed(2)]) }); push(sc);
  }

  // ================= はしれ: うしろに ひいて、はなすと びゅーん =================
  {
    const E = [14, 29, 48], g = base('#bfeaff', '#a5dc7a', { x0: -10, x1: 60 }), sc = { g, shot: [0.4, 1.8, 6.4] }; let x = 0, v = 0, y = 0, vy = 0, seg = 0, pull = 0, st = 'idle', gx = 0, t = 0, toy = null, fans = [], key = 0, air = false, slowT = 0;
    sc.cam = () => ({ x: (st === 'run' ? x + 1.6 : x + 2.2) + (seg === 0 && st !== 'run' ? 0 : 0), y: 2.35 + y * 0.4, z: 0, w: 12, h: 6.4 });
    { const k = kit().box(76, 0.12, 3.6, 24, -0.04, 0, '#ff9f5a', { r: 0.03 }).box(76, 0.3, 0.25, 24, 0, 1.9, '#ffffff', { r: 0.06 }).box(76, 0.3, 0.25, 24, 0, -1.9, '#ffffff', { r: 0.06 }); for (let i = -4; i < 30; i++) k.box(0.9, 0.04, 0.2, i * 2 + 0.5, 0.07, 0, '#ffe08a', { r: 0.01 }); k.mesh(g); }
    const R0 = 34, R1 = 37.4, RH = 1.7, Hy = (X) => X > R0 && X < R1 ? (X - R0) / (R1 - R0) * RH : 0;
    kit().box(3.85, 0.2, 2.9, (R0 + R1) / 2, RH / 2 - 0.12, 0, '#38a8ff', { r: 0.06, rz: Math.atan2(RH, R1 - R0), mid: 1 }).box(0.3, RH - 0.2, 2.7, R1 - 0.2, 0, 0, '#2f6fd0', { r: 0.06 }).box(0.25, RH / 2 - 0.1, 2.7, (R0 + R1) / 2, 0, 0, '#2f6fd0', { r: 0.06 }).mesh(g);
    { const k = kit(); for (let i = 0; i < 18; i++) k.geo(new THREE.TorusGeometry(2.2, 0.2, 8, 5, TAU / 18 + 0.02), 40.2, 3.2, 0, HEX[i % 7], { ry: PI / 2, rx: 0 }); const m = kit(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; m.sph(0.34, 40.2, 3.1 + Math.sin(a) * 2.3, Math.cos(a) * 2.3, HEX[i % 7]); } m.mesh(g); }
    { const k = kit(); for (const s of [-1, 1]) k.box(0.5, 4.8, 0.5, 46, 0, s * 2.2, '#ffffff', { r: 0.1 }); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) k.box(0.5, 0.5, 0.5, 46, 4.6 + j * 0.5, -2.25 + i * 0.5, (i + j) % 2 ? '#33373f' : '#ffffff', { r: 0.03 }); k.mesh(g); }
    const pegs = crowd(g, [[-2, -3], [4, -3], [9, -3.2], [20, -3], [33, -3.2], [42, -3.2], [48, -3], [50, -3.4]]);
    const boxG = HEX.slice(0, 7).map((c, i) => { const k = kit().box(0.95, 0.95, 0.95, 0, 0, 0, c, { r: 0.14, mid: 1 }); k.sph(0.24, 0, 0, 0.42, '#ffffff', { s: [1, 1, 0.4] }); return k.g; }), pinG = kit().cyl(0.3, 0.36, 0.9, 0, -0.35, 0, '#ffffff').sph(0.42, 0, -0.1, 0, '#ffffff').cyl(0.17, 0.3, 0.6, 0, 0.35, 0, '#ffffff').cyl(0.215, 0.235, 0.14, 0, 0.42, 0, '#ff4a4a').sph(0.27, 0, 0.75, 0, '#ffffff').g;
    const things = []; { let i = 0; for (let r = 0; r < 4; r++) for (let q = 0; q < 4 - r; q++) for (const z of r < 2 ? [-0.5, 0.5] : [0]) things.push({ m: mesh(boxG[i++ % 7], g), x0: 9.3, y0: 0.52 + r * 0.96, z0: (q - (3 - r) / 2) * 0.96 * 0.9 + 0, dx: z, h: 0.5, s: 0 }); for (let r = 0; r < 4; r++) for (let q = 0; q <= r; q++) things.push({ m: mesh(pinG, g), x0: 23 + r * 0.85, y0: 0.82, z0: (q - r / 2) * 0.95, dx: 0, h: 0.8, s: 1 }); }
    sc.enter = () => { if (toy) { drop(toy, g); } for (const f of fans) drop(f, g); toy = mkToy(rec, g); key = 0; if (!toy.key) { const m = kit().cyl(0.07, 0.07, 0.5, 0, 0, 0.2, '#dfe5ea', { ax: 'z' }).tor(0.2, 0.08, -0.2, 0, 0.5, '#ffd23f').tor(0.2, 0.08, 0.2, 0, 0.5, '#ffd23f').mesh(toy.g); m.position.set(-0.1, 1.15, 0.72); toy.key = m; } fans = (K.thumbs ? [] : home.toys.slice(0, -1).slice(-3)).map((r, i) => { const f = mkToy(revive(r), g); f.g.position.set(43.5 + i * 3.4, 0, -4.2); f.g.scale.setScalar(0.9); f.g.rotation.y = -0.6; return f; });
      x = v = y = vy = seg = pull = t = 0; st = 'idle'; air = false; for (const o of things) { o.fl = 0; o.x = o.x0 + o.dx; o.y = o.y0; o.z = o.z0; o.a = o.b = 0; o.m.visible = true; } };
    sc.down = () => { if (st === 'idle' && !sc.done) { st = 'pull'; gx = at(0.8).x; pull = 0; } else if (st === 'run') { S.horn(); vy = air || Hy(x) ? vy : 3.2; if (!air && !Hy(x)) air = true; } };
    sc.up = () => { if (st === 'pull') { if (pull > 0.35) { st = 'run'; v = 7 + pull * 3; key = pull; K.shake(0.4); K.zoom(0.6); puff(x - pull - 1.6, 0.4, 0.8, 12, { v: 2.5, r: 1.2 }); x -= pull; if (!K.FAST) { Sfx.tone(300, 0.5, 'sawtooth', 0.12, 0, 1100); Sfx.noise(0.5, 0.3, 1800); } } else { st = 'idle'; vy = 3; air = true; } pull = 0; } };
    sc.step = (dt) => {
      const T = K.T; t += dt; const ox = x; if (st === 'pull') { const o = pull; pull = follow(pull, clamp(gx - at(0.8).x, 0, 2.6), 9, dt); if (Math.floor(o * 7) !== Math.floor(pull * 7)) { snd('zz', 0.03, () => Sfx.tone(260 + pull * 190, 0.05, 'square', 0.09)); } toy.key.rotation.z += (pull - o) * 5; toy.roll(-(pull - o)); if (pull > 2.3) K.shake(0.1); }
      if (st === 'run') { const left = E[seg] - x; v = Math.min(v + 2 * dt, Math.sqrt(Math.max(0.2, 2 * 9 * left)), 15); x += v * dt; toy.roll(v * dt); toy.key.rotation.z -= dt * 22; S.motor(1.6 + v * 0.06); if (random() < v * dt * 1.5) puff(x - 1.6, 0.3, rand(-0.5, 0.8), 1, { r: 0.8 }); if (left < 0.06) { x = E[seg]; v = 0; if (seg < 2) { seg++; st = 'idle'; K.cheer(1.2); } else { st = 'end'; win(sc, x, 3.6, 1, 4); } } }
      const h = Hy(x), h0 = Hy(ox); if (!air) { y = h; if (ox < R1 && x >= R1) { air = true; y = RH; vy = 4.6 + v * 0.08; K.cheer(2); slowT = 0.5; K.slow(0.45); later(0.75, () => K.slow(1)); if (!K.FAST) Sfx.tone(500, 0.8, 'sine', 0.2, 0, 1300); party(40.2, 3.4, 0.5, 60); } } else { vy -= 13 * dt; y += vy * dt; if (y <= h) { if (vy < -3) { S.thud(0.4); K.shake(0.5); puff(x, 0.2, 1, 10, { v: 2.5 }); } y = h; vy = 0; air = false; } }
      for (const o of things) { if (!o.fl && st === 'run' && x + 1.55 > o.x && y < o.y + 0.6) { if (!things.some(q => q.fl && q.s === o.s)) { K.shake(0.9); K.zoom(1); K.slow(0.4); later(0.3, () => K.slow(1)); K.cheer(2); if (!K.FAST) { Sfx.noise(0.6, 0.6, 900); if (o.s) Sfx.chime(); } party(o.x, 2, 1, 40); S.yay(); } o.fl = 1; o.vx = v * rand(0.35, 1.05); o.vy = rand(3, 8.5); o.vz = rand(-3.4, 3.4) + o.z * 1.5; o.wa = rand(-9, 9); o.wb = rand(-9, 9); }
        if (o.fl) { o.vy -= 16 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.a += o.wa * dt; o.b += o.wb * dt; if (o.y < o.h * 0.85 && o.vy < 0) { if (o.vy < -4) snd('kt', 0.05, () => Sfx.tone(rand(500, 900), 0.08, 'triangle', 0.14)); o.y = o.h * 0.85; o.vy *= -0.42; o.vx *= 0.66; o.vz *= 0.66; o.wa *= 0.55; o.wb *= 0.55; } } o.m.position.set(o.x, o.y, o.z); o.m.rotation.set(o.b, 0, o.a); }
      const fr = st === 'pull' ? pull : 0, tilt = air ? clamp(vy * 0.06, -0.3, 0.45) : h > 0 ? Math.atan2(RH, R1 - R0) : 0; toy.g.position.set(x - fr + (fr > 2.2 ? Math.sin(T * 60) * 0.03 : 0), y + 0.08 + (st === 'end' ? Math.abs(Math.sin(T * 7)) * 0.7 : 0), 0); toy.g.rotation.z = lerp(toy.g.rotation.z, tilt, Math.min(1, dt * 12)); toy.g.rotation.y = st === 'end' ? smooth(clamp((t % 2.4) / 1.2, 0, 1)) * TAU : 0; toy.g.scale.set(1 - fr * 0.045, 1 + fr * 0.03, 1); fans.forEach((f, i) => { f.g.position.y = Math.abs(Math.sin(T * (st === 'end' ? 8 : 3) + i)) * (st === 'end' ? 0.8 : 0.15); }); hop(pegs);
    };
    sc.hint = (k) => st === 'idle' && [x + 0.6 - k * 2.4, 1.2, 1.2]; sc.info = () => ({ x, v, y, seg, st, pull, type: rec.type }); push(sc);
  }

  return ids;
}

// ================= まち: どこに いく？ =================
export function townScene(K) {
  const { base, crowd, hop, P, at, S, puff, party, later, scenes } = K, BX = [-9.3, -4.3, 4.3, 9.3]; let pickI = -1, t = 0, tw = [], ty = [], ck = [], train = null, trX = -30, trB = 0;
  const g = base('#a8e2ff', '#9bd96f', { x0: -17, x1: 17 }), sc = { g, shot: [0, 2.6, 13] };
  sc.cam = () => pickI < 0 ? { x: 0, y: 2.9, z: 0, w: 24.4, h: 9 } : { x: BX[pickI], y: 2.4, z: -1, w: 6.4, h: 4.6 };
  kit().box(80, 0.1, 2.2, 0, -0.02, 3.1, '#525a68', { r: 0.02 }).box(80, 0.14, 0.2, 0, -0.02, 1.9, '#fff3dc', { r: 0.04 }).box(80, 0.14, 0.2, 0, -0.02, 4.3, '#fff3dc', { r: 0.04 }).box(80, 0.08, 2, 0, -0.02, 6, '#c9ad84', { r: 0.02 }).box(80, 0.12, 0.12, 0, 0.12, 5.55, '#c3ccd6', { r: 0.03 }).box(80, 0.12, 0.12, 0, 0.12, 6.45, '#c3ccd6', { r: 0.03 }).mesh(g);
  { const k = kit(); for (let i = -18; i < 19; i++) k.box(0.9, 0.03, 0.14, i * 2, 0.08, 3.1, '#ffffff', { r: 0.01 }); for (let i = -40; i < 41; i++) k.box(0.3, 0.1, 1.5, i * 0.9, 0.05, 6, '#a0693a', { r: 0.02 }); k.cyl(1.7, 1.8, 0.2, 0, 0.1, -0.2, '#fff3dc', { seg: 40, s: [1.35, 1, 1] }); k.mesh(g); }
  const site = BX.map(x => { const n = node(g, x, 0, -1.4); return n; });
  // 0 いしの こうじ
  { const A = site[0], k = kit(); for (const [x, y, z, w, h, c] of [[-0.3, 0, -1, 4.2, 1.5, '#b9866a'], [-0.4, 1.4, -1.1, 3.3, 1.3, '#a9a49c'], [-0.5, 2.6, -1.2, 2.4, 1.2, '#c79a62'], [-0.5, 3.7, -1.2, 1.8, 0.5, '#76c950']]) k.box(w, h, 2.2, x, y, z, c, { r: 0.3 }); for (let i = 0; i < 7; i++) k.sph(0.32, 0.5 + (i % 4) * 0.42, 0.25 + (i > 3 ? 0.42 : 0), 1.1 + (i % 2) * 0.2, ['#a9a49c', '#8f8a86', '#c2a884'][i % 3]); k.mesh(A); }
  const dg = mkDigger(); dg.g.scale.setScalar(0.62); dg.g.position.set(-0.7, 0, 1.4); site[0].add(dg.g); const du = mkDump('#ff4a4a', '#c9302c'); du.g.scale.setScalar(0.48); du.g.position.set(1.6, 0, 1.6); site[0].add(du.g);
  // 1 トンネルと はし
  { const k = kit().sph(2.3, 0, 0.6, -1.2, '#64c07a', { s: [1, 1.25, 0.7] }).sph(1.4, 1.2, 0.4, -0.9, '#7ed068', { s: [1, 1.2, 0.8] }).cyl(1.15, 1.15, 0.5, -0.2, 1.35, 0.35, '#c3ccd6', { ax: 'z', seg: 30 }).cyl(0.9, 0.9, 0.6, -0.2, 1.35, 0.36, '#33302e', { ax: 'z', seg: 30 }).box(2.3, 1.3, 0.5, -0.2, 0, 0.35, '#c3ccd6', { r: 0.05 }).box(1.8, 1.3, 0.6, -0.2, 0, 0.36, '#33302e', { r: 0.02 }); for (const x of [-1.9, 1.7]) k.box(0.5, 0.9, 0.6, x, 0, 1.6, '#dfe2e4', { r: 0.08 }); k.box(4.4, 0.18, 1, -0.1, 0.9, 1.6, '#ffe0a0', { r: 0.05 }); for (const s of [1.12, 2.08]) { k.box(4.4, 0.13, 0.12, -0.1, 1.65, s, '#ff5a4a', { r: 0.03 }); for (let i = 0; i < 6; i++) k.box(0.12, 0.7, 0.1, -2.2 + i * 0.84, 1, s, '#ff5a4a', { r: 0.03 }); } k.mesh(site[1]); } const drill = node(site[1], -0.2, 1.35, 0.75); { const k = kit().cyl(0.72, 0.8, 0.3, 0, 0, 0, '#c3ccd6', { ax: 'z', seg: 28 }).cyl(0.06, 0.3, 0.4, 0, 0, 0.3, '#ff4a4a', { ax: 'z' }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.cyl(0.01, 0.12, 0.3, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.25, '#ffd23f', { ax: 'z', seg: 5 }); } k.mesh(drill); }
  // 2 おもちゃこうじょう
  { const k = kit().box(4.5, 2.6, 2.6, 0, 0, -0.4, '#ff9fc0', { r: 0.16 }).box(4.7, 0.3, 2.8, 0, 0, -0.4, '#ffffff', { r: 0.08 }).box(1.4, 1.7, 0.2, 0, 0, 0.9, '#8f70ee', { r: 0.1 }).box(1.15, 1.5, 0.2, 0, 0, 0.95, '#ffe08a', { r: 0.08 }); for (const s of [-1, 1]) k.box(1, 1, 0.16, s * 1.5, 0.9, 0.9, '#ffffff', { r: 0.1 }).box(0.8, 0.8, 0.16, s * 1.5, 1, 0.94, '#8fdcff', { r: 0.08 }); for (let i = 0; i < 3; i++) k.cyl(0.85, 0.85, 2.5, -1.48 + i * 1.48, 2.55, -0.4, HEX[[0, 2, 4][i]], { ax: 'z', seg: 26, s: [0.88, 1, 0.8] }); k.cyl(0.26, 0.32, 2, 1.7, 3.6, -1, '#ffffff').cyl(0.29, 0.31, 0.3, 1.68, 4.1, -1, '#ff4a4a').mesh(site[2]); } const sign = node(site[2], -0.3, 3.35, -0.2); { const r = { type: 3, ix: new Uint8Array(verts(3)).fill(2), wc: 4, top: 1 }; mkToy(r, sign).g.position.x = -0.1; sign.scale.setScalar(0.72); }
  // 3 おかしこうじょう
  { const k = kit().box(4.3, 2.7, 2.6, 0, 0, -0.4, '#fff3dc', { r: 0.2 }).box(4.5, 0.35, 2.8, 0, 0, -0.4, '#9a5c34', { r: 0.1 }).box(1.3, 1.7, 0.2, -1, 0, 0.9, '#9a5c34', { r: 0.1 }).box(1.05, 1.5, 0.2, -1, 0, 0.95, '#ffd98a', { r: 0.08 }).box(1.7, 1.1, 0.16, 0.95, 0.85, 0.9, '#ffffff', { r: 0.1 }).box(1.5, 0.9, 0.16, 0.95, 0.95, 0.94, '#8fdcff', { r: 0.08 }).sph(2.35, 0, 2.7, -0.4, '#ff9fc0', { s: [1, 0.42, 0.62] }); for (let i = 0; i < 9; i++) k.sph(0.34, -2.1 + i * 0.52, 2.72, 0.92 - Math.abs(i - 4) * 0.09, '#ff9fc0'); for (let i = 0; i < 6; i++) k.box(0.62, 0.42, 0.7, -1.55 + i * 0.62, 1.95, 1.05, i % 2 ? '#ffffff' : '#ff5a7a', { r: 0.1, rx: 0.5 }); k.mesh(site[3]); } const donut = node(site[3], 0, 4.15, -0.2); { const k = kit().tor(0.72, 0.36, 0, 0, 0, '#e8b26a').tor(0.72, 0.32, 0, 0, 0.12, '#ff6f9f'); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = 0.6 + (i % 3) * 0.12; k.box(0.17, 0.07, 0.07, Math.cos(a) * r, Math.sin(a) * r, 0.44, HEX[(i * 3) % 7], { r: 0.02, mid: 1, rz: i * 2 }); } k.mesh(donut); }
  const pegs = crowd(g, [[-2, 0.4, 1.1], [2, 0.4, 1.1], [-6.7, 0.7, 1.1], [6.8, 0.7, 1.1]]);
  sc.enter = () => { pickI = -1; t = 0; const th = K.thumbs; for (const o of tw) g.remove(o.n); for (const o of ty) drop(o.t, g); for (const o of ck) { g.remove(o.n); o.m.geometry.dispose(); } if (train) g.remove(train.g); train = null; trX = -30;
    tw = (th ? [] : home.towers).map((h, i, a) => { const n = node(g, (i - (a.length - 1) / 2) * 1.45, 0.2, -0.4); n.scale.setScalar(0.42); let y = 0; for (let k = 0; k < 4; k++) { const m = mesh(K.partGeo(h, k), n); m.position.y = y; y += K.partH(h, k); } return { n, q: 0, x: n.position.x }; }); ty = (th ? [] : home.toys).map((r, i) => { const o = mkToy(revive(r), g); o.g.scale.setScalar(0.62); return { t: o, x: -11 + i * 4.4, q: 0 }; });
    ck = (th ? [] : home.cookies).map((c, i, a) => { const n = node(g, (i - (a.length - 1) / 2) * 1.15, 0, 1.15), m = mesh(cookieGeo(c), n); m.position.y = 0.72; m.scale.setScalar(0.52); kit().cyl(0.05, 0.05, 0.5, 0, 0.2, 0.05, '#ffffff').cyl(0.26, 0.3, 0.12, 0, 0.05, 0.05, '#ff9fc0').mesh(n); return { n, m, x: n.position.x, q: 0 }; }); if (!th && home.trains) { train = mkTrain(g, Math.min(5, home.trains + 1)); train.g.scale.setScalar(0.62); } };
  sc.down = () => { if (pickI >= 0) return; let p = at(6); if (train && p.y > -0.3 && p.y < 1.5 && p.x < trX + 1.4 && p.x > trX - train.len * 0.62) { trB = 1; S.horn(); K.cheer(1); return; } p = at(3.1); const a = ty.find(o => Math.abs(o.x - p.x) < 1.1 && p.y > -0.2 && p.y < 1.7); if (a) { a.q = 1; S.horn(); party(a.x, 1.8, 3.2, 14); return; } p = at(1.15); const c = ck.find(o => Math.abs(o.x - p.x) < 0.56 && p.y > 0 && p.y < 1.3); if (c) { c.q = 1; if (!K.FAST) Sfx.pop(); party(c.x, 1.3, 1.6, 10); return; } p = at(-0.4); const b = tw.find(o => Math.abs(o.x - p.x) < 0.72 && p.y > 0 && p.y < 3); if (b) { b.q = 1; if (!K.FAST) Sfx.chime(); party(b.x, 2.6, 0.6, 14); return; }
    p = at(-0.5); const i = BX.reduce((a, x, i) => Math.abs(x - p.x) < Math.abs(BX[a] - p.x) ? i : a, 0); if (Math.abs(BX[i] - p.x) > 3 || p.y < -0.8) { puff(p.x, Math.max(0.2, p.y), 0.6, 4); if (!K.FAST) Sfx.pop(); return; } pickI = i; t = 0; if (!K.FAST) { Sfx.pop(); Sfx.tone(523, 0.2, 'triangle', 0.2); Sfx.tone(784, 0.3, 'triangle', 0.2, 0.12); } party(BX[i], 4, 1, 30); K.cheer(1); later(0.75, () => K.go(K.courses[i][0])); };
  sc.step = (dt) => {
    const T = K.T; t += dt; site.forEach((n, i) => { n.scale.set(0.96, 0.96 * (1 + Math.max(0, Math.sin(T * 2 + i * PI / 2)) * 0.04 + (pickI === i ? Math.sin(t * 14) * Math.max(0, 0.6 - t) * 0.18 : 0)), 0.96); }); sign.rotation.y = -0.35 + Math.sin(T * 1.5) * 0.4; sign.position.y = 3.35 + Math.abs(Math.sin(T * 3)) * 0.18; donut.rotation.z = T * 0.5; donut.position.y = 4.1 + Math.sin(T * 2) * 0.08; drill.rotation.z = T * 3; drill.position.z = 0.75 + Math.sin(T * 1.2) * 0.2; if (random() < dt * 2) puff(BX[2] + 1.6, 3.9, -2.2, 1, { up: 2, r: 1.2, c: PAL[WHITE], d: 1.6 }); dg.tu.rotation.y = -0.5 + Math.sin(T * 0.9) * 0.5; dg.a1.rotation.z = 1.5 + Math.sin(T * 1.3) * 0.2; dg.a2.rotation.z = -1.5 + Math.sin(T * 1.7) * 0.3; du.bed.rotation.z = Math.max(0, Math.sin(T * 1.2)) * 0.5;
    ty.forEach((o, i) => { o.q = Math.max(0, o.q - dt * 0.8); const block = o.q <= 0 && ty.some(p => p !== o && (d => d > 0 && d < 2.6)(((p.x - o.x) % 32 + 32) % 32)); const d = (block ? 0.7 : 1.6 + (o.q > 0 ? 4 : 0)) * dt; o.x += d; if (o.x > 16) o.x -= 32; o.t.roll(d / 0.62); o.t.g.position.set(o.x, 0.06 + Math.abs(Math.sin(o.q * PI * 3)) * 0.9, 3.1); o.t.g.rotation.z = Math.sin(o.q * PI * 6) * 0.15; });
    if (train) { trB = Math.max(0, trB - dt * 0.5); const d = (3.4 + trB * 6) * dt; trX += d; if (trX - train.len * 0.62 > 18) trX = -34; train.roll(d / 0.62); train.g.position.set(trX, 0.16, 6); train.cars.forEach((c, i) => { c.position.y = Math.abs(Math.sin(T * 9 + i)) * 0.04 + Math.abs(Math.sin(trB * PI * 3 + i)) * trB * 0.4; }); }
    for (const o of tw) { o.q = Math.max(0, o.q - dt * 0.6); o.n.position.y = 0.2 + Math.abs(Math.sin(o.q * PI * 4)) * 0.5; o.n.rotation.y = smooth(o.q) * TAU + Math.sin(T + o.x) * 0.15; } for (const o of ck) { o.q = Math.max(0, o.q - dt * 0.8); o.m.rotation.y = smooth(o.q) * TAU * 2; o.m.position.y = 0.72 + Math.sin(o.q * PI) * 0.6; } hop(pegs);
  };
  sc.hint = (k) => pickI < 0 && [BX[Math.floor(K.T * 0.55) % 4], 2.6 - k * 0.5, 0.6]; sc.info = () => ({ pick: pickI, towers: tw.length, toys: ty.length, cookies: ck.length, train: train ? train.cars.length : 0 }); scenes.push(sc); return scenes.length - 1;
}
