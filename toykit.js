// おもちゃの くるまと かたち（juuki.html で つかう）。どせきこうじょう（doseki.html）と おなじ すがた。
import * as THREE from './lib/three.module.min.js?v=0.170.0'; // three.js（MIT、この リポジトリから はいしん）
const cv = document.getElementById('cv');
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const span = (t, a, b) => smooth((t - a) / (b - a));
const angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ================= がめん =================
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.78;
const scene = new THREE.Scene();
const BG = new THREE.Color('#8fd0e6');
scene.background = BG;
const camera = new THREE.PerspectiveCamera(20, 1, 10, 400);

// プラスチックの てかり: ちいさな へやを うつしこむ
{
  const env = new THREE.Scene();
  const add = (w, h, d, x, y, z, c, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); env.add(m);
  };
  add(40, 40, 40, 0, 0, 0, '#a8c4d8', 0.55);
  add(18, 1, 12, 0, 18, 0, '#ffffff', 7);
  add(1, 12, 16, -18, 6, 0, '#fff2d8', 4);
  add(16, 10, 1, 4, 6, 18, '#ffffff', 2.5);
  add(38, 1, 38, 0, -18, 0, '#88a070', 0.6);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, 0.03).texture;
  pm.dispose();
}
scene.environmentIntensity = 0.42;
const sun = new THREE.DirectionalLight('#fff1d6', 2.9);
sun.position.set(-20, 36, 17);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 22, bottom: -22, near: 5, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.045;
scene.add(sun, new THREE.HemisphereLight('#dff4ff', '#a7b98a', 0.5));

const plastic = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0 });
const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, flatShading: true });
const shiny = new THREE.MeshStandardMaterial({ color: '#ffcf3f', roughness: 0.2, metalness: 0.45, emissive: '#b86a00', emissiveIntensity: 0.4 }); // ほうせき いりは きんぴか

// ================= かたちを くみたてる（ぜんぶ 1つの メッシュに まとめる） =================
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = V3(), _c = new THREE.Color();
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  geo(g, x, y, z, color, o = {}) {
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e);
    const s = o.s || 1;
    _m.compose(_v.set(x, y, z), _q, Array.isArray(s) ? V3(...s) : V3(s, s, s));
    if (Array.isArray(s)) { g = g.clone(); }
    const nm = new THREE.Matrix3().getNormalMatrix(_m), P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3, a = V3();
    _c.set(color);
    for (let k = 0; k < P.count; k++) {
      a.fromBufferAttribute(P, k).applyMatrix4(_m); this.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(a.x, a.y, a.z);
      this.c.push(_c.r, _c.g, _c.b);
    }
    if (g.index) for (const k of g.index.array) this.i.push(k + base);
    else for (let k = 0; k < P.count; k++) this.i.push(k + base);
    return this;
  }
  // かどの まるい はこ（y は した）
  box(w, h, d, x, y, z, color, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal;
    const r = Math.min(o.r ?? 0.1, w / 2.01, h / 2.01, d / 2.01), H = [w / 2, h / 2, d / 2];
    for (let k = 0; k < P.count; k++) {
      const v = [P.getX(k), P.getY(k), P.getZ(k)], inn = [0, 0, 0], dir = [0, 0, 0];
      for (let a = 0; a < 3; a++) {
        const edge = Math.abs(v[a]) > H[a] * 0.9, sg = Math.sign(v[a]);
        inn[a] = sg * (H[a] - r); dir[a] = edge ? sg : 0;
      }
      const L = Math.hypot(...dir) || 1;
      P.setXYZ(k, inn[0] + dir[0] / L * r, inn[1] + dir[1] / L * r, inn[2] + dir[2] / L * r);
      N.setXYZ(k, dir[0] / L, dir[1] / L, dir[2] / L);
    }
    return this.geo(g, x, o.mid ? y : y + h / 2, z, color, o);
  }
  // つつ（ax: 'y' たて / 'x' / 'z'）。(x,y,z) は まんなか
  cyl(r1, r2, h, x, y, z, color, o = {}) {
    const rot = o.ax === 'x' ? { rz: -PI / 2 } : o.ax === 'z' ? { rx: PI / 2 } : {};
    return this.geo(new THREE.CylinderGeometry(r1, r2, h, o.seg || 20, 1, !!o.open), x, y, z, color, { ...rot, ...o });
  }
  sph(r, x, y, z, color, o = {}) { return this.geo(new THREE.SphereGeometry(r, 18, 12), x, y, z, color, o); }
  tor(R, r, x, y, z, color, o = {}) { return this.geo(new THREE.TorusGeometry(R, r, 8, 28), x, y, z, color, o); }
  get g() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
  mesh(parent, mat = plastic) {
    const m = new THREE.Mesh(this.g, mat); m.castShadow = m.receiveShadow = true;
    if (parent) parent.add(m); return m;
  }
}
const kit = () => new Kit();
const node = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// ペグにんぎょうの さぎょういん
function peg(k, x, y, z, shirt = '#2e86ff', hat = '#ffd400', s = 1) {
  k.cyl(0.17 * s, 0.24 * s, 0.5 * s, x, y + 0.25 * s, z, shirt).sph(0.21 * s, x, y + 0.64 * s, z, '#ffd9b5');
  k.geo(new THREE.SphereGeometry(0.235 * s, 16, 8, 0, TAU, 0, PI / 2), x, y + 0.68 * s, z, hat).cyl(0.29 * s, 0.29 * s, 0.04 * s, x, y + 0.69 * s, z, hat);
  return k;
}

class Swarm {
  constructor(geo, mat, max, shadow = true) {
    this.im = new THREE.InstancedMesh(geo, mat, max); this.max = max; this.n = 0;
    this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
    this.im.frustumCulled = false; this.im.castShadow = shadow; this.im.receiveShadow = shadow; scene.add(this.im);
  }
  add(x, y, z, s, a, b, col) {
    if (this.n >= this.max) return;
    _e.set(a, b, a * 0.7); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(s, s, s));
    this.im.setMatrixAt(this.n, _m); this.im.setColorAt(this.n, col); this.n++;
  }
  end() { this.im.count = this.n; this.im.visible = this.n > 0; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true; this.n = 0; }
}
const _s = V3();
function rough(g, amt) { // おなじ ばしょの てんは おなじ ように ずらす
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), h = Math.sin(x * 41.3 + y * 17.9 + z * 29.7) * 43758.5, k = 1 + ((h - Math.floor(h)) - 0.5) * amt;
    P.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals(); return g;
}
const instRock = new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true });
const wheelGeo = {};
function wheel(parent, r, w, x, z, hub = '#ffd23f') {
  const key = r + hub + w; const g = wheelGeo[key] || (wheelGeo[key] = (() => { const k = kit().cyl(r, r, w, 0, 0, 0, '#2b2f38', { ax: 'z', seg: 22 }).cyl(r * 0.56, r * 0.56, w + 0.05, 0, 0, 0, hub, { ax: 'z' }).cyl(r * 0.2, r * 0.2, w + 0.1, 0, 0, 0, '#f4f6f8', { ax: 'z' }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.box(r * 0.22, r * 0.14, w * 1.02, Math.cos(a) * r, Math.sin(a) * r, 0, '#1f232b', { r: 0.02, mid: 1, rz: a + PI / 2 }); } return k.g; })());
  const m = new THREE.Mesh(g, plastic); m.position.set(x, r, z); m.userData.r = r; parent.add(m); return m;
}
const lamps = (k, x, y, z) => { for (const s of [-1, 1]) k.sph(0.13, x, y, s * z, '#fff6b0'); return k; };
function mkDump(c1, c2) {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body;
  const k = kit().box(3.1, 0.3, 1.1, 0, 0.5, 0, '#3c424e').box(0.95, 1.25, 1.6, 1.12, 0.65, 0, c1, { r: 0.18 }).box(0.5, 0.52, 1.64, 1.2, 1.18, 0, '#bfeaff', { r: 0.1 }).box(0.12, 0.5, 1.35, 1.57, 1.18, 0, '#bfeaff', { r: 0.05 }).box(0.2, 0.28, 1.7, 1.58, 0.45, 0, '#f4f6f8', { r: 0.08 }).cyl(0.09, 0.09, 0.8, 0.58, 1.9, -0.62, '#dfe5ea');
  lamps(k, 1.62, 0.88, 0.55); peg(k, 1.05, 1.62, 0.28, '#ff7a1a', '#ffd400', 0.62); k.mesh(b);
  v.bed = node(b, -1.45, 0.82, 0);
  kit().box(2.1, 0.16, 1.7, 1, 0, 0, c2, { r: 0.06 }).box(2.1, 0.78, 0.15, 1, 0.05, 0.84, c1, { r: 0.06 }).box(2.1, 0.78, 0.15, 1, 0.05, -0.84, c1, { r: 0.06 }).box(0.16, 1.05, 1.75, 2.02, 0.05, 0, c1, { r: 0.06 }).box(0.75, 0.13, 1.7, 2.3, 1.02, 0, c1, { r: 0.05 }).box(0.13, 0.72, 0.1, 0.5, 0.08, 0.93, c2).box(0.13, 0.72, 0.1, 1.4, 0.08, 0.93, c2).box(0.13, 0.72, 0.1, 0.5, 0.08, -0.93, c2).box(0.13, 0.72, 0.1, 1.4, 0.08, -0.93, c2).mesh(v.bed);
  v.gate = node(v.bed, 0, 0.8, 0); kit().box(0.13, 0.72, 1.6, 0, -0.74, 0, c2, { r: 0.05 }).mesh(v.gate);
  for (const x of [1.05, -0.45, -1.15]) for (const s of [-1, 1]) v.wheels.push(wheel(b, x > 0 ? 0.42 : 0.38, 0.32, x, s * 0.76, c2));

  return v;
}
function mkLoader() {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body, loader = v;
  const k = kit().box(2.2, 0.55, 1.1, -0.15, 0.5, 0, '#ff8a1a').box(1.1, 0.65, 1.15, -0.8, 0.95, 0, '#ff8a1a', { r: 0.18 }).box(0.9, 0.95, 1.05, 0.15, 1, 0, '#bfeaff', { r: 0.1 }).box(1.08, 0.16, 1.2, 0.12, 1.95, 0, '#e8620a').cyl(0.08, 0.08, 0.6, -0.95, 1.85, 0.3, '#dfe5ea').sph(0.12, 0.12, 2.17, 0, '#ffd23f');
  peg(k, 0.1, 1.05, 0, '#2e86ff', '#ffd400', 0.9); lamps(k, 0.98, 0.95, 0.4); k.mesh(b);
  for (const x of [0.7, -0.85]) for (const s of [-1, 1]) loader.wheels.push(wheel(b, 0.5, 0.4, x, s * 0.75, '#ffd23f'));
  loader.arm = node(b, 0.45, 1.05, 0); kit().box(1.5, 0.2, 0.18, 0.72, -0.1, 0.38, '#ffc21a').box(1.5, 0.2, 0.18, 0.72, -0.1, -0.38, '#ffc21a').mesh(loader.arm);
  loader.bk = node(loader.arm, 1.42, 0, 0); kit().box(0.85, 0.12, 1.75, 0.42, -0.34, 0, '#8892a0', { r: 0.04 }).box(0.14, 0.72, 1.75, 0.04, -0.34, 0, '#aab3bf', { r: 0.05 }).box(0.75, 0.5, 0.08, 0.36, -0.32, 0.86, '#aab3bf', { r: 0.04 }).box(0.75, 0.5, 0.08, 0.36, -0.32, -0.86, '#aab3bf', { r: 0.04 }).mesh(loader.bk);
  loader.heapM = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 8, 0, TAU, 0, PI / 2), matte); loader.heapM.scale.set(0.75, 0.75, 1.35); loader.heapM.position.set(0.42, -0.24, 0); loader.bk.add(loader.heapM);

  return v;
}
function mkMixer() {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body, mixer = v;
  const k = kit().box(3.4, 0.28, 1, -0.1, 0.5, 0, '#3c424e').box(0.95, 1.3, 1.5, 1.25, 0.6, 0, '#38a8ff', { r: 0.2 }).box(0.5, 0.5, 1.54, 1.36, 1.2, 0, '#d8f4ff', { r: 0.1 }).box(0.1, 0.5, 1.25, 1.7, 1.2, 0, '#d8f4ff', { r: 0.04 }).box(0.2, 0.26, 1.6, 1.72, 0.42, 0, '#f4f6f8', { r: 0.08 }).box(0.25, 1.05, 0.9, 0.6, 0.7, 0, '#59616f').box(0.25, 1.35, 0.9, -1.45, 0.7, 0, '#59616f').cyl(0.42, 0.2, 0.5, -1.75, 2.35, 0, '#ffd23f');
  lamps(k, 1.76, 0.88, 0.5); peg(k, 1.2, 1.55, 0.25, '#7ee04f', '#ffffff', 0.62); k.mesh(b);
  mixer.tilt0 = node(b, -0.45, 1.55, 0); mixer.tilt0.rotation.z = -0.2; mixer.drum = node(mixer.tilt0);
  const d = kit().cyl(0.86, 0.5, 0.85, 0.72, 0, 0, '#ffffff', { ax: 'x', rz: PI / 2 }).cyl(0.86, 0.86, 0.6, 0, 0, 0, '#ff7ab0', { ax: 'x' }).cyl(0.86, 0.42, 1.05, -0.82, 0, 0, '#ffffff', { ax: 'x' });
  for (let i = 0; i < 26; i++) { const t = i / 25, x = lerp(1, -1.2, t), r = x > 0.3 ? lerp(0.86, 0.53, (x - 0.3) / 0.85) : x > -0.3 ? 0.86 : lerp(0.86, 0.42, (-0.3 - x) / 1.05), a = t * TAU * 1.5; d.sph(0.1, x, Math.cos(a) * r, Math.sin(a) * r, i % 2 ? '#38a8ff' : '#ffd23f').sph(0.1, x, -Math.cos(a) * r, -Math.sin(a) * r, i % 2 ? '#38a8ff' : '#ffd23f'); }
  d.mesh(mixer.drum);
  mixer.chute = node(b, -1.75, 1.35, 0); kit().box(1.5, 0.1, 0.45, 0.7, 0, 0, '#aab3bf', { r: 0.03 }).box(1.5, 0.22, 0.07, 0.7, 0, 0.22, '#8892a0', { r: 0.02 }).box(1.5, 0.22, 0.07, 0.7, 0, -0.22, '#8892a0', { r: 0.02 }).mesh(mixer.chute); mixer.chute.rotation.set(0, PI, -0.25);
  for (const x of [1.15, -0.55, -1.3]) for (const s of [-1, 1]) mixer.wheels.push(wheel(b, 0.4, 0.3, x, s * 0.7, '#ff7ab0'));

  return v;
}
function mkDozer() {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body, dozer = v;
  const k = kit().box(1.5, 0.7, 0.85, 0, 0.45, 0, '#ffc21a', { r: 0.14 }).box(0.75, 0.8, 0.85, -0.35, 1.05, 0, '#bfeaff', { r: 0.08 }).box(0.9, 0.13, 1, -0.35, 1.85, 0, '#e09a00').cyl(0.07, 0.07, 0.5, 0.4, 1.35, 0.2, '#59616f');
  for (const s of [-1, 1]) k.box(1.8, 0.55, 0.34, 0, 0, s * 0.56, '#2b2f38', { r: 0.26 }).cyl(0.17, 0.17, 0.38, -0.6, 0.28, s * 0.56, '#ffd23f', { ax: 'z' }).cyl(0.17, 0.17, 0.38, 0.6, 0.28, s * 0.56, '#ffd23f', { ax: 'z' }).cyl(0.17, 0.17, 0.38, 0, 0.28, s * 0.56, '#ffd23f', { ax: 'z' });
  peg(k, -0.35, 1.05, 0, '#38a8ff', '#ff5a4a', 0.8); k.mesh(b);
  dozer.blade = node(b, 0.95, 0.12, 0); kit().box(0.16, 0.75, 1.75, 0.12, 0, 0, '#aab3bf', { r: 0.06, rz: 0.12 }).box(0.5, 0.14, 0.14, -0.15, 0.2, 0.45, '#e09a00').box(0.5, 0.14, 0.14, -0.15, 0.2, -0.45, '#e09a00').mesh(dozer.blade);
  return v;
}
function mkRoller() {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body, roller = v;
  const k = kit().box(1.5, 0.5, 0.9, -0.2, 0.55, 0, '#7ed321', { r: 0.14 }).box(0.6, 0.5, 0.9, -0.7, 0.95, 0, '#5fae12', { r: 0.12 }).box(1.1, 0.12, 1.05, -0.2, 2, 0, '#7ed321').box(0.9, 0.16, 0.1, 0.9, 0.5, 0.62, '#5fae12').box(0.9, 0.16, 0.1, 0.9, 0.5, -0.62, '#5fae12').box(0.14, 0.3, 1.3, 0.5, 0.5, 0, '#5fae12');
  for (const x of [-0.65, 0.25]) for (const s of [-1, 1]) k.box(0.08, 1.1, 0.08, x, 0.95, s * 0.44, '#33373f', { r: 0.02 });
  peg(k, -0.2, 1.02, 0, '#ff8a2a', '#ffffff', 0.95); k.mesh(b);
  const d = kit().cyl(0.52, 0.52, 1.1, 0, 0, 0, '#c9d0d8', { ax: 'z', seg: 28 }).cyl(0.2, 0.2, 1.16, 0.22, 0, 0, '#ff8a2a', { ax: 'z' }).cyl(0.1, 0.1, 1.2, 0, 0, 0, '#59616f', { ax: 'z' }).mesh(b); d.position.set(1.05, 0.52, 0); d.userData.r = 0.52; roller.wheels.push(d);
  for (const s of [-1, 1]) roller.wheels.push(wheel(b, 0.42, 0.26, -0.7, s * 0.55, '#ffd23f'));
  return v;
}
function mkDigger() {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body, digger = v, DIG = v;
  const k = kit(); for (const s of [-1, 1]) { k.box(2.4, 0.58, 0.5, 0, 0, s * 0.72, '#2b2f38', { r: 0.28 }); for (const x of [-0.8, 0, 0.8]) k.cyl(0.18, 0.18, 0.54, x, 0.29, s * 0.72, '#ffd23f', { ax: 'z' }); }
  k.box(1.2, 0.3, 1.1, 0, 0.35, 0, '#59616f').mesh(digger.body);
  DIG.tu = node(digger.body, 0, 0.66, 0);
  const t = kit().cyl(0.7, 0.7, 0.16, 0, 0.04, 0, '#33373f').box(2, 0.6, 1.5, -0.3, 0.12, 0, '#ffc21a', { r: 0.16 }).box(0.8, 0.5, 1.5, -0.95, 0.6, 0, '#e09a00', { r: 0.18 }).box(0.95, 1.05, 0.68, 0.1, 0.6, 0.4, '#bfeaff', { r: 0.1 }).box(1.05, 0.13, 0.78, 0.1, 1.62, 0.4, '#e09a00').cyl(0.08, 0.08, 0.5, -0.85, 1.3, -0.45, '#59616f');
  peg(t, 0.08, 0.68, 0.4, '#e8394a', '#ffffff', 1).mesh(DIG.tu);
  const arm = (parent, L, w, c) => { const g = node(parent); kit().box(L + 0.2, w, w * 0.8, L / 2, 0, 0, c, { r: 0.08, mid: 1 }).cyl(w * 0.62, w * 0.62, w * 0.95, 0, 0, 0, '#59616f', { ax: 'z' }).mesh(g); return g; };
  DIG.a1 = arm(DIG.tu, 2.1, 0.36, '#ffb21a'); DIG.a1.position.set(0.5, 0.65, -0.3); DIG.a2 = arm(DIG.a1, 1.75, 0.28, '#ffc21a'); DIG.a2.position.set(2.1, 0, 0);
  DIG.bk = node(DIG.a2, 1.75, 0, 0); const q = kit().box(0.12, 0.7, 0.95, 0.02, -0.6, 0, '#8892a0', { r: 0.05 }).box(0.75, 0.12, 0.95, 0.36, -0.62, 0, '#8892a0', { r: 0.05 }).box(0.68, 0.55, 0.08, 0.35, -0.6, 0.46, '#aab3bf', { r: 0.03 }).box(0.68, 0.55, 0.08, 0.35, -0.6, -0.46, '#aab3bf', { r: 0.03 });
  for (let i = -1; i <= 1; i++) q.cyl(0.02, 0.09, 0.28, 0.83, -0.56, i * 0.33, '#f4f6f8', { rz: -PI / 2, seg: 6 }); q.mesh(DIG.bk);
  return v;
}
function mkCrane() {
  const v = { g: new THREE.Group(), wheels: [] }; v.body = node(v.g); const b = v.body, crane = v, CRANE = v;
  const k = kit().box(3.3, 0.35, 1.3, 0, 0.5, 0, '#3c424e').box(0.8, 0.95, 1.4, 1.35, 0.6, 0, '#ff8a2a', { r: 0.16 }).box(0.4, 0.42, 1.44, 1.5, 1, 0, '#d8f4ff', { r: 0.08 });
  for (const x of [-1.25, 0.75]) for (const s of [-1, 1]) k.box(0.2, 0.18, 0.75, x, 0.5, s * 0.95, '#ffd23f').box(0.14, 0.5, 0.14, x, 0.05, s * 1.25, '#dfe5ea', { r: 0.03 }).cyl(0.22, 0.22, 0.08, x, 0.05, s * 1.25, '#ffd23f');
  lamps(k, 1.76, 0.8, 0.45).mesh(crane.body);
  for (const x of [1.2, -0.3, -1]) for (const s of [-1, 1]) crane.wheels.push(wheel(crane.body, 0.36, 0.28, x, s * 0.62, '#ff8a2a'));
  CRANE.tu = node(crane.body, -0.35, 0.86, 0); const t = kit().cyl(0.6, 0.6, 0.18, 0, 0.05, 0, '#33373f').box(1.5, 0.65, 1.15, -0.15, 0.12, 0, '#ffb21a', { r: 0.15 }).box(0.7, 0.8, 0.5, 0.35, 0.5, 0.48, '#bfeaff', { r: 0.08 }).box(0.5, 0.5, 1.2, -0.75, 0.5, 0, '#59616f'); peg(t, 0.32, 0.55, 0.48, '#ffd23f', '#ff5a4a', 0.85).mesh(CRANE.tu);
  CRANE.bm = node(CRANE.tu, -0.1, 0.75, -0.15); kit().box(3.4, 0.42, 0.42, 1.7, 0, 0, '#ffc21a', { r: 0.07, mid: 1 }).box(0.3, 0.44, 0.44, 0.9, 0, 0, '#33373f', { r: 0.02, mid: 1 }).box(0.3, 0.44, 0.44, 2.3, 0, 0, '#33373f', { r: 0.02, mid: 1 }).mesh(CRANE.bm);
  CRANE.md = kit().box(3.4, 0.36, 0.36, 0, 0, 0, '#ffb21a', { r: 0.06, mid: 1 }).mesh(CRANE.bm); CRANE.ex = node(CRANE.bm); kit().box(3.4, 0.3, 0.3, -1.7, 0, 0, '#ff8a2a', { r: 0.05, mid: 1 }).cyl(0.22, 0.22, 0.4, 0, 0, 0, '#59616f', { ax: 'z' }).mesh(CRANE.ex);
  CRANE.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#33373f' })); v.g.add(CRANE.rope);
  CRANE.hk = new THREE.Group(); v.g.add(CRANE.hk); kit().box(0.36, 0.3, 0.3, 0, -0.1, 0, '#ffd23f', { r: 0.06 }).tor(0.16, 0.055, 0, -0.26, 0, '#dfe5ea').mesh(CRANE.hk);
  return v;
}
export { THREE, cv, PI, TAU, clamp, lerp, smooth, span, V3, renderer, scene, camera, BG, sun, plastic, matte, rockMat, shiny, Kit, kit, node, peg, Swarm, rough, instRock, wheel, mkDump, mkLoader, mkMixer, mkDozer, mkRoller, mkDigger, mkCrane };
