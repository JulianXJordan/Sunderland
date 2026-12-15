// ---------- realism pass: tone mapping, sun shadows, detail grain, grade, vignette ----------
const GFX_KEY = 'sunderlands-gfx';
const GFX_N = ['Low', 'Medium', 'High'];
function loadGfx() {
  let v = null;
  try { v = localStorage.getItem(GFX_KEY); } catch (e) { v = null; }
  if (v !== null && v !== undefined && +v >= 0 && +v <= 2) return +v;
  return G.touch || (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) ? 1 : 2;
}
// standard physically based material with a world-space grain + colour grade injected (no UVs needed)
function worldMat(o, rough, grain, det) {
  o = o || {};
  if (typeof THREE.MeshStandardMaterial !== 'function') return new THREE.MeshLambertMaterial(o);
  o.roughness = rough === undefined ? 0.9 : rough; o.metalness = 0;
  const m = new THREE.MeshStandardMaterial(o);
  m.userData = m.userData || {}; m.userData.keep = true;
  // every variant needs its own shader program: three caches programs by the callback's source, which is the same for all of these
  const ck = 'wm|' + (grain || '') + '|' + (det && det.tex ? [det.tex.uuid, det.rock ? det.rock.uuid : '', det.planar ? 1 : 0, det.scale || '', det.rscale || ''].join(',') : 'nodet');
  m.customProgramCacheKey = () => ck;
  m.onBeforeCompile = (sh) => {
    let dv = '', df = '', dn = '', dc = '';
    if (det && det.tex) {
      sh.uniforms.tD = { value: det.tex }; if (det.rock) sh.uniforms.tR = { value: det.rock };
      dv = '\nvarying vec3 vWn;'; dn = '\nvWn = normalize(mat3(modelMatrix) * objectNormal);';
      df = '\nuniform sampler2D tD;' + (det.rock ? '\nuniform sampler2D tR;' : '') + '\nvarying vec3 vWn;\nvec3 triS(sampler2D t, vec3 p, vec3 n, float s){vec3 b=abs(n);b=b*b*b*b;b/=(b.x+b.y+b.z+0.00001);return texture2D(t,p.zy*s).rgb*b.x+texture2D(t,p.xz*s).rgb*b.y+texture2D(t,p.xy*s).rgb*b.z;}';
      const S = (det.scale || 0.12).toFixed(4), RS = (det.rscale || 0.07).toFixed(4);
      dc = det.planar
        ? '\nvec3 dT = mix(texture2D(tD, vWp.xz*' + S + ').rgb, texture2D(tD, vWp.xz*' + S + '*0.19+vec2(0.37,0.11)).rgb, 0.38);' + (det.rock ? '\nfloat sl = smoothstep(0.86, 0.6, normalize(vWn).y);\nif (sl > 0.001) dT = mix(dT, triS(tR, vWp, normalize(vWn), ' + RS + '), sl);' : '') + '\ndiffuseColor.rgb *= dT * 2.0;'
        : '\ndiffuseColor.rgb *= triS(tD, vWp, normalize(vWn), ' + S + ') * 2.0;';
    }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + dv).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + dn).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + df + '\nvarying vec3 vWp;\nfloat h31(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gn = vn(vWp*1.7)*0.5 + vn(vWp*6.3)*0.3 + vn(vWp*21.0)*0.2;\ndiffuseColor.rgb *= ' + (grain || '0.74 + 0.5 * gn') + ';\nfloat lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));\ndiffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 0.56) * vec3(0.86, 0.93, 0.92);' + dc);
  };
  return m;
}
function normV(v) { const l = Math.hypot(v.x, v.y, v.z) || 1; v.x /= l; v.y /= l; v.z /= l; return v; }
function initGfx() {
  G.gfx = loadGfx();
  const r = G.renderer;
  if (THREE.ACESFilmicToneMapping !== undefined) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; }
  if (r.shadowMap) { r.shadowMap.type = THREE.PCFSoftShadowMap; }
  G.sunDir = new THREE.Vector3(0.55, 0.78, 0.38); normV(G.sunDir);
  if (G.sun.shadow && G.sun.target) {
    G.scene.add(G.sun.target);
    const c = G.sun.shadow.camera; c.left = c.bottom = -48; c.right = c.top = 48; c.near = 1; c.far = 220;
    G.sun.shadow.bias = -0.0004; G.sun.shadow.normalBias = 0.06;
  }
  // vignette + film grain overlays (css, so they cost almost nothing)
  try {
    if (document.body && !$('vig')) {
      const v = document.createElement('div'); v.id = 'vig';
      document.body.appendChild(v);
      const gr = document.createElement('div'); gr.id = 'grain';
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const cx = cv.getContext('2d');
      if (cx && cx.createImageData && cv.toDataURL) { const im = cx.createImageData(128, 128); for (let i = 0; i < im.data.length; i += 4) { const n = Math.random() * 255 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = n; im.data[i + 3] = 255; } cx.putImageData(im, 0, 0); gr.style.backgroundImage = 'url(' + cv.toDataURL() + ')'; document.body.appendChild(gr); }
    }
  } catch (e) {}
  applyGfx();
}
function applyGfx() {
  const r = G.renderer, q = G.gfx;
  if (r.shadowMap) {
    const on = q >= 1;
    if (r.shadowMap.enabled !== on) { r.shadowMap.enabled = on; terrainMat.needsUpdate = propMat.needsUpdate = true; if (typeof refreshMats === 'function') refreshMats(); }
    G.sun.castShadow = on;
    const sz = q >= 2 ? 2048 : 1024;
    if (G.sun.shadow && G.sun.shadow.mapSize.x !== sz) { G.sun.shadow.mapSize.set(sz, sz); if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; } }
  }
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q >= 2 ? 2 : q === 1 ? 1.5 : 1));
  if (typeof innerWidth !== 'undefined') r.setSize(innerWidth, innerHeight, false);
  try { document.body.classList.toggle('gfxlow', q === 0); } catch (e) {}
  G.shadowFlagT = 0;
}
function setGfx(q) { G.gfx = q; try { localStorage.setItem(GFX_KEY, String(q)); } catch (e) {} applyGfx(); }
// keep the shadow frustum centred on the player and flag meshes (cheap periodic pass)
function tickGfx(dt) {
  if (!G.sun || !G.P || !G.sunDir || !G.world) return;
  const p = G.P.pos, d = G.sunDir;
  G.sun.position.set(p.x + d.x * 90, p.y + d.y * 90, p.z + d.z * 90);
  if (G.sun.target) { G.sun.target.position.set(p.x, p.y, p.z); if (G.sun.target.updateMatrixWorld) G.sun.target.updateMatrixWorld(); }
  if (G.gfx < 1) return;
  G.shadowFlagT = (G.shadowFlagT || 0) - dt;
  if (G.shadowFlagT > 0) return;
  G.shadowFlagT = 0.8;
  const flag = (o) => {
    if (o.isMesh || (o.geometry && o.material)) {
      if (o.material === G.water.material || o.userData.noShadow) return;
      if (o.userData.sprite) { o.castShadow = G.gfx >= 2; return; }
      if (o.material === terrainMat || (o.material.userData && o.material.userData.terr)) { o.receiveShadow = true; return; }
      o.castShadow = true; o.receiveShadow = o.material === propMat || o.material === rockMat || !!(o.material.userData && o.material.userData.keep);
    }
  };
  if (G.world.traverse) G.world.traverse(flag);
  if (G.combatGroup.traverse) G.combatGroup.traverse(flag);
}
