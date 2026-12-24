// ---------- player, encounters, main loop ----------
function dodge() {
  const P = G.P, K = G.keys;
  if (P.down || P.dodgeCd > 0 || P.stam < 20 || P.buffs.stun > 0 || P.dash) return;
  let ix = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), iz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
  if (G.joy && G.joy.m > 0.25) { ix += G.joy.x; iz += G.joy.y; }
  if (!ix && !iz) iz = -1;
  const l = Math.hypot(ix, iz); ix /= l; iz /= l;
  const [fx, fz] = fwdOf(P.yaw);
  const rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const dx = fx * iz + rx * ix, dz = fz * iz + rz * ix;
  P.dash = { t: 0.22, vx: dx * 19, vz: dz * 19 };
  P.inv = 0.32; P.dodgeCd = 0.55; P.stam -= 20; P.stamLock = 0.6;
  sfx('swing');
}
function aimVec(P) {
  const cp = Math.cos(P.pitch);
  return { x: -Math.sin(P.yaw) * cp, y: Math.sin(P.pitch), z: -Math.cos(P.yaw) * cp };
}
function useSkill(i) {
  const P = G.P, sk = P.kit[i];
  if (!sk || P.cds[i] > 0 || P.down || P.buffs.stun > 0) return;
  const res = sk.res === 'mana' ? P.mana : P.stam;
  if (res < sk.cost) { toast('Not enough ' + (sk.res === 'mana' ? 'mana' : 'stamina') + ' for ' + sk.name); return; }
  if (sk.res === 'mana') P.mana -= sk.cost; else { P.stam -= sk.cost; P.stamLock = 0.7; }
  P.cds[i] = sk.cd; P.swing = 0.35; P.swingMax = 0.35;
  assistAim(0.9);
  castSkill(P, sk, aimVec(P), null);
}
function playerAttack() {
  const P = G.P, w = WPN[P.ch.cls.weapon];
  if (P.atkCd > 0 || P.guard || P.buffs.stun > 0 || P.down) return;
  const fr = P.buffs.frenzy > 0 ? 0.75 : 1;
  assistAim(0.8);
  P.atkCd = w.cd * fr; P.swing = Math.min(0.32, w.cd * fr); P.swingMax = P.swing;
  const pos = P.pos;
  if (w.kind === 'melee') {
    if (P.stam < 4) { P.atkCd = 0.4; return; }
    P.stam -= 5; P.stamLock = 0.6; sfx('swing');
    const [fx, fz] = fwdOf(P.yaw), yaw = P.yaw;
    G.timers.push({ t: w.cd * fr * 0.4, fn: () => {
      if (P.down) return;
      let hit = false;
      for (const t of G.enemies) {
        if (!alive(t)) continue;
        const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
        const [gx, gz] = fwdOf(P.yaw);
        if (d < w.reach + t.r && (dx * gx + dz * gz) / d > 0.3) {
          dealHit(P, t, w.mul, null, dx / d, dz / d);
          knock(t, dx / d, dz / d, (w.kb || 1) * (t.boss ? 0.3 : 1) * 2.2);
          hit = true;
        }
      }
      if (hit) G.shake = Math.max(G.shake, w.kb > 3 ? 0.22 : 0.08);
    } });
  } else {
    sfx('cast');
    const el = P.ch.weapon && P.ch.weapon.el ? P.ch.weapon.el : w.kind === 'ranged' ? 'steel' : P.ch.cls.el;
    const a = aimVec(P);
    shoot(P, { x: pos.x + a.x * 0.8, y: pos.y + 1.5, z: pos.z + a.z * 0.8 }, a, { speed: w.speed, mult: w.mul, el, size: w.kind === 'ranged' ? 0.16 : 0.28, long: w.kind === 'ranged' ? 4 : 1.4, rad: 0.45, grav: w.kind === 'throw' ? 9 : 0, life: 2, aoe: w.kind === 'throw' ? 2.5 : 0 });
  }
}
function stepDash(e, dt) {
  if (!e.dash) return;
  e.pos.x += e.dash.vx * dt; e.pos.z += e.dash.vz * dt; clampEnt(e);
  e.dash.t -= dt;
  if (e.dash.t <= 0) e.dash = null;
}
function updatePlayer(dt) {
  const P = G.P, K = G.keys;
  if (K.ArrowLeft) P.yaw += dt * 2.3;
  if (K.ArrowRight) P.yaw -= dt * 2.3;
  if (K.ArrowUp) P.pitch = clamp(P.pitch + dt * 1.6, -1.3, 1.3);
  if (K.ArrowDown) P.pitch = clamp(P.pitch - dt * 1.6, -1.3, 1.3);
  if (G.noLock && !G.locked && !G.touch && G.mx !== undefined) {
    const nx = (G.mx - innerWidth / 2) / (innerWidth / 2), ny = (G.my - innerHeight / 2) / (innerHeight / 2);
    if (Math.abs(nx) > 0.3) P.yaw -= Math.sign(nx) * (Math.abs(nx) - 0.3) * dt * 3;
    if (Math.abs(ny) > 0.4) P.pitch = clamp(P.pitch - Math.sign(ny) * (Math.abs(ny) - 0.4) * dt * 1.6, -1.3, 1.3);
  }
  updateBuffs(P, dt);
  P.atkCd -= dt; P.dodgeCd -= dt; P.inv -= dt; P.perfect -= dt; P.swing -= dt; P.stamLock -= dt; G.potCd -= dt;
  for (let i = 0; i < 5; i++) P.cds[i] = Math.max(0, P.cds[i] - dt);
  if (P.down) { P.mv = 0; return; }
  const stunned = P.buffs.stun > 0;
  let ix = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), iz = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0);
  const J = G.joy;
  if (J) { ix += J.x; iz += J.y; }
  let len = Math.hypot(ix, iz);
  if (len > 1) { ix /= len; iz /= len; len = 1; }
  const wantGuard = (G.mouse.r || K.KeyK || G.tGuard) && P.stam > 3 && !stunned;
  if (wantGuard && !P.guard) P.perfect = 0.22;
  P.guard = !!wantGuard;
  let speed = 6.2 * P.spd * (P.buffs.slow > 0 ? 0.55 : 1) * (G.state === 'explore' && hasLaw('roads') ? 1.15 : 1) * (G._chg ? 0.7 : 1);
  P.sprint = false;
  const joySprint = J && J.m > 0.97 && G.state === 'explore';
  if ((K.ShiftLeft || joySprint) && len > 0 && P.stam > 2 && !P.guard && iz >= 0 && !stunned) { speed *= 1.55; P.stam -= 13 * dt; P.stamLock = 0.5; P.sprint = true; }
  if (P.guard) speed *= 0.5;
  if (G.state === 'explore' && heightAt(P.pos.x, P.pos.z) < WL - 0.1) speed *= 0.6;
  const [fx, fz] = fwdOf(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  if (P.dash) stepDash(P, dt);
  else if (!stunned && len > 0) {
    P.pos.x += (fx * iz + rx * ix) * speed * dt; P.pos.z += (fz * iz + rz * ix) * speed * dt; // ix/iz already scaled by stick magnitude
    clampEnt(P);
  }
  P.mv = !P.dash && len > 0 && !stunned ? (P.sprint ? 1.5 : 1) : 0;
  P.pos.y = groundY(P.pos.x, P.pos.z);
  if ((G.mouse.l || K.KeyJ) && G.state !== 'victory') playerAttack();
  if (!P.sprint && !P.guard && P.stamLock <= 0) P.stam = Math.min(P.maxStam, P.stam + (G.state === 'combat' ? 11 : 5) * dt);
  if (G.state === 'combat') {
    P.mana = Math.min(P.maxMana, P.mana + (3 + P.ch.race.m[3] * 0.2 + P.maxMana * 0.01) * 0.4 * dt);
    if (P.regen) P.hp = Math.min(P.maxHp, P.hp + P.regen * 0.4 * dt);
  }
}
function updateCamera(dt) {
  const P = G.P, c = G.camera;
  G.shake = Math.max(0, G.shake - dt * 1.3);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 1.2);
  const sh = G.shake * 0.25;
  const bob = Math.sin(G.time * 10) * 0.045 * P.mv;
  c.position.set(P.pos.x + (Math.random() - 0.5) * sh, P.pos.y + 1.65 + bob + (Math.random() - 0.5) * sh, P.pos.z + (Math.random() - 0.5) * sh);
  c.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
  G.sky.position.copy(c.position);
  if (G.water) { G.water.position.x = c.position.x; G.water.position.z = c.position.z; }
  if (G.P.down) c.position.y -= 0.8;
}

// ----- explore -----
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function updateExplore(dt) {
  const P = G.P;
  G.graceT -= dt;
  updateChunks(P.pos.x, P.pos.z, 2);
  G.objT -= dt;
  if (G.objT <= 0) {
    G.objT = 0.4;
    updateTowns(P.pos.x, P.pos.z); updateSites(P.pos.x, P.pos.z); updateGates(P.pos.x, P.pos.z); updateLandmarks(P.pos.x, P.pos.z);
    const bk = biomeAt(P.pos.x, P.pos.z);
    if (bk !== G.curBiome) { G.curBiome = bk; setBiomeLook(bk, false); const lv = packLevel(P.pos.x, P.pos.z); banner(BIOMES[bk].n, 'Monsters here are around level ' + lv, 2600); }
    const lair = G.lair, dx = lair.x - P.pos.x, dz = lair.z - P.pos.z;
    const ang = Math.atan2(dx, -dz), idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
    const nt = nearestTown(P.pos.x, P.pos.z);
    $('loc').textContent = BIOMES[bk].n + (nt && Math.hypot(P.pos.x - nt.x, P.pos.z - nt.z) < 70 ? ' • ' + nt.name : '') + ' • ' + clockText();
    $('obj').textContent = objectiveText();
    $('wave').textContent = '';
  }
  updatePacks(dt);
  if (G.state !== 'explore') return;
  const bp = G.bossPack;
  if (bp) {
    bp.t += dt; animateModel(bp.m, bp.t, 0, dt);
    bp.m.g.rotation.y = Math.atan2(-(P.pos.x - bp.x), -(P.pos.z - bp.z));
    if (G.graceT <= 0 && Math.hypot(P.pos.x - bp.x, P.pos.z - bp.z) < 15) { startEncounter(bp); return; }
  }
  for (const [cid, c] of G.camps) {
    c.t += dt; animateModel(c.m, c.t, 0, dt);
    const cd = Math.hypot(P.pos.x - c.x, P.pos.z - c.z);
    if (cd < 40) c.m.g.rotation.y = Math.atan2(-(P.pos.x - c.x), -(P.pos.z - c.z));
    if (G.graceT <= 0 && cd < 13) { startEncounter(c); return; }
  }
  const gp = gateProximity(P);
  if (gp) { startEncounter(gp); return; }
  tickBounty(dt);
  if (G.state !== 'explore') return;
  updatePickups(dt);
  updateRise(dt);
  updateFollowers(dt);
  updatePet(dt);
  const n = nearestNpc(P.pos.x, P.pos.z, 3.6);
  for (const [k, b] of TOWNS) {
    if (b.flame) b.flame.scale.y = 1.5 + Math.sin(G.time * 12) * 0.25;
    for (const q of b.npcs) {
      if (q.gone) continue;
      if (Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 12) q.mesh.g.rotation.y = Math.atan2(-(P.pos.x - q.x), -(P.pos.z - q.z));
    }
  }
  const pr = $('prompt');
  const lmn = n ? null : lmNear(P);
  if (n && !G.paused) { pr.classList.remove('hidden'); pr.textContent = (G.touch ? 'Tap the attack button — talk to ' : 'E — Talk to ') + n.data.name; }
  else if (lmn && !G.paused) { pr.classList.remove('hidden'); pr.textContent = (G.touch ? 'Tap the attack button — ' : 'E — ') + lmPrompt(lmn); }
  else pr.classList.add('hidden');
}

// ----- encounters -----
function startEncounter(pack) {
  if (G.state !== 'explore') return;
  G.state = 'transition';
  G.encPack = pack;
  G.encBiome = pack.theme || biomeAt(G.P.pos.x, G.P.pos.z);
  G.dgRoom = pack.startRoom || 0;
  $('prompt').classList.add('hidden');
  fade(true);
  setTimeout(beginArena, 520);
}
const AFFIX = ['frenzied', 'armored', 'brutal'];
function buildDungeonWaves(pack) {
  const room = G.dgRoom, last = room >= pack.rooms - 1, lv = pack.level + Math.floor(room * (pack.mega ? 0.12 : 0.35)), fams = pack.fams;
  const rng = new RNG(hashStr(G.seed + pack.id + room)), extra = Math.min(3, G.party.length);
  const mk = (i, elite) => ({ fam: fams[rng.int(0, 2)], level: lv, elite: !!elite, k: i, aff: elite ? rng.pick(AFFIX) : null });
  const waves = [];
  if (!last) {
    const n = Math.min(10, 4 + Math.floor(room * 0.6) + extra), list = [];
    for (let i = 0; i < n; i++) list.push(mk(i, rng.chance(Math.min(0.6, 0.2 + 0.05 * room))));
    const h = Math.ceil(n / 2); waves.push(list.slice(0, h), list.slice(h));
    if (room >= 1) waves.push([mk(30, true), mk(31, true)]);
  } else {
    const adds = [];
    for (let i = 0; i < 4 + extra; i++) adds.push(mk(i, i === 0));
    waves.push(adds.slice(0, 3));
    waves.push([{ fam: pack.bossFam, level: lv + 2, boss: true, k: 0 }].concat(adds.slice(3)));
    waves.push([mk(40, true), mk(41, true), mk(42, false)]);
  }
  return waves;
}
function buildWaves(pack) {
  if (pack.kind === 'dungeon') return buildDungeonWaves(pack);
  if (pack.enc) return buildSpecialWaves(pack);
  const fams = pack.fams || G.chapterInfo.fams, lv = pack.level, waves = [];
  const rng = new RNG(hashStr(G.seed + pack.id));
  const extra = Math.min(3, G.party.length);
  let comp = pack.comp.slice();
  for (let i = 0; i < extra; i++) comp.push(i % 3);
  comp = comp.slice(0, 10);
  const mk = (ci, i, elite) => ({ fam: fams[ci % 3], level: lv, elite: !!elite, k: i, aff: elite ? rng.pick(AFFIX) : null });
  if (pack.boss) {
    waves.push(comp.slice(0, 3).map((c, i) => mk(c, i)));
    waves.push(comp.slice(3, 7).map((c, i) => mk(c, i + 3, i === 0)));
    waves.push([{ fam: G.bossFam, level: lv, boss: true, k: 0 }].concat(comp.slice(0, 3).map((c, i) => mk(c, i + 7, i === 0))));
  } else {
    const nw = pack.nw || rng.int(1, 6) + (pack.trial ? 1 : 0), per = (w) => clamp(2 + rng.int(0, 2) + (w >= 2 ? 1 : 0) + (lv >= 12 ? 1 : 0), 2, 5);
    let k = 0;
    for (let w = 0; w < nw; w++) {
      const cnt = per(w) + (w === 0 ? extra : 0), list = [];
      for (let i = 0; i < cnt; i++, k++) list.push(mk(w === 0 && i < comp.length ? comp[i] : rng.int(0, 2), k, (w === nw - 1 && nw >= 3 && i === 0) || (pack.elite && w === 0 && i === 0)));
      if (w === 0 && pack.named) { list[0].named = pack.named; list[0].elite = true; list[0].aff = rng.pick(AFFIX); }
      waves.push(list);
    }
    if (pack.trial) waves.push([mk(0, 30, true), mk(1, 31, true)]);
  }
  return waves;
}
function beginArena(keep) {
  const P = G.P, pack = G.encPack, bk = G.encBiome;
  if (keep !== true) { G.savedPos = P.pos.clone(); G.savedYaw = P.yaw; }
  G.world.visible = false;
  G.inArena = true;
  G.arena = buildArena(bk, hashStr(G.seed + (pack.id || 'x') + (G.dgRoom || 0)), arenaOpts(pack));
  G.combatGroup.add(G.arena.group);
  setBiomeLook(bk, true);
  G.state = 'combat';
  P.pos.set(0, 0, 15); P.yaw = 0; P.pitch = 0; P.dash = null; P.kb.set(0, 0, 0);
  P.pos.y = groundY(0, 15);
  G.mouse.l = G.mouse.r = false;
  G.allies = [];
  G.party.forEach((c, i) => {
    const a = makeAlly(c);
    a.pos.set(-4 + i * 4, 0, 18 + (i % 2));
    G.allies.push(a); G.combatGroup.add(a.mesh); G.combatGroup.add(a.bar);
  });
  if (G.pet && PET_BY_ID[G.pet.id]) { const pt = makePet(G.pet); pt.pos.set(1.5, 0, 19); G.allies.push(pt); G.combatGroup.add(pt.mesh); }
  specialAllies(pack); armySetup(pack); clearShockwaves();
  G.enemies = []; G.proj = []; G.zones = []; G.timers = [];
  G.xpGain = 0; G.goldGain = 0; G.kills = 0;
  G.waves = buildWaves(pack); G.waveI = 0; G.waveT = 0.8; G.victoryT = 0;
  $('obj').textContent = ''; $('loc').textContent = BIOMES[bk].n + ' • Battle';
  fade(false);
  if (pack.kind === 'dungeon') banner(G.dgRoom === pack.rooms - 1 ? pack.bossFam.name : pack.dg.name, G.dgRoom === pack.rooms - 1 ? 'The master of this place awaits.' : 'Chamber ' + (G.dgRoom + 1) + ' of ' + pack.rooms, 2800);
  else if (pack.enc) { const sb = specialBanner(pack); banner(sb[0], sb[1], 3400); }
  else banner(pack.boss ? G.bossFam.name : pack.named ? pack.named : 'Lv ' + pack.level + ' ' + pack.fam.name, pack.boss ? 'The Herald stands before you.' : pack.named ? 'A named foe, and not alone.' : 'The ground itself turns to a battlefield.', 2800);
}
function spawnWave() {
  const specs = G.waves[G.waveI];
  const big = specs.length > 9, last = G.waveI === G.waves.length - 1, army = G.encPack && G.encPack.enc === 'army';
  specs.forEach((s, si) => {
    const e = s.hero ? makeFoeHero(s.hero, s.level, s) : makeEnemy(s.fam, s.level, { elite: s.elite, boss: s.boss, k: s.k, aff: s.aff, named: s.named, colossal: s.colossal });
    const fam = s.fam || e.fam;
    const a = 0.2 * Math.PI + Math.random() * 0.6 * Math.PI, r = s.colossal ? 13 : s.boss ? 8 : 7 + Math.random() * (specs.length > 9 ? 14 : 9);
    e.pos.set(Math.cos(a) * r, 0, -Math.sin(a) * r);
    if (s.colossal) e.pos.set(0, 0, -24);
    else if (big) { const fp = formationPos(si, specs.length); e.pos.set(fp.x, 0, fp.z); }
    if (army && last && si === 0) { e.name = 'Warlord ' + e.name.split(' ').pop(); e.maxHp *= 2.2; e.hp = e.maxHp; e.atk *= 1.3; e.mesh.scale.setScalar(1.45); G.armyCmd = e; }
    e.yaw = 0;
    G.enemies.push(e); G.combatGroup.add(e.mesh); G.combatGroup.add(e.bar);
    fxBurst({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z) + 0.3, z: e.pos.z }, hexInt(fam.acc), 10, 5);
  });
  if (G.waveI > 0 && specs.length > 3) bark(G.allies.find((x) => x.kind === 'ally' && !x.down), 'wave');
  if (G.waves.length > 1) banner('Wave ' + (G.waveI + 1) + ' of ' + G.waves.length, army ? (last ? 'Their warlord leads the last charge' : WAVE_LINES[Math.min(G.waveI, 4)]) : '', army ? 2400 : 1600);
  if (army) sfx('level');
  if (specs.some((s) => s.colossal)) G.timers.push({ t: 1.5, fn: () => bark(G.allies.find((x) => x.kind === 'ally' && !x.down), 'colossus') });
  else if (army && G.waveI === 0) G.timers.push({ t: 1.2, fn: () => bark(G.allies.find((x) => x.kind === 'ally' && !x.down), 'army') });
}
function separate(list) {
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (a.dead || b.dead || a.down || b.down) continue;
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, rr = a.r + b.r, d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), p = (rr - d) * 0.5; a.pos.x -= (dx / d) * p; a.pos.z -= (dz / d) * p; b.pos.x += (dx / d) * p; b.pos.z += (dz / d) * p; }
  }
}
function updateCombat(dt) {
  const P = G.P;
  updateDrops(dt);
  for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; t.t -= dt; if (t.t <= 0) { G.timers.splice(i, 1); t.fn(); } }
  for (const e of G.enemies) {
    if (e.dead) continue;
    updateBuffs(e, dt);
    if (e.dead) continue;
    stepDash(e, dt);
    enemyAI(e, dt);
  }
  for (const a of G.allies) {
    if (a.dead || a.down) continue;
    updateBuffs(a, dt);
    if (a.dead || a.down) continue;
    stepDash(a, dt);
    if (a.kind === 'minion') minionAI(a, dt); else allyAI(a, dt);
  }
  separate(G.enemies);
  separate(G.allies);
  tickBarks(dt); tickColossus(dt); tickShockwaves(dt); tickArmy(dt);
  updateProj(dt); updateZones(dt); updatePillars(dt);
  for (const e of G.enemies) syncEnt(e, dt);
  for (const a of G.allies) syncEnt(a, dt);
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    if (e.dead) {
      e.fade -= dt;
      e.mesh.scale.setScalar(Math.max(0.02, e.fade / 0.5));
      e.mesh.rotation.z += dt * 2;
      if (e.fade <= 0) { G.combatGroup.remove(e.mesh); if (e.bar) G.combatGroup.remove(e.bar); G.enemies.splice(i, 1); }
    }
  }
  for (let i = G.allies.length - 1; i >= 0; i--) {
    const a = G.allies[i];
    if (a.dead && a.kind === 'minion') { a.fade -= dt; a.mesh.scale.setScalar(Math.max(0.02, a.fade / 0.3)); if (a.fade <= 0) { G.combatGroup.remove(a.mesh); G.allies.splice(i, 1); } }
  }
  if (G.arena) for (const l of G.arena.lamps) l.intensity = 1.1 + Math.sin(G.time * 9 + l.position.x) * 0.25;
  const left = G.enemies.filter((e) => !e.dead).length;
  $('wave').textContent = G.state === 'combat' ? 'Enemies left: ' + left + (G.waves.length > 1 ? '  •  Wave ' + Math.min(G.waveI + 1, G.waves.length) + '/' + G.waves.length : '') : '';
  if (G.state === 'victory') {
    const n = (G.drops || []).length;
    if (n === 0) G.lootT = Math.min(G.lootT, 2.4);
    G.lootT -= dt;
    $('wave').textContent = n ? 'Loot to collect: ' + n + '  •  leaving in ' + Math.max(0, Math.ceil(G.lootT)) + 's' + (G.touch ? '' : '  •  E: leave now') : '';
    if (G.lootT <= 0 && !G.leaving) { G.leaving = true; settleDrops(); if (G.midRoom) { if (!megaCamp()) nextDungeonRoom(); } else endArena(); }
  }
  if (P.down && G.state === 'combat') { defeat(); return; }
  if (G.state !== 'combat') return;
  if (left === 0 && !(G.pulses && G.pulses.length) && !(G.addQ && G.addQ.length)) {
    if (G.waveI < G.waves.length) {
      G.waveT -= dt;
      if (G.waveT <= 0) { spawnWave(); G.waveI++; G.waveT = 1.6; }
    } else victory();
  }
}
function victory() {
  if (G.state !== 'combat') return;
  G.state = 'victory';
  const pack = G.encPack, dg = pack.kind === 'dungeon', mid = dg && G.dgRoom < pack.rooms - 1;
  const xp = G.xpGain;
  addXp(xp);
  G.lootT = pack.boss ? 45 : 28; G.leaving = false;
  rollLoot(pack, dg && !mid);
  for (const a of G.allies) if (a.kind === 'ally' && a.down && !a.perma && !a.dead) { a.down = false; a.hp = a.maxHp * 0.4; a.m.g.rotation.z = 0; a.bar.visible = true; }
  banner(mid ? 'Chamber cleared' : dg ? 'The dungeon falls' : pack.boss ? 'The Herald falls' : 'Victory', '+' + xp + ' experience — gather what fell', 3600);
  if (pack.boss) toast(G.chapterInfo.cal.end);
  G.defeated.add(pack.id);
  G.midRoom = mid;
}
function nextDungeonRoom() {
  if (G.state !== 'victory') return;
  G.state = 'transition';
  fade(true);
  setTimeout(() => {
    const P = G.P;
    leaveArena();
    P.stam = P.maxStam;
    G.dgRoom++;
    beginArena(true);
  }, 520);
}
function endArena() {
  if (G.state !== 'victory') return;
  fade(true);
  setTimeout(() => {
    const pack = G.encPack;
    leaveArena();
    G.P.pos.copy(G.savedPos); G.P.yaw = G.savedYaw;
    G.dgRoom = 0;
    if ((pack.kind === 'camp' || pack.kind === 'dungeon') && !pack.abandon) onPackDefeated(pack);
    if (pack.enc) onSpecialDefeated(pack);
    if (pack.mega && !pack.abandon) delete ext().mega[pack.dg.key];
    pack.abandon = false;
    if (pack.boss) {
      G.chapter++;
      toast('Chapter ' + G.chapter + ': a new shadow gathers.');
      for (const [k, p] of Array.from(G.packs)) removePack(p);
      clearChunks(); clearTowns(); G.defeated.clear();
      setupChapter();
      banner('Chapter ' + G.chapter, cap(G.chapterInfo.cal.name), 5200);
    } else {
      const p = G.packs.get(pack.id); if (p) removePack(p);
    }
    G.state = 'explore'; G.graceT = 5; G.curBiome = '';
    G.P.pos.y = heightAt(G.P.pos.x, G.P.pos.z);
    G.fKey = ''; syncFollowers(true);
    updateChunks(G.P.pos.x, G.P.pos.z, 20);
    saveGame();
    fade(false);
  }, 520);
}
function leaveArena() {
  G.world.visible = true; G.inArena = false;
  if (G.arena) { G.combatGroup.remove(G.arena.group); disposeGroup(G.arena.group); G.arena = null; }
  for (const e of G.enemies) { G.combatGroup.remove(e.mesh); if (e.bar) G.combatGroup.remove(e.bar); }
  for (const a of G.allies) { G.combatGroup.remove(a.mesh); if (a.bar) G.combatGroup.remove(a.bar); }
  G.enemies = []; G.allies = [];
  for (const p of G.proj) G.fxGroup.remove(p.m);
  for (const z of G.zones) { G.fxGroup.remove(z.m); z.m.material.dispose(); if (z.spk) G.fxGroup.remove(z.spk); }
  clearPillars(); clearShockwaves(); hideBossBar();
  for (const f of G.fx) { G.fxGroup.remove(f.m); if (f.own) f.m.material.dispose(); }
  G.proj = []; G.zones = []; G.fx = []; G.timers = [];
  if (G.drops && G.drops.length) settleDrops();
  const P = G.P;
  P.buffs = newBuffs(); P.dash = null; P.guard = false; P.kb.set(0, 0, 0); P.hp = Math.max(P.hp, P.maxHp * 0.25);
}
function defeat() {
  G.state = 'dead'; G.mouse.l = G.mouse.r = false;
  document.exitPointerLock && document.exitPointerLock();
  let lost = Math.floor(G.gold * 0.1);
  G.gold -= lost;
  if (G.encPack && G.encPack.enc === 'bounty') lost += bountyDefeat(G.encPack);
  $('gotx').textContent = 'The ' + (G.encPack && G.encPack.boss ? 'Herald’s power' : 'darkness') + ' closes over you. You lose ' + lost + ' gold, and wake near the closest hearth.';
  $('gameover').classList.remove('hidden');
}
function respawn() {
  $('gameover').classList.add('hidden');
  G.dgRoom = 0;
  leaveArena();
  const P = G.P;
  P.down = false; P.dead = false; P.hp = P.maxHp; P.mana = P.maxMana; P.stam = P.maxStam;
  const t = (typeof nearestLiveTown === 'function' ? nearestLiveTown(G.savedPos.x, G.savedPos.z) : nearestTown(G.savedPos.x, G.savedPos.z)) || townInfo(0, 0);
  P.pos.set(t.x + 6, 0, t.z + 4); P.pos.y = heightAt(P.pos.x, P.pos.z);
  P.yaw = Math.PI * 0.8;
  G.state = 'explore'; G.graceT = 10; G.curBiome = '';
  G.fKey = ''; syncFollowers(true);
  updateChunks(P.pos.x, P.pos.z, 30);
  fade(false);
  $('gl').focus();
}

// ----- frame -----
let lastT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  let dt = clamp((ts - lastT) / 1000 || 0.016, 0.001, 0.05);
  lastT = ts;
  MUS.t = (MUS.t || 0) - dt;
  if (MUS.t <= 0) { MUS.t = 0.5; musicUpdate(); }
  if (!G.P || G.state === 'menu') return;
  if (G.hitStop > 0) { G.hitStop -= dt; dt = dt * 0.12; }
  if (!G.paused) {
    G.time += dt;
    if (G.state === 'explore') { updatePlayer(dt); updateExplore(dt); }
    else if (G.state === 'combat' || G.state === 'victory') { updatePlayer(dt); updateCombat(dt); }
    updateFx(dt);
    updateViewmodel(dt);
    tickSky(dt);
    tickDayWeather(dt);
    tickGfx(dt);
    tickSprites(dt);
    updateAmbient(dt, G.camera.position);
    if (G.fire.visible) G.fire.intensity = 1.5 + Math.sin(G.time * 11) * 0.25;
  }
  updateCamera(dt);
  G.hudT -= dt;
  if (G.hudT <= 0) { G.hudT = 0.06; updateHud(); }
  if (typeof renderMain === 'function') renderMain(); else G.renderer.render(G.scene, G.camera);
}
function boot() {
  try { initGL(); } catch (e) {
    $('preview').innerHTML = '<h2>WebGL is not available</h2><p>This game needs WebGL to draw its 3D world. Try a recent desktop browser with hardware acceleration enabled.</p>';
    $('begin').disabled = true;
  }
  initInput();
  musicInit();
  initCreate();
  requestAnimationFrame(frame);
}
