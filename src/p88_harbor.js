// ---------- harbours: every dock is a small port with people, a walkable pier, a lighthouse and a ferry; houses are solid ----------
// ----- solid houses: every manor-style building registers a box collider (world space, kept by 40 m cell) -----
const HCOL = new Map(), HCOLK = new Set(), HC_CELL = 40;
function hcAdd(x, z, w, d, ry, shrink) {
  if (G._noHc) return;
  if (!isFinite(x + z + w + d + ry)) return;
  const k = Math.round(x * 4) + ',' + Math.round(z * 4); if (HCOLK.has(k)) return; HCOLK.add(k);
  const c = Math.floor(x / HC_CELL) + ',' + Math.floor(z / HC_CELL), s = shrink || 0.9;
  if (!HCOL.has(c)) HCOL.set(c, []);
  HCOL.get(c).push({ x, z, cs: Math.cos(ry), sn: Math.sin(ry), hw: (w / 2) * s, hd: (d / 2) * s });
}
function hcCollide(pos, r) {
  const cx = Math.floor(pos.x / HC_CELL), cz = Math.floor(pos.z / HC_CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const L = HCOL.get((cx + i) + ',' + (cz + j)); if (!L) continue;
    for (const b of L) {
      const dx = pos.x - b.x, dz = pos.z - b.z;
      if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue;
      let lx = dx * b.cs - dz * b.sn, lz = dx * b.sn + dz * b.cs;
      const ex = b.hw + r, ez = b.hd + r;
      if (Math.abs(lx) >= ex || Math.abs(lz) >= ez) continue;
      if (ex - Math.abs(lx) < ez - Math.abs(lz)) lx = (lx < 0 ? -1 : 1) * ex; else lz = (lz < 0 ? -1 : 1) * ez;
      pos.x = b.x + lx * b.cs + lz * b.sn; pos.z = b.z - lx * b.sn + lz * b.cs;
    }
  }
}
{
  const mi = manorItems;
  manorItems = function (items, x, y, z, w, h, d, ry) { try { hcAdd(x, z, w, d, ry); } catch (e) {} return mi.apply(this, arguments); };
  const cw = collideWorld;
  collideWorld = function (pos, r) {
    cw(pos, r);
    const P = G.P; if (P && pos === P.pos && (P.gflyH || 0) > 3) return;
    hcCollide(pos, r || 0.5);
  };
}
// ----- piers you can walk on -----
const PIERS = new Map(); // town key -> [{x0, z0, ux, uz, L, hw, y}]
function onPier(x, z) {
  for (const [, list] of PIERS) for (const p of list) {
    const dx = x - p.x0, dz = z - p.z0, a = dx * p.ux + dz * p.uz, l = -dx * p.uz + dz * p.ux;
    if (a >= -0.5 && a <= p.L + 0.5 && Math.abs(l) <= p.hw) return p.y;
  }
  return null;
}
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    const r = up(dt), P = G.P;
    if (P && G.state === 'explore' && !G.sail && !G.inArena) { const y = onPier(P.pos.x, P.pos.z); if (y !== null && P.pos.y < y) P.pos.y = y; }
    return r;
  };
}
// ----- harbour folk -----
Object.assign(NPC_LOOK, {
  shipwright: { cloth: '#5a4a3a', cape: null, armor: false, tag: 'Shipwright', col: '#a8e8ff', weapon: 'hammer' },
  harbormaster: { cloth: '#2a3a5a', cape: '#1a2438', armor: false, tag: 'Harbourmaster', col: '#a8d8ff' },
  fisher: { cloth: '#5a6a4a', cape: null, armor: false, tag: 'Fisher', col: '#c8f0d8', weapon: 'spear' },
  sailor: { cloth: '#3a4a6a', cape: null, armor: false, tag: 'Sailor', col: '#c8e0ff' },
  dockhand: { cloth: '#6a5a44', cape: null, armor: false, tag: 'Dockhand', col: '#e8d8b8' },
});
Object.assign(GREET, {
  harbormaster: ['Every keel in this harbour answers to my ledger. Where are you bound?', 'Tides, tolls and timetables. Passage is cheaper than a ship, if you only need to get somewhere.', 'The sea has been restless since the calamity. Restless, and hungry.'],
  fisher: ['Mind the lines. The fish are skittish since the sky turned.', 'Caught something with too many eyes this morning. Threw it back. It threw itself back too.', 'Patience. That is all fishing is. Patience and a sharp knife.'],
  sailor: ['Three voyages, two shipwrecks, one leg that still works properly. I have stories.', 'You want to know what is out there? Buy me a drink and I will lie to you beautifully.', 'Black sails on the horizon last week. Stay close to the coast if you value your hold.'],
  dockhand: ['Crates do not carry themselves. Unless you count the cursed ones.', 'Mind your step. The planks are older than the harbourmaster.', 'Busy day. Ships in, ships out, and nobody tips.'],
});
Object.assign(QMAX, { harbormaster: 3, sailor: 1, dockhand: 1, fisher: 1 });
// ----- building a harbour -----
const HARB = new Map(); // town key -> harbour build record (also kept in TOWNS under 'hb:'+key)
function hbFace(x, z, tx, tz) { const a = Math.atan2(z - tz, x - tx); return -a + Math.PI / 2; } // manorItems yaw so the door looks toward (tx,tz)
function buildHarbor(t, d) {
  const ux = Math.cos(d.a), uz = Math.sin(d.a), vx = -uz, vz = ux, B = { x: d.x0, z: d.z0 };
  const at = (u, v) => [B.x + ux * u + vx * v, B.z + uz * u + vz * v];
  const rng = new RNG(WORLD_SEED + '|harbor|' + t.key), items = [], g = new THREE.Group(), deckY = WL + 1.05;
  const add = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(x, y, z, sx, sy, sz, rx || 0, ry || 0, rz || 0), c: typeof col === 'string' ? C(col) : col });
  const ang = Math.atan2(ux, uz), L = Math.hypot(d.x1 - d.x0, d.z1 - d.z0);
  const [hcx, hcz] = at(-7, 0), hy = Math.max(WL + 0.3, heightAt(hcx, hcz));
  const ht = { key: t.key, x: hcx, z: hcz, y: hy, name: t.name, biome: t.biome, kind: 'town', harbor: true };
  const b = { t: ht, group: g, npcs: [], harbor: true, flame: null };
  const wood = '#6a4a2a', dark = '#3e2c1c', stone = '#7a766e';
  // pier: lanterns, bollards, a T-head and a side jetty; all of it walkable
  const piers = [{ x0: d.x0, z0: d.z0, ux, uz, L, hw: 1.75, y: deckY }];
  { const [tx, tz] = at(L - 1.5, 0); add(GEO.box, tx, WL + 0.9, tz, 13, 0.3, 4, '#6a4a2a', 0, ang, 0); piers.push({ x0: tx - vx * 6.5, z0: tz - vz * 6.5, ux: vx, uz: vz, L: 13, hw: 2, y: deckY }); }
  { // a short jetty off the pier, where the rowboats tie up
    const s = rng.chance(0.5) ? 1 : -1, jk = L * 0.45, [jx, jz] = at(jk, s * 5.25);
    add(GEO.box, jx, WL + 0.75, jz, 7, 0.25, 2.2, wood, 0, ang, 0);
    piers.push({ x0: jx - vx * s * 3.5, z0: jz - vz * s * 3.5, ux: vx * s, uz: vz * s, L: 7, hw: 1.1, y: WL + 0.88 });
    for (let i = 0; i < 2; i++) { const [bx, bz] = at(jk + (i ? 2.4 : -2.4), s * 7.6); rowboat(add, bx, bz, ang + rng.range(-0.15, 0.15)); }
  }
  for (let k = 6; k < L - 2; k += 10) for (const s of [-1, 1]) {
    const [px, pz] = at(k + (s > 0 ? 0 : 5), s * 1.65);
    add(GEO.cyl8, px, deckY + 1.3, pz, 0.16, 2.6, 0.16, dark);
    const ln = mkMesh(GEO.sph, 0xffffff, 0.32, 0.32, 0.32, px, deckY + 2.7, pz, null, '#ffcf7a'); g.add(ln);
    const [bx, bz] = at(k + 2.5, s * 1.4); add(GEO.cyl8, bx, deckY + 0.35, bz, 0.34, 0.7, 0.34, '#2a2420');
  }
  // cargo on the pier and quay: crates, barrels, nets, a crane
  const crate = (x, z, y, s, r) => add(GEO.box, x, y + s / 2, z, s, s, s, jit(rng, C('#8a6a40'), 0.12), 0, r || 0, 0);
  const barrel = (x, z, y) => { const hgt = 1.1; items.push({ geo: xgBarrel(), m: mat(x, y + hgt / 2, z, 1.4, hgt, 1.4, 0, rng.next() * 3, 0), c: jit(rng, C('#7a5432'), 0.1) }, { geo: xgHoops(), m: mat(x, y + hgt / 2, z, 0.72, hgt, 0.72, 0, 0, 0), c: C('#3a3430') }); };
  for (let i = 0; i < 3; i++) { const [cx, cz] = at(4 + i * 7, (i % 2 ? 1 : -1) * 0.9); crate(cx, cz, deckY, 0.9 + rng.range(0, 0.3), ang + rng.range(-0.3, 0.3)); }
  { const [cx, cz] = at(L * 0.7, -0.8); barrel(cx, cz, deckY); const [c2x, c2z] = at(L * 0.7 + 1.2, -1); barrel(c2x, c2z, deckY); }
  const quay = (u, v) => { const [x, z] = at(u, v); return [x, z, heightAt(x, z)]; };
  for (let i = 0; i < 5; i++) { const [x, z, y] = quay(-2 - rng.range(0, 3), 4 + i * 1.3); if (y > WL - 0.2) { crate(x, z, y, 1.1, ang); if (i % 2 === 0) crate(x, z, y + 1.1, 0.9, ang + 0.4); } }
  for (let i = 0; i < 4; i++) { const [x, z, y] = quay(-3 - (i >> 1) * 1.4, -4 - (i & 1) * 1.4); if (y > WL - 0.2) barrel(x, z, y); }
  { // net-drying frame and fish racks
    const [x, z, y] = quay(-9, -7);
    if (y > WL) { for (const s of [-1.6, 1.6]) { const [px, pz] = at(-9, -7 + s); add(GEO.cyl8, px, y + 1.2, pz, 0.14, 2.4, 0.14, dark); } add(GEO.box, x, y + 1.4, z, 0.06, 1.8, 3.2, '#4a5a3a', 0.12, ang, 0); for (let i = 0; i < 5; i++) { const [fx, fz] = at(-9, -8.2 + i * 0.6); add(GEO.box, fx, y + 2.15, fz, 0.08, 0.5, 0.18, '#b8c4c8', 0, ang, 0); } }
  }
  { // a cargo crane at the pier's root
    const [x, z, y] = quay(1, 2.6); const yy = Math.max(y, deckY - 0.2);
    add(GEO.box, x, yy + 3, z, 0.5, 6, 0.5, dark); const [ax, az] = at(3, 2.6); add(GEO.box, (x + ax) / 2, yy + 5.8, (z + az) / 2, 0.35, 0.35, 4.6, dark, 0, ang, 0);
    add(GEO.cyl8, ax, yy + 4.6, az, 0.04, 2.4, 0.04, '#c8b890'); crate(ax, az, yy + 2.6, 1, ang);
  }
  // lighthouse on a rock beside the pier's end
  {
    const [lx, lz] = at(L + 2, rng.chance(0.5) ? 9 : -9), base = Math.min(heightAt(lx, lz), WL - 1);
    add(GEO.cyl, lx, (base + WL + 1.6) / 2, lz, 5.4, WL + 1.6 - base, 5.4, stone);
    const H = 15; let y = WL + 1.6;
    for (let i = 0; i < 5; i++) { const r = 3.4 - i * 0.32, h = H / 5; add(GEO.cyl, lx, y + h / 2, lz, r, h, r, i % 2 ? '#b8382e' : '#e8e2d4'); y += h; }
    add(GEO.cyl8, lx, y + 0.2, lz, 3.2, 0.4, 3.2, '#2a2a2e');
    const lamp = mkMesh(GEO.sph, 0xffffff, 1.4, 1.4, 1.4, lx, y + 1.5, lz, null, '#ffe8a0'); g.add(lamp);
    add(GEO.cone, lx, y + 3.4, lz, 2.6, 1.8, 2.6, '#2a2a2e');
    const beam = new THREE.Mesh(GEO.cone, new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.16, depthWrite: false }));
    beam.scale.set(3, 46, 3); beam.rotation.z = Math.PI / 2; const piv = new THREE.Group(); piv.position.set(lx, y + 1.5, lz); beam.position.set(23, 0, 0); piv.add(beam); g.add(piv); b.beam = piv;
  }
  // the harbour beacon: a stone brazier where the town's hearth flame burns
  add(GEO.cyl8, hcx, hy + 1.1, hcz, 1.1, 2.2, 1.1, stone); add(GEO.cyl8, hcx, hy + 2.35, hcz, 1.6, 0.35, 1.6, '#3a3430');
  for (let i = 0; i < 6; i++) { const a2 = (i / 6) * TAU; add(GEO.box, hcx + Math.cos(a2) * 4.5, hy + 0.04, hcz + Math.sin(a2) * 4.5, 2.4, 0.08, 1.4, '#8a8478', 0, -a2, 0); }
  // buildings: a warehouse, the shipwright's shed and cottages, on dry land clear of the town's own houses and the pier
  const spots = [];
  for (const u of [-10, -18, -26]) for (const v of [-11, 11, -21, 21, -31, 31]) spots.push([u + rng.range(-2, 2), v + rng.range(-2, 2)]);
  const placed = [], y0 = heightAt(B.x, B.z), keep = [[hcx, hcz, 6.5]];
  for (const [u, v, r] of [[-3, 0, 3], [-1.5, 3.2, 2.2], [-3.5, 6, 2.2], [-5.5, -6, 2.2], [0, 0, 4]]) { const [x, z] = at(u, v); keep.push([x, z, r]); }
  keep.push([hcx + vx * 3.5, hcz + vz * 3.5, 2.2]);
  const free = (x, z, rad) => placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > p[2] + rad) && keep.every((p) => Math.hypot(p[0] - x, p[1] - z) > p[2] + rad) && Math.hypot(x - t.x, z - t.z) > 33 + rad;
  const kinds = [{ w: 11, d: 7.5, h: 4.4, label: 'Warehouse', wall: '#7a6a54', roof: '#4a3a2e' }, { w: 8, d: 6, h: 3.6, label: 'Shipwright', wall: '#8a7a5a', roof: '#3a4a5a' }, { w: 6.5, d: 5.5, h: 3.2 }, { w: 6, d: 5, h: 3 }, { w: 6.5, d: 5.5, h: 3.2 }];
  const BLDC = typeof BLD !== 'undefined' ? BLD[BB(t.biome)] : ['#b8a888', '#6a4a3a'];
  for (const K of kinds) {
    for (const [u, v] of spots) {
      const [x, z] = at(u, v), y = heightAt(x, z), rad = Math.max(K.w, K.d) * 0.62;
      if (y < WL + 0.4 || Math.abs(y - y0) > 3.5 || Math.abs(heightAt(x + 3, z) - heightAt(x - 3, z)) > 2.2 || Math.abs(heightAt(x, z + 3) - heightAt(x, z - 3)) > 2.2 || !free(x, z, rad)) continue;
      const ry = hbFace(x, z, hcx, hcz), hr = new RNG(t.key + '|hb|' + placed.length);
      manorItems(items, x, y, z, K.w, K.h + 0.5, K.d, ry, jit(hr, C(K.wall || BLDC[0]), 0.08), jit(hr, C(K.roof || BLDC[1]), 0.08), hr, { chimney: !K.label });
      placed.push([x, z, rad, K]);
      if (K.label) { const s = labelSprite(K.label, K.label === 'Shipwright' ? '#a8e8ff' : '#e8d8b8'); s.position.set(x, y + K.h + 5, z); s.scale.set(5, 1, 1); g.add(s); }
      break;
    }
  }
  // the shipwright's slipway: a hull on the stocks, ribs bare
  {
    const sw = placed.find((p) => p[3].label === 'Shipwright');
    let sx, sz; if (sw) { const dxp = hcx - sw[0], dzp = hcz - sw[1], dd = Math.hypot(dxp, dzp) || 1; sx = sw[0] + (dxp / dd) * 8; sz = sw[1] + (dzp / dd) * 8; } else[sx, sz] = at(-4, 13);
    const sy = heightAt(sx, sz);
    if (sy > WL - 0.5) {
      add(GEO.box, sx, sy + 1.3, sz, 0.45, 0.45, 9, dark, 0, ang, 0);
      for (let i = 0; i < 7; i++) { const k = -3.6 + i * 1.2, w = 1.6 + Math.sin((i / 6) * Math.PI) * 1.1, [rx, rz] = [sx + ux * k, sz + uz * k]; for (const s of [-1, 1]) add(GEO.box, rx + vx * s * w * 0.5, sy + 2.2, rz + vz * s * w * 0.5, 0.18, 2.2, 0.22, '#8a6a42', 0, ang, s * 0.42); }
      for (const k of [-3, 0, 3]) { const [px, pz] = [sx + ux * k, sz + uz * k]; add(GEO.box, px, sy + 0.55, pz, 2.6, 1.1, 0.4, stone, 0, ang, 0); }
      hcAdd(sx, sz, 3.4, 9.4, ang, 1);
    }
  }
  const mesh = propMesh(items, true); g.add(mesh); if (typeof flushHouseGlow === 'function') flushHouseGlow(g);
  const sign = labelSprite('Harbour of ' + t.name, '#a8e8ff'); sign.position.set(hcx, hy + 8, hcz); sign.scale.set(8, 1.5, 1); g.add(sign);
  // people
  const put = (data, x, z, fx, fz, y) => {
    if (y === undefined) { // stand on dry ground, outside every building
      const p = { x, z }; for (let k = 0; k < 3; k++) hcCollide(p, 0.9);
      for (let k = 0; k < 30 && heightAt(p.x, p.z) < WL + 0.15; k++) { p.x -= ux * 0.8; p.z -= uz * 0.8; hcCollide(p, 0.9); }
      x = p.x; z = p.z;
    }
    addNpc(b, data, x, z, fx, fz); const n = b.npcs[b.npcs.length - 1];
    data.loc.tkey = t.key; data.loc.name = t.name;
    if (y !== undefined) { n.y = y; n.mesh.g.position.y = y; n.label.position.y = y + 2.9; }
    return n;
  };
  { const [x, z] = at(-1.5, 3.2); put(shipwrightData(t), x, z, d.x0, d.z0); }
  put(genCitizen(t.key + ':hm', 'harbormaster', false), hcx + vx * 3.5, hcz + vz * 3.5, hcx, hcz);
  { const [x, z] = at(L * 0.62, -1.2); const n = put(genCitizen(t.key + ':fi', 'fisher', false), x, z, x - vx * 5, z - vz * 5, deckY); n.ph = 1.3; }
  for (let i = 0; i < 2; i++) { const [x, z] = at(-3.5 - i * 2, (i ? -1 : 1) * 6); put(genCitizen(t.key + ':dh' + i, 'dockhand', false), x, z, d.x0, d.z0); }
  { const wh = placed[0]; if (wh) put(genCitizen(t.key + ':sa', 'sailor', false), (wh[0] + hcx) / 2, (wh[1] + hcz) / 2, hcx, hcz); else put(genCitizen(t.key + ':sa', 'sailor', false), hcx - vx * 4.5, hcz - vz * 4.5, hcx, hcz); }
  PIERS.set(t.key, piers);
  return b;
}
function rowboat(add, x, z, ry) {
  const y = WL + 0.15;
  add(GEO.box, x, y, z, 1.5, 0.55, 3.4, '#5a3a22', 0, ry, 0);
  add(GEO.box, x, y + 0.32, z, 1.6, 0.12, 3.5, '#7a5a34', 0, ry, 0);
  add(GEO.box, x, y + 0.2, z, 1.3, 0.1, 0.35, '#7a5a34', 0, ry, 0);
  const ox = Math.sin(ry), oz = Math.cos(ry); add(GEO.cyl8, x + ox * 0.4, y + 0.45, z + oz * 0.4, 0.06, 2.6, 0.06, '#a08060', 1.2, ry, 0);
}
// keep harbours near the player: build when close, let updateTowns retire them when far
{
  const ue = updateExplore;
  let acc = 0;
  updateExplore = function (dt) {
    ue(dt);
    for (const [, b] of HARB) if (b.beam) b.beam.rotation.y += dt * 0.6;
    acc += dt; if (acc < 0.8) return; acc = 0;
    const P = G.P; if (!P) return;
    const cx = Math.floor(P.pos.x / CELL), cz = Math.floor(P.pos.z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const t = townInfo(cx + i, cz + j), d = t && dockInfo(t); if (!d) continue;
      if (typeof isRuined === 'function' && isRuined(t.key)) continue;
      const hk = 'hb:' + t.key;
      if (TOWNS.has(hk) || Math.hypot(P.pos.x - d.x0, P.pos.z - d.z0) > 260) continue;
      try { const b = buildHarbor(t, d); TOWNS.set(hk, b); HARB.set(t.key, b); G.world.add(b.group); } catch (e) { console.warn('harbour', e); }
    }
    for (const [k, b] of Array.from(HARB)) if (TOWNS.get('hb:' + k) !== b) { HARB.delete(k); PIERS.delete(k); }
  };
  const ct = clearTowns;
  clearTowns = function () { ct(); HARB.clear(); PIERS.clear(); };
}
// ----- what the harbour folk offer -----
function ferryPorts(fromKey) {
  const out = [], md = mapData();
  for (const k in md.towns) { if (k === fromKey) continue; const t = townByKey(k); if (!t || !dockInfo(t)) continue; if (typeof isRuined === 'function' && isRuined(k)) continue; out.push(t); }
  out.sort((a, b2) => Math.hypot(a.x - G.P.pos.x, a.z - G.P.pos.z) - Math.hypot(b2.x - G.P.pos.x, b2.z - G.P.pos.z));
  return out.slice(0, 6);
}
const ferryCost = (t) => Math.round(18 + Math.hypot(t.x - G.P.pos.x, t.z - G.P.pos.z) / 45);
function seaRumours() {
  const P = G.P, cx = Math.floor(P.pos.x / LM_CELL), cz = Math.floor(P.pos.z / LM_CELL), f = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const s = seaFeat(cx + i, cz + j); if (s) f.push(s); }
  f.sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z));
  return f.slice(0, 3);
}
const SEA_TALK = { island: 'an island with caves the smugglers swear are full of old coin', atlantis: 'a temple under the water, lit from below on calm nights', wreck: 'a wreck still holding her cargo, if you can stomach the dead crew', whirl: 'a maelstrom that swallows ships whole — and sometimes spits out treasure' };
{
  const sm = shopMenu;
  shopMenu = function (npc, opts) {
    sm(npc, opts); const r = npc.data.role;
    if (r === 'harbormaster') {
      const ports = ferryPorts(npc.data.loc.tkey);
      opts.push([ports.length ? 'Book passage to another harbour' : 'Book passage (visit other harbour towns first)', 'hbferry']);
      opts.push(['Ask about the sea', 'hbsea']);
    }
    if (r === 'sailor') opts.push(['Ask what is out on the water', 'hbsea'], ['Buy the sailor a drink — 5g', 'hbdrink']);
    if (r === 'fisher') opts.push(['Buy a grilled fish — 8g (restores health)', 'hbfish'], ['Ask about the catch', 'hbcatch']);
    if (r === 'dockhand') opts.push(['Ask about the harbour', 'hbdock']);
  };
  const sc = shopClick;
  shopClick = function (a, npc) {
    if (!a || a.indexOf('hb') !== 0) return sc(a, npc);
    const back = [['Back', 'back'], ['Leave', 'leave']], P = G.P;
    if (a === 'hbferry') {
      const ports = ferryPorts(npc.data.loc.tkey);
      if (!ports.length) { dlgText('“I only sell passage to harbours you have set foot in. Visit another port town, and the routes open.”', back); return true; }
      dlgText('“The packet boats sail on every tide. Where to?”', ports.map((t) => ['Sail to ' + t.name + ' — ' + ferryCost(t) + ' gold', 'hbgo:' + t.key]).concat(back));
      return true;
    }
    if (a.indexOf('hbgo:') === 0) {
      const t = townByKey(a.slice(5)), d = t && dockInfo(t); if (!d) return true;
      const c = ferryCost(t); if (G.gold < c) { dlgText('“' + c + ' gold. The crew will not row for promises.”', back); return true; }
      G.gold -= c; closeDialog(); fade(true); sfx('pick'); G.graceT = Math.max(G.graceT || 0, 4);
      setTimeout(() => {
        if (G.state !== 'explore') { G.gold += c; fade(false); toast('The packet boat could not leave — you were attacked. Your fare is returned.'); return; }
        P.pos.set(d.x0 - Math.cos(d.a) * 3, 0, d.z0 - Math.sin(d.a) * 3); P.pos.y = heightAt(P.pos.x, P.pos.z);
        P.yaw = Math.atan2(-(t.x - P.pos.x), -(t.z - P.pos.z)); G.graceT = 6; G.curBiome = ''; G.fKey = '';
        syncFollowers(true); updateChunks(P.pos.x, P.pos.z, 40); saveGame(); fade(false);
        banner(t.name, 'The packet boat ties up at the pier. Salt on your coat, land under your feet.', 2800);
      }, 520);
      return true;
    }
    if (a === 'hbsea') {
      const f = seaRumours();
      let txt = f.length ? f.map((s) => (s.name || 'something') + ', ' + dirText(s.x, s.z) + ' — ' + (SEA_TALK[s.kind] || 'nobody agrees what it is')).join('. ') + '.' : 'Open water as far as the charts go. Which is not as far as you would like.';
      txt += ' Pirates fly black sails beyond the shallows, and the deep has things in it bigger than any ship. A shipwright here can sell you a hull of your own.';
      dlgText('“' + txt + '”', back); return true;
    }
    if (a === 'hbdrink') {
      if (G.gold < 5) { dlgText('“Next time, then.”', back); return true; }
      G.gold -= 5; sfx('pick');
      const f = seaRumours()[0];
      dlgText('“Kind of you. Listen — ' + (f ? 'they say ' + f.name + ' lies ' + dirText(f.x, f.z) + ', and nobody who sails there comes back poor. Or comes back at all. One or the other.' : 'the best treasure is the voyage. Also the actual treasure. Mostly the treasure.') + '”', back); return true;
    }
    if (a === 'hbfish') {
      if (P.hp >= P.maxHp - 1) { dlgText('“You look fed and hale. Come back when you are hurting — the fish will keep.”', back); return true; }
      if (G.gold < 8) { dlgText('“Eight coppers — eight gold, I mean. The calamity did terrible things to prices.”', back); return true; }
      G.gold -= 8; P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.35); P.stam = P.maxStam; sfx('pick');
      dlgText('Hot, salted and flaking off the bone. You feel steadier for it.', back); return true;
    }
    if (a === 'hbcatch') { dlgText('“' + ['Silverbacks in the shallows, eels under the pier. Something bigger past the lighthouse, but I do not fish there.', 'The calamity changed the water. Some of what I pull up glows. I do not eat those.', 'You want to fish? Sit, wait, and pull when the line jumps. That is the whole secret.'][hashStr(npc.data.id) % 3] + '”', back); return true; }
    if (a === 'hbdock') { dlgText('“' + ['The harbourmaster sells passage to any port you have visited. Cheaper than buying a ship.', 'The shipwright can sell you a ship of your own, and crew to sail it.', 'Lighthouse keeps the rocks off our bows. Mostly.'][hashStr(npc.data.id) % 3] + '”', back); return true; }
    return sc(a, npc);
  };
}
