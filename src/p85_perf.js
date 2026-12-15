// ---------- performance: the world streams in over several frames, caches stay bounded, far bodies are not drawn ----------
// Everything here wraps existing functions; nothing changes saves or gameplay. PF.on = false turns the streaming off.
const PF = {
  on: true,
  budget: [4, 5, 6], rush: 8, dark: 30, maxSteps: 24,     // ms of world building per frame (Low/Medium/High); more while holes would show
  npcCull: [60, 110, 0], packCull: [85, 130, 0],  // metres; 0 = just past the fog
  lowR: 100, lowFog: 108,                         // Low: build the land only this far out, and fog it
  mcBytes: [40e6, 72e6, 120e6], labelMax: 160,
  jobs: [], cur: null, packQ: [], townQ: [], fills: [], walkQ: [], npcQ: [], epoch: 1,
  frame: 0, pumped: -1, fullFrame: -1, hold: false, holdT: 0, cullT: 0,
  st: { steps: 0, chunkJobs: 0, syncChunks: 0, townJobs: 0, fills: 0, packs: 0, maxStep: 0, disposedGeo: 0, disposedTex: 0, culled: 0 },
};
const pfNow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const pfQ = () => (G.gfx === undefined ? 1 : G.gfx);
function pfHash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return (h >>> 0).toString(16); }
const pfFaded = () => { try { const f = $('fade'); return !!(f && f.style && String(f.style.opacity) === '1'); } catch (e) { return false; } };

// ===== 1. cheaper maths in the body builders (same results, no Math.hypot in hot loops) =====
ellOf = function (it) {
  const e = it.m && it.m.elements; if (!e || e.length < 16) return null;
  const sx = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) || 1e-6, sy = Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]) || 1e-6, sz = Math.sqrt(e[8] * e[8] + e[9] * e[9] + e[10] * e[10]) || 1e-6;
  const R = [e[0] / sx, e[1] / sx, e[2] / sx, e[4] / sy, e[5] / sy, e[6] / sy, e[8] / sz, e[9] / sz, e[10] / sz];
  const r = [sx * 0.5, sy * 0.5, sz * 0.5], rs = r.slice().sort((a, b) => a - b);
  return { c: [e[12], e[13], e[14]], R, r, rmin: rs[0], rmid: rs[1], rmax: rs[2] };
};
ellD = function (E, x, y, z) {
  const c = E.c, R = E.r, M = E.R, px = x - c[0], py = y - c[1], pz = z - c[2];
  const qx = (px * M[0] + py * M[1] + pz * M[2]) / R[0], qy = (px * M[3] + py * M[4] + pz * M[5]) / R[1], qz = (px * M[6] + py * M[7] + pz * M[8]) / R[2];
  const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz), ax = qx / R[0], ay = qy / R[1], az = qz / R[2], k1 = Math.sqrt(ax * ax + ay * ay + az * az);
  return k1 < 1e-7 ? -E.rmin : (k0 * (k0 - 1)) / k1;
};
creaseShade = function (g, it, occ, C, o) {
  const P = g.attributes.position.array, Nn = g.attributes.normal.array, k = g.attributes.position.count;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let v = 0; v < k; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, ex = x1 - x0, ey = y1 - y0, ez = z1 - z0, cr = Math.sqrt(ex * ex + ey * ey + ez * ez) / 2;
  const near = [];
  for (let i = 0; i < occ.length; i++) { const O = occ[i]; if (O.it === it) continue; const dx = O.E.c[0] - cx, dy = O.E.c[1] - cy, dz = O.E.c[2] - cz, lim = cr + O.E.rmax * 1.7; if (dx * dx + dy * dy + dz * dz < lim * lim) near.push(O.E); }
  if (!near.length) return;
  const nn = near.length;
  for (let v = 0; v < k; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let s = 0;
    for (let i = 0; i < nn; i++) {
      const E = near[i], dx = E.c[0] - x, dy = E.c[1] - y, dz = E.c[2] - z, d2 = dx * dx + dy * dy + dz * dz, rr = E.rmax * 1.7;
      if (d2 > rr * rr) continue;
      const d = ellD(E, x, y, z), reach = E.rmin * 0.9 + 0.04;
      if (d < 0) { s += 0.5; continue; }
      if (d > reach) continue;
      const dl = Math.sqrt(d2), face = Math.max(0, (Nn[v * 3] * dx + Nn[v * 3 + 1] * dy + Nn[v * 3 + 2] * dz) / (dl || 1));
      s += (1 - d / reach) * (0.25 + 0.75 * face) * 0.6;
    }
    if (s > 0) { const m = 1 - Math.min(0.42, s * 0.42), i = (o + v) * 3; C[i] *= m; C[i + 1] *= m; C[i + 2] *= m; }
  }
};
// placement matrices: reuse the scratch rotation/position objects (a new Matrix4 is still returned)
{
  let _e = null, _qq = null, _p = null, _s = null;
  mat = function (x, y, z, sx, sy, sz, rx, ry, rz) {
    if (!_e) { _e = new THREE.Euler(); _qq = new THREE.Quaternion(); _p = new THREE.Vector3(); _s = new THREE.Vector3(); }
    _e.set(rx || 0, ry || 0, rz || 0); _qq.setFromEuler(_e);
    return new THREE.Matrix4().compose(_p.set(x, y, z), _qq, _s.set(sx, sy, sz));
  };
}

// ===== 2. bounded caches, and geometry that is dropped gets freed =====
const PF_STATIC = new Set();
function pfStaticScan() {
  const add = (o) => { if (!o) return; for (const k in o) { const g = o[k]; if (g && g.attributes) PF_STATIC.add(g); else if (g && typeof g === 'object' && !g.isObject3D) for (const k2 in g) { const g2 = g[k2]; if (g2 && g2.attributes) PF_STATIC.add(g2); } } };
  try { add(GEO); } catch (e) {} try { add(XG); } catch (e) {} try { add(CRG); } catch (e) {} try { add(WSG); } catch (e) {} try { add(FACE_GEO); } catch (e) {} try { add(SKYG); } catch (e) {}
  try { if (G.water) PF_STATIC.add(G.water.geometry); if (G.sky) PF_STATIC.add(G.sky.geometry); } catch (e) {}
}
function pfStaticSig() { let n = 0; for (const o of [typeof GEO === 'object' ? GEO : null, typeof XG === 'object' ? XG : null, typeof CRG === 'object' ? CRG : null, typeof WSG === 'object' ? WSG : null, typeof FACE_GEO === 'object' ? FACE_GEO : null, typeof SKYG === 'object' ? SKYG : null]) if (o) n = n * 31 + Object.keys(o).length; return n; }
function pfStaticRefresh() { const s = pfStaticSig(); if (s !== pfStaticRefresh._s) { pfStaticRefresh._s = s; pfStaticScan(); } }
function pfShared(g) { return !g || !!(g._mc || g._bc || g._pfKeep || PF_STATIC.has(g)); }
// free what a removed object owned: its own geometry and its label materials; shared geometry and materials stay
function pfDispose(root) {
  if (!root || !root.traverse) return;
  pfStaticRefresh();
  try {
    root.traverse((o) => {
      if (o.geometry && o.geometry.dispose && !pfShared(o.geometry)) { o.geometry.dispose(); PF.st.disposedGeo++; }
      if ((o.isSprite || (o.material && o.material.isSpriteMaterial)) && o.material && o.material.dispose) o.material.dispose();
    });
  } catch (e) {}
}
// the old helper built an array of every shared geometry for every object it visited, and freed cached bodies too
disposeGroup = function (grp) {
  if (!grp || !grp.traverse) return;
  pfStaticRefresh();
  grp.traverse((o) => {
    if (o.geometry && o.geometry.dispose && !pfShared(o.geometry)) o.geometry.dispose();
    if (o.material && o.material.dispose && o.material !== terrainMat && o.material !== propMat && o.material !== rockMat && o.material !== grassMat && !(o.material.userData && o.material.userData.keep)) o.material.dispose();
  });
};
const pfGeoBytes = (g) => { let b = 0; try { for (const k in g.attributes) b += g.attributes[k].array.byteLength || 0; } catch (e) {} return b; };
// merged bodies: least-recently-used, bounded by bytes (it was 900 entries, cleared all at once)
let PF_MCB = 0;
// geometry that left a cache may still be on screen; every few seconds the ones nothing draws any more are freed
const PF_ORPH = new Set();
function pfSweep(dt) {
  PF.sweepT = (PF.sweepT || 0) - dt; if (PF.sweepT > 0 || !PF_ORPH.size || !G.scene) return; PF.sweepT = 6;
  const live = new Set(); G.scene.traverse((o) => { if (o.geometry) live.add(o.geometry); });
  for (const g of PF_ORPH) { if (g._mc || g._bc || g._pend) { PF_ORPH.delete(g); continue; } if (live.has(g)) continue; PF_ORPH.delete(g); try { g.dispose(); PF.st.disposedGeo++; } catch (e) {} }
}
function pfMcTouch(key, g) { MERGE_CACHE.delete(key); MERGE_CACHE.set(key, g); }
function pfMcPut(key, g) {
  const old = MERGE_CACHE.get(key); if (old) { old._mc = 0; PF_MCB -= old._mcb || 0; MERGE_CACHE.delete(key); }
  g._mc = 1; g._mcb = pfGeoBytes(g); g._mck = key; PF_MCB += g._mcb; MERGE_CACHE.set(key, g);
  const cap = PF.mcBytes[pfQ()] || PF.mcBytes[1];
  while ((PF_MCB > cap || MERGE_CACHE.size > 1600) && MERGE_CACHE.size > 1) { const k0 = MERGE_CACHE.keys().next().value, g0 = MERGE_CACHE.get(k0); if (g0 === g) break; MERGE_CACHE.delete(k0); if (g0) { g0._mc = 0; PF_MCB -= g0._mcb || 0; PF_ORPH.add(g0); } }
}
function pfMergeKey(items, occ) {
  let h = 2166136261 >>> 0;
  const mix = (v) => { h = Math.imul(h ^ (v | 0), 16777619) >>> 0; };
  for (const it of items) {
    const g = it.geo; if (!g._mid) g._mid = _gid++; mix(g._mid);
    if (it.m) { const e = it.m.elements; if (!e) return null; for (let i = 0; i < 16; i++) if (i !== 3 && i !== 7 && i !== 11 && i !== 15) mix(Math.round(e[i] * 4096)); }
    if (it.c) { mix(it.c[0] * 1024); mix(it.c[1] * 1024); mix(it.c[2] * 1024); }
  }
  if (occ) for (const O of occ) { mix(O.E.c[0] * 4096); mix(O.E.c[1] * 4096); mix(O.E.c[2] * 4096); mix(O.E.rmax * 4096); }
  return h + ':' + items.length + ':' + (occ ? occ.length : 0);
}
// ---- lazy merging: while a far town or pack is built, merges are queued and filled in over the next frames ----
let PF_LAZY = 0;
function pfPlaceholder(dummy) {
  const g = new THREE.BufferGeometry(), n = dummy ? 3 : 0;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
function pfAdopt(ph, g) { // move a finished geometry's data into the placeholder the meshes already hold
  for (const k in g.attributes) ph.setAttribute(k, g.attributes[k]);
  if (g.index) ph.setIndex(g.index);
  ph.boundingSphere = null; ph.boundingBox = null;
  if (ph._mc) { PF_MCB += pfGeoBytes(ph) - (ph._mcb || 0); ph._mcb = pfGeoBytes(ph); }
}
// a fill is a small job: merges are one step; blended flesh is computed a slice at a time
function* pfFillSteps(f) {
  for (const it of f.items || []) if (it.geo && it.geo._pend) pfFillNow(it.geo); // an input still being made (rare: they are queued first)
  if (f.kind === 'blob') { const g = yield* pfBlobSteps(f.prims); return g; }
  const g = yield* pfMergeSteps(f.items, f.occ); return g;
}
function pfFillNow(ph) {
  const f = ph && ph._pend; if (!f) return;
  ph._pend = null; const i = PF.fills.indexOf(f); if (i >= 0) PF.fills.splice(i, 1);
  try {
    const g = f.gen ? pfRunAll(f.gen) : pfRunAll(pfFillSteps(f));
    pfAdopt(ph, g); if (f.kind === 'blob' && !BLOB_CACHE.has(f.key)) { BLOB_CACHE.set(f.key, ph); ph._bc = 1; } PF.st.fills++;
  } catch (e) { if (G.dbg) console.warn('pf fill', e && e.message); }
}
// one slice of the oldest fill
function pfFillSlice(f) {
  try {
    if (!f.gen) f.gen = pfFillSteps(f);
    const t0 = PF.dbg ? pfNow() : 0;
    const r = f.gen.next();
    if (PF.dbg) { const d = pfNow() - t0; if (d > (PF.dbgMax || 0)) { PF.dbgMax = d; PF.dbgInfo = f.kind + ' items ' + (f.items ? f.items.length : 0) + ' prims ' + (f.prims ? f.prims.length : 0) + ' occ ' + (f.occ ? f.occ.length : 0) + ' verts ' + (f.items ? f.items.reduce((a, it) => a + (it.geo.attributes.position.count), 0) : 0) + ' done ' + r.done; } }
    if (!r.done) return;
    f.ph._pend = null; const i = PF.fills.indexOf(f); if (i >= 0) PF.fills.splice(i, 1);
    pfAdopt(f.ph, r.value); if (f.kind === 'blob' && !BLOB_CACHE.has(f.key)) { BLOB_CACHE.set(f.key, f.ph); f.ph._bc = 1; } PF.st.fills++;
  } catch (e) { const i = PF.fills.indexOf(f); if (i >= 0) PF.fills.splice(i, 1); f.ph._pend = null; if (G.dbg) console.warn('pf fill', e && e.message); }
}
// blended flesh (blobGeo in p74_smooth.js), the same algorithm in slices; if blobGeo changes it runs whole
const PF_BLOB_OK = (() => { try { return pfHash(String(blobGeo).replace(/\s+/g, '')) === 'c5141dbb'; } catch (e) { return false; } })();
function* pfBlobSteps(prims) {
  if (!PF_BLOB_OK) { const key = prims.map((p) => p.E.c.concat(p.E.R, p.E.r).map((v) => v.toFixed(3)).join(',') + p.col.map((v) => v.toFixed(2)).join(',')).join('|') + SM.blobRes; BLOB_CACHE.delete(key); const g = PF_BLOB0(prims); BLOB_CACHE.delete(key); return g; }
  const ks = prims.map((p) => Math.min(0.45 * p.E.rmin, 0.3 * p.E.rmid));
  const f = (x, y, z) => { let d = 1e9; for (let i = 0; i < prims.length; i++) { const di = ellD(prims[i].E, x, y, z); if (d > 1e8) { d = di; continue; } const k = ks[i], h = Math.max(k - Math.abs(d - di), 0) / k; d = Math.min(d, di) - h * h * k * 0.25; } return d; };
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of prims) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p.E.c[a] - p.E.rmax - 0.05); hi[a] = Math.max(hi[a], p.E.c[a] + p.E.rmax + 0.05); }
  const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), cs = ext / SM.blobRes;
  const nx = Math.ceil((hi[0] - lo[0]) / cs) + 1, ny = Math.ceil((hi[1] - lo[1]) / cs) + 1, nz = Math.ceil((hi[2] - lo[2]) / cs) + 1;
  const V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * cs, lo[1] + j * cs, lo[2] + k * cs); if (k % 4 === 3) yield 1; }
  const CV = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cid = (i, j, k) => i + (nx - 1) * (j + (ny - 1) * k), VP = [];
  const E12 = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1], [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
  for (let k = 0; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (const e of E12) { const a = V[id(i + e[0], j + e[1], k + e[2])], b = V[id(i + e[3], j + e[4], k + e[5])]; if ((a < 0) === (b < 0)) continue; const t = a / (a - b); sx += e[0] + (e[3] - e[0]) * t; sy += e[1] + (e[4] - e[1]) * t; sz += e[2] + (e[5] - e[2]) * t; c++; }
    if (!c) continue; CV[cid(i, j, k)] = VP.length / 3; VP.push(lo[0] + (i + sx / c) * cs, lo[1] + (j + sy / c) * cs, lo[2] + (k + sz / c) * cs);
  } if (k % 6 === 5) yield 1; }
  yield 1;
  const T = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) T.push(a, c, b, a, d, c); else T.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = V[id(i, j, k)], b = V[id(i + 1, j, k)]; if ((a < 0) === (b < 0)) continue; quad(CV[cid(i, j - 1, k - 1)], CV[cid(i, j, k - 1)], CV[cid(i, j, k)], CV[cid(i, j - 1, k)], a < 0); }
  yield 1;
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[id(i, j, k)], b = V[id(i, j + 1, k)]; if ((a < 0) === (b < 0)) continue; quad(CV[cid(i - 1, j, k - 1)], CV[cid(i - 1, j, k)], CV[cid(i, j, k)], CV[cid(i, j, k - 1)], a < 0); }
  yield 1;
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[id(i, j, k)], b = V[id(i, j, k + 1)]; if ((a < 0) === (b < 0)) continue; quad(CV[cid(i - 1, j - 1, k)], CV[cid(i, j - 1, k)], CV[cid(i, j, k)], CV[cid(i - 1, j, k)], a < 0); }
  yield 1;
  const nv = VP.length / 3, VN = new Float32Array(nv * 3), VC = new Float32Array(nv * 3), h = cs * 0.5;
  for (let v = 0; v < nv; v++) {
    const x = VP[v * 3], y = VP[v * 3 + 1], z = VP[v * 3 + 2];
    let gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h); const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    VN[v * 3] = gx; VN[v * 3 + 1] = gy; VN[v * 3 + 2] = gz;
    let wr = 0, wg = 0, wb = 0, ws = 0; for (const p of prims) { const d = Math.max(0, ellD(p.E, x, y, z)), w = 1 / Math.pow(d / p.E.rmin + 0.04, 3); wr += p.col[0] * w; wg += p.col[1] * w; wb += p.col[2] * w; ws += w; }
    let occ = 0; for (let s = 1; s <= 3; s++) { const st = s * cs * 1.3; occ += Math.max(0, st - f(x + gx * st, y + gy * st, z + gz * st)) / st / (s * 1.6); }
    const ao = 1 - Math.min(0.5, occ * 0.55);
    VC[v * 3] = (wr / ws) * ao; VC[v * 3 + 1] = (wg / ws) * ao; VC[v * 3 + 2] = (wb / ws) * ao;
    if (v % 300 === 299) yield 1;
  }
  const P = new Float32Array(T.length * 3), N = new Float32Array(T.length * 3), C = new Float32Array(T.length * 3), UV = new Float32Array(T.length * 2);
  for (let t = 0; t < T.length; t++) { const v = T[t]; for (let a = 0; a < 3; a++) { P[t * 3 + a] = VP[v * 3 + a]; N[t * 3 + a] = VN[v * 3 + a]; C[t * 3 + a] = VC[v * 3 + a]; } UV[t * 2] = VP[v * 3] + VP[v * 3 + 2] * 0.5 + 0.5; UV[t * 2 + 1] = VP[v * 3 + 1] + 0.5; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  return g;
}
const PF_MERGE0 = mergeItems, PF_MC0 = mergeCached, PF_BLOB0 = blobGeo;
// mergeItems (p74_smooth.js) in slices of a few dozen parts; if it changes, it runs whole
const PF_MERGE_OK = (() => { try { return pfHash(String(PF_MERGE0).replace(/\s+/g, '')) === '5e4e7f17'; } catch (e) { return false; } })();
function* pfMergeSteps(items, occ) {
  if (!PF_MERGE_OK) return PF_MERGE0(items, occ);
  const parts = [];
  let n = 0, q = 0;
  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    if (it.m) g.applyMatrix4(it.m);
    n += g.attributes.position.count;
    parts.push({ g, c: it.c, it });
    if (++q % 32 === 0) yield 1;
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
    if (occ && ++q % 16 === 0) yield 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  return geo;
}
mergeCached = function (items, occ) {
  const key = pfMergeKey(items, occ);
  if (key === null) return mergeItems(items, occ);
  const hit = MERGE_CACHE.get(key);
  if (hit) { if (hit._pend && !PF_LAZY) pfFillNow(hit); pfMcTouch(key, hit); return hit; }
  let g;
  if (PF_LAZY) { g = pfPlaceholder(false); g._pend = { kind: 'merge', items, occ, crit: PF_LAZY > 1 }; PF.fills.push(g._pend); g._pend.ph = g; }
  else g = mergeItems(items, occ);
  pfMcPut(key, g);
  return g;
};
blobGeo = function (prims) {
  if (!PF_LAZY) { if (BLOB_CACHE.size > 500) for (const g0 of BLOB_CACHE.values()) { g0._bc = 0; PF_ORPH.add(g0); } const g = PF_BLOB0(prims); if (g) { if (g._pend) pfFillNow(g); g._bc = 1; } return g; }
  const key = prims.map((p) => p.E.c.concat(p.E.R, p.E.r).map((v) => v.toFixed(3)).join(',') + p.col.map((v) => v.toFixed(2)).join(',')).join('|') + SM.blobRes;
  const hit = BLOB_CACHE.get(key); if (hit) return hit;
  if (BLOB_CACHE.size > 500) { for (const g of BLOB_CACHE.values()) { g._bc = 0; PF_ORPH.add(g); } BLOB_CACHE.clear(); }
  const ph = pfPlaceholder(true); ph._bc = 1; ph._pend = { kind: 'blob', key, prims, crit: PF_LAZY > 1, ph }; PF.fills.push(ph._pend);
  BLOB_CACHE.set(key, ph); return ph;
};
{ // the static merge of a lazily built town is filled in later as well
  const pm = propMesh;
  propMesh = function (items, town) {
    if (!PF_LAZY) return pm(items, town);
    const mi = mergeItems;
    mergeItems = function (its, occ) { const ph = pfPlaceholder(false); ph._pend = { kind: 'merge', items: its, occ, crit: PF_LAZY > 1, ph }; PF.fills.push(ph._pend); return ph; };
    try { return pm(items, town); } finally { mergeItems = mi; }
  };
}
// labels: a bounded cache of text textures (one 256x48 canvas texture per distinct label, never freed before)
{
  const ls = labelSprite;
  labelSprite = function (text, color) {
    const key = text + color, t = labelCache.get(key);
    if (t) { labelCache.delete(key); labelCache.set(key, t); }
    const sp = ls(text, color);
    while (labelCache.size > PF.labelMax) { const k0 = labelCache.keys().next().value, t0 = labelCache.get(k0); labelCache.delete(k0); try { if (t0 && t0.dispose) { t0.dispose(); PF.st.disposedTex++; } } catch (e) {} }
    return sp;
  };
}

// ===== 3. terrain chunks: built in small steps, nearest first; the ground under the player is always there =====
// same algorithm as buildChunk (p4_world.js), split into steps; if buildChunk changes, whole chunks are built per step instead
const PF_CHUNK_SRC = '4177fb36';
const PF_CHUNK_OK = (() => { try { return pfHash(String(buildChunk).replace(/\s+/g, '')) === PF_CHUNK_SRC; } catch (e) { return false; } })();
function* pfChunkSteps(cx, cz) {
  if (!PF_CHUNK_OK) { return buildChunk(cx, cz); }
  const ox = cx * CH + CH / 2, oz = cz * CH + CH / 2;
  const geo = new THREE.PlaneGeometry(CH, CH, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const nor = new Float32Array(pos.count * 3);
  const cache = {};
  const bcol = (bk) => cache[bk] || (cache[bk] = [hexRgb(BIOMES[bk].g[0]), hexRgb(BIOMES[bk].g[1])]);
  const offs = [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox, z = pos.getZ(i) + oz;
    const h = heightAt(x, z);
    pos.setY(i, h);
    const dx = heightAt(x + 1.2, z) - heightAt(x - 1.2, z), dz = heightAt(x, z + 1.2) - heightAt(x, z - 1.2);
    const nl = Math.hypot(dx, 2.4, dz);
    nor[i * 3] = -dx / nl; nor[i * 3 + 1] = 2.4 / nl; nor[i * 3 + 2] = -dz / nl;
    let r = 0, g = 0, b = 0;
    const nn = NZ.c.fbm(x * 0.05, z * 0.05, 2) * 0.5 + 0.5;
    for (const o of offs) {
      const bk = biomeAt(x + o[0], z + o[1]);
      const c = mixRgb(bcol(bk)[0], bcol(bk)[1], nn);
      r += c[0]; g += c[1]; b += c[2];
    }
    r /= 5; g /= 5; b /= 5;
    const slope = Math.min(1, Math.hypot(dx, dz) / 2.4);
    const rock = sstep(0.55, 1.1, slope);
    r = lerp(r, 0.42, rock); g = lerp(g, 0.42, rock); b = lerp(b, 0.4, rock);
    if (h < WL + 0.9) { const s = sstep(WL + 0.9, WL - 0.4, h); r = lerp(r, 0.74, s * 0.8); g = lerp(g, 0.68, s * 0.8); b = lerp(b, 0.48, s * 0.8); }
    if (h > 34) { const s = sstep(34, 48, h); r = lerp(r, 0.95, s); g = lerp(g, 0.96, s); b = lerp(b, 0.98, s); }
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    if (i % 100 === 99) yield 1;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const mesh = new THREE.Mesh(geo, terrMat(biomeAt(ox + 30, oz + 30)));
  mesh.position.set(ox, 0, oz);
  const group = new THREE.Group();
  group.add(mesh);
  yield 1;
  const rng = new RNG(WORLD_SEED + '|chunk|' + cx + ',' + cz);
  const items = [], colliders = [];
  const dens = 26;
  for (let i = 0; i < dens + 40; i++) {
    const x = ox + rng.range(-CH / 2, CH / 2), z = oz + rng.range(-CH / 2, CH / 2);
    const bk = biomeAt(x, z);
    const tbl = PROPS_BY_BIOME[bk];
    const kind = weighted(rng, tbl);
    if (!SOFT[kind] && i > dens + 8) continue;
    const y = heightAt(x, z);
    if (y < WL + 0.5 || nearTown(x, z, 46)) continue;
    setPropPalette(bk);
    const pr = propItems(kind, x, y - 0.1, z, rng.range(0.8, 1.5), rng);
    for (const q of pr.items) items.push(q);
    if (pr.r > 0.3) colliders.push({ x, z, r: pr.r });
    if (i % 12 === 11) yield 1;
  }
  yield 1;
  if (items.length) {
    const fl = [], mi = mergeItems;
    mergeItems = function (its, occ) { const ph = pfPlaceholder(false); fl.push({ ph, its, occ }); return ph; };
    let pm;
    try { pm = propMesh(items); } finally { mergeItems = mi; }
    for (const f of fl) { const g = yield* pfMergeSteps(f.its, f.occ); pfAdopt(f.ph, g); }
    group.add(pm);
  }
  yield 1;
  const packs = [];
  const prng = new RNG(WORLD_SEED + '|packs|' + cx + ',' + cz);
  const np = prng.chance(0.62) ? (prng.chance(0.2) ? 2 : 1) : 0;
  for (let i = 0; i < np; i++) {
    const x = ox + prng.range(-CH / 2 + 6, CH / 2 - 6), z = oz + prng.range(-CH / 2 + 6, CH / 2 - 6);
    const id = cx + ',' + cz + ',' + i;
    if (G.defeated.has(id) || heightAt(x, z) < WL + 0.4 || nearTown(x, z, 110) || nearDg(x, z, 55)) continue;
    packs.push({ id, x, z, hx: x, hz: z, seed: hashStr(WORLD_SEED + id) });
  }
  return { group, colliders, packs, cx, cz };
}
function pfRunAll(gen) { let r = gen.next(); while (!r.done) r = gen.next(); return r.value; }
function pfDropChunk(k, c) {
  G.world.remove(c.group); pfDispose(c.group);
  for (const p of c.packs) removePack(p);
  if (chunks.get(k) === c) chunks.delete(k);
}
function pfInsertChunk(k, c, packsNow) {
  const old = chunks.get(k); if (old && old !== c) pfDropChunk(k, old);
  chunks.set(k, c); G.world.add(c.group);
  for (const p of c.packs) { if (packsNow) spawnPack(p, c); else PF.packQ.push({ p, c, k }); }
}
function pfWant(px, pz) { // [cx, cz, d2] wanted around the player, nearest first
  const ccx = Math.floor(px / CH), ccz = Math.floor(pz / CH), want = [];
  if (G.inArena) { want.push([ccx, ccz, 0]); return want; }
  if (pfQ() === 0 && PF.on) {
    const R = Math.ceil(PF.lowR / CH) + 1;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const x0 = (ccx + i) * CH, z0 = (ccz + j) * CH, dx = Math.max(x0 - px, 0, px - x0 - CH), dz = Math.max(z0 - pz, 0, pz - z0 - CH);
      if ((Math.abs(i) <= 1 && Math.abs(j) <= 1) || dx * dx + dz * dz <= PF.lowR * PF.lowR) want.push([ccx + i, ccz + j, i * i + j * j]);
    }
  } else for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) want.push([ccx + i, ccz + j, i * i + j * j]);
  want.sort((a, b) => a[2] - b[2]);
  return want;
}
function pfChunkDist(cx, cz, px, pz) { const x0 = cx * CH, z0 = cz * CH, dx = Math.max(x0 - px, 0, px - x0 - CH), dz = Math.max(z0 - pz, 0, pz - z0 - CH); return Math.sqrt(dx * dx + dz * dz); }
const PF_UC0 = updateChunks;
updateChunks = function (px, pz, budget) {
  if (!PF.on) return PF_UC0(px, pz, budget);
  const faded = pfFaded(), full = budget >= 49 && !(G.state === 'title' && faded), ccx = Math.floor(px / CH), ccz = Math.floor(pz / CH);
  if (full) PF.fullFrame = PF.frame;
  const want = pfWant(px, pz), wantK = new Set();
  for (const w of want) {
    const k = w[0] + ',' + w[1]; wantK.add(k);
    const c = chunks.get(k);
    if (c && !c._stale) continue;
    const core = Math.abs(w[0] - ccx) <= 1 && Math.abs(w[1] - ccz) <= 1;
    if (full || (core && !c && !faded)) { // the ground under the player, now
      if (PF.cur && PF.cur.k === k) PF.cur = null;
      if (PF.jobs.length) PF.jobs = PF.jobs.filter((j) => j.k !== k);
      const nc = pfRunAll(pfChunkSteps(w[0], w[1])); pfInsertChunk(k, nc, full); PF.st.syncChunks++;
      continue;
    }
    if (!PF.jobs.some((j) => j.k === k) && !(PF.cur && PF.cur.k === k)) PF.jobs.push({ k, cx: w[0], cz: w[1], stale: !!c });
  }
  for (const [k, c] of chunks) {
    if (Math.abs(c.cx - ccx) > 4 || Math.abs(c.cz - ccz) > 4 || (c._stale && !wantK.has(k))) pfDropChunk(k, c);
  }
  PF.jobs = PF.jobs.filter((j) => wantK.has(j.k));
  if (PF.cur && !wantK.has(PF.cur.k)) PF.cur = null;
  PF.px = px; PF.pz = pz;
  pfPump();
};
const PF_CC0 = clearChunks;
clearChunks = function () {
  PF.epoch++; PF.jobs = []; PF.cur = null; PF.packQ = [];
  for (const [k, c] of chunks) { G.world.remove(c.group); pfDispose(c.group); for (const p of c.packs) removePack(p); }
  chunks.clear();
};
// a calamity rewrites the land: the old chunks stay until each new one is ready (no hole, no long frame)
{
  const at = applyTheme;
  applyTheme = function (id, o) {
    if (PF.on && o && o.rebuild && chunks.size && G.P) {
      at(id, Object.assign({}, o, { rebuild: false }));
      PF.epoch++; PF.cur = null; PF.jobs = [];
      for (const [, c] of chunks) c._stale = 1;
      updateChunks(G.P.pos.x, G.P.pos.z, 2);
      return;
    }
    return at(id, o);
  };
}
function pfChunkStep() {
  if (!PF.cur) {
    if (!PF.jobs.length) return false;
    let bi = 0, bd = 1e18; const px = PF.px, pz = PF.pz;
    for (let i = 0; i < PF.jobs.length; i++) { const j = PF.jobs[i], d = pfChunkDist(j.cx, j.cz, px, pz); if (d < bd) { bd = d; bi = i; } }
    const j = PF.jobs.splice(bi, 1)[0];
    j.gen = pfChunkSteps(j.cx, j.cz); j.epoch = PF.epoch; PF.cur = j;
  }
  const j = PF.cur, r = j.gen.next();
  if (r.done) {
    PF.cur = null;
    if (j.epoch !== PF.epoch) { PF.jobs.push({ k: j.k, cx: j.cx, cz: j.cz, stale: j.stale }); pfDispose(r.value.group); return true; }
    const have = chunks.get(j.k);
    if (have && !have._stale) { pfDispose(r.value.group); return true; }
    pfInsertChunk(j.k, r.value, false); PF.st.chunkJobs++;
  }
  return true;
}
function pfHoleDist() { // how far the nearest missing piece of land is
  let d = 1e9; const px = PF.px, pz = PF.pz;
  if (px === undefined) return d;
  for (const j of PF.jobs) if (!j.stale) d = Math.min(d, pfChunkDist(j.cx, j.cz, px, pz));
  if (PF.cur && !PF.cur.stale) d = Math.min(d, pfChunkDist(PF.cur.cx, PF.cur.cz, px, pz));
  return d;
}

// ===== 4. towns: the far ones are built in steps; their bodies are merged over the next frames =====
const PF_TOWN_NEAR = 120;
const PF_AN0 = addNpc;
addNpc = function (b, data, px, pz, fx, fz) {
  if (PF_LAZY && b && b.t && b.npcs) { PF.npcQ.push({ b, a: [b, data, px, pz, fx, fz], crit: PF_LAZY > 1 }); return; }
  return PF_AN0(b, data, px, pz, fx, fz);
};
function pfNpcStep(critOnly) {
  for (let i = 0; i < PF.npcQ.length; i++) {
    const q = PF.npcQ[i]; if (critOnly && !q.crit) continue;
    PF.npcQ.splice(i, 1);
    if (TOWNS.get(q.b.t.key) !== q.b) return true;
    PF_LAZY = q.crit ? 2 : 1;
    try { PF_AN0.apply(null, q.a); const n = q.b.npcs[q.b.npcs.length - 1]; if (n && q.b.riseMesh && !(q.b.riseT > 2.4)) { n.mesh.g.visible = false; if (n.label) n.label.visible = false; } } catch (e) { if (G.dbg) console.warn('pf npc', e && e.message); } finally { PF_LAZY = 0; }
    return true;
  }
  return false;
}
const PF_AW0 = addWalkers;
{ // the strolling townsfolk of a far town come a step later
  const aw = PF_AW0;
  addWalkers = function (b) { if (PF_LAZY && b && !b.ruin && !b.walkers) { PF.walkQ.push({ b }); return; } return aw(b); };
}
// the same as addWalkers (p57_townlife.js), one walker per step; if addWalkers changes it runs whole
const PF_WALK_OK = (() => { try { return pfHash(String(PF_AW0).replace(/\s+/g, '')) === 'b1a7107e'; } catch (e) { return false; } })();
function* pfWalkSteps(b) {
  if (!PF_WALK_OK) { PF_AW0(b); return; }
  if (!b || b.ruin || b.walkers) return;
  const t = b.t, tier = townTier(t), rng = new RNG(WORLD_SEED + '|walk|' + t.key);
  b.city = tier >= 3;
  const n = [2, 4, 6, 10, 14][Math.min(4, tier)], kids = Math.max(2, Math.round(n * 0.3)) & ~1, guards = tier >= 3 ? 2 + (tier >= 4 ? 2 : 0) : 0;
  b.walkers = [];
  for (let i = 0; i < n + kids + guards; i++) {
    const kid = i >= n && i < n + kids, guard = i >= n + kids, p = streetPoint(b, rng);
    let m = null; try { m = walkerModel(rng, kid, guard); } catch (e) { continue; }
    m.g.position.set(p.x, heightAt(p.x, p.z), p.z); b.group.add(m.g);
    const w = { m, x: p.x, z: p.z, kid, guard, spd: kid ? rng.range(3.2, 4.2) : guard ? 1.5 : rng.range(1.2, 1.8), wait: rng.range(0, 4), ph: rng.range(0, 50), rng: new RNG(t.key + '|w' + i) };
    const tp = streetPoint(b, w.rng); w.tx = tp.x; w.tz = tp.z;
    if (guard) { const ax = i % 2 === 0; w.patrol = ax ? [[t.x - 80, t.z + 3.2], [t.x + 80, t.z + 3.2]] : [[t.x - 3.2, t.z - 80], [t.x - 3.2, t.z + 80]]; w.pi = 0; w.tx = w.patrol[0][0]; w.tz = w.patrol[0][1]; }
    b.walkers.push(w);
    yield 1;
  }
  const ks = b.walkers.filter((w) => w.kid); for (let i = 0; i + 1 < ks.length; i += 2) { ks[i].chase = ks[i + 1]; ks[i + 1].it = ks[i]; }
}
function pfWalkStep() {
  while (PF.walkQ.length) {
    const j = PF.walkQ[0], b = j.b;
    if (!j.gen && PF.npcQ.some((q) => q.b === b)) return false;
    if (!b || TOWNS.get(b.t.key) !== b || (!j.gen && b.walkers)) { PF.walkQ.shift(); continue; }
    if (!j.gen) j.gen = pfWalkSteps(b);
    PF_LAZY = 1;
    try { const r = j.gen.next(); if (r.done) PF.walkQ.shift(); } catch (e) { PF.walkQ.shift(); } finally { PF_LAZY = 0; }
    return true;
  }
  return false;
}
function pfTownBuild(t, crit) {
  PF_LAZY = crit ? 2 : 1;
  let b;
  try { b = buildTown(t); } finally { PF_LAZY = 0; }
  TOWNS.set(t.key, b); G.world.add(b.group); PF.st.townJobs++;
  return b;
}
function pfTownStep(nearOnly) {
  while (PF.townQ.length) {
    const px = PF.px, pz = PF.pz;
    let bi = 0, bd = 1e18;
    for (let i = 0; i < PF.townQ.length; i++) { const t = PF.townQ[i].t, d = Math.hypot(t.x - px, t.z - pz); if (d < bd) { bd = d; bi = i; } }
    if (nearOnly && bd >= PF_TOWN_NEAR) return false;
    const j = PF.townQ.splice(bi, 1)[0];
    if (TOWNS.has(j.t.key) || bd > 300 || G.inArena) continue;
    pfTownBuild(j.t, bd < PF_TOWN_NEAR);
    return true;
  }
  return false;
}
updateTowns = function (px, pz) {
  const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL), sync = !PF.on || PF.fullFrame === PF.frame;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const t = townInfo(cx + i, cz + j);
    if (!t || TOWNS.has(t.key)) continue;
    if (Math.hypot(px - t.x, pz - t.z) < 230) {
      if (sync || (typeof isRuined === 'function' && isRuined(t.key))) { const b = buildTown(t); TOWNS.set(t.key, b); G.world.add(b.group); }
      else if (!PF.townQ.some((q) => q.t.key === t.key)) PF.townQ.push({ t });
    }
  }
  let nearest = null, nd = 1e9;
  for (const [k, b] of TOWNS) {
    const d = Math.hypot(px - b.t.x, pz - b.t.z);
    if (d > 300) { G.world.remove(b.group); TOWNS.delete(k); pfDispose(b.group); continue; }
    if (d < nd) { nd = d; nearest = b; }
  }
  G.fire.visible = !!nearest && nd < 120;
  if (nearest) G.fire.position.set(nearest.t.x, nearest.t.y + 3, nearest.t.z);
  // (p55) a fallen town has no hearth
  if (nearest && nearest.ruin && G.fire) G.fire.visible = false;
  if (PF.px === undefined) { PF.px = px; PF.pz = pz; }
};
{
  const ct = clearTowns;
  clearTowns = function () { const gs = []; for (const [, b] of TOWNS) gs.push(b.group); ct(); for (const g of gs) pfDispose(g); PF.townQ = []; };
}
function pfFillStep(critOnly) {
  for (let i = 0; i < PF.fills.length; i++) { const f = PF.fills[i]; if (critOnly && !f.crit) continue; pfFillSlice(f); return true; }
  return false;
}
// packs from streamed chunks: spawned one at a time, nearest first, bodies filled in lazily (they are far away)
function pfPackStep() {
  if (!PF.packQ.length || G.inArena) return false;
  let bi = -1, bd = 1e18; const px = PF.px, pz = PF.pz;
  for (let i = 0; i < PF.packQ.length; i++) { const q = PF.packQ[i]; if (chunks.get(q.k) !== q.c) continue; const d = (q.p.x - px) ** 2 + (q.p.z - pz) ** 2; if (d < bd) { bd = d; bi = i; } }
  if (bi < 0) { PF.packQ = []; return false; }
  const q = PF.packQ.splice(bi, 1)[0];
  if (G.packs.has(q.p.id) || G.defeated.has(q.p.id)) return true;
  PF_LAZY = Math.sqrt(bd) > 45 ? 1 : 0;
  try { spawnPack(q.p, q.c); } catch (e) { if (G.dbg) console.warn('pf pack', e && e.message); } finally { PF_LAZY = 0; }
  PF.st.packs++;
  return true;
}
function pfCritical() {
  if (G.inArena || !G.P || PF.px === undefined) return false;
  const px = PF.px, pz = PF.pz, ccx = Math.floor(px / CH), ccz = Math.floor(pz / CH);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!chunks.get((ccx + i) + ',' + (ccz + j))) return true;
  for (const q of PF.townQ) if (Math.hypot(q.t.x - px, q.t.z - pz) < PF_TOWN_NEAR) return true;
  for (const f of PF.fills) if (f.crit) return true;
  for (const q of PF.npcQ) if (q.crit) return true;
  return false;
}
// one pump per frame, inside a time budget, in small steps
function pfPump() {
  if (PF.pumped === PF.frame) return;
  PF.pumped = PF.frame;
  const t0 = pfNow(), q = pfQ(), crit = PF.hold || pfCritical(), fog = G.scene && G.scene.fog ? G.scene.fog.far : 190;
  const B = PF.hold ? PF.dark : crit || pfHoleDist() < fog ? PF.rush : PF.budget[q] || 5; // behind the black fade nobody sees a slower frame
  let steps = 0, packs = 0;
  const km = PF.st.kmax || (PF.st.kmax = {});
  while (steps < PF.maxSteps) {
    const s0 = pfNow();
    let did = false, kind = '';
    if (!G.inArena) {
      if (pfHoleDist() < CH) { did = pfChunkStep(); kind = 'chunk'; }
      if (!did && crit) { did = pfFillStep(true); kind = 'fill'; if (!did) { did = pfNpcStep(true); kind = 'npc'; } if (!did) { did = pfTownStep(true); kind = 'town'; } }
      if (!did) { did = pfChunkStep(); kind = 'chunk'; }
      if (!did) { did = pfFillStep(false); kind = 'fill'; }
      if (!did && packs < 1) { did = pfPackStep(); kind = 'pack'; if (did) packs++; }
      if (!did) { did = pfNpcStep(false); kind = 'npc'; }
      if (!did) { did = pfTownStep(); kind = 'town'; }
      if (!did) { did = pfWalkStep(); kind = 'walk'; }
    } else { did = pfFillStep(false); kind = 'fill'; }
    if (!did) break;
    steps++; PF.st.steps++;
    const e = pfNow(), d = e - s0; PF.st.maxStep = Math.max(PF.st.maxStep, d); if (!(km[kind] >= d)) km[kind] = d;
    if (e - t0 >= B) break;
    if (steps >= 6 && e === t0) break; // a clock that does not move (coarse timers): stay small
  }
  if (PF.hold && (!pfCritical() || pfNow() - PF.holdT > 2500)) { PF.hold = false; PF_FADE0(false); }
}
// teleports: the screen stays dark until the ground and the town at the destination are ready
const PF_FADE0 = fade;
fade = function (on) {
  if (!on && PF.on && G.state === 'explore' && !G.inArena && G.P) { try { updateTowns(G.P.pos.x, G.P.pos.z); } catch (e) {} } // the town at the destination joins the queue now, not 0.4 s later
  if (!on && PF.on && (G.state === 'explore' || G.state === 'title') && !G.inArena && pfCritical()) {
    PF.hold = true; PF.holdT = pfNow();
    try { setTimeout(() => { if (PF.hold) { PF.hold = false; PF_FADE0(false); } }, 3000); } catch (e) {}
    return;
  }
  if (on) PF.hold = false;
  PF_FADE0(on);
};

// ===== 5. far bodies are not drawn (and not animated): townsfolk, walkers, roaming packs =====
function pfCullModel(m, off, keepSprites) {
  if (!m || !m.g) return;
  const n = m.g.children.length;
  if (m._pfc === off && m._pfn === n) return;
  m._pfc = off; m._pfn = n;
  m.g.traverse((o) => { if (!o.layers || (keepSprites && o.isSprite)) return; if (off) o.layers.set(1); else o.layers.set(0); });
}
function pfCullTick(dt) {
  PF.cullT -= dt; if (PF.cullT > 0) return; PF.cullT = 0.25;
  if (!G.camera || !G.P) return;
  const q = pfQ(), fog = G.scene && G.scene.fog ? G.scene.fog.far : 190, cp = G.camera.position;
  const dn = PF.npcCull[q] || fog + 15, dp = PF.packCull[q] || fog + 15, dn2 = dn * dn, dp2 = dp * dp;
  let culled = 0;
  const far = (x, z, d2) => (x - cp.x) * (x - cp.x) + (z - cp.z) * (z - cp.z) > d2;
  for (const [, b] of TOWNS) {
    if (b.npcs) for (const n of b.npcs) if (n.mesh) { const off = far(n.x, n.z, dn2); pfCullModel(n.mesh, off, true); if (off) culled++; }
    if (b.walkers) for (const w of b.walkers) if (w.m) { const p = w.m.g.position, off = far(p.x, p.z, dn2); pfCullModel(w.m, off, true); if (off) culled++; }
  }
  for (const [, p] of G.packs) if (p.m) { const off = !G.inArena && far(p.x, p.z, dp2); pfCullModel(p.m, off, true); if (off) culled++; }
  PF.st.culled = culled;
}
{
  const am = animateModel;
  animateModel = function (m, t, mv, dt) { if (m && m._pfc) return; return am(m, t, mv, dt); };
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) { if (m && m._pfc) return; return ah(m, t, mv, dt); };
}

// ===== 6. shadow flags: new objects are flagged when they appear, the rest a few at a time (no whole-scene walk) =====
let PF_FLAGGED = new WeakMap(), PF_RR = 0;
function pfFlag(o) {
  if (o.isMesh || (o.geometry && o.material)) {
    if (o.material === G.water.material || o.userData.noShadow) return;
    if (o.userData.sprite) { o.castShadow = G.gfx >= 2; return; }
    if (o.material === terrainMat || (o.material.userData && o.material.userData.terr)) { o.receiveShadow = true; return; }
    o.castShadow = true; o.receiveShadow = o.material === propMat || o.material === rockMat || !!(o.material.userData && o.material.userData.keep);
  }
}
function pfFlagTick(dt) {
  if (!(G.gfx >= 1) || !G.world || !G.combatGroup) return;
  PF.flagT = (PF.flagT || 0) - dt; if (PF.flagT > 0) return; PF.flagT = 0.4;
  const roots = G.world.children.concat(G.combatGroup.children);
  for (const r of roots) { const n = r.children ? r.children.length : 0; if (PF_FLAGGED.get(r) !== n) { r.traverse(pfFlag); PF_FLAGGED.set(r, n); } }
  for (let k = 0; k < 4 && roots.length; k++) { PF_RR = (PF_RR + 1) % roots.length; roots[PF_RR].traverse(pfFlag); }
}
{
  const tg = tickGfx;
  tickGfx = function (dt) {
    PF.frame++;
    if (!(G.shadowFlagT > 1e8)) PF_FLAGGED = new WeakMap(); // a quality change asks for a full re-flag
    G.shadowFlagT = 1e9;
    tg(dt);
    try { pfFlagTick(dt || 0.016); } catch (e) {}
    try { pfCullTick(dt || 0.016); } catch (e) {}
    try { pfFogTick(); } catch (e) {}
    try { pfPostTick(dt || 0.016); } catch (e) {}
    try { pfSweep(dt || 0.016); } catch (e) {}
    if (G.state !== 'explore' || G.paused) { try { pfPump(); } catch (e) { if (G.dbg) console.warn('pf pump', e && e.message); } }
  };
}
// fires: only look at settlements whose children changed
{
  const FS = new WeakMap();
  scanFires = function () { if (!G.world) return; for (const c of G.world.children) { if (!(c.isGroup || c.type === 'Group')) continue; const n = c.children.length; if (FS.get(c) === n) continue; fireUp(c); FS.set(c, c.children.length); } };
}

// ===== 7. fog hides land that is still being built; on Low the land is smaller and the fog closer =====
function pfFogTick() {
  const F = G.scene && G.scene.fog; if (!F || G.inArena || G.state === 'menu') return;
  let lim = 1e9;
  if (pfQ() === 0 && PF.on) lim = PF.lowFog;
  const hd = pfHoleDist(); if (hd < 72) lim = Math.min(lim, Math.max(48, hd)); // only near holes: far ring chunks just pop in, as before
  if (F.far > lim) { F.far = lim; if (F.near > lim * 0.55) F.near = lim * 0.55; }
}

// ===== 8. renderer: no per-frame allocations in the glow pass; Medium sheds the glow if the device cannot keep up =====
{
  let _v0 = null, _vs = null;
  ppBloom = function () {
    const r = G.renderer; if (!_v0) { _v0 = new THREE.Vector2(0, 0); _vs = new THREE.Vector2(); }
    r.getDrawingBufferSize(_vs);
    const w = _vs.x | 0, h = _vs.y | 0; if (w < 8 || h < 8) return;
    ppSize(w, h);
    r.copyFramebufferToTexture(_v0, PPX.tex);
    const [a, b, c, d] = PPX.rt, M = PPX.mats, ac = r.autoClear;
    M.bright.uniforms.tS.value = PPX.tex; M.bright.uniforms.th.value = G.state === 'combat' ? 0.78 : 0.83; ppPass(M.bright, a);
    M.blur.uniforms.tS.value = a.texture; M.blur.uniforms.dir.value.set(1 / a.width, 0); ppPass(M.blur, b);
    M.blur.uniforms.tS.value = b.texture; M.blur.uniforms.dir.value.set(0, 1 / a.height); ppPass(M.blur, a);
    M.blur.uniforms.tS.value = a.texture; M.blur.uniforms.dir.value.set(1.6 / c.width, 0); ppPass(M.blur, c);
    M.blur.uniforms.tS.value = c.texture; M.blur.uniforms.dir.value.set(0, 1.6 / c.height); ppPass(M.blur, d);
    r.autoClear = false;
    M.add.uniforms.tA.value = a.texture; M.add.uniforms.tB.value = d.texture; M.add.uniforms.k.value = G.gfx >= 2 ? 0.62 : 0.5;
    ppPass(M.add, null);
    r.autoClear = ac;
  };
}
function pfPostTick(dt) {
  if (G.gfx !== 1 || G._ft === undefined) { if (G._pfNoPost) { G._pfNoPost = 0; G.noPost = false; } return; }
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1, lo = Math.min(dpr, 1);
  if (!G._pfNoPost) {
    if (G._ft > 1 / 36 && G._res !== undefined && G._res <= lo + 0.01) PF.slowT = (PF.slowT || 0) + dt; else PF.slowT = 0;
    if (PF.slowT > 6 && !G.noPost) { G._pfNoPost = 1; G.noPost = true; PF.slowT = 0; }
  } else {
    if (G._ft < 1 / 55) PF.fastT = (PF.fastT || 0) + dt; else PF.fastT = 0;
    if (PF.fastT > 15) { G._pfNoPost = 0; G.noPost = false; PF.fastT = 0; }
  }
}
// Low: no multisampling (decided when the page loads, like the body detail)
{
  const ig = initGL;
  initGL = function () {
    let low = false; try { low = loadGfx() === 0; } catch (e) {}
    const R0 = THREE.WebGLRenderer;
    if (low && typeof R0 === 'function') { try { THREE.WebGLRenderer = function (o) { return new R0(Object.assign({}, o || {}, { antialias: false })); }; } catch (e) {} }
    try { return ig(); } finally { try { if (THREE.WebGLRenderer !== R0) THREE.WebGLRenderer = R0; } catch (e) {} }
  };
}

// ===== 9. arenas and packs free what they owned =====
{
  const la = leaveArena;
  leaveArena = function () {
    const gone = [];
    for (const e of G.enemies || []) { if (e.mesh) gone.push(e.mesh); if (e.bar) gone.push(e.bar); }
    for (const a of G.allies || []) { if (a.mesh) gone.push(a.mesh); if (a.bar) gone.push(a.bar); }
    const r = la();
    for (const o of gone) if (!o.parent) pfDispose(o);
    return r;
  };
  const rp = removePack;
  removePack = function (p) {
    const q = p && G.packs.get(p.id), m = q && q.m;
    const r = rp(p);
    if (m && m.g && !m.g.parent) { pfDispose(m.g); try { if (q.ring && q.ring.material) q.ring.material.dispose(); } catch (e) {} }
    return r;
  };
}
// waking at the hearth: a short fade covers the land being built around it
{
  const rs = respawn;
  respawn = function () { if (PF.on) { try { PF_FADE0(true); } catch (e) {} } return rs(); };
}
PF.guards = { chunk: PF_CHUNK_OK, blob: PF_BLOB_OK, merge: PF_MERGE_OK, walk: PF_WALK_OK }; // false = that copy no longer matches its original, which then runs whole
