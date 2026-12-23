// =============================== Addendum 5 step 5: Band III — splitting, swarm, helix, orbiting, pulse lance, sticky burst ===============================
function prjRoll3(sk) {
  const h = hashStr(String(sk.id || sk.name) + '|prj3|v1'), r = h % 100, r2 = (h >> 8) % 100;
  if (sk.shape === 'bolt') {
    if (r < 14) return { id: 'split', pat: 'single', beh: 'split', pay: 'direct', mode: r2 % 2 ? 'fuse' : 'hit', fuse: 0.5 + (r2 % 5) / 10 };
    if (r < 26) return { id: 'swarm', pat: 'stream', beh: r2 % 3 ? 'straight' : 'homing', pay: 'direct', n: 8 + (r2 % 7), over: 0.4 + (r2 % 5) / 10, per: 0.16 + (r2 % 7) / 100 };
    if (r < 38) return { id: 'helix', pat: 'helix', beh: 'helix', pay: 'direct', rad: 0.5 + (r2 % 5) / 10, rot: 6 + (r2 % 5) };
    if (r < 50) return { id: 'lance', pat: 'single', beh: 'lance', pay: 'direct' };
    if (r < 62) return { id: 'sticky', pat: r2 % 3 ? 'single' : 'fan', beh: 'straight', pay: 'sticky', fuse: 1.6 + (r2 % 10) / 10, r: 2.6 + (r2 % 9) / 10 };
    return prjRoll2(sk, 2);
  }
  if (sk.shape === 'volley') { if (r < 30) return { id: 'orbit', pat: 'orbit', beh: 'orbit', pay: 'direct', n: 3 + (r2 % 4), rad: 2.6 + (r2 % 9) / 10, dur: 6 + (r2 % 5) }; return prjRoll2(sk, 2); }
  if (sk.shape === 'orb') {
    if (r < 22) return { id: 'sticky', pat: 'single', beh: 'ballistic', pay: 'sticky', grav: 4, fuse: 1.6 + (r2 % 10) / 10, r: 2.6 + (r2 % 9) / 10 };
    if (r < 38) return { id: 'split', pat: 'single', beh: 'split', pay: 'burst', mode: 'fuse', fuse: 0.6 + (r2 % 3) / 10, grav: 4 };
    return prjRoll2(sk, 2);
  }
  return null;
}
{ // band 3 slots into the lazy recipe
  const po = prjOf;
  prjOf = function (sk) {
    if (sk && sk._prjForce && !G.canonWorld) return sk._prjForce === 'none' ? null : sk._prjForce;
    if (!sk || G.canonWorld || skillBand(sk) < 3 || !(sk.shape === 'bolt' || sk.shape === 'orb' || sk.shape === 'volley')) return po(sk);
    const key = (sk.id || sk.name) + '|3'; if (PRJ_CACHE.has(key)) return PRJ_CACHE.get(key);
    let R = prjRoll3(sk);
    if (R && R.id !== 'orbit' && R.id !== 'barrier' && (hashStr(key + '|chg') % 100) < 25) R = Object.assign({}, R, { charge: true });
    PRJ_CACHE.set(key, R || null); return R || null;
  };
}
Object.assign(PRJ_NAMES, { split: 'splits into three smaller shots', swarm: 'pours out as a stream of many small shots', helix: 'flies as twin strands spiralling around your aim', lance: 'flies so fast it reads as a beam, piercing four foes', sticky: 'sticks to what it hits, then bursts', orbit: 'circles you as a ring of blades' });
Object.assign(PRJ_PASS, { lance: 1, orbit: 1 });
// OC-5: enemies may use Band III behaviours but no payloads above chain-arc
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (sk && !G.canonWorld && c && c.team === 'e') { const R = prjOf(sk); if (R && R.pay === 'sticky') { sk._prjForce = Object.assign({}, R, { pay: 'direct', id: R.beh === 'ballistic' ? 'lob_imp' : 'split', mode: 'hit', fuse: 0.6 }); } }
    // OC-6: at tier 3+, recasting a sticky skill detonates its live stickies at ×0.9
    if (sk && c && !G.canonWorld && G._stuck && G._stuck.length) { const mine = G._stuck.filter((s) => s.src === c && s.skId === sk.id); if (mine.length && (sk.tier || 1) >= 3) for (const s of mine) stickyBoom(s, 0.9); }
    return cs(c, sk, dir, aim);
  };
}
// ---- emitters ----
{
  const sh = shoot;
  shoot = function (c, origin, dir, o) {
    o = o || {};
    const C = PRJ_CAST, R = C && C.sk && C.sk.prj && C.c === c && !C.done && !o.prjChild ? C.sk.prj : null;
    if (C && C.suppress && C.c === c && !o.prjChild) return;
    if (!R || !{ split: 1, swarm: 1, helix: 1, lance: 1, sticky: 1, orbit: 1 }[R.id]) return sh(c, origin, dir, o);
    const ch = C.charge || null; if (ch) o = Object.assign({}, o, { mult: o.mult * ch.dmg, size: (o.size || 0.3) * ch.size, chargeTier: ch.tier });
    C.done = true; C.suppress = true; const U = o.mult, extra = ch && ch.tier >= 3 ? 2 : 0, base = Object.assign({}, o, { prjChild: 1 });
    switch (R.id) {
      case 'split': { const q = prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 30, size: (o.size || 0.34) * 1.3, mult: R.mode === 'hit' ? U : 0, beh: 'split', grav: R.grav || 0, aoe: R.pay === 'burst' ? (o.aoe || 3.5) : 0 })); if (q) { q.mode = R.mode; q.sfuse = R.fuse; q.childPay = R.pay === 'burst' ? 'burst' : 'direct'; q.U = U; } break; }
      case 'swarm': {
        // a swarm reserves 14 slots whether or not all its darts still fly
        if (prjCount(prjTeam(c)) > PRJ_CAP_TEAM - 14) break;
        const n = Math.min(14, R.n + extra), team = prjTeam(c), sid = ++PRJ_CID;
        G._swarms = G._swarms || []; G._swarms.push({ c, origin: { x: origin.x, y: origin.y, z: origin.z }, dir: { x: dir.x, y: dir.y, z: dir.z }, n, left: n, dt: R.over / n, t: 0, o: Object.assign({}, base, { speed: 33, size: 0.14, long: 1.6, life: 1.4, mult: U * R.per, beh: R.beh === 'homing' ? 'homing' : 'straight' }), rate: 1.8, sk: C.sk, cast: C.id, team, sid });
        break;
      }
      case 'helix': { const n = (C.sk.tier || 1) >= 4 ? 3 : 2; for (let i = 0; i < n; i++) { const q = prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 34, mult: U * 0.55, beh: 'helix', life: 0.9 })); if (q) { q.ph = i * TAU / n; q.hr = R.rad; q.hw = R.rot; q.ax = origin.x; q.ay = origin.y; q.az = origin.z; q.bvx = q.vx; q.bvy = q.vy; q.bvz = q.vz; } } break; }
      case 'lance': prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 130, long: 8, rad: 0.35, life: 0.35, mult: U * 1.5, beh: 'lance', pierce: true })); break;
      case 'sticky': { const k = R.pat === 'fan' ? 3 : 1; for (let i = 0; i < k; i++) { const a = k > 1 ? (i - 1) * 0.18 : 0, ca = Math.cos(a), sa = Math.sin(a); const q = prjSpawn(c, origin, { x: dir.x * ca - dir.z * sa, y: dir.y, z: dir.x * sa + dir.z * ca }, Object.assign({}, base, { speed: R.beh === 'ballistic' ? 22 : 34, grav: R.grav || 0, mult: U * 1.1, pay: 'sticky', aoe: 0 })); if (q) { q.sfuseT = R.fuse; q.sr = R.r; q.skId = C.sk.id; } } break; }
      case 'orbit': {
        const mine = G.proj.filter((q) => q.beh === 'orbit' && q.src === c), team = G.proj.filter((q) => q.beh === 'orbit' && q.team === prjTeam(c)).length;
        const n = Math.max(0, Math.min(R.n, 6 - mine.length, 18 - team));
        for (let i = 0; i < n; i++) { const q = prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 0.001, mult: U * 0.22, beh: 'orbit', life: R.dur })); if (q) { q.oa = i * TAU / n; q.or = R.rad; q.hitT = new Map(); q.noDet = true; } }
        break;
      }
    }
  };
}
// ---- behaviours ----
Object.assign(BEH, {
  split(p, dt) {
    if (p.grav) p.vy -= p.grav * dt;
    if (p.mode === 'fuse') { p.sfuse -= dt; if (p.sfuse <= 0) { splitNow(p); p.life = 0; } }
  },
  helix(p, dt) {
    p.ax += p.bvx * dt; p.ay += p.bvy * dt; p.az += p.bvz * dt; p.ph += p.hw * dt;
    const sp = Math.hypot(p.bvx, p.bvy, p.bvz) || 1, fx = p.bvx / sp, fz = p.bvz / sp; // the perpendicular in the horizontal plane, plus up
    const px = -fz, pz = fx, c = Math.cos(p.ph) * p.hr, s = Math.sin(p.ph) * p.hr;
    const nx = p.ax + px * c, ny = p.ay + s, nz = p.az + pz * c;
    p.vx = (nx - p.x) / dt; p.vy = (ny - p.y) / dt; p.vz = (nz - p.z) / dt;
  },
  lance: null,
});
function splitNow(p) {
  if (p.gen) return;
  const sp = Math.hypot(p.vx, p.vz) || 1;
  for (let i = -1; i <= 1; i++) {
    const a = i * 0.22, ca = Math.cos(a), sa = Math.sin(a), dx = p.vx / sp, dz = p.vz / sp;
    const q = prjSpawn(p.src, { x: p.x, y: p.y, z: p.z }, { x: dx * ca - dz * sa, y: p.vy / (Math.hypot(p.vx, p.vy, p.vz) || 1), z: dx * sa + dz * ca }, { speed: Math.hypot(p.vx, p.vy, p.vz) * 0.9, mult: (p.U || p.mult) * 0.35, sk: p.sk, el: p.el, size: 0.22, life: 1.2, grav: p.grav || 0, aoe: p.childPay === 'burst' ? (p.aoe || 3) * 0.6 : 0, prjChild: 1, parent: p });
    if (q) { q.gen = 1; q.beh = 'straight'; if (q.grav) { q.managed = true; } }
  }
  try { fxBurst({ x: p.x, y: p.y, z: p.z }, elHex(p.el), 10, 4); } catch (e) {}
}
// ---- orbit: anchored to the caster; per-target cadence 0.45 s; suppressed while crossing a structure ----
function orbitStep(p, dt) {
  const c = p.src; p.life -= dt;
  if (!c || !c.pos || p.life <= 0 || (c.dead)) { prjKill(p); return; }
  p.oa += 4 * dt;
  const tilt = c.buffs && c.buffs.fly > 0 ? 0.35 : 0;
  p.x = c.pos.x + Math.cos(p.oa) * p.or; p.z = c.pos.z + Math.sin(p.oa) * p.or; p.y = (c.pos.y || 0) + 1.1 + Math.sin(p.oa) * tilt * p.or;
  p.m.position.set(p.x, p.y, p.z);
  let blocked = false;
  if (G.arena && G.arena.colliders) for (const o of G.arena.colliders) if (Math.hypot(p.x - o.x, p.z - o.z) < (o.r || 1)) { blocked = true; break; }
  if (p.m) p.m.visible = !blocked;
  if (blocked) return;
  p.trail -= dt; if (p.trail <= 0) { p.trail = 0.08; try { fxBurst({ x: p.x, y: p.y, z: p.z }, elHex(p.el), 1, 1); } catch (e) {} }
  for (const t of foesOf(c)) {
    if (!alive(t)) continue;
    const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z); if (d > t.r + 0.6) continue;
    const last = p.hitT.get(t.id) || -9; if (G.time - last < 0.45) continue;
    p.hitT.set(t.id, G.time); prjResolve(p, t);
  }
}
// ---- sticky: attach, pulse, burst; 3 per foe, 8 per caster, 2 on bosses (which shed one every 4 s) ----
function stickAt(p, t) {
  G._stuck = G._stuck || [];
  const mine = G._stuck.filter((s) => s.src === p.src);
  if (mine.length >= 8) stickyBoom(mine[0], 0.5);
  if (t) { const on = G._stuck.filter((s) => s.t === t), cap = t.boss || t.colossal ? 2 : 3; if (on.length >= cap) return; }
  const s = { src: p.src, sk: p.sk, el: p.el, t, x: p.x, y: p.y, z: p.z, fuse: p.sfuseT || 2, max: p.sfuseT || 2, mult: p.mult, aoe: p.sr || 3, skId: p.skId, shed: 4 };
  try { const m = new THREE.Mesh(GEO.ico, projMats[elHex(p.el)] || new THREE.MeshBasicMaterial({ color: elHex(p.el) })); m.scale.set(0.35, 0.35, 0.35); G.fxGroup.add(m); s.m = m; } catch (e) {}
  G._stuck.push(s);
}
function stickyBoom(s, k) {
  const i = G._stuck.indexOf(s); if (i < 0) return; G._stuck.splice(i, 1);
  try { if (s.m) G.fxGroup.remove(s.m); } catch (e) {}
  const x = s.t ? s.t.pos.x : s.x, z = s.t ? s.t.pos.z : s.z, y = s.t ? s.t.pos.y + 1 : s.y;
  explode({ src: s.src, el: s.el, aoe: s.aoe, mult: s.mult * (k || 1), sk: s.sk }, x, y, z);
}
{
  const um = updateManaged;
  updateManaged = function (p, dt) {
    if (p.beh === 'orbit') return orbitStep(p, dt);
    if (p.beh === 'lance' && !p._sub) { const n = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy, p.vz) * dt / 0.7)); p._sub = 1; try { for (let i = 0; i < n && G.proj.includes(p); i++) updateManaged(p, dt / n); } finally { p._sub = 0; } return; }
    if (p.pay === 'sticky') { const gy = groundY(p.x + p.vx * dt, p.z + p.vz * dt); if (p.y + p.vy * dt < gy + 0.12) { p.y = gy + 0.12; stickAt(p, null); prjKill(p); return; } }
    return um(p, dt);
  };
  const pr = prjResolve;
  prjResolve = function (p, t) {
    if (p.pay === 'sticky') { stickAt(p, t); p.life = 0; return; } // the stick itself does no damage
    if (p.beh === 'split' && p.mode === 'hit' && !p.gen && !p.didSplit) { p.didSplit = true; pr(p, t); splitNow(p); return; }
    if (p.beh === 'split' && p.mode === 'fuse' && !p.gen) return; // a fused parent never lands
    if (p.noDet || (p.pat === 'stream')) { const r0 = G._react; G._react = true; try { pr(p, t); } finally { G._react = r0; } return; } // orbit and swarm prime or deal direct, never detonate
    pr(p, t);
    if (p.beh === 'lance' && p.hit.size >= 4) p.life = 0;
  };
  // the swarm stream, the stickies' fuses, the bosses tearing them off
  const upj = updateProj;
  updateProj = function (dt) {
    if (G._swarms && G._swarms.length) for (let i = G._swarms.length - 1; i >= 0; i--) {
      const S = G._swarms[i]; S.t += dt;
      while (S.left > 0 && S.t >= S.dt * (S.n - S.left)) {
        S.left--; const j = (hashStr(S.sid + '|' + S.left) % 1000) / 1000 - 0.5, a = j * 0.16 + (((hashStr(S.sid + '|j' + S.left) % 1000) / 1000) - 0.5) * 0.12, ca = Math.cos(a), sa = Math.sin(a);
        const org = S.c && S.c.pos ? { x: S.c.pos.x, y: S.origin.y, z: S.c.pos.z } : S.origin;
        const prev = PRJ_CAST; PRJ_CAST = { id: S.cast, sk: S.sk, c: S.c, res: 0, done: true };
        try { const q = prjSpawn(S.c, org, { x: S.dir.x * ca - S.dir.z * sa, y: S.dir.y, z: S.dir.x * sa + S.dir.z * ca }, S.o); if (q) { q.pat = 'stream'; q.managed = true; if (q.beh === 'homing') { q.tgt = homingTarget(S.c, org, S.dir); q.rate = S.rate; } } } finally { PRJ_CAST = prev; }
      }
      if (S.left <= 0) G._swarms.splice(i, 1);
    }
    upj(dt);
    if (G._stuck && G._stuck.length) for (const s of G._stuck.slice()) {
      if (s.t && !alive(s.t)) { s.x = s.t.pos.x; s.z = s.t.pos.z; s.y = s.t.pos.y + 1; s.t = null; }
      s.fuse -= dt;
      if (s.t && (s.t.boss || s.t.colossal)) { s.shed -= dt; if (s.shed <= 0) { const i = G._stuck.indexOf(s); G._stuck.splice(i, 1); try { if (s.m) G.fxGroup.remove(s.m); fxBurst({ x: s.t.pos.x, y: s.t.pos.y + 1, z: s.t.pos.z }, elHex(s.el), 6, 3); } catch (e) {} continue; } }
      if (s.m) { const x = s.t ? s.t.pos.x : s.x, z = s.t ? s.t.pos.z : s.z, y = s.t ? s.t.pos.y + s.t.h * 0.6 : s.y; s.m.position.set(x, y, z); const k = 0.35 + 0.25 * (1 - s.fuse / s.max) + Math.sin(G.time * (8 + 20 * (1 - s.fuse / s.max))) * 0.05; s.m.scale.set(k, k, k); }
      if (s.fuse <= 0) stickyBoom(s, 1);
    }
  };
  const ba = beginArena;
  beginArena = function (keep) { ba(keep); if (keep !== true) { if (G._stuck) for (const s of G._stuck) try { if (s.m) G.fxGroup.remove(s.m); } catch (e) {} G._stuck = []; G._swarms = []; } };
}
