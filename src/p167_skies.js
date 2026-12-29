// =============================== Merge gate: Muse's sky sets (batches 13–14, pass 3 Dec 28) ===============================
// For the eight biomes with a delivered sky: the concept's gradient for each hour (night, dawn, day, dusk, storm) replaces the two
// palette colours, the painted cloud sheets replace the noise clouds (the storm sheet fades in with the weather), and the horizon band
// rings the sky with far peaks and cloud banks, lit by the hour. A calamity still grades the sky, and fog follows the delivered
// horizon so the land meets the sky without a seam. Every biome's palette sun and ambient now tint the light. Skies cross-fade between
// biomes; the canon world, Low graphics and underground places keep the old sky.
const SKY_SETS = ['ash', 'autumn', 'badlands', 'blight', 'desert', 'plains', 'swamp', 'tundra'];
const SKYX = {
  st: {}, set: {}, cur: null, want: null, k: 0, err: '', lk: 0, hz: [0, 0, 0],
  u: { tRamp: { value: null }, tCl: { value: null }, tClS: { value: null }, tHz: { value: null }, uSet: { value: 0 }, uW: { value: null }, uStorm: { value: 0 }, uCal: { value: null }, uDay: { value: 1 }, uFlash: { value: 0 } },
};
function skyxOn() { return !G.canonWorld && (G.gfx === undefined || G.gfx >= 1) && !G.realm && typeof THREE.TextureLoader === 'function'; }
// hour weights: night, dawn, day, dusk (dawn and dusk split by the time of day), and the storm share
function skyxWeights() {
  const d = dayK(), tw = duskK(), am = (G.tod || 0) < 0.5;
  const w = [(1 - d) * (1 - tw), am ? tw : 0, d * (1 - tw), am ? 0 : tw], s = w[0] + w[1] + w[2] + w[3] || 1;
  const storm = G.wx && typeof WX_GLOOM !== 'undefined' ? clamp(G.wx.cur * (WX_GLOOM[G.wx.type] || 0) * 1.6, 0, 1) : 0;
  return { w: w.map((x) => x / s), storm };
}
function skyxBiome() {
  if (typeof underground === 'function' && underground()) return null;
  const bk = G.inArena ? G.encBiome : G.P ? biomeAt(G.P.pos.x, G.P.pos.z) : null;
  return bk ? BB(bk) : null;
}
function skyxLoad(bk) {
  if (SKYX.st[bk] || SKY_SETS.indexOf(bk) < 0) return;
  SKYX.st[bk] = 1; const L = new THREE.TextureLoader(), S = {}; let got = 0;
  const done = () => { if (++got === 4 && SKYX.st[bk] === 1) { SKYX.set[bk] = S; SKYX.st[bk] = 2; } };
  const fail = (k) => () => { SKYX.st[bk] = 3; SKYX.err = bk + ' ' + k; };
  L.load('assets/skies/' + bk + '/ramp.png', (t) => {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; S.ramp = t;
    try { // the horizon row of each strip, for the fog
      const im = t.image, cv = document.createElement('canvas'); cv.width = 5; cv.height = 256; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
      const px = x.getImageData(0, 254, 5, 1).data; S.hz = []; for (let i = 0; i < 5; i++) S.hz.push([px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255]);
    } catch (e) { S.hz = null; }
    done();
  }, undefined, fail('ramp'));
  for (const k of ['clouds', 'clouds_storm', 'horizon']) L.load('assets/skies/' + bk + '/' + k + '.webp', (t) => {
    t.wrapS = THREE.RepeatWrapping; t.wrapT = k === 'horizon' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; if (k === 'horizon' && THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    S[k] = t; done();
  }, undefined, fail(k));
}
function skyxBind(bk) { const S = SKYX.set[bk], U = SKYX.u; U.tRamp.value = S.ramp; U.tCl.value = S.clouds; U.tClS.value = S.clouds_storm; U.tHz.value = S.horizon; SKYX.cur = bk; }
function skyxPatch(m) {
  if (!m || m.userData.skyx) return;
  const U = SKYX.u; U.uW.value = new THREE.Vector4(0, 0, 1, 0); U.uCal.value = new THREE.Vector3(1, 1, 1);
  Object.assign(m.uniforms, U);
  let f = m.fragmentShader;
  f = f.replace('varying vec3 vDir;', 'varying vec3 vDir;\nuniform sampler2D tRamp, tCl, tClS, tHz; uniform float uSet, uStorm, uDay, uFlash; uniform vec4 uW; uniform vec3 uCal;\nvec3 skxRamp(float v){ v = clamp(v, 0.004, 0.996); vec3 r = texture2D(tRamp, vec2(0.1, v)).rgb * uW.x + texture2D(tRamp, vec2(0.3, v)).rgb * uW.y + texture2D(tRamp, vec2(0.5, v)).rgb * uW.z + texture2D(tRamp, vec2(0.7, v)).rgb * uW.w; return mix(r, texture2D(tRamp, vec2(0.9, v)).rgb, uStorm) * uCal + uFlash; }');
  f = f.replace('  vec3 c = mix(cBot, cTop, t);', '  vec3 c = mix(cBot, cTop, t);\n  vec3 skxH = c;\n  if (uSet > 0.001) { skxH = skxRamp(0.0); c = mix(c, skxRamp(max(d.y, 0.0)), uSet); }');
  f = f.replace('    float cl = skf(uv * 1.2) * 0.75 + skf(uv * 3.1 + 4.0) * 0.25;', '    float cl = skf(uv * 1.2) * 0.75 + skf(uv * 3.1 + 4.0) * 0.25;\n    if (uSet > 0.001) cl = mix(cl, mix(texture2D(tCl, uv * 0.09).r, texture2D(tClS, uv * 0.09 + vec2(0.37, 0.11)).r, uStorm), uSet);');
  f = f.replace('  gl_FragColor = vec4(c, 1.0);', '  if (uSet > 0.001) { float az = atan(d.z, d.x) / 6.2831853 + 0.5; float vv = d.y <= 0.0 ? 0.004 : clamp(asin(min(d.y, 1.0)) / 1.5707963, 0.004, 0.996);\n    vec4 hz = texture2D(tHz, vec2(az, vv)); vec3 hc = mix(hz.rgb * mix(0.16, 1.0, uDay) * uCal, skxH, 0.35); c = mix(c, hc, hz.a * uSet); }\n  gl_FragColor = vec4(c, 1.0);');
  m.fragmentShader = f; m.needsUpdate = true; m.userData.skyx = 1;
}
// each frame: pick the biome's sky, cross-fade, set the hour weights, the calamity grade, the fog and the light
function skyxTick(dt) {
  const U = SKYX.u, on = skyxOn(), want = on ? skyxBiome() : null;
  if (want) skyxLoad(want);
  const ready = want && SKYX.st[want] === 2;
  if (ready && SKYX.cur !== want && SKYX.k < 0.02) skyxBind(want);
  const tgt = ready && SKYX.cur === want ? 1 : 0;
  SKYX.k = clamp(SKYX.k + Math.sign(tgt - SKYX.k) * Math.min(Math.abs(tgt - SKYX.k), dt * 0.8), 0, 1);
  U.uSet.value = SKYX.k;
  if (SKYX.k > 0 && U.uW.value) {
    const W = skyxWeights(); U.uW.value.set(W.w[0], W.w[1], W.w[2], W.w[3]); U.uStorm.value = W.storm; U.uDay.value = dayK(); U.uFlash.value = G.flashT > 0 ? G.flashT * 2.5 : 0;
    const B = BIOMES[SKYX.cur], O = typeof BIOME_ORIG !== 'undefined' && BIOME_ORIG[SKYX.cur];
    if (B && O && B.sky && O.sky) { const a = hexRgb(B.sky[0]), b = hexRgb(O.sky[0]); U.uCal.value.set(clamp(a[0] / Math.max(0.03, b[0]), 0.4, 1.8), clamp(a[1] / Math.max(0.03, b[1]), 0.4, 1.8), clamp(a[2] / Math.max(0.03, b[2]), 0.4, 1.8)); }
    const S = SKYX.set[SKYX.cur];
    if (S && S.hz && G.scene && G.scene.fog) { // fog follows the delivered horizon
      const h = [0, 1, 2].map((i) => { let v = 0; for (let j = 0; j < 4; j++) v += S.hz[j][i] * W.w[j]; return lerp(v, S.hz[4][i], W.storm) * [U.uCal.value.x, U.uCal.value.y, U.uCal.value.z][i]; });
      if (!SKYX.fog0) SKYX.fog0 = G.scene.fog.color.clone();
      G.scene.fog.color.copy(SKYX.fog0).lerp(new THREE.Color(h[0], h[1], h[2]), SKYX.k * 0.7); if (G.scene.background && G.scene.background.copy) G.scene.background.copy(G.scene.fog.color);
    }
  }
  // the light: each biome's palette sun and ambient tint the sunlight and the light bounced from the ground
  const P = on && !(typeof underground === 'function' && underground()) && typeof SURF_DEF !== 'undefined' ? SURF_DEF[skyxBiome() || ''] : null, pal = P && P.pal;
  SKYX.lk = clamp(SKYX.lk + (pal ? 1 : -1) * dt * 0.5, 0, 1);
  if (pal) SKYX.pal = pal;
  if (SKYX.lk > 0 && SKYX.pal && G.sun && G.sun.color && G.hemi && G.hemi.groundColor) {
    if (!G._hemiG0) G._hemiG0 = G.hemi.groundColor.clone();
    const s = hexRgb(SKYX.pal.sun || '#ffffff'), a = hexRgb(SKYX.pal.ambient || '#5a4c3c'), d = dayK();
    G.sun.color.lerp(new THREE.Color(s[0], s[1], s[2]), 0.45 * d * SKYX.lk);
    G.hemi.groundColor.copy(G._hemiG0).lerp(new THREE.Color(Math.min(1, a[0] * 1.8), Math.min(1, a[1] * 1.8), Math.min(1, a[2] * 1.8)), 0.5 * SKYX.lk);
  } else if (G._hemiG0 && G.hemi && SKYX.lk === 0) G.hemi.groundColor.copy(G._hemiG0);
}
{
  const si = skyShaderInit;
  skyShaderInit = function () { si(); try { if (G.sky && G.sky.userData.shader) skyxPatch(G.sky.userData.shader); } catch (e) { SKYX.err = 'patch: ' + (e && e.message); } };
  const as = applySky;
  applySky = function () { as.apply(this, arguments); try { if (G.scene && G.scene.fog) SKYX.fog0 = G.scene.fog.color.clone(); } catch (e) {} };
  const ts = tickSky;
  tickSky = function (dt) { ts(dt); try { skyxTick(dt); } catch (e) { SKYX.err = 'tick: ' + (e && e.message); } };
}
