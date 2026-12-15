// ---------- attacks: knockback for blades, ammo costs for bows and wands, and a bash when you run dry ----------
const RES_COST = { ranged: ['stam', 1], throw: ['stam', 1], spell: ['mana', 1] };
const BASH = { cd: 0.55, mul: 0.6, reach: 3.3, kb: 4.2, kind: 'melee', arc: 0.2 };
function knockFoe(src, t, dx, dz, kb, hard) {
  if (!t || !alive(t) || t.team === src.team) return;
  const res = t.colossal || t.seaCol ? 0.06 : t.boss ? 0.3 : t.elite ? 0.75 : 1;
  knock(t, dx, dz, kb * 4.5 * res);
  // a heavy enough blow breaks a wind-up: the attack never lands
  if ((hard || kb >= 2.5) && !t.boss && !t.colossal && t.ai && t.ai.st === 'wind') { t.ai.st = 'recover'; t.ai.t = 0.45; if (t.m) t.m.atk = 0; fxBurst({ x: t.pos.x, y: groundY(t.pos.x, t.pos.z) + 1.2, z: t.pos.z }, 0xffffff, 6, 4); }
}
function meleeSwing(P, w, fr, bash) {
  if (!bash && P.stam < 4) { P.atkCd = 0.4; return; }
  if (!bash) { P.stam -= 5; P.stamLock = 0.6; }
  P.atkCd = w.cd * fr; P.swing = Math.min(0.32, w.cd * fr); P.swingMax = P.swing;
  if (bash) P.bashT = P.swing + 0.05;
  sfx('swing');
  const arc = w.arc !== undefined ? w.arc : 0.3;
  const strike = (mul) => {
    if (P.down) return;
    let hit = false;
    const [gx, gz] = fwdOf(P.yaw);
    for (const t of G.enemies) {
      if (!alive(t)) continue;
      const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d < w.reach + t.r && (dx * gx + dz * gz) / d > arc) {
        dealHit(P, t, mul, null, dx / d, dz / d);
        knockFoe(P, t, dx / d, dz / d, w.kb || 1, bash);
        if (w.stun && Math.random() < w.stun && !t.boss) t.buffs.stun = Math.max(t.buffs.stun || 0, 0.7);
        hit = true;
      }
    }
    if (hit) G.shake = Math.max(G.shake, (w.kb || 1) > 3 ? 0.22 : 0.08);
    if (hit && bash) sfx('punch');
  };
  G.timers.push({ t: w.cd * fr * 0.4, fn: () => strike(w.mul) });
  if (WPN.claws === w) G.timers.push({ t: w.cd * fr * 0.75, fn: () => strike(w.mul * 0.6) }); // claws rake twice
}
function fireWeapon(src, wt, w, a, origin) {
  const ch = src.ch, el = ch.weapon && ch.weapon.el ? ch.weapon.el : w.kind === 'ranged' || w.kind === 'throw' ? 'steel' : ch.cls.el;
  const n = w.count || 1, out = [];
  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * (w.spread || 0), c = Math.cos(off), s = Math.sin(off), d = { x: a.x * c - a.z * s, y: a.y, z: a.x * s + a.z * c };
    const o = { speed: w.speed, mult: w.mul, el, rad: 0.45, life: w.life || 2, size: 0.28, long: 1.4 };
    if (w.kind === 'ranged') { o.size = 0.16; o.long = 4; }
    if (w.kind === 'throw') { o.grav = 9; o.aoe = 2.5; }
    if (w.proj === 'knife') { o.size = 0.11; o.long = 4.5; }
    if (w.proj === 'bolt') { o.size = 0.14; o.long = 6.5; }
    if (w.proj === 'ball') { o.size = 0.32; o.long = 1; o.el = 'fire'; }
    if (wt === 'wand') o.size = 0.17;
    if (wt === 'orb') o.size = 0.5;
    if (wt === 'lute') { o.size = 0.42; o.rad = 1.15; o.long = 0.4; }
    if (w.pierce) o.pierce = true;
    if (w.aoe) o.aoe = w.aoe;
    const before = G.proj.length;
    shoot(src, origin, d, o);
    const p = G.proj[before]; if (p) { if (w.home) p.home = true; if (w.kb) p.kb = w.kb; if (w.proj === 'ball') p.kb = 3.5; out.push(p); }
  }
  return out;
}
playerAttack = function () {
  const P = G.P, wt = wtype(P.ch), w = WPN[wt];
  if (P.atkCd > 0 || P.guard || P.buffs.stun > 0 || P.down) return;
  const fr = P.buffs.frenzy > 0 ? 0.75 : 1;
  assistAim(0.8);
  if (w.kind === 'melee') return meleeSwing(P, w, fr, false);
  const rc = RES_COST[w.kind] || RES_COST.ranged, have = rc[0] === 'mana' ? P.mana : P.stam;
  if (have < rc[1]) { // nothing left to shoot with: club them with it instead
    if (!P.emptyT || G.time - P.emptyT > 3) { P.emptyT = G.time; toast(rc[0] === 'mana' ? 'Out of mana — you swing the ' + w.n.toLowerCase() + ' instead!' : 'Out of breath — you strike with the ' + w.n.toLowerCase() + '!'); }
    return meleeSwing(P, BASH, fr, true);
  }
  if (rc[0] === 'mana') P.mana -= rc[1]; else { P.stam -= rc[1]; P.stamLock = Math.max(P.stamLock || 0, 0.2); }
  P.atkCd = w.cd * fr; P.swing = Math.min(0.32, w.cd * fr); P.swingMax = P.swing;
  sfx(w.proj === 'ball' ? 'boom' : 'cast');
  const a = aimVec(P), pos = P.pos;
  fireWeapon(P, wt, w, a, { x: pos.x + a.x * 0.8, y: pos.y + 1.5, z: pos.z + a.z * 0.8 });
  if (w.proj === 'ball') { G.shake = Math.max(G.shake || 0, 0.12); knock(P, -a.x, -a.z, 3); }
};
// regen: mana and stamina come back on their own, faster when you are not fighting
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    up(dt);
    const P = G.P; if (!P || P.down) return;
    if (P.bashT > 0) P.bashT -= dt;
    const inFight = G.state === 'combat';
    P.mana = Math.min(P.maxMana, P.mana + (inFight ? 1.2 + P.maxMana * 0.008 : 4 + P.maxMana * 0.06) * dt);
    if (!inFight && P.stamLock <= 0) P.stam = Math.min(P.maxStam, P.stam + P.maxStam * 0.08 * dt);
  };
}
// projectiles: face the way they fly, tomes seek, some shove what they hit
{
  const sh = shoot;
  shoot = function (c, origin, dir, o) {
    const n = G.proj.length; sh(c, origin, dir, o);
    const p = G.proj[n]; if (p && p.m && p.m.lookAt) try { p.m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); } catch (e) {}
  };
  const upj = updateProj;
  updateProj = function (dt) {
    const kbs = [];
    for (const p of G.proj) {
      if (p.kb) kbs.push([p, p.hit.size]);
      if (p.home) {
        let best = null, bd = 20;
        for (const t of foesOf(p.src)) { if (!alive(t)) continue; const d = Math.hypot(t.pos.x - p.x, t.pos.z - p.z); if (d < bd) { bd = d; best = t; } }
        if (best) {
          const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, tx = best.pos.x - p.x, ty = best.pos.y + best.h * 0.5 - p.y, tz = best.pos.z - p.z, L = Math.hypot(tx, ty, tz) || 1, k = Math.min(1, dt * 4);
          p.vx = lerp(p.vx, (tx / L) * sp, k); p.vy = lerp(p.vy, (ty / L) * sp, k); p.vz = lerp(p.vz, (tz / L) * sp, k);
          const s2 = Math.hypot(p.vx, p.vy, p.vz) || 1; p.vx *= sp / s2; p.vy *= sp / s2; p.vz *= sp / s2;
          if (p.m && p.m.lookAt) try { p.m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); } catch (e) {}
        }
      }
    }
    upj(dt);
    for (const [p, n0] of kbs) if (p.hit.size > n0) {
      const L = Math.hypot(p.vx, p.vz) || 1;
      for (const id of p.hit) { const t = G.enemies.find((e) => e.id === id) || (p.src.team === 'e' ? null : null); if (t) knockFoe(p.src, t, p.vx / L, p.vz / L, p.kb, true); }
    }
  };
}
// allies: their basic melee blows shove and interrupt too
{
  const dh = dealHit;
  dealHit = function (src, t, mult, sk, dx, dz) {
    const r = dh(src, t, mult, sk, dx, dz);
    if (!sk && src && src.kind === 'ally' && src.ch && t && t.team === 'e' && dx !== undefined) {
      const w = WPN[wtype(src.ch)];
      if (w.kind === 'melee' && Math.hypot(t.pos.x - src.pos.x, t.pos.z - src.pos.z) < (w.reach || 3) + t.r + 1.5) knockFoe(src, t, dx, dz, (w.kb || 1) * 0.8, false);
    }
    return r;
  };
}
// hero models borrow an animation family for the new kinds
{
  const bh = buildHumanoid;
  buildHumanoid = function (o) { const m = bh(o); if (m && WFAM[m.wtype]) m.wtype = WFAM[m.wtype]; return m; };
}
// the first-person view of each new kind
const VM_POSE = {
  greatsword: { s: 0.7, p: [0, -0.15, -0.1], r: [-0.5, 0, 0] }, mace: { s: 0.85, p: [0, -0.1, -0.1], r: [-0.55, 0, 0] }, scythe: { s: 0.6, p: [0, -0.35, -0.05], r: [-0.25, 0, 0.1] },
  whip: { s: 0.8, p: [0, -0.1, -0.12], r: [-0.9, 0, 0.2] }, claws: { s: 1.1, p: [0, -0.04, -0.1], r: [-1.1, 0, 0] }, knives: { s: 1.0, p: [0, -0.05, -0.15], r: [-0.9, 0, 0] },
  crossbow: { s: 0.85, p: [-0.12, 0.02, -0.15], r: [-1.45, 0, 0] }, handcannon: { s: 0.85, p: [-0.05, 0.02, -0.15], r: [-1.4, 0, 0] }, wand: { s: 1.0, p: [0, -0.06, -0.12], r: [-0.9, 0, 0] },
  tome: { s: 0.85, p: [-0.12, -0.05, -0.12], r: [-0.25, 0.5, 0] }, skull: { s: 0.9, p: [-0.04, -0.08, -0.12], r: [-0.35, Math.PI, 0] }, orb: { s: 0.95, p: [0, -0.08, -0.12], r: [-0.3, 0, 0] },
  gauntlets: { s: 1.1, p: [0, -0.06, -0.06], r: [-1.2, 0, 0] }, totem: { s: 0.62, p: [0, -0.4, -0.05], r: [-0.2, 0, 0] }, lute: { s: 0.8, p: [-0.15, -0.35, -0.1], r: [-0.3, 0.6, 0.6] },
};
{
  const bv = buildViewmodel;
  buildViewmodel = function () {
    bv(); const wt = wtype(G.P.ch), ps = VM_POSE[wt];
    if (ps && G.vmW) { G.vmW.scale.setScalar(ps.s); G.vmW.position.set(ps.p[0], ps.p[1], ps.p[2]); G.vmW.rotation.set(ps.r[0], ps.r[1], ps.r[2]); }
    if ((wt === 'claws' || wt === 'gauntlets') && G.vm) { // a matching one on the off hand
      try { const w2 = weaponMesh(wt, null, EL[G.P.ch.cls.el].c, wvarFor(G.P.ch)); w2.scale.setScalar(ps.s); w2.position.set(-0.84, ps.p[1] - 0.02, ps.p[2]); w2.rotation.set(ps.r[0], 0, 0); G.vm.add(w2); G.vmW2 = w2; } catch (e) {}
    } else G.vmW2 = null;
  };
  const uv = updateViewmodel;
  updateViewmodel = function (dt) {
    uv(dt);
    const w = G.vmW; if (!w || !w.userData || !w.userData.glows) return;
    const k = 1 + Math.sin(G.time * 4) * 0.12;
    for (const g of w.userData.glows) { const s0 = g.userData.s0 || (g.userData.s0 = [g.scale.x, g.scale.y, g.scale.z]); g.scale.set(s0[0] * k, s0[1] * k, s0[2] * k); }
  };
}
