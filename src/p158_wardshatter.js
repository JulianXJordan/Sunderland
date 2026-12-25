// =============================== Addendum 16 §13.1: the ward shatters — the boss system's central verb, given a face ===============================
// Micro class (~4 s): the LAST ward layer on a boss (Addendum 7's layers, or Addendum 2's Imprint Ward) films once per boss; earlier layers keep their fxText.
// Heralds and Depths Sovereigns only — never a god. The strip itself is unchanged; the film only watches it happen.
const SHATTER_NAR = ['The last ward breaks.', 'The ward goes — all of it, at once.', 'Something it trusted is gone.'];
const SHATTER_HERALD = ['No — that was given to me. That was GIVEN.', 'You broke what the calamity wove. You will pay for every thread.', 'Bare. I have not been bare since the world was whole.', 'So. Now it is only me.', 'The shroud… the shroud is gone…', 'You think I need it? I was terrible before the ward.'];
const SHATTER_SOV = ['My stone. My old, old stone.', 'Centuries, that held. Centuries.', 'The deep will remember who did this.', 'Then come closer, little thief. Come and finish it.', 'You have taken my wall. Take my throne, if you can.', 'I am still the master of this hall.'];
function shatterOk(e) { if (G.canonWorld || G.cutsOff || G.cut || G.state !== 'combat' || !G.inArena || !e || !e.boss || e.dead || e._shatterFilmed) return false; const pk = G.encPack; return !(pk && (pk.god || pk.enc === 'god')) && !e.god && !G.realm; }
function wardShatter(e) {
  if (!shatterOk(e)) return; e._shatterFilmed = true;
  const r = CUT_RNG(), sov = e.fam && e.fam.id === 'dgboss', bank = sov ? SHATTER_SOV : SHATTER_HERALD, ht = e.h || 3;
  const shots = [
    { cam: camClose(e, r.chance(0.5) ? 0.5 : -0.5, Math.max(2.6, ht * 0.9)), line: r.pick(SHATTER_NAR), col: '#e8d8b0', voice: false, d: 1.8, fn: () => { try { fxBurst(center(e), 0xffe080, 30, 10); fxRing({ x: e.pos.x, y: e.pos.y + 1, z: e.pos.z }, 3, 0xffffff, 0.6); sfx('boom'); } catch (er) {} G.shake = Math.max(G.shake || 0, 0.3); } },
    { cam: camClose(e, 0, Math.max(2.2, ht * 0.7)), who: e.name, line: r.pick(bank), col: '#ff9a8a', voice: e, d: 2.2 },
  ];
  G._shatterN = (G._shatterN || 0) + 1;
  playCut(shots, () => { G.cut = null; });
}
{
  const sw = stripWard;
  stripWard = function (e) { const was = e && e.wards ? e.wards.length : 0; const r = sw.apply(this, arguments); try { if (was === 1 && e.wards.length === 0) wardShatter(e); } catch (er) {} return r; };
  // the Imprint Ward regrows; only the first time it reaches nothing is filmed
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc.apply(this, arguments);
    if (G.canonWorld || G.state !== 'combat') return;
    for (const e of G.enemies) { const W = e && e._ward; if (!W || !e.boss) continue; if ((e._wardPrev || 0) > 0 && W.n === 0) wardShatter(e); e._wardPrev = W.n; }
  };
}
