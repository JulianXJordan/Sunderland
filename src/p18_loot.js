// ---------- ground loot: monsters drop things you walk over to collect ----------
const dropMats = new Map();
function dropMat(hex, op) { const k = hex + (op || 1); let m = dropMats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: hexInt(hex), transparent: op < 1, opacity: op || 1, depthWrite: !(op < 1) }); dropMats.set(k, m); } return m; }
function dropModel(d) {
  const g = new THREE.Group();
  if (d.kind === 'gold') {
    const n = Math.min(5, 1 + Math.floor(d.amt / 25));
    for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10), dropMat('#f2c744')); c.position.set((i % 3 - 1) * 0.22, 0.1 + (i > 2 ? 0.06 : 0), (Math.floor(i / 3) - 0.3) * 0.22); c.rotation.z = i * 0.3; g.add(c); }
  } else if (d.kind === 'potion') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), dropMat('#e0384a')); b.position.y = 0.3; g.add(b);
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), dropMat('#d8c8a0')); n.position.y = 0.55; g.add(n);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), dropMat('#ff6a7a', 0.3)); beam.position.y = 1.6; g.add(beam);
  } else {
    const it = d.it, col = itemCol(it);
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), dropMat(col)); gem.position.y = 0.6; g.add(gem); d.spin = gem;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.03, 16), dropMat(col, 0.45)); ring.position.y = 0.05; g.add(ring);
    const hh = 3 + it.q * 0.9, beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, hh, 8), dropMat(col, 0.35)); beam.position.y = hh / 2; g.add(beam);
    const lb = labelSprite(it.name, col); lb.position.y = 1.5; g.add(lb);
  }
  return g;
}
function spawnDrop(kind, x, z, o) {
  const d = Object.assign({ kind, x, z, t: 0, y: 0 }, o || {});
  d.mesh = dropModel(d);
  d.mesh.position.set(x, groundY(x, z), z);
  G.combatGroup.add(d.mesh);
  (G.drops = G.drops || []).push(d);
  return d;
}
function scatterAt(x, z) { const a = Math.random() * TAU, r = 0.6 + Math.random() * 1.4, t = { pos: { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }, r: 0.3 }; clampEnt(t); return t.pos; }
function dropLoot(e) {
  if (e.minion) return;
  const ch = G.P.ch, gp = ch.race.p.gold ? 1 + ch.race.p.gold : 1;
  const amt = Math.max(1, Math.round((2 + e.level * 1.5) * (e.elite ? 3 : 1) * (e.boss ? 20 : 1) * gp));
  let p = scatterAt(e.pos.x, e.pos.z); spawnDrop('gold', p.x, p.z, { amt });
  if (Math.random() < 0.07 + (e.elite ? 0.25 : 0) + (e.boss ? 1 : 0)) { p = scatterAt(e.pos.x, e.pos.z); spawnDrop('potion', p.x, p.z, {}); }
  const n = e.boss ? 3 : Math.random() < 0.1 + (e.elite ? 0.4 : 0) ? 1 : 0, rng = new RNG((Math.random() * 1e9) | 0);
  for (let i = 0; i < n; i++) { p = scatterAt(e.pos.x, e.pos.z); spawnDrop('item', p.x, p.z, { it: genItem(rng, e.level, randSlot(rng), e.boss ? 3 : e.elite ? 1 : 0, ch.cls) }); }
}
function collectDrop(d, quiet) {
  if (d.kind === 'gold') { G.gold += d.amt; G.goldGain += d.amt; if (!quiet) { sfx('pick'); fxText && 0; } }
  else if (d.kind === 'potion') { G.potions++; if (!quiet) { sfx('pick'); toast('Found a health potion.'); } }
  else { sfx('level'); giveItem(d.it); }
}
function removeDrop(d) { G.combatGroup.remove(d.mesh); d.mesh.traverse((o) => { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); }); }
function updateDrops(dt) {
  const ds = G.drops; if (!ds || !ds.length) return;
  const P = G.P;
  for (let i = ds.length - 1; i >= 0; i--) {
    const d = ds[i]; d.t += dt;
    const dx = P.pos.x - d.x, dz = P.pos.z - d.z, dist = Math.hypot(dx, dz), pull = d.kind !== 'item' && d.t > 0.5 && dist < 5;
    if (pull && dist > 0.01) { const s = Math.min(dist, (7 + (5 - dist) * 3) * dt); d.x += (dx / dist) * s; d.z += (dz / dist) * s; }
    if (!P.down && dist < (d.kind === 'item' ? 1.9 : 1.5) && d.t > 0.35) { collectDrop(d); removeDrop(d); ds.splice(i, 1); continue; }
    const bob = d.kind === 'item' ? 0.15 + Math.sin(d.t * 3 + d.x) * 0.12 : 0;
    d.mesh.position.set(d.x, groundY(d.x, d.z) + bob + (d.t < 0.35 ? Math.sin(d.t / 0.35 * Math.PI) * 0.8 : 0), d.z);
    d.mesh.rotation.y += dt * (d.kind === 'gold' ? 3 : 1.4);
  }
}
// leaving the arena: coins and potions are swept up, equipment left behind is lost
function settleDrops() {
  const ds = G.drops || []; let lost = 0;
  for (const d of ds) { if (d.kind === 'item') lost++; else collectDrop(d, true); removeDrop(d); }
  G.drops = [];
  if (lost) toast('You left ' + lost + ' piece' + (lost > 1 ? 's' : '') + ' of equipment behind.');
}
function rollLoot(pack, dgFinal) { // chest-like extras at the player's feet for elite packs and bosses
  const rng = new RNG(Date.now() & 0xfffffff), P = G.P, n = dgFinal ? 2 + Math.floor(pack.rooms / 6) : pack.boss ? 2 : pack.elite ? 1 : 0, bon = dgFinal ? 2 + Math.floor(pack.rooms / 8) : pack.boss ? 3 : 1;
  for (let i = 0; i < n; i++) { const p = scatterAt(P.pos.x, P.pos.z); spawnDrop('item', p.x, p.z, { it: genItem(rng, pack.level, randSlot(rng), bon, P.ch.cls) }); }
}
