// ---------- p108: backlog tranche 3 — six ailments (Sundered, Withering, Feverish, Moonstruck, Conductive, Unhallowed),
// the Ash and Dream elements, nine reactions and two chains, and ten behaviours ----------

Object.assign(STAT, {
  sunder: { n: 'SUNDERED', c: '#b8b0a0', max: 3, d: 'each stack strips a third of its armour' },
  wither: { n: 'WITHERING', c: '#7a6a5a', max: 5, d: 'each stack: 8% less damage dealt and healing received' },
  fever: { n: 'FEVERISH', c: '#ff6a6a', d: 'attacks faster but burns 3% max health a second; crashes into a slow' },
  moonstruck: { n: 'MOONSTRUCK', c: '#d8e4ff', max: 3, d: 'at 3 stacks it howls: confused, and its allies turn on it' },
  conduct: { n: 'CONDUCTIVE', c: '#b0a0ff', d: 'storm hits on its neighbours arc into it' },
  unhallow: { n: 'UNHALLOWED', c: '#3a2a3a', d: 'cannot be healed' },
  ashen: { n: 'ASHEN', c: '#9a8a80', d: 'primed for rekindling and wildfire' },
  bomb: { n: 'TIME BOMB', c: '#ffd060', d: 'explodes when the brand runs out; every hit adds 10%' },
  bounty: { n: 'BOUNTY', c: '#ffcc40', d: 'when it dies, your cooldowns drop and the bounty moves on' },
  hanged: { n: 'HANGED', c: '#a08060', d: 'lifted and helpless: takes 30% more damage' },
  ledger: { n: 'LEDGER', c: '#c09060', d: 'every wound is counted, then repaid in a nova' },
  lantern: { n: 'LANTERN', c: '#ffe8a0', d: '+15% critical chance' },
  augury: { n: 'AUGURY', c: '#d0a0ff', d: 'ailments you apply last 50% longer; your reactions ignore their cooldown' },
});
HARD.push('hanged');
CLEANSABLE.push('sunder', 'wither', 'fever', 'moonstruck', 'conduct', 'unhallow', 'ashen');
Object.assign(MODS, {
  sunder: { t: 'sunders armour' },
  wither: { t: 'withers strength' },
  fever: { t: 'can drive foes into a burning fever' },
  moonstruck: { t: 'moonstrikes foes until they howl' },
  conduct: { t: 'makes foes conduct lightning' },
  unhallow: { t: 'unhallows foes so nothing heals them' },
});
Object.assign(EL, {
  ash: { n: 'Ash', c: '#a09488', dot: 'choking ash', adj: list('Ashen,Pyre-Grey,Cindered,Funeral,Smouldering') },
  dream: { n: 'Dream', c: '#b890e0', dot: 'nightmares', adj: list('Dreaming,Nightmare,Somnial,Slumbering,Hypnotic') },
});
try { if (typeof ELW !== 'undefined') { ELW.ash = list('Ash,Pyre,Cinder,Urn'); ELW.dream = list('Dream,Sleep,Nightmare,Reverie'); } } catch (e) {}
Object.assign(XEL_W.martial, { ash: 1 }); Object.assign(XEL_W.divine, { ash: 1 }); Object.assign(XEL_W.nature, { ash: 1 });
Object.assign(XEL_W.arcane, { dream: 1.5 }); Object.assign(XEL_W.support, { dream: 1 }); Object.assign(XEL_W.shadow, { dream: 1 });
for (const R of REACT) if (R[2] === 'WILDFIRE' && !R[1].includes('ash')) R[1].push('ash');

// stacking thresholds and augury
{
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) {
    if (src && src.buffs && stHas(src, 'augury') && STAT[k] && k !== 'augury') dur *= 1.5;
    const s = sa(t, k, dur, src, n); if (!s) return s;
    if (k === 'moonstruck' && s.n >= 3) {
      s.t = 0; s.n = 0;
      try { fxText(t, 'HOWLS', '#d8e4ff', true); fxRing(t.pos, 6, 0xd8e4ff, 0.6); } catch (e) {}
      if (!t.boss) stAdd(t, 'confuse', 2, src);
      for (const f of (t.team === 'e' ? G.enemies : [G.P].concat(G.allies))) if (f !== t && alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 6 && f.team === 'e') stAdd(f, 'challenge', 2, t);
    }
    return s;
  };
}
// ticking: fever, ledger, bombs
{
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    const fv0 = stHas(e, 'fever'), lg0 = stHas(e, 'ledger'), bm0 = stHas(e, 'bomb');
    ub(e, dt);
    if (!e.buffs || e.dead || e.down) return;
    if (fv0) { e.hp -= e.maxHp * 0.03 * dt; if (e.hp <= 0) { e.hp = 0; kill(e, fv0.src); return; } if (!stHas(e, 'fever')) e.buffs.slow = Math.max(e.buffs.slow || 0, 3); }
    if (lg0 && !stHas(e, 'ledger')) {
      const amt = Math.min((lg0.store || 0) * 1.5, (e.atk || 10) * 4);
      try { fxRing(e.pos, 6, 0xc09060, 0.6); fxText(e, 'LEDGER SETTLED ' + Math.round(amt), '#c09060', true); sfx('boom'); } catch (er) {}
      if (amt > 0) for (const f of foesOf(e)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 6 + f.r) hurt(f, amt, e, { reaction: true });
    }
    if (bm0 && !stHas(e, 'bomb') && bm0.src) {
      const s = bm0.src, d = (s.atk || 10) * (bm0.pw || 2.5) * (bm0.amp || 1);
      try { fxRing(e.pos, 3, 0xffd060, 0.5); fxBurst(center(e), 0xffd060, 24, 9); fxText(e, 'TICK… BOOM', '#ffd060', true); sfx('boom'); } catch (er) {}
      for (const f of foesOf(s)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 3 + f.r) hurt(f, d, s, { reaction: true });
    }
  };
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    let k = 1;
    for (const z of G._stasis || []) if (z.until > (G.time || 0) && Math.hypot(e.pos.x - z.x, e.pos.z - z.z) < z.r) { k = e.boss ? 0.8 : 0.6; break; }
    const r = ea(e, dt * k);
    if (stHas(e, 'fever') && e.ai) e.ai.cd -= dt * 0.2;
    return r;
  };
}
// damage and healing
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (!t || !t.buffs || t.dead || t.down) return hu.apply(this, arguments);
    o = o || {};
    const wi = src && src.buffs && stHas(src, 'wither'); if (wi) dmg *= 1 - 0.08 * wi.n;
    if (stHas(t, 'hanged')) dmg *= 1.3;
    const bm = stHas(t, 'bomb'); if (bm && !o.reaction) bm.amp = Math.min(2.5, (bm.amp || 1) + 0.1);
    const su = stHas(t, 'sunder'), d0 = t.def;
    if (su && t.def) t.def = d0 * Math.max(t.aff === 'armored' ? 1 / 3 : 0, 1 - su.n / 3);
    let a; try { a = hu.call(this, t, dmg, src, o); } finally { if (su) t.def = d0; }
    const amt = typeof a === 'number' ? a : dmg;
    const lg = stHas(t, 'ledger'); if (lg) lg.store = (lg.store || 0) + amt;
    // conductive neighbours catch storm hits
    if (!o.reaction && src && src._lastEl === 'storm' && amt > 0) for (const f of foesOf(src)) if (f !== t && alive(f) && stHas(f, 'conduct') && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 8) { try { fxBeam(center(t), center(f), 0xb0a0ff); } catch (e) {} hu.call(this, f, amt * 0.2, src, { reaction: true }); }
    return a;
  };
  const he = heal;
  heal = function (e, amt) { if (e && e.buffs) { if (stHas(e, 'unhallow')) return 0; const w = stHas(e, 'wither'); if (w) amt *= 1 - 0.08 * w.n; } return he(e, amt); };
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    const ln = src && src.buffs && stHas(src, 'lantern'); if (ln) src.crit = (src.crit || 0) + 0.15;
    try { return dh(src, tgt, mult, sk, dx, dz); } finally { if (ln) src.crit -= 0.15; }
  };
}
// on-hit
{
  const hf = hitFx;
  hitFx = function (src, t, dmg, sk, dx, dz) {
    if (src && t && src.buffs && stHas(src, 'augury')) t._reactT = 0;
    hf(src, t, dmg, sk, dx, dz);
    if (!t || t.dead || t.down || !t.buffs || !src) return;
    const m = (sk && sk.mods) || [], el = sk ? sk.el : src.weaponEl || null, R = Math.random();
    if (m.includes('sunder')) stAdd(t, 'sunder', 8, src, t.aff === 'armored' ? 1 : 1);
    if (m.includes('wither')) stAdd(t, 'wither', 6, src);
    if (m.includes('fever') && R < 0.25) stAdd(t, 'fever', 6, src);
    if (m.includes('moonstruck') || (el === 'lunar' && R < 0.2)) stAdd(t, 'moonstruck', 6, src);
    if (m.includes('conduct')) stAdd(t, 'conduct', 8, src);
    if (m.includes('unhallow')) stAdd(t, 'unhallow', 4, src);
    if (el === 'ash') { stAdd(t, 'ashen', 5, src); if (R < 0.2) stAdd(t, 'blind', 1.5, src); }
    if (el === 'dream') { stAdd(t, 'dread', 6, src); if (R < 0.15 && !t.boss) stAdd(t, 'confuse', 1.5, src); }
    if (el === 'tide') stClear(t, 'ashen');
  };
}
// a soulbared foe that dies confused raises its wisp at once (Waking Terror sets this up)
// ===== reactions =====
REACT.unshift(
  [['bleed', 'bloodmark'], ['void'], 'EXSANGUINATE', '#a0002a', (src, t, d) => { const b = stHas(t, 'bleed'), n = b ? b.n : 1; stClear(t, 'bleed'); stClear(t, 'bloodmark'); const burst = (src.atk || 10) * 0.35 * n; for (const f of friendsOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 10) heal(f, burst * 0.25); return burst; }],
  [['petrify', 'rot'], ['fire'], 'KILN', '#ff7a3a', (src, t, d) => { stClear(t, 'petrify'); stClear(t, 'rot'); t.buffs.stun = 0; for (const f of near(src, t, 5)) if (f !== t) stAdd(f, 'rot', 8, src, 3); try { fxBurst(center(t), 0xff7a3a, 26, 10); sfx('boom'); } catch (e) {} return d * 3; }],
);
REACT.push(
  ['ashen', ['fire'], 'REKINDLE', '#ff9a5a', (src, t, d) => { stAdd(t, 'scorch', 6, src); addDot(t, src, d * 0.5 / 4, 4, 'fire'); return d * 0.2; }],
  ['soulbare', ['dream'], 'WAKING TERROR', '#d0a0ff', (src, t, d) => { stAdd(t, 'confuse', t.boss ? 0.8 : 3, src); t._wakeWisp = true; return d * 0.4; }],
  ['petrify', ['radiant'], "SAINT'S STATUE", '#fff4c0', (src, t, d) => { stClear(t, 'petrify'); t.buffs.stun = 0; if (t.boss) return d * 0.6; const x = t.pos.x, z = t.pos.z; try { runeCircle(x, z, 5, 0xfff4c0, 4); } catch (e) {} dvAdd({ life: 4, acc: 0, tick(dt, o) { o.acc += dt; if (o.acc < 1) return; o.acc = 0; for (const f of friendsOf(src)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < 5) heal(f, f.maxHp * 0.03); }, end() { if (alive(t)) hurt(t, d, src, { reaction: true }); } }); return 0; }],
  ['weighted', ['tide'], 'UNDERTOW', '#3a8aa8', (src, t, d) => { stClear(t, 'weighted'); if (t.aff !== 'anchored' && !t.boss) knock(t, src.pos.x - t.pos.x, src.pos.z - t.pos.z, 5); stAdd(t, 'wet', 6, src); return d * 0.6; }],
  ['calcify', ['storm'], 'FULGURITE', '#e0e8ff', (src, t, d) => { const c = stHas(t, 'calcify'), n = c ? c.n : 1; stClear(t, 'calcify'); stAdd(t, 'shock', 4, src); return d * 0.25 * n; }],
  ['plague', ['fire'], 'FEVERFIRE', '#ffa060', (src, t, d) => { let n = 0; for (const f of near(src, t, 6)) if (f !== t && n < 3) { n++; stAdd(f, 'plague', 8, src); } return d * 0.4; }],
  ['doom', ['sonic'], 'DEATH KNELL', '#9a7ac8', (src, t, d) => { const dm = stHas(t, 'doom'), b = dm ? (dm.store || 0) * 0.5 : 0; if (dm) { dm.store = 0; dm.t = 0; } for (const f of near(src, t, 5)) stAdd(f, 'fear', f.boss ? 0.8 : 1.5, src); return b; }],
);
{
  const kl = kill;
  kill = function (e, src) {
    const wake = e && e._wakeWisp && stHas(e, 'confuse') && !e.dead, bty = e && !e.dead && stHas(e, 'bounty');
    const hero = src && src.team === 'p' ? (src.kind === 'minion' ? G.P : src) : null;
    kl(e, src);
    if (!e || !e.dead) return;
    if (wake && hero) xpRiseAlly(hero, e.pos.x, e.pos.z, 'wisp', e.maxHp * 0.4);
    if (bty && bty.src) {
      const h = bty.src; if (h.cds) for (let i = 0; i < h.cds.length; i++) h.cds[i] = Math.max(0, h.cds[i] - 4);
      try { fxText(e, 'BOUNTY CLAIMED', '#ffcc40', true); if (h === G.P) toast('Bounty claimed: cooldowns refreshed.'); } catch (er) {}
      const left = (bty.jumps || 0) - 1;
      if (left >= 0 && !e.boss) { let best = null, bd = 12; for (const f of G.enemies) if (alive(f) && f !== e) { const d = Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z); if (d < bd) { bd = d; best = f; } } if (best) { const s = stAdd(best, 'bounty', 16, h); if (s) s.jumps = left; } }
    }
  };
}

// ===== behaviours =====
Object.assign(SHAPES, {
  timebomb: { n: list('Time Bomb,Hourglass Brand,Delayed Doom,Ticking Sigil,Clockwork Curse'), cd: 12, pw: 2.5, d: 'brands a foe; three seconds later it explodes, and every hit it takes before then adds 10% to the blast' },
  pendulum: { n: list("Pendulum,Executioner's Swing,Clockblade,Great Swing,Reaping Arc"), cd: 12, pw: 1.1, d: 'a giant blade sweeps the arc in front of you three times' },
  ledger: { n: list('Vengeance Ledger,Grudge,Book of Wrongs,Blood Debt,Old Scores'), cd: 18, pw: 1, d: 'for six seconds every wound you take is written down; then it is all repaid at once in a nova (up to 4× your attack)' },
  lifeswap: { n: list('Life Swap,Exchange of Blood,Stolen Years,Blood Bargain,Mortal Trade'), cd: 40, pw: 1, d: 'trade health shares with a foe, if its share is higher than yours' },
  bounty: { n: list("Bounty,Hunter's Price,Blood Contract,Head Money,Writ of Death"), cd: 16, pw: 0.8, d: 'puts a price on a foe; when it dies your cooldowns drop four seconds and the bounty moves on, up to three times' },
  hangman: { n: list("Hangman's Rope,Gallows,Noose,Hanging Judge,Rope Trick"), cd: 12, pw: 1.2, d: 'lifts a foe off the ground for two seconds, helpless and taking 30% more damage, then drops it hard' },
  lantern: { n: list('Lantern of the Lost,Corpse Candle,Will-o-Wisp,Grave Light,Pale Lamp'), cd: 20, pw: 1, d: 'sets a lantern down for ten seconds: foes near it fill with dread, and heroes near it strike critically more often' },
  leeches: { n: list('Leech Swarm,Bloodflies,Red Tithe,Drinking Cloud,Tick Plague'), cd: 14, pw: 0.15, d: 'five leeches seek out foes, cling, drink, and feed their life to you' },
  augury: { n: list('Augury,Omen,Reading the Entrails,Foretelling,Fate Weave'), cd: 30, pw: 1, d: 'for eight seconds, every ailment you apply lasts half again as long and your reactions never cool down' },
  stasis: { n: list('Stasis Field,Hourglass Sand,Stopped Clock,Thick Time,Frozen Moment'), cd: 20, pw: 1, d: 'a zone of thick time: foes inside move and attack 40% slower, and their missiles crawl' },
});
Object.assign(SHAPE_ANIM, { timebomb: 'cast', pendulum: 'melee', ledger: 'cast', lifeswap: 'cast', bounty: 'shoot', hangman: 'cast', lantern: 'slam', leeches: 'cast', augury: 'cast', stasis: 'cast' });
['timebomb', 'pendulum', 'bounty', 'hangman', 'leeches'].forEach((s) => DMG_SHAPES.add(s));
const XD_W = { arcane: { timebomb: 2, augury: 1.5, stasis: 2 }, ranged: { timebomb: 1.5, bounty: 2, hangman: 1 }, martial: { pendulum: 1.5 }, tank: { pendulum: 1.5, ledger: 2.5 }, shadow: { lifeswap: 1.5, bounty: 1.5, hangman: 2, lantern: 1.5, leeches: 1.5 }, divine: { lifeswap: 1, lantern: 1.5 }, support: { lantern: 1, augury: 1.5, stasis: 1.5 }, nature: { leeches: 2 } };
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (!sk || !cls || !slot) return sk;
    const r = new RNG(sk.seed + 30707), w = XD_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.13 : 0.1)) { const shape = weighted(r, w); if (used && used.shapes && used.shapes.has(shape)) return sk; if (used && used.shapes) used.shapes.add(shape); reshapeSkill(sk, cls, shape, r); }
    return sk;
  };
}
const xdT = (sk) => 1 + ((sk.tier || 1) - 1) * 0.2;
const XD_CAST = {
  timebomb(c, sk, dir, aim) { const t = xpTarget(c, aim, 22); if (!t) return false; const s = stAdd(t, 'bomb', 3, c); if (s) { s.t = 3; s.amp = 1; s.pw = sk.power * xdT(sk); } try { fxRing(t.pos, 1.5, 0xffd060, 0.6); } catch (e) {} sfx('cast'); return true; },
  pendulum(c, sk) {
    const yaw0 = c.yaw, col = elHex(sk.el), hits = [new Set(), new Set(), new Set()];
    dvAdd({ life: 2, tick(dt, o) {
      if (c.dead || c.down) { o.t = o.life; return; }
      const sw = Math.min(2, Math.floor(o.t / (2 / 3))), u = (o.t % (2 / 3)) / (2 / 3), side = sw % 2 ? -1 : 1, ang = yaw0 + side * (u - 0.5) * (Math.PI * 2 / 3);
      const [fx, fz] = fwdOf(ang);
      if (Math.random() < 0.5) try { fxBeam(center(c), { x: c.pos.x + fx * 10, y: c.pos.y + 1, z: c.pos.z + fz * 10 }, col); } catch (e) {}
      for (const t of foesOf(c)) { if (!alive(t) || hits[sw].has(t)) continue; const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 10 + t.r) continue; if (Math.abs(dx * fz - dz * fx) < 1 + t.r && dx * fx + dz * fz > 0) { hits[sw].add(t); dealHit(c, t, sk.power * xdT(sk), sk, fx, fz); } }
    } });
    sfx('slash'); return true;
  },
  ledger(c, sk) { const s = stAdd(c, 'ledger', 6, c); if (s) s.store = 0; try { fxRing(c.pos, 2, 0xc09060, 0.6); } catch (e) {} sfx('cast'); return true; },
  lifeswap(c, sk) {
    let best = null, bp = c.hp / c.maxHp;
    for (const t of foesOf(c)) if (alive(t) && !t.boss && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 15 && t.hp / t.maxHp > bp) { bp = t.hp / t.maxHp; best = t; }
    if (!best) { if (c === G.P) try { toast('No foe has more life to trade.'); } catch (e) {} return false; }
    const mine = c.hp / c.maxHp; c.hp = Math.max(1, c.maxHp * bp); best.hp = Math.max(1, best.maxHp * mine);
    try { fxBeam(center(c), center(best), 0xff3a5a); fxText(c, 'LIFE SWAP', '#ff3a5a', true); } catch (e) {}
    sfx('cast'); return true;
  },
  bounty(c, sk, dir, aim) { const t = xpTarget(c, aim, 24); if (!t) return false; const s = stAdd(t, 'bounty', 16, c); if (s) s.jumps = t.boss ? 0 : 3; dealHit(c, t, sk.power * xdT(sk), sk, 0, 0); try { fxRing(t.pos, 1.4, 0xffcc40, 0.8); } catch (e) {} sfx('shoot'); return true; },
  hangman(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 18); if (!t) return false;
    if (!t.boss && t.aff !== 'anchored') { stAdd(t, 'hanged', 2, c); t.buffs.stun = Math.max(t.buffs.stun || 0, stHas(t, 'hanged') ? stHas(t, 'hanged').t : 2); try { fxBeam({ x: t.pos.x, y: t.pos.y + t.h + 4, z: t.pos.z }, center(t), 0xa08060); fxText(t, 'HANGED', '#a08060'); } catch (e) {} }
    G.timers.push({ t: 2, fn: () => { if (alive(t)) { dealHit(c, t, sk.power * xdT(sk), sk, 0, 0); try { fxBurst(center(t), 0xa08060, 12, 6); } catch (e) {} } } });
    sfx('cast'); return true;
  },
  lantern(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 6), x = p.x, z = p.z;
    try { runeCircle(x, z, 6, 0xffe8a0, 10); } catch (e) {}
    dvAdd({ life: 10, acc: 0, tick(dt, o) {
      o.acc += dt; if (o.acc < 1) return; o.acc = 0;
      for (const f of foesOf(c)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < 6) stAdd(f, 'dread', 6, c);
      for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < 6) stAdd(f, 'lantern', 1.2, c);
    } });
    sfx('cast'); return true;
  },
  leeches(c, sk) {
    const col = 0xc02040, L = [];
    for (let i = 0; i < 5; i++) { let m = null; try { m = xsMesh(GEO.ico, col); m.scale.set(0.2, 0.2, 0.2); } catch (e) {} L.push({ m, x: c.pos.x, y: c.pos.y + 1.4, z: c.pos.z, tgt: null, cling: 0, done: false }); }
    dvAdd({ life: 9, end() { for (const l of L) xsDrop(l.m); }, tick(dt, D) {
      if (c.dead) { D.t = D.life; return; } let live = 0;
      for (const l of L) {
        if (l.done) continue; live++;
        if (!l.tgt || !alive(l.tgt)) { l.tgt = null; l.cling = 0; let bd = 12; for (const t of foesOf(c)) if (alive(t)) { const d = Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z); const taken = L.filter((q) => q.tgt === t && !q.done).length; if (d < bd + taken * 3) { bd = d; l.tgt = t; } } if (!l.tgt) { l.x += (c.pos.x - l.x) * dt * 3; l.z += (c.pos.z - l.z) * dt * 3; } }
        if (l.tgt) {
          const tc = center(l.tgt);
          if (l.cling > 0) { l.cling -= dt; l.x = tc.x; l.y = tc.y + 0.3; l.z = tc.z; const d = (c.atk || 10) * 0.15 * dt * xdT(sk) * 6.7 * sk.power; hurt(l.tgt, d, c, { reaction: true }); heal(c, d, 'leech'); if (l.cling <= 0) { l.done = true; xsDrop(l.m); } }
          else { const dx = tc.x - l.x, dy = tc.y - l.y, dz = tc.z - l.z, dd = Math.hypot(dx, dy, dz) || 1, st = Math.min(dd, 14 * dt); l.x += dx / dd * st; l.y += dy / dd * st; l.z += dz / dd * st; if (dd < 0.5 + l.tgt.r * 0.5) { l.cling = 4; stAdd(l.tgt, 'bloodmark', 4, c); try { fxText(l.tgt, 'LEECHED', '#c02040'); } catch (e) {} } }
        }
        if (l.m && !l.done) l.m.position.set(l.x, l.y, l.z);
      }
      if (!live) D.t = D.life;
    } });
    sfx('cast'); return true;
  },
  augury(c, sk) { stAdd(c, 'augury', 8, c); try { fxRing(c.pos, 2.5, 0xd0a0ff, 0.8); fxBurst(center(c), 0xd0a0ff, 18, 5); } catch (e) {} sfx('level'); return true; },
  stasis(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 8), Z = { x: p.x, z: p.z, r: 6 * xsWide(sk), until: (G.time || 0) + 5 };
    (G._stasis || (G._stasis = [])).push(Z); try { runeCircle(Z.x, Z.z, Z.r, 0xd8c890, 5); } catch (e) {}
    dvAdd({ life: 5, tick() { for (const pr of G.proj) { if (!pr.src || pr.src.team === c.team) continue; const inside = Math.hypot(pr.x - Z.x, pr.z - Z.z) < Z.r; if (inside && !pr._st) { pr._st = 1; pr.vx *= 0.2; pr.vy *= 0.2; pr.vz *= 0.2; pr.life *= 5; } else if (!inside && pr._st) { pr._st = 0; pr.vx *= 5; pr.vy *= 5; pr.vz *= 5; } } }, end() { G._stasis = (G._stasis || []).filter((q) => q !== Z); for (const pr of G.proj) if (pr._st) { pr._st = 0; pr.vx *= 5; pr.vy *= 5; pr.vz *= 5; } } });
    sfx('cast'); return true;
  },
};
Object.assign(NEW_CAST, XD_CAST);
{
  const un = useNewSkill;
  useNewSkill = function (a, sk, i) {
    if (!XD_CAST[sk.shape]) return un(a, sk, i);
    const foes = foesOf(a).filter(alive), close = foes.filter((t) => Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) < 12);
    let ok = close.length > 0;
    if (sk.shape === 'pendulum') ok = foes.some((t) => Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) < 8);
    if (sk.shape === 'ledger') ok = close.length >= 2 && !stHas(a, 'ledger');
    if (sk.shape === 'lifeswap') ok = a.hp < a.maxHp * 0.35 && close.some((t) => !t.boss && t.hp / t.maxHp > 0.6);
    if (sk.shape === 'augury') ok = close.length >= 2 && !stHas(a, 'augury');
    if (!ok) return false;
    const t = pickTarget(a) || close[0]; a.cds[i] = sk.cd;
    if (t) faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1);
    try { quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast'); } catch (e) {}
    castSkill(a, sk, t ? dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t) : null, t ? { x: t.pos.x, z: t.pos.z } : null);
    return true;
  };
}
{ const la = leaveArena; leaveArena = function () { G._stasis = []; return la.apply(this, arguments); }; }
