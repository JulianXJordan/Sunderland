// =============================== Addendum 6 step 5: spawn choreography — waves delivered as telegraphed pulses (§5) ===============================
// composition is untouched: every enemy buildWaves made still arrives, only when and where changes
function teleBase() { const b = typeof bandOf === 'function' ? bandOf() : 1; return b >= 3 ? 0.6 : b === 2 ? 0.75 : 1.0; } // OC-5: band-scaled telegraph
function liveCap() { return Math.min(14, 10 + G.allies.filter((a) => a.kind === 'ally' && !a.dead).length + 1); }
function pulseSizes(rng, n, army, last) {
  const lo = army ? 4 : 2, hi = army ? 7 : 5, out = [];
  if (n <= (army ? 7 : 5)) return [n];
  let left = n;
  while (left > 0) {
    if (left <= hi) { out.push(left); break; }
    const k = rng.int(lo, Math.min(hi, left - lo)); out.push(k); left -= k;
  }
  if (last && out.length > 1 && out[out.length - 1] < lo) { const t = out.pop(); out[out.length - 1] += t; } // the final wave may run one pulse larger
  return out;
}
function spawnPoints() {
  const A = G.arena, pts = [];
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = 9 + (i * 7 % 6); pts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, kind: 'ring' }); }
  if (A && A.kit) for (const k of A.kit) { const L = Math.hypot(k.x, k.z) || 1, d = L + (k.r || 1) + 2.2; if (d < A.r - 2) pts.push({ x: k.x / L * d, z: k.z / L * d, kind: 'behind' }); }
  return pts;
}
function pickPoint(rng, pts, prev) {
  const side = [G.P].concat(G.allies.filter((a) => a.kind === 'ally' && !a.dead));
  let best = null, bw = -1;
  for (const p of pts) {
    if (prev && p === prev) continue; // never twice in a row
    let w = 1 + rng.next();
    if (prev) w += Math.hypot(p.x - prev.x, p.z - prev.z) / 10; // the fight moves
    if (w > bw) { bw = w; best = p; }
  }
  const near = side.some((s) => s && s.pos && Math.hypot(s.pos.x - best.x, s.pos.z - best.z) < 6);
  return { p: best, near };
}
function choreoOn() { const pk = G.encPack; return !G.canonWorld && G.inArena && !G.realm && !(pk && pk.enc === 'colo'); }
{
  const sw = spawnWave;
  spawnWave = function () {
    const specs = G.waves[G.waveI];
    if (!choreoOn() || !specs || !specs.length || specs.some((s) => s.boss || s.colossal) || specs.length <= 5 && G.waveI === 0) return sw();
    const army = G.encPack && G.encPack.enc === 'army', last = G.waveI === G.waves.length - 1;
    if (army && last) return sw(); // the warlord's scripted charge is canon
    const rng = new RNG(hashStr(String(G.seed) + (G.encPack ? G.encPack.id : 'x') + '|pulse|' + G.waveI + '|' + (G.dgRoom || 0)));
    const sizes = pulseSizes(rng, specs.length, army, last), dung = !!(G.encPack && (G.encPack.dg || G.midRoom));
    const pts = spawnPoints(); let at = 0, k = 0, prev = null;
    G.pulses = G.pulses || [];
    for (let i = 0; i < sizes.length; i++) {
      const chunk = specs.slice(k, k + sizes[i]); k += sizes[i];
      if (i === 0 && G.waveI === 0) { // the opening group is the old spawn: front arc, immediate, under the banner
        const keep = G.waves[G.waveI]; G.waves[G.waveI] = chunk; try { sw(); } finally { G.waves[G.waveI] = keep; }
        continue;
      }
      if (i > 0) at += dung ? 1.2 + rng.next() * 0.8 : 1.4 + rng.next() * 1.2;
      const pick = pickPoint(rng, pts, prev, chunk); prev = pick.p;
      G.pulses.push({ specs: chunk, at, pt: pick.p, rad: 1 + 0.5 * chunk.length, tele: null, wave: G.waveI, army });
    }
    if (G.waveI > 0 && G.waves.length > 1) try { banner('Wave ' + (G.waveI + 1) + ' of ' + G.waves.length, 'Watch the ground — they are coming in waves.', 1600); } catch (e) {}
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    if (!G.pulses || !G.pulses.length || G.state !== 'combat') return;
    const live = G.enemies.filter((e) => !e.dead).length;
    for (const P of G.pulses.slice()) {
      P.at -= dt;
      if (P.tele === null) {
        if (P.at > 0) continue;
        if (!P.army && live >= liveCap()) continue; // held: the screen is full
        const side = [G.P].concat(G.allies.filter((a) => a.kind === 'ally' && !a.dead));
        const near = side.some((s) => s && s.pos && Math.hypot(s.pos.x - P.pt.x, s.pos.z - P.pt.z) < 6);
        P.tele = near ? 1.2 : teleBase(); P.teleMax = P.tele;
        try { const c = hexInt((P.specs[0].fam || {}).acc || '#ff6040'); fxRing({ x: P.pt.x, y: groundY(P.pt.x, P.pt.z) + 0.05, z: P.pt.z }, P.rad, c, P.tele); fxBurst({ x: P.pt.x, y: groundY(P.pt.x, P.pt.z) + 0.3, z: P.pt.z }, c, 4, 2); sfx('cast'); } catch (e) {}
        continue;
      }
      P.tele -= dt; if (P.tele > 0) continue;
      // T 0: the pulse materialises, arriving for 0.5 s
      const n0 = G.enemies.length, keepW = G.waves, keepI = G.waveI, bn = banner;
      G.waves = [P.specs, []]; G.waveI = 0; banner = function () {};
      try { sw(); } finally { G.waves = keepW; G.waveI = keepI; banner = bn; }
      const fresh = G.enemies.slice(n0);
      fresh.forEach((e, j) => { const T = P.pt.top, a = j * 2.4, r = T ? Math.min(T.r * 0.7, 0.35 + 0.25 * j) : 0.6 + 0.45 * j; e.pos.set(P.pt.x + Math.cos(a) * r, 0, P.pt.z + Math.sin(a) * r); if (T) { e._fy = colBase(T) + colH(T); e.pos.y = e._fy; } try { clampEnt(e); } catch (er) {} e.arrive = 0.5; e.yaw = Math.atan2(-e.pos.x, -e.pos.z); });
      G.pulses.splice(G.pulses.indexOf(P), 1);
    }
  };
  // arriving: targetable and damageable, but not yet in the fight
  const ai0 = enemyAI;
  enemyAI = function (e, dt) { if (e && e.arrive > 0) { e.arrive -= dt; return; } return ai0(e, dt); };
  const dh = dealHit;
  dealHit = function (src, t, mult, sk, dx, dz) { if (src && src.arrive > 0) return 0; return dh(src, t, mult, sk, dx, dz); };
  const ba = beginArena;
  beginArena = function (keep) { G.pulses = []; ba(keep); };
}
