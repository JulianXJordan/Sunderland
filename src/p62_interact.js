// ---------- outside battle the attack button is an interact button: talk, enter, dock, or nothing ----------
function interactNow() {
  const P = G.P; if (!P || G.paused || G.cut || G.dialog) return false;
  if (G.state !== 'explore') return false;
  const n = nearestNpc(P.pos.x, P.pos.z, 3.6); if (n) { openDialog(n); return true; }
  const l = lmNear(P); if (l) { startEncounter(megaPack(l)); return true; }
  return false;
}
{
  const pa = playerAttack;
  playerAttack = function () {
    if (G.state !== 'combat') { // only on a fresh press, never a held button
      if (!G._intHeld) { G._intHeld = true; interactNow(); }
      return;
    }
    return pa();
  };
  const up = updatePlayer;
  updatePlayer = function (dt) { up(dt); if (!(G.mouse && G.mouse.l) && !(G.keys && G.keys.KeyJ)) G._intHeld = false; };
  // skills are for fights too; out here they would hang in the air
  const us = useSkill;
  useSkill = function (i) { if (G.state !== 'combat') { if (!G._skTip || G.time - G._skTip > 4) { G._skTip = G.time; toast('Skills can only be used in battle.'); } return; } return us(i); };
  // anything left over from a fight is cleared when the world resumes
  const ue = updateExplore;
  updateExplore = function (dt) { ue(dt); if (G.proj && G.proj.length) { for (const p of G.proj) G.fxGroup.remove(p.m); G.proj = []; } };
}
{ const ba = beginArena; beginArena = function (keep) { if (G.dialog) try { closeDialog(); } catch (e) {} return ba(keep); }; }
