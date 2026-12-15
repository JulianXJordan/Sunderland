// ---------- combat: damage, skills, projectiles, fx ----------
const fwdOf = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
const alive = (e) => !e.dead && !e.down;
const foesOf = (e) => (e.team === 'p' ? G.enemies : [G.P].concat(G.allies));
const friendsOf = (e) => (e.team === 'p' ? [G.P].concat(G.allies) : G.enemies);
const groundY = (x, z) => (G.inArena && G.arena ? G.arena.h(x, z) : heightAt(x, z));
const elHex = (el) => hexInt((EL[el] || EL.steel).c);
const center = (e) => ({ x: e.pos.x, y: e.pos.y + e.h * 0.5, z: e.pos.z });

// ----- fx -----
const fxMats = {};
const fxMat = (c) => fxMats[c] || (fxMats[c] = new THREE.MeshBasicMaterial({ color: c }));
let ringGeo = null, sectorGeo = null;
function fxBurst(pos, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(GEO.box, fxMat(color));
    const s = 0.1 + Math.random() * 0.12;
    m.scale.set(s, s, s);
    m.position.set(pos.x, pos.y, pos.z);
    G.fxGroup.add(m);
    const a = Math.random() * TAU, u = Math.random() * 2 - 0.4, sp = (speed || 5) * (0.4 + Math.random());
    G.fx.push({ m, vx: Math.cos(a) * sp, vy: u * sp * 0.8 + 1, vz: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.3, max: 0.7, s });
  }
}
function fxRing(pos, radius, color, dur) {
  ringGeo = ringGeo || new THREE.RingGeometry(0.88, 1, 32);
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos.x, pos.y + 0.15, pos.z);
  G.fxGroup.add(m);
  G.fx.push({ m, ring: true, r: radius, life: dur || 0.4, max: dur || 0.4, own: true });
}
function fxCone(pos, yaw, range, color) {
  sectorGeo = sectorGeo || (() => { const g = new THREE.CircleGeometry(1, 14, -0.9, 1.8); g.rotateX(-Math.PI / 2); return g; })();
  const m = new THREE.Mesh(sectorGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  m.position.set(pos.x, pos.y + 0.2, pos.z);
  m.rotation.y = yaw + Math.PI / 2;
  m.scale.set(range, 1, range);
  G.fxGroup.add(m);
  G.fx.push({ m, fade: true, life: 0.22, max: 0.22, own: true });
}
function fxBeam(a, b, color) {
  const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 0.1;
  const m = new THREE.Mesh(GEO.box, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  m.scale.set(0.14, 0.14, len);
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.lookAt(b.x, b.y, b.z);
  G.fxGroup.add(m);
  G.fx.push({ m, fade: true, life: 0.18, max: 0.18, own: true });
}
function fxText(e, text, color, big) {
  const el = G.dmgPool.pop() || (() => { const d = document.createElement('div'); d.className = 'dn'; G.dmgBox.appendChild(d); return d; })();
  el.textContent = text; el.style.color = color; el.style.fontSize = big ? '26px' : '18px'; el.style.display = 'block';
  G.dmgList.push({ el, x: e.pos.x + (Math.random() - 0.5) * 0.8, y: e.pos.y + e.h + 0.3, z: e.pos.z + (Math.random() - 0.5) * 0.8, t: 0 });
}
function updateFx(dt) {
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const f = G.fx[i];
    f.life -= dt;
    const k = Math.max(0, f.life / f.max);
    if (f.tele) f.m.material.opacity = f.op * (0.55 + 0.45 * Math.abs(Math.sin(G.time * 9)));
    else if (f.ring) { const s = f.r * (1 - k * 0.85) + 0.2; f.m.scale.set(s, s, s); f.m.material.opacity = 0.85 * k; }
    else if (f.fade) f.m.material.opacity = 0.6 * k;
    else { f.vy -= 14 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; const s = f.s * k; f.m.scale.set(s, s, s); }
    if (f.life <= 0) { G.fxGroup.remove(f.m); if (f.own) f.m.material.dispose(); G.fx.splice(i, 1); }
  }
  const v = new THREE.Vector3();
  for (let i = G.dmgList.length - 1; i >= 0; i--) {
    const d = G.dmgList[i];
    d.t += dt; d.y += dt * 1.6;
    v.set(d.x, d.y, d.z).project(G.camera);
    if (d.t > 0.9 || v.z > 1) { d.el.style.display = 'none'; G.dmgPool.push(d.el); G.dmgList.splice(i, 1); continue; }
    d.el.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px';
    d.el.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
    d.el.style.opacity = String(1 - d.t / 0.9);
  }
}

// ----- damage -----
function heal(e, amt) {
  if (e.dead || e.down || amt <= 0) return;
  e.hp = Math.min(e.maxHp, e.hp + amt);
  fxText(e, '+' + Math.round(amt), '#7ff0a0');
}
function knock(t, dx, dz, f) { t.kb.x += dx * f; t.kb.z += dz * f; }
function addDot(t, src, dps, dur, el) { t.buffs.dots.push({ dps, t: dur, src, c: elHex(el) }); }
function hurt(t, dmg, src, o) {
  o = o || {};
  if (t.dead || t.down) return 0;
  if (t.vuln > 0) dmg *= 2;
  const P = G.P;
  if (t === P) {
    if (P.inv > 0) return 0;
    if (P.guard) {
      if (P.perfect > 0) {
        fxText(P, 'PARRY', '#ffffff', true); sfx('parry');
        fxRing(P.pos, 3.5, 0xffffff, 0.35);
        if (src && src.buffs) src.buffs.stun = Math.max(src.buffs.stun, src.boss ? 0.4 : 1.1);
        return 0;
      }
      dmg *= 0.3; P.stam -= dmg * 0.9;
      if (P.stam <= 0) { P.stam = 0; P.guard = false; P.buffs.stun = 0.7; }
      sfx('block');
    }
  }
  dmg *= 100 / (100 + t.def * (o.pierceDef ? 0.75 : 1));
  if (t.buffs.shield > 0) { const a = Math.min(t.buffs.shield, dmg); t.buffs.shield -= a; dmg -= a; }
  dmg = Math.max(0, dmg);
  t.hp -= dmg; t.flash = 0.12;
  if (dmg >= 1) fxText(t, Math.round(dmg), o.crit ? '#ffd84a' : t === P ? '#ff6a6a' : t.team === 'p' ? '#ffa08a' : '#ffffff', o.crit);
  if (src && src.steal && dmg > 0) heal(src, dmg * src.steal);
  if (t === P && dmg > 0) { G.shake = 0.25; G.hurtFlash = 0.35; sfx('hurt'); }
  if (t.hp <= 0) kill(t, src);
  return dmg;
}
function hitFx(src, t, dmg, sk, dx, dz) {
  if (t.dead || t.down) return;
  const bs = t.boss ? 0.35 : 1, B = t.buffs, mods = sk ? sk.mods : [];
  const el = sk ? sk.el : src.weaponEl || null;
  if (mods.includes('stun')) B.stun = Math.max(B.stun, 0.9 * bs);
  if (mods.includes('slow')) B.slow = Math.max(B.slow, 3);
  if (mods.includes('knock')) knock(t, dx, dz, 9 * bs);
  if (mods.includes('dot')) addDot(t, src, dmg * 0.3, 4, el);
  if (mods.includes('leech')) heal(src, dmg * 0.25);
  switch (el) {
    case 'fire': addDot(t, src, dmg * 0.1, 3, el); break;
    case 'venom': addDot(t, src, dmg * 0.12, 4, el); break;
    case 'blood': addDot(t, src, dmg * 0.1, 3, el); heal(src, dmg * 0.05); break;
    case 'frost': B.slow = Math.max(B.slow, 1.5); break;
    case 'storm': if (Math.random() < 0.12) B.stun = Math.max(B.stun, 0.6 * bs); break;
    case 'earth': knock(t, dx, dz, 3 * bs); break;
    case 'shadow': heal(src, dmg * 0.07); break;
    case 'tide': B.slow = Math.max(B.slow, 0.8); knock(t, dx, dz, 2 * bs); break;
    case 'radiant': heal(src, dmg * 0.04); break;
    default: break;
  }
}
function dealHit(src, tgt, mult, sk, dx, dz) {
  if (tgt.dead || tgt.down) return 0;
  let d = src.atk * mult * (0.92 + Math.random() * 0.16);
  if (src.buffs && src.buffs.frenzy > 0) d *= 1.3;
  const crit = Math.random() < (src.crit || 0.05);
  if (crit) d *= 1.6;
  if (sk && sk.mods.includes('execute') && tgt.hp < tgt.maxHp * 0.35) d *= 1.6;
  const a = hurt(tgt, d, src, { crit, pierceDef: sk && sk.el === 'void' });
  hitFx(src, tgt, a, sk, dx || 0, dz || 0);
  fxBurst(center(tgt), sk ? elHex(sk.el) : src.weaponEl ? elHex(src.weaponEl) : 0xffe8b0, crit ? 9 : 5, 5);
  if (src === G.P) { sfx('hit'); if (crit) { G.hitStop = Math.max(G.hitStop || 0, 0.06); G.shake = Math.max(G.shake, 0.12); } }
  return a;
}
function kill(e, src) {
  if (e.dead || e.down) return;
  if (e.team === 'e') {
    e.dead = true; e.fade = 0.5;
    G.xpGain += e.xp; G.kills++;
    if (!e.minion) questKill(e);
    dropLoot(e);
    fxBurst(center(e), hexInt(e.fam.acc), 14, 6);
    if (e.bar) e.bar.visible = false;
    sfx('die');
  } else if (e === G.P) {
    e.down = true; e.hp = 0;
  } else if (e.kind === 'minion') {
    e.dead = true; e.fade = 0.3; fxBurst(center(e), elHex(e.el), 8, 4);
  } else {
    e.down = true; e.hp = 0; e.m.g.rotation.z = Math.PI / 2; e.m.g.position.y -= 0.0;
    if (e.bar) e.bar.visible = false;
    toast(e.name + ' is down!');
  }
}

// ----- projectiles -----
const projMats = {};
function shoot(c, origin, dir, o) {
  const el = o.el || 'steel', col = elHex(el);
  const m = new THREE.Mesh(GEO.ico, projMats[col] || (projMats[col] = new THREE.MeshBasicMaterial({ color: col })));
  const s = o.size || 0.3;
  m.scale.set(s, s, s * (o.long || 1));
  m.position.set(origin.x, origin.y, origin.z);
  G.fxGroup.add(m);
  G.proj.push({ m, x: origin.x, y: origin.y, z: origin.z, vx: dir.x * o.speed, vy: dir.y * o.speed, vz: dir.z * o.speed, src: c, mult: o.mult, sk: o.sk || null, el, rad: o.rad || 0.5, life: o.life || 2.4, pierce: !!o.pierce, aoe: o.aoe || 0, grav: o.grav || 0, hit: new Set(), trail: 0 });
}
function explode(p, x, y, z) {
  const src = p.src, c = elHex(p.el);
  fxRing({ x, y: groundY(x, z), z }, p.aoe, c, 0.45);
  fxBurst({ x, y, z }, c, 16, 8);
  sfx('boom');
  for (const t of foesOf(src)) {
    if (!alive(t)) continue;
    const d = Math.hypot(t.pos.x - x, t.pos.z - z);
    if (d < p.aoe + t.r) { const dd = d || 1; dealHit(src, t, p.mult, p.sk, (t.pos.x - x) / dd, (t.pos.z - z) / dd); }
  }
  G.shake = Math.max(G.shake, 0.1);
}
function updateProj(dt) {
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const p = G.proj[i];
    p.life -= dt;
    p.vy -= p.grav * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.m.position.set(p.x, p.y, p.z);
    p.trail -= dt;
    if (p.trail <= 0) { p.trail = 0.05; fxBurst({ x: p.x, y: p.y, z: p.z }, elHex(p.el), 1, 1); }
    let dead = p.life <= 0;
    const gy = groundY(p.x, p.z);
    if (p.y < gy + 0.1) dead = true;
    if (G.inArena && Math.hypot(p.x, p.z) > (G.arena ? G.arena.r : ARENA_R) + 8 && !p.aoe) dead = true;
    if (!dead) {
      for (const t of foesOf(p.src)) {
        if (!alive(t) || p.hit.has(t.id)) continue;
        const dx = t.pos.x - p.x, dy = t.pos.y + t.h * 0.5 - p.y, dz = t.pos.z - p.z;
        if (Math.hypot(dx, dy * 0.6, dz) < t.r + p.rad) {
          p.hit.add(t.id);
          if (p.aoe) { explode(p, p.x, p.y, p.z); dead = true; break; }
          const L = Math.hypot(p.vx, p.vz) || 1;
          if (t === G.P && G.P.inv > 0) continue;
          dealHit(p.src, t, p.mult, p.sk, p.vx / L, p.vz / L);
          if (!p.pierce) { dead = true; break; }
        }
      }
    } else if (p.aoe && p.life > -1) { explode(p, p.x, p.y, p.z); p.aoe = 0; }
    if (dead) { G.fxGroup.remove(p.m); G.proj.splice(i, 1); }
  }
}

// ----- zones (lingering fields) -----
function addZone(src, sk, x, z, r, o) {
  const m = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color: elHex(sk.el), transparent: true, opacity: 0.32, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, groundY(x, z) + 0.12, z); m.scale.set(r, r, r);
  G.fxGroup.add(m);
  const zn = { m, src, sk, x, z, r, t: (o && o.life) || 5, tick: 0.3, hazard: !!(o && o.hazard) };
  if (zn.hazard) { const grp = new THREE.Group(), c = elHex(sk.el); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, rr = r * (0.2 + 0.7 * ((i * 7) % 9) / 9); const sp = new THREE.Mesh(GEO.cone4, new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 })); sp.scale.set(0.5, 1.1 + (i % 3) * 0.4, 0.5); sp.position.set(x + Math.cos(a) * rr, groundY(x, z) + 0.5, z + Math.sin(a) * rr); sp.rotation.y = i; grp.add(sp); } G.fxGroup.add(grp); zn.spk = grp; }
  G.zones.push(zn);
}
function addPillar(src, sk, x, z, r, life) {
  const c = elHex(sk.el), a = G.arena;
  const mt = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 });
  const m = new THREE.Mesh(GEO.cone4, mt); m.scale.set(r * 2, 0.1, r * 2); m.position.set(x, groundY(x, z) + 0.05, z); m.rotation.y = Math.random() * 1.5;
  G.fxGroup.add(m);
  const col = a ? { x, z, r, pillar: true } : null; if (col) a.colliders.push(col);
  const hgt = 3.6 + Math.random() * 1.4;
  (G.pillars = G.pillars || []).push({ m, x, z, t: 0, life, hgt, col, mt });
  for (const t of foesOf(src)) if (alive(t) && Math.hypot(t.pos.x - x, t.pos.z - z) < r + t.r + 0.4) { const dd = Math.hypot(t.pos.x - x, t.pos.z - z) || 1; t.kb.x += ((t.pos.x - x) / dd) * 9; t.kb.z += ((t.pos.z - z) / dd) * 9; if (sk.power > 0.5) dealHit(src, t, sk.power, sk, 0, 0); }
}
function updatePillars(dt) {
  const ps = G.pillars; if (!ps || !ps.length) return;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i]; p.t += dt;
    const rise = Math.min(1, p.t / 0.28), fall = p.t > p.life - 0.9 ? Math.max(0, (p.life - p.t) / 0.9) : 1;
    const h = p.hgt * rise * fall; p.m.scale.y = Math.max(0.05, h); p.m.position.y = groundY(p.x, p.z) + h / 2;
    if (p.t >= p.life) { G.fxGroup.remove(p.m); p.m.material.dispose(); if (p.col && G.arena) { const k = G.arena.colliders.indexOf(p.col); if (k >= 0) G.arena.colliders.splice(k, 1); } ps.splice(i, 1); }
  }
}
function clearPillars() { for (const p of G.pillars || []) { G.fxGroup.remove(p.m); p.m.material.dispose(); } G.pillars = []; }
function updateZones(dt) {
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    z.t -= dt; z.tick -= dt;
    z.m.material.opacity = 0.18 + Math.sin(G.time * 6) * 0.08 + (z.t < 1 ? -0.1 * (1 - z.t) : 0);
    if (z.tick <= 0) {
      z.tick = 0.5;
      fxBurst({ x: z.x + (Math.random() - 0.5) * z.r, y: groundY(z.x, z.z) + 0.3, z: z.z + (Math.random() - 0.5) * z.r }, elHex(z.sk.el), 2, 2);
      for (const t of foesOf(z.src)) if (alive(t) && Math.hypot(t.pos.x - z.x, t.pos.z - z.z) < z.r + t.r) { dealHit(z.src, t, z.sk.power, z.sk, 0, 0); if (z.hazard) t.buffs.slow = Math.max(t.buffs.slow, 0.9); }
    }
    if (z.t <= 0) { G.fxGroup.remove(z.m); z.m.material.dispose(); if (z.spk) { G.fxGroup.remove(z.spk); z.spk.traverse((o) => { if (o.material && o.material.dispose) o.material.dispose(); }); } G.zones.splice(i, 1); }
  }
}

// ----- skills -----
function castSkill(c, sk, dir, aim) {
  const p = c.pos, [fx, fz] = fwdOf(c.yaw), col = elHex(sk.el);
  const wide = sk.mods.includes('wide') ? 1.3 : 1;
  const origin = { x: p.x + fx * 0.6, y: p.y + c.h * 0.72, z: p.z + fz * 0.6 };
  const d3 = dir || { x: fx, y: 0, z: fz };
  const hitArea = (cx, cz, rad, mult, extra) => {
    for (const t of foesOf(c)) {
      if (!alive(t)) continue;
      const dx = t.pos.x - cx, dz = t.pos.z - cz, d = Math.hypot(dx, dz);
      if (d < rad + t.r) { dealHit(c, t, mult, sk, dx / (d || 1), dz / (d || 1)); if (extra) extra(t, dx / (d || 1), dz / (d || 1)); }
    }
  };
  const run = (k) => {
    if (c.dead || c.down) return;
    const m = sk.power * k;
    switch (sk.shape) {
      case 'strike': {
        fxCone(p, c.yaw, 4.4 * wide, col);
        for (const t of foesOf(c)) {
          if (!alive(t)) continue;
          const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz) || 1;
          if (d < 4.4 * wide + t.r && (dx * fx + dz * fz) / d > 0.2) dealHit(c, t, m, sk, dx / d, dz / d);
        }
        break;
      }
      case 'lunge': {
        const ex = p.x + fx * 7, ez = p.z + fz * 7;
        for (const t of foesOf(c)) {
          if (!alive(t)) continue;
          const vx = ex - p.x, vz = ez - p.z, wx = t.pos.x - p.x, wz = t.pos.z - p.z;
          const u = clamp((wx * vx + wz * vz) / (vx * vx + vz * vz), 0, 1);
          if (Math.hypot(wx - vx * u, wz - vz * u) < 2.1 + t.r) dealHit(c, t, m, sk, fx, fz);
        }
        c.dash = { t: 0.2, vx: fx * 35, vz: fz * 35 };
        if (c === G.P) c.inv = Math.max(c.inv, 0.25);
        fxBurst(origin, col, 10, 6);
        break;
      }
      case 'whirl': fxRing(p, 4.8 * wide, col, 0.35); hitArea(p.x, p.z, 4.8 * wide, m); break;
      case 'slam': {
        const cx = p.x + fx * 5, cz = p.z + fz * 5;
        fxRing({ x: cx, y: groundY(cx, cz), z: cz }, 4.4 * wide, col, 0.5); fxBurst({ x: cx, y: groundY(cx, cz) + 0.5, z: cz }, col, 16, 7);
        hitArea(cx, cz, 4.4 * wide, m, (t) => { t.buffs.stun = Math.max(t.buffs.stun, 0.5 * (t.boss ? 0.3 : 1)); });
        G.shake = Math.max(G.shake, 0.18); sfx('boom');
        break;
      }
      case 'wall': {
        const n = wide > 1 ? 7 : 5, cx = p.x + fx * 5.5, cz = p.z + fz * 5.5, px = -fz, pz = fx;
        for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 2.1; addPillar(c, sk, cx + px * off, cz + pz * off, 1.1, 6 + sk.tier * 1.5); }
        fxRing({ x: cx, y: groundY(cx, cz), z: cz }, 3.5, col, 0.5); G.shake = Math.max(G.shake, 0.1); sfx('boom');
        break;
      }
      case 'hazard': {
        for (let i = 0; i < 3; i++) { const hx = p.x + fx * (4.5 + i * 4), hz = p.z + fz * (4.5 + i * 4); addZone(c, sk, hx, hz, 3.0 * wide, { hazard: true, life: 9 }); fxBurst({ x: hx, y: groundY(hx, hz) + 0.3, z: hz }, col, 8, 4); }
        break;
      }
      case 'quake': {
        for (const t of foesOf(c)) {
          if (!alive(t)) continue;
          const rx = t.pos.x - p.x, rz = t.pos.z - p.z, along = rx * fx + rz * fz, lat = Math.abs(rx * fz - rz * fx);
          if (along > 0 && along < 15 && lat < 2.8 * wide + t.r) { dealHit(c, t, m, sk, fx, fz); t.buffs.stun = Math.max(t.buffs.stun, 0.8 * (t.boss ? 0.3 : 1)); }
        }
        for (let i = 0; i < 6; i++) { const qx = p.x + fx * (2.5 + i * 2.5), qz = p.z + fz * (2.5 + i * 2.5); fxBurst({ x: qx, y: groundY(qx, qz) + 0.4, z: qz }, col, 8, 6); }
        for (let i = 0; i < 3; i++) { const dd = 5 + i * 4, side = i % 2 ? 1 : -1; addPillar(c, sk, p.x + fx * dd - fz * side * 3.2, p.z + fz * dd + fx * side * 3.2, 1.1, 8); }
        G.shake = Math.max(G.shake, 0.3); sfx('boom');
        break;
      }
      case 'nova': fxRing(p, 6.8 * wide, col, 0.5); fxBurst(origin, col, 14, 8); hitArea(p.x, p.z, 6.8 * wide, m); break;
      case 'bolt': shoot(c, origin, d3, { speed: 40, mult: m, sk, el: sk.el, size: 0.34, long: 2.2, pierce: sk.mods.includes('pierce') }); break;
      case 'volley': {
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.16, ca = Math.cos(a), sa = Math.sin(a);
          const dx = d3.x * ca - d3.z * sa, dz = d3.x * sa + d3.z * ca;
          shoot(c, origin, { x: dx, y: d3.y, z: dz }, { speed: 36, mult: m, sk, el: sk.el, size: 0.24, long: 2, pierce: sk.mods.includes('pierce'), life: 1.6 });
        }
        break;
      }
      case 'orb': shoot(c, origin, d3, { speed: 20, mult: m, sk, el: sk.el, size: 0.8, aoe: 4 * wide, rad: 0.7, life: 2.2, grav: 1.5 }); break;
      case 'chain': {
        let best = null, bd = 28;
        for (const t of foesOf(c)) {
          if (!alive(t)) continue;
          const dx = t.pos.x - p.x, dz = t.pos.z - p.z, d = Math.hypot(dx, dz);
          if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.5) { bd = d; best = t; }
        }
        if (!best) for (const t of foesOf(c)) { if (!alive(t)) continue; const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z); if (d < 12 && d < bd) { bd = d; best = t; } }
        const seen = new Set();
        let from = origin, cur = best, mm = m;
        for (let j = 0; j < (wide > 1 ? 5 : 4) && cur; j++) {
          seen.add(cur.id);
          const cc = center(cur);
          fxBeam(from, cc, col);
          dealHit(c, cur, mm, sk, 0, 0);
          mm *= 0.85; from = cc;
          let nx = null, nd = 10;
          for (const t of foesOf(c)) { if (!alive(t) || seen.has(t.id)) continue; const d = Math.hypot(t.pos.x - cur.pos.x, t.pos.z - cur.pos.z); if (d < nd) { nd = d; nx = t; } }
          cur = nx;
        }
        break;
      }
      case 'zone': {
        const ax = aim ? aim.x : p.x + fx * 10, az = aim ? aim.z : p.z + fz * 10;
        addZone(c, sk, ax, az, 4.3 * wide);
        break;
      }
      case 'ward': {
        const amt = c.maxHp * 0.22 * (1 + (sk.tier - 1) * 0.15);
        for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 14 * wide) { f.buffs.shield = Math.max(f.buffs.shield, f === c ? amt : amt * 0.7); fxRing(f.pos, 1.8, col, 0.5); }
        break;
      }
      case 'heal': {
        const amt = c.atk * sk.power * 1.3 + c.maxHp * 0.12;
        for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 14 * wide) { heal(f, amt); fxBurst(center(f), 0x7ff0a0, 6, 3); }
        fxRing(p, 6, 0x7ff0a0, 0.6);
        break;
      }
      case 'frenzy':
        for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 12 * wide) { f.buffs.frenzy = 8; fxRing(f.pos, 1.8, col, 0.5); }
        break;
      case 'summon': {
        castSummon(c, sk, p, col, wide); break;
        const n = wide > 1 ? 3 : 2;
        for (let j = 0; j < n; j++) {
          if (G.allies.filter((a) => a.kind === 'minion').length >= 6) break;
          const mn = makeMinion(c, sk.el, c.level || 1);
          const a = (j / n) * TAU + c.yaw;
          mn.pos.set(p.x + Math.cos(a) * 2.2, p.y, p.z + Math.sin(a) * 2.2);
          mn.atk = c.atk * 0.38 * (1 + (sk.tier - 1) * 0.3);
          G.allies.push(mn); G.combatGroup.add(mn.mesh);
          tintModel(mn.m, 0);
          fxBurst(mn.pos, col, 10, 5);
        }
        break;
      }
      case 'blink': {
        let nx = p.x + fx * 9, nz = p.z + fz * 9;
        fxBurst(origin, col, 12, 6);
        c.pos.x = nx; c.pos.z = nz; clampEnt(c);
        c.pos.y = groundY(c.pos.x, c.pos.z);
        hitArea(c.pos.x, c.pos.z, 3.8 * wide, m);
        fxRing(c.pos, 3.8, col, 0.4);
        if (c === G.P) c.inv = Math.max(c.inv, 0.4);
        break;
      }
      default: break;
    }
  };
  run(1);
  if (sk.mods.includes('echo') && DMG_SHAPES.has(sk.shape)) G.timers.push({ t: 0.6, fn: () => run(0.5) });
  sfx('cast');
  return true;
}

// ----- movement helpers -----
function clampEnt(e) {
  if (G.inArena && G.arena) {
    const R = G.arena.r - 1, d = Math.hypot(e.pos.x, e.pos.z);
    if (d > R) { e.pos.x *= R / d; e.pos.z *= R / d; }
    for (const o of G.arena.colliders) {
      const dx = e.pos.x - o.x, dz = e.pos.z - o.z, rr = o.r + e.r, d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-6) { const dd = Math.sqrt(d2); e.pos.x = o.x + (dx / dd) * rr; e.pos.z = o.z + (dz / dd) * rr; }
    }
  } else collideWorld(e.pos, e.r);
}
function moveEnt(e, dx, dz, dist) {
  e.pos.x += dx * dist; e.pos.z += dz * dist;
  clampEnt(e);
}
function faceTo(e, dx, dz, k) {
  const want = Math.atan2(-dx, -dz);
  e.yaw += angDiff(e.yaw, want) * clamp(k, 0, 1);
}
function updateBuffs(e, dt) {
  const B = e.buffs;
  B.stun = Math.max(0, B.stun - dt); B.slow = Math.max(0, B.slow - dt); B.frenzy = Math.max(0, B.frenzy - dt);
  for (let i = B.dots.length - 1; i >= 0; i--) {
    const d = B.dots[i];
    d.t -= dt;
    d.acc = (d.acc || 0) + dt;
    if (d.acc >= 0.5) {
      d.acc = 0;
      const a = d.dps * 0.5;
      if (e.hp > 0 && !e.dead) { e.hp -= a; e.flash = 0.06; fxText(e, Math.round(a), '#' + d.c.toString(16).padStart(6, '0')); fxBurst(center(e), d.c, 2, 2); if (e.hp <= 0) kill(e, d.src); }
    }
    if (d.t <= 0) B.dots.splice(i, 1);
  }
  e.kb.multiplyScalar(Math.max(0, 1 - dt * 6));
  if (e.kb.lengthSq() > 0.04) { e.pos.x += e.kb.x * dt; e.pos.z += e.kb.z * dt; clampEnt(e); }
}
