// ---------- creature overhaul: sculpted, faceted monsters after the concept sheet ----------
// every builder keeps the rig (pivot names and positions) its animation expects, and rebuilds the flesh around it
const CRG = {};
function cGeo(key, fn) { return CRG[key] || (CRG[key] = fn()); }
// a loft whose rings run forward: ring.y = distance toward -z, w = half-width, d = half-height, zo = height, f = belly depth, b = back depth
function zLoft(rings, N, p) { const T = loftTris(rings, N || 10, p || 0.8); for (let i = 0; i < T.length; i += 3) { const y = T[i + 1], z = T[i + 2]; T[i + 1] = z; T[i + 2] = -y; } return flatGeo(T); }
// a unit tapered rod from z = 0 to z = 1 (radius 0.5 at the root, 0.5 * k at the tip)
function taperGeo(k) { return cGeo('tp' + k, () => zLoft([{ y: 0.04, w: 0.46, d: 0.46 }, { y: -0.3, w: 0.5, d: 0.5 }, { y: -0.7, w: 0.5 * (0.35 + k * 0.65), d: 0.5 * (0.35 + k * 0.65) }, { y: -1.04, w: 0.5 * k, d: 0.5 * k }], 8, 1)); }
function triOut(T, a, b, c, o) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const cx = (a[0] + b[0] + c[0]) / 3 - o[0], cy = (a[1] + b[1] + c[1]) / 3 - o[1], cz = (a[2] + b[2] + c[2]) / 3 - o[2]; if (nx * cx + ny * cy + nz * cz < 0) T.push(...a, ...c, ...b); else T.push(...a, ...b, ...c); }
// an armour plate or scale lying flat (thin along y), pointing back (+z), ridged down the middle
function scaleGeo() {
  return cGeo('scale', () => {
    const O = [[0, -0.5], [0.42, -0.2], [0.46, 0.12], [0.24, 0.38], [0, 0.5], [-0.24, 0.38], [-0.46, 0.12], [-0.42, -0.2]], A = [0, 0.32, -0.02], B = [0, -0.06, 0], T = [];
    for (let i = 0; i < O.length; i++) { const p = O[i], q = O[(i + 1) % O.length], P1 = [p[0], 0, p[1]], Q1 = [q[0], 0, q[1]]; triOut(T, A, P1, Q1, [0, -1, 0]); triOut(T, B, Q1, P1, [0, 1, 0]); }
    return flatGeo(T);
  });
}
// glowing parts merged into one unlit mesh
function GParts() {
  const it = [];
  const api = {
    add(geo, x, y, z, sx, sy, sz, col, rx, ry, rz) { it.push({ geo, m: mat(x, y, z, sx, sy, sz, rx, ry, rz), c: hexRgb(col) }); return api; },
    into(par, op) { if (it.length) { const mt = new THREE.MeshBasicMaterial({ vertexColors: true }); if (op) { mt.transparent = true; mt.opacity = op; mt.depthWrite = false; } par.add(new THREE.Mesh(mergeItems(it), mt)); } return par; },
  };
  return api;
}
function ghost(geo, col, op, sx, sy, sz, x, y, z, add) {
  const mt = new THREE.MeshBasicMaterial({ color: hexInt(col), transparent: true, opacity: op, depthWrite: false });
  if (add && THREE.AdditiveBlending !== undefined) mt.blending = THREE.AdditiveBlending;
  const m = new THREE.Mesh(geo, mt); m.scale.set(sx, sy, sz); m.position.set(x, y, z); return m;
}
// a sculpted eye that looks toward -z: sclera, iris, pupil (slit, bar or round), and heavy lids
function cEye(par, x, y, z, r, acc, kit, lid, pupil, yaw) {
  const g = pivot(x, y, z); if (yaw) g.rotation.y = yaw; par.add(g);
  const P = Parts(kit); P.add('skin', GEO.fsph2, 0, 0, 0, r * 2, r * 2, r * 2, '#e8d8c0');
  if (lid) { P.add('hide', GEO.fsph2, 0, r * 0.62, r * 0.12, r * 2.25, r * 1.1, r * 2.1, lid, -0.25, 0, 0).add('hide', GEO.fsph2, 0, -r * 0.7, r * 0.15, r * 2.2, r * 0.9, r * 2.05, lid, 0.2, 0, 0); }
  g.add(P.into(new THREE.Group()));
  const V = GParts(); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; V.add(GEO.box, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, -r * 0.74, r * 0.04, r * 0.5, r * 0.02, '#9a2a24', 0.6 * Math.sin(a), -0.6 * Math.cos(a), a + 1.2); }
  V.add(GEO.sph, 0, 0, -r * 0.9, r * 1.12, r * 1.12, r * 0.26, acc).add(GEO.sph, 0, 0, -r * 0.93, r * 0.7, r * 0.7, r * 0.2, shade(acc, 1.5));
  const pc = '#060404';
  if (pupil === 'bar') V.add(GEO.box, 0, 0, -r * 1.02, r * 0.85, r * 0.2, r * 0.05, pc); else if (pupil === 'round') V.add(GEO.sph, 0, 0, -r * 1.0, r * 0.46, r * 0.46, r * 0.1, pc); else V.add(GEO.sph, 0, 0, -r * 1.0, r * 0.16, r * 0.92, r * 0.1, pc);
  V.add(GEO.sph, -r * 0.3, r * 0.32, -r * 1.02, r * 0.14, r * 0.14, r * 0.05, '#ffffff');
  V.into(g); return g;
}
const BONE = '#d6ccb2', BONED = '#a89a80', CLAW = '#2a2220', TOOTH = '#ece4cc';
// claws: a few curved talons from point p, splayed forward (-z) by default
function talons(P, p, n, len, spread, col, down) { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * spread; const d = [Math.sin(a), down || -0.35, -Math.cos(a)]; curveAdd(P, 'metal', [p, [p[0] + d[0] * len * 0.5, p[1] + d[1] * len * 0.3, p[2] + d[2] * len * 0.5], [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len * 0.9]], len * 0.16, len * 0.05, col || CLAW); } }
// a human-ish arm from a to the hand, bent at the elbow, fingers spread and clawed
function gArm(P, a, dir, len, skin, nail, k) {
  const L = len, n = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = [dir[0] / n, dir[1] / n, dir[2] / n], sd = k || 1;
  const el = [a[0] + d[0] * L * 0.48 + d[2] * 0.08 * sd, a[1] + d[1] * L * 0.48 + 0.06, a[2] + d[2] * L * 0.48 - d[0] * 0.08 * sd], w = [a[0] + d[0] * L * 0.92, a[1] + d[1] * L * 0.92, a[2] + d[2] * L * 0.92];
  segAdd(P, 'skin', a, el, 0.075, skin, GEO.limb); segAdd(P, 'skin', el, w, 0.06, skin, GEO.limb); P.add('skin', GEO.fsph, el[0], el[1], el[2], 0.13, 0.13, 0.13, skin);
  const h = [w[0] + d[0] * 0.08, w[1] + d[1] * 0.08, w[2] + d[2] * 0.08]; P.add('skin', GEO.fsph, h[0], h[1], h[2], 0.16, 0.08, 0.16, skin);
  const side = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [-d[2], 0, d[0]];
  for (let i = 0; i < 4; i++) { const o = (i - 1.5) * 0.045, s = (i - 1.5) * 0.25; const b = [h[0] + side[0] * o, h[1] + side[1] * o, h[2] + side[2] * o]; const t1 = [b[0] + (d[0] + side[0] * s) * 0.13, b[1] + (d[1] + side[1] * s) * 0.13, b[2] + (d[2] + side[2] * s) * 0.13]; const t2 = [t1[0] + (d[0] + side[0] * s) * 0.1, t1[1] + (d[1] + side[1] * s) * 0.1 - 0.04, t1[2] + (d[2] + side[2] * s) * 0.1]; segAdd(P, 'skin', b, t1, 0.022, skin, GEO.limb); segAdd(P, 'metal', t1, t2, 0.016, nail, GEO.cone4); }
  segAdd(P, 'skin', [h[0] - side[0] * 0.08, h[1], h[2] - side[2] * 0.08], [h[0] - side[0] * 0.17 + d[0] * 0.08, h[1] + d[1] * 0.08, h[2] - side[2] * 0.17 + d[2] * 0.08], 0.022, skin, GEO.limb);
}
// sample a zLoft's outer surface: forward distance y, angle a (0 = top), returns [x, y, z]
function surfAt(rings, fy, a) {
  const up = rings[rings.length - 1].y > rings[0].y; let i = 0; while (i < rings.length - 2 && (up ? rings[i + 1].y < fy : rings[i + 1].y > fy)) i++;
  const r0 = rings[i], r1 = rings[i + 1], t = clamp((fy - r0.y) / ((r1.y - r0.y) || 1), 0, 1), L = (k) => (r0[k] || 0) + ((r1[k] || 0) - (r0[k] || 0)) * t;
  const w = L('w'), d = L('d') * (Math.cos(a) > 0 ? (r0.b || 1) : (r0.f || 1)), zo = L('zo');
  return [Math.sin(a) * w, zo + Math.cos(a) * d, -fy];
}
function plateRows(P, rings, from, to, step, angs, sz, cols, slot) {
  let k = 0; for (let fy = from; fy <= to; fy += step) for (const a of angs) { const p = surfAt(rings, fy, a); P.add(slot || 'hide', scaleGeo(), p[0], p[1], p[2], sz, sz * 0.55, sz * 1.15, cols[k++ % cols.length], -0.12, 0, -a); }
}
function cPal(fam) { const col = fam.col, acc = fam.acc; return { col, acc, dark: shade(col, 0.58), light: shade(col, 1.3), mid: shade(col, 0.85) }; }
function cBase(fam, mul) { const sc = fam.sc * (mul || 1), mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group(); body.scale.set(sc, sc, sc); g.add(body); return { sc, mats, kit, g, body }; }
const CDEF = { atk: 0, fol: 0, fd: 0.4, s0: 0, combo: 0, akind: 'melee' };

// ===== beast: a hulking, scaled wolf with a row of eyes and a shaggy tail =====
function cBeast(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam);
  const R = [{ y: -1.15, w: 0.3, d: 0.32, zo: 1.0 }, { y: -0.75, w: 0.5, d: 0.52, zo: 1.0 }, { y: -0.2, w: 0.46, d: 0.46, zo: 0.98, f: 0.82 }, { y: 0.35, w: 0.58, d: 0.62, zo: 1.08, f: 1.12 }, { y: 0.85, w: 0.52, d: 0.6, zo: 1.2 }, { y: 1.22, w: 0.34, d: 0.4, zo: 1.22 }];
  const P = Parts(kit); P.add('hide', cGeo('bst_t', () => zLoft(R, 12, 0.75)), 0, 0, 0, 1, 1, 1, col);
  plateRows(P, R, -0.95, 1.0, 0.2, [-1.1, -0.55, 0, 0.55, 1.1], 0.3, [col, light, mid]);
  plateRows(P, R, -0.6, 0.9, 0.24, [-1.75, 1.75], 0.24, [mid, dark]);
  for (let i = 0; i < 13; i++) { const p = surfAt(R, -0.9 + i * 0.17, 0); P.add('fur', GEO.cone3, (i % 2 ? 0.08 : -0.08), p[1] + 0.06, p[2], 0.16, 0.34 + (i > 7 ? 0.12 : 0), 0.12, i % 2 ? dark : shade(col, 0.45), 0.9, 0, 0); }
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, p = surfAt(R, 0.75 + (i >> 1) * 0.1, s * 1.5); P.add('fur', GEO.cone3, p[0], p[1] - 0.05, p[2], 0.14, 0.3, 0.1, dark, 0.6, 0, s * 1.9); }
  for (let i = 0; i < 6; i++) P.add('hide', GEO.box, 0, surfAt(R, -0.5 + i * 0.25, Math.PI)[1] + 0.03, 0.5 - i * 0.25, 0.42 - Math.abs(i - 3) * 0.04, 0.06, 0.2, light);
  P.into(body);
  const tail = pivot(0, 1.12, 1.08), TP = Parts(kit);
  TP.add('fur', GEO.tail, 0, -0.32, 0.62, 0.5, 1.5, 0.5, shade(col, 0.55), -Math.PI / 2 + 0.5, 0, 0).add('fur', GEO.tail, 0, -0.26, 0.56, 0.36, 0.36, 1.2, dark, -Math.PI / 2 + 0.45, 0, 0);
  for (let i = 0; i < 3; i++) TP.add('hide', scaleGeo(), 0, 0.17 - i * 0.07, 0.05 + i * 0.16, 0.26, 0.14, 0.28, col, -0.25, 0, 0);
  body.add(TP.into(tail));
  const v = fam._bv || ['wolf', 'boar', 'stag', 'bear'][fam.seed % 4], sk = v === 'bear' ? 0.72 : v === 'boar' ? 0.85 : 1;
  const head = pivot(0, 1.15, -1.28), H = Parts(kit);
  H.add('hide', GEO.fhead, 0, 0.06, 0.06, 0.62, 0.5, 0.62, col).add('hide', GEO.snout, 0, -0.03, -0.5 * sk, 0.44 * (v === 'boar' ? 1.15 : 1), 0.3, 0.74 * sk, col).add('hide', GEO.snout, 0, 0.07, -0.44, 0.26, 0.14, 0.64, dark);
  H.add('metal', GEO.fsph, 0, 0.0, -0.86 * sk - (v === 'boar' ? 0.04 : 0), v === 'boar' ? 0.26 : 0.13, v === 'boar' ? 0.18 : 0.09, 0.1, v === 'boar' ? '#3a2422' : '#141010');
  if (v === 'boar') for (let i = 0; i < 9; i++) H.add('fur', GEO.cone3, 0, 0.32, 0.25 - i * 0.02, 0.06, 0.3, 0.12, dark, 0.5 + i * 0.05, 0, (i - 4) * 0.06);
  if (v === 'bear') H.add('fur', GEO.fsph, 0, -0.05, 0.08, 0.78, 0.6, 0.66, shade(col, 0.8));
  for (let i = 0; i < 4; i++) H.add('hide', scaleGeo(), 0, 0.25 - i * 0.04, -0.2 + i * 0.13, 0.26 - i * 0.02, 0.12, 0.24, i % 2 ? light : col, -0.2, 0, 0);
  for (const s of [-1, 1]) {
    if (v === 'bear') H.add('hide', GEO.fsph, s * 0.24, 0.3, 0.1, 0.16, 0.16, 0.08, dark); else H.add('hide', GEO.cone4, s * 0.21, 0.32, 0.16, 0.15, v === 'stag' ? 0.3 : 0.42, 0.09, dark, 0.85, 0, s * -0.25);
    if (v === 'boar') { curveAdd(H, 'metal', [[s * 0.16, -0.16, -0.62], [s * 0.26, -0.06, -0.72], [s * 0.3, 0.12, -0.7], [s * 0.26, 0.24, -0.62]], 0.06, 0.02, TOOTH); }
    if (v === 'stag') { const b = [s * 0.16, 0.3, 0.05], m1 = [s * 0.42, 0.75, 0.15], m2 = [s * 0.62, 1.15, 0.05], tp = [s * 0.7, 1.45, -0.15]; curveAdd(H, 'metal', [b, m1, m2, tp], 0.05, 0.02, '#cdbf9e'); curveAdd(H, 'metal', [m1, [s * 0.36, 1.0, -0.15], [s * 0.34, 1.2, -0.25]], 0.035, 0.015, '#cdbf9e'); curveAdd(H, 'metal', [m2, [s * 0.88, 1.3, 0.2], [s * 1.0, 1.4, 0.32]], 0.03, 0.012, '#cdbf9e'); curveAdd(H, 'metal', [[s * 0.3, 0.55, 0.1], [s * 0.32, 0.62, -0.2], [s * 0.3, 0.66, -0.35]], 0.03, 0.012, '#cdbf9e'); }
    H.add('hide', scaleGeo(), s * 0.2, 0.16, -0.32, 0.22, 0.12, 0.3, light, -0.1, 0, s * -0.6);
    H.add('fur', GEO.cone3, s * 0.3, -0.05, 0.1, 0.12, 0.34, 0.1, dark, 0.8, 0, s * -1.2);
    for (let i = 0; i < 5; i++) H.add('metal', GEO.cone3, s * (0.15 - i * 0.004), -0.17, -0.32 - i * 0.1, 0.035, 0.11, 0.035, TOOTH, Math.PI, 0, 0);
    H.add('metal', GEO.cone3, s * 0.12, -0.22, -0.78, 0.05, 0.2, 0.05, TOOTH, Math.PI, 0, 0);
  }
  H.into(head);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, acc, 0.09 - k * 0.015, 0.065 - k * 0.01, 0.05, s * (0.21 - k * 0.03), 0.13 + k * 0.07, -0.33 + k * 0.12, null, acc));
  const jaw = pivot(0, -0.16, -0.12), J = Parts(kit);
  J.add('hide', GEO.snout, 0, -0.06, -0.38, 0.38, 0.14, 0.64, dark).add('skin', GEO.box, 0, 0.0, -0.38, 0.26, 0.03, 0.5, '#7a2a2a');
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) J.add('metal', GEO.cone3, s * 0.13, 0.03, -0.3 - i * 0.1, 0.03, 0.1, 0.03, TOOTH); J.add('metal', GEO.cone3, s * 0.1, 0.05, -0.66, 0.045, 0.17, 0.045, TOOTH); }
  head.add(J.into(jaw)); body.add(head);
  const legs = [];
  [[-0.34, -0.62, 0], [0.34, -0.62, 0], [-0.36, 0.6, 1], [0.36, 0.6, 1]].forEach(([x, z, hind]) => {
    const l = pivot(x, 0.8, z), L = Parts(kit), s = Math.sign(x);
    if (!hind) { L.add('hide', GEO.fsph, s * 0.02, 0.1, 0, 0.42, 0.62, 0.48, col); curveAdd(L, 'hide', [[0, 0.0, 0], [0, -0.32, 0.06], [0, -0.58, -0.02], [0, -0.74, -0.06]], 0.17, 0.1, mid); }
    else { L.add('hide', GEO.fsph, s * 0.02, 0.08, 0.04, 0.48, 0.66, 0.6, col); curveAdd(L, 'hide', [[0, 0.0, 0.05], [0, -0.3, 0.22], [0, -0.52, 0.28], [0, -0.75, 0.0]], 0.18, 0.09, mid); }
    L.add('hide', GEO.fsph, 0, -0.77, -0.1, 0.26, 0.12, 0.32, dark);
    for (let i = 0; i < 2; i++) L.add('hide', scaleGeo(), s * 0.08, -0.2 - i * 0.22, hind ? 0.18 : 0.02, 0.18, 0.1, 0.2, i ? light : col, 0, 0, -s * 1.3);
    talons(L, [0, -0.78, -0.18], 4, 0.2, 0.28, CLAW, -0.4);
    l.add(L.into(new THREE.Group())); body.add(l); legs.push(l);
  });
  return Object.assign({ g, body, bs: sc, parts: { legs, head, jaw, tail }, mats, sc, h: 1.9 * sc, shape: 'beast' }, CDEF);
}

// ===== crawler: an armoured, many-eyed spider with a fungal glow =====
function cCrawler(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam);
  const R = [{ y: -0.1, w: 0.36, d: 0.3, zo: 0.7 }, { y: 0.35, w: 0.56, d: 0.42, zo: 0.74 }, { y: 0.85, w: 0.52, d: 0.4, zo: 0.72 }, { y: 1.15, w: 0.36, d: 0.32, zo: 0.66 }, { y: 1.38, w: 0.2, d: 0.2, zo: 0.6 }];
  const P = Parts(kit); P.add('chitin', cGeo('crw_t', () => zLoft(R, 12, 0.7)), 0, 0, 0, 1, 1, 1, mid);
  plateRows(P, R, 0.05, 1.1, 0.26, [-0.75, 0, 0.75], 0.42, [col, light, col], 'chitin');
  for (let i = 0; i < 4; i++) P.add('chitin', GEO.cone4, (i - 1.5) * 0.18, 1.12, -0.25 - (i % 2) * 0.3, 0.07, 0.24, 0.07, dark, -0.3, 0, (i - 1.5) * 0.2);
  // the head: a toothed maw beneath a cluster of eyes, two long feelers
  P.add('chitin', GEO.fhead, 0, 0.62, -1.28, 0.5, 0.42, 0.42, col);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; P.add('metal', GEO.cone3, Math.cos(a) * 0.14, 0.5 + Math.sin(a) * 0.1, -1.46, 0.035, 0.13, 0.035, TOOTH, -Math.PI / 2 + Math.sin(a) * 0.5, 0, Math.cos(a) * -0.5); }
  P.add('skin', GEO.fsph, 0, 0.5, -1.42, 0.24, 0.17, 0.1, '#3a0e12');
  for (const s of [-1, 1]) curveAdd(P, 'chitin', [[s * 0.1, 0.82, -1.36], [s * 0.22, 1.25, -1.62], [s * 0.38, 1.7, -1.72], [s * 0.6, 2.0, -1.62]], 0.03, 0.01, dark);
  P.into(body);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, r = i < 2 ? 0.09 : 0.065; body.add(mkMesh(GEO.fsph, '#0c0a10', r * 1.3, r * 1.1, r, s * (i < 2 ? 0.1 : 0.21), 0.78 + (i < 2 ? 0 : 0.02), -1.45 + (i < 2 ? 0 : 0.06), mats)); }
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; body.add(mkMesh(GEO.sph, acc, 0.06, 0.05, 0.04, s * (0.06 + (i >> 1) * 0.2), 0.9 + (i >> 1) * 0.02, -1.38 + (i >> 1) * 0.08, null, acc)); }
  const mkMand = (side) => { const pv = pivot(side * 0.17, 0.55, -1.32), M = Parts(kit); curveAdd(M, 'chitin', [[0, 0.02, 0], [side * 0.05, -0.08, -0.14], [side * 0.02, -0.26, -0.2], [side * -0.04, -0.4, -0.14]], 0.06, 0.02, light); body.add(M.into(pv)); return pv; };
  const mandL = mkMand(-1), mandR = mkMand(1);
  const cv = fam._cv || ['spider', 'scorpion', 'beetle'][fam.seed % 3];
  if (cv === 'scorpion') { const CP = Parts(kit); for (const s of [-1, 1]) { const a0 = [s * 0.3, 0.55, -1.1], e = [s * 0.75, 0.6, -1.45], w = [s * 0.6, 0.62, -1.95]; curveAdd(CP, 'chitin', [a0, e, w], 0.09, 0.12, mid); CP.add('chitin', GEO.fsph, w[0], w[1], w[2], 0.34, 0.26, 0.42, col); CP.add('chitin', GEO.cone4, w[0] - s * 0.08, w[1], w[2] - 0.32, 0.1, 0.36, 0.08, light, -Math.PI / 2, 0, s * 0.2).add('chitin', GEO.cone4, w[0] + s * 0.08, w[1] + 0.02, w[2] - 0.28, 0.08, 0.3, 0.07, dark, -Math.PI / 2, 0, -s * 0.35); } CP.into(body); }
  // the abdomen hangs off tailG so it bobs and swings when it strikes
  const A = [{ y: 0.3, w: 0.32, d: 0.3, zo: 0.0 }, { y: -0.1, w: 0.72, d: 0.6, zo: 0.12 }, { y: -0.6, w: 0.86, d: 0.74, zo: 0.2 }, { y: -1.1, w: 0.72, d: 0.62, zo: 0.14 }, { y: -1.45, w: 0.32, d: 0.3, zo: 0.02 }];
  const tailG = pivot(0, 0.8, 0.95), T = Parts(kit);
  if (cv === 'scorpion') { T.add('chitin', cGeo('crw_s', () => zLoft([{ y: 0.3, w: 0.3, d: 0.26 }, { y: -0.2, w: 0.5, d: 0.32, zo: 0.05 }, { y: -0.6, w: 0.42, d: 0.28, zo: 0.05 }], 10, 0.75)), 0, 0, 0, 1, 1, 1, mid); let p = [0, 0.1, 0.6], a = 0.35; for (let i = 0; i < 6; i++) { a += 0.42; const q = [0, p[1] + Math.sin(a) * 0.3, p[2] + Math.cos(a) * 0.3]; segAdd(T, 'chitin', p, q, 0.15 - i * 0.012, i % 2 ? col : mid, GEO.fsph); p = q; } T.add('chitin', GEO.fsph, p[0], p[1], p[2], 0.2, 0.22, 0.26, light).add('metal', GEO.cone4, p[0], p[1] - 0.12, p[2] - 0.16, 0.06, 0.3, 0.06, CLAW, -2.4, 0, 0); }
  else if (cv === 'beetle') { T.add('chitin', cGeo('crw_a', () => zLoft(A, 12, 0.75)), 0, 0, 0, 1, 1, 1, mid); for (const s of [-1, 1]) T.add('chitin', cGeo('crw_e', () => zLoft([{ y: 0.32, w: 0.36, d: 0.2 }, { y: -0.2, w: 0.48, d: 0.42 }, { y: -0.8, w: 0.46, d: 0.44 }, { y: -1.4, w: 0.12, d: 0.14 }], 10, 0.7)), s * 0.4, 0.22, 0.05, 1, 1, 1, s > 0 ? col : shade(col, 0.92)); }
  else T.add('chitin', cGeo('crw_a', () => zLoft(A, 12, 0.75)), 0, 0, 0, 1, 1, 1, mid);
  if (cv === 'spider') for (let i = 0; i < 5; i++) { const fy = -0.05 - i * 0.28; for (const a of [-0.9, -0.3, 0.3, 0.9]) { const p = surfAt(A, fy, a); T.add('chitin', scaleGeo(), p[0], p[1], p[2], 0.42, 0.18, 0.36, i % 2 ? col : light, -0.1, 0, -a); } }
  if (cv === 'spider') T.add('chitin', GEO.cone4, 0, -0.05, 1.5, 0.1, 0.2, 0.1, dark, Math.PI / 2, 0, 0);
  if (cv === 'beetle') { const BH = Parts(kit); curveAdd(BH, 'chitin', [[0, 0.82, -1.4], [0, 1.15, -1.75], [0, 1.55, -1.85], [0, 1.75, -1.7]], 0.1, 0.03, dark); BH.into(body); }
  // a few mushroom caps among the plates
  const r2 = new RNG(fam.seed + 31);
  for (let i = 0; i < (cv === 'scorpion' ? 0 : 6); i++) { const p = surfAt(A, -0.2 - r2.next() * 1.0, r2.range(-1.1, 1.1)); T.add('skin', GEO.cyl8, p[0], p[1] + 0.06, p[2], 0.04, 0.12, 0.04, '#cfd8c8').add('skin', GEO.cone, p[0], p[1] + 0.14, p[2], 0.16, 0.08, 0.16, shade(acc, 0.8)); }
  tailG.add(T.into(new THREE.Group()));
  const GL = GParts(); for (let i = 0; i < (cv === 'spider' ? 26 : cv === 'beetle' ? 10 : 0); i++) { const p = surfAt(A, -0.1 - r2.next() * 1.25, r2.range(-1.6, 1.6)); const q = r2.range(0.03, 0.07); GL.add(GEO.ico, p[0], p[1] + 0.02, p[2], q, q, q, i % 4 ? acc : shade(acc, 1.5)); }
  for (let i = 0; i < (cv === 'spider' ? 6 : 0); i++) { const p = surfAt(A, -0.3 - i * 0.18, Math.PI * (i % 2 ? 0.7 : -0.7)); GL.add(GEO.box, p[0], p[1], p[2], 0.02, 0.02, 0.4, shade(acc, 0.7), 0.2, 0, 0); }
  GL.into(tailG); body.add(tailG);
  // eight long legs, knees high, front pair reaching forward
  const legs = [];
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const zz = -1.0 + k * 0.36, l = pivot(s * 0.4, 0.66, zz), L = Parts(kit), dz = [-0.45, -0.12, 0.15, 0.42][k];
    const pts = [[0, 0, 0], [s * 0.48, 0.48, dz * 0.4], [s * 1.0, 0.36, dz * 0.8], [s * 1.25, -0.2, dz], [s * 1.36, -0.66, dz * 1.05]];
    curveAdd(L, 'chitin', pts.slice(0, 3), 0.085, 0.07, mid); curveAdd(L, 'chitin', pts.slice(2), 0.07, 0.035, col);
    L.add('chitin', GEO.fsph, pts[1][0], pts[1][1], pts[1][2], 0.16, 0.16, 0.16, dark).add('chitin', GEO.fsph, pts[2][0], pts[2][1], pts[2][2], 0.13, 0.13, 0.13, dark);
    for (let i = 0; i < 3; i++) { const t = (i + 1) / 4, p = [lerp(pts[1][0], pts[2][0], t), lerp(pts[1][1], pts[2][1], t) + 0.05, lerp(pts[1][2], pts[2][2], t)]; L.add('chitin', GEO.cone4, p[0], p[1], p[2], 0.035, 0.12, 0.035, light, 0, 0, -s * 0.4); }
    L.add('metal', GEO.cone4, pts[4][0], pts[4][1] - 0.02, pts[4][2], 0.04, 0.12, 0.04, CLAW, Math.PI, 0, 0);
    l.add(L.into(new THREE.Group())); body.add(l); legs.push(l);
  }
  return Object.assign({ g, body, bs: sc, parts: { legs, mandL, mandR, tailG }, mats, sc, h: 1.1 * sc, shape: 'crawler' }, CDEF);
}

// ===== wisp: a knot of light, loops of colour wound round a burning core =====
function cWisp(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc } = cPal(fam);
  const bob = pivot(0, 1.4, 0); body.add(bob);
  bob.add(ghost(GEO.ico, shade(acc, 1.6), 1, 0.32, 0.32, 0.32, 0, 0, 0)); bob.add(ghost(GEO.sph2, acc, 0.22, 1.1, 1.1, 1.1, 0, 0, 0, true)); bob.add(ghost(GEO.sph2, col, 0.12, 1.75, 1.75, 1.75, 0, 0, 0, true));
  const r = new RNG(fam.seed + 5), pal = [acc, shade(acc, 1.5), col, '#ffd27a', '#b48aff', '#7ae8ff', shade(acc, 0.8)];
  const ring = new THREE.Group(), orbit = new THREE.Group(), tails = new THREE.Group(), loops = [];
  for (let i = 0; i < 16; i++) {
    const rad = r.range(0.48, 0.92), tube = r.range(0.01, 0.026), arc = r.range(3.4, TAU);
    const rq = Math.round(rad * 20) / 20, aq = Math.round(arc * 4) / 4, tq = Math.round(tube * 200) / 200 || 0.01, geo = cGeo('wl' + rq + '|' + aq + '|' + tq, () => new THREE.TorusGeometry(rq, tq, 3, 40, aq));
    const mt = new THREE.MeshBasicMaterial({ color: hexInt(pal[i % pal.length]), transparent: true, opacity: r.range(0.55, 0.95), depthWrite: false }); if (THREE.AdditiveBlending !== undefined) mt.blending = THREE.AdditiveBlending;
    const lp = new THREE.Mesh(geo, mt); const holder = new THREE.Group(); holder.add(lp);
    holder.rotation.set(r.range(0, TAU), r.range(0, TAU), r.range(0, TAU)); holder.userData.sp = [r.range(-1.2, 1.2), r.range(-1.5, 1.5)];
    (i % 2 ? ring : orbit).add(holder); loops.push(holder);
  }
  for (let i = 0; i < 14; i++) { const a = r.range(0, TAU), b = r.range(-1, 1), d = r.range(0.5, 1.0); orbit.add(ghost(GEO.ico, pal[i % pal.length], 0.9, 0.05, 0.05, 0.05, Math.cos(a) * d * Math.sqrt(1 - b * b), b * d, Math.sin(a) * d * Math.sqrt(1 - b * b), true)); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const t = ghost(GEO.cone, pal[i % pal.length], 0.25, 0.12, 1.1, 0.12, Math.cos(a) * 0.25, -0.95, Math.sin(a) * 0.25, true); t.rotation.set(Math.PI, 0, Math.cos(a) * 0.3); tails.add(t); }
  const wsv = fam._wsv !== undefined ? fam._wsv : fam.seed % 3;
  if (wsv === 1) { const SK = Parts(kit); SK.add('hide', GEO.fhead, 0, 0.04, 0, 0.42, 0.44, 0.46, BONE).add('hide', GEO.box, 0, -0.14, -0.12, 0.26, 0.1, 0.18, BONED); for (const s of [-1, 1]) SK.add('skin', GEO.fsph, s * 0.09, 0.05, -0.19, 0.11, 0.09, 0.05, '#0a0606'); bob.add(SK.into(new THREE.Group())); for (const s of [-1, 1]) bob.add(ghost(GEO.sph, shade(acc, 1.5), 1, 0.07, 0.07, 0.05, s * 0.09, 0.05, -0.22)); const FL = GParts(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; FL.add(GEO.cone, Math.cos(a) * 0.14, 0.32, Math.sin(a) * 0.14, 0.14, 0.42, 0.14, i % 2 ? acc : shade(acc, 1.5), Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); } FL.into(bob, 0.8); }
  if (wsv === 2) { const CR = Parts(kit); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, b = (i % 3 - 1) * 0.6; CR.add('metal', GEO.cone4, Math.cos(a) * 0.62, b * 0.5, Math.sin(a) * 0.62, 0.14, 0.5, 0.14, i % 2 ? shade(acc, 0.8) : col, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); } orbit.add(CR.into(new THREE.Group())); }
  bob.add(ring, orbit, tails);
  const m = Object.assign({ g, body, bs: sc, parts: { orbit, ring, tails }, bob, mats, sc, h: 2.5 * sc, shape: 'wisp' }, CDEF);
  m.xan = (t, mv, dt) => { for (const h of loops) { h.rotation.x += dt * h.userData.sp[0]; h.rotation.z += dt * h.userData.sp[1]; } };
  return m;
}

// ===== serpent: a crested wyrm; every other one is a three-headed hydra =====
function serpentHead(kit, pal, acc) {
  const { col, dark, light, mid } = pal, head = new THREE.Group(), H = Parts(kit);
  H.add('hide', GEO.fhead, 0, 0.02, 0.04, 0.6, 0.42, 0.7, col).add('hide', GEO.snout, 0, -0.02, -0.46, 0.46, 0.26, 0.74, col).add('hide', GEO.snout, 0, 0.08, -0.42, 0.3, 0.1, 0.6, dark);
  H.add('hide', scaleGeo(), 0, 0.2, -0.22, 0.3, 0.1, 0.32, light).add('metal', GEO.cone4, 0, 0.26, 0.22, 0.14, 0.62, 0.08, BONE, 1.15, 0, 0);
  for (const s of [-1, 1]) {
    H.add('metal', GEO.cone4, s * 0.18, 0.22, 0.12, 0.12, 0.5, 0.07, BONE, 1.0, 0, s * -0.45).add('metal', GEO.cone4, s * 0.3, 0.06, 0.12, 0.12, 0.42, 0.06, BONE, 1.3, 0, s * -1.0);
    H.add('metal', GEO.cone4, s * 0.17, 0.2, -0.28, 0.1, 0.24, 0.05, BONE, 0.6, 0, s * -0.4);
    for (let i = 0; i < 5; i++) H.add('metal', GEO.cone3, s * (0.17 - i * 0.012), -0.14, -0.3 - i * 0.09, 0.03, 0.1, 0.03, TOOTH, Math.PI, 0, 0);
    H.add('metal', GEO.cone3, s * 0.12, -0.2, -0.74, 0.05, 0.24, 0.05, TOOTH, Math.PI - 0.15, 0, 0);
  }
  H.into(head);
  const G = GParts(); for (const s of [-1, 1]) G.add(GEO.box, s * 0.24, 0.1, -0.06, 0.02, 0.02, 0.36, acc, 0, s * 0.2, 0); G.into(head);
  for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, acc, 0.1, 0.08, 0.06, s * 0.21, 0.13, -0.3, null, acc));
  const jaw = pivot(0, -0.14, -0.18), J = Parts(kit);
  J.add('hide', GEO.snout, 0, -0.05, -0.34, 0.4, 0.12, 0.66, dark).add('skin', GEO.box, 0, 0.0, -0.32, 0.28, 0.02, 0.5, '#6a1e2a');
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) J.add('metal', GEO.cone3, s * 0.14, 0.03, -0.24 - i * 0.1, 0.03, 0.1, 0.03, TOOTH); J.add('skin', GEO.box, s * 0.025, 0.04, -0.62, 0.02, 0.012, 0.2, '#b04050', 0, s * 0.3, 0); }
  head.add(J.into(jaw));
  return { head, jaw };
}
function cSerpent(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), pal = cPal(fam), { col, acc, dark, light, mid } = pal;
  const N = 11, segs = [], sg = cGeo('srp_s', () => zLoft([{ y: 0.36, w: 0.42, d: 0.42 }, { y: 0, w: 0.5, d: 0.5, f: 0.9 }, { y: -0.36, w: 0.42, d: 0.42 }], 10, 0.85));
  for (let i = 0; i < N; i++) {
    const r = 0.5 - i * 0.035, s = new THREE.Group(); s.position.set(0, r, -1.9 + i * 0.5);
    const P = Parts(kit); P.add('hide', sg, 0, 0, 0, r * 2.05, r * 1.85, 0.66, i % 2 ? col : mid);
    P.add('hide', GEO.box, 0, -r * 0.8, 0, r * 1.15, 0.05, 0.4, light);
    for (const a of [-1.2, -0.45, 0.45, 1.2]) P.add('hide', scaleGeo(), Math.sin(a) * r * 1.0, Math.cos(a) * r * 0.92, 0.04, r * 0.75, r * 0.3, 0.34, Math.abs(a) > 1 ? dark : col, -0.1, 0, -a);
    if (i < N - 2) P.add('hide', GEO.cone4, 0, r * 0.95, 0.05, 0.08, 0.3 - i * 0.012, 0.05, shade(acc, 0.45), 0.6, 0, 0);
    s.add(P.into(new THREE.Group()));
    const G = GParts(); for (const sd of [-1, 1]) G.add(GEO.box, sd * r * 0.98, r * 0.15 * (i % 3), 0, 0.016, 0.016, 0.42, acc, 0.15 * (i % 2 ? 1 : -1), sd * 0.1, 0); G.into(s);
    body.add(s); segs.push(s);
  }
  const tip = new THREE.Group(); tip.position.set(0, 0.2, -1.9 + N * 0.5); const TP = Parts(kit);
  TP.add('hide', taperGeo(0.05), 0, 0, -0.05, 0.3, 0.3, 0.8, dark).add('metal', GEO.cone4, 0, 0.08, 0.5, 0.06, 0.24, 0.04, BONE, 0.8, 0, 0); tip.add(TP.into(new THREE.Group())); body.add(tip);
  const main = serpentHead(kit, pal, acc), head = pivot(0, 0.62, -2.15); head.add(main.head); body.add(head);
  const hood = pivot(0, 0.05, 0.22), HD = Parts(kit);
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; HD.add('hide', GEO.cone4, Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0.05, 0.1, 0.9, 0.04, i % 2 ? dark : shade(acc, 0.5), 0, 0, -a); }
  HD.add('hide', GEO.disc, 0, 0.3, 0.06, 1.3, 1.0, 0.05, mid); hood.add(HD.into(new THREE.Group())); hood.scale.setScalar(0.4); head.add(hood);
  const m = Object.assign({ g, body, bs: sc, parts: { segs, head, jaw: main.jaw, hood, tip }, mats, sc, h: 1.4 * sc, shape: 'serpent' }, CDEF);
  const sv = fam._hydra ? 0 : fam._sv !== undefined ? fam._sv : fam.seed % 3;
  if (sv === 2) { for (let i = 1; i < N - 1; i++) { const r = 0.5 - i * 0.035, FN = Parts(kit); FN.add('skin', cGeo('fin', () => flatGeoTwoSided([0, 0, -0.26, 0, 0.42, 0.05, 0, 0, 0.26])), 0, r * 0.9, 0, 1, 1 - i * 0.05, 1, shade(acc, 0.55)); FN.into(segs[i]); } const HF = Parts(kit); for (const s of [-1, 1]) HF.add('skin', flatGeoTwoSided([0, 0.1, 0, s * 0.5, 0.3, 0.4, s * 0.45, -0.1, 0.35]), s * 0.25, 0, 0.05, 1, 1, 1, shade(acc, 0.55)); HF.into(main.head); }
  if (sv === 0) { // the hydra: two more heads on long necks rising from the shoulders
    const necks = [];
    for (const s of [-1, 1]) {
      const chain = []; let prev = pivot(s * 0.32, 0.25, 0.05); segs[1].add(prev); prev.rotation.set(-0.3, 0, -s * 0.35); chain.push(prev);
      for (let i = 0; i < 5; i++) { const nx = pivot(0, i ? 0.4 : 0.05, 0), NP = Parts(kit), rr = 0.3 - i * 0.025; NP.add('hide', GEO.limb, 0, 0.2, 0, rr * 2, 0.5, rr * 1.9, i % 2 ? col : mid).add('hide', GEO.box, 0, 0.2, -rr * 0.8, rr * 1.1, 0.42, 0.05, light).add('hide', GEO.cone4, 0, 0.2, rr * 0.95, 0.06, 0.22, 0.05, shade(acc, 0.45), -1.2, 0, 0); nx.add(NP.into(new THREE.Group())); prev.add(nx); chain.push(nx); prev = nx; }
      const hd = serpentHead(kit, pal, acc), hp = pivot(0, 0.42, 0); hp.add(hd.head); hd.head.scale.setScalar(0.85); prev.add(hp);
      necks.push({ chain, hp, jaw: hd.jaw, s });
    }
    m.parts.necks = necks;
    m.xan = (t, mv, dt) => {
      const P = m.parts, a = m.atk > 0 ? m.atk : 0;
      for (const n of necks) { let sx = 0; n.chain.forEach((c, i) => { if (!i) return; c.rotation.x = 0.12 + Math.sin(t * 1.6 + i * 0.6 + n.s) * 0.12 - a * 0.15; c.rotation.z = Math.sin(t * 1.1 + i * 0.8 + n.s * 2) * 0.1 + n.s * 0.06; sx += c.rotation.x; }); n.hp.rotation.x = -(sx - 0.3) + 0.05; n.hp.rotation.z = n.s * 0.3; n.jaw.rotation.x = P.jaw.rotation.x * 0.9 + Math.max(0, Math.sin(t * 0.9 + n.s)) * 0.25; }
    };
  }
  return m;
}

// ===== ooze: a heaving mass that has swallowed whole knights, a seed-core at its heart =====
function cOoze(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam);
  const bob = pivot(0, 0, 0); body.add(bob);
  const shell = new THREE.Group(); shell.scale.set(1.9, 1.5, 1.9); shell.position.y = 0.75; bob.add(shell);
  const goo = mkMesh(GEO.fsph2, col, 1, 1, 1, 0, 0, 0, mats); goo.material.transparent = true; goo.material.opacity = 0.72; shell.add(goo);
  shell.add(ghost(GEO.fsph2, shade(acc, 0.6), 0.28, 0.86, 0.8, 0.86, 0, -0.02, 0));
  const r = new RNG(fam.seed + 13), rust = '#6e5640', iron = '#8a8478';
  const A = Parts(kit);
  // a swallowed helmet, a breastplate, pauldrons and a mailed arm, half out of the slime
  A.add('metal', GEO.fsph2, -0.24, 0.16, -0.36, 0.2, 0.18, 0.2, iron).add('metal', GEO.box, -0.24, 0.15, -0.46, 0.13, 0.025, 0.02, '#141210').add('metal', GEO.box, -0.24, 0.24, -0.38, 0.02, 0.1, 0.2, rust);
  A.add('metal', scaleGeo(), 0.18, 0.02, -0.4, 0.34, 0.12, 0.32, rust, -1.2, 0, 0).add('metal', scaleGeo(), 0.32, 0.14, -0.24, 0.26, 0.1, 0.26, iron, -0.6, 0.6, -0.9);
  for (let i = 0; i < 4; i++) A.add('metal', GEO.cyl8, 0.12 + i * 0.08, -0.22 - i * 0.02, -0.34 + i * 0.03, 0.13, 0.08, 0.13, i % 2 ? rust : iron, 0, 0, Math.PI / 2 - 0.3).add('leather', GEO.cyl8, 0.12 + i * 0.08, -0.22 - i * 0.02, -0.34 + i * 0.03, 0.135, 0.02, 0.135, '#4a3020', 0, 0, Math.PI / 2 - 0.3);
  A.add('mail', GEO.box, 0.26, -0.3, -0.26, 0.26, 0.1, 0.1, '#6a6a70', 0, 0.4, 0);
  for (let i = 0; i < 5; i++) { const a = r.range(0, TAU), b = r.range(-0.3, 0.6); A.add('metal', GEO.fsph2, Math.cos(a) * 0.38, b * 0.4, Math.sin(a) * 0.38, 0.1, 0.06, 0.1, i % 2 ? rust : iron); }
  A.add('metal', GEO.fsph2, 0.15, -0.38, 0.22, 0.12, 0.14, 0.12, BONE).add('metal', GEO.fsph2, -0.3, -0.36, 0.1, 0.11, 0.13, 0.11, BONE);
  if (fam.seed % 2 === 1) { for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3 - 0.1, y = -0.1 + (i % 2) * 0.25; A.add('hide', GEO.fhead, x, y, z, 0.18, 0.2, 0.2, BONE).add('skin', GEO.fsph, x - 0.04, y + 0.02, z - 0.09, 0.05, 0.04, 0.03, '#0a0606').add('skin', GEO.fsph, x + 0.04, y + 0.02, z - 0.09, 0.05, 0.04, 0.03, '#0a0606'); } for (let i = 0; i < 6; i++) curveAdd(A, 'hide', [[-0.1, -0.25 + i * 0.06, 0.1], [0.1, -0.22 + i * 0.06, 0.25], [0.25, -0.25 + i * 0.06, 0.2]], 0.02, 0.015, BONE); }
  shell.add(A.into(new THREE.Group()));
  // the core: a seed-pod of hard petals cradling glowing seeds
  const core = pivot(0, 0.08, -0.12), C = Parts(kit);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; C.add('hide', GEO.cone4, Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.02, 0.1, 0.2, 0.05, i % 2 ? '#5a3a2a' : '#7a5238', 0, 0, a - Math.PI / 2); }
  C.add('hide', GEO.fsph2, 0, 0, 0.04, 0.28, 0.28, 0.2, '#3a2420'); core.add(C.into(new THREE.Group()));
  const GS = GParts(); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.03 + (i % 3) * 0.035; GS.add(GEO.ico, Math.cos(a) * d, Math.sin(a) * d, -0.06, 0.04, 0.04, 0.04, i % 2 ? acc : shade(acc, 1.6)); } GS.into(core); shell.add(core);
  const bubbles = new THREE.Group(); for (let i = 0; i < 6; i++) bubbles.add(ghost(GEO.sph, shade(acc, 1.3), 0.5, 0.09, 0.09, 0.09, Math.cos(i * 1.6) * 0.34, 0.25 + (i % 3) * 0.08, Math.sin(i * 1.6) * 0.34)); bob.add(bubbles);
  bob.add(ghost(GEO.fsph2, shade(col, 1.2), 0.45, 2.8, 0.08, 2.6, 0, 0.03, -0.1));
  const DR = GParts(); for (let i = 0; i < 7; i++) { const a = -2.4 + i * 0.5; DR.add(GEO.fsph, Math.cos(a) * 1.05, 0.06, Math.sin(a) * 0.95 - 0.1, 0.32, 0.06, 0.18, shade(acc, 0.9), 0, -a, 0); } DR.into(bob, 0.55);
  const arms = [];
  for (const s of [-1, 1]) { const ar = new THREE.Group(); const gp = mkMesh(GEO.fsph2, col, 1, 1, 1, 0, 0, 0, mats); gp.material.transparent = true; gp.material.opacity = 0.75; ar.add(gp); const B = Parts(kit); for (let i = 0; i < 3; i++) B.add('metal', scaleGeo(), s * 0.3, 0.2, -0.3 + i * 0.25, 0.4, 0.14, 0.4, i % 2 ? rust : iron, 0, 0, -s * 0.8); B.add('mail', GEO.box, 0, -0.1, -0.1, 0.8, 0.3, 0.6, '#6a6a70'); ar.add(B.into(new THREE.Group())); ar.position.set(s * 0.95, 0.35, -0.25); ar.scale.set(0.5, 0.5, 0.7); bob.add(ar); arms.push(ar); }
  const m = Object.assign({ g, body, bs: sc, bob, parts: { shell, bubbles, arms }, mats, sc, h: 1.9 * sc, shape: 'ooze' }, CDEF);
  m.xan = (t) => { core.rotation.z = t * 0.6; core.scale.setScalar(1 + Math.sin(t * 3) * 0.06); };
  return m;
}

// ===== dragon: horned, scaled, harnessed in battered plate and chain =====
function cDragon(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam), belly = shade(col, 1.45);
  const R = [{ y: -1.6, w: 0.42, d: 0.48, zo: 1.55 }, { y: -1.0, w: 0.8, d: 0.85, zo: 1.55 }, { y: -0.2, w: 0.86, d: 0.86, zo: 1.6, f: 0.92 }, { y: 0.6, w: 0.92, d: 1.0, zo: 1.75, f: 1.1 }, { y: 1.2, w: 0.66, d: 0.76, zo: 2.0 }, { y: 1.55, w: 0.42, d: 0.48, zo: 2.12 }];
  const P = Parts(kit); P.add('hide', cGeo('drg_t', () => zLoft(R, 14, 0.75)), 0, 0, 0, 1, 1, 1, col);
  plateRows(P, R, -1.4, 1.3, 0.24, [-1.25, -0.62, 0, 0.62, 1.25], 0.4, [col, mid, dark]);
  plateRows(P, R, -1.0, 1.0, 0.3, [-1.85, 1.85], 0.32, [mid, col]);
  for (let i = 0; i < 9; i++) { const p = surfAt(R, -1.45 + i * 0.32, 0); P.add('hide', GEO.cone4, 0, p[1] + 0.12, p[2], 0.1, 0.42 - Math.abs(i - 4) * 0.03, 0.26, dark, 0.35, 0, 0); }
  for (let i = 0; i < 8; i++) { const p = surfAt(R, -0.9 + i * 0.3, Math.PI); P.add('hide', GEO.box, 0, p[1] + 0.02, p[2], 0.95 - Math.abs(i - 4) * 0.08, 0.06, 0.24, belly); }
  // the harness: three dented breastplates with spikes, a chain across the chest and a hanging mail skirt
  const iron = '#7a746a', rust = '#6a5444';
  for (const [x, y, z, w, ry] of [[0, 1.75, -1.68, 0.95, 0], [-0.55, 1.55, -1.4, 0.7, -0.6], [0.55, 1.55, -1.4, 0.7, 0.6]]) { P.add('metal', scaleGeo(), x, y, z, w, 0.22, 0.78, iron, -1.25, ry, 0); P.add('metal', GEO.cone4, x * 1.15, y + 0.18, z - 0.12, 0.08, 0.26, 0.08, '#9a948a', -0.5, 0, x * -0.6); }
  for (let i = 0; i < 12; i++) { const a = -1.15 + i * 0.21, x = Math.sin(a) * 0.95, y = 1.25 + Math.cos(a) * 0.35 - 0.3, z = -1.42 + Math.abs(a) * 0.3; P.add('metal', GEO.cyl8, x, y, z, 0.1, 0.03, 0.06, '#5a5650', 0, a, i % 2 ? Math.PI / 2 : 0); }
  for (let i = 0; i < 7; i++) { const a = -1.6 + i * 0.53; const p = surfAt(R, 0.35, Math.PI - a * 0.6); P.add('mail', GEO.box, p[0], p[1] - 0.22, p[2], 0.34, 0.5, 0.04, '#686870', 0, 0, -a * 0.25); }
  P.add('leather', GEO.box, 0, 1.45, -0.4, 1.9, 0.12, 0.12, '#4a3020', 0, 0, 0);
  P.into(body);
  const neck = pivot(0, 2.0, -1.1), N = Parts(kit);
  curveAdd(N, 'hide', [[0, -0.1, 0.15], [0, 0.45, -0.3], [0, 0.95, -0.7], [0, 1.35, -1.05]], 0.52, 0.34, col);
  for (let i = 0; i < 5; i++) N.add('hide', GEO.box, 0, 0.1 + i * 0.28, -0.42 - i * 0.2, 0.46 - i * 0.03, 0.06, 0.2, belly, -0.7, 0, 0).add('hide', GEO.cone4, 0, 0.45 + i * 0.24, 0.05 - i * 0.22, 0.08, 0.32, 0.2, dark, 0.6, 0, 0);
  neck.add(N.into(new THREE.Group())); body.add(neck);
  const head = pivot(0, 1.4, -1.15), H = Parts(kit);
  H.add('hide', GEO.fhead, 0, 0.04, 0.0, 0.72, 0.52, 0.78, col).add('hide', GEO.snout, 0, -0.02, -0.62, 0.52, 0.36, 1.0, col).add('hide', GEO.snout, 0, 0.1, -0.56, 0.36, 0.12, 0.9, dark);
  for (let i = 0; i < 5; i++) H.add('hide', scaleGeo(), 0, 0.24 - i * 0.03, -0.62 + i * 0.16, 0.34, 0.12, 0.26, i % 2 ? mid : col, -0.2, 0, 0);
  for (const s of [-1, 1]) {
    H.add('hide', GEO.cone4, s * 0.22, 0.24, -0.36, 0.12, 0.22, 0.08, dark, 0.7, 0, s * -0.5).add('metal', GEO.fsph, s * 0.1, 0.02, -1.08, 0.06, 0.04, 0.05, '#1a1010');
    for (let i = 0; i < 3; i++) H.add('hide', GEO.cone4, s * (0.36 - i * 0.03), -0.06 + i * 0.1, 0.12 + i * 0.06, 0.07, 0.3, 0.05, dark, 1.2, 0, s * -0.9);
    for (let i = 0; i < 6; i++) H.add('metal', GEO.cone3, s * (0.2 - i * 0.012), -0.2, -0.34 - i * 0.11, 0.035, 0.12, 0.035, TOOTH, Math.PI, 0, 0);
    const dv = fam.seed % 3;
    if (dv === 1) { for (let k = 0; k < 4; k++) curveAdd(H, 'metal', [[s * (0.12 + k * 0.08), 0.3 - k * 0.04, 0.15 + k * 0.05], [s * (0.18 + k * 0.12), 0.45 - k * 0.06, 0.55 + k * 0.08], [s * (0.22 + k * 0.15), 0.52 - k * 0.1, 0.95 + k * 0.08]], 0.07 - k * 0.01, 0.015, '#8a7a62'); continue; }
    if (dv === 2) { H.add('skin', flatGeoTwoSided([0, 0, 0, s * 0.9, 0.5, 0.3, s * 0.75, -0.3, 0.45]), s * 0.3, 0.05, 0.2, 1, 1, 1, shade(acc, 0.5)); for (let k = 0; k < 4; k++) segAdd(H, 'metal', [s * 0.3, 0.05, 0.2], [s * (0.3 + 0.85 * Math.cos(k * 0.35 - 0.3)), 0.05 + 0.6 * Math.sin(k * 0.35 - 0.3) + 0.1, 0.2 + 0.4], 0.025, BONE, GEO.cone4); continue; }
    // curled ram horns
    const pts = []; for (let k = 0; k <= 10; k++) { const a = k * 0.5, rr = 0.36 - k * 0.022; pts.push([s * (0.3 + k * 0.045), 0.08 + rr * Math.cos(a), 0.25 + rr * Math.sin(a)]); }
    curveAdd(H, 'metal', pts, 0.1, 0.025, '#8a7a62');
    for (let k = 1; k < 10; k += 2) H.add('metal', GEO.cyl8, pts[k][0], pts[k][1], pts[k][2], 0.17 - k * 0.012, 0.03, 0.17 - k * 0.012, '#6a5a48', k * 0.5, 0, 0);
  }
  H.into(head);
  for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, acc, 0.12, 0.08, 0.08, s * 0.27, 0.15, -0.36, null, acc));
  const jaw = pivot(0, -0.18, -0.3), J = Parts(kit); J.add('hide', GEO.snout, 0, -0.06, -0.5, 0.44, 0.14, 0.86, dark).add('skin', GEO.box, 0, 0, -0.46, 0.3, 0.02, 0.7, '#6a1e1e');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) J.add('metal', GEO.cone3, s * 0.17, 0.04, -0.3 - i * 0.12, 0.035, 0.11, 0.035, TOOTH);
  head.add(J.into(jaw)); neck.add(head);
  const legs = [];
  for (const [x, z, hind] of [[-0.75, -0.8, 0], [0.75, -0.8, 0], [-0.8, 0.9, 1], [0.8, 0.9, 1]]) {
    const l = pivot(x, 1.25, z), L = Parts(kit), s = Math.sign(x);
    if (hind) { L.add('hide', GEO.fsph, s * 0.05, -0.05, 0.05, 0.75, 0.95, 0.95, col); curveAdd(L, 'hide', [[0, -0.2, 0.1], [0, -0.6, 0.35], [0, -0.95, 0.3], [0, -1.22, 0.0]], 0.3, 0.16, mid); }
    else { L.add('hide', GEO.fsph, s * 0.05, 0.0, 0, 0.6, 0.75, 0.7, col); curveAdd(L, 'hide', [[0, -0.2, 0], [0, -0.6, 0.1], [0, -0.95, 0.0], [0, -1.22, -0.08]], 0.24, 0.14, mid); }
    for (let i = 0; i < 3; i++) L.add('hide', scaleGeo(), s * 0.18, -0.3 - i * 0.28, hind ? 0.28 : 0.06, 0.3, 0.14, 0.3, i % 2 ? dark : col, 0, 0, -s * 1.3);
    L.add('hide', GEO.fsph, 0, -1.24, -0.12, 0.42, 0.16, 0.5, dark); talons(L, [0, -1.25, -0.32], 4, 0.34, 0.32, CLAW, -0.45);
    l.add(L.into(new THREE.Group())); body.add(l); legs.push(l);
  }
  const wL = pivot(-0.6, 2.3, -0.2), wR = pivot(0.6, 2.3, -0.2);
  for (const [w, s] of [[wL, -1], [wR, 1]]) {
    const W = Parts(kit), sh = [0, 0, 0], el = [s * 1.0, 0.65, 0.25], wr = [s * 2.0, 1.25, 0.45], tips = [[s * 2.7, 0.35, 1.7], [s * 3.0, -0.35, 1.2], [s * 3.05, -0.95, 0.55], [s * 2.45, -1.15, -0.1]];
    curveAdd(W, 'hide', [sh, el, wr], 0.14, 0.09, dark); W.add('hide', GEO.fsph, el[0], el[1], el[2], 0.22, 0.22, 0.22, dark).add('hide', GEO.fsph, wr[0], wr[1], wr[2], 0.18, 0.18, 0.18, dark);
    W.add('metal', GEO.cone4, wr[0], wr[1] + 0.18, wr[2] - 0.1, 0.07, 0.36, 0.07, CLAW, -0.3, 0, -s * 0.3);
    for (const t of tips) curveAdd(W, 'hide', [wr, [(wr[0] + t[0]) / 2, (wr[1] + t[1]) / 2 + 0.08, (wr[2] + t[2]) / 2], t], 0.06, 0.025, dark);
    const T = [], mem = [[s * 0.25, -0.55, 1.2], tips[0], tips[1], tips[2], tips[3], [s * 0.3, -0.3, -0.4]];
    const notch = (a, b, k) => [a[0] + (b[0] - a[0]) * 0.5 - s * 0.1 * k, a[1] + (b[1] - a[1]) * 0.5 + 0.18 * k, a[2] + (b[2] - a[2]) * 0.5 - 0.1 * k];
    for (let i = 0; i + 1 < mem.length; i++) { const a = mem[i], b = mem[i + 1], n = i > 0 && i < mem.length - 2 ? notch(a, b, 1) : null; if (n) { T.push(...wr, ...a, ...n, ...wr, ...n, ...b); } else T.push(...wr, ...a, ...b); }
    T.push(...sh, ...wr, ...mem[0], ...sh, ...mem[mem.length - 1], ...wr);
    W.add('skin', flatGeoTwoSided(T), 0, 0, 0, 1, 1, 1, shade(col, 0.72));
    w.add(W.into(new THREE.Group())); body.add(w);
  }
  const tail = []; let prev = body;
  for (let i = 0; i < 6; i++) { const t = pivot(0, i ? 0 : 1.62, i ? 0.55 : 1.45), TP = Parts(kit), rr = 0.5 - i * 0.07; TP.add('hide', taperGeo(0.82), 0, 0, -0.04, rr * 2, rr * 1.8, 0.66, i % 2 ? col : mid).add('hide', GEO.box, 0, -rr * 0.82, 0.28, rr * 1.1, 0.05, 0.4, belly).add('hide', GEO.cone4, 0, rr * 0.9, 0.25, 0.06, 0.26 - i * 0.02, 0.16, dark, 0.5, 0, 0); if (i === 5) TP.add('metal', scaleGeo(), 0, 0, 0.75, 0.55, 0.12, 0.7, dark, 0, 0, Math.PI / 2); t.add(TP.into(new THREE.Group())); prev.add(t); tail.push(t); prev = t; }
  return Object.assign({ g, body, bs: sc, parts: { head, jaw, neck, wL, wR, legs, tail }, mats, sc, h: 3.4 * sc, shape: 'dragon', fam }, CDEF);
}

// ===== kraken: a warty, bruise-coloured cephalopod; a few arms strapped in salvaged armour =====
function cKraken(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam);
  const bob = pivot(0, 0.4, 0); body.add(bob);
  const R = [{ y: 0.3, w: 1.0, d: 1.0 }, { y: 0.9, w: 1.12, d: 1.15 }, { y: 1.7, w: 1.05, d: 1.15, zo: 0.15 }, { y: 2.5, w: 0.95, d: 1.05, zo: 0.42 }, { y: 3.1, w: 0.72, d: 0.8, zo: 0.62 }, { y: 3.45, w: 0.36, d: 0.42, zo: 0.72 }];
  const squid = fam.seed % 2 === 1, M = Parts(kit);
  if (squid) { M.add('hide', cGeo('krk_q', () => loftGeo([{ y: 0.3, w: 0.95, d: 0.95 }, { y: 1.2, w: 1.0, d: 1.0, zo: 0.1 }, { y: 2.4, w: 0.8, d: 0.85, zo: 0.35 }, { y: 3.5, w: 0.45, d: 0.5, zo: 0.7 }, { y: 4.3, w: 0.08, d: 0.1, zo: 1.0 }], 12, 0.9)), 0, 0, 0, 1, 1, 1, col); for (const s of [-1, 1]) M.add('skin', flatGeoTwoSided([0, 2.9, 0.4, s * 1.1, 3.5, 0.75, 0, 4.25, 0.95]), s * 0.3, 0, 0, 1, 1, 1, shade(col, 0.7)); }
  else M.add('hide', cGeo('krk_m', () => loftGeo(R, 14, 0.85)), 0, 0, 0, 1, 1, 1, col);
  const r = new RNG(fam.seed + 3);
  for (let i = 0; i < 34; i++) { const yy = r.range(0.6, 3.2), a = r.range(0, TAU); let k = 0; while (k < R.length - 2 && R[k + 1].y < yy) k++; const t = (yy - R[k].y) / (R[k + 1].y - R[k].y), w = lerp(R[k].w, R[k + 1].w, t), d = lerp(R[k].d, R[k + 1].d, t), zo = lerp(R[k].zo || 0, R[k + 1].zo || 0, t); const q = r.range(0.07, 0.15); M.add('hide', GEO.fsph, Math.cos(a) * w * 0.98, yy, Math.sin(a) * d * 0.98 + zo, q, q * 0.7, q, i % 3 ? light : dark); }
  M.add('hide', GEO.fsph2, 0, 1.0, 0, 2.0, 0.9, 2.0, mid);
  for (const s of [-1, 1]) M.add('hide', taperGeo(0.7), s * 0.95, 1.0, 0.25, 0.22, 0.22, 0.4, dark, 0, s * 1.2, 0);
  bob.add(M.into(new THREE.Group()));
  const SP = GParts(); for (let i = 0; i < 16; i++) { const yy = r.range(1.2, 3.0), a = r.range(0, TAU); SP.add(GEO.sph, Math.cos(a) * 1.05, yy, Math.sin(a) * 1.08 + 0.3, 0.06, 0.06, 0.06, i % 2 ? shade(acc, 0.8) : '#6ad0b8'); } SP.into(bob, 0.6);
  const head = pivot(0, 1.4, -0.75); bob.add(head);
  for (const s of [-1, 1]) cEye(head, s * 0.72, 0.32, -0.42, 0.36, acc, kit, shade(col, 0.7), 'bar', s * 0.55);
  const BK = Parts(kit); BK.add('metal', GEO.cone4, 0, -0.42, -0.05, 0.3, 0.4, 0.3, '#241e1a', Math.PI, 0, 0).add('hide', GEO.fsph, 0, 0.1, -0.08, 0.7, 0.55, 0.4, mid); head.add(BK.into(new THREE.Group()));
  const tents = [], armed = [0, 3, 5], iron = '#7a7064', rust = '#6a5040';
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + 0.2, chain = []; let prev = pivot(Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8); bob.add(prev); prev.rotation.y = -a + Math.PI / 2; chain.push(prev);
    for (let i = 0; i < 5; i++) {
      const sg = pivot(0, 0, i ? 0.42 : 0.1), S = Parts(kit), rr = 0.3 - i * 0.045;
      S.add('hide', taperGeo(0.85), 0, 0, -0.02, rr * 2.3, rr * 2.0, 0.48, i % 2 ? col : mid);
      if (i > 0) for (const sd of [-1, 1]) S.add('skin', GEO.cyl8, sd * rr * 0.45, -rr * 0.86, 0.22, rr * 0.55, 0.05, rr * 0.55, '#d0a8b8').add('skin', GEO.cyl8, sd * rr * 0.45, -rr * 0.9, 0.22, rr * 0.25, 0.05, rr * 0.25, '#6a3a4a');
      if (armed.includes(k) && i > 0 && i < 4) { for (const sd of [-0.9, 0, 0.9]) S.add('metal', scaleGeo(), Math.sin(sd) * rr, Math.cos(sd) * rr * 0.95, 0.22, rr * 1.4, 0.08, 0.36, i % 2 ? iron : rust, -0.15, 0, -sd); S.add('leather', GEO.cyl8, 0, 0, 0.12, rr * 2.4, 0.05, rr * 2.1, '#3e2a1a', Math.PI / 2, 0, 0).add('mail', GEO.cyl8, 0, -rr * 0.2, 0.32, rr * 2.3, 0.12, rr * 2.0, '#5a5a62', Math.PI / 2, 0, 0).add('metal', GEO.cone4, 0, rr * 1.15, 0.2, 0.05, 0.16, 0.05, '#9a948a'); }
      sg.add(S.into(new THREE.Group())); prev.add(sg); chain.push(sg); prev = sg;
    }
    tents.push(chain);
  }
  return Object.assign({ g, body, bs: sc, bob, parts: { head, tents }, mats, sc, h: 3.6 * sc, shape: 'kraken', fam }, CDEF);
}

// ===== skeleton: a dead knight in spiked plate and red rags, a greatsword in its fist and a cold fire in its ribs =====
function cSkeleton(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark } = cPal(fam), rag = '#7a1e1e', plate = '#6a6458', plateL = '#8a8274';
  const r0 = new RNG(fam.seed);
  const hip = pivot(0, 1.0, 0); body.add(hip);
  const HP = Parts(kit); HP.add('hide', GEO.fsph, 0, 0, 0, 0.48, 0.2, 0.26, BONE);
  for (const s of [-1, 1]) HP.add('hide', GEO.fsph, s * 0.18, 0.06, 0.02, 0.2, 0.22, 0.16, BONED, 0, 0, s * 0.4);
  hip.add(HP.into(new THREE.Group()));
  const rg = (w, h) => cGeo('rag' + w + h, () => prismGeo([[-w, 0], [w, 0], [w * 1.05, -h * 0.6], [w * 0.7, -h * 0.85], [w * 0.35, -h * 0.65], [0, -h], [-w * 0.3, -h * 0.7], [-w * 0.75, -h * 0.9], [-w * 1.05, -h * 0.55]], 0.015));
  const RG = Parts(kit); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; RG.add('cloth', rg(0.12, 0.62 + (i % 3) * 0.12), Math.sin(a) * 0.27, 0.08, -Math.cos(a) * 0.2, 1, 1, 1, i % 2 ? rag : '#3a1a18', 0.08 * Math.cos(a), -a, 0); }
  RG.add('leather', GEO.cyl8, 0, 0.08, 0, 0.58, 0.07, 0.42, '#3a2a1e'); hip.add(RG.into(new THREE.Group()));
  const spine = pivot(0, 0.08, 0); hip.add(spine);
  const S = Parts(kit);
  for (let i = 0; i < 9; i++) S.add('hide', GEO.fsph, 0, 0.06 + i * 0.1, 0.07, 0.08, 0.07, 0.08, i % 2 ? BONE : BONED);
  for (let i = 0; i < 6; i++) { const y = 0.42 + i * 0.075, w = 0.2 + Math.sin((i + 1) / 7 * Math.PI) * 0.06; for (const s of [-1, 1]) curveAdd(S, 'hide', [[s * 0.03, y, 0.08], [s * w, y + 0.01, 0.04], [s * (w + 0.04), y - 0.03, -0.07], [s * w * 0.75, y - 0.06, -0.16], [s * 0.05, y - 0.07, -0.18]], 0.018, 0.014, BONE); }
  S.add('hide', GEO.box, 0, 0.62, -0.18, 0.05, 0.3, 0.03, BONED);
  // breastplate, gorget, spiked pauldrons
  S.add('metal', GEO.chest, 0, 0.83, 0.0, 0.6, 0.26, 0.44, plate).add('metal', GEO.box, 0, 0.8, -0.2, 0.08, 0.16, 0.04, plateL).add('metal', GEO.cyl8, 0, 1.0, 0, 0.26, 0.1, 0.24, plateL);
  for (const s of [-1, 1]) { S.add('metal', GEO.fsph2, s * 0.38, 0.92, 0, 0.36, 0.26, 0.36, plate).add('metal', GEO.fsph2, s * 0.42, 0.84, 0, 0.32, 0.2, 0.32, plateL); for (let k = 0; k < 3; k++) S.add('metal', GEO.cone4, s * (0.34 + k * 0.06), 1.05 - k * 0.04, -0.04 + k * 0.05, 0.05, 0.2, 0.05, '#9a9284', 0, 0, -s * (0.3 + k * 0.3)); for (let k = 0; k < 3; k++) S.add('cloth', rg(0.06, 0.32), s * 0.4, 0.82, -0.1 + k * 0.1, 1, 1, 1, '#3a1a18', 0, s * 1.4, 0); }
  spine.add(S.into(new THREE.Group()));
  const core = GParts(); core.add(GEO.ico, 0, 0.56, -0.02, 0.16, 0.2, 0.14, shade(acc, 1.5)); core.into(spine); spine.add(ghost(GEO.sph2, acc, 0.35, 0.42, 0.5, 0.36, 0, 0.56, -0.02, true));
  const head = pivot(0, 1.12, 0); spine.add(head); const H = Parts(kit);
  H.add('hide', GEO.fhead, 0, 0.1, 0, 0.36, 0.38, 0.4, BONE).add('hide', GEO.box, 0, -0.04, -0.13, 0.24, 0.1, 0.16, BONED);
  for (const s of [-1, 1]) H.add('hide', GEO.fsph, s * 0.13, 0.0, -0.12, 0.08, 0.06, 0.1, BONE).add('skin', GEO.fsph, s * 0.075, 0.1, -0.165, 0.1, 0.08, 0.05, '#0a0606');
  H.add('skin', GEO.cone3, 0, 0.0, -0.19, 0.05, 0.06, 0.03, '#0a0606', Math.PI, 0, 0);
  for (let i = 0; i < 6; i++) H.add('hide', GEO.box, (i - 2.5) * 0.028, -0.07, -0.19, 0.02, 0.035, 0.015, TOOTH);
  if (r0.chance(0.5)) { H.add('metal', GEO.fsph2, 0, 0.2, 0.02, 0.44, 0.3, 0.46, plate).add('metal', GEO.box, 0, 0.36, 0.02, 0.04, 0.12, 0.42, plateL); for (const s of [-1, 1]) H.add('metal', GEO.box, s * 0.2, 0.05, -0.02, 0.03, 0.22, 0.26, plate); }
  head.add(H.into(new THREE.Group()));
  for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, acc, 0.05, 0.05, 0.04, s * 0.075, 0.1, -0.18, null, acc));
  const jaw = pivot(0, -0.08, -0.06), JP = Parts(kit); JP.add('hide', GEO.box, 0, -0.04, -0.08, 0.22, 0.05, 0.16, BONE); for (let i = 0; i < 6; i++) JP.add('hide', GEO.box, (i - 2.5) * 0.028, 0.0, -0.15, 0.02, 0.03, 0.015, TOOTH); head.add(JP.into(jaw));
  const arm = (s) => {
    const sh2 = pivot(s * 0.36, 0.88, 0); spine.add(sh2); const A = Parts(kit);
    A.add('hide', GEO.limb, 0, -0.22, 0, 0.09, 0.44, 0.09, BONE).add('hide', GEO.fsph, 0, -0.44, 0, 0.1, 0.1, 0.1, BONED); sh2.add(A.into(new THREE.Group()));
    const el = pivot(0, -0.45, 0); sh2.add(el); const B = Parts(kit);
    B.add('hide', GEO.limb, -0.025, -0.2, 0, 0.05, 0.4, 0.05, BONE).add('hide', GEO.limb, 0.025, -0.2, 0, 0.045, 0.4, 0.045, BONED).add('metal', GEO.cyl8, 0, -0.22, 0, 0.14, 0.24, 0.14, plate);
    B.add('hide', GEO.box, 0, -0.44, 0, 0.1, 0.08, 0.06, BONE); for (let i = 0; i < 4; i++) B.add('hide', GEO.limb, (i - 1.5) * 0.025, -0.52, -0.02, 0.018, 0.1, 0.018, BONE, 0.4, 0, 0);
    el.add(B.into(new THREE.Group())); return [sh2, el];
  };
  const [aL, eL] = arm(-1), [aR, eR] = arm(1);
  const wv = fam._wv !== undefined ? fam._wv : fam.seed % 3;
  if (wv === 0) { // a greatsword running forward from the right fist
    const W = Parts(kit), blade = cGeo('skl_bl', () => prismGeo(bladeOutline({ y0: 0.12, L: 1.5, w0: 0.085, w1: 0.065, tip: 0.2 }), 0.035));
    W.add('metal', blade, 0, -0.5, -0.04, 1, 1, 1, '#8a8478', -Math.PI / 2, 0, 0).add('metal', GEO.box, 0, -0.5, -0.13, 0.5, 0.06, 0.07, '#5a4a3a').add('leather', GEO.cyl8, 0, -0.5, 0.08, 0.07, 0.36, 0.07, '#3a2418', Math.PI / 2, 0, 0).add('metal', GEO.fsph, 0, -0.5, 0.28, 0.1, 0.1, 0.1, '#5a4a3a');
    for (const s of [-1, 1]) W.add('metal', GEO.cone4, s * 0.27, -0.5, -0.16, 0.05, 0.14, 0.05, '#5a4a3a', 0, 0, -s * Math.PI / 2);
    eR.add(W.into(new THREE.Group()));
    const GW = GParts(); for (let i = 0; i < 6; i++) GW.add(GEO.box, 0, -0.5, -0.4 - i * 0.18, 0.04, 0.012, 0.08, '#c83a2a', 0, i * 0.4, 0); GW.into(eR);
  } else if (wv === 1) { // a bearded axe and a battered round shield
    const W = Parts(kit); W.add('cloth', GEO.cyl8, 0, -0.5, -0.3, 0.07, 1.0, 0.07, '#4a3424', Math.PI / 2, 0, 0).add('metal', cGeo('skl_ax', () => prismGeo([[0.03, 0.12], [0.3, 0.18], [0.36, 0.08], [0.36, -0.36], [0.24, -0.46], [0.18, -0.18], [0.03, -0.06]], 0.04)), 0, -0.5, -0.72, 1, 1, 1, '#8a8478', -Math.PI / 2, 0, Math.PI / 2);
    eR.add(W.into(new THREE.Group()));
    const S2 = Parts(kit); S2.add('cloth', GEO.cyl8, -0.08, -0.36, -0.08, 0.7, 0.06, 0.7, '#4a3424', 0, 0, Math.PI / 2).add('metal', GEO.fsph, -0.12, -0.36, -0.08, 0.2, 0.2, 0.2, '#6a6458'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; S2.add('metal', GEO.box, -0.12, -0.36 + Math.sin(a) * 0.34, -0.08 + Math.cos(a) * 0.34, 0.03, 0.1, 0.04, '#6a6458', a, 0, 0); } eL.add(S2.into(new THREE.Group()));
  } else { // a reaper's scythe
    const W = Parts(kit); W.add('cloth', GEO.cyl8, 0, -0.5, -0.2, 0.06, 2.0, 0.06, '#3a2a1e', Math.PI / 2, 0, 0);
    W.add('metal', cGeo('skl_sc', () => prismGeo(bladeOutline({ y0: 0, L: 0.95, w0: 0.1, w1: 0.04, single: true, back: 0.25, curve: 0.18, tip: 0.1 }), 0.03)), 0, -0.48, -1.18, 1, 1, 1, '#8a8478', 0, Math.PI / 2, -Math.PI / 2 - 0.2);
    eR.add(W.into(new THREE.Group()));
  }
  const leg = (s) => {
    const l = pivot(s * 0.14, -0.05, 0); hip.add(l); const L = Parts(kit); L.add('hide', GEO.limb, 0, -0.22, 0, 0.1, 0.46, 0.1, BONE).add('metal', GEO.fsph2, 0, -0.18, -0.02, 0.18, 0.3, 0.2, plate); l.add(L.into(new THREE.Group()));
    const k = pivot(0, -0.46, 0); l.add(k); const K = Parts(kit);
    K.add('metal', GEO.fsph, 0, 0, -0.03, 0.15, 0.13, 0.15, plateL).add('metal', GEO.cone4, 0, 0.02, -0.12, 0.05, 0.12, 0.05, '#9a9284', -Math.PI / 2, 0, 0).add('hide', GEO.limb, 0, -0.2, 0, 0.07, 0.42, 0.07, BONED).add('metal', GEO.boot, 0, -0.2, -0.02, 0.17, 0.3, 0.16, plate);
    K.add('hide', GEO.box, 0, -0.44, -0.07, 0.11, 0.04, 0.24, BONE); for (let i = 0; i < 3; i++) K.add('hide', GEO.limb, (i - 1) * 0.035, -0.45, -0.21, 0.02, 0.08, 0.02, BONE, -Math.PI / 2, 0, 0);
    k.add(K.into(new THREE.Group())); return l;
  };
  const legs = [leg(-1), leg(1)];
  return Object.assign({ g, body, bs: sc, parts: { head, jaw, spine, aL, aR, eL, eR, legs }, mats, sc, h: 2.3 * sc, shape: 'skeleton', fam }, CDEF);
}

// ===== eyehand: one great eye in a scaled orb, a crown of grasping arms, faces screaming from the flesh, a huge hand propping it up =====
function cEyehand(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam), skin = '#8a6c58', skinD = '#6a5040';
  const bob = pivot(0, 1.6, 0); body.add(bob); const palm = pivot(0, 0.6, 0); bob.add(palm);
  const O = Parts(kit); O.add('hide', GEO.fhead, 0, 0, 0.05, 1.5, 1.45, 1.35, col);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; O.add('hide', GEO.fsph, Math.cos(a) * 0.56, Math.sin(a) * 0.52, -0.5, 0.28, 0.22, 0.22, i % 2 ? light : '#9a3030'); }
  // static arms reaching out of the flesh, and faces caught in it
  const r = new RNG(fam.seed + 17);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.3, el = r.range(-0.5, 0.9), d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el) * 0.8 + 0.25]; if (d[2] < -0.3) d[2] = 0.1; const n = Math.hypot(...d); const b = [d[0] / n * 0.68, d[1] / n * 0.66, d[2] / n * 0.6 + 0.05]; gArm(O, b, d, r.range(0.75, 1.1), i % 2 ? skin : skinD, CLAW, i % 2 ? 1 : -1); }
  for (const [x, y, z] of [[-0.6, 0.35, -0.25], [0.62, 0.3, -0.2], [-0.5, -0.35, -0.3], [0.45, 0.55, 0.0]]) {
    O.add('skin', GEO.fhead, x, y, z, 0.24, 0.3, 0.24, skin).add('skin', GEO.fsph, x, y - 0.07, z - 0.11, 0.08, 0.1, 0.04, '#1a0808');
    for (const s of [-1, 1]) O.add('skin', GEO.fsph, x + s * 0.05, y + 0.04, z - 0.11, 0.04, 0.03, 0.02, '#e8d8c8').add('skin', GEO.box, x + s * 0.05, y + 0.08, z - 0.11, 0.06, 0.015, 0.02, '#3a2418', 0, 0, s * 0.4);
  }
  palm.add(O.into(new THREE.Group()));
  cEye(palm, 0, 0.02, -0.38, 0.48, acc, kit, shade(col, 0.7), 'slit');
  // four great arms (the animated "fingers"), curled forward when it grabs
  const fingers = [];
  for (const [x, y, tilt, L] of [[-0.55, 0.45, 0.7, 1.15], [-0.2, 0.62, 0.25, 1.25], [0.22, 0.62, -0.25, 1.25], [0.55, 0.45, -0.7, 1.15]]) {
    const f = pivot(x, y, 0.1), inner = new THREE.Group(); inner.rotation.z = tilt; f.add(inner);
    const F1 = Parts(kit); F1.add('skin', GEO.limb, 0, L * 0.25, 0, 0.17, L * 0.5, 0.17, skin).add('skin', GEO.fsph, 0, L * 0.5, 0, 0.18, 0.18, 0.18, skinD); inner.add(F1.into(new THREE.Group()));
    const f2 = pivot(0, L * 0.5, 0), F2 = Parts(kit); F2.add('skin', GEO.limb, 0, L * 0.22, 0, 0.14, L * 0.44, 0.14, skin);
    gArm(F2, [0, L * 0.4, 0], [0, 1, -0.15], 0.3, skin, CLAW);
    f2.add(F2.into(new THREE.Group())); inner.add(f2); palm.add(f); fingers.push([f, f2]);
  }
  // the great hand holding it up off the ground
  const th = pivot(0, -0.62, 0.1), T = Parts(kit);
  curveAdd(T, 'skin', [[0, 0, 0], [0, -0.5, -0.12], [0, -1.0, -0.2], [0, -1.35, -0.32]], 0.3, 0.22, skin);
  T.add('skin', GEO.fsph, 0, -1.48, -0.5, 0.75, 0.22, 0.75, skin);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42, base = [Math.sin(a) * 0.3, -1.5, -0.5 - Math.cos(a) * 0.28], k1 = [Math.sin(a) * 0.55, -1.45, -0.5 - Math.cos(a) * 0.55], tip = [Math.sin(a) * 0.82, -1.58, -0.5 - Math.cos(a) * 0.78]; if (i === 0) { base[0] -= 0.1; k1[2] += 0.25; tip[2] += 0.35; } curveAdd(T, 'skin', [base, k1, tip], 0.085, 0.06, skin); T.add('skin', GEO.fsph, k1[0], k1[1] + 0.02, k1[2], 0.13, 0.12, 0.13, skinD); segAdd(T, 'metal', tip, [tip[0] * 1.12, tip[1] - 0.06, -0.5 + (tip[2] + 0.5) * 1.12], 0.04, CLAW, GEO.cone4); }
  th.add(T.into(new THREE.Group())); palm.add(th);
  return Object.assign({ g, body, bs: sc, bob, parts: { palm, fingers, thumb: th, head: palm }, mats, sc, h: 3.6 * sc, shape: 'eyehand', fam }, CDEF);
}

// ===== eyeball: a veined, fleshy globe with one great eye and clawed tendrils =====
function cEyeball(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam);
  const bob = pivot(0, 1.7, 0); body.add(bob);
  const eye = cEye(bob, 0, 0, -0.22, 0.66, acc, kit, null, fam.seed % 2 ? 'round' : 'slit');
  const lid = pivot(0, 0, 0); bob.add(lid);
  const L = Parts(kit); L.add('hide', GEO.fhead, 0, 0.02, 0.3, 1.95, 1.9, 1.9, col);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; L.add('hide', GEO.fsph, Math.cos(a) * 0.68, Math.sin(a) * 0.66, -0.42, 0.26, 0.2, 0.24, i % 2 ? light : mid); }
  L.add('hide', GEO.fsph2, 0, 0.6, -0.42, 1.2, 0.3, 0.42, dark, -0.3, 0, 0).add('hide', GEO.fsph2, 0, -0.62, -0.42, 1.1, 0.24, 0.4, dark, 0.3, 0, 0);
  lid.add(L.into(new THREE.Group()));
  const r = new RNG(fam.seed + 23), C0 = [0, 0.02, 0.3], RR = 0.99, paths = [];
  for (let i = 0; i < 12; i++) { let th = r.range(0.75, 0.9), ph = (i / 12) * TAU + r.range(-0.2, 0.2); const pts = []; for (let k = 0; k < 9; k++) { pts.push([C0[0] + Math.sin(th) * Math.cos(ph) * RR, C0[1] + Math.sin(th) * Math.sin(ph) * RR, C0[2] - Math.cos(th) * RR]); th += r.range(0.12, 0.22); ph += r.range(-0.18, 0.18); } paths.push(pts); }
  const VT = []; for (const pts of paths) for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], n = [a[0] - C0[0], a[1] - C0[1], a[2] - C0[2]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], sd = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], L = Math.hypot(...sd) || 1, w = 0.022 * (1 - k / pts.length); const S = sd.map((v) => (v / L) * w); const A1 = [a[0] + S[0], a[1] + S[1], a[2] + S[2]], A2 = [a[0] - S[0], a[1] - S[1], a[2] - S[2]], B1 = [b[0] + S[0], b[1] + S[1], b[2] + S[2]], B2 = [b[0] - S[0], b[1] - S[1], b[2] - S[2]]; VT.push(...A1, ...B1, ...B2, ...A1, ...B2, ...A2); }
  const V = GParts(); V.add(flatGeoTwoSided(VT), 0, 0, 0, 1, 1, 1, '#7a1414');
  V.into(lid);
  const orbit = pivot(0, 0, 0); bob.add(orbit);
  if (fam.seed % 2 === 0) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, base = [Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4 + 0.3], tip = [Math.cos(a) * 0.9, 1.45 + (i % 2) * 0.15, Math.sin(a) * 0.9 + 0.3]; const SP2 = Parts(kit); curveAdd(SP2, 'hide', [base, [(base[0] + tip[0]) / 2, tip[1] - 0.15, (base[2] + tip[2]) / 2], tip], 0.06, 0.04, dark); orbit.add(SP2.into(new THREE.Group())); cEye(orbit, tip[0], tip[1] + 0.08, tip[2], 0.11, acc, kit, dark, 'round', -a - Math.PI / 2); }
  const tents = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU, up = k % 4 === 1 ? 0.6 : -0.6, chain = [];
    let prev = pivot(Math.cos(a) * 0.62, up * 0.62, Math.sin(a) * 0.5 + 0.35); prev.rotation.set(Math.sin(a) * (up > 0 ? -2.4 : -0.6), 0, (up > 0 ? -2.3 : 0.8) * Math.cos(a)); bob.add(prev); chain.push(prev);
    for (let i = 0; i < 4; i++) { const sg = pivot(0, i ? -0.3 : 0, 0), S = Parts(kit), rr = 0.11 - i * 0.017; S.add('hide', GEO.limb, 0, -0.15, 0, rr * 2, 0.36, rr * 2, i % 2 ? col : dark); if (i === 3) { S.add('hide', GEO.fsph, 0, -0.32, 0, 0.12, 0.1, 0.12, dark); for (let c = 0; c < 3; c++) { const ca = (c - 1) * 0.6; curveAdd(S, 'metal', [[0, -0.32, 0], [Math.sin(ca) * 0.08, -0.42, -0.06], [Math.sin(ca) * 0.12, -0.5, 0.02]], 0.025, 0.008, CLAW); } } sg.add(S.into(new THREE.Group())); prev.add(sg); chain.push(sg); prev = sg; }
    tents.push(chain);
  }
  return Object.assign({ g, body, bs: sc, bob, parts: { head: eye, eye, lid, orbit, tents }, mats, sc, h: 2.6 * sc, shape: 'eyeball', fam }, CDEF);
}

// ===== avian: a cockatrice — bird's head and feathered ruff, a scaled body, bat wings and a serpent's tail; rooster, raven or eagle headed =====
function cAvian(fam, mul, rng) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), { col, acc, dark, light, mid } = cPal(fam), kind = fam._av || ['rooster', 'raven', 'eagle'][fam.seed % 3];
  const fth = kind === 'raven' ? '#1e1e28' : kind === 'eagle' ? '#5a3a22' : '#b4561e', fth2 = kind === 'raven' ? '#34344a' : kind === 'eagle' ? '#7a5232' : '#d8822e', headC = kind === 'eagle' ? '#e8e4da' : fth;
  const beakC = kind === 'raven' ? '#1a1a1e' : '#d8a832', bob = pivot(0, 1.7, 0); body.add(bob);
  const R = [{ y: -0.75, w: 0.26, d: 0.28, zo: -0.05 }, { y: -0.3, w: 0.48, d: 0.52, zo: 0 }, { y: 0.22, w: 0.54, d: 0.62, zo: 0.08, f: 1.15 }, { y: 0.6, w: 0.38, d: 0.44, zo: 0.22 }];
  const P = Parts(kit); P.add('hide', cGeo('avn_t', () => zLoft(R, 12, 0.75)), 0, 0, 0, 1, 1, 1, col);
  plateRows(P, R, -0.6, 0.45, 0.16, [-2.3, -1.6, -0.9, 0.9, 1.6, 2.3, Math.PI], 0.24, [col, dark, mid]);
  plateRows(P, R, -0.6, 0.2, 0.18, [-0.4, 0.4], 0.26, [dark, col]);
  // the feathered ruff over the shoulders and up the neck
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, ring = i % 2; const p = surfAt(R, 0.42 - ring * 0.14, a); P.add('fur', GEO.cone3, p[0] * 1.05, p[1], p[2], 0.16, 0.42 + ring * 0.1, 0.07, ring ? fth : fth2, 0.9 + Math.cos(a) * 0.4, 0, -Math.sin(a) * 1.4); }
  curveAdd(P, 'fur', [[0, 0.2, -0.5], [0, 0.45, -0.68], [0, 0.72, -0.76]], 0.28, 0.2, fth);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, y = 0.38 + (i % 3) * 0.12; P.add('fur', GEO.cone3, Math.sin(a) * 0.22, y, -0.66 + Math.cos(a) * 0.2, 0.12, 0.3, 0.05, i % 2 ? fth : fth2, 1.2 + Math.cos(a) * 0.5, 0, -Math.sin(a) * 1.2); }
  bob.add(P.into(new THREE.Group()));
  const head = pivot(0, 0.78, -0.8), H = Parts(kit);
  H.add('fur', GEO.fhead, 0, 0, 0, 0.44, 0.44, 0.5, headC);
  for (let i = 0; i < 8; i++) H.add('fur', GEO.cone3, (i % 2 ? 1 : -1) * 0.12, 0.05 - (i >> 1) * 0.06, 0.12 + (i >> 1) * 0.03, 0.1, 0.22, 0.05, i % 3 ? headC : fth2, 1.1, 0, (i % 2 ? -1 : 1) * 0.6);
  if (kind === 'raven') { H.add('metal', GEO.cone4, 0, 0.0, -0.42, 0.2, 0.52, 0.18, beakC, -Math.PI / 2 + 0.08, Math.PI / 4, 0); H.add('fur', GEO.cone3, 0, 0.2, 0.18, 0.12, 0.34, 0.05, '#2a2a3a', 1.3, 0, 0); }
  else if (kind === 'eagle') { curveAdd(H, 'metal', [[0, 0.02, -0.2], [0, 0.04, -0.38], [0, -0.02, -0.5], [0, -0.12, -0.54]], 0.09, 0.03, beakC); H.add('fur', GEO.box, 0, 0.13, -0.16, 0.36, 0.06, 0.12, '#cfc8b8', 0.2, 0, 0); }
  else { H.add('metal', GEO.cone4, 0, 0.0, -0.36, 0.16, 0.36, 0.14, beakC, -Math.PI / 2 + 0.15, Math.PI / 4, 0); for (let i = 0; i < 5; i++) H.add('skin', GEO.cone3, 0, 0.26 + Math.sin((i / 4) * Math.PI) * 0.06, -0.18 + i * 0.1, 0.06, 0.24 + Math.sin((i / 4) * Math.PI) * 0.1, 0.12, '#b02a28', -0.3 + i * 0.15, 0, 0); for (const s of [-1, 1]) { H.add('skin', GEO.fsph, s * 0.05, -0.24, -0.28, 0.1, 0.2, 0.08, '#a82a2a'); curveAdd(H, 'metal', [[s * 0.14, 0.18, 0.05], [s * 0.26, 0.3, 0.14], [s * 0.34, 0.24, 0.3], [s * 0.3, 0.12, 0.36]], 0.045, 0.012, '#5a4a3a'); } }
  H.into(head);
  for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, acc, 0.08, 0.07, 0.05, s * 0.17, 0.07, -0.16, null, acc));
  const jaw = pivot(0, -0.08, -0.16), J = Parts(kit); J.add('metal', GEO.cone4, 0, -0.04, -0.18, 0.12, 0.3, 0.1, beakC, -Math.PI / 2 - 0.1, Math.PI / 4, 0).add('skin', GEO.box, 0, -0.04, -0.3, 0.02, 0.015, 0.3, '#b04050', -0.25, 0, 0); head.add(J.into(jaw));
  bob.add(head);
  const mkWing = (s) => {
    const w = pivot(s * 0.34, 0.22, -0.05), W = Parts(kit), sh = [0, 0, 0], el = [s * 0.8, 0.5, 0.2], wr = [s * 1.6, 0.92, 0.3], tips = [[s * 2.2, 0.25, 1.3], [s * 2.45, -0.3, 0.9], [s * 2.45, -0.75, 0.4], [s * 1.95, -0.9, -0.1]];
    curveAdd(W, 'hide', [sh, el, wr], 0.1, 0.07, dark); W.add('metal', GEO.cone4, wr[0], wr[1] + 0.14, wr[2] - 0.06, 0.06, 0.3, 0.06, CLAW, -0.3, 0, -s * 0.3);
    for (const t of tips) curveAdd(W, 'hide', [wr, [(wr[0] + t[0]) / 2, (wr[1] + t[1]) / 2 + 0.06, (wr[2] + t[2]) / 2], t], 0.045, 0.02, dark);
    const T = [], mem = [[s * 0.2, -0.4, 0.8], ...tips, [s * 0.25, -0.2, -0.3]];
    for (let i = 0; i + 1 < mem.length; i++) { const a = mem[i], b = mem[i + 1]; if (i > 0 && i < mem.length - 2) { const n = [a[0] + (b[0] - a[0]) * 0.5 - s * 0.08, a[1] + (b[1] - a[1]) * 0.5 + 0.14, a[2] + (b[2] - a[2]) * 0.5 - 0.08]; T.push(...wr, ...a, ...n, ...wr, ...n, ...b); } else T.push(...wr, ...a, ...b); }
    T.push(...sh, ...wr, ...mem[0], ...sh, ...mem[mem.length - 1], ...wr);
    W.add('skin', flatGeoTwoSided(T), 0, 0, 0, 1, 1, 1, shade(col, 0.7));
    w.add(W.into(new THREE.Group())); bob.add(w); return w;
  };
  const wL = mkWing(-1), wR = mkWing(1);
  const legs = [];
  for (const s of [-1, 1]) {
    const l = pivot(s * 0.24, -0.3, -0.05), L = Parts(kit);
    L.add('fur', GEO.fsph, 0, 0.05, 0, 0.36, 0.5, 0.42, fth); curveAdd(L, 'hide', [[0, -0.1, 0], [0, -0.4, 0.12], [0, -0.75, 0.02]], 0.09, 0.06, '#c8a050');
    for (let i = 0; i < 3; i++) L.add('hide', GEO.box, 0, -0.45 - i * 0.1, 0.06 - i * 0.03, 0.13, 0.03, 0.12, '#a8803a');
    talons(L, [0, -0.78, -0.02], 3, 0.32, 0.45, '#c8a050', -0.25); L.add('metal', GEO.cone4, 0, -0.78, 0.14, 0.04, 0.16, 0.04, CLAW, Math.PI / 2 + 0.4, 0, 0);
    for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.45; L.add('metal', GEO.cone4, Math.sin(a) * 0.34, -0.86, -Math.cos(a) * 0.32 - 0.02, 0.035, 0.1, 0.035, CLAW, -Math.PI / 2 - 0.6, 0, 0); }
    l.add(L.into(new THREE.Group())); bob.add(l); legs.push(l);
  }
  // the serpent tail, coiling up behind
  const tail = []; let prev = pivot(0, -0.02, 0.72); bob.add(prev); tail.push(prev);
  for (let i = 0; i < 9; i++) { const t = pivot(0, 0, i ? 0.34 : 0.0), TP = Parts(kit), rr = 0.26 - i * 0.024; TP.add('hide', taperGeo(0.85), 0, 0, -0.03, rr * 2, rr * 1.9, 0.4, i % 2 ? col : mid).add('hide', GEO.box, 0, -rr * 0.85, 0.17, rr * 1.1, 0.03, 0.26, light).add('hide', scaleGeo(), 0, rr * 0.85, 0.15, rr * 1.3, rr * 0.4, 0.3, dark, -0.1, 0, 0); if (i === 8) TP.add('metal', GEO.cone4, 0, 0, 0.42, 0.07, 0.24, 0.07, CLAW, Math.PI / 2, 0, 0); if (kind === 'eagle' && i === 0) for (let f = 0; f < 7; f++) TP.add('fur', GEO.box, (f - 3) * 0.09, 0.05, 0.4, 0.1, 0.03, 0.7 - Math.abs(f - 3) * 0.06, f % 2 ? fth : '#e8e4da', 0, (f - 3) * 0.12, 0); t.add(TP.into(new THREE.Group())); prev.add(t); tail.push(t); prev = t; }
  const m = Object.assign({ g, body, bs: sc, bob, parts: { head, wL, wR, legs, tail, jaw }, mats, sc, h: 2.6 * sc, shape: 'avian' }, CDEF);
  m.xan = (t, mv, dt) => { const a = m.atk > 0 ? m.atk : 0; tail.forEach((s, i) => { if (!i) { s.rotation.x = 0.5; return; } s.rotation.x = (i < 4 ? 0.04 : -0.34) + Math.sin(t * 1.8 - i * 0.5) * 0.05; s.rotation.y = (i < 3 ? 0.05 : 0.32) + Math.sin(t * 1.3 - i * 0.55) * 0.08; }); jaw.rotation.x = 0.15 + a * 0.6 + Math.max(0, Math.sin(t * 1.1)) * 0.1; };
  return m;
}

// ===== brute: a troll's bulk on the humanoid rig: belly, straps, one spiked pauldron =====
function trollDress(m, fam) {
  if (!m || !m.upper || !m.upper.children[0]) return;
  const ug = m.upper.children[0], br = (m.hand && m.hand.bs) || 1.7, sx = 0.5 * br + 0.04, kit = newKit(m.mats), P = Parts(kit), skin = shade(fam.col, 1.25), strap = '#4a3020', iron = '#6a645a';
  P.add('skin', GEO.fsph2, 0, 1.0, -0.2, 0.95 * br * 0.55, 0.62, 0.62, skin).add('skin', GEO.fsph, 0, 0.96, -0.47, 0.05, 0.05, 0.03, shade(skin, 0.6));
  for (const s of [-1, 1]) P.add('leather', GEO.box, 0, 1.25, -0.02, 0.07, 1.25, 0.66 * br * 0.62, strap, 0, 0, s * 0.62);
  P.add('leather', GEO.box, 0, 0.8, -0.02, 1.0 * br * 0.62, 0.1, 0.72, strap).add('metal', GEO.box, 0, 0.8, -0.38, 0.16, 0.14, 0.04, iron);
  P.add('metal', GEO.fsph2, -sx, 1.66, 0, 0.5, 0.36, 0.5, iron).add('metal', GEO.fsph2, -sx - 0.04, 1.58, 0, 0.46, 0.26, 0.46, '#5a544a');
  for (let k = 0; k < 4; k++) P.add('metal', GEO.cone4, -sx - 0.05 - k * 0.04, 1.8 - k * 0.03, -0.15 + k * 0.1, 0.06, 0.24, 0.06, '#9a948a', 0, 0, 0.3 + k * 0.25);
  P.add('fur', GEO.fsph2, sx * 0.4, 1.72, 0.05, 0.6, 0.18, 0.5, '#4a3a2a');
  ug.add(P.into(new THREE.Group()));
}

// ----- route the shapes to their new builders -----
const C_BUILD = { beast: cBeast, crawler: cCrawler, wisp: cWisp, serpent: cSerpent, ooze: cOoze, dragon: cDragon, kraken: cKraken, skeleton: cSkeleton, eyehand: cEyehand, eyeball: cEyeball, avian: cAvian };
for (const k of ['beast', 'crawler', 'wisp']) NEW_SHAPES[k] = 1;
{
  const bn = buildNewMonster;
  buildNewMonster = function (fam, mul, rng) {
    const f = C_BUILD[fam.shape];
    if (f) { try { const m = f(fam, mul, rng); if (m) return m; } catch (e) { if (typeof console !== 'undefined' && console.warn) console.warn('creature', fam.shape, e && e.message); } }
    if (fam.shape === 'beast' || fam.shape === 'crawler' || fam.shape === 'wisp') { const s = NEW_SHAPES[fam.shape]; delete NEW_SHAPES[fam.shape]; try { return buildMonster(fam, mul, rng); } finally { NEW_SHAPES[fam.shape] = s; } }
    return bn(fam, mul, rng);
  };
}
{
  const bm = buildMonster;
  buildMonster = function (fam, mul, rng) { const m = bm(fam, mul, rng); if (fam && fam.shape === 'brute') { try { trollDress(m, fam); } catch (e) {} } return m; };
}
{
  const am = animateModel;
  animateModel = function (m, t, mv, dt) { const r = am(m, t, mv, dt); if (m && m.xan) { try { m.xan(t, mv || 0, dt || 0.016); } catch (e) {} } return r; };
}

// ----- calamity dressing: every element grows its own trimmings over a body; bosses carry far more of it -----
function dressAnchors(m) {
  const P = m.parts || {}, A = [], add = (par, p, n, k) => { if (par) A.push({ par, p, n, k: k || 1 }); };
  const sh = m.shape;
  if (sh === 'beast') { for (let z = -0.9; z <= 0.95; z += 0.3) { add(m.body, [0, 1.62 - Math.abs(z) * 0.1, z], [0, 1, 0.2]); for (const s of [-1, 1]) add(m.body, [s * 0.38, 1.4, z], [s * 0.6, 1, 0]); } add(P.head, [0.16, 0.34, 0.12], [0.3, 1, 0.3], 0.8); add(P.head, [-0.16, 0.34, 0.12], [-0.3, 1, 0.3], 0.8); }
  else if (sh === 'crawler') { for (let z = -0.8; z <= 0.2; z += 0.3) for (const s of [-1, 1]) add(m.body, [s * 0.28, 1.05, z], [s * 0.4, 1, 0]); if (P.tailG) for (let z = 0.0; z <= 1.0; z += 0.25) for (const s of [-1, 0, 1]) add(P.tailG, [s * 0.45, 0.72 - Math.abs(s) * 0.12, z], [s * 0.6, 1, 0]); }
  else if (sh === 'serpent') { (P.segs || []).forEach((sg, i) => { if (i > 0 && i < 9) { const r = 0.5 - i * 0.035; add(sg, [0, r * 0.95, 0], [0, 1, 0.3], 1 - i * 0.05); add(sg, [0.25 * (i % 2 ? 1 : -1), r * 0.8, 0], [(i % 2 ? 1 : -1) * 0.6, 1, 0], 0.7); } }); add(P.head, [0, 0.32, 0.1], [0, 1, 0.4]); }
  else if (sh === 'dragon') { for (let z = -1.2; z <= 1.2; z += 0.3) for (const s of [-1, 1]) add(m.body, [s * 0.55, 2.4, z], [s * 0.5, 1, 0]); add(P.head, [0.2, 0.42, 0.0], [0.2, 1, 0.3]); add(P.head, [-0.2, 0.42, 0.0], [-0.2, 1, 0.3]); }
  else if (sh === 'kraken') { for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU * 2.3, y = 1.3 + (i % 6) * 0.32, w = 1.05 - (y > 2.5 ? (y - 2.5) * 0.5 : 0); add(m.bob, [Math.cos(a) * w, y, Math.sin(a) * w + 0.25], [Math.cos(a), 0.4, Math.sin(a)]); } }
  else if (sh === 'skeleton') { for (const s of [-1, 1]) { add(P.spine, [s * 0.4, 1.02, 0], [s * 0.5, 1, 0]); add(P.spine, [s * 0.15, 0.95, 0.12], [s * 0.2, 0.6, 1]); } add(P.head, [0, 0.34, 0.04], [0, 1, 0.2], 0.8); add(P.spine, [0, 0.7, 0.14], [0, 0.4, 1], 0.9); }
  else if (sh === 'eyehand' || sh === 'eyeball' || sh === 'wisp' || sh === 'ooze') {
    const par = sh === 'eyehand' ? P.palm : sh === 'eyeball' ? P.lid : sh === 'wisp' ? m.bob : P.shell, R = sh === 'eyehand' ? 0.7 : sh === 'eyeball' ? 0.96 : sh === 'wisp' ? 0.75 : 0.48, cz = sh === 'eyeball' ? 0.3 : 0;
    for (let i = 0; i < 16; i++) { const b = Math.asin(1 - (i + 0.5) / 16 * 1.4), a = i * 2.4; const n = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; if (n[2] < -0.45 && sh !== 'wisp') continue; add(par, [n[0] * R, n[1] * R, n[2] * R + cz], n, sh === 'ooze' ? 0.35 : 1); }
  }
  else if (sh === 'avian') { for (let z = -0.3; z <= 0.45; z += 0.25) for (const s of [-1, 1]) add(m.bob, [s * 0.28, 0.4, z], [s * 0.5, 1, 0]); add(P.head, [0, 0.24, 0.08], [0, 1, 0.3], 0.7); }
  else if (m.upper && m.upper.children[0]) { const ug = m.upper.children[0], sx = 0.5 * ((m.hand && m.hand.bs) || 1) + 0.04; for (const s of [-1, 1]) { add(ug, [s * sx, 1.74, 0], [s * 0.5, 1, 0]); add(ug, [s * 0.18, 1.55, 0.26], [s * 0.2, 0.5, 1]); } add(ug, [0, 1.3, 0.3], [0, 0.2, 1]); if (P.head) add(P.head, [0, 0.36, 0.05], [0, 1, 0.2], 0.7); }
  return A;
}
function nrm(n) { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
const DRESS = {
  shadow(P, G, p, n, k, r) { const e = [p[0] + n[0] * 0.38 * k, p[1] + n[1] * 0.38 * k, p[2] + n[2] * 0.38 * k]; segAdd(P, 'metal', p, e, 0.05 * k, r.chance(0.5) ? BONE : BONED, GEO.cone4); if (r.chance(0.35)) G.add(GEO.ico, e[0], e[1] + 0.05, e[2], 0.06 * k, 0.06 * k, 0.06 * k, this.acc); },
  fire(P, G, p, n, k, r) { P.add('hide', GEO.dod, p[0], p[1], p[2], 0.26 * k, 0.12 * k, 0.24 * k, '#2a2220'); G.add(GEO.box, p[0], p[1] + 0.05 * k, p[2], 0.2 * k, 0.02, 0.025, '#ff7a20', 0, r.range(0, 3), 0); if (r.chance(0.6)) { const e = [p[0] + n[0] * 0.3 * k, p[1] + n[1] * 0.3 * k, p[2] + n[2] * 0.3 * k]; segAdd(P, 'metal', p, e, 0.045 * k, '#1e1814', GEO.cone4); G.add(GEO.ico, e[0], e[1], e[2], 0.05 * k, 0.07 * k, 0.05 * k, '#ffb040'); } },
  venom(P, G, p, n, k, r) { const h = r.range(0.1, 0.24) * k, e = [p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h]; segAdd(P, 'skin', p, e, 0.025 * k, '#d8d8c0'); P.add('skin', GEO.cone, e[0], e[1] + 0.02 * k, e[2], 0.2 * k, 0.1 * k, 0.2 * k, r.chance(0.5) ? shade(this.acc, 0.7) : '#b8a878'); for (let i = 0; i < 2; i++) G.add(GEO.ico, e[0] + r.range(-0.1, 0.1) * k, e[1] + r.range(-0.05, 0.08), e[2] + r.range(-0.1, 0.1) * k, 0.03, 0.03, 0.03, this.acc); },
  tide(P, G, p, n, k, r) { for (let i = 0; i < 3; i++) { const q = [p[0] + r.range(-0.08, 0.08) * k, p[1], p[2] + r.range(-0.08, 0.08) * k]; segAdd(P, 'metal', q, [q[0] + n[0] * 0.08 * k, q[1] + n[1] * 0.08 * k, q[2] + n[2] * 0.08 * k], 0.04 * k, '#d8d2bc', GEO.cyl8); } if (r.chance(0.5)) { P.add('cloth', cGeo('kelp', () => prismGeo([[-0.03, 0], [0.03, 0], [0.05, -0.2], [0.01, -0.35], [0.04, -0.5], [-0.02, -0.62], [-0.04, -0.4], [-0.02, -0.2]], 0.01)), p[0], p[1], p[2], k, k, k, '#3a6a3a', 0, r.range(0, 3), 0); } },
  steel(P, G, p, n, k, r) { P.add('metal', scaleGeo(), p[0], p[1], p[2], 0.3 * k, 0.1 * k, 0.32 * k, '#a88436', 0, 0, -Math.atan2(n[0], n[1])); for (let i = 0; i < 3; i++) P.add('metal', GEO.fsph, p[0] + (i - 1) * 0.08 * k, p[1] + 0.03 * k, p[2] - 0.08 * k, 0.03, 0.03, 0.03, '#d8b850'); if (r.chance(0.4)) { const e = [p[0] + n[0] * 0.32 * k, p[1] + n[1] * 0.32 * k, p[2] + n[2] * 0.32 * k]; segAdd(P, 'metal', p, e, 0.05 * k, '#8a6a2a', GEO.cyl8); G.add(GEO.ico, e[0], e[1], e[2], 0.06 * k, 0.04 * k, 0.06 * k, '#ff9a40'); } else if (r.chance(0.5)) { P.add('metal', GEO.cyl8, p[0], p[1] + 0.04, p[2], 0.24 * k, 0.04, 0.24 * k, '#9a7a32'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; P.add('metal', GEO.box, p[0] + Math.cos(a) * 0.13 * k, p[1] + 0.04, p[2] + Math.sin(a) * 0.13 * k, 0.04, 0.04, 0.04, '#9a7a32', 0, -a, 0); } } },
  void(P, G, p, n, k, r) { const e = [p[0] + n[0] * 0.42 * k, p[1] + n[1] * 0.42 * k, p[2] + n[2] * 0.42 * k]; segAdd(P, 'metal', p, e, 0.07 * k, r.chance(0.5) ? '#6a3ab0' : '#9a7ae0', GEO.cone4); G.add(GEO.ico, e[0] + n[0] * 0.15, e[1] + n[1] * 0.15 + 0.08, e[2] + n[2] * 0.15, 0.04, 0.04, 0.04, '#e8d8ff'); },
  frost(P, G, p, n, k, r) { for (let i = 0; i < 2; i++) { const t = [n[0] + r.range(-0.3, 0.3), n[1], n[2] + r.range(-0.3, 0.3)], L = r.range(0.25, 0.45) * k; segAdd(P, 'metal', p, [p[0] + t[0] * L, p[1] + t[1] * L, p[2] + t[2] * L], 0.05 * k, i ? '#cfeeff' : '#9ad0f0', GEO.cone4); } P.add('hide', GEO.dod, p[0], p[1], p[2], 0.22 * k, 0.06 * k, 0.2 * k, '#e8f4fa'); },
  blood(P, G, p, n, k, r) { const e = [p[0] + n[0] * 0.32 * k, p[1] + n[1] * 0.32 * k, p[2] + n[2] * 0.32 * k]; segAdd(P, 'metal', p, e, 0.045 * k, '#8a2a24', GEO.cone4); G.add(GEO.box, p[0], p[1] - 0.08 * k, p[2], 0.025, 0.16 * k, 0.025, '#6a0a10'); if (r.chance(0.3)) G.add(GEO.sph, p[0], p[1] + 0.03, p[2], 0.05, 0.04, 0.03, '#ff2a3a'); },
  earth(P, G, p, n, k, r) { P.add('hide', GEO.dod, p[0], p[1], p[2], 0.24 * k, 0.16 * k, 0.24 * k, '#6a6458'); if (r.chance(0.5)) P.add('fur', GEO.fsph, p[0], p[1] + 0.08 * k, p[2], 0.2 * k, 0.06, 0.2 * k, '#4a6a32'); },
  storm(P, G, p, n, k, r) { const e = [p[0] + n[0] * 0.3 * k, p[1] + n[1] * 0.3 * k, p[2] + n[2] * 0.3 * k]; segAdd(P, 'metal', p, e, 0.05 * k, '#5a7aa0', GEO.cone4); G.add(GEO.box, e[0], e[1], e[2], 0.015, 0.2 * k, 0.015, '#bfe4ff', 0, 0, r.range(-0.6, 0.6)); },
  radiant(P, G, p, n, k, r) { P.add('metal', scaleGeo(), p[0], p[1], p[2], 0.24 * k, 0.08 * k, 0.26 * k, '#d8b04a', 0, 0, -Math.atan2(n[0], n[1])); if (r.chance(0.4)) G.add(GEO.ico, p[0] + n[0] * 0.15, p[1] + n[1] * 0.15, p[2] + n[2] * 0.15, 0.05, 0.05, 0.05, '#fff0b0'); },
};
DRESS.nature = DRESS.earth;
function eDress(m, fam) {
  const dk = fam.dress || (fam.id === 'boss' && typeof THEME !== 'undefined' && G.chapterInfo && THEME[G.chapterInfo.cal.id] ? THEME[G.chapterInfo.cal.id].dress : null);
  const f = DRESS[dk] || DRESS[fam.el]; if (!f || !m || fam._noDress) return;
  const boss = fam.id === 'boss' || fam.id === 'dgboss', r = new RNG((fam.seed | 0) + 77), A = dressAnchors(m);
  const by = new Map(), ctx = { acc: fam.acc || '#ffffff' };
  for (const a of A) {
    if (!boss && !r.chance(fam._dressK || (fam.shape === 'humanoid' ? 0.35 : 0.55))) continue;
    let e = by.get(a.par); if (!e) { e = { P: Parts(newKit(m.mats)), G: GParts() }; by.set(a.par, e); }
    f.call(ctx, e.P, e.G, a.p, nrm(a.n), a.k * (boss ? 1.6 : 1), r);
  }
  for (const [par, e] of by) { e.P.into(par); e.G.into(par); }
  if (boss && m.parts && m.parts.head && m.parts.head.add) { // a crown of the element's spikes
    const P = Parts(newKit(m.mats)), G = GParts(), isH = !!m.rig, y = isH ? 0.4 : m.shape === 'skeleton' ? 0.34 : 0.45, rr = isH ? 0.24 : m.shape === 'skeleton' ? 0.22 : 0.32;
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, p = [Math.cos(a) * rr, y, Math.sin(a) * rr]; f.call(ctx, P, G, p, nrm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), i % 2 ? 0.9 : 1.3, r); }
    P.into(m.parts.head); G.into(m.parts.head);
  }
  if (boss && m.g) { const ring = ghost(cGeo('bossring', () => new THREE.TorusGeometry(1.6, 0.05, 4, 40)), fam.acc || '#ffffff', 0.55, 1, 1, 1, 0, 0.06, 0, true); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(m.sc || 1); m.g.add(ring); m._bossRing = ring; }
}
{
  const bm = buildMonster;
  buildMonster = function (fam, mul, rng) { const m = bm(fam, mul, rng); try { eDress(m, fam); } catch (e) {} return m; };
}
// ----- the Heralds take the calamity's own monstrous shape -----
const HERALD_FORM = { shadow: ['skeleton', 1.5], fire: ['dragon', 0.95], venom: ['crawler', 1.6], tide: ['kraken', 0.85], steel: ['brute', 1.55], void: ['eyehand', 0.9], frost: ['beast', 1.6], blood: ['serpent', 1.5] };
{
  const bs = bossStyle;
  bossStyle = function (fam) {
    const first = fam && !fam._styled, d = bs(fam);
    if (first && fam.id === 'boss' && HERALD_FORM[fam.el]) { const [sh, sc] = HERALD_FORM[fam.el]; fam.shape = sh; fam.sc = sc; if (sh === 'serpent') fam._hydra = true; if (sh === 'skeleton') fam._wv = 0; }
    return d;
  };
}
