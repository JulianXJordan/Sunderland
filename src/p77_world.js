// ---------- the world gets the same care: a painted sky with clouds and stars, living fire, and proper houses ----------

// ===== sky: per-pixel gradient, sun halo, drifting clouds and a night full of stars =====
const SKY_V = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_F = [
  'uniform vec3 cTop; uniform vec3 cBot; uniform vec3 sunD; uniform vec3 cCloud; uniform float gk; uniform float tm; uniform float night; uniform float cloudK;',
  'varying vec3 vDir;',
  'float skh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
  'float skn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(skh(i), skh(i + vec2(1.0, 0.0)), f.x), mix(skh(i + vec2(0.0, 1.0)), skh(i + vec2(1.0, 1.0)), f.x), f.y); }',
  'float skf(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * skn(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }',
  'void main(){',
  '  vec3 d = normalize(vDir);',
  '  float t = smoothstep(-0.05, 0.75, d.y);',
  '  vec3 c = mix(cBot, cTop, t);',
  '  float dd = max(dot(d, sunD), 0.0);',
  '  c += (pow(dd, 900.0) * 2.2 + pow(dd, 24.0) * 0.22 + pow(dd, 4.0) * 0.05) * gk * vec3(1.0, 0.92, 0.72);',
  '  if (night > 0.01 && d.y > 0.0) {',
  '    vec3 bn = normalize(vec3(0.35, 0.25, 0.9)); float band = exp(-pow(dot(d, bn), 2.0) * 9.0);',
  '    vec2 bu = vec2(atan(d.z, d.x) * 3.0, d.y * 6.0); float dust = skf(bu * 2.2) * 0.7 + skf(bu * 6.0) * 0.3; float lane = smoothstep(0.45, 0.75, skf(bu * 3.0 + 7.0));',
  '    c += vec3(0.55, 0.6, 0.85) * band * smoothstep(0.35, 0.85, dust) * (1.0 - lane * 0.7) * 0.22 * night * smoothstep(0.0, 0.35, d.y);',
  '    vec3 q = floor(d * 760.0); float s = fract(sin(dot(q, vec3(12.9898, 78.233, 45.164))) * 43758.5453); float dens = 0.9986 - band * 0.0028;',
  '    vec3 sc = fract(d * 760.0) - 0.5; float core = smoothstep(0.5, 0.0, length(sc.xy + sc.z * 0.5));',
  '    float st = step(dens, s) * core * night * smoothstep(0.0, 0.25, d.y);',
  '    c += mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), fract(s * 91.0)) * st * (0.7 + 0.3 * sin(tm * 2.5 + s * 60.0)) * (0.6 + fract(s * 37.0) * 1.2);',
  '  }',
  '  if (d.y > 0.01) {',
  '    vec2 uv = d.xz / (d.y + 0.15) * 1.3 + vec2(tm * 0.006, tm * 0.0025);',
  '    float cl = skf(uv * 1.2) * 0.75 + skf(uv * 3.1 + 4.0) * 0.25;',
  '    float cov = smoothstep(0.62 - cloudK * 0.28, 0.92 - cloudK * 0.15, cl) * smoothstep(0.01, 0.22, d.y);',
  '    float lit = 0.55 + 0.45 * smoothstep(0.4, 0.9, skf(uv * 1.2 + sunD.xz * 0.15));',
  '    vec3 cc = cCloud * lit + vec3(1.0, 0.85, 0.65) * pow(dd, 6.0) * 0.5 * gk;',
  '    c = mix(c, cc, cov * 0.85);',
  '  }',
  '  gl_FragColor = vec4(c, 1.0);',
  '  #include <tonemapping_fragment>',
  '  #include <encodings_fragment>',
  '}',
].join('\n');
function skyShaderInit() {
  if (!G.sky || G.sky.userData.shader || typeof THREE.ShaderMaterial !== 'function' || SMQ < 1) return;
  try {
    const m = new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { cTop: { value: new THREE.Color() }, cBot: { value: new THREE.Color() }, sunD: { value: new THREE.Vector3(0, 1, 0) }, cCloud: { value: new THREE.Color(1, 1, 1) }, gk: { value: 1 }, tm: { value: 0 }, night: { value: 0 }, cloudK: { value: 0.4 } } });
    const old = G.sky.geometry;
    G.sky.geometry = new THREE.SphereGeometry(1100, 48, 24);
    G.sky.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(G.sky.geometry.attributes.position.count * 3), 3));
    G.sky.material = m; G.sky.userData.shader = m;
    if (old && old.dispose) old.dispose();
  } catch (e) {}
}
{
  const as = applySky;
  applySky = function () {
    const U = G.sky && G.sky.userData.shader;
    if (!U) return as();
    if (!G.skyCur) return;
    const c = gradeSky(G.skyCur), f = new THREE.Color(c.fog[0], c.fog[1], c.fog[2]), gk = lerp(0.3, 1, dayK());
    G.scene.fog.color.copy(f); G.scene.background.copy(f);
    const u = U.uniforms; u.cTop.value.setRGB(c.top[0], c.top[1], c.top[2]); u.cBot.value.setRGB(c.bot[0], c.bot[1], c.bot[2]); u.gk.value = gk;
    if (G.sunDir) u.sunD.value.set(G.sunDir.x, G.sunDir.y, G.sunDir.z).normalize();
    const day = dayK(), wx = G.wx ? G.wx.cur : 0;
    u.night.value = clamp(1 - day * 1.6, 0, 1) * (1 - wx);
    u.cloudK.value = clamp(0.35 + wx * 0.65, 0, 1);
    // clouds take the light of the hour: white at noon, warm at dusk, slate at night
    const lum = 0.35 + day * 0.65, warm = typeof duskK === 'function' ? duskK() : 0;
    u.cCloud.value.setRGB(lerp(c.fog[0], 1, 0.55) * lum + warm * 0.25, lerp(c.fog[1], 1, 0.55) * lum + warm * 0.12, lerp(c.fog[2], 1, 0.55) * lum);
  };
  const ts = tickSky;
  tickSky = function (dt) { if (G.sky && !G.sky.userData.shader && !G._skyTried) { G._skyTried = 1; skyShaderInit(); } ts(dt); const U = G.sky && G.sky.userData.shader; if (U) { U.uniforms.tm.value = G.time || 0; G._skyU = (G._skyU || 0) - dt; if (G._skyU <= 0) { G._skyU = 0.5; applySky(); } } };
}

// ===== fire: layered flickering flames with embers instead of a single cone =====
const FIRES = new Set();
function fireMat(col, op) { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }); if (THREE.AdditiveBlending !== undefined) m.blending = THREE.AdditiveBlending; return m; }
function makeFire(s) {
  const g = new THREE.Group(), L = [];
  const layer = (col, op, r, h, n) => { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(GEO.cone, fireMat(col, op)); m.userData.base = [r * (0.7 + (i % 3) * 0.2), h * (0.7 + (i % 2) * 0.35)]; m.userData.ph = Math.random() * 10; m.userData.off = [Math.cos(i * 2.4) * r * 0.35, Math.sin(i * 2.4) * r * 0.35]; g.add(m); L.push(m); } };
  layer(0xff5a10, 0.55, 1.0 * s, 1.8 * s, 5); layer(0xffa030, 0.65, 0.7 * s, 1.4 * s, 4); layer(0xfff0b0, 0.8, 0.35 * s, 0.9 * s, 2);
  const glow = new THREE.Mesh(GEO.sph, fireMat(0xff7a20, 0.18)); glow.scale.set(3.2 * s, 2.4 * s, 3.2 * s); glow.position.y = 0.6 * s; g.add(glow);
  const emb = []; for (let i = 0; i < 10; i++) { const e = new THREE.Mesh(GEO.box, fireMat(0xffb040, 0.9)); e.scale.setScalar(0.07 * s); e.userData.ph = Math.random(); e.userData.a = Math.random() * TAU; g.add(e); emb.push(e); }
  g.userData.fire = { L, emb, glow, s };
  return g;
}
function tickFires(dt) {
  const t = G.time || 0;
  for (const g of FIRES) {
    if (!g.parent) { FIRES.delete(g); continue; }
    const F = g.userData.fire;
    for (const m of F.L) { const p = m.userData.ph, b = m.userData.base, k = 1 + Math.sin(t * 11 + p) * 0.18 + Math.sin(t * 23 + p * 3) * 0.1; m.scale.set(b[0] * (1.05 - (k - 1) * 0.5), b[1] * k, b[0] * (1.05 - (k - 1) * 0.5)); m.position.set(m.userData.off[0] + Math.sin(t * 7 + p) * 0.05 * F.s, b[1] * k * 0.5, m.userData.off[1] + Math.cos(t * 6 + p) * 0.05 * F.s); m.rotation.y = t * 0.6 + p; }
    F.glow.material.opacity = 0.14 + Math.sin(t * 9) * 0.04;
    for (const e of F.emb) { const u = (t * 0.45 + e.userData.ph) % 1; e.position.set(Math.cos(e.userData.a + u * 3) * (0.3 + u * 0.6) * F.s, u * 3.6 * F.s, Math.sin(e.userData.a + u * 3) * (0.3 + u * 0.6) * F.s); e.material.opacity = (1 - u) * 0.9; e.rotation.set(u * 9, u * 7, 0); }
  }
}
// any old single-cone flame in a town, camp or city is replaced by a real fire
function fireUp(root) {
  if (!root || !root.children) return;
  for (const o of root.children.slice()) {
    if (o.isMesh && o.geometry === GEO.cone && o.material && o.material.color && !o.userData.fired && o.material.color.getHex && o.material.color.getHex() === 0xffa040) {
      o.userData.fired = 1; o.visible = false;
      const f = makeFire(Math.max(0.6, o.scale.x * 1.05)); f.position.set(o.position.x, o.position.y - o.scale.y * 0.5, o.position.z); o.parent.add(f); FIRES.add(f);
    }
  }
}
function scanFires() { if (!G.world) return; for (const c of G.world.children) { if (c.isGroup || c.type === 'Group') fireUp(c); } }

// ===== houses: stone footings, timber frames, glowing windows, gabled shingle roofs, chimneys =====
const HGLOW = []; // window panes and lanterns waiting to be added to the settlement being built
let HWIN_MAT = null;
const _hc = (c) => (typeof c === 'string' ? hexRgb(c) : c);
const gableGeo = () => cGeo('gable', () => flatGeo([-0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, 0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0, 1, -0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, 0.5, 0, 1, -0.5, 0, 1, 0.5]));
function manorItems(items, x, y, z, w, h, d, ry, wallC, roofC, rng, o) {
  o = o || {};
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs];
  const put = (geo, lx, ly, lz, sx, sy, sz, col, rx, rz, ph, list, yaw) => { const p = P(lx, ly, lz), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry + (yaw || 0), rz || 0, 'YXZ')); (list || items).push({ geo, m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(sx, sy, sz)), c: _hc(col), ph }); };
  const wall = _hc(wallC), roof = _hc(roofC), wood = jit(rng, hexRgb('#4a3426'), 0.08), stone = jit(rng, hexRgb('#7a766e'), 0.06);
  const stoneHouse = !!o.stone, rh = Math.max(1.8, d * 0.42) * (o.tallRoof || 1);
  // footing and walls
  put(GEO.box, 0, 0.0, 0, w + 0.4, 1.0, d + 0.4, stone);
  put(GEO.box, 0, h / 2 - 0.3, 0, w, h + 0.6, d, wall);
  // timber frame
  if (!stoneHouse) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(GEO.box, sx * (w / 2 + 0.02), h / 2, sz * (d / 2 + 0.02), 0.32, h, 0.32, wood, 0, 0, 'p');
    for (const sz of [-1, 1]) { put(GEO.box, 0, h - 0.1, sz * (d / 2 + 0.04), w + 0.1, 0.28, 0.26, wood, 0, 0, 'p'); put(GEO.box, 0, h * 0.48, sz * (d / 2 + 0.04), w, 0.2, 0.2, wood, 0, 0, 'p'); }
    for (const sx of [-1, 1]) { put(GEO.box, sx * (w / 2 + 0.04), h - 0.1, 0, 0.26, 0.28, d + 0.1, wood, 0, 0, 'p'); put(GEO.box, sx * (w / 2 + 0.04), h * 0.48, 0, 0.2, 0.2, d, wood, 0, 0, 'p'); }
    // braces beside the windows
    for (const sx of [-1, 1]) put(GEO.box, sx * w * 0.42, h * 0.74, -(d / 2 + 0.05), 0.16, h * 0.55, 0.14, wood, 0, sx * 0.6, 'p');
  } else for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(GEO.box, sx * (w / 2 + 0.05), h / 2, sz * (d / 2 + 0.05), 0.5, h + 0.2, 0.5, stone);
  // windows: frame, glowing pane, shutters and sill
  const shut = jit(rng, hexRgb(rng.pick(['#2f4a6a', '#6a2a24', '#3a5a3a', '#5a4a2a'])), 0.1);
  const win = (lx, lz, face) => {
    const wy = h * 0.62, fx = lx, fz = lz;
    const putF = (geo, a, b2, sx, sy, sz, col, ph, list) => { const lxx = face === 'x' ? fx : fx + a, lzz = face === 'x' ? fz + a : fz; put(geo, lxx, b2, lzz, face === 'x' ? sz : sx, sy, face === 'x' ? sx : sz, col, 0, 0, ph, list); };
    putF(GEO.box, 0, wy, 1.1, 1.15, 0.16, wood, 'p');
    putF(GEO.box, 0, wy, 0.86, 0.9, 0.2, [1, 0.8, 0.45], null, HGLOW);
    putF(GEO.box, 0, wy - 0.66, 1.3, 0.12, 0.3, stone);
    for (const s of [-1, 1]) putF(GEO.box, s * 0.86, wy, 0.48, 1.1, 0.1, shut, 'p');
  };
  const wn = w > 6.5 ? [-w * 0.3, w * 0.3] : [-w * 0.28, w * 0.28];
  for (const wx of wn) win(wx, -(d / 2 + 0.1), 'z');
  win(0, d / 2 + 0.1, 'z');
  for (const sx of [-1, 1]) win(sx * (w / 2 + 0.1), 0, 'x');
  // door with frame, step and a lantern
  put(GEO.box, 0, 1.2, -(d / 2 + 0.08), 1.7, 2.6, 0.22, wood, 0, 0, 'p');
  put(GEO.box, 0, 1.1, -(d / 2 + 0.14), 1.3, 2.3, 0.14, jit(rng, hexRgb('#5a3a24'), 0.1), 0, 0, 'p');
  put(GEO.box, 0, 0.1, -(d / 2 + 0.6), 2.0, 0.3, 0.9, stone);
  put(GEO.box, 1.05, 2.4, -(d / 2 + 0.3), 0.08, 0.5, 0.08, wood);
  put(GEO.box, 1.05, 2.05, -(d / 2 + 0.36), 0.28, 0.36, 0.28, [1, 0.75, 0.4], null, HGLOW);
  // gabled roof: two shingled slopes over the eaves, gable ends, a ridge beam
  const half = d / 2 + 0.7, slope = Math.hypot(half, rh), pitch = Math.atan2(rh, half);
  for (const sz of [-1, 1]) put(GEO.box, 0, h + rh / 2 + 0.05, sz * half / 2, w + 1.0, 0.24, slope + 0.1, roof, sz * pitch, 0, 'f');
  for (const sx of [-1, 1]) put(gableGeo(), sx * (w / 2 - 0.05), h - 0.05, 0, d, rh, 0.3, wall, 0, 0, null, null, Math.PI / 2);
  put(GEO.box, 0, h + rh + 0.12, 0, w + 1.1, 0.26, 0.34, [roof[0] * 0.7, roof[1] * 0.7, roof[2] * 0.7]);
  // chimney
  if (o.chimney !== false && rng.chance(0.75)) { const cx = w * 0.28 * (rng.chance(0.5) ? 1 : -1); put(GEO.box, cx, h + rh * 0.55, d * 0.15, 0.8, rh * 1.15 + 0.8, 0.8, stone); put(GEO.box, cx, h + rh * 1.15 + 0.45, d * 0.15, 1.0, 0.18, 1.0, jit(rng, stone, 0.05)); }
}
function flushHouseGlow(g) {
  if (!HGLOW.length) return;
  try {
    if (!HWIN_MAT) HWIN_MAT = new THREE.MeshBasicMaterial({ vertexColors: true });
    const m = new THREE.Mesh(mergeItems(HGLOW.splice(0)), HWIN_MAT); m.userData.noShadow = true; g.add(m);
  } catch (e) { HGLOW.length = 0; }
}
// windows warm up as the light fails
function tickWindows() { if (!HWIN_MAT) return; const day = typeof dayK === 'function' ? dayK() : 1, k = 0.28 + (1 - day) * 0.85; HWIN_MAT.color.setRGB(k, k, k); }
{
  const tg = tickGfx;
  tickGfx = function (dt) { tg(dt); try { tickFires(dt); tickWindows(); G._fireScan = (G._fireScan || 0) - dt; if (G._fireScan <= 0) { G._fireScan = 1.2; scanFires(); } } catch (e) {} };
  const ag = applyGfx;
  applyGfx = function () { ag(); skyShaderInit(); if (G.sky && G.sky.userData.shader && G.skyCur) applySky(); };
}
