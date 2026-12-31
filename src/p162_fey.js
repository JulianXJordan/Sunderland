// ======================= Fey: float on their wings (Julian, Dec 25) =======================
// Fey are scale 0.68 (p2_data) and Muse's approved bodies carry enlarged wings in the 'hide' group, weighted to the torso
// (no wing bones in the 19-bone contract). The game side: the body hovers with its feet off the ground and a slow bob,
// and the wings beat by a hinge at the spine in the vertex shader, applied in the body's bind space before skinning.
const FEY = { hover: 0.17, bob: 0.035, amp: 0.62, rate: 6.2, z0: 0.035, u: { value: 0 } };
function feyKind(k) { return /^fey_[mf]$/.test(k || ''); }
function feyFlapMat(mt, M) {
  if (!mt || mt.userData.feyFlap) return;
  const Mi = M.clone().invert();
  mt.userData.feyFlap = true;
  const prev = mt.onBeforeCompile;
  mt.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uFeyFlap = FEY.u; sh.uniforms.uFeyM = { value: M }; sh.uniforms.uFeyMi = { value: Mi }; sh.uniforms.uFeyZ0 = { value: FEY.z0 };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uFeyFlap; uniform mat4 uFeyM; uniform mat4 uFeyMi; uniform float uFeyZ0;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 nP = (uFeyM * vec4(transformed, 1.0)).xyz; float bk = nP.z - uFeyZ0;   // bind space: +z is behind the back, x across the shoulders
        if (bk > 0.0) { float ax = abs(nP.x), s = sign(nP.x), a = uFeyFlap * smoothstep(0.02, 0.12, ax), ca = cos(a), sa = sin(a);
          nP.x = s * (ax * ca - bk * sa); nP.z = uFeyZ0 + ax * sa + bk * ca; transformed = (uFeyMi * vec4(nP, 1.0)).xyz; } }`);
  };
  const ck = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : null;
  mt.customProgramCacheKey = () => (ck ? ck() : '') + 'feyflap';
  mt.needsUpdate = true;
}
{
  const rp = rcPrep;
  rcPrep = function (kind, gl) {
    const r = rp.apply(this, arguments);
    if (feyKind(kind)) try {
      const root = gl.scene || gl.scenes[0]; root.updateMatrixWorld(true);
      root.traverse((o) => { if (o.isMesh && rcPiece(o) === 'hide') for (const mt of (Array.isArray(o.material) ? o.material : [o.material])) feyFlapMat(mt, o.matrixWorld.clone()); });
      FEY.ready = (FEY.ready || 0) + 1;
    } catch (e) { if (G.dbg) console.log('fey prep', e); }
    return r;
  };
}
// feet off the ground and a slow bob between wingbeats; the clip driver (p168) calls this too
function feyLift(m) {
  try {
    const S = m._rc; if (!S || !S.inst || !feyKind(S.kind)) return;
    const gs = m.g.scale.y || 1, t = G.time || 0, ph = ((S.h >>> 3) % 97) * 0.13;
    S.inst.root.position.y += (FEY.hover + Math.sin(t * 2.1 + ph) * FEY.bob) / gs;
  } catch (e) {}
}
{
  const rd = rcDrive;
  rcDrive = function (m) {
    const r = rd.apply(this, arguments);
    feyLift(m);
    return r;
  };
}
{
  const uf = updateFx;
  updateFx = function (dt) {
    uf.apply(this, arguments);
    const t = G.time || 0; FEY.u.value = FEY.amp * (0.5 + 0.5 * Math.sin(t * FEY.rate)) + 0.04; // wings sweep back and open again
  };
}

// ======================= Aasimar: a soft glow on the fused halo (Julian, Dec 27) =======================
// The approved bodies carry the halo inside the 'hide' group: a ring standing behind the head. Only that ring glows —
// picked out in bind space (behind the skull, at head height) — with a faint warm light that breathes slowly.
// Nothing else on the approved art changes.
const HALO = { col: [1.0, 0.88, 0.62], k: 0.42, u: { value: 0.42 } };
function haloGlowMat(mt, M) {
  if (!mt || mt.userData.haloGlow) return;
  mt.userData.haloGlow = true;
  const prev = mt.onBeforeCompile;
  mt.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    sh.uniforms.uHaloK = HALO.u; sh.uniforms.uHaloM = { value: M }; sh.uniforms.uHaloCol = { value: new THREE.Color(HALO.col[0], HALO.col[1], HALO.col[2]) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uHaloM; varying float vHalo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 hP = (uHaloM * vec4(position, 1.0)).xyz; vHalo = smoothstep(0.07, 0.11, hP.z) * smoothstep(0.5, 0.6, hP.y); }');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uHaloK; uniform vec3 uHaloCol; varying float vHalo;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHaloCol * (uHaloK * vHalo);');
  };
  const ck = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : null;
  mt.customProgramCacheKey = () => (ck ? ck() : '') + 'haloglow';
  mt.needsUpdate = true;
}
{
  const rp = rcPrep;
  rcPrep = function (kind, gl) {
    const r = rp.apply(this, arguments);
    if (/^aasimar_[mf]$/.test(kind)) try {
      const root = gl.scene || gl.scenes[0]; root.updateMatrixWorld(true);
      root.traverse((o) => { if (o.isMesh && rcPiece(o) === 'hide') for (const mt of (Array.isArray(o.material) ? o.material : [o.material])) haloGlowMat(mt, o.matrixWorld.clone()); });
      HALO.ready = (HALO.ready || 0) + 1;
    } catch (e) { if (G.dbg) console.log('halo prep', e); }
    return r;
  };
  const uf = updateFx;
  updateFx = function (dt) { uf.apply(this, arguments); HALO.u.value = HALO.k * (0.85 + 0.15 * Math.sin((G.time || 0) * 1.3)); }; // a slow breath, never off
}
