// ---------- the sea: oceans carved into the world, islands, sunken temples, wrecks and maelstroms, dock towns ----------
// The ocean is not a biome of its own in the data: it is deep water laid over the land beneath, so every system that asks
// "what biome is this" still gets an answer. Walking stops at the deep water; beyond it you need a ship.
let OCEAN_KC = null;
function oceanRaw(x, z) {
  if (!NZ) return -1;
  if (!NZ.o) NZ.o = new Noise(WORLD_SEED + 'o');
  // great oceans, several kilometres across, with a ragged coast (the low frequency makes the seas; the second term the bays and headlands)
  let o = NZ.o.fbm(x * 0.00026 + 11.3, z * 0.00026 - 7.1, 3) * 1.08 + NZ.o.fbm(x * 0.0021 - 3.7, z * 0.0021 + 5.9, 2) * 0.16;
  o -= Math.max(0, 1 - Math.hypot(x, z) / 1500) * 0.75; // the land you start on is always land
  if (!OCEAN_KC || OCEAN_KC.s !== WORLD_SEED) { OCEAN_KC = []; OCEAN_KC.s = WORLD_SEED; try { for (const k in kingdomCells()) { const [cx, cz] = k.split(',').map(Number); OCEAN_KC.push([(cx + 0.5) * LM_CELL, (cz + 0.5) * LM_CELL]); } } catch (e) {} }
  for (const [kx, kz] of OCEAN_KC) o -= Math.max(0, 1 - Math.hypot(x - kx, z - kz) / 520) * 0.75;
  return o;
}
function seaDepth(x, z) { return sstep(0.15, 0.3, oceanRaw(x, z)) * 34; }
function isOcean(x, z) { return heightAt(x, z) < WL - 2.2 && oceanRaw(x, z) > 0.12; }
// one feature per 400 m of open sea: an island, a sunken temple, a wreck, a maelstrom — or nothing
const SEAF = new Map();
const SEA_NAMES = {
  island: list('Gull Rock,Skull Isle,Palm Hollow,Smuggler’s Cay,Witch’s Atoll,Thornreef,Lantern Key,Blackrock Isle,Saltbone Isle,the Drowned Crown'),
  atlantis: list('Tidecrown,Aurel-Thalass,Pelagos,Coralreach,Nerith,Ys,Thalanor'),
  wreck: list('the Drowned Duchess,the Black Gull,the Saltwidow,the Leviathan’s Due,the Iron Maiden,the Sorrowful Star'),
  whirl: list('Weeping,Hungry,Thousand-Turn,Grey,Moaning,Starving'),
};
function seaFeat(cx, cz) {
  const key = cx + ',' + cz; if (SEAF.has(key) && SEAF.get(key) !== undefined && SEAF.s === WORLD_SEED) return SEAF.get(key);
  if (SEAF.s !== WORLD_SEED) { SEAF.clear(); SEAF.s = WORLD_SEED; }
  const r = new RNG(WORLD_SEED + '|sea|' + key), x = (cx + 0.5) * LM_CELL + r.range(-80, 80), z = (cz + 0.5) * LM_CELL + r.range(-80, 80);
  let f = null;
  if (oceanRaw(x, z) > 0.3) {
    const roll = r.next();
    if (roll < 0.45) f = { kind: 'island', x, z, r: r.range(34, 56), name: r.pick(SEA_NAMES.island) };
    else if (roll < 0.62) f = { kind: 'atlantis', x, z, r: 30, name: 'Sunken Temple of ' + r.pick(SEA_NAMES.atlantis) };
    else if (roll < 0.76) f = { kind: 'wreck', x, z, r: 26, name: 'Wreck of ' + r.pick(SEA_NAMES.wreck) };
    else if (roll < 0.86) f = { kind: 'whirl', x, z, r: 34, name: 'The ' + r.pick(SEA_NAMES.whirl) + ' Maelstrom' };
  }
  SEAF.set(key, f); return f;
}
{
  const rh = rawH;
  rawH = function (x, z) {
    let h = rh(x, z);
    if (!NZ) return h;
    const dep = seaDepth(x, z); if (dep <= 0) return h;
    h -= dep;
    const f = seaFeat(Math.floor(x / LM_CELL), Math.floor(z / LM_CELL));
    if (f && f.kind === 'island') { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r) h = lerp(h, Math.max(h, WL + 3.5 + NZ.h.fbm(x * 0.05, z * 0.05, 2) * 2.2), sstep(f.r, f.r * 0.45, d)); }
    return h;
  };
  const ti = townInfo;
  const TOCEAN = new Map();
  townInfo = function (cx, cz) {
    const t = ti(cx, cz); if (!t || t.home) return t;
    const k = WORLD_SEED + '|' + cx + ',' + cz; if (!TOCEAN.has(k)) TOCEAN.set(k, oceanRaw(t.x, t.z) > 0.1);
    return TOCEAN.get(k) ? null : t;
  };
  const ino = initNoise;
  initNoise = function (seed) { ino(seed); SEAF.clear(); OCEAN_KC = null; DOCKS.clear(); };
}
// ----- dock towns: a pier, a moored ship, a shipwright -----
const DOCKS = new Map();
function dockInfo(t) {
  if (!t) return null; if (DOCKS.has(t.key)) return DOCKS.get(t.key);
  let best = null;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, dx = Math.cos(a), dz = Math.sin(a);
    let rw = 0; for (let r = 40; r < 230; r += 5) if (heightAt(t.x + dx * r, t.z + dz * r) < WL - 0.6) { rw = r; break; }
    if (!rw) continue;
    if (oceanRaw(t.x + dx * (rw + 50), t.z + dz * (rw + 50)) < 0.1 || heightAt(t.x + dx * (rw + 40), t.z + dz * (rw + 40)) > WL - 2.5) continue;
    if (!best || rw < best.rw) best = { a, rw, dx, dz };
  }
  let d = null;
  if (best) { const { a, rw, dx, dz } = best;
    // the pier's root sits where the shore is just above the water, not a fixed distance inland (cliffs, flooded flats)
    let r0 = rw - 22; for (let r = rw - 2; r > rw - 42 && r > 10; r -= 1) { const h = heightAt(t.x + dx * r, t.z + dz * r); if (h >= WL + 0.3 && h <= WL + 2.2) { r0 = r; break; } if (h > WL + 2.2) { r0 = r + 1; break; } }
    d = { a, rw, x0: t.x + dx * r0, z0: t.z + dz * r0, x1: t.x + dx * (rw + 26), z1: t.z + dz * (rw + 26), sx: t.x + dx * (rw + 36) - dz * 7, sz: t.z + dz * (rw + 36) + dx * 7, key: t.key, name: t.name }; }
  DOCKS.set(t.key, d); return d;
}
function isDockTown(t) { return !!dockInfo(t); }
function shipModel(o) {
  o = o || {}; const L = o.L || 16, W = o.W || 6, g = new THREE.Group(), hull = hexInt(o.hull || '#5a3a22'), trim = hexInt(o.trim || '#8a6a3a'), sail = hexInt(o.sail || '#e8dcc0');
  const mk = (geo, c, sx, sy, sz, x, y, z, glow) => { const m = mkMesh(geo, c, sx, sy, sz, x, y, z, null, glow || null); if (o.ghost && m.material) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.55; if (m.material.emissive) m.material.emissive.set(0x2aff9a); } g.add(m); return m; };
  mk(GEO.box, hull, W, 2.6, L * 0.78, 0, -0.2, L * 0.06); const bow = mk(GEO.cone4, hull, W * 0.72, L * 0.3, 2.4, 0, -0.2, -L * 0.47); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4;
  mk(GEO.box, trim, W * 0.94, 0.25, L * 0.86, 0, 1.15, 0);
  mk(GEO.box, hull, W * 0.96, 2.2, L * 0.2, 0, 2.2, L * 0.38); mk(GEO.box, trim, W, 0.3, L * 0.22, 0, 3.4, L * 0.38);
  for (const s of [-1, 1]) { mk(GEO.box, trim, 0.25, 0.6, L * 0.8, s * W * 0.48, 1.55, 0); for (let i = 0; i < 4; i++) { const c = mk(GEO.cyl8, 0x2a2a2e, 0.42, 1.4, 0.42, s * (W * 0.5 + 0.3), 0.6, -L * 0.25 + i * L * 0.16); c.rotation.z = Math.PI / 2; } }
  const masts = o.masts || 2;
  for (let i = 0; i < masts; i++) {
    const z = -L * 0.18 + i * L * 0.3, h = 10 + (i === 0 ? 2 : 0);
    mk(GEO.cyl8, 0x4a3420, 0.45, h, 0.45, 0, 1.3 + h / 2, z);
    mk(GEO.cyl8, 0x4a3420, 0.25, W * 1.3, 0.25, 0, 1.3 + h * 0.82, z).rotation.z = Math.PI / 2;
    const s = mk(GEO.box, sail, W * 1.2, h * 0.55, 0.15, 0, 1.3 + h * 0.52, z + 0.2); if (o.skull) mk(GEO.sph, 0xffffff, 1.4, 1.4, 0.2, 0, 1.3 + h * 0.55, z + 0.32, o.ghost ? '#9affd0' : null);
  }
  mk(GEO.box, hexInt(o.flag || '#a01818'), 0.08, 1.1, 1.8, 0, 13.6, -L * 0.18 + 0.9);
  if (o.lantern) mk(GEO.sph, 0xffffff, 0.5, 0.5, 0.5, 0, 4.2, L * 0.48, o.lantern);
  return g;
}
const DOCKM = new Map();
function buildDock(d) {
  const g = new THREE.Group(), dx = d.x1 - d.x0, dz = d.z1 - d.z0, L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz), y = WL + 0.9;
  const deck = mkMesh(GEO.box, 0x6a4a2a, 3.4, 0.3, L, (d.x0 + d.x1) / 2, y, (d.z0 + d.z1) / 2); deck.rotation.y = ang; g.add(deck);
  for (let i = 0; i <= 8; i++) { const k = i / 8, x = d.x0 + dx * k, z = d.z0 + dz * k; for (const s of [-1, 1]) { const px = x + Math.cos(ang) * s * 1.6, pz = z - Math.sin(ang) * s * 1.6; g.add(mkMesh(GEO.cyl8, 0x4a3420, 0.3, 4, 0.3, px, y - 1.6, pz)); } }
  const own = ext().ship, ship = shipModel({ L: 16, W: 6, sail: own && own.at === d.key ? '#e8dcc0' : '#c8b898', flag: '#2a5a8a', lantern: '#ffcf7a' });
  ship.position.set(d.sx, WL + 0.4, d.sz); ship.rotation.y = ang + Math.PI; g.add(ship);
  const lb = labelSprite('Docks — ' + d.name, '#a8e8ff'); lb.position.set(d.x0, y + 4, d.z0); lb.scale.set(5, 1, 1); g.add(lb);
  G.world.add(g); return g;
}
GREET.shipwright = ['Salt in the timbers, tar in the seams. Looking for a ship?', 'The sea does not care how brave you are. A good hull does.', 'Every captain starts on my docks. Some even come back.'];
function shipwrightData(t) { const rng = new RNG(WORLD_SEED + '|sw|' + t.key), race = rng.pick(RACES); return { id: 'sw:' + t.key, name: genName(rng, race.style), raceId: race.id, clsId: null, role: 'shipwright', greet: rng.pick(GREET.shipwright), seed: WORLD_SEED + '|k|sw' + t.key, persona: 'wry', loc: { tkey: t.key, x: t.x, z: t.z, name: t.name } }; }
{
  const pe = putEnvoys;
  putEnvoys = function (put, t, n, angs, rr) {
    pe(put, t, n, angs, rr);
    const d = dockInfo(t); if (!d) return;
    // (p88) the shipwright now works at the harbour by the pier
  };
  const ue = updateExplore;
  let acc = 0;
  updateExplore = function (dt) {
    ue(dt); acc += dt; if (acc < 0.7) return; acc = 0;
    const P = G.P, cx = Math.floor(P.pos.x / CELL), cz = Math.floor(P.pos.z / CELL), want = new Set();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const t = townInfo(cx + i, cz + j), d = t && dockInfo(t); if (d && Math.hypot(P.pos.x - d.x1, P.pos.z - d.z1) < 340) { want.add(t.key); if (!DOCKM.has(t.key)) DOCKM.set(t.key, buildDock(d)); } }
    for (const [k, g] of Array.from(DOCKM)) if (!want.has(k)) { G.world.remove(g); DOCKM.delete(k); }
  };
}
function refreshDocks() { for (const [, g] of DOCKM) G.world.remove(g); DOCKM.clear(); }
// ----- sea landmarks and islands, through the landmark system so they are discovered, filmed and entered like any other -----
{
  const li = lmInfo;
  lmInfo = function (cx, cz) {
    const f = seaFeat(cx, cz);
    if (f) return { key: cx + ',' + cz, x: f.x, z: f.z, y: f.kind === 'island' ? heightAt(f.x, f.z) : WL, biome: BB(biomeAt(f.x, f.z)), v: 0, seed: hashStr(WORLD_SEED + '|seaLM|' + cx + ',' + cz), name: f.name, sea: f.kind, island: f.kind === 'island', ir: f.r };
    if (oceanRaw((cx + 0.5) * LM_CELL, (cz + 0.5) * LM_CELL) > 0.15) return null; // nothing ordinary stands out at sea
    return li(cx, cz);
  };
  const bl = buildLandmark;
  buildLandmark = function (d) { return d.sea ? buildSeaLM(d) : bl(d); };
}
function buildSeaLM(d) {
  if (!lmMat) { lmMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }); lmGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); }
  const r = new RNG(d.seed), items = [], glow = [], cols = [], oy = d.sea === 'island' ? heightAt(d.x, d.z) : WL;
  const C = (h) => hexRgb(h), add = (geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => items.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(c) }), gl = (geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => glow.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(c) }), col = (x, z, rr) => cols.push({ x: d.x + x, z: d.z + z, r: rr });
  let top = 30;
  if (d.sea === 'island') {
    for (let i = 0; i < 9; i++) { const a = r.range(0, TAU), rr = r.range(4, d.ir * 0.6), x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = r.range(7, 11), lean = r.range(-0.25, 0.25), y0 = heightAt(d.x + x, d.z + z) - oy; add(GEO.cyl8, x, y0 + h / 2, z, 0.5, h, 0.5, '#6a5038', lean, 0, lean); for (let k = 0; k < 6; k++) { const b = (k / 6) * TAU; add(GEO.box, x + Math.cos(b) * 1.6 + lean * h * 0.5, y0 + h, z + Math.sin(b) * 1.6 + lean * h * 0.5, 3.4, 0.15, 0.9, '#3a7a2a', 0.35, -b, 0); } }
    add(GEO.box, -3, 2.5, 0, 1.4, 5, 1.4, '#8a8478'); add(GEO.box, 3, 2.5, 0, 1.4, 5, 1.4, '#8a8478'); add(GEO.box, 0, 5.4, 0, 8, 1.2, 1.6, '#8a8478'); add(GEO.box, 0, 1.6, 0.4, 4.4, 3.2, 0.4, '#141010');
    gl(GEO.sph, 0, 6.6, 0, 0.8, 0.8, 0.8, '#7affd0'); col(0, 0, 3.5); top = 14;
  } else if (d.sea === 'atlantis') {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = Math.cos(a) * 18, z = Math.sin(a) * 18, h = r.range(10, 18); add(GEO.cyl8, x, h / 2 - 2, z, 2.2, h, 2.2, '#d8d0b8', r.range(-0.12, 0.12), 0, r.range(-0.12, 0.12)); if (i % 3 === 0) add(GEO.box, x, h - 1.5, z, 3, 1, 3, '#c8b890'); col(x, z, 1.6); }
    add(GEO.sph2, 0, 4, 0, 22, 18, 22, '#c8a850'); add(GEO.cyl8, 0, 13, 0, 3, 6, 3, '#d8c890'); gl(GEO.ico, 0, 18, 0, 3, 3, 3, '#7affd0');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; gl(GEO.box, Math.cos(a) * 11, 6, Math.sin(a) * 11, 0.4, 2.4, 0.2, '#7affd0', 0, -a, 0); }
    col(0, 0, 11); top = 24;
  } else if (d.sea === 'wreck') {
    add(GEO.box, 0, 2, 0, 9, 7, 34, '#3a2a1a', 0.12, 0.4, 0.35); add(GEO.cone4, -4, 3, -18, 6, 10, 4, '#3a2a1a', -1.4, 0.4, 0.35);
    add(GEO.cyl8, -2, 12, -6, 0.8, 22, 0.8, '#2a1e12', 0.2, 0, 0.6); add(GEO.cyl8, 3, 9, 8, 0.7, 16, 0.7, '#2a1e12', -0.1, 0, 0.5);
    add(GEO.box, -5, 18, -6, 7, 5, 0.2, '#8a8070', 0.2, 0.4, 0.6); add(GEO.box, 7, 14, 8, 5, 4, 0.2, '#6a6458', -0.1, 0.4, 0.5);
    for (let i = 0; i < 8; i++) add(GEO.cone4, r.range(-10, 10), r.range(-1, 2), r.range(-18, 18), 2, r.range(3, 6), 2, '#4a5a52');
    gl(GEO.sph, 2, 4, 14, 0.7, 0.7, 0.7, '#9affd0'); col(0, 0, 9); col(0, -14, 5); col(0, 14, 5); top = 26;
  } else { // maelstrom
    for (let i = 0; i < 6; i++) { const rr = 6 + i * 5; gl(GEO.cyl8, 0, 0.25 - i * 0.05, 0, rr * 2, 0.1, rr * 2, i % 2 ? '#d8f0f8' : '#5aa8c8'); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, x = Math.cos(a) * 36, z = Math.sin(a) * 36; add(GEO.cone4, x, 3, z, 5, r.range(8, 16), 5, '#2a2a30', r.range(-0.3, 0.3), a, r.range(-0.3, 0.3)); col(x, z, 3); }
    gl(GEO.cyl8, 0, -1, 0, 6, 1, 6, '#0a1a2a'); top = 20;
  }
  const g = new THREE.Group();
  if (items.length) g.add(new THREE.Mesh(mergeItems(items), lmMat));
  if (glow.length) { const gm = new THREE.Mesh(mergeItems(glow), lmGlowMat); g.add(gm); if (d.sea === 'whirl') g.userData.spin = gm; }
  let R = 12; for (const c of cols) R = Math.max(R, Math.hypot(c.x - d.x, c.z - d.z) + c.r);
  d.R = d.sea === 'island' ? Math.max(R, d.ir * 0.7) : Math.max(R, 30); d.top = oy + top;
  return { group: g, cols, d, R: d.R };
}
{
  const mi = megaInfo;
  megaInfo = function (lm) {
    if (!lm.sea) return mi(lm);
    const r = new RNG(WORLD_SEED + '|seadg|' + lm.key), island = lm.sea === 'island';
    const theme = island ? r.pick(['overgrown', 'sunken', 'crypt']) : 'sunken', T = BIOMES[theme] || {};
    const boss = { island: [['the Wrecker King', 'humanoid'], ['the Reef Hag', 'humanoid'], ['the Old Crab', 'crawler'], ['the Tide-Serpent', 'serpent']], atlantis: [['the Drowned Archon', 'humanoid'], ['the Coral Colossus', 'brute'], ['the Last Atlantean', 'wisp']], wreck: [['the Drowned Captain', 'humanoid'], ['the Bilge Horror', 'kraken']], whirl: [['the Eye of the Maelstrom', 'eyeball'], ['the Abyssal Kraken', 'kraken']] }[lm.sea];
    const [bn, shape] = r.pick(boss);
    return { key: 'L' + lm.key, x: lm.x, z: lm.z, biome: lm.biome, theme, kind: 'dungeon', name: island ? 'Caverns of ' + lm.name : lm.name, rooms: island ? 6 + r.int(0, 4) : 18 + r.int(0, 8), mega: true, island, sea: lm.sea, seed: r.int(1, 1e9),
      bossFam: { id: 'dgboss', name: cap(bn), plural: cap(bn), shape, abil: 'summoner', el: 'tide', col: T.col || '#2a4a5a', acc: '#7affd0', hp: 1.3, dmg: 1.15, spd: (MSTAT[shape] || MSTAT.brute).spd, sc: 1.7, seed: r.int(1, 1e9) } };
  };
  const mp = megaPack;
  megaPack = function (lm) { const p = mp(lm); if (lm.island) p.island = true; return p; };
  const lp = lmPrompt;
  lmPrompt = function (lm) { if (lm.island) return 'Go ashore on ' + lm.name + ' and explore its caverns (' + megaInfo(lm).rooms + ' chambers)'; if (lm.sea) return 'Dive into ' + lm.name + ' (' + megaInfo(lm).rooms + ' chambers)'; return lp(lm); };
  const ul = updateLandmarks;
  updateLandmarks = function (px, pz) { ul(px, pz); for (const [, b] of LMB) if (b && b.group && b.group.userData.spin) b.group.userData.spin.rotation.y += 0.01; };
}
// ----- deep water stops you on foot -----
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    const P = G.P, x0 = P.pos.x, z0 = P.pos.z, r = up(dt);
    if (G.state === 'explore' && !G.sail && heightAt(P.pos.x, P.pos.z) < WL - 2.0 && (oceanRaw(P.pos.x, P.pos.z) > 0.1 || (typeof PIERS !== 'undefined' && [...PIERS.values()].some((L) => L.some((p) => { const dx = P.pos.x - p.x0, dz = P.pos.z - p.z0, a = Math.max(0, Math.min(p.L + 30, dx * p.ux + dz * p.uz)); return Math.hypot(dx - p.ux * a, dz - p.uz * a) < 45; })))) && !(typeof onPier === 'function' && onPier(P.pos.x, P.pos.z) !== null)) {
      P.pos.x = x0; P.pos.z = z0;
      if (!(G._deepT > G.time)) { G._deepT = G.time + 6; toast('The water is too deep to wade. Find a dock town and a shipwright to cross the sea.'); }
    }
    return r;
  };
  const lg = loadGame;
  loadGame = function () {
    const r = lg.apply(this, arguments);
    try { const P = G.P; if (P && !G.sail && heightAt(P.pos.x, P.pos.z) < WL - 2) { const t = nearestTown(P.pos.x, P.pos.z) || townInfo(0, 0); P.pos.set(t.x + 6, heightAt(t.x + 6, t.z + 4), t.z + 4); toast('The tides have shifted. You find yourself in ' + t.name + '.'); } } catch (e) {}
    return r;
  };
}
