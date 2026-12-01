// コース（レール・みずの みち・ゴーカートの みち）の きょうつう ぶひん（ES モジュール）
// makeTrack(THREE, points, { closed, N, flat }) → { L, N, DS, tp, TT, UP, SD, frameAt(s), nearS(p) }
//   flat: true なら「うえ」は いつも そらの ほう（いかだ・カート・くらい のりもの）。false は ループでも ねじれない へいこう いどう
// timeTable(track, s0, speed(s, p, ctx)) → { RIDE, sOf(tau), vOf(tau) }  … しゅっぱつ してからの じかん ⇔ すすんだ ながさ

export function makeTrack(THREE, points, opt = {}) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const closed = opt.closed !== false;
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
  const N = opt.N || 2000, L = curve.getLength(), DS = L / N;
  const tp = curve.getSpacedPoints(N); // N+1 こ
  const TT = [], UP = [], SD = [];
  if (opt.flat) {
    for (let i = 0; i <= N; i++) {
      const a = tp[Math.min(i, N - 1)], b = tp[Math.min(i, N - 1) + 1];
      const t = b.clone().sub(a).normalize();
      const sd = t.clone().cross(V(0, 1, 0)).normalize();
      TT.push(t); SD.push(sd); UP.push(sd.clone().cross(t).normalize());
    }
  } else {
    let up = V(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const t = tp[(i + 1) % N].clone().sub(tp[i]).normalize();
      up = up.clone().sub(t.clone().multiplyScalar(up.dot(t))).normalize();
      TT.push(t); UP.push(up);
    }
    if (closed) { // 1しゅう した ときの ねじれを すこしずつ わけて なおす
      const u0 = UP[0], uN = UP[N], tN = TT[N];
      const tw = Math.atan2(uN.clone().cross(u0).dot(tN), uN.dot(u0));
      for (let i = 0; i <= N; i++) UP[i] = UP[i].clone().applyAxisAngle(TT[i], tw * i / N).normalize();
    }
    for (let i = 0; i <= N; i++) SD.push(TT[i].clone().cross(UP[i]).normalize());
  }
  const wrap = (s) => closed ? (((s / DS) % N) + N) % N : Math.max(0, Math.min(N - 1e-6, s / DS));
  function frameAt(s) {
    const u = wrap(s), i = Math.floor(u), f = u - i, j = i + 1;
    return { p: tp[i].clone().lerp(tp[j], f), t: TT[i].clone().lerp(TT[j], f).normalize(), up: UP[i].clone().lerp(UP[j], f).normalize(), sd: SD[i].clone().lerp(SD[j], f).normalize() };
  }
  function nearS(p) { let b = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = tp[i].distanceToSquared(p); if (d < bd) { bd = d; b = i; } } return b * DS; }
  return { curve, L, N, DS, tp, TT, UP, SD, frameAt, nearS, closed };
}

export function timeTable(tr, s0, speed) {
  const { N, DS, L } = tr, ts = [0], ctx = {};
  let t = 0;
  for (let k = 1; k <= N; k++) {
    const s = k * DS, p = tr.frameAt(s0 + s).p;
    let v = speed(s, p, ctx);
    v = Math.min(v, Math.sqrt(0.8 + 2 * 1.6 * s));        // でる ときは ゆっくり
    v = Math.min(v, Math.sqrt(0.5 + 2 * 2.2 * (L - s)));   // もどる ときは とまる
    t += DS / Math.max(0.5, v); ts.push(t);
  }
  const RIDE = t;
  const sOf = (tau) => {
    if (tau <= 0) return 0; if (tau >= RIDE) return L;
    let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ts[m] <= tau) lo = m; else hi = m; }
    return (lo + (tau - ts[lo]) / (ts[hi] - ts[lo])) * DS;
  };
  const vOf = (tau) => (sOf(tau + 0.05) - sOf(tau - 0.05)) / 0.1;
  return { RIDE, sOf, vOf, ts };
}

// みちに そって チューブ / みぞ を つくる（profile: [よこ, たて] の ならび。みちの よこ・うえ むきで おく）
export function sweep(THREE, tr, profile, color, opt = {}) {
  const { N, tp, SD, UP } = tr, step = opt.step || 1, pos = [], ind = [], M = profile.length;
  const count = Math.floor(N / step);
  for (let k = 0; k <= count; k++) {
    const i = Math.min(N, k * step) % (tr.closed ? N : N + 1);
    for (const [x, y] of profile) { const v = tp[i].clone().addScaledVector(SD[i], x).addScaledVector(UP[i], y); pos.push(v.x, v.y, v.z); }
  }
  const segs = opt.loop ? M : M - 1;
  for (let k = 0; k < count; k++) for (let j = 0; j < segs; j++) {
    const a = k * M + j, b = k * M + (j + 1) % M, c = a + M, d = b + M;
    ind.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
  const m = new THREE.Mesh(g, opt.material || new THREE.MeshStandardMaterial({ color, roughness: opt.roughness ?? 0.5, metalness: opt.metalness ?? 0.1, side: opt.side ?? THREE.FrontSide }));
  m.castShadow = opt.shadow !== false; m.receiveShadow = true;
  return m;
}
export const ring = (r, n = 7, cx = 0, cy = 0) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
