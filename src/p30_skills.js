// ---------- skill overhaul: buffs and debuffs, heal-over-time, transformations, flight, painted spell effects ----------
Object.assign(SHAPES, {
  curse: { n: list('Hex,Blight,Doom,Wither,Malediction,Brand'), cd: 12, pw: 0.6, d: 'a sigil burned into the ground that weakens and exposes every foe on it' },
  blessing: { n: list('Blessing,Anthem,Benediction,Oath,Vigor,Warhymn'), cd: 18, pw: 1, d: 'a rune of power under the party: more damage, more speed, and slow healing' },
  renew: { n: list('Renewal,Lifebloom,Rejuvenation,Grace,Mercy'), cd: 15, pw: 1, d: 'healing that flows over time, and cleanses burns, poison and slows' },
  drain: { n: list('Siphon,Drain,Soul Tether,Leech Beam,Exsanguinate'), cd: 9, pw: 1.4, d: 'a beam that tears life out of a foe and pours it into you' },
  transform: { n: list('Beast Form,Wyrm Aspect,Shapeshift,Metamorphosis,Aspect of the Hunt,Monstrous Form'), cd: 32, pw: 1, d: 'you become a monster for a while: bigger, harder to kill, and far more dangerous' },
  flight: { n: list('Ascension,Skyward,Take Flight,Updraft,Dread Wings'), cd: 24, pw: 2.2, d: 'you take to the air, fast and hard to hit, then crash down on your foes' },
});
Object.assign(SHAPE_ANIM, { curse: 'cast', blessing: 'cast', renew: 'cast', drain: 'shoot', transform: 'slam', flight: 'cast' });
['curse', 'drain'].forEach((s) => DMG_SHAPES.add(s));
Object.assign(MODS, { weaken: { t: 'weakens the foes it hits' }, expose: { t: 'leaves foes open to more damage' } });
// which archetypes reach for the new shapes
const NEW_W = {
  martial: { transform: 2, blessing: 1 }, tank: { blessing: 2, renew: 1.5, transform: 1 }, ranged: { flight: 2, curse: 1 }, arcane: { curse: 2, drain: 2, flight: 1 },
  divine: { renew: 3, blessing: 2, curse: 1 }, shadow: { drain: 2, curse: 2, transform: 1.5 }, nature: { transform: 3, renew: 2, flight: 1 }, support: { blessing: 3, renew: 2, curse: 1 },
};
function reshapeSkill(sk, cls, shape, rng) {
  const S = SHAPES[shape];
  sk.shape = shape;
  sk.power = S.pw * rng.range(0.95, 1.18) * (sk.slot === 4 ? 1.3 : 1);
  sk.cd = +(S.cd * rng.range(0.9, 1.15) * (sk.mods.includes('swift') ? 0.8 : 1) * (sk.slot === 4 ? 1.2 : 1)).toFixed(1);
  sk.cost = Math.round(10 + sk.cd * 1.4);
  if (!DMG_SHAPES.has(shape)) sk.mods = sk.mods.filter((m) => m === 'swift' || m === 'wide');
  else if (shape === 'curse' && !sk.mods.length) sk.mods = ['weaken'];
  sk.base = sk.name = rng.chance(0.5) ? rng.pick(EL[sk.el].adj) + ' ' + rng.pick(S.n) : rng.pick(S.n) + ' of ' + rng.pick(ABSTRACT);
  return sk;
}
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (slot === 0 || !cls) return sk;
    const r = new RNG(sk.seed + 4421), w = NEW_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.45 : 0.32)) {
      let shape = weighted(r, w);
      if (used && used.shapes && used.shapes.has(shape)) return sk;
      if (used && used.shapes) used.shapes.add(shape);
      reshapeSkill(sk, cls, shape, r);
    }
    return sk;
  };
}
// ----- buffs and debuffs -----
{
  const nb = newBuffs;
  newBuffs = function () { return Object.assign(nb(), { might: 0, haste: 0, weak: 0, expose: 0, regen: 0, regenA: 0, form: 0, fly: 0 }); };
}
const FORM_SHAPE = { fire: 'brute', earth: 'brute', steel: 'brute', frost: 'beast', blood: 'beast', venom: 'serpent', tide: 'serpent', storm: 'avian', radiant: 'avian', shadow: 'beast', void: 'wisp' };
const FORM_NAME = { brute: 'Behemoth', beast: 'Dire Beast', serpent: 'Great Serpent', avian: 'Storm Roc', wisp: 'Void Horror' };
{
  const h0 = hurt;
  hurt = function (t, dmg, src, o) {
    if (src && src.buffs) { if (src.buffs.might > 0) dmg *= 1.25; if (src.buffs.weak > 0) dmg *= 0.7; if (src.buffs.form > 0) dmg *= 1.45; }
    if (t && t.buffs) { if (t.buffs.expose > 0) dmg *= 1.3; if (t.buffs.form > 0) dmg *= 0.65; if (t.buffs.fly > 0) dmg *= 0.6; }
    return h0(t, dmg, src, o);
  };
  const hf = hitFx;
  hitFx = function (src, t, dmg, sk, dx, dz) {
    hf(src, t, dmg, sk, dx, dz);
    if (!sk || t.dead || t.down) return;
    const B = t.buffs, bs = t.boss ? 0.5 : 1;
    if (sk.mods.includes('weaken')) { if (!(B.weak > 0)) fxText(t, 'WEAKENED', '#c8a0ff'); B.weak = Math.max(B.weak, 6 * bs); }
    if (sk.mods.includes('expose')) { if (!(B.expose > 0)) fxText(t, 'EXPOSED', '#ffb060'); B.expose = Math.max(B.expose, 6 * bs); }
  };
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    const B = e.buffs; if (!B || e.dead) return;
    for (const k of ['might', 'haste', 'weak', 'expose']) if (B[k] > 0) B[k] = Math.max(0, B[k] - dt);
    if (B.regen > 0) { B.regen -= dt; B.regenT = (B.regenT || 0) - dt; const a = B.regenA * dt; if (!e.down) e.hp = Math.min(e.maxHp, e.hp + a); if (B.regenT <= 0 && a > 0) { B.regenT = 1; fxText(e, '+' + Math.round(B.regenA), '#7ff0a0'); } }
    if (B.haste > 0 && !e._hasted) { e._hasted = true; e.spd *= 1.3; } else if (!(B.haste > 0) && e._hasted) { e._hasted = false; e.spd /= 1.3; }
    if (B.form > 0) { B.form -= dt; if (B.form <= 0) endForm(e); }
    if (B.fly > 0) { B.fly -= dt; if (B.fly <= 0) endFlight(e); }
    e.flyH = lerp(e.flyH || 0, B.fly > 0 ? (e.flyCap || 4.2) : 0, Math.min(1, dt * 4));
  };
}
// ----- transformation -----
function formModel(c) {
  const el = c.formEl || 'blood', shape = FORM_SHAPE[el] || 'beast', S = MSTAT[shape];
  const fam = { id: 'form', name: FORM_NAME[shape], shape, el, col: shade(EL[el].c, 0.45), acc: EL[el].c, hp: S.hp, dmg: S.dmg, spd: S.spd, sc: S.sc * 1.25, seed: hashStr(c.name || 'x') % 100000 + 11 };
  return buildMonster(fam, 1.15, new RNG(fam.seed));
}
function startForm(c, sk) {
  const B = c.buffs, dur = 13 + (sk.tier - 1) * 3;
  c.formEl = sk.el;
  B.form = dur; B.shield = Math.max(B.shield, c.maxHp * 0.25);
  fxSprite(center(c), 12, elHex(sk.el), 9, 0.6); fxRing(c.pos, 5, elHex(sk.el), 0.6); sfx('boom'); G.shake = Math.max(G.shake, 0.3);
  if (c === G.P) {
    banner('You become the ' + (typeof formNameOf === 'function' ? formNameOf(sk.el) : FORM_NAME[FORM_SHAPE[sk.el] || 'beast']), 'Your blows land harder and you shrug off wounds — ' + Math.round(dur) + ' seconds', 2600);
    try { document.body.classList.add('beastform'); } catch (e) {}
    return;
  }
  if (c.m && !c._form) {
    const fm = formModel(c);
    c._form = { m: c.m, mesh: c.mesh, h: c.h, r: c.r };
    G.combatGroup.remove(c.mesh);
    c.m = fm; c.mesh = fm.g; c.h = Math.max(c.h, fm.h || c.h); c.r = c.r * 1.3;
    G.combatGroup.add(c.mesh);
    fxText(c, (typeof formNameOf === 'function' ? formNameOf(sk.el) : FORM_NAME[FORM_SHAPE[sk.el] || 'beast']).toUpperCase(), '#ffb060', true);
  }
}
function endForm(c) {
  if (c === G.P) { try { document.body.classList.remove('beastform'); } catch (e) {} if (G.state === 'combat') toast('You return to your own shape.'); return; }
  const f = c._form; if (!f) return;
  G.combatGroup.remove(c.mesh);
  c.m = f.m; c.mesh = f.mesh; c.h = f.h; c.r = f.r; c._form = null;
  if (G.inArena) G.combatGroup.add(c.mesh);
  fxBurst(center(c), 0xffffff, 10, 5);
}
// ----- flight -----
function startFlight(c, sk) {
  c.buffs.fly = 8 + (sk.tier - 1) * 2; c.buffs.haste = Math.max(c.buffs.haste, c.buffs.fly);
  c.flySk = sk;
  fxRing(c.pos, 4, elHex(sk.el), 0.5); fxBurst(center(c), elHex(sk.el), 16, 7); sfx('cast');
  if (c === G.P) banner('You take to the air', 'Harder to hit and faster — you will crash down when it ends', 2200);
  else if (c.mesh && !c.wings) {
    const sp = fxSpriteObj(15, elHex(sk.el)); if (sp) { sp.scale.set(3.4, 2.2, 1); sp.position.set(0, (c.h || 2.2) * 0.72, 0.25); c.mesh.add(sp); c.wings = sp; }
  }
}
function endFlight(c) {
  const sk = c.flySk; c.flySk = null;
  if (c.wings) { if (c.wings.parent) c.wings.parent.remove(c.wings); c.wings.material.dispose(); c.wings = null; }
  if (!sk || c.dead || c.down || !G.inArena) return;
  // the dive: everything near the landing point is hammered
  const col = elHex(sk.el), r = 6 * (sk.mods.includes('wide') ? 1.3 : 1);
  G.timers.push({ t: 0.35, fn: () => {
    if (c.dead || c.down) return;
    fxRing(c.pos, r, col, 0.5); fxSprite({ x: c.pos.x, y: c.pos.y + 1, z: c.pos.z }, 12, col, 8, 0.5); sfx('boom');
    if (c === G.P) G.shake = Math.max(G.shake, 0.4);
    for (const t of foesOf(c)) { if (!alive(t)) continue; const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d < r + t.r) { dealHit(c, t, sk.power, sk, dx / (d || 1), dz / (d || 1)); knock(t, dx / (d || 1), dz / (d || 1), t.boss ? 3 : 9); } }
  } });
}
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt);
    const P = G.P; if (!P || !P.buffs) return;
    P.flyH = lerp(P.flyH || 0, P.buffs.fly > 0 ? (P.flyCap || 4.2) : 0, Math.min(1, dt * 3));
    if (P.flyH > 0.01) G.camera.position.y += P.flyH;
  };
  const se = syncEnt;
  syncEnt = function (e, dt) { se(e, dt); if (e.flyH > 0.01) e.mesh.position.y += e.flyH + Math.sin(G.time * 3 + e.id) * 0.2; };
}
// ----- casting the new shapes -----
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    const fh = c.flyH || 0;
    if (fh) c.pos.y += fh;
    let r;
    try { r = SHAPES[sk.shape] && NEW_CAST[sk.shape] ? NEW_CAST[sk.shape](c, sk, dir, aim) : cs(c, sk, dir, aim); } finally { if (fh) c.pos.y -= fh; }
    return r;
  };
}
const NEW_CAST = {
  curse(c, sk, dir, aim) {
    const p = c.pos, [fx, fz] = fwdOf(c.yaw), wide = sk.mods.includes('wide') ? 1.3 : 1, col = elHex(sk.el);
    const ax = aim ? aim.x : p.x + fx * 9, az = aim ? aim.z : p.z + fz * 9, rad = 6 * wide, dur = 7 + (sk.tier - 1) * 1.5;
    runeCircle(ax, az, rad, col, 1.4);
    for (const t of foesOf(c)) {
      if (!alive(t)) continue;
      const dx = t.pos.x - ax, dz = t.pos.z - az, d = Math.hypot(dx, dz);
      if (d < rad + t.r) { const bs = t.boss ? 0.5 : 1; t.buffs.weak = Math.max(t.buffs.weak, dur * bs); t.buffs.expose = Math.max(t.buffs.expose, dur * bs); fxText(t, 'CURSED', '#c8a0ff'); dealHit(c, t, sk.power, sk, dx / (d || 1), dz / (d || 1)); fxSprite(center(t), 9, col, 2.4, 0.7); }
    }
    sfx('cast'); return true;
  },
  blessing(c, sk) {
    const col = elHex(sk.el), wide = sk.mods.includes('wide') ? 1.3 : 1, dur = 10 + (sk.tier - 1) * 2;
    runeCircle(c.pos.x, c.pos.z, 7 * wide, col, 1.2);
    for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) < 15 * wide) {
      const B = f.buffs; B.might = Math.max(B.might, dur); B.haste = Math.max(B.haste, dur); B.regen = Math.max(B.regen, dur); B.regenA = Math.max(B.regenA || 0, f.maxHp * 0.012 * (1 + (sk.tier - 1) * 0.2));
      fxSprite(center(f), 6, col, 2.6, 0.8); fxText(f, 'BLESSED', '#ffe08a');
    }
    sfx('level'); return true;
  },
  renew(c, sk) {
    const wide = sk.mods.includes('wide') ? 1.3 : 1, dur = 8, per = (c.atk * sk.power * 0.32 + c.maxHp * 0.025) * (1 + (sk.tier - 1) * 0.2);
    runeCircle(c.pos.x, c.pos.z, 6 * wide, 0x7ff0a0, 1.0);
    for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) < 15 * wide) {
      const B = f.buffs; B.regen = Math.max(B.regen, dur); B.regenA = Math.max(B.regenA || 0, per);
      B.dots = []; B.slow = 0; B.weak = 0; heal(f, per);
    }
    sfx('cast'); return true;
  },
  drain(c, sk, dir, aim) {
    let best = null, bd = 18;
    for (const t of foesOf(c)) { if (!alive(t)) continue; const d = Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z); const [fx, fz] = fwdOf(c.yaw); const dot = ((t.pos.x - c.pos.x) * fx + (t.pos.z - c.pos.z) * fz) / (d || 1); if (d < bd && (dot > 0.5 || c !== G.P)) { bd = d; best = t; } }
    if (!best) { if (c === G.P) toast('Nothing in reach to drain.'); return true; }
    const col = elHex(sk.el), ticks = 5;
    for (let i = 0; i < ticks; i++) G.timers.push({ t: i * 0.22, fn: () => {
      if (c.dead || c.down || !alive(best)) return;
      fxBeam(center(best), center(c), col); fxSprite(center(best), 8, col, 1.6, 0.35);
      const a = dealHit(c, best, sk.power / ticks * 1.6, sk, 0, 0); heal(c, a * 0.6);
    } });
    sfx('cast'); return true;
  },
  transform(c, sk) { startForm(c, sk); return true; },
  flight(c, sk) { startFlight(c, sk); return true; },
};
// ----- AI knows when to use them -----
{
  const ai0 = allyAI;
  allyAI = function (a, dt) {
    // let the ally consider the new shapes before its normal routine
    const ai = a.ai;
    if (ai && ai.scd <= dt && a.kit && G.enemies.some((e) => alive(e))) {
      for (let i = 0; i < a.kit.length; i++) { const sk = a.kit[i]; if (!sk || a.cds[i] > 0 || !NEW_CAST[sk.shape]) continue; if (useNewSkill(a, sk, i)) { ai.scd = 1.4; return; } }
    }
    ai0(a, dt);
  };
}
function useNewSkill(a, sk, i) {
  const t = pickTarget(a); if (!t) return false;
  const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z), friends = friendsOf(a).filter(alive);
  let ok = false;
  if (sk.shape === 'renew') ok = friends.some((f) => f.hp < f.maxHp * 0.7 || f.buffs.dots.length);
  else if (sk.shape === 'blessing') ok = d < 18 && !(a.buffs.might > 0);
  else if (sk.shape === 'curse') ok = d < 18;
  else if (sk.shape === 'drain') ok = d < 16;
  else if (sk.shape === 'transform') ok = d < 14 && !(a.buffs.form > 0);
  else if (sk.shape === 'flight') ok = d < 16 && !(a.buffs.fly > 0);
  if (!ok) return false;
  a.cds[i] = sk.cd; faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1);
  quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast');
  castSkill(a, sk, dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t), { x: t.pos.x, z: t.pos.z });
  return true;
}
// enemy heroes (coliseum rivals, dark heroes, elite soldiers) cast from their own kits
function tickFoeSkills(dt) {
  for (const e of G.enemies) {
    if (!e.kit || e.dead || e.buffs.stun > 0 || (e.ai && e.ai.st === 'spawn')) continue;
    e.scd = (e.scd === undefined ? 1.5 + Math.random() * 2 : e.scd) - dt;
    for (let i = 0; i < e.cds.length; i++) e.cds[i] = Math.max(0, e.cds[i] - dt);
    if (e.scd > 0) continue;
    e.scd = 2.2 + Math.random() * 2;
    const t = pickTarget(e); if (!t) continue;
    const d = Math.hypot(t.pos.x - e.pos.x, t.pos.z - e.pos.z), hurtF = G.enemies.some((f) => alive(f) && f.hp < f.maxHp * 0.6);
    for (let i = 0; i < e.kit.length; i++) {
      const sk = e.kit[i]; if (!sk || e.cds[i] > 0) continue;
      const sh = sk.shape;
      let ok = sh === 'heal' || sh === 'renew' ? hurtF : sh === 'ward' || sh === 'frenzy' || sh === 'blessing' ? d < 16 : sh === 'summon' ? G.enemies.filter((x) => x.kind === 'minion' && !x.dead).length < 3 && false : sh === 'transform' ? d < 14 && !(e.buffs.form > 0) : sh === 'flight' ? d < 16 && !(e.buffs.fly > 0) : ['strike', 'lunge', 'whirl', 'slam', 'nova', 'blink', 'quake'].includes(sh) ? d < (sh === 'lunge' ? 8 : sh === 'blink' ? 11 : 4.8) : sh === 'wall' || sh === 'hazard' ? false : d < 20;
      if (!ok) continue;
      e.cds[i] = sk.cd * 1.4;
      faceTo(e, t.pos.x - e.pos.x, t.pos.z - e.pos.z, 1);
      quickSwing(e.m, SHAPE_ANIM[sh] || 'cast');
      castSkill(e, sk, dir3({ x: e.pos.x, y: e.pos.y + e.h * 0.7, z: e.pos.z }, t), { x: t.pos.x, z: t.pos.z });
      break;
    }
  }
}
{
  const mf = makeFoeHero;
  makeFoeHero = function (ch, level, o) {
    const e = mf(ch, level, o);
    const casts = (G.encPack && G.encPack.enc === 'colo') || ch.dark || (o && o.elite);
    if (casts) { if (!ch.kit) ch.kit = genKit(WORLD_SEED + '|fk|' + ch.name, ch.race, ch.cls); e.kit = kitAtLevel(ch.kit, Math.max(level, 6)).filter(Boolean).filter((s) => s.shape !== 'summon'); e.cds = e.kit.map(() => 0); }
    return e;
  };
}
// ----- painted spell effects -----
let FXT = null, FX_INVIS = null;
const EL_TILE = { fire: 0, frost: 2, storm: 3, earth: 4, shadow: 5, radiant: 6, venom: 7, blood: 8, void: 9, tide: 10, steel: 11 };
function fxTex(i) {
  if (FXT === null) {
    FXT = [];
    try {
      if (!ASSET.fx || typeof Image === 'undefined' || typeof THREE.Texture !== 'function') return null;
      const img = new Image();
      for (let k = 0; k < 16; k++) { const t = new THREE.Texture(img); t.repeat.set(0.25, 0.25); t.offset.set((k % 4) * 0.25, 0.75 - Math.floor(k / 4) * 0.25); FXT.push(t); }
      img.onload = () => { for (const t of FXT) t.needsUpdate = true; };
      img.src = ASSET.fx;
    } catch (e) { FXT = []; }
  }
  return FXT[i] || null;
}
function fxSpriteObj(i, color) {
  const t = fxTex(i); if (!t || typeof THREE.Sprite !== 'function') return null;
  const o = { map: t, transparent: true, depthWrite: false, fog: false };
  if (THREE.AdditiveBlending !== undefined) o.blending = THREE.AdditiveBlending;
  const mt = new THREE.SpriteMaterial(o);
  if (color !== undefined && mt.color && mt.color.setHex && i >= 12) mt.color.setHex(color);
  return new THREE.Sprite(mt);
}
// a flash that grows and fades
function fxSprite(pos, i, color, size, life) {
  const s = fxSpriteObj(i, color); if (!s) return;
  s.position.set(pos.x, pos.y, pos.z); s.scale.set(size * 0.5, size * 0.5, 1);
  G.fxGroup.add(s); (G.fx2 = G.fx2 || []).push({ s, t: 0, life: life || 0.5, size });
}
function runeCircle(x, z, r, color, life) {
  const t = fxTex(14); if (!t || typeof THREE.PlaneGeometry !== 'function') { fxRing({ x, y: groundY(x, z), z }, r, color, life); return; }
  const o = { map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide };
  if (THREE.AdditiveBlending !== undefined) o.blending = THREE.AdditiveBlending;
  const mt = new THREE.MeshBasicMaterial(o); if (mt.color && mt.color.setHex) mt.color.setHex(color);
  const m = new THREE.Mesh(runeCircle.geo || (runeCircle.geo = new THREE.PlaneGeometry(2, 2)), mt);
  m.rotation.x = -Math.PI / 2; m.position.set(x, groundY(x, z) + 0.15, z); m.scale.set(r, r, r);
  G.fxGroup.add(m); (G.fx2 = G.fx2 || []).push({ m, t: 0, life, rune: true });
}
function projTile(p) {
  if (p.el === 'fire') return p.sk && (/skull|doom|ruin|mourning|hunger/i.test(p.sk.name) || p.sk.seed % 3 === 0) ? 1 : 0;
  return EL_TILE[p.el] !== undefined ? EL_TILE[p.el] : 11;
}
{
  const sh = shoot;
  shoot = function (c, origin, dir, o) {
    sh(c, origin, dir, o);
    const p = G.proj[G.proj.length - 1]; if (!p || !p.m) return;
    const tile = projTile(p), spr = fxSpriteObj(tile);
    if (!spr) return;
    FX_INVIS = FX_INVIS || new THREE.MeshBasicMaterial({ visible: false });
    p.m.material = FX_INVIS;
    const s = o.size || 0.3, k = (o.aoe ? 7 : 4.6) * (tile === 1 ? 1.25 : 1);
    spr.scale.set(k, k, 1); spr.position.set(0, 0, 0);
    // the projectile mesh is scaled by its size; undo that for the sprite
    spr.scale.x /= s; spr.scale.y /= s;
    p.m.add(spr); p.spr = spr;
  };
  const ex = explode;
  explode = function (p, x, y, z) { ex(p, x, y, z); fxSprite({ x, y: y + 0.4, z }, 12, elHex(p.el), (p.aoe || 3) * 2.4, 0.45); };
  const hl = heal;
  heal = function (e, amt) {
    const before = e.hp; hl(e, amt);
    if (G.inArena && e.hp - before > e.maxHp * 0.06 && (!e.healFxT || e.healFxT < G.time)) { e.healFxT = G.time + 0.6; fxSprite({ x: e.pos.x, y: e.pos.y + (e.h || 2) * 0.6, z: e.pos.z }, 13, 0x7ff0a0, 1.6, 0.8); }
  };
}
const _pv = { a: null, b: null };
function tickFx2(dt) {
  if (G.proj.length && typeof THREE.Vector3 === 'function' && G.camera) {
    _pv.a = _pv.a || new THREE.Vector3(); _pv.b = _pv.b || new THREE.Vector3();
    for (const p of G.proj) {
      if (!p.spr || !p.spr.material || !_pv.a.project) continue;
      _pv.a.set(p.x, p.y, p.z).project(G.camera); _pv.b.set(p.x + p.vx * 0.05, p.y + p.vy * 0.05, p.z + p.vz * 0.05).project(G.camera);
      const ang = Math.atan2((_pv.b.y - _pv.a.y) * innerHeight, (_pv.b.x - _pv.a.x) * innerWidth);
      p.spr.material.rotation = ang + Math.PI; // the painted flame trails toward +x
    }
  }
  const L = G.fx2; if (!L || !L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i]; f.t += dt; const k = f.t / f.life;
    if (f.rune) { f.m.rotation.z += dt * 0.8; f.m.material.opacity = k < 0.2 ? k * 5 : Math.max(0, 1 - (k - 0.2) / 0.8); }
    else { const s = f.size * (0.5 + 0.7 * k); f.s.scale.set(s, s, 1); f.s.material.opacity = Math.max(0, 1 - k); }
    if (k >= 1) { const o = f.rune ? f.m : f.s; G.fxGroup.remove(o); o.material.dispose(); L.splice(i, 1); }
  }
}
function clearFx2() {
  for (const f of G.fx2 || []) { const o = f.rune ? f.m : f.s; G.fxGroup.remove(o); o.material.dispose(); }
  G.fx2 = [];
  for (const p of G.proj || []) if (p.spr) p.spr.material.dispose();
  const P = G.P; if (P) { P.flyH = 0; try { document.body.classList.remove('beastform'); } catch (e) {} }
}
{
  const uc = updateCombat;
  updateCombat = function (dt) { uc(dt); tickFoeSkills(dt); tickFx2(dt); if (G.P.buffs.haste > 0) G.P.atkCd = Math.max(0, G.P.atkCd - dt * 0.3); };
  const la = leaveArena;
  leaveArena = function () { clearFx2(); la(); };
}
{
  const up = updatePlayer;
  updatePlayer = function (dt) { up(dt); const P = G.P; if (G.inArena && P && P.buffs && P.buffs.might !== undefined) tickPlayerBuffs(P, dt); };
}
function tickPlayerBuffs(P, dt) {
  const B = P.buffs;
  // buff icons in the HUD
  G.buffHudT = (G.buffHudT || 0) - dt;
  if (G.buffHudT <= 0) {
    G.buffHudT = 0.25;
    const tags = [];
    if (B.might > 0) tags.push(['MIGHT', '#ffb060', B.might]); if (B.haste > 0) tags.push(['HASTE', '#8ae0ff', B.haste]); if (B.regen > 0) tags.push(['REGEN', '#7ff0a0', B.regen]);
    if (B.form > 0) tags.push(['FORM', '#ff7a5a', B.form]); if (B.fly > 0) tags.push(['FLIGHT', '#d0e8ff', B.fly]); if (B.shield > 0) tags.push(['SHIELD', '#ffe08a', 0]);
    if (B.weak > 0) tags.push(['WEAK', '#c8a0ff', B.weak]); if (B.expose > 0) tags.push(['EXPOSED', '#ff8a8a', B.expose]); if (B.slow > 0) tags.push(['SLOWED', '#8aa0ff', B.slow]); if (B.dots.length) tags.push(['BURNING', '#ff6a3a', 0]);
    let el = null; try { el = $('bufbar'); if (!el && document.body) { el = document.createElement('div'); el.id = 'bufbar'; document.body.appendChild(el); } } catch (e) { el = null; }
    if (el && el.innerHTML !== undefined) el.innerHTML = tags.map((t) => '<span style="border-color:' + t[1] + ';color:' + t[1] + '">' + t[0] + (t[2] ? ' ' + Math.ceil(t[2]) : '') + '</span>').join('');
  }
}
