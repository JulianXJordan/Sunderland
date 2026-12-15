// ---------- sculpted bodies: tapered, faceted limbs and torsos instead of boxes and balls ----------
function flatGeo(P) { // P: flat array of triangle vertices; returns a non-indexed geometry with faceted normals
  const n = P.length / 3, N = new Float32Array(P.length), UV = new Float32Array(n * 2);
  for (let i = 0; i < P.length; i += 9) {
    const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let k = 0; k < 3; k++) { N[i + k * 3] = nx; N[i + k * 3 + 1] = ny; N[i + k * 3 + 2] = nz; }
  }
  for (let v = 0; v < n; v++) { UV[v * 2] = P[v * 3] + 0.5 + P[v * 3 + 2] * 0.5; UV[v * 2 + 1] = P[v * 3 + 1] + 0.5; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  return g;
}
// a body part lofted through rings: { y, w: half-width, d: half-depth, zo: forward/back shift, f: extra front depth }
function loftTris(rings, N, p) {
  const ring = (r) => { const out = []; for (let i = 0; i < N; i++) { const th = ((i + 0.5) / N) * TAU, c = Math.cos(th), s = Math.sin(th); const x = r.w * Math.sign(c) * Math.pow(Math.abs(c), p), z0 = r.d * Math.sign(s) * Math.pow(Math.abs(s), p) * (s < 0 ? r.f || 1 : r.b || 1); out.push([x, r.y, z0 + (r.zo || 0)]); } return out; };
  const R = rings.map(ring), T = [];
  const tri = (a, b, c, ox, oy, oz) => { // keep every face pointing away from the part's core
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, cx = (a[0] + b[0] + c[0]) / 3 - ox, cy = (a[1] + b[1] + c[1]) / 3 - oy, cz = (a[2] + b[2] + c[2]) / 3 - oz;
    if (nx * cx + ny * cy + nz * cz < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c);
  };
  for (let j = 0; j + 1 < R.length; j++) {
    const A = R[j], B = R[j + 1], oy = (rings[j].y + rings[j + 1].y) / 2, oz = ((rings[j].zo || 0) + (rings[j + 1].zo || 0)) / 2;
    for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; tri(A[i], A[i2], B[i2], 0, oy, oz); tri(A[i], B[i2], B[i], 0, oy, oz); }
  }
  for (const [k, dir] of [[0, -1], [R.length - 1, 1]]) { const r = rings[k], C = [0, r.y, r.zo || 0]; for (let i = 0; i < N; i++) tri(C, R[k][i], R[k][(i + 1) % N], 0, r.y - dir, r.zo || 0); }
  return T;
}
function loftGeo(rings, N, p) { return flatGeo(loftTris(rings, N, p)); }
function icoFlat(detail) {
  let g = new THREE.IcosahedronGeometry(0.5, detail); if (g.index && g.toNonIndexed) g = g.toNonIndexed();
  const P = g.attributes.position.array; return flatGeo(Array.from(P));
}
function bodyGeos() {
  // chest: ribcage widening to the shoulders, pecs pushed forward, trapezius sloping to the neck
  GEO.chest = loftGeo([{ y: -0.5, w: 0.4, d: 0.4 }, { y: -0.22, w: 0.45, d: 0.45, f: 1.02 }, { y: 0.12, w: 0.5, d: 0.47, f: 1.08 }, { y: 0.36, w: 0.5, d: 0.42 }, { y: 0.5, w: 0.33, d: 0.3 }], 10, 0.55);
  // abdomen and hips
  GEO.abdomen = loftGeo([{ y: -0.5, w: 0.5, d: 0.47 }, { y: -0.2, w: 0.44, d: 0.44 }, { y: 0.15, w: 0.41, d: 0.45, f: 1.04 }, { y: 0.5, w: 0.47, d: 0.48 }], 10, 0.6);
  // limbs: a muscle bulge near the top, tapering to the joint below
  GEO.limb = loftGeo([{ y: 0.5, w: 0.4, d: 0.4 }, { y: 0.28, w: 0.5, d: 0.48 }, { y: -0.15, w: 0.45, d: 0.43 }, { y: -0.5, w: 0.34, d: 0.33 }], 7, 1);
  GEO.thigh = loftGeo([{ y: 0.5, w: 0.5, d: 0.47 }, { y: 0.2, w: 0.5, d: 0.5, f: 1.0 }, { y: -0.25, w: 0.42, d: 0.42 }, { y: -0.5, w: 0.35, d: 0.36 }], 8, 0.9);
  GEO.calf = loftGeo([{ y: 0.5, w: 0.38, d: 0.38 }, { y: 0.22, w: 0.48, d: 0.42, zo: 0.06, b: 1.15 }, { y: -0.2, w: 0.4, d: 0.38, zo: 0.02 }, { y: -0.5, w: 0.32, d: 0.32 }], 8, 1);
  // hand: wrist to fingertips, a flattened mitten with knuckles
  GEO.hand = loftGeo([{ y: 0.5, w: 0.36, d: 0.34 }, { y: 0.2, w: 0.48, d: 0.42 }, { y: -0.12, w: 0.5, d: 0.38, f: 1.08 }, { y: -0.36, w: 0.46, d: 0.32 }, { y: -0.5, w: 0.36, d: 0.22, zo: -0.08 }], 8, 0.7);
  // boot: heel to toe, flat sole
  { const T = loftTris([{ y: -0.5, w: 0.4, d: 0.5 }, { y: -0.2, w: 0.47, d: 0.5 }, { y: 0.15, w: 0.5, d: 0.42, zo: -0.08 }, { y: 0.36, w: 0.46, d: 0.3, zo: -0.2 }, { y: 0.5, w: 0.34, d: 0.18, zo: -0.32 }], 8, 0.75);
    for (let i = 0; i < T.length; i += 3) { const y = T[i + 1], z = T[i + 2]; T[i + 1] = Math.max(-0.5, z); T[i + 2] = -y; } GEO.boot = flatGeo(T); }
  // deltoid: the shoulder muscle, rounded on top and tapering down the arm
  GEO.deltoid = loftGeo([{ y: 0.5, w: 0.22, d: 0.22 }, { y: 0.3, w: 0.46, d: 0.42 }, { y: 0.0, w: 0.5, d: 0.48 }, { y: -0.3, w: 0.44, d: 0.42 }, { y: -0.5, w: 0.34, d: 0.33 }], 8, 0.9);
  GEO.fsph = icoFlat(1); GEO.fsph2 = icoFlat(1); GEO.fhead = icoFlat(2);
}
{
  const ig = initGeo;
  initGeo = function () { ig(); try { bodyGeos(); } catch (e) { GEO.chest = GEO.abdomen = GEO.limb = GEO.thigh = GEO.calf = GEO.box; GEO.hand = GEO.fsph = GEO.fsph2 = GEO.fhead = GEO.deltoid = GEO.sph2; GEO.boot = GEO.box; } };
}
