// ---------- The calamity programme: Muse's per-calamity packages over the world (Landscape spec, "The calamity programme") ----------
// A package (assets/calamities/<key>/, listed in index.json) carries a ground overlay surface, a sky ramp and horizon band, optional sun
// or moon, the calamity palette (fog, sun, moon, water) and painted re-skins of the shared arena sets. The active calamity's package
// blends over the biome by strength: the calamity's base strength everywhere, rising to full toward the Herald's lair. Anything a
// package lacks keeps today's coded calamity look, so each package works on its own the moment it merges. One package is loaded
// at a time. Medium and High only; Low and the canon world keep the coded look.
const CALX = {
  idx: null, ist: 0, key: null, st: {}, pk: {}, k: 0, wk: 0, err: '',
  R0: 60, R1: 420, // full strength inside R0 of the lair, the base strength beyond R1
  su: { tCOA: { value: null }, tCON: { value: null }, tCOO: { value: null }, uCOn: { value: 0 }, uCL: { value: null } },
  sky: { tCR: { value: null }, tCH: { value: null }, uCK: { value: 0 }, uCH: { value: 0 } },
};
function calxOn() { return !G.canonWorld && (G.gfx === undefined || G.gfx >= 1) && typeof THREE.TextureLoader === 'function' && typeof fetch === 'function'; }
const calxNorm = (s) => String(s || '').toLowerCase().replace(/^the\s+/, '').replace(/[^a-z]/g, '');
// the package for the game's active calamity (theme ids like 'hollow' → package keys like 'hollow_oath', matched by name)
function calxKeyFor(id) {
  if (!id || !CALX.idx || typeof CAL === 'undefined') return null;
  const c = CAL.find((q) => q.id === id); if (!c) return null;
  const n = calxNorm(c.name); for (const k in CALX.idx) if (calxNorm(CALX.idx[k].name) === n) return k;
  return null;
}
function calxIndex() {
  if (CALX.ist) return; CALX.ist = 1;
  fetch('assets/calamities/index.json').then((r) => r.json()).then((j) => { CALX.idx = j; CALX.ist = 2; }).catch((e) => { CALX.ist = 3; CALX.err = 'index: ' + (e && e.message); });
}
function calxLoad(key) {
  if (CALX.st[key]) return; const I = CALX.idx[key]; if (!I) return;
  CALX.st[key] = 1; const L = new THREE.TextureLoader(), P = { tex: {}, arena: {} }, base = 'assets/calamities/' + key + '/', jobs = [];
  const tex = (path, set, o) => jobs.push(() => L.load(base + path, (t) => { if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; else { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; }
    if (o.srgb && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; if (o.glb) t.flipY = false; if (o.rep && t.anisotropy !== undefined) t.anisotropy = 4; set(t); left(); }, undefined, () => { CALX.err = key + ' ' + path; left(); }));
  if (I.overlay) for (const n of ['albedo', 'normal', 'ormh']) tex('overlay_' + n + '.webp', (t) => { P.tex['ov_' + n] = t; }, { rep: 1, srgb: n === 'albedo' });
  if (I.ramp) tex('ramp.png', (t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; P.tex.ramp = t; }, { srgb: 1 });
  if (I.horizon) tex('horizon.webp', (t) => { P.tex.horizon = t; }, { srgb: 1 });
  if (I.moon) tex('moon.webp', (t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; P.tex.moon = t; }, { srgb: 1 });
  if (I.sun) tex('sun.webp', (t) => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; P.tex.sun = t; }, { srgb: 1 });
  for (const s of ['obstacles', 'ruins']) if (I.arena && I.arena[s]) for (const n of ['albedo', 'normal', 'ormh']) tex('arena/' + s + '_' + n + '.webp', (t) => { (P.arena[s] = P.arena[s] || {})[n] = t; }, { glb: 1, srgb: n === 'albedo' });
  let n = jobs.length; const left = () => { if (--n === 0) { CALX.pk[key] = P; CALX.st[key] = 2; } };
  if (!n) { CALX.pk[key] = P; CALX.st[key] = 2; } else jobs.forEach((j) => j());
}
// the calamity's strength at a place: its base strength, rising to full toward the Herald's lair; dungeons take half
function calxBase() { const T = typeof THEME_NOW !== 'undefined' ? THEME_NOW : null; return T ? clamp(T.k || 0.45, 0, 1) : 0; }
function calxStrength(x, z) {
  const b = calxBase(); if (!b) return 0;
  let k = b;
  if (G.lair) { const d = Math.hypot(x - G.lair.x, z - G.lair.z); k = b + (1 - b) * (1 - smooth01((d - CALX.R0) / (CALX.R1 - CALX.R0))); }
  return typeof underground === 'function' && underground() ? k * 0.5 : k;
}
function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
// how far the calamity's painted sky comes in over the biome's at a strength: the biome shows through at the base, gone near the lair
function calxSkyW(k) { return clamp((k - 0.15) / 0.7, 0, 1); }
function calxCur() { return CALX.key && CALX.st[CALX.key] === 2 ? CALX.pk[CALX.key] : null; }

// ---- the ground: the overlay surface takes the terrain where its coverage (albedo alpha) passes the local strength ----
function calxSurfPatch(m) {
  const ob = m.onBeforeCompile, U = CALX.su;
  if (!U.uCL.value) U.uCL.value = new THREE.Vector4(0, 0, 1e6, 0);
  m.onBeforeCompile = (sh) => {
    ob(sh); Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader
      .replace('uniform vec3 uRef;', 'uniform vec3 uRef;\nuniform sampler2D tCOA, tCON, tCOO; uniform float uCOn; uniform vec4 uCL;')
      .replace('vec3 stint = clamp(vColor / uRef', [
        'float sCov = 0.0; vec2 sCuv = vSp.xz / max(uCL.w, 0.5);',
        'if (uCOn > 0.001) { float sd = distance(vSp.xz, uCL.xy); float sk = uCL.z + (1.0 - uCL.z) * (1.0 - smoothstep(' + CALX.R0.toFixed(1) + ', ' + CALX.R1.toFixed(1) + ', sd)); sk *= uCOn;',
        '  vec4 soa = texture2D(tCOA, sCuv); vec4 soo = texture2D(tCOO, sCuv);',
        '  sCov = smoothstep(1.0 - sk - 0.2, 1.0 - sk + 0.2, soa.a) * step(0.001, sk) * (1.0 - sSl * 0.6);',
        '  salb = mix(salb, soa.rgb, sCov); sRough = mix(sRough, soo.g, sCov); sao = mix(sao, soo.r, sCov); }',
        'vec3 stint = clamp(vColor / uRef'].join('\n'))
      .replace('#include <emissivemap_fragment>', 'if (sCov > 0.001) { vec3 ctn = texture2D(tCON, sCuv).xyz * 2.0 - 1.0; normal = normalize(mix(normal, normalize(normal + (viewMatrix * vec4(ctn.x, 0.0, -ctn.y, 0.0)).xyz * 0.8), sCov)); }\n#include <emissivemap_fragment>');
  };
  const ck = m.customProgramCacheKey; m.customProgramCacheKey = () => ck() + '|calx';
  return m;
}
// ---- the sky: the calamity's gradient and skyline over the biome's, lit by the biome's hour ----
function calxSkyPatch(m) {
  if (!m || m.userData.calx || !m.userData.skyx) return;
  Object.assign(m.uniforms, CALX.sky);
  let f = m.fragmentShader;
  f = f.replace('uniform vec3 uCal;', 'uniform vec3 uCal;\nuniform sampler2D tCR, tCH; uniform float uCK, uCH;\nvec3 calxRamp(float v, vec3 bio){ v = clamp(v, 0.004, 0.996); vec3 dayc = texture2D(tRamp, vec2(0.5, v)).rgb; float br = clamp(dot(bio, vec3(0.3, 0.59, 0.11)) / max(dot(dayc, vec3(0.3, 0.59, 0.11)), 0.02), 0.06, 1.25); return texture2D(tCR, vec2(0.5, v)).rgb * br; }');
  f = f.replace('c = mix(c, skxRamp(max(d.y, 0.0)), uSet); }', 'c = mix(c, skxRamp(max(d.y, 0.0)), uSet); if (uCK > 0.001) { skxH = mix(skxH, calxRamp(0.0, skxH), uCK); c = mix(c, calxRamp(max(d.y, 0.0), c), uCK); } }');
  f = f.replace('vec4 hz = texture2D(tHz, vec2(az, vv));', 'vec4 hz = texture2D(tHz, vec2(az, vv)); if (uCH > 0.001) { vec4 chz = texture2D(tCH, vec2(az, vv)); hz = vec4(mix(hz.rgb * hz.a, chz.rgb * chz.a, uCH) / max(mix(hz.a, chz.a, uCH), 0.001), mix(hz.a, chz.a, uCH)); }');
  m.fragmentShader = f; m.needsUpdate = true; m.userData.calx = 1;
}
// ---- the moon (or sun): a painted disc in place of the coded shapes ----
function calxCelestial(P) {
  const C = G.celest; if (!C || !C.userData) return;
  for (const part of ['moon', 'sun']) {
    const g = C.userData[part]; if (!g) continue;
    const t = P && P.tex[part];
    if (t && !g.userData.calx) {
      const R = part === 'moon' ? 34 : 40, mesh = new THREE.Mesh(new THREE.PlaneGeometry(R * 3.6, R * 3.6), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
      mesh.userData.calxDisc = 1; g.children.forEach((c) => { c.userData.calxHid = c.visible; c.visible = false; }); g.add(mesh); g.userData.calx = mesh;
    } else if (!t && g.userData.calx) { g.remove(g.userData.calx); g.children.forEach((c) => { if (c.userData.calxHid !== undefined) c.visible = c.userData.calxHid; }); g.userData.calx = null; }
  }
  // the painted skyline replaces the coded silhouettes along the horizon
  const B = C.userData.back; if (B) B.visible = !(P && P.tex.horizon && CALX.sky.uCH.value > 0.02);
}
// ---- the arena sets: the painted re-skin while the calamity holds ----
function calxArena(P) {
  if (typeof ARN === 'undefined' || !ARN.lib) return;
  for (const [s, lib] of [['obstacles', ARN.lib.ob], ['ruins', ARN.lib.ru]]) {
    if (!lib) continue;
    const mats = new Set(); for (const n in lib) if (lib[n] && lib[n].mat) mats.add(lib[n].mat);
    const A = P && P.arena[s];
    for (const mt of mats) {
      if (!mt.userData.calx0) mt.userData.calx0 = { map: mt.map, normalMap: mt.normalMap, roughnessMap: mt.roughnessMap, metalnessMap: mt.metalnessMap, aoMap: mt.aoMap };
      const want = A ? { map: A.albedo, normalMap: A.normal, roughnessMap: A.ormh, metalnessMap: A.ormh, aoMap: mt.userData.calx0.aoMap ? A.ormh : null } : mt.userData.calx0;
      if (mt.map !== want.map) { Object.assign(mt, want); mt.needsUpdate = true; }
    }
  }
}
// ---- the package's models: hero variants of the arena pieces (past half strength) and small accents beside them ----
// Textures are stripped from the delivered GLBs (they carry the same atlas as the arena re-skin), so both wear the arena set's material.
function calxModels(key, P) {
  if (P.mst || typeof RC === 'undefined' || RC.st !== 'ready' || !RC.loader) return;
  const I = CALX.idx[key], M = I.models || {}, files = Object.values(M.variants || {}).concat(M.accents && M.accents.length ? ['accents_' + key] : []);
  P.mst = 1; P.geo = {}; if (!files.length) { P.mst = 2; return; }
  let n = files.length;
  for (const f of files) {
    fetch('assets/calamities/' + key + '/models/' + f + '.glb.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status))))
      .then((j) => { const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Promise((ok, no) => RC.loader.parse(u.buffer, '', ok, no)); })
      .then((gl) => { (gl.scene || gl.scenes[0]).traverse((o) => { if (!o.isMesh) return; const g = o.geometry; if (g.attributes.color) { g.setAttribute('amask', g.attributes.color); g.deleteAttribute('color'); } P.geo[o.name] = g; }); })
      .catch((e) => { CALX.err = key + ' model ' + f + ': ' + (e && e.message); })
      .then(() => { if (--n === 0) P.mst = 2; });
  }
}
function calxVariant(name) {
  const P = calxCur(); if (!P || P.mst !== 2 || CALX.k <= 0.5) return null;
  const v = (CALX.idx[CALX.key].models || {}).variants || {}, f = v[name]; if (!f || !P.geo[f]) return null;
  return { geo: P.geo[f], lod: P.geo[f + '_lod'] || null, tell: P.geo[f + '_tell'] || null };
}
// where each accent suits (Muse's host notes): obstacle → accents to stand beside it
const CALX_HOST = {
  ob_brazier: ['accent_lantern'], ob_obelisk: ['accent_lantern', 'accent_shroud'], ob_colossus: ['accent_lantern', 'accent_shroud_2', 'accent_bonepile_2'],
  ob_portcullis: ['accent_lantern_2'], ob_thornbriar: ['accent_lantern_2', 'accent_bonepile'], ob_ribcage: ['accent_shroud', 'accent_bonepile'],
  ob_pillars: ['accent_bonepile_2', 'accent_shroud_2'], ob_ballista: ['accent_bonepile_2'], ob_platform: ['accent_bonepile_2', 'accent_lantern'], ob_slabramp: ['accent_bonepile_2'],
};
function calxAccents(A, placed, seed) {
  const P = calxCur(); if (!P || P.mst !== 2 || !ARN.lib.ob) return 0;
  const have = ((CALX.idx[CALX.key].models || {}).accents || []).filter((n) => P.geo[n]); if (!have.length) return 0;
  const mat = Object.values(ARN.lib.ob).find((q) => q && q.mat).mat, rng = new RNG(hashStr(String(seed) + '|calxacc')), R = A.r;
  let put = 0;
  for (const o of placed) {
    const list = (CALX_HOST[o.n] || ['accent_bonepile_2']).filter((n) => have.includes(n)); if (!list.length) continue;
    const C = A.colliders.filter((c) => c.arn === o.n && Math.hypot(c.x - o.x, c.z - o.z) < 9);
    for (let i = rng.int(1, 2); i > 0; i--) {
      const nm = rng.pick(list);
      for (let t = 0; t < 12; t++) {
        const c = C.length ? rng.pick(C) : { x: o.x, z: o.z, r: 1.5 }, a = rng.next() * TAU, d = c.r + rng.range(0.5, 1.3), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
        if (Math.hypot(x, z) > R - 2.5 || A.colliders.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.35)) continue; // on the floor, never in or on a host
        const g = new THREE.Group(), near = new THREE.Mesh(P.geo[nm], mat), lo = P.geo[nm + '_lod'];
        if (lo && THREE.LOD) { const L = new THREE.LOD(); L.addLevel(near, 0); L.addLevel(new THREE.Mesh(lo, mat), ARN_LOD); g.add(L); } else g.add(near);
        g.position.set(x, A.h(x, z) - 0.02, z); g.rotation.y = Math.atan2(o.x - x, o.z - z) + rng.range(-0.5, 0.5); g.userData.calxAccent = nm; A.group.add(g); put++;
        break;
      }
    }
  }
  return put;
}
function calxTick(dt) {
  const on = calxOn();
  if (on) calxIndex();
  const id = on && typeof THEME_ID !== 'undefined' ? THEME_ID : null, key = id ? calxKeyFor(id) : null;
  if (key) calxLoad(key);
  CALX.key = key;
  const P = calxCur();
  // strength at the player (held through an arena fight), eased so crossing toward the lair is gradual
  if (G.P && !G.inArena) { const tk = P ? calxStrength(G.P.pos.x, G.P.pos.z) : 0; CALX.k += (tk - CALX.k) * Math.min(1, dt * 0.8); }
  else if (!P) CALX.k = 0;
  const k = CALX.k, wk = P ? calxSkyW(k) : 0; CALX.wk += (wk - CALX.wk) * Math.min(1, dt * 1.5);
  // ground overlay uniforms
  const S = CALX.su, ov = P && P.tex.ov_albedo;
  S.uCOn.value = ov ? 1 : 0;
  if (ov) { S.tCOA.value = P.tex.ov_albedo; S.tCON.value = P.tex.ov_normal; S.tCOO.value = P.tex.ov_ormh; const I = CALX.idx[CALX.key];
    const lx = G.lair ? G.lair.x : 0, lz = G.lair ? G.lair.z : 0; S.uCL.value.set(lx, lz, calxBase() * (typeof underground === 'function' && underground() ? 0.5 : 1), I.tile || 4); }
  // sky
  const K = CALX.sky; K.uCK.value = P && P.tex.ramp ? CALX.wk : 0; K.uCH.value = P && P.tex.horizon ? CALX.wk : 0;
  if (P) { K.tCR.value = P.tex.ramp || null; K.tCH.value = P.tex.horizon || null; }
  if (typeof SKYX !== 'undefined' && SKYX.u && SKYX.u.uCal && SKYX.u.uCal.value && K.uCK.value > 0) SKYX.u.uCal.value.lerp(new THREE.Vector3(1, 1, 1), K.uCK.value); // the painted sky replaces the coded grade
  try { if (G.sky && G.sky.userData.shader) calxSkyPatch(G.sky.userData.shader); } catch (e) { CALX.err = 'sky: ' + (e && e.message); }
  calxCelestial(P && !(typeof underground === 'function' && underground()) ? P : null);
  // palette: fog, sunlight, water
  const pal = P && CALX.idx[CALX.key].pal, w = CALX.wk;
  if (pal && w > 0.001) {
    if (pal.fog && G.scene && G.scene.fog) { G.scene.fog.color.lerp(new THREE.Color(pal.fog), w * 0.6); if (G.scene.background && G.scene.background.copy) G.scene.background.copy(G.scene.fog.color); }
    if (pal.sun && G.sun && G.sun.color) G.sun.color.lerp(new THREE.Color(pal.sun), w * 0.5 * (typeof dayK === 'function' ? dayK() : 1));
    if (pal.moon && G.celest && G.celest.userData.moon && G.celest.userData.moon.userData.calx) G.celest.userData.moon.userData.calx.material.color.set(pal.moon).lerp(new THREE.Color(1, 1, 1), 0.5);
  }
  if (typeof WATER !== 'undefined' && WATER.st === 2 && WATER.u.uDeep.value && WATER.col) {
    const U = WATER.u, wW = pal ? w : 0;
    if (wW > 0.001 || CALX.wW0) {
      U.uDeep.value.set(WATER.col.deep).lerp(new THREE.Color(pal && pal.water_deep || WATER.col.deep), wW);
      U.uShallow.value.set(WATER.col.shallow).lerp(new THREE.Color(pal && pal.water_shallow || WATER.col.shallow), wW);
      U.uFoamC.value.set(WATER.col.foam).lerp(new THREE.Color(pal && pal.water_foam || WATER.col.foam), wW);
      if (pal && pal.water_deep) U.uCalK.value = Math.min(U.uCalK.value, 0.7 * (1 - wW)); // the package's water replaces the coded calamity water
      CALX.wW0 = wW > 0.001;
    }
  }
  calxArena(P);
  if (P) calxModels(CALX.key, P);
}
{
  const am = arnModel;
  arnModel = function (name, x, y, z, rot, s, tellMat) {
    const V = calxVariant(name); if (!V) return am.apply(this, arguments);
    const set = ARN_DEF[name].set, L = ARN.lib[set][name], keep = { geo: L.geo, lod: L.lod, tell: L.tell };
    Object.assign(L, V); if (!V.tell) L.tell = keep.tell && !V.geo ? keep.tell : null; // a variant without handholds shows none of the base's
    try { const g = am.apply(this, arguments); g.userData.calxVariant = name; return g; } finally { Object.assign(L, keep); }
  };
  const ao = arnObstacles;
  arnObstacles = function (A, bk, seed) { const placed = ao.apply(this, arguments); try { A.calxAcc = calxAccents(A, placed, seed); } catch (e) { CALX.err = 'accents: ' + (e && e.message); } return placed; };
  const sm = surfMat;
  surfMat = function (bk) { const m = sm(bk); try { return calxSurfPatch(m); } catch (e) { CALX.err = 'surf: ' + (e && e.message); return m; } };
  const ts = tickSky;
  tickSky = function (dt) { ts(dt); try { calxTick(dt); } catch (e) { CALX.err = 'tick: ' + (e && e.message); } };
}
