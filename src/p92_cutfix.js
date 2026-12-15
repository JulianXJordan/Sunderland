// ---------- cutscene camera care: never inside a wall or the ground, never behind the speaker, no stuck hit-flash ----------
function camBlocked(v) {
  if (!v || !isFinite(v[0] + v[1] + v[2])) return true;
  if (G.inArena || typeof hcCollide !== 'function') return false;
  try {
    if (v[1] < heightAt(v[0], v[2]) + 0.25) return true;
    for (const t of [0, 0.35, 0.7]) { const p = { x: lerp(v[0], v[3], t), z: lerp(v[2], v[5], t) }, x0 = p.x, z0 = p.z; hcCollide(p, 0.3); if (p.x !== x0 || p.z !== z0) return true; }
  } catch (e) {}
  return false;
}
function camOccluded(v, e) { // another body standing between the camera and whoever is speaking
  const list = (G.allies || []).concat(G._cutActors || []), ex = v[3], ez = v[5], L = Math.hypot(ex - v[0], ez - v[2]) || 1;
  for (const o of list) {
    if (!o || o === e || !o.pos || o.dead) continue; if (e && e.pos && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 0.3) continue;
    const t = ((o.pos.x - v[0]) * (ex - v[0]) + (o.pos.z - v[2]) * (ez - v[2])) / (L * L); if (t < 0.02 || t > 0.92) continue;
    const px = v[0] + (ex - v[0]) * t, pz = v[2] + (ez - v[2]) * t; if (Math.hypot(o.pos.x - px, o.pos.z - pz) < 0.75) return true;
  }
  return false;
}
{
  const cc = camClose;
  camClose = function (e, side, dist) {
    side = side || 0.5; dist = dist || 2.4;
    const tries = [cc(e, side, dist), cc(e, -side, dist), cc(e, side, dist * 0.6), cc(e, -side, dist * 0.6)];
    let pick = -1;
    return (k) => {
      if (pick < 0) { pick = 0; for (let i = 0; i < tries.length; i++) { const v = tries[i](k); if (!camBlocked(v) && !camOccluded(v, e)) { pick = i; break; } } }
      const v = tries[pick](k);
      try { const gy = G.inArena ? groundY(v[0], v[2]) : heightAt(v[0], v[2]); if (v[1] < gy + 0.4) v[1] = gy + 0.4; } catch (err) {}
      return v;
    };
  };
  // a comrade who dies mid-hit keeps the red hit-flash forever (dead bodies are no longer updated): clear it
  const dc = deathCut;
  deathCut = function (a, rec) { try { a.flash = 0; if (a.m) flashModel(a.m, false); } catch (e) {} return dc(a, rec); };
}
// every shot of every cutscene: if a pillar, wall or house stands between the lens and the subject, bring the lens in front of it
function camClear(v) {
  if (!v || v.length < 6) return v;
  const tx = v[3], tz = v[5], dx = v[0] - tx, dz = v[2] - tz, L = Math.hypot(dx, dz); if (L < 0.5) return v;
  let tMax = 1;
  if (G.inArena && G.arena && G.arena.colliders) for (const o of G.arena.colliders) {
    const r = (o.r || 1) + 0.35, fx = o.x - tx, fz = o.z - tz, t = (fx * dx + fz * dz) / (L * L); if (t <= 0.04) continue;
    const px = tx + dx * t, pz = tz + dz * t, d = Math.hypot(o.x - px, o.z - pz); if (d >= r) continue;
    const tin = t - Math.sqrt(r * r - d * d) / L; if (tin > 0.04 && tin < tMax) tMax = tin;
  }
  else if (!G.inArena && typeof hcCollide === 'function') for (let i = 1; i <= 8; i++) { const t = i / 8, p = { x: tx + dx * t, z: tz + dz * t }, x0 = p.x, z0 = p.z; hcCollide(p, 0.3); if (p.x !== x0 || p.z !== z0) { tMax = Math.min(tMax, (i - 1) / 8 + 0.02); break; } }
  if (tMax >= 1) return v;
  const k = Math.max(0.22, tMax * 0.92);
  return [tx + dx * k, lerp(v[4], v[1], Math.max(k, 0.6)), tz + dz * k, v[3], v[4], v[5]];
}
{
  const pc = playCut;
  playCut = function (shots, onEnd, o) {
    for (const s of shots || []) if (s && s.cam && !s._clr) {
      const f = s.cam; let rot = null; s._clr = true;
      const turn = (v, a) => { const dx = v[0] - v[3], dz = v[2] - v[5], c = Math.cos(a), n = Math.sin(a); return [v[3] + dx * c - dz * n, v[1], v[5] + dx * n + dz * c, v[3], v[4], v[5]]; };
      s.cam = (k) => {
        const v = f(k);
        if (rot === null) { rot = 0; if (camClear(v) !== v) for (const a of [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8, Math.PI]) { const w = turn(v, a); if (camClear(w) === w && !camBlocked(w)) { rot = a; break; } } }
        return camClear(rot ? turn(v, rot) : v);
      };
    }
    return pc(shots, onEnd, o);
  };
}
