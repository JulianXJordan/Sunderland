// ---------- p106: the first design-backlog tranche — Tenacity, cleanses, eleven new ailments, eleven modifiers,
// eight reactions, five three-element chains, and seven new skill behaviours ----------

// ===== new ailments =====
Object.assign(STAT, {
  tenacity: { n: 'TENACIOUS', c: '#e8d8a0', d: 'hard control lasts half as long' },
  rot: { n: 'ROTTING', c: '#8a9a3a', max: 6, d: 'each stack cuts max health 3%; at 6 the rot blights onto a neighbour' },
  hush: { n: 'HUSHED', c: '#b0b8d0', d: 'cannot use skills or abilities' },
  brittle: { n: 'BRITTLE', c: '#d8f0ff', d: 'the next critical hit deals 2.5×' },
  weighted: { n: 'WEIGHTED', c: '#7a68b0', max: 4, d: 'slowed; at 4 stacks, rooted' },
  bloodmark: { n: 'BLOODMARKED', c: '#e0304a', d: 'every hit on it heals the attacker 6%' },
  seed: { n: 'EMBER SEED', c: '#ff7a2a', d: 'explodes when the fuse runs out' },
  plague: { n: 'PLAGUED', c: '#9ab060', d: 'sickens; on death the plague jumps to two neighbours' },
  calcify: { n: 'CALCIFYING', c: '#d8d0b8', max: 4, d: 'at 4 stacks, petrified' },
  petrify: { n: 'PETRIFIED', c: '#c8c0a8', d: 'cannot act; takes half damage; can be crumbled' },
  dread: { n: 'DREAD', c: '#6a4a9a', max: 5, d: 'at 5 stacks, terrified' },
  resonate: { n: 'RESONATING', c: '#f2e6b8', max: 5, d: 'at 5 stacks it rings out, hurting everything nearby' },
  thorns: { n: 'THORN COVENANT', c: '#7aa040', d: 'attackers take 25% of their hit back and bleed' },
  phyl: { n: 'PHYLACTERY', c: '#a0f0ff', d: 'a killing blow leaves you alive instead' },
  martyr: { n: "MARTYR'S LINK", c: '#ffe8a0', d: 'takes half the wounds of nearby allies; heals the party when it ends' },
});
const HARD = ['frozen', 'root', 'fear', 'confuse', 'petrify', 'hush'];

// stacking thresholds, tenacity and fuses
{
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) {
    if (t && HARD.includes(k) && stHas(t, 'tenacity')) dur *= 0.5;
    if (k === 'seed' && t) { const s0 = stHas(t, 'seed'); if (s0) { s0.amp = Math.min(2, (s0.amp || 1) + 0.2); s0.t = dur; return s0; } }
    const s = sa(t, k, dur, src, n); if (!s) return s;
    if (k === 'seed') s.amp = s.amp || 1;
    if (k === 'weighted') { t.buffs.slow = Math.max(t.buffs.slow || 0, 1.2); if (s.n >= 4) { s.t = 0; s.n = 0; stAdd(t, 'root', 2, src); } }
    if (k === 'calcify' && s.n >= 4) { s.t = 0; s.n = 0; stAdd(t, 'petrify', 2.5, src); }
    if (k === 'petrify') t.buffs.stun = Math.max(t.buffs.stun || 0, s.t);
    if (k === 'dread' && s.n >= 5) { s.t = 0; s.n = 0; stAdd(t, 'fear', 3, src); }
    if (k === 'resonate' && s.n >= 5) {
      s.t = 0; s.n = 0;
      try { fxRing(t.pos, 3, hexInt(EL.sonic.c), 0.5); fxText(t, 'RING', '#f2e6b8', true); sfx('boom'); } catch (e) {}
      if (src) for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 3 + f.r) { hurt(f, (src.atk || 10) * 0.5, src, { reaction: true }); f.buffs.stun = Math.max(f.buffs.stun || 0, f.boss ? 0.15 : 0.4); }
    }
    if (k === 'rot' && s.n >= 6 && src) {
      s.t = 0; s.n = 0; let best = null, bd = 6;
      for (const f of G.enemies.concat([G.P], G.allies)) if (f !== t && alive(f) && f.team === t.team) { const d = Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z); if (d < bd) { bd = d; best = f; } }
      try { fxText(t, 'BLIGHT', '#8a9a3a', true); } catch (e) {}
      if (best) stAdd(best, 'rot', 8, src, 2);
    }
    return s;
  };
}
{
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    const B = e.buffs, pst = B ? B.stun || 0 : 0, hadHard = B && B.st && HARD.some((k) => stHas(e, k)), wasFz = stHas(e, 'frozen');
    ub(e, dt);
    if (!B) return;
    // stun applied straight onto the buffs (reactions) also respects tenacity
    if (stHas(e, 'tenacity') && B.stun > pst + 0.05) B.stun = pst + (B.stun - pst) * 0.5;
    const hardNow = (B.stun || 0) > 0 || (B.st && HARD.some((k) => stHas(e, k)));
    if (e._wasHard && !hardNow && !e.dead) { const S = stOf(e); S.tenacity = { t: e.boss ? 6 : 3, n: 1, src: null }; }
    e._wasHard = hardNow; void hadHard;
    const S = B.st; if (!S) return;
    // rot shrinks max health while it lasts
    const rt = stHas(e, 'rot'), want = rt ? 1 - 0.03 * rt.n : 1;
    if (e._rotK === undefined) e._rotK = 1;
    if (Math.abs(want - e._rotK) > 1e-4 && e.maxHp) { const base = e.maxHp / e._rotK; e.maxHp = base * want; e.hp = Math.min(e.hp, e.maxHp); e._rotK = want; }
    // plague ticks; ember seeds burst
    e._p6T = (e._p6T || 0) + dt;
    if (e._p6T >= 0.5) { e._p6T = 0; const pl = stHas(e, 'plague'); if (pl && pl.src && !e.dead && !e.down) { const d = (pl.src.atk || 10) * 0.02 * 2; e.hp -= d; if (e.hp <= 0) kill(e, pl.src); } }
    const sd = S.seed; if (sd && sd.t <= 0 && sd.amp) { const amp = sd.amp; sd.amp = 0; if (sd.src && !e.dead) { try { fxRing(e.pos, 3, 0xff7a2a, 0.5); fxBurst(center(e), 0xff7a2a, 18, 8); sfx('boom'); } catch (er) {} for (const f of foesOf(sd.src)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 3 + f.r) hurt(f, (sd.src.atk || 10) * 1.2 * amp, sd.src, { reaction: true }); } }
    // frozen thaws into brittle
    if (wasFz && !stHas(e, 'frozen') && !e.dead) stAdd(e, 'brittle', 3, wasFz.src);
    // dread spreads from the terrified
    if (stHas(e, 'fear') && e.team === 'e') { e._drT = (e._drT || 0) - dt; if (e._drT <= 0) { e._drT = 1; for (const f of G.enemies) if (f !== e && alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 5) stAdd(f, 'dread', 6, stHas(e, 'fear').src); } }
    // martyr's link pays out
    const mt = S.martyr; if (mt && mt.t <= 0 && mt.store) { const amt = mt.store * 0.6; mt.store = 0; for (const f of friendsOf(e)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 14) heal(f, amt / 2); try { fxRing(e.pos, 6, 0xffe8a0, 0.6); } catch (er) {} }
  };
}
// hushed heroes cannot cast; hushed foes cannot use their ability
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (c && stHas(c, 'hush')) { if (c === G.P) try { toast('You are hushed!'); } catch (e) {} return false; }
    const r = cs(c, sk, dir, aim);
    // a mending also cleanses one ailment from everyone it reaches
    if (r !== false && sk && sk.shape === 'heal') for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) < 16) xpCleanse(f, 1);
    return r;
  };
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    if (stHas(e, 'hush') && e.ai) e.ai.cd = Math.max(e.ai.cd || 0, 0.3);
    if (stHas(e, 'petrify')) { e.buffs.stun = Math.max(e.buffs.stun || 0, 0.1); }
    return ea(e, dt);
  };
}
const CLEANSABLE = ['poison', 'bleed', 'chill', 'root', 'blind', 'fear', 'confuse', 'mark', 'corrode', 'rot', 'hush', 'weighted', 'bloodmark', 'plague', 'calcify', 'dread', 'doom', 'haunt', 'wet', 'scorch', 'shock'];
function xpCleanse(f, n) {
  const S = f.buffs && f.buffs.st; if (!S) return 0; let c = 0;
  for (const k of CLEANSABLE) { if (c >= n) break; if (stHas(f, k)) { S[k].t = 0; S[k].n = 0; c++; } }
  if (c) try { fxText(f, 'CLEANSED', '#a0ffe0'); } catch (e) {}
  return c;
}
// damage: brittle crits, petrified halves, bloodmark heals, thorns bite, phylactery saves, martyr shares
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (!t || !t.buffs || t.dead || t.down) return hu.apply(this, arguments);
    o = o || {};
    if (stHas(t, 'petrify')) dmg *= 0.5;
    if (o.crit && stHas(t, 'brittle')) { dmg *= 1.6; stClear(t, 'brittle'); try { fxText(t, 'BRITTLE BREAK', '#d8f0ff', true); fxBurst(center(t), 0xd8f0ff, 14, 7); } catch (e) {} }
    // martyr: an ally's wound is half borne by the linked hero
    if (!o.reaction && !o._martyr && t.team === 'p') {
      for (const m of [G.P].concat(G.allies)) { if (m === t || !alive(m)) continue; const ml = stHas(m, 'martyr'); if (!ml || Math.hypot(m.pos.x - t.pos.x, m.pos.z - t.pos.z) > 12) continue; if (m.hp < m.maxHp * 0.2) { ml.t = 0; continue; } const half = dmg * 0.5; dmg -= half; ml.store = (ml.store || 0) + half; hu.call(this, m, half, src, { reaction: true, _martyr: true }); break; }
    }
    // a phylactery refuses a killing blow
    const ph = stHas(t, 'phyl');
    if (ph && dmg >= t.hp) { const keep = ph.keep || t.maxHp * 0.2; stClear(t, 'phyl'); t.hp = Math.max(t.hp, keep + dmg * 0.0); dmg = Math.min(dmg, t.hp - 1); try { fxText(t, 'DEATHLESS', '#a0f0ff', true); fxRing(t.pos, 3, 0xa0f0ff, 0.7); } catch (e) {} }
    const a = hu.call(this, t, dmg, src, o), amt = typeof a === 'number' ? a : dmg;
    if (ph && !stHas(t, 'phyl') && !t.dead) t.hp = Math.max(t.hp, ph.keep || t.maxHp * 0.2);
    if (src && !o.reaction && amt > 0) {
      if (stHas(t, 'bloodmark') && alive(src)) try { heal(src, amt * 0.06); } catch (e) {}
      if (stHas(t, 'thorns') && alive(src) && src !== t && Math.hypot(src.pos.x - t.pos.x, src.pos.z - t.pos.z) < 4 + (src.r || 0)) { hu.call(this, src, amt * 0.25, t, { reaction: true }); stAdd(src, 'bleed', 4, t); }
    }
    return a;
  };
}
// plague jumps; corpses are remembered
{
  const kl = kill;
  kill = function (e, src) {
    const pl = e && stHas(e, 'plague'), wasAlive = e && !e.dead && !e.down;
    kl(e, src);
    if (!wasAlive || !e.dead) return;
    if (e.team === 'e') { const C = G._corpses || (G._corpses = []); C.push({ x: e.pos.x, z: e.pos.z, maxHp: e.maxHp, t: (G.time || 0) + 8 }); if (C.length > 20) C.shift(); }
    const killEl = src && src._lastEl;
    if (pl && pl.src && killEl !== 'radiant' && killEl !== 'spirit') {
      let n = 0; for (const f of G.enemies) if (f !== e && alive(f) && n < 2 && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 6) { n++; stAdd(f, 'plague', 8, pl.src); }
      if (n) try { fxText(e, 'PLAGUE SPREADS', '#9ab060'); } catch (er) {}
    }
  };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) { if (src) src._lastEl = sk ? sk.el : src.weaponEl || null; return dh(src, tgt, mult, sk, dx, dz); };
}

// ===== new modifiers =====
Object.assign(MODS, {
  rot: { t: 'rots the flesh' },
  hush: { t: 'can hush foes into silence' },
  weigh: { t: 'weighs foes down' },
  thirst: { t: 'bloodmarks foes so every hit heals' },
  seed: { t: 'plants ember seeds that explode' },
  plague: { t: 'spreads a plague' },
  bare: { t: 'bares the soul' },
  dread: { t: 'fills foes with dread' },
});
{
  const hf = hitFx;
  hitFx = function (src, t, dmg, sk, dx, dz) {
    hf(src, t, dmg, sk, dx, dz);
    if (!t || t.dead || t.down || !t.buffs || !src || !sk) return;
    const m = sk.mods || [], R = Math.random();
    if (m.includes('rot')) stAdd(t, 'rot', 8, src, 2);
    if (m.includes('hush') && R < 0.3) stAdd(t, 'hush', 2.5, src);
    if (m.includes('weigh')) stAdd(t, 'weighted', 5, src, 2);
    if (m.includes('thirst')) stAdd(t, 'bloodmark', 6, src);
    if (m.includes('seed')) stAdd(t, 'seed', 3, src);
    if (m.includes('plague')) stAdd(t, 'plague', 8, src);
    if (m.includes('dread')) stAdd(t, 'dread', 6, src, 2);
    if (sk.el === 'sonic') stAdd(t, 'resonate', 5, src);
  };
}

// ===== reactions and three-element chains =====
const chainArc = (src, t, d, n, pct, each) => { let from = t, hit = new Set([t]); for (let i = 0; i < n; i++) { let nx = null, bd = 8; for (const f of foesOf(src)) if (alive(f) && !hit.has(f)) { const dd = Math.hypot(f.pos.x - from.pos.x, f.pos.z - from.pos.z); if (dd < bd) { bd = dd; nx = f; } } if (!nx) break; hit.add(nx); try { fxBeam(center(from), center(nx), 0xc0b0ff); } catch (e) {} hurt(nx, d * pct, src, { reaction: true }); if (each) each(nx); from = nx; } };
const near = (src, t, r) => foesOf(src).filter((f) => alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < r + (f.r || 0));
REACT.unshift(
  // chains first, so they win over their two-element halves
  [['wet', 'scorch'], ['storm'], 'TEMPEST CRUCIBLE', '#ffe0a0', (src, t, d) => { stClear(t, 'wet'); stClear(t, 'scorch'); chainArc(src, t, d, 6, 0.8, (f) => { stAdd(f, 'blind', 2, src); stAdd(f, 'scorch', 4, src); }); return d; }],
  [['chill', 'wet'], ['gravity'], 'GLACIAL TOMB', '#c0f0ff', (src, t, d) => { stClear(t, 'wet'); for (const f of near(src, t, 6)) { stAdd(f, 'frozen', f.boss ? 1 : 3, src); f.buffs.stun = Math.max(f.buffs.stun || 0, f.boss ? 1 : 3); } try { fxRing(t.pos, 6, 0xc0f0ff, 0.8); } catch (e) {} return d; }],
  [['doom', 'dusk'], ['radiant'], 'BLACK SUN', '#2a1a3a', (src, t, d) => { const dm = stHas(t, 'doom'); const b = dm ? (dm.store || 0) * 0.6 : 0; stClear(t, 'doom'); stClear(t, 'dusk'); stAdd(t, 'fear', 2.5, src); return d * 1.4 + b; }],
  [['haunt', 'poison'], ['fire'], 'PYRE OF SOULS', '#9affc0', (src, t, d) => { for (const f of near(src, t, 4.5)) { stAdd(f, 'poison', 6, src, 2); stAdd(f, 'haunt', 6, src, 2); } return d * 0.6; }],
  [['wet', 'corrode'], ['storm'], 'RUST LIGHTNING', '#c8f03a', (src, t, d) => { stClear(t, 'wet'); const c = stHas(t, 'corrode'); const k = c ? c.n : 0; chainArc(src, t, d, 3, 0.6, (f) => stAdd(f, 'corrode', 6, src, 2)); return d * (0.8 + 0.06 * k); }],
);
REACT.push(
  ['shock', ['sonic'], 'THUNDERCLAP', '#fff0c0', (src, t, d) => { stClear(t, 'shock'); for (const f of near(src, t, 5)) f.buffs.stun = Math.max(f.buffs.stun || 0, f.boss ? 0.3 : 0.8); return d * 0.7; }],
  ['bleed', ['lunar'], 'BLOOD MOON', '#c0203a', (src, t, d) => { const b = stHas(t, 'bleed'); if (b) b.n = Math.min(8, b.n * 2); stAdd(t, 'bloodmark', 4, src); return d * 0.3; }],
  ['haunt', ['sonic'], 'REQUIEM', '#c0ffe8', (src, t, d) => { const h = stHas(t, 'haunt'), n = h ? h.n : 1; stClear(t, 'haunt'); for (const f of near(src, t, 5)) stAdd(f, 'fear', f.boss ? 0.8 : n, src); return d * 0.4; }],
  ['corrode', ['storm'], 'ACID RAIN', '#d8ff6a', (src, t, d) => { for (const f of near(src, t, 6)) stAdd(f, 'corrode', 6, src); return d * 0.5; }],
  ['frozen', ['arcane'], 'PRISMATIC SHATTER', '#f0d8ff', (src, t, d) => { stClear(t, 'frozen'); t.buffs.stun = 0; const o = near(src, t, 8).filter((f) => f !== t).slice(0, 3); for (const f of o) { try { fxBeam(center(t), center(f), 0xf0d8ff); } catch (e) {} hurt(f, d * 0.6, src, { reaction: true }); } return d * 0.8; }],
  ['poison', ['spirit'], 'GRAVE BLOOM', '#b0ffb0', (src, t, d) => { const p = stHas(t, 'poison'), n = p ? p.n : 0; stClear(t, 'poison'); if (n >= 3) stAdd(t, 'haunt', 6, src, Math.floor(n / 3)); return d * 0.3; }],
  ['petrify', ['earth', 'sonic', 'gravity'], 'CRUMBLE', '#e8dcc0', (src, t, d) => { stClear(t, 'petrify'); t.buffs.stun = 0; for (const f of near(src, t, 3)) if (f !== t) hurt(f, d * 0.4, src, { reaction: true }); try { fxBurst(center(t), 0xe8dcc0, 24, 9); sfx('boom'); } catch (e) {} return d * 2; }],
  ['rot', ['fire'], 'WILDFIRE', '#ff9a3a', (src, t, d) => { const r = stHas(t, 'rot'), n = r ? r.n : 1; stClear(t, 'rot'); addDot(t, src, (src.atk || 10) * 0.08 * n, 4, 'fire'); for (const f of near(src, t, 4)) if (f !== t) stAdd(f, 'rot', 8, src, 2); return d * 0.2; }],
);

// ===== seven new skill behaviours =====
Object.assign(SHAPES, {
  reap: { n: list("Reaper's Toll,Harvest,Last Reaping,Tithe of Blades,Scythe Sweep"), cd: 10, pw: 1.6, d: 'a wide frontal reap that kills weakened foes outright (under 25% health, 15% for elites, never bosses); each kill resets the cooldown, up to three times' },
  corpse: { n: list('Corpse Detonation,Corpse Pyre,Bone Burst,Last Breath,Grave Charge'), cd: 9, pw: 1, d: 'blows up the nearest fresh corpse, dealing a quarter of its health to everything around it' },
  anchor: { n: list('Grave Anchor,Lodestone,Sinking Bell,Black Weight,Undertow'), cd: 16, pw: 0.8, d: 'drops an anchor at the aimed spot; after a moment every foe nearby is dragged to it, struck and weighed down' },
  thorns: { n: list('Thorn Covenant,Briar Skin,Iron Bramble,Bramble Vow,Hedge of Spite'), cd: 18, pw: 1, d: 'for six seconds, melee attackers take a quarter of their blow back and start to bleed' },
  phyl: { n: list('Phylactery,Soul Jar,Deathless Vow,Lich Promise,Locked Heart'), cd: 60, pw: 1, d: 'stores a fifth of your health in a jar; the next killing blow within twenty seconds leaves you standing instead' },
  martyr: { n: list("Martyr's Link,Shared Burden,Saint's Chain,Bearing the Cross,Heavy Mantle"), cd: 20, pw: 1, d: 'for eight seconds you take half the wounds of every ally near you; when it ends, most of what you bore comes back as healing' },
  satellites: { n: list('Satellites,Orbiting Shards,Moon Cluster,Halo of Knives,Little Moons'), cd: 14, pw: 0.9, d: 'three orbs circle you for ten seconds, each flying at the first foe to come close' },
});
Object.assign(SHAPE_ANIM, { reap: 'melee', corpse: 'cast', anchor: 'slam', thorns: 'cast', phyl: 'cast', martyr: 'cast', satellites: 'cast' });
['reap', 'corpse', 'anchor', 'satellites'].forEach((s) => DMG_SHAPES.add(s));
const XB_W = { martial: { reap: 2.5, thorns: 1 }, tank: { anchor: 2, thorns: 2.5, martyr: 1.5 }, ranged: { satellites: 1.5 }, arcane: { satellites: 2.5, anchor: 1.5, corpse: 1.5 }, divine: { martyr: 2.5, phyl: 1 }, shadow: { reap: 2, corpse: 2.5, phyl: 1 }, nature: { thorns: 1.5, corpse: 0.5 }, support: { phyl: 1.5, martyr: 1 } };
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (!sk || !cls || !slot) return sk;
    const r = new RNG(sk.seed + 4243), w = XB_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.16 : 0.12)) { const shape = weighted(r, w); if (used && used.shapes && used.shapes.has(shape)) return sk; if (used && used.shapes) used.shapes.add(shape); reshapeSkill(sk, cls, shape, r); }
    return sk;
  };
}
const XB_CAST = {
  reap(c, sk) {
    const [fx, fz] = fwdOf(c.yaw), R = 3.4 * xsWide(sk), col = elHex(sk.el); let kills = 0;
    try { fxCone(c.pos, c.yaw, R, col); } catch (e) { try { fxRing(c.pos, R, col, 0.3); } catch (er) {} }
    for (const t of foesOf(c)) {
      if (!alive(t)) continue; const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d > R + t.r || (dx * fx + dz * fz) / d < 0.5) continue;
      const line = t.boss ? 0 : t.elite ? 0.15 : 0.25;
      if (t.hp < t.maxHp * line) { hurt(t, t.hp + 1, c, { reaction: true }); if (t.dead || t.down) { kills++; try { fxText(t, 'REAPED', '#ff5a5a', true); } catch (e) {} } }
      else dealHit(c, t, sk.power * (1 + ((sk.tier || 1) - 1) * 0.2), sk, fx, fz);
    }
    if (kills && c.cds) { c._reapN = (c._reapN || 0) + 1; if (c._reapN <= 3) { const i = (c.ch && c.ch.skills ? c.ch.skills.indexOf(sk) : -1); if (i >= 0) G.timers.push({ t: 0.05, fn: () => { c.cds[i] = 0; } }); } else c._reapN = 0; } else c._reapN = 0;
    sfx('slash'); return true;
  },
  corpse(c, sk) {
    const C = (G._corpses || []).filter((k) => k.t > (G.time || 0)); let best = null, bd = 15;
    for (const k of C) { const d = Math.hypot(k.x - c.pos.x, k.z - c.pos.z); if (d < bd) { bd = d; best = k; } }
    if (!best) { if (c === G.P) try { toast('No corpse close enough.'); } catch (e) {} return false; }
    G._corpses.splice(G._corpses.indexOf(best), 1);
    const p = { x: best.x, y: groundY(best.x, best.z) + 0.6, z: best.z };
    try { fxRing(p, 4, elHex(sk.el), 0.6); fxBurst(p, elHex(sk.el), 26, 9); sfx('boom'); } catch (e) {}
    for (const t of xsNear(c, best.x, best.z, 4 * xsWide(sk))) { hurt(t, best.maxHp * 0.25 * sk.power * (1 + ((sk.tier || 1) - 1) * 0.15), c, {}); hitFx(c, t, best.maxHp * 0.1, sk, 0, 0); }
    return true;
  },
  anchor(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 12), col = elHex(sk.el);
    try { runeCircle(p.x, p.z, 10 * xsWide(sk), col, 1.6); } catch (e) {}
    G.timers.push({ t: 1.5, fn: () => {
      if (c.dead) return;
      try { fxRing({ x: p.x, y: groundY(p.x, p.z), z: p.z }, 3, col, 0.6); sfx('boom'); } catch (e) {}
      for (const t of xsNear(c, p.x, p.z, 10 * xsWide(sk))) { if (!t.boss) knock(t, p.x - t.pos.x, p.z - t.pos.z, 9); stAdd(t, 'weighted', 5, c, 2); dealHit(c, t, sk.power * (1 + ((sk.tier || 1) - 1) * 0.2), sk, 0, 0); }
    } });
    sfx('cast'); return true;
  },
  thorns(c, sk) { stAdd(c, 'thorns', 6 + ((sk.tier || 1) - 1), c); try { fxRing(c.pos, 2, 0x7aa040, 0.6); fxBurst(center(c), 0x7aa040, 14, 5); } catch (e) {} sfx('cast'); return true; },
  phyl(c, sk) { const s = stAdd(c, 'phyl', 20, c); if (s) s.keep = c.maxHp * 0.2; try { fxBurst(center(c), 0xa0f0ff, 16, 5); } catch (e) {} sfx('cast'); return true; },
  martyr(c, sk) { const s = stAdd(c, 'martyr', 8, c); if (s) s.store = 0; try { for (const f of friendsOf(c)) if (f !== c && alive(f) && Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) < 12) fxBeam(center(c), center(f), 0xffe8a0); fxRing(c.pos, 12, 0xffe8a0, 0.6); } catch (e) {} sfx('cast'); return true; },
  satellites(c, sk) {
    const col = elHex(sk.el), orbs = [];
    for (let i = 0; i < 3; i++) { let m = null; try { m = xsMesh(GEO.ico, col); m.scale.set(0.35, 0.35, 0.35); } catch (e) {} orbs.push({ m, a: (i / 3) * TAU, tgt: null, fly: 0, x: 0, y: 0, z: 0, done: false }); }
    dvAdd({ life: 10, end() { for (const o of orbs) xsDrop(o.m); }, tick(dt, D) {
      if (c.dead || c.down) { D.t = D.life; return; }
      let live = 0;
      for (const o of orbs) {
        if (o.done) continue; live++;
        if (!o.tgt) {
          o.a += dt * 3; o.x = c.pos.x + Math.cos(o.a) * 1.6; o.z = c.pos.z + Math.sin(o.a) * 1.6; o.y = (c.pos.y || groundY(c.pos.x, c.pos.z)) + 1.5;
          for (const t of foesOf(c)) if (alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 8 && !orbs.some((q) => q.tgt === t && !q.done)) { o.tgt = t; break; }
        } else {
          const t = o.tgt; if (!alive(t)) { o.tgt = null; continue; }
          const tc = center(t), dx = tc.x - o.x, dy = tc.y - o.y, dz = tc.z - o.z, d = Math.hypot(dx, dy, dz) || 1, st = Math.min(d, 18 * dt);
          o.x += dx / d * st; o.y += dy / d * st; o.z += dz / d * st;
          if (d < 0.6 + t.r * 0.5) { o.done = true; xsDrop(o.m); dealHit(c, t, sk.power * (1 + ((sk.tier || 1) - 1) * 0.2), sk, dx / d, dz / d); try { fxBurst(tc, col, 8, 5); } catch (e) {} }
        }
        if (o.m && !o.done) o.m.position.set(o.x, o.y, o.z);
      }
      if (!live) D.t = D.life;
    } });
    sfx('cast'); return true;
  },
};
Object.assign(NEW_CAST, XB_CAST);
{
  const un = useNewSkill;
  useNewSkill = function (a, sk, i) {
    if (!XB_CAST[sk.shape]) return un(a, sk, i);
    const foes = foesOf(a).filter((t) => alive(t)), close = foes.filter((t) => Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) < 10);
    if (sk.shape === 'phyl' || sk.shape === 'thorns') { if (stHas(a, sk.shape) || !close.length) return false; }
    else if (sk.shape === 'martyr') { if (stHas(a, 'martyr') || a.hp < a.maxHp * 0.6 || !close.length) return false; }
    else if (sk.shape === 'corpse') { if (!(G._corpses || []).some((k) => k.t > (G.time || 0) && Math.hypot(k.x - a.pos.x, k.z - a.pos.z) < 15) || !foes.length) return false; }
    else if (sk.shape === 'satellites') { if (!close.length) return false; }
    else {
      const t = pickTarget(a); if (!t) return false; const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z);
      if (d > (sk.shape === 'reap' ? 3.5 : 12)) return false;
      faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1); a.cds[i] = sk.cd; try { quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast'); } catch (e) {}
      castSkill(a, sk, dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t), { x: t.pos.x, z: t.pos.z }); return true;
    }
    a.cds[i] = sk.cd; try { quickSwing(a.m, 'cast'); } catch (e) {} castSkill(a, sk); return true;
  };
}
// corpses are swept between fights
{ const lb = typeof leaveArena === 'function' ? leaveArena : null; if (lb) leaveArena = function () { G._corpses = []; return lb.apply(this, arguments); }; }
