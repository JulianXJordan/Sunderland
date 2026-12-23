// =============================== Addendum 5 step 4: Band II — homing, ricochet, boomerang, barrier fan, chain shot, trail-layer, scatter to 9, and charge ===============================
// a skill's band comes from its place in the kit, so its recipe is stable across saves: slots 1–3 at tier 1 are Band I,
// slot 4 and second-tier evolutions Band II, tier 3+ Band III (§3.4: gating by generation, not lock-out)
function skillBand(sk) { if (!sk) return 1; if (sk._bandOverride) return sk._bandOverride; const t = sk.tier || 1; return t >= 3 ? 3 : (t >= 2 || sk.slot === 4) ? 2 : 1; }
const PRJ_CACHE = new Map();
function prjOf(sk) {
  if (sk && sk._prjForce && !G.canonWorld) return sk._prjForce === 'none' ? null : sk._prjForce;
  if (!sk || G.canonWorld || !(sk.shape === 'bolt' || sk.shape === 'orb' || sk.shape === 'volley')) return null;
  const band = skillBand(sk), key = (sk.id || sk.name) + '|' + band;
  if (PRJ_CACHE.has(key)) return PRJ_CACHE.get(key);
  let R = band >= 2 ? prjRoll2(sk, band) : prjRoll(sk);
  if (R && band >= 2 && R.id !== 'barrier' && R.beh !== 'orbit' && (hashStr(key + '|chg') % 100) < 25) R = Object.assign({}, R, { charge: true }); // charge wraps fired recipes (never orbits)
  PRJ_CACHE.set(key, R || null);
  return R || null;
}
function prjRoll2(sk, band) {
  const h = hashStr(String(sk.id || sk.name) + '|prj2|v1'), r = h % 100, r2 = (h >> 8) % 100;
  if (sk.shape === 'bolt') {
    if (r < 26) return null;
    if (r < 36) return { id: 'scatter', pat: 'fan', beh: 'straight', pay: 'direct', n: 5 + (r2 % 5), spread: 0.24 + (r2 % 19) / 100 };
    if (r < 44) return prjRoll({ shape: 'bolt', id: sk.id + '|b1' }) || { id: 'wave', pat: 'single', beh: 'wave', pay: 'direct', w: 1.5 };
    if (r < 58) return { id: 'homing', pat: r2 % 3 ? 'single' : 'twin', beh: 'homing', pay: 'direct', rate: r2 % 2 ? 5 : 2.5 };
    if (r < 68) return { id: 'ricochet', pat: 'single', beh: 'ricochet', pay: 'direct' };
    if (r < 78) return { id: 'boomerang', pat: r2 % 4 ? 'single' : 'twin', beh: 'return', pay: 'direct', range: 14 + (r2 % 7) };
    if (r < 90) return { id: 'chain', pat: 'single', beh: (r2 % 3) ? 'straight' : 'pierce', pay: 'chain' };
    return { id: 'trail', pat: 'single', beh: 'straight', pay: 'trail' };
  }
  if (sk.shape === 'volley') { if (r < 72) return null; return { id: 'barrier', pat: 'fan', beh: 'hover', pay: 'direct', n: 5 + (r2 % 3), dist: 6 + (r2 % 4), hold: 1.2 + (r2 % 9) / 10 }; }
  if (sk.shape === 'orb') { if (r < 70) return prjRoll(sk); return { id: 'trailwave', pat: 'single', beh: 'wave', pay: 'trail', w: 1.4 }; }
  return null;
}
Object.assign(PRJ_NAMES, { homing: 'seeks the foe you aim toward', ricochet: 'banks off the ground and the arena\'s edge up to three times', boomerang: 'flies out and returns to your hand, striking on both legs', chain: 'arcs to three more foes when it lands', trail: 'leaves a road of its element behind it', trailwave: 'rolls along the ground and leaves its element burning in its wake', barrier: 'hangs in the air as a wall that stops enemy shots', charge: 'Hold it in a fight to charge it — bigger at 0.9 s, bigger still at 1.5 s.' });
{
  // the recipe is resolved lazily for the cast and the description
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) { if (sk && !G.canonWorld) { const R = prjOf(sk); if (R) sk.prj = R; else delete sk.prj; } return cs(c, sk, dir, aim); };
  const sd = skillDesc;
  skillDesc = function (sk) { if (sk && !G.canonWorld) { const R = prjOf(sk); if (R) sk.prj = R; } let t = sd(sk); if (sk && sk.prj && sk.prj.charge) t += ' ' + PRJ_NAMES.charge; return t; };
}
// ---- emitters for the Band II recipes ----
{
  const sh = shoot;
  shoot = function (c, origin, dir, o) {
    o = o || {};
    const C = PRJ_CAST, R = C && C.sk && C.sk.prj && C.c === c && !C.done && !o.prjChild ? C.sk.prj : null;
    if (C && C.suppress && C.c === c && !o.prjChild) return; // the rest of a volley's canon shots belong to the recipe now
    const ch = C && C.charge ? C.charge : null;
    if (R && ch) { o = Object.assign({}, o, { mult: o.mult * ch.dmg, size: (o.size || 0.3) * ch.size, chargeTier: ch.tier }); }
    if (!R || !{ homing: 1, ricochet: 1, boomerang: 1, chain: 1, trail: 1, barrier: 1, trailwave: 1, scatter: 1 }[R.id]) return sh(c, origin, dir, o);
    C.done = true; C.suppress = true; const U = o.mult, extra = ch && ch.tier >= 3 ? 2 : 0;
    const fan = (n, spread, f) => { for (let i = 0; i < n; i++) { const a = n > 1 ? -spread / 2 + spread * i / (n - 1) : 0, ca = Math.cos(a), sa = Math.sin(a); f({ x: dir.x * ca - dir.z * sa, y: dir.y, z: dir.x * sa + dir.z * ca }, i); } };
    const base = Object.assign({}, o, { prjChild: 1 });
    switch (R.id) {
      case 'scatter': fan(R.n + extra, R.spread, (d) => prjSpawn(c, origin, d, Object.assign({}, base, { speed: 36, size: 0.2 * (ch ? ch.size : 1), long: 2, life: 1.1, mult: U * 0.32, pat: 'fan', falloffKnee: 12 }))); break;
      case 'homing': {
        const tgt = homingTarget(c, origin, dir);
        fan(R.pat === 'twin' ? 2 : 1, 0.16, (d) => { const q = prjSpawn(c, origin, d, Object.assign({}, base, { speed: 29, mult: U * 0.8, beh: 'homing', life: 2.4 })); if (q) { q.tgt = tgt; q.rate = R.rate; } });
        break;
      }
      case 'ricochet': { const q = prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 36, mult: U * 0.9, beh: 'ricochet' })); if (q) q.bounces = 0; break; }
      case 'boomerang': fan(R.pat === 'twin' ? 2 : 1, 0.16, (d, i) => { const q = prjSpawn(c, origin, d, Object.assign({}, base, { speed: 30, mult: U, beh: 'return', life: (R.range / 30) * 2 + 0.5 + i * 0.15 })); if (q) { q.range = R.range; } }); break;
      case 'chain': prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 36, mult: U, beh: R.beh, pay: 'chain', pierce: R.beh === 'pierce' })); break;
      case 'trail': prjSpawn(c, origin, dir, Object.assign({}, base, { speed: 30, mult: U * 0.4, pay: 'trail' })); break;
      case 'trailwave': { const d = { x: dir.x, y: 0, z: dir.z }, L = Math.hypot(d.x, d.z) || 1; d.x /= L; d.z /= L; prjSpawn(c, { x: origin.x, y: groundY(origin.x, origin.z) + 0.3, z: origin.z }, d, Object.assign({}, base, { speed: 16, size: 0.6, life: 1.5, mult: U * 0.4, beh: 'wave', pay: 'trail', w: R.w, pierce: true, aoe: 0 })); break; }
      case 'barrier': fan(R.n, 0.6, (d) => { const q = prjSpawn(c, origin, { x: d.x, y: 0, z: d.z }, Object.assign({}, base, { speed: 18, size: 0.5, mult: U * 0.3, beh: 'hover', life: R.dist / 18 + R.hold })); if (q) { q.hd = R.dist; q.blockers = 1; } }); break;
    }
  };
}
function homingTarget(c, origin, dir) {
  let best = null, bd = 20; const L = Math.hypot(dir.x, dir.z) || 1;
  for (const t of foesOf(c)) { if (!alive(t)) continue; const dx = t.pos.x - origin.x, dz = t.pos.z - origin.z, d = Math.hypot(dx, dz); if (d > bd || d < 0.01) continue; if ((dx * dir.x + dz * dir.z) / (d * L) <= 0.5) continue; bd = d; best = t; }
  return best;
}
function steer(p, tx, ty, tz, rate, dt) {
  const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, L = Math.hypot(tx, ty, tz) || 1;
  const ux = p.vx / sp, uy = p.vy / sp, uz = p.vz / sp, wx = tx / L, wy = ty / L, wz = tz / L;
  const ang = Math.acos(clamp(ux * wx + uy * wy + uz * wz, -1, 1)); if (ang < 1e-4) return;
  const k = Math.min(1, rate * dt / ang);
  let nx = ux + (wx - ux) * k, ny = uy + (wy - uy) * k, nz = uz + (wz - uz) * k; const N = Math.hypot(nx, ny, nz) || 1;
  p.vx = nx / N * sp; p.vy = ny / N * sp; p.vz = nz / N * sp;
}
Object.assign(BEH, {
  homing(p, dt) { const t = p.tgt; if (!t || !alive(t)) { p.tgt = null; return; } steer(p, t.pos.x - p.x, t.pos.y + t.h * 0.5 - p.y, t.pos.z - p.z, p.rate || 2.5, dt); },
  ricochet(p, dt) {
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt, nz = p.z + p.vz * dt, gy = groundY(nx, nz);
    if (ny < gy + 0.1 && p.bounces < 3) {
      const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, steep = Math.asin(Math.min(1, Math.abs(p.vy) / sp));
      if (steep < 35 * Math.PI / 180) { p.vy = Math.abs(p.vy) + 0.5; p.bounces++; p.mult *= 0.8; p.life += 0.4; p.hit = new Set(); try { fxRing({ x: nx, y: gy, z: nz }, 0.8, elHex(p.el), 0.25); sfx('ehit'); } catch (e) {} }
    }
    if (G.inArena) { const R = (G.arena ? G.arena.r : ARENA_R) + 7.5, d = Math.hypot(nx, nz); const ux = nx / d, uz = nz / d, dot = p.vx * ux + p.vz * uz; if (d > R && dot > 0 && p.bounces < 3) { p.vx -= 2 * dot * ux; p.vz -= 2 * dot * uz; p.bounces++; p.mult *= 0.8; p.life += 0.4; p.hit = new Set(); try { fxRing({ x: nx, y: p.y, z: nz }, 0.8, elHex(p.el), 0.25); } catch (e) {} } }
  },
  return(p, dt) {
    if (!p.leg && Math.hypot(p.x - p.ox, p.z - p.oz) >= p.range) { p.leg = 1; p.hit = new Set(); p.mult *= 0.7; p.vx = -p.vx; p.vy = -p.vy; p.vz = -p.vz; p.life += 0.5; }
    if (p.leg) { const c = p.src; if (!c || !c.pos) return; const ty = (c.pos.y || 0) + 1.2; steer(p, c.pos.x - p.x, ty - p.y, c.pos.z - p.z, 3, dt); if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 1.3) p.life = 0; }
  },
  hover(p, dt) {
    if (!p.held && Math.hypot(p.x - p.ox, p.z - p.oz) >= p.hd) { p.held = true; p.vx = p.vy = p.vz = 0; }
    if (p.held) for (let i = G.proj.length - 1; i >= 0; i--) { const q = G.proj[i]; if (q === p || q.team === p.team || q.grav >= 4) continue; if (Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 1.0) { prjFizzle(q); } }
  },
});
// trail-lay: a zone every 1.2 m, six live segments per caster, oldest first
function trailLay(p) {
  const L = p._tl || (p._tl = { x: p.x, z: p.z }); if (Math.hypot(p.x - L.x, p.z - L.z) < 1.2) return;
  L.x = p.x; L.z = p.z;
  try {
    const sk = Object.assign({}, p.sk || { el: p.el, power: 1, mods: [] }); sk.power = (sk.power || 1) * 0.79; // 0.3 U per tick against the zone shape's 0.38
    addZone(p.src, sk, p.x, p.z, 1.6, { life: 4 });
    const z = G.zones[G.zones.length - 1]; z.trailOf = p.src;
    const mine = G.zones.filter((q) => q.trailOf === p.src);
    while (mine.length > 6) { const old = mine.shift(); old.t = 0; }
  } catch (e) { if (G._dbgTrail) console.log('trail', e.message); }
}
{
  const um = updateManaged;
  updateManaged = function (p, dt) { if (p.pay === 'trail') trailLay(p); return um(p, dt); };
  const pr = prjResolve;
  prjResolve = function (p, t) {
    const hp0 = t.hp; pr(p, t);
    if (p.beh === 'hover') { try { const L = Math.hypot(t.pos.x - p.x, t.pos.z - p.z) || 1; knockFoe(p.src, t, (t.pos.x - p.x) / L, (t.pos.z - p.z) / L, 3, false); } catch (e) {} }
    if (p.pay === 'chain' && !p.chained) { p.chained = true; prjChainArc(p, t); }
  };
}
function prjChainArc(p, first) {
  let from = first, m = p.mult; const seen = new Set([first.id]);
  for (let k = 0; k < 3; k++) {
    let best = null, bd = 10;
    for (const t of foesOf(p.src)) { if (!alive(t) || seen.has(t.id)) continue; if (typeof leapClear === 'function' && !leapClear(from, t)) continue; const d = Math.hypot(t.pos.x - from.pos.x, t.pos.z - from.pos.z); if (d < bd) { bd = d; best = t; } }
    if (!best) break;
    if (!prjBudget(p)) break;
    m *= 0.8; seen.add(best.id);
    try { fxBeam(center(from), center(best), elHex(p.el)); } catch (e) {}
    const L = Math.hypot(best.pos.x - from.pos.x, best.pos.z - from.pos.z) || 1;
    dealHit(p.src, best, m, p.sk, (best.pos.x - from.pos.x) / L, (best.pos.z - from.pos.z) / L);
    from = best;
  }
}
// ---- charge (§2.3, OC-4 default (c)): in a fight, holding a charge skill charges it; release fires ----
const CHARGE_T = [[1.5, 3, 2.4, 2.2], [0.9, 2, 1.6, 1.5], [0, 1, 1, 1]];
function chargeTier(t) { for (const r of CHARGE_T) if (t >= r[0]) return { tier: r[1], dmg: r[2], size: r[3] }; return { tier: 1, dmg: 1, size: 1 }; }
{
  const us = useSkill;
  useSkill = function (i) {
    const P = G.P, sk = P && P.kit[i];
    if (!sk || G.canonWorld || G.state !== 'combat' || G._chg) return us(i);
    const R = prjOf(sk); if (!R || !R.charge) return us(i);
    if (P.cds[i] > 0 || P.down || P.buffs.stun > 0) return;
    const res = sk.res === 'mana' ? P.mana : P.stam; if (res < sk.cost) { toast('Not enough ' + (sk.res === 'mana' ? 'mana' : 'stamina') + ' for ' + sk.name); return; }
    if (sk.res === 'mana') P.mana -= sk.cost; else { P.stam -= sk.cost; P.stamLock = 0.7; } // the cost is paid at the press
    G._chg = { i, sk, t: 0, paid: sk.cost }; try { fxText(P, 'CHARGING', '#ffe080', true); } catch (e) {}
  };
}
function chargeRelease() {
  const C = G._chg; if (!C) return; G._chg = null; const P = G.P; if (!P) return;
  const T = chargeTier(C.t);
  P.cds[C.i] = C.sk.cd; P.swing = 0.35; P.swingMax = 0.35; // cooldown starts at release
  try { assistAim(0.9); } catch (e) {}
  G._chgFire = T;
  try { castSkill(P, C.sk, aimVec(P), null); } finally { G._chgFire = null; }
  if (T.tier >= 3) try { runeCircle(P.pos.x, P.pos.z, 1.4, elHex(C.sk.el), 0.8); } catch (e) {}
}
function chargeCancel() { const C = G._chg; if (!C) return; G._chg = null; const P = G.P; if (P) { if (C.sk.res === 'mana') P.mana = Math.min(P.maxMana || 1e9, P.mana + C.paid * 0.5); else P.stam = Math.min(P.maxStam, P.stam + C.paid * 0.5); } try { fxText(P, 'CHARGE LOST', '#ff9080', true); } catch (e) {} }
{
  // charge state rides the cast record so the emitter can scale it
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (!G._chgFire || c !== G.P) return cs(c, sk, dir, aim);
    const T = G._chgFire; G._chgFire = null;
    const sh0 = shoot; let first = true;
    shoot = function (cc, origin, d, o) { if (first && cc === c && PRJ_CAST && !PRJ_CAST.charge) { PRJ_CAST.charge = T; } first = false; return sh0(cc, origin, d, o); };
    try { return cs(c, sk, dir, aim); } finally { shoot = sh0; }
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    const C = G._chg;
    if (C) {
      C.t += dt;
      const P = G.P; if (!P || P.down || (P.buffs && P.buffs.stun > 0) || G.state !== 'combat') chargeCancel();
      else { if (Math.random() < dt * 10) try { fxBurst({ x: P.pos.x, y: P.pos.y + 1.3, z: P.pos.z }, elHex(C.sk.el), 1 + chargeTier(C.t).tier, 1); } catch (e) {} if (C.t >= 2.5) chargeRelease(); }
    }
    return uc(dt);
  };
  try {
    addEventListener('keyup', (e) => { if (G._chg && e.code === 'Digit' + (G._chg.i + 1)) chargeRelease(); });
    const tsk = $('tsk'); if (tsk && tsk.children) for (let i = 0; i < 5; i++) { const b = tsk.children[i]; if (b && b.addEventListener) { const rel = () => { if (G._chg && G._chg.i === i) chargeRelease(); }; b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); } }
  } catch (e) {}
}
