// ゆうえんちの せかい: そら・じめん・ひろば・4つの アトラクションの たてもの・🎡 かんらんしゃ・💨 ぶっとばしの ぶたい・き・みなみの もん
// hiroba.html（ひろば）と daikanran.html（🎡 に のって ゆうえんちを みわたす）で おなじ ものを つかう
// h: { scene, emojiTex, NPC_AV, wheelAnim（false なら 🎡 は よびだしがわが まわす）, arenaAnim（false なら 💨 の ぶたいの ちいさな どうぶつを ださない） }
// 💨 ぶっとばし: いけの まんなかに たつ まるい ぶたい（c: ばしょ、H: ぶたいの たかさ、R: はんけい、POOL: いけの はんけい）
export const ARENA = { c: [-32, 0, 22], H: 4.2, R: 7.5, POOL: 12.5 };
export const WHEEL = { c: [30, 0, 20], R: 14, HUB: 17.2, N: 16, HANG: 1.5, ZOFF: 1.8 }; // 🎡 の ばしょ・はんけい・じくの たかさ・ゴンドラの かず
// うごかない メッシュを まとめて えがく かいすうを へらす（いろは ちょうてんに やきこむ）
// roots の したに ある メッシュを、おなじ おやの なかで しつかん・かげが おなじ もの ごとに 1つに する。
// userData.dyn の ついた もの（うごく もの）と その こどもは そのまま。テクスチャ・とうめい・インスタンスも そのまま
export function mergeStatic(THREE, roots) {
  const m3 = new THREE.Matrix3(), v = new THREE.Vector3(), rel = new THREE.Matrix4(), inv = new THREE.Matrix4();
  const keyOf = (m, o) => [m.type, m.roughness, m.metalness, m.flatShading, m.side, m.fog, m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, o.castShadow, o.receiveShadow].join('|');
  const ok = (o) => o.isMesh && !o.isInstancedMesh && !o.userData.dyn && o.visible && !o.material.map && !o.material.transparent && !Array.isArray(o.material) && o.geometry.attributes.normal;
  let before = 0, after = 0;
  const visit = (parent) => {
    parent.updateMatrixWorld(true);
    inv.copy(parent.matrixWorld).invert();
    const groups = new Map();
    for (const o of [...parent.children]) {
      if (o.userData.dyn) continue;
      if (ok(o)) { const k = keyOf(o.material, o); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
      else if (o.isGroup || (o.isObject3D && !o.isMesh && !o.isSprite && !o.isLight && o.children.length)) visit(o);
    }
    for (const list of groups.values()) {
      before += list.length;
      if (list.length < 2) { after++; continue; }
      const P = [], N = [], C = [], I = []; let base = 0;
      for (const o of list) {
        const g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, ca = g.attributes.color, mc = o.material.color;
        rel.multiplyMatrices(inv, o.matrixWorld); m3.getNormalMatrix(rel);
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i).applyMatrix4(rel); P.push(v.x, v.y, v.z);
          v.fromBufferAttribute(na, i).applyMatrix3(m3).normalize(); N.push(v.x, v.y, v.z);
          if (ca && o.material.vertexColors) C.push(ca.getX(i) * mc.r, ca.getY(i) * mc.g, ca.getZ(i) * mc.b); else C.push(mc.r, mc.g, mc.b);
        }
        // うらがえった（スケールが マイナス）ときは さんかくの むきを もどす
        const flip = rel.determinant() < 0;
        const idx = g.index ? g.index.array : null, n = idx ? idx.length : pa.count;
        for (let i = 0; i < n; i += 3) { const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2; if (flip) I.push(base + a, base + c, base + b); else I.push(base + a, base + b, base + c); }
        base += pa.count;
        parent.remove(o); g.dispose(); o.material.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      geo.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      geo.computeBoundingSphere();
      const m0 = list[0].material, mat = new (m0.constructor)({ color: '#ffffff', vertexColors: true, side: m0.side, fog: m0.fog });
      if (m0.isMeshStandardMaterial) { Object.assign(mat, { roughness: m0.roughness, metalness: m0.metalness, flatShading: m0.flatShading, emissiveIntensity: m0.emissiveIntensity }); mat.emissive.copy(m0.emissive); }
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow;
      parent.add(mesh); after++;
    }
  };
  for (const r of roots) visit(r);
  return { before, after };
}
export function buildPark(THREE, h) {
  const { scene, emojiTex, NPC_AV } = h;
  const kids0 = new Set(scene.children);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash = (n) => { let t = (n * 0x9E3779B1) >>> 0; t ^= t >>> 15; t = Math.imul(t, 0x85EBCA77) >>> 0; t ^= t >>> 13; return (t >>> 0) / 4294967296; };
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
  function add(m, x, y, z, shadow = true) { m.position.set(x, y, z); if (shadow) { m.castShadow = true; m.receiveShadow = true; } scene.add(m); return m; }
  function box(w, h, d, color, x, y, z, o) { return add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o)), x, y, z); }
  function cyl(rt, rb, h, color, x, y, z, seg = 12, o) { return add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o)), x, y, z); }
  function sprite(e, x, y, z, s = 1, bg = null) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(THREE, e, null, bg), transparent: true })); sp.position.set(x, y, z); sp.scale.set(s, s, s); scene.add(sp); return sp; }
  void lerp;
  // ================= ひかり・そら・じめん =================
  scene.add(new THREE.HemisphereLight('#ffffff', '#5aa04a', 1.3));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.3);
  sun.position.set(30, 60, 40); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 });
  sun.target.position.set(0, 0, -8); scene.add(sun, sun.target);
  {
    const g = new THREE.SphereGeometry(300, 32, 16), col = [], top = new THREE.Color('#58b4ff'), hor = new THREE.Color('#e6f7ff'), c = new THREE.Color();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = clamp(p.getY(i) / 300, 0, 1); c.copy(hor).lerp(top, Math.pow(k, 0.6)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
    const gg = new THREE.PlaneGeometry(500, 500, 50, 50); gg.rotateX(-Math.PI / 2);
    const cc = [], a = new THREE.Color('#7fcf64'), b = new THREE.Color('#5fb44c');
    const pp = gg.attributes.position; for (let i = 0; i < pp.count; i++) { c.copy(a).lerp(b, hash(i * 5 + 1)); cc.push(c.r, c.g, c.b); }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    const ground = new THREE.Mesh(gg, mat('#ffffff', { vertexColors: true, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
  }
  // ひろば（まるい いしだたみ）と もようの わ
  {
    const pl = new THREE.Mesh(new THREE.CircleGeometry(15, 64), mat('#f1dfb8', { roughness: 1 })); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.02; pl.receiveShadow = true; scene.add(pl);
    for (const [r0, r1, c] of [[5.2, 6.0, '#e9b872'], [10.5, 11.1, '#e9b872'], [14.6, 15.2, '#d99a5a']]) { const r = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64), mat(c, { roughness: 1 })); r.rotation.x = -Math.PI / 2; r.position.y = 0.03; r.receiveShadow = true; scene.add(r); }
  }

  // ================= アトラクション の ばしょ =================
  // gate: いりぐち（ここに ついたら なかへ）、lm: たてものの まんなか、exit: でてくる ところ、q: れつの むき
  const ATTR = [
    { page: 'jetto', e: '🚃', color: '#ff6fa3', dark: '#c4377a', gate: V(-17.2, 0, -12), lm: V(-31, 0, -22), r: 11 },
    { page: 'ikada', e: '🌊', color: '#4fc3f7', dark: '#0277bd', gate: V(-8.9, 0, -19), lm: V(-13, 0, -38), r: 12 },
    { page: 'yashiki', e: '👻', color: '#7e57c2', dark: '#4527a0', gate: V(8.9, 0, -19), lm: V(13, 0, -37), r: 10 },
    { page: 'kaato', e: '🏁', color: '#ff9f1c', dark: '#c47200', gate: V(17.2, 0, -12), lm: V(31, 0, -22), r: 12 },
  { page: 'daikanran', e: '🎡', color: '#ff6fae', dark: '#c4377a', gate: V(16.3, 0, 10.9), lm: V(30, 0, 20), r: 15, noLv: true },
    { page: 'buttobi', e: '💨', color: '#ff7043', dark: '#c63f17', gate: V(-16.3, 0, 10.9), lm: V(ARENA.c[0], 0, ARENA.c[2]), r: 14, noLv: true },
  ];
  for (const a of ATTR) {
    a.out = a.gate.clone().setY(0).normalize();                     // ひろばから そとむき
    a.side = V(-a.out.z, 0, a.out.x);
    a.exit = a.gate.clone().addScaledVector(a.side, 4.2).addScaledVector(a.out, -1.5);
    a.q = []; // れつ（NPC）
    a.adv = 0; a.period = 3.2 + hash(a.page.length * 7) * 2.5;
  }
  // ひろばから いりぐちへの みち
  for (const a of ATTR) {
    const len = a.gate.length() - 13, mid = a.out.clone().multiplyScalar(13 + len / 2);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(4.2, len + 2), mat('#ead2a2', { roughness: 1 }));
    p.rotation.x = -Math.PI / 2; p.rotation.z = Math.atan2(a.out.x, a.out.z) + Math.PI; p.position.set(mid.x, 0.025, mid.z); p.receiveShadow = true; scene.add(p);
  }
  // れつの ばしょ: いりぐちの まえから ひろばの ほうへ、さくに そって ジグザグ
  function qPos(a, i) {
    const row = Math.floor(i / 5), col = i % 5, x = row % 2 ? 4 - col : col;
    return a.gate.clone().addScaledVector(a.out, -1.3 - row * 1.1).addScaledVector(a.side, -1.6 - x * 0.95 + (row % 2 ? 0 : 0)).addScaledVector(a.side, 0);
  }
  // いりぐちの アーチ・かんばん・さく
  const tapables = []; // { obj, a }
  for (const a of ATTR) {
    const g = new THREE.Group();
    const yaw = Math.atan2(a.side.x, a.side.z);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.6, 12), mat('#ffffff')); post.position.set(s * 1.9, 2.3, 0); post.castShadow = true; g.add(post); }
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.3, 10, 28, Math.PI), mat(a.color, { roughness: 0.4 })); arc.position.y = 4.6; arc.castShadow = true; g.add(arc);
    const sign = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshBasicMaterial({ map: emojiTex(THREE, a.e, a.color), transparent: true }));
    sign.position.set(0, 6.3, 0.35); g.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = Math.PI; sign2.position.z = -0.35; g.add(sign2);
    g.position.copy(a.gate); g.rotation.y = yaw + Math.PI / 2; scene.add(g);
    // サインが ひろばを むくように
    g.lookAt(0, 0, 0); g.rotateY(0);
    a.arch = g; tapables.push({ obj: g, a });
    // れつの さく
    const posts = [];
    for (let row = 0; row < 3; row++) for (let c = 0; c <= 5; c++) posts.push(a.gate.clone().addScaledVector(a.out, -0.75 - row * 1.1).addScaledVector(a.side, -1.1 - c * 0.95));
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), mat('#c9a27a'), posts.length), m4 = new THREE.Matrix4();
    posts.forEach((p, k) => { m4.makeTranslation(p.x, 0.45, p.z); pm.setMatrixAt(k, m4); }); pm.castShadow = true; scene.add(pm);
    for (let row = 0; row < 3; row++) {
      const p0 = a.gate.clone().addScaledVector(a.out, -0.75 - row * 1.1).addScaledVector(a.side, -1.1 - 2.5 * 0.95);
      const rope = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 4.9), mat(a.color)); rope.position.set(p0.x, 0.8, p0.z); rope.lookAt(p0.x + a.side.x, 0.8, p0.z + a.side.z); scene.add(rope);
    }
    // でぐちの ちいさな アーチ
    const eg = new THREE.Group();
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 8), mat('#ffffff')); post.position.set(s * 1.1, 1.3, 0); eg.add(post); }
    const ea = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.13, 8, 20, Math.PI), mat('#8fce73')); ea.position.y = 2.6; eg.add(ea);
    eg.position.copy(a.exit).addScaledVector(a.out, 1.2); eg.lookAt(0, 0, 0); scene.add(eg);
  }

  // ================= たてもの（とおくから みても わかる ように おおきく） =================
  const anim = [];
  // 🚃 ジェットコースター: たてに まわる ループ と レール、カートが ぐるぐる
  {
    const a = ATTR[0], c = a.lm, g = new THREE.Group(); g.position.copy(c); scene.add(g); a.lmG = g;
    const loopR = 6, path = [];
    // ながい だえん の コース（すこし たかい）+ ループ
    for (let i = 0; i <= 160; i++) {
      const t = i / 160 * Math.PI * 2;
      path.push(V(Math.cos(t) * 10, 3 + Math.sin(t * 2) * 1.6 + (Math.cos(t) > 0.6 ? 0 : 0), Math.sin(t) * 6));
    }
    const curve = new THREE.CatmullRomCurve3(path, true);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.22, 8, true), mat('#ff3b6b', { roughness: 0.35, metalness: 0.2 })); tube.castShadow = true; g.add(tube);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(loopR, 0.25, 10, 60), mat('#ffd23f', { roughness: 0.35, metalness: 0.2 })); loop.position.set(0, loopR + 1.4, -6.5); loop.castShadow = true; g.add(loop);
    for (let i = 0; i < 16; i++) { const p = curve.getPoint(i / 16); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, p.y, 6), mat('#ffffff')); s.position.set(p.x, p.y / 2, p.z); s.castShadow = true; g.add(s); }
    for (const x of [-4, 4]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7, 8), mat('#ffffff')); s.position.set(x * 0.2, 3.5, -6.5); g.add(s); }
    const cars = [];
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.9), mat(['#ff3b3b', '#3b8bff', '#ffd23f', '#8fce73'][i], { roughness: 0.4 })); b.castShadow = true; b.userData.dyn = true; g.add(b); cars.push(b); }
    const lc = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.9), mat('#ff6fae')); lc.userData.dyn = true; g.add(lc);
    anim.push((t) => {
      cars.forEach((b, i) => { const u = ((t * 0.07 - i * 0.012) % 1 + 1) % 1; const p = curve.getPoint(u), q = curve.getPoint((u + 0.002) % 1); b.position.copy(p).add(V(0, 0.45, 0)); b.lookAt(q.x, q.y + 0.45, q.z); });
      const w = t * 1.6; lc.position.set(0, loopR + 1.4 - Math.cos(w) * loopR, -6.5 + Math.sin(w) * 0); lc.position.x = Math.sin(w) * loopR; lc.rotation.z = w;
    });
    tapables.push({ obj: g, a });
  }
  // 🌊 いかだ: いわやま と たき、いかだが すべりおちる
  {
    const a = ATTR[1], c = a.lm, g = new THREE.Group(); g.position.copy(c); scene.add(g); a.lmG = g;
    const rockM = mat('#b86b48', { flatShading: true, roughness: 0.9 }), rockM2 = mat('#9c5638', { flatShading: true, roughness: 0.9 });
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(5, 8, 13, 9, 3), rockM); mesa.position.y = 6.5; mesa.castShadow = true; mesa.receiveShadow = true; g.add(mesa);
    for (const [x, y, z, sx, sy, sz, m] of [[6, 3, -2, 4, 5, 4, rockM2], [-6, 2.5, -3, 4, 4.5, 4, rockM2], [-3, 8, 3, 3, 5, 3, rockM], [7, 7, -5, 3, 5, 3, rockM]]) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m); r.position.set(x, y, z); r.scale.set(sx, sy, sz); r.castShadow = true; g.add(r); }
    const top = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.4, 9), mat('#6cbf55')); top.position.y = 13; g.add(top);
    for (const [x, z] of [[-2, -2], [2, 1], [0, -3.5]]) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1, 2.6, 7), mat('#3f9a4a', { flatShading: true })); tr.position.set(x, 14.4, z); g.add(tr); }
    // すべり台の みずみち（やまから まえへ）
    const slideLen = 15, ang = Math.atan2(12, slideLen - 2);
    const chute = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, slideLen), mat('#c9925a')); chute.position.set(0, 6.2, 9); chute.rotation.x = ang; chute.castShadow = true; g.add(chute);
    // ながれる みず（しましまの テクスチャを ずらす）
    const wc = document.createElement('canvas'); wc.width = 32; wc.height = 128; const wx = wc.getContext('2d');
    for (let y = 0; y < 128; y += 16) { wx.fillStyle = '#4fc3f7'; wx.fillRect(0, y, 32, 10); wx.fillStyle = '#c9f0ff'; wx.fillRect(0, y + 10, 32, 6); }
    const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(1, 4); wt.colorSpace = THREE.SRGBColorSpace;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(2.1, slideLen), new THREE.MeshBasicMaterial({ map: wt })); water.rotation.x = ang - Math.PI / 2; water.position.set(0, 6.2 + Math.cos(ang) * 0.24, 9 + Math.sin(ang) * 0.24); g.add(water); // みぞの そこ（あつさ 0.15）より はっきり うえ
    const pool = new THREE.Mesh(new THREE.CircleGeometry(5, 32), mat('#3fb6f0', { roughness: 0.1 })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.06, 17); g.add(pool);
    const log = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.6, 4, 10), mat('#8a5a32')); log.rotation.x = Math.PI / 2; log.userData.dyn = true; g.add(log);
    const drops = [];
    for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), mat('#d8f4ff', { roughness: 0.2 })); d.visible = false; d.userData.dyn = true; g.add(d); drops.push(d); }
    const y0 = 12.4, z0 = 2.4, y1 = 0.4, z1 = 15.8;
    anim.push((t) => {
      wt.offset.y = -t * 1.2;
      const u = (t % 6) / 6; // 0〜0.55 うえで まつ → おちる → いけで ぷかぷか
      let p;
      if (u < 0.35) p = [0, y0 + 0.3, z0 - 1 + u * 3];
      else if (u < 0.55) { const k = (u - 0.35) / 0.2, e = k * k; p = [0, lerp(y0 + 0.3, y1 + 0.3, e), lerp(z0, z1, e)]; }
      else p = [Math.sin(t * 2) * 0.3, y1 + 0.2, z1 + (u - 0.55) * 4];
      log.position.set(...p);
      const sp = u > 0.55 && u < 0.7, k = (u - 0.55) / 0.15;
      drops.forEach((d, i) => { d.visible = sp; if (sp) { const a = i / drops.length * Math.PI * 2; d.position.set(Math.cos(a) * k * 3, y1 + Math.sin(k * Math.PI) * (2 + (i % 3)), z1 + Math.sin(a) * k * 3); } });
    });
    tapables.push({ obj: g, a });
  }
  // 👻 おばけやしき: むらさきの やかた と とう、おばけが ふわふわ
  {
    const a = ATTR[2], c = a.lm, g = new THREE.Group(); g.position.copy(c); scene.add(g); a.lmG = g;
    const wall = mat('#6a5a8a'), roof = mat('#2e2244');
    const body = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 10), wall); body.position.y = 4; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const r = new THREE.Mesh(new THREE.ConeGeometry(10.5, 5, 4), roof); r.rotation.y = Math.PI / 4; r.scale.set(1.1, 1, 0.75); r.position.y = 10.5; r.castShadow = true; g.add(r);
    for (const [x, z, h] of [[-8, 5, 12], [8, 5, 10], [0, -4, 15]]) {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(3, h, 3), mat('#5a4a7a')); tw.position.set(x, h / 2, z); tw.castShadow = true; g.add(tw);
      const cn = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.5, 6), roof); cn.position.set(x, h + 2.2, z); g.add(cn);
    }
    const winM = new THREE.MeshBasicMaterial({ color: '#ffd76a' });
    for (const x of [-5, 0, 5]) for (const y of [2.8, 5.8]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), winM); w.position.set(x, y, 5.02); g.add(w); }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), new THREE.MeshBasicMaterial({ color: '#1a1028' })); door.position.set(0, 1.6, 5.03); g.add(door);
    const gh = [];
    for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(THREE, i % 3 === 2 ? '🦇' : '👻', null, null), transparent: true })); s.scale.setScalar(i % 3 === 2 ? 1.4 : 2.2); g.add(s); gh.push(s); }
    anim.push((t) => { gh.forEach((s, i) => { const a = t * 0.5 + i / gh.length * Math.PI * 2; s.position.set(Math.cos(a) * 10, 9 + Math.sin(t * 1.3 + i) * 1.5, Math.sin(a) * 7); s.material.rotation = Math.sin(t * 2 + i) * 0.2; }); });
    tapables.push({ obj: g, a });
  }
  // 🏁 ゴーカート: だえんの コースを カートが はしる、かんきゃくせき
  {
    const a = ATTR[3], c = a.lm, g = new THREE.Group(); g.position.copy(c); scene.add(g); a.lmG = g;
    const RX = 9, RZ = 6;
    const road = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.16, 64), mat('#444a52', { roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.scale.set(RX, RZ, 1); road.position.y = 0.04; road.receiveShadow = true; g.add(road);
    for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2; for (const k of [0.84, 1.16]) { const cb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.3), mat(i % 2 ? '#ff3b3b' : '#ffffff')); cb.position.set(Math.cos(t) * RX * k, 0.08, Math.sin(t) * RZ * k); cb.rotation.y = -t; g.add(cb); } }
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 4.5), mat('#222222')); flag.position.set(RX, 3, 0); g.add(flag);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3, 8), mat('#ffffff')); p.position.set(RX, 1.5, s * 2.2); g.add(p); }
    const stand = new THREE.Mesh(new THREE.BoxGeometry(12, 2.4, 2.4), mat('#3b8bff')); stand.position.set(0, 1.2, -RZ - 3.2); stand.castShadow = true; g.add(stand);
    const fans = [];
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(THREE, NPC_AV[(i * 5) % NPC_AV.length]), transparent: true })); s.scale.setScalar(1); g.add(s); fans.push(s); }
    const karts = [];
    for (let i = 0; i < 5; i++) {
      const k = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1), mat(['#ff3b3b', '#3b8bff', '#ffd23f', '#8fce73', '#b388ff'][i], { roughness: 0.35 })); b.position.y = 0.35; b.castShadow = true; k.add(b);
      const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(THREE, NPC_AV[(i * 7 + 3) % NPC_AV.length]), transparent: true })); d.position.set(-0.2, 1.1, 0); d.scale.setScalar(0.8); k.add(d);
      k.userData.dyn = true; g.add(k); karts.push(k);
    }
    anim.push((t) => {
      karts.forEach((k, i) => { const u = t * (0.5 + i * 0.04) + i * 1.25, x = Math.cos(u) * RX, z = Math.sin(u) * RZ; k.position.set(x, 0, z); k.rotation.y = Math.atan2(-(Math.cos(u) * RZ), -Math.sin(u) * RX) - Math.PI / 2; });
      fans.forEach((s, i) => s.position.set(-5 + i * 1.25, 3 + Math.abs(Math.sin(t * 5 + i)) * 0.3, -RZ - 3.2));
    });
    tapables.push({ obj: g, a });
  }
  // 🎡 だいかんらんしゃ（のれる アトラクション。ひろばの ほうを むいて たつ）
  let WHEEL_OBJ;
  {
    const a = ATTR[4], { R, HUB, N, HANG, ZOFF } = WHEEL, g = new THREE.Group(); g.position.set(...WHEEL.c); scene.add(g); g.lookAt(0, 0, -30); a.lmG = g; // ひろばと 4つの アトラクションの まんなかを むく（のると ぜんぶ まえに みえる）
    // あし（A の かたち）と じく
    // まえの あしは ゴンドラより まえ
    for (const z of [-2.4, ZOFF + 1.8]) for (const s of [-1, 1]) { const len = Math.hypot(5.2, HUB), leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, len, 10), mat('#ffffff')); leg.position.set(s * 2.6, HUB / 2, z); leg.rotation.z = s * Math.atan2(5.2, HUB); leg.castShadow = true; g.add(leg); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, ZOFF + 4.4, 16), mat('#d9d9e6', { metalness: 0.5, roughness: 0.3 })); axle.rotation.x = Math.PI / 2; axle.position.set(0, HUB, ZOFF / 2 + 0.7); g.add(axle);
    const wheel = new THREE.Group(); wheel.position.y = HUB; wheel.userData.dyn = true; g.add(wheel);
    for (const z of [-0.5, 0.5]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.2, 8, 96), mat('#ff6fae', { roughness: 0.4 })); rim.position.z = z; rim.castShadow = true; wheel.add(rim); }
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.14, 6, 64), mat('#ffd23f', { roughness: 0.4 })); wheel.add(rim2);
    for (let i = 0; i < N; i++) { const an = i / N * Math.PI * 2; for (const z of [-0.5, 0.5]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, R, 0.12), mat('#ffffff')); sp.position.set(Math.cos(an) * R / 2, Math.sin(an) * R / 2, z); sp.rotation.z = an - Math.PI / 2; wheel.add(sp); } }
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshBasicMaterial({ color: '#fff4c4' }), 64), m4 = new THREE.Matrix4();
    for (let i = 0; i < 64; i++) { const an = i / 64 * Math.PI * 2; m4.makeTranslation(Math.cos(an) * (R + 0.3), Math.sin(an) * (R + 0.3), 0.6); bulbs.setMatrixAt(i, m4); } wheel.add(bulbs);
    // ゴンドラ（まるい かご。まどは ひろく あけて そとが よく みえる）
    const COL = ['#ff5a7a', '#ffd23f', '#4fc3f7', '#8fce73', '#b388ff', '#ff9f1c', '#ff7ab8', '#2bb2a0'];
    const floorG = new THREE.CylinderGeometry(1.0, 0.9, 0.18, 20), wallG = new THREE.CylinderGeometry(1.02, 1.02, 0.4, 20, 1, true), roofG = new THREE.SphereGeometry(1.05, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), postG = new THREE.CylinderGeometry(0.05, 0.05, 1.75, 6), hangG = new THREE.CylinderGeometry(0.06, 0.06, Math.max(0.1, HANG - 1.3), 6), armG = new THREE.BoxGeometry(0.12, 0.12, ZOFF - 0.5);
    const cabins = [];
    for (let i = 0; i < N; i++) {
      const c = new THREE.Group(), col = COL[i % COL.length];
      // ゆか・かべ・やね（あとで 1つに まとまる）
      const fl = new THREE.Mesh(floorG, mat(col, { roughness: 0.5, side: THREE.DoubleSide })); fl.position.y = -0.86; fl.castShadow = true; c.add(fl);
      const wl = new THREE.Mesh(wallG, mat(col, { roughness: 0.5, side: THREE.DoubleSide })); wl.position.y = -0.6; wl.castShadow = true; c.add(wl);
      const rf = new THREE.Mesh(roofG, mat(col, { roughness: 0.5, side: THREE.DoubleSide })); rf.position.y = 0.95; rf.scale.y = 0.4; rf.castShadow = true; c.add(rf);
      // はしら と つりさげ（のって いる ゴンドラでは けす: c.userData.posts）
      const pg = new THREE.Group(); c.add(pg); c.userData.posts = pg;
      for (let k = 0; k < 4; k++) { const an = k / 4 * Math.PI * 2 + Math.PI / 4, p = new THREE.Mesh(postG, mat('#ffffff')); p.position.set(Math.cos(an) * 0.98, 0.1, Math.sin(an) * 0.98); pg.add(p); }
      const hg = new THREE.Mesh(hangG, mat('#ffffff')); hg.position.y = 1.3 + Math.max(0.1, HANG - 1.3) / 2; pg.add(hg);
      const arm = new THREE.Mesh(armG, mat('#ffffff')); arm.position.set(0, HANG, -(ZOFF - 0.5) / 2); pg.add(arm);
      c.userData.dyn = true; g.add(c); cabins.push(c);
    }
    // ゴンドラ i の いち（g の なか）。w = くるまの かいてん。i = 0 は w = 0 で いちばん した
    const cabinLocal = (i, w, out = V(0, 0, 0)) => { const an = -Math.PI / 2 + w - i / N * Math.PI * 2; return out.set(Math.cos(an) * R, HUB + Math.sin(an) * R - HANG, ZOFF); };
    const setAngle = (w) => { wheel.rotation.z = w; cabins.forEach((c, i) => cabinLocal(i, w, c.position)); };
    WHEEL_OBJ = { g, wheel, cabins, cabinLocal, setAngle, R, HUB, N, HANG, ZOFF };
    setAngle(0);
    if (h.wheelAnim !== false) anim.push((t) => setAngle(t * Math.PI * 2 / 64));
    tapables.push({ obj: g, a });
  }
  // 💨 ぶっとばし: いけの うえの まるい ぶたい（h.arenaAnim が false でなければ ちいさな どうぶつが ふきとばしあう）
  let ARENA_OBJ;
  {
    const a = ATTR[5], { H, R, POOL } = ARENA, g = new THREE.Group(); g.position.set(...ARENA.c); scene.add(g); a.lmG = g;
    const water = new THREE.Mesh(new THREE.CircleGeometry(POOL, 48), mat('#3fb6f0', { roughness: 0.15 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.35; water.receiveShadow = true; g.add(water);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(POOL + 0.5, POOL + 0.6, 0.8, 48, 1, true), mat('#ffffff', { side: THREE.DoubleSide })); wall.position.y = 0.4; g.add(wall);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(POOL + 0.5, 0.22, 8, 64), mat('#ff7043')); lip.rotation.x = Math.PI / 2; lip.position.y = 0.8; g.add(lip);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3, H - 0.5, 16), mat('#e8d6b4')); col.position.y = (H - 0.5) / 2; col.castShadow = true; g.add(col);
    // ぶたい（ぶっとばしの ページでは ちぢむので うごく もの あつかい）
    const stage = new THREE.Group(); stage.position.y = H; stage.userData.dyn = true; g.add(stage);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.94, 0.6, 48), mat('#8fdc6a')); top.position.y = -0.3; top.castShadow = top.receiveShadow = true; stage.add(top);
    const ring = new THREE.Mesh(new THREE.RingGeometry(R * 0.5, R * 0.56, 48), mat('#b9ef9a', { roughness: 1 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.receiveShadow = true; stage.add(ring);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.24, 8, 64), mat('#ff7043')); rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; stage.add(rim);
    // まわりの はた（いけの ふち）
    for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + 0.2, x = Math.cos(an) * (POOL + 0.5), z = Math.sin(an) * (POOL + 0.5); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), mat('#ffffff')); p.position.set(x, 1.6, z); g.add(p); const f = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 4), mat(['#ff7043', '#ffd23f', '#4fc3f7', '#8fce73'][i % 4])); f.rotation.z = -Math.PI / 2; f.position.set(x, 2.8, z); f.lookAt(0, 2.8, 0); f.rotateX(Math.PI / 2); g.add(f); }
    if (h.arenaAnim !== false) {
      // ちいさな どうぶつが うろうろ。ときどき ひとり ふきとんで いけへ（また もどる）
      const figs = [];
      for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(THREE, NPC_AV[(i * 3 + 1) % NPC_AV.length]), transparent: true })); s.scale.setScalar(1.3); g.add(s); figs.push(s); }
      const puff = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex(THREE, '💨'), transparent: true })); g.add(puff);
      anim.push((t) => {
        figs.forEach((s, i) => {
          const cyc = (t + i * 2.2) % 11, an = t * 0.35 + i * 1.26, r0 = 3 + Math.sin(t * 0.7 + i) * 2;
          if (cyc < 9.4) { s.position.set(Math.cos(an) * r0, H + 0.7 + Math.abs(Math.sin(t * 6 + i)) * 0.2, Math.sin(an) * r0); s.material.rotation = 0; s.visible = true; }
          else { const k = (cyc - 9.4) / 1.6, r = lerp(r0, R + 3.2, k); s.position.set(Math.cos(an) * r, H + 0.7 + Math.sin(k * Math.PI) * 3 - k * k * (H + 0.3), Math.sin(an) * r); s.material.rotation = k * 9; s.visible = k < 0.97; }
        });
        const pk = (t % 2.2) / 2.2; puff.position.set(0, H + 2.4, 0); puff.scale.setScalar(pk < 0.3 ? 1 + pk * 6 : 0.01); puff.material.opacity = 1 - pk / 0.3;
      });
    }
    ARENA_OBJ = { g, stage, H, R, POOL };
    tapables.push({ obj: g, a });
  }
  // ⛲ まんなかの ふんすい
  const fountainR = 3.6;
  {
    cyl(3.6, 3.8, 0.8, '#e0e6ee', 0, 0.4, 0, 32);
    const w = new THREE.Mesh(new THREE.CircleGeometry(3.25, 32), mat('#4fc3f7', { roughness: 0.1 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.82; scene.add(w);
    cyl(0.5, 0.7, 2.2, '#e0e6ee', 0, 1.1, 0, 16); cyl(1.6, 1.2, 0.3, '#e0e6ee', 0, 2.2, 0, 24);
    const jets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 5), mat('#d8f4ff', { roughness: 0.1 }), 90), m4 = new THREE.Matrix4();
    scene.add(jets);
    anim.push((t) => { for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2 * 3, u = ((t * 0.7 + hash(i) ) % 1); const r = 0.3 + u * 2.6, y = 2.4 + Math.sin(u * Math.PI) * 2.4 - u * 0.8; m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); jets.setMatrixAt(i, m4); } jets.instanceMatrix.needsUpdate = true; });
  }
  // 🎈 ふうせんやさん・はな・ベンチ・ライト
  {
    const bp = V(-9, 0, 9);
    cyl(0.06, 0.06, 2.6, '#888888', bp.x, 1.3, bp.z, 6);
    const bal = [];
    for (let i = 0; i < 7; i++) { const s = sprite('🎈', bp.x + (i - 3) * 0.4, 3.2 + (i % 2) * 0.5, bp.z, 1.1); bal.push(s); }
    anim.push((t) => bal.forEach((s, i) => { s.position.y = 3.2 + (i % 2) * 0.5 + Math.sin(t * 1.5 + i) * 0.15; s.material.rotation = Math.sin(t + i) * 0.15; }));
    // ライト
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.31; const x = Math.cos(a) * 15.8, z = Math.sin(a) * 15.8; cyl(0.1, 0.12, 3.6, '#555555', x, 1.8, z, 6); const l = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff4c4' })); l.position.set(x, 3.7, z); scene.add(l); }
    // はなだん
    const fl = ['🌷', '🌻', '🌸', '🌼'];
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; const x = Math.cos(a) * 6.6, z = Math.sin(a) * 6.6; if (Math.abs(x) < 2.5 && z > 0) continue; sprite(fl[i % 4], x, 0.45, z, 0.8); }
  }
  // まわりの き と さく（ひろばの そと）
  const nearAny = (x, z) => {
    if (Math.hypot(x, z) < 19) return true;
    for (const a of ATTR) { if (Math.hypot(x - a.lm.x, z - a.lm.z) < a.r + 6) return true; if (Math.hypot(x - a.gate.x, z - a.gate.z) < 9) return true; const t = (x * a.out.x + z * a.out.z); if (t > 0 && t < a.gate.length() + 3 && Math.abs(-x * a.out.z + z * a.out.x) < 5) return true; }
    if (Math.hypot(x - 30, z - 20) < 12) return true;
    if (Math.abs(x) < 7 && z > 10 && z < 45) return true;
    return false;
  };
  {
    const trees = [];
    for (let k = 0; trees.length < 160 && k < 5000; k++) { const x = -75 + hash(k * 3 + 1) * 150, z = -75 + hash(k * 3 + 2) * 125; if (!nearAny(x, z)) trees.push([x, z, 0.8 + hash(k) * 0.9, hash(k * 5)]); }
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.26, 1.6, 6), mat('#8a5a32'), trees.length);
    const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.5, 0), mat('#ffffff', { flatShading: true }), trees.length);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    trees.forEach(([x, z, s, h], k) => { m.makeScale(s, s, s).setPosition(x, 0.8 * s, z); trunk.setMatrixAt(k, m); m.makeScale(s, s * 1.1, s).setPosition(x, 2.6 * s, z); leaf.setMatrixAt(k, m); leaf.setColorAt(k, c.setHSL(0.27 + h * 0.08, 0.55, 0.36 + h * 0.12)); });
    trunk.castShadow = leaf.castShadow = true; scene.add(trunk, leaf);
  }
  // みなみの おおきな もん（ゆうえんちの いりぐち）
  {
    const z = 37;
    for (const s of [-1, 1]) { box(1.4, 7, 1.4, '#ff6fae', s * 5, 3.5, z); const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 10), mat('#ffd23f')); add(b, s * 5, 7.6, z); }
    box(11.4, 1.2, 1.2, '#ff6fae', 0, 6.4, z);
    for (let i = 0; i < 5; i++) sprite(['🎈', '⭐', '🎉', '⭐', '🎈'][i], -4 + i * 2, 7.9, z, 1.2);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(6, 24), mat('#ead2a2', { roughness: 1 })); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.025, 27); path.receiveShadow = true; scene.add(path);
  }

  // うごかない ものを まとめる（シーンの じかに ある ものは 1つの グループへ うつして から）
  {
    const loose = new THREE.Group(); loose.name = 'park-static';
    for (const o of [...scene.children]) if (!kids0.has(o) && o.isMesh && !o.isInstancedMesh) loose.add(o);
    scene.add(loose);
    const roots = [loose, ...scene.children.filter(o => !kids0.has(o) && o !== loose && o.isGroup)];
    const wh = WHEEL_OBJ.wheel; wh.userData.dyn = false; roots.push(wh);
    mergeStatic(THREE, roots.concat(WHEEL_OBJ.cabins)); wh.userData.dyn = true;
  }
  return { ATTR, anim, tapables, qPos, fountainR, sun, wheel: WHEEL_OBJ, arena: ARENA_OBJ };
}
