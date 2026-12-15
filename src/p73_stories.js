// ---------- story skills torn from the twenty new Heralds ----------
Object.assign(STORY, {
  rust: { n: 'Oxide Bloom', el: 'steel', cd: 50, d: 'blooms rust across your target that leaps from foe to foe, corroding their strength and eating at them for 8 seconds' },
  veins: { n: 'Heartbeat of the Eclipse', el: 'blood', cd: 55, d: 'beats a red heart above you five times — each pulse wounds every foe around you and heals your party' },
  glassfrost: { n: 'Prism Lance', el: 'frost', cd: 48, d: 'fires a fan of seven ice-glass lances that pierce, freeze and shatter on impact' },
  quake: { n: 'Sorrowquake', el: 'earth', cd: 52, d: 'stamps three rolling quakes outward from you that stun foes and leave them weeping and weakened' },
  voidweed: { n: 'World-Root Snare', el: 'void', cd: 50, d: 'erupts roots at your target that drag every nearby foe into a knot and hold them there, choking' },
  pyre: { n: 'Boiling Trench', el: 'fire', cd: 48, d: 'splits the ground in front of you into a trench of boiling magma that scalds anything that crosses it for 10 seconds' },
  tick: { n: 'Stolen Seconds', el: 'storm', cd: 60, d: 'steals time from every foe on the field — they crawl while your party moves at double speed for 8 seconds' },
  starfall: { n: 'Meteor Shower', el: 'void', cd: 58, d: 'calls eight meteors down around your target over four seconds, each one stunning and burning' },
  dust: { n: 'Hourglass of Decay', el: 'earth', cd: 55, d: 'turns an hourglass over your foes — for 10 seconds they wither, losing a sliver of their life and strength every second' },
  velvet: { n: 'Blind Dark', el: 'shadow', cd: 55, d: 'drops a velvet darkness on the field: foes are blinded and stunned, and your party strikes unseen for 6 seconds' },
  gilded: { n: 'Midas Touch', el: 'radiant', cd: 50, d: 'turns your target and those beside it to gold — frozen, fragile, and worth a fortune if they die like that' },
  sonic: { n: 'Shatter Chord', el: 'storm', cd: 46, d: 'strikes a chord that blasts a cone of sound in front of you, hurling foes back and stunning them' },
  bog: { n: 'Name-Stealer', el: 'venom', cd: 50, d: 'steals your target’s name: it forgets how to fight, and its stolen strength heals you' },
  glassstorm: { n: 'Lens of Scouring', el: 'radiant', cd: 52, d: 'focuses a burning beam through a crystal lens that sweeps forward for three seconds, searing all it touches' },
  mycel: { n: 'Hive Mind', el: 'venom', cd: 55, d: 'grows five spore-thralls that fight for you and burst into poison clouds when they fall' },
  foundry: { n: 'Eternal Hearth', el: 'fire', cd: 55, d: 'lights a great forge-fire at your feet for 12 seconds: it heals and hardens your party and burns any foe that comes near' },
  echo: { n: 'Mirror Legion', el: 'shadow', cd: 58, d: 'steps you through the mirrors — three reflections of you join the fight, and every foe near you is struck by its own echo' },
  drought: { n: 'Drought', el: 'fire', cd: 52, d: 'drinks the water out of every foe near you — they burn and slow while your party drinks what was taken' },
  deep: { n: 'Crushing Depths', el: 'tide', cd: 55, d: 'opens a trench beneath your target that drags foes down and crushes them under the weight of the deep' },
  feathers: { n: 'Roc’s Hurricane', el: 'storm', cd: 52, d: 'wraps you in a hurricane of iron feathers for 6 seconds that shreds and flings away every foe it touches' },
});
for (const k in STORY) if (!SHAPES['st_' + k]) { SHAPES['st_' + k] = { n: [STORY[k].n], cd: STORY[k].cd, pw: 1, d: STORY[k].d }; SHAPE_ANIM['st_' + k] = 'cast'; }
const stNear = (c, x, z, r) => foesOf(c).filter((t) => alive(t) && Math.hypot(t.pos.x - x, t.pos.z - z) < r + (t.r || 0));
const stB = (t, v) => (t.boss ? v * 0.4 : v);
Object.assign(ST_CAST, {
  rust(c, sk, aim) {
    const p = aimPoint(c, aim, 10); let cur = nearestFoe(c, p.x, p.z, 16); const hit = new Set();
    for (let i = 0; i < 6 && cur; i++) { hit.add(cur); const from = i ? null : center(c); const t = cur; G.timers.push({ t: i * 0.22, fn: () => { if (!alive(t)) return; if (from) fxBeam(from, center(t), 0xc86a2a); dealHit(c, t, 0.9 * sk.power, sk, 0, 0); addDot(t, c, dvPow(c) * 0.25, 8, 'steel'); t.buffs.weak = Math.max(t.buffs.weak || 0, stB(t, 8)); fxSprite(center(t), EL_TILE.steel, 0xc86a2a, 2.2, 0.8); } }); const nx = foesOf(c).filter((o) => alive(o) && !hit.has(o) && Math.hypot(o.pos.x - t.pos.x, o.pos.z - t.pos.z) < 9).sort((a, b) => Math.hypot(a.pos.x - t.pos.x, a.pos.z - t.pos.z) - Math.hypot(b.pos.x - t.pos.x, b.pos.z - t.pos.z))[0]; if (nx) G.timers.push({ t: i * 0.22 + 0.1, fn: () => { if (alive(t) && alive(nx)) fxBeam(center(t), center(nx), 0x6af0b8); } }); cur = nx; }
    sfx('cast'); return hit.size > 0;
  },
  veins(c, sk) {
    let m = null; try { m = new THREE.Group(); m.add(mkMesh(GEO.sph2, 0x8a1a2a, 1.4, 1.6, 1.2, -0.4, 0, 0), mkMesh(GEO.sph2, 0xa0202e, 1.3, 1.5, 1.1, 0.45, 0.1, 0), mkMesh(GEO.cone, 0x8a1a2a, 1.6, 1.6, 1.2, 0, -1, 0)); m.children[2].rotation.x = Math.PI; m.add(mkMesh(GEO.sph, 0xffffff, 0.8, 0.8, 0.8, 0, 0, 0, null, '#ff3a5a')); G.fxGroup.add(m); } catch (e) { m = null; }
    dvAdd({ life: 5.2, cd: 0, end() { if (m && m.parent) m.parent.remove(m); }, tick(dt, o) {
      if (m) { m.position.set(c.pos.x, c.pos.y + 5, c.pos.z); const b = 1 + Math.max(0, Math.sin(o.t * TAU)) * 0.25; m.scale.setScalar(b); }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 1;
      fxRing({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z), z: c.pos.z }, 11, 0xff3a5a, 0.5); sfx('boom');
      let got = 0; for (const t of stNear(c, c.pos.x, c.pos.z, 11)) got += dealHit(c, t, 0.6 * sk.power, sk, 0, 0) || 0;
      for (const f of friendsOf(c)) if (!f.dead) heal(f, f.maxHp * 0.04 + got * 0.15);
    } });
    return true;
  },
  glassfrost(c, sk) {
    const o = { x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z };
    for (let i = -3; i <= 3; i++) { const a = c.yaw + i * 0.13, d = { x: -Math.sin(a), y: 0, z: -Math.cos(a) }; shoot(c, o, d, { el: 'frost', speed: 36, mult: 0.9 * sk.power, sk, size: 0.35, long: 2.6, pierce: true, life: 1.2 }); }
    G.timers.push({ t: 0.35, fn: () => { for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 22) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, [fx, fz] = fwdOf(c.yaw); if ((dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) > 0.85) { t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 1.6)); fxSprite(center(t), EL_TILE.frost, 0xe8f8ff, 2.2, 1.6); } } } });
    sfx('cast'); return true;
  },
  quake(c, sk) {
    for (let q = 0; q < 3; q++) G.timers.push({ t: q * 0.5, fn: () => { const R = 5 + q * 4.5; fxRing({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z), z: c.pos.z }, R, 0x8ab8ff, 0.5); G.shake = Math.max(G.shake || 0, 0.35); sfx('boom'); for (const t of stNear(c, c.pos.x, c.pos.z, R)) if (Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) > R - 5) { dealHit(c, t, 1 * sk.power, sk, 0, 0); t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 1.2)); t.buffs.weak = Math.max(t.buffs.weak || 0, stB(t, 6)); } } });
    return true;
  },
  voidweed(c, sk, aim) {
    const p = aimPoint(c, aim, 10); runeCircle(p.x, p.z, 9, 0xc08aff, 1);
    dvAdd({ life: 5, cd: 0, tick(dt, o) {
      for (const t of stNear(c, p.x, p.z, 11)) { const dx = p.x - t.pos.x, dz = p.z - t.pos.z, d = Math.hypot(dx, dz); if (d > 1.2 && !t.boss) { t.pos.x += (dx / d) * 7 * dt; t.pos.z += (dz / d) * 7 * dt; } t.buffs.stun = Math.max(t.buffs.stun || 0, t.boss ? 0.2 : 0.4); }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.5;
      for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, r = Math.random() * 4; fxSprite({ x: p.x + Math.cos(a) * r, y: groundY(p.x, p.z) + 1, z: p.z + Math.sin(a) * r }, EL_TILE.void, 0x7a4ab8, 2, 0.5); }
      for (const t of stNear(c, p.x, p.z, 5)) dealHit(c, t, 0.35 * sk.power, sk, 0, 0);
    } });
    sfx('cast'); return true;
  },
  pyre(c, sk) {
    const [fx, fz] = fwdOf(c.yaw), pts = []; for (let i = 1; i <= 8; i++) pts.push({ x: c.pos.x + fx * i * 2.6, z: c.pos.z + fz * i * 2.6 });
    G.shake = Math.max(G.shake || 0, 0.4); sfx('boom');
    dvAdd({ life: 10, cd: 0, tick(dt, o) { o.cd -= dt; if (o.cd > 0) return; o.cd = 0.5; for (const s of pts) { fxSprite({ x: s.x, y: groundY(s.x, s.z) + 0.6, z: s.z }, EL_TILE.fire, 0xff7a2a, 2.2, 0.55); for (const t of stNear(c, s.x, s.z, 2)) if (!(t._trn > G.time)) { t._trn = G.time + 0.45; dealHit(c, t, 0.4 * sk.power, sk, 0, 0); addDot(t, c, dvPow(c) * 0.15, 3, 'fire'); } } } });
    return true;
  },
  tick(c, sk) {
    fxRing({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z), z: c.pos.z }, 30, 0xd8b8ff, 0.9);
    for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 30) { t.buffs.slow = Math.max(t.buffs.slow || 0, stB(t, 8)); t.buffs.weak = Math.max(t.buffs.weak || 0, stB(t, 4)); fxSprite(center(t), EL_TILE.storm, 0xd8b8ff, 1.8, 0.8); }
    for (const f of friendsOf(c)) if (!f.dead) f.buffs.haste = Math.max(f.buffs.haste || 0, 8);
    sfx('cast'); return true;
  },
  starfall(c, sk, aim) {
    const p = aimPoint(c, aim, 12);
    for (let i = 0; i < 8; i++) G.timers.push({ t: i * 0.5, fn: () => { const a = Math.random() * TAU, r = Math.random() * 6, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, gy = groundY(x, z); const from = { x: x - 5, y: gy + 28, z: z - 3 }, L = Math.hypot(5, 28, 3); shoot(c, from, { x: 5 / L, y: -28 / L, z: 3 / L }, { el: 'fire', speed: 34, mult: 1.1 * sk.power, sk, size: 0.9, aoe: 3.5, life: 2 }); G.timers.push({ t: 0.8, fn: () => { for (const t of stNear(c, x, z, 3.5)) t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 0.8)); } }); } });
    sfx('cast'); return true;
  },
  dust(c, sk) {
    const tgts = stNear(c, c.pos.x, c.pos.z, 16); if (!tgts.length) return false;
    dvAdd({ life: 10, cd: 0, tick(dt, o) { o.cd -= dt; if (o.cd > 0) return; o.cd = 1; for (const t of tgts) if (alive(t)) { dealHit(c, t, 0.15 * sk.power, sk, 0, 0); if (!t.boss) t.hp -= t.maxHp * 0.02; t.buffs.weak = Math.max(t.buffs.weak || 0, 1.2); t.buffs.slow = Math.max(t.buffs.slow || 0, 1.2); fxSprite(center(t), EL_TILE.earth, 0xe8d8a8, 1.6, 0.6); } } });
    sfx('cast'); return true;
  },
  velvet(c, sk) {
    G.bossDark = 0; screenFlash('#000000', 2600);
    for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 24) { t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 3)); t.buffs.weak = Math.max(t.buffs.weak || 0, stB(t, 6)); fxSprite(center(t), EL_TILE.shadow, 0x3a3248, 2.2, 3); }
    for (const f of friendsOf(c)) if (!f.dead) { f.buffs.might = Math.max(f.buffs.might || 0, 6); f.buffs.sanct = Math.max(f.buffs.sanct || 0, 3); }
    sfx('cast'); return true;
  },
  gilded(c, sk, aim) {
    const p = aimPoint(c, aim, 10), tgts = stNear(c, p.x, p.z, 5); if (!tgts.length) return false;
    for (const t of tgts) { t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 4)); t._gold = G.time + 4; t._goldTint = true; dealHit(c, t, 0.8 * sk.power, sk, 0, 0); fxSprite(center(t), EL_TILE.radiant, 0xffd860, 2.6, 4); try { if (t.mesh) t.mesh.traverse((o) => { if (o.material && o.material.emissive && !o.material._gld) { o.material._gld = o.material.emissive.getHex(); o.material.emissive.setHex(0x6a4a00); } }); } catch (e) {} G.timers.push({ t: 4, fn: () => { try { if (t.mesh) t.mesh.traverse((o) => { if (o.material && o.material._gld !== undefined) { o.material.emissive.setHex(o.material._gld); delete o.material._gld; } }); } catch (e) {} } }); }
    sfx('cast'); return true;
  },
  sonic(c, sk) {
    const [fx, fz] = fwdOf(c.yaw);
    for (let i = 1; i <= 4; i++) G.timers.push({ t: i * 0.06, fn: () => fxRing({ x: c.pos.x + fx * i * 3, y: c.pos.y + 1, z: c.pos.z + fz * i * 3 }, 1 + i, 0x9ae8ff, 0.35) });
    for (const t of foesOf(c)) if (alive(t)) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 15 && (dx * fx + dz * fz) / d > 0.55) { dealHit(c, t, 1.5 * sk.power, sk, fx, fz); if (!t.boss) t.kb.set(fx * 22, 0, fz * 22); t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 1.8)); } }
    G.shake = Math.max(G.shake || 0, 0.3); sfx('boom'); return true;
  },
  bog(c, sk, aim) {
    const p = aimPoint(c, aim, 8), t = nearestFoe(c, p.x, p.z, 14); if (!t) return false;
    const got = dealHit(c, t, 1.4 * sk.power, sk, 0, 0) || 0; heal(c, got * 0.8 + c.maxHp * 0.08); fxBeam(center(t), center(c), 0x9affc8);
    t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 2.5)); t.buffs.weak = Math.max(t.buffs.weak || 0, stB(t, 10)); c.buffs.might = Math.max(c.buffs.might || 0, 10);
    fxText(t, 'NAMELESS', '#9affc8', true); sfx('cast'); return true;
  },
  glassstorm(c, sk) {
    dvAdd({ life: 3, cd: 0, tick(dt, o) {
      const [fx, fz] = fwdOf(c.yaw), a = { x: c.pos.x + fx, y: c.pos.y + 1.4, z: c.pos.z + fz }, b = { x: c.pos.x + fx * 22, y: groundY(c.pos.x + fx * 22, c.pos.z + fz * 22) + 0.6, z: c.pos.z + fz * 22 };
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.15; fxBeam(a, b, 0xffd890);
      for (const t of foesOf(c)) if (alive(t)) { const rx = t.pos.x - c.pos.x, rz = t.pos.z - c.pos.z, al = rx * fx + rz * fz, side = Math.abs(rx * -fz + rz * fx); if (al > 0 && al < 22 && side < 1.6 + (t.r || 0)) { dealHit(c, t, 0.28 * sk.power, sk, 0, 0); if (Math.random() < 0.3) addDot(t, c, dvPow(c) * 0.1, 2, 'fire'); } }
    } });
    sfx('cast'); return true;
  },
  mycel(c, sk) {
    castSummon(c, { el: 'venom', name: 'Spore-Thrall', forceShape: 'crawler', forceName: 'Spore-Thrall', forceN: 5, mods: [], tier: 2 }, { x: c.pos.x, y: c.pos.y, z: c.pos.z }, 0xd07aff, 1);
    fxRing({ x: c.pos.x, y: groundY(c.pos.x, c.pos.z), z: c.pos.z }, 6, 0xd07aff, 0.6);
    for (const t of stNear(c, c.pos.x, c.pos.z, 8)) addDot(t, c, dvPow(c) * 0.2, 5, 'venom');
    return true;
  },
  foundry(c, sk) {
    const x = c.pos.x, z = c.pos.z; let m = null;
    try { m = new THREE.Group(); m.add(mkMesh(GEO.cyl8, 0x2a2420, 3, 0.8, 3, 0, 0.4, 0), mkMesh(GEO.cone, 0xffffff, 2, 2.6, 2, 0, 1.6, 0, null, '#ff8a20')); m.position.set(x, groundY(x, z), z); G.fxGroup.add(m); } catch (e) { m = null; }
    dvAdd({ life: 12, cd: 0, end() { if (m && m.parent) m.parent.remove(m); }, tick(dt, o) {
      if (m && m.children[1]) m.children[1].scale.y = 2.6 + Math.sin(o.t * 9) * 0.4;
      o.cd -= dt; if (o.cd > 0) return; o.cd = 1;
      runeCircle(x, z, 9, 0xff8a20, 0.9);
      for (const f of friendsOf(c)) if (!f.dead && Math.hypot(f.pos.x - x, f.pos.z - z) < 9) { heal(f, f.maxHp * 0.05); f.buffs.shield = Math.max(f.buffs.shield || 0, f.maxHp * 0.06); }
      for (const t of stNear(c, x, z, 9)) { dealHit(c, t, 0.35 * sk.power, sk, 0, 0); addDot(t, c, dvPow(c) * 0.12, 2, 'fire'); }
    } });
    sfx('boom'); return true;
  },
  echo(c, sk) {
    castSummon(c, { el: 'shadow', name: 'Reflection', forceShape: 'humanoid', forceName: 'Reflection of ' + String(c.name || 'You').split(' ')[0], forceN: 3, mods: [], tier: 3 }, { x: c.pos.x, y: c.pos.y, z: c.pos.z }, 0xc8b8ff, 1);
    for (const t of stNear(c, c.pos.x, c.pos.z, 12)) { dealHit(c, t, 0.9 * sk.power, sk, 0, 0); fxSprite(center(t), EL_TILE.shadow, 0xc8b8ff, 2.4, 0.6); }
    sfx('cast'); return true;
  },
  drought(c, sk) {
    let total = 0;
    for (const t of stNear(c, c.pos.x, c.pos.z, 13)) { total += dealHit(c, t, 0.9 * sk.power, sk, 0, 0) || 0; addDot(t, c, dvPow(c) * 0.18, 5, 'fire'); t.buffs.slow = Math.max(t.buffs.slow || 0, stB(t, 5)); fxBeam(center(t), center(c), 0xffb050); }
    const fr = friendsOf(c).filter((f) => !f.dead); for (const f of fr) heal(f, total * 0.5 / Math.max(1, fr.length) + f.maxHp * 0.05);
    G.P.stam = G.P.maxStam || G.P.stam; sfx('cast'); return true;
  },
  deep(c, sk, aim) {
    const p = aimPoint(c, aim, 10); runeCircle(p.x, p.z, 8, 0x2a6a7a, 1.6);
    dvAdd({ life: 1.6, tick(dt) { for (const t of stNear(c, p.x, p.z, 10)) { const dx = p.x - t.pos.x, dz = p.z - t.pos.z, d = Math.hypot(dx, dz); if (d > 1 && !t.boss) { t.pos.x += (dx / d) * 9 * dt; t.pos.z += (dz / d) * 9 * dt; } t.buffs.slow = Math.max(t.buffs.slow || 0, 1); } }, end() {
      fxRing({ x: p.x, y: groundY(p.x, p.z), z: p.z }, 8, 0x5affe8, 0.8); G.shake = Math.max(G.shake || 0, 0.5); sfx('boom');
      for (const t of stNear(c, p.x, p.z, 8)) { dealHit(c, t, 3 * sk.power, sk, 0, 0); t.buffs.stun = Math.max(t.buffs.stun || 0, stB(t, 1.5)); }
    } });
    return true;
  },
  feathers(c, sk) {
    dvAdd({ life: 6, cd: 0, tick(dt, o) {
      if ((o.t * 10 | 0) !== ((o.t - dt) * 10 | 0)) for (let i = 0; i < 3; i++) { const a = o.t * 6 + (i / 3) * TAU; fxSprite({ x: c.pos.x + Math.cos(a) * 4, y: c.pos.y + 1 + i * 0.5, z: c.pos.z + Math.sin(a) * 4 }, EL_TILE.storm, 0xffb040, 1.4, 0.25); }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.4;
      for (const t of stNear(c, c.pos.x, c.pos.z, 5.5)) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; dealHit(c, t, 0.45 * sk.power, sk, dx / d, dz / d); if (!t.boss) t.kb.set((dx / d) * 14, 0, (dz / d) * 14); }
    } });
    c.buffs.haste = Math.max(c.buffs.haste || 0, 6); sfx('cast'); return true;
  },
});
// a body turned to gold pays out when it breaks
{
  const k0 = kill;
  kill = function (e, src) { const was = e && !e.dead && e.team === 'e' && e._gold > G.time; const r = k0(e, src); if (was && e.dead) { const g = 10 + (e.level || 1) * 4; G.gold += g; try { fxText(e, '+' + g + ' gold', '#ffd860', true); } catch (er) {} } return r; };
}
