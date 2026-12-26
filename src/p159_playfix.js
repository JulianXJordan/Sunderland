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
// 3. One of each quest per town (Julian, Dec 25): a town never has two of the same quest out at once — none of the four-farmsteads
//    pile-ups. "Same" is the quest type (slay counts per monster family). What a town holds = the quests already taken from its people
//    plus what its other people are offering right now; an offer that would repeat one is re-rolled to something the town lacks.
//    Faction, guild and companion chains are fixed sequences and keep their order.
function qKind(q) { return q ? (q.type === 'slay' ? 'slay:' + q.famIdx : q.type) : null; }
function qExempt(d) { return !d || d.fid || d.role === 'guild' || d.role === 'companion' || !d.loc || !d.loc.tkey || d.loc.kind !== 'town'; }
let _QO = null; // memo of current offers, reset whenever the quest log or chapter changes
function qOfferMemo() { const sig = G.chapter + '|' + G.quests.map((q) => q.id).join(','); if (!_QO || _QO.sig !== sig) _QO = { sig, m: new Map(), busy: new Set() }; return _QO; }
function townHeld(tkey, beforeId) {
  const held = new Set();
  for (const q of G.quests) { if (q.tkey === tkey || (q.loc && findNpcById(q.giverId) && (findNpcById(q.giverId).data.loc || {}).tkey === tkey)) held.add(qKind(q)); }
  const b = [...TOWNS.values()].find((x) => x.t && x.t.key === tkey); if (!b) return held;
  for (const n of b.npcs) {
    const d = n.data; if (n.gone || d.id === beforeId) { if (d.id === beforeId) break; continue; }
    if (qExempt(d) || G.quests.some((q) => q.giverId === d.id)) continue;
    const k = G.qn[d.id] || 0; if (k >= qmaxFor(d)) continue;
    const o = offerFor(d, k); if (o) held.add(qKind(o));
  }
  return held;
}
function offerFor(d, n) { const M = qOfferMemo(), key = d.id + '|' + n; if (M.m.has(key)) return M.m.get(key); if (M.busy.has(key)) return null; M.busy.add(key); let q = null; try { q = genQuest(d, n); } catch (e) {} M.busy.delete(key); M.m.set(key, q); return q; }
{
  const gq = genQuest;
  genQuest = function (d, n) {
    const q = gq.apply(this, arguments);
    if (G.canonWorld || qExempt(d) || !q) return q;
    try {
      const held = townHeld(d.loc.tkey, d.id); if (!held.has(qKind(q))) return q;
      for (let k = 1; k <= 10; k++) {
        const alt = gq.call(this, Object.assign({}, d, { id: d.id + '~' + k }), n);
        if (alt && !held.has(qKind(alt))) { alt.id = d.id + '#' + n; alt.giverId = d.id; alt.giver = d.name; alt.role = d.role; return alt; }
      }
    } catch (e) { if (G.dbg) console.log(e); }
    return q;
  };
}
