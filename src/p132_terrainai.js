// =============================== Addendum 6 follow-ups: enemy climbers, arrivals on tops, the ranged line-of-sight exception (OC-4), dungeon doors, telegraphed boss adds ===============================
// ---- who climbs (§2.3): humanoids and hound-class beasts; serpents, oozes, colossi, the incorporeal and the winged do not ----
const CLIMB_SHAPES = { humanoid: 1, beast: 1, brute: 1 };
function canClimb(e) { return !!(e && e.fam && CLIMB_SHAPES[e.fam.shape] && !e.boss && !e.colossal && !e.inert && !(e.fam.climb === false)) || !!(e && e.fam && e.fam.climb === true); }
function topUnder(x, z) { if (!G.arena) return null; let best = null; for (const o of G.arena.colliders) if (o.top && Math.hypot(x - o.x, z - o.z) < o.r) { if (!best || colH(o) > colH(best)) best = o; } return best; }
function faceFor(T, from) { // the climb face that reaches top T, nearest the climber
  let best = null, bd = 1e9;
  for (const o of G.arena.colliders) { if (!o.climb || topOf(o) !== T && !(o.piece === T.piece && o.top && Math.abs(colH(o) - colH(T)) < 0.01 && Math.hypot(o.x - T.x, o.z - T.z) < 4)) continue; const d = Math.hypot(o.x - from.pos.x, o.z - from.pos.z); if (d < bd) { bd = d; best = o; } }
  return best;
}
// line of fire against full cover (h ≥ 1.7), the same swept test projectiles use
function lineClear(a, b) {
  if (!G.arena) return true;
  const ay = combatY(a) + 1.3, by = combatY(b) + 1.0;
  for (const o of G.arena.colliders) { if (colH(o) < 1.7) continue; if (segHit(o, a.pos.x, ay, a.pos.z, b.pos.x, by, b.pos.z)) return false; }
  return true;
}
function flankSpot(e, t) {
  let best = null, bd = 1e9;
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12, x = t.pos.x + Math.cos(a) * 11, z = t.pos.z + Math.sin(a) * 11;
    if (Math.hypot(x, z) > G.arena.r - 3) continue;
    const probe = { pos: { x, y: groundY(x, z), z }, flyH: 0 };
    if (!lineClear(probe, t)) continue;
    const d = Math.hypot(x - e.pos.x, z - e.pos.z); if (d < bd) { bd = d; best = { x, z }; }
  }
  return best;
}
{
  let inAI = null;
  const ai0 = enemyAI;
  enemyAI = function (e, dt) {
    if (!terrainOn() || !e || e.arrive > 0 || e.dead) return ai0(e, dt);
    // a climber on the wall does nothing but climb
    if (e.climb) { climbStep(e, dt); e.mv = 0.6; return; }
    const t = e.ai && e.ai.tgt;
    // the target stands on a top: climbers go for the face
    if (t && alive(t) && canClimb(e) && (t._fy || footY(t)) > (e._fy !== undefined ? e._fy : footY(e)) + 1.2) {
      const T = topUnder(t.pos.x, t.pos.z);
      if (T) {
        const F = faceFor(T, e);
        if (F) {
          const dx = F.x - e.pos.x, dz = F.z - e.pos.z, d = Math.hypot(dx, dz) || 1;
          if (d > F.r + e.r + 0.15) { moveEnt(e, dx / d, dz / d, e.spd * dt); faceTo(e, dx / d, dz / d, dt * 8); e.mv = 1; return; }
          if (climbStart(e)) return;
        }
      }
    }
    // OC-4's one exception: a ranged foe without a line for > 3 s moves to find one
    if (t && alive(t) && e.abil === 'ranged') {
      if (lineClear(e, t)) { e._noLos = 0; e._flank = null; }
      else {
        e._noLos = (e._noLos || 0) + dt;
        if (e._noLos > 3) {
          if (!e._flank) e._flank = flankSpot(e, t);
          if (e._flank) { const dx = e._flank.x - e.pos.x, dz = e._flank.z - e.pos.z, d = Math.hypot(dx, dz); if (d > 0.8) { moveEnt(e, dx / d, dz / d, e.spd * dt); faceTo(e, dx / d, dz / d, dt * 8); e.mv = 1; return; } e._flank = null; e._noLos = 0; }
        }
      }
    }
    inAI = e; try { return ai0(e, dt); } finally { inAI = null; }
  };
  // an enemy's own melee obeys the reach rule too (its blow lands through hurt, not dealHit)
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    if (inAI && src === inAI && src.ai && src.ai.kind === 'melee' && t && t.pos && !G.canonWorld && Math.abs(combatY(src) - combatY(t)) > 1.3) return 0;
    return hr.call(this, t, amt, src, o);
  };
}
// ---- arrivals on tops (climbing pulses only), and dungeon doors ----
{
  const sp = spawnPoints;
  spawnPoints = function () {
    const pts = sp(), A = G.arena, dung = !!(G.encPack && (G.encPack.dg || G.midRoom));
    if (dung && A) { // dungeon spawns come from the architecture: the room's far doors
      const R = A.r - 3, rng = new RNG(hashStr(String(G.seed) + '|doors|' + (G.dgRoom || 0)));
      const n = rng.int(2, 3), out = [];
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.9 + (rng.next() - 0.5) * 0.3; out.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, kind: 'door' }); }
      return out;
    }
    if (A && A.kit) for (const o of A.colliders) if (o.top && o.kit && o.piece !== 'scaffold' && o.r >= 1.2) pts.push({ x: o.x, z: o.z, kind: 'top', top: o });
    return pts;
  };
  const pp = pickPoint;
  pickPoint = function (rng, pts, prev, chunk) {
    let ok = pts;
    const climbers = chunk && chunk.every((s) => s.fam && CLIMB_SHAPES[s.fam.shape] && !s.boss && s.fam.climb !== false);
    const side = [G.P].concat(G.allies.filter((a) => a.kind === 'ally' && !a.dead));
    ok = pts.filter((p) => p.kind !== 'top' || (climbers && !side.some((s) => s && s.pos && Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < p.top.r + 0.5)));
    return pp(rng, ok.length ? ok : pts.filter((p) => p.kind !== 'top'), prev);
  };
}
// ---- boss adds: groups of up to three, each behind a 0.6 s telegraph, then arriving ----
{
  const ba0 = bAdd;
  bAdd = function (fam, lv, x, z, o) {
    const e = ba0(fam, lv, x, z, o);
    if (!choreoOn() || !e) return e;
    const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1);
    try { G.combatGroup.remove(e.mesh); if (e.bar) G.combatGroup.remove(e.bar); } catch (er) {}
    const now = Math.round((G.time || 0) * 1000);
    if (G._addFrame !== now) { G._addFrame = now; G._addN = 0; }
    const grp = Math.floor((G._addN++) / 3); // groups of 2–4: three at a time
    G.addQ = G.addQ || [];
    G.addQ.push({ e, t: grp * 0.9, tele: null, x: e.pos.x, z: e.pos.z, col: hexInt((fam && fam.acc) || '#ff6040') });
    return e;
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    if (!G.addQ || !G.addQ.length) return;
    if (G.state !== 'combat') { G.addQ = []; return; }
    for (const q of G.addQ.slice()) {
      q.t -= dt; if (q.t > 0) continue;
      if (q.tele === null) { q.tele = 0.6; try { fxRing({ x: q.x, y: groundY(q.x, q.z) + 0.05, z: q.z }, 1.5, q.col, 0.6); } catch (e) {} continue; }
      q.tele -= dt; if (q.tele > 0) continue;
      const e = q.e; e.arrive = 0.5; G.enemies.push(e); try { G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); fxBurst({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z) + 0.3, z: e.pos.z }, q.col, 10, 5); } catch (er) {}
      G.addQ.splice(G.addQ.indexOf(q), 1);
    }
  };
  const bA = beginArena;
  beginArena = function (keep) { G.addQ = []; bA(keep); };
}
