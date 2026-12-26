// ---------- glTF art runtime: decode the embedded GLBs (p93_artdata.js) after boot and swap them in for matching procedural models ----------
// Creatures get an AnimationMixer driven by the game's own animation signals (mv, m.atk wind-up, m.fol follow-through, flash = hit,
// e.dead = death) with procedural layers on top (head turns to the player, body pitches/rolls to the slope).
// Everything falls back to the procedural models until the art is decoded, when it fails, on Low graphics, or without real three.js.
const GLBA = { st: 'idle', lib: {}, err: null, ms: 0, t0: 0, live: 0 };
// what each embedded asset is and how it plugs into the game (see art/PIPELINE.md)
const GLB_ART = {
  // parked (looked worse than the procedural versions in the in-game comparison, see art/PROGRESS.txt): p_rocks, p_shrub; pilot w_mace/w_sword/w_staff superseded by w_set_*
  p_deadtree: { kind: 'prop', shadow: true, h: 4.2 },
  boar: { kind: 'creature', shape: 'beast', variant: 'boar', lum: 0.157, h: 1.9, wind: 0.45, head: [0, 1.06, -1.15], eyes: [[-0.215, 1.09, -1.5], [0.215, 1.09, -1.5]], eyeR: 0.034, look: ['neck', 'head'], legs: ['fu_L', 'fu_R', 'hu_L', 'hu_R'], tail: 'tail1', walk: 1.25, run: 2.9 },
};
if (typeof GLB_META !== 'undefined') for (const n in GLB_META) GLB_ART[n] = Object.assign({}, GLB_META[n], GLB_ART[n] || {});
const glbOn = () => (GLBA.st === 'loading' || GLBA.st === 'ready') && !(G && G.noGlb) && (G.gfx === undefined || G.gfx > 0);
function glbB64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
// Decoding is lazy and prioritised: a model asked for before it is decoded is built procedurally this once and jumps the queue
// (glbNeed); everything else decodes in the background, one asset per idle slice, so a frame never carries more than one parse.
// GLBA.times[name] = ms of main-thread work (base64 + parse) and ms until the textures were ready.
function glbNeed(n) {
  if (!n || GLBA.lib[n] || !GLBA.q) return;
  const i = GLBA.q.indexOf(n); if (i > 0) { GLBA.q.splice(i, 1); GLBA.q.unshift(n); }
  if (GLBA.kick) GLBA.kick();
}
function glbBoot() {
  if (GLBA.st !== 'idle') return;
  if (typeof THREE === 'undefined' || !THREE.Loader || !THREE.SkinnedMesh || !THREE.AnimationMixer || typeof GLB_DATA === 'undefined' || typeof WebAssembly === 'undefined' || typeof atob !== 'function') { GLBA.st = 'off'; return; }
  GLBA.st = 'loading'; GLBA.t0 = performance.now(); GLBA.times = {};
  let V; try { V = glbVendor(); } catch (e) { GLBA.st = 'off'; GLBA.err = String(e); return; }
  const loader = new THREE.GLTFLoader(); loader.setMeshoptDecoder(V.MeshoptDecoder);
  // props first (chunks are built from them all the time), then creatures of the current chapter, then the rest
  const fams = (G && G.chapterInfo && G.chapterInfo.fams) || [], sh = fams.map((f) => f.shape);
  const rank = (n) => { const A = GLB_ART[n] || {}; return A.kind === 'prop' || A.kind === 'props' || A.kind === 'kit' || A.kind === 'weapons' ? 0 : (A.kind === 'creature' && sh.indexOf(A.shape) >= 0) || (A.kind === 'parts' && (sh.indexOf('humanoid') >= 0 || sh.indexOf('brute') >= 0)) ? 1 : 2; };
  GLBA.q = Object.keys(GLB_DATA).filter((n) => GLB_ART[n]).sort((a, b) => rank(a) - rank(b));
  let busy = 0, running = 0, propsLeft = GLBA.q.filter((n) => rank(n) === 0).length;
  const idle = (f) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 250 }) : setTimeout(f, 16));
  const next = () => {
    if (running >= 3) return; // main-thread work per asset is a few ms; the wait is texture decoding off-thread, so overlap three
    if (!GLBA.q.length) { if (running) return; GLBA.st = 'ready'; GLBA.ms = Math.round(performance.now() - GLBA.t0); GLBA.busy = Math.round(busy); if (typeof console !== 'undefined') console.log('GLB ready ' + Object.keys(GLBA.lib).join(',') + ' in ' + GLBA.ms + 'ms (main-thread ' + GLBA.busy + 'ms) ' + JSON.stringify(GLBA.times)); return; }
    const n = GLBA.q.shift(), t = performance.now(); running++;
    try {
      const buf = glbB64(GLB_DATA[n]);
      loader.parse(buf, '', (gl) => { const t1 = performance.now(); let ok = false; try { GLBA.lib[n] = glbPrep(n, gl); ok = true; } catch (e) { GLBA.err = n + ': ' + e; } const w = performance.now() - t1; busy += w; GLBA.times[n] = [Math.round(GLBA.times[n + '_s'] + w), Math.round(performance.now() - t)]; delete GLBA.times[n + '_s']; running--; if (ok && (GLB_ART[n].kind === 'prop' || GLB_ART[n].kind === 'props' || GLB_ART[n].kind === 'kit' || GLB_ART[n].kind === 'weapons') && --propsLeft === 0) glbRefresh(); idle(next); },
        (e) => { GLBA.err = n + ': ' + (e && e.message); running--; idle(next); });
      const sync = performance.now() - t; busy += sync; GLBA.times[n + '_s'] = sync;
    } catch (e) { GLBA.err = n + ': ' + e; running--; idle(next); }
    if (running < 3) idle(next);
  };
  GLBA.kick = () => idle(next);
  V.MeshoptDecoder.ready.then(() => idle(next)).catch((e) => { GLBA.st = 'off'; GLBA.err = String(e); });
}
// one-time fix-ups of a decoded asset: cut-out fur/leaf materials, tint mask attribute, shadows
function glbPrep(name, gl) {
  const A = GLB_ART[name], root = gl.scene || gl.scenes[0];
  if (A.kind === 'kit') return glbKitPrep(name, A, root);
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false; o.frustumCulled = !o.isSkinnedMesh;
    const g = o.geometry, mt = o.material;
    if (g.attributes.color) {
      const c = g.attributes.color; g.setAttribute('tmask', c); g.deleteAttribute('color');
      if (A.variants) { // r128 getY returns raw integers for normalized attributes
        const ar = c.array, mx = !c.normalized ? 1 : ar instanceof Uint8Array ? 255 : ar instanceof Uint16Array ? 65535 : ar instanceof Int8Array ? 127 : ar instanceof Int16Array ? 32767 : 1;
        const n = c.count, t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = c.getY(i) / mx; g.setAttribute('tvar0', new THREE.BufferAttribute(t, 1));
      }
    }
    if (mt) {
      mt.vertexColors = false;
      if (/_cut/.test(mt.name || '')) { mt.transparent = false; mt.alphaTest = 0.5; mt.depthWrite = true; mt.side = THREE.DoubleSide; }
      else if (/_goo/.test(mt.name || '')) { mt.transparent = true; mt.opacity = A.goo || 0.8; mt.depthWrite = false; mt.roughness = 0.3; }
      else mt.transparent = false;
      if (mt.map) mt.map.anisotropy = 4;
      mt.envMapIntensity = 0.6;
      if (mt.metalness > 0.4) mt.metalness = 0.4; // the game lights everything as dielectric; full metal reads black without a bright environment
    }
  });
  const clips = {}; for (const c of gl.animations || []) clips[c.name] = c;
  // assets with in-mesh variants (A.variants): vertex colour G = variant/4 (0 = shared). One index buffer per variant that keeps
  // only the shared triangles and that variant's, sharing the vertex buffers (shadows and LOD follow for free).
  const vgeo = {};
  if (A.variants) root.traverse((o) => {
    if (!o.isMesh || !o.geometry.index || !o.geometry.attributes.tvar0) return;
    const g = o.geometry, tv = g.attributes.tvar0, ix = g.index.array, out = [];
    for (let k = 1; k <= A.variants.length; k++) {
      const keep = []; for (let i = 0; i < ix.length; i += 3) { let ok = true; for (let j = 0; j < 3; j++) { const v = Math.round(tv.getX(ix[i + j]) * 4); if (v && v !== k) { ok = false; break; } } if (ok) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
      const ng = new THREE.BufferGeometry(); for (const a in g.attributes) if (a !== 'tvar0') ng.setAttribute(a, g.attributes[a]);
      ng.setIndex(keep); ng.boundingSphere = g.boundingSphere; ng.boundingBox = g.boundingBox; out[k] = ng;
    }
    g.deleteAttribute('tvar0'); vgeo[o.name] = out;
  });
  const L = { name, A, root, clips, vgeo };
  if (A.kind === 'prop' || A.kind === 'props') glbPropIndex(name, L);
  return L;
}
// a tint shader: albedo * mix(1, tint, mask) where the mask is the mesh's baked vertex colour (fur 1, ivory/hoof 0)
function glbTintMat(src, tint, L0) {
  const mt = src.clone(); mt.userData.tint = { value: new THREE.Color(1, 1, 1) }; if (tint) mt.userData.tint.value.copy(tint);
  mt.userData.l0 = { value: L0 || 0.2 };
  mt.onBeforeCompile = (sh) => {
    sh.uniforms.uTint = mt.userData.tint; sh.uniforms.uL0 = mt.userData.l0;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float tmask;\nvarying float vTm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTm = tmask;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint;\nuniform float uL0;\nvarying float vTm;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat gLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = mix(diffuseColor.rgb, uTint * (1.15 * gLum / uL0), vTm * 0.85);');
  };
  mt.customProgramCacheKey = () => 'glbtint';
  return mt;
}
// family colour -> multiplier for the natural albedo: keeps its hue, keeps the texture readable
// family colour (linear) the tinted texels take on: the procedural model's own body colour, never quite black
const GLB_TG = 0.7;
function glbTint(hex) {
  // the procedural kit feeds family colours to the shader unconverted (sRGB values read as linear), so the procedural models look
  // brighter than the hex; a softened conversion (linear^0.7) keeps the art level with them (full sRGB->linear read ~2x darker)
  const c = new THREE.Color(hex || '#a08060'); c.convertSRGBToLinear && c.convertSRGBToLinear(); c.r = Math.pow(c.r, GLB_TG); c.g = Math.pow(c.g, GLB_TG); c.b = Math.pow(c.b, GLB_TG);
  const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; if (l < 0.025) { const k = 0.025 / Math.max(l, 1e-3); c.r = c.r * k + 0.004; c.g = c.g * k + 0.004; c.b = c.b * k + 0.004; }
  return c;
}

// the art arrived after the world was built (slow device / quick start): rebuild the viewmodel and let the chunks rebuild around the player
function glbRefresh() {
  if (!glbOn() || typeof G === 'undefined' || !G.P) return;
  try { if (G.P.ch && typeof buildViewmodel === 'function') buildViewmodel(); } catch (e) {}
  try { if (G.state === 'explore' && !G.inArena && typeof clearChunks === 'function') clearChunks(); } catch (e) {}
  try { if (G.state === 'explore' && !G.inArena && typeof clearGates === 'function') clearGates(); } catch (e) {} // dungeon gates are stateless: rebuilt next update with the kit gate
}
// ===== creatures =====
const GLB_V3 = typeof THREE !== 'undefined' && THREE.Vector3 ? [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] : [];
// which in-mesh variant (1-based) a family gets, or -1 if the asset does not have it
function glbVariant(A, fam) {
  if (!A.variants) return 0;
  const v = fam[A.vkey] !== undefined && fam[A.vkey] !== null ? fam[A.vkey] : A.variants[(fam.seed | 0) % A.variants.length];
  const i = typeof v === 'number' ? v : A.variants.indexOf(v); return i >= 0 && i < A.variants.length ? i + 1 : -1;
}
function glbCreature(name, fam, mul) {
  const L = GLBA.lib[name]; if (!L || !THREE.SkeletonUtils) return null;
  const A = L.A, sc = (fam.sc || 1) * (mul || 1), vi = glbVariant(A, fam); if (vi < 0) return null;
  const root = THREE.SkeletonUtils.clone(L.root), mats = [], tint = glbTint(fam.col);
  if (vi) root.traverse((o) => { const vg = o.isMesh && L.vgeo[o.name]; if (vg && vg[vi]) o.geometry = vg[vi]; });
  const lod = []; root.traverse((o) => { if (o.isMesh) { o.material = glbTintMat(o.material, tint, A.lum / (A.bright || 1)); mats.push(o.material); lod.push(o); } });
  // level of detail: <name>_lod (<= 1.2k tris, no hair cards) far from the camera
  const isLo = (o) => /_lod$/.test(o.name) || !!(o.parent && /_lod$/.test(o.parent.name)); // the LOD mesh may sit under a '<name>_lod' node
  const lo = lod.find(isLo), hi = lod.filter((o) => o !== lo); if (lo) lo.visible = false;
  const g = new THREE.Group(), body = new THREE.Group(), tilt = new THREE.Group(); body.scale.setScalar(sc); g.add(body); body.add(tilt); tilt.add(root);
  const bone = {}; root.traverse((o) => { if (o.isBone || o.type === 'Bone') bone[o.name] = o; });
  g.updateMatrixWorld(true);
  // a socket on the head bone that has the procedural head's frame (decorations and extra eyes are placed in it)
  const hb = bone.head, sock = new THREE.Object3D();
  if (hb) {
    const M = new THREE.Matrix4().makeTranslation(A.head[0] * sc, A.head[1] * sc, A.head[2] * sc);
    const inv = new THREE.Matrix4().copy(hb.matrixWorld).invert(); M.premultiply(inv); M.decompose(sock.position, sock.quaternion, sock.scale);
    sock.scale.setScalar(1); hb.add(sock);
    // eyes glow in the family accent, as the procedural creatures' do
    if (A.eyes) { const em = new THREE.MeshBasicMaterial({ color: hexInt(fam.acc || '#ffcc66') }); for (const e of A.eyes) { const s = new THREE.Mesh(GEO.sph, em), p = new THREE.Vector3(e[0] * sc, e[1] * sc, e[2] * sc); hb.worldToLocal(p); s.position.copy(p); s.scale.setScalar(A.eyeR * 2 * sc / (hb.getWorldScale(new THREE.Vector3()).x || 1)); hb.add(s); } }
  }
  // extra glows on named bones (e.g. the cold fire in a skeleton's ribs): [game pos, radius, bone, variant (optional)]
  if (A.glows) { const em = new THREE.MeshBasicMaterial({ color: hexInt(fam.acc || '#ffcc66') }); for (const q of A.glows) { const b = bone[q[2]]; if (!b || (q[3] && q[3] !== vi)) continue; const s = new THREE.Mesh(GEO.sph, em), p = new THREE.Vector3(q[0][0] * sc, q[0][1] * sc, q[0][2] * sc); b.worldToLocal(p); s.position.copy(p); s.scale.setScalar(q[1] * 2 * sc / (b.getWorldScale(new THREE.Vector3()).x || 1)); b.add(s); } }
  const jaw = new THREE.Object3D(); sock.add(jaw);
  const mixer = new THREE.AnimationMixer(root), act = {};
  for (const k in L.clips) { const a = mixer.clipAction(L.clips[k]); a.enabled = true; a.setEffectiveWeight(0); a.play(); act[k] = a; }
  for (const k of ['attack', 'hit', 'death', 'idle2']) if (act[k]) { act[k].setLoop(THREE.LoopOnce, 1); act[k].clampWhenFinished = true; act[k].timeScale = 0; }
  const parts = { legs: (A.legs || []).map((n) => bone[n]).filter(Boolean), head: sock, jaw, tail: bone[A.tail] || new THREE.Object3D() };
  const m = Object.assign({ g, body, bs: sc, parts, mats, sc, h: A.h * sc, shape: A.shape, kit: null }, CDEF);
  m.glb = { name, A, mixer, act, bone, tilt, lo, hi, far: false, w: {}, look: 0, pitch: 0, roll: 0, hitT: 9, dieT: -1, i2: 4 + Math.random() * 8, i2T: -1, ph: Math.random() * 10 };
  GLBA.live++;
  return m;
}
function glbW(G2, k, v, dt, rate) { const c = G2.w[k] || 0, n = c + (v - c) * Math.min(1, dt * (rate || 10)); G2.w[k] = n; return n; }
// drive one creature: blend idle/walk/run by speed, scrub attack by wind-up/follow-through, layer hit, then procedural look + slope
function glbAnimate(m, t, mv, dt) {
  const Z = m.glb, A = Z.A, act = Z.act; dt = Math.min(dt || 0.016, 0.1);
  stepPhase(m, dt);
  const wind = m.atk > 0 ? m.atk : 0, fol = m.fol > 0 ? 1 - m.fol : -1, atk = wind > 0 || fol >= 0;
  const run = clamp((mv - 0.8) / 0.4, 0, 1), walk = clamp(mv / 0.35, 0, 1) * (1 - run), still = 1 - clamp(mv / 0.35, 0, 1);
  // a snort/sniff now and then while standing
  if (act.idle2) { if (Z.i2T < 0 && still > 0.9 && !atk) { Z.i2 -= dt; if (Z.i2 < 0) { Z.i2T = 0; Z.i2 = 7 + Math.random() * 9; } } if (Z.i2T >= 0) { Z.i2T += dt; if (Z.i2T > act.idle2.getClip().duration || atk || still < 0.5) Z.i2T = -1; } }
  const i2 = glbW(Z, 'i2', Z.i2T >= 0 ? 1 : 0, dt, 6), ak = glbW(Z, 'atk', atk ? 1 : 0, dt, atk ? 30 : 7);
  Z.hitT += dt; const hd = act.hit ? act.hit.getClip().duration : 0.4, hw = Z.hitT < hd ? 0.9 * (1 - Z.hitT / hd) : 0;
  const base = 1 - ak, wI = base * still * (1 - i2), wI2 = base * still * i2, wW = base * walk, wR = base * run;
  const set = (k, w) => { if (act[k]) act[k].setEffectiveWeight(w); };
  set('idle', wI); set('idle2', wI2); set('walk', wW); set('run', wR); set('attack', ak); set('hit', hw); set('death', 0);
  if (act.walk) act.walk.timeScale = clamp(0.6 + mv * 0.9, 0.6, 1.6); if (act.run) act.run.timeScale = clamp(0.7 + (mv - 0.8) * 0.8, 0.7, 1.4);
  if (act.idle2) act.idle2.time = Math.max(0, Z.i2T);
  if (act.attack) { const d = act.attack.getClip().duration, w0 = A.wind || 0.45; act.attack.time = atk ? (wind > 0 ? wind * w0 : w0 + fol * (1 - w0)) * d : act.attack.time; }
  if (act.hit) act.hit.time = Math.min(Z.hitT, hd);
  Z.mixer.update(dt);
  if (Z.lo && G.camera) { const e = m.g.matrixWorld.elements, c = G.camera.position, d2 = (e[12] - c.x) ** 2 + (e[14] - c.z) ** 2, R = 16 * Math.max(1, m.bs || 1), far = Z.far ? d2 > R * R * 0.8 : d2 > R * R; if (far !== Z.far) { Z.far = far; Z.lo.visible = far; for (const o of Z.hi) o.visible = !far; } }
  glbLayer(m, dt, mv);
}
// procedural layers after the mixer: head/neck turn toward the player; body follows the slope of the ground
function glbLayer(m, dt, mv) {
  const Z = m.glb, A = Z.A, g = m.g;
  if (!g.parent || typeof G === 'undefined' || !G.P) return;
  const v = GLB_V3[0], w = GLB_V3[1];
  // look: target yaw in body space, clamped and smoothed, split over neck and head
  let yaw = 0;
  if (!(m.atk > 0) && G.P.pos) {
    v.set(G.P.pos.x, (G.P.pos.y || 0) + 1.2, G.P.pos.z); m.body.worldToLocal(v);
    if (v.lengthSq() < 900) yaw = clamp(Math.atan2(-v.x, -v.z), -0.75, 0.75);
  }
  Z.look += (yaw - Z.look) * Math.min(1, dt * 4);
  if (Math.abs(Z.look) > 0.01 && A.look) {
    const parts = A.look.map((n) => Z.bone[n]).filter(Boolean);
    for (let i = 0; i < parts.length; i++) {
      const b = parts[i], p = b.parent; if (!p) continue;
      const qb = p.getWorldQuaternion(new THREE.Quaternion()).invert(), axis = w.set(0, 1, 0).applyQuaternion(m.body.getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(qb).normalize();
      b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, Z.look / parts.length));
    }
  }
  // slope: sample the ground ahead/behind/left/right of the body (not for fliers)
  if (!A.fly && typeof groundY === 'function') {
    const e = g.matrixWorld.elements, fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1, L = 1.1 * m.bs, W = 0.5 * m.bs, px = e[12], pz = e[14];
    const ux = fx / fl, uz = fz / fl;
    const yf = groundY(px + ux * L, pz + uz * L), yb = groundY(px - ux * L, pz - uz * L), yl = groundY(px - uz * W, pz + ux * W), yr = groundY(px + uz * W, pz - ux * W);
    const pt = clamp(Math.atan2(yf - yb, 2 * L), -0.45, 0.45), rl = clamp(Math.atan2(yl - yr, 2 * W), -0.3, 0.3) * 0.6;
    Z.pitch += (pt - Z.pitch) * Math.min(1, dt * 6); Z.roll += (rl - Z.roll) * Math.min(1, dt * 6);
    Z.tilt.rotation.set(Z.pitch, 0, Z.roll);
    Z.tilt.position.y = -Math.abs(Z.pitch) * 0.25 * m.bs - Math.abs(Z.roll) * 0.2 * m.bs; // keep the low feet on the ground
  }
}
function glbDie(m, dt) {
  const Z = m.glb, act = Z.act; if (!act.death) return false;
  if (Z.dieT < 0) { Z.dieT = 0; for (const k in act) act[k].setEffectiveWeight(0); }
  Z.dieT += dt; const d = act.death.getClip().duration;
  for (const k in act) if (k !== 'death') act[k].setEffectiveWeight(Math.max(0, act[k].getEffectiveWeight() - dt * 8));
  act.death.setEffectiveWeight(1); act.death.time = Math.min(Z.dieT, d);
  Z.mixer.update(dt);
  return Z.dieT < d + 0.6;
}
// which embedded creature replaces a procedural build (null = keep procedural)
function glbPickCreature(fam) {
  if (!glbOn() || !fam || fam.uq || fam._hydra) return null;
  const v = fam.shape === 'beast' ? (fam._bv || ['wolf', 'boar', 'stag', 'bear'][fam.seed % 4]) : null;
  for (const n in GLB_ART) {
    const A = GLB_ART[n]; if (!A || A.kind !== 'creature' || A.shape !== fam.shape || (A.variant && A.variant !== v)) continue;
    if (A.variants && glbVariant(A, fam) < 0) continue;
    if (A.seedMod && (fam.seed | 0) % A.seedMod[0] !== A.seedMod[1]) continue; // this asset covers only one of the procedural forms
    if (GLBA.lib[n]) return n; glbNeed(n); return null; // not decoded yet: procedural this time, decode it next
  }
  return null;
}
{
  // 1. the creature builders: shapes/variants with embedded art become the rigged model (dressing, mutations and boss trims still apply on top)
  for (const k of Object.keys(C_BUILD)) {
    const cb = C_BUILD[k];
    C_BUILD[k] = function (fam, mul, rng) { const n = glbPickCreature(fam); if (n) { try { const m = glbCreature(n, fam, mul); if (m) { m.fam = fam; return m; } } catch (e) { GLBA.err = 'creature: ' + e; } } return cb(fam, mul, rng); };
  }
  // 1b. dressing anchors: art creatures carry their own (sampled on their surface at build time)
  if (typeof dressAnchors === 'function') {
    const da = dressAnchors;
    dressAnchors = function (m) {
      const D = m && m.glb && m.glb.A.dress; if (!D) return da(m);
      // a body anchor may name a bone (q[2]): it is re-expressed in that bone's rest frame so the trimming rides the animation
      m.g.updateMatrixWorld(true);
      const onBone = (q) => {
        const b = q[2] && m.glb.bone[q[2]]; if (!b) return { par: m.body, p: q[0], n: q[1], k: 1 };
        const M = new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(m.body.matrixWorld), sk = new THREE.Vector3().setFromMatrixScale(M).x || 1;
        const p = new THREE.Vector3(q[0][0], q[0][1], q[0][2]).applyMatrix4(M), n = new THREE.Vector3(q[1][0], q[1][1], q[1][2]).transformDirection(M);
        return { par: b, p: [p.x, p.y, p.z], n: [n.x, n.y, n.z], k: sk };
      };
      return D.body.map(onBone).concat(m.parts.head ? D.head.map((q) => ({ par: m.parts.head, p: q[0], n: q[1], k: 0.8 })) : []);
    };
  }
  // 2. animation: mixer-driven models bypass the procedural animators (but keep the per-model xan hooks and the perf cull)
  const am = animateModel;
  animateModel = function (m, t, mv, dt) { if (m && m.glb) { if (m._pfc) return; glbAnimate(m, t, mv || 0, dt || 0.016); if (m.xan) { try { m.xan(t, mv || 0, dt || 0.016); } catch (e) {} } return; } return am(m, t, mv, dt); };
  // 3. hits: a flash on means the creature was struck
  const fm = flashModel;
  flashModel = function (m, on) { if (m && m.glb && on && m.glb.hitT > 0.12) m.glb.hitT = 0; return fm(m, on); };
  // 4. death: play the death clip and hold the corpse before the game's shrink-away
  const se = syncEnt;
  syncEnt = function (e, dt) {
    se(e, dt);
    const m = e && e.m; if (!m || !m.glb || !e.dead) return;
    if (glbDie(m, Math.min(dt || 0.016, 0.1))) { e.fade = 0.5 + dt; if (e.mesh) e.mesh.rotation.z = -dt * 2; }
  };
}
// ===== weapons: shared-atlas weapon sets (kind 'weapons', meta.items {obj: {type, names}}) =====
// Hybrid swap: the procedural weapon is still built (same grip origin, girth scale, glows, bow strings / arrow, ornaments, userData);
// its kit meshes (direct children with slot-tagged materials) are hidden and the sculpted mesh is added in the same local frame.
// The variant's metal colour (vr[2]) tints the art's steel/iron relative to the base steel, as the procedural kit does.
const GLB_WPN = {}; for (const n in GLB_ART) { const A = GLB_ART[n]; if (A.kind === 'weapons') for (const o in A.items) { const it = A.items[o]; for (const v of it.names) (GLB_WPN[it.type] = GLB_WPN[it.type] || {})[v] = { set: n, obj: o }; } }
const GLB_WBASE = [0xcf / 255, 0xd6 / 255, 0xde / 255];
function glbWeaponArt(w, it, vr, mats) {
  const L = GLBA.lib[it.set]; if (!L) return false;
  const src = L.root.getObjectByName(it.obj); if (!src) return false;
  const g = new THREE.Group(); g.name = 'glbw'; const tint = vr && vr[2] ? new THREE.Color(hexInt(vr[2])) : null;
  src.updateMatrixWorld(true);
  const add = (o) => {
    if (!o.isMesh) return; const mt = o.material.clone();
    if (tint && /_(steel|iron)$/.test(mt.name || '')) mt.color.setRGB(Math.min(1.15, tint.r / GLB_WBASE[0]), Math.min(1.15, tint.g / GLB_WBASE[1]), Math.min(1.15, tint.b / GLB_WBASE[2]));
    if (mats) mats.push(mt);
    const m = new THREE.Mesh(o.geometry, mt); m.castShadow = true; m.applyMatrix4(o.matrixWorld); g.add(m);
  };
  if (src.isMesh) add(src); src.traverse((o) => { if (o !== src) add(o); });
  if (!g.children.length) return false;
  // hide the procedural kit meshes and its small gem/glow meshes; keep elemental ornaments (basic materials) and child groups (bow strings, arrow)
  for (const c of w.children) if (c.isMesh && c !== g && !(c.material && c.material.type === 'MeshBasicMaterial')) c.visible = false;
  w.add(g); w.userData.glb = it.obj; return true;
}
{
  const wm = weaponMesh;
  weaponMesh = function (type, mats, glow, vr) {
    const w = wm(type, mats, glow, vr);
    const it = w && glbOn() && vr && GLB_WPN[type] && GLB_WPN[type][vr[0]];
    if (it) { if (GLBA.lib[it.set]) { try { glbWeaponArt(w, it, vr, mats); } catch (e) { GLBA.err = 'weapon: ' + e; } } else glbNeed(it.set); }
    return w;
  };
}

// ===== props (batch 3) =====
// Every prop builder result goes through propMesh() (chunks, the p85 step builder, towns, harbours, sites), so that is where the art
// goes in: the wrapped propItems() still runs the procedural builder (same rng draws, same collider) and, for a kind that has art,
// returns MARKER items {geo: glbMk(obj), m: Matrix4, c: [tint rgb | null, jitter rgb]} instead of its parts; propMesh() turns the
// markers into InstancedMeshes (one per mesh part, hi + LOD, switched by distance in glbPropTick) next to whatever stays procedural.
// (The old buildChunk() hook never fired in play: the p85 step builder does not call buildChunk.)
// Trees that the game draws as painted sprites keep their sprite for the far view; within GLB_TREE_R the near-tree manager shows
// the 3D tree (hi / LOD) at the sprite's place and size and collapses that one sprite.
// Per-instance colour: itint = the target colour for texels with the asset's tint mask (foliage, cloth; vertex colour R), or r < 0
// for none; ijit = a multiplier on the whole albedo (the sprite's own brightness / calamity tint, or a small jitter).
const GLB_MKS = {};
function glbMk(obj) { return GLB_MKS[obj] || (GLB_MKS[obj] = { isGlbMark: true, obj }); }
const GLB_OBJ = {}; // object name -> { set, meshes: [{ geo, mat, rel }], lod: same | null, A: item meta }
// kind -> how its art is placed. obj: object (or alt: [objs], picked by hash); s: scale multiplier; man: man-made (keeps human size,
// p80 xk(s)); n/spread: a row of n; tint(): target colour (hex) for the masked texels; tree: { tile: { obj, tint } } sprite trees.
// layout(k, h): [[obj, x, y, z, yaw, scale]] several pieces in the prop's frame. keep(item): procedural parts to keep.
const GLB_PK = {
  xp_columns: { obj: 's_column', man: 1, layout: () => [['s_column', -2.2, 0, 0, 0.3, 1], ['s_column_b', 0, 0, 0, 1.1, 1], ['s_column', 2.2, 0, 0, 2.0, 0.88], ['s_drum', 0.4, 0, 1.5, 0.3, 1], ['s_drum', -1.4, 0, 1.7, -0.5, 0.7]] },
  xp_ruinarch: { obj: 's_arch', man: 1, s: 1.15, yawOf: () => 0, objOf: (L) => (typeof xgArch === 'function' && L.some((it) => it.geo === xgArch(true)) ? 's_arch_b' : 's_arch') },
  xp_shrine: { obj: 's_shrine', man: 1 },
  xp_runestone: { obj: 's_runestone', man: 1, s: 1.1, yawOf: () => 1, keep: (it, i) => i > 0 }, // the painted bands stay on the carved face
  xp_dolmen: { obj: 's_dolmen' },
  xp_well: { obj: 's_well', man: 1 },
  xp_signpost: { obj: 's_signpost', man: 1 },
  xp_tomb: { obj: 's_tomb', man: 1, s: 1.15 },
  xp_stonelantern: { obj: 's_lantern', man: 1, yawOf: (L) => L.findIndex((it) => it.c && it.c[0] > 0.9 && it.c[1] > 0.7), keep: (it) => !!(it.c && it.c[0] > 0.9 && it.c[1] > 0.7) }, // lit panes stay
  cf_deadtree: { obj: 'p_deadtree', s: 1.0 },
  dead: { tree: { dead: { obj: 'p_deadtree' } } },
  oak: { tree: { oak: { obj: 't_oak', tint: '#4b6e37' }, autumn: { obj: 't_oak', tint: '#c0552a' }, blossom: { obj: 't_oak', tint: '#e4e2dc' } } }, // the jungle/swamp tile stays painted
  pine: { tree: { pine: { obj: 't_pine', tint: '#3a6a50' } } },
  snowpine: { tree: { snowpine: { obj: 't_pine', tint: '#a4c8c8' } } },
  xp_stump: { obj: 'x_stump' },
  log: { obj: 'x_log', s: 1.0 },
  xp_menhir: { obj: 'x_menhir', yawOf: () => 1, keep: (it, i) => i > 0 }, // keeps the glowing runes, the small stones, the moss
  xp_graves: { obj: 'x_grave', man: 1, yawOf: (L) => L.findIndex((it) => it.geo === GEO.sph2), keep: (it) => it.geo === GEO.sph2 || it.geo === GEO.sph || it.geo === GEO.cyl8,
    layout: (h) => [-1, 0, 1].map((i) => ['x_grave', i * 1.3, -0.02, ((h >> (i + 3)) % 5 - 2) * 0.05, ((h >> (i + 6)) % 7 - 3) * 0.05, 1]) },
  xp_cairn: { obj: 'x_cairn' },
  xp_ruinwall: { obj: 'x_ruinwall', man: 1, tint: () => _leafA },
  cf_mushroom: { obj: 'f_mushroom', tint: () => (THEME_ID === 'blight' ? '#8a6a2a' : '#8a3ab8'), scaleOf: (L) => (L[0] && L[0].m ? new THREE.Vector3().setFromMatrixScale(L[0].m).y / 4 : 0) },
  cf_charred: { obj: 'f_charred', yawOf: (L) => L.findIndex((it) => it.geo === GEO.box), keep: (it) => it.geo === GEO.box }, // keeps the glowing ember cracks
  cf_veintree: { obj: 'f_veintree' },
  cf_pod: { obj: 'f_pod' },
  cf_thorn: { obj: 'f_thorn' },
  cf_tubeworm: { obj: 'f_tubeworm' },
  cf_redtree: { obj: 't_oak', s: 0.5, tint: () => '#8a1a22' },
  xp_crates: { obj: 'h_crate', man: 1, layout: () => [['h_crate', 0, 0, 0, 0.1, 1.0], ['h_crate', 1.05, 0, 0.1, -0.2, 0.9], ['h_crate', 0.4, 1.0, 0.05, 0.3, 0.8], ['h_crate', -0.9, 0, 0.5, 0.7, 0.75]] },
  xp_barrels: { obj: 'h_barrel', man: 1, layout: () => [['h_barrel', 0, 0, 0, 0, 1.0], ['h_barrel', 0.75, 0, 0.2, 1.1, 0.91], ['h_barrel', 0.3, 0, -0.7, 2.3, 0.95]] },
};
const GLB_TREE_R = [22, 48]; // metres: 3D hi within [0], 3D LOD within [1], the painted sprite beyond (alpha-card overdraw: keep these tight on phones)
let GLB_PROP_HI = 34;        // static props: chunk-group distance (minus half its radius) for the hi meshes
let GLB_PIN = 0;
function glbHex(h) { const c = new THREE.Color(h); c.convertSRGBToLinear && c.convertSRGBToLinear(); return [Math.pow(c.r, GLB_TG), Math.pow(c.g, GLB_TG), Math.pow(c.b, GLB_TG)]; }
// the prop material: the asset's material + tint mask / per-instance colour; alpha cards get a cut-out shadow depth material
function glbPropMat(src, mask, L0) {
  src.userData.pm = src.userData.pm || {}; const key = mask ? 'm' : 'n'; if (src.userData.pm[key]) return src.userData.pm[key];
  const mt = src.clone(), cut = !!mt.alphaTest; mt.userData = { l0: { value: L0 || 0.25 } };
  mt.onBeforeCompile = (sh) => {
    sh.uniforms.uL0 = mt.userData.l0;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 itint;\nattribute vec3 ijit;\nvarying vec3 vItint;\nvarying vec3 vIjit;' + (mask ? '\nattribute float tmask;\nvarying float vTm;' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvItint = itint; vIjit = ijit;' + (mask ? ' vTm = tmask;' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uL0;\nvarying vec3 vItint;\nvarying vec3 vIjit;' + (mask ? '\nvarying float vTm;' : ''))
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + (mask ? 'if (vItint.r >= 0.0) { float gL = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, vItint * (gL / uL0), clamp(vTm, 0.0, 1.0)); }\n' : '') + 'diffuseColor.rgb *= vIjit;');
  };
  mt.customProgramCacheKey = () => 'glbprop' + key + (cut ? 'c' : '');
  if (cut && THREE.MeshDepthMaterial && THREE.RGBADepthPacking !== undefined) mt.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mt.map, alphaTest: mt.alphaTest, side: THREE.DoubleSide });
  src.userData.pm[key] = mt; return mt;
}
// index a decoded asset's objects (props sets: one top-level node per item, '<item>_lod' its LOD; pilot props: the whole scene)
function glbPropIndex(name, L) {
  const A = L.A; L.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(L.root.matrixWorld).invert ? new THREE.Matrix4().copy(L.root.matrixWorld).invert() : new THREE.Matrix4().getInverse(L.root.matrixWorld);
  const parts = (node) => { const out = []; node.traverse((o) => { if (!o.isMesh) return;
    if (A.tint && !o.geometry.attributes.tmask) o.geometry.setAttribute('tmask', new THREE.BufferAttribute(new Float32Array(o.geometry.attributes.position.count).fill(1), 1)); // gltfpack drops an all-white COLOR_0: that is a full mask
    const mk = !!o.geometry.attributes.tmask; const it = A.items && A.items[node.name]; out.push({ geo: o.geometry, mat: glbPropMat(o.material, mk, (it && it.lum) || A.lum || 0.25), rel: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); }); return out; };
  if (A.kind === 'props') {
    for (const c of L.root.children) { if (/_lod$/.test(c.name)) continue; const it = A.items[c.name]; if (!it) continue; const lod = L.root.children.find((q) => q.name === c.name + '_lod'); GLB_OBJ[c.name] = { set: name, meshes: parts(c), lod: lod ? parts(lod) : null, A: it }; }
  } else GLB_OBJ[name] = { set: name, meshes: parts(L.root), lod: null, A: { h: A.h } };
}
const GLB_OBJSET = {}; // object -> set name (known before decoding, from GLB_META)
for (const n in GLB_ART) { const A = GLB_ART[n]; if (A.kind === 'props') for (const k in A.items) GLB_OBJSET[k] = n; else if (A.kind === 'prop') GLB_OBJSET[n] = n; }
function glbObjReady(obj) { if (GLB_OBJ[obj]) return true; const s = GLB_OBJSET[obj]; if (s && !GLBA.lib[s]) glbNeed(s); return false; }
const GLB_V = typeof THREE !== 'undefined' && THREE.Vector3 ? { q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), m: new THREE.Matrix4() } : null;
function glbMarkItem(obj, x, y, z, yaw, sc, tint, jit) {
  GLB_V.q.setFromAxisAngle(GLB_V.up, yaw);
  return { geo: glbMk(obj), m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), GLB_V.q.clone(), new THREE.Vector3(sc, sc, sc)), c: [tint || null, jit || [1, 1, 1]] };
}
function glbWrapProps() {
  const pi = propItems;
  propItems = function (kind, x, y, z, s, rng) {
    if (GLB_PIN) return pi(kind, x, y, z, s, rng);
    let r; GLB_PIN++; try { r = pi(kind, x, y, z, s, rng); } finally { GLB_PIN--; } // always run the original: same rng draws and the same collider
    const P = GLB_PK[kind]; if (!P || !r || !glbOn()) return r;
    try { return glbPlace(kind, P, r, x, y, z, s) || r; } catch (e) { GLBA.err = 'place: ' + e; return r; }
  };
}
function glbPlace(kind, P, r, x, y, z, s) {
  const h = hashStr(kind + '|' + Math.round(x * 10) + ',' + Math.round(z * 10)), jv = 0.94 + ((h >> 7) % 13) * 0.01;
  let yaw = (h % 6283) / 1000;
  if (P.yawOf) { const i = P.yawOf(r.items); if (i >= 0 && r.items[i].m) { const q = new THREE.Quaternion(); r.items[i].m.decompose(GLB_V.v, q, GLB_V.s); yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ').y; } } // the procedural frame: kept parts line up
  if (P.tree) {
    const sp = r.items.length === 1 && r.items[0].sp;
    if (sp) { // painted tree: keep the sprite, note the 3D tree that replaces it up close
      const tile = typeof ASSET !== 'undefined' && ASSET.sprites ? ASSET.sprites.names[sp.ti] : null, T = P.tree[tile];
      if (!T || !glbObjReady(T.obj)) return r;
      const O = GLB_OBJ[T.obj], k = sp.h / ((O.A.h || 8) * (T.hk || 1));
      sp.glb = { obj: T.obj, x, y: y + (T.dy || 0) * k, z, yaw, s: k, tint: T.tint ? glbHex(T.tint) : null, jit: sp.c || [1, 1, 1], st: 0 };
      return r;
    }
    if (!P.obj) return r;
  }
  const list = P.layout ? P.layout(h, s) : null, out = [];
  let k0 = (P.man ? 0.88 + (s - 0.8) * 0.3 : s) * (P.s || 1);
  if (P.scaleOf) { const v = P.scaleOf(r.items); if (v > 0) k0 = v * (P.s || 1); } // size read off the procedural part (random heights)
  const tint = P.tint ? glbHex(P.tint(h)) : null;
  if (list) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (const [obj, px, py, pz, ry, sc] of list) { if (!glbObjReady(obj)) return r; const qx = px * cy + pz * sy, qz = -px * sy + pz * cy; out.push(glbMarkItem(obj, x + qx * k0, y + py * k0, z + qz * k0, yaw + (ry || 0), k0 * (sc || 1), tint, [jv, jv, jv])); }
  } else {
    const n = P.n || 1;
    for (let i = 0; i < n; i++) {
      const obj = P.objOf ? P.objOf(r.items) : P.alt ? P.alt[(h >> (3 + i)) % P.alt.length] : P.obj; if (!glbObjReady(obj)) return r;
      const o = n > 1 ? (i - (n - 1) / 2) * (P.spread || 2) * s : 0, k = k0 * (n > 1 ? 0.85 + ((h >> (i * 3)) % 7) * 0.05 : 0.9 + (h >> 5) % 5 * 0.05);
      const px = x + Math.cos(yaw) * o, pz = z - Math.sin(yaw) * o, py = (n > 1 ? groundY(px, pz) : y) + (P.dy || 0) * k;
      out.push(glbMarkItem(obj, px, py, pz, yaw + i * 1.7, k, tint, [jv, jv, jv]));
    }
  }
  return { items: (P.keep ? r.items.filter((it, i) => !it.sp && P.keep(it, i)) : []).concat(out), r: r.r };
}
glbWrapProps();
if (typeof installSprites === 'function') { const is = installSprites; installSprites = function () { const r = is.apply(this, arguments); glbWrapProps(); return r; }; }
// ----- propMesh: markers -> instanced art; sprite trees -> the near-tree manager
const GLB_LODS = [], GLB_TREES = [];
{
  const pm = propMesh;
  propMesh = function (items, town) {
    let marks = null, rest = items;
    if (GLB_HB && glbOn()) { try { rest = glbHarborItems(items); } catch (e) { GLBA.err = 'harbour: ' + e; rest = items; } }
    if (GLB_CITY && glbOn()) { try { rest = glbCityItems(rest); } catch (e) { GLBA.err = 'city: ' + e; } }
    if (GLB_GATE && glbOn()) { try { rest = glbGateItems(rest); } catch (e) { GLBA.err = 'gate: ' + e; } }
    for (const it of rest) if (it.geo && it.geo.isGlbMark) { marks = []; break; }
    if (marks) { const keep = []; for (const it of rest) (it.geo && it.geo.isGlbMark ? marks : keep).push(it); rest = keep; }
    const res = pm(rest, town);
    try {
      const trees = []; let si = 0;
      for (const it of rest) if ((it.ph || 'a') === 's') { if (it.sp && it.sp.glb) trees.push({ i: si, g: it.sp.glb }); si++; }
      if (trees.length) { let sm = null; if (res.userData && res.userData.sprite) sm = res; else res.traverse && res.traverse((o) => { if (!sm && o.userData && o.userData.sprite) sm = o; }); if (sm) GLB_TREES.push({ sm, trees, orig: null }); }
      if (marks && marks.length) { const g = glbInstanced(marks); if (res.isGroup) { res.add(g); return res; } const grp = new THREE.Group(); grp.add(res); grp.add(g); return grp; }
    } catch (e) { GLBA.err = 'propMesh: ' + e; }
    return res;
  };
}
// instanced meshes for marker items (one per mesh part per object; hi + LOD); the group registers for the distance switch
function glbInstanced(marks) {
  const by = {}; for (const it of marks) (by[it.geo.obj] = by[it.geo.obj] || []).push(it);
  const grp = new THREE.Group(), hi = [], lo = []; let cx = 0, cy = 0, cz = 0;
  for (const it of marks) { cx += it.m.elements[12]; cy += it.m.elements[13]; cz += it.m.elements[14]; }
  cx /= marks.length; cy /= marks.length; cz /= marks.length;
  let R = 0;
  for (const obj in by) {
    const O = GLB_OBJ[obj]; if (!O) continue; const list = by[obj], rad = (O.A.r || 2) + (O.A.h || 2);
    for (const it of list) { const e = it.m.elements, sc = Math.hypot(e[0], e[1], e[2]); R = Math.max(R, Math.hypot(e[12] - cx, e[13] - cy, e[14] - cz) + rad * sc); }
    const mk = (parts, arr, shadow) => { for (const p of parts) { const im = glbIM(p, list.length, shadow); list.forEach((it, i) => { GLB_V.m.multiplyMatrices(it.m, p.rel); im.setMatrixAt(i, GLB_V.m); glbSetCol(im, i, it.c); }); im.count = list.length; arr.push(im); grp.add(im); } };
    mk(O.meshes, hi, true); if (O.lod) mk(O.lod, lo, false);
  }
  const sph = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), R);
  for (const im of hi.concat(lo)) { im.geometry.boundingSphere = sph; im.instanceMatrix.needsUpdate = true; }
  for (const im of lo) im.visible = false;
  grp.userData.glbLod = { hi, lo, c: sph.center, R, st: 1 }; GLB_LODS.push(grp);
  return grp;
}
function glbIM(p, n, shadow) {
  const g = new THREE.BufferGeometry(); g.index = p.geo.index; for (const k in p.geo.attributes) g.setAttribute(k, p.geo.attributes[k]); g._pfKeep = 1; // shares GPU buffers with the asset (chunk disposal must not free them)
  g.setAttribute('itint', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('ijit', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const im = new THREE.InstancedMesh(g, p.mat, n); im.castShadow = !!shadow; im.receiveShadow = true; im.userData.glb = 1; im.frustumCulled = true;
  if (p.mat.userData.depth) im.customDepthMaterial = p.mat.userData.depth;
  return im;
}
function glbSetCol(im, i, c) {
  const t = im.geometry.attributes.itint.array, j = im.geometry.attributes.ijit.array, tn = c && c[0], jt = (c && c[1]) || [1, 1, 1];
  if (tn) { t[i * 3] = tn[0]; t[i * 3 + 1] = tn[1]; t[i * 3 + 2] = tn[2]; } else t[i * 3] = t[i * 3 + 1] = t[i * 3 + 2] = -1;
  j[i * 3] = jt[0]; j[i * 3 + 1] = jt[1]; j[i * 3 + 2] = jt[2];
}
function glbFree(im) { // the instance buffers this mesh owns (the asset's own buffers stay)
  try { const g = new THREE.BufferGeometry(); g.setAttribute('itint', im.geometry.attributes.itint); g.setAttribute('ijit', im.geometry.attributes.ijit); g.dispose(); if (im.dispose) im.dispose(); } catch (e) {}
}
function glbAttached(o) { while (o.parent) o = o.parent; return o === G.scene; }
// ----- per-frame: LOD switch for static props, the near-tree manager
let GLB_TK = 0;
const GLB_POOL = {}; // obj|lvl -> { ims: [InstancedMesh per part], cap }
let GLB_TGRP = null;
function glbPropTick(force) {
  if (!G.camera || (!GLB_LODS.length && !GLB_TREES.length)) return;
  GLB_TK++; if (!force && GLB_TK % 6) return;
  const cam = G.camera.position, on = glbOn();
  for (let i = GLB_LODS.length - 1; i >= 0; i--) {
    const g = GLB_LODS[i], L = g.userData.glbLod;
    if (!glbAttached(g)) { if (!g.parent || !g.parent.parent) { if (L.dead === undefined) L.dead = GLB_TK; else if (GLB_TK - L.dead > 600) { for (const im of L.hi.concat(L.lo)) glbFree(im); GLB_LODS.splice(i, 1); } } continue; }
    L.dead = undefined;
    const d = cam.distanceTo(L.c) - L.R * 0.5, st = !L.lo.length || d < GLB_PROP_HI ? 1 : 0;
    if (st !== L.st) { L.st = st; for (const im of L.hi) im.visible = !!st; for (const im of L.lo) im.visible = !st; }
  }
  if (GLB_TREES.length) glbTreeTick(cam, on);
}
function glbTreeTick(cam, on) {
  const want = {}, R0 = GLB_TREE_R[0] * GLB_TREE_R[0], R1 = GLB_TREE_R[1] * GLB_TREE_R[1];
  for (let i = GLB_TREES.length - 1; i >= 0; i--) {
    const E = GLB_TREES[i], sm = E.sm;
    if (!sm.geometry || !sm.geometry.attributes.aOff) { GLB_TREES.splice(i, 1); continue; }
    if (!glbAttached(sm) || !sm.visible || (sm.parent && !sm.parent.visible)) { if (!sm.parent || !sm.parent.parent) { if (E.dead === undefined) E.dead = GLB_TK; else if (GLB_TK - E.dead > 600) GLB_TREES.splice(i, 1); } continue; }
    E.dead = undefined;
    const A = sm.geometry.attributes.aOff, a = A.array; let dirty = false;
    for (const t of E.trees) {
      const g = t.g, dx = g.x - cam.x, dz = g.z - cam.z, d2 = dx * dx + dz * dz, O = GLB_OBJ[g.obj];
      const st = !on || !O ? 0 : d2 < R0 ? 2 : d2 < R1 && O.lod ? 1 : 0;
      if ((st > 0) !== (g.st > 0)) { // collapse / restore this sprite's six corners
        if (!E.orig) E.orig = new Float32Array(a);
        const o = t.i * 12; for (let k = 0; k < 12; k++) a[o + k] = st ? 0 : E.orig[o + k]; dirty = true;
      }
      g.st = st; if (st) { const key = g.obj + '|' + st; (want[key] = want[key] || []).push(g); }
    }
    if (dirty) A.needsUpdate = true;
  }
  if (!GLB_TGRP) { GLB_TGRP = new THREE.Group(); GLB_TGRP.name = 'glbTrees'; }
  if (GLB_TGRP.parent !== G.world) G.world.add(GLB_TGRP);
  GLB_TGRP.visible = true;
  for (const key in GLB_POOL) if (!want[key]) for (const im of GLB_POOL[key].ims) im.count = 0, im.visible = false;
  for (const key in want) {
    const list = want[key], [obj, lv] = key.split('|'), O = GLB_OBJ[obj], parts = lv === '2' ? O.meshes : O.lod;
    let P = GLB_POOL[key];
    if (!P || P.cap < list.length) {
      if (P) for (const im of P.ims) { GLB_TGRP.remove(im); glbFree(im); }
      const cap = Math.max(16, Math.ceil(list.length * 1.5)); P = GLB_POOL[key] = { cap, ims: parts.map((p) => { const im = glbIM(p, cap, lv === '2' && (G.gfx === undefined || G.gfx >= 2)); im.frustumCulled = false; /* card shadows only on High: they doubled the tree cost */ GLB_TGRP.add(im); return im; }) };
    }
    for (let pi = 0; pi < parts.length; pi++) {
      const im = P.ims[pi], p = parts[pi];
      list.forEach((g, i) => { GLB_V.q.setFromAxisAngle(GLB_V.up, g.yaw); GLB_V.m.compose(GLB_V.v.set(g.x, g.y, g.z), GLB_V.q, GLB_V.s.set(g.s, g.s, g.s)).multiply(p.rel); im.setMatrixAt(i, GLB_V.m); glbSetCol(im, i, [g.tint, g.jit]); });
      im.count = list.length; im.visible = true; im.instanceMatrix.needsUpdate = true; im.geometry.attributes.itint.needsUpdate = true; im.geometry.attributes.ijit.needsUpdate = true;
    }
  }
}
{
  const uc = updateChunks;
  updateChunks = function (px, pz, budget) { const r = uc.apply(this, arguments); try { glbPropTick(false); } catch (e) { GLBA.err = 'tick: ' + e; } return r; };
}
// ----- harbours (p88): the dock's crates, barrels, bollards, crane, net rack, lighthouse and rowboats are found among the items
// buildHarbor() hands to propMesh (by shape, size and colour) and swapped for art; everything else (pier, houses, lamps, beam) stays.
let GLB_HB = 0;
if (typeof buildHarbor === 'function') {
  const bh = buildHarbor;
  buildHarbor = function () { GLB_HB++; try { return bh.apply(this, arguments); } finally { GLB_HB--; } };
}
if (typeof rowboat === 'function') {
  const rb = rowboat;
  rowboat = function (add, x, z, ry) { if (GLB_HB && glbOn() && glbObjReady('h_rowboat')) { add(glbMk('h_rowboat'), x, WL - 0.02, z, 1, 1, 1, [null, [1, 1, 1]], 0, ry, 0); return; } return rb.apply(this, arguments); };
}
function glbHarborItems(items) {
  if (!glbObjReady('h_crate')) return items; // the whole harbour set decodes as one asset
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), E = new THREE.Euler();
  const near = (a, b, t) => Math.abs(a - b) < (t || 0.02);
  const BAR = typeof xgBarrel === 'function' ? xgBarrel() : null, HOOP = typeof xgHoops === 'function' ? xgHoops() : null;
  const out = [], info = items.map((it) => { if (!it.m || !it.geo) return null; it.m.decompose(P, Q, Sc); E.setFromQuaternion(Q, 'YXZ'); return { p: P.clone(), s: Sc.clone(), yaw: E.y, tilt: Math.abs(E.x) + Math.abs(E.z) }; });
  const jit = (f) => { const k = 0.92 + ((Math.round(f.p.x * 7 + f.p.z * 13) % 12 + 12) % 12) * 0.01; return [k, k, k]; };
  let craneYaw = null; info.forEach((f, i) => { const it = items[i]; if (f && it.geo === GEO.box && near(f.s.x, 0.35) && near(f.s.z, 4.6)) craneYaw = f.yaw; });
  const stripe = info.map((f, i) => !!f && items[i].geo === GEO.cyl && near(f.s.y, 3) && near(f.s.x, f.s.z, 0.001) && [3.4, 3.08, 2.76, 2.44, 2.12].some((r) => near(f.s.x, r, 0.005)));
  items.forEach((it, i) => {
    const f = info[i]; if (!f) { out.push(it); return; }
    const g = it.geo, s = f.s, c = it.c || [0.5, 0.5, 0.5];
    if (BAR && g === BAR) { out.push(glbMarkItem('h_barrel', f.p.x, f.p.y - s.y / 2, f.p.z, f.yaw, s.y / 1.1, null, jit(f))); return; }
    if (HOOP && g === HOOP) return;
    if (g === GEO.box && f.tilt < 0.01 && near(s.x, s.y, 0.01) && near(s.y, s.z, 0.01) && s.x > 0.74 && s.x < 1.4 && c[0] > c[2] + 0.06) { out.push(glbMarkItem('h_crate', f.p.x, f.p.y - s.y / 2, f.p.z, f.yaw, s.x, null, jit(f))); return; }
    if (g === GEO.cyl8 && near(s.x, 0.34) && near(s.y, 0.7)) { out.push(glbMarkItem('h_bollard', f.p.x, f.p.y - 0.35, f.p.z, f.yaw + i, 0.95, null, jit(f))); return; }
    if (g === GEO.box && near(s.x, 0.5) && near(s.y, 6) && craneYaw !== null) { out.push(glbMarkItem('h_crane', f.p.x, f.p.y - 3, f.p.z, craneYaw, 1, null, [1, 1, 1])); return; }
    if (craneYaw !== null && ((g === GEO.box && near(s.x, 0.35) && near(s.z, 4.6)) || (g === GEO.cyl8 && near(s.x, 0.04) && near(s.y, 2.4)))) return; // jib and rope
    if (g === GEO.box && near(s.x, 0.06) && near(s.y, 1.8) && near(s.z, 3.2)) { out.push(glbMarkItem('h_netrack', f.p.x, f.p.y - 1.4, f.p.z, f.yaw, 1, null, [1, 1, 1])); return; }
    if ((g === GEO.cyl8 && near(s.x, 0.14) && near(s.y, 2.4)) || (g === GEO.box && near(s.x, 0.08) && near(s.y, 0.5) && near(s.z, 0.18))) return; // net posts and fish
    if (stripe[i]) { if (near(s.x, 3.4, 0.005)) out.push(glbMarkItem('h_lighthouse', f.p.x, f.p.y - 1.5, f.p.z, f.p.x * 0.7, 1, null, [1, 1, 1])); return; }
    if ((g === GEO.cyl8 && near(s.x, 3.2) && near(s.y, 0.4)) || (g === GEO.cone && near(s.x, 2.6) && near(s.y, 1.8))) { if (stripe.some(Boolean)) return; }
    out.push(it);
  });
  return out;
}

// ===== buildings (batch 4) =====
// manorItems() (every house, shop, hall, harbour warehouse) is run as usual into a scratch list (same rng draws, same window glows);
// its walls, timber frame, footing, gables and roof are then swapped for b_set art scaled to (w, h, d) and tinted with the wall / roof
// colours, while the game's windows, shutters, sills, door, step, lantern and chimney stay procedural on top (they line up for any size).
// The layout is checked (item count and the gable geometry); anything unexpected keeps the procedural house.
const B_W0 = 7, B_H0 = 4, B_D0 = 6, B_RH0 = Math.max(1.8, B_D0 * 0.42);
function glbKitCol(c) { // the kit's unconverted colour -> the art tint space (glbHex), 30% toward grey: the power curve over-saturated shop roofs
  const a = typeof c === 'string' ? hexRgb(c) : c; if (!a) return null;
  const v = [Math.pow(a[0], 1.54), Math.pow(a[1], 1.54), Math.pow(a[2], 1.54)], l = v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722;
  return v.map((x) => x * 0.7 + l * 0.3);
}
function glbMarkXYZ(obj, x, y, z, yaw, sx, sy, sz, tint, jit) {
  GLB_V.q.setFromAxisAngle(GLB_V.up, yaw);
  return { geo: glbMk(obj), m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), GLB_V.q.clone(), new THREE.Vector3(sx, sy, sz)), c: [tint || null, jit || [1, 1, 1]] };
}
if (typeof manorItems === 'function') {
  const mi = manorItems;
  manorItems = function (items, x, y, z, w, h, d, ry, wallC, roofC, rng, o) {
    if (!glbOn() || !glbObjReady('b_body') || !Array.isArray(items)) return mi.apply(this, arguments);
    const tmp = [], r = mi.call(this, tmp, x, y, z, w, h, d, ry, wallC, roofC, rng, o);
    try {
      // layout: footing, wall, frame (14 timber / 4 quoins), windows+door+lantern, roof [2 slopes, 2 gables, ridge], chimney (0 or 2)
      const stone = !!(o && o.stone), n0 = 2 + (stone ? 4 : 14), gg = typeof gableGeo === 'function' ? gableGeo() : null;
      const gi = gg ? tmp.findIndex((it) => it.geo === gg) : -1, nr = gi - 2;
      const ok = gi > n0 + 20 && tmp[gi + 1] && tmp[gi + 1].geo === gg && tmp.length - (gi + 3) <= 2 && tmp[0].geo === GEO.box && tmp[1].geo === GEO.box;
      if (!ok) { for (const it of tmp) items.push(it); return r; }
      const rh = Math.max(1.8, d * 0.42) * ((o && o.tallRoof) || 1), wt = glbKitCol(wallC), rt = glbKitCol(roofC), k = 0.95 + ((Math.round(x * 3 + z * 7) % 9 + 9) % 9) * 0.012, j = [k, k, k];
      items.push(glbMarkXYZ(stone ? 'b_body_stone' : 'b_body', x, y, z, ry, w / B_W0, h / B_H0, d / B_D0, wt, j));
      items.push(glbMarkXYZ('b_gable', x, y + h - 0.05, z, ry, w / B_W0, rh / B_RH0, d / B_D0, wt, j));
      items.push(glbMarkXYZ('b_roof', x, y + h, z, ry, w / B_W0, rh / B_RH0, d / B_D0, rt, j));
      for (let i = n0; i < nr; i++) items.push(tmp[i]);       // windows, shutters, sills, door, step, lantern
      for (let i = nr + 5; i < tmp.length; i++) items.push(tmp[i]); // chimney
    } catch (e) { GLBA.err = 'manor: ' + e; for (const it of tmp) items.push(it); }
    return r;
  };
}
// dungeon gates (p14 buildGate): the two pylons, lintel and caps become the k_gate kit piece (portal, beam, spikes and ramp stay)
let GLB_GATE = 0;
if (typeof buildGate === 'function') { const bg = buildGate; buildGate = function () { GLB_GATE++; try { return bg.apply(this, arguments); } finally { GLB_GATE--; } }; }
function glbGateItems(items) {
  if (!GLB_KITG.k_gate) { glbNeed('k_set'); return items; }
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), near = (a, b) => Math.abs(a - b) < 0.02;
  const pyl = items.filter((it) => it.geo === GEO.box && it.m && (it.m.decompose(P, Q, Sc), near(Sc.x, 2.6) && near(Sc.y, 10)));
  if (pyl.length !== 2) return items;
  const a = new THREE.Vector3().setFromMatrixPosition(pyl[0].m), b = new THREE.Vector3().setFromMatrixPosition(pyl[1].m), c = a.clone().add(b).multiplyScalar(0.5);
  const out = [glbKitItem('k_gate', c.x, c.y - 5, c.z, Math.atan2(-(b.z - a.z), b.x - a.x), 1, pyl[0].c)];
  for (const it of items) {
    if (it.m && (it.geo === GEO.box || it.geo === GEO.cone4)) { it.m.decompose(P, Q, Sc); if ((it.geo === GEO.box && ((near(Sc.x, 2.6) && near(Sc.y, 10)) || (near(Sc.x, 13.6) && near(Sc.y, 2.2)))) || (it.geo === GEO.cone4 && near(Sc.x, 3) && near(Sc.y, 3))) continue; }
    out.push(it);
  }
  return out;
}
// raid houses (p55 houseItems): whole and burning houses get the b_set house (burning ones scorched dark); ruins stay procedural
if (typeof houseItems === 'function') {
  const hi0 = houseItems;
  houseItems = function (items, x, y, z, w, h, d, ry, wall, roof, state, rng) {
    if (state === 'ruin' || !glbOn() || !glbObjReady('b_body') || !Array.isArray(items)) return hi0.apply(this, arguments);
    const tmp = [], r = hi0.apply(this, [tmp, x, y, z, w, h, d, ry, wall, roof, state, rng]);
    try {
      if (tmp.length !== 3) { for (const it of tmp) items.push(it); return r; }
      const burn = state === 'burn', k = burn ? 0.5 : 1, rh = Math.max(1.8, d * 0.42), wt = glbKitCol(wall), rt = glbKitCol(roof), j = [k, k * 0.95, k * 0.9];
      items.push(glbMarkXYZ('b_body', x, y, z, ry + Math.PI, w / B_W0, (h + 0.6) / B_H0, d / B_D0, wt, j));
      items.push(glbMarkXYZ('b_gable', x, y + h + 0.55, z, ry + Math.PI, w / B_W0, rh / B_RH0, d / B_D0, wt, j));
      items.push(glbMarkXYZ('b_roof', x, y + h + 0.6, z, ry + Math.PI, w / B_W0, rh / B_RH0, d / B_D0, rt, burn ? [0.35, 0.33, 0.32] : j));
      items.push(tmp[2]); // the door
    } catch (e) { GLBA.err = 'houseItems: ' + e; for (const it of tmp) items.push(it); }
    return r;
  };
}
// ===== mounts from the saddle (batch 6, p46 mountView): sculpted neck/head, mane, tack and barding in mountView's own frame, tinted with
// the mount's coat / mane / armour colours; the procedural glowing eyes (cat, drake) are kept. Single-instance meshes so the prop shader applies.
const GLB_MV = {
  horse: (D) => [['mv_horse', D.col], ['mv_mane', D.mane], ['mv_tack', null]].concat(D.armor ? [['mv_barding', D.armor]] : []),
  elk: (D) => [['mv_horse', D.col], ['mv_mane', D.mane], ['mv_tack', null], ['mv_antlers', null]],
  boar: (D) => [['mv_boar', D.col], ['mv_crest', D.mane]],
  cat: (D) => [['mv_cat', D.col]],
  drake: (D) => [['mv_drake', D.col], ['mv_spines', D.mane]],
};
if (typeof mountView === 'function') {
  const mv0 = mountView;
  mountView = function (id) {
    const g0 = mv0(id);
    try {
      const D = MOUNTS[id], L = D && GLB_MV[D.kind] && GLB_MV[D.kind](D);
      if (!L || !glbOn()) return g0;
      for (const [o] of L) if (!glbObjReady(o)) return g0;
      const g = new THREE.Group(); g.position.copy(g0.position); g.rotation.copy(g0.rotation);
      for (const [o, col] of L) for (const p of GLB_OBJ[o].meshes) { const im = glbIM(p, 1, false); im.setMatrixAt(0, p.rel); glbSetCol(im, 0, [col ? glbHex(col) : null, [1, 1, 1]]); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.receiveShadow = false; g.add(im); }
      if (D.kind === 'cat' || D.kind === 'drake') for (const c of g0.children.slice()) if (c.geometry === GEO.sph) g.add(c); // glowing eyes
      GLBA.live++; return g;
    } catch (e) { GLBA.err = 'mount: ' + e; return g0; }
  };
}
// ===== named armour (batch 6a) =====
// gearLook carries n = the index of the item's base name in ARMOR_NAMES[slot][t] (longest base name contained in the item name, so faction
// and rarity words around it do not matter). buildHumanoid then wears the named piece: kit geometry merged into the body's own Parts in the
// game's slot materials and tinted with the item colour (no extra draw calls; the game's rarity glow and micro-relief stay).
if (typeof gearLook === 'function' && typeof ARMOR_NAMES !== 'undefined') {
  const gl0 = gearLook;
  gearLook = function (ch) {
    const o = gl0(ch); if (!o || !ch || !ch.gear) return o;
    for (const k in o) { const it = ch.gear[k], L = ARMOR_NAMES[k] && ARMOR_NAMES[k][o[k].t]; if (!it || !L) continue; const nm = String(it.name || ''); let best = -1, bl = 0; L.forEach((b, i) => { if (nm.indexOf(b) >= 0 && b.length > bl) { best = i; bl = b.length; } }); o[k].n = best >= 0 ? best : (hashStr(nm) >>> 0) % L.length; }
    return o;
  };
}
const GLB_HELM = [[['hd_circlet'], ['hd_hood'], ['hd_cowl'], ['hd_headwrap']], [['hd_cap'], ['hd_lhood'], ['hd_mask', 'hd_mask_f'], ['hd_skullcap']],
  [['hd_coif'], ['hd_nasal', 'hd_nasal_m'], ['hd_kettle', 'hd_kettle_m'], ['hd_mhood', 'hd_mhood_l']], [['hd_great', 'hd_great_f'], ['hd_crown', 'hd_crown_m'], ['hd_visor', 'hd_visor_f', 'hd_visor_m'], ['hd_horned', 'hd_horned_x']]];
const GLB_TORSO = [[['to_robe'], ['to_vest'], ['to_tunic'], ['to_mantle']], [['to_jerkin', 'to_jerkin_b'], ['to_lvest'], ['to_brig', 'to_brig_b'], ['to_stud', 'to_stud_b']], [['to_hauberk'], ['to_mshirt'], ['to_scale'], ['to_chain', 'to_chain_c']], [['to_breast'], ['to_cuirass'], ['to_harness'], ['to_war']]];
const GLB_KTC = new Map();
function glbKitTint(obj, hex) { // the kit piece with the game colour multiplied in, cached so merge caches keep hitting
  const key = obj + '|' + hex; let g = GLB_KTC.get(key); if (g) return g; const K = GLB_KITG[obj]; if (!K) return null;
  g = K.geo.clone(); const a = g.attributes.color.array, c = typeof hex === 'string' ? hexRgb(hex) : hex; for (let i = 0; i < a.length; i += 3) { a[i] *= c[0]; a[i + 1] *= c[1]; a[i + 2] *= c[2]; }
  g._pfKeep = 1; g._kit = 1; if (GLB_KTC.size > 600) GLB_KTC.clear(); GLB_KTC.set(key, g); return g;
}
const GLB_SLOTPH = { metal: 'metal', mail: 'mail', leather: 'leather', cloth: 'cloth', skin: 'skin', fur: 'fur', hide: 'hide' };
// kit pieces carry their own baked shading: the body's crease occlusion (which darkens anything close to the body) is skipped for them
if (typeof creaseShade === 'function') { const cs0 = creaseShade; creaseShade = function (g, it) { if (it && it.geo && it.geo._kit) return; return cs0.apply(this, arguments); }; }
let GLB_HUM = null; // set while buildHumanoid runs with named gear: { head: {g, look} }
{ // Parts: buffer the adds while a humanoid with named gear is built; at the head's into() drop the procedural headgear and add the named piece
  const P0 = Parts;
  Parts = function (kit) {
    const api = P0(kit);
    if (GLB_COLLAR) { const add1 = api.add, br = GLB_COLLAR; api.add = function (slot, geo) { if (geo === GEO.cowl && GLB_KITG.cl_collar) { const a = []; glbKitAdd(a, 'cl_collar', arguments[8], br, 1, br); if (a.length) return add1.apply(api, a[0]); } return add1.apply(api, arguments); }; return api; }
    if (!GLB_HUM) return api;
    const rec = [], add0 = api.add, into0 = api.into, H = GLB_HUM;
    api._rec = rec;
    api.add = function () { rec.push(arguments); return api; };
    api.into = function (parent) {
      try { if (parent && parent.isGroup && Math.abs(parent.position.y - 1.92) < 1e-6 && parent.position.x === 0 && !H.done) { H.done = 1;
        if (H.head) { const n = glbHeadPieces(H, rec); if (n !== null) rec.splice(rec.length - n.drop, n.drop, ...n.add); }
        glbClassHelm(H, rec); try { glbRaceHead(H, rec); } catch (e) { GLBA.err = 'race: ' + e; } } } catch (e) { GLBA.err = 'helm: ' + e; }
      try { if (H.torso && parent && parent.isGroup && Math.abs(parent.position.y + 0.86) < 1e-6 && !H.tdone) { H.tdone = 1; for (const a of glbTorsoPieces(H)) rec.push(a); } } catch (e) { GLBA.err = 'torso: ' + e; }
      for (const a of rec) add0.apply(api, a);
      return into0.call(api, parent);
    };
    return api;
  };
}
function glbTorsoPieces(H) {
  const g = H.torso, L = GLB_TORSO[g.t] && GLB_TORSO[g.t][g.n], out = []; if (!L) return out;
  for (const o of L) if (!GLB_KITG[o]) { glbNeed('ka_torso'); return out; }
  for (const o of L) glbKitAdd(out, o, g.c, H.br, 1, H.br);
  if (g.q >= 4 && g.t >= 2) glbKitAdd(out, 'to_trim', null, H.br, 1, H.br);
  return out;
}
// a kit piece as a Parts.add argument list: (slot, geo, x, y, z, sx, sy, sz, null); fixed colours come from the piece's meta.col
function glbKitAdd(out, o, col, sx, sy, sz, x, y, z) {
  const K = GLB_KITG[o]; if (!K) return false; const geo = glbKitTint(o, K.col || col || '#888888'); if (!geo) return false;
  out.push([GLB_SLOTPH[K.ph] || 'metal', geo, x || 0, y || 0, z || 0, sx, sy, sz, null]); return true;
}
// the outfit's own helm (knight / plate / mail / guard: a grey dome, a nasal slab, cheek slabs and a gold bar that float in front of the
// face): found by its five parts and swapped for a real kit helm; dropped entirely when a named helmet is worn
function glbClassHelm(H, rec) {
  const hc = hexRgb('#aeb6c0'), isC = (c) => c && Math.abs(c[0] - hc[0]) < 0.004 && Math.abs(c[1] - hc[1]) < 0.004 && Math.abs(c[2] - hc[2]) < 0.004;
  const i = rec.findIndex((a, k) => a[0] === 'metal' && a[1] === GEO.fsph2 && rec[k + 1] && rec[k + 1][1] === GEO.box && isC(typeof a[8] === 'string' ? hexRgb(a[8]) : a[8]));
  if (i < 0 || !GLB_KITG.hd_nasal) return;
  let n = 5; const crest = rec[i + 5] && rec[i + 5][0] === 'fur' && rec[i + 5][1] === GEO.box ? rec[i + 5][8] : null; if (crest) n += 2;
  const add = [];
  if (!H.head) {
    const big = H.look === 'goblin' || H.look === 'gnome' ? 1.15 : 1, k = (hashStr(String(H.name || 'x')) >>> 0) % 4;
    const open = ['dwarf', 'orc', 'goblin', 'gnome', 'halfling', 'giant'].indexOf(H.look) >= 0; // keep beards, tusks and small faces readable
    const L = open ? [['hd_crown', 'hd_crown_m'], ['hd_nasal', 'hd_nasal_m'], ['hd_kettle', 'hd_kettle_m'], ['hd_horned', 'hd_horned_x']][k] : H.of === 'knight' || H.of === 'plate' ? [['hd_great', 'hd_great_f'], ['hd_visor', 'hd_visor_f', 'hd_visor_m'], ['hd_crown', 'hd_crown_m'], ['hd_great', 'hd_great_f']][k] : [['hd_nasal', 'hd_nasal_m'], ['hd_kettle', 'hd_kettle_m'], ['hd_nasal', 'hd_nasal_m'], ['hd_skullcap']][k];
    for (const o of L) { if (/_m$/.test(o) && H.look === 'dwarf') continue; glbKitAdd(add, o, /_m$/.test(o) ? '#8a93a0' : /_x$/.test(o) ? '#e4d8c0' : '#aeb6c0', big, big, big); }
    if (crest && !/great/.test(L[0])) glbKitAdd(add, 'hd_plume', crest, big, big, big);
  }
  rec.splice(i, n, ...add);
}
// ===== faces (batch 6b): the painted-face height field gets more form per look (brow ridge and glabella, nose bridge and alae, cheekbones,
// jaw line); elves finer and higher-cheeked, orcs heavy-browed with a broad nose and a jutting under-jaw, dwarves bulbous-nosed and craggy.
// Pure geometry (no bytes); FACE_GEO caches per look.
if (typeof faceParams === 'function' && typeof faceHeight === 'function') {
  const fp0 = faceParams; faceParams = function (look) { const P = fp0.apply(this, arguments); try { P._look = look; } catch (e) {} return P; };
  const fh0 = faceHeight;
  faceHeight = function (x, y, P, b, flat) {
    let h = fh0.apply(this, arguments); const lk = P && P._look; if (!lk || P.snout || lk === 'undead' || lk === 'crystal') return h;
    const g = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / (sx * sx) - (dy * dy) / (sy * sy)), ax = Math.abs(x), bY = P.browY || 0.1;
    const K = { orc: [2.2, 1.6, 0.6, 2.0], giant: [1.8, 1.3, 0.8, 1.6], dwarf: [1.8, 1.4, 1.0, 1.2], elf: [0.6, 0.7, 1.5, 0.6], fey: [0.5, 0.6, 1.4, 0.5], goblin: [1.2, 1.2, 0.8, 0.8], gnome: [1.0, 1.3, 1.0, 0.8] }[lk] || [1, 1, 1, 1];
    const [kb, kn, kc, kj] = K;
    h += 0.012 * kb * g(ax - 0.07, y - (bY + 0.005), 0.06, 0.018) - 0.006 * g(x, y - (bY + 0.0), 0.018, 0.03); // brow mounds, glabella
    h += 0.008 * kn * g(x, y - (bY - 0.06), 0.012 * (lk === 'elf' ? 0.7 : 1.2), 0.05);                          // nose bridge
    h += 0.01 * kn * g(ax - 0.028 * (lk === 'orc' ? 1.5 : 1), y + 0.07, 0.014 * (lk === 'orc' ? 1.6 : 1), 0.014); // alae
    if (lk === 'dwarf' || lk === 'gnome') h += 0.02 * g(x, y + 0.06, 0.03, 0.025);                              // bulbous tip
    h += 0.012 * kc * g(ax - 0.14, y - 0.0, 0.045, 0.03) - 0.006 * kc * g(ax - 0.12, y + 0.07, 0.04, 0.03);     // cheekbones, hollows
    h += 0.01 * kj * g(ax - 0.12, y + 0.22, 0.05, 0.04) + 0.012 * kj * g(x, y + 0.28, 0.06, 0.03) * (lk === 'orc' ? 1.8 : 1); // jaw angle, chin
    if (lk === 'elf' || lk === 'fey') h -= 0.008 * g(ax - 0.16, y + 0.2, 0.06, 0.06);                         // a tapering jaw
    return h;
  };
}
// ===== race detail (batch 6b): sculpted ears, tusks, horns, crests, ruffs, braids, plates, halos in place of the cone/sphere stand-ins
function glbRaceHead(H, rec) {
  if (!GLB_KITG.rc_ear) { glbNeed('kr_set'); return; }
  const lk = H.look, rid = H.rid, skin = H.skin, sh = (c, k) => shade(c, k), add = [], near = (a, b, e) => Math.abs(a - b) < (e || 0.002);
  const put = (o, col, x, y, z) => glbKitAdd(add, o, col, 1, 1, 1, x, y, z);
  const swap = (test, mk) => { for (let i = rec.length - 1; i >= 0; i--) { const a = rec[i]; if (test(a)) { const out = []; mk(a, out); rec.splice(i, 1, ...out); } } };
  const ear = (o) => (a, out) => { glbKitAdd(out, o + (a[2] < 0 ? '_L' : ''), a[8] && typeof a[8] === 'string' ? skin : skin, 1, 1, 1); };
  const ears = (x, geo) => (a) => a[0] === 'skin' && a[1] === geo && near(Math.abs(a[2]), x);
  if (lk === 'elf' || lk === 'fey') swap(ears(0.3, GEO.cone), ear('rc_elf_ear'));
  else if (lk === 'goblin' || lk === 'gnome') swap(ears(0.36, GEO.cone), ear('rc_gob_ear'));
  else if (lk === 'orc') {
    swap(ears(0.29, GEO.cone), ear('rc_orc_ear'));
    let tk = false; swap((a) => (a[0] === 'metal' && ((a[1] === GEO.cone && near(Math.abs(a[2]), 0.11) && near(a[3], -0.16)) || (a[1] === GEO.cone3 && near(Math.abs(a[2]), 0.1) && near(a[3], -0.2)))), (a, out) => { if (!tk) { tk = true; glbKitAdd(out, 'rc_tusk', null, 1, 1, 1); glbKitAdd(out, 'rc_tusk_L', null, 1, 1, 1); } });
  } else if (['human', 'dwarf', 'halfling', 'giant', 'tiefling'].indexOf(lk) >= 0) swap(ears(0.27, GEO.fsph), ear(rid === 'firbolg' ? 'rc_firbolg_ear' : 'rc_ear'));
  if (lk === 'tiefling') { const hc = hexRgb('#2a1e1e'); let done = false; swap((a) => a[0] === 'metal' && a[8] && Math.abs((typeof a[8] === 'string' ? hexRgb(a[8]) : a[8])[0] - hc[0]) < 0.004 && Math.abs((typeof a[8] === 'string' ? hexRgb(a[8]) : a[8])[2] - hc[2]) < 0.004, (a, out) => { if (!done) { done = true; glbKitAdd(out, 'rc_tief_horn', H.hornC || '#2a1e1e', 1, 1, 1); glbKitAdd(out, 'rc_tief_horn_L', H.hornC || '#2a1e1e', 1, 1, 1); } }); }
  if (lk === 'undine') swap((a) => a[0] === 'skin' && a[1] === GEO.cone3 && near(Math.abs(a[2]), 0.28), ear('rc_fins'));
  if (lk === 'drake') { if (rid === 'saurian') put('rc_sail', sh(skin, 0.8)); else if (rid === 'kobold') put('rc_frill', sh(skin, 0.85)); else { put('rc_crest', sh(skin, 0.55)); put('rc_crest_L', sh(skin, 0.55)); } }
  if (lk === 'beast' && rid !== 'minotaur') put('rc_ruff', sh(skin, 0.92));
  if (lk === 'dwarf') put('rc_braid', H.hair || '#6a4a30');
  if (rid === 'goliath') put('rc_stone', sh(skin, 0.8));
  if (lk === 'crystal') put('rc_facets', sh(skin, 1.25));
  if (rid === 'aasimar') put('rc_halo', null, 0, 0.42, 0);
  if (rid === 'emberkin') put('rc_ember', null);
  for (const a of add) rec.push(a);
}
function glbHeadPieces(H, rec) {
  const g = H.head, L = GLB_HELM[g.t] && GLB_HELM[g.t][g.n]; if (!L) return null;
  for (const o of L) if (!GLB_KITG[o]) { glbNeed('ka_head'); return null; }
  const drop = [2, 3, 3, 4][g.t] + (g.q >= 5 && g.t >= 2 ? 2 : 0); if (rec.length < drop) return null;
  const snout = ['beast', 'drake', 'crystal', 'undead'].indexOf(H.look) >= 0, big = (H.look === 'goblin' || H.look === 'gnome' ? 1.15 : 1) * (snout ? 1.08 : 1), add = [];
  const put = (o, col) => { const geo = glbKitTint(o, col); if (geo) add.push([GLB_SLOTPH[GLB_KITG[o].ph] || 'metal', geo, 0, 0, 0, big, big, big, null]); };
  for (const o of L) {
    if (/_f$/.test(o) && snout) continue; // face covers stay off snouts and skulls
    const col = /_x$/.test(o) ? '#e4d8c0' : /_l$/.test(o) ? '#4a3628' : o === 'hd_circlet' ? '#c9a24a' : g.c;
    put(o, col);
  }
  if (g.q >= 4 && g.t >= 1) put('hd_band', '#c9a24a');
  if (g.q >= 6 && g.t >= 2 && !/horned/.test(L[0])) put('hd_plume', '#a8302a');
  return { drop, add };
}
let GLB_COLLAR = 0;
{
  const bh1 = buildHumanoid;
  buildHumanoid = function (o) {
    if (!o || !glbOn()) return bh1.apply(this, arguments);
    const GR = o.gear || {}, hd = GR.head && GR.head.n !== undefined && GLB_KITG.hd_cap, to = GR.torso && GR.torso.n !== undefined && GLB_KITG.to_robe;
    if (GR.head && GR.head.n !== undefined && !GLB_KITG.hd_cap) glbNeed('ka_head');
    if (GR.torso && GR.torso.n !== undefined && !GLB_KITG.to_robe) glbNeed('ka_torso');
    if (!GLB_KITG.pd_plate) glbNeed('ka_misc');
    if (!hd && !to && !GLB_KITG.pd_plate && !GLB_KITG.to_tabard) return bh1.apply(this, arguments);
    const look = o.look || (typeof RACE_LOOK !== 'undefined' && RACE_LOOK[o.rid]) || 'human';
    let br = 1; try { br = (o.broad || 1) * bodyType(o, look)[4]; } catch (e) {}
    let of = null; try { of = outfitFor(Object.assign({}, o), look, br).key; } catch (e) {}
    if (!GLB_KITG.wa10 && (GR.waist || GR.legs || GR.boots || GR.arms)) glbNeed('ka_limb');
    const prev = GLB_HUM; GLB_HUM = { head: hd ? GR.head : null, torso: to ? GR.torso : null, arms: GR.arms || null, tt: GR.torso ? GR.torso.t : -1, look, br, of, name: o.name, gear: GR, rid: o.rid || '', skin: o.skin || '#c89a78', hair: o.hair || null, hornC: o.hornC || null };
    try { return bh1.apply(this, arguments); } finally { GLB_HUM = prev; }
  };
}
// named waist / legs / boots / forearm pieces (ka_limb): '<prefix><t><n>' in the item colour
function glbNamed(pre, g, sx, sy, sz) { const out = []; if (!g || g.n === undefined || g.n < 0) return out; const o = pre + g.t + g.n; if (!GLB_KITG[o]) { glbNeed('ka_limb'); return out; } glbKitAdd(out, o, g.c, sx, sy, sz); return out; }
if (typeof dressLeg === 'function') {
  const dl0 = dressLeg;
  dressLeg = function (P, F, side) {
    const r = dl0.apply(this, arguments), H = GLB_HUM; if (!H || !H.gear) return r;
    try { for (const a of glbNamed('lg', H.gear.legs, 1, 1, 1).concat(F.boots === 'none' ? [] : glbNamed('bt', H.gear.boots, 1, 1, 1))) P.add.apply(P, a); } catch (e) { GLBA.err = 'legs: ' + e; }
    return r;
  };
}
// tabards / surcoats: a fitted, belted drape instead of the flat panels (the game's colours: F.surC, emblem F.emblem)
if (typeof dressTorso === 'function') {
  const dt0 = dressTorso;
  dressTorso = function (T, F, BT5) {
    const H = GLB_HUM; if (!H || !F) return dt0.apply(this, arguments);
    const tab = F.surcoat && GLB_KITG.to_tabard; let r;
    if (tab) { F.surcoat = false; try { r = dt0.apply(this, arguments); } finally { F.surcoat = true; } } else r = dt0.apply(this, arguments);
    try { const a = [], br = F.br || 1; if (tab) { glbKitAdd(a, 'to_tabard', F.surC, br, 1, br); glbKitAdd(a, 'to_tabard_l', null, br, 1, br); glbKitAdd(a, 'to_emblem', F.emblem || '#c9a24a', br, 1, br); }
      if (H.gear) for (const x of glbNamed('wa', H.gear.waist, br, 1, br)) a.push(x); if (F.top === 'bare' && GLB_KITG.bd_muscle && ['human', 'elf', 'orc', 'dwarf', 'giant', 'tiefling', 'halfling', 'gnome', 'goblin', 'fey', 'undine'].indexOf(H.look) >= 0) glbKitAdd(a, 'bd_muscle', F.skin, br, 1, br); for (const x of a) T.add.apply(T, x); } catch (e) { GLBA.err = 'tabard: ' + e; }
    return r;
  };
}
// shoulders: layered plate lames, a riveted leather spaulder or a mail cap instead of the plain domes
if (typeof dressArm === 'function') {
  const da0 = dressArm;
  dressArm = function (U, L, F, side, aw, look) {
    const pd = F && F.pauldron, H = GLB_HUM;
    if (H && GLB_KITG.bd_hand && L && L._rec) { const r1 = glbArmPd2.apply(this, arguments); try { const R = L._rec, i = R.findIndex((x) => x[1] === GEO.hand); if (i >= 0) { const hd = R[i], out = []; glbKitAdd(out, 'bd_hand' + (side < 0 ? '_L' : ''), hd[8], aw / 0.2, aw / 0.2, aw / 0.2); const thumb = R[i + 1] && R[i + 1][1] === GEO.box ? 1 : 0; if (out.length) R.splice(i, 1 + thumb, out[0].map((v, k) => (k === 0 ? hd[0] : v))); } } catch (e) { GLBA.err = 'hand: ' + e; } return r1; }
    return glbArmPd2.apply(this, arguments);
  };
  const glbArmPd2 = function (U, L, F, side, aw, look) {
    const H = GLB_HUM;
    if (H && H.gear && H.gear.arms) { const r0 = glbArmPd.apply(this, arguments); try { for (const x of glbNamed('ar', H.gear.arms, aw / 0.2, aw / 0.2, aw / 0.2)) L.add.apply(L, x); } catch (e) { GLBA.err = 'arms: ' + e; } return r0; }
    return glbArmPd.apply(this, arguments);
  };
  const glbArmPd = function (U, L, F, side, aw, look) {
    const H = GLB_HUM, A0 = H && H.gear && H.gear.arms, pd = A0 && A0.t === 3 && A0.n === 1 && F ? 'plate' : F && F.pauldron; // the 'Pauldrons' item always shows them
    if (F && pd !== F.pauldron) { const p0 = F.pauldron; F.pauldron = pd; try { return glbArmPd.apply(this, arguments); } finally { F.pauldron = p0; } }
    if (!H || !GLB_KITG.pd_plate || !(pd === 'plate' || pd === 'plate1' || pd === 'leather')) return da0.apply(this, arguments);
    F.pauldron = null; let r; try { r = da0.apply(this, arguments); } finally { F.pauldron = pd; }
    try {
      if (pd === 'plate1' && side < 0) return r;
      const A = H.arms, ar = A && A.t === 3 ? A.n : -1, t3 = H.torso && H.torso.t === 3 ? H.torso.n : -1;
      let o = pd === 'leather' ? (H.tt === 2 ? 'pd_mail' : 'pd_leather') : ar === 3 || t3 === 3 ? 'pd_war' : ar === 1 || t3 === 2 ? 'pd_haute' : 'pd_plate';
      const col = o === 'pd_leather' ? F.leather : o === 'pd_mail' ? F.metal : F.topC || F.metal, k = aw / 0.2 * (ar === 1 ? 1.12 : 1), sfx = side < 0 ? '_L' : '', a = [];
      glbKitAdd(a, o + sfx, col, k, k, k); if (o === 'pd_leather') glbKitAdd(a, 'pd_leather_b' + sfx, null, k, k, k);
      for (const x of a) U.add.apply(U, x);
    } catch (e) { GLBA.err = 'pauldron: ' + e; }
    return r;
  };
}
// the cloak's collar: the hood folded down
if (typeof dressCloak === 'function') {
  const dc0 = dressCloak;
  dressCloak = function (ug, F, kit, br) { if (!GLB_HUM || !GLB_KITG.cl_collar) return dc0.apply(this, arguments); const p = GLB_COLLAR; GLB_COLLAR = br || 1; try { return dc0.apply(this, arguments); } finally { GLB_COLLAR = p; } };
}

// ===== kit geometry (batch 5): architecture shipped as plain geometry + a weathering vertex colour, merged like a GEO.box and drawn
// with the game's own world-space tiling materials (ph 'w' masonry, 'f' shingles, 'p' planks, 'b' bark): crisp on 20 m faces, a few KB.
const GLB_KITG = {}; // obj -> { geo (float, rgb colour, matrix baked), ph }
function glbKitPrep(name, A, root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  root.traverse((o) => {
    if (!o.isMesh) return; let n = o; while (n.parent && n.parent !== root) n = n.parent; const it = A.items[n.name] || A.items[o.name]; if (!it) return;
    const src = o.geometry, g = new THREE.BufferGeometry(), cnt = src.attributes.position.count;
    const rd = (A, k, mx) => { const out = new Float32Array(cnt * k); for (let i = 0; i < cnt; i++) { out[i * k] = A.getX(i) / mx; if (k > 1) out[i * k + 1] = A.getY(i) / mx; if (k > 2) out[i * k + 2] = A.getZ(i) / mx; } return out; }; // works for interleaved / quantized attributes
    const nmax = (A) => (!A.normalized ? 1 : A.array instanceof Int8Array ? 127 : A.array instanceof Int16Array ? 32767 : A.array instanceof Uint8Array ? 255 : A.array instanceof Uint16Array ? 65535 : 1);
    g.setAttribute('position', new THREE.BufferAttribute(rd(src.attributes.position, 3, nmax(src.attributes.position)), 3)); // dequantization scale is in the node matrix baked below
    g.setAttribute('normal', new THREE.BufferAttribute(rd(src.attributes.normal, 3, nmax(src.attributes.normal)), 3));
    const c = src.attributes.color, col = new Float32Array(cnt * 3);
    if (c) col.set(rd(c, 3, nmax(c))); else col.fill(1);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (src.index) g.setIndex(src.index.clone());
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    { // box-projected UVs (~one texture repeat per 0.4 m): the body slot materials (mail rings, leather, cloth weave) are UV-mapped
      const P = g.attributes.position.array, Nn = g.attributes.normal.array, uv = new Float32Array(cnt * 2), k = 2.5;
      const cyl = A.kind === 'kit' && /^(bd_|rc_|to_|lg|ar|wa|bt)/.test(n.name); // body-wrapping pieces: one texture turn around, like the game's body lofts
      for (let i = 0; i < cnt; i++) { const ax = Math.abs(Nn[i * 3]), ay = Math.abs(Nn[i * 3 + 1]), az = Math.abs(Nn[i * 3 + 2]), x = P[i * 3] * k, y = P[i * 3 + 1] * k, z = P[i * 3 + 2] * k;
        if (cyl) { uv[i * 2] = Math.atan2(P[i * 3], P[i * 3 + 2]) / (2 * Math.PI) + 0.5; uv[i * 2 + 1] = P[i * 3 + 1] * 1.6; continue; }
        if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else if (ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; } }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    GLB_KITG[n.name] = { geo: g, ph: it.ph || 'w', col: it.col || null };
  });
  return { name, A, root, clips: {}, vgeo: {} };
}
// a merge item for a kit piece: its own colour multiplier times the game's colour (c), in the game's material class
function glbKitItem(obj, x, y, z, yaw, s, c, ph) {
  const K = GLB_KITG[obj]; if (!K) return null;
  const g = K.geo.clone(), a = g.attributes.color.array, cc = typeof c === 'string' ? hexRgb(c) : c || [1, 1, 1];
  for (let i = 0; i < a.length; i += 3) { a[i] *= cc[0]; a[i + 1] *= cc[1]; a[i + 2] *= cc[2]; }
  GLB_V.q.setFromAxisAngle(GLB_V.up, yaw);
  return { geo: g, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), GLB_V.q.clone(), new THREE.Vector3(s, s, s)), c: null, ph: ph || K.ph, kit: 1 };
}
// city walls and towers (buildCity): wall boxes 20.8 x 11 x 3 (+ 21.6 x 1.2 x 4 caps), tower cylinders 7 x 19 (+ 8.4 x 6 cones)
let GLB_CITY = 0;
if (typeof buildCity === 'function') { const bc = buildCity; buildCity = function () { GLB_CITY++; try { return bc.apply(this, arguments); } finally { GLB_CITY--; } }; }
function glbCityItems(items) {
  if (!GLB_KITG.k_cwall) { glbNeed('k_set'); return items; }
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(), E = new THREE.Euler(), near = (a, b) => Math.abs(a - b) < 0.02, out = [];
  for (const it of items) {
    if (!it.m || !it.geo || (it.geo !== GEO.box && it.geo !== GEO.cyl && it.geo !== GEO.cone)) { out.push(it); continue; }
    it.m.decompose(P, Q, Sc); E.setFromQuaternion(Q, 'YXZ'); let k = null;
    if (it.geo === GEO.box && near(Sc.x, 20.8) && near(Sc.y, 11) && near(Sc.z, 3)) k = glbKitItem('k_cwall', P.x, P.y - 5.5, P.z, E.y, 1, it.c);
    else if (it.geo === GEO.box && near(Sc.x, 21.6) && near(Sc.y, 1.2) && near(Sc.z, 4)) continue;
    else if (it.geo === GEO.cyl && near(Sc.x, 7) && near(Sc.y, 19)) k = glbKitItem('k_tower', P.x, P.y - 9.5, P.z, P.x * 0.37, 1, it.c);
    else if (it.geo === GEO.cone && near(Sc.x, 8.4) && near(Sc.y, 6)) k = glbKitItem('k_troof', P.x, P.y - 22, P.z, 0, 1, it.c);
    out.push(k || it);
  }
  return out;
}


// ===== humanoid/brute MONSTERS: sculpted heads (m_heads) swapped into the procedural rig's head pivot =====
// Only buildMonster families (never heroes, companions, NPCs, factions: they call buildHumanoid directly), never uniques or custom looks.
// The head's skin-slot mesh and painted face are hidden; hair, helmets, horns, fangs, hoods, weapons, animation, calamity dressing
// (anchored on the head pivot / upper body) and trollDress stay procedural. Undead and drake heads also hide the metal slot (sockets,
// teeth, horns are sculpted in) and keep the procedural glowing eyes; the others get eye glows in the family accent.
function glbHeadSwap(m, fam) {
  const L = GLBA.lib.m_heads, H = m._hl, hg = m.parts && m.parts.head; if (!H || !hg || !glbOn()) return false;
  const lk = H.look, key = fam.shape === 'brute' && lk !== 'undead' && lk !== 'drake' ? 'troll' : ({ orc: 1, undead: 1, drake: 1 })[lk] ? lk : null; // goblin parked: its face sat behind the procedural hair fringe
  if (!key) return false;
  if (!L) { glbNeed('m_heads'); return false; }
  const A = L.A, hideMetal = key === 'undead' || key === 'drake', g = new THREE.Group(), off = (A.offs && A.offs[key]) || 0, tint = glbTint(H.skin || fam.col);
  L.root.updateMatrixWorld(true);
  L.root.traverse((o) => {
    if (!o.isMesh || !o.material) return; const nm = o.material.name || '';
    if (nm !== 'm_heads_' + key && nm !== 'm_heads_' + key + '_b') return;
    const geo = o.geometry; if (!geo.attributes.tmask) geo.setAttribute('tmask', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1), 1));
    const mt = /_b$/.test(nm) ? o.material.clone() : glbTintMat(o.material, tint, A.lum || 0.2);
    const me = new THREE.Mesh(geo, mt); me.applyMatrix4(o.matrixWorld); me.position.x -= off; me.castShadow = true; g.add(me); m.mats.push(mt);
  });
  if (!g.children.length) return false;
  for (const c of hg.children) { if (!c.isMesh) continue; const sl = c.material && c.material.userData && c.material.userData.slot; if (c.userData.face || sl === 'skin' || (hideMetal && sl === 'metal')) c.visible = false; }
  const E = A.eyes && A.eyes[key];
  if (E) { const em = new THREE.MeshBasicMaterial({ color: hexInt(H.eye || fam.acc || '#ffcc66') }); for (const e of E) for (const s of [-1, 1]) { const q = new THREE.Mesh(GEO.sph, em); q.position.set(s * e[0], e[1], e[2]); q.scale.setScalar((A.eyeR || 0.03) * 2); g.add(q); } }
  hg.add(g); m._glbHead = key; GLBA.live++;
  return true;
}
{
  if (typeof slotMat === 'function') { const sm = slotMat; slotMat = function (kit, slot) { const mt = sm(kit, slot); try { if (mt && mt.userData) mt.userData.slot = slot; } catch (e) {} return mt; }; }
  if (typeof faceMesh === 'function') { const fm = faceMesh; faceMesh = function () { const r = fm.apply(this, arguments); try { if (r && r.userData) r.userData.face = 1; } catch (e) {} return r; }; }
  const bh = buildHumanoid;
  buildHumanoid = function (o) { const m = bh.apply(this, arguments); try { if (m && o) m._hl = { look: o.look || (typeof RACE_LOOK !== 'undefined' && RACE_LOOK[o.rid]) || 'human', skin: o.skin, eye: o.eye }; } catch (e) {} return m; };
  const bmo = buildMonster;
  buildMonster = function (fam, mul, rng) {
    const m = bmo(fam, mul, rng);
    try { if (fam && (fam.shape === 'humanoid' || fam.shape === 'brute') && !fam.uq && !fam._hopt && m && m.rig === 'human') glbHeadSwap(m, fam); } catch (e) { GLBA.err = 'head: ' + e; }
    return m;
  };
}

// boot: start decoding once the game is up (never blocks the title screen)
{
  const bt = boot;
  boot = function () { const r = bt.apply(this, arguments); try { setTimeout(glbBoot, 400); } catch (e) {} return r; };
}
