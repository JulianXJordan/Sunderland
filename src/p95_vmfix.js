// ---------- first-person axes and hammers: turn the head a quarter about the haft so the edge / face points away from you ----------
const VM_TURN = { axe: Math.PI / 2, hammer: -Math.PI / 2 }; // measured: these signs point the axe's edge and the hammer's beak away from the camera
{
  const bv = buildViewmodel;
  buildViewmodel = function () {
    bv();
    try {
      const w = G.vmW, a = VM_TURN[wtype(G.P.ch)];
      if (w && a) { const m = new THREE.Matrix4().makeRotationY(a); for (const c of w.children.slice()) c.applyMatrix4(m); }
    } catch (e) {}
  };
}
