// ---------- a more cinematic look: moonlit nights, mountains on the horizon, graded colour, grounded creatures, real shrubs ----------
const LOOKQ = () => (G.gfx === undefined ? SMQ : G.gfx);

// ===== moonlit nights: a deep blue sky and cool, readable moonlight instead of murk =====
{
  const gs = gradeSky;
  gradeSky = function (c) {
    const o = gs(c); if (underground()) return o;
    const n = 1 - dayK(), g = G.wx ? G.wx.cur * (WX_GLOOM[G.wx.type] || 0) : 0, k = n * (1 - g * 0.6);
    const add = (a, v) => [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k];
    return { top: add(o.top, [0.012, 0.03, 0.1]), bot: add(o.bot, [0.06, 0.09, 0.19]), fog: add(o.fog, [0.05, 0.075, 0.15]) };
  };
  const ts = tickSky;
  tickSky = function (dt) {
    ts(dt);
    if (underground() || !G.sun) return;
    const n = 1 - dayK(), g = G.wx ? G.wx.cur * (WX_GLOOM[G.wx.type] || 0) : 0, k = n * (1 - g * 0.5);
    if (k <= 0.001) return;
    G.sun.intensity += 0.38 * k;
    G.hemi.intensity += 0.16 * k;
    if (G.sun.color && G.sun.color.setRGB) G.sun.color.setRGB(lerp(G.sun.color.r, 0.62, k), lerp(G.sun.color.g, 0.74, k), lerp(G.sun.color.b, 1.0, k));
    if (G.hemi.color && G.hemi.color.setRGB) G.hemi.color.setRGB(lerp(0.81, 0.45, k), lerp(0.86, 0.56, k), lerp(0.94, 0.85, k));
  };
}

// ===== mountains: two ranges on the horizon, lit from above and fading into the haze =====
function rangeGeo(R, base, hmin, hmax, seed, rows) {
  const N = 220, rng = new RNG(seed), ph = [rng.range(0, 9), rng.range(0, 9), rng.range(0, 9), rng.range(0, 9)];
  const H = (a) => { let h = 0.5 + 0.28 * Math.sin(a * 3 + ph[0]) + 0.18 * Math.sin(a * 7 + ph[1]) + 0.1 * Math.abs(Math.sin(a * 17 + ph[2])) + 0.06 * Math.sin(a * 41 + ph[3]); h += 0.18 * Math.max(0, Math.sin(a * 5 + ph[1] * 2)) ** 3; return hmin + (hmax - hmin) * Math.max(0, Math.min(1.3, h)); };
  const P = [], C = [];
  const pt = (a, t) => { const h = H(a), y = base + h * t; const r = R + Math.sin(a * 11 + ph[0]) * 18; return [Math.cos(a) * r, y, Math.sin(a) * r, t, h]; };
  const shade = (a, t, h) => { const ridge = 0.5 + 0.5 * Math.sin(a * 23 + Math.floor(t * 4) * 1.7); const lit = 0.55 + 0.45 * t + ridge * 0.12 * t; const snow = h > hmax * 0.82 && t > 0.8 ? 0.35 : 0; return Math.min(1.25, lit + snow); };
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
    for (let j = 0; j < rows; j++) {
      const t0 = j / rows, t1 = (j + 1) / rows;
      const q = [pt(a0, t0), pt(a1, t0), pt(a1, t1), pt(a0, t1)];
      for (const id of [0, 2, 1, 0, 3, 2]) { const v = q[id]; P.push(v[0], v[1], v[2]); const s = shade(id === 1 || id === 2 ? a1 : a0, v[3], v[4]); C.push(s, s, s); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
function mountainsInit() {
  if (G.mtns || !G.scene || typeof THREE.MeshBasicMaterial !== 'function') return;
  const grp = new THREE.Group(); grp.renderOrder = -0.6;
  const mk = (R, base, hmin, hmax, seed) => { const m = new THREE.Mesh(rangeGeo(R, base, hmin, hmax, seed, 5), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.renderOrder = -0.6; m.frustumCulled = false; grp.add(m); return m; };
  G.mtns = { grp, far: mk(1000, -90, 70, 260, 'mtnfar'), near: mk(880, -70, 40, 150, 'mtnnear') };
  G.scene.add(grp);
}
function mountainsTick() {
  const M = G.mtns; if (!M || !G.camera) return;
  const ug = underground(), bk = G.inArena ? G.encBiome : (G.curBiome || 'plains'), flat = BB(bk || 'plains') === 'plains' || BB(bk || '') === 'swamp';
  M.grp.visible = !ug && !G.sail;
  if (!M.grp.visible) return;
  M.grp.position.set(G.camera.position.x, Math.max(G.camera.position.y, WL + 2) - 6, G.camera.position.z);
  M.near.visible = !flat;
  const f = G.scene.fog ? G.scene.fog.color : { r: 0.6, g: 0.65, b: 0.7 }, sky = G.sky && G.sky.userData.shader ? G.sky.userData.shader.uniforms.cTop.value : f, L = G.sun ? Math.min(1.4, G.sun.intensity) : 1, sc = G.sun ? G.sun.color : { r: 1, g: 1, b: 1 };
  // the far range is almost haze; the near range is darker and takes a little of the sun or moon on its peaks
  M.far.material.color.setRGB(lerp(f.r, sky.r, 0.3) * 0.86 + sc.r * 0.04 * L, lerp(f.g, sky.g, 0.3) * 0.88 + sc.g * 0.04 * L, lerp(f.b, sky.b, 0.3) * 0.94 + sc.b * 0.05 * L);
  M.near.material.color.setRGB(f.r * 0.64 + sc.r * 0.05 * L, f.g * 0.66 + sc.g * 0.05 * L, f.b * 0.74 + sc.b * 0.06 * L);
}

// ===== round, soft particles (they were drawn as hard squares) =====
let DOT_TEX = null;
function dotTex() {
  if (DOT_TEX || typeof document === 'undefined' || !document.createElement) return DOT_TEX;
  try { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); if (!x) return null; const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); DOT_TEX = new THREE.CanvasTexture(c); } catch (e) { DOT_TEX = null; }
  return DOT_TEX;
}
function roundPoints() {
  const t = dotTex(); if (!t) return;
  for (const P of [G.amb && G.amb.pts, G.cpart && G.cpart.pts]) { if (!P || !P.material || P.material.map === t) continue; P.material.map = t; P.material.depthWrite = false; P.material.transparent = true; P.material.size *= 1.6; P.material.needsUpdate = true; }
}

// ===== grounded creatures: a soft contact shadow under every fighter =====
let BLOB_TEX = null, BLOB_MAT = null; const FOOT = new Map();
function blobMat() {
  if (BLOB_MAT) return BLOB_MAT;
  let tex = null;
  try { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.55, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(c); } catch (e) {}
  BLOB_MAT = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: tex ? 0.85 : 0.3, depthWrite: false, map: tex || null });
  if (THREE.PolygonOffset !== undefined) {} BLOB_MAT.polygonOffset = true; BLOB_MAT.polygonOffsetFactor = -2;
  return BLOB_MAT;
}
function footTick() {
  if (!G.combatGroup || LOOKQ() < 1) { for (const [, m] of FOOT) if (m.parent) m.parent.remove(m); FOOT.clear(); return; }
  const live = new Set();
  const list = G.state === 'combat' || G.state === 'victory' ? (G.enemies || []).concat(G.allies || []) : [];
  for (const e of list) {
    if (!e || e.dead || !e.pos) continue; live.add(e);
    let m = FOOT.get(e);
    if (!m) { m = new THREE.Mesh(GEO.disc || new THREE.CircleGeometry(1, 20), blobMat()); m.rotation.x = -Math.PI / 2; m.userData.noShadow = true; m.renderOrder = 1; G.combatGroup.add(m); FOOT.set(e, m); }
    const r = Math.max(0.6, (e.r || 0.8) * 1.25), gy = groundY(e.pos.x, e.pos.z), lift = Math.max(0, (e.pos.y || gy) - gy);
    m.position.set(e.pos.x, gy + 0.06, e.pos.z); m.scale.set(r, r, r); m.material.opacity = Math.max(0.15, 0.85 - lift * 0.15);
  }
  for (const [e, m] of FOOT) if (!live.has(e)) { if (m.parent) m.parent.remove(m); FOOT.delete(e); }
}

// ===== real shrubs in the dry lands, so the dunes are not only painted reeds =====
CFL.xshrub = (A, s, r) => {
  const dry = r.chance(0.5), wood = dry ? '#6a5236' : '#4a3a28', leaf = dry ? (r.chance(0.5) ? '#8a7a48' : '#7a6a3a') : (r.chance(0.5) ? '#4f5a2e' : '#5a6436');
  const n = r.int(7, 11);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r.range(-0.3, 0.3), tilt = r.range(0.5, 1.0), L = r.range(0.7, 1.3) * s;
    A(GEO.cyl8, Math.cos(a) * L * 0.25 * Math.sin(tilt), L * 0.45, Math.sin(a) * L * 0.25 * Math.sin(tilt), 0.05 * s, L, 0.05 * s, wood, Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    const tx = Math.cos(a) * L * 0.55 * Math.sin(tilt), tz = Math.sin(a) * L * 0.55 * Math.sin(tilt), ty = L * Math.cos(tilt) * 0.85;
    for (let k = 0; k < 2; k++) A(GEO.sph, tx + r.range(-0.15, 0.15) * s, ty + r.range(-0.1, 0.12) * s, tz + r.range(-0.15, 0.15) * s, r.range(0.28, 0.45) * s, r.range(0.2, 0.32) * s, r.range(0.28, 0.45) * s, leaf);
  }
  A(GEO.sph, 0, 0.12 * s, 0, 0.9 * s, 0.35 * s, 0.9 * s, leaf);
  return 0;
};
CFL.xdrygrass = (A, s, r) => { const n = r.int(9, 14), c = r.chance(0.5) ? '#b8a060' : '#a89050'; for (let i = 0; i < n; i++) { const a = r.range(0, TAU), d = r.range(0, 0.35) * s, h = r.range(0.5, 1.1) * s; A(GEO.cone4, Math.cos(a) * d, h / 2, Math.sin(a) * d, 0.05 * s, h, 0.03 * s, c, Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35); } return 0; };
for (const [bk, w] of [['desert', { xshrub: 1.6, xdrygrass: 1.4 }], ['badlands', { xshrub: 1.4, xdrygrass: 1 }], ['plains', { xshrub: 0.5, xdrygrass: 0.6 }], ['high', { xshrub: 0.6 }], ['autumn', { xshrub: 0.5 }], ['ash', { xdrygrass: 0.4 }]]) if (PROPS_BY_BIOME[bk]) { Object.assign(PROPS_BY_BIOME[bk], w); if (typeof PROPS_ORIG !== 'undefined' && PROPS_ORIG[bk]) Object.assign(PROPS_ORIG[bk], w); }

// ===== environment reflections follow the hour, so metal is not lit by noon at midnight =====
{
  const er = envRefresh;
  envRefresh = function () {
    if (!surfOn() || !G.renderer || !G.scene || typeof THREE.PMREMGenerator !== 'function' || !G.skyCur) return er();
    try {
      const c = gradeSky(G.skyCur), es = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 24, 12), cols = [], P = geo.attributes.position, d = dayK();
      const B = (G.curBiome && BIOMES[G.curBiome]) || {}, gr = hexRgb((B.g && B.g[0]) || '#4a5a3a').map((v) => v * (0.25 + 0.6 * d));
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10, col = y > 0 ? c.top.map((v, j) => lerp(c.fog[j], v, Math.min(1, y * 1.6))) : gr.map((v, j) => lerp(c.fog[j], v, Math.min(1, -y * 3))); cols.push(col[0] * 0.6, col[1] * 0.6, col[2] * 0.6); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      es.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      const lum = 0.25 + d * 0.75, sun = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(lum, lum * (d > 0.5 ? 0.96 : 1), lum * (d > 0.5 ? 0.88 : 1.1)) })); const sd = G.sunDir || { x: 0.5, y: 0.8, z: 0.3 }; sun.position.set(sd.x * 8, sd.y * 8, sd.z * 8); es.add(sun);
      G._pmrem = G._pmrem || new THREE.PMREMGenerator(G.renderer);
      const rt = G._pmrem.fromScene(es, 0.04);
      if (G._envRT) G._envRT.dispose();
      G._envRT = rt; G.scene.environment = rt.texture; geo.dispose();
    } catch (e) { return er(); }
  };
}

// ===== one tick for all of it =====
{
  const tg = tickGfx;
  tickGfx = function (dt) {
    tg(dt);
    try {
      if (!G.mtns) mountainsInit();
      mountainsTick(); roundPoints(); footTick();
      // re-light the reflections as the hour turns
      G._envHour = (G._envHour || 0) - dt; if (G._envHour <= 0) { G._envHour = 25; if (surfOn()) G._envT = Math.max(G._envT || 0, 0.05); }
    } catch (e) {}
  };
}

// ===== post-processing, robust version: draw the world into a render target, then glow + grade it onto the screen =====
{
  let _vs = null;
  const scnRT = (w, h) => {
    if (PPX.scn && PPX.scn.width === w && PPX.scn.height === h) return PPX.scn;
    if (PPX.scn) PPX.scn.dispose();
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false };
    const ms = G.renderer.capabilities && G.renderer.capabilities.isWebGL2 && typeof THREE.WebGLMultisampleRenderTarget === 'function';
    PPX.scn = ms ? new THREE.WebGLMultisampleRenderTarget(w, h, o) : new THREE.WebGLRenderTarget(w, h, o);
    if (ms) PPX.scn.samples = 4;
    PPX.scn.texture.generateMipmaps = false;
    return PPX.scn;
  };
  ppBloom = function () {
    const r = G.renderer; if (!_vs) _vs = new THREE.Vector2();
    r.getDrawingBufferSize(_vs);
    const w = _vs.x | 0, h = _vs.y | 0; if (w < 8 || h < 8) { r.render(G.scene, G.camera); return; }
    ppSize(w, h);
    const S = scnRT(w, h);
    r.setRenderTarget(S); r.render(G.scene, G.camera);
    const [a, b, c, d] = PPX.rt, M = PPX.mats, ac = r.autoClear;
    M.bright.uniforms.tS.value = S.texture; M.bright.uniforms.th.value = G.state === 'combat' ? 0.78 : 0.83; ppPass(M.bright, a);
    M.blur.uniforms.tS.value = a.texture; M.blur.uniforms.dir.value.set(1 / a.width, 0); ppPass(M.blur, b);
    M.blur.uniforms.tS.value = b.texture; M.blur.uniforms.dir.value.set(0, 1 / a.height); ppPass(M.blur, a);
    M.blur.uniforms.tS.value = a.texture; M.blur.uniforms.dir.value.set(1.6 / c.width, 0); ppPass(M.blur, c);
    M.blur.uniforms.tS.value = c.texture; M.blur.uniforms.dir.value.set(0, 1.6 / c.height); ppPass(M.blur, d);
    const U = M.add.uniforms;
    U.tS.value = S.texture; U.tA.value = a.texture; U.tB.value = d.texture; U.k.value = G.gfx >= 2 ? 0.62 : 0.5;
    U.night.value = !underground() ? 1 - dayK() : 0; U.vig.value = G.state === 'combat' ? 0.36 : 0.3;
    r.autoClear = true; ppPass(M.add, null); r.autoClear = ac;
  };
  renderMain = function () {
    const r = G.renderer;
    if (!(G.gfx >= 1) || PPX.fail > 2 || G.noPost || !ppInit()) { if (r.setRenderTarget) r.setRenderTarget(null); r.render(G.scene, G.camera); return; }
    try { ppBloom(); } catch (e) { PPX.fail++; try { r.setRenderTarget(null); r.autoClear = true; r.render(G.scene, G.camera); } catch (er) {} }
  };
}
