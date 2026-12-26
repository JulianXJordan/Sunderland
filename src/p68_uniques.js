// ---------- the calamities' own horrors: eight unique monsters per calamity, the eighth its Herald ----------
const PP = (kit, grp, fn) => { const P = Parts(kit); fn(P); P.into(grp); return grp; };
const GG = (grp, fn, op) => { const G = GParts(); fn(G); G.into(grp, op); return grp; };
function hideMeshes(root, keep) { const walk = (o) => { if (keep && keep.has(o)) return; if (o.isMesh) o.visible = false; for (const c of o.children || []) walk(c); }; for (const c of root.children || []) walk(c); }
function uqFade(grp, op) { grp.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = op; o.material.depthWrite = false; } }); return grp; }
const ROBE_G = () => cGeo('robeU', () => loftGeo([{ y: 0.02, w: 0.3, d: 0.24 }, { y: -0.35, w: 0.38, d: 0.32 }, { y: -0.75, w: 0.5, d: 0.44 }, { y: -1.0, w: 0.58, d: 0.5 }], 12, 0.9));

// a slender figure on the skeleton rig, fully sculpted by its options
function rigMan(fam, mul, o) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), W = o.w || 1, c = { skin: o.skin || '#b8a898', cloth: o.cloth || fam.col, acc: fam.acc, dark: shade(o.cloth || fam.col, 0.55), metal: o.metal || '#7a7470' };
  const hip = pivot(0, 1.0, 0); body.add(hip); const spine = pivot(0, 0.08, 0); hip.add(spine);
  const head = pivot(0, 1.12, 0); spine.add(head); const jaw = pivot(0, -0.08, -0.06); head.add(jaw);
  PP(kit, hip, (P) => { if (o.hips) o.hips(P, c); else P.add('skin', GEO.fsph, 0, 0, 0, 0.44 * W, 0.24, 0.3 * W, o.legC || c.skin); });
  PP(kit, spine, (P) => { if (o.torso) o.torso(P, c, W); else { P.add('skin', GEO.chest, 0, 0.66, 0, 0.72 * W, 0.56, 0.44 * W, c.skin).add('skin', GEO.abdomen, 0, 0.26, 0, 0.56 * W, 0.42, 0.36 * W, c.skin).add('skin', GEO.limb, 0, 1.0, 0, 0.14, 0.2, 0.14, c.skin); } });
  PP(kit, head, (P) => { if (o.head) o.head(P, c, head, jaw); else P.add('skin', GEO.fhead, 0, 0.1, 0, 0.34, 0.4, 0.38, c.skin); });
  if (!o.head && !o.noEyes) for (const s of [-1, 1]) head.add(mkMesh(GEO.sph, fam.acc, 0.045, 0.04, 0.03, s * 0.07, 0.12, -0.17, null, fam.acc));
  const arm = (s) => {
    const a = pivot(s * 0.34 * W, 0.88, 0); spine.add(a); PP(kit, a, (P) => { if (o.arm) o.arm(P, c, s); else P.add('skin', GEO.deltoid || GEO.fsph, 0, -0.02, 0, 0.2, 0.2, 0.2, c.skin).add('skin', GEO.limb, 0, -0.22, 0, 0.13, 0.46, 0.13, c.skin); });
    const e = pivot(0, -0.45, 0); a.add(e); PP(kit, e, (P) => { if (o.fore) o.fore(P, c, s); else P.add('skin', GEO.limb, 0, -0.2, 0, 0.11, 0.42, 0.11, c.skin).add('skin', GEO.hand, 0, -0.46, 0, 0.12, 0.16, 0.09, c.skin); });
    return [a, e];
  };
  const [aL, eL] = arm(-1), [aR, eR] = arm(1);
  const leg = (s) => {
    const l = pivot(s * 0.14 * W, -0.05, 0); hip.add(l); PP(kit, l, (P) => { if (o.leg) o.leg(P, c, s); else P.add('skin', GEO.thigh, 0, -0.22, 0, 0.2 * W, 0.48, 0.2 * W, o.legC || c.skin); });
    const k = pivot(0, -0.46, 0); l.add(k); PP(kit, k, (P) => { if (o.shin) o.shin(P, c, s); else P.add('skin', GEO.calf, 0, -0.2, 0, 0.16 * W, 0.42, 0.17 * W, o.legC || c.skin).add('skin', GEO.boot, 0, -0.44, -0.05, 0.18 * W, 0.1, 0.3, o.footC || shade(o.legC || c.skin, 0.8)); });
    if (o.robe) l.visible = false;
    return l;
  };
  const legs = [leg(-1), leg(1)];
  if (o.robe) PP(kit, hip, (P) => P.add('cloth', ROBE_G(), 0, 0.15, 0, 1.0 * W * (o.robeW || 1), 1.05, 1.0 * W * (o.robeW || 1), o.robeC || c.cloth));
  const m = Object.assign({ g, body, bs: sc, parts: { head, jaw, spine, aL, aR, eL, eR, legs, hip }, mats, sc, h: 2.3 * sc * (o.hk || 1), shape: 'skeleton', fam, kit }, CDEF);
  if (o.weapon) PP(kit, eR, (P) => o.weapon(P, c, eR, m));
  if (o.offhand) PP(kit, eL, (P) => o.offhand(P, c, eL, m));
  if (o.extra) o.extra(m, kit, c);
  return m;
}
// a floating thing on the wisp rig
function ghostU(fam, mul, fill) {
  const { sc, mats, kit, g, body } = cBase(fam, mul), bob = pivot(0, 1.4, 0); body.add(bob);
  const ring = new THREE.Group(), orbit = new THREE.Group(), tails = new THREE.Group(); bob.add(ring, orbit, tails);
  const m = Object.assign({ g, body, bs: sc, parts: { orbit, ring, tails }, bob, mats, sc, h: 2.6 * sc, shape: 'wisp', fam, kit }, CDEF);
  fill(m, kit, bob, ring, orbit, tails); return m;
}
// a robed spectre: hooded or hair-veiled, arms reaching, the robe trailing to nothing
function spectre(kit, par, col, op, o) {
  const g = new THREE.Group(); par.add(g);
  PP(kit, g, (P) => {
    P.add('cloth', ROBE_G(), 0, 0.3, 0, 0.75, 1.6, 0.7, col).add('cloth', GEO.chest, 0, 0.5, 0, 0.52, 0.46, 0.34, col);
    if (o.hood) P.add('cloth', GEO.fsph2, 0, 0.98, 0.02, 0.44, 0.52, 0.46, shade(col, 0.8)).add('skin', GEO.fsph, 0, 0.92, -0.12, 0.28, 0.34, 0.12, '#0a0606');
    else P.add('skin', GEO.fhead, 0, 0.92, 0, 0.28, 0.34, 0.3, o.face || '#dfe8ea');
    if (o.scream) P.add('skin', GEO.fsph, 0, 0.84, -0.14, 0.08, 0.13, 0.04, '#140808').add('skin', GEO.fsph, -0.06, 0.96, -0.14, 0.06, 0.04, 0.03, '#140808').add('skin', GEO.fsph, 0.06, 0.96, -0.14, 0.06, 0.04, 0.03, '#140808');
    for (const s of [-1, 1]) { curveAdd(P, 'cloth', [[s * 0.22, 0.7, 0], [s * 0.42, 0.5, -0.2], [s * 0.55, 0.42, -0.42]], 0.09, 0.05, col); talons(P, [s * 0.56, 0.42, -0.46], 4, 0.14, 0.3, o.hand || '#cfd8da', -0.3); }
    if (o.hair) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; curveAdd(P, 'fur', [[Math.cos(a) * 0.12, 1.05, Math.sin(a) * 0.12 + 0.04], [Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.3 + 0.3], [Math.cos(a) * 0.6 + Math.sin(i) * 0.2, 0.2 - (i % 3) * 0.2, Math.sin(a) * 0.4 + 0.6]], 0.03, 0.01, o.hair); }
  });
  if (op < 1) uqFade(g, op);
  if (o.eyes) for (const s of [-1, 1]) g.add(mkMesh(GEO.sph, o.eyes, 0.04, 0.035, 0.03, s * 0.07, 0.95, -0.17, null, o.eyes));
  return g;
}
// build a stock creature (no calamity trimmings) to reshape
function shapeU(fam, mul, rng, shape, flags, deco) {
  const f2 = Object.assign({}, fam, { uq: null, shape, _noDress: true, _deco: null }, flags || {});
  const m = buildMonster(f2, mul, rng); m.fam = fam; m.kit = newKit(m.mats); if (deco) deco(m, m.kit); return m;
}
function humanU(fam, mul, rng, hopt, deco) { return shapeU(fam, mul, rng, 'humanoid', { _hopt: hopt }, (m, kit) => { const ug = m.upper && m.upper.children[0]; if (deco) deco(m, kit, ug, m.parts.head); }); }
const bars = (P, slot, pts, r, col) => { for (let i = 0; i + 1 < pts.length; i++) segAdd(P, slot, pts[i], pts[i + 1], r, col); };
function crownOf(P, y, r, n, col, h, gem) { P.add('metal', GEO.cyl8, 0, y, 0, r * 2.1, 0.07, r * 2.1, col); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; P.add('metal', GEO.cone4, Math.cos(a) * r, y + h / 2, Math.sin(a) * r, 0.07, h * (i % 2 ? 0.7 : 1), 0.07, col); } if (gem) P.add('metal', GEO.fsph, 0, y + 0.02, -r * 1.02, 0.08, 0.1, 0.05, gem); }
function barnacles(P, pts, k) { for (const p of pts) for (let i = 0; i < 3; i++) P.add('metal', GEO.cyl8, p[0] + (i - 1) * 0.05 * k, p[1] + ((i * 7) % 3 - 1) * 0.04 * k, p[2] - 0.02, 0.07 * k, 0.05 * k, 0.07 * k, i % 2 ? '#cfc8b4' : '#a8a08a', Math.PI / 2, 0, 0); }
const sword = (P, L, col, glow) => { P.add('metal', cGeo('usw' + L, () => prismGeo(bladeOutline({ y0: 0.1, L, w0: 0.07, w1: 0.06, tip: 0.18 }), 0.03)), 0, -0.46, -0.04, 1, 1, 1, col || '#8a8478', -Math.PI / 2, 0, 0).add('metal', GEO.box, 0, -0.46, -0.12, 0.42, 0.06, 0.07, '#4a3a2a').add('leather', GEO.cyl8, 0, -0.46, 0.08, 0.06, 0.3, 0.06, '#2a1a12', Math.PI / 2, 0, 0); };
const heartGlow = (grp, x, y, z, r, col) => { GG(grp, (G) => G.add(GEO.ico, x, y, z, r, r * 1.2, r, col)); grp.add(ghost(GEO.sph2, col, 0.3, r * 3, r * 3.4, r * 3, x, y, z, true)); };

const UQ = {
  // ================= THE HOLLOW OATH =================
  oathbreaker: { cal: 'hollow', name: "Oathbreaker's Remnant", shape: 'skeleton', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'skeleton', { _wv: 0 }, (m, kit) => {
    PP(kit, m.parts.spine, (P) => { P.add('cloth', GEO.box, 0, 0.45, -0.2, 0.42, 0.9, 0.03, '#4a5a68').add('cloth', GEO.box, 0, 0.45, 0.17, 0.42, 0.9, 0.03, '#3a4856').add('metal', GEO.box, 0, 0.6, -0.22, 0.12, 0.16, 0.01, '#c9a24a'); for (let i = 0; i < 4; i++) P.add('cloth', GEO.cone4, -0.15 + i * 0.1, -0.02, -0.2, 0.06, 0.16, 0.02, '#4a5a68', Math.PI, 0, 0); });
    GG(m.parts.head, (G) => { for (const s of [-1, 1]) G.add(GEO.cone, s * 0.075, 0.22, -0.16, 0.07, 0.24, 0.07, f.acc); }, 0.8);
  }) },
  perjurer: { cal: 'hollow', name: "Perjurer's Wraith", shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit, tails) => { spectre(kit, bob, '#a8c8c8', 0.55, { hair: '#c8e0e0', scream: true, face: '#e8f0f0' }).position.y = -0.6; for (let i = 0; i < 4; i++) { const t = ghost(GEO.cone, '#9ad8d0', 0.25, 0.4, 1.5, 0.4, Math.cos(i * 1.6) * 0.2, -1.6, Math.sin(i * 1.6) * 0.2 + 0.3, true); t.rotation.x = Math.PI; tails.add(t); } }) },
  bloodward: { cal: 'hollow', name: 'Blood-Bound Warden', shape: 'humanoid', abil: 'charger', b: (f, mu, r) => humanU(f, mu, r, { outfit: 'plate', weapon: 'spear', wvar: ['Halberd', 1, null, 1], look: 'human', armor: true, shield: false, cape: null, horns: null, hood: false, crest: '#8a1a1a', tabard: null }, (m, kit, ug) => {
    if (ug) { PP(kit, ug, (P) => { P.add('metal', GEO.box, 0, 1.42, -0.3, 0.16, 0.14, 0.06, '#5a4a3a').add('metal', GEO.cyl8, 0, 1.52, -0.3, 0.1, 0.1, 0.02, '#5a4a3a', Math.PI / 2, 0, 0); for (let i = 0; i < 6; i++) segAdd(P, 'metal', [-0.3 + i * 0.12, 1.3 + (i % 2) * 0.1, -0.27], [-0.24 + i * 0.12, 1.34 + (i % 2) * 0.1, -0.27], 0.02, '#4a4a4e', GEO.cyl8); }); GG(ug, (G) => { for (let i = 0; i < 5; i++) G.add(GEO.box, -0.25 + i * 0.12, 1.15, -0.26, 0.015, 0.36, 0.01, '#ff2a2a', 0, 0, 0.3); }); }
  }) },
  sealchimera: { cal: 'hollow', name: 'Seal-Breaker Chimera', shape: 'beast', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'stag', col: '#7a6a52' }, (m, kit) => {
    const extra = (s, kind) => { const n = pivot(s * 0.38, 1.25, -1.05); m.body.add(n); PP(kit, n, (P) => { segAdd(P, 'hide', [0, 0, 0.3], [s * 0.15, 0.25, -0.1], 0.18, '#6a5a44'); if (kind === 'wolf') { P.add('fur', GEO.fhead, s * 0.18, 0.3, -0.2, 0.4, 0.34, 0.42, '#4a4038').add('fur', GEO.snout, s * 0.18, 0.25, -0.5, 0.26, 0.2, 0.46, '#4a4038'); for (let i = 0; i < 3; i++) P.add('metal', GEO.cone3, s * 0.18 + (i - 1) * 0.06, 0.16, -0.62, 0.025, 0.08, 0.025, TOOTH, Math.PI, 0, 0); } else { P.add('fur', GEO.fhead, s * 0.18, 0.32, -0.2, 0.34, 0.32, 0.36, '#1a1a22').add('metal', GEO.cone4, s * 0.18, 0.3, -0.48, 0.12, 0.42, 0.1, '#2a2a2e', -Math.PI / 2, Math.PI / 4, 0); } }); n.add(mkMesh(GEO.sph, f.acc, 0.05, 0.05, 0.04, s * 0.25, 0.38, -0.32, null, f.acc)); };
    extra(-1, 'wolf'); extra(1, 'raven');
    GG(m.body, (G) => { for (let i = 0; i < 14; i++) G.add(GEO.box, (i % 2 ? 0.3 : -0.3), 1.2 + (i % 3) * 0.12, -0.8 + i * 0.12, 0.015, 0.2, 0.015, '#ffd040', 0.3, 0, i); });
  }) },
  bellwitness: { cal: 'hollow', name: 'Witness of the Silent Bell', shape: 'skeleton', abil: 'summoner', b: (f, mu) => rigMan(f, mu, { skin: '#a89880', w: 0.85, hk: 1.15, noEyes: true,
    torso: (P, c, W) => { P.add('skin', GEO.chest, 0, 0.66, 0, 0.56, 0.6, 0.34, c.skin).add('skin', GEO.abdomen, 0, 0.24, 0, 0.36, 0.5, 0.26, shade(c.skin, 0.85)); for (let i = 0; i < 5; i++) P.add('skin', GEO.box, 0, 0.5 + i * 0.07, -0.16, 0.36 - i * 0.02, 0.02, 0.02, shade(c.skin, 0.7)); P.add('skin', GEO.fsph, 0, 0.18, -0.12, 0.2, 0.3, 0.06, '#2a0a0a'); },
    head: (P, c, head) => { P.add('metal', GEO.cone, 0, 0.22, 0, 0.62, 0.6, 0.62, '#8a6a3a').add('metal', GEO.cyl8, 0, -0.06, 0, 0.66, 0.06, 0.66, '#6a4a2a').add('metal', GEO.cyl8, 0, 0.56, 0, 0.12, 0.12, 0.12, '#6a4a2a').add('metal', GEO.fsph, 0, -0.2, 0, 0.14, 0.14, 0.14, '#5a4a30'); } }) },
  unspoken: { cal: 'hollow', name: 'Unspoken Warden', shape: 'skeleton', abil: 'summoner', b: (f, mu) => rigMan(f, mu, { robe: true, robeC: '#5a2a3a', cloth: '#5a2a3a', noEyes: true,
    torso: (P, c) => { P.add('cloth', GEO.chest, 0, 0.66, 0, 0.7, 0.6, 0.44, c.cloth); for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48; P.add('cloth', scaleGeo(), Math.sin(a) * 0.32, 0.9 - r * 0.15, -Math.cos(a) * 0.22, 0.16, 0.06, 0.14, r % 2 ? '#8a3a4a' : '#6a2a3a', -1.3, a, 0); } },
    head: (P, c) => { P.add('cloth', GEO.fsph2, 0, 0.14, 0.02, 0.46, 0.56, 0.48, '#3a1e28').add('skin', GEO.fsph, 0, 0.08, -0.14, 0.26, 0.32, 0.1, '#060404'); },
    offhand: (P) => { P.add('leather', GEO.box, 0, -0.5, -0.12, 0.3, 0.06, 0.4, '#3a2418').add('cloth', GEO.box, 0, -0.47, -0.12, 0.28, 0.05, 0.38, '#d8ccaa'); for (let i = 0; i < 6; i++) P.add('metal', GEO.cyl8, -0.2 - i * 0.06, -0.52 - i * 0.05, -0.1, 0.06, 0.02, 0.04, '#5a5650', 0, 0, i % 2 ? Math.PI / 2 : 0); },
    extra: (m) => { for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.035, 0.03, 0.02, s * 0.06, 0.12, -0.2, null, f.acc)); } }) },
  effigy: { cal: 'hollow', name: 'Gilded Effigy', shape: 'skeleton', abil: 'healer', b: (f, mu) => rigMan(f, mu, { skin: '#c8a040', robe: true, robeC: '#b88a30', cloth: '#b88a30', noEyes: true,
    head: (P, c) => { P.add('metal', GEO.fhead, 0, 0.1, 0, 0.32, 0.38, 0.36, '#d0a848'); for (let i = 0; i < 8; i++) P.add('metal', GEO.cone3, Math.cos(i) * 0.12, 0.2, Math.sin(i) * 0.1 + 0.08, 0.06, 0.4, 0.04, '#b88a30', 2.2, 0, Math.cos(i) * 0.3); P.add('skin', GEO.box, 0, 0.12, -0.18, 0.12, 0.012, 0.01, '#2a1a0a'); },
    offhand: (P) => { P.add('metal', GEO.cone, 0, -0.46, -0.12, 0.16, 0.14, 0.16, '#e0b850', Math.PI, 0, 0).add('metal', GEO.cyl8, 0, -0.56, -0.12, 0.03, 0.12, 0.03, '#e0b850'); },
    extra: (m, kit) => { const w = pivot(0, 0.8, 0.2); m.parts.spine.add(w); PP(kit, w, (P) => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) P.add('metal', GEO.box, s * (0.25 + i * 0.1), 0.2 - i * 0.05 + (i * i) * 0.02, 0.05, 0.12, 0.7 - i * 0.07, 0.03, i % 2 ? '#d8b048' : '#b8902a', 0, 0, -s * (0.2 + i * 0.12)); }); GG(m.parts.spine, (G) => { for (let i = 0; i < 6; i++) G.add(GEO.box, -0.1 + i * 0.05, 0.4 + i * 0.08, -0.2, 0.01, 0.2, 0.01, '#3a2a10', 0, 0, i); }); } }) },
  voiddecree: { cal: 'hollow', name: 'Sovereign of the Void Decree', herald: true, shape: 'skeleton', abil: 'summoner', sc: 1.6, b: (f, mu) => rigMan(f, mu, { robe: true, robeC: '#6a7478', cloth: '#5a6468', robeW: 1.25, w: 1.1, noEyes: true,
    head: (P, c) => { P.add('cloth', GEO.fsph2, 0, 0.12, 0.02, 0.46, 0.56, 0.48, '#7a8488').add('skin', GEO.fhead, 0, 0.1, -0.06, 0.3, 0.36, 0.3, '#c8d0d0'); crownOf(P, 0.36, 0.17, 8, '#8a8a8e', 0.26, f.acc); },
    torso: (P, c) => { P.add('cloth', GEO.chest, 0, 0.66, 0, 0.8, 0.62, 0.5, c.cloth); for (let i = 0; i < 9; i++) P.add('cloth', GEO.box, -0.4 + i * 0.1, 0.4, 0.27, 0.09, 1.6, 0.02, i % 2 ? '#6a7478' : '#4a5458', 0.1, 0, 0); },
    extra: (m, kit) => { const t = pivot(0, 1.2, 0.9); m.body.add(t); PP(kit, t, (P) => { P.add('metal', GEO.box, 0, 0.5, 0, 1.3, 2.4, 0.2, '#4a4a4e').add('metal', GEO.box, 0, -0.5, -0.4, 1.3, 0.2, 0.8, '#4a4a4e'); for (let i = 0; i < 5; i++) P.add('metal', GEO.cone4, -0.5 + i * 0.25, 1.85 + (i % 2) * 0.2, 0, 0.08, 0.5, 0.08, '#5a5a5e'); }); GG(m.body, (G) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; G.add(GEO.box, Math.cos(a) * 1.4, 1.2 + Math.sin(i * 1.7) * 0.6, Math.sin(a) * 1.4, 0.24, 0.32, 0.01, '#e8e0c8', 0, -a, 0.2); } }, 0.75); for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.04, 0.03, 0.02, s * 0.07, 0.14, -0.2, null, f.acc)); } }) },

  // ================= THE ASHEN CROWN =================
  ashking: { cal: 'ashen', name: 'The Cinder King', herald: true, shape: 'skeleton', abil: 'summoner', sc: 1.6, b: (f, mu, r) => shapeU(f, mu, r, 'skeleton', { _wv: 0 }, (m, kit) => {
    PP(kit, m.parts.head, (P) => crownOf(P, 0.32, 0.2, 9, '#2a2420', 0.34)); GG(m.parts.head, (G) => { for (let i = 0; i < 9; i += 2) { const a = (i / 9) * TAU; G.add(GEO.ico, Math.cos(a) * 0.2, 0.58, Math.sin(a) * 0.2, 0.04, 0.06, 0.04, '#ff8a30'); } });
    heartGlow(m.parts.spine, 0, 0.56, -0.02, 0.16, '#ff7a20'); GG(m.parts.spine, (G) => { for (let i = 0; i < 8; i++) G.add(GEO.box, (i % 2 ? 1 : -1) * 0.2, 0.3 + i * 0.07, -0.14, 0.02, 0.1, 0.01, '#ffa040', 0, 0, i); });
  }) },
  lavaspider: { cal: 'ashen', name: 'Magma Weaver', shape: 'crawler', abil: 'ranged', b: (f, mu, r) => shapeU(f, mu, r, 'crawler', { _cv: 'spider', col: '#2a2420' }, (m) => {
    GG(m.parts.tailG, (G) => { for (let i = 0; i < 18; i++) { const a = i * 2.3, b = -0.2 - (i % 6) * 0.2; G.add(GEO.box, Math.sin(a) * 0.55, 0.45 + Math.cos(a) * 0.3, -b, 0.02, 0.02, 0.4, '#ff6a1a', a, 0.6, 0); } });
    GG(m.body, (G) => { for (let i = 0; i < 8; i++) G.add(GEO.box, (i % 2 ? 0.25 : -0.25), 1.05, -0.9 + i * 0.12, 0.02, 0.02, 0.2, '#ff8a2a', 0, i, 0); });
  }) },
  moltenknight: { cal: 'ashen', name: 'Molten Paladin', shape: 'humanoid', abil: 'charger', b: (f, mu, r) => humanU(f, mu, r, { outfit: 'knight', weapon: 'sword', wvar: ['Claymore', 1, '#3a3430', 1, '#ff7a20', 'fire'], look: 'human', cloth: '#2a2420', skin: '#3a302a', armor: true, cape: null, hood: false, tabard: null, crest: null, shield: false, glow: '#ff7a20' }, (m, kit, ug) => {
    if (ug) GG(ug, (G) => { for (let i = 0; i < 9; i++) G.add(GEO.box, -0.3 + i * 0.075, 1.0 + (i % 3) * 0.2, -0.26, 0.014, 0.3, 0.01, '#ff7a20', 0, 0, (i % 2 ? 0.3 : -0.3)); G.add(GEO.box, 0, 0.82, -0.26, 0.6, 0.03, 0.01, '#ffb040'); });
  }) },
  ashnun: { cal: 'ashen', name: 'The Ash Widow', shape: 'skeleton', abil: 'summoner', b: (f, mu) => rigMan(f, mu, { robe: true, robeC: '#8a8478', cloth: '#8a8478', skin: '#b8b2a8', noEyes: true,
    head: (P) => { P.add('cloth', GEO.fsph2, 0, 0.1, 0.03, 0.46, 0.6, 0.48, '#9a948a').add('skin', GEO.fhead, 0, 0.08, -0.06, 0.28, 0.34, 0.28, '#c8c2b8').add('skin', GEO.box, -0.06, 0.12, -0.2, 0.06, 0.01, 0.01, '#2a2622').add('skin', GEO.box, 0.06, 0.12, -0.2, 0.06, 0.01, 0.01, '#2a2622'); },
    extra: (m) => { for (let i = 0; i < 5; i++) m.parts.head.add(ghost(GEO.sph2, '#6a6660', 0.3, 0.3 + i * 0.12, 0.3 + i * 0.1, 0.3, Math.sin(i) * 0.1, 0.4 + i * 0.18, 0.15 + i * 0.05)); } }) },
  cinderghoul: { cal: 'ashen', name: 'Cinder Crawler', shape: 'beast', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'wolf', col: '#1c1816' }, (m, kit) => {
    hideMeshes(m.parts.head, new Set([m.parts.jaw])); m.parts.jaw.visible = false;
    PP(kit, m.parts.head, (P) => { P.add('skin', GEO.fhead, 0, 0.1, -0.1, 0.4, 0.46, 0.44, '#24201c').add('skin', GEO.fsph, 0, -0.08, -0.32, 0.18, 0.12, 0.06, '#080606'); });
    m.parts.head.add(mkMesh(GEO.sph, '#ffb040', 0.05, 0.04, 0.03, -0.08, 0.14, -0.3, null, '#ffb040')); m.parts.head.add(mkMesh(GEO.sph, '#ffb040', 0.05, 0.04, 0.03, 0.08, 0.14, -0.3, null, '#ffb040'));
    GG(m.parts.head, (G) => { for (let i = 0; i < 5; i++) G.add(GEO.cone, (i - 2) * 0.06, 0.38, -0.05, 0.06, 0.2, 0.06, i % 2 ? '#ff7a20' : '#ffc040'); });
    for (const l of m.parts.legs) GG(l, (G) => { for (let i = 0; i < 3; i++) G.add(GEO.box, 0.08, -0.2 - i * 0.2, 0, 0.02, 0.14, 0.02, '#ff6a1a', 0, 0, 0.4); });
  }) },
  smokechoir: { cal: 'ashen', name: 'Choir of Ash', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring) => { const g = new THREE.Group(); bob.add(g); PP(kit, g, (P) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, y = -0.6 + (i % 4) * 0.4, rr = 0.45 - Math.abs(y) * 0.1; P.add('skin', GEO.fhead, Math.cos(a) * rr, y, Math.sin(a) * rr, 0.26, 0.32, 0.26, '#8a8680').add('skin', GEO.fsph, Math.cos(a) * rr * 1.25, y - 0.05, Math.sin(a) * rr * 1.25, 0.07, 0.12, 0.07, '#141210'); } for (const s of [-1, 1]) curveAdd(P, 'skin', [[s * 0.3, 0.2, 0], [s * 0.7, 0.4, -0.3], [s * 0.95, 0.6, -0.5]], 0.07, 0.04, '#7a7670'); }); uqFade(g, 0.8); for (let i = 0; i < 8; i++) ring.add(ghost(GEO.sph2, '#4a4644', 0.3, 0.6, 0.5, 0.6, Math.cos(i) * 0.5, Math.sin(i * 2) * 0.6, Math.sin(i) * 0.5)); }) },
  obsgargoyle: { cal: 'ashen', name: 'Obsidian Gargoyle', shape: 'avian', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'avian', { _av: 'raven', col: '#141216' }, (m, kit) => {
    hideMeshes(m.parts.head, new Set([m.parts.jaw])); m.parts.jaw.visible = false;
    PP(kit, m.parts.head, (P) => { P.add('hide', GEO.fhead, 0, 0, -0.05, 0.4, 0.42, 0.44, '#1a181c').add('hide', GEO.snout, 0, -0.06, -0.3, 0.26, 0.18, 0.3, '#1a181c'); for (const s of [-1, 1]) { curveAdd(P, 'metal', [[s * 0.12, 0.18, 0.05], [s * 0.26, 0.38, 0.12], [s * 0.3, 0.56, 0.28]], 0.05, 0.012, '#2a2628'); P.add('hide', GEO.cone4, s * 0.2, 0.14, 0.05, 0.08, 0.24, 0.04, '#1a181c', 0.4, 0, -s * 0.9); } });
    for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, '#ff6a1a', 0.05, 0.03, 0.03, s * 0.1, 0.06, -0.24, null, '#ff6a1a'));
  }) },
  phoenix: { cal: 'ashen', name: 'Ember Roc', shape: 'avian', abil: 'ranged', b: (f, mu, r) => shapeU(f, mu, r, 'avian', { _av: 'eagle', col: '#3a2418' }, (m) => {
    for (const [w, s] of [[m.parts.wL, -1], [m.parts.wR, 1]]) GG(w, (G) => { for (let i = 0; i < 9; i++) { const t = i / 8; G.add(GEO.cone4, s * (0.4 + t * 1.9), 0.4 + t * 0.4 - i * 0.03, 0.3 + t * 0.3, 0.08, 0.6 - t * 0.2, 0.02, i % 2 ? '#ff7a20' : '#ffc040', Math.PI / 2 + 0.3, 0, s * 0.3); } }, 0.85);
    GG(m.bob, (G) => { for (let i = 0; i < 6; i++) G.add(GEO.cone, (i - 2.5) * 0.06, -0.1, 0.9 + i * 0.05, 0.08, 0.5, 0.08, '#ff9a30', -Math.PI / 2 - 0.4, 0, 0); }, 0.8);
  }) },

  // ================= THE WHISPERING BLIGHT =================
  sottovoce: { cal: 'blight', name: 'Sotto-Voce Stalker', shape: 'skeleton', abil: 'leaper', b: (f, mu) => rigMan(f, mu, { skin: '#5a5a48', w: 0.7, hk: 1.25, noEyes: true,
    head: (P, c) => { P.add('skin', GEO.fhead, 0, 0.08, 0, 0.28, 0.42, 0.32, c.skin); for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.2; curveAdd(P, 'hide', [[Math.sin(a) * 0.08, 0.24, 0.05], [Math.sin(a) * 0.3, 0.55, 0.1], [Math.sin(a) * 0.45, 0.8, 0.18]], 0.035, 0.01, '#4a4234'); } P.add('skin', GEO.fsph, 0, 0.0, -0.15, 0.08, 0.14, 0.04, '#0a0806'); },
    fore: (P, c) => { P.add('skin', GEO.limb, 0, -0.22, 0, 0.08, 0.46, 0.08, c.skin); for (let i = 0; i < 4; i++) curveAdd(P, 'skin', [[(i - 1.5) * 0.03, -0.44, 0], [(i - 1.5) * 0.06, -0.62, -0.04], [(i - 1.5) * 0.08, -0.8, -0.02]], 0.018, 0.008, '#4a4a3a'); } }) },
  sporehusk: { cal: 'blight', name: 'Spore-Laden Husk', shape: 'skeleton', abil: 'exploder', b: (f, mu) => rigMan(f, mu, { skin: '#7a8a5a', w: 1.3, noEyes: true,
    torso: (P, c) => { P.add('skin', GEO.chest, 0, 0.7, 0, 0.82, 0.56, 0.52, c.skin).add('skin', GEO.fsph2, 0, 0.3, -0.06, 0.9, 0.8, 0.82, c.skin).add('skin', GEO.fsph, 0, 0.36, -0.42, 0.14, 0.4, 0.06, '#7a1a2a'); },
    head: (P, c) => { P.add('skin', GEO.fhead, 0, 0.06, 0, 0.36, 0.38, 0.38, c.skin).add('skin', GEO.fsph, -0.07, 0.1, -0.17, 0.06, 0.03, 0.02, '#1a1a10').add('skin', GEO.fsph, 0.07, 0.1, -0.17, 0.06, 0.03, 0.02, '#1a1a10'); },
    extra: (m) => { GG(m.parts.spine, (G) => { for (let i = 0; i < 10; i++) G.add(GEO.ico, Math.sin(i * 2.4) * 0.12, 0.2 + i * 0.03, -0.44, 0.025, 0.025, 0.025, f.acc); }); m.parts.spine.add(ghost(GEO.sph2, f.acc, 0.2, 0.3, 0.5, 0.2, 0, 0.36, -0.44, true)); } }) },
  echomaw: { cal: 'blight', name: 'Echo-Maw Chimera', shape: 'beast', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'wolf', col: '#5a4a34' }, (m, kit) => {
    for (const s of [-1, 1]) { const n = pivot(s * 0.42, 1.35, -0.95); m.body.add(n); PP(kit, n, (P) => { segAdd(P, 'hide', [0, -0.1, 0.3], [s * 0.2, 0.25, -0.15], 0.2, '#4a3a28'); P.add('hide', GEO.fhead, s * 0.2, 0.3, -0.25, 0.44, 0.36, 0.44, '#5a4a34').add('hide', GEO.snout, s * 0.2, 0.22, -0.58, 0.34, 0.2, 0.56, '#4a3a28').add('hide', GEO.snout, s * 0.2, 0.06, -0.52, 0.3, 0.1, 0.5, '#3a2a1e', 0.35, 0, 0); for (let i = 0; i < 5; i++) P.add('metal', GEO.cone3, s * 0.2 + (i - 2) * 0.05, 0.14, -0.7 + Math.abs(i - 2) * 0.04, 0.03, 0.1, 0.03, TOOTH, Math.PI, 0, 0); }); }
    PP(kit, m.body, (P) => { for (let i = 0; i < 10; i++) curveAdd(P, 'hide', [[(i % 2 ? 0.3 : -0.3), 1.5, -0.8 + i * 0.18], [(i % 2 ? 0.5 : -0.5), 1.25, -0.7 + i * 0.18], [(i % 2 ? 0.55 : -0.55), 0.9, -0.6 + i * 0.18]], 0.04, 0.02, '#3a2c1e'); });
  }) },
  sycophants: { cal: 'blight', name: 'Sycophant Swarm', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit) => { for (const [grp, n, R] of [[orbit, 22, 0.9], [ring, 16, 0.55]]) PP(kit, grp, (P) => { for (let i = 0; i < n; i++) { const a = i * 2.39, y = Math.sin(i * 1.3) * 0.6, x = Math.cos(a) * R * (0.6 + (i % 3) * 0.2), z = Math.sin(a) * R * (0.6 + (i % 3) * 0.2); P.add('chitin', GEO.fsph, x, y, z, 0.1, 0.07, 0.13, i % 3 ? '#2a5a4a' : '#6a4a8a').add('chitin', GEO.fsph, x, y + 0.02, z - 0.07, 0.06, 0.05, 0.05, '#1a1a1a').add('skin', GEO.box, x, y + 0.04, z, 0.2, 0.005, 0.07, '#c8d8d0'); } }); bob.add(ghost(GEO.sph2, f.acc, 0.12, 1.4, 1.4, 1.4, 0, 0, 0, true)); }) },
  dancer: { cal: 'blight', name: 'Dissonant Dancer', shape: 'skeleton', abil: 'leaper', b: (f, mu) => rigMan(f, mu, { skin: '#8a8478', w: 0.75, hk: 1.1, robe: true, robeC: '#5a5448', cloth: '#5a5448', noEyes: true,
    head: (P) => { P.add('skin', GEO.fhead, 0, 0.1, 0, 0.3, 0.38, 0.32, '#e8e4dc').add('skin', GEO.fsph, -0.06, 0.13, -0.15, 0.06, 0.03, 0.02, '#141210').add('skin', GEO.fsph, 0.06, 0.13, -0.15, 0.06, 0.03, 0.02, '#141210').add('skin', GEO.box, 0, 0.0, -0.16, 0.08, 0.008, 0.01, '#141210'); for (let i = 0; i < 6; i++) P.add('fur', GEO.cone3, Math.cos(i) * 0.12, 0.22, Math.sin(i) * 0.1 + 0.08, 0.06, 0.3, 0.03, '#4a4438', 2.0, 0, Math.cos(i) * 0.4); },
    extra: (m, kit) => { PP(kit, m.parts.hip, (P) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; P.add('cloth', cGeo('rag2', () => prismGeo([[-0.08, 0], [0.08, 0], [0.09, -0.5], [0.03, -0.75], [-0.02, -0.55], [-0.08, -0.8], [-0.1, -0.45]], 0.012)), Math.sin(a) * 0.5, -0.6, -Math.cos(a) * 0.42, 1, 1, 1, i % 2 ? '#4a4438' : '#6a6458', 0.2 * Math.cos(a), -a, 0); } }); m.parts.aL.rotation.z = -0.6; } }) },
  gristle: { cal: 'blight', name: 'Gristle-Mold Construct', shape: 'skeleton', abil: 'charger', sc: 1.25, b: (f, mu) => rigMan(f, mu, { skin: '#6a4a38', w: 1.45, noEyes: true,
    torso: (P, c) => { P.add('skin', GEO.chest, 0, 0.68, 0, 0.95, 0.66, 0.6, c.skin).add('skin', GEO.abdomen, 0, 0.26, 0, 0.7, 0.46, 0.5, shade(c.skin, 0.9)); for (let i = 0; i < 14; i++) P.add('hide', GEO.dod, Math.sin(i * 2.4) * 0.4, 0.3 + (i % 5) * 0.14, Math.cos(i * 2.4) * 0.28, 0.16, 0.12, 0.14, i % 2 ? '#5a6a3a' : '#7a5a44'); },
    head: (P, c) => { P.add('skin', GEO.fhead, 0, 0.0, -0.05, 0.36, 0.3, 0.36, c.skin).add('hide', GEO.fsph, 0, 0.12, 0, 0.42, 0.18, 0.4, '#5a6a3a'); },
    extra: (m) => { GG(m.parts.spine, (G) => { for (let i = 0; i < 14; i++) { const a = i * 0.7, rr = 0.03 + i * 0.012; G.add(GEO.box, Math.cos(a) * rr, 0.62 + Math.sin(a) * rr, -0.34, 0.03, 0.03, 0.02, i % 2 ? '#7aff9a' : '#3ad08a'); } }); m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.04, 0.03, 0.03, -0.07, 0.04, -0.2, null, f.acc)); m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.04, 0.03, 0.03, 0.07, 0.04, -0.2, null, f.acc)); } }) },
  weepbough: { cal: 'blight', name: 'Weeping Bough', shape: 'skeleton', abil: 'summoner', sc: 1.35, b: (f, mu) => rigMan(f, mu, { skin: '#4a3a2a', w: 1.1, hk: 1.3, noEyes: true,
    torso: (P, c) => { curveAdd(P, 'hide', [[0, 0.0, 0], [0.05, 0.5, 0], [-0.04, 0.9, 0]], 0.36, 0.3, c.skin); for (let i = 0; i < 8; i++) curveAdd(P, 'hide', [[Math.sin(i) * 0.25, 0.2 + i * 0.08, Math.cos(i) * 0.2], [Math.sin(i) * 0.3, 0.4 + i * 0.08, Math.cos(i) * 0.25]], 0.05, 0.03, '#3a2a1e'); },
    head: (P, c) => { P.add('hide', GEO.fhead, 0, 0.05, 0, 0.4, 0.42, 0.4, c.skin).add('skin', GEO.fsph, -0.08, 0.08, -0.18, 0.08, 0.06, 0.04, '#0a0806').add('skin', GEO.fsph, 0.08, 0.08, -0.18, 0.08, 0.06, 0.04, '#0a0806').add('skin', GEO.fsph, 0, -0.08, -0.18, 0.08, 0.12, 0.04, '#0a0806'); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.6, tip = [Math.sin(a) * 0.9, 0.7 + Math.cos(a) * 0.3, 0.2]; curveAdd(P, 'hide', [[0, 0.2, 0], [Math.sin(a) * 0.4, 0.55, 0.1], tip], 0.07, 0.02, '#3a2a1e'); for (let k = 0; k < 4; k++) P.add('fur', GEO.box, tip[0] - Math.sin(a) * k * 0.15, tip[1] - 0.45 - k * 0.04, tip[2] + (k % 2) * 0.1, 0.03, 0.8 + (k % 2) * 0.3, 0.03, k % 2 ? '#4a5a3a' : '#5a6a44'); } },
    extra: (m) => { m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.04, 0.03, 0.03, -0.08, 0.08, -0.2, null, f.acc)); m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.04, 0.03, 0.03, 0.08, 0.08, -0.2, null, f.acc)); } }) },
  stillness: { cal: 'blight', name: 'Sovereign of Stillness', herald: true, shape: 'wisp', abil: 'summoner', sc: 1.7, b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit, tails) => {
    bob.add(ghost(GEO.sph2, '#c8e0e8', 0.18, 2.1, 2.1, 2.1, 0, 0, 0)); bob.add(ghost(GEO.sph2, '#ffffff', 0.08, 2.16, 2.16, 2.16, 0, 0, 0, true));
    const jelly = new THREE.Group(); bob.add(jelly); PP(kit, jelly, (P) => { P.add('skin', GEO.fsph2, 0, 0.25, 0, 0.9, 0.6, 0.9, '#5a3a5a').add('skin', GEO.fsph2, 0, 0.18, 0, 0.7, 0.36, 0.7, '#8a4a6a'); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; curveAdd(P, 'skin', [[Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3], [Math.cos(a) * 0.35, -0.3, Math.sin(a) * 0.35], [Math.cos(a) * 0.25 + Math.sin(i) * 0.1, -0.65, Math.sin(a) * 0.25]], 0.035, 0.012, i % 2 ? '#3a2a4a' : '#6a3a5a'); } }); uqFade(jelly, 0.85);
    GG(jelly, (G) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; G.add(GEO.box, Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2, 0.02, 0.02, 0.35, '#d070ff', 0, -a, 0.4); } G.add(GEO.ico, 0, 0.25, 0, 0.12, 0.12, 0.12, '#ff90d0'); });
    m.xan = (t) => { jelly.position.y = Math.sin(t * 1.2) * 0.12; jelly.scale.set(1 + Math.sin(t * 2.4) * 0.06, 1 - Math.sin(t * 2.4) * 0.06, 1 + Math.sin(t * 2.4) * 0.06); };
  }) },

  // ================= THE DROWNED TIDE =================
  saltrevenant: { cal: 'drowned', name: 'Salt-Caked Revenant', shape: 'humanoid', abil: 'charger', b: (f, mu, r) => humanU(f, mu, r, { outfit: 'mail', weapon: 'axe', wvar: ['Bearded Axe', 1, '#8a6a5a', 1], look: 'undead', armor: true, shield: false, hood: false, cape: null, tabard: null, crest: null, skin: '#7a8a88', glow: '#7af0ff' }, (m, kit, ug) => {
    if (ug) PP(kit, ug, (P) => { barnacles(P, [[-0.3, 1.5, -0.25], [0.2, 1.3, -0.27], [-0.1, 1.05, -0.24], [0.35, 1.62, 0], [-0.4, 1.6, 0.05], [0.1, 1.4, 0.26]], 1.2); for (let i = 0; i < 4; i++) curveAdd(P, 'hide', [[-0.2 + i * 0.13, 1.7, -0.2], [-0.24 + i * 0.13, 1.85, -0.25], [-0.2 + i * 0.13, 1.95, -0.22]], 0.025, 0.01, '#c8604a'); });
    PP(kit, m.parts.head, (P) => barnacles(P, [[0.1, 0.3, -0.12], [-0.12, 0.25, -0.1], [0, 0.42, 0]], 0.8));
  }) },
  barnacle: { cal: 'drowned', name: 'Barnacle Lurker', shape: 'ooze', abil: 'exploder', b: (f, mu, r) => shapeU(f, mu, r, 'ooze', { col: '#4a5a34' }, (m, kit) => {
    const sh = m.parts.shell; sh.children.forEach((c) => { if (c.material && c.material.transparent) { c.material.opacity = 1; c.material.transparent = false; } });
    PP(kit, sh, (P) => { P.add('skin', GEO.fsph, 0, -0.05, -0.44, 0.62, 0.42, 0.2, '#2a0a10'); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; P.add('metal', GEO.cone3, Math.cos(a) * 0.28, -0.05 + Math.sin(a) * 0.19, -0.5, 0.05, 0.14, 0.04, TOOTH, -Math.PI / 2 - Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); } barnacles(P, [[0.3, 0.3, -0.2], [-0.35, 0.25, -0.1], [0.1, 0.42, 0.1], [-0.2, 0.35, 0.25], [0.4, 0.05, 0.15]], 0.6); for (let i = 0; i < 8; i++) P.add('fur', GEO.fsph, Math.sin(i * 2.1) * 0.4, 0.3 + (i % 3) * 0.06, Math.cos(i * 2.1) * 0.35, 0.18, 0.06, 0.18, '#5a7a3a'); });
    for (const s of [-1, 1]) sh.add(mkMesh(GEO.sph, f.acc, 0.06, 0.05, 0.03, s * 0.2, 0.28, -0.42, null, f.acc));
  }) },
  siren: { cal: 'drowned', name: 'Siren of the Black Estuary', shape: 'kraken', abil: 'ranged', sc: 0.8, b: (f, mu, r) => shapeU(f, mu, r, 'kraken', { col: '#1e2a30' }, (m, kit) => {
    m.bob.children[0].visible = false; hideMeshes(m.parts.head); const SP = m.bob.children.find((c) => c.isMesh && c.material && c.material.transparent); if (SP) SP.visible = false;
    const tor = new THREE.Group(); tor.position.y = 0.2; tor.scale.setScalar(1.45); m.bob.add(tor);
    PP(kit, tor, (P) => { P.add('hide', GEO.fsph2, 0, 0.3, 0, 1.4, 0.8, 1.3, '#1e2a30').add('skin', GEO.abdomen, 0, 0.9, 0, 0.5, 0.5, 0.34, '#a8c0c4').add('skin', GEO.chest, 0, 1.35, 0, 0.6, 0.5, 0.36, '#a8c0c4').add('skin', GEO.limb, 0, 1.68, 0, 0.12, 0.2, 0.12, '#a8c0c4').add('skin', GEO.fhead, 0, 1.92, 0, 0.3, 0.36, 0.32, '#b8ccd0').add('skin', GEO.fsph, 0, 1.82, -0.15, 0.06, 0.08, 0.03, '#1a0a10'); for (const s of [-1, 1]) { curveAdd(P, 'skin', [[s * 0.26, 1.55, 0], [s * 0.55, 1.35, -0.15], [s * 0.85, 1.4, -0.3]], 0.06, 0.04, '#a8c0c4'); } for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; curveAdd(P, 'fur', [[Math.cos(a) * 0.12, 2.05, Math.sin(a) * 0.1 + 0.03], [Math.cos(a) * 0.45, 1.8, Math.sin(a) * 0.35 + 0.25], [Math.cos(a) * 0.75 + Math.sin(i) * 0.15, 1.3 + (i % 3) * 0.15, Math.sin(a) * 0.5 + 0.5]], 0.03, 0.01, '#9aacb0'); } });
    for (const s of [-1, 1]) tor.add(mkMesh(GEO.sph, f.acc, 0.04, 0.03, 0.02, s * 0.07, 1.95, -0.16, null, f.acc));
  }) },
  vanguard: { cal: 'drowned', name: 'Drowned Vanguard', shape: 'brute', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'humanoid', { _hopt: { broad: 1.7, outfit: 'barbarian', look: 'undead', weapon: null, armor: false, cape: null, skin: '#6a7a6a', spikes: false, hood: false }, col: '#6a4a38' }, (m, kit) => {
    const ug = m.upper && m.upper.children[0]; m.parts.armL.scale.setScalar(1.25); m.parts.armR.scale.setScalar(1.25);
    if (ug) PP(kit, ug, (P) => { for (const [x, y, z, s] of [[-0.6, 1.75, 0, 0.9], [0.6, 1.75, 0, 0.9], [0, 1.8, 0.3, 0.8], [-0.3, 2.05, 0.15, 0.6], [0.3, 2.05, 0.15, 0.6]]) { P.add('chitin', GEO.fsph2, x, y, z, 0.55 * s, 0.36 * s, 0.5 * s, '#8a4a2a'); for (let i = 0; i < 3; i++) P.add('chitin', GEO.box, x, y + 0.05, z - 0.2 * s + i * 0.15 * s, 0.5 * s, 0.03, 0.03, '#5a2a18'); } P.add('chitin', GEO.fsph, 0, 1.2, -0.25, 0.7, 0.6, 0.3, '#6a3a22'); });
    PP(kit, m.parts.elL, (P) => { P.add('chitin', GEO.fsph, 0, -0.55, -0.1, 0.34, 0.5, 0.3, '#8a4a2a').add('chitin', GEO.cone4, -0.06, -0.92, -0.12, 0.16, 0.4, 0.1, '#a85a32', Math.PI, 0, 0.2).add('chitin', GEO.cone4, 0.08, -0.86, -0.14, 0.12, 0.32, 0.08, '#6a3a22', Math.PI, 0, -0.3); });
  }) },
  viscous: { cal: 'drowned', name: 'The Viscous Tide', shape: 'ooze', abil: 'healer', b: (f, mu, r) => shapeU(f, mu, r, 'ooze', { col: '#0e1418' }, (m, kit) => {
    const wv = new THREE.Group(); m.parts.shell.add(wv); PP(kit, wv, (P) => { for (let i = 0; i < 9; i++) { const a = -0.3 + i * 0.4, rr = 0.42 - i * 0.025; P.add('skin', GEO.fsph2, 0, Math.sin(a) * rr + 0.2, Math.cos(a) * rr * 0.9 - 0.05, 0.9 - i * 0.05, 0.32, 0.36, '#121a20'); } for (let i = 0; i < 8; i++) P.add('skin', GEO.cone3, -0.35 + i * 0.1, 0.1, -0.52, 0.04, 0.3, 0.04, '#0a1014', Math.PI, 0, 0); }); uqFade(wv, 0.9);
  }) },
  familiar: { cal: 'drowned', name: "Sea-Witch's Familiar", shape: 'beast', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'wolf', col: '#5a4a52' }, (m, kit) => {
    hideMeshes(m.parts.head, new Set([m.parts.jaw])); m.parts.jaw.visible = false;
    PP(kit, m.parts.head, (P) => { P.add('hide', GEO.fsph2, 0, 0.35, 0.15, 0.6, 0.8, 0.7, '#6a5a62', 0.4, 0, 0).add('hide', GEO.fsph, 0, 0.0, -0.12, 0.45, 0.36, 0.4, '#5a4a52'); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; curveAdd(P, 'hide', [[Math.cos(a) * 0.14, -0.12, -0.2 + Math.sin(a) * 0.1], [Math.cos(a) * 0.3, -0.4, -0.35], [Math.cos(a) * 0.45, -0.75, -0.25 + Math.sin(a) * 0.15]], 0.05, 0.012, '#7a6a72'); } });
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) m.parts.head.add(mkMesh(GEO.sph, f.acc, 0.07 - k * 0.025, 0.06 - k * 0.02, 0.04, s * (0.2 + k * 0.1), 0.12 + k * 0.12, -0.28 + k * 0.08, null, f.acc));
  }) },
  lamprey: { cal: 'drowned', name: 'Abyssal Lamprey', shape: 'serpent', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'serpent', { _sv: 1, col: '#1e2830' }, (m, kit) => {
    hideMeshes(m.parts.head, new Set([m.parts.hood])); m.parts.hood.visible = false;
    PP(kit, m.parts.head, (P) => { P.add('hide', taperGeo(0.75), 0, 0, -0.55, 0.9, 0.9, 0.7, '#1e2830', 0, Math.PI, 0).add('skin', GEO.cyl8, 0, 0, -0.62, 0.7, 0.04, 0.7, '#5a2a30', Math.PI / 2, 0, 0); for (let rr = 0; rr < 3; rr++) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + rr * 0.3, d = 0.28 - rr * 0.08; P.add('metal', GEO.cone3, Math.cos(a) * d, Math.sin(a) * d, -0.6 + rr * 0.02, 0.03, 0.09, 0.03, TOOTH, -Math.PI / 2 + Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); } });
    for (const s of m.parts.segs) GG(s, (G) => { for (let i = 0; i < 3; i++) G.add(GEO.fsph, (i - 1) * 0.2, 0.25, (i % 2) * 0.1, 0.07, 0.03, 0.09, '#5affc8'); });
  }) },
  sunkensov: { cal: 'drowned', name: 'Sovereign of the Sunken Throne', herald: true, shape: 'skeleton', abil: 'summoner', sc: 1.6, b: (f, mu) => rigMan(f, mu, { skin: '#7a8a84', robe: true, robeC: '#4a3a52', cloth: '#4a3a52', w: 1.1, noEyes: true,
    head: (P, c) => { P.add('skin', GEO.fhead, 0, 0.1, 0, 0.34, 0.4, 0.38, c.skin).add('skin', GEO.fsph, 0, -0.02, -0.16, 0.12, 0.08, 0.04, '#1a0a0a'); crownOf(P, 0.32, 0.17, 7, '#6a7a72', 0.3); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; curveAdd(P, 'fur', [[Math.cos(a) * 0.14, 0.2, Math.sin(a) * 0.12 + 0.05], [Math.cos(a) * 0.3, -0.2, Math.sin(a) * 0.2 + 0.2], [Math.cos(a) * 0.35, -0.6, Math.sin(a) * 0.25 + 0.25]], 0.02, 0.008, '#a8b0a8'); } },
    torso: (P, c) => { P.add('skin', GEO.chest, 0, 0.66, 0, 0.66, 0.56, 0.4, c.skin); for (let i = 0; i < 5; i++) P.add('skin', GEO.box, 0, 0.5 + i * 0.08, -0.18, 0.4 - i * 0.03, 0.02, 0.03, shade(c.skin, 0.7)); P.add('cloth', GEO.box, -0.34, 0.75, 0, 0.12, 0.6, 0.5, c.cloth).add('cloth', GEO.box, 0.34, 0.75, 0, 0.12, 0.6, 0.5, c.cloth); },
    weapon: (P) => { P.add('metal', GEO.cyl8, 0, -0.46, -0.2, 0.06, 2.6, 0.06, '#5a6a5a', Math.PI / 2, 0, 0); for (const x of [-0.18, 0, 0.18]) P.add('metal', GEO.cone4, x, -0.46, -1.65, 0.06, 0.32, 0.04, '#7a9a82', -Math.PI / 2, 0, 0); P.add('metal', GEO.box, 0, -0.46, -1.45, 0.42, 0.05, 0.05, '#7a9a82'); for (let i = 0; i < 5; i++) P.add('hide', GEO.cone3, (i - 2) * 0.05, -0.4, -0.9 + i * 0.1, 0.03, 0.14, 0.03, '#c8604a', 0, 0, (i - 2) * 0.4); },
    extra: (m) => { heartGlow(m.parts.spine, 0, 0.5, -0.12, 0.12, '#5aff8a'); for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, '#9affc8', 0.04, 0.03, 0.02, s * 0.07, 0.13, -0.17, null, '#9affc8')); } }) },

  // ================= THE BRASS FAMINE =================
  clockking: { cal: 'brass', name: 'The Clockwork King', herald: true, shape: 'skeleton', abil: 'summoner', sc: 1.6, b: (f, mu) => rigMan(f, mu, { skin: '#9a6a3a', metal: '#b08440', w: 1.05, legC: '#8a5a32', noEyes: true,
    torso: (P, c) => { P.add('metal', GEO.chest, 0, 0.68, 0, 0.72, 0.56, 0.44, '#9a6a3a').add('metal', GEO.abdomen, 0, 0.26, 0, 0.46, 0.44, 0.3, '#7a5230'); for (let i = 0; i < 3; i++) { P.add('metal', GEO.cyl8, -0.12 + i * 0.14, 0.7 - i * 0.1, -0.22, 0.2 - i * 0.03, 0.03, 0.2 - i * 0.03, '#d8b050', Math.PI / 2, 0, 0); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; P.add('metal', GEO.box, -0.12 + i * 0.14 + Math.cos(a) * (0.1 - i * 0.015), 0.7 - i * 0.1 + Math.sin(a) * (0.1 - i * 0.015), -0.22, 0.03, 0.03, 0.03, '#d8b050'); } } for (let i = 0; i < 3; i++) { P.add('metal', GEO.cyl8, -0.15 + i * 0.15, -0.1, -0.1, 0.01, 0.3, 0.01, '#8a6a3a').add('metal', GEO.cyl8, -0.15 + i * 0.15, -0.28, -0.1, 0.1, 0.03, 0.1, '#d8b050', Math.PI / 2, 0, 0); } },
    head: (P) => { P.add('metal', GEO.cyl8, 0, 0.16, 0, 0.5, 0.18, 0.5, '#9a6a3a', Math.PI / 2, 0, 0).add('metal', GEO.cyl8, 0, 0.16, -0.08, 0.42, 0.03, 0.42, '#efe6cc', Math.PI / 2, 0, 0); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; P.add('metal', GEO.box, Math.cos(a) * 0.17, 0.16 + Math.sin(a) * 0.17, -0.1, 0.012, 0.04, 0.01, '#2a2018', 0, 0, a); } P.add('metal', GEO.box, 0.04, 0.2, -0.11, 0.015, 0.12, 0.01, '#2a2018', 0, 0, -0.5).add('metal', GEO.box, -0.03, 0.18, -0.11, 0.012, 0.08, 0.01, '#2a2018', 0, 0, 0.9); crownOf(P, 0.44, 0.17, 7, '#d8b050', 0.22); },
    weapon: (P) => { P.add('metal', GEO.cyl8, 0, -0.46, -0.1, 0.06, 1.6, 0.06, '#d8b050', Math.PI / 2, 0, 0).add('metal', GEO.cyl8, 0, -0.46, -0.95, 0.24, 0.06, 0.24, '#d8b050', Math.PI / 2, 0, 0); } }) },
  clockhound: { cal: 'brass', name: 'Clockwork Hound', shape: 'beast', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'wolf', col: '#6a8a6a' }, (m, kit) => {
    PP(kit, m.body, (P) => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) curveAdd(P, 'metal', [[0, 1.6, -0.6 + i * 0.2], [s * 0.45, 1.35, -0.6 + i * 0.2], [s * 0.5, 0.95, -0.6 + i * 0.2]], 0.03, 0.025, '#8a6a3a'); for (let i = 0; i < 3; i++) { P.add('metal', GEO.cyl8, 0.35, 1.1 + i * 0.08, -0.3 + i * 0.3, 0.22, 0.04, 0.22, '#c8a040', 0, 0, Math.PI / 2); } });
    GG(m.body, (G) => G.add(GEO.ico, 0, 1.1, -0.2, 0.16, 0.16, 0.16, '#ff9a40'));
  }) },
  steammech: { cal: 'brass', name: 'Steam Juggernaut', shape: 'skeleton', abil: 'charger', sc: 1.35, b: (f, mu) => rigMan(f, mu, { skin: '#6a6460', w: 1.6, legC: '#5a5450', noEyes: true,
    torso: (P, c, W) => { P.add('metal', GEO.chest, 0, 0.66, 0, 1.15, 0.7, 0.8, '#6a6460').add('metal', GEO.abdomen, 0, 0.22, 0, 0.8, 0.46, 0.6, '#5a5450').add('metal', GEO.box, 0, 0.5, -0.42, 0.4, 0.3, 0.05, '#2a2420'); for (const s of [-1, 1]) P.add('metal', GEO.cyl8, s * 0.3, 1.2, 0.25, 0.18, 0.7, 0.18, '#4a4440').add('metal', GEO.cyl8, s * 0.3, 1.56, 0.25, 0.22, 0.06, 0.22, '#2a2420'); for (let i = 0; i < 10; i++) P.add('metal', GEO.fsph, -0.45 + i * 0.1, 0.92, -0.38, 0.04, 0.04, 0.04, '#8a8480'); },
    head: (P) => { P.add('metal', GEO.box, 0, 0.05, -0.05, 0.42, 0.3, 0.4, '#5a5450').add('metal', GEO.box, 0, 0.06, -0.26, 0.3, 0.06, 0.02, '#1a1410'); },
    fore: (P, c, s) => { P.add('metal', GEO.cyl8, 0, -0.22, 0, 0.26, 0.46, 0.26, '#5a5450'); if (s < 0) { P.add('metal', GEO.cone4, -0.08, -0.6, -0.05, 0.12, 0.42, 0.1, '#7a7470', Math.PI, 0, 0.3).add('metal', GEO.cone4, 0.08, -0.6, -0.05, 0.12, 0.42, 0.1, '#7a7470', Math.PI, 0, -0.3); } else P.add('metal', GEO.cyl8, 0, -0.55, 0, 0.36, 0.3, 0.36, '#4a4440').add('metal', GEO.cyl8, 0, -0.72, 0, 0.16, 0.06, 0.16, '#1a1410'); },
    extra: (m) => { GG(m.parts.spine, (G) => { G.add(GEO.box, 0, 0.5, -0.44, 0.34, 0.24, 0.01, '#ff7a20'); for (const s of [-1, 1]) G.add(GEO.cone, s * 0.3, 1.66, 0.25, 0.14, 0.3, 0.14, '#ff8a30'); }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.parts.spine.add(ghost(GEO.sph2, '#3a3634', 0.35, 0.3 + i * 0.15, 0.3 + i * 0.15, 0.3 + i * 0.15, s * 0.3, 1.8 + i * 0.3, 0.3 + i * 0.1)); m.parts.head.add(mkMesh(GEO.sph, '#ff6a1a', 0.08, 0.025, 0.02, 0, 0.06, -0.27, null, '#ff6a1a')); } }) },
  brassraven: { cal: 'brass', name: 'Brass Raven', shape: 'avian', abil: 'ranged', b: (f, mu, r) => shapeU(f, mu, r, 'avian', { _av: 'raven', col: '#7a5a2a' }, (m, kit) => {
    PP(kit, m.bob, (P) => { for (let i = 0; i < 3; i++) { P.add('metal', GEO.cyl8, 0.25, 0.1 + i * 0.1, -0.1 + i * 0.2, 0.18, 0.03, 0.18, '#d8b050', 0, 0, Math.PI / 2); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; P.add('metal', GEO.box, 0.27, 0.1 + i * 0.1 + Math.sin(a) * 0.09, -0.1 + i * 0.2 + Math.cos(a) * 0.09, 0.03, 0.03, 0.03, '#d8b050'); } } });
    for (const w of [m.parts.wL, m.parts.wR]) w.traverse((o) => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.setHex(0x8a6a32); if (o.material.metalness !== undefined) o.material.metalness = 0.7; } });
  }) },
  mechspider: { cal: 'brass', name: 'Rivet Spider', shape: 'crawler', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'crawler', { _cv: 'spider', col: '#6a4a2a' }, (m, kit) => {
    PP(kit, m.parts.tailG, (P) => { for (let i = 0; i < 4; i++) P.add('metal', GEO.cyl8, 0, 0.2, -0.1 - i * 0.3, 1.5 - Math.abs(i - 1.5) * 0.25, 0.05, 1.3 - Math.abs(i - 1.5) * 0.25, '#c8a040', Math.PI / 2, 0, 0); for (let i = 0; i < 16; i++) P.add('metal', GEO.fsph, Math.sin(i * 2.4) * 0.6, 0.5 + Math.cos(i * 2.4) * 0.2, -0.2 - (i % 5) * 0.25, 0.04, 0.04, 0.04, '#d8b050'); });
    for (const l of m.parts.legs) PP(kit, l, (P) => P.add('metal', GEO.cyl8, l.position.x > 0 ? 0.5 : -0.5, 0.5, 0, 0.08, 0.3, 0.08, '#a8a090', 0, 0, l.position.x > 0 ? -0.8 : 0.8));
  }) },
  rustbones: { cal: 'brass', name: 'Rust-Bone Walker', shape: 'skeleton', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'skeleton', { _wv: 1 }, (m, kit) => {
    m.g.traverse((o) => { if (o.isMesh && o.material && o.material.color) { const c = o.material.color; if (c.r > 0.6 && c.g > 0.55) { o.material = o.material.clone(); o.material.color.setHex(0x7a5a40); } } });
    PP(kit, m.parts.spine, (P) => { for (let i = 0; i < 6; i++) P.add('metal', GEO.fsph, (i % 2 ? 0.1 : -0.1), 0.3 + i * 0.12, 0.08, 0.05, 0.05, 0.05, '#8a8a8e'); P.add('metal', GEO.cyl8, 0, 0.5, 0.12, 0.08, 0.6, 0.08, '#5a5450'); });
    GG(m.parts.spine, (G) => G.add(GEO.box, 0, 0.5, -0.05, 0.03, 0.5, 0.03, '#7aff6a'));
  }) },
  acidcask: { cal: 'brass', name: 'Leaking Cask', shape: 'crawler', abil: 'exploder', b: (f, mu, r) => shapeU(f, mu, r, 'crawler', { _cv: 'spider', col: '#5a4a3a' }, (m, kit) => {
    const keep = new Set(m.parts.legs.concat([m.parts.mandL, m.parts.mandR])); m.parts.mandL.visible = m.parts.mandR.visible = false;
    hideMeshes(m.body, keep); m.parts.tailG.visible = false;
    PP(kit, m.body, (P) => { P.add('cloth', GEO.cyl8, 0, 1.15, -0.3, 1.1, 1.5, 1.1, '#7a5a38', Math.PI / 2, 0, 0); for (const z of [-0.95, -0.3, 0.35]) P.add('metal', GEO.cyl8, 0, 1.15, z, 1.16, 0.07, 1.16, '#c8a040', Math.PI / 2, 0, 0); P.add('metal', GEO.cyl8, 0.25, 1.4, -1.06, 0.1, 0.12, 0.1, '#c8a040', Math.PI / 2, 0, 0); });
    GG(m.body, (G) => { for (let i = 0; i < 6; i++) G.add(GEO.fsph, 0.25 + Math.sin(i) * 0.03, 1.3 - i * 0.2, -1.1 - i * 0.02, 0.08, 0.14, 0.06, '#7aff3a'); G.add(GEO.fsph, 0.3, 0.02, -1.3, 0.7, 0.03, 0.6, '#5ad82a'); });
  }) },
  gramophone: { cal: 'brass', name: 'Gramophone Siren', shape: 'skeleton', abil: 'ranged', b: (f, mu) => rigMan(f, mu, { skin: '#a8acb0', w: 0.85, noEyes: true,
    head: (P) => { P.add('metal', GEO.limb, 0, 0.06, 0, 0.1, 0.16, 0.1, '#a8acb0').add('metal', GEO.cone, 0, 0.18, -0.25, 0.5, 0.55, 0.5, '#c8a040', -Math.PI / 2 + 0.3, 0, 0).add('skin', GEO.cyl8, 0, 0.27, -0.52, 0.42, 0.02, 0.42, '#1a1410', -Math.PI / 2 + 0.3, 0, 0); } }) },

  // ================= THE STAR-SUNDERING =================
  astronomer: { cal: 'star', name: 'The Fallen Astronomer', herald: true, shape: 'skeleton', abil: 'summoner', sc: 1.6, b: (f, mu) => rigMan(f, mu, { robe: true, robeC: '#4a3a52', cloth: '#4a3a52', w: 1.05, noEyes: true,
    head: (P) => { P.add('cloth', GEO.fsph2, 0, 0.12, 0.02, 0.46, 0.58, 0.5, '#3a2a42').add('skin', GEO.fsph, 0, 0.06, -0.14, 0.28, 0.34, 0.12, '#040306'); },
    torso: (P, c) => { P.add('cloth', GEO.chest, 0, 0.66, 0, 0.76, 0.6, 0.48, c.cloth).add('skin', GEO.cyl8, 0, 0.6, -0.25, 0.42, 0.04, 0.42, '#020104', Math.PI / 2, 0, 0); },
    weapon: (P) => { P.add('cloth', GEO.cyl8, 0, -0.46, 0, 0.06, 2.4, 0.06, '#2a2030'); for (let k = 0; k < 8; k++) P.add('metal', GEO.cone4, 0, 0.82, 0, 0.06, 0.32, 0.03, '#d8c8ff', 0, 0, (k / 8) * TAU); },
    extra: (m) => { const disk = ghost(cGeo('accr', () => new THREE.TorusGeometry(0.24, 0.05, 4, 32)), '#ff9a40', 0.9, 1, 1, 1, 0, 0.6, -0.27, true); m.parts.spine.add(disk); GG(m.parts.eR, (G) => G.add(GEO.ico, 0, 0.82, 0, 0.12, 0.12, 0.12, '#ffffff')); for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, '#e8d8ff', 0.03, 0.03, 0.02, s * 0.07, 0.1, -0.2, null, '#e8d8ff')); m.xan = (t) => { disk.rotation.z = t * 2; }; } }) },
  voidspider: { cal: 'star', name: 'Web-of-Stars Weaver', shape: 'crawler', abil: 'ranged', b: (f, mu, r) => shapeU(f, mu, r, 'crawler', { _cv: 'spider', col: '#2a2440' }, (m) => {
    GG(m.parts.tailG, (G) => { for (let i = 0; i < 20; i++) G.add(GEO.ico, Math.sin(i * 2.4) * 0.6, 0.4 + Math.cos(i * 1.7) * 0.3, 0.1 + (i % 6) * 0.2, 0.03, 0.03, 0.03, i % 3 ? '#ffffff' : '#c8a8ff'); });
    GG(m.body, (G) => { for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; G.add(GEO.box, Math.cos(a) * 1.0, 2.0 + Math.sin(a) * 1.0, 1.6, 0.01, 2.0, 0.01, '#c8c8e8', 0, 0, a); } for (let rr = 1; rr < 4; rr++) for (let k = 0; k < 10; k++) { const a = (k / 10 + 0.05) * TAU, R = rr * 0.33; G.add(GEO.box, Math.cos(a) * R, 2.0 + Math.sin(a) * R, 1.6, 0.01, R * 0.62, 0.01, '#a8a8c8', 0, 0, a + Math.PI / 2); } }, 0.5);
  }) },
  meteorgolem: { cal: 'star', name: 'Meteor Golem', shape: 'skeleton', abil: 'charger', sc: 1.35, b: (f, mu) => rigMan(f, mu, { w: 1.5, noEyes: true,
    hips: (P) => { for (let i = 0; i < 5; i++) P.add('hide', GEO.dod, (i - 2) * 0.15, 0, Math.sin(i) * 0.1, 0.3, 0.26, 0.3, '#3a3634'); },
    torso: (P) => { for (let i = 0; i < 18; i++) P.add('hide', GEO.dod, Math.sin(i * 2.4) * 0.38, 0.2 + (i % 6) * 0.15, Math.cos(i * 2.4) * 0.26, 0.38 - (i % 3) * 0.06, 0.32, 0.34, i % 2 ? '#3a3634' : '#2a2624'); },
    head: (P) => { P.add('hide', GEO.dod, 0, 0.1, 0, 0.5, 0.42, 0.46, '#2a2624'); },
    arm: (P) => { for (let i = 0; i < 3; i++) P.add('hide', GEO.dod, 0, -0.05 - i * 0.16, 0, 0.3 - i * 0.03, 0.26, 0.3, '#3a3634'); },
    fore: (P) => { for (let i = 0; i < 3; i++) P.add('hide', GEO.dod, 0, -0.08 - i * 0.16, 0, 0.28, 0.24, 0.28, '#2a2624'); P.add('hide', GEO.dod, 0, -0.55, 0, 0.36, 0.32, 0.36, '#3a3634'); },
    leg: (P) => { for (let i = 0; i < 3; i++) P.add('hide', GEO.dod, 0, -0.08 - i * 0.15, 0, 0.32, 0.26, 0.32, '#3a3634'); },
    shin: (P) => { for (let i = 0; i < 3; i++) P.add('hide', GEO.dod, 0, -0.08 - i * 0.15, 0, 0.3, 0.24, 0.3, '#2a2624'); P.add('hide', GEO.dod, 0, -0.44, -0.06, 0.34, 0.14, 0.42, '#3a3634'); },
    extra: (m) => { for (const [grp, n, y0, R] of [[m.parts.spine, 22, 0.2, 0.36], [m.parts.hip, 6, 0, 0.3]]) GG(grp, (G) => { for (let i = 0; i < n; i++) G.add(GEO.box, Math.sin(i * 2.4) * R, y0 + (i % 7) * 0.12, Math.cos(i * 2.4) * R * 0.7, 0.03, 0.14, 0.03, i % 2 ? '#ff7a20' : '#ffb040', 0, i, i * 0.7); }); for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, '#ff8a30', 0.05, 0.04, 0.03, s * 0.1, 0.12, -0.22, null, '#ff8a30')); } }) },
  eclipsewyrm: { cal: 'star', name: 'Eclipse Wyrm', shape: 'dragon', abil: 'ranged', b: (f, mu, r) => shapeU(f, mu, r, 'dragon', { col: '#1e1e2e' }, (m) => {
    const orb = new THREE.Group(); orb.position.set(0, 1.4, -0.4); m.parts.head.add(orb); orb.add(mkMesh(GEO.sph2, '#020204', 0.7, 0.7, 0.7, 0, 0, 0, null)); orb.add(ghost(GEO.sph2, '#ffd8a0', 0.45, 0.86, 0.86, 0.86, 0, 0, 0.05, true)); orb.add(ghost(cGeo('ecl', () => new THREE.TorusGeometry(0.42, 0.04, 4, 40)), '#ffffff', 0.9, 1, 1, 1, 0, 0, -0.01, true));
  }) },
  cometschool: { cal: 'star', name: 'Comet School', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit) => { for (const [grp, n, R] of [[orbit, 9, 0.9], [ring, 6, 0.5]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R, y = Math.sin(i * 1.9) * 0.4; grp.add(ghost(GEO.ico, '#ffffff', 1, 0.12, 0.12, 0.12, x, y, z)); const t = ghost(GEO.cone, i % 2 ? '#9ad8ff' : '#c8a8ff', 0.5, 0.12, 0.7, 0.12, x - Math.sin(a) * 0.35, y, z + Math.cos(a) * 0.35, true); t.rotation.set(Math.PI / 2, -a, 0); grp.add(t); } bob.add(ghost(GEO.ico, '#e8f0ff', 1, 0.2, 0.2, 0.2, 0, 0, 0)); }) },
  riftshade: { cal: 'star', name: 'Rift Horror', shape: 'eyeball', abil: 'summoner', b: (f, mu, r) => shapeU(f, mu, r, 'eyeball', { col: '#3a2050' }, (m) => {
    GG(m.bob, (G) => { for (let i = 0; i < 16; i++) { const a = i * 2.4; G.add(GEO.box, Math.cos(a) * 1.1, Math.sin(i * 1.3) * 0.9, Math.sin(a) * 0.4 + 0.6, 0.02, 0.5, 0.02, '#b88aff', 0, 0, a); } }, 0.6);
    m.bob.add(ghost(GEO.disc, '#1a0a2a', 0.85, 3.2, 3.6, 1, 0, 0, 0.9));
  }) },
  novaheart: { cal: 'star', name: 'Nova Heart', shape: 'wisp', abil: 'exploder', b: (f, mu, r) => shapeU(f, mu, r, 'wisp', { _wsv: 0, col: '#ff8a30' }, (m) => {
    GG(m.bob, (G) => { for (let i = 0; i < 16; i++) { const t = Math.acos(1 - 2 * (i + 0.5) / 16), p = i * 2.4, n = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)]; G.add(GEO.cone4, n[0] * 0.45, n[1] * 0.45, n[2] * 0.45, 0.1, 0.7 + (i % 3) * 0.2, 0.1, i % 2 ? '#ffe080' : '#ff7a30', Math.atan2(n[2], n[1]), 0, -Math.atan2(n[0], Math.hypot(n[1], n[2]))); } G.add(GEO.ico, 0, 0, 0, 0.45, 0.45, 0.45, '#fff0c0'); });
  }) },
  shardstar: { cal: 'star', name: 'Shuriken Star', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit) => { const star = new THREE.Group(); bob.add(star); PP(kit, star, (P) => { for (let k = 0; k < 4; k++) P.add('metal', GEO.cone4, Math.cos(k * Math.PI / 2) * 0.4, Math.sin(k * Math.PI / 2) * 0.4, 0, 0.32, 0.8, 0.12, '#c8d8ff', 0, 0, k * Math.PI / 2 - Math.PI / 2); P.add('metal', GEO.fsph, 0, 0, 0, 0.4, 0.4, 0.2, '#9ab8ff'); }); bob.add(ghost(GEO.ico, '#ffffff', 1, 0.2, 0.2, 0.2, 0, 0, 0)); const beam = ghost(GEO.cyl8, '#9ad8ff', 0.25, 0.08, 1.6, 0.08, 0, 0, -1.0, true); beam.rotation.x = Math.PI / 2; bob.add(beam); m.xan = (t, mv, dt) => { star.rotation.z += dt * 4; }; }) },

  // ================= THE ENDLESS WINTER =================
  iceking: { cal: 'winter', name: 'The Rime Sovereign', herald: true, shape: 'skeleton', abil: 'summoner', sc: 1.7, b: (f, mu) => rigMan(f, mu, { skin: '#6a8aa0', w: 1.2, legC: '#5a7a90', noEyes: true,
    torso: (P) => { P.add('metal', GEO.chest, 0, 0.66, 0, 0.84, 0.6, 0.5, '#7a9ab0').add('metal', GEO.abdomen, 0, 0.24, 0, 0.62, 0.46, 0.4, '#5a7a90'); for (const s of [-1, 1]) { P.add('metal', GEO.fsph2, s * 0.42, 0.92, 0, 0.42, 0.3, 0.42, '#8aaac0'); for (let k = 0; k < 4; k++) P.add('metal', GEO.cone4, s * (0.4 + k * 0.05), 1.05, -0.1 + k * 0.07, 0.06, 0.3, 0.06, '#cfeeff', 0, 0, -s * (0.2 + k * 0.25)); } for (let i = 0; i < 8; i++) P.add('metal', GEO.cone4, -0.35 + i * 0.1, 0.04, -0.2, 0.04, 0.24 + (i % 3) * 0.08, 0.04, '#cfeeff', Math.PI, 0, 0); P.add('cloth', GEO.box, 0, 0.0, -0.22, 0.3, 0.9, 0.03, '#4a6a80'); },
    head: (P) => { P.add('metal', GEO.fhead, 0, 0.1, 0, 0.38, 0.44, 0.42, '#7a9ab0').add('metal', GEO.box, 0, 0.1, -0.2, 0.22, 0.03, 0.02, '#0a1a2a'); crownOf(P, 0.36, 0.18, 9, '#bfe8ff', 0.5); },
    extra: (m) => { for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, '#9ae8ff', 0.04, 0.025, 0.02, s * 0.06, 0.11, -0.21, null, '#9ae8ff')); } }) },
  shardwolf: { cal: 'winter', name: 'Shardback Wolf', shape: 'beast', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'wolf', col: '#c8d4dc' }, (m, kit) => {
    PP(kit, m.body, (P) => { for (let i = 0; i < 16; i++) { const z = -0.9 + i * 0.12, s = i % 2 ? 1 : -1; segAdd(P, 'metal', [s * 0.12, 1.5, z], [s * (0.3 + (i % 3) * 0.1), 2.1 + (i % 4) * 0.12, z + 0.2], 0.06, i % 3 ? '#cfeeff' : '#9ad0f0', GEO.cone4); } });
  }) },
  headless: { cal: 'winter', name: 'Hollow Sentinel', shape: 'humanoid', abil: 'charger', b: (f, mu, r) => humanU(f, mu, r, { outfit: 'plate', weapon: 'hammer', wvar: ['Flail', 1, '#3a3a40', 1], broad: 1.4, look: 'human', armor: true, shield: true, hood: false, cape: null, tabard: null, crest: null, skin: '#3a3a40', cloth: '#2a2a30' }, (m, kit, ug) => {
    m.parts.head.visible = false; if (ug) PP(kit, ug, (P) => { P.add('metal', GEO.cyl8, 0, 1.86, 0, 0.36, 0.08, 0.32, '#2a2a30').add('skin', GEO.cyl8, 0, 1.89, 0, 0.24, 0.02, 0.2, '#0a0a0e'); for (let i = 0; i < 4; i++) P.add('cloth', cGeo('rag3', () => prismGeo([[-0.08, 0], [0.08, 0], [0.06, -0.4], [0, -0.6], [-0.07, -0.42]], 0.01)), -0.2 + i * 0.13, 0.8, -0.24, 1, 1, 1, '#2a2620'); });
  }) },
  banshee: { cal: 'winter', name: 'Snow Banshee', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit, tails) => { spectre(kit, bob, '#c8e0f0', 0.55, { hair: '#e0f0ff', scream: true, face: '#e8f4ff' }).position.y = -0.6; for (let i = 0; i < 5; i++) { const t = ghost(cGeo('swirl' + i, () => new THREE.TorusGeometry(0.6 + i * 0.12, 0.02, 3, 40, 4.4)), '#e8f8ff', 0.5, 1, 1, 1, 0, 0.4 + i * 0.05, 0, true); t.rotation.set(Math.PI / 2 + i * 0.1, 0, i); ring.add(t); } }) },
  rimeswarm: { cal: 'winter', name: 'Rime Swarm', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit) => { for (const [grp, n, R] of [[orbit, 18, 1.0], [ring, 12, 0.6]]) PP(kit, grp, (P) => { for (let i = 0; i < n; i++) { const a = i * 2.39, y = Math.sin(i * 1.7) * 0.6, x = Math.cos(a) * R * (0.6 + (i % 3) * 0.2), z = Math.sin(a) * R * (0.6 + (i % 3) * 0.2); P.add('chitin', GEO.limb, x, y, z, 0.03, 0.03, 0.22, '#3a4a5a', Math.PI / 2, a, 0).add('skin', GEO.box, x - 0.06, y + 0.02, z, 0.18, 0.004, 0.05, '#dff4ff', 0, a + 0.3, 0).add('skin', GEO.box, x + 0.06, y + 0.02, z, 0.18, 0.004, 0.05, '#dff4ff', 0, a - 0.3, 0); } }); }) },
  tendrilmite: { cal: 'winter', name: 'Pale Tendril-Mite', shape: 'crawler', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'crawler', { _cv: 'beetle', col: '#d8d4cc' }, (m, kit) => {
    PP(kit, m.body, (P) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; curveAdd(P, 'skin', [[Math.cos(a) * 0.15, 0.6 + Math.sin(a) * 0.12, -1.4], [Math.cos(a) * 0.3, 0.3 + Math.sin(a) * 0.1, -1.7], [Math.cos(a) * 0.4 + Math.sin(i) * 0.1, 0.05, -1.95]], 0.04, 0.01, '#c88a8a'); } });
    for (let i = 0; i < 4; i++) m.body.add(mkMesh(GEO.sph, '#a83a3a', 0.08, 0.08, 0.05, (i % 2 ? 1 : -1) * (0.1 + (i >> 1) * 0.14), 0.85, -1.38 + (i >> 1) * 0.04, null, '#ff6a6a'));
  }) },
  porcelain: { cal: 'winter', name: 'The Porcelain Doll', shape: 'skeleton', abil: 'summoner', b: (f, mu) => rigMan(f, mu, { skin: '#e8e6e2', w: 0.8, noEyes: true,
    head: (P) => { P.add('skin', GEO.fhead, 0, 0.12, 0, 0.32, 0.4, 0.34, '#f0eeea').add('skin', GEO.fsph, 0, 0.0, -0.16, 0.08, 0.12, 0.04, '#141010').add('skin', GEO.fsph, -0.06, 0.15, -0.15, 0.05, 0.04, 0.02, '#1a1414').add('skin', GEO.fsph, 0.06, 0.15, -0.15, 0.05, 0.04, 0.02, '#1a1414'); },
    extra: (m, kit) => { for (const pv of [m.parts.eL, m.parts.eR, ...m.parts.legs.map((l) => l.children.find((c) => c.position && c.position.y < -0.4) || l)]) PP(kit, pv, (P) => P.add('skin', GEO.fsph, 0, 0, 0, 0.12, 0.12, 0.12, '#c8c6c2')); for (const pv of [m.parts.aL, m.parts.aR]) PP(kit, pv, (P) => P.add('skin', GEO.fsph, 0, 0, 0, 0.16, 0.16, 0.16, '#c8c6c2')); GG(m.parts.spine, (G) => { for (let i = 0; i < 4; i++) G.add(GEO.box, -0.1 + i * 0.06, 0.6 + i * 0.1, -0.2, 0.005, 0.2, 0.005, '#4a4a50', 0, 0, i); }); } }) },
  avalanche: { cal: 'winter', name: 'Avalanche Colossus', shape: 'skeleton', abil: 'charger', sc: 1.4, b: (f, mu) => rigMan(f, mu, { w: 1.5, noEyes: true,
    hips: (P) => P.add('hide', GEO.fsph, 0, 0, 0, 0.8, 0.4, 0.6, '#e8eef2'),
    torso: (P) => { P.add('hide', GEO.fsph2, 0, 0.55, 0, 1.2, 1.1, 0.9, '#e8eef2'); for (let i = 0; i < 10; i++) P.add('hide', GEO.dod, Math.sin(i * 2.4) * 0.5, 0.3 + (i % 4) * 0.15, Math.cos(i * 2.4) * 0.36, 0.26, 0.22, 0.24, '#6a5a4a'); },
    head: (P) => { P.add('hide', GEO.fsph2, 0, 0.0, 0, 0.6, 0.46, 0.55, '#e8eef2').add('hide', GEO.dod, -0.12, 0.05, -0.24, 0.14, 0.12, 0.08, '#4a3a2a').add('hide', GEO.dod, 0.12, 0.05, -0.24, 0.14, 0.12, 0.08, '#4a3a2a').add('hide', GEO.dod, 0, -0.12, -0.25, 0.2, 0.08, 0.08, '#3a2a1e'); },
    arm: (P) => P.add('hide', GEO.fsph, 0, -0.18, 0, 0.36, 0.5, 0.36, '#e8eef2'), fore: (P) => P.add('hide', GEO.fsph, 0, -0.25, 0, 0.36, 0.6, 0.36, '#dfe6ea').add('hide', GEO.dod, 0, -0.55, 0, 0.36, 0.3, 0.36, '#6a5a4a'),
    leg: (P) => P.add('hide', GEO.fsph, 0, -0.22, 0, 0.42, 0.5, 0.42, '#e8eef2'), shin: (P) => P.add('hide', GEO.fsph, 0, -0.24, 0, 0.36, 0.5, 0.36, '#dfe6ea') }) },

  // ================= THE CRIMSON COVENANT =================
  sanguine: { cal: 'crimson', name: 'The Sanguine Sovereign', herald: true, shape: 'humanoid', abil: 'summoner', sc: 1.6, b: (f, mu, r) => humanU(f, mu, r, { outfit: 'knight', weapon: 'sword', wvar: ['Saber', 1, '#5a1a1a', 1], look: 'human', skin: '#9a9aa8', cloth: '#5a0e14', armor: true, cape: '#3a0a0e', hood: false, tabard: null, crest: null, shield: false, fangs: true, glow: '#ff2a3a' }, (m, kit, ug, head) => {
    PP(kit, head, (P) => crownOf(P, 0.4, 0.22, 9, '#8a1a1a', 0.42, '#ff2a3a'));
    if (ug) { PP(kit, ug, (P) => { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) P.add('metal', GEO.cone4, s * (0.5 + k * 0.05), 1.75, -0.05 + k * 0.06, 0.05, 0.3, 0.05, '#6a1018', 0, 0, -s * (0.3 + k * 0.25)); P.add('cloth', GEO.box, 0, 1.95, 0.1, 0.9, 0.5, 0.06, '#3a0a0e', -0.2, 0, 0); }); GG(ug, (G) => { for (let i = 0; i < 7; i++) G.add(GEO.box, -0.2 + i * 0.065, 1.3 + Math.abs(i - 3) * 0.04, -0.28, 0.012, 0.36, 0.01, '#ff2a3a', 0, 0, (i - 3) * 0.12); }); }
    PP(kit, m.parts.elL, (P) => { P.add('metal', GEO.cone, 0, -0.48, -0.14, 0.12, 0.12, 0.12, '#c8c8d0', Math.PI, 0, 0).add('metal', GEO.cyl8, 0, -0.58, -0.14, 0.02, 0.12, 0.02, '#c8c8d0'); }); GG(m.parts.elL, (G) => G.add(GEO.cyl8, 0, -0.46, -0.14, 0.1, 0.04, 0.1, '#a00818'));
  }) },
  centurion: { cal: 'crimson', name: 'Blood-Sworn Centurion', shape: 'humanoid', abil: 'charger', b: (f, mu, r) => humanU(f, mu, r, { outfit: 'plate', weapon: 'sword', wvar: ['Zweihander', 1, '#6a5a50', 1], look: 'human', armor: true, shield: false, hood: false, cape: null, tabard: null, crest: null, skin: '#7a7068', cloth: '#5a4a40' }, (m, kit, ug) => {
    m.parts.head.visible = false; if (ug) { PP(kit, ug, (P) => { P.add('metal', GEO.cyl8, 0, 1.86, 0, 0.36, 0.08, 0.32, '#6a6058').add('skin', GEO.fsph, 0, 1.9, 0, 0.26, 0.1, 0.22, '#7a1018'); }); GG(ug, (G) => { for (let i = 0; i < 12; i++) G.add(GEO.fsph, Math.sin(i * 2.4) * 0.3, 1.0 + (i % 5) * 0.16, -0.26, 0.06, 0.04, 0.02, '#6a0a10'); }); }
  }) },
  veinweaver: { cal: 'crimson', name: 'Vein-Weaver Arachnid', shape: 'crawler', abil: 'ranged', b: (f, mu, r) => shapeU(f, mu, r, 'crawler', { _cv: 'spider', col: '#3a2a2e' }, (m) => {
    GG(m.parts.tailG, (G) => { for (let i = 0; i < 24; i++) { const a = i * 2.39, y = 0.3 + Math.sin(a) * 0.45; G.add(GEO.box, Math.cos(a) * 0.6, y, 0.2 + (i % 6) * 0.2, 0.02, 0.02, 0.4, '#d81a2a', a, 0.5, i); } });
    GG(m.body, (G) => { for (let k = 0; k < 6; k++) G.add(GEO.box, (k - 2.5) * 0.4, 2.2, 0.2 + k * 0.1, 0.01, 2.4, 0.01, '#c81a2a', 0.4, 0, (k - 2.5) * 0.3); }, 0.6);
  }) },
  chorus: { cal: 'crimson', name: 'Crimson Chorus', shape: 'wisp', abil: 'ranged', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, g = spectre(kit, orbit, '#c84a4a', 0.55, { hood: true, scream: false, hand: '#e8b0b0' }); g.scale.setScalar(0.55); g.position.set(Math.cos(a) * 0.8, -0.4 + (i % 2) * 0.3, Math.sin(a) * 0.8); g.rotation.y = -a - Math.PI / 2; } const lead = spectre(kit, bob, '#d85a5a', 0.6, { scream: true, face: '#f0d0d0' }); lead.position.y = -0.7; bob.add(ghost(GEO.sph2, '#ff2a3a', 0.15, 2.4, 2.0, 2.4, 0, 0, 0, true)); }) },
  pactwraith: { cal: 'crimson', name: 'Pact-Bound Wraith', shape: 'wisp', abil: 'summoner', b: (f, mu) => ghostU(f, mu, (m, kit, bob, ring, orbit, tails) => { const g = spectre(kit, bob, '#0e0a0c', 1, { hood: true, eyes: '#ff2a2a', hand: '#2a2024' }); g.position.y = -0.6; for (let i = 0; i < 8; i++) { const t = ghost(GEO.cone, '#140c10', 0.7, 0.14, 1.2, 0.14, Math.cos(i) * 0.3, -1.4, Math.sin(i) * 0.3 + 0.1); t.rotation.x = Math.PI; tails.add(t); } GG(bob, (G) => { for (let i = 0; i < 4; i++) G.add(GEO.box, Math.sin(i) * 0.3, -1.0 - i * 0.1, -0.2, 0.015, 0.4, 0.015, '#8a0a10'); }); }) },
  bloodgargoyle: { cal: 'crimson', name: 'Stitched Gargoyle', shape: 'avian', abil: 'leaper', b: (f, mu, r) => shapeU(f, mu, r, 'avian', { _av: 'raven', col: '#6a4a3a' }, (m, kit) => {
    hideMeshes(m.parts.head, new Set([m.parts.jaw])); m.parts.jaw.visible = false;
    PP(kit, m.parts.head, (P) => { P.add('hide', GEO.fhead, 0, 0, -0.05, 0.42, 0.42, 0.44, '#6a4a3a').add('hide', GEO.snout, 0, -0.08, -0.3, 0.3, 0.18, 0.28, '#5a3a2a'); for (const s of [-1, 1]) P.add('hide', GEO.cone4, s * 0.2, 0.2, 0.05, 0.1, 0.3, 0.05, '#4a2a22', 0.3, 0, -s * 0.6); for (let i = 0; i < 6; i++) P.add('metal', GEO.cone3, (i - 2.5) * 0.04, -0.17, -0.38, 0.025, 0.08, 0.025, TOOTH, Math.PI, 0, 0); });
    for (const s of [-1, 1]) m.parts.head.add(mkMesh(GEO.sph, '#ff2a2a', 0.05, 0.04, 0.03, s * 0.1, 0.06, -0.24, null, '#ff2a2a'));
    for (const w of [m.parts.wL, m.parts.wR]) PP(kit, w, (P) => { for (let i = 0; i < 10; i++) P.add('leather', GEO.box, (w === m.parts.wL ? -1 : 1) * (0.6 + i * 0.12), 0.3 - i * 0.06, 0.4, 0.015, 0.1, 0.015, '#2a1a12', 0, 0, i % 2 ? 0.7 : -0.7); });
  }) },
  hollowhound: { cal: 'crimson', name: 'Hollow-Hearted Hound', shape: 'beast', abil: 'charger', b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'wolf', col: '#6a5a4a' }, (m, kit) => {
    m.body.children.forEach((c) => { if (c.isMesh) c.scale.x *= 0.82; });
    PP(kit, m.body, (P) => { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) curveAdd(P, 'hide', [[0, 1.55, -0.5 + i * 0.16], [s * 0.42, 1.3, -0.5 + i * 0.16], [s * 0.38, 0.85, -0.45 + i * 0.16]], 0.03, 0.025, BONE); });
    heartGlow(m.body, 0, 1.15, -0.1, 0.14, '#ff2a1a');
  }) },
  altarbeast: { cal: 'crimson', name: 'Flesh Altar-Beast', shape: 'beast', abil: 'summoner', sc: 1.2, b: (f, mu, r) => shapeU(f, mu, r, 'beast', { _bv: 'bear', col: '#8a6a62' }, (m, kit) => {
    hideMeshes(m.parts.head, new Set([m.parts.jaw]));
    PP(kit, m.parts.head, (P) => { for (const [x, y, z] of [[0, 0.1, -0.2], [-0.3, 0.3, 0.05], [0.3, 0.32, 0.05], [0, 0.45, 0.15]]) { P.add('skin', GEO.fhead, x, y, z, 0.3, 0.36, 0.3, '#9a7a70').add('skin', GEO.fsph, x, y - 0.08, z - 0.14, 0.08, 0.1, 0.04, '#1a0808'); } });
    PP(kit, m.body, (P) => { P.add('metal', GEO.box, 0, 1.95, 0.2, 0.9, 0.36, 0.7, '#7a7470').add('metal', GEO.box, 0, 2.15, 0.2, 1.0, 0.06, 0.8, '#5a5450'); for (let i = 0; i < 3; i++) P.add('cloth', GEO.cyl8, -0.3 + i * 0.3, 2.28, 0.2, 0.06, 0.18, 0.06, '#e8dcc0'); for (const s of [-1, 1]) for (let k = 0; k < 2; k++) gArm(P, [s * 0.45, 1.4, -0.4 + k * 0.6], [s, 0.5, -0.3], 0.8, '#8a6a62', CLAW, s); });
    GG(m.body, (G) => { for (let i = 0; i < 3; i++) G.add(GEO.cone, -0.3 + i * 0.3, 2.43, 0.2, 0.05, 0.1, 0.05, '#ffc060'); for (let i = 0; i < 4; i++) G.add(GEO.box, -0.3 + i * 0.2, 1.85, -0.16, 0.02, 0.25, 0.02, '#8a0a10'); });
  }) },
};
const CAL_OF = { hollow: 'hollow', ashen: 'ash', blight: 'blight', drowned: 'drown', brass: 'brass', star: 'sunder', winter: 'frost', crimson: 'blood' };
const UQ_BY_CAL = {}, HERALD_UQ = {};
for (const id in UQ) { const u = UQ[id]; u.id = id; const cid = CAL_OF[u.cal] || u.cal; if (u.herald) HERALD_UQ[cid] = id; else (UQ_BY_CAL[cid] = UQ_BY_CAL[cid] || []).push(id); }
const UQ_PLURAL = (n) => (/Swarm|School|Chorus|Tide$/.test(n) || (/s$/.test(n) && !/(ss|us)$/.test(n)) ? n : engPlural(n.replace(/^The /, '')));

function uqFam(id, base) {
  const u = UQ[id], S = MSTAT[u.shape] || MSTAT.humanoid;
  return Object.assign({}, base || {}, { id: (base && base.id) || 'uq', uq: id, name: u.name, plural: UQ_PLURAL(u.name), shape: u.shape, abil: u.abil || (ABILITIES[u.shape] || ['charger'])[0], hp: S.hp * (u.hpk || 1.15), dmg: S.dmg * 1.05, spd: S.spd, sc: u.sc || S.sc });
}
// every chapter, one of its three families is one of the calamity's own horrors
{
  const gf = genFamilies;
  genFamilies = function (rng, cal) {
    const fs = gf(rng, cal), list = UQ_BY_CAL[cal.id];
    if (list && list.length && fs.length) { const r = new RNG((fs[fs.length - 1].seed | 0) + 404), id = r.pick(list), old = fs[fs.length - 1]; fs[fs.length - 1] = uqFam(id, { id: old.id, el: cal.el, col: old.col, acc: cal.acc, seed: old.seed }); }
    return fs;
  };
}
// the Herald becomes the calamity's sovereign
{
  const bs = bossStyle;
  bossStyle = function (fam) {
    const first = fam && !fam._styled, d = bs(fam);
    const hid = first && fam.id === 'boss' && G.chapterInfo && HERALD_UQ[G.chapterInfo.cal.id]; if (hid) { const u = UQ[hid]; fam.uq = u.id; fam.shape = u.shape; fam.sc = u.sc || fam.sc; }
    return d;
  };
}
{
  const bm = buildMonster;
  buildMonster = function (fam, mul, rng) {
    if (fam && (fam.id === 'boss' || fam.id === 'dgboss') && !fam._styled) { try { bossStyle(fam); } catch (e) {} }
    const u = fam && fam.uq && UQ[fam.uq];
    if (u) { try { const m = u.b(fam, mul, rng || new RNG(fam.seed | 0)); m.fam = fam; m.shape = m.shape || u.shape; if (fam.id === 'boss' || fam.id === 'dgboss') { const ring = ghost(cGeo('bossring', () => new THREE.TorusGeometry(1.6, 0.05, 4, 40)), fam.acc || '#ffffff', 0.55, 1, 1, 1, 0, 0.06, 0, true); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(m.sc || 1); m.g.add(ring); } return m; } catch (e) { if (typeof console !== 'undefined' && console.warn) console.warn('unique', fam.uq, e && e.message); } }
    return bm(fam, mul, rng);
  };
}
