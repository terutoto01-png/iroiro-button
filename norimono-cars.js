// かおの ある のりもの（norimono.html で つかう）。まえは +x。かおの ぶひん（め・はな・くち・ぼうし）は つけかえ できる。
import { THREE, PI, TAU, clamp, lerp, plastic, kit, node, wheel } from './toykit.js?v=1';
const DARK = '#20242c', HOT = '#8a1f33', PINK = '#ff9fc0';
export const flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide });
const own = (color, rough = 0.34) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const eyeWhite = own('#ffffff', 0.16), pupilM = own('#14171d', 0.12);

// ================= アニメちょう（かげは 3だんかい、くろっぽい ふちどり） =================
// おもちゃの ざいりょう（toykit.js）は ほかの ページも つかうので かえずに、つくった あとで はりかえる
const ramp = new THREE.DataTexture(new Uint8Array([175, 220, 255].flatMap(v => [v, v, v, 255])), 3, 1); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toons = new Map(); export const toonOf = (m) => { if (!m.isMeshStandardMaterial) return m; let t = toons.get(m); if (!t) toons.set(m, t = new THREE.MeshToonMaterial({ color: m.color, vertexColors: m.vertexColors, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, gradientMap: ramp })); return t; };
const inkM = new THREE.MeshBasicMaterial({ color: '#3a2a3a', side: THREE.BackSide, toneMapped: false, fog: false });
inkM.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec3 inkN = normalize(normalMatrix * normal); gl_Position.xy += normalize(inkN.xy + 1e-5) * gl_Position.w * 0.0042 * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0);`); };
export function toon(root, ink = false) { // ink: ふちどりも つける
  const L = []; root.traverse(o => { if (o.isMesh && !o.userData.ink) L.push(o); });
  for (const o of L) { o.material = toonOf(o.material); if (ink && !o.userData.noInk && !o.children.some(c => c.userData.ink)) { const m = new THREE.Mesh(o.geometry, inkM); m.userData.ink = true; m.raycast = () => {}; o.add(m); } } return root;
}

// かどが ほんとうに まるい はこ（y は した）
const rgeo = {};
export function rb(k, w, h, d, x, y, z, color, r = 0.4, o = {}) {
  const key = [w, h, d, r].join();
  if (!rgeo[key]) {
    const n = 9, g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2];
    r = Math.min(r, ...H);
    for (let i = 0; i < P.count; i++) {
      const t = [P.getX(i), P.getY(i), P.getZ(i)], inn = [], dir = [];
      for (let a = 0; a < 3; a++) { // はしの 4つぶんを まるみに つかう
        const q = Math.round((t[a] + 1) / 2 * n), e = q <= 4 ? 4 - q : q >= n - 4 ? q - (n - 4) : 0, sg = q <= 4 ? -1 : 1;
        inn[a] = sg * (H[a] - r); dir[a] = sg * Math.tan(e / 4 * PI / 4);
      }
      const L = Math.hypot(...dir) || 1;
      P.setXYZ(i, inn[0] + dir[0] / L * r, inn[1] + dir[1] / L * r, inn[2] + dir[2] / L * r); N.setXYZ(i, dir[0] / L, dir[1] / L, dir[2] / L);
    }
    rgeo[key] = g;
  }
  return k.geo(rgeo[key], x, o.mid ? y : y + h / 2, z, color, o);
}
const starShape = (R, r2, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i / n * PI, q = i % 2 ? r2 : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; };
const heartShape = (R) => { const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); s[i ? 'lineTo' : 'moveTo'](x / 16 * R, (y + 2) / 16 * R); } return s; };

// ================= め =================
export const EYES = 5, NOSES = 5, MOUTHS = 5, HATS = 5;
export function mkEye(style, r, lidColor) {
  const g = new THREE.Group(), pv = node(g), e = { g, pv, r, style };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), eyeWhite); ball.castShadow = true; g.add(ball);
  const cap = (q, ang, mat) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * q, 24, 8, 0, TAU, 0, ang).rotateX(PI / 2), mat); m.userData.noInk = true; pv.add(m); return m; };
  const dot = (x, y, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 10, 8), own('#ffffff', 0.1)); m.position.set(x * r, y * r, Math.sqrt(1.03 - x * x - y * y) * r); m.userData.noInk = true; pv.add(m); };
  if (style === 0) { cap(1.02, 0.66, pupilM); dot(-0.24, 0.3, 0.15); }
  if (style === 1) { cap(1.015, 0.86, own('#2f9bff', 0.15)); cap(1.03, 0.56, pupilM); dot(-0.28, 0.34, 0.2); dot(0.24, -0.26, 0.11); }
  if (style === 2 || style === 3) {
    cap(1.012, 0.92, own(style === 2 ? '#3a2a6a' : '#ffe3ee', 0.2));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(style === 2 ? starShape(r * 0.62, r * 0.29) : heartShape(r * 0.56), { depth: r * 0.1, bevelEnabled: false }), own(style === 2 ? '#ffd23f' : '#ff3f7f', 0.25)); m.position.z = r * 0.86; m.userData.noInk = true; pv.add(m);
  }
  if (style === 4) { cap(1.015, 0.9, own('#7ed321', 0.2)); const c = cap(1.03, 0.7, pupilM); c.scale.x = 0.42; dot(-0.3, 0.32, 0.14); }
  const lr = style === 2 || style === 3 ? 1.17 : 1.075; e.tilt = node(g); const lid = new THREE.Mesh(new THREE.SphereGeometry(r * lr, 24, 10, 0, TAU, 0, PI / 2), own(lidColor)); e.lid = node(e.tilt); e.lid.add(lid); lid.castShadow = true;
  e.arc = new THREE.Mesh(new THREE.TorusGeometry(r * 0.52, r * 0.1, 8, 18, PI), pupilM); e.arc.position.z = r * (lr - 0.025); e.arc.userData.noInk = true; g.add(e.arc);
  e.set = (c, tilt, happy, lx, ly) => {
    e.lid.rotation.x = lerp(-PI / 2, PI / 2, c); e.tilt.rotation.z = tilt; e.arc.visible = c > 0.9; e.lid.visible = c > 0.02;
    e.arc.rotation.z = happy ? 0 : PI; e.arc.position.y = happy ? -r * 0.2 : r * 0.15; pv.rotation.set(-ly * 0.55, lx * 0.6, 0);
  };
  e.set(0, 0, 1, 0, 0); return e;
}
// ================= はな =================
export function mkNose(style, color) {
  const g = new THREE.Group(), k = kit();
  if (style === 0) k.sph(0.25, 0, 0, 0.12, color).sph(0.06, -0.08, 0.11, 0.31, '#ffffff');
  if (style === 1) { k.cyl(0.33, 0.36, 0.3, 0, 0, 0.1, '#ff9ab8', { ax: 'z', seg: 26 }).tor(0.31, 0.05, 0, 0, 0.25, '#ffb3ca'); for (const s of [-1, 1]) k.sph(0.075, s * 0.12, 0, 0.25, '#b8456a', { s: [1, 1.5, 0.5] }); }
  if (style === 2) { k.cyl(0.02, 0.19, 0.95, 0, 0, 0.45, '#ff8a2a', { rx: PI / 2 }); for (const z of [0.2, 0.42, 0.62]) k.tor(0.18 * (1 - z / 1.0), 0.018, 0, 0, z, '#d9651a'); }
  if (style === 3) { k.sph(0.17, 0, 0, 0.08, '#3a2a2a', { s: [1.35, 0.9, 1] }); for (const s of [-1, 1]) for (const a of [-0.2, 0.05, 0.3]) k.cyl(0.018, 0.018, 0.55, s * 0.55, a * 0.45 - 0.05, 0.08, '#3a2a2a', { rz: PI / 2 + s * a }); }
  if (style === 4) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.sph(0.17, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0.06, i % 2 ? '#ff7ab8' : '#ff9fd0', { s: [1, 1, 0.55] }); } k.sph(0.16, 0, 0, 0.13, '#ffd23f'); }
  k.mesh(g, plastic); return g;
}
// ================= くち =================
export function mkMouth(style) {
  const g = new THREE.Group(), m = { g, style }, duck = style === 3;
  m.line = node(g); const arc = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.062, 8, 26, PI).rotateZ(PI), pupilM); arc.position.y = 0.18; m.line.add(arc);
  m.open = node(g); // ひらいた くち（y を のばす）
  kit().sph(0.42, 0, 0, 0, HOT, { s: [1, 0.72, 0.3] }).sph(0.24, 0, -0.14, 0.07, '#ff7a8f', { s: [1.1, 0.55, 0.4] }).mesh(m.open, plastic).castShadow = false;
  if (style === 1) { const t = kit(); for (const s of [-1, 1]) t.box(0.19, 0.24, 0.09, s * 0.105, -0.24, 0.1, '#ffffff', { r: 0.04 }); m.deco = t.mesh(g); }
  if (style === 2) { m.deco = kit().sph(0.17, 0.1, -0.28, 0.1, '#ff5f7f', { s: [1, 1.45, 0.45] }).box(0.025, 0.26, 0.02, 0.1, -0.38, 0.17, '#d43a5c', { r: 0.01 }).mesh(g); }
  if (style === 4) { const t = kit(); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) t.sph(0.15 - i * 0.019, s * (0.1 + i * 0.12), 0.24 - Math.sin(i / 5 * PI) * 0.07 + (i > 3 ? (i - 3) * 0.06 : 0), 0.13, '#7a4526'); m.deco = t.mesh(g); }
  if (duck) { m.up = kit().sph(0.42, 0, 0.05, 0.16, '#ffa21a', { s: [1.1, 0.32, 0.95] }).sph(0.03, -0.1, 0.17, 0.32, '#b8620a').sph(0.03, 0.1, 0.17, 0.32, '#b8620a').mesh(g); m.dn = node(g); kit().sph(0.36, 0, -0.06, 0.12, '#ff8a1a', { s: [1.05, 0.26, 0.9] }).mesh(m.dn); }
  m.set = (curve, open) => {
    const o = clamp(open, 0, 1.3);
    if (duck) { m.line.visible = false; m.open.visible = o > 0.12; m.open.scale.set(0.8, o * 0.8 + 0.01, 1); m.open.position.y = -0.1 - o * 0.08; m.dn.rotation.x = o * 0.75; m.dn.position.y = -o * 0.2; return; }
    m.line.visible = o < 0.14; m.open.visible = !m.line.visible; m.open.scale.set(0.8 + Math.max(0, curve) * 0.35, 0.25 + o * 0.95, 1);
    m.line.rotation.z = curve < 0 ? PI : 0; m.line.position.y = curve < 0 ? -0.16 : 0.02; m.line.scale.set(1, Math.max(0.1, Math.abs(curve)), 1);
    if (style === 2) m.deco.position.y = -o * 0.12;
    if (style === 1) m.deco.position.y = o * 0.32 + (curve < 0 ? 0.22 : 0);
  };
  m.set(0.8, 0); return m;
}
// ================= ぼうし =================
export function mkHat(style) {
  const g = new THREE.Group(), k = kit();
  if (style === 0) { k.cyl(0.62, 0.55, 0.42, 0, 0.2, 0, '#ffc21a', { seg: 28 }).cyl(0.64, 0.6, 0.12, 0, 0.06, 0, '#e8394a', { seg: 28 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; k.cyl(0.01, 0.2, 0.42, Math.cos(a) * 0.52, 0.6, Math.sin(a) * 0.52, '#ffc21a').sph(0.09, Math.cos(a) * 0.52, 0.83, Math.sin(a) * 0.52, ['#ff5a7a', '#38a8ff', '#5fd04a'][i % 3]); } }
  if (style === 1) { for (const s of [-1, 1]) k.sph(0.5, 0.05, 0.38, s * 0.52, '#ff4d8d', { s: [0.42, 0.78, 1], rx: s * 0.25 }).sph(0.22, 0.2, 0.36, s * 0.45, '#ff8fb8', { s: [0.5, 0.7, 1.2] }); k.sph(0.24, 0.12, 0.36, 0, '#ffd23f'); }
  if (style === 2) { k.cyl(0.02, 0.55, 1.25, 0, 0.62, 0, '#38c8ff', { seg: 28 }).sph(0.19, 0, 1.28, 0, '#ffd23f'); for (let i = 0; i < 12; i++) { const h = 0.12 + i * 0.08, a = i * 2.4, r = 0.55 * (1 - h / 1.27); k.sph(0.085, Math.cos(a) * r, h, Math.sin(a) * r, i % 2 ? '#ffffff' : '#ff5a7a'); } }
  if (style === 3) for (const s of [-1, 1]) k.sph(0.3, 0, 0.75, s * 0.42, '#ffffff', { s: [0.6, 2.7, 0.95], rx: s * 0.16 }).sph(0.19, 0.11, 0.75, s * 0.42, '#ffa8c4', { s: [0.5, 3.1, 0.8], rx: s * 0.16 });
  if (style === 4) { k.cyl(0.98, 1.02, 0.1, 0, 0.05, 0, '#f2cf7a', { seg: 30 }).geo(new THREE.SphereGeometry(0.58, 24, 10, 0, TAU, 0, PI / 2), 0, 0.08, 0, '#f7dc92').cyl(0.6, 0.6, 0.17, 0, 0.17, 0, '#e8394a', { seg: 28 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.sph(0.1, 0.63, 0.24 + Math.sin(a) * 0.12, Math.cos(a) * 0.12, '#ffffff'); } k.sph(0.08, 0.7, 0.24, 0, '#ffd23f'); }
  k.mesh(g); return g;
}

// ================= のりもの =================
const WIN = '#bfeaff', LAMP = '#fff3a8';
const lampsF = (k, x, y, z) => { for (const s of [-1, 1]) k.cyl(0.2, 0.2, 0.12, x, y, s * z, '#f4f6f8', { ax: 'x' }).sph(0.16, x + 0.05, y, s * z, LAMP, { s: [0.5, 1, 1] }); return k; };
// f: かおの めん（x）と いち。u は みぎ、v は うえ。eye/nose/mouth は さいしょの ばしょ
const MODELS = {
  bus() {
    const c = { col: '#ffc52e', nose: '#ff6a3d', wheels: [], f: { x: 1.92, e: 0.56, ev: 2.32, r: 0.47, nv: 1.68, mv: 1.18, cu: 0.93, cv: 1.5, box: [0.95, 0.95, 2.75] }, hat: [0.9, 3.28, 0], roof: { y: 3.24, x: [-1.7, -0.55, 0.6] } };
    c.build = (b) => {
      const k = kit(); rb(k, 4.5, 2.65, 2.5, -0.33, 0.52, 0, '#ffc52e', 0.52); rb(k, 4.1, 0.42, 2.1, -0.4, 2.92, 0, '#36c9a2', 0.2); rb(k, 4.56, 0.36, 2.56, -0.33, 0.72, 0, '#ffffff', 0.17);
      rb(k, 0.2, 1.06, 2.05, 1.86, 1.88, 0, WIN, 0.09); rb(k, 0.26, 0.3, 2.3, 1.88, 0.5, 0, '#36c9a2', 0.12); lampsF(k, 1.98, 0.92, 0.98);
      for (const s of [-1, 1]) { for (const x of [-1.95, -1.05, -0.15]) rb(k, 0.74, 0.8, 0.12, x, 1.85, s * 1.22, WIN, 0.05); rb(k, 0.72, 1.75, 0.12, 0.82, 0.9, s * 1.22, '#e8fbff', 0.05); k.box(0.05, 1.7, 0.14, 0.82, 0.92, s * 1.23, '#36c9a2', { r: 0.02 }); k.sph(0.24, 1.55, 2.75, s * 1.5, '#36c9a2', { s: [0.5, 1.2, 0.9] }).cyl(0.05, 0.05, 0.3, 1.55, 2.75, s * 1.32, '#59616f', { ax: 'z' }); }
      k.mesh(b); for (const x of [1.05, -1.65]) for (const s of [-1, 1]) c.wheels.push(wheel(b, 0.52, 0.38, x, s * 1.1, '#36c9a2'));
    }; return c;
  },
  fire() {
    const c = { col: '#f0342f', nose: '#ffd23f', wheels: [], f: { x: 1.97, e: 0.54, ev: 2.3, r: 0.46, nv: 1.66, mv: 1.16, cu: 0.92, cv: 1.48, box: [0.95, 0.95, 2.7] }, hat: [1.0, 3.3, 0], roof: { y: 2.62, x: [-2.15, -1.2, -0.25] } };
    c.build = (b) => {
      const k = kit(); rb(k, 1.95, 2.6, 2.5, 1.0, 0.5, 0, '#f0342f', 0.5); rb(k, 3.0, 1.95, 2.4, -1.3, 0.55, 0, '#e02a2a', 0.25); rb(k, 3.05, 0.3, 2.46, -1.3, 1.1, 0, '#ffffff', 0.12); rb(k, 0.18, 1.0, 2.0, 1.92, 1.86, 0, WIN, 0.08); rb(k, 0.3, 0.34, 2.45, 1.9, 0.46, 0, '#f4f6f8', 0.14); lampsF(k, 2.02, 0.95, 0.98);
      for (const s of [-1, 1]) { rb(k, 0.8, 0.8, 0.12, 0.95, 1.85, s * 1.22, WIN, 0.05); for (const x of [-2.2, -1.3, -0.4]) rb(k, 0.76, 0.66, 0.1, x, 1.55, s * 1.19, '#c9d0d8', 0.04); k.tor(0.24, 0.09, -0.4, 1.86, s * 1.26, '#ffd23f'); }
      for (const z of [-0.95, -0.4]) k.box(3.9, 0.12, 0.12, -0.75, 2.95, z, '#dfe5ea', { r: 0.04 }); for (let i = 0; i < 9; i++) k.box(0.1, 0.09, 0.55, -2.5 + i * 0.44, 2.97, -0.68, '#dfe5ea', { r: 0.03 }); k.box(0.2, 0.6, 0.6, -2.1, 2.42, -0.68, '#59616f');
      k.mesh(b); c.lampB = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10), new THREE.MeshStandardMaterial({ color: '#3a8cff', emissive: '#2a7cff', emissiveIntensity: 0.3, roughness: 0.2 })); m.position.set(1.0, 3.14, s * 0.85); b.add(m); return m; });
      for (const x of [1.0, -0.95, -2.05]) for (const s of [-1, 1]) c.wheels.push(wheel(b, 0.5, 0.38, x, s * 1.08, '#f4f6f8'));
    }; c.anim = (t, on) => c.lampB.forEach((m, i) => { m.material.emissiveIntensity = on ? (Math.sin(t * 9 + i * PI) > 0 ? 2 : 0.1) : 0.3; }); return c;
  },
  digger() {
    const c = { col: '#ff9a1f', nose: '#5fd04a', wheels: [], f: { x: 1.32, e: 0.54, ev: 2.42, r: 0.46, nv: 1.8, mv: 1.32, cu: 0.9, cv: 1.62, box: [0.92, 1.1, 2.8] }, hat: [0.35, 3.25, 0.1] };
    c.build = (b) => {
      const k = kit(); for (const s of [-1, 1]) { rb(k, 3.5, 0.85, 0.62, -0.1, 0, s * 0.95, '#2b2f38', 0.42); for (const x of [-1.2, -0.45, 0.3, 1.0]) k.cyl(0.25, 0.25, 0.68, x, 0.42, s * 0.95, '#ffd23f', { ax: 'z' }); }
      k.cyl(0.8, 0.8, 0.3, -0.1, 0.82, 0, '#59616f'); rb(k, 2.0, 2.25, 2.35, 0.35, 0.95, 0, '#ff9a1f', 0.45); rb(k, 1.5, 1.35, 2.3, -1.0, 0.95, 0, '#e87a0a', 0.35); rb(k, 0.16, 0.95, 1.9, 1.28, 2.0, 0, WIN, 0.07); rb(k, 0.95, 0.85, 0.12, 0.35, 1.95, 1.15, WIN, 0.05); k.cyl(0.12, 0.12, 0.7, -1.2, 2.55, 0.5, '#59616f'); lampsF(k, 1.36, 1.22, 0.92);
      k.mesh(b); const arm = (p, L, w, col) => { const g = node(p); kit().box(L + 0.3, w, w * 0.85, L / 2, 0, 0, col, { r: 0.1, mid: 1 }).cyl(w * 0.62, w * 0.62, w, 0, 0, 0, '#59616f', { ax: 'z' }).mesh(g); return g; };
      c.a1 = arm(b, 2.1, 0.46, '#ffb52e'); c.a1.position.set(-0.3, 2.2, -1.42); c.a2 = arm(c.a1, 1.7, 0.36, '#ffc84a'); c.a2.position.x = 2.1;
      c.bk = node(c.a2, 1.7, 0, 0); const q = kit().box(0.16, 0.8, 0.95, 0.05, -0.75, 0, '#8892a0', { r: 0.05 }).box(0.8, 0.15, 0.95, 0.4, -0.78, 0, '#8892a0', { r: 0.05 }); for (const s of [-1, 1]) q.box(0.7, 0.6, 0.09, 0.36, -0.75, s * 0.44, '#aab3bf', { r: 0.04 }); for (const z of [-0.3, 0, 0.3]) q.cyl(0.02, 0.09, 0.3, 0.9, -0.7, z, '#f4f6f8', { rz: -PI / 2 }); q.mesh(c.bk);
    }; c.anim = (t, on) => { const w = on ? 1 : 0.15; c.a1.rotation.z = 0.95 + Math.sin(t * (on ? 7 : 1.4)) * 0.22 * w; c.a2.rotation.z = -1.2 + Math.sin(t * (on ? 7 : 1.4) + 1) * 0.5 * w; c.bk.rotation.z = -0.4 + Math.sin(t * (on ? 9 : 1.1)) * 0.5 * w; }; return c;
  },
  patrol() {
    const c = { col: '#f7f8fb', lid: '#c8b2ff', nose: '#ff7ab8', wheels: [], f: { x: 2.0, e: 0.58, ev: 2.02, r: 0.46, nv: 1.5, mv: 1.05, cu: 0.98, cv: 1.35, box: [0.98, 0.9, 2.25] }, hat: [-0.35, 3.05, 0], roof: { y: 3.0, x: [-1.55, -0.6, 0.3] } };
    c.build = (b) => {
      const k = kit(); rb(k, 4.6, 1.62, 2.6, -0.3, 0.45, 0, '#f7f8fb', 0.5); rb(k, 4.64, 0.62, 2.64, -0.3, 0.42, 0, '#7a55d8', 0.28); rb(k, 2.9, 1.3, 2.3, -0.6, 1.65, 0, '#f7f8fb', 0.45); rb(k, 0.3, 0.78, 1.9, 0.78, 1.95, 0, WIN, 0.13, { rz: 0.12 });
      for (const s of [-1, 1]) { for (const x of [-1.3, -0.25]) rb(k, 0.92, 0.72, 0.12, x, 1.98, s * 1.12, WIN, 0.05); k.geo(new THREE.ExtrudeGeometry(starShape(0.42, 0.2), { depth: 0.08, bevelEnabled: false }), -0.55, 1.42, s * 1.3 - 0.04, '#ffd23f'); } lampsF(k, 2.02, 0.95, 1.02);
      k.box(0.3, 0.14, 1.5, 0.35, 2.93, 0, '#59616f'); k.mesh(b); c.lampB = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 10), new THREE.MeshStandardMaterial({ color: s > 0 ? '#ff4a5a' : '#3a8cff', emissive: s > 0 ? '#ff2a3a' : '#2a7cff', emissiveIntensity: 0.3, roughness: 0.2 })); m.scale.z = 1.4; m.position.set(0.35, 3.12, s * 0.42); b.add(m); return m; });
      for (const x of [1.15, -1.7]) for (const s of [-1, 1]) c.wheels.push(wheel(b, 0.52, 0.38, x, s * 1.14, '#ffd23f'));
    }; c.anim = (t, on) => c.lampB.forEach((m, i) => { m.material.emissiveIntensity = on ? (Math.sin(t * 9 + i * PI) > 0 ? 2 : 0.1) : 0.3; }); return c;
  },
  mixer() {
    const c = { col: '#7ed957', nose: '#ff8a2a', wheels: [], f: { x: 2.12, e: 0.54, ev: 2.26, r: 0.46, nv: 1.62, mv: 1.13, cu: 0.92, cv: 1.45, box: [0.93, 0.92, 2.65] }, hat: [1.35, 3.12, 0] };
    c.build = (b) => {
      const k = kit(); rb(k, 1.75, 2.6, 2.45, 1.25, 0.48, 0, '#7ed957', 0.5); rb(k, 3.6, 0.4, 1.7, -0.9, 0.55, 0, '#3c424e', 0.15); rb(k, 0.18, 1.0, 1.95, 2.06, 1.82, 0, WIN, 0.08); rb(k, 0.28, 0.32, 2.4, 2.05, 0.46, 0, '#ffffff', 0.13); lampsF(k, 2.16, 0.92, 0.96); for (const s of [-1, 1]) rb(k, 0.72, 0.8, 0.12, 1.25, 1.8, s * 1.2, WIN, 0.05); k.box(0.3, 1.5, 1.3, -2.2, 0.8, 0, '#59616f'); k.mesh(b);
      const tl = node(b, -0.95, 2.05, 0); tl.rotation.z = -0.2; c.drum = node(tl); const d = kit().cyl(1.18, 0.75, 1.05, 0.95, 0, 0, '#ffffff', { ax: 'x', rz: PI / 2, seg: 30 }).cyl(1.18, 1.18, 0.75, 0.06, 0, 0, '#ff8fc0', { ax: 'x', seg: 30 }).cyl(1.18, 0.6, 1.25, -0.94, 0, 0, '#ffffff', { ax: 'x', seg: 30 });
      for (let i = 0; i < 24; i++) { const t = i / 23, x = lerp(1.3, -1.45, t), r = x > 0.43 ? lerp(1.18, 0.78, (x - 0.43) / 1.05) : x > -0.32 ? 1.18 : lerp(1.18, 0.6, (-0.32 - x) / 1.25), a = t * TAU * 1.4; for (const s of [0, PI]) d.sph(0.14, x, Math.cos(a + s) * r, Math.sin(a + s) * r, i % 2 ? '#38a8ff' : '#ffd23f'); }
      d.mesh(c.drum); for (const x of [1.2, -0.85, -1.85]) for (const s of [-1, 1]) c.wheels.push(wheel(b, 0.5, 0.36, x, s * 1.05, '#ff8fc0'));
    }; c.anim = (t, on, dt) => { c.drum.rotation.x += dt * (on ? 5 : 0.7); }; return c;
  },
  heli() {
    const R = 1.62, cx = 0.35, cy = 2.0;
    const c = { col: '#ff86b3', nose: '#ffd23f', wheels: [], fly: true, f: { x: cx, e: 0.52, ev: 2.42, r: 0.46, nv: 1.85, mv: 1.35, cu: 1.0, cv: 1.72, box: [0.95, 1.1, 2.85], surf: (u, v) => Math.sqrt(Math.max(0.4, R * R - u * u - (v - cy) ** 2)) }, hat: [0.95, 3.38, 0] };
    c.build = (b) => {
      const k = kit().geo(new THREE.SphereGeometry(R, 48, 32), cx, cy, 0, '#ff86b3'); rb(k, 2.7, 0.55, 0.5, -2.1, 2.05, 0, '#ff86b3', 0.22); k.box(0.5, 1.1, 0.16, -3.25, 2.1, 0, '#ffffff', { r: 0.07, rz: 0.2 }).cyl(0.13, 0.17, 0.5, cx - 0.35, cy + R + 0.1, 0, '#59616f');
      for (const s of [-1, 1]) { rb(k, 3.0, 0.2, 0.22, 0.2, 0.05, s * 0.95, '#ffffff', 0.09); for (const x of [-0.5, 0.9]) k.cyl(0.07, 0.07, 0.75, x, 0.5, s * 0.85, '#dfe5ea', { rx: s * -0.3 }); k.sph(0.5, cx - 0.35, cy + 0.35, s * 1.25, WIN, { s: [1.1, 1, 0.5] }); }
      k.tor(R * 0.985, 0.09, cx, cy, 0, '#ffffff', { ry: 0 }); k.mesh(b); c.rot = node(b, cx - 0.35, cy + R + 0.4, 0); const q = kit().sph(0.2, 0, 0, 0, '#ffd23f'); for (let i = 0; i < 4; i++) q.box(2.3, 0.07, 0.34, Math.cos(i * PI / 2) * 1.2, 0, -Math.sin(i * PI / 2) * 1.2, i % 2 ? '#38c8ff' : '#ffffff', { r: 0.03, ry: i * PI / 2 }); q.mesh(c.rot);
      c.tr = node(b, -3.3, 2.75, 0.2); kit().box(0.12, 1.0, 0.05, 0, 0, 0, '#38c8ff', { mid: 1 }).box(1.0, 0.12, 0.05, 0, 0, 0, '#38c8ff', { mid: 1 }).mesh(c.tr);
    }; c.anim = (t, on, dt, move) => { const w = move || on ? 22 : 2.5; c.rot.rotation.y += dt * w; c.tr.rotation.z += dt * w; }; return c;
  },
};
export const CARS = Object.keys(MODELS);
export const VOICE = { bus: [262, 1.25], fire: [330, 1.5], digger: [196, 0.85], patrol: [392, 1.7], mixer: [220, 1.0], heli: [440, 1.9] };

const MOODS = { // lid とじ / tilt / arc 1=にこ 0=ねむ / curve くち / open
  normal: [0.06, 0, 1, 0.8, 0], sad: [0.36, 0.42, 1, -0.7, 0], cry: [0.5, 0.5, 1, -1, 0.45], hungry: [0.3, 0.3, 1, -0.45, 0], sleep: [1, 0, 0, 0.25, 0.16], cold: [0.34, 0.25, 1, -0.55, 0], happy: [1, 0, 1, 1, 0.75], joy: [0, 0, 1, 1, 0.8], ah: [0, 0, 1, 0.4, 1.15], tickle: [1, 0, 1, 1, 0.95], pre: [0.62, -0.2, 1, -0.2, 0.7], wow: [0, 0, 1, -0.3, 0.6], squint: [0.55, -0.15, 1, -0.6, 0], yum: [1, 0, 1, 0.9, 0], sing: [0.0, 0, 1, 0.7, 0.6],
};
export function mkCar(id, look) {
  const c = MODELS[id](); c.id = id; c.g = new THREE.Group(); c.b = node(c.g); c.build(c.b);
  c.solid = []; c.b.traverse(o => { if (o.isMesh) c.solid.push(o); }); // どろや ゆきを つける めん
  const f = c.f, F = c.face = node(c.b, f.x, 0, 0); F.rotation.y = PI / 2;
  const surf = (u, v) => f.surf ? f.surf(u, v) : 0; c.surf = surf;
  const ck = kit(); for (const s of [-1, 1]) ck.sph(0.21, s * f.cu, f.cv, surf(f.cu, f.cv), PINK, { s: [1, 0.8, 0.35], ry: f.surf ? s * 0.6 : 0 }); ck.mesh(F).castShadow = false;
  c.look = look || { eyes: [[0, -f.e, f.ev], [0, f.e, f.ev]], nose: [0, 0, f.nv], mouth: [0, 0, f.mv], hat: -1 };
  c.parts = node(F); c.hatN = node(c.b, ...c.hat); c.eyes = []; c.S = { lid: 0, tilt: 0, curve: 0.8, open: 0, lx: 0, ly: 0 }; c.mood = 'normal'; c.gaze = [0, 0]; c.blink = 1; c.talk = 0; c.t = Math.random() * 0; c.sq = 0; c.sv = 0; c.on = 0;
  const put = (g, u, v, z = 0) => { g.position.set(u, v, surf(u, v) + z); if (f.surf) g.rotation.set(-Math.asin(clamp((v - 2) / 1.7, -0.9, 0.9)) * 0.8, Math.asin(clamp(u / 1.7, -0.9, 0.9)) * 0.8, 0); c.parts.add(g); };
  c.put = put;
  c.build2 = () => { // look の とおりに かおを つくりなおす
    c.parts.clear(); c.hatN.clear(); c.eyes = []; c.noseG = c.mouth = null; const L = c.look;
    for (const e of L.eyes) if (e) { const q = mkEye(e[0], f.r, c.lid || c.col); q.side = e[1] < 0 ? -1 : 1; put(q.g, e[1], e[2], 0.06); c.eyes.push(q); }
    if (L.nose) { c.noseG = mkNose(L.nose[0], c.nose); put(c.noseG, L.nose[1], L.nose[2], 0.03); }
    if (L.mouth) { c.mouth = mkMouth(L.mouth[0]); put(c.mouth.g, L.mouth[1], L.mouth[2], 0.06); }
    if (L.hat >= 0) c.hatN.add(mkHat(L.hat));
    toon(c.parts, true); toon(c.hatN, true);
  }; c.build2(); toon(c.b, true);
  c.jolt = (v = 3) => { c.sv -= v; };
  c.tick = (t, dt, roll = 0) => {
    const m = MOODS[c.mood] || MOODS.normal, S = c.S, k = 1 - Math.exp(-dt * 13);
    c.blink -= dt; if (c.blink < -0.13) c.blink = 1.6 + (Math.sin(t * 7.7 + c.f.x * 9) + 1) * 1.4;
    S.lid += (m[0] - S.lid) * k; S.tilt += (m[1] - S.tilt) * k; S.curve += (m[3] - S.curve) * k;
    let op = m[4]; if (c.mood === 'sleep') op += Math.sin(t * 2.2) * 0.14; if (c.mood === 'tickle' || c.mood === 'happy') op += Math.sin(t * 24) * 0.14; if (c.mood === 'sing') op = 0.25 + Math.max(0, c.talk) * 1.0; else if (c.talk > 0) op = Math.max(op, 0.3 + Math.abs(Math.sin(t * 15)) * 0.6);
    c.talk = Math.max(0, c.talk - dt * (c.mood === 'sing' ? 3 : 1)); S.open += (op - S.open) * (1 - Math.exp(-dt * 20));
    S.lx += (c.gaze[0] - S.lx) * k * 0.7; S.ly += (c.gaze[1] - S.ly) * k * 0.7;
    const lid = c.blink < 0 && m[0] < 0.9 ? 1 : S.lid; for (const e of c.eyes) e.set(lid, -e.side * S.tilt, c.blink < 0 && m[0] < 0.9 ? 0 : m[2], S.lx, S.ly);
    if (c.mouth) c.mouth.set(S.curve, S.open);
    c.sv += (-c.sq * 190 - c.sv * 11) * dt; c.sq = clamp(c.sq + c.sv * dt, -0.3, 0.3); c.b.scale.set(1 - c.sq * 0.5, 1 + c.sq, 1 - c.sq * 0.5);
    for (const w of c.wheels) w.rotation.z -= roll / w.userData.r; if (c.anim) c.anim(t, c.on, dt, c.move);
  }; return c;
}
// ================= おきゃくさん =================
export const ANIMALS = 6;
export function mkAnimal(i) {
  const [c, belly] = [['#a5662e', '#e8c49a'], ['#ffb3cc', '#ffffff'], ['#5fc94f', '#d6f5b8'], ['#6fb2f5', '#d6eaff'], ['#ffd23f', '#fff3c0'], ['#f59a3a', '#ffe6c4']][i], g = new THREE.Group(), k = kit();
  k.sph(0.42, 0, 0.42, 0, c, { s: [0.95, 1.05, 0.9] }).sph(0.3, 0, 0.4, 0.17, belly, { s: [0.9, 1, 0.8] }).sph(0.46, 0, 1.08, 0, c); for (const s of [-1, 1]) k.sph(0.13, s * 0.2, 0.06, 0.12, c).sph(0.09, s * 0.29, 0.98, 0.36, PINK, { s: [1, 0.8, 0.5] });
  const ey = i === 2 ? 1.45 : 1.16; for (const s of [-1, 1]) { if (i === 2) k.sph(0.19, s * 0.24, 1.44, 0.02, c); k.sph(0.12, s * 0.19, ey, i === 2 ? 0.14 : 0.36, '#ffffff').sph(0.075, s * 0.18, ey, i === 2 ? 0.225 : 0.445, DARK); }
  if (i === 0) for (const s of [-1, 1]) k.sph(0.17, s * 0.34, 1.44, 0, c).sph(0.1, s * 0.34, 1.44, 0.11, belly);
  if (i === 1) for (const s of [-1, 1]) k.sph(0.15, s * 0.18, 1.8, 0, c, { s: [0.75, 2.6, 0.6] }).sph(0.09, s * 0.18, 1.8, 0.07, '#ff8fb0', { s: [0.7, 3, 0.6] });
  if (i === 3) { for (const s of [-1, 1]) k.sph(0.34, s * 0.55, 1.12, -0.05, c, { s: [0.8, 1, 0.3] }).sph(0.22, s * 0.55, 1.12, 0.04, PINK, { s: [0.8, 1, 0.3] }); for (let j = 0; j < 5; j++) k.sph(0.12 - j * 0.01, 0, 0.98 - j * 0.09, 0.46 + Math.sin(j * 0.7) * 0.13, c); }
  if (i === 4) k.cyl(0.01, 0.13, 0.26, 0, 1.0, 0.55, '#ff8a1a', { rx: PI / 2 }).sph(0.08, 0, 1.58, 0, '#ff8a1a', { s: [0.6, 1.4, 0.6] });
  if (i === 5) for (const s of [-1, 1]) k.cyl(0.01, 0.19, 0.38, s * 0.29, 1.5, 0, c, { rz: -s * 0.25 });
  if (i === 0 || i === 5) k.sph(0.18, 0, 0.98, 0.38, belly, { s: [1.1, 0.75, 0.6] }).sph(0.06, 0, 1.05, 0.5, DARK); if (i === 1) k.sph(0.06, 0, 1.04, 0.45, '#ff5a8a');
  if (i !== 3 && i !== 4) k.tor(0.09, 0.02, 0, i === 2 ? 1.05 : 0.93, i === 2 ? 0.44 : 0.47, DARK, { rz: PI, s: [1, i === 2 ? 1.6 : 0.8, 0.5] });
  k.mesh(g);
  const arm = [-1, 1].map(s => { const a = node(g, s * 0.36, 0.62, 0.05); kit().sph(0.11, 0, 0.17, 0, c, { s: [0.9, 2, 0.9] }).mesh(a); return a; });
  toon(g, true); return { g, i, wave(t, on) { arm.forEach((a, j) => { a.rotation.z = (j ? -1 : 1) * (on ? 0.45 + Math.sin(t * 11 + j) * 0.4 : 2.3); }); } };
}
