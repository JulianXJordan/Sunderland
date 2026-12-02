// ---------- anatomy pass: a real neck and trapezius under every head, a proper bull head for minotaurs,
// and no more seeing through people when the camera pushes into them ----------
let NECK_GEO = null;
function neckGeo() {
  if (NECK_GEO) return NECK_GEO;
  // a lathe profile: wide sloping trapezius at the base, narrowing into the neck, slight flare under the jaw
  const P = [[0.0, 0.0], [0.3, 0.0], [0.28, 0.05], [0.21, 0.11], [0.155, 0.17], [0.135, 0.25], [0.135, 0.33], [0.15, 0.38], [0.0, 0.385]].map((p) => new THREE.Vector2(p[0], p[1]));
  let g = new THREE.LatheGeometry(P, 12);
  if (g.index && g.toNonIndexed) g = g.toNonIndexed();
  // flatten front-to-back (shoulders are wider than deep) and lean the neck a touch forward
  const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), k = Math.min(1, y / 0.12); a.setX(i, a.getX(i) * (1.2 - 0.2 * k)); a.setZ(i, a.getZ(i) * (0.75 + 0.25 * k) - y * 0.1); }
  g.computeVertexNormals(); NECK_GEO = g; return g;
}
function bullHead(H, fur, eye, big) {
  const b = big || 1, lite = shade(fur, 1.3), dark = shade(fur, 0.6), nose = '#2a1e1a';
  H.add('fur', GEO.fhead, 0, 0.06, 0.04, 0.56 * b, 0.54 * b, 0.6 * b, fur);
  // long heavy muzzle with a broad, wet nose and flared nostrils
  H.add('fur', GEO.snout, 0, -0.08, -0.38, 0.4, 0.32, 0.5, fur).add('fur', GEO.snout, 0, -0.2, -0.36, 0.36, 0.16, 0.44, lite);
  H.add('skin', GEO.fsph, 0, -0.1, -0.64, 0.24, 0.17, 0.12, nose);
  for (const s of [-1, 1]) {
    H.add('metal', GEO.fsph, s * 0.07, -0.1, -0.71, 0.05, 0.06, 0.03, '#0e0a08');
    // sideways ears, brow ridge, eyes set to the sides
    H.add('fur', GEO.cone4, s * 0.36, 0.1, 0.06, 0.12, 0.3, 0.06, fur, 0.2, 0, -s * 1.5).add('skin', GEO.cone4, s * 0.35, 0.1, 0.04, 0.07, 0.2, 0.02, '#8a5a50', 0.2, 0, -s * 1.5);
    H.add('fur', GEO.box, s * 0.15, 0.16, -0.25, 0.2, 0.07, 0.1, dark, 0, 0, s * 0.2);
    for (let i = 0; i < 3; i++) tuft(H, 'fur', s * 0.24, -0.1 - i * 0.07, 0.0 + i * 0.03, s > 0 ? 0.3 : Math.PI - 0.3, -0.4 - i * 0.12, 0.1, 0.24, 0.05, i % 2 ? lite : dark);
  }
  // shaggy forelock between the horns
  for (let i = -2; i <= 2; i++) tuft(H, 'fur', i * 0.06, 0.32, -0.12, -Math.PI / 2, -0.9, 0.09, 0.22, 0.04, i % 2 ? dark : fur);
  const ec = eye || '#2a1a10';
  return [-1, 1].map((s) => mkMesh(GEO.fsph, ec, 0.07, 0.05, 0.04, s * 0.17, 0.08, -0.22, null, eye ? ec : null));
}
// minotaurs wear the bull's head on a man's body
RACE_LOOK.minotaur = 'beast';
if (RFEAT.minotaur) { delete RFEAT.minotaur.muzzle; delete RFEAT.minotaur.ring; }
{
  const bc = beastIsCat;
  let BULL = 0;
  const wh = wolfHead, ch = catHead;
  wolfHead = function (H, fur, eye, big) { return BULL ? bullHead(H, fur, eye, big) : wh(H, fur, eye, big); };
  catHead = function (H, fur, eye, big) { return BULL ? bullHead(H, fur, eye, big) : ch(H, fur, eye, big); };
  const bh = buildHumanoid;
  buildHumanoid = function (o) {
    BULL = o && o.rid === 'minotaur' ? 1 : 0;
    let m;
    try { m = bh(o); } finally { BULL = 0; }
    try { addNeck(m, o); } catch (e) {}
    try { HUMS.push(m); } catch (e) {}
    return m;
  };
  void bc;
}
function addNeck(m, o) {
  const head = m && m.parts && m.parts.head, ug = head && head.parent; if (!ug || m._neck) return;
  const look = o.look || RACE_LOOK[o.rid] || 'human';
  const col = look === 'undead' ? '#cfc6ae' : look === 'crystal' ? shade(o.skin || '#a8e0f0', 0.9) : o.skin || '#c89a78';
  const big = look === 'goblin' || look === 'gnome' ? 1.15 : 1, w = look === 'undead' ? 0.55 : look === 'giant' || look === 'orc' || look === 'beast' ? 1.18 : look === 'elf' || look === 'fey' ? 0.9 : 1;
  head.position.y += 0.09; const nk = mkMesh(neckGeo(), col, w, 1, w, 0, head.position.y - 0.47 * big, 0.02, null);
  nk.userData.neck = true; ug.add(nk); m._neck = nk;
  // hair caps, hoods and helmets are open shells whose inner faces were culled, so from behind you could see into the skull
  head.traverse((c) => { if (c.material && !c.userData.face) { const ms = Array.isArray(c.material) ? c.material : [c.material]; for (const mt of ms) if (mt.side !== THREE.DoubleSide) { mt.side = THREE.DoubleSide; mt.needsUpdate = true; } } });
  // armour and clothes above the collar: a gorget for plate, a mail collar, or a scarf of the tunic's colour
  const GR = o.gear || {}, t = GR.torso ? GR.torso.t : -1;
  if (t >= 2) { const c = mkMesh(GEO.cyl8, t === 3 ? '#a8acb0' : '#8a8e92', 0.36 * w, 0.16, 0.32 * w, 0, head.position.y - 0.33 * big, 0.02, null); c.userData.neck = true; ug.add(c); }
}
// ----- nobody walks through anyone, and the camera never sits inside a head -----
const HUMS = [];
{
  const cw = collideWorld;
  collideWorld = function (pos, r) {
    cw.apply(this, arguments);
    if (!G.P || pos !== G.P.pos || G.sail || G.inArena) return;
    try {
      for (const [k, b] of TOWNS) for (const n of b.npcs) {
        if (n.gone || !n.mesh || !n.mesh.g || !n.mesh.g.visible) continue;
        const p = n.mesh.g.position, dx = pos.x - p.x, dz = pos.z - p.z, d = Math.hypot(dx, dz), lim = 0.55 + (r || 0.3);
        if (d < lim && d > 1e-4) { pos.x = p.x + (dx / d) * lim; pos.z = p.z + (dz / d) * lim; }
      }
    } catch (e) {}
  };
  const rm = renderMain;
  let hidden = [];
  renderMain = function () {
    for (const g of hidden) g.visible = true; hidden = [];
    try {
      const c = G.camera.position;
      for (let i = HUMS.length - 1; i >= 0; i--) {
        const m = HUMS[i], g = m.g;
        if (!g.parent) { m._orph = (m._orph || 0) + 1; if (m._orph > 600) HUMS.splice(i, 1); continue; } m._orph = 0;
        if (!g.visible || !m.parts.head) continue;
        const e = g.matrixWorld.elements, dx = c.x - e[12], dz = c.z - e[14];
        if (dx * dx + dz * dz > 2.5) continue;
        const hp = new THREE.Vector3(); m.parts.head.getWorldPosition(hp);
        if (hp.distanceTo(c) < 0.75) { g.visible = false; hidden.push(g); }
      }
    } catch (e) {}
    return rm.apply(this, arguments);
  };
}
