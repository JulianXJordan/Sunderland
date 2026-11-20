// ---------- boss phases: each Herald fights in three acts, every calamity in its own way; dungeon masters turn at half health ----------
function bAdd(fam, lv, x, z, o) { const e = makeEnemy(fam, lv, Object.assign({ k: 900 + ((Math.random() * 1e5) | 0) }, o || {})); e.pos.set(x, 0, z); G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); fxBurst({ x, y: groundY(x, z) + 1, z }, hexInt(fam.acc || '#ffffff'), 12, 6); return e; }
function bObject(name, col, glow, lv, x, z, hpMul) { // a stationary thing the boss draws strength from
  const f = { id: 'bobj', name, plural: name, shape: 'wisp', abil: 'none', el: 'void', col, acc: glow, hp: 1, dmg: 0, spd: 0, sc: 1, seed: 31 };
  const e = makeEnemy(f, lv, { elite: true }); G.combatGroup.remove(e.mesh);
  const g = new THREE.Group(), core = mkMesh(GEO.ico, 0xffffff, 1.3, 2.6, 1.3, 0, 1.8, 0, null, glow); g.add(mkMesh(GEO.cyl8, hexInt(col), 1.6, 0.8, 1.6, 0, 0.4, 0), core);
  e.m = { g, parts: {}, mats: [], h: 3.4, shape: 'crystal', core }; e.mesh = g; e.h = 3.4; e.r = 1.2; e.inert = true; e.crystal = false; e.bobj = true; e.maxHp *= hpMul || 1.5; e.hp = e.maxHp; e.atk = 0; e.spd = 0;
  e.pos.set(x, 0, z); G.enemies.push(e); G.combatGroup.add(g); if (e.bar) G.combatGroup.add(e.bar); return e;
}
function bTele(x, z, r, delay, col, fn) { runeCircle(x, z, r, col, delay); G.timers.push({ t: delay, fn: () => { fxRing({ x, y: groundY(x, z), z }, r, col, 0.4); fxBurst({ x, y: groundY(x, z) + 0.6, z }, col, 14, 8); sfx('boom'); for (const f of [G.P].concat(G.allies)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < r + f.r * 0.5) fn(f); } }); }
function bFriends() { return [G.P].concat(G.allies).filter((f) => alive(f) && !f.ward); }
function bShout(e, line) { if (typeof partySay === 'function') partySay(e, line); try { speak(line, { name: e.name, race: { sc: 1.6 } }, true); } catch (er) {} }
const PHASE_LINE = {
  hollow: ['Rise, my soldiers. Rise and take them!', 'Enough. Let the barrow swallow you whole.'],
  ash: ['Feel the sky fall on you!', 'I AM THE FIRE. Come closer and burn.'],
  blight: ['My children, feed me. Feed me!', 'The roots have you now. Lie still.'],
  drown: ['The tide is coming in, little ember.', 'Down. Down into the deep with me.'],
  brass: ['Engines, shield your king!', 'Overclock. OVERCLOCK.'],
  sunder: ['Look up. Every star has your name on it.', 'I am everywhere the light is not.'],
  frost: ['Winter settles on you. Can you feel your fingers?', 'Freeze. All of you. Freeze!'],
  blood: ['Your blood tastes of courage. More.', 'Bleed! BLEED FOR ME!'],
};
const PHASE_TITLE = {
  hollow: ['The Barrow Rises', 'The Grave Opens'], ash: ['Rain of Cinders', 'Crown of Fire'], blight: ['Feeding Pods', 'The Grasping Roots'], drown: ['The Rising Tide', 'The Maelstrom'],
  brass: ['Engine Shield', 'Overclock'], sunder: ['Falling Stars', 'Starless Step'], frost: ['Bitter Cold', 'Blizzard'], blood: ['Blood Bond', 'Crimson Flood'],
};
const PHASE_HINT = {
  hollow: ['Cut down the risen knights', 'Get out of the dark rings'], ash: ['Dodge the burning circles', 'Do not stand next to it for long'], blight: ['Destroy the pods — they are healing it', 'Get out of the roots before they close'],
  drown: ['Sidestep the tidal waves', 'Fight the pull of the whirlpool'], brass: ['Destroy the three engine cores to break its shield', 'Keep moving — bolt volleys every few seconds'], sunder: ['Keep moving — stars fall where you stand', 'It blinks behind you — turn and strike'],
  frost: ['The cold slows everyone near it', 'Freezing circles will lock you in ice'], blood: ['It heals from every hit it lands', 'Avoid the spreading pools of blood'],
};
function enterPhase(e, ph) {
  e.ph = ph; e.pt = 0; e.pt2 = 0;
  const herald = e.fam.id === 'boss', cal = herald ? G.chapterInfo.cal.id : null, i = ph - 2;
  G.shake = Math.max(G.shake || 0, 0.5); sfx('boom'); fxRing({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z), z: e.pos.z }, 10, hexInt(e.fam.acc), 0.7);
  if (!herald) { // dungeon masters: one turn, at half health
    banner(e.name + ' is enraged', 'It calls its brood to its side', 2600); e.enraged = true; e.atk *= 1.25; e.spd *= 1.15;
    const fams = (G.encPack && G.encPack.fams) || G.chapterInfo.fams;
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; bAdd(fams[k % fams.length], e.level - 2, e.pos.x + Math.cos(a) * 5, e.pos.z + Math.sin(a) * 5); }
    return;
  }
  banner(PHASE_TITLE[cal][i], PHASE_HINT[cal][i], 3200); bShout(e, PHASE_LINE[cal][i]);
  const lv = e.level - 3, ex = e.pos.x, ez = e.pos.z;
  if (cal === 'hollow' && ph === 2) { const sk = { id: 'bknight', name: 'Barrow Knight', plural: 'Barrow Knights', shape: 'skeleton', abil: 'charger', el: 'shadow', col: '#4a4038', acc: G.chapterInfo.cal.acc, hp: 0.8, dmg: 0.9, spd: 4.4, sc: 1.15, seed: 51 }; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; bAdd(sk, lv, ex + Math.cos(a) * 7, ez + Math.sin(a) * 7, { elite: k < 2 }); } }
  if (cal === 'blight' && ph === 2) { e.pods = []; for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.5; e.pods.push(bObject('Feeding Pod', '#3a5a2a', '#9aff6a', lv, Math.cos(a) * 15, Math.sin(a) * 15, 1.3)); } }
  if (cal === 'brass' && ph === 2) { e.cores = []; e.shielded = true; for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 1; e.cores.push(bObject('Engine Core', '#5a4a3a', '#ff9a3a', lv, Math.cos(a) * 16, Math.sin(a) * 16, 1.6)); } }
  if (cal === 'blood' && ph === 2) { e.leech = 0.5; const th = { id: 'bthrall', name: 'Blood Thrall', plural: 'Blood Thralls', shape: 'humanoid', abil: 'charger', el: 'blood', col: '#5a1418', acc: '#ff2a3a', hp: 0.6, dmg: 0.8, spd: 5, sc: 1, seed: 61 }; for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; bAdd(th, lv, ex + Math.cos(a) * 6, ez + Math.sin(a) * 6); } }
  if (cal === 'ash' && ph === 3) { e.enraged = true; e.spd *= 1.2; }
  if (ph === 3) { e.atk *= 1.15; e.enraged = true; }
}
function tickPhase(e, dt) {
  const herald = e.fam.id === 'boss'; if (!herald) return;
  const cal = G.chapterInfo.cal.id, ph = e.ph || 1, P = G.P, acc = hexInt(G.chapterInfo.cal.acc || '#ffffff'), dmg = e.atk;
  e.pt = (e.pt || 0) - dt; e.pt2 = (e.pt2 || 0) - dt;
  if (ph < 2) return;
  const fr = bFriends(), tgt = () => fr[(Math.random() * fr.length) | 0] || P;
  if (cal === 'hollow' && ph === 3 && e.pt <= 0) { e.pt = 3.2; for (let k = 0; k < 3; k++) { const t = tgt(); bTele(t.pos.x, t.pos.z, 3.5, 1.4, 0x6a3aa0, (f) => { hurt(f, dmg * 0.9, e); f.buffs.weak = Math.max(f.buffs.weak || 0, 4); }); } }
  if (cal === 'ash') {
    if (e.pt <= 0) { e.pt = ph === 3 ? 1.8 : 2.4; for (let k = 0; k < (ph === 3 ? 3 : 2); k++) { const t = tgt(); bTele(t.pos.x + (Math.random() - 0.5) * 3, t.pos.z + (Math.random() - 0.5) * 3, 3.2, 1.3, 0xff6a20, (f) => { hurt(f, dmg * 0.8, e); addDot(f, e, dmg * 0.12, 3, 'fire'); }); } }
    if (ph === 3 && e.pt2 <= 0) { e.pt2 = 1; fxRing({ x: e.pos.x, y: groundY(e.pos.x, e.pos.z), z: e.pos.z }, 5.5, 0xff6a20, 0.4); for (const f of fr) if (Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 5.5) hurt(f, dmg * 0.35, e); }
  }
  if (cal === 'blight') {
    if (e.pods) { const live = e.pods.filter((p) => !p.dead); if (live.length && e.pt2 <= 0) { e.pt2 = 1; e.hp = Math.min(e.maxHp * 0.66, e.hp + e.maxHp * 0.012 * live.length); for (const p of live) fxBeam(center(p), center(e), 0x9aff6a); } if (!live.length && e.pods.length) { e.pods = null; banner('The pods are dead', 'It can no longer feed', 2000); } }
    if (ph === 3 && e.pt <= 0) { e.pt = 3; for (let k = 0; k < 3; k++) { const t = tgt(); bTele(t.pos.x, t.pos.z, 3, 1.5, 0x6ad06a, (f) => { hurt(f, dmg * 0.6, e); f.buffs.stun = Math.max(f.buffs.stun || 0, 1.4); }); } }
  }
  if (cal === 'drown') {
    if (e.pt <= 0) { e.pt = ph === 3 ? 4.5 : 3.5; const t = tgt(), dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; for (let s = 1; s <= 6; s++) bTele(e.pos.x + ux * s * 3.2, e.pos.z + uz * s * 3.2, 2.4, 1.1 + s * 0.08, 0x4a9ad8, (f) => { hurt(f, dmg * 0.7, e); knock(f, ux, uz, 14); }); }
    if (ph === 3) for (const f of fr) { const dx = e.pos.x - f.pos.x, dz = e.pos.z - f.pos.z, d = Math.hypot(dx, dz); if (d > 3.5 && d < 30) { f.pos.x += (dx / d) * 2.6 * dt; f.pos.z += (dz / d) * 2.6 * dt; } }
  }
  if (cal === 'brass') {
    if (e.cores) { const live = e.cores.filter((c) => !c.dead); e.shielded = live.length > 0; if (!live.length) { e.cores = null; banner('The shield fails', 'Its engines are exposed — strike now', 2400); e.vuln = 4; } else if (e.pt2 <= 0) { e.pt2 = 0.5; for (const c of live) fxBeam(center(c), center(e), 0xff9a3a); } }
    if (ph === 3 && e.pt <= 0) { e.pt = 3.5; const o = { x: e.pos.x, y: groundY(e.pos.x, e.pos.z) + e.h * 0.6, z: e.pos.z }; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; shoot(e, o, { x: Math.cos(a), y: 0, z: Math.sin(a) }, { el: 'steel', speed: 18, mult: 0.5, size: 0.35, life: 2.2 }); } sfx('cast'); }
  }
  if (cal === 'sunder') {
    if (e.pt <= 0) { e.pt = ph === 3 ? 2.2 : 1.8; const t = tgt(); bTele(t.pos.x, t.pos.z, 2.8, 1.2, 0xb08aff, (f) => { hurt(f, dmg * 0.75, e); f.buffs.stun = Math.max(f.buffs.stun || 0, 0.5); }); }
    if (ph === 3 && e.pt2 <= 0) { e.pt2 = 6; const [fx, fz] = fwdOf(P.yaw); fxBurst(center(e), 0xb08aff, 20, 8); e.pos.x = P.pos.x - fx * 3.2; e.pos.z = P.pos.z - fz * 3.2; clampEnt(e); fxBurst(center(e), 0xb08aff, 20, 8); bTele(e.pos.x, e.pos.z, 4, 0.8, 0xb08aff, (f) => hurt(f, dmg * 0.6, e)); toast('Behind you!'); }
  }
  if (cal === 'frost') {
    for (const f of fr) if (Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 14) f.buffs.slow = Math.max(f.buffs.slow || 0, 0.3);
    if (ph === 3 && e.pt <= 0) { e.pt = 3.6; for (let k = 0; k < 3; k++) { const t = tgt(); bTele(t.pos.x, t.pos.z, 3.2, 1.6, 0xbfefff, (f) => { hurt(f, dmg * 0.5, e); f.buffs.stun = Math.max(f.buffs.stun || 0, 1.6); fxSprite(center(f), EL_TILE.frost, 0xbfefff, 2.4, 1.6); }); } }
  }
  if (cal === 'blood' && ph === 3 && e.pt <= 0) { e.pt = 2.6; const t = tgt(); const x = t.pos.x, z = t.pos.z; bTele(x, z, 3.6, 1.2, 0xc0182a, (f) => addDot(f, e, dmg * 0.18, 4, 'blood')); G.timers.push({ t: 1.3, fn: () => { if (typeof dvAdd === 'function') dvAdd({ life: 7, cd: 0, tick(dt2, o) { o.cd -= dt2; if (o.cd > 0) return; o.cd = 0.8; runeCircle(x, z, 3.6, 0xc0182a, 0.7); for (const f of bFriends()) if (Math.hypot(f.pos.x - x, f.pos.z - z) < 3.6) hurt(f, dmg * 0.18, e); } }); } }); }
}
{
  const ucb = updateCombat;
  updateCombat = function (dt) {
    ucb(dt);
    if (G.state !== 'combat' || G.cut || G.paused) return;
    let shown = null;
    for (const e of G.enemies) {
      if (e.dead || !e.boss || e.colossal || (e.fam.id !== 'boss' && e.fam.id !== 'dgboss')) continue;
      const r = e.hp / e.maxHp; e.ph = e.ph || 1;
      if (e.fam.id === 'boss') { if (e.ph === 1 && r < 0.66) enterPhase(e, 2); else if (e.ph === 2 && r < 0.33) enterPhase(e, 3); }
      else if (e.ph === 1 && r < 0.5) enterPhase(e, 2);
      try { tickPhase(e, dt); } catch (er) {}
      if (!shown) shown = e;
    }
    if (shown && !colossusOf()) bossBar(shown);
  };
  const h = hurt;
  hurt = function (t, dmg, src, o) {
    if (t && t.shielded) { if (!(t._shT > G.time)) { t._shT = G.time + 0.6; fxText(t, 'SHIELDED', '#ff9a3a'); } dmg *= 0.04; }
    const r = h(t, dmg, src, o);
    if (src && src.leech && t && t.team === 'p' && !src.dead) { const got = typeof r === 'number' && r > 0 ? r : dmg; src.hp = Math.min(src.maxHp, src.hp + got * src.leech); }
    return r;
  };
}
