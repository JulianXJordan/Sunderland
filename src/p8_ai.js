// ---------- AI: enemies, companions, minions ----------
function pickTarget(e) {
  let best = null, bs = 1e9;
  for (const t of foesOf(e)) {
    if (!alive(t)) continue;
    let d = Math.hypot(t.pos.x - e.pos.x, t.pos.z - e.pos.z);
    if (t === G.P) d *= 0.8;
    if (d < bs) { bs = d; best = t; }
  }
  return best;
}
function startWind(e, kind, w) {
  const ai = e.ai, t = ai.tgt;
  ai.st = 'wind'; ai.kind = kind; ai.t = w; ai.w = w;
  beginWind(e.m, kind);
  let dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z;
  const d = Math.hypot(dx, dz) || 1;
  ai.dx = dx / d; ai.dz = dz / d;
}
function dir3(from, toE) {
  const dx = toE.pos.x - from.x, dy = toE.pos.y + toE.h * 0.55 - from.y, dz = toE.pos.z - from.z;
  const L = Math.hypot(dx, dy, dz) || 1;
  return { x: dx / L, y: dy / L, z: dz / L };
}
function enemyAI(e, dt) {
  const ai = e.ai, B = e.buffs, m = e.m;
  e.hop = e.hop || 0;
  if (B.stun > 0) {
    m.atk = 0; e.mv = 0; e.hop = 0;
    if (ai.st !== 'spawn') ai.st = 'chase';
    return;
  }
  ai.retarget -= dt;
  if (ai.retarget <= 0 || !ai.tgt || !alive(ai.tgt)) { ai.tgt = pickTarget(e); ai.retarget = 0.5 + Math.random() * 0.5; }
  const t = ai.tgt;
  e.sink = 0;
  if (!t) { e.mv = 0; return; }
  let dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z;
  const d = Math.hypot(dx, dz) || 0.001;
  dx /= d; dz /= d;
  const sp = e.spd * (B.slow > 0 ? 0.55 : 1) * (B.frenzy > 0 ? 1.25 : 1);
  ai.cd -= dt; ai.acd = (ai.acd || 0) - dt; ai.bcd = (ai.bcd === undefined ? 6 : ai.bcd) - dt; ai.rcd = (ai.rcd === undefined ? 8 : ai.rcd) - dt;
  e.mv = 0;
  const ab = e.abil;
  const origin = { x: e.pos.x, y: e.pos.y + e.h * 0.65, z: e.pos.z };
  switch (ai.st) {
    case 'spawn':
      ai.t -= dt; e.sink = Math.max(0, ai.t) * 3;
      if (ai.t <= 0) ai.st = 'chase';
      break;
    case 'chase': {
      faceTo(e, dx, dz, dt * 8);
      if (e.boss) {
        if (ai.bcd <= 0 && d < 9) { startWind(e, 'slam', 0.9); ai.bcd = 6; break; }
        if (e.hp < e.maxHp * 0.5 && ai.rcd <= 0) { startWind(e, 'ring', 1.1); ai.rcd = 10; break; }
      }
      if (ai.cd <= 0) {
        if (ab === 'charger' && d > 6 && d < 18) { startWind(e, 'charge', 0.7); ai.cd = 4 + Math.random() * 2; break; }
        if (ab === 'leaper' && d > 4 && d < 13) { startWind(e, 'leap', 0.5); ai.cd = 4 + Math.random() * 2; break; }
        if (ab === 'summoner' && G.enemies.filter((x) => !x.dead).length < 9) { startWind(e, 'summon', 1.0); ai.cd = e.boss ? 11 : 14; break; }
        if (ab === 'healer') {
          const w = G.enemies.find((x) => x !== e && !x.dead && x.hp < x.maxHp * 0.7 && Math.hypot(x.pos.x - e.pos.x, x.pos.z - e.pos.z) < 18);
          ai.cd = 4.5;
          if (w) { ai.heal = w; startWind(e, 'heal', 0.8); break; }
        }
        if (ab === 'exploder' && d < 3.4) { startWind(e, 'fuse', 1.0); ai.cd = 99; break; }
      }
      if (ab === 'ranged') {
        if (d > 15) { moveEnt(e, dx, dz, sp * dt); e.mv = 1; }
        else if (d < 7) { moveEnt(e, -dx, -dz, sp * 0.7 * dt); e.mv = 0.7; }
        if (d < 18 && ai.acd <= 0) { startWind(e, 'shoot', 0.7); ai.acd = 2 + Math.random() * 1.2; }
      } else {
        const range = 1.5 + e.r + t.r;
        if (d > range) { moveEnt(e, dx, dz, sp * dt); e.mv = 1; }
        else if (ab !== 'exploder' && ai.acd <= 0) { startWind(e, 'melee', 0.5); ai.acd = 1.1 + Math.random() * 0.7; }
      }
      break;
    }
    case 'wind': {
      ai.t -= dt;
      m.atk = clamp(1 - ai.t / ai.w, 0, 1);
      if (ai.kind === 'melee' || ai.kind === 'shoot' || ai.kind === 'slam' || ai.kind === 'ring') { ai.dx = dx; ai.dz = dz; faceTo(e, dx, dz, dt * 8); }
      else faceTo(e, ai.dx, ai.dz, dt * 8);
      if (ai.kind === 'fuse' || ai.kind === 'charge') flashModel(m, Math.sin(G.time * 34) > 0);
      if (ai.t <= 0) {
        endWind(m, ai.kind); flashModel(m, false);
        const k = ai.kind;
        ai.st = 'recover'; ai.t = 0.5;
        if (k === 'melee') {
          if (d < 1.5 + e.r + t.r + 0.9) hurt(t, e.atk * (0.9 + Math.random() * 0.2), e);
          fxBurst({ x: e.pos.x + ai.dx, y: e.pos.y + 1, z: e.pos.z + ai.dz }, hexInt(e.fam.acc), 4, 4); sfx('ehit');
        } else if (k === 'shoot') {
          shoot(e, origin, dir3(origin, t), { speed: 17, mult: 0.9, el: e.fam.el, rad: 0.5, size: 0.34, life: 2.5 });
        } else if (k === 'charge') { ai.st = 'dash'; ai.t = 0.7; }
        else if (k === 'leap') { ai.st = 'leap'; ai.dur = 0.6; ai.t = 0.6; ai.sx = e.pos.x; ai.sz = e.pos.z; ai.ex = t.pos.x; ai.ez = t.pos.z; }
        else if (k === 'fuse') {
          fxRing(e.pos, 5, hexInt(e.fam.acc), 0.5); fxBurst(center(e), hexInt(e.fam.acc), 20, 9); sfx('boom');
          for (const f of foesOf(e)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 5 + f.r) hurt(f, e.atk * 1.8, e);
          kill(e, null);
        } else if (k === 'summon') {
          fxRing(e.pos, 4, hexInt(e.fam.acc), 0.6);
          for (let i = 0; i < 2; i++) {
            const mn = makeEnemy(enemySummonFam(e), Math.max(1, e.level - (e.colossal ? 18 : 3)), { minion: true, k: i + 1 });
            const a = Math.random() * TAU;
            mn.pos.set(e.pos.x + Math.cos(a) * 3, 0, e.pos.z + Math.sin(a) * 3); clampEnt(mn);
            G.enemies.push(mn); G.combatGroup.add(mn.mesh); G.combatGroup.add(mn.bar);
          }
        } else if (k === 'heal') {
          const w = ai.heal;
          if (w && !w.dead) { fxBeam(center(e), center(w), 0x7ff0a0); heal(w, w.maxHp * 0.25); }
        } else if (k === 'slam') {
          fxRing(e.pos, 6.5, hexInt(e.fam.acc), 0.5); G.shake = Math.max(G.shake, 0.3); sfx('boom');
          for (const f of foesOf(e)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 6.5 + f.r) { hurt(f, e.atk * 1.5, e); knock(f, f.pos.x - e.pos.x, f.pos.z - e.pos.z, 0.8); }
        } else if (k === 'ring') {
          for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; shoot(e, origin, { x: Math.cos(a), y: 0, z: Math.sin(a) }, { speed: 12, mult: 0.7, el: e.fam.el, rad: 0.5, size: 0.34, life: 2.4 }); }
        }
      }
      break;
    }
    case 'dash': {
      ai.t -= dt;
      moveEnt(e, ai.dx, ai.dz, 16 * dt); e.mv = 1.5;
      for (const f of foesOf(e)) {
        if (!alive(f) || Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) > e.r + f.r + 0.8) continue;
        hurt(f, e.atk * 1.2, e); knock(f, ai.dx, ai.dz, 9); ai.t = 0; break;
      }
      if (ai.t <= 0) { ai.st = 'recover'; ai.t = 0.7; }
      break;
    }
    case 'leap': {
      ai.t -= dt;
      const p = clamp(1 - ai.t / ai.dur, 0, 1);
      e.pos.x = lerp(ai.sx, ai.ex, p); e.pos.z = lerp(ai.sz, ai.ez, p); clampEnt(e);
      e.hop = Math.sin(p * Math.PI) * 3;
      if (ai.t <= 0) {
        e.hop = 0; fxRing(e.pos, 3, hexInt(e.fam.acc), 0.35); G.shake = Math.max(G.shake, 0.12);
        for (const f of foesOf(e)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 3 + f.r) hurt(f, e.atk * 1.1, e);
        ai.st = 'recover'; ai.t = 0.6;
      }
      break;
    }
    default: // recover
      ai.t -= dt;
      if (ai.t <= 0) ai.st = 'chase';
  }
}

function allyAI(a, dt) {
  const ai = a.ai, B = a.buffs, P = G.P;
  for (let i = 0; i < a.cds.length; i++) a.cds[i] = Math.max(0, a.cds[i] - dt);
  a.mv = 0;
  if (B.stun > 0) return;
  ai.cd -= dt; ai.scd -= dt;
  a.mana = Math.min(a.maxMana, a.mana + dt * 3);
  const wp = WPN[wtype(a.ch)], melee = wp.kind === 'melee';
  ai.retarget -= dt;
  if (ai.retarget <= 0 || !ai.tgt || !alive(ai.tgt)) {
    let best = null, bd = 1e9;
    for (const t of G.enemies) { if (!alive(t) || t.ai.st === 'spawn') continue; const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z); if (d < bd) { bd = d; best = t; } }
    ai.tgt = best; ai.retarget = 0.7;
  }
  const spd = a.spd * (B.slow > 0 ? 0.55 : 1);
  const t = ai.tgt;
  const toP = Math.hypot(P.pos.x - a.pos.x, P.pos.z - a.pos.z);
  if (!t || toP > 30) {
    if (toP > 4.5) { const dx = (P.pos.x - a.pos.x) / toP, dz = (P.pos.z - a.pos.z) / toP; moveEnt(a, dx, dz, spd * (toP > 12 ? 1.5 : 1) * dt); a.mv = 1; faceTo(a, dx, dz, dt * 8); }
    if (toP > 60) { a.pos.x = P.pos.x + 2; a.pos.z = P.pos.z + 2; }
    return;
  }
  let dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z;
  const d = Math.hypot(dx, dz) || 0.001;
  dx /= d; dz /= d;
  faceTo(a, dx, dz, dt * 10);
  const want = melee ? 1.5 + a.r + t.r : 10;
  if (melee) { if (d > want) { moveEnt(a, dx, dz, spd * dt); a.mv = 1; } }
  else if (d > want + 3) { moveEnt(a, dx, dz, spd * dt); a.mv = 1; }
  else if (d < 6) { moveEnt(a, -dx, -dz, spd * 0.8 * dt); a.mv = 0.8; }
  const origin = { x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z };
  // skills
  if (ai.scd <= 0) {
    ai.scd = 1.2 + Math.random() * 1.2;
    const party = [P].concat(G.allies).filter(alive);
    const hurtMember = party.some((f) => f.hp < f.maxHp * 0.6);
    for (let i = 0; i < a.kit.length; i++) {
      const sk = a.kit[i];
      if (!sk || a.cds[i] > 0) continue;
      const sh = sk.shape;
      let ok = false;
      if (sh === 'heal') ok = hurtMember;
      else if (sh === 'ward' || sh === 'frenzy') ok = d < 14;
      else if (sh === 'summon') ok = G.allies.filter((x) => x.kind === 'minion').length < 4;
      else if (['strike', 'lunge', 'whirl', 'slam', 'nova', 'blink'].includes(sh)) ok = d < (sh === 'lunge' ? 8 : sh === 'blink' ? 11 : 4.6);
      else ok = d < 22;
      if (!ok) continue;
      a.cds[i] = sk.cd;
      quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast');
      castSkill(a, sk, dir3(origin, t), { x: t.pos.x, z: t.pos.z });
      return;
    }
  }
  if (ai.cd <= 0) {
    const inRange = melee ? d < want + 0.6 : d < 20;
    if (!inRange) return;
    ai.cd = wp.cd * 1.6;
    quickSwing(a.m, melee ? 'melee' : 'shoot');
    if (melee) dealHit(a, t, wp.mul, null, dx, dz);
    else shoot(a, origin, dir3(origin, t), { speed: wp.speed, mult: wp.mul, el: a.ch.cls.el, size: 0.24, rad: 0.45 });
  }
}

function minionAI(a, dt) {
  const ai = a.ai;
  a.life -= dt; a.mv = 0;
  if (a.life <= 0) { kill(a, null); return; }
  if (a.buffs.stun > 0) return;
  ai.cd -= dt; ai.retarget -= dt;
  if (ai.retarget <= 0 || !ai.tgt || !alive(ai.tgt)) {
    let best = null, bd = 1e9;
    for (const t of G.enemies) { if (!alive(t)) continue; const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z); if (d < bd) { bd = d; best = t; } }
    ai.tgt = best; ai.retarget = 0.6;
  }
  const t = ai.tgt, P = G.P;
  let tx = P.pos.x, tz = P.pos.z, near = 4;
  if (t) { tx = t.pos.x; tz = t.pos.z; near = 1.4 + t.r; }
  let dx = tx - a.pos.x, dz = tz - a.pos.z;
  const d = Math.hypot(dx, dz) || 0.001;
  dx /= d; dz /= d;
  faceTo(a, dx, dz, dt * 10);
  if (a.rng && t) { if (d > 12) { moveEnt(a, dx, dz, a.spd * dt); a.mv = 1; } else if (d < 6) { moveEnt(a, -dx, -dz, a.spd * 0.7 * dt); a.mv = 0.7; } if (d < 16 && ai.cd <= 0) { ai.cd = 1.3; quickSwing(a.m, 'shoot'); minionShoot(a, t); } return; }
  if (d > near) { moveEnt(a, dx, dz, a.spd * (a.buffs.slow > 0 ? 0.55 : 1) * dt); a.mv = 1; }
  else if (t && ai.cd <= 0) { ai.cd = 0.9; quickSwing(a.m, 'melee'); dealHit(a, t, 1, null, dx, dz); }
}

// shared per-frame sync of position, model and bar
function syncEnt(e, dt) {
  e.t += dt;
  const gy = groundY(e.pos.x, e.pos.z);
  e.pos.y = gy;
  e.mesh.position.set(e.pos.x, gy + (e.hop || 0) - (e.sink || 0), e.pos.z);
  e.mesh.rotation.y = e.yaw;
  if (e.flash > 0) { e.flash -= dt; if (e.ai && e.ai.kind !== 'fuse' && e.ai.kind !== 'charge') flashModel(e.m, e.flash > 0); }
  if (!e.down && !e.dead) animateModel(e.m, e.t, e.mv || 0, dt);
  if (e.bar) {
    e.bar.position.set(e.pos.x, gy + e.h + 0.45, e.pos.z);
    e.bar.quaternion.copy(G.camera.quaternion);
    setBar(e.bar, e.hp / e.maxHp);
  }
}
