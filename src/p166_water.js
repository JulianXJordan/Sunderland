// =============================== Merge gate: Muse's shared water set (pass 3, Dec 28) ===============================
// Two normal layers scroll against each other across the sea (broad swell and fine ripple), the open-sea colours from the concept
// replace the flat blue, foam gathers on the crests and thickens with the sea state, and caustics play on the ground just under
// the waterline. A calamity's water colour still takes over. Medium and High only; the canon world and Low keep the old sea.
const WATER = {
  st: 0, err: '', tex: {},
  col: { deep: '#162324', shallow: '#314e4f', foam: '#aabab9' }, // the Default (Open Sundering Sea) row
  u: { tNA: { value: null }, tNB: { value: null }, tFoam: { value: null }, uT: { value: 0 }, uDeep: { value: null }, uShallow: { value: null }, uFoamC: { value: null }, uCal: { value: null }, uCalK: { value: 0 }, uFoamK: { value: 0.35 }, uOn: { value: 0 } },
  cu: { tCau: { value: null }, uCauOn: { value: 0 }, uT: null },
};
WATER.cu.uT = WATER.u.uT;
function waterOn() { return !G.canonWorld && (G.gfx === undefined || G.gfx >= 1) && typeof THREE.TextureLoader === 'function' && !!G.water && !!G.water.material && typeof THREE.MeshStandardMaterial === 'function' && G.water.material.isMeshStandardMaterial !== false; }
function waterLoad() {
  if (WATER.st || !waterOn()) return;
  WATER.st = 1; const L = new THREE.TextureLoader(), want = ['normal_a', 'normal_b', 'foam', 'caustics']; let got = 0;
  for (const k of want) L.load('assets/water/' + k + '.webp', (tx) => {
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; WATER.tex[k] = tx;
    if (++got === want.length && WATER.st === 1) { WATER.st = 2; waterApply(); }
  }, undefined, () => { WATER.st = 3; WATER.err = k; });
}
function waterApply() {
  const m = G.water.material, U = WATER.u, c = (h) => new THREE.Color(h);
  U.tNA.value = WATER.tex.normal_a; U.tNB.value = WATER.tex.normal_b; U.tFoam.value = WATER.tex.foam;
  U.uDeep.value = c(WATER.col.deep); U.uShallow.value = c(WATER.col.shallow); U.uFoamC.value = c(WATER.col.foam); U.uCal.value = c('#2f6f8a');
  WATER.cu.tCau.value = WATER.tex.caustics; WATER.cu.uCauOn.value = 1;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;\nuniform sampler2D tNA, tNB, tFoam;\nuniform float uT, uCalK, uFoamK, uOn;\nuniform vec3 uDeep, uShallow, uFoamC, uCal;\nvec3 wN = vec3(0.0, 1.0, 0.0); float wCrest = 0.0;')
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'if (uOn > 0.5) {',
        '  vec2 wp = vWw.xz;',
        '  vec3 na = texture2D(tNA, wp / 26.0 + vec2(uT * 0.011, uT * 0.006)).xyz * 2.0 - 1.0;',
        '  vec3 nb = texture2D(tNB, wp / 7.0 - vec2(uT * 0.017, -uT * 0.021)).xyz * 2.0 - 1.0;',
        '  wN = normalize(vec3(na.x * 0.55 + nb.x * 0.35, 1.0, -(na.y * 0.55 + nb.y * 0.35)));',
        '  vec3 vd = normalize(cameraPosition - vWw); float fac = clamp(dot(vd, wN), 0.0, 1.0);',
        '  vec3 wc = mix(uDeep, uShallow, smoothstep(0.15, 0.85, fac) * 0.8 + 0.2 * (1.0 - length(na.xy)));',
        '  wc = mix(wc, uCal * 0.6, uCalK);',
        '  wCrest = smoothstep(0.42, 0.75, length(na.xy)) * texture2D(tFoam, wp / 9.0 + vec2(uT * 0.008, 0.0)).r;',
        '  diffuseColor.rgb = mix(wc, uFoamC, clamp(wCrest * uFoamK * 2.0, 0.0, 0.85));',
        '  diffuseColor.a = mix(diffuseColor.a, 0.95, wCrest * uFoamK);',
        '}',
      ].join('\n'))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (uOn > 0.5) normal = normalize((viewMatrix * vec4(wN, 0.0)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (uOn > 0.5) roughnessFactor = mix(0.12, 0.6, wCrest);');
  };
  m.customProgramCacheKey = () => 'water2';
  m.needsUpdate = true; U.uOn.value = 1;
}
// each frame: time, the calamity's water colour (set on the material by the theme code), foam from the sea state
function waterTick(dt) {
  if (!WATER.st) waterLoad();
  const U = WATER.u; U.uT.value = (U.uT.value + dt) % 10000;
  if (WATER.st !== 2) return;
  const on = waterOn(); U.uOn.value = on ? 1 : 0; WATER.cu.uCauOn.value = on ? 1 : 0;
  const m = G.water.material, o = G._waterOrig;
  if (m.color && U.uCal.value) { const cal = o && m.color.getHex() !== o.c; U.uCal.value.copy(m.color); U.uCalK.value += ((cal ? 0.7 : 0) - U.uCalK.value) * Math.min(1, dt * 2); }
  const sea = typeof SEA !== 'undefined' && SEA.st === 2 ? 1 : 0, storm = !!(G.wx && G.wx.type === 'storm');
  U.uFoamK.value += ((0.3 + sea * 0.3 + (storm ? 0.2 : 0)) - U.uFoamK.value) * Math.min(1, dt);
}
{
  const ts = tickSky;
  tickSky = function (dt) { ts(dt); try { waterTick(dt); } catch (e) { WATER.err = 'tick: ' + (e && e.message); } };
}
