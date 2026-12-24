// =============================== Addendum 9 step 4: raids with the full stakes treatment, refugees, reclaim, abandonment, escalation voice ===============================
// §7.3.1 the muster: the ruin outcome is stated before the player commits; refusal is free and the raid does not happen without them
{
  const se = startEncounter;
  startEncounter = function (pack) {
    if (!G.canonWorld && pack && pack.ev === 'raid' && pack.tkey && !pack.mustered && G.P) return raidMuster(pack);
    return se.apply(this, arguments);
  };
}
function raidMuster(pack) {
  pack.mustered = true;
  G.paused = true; G.dialog = { muster: pack, data: { name: 'The Mayor', id: 'muster' } };
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  try { $('dialog').classList.remove('hidden'); $('dwho').textContent = 'The Muster'; $('dsub').textContent = pack.tname + ' • raiders on the road'; } catch (e) {}
  const n = pack.tname;
  dlgText('“If ' + n + ' falls, it falls for good. There is no second ' + n + '. Say the word and we bar the gates; say nothing and we\'ll take our chances without you.”', [['Bar the gates — I\'ll stand with you', 'mgo'], ['Not this time', 'mno']]);
}
// §7.3.2 a town the player has grown defends with more and better people
{
  const td = townDefenders;
  townDefenders = function (pack, lv) {
    if (G.canonWorld || !pack || !pack.tkey) return td(pack, lv);
    const t = townByKey(pack.tkey), tier = t ? townTier(t) : 1;
    const out = td(pack, lv + (tier >= 3 ? 1 : 0));
    for (let i = 0; out.length < 4 + tier && i < 4; i++) { const d = genCitizen(pack.tkey + ':m' + i, 'citizen', false), ch = evChar('martial', 'x', lv - 1, pack.id + '|' + d.name); ch.name = d.name; ch.kit = genKit(pack.id + d.name, ch.race, ch.cls); out.push(ch); }
    return out;
  };
}
// §7.3.4 on loss: refugees reach the nearest living town; a memorial is raised there; the reclaim branch is seeded
function refugees() { const X = ext(); return X.refugees || (X.refugees = {}); }
function nearestLivingTown(tkey) {
  const t = townByKey(tkey); if (!t) return null;
  let best = null, bd = 1e9; const cx = Math.floor(t.x / CELL), cz = Math.floor(t.z / CELL);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const o = townInfo(cx + i, cz + j); if (!o || o.key === tkey || isRuined(o.key)) continue; const d = Math.hypot(o.x - t.x, o.z - t.z); if (d < bd) { bd = d; best = o; } }
  return best;
}
function seedRefugees(tkey, fallen) {
  const R = refugees(); if (R[tkey]) return R[tkey];
  const t = townByKey(tkey), to = nearestLivingTown(tkey); if (!t || !to) return null;
  const rec = R[tkey] = { to: to.key, name: t.name, toName: to.name, fallen: (fallen || []).slice(0, 12), day: gameDay() };
  const M = townMemo(to.key); M.fallen = (M.fallen || []).concat(rec.fallen.map((n) => n + ' of ' + t.name)); M.refugeesFrom = t.name;
  const b = TOWNS.get(to.key); if (b) { G.world.remove(b.group); TOWNS.delete(to.key); }
  newsAdd('The people of ' + t.name + ' have come to ' + to.name + ' with what they could carry.');
  return rec;
}
{
  const rr = raidRetreat;
  raidRetreat = function (p, lost) {
    const r = rr.apply(this, arguments);
    try { if (!G.canonWorld && p && p.tkey) { const rec = seedRefugees(p.tkey, p._fellNames || []); if (rec) G.timers.push({ t: 6.5, fn: () => banner('Refugees on the road', 'The survivors of ' + rec.name + ' are making for ' + rec.toName + '.', 4800) }); } } catch (e) {}
    return r;
  };
  const bt = buildTown;
  buildTown = function (t) {
    const bd = bt(t);
    if (G.canonWorld || !bd || bd.ruin) return bd;
    try {
      const R = refugees(); let k = 0;
      for (const key in R) {
        const rec = R[key]; if (rec.to !== t.key || rec.reclaimed) continue;
        for (let i = 0; i < 2; i++) {
          const d = genCitizen('refugee:' + key + ':' + i, 'citizen', false); d.refugeeOf = key;
          d.greet = i === 0 ? 'We came from ' + rec.name + '. There\'s nothing to go back to — unless someone takes it back.' : 'I keep counting the names. ' + rec.name + ' had more people than this inn has chairs.';
          const a = 2.6 + k * 0.5 + i * 0.35; addNpc(bd, d, t.x + Math.cos(a) * 7.5, t.z + Math.sin(a) * 7.5, t.x, t.z); k++;
        }
      }
    } catch (e) {}
    return bd;
  };
}
function reclaimQuest(key, giverData) {
  const rec = refugees()[key], t = townByKey(key), to = townByKey(rec.to), lv = clamp(Math.max(packLevel(t.x, t.z) + (G.chapter - 1) * 2, G.P.ch.level) + 1, 1, 72);
  const rng = new RNG(WORLD_SEED + '|reclaim|' + key), fi = rng.int(0, 2), fam = G.chapterInfo.fams[fi];
  const q = { id: giverData.id + '#reclaim', giverId: giverData.id, giver: giverData.name, role: giverData.role, at: rec.toName, loc: { x: giverData.loc.x, z: giverData.loc.z }, level: lv, type: 'clear', have: 0, need: 1, ready: false, seed: rng.int(1, 1e9), famIdx: fi, famId: fam.id, famName: fam.plural, chain: null, reward: {} };
  q.reward = { xp: Math.round((24 + lv * 16) * 2.4), gold: Math.round((18 + lv * 8) * 1.5), potion: 1, weapon: 2 };
  q.tkey = rec.to; q.tier = to ? townTier(to) : 1; q.reclaim = key;
  q.tx = t.x + 6; q.tz = t.z + 4; q.packId = 'qc:' + q.id;
  q.title = 'Reclaim ' + rec.name;
  q.text = 'The ones who burned ' + rec.name + ' are living in its shell. They\'ve had time to dig in. Drive them out, and we go home — what\'s left of us.';
  q.done = 'Home. It\'s ash, but it\'s ours. We\'ll start again — and the names go on a stone in our own square.';
  return q;
}
{
  const sc = spawnCamp;
  spawnCamp = function (q, spec) { sc(q, spec); try { if (q && q.reclaim) { const pk = G.camps.get(spec.id); if (pk && !spec.optional) { pk.storyWard = true; pk.elite = true; pk.label = 'Occupiers of ' + refugees()[q.reclaim].name; } } } catch (e) {} };
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    try { const d = npc && npc.data; if (!G.canonWorld && d && d.refugeeOf && !refugees()[d.refugeeOf].reclaimed && !G.quests.some((q) => q.reclaim === d.refugeeOf)) G._xopts = (G._xopts || []).concat([['Offer to take ' + refugees()[d.refugeeOf].name + ' back', 'reclaim']]); } catch (e) {}
    return nm(npc, text);
  };
  const cq = completeQuest;
  completeQuest = function (q) {
    const key = q && q.reclaim, r = cq.apply(this, arguments);
    if (key && !G.quests.includes(q)) refoundTown(key);
    return r;
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]');
    const mp = G.dialog && G.dialog.muster;
    if (mp) { if (!t) return; closeDialog(); if (t.dataset.d === 'mgo') return startEncounter(mp); G.graceT = 3; toast('The gates stay open. The raiders are still out there — and ' + mp.tname + ' is still standing, for now.'); return; }
    if (t && t.dataset.d === 'reclaim' && G.dialog && G.dialog.data && G.dialog.data.refugeeOf) {
      const d = G.dialog.data, q = reclaimQuest(d.refugeeOf, d); acceptQuest(q);
      return dlgText('“You\'d do that? Then go carefully. The ones in there now are the same ones who took it — and they\'ve brought friends.”', [['Leave', 'leave']]);
    }
    return dc(ev);
  };
  const mc = menuClick;
  menuClick = function (e) {
    const t = e && e.target && e.target.closest && e.target.closest('[data-qa]');
    if (t) { const q = G.quests.find((x) => x.id === t.dataset.qa); try { // §6.5 abandonment: the world does not wait — the absence writes its outcome; no reputation penalty (OC-3)
      if (!G.canonWorld && q && q.story && q.tkey) abandonOutcome(q); } catch (er) {} }
    return mc(e);
  };
}
function abandonOutcome(q) {
  const M = townMemo(q.tkey), S = q.story;
  M.last = { title: q.title, ok: false, abandoned: true, t: G.time };
  if (S.fam === 'defend') (M.burned = M.burned || []).push(q.title);
  if (S.fam === 'hunt' && S.beat !== 1) nemesisAdd(q, 'abandoned');
  newsAdd(S.fam === 'defend' ? 'Near ' + (q.at || 'a town') + ', a farmstead burned with no one to hold it.' : S.fam === 'rescue' ? 'Someone from ' + (q.at || 'a town') + ' is still missing.' : (q.at || 'A town') + ' made do without help.');
}
function refoundTown(key) {
  const R = refugees(), rec = R[key]; if (!rec) return;
  rec.reclaimed = true; delete ruins()[key];
  G.townRep = G.townRep || {}; G.townRep[key] = 0;
  const M = townMemo(key); M.fallen = (M.fallen || []).concat(rec.fallen); M.refounded = gameDay(); M.raidWon = true;
  for (const k of [key, rec.to]) { const b = TOWNS.get(k); if (b) { G.world.remove(b.group); TOWNS.delete(k); } }
  newsAdd(rec.name + ' has been reclaimed. Its people are going home.');
  try { banner(rec.name + ' is reclaimed', 'Its people go home to ash and start again. The names of the fallen go on a stone in their own square.', 5200); } catch (e) {}
  saveGame();
}
// §7.1 escalation the player can see the cause of: a companion says the branch is harder
{
  const sl = storyLost;
  storyLost = function (q) {
    const r = sl.apply(this, arguments);
    try { if (q && q.story && q.story.lost === 1 && G.quests.includes(q)) { const who = G.allies.find((x) => x.kind === 'ally' && !x.down) || (G.party && G.party[0]); const line = q.story.beat === 'nemesis' ? 'It\'ll remember us. Next time it won\'t be alone.' : 'They\'ve had time to dig in. And they\'ve brought friends.'; if (who && G.allies.includes(who)) partySay(who, line); else G.timers.push({ t: 4, fn: () => toast((who && who.name ? who.name + ': ' : '') + '“' + line + '”') }); } } catch (e) {}
    return r;
  };
}
