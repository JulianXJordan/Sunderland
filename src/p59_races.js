// ---------- race silhouettes: wolf-headed beastkin and skeletal revenants ----------
function raceGeos() {
  // snout: lofted along y, then turned so it points forward (-z) with a flatter top
  const T = loftTris([{ y: -0.5, w: 0.5, d: 0.5 }, { y: -0.05, w: 0.42, d: 0.4 }, { y: 0.3, w: 0.3, d: 0.28 }, { y: 0.5, w: 0.2, d: 0.16 }], 8, 0.8);
  for (let i = 0; i < T.length; i += 3) { const y = T[i + 1], z = T[i + 2]; T[i + 1] = z; T[i + 2] = -y; }
  GEO.snout = flatGeo(T);
  // bushy tail: thick in the middle, a point at the tip (tip toward -y)
  GEO.tail = loftGeo([{ y: 0.5, w: 0.28, d: 0.28 }, { y: 0.25, w: 0.48, d: 0.46 }, { y: -0.1, w: 0.5, d: 0.5 }, { y: -0.35, w: 0.34, d: 0.34 }, { y: -0.5, w: 0.04, d: 0.04 }], 9, 1);
}
{ const ig = initGeo; initGeo = function () { ig(); try { raceGeos(); } catch (e) { GEO.snout = GEO.cone4; GEO.tail = GEO.cone; } }; }
// a tuft pointing outward from the centre at angle a, tilted up by t
function tuft(P, slot, x, y, z, a, t, sx, sy, sz, col) { P.add(slot, GEO.cone3, x, y, z, sx, sy, sz, col, 0, -a, -(Math.PI / 2 - t)); }
function wolfHead(H, fur, eye, big) {
  const lite = shade(fur, 1.45), dark = shade(fur, 0.62), b = big || 1;
  H.add('fur', GEO.fhead, 0, 0.05, 0.04, 0.5 * b, 0.5 * b, 0.56 * b, fur);
  H.add('fur', GEO.snout, 0, -0.07, -0.37, 0.3, 0.23, 0.44, fur).add('fur', GEO.snout, 0, -0.15, -0.34, 0.27, 0.12, 0.4, lite);
  H.add('fur', GEO.snout, 0, -0.22, -0.3, 0.22, 0.08, 0.32, lite, 0.14, 0, 0);
  H.add('metal', GEO.fsph, 0, -0.03, -0.585, 0.11, 0.08, 0.08, '#141010');
  for (const s of [-1, 1]) {
    H.add('metal', GEO.cone3, s * 0.075, -0.18, -0.47, 0.03, 0.08, 0.03, '#f2ecdc', Math.PI, 0, 0);
    H.add('fur', GEO.cone4, s * 0.16, 0.37, 0.08, 0.17, 0.4, 0.07, fur, 0.12, 0, -s * 0.24).add('skin', GEO.cone4, s * 0.155, 0.35, 0.045, 0.1, 0.27, 0.02, '#7a4a44', 0.12, 0, -s * 0.24);
    H.add('fur', GEO.box, s * 0.1, 0.13, -0.235, 0.16, 0.05, 0.08, dark, 0, 0, s * 0.28);
    for (let i = 0; i < 3; i++) tuft(H, 'fur', s * 0.23, -0.04 - i * 0.08, 0.04 + i * 0.03, s > 0 ? 0.35 : Math.PI - 0.35, -0.35 - i * 0.15, 0.09, 0.26, 0.05, i % 2 ? lite : fur);
  }
  const ec = eye || '#ffb030';
  return [-1, 1].map((s) => mkMesh(GEO.fsph, ec, 0.085, 0.05, 0.04, s * 0.105, 0.06, -0.255, null, ec));
}
function skullHead(H, eye, big) {
  const bone = '#d9d1b9', hole = '#141012', b = big || 1;
  H.add('skin', GEO.fhead, 0, 0.07, 0.03, 0.5 * b, 0.5 * b, 0.54 * b, bone);
  H.add('skin', GEO.snout, 0, -0.12, -0.15, 0.3, 0.2, 0.22, bone).add('skin', GEO.box, 0, 0.11, -0.235, 0.36, 0.05, 0.06, bone);
  H.add('metal', GEO.cone3, 0, -0.07, -0.262, 0.07, 0.09, 0.03, hole, Math.PI, 0, 0);
  for (const s of [-1, 1]) {
    H.add('metal', GEO.fsph, s * 0.1, 0.03, -0.228, 0.13, 0.11, 0.07, hole).add('skin', GEO.box, s * 0.16, -0.06, -0.18, 0.08, 0.05, 0.12, bone);
    H.add('skin', GEO.box, s * 0.13, -0.24, -0.05, 0.04, 0.17, 0.07, bone, 0.2, 0, 0);
  }
  for (let i = 0; i < 7; i++) H.add('metal', GEO.box, -0.075 + i * 0.025, -0.205, -0.245, 0.018, 0.04, 0.012, '#f2ecdc');
  H.add('skin', GEO.box, 0, -0.29, -0.14, 0.26, 0.06, 0.22, bone, 0.28, 0, 0);
  for (let i = 0; i < 6; i++) H.add('metal', GEO.box, -0.062 + i * 0.025, -0.255, -0.235, 0.018, 0.035, 0.012, '#f2ecdc', 0.28, 0, 0);
  const ec = eye || '#7affc8';
  return [-1, 1].map((s) => mkMesh(GEO.fsph, ec, 0.055, 0.055, 0.03, s * 0.1, 0.03, -0.258, null, ec));
}
function beastBody(T, fur, br) {
  const lite = shade(fur, 1.3), dark = shade(fur, 0.75);
  // a thick ruff round the neck and shoulders
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = 0.27 * br; tuft(T, 'fur', Math.cos(a) * r, 1.66 + (i % 2) * 0.04, Math.sin(a) * r * 0.85, a, 0.5, 0.11, 0.24, 0.06, i % 2 ? lite : fur); }
}
function revenantRags(T, cloth, br) {
  // torn strips of cloth hanging from the belt, ragged ends
  const rng = new RNG(cloth + br);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + rng.range(-0.1, 0.1), r = 0.31 * br, L = rng.range(0.32, 0.62), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85, c = shade(cloth, i % 2 ? 0.55 : 0.75);
    T.add('cloth', GEO.box, x, 0.74 - L / 2, z, 0.13, L, 0.02, c, Math.sin(a) * 0.12, -a + Math.PI / 2, -Math.cos(a) * 0.12);
    T.add('cloth', GEO.cone3, x * 1.05, 0.74 - L - 0.05, z * 1.05, 0.11, 0.12, 0.02, c, Math.PI, -a + Math.PI / 2, 0);
  }
  // a few loose bone plates of the ribcage showing through the rags
  T.add('metal', GEO.box, 0, 1.2, -0.21 * br, 0.05, 0.42, 0.04, '#d9d1b9');
}
function bonyForearm(L, aw, side) {
  const bone = '#d9d1b9', knot = '#c8bfa4';
  L.add('skin', GEO.cyl8, -0.028, -0.2, 0, 0.042, 0.36, 0.042, bone).add('skin', GEO.cyl8, 0.03, -0.2, 0.01, 0.036, 0.36, 0.036, bone);
  L.add('skin', GEO.fsph, 0, -0.38, 0, aw * 0.8, aw * 0.45, aw * 0.6, knot).add('skin', GEO.box, 0, -0.42, -0.005, aw * 0.85, 0.07, aw * 0.36, bone);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.028; L.add('skin', GEO.cyl8, x, -0.5, -0.02, 0.018, 0.12, 0.018, bone, -0.35, 0, 0).add('skin', GEO.cyl8, x, -0.57, -0.06, 0.016, 0.08, 0.016, bone, -0.9, 0, 0); }
  L.add('skin', GEO.cyl8, -side * 0.065, -0.44, -0.04, 0.018, 0.12, 0.018, bone, -0.4, 0, side * 0.6);
}
function pawFoot(P, fur) {
  const lite = shade(fur, 1.25);
  P.add('fur', GEO.boot, 0, -0.79, -0.08, 0.3, 0.2, 0.44, fur).add('fur', GEO.limb, 0, -0.66, 0.01, 0.27, 0.16, 0.27, fur);
  for (let i = 0; i < 5; i++) { const a = Math.PI * 0.25 + (i / 4) * Math.PI * 0.5; tuft(P, 'fur', Math.cos(a) * 0.12, -0.6, Math.sin(a) * 0.12 * 0 + 0.08, a, -0.5, 0.07, 0.18, 0.04, i % 2 ? lite : fur); }
  for (const x of [-0.08, 0, 0.08]) P.add('metal', GEO.cone4, x, -0.84, -0.34, 0.05, 0.12, 0.05, '#2a2420', -Math.PI / 2 - 0.3, 0, 0);
}
// revenants mostly go hooded
{
  const bh = buildHumanoid;
  buildHumanoid = function (o) {
    if (o && (o.look || RACE_LOOK[o.rid]) === 'undead' && !o.armor && o.hood === undefined) o = Object.assign({}, o, { hood: (hashStr(String(o.name || o.cloth)) % 3) !== 0 });
    return bh(o);
  };
}
