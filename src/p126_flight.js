// =============================== Addendum 5 step 6: embodiment & flight laws (§4.3), state trails (§4.4), the transformation primer (§4.2, OC-7) ===============================
const FLY_DRAIN = 6; // Julian's ruling: flight drains the caster's own class resource at 6/s
const EL_PRIMER = {}; for (const k in PRIMER_EL) if (!EL_PRIMER[PRIMER_EL[k]]) EL_PRIMER[PRIMER_EL[k]] = k;
function flightBarred() {
  const p = G.encPack;
  if (G.inArena && p && (p.dg || p.landmark) && !p.openRoof) return 'dungeon'; // OC-2: barred on landmark-dungeon interior floors
  return null; // OC-3 alternative: flight is allowed in the Godrealm trials; anchors break only for a grounded caster
}
function softLand(c) { c.flySk = null; c.buffs.fly = 0; try { endFlight(c); } catch (e) {} if (c === G.P) try { toast('Your strength gives out — you drift back to the ground.'); } catch (e) {} }
{
  const cs = castSkill;
  castSkill = function (c, sk, dir, aim) {
    if (sk && sk.shape === 'flight' && !G.canonWorld) {
      const why = flightBarred();
      if (why) {
        if (c === G.P) { const X = ext(); if (!X.flyBarSeen) { X.flyBarSeen = 1; banner('The air will not hold you here', 'These halls were built to be walked.', 2600); } else toast('The air will not hold you here.'); if (sk.res === 'mana') G.P.mana += sk.cost; else G.P.stam += sk.cost; }
        return;
      }
    }
    return cs(c, sk, dir, aim);
  };
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    if (G.canonWorld || G.state !== 'combat') return;
    for (const c of [G.P].concat(G.allies, G.enemies)) {
      if (!c || !c.buffs || c.dead) continue;
      const fly = c.buffs.fly > 0, form = c.buffs.form > 0;
      if (c.flyCap && c.flyH > c.flyCap) c.flyH = c.flyCap;
      if (fly && c === G.P && c.flySk) { // fuel
        const k = c.flySk.res === 'mana' ? 'mana' : 'stam';
        if ((c[k] || 0) < FLY_DRAIN * dt) { c[k] = 0; softLand(c); } else c[k] -= FLY_DRAIN * dt; // a pool that cannot pay the next moment of flight is empty
      }
      if (fly && c !== G.P && c.flySk && c.flyFuel !== undefined) { c.flyFuel -= FLY_DRAIN * dt; if (c.flyFuel <= 0) softLand(c); }
      // §4.4 state trails: 8 per second of the state's element
      if (fly || form) { c._trailT = (c._trailT || 0) - dt; if (c._trailT <= 0) { c._trailT = 0.125; const el = fly ? (c.flySk && c.flySk.el) : c.formEl; try { fxBurst({ x: c.pos.x, y: (c.pos.y || 0) + (c.flyH || 0) + 1, z: c.pos.z }, elHex(el || 'radiant'), 1, 1); } catch (e) {} } }
    }
  };
  // ceilings are real: under a ceiling flight is a hover — and a hover below 1.5 m is not out of a wave's reach
  const sf = startFlight;
  startFlight = function (c, sk) { sf(c, sk); const ceil = G.arena && G.arena.ceil; if (ceil) c.flyCap = Math.max(0.5, Math.min(4.2, ceil - 1)); else c.flyCap = null; };
  const se = syncEnt;
  syncEnt = function (e, dt) { if (e && e.flyCap && e.flyH > e.flyCap) e.flyH = e.flyCap; return se(e, dt); };
  // anchors break only for a grounded caster
  const hr = hurt;
  hurt = function (t, amt, src, o) {
    if (t && t.realmKind === 'anchor' && src && (src.buffs && src.buffs.fly > 0) && (src.flyH || 0) > 1.5) {
      if (src === G.P && !G._anchorAirTold) { G._anchorAirTold = 1; try { toast('The anchor\'s root is in the ground. Strike it with your feet on the stone.'); } catch (e) {} }
      return 0;
    }
    return hr.call(this, t, amt, src, o);
  };
  // OC-7: a transformed caster's basic attacks carry the form's element as a primer, at no damage change
  const dh = dealHit;
  dealHit = function (src, t, mult, sk, dx, dz) {
    const r = dh(src, t, mult, sk, dx, dz);
    try { if (!G.canonWorld && !sk && src && src.buffs && src.buffs.form > 0 && src.formEl && t && alive(t)) { const pk = EL_PRIMER[src.formEl]; if (pk) stAdd(t, pk, 3, src); } } catch (e) {}
    return r;
  };
}
// the wave rule, stated by altitude: flyH ≥ 1.5 is out of reach, a low hover is not
{
  const um = updateManaged;
  updateManaged = function (p, dt) {
    if (p.beh !== 'wave') return um(p, dt);
    const saved = [];
    for (const t of foesOf(p.src)) if (t && t.buffs && t.buffs.fly > 0 && (t.flyH || 0) < 1.5) { saved.push(t); t.buffs._flySave = t.buffs.fly; t.buffs.fly = 0; }
    try { return um(p, dt); } finally { for (const t of saved) { t.buffs.fly = t.buffs._flySave; delete t.buffs._flySave; } }
  };
}
