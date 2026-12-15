// ---------- gear affixes: rarity brings powers, the name says what kind; level cap 60 balance ----------
// Every generated item already has a quality q (0 Worn … 7 Mythic) and a name. Affixes are derived from the item itself
// (name, level, quality, base numbers) with their own RNG, so no generator draws change, old saves gain them on load,
// and the same item always carries the same powers.
//   q0-1: none   q2-3: one passive   q4-5: a passive and a power   q6: two powers   q7 Mythic: two powers and a signature
const AFX = {
  // passives (numbers, always on)
  swift:  { n: 'Fleetfoot', kind: 'p', slots: ['boots', 'legs', 'waist'], v: (q) => 0.03 + 0.012 * q, t: (v) => '+' + Math.round(v * 100) + '% movement speed' },
  mreg:   { n: 'Wellspring', kind: 'p', slots: ['head', 'arms', 'weapon', 'torso'], v: (q) => 0.12 + 0.06 * q, t: (v) => '+' + Math.round(v * 100) + '% mana regeneration' },
  sreg:   { n: 'Second Breath', kind: 'p', slots: ['legs', 'boots', 'torso', 'waist', 'weapon'], v: (q) => 0.12 + 0.06 * q, t: (v) => '+' + Math.round(v * 100) + '% stamina regeneration' },
  vigor:  { n: 'Troll Blood', kind: 'p', slots: ['torso', 'waist', 'head'], v: (q) => 0.0015 + 0.0006 * q, t: (v) => 'regenerate ' + (v * 100).toFixed(1) + '% health per second' },
  leech:  { n: 'Thirst', kind: 'p', slots: ['weapon', 'arms'], v: (q) => 0.012 + 0.004 * q, t: (v) => 'heal for ' + (v * 100).toFixed(1) + '% of damage dealt' },
  // powers (procs)
  counter: { n: 'Riposte', kind: 'x', minQ: 3, slots: ['weapon', 'arms', 'torso'], v: (q) => 0.14 + 0.03 * q, t: (v) => Math.round(v * 100) + '% chance to counter-attack when struck up close' },
  thorns:  { n: 'Thornmail', kind: 'x', minQ: 3, slots: ['torso', 'legs', 'arms'], v: (q) => 0.12 + 0.035 * q, t: (v) => 'returns ' + Math.round(v * 100) + '% of melee damage to the attacker' },
  avenger: { n: 'Vengeance', kind: 'x', minQ: 4, slots: ['head', 'torso', 'weapon'], v: (q) => 0.12 + 0.025 * q, t: (v) => Math.round(v * 100) + '% chance when hit to unleash one of your skills for free (10s rest)' },
  aegis:   { n: 'Aegis', kind: 'x', minQ: 4, slots: ['torso', 'arms', 'head', 'waist'], v: (q) => 0.12 + 0.025 * q, t: (v) => 'below half health, conjures a shield worth ' + Math.round(v * 100) + '% of your health (25s rest)' },
  wind:    { n: 'Last Stand', kind: 'x', minQ: 5, slots: ['torso', 'waist', 'head'], v: (q) => 0.2 + 0.03 * q, t: (v) => 'when near death, mends ' + Math.round(v * 100) + '% of your health (90s rest)' },
  bolt:    { n: 'Spellstrike', kind: 'x', minQ: 4, slots: ['weapon', 'arms', 'head'], name: true, v: (q) => 0.1 + 0.015 * q, t: (v, it) => Math.round(v * 100) + '% chance on hit to loose ' + afxBoltName(it) },
  call:    { n: 'Calling', kind: 'x', minQ: 4, slots: ['weapon', 'torso', 'head', 'arms', 'legs', 'boots', 'waist'], name: true, v: (q) => 0.06 + 0.01 * q, t: (v, it) => Math.round(v * 100) + '% chance on hit to call ' + afxCall(it).n + ' to your side (12s rest)' },
  wings:   { n: 'Skyborne', kind: 'x', minQ: 6, slots: ['boots', 'torso', 'arms'], v: (q) => 1, t: () => 'lets you fly over the land (G or the Fly button); being hit in battle may lift you on wings (20s rest)' },
};
// a name decides what answers the call: the "of …" word first, then the element, then the material
const AFX_CALL = [
  [/Wolves|Fang|Hound|Hunt/, { n: 'a Spirit Wolf', shape: 'beast', el: 'frost' }], [/Thorns|Thorn|Briar|Root/, { n: 'a Thornling swarm', shape: 'crawler', el: 'venom' }],
  [/Ash|Ember|Cinder|Pyre|Flame/, { n: 'an Ember Imp', shape: 'crawler', el: 'fire' }], [/Tempest|Storm|Thunder|Gale|Haste|Bolt/, { n: 'a Storm Hawk', shape: 'avian', el: 'storm' }],
  [/Echo|Void|Rift|Star|Hollow/, { n: 'an Echo Shade', shape: 'wisp', el: 'void' }], [/Iron|Bulwark|Iron Heart|Stone|Granite/, { n: 'a Stone Golem', shape: 'brute', el: 'earth' }],
  [/Dawn|Sun|Halo|Gilt|Vigil|Oath/, { n: 'an Oathbound Knight', shape: 'humanoid', el: 'radiant' }], [/Sorrow|Mourning|Silence|Dusk|Night|Umbra|Murk/, { n: 'a Mourning Wraith', shape: 'wisp', el: 'shadow' }],
  [/Hunger|Blood|Gore|Crimson|Sanguine|Slayer|Wrath/, { n: 'a Ravenous Hound', shape: 'beast', el: 'blood' }], [/Glass|Rime|Frost|Winter|Glacier/, { n: 'a Rime Golem', shape: 'brute', el: 'frost' }],
  [/Tide|Brine|Wave|Coral|Deep/, { n: 'a Tide Serpent', shape: 'serpent', el: 'tide' }], [/Ruin|Wrath|Savage|Brutal/, { n: 'a Ruin Brute', shape: 'brute', el: 'steel' }],
  [/Viper|Wyrm|Bile/, { n: 'an Elder Viper', shape: 'serpent', el: 'venom' }], [/Mind|Lore|Wells|Arcane/, { n: 'a Lore Wisp', shape: 'wisp', el: 'void' }],
  [/Eagle|Precision|Deadeye/, { n: 'a Hunting Eagle', shape: 'avian', el: 'steel' }],
];
function afxCall(it) {
  const nm = String(it.name || '');
  for (const [re, k] of AFX_CALL) if (re.test(nm)) return k;
  const el = it.el || 'steel', p = (SUMMON_BY_EL[el] || SUMMON_BY_EL.steel)[0];
  return { n: 'a ' + p.n, shape: p.shape, el };
}
const AFX_BOLT = { fire: 'a firebolt', frost: 'an ice shard', storm: 'a lightning bolt', earth: 'a stone spike', shadow: 'a shadow dart', radiant: 'a lance of light', venom: 'a venom spit', blood: 'a blood barb', void: 'a void orb', tide: 'a water lance', steel: 'a spectral blade' };
function afxBoltEl(it) {
  if (it.el) return it.el;
  const k = afxCall(it); return k.el || 'steel';
}
function afxBoltName(it) { return AFX_BOLT[afxBoltEl(it)] || 'a spectral blade'; }
// the affix list of an item, made once and kept on it
function itemFx(it) {
  if (!it || typeof it !== 'object') return [];
  if (Array.isArray(it.fx)) return it.fx;
  const q = it.q | 0, slot = it.slot || 'weapon', out = [];
  const rng = new RNG('afx|' + (it.name || '') + '|' + (it.level | 0) + '|' + q + '|' + (it.dmg || it.def || 0));
  const fits = (id) => { const A = AFX[id]; return A.slots.includes(slot) && q >= (A.minQ || 0); };
  const named = (id) => id !== 'call' || AFX_CALL.some(([re]) => re.test(it.name || '')) || !!it.el;
  const pickOf = (kind, avoid) => { const ids = Object.keys(AFX).filter((id) => AFX[id].kind === kind && fits(id) && !avoid.has(id) && named(id) && id !== 'wings'); return ids.length ? rng.pick(ids) : null; };
  const used = new Set(), add = (id) => { if (!id) return; used.add(id); out.push({ id, v: +AFX[id].v(q).toFixed(4) }); };
  if (q >= 2) add(pickOf('p', used));
  if (q >= 4) add(pickOf('x', used));
  if (q >= 6) {
    if (fits('wings') && ((q >= 7 && slot === 'boots') || rng.chance(0.2))) add('wings');
    else add(pickOf('x', used));
  }
  if (q >= 7) { add(pickOf('x', used) || pickOf('p', used)); }
  try { Object.defineProperty(it, 'fx', { value: out, writable: true, configurable: true, enumerable: true }); } catch (e) { it.fx = out; }
  return out;
}
function afxTxt(f, it) { const A = AFX[f.id]; return A ? A.t(f.v, it) : ''; }
function afxHtml(it) {
  const fx = itemFx(it); if (!fx.length) return '';
  return fx.map((f) => '<br><span class="hint" style="color:' + (AFX[f.id].kind === 'p' ? '#9fd8ff' : '#ffcf7a') + '">✦ ' + esc(AFX[f.id].n) + ': ' + esc(afxTxt(f, it)) + '</span>').join('');
}
// all affixes worn by a character, summed by id (powers keep the best value)
function afxSum(ch) {
  const s = {}; if (!ch) return s;
  const items = [ch.weapon].concat(ch.gear ? SLOTS.filter((k) => k !== 'weapon').map((k) => ch.gear[k]) : []);
  for (const it of items) {
    if (!it) continue;
    for (const f of itemFx(it)) {
      const A = AFX[f.id]; if (!A) continue;
      if (A.kind === 'p') s[f.id] = (s[f.id] || 0) + f.v;
      else if (!s[f.id] || f.v > s[f.id].v) s[f.id] = { v: f.v, it };
    }
  }
  return s;
}
// ----- show them -----
const itemTipBase = itemTip;
itemTip = function (it) { const b = itemTipBase(it), fx = it ? itemFx(it) : []; return fx.length ? b + ' • ' + fx.map((f) => '✦ ' + AFX[f.id].n).join(' ') : b; };
{
  const iv = itemValue; itemValue = function (it) { return Math.round(iv(it) * (1 + 0.18 * itemFx(it).length)); };
  const is = itemScore; itemScore = function (it) { return it ? is(it) * (1 + 0.04 * itemFx(it).length) : 0; };
}
// ----- passive numbers into the hero's stats -----
{
  const ds = deriveStats;
  deriveStats = function (ch) {
    const d = ds(ch), s = afxSum(ch);
    d.spd += Math.min(0.35, s.swift || 0);
    d.steal = (d.steal || 0) + Math.min(0.12, s.leech || 0);
    d.afx = s;
    return d;
  };
  const rp = refreshPlayer;
  refreshPlayer = function (keep) { rp(keep); const P = G.P; if (P && P.ch) { P.afx = afxSum(P.ch); P.steal = deriveStats(P.ch).steal; } };
}
// regeneration: scale whatever the game restored this frame, plus Troll Blood's own trickle
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    const P = G.P;
    if (!P || !P.afx) return up(dt);
    const m0 = P.mana, s0 = P.stam;
    const r = up(dt);
    if (P.down || P.dead) return r;
    const A = P.afx;
    if (A.mreg && P.mana > m0) P.mana = Math.min(P.maxMana, P.mana + (P.mana - m0) * A.mreg);
    if (A.sreg && P.stam > s0) P.stam = Math.min(P.maxStam, P.stam + (P.stam - s0) * A.sreg);
    if (A.vigor && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * A.vigor * dt * (G.state === 'combat' ? 1 : 2));
    return r;
  };
}
// ----- powers -----
const AFXCD = {};
function afxReady(id, cd) { const t = G.time || 0; if ((AFXCD[id] || -1e9) > t) return false; AFXCD[id] = t + cd; return true; }
function afxFlash(col) {
  try {
    let d = document.getElementById('afxflash');
    if (!d) { d = document.createElement('div'); d.id = 'afxflash'; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;transition:box-shadow .5s,opacity .5s;opacity:0'; document.body.appendChild(d); }
    d.style.boxShadow = 'inset 0 0 120px 30px ' + col; d.style.opacity = '1'; clearTimeout(d._t); d._t = setTimeout(() => { d.style.opacity = '0'; }, 380);
  } catch (e) {}
}
function afxSummon(it) {
  const P = G.P, k = afxCall(it);
  if (!G.inArena || G.allies.filter((a) => a.kind === 'minion' && !a.dead).length >= 7) return;
  const sk = { el: k.el, name: 'Calling', base: 'Calling', tier: Math.max(1, tierOf(P.level || 1) - 1), mods: [], _kind: k };
  const mn = makeSummon(P, sk, P.level || 1);
  const a = P.yaw + Math.PI * (Math.random() < 0.5 ? 0.5 : -0.5);
  mn.pos.set(P.pos.x + Math.cos(a) * 2.4, P.pos.y, P.pos.z + Math.sin(a) * 2.4); mn.life = 14;
  mn.atk *= 0.85; mn.name = k.n.replace(/^an? /, '');
  G.allies.push(mn); G.combatGroup.add(mn.mesh);
  fxBurst(mn.pos, elHex(k.el), 14, 6); fxRing(mn.pos, 2.2, elHex(k.el), 0.5);
  fxText(P, AFX.call.n.toUpperCase(), '#ffcf7a');
  if (!G._afxCallT || G.time - G._afxCallT > 30) { G._afxCallT = G.time; toast('Your ' + it.name + ' calls ' + k.n + ' to your side.'); }
}
{ // summonKind honours a forced kind (for gear callings)
  const sk0 = summonKind;
  summonKind = function (sk) {
    if (sk && sk._kind) { const R = SUMMON_ROLE[sk._kind.shape] || SUMMON_ROLE.beast; return { n: sk._kind.n.replace(/^an? /, ''), shape: sk._kind.shape, big: sk._kind.shape === 'brute', role: R, count: 1 }; }
    return sk0(sk);
  };
}
function afxBolt(it, tgt) {
  const P = G.P, el = afxBoltEl(it), o = { x: P.pos.x, y: P.pos.y + 1.5, z: P.pos.z };
  const t = tgt && alive(tgt) ? tgt : nearestFoe(P, P.pos.x, P.pos.z, 30); if (!t) return;
  const q = it.q | 0;
  shoot(P, o, dir3(o, t), { speed: 30, mult: 0.55 + 0.07 * q, el, size: 0.3, rad: 0.55, long: 2.2, life: 2 });
  sfx('cast');
}
function afxCastFree(src) {
  const P = G.P, pool = (P.kit || []).filter((s) => s && DMG_SHAPES.has(s.shape));
  if (!pool.length) return false;
  const sk = pool[(Math.random() * pool.length) | 0];
  const o = center(P), t = src && alive(src) ? src : nearestFoe(P, P.pos.x, P.pos.z, 25);
  const d = t ? dir3(o, t) : aimVec(P);
  try { castSkill(P, sk, d, t ? { x: t.pos.x, z: t.pos.z } : null); } catch (e) { return false; }
  fxText(P, sk.name.toUpperCase(), '#ffcf7a', true); afxFlash('#ffb34a55');
  return true;
}
// being hit
{
  const h0 = hurt;
  hurt = function (t, dmg, src, o) {
    const P = G.P, before = t === P && P ? P.hp : 0;
    const a = h0(t, dmg, src, o);
    if (t !== P || !P || !P.afx || G._afxIn || P.down || !G.inArena) return a;
    if (a <= 0) return a;
    const A = P.afx, close = src && src.pos && src.team === 'e' && Math.hypot(src.pos.x - P.pos.x, src.pos.z - P.pos.z) < 5 + (src.r || 0.5);
    G._afxIn = true;
    try {
      if (A.thorns && close && alive(src)) { const back = a * A.thorns.v; src.hp -= back; src.flash = 0.1; fxText(src, Math.round(back), '#c8ff8a'); if (src.hp <= 0) kill(src, P); }
      if (A.counter && close && alive(src) && Math.random() < A.counter.v && afxReady('counter', 0.9)) {
        const dx = src.pos.x - P.pos.x, dz = src.pos.z - P.pos.z, dd = Math.hypot(dx, dz) || 1;
        P.yaw = Math.atan2(-dx, -dz); dealHit(P, src, 1.1, null, dx / dd, dz / dd); fxText(P, 'COUNTER', '#ffffff', true); sfx('parry');
      }
      if (A.aegis && P.hp < P.maxHp * 0.5 && afxReady('aegis', 25)) {
        P.buffs.shield = Math.max(P.buffs.shield || 0, P.maxHp * A.aegis.v); fxRing(P.pos, 2.6, 0x8ad8ff, 0.6); fxText(P, 'AEGIS', '#8ad8ff', true); afxFlash('#5ab8ff66'); sfx('block');
      }
      if (A.wind && P.hp > 0 && P.hp < P.maxHp * 0.22 && afxReady('wind', 90)) { heal(P, P.maxHp * A.wind.v); fxText(P, 'LAST STAND', '#7ff0a0', true); afxFlash('#5aff8a55'); fxRing(P.pos, 3.4, 0x7ff0a0, 0.7); }
      if (A.wings && afxReady('wingsC', 20) && Math.random() < 0.35) { P.buffs.fly = Math.max(P.buffs.fly || 0, 4); P.buffs.haste = Math.max(P.buffs.haste || 0, 4); fxText(P, 'TAKE WING', '#d0e8ff', true); }
      if (A.avenger && Math.random() < A.avenger.v && afxReady('avenger', 10)) afxCastFree(src);
    } finally { G._afxIn = false; }
    return a;
  };
}
// landing a hit
{
  const d0 = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    const a = d0(src, tgt, mult, sk, dx, dz);
    const P = G.P;
    if (src !== P || !P || !P.afx || G._afxIn || a <= 0 || !G.inArena) return a;
    const A = P.afx;
    G._afxIn = true;
    try {
      if (A.bolt && Math.random() < A.bolt.v && afxReady('bolt', 0.7)) afxBolt(A.bolt.it, tgt);
      if (A.call && Math.random() < A.call.v && afxReady('call', 12)) afxSummon(A.call.it);
    } finally { G._afxIn = false; }
    return a;
  };
}
// ----- flight on the overworld -----
function canFly() { const P = G.P; return !!(P && P.afx && P.afx.wings); }
function toggleFly(on) {
  const P = G.P; if (!P) return;
  on = on === undefined ? !P.gfly : on;
  if (on && !canFly()) { toast('You need gear that grants flight (the Skyborne power).'); return; }
  if (on && (G.state !== 'explore' || G.sail)) return;
  if (on && P.riding && typeof ride === 'function') ride(false);
  if (on && P.stam < P.maxStam * 0.15) { toast('Too winded to take off.'); return; }
  P.gfly = on;
  if (on) { sfx('cast'); banner('Skyborne', 'You rise on the wind. Flight drains stamina; you glide down when it runs out.', 2600); }
}
{
  const up = updatePlayer;
  updatePlayer = function (dt) {
    const P = G.P;
    if (!P) return up(dt);
    const x0 = P.pos.x, z0 = P.pos.z;
    const r = up(dt);
    if (P.gfly && (G.state !== 'explore' || G.sail || !canFly() || P.down)) P.gfly = false;
    if (P.gfly) {
      // flying: faster, no wading, and the ground no longer slows you; stamina pays for it
      const mx = P.pos.x - x0, mz = P.pos.z - z0;
      if (mx || mz) {
        const wet = heightAt(x0, z0) < WL - 0.1 ? 1 / 0.6 : 1, k = 1.55 * wet - 1;
        const nx = P.pos.x + mx * k, nz = P.pos.z + mz * k;
        if (!(typeof isOcean === 'function' && isOcean(nx, nz))) { P.pos.x = nx; P.pos.z = nz; }
        else if (!(G._flySeaT > G.time)) { G._flySeaT = G.time + 5; toast('The sea winds are too strong to fly across. Take a ship.'); }
      }
      P.stam -= (P.mv > 0 ? 7 : 3) * dt; P.stamLock = Math.max(P.stamLock || 0, 0.3);
      if (P.stam <= 0) { P.stam = 0; P.gfly = false; toast('Your strength gives out and you glide back to earth.'); }
    }
    P.gflyH = lerp(P.gflyH || 0, P.gfly ? 7.5 : 0, Math.min(1, dt * 2));
    return r;
  };
  const uc = updateCamera;
  updateCamera = function (dt) { uc(dt); const P = G.P; if (P && P.gflyH > 0.01) G.camera.position.y += P.gflyH + Math.sin(G.time * 1.3) * 0.12 * Math.min(1, P.gflyH); };
}
function tickFlyBtn() {
  let b = null; try { b = $('flybtn'); } catch (e) {}
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) {
    try { b = document.createElement('button'); b.id = 'flybtn'; b.type = 'button'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); toggleFly(); }; document.body.appendChild(b); } catch (e) { b = null; }
  }
  if (b && b.style) {
    const P = G.P, show = !!(P && canFly() && G.state === 'explore' && !G.cut && !G.sail && !G.paused);
    b.style.display = show ? 'block' : 'none';
    const tx = P && P.gfly ? 'Land' : 'Fly' + (G.touch ? '' : ' (G)');
    if (b.textContent !== tx) b.textContent = tx;
  }
}
{
  const uf = updateFx;
  updateFx = function (dt) { uf(dt); try { tickFlyBtn(); } catch (e) {} };
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat && G.P && !G.paused && !G.cut && G.state === 'explore') toggleFly(); });

// ----- level cap 60: carry the balance curves past Lv 30 -----
{
  const fa = BAL.foeAtk, fh = BAL.foeHp, xr = BAL.xpRate, gr = BAL.goldRate;
  // monsters keep pace with the hero beyond Lv 30, a little more gently than below it
  BAL.foeAtk = (L) => fa(L) * (1 + 0.03 * Math.max(0, Math.min(LEVEL_CAP, L) - 30));
  BAL.foeHp = (L) => fh(L) + 0.03 * Math.max(0, Math.min(LEVEL_CAP, L) - 30);
  // experience and coin taper stop falling at Lv 30, so 30 → 60 is a long climb rather than a wall
  BAL.xpRate = (L) => xr(Math.min(30, L));
  BAL.goldRate = (L) => gr(Math.min(30, L));
  // Heralds: chapters 1-3 unchanged, then a level for most chapters, reaching Lv 60 at the 28th calamity
  BAL.hlv = (c) => (c <= 3 ? 7 + 6 * c : Math.min(LEVEL_CAP + 2, 30 + Math.round((c - 4) * 1.25)));
}
