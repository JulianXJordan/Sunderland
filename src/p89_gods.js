// ---------- the Seven: god models, a thousand metres tall (a hundred colossi), built from primitives ----------
// Model space: the god faces -z (like every model here); the realm turns it to face the islands.
// Each builder fills L (lit parts), L.gl (glowing parts), L.ch (chrome), adds animated sub-groups and returns anchor points.
const GUP = new THREE.Vector3(0, 1, 0);
function GL0() { return { it: [], gl: [], ch: [] }; }
function gP(L, geo, x, y, z, sx, sy, sz, col, rx, ry, rz, ph) { L.it.push({ geo: geo || GEO.sph, m: mat(x, y, z, sx, sy, sz, rx || 0, ry || 0, rz || 0), c: C(col), ph }); }
function gG(L, geo, x, y, z, sx, sy, sz, col, rx, ry, rz) { L.gl.push({ geo: geo || GEO.sph, m: mat(x, y, z, sx, sy, sz, rx || 0, ry || 0, rz || 0), c: C(col) }); }
function gC(L, geo, x, y, z, sx, sy, sz, col, rx, ry, rz) { L.ch.push({ geo: geo || GEO.sph, m: mat(x, y, z, sx, sy, sz, rx || 0, ry || 0, rz || 0), c: C(col) }); }
function gSeg(L, a, b, r, col, geo, kind, ph) { // a limb from a to b; kind: undefined lit, 'gl' glow, 'ch' chrome
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz); if (len < 1e-3) return;
  const q = new THREE.Quaternion().setFromUnitVectors(GUP, new THREE.Vector3(dx / len, dy / len, dz / len));
  const m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(r * 2, len, r * 2));
  (kind === 'gl' ? L.gl : kind === 'ch' ? L.ch : L.it).push({ geo: geo || GEO.cyl, m, c: C(col), ph });
}
function gChain(L, pts, r0, r1, col, kind, ph, joints) {
  for (let i = 0; i < pts.length - 1; i++) { const r = lerp(r0, r1, i / Math.max(1, pts.length - 2)); gSeg(L, pts[i], pts[i + 1], r, col, GEO.cyl, kind, ph); if (joints !== false && i > 0) (kind === 'gl' ? gG : kind === 'ch' ? gC : gP)(L, GEO.sph, pts[i][0], pts[i][1], pts[i][2], r * 2.1, r * 2.1, r * 2.1, col, 0, 0, 0, ph); }
}
// a smooth path through control points (Catmull-Rom), for roots, branches and tendrils
function gCurve(pts, n) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
  }
  out.push(pts[pts.length - 1]); return out;
}
let GOD_GLOW = null, GOD_CHROME = null;
function gCrack(L, x, y, z, n, len, col, rng, w, dz) { // a zig-zag seam of light across a surface facing -z
  let p = [x, y, z]; const w0 = w || 1.4; let a = rng.range(0, TAU);
  for (let i = 0; i < n; i++) { a += rng.range(-1.1, 1.1); const q = [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len, p[2] + (dz || 0)]; gSeg(L, p, q, w0 * (1 - i / (n + 2)), col, GEO.cyl, 'gl'); if (rng.chance(0.3)) { const b = a + rng.range(-1.6, 1.6); gSeg(L, q, [q[0] + Math.cos(b) * len * 0.6, q[1] + Math.sin(b) * len * 0.6, q[2]], w0 * 0.6, col, GEO.cyl, 'gl'); } p = q; }
}
function gFinish(L, grp) {
  try {
    if (L.it.length) grp.add(propMesh(L.it));
    if (L.gl.length) { GOD_GLOW = GOD_GLOW || new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); grp.add(new THREE.Mesh(mergeItems(L.gl), GOD_GLOW)); }
    if (L.ch.length) { GOD_CHROME = GOD_CHROME || new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.22, emissive: 0x161820 }); grp.add(new THREE.Mesh(mergeItems(L.ch), GOD_CHROME)); }
  } catch (e) { console.warn('god mesh', e); }
  return grp;
}
function gSub(grp, x, y, z) { const s = new THREE.Group(); s.position.set(x, y, z); grp.add(s); return s; }
// textures drawn once (galaxy spiral, aurora band); a plain colour stands in where there is no canvas
const GTEX = {};
function gTex(kind) {
  if (GTEX[kind] !== undefined) return GTEX[kind];
  let t = null;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); if (!x) throw 0;
    if (kind === 'galaxy') {
      const g = x.createRadialGradient(128, 128, 4, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,220,1)'); g.addColorStop(0.15, 'rgba(220,160,255,0.8)'); g.addColorStop(0.5, 'rgba(90,40,160,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
      for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 420; i++) { const k = i / 420, a = arm * 2.09 + k * 7.5, r = 8 + k * 118, j = (Math.random() - 0.5) * (6 + k * 18); x.fillStyle = 'rgba(' + (200 + Math.random() * 55 | 0) + ',' + (160 + Math.random() * 80 | 0) + ',255,' + (0.5 - k * 0.35) + ')'; x.fillRect(128 + Math.cos(a) * r + j, 128 + Math.sin(a) * r + j, 2, 2); }
    } else if (kind === 'aurora') {
      for (let i = 0; i < 256; i++) { const h = 0.5 + 0.5 * Math.sin(i * 0.11) * Math.cos(i * 0.037); const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(60,255,170,0)'); g.addColorStop(0.15, 'rgba(70,255,180,' + (0.55 * h) + ')'); g.addColorStop(0.6, 'rgba(150,90,255,' + (0.35 * h) + ')'); g.addColorStop(1, 'rgba(120,60,220,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, 256); }
    }
    t = new THREE.CanvasTexture(c);
  } catch (e) { t = null; }
  GTEX[kind] = t; return t;
}
function gPlane(tex, col, w, h, op, add) {
  const m = new THREE.MeshBasicMaterial({ color: col, map: tex || null, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); return p;
}
// the face geometry, wherever it came from
const gHead = () => GEO.fhead || GEO.fsph || GEO.sph;

// ----- 1. Orrogath, the Mountain-Crowned (earth): basalt and ochre, eight arms, a crown of peaks, roots into the abyss -----
function buildOrrogath(f, grp, anim, rng) {
  const L = GL0(), bas = '#2e2a28', och = '#9a7038', gry = '#8a8478', root = '#3e3024', lava = f ? '#ffb040' : '#ff5a1a', snow = '#e8eef2';
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, w = rng.range(-0.4, 0.4); gChain(L, gCurve([[Math.cos(a) * 34, 20, Math.sin(a) * 34], [Math.cos(a + w) * 90, -180, Math.sin(a + w) * 90], [Math.cos(a + w * 2) * 170, -420, Math.sin(a + w * 2) * 170], [Math.cos(a + w * 3) * 280, -760, Math.sin(a + w * 3) * 280]], 3), 24, 7, root, null, 'r'); }
  gSeg(L, [0, -140, 0], [0, 60, 0], 74, bas, GEO.cyl, null, 'r');
  gP(L, GEO.chest || GEO.sph, 0, 130, 0, 250, 210, 160, bas, 0, 0, 0, 'r');
  gP(L, GEO.chest || GEO.sph, 30, 132, -6, 200, 196, 152, och, 0, 0.12, 0, 'r');
  for (let i = 0; i < 16; i++) gP(L, GEO.boulderHi || GEO.ico, rng.range(-90, 90), rng.range(60, 200), -66, rng.range(18, 34), rng.range(14, 26), 10, rng.chance(0.5) ? bas : och, 0, 0, rng.range(0, 3), 'r');
  for (let i = 0; i < 11; i++) { const h = rng.range(70, 170); gP(L, GEO.cyl, -70 + rng.range(-30, 30), 200 + h / 2, rng.range(-30, 30), 18, h, 18, bas, rng.range(-0.15, 0.15), 0, rng.range(-0.2, 0.1), 'r'); }
  gSeg(L, [0, 200, 0], [0, 250, 0], 38, gry, GEO.cyl, null, 'r');
  gP(L, gHead(), 0, 290, 0, 120, 130, 115, gry, 0, 0, 0, 'r');
  for (const s of [-1, 1]) { gP(L, GEO.sph, s * 22, 300, -52, 20, 15, 8, '#08060a'); gSeg(L, [s * 22, 292, -56], [s * 20, 240, -58], 1.8, '#1a100c'); if (f) gG(L, GEO.sph, s * 22, 300, -56, 7, 5, 3, '#ff7a2a'); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, h = rng.range(60, 120), x = Math.cos(a) * 46, z = Math.sin(a) * 44; gP(L, GEO.cone4, x, 335 + h / 2, z, 34, h, 34, gry, 0, a, 0, 'r'); gP(L, GEO.cone4, x, 335 + h * 0.86, z, 15, h * 0.3, 15, snow, 0, a, 0); if (f) gG(L, GEO.cone, x, 335 + h + 12, z, 8, 30, 8, '#ff7a2a'); }
  for (let i = 0; i < (f ? 26 : 14); i++) gCrack(L, rng.range(-100, 100), rng.range(-60, 210), -84, rng.int(4, 7), rng.range(9, 16), lava, rng, f ? 1.8 : 1.3);
  gFinish(L, grp);
  // eight arms, each its own swaying limb from the shoulder
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const sh = [s * 115, 205 - k * 32, 0], arm = gSub(grp, sh[0], sh[1], sh[2]), A = GL0(), up = f ? 60 : 0;
    const el = [s * (150 + k * 25), 30 - k * 40 + up, -40 + k * 25], hd = [s * (310 + k * 30), 110 - k * 110 + up * 2, -80 + k * 20];
    const stone = s < 0, col = stone ? bas : och;
    gChain(A, [[0, 0, 0], el, hd], stone ? 44 : 32, stone ? 34 : 24, col, null, 'r');
    if (stone) gP(A, GEO.boulderHi || GEO.ico, hd[0] + s * 30, hd[1], hd[2], 90, 80, 90, bas, 0, k, 0, 'r');
    else { gP(A, GEO.sph, hd[0] + s * 20, hd[1], hd[2], 56, 44, 56, och, 0, 0, 0, 'r'); for (let c = 0; c < 4; c++) gSeg(A, [hd[0] + s * 30, hd[1] + (c - 1.5) * 16, hd[2]], [hd[0] + s * 110, hd[1] + (c - 1.5) * 26 + 20, hd[2] - 30], 7, '#c8a878', GEO.cone); }
    for (let i = 0; i < (f ? 5 : 3); i++) { const t = rng.range(0.2, 0.9); gCrack(A, lerp(0, el[0], t * 1.4 > 1 ? 1 : t * 1.4), lerp(0, el[1], t) - 10, lerp(0, el[2], t) - 34, 4, 8, lava, rng, 1); }
    gFinish(A, arm);
    const ph = rng.range(0, TAU); anim.push((t) => { arm.rotation.z = s * Math.sin(t * 0.22 + ph) * 0.05; arm.rotation.x = Math.sin(t * 0.17 + ph) * 0.04; });
  }
  return { face: [0, 290, -60], heart: [0, 130, -80] };
}
// ----- 2. Ysmeral, the Dreaming Root (cosmos and fungus): a tree with a sleeping face, arms of branches, a galaxy at its roots -----
function buildYsmeral(f, grp, anim, rng) {
  const L = GL0(), wood = '#4a4036', pale = '#9a8a78', myc = f ? '#e090ff' : '#b060f0', cap = '#8a3ad0', will = '#2e4a3c';
  const gal = gPlane(gTex('galaxy'), f ? 0xffd0ff : 0xd8b0ff, 1500, 1500, 0.9, true); gal.rotation.x = -Math.PI / 2; gal.position.y = -260; grp.add(gal); anim.push((t, dt) => { gal.rotation.z += dt * (f ? 0.03 : 0.012); });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; gChain(L, gCurve([[Math.cos(a) * 160, -520, Math.sin(a) * 160], [Math.cos(a + 0.8) * 70, -250, Math.sin(a + 0.8) * 70], [Math.cos(a + 1.6) * 52, 0, Math.sin(a + 1.6) * 52], [Math.cos(a + 2.4) * 40, 200, Math.sin(a + 2.4) * 40], [Math.cos(a + 2.8) * 24, 250, Math.sin(a + 2.8) * 24]], 3), 22, 12, wood, null, 'r', false); }
  gSeg(L, [0, -100, 0], [0, 220, 0], 48, wood, GEO.cyl, null, 'r');
  gP(L, gHead(), 0, 290, -6, 105, 125, 95, pale, 0, 0, 0, 'r');
  for (const s of [-1, 1]) { if (f) gG(L, GEO.sph, s * 20, 298, -50, 12, 8, 5, '#f0d0ff'); else gP(L, GEO.box, s * 20, 297, -48, 26, 3, 4, '#2a2020', 0, 0, s * 0.15); }
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI - Math.PI / 2 + Math.PI / 2, h = rng.range(60, 130), x = Math.cos(a * 2) * 50, z = Math.sin(a * 2) * 30, top = [x * 1.6, 340 + h, z * 1.4]; gSeg(L, [x, 330, z], top, 6, '#5a4a62', GEO.cyl, null, 'r'); gP(L, GEO.sph, top[0], top[1], top[2], 60, 22, 60, cap); gG(L, GEO.sph, top[0], top[1] - 6, top[2], 50, 8, 50, myc); }
  for (let i = 0; i < (f ? 90 : 55); i++) { const y = rng.range(-60, 230), a = rng.range(-Math.PI * 0.9, -Math.PI * 0.1), r = 54 + (y < 0 ? 30 : 0); const p0 = [Math.cos(a) * r, y, Math.sin(a) * r]; gSeg(L, p0, [p0[0] + rng.range(-30, 30), y + rng.range(-30, 30), p0[2] - 3], 1.1, myc, GEO.cyl, 'gl'); if (i % 3 === 0) { gP(L, GEO.sph, p0[0], p0[1] + 6, p0[2] - 6, 16, 7, 16, cap); gG(L, GEO.sph, p0[0], p0[1] + 4, p0[2] - 6, 13, 3, 13, myc); } }
  gFinish(L, grp);
  for (const s of [-1, 1]) {
    const arm = gSub(grp, s * 50, 210, 0), A = GL0(), main = gCurve([[0, 0, 0], [s * 200, 90, -20], [s * 430, 210, 20], [s * 640, 360, 60], [s * 760, 520, 40]], 4);
    gChain(A, main, 44, 12, wood, null, 'r', false);
    for (let b = 1; b < main.length - 2; b += 2) {
      const p = main[b], br = gCurve([p, [p[0] + s * rng.range(40, 120), p[1] + rng.range(60, 160), p[2] + rng.range(-60, 60)], [p[0] + s * rng.range(100, 220), p[1] + rng.range(140, 280), p[2] + rng.range(-80, 80)]], 3);
      gChain(A, br, 14, 4, wood, null, 'r', false);
      for (let w = 0; w < 5; w++) { const q = br[rng.int(0, br.length - 1)], len = rng.range(80, 240); gSeg(A, q, [q[0] + rng.range(-8, 8), q[1] - len, q[2] + rng.range(-8, 8)], 2.2, will); }
      if (b % 4 === 1) { gP(A, GEO.sph, p[0], p[1] + 14, p[2], 26, 10, 26, cap); gG(A, GEO.sph, p[0], p[1] + 11, p[2], 22, 3, 22, myc); }
    }
    gFinish(A, arm); const ph = rng.range(0, 6); anim.push((t) => { arm.rotation.z = s * Math.sin(t * 0.18 + ph) * 0.025; });
  }
  return { face: [0, 296, -54], heart: [0, 150, -50] };
}
// ----- 3. Vaelith, the Prism Sovereign (ice): a mountain of shards, a crown of spikes, light split into lances -----
function buildVaelith(f, grp, anim, rng) {
  const L = GL0(), ice = '#b8d8ee', ice2 = '#e0f2fc', deep = '#6a90b8', gl = f ? '#ffffff' : '#c8f0ff';
  for (let i = 0; i < 150; i++) { const k = rng.next(), y = lerp(-700, 120, k), r = lerp(420, 50, k) * rng.range(0.6, 1.05), a = rng.range(0, TAU), x = Math.cos(a) * r, z = Math.sin(a) * r, h = rng.range(90, 260) * (1.2 - k * 0.5); gP(L, GEO.cone4, x, y + h * 0.4, z, rng.range(26, 60), h, rng.range(26, 60), rng.chance(0.3) ? ice2 : rng.chance(0.3) ? deep : ice, Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5); }
  for (let i = 0; i < 40; i++) { const a = rng.range(0, TAU), r = rng.range(20, 80), h = rng.range(60, 160); gP(L, GEO.cone4, Math.cos(a) * r, 150 + rng.range(-40, 80), Math.sin(a) * r * 0.7, 40, h, 40, rng.chance(0.4) ? ice2 : ice, Math.sin(a) * 0.7, a, -Math.cos(a) * 0.7); }
  gG(L, GEO.ico, 0, 160, -50, 50, 70, 40, gl);
  gP(L, GEO.cone4, 0, 300, 0, 90, 140, 80, ice, Math.PI, 0, 0);
  for (const s of [-1, 1]) gG(L, GEO.box, s * 18, 300, -38, 22, 4, 4, f ? '#ffffff' : '#7ad8ff', 0, 0, s * 0.25);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 1.6 + Math.PI * 0.7, h = rng.range(90, 200); gP(L, GEO.cone4, Math.cos(a) * 46, 340 + Math.sin(a) * 40 + h * 0.4, -10 + Math.sin(i) * 8, 22, h, 22, ice2, 0, 0, -Math.cos(a) * 0.9 + (a > Math.PI * 1.5 ? 0 : 0)); }
  gFinish(L, grp);
  for (const s of [-1, 1]) {
    const arm = gSub(grp, s * 90, 230, 0), A = GL0(), el = [s * 150, -90, -70], hd = [s * 230, -170, -170];
    for (const [a, b] of [[[0, 0, 0], el], [el, hd]]) for (let i = 0; i < 7; i++) { const t = i / 7, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; gP(A, GEO.cone4, p[0], p[1], p[2], 40, 90, 40, rng.chance(0.5) ? ice : ice2, rng.range(-1, 1), rng.range(0, 3), rng.range(-1, 1)); }
    for (let c = 0; c < 5; c++) gSeg(A, hd, [hd[0] + s * 20 + (c - 2) * 30, hd[1] - 140, hd[2] - 40 - Math.abs(c - 2) * 10], 9, ice2, GEO.cone4);
    gFinish(A, arm); anim.push((t) => { arm.rotation.x = Math.sin(t * 0.21 + s) * 0.05; });
  }
  // lances of light radiating from the body, turning slowly
  const beams = gSub(grp, 0, 160, -40), B = GL0(), n = f ? 26 : 14;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, e = rng.range(-0.5, 0.35), d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; gSeg(B, [d[0] * 60, d[1] * 60, d[2] * 60], [d[0] * 1100, d[1] * 1100, d[2] * 1100], 1.4, '#e8f8ff', GEO.cyl, 'gl'); }
  try { beams.add(new THREE.Mesh(mergeItems(B.gl), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))); } catch (e) {} anim.push((t, dt) => { beams.rotation.y += dt * (f ? 0.05 : 0.02); });
  return { face: [0, 300, -45], heart: [0, 160, -50] };
}
// ----- 4. The Tolling Veil (sound and dread): a shroud of a hundred eyes under turning halos of verdigris bells -----
function buildVeil(f, grp, anim, rng) {
  const L = GL0(), blk = '#0c0a0e', brz = '#4a8a74', brz2 = '#7a6a3a', eye = f ? '#ffb0a0' : '#f0e0a0', pup = f ? '#c01a10' : '#2a1a08';
  gP(L, GEO.cone, 0, -180, 0, 760, 1160, 560, blk); gP(L, GEO.sph, 0, 380, -10, 200, 200, 190, blk);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; gChain(L, gCurve([[Math.cos(a) * 260, -300, Math.sin(a) * 200], [Math.cos(a) * 340, -500, Math.sin(a) * 270], [Math.cos(a + 0.2) * 420, -760, Math.sin(a + 0.2) * 320]], 3), 30, 10, blk, null, null, false); }
  for (let i = 0; i < 150; i++) {
    const y = rng.range(-320, 360), a = rng.range(-Math.PI * 0.95, -Math.PI * 0.05), rr = lerp(380, 70, (y + 760) / 1160) + 4, x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.74, s = rng.range(10, 26) * (y > 200 ? 1.2 : 1);
    gG(L, GEO.sph, x, y, z, s, s * 0.6, 4, eye, 0, -a - Math.PI / 2, 0); gP(L, GEO.box, x + Math.cos(a) * 2.2, y, z + Math.sin(a) * 2.2, s * 0.14, s * 0.5, 1.5, pup, 0, -a - Math.PI / 2, 0);
  }
  gFinish(L, grp);
  const rings = [[520, 270, 26], [610, 205, 20], [690, 140, 14]];
  rings.forEach(([y, R, n], k) => {
    const r = gSub(grp, 0, y, 0), A = GL0();
    for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, b = ((i + 1) / 40) * TAU; gSeg(A, [Math.cos(a) * R, 0, Math.sin(a) * R], [Math.cos(b) * R, 0, Math.sin(b) * R], 4, brz2); }
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R, sz = rng.range(22, 40); gSeg(A, [x, 0, z], [x, -22, z], 1.5, brz2); gP(A, GEO.cone, x, -22 - sz * 0.5, z, sz, sz, sz, brz); gP(A, GEO.cyl, x, -22 - sz, z, sz * 1.15, 5, sz * 1.15, '#3a6a5a'); }
    gFinish(A, r); anim.push((t, dt) => { r.rotation.y += dt * (f ? 0.14 : 0.05) * (k % 2 ? -1 : 1); });
  });
  for (const s of [-1, 1]) { // tendrils hung with bells
    const tdr = gSub(grp, s * 160, 240, -40), A = GL0(), pts = gCurve([[0, 0, 0], [s * 160, 60, -40], [s * 320, -40, -80], [s * 420, -220, -60], [s * 470, -420, -20]], 4);
    gChain(A, pts, 22, 6, blk, null, null, false);
    for (let i = 2; i < pts.length; i += 3) { const p = pts[i], sz = rng.range(16, 26); gP(A, GEO.cone, p[0], p[1] - sz, p[2], sz, sz, sz, brz); }
    gFinish(A, tdr); anim.push((t) => { tdr.rotation.z = s * Math.sin(t * 0.3 + s) * 0.04; });
  }
  return { face: [0, 390, -150], heart: [0, 120, -180] };
}
// ----- 5. Azhrakar, the Starfall Seraph (the sky): six wings full of stars, black holes for a heart and a head -----
function buildSeraph(f, grp, anim, rng) {
  const L = GL0(), dk = '#1c1428', vio = '#4a2a6a', disc = f ? '#ffffff' : '#ffd8a0';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; gChain(L, gCurve([[Math.cos(a) * 140, -650, Math.sin(a) * 140], [Math.cos(a + 1) * 70, -300, Math.sin(a + 1) * 70], [Math.cos(a + 2) * 50, 0, Math.sin(a + 2) * 50], [Math.cos(a + 2.6) * 40, 220, Math.sin(a + 2.6) * 40]], 3), 26, 14, i % 2 ? vio : dk, null, null, false); }
  for (let i = 0; i < 60; i++) gG(L, GEO.ico, rng.range(-70, 70), rng.range(-400, 240), rng.range(-60, -30), 3, 3, 3, rng.chance(0.5) ? '#ffffff' : '#c8a0ff');
  for (const [y, R] of [[170, 56], [340, f ? 50 : 40]]) {
    gP(L, GEO.sph, 0, y, -40, R * 2, R * 2, R * 2, '#000000');
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 2.0, R * 0.12, 6, 64), new THREE.MeshBasicMaterial({ color: disc, fog: false })); ring.position.set(0, y, -40); ring.rotation.set(1.25, 0.2, 0); grp.add(ring);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(R * 1.08, R * 0.05, 4, 48), new THREE.MeshBasicMaterial({ color: 0xffe8c0, fog: false })); const glow = new THREE.Mesh(new THREE.TorusGeometry(R * 2.0, R * 0.45, 6, 64), new THREE.MeshBasicMaterial({ color: disc, transparent: true, opacity: 0.18, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); glow.position.set(0, y, -40); glow.rotation.set(1.25, 0.2, 0); grp.add(glow); halo.position.set(0, y, -42); grp.add(halo);
    anim.push((t, dt) => { ring.rotation.z += dt * 0.3; });
  }
  gFinish(L, grp);
  for (let w = 0; w < 6; w++) {
    const s = w % 2 ? 1 : -1, k = Math.floor(w / 2), wing = gSub(grp, s * 40, 260 - k * 70, 20), A = GL0();
    const tip = [s * (620 - k * 90), 330 - k * 230, 60 + k * 40];
    for (let j = 0; j < 16; j++) {
      const t = j / 15, base = [tip[0] * t * 0.6, tip[1] * t * 0.6, tip[2] * t * 0.6], len = lerp(180, 380, Math.sin(t * Math.PI)), ang = Math.atan2(tip[1], Math.abs(tip[0])) - 0.9 + t * 0.6;
      const end = [base[0] + s * Math.cos(ang) * len, base[1] + Math.sin(ang) * len - 60, base[2] + rng.range(-20, 20)];
      gSeg(A, base, end, 18 - t * 6, rng.chance(0.4) ? vio : dk, GEO.cone4);
      for (let q = 0; q < 3; q++) { const u = rng.next(); gG(A, GEO.ico, lerp(base[0], end[0], u), lerp(base[1], end[1], u), lerp(base[2], end[2], u) - 6, 3, 3, 3, rng.chance(0.3) ? '#ffd8a0' : '#e8e0ff'); }
    }
    for (let p = 0; p < 2; p++) { const u = rng.range(0.3, 0.7), c = rng.chance(0.5) ? '#ff8a3a' : '#a060ff'; gG(A, GEO.sph, tip[0] * u * 0.7, tip[1] * u * 0.7, tip[2] * u * 0.7 - 10, 30, 30, 30, c); }
    gFinish(A, wing); const ph = w * 0.7; anim.push((t) => { wing.rotation.z = s * Math.sin(t * (f ? 0.5 : 0.3) + ph) * 0.07; });
  }
  // ravens circling and a slow rain of falling stars
  const birds = gSub(grp, 0, 0, 0), BL = GL0();
  for (let i = 0; i < 60; i++) { const a = rng.range(0, TAU), r = rng.range(220, 600), y = rng.range(-80, 500); gP(BL, GEO.cone4, Math.cos(a) * r, y, Math.sin(a) * r, 8, 2, 14, '#0a0810', 0, -a, 0); }
  gFinish(BL, birds); anim.push((t, dt) => { birds.rotation.y += dt * 0.07; });
  const mets = [];
  for (let i = 0; i < (f ? 12 : 7); i++) { const m = new THREE.Group(), core = new THREE.Mesh(GEO.ico, new THREE.MeshBasicMaterial({ color: 0xffe0a0, fog: false })), tail = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.6, fog: false })); core.scale.setScalar(14); tail.scale.set(16, 120, 16); tail.position.y = 64; m.add(core, tail); m.rotation.z = 0.5; grp.add(m); mets.push({ m, t: rng.range(0, 6) }); }
  anim.push((t, dt) => { for (const o of mets) { o.t -= dt; if (o.t <= 0) { o.t = 6 + Math.random() * 5; o.m.position.set((Math.random() - 0.5) * 900, 900, -100 - Math.random() * 500); o.v = [-120, -260, 60]; } if (o.v) { o.m.position.x += o.v[0] * dt; o.m.position.y += o.v[1] * dt; o.m.position.z += o.v[2] * dt; } } });
  // tornadoes at the realm's rim
  for (let i = 0; i < 3; i++) { const tw = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: 0x9a90b0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); const a = -Math.PI / 2 + (i - 1) * 1.1; tw.position.set(Math.cos(a) * 560, 0, Math.sin(a) * 560 - 200); tw.scale.set(160, 600, 160); tw.rotation.x = Math.PI; grp.add(tw); anim.push((t, dt) => { tw.rotation.y += dt * 1.4; }); }
  return { face: [0, 340, -80], heart: [0, 170, -90] };
}
// ----- 6. Mordrahn, the Anvil of Souls (craft and torment): a forge-belly, a crown of screaming faces, a city on the anvil -----
function buildAnvil(f, grp, anim, rng) {
  const L = GL0(), iron = '#3a3230', flesh = '#7a6a62', bone = '#c8bca8', fire = f ? '#ffe0a0' : '#ff8a3a', rust = '#7a4a2a';
  gSeg(L, [0, -700, 0], [0, 80, 0], 100, iron, GEO.cyl, null, 'r');
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; gChain(L, gCurve([[Math.cos(a) * 90, 0, Math.sin(a) * 90], [Math.cos(a) * 200, -300, Math.sin(a) * 200], [Math.cos(a) * 260, -720, Math.sin(a) * 260]], 3), 10, 8, rust, null, null, true); }
  gP(L, GEO.chest || GEO.sph, 0, 150, 0, 300, 230, 180, iron, 0, 0, 0, 'r');
  gG(L, GEO.sph, 0, 95, -80, 110, 90, 30, fire); for (let i = 0; i < 9; i++) gG(L, GEO.cone, rng.range(-40, 40), 140 + rng.range(0, 30), -88, 18, rng.range(40, 80), 6, f ? '#ffffff' : '#ffc060');
  gP(L, gHead(), 0, 310, -10, 130, 140, 120, flesh); gG(L, GEO.sph, 0, 282, -66, 34, 40, 12, fire);
  for (const s of [-1, 1]) gG(L, GEO.sph, s * 26, 320, -62, 12, 10, 4, fire);
  for (let i = 0; i < 26; i++) { const a = rng.range(-Math.PI * 0.95, -Math.PI * 0.05), e = rng.range(-0.3, 1.1), r = 95, x = Math.cos(a) * Math.cos(e) * r, y = 320 + Math.sin(e) * r, z = Math.sin(a) * Math.cos(e) * r * 0.9, s = rng.range(26, 46); gP(L, gHead(), x, y, z, s, s * 1.1, s, rng.chance(0.5) ? '#9a8a80' : '#8a7a70', 0, -a - Math.PI / 2, 0); gP(L, GEO.sph, x + Math.cos(a) * s * 0.42, y - s * 0.2, z + Math.sin(a) * s * 0.42, s * 0.26, s * 0.34, s * 0.16, '#1a0a08'); for (const e of [-1, 1]) gP(L, GEO.sph, x + Math.cos(a) * s * 0.4 - Math.sin(a) * e * s * 0.18, y + s * 0.1, z + Math.sin(a) * s * 0.4 + Math.cos(a) * e * s * 0.18, s * 0.14, s * 0.1, s * 0.1, '#1a0a08'); }
  // the anvil, with a whole city upon it
  const ax = 60, ay = -135, az = -150;
  gP(L, GEO.box, ax, ay, az, 320, 90, 150, iron, 0, 0, 0, 'r'); gP(L, GEO.cone4, ax - 230, ay + 15, az, 80, 160, 70, iron, 0, 0, Math.PI / 2, 'r'); gP(L, GEO.box, ax, ay - 90, az, 180, 110, 110, iron, 0, 0, 0, 'r');
  for (let i = 0; i < 40; i++) { const x = ax + rng.range(-140, 140), z = az + rng.range(-60, 60), h = rng.range(8, 40); gP(L, rng.chance(0.25) ? GEO.cone4 : GEO.box, x, ay + 45 + h / 2, z, rng.range(6, 16), h, rng.range(6, 16), rng.chance(0.5) ? '#8a8070' : '#6a5a4a'); if (i % 5 === 0) gG(L, GEO.ico, x, ay + 48 + h, z, 5, 5, 5, '#ffb060'); }
  gFinish(L, grp);
  { // the hammer arm, plated and geared
    const arm = gSub(grp, -150, 200, 0), A = GL0(), el = [-110, -60, -110], hd = [-60, 40, -230];
    gChain(A, [[0, 0, 0], el, hd], 42, 34, iron, null, 'r');
    for (const p of [el, hd]) gP(A, GEO.cyl, p[0], p[1], p[2], 90, 14, 90, rust, Math.PI / 2, 0, 0);
    gSeg(A, hd, [hd[0] + 60, hd[1] + 220, hd[2] - 40], 12, '#4a3a2a'); gP(A, GEO.box, hd[0] + 66, hd[1] + 250, hd[2] - 44, 150, 80, 80, iron, 0, 0.2, 0.3, 'r');
    gFinish(A, arm); anim.push((t) => { arm.rotation.x = -0.15 + Math.max(0, Math.sin(t * (f ? 0.9 : 0.55))) * 0.25; });
  }
  { // the arm of skulls, holding the anvil steady
    const arm = gSub(grp, 150, 200, 0), A = GL0(), pts = gCurve([[0, 0, 0], [130, -60, -80], [140, -160, -170], [60, -170, -200]], 4);
    pts.forEach((p, i) => { for (let k = 0; k < 4; k++) gP(A, GEO.sph, p[0] + rng.range(-14, 14), p[1] + rng.range(-14, 14), p[2] + rng.range(-14, 14), 22, 24, 22, bone); });
    for (let c = 0; c < 4; c++) gSeg(A, [60, -170, -200], [20 + c * 16, -210, -230], 6, bone, GEO.cone);
    gFinish(A, arm);
  }
  for (const [x, y, R] of [[-300, 300, 160], [300, 260, 120], [0, 460, 100]]) { // great gears behind
    const gr = gSub(grp, x, y, 70), A = GL0(); gP(A, GEO.cyl, 0, 0, 0, R * 2, 16, R * 2, rust, Math.PI / 2, 0, 0); gP(A, GEO.cyl, 0, 0, 0, R * 0.6, 22, R * 0.6, iron, Math.PI / 2, 0, 0);
    const n = Math.round(R / 10); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; gP(A, GEO.box, Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 0, R * 0.16, R * 0.16, 14, rust, 0, 0, a); }
    gFinish(A, gr); const sp = (x > 0 ? 1 : -1) * 0.1 * (f ? 2 : 1); anim.push((t, dt) => { gr.rotation.z += dt * sp; });
  }
  for (let c = 0; c < 6; c++) { const A = GL0(), x0 = rng.range(-240, 240), y0 = rng.range(100, 300); for (let i = 0; i < 16; i++) gP(A, GEO.cyl, x0 + Math.sin(i * 0.4) * 10, y0 - i * 24, -100 + i * 2, 18, 6, 18, '#5a504a', i % 2 ? 0 : Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0); gFinish(A, grp); }
  return { face: [0, 300, -80], heart: [0, 95, -100] };
}
// ----- 7. Chronoveth, the Last Hour (time): a tower of running silver, a clock with a black hole for a face, a crowd of the lost -----
function buildHour(f, grp, anim, rng) {
  const L = GL0(), sil = '#c8ccd4', dk = '#1a1a20', gold = '#b08a40', face = '#d8d0c8';
  const R = [110, 90, 120, 80, 100, 70, 85, 60];
  for (let i = 0; i < R.length; i++) { const y0 = -700 + i * 135, y1 = y0 + 150; gSeg(L, [rng.range(-10, 10), y0, 0], [rng.range(-10, 10), y1, 0], R[i], sil, GEO.cyl, 'ch'); gC(L, GEO.sph, 0, y1, 0, R[i] * 2.1, R[i] * 1.3, R[i] * 2.1, sil); }
  for (let i = 0; i < 40; i++) { const a = rng.range(0, TAU), y = rng.range(-500, 300), r = 95; gC(L, GEO.cone, Math.cos(a) * r, y - 20, Math.sin(a) * r, 26, 90, 26, sil, Math.PI, 0, 0); }
  for (let i = 0; i < 9; i++) { const x = rng.range(-60, 60), z = rng.range(-50, 50), h = rng.range(80, 220); gC(L, GEO.box, x, 400 + h / 2, z, 30, h, 30, sil); gC(L, GEO.cone4, x, 400 + h + 30, z, 34, 60, 34, sil, 0, Math.PI / 4, 0); gP(L, GEO.box, x, 400 + h * 0.6, z - 16, 10, 30, 2, dk); }
  for (let i = 0; i < 70; i++) { const x = rng.range(70, 420), y = rng.range(120, 400) - (x - 70) * 0.35, z = rng.range(-60, 40), s = rng.range(18, 34); gP(L, gHead(), x, y, z, s, s * 1.15, s, rng.chance(0.3) ? '#b8aca0' : face, 0, rng.range(-0.3, 0.3), 0); for (const e of [-1, 1]) gP(L, GEO.sph, x + e * s * 0.18, y + s * 0.1, z - s * 0.44, s * 0.12, s * 0.09, s * 0.08, '#1a1414'); gP(L, GEO.sph, x, y - s * 0.2, z - s * 0.45, s * 0.28, s * 0.34, s * 0.12, '#1a0a0a'); if (f && i % 3 === 0) for (const e of [-1, 1]) gG(L, GEO.sph, x + e * s * 0.18, y + s * 0.08, z - s * 0.48, s * 0.1, s * 0.07, 2, '#ff3a3a'); }
  gFinish(L, grp);
  // the clock: rim, numerals, hands, and nothing at its heart
  const clock = gSub(grp, -250, 270, -40), A = GL0(), CR = 170;
  for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, b = ((i + 1) / 48) * TAU; gSeg(A, [Math.cos(a) * CR, Math.sin(a) * CR, 0], [Math.cos(b) * CR, Math.sin(b) * CR, 0], 12, gold); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; gP(A, GEO.box, Math.cos(a) * CR * 0.84, Math.sin(a) * CR * 0.84, -6, 8, 30, 4, '#3a3020', 0, 0, a + Math.PI / 2); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; gP(A, GEO.cyl, Math.cos(a) * CR * 1.25, Math.sin(a) * CR * 1.25, 20, 70, 10, 70, '#6a5a3a', Math.PI / 2, 0, 0); }
  gP(A, GEO.sph, 0, 0, -4, f ? 140 : 110, f ? 140 : 110, 30, '#000000');
  gFinish(A, clock);
  const disc = new THREE.Mesh(new THREE.TorusGeometry(f ? 120 : 95, 16, 6, 48), new THREE.MeshBasicMaterial({ color: f ? 0xffffff : 0xffb060, fog: false })); disc.rotation.x = 1.3; clock.add(disc);
  const hands = [[CR * 0.75, 8], [CR * 0.55, 12]].map(([len, w]) => { const h = new THREE.Group(), m = new THREE.Mesh(GEO.box, new THREE.MeshStandardMaterial({ color: 0x2a2018 })); m.scale.set(w, len, 4); m.position.y = len / 2; h.add(m); h.position.z = -10; clock.add(h); return h; });
  anim.push((t, dt) => { hands[0].rotation.z -= dt * (f ? 1.6 : 0.4); hands[1].rotation.z -= dt * (f ? 0.4 : 0.05); disc.rotation.z += dt * 0.5; });
  for (const s of [-1, 1]) {
    const arm = gSub(grp, s * 110, 220, 0), B = GL0(), pts = gCurve([[0, 0, 0], [s * 180, -40, -100], [s * 240, -160, -220], [s * 220, -260, -330]], 4);
    gChain(B, pts, 26, 14, s < 0 ? sil : '#a08a80', s < 0 ? 'ch' : null, null, false);
    const hd = pts[pts.length - 1]; for (let c = 0; c < 5; c++) gChain(B, [hd, [hd[0] + (c - 2) * 26, hd[1] - 50, hd[2] - 60], [hd[0] + (c - 2) * 34, hd[1] - 120, hd[2] - 70]], 7, 4, '#e0d8c8', null, null, true);
    gFinish(B, arm); anim.push((t) => { arm.rotation.x = Math.sin(t * 0.25 + s) * 0.05; });
  }
  return { face: [-250, 270, -60], heart: [0, 200, -110] };
}
// ----- the Seven -----
const GODS = [
  { id: 'orrogath', name: 'Orrogath', title: 'the Mountain-Crowned', f2: 'Orrogath Unbound', el: 'earth', build: buildOrrogath,
    th: { sky: ['#1a1418', '#4a2a30', '#2a1a18'], fog: '#3a2a2a', light: '#ffb890', amb: '#5a4040', acc: '#ff5a1a', top: '#5a4a3a', rock: '#3a302a', bridge: '#8a6a4a', prop: 'rock' },
    fams: [['Basalt Thrall', 'brute', 'earth', '#3a3432', '#ff6a2a'], ['Rootcrawler', 'crawler', 'earth', '#4a3a28', '#c8a060']],
    hand: { col: '#2e2a28', glow: '#ff5a1a' },
    intro: 'Mountains do not kneel. Mountains do not die. You are pebbles on the slope of my patience.', taunt: 'Your little lives are seasons. I am the rock beneath them.', form: 'You crack the stone, and find the fire under it. Burn, then.', death: 'The peaks... are falling... how small... the world will look... without me...' },
  { id: 'ysmeral', name: 'Ysmeral', title: 'the Dreaming Root', f2: 'Ysmeral Awakened', el: 'venom', build: buildYsmeral,
    th: { sky: ['#0a0820', '#3a1a5a', '#140a28'], fog: '#2a1a40', light: '#d0a0ff', amb: '#3a2a5a', acc: '#c060ff', top: '#3a3048', rock: '#2a2030', bridge: '#7a4ab0', prop: 'mush', aurora: true },
    fams: [['Sporeling', 'ooze', 'venom', '#5a3a7a', '#d080ff'], ['Mycelid Wisp', 'wisp', 'void', '#3a2a5a', '#e0a0ff']],
    hand: { col: '#4a4036', glow: '#c060ff' },
    intro: 'Hush. You walk inside my dream, and every star you see is a thought I have not finished.', taunt: 'Sleep, little ones. The roots will hold you.', form: 'You woke me. No one has woken me since the first light. Look, then. LOOK AT ME.', death: 'The dream... is ending... I see you clearly now... how bright you are...' },
  { id: 'vaelith', name: 'Vaelith', title: 'the Prism Sovereign', f2: 'Vaelith of Shattered Light', el: 'frost', build: buildVaelith,
    th: { sky: ['#0c1830', '#2a4a7a', '#0a1020'], fog: '#3a5a80', light: '#d8f0ff', amb: '#4a6a90', acc: '#c8f0ff', top: '#c8dcea', rock: '#6a8aa8', bridge: '#a8d8f8', prop: 'crystal', aurora: true },
    fams: [['Shardling', 'brute', 'frost', '#a8c8e0', '#ffffff'], ['Prism Wisp', 'wisp', 'frost', '#c8e8ff', '#ffffff']],
    hand: { col: '#b8d8ee', glow: '#ffffff' },
    intro: 'All light is mine. I break it, and from the pieces I build the cold. You have walked into a frozen sentence.', taunt: 'Be still. Stillness is perfection.', form: 'You chip at a prism and expect it to dull? Every crack is another blade of light.', death: 'Shattered... and still... so beautiful... remember... how I shone...' },
  { id: 'veil', name: 'The Tolling Veil', title: 'Who Watches From Every Bell', f2: 'The Last Toll', el: 'shadow', build: buildVeil,
    th: { sky: ['#0a0812', '#2a1a3a', '#0c0a10'], fog: '#241a30', light: '#a8c8b8', amb: '#2a2a3a', acc: '#e0d0a0', top: '#2a2830', rock: '#1a1820', bridge: '#4a8a74', prop: 'bell' },
    fams: [['Bellringer', 'humanoid', 'shadow', '#2a2430', '#4a8a74'], ['Watching Eye', 'wisp', 'shadow', '#1a1420', '#f0e0a0']],
    hand: { col: '#0c0a0e', glow: '#f0e0a0' },
    intro: 'Every bell you have ever heard was mine. Every funeral. Every alarm. I have counted every one of you by the ringing.', taunt: 'I see you. I see all of you. All at once.', form: 'The bells are ringing for you now. Listen. The last toll is the sweetest.', death: 'Silence... at last... I had forgotten... what it sounds like...' },
  { id: 'seraph', name: 'Azhrakar', title: 'the Starfall Seraph', f2: 'Azhrakar Eclipsed', el: 'void', build: buildSeraph,
    th: { sky: ['#0a0614', '#3a1a5a', '#1a0a20'], fog: '#2a1a3a', light: '#ffc8a0', amb: '#3a2a4a', acc: '#ffb060', top: '#3a3040', rock: '#20182a', bridge: '#a080d0', prop: 'meteor' },
    fams: [['Starfall Raven', 'avian', 'void', '#1a1420', '#a060ff'], ['Meteor Imp', 'crawler', 'fire', '#3a2020', '#ffb060']],
    hand: { col: '#1c1428', glow: '#ffb060' },
    intro: 'I was the first star to fall. I have been falling ever since, and everything I pass, I take with me.', taunt: 'Look up. It will be the last thing you choose.', form: 'You have torn my wings. Then I will become the dark between the stars, and swallow the light you fight by.', death: 'I fall... one last time... catch me... no... let me go...' },
  { id: 'anvil', name: 'Mordrahn', title: 'the Anvil of Souls', f2: 'Mordrahn the Unmaking', el: 'fire', build: buildAnvil,
    th: { sky: ['#140a08', '#4a2014', '#1a0a06'], fog: '#3a1a10', light: '#ffa060', amb: '#4a2a20', acc: '#ff8a3a', top: '#4a3a30', rock: '#2a2020', bridge: '#8a4a2a', prop: 'gear' },
    fams: [['Soulforged', 'humanoid', 'fire', '#3a3230', '#ff8a3a'], ['Chainbound Brute', 'brute', 'steel', '#4a3a30', '#c8bca8']],
    hand: { col: '#3a3230', glow: '#ff8a3a' },
    intro: 'Every city was hammered on my anvil. Every soul was poured into my moulds. You are my work, and I may unmake my work.', taunt: 'Hold still. The hammer is kinder if you do not flinch.', form: 'You bend the metal back against the smith? Then I will melt it all down and begin again.', death: 'The forge... goes cold... who will... make the world... now...' },
  { id: 'hour', name: 'Chronoveth', title: 'the Last Hour', f2: 'Chronoveth, Hour of Nothing', el: 'void', build: buildHour,
    th: { sky: ['#0c0c14', '#3a3a4a', '#101018'], fog: '#2a2a36', light: '#e0e4f0', amb: '#3a3a48', acc: '#ffb060', top: '#5a5a64', rock: '#2a2a30', bridge: '#c8ccd4', prop: 'clock' },
    fams: [['Clockwork Hound', 'beast', 'steel', '#8a8c94', '#ffb060'], ['Hollow Hour', 'wisp', 'void', '#2a2a3a', '#d0d0ff']],
    hand: { col: '#c8ccd4', glow: '#ffb060' },
    intro: 'I am the last hour of everything. Every god before me fell because I allowed it. You were always going to end here.', taunt: 'Tick. Tock. Each breath you take, I have already counted.', form: 'Then let there be no hours at all. No before. No after. Only the nothing at the end of time.', death: 'Time... runs on... without me... I did not think... it could...' },
];
function godFam(god, k) {
  const [name, shape, el, col, acc] = god.fams[k % god.fams.length], S = MSTAT[shape] || MSTAT.humanoid;
  return { id: 'god_' + god.id + '_' + k, name, plural: engPlural(name), shape, abil: shape === 'wisp' || shape === 'avian' ? 'ranged' : shape === 'brute' ? 'charger' : 'leaper', el, col, acc, hp: 1.1, dmg: 1, spd: S.spd, sc: 1.05, seed: hashStr(god.id + k) };
}
function buildGod(i, form) {
  const god = GODS[i], grp = new THREE.Group(), anim = [], rng = new RNG('god|' + god.id + '|' + form);
  setPropPalette && setPropPalette('high');
  const pts = god.build(form, grp, anim, rng);
  return { grp, anim, face: pts.face, heart: pts.heart };
}
// the hand that comes down on an island: palm, fingers and a forearm that runs up out of sight
function godHand(god) {
  const g = new THREE.Group(), L = GL0(), c = god.hand.col;
  gP(L, GEO.sph, 0, 6, 0, 26, 12, 30, c); gSeg(L, [0, 8, 6], [0, 420, 60], 13, c, GEO.cyl);
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 6.5, z = i === 0 || i === 4 ? -4 : -12; gChain(L, [[x, 4, z], [x * 1.3, 3, z - 10], [x * 1.5, 1.5, z - 18]], 3.2, 2.4, c, null, null, true); }
  for (let i = 0; i < 6; i++) gG(L, GEO.box, (Math.random() - 0.5) * 20, 10, (Math.random() - 0.5) * 20, 1.2, 0.4, 8, god.hand.glow, 0, Math.random() * 3, 0);
  gFinish(L, g); return g;
}
