// ---------- smoother bodies: rounder primitives, smooth-shaded lofts, blended flesh and soft creases ----------
// geometry detail is fixed when the game loads: 0 = Low, 1 = Medium, 2 = High
const SMQ = (() => { try { return typeof loadGfx === 'function' ? loadGfx() : 1; } catch (e) { return 1; } })();
const SM = { ringSub: SMQ >= 1 ? 1 : 0, nMul: SMQ >= 2 ? 2 : SMQ === 1 ? 1.5 : 1, blobRes: SMQ >= 2 ? 30 : 22, blob: SMQ >= 1, ao: SMQ >= 1 && !(typeof process !== "undefined" && process.env && process.env.NOAO) };
// weld positions and average face normals within a crease angle: organic parts shade smoothly, hard edges stay crisp
function smoothNormals(P, creaseDeg) {
  const n = P.length / 3, FN = new Float32Array(n), N = new Float32Array(P.length), cosC = Math.cos(((creaseDeg || 55) * Math.PI) / 180);
  const fn = new Float32Array(P.length / 3); // one normal per triangle, stored per vertex block
  const tri = P.length / 9, TN = new Float32Array(tri * 3), TA = new Float32Array(tri);
  for (let t = 0; t < tri; t++) {
    const i = t * 9, ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1e-9;
    TA[t] = l; TN[t * 3] = nx / l; TN[t * 3 + 1] = ny / l; TN[t * 3 + 2] = nz / l;
  }
  const map = new Map(), q = (v) => Math.round(v * 2000);
  for (let v = 0; v < n; v++) { const k = q(P[v * 3]) + ',' + q(P[v * 3 + 1]) + ',' + q(P[v * 3 + 2]); let a = map.get(k); if (!a) map.set(k, (a = [])); a.push(v); }
  for (const vs of map.values()) for (const v of vs) {
    const t = (v / 3) | 0, mx = TN[t * 3], my = TN[t * 3 + 1], mz = TN[t * 3 + 2]; let sx = 0, sy = 0, sz = 0;
    for (const w of vs) { const u = (w / 3) | 0, ux = TN[u * 3], uy = TN[u * 3 + 1], uz = TN[u * 3 + 2]; if (ux * mx + uy * my + uz * mz >= cosC) { const a = Math.min(TA[u], 1e3); sx += ux * a; sy += uy * a; sz += uz * a; } }
    const l = Math.hypot(sx, sy, sz) || 1; N[v * 3] = sx / l; N[v * 3 + 1] = sy / l; N[v * 3 + 2] = sz / l;
  }
  return N;
}
// lofts get more rings (eased between the authored ones) and more sides, and they remember they are organic
{
  const lt = loftTris;
  const cat = (a, b, c, d, t) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  loftTris = function (rings, N, p) {
    let R = rings;
    if (SM.ringSub && rings.length >= 3) {
      R = [];
      const keys = ['y', 'w', 'd', 'zo', 'f', 'b'], get = (i, k) => { const r = rings[Math.max(0, Math.min(rings.length - 1, i))]; return r[k] === undefined ? (k === 'f' || k === 'b' ? 1 : 0) : r[k]; };
      for (let i = 0; i < rings.length; i++) {
        R.push(rings[i]);
        if (i + 1 < rings.length) for (let s = 1; s <= SM.ringSub; s++) { const t = s / (SM.ringSub + 1), o = {}; for (const k of keys) { o[k] = cat(get(i - 1, k), get(i, k), get(i + 1, k), get(i + 2, k), t); } o.w = Math.max(0.001, o.w); o.d = Math.max(0.001, o.d); R.push(o); }
      }
    }
    const T = lt(R, Math.max(3, Math.round((N || 8) * SM.nMul)), p);
    T._smooth = true; return T;
  };
  const fg = flatGeo;
  flatGeo = function (P) {
    const g = fg(P);
    if (P && P._smooth) try { g.setAttribute('normal', new THREE.BufferAttribute(smoothNormals(P, 58), 3)); } catch (e) {}
    return g;
  };
  // round heads and bulbs: a finer sphere with smooth shading
  icoFlat = function (detail) {
    let g = new THREE.IcosahedronGeometry(0.5, detail + (SMQ >= 1 ? 1 : 0)); if (g.index && g.toNonIndexed) g = g.toNonIndexed();
    const P = Array.from(g.attributes.position.array); P._smooth = true; return flatGeo(P);
  };
  const ig = initGeo;
  initGeo = function () {
    ig();
    if (SMQ >= 1) {
      const hi = SMQ >= 2;
      GEO.sph = new THREE.SphereGeometry(0.5, hi ? 14 : 11, hi ? 10 : 8);
      GEO.sph2 = new THREE.SphereGeometry(0.5, hi ? 22 : 16, hi ? 15 : 11);
      GEO.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, hi ? 10 : 8);
      GEO.cyl8 = new THREE.CylinderGeometry(0.5, 0.5, 1, hi ? 16 : 12);
      GEO.cone = new THREE.ConeGeometry(0.5, 1, hi ? 12 : 10);
      GEO.disc = new THREE.CircleGeometry(1, hi ? 32 : 24);
    }
  };
}

// ---------- blended flesh: overlapping round parts of one body melt into a single surface ----------
// each round part is an ellipsoid; the body is their smooth union, polygonised with surface nets
const BLOB_SLOTS = { fur: 1, skin: 1, hide: 1, chitin: 1, flesh: 1 };
const BLOB_CACHE = new Map();
function ellOf(it) {
  const e = it.m && it.m.elements; if (!e || e.length < 16) return null;
  const cx = [e[0], e[1], e[2]], cy = [e[4], e[5], e[6]], cz = [e[8], e[9], e[10]];
  const sx = Math.hypot(...cx) || 1e-6, sy = Math.hypot(...cy) || 1e-6, sz = Math.hypot(...cz) || 1e-6;
  const R = [cx[0] / sx, cx[1] / sx, cx[2] / sx, cy[0] / sy, cy[1] / sy, cy[2] / sy, cz[0] / sz, cz[1] / sz, cz[2] / sz];
  const r = [sx * 0.5, sy * 0.5, sz * 0.5], rs = r.slice().sort((a, b) => a - b);
  return { c: [e[12], e[13], e[14]], R, r, rmin: rs[0], rmid: rs[1], rmax: rs[2] };
}
function ellD(E, x, y, z) { // approximate distance to an ellipsoid surface
  const px = x - E.c[0], py = y - E.c[1], pz = z - E.c[2], R = E.R;
  const qx = (px * R[0] + py * R[1] + pz * R[2]) / E.r[0], qy = (px * R[3] + py * R[4] + pz * R[5]) / E.r[1], qz = (px * R[6] + py * R[7] + pz * R[8]) / E.r[2];
  const k0 = Math.hypot(qx, qy, qz), k1 = Math.hypot(qx / E.r[0], qy / E.r[1], qz / E.r[2]);
  return k1 < 1e-7 ? -E.rmin : (k0 * (k0 - 1)) / k1;
}
function blobGeo(prims) {
  const key = prims.map((p) => p.E.c.concat(p.E.R, p.E.r).map((v) => v.toFixed(3)).join(',') + p.col.map((v) => v.toFixed(2)).join(',')).join('|') + SM.blobRes;
  const hit = BLOB_CACHE.get(key); if (hit) return hit;
  const ks = prims.map((p) => Math.min(0.45 * p.E.rmin, 0.3 * p.E.rmid));
  const f = (x, y, z) => { let d = 1e9; for (let i = 0; i < prims.length; i++) { const di = ellD(prims[i].E, x, y, z); if (d > 1e8) { d = di; continue; } const k = ks[i], h = Math.max(k - Math.abs(d - di), 0) / k; d = Math.min(d, di) - h * h * k * 0.25; } return d; };
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of prims) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p.E.c[a] - p.E.rmax - 0.05); hi[a] = Math.max(hi[a], p.E.c[a] + p.E.rmax + 0.05); }
  const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), cs = ext / SM.blobRes;
  const nx = Math.ceil((hi[0] - lo[0]) / cs) + 1, ny = Math.ceil((hi[1] - lo[1]) / cs) + 1, nz = Math.ceil((hi[2] - lo[2]) / cs) + 1;
  const V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * cs, lo[1] + j * cs, lo[2] + k * cs);
  // one vertex per cell the surface passes through, at the mean of its edge crossings
  const CV = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cid = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k), VP = [];
  const E12 = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (const e of E12) { const a = V[id(i + e[0], j + e[1], k + e[2])], b = V[id(i + e[3], j + e[4], k + e[5])]; if ((a < 0) === (b < 0)) continue; const t = a / (a - b); sx += e[0] + (e[3] - e[0]) * t; sy += e[1] + (e[4] - e[1]) * t; sz += e[2] + (e[5] - e[2]) * t; c++; }
    if (!c) continue; CV[cid(i, j, k)] = VP.length / 3; VP.push(lo[0] + (i + sx / c) * cs, lo[1] + (j + sy / c) * cs, lo[2] + (k + sz / c) * cs);
  }
  // a quad around every grid edge the surface crosses
  const T = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = V[id(i, j, k)], b = V[id(i + 1, j, k)]; if ((a < 0) === (b < 0)) continue; quad(CV[cid(i, j - 1, k - 1)], CV[cid(i, j, k - 1)], CV[cid(i, j, k)], CV[cid(i, j - 1, k)], a < 0); }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[id(i, j, k)], b = V[id(i, j + 1, k)]; if ((a < 0) === (b < 0)) continue; quad(CV[cid(i - 1, j, k - 1)], CV[cid(i - 1, j, k)], CV[cid(i, j, k)], CV[cid(i, j, k - 1)], a < 0); }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[id(i, j, k)], b = V[id(i, j, k + 1)]; if ((a < 0) === (b < 0)) continue; quad(CV[cid(i - 1, j - 1, k)], CV[cid(i, j - 1, k)], CV[cid(i, j, k)], CV[cid(i - 1, j, k)], a < 0); }
  // smooth normals from the field, colour blended from the nearest parts, soft occlusion in the creases
  const nv = VP.length / 3, VN = new Float32Array(nv * 3), VC = new Float32Array(nv * 3), h = cs * 0.5;
  for (let v = 0; v < nv; v++) {
    const x = VP[v * 3], y = VP[v * 3 + 1], z = VP[v * 3 + 2];
    let gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h); const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    VN[v * 3] = gx; VN[v * 3 + 1] = gy; VN[v * 3 + 2] = gz;
    let wr = 0, wg = 0, wb = 0, ws = 0; for (const p of prims) { const d = Math.max(0, ellD(p.E, x, y, z)), w = 1 / Math.pow(d / p.E.rmin + 0.04, 3); wr += p.col[0] * w; wg += p.col[1] * w; wb += p.col[2] * w; ws += w; }
    let occ = 0; for (let s = 1; s <= 3; s++) { const st = s * cs * 1.3; occ += Math.max(0, st - f(x + gx * st, y + gy * st, z + gz * st)) / st / (s * 1.6); }
    const ao = 1 - Math.min(0.5, occ * 0.55);
    VC[v * 3] = (wr / ws) * ao; VC[v * 3 + 1] = (wg / ws) * ao; VC[v * 3 + 2] = (wb / ws) * ao;
  }
  const P = new Float32Array(T.length * 3), N = new Float32Array(T.length * 3), C = new Float32Array(T.length * 3), UV = new Float32Array(T.length * 2);
  for (let t = 0; t < T.length; t++) { const v = T[t]; for (let a = 0; a < 3; a++) { P[t * 3 + a] = VP[v * 3 + a]; N[t * 3 + a] = VN[v * 3 + a]; C[t * 3 + a] = VC[v * 3 + a]; } UV[t * 2] = VP[v * 3] + VP[v * 3 + 2] * 0.5 + 0.5; UV[t * 2 + 1] = VP[v * 3 + 1] + 0.5; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  if (BLOB_CACHE.size > 500) BLOB_CACHE.clear();
  BLOB_CACHE.set(key, g);
  return g;
}
const IDENT = () => new THREE.Matrix4();
function isRound(geo) { return geo && (geo === GEO.sph || geo === GEO.sph2 || geo === GEO.fsph || geo === GEO.fsph2 || geo === GEO.fhead); }
// called by Parts.into before merging: melts round organic parts together and prepares crease shading
function partsPrep(by) {
  if (SM.blob) for (const slot in by) {
    if (!BLOB_SLOTS[slot]) continue;
    const items = by[slot], round = [];
    for (const it of items) if (isRound(it.geo) && it.c) { const E = ellOf(it); if (E && E.rmin > 0.035) round.push({ it, E }); }
    if (round.length < 2) continue;
    // only parts that touch another part are worth melting
    const touch = round.filter((a) => round.some((b) => b !== a && Math.hypot(a.E.c[0] - b.E.c[0], a.E.c[1] - b.E.c[1], a.E.c[2] - b.E.c[2]) < (a.E.rmax + b.E.rmax) * 1.02));
    if (touch.length < 2) continue;
    let lo = 1e9, hi = -1e9, rmin = 1e9; for (const p of touch) { for (let a = 0; a < 3; a++) { lo = Math.min(lo, p.E.c[a] - p.E.rmax); hi = Math.max(hi, p.E.c[a] + p.E.rmax); } rmin = Math.min(rmin, p.E.rmin); }
    const cell = (hi - lo) / SM.blobRes, keep = touch.filter((p) => p.E.rmin >= cell * 1.3);
    if (keep.length < 2) continue;
    let g = null; try { g = blobGeo(keep.map((p) => ({ E: p.E, col: p.it.c }))); } catch (e) { g = null; }
    if (!g || !g.attributes.position.count) continue;
    const gone = new Set(keep.map((p) => p.it));
    by[slot] = items.filter((it) => !gone.has(it)).concat([{ geo: g, m: IDENT(), c: null, blob: true }]);
  }
  if (SM.ao) {
    const occ = [];
    for (const slot in by) for (const it of by[slot]) { if (it.blob || !it.m) continue; const E = ellOf(it); if (E && E.rmid > 0.07 && E.rmin > 0.03) occ.push({ it, E }); }
    by._occ = occ.length > 1 && occ.length < 220 ? occ : null;
  }
}
// soft darkening where one part presses into another
function creaseShade(g, it, occ, C, o) {
  const P = g.attributes.position.array, Nn = g.attributes.normal.array, k = g.attributes.position.count;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let v = 0; v < k; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, cr = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
  const near = occ.filter((O) => O.it !== it && Math.hypot(O.E.c[0] - cx, O.E.c[1] - cy, O.E.c[2] - cz) < cr + O.E.rmax * 1.7);
  if (!near.length) return;
  for (let v = 0; v < k; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let s = 0;
    for (const O of near) { const E = O.E, dx = E.c[0] - x, dy = E.c[1] - y, dz = E.c[2] - z, dl = Math.hypot(dx, dy, dz);
      if (dl > E.rmax * 1.7) continue;
      const d = ellD(E, x, y, z), reach = E.rmin * 0.9 + 0.04;
      if (d < 0) { s += 0.5; continue; }
      if (d > reach) continue;
      const face = Math.max(0, (Nn[v * 3] * dx + Nn[v * 3 + 1] * dy + Nn[v * 3 + 2] * dz) / (dl || 1));
      s += (1 - d / reach) * (0.25 + 0.75 * face) * 0.6;
    }
    if (s > 0) { const m = 1 - Math.min(0.42, s * 0.42), i = (o + v) * 3; C[i] *= m; C[i + 1] *= m; C[i + 2] *= m; }
  }
}
// mergeItems learns two tricks: geometry that brings its own colours, and crease shading
mergeItems = function (items, occ) {
  const parts = [];
  let n = 0;
  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    if (it.m) g.applyMatrix4(it.m);
    n += g.attributes.position.count;
    parts.push({ g, c: it.c, it });
  }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), UV = new Float32Array(n * 2);
  let o = 0;
  for (const { g, c, it } of parts) {
    const k = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3);
    N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) UV.set(g.attributes.uv.array.subarray ? g.attributes.uv.array.subarray(0, k * 2) : g.attributes.uv.array, o * 2);
    if (!c && g.attributes.color) C.set(g.attributes.color.array, o * 3);
    else { const cc = c || [1, 1, 1]; for (let i = 0; i < k; i++) { C[(o + i) * 3] = cc[0]; C[(o + i) * 3 + 1] = cc[1]; C[(o + i) * 3 + 2] = cc[2]; } }
    if (occ && !it.blob) try { creaseShade(g, it, occ, C, o); } catch (e) {}
    o += k;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  return geo;
};
// identical bodies (a pack of the same creature) share one merged mesh instead of rebuilding it
const MERGE_CACHE = new Map(); let _gid = 1;
function mergeCached(items, occ) {
  let h = 2166136261 >>> 0;
  const mix = (v) => { h = Math.imul(h ^ (v | 0), 16777619) >>> 0; };
  for (const it of items) {
    const g = it.geo; if (!g._mid) g._mid = _gid++; mix(g._mid);
    if (it.m) { const e = it.m.elements; if (!e) return mergeItems(items, occ); for (let i = 0; i < 16; i++) if (i !== 3 && i !== 7 && i !== 11 && i !== 15) mix(Math.round(e[i] * 4096)); }
    if (it.c) { mix(it.c[0] * 1024); mix(it.c[1] * 1024); mix(it.c[2] * 1024); }
  }
  if (occ) for (const O of occ) { mix(O.E.c[0] * 4096); mix(O.E.c[1] * 4096); mix(O.E.c[2] * 4096); mix(O.E.rmax * 4096); }
  const key = h + ':' + items.length + ':' + (occ ? occ.length : 0);
  const hit = MERGE_CACHE.get(key); if (hit) return hit;
  const g = mergeItems(items, occ);
  if (MERGE_CACHE.size > 900) MERGE_CACHE.clear();
  MERGE_CACHE.set(key, g); return g;
}
