// =============================== Addendum 6 step 4: standing on tops, climbing, dropping (§2.3) ===============================
const CLIMB_SPD = 1.6, CLIMB_DRAIN = 4, FALL_G = 18, FALL_FREE = 3.5, FALL_STAGGER = 0.6; // Julian: climbing drains the climber's own class resource at 4/s
function climbRes(e) { if (e !== G.P) return null; const a = ARCH[G.P.ch.cls.arch]; return a && a.res === 'mana' ? 'mana' : 'stam'; }
function terrainOn() { return !G.canonWorld && G.inArena && G.arena && G.arena.kit; }
function topOf(o) { return o.of ? o.of : o; }
// the foot: step-ups are free, drops fall under gravity, long drops stagger
function footStep(e, dt) {
  const target = surfY(e.pos.x, e.pos.z);
  if (e._fy === undefined || e.dead) { e._fy = target; e._vy = 0; return; }
  if (e.climb) return;
  if (target >= e._fy - 0.01) { e._fy = target; e._vy = 0; e._fall0 = undefined; return; }
  if (e._fall0 === undefined) e._fall0 = e._fy;
  e._vy = (e._vy || 0) - FALL_G * dt; e._fy = Math.max(target, e._fy + e._vy * dt);
  if (e._fy <= target + 1e-6) { const h = e._fall0 - target; e._fall0 = undefined; e._vy = 0; if (h > FALL_FREE && e.buffs) e.buffs.stun = Math.max(e.buffs.stun || 0, FALL_STAGGER); }
}
function climbStart(e) {
  if (e.climb || !(e.flyH < 0.5 || !e.flyH)) return false;
  for (const o of G.arena.colliders) {
    if (!o.climb) continue;
    const T = topOf(o), top = colBase(T) + colH(T); if (e._fy >= top - STEP_UP) continue;
    if (Math.hypot(e.pos.x - o.x, e.pos.z - o.z) > o.r + (e.r || 0.5) + 0.2) continue;
    e.climb = { o, T, top, x: e.pos.x, z: e.pos.z }; return true;
  }
  return false;
}
function climbStep(e, dt) {
  const C = e.climb, k = climbRes(e);
  if (k) { if ((e[k] || 0) < CLIMB_DRAIN * dt) { e.climb = null; try { if (e === G.P) toast('Your grip gives — you slide back down.'); } catch (er) {} return; } e[k] -= CLIMB_DRAIN * dt; if (k === 'stam') e.stamLock = 0.4; }
  e.pos.x = C.x; e.pos.z = C.z; e._fy += CLIMB_SPD * dt;
  if (e._fy >= C.top) { // over the lip: step onto the top
    const T = C.T, dx = e.pos.x - T.x, dz = e.pos.z - T.z, L = Math.hypot(dx, dz) || 1, rr = (T.r || 1) * 0.6;
    e.pos.x = T.x + dx / L * rr; e.pos.z = T.z + dz / L * rr; e._fy = C.top; e.climb = null; e._vy = 0;
  }
}
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    const P = G.P;
    if (!terrainOn() || !P) { if (P) { P.climb = null; P._fy = undefined; } return up(dt); }
    if (P.climb) { up(dt); climbStep(P, dt); P.pos.y = P._fy; return; }
    up(dt);
    footStep(P, dt);
    if (P.mv > 0 && !P.dash) climbStart(P);
    P.pos.y = P._fy;
  };
  // while climbing: no attacks, no skills, and the wall makes you a target
  const pa = playerAttack;
  playerAttack = function () { if (G.P && G.P.climb) return; return pa.apply(this, arguments); };
  const us = useSkill;
  useSkill = function (i) { if (G.P && G.P.climb) return; return us(i); };
  const hr = hurt;
  hurt = function (t, amt, src, o) { if (t && t.climb && amt > 0) amt *= 1.25; return hr.call(this, t, amt, src, o); };
  // everyone else stands on what is under them too
  const se = syncEnt;
  syncEnt = function (e, dt) {
    se(e, dt);
    if (!terrainOn() || !e || e === G.P || !e.mesh) return;
    footStep(e, dt || 0.016);
    const gy = groundY(e.pos.x, e.pos.z), lift = e._fy - gy;
    if (lift > 0.001) { e.pos.y = e._fy; e.mesh.position.y += lift; }
  };
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (G.P) { G.P.climb = null; G.P._fy = undefined; G.P._fall0 = undefined; } };
}
