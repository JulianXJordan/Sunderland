// ---------- p105: six new elements, a full status-ailment system, elemental reactions, new modifiers, new elite affixes,
// and fourteen abstract skill behaviours (boomerangs, ricochets, death marks, swaps, mirrors, rewinds, prisms, snares,
// soul tethers, channelled beams, blood pacts, echo sigils, cascades and doom) ----------

// ===== elements =====
Object.assign(EL, {
  arcane: { n: 'Arcane', c: '#d58cff', dot: 'unravelling', adj: list('Arcane,Runic,Aetheric,Spellwoven,Eldritch') },
  sonic: { n: 'Sonic', c: '#f2e6b8', dot: 'ringing', adj: list('Resonant,Thundering,Ringing,Echoing,Shrieking') },
  lunar: { n: 'Lunar', c: '#c6d6ff', dot: 'moonburn', adj: list('Moonlit,Silvered,Waning,Tidal-Moon,Crescent') },
  spirit: { n: 'Spirit', c: '#8affd8', dot: 'haunting', adj: list('Ghostly,Ancestral,Soulbound,Spectral,Wailing') },
  acid: { n: 'Acid', c: '#c8f03a', dot: 'corroding', adj: list('Caustic,Corrosive,Acrid,Dissolving,Etching') },
  gravity: { n: 'Gravity', c: '#7a68b0', dot: 'crushing weight', adj: list('Crushing,Leaden,Collapsing,Heavy,Orbital') },
});
try { if (typeof ELPRE !== 'undefined') Object.assign(ELPRE, { arcane: list('Runic,Aether,Spell'), sonic: list('Echo,Thunder,Chime'), lunar: list('Moon,Silver,Crescent'), spirit: list('Ghost,Soul,Wraith'), acid: list('Caustic,Acrid,Etch'), gravity: list('Heavy,Leaden,Orbit') }); } catch (e) {}
try { if (typeof ELW !== 'undefined') Object.assign(ELW, { arcane: list('Rune,Aether,Sigil,Glyph'), sonic: list('Bell,Echo,Chime,Thunder'), lunar: list('Moon,Silver,Crescent,Tide'), spirit: list('Ghost,Soul,Ancestor,Wail'), acid: list('Caustic,Gall,Bile,Etch'), gravity: list('Weight,Orbit,Lodestone,Well') }); } catch (e) {}
// which archetypes reach for the exotic elements
const XEL_W = {
  martial: { sonic: 2, gravity: 1.5, spirit: 0.5 }, tank: { gravity: 2.5, sonic: 1.5, lunar: 0.5 }, ranged: { acid: 2, sonic: 1, lunar: 1 },
  arcane: { arcane: 3, gravity: 1.5, lunar: 1 }, divine: { lunar: 2.5, spirit: 2, arcane: 0.5 }, shadow: { lunar: 2, acid: 1.5, gravity: 1 },
  nature: { acid: 2, spirit: 2, lunar: 1 }, support: { sonic: 3, spirit: 1.5, arcane: 0.5 },
};

// ===== status ailments =====
// Each lives in t.buffs.st[key] = { t: seconds left, n: stacks, src }. Bosses shrug most of it off faster.
const STAT = {
  chill: { n: 'CHILLED', c: '#9adfff', max: 5, d: 'stacks up to 5; at 5 the target freezes solid' },
  frozen: { n: 'FROZEN', c: '#e0f8ff', d: 'cannot act and takes 30% more damage' },
  wet: { n: 'SOAKED', c: '#5ad0d8', d: 'primed for lightning and frost' },
  scorch: { n: 'SCORCHED', c: '#ff8a3a', d: 'primed for steam and overload' },
  shock: { n: 'SHOCKED', c: '#c0b0ff', d: 'primed to arc and implode' },
  bleed: { n: 'BLEEDING', c: '#d8345a', max: 8, d: 'loses health each second, more while moving' },
  poison: { n: 'POISONED', c: '#7fd45a', max: 10, d: 'loses health each second and heals 40% less' },
  corrode: { n: 'CORRODED', c: '#c8f03a', max: 5, d: 'takes 6% more damage per stack' },
  blind: { n: 'BLINDED', c: '#c6d6ff', d: 'deals 40% less damage' },
  root: { n: 'ROOTED', c: '#9a7a4a', d: 'cannot move, but can still strike' },
  fear: { n: 'TERRIFIED', c: '#b48aff', d: 'flees from its attacker' },
  confuse: { n: 'CONFUSED', c: '#ff9ad8', d: 'lashes out at its own allies' },
  mark: { n: 'MARKED', c: '#ff5a5a', d: 'takes 35% more damage; bursts when the mark ends' },
  doom: { n: 'DOOMED', c: '#6a3a8a', d: 'when doom ends, takes a share of all damage dealt to it' },
  haunt: { n: 'HAUNTED', c: '#8affd8', max: 3, d: 'at 3 stacks, a spirit bursts out of it' },
  dusk: { n: 'DUSKED', c: '#8a63c8', d: 'primed for an eclipse' },
  gleam: { n: 'GLEAMING', c: '#ffe58a', d: 'primed for an eclipse' },
  tether: { n: 'TETHERED', c: '#9affe0', d: 'shares half its wounds with every tethered foe' },
  pact: { n: 'BLOOD PACT', c: '#ff3a5a', d: 'your next skill hits twice as hard' },
  mirror: { n: 'MIRRORED', c: '#e8f0ff', d: 'reflects 40% of damage taken back at the attacker' },
  echo: { n: 'ECHO SIGIL', c: '#d58cff', d: 'your hits repeat on foes inside your sigil' },
};
function stOf(t) { const B = t.buffs || (t.buffs = newBuffs()); return B.st || (B.st = {}); }
function stHas(t, k) { const s = t && t.buffs && t.buffs.st && t.buffs.st[k]; return s && s.t > 0 ? s : null; }
function stAdd(t, k, dur, src, n) {
  if (!t || t.dead || t.down || !t.buffs) return null;
  const S = stOf(t), D = STAT[k], boss = t.boss ? 0.45 : 1, first = !stHas(t, k);
  const s = S[k] || (S[k] = { t: 0, n: 0, src: null });
  s.t = Math.max(s.t, dur * (['chill', 'bleed', 'poison', 'corrode', 'mark', 'doom', 'tether', 'pact', 'mirror', 'echo', 'wet', 'scorch', 'shock', 'dusk', 'gleam'].includes(k) ? 1 : boss));
  s.n = Math.min(D && D.max ? D.max : 1, (first ? 0 : s.n) + (n || 1)); s.src = src || s.src;
  if (first && D && t.team === 'e') try { fxText(t, D.n, D.c); } catch (e) {}
  if (k === 'chill' && s.n >= 5) { s.t = 0; s.n = 0; stAdd(t, 'frozen', 1.8, src); t.buffs.stun = Math.max(t.buffs.stun || 0, t.boss ? 0.6 : 1.8); }
  if (k === 'haunt' && s.n >= 3) { s.t = 0; s.n = 0; xpSpiritBurst(t, src); }
  if (k === 'fear' || k === 'confuse') { if (t.boss) s.t = Math.min(s.t, 0.8); }
  return s;
}
function stClear(t, k) { const s = stHas(t, k); if (s) s.t = 0; }
function xpSpiritBurst(t, src) {
  try { fxRing(t.pos, 4, hexInt(EL.spirit.c), 0.5); fxBurst(center(t), hexInt(EL.spirit.c), 18, 7); sfx('boom'); } catch (e) {}
  if (!src) return;
  for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 4 + f.r) hurt(f, (src.atk || 10) * 0.9, src, { reaction: true });
  try { heal(src, (src.maxHp || 100) * 0.04); } catch (e) {}
}
// ticking
{
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    const S = e.buffs && e.buffs.st; if (!S) return;
    e._stT = (e._stT || 0) + dt; const tick = e._stT >= 0.5; if (tick) e._stT = 0;
    for (const k in S) {
      const s = S[k]; if (s.t <= 0) continue;
      s.t -= dt;
      if (tick && !e.dead && !e.down) {
        const atk = (s.src && s.src.atk) || 10;
        let dmg = 0;
        if (k === 'bleed') dmg = atk * 0.05 * s.n * (e.mv > 0.2 ? 1.8 : 1);
        else if (k === 'poison') dmg = atk * 0.035 * s.n;
        if (dmg > 0) { e.hp -= dmg; e.flash = 0.05; try { fxText(e, Math.round(dmg), STAT[k].c); } catch (er) {} if (e.hp <= 0) kill(e, s.src); }
        if (Math.random() < 0.5) try { fxBurst(center(e), hexInt(STAT[k] ? STAT[k].c : '#ffffff'), 1, 1.5); } catch (er) {}
      }
      if (s.t <= 0) {
        s.n = 0;
        if (k === 'mark' && s.src && alive(e)) { const b = (s.store || 0) * 0.3 + (s.src.atk || 10) * 0.6; hurt(e, b, s.src, { reaction: true }); try { fxText(e, 'MARK BURST ' + Math.round(b), '#ff5a5a', true); fxBurst(center(e), 0xff5a5a, 16, 6); } catch (er) {} }
        if (k === 'doom' && s.src && alive(e)) { const b = (s.store || 0) * 0.35; if (b > 0) { hurt(e, b, s.src, { reaction: true }); try { fxText(e, 'DOOM ' + Math.round(b), '#b48aff', true); fxRing(e.pos, 3, 0x6a3a8a, 0.6); } catch (er) {} } }
      }
    }
    // rewind history for the party
    if (e.team === 'p') { const h = e._hist || (e._hist = []); e._histT = (e._histT || 0) - dt; if (e._histT <= 0) { e._histT = 0.25; h.push({ x: e.pos.x, z: e.pos.z, hp: e.hp }); if (h.length > 14) h.shift(); } }
  };
}
// outgoing/incoming damage changes, reflection, tethers, marks
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (!t || !t.buffs) return hu.apply(this, arguments);
    let m = 1;
    if (src && src.buffs && stHas(src, 'blind')) m *= 0.6;
    if (stHas(t, 'frozen')) m *= 1.3;
    const co = stHas(t, 'corrode'); if (co) m *= 1 + 0.06 * co.n;
    if (stHas(t, 'mark')) m *= 1.35;
    if (src && src.team === 'e' && src.aff === 'brutal' && stHas(t, 'root')) m *= 1.15;
    const a = hu.call(this, t, dmg * m, src, o);
    const amt = typeof a === 'number' ? a : dmg * m;
    const mk = stHas(t, 'mark'); if (mk) mk.store = (mk.store || 0) + amt;
    const dm = stHas(t, 'doom'); if (dm) dm.store = (dm.store || 0) + amt;
    if (!(o && o.reaction) && src && src.team === 'e' && t.team === 'p' && amt > 0 && !t.dead) {
      // elite affixes and the family's element ride on every monster blow, melee and slams included
      const R = Math.random(), A = src.aff;
      if (A === 'venomous') stAdd(t, 'poison', 6, src, 2);
      else if (A === 'chilling') stAdd(t, 'chill', 5, src);
      else if (A === 'vampiric') try { heal(src, amt * 0.3); } catch (e) {}
      else if (A === 'cursed') stAdd(t, 'mark', 4, src);
      else if (A === 'blinding' && R < 0.3) stAdd(t, 'blind', 2, src);
      const fe = src.fam && src.fam.el, PR = { tide: 'wet', fire: 'scorch', frost: 'chill', storm: 'shock', shadow: 'dusk', radiant: 'gleam', venom: 'poison', acid: 'corrode', spirit: 'haunt' };
      if (fe && PR[fe] && Math.random() < (src.boss ? 0.5 : 0.25)) stAdd(t, PR[fe], 4, src);
    }
    // thorned elites bite the hero back
    if (!(o && o.reaction) && t.team === 'e' && t.aff === 'thorned' && src === G.P && amt > 0 && alive(src)) { hu.call(this, src, amt * 0.15, t, { reaction: true }); try { fxText(src, 'THORNS', '#7aa040'); } catch (e) {} }
    if (!(o && o.reaction)) {
      // a mirror sends part of the wound back
      if (stHas(t, 'mirror') && src && src !== t && alive(src)) { hu.call(this, src, amt * 0.4, t, { reaction: true }); try { fxText(src, 'REFLECT', '#e8f0ff'); } catch (e) {} }
      // tethered foes share
      if (stHas(t, 'tether') && t.team === 'e') for (const f of G.enemies) if (f !== t && alive(f) && stHas(f, 'tether')) { hu.call(this, f, amt * 0.5, src, { reaction: true }); }
      // a sigil repeats your hits
      if (src && stHas(src, 'echo') && src._echo && t.team === 'e') { const E = src._echo; for (const f of G.enemies) if (f !== t && alive(f) && Math.hypot(f.pos.x - E.x, f.pos.z - E.z) < E.r) { hu.call(this, f, amt * 0.4, src, { reaction: true }); try { fxBurst(center(f), hexInt(EL.arcane.c), 3, 3); } catch (e) {} } }
    }
    return a;
  };
  const he = heal;
  heal = function (e, amt) { if (e && stHas(e, 'poison')) amt *= 0.6; return he(e, amt); };
  // the blood pact doubles the next skill
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    if (sk && src && stHas(src, 'pact') && !sk._pactFree) { mult *= 2; G.timers.push({ t: 0.05, fn: () => stClear(src, 'pact') }); }
    return dh(src, tgt, mult, sk, dx, dz);
  };
}

// ===== modifiers =====
Object.assign(MODS, {
  freeze: { t: 'piles on frost until foes freeze solid' },
  rend: { t: 'opens bleeding wounds' },
  blind: { t: 'blinds foes' },
  root: { t: 'roots foes in place' },
  terror: { t: 'can terrify foes into fleeing' },
  mark: { t: 'marks foes to take more damage' },
  corrode: { t: 'corrodes armour' },
  haunt: { t: 'haunts foes with spirits that burst out' },
  toxin: { t: 'stacks poison' },
  doom: { t: 'dooms foes to suffer again what they suffered' },
  lunacy: { t: 'can drive foes mad, so they strike their own kind' },
});

// ===== elemental reactions =====
const REACT = [
  // [needs status on target, incoming element(s), name, colour, effect]
  ['wet', ['storm'], 'ELECTROCUTE', '#c0b0ff', (src, t, d) => { t.buffs.stun = Math.max(t.buffs.stun, t.boss ? 0.4 : 1.3); stClear(t, 'wet'); let n = 0; for (const f of foesOf(src)) if (f !== t && alive(f) && n < 3 && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 7) { n++; hurt(f, d * 0.6, src, { reaction: true }); f.buffs.stun = Math.max(f.buffs.stun, 0.5); try { fxBurst(center(f), 0xc0b0ff, 6, 5); } catch (e) {} } return d * 0.8; }],
  ['wet', ['frost'], 'FLASH FREEZE', '#e0f8ff', (src, t, d) => { stClear(t, 'wet'); stAdd(t, 'frozen', 2.2, src); t.buffs.stun = Math.max(t.buffs.stun, t.boss ? 0.6 : 2.2); return d * 0.4; }],
  ['scorch', ['frost', 'tide'], 'STEAM BURST', '#f0f0f0', (src, t, d) => { stClear(t, 'scorch'); for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 4.5) { hurt(f, d * 0.7, src, { reaction: true }); stAdd(f, 'blind', 2.5, src); } try { fxRing(t.pos, 4.5, 0xf0f0f0, 0.6); } catch (e) {} return 0; }],
  ['scorch', ['storm', 'arcane'], 'OVERLOAD', '#ffb060', (src, t, d) => { stClear(t, 'scorch'); for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 4) { hurt(f, d * 1.1, src, { reaction: true }); knock(f, f.pos.x - t.pos.x, f.pos.z - t.pos.z, 5); } try { fxRing(t.pos, 4, 0xffb060, 0.5); sfx('boom'); } catch (e) {} return 0; }],
  ['poison', ['fire'], 'TOXIC BLAST', '#a0e040', (src, t, d) => { const p = stHas(t, 'poison'); const n = p ? p.n : 1; for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 4.5) stAdd(f, 'poison', 6, src, n); return d * 0.5; }],
  ['frozen', ['earth', 'steel', 'sonic', 'gravity'], 'SHATTER', '#e0f8ff', (src, t, d) => { stClear(t, 'frozen'); t.buffs.stun = 0; try { fxBurst(center(t), 0xe0f8ff, 22, 9); sfx('boom'); } catch (e) {} return d * 1.5; }],
  ['dusk', ['radiant', 'lunar'], 'ECLIPSE', '#ffe0ff', (src, t, d) => { stClear(t, 'dusk'); stAdd(t, 'fear', 2.5, src); return d * 1.4; }],
  ['gleam', ['shadow', 'void'], 'ECLIPSE', '#ffe0ff', (src, t, d) => { stClear(t, 'gleam'); stAdd(t, 'fear', 2.5, src); return d * 1.4; }],
  ['bleed', ['void', 'gravity'], 'HEMORRHAGE', '#ff2a4a', (src, t, d) => { const b = stHas(t, 'bleed'); const n = b ? b.n : 1; stClear(t, 'bleed'); return (src.atk || 10) * 0.35 * n; }],
  ['wet', ['acid'], 'CAUSTIC SPREAD', '#c8f03a', (src, t, d) => { for (const f of foesOf(src)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 5) stAdd(f, 'corrode', 6, src, 2); return d * 0.3; }],
  ['shock', ['gravity'], 'IMPLOSION', '#7a68b0', (src, t, d) => { stClear(t, 'shock'); for (const f of foesOf(src)) if (f !== t && alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 8) { knock(f, t.pos.x - f.pos.x, t.pos.z - f.pos.z, 7); hurt(f, d * 0.5, src, { reaction: true }); } return d * 0.6; }],
  ['haunt', ['radiant', 'lunar'], 'EXORCISM', '#ffffff', (src, t, d) => { stClear(t, 'haunt'); try { heal(src, (src.maxHp || 100) * 0.05); } catch (e) {} return d * 0.9; }],
  ['corrode', ['tide'], 'DISSOLVE', '#d8ff6a', (src, t, d) => { const c = stHas(t, 'corrode'); return d * 0.25 * (c ? c.n : 1); }],
  ['root', ['fire'], 'KINDLING', '#ff8a3a', (src, t, d) => { stClear(t, 'root'); addDot(t, src, d * 0.5, 4, 'fire'); return d * 0.3; }],
];
function xpReact(src, t, el, d) {
  if (!el || !t || !t.buffs || G._react) return;
  const now = G.time || 0; if ((t._reactT || 0) > now) return;
  for (const R of worldReact()) {
    const need = Array.isArray(R[0]) ? R[0] : [R[0]];
    if (!R[1].includes(el) || !need.every((k) => stHas(t, k))) continue;
    G._react = true;
    try {
      const bonus = R[4](src, t, d || (src.atk || 10)) * reactMul(el, src);
      if (bonus > 0 && alive(t)) hurt(t, bonus, src, { reaction: true });
      t._reactT = now + reactCd();
      try { fxText(t, R[2], R[3], true); fxBurst(center(t), hexInt(R[3]), 14, 7); } catch (e) {}
      G.reactions = (G.reactions || 0) + 1;
      if (src === G.P && !(G.ext && G.ext.reactSeen && G.ext.reactSeen[R[2]])) { G.ext = G.ext || {}; G.ext.reactSeen = G.ext.reactSeen || {}; G.ext.reactSeen[R[2]] = 1; try { toast('New reaction discovered: ' + cap(R[2].toLowerCase()) + '!'); } catch (e) {} }
    } finally { G._react = false; }
    return;
  }
}
// on-hit: element effects, new modifiers, affixes, reactions
{
  const hf = hitFx;
  hitFx = function (src, t, dmg, sk, dx, dz) {
    hf(src, t, dmg, sk, dx, dz);
    if (!t || t.dead || t.down || !t.buffs || !src) return;
    const el = sk ? sk.el : src.weaponEl || null, mods = sk ? sk.mods : [], R = Math.random();
    // react first, against what the target already carries
    xpReact(src, t, el, dmg);
    switch (el) {
      case 'tide': stAdd(t, 'wet', 6, src); break;
      case 'fire': stAdd(t, 'scorch', 4, src); break;
      case 'frost': stAdd(t, 'chill', 5, src); break;
      case 'storm': stAdd(t, 'shock', 4, src); break;
      case 'shadow': stAdd(t, 'dusk', 4, src); break;
      case 'radiant': stAdd(t, 'gleam', 4, src); break;
      case 'blood': case 'steel': if (R < 0.35) stAdd(t, 'bleed', 5, src); break;
      case 'venom': stAdd(t, 'poison', 6, src); break;
      case 'arcane': if (R < 0.2) { const pick = ['fire', 'frost', 'storm', 'void'][Math.floor(Math.random() * 4)]; hurt(t, dmg * 0.35, src, { reaction: true }); try { fxBurst(center(t), elHex(pick), 6, 5); } catch (e) {} xpReact(src, t, pick, dmg * 0.35); } break;
      case 'sonic': if (R < 0.25) t.buffs.stun = Math.max(t.buffs.stun, t.boss ? 0.15 : 0.35); t.buffs.expose = Math.max(t.buffs.expose || 0, 2); break;
      case 'lunar': if (R < 0.3) stAdd(t, 'blind', 2.5, src); else if (R < 0.4 && !t.boss) stAdd(t, 'confuse', 2.5, src); break;
      case 'spirit': stAdd(t, 'haunt', 6, src); try { if (src.mp !== undefined && src.maxMp) src.mp = Math.min(src.maxMp, src.mp + src.maxMp * 0.02); } catch (e) {} break;
      case 'acid': stAdd(t, 'corrode', 6, src); break;
      case 'gravity': if (!t.boss) knock(t, -(dx || 0), -(dz || 0), 3); stAdd(t, 'weighted', 5, src); break;
      case 'earth': if (R < 0.4) stAdd(t, 'calcify', 6, src); break;
      default: break;
    }
    if (mods.includes('freeze')) stAdd(t, 'chill', 5, src, 2);
    if (mods.includes('rend')) stAdd(t, 'bleed', 6, src, 2);
    if (mods.includes('blind')) stAdd(t, 'blind', 3, src);
    if (mods.includes('root')) stAdd(t, 'root', 2, src);
    if (mods.includes('terror') && R < 0.35) stAdd(t, 'fear', 2.5, src);
    if (mods.includes('mark')) stAdd(t, 'mark', 5, src);
    if (mods.includes('corrode')) stAdd(t, 'corrode', 6, src, 2);
    if (mods.includes('haunt')) stAdd(t, 'haunt', 6, src);
    if (mods.includes('toxin')) stAdd(t, 'poison', 6, src, 2);
    if (mods.includes('doom') && !stHas(t, 'doom')) stAdd(t, 'doom', 5, src);
    if (mods.includes('lunacy') && R < 0.3 && !t.boss) stAdd(t, 'confuse', 3, src);
  };
}
// new elite affixes join the pool
AFFIX.push('venomous', 'chilling', 'vampiric', 'thorned', 'cursed', 'blinding');

// ===== crowd control in the AI: roots, fear, confusion =====
{
  const ea = enemyAI;
  enemyAI = function (e, dt) {
    const fe = stHas(e, 'fear'), cf = stHas(e, 'confuse'), rt = stHas(e, 'root');
    if ((fe || cf) && !(e.buffs.stun > 0)) {
      const src = (fe || cf).src || G.P;
      if (fe) { let dx = e.pos.x - src.pos.x, dz = e.pos.z - src.pos.z; const d = Math.hypot(dx, dz) || 1; if (!rt) { moveEnt(e, dx / d, dz / d, (e.spd || 4) * 0.9 * dt); e.mv = 1; } faceTo(e, dx / d, dz / d, dt * 8); e.m.atk = 0; return; }
      // confused: strike the nearest other foe
      e._cfT = (e._cfT || 0) - dt;
      let best = null, bd = 1e9; for (const f of G.enemies) if (f !== e && alive(f)) { const d = Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z); if (d < bd) { bd = d; best = f; } }
      if (best) { const dx = best.pos.x - e.pos.x, dz = best.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1; faceTo(e, dx / d, dz / d, dt * 8); if (d > 2 + best.r && !rt) { moveEnt(e, dx / d, dz / d, (e.spd || 4) * dt); e.mv = 1; } else if (e._cfT <= 0) { e._cfT = 1.1; try { quickSwing(e.m, 'melee'); } catch (er) {} hurt(best, (e.atk || 10) * 0.8, e, { reaction: true }); } }
      return;
    }
    if (rt) { const x = e.pos.x, z = e.pos.z; ea(e, dt); e.pos.x = x; e.pos.z = z; e.mv = 0; return; }
    return ea(e, dt);
  };
}

// ===== fourteen abstract skill behaviours =====
Object.assign(SHAPES, {
  boomerang: { n: list('Boomerang,Returning Edge,Glaive,Crescent Throw,Homing Disc'), cd: 7, pw: 1.3, d: 'a spinning blade thrown out and back that cuts every foe on both legs of its flight' },
  ricochet: { n: list('Ricochet,Rebound,Skipping Stone,Bouncing Bolt,Carom'), cd: 8, pw: 1.15, d: 'a shot that bounces from foe to foe, up to five times, gaining force with each hit' },
  deathmark: { n: list('Death Mark,Hunter’s Brand,Doomsign,Execution Mark,Target'), cd: 14, pw: 0.6, d: 'brands the foe in front of you: it takes 35% more damage, and when the mark fades it bursts for part of everything it suffered' },
  transpose: { n: list('Transposition,Swap,Switchstep,Exchange,Mirror Shift'), cd: 12, pw: 1.2, d: 'you trade places with the foe you aim at, leaving it stunned where you stood' },
  mirror: { n: list('Mirror Ward,Reflection,Silver Skin,Looking Glass,Retort'), cd: 20, pw: 1, d: 'for six seconds, 40% of every wound you take is reflected at the attacker' },
  rewind: { n: list('Rewind,Second Chance,Backstep in Time,Undo,Hourglass'), cd: 28, pw: 1, d: 'snaps you back to where you stood three seconds ago, restoring the health you had then' },
  prism: { n: list('Prism Shot,Splitting Ray,Refraction,Shardburst,Fracture Bolt'), cd: 9, pw: 1.6, d: 'a bolt that splits into three shards on its first hit, each seeking another foe' },
  snare: { n: list('Rune Snares,Bear Traps,Binding Glyphs,Tripwires,Grasping Runes'), cd: 14, pw: 1.1, d: 'scatters three runes ahead of you; the first foe to cross each is rooted and wounded' },
  tether: { n: list('Soul Tether,Shared Fate,Chain of Woe,Linked Doom,Web of Pain'), cd: 16, pw: 0.7, d: 'binds up to five nearby foes together: half of any wound one suffers is shared with all of them' },
  beam: { n: list('Channelled Ray,Searing Beam,Sustained Lance,Ray of Ruin,Focus Beam'), cd: 13, pw: 0.42, d: 'a beam you sweep with your aim for two seconds, burning every foe along it' },
  pact: { n: list('Blood Pact,Sacrifice,Price of Power,Crimson Bargain,Offering'), cd: 18, pw: 1, d: 'pay 15% of your health; your next skill within eight seconds strikes twice as hard' },
  echo: { n: list('Echo Sigil,Resonance Circle,Repeating Glyph,Ringing Ward,Afterimage'), cd: 18, pw: 0.4, d: 'a sigil on the ground: for six seconds, every blow you land also strikes the foes standing inside it' },
  cascade: { n: list('Cascade,Fission Orb,Chain Reaction,Splitting Star,Clusterbomb'), cd: 12, pw: 1.4, d: 'an orb that bursts into three smaller orbs, which each burst again' },
  doom: { n: list('Doom,Sentence,Last Rites,Inevitable End,Reckoning'), cd: 15, pw: 0.5, d: 'dooms every foe around you: when doom ends, each suffers again a third of all it took' },
});
Object.assign(SHAPE_ANIM, { boomerang: 'shoot', ricochet: 'shoot', deathmark: 'cast', transpose: 'cast', mirror: 'cast', rewind: 'cast', prism: 'shoot', snare: 'slam', tether: 'cast', beam: 'cast', pact: 'cast', echo: 'slam', cascade: 'cast', doom: 'cast' });
['boomerang', 'ricochet', 'deathmark', 'transpose', 'prism', 'snare', 'tether', 'beam', 'echo', 'cascade', 'doom'].forEach((s) => DMG_SHAPES.add(s));
const XP_W = {
  martial: { boomerang: 2, transpose: 1, pact: 1.5, mirror: 1 }, tank: { mirror: 3, tether: 1.5, snare: 1, echo: 1 }, ranged: { ricochet: 3, prism: 2.5, snare: 2, boomerang: 1.5, deathmark: 1.5 },
  arcane: { beam: 3, cascade: 3, prism: 1.5, rewind: 1, doom: 1.5, echo: 1 }, divine: { beam: 2, mirror: 1.5, rewind: 1.5, echo: 1 }, shadow: { deathmark: 3, transpose: 2.5, doom: 2, tether: 1.5, pact: 1 },
  nature: { snare: 2.5, tether: 2, cascade: 1, echo: 1.5 }, support: { echo: 2.5, rewind: 2, tether: 1.5, mirror: 1.5 },
};
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (!sk || !cls) return sk;
    const r = new RNG(sk.seed + 12011);
    // an exotic element now and then
    const we = XEL_W[cls.arch];
    if (we && r.chance(0.14)) {
      const ne = weighted(r, we), old = sk.el;
      sk.el = ne;
      if (EL[old] && sk.name) for (const a of EL[old].adj) if (sk.name.startsWith(a + ' ')) { sk.name = sk.base = r.pick(EL[ne].adj) + sk.name.slice(a.length); break; }
    }
    if (slot === 0) return sk;
    const w = XP_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.28 : 0.22)) {
      const shape = weighted(r, w);
      if (used && used.shapes && used.shapes.has(shape)) return sk;
      if (used && used.shapes) used.shapes.add(shape);
      reshapeSkill(sk, cls, shape, r);
    }
    return sk;
  };
}
const xpT = (sk) => 1 + ((sk.tier || 1) - 1) * 0.2;
function xpTarget(c, aim, range) {
  const [fx, fz] = xsAimDir(c, aim); let best = null, bs = -1e9;
  for (const t of foesOf(c)) { if (!alive(t)) continue; const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; if (d > range) continue; const s = (dx * fx + dz * fz) / d * 10 - d * 0.3; if (s > bs) { bs = s; best = t; } }
  return best;
}
function xpOrb(col, s) { let m = null; try { m = xsMesh(GEO.ico, col); m.scale.set(s, s, s); } catch (e) { m = null; } return m; }
const XP_CAST = {
  boomerang(c, sk, dir, aim) {
    const [fx, fz] = xsAimDir(c, aim), col = elHex(sk.el), ox = c.pos.x, oz = c.pos.z, L = 15, hitA = new Set(), hitB = new Set(), m = xpOrb(col, 0.5);
    if (m) m.scale.set(0.9, 0.12, 0.9);
    dvAdd({ life: 1.3, end() { xsDrop(m); }, tick(dt, o) {
      if (c.dead || c.down) return;
      const k = o.t / o.life, out = k < 0.5, u = out ? k * 2 : 2 - k * 2, bx = out ? ox : c.pos.x, bz = out ? oz : c.pos.z;
      const x = bx + fx * L * u, z = bz + fz * L * u, y = groundY(x, z) + 1.2;
      if (m) { m.position.set(x, y, z); m.rotation.y += dt * 25; }
      const H = out ? hitA : hitB;
      for (const t of xsNear(c, x, z, 1.4 * xsWide(sk))) { if (H.has(t)) continue; H.add(t); dealHit(c, t, sk.power * xpT(sk), sk, fx, fz); }
    } });
    sfx('shoot'); return true;
  },
  ricochet(c, sk, dir, aim) {
    const col = elHex(sk.el), hit = new Set(); let cur = xpTarget(c, aim, 22); if (!cur) return false;
    let from = center(c), n = 0;
    const hop = () => {
      if (!cur || !alive(cur) || c.dead || n >= 5) return;
      const to = center(cur); try { fxBeam(from, to, col); } catch (e) { fxBurst(to, col, 5, 4); }
      hit.add(cur); dealHit(c, cur, sk.power * xpT(sk) * (1 + n * 0.15), sk, 0, 0); n++; from = to;
      let next = null, bd = 10; for (const t of foesOf(c)) if (alive(t) && !hit.has(t)) { const d = Math.hypot(t.pos.x - cur.pos.x, t.pos.z - cur.pos.z); if (d < bd) { bd = d; next = t; } }
      cur = next; if (cur) G.timers.push({ t: 0.12, fn: hop });
    };
    hop(); sfx('shoot'); return true;
  },
  deathmark(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 24); if (!t) return false;
    stAdd(t, 'mark', 6 + ((sk.tier || 1) - 1), c); try { fxRing(t.pos, 1.6, 0xff5a5a, 0.8); } catch (e) {} dealHit(c, t, sk.power, sk, 0, 0); sfx('cast'); return true;
  },
  transpose(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 20); if (!t || t.boss) return false;
    const cx = c.pos.x, cz = c.pos.z;
    try { fxBurst(center(c), elHex(sk.el), 14, 6); fxBurst(center(t), elHex(sk.el), 14, 6); } catch (e) {}
    c.pos.x = t.pos.x; c.pos.z = t.pos.z; t.pos.x = cx; t.pos.z = cz; xsClamp(c); xsClamp(t);
    t.buffs.stun = Math.max(t.buffs.stun, 1.2); dealHit(c, t, sk.power * xpT(sk), sk, 0, 0);
    if (c === G.P) c.inv = Math.max(c.inv || 0, 0.4); sfx('cast'); return true;
  },
  mirror(c, sk) {
    for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) < (c === f ? 1 : 8 * xsWide(sk))) stAdd(f, 'mirror', 6 + ((sk.tier || 1) - 1), c);
    try { fxRing(c.pos, 2.5, 0xe8f0ff, 0.6); fxBurst(center(c), 0xe8f0ff, 16, 5); } catch (e) {}
    sfx('cast'); return true;
  },
  rewind(c, sk) {
    const h = c._hist; if (!h || h.length < 4) return false;
    const s = h[Math.max(0, h.length - 12)];
    try { fxBurst(center(c), elHex(sk.el), 16, 6); } catch (e) {}
    c.pos.x = s.x; c.pos.z = s.z; xsClamp(c); c.hp = Math.max(c.hp, Math.min(c.maxHp, s.hp)); c.buffs.dots = []; for (const k of ['bleed', 'poison', 'chill', 'root', 'blind']) stClear(c, k);
    try { fxRing(c.pos, 2.4, elHex(sk.el), 0.6); fxText(c, 'REWOUND', '#d58cff'); } catch (e) {}
    if (c === G.P) c.inv = Math.max(c.inv || 0, 0.6); sfx('level'); return true;
  },
  prism(c, sk, dir, aim) {
    const t = xpTarget(c, aim, 24); if (!t) return false;
    const col = elHex(sk.el); try { fxBeam(center(c), center(t), col); } catch (e) {}
    dealHit(c, t, sk.power * xpT(sk), sk, 0, 0);
    const others = foesOf(c).filter((f) => f !== t && alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 10).slice(0, 3);
    others.forEach((f, i) => G.timers.push({ t: 0.1 + i * 0.05, fn: () => { if (!alive(f)) return; try { fxBeam(center(t), center(f), col); } catch (e) {} dealHit(c, f, sk.power * 0.55 * xpT(sk), sk, 0, 0); } }));
    sfx('shoot'); return true;
  },
  snare(c, sk, dir, aim) {
    const [fx, fz] = xsAimDir(c, aim), col = elHex(sk.el);
    for (let i = -1; i <= 1; i++) {
      const a = Math.atan2(fz, fx) + i * 0.5, x = c.pos.x + Math.cos(a) * 7, z = c.pos.z + Math.sin(a) * 7;
      try { runeCircle(x, z, 1.6, col, 12); } catch (e) {}
      dvAdd({ life: 12, tick(dt, o) { if (o.done || c.dead) return; for (const t of xsNear(c, x, z, 1.7)) { o.done = true; stAdd(t, 'root', 2.5, c); dealHit(c, t, sk.power * xpT(sk), sk, 0, 0); try { fxBurst({ x, y: groundY(x, z) + 0.5, z }, col, 14, 6); fxText(t, 'SNARED', '#c8a060'); } catch (e) {} sfx('hit'); o.t = o.life; break; } } });
    }
    sfx('cast'); return true;
  },
  tether(c, sk) {
    const ts = foesOf(c).filter((t) => alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 14 * xsWide(sk)).slice(0, 5); if (ts.length < 2) return false;
    for (const t of ts) { stAdd(t, 'tether', 6 + ((sk.tier || 1) - 1), c); dealHit(c, t, sk.power, sk, 0, 0); }
    try { for (let i = 1; i < ts.length; i++) fxBeam(center(ts[i - 1]), center(ts[i]), 0x9affe0); } catch (e) {}
    sfx('cast'); return true;
  },
  beam(c, sk) {
    const col = elHex(sk.el);
    dvAdd({ life: 2, acc: 0, tick(dt, o) {
      if (c.dead || c.down) { o.t = o.life; return; }
      o.acc += dt; const [fx, fz] = fwdOf(c.yaw), L = 18, from = center(c), to = { x: from.x + fx * L, y: from.y, z: from.z + fz * L };
      if (Math.random() < 0.6) try { fxBeam(from, to, col); } catch (e) {}
      if (o.acc < 0.2) return; o.acc = 0;
      for (const t of foesOf(c)) { if (!alive(t)) continue; const wx = t.pos.x - c.pos.x, wz = t.pos.z - c.pos.z, u = wx * fx + wz * fz; if (u < 0 || u > L) continue; if (Math.abs(wx * fz - wz * fx) < 1.3 * xsWide(sk) + t.r) dealHit(c, t, sk.power * xpT(sk), sk, fx, fz); }
    } });
    sfx('cast'); return true;
  },
  pact(c, sk) {
    const cost = (c.maxHp || 100) * 0.15; if (c.hp <= cost + 1) return false;
    c.hp -= cost; stAdd(c, 'pact', 8, c);
    try { fxText(c, '-' + Math.round(cost), '#ff3a5a'); fxBurst(center(c), 0xff3a5a, 16, 5); } catch (e) {}
    sfx('cast'); return true;
  },
  echo(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 9), R = 5 * xsWide(sk);
    c._echo = { x: p.x, z: p.z, r: R }; stAdd(c, 'echo', 6 + ((sk.tier || 1) - 1), c);
    try { runeCircle(p.x, p.z, R, elHex(sk.el), 6); } catch (e) {}
    sfx('cast'); return true;
  },
  cascade(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 13), col = elHex(sk.el);
    const burst = (x, z, gen, pw) => {
      if (c.dead) return; const R = 3.4 - gen * 0.8;
      try { fxRing({ x, y: groundY(x, z), z }, R, col, 0.4); fxBurst({ x, y: groundY(x, z) + 0.6, z }, col, 12 - gen * 3, 6); } catch (e) {}
      for (const t of xsNear(c, x, z, R)) dealHit(c, t, pw, sk, 0, 0);
      if (gen < 2) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = 3 + Math.random() * 2; G.timers.push({ t: 0.35, fn: () => burst(x + Math.cos(a) * d, z + Math.sin(a) * d, gen + 1, pw * 0.5) }); }
    };
    G.timers.push({ t: 0.25, fn: () => burst(p.x, p.z, 0, sk.power * xpT(sk)) }); sfx('cast'); return true;
  },
  doom(c, sk) {
    const ts = xsNear(c, c.pos.x, c.pos.z, 9 * xsWide(sk)); if (!ts.length) return false;
    for (const t of ts) { stAdd(t, 'doom', 5, c); dealHit(c, t, sk.power, sk, 0, 0); }
    try { fxRing(c.pos, 9 * xsWide(sk), 0x6a3a8a, 0.7); } catch (e) {}
    sfx('cast'); return true;
  },
};
Object.assign(NEW_CAST, XP_CAST);
// allies use the new behaviours sensibly
{
  const un = useNewSkill;
  const RANGE = { boomerang: 14, ricochet: 20, deathmark: 22, transpose: 18, prism: 22, snare: 12, tether: 13, beam: 16, echo: 10, cascade: 16, doom: 8 };
  useNewSkill = function (a, sk, i) {
    if (!XP_CAST[sk.shape]) return un(a, sk, i);
    if (sk.shape === 'rewind') { if (a.hp > a.maxHp * 0.4) return false; a.cds[i] = sk.cd; return castSkill(a, sk); }
    if (sk.shape === 'mirror' || sk.shape === 'pact') { if (stHas(a, sk.shape) || (sk.shape === 'pact' && a.hp < a.maxHp * 0.6)) return false; if (!foesOf(a).some((t) => alive(t) && Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z) < 12)) return false; a.cds[i] = sk.cd; return castSkill(a, sk); }
    const t = pickTarget(a); if (!t) return false;
    const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z); if (d > (RANGE[sk.shape] || 15)) return false;
    a.cds[i] = sk.cd; faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1);
    try { quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast'); } catch (e) {}
    castSkill(a, sk, dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t), { x: t.pos.x, z: t.pos.z });
    return true;
  };
}
// skill tooltips mention what the element does
{
  const EL_TXT = { arcane: 'Arcane hits sometimes erupt in a random element.', sonic: 'Sonic hits daze and expose.', lunar: 'Lunar hits can blind.', spirit: 'Spirit hits haunt foes and restore your mana.', acid: 'Acid hits corrode armour.', gravity: 'Gravity hits drag foes and weigh them down until they are rooted.', tide: 'Tide soaks foes.', fire: 'Fire scorches foes.', frost: 'Frost chills foes until they freeze.', storm: 'Storm shocks foes.', venom: 'Venom stacks poison.', shadow: 'Shadow dusks foes.', radiant: 'Radiant makes foes gleam.' };
  const sd = skillDesc;
  skillDesc = function (sk) { let t = sd(sk); if (EL_TXT[sk.el]) t += ' ' + EL_TXT[sk.el]; return t; };
}
// the party's own ailments on the HUD
{
  const tp = tickPlayerBuffs;
  tickPlayerBuffs = function (P, dt) {
    const before = G.buffHudT; tp(P, dt);
    if (G.buffHudT !== 0.25 || before === 0.25) return;
    try {
      const S = P.buffs && P.buffs.st; if (!S) return; const el = $('bufbar'); if (!el) return;
      let h = ''; for (const k in S) if (S[k].t > 0 && STAT[k]) h += '<span style="border-color:' + STAT[k].c + ';color:' + STAT[k].c + '">' + STAT[k].n + (STAT[k].max ? ' ×' + S[k].n : '') + ' ' + Math.ceil(S[k].t) + '</span>';
      if (h) el.innerHTML += h;
    } catch (e) {}
  };
}
