// ---------- p109: backlog tranche 4 — fifteen elite affixes, three pack variations (carrion swarms, hollow husks,
// statue sentinels) and six more boss mutations (Furnace Heart, Ice Carapace, Eclipse Cycle, Hemorrhage Titan,
// Mirror Queen, Doom Clock) ----------

AFFIX.push('runewarded', 'soulbound', 'rallying', 'phasing', 'gravecaller', 'molten', 'anchored', 'unstable', 'dreadful', 'hexer', 'sundering', 'weightbearer', 'catalyst', 'glutton', 'echoing');
const AFF_TXT = {
  venomous: 'its blows poison', chilling: 'its blows chill', vampiric: 'it drinks from its blows', thorned: 'hitting it hurts', cursed: 'its blows mark you', blinding: 'its blows can blind',
  plaguebearer: 'it bursts into a plague cloud on death', splitting: 'it splits in two on death', runewarded: 'three rune shields block ailments; each new element breaks one', soulbound: 'bound to a partner; kill one and the other rages',
  rallying: 'it speeds and strengthens nearby monsters', phasing: 'it blinks behind its target', gravecaller: 'it raises the dead', molten: 'it leaves burning ground', anchored: 'cannot be moved, rooted or weighed down',
  unstable: 'it explodes on death, hurting everything', dreadful: 'it fills heroes nearby with dread', hexer: 'it cleanses its allies and throws the curse at you', sundering: 'its blows sunder your armour',
  weightbearer: 'its blows weigh you down', catalyst: 'reactions on it splash back on heroes', glutton: 'it eats its ailments to heal', echoing: 'its blows strike twice',
};
// affixes that guard against ailments and movement
{
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) {
    if (t && t.aff === 'runewarded' && (t._runes === undefined ? 3 : t._runes) > 0 && STAT[k] && !['tether', 'challenge'].includes(k)) return null;
    if (t && t.aff === 'anchored' && (k === 'root' || k === 'weighted' || k === 'hanged')) return null;
    return sa(t, k, dur, src, n);
  };
  const kn = knock;
  knock = function (t, dx, dz, f) { if (t && t.aff === 'anchored') return; return kn(t, dx, dz, f); };
}
// affix effects in combat
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (!t || !t.buffs || t.dead || t.down) return hu.apply(this, arguments);
    o = o || {};
    if (src && src._rallyT > (G.time || 0)) dmg *= 1.1;
    // runewarded: a new element breaks a rune
    if (t.aff === 'runewarded' && src && !o.reaction) { if (t._runes === undefined) { t._runes = 3; t._runeEls = new Set(); } const el = src._lastEl; if (el && t._runes > 0 && !t._runeEls.has(el)) { t._runeEls.add(el); t._runes--; try { fxText(t, t._runes ? 'RUNE BROKEN (' + t._runes + ')' : 'WARDS DOWN', '#a0c8ff', true); fxRing(t.pos, 1.5, 0xa0c8ff, 0.4); } catch (e) {} } }
    const a = hu.call(this, t, dmg, src, o), amt = typeof a === 'number' ? a : dmg;
    if (src && src.team === 'e' && t.team === 'p' && amt > 0 && !o.reaction) {
      if (src.aff === 'sundering') stAdd(t, 'sunder', 8, src);
      else if (src.aff === 'weightbearer') stAdd(t, 'weighted', 5, src);
      else if (src.aff === 'molten') stAdd(t, 'scorch', 4, src);
      else if (src.aff === 'echoing') G.timers.push({ t: 0.6, fn: () => { if (alive(t) && alive(src)) { hu(t, amt * 0.5, src, { reaction: true }); try { fxText(t, 'ECHO', '#c8a0ff'); } catch (e) {} } } });
    }
    if (t.aff === 'catalyst' && o.reaction && amt > 0 && !o._cat) for (const f of [G.P].concat(G.allies)) if (alive(f) && Math.hypot(f.pos.x - t.pos.x, f.pos.z - t.pos.z) < 4) hu.call(this, f, amt * 0.3, t, { reaction: true, _cat: true });
    return a;
  };
  const kl = kill;
  kill = function (e, src) {
    const was = e && !e.dead && !e.down; kl(e, src);
    if (!was || !e.dead || e.team !== 'e') return;
    if (e.aff === 'unstable') { try { fxRing(e.pos, 4, 0xffb060, 0.5); fxText(e, 'OVERLOAD', '#ffb060', true); sfx('boom'); } catch (er) {} for (const f of [G.P].concat(G.allies, G.enemies)) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 4 + f.r) hurt(f, (e.atk || 10) * 1.1, e, { reaction: true }); }
    if (e.aff === 'soulbound' && e._partner && alive(e._partner)) { const p = e._partner; p.spd *= 1.3; p.atk *= 1.3; try { fxText(p, 'GRIEF-MAD', '#ff5a5a', true); } catch (er) {} }
  };
}
{
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (e.team !== 'e' || !e.aff || e.dead || e.down || G.state !== 'combat') return;
    const A = e.aff, now = G.time || 0;
    e._afT = (e._afT || 0) - dt;
    if (!e._afInit) {
      e._afInit = true;
      if (A === 'anchored') e.def *= 1.2;
      if (A === 'phasing') e._phT = 6; if (A === 'gravecaller') e._gcT = 12; if (A === 'hexer') e._hxT = 8; if (A === 'glutton') e._glT = 5;
    }
    if (A === 'unstable' && !stHas(e, 'shock')) stAdd(e, 'shock', 3, G.P);
    if (e._afT > 0) return; e._afT = 0.5;
    const heroes = [G.P].concat(G.allies).filter(alive);
    if (A === 'rallying') { for (const f of G.enemies) if (f !== e && alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 8) { f.buffs.frenzy = Math.max(f.buffs.frenzy || 0, 0.7); f._rallyT = now + 0.7; } }
    else if (A === 'dreadful') { for (const f of heroes) if (Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 6) { e._drA = (e._drA || 0) + 0.5; if (e._drA >= 1) { e._drA = 0; stAdd(f, 'dread', 6, e); } } }
    else if (A === 'molten') { const x = e.pos.x, z = e.pos.z; if (Math.random() < 0.5) try { fxBurst({ x, y: groundY(x, z) + 0.2, z }, 0xff6a2a, 3, 2); } catch (er) {} dvAdd({ life: 3, acc: 0, tick(d, o) { o.acc += d; if (o.acc < 0.5) return; o.acc = 0; for (const f of [G.P].concat(G.allies)) if (alive(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < 1.4) { hurt(f, (e.atk || 10) * 0.08, e, { reaction: true }); stAdd(f, 'scorch', 3, e); } } }); }
    else if (A === 'phasing') { e._phT -= 0.5; const t = e.ai && e.ai.tgt; if (e._phT <= 0 && t && alive(t) && !(e.buffs.stun > 0)) { e._phT = 6; const [fx, fz] = fwdOf(t.yaw || 0); try { fxBurst(center(e), 0x9a7aff, 14, 6); } catch (er) {} e.pos.x = t.pos.x - fx * 2.2; e.pos.z = t.pos.z - fz * 2.2; try { clampEnt(e); fxBurst(center(e), 0x9a7aff, 14, 6); } catch (er) {} hurt(t, (e.atk || 10) * 1.3, e, {}); } }
    else if (A === 'gravecaller') { e._gcT -= 0.5; if (e._gcT <= 0) { e._gcT = 12; const C = (G._corpses || []).filter((k) => k.t > now && Math.hypot(k.x - e.pos.x, k.z - e.pos.z) < 10); const k = C[0]; if (k) { G._corpses.splice(G._corpses.indexOf(k), 1); try { const mn = makeEnemy(e.fam, Math.max(1, e.level - 2), { minion: true, k: 70 }); mn.maxHp = mn.hp = k.maxHp * 0.4; mn.name = 'Risen ' + (e.fam.name || ''); mn.pos.set(k.x, 0, k.z); clampEnt(mn); G.enemies.push(mn); G.combatGroup.add(mn.mesh); if (mn.bar) G.combatGroup.add(mn.bar); fxBurst(center(mn), 0x8a7a60, 18, 6); fxText(mn, 'RISEN', '#d8d0b8'); } catch (er) {} } } }
    else if (A === 'hexer') { e._hxT -= 0.5; if (e._hxT <= 0) { e._hxT = 8; const taken = []; for (const f of G.enemies) if (alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 10) for (const k of CLEANSABLE) { const s = stHas(f, k); if (s) { taken.push([k, s.n || 1]); s.t = 0; s.n = 0; } } let best = null, bd = 1e9; for (const f of heroes) { const d = Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z); if (d < bd) { bd = d; best = f; } } if (taken.length && best) { const [k, n] = taken[Math.floor(Math.random() * taken.length)]; stAdd(best, k, 6, e, n); try { fxBeam(center(e), center(best), 0x8a4aa0); fxText(e, 'HEX', '#c080e0', true); } catch (er) {} } } }
    else if (A === 'glutton') { e._glT -= 0.5; if (e._glT <= 0) { e._glT = 5; let n = 0; for (const k of CLEANSABLE) { const s = stHas(e, k); if (s) { s.t = 0; s.n = 0; n++; } } if (n) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05 * n); try { fxText(e, 'FEEDS ×' + n, '#a0e060', true); } catch (er) {} } } }
  };
}
// pack variations and soulbound pairs, decided when a wave spawns
{
  const sw = spawnWave;
  spawnWave = function () {
    const n0 = G.enemies.length; const r = sw.apply(this, arguments);
    const fresh = G.enemies.slice(n0).filter((e) => !e.dead);
    // soulbound elites find a partner
    for (const e of fresh) if (e.aff === 'soulbound' && !e._partner) { const p = fresh.find((f) => f !== e && !f._partner && !f.boss); if (p) { e._partner = p; p._partner = e; stAdd(e, 'tether', 9999, G.P); stAdd(p, 'tether', 9999, G.P); } }
    const pk = G.encPack; if (!pk || pk.boss || pk.enc || G.waveI > 0 || fresh.some((e) => e.boss || e.hero || e.colossal)) return r;
    let h = 0; const s = String(pk.id || '') + (G.seed || ''); for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; h = Math.abs(h) % 100;
    if (h < 9 && fresh.length) {
      // carrion swarm: many weak copies of one family
      const base = fresh[0], want = 8 + (h % 5);
      for (const e of fresh) { e.maxHp *= 0.2; e.hp = e.maxHp; e.atk *= 0.4; }
      for (let i = fresh.length; i < want; i++) try { const mn = makeEnemy(base.fam, base.level, { k: 80 + i }); mn.maxHp = mn.hp = mn.maxHp * 0.2; mn.atk *= 0.4; const a = Math.random() * TAU, rr = 6 + Math.random() * 8; mn.pos.set(Math.cos(a) * rr, 0, -Math.abs(Math.sin(a) * rr)); clampEnt(mn); G.enemies.push(mn); G.combatGroup.add(mn.mesh); if (mn.bar) G.combatGroup.add(mn.bar); } catch (er) {}
      try { banner('Carrion Swarm', 'Many, weak, hungry. Area attacks shine here.', 2600); } catch (er) {}
    } else if (h < 17) {
      for (const e of fresh) e._husk = true;
      const el = fresh[0] && fresh[0].fam && fresh[0].fam.el;
      try { banner('Hollow Husks', 'Immune to ' + ((EL[el] && EL[el].n) || 'their own element') + ', and weak to its opposite.', 2600); } catch (er) {}
    } else if (h < 23) {
      for (const e of fresh) { const S = stOf(e); S.petrify = { t: 30, n: 1, src: G.P, sentinel: true }; e.buffs.stun = 30; e._sentinel = true; }
      try { banner('Statue Sentinels', 'Stone until you come close. Crumble them while they sleep.', 2600); } catch (er) {}
    }
    return r;
  };
  const OPP = { fire: 'frost', frost: 'fire', storm: 'earth', earth: 'storm', shadow: 'radiant', radiant: 'shadow', venom: 'radiant', blood: 'radiant', void: 'radiant', tide: 'storm', steel: 'acid' };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (t && t._husk && src && src._lastEl && t.fam) { if (src._lastEl === t.fam.el) { dmg = 0; if (Math.random() < 0.3) try { fxText(t, 'IMMUNE', '#888888'); } catch (e) {} } else if (src._lastEl === OPP[t.fam.el]) dmg *= 1.5; }
    // sleeping sentinels take crumble damage only
    if (t && t._sentinel && stHas(t, 'petrify') && !(o && o.reaction)) dmg *= 0.05;
    return hu.call(this, t, dmg, src, o);
  };
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (!e._sentinel || e.dead) return;
    const ps = stHas(e, 'petrify');
    if (!ps) { e._sentinel = false; e.buffs.stun = Math.min(e.buffs.stun || 0, 0.3); return; }
    if ([G.P].concat(G.allies).some((f) => alive(f) && Math.hypot(f.pos.x - e.pos.x, f.pos.z - e.pos.z) < 5)) { ps.t = 0; e._sentinel = false; e.buffs.stun = 0.3; try { fxText(e, 'AWAKENS', '#c8c0a8', true); } catch (er) {} }
  };
}

// ===== six more boss mutations =====
{
  const MUTS = ['drowned', 'penitent', 'furnace', 'carapace', 'eclipse', 'hemorrhage', 'mirror', 'doomclock', null, null];
  const MUT_TXT = {
    furnace: 'Furnace Heart: three kilns keep it burning and shielded. Quench it with Steam Bursts (frost or tide on its scorch).',
    carapace: 'Ice Carapace: below half health its shell shrugs off 90% of damage. Freeze it, then Shatter it.',
    eclipse: 'Eclipse Cycle: it turns from day to night every 20 seconds. Strike day with shadow and night with radiant to Eclipse it.',
    hemorrhage: 'Hemorrhage Titan: it bleeds itself for strength. Void or gravity on its wounds sets off a Hemorrhage that staggers it.',
    mirror: 'Mirror Queen: she reflects the element that hit her last. Switch elements to break the mirror.',
    doomclock: 'Doom Clock: every 20 seconds it dooms the whole party. Mending cleanses doom.',
  };
  bossMut = function (e) {
    if (!e || !e.boss) return null; if (e._mut !== undefined) return e._mut;
    let h = 0; const s = (e.name || '') + (G.seed || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    e._mut = MUTS[Math.abs(h) % MUTS.length]; return e._mut;
  };
  const wrapRow = (name, fn) => { for (const R of REACT) if (R[2] === name) { const f0 = R[4]; R[4] = (src, t, d) => { const r = f0(src, t, d); fn(src, t, d); return r; }; } };
  wrapRow('STEAM BURST', (src, t) => { if (t._mut === 'furnace' && t._kilns > 0) { t._kilns--; try { fxText(t, t._kilns ? 'KILN QUENCHED (' + t._kilns + ' left)' : 'THE FURNACE DIES', '#c0e0ff', true); } catch (e) {} if (!t._kilns) stAdd(t, 'blind', 6, src); } });
  wrapRow('SHATTER', (src, t) => { if (t._mut === 'carapace') { t._caraBreak = (G.time || 0) + 10; try { fxText(t, 'CARAPACE BROKEN', '#e0f8ff', true); } catch (e) {} } });
  wrapRow('ECLIPSE', (src, t) => { if (t._mut === 'eclipse') { t.buffs.stun = Math.max(t.buffs.stun || 0, 1.5); try { fxText(t, 'CAST BROKEN', '#ffe0ff', true); } catch (e) {} } });
  wrapRow('HEMORRHAGE', (src, t) => { if (t._mut === 'hemorrhage') { t.buffs.stun = Math.max(t.buffs.stun || 0, 1); try { fxText(t, 'STAGGERED', '#ff2a4a', true); } catch (e) {} } });
  const ub = updateBuffs;
  updateBuffs = function (e, dt) {
    ub(e, dt);
    if (!e.boss || e.dead || G.state !== 'combat') return;
    const m = bossMut(e); if (!MUT_TXT[m]) return;
    const now = G.time || 0;
    if (!e._mutInit) { e._mutInit = true; try { toast(MUT_TXT[m]); } catch (er) {} if (m === 'furnace') e._kilns = 3; if (m === 'eclipse') { e._ecT = 0; e._day = true; } if (m === 'doomclock') e._dcT = 20; if (m === 'hemorrhage') e._hmT = 2; }
    if (m === 'furnace' && e._kilns > 0 && !stHas(e, 'scorch')) stAdd(e, 'scorch', 2, G.P);
    if (m === 'eclipse') { e._ecT -= dt; if (e._ecT <= 0) { e._ecT = 20; e._day = !e._day; try { fxText(e, e._day ? 'DAY' : 'NIGHT', e._day ? '#ffe58a' : '#8a63c8', true); } catch (er) {} } if (e._day) { if (!stHas(e, 'gleam')) stAdd(e, 'gleam', 2, G.P); } else if (!stHas(e, 'dusk')) stAdd(e, 'dusk', 2, G.P); }
    if (m === 'hemorrhage') { e._hmT -= dt; if (e._hmT <= 0) { e._hmT = 2; const b = stHas(e, 'bleed'); if (!b || b.n < 8) { const S = stOf(e); const s = S.bleed || (S.bleed = { t: 0, n: 0, src: null }); s.t = 10; s.n = Math.min(8, (b ? b.n : 0) + 1); s.src = null; } } }
    if (m === 'doomclock') { e._dcT -= dt; if (e._dcT <= 0) { e._dcT = 20; try { fxText(e, 'THE CLOCK STRIKES', '#6a3a8a', true); toast('The Doom Clock strikes: you are doomed. Cleanse it with a Mending!'); } catch (er) {} for (const f of [G.P].concat(G.allies)) if (alive(f)) stAdd(f, 'doom', 6, e); } }
  };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    if (t && t.boss && t._mut && !(o && o._mir)) {
      const m = t._mut, now = G.time || 0;
      if (m === 'furnace' && t._kilns > 0) dmg *= 0.3;
      if (m === 'carapace' && t.hp < t.maxHp * 0.5 && !((t._caraBreak || 0) > now)) dmg *= 0.1;
      if (m === 'mirror' && src && src !== t && !(o && o.reaction)) { const el = src._lastEl || 'steel'; if (t._mirEl && el !== t._mirEl) { t._mirBreak = now + 2; try { fxText(t, 'MIRROR CRACKS', '#e8f0ff'); } catch (e) {} } else if (t._mirEl === el && !((t._mirBreak || 0) > now) && alive(src)) { hu.call(this, src, dmg * 0.4, t, { reaction: true, _mir: true }); } t._mirEl = el; }
    }
    if (src && src.boss && src._mut === 'hemorrhage') { const b = stHas(src, 'bleed'); if (b) dmg *= 1 + 0.05 * b.n; }
    return hu.call(this, t, dmg, src, o);
  };
}
// elite tooltips: the name plate shows what the affix does for the first sighting
{
  const mk = makeEnemy;
  makeEnemy = function (fam, level, o) {
    const e = mk(fam, level, o);
    if (e && e.aff && AFF_TXT[e.aff] && !(G.ext && G.ext.affSeen && G.ext.affSeen[e.aff]) && G.state === 'combat') { G.ext = G.ext || {}; G.ext.affSeen = G.ext.affSeen || {}; G.ext.affSeen[e.aff] = 1; try { toast(cap(e.aff) + ' elite: ' + AFF_TXT[e.aff] + '.'); } catch (er) {} }
    return e;
  };
}
// word tables for the newest elements
Object.assign(ELPRE, { bone: list('Bone,Marrow,Ossuary'), ash: list('Ash,Pyre,Cinder'), dream: list('Dream,Slumber,Nightmare') });
for (const k of Object.keys(EL)) if (!ELPRE[k]) ELPRE[k] = list(EL[k].n);
