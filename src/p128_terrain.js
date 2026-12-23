// =============================== Addendum 6 steps 1–2: height-aware colliders, surfY, elevation bands, melee reach; projectiles versus structures ===============================
const STEP_UP = 0.55;
function colH(o) { return o.h !== undefined ? o.h : o.pillar ? 4.2 : 1.0; } // absent h: 1.0 for cover; the pillar skill's visual height becomes its collider height
function colBase(o) { return o._gy !== undefined ? o._gy : (o._gy = groundY(o.x, o.z)); }
function surfY(x, z) {
  let y = groundY(x, z);
  if (G.inArena && G.arena && !G.canonWorld) for (const o of G.arena.colliders) if (o.top && Math.hypot(x - o.x, z - o.z) < o.r) y = Math.max(y, colBase(o) + colH(o));
  return y;
}
function footY(e) { return e && e.pos ? (e.pos.y || 0) : 0; }
function combatY(e) { return footY(e) + (e && e.flyH || 0); }
function elevBand(a, t) { const d = combatY(a) - combatY(t), ad = Math.abs(d); const b = ad >= 2.4 ? 2 : ad >= 1.2 ? 1 : 0; return d >= 0 ? b : -b; }
function elevMul(a, t) { const b = elevBand(a, t); return b > 0 ? 1 + 0.10 * b : b < 0 ? 1 - 0.08 * -b : 1; }
{
  // clampEnt learns surfaces: an entity standing on a top is not pushed by its own floor
  const ce = clampEnt;
  clampEnt = function (e) {
    if (G.canonWorld || !G.inArena || !G.arena) return ce(e);
    const R = G.arena.r - 1, d = Math.hypot(e.pos.x, e.pos.z);
    if (d > R) { e.pos.x *= R / d; e.pos.z *= R / d; }
    const fy = footY(e);
    for (const o of G.arena.colliders) {
      if (fy >= colBase(o) + colH(o) - STEP_UP && o.top) continue;
      const dx = e.pos.x - o.x, dz = e.pos.z - o.z, rr = o.r + e.r, d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-6) { const dd = Math.sqrt(d2); e.pos.x = o.x + (dx / dd) * rr; e.pos.z = o.z + (dz / dd) * rr; }
    }
  };
  // elevation is a positional damage multiplier at dealHit, and melee needs reach across heights
  let inProj = false;
  const upj = updateProj;
  updateProj = function (dt) {
    if (G.canonWorld || !G.inArena || !G.arena) { inProj = true; try { return upj(dt); } finally { inProj = false; } }
    const prev = new Map(); for (const p of G.proj) prev.set(p, [p.x, p.y, p.z]);
    inProj = true; try { upj(dt); } finally { inProj = false; }
    for (const p of G.proj.slice()) { const a = prev.get(p); if (a && !p.stuck && p.beh !== 'orbit') structureTest(p, a[0], a[1], a[2]); }
  };
  const dh = dealHit;
  dealHit = function (src, t, mult, sk, dx, dz) {
    if (!G.canonWorld && src && t && src.pos && t.pos) {
      const melee = !inProj && !G._react && (!sk ? true : MELEE_SHAPES[sk.shape]) && Math.hypot(t.pos.x - src.pos.x, t.pos.z - src.pos.z) < 6;
      if (melee && Math.abs(combatY(src) - combatY(t)) > 1.3) return 0; // you cannot sword-fight a rooftop
      mult *= elevMul(src, t);
    }
    return dh(src, t, mult, sk, dx, dz);
  };
}
// ---- §4.1 the one test: the segment from last frame to this one against each collider as a vertical cylinder ----
function segHit(o, x0, y0, z0, x1, y1, z1) {
  const fx = x0 - o.x, fz = z0 - o.z, dx = x1 - x0, dz = z1 - z0, a = dx * dx + dz * dz, r = o.r;
  if (fx * fx + fz * fz < r * r) return null; // a shot that starts inside a footprint leaves it freely
  if (a < 1e-9) return null;
  const b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r, disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const s = (-b - Math.sqrt(disc)) / (2 * a); if (s < 0 || s > 1) return null;
  const y = y0 + (y1 - y0) * s;
  if (y >= colBase(o) + colH(o)) return null; // above the top at the crossing: it overflies
  return { s, x: x0 + dx * s, y, z: z0 + dz * s };
}
function structureTest(p, x0, y0, z0) {
  let best = null, bo = null;
  for (const o of G.arena.colliders) { if (o.barrierOf) continue; const h = segHit(o, x0, y0, z0, p.x, p.y, p.z); if (h && (!best || h.s < best.s)) { best = h; bo = o; } }
  if (!best) return false;
  // per-type dispatch (§4.2)
  if (p.beh === 'ricochet' && p.bounces < 3) {
    const nx = best.x - bo.x, nz = best.z - bo.z, L = Math.hypot(nx, nz) || 1, ux = nx / L, uz = nz / L, dot = p.vx * ux + p.vz * uz;
    p.vx -= 2 * dot * ux; p.vz -= 2 * dot * uz; p.x = best.x + ux * 0.05; p.z = best.z + uz * 0.05; p.y = best.y;
    p.bounces++; p.mult *= 0.8; p.life += 0.4; p.hit = new Set();
    try { fxRing({ x: p.x, y: p.y, z: p.z }, 0.8, elHex(p.el), 0.25); sfx('ehit'); } catch (e) {}
    return true;
  }
  p.x = best.x; p.y = best.y; p.z = best.z;
  if (p.pay === 'sticky' && typeof stickAt === 'function') { stickAt(p, null); prjKill(p); return true; } // sticks to the wall, bursts from its face
  if (p.aoe > 0) { explode(p, p.x, p.y, p.z); p.aoe = 0; }
  try { fxBurst({ x: p.x, y: p.y, z: p.z }, elHex(p.el), 5, 3); } catch (e) {}
  if (typeof prjKill === 'function') prjKill(p); else { const i = G.proj.indexOf(p); if (i >= 0) { G.fxGroup.remove(p.m); G.proj.splice(i, 1); } }
  return true;
}
// chain leaps clear partial cover but never a full-cover top (≥ 1.7 m)
function leapClear(a, b) {
  if (G.canonWorld || !G.inArena || !G.arena) return true;
  const ay = combatY(a) + 1, by = combatY(b) + 1;
  for (const o of G.arena.colliders) { if (colH(o) < 1.7 || o.barrierOf) continue; if (segHit(o, a.pos.x, ay, a.pos.z, b.pos.x, by, b.pos.z)) return false; }
  return true;
}
