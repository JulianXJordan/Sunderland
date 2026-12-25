// ---------- living towns: quests grow a settlement from hamlet to kingdom; shops, tavern, guild post, tamer ----------
const TIER_N = ['Hamlet', 'Village', 'Town', 'City', 'Kingdom'];
const TIER_Q = [0, 3, 8, 16, 30]; // quests completed for a settlement to reach each tier
const TIER_NEW = [
  '', 'A merchant sets up shop and a well is dug.', 'An armory, a guild post and a tavern are raised, and the market opens.',
  'Stone walls rise around the settlement. It now boasts a guild hall, temple, skill shop and tamer.', 'A royal keep towers over the city. The realm has a king.',
];
function townBaseTier(t) { return t.city ? 3 : t.hamlet ? 0 : 1; }
function repTier(n) { let k = 0; for (let i = 1; i < 5; i++) if (n >= TIER_Q[i]) k = i; return k; }
function townRep(key) { return (G.townRep && G.townRep[key]) || 0; }
function townTier(t) { return Math.max(townBaseTier(t), repTier(townRep(t.key))); }
function townByKey(key) { const p = String(key).split(',').map(Number); return p.length === 2 && !p.some(isNaN) ? townInfo(p[0], p[1]) : null; }
function tierOfKey(key) { const t = townByKey(key); return t ? townTier(t) : 1; }
// called when a quest from a settlement's own people is finished
function townRepAdd(key) {
  const t = townByKey(key); if (!t) return;
  G.townRep = G.townRep || {};
  const before = townTier(t);
  G.townRep[key] = townRep(key) + 1;
  const after = townTier(t);
  if (after > before) growTown(t, after);
  else { const nx = Math.max(after + 1, 1); if (nx <= 4 && repTier(townRep(key)) <= after) toast(t.name + ': ' + (TIER_Q[nx] - townRep(key)) + ' more quest' + (TIER_Q[nx] - townRep(key) === 1 ? '' : 's') + ' until it becomes a ' + TIER_N[nx].toLowerCase() + '.'); }
}
function growTown(t, tier) {
  G.riseKey = t.key;
  const b = TOWNS.get(t.key); if (b) { G.world.remove(b.group); TOWNS.delete(t.key); }
  setTimeout(() => banner(t.name + ' is now a ' + TIER_N[tier].toLowerCase(), TIER_NEW[tier], 5200), 400);
  sfx('level');
}
function settlementName(t, tier) { return tier >= 4 ? 'Kingdom of ' + t.name : tier === 3 ? 'City of ' + t.name : tier === 2 ? t.name + ' Town' : tier === 1 ? t.name + ' Village' : t.name + ' Hamlet'; }
function settlementReport(t) {
  const tier = townTier(t), rep = townRep(t.key);
  let s = t.name + ' is a ' + TIER_N[tier].toLowerCase() + '. ' + rep + ' quest' + (rep === 1 ? ' has' : 's have') + ' been finished for its people.';
  if (tier < 4) s += ' At ' + TIER_Q[tier + 1] + ' it will grow into a ' + TIER_N[tier + 1].toLowerCase() + ': ' + TIER_NEW[tier + 1];
  else s += ' It cannot grow further. The crown is yours to keep safe.';
  return s;
}
// ----- shared building helper -----
const BLD = { desert: ['#d8bc8a', '#a8603a'], tundra: ['#cdbfae', '#6a7a8a'], swamp: ['#8a7a58', '#4a5a3a'], ash: ['#6a5a52', '#4a3030'], high: ['#a8a49a', '#5a5a62'], forest: ['#b89a72', '#7a4a32'], plains: ['#c8b08a', '#8a4a3a'] };
function shopBuilding(items, t, a, r, w, h, d, wall, roof, awn) {
  const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, y = t.y, ry = -a + Math.PI / 2;
  if (typeof manorItems === 'function') { manorItems(items, x, y, z, w, h + 0.5, d, ry, wall, roof, new RNG(t.key + '|sb|' + a), { chimney: false }); if (awn) items.push({ geo: GEO.box, m: mat(x - Math.cos(a) * (d / 2 + 0.9), y + 2.9, z - Math.sin(a) * (d / 2 + 0.9), w * 0.8, 0.16, 1.8, -0.25, ry, 0), c: C(awn) }); return [x, z]; }
  items.push({ geo: GEO.box, m: mat(x, y + h / 2 - 0.5, z, w, h + 1, d, 0, ry, 0), c: C(wall) });
  items.push({ geo: GEO.cone4, m: mat(x, y + h + 1.4, z, w * 1.5, 3, d * 1.5, 0, ry + Math.PI / 4, 0), c: C(roof) });
  const fx = x - Math.cos(a) * (d / 2 + 0.06), fz = z - Math.sin(a) * (d / 2 + 0.06);
  items.push({ geo: GEO.box, m: mat(fx, y + 1.1, fz, 1.5, 2.2, 0.2, 0, ry, 0), c: C('#3a2a20') });
  if (awn) items.push({ geo: GEO.box, m: mat(x - Math.cos(a) * (d / 2 + 0.9), y + 2.6, z - Math.sin(a) * (d / 2 + 0.9), w * 0.8, 0.2, 1.8, 0, ry, 0.0), c: C(awn) });
  return [x, z];
}
function tag(g, t, x, z, hgt, text, col) { const s = labelSprite(text, col || '#ffe8a8'); s.position.set(x, t.y + hgt, z); s.scale.set(6.5, 1.2, 1); g.add(s); }
function newNpcData(t, role, suffix, withClass) { const d = genCitizen(t.key + ':' + suffix, role, withClass); return d; }
function townProps(items, t, tier, rng) {
  const y = t.y;
  items.push({ geo: GEO.cyl, m: mat(t.x, y + 0.15, t.z, 3.2, 0.3, 3.2), c: C('#5a5a58') });
  for (let i = 0; i < 4; i++) items.push({ geo: GEO.cyl, m: mat(t.x + Math.cos(i * 1.6) * 0.8, y + 0.5, t.z + Math.sin(i * 1.6) * 0.8, 0.28, 1.4, 0.28, 0.9, i * 1.6, 0.4), c: C('#4a3426') });
  if (tier >= 1) { items.push({ geo: GEO.cyl, m: mat(t.x + 7, y + 0.5, t.z - 6, 2.4, 1, 2.4), c: C('#8a8a86') }); items.push({ geo: GEO.cyl, m: mat(t.x + 7, y + 0.8, t.z - 6, 1.6, 0.4, 1.6), c: C('#2a5a7a') }); items.push({ geo: GEO.box, m: mat(t.x + 7, y + 2.2, t.z - 6, 2.6, 0.2, 0.3), c: C('#4a3426') }); }
  if (tier >= 2) {
    items.push({ geo: GEO.cyl, m: mat(t.x, y + 0.08, t.z, 24, 0.12, 24), c: C('#8c8272') });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; items.push({ geo: GEO.cyl, m: mat(t.x + Math.cos(a) * 11, y + 1.2, t.z + Math.sin(a) * 11, 0.18, 2.4, 0.18), c: C('#4a3426') }); items.push({ geo: GEO.sph, m: mat(t.x + Math.cos(a) * 11, y + 2.6, t.z + Math.sin(a) * 11, 0.45, 0.45, 0.45), c: C('#ffb050') }); }
  }
}
function buildTown(t) {
  const tier = townTier(t);
  if (tier >= 3) return buildCity(t, tier);
  const rng = new RNG(WORLD_SEED + '|build|' + t.key), g = new THREE.Group(), items = [], sh = [];
  const [wall, roof] = BLD[BB(t.biome)];
  const NH = [4, 6, 10][tier], order = [0, 5, 2, 7, 3, 8, 1, 6, 4, 9];
  const houses = [];
  for (let i = 0; i < 10; i++) houses.push({ a: (i / 10) * TAU + rng.range(-0.15, 0.15), rr: rng.range(20, 29), w: rng.range(5, 8), d: rng.range(5, 7), h: rng.range(3, 4), col: jit(rng, C(wall), 0.1), rc: jit(rng, C(roof), 0.1) });
  for (let k = 0; k < NH; k++) {
    const H = houses[order[k]], x = t.x + Math.cos(H.a) * H.rr, z = t.z + Math.sin(H.a) * H.rr, ry = -H.a + Math.PI / 2;
    if (typeof manorItems === 'function') manorItems(items, x, t.y, z, H.w, H.h + 0.6, H.d, ry, H.col, H.rc, new RNG(t.key + '|hs|' + k), { stone: BB(t.biome) === 'desert' || BB(t.biome) === 'ash' });
    else {
    items.push({ geo: GEO.box, m: mat(x, t.y + H.h / 2 - 0.6, z, H.w, H.h + 1.2, H.d, 0, ry, 0), c: H.col });
    items.push({ geo: GEO.cone4, m: mat(x, t.y + H.h + 1.2, z, H.w * 1.5, 2.6, H.d * 1.5, 0, ry + Math.PI / 4, 0), c: H.rc });
    items.push({ geo: GEO.box, m: mat(x - Math.sin(ry) * (H.d / 2 + 0.05), t.y + 1, z - Math.cos(ry) * (H.d / 2 + 0.05), 1.3, 2, 0.2, 0, ry, 0), c: C('#3a2a20') }); }
  }
  townProps(items, t, tier, rng);
  const plan = []; // [angle, radius, label, labelColor, builder opts, npc role]
  if (tier >= 1) plan.push({ a: 0.7, r: 14, w: 7, h: 3.6, d: 5.6, wall: '#c9b48a', roof: '#a8402e', awn: '#c0392b', label: 'Item Shop', col: '#ffd890', role: 'merchant', id: 'shop' });
  if (tier >= 2) {
    plan.push({ a: 2.2, r: 15, w: 8, h: 4, d: 6, wall: '#8a8e96', roof: '#4a4e5a', awn: '#3a5a8a', label: 'Armory', col: '#c8d0d8', role: 'armorer', id: 'armory' });
    plan.push({ a: -0.9, r: 15, w: 8, h: 4.2, d: 6, wall: wall, roof: '#7a2a2a', awn: '#b03030', label: 'Guild Post', col: '#ff9a8a', role: 'board', id: 'board' });
    plan.push({ a: 3.95, r: 16, w: 10, h: 4.4, d: 7, wall: wall, roof: roof, awn: '#b08a2a', label: 'The Tavern', col: '#ffd890', role: 'tavern', id: 'tavern' });
  }
  const bd = { t, group: g, npcs: [], flame: null };
  for (const p of plan) {
    const [x, z] = shopBuilding(items, t, p.a, p.r, p.w, p.h, p.d, p.wall, p.roof, p.awn);
    tag(g, t, x, z, p.h + 5.2, p.label, p.col);
    const fa = (ax, rr) => addNpc(bd, ax.d, t.x + Math.cos(ax.a) * rr, t.z + Math.sin(ax.a) * rr, t.x, t.z);
    if (p.role === 'tavern') {
      const rot = (G.tavernRot || 0) % 4;
      for (let i = 0; i < 2; i++) { const id = t.key + ':tv' + rot + ':' + i; if (G.recruited.has(id)) continue; const d = genCompanion(WORLD_SEED, id, G.chapterInfo); d.role = 'companion'; d.tavern = true; fa({ a: p.a + (i ? 0.14 : -0.14), d }, p.r - 6); }
    } else fa({ a: p.a, d: newNpcData(t, p.role, p.id, false) }, p.r - 5.6);
  }
  const mesh = propMesh(items, true);
  g.add(mesh); if (typeof flushHouseGlow === 'function') flushHouseGlow(g);
  const flame = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: 0xffa040 }));
  flame.position.set(t.x, t.y + 1.1, t.z); flame.scale.set(0.9, 1.6, 0.9); g.add(flame); bd.flame = flame;
  const sign = labelSprite(settlementName(t, tier), '#ffe8a8'); sign.position.set(t.x, t.y + 8, t.z); sign.scale.set(9, 1.6, 1); g.add(sign);
  const put = (data, ang, rr) => addNpc(bd, data, t.x + Math.cos(ang) * (rr || 4.6), t.z + Math.sin(ang) * (rr || 4.6), t.x, t.z);
  const nA = t.hamlet && tier === 0 ? 1 : rng.int(1, 2);
  for (let i = 0; i < nA; i++) { const id = t.key + ':' + i; if (G.recruited.has(id)) continue; const d = genCompanion(WORLD_SEED, id, G.chapterInfo); d.role = 'companion'; put(d, 0.6 + i * 1.9 + 2.4); }
  const innNm = genName(rng, 'human'), innC = G.canonWorld ? null : genCitizen(t.key + ':inn', 'innkeeper', false); // new worlds draw the innkeeper from the roster like every other citizen (Addendum 14 §20)
  const inn = { id: t.key + ':inn', name: innC ? innC.name : innNm, innkeeper: true, role: 'innkeeper', raceId: innC ? innC.raceId : 'human', greet: 'Warm hearth, hot stew, and no questions. What do you need?' };
  put(inn, 4.4);
  if (!(t.hamlet && tier === 0)) putEnvoys(put, t, 1, [1.45], 9);
  const nC = [1, 2, 3][tier];
  for (let i = 0; i < nC; i++) put(genCitizen(t.key + ':c' + i, 'citizen', false), 2.6 + i * 1.4, 8 + i * 3);
  if (G.riseKey === t.key) { G.riseKey = null; bd.riseMesh = mesh; bd.riseY = t.y; bd.riseT = 0; mesh.scale.y = 0.02; mesh.position.y = t.y * 0.98; for (const n of bd.npcs) { n.mesh.g.visible = false; n.label.visible = false; } }
  return bd;
}
function updateRise(dt) {
  for (const [k, b] of TOWNS) {
    if (b.riseMesh === undefined || b.riseT === undefined) continue;
    b.riseT += dt;
    const s = clamp(b.riseT / 3.2, 0.02, 1), e = 1 - Math.pow(1 - s, 3);
    b.riseMesh.scale.y = Math.max(0.02, e); b.riseMesh.position.y = b.riseY * (1 - Math.max(0.02, e));
    if (b.riseT > 2.4 && b.riseT < 100) { for (const n of b.npcs) if (!n.gone) { n.mesh.g.visible = true; n.label.visible = true; } }
    if (b.riseT >= 3.2) { b.riseMesh.scale.y = 1; b.riseMesh.position.y = 0; delete b.riseT; }
  }
}
// ----- city/kingdom extras (called from buildCity) -----
function cityExtras(t, tier, add, g, b, put, skipAngles) {
  const y = t.y, polarT = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const hall = (a, r, w, h, d, wc, rc, label, col, tall) => {
    const [x, z] = polarT(a, r), ry = -a + Math.PI / 2;
    add(GEO.box, x, y + h / 2 - 0.4, z, w, h + 0.8, d, wc, 0, ry, 0); add(GEO.cone4, x, y + h + 2.2, z, w * 1.38, 5 + (tall || 0), d * 1.38, rc, 0, ry + Math.PI / 4, 0);
    add(GEO.box, x - Math.cos(a) * (d / 2 + 0.2), y + 1.8, z - Math.sin(a) * (d / 2 + 0.2), 3.4, 3.6, 0.4, '#3a2a20', 0, ry, 0);
    const s = labelSprite(label, col); s.position.set(t.x + x, y + h + 8, t.z + z); s.scale.set(7, 1.3, 1); g.add(s);
  };
  const aA = 2.5, aS = 0.85, aTm = 5.2, aC = 5.78;
  hall(aA, 60, 14, 7, 11, '#8a8e96', '#4a4e5a', 'Armory', '#c8d0d8');
  hall(aS, 60, 13, 8, 11, '#6a6aa0', '#3a3a70', 'Skill Shop', '#b8b8ff', 3);
  hall(aTm, 62, 14, 6, 11, '#8a9a6a', '#4a6a3a', 'Beast Tamer', '#b8f0a0');
  const sp = (a, r, role, id, rr) => { const [x, z] = polarT(a, r); addNpc(b, genCitizen(t.key + ':' + id, role, false), t.x + x, t.z + z, t.x, t.z); };
  sp(aA, 46, 'armorer', 'armorer'); sp(aS, 46, 'scholar', 'scholar'); sp(aTm, 48, 'tamer', 'tamer');
  { const [x, z] = polarT(0.2, 78), ry = 0; add(GEO.box, x, y + 3, z, 12, 7, 20, '#c9b48a'); add(GEO.cone4, x, y + 9, z, 18, 4, 28, '#a8402e', 0, Math.PI / 4, 0); } // item shop row
  { const d = genCitizen(t.key + ':board', 'board', false); const [x, z] = polarT(-0.45, 40); addNpc(b, d, t.x + x, t.z + z, t.x, t.z); }
  if (tier >= 4) {
    const [cx, cz] = polarT(aC, 72), stone = '#a8a8b0', dk = '#7a7a86', ry = -aC + Math.PI / 2;
    add(GEO.box, cx, y + 9, cz, 34, 18, 28, stone, 0, ry, 0); add(GEO.box, cx, y + 19, cz, 36, 2, 30, dk, 0, ry, 0);
    for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1, ox = sx * 17 * Math.cos(ry) - sz * 14 * Math.sin(ry), oz = sx * 17 * -Math.sin(ry) + sz * 14 * Math.cos(ry); add(GEO.cyl, cx + ox, y + 13, cz + oz, 8, 26, 8, stone); add(GEO.cone, cx + ox, y + 31, cz + oz, 9.6, 9, 9.6, '#a02a3a'); }
    add(GEO.cyl, cx, y + 26, cz, 11, 30, 11, stone); add(GEO.cone, cx, y + 46, cz, 13, 14, 13, '#a02a3a'); add(GEO.cyl, cx, y + 56, cz, 0.3, 8, 0.3, '#4a3426'); add(GEO.box, cx, y + 58, cz + 1.4, 0.1, 2.4, 3, '#c9a24a');
    add(GEO.box, cx - Math.cos(aC) * 15.5, y + 4, cz - Math.sin(aC) * 15.5, 6, 8, 1, '#2a1a14', 0, ry, 0);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, [bx, bz] = polarT(a, 9); add(GEO.box, bx, y + 7, bz, 0.12, 4, 2, '#a02a3a', 0, -a, 0); }
    const s = labelSprite('Royal Keep', '#ffd45a'); s.position.set(t.x + cx, y + 66, t.z + cz); s.scale.set(12, 2.2, 1); g.add(s);
    const [kx, kz] = polarT(aC, 42), d = genCitizen(t.key + ':king', 'king', false); d.name = (d.name.split(' ')[0] || 'Aldric') + ' ' + ['the Steadfast', 'the Wise', 'the Fair', 'the Bold'][hashStr(t.key) % 4];
    addNpc(b, d, t.x + kx, t.z + kz, t.x, t.z);
    for (const s2 of [-0.18, 0.18]) { const [gx, gz] = polarT(aC + s2, 44); addNpc(b, genCitizen(t.key + ':guard' + (s2 > 0 ? 1 : 0), 'guard', false), t.x + gx, t.z + gz, t.x, t.z); }
  }
  skipAngles.push(aA, aS, aTm, 0.2, -0.45);
  if (tier >= 4) skipAngles.push(aC);
}
