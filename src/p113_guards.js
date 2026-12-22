// =============================== Dec 22 engineering batch: guards and exploit fixes ===============================
// Item 1 (NaN enemies): validate at the makeEnemy funnel, re-check after every wave, sweep live enemies in combat,
// and harden the loot path. Every repair is logged with its spawn context to ext().nanLog so the origin can be found.
// Item 1b: lifesteal cap (A7), save on defeat (A8). A9 (quartermaster) and D-1 (war state) live in p37_kingdoms.js.
const finite = (v) => typeof v === 'number' && Number.isFinite(v);
function nanCtx() {
  const p = G.encPack;
  return { ch: G.chapter, enc: p ? (p.enc || p.ev || (p.boss ? 'herald' : p.kind || 'pack')) : 'none', pack: p ? String(p.id || '').slice(0, 40) : '', wave: G.waveI, room: G.dgRoom, state: G.state };
}
function nanLog(kind, e, extra) {
  try {
    const X = ext(); X.nanLog = X.nanLog || []; X.nanN = (X.nanN || 0) + 1;
    const row = Object.assign({ kind, fam: e && e.fam ? e.fam.id || e.fam.name : '', name: e ? e.name : '', t: Math.round(G.time || 0) }, nanCtx(), extra || {});
    if (X.nanLog.length < 24) X.nanLog.push(row);
    if (typeof console !== 'undefined') console.warn('[nan-guard]', JSON.stringify(row));
  } catch (er) {}
}
function safeFoeLevel(...c) {
  for (const v of c) if (finite(v) && v > 0) return Math.round(v);
  const p = G.encPack; if (p && finite(p.level)) return p.level;
  return G.P && G.P.ch && finite(G.P.ch.level) ? G.P.ch.level : 1;
}
function stackTop() { try { return String(new Error().stack).split('\n').slice(3, 6).map((s) => s.trim().replace(/^at /, '')).join(' < '); } catch (er) { return ''; } }
// repair an enemy whose numbers went bad; returns true if anything was fixed
function repairFoe(e, why) {
  if (!e || e.kind === 'ally' || e.kind === 'minion') return false;
  let fixed = false;
  if (!finite(e.level)) { e.level = safeFoeLevel(); fixed = true; }
  if (!finite(e.maxHp) || e.maxHp <= 0) {
    const pl = G.P && G.P.ch ? G.P.ch.level : e.level;
    e.maxHp = (30 + e.level * 22) * 1.55 * (e.elite ? 2.2 : 1) * (e.boss ? 11.7 : 1) * (typeof BAL !== 'undefined' && BAL.foeHp ? BAL.foeHp(pl) : 1); fixed = true;
  }
  if (!finite(e.hp)) { e.hp = e.maxHp; fixed = true; }
  if (!finite(e.atk)) { e.atk = (6 + e.level * 3.1) * 1.3 * (e.elite ? 1.25 : 1); fixed = true; }
  if (!finite(e.def)) { e.def = e.level * 1.2; fixed = true; }
  if (!finite(e.xp)) { e.xp = Math.round(10 + e.level * 6); fixed = true; }
  if (fixed) nanLog(why, e, { stack: stackTop() });
  return fixed;
}
{ // the funnel: every enemy in the game passes through here, after all other wrappers
  const me = makeEnemy;
  makeEnemy = function (fam, level, o) {
    if (!finite(level)) { nanLog('level-in', { fam, name: fam && fam.name }, { got: String(level), stack: stackTop() }); level = safeFoeLevel(); }
    if (fam && (!finite(fam.hp) || !finite(fam.dmg))) { nanLog('fam-stats', { fam, name: fam.name }, { hp: String(fam.hp), dmg: String(fam.dmg) }); fam = Object.assign({}, fam, { hp: finite(fam.hp) ? fam.hp : 1, dmg: finite(fam.dmg) ? fam.dmg : 1 }); }
    const e = me(fam, level, o);
    repairFoe(e, 'made');
    return e;
  };
  const sw = spawnWave;
  spawnWave = function () {
    const n0 = G.enemies.length, r = sw.apply(this, arguments);
    for (const e of G.enemies.slice(n0)) repairFoe(e, 'wave');
    return r;
  };
  const uc = updateCombat;
  let scanT = 0;
  updateCombat = function (dt) {
    uc(dt);
    scanT -= dt; if (scanT > 0) return; scanT = 0.5;
    for (const e of G.enemies) if (!e.dead) repairFoe(e, 'live');
  };
}
{ // loot: never let a bad number reach gold, items or the potion count
  const dl = dropLoot;
  dropLoot = function (e) { if (e && !finite(e.level)) { nanLog('loot', e); e.level = safeFoeLevel(); } return dl(e); };
  const gi = genItem;
  genItem = function (rng, level, slot, bonus, cls) { if (!finite(level)) { nanLog('item', null, { got: String(level) }); level = safeFoeLevel(); } return gi(rng, level, slot, finite(bonus) ? bonus : 0, cls); };
  const cd = collectDrop;
  collectDrop = function (d, quiet) {
    if (d && d.kind === 'gold' && !finite(d.amt)) { nanLog('gold-drop', null); return; }
    const g = G.gold, p = G.potions; cd(d, quiet);
    if (!finite(G.gold)) G.gold = finite(g) ? g : 0;
    if (!finite(G.potions)) G.potions = finite(p) ? p : 0;
  };
}
{ // companions: a loaded or rebuilt companion never carries NaN health (mega-test run R)
  const ma = makeAlly;
  makeAlly = function (ch, o) {
    const a = ma(ch, o);
    if (a) for (const k of ['maxHp', 'hp', 'maxMana', 'mana', 'atk', 'def']) if (!finite(a[k])) {
      nanLog('ally-' + k, { name: a.name }, {});
      a[k] = k === 'hp' ? (finite(a.maxHp) ? a.maxHp : 100) : k === 'mana' ? (finite(a.maxMana) ? a.maxMana : 50) : k === 'maxHp' ? 100 + (ch.level || 1) * 20 : k === 'maxMana' ? 50 : k === 'atk' ? 10 + (ch.level || 1) * 2 : (ch.level || 1);
    }
    return a;
  };
}
// ----- in-game days: one counter, persisted, advanced by the sky clock and by sleeping -----
function gameDay() { const X = ext(); return X.day || 0; }
{
  const td = tickDayWeather;
  tickDayWeather = function (dt) { const t0 = G.tod; td(dt); if (finite(t0) && G.tod < t0 - 0.5) { const X = ext(); X.day = (X.day || 0) + 1; } };
}
// ----- A7: the hero's lifesteal heals at most 6% of max HP per second, across every source -----
const LEECH_CAP = 0.06;
let _heroHitDepth = 0;
{
  const hu = hurt;
  hurt = function (t, dmg, src, o) { const mine = G.P && src === G.P; if (mine) _heroHitDepth++; try { return hu(t, dmg, src, o); } finally { if (mine) _heroHitDepth--; } };
  const hl = heal;
  heal = function (e, amt, kind) {
    const P = G.P;
    if (P && e === P && finite(amt) && amt > 0 && (kind === 'leech' || _heroHitDepth > 0)) {
      const cap = LEECH_CAP * (P.maxHp || 0), now = G.time || 0, L = P._leech || (P._leech = { tok: cap, t: now });
      L.tok = Math.min(cap, L.tok + (now - L.t) * cap); L.t = now;
      amt = Math.min(amt, L.tok); L.tok -= amt;
      if (amt <= 0.01) return;
    }
    return hl(e, amt);
  };
}
// ----- A8: losing a battle is saved, so a reload cannot undo it -----
{
  const df = defeat;
  defeat = function () { const r = df.apply(this, arguments); if (G.state === 'dead') try { saveGame(); } catch (er) {} return r; };
  const rs = respawn;
  respawn = function () { const r = rs.apply(this, arguments); try { saveGame(); } catch (er) {} return r; };
}
