// =============================== Addendum 5 (steps 1–3): the projectile recipe — PATTERN × BEHAVIOUR × PAYLOAD; caps; Band I types ===============================
// §7.1 record fields: beh, pay, pat, chargeTier, parent, leg, stuck — data on the flat record in G.proj
// §1.3 canon favourites are the null rows: bolt = single/straight/direct, volley = fan/straight/direct, orb = single/ballistic(1.5)/burst, tome = single/homing/direct
const PRJ_PASS = { pierce: 1, wave: 1, hover: 1, return: 1 };
const PRJ_CAP_TEAM = 128, PRJ_CAP_ALL = 256, PRJ_RES_CAST = 48;
const PRJ_BAND1 = { pat: ['single', 'fan', 'radial'], beh: ['straight', 'pierce', 'ballistic', 'wave'], pay: ['direct', 'burst'] };
const PRJ_NAMES = { scatter: 'bursts into a cone of pellets that weaken past 12 m', wave: 'rolls along the ground as a wave that cannot touch the airborne', nova: 'flies outward as a ring of shards with gaps to stand in', lob_air: 'is lobbed high and bursts in the air above its mark', lob_prox: 'is lobbed and bursts when a foe comes within 2 m', lob_imp: 'is lobbed in a heavy arc and bursts on impact', pierce: 'passes through up to six foes, each taking less' };
// ---- generation (§7.4): new worlds roll a recipe for projectile shapes; canon worlds keep the canon rows ----
function prjRoll(sk) {
  if (!sk || G.canonWorld) return null;
  const h = hashStr(String(sk.id || (sk.seed !== undefined ? sk.seed : sk.name)) + '|prj|v1'), r = h % 100, r2 = (h >> 8) % 100;
  if (sk.shape === 'bolt') {
    if (r < 40) return null; // the reference recipe stays common
    if (r < 58) return { id: 'scatter', pat: 'fan', beh: 'straight', pay: 'direct', n: 5, spread: 0.2 + (r2 % 23) / 100 };
    if (r < 76) return { id: 'wave', pat: 'single', beh: 'wave', pay: 'direct', w: 1.2 + (r2 % 7) / 10 };
    return { id: 'nova', pat: 'radial', beh: 'straight', pay: 'direct', n: 8 + (r2 % 5) };
  }
  if (sk.shape === 'orb') {
    if (r < 34) return null;
    const grav = [1.5, 4, 9][r2 % 3], fuse = r < 56 ? 'imp' : r < 78 ? 'air' : 'prox';
    return { id: 'lob_' + fuse, pat: 'single', beh: 'ballistic', pay: 'burst', grav, fuse, ft: 0.6 + (r2 % 4) / 10 };
  }
  return null;
}
{
  const gs = genSkill;
  genSkill = function () { const sk = gs.apply(this, arguments); try { if (sk && G) { const R = prjRoll(sk); if (R) sk.prj = R; } } catch (e) {} return sk; };
  const sd = skillDesc;
  skillDesc = function (sk) { let t = sd(sk); if (sk && sk.prj && PRJ_NAMES[sk.prj.id]) t += ' The shot ' + PRJ_NAMES[sk.prj.id] + '.'; else if (sk && sk.mods && sk.mods.includes('pierce') && !G.canonWorld) t += ' The shot ' + PRJ_NAMES.pierce + '.'; return t; };
}
// ---- casts and the resolution budget (§3.3) ----
let PRJ_CAST = null, PRJ_CID = 0;
function prjTeam(c) { return c && (c === G.P || c.team === 'p' || c.kind === 'ally') ? 'p' : 'e'; }
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    const prev = PRJ_CAST; PRJ_CAST = { id: ++PRJ_CID, sk, c, res: 0, done: false };
    try { return cs(c, sk, dir, aim); } finally { PRJ_CAST = prev; }
  };
}
// ---- caps (§5.1): 128 per team by reservation; 256 total, oldest ordinary projectile fizzles ----
function prjCount(team) { let n = 0; for (const p of G.proj) if (p.team === team) n++; return n; }
function prjFizzle(p) { try { fxBurst({ x: p.x, y: p.y, z: p.z }, elHex(p.el), 3, 2); G.fxGroup.remove(p.m); } catch (e) {} const i = G.proj.indexOf(p); if (i >= 0) G.proj.splice(i, 1); }
function prjSpawn(c, origin, dir, o) {
  const team = prjTeam(c);
  if (prjCount(team) >= PRJ_CAP_TEAM) return null; // the cast fires reduced
  while (G.proj.length >= PRJ_CAP_ALL) { const old = G.proj.find((p) => !p.stuck && !(p.src && p.src.boss)); if (!old) return null; prjFizzle(old); }
  const n = G.proj.length; PRJ_RAW(c, origin, dir, o);
  const p = G.proj[n]; if (!p) return null;
  p.team = team; p.beh = o.beh || (p.pierce && !G.canonWorld ? 'pierce' : p.grav ? 'ballistic' : 'straight'); p.pay = o.pay || (p.aoe ? 'burst' : 'direct');
  p.pat = o.pat || 'single'; p.chargeTier = o.chargeTier || 0; p.parent = o.parent || null; p.leg = 0; p.stuck = null;
  p.cast = PRJ_CAST ? PRJ_CAST.id : 0; p.ox = origin.x; p.oz = origin.z;
  if (o.fuse) { p.fuse = o.fuse; p.ft = o.ft || 0.7; }
  if (o.falloffKnee) p.knee = o.falloffKnee;
  if (o.w) p.rad = o.w;
  p.managed = p.beh !== 'straight' && p.beh !== 'ballistic' || !!p.fuse || !!p.knee || p.pat === 'radial' || p.pay !== 'direct' && p.pay !== 'burst';
  return p;
}
let PRJ_RAW = null;
{
  PRJ_RAW = shoot;
  shoot = function (c, origin, dir, o) {
    o = o || {};
    const C = PRJ_CAST, R = C && C.sk && C.sk.prj && C.c === c && !C.done ? C.sk.prj : null;
    if (!R || o.prjChild) { prjSpawn(c, origin, dir, o); return; }
    C.done = true; const U = o.mult;
    const fan = (n, spread, f) => { for (let i = 0; i < n; i++) { const a = n > 1 ? -spread / 2 + spread * i / (n - 1) : 0, ca = Math.cos(a), sa = Math.sin(a); f({ x: dir.x * ca - dir.z * sa, y: dir.y, z: dir.x * sa + dir.z * ca }); } };
    switch (R.id) {
      case 'scatter': fan(R.n, R.spread, (d) => prjSpawn(c, origin, d, Object.assign({}, o, { speed: 36, size: 0.2, long: 2, life: 1.1, mult: U * 0.32, pat: 'fan', falloffKnee: 12, prjChild: 1 }))); break;
      case 'wave': { const d = { x: dir.x, y: 0, z: dir.z }, L = Math.hypot(d.x, d.z) || 1; d.x /= L; d.z /= L;
        prjSpawn(c, { x: origin.x, y: groundY(origin.x, origin.z) + 0.3, z: origin.z }, d, Object.assign({}, o, { speed: 16, size: 0.6, long: 1, life: 1.5, mult: U * 0.9, beh: 'wave', w: R.w, pierce: true, prjChild: 1 })); break; }
      case 'nova': { const a0 = Math.atan2(dir.z, dir.x); for (let i = 0; i < R.n; i++) { const a = a0 + i * TAU / R.n; prjSpawn(c, origin, { x: Math.cos(a), y: 0, z: Math.sin(a) }, Object.assign({}, o, { speed: 25, size: 0.26, long: 1.6, life: 0.8, mult: U * 0.4, pat: 'radial', prjChild: 1 })); } break; }
      default: if (R.beh === 'ballistic') { prjSpawn(c, origin, dir, Object.assign({}, o, { grav: R.grav, speed: R.grav >= 9 ? 22 : R.grav >= 4 ? 24 : 20, aoe: (o.aoe || 4) * (R.grav <= 1.5 ? 0.9 : 1), fuse: R.fuse, ft: R.ft, prjChild: 1 })); }
        else prjSpawn(c, origin, dir, o);
    }
  };
}
// ---- the dispatch (§7.2): BEH[beh](p, dt) runs before integration; resolution for managed rows lives here ----
const BEH = {
  straight: null, pierce: null,
  ballistic(p, dt) { p.vy -= p.grav * dt; },
  wave(p, dt) { const gy = groundY(p.x, p.z); p.y = gy + 0.3; p.vy = 0; },
};
function prjBudget(p) { const C = p.cast; if (!C) return true; const k = '_res' + C; G[k] = (G[k] || 0) + 1; if (G[k] > PRJ_RES_CAST) { try { fxBurst({ x: p.x, y: p.y, z: p.z }, 0xffffff, 2, 1); } catch (e) {} return false; } return true; }
function prjResolve(p, t) {
  if (!prjBudget(p)) return;
  const L = Math.hypot(p.vx, p.vz) || 1;
  let m = p.mult;
  if (p.beh === 'pierce') { m *= Math.pow(0.85, p.hit.size - 1); }
  if (p.knee && Math.hypot(p.x - p.ox, p.z - p.oz) > p.knee) m *= 0.7;
  p.lastMult = m;
  if (p.pat === 'radial' && p.cast) { const k = p.cast + '|' + t.id, H = G._novaHits || (G._novaHits = new Map()); const n = H.get(k) || 0; if (n >= 2) return; H.set(k, n + 1); }
  dealHit(p.src, t, m, p.sk, p.vx / L, p.vz / L);
}
function prjBurst(p) { if (p.aoe > 0) { explode(p, p.x, p.y, p.z); p.aoe = 0; } }
function prjKill(p) { try { if (typeof impactFx === 'function') impactFx(p.el, { x: p.x, y: p.y, z: p.z }, !!p.aoe, p.vkind); G.fxGroup.remove(p.m); } catch (e) {} const i = G.proj.indexOf(p); if (i >= 0) G.proj.splice(i, 1); }
function updateManaged(p, dt) {
  p.life -= dt;
  const b = BEH[p.beh]; if (b) b(p, dt);
  p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  if (p.beh === 'wave') p.y = groundY(p.x, p.z) + 0.3;
  p.m.position.set(p.x, p.y, p.z);
  if (p.m.lookAt && (p.grav || p.beh === 'wave')) try { p.m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); } catch (e) {}
  p.trail -= dt; if (p.trail <= 0) { p.trail = p.beh === 'wave' ? 0.04 : 0.05; fxBurst({ x: p.x, y: p.y, z: p.z }, elHex(p.el), p.beh === 'wave' ? 2 : 1, 1); }
  let dead = p.life <= 0;
  const gy = groundY(p.x, p.z);
  if (p.beh !== 'wave' && p.beh !== 'hover' && p.y < gy + 0.1) dead = true;
  if (G.inArena && Math.hypot(p.x, p.z) > (G.arena ? G.arena.r : ARENA_R) + 8) dead = true;
  // fuses: airburst on a timer, proximity within 2 m
  if (!dead && p.fuse === 'air') { p.ft -= dt; if (p.ft <= 0) { prjBurst(p); prjKill(p); return; } }
  if (!dead) {
    for (const t of foesOf(p.src)) {
      if (!alive(t) || p.hit.has(t.id)) continue;
      if (p.beh === 'wave' && ((t.fly || (t.buffs && t.buffs.fly > 0)) || t.pos.y - groundY(t.pos.x, t.pos.z) > 1.5)) continue; // a wave cannot touch the airborne
      const dx = t.pos.x - p.x, dy = t.pos.y + t.h * 0.5 - p.y, dz = t.pos.z - p.z, D = Math.hypot(dx, p.beh === 'wave' ? 0 : dy * 0.6, dz);
      if (p.fuse === 'prox' && D < 2 + t.r) { prjBurst(p); dead = true; break; }
      if (D < t.r + p.rad) {
        p.hit.add(t.id);
        if (p.aoe) { prjBurst(p); dead = true; break; }
        if (t === G.P && G.P.inv > 0) continue;
        prjResolve(p, t);
        if (p.beh === 'pierce' && p.hit.size >= 6) { dead = true; break; }
        if (!PRJ_PASS[p.beh]) { dead = true; break; }
      }
    }
  } else if (p.aoe) prjBurst(p);
  if (dead) prjKill(p);
}
{
  const upj = updateProj;
  updateProj = function (dt) {
    const mine = [];
    for (let i = G.proj.length - 1; i >= 0; i--) if (G.proj[i].managed) { mine.push(G.proj[i]); G.proj.splice(i, 1); }
    upj(dt);
    const rest = G.proj.splice(0);
    for (const p of mine) G.proj.push(p);
    for (const p of mine) updateManaged(p, dt);
    for (const p of rest) G.proj.push(p);
  };
  // per-cast bookkeeping is cleared between fights
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (keep !== true) { G._novaHits = new Map(); for (const k in G) if (k.indexOf('_res') === 0) delete G[k]; } };
}
