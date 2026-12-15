// ---------- town raids: fight in the town itself beside its people; lose, and it burns ----------
function ruins() { const e = ext(); e.ruins = e.ruins || {}; return e.ruins; }
function isRuined(tkey) { return !!(tkey && ruins()[tkey]); }
// ----- smoke: columns of grey puffs that rise, swell and fade -----
const SMOKES = [];
function addSmoke(parent, x, y, z, o) {
  o = o || {}; const em = { parent, x, y, z, puffs: [], k: o.k || 1, dark: o.dark !== false };
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(GEO.sph2, new THREE.MeshLambertMaterial({ color: em.dark ? 0x2e2a28 : 0x8a8680, transparent: true, opacity: 0.5, depthWrite: false }));
    m.userData.t = i / 6; parent.add(m); em.puffs.push(m);
  }
  SMOKES.push(em); return em;
}
function attached(o) { while (o && o.parent) o = o.parent; return o === G.scene; }
function tickSmoke(dt) {
  for (let i = SMOKES.length - 1; i >= 0; i--) {
    const em = SMOKES[i]; if (!em.parent.parent && !attached(em.parent)) { SMOKES.splice(i, 1); continue; }
    for (const m of em.puffs) {
      let t = m.userData.t + dt / (4.5 * em.k); if (t > 1) t -= 1; m.userData.t = t;
      const s = (1.2 + t * 4.5) * em.k; m.scale.set(s, s * 0.85, s);
      m.position.set(em.x + Math.sin(t * 5 + em.x) * 0.8 * em.k + t * 3 * em.k, em.y + t * 14 * em.k, em.z + Math.cos(t * 4 + em.z) * 0.8 * em.k);
      m.material.opacity = (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85) * 0.55;
    }
  }
}
{ const uf = updateFx; updateFx = function (dt) { uf(dt); tickSmoke(dt); }; }
function flameMesh(x, y, z, s) {
  const g = new THREE.Group();
  const outer = mkMesh(GEO.cone, 0xff7a20, 1.1 * s, 2.4 * s, 1.1 * s, 0, 1.2 * s, 0, null, '#ff7a20'), inner = mkMesh(GEO.cone, 0xffd060, 0.6 * s, 1.5 * s, 0.6 * s, 0, 0.8 * s, 0, null, '#ffd060');
  g.add(outer, inner); g.position.set(x, y, z); g.userData.flick = [outer, inner]; return g;
}
// ----- a house: whole, burning, or burned out -----
function houseItems(items, x, y, z, w, h, d, ry, wall, roof, state, rng) {
  const ch = (c, k) => C(shade(c, k));
  if (state !== 'ruin') {
    items.push({ geo: GEO.box, m: mat(x, y + h / 2 - 0.6, z, w, h + 1.2, d, 0, ry, 0), c: ch(wall, state === 'burn' ? 0.8 : 1) });
    items.push({ geo: GEO.cone4, m: mat(x, y + h + 1.2, z, w * 1.5, 2.6, d * 1.5, 0, ry + Math.PI / 4, 0), c: ch(roof, state === 'burn' ? 0.6 : 1) });
    items.push({ geo: GEO.box, m: mat(x + Math.sin(ry) * (d / 2 + 0.05), y + 1, z + Math.cos(ry) * (d / 2 + 0.05), 1.3, 2, 0.2, 0, ry, 0), c: C('#3a2a20') });
    return;
  }
  // charred shell: broken walls of uneven height, a fallen roof slab, beams and rubble
  const cw = shade(wall, 0.38), cs = Math.cos(ry), sn = Math.sin(ry);
  const wallAt = (lx, lz, len, rot) => { const hh = h * rng.range(0.35, 1.05); items.push({ geo: GEO.box, m: mat(x + lx * cs + lz * sn, y + hh / 2 - 0.4, z - lx * sn + lz * cs, len, hh + 0.8, 0.35, rng.range(-0.06, 0.06), ry + rot, rng.range(-0.05, 0.05)), c: C(cw) }); };
  wallAt(0, d / 2, w * rng.range(0.5, 1), 0); wallAt(0, -d / 2, w * rng.range(0.6, 1), 0); wallAt(w / 2, 0, d * rng.range(0.4, 1), Math.PI / 2); if (rng.chance(0.6)) wallAt(-w / 2, 0, d * rng.range(0.4, 0.9), Math.PI / 2);
  items.push({ geo: GEO.box, m: mat(x + rng.range(-1, 1), y + 0.8, z + rng.range(-1, 1), w * 0.9, 0.25, d * 0.7, rng.range(0.2, 0.45), ry, rng.range(-0.3, 0.3)), c: C(shade(roof, 0.3)) });
  for (let i = 0; i < 3; i++) items.push({ geo: GEO.cyl8, m: mat(x + rng.range(-w / 3, w / 3), y + 1.4, z + rng.range(-d / 3, d / 3), 0.22, h * 0.9, 0.22, rng.range(-0.9, 0.9), 0, rng.range(-0.9, 0.9)), c: C('#1e1a18') });
  for (let i = 0; i < 5; i++) items.push({ geo: GEO.dod, m: mat(x + rng.range(-w / 2, w / 2), y + 0.2, z + rng.range(-d / 2, d / 2), rng.range(0.5, 1.2), rng.range(0.3, 0.7), rng.range(0.5, 1.2), rng.next(), rng.next(), 0), c: C(rng.chance(0.5) ? '#3a3632' : cw) });
}
// ----- the ruin that replaces a fallen town -----
function buildRuin(t) {
  const rng = new RNG(WORLD_SEED + '|build|' + t.key), g = new THREE.Group(), items = [];
  const [wall, roof] = BLD[BB(t.biome)] || ['#b89a72', '#7a4a32'];
  const tier = Math.min(2, townTier(t)), NH = [4, 6, 10][tier], order = [0, 5, 2, 7, 3, 8, 1, 6, 4, 9], houses = [];
  for (let i = 0; i < 10; i++) houses.push({ a: (i / 10) * TAU + rng.range(-0.15, 0.15), rr: rng.range(20, 29), w: rng.range(5, 8), d: rng.range(5, 7), h: rng.range(3, 4) });
  const r2 = new RNG(t.key + '|ruin'), smokeAt = [];
  for (let k = 0; k < NH; k++) { const H = houses[order[k]], x = t.x + Math.cos(H.a) * H.rr, z = t.z + Math.sin(H.a) * H.rr, y = heightAt(x, z); houseItems(items, x, y, z, H.w, H.h, H.d, -H.a + Math.PI / 2, wall, roof, 'ruin', r2); if (k % 2 === 0) smokeAt.push([x, y + 2, z]); }
  for (const a of [0.7, 2.2, -0.9, 3.95].slice(0, tier >= 2 ? 4 : tier >= 1 ? 1 : 0)) { const x = t.x + Math.cos(a) * 15, z = t.z + Math.sin(a) * 15; houseItems(items, x, heightAt(x, z), z, 8, 4, 6, -a + Math.PI / 2, wall, roof, 'ruin', r2); smokeAt.push([x, heightAt(x, z) + 2, z]); }
  // the cold well and scattered wreckage in the square
  items.push({ geo: GEO.cyl8, m: mat(t.x, t.y + 0.4, t.z, 2.4, 0.9, 2.4, 0, 0, 0), c: C('#4a4642') });
  for (let i = 0; i < 9; i++) { const a = r2.range(0, TAU), rr = r2.range(4, 17), x = t.x + Math.cos(a) * rr, z = t.z + Math.sin(a) * rr; items.push({ geo: r2.chance(0.5) ? GEO.box : GEO.cyl8, m: mat(x, heightAt(x, z) + 0.25, z, r2.range(0.6, 1.6), 0.5, r2.range(0.4, 1), r2.range(0, 0.5), r2.next() * 3, 0), c: C(r2.chance(0.5) ? '#2a2420' : '#5a4630') }); }
  g.add(propMesh(items, true));
  const ash = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color: 0x1c1a18, transparent: true, opacity: 0.45, depthWrite: false })); ash.rotation.x = -Math.PI / 2; ash.position.set(t.x, t.y + 0.15, t.z); ash.scale.setScalar(31); g.add(ash);
  for (let i = 0; i < 10; i++) { const a = r2.range(0, TAU), rr = r2.range(6, 28), x = t.x + Math.cos(a) * rr, z = t.z + Math.sin(a) * rr; g.add(mkMesh(GEO.sph, 0xff5a20, 0.25, 0.12, 0.25, x, heightAt(x, z) + 0.15, z, null, '#ff5a20')); }
  for (const [x, y, z] of smokeAt.slice(0, 6)) addSmoke(g, x, y, z, { k: 0.9 });
  const sign = labelSprite('Ruins of ' + t.name, '#c8b8a8'); sign.position.set(t.x, t.y + 8, t.z); sign.scale.set(9, 1.6, 1); g.add(sign);
  return { t, group: g, npcs: [], flame: null, ruin: true };
}
{
  const bt = buildTown;
  buildTown = function (t) { if (isRuined(t.key)) return buildRuin(t); return bt(t); };
  // a fallen town is not raided again
  const se = startEvent;
  startEvent = function (kind) {
    if (!kind) { const P = G.P, t = nearestTown(P.pos.x, P.pos.z); if (t && isRuined(t.key) && Math.hypot(P.pos.x - t.x, P.pos.z - t.z) < 90) kind = Math.random() < 0.5 ? 'undead' : 'rift'; }
    return se(kind);
  };
  const ut = updateTowns;
  updateTowns = function (px, pz) { ut(px, pz); let near = null, nd = 1e9; for (const [, b] of TOWNS) { const d = Math.hypot(px - b.t.x, pz - b.t.z); if (d < nd) { nd = d; near = b; } } if (near && near.ruin && G.fire) G.fire.visible = false; };
}
function ruinTown(tkey, why) {
  ruins()[tkey] = { t: Date.now(), why: why || 'raid' };
  const b = TOWNS.get(tkey); if (b) { G.world.remove(b.group); TOWNS.delete(tkey); }
}
// ----- the raid arena: the town square, houses all round, some already burning -----
{
  const ao = arenaOpts;
  arenaOpts = function (pack) { if (pack && pack.ev === 'raid' && pack.tkey) return { R: 36, field: true, town: pack.tkey }; return ao(pack); };
  const ba = buildArena;
  buildArena = function (bk, seed, opt) {
    const A = ba(bk, seed, opt); if (!opt || !opt.town) return A;
    const t = townByKey(opt.town) || { key: opt.town, biome: bk, name: 'the town' }, rng = new RNG('raid|' + opt.town), items = [], fires = [];
    const [wall, roof] = BLD[BB(t.biome || bk)] || ['#b89a72', '#7a4a32'];
    const H = (x, z) => A.h(x, z), R = A.r;
    // a ring of houses just beyond the fighting ground, gaps for the streets
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 0) continue; // streets at the four compass points
      const a = (i / 16) * TAU + rng.range(-0.06, 0.06), rr = R + rng.range(3, 7), x = Math.cos(a) * rr, z = Math.sin(a) * rr, w = rng.range(6, 9), d = rng.range(5, 7), h = rng.range(3.2, 4.6);
      const burning = rng.chance(0.45); houseItems(items, x, H(x, z), z, w, h, d, -a - Math.PI / 2, wall, roof, burning ? 'burn' : 'whole', rng);
      if (burning) { fires.push([x, H(x, z) + h + 1.6, z, 1.6]); addSmoke(A.group, x, H(x, z) + h + 3, z, { k: 1.1 }); }
    }
    // the square: well, market stalls, carts, barrels — things to fight around
    const prop = (x, z, r) => A.colliders.push({ x, z, r });
    items.push({ geo: GEO.cyl8, m: mat(-13, H(-13, 2) + 0.5, 2, 3, 1.1, 3, 0, 0, 0), c: C('#7a746a') }, { geo: GEO.box, m: mat(-13, H(-13, 2) + 2.2, 2, 0.2, 2.4, 0.2, 0, 0, 0), c: C('#4a3424') }, { geo: GEO.cone4, m: mat(-13, H(-13, 2) + 3.6, 2, 3.4, 1.2, 3.4, 0, Math.PI / 4, 0), c: C(roof) }); prop(-13, 2, 1.8);
    for (const [x, z, col] of [[13, 6, '#b03030'], [9, -14, '#3a5a8a'], [-6, -16, '#b08a2a']]) {
      const y = H(x, z); items.push({ geo: GEO.box, m: mat(x, y + 0.6, z, 3.4, 1.2, 1.6, 0, 0.4, 0), c: C('#6a4a2a') }, { geo: GEO.box, m: mat(x, y + 2.5, z, 3.8, 0.15, 2.2, 0.15, 0.4, 0), c: C(col) });
      for (const s of [-1, 1]) items.push({ geo: GEO.cyl8, m: mat(x + s * 1.6, y + 1.3, z, 0.14, 2.6, 0.14, 0, 0, 0), c: C('#4a3424') });
      prop(x, z, 1.9);
    }
    for (let i = 0; i < 8; i++) { const a = rng.range(0, TAU), rr = rng.range(10, R - 4), x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.hypot(x, z - 15) < 6) continue; items.push({ geo: GEO.cyl8, m: mat(x, H(x, z) + 0.55, z, 0.9, 1.1, 0.9, 0, 0, 0), c: C('#7a5432') }); prop(x, z, 0.6); }
    { const x = 17, z = -6, y = H(x, z); items.push({ geo: GEO.box, m: mat(x, y + 1.1, z, 2.2, 1, 3.6, 0.25, 0.7, 0.12), c: C('#5a3e24') }); for (const [dx, dz] of [[-1.1, -1.2], [1.1, 1.2]]) items.push({ geo: GEO.cyl8, m: mat(x + dx, y + 0.6, z + dz, 1.2, 0.2, 1.2, 0, 0.7, Math.PI / 2), c: C('#2a1e14') }); prop(x, z, 2); fires.push([x, y + 1.6, z, 1]); addSmoke(A.group, x, y + 2.5, z, { k: 0.7 }); }
    A.group.add(propMesh(items, true));
    A.flames = fires.map(([x, y, z, s]) => { const f = flameMesh(x, y, z, s); A.group.add(f); return f; });
    const lb = labelSprite(t.name || 'the town', '#ffe8a8'); lb.position.set(0, H(0, -R) + 14, -R - 4); lb.scale.set(10, 1.8, 1); A.group.add(lb);
    A.townName = t.name;
    return A;
  };
  const ucb = updateCombat;
  updateCombat = function (dt) { ucb(dt); flicker(); };
  function flicker() { const A = G.arena; if (!A || !A.flames) return; for (let i = 0; i < A.flames.length; i++) { const f = A.flames[i], k = 1 + Math.sin(G.time * 13 + i * 2) * 0.12 + Math.sin(G.time * 7.3 + i) * 0.08; f.scale.set(1, k, 1); } }
  const uf = updateFx; updateFx = function (dt) { uf(dt); if (G.state === 'dead' || G.state === 'victory') flicker(); };
}
// ----- the townsfolk themselves take up arms -----
const RAID_ARCH = { armorer: 'tank', guard: 'tank', king: 'tank', smith: 'martial', merchant: 'support', innkeeper: 'martial', tavern: 'martial', board: 'martial', priest: 'divine', scholar: 'arcane', tamer: 'ranged', mayor: 'tank', citizen: 'martial', shipwright: 'martial' };
const RAID_TAG = { armorer: 'the armorer', guard: 'the guard', merchant: 'the shopkeeper', innkeeper: 'the innkeeper', priest: 'the priest', scholar: 'the scholar', tamer: 'the beast-tamer', mayor: 'the mayor', king: 'the king', board: 'the guildmaster', citizen: null, shipwright: 'the shipwright' };
function townDefenders(pack, lv) {
  const out = [], b = TOWNS.get(pack.tkey), seen = new Set();
  const datas = b ? b.npcs.map((n) => n.data).filter((d) => d && d.role !== 'companion' && d.name && !/^envoy/.test(d.role)) : [];
  for (let i = datas.length; i < 6; i++) datas.push(genCitizen(pack.tkey + ':c' + i, 'citizen', false));
  for (const d of datas) {
    if (out.length >= 6 || seen.has(d.name)) continue; seen.add(d.name);
    const ch = evChar(RAID_ARCH[d.role] || 'martial', 'x', lv - 1, pack.id + '|' + d.name);
    ch.name = d.name; if (typeof RACE_BY_ID !== 'undefined' && RACE_BY_ID[d.raceId]) ch.race = RACE_BY_ID[d.raceId];
    ch.kit = genKit(pack.id + d.name, ch.race, ch.cls); ch.townRole = RAID_TAG[d.role] || null;
    out.push(ch);
  }
  return out;
}
{
  const bga = beginArena;
  beginArena = function (keep) {
    bga(keep); const pack = G.encPack; if (!pack || pack.ev !== 'raid' || keep === true) return;
    // swap the faceless militia for the actual people of the town
    for (const a of G.allies.slice()) if (/^Militia /.test(a.name || '')) { G.combatGroup.remove(a.mesh); if (a.bar) G.combatGroup.remove(a.bar); G.allies.splice(G.allies.indexOf(a), 1); }
    const P = G.P, defs = townDefenders(pack, pack.level);
    defs.forEach((ch, i) => { const a = makeAlly(ch); a.temp = true; a.townsfolk = true; a.pos.set(P.pos.x + (i - (defs.length - 1) / 2) * 2.6, 0, P.pos.z + 3 + (i % 2) * 1.5); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar); });
    pack.defenders = defs.map((c) => c.name);
    try { $('loc').textContent = 'Defending ' + (G.arena.townName || pack.tname) + ' • Battle'; } catch (e) {}
    if (defs.length) G.timers.push({ t: 2.2, fn: () => { const a = G.allies.find((x) => x.townsfolk && alive(x)); if (a && typeof partySay === 'function') partySay(a, new RNG((Math.random() * 1e9) | 0).pick(['For ' + pack.tname + '!', 'Not our homes. Not today!', 'I have a hammer and a grudge — where do you want me?', 'Stay close to us, hero. We know these streets.', 'They burned the bakery. They will pay for the bakery.'])); } });
  };
}
// ----- losing: run, with whoever is left; behind you the town burns -----
{
  const df = defeat;
  defeat = function () {
    const p = G.encPack;
    if (!p || p.ev !== 'raid' || !p.tkey) return df();
    if (G._raidLost) return; G._raidLost = true;
    G.state = 'dead'; G.mouse.l = G.mouse.r = false;
    const lost = Math.floor(G.gold * 0.1); G.gold -= lost;
    const finish = () => { G._raidLost = false; raidRetreat(p, lost); };
    if (G.cutsOff || !G.arena) { finish(); return; }
    playCut(retreatShots(p), finish);
  };
}
function retreatShots(p) {
  const P = G.P, H = P.ch.name.split(' ')[0], r = CUT_RNG(), A = G.arena;
  const folk = G.allies.filter((a) => !a.dead && a.m && a.m.g).slice(0, 5);
  for (const a of folk) { a.down = false; if (a.m.g) a.m.g.rotation.z = 0; }
  const foes = G.enemies.filter((e) => !e.dead && e.m && e.m.rig).slice(0, 6);
  const dancers = foes.map((e, i) => ({ m: e.m, d: DANCES2[i % DANCES2.length], ph: i, e }));
  const start = folk.map((a) => ({ a, x: a.pos.x, z: a.pos.z })), hx = P.pos.x, hz = P.pos.z;
  let rt = 0;
  const runAll = (k) => {
    rt += 1 / 60; const e = k * 22;
    for (const s of start) { const x = s.x * 0.6, z = s.z + e + 4; s.a.mesh.position.set(x, groundY(x, z), z); s.a.mesh.rotation.y = 0; try { animateModel(s.a.m, rt * 1.3 + s.x, 1.4, 1 / 60); } catch (er) {} }
    const ct = G.cut; if (ct && ct.hero) { const z = hz + e + 2; ct.hero.g.position.set(hx * 0.5, groundY(hx * 0.5, z), z); ct.hero.g.rotation.y = 0; ct.dpose = 'run'; }
    const cx = hx * 0.4 + 4, cz = hz + 26 + e * 0.6, ty = groundY(hx * 0.4, hz + e - 2); return [cx, Math.max(groundY(cx, cz), ty) + 2.6, cz, hx * 0.4, ty + 1.4, hz + e - 2];
  };
  let dt0 = 0;
  const cheer = (k) => { dt0 += 1 / 60; for (const s of dancers) danceModel(s, dt0); const a = 0.4 + k * 0.7; return [Math.cos(a) * 34, 15, Math.sin(a) * 34, 0, 1, -4]; };
  return [
    { cam: cheer, line: 'The raiders pour through the square from every street. ' + p.tname + ' cannot be held.', d: 4.4 },
    { cam: camClose(heroActor(), 0.5, 2.5), who: H, line: r.pick(['Fall back! Everyone — to the road, now!', 'We cannot hold it! Run — get the people out!', 'Leave it! Leave everything — just run!']), col: '#ffb090', voice: { name: P.ch.name, race: P.ch.race }, d: 2.8 },
    folk.length ? { cam: runAll, who: folk[0].name, line: r.pick(['My home… my whole life is in there.', 'Don’t look back. Whatever you do, don’t look back.', 'The children — did anyone get the children out?', 'Keep running. Keep running!']), col: '#9ff0b0', voice: folk[0], d: 4.2 } : { cam: runAll, line: 'You run.', d: 3 },
    { cam: (k) => { runAll(1); const cx = hx * 0.4 - 6, cz = hz + 70 + k * 10; return [cx, Math.max(24 + k * 6, groundY(cx, cz) + 4), cz, 0, 6, -6]; }, line: 'Behind you, ' + p.tname + ' burns. By morning there will be nothing left but ash and empty streets.', d: 5 },
  ];
}
function raidRetreat(p, lost) {
  const t = townByKey(p.tkey), P = G.P;
  ruinTown(p.tkey, 'raid');
  try { $('gameover').classList.add('hidden'); } catch (e) {}
  G.dgRoom = 0; leaveArena();
  P.down = false; P.dead = false; P.hp = P.maxHp * 0.4; P.mana = P.maxMana * 0.5; P.stam = P.maxStam;
  let x = G.savedPos ? G.savedPos.x : P.pos.x, z = G.savedPos ? G.savedPos.z : P.pos.z;
  if (t) { const dx = x - t.x, dz = z - t.z, L = Math.hypot(dx, dz) || 1; for (let d = 120; d < 260; d += 10) { x = t.x + (dx / L) * d; z = t.z + (dz / L) * d; if (heightAt(x, z) > WL + 0.4) break; } }
  P.pos.set(x, 0, z); P.pos.y = heightAt(x, z); if (t) P.yaw = Math.atan2(x - t.x, z - t.z); G.savedPos = P.pos.clone();
  G.state = 'explore'; G.graceT = 12; G.curBiome = ''; G.fKey = ''; syncFollowers(true); updateChunks(x, z, 40); updateTowns(x, z); saveGame(); fade(false);
  banner(p.tname + ' has fallen', 'Its people scatter into the wilds. The town is abandoned' + (lost ? ' — and ' + lost + ' gold was lost in the flight.' : '.'), 5600);
}
