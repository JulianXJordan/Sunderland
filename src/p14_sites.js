// ---------- NPC helpers, wilderness sites, dungeon gates, the city ----------
const SITE_CELL = 170, DG_CELL = 600;
const siteCache = new Map(), dgCache = new Map();
const SITE_ADJ = list('Lonely,Weathered,Hushed,Forgotten,Smoky,Windbitten,Broken,Quiet,Mossy,Old');
const SITE_NOUN = { camp: list('Camp,Campfire,Wagon Rest,Tent'), shrine: list('Shrine,Standing Stones,Waystone,Altar'), ruin: list('Ruin,Watchtower,Chapel,Gatehouse') };
const DG_NOUN = {
  crypt: list('Crypt,Barrow,Catacombs,Ossuary'), frozen: list('Icecaves,Glacier Hollow,Frostvault,Rimehold'), inferno: list('Furnace,Cinder Pit,Magma Deeps,Forgeheart'),
  sunken: list('Sunken Temple,Drowned Halls,Flooded Mines,Tidegrave'), overgrown: list('Thornwarren,Overgrowth,Rootdeep,Verdant Maw'), hive: list('Hive,Brood Nest,Chitin Warren,Webdeep'),
  void: list('Sanctum,Riftgate,Starless Spire,Hollow Throne'), tomb: list('Sandvault,Sepulcher,Dune Tomb,Pharaoh’s Rest'),
};
const DG_PRE = list('Marrow,Frostmaw,Ashgrave,Gloomhollow,Veshkar,Thornmire,Dread,Hollowfang,Ebonreach,Skarn,Wyrdstone,Bleakwater,Nightbloom,Karrow,Ghastwick,Oldmourn');
const DG_WEIGHTS = {
  forest: { overgrown: 3, crypt: 2, hive: 1, sunken: 1 }, plains: { crypt: 2, overgrown: 2, tomb: 1, hive: 1 }, desert: { tomb: 4, hive: 2, inferno: 1 },
  tundra: { frozen: 4, crypt: 1, void: 1 }, swamp: { sunken: 3, crypt: 2, hive: 1, overgrown: 1 }, ash: { inferno: 4, void: 1, crypt: 1 }, high: { frozen: 2, void: 2, crypt: 1, inferno: 1 },
};
const DG_MUS = { crypt: 'swamp', frozen: 'tundra', inferno: 'ash', sunken: 'swamp', overgrown: 'forest', hive: 'desert', void: 'high', tomb: 'desert' };
const DG_RACKS = ['Warden', 'Lord', 'Matron', 'Tyrant', 'Keeper', 'Devourer', 'Regent'];

function siteInfo(sx, sz) {
  const key = sx + ',' + sz;
  if (siteCache.has(key)) return siteCache.get(key);
  const rng = new RNG(WORLD_SEED + '|site|' + key);
  let s = null;
  if (rng.chance(0.32)) {
    const x = sx * SITE_CELL + rng.range(28, SITE_CELL - 28), z = sz * SITE_CELL + rng.range(28, SITE_CELL - 28);
    const y = rawH(x, z);
    if (y > WL + 1.0 && !nearTown(x, z, 105) && Math.hypot(x - 40, z - 30) > 60) {
      const type = rng.pick(['camp', 'shrine', 'ruin']);
      s = { key: 's' + key, x, z, y, biome: biomeAt(x, z), type, kind: 'site', name: cap(rng.pick(SITE_ADJ).toLowerCase()) + ' ' + rng.pick(SITE_NOUN[type]) };
    }
  }
  siteCache.set(key, s);
  return s;
}
function dgInfo(cx, cz) {
  const key = cx + ',' + cz;
  if (dgCache.has(key)) return dgCache.get(key);
  const rng = new RNG(WORLD_SEED + '|dg|' + key);
  let d = null;
  const first = cx === 0 && cz === 0;
  if (first || rng.chance(0.6)) {
    let x = 0, z = 0, ok = false;
    for (let k = 0; k < 14 && !ok; k++) {
      if (first) { const a = rng.range(0, TAU), r = rng.range(230, 380); x = Math.cos(a) * r; z = Math.sin(a) * r; }
      else { x = cx * DG_CELL + rng.range(80, DG_CELL - 80); z = cz * DG_CELL + rng.range(80, DG_CELL - 80); }
      ok = rawH(x, z) > WL + 1.4 && !nearTown(x, z, 150);
    }
    if (ok) {
      const biome = biomeAt(x, z), theme = weighted(rng, DG_WEIGHTS[BB(biome)]);
      const pre = rng.pick(DG_PRE), noun = rng.pick(DG_NOUN[theme]);
      const T = BIOMES[theme];
      const shape = rng.pick(['brute', 'beast', 'crawler', 'humanoid', 'wisp']);
      const bossName = rng.pick(DG_RACKS) + ' of ' + pre;
      d = {
        key: 'd' + key, x, z, y: rawH(x, z), biome, theme, kind: 'dungeon', name: pre + ' ' + noun, pre, seed: rng.int(1, 1e9),
        bossFam: { id: 'dgboss', name: bossName, plural: bossName, shape, abil: 'summoner', el: T.el, col: T.col, acc: T.acc, hp: 1, dmg: 1, spd: MSTAT[shape].spd, sc: shape === 'wisp' ? 1.3 : 1.5, seed: rng.int(1, 1e9) },
      };
    }
  }
  dgCache.set(key, d);
  return d;
}
function nearDg(x, z, r) {
  const cx = Math.floor(x / DG_CELL), cz = Math.floor(z / DG_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const d = dgInfo(cx + i, cz + j); if (d && Math.hypot(x - d.x, z - d.z) < r) return d; }
  return null;
}
// dungeons sit two or three levels above the hero; deeper ones (up to 30 chambers) pay out better
function dgLevel(d) { return clamp((G.P && G.P.ch ? G.P.ch.level : 1) + 2 + (hashStr(d.key) & 1), 3, 63); }
function dgRooms(d) { if (d.rooms) return d.rooms; return 3 + Math.floor(Math.pow(new RNG(WORLD_SEED + '|rooms|' + d.key).next(), 1.6) * 27.999); }
function nearestDungeons(px, pz, rad) {
  const out = [], cx = Math.floor(px / DG_CELL), cz = Math.floor(pz / DG_CELL), n = Math.ceil(rad / DG_CELL);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const d = dgInfo(cx + i, cz + j);
    if (d) { const dist = Math.hypot(px - d.x, pz - d.z); if (dist < rad) out.push({ d, dist }); }
  }
  return out.sort((a, b) => a.dist - b.dist);
}
function dgFams(d) {
  const T = BIOMES[d.theme];
  return G.chapterInfo.fams.map((f) => Object.assign({}, f, { name: T.pre + ' ' + f.name, plural: T.pre + ' ' + f.plural, col: T.col, acc: T.acc, el: T.el }));
}

// ----- npc data -----
const NPC_LOOK = {
  guild: { cloth: '#7a2a2a', cape: '#4a1818', armor: true, tag: 'Guildmaster', col: '#ff9a8a' }, mayor: { cloth: '#5a3a7a', cape: '#3a2450', armor: false, tag: 'Mayor', col: '#d9b0ff' },
  priest: { cloth: '#d8d4c4', cape: '#a8a070', armor: false, tag: 'Priest', col: '#fff0b0' }, merchant: { cloth: '#7a5a34', cape: null, armor: false, tag: 'Merchant', col: '#ffd890' },
  smith: { cloth: '#4a4a52', cape: null, armor: true, tag: 'Smith', col: '#c8d0d8', weapon: 'hammer' }, innkeeper: { cloth: '#8a6a4a', cape: null, armor: false, tag: 'Innkeeper', col: '#ffe8a8' },
  armorer: { cloth: '#3a3a44', cape: null, armor: true, tag: 'Armorer', col: '#c8d0d8', weapon: 'hammer' }, board: { cloth: '#5a2a2a', cape: '#3a1818', armor: false, tag: 'Guild Clerk', col: '#ff9a8a' },
  tamer: { cloth: '#4a6a3a', cape: '#2a4020', armor: false, tag: 'Beast Tamer', col: '#b8f0a0', weapon: 'spear' }, scholar: { cloth: '#3a3a7a', cape: '#242450', armor: false, tag: 'Skill Scholar', col: '#b8b8ff', weapon: 'staff' },
  king: { cloth: '#7a1a2a', cape: '#c9a24a', armor: true, tag: 'Sovereign', col: '#ffd45a' }, guard: { cloth: '#4a4a58', cape: '#7a1a2a', armor: true, tag: 'Royal Guard', col: '#c8d0d8', weapon: 'spear' },
  citizen: { cloth: '#6a7a5a', cape: null, armor: false, tag: 'Villager', col: '#c8e8c0' }, wanderer: { cloth: '#6a5a4a', cape: '#3a3028', armor: true, tag: 'Wanderer', col: '#c8e8c0' },
};
const GREET = {
  armorer: ['Plate, mail, leather — everything here has been tested against something that wanted to kill someone.', 'A good fit is worth more than good steel.'],
  board: ['Contracts for the brave and the desperate. Take your pick.', 'The board is full. The adventurers, as always, are not.'],
  tamer: ['Every beast chooses its person. Let us see who chooses you.', 'They will fight for you if you are kind and consistent. Mostly kind.'],
  scholar: ['Knowledge is a weapon you can carry in a pocket. Tomes, rare and strange, for those with coin.', 'Every power was once written down by someone brave or foolish.'],
  king: ['The crown is heavy. The realm is heavier. You have been of great service.', 'My court has few heroes. I would keep the ones I have.'],
  guard: ['Move along, citizen. The crown thanks you.', 'The realm is safe while I stand here.'],
  guild: ['The Guild keeps the roads open. Those who prove themselves get more than coin.', 'You carry yourself like a contract waiting to be signed.'],
  mayor: ['Citizens, merchants, and monsters — all of them want something from this office.', 'I have bounties pinned to this table and no one brave enough to take them.'],
  priest: ['The light still burns here. Come, you look like you carry too much dark.', 'Rest a moment, traveler. Even the faithful bleed.'],
  merchant: ['Fine goods, fair prices, and not one of them cursed. Mostly.', 'Potions, tonics, and the occasional miracle.'],
  smith: ['Steel does not forgive laziness. Neither do I.', 'Bring me coin and I will make you something that hits harder than your luck.'],
  citizen: ['Hm? Oh. You look capable. I could use someone capable.', 'Not many travelers stop here. Do you have a moment?'],
  wanderer: ['Sit, if you like. The fire is free and the news is not.', 'You came a long way to find a stranger by a fire.'],
};
function genCitizen(id, role, withClass) {
  const rng = new RNG(WORLD_SEED + '|cit|' + id);
  const race = rng.pick(RACES), cls = rng.pick(CLASSES);
  const g = GREET[role] || GREET.citizen;
  return { id, name: genName(rng, race.style), raceId: race.id, clsId: withClass ? cls.id : null, role, greet: rng.pick(g), seed: WORLD_SEED + '|k|' + id, persona: role };
}
function npcLabelSpec(d) {
  const L = NPC_LOOK[d.role] || null, st = npcQuestState ? npcQuestState(d) : 'none';
  const mark = st === 'turnin' ? '? ' : st === 'offer' ? '! ' : '';
  const tag = d.role === 'companion' ? CLS_BY_ID[d.clsId].n : L ? L.tag : 'Citizen';
  return { text: mark + d.name + ' • ' + tag, color: st === 'turnin' || st === 'offer' ? '#ffd45a' : d.role === 'companion' ? '#a8e8ff' : L ? L.col : '#f4e8c8' };
}
function addNpc(b, data, px, pz, faceX, faceZ) {
  const t = b.t, race = RACE_BY_ID[data.raceId] || RACES[0], cls = data.clsId ? CLS_BY_ID[data.clsId] : null;
  const L = NPC_LOOK[data.role] || {};
  const y = heightAt(px, pz);
  const m = buildHumanoid(Object.assign(cls ? heroOptsRC(race, cls) : { skin: race.skin, cloth: L.cloth || '#8a6a4a', sc: race.sc, weapon: L.weapon || null, rid: race.id, armor: L.armor !== undefined ? L.armor : false, hair: shade(race.skin, 0.4), cape: L.cape || null, hs: hashStr(data.id || data.name || 'x') % 5, hood: !!L.hood, tabard: L.tabard || null }, { name: data.name, role: data.role, idle: ROLE_IDLE[data.role] || (IDLES.includes(data.persona) ? data.persona : undefined) }));
  m.g.position.set(px, y, pz);
  m.g.rotation.y = Math.atan2(-(faceX - px), -(faceZ - pz));
  b.group.add(m.g);
  data.loc = { x: px, z: pz, name: t.name, tkey: t.key, biome: t.biome, kind: t.kind };
  const spec = npcLabelSpec(data), lb = labelSprite(spec.text, spec.color);
  lb.position.set(px, y + 2.6 * race.sc + 0.4, pz);
  b.group.add(lb);
  b.npcs.push({ data, mesh: m, x: px, z: pz, y, label: lb });
}
function refreshNpcLabels() {
  for (const [k, b] of TOWNS) for (const n of b.npcs) {
    if (n.gone) continue;
    const spec = npcLabelSpec(n.data), sp = labelSprite(spec.text, spec.color);
    n.label.material.map = sp.material.map; n.label.material.needsUpdate = true;
  }
}
const polar = (t, a, r) => [t.x + Math.cos(a) * r, t.z + Math.sin(a) * r];

// ----- wilderness sites -----
function buildSite(s) {
  const rng = new RNG(WORLD_SEED + '|bsite|' + s.key), g = new THREE.Group(), items = [];
  const y = s.y, tone = { desert: '#b89a62', tundra: '#8a96a0', swamp: '#5a6a48', ash: '#4a3a34', high: '#7a7a78', forest: '#5a4a38', plains: '#6a5a40' }[BB(s.biome)];
  const add = (geo, x, yy, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(s.x + x, y + yy, s.z + z, sx, sy, sz, rx, ry, rz), c: typeof col === 'string' ? C(col) : col });
  if (s.type === 'camp') {
    for (let i = 0; i < 2; i++) { const a = i * 2.4 + 0.6; add(GEO.cone4, Math.cos(a) * 6, 1.4, Math.sin(a) * 6, 4.2, 3, 4.2, jit(rng, C('#8a7a5a'), 0.12), 0, a + 0.8, 0); }
    for (let i = 0; i < 4; i++) add(GEO.cyl, Math.cos(i * 1.6) * 1.1, 0.3, Math.sin(i * 1.6) * 1.1, 0.3, 1.5, 0.3, '#4a3426', 1.2, i * 1.6, 0.3);
    add(GEO.box, -3, 0.5, 4, 1.2, 1, 1.2, '#6a4a30'); add(GEO.box, -4.2, 0.4, 3.4, 1, 0.8, 1, '#7a5a38');
  } else if (s.type === 'shrine') {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(GEO.box, Math.cos(a) * 6, 1.8, Math.sin(a) * 6, 1.1, 3.6 + rng.range(0, 1.4), 0.9, jit(rng, C(tone), 0.1), 0, a, rng.range(-0.1, 0.1)); }
    add(GEO.cyl, 0, 0.4, 0, 2.6, 0.8, 2.6, '#7a7a78'); add(GEO.box, 0, 2, 0, 0.9, 3.2, 0.9, '#8a8a88', 0, 0.4, 0);
  } else {
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; add(GEO.cyl, Math.cos(a) * 6.5, 1.8, Math.sin(a) * 6.5, 1.3, 3.6 - rng.range(0, 1.8), 1.3, jit(rng, C(tone), 0.12)); }
    add(GEO.box, 0, 4.2, -7.2, 7, 0.9, 1.4, tone); add(GEO.cyl, -3.2, 2, -7.2, 1.2, 4, 1.2, tone); add(GEO.cyl, 3.2, 2, -7.2, 1.2, 4, 1.2, tone);
    add(GEO.box, 5, 0.5, 4, 2.4, 1, 1.2, '#7a7468', 0, 0.4, 0.15);
  }
  g.add(propMesh(items));
  const flame = new THREE.Mesh(s.type === 'camp' ? GEO.cone : GEO.ico, new THREE.MeshBasicMaterial({ color: s.type === 'camp' ? 0xffa040 : 0x9ad8ff }));
  flame.position.set(s.x, y + (s.type === 'camp' ? 1.1 : 3.6), s.z); flame.scale.set(0.9, 1.6, 0.9);
  g.add(flame);
  const sign = labelSprite(s.name, '#e8e0b8'); sign.position.set(s.x, y + 8, s.z); sign.scale.set(7, 1.3, 1); g.add(sign);
  const b = { t: s, group: g, npcs: [], flame };
  const d = genCitizen(s.key + ':w', 'wanderer', true);
  const a = rng.range(0, TAU), nx = s.x + Math.cos(a) * 3.2, nz = s.z + Math.sin(a) * 3.2;
  addNpc(b, d, nx, nz, s.x, s.z);
  return b;
}
function updateSites(px, pz) {
  const cx = Math.floor(px / SITE_CELL), cz = Math.floor(pz / SITE_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const s = siteInfo(cx + i, cz + j);
    if (!s || TOWNS.has(s.key)) continue;
    if (Math.hypot(px - s.x, pz - s.z) < 200) { const b = buildSite(s); TOWNS.set(s.key, b); G.world.add(b.group); }
  }
}

// ----- dungeon gates -----
const DGB = new Map();
function buildGate(d) {
  const g = new THREE.Group(), T = BIOMES[d.theme], y = d.y, items = [];
  setPropPalette(d.theme);
  const st = C(T.g[1]), dk = C(T.g[0]);
  const add = (geo, x, yy, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(d.x + x, y + yy, d.z + z, sx, sy, sz, rx, ry, rz), c: col });
  add(GEO.box, -5, 5, 0, 2.6, 10, 2.6, st); add(GEO.box, 5, 5, 0, 2.6, 10, 2.6, st); add(GEO.box, 0, 10.4, 0, 13.6, 2.2, 3, dk);
  add(GEO.cone4, -5, 11.6, 0, 3, 3, 3, dk, 0, Math.PI / 4, 0); add(GEO.cone4, 5, 11.6, 0, 3, 3, 3, dk, 0, Math.PI / 4, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; add(GEO.cone4, Math.cos(a) * 14, 2, Math.sin(a) * 14, 1.6, 4.5 + (i % 3), 1.6, dk, 0, a, 0); }
  add(GEO.box, 0, 0.3, 4.5, 8, 0.6, 5, dk);
  g.add(propMesh(items));
  const done = G.dgDone.has(d.key);
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(8, 9.4), new THREE.MeshBasicMaterial({ color: hexInt(done ? '#2a2a2a' : T.acc), transparent: true, opacity: done ? 0.45 : 0.55, side: THREE.DoubleSide, depthWrite: false }));
  portal.position.set(d.x, y + 4.8, d.z);
  g.add(portal);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 360, 10, 1, true), new THREE.MeshBasicMaterial({ color: hexInt(T.acc), transparent: true, opacity: done ? 0.0 : 0.26, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  beam.position.set(d.x, y + 180, d.z);
  if (!done) g.add(beam);
  const lb = labelSprite((done ? '' : 'Lv ' + dgLevel(d) + ' • ' + dgRooms(d) + ' chambers • ') + d.name + (done ? ' (cleared)' : ''), done ? '#9aa0a0' : T.acc);
  lb.position.set(d.x, y + 15, d.z); lb.scale.set(9, 1.7, 1); g.add(lb);
  const pack = { id: 'dg:' + d.key, kind: 'dungeon', dg: d, x: d.x, z: d.z, theme: d.theme, level: dgLevel(d), rooms: dgRooms(d), fams: dgFams(d), bossFam: d.bossFam, boss: false, elite: false, comp: [0, 1, 2], fam: dgFams(d)[0] };
  g.rotation.y = 0;
  return { group: g, portal, pack, d };
}
function updateGates(px, pz, dt) {
  const cx = Math.floor(px / DG_CELL), cz = Math.floor(pz / DG_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const d = dgInfo(cx + i, cz + j);
    if (!d || DGB.has(d.key)) continue;
    if (Math.hypot(px - d.x, pz - d.z) < 420) { const b = buildGate(d); DGB.set(d.key, b); G.world.add(b.group); }
  }
  for (const [k, b] of DGB) if (Math.hypot(px - b.d.x, pz - b.d.z) > 560) { G.world.remove(b.group); DGB.delete(k); }
}
function clearGates() { for (const [k, b] of DGB) G.world.remove(b.group); DGB.clear(); }
function gateProximity(P) {
  if (G.graceT > 0) return null;
  for (const [k, b] of DGB) {
    if (G.dgDone.has(b.d.key)) continue;
    b.portal.material.opacity = 0.45 + Math.sin(G.time * 3) * 0.12;
    if (Math.hypot(P.pos.x - b.d.x, P.pos.z - b.d.z) < 6.5) { b.pack.level = dgLevel(b.d); return b.pack; }
  }
  return null;
}

// ----- the city -----
function buildCity(t, tier) {
  tier = tier || 3;
  const b = { t, group: null, npcs: [], flame: null };
  const rng = new RNG(WORLD_SEED + '|city|' + t.key), g = new THREE.Group(), items = [];
  const B = t.biome, y = t.y;
  const stone = { desert: '#c8aa78', tundra: '#a8b4be', swamp: '#7a806a', ash: '#6a5a58', high: '#9a9a96', forest: '#a8a090', plains: '#b8b0a0' }[BB(B)];
  const roofs = { desert: '#a8603a', tundra: '#5a6a7a', swamp: '#4a5a3a', ash: '#5a3030', high: '#4a4a56', forest: '#7a3a2a', plains: '#8a3a30' }[BB(B)];
  const wallC = { desert: '#d8bc8a', tundra: '#dcd0c0', swamp: '#9a8a68', ash: '#7a6a62', high: '#b4b0a6', forest: '#c8aa80', plains: '#d4bc94' }[BB(B)];
  const accent = rng.pick(['#b03030', '#2f5fb0', '#b08a2a', '#6a2fb0', '#2f9a6a']);
  b.group = g;
  setPropPalette(B);
  const add = (geo, x, yy, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(t.x + x, yy, t.z + z, sx, sy, sz, rx, ry, rz), c: typeof col === 'string' ? jit(rng, C(col), 0.06) : col });
  // walls and gates
  const WR = 100, NW = 32;
  for (let i = 0; i < NW; i++) {
    const a = (i / NW) * TAU, x = Math.cos(a) * WR, z = Math.sin(a) * WR, gh = heightAt(t.x + x, t.z + z);
    const ang = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    if (Math.abs(angDiff(a, ang)) < 0.1) continue;
    add(GEO.box, x, gh + 3.2, z, 20.8, 11, 3, stone, 0, -a + Math.PI / 2, 0);
    add(GEO.box, x, gh + 9.0, z, 21.6, 1.2, 4, stone, 0, -a + Math.PI / 2, 0);
  }
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const a = k * Math.PI / 2 + s * 0.12, x = Math.cos(a) * WR, z = Math.sin(a) * WR, gh = heightAt(t.x + x, t.z + z);
    add(GEO.cyl, x, gh + 8, z, 7, 19, 7, stone); add(GEO.cone, x, gh + 20.5, z, 8.4, 6, 8.4, roofs);
  }
  // roads and plaza
  add(GEO.box, 0, y + 0.07, 0, 196, 0.14, 8, '#80725e'); add(GEO.box, 0, y + 0.07, 0, 8, 0.14, 196, '#80725e');
  add(GEO.cyl, 0, y + 0.1, 0, 36, 0.2, 36, '#8c8272');
  // fountain with brazier
  add(GEO.cyl, 0, y + 0.6, 0, 9, 1.2, 9, '#9a9a96'); add(GEO.cyl, 0, y + 1.0, 0, 7.2, 0.6, 7.2, '#3a7a9a'); add(GEO.cyl, 0, y + 2.2, 0, 1.6, 4, 1.6, '#aaa8a0'); add(GEO.cyl, 0, y + 4.4, 0, 3.2, 0.5, 3.2, '#8a8a88');
  // districts
  const aG = -Math.PI / 2, aT = Math.PI / 2, aTv = Math.PI, aM = 0, aB = Math.PI * 1.25;
  const hall = (a, r, w, h, d, wc, rc, tall) => {
    const [x, z] = polar({ x: 0, z: 0 }, a, r), ry = -a + Math.PI / 2;
    if (typeof manorItems === 'function') { manorItems(items, t.x + x, y, t.z + z, w, h + 0.4, d, ry, wc, rc, new RNG(t.key + '|hall|' + a), { stone: true, tallRoof: 1.2 + (tall || 0) * 0.08, chimney: false }); return; }
    add(GEO.box, x, y + h / 2 - 0.4, z, w, h + 0.8, d, wc, 0, ry, 0); add(GEO.cone4, x, y + h + 2.2, z, w * 1.38, 5 + (tall || 0), d * 1.38, rc, 0, ry + Math.PI / 4, 0);
    const fx = x - Math.cos(a) * (d / 2 + 0.2), fz = z - Math.sin(a) * (d / 2 + 0.2);
    add(GEO.box, fx, y + 1.8, fz, 3.4, 3.6, 0.4, '#3a2a20', 0, ry, 0);
  };
  hall(aG, 52, 24, 11, 15, wallC, '#7a2a2a'); // guild hall
  hall(aT, 52, 17, 9, 17, '#e4dfd0', '#c8c0a0', 4); // temple
  const [tx, tz] = polar({ x: 0, z: 0 }, aT, 52);
  add(GEO.cone, tx, y + 26, tz, 3.2, 20, 3.2, '#d8d0b0'); add(GEO.sph, tx, y + 18, tz, 7, 7, 7, '#e8d890');
  hall(aTv, 50, 17, 7, 12, wallC, roofs); // tavern
  hall(aB, 68, 22, 7, 11, '#8a8478', '#4a4a56'); // barracks
  // market stalls
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
    const [x, z] = [44 + r * 9, -14 + i * 7], awn = rng.pick(['#b03030', '#2f5fb0', '#b08a2a', '#2f9a6a', '#8a3fb0']);
    add(GEO.box, x, y + 0.6, z, 2.4, 1.2, 4.4, '#6a4a30'); add(GEO.box, x, y + 2.9, z, 3.2, 0.3, 5.0, awn, 0, 0, 0.22 * (r ? -1 : 1)); add(GEO.cyl, x, y + 1.5, z - 2.3, 0.2, 3, 0.2, '#4a3426'); add(GEO.cyl, x, y + 1.5, z + 2.3, 0.2, 3, 0.2, '#4a3426');
  }
  // houses
  const skipX = []; cityExtras(t, tier, add, g, b, null, skipX);
  const skip = [aG, aT, aTv, aM, aB].concat(skipX);
  let placed = 0, tries = 0;
  while (placed < 30 && tries++ < 300) {
    const a = rng.range(0, TAU), r = rng.range(48, 88);
    if (skip.some((s) => Math.abs(angDiff(a, s)) < 0.34 && r < 84) || Math.abs(Math.sin(a * 2)) < 0.09) continue;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, w = rng.range(6, 9), d = rng.range(5.5, 8), h = rng.range(4, 6.5), ry = -a + Math.PI / 2;
    if (typeof manorItems === 'function') { const hr = new RNG(t.key + '|ch|' + placed); manorItems(items, t.x + x, y, t.z + z, w, h + 0.5, d, ry, jit(hr, C(wallC), 0.08), jit(hr, C(roofs), 0.08), hr, { stone: BB(B) === 'desert' || BB(B) === 'high' || hr.chance(0.3) }); }
    else { add(GEO.box, x, y + h / 2 - 0.5, z, w, h + 1, d, wallC, 0, ry, 0); add(GEO.cone4, x, y + h + 1.6, z, w * 1.5, 3.2, d * 1.5, roofs, 0, ry + Math.PI / 4, 0);
    add(GEO.box, x - Math.cos(a) * (d / 2 + 0.05), y + 1.1, z - Math.sin(a) * (d / 2 + 0.05), 1.4, 2.2, 0.2, '#3a2a20', 0, ry, 0); }
    placed++;
  }
  // banners
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, [x, z] = polar({ x: 0, z: 0 }, a, 20); add(GEO.cyl, x, y + 4, z, 0.3, 8, 0.3, '#4a3426'); add(GEO.box, x, y + 6.2, z, 0.1, 3, 1.6, accent, 0, -a, 0); }
  const cmesh = propMesh(items, true); g.add(cmesh); if (typeof flushHouseGlow === 'function') flushHouseGlow(g);
  const flame = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: 0xffa040 }));
  flame.position.set(t.x, y + 5.4, t.z); flame.scale.set(1.2, 2.2, 1.2); g.add(flame);
  const name = labelSprite(settlementName(t, tier), '#ffe8a8'); name.position.set(t.x, y + 24, t.z); name.scale.set(12, 2.2, 1); g.add(name);
  [[aG, 'Guild Hall', '#ff9a8a'], [aT, 'Temple', '#fff0b0'], [aTv, 'The Gilded Tankard', '#ffd890'], [aM, 'Market', '#ffd890']].forEach(([a, tx2, c]) => {
    const [x, z] = polar(t, a, a === aM ? 46 : 52), s = labelSprite(tx2, c); s.position.set(x, y + (a === aM ? 7 : 15), z); s.scale.set(7, 1.3, 1); g.add(s);
  });
  b.flame = flame;
  const at = (a, r) => polar(t, a, r);
  const put = (d, a, r) => { const [x, z] = at(a, r); addNpc(b, d, x, z, t.x, t.z); };
  putEnvoys(put, t, 2, [aG - 0.45, aG + 1.1], 22);
  put(genCitizen(t.key + ':guild', 'guild', true), aG, 33);
  put(genCitizen(t.key + ':mayor', 'mayor', false), aG + 0.55, 14);
  put(genCitizen(t.key + ':priest', 'priest', false), aT, 33);
  put(genCitizen(t.key + ':merchant', 'merchant', false), aM, 33);
  put(genCitizen(t.key + ':smith', 'smith', false), aM + 0.35, 33);
  { const d = genCitizen(t.key + ':inn', 'innkeeper', false); d.innkeeper = true; d.greet = 'The Gilded Tankard has a bed, a bowl, and a very good fire. What will it be?'; put(d, aTv, 31); }
  for (let i = 0; i < 2; i++) {
    const id = t.key + ':' + i;
    if (G.recruited.has(id)) continue;
    const d = genCompanion(WORLD_SEED, id, G.chapterInfo); d.role = 'companion';
    put(d, Math.PI * 0.75 + i * 1.7 + rng.range(-0.2, 0.2), 20 + i * 5);
  }
  for (let i = 0; i < 4; i++) put(genCitizen(t.key + ':c' + i, 'citizen', false), rng.range(0, TAU), rng.range(24, 30));
  if (G.riseKey === t.key) { G.riseKey = null; b.riseMesh = cmesh; b.riseY = y; b.riseT = 0; cmesh.scale.y = 0.02; cmesh.position.y = y * 0.98; for (const n of b.npcs) { n.mesh.g.visible = false; n.label.visible = false; } }
  return b;
}
