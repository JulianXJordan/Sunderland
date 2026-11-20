// ---------- world: biomes, terrain, props, towns ----------
const BIOMES = {
  forest: { n: 'Whisperwood Forest', g: ['#2f5a2a', '#44803a'], fog: '#8fb7a2', sky: ['#5f9ad0', '#c4e0d6'], amb: 'motes' },
  plains: { n: 'Windswept Plains', g: ['#7a9a3a', '#a2bf52'], fog: '#cfd9b0', sky: ['#6aa8e4', '#e6e6c6'], amb: 'motes' },
  desert: { n: 'Scorched Dunes', g: ['#c9a45e', '#e3c47c'], fog: '#e8d0a0', sky: ['#d9a15c', '#f2dfb4'], amb: 'dust' },
  tundra: { n: 'Frostmantle Tundra', g: ['#cdd8e2', '#f0f6fa'], fog: '#cbdae8', sky: ['#8cadc8', '#e2edf6'], amb: 'snow' },
  swamp: { n: 'Mirewood Swamp', g: ['#394629', '#566338'], fog: '#738660', sky: ['#6b8068', '#a6b590'], amb: 'spores' },
  ash: { n: 'Cinderwaste', g: ['#2a2422', '#4d3b34'], fog: '#5c382c', sky: ['#35201d', '#94502f'], amb: 'ash' },
  high: { n: 'Stormspine Highlands', g: ['#6a6c64', '#8f9088'], fog: '#a6b2be', sky: ['#5f7ea6', '#bccad8'], amb: 'dust' },
};
Object.assign(BIOMES, {
  jungle: { n: 'Emerald Jungle', base: 'forest', g: ['#1f5a2c', '#2f8a40'], fog: '#6fae8a', sky: ['#4a9ab8', '#b8e8c8'], amb: 'spores', leaf: ['#1f7a3a', '#3fae4a'], grass: '#3aa04a' },
  autumn: { n: 'Emberleaf Woods', base: 'forest', g: ['#6a5a2a', '#9a7a34'], fog: '#c8a878', sky: ['#7a9ac0', '#f0d4a8'], amb: 'motes', leaf: ['#c8642a', '#d89a2e'], grass: '#b89a4a' },
  bloom: { n: 'Moonpetal Meadows', base: 'plains', g: ['#6a9a5a', '#a8c87a'], fog: '#d8c8e0', sky: ['#8a9ae0', '#f0d8ec'], amb: 'motes', leaf: ['#d88ac0', '#e8b0d8'], grass: '#c890c8' },
  badlands: { n: 'Redrock Badlands', base: 'desert', g: ['#9a4a30', '#c46a40'], fog: '#d8a080', sky: ['#c8784a', '#f0c8a0'], amb: 'dust', rock: '#8a3a28', grass: '#b8704a' },
  glacier: { n: 'Glimmering Icefields', base: 'tundra', g: ['#a8d0e8', '#e0f4ff'], fog: '#b8dcf0', sky: ['#6a9ad0', '#d0ecff'], amb: 'snow', rock: '#8ac0e0', grass: '#b0e0f0' },
  blight: { n: 'Rotmoor', base: 'swamp', g: ['#3a2a3a', '#5a4458'], fog: '#6a5870', sky: ['#4a3a58', '#9a80a0'], amb: 'spores', rock: '#4a3a4a', grass: '#7a5a8a' },
  crystal: { n: 'Shardglass Barrens', base: 'high', g: ['#4a4a78', '#7a80b8'], fog: '#a0a8e0', sky: ['#4a5ab0', '#c0c8f8'], amb: 'motes', rock: '#6a70c0', grass: '#9aa0e8' },
  crypt: { n: 'Crypt Halls', g: ['#2a2c32', '#42454e'], fog: '#202a28', sky: ['#10161a', '#2a3a36'], amb: 'spores', dg: true, el: 'shadow', col: '#7a8a7a', acc: '#7affc8', pre: 'Risen' },
  frozen: { n: 'Frozen Caverns', g: ['#7a98b0', '#c0dcee'], fog: '#8aa8c0', sky: ['#38526a', '#a0c0d8'], amb: 'snow', dg: true, el: 'frost', col: '#8ab8d8', acc: '#cff4ff', pre: 'Rimed' },
  inferno: { n: 'Molten Depths', g: ['#2a1814', '#583020'], fog: '#5a2414', sky: ['#200c08', '#a8401c'], amb: 'ash', dg: true, el: 'fire', col: '#c8502a', acc: '#ffb040', pre: 'Molten' },
  sunken: { n: 'Drowned Halls', g: ['#2a4a50', '#4a7a76'], fog: '#2a4a4a', sky: ['#102a30', '#3a7a80'], amb: 'motes', dg: true, el: 'tide', col: '#3a8a90', acc: '#8ff0e0', pre: 'Drowned' },
  overgrown: { n: 'Thornwarren', g: ['#2a4a22', '#4a7a36'], fog: '#3a5a30', sky: ['#1a3018', '#6a9a50'], amb: 'spores', dg: true, el: 'venom', col: '#4a8a3a', acc: '#d8ff7a', pre: 'Thornbound' },
  hive: { n: 'Brood Warren', g: ['#5a4a28', '#8a7440'], fog: '#5a4a28', sky: ['#2a2010', '#8a7038'], amb: 'dust', dg: true, el: 'blood', col: '#a08a3a', acc: '#ffe070', pre: 'Brood' },
  void: { n: 'Starless Sanctum', g: ['#241e4a', '#3a3270'], fog: '#1c1840', sky: ['#080620', '#3a2e8a'], amb: 'motes', dg: true, el: 'void', col: '#6a5ac8', acc: '#c8b8ff', pre: 'Hollow' },
  tomb: { n: 'Gilded Sepulcher', g: ['#a08a58', '#cdb882'], fog: '#b09a68', sky: ['#4a3a20', '#d8c08a'], amb: 'dust', dg: true, el: 'radiant', col: '#c8a850', acc: '#fff0a0', pre: 'Gilded' },
});
const WL = -1.6; // water level
const CELL = 300;
const CH = 48, SEG = 24;
let NZ = null, WORLD_SEED = 'seed';
function initNoise(seed) {
  WORLD_SEED = seed;
  NZ = { e: new Noise(seed + 'e'), t: new Noise(seed + 't'), m: new Noise(seed + 'm'), v: new Noise(seed + 'v'), h: new Noise(seed + 'h'), h2: new Noise(seed + 'h2'), c: new Noise(seed + 'c') };
  townCache.clear();
}
const BB = (bk) => (BIOMES[bk] && BIOMES[bk].base) || bk;
const BVAR = { forest: ['jungle', 'autumn'], plains: ['bloom', 'bloom'], desert: ['badlands', 'badlands'], tundra: ['glacier', 'glacier'], swamp: ['blight', 'blight'], high: ['crystal', 'crystal'] };
function biomeAt(x, z) {
  const b = biomeBase(x, z), vr = BVAR[b];
  if (!vr) return b;
  const s = NZ.v.fbm(x * 0.0012 + 310, z * 0.0012 - 170, 2);
  return s > 0.09 ? vr[0] : s < -0.14 ? vr[1] === vr[0] ? b : vr[1] : b;
}
function biomeBase(x, z) {
  const e = NZ.e.fbm(x * 0.0022, z * 0.0022, 3);
  const t = NZ.t.fbm(x * 0.0018 + 50, z * 0.0018, 2);
  const m = NZ.m.fbm(x * 0.0021 + 90, z * 0.0021, 2);
  const v = NZ.v.fbm(x * 0.0016 + 20, z * 0.0016 + 40, 2);
  if (e > 0.2) return 'high';
  if (v > 0.2) return 'ash';
  if (t < -0.1) return 'tundra';
  if (t > 0.1 && m < 0.0) return 'desert';
  if (m > 0.1) return 'swamp';
  if (m > -0.07) return 'forest';
  return 'plains';
}
function rawH(x, z) {
  const e = NZ.e.fbm(x * 0.0022, z * 0.0022, 3);
  const m = NZ.m.fbm(x * 0.0021 + 90, z * 0.0021, 2);
  let h = NZ.h.fbm(x * 0.011, z * 0.011, 4) * 11 + NZ.h2.v(x * 0.06, z * 0.06) * 1.1;
  h += Math.max(0, e - 0.1) * 70;
  h -= m * 5.5;
  return h + 2.5;
}
const townCache = new Map();
const CT1 = list('Aur,Vael,Mor,Kest,Dun,Hal,Sar,Tyr,Bel,Ren'), CT2 = list('moor,garde,helm,cairn,spire,reach,holm,crest,gate');
function townInfo(cx, cz) {
  const key = cx + ',' + cz;
  if (townCache.has(key)) return townCache.get(key);
  const rng = new RNG(WORLD_SEED + '|town|' + key);
  let t = null;
  const home = cx === 0 && cz === 0;
  const city = !home && (key === '1,0' || rng.chance(0.06));
  if (home || city || rng.chance(0.8)) {
    const x = home ? 40 : city ? cx * CELL + CELL / 2 + rng.range(-22, 22) : cx * CELL + rng.range(110, CELL - 110);
    const z = home ? 30 : city ? cz * CELL + CELL / 2 + rng.range(-22, 22) : cz * CELL + rng.range(110, CELL - 110);
    const y = Math.max(rawH(x, z), 1.0);
    const nm = city ? cap(rng.pick(CT1).toLowerCase()) + rng.pick(CT2) : cap(rng.pick(PL1).toLowerCase()) + rng.pick(PL2);
    t = { key, cx, cz, x, z, y, biome: biomeAt(x, z), name: nm, home, city, hamlet: !home && !city && rng.chance(0.4), kind: 'town' };
    if (t.biome === 'high' && !home) t.y = Math.max(t.y, 1);
  }
  townCache.set(key, t);
  return t;
}
function townNear(x, z) {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  const t = townInfo(cx, cz);
  return t;
}
function heightAt(x, z) {
  let h = rawH(x, z);
  const t = townNear(x, z);
  if (t) {
    const d = Math.hypot(x - t.x, z - t.z);
    const R = t.city ? 120 : 75, Ri = t.city ? 85 : 36;
    if (d < R) h = lerp(h, t.y, 1 - sstep(Ri, R, d));
  }
  return h;
}
function nearTown(x, z, r) {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const t = townInfo(cx + i, cz + j);
    if (t && Math.hypot(x - t.x, z - t.z) < r + (t.city ? 60 : 0)) return t;
  }
  return null;
}

// ---------- geometry helpers ----------
let GEO = null;
function initGeo() {
  GEO = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    cone: new THREE.ConeGeometry(0.5, 1, 7),
    cone4: new THREE.ConeGeometry(0.5, 1, 4),
    cone3: new THREE.ConeGeometry(0.5, 1, 3),
    ico: new THREE.IcosahedronGeometry(0.5, 0),
    dod: new THREE.DodecahedronGeometry(0.5, 0),
    sph: new THREE.SphereGeometry(0.5, 7, 5),
    sph2: new THREE.SphereGeometry(0.5, 12, 9),
    cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
    disc: new THREE.CircleGeometry(1, 20),
  };
}
const _q = { v: null };
function mat(x, y, z, sx, sy, sz, rx, ry, rz) {
  const e = new THREE.Euler(rx || 0, ry || 0, rz || 0);
  const q = new THREE.Quaternion().setFromEuler(e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}
function mergeItems(items) {
  const parts = [];
  let n = 0;
  for (const it of items) {
    const g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    g.applyMatrix4(it.m);
    n += g.attributes.position.count;
    parts.push({ g, c: it.c });
  }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), UV = new Float32Array(n * 2);
  let o = 0;
  for (const { g, c } of parts) {
    const k = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3);
    N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) UV.set(g.attributes.uv.array, o * 2);
    for (let i = 0; i < k; i++) { C[(o + i) * 3] = c[0]; C[(o + i) * 3 + 1] = c[1]; C[(o + i) * 3 + 2] = c[2]; }
    o += k;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
  return geo;
}
const jit = (rng, c, a) => { const k = 1 + rng.range(-a, a); return [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)]; };
const C = (h) => hexRgb(h);

// prop builders return {items, r} (collider radius)
function propItems(kind, x, y, z, s, rng) {
  const it = [];
  const add = (geo, px, py, pz, sx, sy, sz, col, rx, ry, rz) => it.push({ geo, m: mat(x + px, y + py, z + pz, sx, sy, sz, rx, ry, rz), c: col });
  let r = 0;
  switch (kind) {
    case 'oak': {
      const h = 2.6 * s;
      add(GEO.cyl, 0, h / 2, 0, 0.55 * s, h, 0.55 * s, jit(rng, C('#5a4030'), 0.15));
      add(GEO.ico, 0, h + 0.8 * s, 0, 3.6 * s, 3 * s, 3.6 * s, jit(rng, C(_leafA), 0.18));
      add(GEO.ico, 0.9 * s, h + 0.2 * s, 0.4 * s, 2.4 * s, 2 * s, 2.4 * s, jit(rng, C(_leafB), 0.18));
      r = 0.6 * s; break;
    }
    case 'pine': case 'snowpine': {
      const h = 3.2 * s, snow = kind === 'snowpine';
      add(GEO.cyl, 0, h / 2, 0, 0.45 * s, h, 0.45 * s, C('#4a3a2c'));
      for (let i = 0; i < 3; i++) add(GEO.cone, 0, h * 0.7 + i * 1.35 * s, 0, (3 - i * 0.7) * s, 2.6 * s, (3 - i * 0.7) * s, snow ? jit(rng, C('#e4eef6'), 0.06) : jit(rng, C('#2c5e3a'), 0.16));
      r = 0.5 * s; break;
    }
    case 'cactus': {
      const h = 3 * s;
      add(GEO.cyl, 0, h / 2, 0, 0.7 * s, h, 0.7 * s, jit(rng, C('#5c8a4a'), 0.12));
      add(GEO.cyl, 0.7 * s, h * 0.6, 0, 0.45 * s, 1.4 * s, 0.45 * s, jit(rng, C('#5c8a4a'), 0.12));
      add(GEO.cyl, -0.7 * s, h * 0.45, 0, 0.45 * s, 1.1 * s, 0.45 * s, jit(rng, C('#5c8a4a'), 0.12));
      r = 0.7 * s; break;
    }
    case 'dead': {
      const h = 4 * s;
      add(GEO.cyl, 0, h / 2, 0, 0.4 * s, h, 0.4 * s, jit(rng, C('#4a4036'), 0.12), 0.08, 0, 0.06);
      add(GEO.cyl, 0.7 * s, h * 0.75, 0, 0.16 * s, 2 * s, 0.16 * s, C('#4a4036'), 0, 0, -0.9);
      add(GEO.cyl, -0.6 * s, h * 0.6, 0.2, 0.14 * s, 1.6 * s, 0.14 * s, C('#4a4036'), 0, 0, 0.9);
      r = 0.4 * s; break;
    }
    case 'rock': case 'boulder': {
      const k = kind === 'boulder' ? 2.2 : 1;
      if (GEO.boulderHi) { add(kind === 'boulder' ? GEO.boulderHi : GEO.boulderLo, 0, -0.1 * s * k, 0, 1.25 * s * k, rng.range(1.3, 1.9) * s * k, 1.25 * s * k, rockTint(jit(rng, kindRockCol(), 0.12)), 0, rng.range(0, 6.28), 0); it[it.length - 1].ph = 'r'; }
      else add(GEO.dod, 0, 0.5 * s * k, 0, 2.2 * s * k, 1.6 * s * k, 2 * s * k, jit(rng, kindRockCol(), 0.2), rng.range(0, 1), rng.range(0, 3), 0);
      r = 1.0 * s * k; break;
    }
    case 'spire': {
      const h = rng.range(4, 9) * s;
      add(GEO.cone4, 0, h / 2, 0, 1.8 * s, h, 1.8 * s, jit(rng, kindSpireCol(), 0.12), 0, rng.range(0, 3), 0);
      r = 0.8 * s; break;
    }
    case 'spike': {
      const h = rng.range(2.5, 6) * s;
      add(GEO.cone4, 0, h / 2, 0, 1.2 * s, h, 1.2 * s, jit(rng, C('#241a20'), 0.2), 0.1, rng.range(0, 3), 0.1);
      r = 0.6 * s; break;
    }
    case 'ice': {
      const h = rng.range(2, 5) * s;
      add(GEO.cone, 0, h / 2, 0, 1.3 * s, h, 1.3 * s, jit(rng, C('#b8e4f6'), 0.08), 0.05, 0, -0.05);
      add(GEO.cone, 0.8 * s, h * 0.3, 0.3, 0.9 * s, h * 0.6, 0.9 * s, jit(rng, C('#cdeefc'), 0.08));
      r = 0.8 * s; break;
    }
    case 'pillar': {
      const h = rng.range(3, 6) * s;
      add(GEO.box, 0, h / 2, 0, 1.2 * s, h, 1.2 * s, jit(rng, C('#a8a496'), 0.12), 0, rng.range(0, 1), 0);
      if (rng.chance(0.5)) add(GEO.box, 0, h + 0.2, 0, 1.6 * s, 0.4, 1.6 * s, C('#8f8b7e'));
      r = 0.8 * s; break;
    }
    case 'log': {
      add(GEO.cyl, 0, 0.45 * s, 0, 0.9 * s, 4 * s, 0.9 * s, jit(rng, C('#5a4030'), 0.12), 0, rng.range(0, 3), Math.PI / 2);
      r = 1.0 * s; break;
    }
    case 'mush': {
      const hat = rng.chance(0.5) ? C('#b0306a') : C('#40b8c8');
      add(GEO.cyl, 0, 0.7 * s, 0, 0.5 * s, 1.4 * s, 0.5 * s, C('#d8d0b8'));
      add(GEO.sph, 0, 1.5 * s, 0, 2 * s, 1 * s, 2 * s, jit(rng, hat, 0.12));
      r = 0.6 * s; break;
    }
    case 'tuft': {
      if (GEO.grass0) { const gt = grassTint(jit(rng, kindGrassCol(), 0.12)); for (let i = 0; i < 2; i++) { add(GEO['grass' + rng.int(0, 3)], (i - 0.5) * 0.9 * s, 0, (rng.next() - 0.5) * 0.8 * s, rng.range(1.5, 2.2) * s, rng.range(0.9, 1.5) * s, rng.range(1.5, 2.2) * s, gt, 0, rng.range(0, 6.28), 0); it[it.length - 1].ph = 'g'; } break; }
      for (let i = 0; i < 3; i++) add(GEO.cone3, (i - 1) * 0.25, 0.4 * s, (i % 2) * 0.2, 0.3 * s, 0.9 * s * (0.8 + i * 0.1), 0.3 * s, jit(rng, kindGrassCol(), 0.2), 0, 0, (i - 1) * 0.2);
      break;
    }
    case 'bones': {
      add(GEO.box, 0, 0.1, 0, 0.2 * s, 0.2 * s, 1.6 * s, C('#e4dcc8'), 0, rng.range(0, 3), 0);
      add(GEO.sph, 0.5, 0.2, 0.4, 0.5 * s, 0.4 * s, 0.5 * s, C('#e4dcc8'));
      break;
    }
    case 'cliff': {
      const h = rng.range(8, 15) * s;
      if (GEO.boulderHi) { add(GEO.boulderHi, 0, -1.2, 0, rng.range(3.4, 5.2) * s, h * 1.6, rng.range(3, 4.4) * s, rockTint(jit(rng, C('#6a6c66'), 0.1)), 0, rng.range(0, 6.28), 0); it[it.length - 1].ph = 'r'; }
      else add(GEO.box, 0, h / 2 - 1, 0, rng.range(5, 9) * s, h, rng.range(4, 7) * s, jit(rng, C('#6a6c66'), 0.12), 0, rng.range(0, 3), 0);
      r = 3 * s; break;
    }
  }
  if (kind === 'oak' || kind === 'pine' || kind === 'snowpine' || kind === 'dead' || kind === 'log') for (const q of it) if (!q.ph && (q.geo === GEO.cyl8 || q.geo === GEO.cyl)) q.ph = 'b';
  return { items: it, r };
}
let _rockCol = '#7a7a72', _spireCol = '#a8845a', _grassCol = '#7a9a3a';
let _leafA = '#3f8a34', _leafB = '#4a9a3c';
const kindRockCol = () => C(_rockCol), kindSpireCol = () => C(_spireCol), kindGrassCol = () => C(_grassCol);
const DG_ROCK = { crypt: '#4a4a52', frozen: '#9ab4c8', inferno: '#3a2420', sunken: '#4a6460', overgrown: '#5a6a4a', hive: '#6a5a3a', void: '#35305a', tomb: '#b89a62' };
const DG_SPIRE = { crypt: '#5a5a66', frozen: '#b8d8ee', inferno: '#2a1a16', sunken: '#5a7a72', overgrown: '#4a5a3a', hive: '#8a7448', void: '#4a3f8a', tomb: '#c8aa72' };
const DG_GRASS = { crypt: '#3a4a3a', frozen: '#c8e0ee', inferno: '#4a2a1a', sunken: '#3a6a5a', overgrown: '#3a8a3a', hive: '#8a8a3a', void: '#4a3a7a', tomb: '#c8b070' };
function setPropPalette(bk) {
  _leafA = (BIOMES[bk] && BIOMES[bk].leaf || ['#3f8a34', '#4a9a3c'])[0]; _leafB = (BIOMES[bk] && BIOMES[bk].leaf || ['#3f8a34', '#4a9a3c'])[1];
  _rockCol = DG_ROCK[bk] || (BIOMES[bk] && BIOMES[bk].rock) || { desert: '#b08a5a', tundra: '#9aa8b4', ash: '#3a2f2c', swamp: '#5a6048', forest: '#6e7068', plains: '#808078', high: '#74766e' }[BB(bk)];
  _spireCol = DG_SPIRE[bk] || (BB(bk) === 'desert' ? '#b08a5a' : (BIOMES[bk] && BIOMES[bk].rock) || '#8a8a84');
  _grassCol = DG_GRASS[bk] || (BIOMES[bk] && BIOMES[bk].grass) || { forest: '#4a8a3a', plains: '#8ab04a', swamp: '#6a8a3a', desert: '#b8a460', tundra: '#a8c0b0', ash: '#5a4a38', high: '#7a9a60' }[BB(bk)];
}
const PROPS_BY_BIOME = {
  forest: { oak: 6, pine: 3, rock: 1, log: 0.6, tuft: 4, mush: 0.4 },
  plains: { oak: 0.6, rock: 0.6, tuft: 9 },
  desert: { cactus: 1.2, rock: 1, spire: 0.5, bones: 0.3 },
  tundra: { snowpine: 4, ice: 1.2, rock: 0.8 },
  swamp: { dead: 3, mush: 1.5, tuft: 5, log: 0.5 },
  ash: { spike: 3, rock: 1.4 },
  high: { boulder: 1, pine: 1.2, rock: 1.4, cliff: 0.1 },
  jungle: { oak: 9, mush: 1.2, tuft: 6, log: 1, rock: 0.4 },
  autumn: { oak: 7, log: 1, tuft: 3, rock: 0.8, mush: 0.6 },
  bloom: { oak: 1.4, tuft: 12, mush: 1.4, rock: 0.3 },
  badlands: { spire: 2.2, rock: 2, bones: 0.6, cactus: 0.4 },
  glacier: { ice: 4, rock: 0.6, snowpine: 0.6 },
  blight: { dead: 4, mush: 3, spike: 0.6, tuft: 2 },
  crystal: { ice: 2.4, spire: 1.4, boulder: 0.8, rock: 0.8 },
};

// ---------- terrain chunks ----------
const chunks = new Map();
let terrainMat = null, propMat = null;
function buildChunk(cx, cz) {
  const ox = cx * CH + CH / 2, oz = cz * CH + CH / 2;
  const geo = new THREE.PlaneGeometry(CH, CH, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const nor = new Float32Array(pos.count * 3);
  const cache = {};
  const bcol = (bk) => cache[bk] || (cache[bk] = [hexRgb(BIOMES[bk].g[0]), hexRgb(BIOMES[bk].g[1])]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + ox, z = pos.getZ(i) + oz;
    const h = heightAt(x, z);
    pos.setY(i, h);
    const dx = heightAt(x + 1.2, z) - heightAt(x - 1.2, z), dz = heightAt(x, z + 1.2) - heightAt(x, z - 1.2);
    const nl = Math.hypot(dx, 2.4, dz);
    nor[i * 3] = -dx / nl; nor[i * 3 + 1] = 2.4 / nl; nor[i * 3 + 2] = -dz / nl;
    // blended biome colour
    let r = 0, g = 0, b = 0;
    const nn = NZ.c.fbm(x * 0.05, z * 0.05, 2) * 0.5 + 0.5;
    const offs = [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]];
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
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const mesh = new THREE.Mesh(geo, terrMat(biomeAt(ox + 30, oz + 30)));
  mesh.position.set(ox, 0, oz);
  const group = new THREE.Group();
  group.add(mesh);
  // props
  const rng = new RNG(WORLD_SEED + '|chunk|' + cx + ',' + cz);
  const items = [], colliders = [];
  const cmid = biomeAt(ox, oz);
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
  }
  if (items.length) {
    const pm = propMesh(items);
    group.add(pm);
  }
  // roaming monster packs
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
function updateChunks(px, pz, budget) {
  const ccx = Math.floor(px / CH), ccz = Math.floor(pz / CH);
  const R = G.inArena ? 0 : 3;
  const want = [];
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) want.push([ccx + i, ccz + j, i * i + j * j]);
  want.sort((a, b) => a[2] - b[2]);
  let built = 0;
  for (const w of want) {
    const k = w[0] + ',' + w[1];
    if (chunks.has(k)) continue;
    if (built >= budget) break;
    const c = buildChunk(w[0], w[1]);
    chunks.set(k, c);
    G.world.add(c.group);
    for (const p of c.packs) spawnPack(p, c);
    built++;
  }
  for (const [k, c] of chunks) {
    if (Math.abs(c.cx - ccx) > 4 || Math.abs(c.cz - ccz) > 4) {
      G.world.remove(c.group);
      c.group.traverse((o) => { if (o.geometry && o.geometry !== GEO.box) o.geometry.dispose(); });
      for (const p of c.packs) removePack(p);
      chunks.delete(k);
    }
  }
}
function clearChunks() {
  for (const [k, c] of chunks) {
    G.world.remove(c.group);
    c.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    for (const p of c.packs) removePack(p);
  }
  chunks.clear();
}
function collideWorld(pos, r) {
  if (typeof collideLandmarks === 'function') collideLandmarks(pos, r);
  const cx = Math.floor(pos.x / CH), cz = Math.floor(pos.z / CH);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const c = chunks.get((cx + i) + ',' + (cz + j));
    if (!c) continue;
    for (const o of c.colliders) {
      const dx = pos.x - o.x, dz = pos.z - o.z, rr = o.r + r;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = o.x + (dx / d) * rr; pos.z = o.z + (dz / d) * rr; }
    }
  }
}
