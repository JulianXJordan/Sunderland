// ---------- realistic characters (beta): skinned, textured people near the camera ----------
// Within ~25 m, up to 12 humans (and minotaurs) swap their procedural body for a skinned mesh built from MakeHuman CC0 assets
// (game_assets/chars/*.glb, fetched lazily after boot; see art/LICENSES.md). The skinned body is driven every frame from the
// game's own pivots (m.parts): no authored clips. Arms are re-solved with a two-bone IK on the realistic proportions and the held
// weapon is moved into the realistic hand. Any failure (file://, offline, no WebAssembly, the Node harness) leaves the procedural
// model untouched. Settings: "Realistic characters (beta)", on by default.
const RC = {
  st: 'idle', on: true, lib: {}, act: new Set(), cand: [], cap: 12, near: 25, far: 27, err: '',
  url: { human_m: 'assets/chars/human_m.glb.json', human_f: 'assets/chars/human_f.glb.json', halfelf_m: 'assets/chars/halfelf_m.glb.json', halforc_m: 'assets/chars/halforc_m.glb.json', dhampir_m: 'assets/chars/dhampir_m.glb.json', duergar_m: 'assets/chars/duergar_m.glb.json', aasimar_f: 'assets/chars/aasimar_f.glb.json', emberkin_f: 'assets/chars/emberkin_f.glb.json', firbolg_m: 'assets/chars/firbolg_m.glb.json', felinari_m: 'assets/chars/felinari_m.glb.json', saurian_m: 'assets/chars/saurian_m.glb.json', kobold_m: 'assets/chars/kobold_m.glb.json', minotaur: 'assets/chars/minotaur.glb.json' }, stats: { act: 0, cand: 0, ms: 0 },
};
const RC_KEY = 'sunderlands-realchars';
function rcAvail() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof fetch !== 'function') return false;
  if (typeof process !== 'undefined' && process.versions && process.versions.node) return false;
  if (typeof location !== 'undefined' && location.protocol === 'file:') return false;
  if (typeof THREE === 'undefined' || !THREE.SkinnedMesh || !THREE.Quaternion || typeof glbVendor !== 'function' || typeof WebAssembly === 'undefined') return false;
  return true;
}
try { RC.on = lsGet(RC_KEY) !== '0'; } catch (e) {}
// ----- loading -----
function rcLoad() {
  if (RC.st !== 'idle') return;
  if (!rcAvail()) { RC.st = 'off'; return; }
  RC.st = 'loading';
  let V; try { V = glbVendor(); } catch (e) { RC.st = 'off'; RC.err = String(e); return; }
  const loader = new THREE.GLTFLoader(); loader.setMeshoptDecoder(V.MeshoptDecoder);
  const kinds = Object.keys(RC.url); let left = kinds.length;
  const done = () => { if (--left <= 0) RC.st = Object.keys(RC.lib).some((k) => RC.lib[k]) ? 'ready' : 'off'; };
  for (const k of kinds) {
    fetch(RC.url[k]).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))).then((j) => { const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; })
      .then((buf) => V.MeshoptDecoder.ready.then(() => new Promise((ok, no) => loader.parse(buf, '', ok, no))))
      .then((gl) => { try { RC.lib[k] = rcPrep(k, gl); } catch (e) { RC.lib[k] = null; RC.err = k + ': ' + e; } done(); })
      .catch((e) => { RC.lib[k] = null; RC.err = k + ': ' + (e && e.message); done(); });
  }
}
// bone names arrive sanitised by GLTFLoader ('hand.L' -> 'handL')
const RC_B = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'clavR', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
function rcPrep(kind, gl) {
  const root = gl.scene || gl.scenes[0];
  root.updateMatrixWorld(true);
  const by = {}, meshes = [];
  root.traverse((o) => { if (o.isBone) by[o.name.replace(/[^A-Za-z]/g, '')] = o; if (o.isMesh) meshes.push(o); });
  for (const n of RC_B) if (!by[n]) throw new Error('bone ' + n);
  const R = {}, tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3();
  for (const n of RC_B) { const b = by[n]; b.matrixWorld.decompose(tp, tq, ts); R[n] = { q: b.quaternion.clone(), p: b.position.clone(), wq: tq.clone(), wp: tp.clone(), par: RC_B.indexOf(b.parent && b.parent.name.replace(/[^A-Za-z]/g, '')) >= 0 ? b.parent.name.replace(/[^A-Za-z]/g, '') : null }; }
  for (const o of meshes) {
    const ms = Array.isArray(o.material) ? o.material : [o.material], nm = rcPiece(o);
    for (const mt of ms) {
      // the game's procedural colours are used as-is (no sRGB decode), so the textures must be too
      if (mt.map) { mt.map.encoding = THREE.LinearEncoding; mt.map.anisotropy = 4; mt.map.needsUpdate = true; }
      if (nm !== 'skin' && nm !== 'eyes' && nm !== 'hide') mt.side = THREE.DoubleSide; // open clothing shells, hair, coat skirt
      if (nm === 'hairc') { mt.alphaTest = 0.5; mt.transparent = false; mt.depthWrite = true; }
      if (nm === 'halo') { mt.emissive = new THREE.Color(1, 0.85, 0.45); mt.emissiveIntensity = 1.3; }
      if (RC_FIRE[kind] && nm === 'skin') { mt.emissive = new THREE.Color(1, 0.8, 0.6); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.7; }
      if (RC_FIRE[kind] && (nm === 'hair' || nm === 'hairc')) { mt.color = new THREE.Color(1, 0.5, 0.18); mt.emissive = new THREE.Color(1, 0.42, 0.1); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.9; }
      if (nm === 'eyes' && RC_GLOW[kind]) { mt.emissive = new THREE.Color(1, 1, 1); mt.emissiveMap = mt.map; mt.emissiveIntensity = RC_GLOW[kind]; } // glowing eyes (dhampir red, duergar orange)
      mt.envMapIntensity = 0.6; mt.needsUpdate = true;
    }
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); g.boundingSphere.radius += 0.6; // arms swing out of the bind pose
    o.castShadow = true; o.receiveShadow = false;
  }
  const L = { kind, root, R, headY: R.head.wp.y, len: { a: R.farmL.p.length(), b: R.handL.p.length() } };
  return L;
}
function rcHair(S) { const f = RC_HAIRFIX[S.kind]; return f ? f[(S.h >>> 7) % f.length] : S.hair; }
function rcPiece(o) { let p = o; while (p && !/^[hm]_/.test(p.name)) p = p.parent; return p ? p.name.slice(2) : ''; }
// ----- tints (texel medians of the baked atlases, so a tint of ratio 1 reproduces the authored look) -----
const RC_BASE = { skin: [0.8, 0.596, 0.478], hair: [0.604, 0.565, 0.533], shirt: [0.714, 0.659, 0.553], pants: [0.533, 0.514, 0.486], hide: [0.3, 0.3, 0.3], hairc: [0.6, 0.56, 0.52] }; // hide: brightness only (the authored dark mauve-brown of the sheet is kept)
const RC_LINEN = ['#5a5040', '#504838', '#564c3c', '#4c4434', '#5a4e40']; // displays as mid-tone undyed linen (~#b8a888) under the game's tone mapping
const RC_HAIRMUL = [0.8, 0.82, 0.88, 0.45]; // [r, g, b mul, desaturate] // the game's hair colours read orange under its tone mapping: a little darker and cooler
// race -> [asset stem, use the human body when this race has no asset for the sex]
const RC_RACE = { halfelf: ['halfelf', 0], halforc: ['halforc', 0], dhampir: ['dhampir', 0], duergar: ['duergar', 0], aasimar: ['aasimar', 1], emberkin: ['emberkin', 0], firbolg: ['firbolg', 0], felinari: ['felinari', 0], saurian: ['saurian', 0], kobold: ['kobold', 0] };
const RC_GLOW = { dhampir_m: 0.9, duergar_m: 1.0, aasimar_f: 0.8, emberkin_f: 1.0 };
const RC_FIRE = { emberkin_f: 1 };
const RC_AUTH = { felinari_m: 1, saurian_m: 1, kobold_m: 1 }; // fur / scale skin: authored colours (the sheet), not the game's skin colour // ember-cracked skin and flame hair: authored colours, self-lit
// races whose skin is canonical (sheet), not the game's colour: authored texture (texel median 'base') tinted to one of a few shades,
// stored ~0.55x of the displayed colour because the game's tone mapping lifts it (duergar: cool slate #6a6e7a..#8a8e9a on screen)
const RC_SKIN = { duergar_m: { base: [0.4, 0.412, 0.471], pal: ['#363b47', '#3f4450', '#484d59', '#31353f'] },
  firbolg_m: { base: [0.792, 0.592, 0.482], pal: ['#3e4a62', '#46526a', '#36425a', '#4a5468'] } };   // firbolg blue-grey
// canonical hair per race (sheet), replacing the game's colour: aasimar silver-white, firbolg tawny
const RC_HAIRFIX = { aasimar_f: ['#b8b8c0', '#c4c2c8', '#aeb0b8'], firbolg_m: ['#7a5a32', '#86643a', '#6e5230'] };
const RC_TROUSERS = ['#3e2e22', '#4a3626', '#36291f', '#45382a', '#3a3026', '#4c3a2a'];
const RC_MATS = new Map();
function rcTintMat(mt, base, hex, key, mul, lum) {
  if (!hex) return mt;
  const k = mt.uuid + '|' + key + '|' + hex; let m = RC_MATS.get(k);
  if (!m) {
    m = mt.clone(); const c = new THREE.Color(hex);
    let r = c.r / base[0], g = c.g / base[1], b = c.b / base[2];
    if (lum) { const l = Math.min(1.5, Math.max(0.6, (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) / base[0])); r = g = b = l; }
    if (mul) { r *= mul[0]; g *= mul[1]; b *= mul[2]; if (mul[3]) { const l = (r + g + b) / 3; r += (l - r) * mul[3]; g += (l - g) * mul[3]; b += (l - b) * mul[3]; } }
    m.color.setRGB(Math.min(2.2, r), Math.min(2.2, g), Math.min(2.2, b));
    RC_MATS.set(k, m); if (RC_MATS.size > 400) RC_MATS.clear();
  }
  return m;
}
// what each humanoid is, noted at build time (cheap; no assets touched)
function rcNote(m, o) {
  if (!m || !o || m.shape !== 'humanoid') return;
  const look = o.look || (typeof RACE_LOOK !== 'undefined' && RACE_LOOK[o.rid]) || 'human';
  // body from o.sex (p104); a body with no asset yet (e.g. human_f) simply stays procedural, never the wrong sex
  const sx = o.sex === 'f' ? 'f' : 'm', race = RC_RACE[o.rid];
  // candidates in order; the first one with a loaded asset is used (a race without an asset for this sex stays procedural,
  // except where RC_RACE lists the human body as a fallback)
  const kinds = o.rid === 'minotaur' ? ['minotaur'] : race ? [race[0] + '_' + sx].concat(race[1] ? ['human_' + sx] : []) : look === 'human' && !o.robe ? ['human_' + sx] : null;
  const kind = kinds && kinds[0];
  if (!kind) return;
  let F = null; try { F = outfitFor(o, look, 1); } catch (e) {}
  const GR = o.gear || {}, coat = !!(GR.torso && (race ? GR.torso.t >= 1 : GR.torso.t === 1)) || !!o.rcCoat; // a race's signature set shows with any torso armour
  let hair = null; try { hair = hairColour(o); } catch (e) {}
  const h = (typeof hashStr === 'function' ? hashStr('rcp|' + (o.name || '') + (o.skin || '')) >>> 0 : 0);
  m._rc = { kind, kinds, h, coat, skin: o.skin || null, hair, shirt: RC_LINEN[(h >>> 3) % RC_LINEN.length], pants: RC_TROUSERS[h % RC_TROUSERS.length], inst: null, on: false, seen: 0 };
}
// ----- one skinned body per humanoid (made on first use, kept for reuse) -----
function rcMake(m) {
  const S = m._rc, L = RC.lib[S.kind]; if (!L || !THREE.SkeletonUtils) return null;
  const root = THREE.SkeletonUtils.clone(L.root), by = {};
  root.traverse((o) => {
    if (o.isBone) by[o.name.replace(/[^A-Za-z]/g, '')] = o;
    if (!o.isMesh) return;
    const nm = rcPiece(o);
    o.castShadow = true; o.frustumCulled = true;
    if (nm === 'skin') { if (RC_SKIN[S.kind]) o.material = rcTintMat(o.material, RC_SKIN[S.kind].base, RC_SKIN[S.kind].pal[(S.h >>> 5) % RC_SKIN[S.kind].pal.length], 'skin'); else if (!RC_FIRE[S.kind] && !RC_AUTH[S.kind]) o.material = rcTintMat(o.material, RC_BASE.skin, S.skin, 'skin'); }
    else if (nm === 'hair') { if (!RC_FIRE[S.kind]) o.material = rcTintMat(o.material, RC_BASE.hair, rcHair(S), 'hair', RC_HAIRMUL); }
    else if (nm === 'hairc') { if (!RC_FIRE[S.kind]) o.material = rcTintMat(o.material, RC_BASE.hairc, rcHair(S), 'hairc', RC_HAIRMUL); o.castShadow = false; } // alpha-tested strand cards
    else if (nm === 'shirt') { o.material = rcTintMat(o.material, RC_BASE.shirt, S.shirt, 'shirt'); o.visible = !S.coat; } // undyed linen tunic // fully covered by jerkin + mail
    else if (nm === 'pants') o.material = rcTintMat(o.material, RC_BASE.pants, S.pants, 'pants');
    else if (nm === 'hide') o.material = rcTintMat(o.material, RC_BASE.hide, S.skin, 'hide', null, true);
    else if (nm === 'coat' || nm === 'mail' || nm === 'metal') o.visible = S.coat;
    else if (nm === 'bodice') o.visible = !S.coat; // women's plain set: laced bodice over the tunic
  });
  // the exported bodies face +Z; the game's people face -Z: a half-turn pivot above the model (drive maths stays in model space)
  const flip = new THREE.Group(); flip.add(root); flip.rotation.y = 0; flip.name = 'rc_' + S.kind; flip.userData.rc = 1;
  return { root: flip, model: root, by, L };
}
let RCV = null; // scratch maths objects, made on first use (the Node harness has no real THREE)
function rcV() { return RCV || (RCV = { qF: new THREE.Quaternion(), qa: new THREE.Quaternion(), qgi: new THREE.Quaternion(), v: new THREE.Vector3(), v2: new THREE.Vector3(), s: new THREE.Vector3(), inv: new THREE.Matrix4(), Y: new THREE.Vector3(0, 1, 0), X: new THREE.Vector3(1, 0, 0) }); }
function rcKeep(m) {
  const P = m.parts, keep = new Set();
  const add = (o) => o && o.traverse((c) => keep.add(c));
  add(P.wp);
  if (m.hand && m.hand.shield && P.elL) for (let i = 1; i < P.elL.children.length; i++) add(P.elL.children[i]);
  return keep;
}
function rcAttach(m) {
  const S = m._rc; if (S.on) return true;
  if (!S.inst) { S.inst = rcMake(m); if (!S.inst) return false; }
  const keep = rcKeep(m); S.hid = [];
  m.body.traverse((o) => { if ((o.isMesh || o.isLine) && o.visible && !keep.has(o)) { o.visible = false; S.hid.push(o); } });
  m.g.add(S.inst.root); S.inst.root.visible = true; S.on = true;
  // follow the procedural model's draw layers (far culling puts everything on layer 1)
  const lay = m.body.layers.mask; S.inst.root.traverse((o) => { o.layers.mask = lay; });
  return true;
}
function rcDetach(m) {
  const S = m._rc; if (!S || !S.on) return;
  S.on = false;
  if (S.hid) for (const o of S.hid) o.visible = true; S.hid = null;
  if (S.sh) for (const c of S.sh) c.matrixAutoUpdate = true; S.sh = null;
  if (S.inst && S.inst.root.parent) S.inst.root.parent.remove(S.inst.root);
  // the weapon pivot is re-placed by the next animHuman, nothing else to undo
}
// ----- driving the skinned body from the game's pivots -----
// a pivot's rotation as seen in model space: F^-1 * Qp * F (F = the half-turn), from world: qModel^-1 * Qp_world * F
function rcPivQ(p, out) { p.matrixWorld.decompose(RCV.v, out, RCV.s); return out.premultiply(RCV.qgi).multiply(RCV.qF); }
function rcLocal(pt, out) { return out.copy(pt).applyMatrix4(RCV.inv); }
function rcDrive(m) {
  rcV(); const S = m._rc, I = S.inst, L = I.L, R = L.R, B = I.by, P = m.parts, root = I.root, g = m.g;
  // place + scale: the realistic head sits where the procedural head pivot sits
  const bs = m.body.scale, k = Math.max(0.2, (bs.y * (P.head ? P.head.position.y : 2.0)) / L.headY), wx = Math.pow(bs.x / bs.y, 0.6), wz = Math.pow(bs.z / bs.y, 0.6);
  root.position.copy(m.body.position); root.scale.set(k * wx, k, k * wz);
  g.updateMatrixWorld(true);
  I.model.matrixWorld.decompose(RCV.v, RCV.qgi, RCV.s); RCV.qgi.invert();
  RCV.inv.copy(I.model.matrixWorld).invert();
  const W = {}, Pp = {};
  const fk = (n) => { const r = R[n], pw = W[r.par], pp = Pp[r.par]; Pp[n] = r.par ? pp.clone().add(RCV.v2.copy(r.p).applyQuaternion(pw)) : r.p.clone(); };
  const setW = (n, wq) => { const r = R[n]; W[n] = wq; B[n].quaternion.copy(r.par ? RCV.qa.copy(W[r.par]).invert().multiply(wq) : wq); fk(n); };
  const rest = (n) => { const r = R[n]; setW(n, r.par ? W[r.par].clone().multiply(r.q) : r.q.clone()); };
  const qU = rcPivQ(m.upper || m.body, new THREE.Quaternion());
  rest('hips');
  setW('spine', qU.clone().multiply(R.spine.wq));
  rest('chest');
  const qH = P.head ? rcPivQ(P.head, new THREE.Quaternion()) : qU.clone();
  const nk = W.chest.clone().multiply(R.neck.q); setW('neck', nk.slerp(qH.clone().multiply(R.neck.wq), 0.5));
  setW('head', qH.clone().multiply(R.head.wq));
  // legs: thigh follows the leg pivot, the knee bends on the back-swing, the foot keeps the leg's heading
  for (const s of ['L', 'R']) {
    const lp = s === 'L' ? P.legL : P.legR; if (!lp) { rest('thigh' + s); rest('shin' + s); rest('foot' + s); continue; }
    const qL = rcPivQ(lp, new THREE.Quaternion()), rx = lp.rotation.x;
    setW('thigh' + s, qL.clone().multiply(R['thigh' + s].wq));
    const bend = 0.06 + 1.05 * Math.max(0, -rx) + 0.3 * Math.max(0, rx), ax = RCV.v.copy(RCV.X).applyQuaternion(qL);
    const qk = new THREE.Quaternion().setFromAxisAngle(ax, -bend);
    setW('shin' + s, qk.multiply(qL.clone().multiply(R['shin' + s].wq)));
    setW('foot' + s, qL.clone().multiply(R['foot' + s].wq));
  }
  // arms: two-bone IK on the realistic lengths toward the game's hand targets
  rest('clavL'); rest('clavR');
  const a = L.len.a, b = L.len.b, H = m.hand || {}, kk = H.k || 1, mainL = !!H.left;
  const game = (s) => {
    const sh = s === 'L' ? P.armL : P.armR, el = s === 'L' ? P.elL : P.elR; if (!sh || !el) return null;
    const Sg = rcLocal(RCV.v.setFromMatrixPosition(sh.matrixWorld), new THREE.Vector3());
    const Eg = rcLocal(RCV.v.setFromMatrixPosition(el.matrixWorld), new THREE.Vector3());
    const Hw = el.localToWorld(new THREE.Vector3(0, -ARM_L2 * kk, 0)), Hg = rcLocal(Hw, new THREE.Vector3());
    return { sh, el, Sg, Eg, Hg, Hw, Lg: Sg.distanceTo(Eg) + Eg.distanceTo(Hg) };
  };
  const solve = (s, gm, T) => {
    const Sr = Pp['uarm' + s] || (fk('uarm' + s), Pp['uarm' + s]);
    const d = T.clone().sub(Sr), dl0 = d.length() || 1e-4, u = d.multiplyScalar(1 / dl0), dl = Math.min(Math.max(dl0, Math.abs(a - b) + 0.02), (a + b) * 0.995);
    const pole = gm.Eg.clone().sub(gm.Sg); pole.addScaledVector(u, -pole.dot(u));
    if (pole.lengthSq() < 1e-8) { pole.set(s === 'L' ? -1 : 1, -0.5, 0.3); pole.addScaledVector(u, -pole.dot(u)); }
    pole.normalize();
    const ca = Math.min(1, Math.max(-1, (a * a + dl * dl - b * b) / (2 * a * dl))), sa = Math.sqrt(1 - ca * ca);
    const v = u.clone().multiplyScalar(ca).addScaledVector(pole, sa), E = Sr.clone().addScaledVector(v, a), Hh = Sr.clone().addScaledVector(u, dl);
    const qA = rcPivQ(gm.sh, new THREE.Quaternion()).multiply(R['uarm' + s].wq), dA = RCV.v.copy(RCV.Y).applyQuaternion(qA);
    setW('uarm' + s, new THREE.Quaternion().setFromUnitVectors(dA.normalize(), v).multiply(qA));
    const qF = rcPivQ(gm.el, new THREE.Quaternion()).multiply(R['farm' + s].wq), dF = RCV.v.copy(RCV.Y).applyQuaternion(qF), w = Hh.clone().sub(E).normalize();
    const sF = new THREE.Quaternion().setFromUnitVectors(dF.normalize(), w); SW[s] = sF;
    setW('farm' + s, sF.clone().multiply(qF));
    rest('hand' + s);
    return Pp['hand' + s].clone().addScaledVector(RCV.v.copy(RCV.Y).applyQuaternion(W['hand' + s]), 0.075); // palm
  };
  const SW = {}; fk('uarmL'); fk('uarmR');
  const gM = game(mainL ? 'L' : 'R'), gO = game(mainL ? 'R' : 'L'), sM = mainL ? 'L' : 'R', sO = mainL ? 'R' : 'L';
  const reach = (gm, s) => { fk('uarm' + s); const Sr = Pp['uarm' + s]; return Sr.clone().add(gm.Hg.clone().sub(gm.Sg).multiplyScalar((a + b) / Math.max(0.05, gm.Lg))); };
  let D = null;
  if (gM) {
    const palm = solve(sM, gM, reach(gM, sM));
    if (P.wp && P.wp.visible !== false) D = palm.sub(gM.Hg);
  } else { rest('uarm' + sM); rest('farm' + sM); rest('hand' + sM); }
  if (gO) {
    const grip = D && gM && gO.Hg.distanceTo(gM.Hg) < 0.55 / k;
    solve(sO, gO, grip ? gO.Hg.clone().add(D) : reach(gO, sO));
  } else { rest('uarm' + sO); rest('farm' + sO); rest('hand' + sO); }
  // a shield rides on the realistic forearm: keep its pose relative to the game's forearm, moved onto the realistic one
  if (H.shield && P.elL && SW.L && P.elL.children.length > 1) {
    const el = P.elL, Eg = new THREE.Vector3().setFromMatrixPosition(el.matrixWorld), Er = I.model.localToWorld(Pp.farmL.clone());
    const qM = RCV.qa.copy(RCV.qgi).invert(), qw = qM.clone().multiply(SW.L).multiply(RCV.qgi);
    const Dm = new THREE.Matrix4().makeTranslation(Er.x, Er.y, Er.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(qw)).multiply(new THREE.Matrix4().makeTranslation(-Eg.x, -Eg.y, -Eg.z));
    const eInv = new THREE.Matrix4().copy(el.matrixWorld).invert(), A = eInv.multiply(Dm).multiply(el.matrixWorld);
    S.sh = S.sh || [];
    for (let i = 1; i < el.children.length; i++) {
      const c = el.children[i]; if (c.userData.rc) continue;
      if (S.sh.indexOf(c) < 0) S.sh.push(c);
      c.updateMatrix(); c.matrixAutoUpdate = false; c.matrix.premultiply(A); c.matrixWorldNeedsUpdate = true;
    }
  }
  // the held weapon goes into the realistic hand
  if (D && P.wp && P.wp.parent) {
    const from = gM.Hw, to = I.model.localToWorld(gM.Hg.clone().add(D));
    const wpw = RCV.v.setFromMatrixPosition(P.wp.matrixWorld).add(to.sub(from));
    P.wp.position.copy(P.wp.parent.worldToLocal(wpw));
  }
}
// ----- hooks -----
{
  const bh = buildHumanoid;
  buildHumanoid = function (o) { const m = bh.apply(this, arguments); try { rcNote(m, o); } catch (e) {} return m; };
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) {
    const r = ah.apply(this, arguments);
    const S = m && m._rc; if (!S) return r;
    if (RC.st === 'idle') { RC.st = 'wait'; setTimeout(() => { RC.st = 'idle'; rcLoad(); }, 1500); } // after boot, never in its way
    if (RC.st !== 'ready') return r;
    if (!RC.lib[S.kind]) { const k = S.kinds && S.kinds.find((q) => RC.lib[q]); if (!k) return r; S.kind = k; }
    const pv = typeof CPV !== 'undefined' && CPV.m === m; // the creation preview always shows it
    if (pv) { if (RC.on) { if (rcAttach(m)) try { rcDrive(m); } catch (e) { RC.err = String(e); rcDetach(m); } } else rcDetach(m); return r; }
    S.seen = RC.frame; RC.cand.push(m);
    if (S.on) try { const t0 = performance.now(); rcDrive(m); RC.stats.ms += performance.now() - t0; } catch (e) { RC.err = String(e); rcDetach(m); RC.act.delete(m); }
    return r;
  };
  RC.frame = 0;
  // once per frame, before drawing: the nearest few within range get the realistic body
  const rm = renderMain;
  renderMain = function () {
    try { rcSelect(); } catch (e) { RC.err = String(e); }
    return rm.apply(this, arguments);
  };
}
function rcSelect() {
  RC.frame++;
  const C = RC.cand; RC.cand = [];
  const cam = G.camera && G.camera.position;
  if (!RC.on || RC.st !== 'ready' || !cam) { for (const m of RC.act) rcDetach(m); RC.act.clear(); RC.stats.act = 0; return; }
  const list = [];
  for (const m of C) {
    const g = m.g; if (!g.parent || !g.visible || m._pfc) continue;
    const e = g.matrixWorld.elements, dx = e[12] - cam.x, dy = e[13] - cam.y, dz = e[14] - cam.z, d2 = dx * dx + dy * dy + dz * dz;
    const lim = m._rc.on ? RC.far : RC.near; if (d2 < lim * lim) list.push([d2, m]);
  }
  list.sort((p, q) => p[0] - q[0]);
  const want = new Set(); for (let i = 0; i < list.length && want.size < RC.cap; i++) want.add(list[i][1]);
  for (const m of RC.act) if (!want.has(m) && (RC.frame - m._rc.seen > 2 || !m.g.parent || C.indexOf(m) >= 0)) { rcDetach(m); RC.act.delete(m); }
  for (const m of want) if (!RC.act.has(m)) { if (rcAttach(m)) { RC.act.add(m); try { rcDrive(m); } catch (e) { RC.err = String(e); rcDetach(m); RC.act.delete(m); } } }
  RC.stats.act = RC.act.size; RC.stats.cand = C.length; RC.stats.ms = 0;
}
// ----- settings: "Realistic characters (beta)" -----
function setRealChars(on) { RC.on = !!on; lsSet(RC_KEY, on ? '1' : '0'); if (!RC.on) { for (const m of RC.act) rcDetach(m); RC.act.clear(); try { if (typeof CPV !== 'undefined' && CPV.m) rcDetach(CPV.m); } catch (e) {} } }
{
  const os = openSettings;
  openSettings = function () {
    const r = os.apply(this, arguments);
    try {
      const box = $('ttset'), done = box && box.querySelector('#stdone'), row = done && done.parentNode;
      if (row && !box.querySelector('[data-k="rchar"]')) {
        const d = document.createElement('div'); d.className = 'rw';
        d.innerHTML = '<span>Realistic characters (beta)</span><span class="seg"><button type="button" data-k="rchar" data-v="1" class="' + (RC.on ? 'on' : '') + '">On</button><button type="button" data-k="rchar" data-v="0" class="' + (RC.on ? '' : 'on') + '">Off</button></span>';
        row.parentNode.insertBefore(d, row);
        const oc = box.onclick;
        box.onclick = (e) => { const b = e.target.closest && e.target.closest('[data-k="rchar"]'); if (b) { setRealChars(+b.dataset.v === 1); openSettings(); return; } return oc && oc.call(box, e); };
      }
    } catch (e) {}
    return r;
  };
}
