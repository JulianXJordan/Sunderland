// ---------- the peoples of the Sunderlands, after the race sheet: horns, tusks, snouts, fins, wings, stone and crystal ----------
RACE_LOOK.undine = 'undine';
// a tapered rod from point a to point b (local space), radius r
function segAdd(P, slot, a, b, r, col, geo) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-3, ux = dx / L, uy = dy / L, uz = dz / L;
  const tz = Math.asin(clamp(-ux, -1, 1)), tx = Math.atan2(uz, uy);
  P.add(slot, geo || GEO.cyl8, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r * 2, L + r * 0.6, r * 2, col, tx, 0, tz);
}
function curveAdd(P, slot, pts, r0, r1, col) { for (let i = 0; i + 1 < pts.length; i++) segAdd(P, slot, pts[i], pts[i + 1], lerp(r0, r1, i / Math.max(1, pts.length - 2)), col, GEO.limb); }
// ----- heads that replace the human one -----
function dragonHead(H, scale, eye, big) {
  const belly = shade(scale, 1.35), dark = shade(scale, 0.6), horn = '#e6d8b8';
  H.add('skin', GEO.fhead, 0, 0.06, 0.06, 0.46, 0.46, 0.56, scale);
  H.add('skin', GEO.snout, 0, -0.04, -0.42, 0.3, 0.22, 0.58, scale).add('skin', GEO.snout, 0, -0.17, -0.35, 0.25, 0.1, 0.48, belly, 0.1, 0, 0);
  for (let i = 0; i < 4; i++) H.add('skin', GEO.cone3, 0, 0.07 - i * 0.012, -0.2 - i * 0.12, 0.05, 0.08, 0.06, dark, -0.3, 0, 0);
  for (const s of [-1, 1]) {
    H.add('metal', GEO.fsph, s * 0.055, -0.02, -0.69, 0.04, 0.03, 0.03, '#141010');
    H.add('skin', GEO.box, s * 0.11, 0.12, -0.2, 0.16, 0.06, 0.13, dark, 0, 0, s * 0.3);
    for (let i = 0; i < 4; i++) H.add('metal', GEO.cone3, s * (0.085 - i * 0.004), -0.13, -0.58 + i * 0.07, 0.025, 0.06, 0.025, '#f2ecdc', Math.PI, 0, 0);
    curveAdd(H, 'metal', [[s * 0.13, 0.2, 0.12], [s * 0.18, 0.3, 0.32], [s * 0.2, 0.36, 0.52], [s * 0.19, 0.44, 0.68]], 0.055, 0.02, horn);
    curveAdd(H, 'metal', [[s * 0.2, 0.02, 0.14], [s * 0.27, 0.04, 0.3], [s * 0.3, 0.1, 0.44]], 0.035, 0.015, horn);
    H.add('skin', GEO.cone3, s * 0.24, -0.08, 0.06, 0.14, 0.26, 0.04, dark, -1.9, s * 0.3, 0);
  }
  for (let i = 0; i < 3; i++) H.add('skin', GEO.cone3, 0, 0.28 - i * 0.1, 0.18 + i * 0.1, 0.06, 0.18, 0.08, dark, -1.6, 0, 0);
  const ec = eye || '#ffcf3a';
  return [-1, 1].map((s) => mkMesh(GEO.fsph, ec, 0.07, 0.045, 0.04, s * 0.13, 0.05, -0.24, null, ec));
}
function catHead(H, fur, eye, big) {
  const lite = shade(fur, 1.4), dark = shade(fur, 0.6);
  H.add('fur', GEO.fhead, 0, 0.04, 0.03, 0.54, 0.5, 0.54, fur);
  H.add('fur', GEO.snout, 0, -0.1, -0.3, 0.3, 0.2, 0.2, fur).add('fur', GEO.snout, 0, -0.18, -0.27, 0.24, 0.1, 0.18, lite);
  H.add('metal', GEO.fsph, 0, -0.05, -0.4, 0.08, 0.05, 0.05, '#3a2224');
  for (const s of [-1, 1]) {
    H.add('fur', GEO.cone4, s * 0.17, 0.31, 0.04, 0.2, 0.26, 0.07, fur, 0.1, 0, -s * 0.35).add('skin', GEO.cone4, s * 0.165, 0.3, 0.012, 0.12, 0.17, 0.02, '#a86a6a', 0.1, 0, -s * 0.35);
    H.add('fur', GEO.fsph, s * 0.09, -0.08, -0.36, 0.12, 0.09, 0.08, lite);
    for (let i = 0; i < 3; i++) H.add('metal', GEO.cyl8, s * 0.2, -0.07 + i * 0.025, -0.36, 0.006, 0.22, 0.006, '#efe8d8', 0, 0, s * (1.45 + i * 0.1));
    H.add('fur', GEO.box, s * 0.1, 0.12, -0.235, 0.15, 0.04, 0.07, dark, 0, 0, s * 0.2);
    for (let i = 0; i < 2; i++) tuft(H, 'fur', s * 0.25, -0.08 - i * 0.08, 0.02, s > 0 ? 0.2 : Math.PI - 0.2, -0.5, 0.08, 0.2, 0.04, lite);
  }
  const ec = eye || '#9aff6a';
  return [-1, 1].map((s) => mkMesh(GEO.fsph, ec, 0.08, 0.05, 0.04, s * 0.105, 0.05, -0.255, null, ec));
}
function crystalHead(H, skin, eye) {
  const c1 = shade(skin, 1.15), c2 = shade(skin, 0.8);
  H.add('metal', GEO.ico, 0, 0.02, 0, 0.5, 0.62, 0.52, c1).add('metal', GEO.ico, 0, -0.16, -0.06, 0.36, 0.3, 0.36, c2, 0.4, 0.3, 0);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI - Math.PI / 2; H.add('metal', GEO.cone4, Math.sin(a) * 0.18, 0.32 + Math.cos(a) * 0.08, 0.06 + Math.cos(a) * 0.06, 0.1, 0.4 + (i % 3) * 0.16, 0.1, i % 2 ? c1 : '#f0e8ff', -0.3, 0.2 * i, Math.sin(a) * -0.7); }
  const ec = eye || '#ff7aff';
  return [-1, 1].map((s) => mkMesh(GEO.fsph, ec, 0.09, 0.04, 0.04, s * 0.11, 0.05, -0.255, null, ec));
}
// ----- features added onto the ordinary head -----
function raceHeadExtras(H, look, o, skin, hair, big, hooded, helm) {
  const rid = o.rid || '', skinD = shade(skin, 0.72);
  if (look === 'orc') {
    for (const s of [-1, 1]) { H.add('metal', GEO.cone, s * 0.11, -0.16, -0.25, 0.075, 0.24, 0.075, '#ece2c4', -0.15, 0, -s * 0.15); H.add('skin', GEO.cone, s * 0.29, 0.04, 0.03, 0.1, 0.26, 0.06, skin, 0, 0, -s * 1.3); }
    H.add('skin', GEO.box, 0, 0.11, -0.255, 0.42, 0.07, 0.08, skinD, 0.2, 0, 0).add('skin', GEO.fsph2, 0, -0.22, -0.08, 0.46, 0.26, 0.42, skin);
    if (!hooded && !helm) for (let i = 0; i < 6; i++) H.add('fur', GEO.box, 0, 0.3 - Math.abs(i - 1.5) * 0.02, -0.15 + i * 0.08, 0.07, 0.14 + (i < 3 ? 0.05 : 0), 0.08, hair, 0.3 - i * 0.12, 0, 0);
  }
  if (look === 'goblin') H.add('skin', GEO.cone, 0, -0.03, -0.33, 0.07, 0.2, 0.07, skin, -Math.PI / 2 + 0.25, 0, 0).add('skin', GEO.box, 0, 0.1, -0.27, 0.38, 0.05, 0.06, skinD, 0.25, 0, 0);
  if (look === 'gnome') {
    H.add('skin', GEO.fsph2, 0, -0.06, -0.3, 0.14, 0.13, 0.13, shade(skin, 1.05));
    if (!helm) { H.add('leather', GEO.band, 0, 0.17, 0, 0.6 * big, 0.06, 0.6 * big, '#4a3426'); for (const s of [-1, 1]) H.add('metal', GEO.cyl8, s * 0.11, 0.2, -0.3, 0.15, 0.08, 0.15, '#c9a24a', Math.PI / 2 - 0.3, 0, 0).add('metal', GEO.cyl8, s * 0.11, 0.2, -0.335, 0.11, 0.02, 0.11, '#9ad8e8', Math.PI / 2 - 0.3, 0, 0); }
  }
  if (look === 'halfling' && !hooded && !helm) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; H.add('fur', GEO.fsph, Math.cos(a) * 0.24, 0.22 + (i % 3) * 0.04, Math.sin(a) * 0.24 + 0.04, 0.16, 0.14, 0.16, i % 2 ? hair : shade(hair, 1.2)); }
  if (look === 'tiefling') for (const s of [-1, 1]) curveAdd(H, 'metal', [[s * 0.14, 0.24, -0.04], [s * 0.21, 0.42, 0.04], [s * 0.26, 0.55, 0.2], [s * 0.25, 0.56, 0.38], [s * 0.2, 0.46, 0.5]], 0.075, 0.025, '#2a1e1e');
  if (look === 'undine') {
    const fin = shade(skin, 1.3);
    for (let i = 0; i < 5; i++) H.add('skin', GEO.cone3, 0, 0.4 - Math.abs(i - 1) * 0.03, -0.1 + i * 0.1, 0.035, 0.36 + (i === 1 ? 0.1 : 0), 0.16, fin, -0.25 + i * 0.14, 0, 0);
    for (const s of [-1, 1]) { H.add('skin', GEO.cone3, s * 0.28, 0.02, 0.08, 0.05, 0.34, 0.16, fin, -1.4, 0, s * 0.3); for (let i = 0; i < 3; i++) H.add('skin', GEO.box, s * 0.22, -0.16 - i * 0.04, -0.06, 0.012, 0.02, 0.1, skinD, 0, s * 0.3, 0); }
  }
  if (look === 'fey' && !helm) H.add('fur', GEO.fsph, -0.13, 0.76, 0.02, 0.06, 0.06, 0.06, '#ffe08a').add('fur', GEO.fsph, 0.13, 0.76, 0.02, 0.06, 0.06, 0.06, '#ffe08a');
  if (look === 'giant') { H.add('skin', GEO.box, 0, 0.1, -0.255, 0.44, 0.08, 0.1, skinD, 0.15, 0, 0); for (let i = 0; i < 3; i++) H.add('skin', GEO.box, 0.12, 0.2 - i * 0.05, -0.24 + i * 0.02, 0.012, 0.03, 0.04, '#2a2e3a', 0, 0, 0.6); }
  if (look === 'elf' && !hooded && !helm && rid === 'highelf') H.add('metal', GEO.band, 0, 0.14, 0.01, 0.56, 0.04, 0.58, '#d8c070').add('metal', GEO.ico, 0, 0.16, -0.29, 0.07, 0.09, 0.04, '#9ad8ff');
  return null;
}
// ----- tails, on the animated tail pivot -----
function raceTail(P, look, skin, rid) {
  if (look === 'beast') { const lite = shade(skin, 1.35), dark = shade(skin, 0.75), cat = beastIsCat(rid, skin);
    if (cat) { curveAdd(P, 'fur', [[0, 0, 0.02], [0, -0.2, 0.3], [0, -0.42, 0.5], [0, -0.48, 0.74], [0, -0.38, 0.95]], 0.07, 0.05, skin); P.add('fur', GEO.fsph, 0, -0.36, 1.0, 0.13, 0.13, 0.15, dark); return; }
    P.add('fur', GEO.tail, 0, -0.32, 0.26, 0.34, 0.62, 0.34, skin, -0.75, 0, 0).add('fur', GEO.tail, 0, -0.7, 0.44, 0.3, 0.5, 0.3, skin, -0.3, 0, 0).add('fur', GEO.cone, 0, -0.94, 0.5, 0.14, 0.22, 0.14, lite, Math.PI - 0.3, 0, 0);
    for (let i = 0; i < 5; i++) P.add('fur', GEO.cone3, (i % 2 ? 0.1 : -0.1), -0.24 - i * 0.13, 0.24 + i * 0.05, 0.08, 0.2, 0.05, i % 2 ? dark : lite, -1.2 + i * 0.15, 0, (i % 2 ? -0.7 : 0.7));
    return; }
  if (look === 'drake') { const dark = shade(skin, 0.6), belly = shade(skin, 1.3);
    const pts = [[0, 0, 0.05], [0, -0.22, 0.35], [0, -0.48, 0.65], [0, -0.66, 0.98], [0, -0.74, 1.3]];
    curveAdd(P, 'skin', pts, 0.15, 0.05, skin); for (let i = 1; i < pts.length; i++) P.add('skin', GEO.cone3, 0, pts[i][1] + 0.12 - i * 0.015, pts[i][2], 0.06, 0.16, 0.08, dark, -0.5 + i * 0.12, 0, 0);
    P.add('skin', GEO.cone, 0, -0.76, 1.45, 0.08, 0.26, 0.08, belly, Math.PI / 2 + 0.2, 0, 0); return; }
  if (look === 'tiefling') { curveAdd(P, 'skin', [[0, 0, 0.03], [0, -0.3, 0.25], [0, -0.55, 0.32], [0, -0.66, 0.55], [0, -0.55, 0.78]], 0.045, 0.03, shade(skin, 0.85)); P.add('metal', GEO.cone4, 0, -0.5, 0.88, 0.14, 0.2, 0.04, '#2a1e1e', Math.PI / 2 - 0.4, 0, 0); }
}
function beastIsCat(key, skin) { return (hashStr('cat|' + (key || '') + skin) % 2) === 1; }
// ----- arms, torso, wings -----
function raceArmExtras(U, L, look, skin, aw, side) {
  if (look === 'undine') for (let i = 0; i < 3; i++) L.add('skin', GEO.cone3, 0, -0.12 - i * 0.07, aw * 0.6, 0.02, 0.14, 0.1, shade(skin, 1.3), -1.3, 0, 0);
  if (look === 'giant') { U.add('skin', GEO.ico, side * 0.05, 0.08, 0, aw * 1.3, aw * 0.9, aw * 1.2, shade(skin, 0.85)); for (let i = 0; i < 3; i++) U.add('skin', GEO.box, 0, -0.1 - i * 0.07, -aw * 0.6, 0.012, 0.03, 0.03, '#2a2e3a', 0, 0, 0.5); }
  if (look === 'crystal') for (let i = 0; i < 3; i++) U.add('metal', GEO.cone4, side * (0.04 + i * 0.03), 0.12 + i * 0.03, (i - 1) * 0.06, 0.07, 0.22 + i * 0.06, 0.07, shade(skin, 1.2 - i * 0.1), (i - 1) * 0.3, 0, -side * (0.4 + i * 0.2));
}
function raceBodyExtras(T, look, skin, br, o) {
  if (look === 'crystal') { for (let i = 0; i < 5; i++) T.add('metal', GEO.cone4, (i - 2) * 0.1, 1.5 + (i % 2) * 0.1, 0.26 * br, 0.1, 0.35 + (i % 3) * 0.12, 0.1, shade(skin, 1.1), 0.5, 0.3 * i, (i - 2) * 0.15); }
}
function raceGlows(look, skin, br) { // meshes that shine on their own: a crystal heart
  if (look !== 'crystal') return [];
  const c = shade(skin, 1.4); return [mkMesh(GEO.ico, c, 0.16, 0.2, 0.08, 0, 1.43, -0.3 * br, null, c)];
}
function feyWings(ug, o) {
  const col = mix(o.glow || '#c8a0ff', '#ffffff', 0.45), out = [];
  for (const s of [-1, 1]) for (const [up, h, w, rz, oy] of [[1, 1.0, 0.8, 0.55, 0.42], [0, 0.62, 0.52, -0.6, -0.2]]) {
    const pv = pivot(s * 0.08, 1.5, 0.28); pv.userData.wing = { s, rz };
    const mt = new THREE.MeshBasicMaterial({ color: hexInt(col), transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
    const m = new THREE.Mesh(GEO.fsph2, mt); m.scale.set(w, h, 0.02); m.position.set(s * w * 0.45, oy, 0); m.rotation.z = -s * rz; pv.add(m);
    const vein = mkMesh(GEO.box, shade(col, 0.7), 0.012, h * 0.85, 0.012, s * w * 0.45, oy, 0); vein.rotation.z = -s * rz; pv.add(vein);
    pv.rotation.set(0, s * 0.3, 0); ug.add(pv); out.push(pv);
  }
  return out;
}
{
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) {
    ah(m, t, mv, dt);
    if (m.wings) for (const w of m.wings) { const d = w.userData.wing, f = Math.sin(t * (mv > 0.1 ? 14 : 3.2) + (d.rz > 1 ? 0.6 : 0)) * (mv > 0.1 ? 0.5 : 0.22); w.rotation.y = d.s * (0.3 + f); }
  };
  const bh = buildHumanoid;
  buildHumanoid = function (o) {
    const m = bh(o), look = o.look || RACE_LOOK[o.rid] || 'human';
    if (look === 'fey' && m.upper) { const ug = m.upper.children[0] || m.upper; m.wings = feyWings(ug, o); }
    if (look === 'crystal' && m.upper) { const ug = m.upper.children[0] || m.upper; for (const g of raceGlows(look, o.skin, (o.broad || 1))) ug.add(g); }
    return m;
  };
  const hr = heroOptsRC;
  heroOptsRC = function (race, cls) {
    const r = hr(race, cls), look = RACE_LOOK[race.id];
    // faces show more often; horned and crested peoples keep their hoods down
    if (r.hood && (look === 'tiefling' || look === 'drake' || look === 'crystal' || look === 'undine' || look === 'fey' || look === 'giant' || hashStr(race.id + cls.n) % 2 === 0)) r.hood = false;
    if (race.id === 'highelf' || race.id === 'darkelf' || look === 'undine' || look === 'fey') r.hs = 1;
    if (look === 'tiefling' && !r.eye) r.eye = '#ffd040';
    return r;
  };
}
