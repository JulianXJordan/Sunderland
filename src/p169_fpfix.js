// =============================== First-person hands and weapons (Muse's FP audit, Dec 31; Julian: "fix the hands and weapon placement") ===============================
// F1  every weapon in the first-person view is held at its grip: the weapon group moves so its grip point (0, hy, 0), after the type's
//     own scale and rotation, lands on the hand's centre — newPos = hand − R·(0, s·hy, 0). Computed at build time for every type, so it
//     holds for any later pose or grip change. The tome keeps its open-book presentation; crossbow and hand-cannon keep their sideways
//     framing offset and are grip-true in height and depth.
// F3  claws and gauntlets: the off-hand copy sits on a visible off fist, where the fists view puts it.
// S2  a drawn bow gets its drawing hand at the nock.
// S1  GLB weapon art with a haft (sword, axe, hammer, spear, staff …) is fitted to the code's weapon frame — scaled to the type's
//     length and moved so its haft runs up the grip axis from the origin — so the visible grip matches the code grip everywhere.
const FP_HAND = [0, -0.1, -0.14];
const FP_KEEP_X = { crossbow: 1, handcannon: 1 }, FP_KEEP = { tome: 1 };
function fpGrip(w, type) {
  if (!w || FP_KEEP[type]) return;
  const hy = (WHOLD[type] && WHOLD[type].hy) || 0, v = new THREE.Vector3(0, w.scale.y * hy, 0).applyEuler(w.rotation);
  const x = FP_KEEP_X[type] ? w.position.x : FP_HAND[0] - v.x;
  w.position.set(x, FP_HAND[1] - v.y, FP_HAND[2] - v.z);
}
{
  const bv = buildViewmodel;
  buildViewmodel = function () {
    bv();
    const ch = G.P.ch, wt = wtype(ch);
    try {
      if (G.vmW) fpGrip(G.vmW, wt);
      if (G.vmW2 && G.vm) { // F3: the off-hand copy on a visible off fist
        G.vmW2.position.set(-0.8, 0, -0.05);
        G.vm.add(mkMesh(GEO.sph2, ch.race.skin, 0.22, 0.22, 0.22, -0.8, 0, -0.05));
      }
      G.vmNock = null;
      if (wt === 'bow' && G.vmW && G.vm) { // S2: the drawing hand, shown while the string is pulled
        const h = mkMesh(GEO.sph2, ch.race.skin, 0.2, 0.2, 0.22, 0, -0.1, -0.14); h.visible = false; G.vm.add(h); G.vmNock = h;
        const ud = G.vmW.userData, sp = ud.setPull;
        if (sp && !ud._fpPull) { ud._fpPull = 1; ud.setPull = function (v) { G.vmPullV = v; return sp.apply(this, arguments); }; }
      }
    } catch (e) { G.fpErr = e && e.message; }
  };
  const uv = updateViewmodel;
  updateViewmodel = function (dt) {
    uv(dt);
    const h = G.vmNock; if (!h) return;
    const pull = G.vmPullV || 0; h.visible = pull > 0.05;
    if (h.visible) h.position.set(FP_HAND[0], FP_HAND[1], FP_HAND[2] - 0.9 * (0.02 - pull)); // at full pull, cheek height in front of the eye
  };
}
// S1: fit GLB haft art to the weapon frame. The haft axis is the centroid of the art's lowest 30% (the handle region), which an axe
// or hammer head can't drag sideways the way a bounding box would.
const GLB_FIT = { sword: 1, greatsword: 1, dagger: 1, axe: 1, mace: 1, hammer: 1, spear: 1, staff: 1, scythe: 1, totem: 1, wand: 1 };
function glbFitFrame(g, type) {
  const H = WHOLD[type]; if (!H || !H.len || !GLB_FIT[type]) return false;
  g.updateMatrixWorld(true);
  const pts = [], v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  g.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const a = o.geometry.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), st = Math.max(1, Math.floor(a.count / 1500));
    for (let i = 0; i < a.count; i += st) pts.push(v.fromBufferAttribute(a, i).applyMatrix4(m).clone());
  });
  if (pts.length < 8) return false;
  let y0 = Infinity, y1 = -Infinity; for (const p of pts) { if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  const span = y1 - y0; if (!(span > 0.05)) return false;
  let cx = 0, cz = 0, n = 0; for (const p of pts) if (p.y <= y0 + span * 0.3) { cx += p.x; cz += p.z; n++; }
  cx /= n || 1; cz /= n || 1;
  const k = H.len / span;
  for (const c of g.children) { c.position.x -= cx; c.position.y -= y0; c.position.z -= cz; c.position.multiplyScalar(k); c.scale.multiplyScalar(k); }
  g.userData.fit = { k: +k.toFixed(3), dx: +cx.toFixed(3), dz: +cz.toFixed(3), y0: +y0.toFixed(3) };
  return true;
}
{
  const ga = glbWeaponArt;
  glbWeaponArt = function (w, it, vr, mats) {
    const ok = ga.apply(this, arguments);
    if (ok) try { const g = w.children.find((c) => c.name === 'glbw'); if (g && !G.canonWorld) glbFitFrame(g, (w.userData && w.userData.type) || it.type); } catch (e) { G.fpErr = 'glbfit: ' + (e && e.message); }
    return ok;
  };
}
