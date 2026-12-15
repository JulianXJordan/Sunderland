// ---------- fixes from the playtest bot (see qa/BUGS.md) ----------
// C1: a hero downed while the loot timer runs no longer comes back frozen
{
  const uc = updateCombat;
  updateCombat = function (dt) {
    const P = G.P;
    if (P && G.state === 'victory') { P.inv = Math.max(P.inv || 0, 0.3); if (P.down) { P.down = false; P.dead = false; P.hp = Math.max(P.hp, P.maxHp * 0.25); } }
    return uc(dt);
  };
  const la = leaveArena;
  leaveArena = function () { la(); const P = G.P; if (P) { P.down = false; P.dead = false; } };
}
// C2 + M4: Escape on the Depths camp presses on; Escape on a full-slots skill offer refunds the tome
{
  const cd = closeDialog;
  closeDialog = function () {
    const D = G.dialog;
    if (D && D.camp && !G._cdGo && G.state === 'victory' && G.leaving && G.midRoom && typeof campClick === 'function') { G._cdGo = true; try { return campClick('cgo'); } catch (e) {} finally { G._cdGo = false; } }
    if (D && D.special && D.special.refund) { G.gold += D.special.refund; if (G.soldStock && D.special.sid) G.soldStock.delete(D.special.sid); D.special.refund = 0; toast('The tome goes back on the shelf; your gold is returned.'); }
    return cd();
  };
}
// M6: when a raid burns a town, its quest givers settle up (finished quests pay out; unfinished ones are void)
{
  const rt = ruinTown;
  ruinTown = function (tkey, why) {
    rt(tkey, why);
    try {
      for (const q of (G.quests || []).slice()) {
        if (q.toTkey === tkey && q.tkey !== tkey) { G.quests = G.quests.filter((x) => x !== q); removeQuestObjects(q); if (G.track === q.id) G.track = G.quests.length ? G.quests[0].id : null; toast(q.toName + ' has fallen —  + q.title +  can no longer be delivered.'); continue; }
        if (q.tkey !== tkey) continue;
        q.tkey = null;
        if (q.ready) { completeQuest(q); toast(q.giver + ' paid you as the town burned.'); }
        else { G.quests = G.quests.filter((x) => x !== q); removeQuestObjects(q); if (G.track === q.id) G.track = G.quests.length ? G.quests[0].id : null; toast(q.giver + ' is gone — "' + q.title + '" is void.'); }
      }
    } catch (e) {}
  };
}
// M8: waking after a defeat skips ruined towns
function nearestLiveTown(px, pz) {
  const ok = (t) => t && !(typeof isRuined === 'function' && isRuined(t.key));
  const t0 = nearestTown(px, pz); if (ok(t0)) return t0;
  let best = null, bd = 1e9; const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const t = townInfo(cx + i, cz + j); if (ok(t)) { const d = Math.hypot(px - t.x, pz - t.z); if (d < bd) { bd = d; best = t; } } }
  return best;
}
// M7: the twenty new calamities borrow the lair that suits them instead of all sharing the cathedral
const LAIR_STYLE = { rust: 'brass', glassfrost: 'frost', quake: 'hollow', voidweed: 'blight', pyre: 'ash', tick: 'brass', starfall: 'sunder', dust: 'hollow', velvet: 'drown', gilded: 'drown', sonic: 'frost', bog: 'drown', glassstorm: 'frost', mycel: 'blight', foundry: 'ash', echo: 'sunder', drought: 'hollow', deep: 'drown', feathers: 'frost' };
{
  const bl = buildLair;
  buildLair = function (d) { const c0 = d.cal, m = LAIR_STYLE[c0]; if (m) d.cal = m; try { return bl(d); } finally { d.cal = c0; } };
}
// L4: freshly spawned enemies stand on the ground from their first frame
{
  const sw = spawnWave;
  spawnWave = function (...a) { const n0 = G.enemies.length, r = sw(...a); for (const e of G.enemies.slice(n0)) if (e && e.pos && e.pos.y === 0) { try { e.pos.y = groundY(e.pos.x, e.pos.z); } catch (er) {} } return r; };
}
