// ---------- cutscenes, done properly: the dying comrade, the funeral at home, and things worth defending ----------
// ----- where a fallen ally's body actually lies -----
function bodyPose(a) {
  const m = a.m, s = (m && m.sc) || 1, gy = groundY(a.pos.x, a.pos.z), yaw = a.yaw || 0, hh = 1.75 * s;
  if (m && m.g) { m.g.visible = true; m.g.rotation.set(0, yaw, Math.PI / 2); m.g.position.set(a.pos.x, gy + 0.3 * s, a.pos.z); }
  const head = { x: a.pos.x - Math.cos(yaw) * hh, z: a.pos.z + Math.sin(yaw) * hh };
  const torso = { x: lerp(a.pos.x, head.x, 0.5), z: lerp(a.pos.z, head.z, 0.5) };
  return { gy, head, torso, n: { x: Math.sin(yaw), z: Math.cos(yaw) }, s };
}
deathCut = function (a, rec) {
  const r = CUT_RNG(), P = G.P, H = P.ch.name, first = a.name.split(' ')[0];
  if (a.bar) a.bar.visible = false;
  let B = bodyPose(a);
  const sx = P.pos.x, sz = P.pos.z;
  const side = ((sx - B.torso.x) * B.n.x + (sz - B.torso.z) * B.n.z) >= 0 ? 1 : -1;
  const K = { x: B.torso.x + B.n.x * side * 1.0, z: B.torso.z + B.n.z * side * 1.0 };
  const kyaw = Math.atan2(-(B.torso.x - K.x), -(B.torso.z - K.z));
  const kneel = { pos: { x: K.x, y: B.gy, z: K.z }, h: 1.45, yaw: kyaw, name: H };
  const face = { pos: { x: B.head.x, y: B.gy, z: B.head.z }, h: 0.55, yaw: Math.atan2(-B.n.x * side, -B.n.z * side) + Math.PI, name: a.name };
  const hold = () => { B = bodyPose(a); const ct = G.cut; if (ct && ct.hero) { ct.hero.g.position.set(K.x, groundY(K.x, K.z), K.z); ct.hero.g.rotation.y = kyaw; ct.dpose = 'kneel'; } };
  const shots = [];
  // 1. the body, from the far side, low
  shots.push({ cam: (k) => { B = bodyPose(a); const ax = B.head.x - B.torso.x, az = B.head.z - B.torso.z, cx = B.torso.x - B.n.x * side * (4.4 - k * 0.6) - ax * 0.8, cz = B.torso.z - B.n.z * side * (4.4 - k * 0.6) - az * 0.8; return [cx, B.gy + 1.5, cz, B.torso.x, B.gy + 0.45, B.torso.z]; }, line: a.name + ' crumples to the ground — and this time does not try to rise.', d: 3, fn: () => { if (G.cut) G.cut.dpose = 'stand'; } });
  // 2. the hero runs to them: a wide shot that holds both in frame
  const mx = (sx + K.x) / 2, mz = (sz + K.z) / 2, dx = K.x - sx, dz = K.z - sz, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L, back = Math.max(6, L * 0.75);
  shots.push({ cam: (k) => {
    B = bodyPose(a); const ct = G.cut, e = Math.min(1, k * 1.3), x = lerp(sx, K.x, e), z = lerp(sz, K.z, e);
    if (ct && ct.hero) { ct.hero.g.position.set(x, groundY(x, z), z); ct.hero.g.rotation.y = e < 1 ? Math.atan2(-dx, -dz) : kyaw; ct.dpose = e < 1 ? 'run' : 'kneel'; }
    return [mx + px * back, B.gy + 2.4, mz + pz * back, lerp(mx, B.torso.x, 0.5), B.gy + 0.9, lerp(mz, B.torso.z, 0.5)];
  }, who: H, line: r.pick(HERO_NO), col: '#ff8a7a', voice: { name: H, race: P.ch.race }, d: 3 });
  // 3. their last words: over the kneeling hero's shoulder, down onto the comrade's face
  shots.push({ cam: (k) => { hold(); const ax = B.head.x - B.torso.x, az = B.head.z - B.torso.z, d = 2.6 - k * 0.3; return [B.head.x - B.n.x * side * d + ax * 0.9, B.gy + 1.25 - k * 0.1, B.head.z - B.n.z * side * d + az * 0.9, lerp(B.head.x, K.x, 0.35), B.gy + 0.55, lerp(B.head.z, K.z, 0.35)]; }, who: a.name, line: rec.words, col: '#9ff0b0', voice: a, d: 5 });
  // 4. the hero, holding them
  shots.push({ cam: (k) => { hold(); const ax = B.head.x - B.torso.x, az = B.head.z - B.torso.z, cx = B.torso.x - B.n.x * side * (1.9 + k * 0.3) + ax * 0.7, cz = B.torso.z - B.n.z * side * (1.9 + k * 0.3) + az * 0.7; return [cx, B.gy + 1.45, cz, K.x, B.gy + 1.15, K.z]; }, who: H, line: r.pick(HERO_GRIEF), col: '#ff8a7a', voice: { name: H, race: P.ch.race }, d: 3.6 });
  const others = G.allies.filter((x) => x.kind === 'ally' && !x.dead && !x.down && x !== a);
  if (others.length && r.chance(0.75)) { const o = r.pick(others); faceEach([o], B.torso.x, B.torso.z); shots.push({ cam: (k) => { hold(); return camClose(o, 0.5, 2.6)(k); }, who: o.name, line: r.pick([first + '! No…', 'They will pay for this. Every one of them.', 'Get up. Please get up.', 'Not ' + first + '. Anyone but ' + first + '.']), col: '#9ff0b0', voice: o, d: 3 }); }
  // 5. the camera rises away from the two of them
  shots.push({ cam: (k) => { hold(); const e = k * k * (3 - 2 * k), ax = B.head.x - B.torso.x, az = B.head.z - B.torso.z; return [B.torso.x + B.n.x * side * (3.2 + e * 5) + ax * (1.2 + e * 1.5), B.gy + 1.3 + e * 2.6, B.torso.z + B.n.z * side * (3.2 + e * 5) + az * (1.2 + e * 1.5), B.torso.x, B.gy + 0.7, B.torso.z]; }, line: first + ' is gone.', d: 3.2 });
  playCut(shots, () => { B = bodyPose(a); banner(a.name + ' has died', 'They will be remembered', 2800); });
};
// ----- the funeral: after the battle, at the grave beside the nearest town, the whole party gathered -----
funeralCut = function (dead) { G.pendingFuneral = (G.pendingFuneral || []).concat(dead); G.lootT = Math.min(G.lootT > 100 ? 2.5 : G.lootT || 2.5, 2.5); };
function graveIndex(rec) { const L = fallenList(), k = rec.town || 'wild'; let n = 0; for (const f of L) { if ((f.town || 'wild') !== k) continue; if (f === rec || (f.id === rec.id && f.chapter === rec.chapter && f.name === rec.name)) return n; n++; } return n; }
function graveKey(f) { return f.id + '|' + f.chapter + '|' + f.name; }
function townFuneral(dead) {
  const rec = dead[0], P = G.P, idx = graveIndex(rec), s = graveSpot(rec, idx), rot = Math.atan2(rec.tx - s.x, rec.tz - s.z), cs = Math.cos(rot), sn = Math.sin(rot);
  const W = (lx, lz) => ({ x: s.x + lx * cs + lz * sn, z: s.z - lx * sn + lz * cs });
  fade(true);
  setTimeout(() => {
    const foot = W(0, 4.4); P.pos.set(foot.x, 0, foot.z); P.pos.y = heightAt(foot.x, foot.z); P.yaw = Math.atan2(-(s.x - foot.x), -(s.z - foot.z));
    try { updateChunks(foot.x, foot.z, 49); updateTowns(foot.x, foot.z); } catch (e) {}
    for (const d of dead) { const k = graveKey(d); if (!G.graveMeshes.has(k)) G.graveMeshes.set(k, buildGrave(d, graveIndex(d))); }
    const sy = heightAt(s.x, s.z);
    // the mourners: everyone still in the party, round the mound, heads bowed
    const slots = [[-2.3, 1.2], [2.3, 1.2], [-2.6, 2.9], [2.6, 2.9], [-1.4, 4.2], [1.4, 4.2]];
    const mourners = G.party.slice(0, 6).map((c, i) => {
      const w = W(slots[i][0], slots[i][1]), y = heightAt(w.x, w.z); let m = null;
      try { m = buildHumanoid(heroOpts(c)); m.g.position.set(w.x, y, w.z); m.g.rotation.y = Math.atan2(-(s.x - w.x), -(s.z - w.z)); G.scene.add(m.g); } catch (e) { m = null; }
      return { c, m, act: { pos: { x: w.x, y, z: w.z }, h: 2.3 * (c.race.sc || 1), yaw: Math.atan2(-(s.x - w.x), -(s.z - w.z)), name: c.name, hero: c } };
    });
    for (const f of G.followers || []) if (f.m) f.m.g.visible = false;
    G._cutActors = mourners.map((mo) => mo.act);
    let tt = 0;
    const bow = () => { tt += 1 / 60; for (const mo of mourners) if (mo.m) { try { animateModel(mo.m, tt, 0, 1 / 60); } catch (e) {} if (mo.m.parts && mo.m.parts.head) mo.m.parts.head.rotation.x = 0.45; } };
    const r = CUT_RNG(), names = dead.map((d) => d.name.split(' ')[0]), N = names.join(' and '), tn = rec.tname || 'the town';
    const shots = [
      { cam: (k) => { bow(); const a = rot + 0.9 + k * 0.5, R = 11 - k * 2; return [s.x + Math.sin(a) * R, sy + 5.5 - k * 1.5, s.z + Math.cos(a) * R, s.x, sy + 1, s.z]; }, line: 'They carry ' + N + ' back to ' + tn + ', and dig ' + (dead.length > 1 ? 'the graves' : 'the grave') + ' on the rise above the rooftops.', d: 5 },
    ];
    for (const mo of r.shuffle(mourners.slice()).slice(0, 3)) shots.push({ cam: (k) => { bow(); return camClose(mo.act, r.chance(0.5) ? 0.5 : -0.5, 2.4)(k); }, who: mo.c.name, line: fill(r.pick(MOURN), { N: names[0] }), col: '#9ff0b0', voice: mo.c, d: 3.8 });
    shots.push({ cam: (k) => { bow(); return camClose(heroActor(), 0.5, 2.6)(k); }, who: P.ch.name, line: fill(r.pick(EULOGY), { N }), col: '#e8d8b0', voice: { name: P.ch.name, race: P.ch.race }, d: 4.8 });
    for (const d of dead) {
      const gm = G.graveMeshes.get(graveKey(d)), gx = gm ? gm.x : s.x, gz = gm ? gm.z : s.z, gyy = heightAt(gx, gz), ra = Math.atan2(rec.tx - gx, rec.tz - gz);
      shots.push({ cam: (k) => { bow(); const fx = gx + Math.sin(ra) * (2.6 - k * 0.5) + Math.cos(ra) * 0.6, fz = gz + Math.cos(ra) * (2.6 - k * 0.5) - Math.sin(ra) * 0.6; return [fx, gyy + 1.3, fz, gx, gyy + 1.0, gz]; }, line: 'Here lies ' + d.name + ', ' + (RACE_BY_ID[d.raceId] ? RACE_BY_ID[d.raceId].n : '') + ' ' + (CLS_BY_ID[d.clsId] ? CLS_BY_ID[d.clsId].n : '') + '. “' + d.words + '”', d: 5 });
    }
    shots.push({ cam: (k) => { bow(); const e = k * k * (3 - 2 * k), a = rot + Math.PI + 0.4; return [s.x + Math.sin(a) * (6 + e * 18), sy + 3 + e * 12, s.z + Math.cos(a) * (6 + e * 18), lerp(s.x, rec.tx, e * 0.5), sy + 1, lerp(s.z, rec.tz, e * 0.5)]; }, line: 'One by one they lay flowers on the stone. Then the road calls, and they answer it.', d: 4.6 });
    fade(false);
    playCut(shots, () => {
      G._cutActors = null;
      for (const mo of mourners) if (mo.m && mo.m.g.parent) mo.m.g.parent.remove(mo.m.g);
      for (const f of G.followers || []) if (f.m) f.m.g.visible = true;
      G.fKey = ''; try { syncFollowers(true); } catch (e) {}
      saveGame();
    });
  }, 520);
}
{
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue(dt);
    if (G.pendingFuneral && G.pendingFuneral.length && G.state === 'explore' && !G.cut && !G.inArena && !G.sail && !G.dialog) { const d = G.pendingFuneral; G.pendingFuneral = null; if (G.cutsOff) return; townFuneral(d); }
  };
  // nothing on the road may start a fight in the middle of a cutscene
  const se = startEncounter;
  startEncounter = function (pack) { if (G.cut && !(pack && pack.dockAction)) return; return se(pack); };
  const up = updatePlayer;
  updatePlayer = function (dt) { if (G.cut && G.sail) return; return up(dt); };
}
// ----- a real farmstead for "Hold the Farmstead" -----
function farmItems(items, ox, oz, H, rng, burn) {
  const wall = '#c9b08a', roof = burn ? '#5a3a2a' : '#8a3a2a', wood = '#6a4a2e';
  const add = (geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => items.push({ geo, m: mat(ox + x, H(ox + x, oz + z) + y, oz + z, sx, sy, sz, rx || 0, ry || 0, rz || 0), c: C(c) });
  // farmhouse
  add(GEO.box, 0, 1.8, 0, 7, 3.6, 5.5, wall); add(GEO.box, 0, 0.2, 0, 7.4, 0.4, 5.9, '#7a7068');
  add(GEO.cone4, 0, 4.9, 0, 9.6, 2.8, 7.6, roof, 0, Math.PI / 4, 0); add(GEO.box, 2.2, 5.2, 0.8, 0.8, 2.4, 0.8, '#8a8078');
  add(GEO.box, 0, 1.1, 2.8, 1.3, 2.2, 0.15, '#3a2a1e'); add(GEO.box, -2.3, 2.1, 2.78, 1, 0.9, 0.1, '#e8d890'); add(GEO.box, 2.3, 2.1, 2.78, 1, 0.9, 0.1, '#e8d890');
  // barn
  add(GEO.box, -10, 2.2, -2, 6, 4.4, 8, '#8a2a22'); add(GEO.cone4, -10, 5.6, -2, 8.4, 2.6, 11, '#4a3a32', 0, Math.PI / 4, 0); add(GEO.box, -6.95, 1.6, -2, 0.12, 3.2, 3.4, '#e8dcc8');
  add(GEO.box, -6.94, 1.6, -2, 0.1, 0.25, 3.6, '#5a1a14', Math.PI / 4.6, 0, 0); add(GEO.box, -6.94, 1.6, -2, 0.1, 0.25, 3.6, '#5a1a14', -Math.PI / 4.6, 0, 0);
  // haystacks, crop rows, fence, a scarecrow
  for (const [x, z] of [[-6, 5], [-7.5, 6.5], [6, -6]]) add(GEO.cyl8, x, 0.7, z, 1.8, 1.4, 1.8, '#d8b858');
  for (let i = 0; i < 6; i++) add(GEO.box, 9 + i * 1.4, 0.25, 0, 0.7, 0.5, 9, i % 2 ? '#6a8a3a' : '#5a4630');
  for (let i = 0; i <= 8; i++) { add(GEO.cyl8, 7.6 + i * 1.3, 0.6, -5, 0.14, 1.2, 0.14, wood); add(GEO.cyl8, 7.6 + i * 1.3, 0.6, 5, 0.14, 1.2, 0.14, wood); }
  add(GEO.box, 12.8, 0.8, -5, 10.6, 0.12, 0.1, wood); add(GEO.box, 12.8, 0.8, 5, 10.6, 0.12, 0.1, wood);
  add(GEO.cyl8, 12, 1.4, 1.5, 0.12, 2.8, 0.12, wood); add(GEO.box, 12, 2.2, 1.5, 1.6, 0.12, 0.12, wood); add(GEO.sph, 12, 2.95, 1.5, 0.5, 0.5, 0.5, '#d8b858'); add(GEO.cone, 12, 3.35, 1.5, 0.8, 0.45, 0.8, '#5a4630');
  add(GEO.box, 4.5, 0.5, 4, 1.6, 1, 1, '#7a5432'); add(GEO.cyl8, 4.5, 0.5, 5.2, 0.8, 1, 0.8, '#7a5432');
}
{
  const sc = spawnCamp;
  spawnCamp = function (q, spec) {
    const had = G.camps.has(spec.id); sc(q, spec); const pk = G.camps.get(spec.id); if (!pk || had || !pk.qdef || pk.farmBuilt) return;
    pk.farmBuilt = true; const items = [], ox = spec.x + 16, oz = spec.z + 10;
    farmItems(items, ox, oz, (x, z) => heightAt(x, z), new RNG(spec.id), false);
    pk.group.add(propMesh(items, true));
    const lb = labelSprite('The Farmstead', '#ffe8a8'); lb.position.set(ox, heightAt(ox, oz) + 9, oz); lb.scale.set(7, 1.3, 1); pk.group.add(lb);
  };
  const ao = arenaOpts;
  arenaOpts = function (pack) {
    if (pack && pack.qdef) return { farm: true };
    if (pack && pack.kind === 'camp' && !pack.enc) return { camp: pack.qrescue ? 'rescue' : pack.qwanted ? 'bandit' : 'camp' };
    return ao(pack);
  };
  const ba = buildArena;
  buildArena = function (bk, seed, opt) {
    const A = ba(bk, seed, opt); if (!opt || !(opt.farm || opt.camp)) return A;
    const items = [], rng = new RNG(seed), H = (x, z) => A.h(x, z);
    if (opt.farm) {
      // the farm stands behind you; they come for it from the north
      farmItems(items, 0, 27, H, rng, false);
      for (const [x, z, r] of [[0, 27, 4.2], [-10, 25, 4.4], [-6, 32, 1], [-7.5, 33.5, 1], [6, 21, 1]]) A.colliders.push({ x, z, r });
      A.farmAt = { x: 0, z: 24.2 };
    } else {
      // an enemy camp: tents, a fire, a palisade at the back, crates, a banner
      const tent = (x, z, c) => { items.push({ geo: GEO.cone4, m: mat(x, H(x, z) + 1.5, z, 3.6, 3, 3.6, 0, Math.PI / 4, 0), c: C(c) }, { geo: GEO.box, m: mat(x, H(x, z) + 0.7, z + 1.5, 0.8, 1.4, 0.1, 0, 0, 0), c: C('#1e1612') }); A.colliders.push({ x, z, r: 2 }); };
      tent(-14, -10, '#6a5a42'); tent(13, -12, '#5a4a3a'); tent(-6, -22, '#7a6a4a'); tent(18, 2, '#5a4a3a');
      items.push({ geo: GEO.cyl8, m: mat(2, H(2, -6) + 0.15, -6, 2.4, 0.3, 2.4, 0, 0, 0), c: C('#3a3430') }); A.colliders.push({ x: 2, z: -6, r: 1.2 });
      for (let i = 0; i < 18; i++) { const a = Math.PI * 1.15 + (i / 17) * Math.PI * 0.7, x = Math.cos(a) * 31, z = Math.sin(a) * 31; items.push({ geo: GEO.cyl8, m: mat(x, H(x, z) + 2, z, 0.6, 4 + (i % 3) * 0.6, 0.6, 0, 0, 0), c: C('#5a4026') }, { geo: GEO.cone, m: mat(x, H(x, z) + 4.6 + (i % 3) * 0.3, z, 0.6, 0.9, 0.6, 0, 0, 0), c: C('#5a4026') }); }
      for (const [x, z] of [[-9, -2], [-10, -3.2], [8, -18], [16, -6]]) { items.push({ geo: GEO.box, m: mat(x, H(x, z) + 0.5, z, 1, 1, 1, 0, rng.next(), 0), c: C('#7a5432') }); A.colliders.push({ x, z, r: 0.7 }); }
      items.push({ geo: GEO.cyl8, m: mat(-2, H(-2, -16) + 3, -16, 0.15, 6, 0.15, 0, 0, 0), c: C('#3a2a1a') }, { geo: GEO.box, m: mat(-1, H(-2, -16) + 5, -16, 1.8, 1.2, 0.05, 0, 0, 0), c: C(opt.camp === 'bandit' ? '#1a1a1a' : '#7a1a1a') });
      A.campFire = flameMesh(2, H(2, -6) + 0.2, -6, 0.8); A.group.add(A.campFire); addSmoke(A.group, 2, H(2, -6) + 2, -6, { k: 0.5, dark: false }); A.flames = [A.campFire];
      if (opt.camp === 'rescue') {
        // the captive, tied to a stake at the back of the camp
        items.push({ geo: GEO.cyl8, m: mat(6, H(6, -24) + 1.4, -24, 0.25, 2.8, 0.25, 0, 0, 0), c: C('#4a3424') });
        try { const ch = evChar('support', 'Captive', 1, 'cap' + seed), m = buildHumanoid(heroOptsRC(ch.race, ch.cls)); m.g.position.set(6, H(6, -24), -23.4); m.g.rotation.y = Math.PI; A.group.add(m.g); A.captive = m;
          if (m.parts) { if (m.parts.armL) m.parts.armL.rotation.set(0.5, 0, 0.3); if (m.parts.armR) m.parts.armR.rotation.set(0.5, 0, -0.3); if (m.parts.head) m.parts.head.rotation.x = 0.4; } } catch (e) {}
        A.colliders.push({ x: 6, z: -24, r: 1 });
      }
    }
    A.group.add(propMesh(items, true));
    return A;
  };
  const bga = beginArena;
  beginArena = function (keep) {
    bga(keep); const p = G.encPack; if (!p || !p.qdef || keep === true || !G.arena || !G.arena.farmAt) return;
    // the farmhouse is something to protect: if it falls, the farm burns
    const lv = p.level, ch = evChar('support', 'Farmhouse', lv, p.id + 'farm'); ch.name = 'The Farmhouse';
    const a = makeAlly(ch); a.temp = true; a.ward = true; a.wagon = true; a.farm = true; a.name = 'The Farmhouse';
    G.combatGroup.remove(a.mesh); const g = new THREE.Group(); a.m = { g, parts: {}, mats: [], h: 6, shape: 'crystal' }; a.mesh = g; a.h = 6; a.r = 3.4;
    a.maxHp *= 6; a.hp = a.maxHp; a.def *= 2.5; a.spd = 0; a.pos.set(G.arena.farmAt.x, 0, G.arena.farmAt.z);
    G.allies.push(a); G.combatGroup.add(g); if (a.bar) { a.bar.scale.multiplyScalar(2); G.combatGroup.add(a.bar); }
    p.farmAlly = a;
    // the family hides behind it and the farmer fights beside you
    const fm = evChar('martial', 'Farmer', lv - 1, p.id + 'farmer'); fm.name = 'Farmer ' + fm.name.split(' ').pop(); const f = makeAlly(fm); f.temp = true; f.pos.set(3, 0, 19); G.allies.push(f); G.combatGroup.add(f.mesh); if (f.bar) G.combatGroup.add(f.bar);
    G.timers.push({ t: 2.4, fn: () => { if (typeof partySay === 'function') partySay(f, 'My family is inside. Please — do not let them reach the house!'); } });
  };
  // the raiders go for the house as often as for you
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    const p = G.encPack;
    if (p && p.farmAlly && alive(p.farmAlly) && e.ai && !e.boss && (e.k === undefined || true)) { if (e.ai.farmT === undefined) e.ai.farmT = Math.random() < 0.45 ? 1 : 0; if (e.ai.farmT) { e.ai.tgt = p.farmAlly; e.ai.retarget = 1; } }
    return ea(e, dt);
  };
  const kl = kill;
  kill = function (e, src) {
    const was = e && (e.dead || e.down); kl(e, src);
    if (!e || was || !e.farm) return;
    const p = G.encPack; if (!p || G.state !== 'combat') return;
    p.farmLost = true; p.abandon = true;
    banner('The farmhouse burns', 'You could not hold them back. The farm is lost — for now.', 4200); sfx('boom'); G.shake = 0.5;
    if (e.mesh) { const fl = flameMesh(e.pos.x, groundY(e.pos.x, e.pos.z) + 5, e.pos.z, 2.2); G.arena.group.add(fl); (G.arena.flames = G.arena.flames || []).push(fl); addSmoke(G.arena.group, e.pos.x, groundY(e.pos.x, e.pos.z) + 7, e.pos.z, { k: 1.4 }); }
    for (const x of G.enemies) if (!x.dead) { x.dead = true; x.fade = 0.5; }
    G.state = 'victory'; G.lootT = 4.5; G.midRoom = false; G.leaving = false;
  };
  const ea2 = endArena;
  endArena = function () { const p = G.encPack; ea2(); if (p && p.farmLost) setTimeout(() => { p.farmLost = false; toast('The farm can still be saved — the raiders are regrouping at the same place.'); }, 1200); };
  const vc = victory;
  victory = function () { vc(); const p = G.encPack; if (p && p.qrescue && G.arena && G.arena.captive && !p.farmLost) { const m = G.arena.captive; if (m.parts) { if (m.parts.armL) m.parts.armL.rotation.set(0, 0, 2.6); if (m.parts.armR) m.parts.armR.rotation.set(0, 0, -2.6); if (m.parts.head) m.parts.head.rotation.x = -0.2; } toast(p.qrescue + ' is free!'); } };
}
// the farm and the camp fire flicker
{ const ucb = updateCombat; updateCombat = function (dt) { ucb(dt); const A = G.arena; if (A && A.flames && !A.townName) for (let i = 0; i < A.flames.length; i++) A.flames[i].scale.y = 1 + Math.sin(G.time * 12 + i) * 0.12; }; }
// a fallen ally lies on the ground, not half inside it
{ const sy = syncEnt; syncEnt = function (e, dt) { sy(e, dt); if (e.kind === 'ally' && (e.down || e.dead) && e.m && e.m.g && Math.abs(e.m.g.rotation.z) > 1) e.mesh.position.y += 0.3 * (e.m.sc || 1); }; }
// safety net for every cutscene: the camera never dips under the ground (or the sea)
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt); if (!G.cut || !G.camera) return;
    const p = G.camera.position; if (!isFinite(p.x + p.y + p.z)) return;
    const gy = Math.max(groundY(p.x, p.z), G.inArena ? -99 : WL);
    if (p.y < gy + 0.45) p.y = gy + 0.45;
  };
}
