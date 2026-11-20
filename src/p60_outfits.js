// ---------- outfits: layered medieval clothing — tunics, gambesons, mail, plate, robes, cloaks, furs ----------
// ----- garment shapes -----
function arcPanel(arc, segs, flare) { // a curved strip of cloth: width 1 (along the arc), height 1, slight flare at the hem
  const P = [], th = 0.06, R = 1 / arc;
  const pt = (u, v, o) => { const a = (u - 0.5) * arc, w = 1 + (0.5 - v) * flare, r = R + o; return [Math.sin(a) * r * w, v - 0.5, -(Math.cos(a) * r - R) - 0]; };
  for (let i = 0; i < segs; i++) {
    const u0 = i / segs, u1 = (i + 1) / segs;
    for (const o of [0, th]) { const a = pt(u0, 0, o), b = pt(u1, 0, o), c = pt(u1, 1, o), d = pt(u0, 1, o); if (o === 0) P.push(...a, ...b, ...c, ...a, ...c, ...d); else P.push(...a, ...c, ...b, ...a, ...d, ...c); }
    const a0 = pt(u0, 0, 0), b0 = pt(u1, 0, 0), a1 = pt(u0, 0, th), b1 = pt(u1, 0, th); P.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0);
  }
  for (const u of [0, 1]) { const a = pt(u, 0, 0), b = pt(u, 1, 0), c = pt(u, 1, th), d = pt(u, 0, th); P.push(...a, ...b, ...c, ...a, ...c, ...d); }
  for (let i = 0; i < P.length; i += 3) P[i + 2] -= 0.0;
  return flatGeo(P);
}
function outfitGeos() {
  GEO.panel = arcPanel(1.1, 5, 0.18);
  GEO.flatPanel = arcPanel(0.3, 2, 0.05);
  GEO.flare = loftGeo([{ y: 0.5, w: 0.4, d: 0.4 }, { y: 0.1, w: 0.44, d: 0.44 }, { y: -0.5, w: 0.5, d: 0.5 }], 12, 0.9);
  GEO.band = loftGeo([{ y: 0.5, w: 0.48, d: 0.48 }, { y: -0.5, w: 0.5, d: 0.5 }], 12, 0.85);
  GEO.cuirass = loftGeo([{ y: -0.5, w: 0.44, d: 0.42 }, { y: -0.15, w: 0.48, d: 0.46, f: 1.1 }, { y: 0.2, w: 0.5, d: 0.48, f: 1.16 }, { y: 0.42, w: 0.48, d: 0.42 }, { y: 0.5, w: 0.36, d: 0.32 }], 12, 0.62);
  GEO.pauldron = loftGeo([{ y: 0.5, w: 0.14, d: 0.14 }, { y: 0.3, w: 0.42, d: 0.4 }, { y: 0.0, w: 0.5, d: 0.48 }, { y: -0.3, w: 0.5, d: 0.5 }, { y: -0.5, w: 0.47, d: 0.47 }], 10, 0.9);
  GEO.robeSkirt = loftGeo([{ y: 0.5, w: 0.36, d: 0.34 }, { y: 0.2, w: 0.4, d: 0.38 }, { y: -0.2, w: 0.45, d: 0.42 }, { y: -0.5, w: 0.5, d: 0.47 }], 14, 0.9);
  { let g = new THREE.TorusGeometry(0.36, 0.14, 5, 12); if (g.index && g.toNonIndexed) g = g.toNonIndexed(); const P = Array.from(g.attributes.position.array); for (let i = 0; i < P.length; i += 3) { const y = P[i + 1]; P[i + 1] = P[i + 2]; P[i + 2] = -y; } GEO.cowl = flatGeo(P); }
  GEO.pouch = loftGeo([{ y: 0.5, w: 0.4, d: 0.3 }, { y: 0.3, w: 0.5, d: 0.42 }, { y: -0.35, w: 0.5, d: 0.45 }, { y: -0.5, w: 0.42, d: 0.36 }], 8, 0.55);
}
{ const ig = initGeo; initGeo = function () { ig(); try { outfitGeos(); } catch (e) { GEO.panel = GEO.flatPanel = GEO.box; GEO.flare = GEO.band = GEO.robeSkirt = GEO.cyl8; GEO.cuirass = GEO.chest; GEO.pauldron = GEO.fsph2; GEO.cowl = GEO.fsph2; GEO.pouch = GEO.box; } }; }
// ----- colour: muted, earthy, like worn cloth -----
function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b), f = (v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'); return '#' + f(A[0] + (B[0] - A[0]) * t) + f(A[1] + (B[1] - A[1]) * t) + f(A[2] + (B[2] - A[2]) * t); }
function mute(c, k) { return mix(c, '#5e5446', k === undefined ? 0.42 : k); }
const LINEN = ['#d2c6a8', '#c8bc9c', '#bfb49a', '#d8ccb0'], LEATHER = ['#5e4230', '#6a4a32', '#4e3a2a', '#73523a'], WOOL = ['#5a6070', '#6a5a48', '#4a5a4a', '#705848', '#5a4a5a', '#48505a', '#7a6a50', '#6a3a32'];
// ----- archetypes, after the references: peasant tunic, traveller's cloak, merchant robes, rogue leathers, gambeson,
// archer's jerkin, sellsword mail, scale, plate, wizard robes, battlemage, ranger leathers, barbarian furs, knight's surcoat, noble dress
const OUTFIT = {
  peasant: { top: 'tunic', skirt: 'knee', sleeves: 'rolled', belt: 'rope', boots: 'wrap', pouches: 1 },
  traveler: { top: 'tunic', skirt: 'knee', sleeves: 'long', belt: 'leather', boots: 'tall', cloak: 'long', mantle: 'cowl', satchel: true, hood: true },
  merchant: { top: 'robe', long: true, sleeves: 'wide', belt: 'sash', boots: 'shoes', mantle: 'capelet', trim: true, pouches: 1, rich: true },
  smith: { top: 'tunic', skirt: 'short', sleeves: 'rolled', belt: 'leather', boots: 'tall', apron: true, gloves: 'leather' },
  rogue: { top: 'leather', skirt: 'split', sleeves: 'long', belt: 'heavy', boots: 'tall', bracer: 'wrap', gloves: 'fingerless', hood: true, mask: true, straps: true, pouches: 2, dark: true },
  gambeson: { top: 'gambeson', skirt: 'knee', sleeves: 'quilted', belt: 'leather', boots: 'tall', bracer: 'leather', pouches: 1 },
  ranger: { top: 'jerkin', skirt: 'split', sleeves: 'long', belt: 'leather', boots: 'tall', bracer: 'leather', gloves: 'leather', cloak: 'short', mantle: 'cowl', fur: true, pouches: 1 },
  mail: { top: 'mail', skirt: 'mail', sleeves: 'mail', belt: 'leather', boots: 'tall', bracer: 'leather', gloves: 'leather', coif: true, pauldron: 'leather' },
  knight: { top: 'mail', skirt: 'mail', sleeves: 'mail', belt: 'leather', boots: 'plate', bracer: 'plate', gloves: 'gauntlet', surcoat: true, pauldron: 'plate', greaves: true },
  plate: { top: 'cuirass', skirt: 'mail', sleeves: 'mail', belt: 'leather', boots: 'plate', bracer: 'plate', gloves: 'gauntlet', pauldron: 'plate', greaves: true, tassets: true },
  wizard: { top: 'robe', long: true, sleeves: 'wide', belt: 'sash', boots: 'shoes', mantle: 'capelet', trim: true, pouches: 1 },
  battlemage: { top: 'robe', long: true, sleeves: 'long', belt: 'heavy', boots: 'tall', mantle: 'capelet', pauldron: 'plate', bracer: 'plate', trim: true, chestplate: true },
  priest: { top: 'robe', long: true, sleeves: 'wide', belt: 'sash', boots: 'shoes', mantle: 'capelet', surcoat: true, trim: true },
  druid: { top: 'tunic', skirt: 'split', long: false, sleeves: 'long', belt: 'rope', boots: 'wrap', mantle: 'fur', hood: true, bracer: 'wrap', pouches: 2, cloak: 'tattered' },
  barbarian: { top: 'bare', skirt: 'fur', sleeves: 'bare', belt: 'heavy', boots: 'fur', bracer: 'leather', mantle: 'fur', straps: true, pauldron: 'fur' },
  gladiator: { top: 'bare', skirt: 'strips', sleeves: 'bare', belt: 'heavy', boots: 'wrap', bracer: 'leather', pauldron: 'plate1', greaves: true, straps: true },
  duelist: { top: 'coat', skirt: 'tails', sleeves: 'long', belt: 'sash', boots: 'folded', gloves: 'leather', trim: true, cloak: 'half' },
  monk: { top: 'tunic', skirt: 'knee', sleeves: 'rolled', belt: 'sash', boots: 'wrap', bracer: 'wrap', mantle: 'scarf' },
  tinker: { top: 'leather', skirt: 'short', sleeves: 'rolled', belt: 'heavy', boots: 'tall', apron: true, gloves: 'leather', pouches: 3, straps: true },
  noble: { top: 'coat', long: true, sleeves: 'long', belt: 'sash', boots: 'folded', mantle: 'fur', trim: true, rich: true, gloves: 'leather' },
  guard: { top: 'gambeson', skirt: 'mail', sleeves: 'quilted', belt: 'leather', boots: 'tall', bracer: 'leather', surcoat: true, coif: true },
  scale: { top: 'scale', skirt: 'mail', sleeves: 'mail', belt: 'heavy', boots: 'tall', bracer: 'plate', gloves: 'leather', pauldron: 'plate' },
  deckhand: { top: 'tunic', skirt: 'short', sleeves: 'rolled', belt: 'sash', boots: 'folded', mantle: 'scarf' },
};
const ROLE_OUTFIT = { citizen: ['peasant', 'peasant', 'traveler', 'smith'], merchant: ['merchant'], smith: ['smith'], armorer: ['smith', 'gambeson'], guard: ['guard'], captain: ['knight'], king: ['noble'], mayor: ['noble'], priest: ['priest'], scholar: ['wizard'], tamer: ['ranger'], innkeeper: ['peasant'], tavern: ['peasant'], board: ['gambeson'], shipwright: ['deckhand'], arenamaster: ['gladiator'] };
const CLASS_OUTFIT = { Warrior: 'mail', Knight: 'knight', Barbarian: 'barbarian', Duelist: 'duelist', Ronin: 'gambeson', Rogue: 'rogue', Ranger: 'ranger', Archer: 'ranger', Monk: 'monk', Bouncer: 'gambeson', Mage: 'wizard', Pyromancer: 'wizard', Cryomancer: 'wizard', Stormcaller: 'wizard', Necromancer: 'wizard', Warlock: 'wizard', Cleric: 'priest', Paladin: 'plate', Druid: 'druid', Shaman: 'druid', Bard: 'duelist', Alchemist: 'tinker', Artificer: 'tinker', Hunter: 'ranger', Gladiator: 'gladiator', Reaver: 'barbarian', Sentinel: 'plate', Spellblade: 'battlemage', Witch: 'druid', Dragoon: 'scale', Corsair: 'duelist', Trickster: 'rogue', Inquisitor: 'knight', Geomancer: 'wizard', Chronomancer: 'wizard' };
function outfitFor(o, look, br) {
  const seed = hashStr(String(o.name || '') + (o.cloth || '') + (o.skin || '')) >>> 0, pick = (l) => l[seed % l.length];
  let key = o.outfit || (o.role && ROLE_OUTFIT[o.role] ? pick(ROLE_OUTFIT[o.role]) : null) || (o.clsN && CLASS_OUTFIT[o.clsN]) || (o.robe ? 'wizard' : o.armor ? 'mail' : 'peasant');
  const GR = o.gear || {};
  // what is actually worn overrides the class look: plate, mail, leather or cloth on the chest
  if (GR.torso) { const t = GR.torso.t; if (t === 3 && !OUTFIT[key].long) key = key === 'knight' ? 'knight' : 'plate'; else if (t === 2 && !OUTFIT[key].long && !['knight', 'plate', 'scale'].includes(key)) key = 'mail'; }
  const F = Object.assign({ key }, OUTFIT[key] || OUTFIT.peasant);
  if (GR.torso && GR.torso.t === 3 && F.long) { F.chestplate = true; F.pauldron = 'plate'; }
  if (GR.arms) { F.bracer = GR.arms.t >= 3 ? 'plate' : GR.arms.t >= 1 ? 'leather' : F.bracer; if (GR.arms.t >= 3) F.gloves = 'gauntlet'; }
  if (GR.legs && GR.legs.t >= 3) F.greaves = true;
  if (GR.boots) F.boots = GR.boots.t >= 3 ? 'plate' : GR.boots.t === 0 ? 'shoes' : F.boots === 'plate' ? 'tall' : F.boots === 'wrap' || F.boots === 'shoes' ? 'tall' : F.boots;
  // palette
  const base = o.cloth || '#665544', dark = F.dark;
  F.main = dark ? mix(base, '#1e1c22', 0.62) : F.rich ? mute(base, 0.2) : mute(base, 0.45);
  F.second = dark ? '#2a262a' : F.rich ? mix(base, '#2a1e2a', 0.45) : pick(WOOL);
  F.shirt = dark ? '#3a3438' : pick(LINEN);
  F.leather = dark ? '#2e2420' : LEATHER[(seed >>> 3) % LEATHER.length];
  F.pants = dark ? '#262228' : mix(pick(WOOL), '#3a3430', 0.35);
  F.metal = o.armor || F.top === 'cuirass' ? '#a8b0ba' : '#9aa2ac';
  F.trimC = F.rich || F.key === 'wizard' || F.key === 'priest' ? '#c9a24a' : shade(F.main, 1.35);
  F.fur = F.fur || F.mantle === 'fur' || F.skirt === 'fur' ? mix(o.hair || '#6a5440', '#8a7458', 0.5) : null;
  if (o.tabard) { F.surcoat = true; F.surC = o.tabard; } else F.surC = F.rich ? F.main : shade(base, 0.85);
  if (o.cape) { F.cloak = F.cloak || 'long'; F.cloakC = o.cape; } else F.cloakC = dark ? '#221e22' : mix(F.second, '#3a3028', 0.4);
  const okc = (c) => (typeof c === 'string' && c[0] === '#' ? c : null);
  if (GR.torso) F.topC = okc(GR.torso.c); if (GR.legs && okc(GR.legs.c)) F.pants = mix(GR.legs.c, F.pants, 0.3); if (GR.boots) F.bootC = okc(GR.boots.c); if (GR.arms) F.bracerC = okc(GR.arms.c); if (GR.waist) F.beltC = okc(GR.waist.c);
  F.helm = key === 'knight' || key === 'plate' || (['mail', 'scale', 'guard'].includes(key) && seed % 2 === 0);
  F.emblem = o.emblem || '#c9a24a'; F.br = br; F.look = look; F.skin = o.skin; F.skinD = shade(o.skin, 0.78); F.robe = !!F.long;
  if (o.hood) F.hood = true;
  if (['tiefling', 'drake', 'crystal', 'undine', 'fey', 'giant'].includes(look) && F.key !== 'rogue') F.hood = false; if (look === 'undead') { F.cloak = F.cloak === 'long' ? 'tattered' : F.cloak; }
  return F;
}
// ----- dressing: torso -----
function dressTorso(T, F, BT5) {
  const br = F.br, top = F.top, fz = -0.235 * br; // front surface of the chest
  const M = F.topC || F.main;
  const metal = (c) => (F.topC && (top === 'cuirass' || top === 'scale') ? F.topC : c || F.metal);
  if (BT5) T.add(top === 'bare' ? 'skin' : 'cloth', GEO.fsph2, 0, 1.1, -0.1, 0.66 * br, 0.56, 0.6 * br, top === 'bare' ? F.skin : F.shirt);
  // the body underneath: shirt or bare skin
  const bare = top === 'bare';
  T.add(bare ? 'skin' : 'cloth', GEO.chest, 0, 1.41, 0, 0.8 * br, 0.62, 0.47 * br, bare ? F.skin : F.shirt).add(bare ? 'skin' : 'cloth', GEO.abdomen, 0, 1.0, 0, 0.6 * br, 0.46, 0.38 * br, bare ? F.skin : shade(F.shirt, 0.9));
  T.add('skin', GEO.cyl8, 0, 1.76, 0, 0.2, 0.16, 0.2, F.skinD);
  if (bare) { T.add('skin', GEO.box, 0, 1.47, fz - 0.005, 0.02, 0.22, 0.01, F.skinD); for (const s of [-1, 1]) T.add('skin', GEO.box, s * 0.15 * br, 1.5, fz + 0.01, 0.22 * br, 0.03, 0.01, F.skinD, 0, 0, s * -0.12); }
  // the main garment
  if (top === 'tunic' || top === 'robe' || top === 'coat' || top === 'gambeson' || top === 'jerkin' || top === 'leather') {
    const slot = top === 'jerkin' || top === 'leather' ? 'leather' : 'cloth', c = top === 'jerkin' || top === 'leather' ? (F.topC || F.leather) : M, k = top === 'gambeson' ? 1.09 : 1.05;
    T.add(slot, GEO.chest, 0, 1.41, 0, 0.8 * br * k, 0.62, 0.47 * br * k, c).add(slot, GEO.abdomen, 0, 1.0, 0, 0.6 * br * k, 0.46, 0.38 * br * k, shade(c, 0.95));
    if (top === 'tunic') { T.add('cloth', GEO.cone3, 0, 1.6, fz * k - 0.012, 0.18, 0.24, 0.02, F.shirt, Math.PI, 0, 0); for (let i = 0; i < 3; i++) T.add('cloth', GEO.box, 0, 1.64 - i * 0.07, fz * k - 0.02, 0.12, 0.012, 0.01, F.leather, 0, 0, i % 2 ? 0.4 : -0.4); }
    if (top === 'gambeson') { for (let i = -2; i <= 2; i++) T.add('cloth', GEO.box, i * 0.11 * br, 1.3, fz * 1.09 - 0.012 + Math.abs(i) * 0.012, 0.012, 0.7, 0.012, shade(c, 0.7)); T.add('cloth', GEO.band, 0, 1.72, 0, 0.36, 0.12, 0.32, shade(c, 0.9)); T.add('cloth', GEO.box, 0.05, 1.4, fz * 1.09 - 0.02, 0.02, 0.5, 0.012, shade(c, 0.6)); }
    if (top === 'jerkin' || top === 'leather') { T.add('leather', GEO.box, 0.06, 1.3, fz * 1.06 - 0.012, 0.025, 0.66, 0.012, shade(c, 0.6)); for (let i = 0; i < 4; i++) T.add('metal', GEO.fsph, 0.1, 1.55 - i * 0.14, fz * 1.06 - 0.015, 0.035, 0.035, 0.02, '#b8a070'); if (F.fur) for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; tuft(T, 'fur', Math.cos(a) * 0.24 * br, 1.7, Math.sin(a) * 0.2 * br, a, 0.7, 0.1, 0.2, 0.05, i % 2 ? F.fur : shade(F.fur, 1.2)); } }
    if (top === 'robe' || top === 'coat') { for (const s of [-1, 1]) T.add('cloth', GEO.box, s * 0.06, 1.3, fz * 1.05 - 0.012, 0.05, 0.7, 0.012, F.trimC); T.add('cloth', GEO.band, 0, 1.72, 0, 0.36, 0.12, 0.32, F.trimC); if (top === 'coat') for (const s of [-1, 1]) T.add('cloth', GEO.cone3, s * 0.12, 1.58, fz * 1.05 - 0.02, 0.16, 0.3, 0.02, shade(c, 0.75), 0, 0, Math.PI + s * 0.35); }
  } else if (top === 'mail' || top === 'scale') {
    const c = top === 'scale' ? metal('#8a8a7a') : F.metal;
    T.add('mail', GEO.chest, 0, 1.41, 0, 0.8 * br * 1.07, 0.62, 0.47 * br * 1.07, c).add('mail', GEO.abdomen, 0, 1.0, 0, 0.6 * br * 1.08, 0.46, 0.38 * br * 1.08, shade(c, 0.95));
    T.add('mail', GEO.band, 0, 1.73, 0, 0.36, 0.1, 0.32, c);
    if (top === 'scale') for (let r = 0; r < 5; r++) for (let i = -3; i <= 3; i++) T.add('metal', GEO.cone4, i * 0.075 * br + (r % 2) * 0.037, 1.62 - r * 0.11, fz * 1.12 - 0.02 + Math.abs(i) * 0.014, 0.075, 0.12, 0.02, shade(c, 0.95 + (r % 2) * 0.12), Math.PI, Math.PI / 4, 0);
  } else if (top === 'cuirass') {
    const c = metal(F.metal);
    T.add('mail', GEO.abdomen, 0, 1.0, 0, 0.6 * br * 1.08, 0.46, 0.38 * br * 1.08, F.metal);
    T.add('metal', GEO.cuirass, 0, 1.42, 0, 0.86 * br, 0.64, 0.54 * br, c).add('metal', GEO.box, 0, 1.38, fz * 1.18 - 0.02, 0.025, 0.5, 0.02, shade(c, 1.15));
    for (let i = 0; i < 3; i++) T.add('metal', GEO.band, 0, 1.1 - i * 0.09, 0, (0.66 - i * 0.02) * br, 0.1, (0.46 - i * 0.01) * br, shade(c, 0.92 + (i % 2) * 0.1));
    T.add('metal', GEO.band, 0, 1.71, 0, 0.42, 0.12, 0.38, shade(c, 1.05)).add('metal', GEO.fsph, -0.14 * br, 1.66, fz * 1.15, 0.04, 0.04, 0.02, F.emblem).add('metal', GEO.fsph, 0.14 * br, 1.66, fz * 1.15, 0.04, 0.04, 0.02, F.emblem);
  }
  if (BT5 && !bare) { // a big belly is covered by whatever is worn over it
    const lc = top === 'mail' || top === 'scale' || top === 'cuirass' ? ['mail', F.metal] : top === 'jerkin' || top === 'leather' ? ['leather', F.topC || F.leather] : ['cloth', M];
    T.add(lc[0], GEO.fsph2, 0, 1.1, -0.1, 0.69 * br, 0.58, 0.63 * br, lc[1]);
  }
  if (F.chestplate) { const c = F.topC || F.metal; T.add('metal', GEO.cuirass, 0, 1.44, 0, 0.84 * br, 0.5, 0.52 * br, c); }
  // surcoat / tabard over the top, emblem on the chest
  if (F.surcoat) {
    const c = F.surC, zf = (top === 'cuirass' ? fz * 1.2 : fz * 1.1) - 0.02;
    T.add('cloth', GEO.flatPanel, 0, 1.2, zf, 0.46 * br, 0.95, 0.5, c).add('cloth', GEO.flatPanel, 0, 1.2, -zf, 0.46 * br, 0.95, 0.5, shade(c, 0.85), 0, Math.PI, 0);
    T.add('metal', GEO.box, 0, 1.42, zf - 0.03, 0.16, 0.16, 0.02, F.emblem, 0, 0, Math.PI / 4).add('cloth', GEO.box, 0, 1.42, zf - 0.025, 0.24, 0.24, 0.015, shade(c, 0.7), 0, 0, Math.PI / 4);
    T.add('cloth', GEO.box, 0, 0.74, zf, 0.46 * br * 0.95, 0.035, 0.03, F.trimC);
  }
  // apron
  if (F.apron) { T.add('leather', GEO.flatPanel, 0, 1.08, fz * 1.12 - 0.03, 0.5 * br, 0.95, 0.5, F.leather).add('leather', GEO.box, 0, 1.58, fz * 1.1 - 0.035, 0.36, 0.03, 0.01, shade(F.leather, 0.7)); for (const s of [-1, 1]) T.add('leather', GEO.box, s * 0.15, 1.72, -0.05, 0.03, 0.3, 0.2, shade(F.leather, 0.8), 0.4, 0, 0); }
  // belts, sashes and what hangs from them
  const bc = F.beltC || F.leather, by = 0.8;
  if (F.belt === 'rope') { T.add('cloth', GEO.band, 0, by, 0, 0.64 * br, 0.05, 0.44 * br, '#b8a478'); T.add('cloth', GEO.cyl8, 0.12, by - 0.14, fz - 0.01, 0.025, 0.26, 0.025, '#b8a478', 0, 0, 0.1).add('cloth', GEO.cyl8, 0.16, by - 0.12, fz - 0.01, 0.025, 0.22, 0.025, '#b8a478', 0, 0, -0.1); }
  else if (F.belt === 'sash') { const c = F.rich ? F.trimC : F.second; T.add('cloth', GEO.band, 0, by + 0.02, 0, 0.66 * br, 0.15, 0.46 * br, c); T.add('cloth', GEO.flatPanel, -0.2 * br, by - 0.22, fz + 0.03, 0.12, 0.4, 0.4, c, 0, 0.5, 0.08); }
  else { const hv = F.belt === 'heavy'; T.add('leather', GEO.band, 0, by, 0, 0.66 * br, hv ? 0.13 : 0.09, 0.46 * br, bc).add('metal', GEO.box, 0, by, fz * 1.12 - 0.02, hv ? 0.13 : 0.1, hv ? 0.11 : 0.08, 0.03, '#b8a070').add('metal', GEO.box, 0, by, fz * 1.12 - 0.035, hv ? 0.07 : 0.05, hv ? 0.06 : 0.04, 0.02, shade(bc, 0.6)); if (hv) T.add('leather', GEO.band, 0, by - 0.1, 0, 0.7 * br, 0.06, 0.5 * br, shade(bc, 0.8), 0, 0, 0.12); }
  for (let i = 0; i < (F.pouches || 0); i++) { const a = [-2.1, 2.3, 0.3][i] || 2.6, x = Math.cos(a) * 0.33 * br, z = Math.sin(a) * 0.24 * br; T.add('leather', GEO.pouch, x, by - 0.1, z, 0.12, 0.14, 0.08, shade(F.leather, 1.1 - i * 0.1), 0, -a + Math.PI / 2, 0).add('metal', GEO.fsph, x * 1.06, by - 0.06, z * 1.12, 0.03, 0.03, 0.02, '#b8a070'); }
  if (F.straps) for (const s of [-1, 1]) T.add('leather', GEO.box, 0, 1.36, fz * 1.12 - 0.01 * (s + 2), 0.95 * br, 0.06, 0.015, shade(F.leather, s > 0 ? 1 : 0.85), 0, 0, s * 0.72);
  if (F.straps) T.add('metal', GEO.fsph, 0, 1.36, fz * 1.12 - 0.04, 0.07, 0.07, 0.03, '#b8a070');
  if (F.satchel) { T.add('leather', GEO.box, 0, 1.3, fz * 1.12 - 0.015, 0.95 * br, 0.05, 0.015, F.leather, 0, 0, -0.75).add('leather', GEO.pouch, 0.36 * br, 0.86, -0.04, 0.12, 0.26, 0.3, shade(F.leather, 1.15), 0, Math.PI / 2, 0).add('leather', GEO.box, 0.37 * br, 0.94, -0.04, 0.13, 0.12, 0.31, shade(F.leather, 0.85)); }
  // shoulders and neck: capelet, fur, cowl, scarf
  if (F.mantle === 'capelet') { const c = F.rich ? F.second : shade(F.main, 0.85); T.add('cloth', GEO.flare, 0, 1.6, 0, 1.06 * br, 0.34, 0.66 * br, c).add('cloth', GEO.band, 0, 1.44, 0, 1.08 * br, 0.04, 0.68 * br, F.trimC); }
  else if (F.mantle === 'fur') { const c = F.fur || '#7a6650'; T.add('fur', GEO.cowl, 0, 1.68, 0, 0.82 * br, 0.3, 0.62 * br, c); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; tuft(T, 'fur', Math.cos(a) * 0.4 * br, 1.62, Math.sin(a) * 0.3 * br, a, -0.6, 0.14, 0.28, 0.06, i % 2 ? c : shade(c, 1.25)); } }
  else if (F.mantle === 'cowl') T.add('cloth', GEO.cowl, 0, 1.72, 0, 0.66, 0.28, 0.6, F.cloakC || F.second);
  else if (F.mantle === 'scarf') { const c = F.second; T.add('cloth', GEO.cowl, 0, 1.73, 0, 0.56, 0.2, 0.5, c).add('cloth', GEO.flatPanel, 0.1, 1.42, fz - 0.03, 0.1, 0.42, 0.3, c, -0.05, 0, 0.08); }
  // a long robe or coat skirt hangs from the waist to the ankles
  if (F.long) {
    const c = F.topC && !F.chestplate ? F.topC : F.main, coat = top === 'coat';
    T.add('cloth', GEO.robeSkirt, 0, 0.42, 0, 0.98 * br, 0.86, 0.78 * br, coat ? shade(c, 0.9) : c).add('cloth', GEO.band, 0, 0.03, 0, 0.98 * br * 1.01, 0.06, 0.78 * br * 1.01, F.trimC);
    if (coat || F.trim) T.add('cloth', GEO.box, 0, 0.42, -0.36 * br, 0.08, 0.8, 0.02, coat ? shade(c, 0.6) : F.trimC, 0.22, 0, 0);
  }
}
// ----- dressing: legs, with the skirt panels that swing with each stride -----
function dressLeg(P, F, side) {
  const pants = F.pants, br = F.br, plate = F.greaves || F.boots === 'plate';
  P.add(F.skirt === 'mail' || F.top === 'cuirass' ? 'mail' : 'cloth', GEO.thigh, 0, -0.22, 0, 0.32, 0.47, 0.32, F.skirt === 'mail' && !F.long ? shade(F.metal, 0.9) : pants).add('cloth', GEO.calf, 0, -0.62, 0, 0.26, 0.42, 0.27, shade(pants, 0.85));
  // skirt panels: front, outer, back
  const skirtL = { short: 0.36, knee: 0.52, split: 0.46, mail: 0.42, fur: 0.4, strips: 0.42, tails: 0.72 }[F.skirt];
  if (skirtL && !F.long) {
    const c = F.skirt === 'mail' ? F.metal : F.skirt === 'fur' ? F.fur || '#7a6650' : F.skirt === 'strips' ? F.leather : F.top === 'jerkin' || F.top === 'leather' ? F.topC || F.leather : F.topC || F.main;
    const slot = F.skirt === 'mail' ? 'mail' : F.skirt === 'fur' ? 'fur' : F.skirt === 'strips' || F.top === 'jerkin' || F.top === 'leather' ? 'leather' : 'cloth';
    const L = skirtL, y = 0.06 - L / 2, gambe = F.top === 'gambeson';
    const panels = F.skirt === 'tails' ? [[0, 0.21, Math.PI, 0.4, -0.12, 0]] : F.skirt === 'strips' ? [[0, -0.2, 0, 0.12, 0.08, 0], [side * 0.1, -0.18, 0, 0.12, 0.08, 0], [side * 0.2, 0, side * Math.PI / 2, 0.12, 0, side * 0.1], [0, 0.2, Math.PI, 0.12, -0.08, 0]]
      : [[side * 0.02, -0.2, 0, 0.38, 0.1, 0], [side * 0.2, 0, side * Math.PI / 2, 0.34, 0, side * 0.12], [side * 0.02, 0.2, Math.PI, 0.38, -0.1, 0]];
    for (const [x, z, ry, w, rx, rz] of panels) {
      P.add(slot, GEO.panel, x, y, z, w, L, 0.5, c, rx, ry, rz);
      if (F.skirt !== 'fur' && F.skirt !== 'mail' && F.skirt !== 'strips') P.add('cloth', GEO.box, x + Math.sin(ry) * 0.012, y - L / 2 + 0.03, z + Math.cos(ry) * -0.012 * Math.sign(z || 1), w * 0.98, 0.03, 0.06, F.trimC, rx, ry, rz);
      if (gambe) for (let i = 1; i < 3; i++) P.add('cloth', GEO.box, x, y + L / 2 - i * L / 3, z, w * 0.97, 0.012, 0.065, shade(c, 0.7), rx, ry, rz);
      if (F.skirt === 'fur') for (let i = 0; i < 3; i++) P.add('fur', GEO.cone3, x + (i - 1) * w * 0.3 * Math.cos(ry), y - L / 2 - 0.04, z + (i - 1) * w * 0.3 * Math.sin(ry), 0.1, 0.14, 0.04, shade(c, 1.15), Math.PI, ry, 0);
    }
    if (F.tassets) P.add('metal', GEO.panel, side * 0.04, -0.12, -0.2, 0.3, 0.26, 0.5, F.topC || F.metal, 0.12, 0, 0).add('metal', GEO.box, side * 0.04, -0.25, -0.215, 0.3, 0.02, 0.03, shade(F.topC || F.metal, 1.2), 0.12, 0, 0);
  }
  // knees and shins
  if (plate) { const c = F.topC || F.metal; P.add('metal', GEO.calf, 0, -0.6, -0.02, 0.29, 0.38, 0.3, c).add('metal', GEO.pauldron, 0, -0.43, -0.1, 0.2, 0.16, 0.14, shade(c, 1.1), -Math.PI / 2, 0, 0).add('metal', GEO.box, 0, -0.6, -0.16, 0.02, 0.3, 0.02, shade(c, 1.2)); }
  else if (F.skirt === 'knee' || F.top === 'gambeson') P.add('leather', GEO.fsph2, 0, -0.43, -0.1, 0.2, 0.13, 0.1, shade(pants, 0.8));
  // footwear
  const bcol = F.bootC || F.leather, b = F.boots;
  if (b === 'none') {}
  else if (b === 'plate') { const c = F.bootC || F.topC || F.metal; P.add('metal', GEO.boot, 0, -0.78, -0.07, 0.32, 0.2, 0.48, c); for (let i = 0; i < 3; i++) P.add('metal', GEO.band, 0, -0.76, -0.12 - i * 0.07, 0.3, 0.02, 0.06, shade(c, 1.15), Math.PI / 2, 0, 0); P.add('metal', GEO.band, 0, -0.68, 0, 0.31, 0.06, 0.31, shade(c, 0.9)); }
  else if (b === 'shoes') P.add('leather', GEO.boot, 0, -0.8, -0.06, 0.28, 0.15, 0.44, bcol);
  else if (b === 'wrap') { P.add('leather', GEO.boot, 0, -0.8, -0.06, 0.28, 0.16, 0.44, shade(bcol, 0.9)); for (let i = 0; i < 4; i++) P.add('cloth', GEO.band, 0, -0.7 + i * 0.075, 0, 0.27, 0.035, 0.28, '#b8ac90', 0, 0, (i % 2 ? 0.2 : -0.2)); }
  else if (b === 'fur') { const c = F.fur || '#7a6650'; P.add('fur', GEO.boot, 0, -0.78, -0.06, 0.32, 0.2, 0.47, shade(c, 0.8)).add('fur', GEO.limb, 0, -0.66, 0, 0.3, 0.2, 0.3, c); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; tuft(P, 'fur', Math.cos(a) * 0.14, -0.56, Math.sin(a) * 0.14, a, -0.9, 0.08, 0.16, 0.04, shade(c, 1.2)); } P.add('leather', GEO.band, 0, -0.62, 0, 0.3, 0.04, 0.3, F.leather); }
  else { // tall boots: shaft, a turned-down cuff on 'folded', two buckled straps
    P.add('leather', GEO.boot, 0, -0.78, -0.06, 0.31, 0.2, 0.47, bcol).add('leather', GEO.limb, 0, -0.6, 0, 0.29, 0.36, 0.29, bcol).add('leather', GEO.boot, 0, -0.865, -0.06, 0.33, 0.05, 0.49, '#2a2018');
    if (b === 'folded') P.add('leather', GEO.flare, 0, -0.42, 0, 0.36, 0.12, 0.36, shade(bcol, 1.2)); else P.add('leather', GEO.band, 0, -0.44, 0, 0.3, 0.05, 0.3, shade(bcol, 0.8));
    for (const y of [-0.55, -0.67]) P.add('leather', GEO.band, 0, y, 0, 0.3, 0.03, 0.3, shade(bcol, 0.7)).add('metal', GEO.box, side * 0.13, y, -0.02, 0.03, 0.04, 0.05, '#b8a070');
  }
}
// ----- dressing: arms (upper arm U, forearm L) -----
function dressArm(U, L, F, side, aw, look) {
  const sv = F.sleeves, c = F.topC && (sv === 'long' || sv === 'quilted') ? F.topC : sv === 'mail' ? F.metal : F.top === 'jerkin' || F.top === 'leather' ? F.shirt : F.top === 'robe' || F.top === 'coat' ? F.topC || F.main : F.top === 'gambeson' ? F.topC || F.main : F.shirt;
  const skinU = sv === 'bare', slot = sv === 'mail' ? 'mail' : skinU ? 'skin' : 'cloth', col = skinU ? F.skin : c;
  U.add(slot, GEO.limb, 0, -0.2, 0, aw * (sv === 'quilted' ? 1.3 : 1.18), 0.44, aw * (sv === 'quilted' ? 1.3 : 1.18), col).add(slot, GEO.deltoid, side * 0.01, -0.03, 0, aw * 1.55, aw * 1.75, aw * 1.5, col);
  if (sv === 'quilted') for (let i = 1; i < 4; i++) U.add('cloth', GEO.band, 0, -0.06 - i * 0.09, 0, aw * 1.32, 0.012, aw * 1.32, shade(col, 0.7));
  // pauldrons
  const pd = F.pauldron;
  if (pd === 'plate' || (pd === 'plate1' && side > 0)) { const m = F.topC || F.metal; U.add('metal', GEO.pauldron, side * 0.05, 0.05, 0, aw * 2.45, aw * 1.8, aw * 2.3, m); for (let i = 0; i < 2; i++) U.add('metal', GEO.band, side * 0.035, -0.08 - i * 0.07, 0, aw * (2.15 - i * 0.18), 0.07, aw * (2.05 - i * 0.18), shade(m, 0.9 + i * 0.12)); U.add('metal', GEO.band, side * 0.05, 0.02, 0, aw * 2.85, 0.02, aw * 2.65, F.trimC === '#c9a24a' ? '#c9a24a' : shade(m, 1.25)); }
  else if (pd === 'leather') U.add('leather', GEO.pauldron, side * 0.04, 0.04, 0, aw * 2.2, aw * 1.5, aw * 2.1, F.leather);
  else if (pd === 'fur') { const fc = F.fur || '#7a6650'; for (let i = 0; i < 5; i++) tuft(U, 'fur', side * 0.05 + Math.cos((i / 5) * TAU) * aw * 0.7, 0.08, Math.sin((i / 5) * TAU) * aw * 0.7, (i / 5) * TAU, 0.2, 0.08, 0.2, 0.05, i % 2 ? fc : shade(fc, 1.2)); }
  // sleeves below the elbow
  L.add(slot, GEO.fsph2, 0, 0, 0, aw * 1.1, aw * 1.1, aw * 1.1, shade(col, 0.95));
  const bony = look === 'undead' && !F.greaves && F.top !== 'cuirass';
  if (!bony) {
    if (sv === 'long' || sv === 'quilted') L.add('cloth', GEO.limb, 0, -0.17, 0, aw * 1.12, 0.36, aw * 1.12, col).add('cloth', GEO.band, 0, -0.34, 0, aw * 1.3, 0.05, aw * 1.3, shade(col, 0.8));
    else if (sv === 'mail') L.add('skin', GEO.limb, 0, -0.17, 0, aw * 1.0, 0.36, aw * 1.0, F.skin).add('mail', GEO.flare, 0, -0.08, 0, aw * 1.3, 0.16, aw * 1.3, F.metal);
    else if (sv === 'wide') L.add('cloth', GEO.limb, 0, -0.17, 0, aw * 1.05, 0.36, aw * 1.05, col).add('cloth', GEO.flare, 0, -0.24, 0, aw * 2.4, 0.4, aw * 2.2, col).add('cloth', GEO.band, 0, -0.44, 0, aw * 2.42, 0.04, aw * 2.22, F.trimC);
    else L.add('skin', GEO.limb, 0, -0.17, 0, aw * 1.0, 0.36, aw * 1.0, F.skin);
    if (sv === 'rolled') L.add('cloth', GEO.band, 0, -0.04, 0, aw * 1.3, 0.08, aw * 1.3, F.shirt);
  }
  // bracers / vambraces
  const br = F.bracer, bc = F.bracerC;
  if (br === 'leather') L.add('leather', GEO.limb, 0, -0.24, 0, aw * 1.3, 0.22, aw * 1.3, bc || F.leather).add('leather', GEO.band, 0, -0.2, 0, aw * 1.34, 0.02, aw * 1.34, shade(bc || F.leather, 0.6)).add('leather', GEO.band, 0, -0.29, 0, aw * 1.34, 0.02, aw * 1.34, shade(bc || F.leather, 0.6));
  else if (br === 'plate') { const m = bc || F.topC || F.metal; L.add('metal', GEO.limb, 0, -0.22, 0, aw * 1.35, 0.27, aw * 1.35, m).add('metal', GEO.pauldron, 0, 0.0, 0.05, aw * 1.3, aw * 1.1, aw * 1.1, shade(m, 1.1), Math.PI / 2, 0, 0); }
  else if (br === 'wrap') for (let i = 0; i < 4; i++) L.add('cloth', GEO.band, 0, -0.14 - i * 0.06, 0, aw * 1.18, 0.03, aw * 1.18, '#b8ac90', 0, 0, i % 2 ? 0.25 : -0.25);
  // hands and gloves
  const gl = F.gloves, hand = gl === 'gauntlet' ? 'metal' : gl === 'leather' || gl === 'fingerless' ? 'leather' : 'skin', hc = gl === 'gauntlet' ? F.topC || F.metal : gl ? shade(F.leather, 0.85) : F.skin;
  if (!bony) {
    L.add(hand, GEO.hand, 0, -0.42, -0.01, aw * 1.12, aw * 1.6, aw * 0.8, hc).add(hand, GEO.box, -side * 0.07, -0.37, -0.06, aw * 0.28, 0.12, aw * 0.3, shade(hc, 0.85), 0, 0, side * 0.4);
    if (gl === 'fingerless') L.add('skin', GEO.box, 0, -0.5, -0.05, aw * 1.0, 0.06, aw * 0.4, F.skin);
    if (gl === 'gauntlet') L.add('metal', GEO.flare, 0, -0.33, 0, aw * 1.55, 0.1, aw * 1.5, shade(hc, 1.1));
  }
  return bony;
}
// ----- the cloak: a curved length of wool that swings from the shoulders -----
function dressCloak(ug, F, kit, br) {
  if (!F.cloak) return null;
  const g = pivot(0, 1.72, 0.24 * br), C = Parts(kit), c = F.cloakC, Lh = F.cloak === 'short' || F.cloak === 'half' ? 0.85 : 1.45, w = (F.cloak === 'half' ? 0.55 : 0.95) * br;
  const ox = F.cloak === 'half' ? -0.2 * br : 0;
  C.add('cloth', GEO.panel, ox, -Lh / 2, 0.06, w, Lh, 0.7, c, 0, Math.PI, 0).add('cloth', GEO.panel, ox, -Lh / 2 + 0.02, 0.03, w * 0.96, Lh * 0.96, 0.7, shade(c, 0.7), 0, Math.PI, 0);
  if (F.cloak === 'tattered') for (let i = 0; i < 7; i++) C.add('cloth', GEO.cone3, ox + (i - 3) * w * 0.14, -Lh - 0.06 - (i % 2) * 0.08, 0.1 + Math.abs(i - 3) * 0.04, 0.14, 0.2 + (i % 3) * 0.06, 0.03, c, Math.PI, 0, 0);
  else C.add('cloth', GEO.box, ox, -Lh + 0.03, 0.1 + 0.08, w * 0.92, 0.04, 0.03, F.trimC === '#c9a24a' ? '#c9a24a' : shade(c, 0.6));
  C.add('cloth', GEO.cowl, 0, 0.02, -0.18, 0.84 * br, 0.26, 0.56 * br, shade(c, 1.08)).add('metal', GEO.fsph, -0.22 * br, -0.02, -0.4, 0.08, 0.08, 0.05, '#b8a070').add('metal', GEO.fsph, 0.22 * br, -0.02, -0.4, 0.08, 0.08, 0.05, '#b8a070');
  ug.add(C.into(g)); return g;
}
// ----- the head: masks and mail coifs -----
function dressHead(H, F, big, helm) {
  if (F.mask) H.add('cloth', GEO.fsph2, 0, -0.17, -0.05, 0.52 * big, 0.3, 0.52 * big, F.dark ? '#2a262a' : F.second);
  if (F.coif && !helm && !F.hood) H.add('mail', GEO.fsph2, 0, 0.06, 0.02, 0.6 * big, 0.66 * big, 0.6 * big, F.metal).add('mail', GEO.band, 0, -0.36, 0.02, 0.5, 0.2, 0.48, F.metal);
}
// heroes carry their class into the outfit; townsfolk their role
{
  const hr = heroOptsRC;
  heroOptsRC = function (race, cls) { const r = hr(race, cls); r.clsN = cls.n; r.arch = cls.arch; return r; };
}
