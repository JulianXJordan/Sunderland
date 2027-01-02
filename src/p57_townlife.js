// ---------- living towns: townsfolk stand in their own ways, and the streets fill with people going about their day ----------
const STANCES = ['crossed', 'hips', 'back', 'clasp', 'chin', 'wave', 'relaxed'];
const ROLE_STANCE = { guard: ['back', 'crossed'], captain: ['back'], king: ['back', 'hips'], merchant: ['clasp', 'hips', 'wave'], priest: ['clasp'], scholar: ['chin', 'back'],
  smith: ['crossed', 'hips'], armorer: ['crossed', 'hips'], innkeeper: ['hips', 'wave'], tavern: ['hips'], tamer: ['crossed', 'hips'], board: ['crossed', 'back'], mayor: ['back', 'clasp'], shipwright: ['hips', 'crossed'], arenamaster: ['crossed', 'hips'] };
function stanceFor(seed, role) { const l = ROLE_STANCE[role] || STANCES; return l[(hashStr('stance|' + seed) >>> 0) % l.length]; }
// hand targets in torso space for each stance (shoulders sit at y 1.6, forward is -z)
function stanceHands(m, st, t) {
  const H = m.hand, sx = H.sxR;
  switch (st) {
    case 'crossed': return [[-sx * 0.15, 1.08, -0.2], [sx * 0.15, 1.04, -0.18]]; // folded, not reaching (audit Dec 31)
    case 'hips': return [[sx * 0.82, 0.98, 0.03], [-sx * 0.82, 0.98, 0.03]];
    case 'back': return [[sx * 0.15, 0.98, 0.3], [-sx * 0.15, 0.98, 0.3]];
    case 'clasp': return [[0.05, 0.94, -0.2], [-0.05, 0.94, -0.2]];
    case 'chin': return [[0.04, 1.86 + Math.sin(t * 0.7) * 0.01, -0.24], [sx * 0.32, 1.24, -0.28]];
    case 'wave': { const c = (t % 9) / 2.4; if (c < 1) { const up = Math.sin(Math.min(1, c * 4) * Math.PI / 2) * (c > 0.85 ? (1 - c) / 0.15 : 1); return [[lerp(sx + 0.1, sx + 0.2 + Math.sin(t * 11) * 0.16, up), lerp(0.92, 2.25, up), lerp(-0.06, -0.18, up)], null]; } return null; }
    case 'shopping': return [[sx * 0.55, 1.12, -0.3], null]; // a basket held in front
    default: return null;
  }
}
{
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) {
    ah(m, t, mv, dt);
    if (!m.stance || !m.parts || m.parts.wp || !m.hand) return;
    const k = m.idleK || 0, hs = stanceHands(m, m.stance, t); if (!hs || k <= 0.01) return;
    const H = m.hand, P = m.parts;
    if (hs[0]) solveArm(m, 1, lerp3(freeHand(H, 1, t, mv, 8), hs[0], k), P.armR, P.elR);
    if (hs[1]) solveArm(m, -1, lerp3(freeHand(H, -1, t, mv, 8), hs[1], k), P.armL, P.elL);
    if (m.stance === 'back' && P.head) P.head.rotation.x -= 0.05 * k;
  };
  const an = addNpc;
  addNpc = function (b, data, px, pz, fx, fz) {
    an(b, data, px, pz, fx, fz); const n = b.npcs[b.npcs.length - 1]; if (!n || !n.mesh) return;
    n.mesh.stance = stanceFor(data.id || data.name || px, data.role); n.ph = (hashStr('ph|' + (data.id || data.name)) % 1000) / 37;
  };
}
// ----- the people in the streets -----
const WALK_CLOTH = ['#7a5a3a', '#5a6a8a', '#8a4a3a', '#6a7a4a', '#9a8a6a', '#4a4a5a', '#a86a4a', '#6a4a6a', '#8a8a7a', '#3a5a5a', '#b08a5a', '#7a3a4a'];
function walkerModel(rng, kid, guard) {
  const race = rng.pick(RACES.filter((r) => !/giant/i.test(r.id))), cloth = rng.pick(WALK_CLOTH);
  const o = { skin: race.skin, cloth, sc: race.sc * (kid ? 0.6 : rng.range(0.94, 1.04)), weapon: guard ? 'spear' : null, rid: race.id, armor: !!guard, hair: shade(race.skin, rng.range(0.3, 0.6)), hs: rng.int(0, 4), robe: !kid && !guard && rng.chance(0.25), hood: !kid && rng.chance(0.15), tabard: guard ? '#7a1a1a' : null, cape: guard && rng.chance(0.5) ? '#3a3a4a' : null, name: 'w' + rng.int(1, 1e9), outfit: guard ? 'guard' : kid ? rng.pick(['peasant', 'peasant', 'deckhand']) : rng.pick(['peasant', 'peasant', 'traveler', 'smith', 'merchant', 'deckhand', 'monk', 'gambeson']) };
  const m = buildHumanoid(o);
  m.stance = guard ? 'back' : kid ? null : rng.pick(['shopping', 'relaxed', 'back', 'clasp', 'crossed', 'hips']);
  if (m.stance === 'shopping') { // a basket of bread and apples
    const bk = new THREE.Group(); bk.add(mkMesh(GEO.cyl8, 0x8a6a3a, 0.42, 0.24, 0.3, 0, 0, 0), mkMesh(GEO.sph, 0xc84a3a, 0.12, 0.12, 0.12, 0.08, 0.14, 0), mkMesh(GEO.box, 0xd8b070, 0.2, 0.1, 0.1, -0.08, 0.14, 0.02));
    bk.position.set(0.3 * (m.hand.sxR / 0.5), 1.0, -0.36); m.upper.add(bk);
  }
  return m;
}
function streetPoint(b, rng) {
  const t = b.t;
  if (b.city) { if (rng.chance(0.45)) { const a = rng.range(0, TAU), r = rng.range(6, 16); return { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r }; } const ax = rng.chance(0.5), d = rng.range(20, 88) * (rng.chance(0.5) ? 1 : -1), l = rng.range(-2.6, 2.6); return ax ? { x: t.x + d, z: t.z + l } : { x: t.x + l, z: t.z + d }; }
  const a = rng.range(0, TAU), r = rng.range(5, 11.5); return { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r };
}
function addWalkers(b) {
  if (!b || b.ruin || b.walkers) return;
  const t = b.t, tier = townTier(t), rng = new RNG(WORLD_SEED + '|walk|' + t.key);
  b.city = tier >= 3;
  const n = [2, 4, 6, 10, 14][Math.min(4, tier)], kids = Math.max(2, Math.round(n * 0.3)) & ~1, guards = tier >= 3 ? 2 + (tier >= 4 ? 2 : 0) : 0;
  b.walkers = [];
  for (let i = 0; i < n + kids + guards; i++) {
    const kid = i >= n && i < n + kids, guard = i >= n + kids, p = streetPoint(b, rng);
    let m = null; try { m = walkerModel(rng, kid, guard); } catch (e) { continue; }
    m.g.position.set(p.x, heightAt(p.x, p.z), p.z); b.group.add(m.g);
    const w = { m, x: p.x, z: p.z, kid, guard, spd: kid ? rng.range(3.2, 4.2) : guard ? 1.5 : rng.range(1.2, 1.8), wait: rng.range(0, 4), ph: rng.range(0, 50), rng: new RNG(t.key + '|w' + i) };
    const tp = streetPoint(b, w.rng); w.tx = tp.x; w.tz = tp.z;
    if (guard) { const ax = i % 2 === 0; w.patrol = ax ? [[t.x - 80, t.z + 3.2], [t.x + 80, t.z + 3.2]] : [[t.x - 3.2, t.z - 80], [t.x - 3.2, t.z + 80]]; w.pi = 0; w.tx = w.patrol[0][0]; w.tz = w.patrol[0][1]; }
    b.walkers.push(w);
  }
  // children play tag in pairs
  const ks = b.walkers.filter((w) => w.kid); for (let i = 0; i + 1 < ks.length; i += 2) { ks[i].chase = ks[i + 1]; ks[i + 1].it = ks[i]; }
}
function tickWalkers(b, dt, P) {
  const t = b.t, cityR = b.city ? 5.5 : 3;
  for (const w of b.walkers) {
    let moving = false;
    if (w.it && !w.chase) { // the runner: flee when chased close, otherwise wander
      const c = w.it, d = Math.hypot(c.x - w.x, c.z - w.z);
      if (d < 4 && !w.wait) { const a = Math.atan2(w.z - c.z, w.x - c.x) + w.rng.range(-0.6, 0.6); w.tx = w.x + Math.cos(a) * 6; w.tz = w.z + Math.sin(a) * 6; }
    }
    if (w.chase) { // "it": run after the other child; tag, and swap
      const o = w.chase, d = Math.hypot(o.x - w.x, o.z - w.z);
      w.tx = o.x; w.tz = o.z;
      if (d < 0.9) { w.chase = null; w.it = o; o.it = null; o.chase = w; o.wait = 1.2; const p = streetPoint(b, w.rng); w.tx = p.x; w.tz = p.z; w.wait = 0; }
    }
    if (w.wait > 0) w.wait -= dt;
    else {
      const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
      if (d < 0.5 && !w.chase) {
        if (w.patrol) { w.pi = 1 - w.pi; w.tx = w.patrol[w.pi][0]; w.tz = w.patrol[w.pi][1]; w.wait = 3; }
        else { w.wait = w.kid ? w.rng.range(0.3, 1.5) : w.rng.range(1.5, 7); const p = streetPoint(b, w.rng); w.tx = p.x; w.tz = p.z;
          // go round the well or fountain, not through it
          const mx = (w.x + w.tx) / 2 - t.x, mz = (w.z + w.tz) / 2 - t.z; if (Math.hypot(mx, mz) < cityR + 1.5) { const a = Math.atan2(mz, mx); w.via = { x: t.x + Math.cos(a) * (cityR + 3.5), z: t.z + Math.sin(a) * (cityR + 3.5) }; } }
      } else {
        const tx = w.via ? w.via.x : w.tx, tz = w.via ? w.via.z : w.tz, ex = tx - w.x, ez = tz - w.z, e = Math.hypot(ex, ez);
        if (w.via && e < 0.8) w.via = null;
        let sp = w.spd; const pd = Math.hypot(P.pos.x - w.x, P.pos.z - w.z); if (pd < 1.6 && !w.kid) sp *= 0.3; // make way for the hero
        if (e > 0.01) { const st = Math.min(e, sp * dt); w.x += (ex / e) * st; w.z += (ez / e) * st; w.m.g.rotation.y = Math.atan2(-ex, -ez); moving = true; }
      }
    }
    w.m.g.position.set(w.x, heightAt(w.x, w.z), w.z);
    if (!moving && !w.kid && !w.guard && Math.hypot(P.pos.x - w.x, P.pos.z - w.z) < 5) w.m.g.rotation.y = Math.atan2(-(P.pos.x - w.x), -(P.pos.z - w.z));
    w.ph += dt;
    try { animateModel(w.m, w.ph * (moving ? (w.kid ? 1.6 : 1) : 1), moving ? (w.kid ? 1.4 : 0.75) : 0, dt); } catch (e) {}
    if (moving && w.kid) w.m.g.position.y += Math.abs(Math.sin(w.ph * 9)) * 0.05;
  }
}
{
  const bt = buildTown;
  buildTown = function (t) { const b = bt(t); try { addWalkers(b); } catch (e) {} return b; };
  const ue = updateExplore;
  updateExplore = function (dt) {
    // standing townsfolk are animated first, before the cutscene gate, so during a film they still enter the race-body
    // candidacy (a body attaches only to a model animated that frame); in a cut, the camera stands in for the hero
    const P = G.P, cut = !!G.cut, at = cut && G.camera ? (G.camera.getWorldPosition ? G.camera.getWorldPosition(new THREE.Vector3()) : G.camera.position) : P.pos;
    if (!G.sail) for (const [, b] of TOWNS) {
      const near = Math.min(Math.hypot(P.pos.x - b.t.x, P.pos.z - b.t.z), Math.hypot(at.x - b.t.x, at.z - b.t.z)); if (near > (b.city ? 170 : 110)) continue;
      if (b.riseT !== undefined && b.riseT < 2.4) continue;
      for (const q of b.npcs) { if (q.gone || !q.mesh || Math.min(Math.hypot(P.pos.x - q.x, P.pos.z - q.z), Math.hypot(at.x - q.x, at.z - q.z)) > (cut ? 90 : 55)) continue; try { animateModel(q.mesh, G.time + (q.ph || 0), 0, dt); } catch (e) {} }
    }
    ue(dt); if (G.cut || G.sail) return;
    for (const [, b] of TOWNS) {
      const d = Math.hypot(P.pos.x - b.t.x, P.pos.z - b.t.z); if (d > (b.city ? 170 : 110)) continue;
      if (b.riseT !== undefined && b.riseT < 2.4) continue;
      if (b.walkers) tickWalkers(b, dt, P);
    }
  };
}
