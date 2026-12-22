// ---------- p107: backlog tranche 2 — Soulbared, Hollowed, Challenged, the Bone element, Moonfall, Bell of Ending,
// Ailment Siphon, Contagion, Return to Sender, Raise the Fallen, Plaguebearer and Splitting elites, and two boss
// mutations: the Drowned Court and the Stone Penitent ----------

Object.assign(STAT, {
  soulbare: { n: 'SOULBARED', c: '#c8fff0', d: 'if it dies now, a friendly wisp rises from it' },
  hollow: { n: 'HOLLOWED', c: '#4a3a6a', d: 'foes: abilities recharge at half speed; heroes: no mana or stamina regeneration' },
  challenge: { n: 'CHALLENGED', c: '#ffb060', d: 'must attack its challenger; deals 30% less damage to anyone else' },
  raise: { n: 'GRAVECALL', c: '#d8d0b8', d: 'your next kills rise as skeletons' },
});
HARD.push('challenge');
CLEANSABLE.push('hollow');
Object.assign(MODS, {
  hollow: { t: 'hollows foes, slowing their abilities' },
  challenge: { t: 'challenges foes to fight you' },
});
// the bone element
Object.assign(EL, { bone: { n: 'Bone', c: '#e0d6bc', dot: 'marrow-rot', adj: list('Ossuary,Marrow,Grave-Bone,Skeletal,Charnel') } });
try { if (typeof ELW !== 'undefined') ELW.bone = list('Bone,Marrow,Ossuary,Skull'); } catch (e) {}
XEL_W.shadow.bone = 2; XEL_W.tank.bone = 1;
for (const R of REACT) if (R[2] === 'CRUMBLE' && !R[1].includes('bone')) R[1].push('bone');

// skeletons and wisps that fight for the heroes
function xpRiseAlly(owner, x, z, kind, hpBase) {
  if (!owner || G.allies.filter((a) => a.kind === 'minion').length >= 8) return null;
  const el = kind === 'skeleton' ? 'bone' : 'spirit';
  const mn = makeMinion(owner, el, owner.level || 1);
  if (kind === 'skeleton') try { const m = buildMonster({ shape: 'skeleton', col: '#d8d0b8', acc: '#8a7a60', sc: 0.9, seed: 5, hp: 1, dmg: 1 }, 1, new RNG(5)); if (m && m.g) { mn.m = m; mn.mesh = m.g; } } catch (e) {}
  mn.name = kind === 'skeleton' ? 'Skeleton' : 'Wisp'; mn.maxHp = mn.hp = Math.max(20, hpBase); mn.life = kind === 'skeleton' ? 8 : 10;
  mn.atk = (owner.atk || 10) * (kind === 'skeleton' ? 0.45 : 0.4);
  mn.pos.set(x, 0, z); try { clampEnt(mn); } catch (e) {}
  G.allies.push(mn); G.combatGroup.add(mn.mesh); try { tintModel(mn.m, 0); } catch (e) {}
  try { fxBurst(center(mn), elHex(el), 18, 6); fxText(mn, kind === 'skeleton' ? 'RISES' : 'WISP', EL[el].c); } catch (e) {}
  return mn;
}
// kills: soulbared wisps, bone rising, gravecall, plaguebearers, splitters
{
  const kl = kill;
  kill = function (e, src) {
    const alive0 = e && !e.dead && !e.down;
    const sb = alive0 && stHas(e, 'soulbare'), boneHit = alive0 && e._boneT && e._boneT > (G.time || 0), hero = src && src.team === 'p' ? (src.kind === 'minion' ? G.P : src) : null;
    kl(e, src);
    if (!alive0 || !e.dead || e.team !== 'e') return;
    if (sb && hero && !(hero._wisp && alive(hero._wisp))) hero._wisp = xpRiseAlly(hero, e.pos.x, e.pos.z, 'wisp', e.maxHp * 0.4);
    const gc = hero && stHas(hero, 'raise');
    if (gc && gc.n > 0) { gc.n--; if (gc.n <= 0) gc.t = 0; xpRiseAlly(hero, e.pos.x, e.pos.z, 'skeleton', e.maxHp * 0.3); }
    else if (boneHit && hero && Math.random() < 0.15) xpRiseAlly(hero, e.pos.x, e.pos.z, 'skeleton', e.maxHp * 0.3);
    if (e.aff === 'plaguebearer') {
      const x = e.pos.x, z = e.pos.z; try { runeCircle(x, z, 3, 0x8aa040, 6); } catch (er) {}
      dvAdd({ life: 6, acc: 0, tick(dt, o) { o.acc += dt; if (o.acc < 1) return; o.acc = 0; for (const f of [G.P].concat(G.allies)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < 3 + f.r) stAdd(f, 'poison', 6, e, 2); } });
      try { fxText(e, 'PLAGUE CLOUD', '#8aa040', true); } catch (er) {}
    }
    if (e.aff === 'splitting' && !e._split && G.state === 'combat') {
      for (let i = 0; i < 2; i++) {
        try {
          const mn = makeEnemy(e.fam, Math.max(1, e.level), { minion: true, k: 50 + i });
          mn._split = true; mn.maxHp = mn.hp = e.maxHp * 0.3; mn.atk = e.atk * 0.6; mn.name = 'Split ' + (e.fam.name || 'Spawn');
          const a = Math.random() * TAU; mn.pos.set(e.pos.x + Math.cos(a) * 1.5, 0, e.pos.z + Math.sin(a) * 1.5); clampEnt(mn);
          if (mn.mesh) mn.mesh.scale.multiplyScalar(0.7);
          G.enemies.push(mn); G.combatGroup.add(mn.mesh); if (mn.bar) G.combatGroup.add(mn.bar);
        } catch (er) {}
      }
      try { fxText(e, 'SPLITS', '#c8a0ff', true); } catch (er) {}
    }
  };
}
AFFIX.push('plaguebearer', 'splitting');

// on-hit: bare, hollow, challenge, bone
{
  const hf = hitFx;
  hitFx = function (src, t, dmg, sk, dx, dz) {
    hf(src, t, dmg, sk, dx, dz);
    if (!t || t.dead || t.down || !t.buffs || !src) return;
    const m = (sk && sk.mods) || [], el = sk ? sk.el : src.weaponEl || null;
    if (m.includes('bare')) stAdd(t, 'soulbare', 6, src);
    if (m.includes('hollow') || (el === 'void' && Math.random() < 0.25)) stAdd(t, 'hollow', 5, src);
    if (m.includes('challenge') && t.team === 'e') stAdd(t, 'challenge', 4, src);
    if (el === 'bone') { stAdd(t, 'calcify', 6, src); t._boneT = (G.time || 0) + 2; }
  };
}
// challenged foes must fight their challenger; hollowed foes recharge slowly
{
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    const ch = stHas(e, 'challenge');
    if (ch && ch.src && alive(ch.src) && e.ai) { e.ai.tgt = ch.src; e.ai.retarget = Math.max(e.ai.retarget || 0, 0.5); }
    const cd0 = e.ai ? e.ai.cd : 0;
    const r = ea(e, dt);
    if (stHas(e, 'hollow') && e.ai && e.ai.cd < cd0) e.ai.cd += (cd0 - e.ai.cd) * 0.5;
    return r;
  };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (src && t && src.buffs) { const ch = stHas(src, 'challenge'); if (ch && ch.src && t !== ch.src) dmg *= 0.7; }
    return hu.call(this, t, dmg, src, o);
  };
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (e.team !== 'p') return;
    if (stHas(e, 'hollow')) { if (e.mana > e._hm) e.mana = e._hm; if (e.stam > e._hs) e.stam = e._hs; }
    e._hm = e.mana; e._hs = e.stam;
  };
  // a warcry now challenges what it cows
  if (NEW_CAST.warcry) { const wc = NEW_CAST.warcry; NEW_CAST.warcry = function (c, sk, dir, aim) { const r = wc(c, sk, dir, aim); for (const t of xsNear(c, c.pos.x, c.pos.z, 10 * xsWide(sk))) stAdd(t, 'challenge', 4, c); return r; }; }
}
// Moonfall: weighted + lunar
REACT.push(['weighted', ['lunar'], 'MOONFALL', '#c6d6ff', (src, t, d) => {
  stClear(t, 'weighted'); const x = t.pos.x, z = t.pos.z;
  try { runeCircle(x, z, 3, 0xc6d6ff, 0.8); } catch (e) {}
  G.timers.push({ t: 0.8, fn: () => { try { fxRing({ x, y: groundY(x, z), z }, 3, 0xc6d6ff, 0.5); fxBurst({ x, y: groundY(x, z) + 2, z }, 0xc6d6ff, 24, 10); sfx('boom'); } catch (e) {} for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < 3 + f.r) hurt(f, d * 1.6, src, { reaction: true }); } });
  return 0;
}]);

// ===== behaviours =====
Object.assign(SHAPES, {
  bell: { n: list('Bell of Ending,Last Toll,Requiem Bell,Knell,Closing Chime'), cd: 18, pw: 1, d: 'a bell that tells every curse its time is up: Resonating rings, Haunts burst and Dooms pay out at once on every foe nearby' },
  siphon: { n: list('Ailment Siphon,Leech of Ills,Purge,Sin-Eater,Drawn Venom'), cd: 16, pw: 0.6, d: 'pulls every ailment off you and nearby allies and pushes them, stacks and all, into the foe you aim at' },
  contagion: { n: list('Contagion,Pestilence,Spreading Sickness,Catching Curse,Blight Wind'), cd: 15, pw: 0.5, d: 'copies every ailment on the foe you aim at onto all foes around it, at half strength' },
  riposte: { n: list('Return to Sender,Riposte Ward,Turning Wind,Reflecting Arc,Spite Mirror'), cd: 14, pw: 1, d: 'for a moment, every enemy projectile near you turns around and flies home for double damage' },
  raise: { n: list('Raise the Fallen,Gravecall,Ossuary Call,Bone Harvest,Stand Again'), cd: 24, pw: 1, d: 'your next three kills within ten seconds rise as skeletons that fight for you' },
});
Object.assign(SHAPE_ANIM, { bell: 'cast', siphon: 'cast', contagion: 'cast', riposte: 'cast', raise: 'cast' });
['bell', 'siphon', 'contagion'].forEach((s) => DMG_SHAPES.add(s));
const XC_W = { support: { bell: 2.5, siphon: 2.5 }, divine: { siphon: 2 }, arcane: { bell: 1.5, contagion: 1 }, nature: { contagion: 2 }, shadow: { contagion: 1.5, raise: 2 }, tank: { riposte: 2 }, ranged: { riposte: 1 } };
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (!sk || !cls || !slot) return sk;
    const r = new RNG(sk.seed + 9091), w = XC_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.12 : 0.09)) { const shape = weighted(r, w); if (used && used.shapes && used.shapes.has(shape)) return sk; if (used && used.shapes) used.shapes.add(shape); reshapeSkill(sk, cls, shape, r); }
    return sk;
  };
}
const XC_CAST = {
  bell(c, sk) {
    const R = 12 * xsWide(sk); let n = 0;
    try { for (let i = 0; i < 3; i++) G.timers.push({ t: i * 0.15, fn: () => fxRing(c.pos, 4 + i * 4, hexInt(EL.sonic.c), 0.5) }); sfx('level'); } catch (e) {}
    for (const t of xsNear(c, c.pos.x, c.pos.z, R)) {
      const rs = stHas(t, 'resonate'), hn = stHas(t, 'haunt'), dm = stHas(t, 'doom');
      if (rs) { n++; const k = rs.n; stClear(t, 'resonate'); for (const f of foesOf(c)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 3 + f.r) hurt(f, (c.atk || 10) * 0.1 * k * 5 * sk.power, c, { reaction: true }); try { fxText(t, 'RING', '#f2e6b8'); } catch (e) {} }
      if (hn) { n++; stClear(t, 'haunt'); xpSpiritBurst(t, c); }
      if (dm) { n++; const b = (dm.store || 0) * 0.35; dm.store = 0; stClear(t, 'doom'); if (b > 0) { hurt(t, b, c, { reaction: true }); try { fxText(t, 'DOOM ' + Math.round(b), '#b48aff', true); } catch (e) {} } }
      dealHit(c, t, sk.power * 0.5, sk, 0, 0);
    }
    if (!n && c === G.P) try { toast('The bell finds no curse to end.'); } catch (e) {}
    return true;
  },
  siphon(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 22); if (!t) return false; let n = 0;
    for (const f of friendsOf(c)) {
      if (!alive(f) || Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) > 8 * xsWide(sk) || !f.buffs.st) continue;
      for (const k of CLEANSABLE) { const s = stHas(f, k); if (!s) continue; const st = stAdd(t, k, s.t, c, s.n || 1); if (st && s.store) st.store = (st.store || 0) + s.store; s.t = 0; s.n = 0; n++; try { fxBeam(center(f), center(t), hexInt(STAT[k] ? STAT[k].c : '#ffffff')); } catch (e) {} }
      if (f.buffs.dots && f.buffs.dots.length) { n += f.buffs.dots.length; f.buffs.dots = []; }
    }
    dealHit(c, t, sk.power * (1 + n * 0.15), sk, 0, 0);
    try { fxText(t, n ? 'SIPHONED ×' + n : 'SIPHON', '#a0ffe0', true); } catch (e) {}
    return true;
  },
  contagion(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 22); if (!t) return false; const S = t.buffs.st || {}; let n = 0;
    const nb = foesOf(c).filter((f) => f !== t && alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 8 * xsWide(sk));
    for (const k in S) { const s = stHas(t, k); if (!s || !STAT[k] || ['tenacity', 'mirror', 'pact', 'echo', 'thorns', 'phyl', 'martyr', 'raise'].includes(k)) continue; n++; for (const f of nb) stAdd(f, k, s.t * 0.5, c, Math.ceil((s.n || 1) / 2)); }
    for (const f of nb) { try { fxBeam(center(t), center(f), 0x9ab060); } catch (e) {} dealHit(c, f, sk.power, sk, 0, 0); }
    dealHit(c, t, sk.power, sk, 0, 0);
    try { fxText(t, n ? 'CONTAGION' : 'CLEAN', '#9ab060', true); } catch (e) {}
    return true;
  },
  riposte(c, sk) {
    const col = elHex(sk.el); try { fxRing(c.pos, 4, col, 1.2); } catch (e) {}
    dvAdd({ life: 1.2, tick() {
      for (const p of G.proj) { if (!p.src || p.src.team === c.team || p._turned) continue; if (Math.hypot(p.x - c.pos.x, p.z - c.pos.z) > 4) continue; p._turned = true; p.src = c; p.vx = -p.vx; p.vz = -p.vz; p.vy = Math.abs(p.vy) * 0.2; p.mult = (p.mult || 1) * 2; p.hit = new Set(); p.life = Math.max(p.life, 1.5); try { fxBurst({ x: p.x, y: p.y, z: p.z }, col, 6, 4); } catch (e) {} }
    } });
    sfx('parry'); return true;
  },
  raise(c, sk) { const s = stAdd(c, 'raise', 10, c); if (s) s.n = 3; try { fxRing(c.pos, 3, 0xd8d0b8, 0.7); fxBurst(center(c), 0xd8d0b8, 16, 5); } catch (e) {} sfx('cast'); return true; },
};
Object.assign(NEW_CAST, XC_CAST);
{
  const un = useNewSkill;
  useNewSkill = function (a, sk, i) {
    if (!XC_CAST[sk.shape]) return un(a, sk, i);
    const foes = foesOf(a).filter(alive), close = foes.filter((t) => Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) < 12);
    let ok = close.length > 0;
    if (sk.shape === 'bell') ok = close.some((t) => stHas(t, 'resonate') || stHas(t, 'haunt') || stHas(t, 'doom'));
    if (sk.shape === 'siphon') ok = ok && friendsOf(a).some((f) => alive(f) && Math.hypot(f.pos.x - a.pos.x, f.pos.z - a.pos.z) < 8 && CLEANSABLE.some((k) => stHas(f, k)));
    if (sk.shape === 'contagion') ok = close.some((t) => CLEANSABLE.some((k) => stHas(t, k)));
    if (sk.shape === 'riposte') ok = G.proj.some((p) => p.src && p.src.team !== a.team && Math.hypot(p.x - a.pos.x, p.z - a.pos.z) < 6);
    if (sk.shape === 'raise') ok = close.some((t) => t.hp < t.maxHp * 0.4);
    if (!ok) return false;
    const t = pickTarget(a) || close[0]; a.cds[i] = sk.cd;
    if (t) faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1);
    try { quickSwing(a.m, 'cast'); } catch (e) {}
    castSkill(a, sk, t ? dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t) : null, t ? { x: t.pos.x, z: t.pos.z } : null);
    return true;
  };
}

// ===== boss mutations =====
function bossMut(e) { if (!e || !e.boss) return null; if (e._mut !== undefined) return e._mut; let h = 0; const s = (e.name || '') + (G.seed || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; e._mut = ['drowned', 'penitent', null][Math.abs(h) % 3]; return e._mut; }
{
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (!e.boss || e.dead || G.state !== 'combat') return;
    const mut = bossMut(e); if (!mut) return;
    if (mut === 'drowned') {
      if (!e._pools) {
        e._pools = []; const R = Math.min(14, ((G.arena && G.arena.r) || 20) * 0.6);
        for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4, x = e.pos.x + Math.cos(a) * R * 0.6, z = e.pos.z + Math.sin(a) * R * 0.6; e._pools.push({ x, z, r: 4.2 }); }
        e._pools.push({ x: e.pos.x, z: e.pos.z, r: 5 });
        try { toast('The Drowned Court: black water floods the floor. Stand dry, and strike it with storm while it wades.'); } catch (er) {}
      }
      e._pT = (e._pT || 0) - dt; e._sT = (e._sT === undefined ? 6 : e._sT) - dt;
      if (e._pT <= 0) {
        e._pT = 1;
        for (const p of e._pools) try { runeCircle(p.x, p.z, p.r, 0x203a4a, 1.05); } catch (er) {}
        for (const f of [e, G.P].concat(G.allies)) if (alive(f) && e._pools.some((p) => Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < p.r)) stAdd(f, 'wet', 2, f === e ? G.P : e);
      }
      if (e._sT <= 0) {
        e._sT = 7;
        try { fxText(e, 'STORM CALL', '#c0b0ff', true); } catch (er) {}
        for (const f of [G.P].concat(G.allies)) if (alive(f) && stHas(f, 'wet')) { const x = f.pos.x, z = f.pos.z; try { runeCircle(x, z, 2, 0xc0b0ff, 1); } catch (er) {} G.timers.push({ t: 1, fn: () => { if (!alive(f) || Math.hypot(f.pos.x - x, f.pos.z - z) > 2.5 || !stHas(f, 'wet')) return; stClear(f, 'wet'); hurt(f, (e.atk || 10) * 1.4, e, { reaction: true }); f.buffs.stun = Math.max(f.buffs.stun || 0, 0.8); try { fxText(f, 'ELECTROCUTED', '#c0b0ff', true); fxBurst(center(f), 0xc0b0ff, 14, 6); } catch (er) {} } }); }
      }
    } else if (mut === 'penitent') {
      const marks = [0.75, 0.5, 0.25]; e._pen = e._pen || 0;
      if (e._pen < 3 && e.hp < e.maxHp * marks[e._pen] && !stHas(e, 'petrify')) {
        e._pen++; const S = stOf(e); S.petrify = { t: 15, n: 1, src: G.P, pen: true }; e.buffs.stun = Math.max(e.buffs.stun || 0, 15); e._penStone = true;
        try { fxText(e, 'SHE REMEMBERS HER SINS', '#c8c0a8', true); toast('The Stone Penitent turns to stone. Calcify her and crumble her with earth, sonic, gravity or bone!'); BM.adds(3, 'The penitent calls her mourners')(e, { tgt: () => G.P, fr: [G.P].concat(G.allies), dmg: e.atk, lv: Math.max(1, e.level - 3) }); } catch (er) {}
      }
      if (e._penStone && !stHas(e, 'petrify')) { e._penStone = false; e.buffs.stun = Math.min(e.buffs.stun || 0, 2); }
    }
  };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (t && t._penStone && stHas(t, 'petrify') && !(o && o.reaction)) dmg *= 0.66; // with v64's halving, 1/3 damage while stone
    return hu.call(this, t, dmg, src, o);
  };
}
