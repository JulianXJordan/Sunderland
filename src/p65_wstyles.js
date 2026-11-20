// ---------- weapon styles: every named variant gets its own silhouette ----------
// ear-clipping triangulation of a simple polygon, then a flat extrusion
function triangulate(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) idx.reverse();
  const inside = (p, a, b, c) => { const s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); return s(a, b, p) >= 0 && s(b, c, p) >= 0 && s(c, a, p) >= 0; };
  let guard = 0;
  while (idx.length > 3 && guard++ < 500) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = pts[ia], b = pts[ib], c = pts[ic];
      if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-9) continue;
      let ok = true; for (const j of idx) { if (j === ia || j === ib || j === ic) continue; if (inside(pts[j], a, b, c)) { ok = false; break; } }
      if (!ok) continue; out.push([ia, ib, ic]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}
function prismGeo(pts, th, bevel) {
  const T = [], h = th / 2, tris = triangulate(pts), b = bevel === undefined ? 0.35 : bevel;
  // the faces taper toward the edge: the outline is full size at the spine and shrunk on the faces, a sharpened look
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= pts.length; cy /= pts.length;
  for (const [a, c, d] of tris) { T.push(pts[a][0], pts[a][1], h, pts[c][0], pts[c][1], h, pts[d][0], pts[d][1], h); T.push(pts[a][0], pts[a][1], -h, pts[d][0], pts[d][1], -h, pts[c][0], pts[c][1], -h); }
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], q = pts[(i + 1) % pts.length]; area += a[0] * q[1] - q[0] * a[1]; }
  const n = pts.length;
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; const e = b * h; if (area > 0) T.push(p[0], p[1], h, p[0], p[1], -h, q[0], q[1], -h, p[0], p[1], h, q[0], q[1], -h, q[0], q[1], h); else T.push(p[0], p[1], h, q[0], q[1], -h, p[0], p[1], -h, p[0], p[1], h, q[0], q[1], h, q[0], q[1], -h); }
  // orientation fix for the caps (triangulate may have reversed order)
  return flatGeoTwoSided(T);
}
function flatGeoTwoSided(T) { const R = T.slice(); for (let i = 0; i < T.length; i += 9) R.push(T[i], T[i + 1], T[i + 2], T[i + 6], T[i + 7], T[i + 8], T[i + 3], T[i + 4], T[i + 5]); return flatGeo(R); }
const WSG = {}; let _wsMats = []; // geometry cache by key
function wsGeo(key, fn) { return WSG[key] || (WSG[key] = fn()); }
// a blade outline: centreline curving by `curve`, half-widths from w0 at the guard to w1 near the tip, a tip of length tl
function bladeOutline(o) {
  const N = 12, L = o.L, R = [], Lf = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = (o.curve || 0) * L * t * t, y = o.y0 + L * t, tx = 2 * (o.curve || 0) * L * t, ty = L, tl = Math.hypot(tx, ty), nx = ty / tl, ny = -tx / tl;
    let w = o.w0 + (o.w1 - o.w0) * t + (o.belly || 0) * Math.sin(t * Math.PI); if (o.leaf) w += o.leaf * Math.sin(Math.pow(t, 1.6) * Math.PI) ; if (o.wave) w += o.wave * Math.sin(t * Math.PI * 7) * (1 - t * 0.5);
    const wb = o.single ? (o.back || 0.25) * w : w;
    R.push([x + nx * w, y + ny * w]); Lf.push([x - nx * wb, y - ny * wb]);
  }
  const e = R[N], f = Lf[N], tx = 2 * (o.curve || 0) * L, ty = L, tl = Math.hypot(tx, ty), dx = tx / tl, dy = ty / tl, tipL = o.tip || 0.12;
  const tip = o.clip ? [e[0] + dx * tipL * 0.6 - 0.02, e[1] + dy * tipL] : [(e[0] + f[0]) / 2 + dx * tipL + (o.single ? (e[0] - f[0]) * 0.3 : 0), (e[1] + f[1]) / 2 + dy * tipL];
  return R.concat([tip]).concat(Lf.reverse());
}
// hilt helpers
function hilt(p, c, o) {
  const gl = o.grip || 0.3, y0 = -gl + 0.05;
  p.add('cloth', GEO.cyl8, 0, y0 + gl / 2, 0, 0.07, gl, 0.07, o.gripC || c.leather);
  for (let i = 0; i < Math.round(gl / 0.08); i++) p.add('metal', GEO.cyl8, 0, y0 + 0.04 + i * 0.08, 0, 0.082, 0.02, 0.082, c.gold);
  const pm = o.pommel || 'ball';
  if (pm === 'ball') p.add('metal', GEO.fsph, 0, y0 - 0.05, 0, 0.13, 0.12, 0.13, c.gold);
  else if (pm === 'disc') p.add('metal', GEO.cyl8, 0, y0 - 0.04, 0, 0.16, 0.06, 0.16, c.gold, Math.PI / 2, 0, 0);
  else if (pm === 'ring') p.add('metal', GEO.cyl8, 0, y0 - 0.07, 0, 0.12, 0.12, 0.03, c.gold, 0, 0, 0);
  else if (pm === 'spike') p.add('metal', GEO.cone4, 0, y0 - 0.08, 0, 0.08, 0.16, 0.08, c.steel, Math.PI, 0, 0);
  else if (pm === 'cap') p.add('metal', GEO.cone, 0, y0 - 0.03, 0, 0.11, 0.08, 0.11, c.gold, Math.PI, 0, 0);
  const g = o.guard || 'cross', gy = 0.08;
  if (g === 'cross') p.add('metal', GEO.box, 0, gy, 0, o.gw || 0.42, 0.06, 0.08, c.gold).add('metal', GEO.fsph, -(o.gw || 0.42) / 2, gy, 0, 0.07, 0.07, 0.07, c.gold).add('metal', GEO.fsph, (o.gw || 0.42) / 2, gy, 0, 0.07, 0.07, 0.07, c.gold);
  else if (g === 'wide') { p.add('metal', GEO.box, 0, gy, 0, o.gw || 0.6, 0.07, 0.1, c.steel); for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * (o.gw || 0.6) / 2, gy + 0.06, 0, 0.07, 0.16, 0.07, c.steel, 0, 0, -s * 0.5); }
  else if (g === 'disc') p.add('metal', GEO.cyl8, 0, gy, 0, 0.22, 0.04, 0.22, c.gold);
  else if (g === 'swept') { const tor = wsGeo('ring', () => { let g2 = new THREE.TorusGeometry(0.11, 0.015, 4, 12); if (g2.index && g2.toNonIndexed) g2 = g2.toNonIndexed(); return g2; }); p.add('metal', tor, 0, gy, 0, 1, 1, 1, c.gold, Math.PI / 2, 0, 0).add('metal', GEO.box, 0, gy, 0, 0.3, 0.03, 0.04, c.gold); for (let i = 0; i < 5; i++) { const a = (i / 4) * Math.PI; p.add('metal', GEO.cyl8, 0.09 * Math.cos(a) * 0 + 0.1, gy - 0.05 - Math.sin(a) * 0.12 * 0 - i * 0.06, -0.02, 0.02, 0.08, 0.02, c.gold, 0, 0, 0.3 - i * 0.15); } }
  else if (g === 'd') { p.add('metal', GEO.box, 0, gy, 0, 0.26, 0.05, 0.06, c.gold); for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, 0.12 - Math.sin((i / 4) * Math.PI) * 0.03, gy - 0.06 - i * (gl / 4.4), 0, 0.022, gl / 4.2, 0.022, c.gold); }
  else if (g === 'tsuba') p.add('metal', GEO.cyl8, 0, gy - 0.02, 0, 0.17, 0.03, 0.15, '#2a2420');
  else if (g === 'lugs') { p.add('metal', GEO.box, 0, gy, 0, o.gw || 0.5, 0.06, 0.08, c.gold); for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.12, gy + 0.26, 0, 0.05, 0.12, 0.04, c.steel, 0, Math.PI / 4, s * 1.2); }
}
const SW = { // sword styles
  Longsword: { L: 1.05, w0: 0.065, w1: 0.05, tip: 0.18, guard: 'cross', gw: 0.46, grip: 0.3 },
  Broadsword: { L: 0.95, w0: 0.1, w1: 0.085, tip: 0.14, guard: 'wide', gw: 0.5, grip: 0.26, pommel: 'disc' },
  Falchion: { L: 0.85, w0: 0.06, w1: 0.11, single: true, back: 0.3, clip: true, tip: 0.14, guard: 'cross', gw: 0.34, curve: 0.04 },
  Rapier: { L: 1.15, w0: 0.03, w1: 0.018, tip: 0.12, guard: 'swept', grip: 0.24, pommel: 'ball' },
  Claymore: { L: 1.35, w0: 0.075, w1: 0.06, tip: 0.2, guard: 'wide', gw: 0.62, grip: 0.42, pommel: 'disc' },
  Gladius: { L: 0.62, w0: 0.065, w1: 0.06, leaf: 0.018, tip: 0.14, guard: 'disc', grip: 0.2, pommel: 'ball' },
  Saber: { L: 0.98, w0: 0.045, w1: 0.04, single: true, back: 0.35, curve: 0.11, tip: 0.12, guard: 'd', grip: 0.24, pommel: 'cap' },
  Zweihander: { L: 1.45, w0: 0.07, w1: 0.06, tip: 0.18, guard: 'lugs', gw: 0.66, grip: 0.5, pommel: 'disc', wave: 0.006 },
  Scimitar: { L: 0.9, w0: 0.05, w1: 0.09, single: true, back: 0.25, curve: 0.2, tip: 0.1, guard: 'cross', gw: 0.32, grip: 0.24, pommel: 'cap' },
  Ironbrand: { L: 1.0, w0: 0.09, w1: 0.08, tip: 0.1, guard: 'wide', gw: 0.48, grip: 0.3, pommel: 'spike', dark: true, runes: true },
};
const DG = { // daggers
  Dirk: { L: 0.42, w0: 0.045, w1: 0.03, tip: 0.1, guard: 'cross', gw: 0.22, grip: 0.18 },
  Stiletto: { L: 0.46, w0: 0.022, w1: 0.012, tip: 0.1, guard: 'cross', gw: 0.18, grip: 0.18, pommel: 'disc' },
  Kris: { L: 0.42, w0: 0.045, w1: 0.03, wave: 0.016, tip: 0.08, guard: 'wide', gw: 0.2, grip: 0.18, pommel: 'cap' },
  Cinquedea: { L: 0.4, w0: 0.1, w1: 0.03, tip: 0.08, guard: 'cross', gw: 0.26, grip: 0.16 },
  'Bone Knife': { L: 0.38, w0: 0.05, w1: 0.03, single: true, back: 0.5, tip: 0.08, guard: 'none', grip: 0.2, bone: true },
  Dagger: { L: 0.4, w0: 0.04, w1: 0.035, tip: 0.1, guard: 'cross', gw: 0.22, grip: 0.18 },
  'Parrying Dagger': { L: 0.44, w0: 0.035, w1: 0.03, tip: 0.1, guard: 'lugs', gw: 0.3, grip: 0.18 },
  Shiv: { L: 0.3, w0: 0.03, w1: 0.02, tip: 0.08, guard: 'none', grip: 0.16, crude: true },
  Bloodletter: { L: 0.42, w0: 0.035, w1: 0.06, single: true, back: 0.3, curve: 0.18, tip: 0.07, guard: 'cross', gw: 0.2, grip: 0.18, pommel: 'ring' },
  Fang: { L: 0.36, w0: 0.06, w1: 0.03, single: true, back: 0.6, curve: 0.25, tip: 0.08, guard: 'none', grip: 0.18, bone: true },
};
function buildBladeWeapon(type, name, c, spec) {
  const w = new THREE.Group(), kit = newKit(_wsMats), p = Parts(kit), ud = w.userData = { type, hold: WHOLD[type] || null, style: name };
  const gl = spec.grip || 0.28;
  hilt(p, c, Object.assign({}, spec, { gripC: spec.bone ? '#d8ccb0' : spec.crude ? '#6a5a40' : c.leather }));
  const blade = wsGeo('bl|' + type + '|' + name, () => prismGeo(bladeOutline(Object.assign({ y0: 0.11 }, spec)), spec.bone ? 0.05 : 0.032, 0));
  const bc = spec.dark ? '#4a4e58' : spec.bone ? '#e2d8c0' : c.metal;
  p.add('metal', blade, 0, 0, 0, 1, 1, 1, bc);
  // fuller groove down the middle of straight blades
  if (!spec.single && !spec.curve && !spec.bone && spec.L > 0.5) p.add('metal', GEO.box, 0, 0.13 + spec.L * 0.4, 0.017, Math.max(0.012, spec.w0 * 0.35), spec.L * 0.7, 0.008, c.dsteel).add('metal', GEO.box, 0, 0.13 + spec.L * 0.4, -0.017, Math.max(0.012, spec.w0 * 0.35), spec.L * 0.7, 0.008, c.dsteel);
  if (spec.runes) for (let i = 0; i < 5; i++) w.add(mkMesh(GEO.box, c.gem, 0.03, 0.05, 0.004, 0, 0.25 + i * 0.16, 0.018, null, c.gem));
  return { w, p, kit };
}
// ----- axes: head outlines (x away from the haft, y along it) -----
const AX = {
  Hatchet: { haft: 0.9, pts: [[0.03, 0.08], [0.2, 0.12], [0.26, 0.2], [0.26, -0.12], [0.2, -0.06], [0.03, -0.06]] },
  Battleaxe: { haft: 1.3, pts: [[0.04, 0.1], [0.22, 0.18], [0.36, 0.34], [0.4, 0.05], [0.36, -0.26], [0.22, -0.12], [0.04, -0.08]] },
  Cleaver: { haft: 1.0, pts: [[0.03, 0.14], [0.42, 0.18], [0.44, -0.22], [0.1, -0.22], [0.03, -0.1]] },
  'Bearded Axe': { haft: 1.25, pts: [[0.04, 0.1], [0.3, 0.16], [0.36, 0.08], [0.36, -0.36], [0.24, -0.46], [0.18, -0.18], [0.04, -0.06]] },
  Greataxe: { haft: 1.5, double: true, pts: [[0.05, 0.12], [0.26, 0.24], [0.48, 0.44], [0.52, 0.0], [0.48, -0.44], [0.26, -0.24], [0.05, -0.12]] },
  Tomahawk: { haft: 0.85, spike: true, pts: [[0.03, 0.06], [0.16, 0.1], [0.24, 0.16], [0.24, -0.08], [0.16, -0.04], [0.03, -0.05]] },
  Labrys: { haft: 1.2, double: true, pts: [[0.04, 0.08], [0.2, 0.18], [0.34, 0.32], [0.38, 0.0], [0.34, -0.32], [0.2, -0.18], [0.04, -0.08]] },
  Executioner: { haft: 1.45, pts: [[0.04, 0.18], [0.5, 0.26], [0.56, 0.2], [0.56, -0.34], [0.46, -0.4], [0.04, -0.16]] },
  'Hand Axe': { haft: 0.7, double: true, pts: [[0.03, 0.06], [0.14, 0.1], [0.2, 0.14], [0.2, -0.1], [0.14, -0.06], [0.03, -0.05]] },
  Reaver: { haft: 1.3, pts: [[0.04, 0.12], [0.18, 0.2], [0.3, 0.12], [0.42, 0.3], [0.44, 0.0], [0.36, -0.12], [0.44, -0.3], [0.24, -0.2], [0.04, -0.08]] },
};
function buildAxe(name, c, spec) {
  const w = new THREE.Group(), kit = newKit(_wsMats), p = Parts(kit), H = spec.haft, top = H - 0.15;
  w.userData = { type: 'axe', hold: WHOLD.axe, style: name };
  p.add('cloth', GEO.cyl8, 0, H / 2 - 0.15, 0, 0.065, H, 0.065, c.wood).add('metal', GEO.cone4, 0, -0.2, 0, 0.1, 0.12, 0.1, c.steel, Math.PI, 0, 0);
  for (let i = 0; i < 4; i++) p.add('metal', GEO.cyl8, 0, -0.02 + i * 0.08, 0, 0.08, 0.02, 0.08, c.gold);
  const g = wsGeo('ax|' + name, () => prismGeo(spec.pts, 0.045));
  p.add('metal', g, 0, top, 0, 1, 1, 1, c.metal).add('metal', GEO.box, 0, top, 0, 0.12, 0.32, 0.12, c.steel);
  if (spec.double) p.add('metal', g, 0, top, 0, -1, 1, 1, c.metal);
  if (spec.spike) p.add('metal', GEO.cone4, -0.14, top, 0, 0.06, 0.2, 0.06, c.steel, 0, 0, Math.PI / 2);
  p.add('metal', GEO.cone4, 0, top + 0.2, 0, 0.06, 0.12, 0.06, c.steel);
  return { w, p, kit };
}
// ----- hammers and maces -----
const HM = {
  Mace: (p, c, t) => { p.add('metal', GEO.fsph2, 0, t, 0, 0.24, 0.28, 0.24, c.steel); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add('metal', GEO.box, Math.cos(a) * 0.13, t, Math.sin(a) * 0.13, 0.14, 0.3, 0.03, c.metal, 0, -a, 0); } },
  Warhammer: (p, c, t) => { p.add('metal', GEO.box, 0.06, t, 0, 0.3, 0.16, 0.16, c.steel).add('metal', GEO.cyl8, 0.22, t, 0, 0.18, 0.06, 0.18, c.metal, 0, 0, Math.PI / 2).add('metal', GEO.cone4, -0.2, t, 0, 0.08, 0.3, 0.08, c.steel, 0, 0, Math.PI / 2 + 0.2); },
  Maul: (p, c, t) => { p.add('metal', GEO.box, 0, t, 0, 0.52, 0.28, 0.28, c.steel).add('metal', GEO.box, 0.27, t, 0, 0.04, 0.3, 0.3, c.metal).add('metal', GEO.box, -0.27, t, 0, 0.04, 0.3, 0.3, c.metal); },
  Morningstar: (p, c, t) => { p.add('metal', GEO.fsph2, 0, t, 0, 0.3, 0.3, 0.3, c.steel); const pts = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7]]; for (const [x, y, z] of pts) segAdd(p, 'metal', [x * 0.12, t + y * 0.12, z * 0.12], [x * 0.26, t + y * 0.26, z * 0.26], 0.025, c.metal, GEO.cone4); },
  Gavel: (p, c, t) => { p.add('metal', GEO.cyl8, 0, t, 0, 0.2, 0.5, 0.2, c.wood, 0, 0, Math.PI / 2); for (const s of [-1, 1]) p.add('metal', GEO.cyl8, s * 0.24, t, 0, 0.22, 0.04, 0.22, c.gold, 0, 0, Math.PI / 2); },
  Sledge: (p, c, t) => { p.add('metal', GEO.box, 0, t, 0, 0.62, 0.2, 0.2, c.steel).add('metal', GEO.box, 0, t, 0, 0.14, 0.24, 0.24, c.dsteel); },
  Flail: (p, c, t) => { for (let i = 0; i < 4; i++) p.add('metal', GEO.cyl8, 0.03 * i, t + 0.02 - i * 0.07, 0, 0.05, 0.07, 0.025, c.steel, 0, i % 2 ? Math.PI / 2 : 0, 0.3); p.add('metal', GEO.fsph2, 0.15, t - 0.36, 0, 0.24, 0.24, 0.24, c.steel); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; segAdd(p, 'metal', [0.15 + Math.cos(a) * 0.1, t - 0.36 + Math.sin(a) * 0.1, 0], [0.15 + Math.cos(a) * 0.2, t - 0.36 + Math.sin(a) * 0.2, 0], 0.02, c.metal, GEO.cone4); } },
  Pickaxe: (p, c, t) => { curveAdd(p, 'metal', [[0, t, 0], [0.18, t - 0.02, 0], [0.34, t - 0.08, 0], [0.46, t - 0.18, 0]], 0.05, 0.015, c.steel); curveAdd(p, 'metal', [[0, t, 0], [-0.16, t - 0.02, 0], [-0.3, t - 0.08, 0]], 0.05, 0.02, c.steel); p.add('metal', GEO.box, 0, t, 0, 0.1, 0.14, 0.1, c.dsteel); },
  Greatmaul: (p, c, t) => { p.add('metal', GEO.box, 0, t, 0, 0.6, 0.36, 0.36, c.dsteel); for (const s of [-1, 0, 1]) p.add('metal', GEO.box, s * 0.2, t, 0, 0.05, 0.38, 0.38, c.gold); p.add('metal', GEO.cone4, 0, t + 0.28, 0, 0.12, 0.2, 0.12, c.steel); },
  'Troll Club': (p, c, t) => { p.add('cloth', GEO.cone, 0, t - 0.18, 0, 0.42, 0.95, 0.42, '#5a4030', Math.PI, 0, 0).add('cloth', GEO.fsph, 0, t + 0.28, 0, 0.44, 0.3, 0.44, '#5a4030'); for (const y of [-0.3, 0.05]) p.add('metal', GEO.cyl8, 0, t + y, 0, 0.44 + y * 0.3, 0.07, 0.44 + y * 0.3, '#4a4a50'); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = t - 0.2 + (i % 3) * 0.2; p.add('metal', GEO.cone4, Math.cos(a) * 0.2, y, Math.sin(a) * 0.2, 0.05, 0.16, 0.05, '#8a8a90', Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4); } },
  Crusher: (p, c, t) => { p.add('metal', GEO.cyl8, 0, t, 0, 0.3, 0.36, 0.3, c.steel); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + r * 0.5; p.add('metal', GEO.fsph, Math.cos(a) * 0.15, t - 0.12 + r * 0.12, Math.sin(a) * 0.15, 0.06, 0.06, 0.06, c.metal); } },
};
function buildHammer(name, c, fn) {
  const w = new THREE.Group(), kit = newKit(_wsMats), p = Parts(kit), H = name === 'Greatmaul' || name === 'Sledge' || name === 'Maul' ? 1.45 : 1.1, t = H - 0.12;
  w.userData = { type: 'hammer', hold: WHOLD.hammer, style: name };
  p.add('cloth', GEO.cyl8, 0, H / 2 - 0.15, 0, 0.07, H, 0.07, c.wood).add('metal', GEO.cyl8, 0, -0.16, 0, 0.11, 0.06, 0.11, c.gold);
  for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, 0, 0.0 + i * 0.09, 0, 0.085, 0.02, 0.085, c.gold);
  fn(p, c, t); return { w, p, kit };
}
// ----- spears and polearms -----
const SP = {
  Pike: (p, c, t) => { p.add('metal', wsGeo('sp|pike', () => prismGeo(bladeOutline({ y0: 0, L: 0.2, w0: 0.035, w1: 0.03, leaf: 0.02, tip: 0.12 }), 0.03)), 0, t, 0, 1, 1, 1, c.metal); },
  Glaive: (p, c, t) => { p.add('metal', wsGeo('sp|glaive', () => prismGeo(bladeOutline({ y0: 0, L: 0.55, w0: 0.05, w1: 0.1, single: true, back: 0.3, curve: 0.12, tip: 0.1 }), 0.035)), 0, t, 0, 1, 1, 1, c.metal); },
  Javelin: (p, c, t) => { p.add('metal', GEO.cone4, 0, t + 0.12, 0, 0.06, 0.26, 0.06, c.metal); },
  Trident: (p, c, t) => { p.add('metal', GEO.box, 0, t, 0, 0.34, 0.04, 0.04, c.steel); for (const x of [-0.16, 0, 0.16]) p.add('metal', GEO.cyl8, x, t + 0.16, 0, 0.03, 0.3, 0.03, c.metal).add('metal', GEO.cone4, x, t + 0.36, 0, 0.06, 0.12, 0.04, c.metal); },
  Partisan: (p, c, t) => { p.add('metal', wsGeo('sp|partisan', () => prismGeo(bladeOutline({ y0: 0.04, L: 0.36, w0: 0.08, w1: 0.04, tip: 0.14 }), 0.03)), 0, t, 0, 1, 1, 1, c.metal); for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.12, t + 0.06, 0, 0.06, 0.2, 0.03, c.metal, 0, 0, -s * 1.0); },
  Lance: (p, c, t) => { p.add('metal', GEO.cone, 0, t + 0.0, 0, 0.18, 0.9, 0.18, c.metal).add('metal', GEO.cone, 0, t - 0.5, 0, 0.36, 0.2, 0.36, c.steel, Math.PI, 0, 0); },
  Harpoon: (p, c, t) => { p.add('metal', GEO.cone4, 0, t + 0.12, 0, 0.07, 0.26, 0.05, c.metal); for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.06, t, 0, 0.04, 0.14, 0.03, c.metal, 0, 0, Math.PI + s * 0.5); p.add('cloth', GEO.cyl8, 0.04, t - 0.6, 0, 0.02, 0.6, 0.02, '#b8a478', 0, 0, 0.1); },
  Naginata: (p, c, t) => { p.add('metal', wsGeo('sp|nagi', () => prismGeo(bladeOutline({ y0: 0, L: 0.6, w0: 0.045, w1: 0.05, single: true, back: 0.3, curve: 0.08, tip: 0.1 }), 0.03)), 0, t, 0, 1, 1, 1, c.metal); p.add('metal', GEO.cyl8, 0, t - 0.02, 0, 0.12, 0.03, 0.1, '#2a2420'); },
  Spetum: (p, c, t) => { p.add('metal', GEO.cone4, 0, t + 0.16, 0, 0.07, 0.36, 0.04, c.metal); for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.1, t + 0.06, 0, 0.05, 0.24, 0.03, c.metal, 0, 0, -s * 0.5); },
  Halberd: (p, c, t) => { p.add('metal', GEO.cone4, 0, t + 0.18, 0, 0.06, 0.34, 0.05, c.metal); p.add('metal', wsGeo('sp|halb', () => prismGeo([[0.03, 0.12], [0.3, 0.2], [0.34, 0.0], [0.3, -0.14], [0.03, -0.06]], 0.04)), 0, t, 0, 1, 1, 1, c.metal); p.add('metal', GEO.cone4, -0.12, t + 0.02, 0, 0.05, 0.2, 0.04, c.steel, 0, 0, Math.PI / 2 - 0.4); },
};
function buildSpear(name, c, fn) {
  const w = new THREE.Group(), kit = newKit(_wsMats), p = Parts(kit), H = name === 'Javelin' ? 1.8 : name === 'Lance' ? 2.2 : 2.25, t = H - 0.35;
  w.userData = { type: 'spear', hold: WHOLD.spear, style: name };
  p.add('cloth', GEO.cyl8, 0, H / 2 - 0.3, 0, 0.055, H, 0.055, c.wood).add('metal', GEO.cone4, 0, -0.38, 0, 0.09, 0.16, 0.09, c.steel, Math.PI, 0, 0);
  for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, 0, 0.75 + i * 0.12, 0, 0.07, 0.02, 0.07, c.gold);
  p.add('metal', GEO.cyl8, 0, t - 0.05, 0, 0.09, 0.12, 0.09, c.gold);
  if (name === 'Pike' || name === 'Partisan') for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; p.add('cloth', GEO.cone3, Math.cos(a) * 0.07, t - 0.2, Math.sin(a) * 0.07, 0.06, 0.3, 0.06, '#a83030', Math.PI, 0, 0); }
  fn(p, c, t); return { w, p, kit };
}
// ----- staffs: different heads on a wooden shaft -----
const ST = {
  Quarterstaff: (p, c, t) => { p.add('metal', GEO.cyl8, 0, t, 0, 0.1, 0.12, 0.1, c.steel).add('metal', GEO.cyl8, 0, -0.25, 0, 0.1, 0.12, 0.1, c.steel); return 0.1; },
  Scepter: (p, c, t) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.add('metal', GEO.cone4, Math.cos(a) * 0.12, t + 0.12, Math.sin(a) * 0.12, 0.05, 0.22, 0.05, c.gold, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); } p.add('metal', GEO.cyl8, 0, t, 0, 0.18, 0.08, 0.18, c.gold); return 0.26; },
  Crook: (p, c, t) => { curveAdd(p, 'cloth', [[0, t - 0.05, 0], [0, t + 0.2, 0], [0.08, t + 0.34, 0], [0.2, t + 0.36, 0], [0.28, t + 0.26, 0], [0.26, t + 0.14, 0]], 0.045, 0.035, c.wood); return 0.24; },
  Rod: (p, c, t) => { p.add('metal', GEO.cyl8, 0, t, 0, 0.12, 0.1, 0.12, c.gold); return 0.16; },
  Totem: (p, c, t) => { p.add('cloth', GEO.box, 0, t + 0.06, 0, 0.22, 0.26, 0.2, '#8a5a3a').add('cloth', GEO.cone4, 0, t + 0.06, -0.12, 0.06, 0.1, 0.08, '#6a3a2a', -Math.PI / 2, 0, 0); for (const s of [-1, 1]) p.add('cloth', GEO.box, s * 0.2, t + 0.16, 0, 0.26, 0.08, 0.03, '#a83030', 0, 0, s * 0.3); return 0.4; },
  Focus: (p, c, t) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; p.add('metal', GEO.cone4, Math.cos(a) * 0.07, t + 0.14, Math.sin(a) * 0.07, 0.07, 0.3, 0.07, c.gem, Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); } return 0.2; },
  Spire: (p, c, t) => { for (let i = 0; i < 4; i++) segAdd(p, 'metal', [Math.cos(i * 1.6) * 0.06, t + i * 0.1, Math.sin(i * 1.6) * 0.06], [Math.cos(i * 1.6 + 1.6) * 0.06, t + (i + 1) * 0.1, Math.sin(i * 1.6 + 1.6) * 0.06], 0.02, c.gold); p.add('metal', GEO.cone4, 0, t + 0.5, 0, 0.06, 0.24, 0.06, c.gold); return 0.25; },
  Wand: (p, c, t) => { p.add('metal', GEO.cyl8, 0, t - 0.04, 0, 0.11, 0.04, 0.11, c.gold); return 0.12; },
  Branch: (p, c, t) => { for (const [x, z, l] of [[0.14, 0, 0.3], [-0.12, 0.05, 0.26], [0.04, -0.12, 0.22]]) segAdd(p, 'cloth', [0, t - 0.05, 0], [x, t + l, z], 0.025, c.dwood, GEO.limb); for (let i = 0; i < 6; i++) p.add('cloth', GEO.fsph, Math.cos(i) * 0.14, t + 0.2 + (i % 3) * 0.06, Math.sin(i) * 0.12, 0.1, 0.05, 0.08, '#5a8a3a'); return 0.26; },
  'Pillar Staff': (p, c, t) => { p.add('metal', GEO.box, 0, t + 0.06, 0, 0.22, 0.32, 0.22, '#8a8a84').add('metal', GEO.box, 0, t + 0.24, 0, 0.28, 0.05, 0.28, c.gold).add('metal', GEO.box, 0, t - 0.12, 0, 0.28, 0.05, 0.28, c.gold); return 0.3; },
};
function buildStaff(name, c, fn, glow) {
  const w = new THREE.Group(), kit = newKit(_wsMats), p = Parts(kit), H = name === 'Wand' ? 1.2 : name === 'Rod' ? 1.5 : 1.85, t = H - 0.3;
  const ud = w.userData = { type: 'staff', hold: WHOLD.staff, style: name };
  const gnarl = name === 'Branch' || name === 'Totem' || name === 'Crook';
  if (gnarl) curveAdd(p, 'cloth', [[0, -0.3, 0], [0.02, 0.3, 0.01], [-0.02, 0.9, 0], [0.02, t - 0.05, 0]], 0.04, 0.035, c.wood); else p.add('cloth', GEO.cyl8, 0, H / 2 - 0.3, 0, 0.065, H, 0.065, c.wood);
  for (let i = 0; i < 3; i++) p.add('metal', GEO.cyl8, 0, 0.6 + i * 0.12, 0, 0.08, 0.02, 0.08, c.gold);
  const oy = fn(p, c, t);
  if (name !== 'Quarterstaff' && name !== 'Crook' && name !== 'Totem' && name !== 'Branch' && name !== 'Pillar Staff') { ud.orb = mkMesh(GEO.ico, 0xffffff, 0.24, 0.24, 0.24, 0, t + oy, 0, null, glow || '#9ad8ff'); w.add(ud.orb); }
  return { w, p, kit };
}
// ----- vessels for alchemists -----
const FL = {
  Vial: (p, c) => { p.add('metal', GEO.cyl8, 0, 0.32, 0, 0.06, 0.08, 0.06, '#6a4a30'); return [0.16, 0.42, 0.16, 0.08]; },
  Phial: (p, c) => { p.add('metal', GEO.cyl8, 0, 0.3, 0, 0.08, 0.14, 0.08, '#cfe8f0').add('metal', GEO.cyl8, 0, 0.38, 0, 0.09, 0.04, 0.09, '#6a4a30'); return [0.3, 0.3, 0.3, 0.05]; },
  Alembic: (p, c) => { segAdd(p, 'metal', [0.05, 0.26, 0], [0.3, 0.12, 0], 0.025, '#cfe8f0'); p.add('metal', GEO.fsph, 0, 0.26, 0, 0.16, 0.14, 0.16, '#cfe8f0'); return [0.36, 0.32, 0.36, 0.0]; },
  Retort: (p, c) => { segAdd(p, 'metal', [0, 0.14, 0], [0.24, 0.36, 0], 0.035, '#cfe8f0'); return [0.32, 0.3, 0.32, 0.0]; },
  Censer: (p, c) => { for (let i = 0; i < 4; i++) p.add('metal', GEO.cyl8, 0, 0.3 + i * 0.07, 0, 0.03, 0.06, 0.015, c.gold, 0, i % 2 ? Math.PI / 2 : 0, 0); p.add('metal', GEO.cone, 0, 0.18, 0, 0.3, 0.14, 0.3, c.gold); return [0.3, 0.26, 0.3, 0.0]; },
  Flagon: (p, c) => { p.add('metal', GEO.cyl8, 0, 0.22, 0, 0.12, 0.16, 0.12, '#8a6a4a'); segAdd(p, 'metal', [0.16, 0.16, 0], [0.2, -0.06, 0], 0.02, '#6a4a30'); return [0.34, 0.36, 0.34, -0.02]; },
  Cauldron: (p, c) => { p.add('metal', GEO.fsph2, 0, 0, 0, 0.44, 0.34, 0.44, '#3a3a3e').add('metal', GEO.cyl8, 0, 0.14, 0, 0.36, 0.04, 0.36, '#2a2a2e'); return [0.3, 0.06, 0.3, 0.1]; },
  Ampoule: (p, c) => { p.add('metal', GEO.cone, 0, 0.26, 0, 0.08, 0.16, 0.08, '#cfe8f0'); return [0.18, 0.3, 0.18, 0.0]; },
  Gourd: (p, c) => { p.add('metal', GEO.fsph, 0, 0.24, 0, 0.18, 0.18, 0.18, '#b89858').add('metal', GEO.cyl8, 0, 0.36, 0, 0.06, 0.08, 0.06, '#6a4a30'); return [0.34, 0.4, 0.34, -0.06]; },
  Grenado: (p, c) => { p.add('metal', GEO.fsph2, 0, 0, 0, 0.36, 0.36, 0.36, '#2a2a2e'); curveAdd(p, 'cloth', [[0, 0.17, 0], [0.04, 0.26, 0], [0.1, 0.3, 0]], 0.012, 0.01, '#d8c090'); p.add('metal', GEO.fsph, 0.1, 0.31, 0, 0.04, 0.04, 0.04, '#ffb040'); return null; },
};
function buildFlask(name, c, fn, glow) {
  const w = new THREE.Group(), kit = newKit(_wsMats), p = Parts(kit), ud = w.userData = { type: 'flask', hold: WHOLD.flask, style: name };
  const orb = fn(p, c);
  if (orb) { ud.orb = mkMesh(GEO.sph, 0xffffff, orb[0], orb[1], orb[2], 0, orb[3], 0, null, glow || '#7fe05a'); w.add(ud.orb); const sh = mkMesh(GEO.sph2, '#dff6ff', orb[0] * 1.15, orb[1] * 1.15, orb[2] * 1.15, 0, orb[3], 0, null); sh.material.transparent = true; sh.material.opacity = 0.3; w.add(sh); }
  return { w, p, kit };
}
// ----- route each variant to its builder -----
{
  const wm = weaponMesh;
  weaponMesh = function (type, mats, glow, vr) {
    const name = vr && vr[0];
    if (!name || (ASSET.weapons && ASSET.weapons[name] && type === 'sword')) return wm(type, mats, glow, vr);
    const c = { metal: '#cfd6de', steel: '#8d98a4', dsteel: '#5e6874', wood: '#6a4a30', dwood: '#4c3322', gold: '#c9a24a', leather: '#4a3326', gem: glow || '#9ad8ff' };
    let r = null; _wsMats = mats || [];
    try {
      if (type === 'sword' && SW[name]) r = buildBladeWeapon(type, name, c, SW[name]);
      else if (type === 'dagger' && DG[name]) r = buildBladeWeapon(type, name, c, DG[name]);
      else if (type === 'axe' && AX[name]) r = buildAxe(name, c, AX[name]);
      else if (type === 'hammer' && HM[name]) r = buildHammer(name, c, HM[name]);
      else if (type === 'spear' && SP[name]) r = buildSpear(name, c, SP[name]);
      else if (type === 'staff' && ST[name]) r = buildStaff(name, c, ST[name], glow);
      else if (type === 'flask' && FL[name]) r = buildFlask(name, c, FL[name], glow);
    } catch (e) { r = null; }
    if (!r) return wm(type, mats, glow, vr);
    const { w, p, kit } = r;
    p.into(w);
    // the variant's girth and metal tint, and an elemental ornament
    if (vr[1] && vr[1] !== 1) { const k = vr[1] > 1 ? 1 + (vr[1] - 1) * 0.35 : 1 - (1 - vr[1]) * 0.4; w.scale.x *= k; w.scale.z *= k; }
    if (vr[2] && kit.sm.metal && kit.sm.metal.color && kit.sm.metal.color.setHex) { const a = hexInt(vr[2]), b = vr[4] ? hexInt(vr[4]) : a, t = vr[4] ? 0.32 : 0; const ch = (sh) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t); kit.sm.metal.color.setHex((ch(16) << 16) | (ch(8) << 8) | ch(0)); }
    if (vr[4] && vr[5]) weaponOrnament(w, type, vr[4], vr[5]);
    return w;
  };
}
// ----- named variants of the newer weapon kinds: each one reshapes or adds to its base model -----
let _wsVar = null;
const _wsel = (P, pred, f) => P.map((q) => (pred(q) ? f(q.slice()) || q : q));
const _isBlade = (q) => q[0] === 'metal' && q[3] > 0.5 && (q[1] === 'box' || q[1] === 'cone4');
const WSTYLE = {
  // greatswords
  'Flamberge': (P, c) => { for (let i = 0; i < 12; i++) for (const s of [-1, 1]) P.push(['metal', 'cone4', s * 0.12, 0.62 + i * 0.12 + (s > 0 ? 0.06 : 0), 0, 0.05, 0.1, 0.03, c.metal, 0, 0, -s * 1.2]); return P; },
  'Executioner’s Blade': (P, c) => { P = P.filter((q) => !(q[1] === 'cone4' && q[3] > 2)); P = _wsel(P, _isBlade, (q) => { q[5] *= 1.35; q[6] = q[6] * 1.05; q[3] = 0.46 + (q[3] - 0.46) * 1.02; return q; }); P.push(['metal', 'box', 0, 1.98, 0, 0.31, 0.16, 0.045, c.metal], ['cloth', 'cyl8', 0, 1.82, 0, 0.07, 0.06, 0.07, '#141414', Math.PI / 2, 0, 0]); return P; },
  'Bastard Sword': (P) => _wsel(P, _isBlade, (q) => { q[3] = 0.46 + (q[3] - 0.46) * 0.76; if (q[1] === 'box') q[6] *= 0.76; return q; }),
  'Dragonslayer': (P, c) => { P = _wsel(P, _isBlade, (q) => { q[5] *= 1.7; if (q[8] === c.metal) q[8] = '#7c848e'; return q; }); for (let i = 0; i < 5; i++) P.push(['metal', 'cone4', -0.2, 0.8 + i * 0.26, 0, 0.06, 0.12, 0.04, c.steel, 0, 0, 1.3]); return P; },
  'Moonblade': (P, c) => { for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; P.push(['glow', 'box', 0.2 + Math.cos(a) * 0.16, 1.7 + Math.sin(a) * 0.2, 0, 0.03, 0.09, 0.02, '#c8e0ff', 0, 0, a]); } return P; },
  // maces
  'Morning Star': (P, c) => { P = P.filter((q) => !(q[1] === 'box' && Math.abs(q[3] - 0.74) < 0.01) && !(q[1] === 'cone4' && (Math.abs(q[3] - 0.93) < 0.01 || Math.abs(q[3] - 0.55) < 0.01))); for (let i = 0; i < 14; i++) { const t = Math.acos(1 - 2 * (i + 0.5) / 14), f = i * 2.4; const x = Math.sin(t) * Math.cos(f), y = Math.cos(t), z = Math.sin(t) * Math.sin(f); P.push(['metal', 'cone4', x * 0.17, 0.74 + y * 0.17, z * 0.17, 0.05, 0.16, 0.05, c.metal, Math.atan2(z, y) * 0, 0, 0]); P[P.length - 1].push(...[]); const q = P[P.length - 1]; q[9] = Math.atan2(z, Math.hypot(x, y)) * -1 + 0; q[11] = -Math.atan2(x, y); q[10] = 0; } return P; },
  'Holy Scepter': (P, c) => { P = P.filter((q) => !(q[3] > 0.5 && q[0] === 'metal' && q[1] !== 'cyl8')); P.push(['metal', 'box', 0, 0.86, 0, 0.07, 0.6, 0.07, c.gold], ['metal', 'box', 0, 0.96, 0, 0.36, 0.07, 0.07, c.gold], ['glow', 'sph', 0, 0.96, -0.05, 0.08, 0.08, 0.04, c.gem], ['metal', 'cyl8', 0, 0.96, 0, 0.3, 0.3, 0.03, c.gold, Math.PI / 2, 0, 0]); return P; },
  'Bone Club': (P, c) => { P = P.filter((q) => !(q[3] > 0.5 && q[0] === 'metal')); P.push(['cloth', 'limb', 0, 0.75, 0, 0.16, 0.55, 0.14, c.bone], ['cloth', 'fsph', 0, 1.02, 0.03, 0.24, 0.18, 0.2, c.bone], ['cloth', 'fsph', 0.05, 1.04, -0.05, 0.16, 0.16, 0.16, c.bone]); for (let i = 0; i < 4; i++) P.push(['metal', 'cone4', (i % 2 ? 1 : -1) * 0.09, 0.7 + i * 0.09, 0, 0.04, 0.12, 0.04, '#cfc4a8', 0, 0, (i % 2 ? -1 : 1) * 1.3]); return P; },
  'Crowned Mace': (P, c) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; P.push(['metal', 'cone4', Math.cos(a) * 0.13, 1.0, Math.sin(a) * 0.13, 0.05, 0.14, 0.05, c.gold]); } P.push(['metal', 'cyl8', 0, 0.94, 0, 0.3, 0.05, 0.3, c.gold]); return P; },
  'Iron Knot': (P, c) => { for (let i = 0; i < 9; i++) { const a = i * 2.1, y = 0.6 + (i % 3) * 0.13; P.push(['metal', 'fsph', Math.cos(a) * 0.15, y, Math.sin(a) * 0.15, 0.13, 0.13, 0.13, c.dsteel]); } return P; },
  // scythes
  'Reaper’s Crescent': (P, c) => { for (let i = 1; i <= 5; i++) { const t = i / 5; P.push(['metal', 'box', 0.24 * t, 1.74 + 0.1 * Math.sin(Math.PI * t) - 0.2 * t * t, 0, 0.07, 0.12 * (1 - t * 0.7), 0.03, c.metal, 0, 0, 0.4 - t]); } return P; },
  'Grave Sickle': (P) => _wsel(P, (q) => q[0] === 'metal' && q[2] < -0.02, (q) => { q[2] *= 0.6; q[3] = 1.74 + (q[3] - 1.74) * 0.6; q[5] *= 0.62; return q; }),
  'Harvest Moon': (P, c) => { for (let i = 0; i < 6; i++) P.push(['metal', 'cyl8', 0, 0.3 + i * 0.25, 0, 0.075, 0.03, 0.075, c.gold]); P.push(['glow', 'ico', 0, 1.88, 0, 0.12, 0.12, 0.12, '#ffd890']); return P; },
  'Widowmaker': (P, c) => { for (let i = 1; i < 9; i++) { const t = i / 9, x = -t, y = 1.74 + 0.22 * Math.sin(Math.PI * t * 0.85) - 0.42 * t * t; P.push(['metal', 'cone4', x, y + 0.13 * (1 - t * 0.8), 0, 0.04, 0.1, 0.03, c.steel, 0, 0, 0.3]); } return P; },
  'Soul Reaver': (P, c) => { for (let i = 0; i < 6; i++) P.push(['glow', 'sph', -0.15 * i, 1.6 - 0.05 * i, 0.04, 0.05, 0.05, 0.05, '#b8a8ff']); return P; },
  // whips
  'Chain Lash': (P, c) => _wsel(P, (q) => q[0] === 'cloth' && q[3] > 0.3, (q) => { q[0] = 'metal'; q[8] = c.steel; q[5] *= 0.8; return q; }),
  'Thornwhip': (P, c) => { const s = P.filter((q) => q[0] === 'cloth' && q[3] > 0.3); for (let i = 0; i < s.length; i += 2) P.push(['cloth', 'cone4', s[i][2] + 0.03, s[i][3], 0, 0.025, 0.08, 0.025, '#4a6a2a', 0, 0, -1.2]); return _wsel(P, (q) => q[0] === 'cloth' && q[3] > 0.3, (q) => { q[8] = '#3a5a2a'; return q; }); },
  'Scourge': (P, c) => { for (const a of [-0.35, 0, 0.35]) for (let i = 0; i < 6; i++) P.push(['cloth', 'cyl8', Math.sin(a) * (0.08 + i * 0.1), 0.35 + Math.cos(a) * (0.08 + i * 0.1), 0, 0.03, 0.11, 0.03, c.dleather, 0, 0, -a]); return P.filter((q) => !(q[0] === 'cloth' && q[3] > 0.9)); },
  'Serpent Coil': (P, c) => { const t = P.find((q) => q[1] === 'cone3'); if (t) { P.push(['cloth', 'fsph', t[2], t[3], 0, 0.09, 0.12, 0.07, '#4a8a5a']); P.push(['glow', 'sph', t[2] + 0.03, t[3] + 0.03, -0.03, 0.02, 0.02, 0.02, '#ffd040']); } return _wsel(P, (q) => q[0] === 'cloth' && q[3] > 0.3, (q) => { q[8] = q[8] === c.leather ? '#5a9a6a' : '#3a6a4a'; return q; }); },
  'Lion Tamer': (P, c) => { P.push(['cloth', 'cyl8', 0, 0.05, 0, 0.1, 0.36, 0.1, '#7a2a2a']); for (let i = 0; i < 5; i++) P.push(['metal', 'cyl8', 0, -0.12 + i * 0.08, 0, 0.11, 0.02, 0.11, c.gold]); return P; },
  // claws
  'Katars': (P, c) => { P = P.filter((q) => !(q[0] === 'metal' && q[3] > 0.2)); P.push(['metal', 'box', 0, 0.42, 0, 0.12, 0.5, 0.03, c.metal], ['metal', 'cone4', 0, 0.76, 0, 0.12, 0.2, 0.03, c.metal, 0, Math.PI / 4, 0]); for (const s of [-1, 1]) P.push(['metal', 'box', s * 0.11, 0.0, 0, 0.025, 0.36, 0.05, c.gold]); return P; },
  'Bone Talons': (P, c) => _wsel(P, (q) => q[0] === 'metal' && q[3] > 0.2, (q) => { q[8] = c.bone; q[0] = 'cloth'; q[11] = (q[11] || 0) * 2.2; return q; }),
  'Wyrm Claws': (P, c) => { P = _wsel(P, (q) => q[0] === 'metal' && q[3] > 0.2, (q) => { q[3] = 0.1 + (q[3] - 0.1) * 1.3; q[6] *= 1.3; return q; }); for (let i = 0; i < 4; i++) P.push(['metal', 'box', 0, -0.2 + i * 0.09, -0.09, 0.2, 0.06, 0.03, '#6a8a5a', 0.3, 0, 0]); return P; },
  'Bagh Nakh': (P, c) => { P = P.filter((q) => !(q[0] === 'metal' && q[3] > 0.2)); P.push(['metal', 'box', 0, 0.12, -0.08, 0.26, 0.04, 0.03, c.gold]); for (const x of [-0.09, -0.03, 0.03, 0.09]) P.push(['metal', 'cone4', x, 0.12, -0.15, 0.03, 0.14, 0.02, c.metal, -1.5, 0, 0]); for (const s of [-1, 1]) P.push(['metal', 'cyl8', s * 0.13, 0.12, -0.08, 0.06, 0.02, 0.06, c.gold, Math.PI / 2, 0, 0]); return P; },
  'Nightrakes': (P, c) => { P.push(['glow', 'box', 0, 0.42, 0.02, 0.24, 0.02, 0.01, '#b8a8ff']); return _wsel(P, (q) => q[0] === 'metal' && q[3] > 0.2, (q) => { q[8] = '#3a3448'; return q; }); },
  // throwing knives
  'Kunai': (P, c) => { P = _wsel(P, (q) => q[1] === 'box' && q[0] === 'metal' && q[6] > 0.1, (q) => { q[5] *= 1.4; return q; }); for (const a of [-0.38, 0, 0.38]) { const [x, y] = rotP(0, -0.13, a); P.push(['metal', 'cyl8', x, y, 0, 0.06, 0.06, 0.012, c.steel, 0, 0, a]); } return P; },
  'Shuriken Belt': (P, c) => { P = []; for (const a of [-0.5, 0, 0.5]) { const [x, y] = rotP(0, 0.22, a); for (let k = 0; k < 4; k++) P.push(['metal', 'cone4', x, y, 0, 0.05, 0.22, 0.012, c.metal, 0, 0, a + k * Math.PI / 2]); P.push(['metal', 'cyl8', x, y, 0, 0.06, 0.02, 0.06, c.steel, Math.PI / 2, 0, 0]); } P.push(['cloth', 'box', 0, 0.0, 0, 0.3, 0.06, 0.06, c.leather]); return P; },
  'Sliver Darts': (P) => _wsel(P, (q) => q[0] === 'metal' && (q[1] === 'box' || q[1] === 'cone4') && q[5] < 0.08, (q) => { q[5] *= 0.45; return q; }),
  'Fang Set': (P, c) => _wsel(P, (q) => q[0] === 'metal' && (q[1] === 'box' || q[1] === 'cone4') && q[5] < 0.08, (q) => { q[8] = c.bone; q[5] *= 1.4; q[11] += 0.25; return q; }),
  'Gutting Knives': (P, c) => { for (const a of [-0.38, 0, 0.38]) { const [x, y] = rotP(0.04, 0.34, a); P.push(['metal', 'cone4', x, y, 0, 0.05, 0.12, 0.014, c.metal, 0, 0, a - 0.8]); } return P; },
  // crossbows
  'Arbalest': (P, c) => { P.push(['metal', 'box', 0, 0.64, 0.04, 1.0, 0.07, 0.06, c.dsteel], ['metal', 'cyl8', 0, -0.36, 0.02, 0.18, 0.06, 0.18, c.steel, 0, 0, Math.PI / 2]); return P; },
  'Repeater': (P, c) => { P.push(['cloth', 'box', 0, 0.5, -0.16, 0.12, 0.42, 0.14, c.dwood], ['metal', 'box', 0, 0.3, -0.16, 0.13, 0.04, 0.15, c.gold], ['cloth', 'box', 0.08, 0.28, -0.02, 0.03, 0.3, 0.03, c.wood, 0, 0, 0.6]); return P; },
  'Hand Crossbow': (P) => _wsel(P, (q) => q[3] > 0.5 && Math.abs(q[2]) > 0.05, (q) => { q[2] *= 0.7; q[5] *= 0.75; return q; }),
  'Siege Bow': (P, c) => { for (const s of [-1, 1]) P.push(['metal', 'box', s * 0.42, 0.66, 0.05, 0.4, 0.07, 0.07, c.dsteel, 0, 0, s * -0.1]); P.push(['metal', 'cyl8', 0, 0.62, -0.08, 0.04, 0.7, 0.04, c.steel], ['metal', 'cone4', 0, 1.0, -0.08, 0.1, 0.18, 0.1, c.metal]); return P; },
  'Wyrmspitter': (P, c) => { P.push(['cloth', 'fsph', 0, 0.76, 0, 0.18, 0.14, 0.2, '#5a7a4a'], ['cloth', 'cone4', 0, 0.86, -0.06, 0.12, 0.14, 0.12, '#4a6a3a', -0.4, 0, 0], ['glow', 'sph', -0.05, 0.8, -0.08, 0.025, 0.025, 0.02, '#ffd040'], ['glow', 'sph', 0.05, 0.8, -0.08, 0.025, 0.025, 0.02, '#ffd040']); return P; },
  // hand cannons
  'Blunderbuss': (P, c) => { P.push(['metal', 'cone', 0, 0.92, 0, 0.36, 0.18, 0.36, c.gold, Math.PI, 0, 0]); return _wsel(P, (q) => q[8] === c.dsteel, (q) => { q[8] = '#a07838'; return q; }); },
  'Dragon Pistol': (P, c) => { P.push(['metal', 'fsph', 0, 0.86, 0, 0.24, 0.18, 0.28, '#8a5040'], ['metal', 'cone4', -0.08, 0.96, 0.08, 0.04, 0.14, 0.04, c.gold, 0.6, 0, 0.4], ['metal', 'cone4', 0.08, 0.96, 0.08, 0.04, 0.14, 0.04, c.gold, 0.6, 0, -0.4], ['glow', 'sph', 0, 0.92, -0.1, 0.05, 0.05, 0.04, '#ff8040']); return P; },
  'Thunder Tube': (P, c) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; P.push(['metal', 'cyl8', Math.cos(a) * 0.08, 0.45, Math.sin(a) * 0.08, 0.08, 0.76, 0.08, c.dsteel]); } return P; },
  'Brass Barker': (P) => _wsel(P, (q) => q[0] === 'metal' && q[1] !== 'box', (q) => { if (q[8] !== '#141414') q[8] = '#d8a848'; return q; }),
  'Storm Musket': (P, c) => { P = _wsel(P, (q) => q[1] === 'cyl8' && q[0] === 'metal' && q[6] > 0.5, (q) => { q[6] *= 1.6; q[3] += 0.22; return q; }); P.push(['glow', 'box', 0.08, 0.6, 0, 0.012, 0.3, 0.012, '#a8d8ff', 0, 0, 0.3]); return P; },
  // wands
  'Ashwood Wand': (P, c) => _wsel(P, (q) => q[1] === 'cone' && q[0] === 'cloth', (q) => { q[8] = '#3a2a20'; q[11] = 0.08; return q; }),
  'Bone Wand': (P, c) => _wsel(P, (q) => q[0] === 'cloth', (q) => { q[8] = c.bone; return q; }),
  'Crystal Rod': (P, c) => { P = P.filter((q) => !(q[1] === 'ico')); P.push(['glow', 'cone4', 0, 0.74, 0, 0.09, 0.3, 0.09, c.gem], ['glow', 'cone4', 0.05, 0.66, 0, 0.05, 0.16, 0.05, c.gem, 0, 0, -0.4]); return P; },
  'Wand of Whispers': (P, c) => { for (let i = 0; i < 4; i++) P.push(['glow', 'sph', Math.cos(i * 1.6) * 0.12, 0.6 + i * 0.05, Math.sin(i * 1.6) * 0.12, 0.025, 0.025, 0.025, '#d8c8ff']); return P; },
  'Starwand': (P, c) => { P = P.filter((q) => !(q[1] === 'ico')); for (let k = 0; k < 5; k++) P.push(['glow', 'cone4', 0, 0.7, 0, 0.06, 0.22, 0.03, '#fff0a0', 0, 0, (k / 5) * TAU]); return P; },
  // tomes
  'Grimoire': (P, c) => { for (const s of [-1, 1]) P.push(['metal', 'cone4', 0.2, 0.27 + s * 0.18, -0.06, 0.04, 0.08, 0.04, c.steel, -Math.PI / 2, 0, 0]); P.push(['metal', 'box', 0.24, 0.27, 0, 0.03, 0.4, 0.04, c.steel]); return P; },
  'Codex': (P) => _wsel(P, (q) => q[0] === 'cloth' && q[1] === 'box' && q[5] > 0.3, (q) => { q[7] *= 1.6; return q; }),
  'Book of Ash': (P, c) => { for (let i = 0; i < 3; i++) P.push(['glow', 'cone', -0.1 + i * 0.1, 0.58, 0, 0.05, 0.12, 0.05, '#ff8040']); return P; },
  'Hymnal': (P, c) => { P.push(['metal', 'box', 0, 0.27, -0.066, 0.04, 0.26, 0.006, c.gold], ['metal', 'box', 0, 0.32, -0.066, 0.16, 0.04, 0.006, c.gold]); return P; },
  'Necronomicon': (P, c) => { P.push(['cloth', 'sph', 0, 0.27, -0.07, 0.14, 0.16, 0.05, '#c8b898'], ['glow', 'sph', -0.03, 0.29, -0.09, 0.02, 0.02, 0.01, '#a0ff80'], ['glow', 'sph', 0.03, 0.29, -0.09, 0.02, 0.02, 0.01, '#a0ff80']); return P.filter((q) => !(q[0] === 'glow')); },
  // skulls
  'Lich Skull': (P, c) => { for (let i = 0; i < 5; i++) P.push(['metal', 'cone4', -0.12 + i * 0.06, 0.66, -0.02, 0.04, 0.14, 0.04, c.gold]); return P; },
  'Horned Skull': (P, c) => { for (const s of [-1, 1]) curveAdd({ add: (sl, g, x, y, z, sx, sy, sz, col, rx, ry, rz) => { P.push([sl, Object.keys(GEO).find((k) => GEO[k] === g) || 'limb', x, y, z, sx, sy, sz, col, rx, ry, rz]); return this; } }, 'cloth', [[s * 0.12, 0.54, 0], [s * 0.28, 0.62, 0.04], [s * 0.34, 0.78, 0.0], [s * 0.28, 0.9, -0.06]], 0.05, 0.015, '#4a3a30'); return P; },
  'Gilded Skull': (P) => _wsel(P, (q) => q[8] === '#ddd2b6', (q) => { q[8] = '#e0b850'; q[0] = 'metal'; return q; }),
  'Wyrm Skull': (P, c) => { P.push(['cloth', 'box', 0, 0.36, -0.18, 0.16, 0.1, 0.2, c.bone], ['cloth', 'box', 0, 0.3, -0.18, 0.14, 0.04, 0.2, shade(c.bone, 0.85)]); for (let i = 0; i < 4; i++) P.push(['cloth', 'cone3', -0.05 + i * 0.033, 0.32, -0.26, 0.015, 0.04, 0.012, '#f2ecdc', Math.PI, 0, 0]); return P; },
  'Weeping Skull': (P, c) => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.push(['glow', 'sph', s * 0.068, 0.38 - i * 0.06, -0.15, 0.02, 0.035, 0.02, '#8ad8ff']); return P; },
  // orbs
  'Seer’s Globe': (P, c) => { P.push(['metal', 'cyl8', 0, 0.38, 0, 0.32, 0.32, 0.02, c.gold, Math.PI / 2, 0, 0], ['metal', 'cyl8', 0, 0.38, 0, 0.32, 0.32, 0.02, c.gold, Math.PI / 2, Math.PI / 2, 0]); return P; },
  'Storm Sphere': (P, c) => { for (let i = 0; i < 6; i++) P.push(['glow', 'box', Math.cos(i) * 0.1, 0.38 + Math.sin(i * 2) * 0.08, Math.sin(i) * 0.1, 0.012, 0.12, 0.012, '#c8e8ff', 0, 0, i]); return P; },
  'Void Pearl': (P, c) => _wsel(P, (q) => q[0] === 'glow', (q) => { q[8] = '#4a2a7a'; return q; }),
  'Sunstone': (P, c) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; P.push(['metal', 'cone4', Math.cos(a) * 0.2, 0.38 + Math.sin(a) * 0.2, 0, 0.04, 0.1, 0.03, c.gold, 0, 0, a - Math.PI / 2]); } return P; },
  'Frost Eye': (P, c) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; P.push(['glow', 'cone4', Math.cos(a) * 0.12, 0.5, Math.sin(a) * 0.12, 0.04, 0.16, 0.04, '#c8f0ff', Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); } return P; },
  // gauntlets
  'Runefists': (P, c) => { for (let i = 0; i < 4; i++) P.push(['glow', 'box', -0.075 + i * 0.05, 0.3, -0.045, 0.02, 0.04, 0.005, c.gem]); return P; },
  'Ember Grips': (P, c) => { for (let i = 0; i < 4; i++) P.push(['glow', 'cone', -0.075 + i * 0.05, 0.45, -0.05, 0.03, 0.08, 0.03, '#ff8a40']); return P; },
  'Stormhands': (P, c) => { for (let i = 0; i < 3; i++) P.push(['glow', 'box', 0.12, -0.1 + i * 0.12, 0, 0.012, 0.12, 0.012, '#c8e8ff', 0, 0, (i % 2 ? 1 : -1) * 0.5]); return P; },
  'Gravel Fists': (P, c) => { for (let i = 0; i < 6; i++) P.push(['metal', 'dod', -0.1 + (i % 3) * 0.1, 0.18 + Math.floor(i / 3) * 0.12, 0.04, 0.09, 0.08, 0.09, '#7a7064']); return P; },
  'Gilded Palms': (P, c) => _wsel(P, (q) => q[0] === 'metal', (q) => { q[8] = q[8] === c.gold ? '#f0e0a0' : '#d8b048'; return q; }),
  // totems
  'Thunderbird Pole': (P, c) => { for (const s of [-1, 1]) P.push(['cloth', 'box', s * 0.36, 1.6, 0, 0.5, 0.1, 0.03, '#2a6a8a', 0, 0, s * 0.45]); P.push(['cloth', 'cone4', 0, 1.6, -0.14, 0.08, 0.2, 0.06, '#e8c040', -Math.PI / 2, 0, 0]); return P; },
  'Ancestor Post': (P, c) => { for (let i = 0; i < 3; i++) P.push(['cloth', 'box', 0, 0.36 + i * 0.2, 0, 0.2, 0.16, 0.2, i % 2 ? '#7a5a3a' : '#5a3a2a'], ['cloth', 'box', 0, 0.38 + i * 0.2, -0.105, 0.12, 0.03, 0.01, '#e8e0d0']); return P; },
  'Bear Totem': (P, c) => { P.push(['fur', 'fsph', 0, 1.62, 0, 0.3, 0.26, 0.28, '#5a3a24'], ['fur', 'fsph', 0, 1.58, -0.14, 0.14, 0.1, 0.12, '#4a2e1c']); for (const s of [-1, 1]) P.push(['fur', 'fsph', s * 0.12, 1.76, 0, 0.08, 0.08, 0.05, '#5a3a24']); return P; },
  'Raven Totem': (P, c) => _wsel(P, (q) => q[1] === 'box' && q[3] > 1.4 && Math.abs(q[2]) > 0.2, (q) => { q[8] = '#1e1e26'; q[5] *= 1.2; return q; }),
  'Salmon Totem': (P, c) => { P.push(['cloth', 'fsph', 0, 1.82, 0, 0.12, 0.3, 0.1, '#c86a5a', 0, 0, 0.3], ['cloth', 'cone4', -0.06, 1.98, 0, 0.12, 0.1, 0.03, '#a84a3a', 0, 0, 0.3]); return P; },
  // lutes
  'Lyre': (P, c) => { P = P.filter((q) => !(q[3] > 0.6)); for (const s of [-1, 1]) curveAdd({ add: (sl, g, x, y, z, sx, sy, sz, col, rx, ry, rz) => { P.push([sl, 'limb', x, y, z, sx, sy, sz, col, rx, ry, rz]); } }, 'cloth', [[s * 0.12, 0.5, 0], [s * 0.2, 0.7, 0], [s * 0.16, 0.9, 0], [s * 0.22, 1.02, 0]], 0.035, 0.025, c.wood); P.push(['cloth', 'box', 0, 1.0, 0, 0.46, 0.04, 0.04, c.dwood]); for (let i = 0; i < 5; i++) P.push(['metal', 'box', -0.08 + i * 0.04, 0.78, -0.02, 0.005, 0.44, 0.005, '#efe6cc']); return P; },
  'Warharp': (P, c) => { P.push(['metal', 'box', 0.24, 0.6, 0, 0.04, 0.8, 0.05, c.gold], ['metal', 'cone4', 0.24, 1.04, 0, 0.06, 0.16, 0.06, c.steel]); return P; },
  'Mandolin': (P) => _wsel(P, (q) => q[1] === 'sph2' || (q[3] > 0.6 && q[3] < 1.2 && q[1] === 'box'), (q) => { if (q[1] === 'sph2') { q[5] *= 0.8; q[6] *= 0.8; q[3] += 0.04; } else { q[6] *= 0.8; q[3] -= 0.04; } return q; }),
  'Skald’s Lute': (P, c) => { P.push(['cloth', 'box', 0, 1.24, 0, 0.12, 0.12, 0.08, '#6a4a30'], ['metal', 'cone4', -0.05, 1.32, 0, 0.03, 0.1, 0.03, c.bone, 0, 0, 0.4], ['metal', 'cone4', 0.05, 1.32, 0, 0.03, 0.1, 0.03, c.bone, 0, 0, -0.4]); return P; },
  'Siren’s Cithara': (P, c) => { for (let i = 0; i < 6; i++) P.push(['metal', 'sph', Math.cos(i) * 0.2, 0.34 + Math.sin(i) * 0.24, -0.02, 0.04, 0.04, 0.02, '#e8f0f8']); return P; },
};
for (const k of Object.keys(WMODEL)) { const mk = WMODEL[k]; WMODEL[k] = function (c) { let P = mk(c); const f = _wsVar && WSTYLE[_wsVar]; if (f) { try { P = f(P.map((q) => q.slice()), c) || P; } catch (e) { } } return P; }; }
{ const wm = weaponMesh; weaponMesh = function (type, mats, glow, vr) { _wsVar = vr && vr[0]; try { return wm(type, mats, glow, vr); } finally { _wsVar = null; } }; }
