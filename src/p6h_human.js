// ----- humanoids: torso/legs/two-bone arms, weapon rig, details -----
const RACE_LOOK = {
  highelf: 'elf', woodelf: 'elf', darkelf: 'elf', tiefling: 'tiefling', dwarf: 'dwarf', orc: 'orc', goblin: 'goblin', gnome: 'gnome', halfling: 'halfling',
  dragonborn: 'drake', beastkin: 'beast', undine: 'fey', revenant: 'undead', fey: 'fey', goliath: 'giant', shardborn: 'crystal',
};
const GSLOT = ['cloth', 'leather', 'mail', 'metal'];
const ARM_L1 = 0.42, ARM_L2 = 0.4;
// how a hero (player, companion, wanderer) is dressed: casters in robes, fighters in plate, rogues and rangers in leathers
function heroOptsRC(race, cls) {
  const el = EL[cls.el], a = cls.arch, wp = cls.weapon;
  const caster = a === 'arcane' || a === 'divine' || a === 'nature' || (a === 'support' && wp !== 'dagger');
  const light = a === 'shadow' || a === 'ranged' || a === 'support';
  return {
    skin: race.skin, cloth: shade(el.c, caster ? 0.62 : 0.7), sc: race.sc, weapon: wp, hair: shade(race.skin, 0.45), glow: el.c, rid: race.id,
    armor: !caster && !light, robe: caster, hood: (a === 'arcane' && cls.el !== 'radiant') || a === 'nature' || a === 'shadow' || (a === 'ranged' && wp === 'bow' && cls.i % 2 === 0),
    cape: caster && a !== 'nature' ? null : shade(el.c, 0.45), tabard: (a === 'tank' || a === 'divine' || wp === 'sword' && !light) ? shade(el.c, 0.95) : null,
    crest: a === 'tank' ? el.c : null, shield: a === 'tank' && (wp === 'sword' || wp === 'axe'), quiver: wp === 'bow', bandolier: wp === 'flask', tome: wp === 'staff' && (a === 'arcane' || a === 'divine'),
    sheath: wp === 'sword' || wp === 'dagger', emblem: el.c, hs: cls.i % 5,
  };
}
function heroOpts(ch) {
  const o = heroOptsRC(ch.race, ch.cls), w = ch.weapon, wt0 = wtype(ch), vl = WVAR[wt0];
  if (wt0 !== o.weapon) { o.weapon = wt0; o.quiver = wt0 === 'crossbow'; o.sheath = wt0 === 'greatsword' || wt0 === 'dagger'; o.tome = wt0 === 'skull' || wt0 === 'orb'; o.bandolier = wt0 === 'knives' || wt0 === 'handcannon'; }
  o.wvar = vl ? wvarFor(ch) : null;
  o.gear = gearLook(ch); o.tier = tierOf(ch.level || 1); o.name = ch.name; if (ch.body !== undefined) o.body = ch.body; if (ch.comp && ch.comp.persona) o.idle = ch.comp.persona;
  if (ch.fac && FAC[ch.fac]) { const F = FAC[ch.fac]; o.tabard = F.col; o.cape = F.col2; o.emblem = F.col; o.crest = F.col; }
  if (o.tier >= 2) { o.eye = o.eye || EL[ch.cls.el].c; if (!o.cape) o.cape = shade(EL[ch.cls.el].c, 0.5); }
  if (o.tier >= 3) { o.crest = o.crest || EL[ch.cls.el].c; if (!o.tabard && !o.robe) o.tabard = shade(EL[ch.cls.el].c, 0.95); }
  return o;
}
function hairStyleOf(o) { return o.hs !== undefined ? o.hs : hashStr(String(o.hair || '') + String(o.skin) + String(o.cloth || '')) % 5; }

function buildHumanoid(o) {
  const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group();
  const lk0 = o.look || RACE_LOOK[o.rid] || 'human';
  if (lk0 === 'drake') kit.alias = { skin: 'scale' }; else if (lk0 === 'beast') kit.alias = { skin: 'pelt' };
  const look = o.look || RACE_LOOK[o.rid] || 'human', BT = bodyType(o, look);
  const s = o.sc || 1, br = (o.broad || 1) * BT[4];
  body.scale.set(s * BT[1], s * BT[2], s * BT[3]);
  g.add(body);
  const upper = pivot(0, 0.86, 0), ug = pivot(0, -0.86, 0);
  upper.add(ug); body.add(upper);
  const cloth = o.cloth || '#665544', dark = shade(cloth, 0.62), skin = o.skin, skinD = shade(skin, 0.78);
  const hair = o.hair || shade(skin, 0.45), armor = !!o.armor, metalC = armor ? '#aeb6c0' : shade(cloth, 0.8), leather = '#4a3628', gold = '#c9a24a';
  const ec = o.eye || (look === 'undead' ? '#7affc8' : null), emblem = o.emblem || gold, hs = hairStyleOf(o), robe = !!o.robe;
  const wdef = o.weapon && o.weapon !== 'fists' ? WHOLD[o.weapon] : null;

  const GR = o.gear || {};
  // ----- torso -----
  const T = Parts(kit);
  const OF = outfitFor(o, look, br); dressTorso(T, OF, BT[5]);
  if (OF.hood && !o.noHood) o.hood = true;
  if (o.bandolier) {
    T.add('cloth', GEO.box, 0, 1.32, -0.235 * br, 1.0, 0.08, 0.05, leather, 0, 0, 0.75);
    for (let i = 0; i < 3; i++) T.add('metal', GEO.cyl8, -0.2 + i * 0.2, 1.4 - i * 0.2, -0.28 * br, 0.07, 0.17, 0.07, o.glow || '#7fe05a').add('metal', GEO.cyl8, -0.2 + i * 0.2, 1.5 - i * 0.2, -0.28 * br, 0.05, 0.04, 0.05, '#6a4a30');
  }
  if (o.sheath) T.add('cloth', GEO.box, -0.42 * br, 0.55, 0.1, 0.07, o.weapon === 'dagger' ? 0.45 : 0.95, 0.1, leather, 0.45, 0, 0.12).add('metal', GEO.cone4, -0.46 * br, 0.12, 0.32, 0.08, 0.14, 0.1, gold, -2.0, 0, 0.1).add('metal', GEO.box, -0.4 * br, 0.97, 0.0, 0.1, 0.06, 0.12, gold, 0.45, 0, 0.12);
  if (o.tome) T.add('cloth', GEO.box, -0.4 * br, 0.62, 0.0, 0.09, 0.26, 0.2, '#6a3a3a').add('metal', GEO.box, -0.4 * br, 0.62, -0.1, 0.1, 0.06, 0.03, gold).add('cloth', GEO.box, -0.4 * br, 0.62, 0.11, 0.085, 0.24, 0.025, '#e8dcc0');
  if (look === 'undead') for (let i = 0; i < 4; i++) T.add('metal', GEO.box, 0, 1.58 - i * 0.12, -0.235 * br, (0.56 - i * 0.05) * br, 0.04, 0.05, '#dcd6c4').add('metal', GEO.box, 0, 1.38, -0.24 * br, 0.04, 0.4, 0.03, '#dcd6c4');
  if (look === 'drake' || look === 'tiefling') {
    const tc = look === 'beast' ? shade(skin, 0.9) : look === 'tiefling' ? skinD : shade(skin, 0.85);
    for (let i = 0; i < 4; i++) T.add(look === 'beast' ? 'fur' : 'skin', GEO.fsph, 0, 0.7 - i * 0.14, 0.32 + i * 0.14, 0.2 - i * 0.03, 0.2 - i * 0.03, 0.34, tc, 0.5, 0, 0);
  }
  if (look === 'beast') beastBody(T, skin, br);
  raceBodyExtras(T, look, skin, br, o);
  if (look === 'undead') revenantRags(T, cloth, br);
  if (look === 'drake') for (let i = 0; i < 5; i++) T.add('skin', GEO.cone3, 0, 1.6 - i * 0.18, 0.26 * br, 0.1, 0.2, 0.1, shade(skin, 0.6), 0.9, 0, 0);
  if (look === 'crystal') for (let i = 0; i < 5; i++) T.add('metal', GEO.cone4, -0.3 + i * 0.15, 1.62, 0.26, 0.1, 0.34 + (i % 2) * 0.16, 0.1, '#c8f0ff', 0.4, 0.3 * i, 0);
  if (o.trophy) T.add('metal', GEO.fsph, 0.32 * br, 0.74, -0.25 * br, 0.14, 0.14, 0.14, '#dcd6c4').add('metal', GEO.box, 0.32 * br, 0.68, -0.31 * br, 0.1, 0.05, 0.03, '#2a1c14');
  T.into(ug);

  // cape swings on its own pivot
  const capeG = dressCloak(ug, OF, kit, br);
  if (o.quiver) {
    const Q = Parts(kit), qg = pivot(0.16 * br, 1.34, 0.3 * br);
    Q.add('cloth', GEO.cyl8, 0, 0, 0, 0.17, 0.74, 0.17, leather).add('metal', GEO.cyl8, 0, 0.36, 0, 0.19, 0.04, 0.19, gold).add('metal', GEO.cyl8, 0, -0.36, 0, 0.18, 0.05, 0.18, gold);
    for (let i = 0; i < 4; i++) Q.add('cloth', GEO.cyl8, -0.05 + (i % 2) * 0.1, 0.5, -0.04 + (i > 1 ? 0.07 : 0), 0.018, 0.34, 0.018, '#d8c9a0').add('cloth', GEO.cone3, -0.05 + (i % 2) * 0.1, 0.64, -0.04 + (i > 1 ? 0.07 : 0), 0.07, 0.12, 0.012, i % 2 ? '#c43a3a' : '#e8e0d0');
    qg.rotation.z = -0.38; ug.add(Q.into(qg));
    ug.add(mkMesh(GEO.box, leather, 0.9, 0.07, 0.05, 0, 1.35, -0.235 * br, mats)); ug.children[ug.children.length - 1].rotation.z = -0.75;
  }

  // ----- head -----
  const headG = pivot(0, 1.92, 0), H = Parts(kit);
  const big = look === 'goblin' || look === 'gnome' ? 1.15 : 1;
  let eyesG = null;
  if (look === 'beast') eyesG = beastIsCat(o.name, skin) ? catHead(H, skin, o.eye, big) : wolfHead(H, skin, o.eye, big); else if (look === 'undead') eyesG = skullHead(H, ec, big);
  else if (look === 'drake') eyesG = dragonHead(H, skin, o.eye, big); else if (look === 'crystal') eyesG = crystalHead(H, skin, o.eye);
  else H.add('skin', GEO.fhead, 0, 0, 0, 0.52 * big, 0.58 * big, 0.54 * big, skin).add('skin', GEO.fsph2, 0, -0.18, -0.04, 0.4 * big, 0.3, 0.42, skin);
  if (look === 'elf' || look === 'fey') { H.add('skin', GEO.cone, -0.3, 0.02, 0.02, 0.1, 0.42, 0.06, skin, 0, 0, 1.15).add('skin', GEO.cone, 0.3, 0.02, 0.02, 0.1, 0.42, 0.06, skin, 0, 0, -1.15); }
  else if (look === 'goblin' || look === 'gnome') { H.add('skin', GEO.cone, -0.36, 0.0, 0.02, 0.18, 0.5, 0.05, skin, 0, 0, 1.45).add('skin', GEO.cone, 0.36, 0.0, 0.02, 0.18, 0.5, 0.05, skin, 0, 0, -1.45); }
  else if (!eyesG && look !== 'undine') { H.add('skin', GEO.fsph, -0.27, -0.02, 0.02, 0.07, 0.14, 0.1, skinD).add('skin', GEO.fsph, 0.27, -0.02, 0.02, 0.07, 0.14, 0.1, skinD); }
  if (look === 'orc' || o.fangs) H.add('metal', GEO.cone3, -0.1, -0.2, -0.25, 0.06, 0.2, 0.06, '#efe8d0').add('metal', GEO.cone3, 0.1, -0.2, -0.25, 0.06, 0.2, 0.06, '#efe8d0');
  if (false) {
    H.add('fur', GEO.cone3, -0.17, 0.34, 0.02, 0.17, 0.3, 0.07, skin).add('fur', GEO.cone3, 0.17, 0.34, 0.02, 0.17, 0.3, 0.07, skin);
    for (let i = 0; i < 3; i++) H.add('metal', GEO.cyl8, -0.22, -0.08 + i * 0.03, -0.44, 0.008, 0.2, 0.008, '#e8e0d0', 0, 0, 1.45 + i * 0.12).add('metal', GEO.cyl8, 0.22, -0.08 + i * 0.03, -0.44, 0.008, 0.2, 0.008, '#e8e0d0', 0, 0, -1.45 - i * 0.12);
  }
  if (false) {
    H.add('skin', GEO.cone, -0.2, 0.3, 0.1, 0.1, 0.4, 0.1, shade(skin, 0.6), -0.9, 0, 0.2).add('skin', GEO.cone, 0.2, 0.3, 0.1, 0.1, 0.4, 0.1, shade(skin, 0.6), -0.9, 0, -0.2);
    for (let i = 0; i < 3; i++) H.add('skin', GEO.cone3, 0, 0.3 - i * 0.14, 0.3 + i * 0.05, 0.08, 0.2, 0.08, shade(skin, 0.6), -0.9, 0, 0);
  }
  if (look === 'dwarf') H.add('fur', GEO.cone, 0, -0.5, -0.17, 0.46, 0.7, 0.26, hair, Math.PI, 0, 0).add('fur', GEO.fsph2, 0, -0.28, -0.2, 0.5, 0.2, 0.3, hair).add('fur', GEO.fsph2, 0, -0.16, -0.27, 0.22, 0.07, 0.07, hair)
    .add('fur', GEO.box, -0.14, -0.4, -0.3, 0.07, 0.4, 0.07, shade(hair, 1.3), 0, 0, 0.05).add('fur', GEO.box, 0.14, -0.4, -0.3, 0.07, 0.4, 0.07, shade(hair, 1.3), 0, 0, -0.05).add('metal', GEO.cyl8, -0.14, -0.58, -0.3, 0.1, 0.05, 0.1, gold).add('metal', GEO.cyl8, 0.14, -0.58, -0.3, 0.1, 0.05, 0.1, gold);
  if (look === 'fey') H.add('fur', GEO.cyl8, -0.1, 0.5, 0, 0.02, 0.5, 0.02, hair, 0, 0, 0.3).add('fur', GEO.cyl8, 0.1, 0.5, 0, 0.02, 0.5, 0.02, hair, 0, 0, -0.3);
  if (o.horns && look !== 'tiefling') H.add('metal', GEO.cone, -0.22, 0.38, 0, 0.12, 0.44, 0.12, o.horns, 0.1, 0, 0.45).add('metal', GEO.cone, 0.22, 0.38, 0, 0.12, 0.44, 0.12, o.horns, 0.1, 0, -0.45);
  // hair styles
  let ponytail = null;
  const showHair = !(o.hood && look !== 'dwarf');
  if (showHair) { const tb = buildHair(H, o, look, big, (OF.helm && look !== 'goblin') || !!GR.head, !!o.hood); if (tb) ponytail = tb; }
  if (o.hood) {
    const hc = OF.cloak ? shade(OF.cloakC, 1.05) : shade(OF.main, 0.85);
    H.add('cloth', GEO.fsph2, 0, 0.05, 0.12, 0.68, 0.74, 0.6, hc).add('cloth', GEO.fsph2, 0, 0.27, -0.13, 0.6, 0.2, 0.36, hc, -0.25, 0, 0).add('cloth', GEO.fsph2, -0.27, -0.03, -0.06, 0.17, 0.66, 0.46, hc, 0, 0, 0.06).add('cloth', GEO.fsph2, 0.27, -0.03, -0.06, 0.17, 0.66, 0.46, hc, 0, 0, -0.06).add('cloth', GEO.cone3, 0, 0.36, 0.3, 0.2, 0.3, 0.12, hc, -1.9, 0, 0).add('cloth', GEO.cone3, 0, -0.38, 0.22, 0.5, 0.3, 0.2, hc, Math.PI, 0, 0);
  }
  dressHead(H, OF, big, (OF.helm && look !== 'goblin') || !!GR.head);
  raceHeadExtras(H, look, o, skin, hair, big, !!o.hood, (OF.helm && look !== 'goblin') || !!GR.head);
  if (OF.helm && look !== 'goblin' && !eyesG) {
    H.add('metal', GEO.fsph2, 0, 0.12, 0, 0.6 * big, 0.4, 0.6 * big, '#aeb6c0').add('metal', GEO.box, 0, 0.0, -0.3, 0.07, 0.34, 0.04, '#aeb6c0').add('metal', GEO.box, -0.27, -0.12, -0.12, 0.05, 0.28, 0.2, '#aeb6c0').add('metal', GEO.box, 0.27, -0.12, -0.12, 0.05, 0.28, 0.2, '#aeb6c0')
      .add('metal', GEO.box, 0, 0.16, -0.28, 0.56 * big, 0.06, 0.05, gold);
    if (o.crest) H.add('fur', GEO.box, 0, 0.42, 0.0, 0.06, 0.2, 0.5, o.crest).add('fur', GEO.cone3, 0, 0.35, 0.34, 0.08, 0.34, 0.1, o.crest, 1.9, 0, 0);
  }
  if (GR.head) {
    const g = GR.head, c = g.c, sl = GSLOT[g.t];
    if (g.t === 0) H.add('cloth', GEO.cyl8, 0, 0.2, 0, 0.58 * big, 0.05, 0.6 * big, c).add('metal', GEO.fsph, 0, 0.2, -0.29, 0.07, 0.07, 0.05, gold);
    else if (g.t === 1) H.add('cloth', GEO.fsph2, 0, 0.13, 0.02, 0.6 * big, 0.4, 0.6 * big, c).add('cloth', GEO.box, 0, 0.17, -0.3, 0.5 * big, 0.05, 0.1, shade(c, 0.7)).add('cloth', GEO.cone3, 0, 0.1, 0.34, 0.12, 0.3, 0.1, shade(c, 0.8), 1.9, 0, 0);
    else if (g.t === 2) H.add('metal', GEO.fsph2, 0, 0.1, 0.01, 0.62 * big, 0.46, 0.62 * big, c).add('metal', GEO.box, 0, 0.0, -0.31, 0.06, 0.3, 0.04, shade(c, 0.85)).add('metal', GEO.box, 0, -0.2, 0.2, 0.5, 0.3, 0.12, shade(c, 0.9));
    else H.add('metal', GEO.fsph2, 0, 0.04, 0, 0.66 * big, 0.66 * big, 0.66 * big, c).add('metal', GEO.box, 0, 0.0, -0.325, 0.4, 0.05, 0.04, '#10131a').add('metal', GEO.box, 0, -0.1, -0.325, 0.05, 0.2, 0.04, shade(c, 0.8)).add('metal', GEO.box, 0, 0.36, -0.02, 0.06, 0.12, 0.5, shade(c, 1.12));
    if (g.q >= 5 && g.t >= 2) H.add('metal', GEO.cone, -0.3, 0.3, 0, 0.1, 0.34, 0.1, gold, 0, 0, 0.5).add('metal', GEO.cone, 0.3, 0.3, 0, 0.1, 0.34, 0.1, gold, 0, 0, -0.5);
  }
  H.into(headG);
  headG.scale.set(1 / BT[1], 1 / BT[2], 1 / BT[3]);
  if (eyesG) for (const e of eyesG) headG.add(e); else headG.add(faceMesh(o, look, big, (OF.helm && look !== 'goblin') || !!GR.head, mats));
  let ptG = null;
  if (ponytail) {
    ptG = pivot(0, 0.12, 0.3); const PT = Parts(kit), hc = hair;
    if (typeof ponytail === 'function') ponytail(PT, hairColour(o)); else {
    for (let i = 0; i < 4; i++) PT.add('fur', GEO.fsph2, 0, -0.06 - i * 0.17, 0.08 + i * 0.03, 0.17 - i * 0.025, 0.24, 0.16 - i * 0.02, hc);
    }
    headG.add(PT.into(ptG));
  }
  ug.add(headG);

  // ----- legs -----
  const mkLeg = (x) => {
    const l = pivot(x, 0.86, 0), P = Parts(kit);
    const paw = look === 'beast' && !GR.boots; dressLeg(P, paw ? Object.assign({}, OF, { boots: 'none' }) : OF, x < 0 ? -1 : 1); if (paw) pawFoot(P, skin);
    if ((look === 'beast' && GR.boots) || look === 'goblin') P.add('metal', GEO.cone4, 0, -0.84, -0.3, 0.14, 0.1, 0.1, '#d8d0b8', -Math.PI / 2, 0, 0);
    return P.into(l);
  };
  const legL = mkLeg(-0.19 * br), legR = mkLeg(0.19 * br);
  if (OF.long) { legL.scale.set(0.9, 1, 0.9); legR.scale.set(0.9, 1, 0.9); }

  // ----- arms: shoulder -> elbow -> hand (two-bone IK drives them) -----
  const aw = 0.2 * br, sx = 0.5 * br + 0.04, armGrow = o.armGrow || 1;
  const mkArm = (side) => {
    const sh = pivot(side * sx, 1.6, 0), el = pivot(0, -ARM_L1, 0), U = Parts(kit), L = Parts(kit);
    raceArmExtras(U, L, look, skin, aw, side);
    if (dressArm(U, L, OF, side, aw, look)) { bonyForearm(L, aw, side); L.add('cloth', GEO.cyl8, 0, -0.08, 0, aw * 1.3, 0.1, aw * 1.3, shade(cloth, 0.6)); }
    if (o.spikes) U.add('metal', GEO.cone4, 0, 0.26, 0, 0.12, 0.3, 0.12, '#cfc9b8').add('metal', GEO.cone4, side * 0.16, 0.14, 0, 0.1, 0.24, 0.1, '#cfc9b8', 0, 0, -side * 0.9);
    if (look === 'orc' || look === 'goblin' || look === 'beast' || look === 'drake') for (let i = -1; i <= 1; i++) L.add('metal', GEO.cone4, i * 0.05, -0.52, -0.08, 0.04, 0.12, 0.04, '#e8e0c8', -2.6, 0, 0);
    if (look === 'undead') L.add('cloth', GEO.cone3, 0.03, -0.25, 0.05, 0.08, 0.3, 0.03, shade(cloth, 0.7), Math.PI, 0, 0.1);
    sh.add(U.into(new THREE.Group()));
    el.add(L.into(new THREE.Group()));
    sh.add(el);
    sh.rotation.order = 'ZXY'; el.rotation.order = 'ZXY';
    return { sh, el };
  };
  const aL = mkArm(-1), aR = mkArm(1), armL = aL.sh, armR = aR.sh;
  if (o.shield && wdef) {
    const SP = Parts(kit);
    SP.add('metal', GEO.fsph2, -0.16, -0.2, -0.02, 0.1, 0.74, 0.6, metalC).add('metal', GEO.fsph2, -0.2, -0.2, -0.02, 0.07, 0.3, 0.26, gold).add('metal', GEO.fsph, -0.24, -0.2, -0.02, 0.11, 0.11, 0.11, emblem)
      .add('metal', GEO.cyl8, -0.16, -0.2, -0.02, 0.76, 0.02, 0.62, gold, 0, 0, Math.PI / 2).add('metal', GEO.box, -0.17, -0.2, -0.02, 0.03, 0.62, 0.06, o.tabard || gold);
    aL.el.add(SP.into(new THREE.Group()));
  }
  if (look === 'drake' || look === 'beast' || look === 'tiefling') {
    var tail = pivot(0, 0.82, 0.22);
    const P = Parts(kit); raceTail(P, look, skin, o.name);
    body.add(P.into(tail));
    tail.rotation.x = 0.3;
  }
  ug.add(armL, armR);
  body.add(legL, legR);

  // ----- weapon rig: the hands follow wp, wp follows the animation -----
  let wp = null, wr = null, wm = null;
  if (wdef) {
    wm = weaponMesh(o.weapon, mats, o.glow, o.wvar);
    wm.position.set(0, -wdef.hy, 0);
    wr = pivot(0, 0, 0); wr.add(wm);
    wp = pivot(0, 0, 0); wp.rotation.order = 'YXZ'; wp.add(wr);
    ug.add(wp);
  }
  // class evolution: tier 2 gives a glowing sigil and ground ring, tier 3 adds a halo, orbiting motes and a light column
  let aura = null;
  const tierN = o.tier || 1;
  if (tierN >= 2 && o.glow) {
    const gc = hexInt(o.glow), au = new THREE.Group(), U = { motes: [] };
    const bm = (op) => new THREE.MeshBasicMaterial({ color: gc, transparent: true, opacity: op, depthWrite: false });
    const sp1 = new THREE.Group(), r1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 6, 36), bm(0.6)); r1.rotation.x = Math.PI / 2; sp1.add(r1); sp1.position.y = 0.06; au.add(sp1); U.r1 = sp1;
    const sp2 = new THREE.Group(), r2 = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.03, 6, 30), bm(0.45)); r2.rotation.x = Math.PI / 2; sp2.add(r2); sp2.position.y = 0.08; au.add(sp2); U.r2 = sp2;
    body.add(mkMesh(GEO.fsph, o.glow, 0.11, 0.11, 0.06, 0, 1.5, -0.3 * br, null, o.glow));
    if (tierN >= 3) {
      const hl = new THREE.Group(), hr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 24), bm(0.85)); hr.rotation.x = Math.PI / 2; hl.add(hr); hl.position.y = 2.42; au.add(hl); U.halo = hl;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.6, 18, 1, true), new THREE.MeshBasicMaterial({ color: gc, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide })); col.position.y = 1.3; au.add(col); U.col = col;
      for (let i = 0; i < 6; i++) { const mo = new THREE.Mesh(GEO.fsph, bm(0.9)); mo.scale.setScalar(0.09); au.add(mo); U.motes.push(mo); }
    }
    au.scale.setScalar(s); g.add(au); au.userData = U; aura = au;
  }
  const m = {
    aura, g, body, bs: s, upper, rig: 'human', mats, sc: s, h: 2.3 * s, shape: 'humanoid', atk: 0, fol: 0, fd: 0.4, s0: 0, combo: 0, akind: 'melee', wtype: wdef ? o.weapon : 'fists',
    parts: { armL, armR, elL: aL.el, elR: aR.el, legL, legR, head: headG, tail, wp, wr, weapon: wm, cape: capeG, ponytail: ptG },
    hand: { sxR: sx, sxL: -sx, sy: 1.6, k: 1, pole: 1, bs: br, shield: !!(o.shield && wdef), robe, left: !!(wdef && wdef.left) },
  };
  m.idle = idleFor(o); m.bodyType = BT[0];
  if (wdef) m.parts.wd = wdef;
  poseIdle(m);
  return m;
}
