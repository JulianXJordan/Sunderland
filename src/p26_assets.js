// ---------- photo-scanned assets: boulder mesh with colour + normal maps, grass clump cards ----------
let rockMat = null, grassMat = null;
function b64bytes(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function dataTex(uri, repeat) {
  if (typeof Image === 'undefined' || typeof THREE.Texture !== 'function') return null;
  try {
    const img = new Image(), t = new THREE.Texture(img);
    img.onload = () => { t.needsUpdate = true; };
    img.src = uri;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  } catch (e) { return null; }
}
function boulderGeo(d) {
  const pb = new Int16Array(b64bytes(d.p).buffer), nb = new Int8Array(b64bytes(d.nm).buffer), ub = new Uint16Array(b64bytes(d.uv).buffer);
  const n = d.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let i = 0; i < n * 3; i++) { P[i] = pb[i] / 32767 * 2; N[i] = nb[i] / 127; }
  for (let i = 0; i < n * 2; i++) U[i] = ub[i] / 65535;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  return g;
}
function grassGeo(tile) { // two crossed cards, lit as if they were ground
  const u0 = tile / 4 + 0.004, u1 = (tile + 1) / 4 - 0.004, P = [], U = [], N = [];
  for (const a of [0, Math.PI / 2, Math.PI / 4]) {
    const cx = Math.cos(a) * 0.5, cz = Math.sin(a) * 0.5;
    const q = [[-cx, 0, -cz, u0, 0], [cx, 0, cz, u1, 0], [cx, 1, cz, u1, 1], [-cx, 0, -cz, u0, 0], [cx, 1, cz, u1, 1], [-cx, 1, -cz, u0, 1]];
    for (const v of q) { P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); N.push(0, 1, 0); }
    if (a === Math.PI / 2) break;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2));
  return g;
}
function initAssets() {
  try {
    GEO.boulderHi = boulderGeo(ASSET.boulder.hi); GEO.boulderLo = boulderGeo(ASSET.boulder.lo);
    for (let i = 0; i < 4; i++) GEO['grass' + i] = grassGeo(i);
    const diff = dataTex(ASSET.diff), nor = dataTex(ASSET.nor), gr = dataTex(ASSET.grass);
    const ro = { vertexColors: true }; if (diff) ro.map = diff; if (nor) ro.normalMap = nor;
    rockMat = worldMat(ro, 0.9, '0.9 + 0.2 * gn');
    const go = { vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.45 }; if (gr) go.map = gr;
    grassMat = typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial(Object.assign(go, { roughness: 1, metalness: 0 })) : new THREE.MeshLambertMaterial(go);
    G.assetsOk = true; G.GEO = GEO;
    initSprites();
  } catch (e) { G.assetsOk = false; }
}
// one merged mesh per material: ordinary props, scanned rock, grass cards
function propMesh(items, town) {
  const by = {};
  for (const it of items) {
    let k = it.ph || 'a';
    if (k === 'a' && town && it.m && it.m.elements) { // in towns: big roofs get shingles, big walls masonry, small woodwork planks
      const e = it.m.elements, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]), mn = Math.min(sx, sy, sz), mx = Math.max(sx, sy, sz);
      if ((it.geo === GEO.cone4 || it.geo === GEO.cone) && mx > 3) k = 'f';
      else if ((it.geo === GEO.box && mn > 2.4) || ((it.geo === GEO.cyl || it.geo === GEO.cyl8) && mn > 3)) k = 'w';
      else if (it.geo === GEO.box && mx > 0.8 && mx < 6 && mn > 0.12) k = 'p';
    }
    (by[k] = by[k] || []).push(it);
  }
  const keys = Object.keys(by);
  const matOf = (k) => k === 'r' ? rockMat || propMat : k === 'g' ? grassMat || propMat : k === 'a' ? propMat : detailMat(k) || propMat;
  const mk = (k) => { if (k === 's') return spriteMesh(by[k]); const m = new THREE.Mesh(mergeItems(by[k]), matOf(k)); if (k === 'g') { m.userData.noShadow = true; m.receiveShadow = true; } return m; };
  if (keys.length === 1 && keys[0] === 'a') return mk('a');
  const grp = new THREE.Group();
  for (const k of keys) grp.add(mk(k));
  return grp;
}
function rockTint(c) { return [0.7 + c[0] * 1.7, 0.7 + c[1] * 1.7, 0.7 + c[2] * 1.7]; }
function grassTint(c) { return [clamp(c[0] / 0.29, 0.5, 2.4) * 1.05, clamp(c[1] / 0.54, 0.5, 2.2) * 1.05, clamp(c[2] / 0.23, 0.5, 2.6) * 1.05]; }
// ----- scanned swords (antique katana, antique estoc) -----
const SCANW = {};
function scanWeapon(name) {
  if (SCANW[name] !== undefined) return SCANW[name];
  let out = null;
  try {
    const d = ASSET.weapons && ASSET.weapons[name];
    if (d) {
      const pb = new Int16Array(b64bytes(d.p).buffer), nb = new Int8Array(b64bytes(d.nm).buffer), ub = new Uint16Array(b64bytes(d.uv).buffer), ib = new Uint16Array(b64bytes(d.i).buffer);
      const n = d.nv, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
      for (let i = 0; i < n * 3; i++) { P[i] = pb[i] / 32767 * d.ext; N[i] = nb[i] / 127; }
      for (let i = 0; i < n * 2; i++) U[i] = ub[i] / 65535;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      if (g.setIndex) g.setIndex(new THREE.BufferAttribute(ib, 1));
      out = { geo: g, tex: dataTex(d.tex) };
    }
  } catch (e) { out = null; }
  SCANW[name] = out;
  return out;
}
function scanSword(w, vr, mats) {
  if (!vr || !ASSET.weapons || !ASSET.weapons[vr[0]]) return false;
  const s = scanWeapon(vr[0]); if (!s) return false;
  const o = { roughness: 0.42, metalness: 0.2 }; if (s.tex) o.map = s.tex;
  const mt = typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial(s.tex ? { map: s.tex } : {});
  if (vr[4] && mt.emissive && mt.emissive.setHex) { mt.emissive.setHex(hexInt(vr[4])); mt.emissiveIntensity = 0.12; }
  if (mats) mats.push(mt);
  const m = new THREE.Mesh(s.geo, mt);
  m.userData.keepGeo = true;
  w.add(m); w.userData.scan = true;
  return true;
}
// ----- generated tiling textures: fifteen surfaces used across terrain, trees and buildings -----
const TILES = {}, DMATS = {}, TMATS = {};
const GROUND = { plains: 'grass', bloom: 'grass', jungle: 'grass', forest: 'litter', autumn: 'litter', desert: 'sand', badlands: 'dirt', tundra: 'snow', glacier: 'ice', swamp: 'mud', blight: 'mud', ash: 'ash', high: 'gravel', crystal: 'gravel' };
const GSCALE = { grass: 0.17, litter: 0.13, sand: 0.1, dirt: 0.13, snow: 0.09, ice: 0.07, mud: 0.11, ash: 0.09, gravel: 0.16, cobble: 0.14 };
const DKIND = { b: ['bark', 0.45, 0.95], w: ['masonry', 0.2, 0.9], p: ['planks', 0.5, 0.85], f: ['shingles', 0.3, 0.8] };
function tileTex(name) {
  if (TILES[name] !== undefined) return TILES[name];
  return (TILES[name] = ASSET.tiles && ASSET.tiles[name] ? dataTex(ASSET.tiles[name], true) : null);
}
function detailMat(k) {
  if (DMATS[k] !== undefined) return DMATS[k];
  const d = DKIND[k], t = d && tileTex(d[0]);
  return (DMATS[k] = t ? worldMat({ vertexColors: true }, d[2], '0.92 + 0.16 * gn', { tex: t, scale: d[1] }) : null);
}
function terrMat(bk) {
  if (G.gfx === 0 || !ASSET.tiles) return terrainMat;
  const name = GROUND[bk] || (BIOMES[bk] && BIOMES[bk].dg ? 'cobble' : GROUND[BB(bk)]) || 'dirt';
  if (TMATS[name] !== undefined) return TMATS[name] || terrainMat;
  const t = tileTex(name), r = tileTex('rock');
  const m = t ? worldMat({ vertexColors: true }, name === 'ice' ? 0.35 : name === 'mud' ? 0.6 : 0.95, '0.9 + 0.2 * gn', { tex: t, rock: name === 'cobble' ? null : r, scale: GSCALE[name] || 0.12, rscale: 0.075, planar: true }) : null;
  if (m) { m.userData = m.userData || {}; m.userData.terr = true; }
  TMATS[name] = m;
  return m || terrainMat;
}
function refreshMats() { for (const k in TMATS) if (TMATS[k]) TMATS[k].needsUpdate = true; for (const k in DMATS) if (DMATS[k]) DMATS[k].needsUpdate = true; if (rockMat) rockMat.needsUpdate = true; }
