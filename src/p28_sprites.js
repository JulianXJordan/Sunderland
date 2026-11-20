// ---------- painted sprites that always face the player: trees, fungi, shards, flora, and birds overhead ----------
let spriteMat = null, spriteDepth = null;
const SPR_T = { value: 0 };
const SOFT = { tuft: 1, fern: 1, flower: 1, reed: 1 };
// kind -> [min height, max height, width/height]
const SPK = { oak: [8, 11, 1], pine: [10, 14, 0.66], snowpine: [10, 14, 0.66], dead: [6, 8.5, 0.95], cactus: [3.2, 4.6, 0.7], mush: [1.8, 3, 1], spike: [3.4, 5.2, 0.95], spire: [7, 11, 0.9], ice: [2.6, 4.2, 0.95], fern: [1.2, 1.9, 1.1], flower: [0.9, 1.4, 1.1], reed: [1.8, 2.6, 1] };
let _propBk = 'forest';
function spriteTile(kind, rng) {
  const bk = _propBk, base = BB(bk), dg = BIOMES[bk] && BIOMES[bk].dg;
  if (kind === 'oak') return bk === 'autumn' ? 'autumn' : bk === 'bloom' ? 'blossom' : bk === 'jungle' ? 'jungle' : base === 'swamp' ? 'jungle' : 'oak';
  if (kind === 'mush') return base === 'swamp' || bk === 'crystal' || dg ? 'glowmush' : 'mush';
  if (kind === 'spike') return bk === 'crystal' || dg || base === 'ash' ? 'crystal' : 'spire';
  if (kind === 'flower') return 'flowers';
  if (kind === 'reed') return 'reeds';
  return kind;
}
function spritesOn() { return !!(G.assetsOk && ASSET.sprites && spriteMat); }
function spriteItem(kind, x, y, z, s, rng) {
  const d = SPK[kind], name = spriteTile(kind, rng), ti = ASSET.sprites.names.indexOf(name);
  const h = (d[0] + (d[1] - d[0]) * rng.next()) * (0.75 + s * 0.25), w = h * d[2], k = 0.86 + rng.next() * 0.22;
  const tint = kind === 'spike' && name === 'crystal' ? hexRgb(EL[G.chapterInfo ? G.chapterInfo.cal.el : 'void'].c).map((v) => 0.55 + v * 0.75) : [k, k, k];
  return { ph: 's', sp: { x, y: y - h * 0.015, z, w, h, ti: Math.max(0, ti), flip: rng.next() < 0.5, c: tint } };
}
function installSprites() { // wrap the prop builder: same footprint and collider, painted card instead of cones
  const base = propItems;
  propItems = function (kind, x, y, z, s, rng) {
    if (SOFT[kind] && kind !== 'tuft') return spritesOn() ? { items: [spriteItem(kind, x, y, z, s, rng)], r: 0 } : base('tuft', x, y, z, s, rng);
    const res = base(kind, x, y, z, s, rng);
    if (SPK[kind] && spritesOn()) res.items = [spriteItem(kind, x, y, z, s, rng)];
    return res;
  };
  const pal = setPropPalette;
  setPropPalette = function (bk) { _propBk = bk; return pal(bk); };
  Object.assign(PROPS_BY_BIOME.forest, { fern: 5, flower: 1.2 }); Object.assign(PROPS_BY_BIOME.plains, { flower: 5, fern: 0.6 }); Object.assign(PROPS_BY_BIOME.swamp, { reed: 6, fern: 2 });
  Object.assign(PROPS_BY_BIOME.jungle, { fern: 8, flower: 2 }); Object.assign(PROPS_BY_BIOME.autumn, { fern: 3 }); Object.assign(PROPS_BY_BIOME.bloom, { flower: 10 }); Object.assign(PROPS_BY_BIOME.blight, { reed: 3 }); Object.assign(PROPS_BY_BIOME.high, { flower: 0.8 });
}
function spriteGeo(items) {
  const n = items.length, P = new Float32Array(n * 18), O = new Float32Array(n * 12), U = new Float32Array(n * 12), C = new Float32Array(n * 18), N = new Float32Array(n * 18);
  const corner = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]];
  for (let i = 0; i < n; i++) {
    const s = items[i].sp, col = s.ti % 4, row = Math.floor(s.ti / 4), u0 = col / 4 + 0.003, u1 = (col + 1) / 4 - 0.003, v0 = 1 - (row + 1) / 4 + 0.003, v1 = 1 - row / 4 - 0.003;
    for (let k = 0; k < 6; k++) {
      const c = corner[k], o = i * 6 + k;
      P[o * 3] = s.x; P[o * 3 + 1] = s.y; P[o * 3 + 2] = s.z;
      O[o * 2] = c[0] * s.w * 0.5; O[o * 2 + 1] = c[1] * s.h;
      const uu = c[0] < 0 ? 0 : 1; U[o * 2] = (s.flip ? 1 - uu : uu) ? u1 : u0; U[o * 2 + 1] = c[1] ? v1 : v0;
      C[o * 3] = s.c[0]; C[o * 3 + 1] = s.c[1]; C[o * 3 + 2] = s.c[2];
      N[o * 3 + 1] = 1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aOff', new THREE.BufferAttribute(O, 2)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}
function billboardPatch(sh) {
  sh.uniforms.uT = SPR_T;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aOff;\nuniform float uT;')
    .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position);\n{ vec3 bR = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]) + vec3(0.00001, 0.0, 0.0)); vec3 wc = (modelMatrix * vec4(position, 1.0)).xyz; float sw = sin(uT * 1.3 + wc.x * 0.31 + wc.z * 0.23) * aOff.y * 0.014; transformed += bR * (aOff.x + sw) + vec3(0.0, aOff.y, 0.0); }');
}
function initSprites() {
  try {
    if (!ASSET.sprites) return;
    const map = dataTex(ASSET.sprites.rgb), al = dataTex(ASSET.sprites.a);
    const o = { vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 };
    if (map) o.map = map; if (al) o.alphaMap = al;
    spriteMat = typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial(o) : new THREE.MeshLambertMaterial(o);
    spriteMat.userData = spriteMat.userData || {}; spriteMat.userData.keep = true;
    spriteMat.onBeforeCompile = billboardPatch;
    if (typeof THREE.MeshDepthMaterial === 'function' && THREE.RGBADepthPacking !== undefined) {
      const dp = { depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 }; if (map) dp.map = map; if (al) dp.alphaMap = al;
      spriteDepth = new THREE.MeshDepthMaterial(dp); spriteDepth.onBeforeCompile = billboardPatch;
    }
    installSprites();
  } catch (e) { spriteMat = null; }
}
function spriteMesh(items) {
  const m = new THREE.Mesh(spriteGeo(items), spriteMat);
  m.frustumCulled = false; m.userData.sprite = true;
  if (spriteDepth) m.customDepthMaterial = spriteDepth;
  return m;
}
// ----- birds: small flocks wheeling overhead by day -----
function initBirds() {
  G.birds = [];
  try {
    if (typeof THREE.Sprite !== 'function' || typeof THREE.CanvasTexture !== 'function') return;
    const tex = [0, 1].map((f) => {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const c = cv.getContext('2d'); if (!c || !c.quadraticCurveTo) return null;
      c.strokeStyle = '#1a1c22'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
      if (f) { c.moveTo(4, 8); c.quadraticCurveTo(20, 6, 32, 18); c.quadraticCurveTo(44, 6, 60, 8); } else { c.moveTo(6, 24); c.quadraticCurveTo(20, 12, 32, 16); c.quadraticCurveTo(44, 12, 58, 24); }
      c.stroke(); return new THREE.CanvasTexture(cv);
    });
    if (!tex[0] || !tex[1]) return;
    G.birdTex = tex;
    for (let f = 0; f < 3; f++) {
      const flock = { a: Math.random() * TAU, r: 45 + Math.random() * 60, y: 26 + Math.random() * 26, sp: (0.05 + Math.random() * 0.05) * (Math.random() < 0.5 ? -1 : 1), list: [] };
      const n = 4 + Math.floor(Math.random() * 6);
      for (let i = 0; i < n; i++) {
        const mt = new THREE.SpriteMaterial({ map: tex[0], transparent: true, fog: true, depthWrite: false });
        const s = new THREE.Sprite(mt); s.scale.set(2.6, 1.3, 1);
        const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
        flock.list.push({ s, ox: -row * 2.6, oz: side * row * 2.2, ph: Math.random() * 6 });
        G.scene.add(s);
      }
      G.birds.push(flock);
    }
  } catch (e) { G.birds = []; }
}
function tickSprites(dt) {
  SPR_T.value = G.time || 0;
  tickHorizon();
  if (!G.birds) { if (G.scene && G.camera) initBirds(); else return; }
  if (!G.birds.length) return;
  const show = !underground() && dayK() > 0.35 && !(G.wx && (G.wx.type === 'storm' || G.wx.type === 'fog') && G.wx.cur > 0.5), cp = G.camera.position;
  for (const f of G.birds) {
    f.a += f.sp * dt;
    const cx = cp.x + Math.cos(f.a) * f.r, cz = cp.z + Math.sin(f.a) * f.r, hx = -Math.sin(f.a) * Math.sign(f.sp), hz = Math.cos(f.a) * Math.sign(f.sp);
    for (const b of f.list) {
      b.s.visible = show; if (!show) continue;
      b.s.position.set(cx + hx * b.ox - hz * b.oz, cp.y + f.y + Math.sin(G.time * 0.7 + b.ph) * 0.8, cz + hz * b.ox + hx * b.oz);
      b.s.material.map = G.birdTex[Math.floor(G.time * 5 + b.ph) % 2];
    }
  }
}
// ----- the horizon: three ranks of broken peaks painted around the world, tinted by the fog -----
function initHorizon() {
  G.horizon = null;
  try {
    if (!ASSET.horizon || typeof THREE.CylinderGeometry !== 'function') return;
    const t = dataTex(ASSET.horizon, true); if (!t) return;
    t.repeat.set(2, 1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(900, 900, 250, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.renderOrder = -5; m.frustumCulled = false; m.userData.noShadow = true;
    G.scene.add(m); G.horizon = m;
  } catch (e) { G.horizon = null; }
}
function tickHorizon() {
  if (G.horizon === undefined) { if (G.scene && G.camera) initHorizon(); else return; }
  const h = G.horizon; if (!h) return;
  h.visible = !underground();
  if (!h.visible) return;
  const cp = G.camera.position, f = G.scene.fog;
  h.position.set(cp.x, cp.y + 62, cp.z);
  if (f && f.color && h.material.color && h.material.color.copy) { h.material.color.copy(f.color); if (h.material.color.multiplyScalar) h.material.color.multiplyScalar(1.05); }
}
