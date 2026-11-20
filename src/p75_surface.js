// ---------- surface detail: procedural bumps on every body and the ground, and a soft sky reflection ----------
// each material slot gets its own relief: pores on skin, streaks in fur, scales on hide, pits in metal, weave in cloth
const SURF = {
  skin: ['sbn(p*22.0)*0.6+sbn(p*57.0)*0.4', 0.005],
  flesh: ['sbn(p*18.0)*0.7+sbn(p*45.0)*0.3', 0.007],
  fur: ['sbn(vec3(p.x*75.0,p.y*11.0,p.z*75.0))*0.7+sbn(p*30.0)*0.3', 0.0032],
  hide: ['abs(sbn(p*13.0)-0.5)*1.4+sbn(p*40.0)*0.3', 0.0075],
  chitin: ['sbn(p*8.0)*0.7+sbn(p*38.0)*0.3', 0.006],
  metal: ['sbn(p*5.0)*0.45+sbn(p*70.0)*0.35+sbn(p*160.0)*0.2', 0.0035],
  mail: ['sin(p.x*160.0)*sin(p.y*160.0)*0.5+0.5', 0.004],
  cloth: ['sin(p.x*190.0+p.z*190.0)*sin(p.y*190.0)*0.4+sbn(p*24.0)*0.6', 0.0016],
  leather: ['sbn(p*28.0)*0.7+sbn(p*80.0)*0.3', 0.0045],
};
const SB_NOISE = '\nvarying vec3 vOp;\nfloat sbh(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat sbn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(sbh(i),sbh(i+vec3(1,0,0)),f.x),mix(sbh(i+vec3(0,1,0)),sbh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sbh(i+vec3(0,0,1)),sbh(i+vec3(1,0,1)),f.x),mix(sbh(i+vec3(0,1,1)),sbh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
const bumpCode = (h, s, far) => '\n{ vec3 sbp=dFdx(-vViewPosition), sbq=dFdy(-vViewPosition); float sbH=(' + h + '); float sbx=dFdx(sbH), sby=dFdy(sbH);\n  vec3 sr1=cross(sbq,normal), sr2=cross(normal,sbp); float sdt=dot(sbp,sr1); float sfd=smoothstep(' + far.toFixed(1) + ',4.0,length(vViewPosition));\n  normal=normalize(abs(sdt)*normal-sign(sdt)*(sbx*sr1+sby*sr2)*' + s.toFixed(5) + '*sfd); }\n';
function surfOn() { return (G.gfx === undefined ? SMQ : G.gfx) >= 1; }
function bumpSlot(m, slot) {
  const S = SURF[slot] || SURF.skin;
  if (!m || m.userData && m.userData.sb) return m;
  m.userData = m.userData || {}; m.userData.sb = 1;
  m.extensions = Object.assign(m.extensions || {}, { derivatives: true });
  const prev = m.onBeforeCompile, key = (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + '|sb' + slot;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + SB_NOISE).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + bumpCode(S[0].replace(/\bp\b/g, 'vOp'), S[1], 28));
  };
  return m;
}
if (SMQ >= 1) {
  const sm0 = slotMat;
  slotMat = function (kit, slot) { const had = !!kit.sm[slot], m = sm0(kit, slot); if (!had && m && m.isMeshStandardMaterial !== false && typeof THREE.MeshStandardMaterial === 'function' && m instanceof THREE.MeshStandardMaterial) bumpSlot(m, slot); return m; };
  // the ground and every prop: the same grain that colours them now also raises them
  const wm0 = worldMat;
  worldMat = function (o, rough, grain, det) {
    const m = wm0(o, rough, grain, det);
    if (!m || !m.onBeforeCompile || typeof THREE.MeshStandardMaterial !== 'function' || !(m instanceof THREE.MeshStandardMaterial)) return m;
    m.extensions = Object.assign(m.extensions || {}, { derivatives: true });
    const prev = m.onBeforeCompile, ck = m.customProgramCacheKey ? m.customProgramCacheKey() : 'wm';
    m.customProgramCacheKey = () => ck + '|wb';
    m.onBeforeCompile = (sh, r) => {
      prev(sh, r);
      if (sh.fragmentShader.indexOf('float gn') < 0) return;
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + bumpCode('gn*0.6+vn(vWp*2.3)*0.25+(smoothstep(0.06,0.2,diffuseColor.r-diffuseColor.b)*smoothstep(0.3,0.5,diffuseColor.r))*(sin(dot(vWp.xz,vec2(0.82,0.57))*2.6+vn(vWp*0.12)*7.0)*0.5+0.5)*1.4', 0.09, 70));
    };
    return m;
  };
}
// a soft reflection of the sky in metal, wet hide and glass, refreshed when a calamity changes the heavens
function envRefresh() {
  if (!surfOn() || !G.renderer || !G.scene || typeof THREE.PMREMGenerator !== 'function') return;
  try {
    const B = (G.curBiome && BIOMES[G.curBiome]) || BIOMES.plains || {}, sky = B.sky || ['#8aa0b8', '#c8d0d8'], fog = B.fog || '#9fb8c8', gr = (B.g && B.g[0]) || '#4a5a3a';
    const es = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 24, 12), cols = [], P = geo.attributes.position;
    const k = 0.42, top = hexRgb(sky[0]), hor = hexRgb(fog), bot = hexRgb(gr);
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10, c = y > 0 ? top.map((v, j) => lerp(hor[j], v, Math.min(1, y * 1.6))) : bot.map((v, j) => lerp(hor[j], v * 0.6, Math.min(1, -y * 3))); cols.push(c[0] * k, c[1] * k, c[2] * k); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    es.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); sun.position.set(5, 7, 3); es.add(sun);
    G._pmrem = G._pmrem || new THREE.PMREMGenerator(G.renderer);
    const rt = G._pmrem.fromScene(es, 0.04);
    if (G._envRT) G._envRT.dispose();
    G._envRT = rt; G.scene.environment = rt.texture;
    geo.dispose();
  } catch (e) { G.scene.environment = null; }
}
{
  const at = applyTheme;
  applyTheme = function (id, o) { at(id, o); G._envT = 0.4; };
  const ag = applyGfx;
  applyGfx = function () { ag(); if (G.scene) { if (surfOn()) G._envT = 0.2; else G.scene.environment = null; } };
}
