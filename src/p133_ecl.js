// =============================== Addendum 7 §9: Effective Challenge Level — landmark dungeons notice what you carry ===============================
// ECL = hero-level component (the existing entry snapshot) + Gear Power (+0…+3); re-snapshot at entry and every camp, ratchet up only; never shown
function gearPower() {
  const P = G.P; if (!P) return 0;
  const best = {}; // §9.4: the best loadout carried — equipped or in the bag
  const consider = (it) => { if (!it || !it.slot || it.q === undefined) return; const b = best[it.slot]; if (!b || it.q > b.q || (it.q === b.q && (it.level || 0) > (b.level || 0))) best[it.slot] = it; };
  consider(P.ch.weapon); for (const k in (P.ch.gear || {})) consider(P.ch.gear[k]); for (const it of (G.bag || [])) consider(it);
  const items = Object.values(best); if (!items.length) return 0;
  const avgQ = items.reduce((s, it) => s + it.q, 0) / items.length, avgL = items.reduce((s, it) => s + (it.level || 0), 0) / items.length;
  let g = avgQ >= 6 ? 2 : avgQ >= 4.5 ? 1 : 0;
  if (avgL >= P.ch.level + 10) g += 1;
  return clamp(g, 0, 3);
}
function eclOn(pack) { return !G.canonWorld && pack && (pack.dg || pack.landmark || pack.mega); }
function eclSnap(pack, why) {
  const hl = G.P.ch.level, gp = Math.max(gearPower(), pack._gpBest || 0);
  pack._gpBest = gp;
  const next = pack._lv0 + (hl - pack._hl0) + gp;
  const was = pack._ecl;
  pack._ecl = Math.max(was || 0, next);
  if (why === 'camp' && was !== undefined && pack._ecl > was) { // the dungeon notices — said once, by a companion, never as a number
    const who = G.allies.find((a) => a.kind === 'ally' && !a.down);
    const line = 'The deep places have felt what we\'re carrying. They\'ll answer in kind.';
    try { if (who) partySay(who, line); else toast('“' + line + '”'); } catch (e) {}
  }
  return pack._ecl;
}
{
  const bdw = buildDungeonWaves;
  buildDungeonWaves = function (pack) {
    if (!eclOn(pack) || !G.P) return bdw(pack);
    if (G.dgRoom === 0 || pack._lv0 === undefined || pack._run !== G._dgRun) { // entry: a fresh snapshot (death re-entry included)
      pack._run = G._dgRun; pack._lv0 = pack._lv0 === undefined ? pack.level : pack._lv0; pack._hl0 = G.P.ch.level; pack._ecl = undefined; pack._gpBest = 0; eclSnap(pack, 'entry');
    }
    const keep = pack.level; pack.level = pack._ecl;
    try { return bdw(pack); } finally { pack.level = keep; }
  };
  // a delve run is one entry; leaving ends it
  const se = startEncounter;
  startEncounter = function (pack) { if (pack && eclOn(pack) && G.state !== 'combat' && !G.midRoom) G._dgRun = (G._dgRun || 0) + 1; return se(pack); };
  // every camp rest inside a delve re-snapshots under the ratchet
  const cc = campClick;
  campClick = function (a) {
    const r = cc(a);
    try { if (a === 'crest' && G.encPack && eclOn(G.encPack) && G.encPack._ecl !== undefined) eclSnap(G.encPack, 'camp'); } catch (e) {}
    return r;
  };
}
