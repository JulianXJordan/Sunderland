// =============================== Addendum 2, Part 1: Imprinted Heralds and the Imprint Ward ===============================
// Every calamity boss in a world with a Seed Identity wears the Imprint of the Dominant element D; the Dead element X is
// the seam in it. Grafts (the anatomy change) and arena features are art/bestiary-phase work; this file carries the
// mechanics: resonance, the Ward, Hunger, one signature move per imprint, and the name.
const IMPRINT = {
  fire: { n: 'Pyre', mv: 'Kiln Breath', cd: 14, kind: 'wave', r: 9, pct: 1.3, pr: 'scorch', d: 4 },
  frost: { n: 'Long Winter', mv: 'Shear Wind', cd: 16, kind: 'wave', r: 14, pct: 1.1, pr: 'chill', d: 5 },
  storm: { n: 'Tempest', mv: 'Arc Lash', cd: 12, kind: 'rain', r: 6, pct: 0.9, pr: 'shock', d: 4 },
  tide: { n: 'Drowned Bell', mv: 'Undertow Ring', cd: 15, kind: 'nova', r: 10, pct: 1.0, pr: 'wet', d: 6 },
  earth: { n: 'Mountain', mv: 'Fault Step', cd: 13, kind: 'nova', r: 6, pct: 1.2, pr: 'calcify', d: 6 },
  steel: { n: 'Engine', mv: 'Piston Slam', cd: 11, kind: 'rain', r: 3, pct: 1.6, pr: 'bleed', d: 5, one: true },
  blood: { n: 'Covenant', mv: 'Halo Tithe', cd: 18, kind: 'nova', r: 14, pct: 0.6, pr: 'bloodmark', d: 6 },
  venom: { n: 'Bloom', mv: 'Spore Burst', cd: 17, kind: 'nova', r: 8, pct: 0.7, pr: 'poison', d: 6, n2: 2 },
  shadow: { n: 'Eclipse', mv: 'Umbral Step', cd: 13, kind: 'rain', r: 3, pct: 1.3, pr: 'dusk', d: 4, one: true },
  radiant: { n: 'Dawn', mv: 'Solar Census', cd: 19, kind: 'rain', r: 4, pct: 1.2, pr: 'gleam', d: 4 },
  void: { n: 'Unravelling', mv: 'Absence', cd: 15, kind: 'rain', r: 4, pct: 0.9, pr: 'hollow', d: 5 },
};
const WARD_PER = 0.08, WARD_REGROW = 30;
function isCalBoss(e) { return e && e.boss && e.fam && e.fam.id === 'boss'; }
function resonanceOf(W) { const c = G.chapterInfo && G.chapterInfo.cal ? G.chapterInfo.cal.el : null; return !W || !c ? null : c === W.dom ? 'crowned' : c === W.dead ? 'starved' : 'grafted'; }
function imprintBoss(e) {
  const W = wtr(); if (!W || !isCalBoss(e) || e._imp) return;
  const I = IMPRINT[W.dom]; if (!I) return;
  const res = resonanceOf(W), k = res === 'crowned' ? 1.5 : res === 'starved' ? 0.5 : 1;
  e._imp = { el: W.dom, res, k, t: I.cd * 0.6, hunger: 0 };
  e._ward = { n: res === 'crowned' ? 4 : res === 'starved' ? 2 : 3, max: res === 'crowned' ? 4 : res === 'starved' ? 2 : 3, t: WARD_REGROW };
  e.name = 'the ' + I.n + ' ' + String(e.name).replace(/^the /i, '');
}
function imprintMove(e) {
  const W = wtr(), I = IMPRINT[e._imp.el]; if (!I) return;
  const k = typeof bkCtx === 'function' ? bkCtx(e) : { tgt: () => G.P, fr: [G.P], dmg: e.atk, lv: e.level - 3 };
  const col = hexInt((EL[e._imp.el] || EL.fire).c), mult = I.pct * e._imp.k;
  const eff = (f) => { try { hurt(f, e.atk * mult, e); stAdd(f, I.pr, Math.max(2, I.d * e._imp.k), e, I.n2 || 1); } catch (er) {} };
  try { fxText(e, I.mv.toUpperCase(), (EL[e._imp.el] || EL.fire).c, true); } catch (er) {}
  try {
    if (I.kind === 'nova') BM.nova(I.r, col, eff, 1.1)(e, k);
    else if (I.kind === 'wave') BM.wave(Math.max(3, Math.round(I.r / 3)), 2.2, col, eff, 3)(e, k);
    else BM.rain(I.one ? 1 : 3, I.r, col, eff, 1.2)(e, k);
  } catch (er) {}
}
{
  const me = makeEnemy;
  makeEnemy = function (fam, level, o) { const e = me(fam, level, o); try { imprintBoss(e); } catch (er) {} return e; };
  // the Ward: −8% damage per layer from every element but X; X hits strip a layer
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    const el = sk ? sk.el : src && (src.weaponEl || (src.fam && src.fam.el)) || null;
    const prev = G._hitEl; G._hitEl = el;
    try { return dh(src, tgt, mult, sk, dx, dz); } finally { G._hitEl = prev; }
  };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    const W = wtr();
    if (W && t && t._ward && dmg > 0) {
      const el = G._hitEl;
      if (el && el === W.dead) { const a = hu(t, dmg, src, o); if (a > 0 && t._ward.n > 0) { t._ward.n--; t._ward.t = WARD_REGROW; try { fxText(t, t._ward.n ? 'WARD CRACKS' : 'WARD SHATTERED', '#ffffff', true); } catch (er) {} } return a; }
      if (t._ward.n > 0) dmg *= 1 - WARD_PER * t._ward.n;
    }
    // Hunger: a Starved boss's hit on a hero Marked Hungry heals it 1.5% (15% per fight at most)
    if (src && src._imp && src._imp.res === 'starved' && t && t._hungry > (G.time || 0)) {
      t._hungry = 0; const room = src.maxHp * 0.15 - src._imp.hunger, h = Math.min(src.maxHp * 0.015, room);
      if (h > 0) { src._imp.hunger += h; src.hp = Math.min(src.maxHp, src.hp + h); try { fxText(src, 'HUNGER', '#c08a40'); } catch (er) {} }
      try { const I = IMPRINT[src._imp.el]; if (I) stClear(t, I.pr); } catch (er) {}
    }
    return hu(t, dmg, src, o);
  };
  const sa = stAdd;
  stAdd = function (t, k, dur, src, n) {
    const r = sa(t, k, dur, src, n);
    const W = wtr();
    if (W && t && (t === G.P || t.team === 'p')) { const I = IMPRINT[W.dom]; if (I && k === I.pr) for (const b of G.enemies) if (b._imp && b._imp.res === 'starved' && !b.dead && Math.hypot(b.pos.x - t.pos.x, b.pos.z - t.pos.z) < 12) { t._hungry = (G.time || 0) + 6; break; } }
    return r;
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    if (G.state !== 'combat') return;
    for (const e of G.enemies) {
      if (e.dead || !e._imp) continue;
      if (e._ward && e._ward.n < e._ward.max) { e._ward.t -= dt; if (e._ward.t <= 0) { e._ward.n++; e._ward.t = WARD_REGROW; } }
      if (e.ai && e.ai.st === 'spawn') continue;
      e._imp.t -= dt; if (e._imp.t <= 0) { e._imp.t = IMPRINT[e._imp.el].cd; imprintMove(e); }
    }
  };
}
