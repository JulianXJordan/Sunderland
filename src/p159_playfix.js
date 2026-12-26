// =============================== Playtest fixes (Dec 25) ===============================
// 1. Quest-story climaxes (Addendum 9): when a story escalates, its climax camp sets q.tx/q.tz, but several waypoints ignored it —
//    spot quests (scout / gather / purge) went markerless once every spot was got, fetch quests pointed home with the item while the fight
//    waited elsewhere, and slay quests have no marker at all. The live climax camp now leads, whatever the quest type.
{
  const qt = questTarget;
  questTarget = function (q) {
    try { const S = q && q.story; if (S && S.camp && !q.ready && q.tx !== undefined && G.camps && G.camps.has(S.camp)) return { x: q.tx, z: q.tz }; } catch (e) {}
    return qt.apply(this, arguments);
  };
  const pt = progressText;
  progressText = function (q) {
    try { const S = q && q.story; if (S && S.camp && !q.ready && S.cl && G.camps && G.camps.has(S.camp)) return S.cl.label ? 'face ' + S.cl.label.toLowerCase() : 'face what waits at the marker'; } catch (e) {}
    return pt.apply(this, arguments);
  };
}
// 2. Duplicate NPCs: Addendum 13 guarantees a scholar in every town of tier 1+, and cities then raise their own Skill Shop scholar with the
//    same id — two copies of one person. One id, one body: a later placement (the purpose-built hall) replaces the earlier stand-in.
{
  const an = addNpc;
  addNpc = function (b, data, px, pz, fx, fz) {
    try {
      // towns far from the camera build their people lazily (p85): a same-id body already queued wins, so the stand-in is not added
      if (b && data && typeof PF !== 'undefined' && PF.npcQ && PF.npcQ.some((q) => q.b === b && q.a[1] && q.a[1].id === data.id && q.a[1] !== data)) return;
      const i = b && data ? b.npcs.findIndex((n) => n.data && n.data.id === data.id && !n.gone) : -1;
      if (i >= 0) { const o = b.npcs[i]; try { b.group.remove(o.mesh.g); b.group.remove(o.label); } catch (e) {} b.npcs.splice(i, 1); }
    } catch (e) {}
    return an.apply(this, arguments);
  };
}
