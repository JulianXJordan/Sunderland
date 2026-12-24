// =============================== Addendum 9 Part 1, step 1: faction colours on the street (§2.1), a board in every square (§2.2), state-keyed barks (§2.6) ===============================
function townCtrl(t) { // the town's controlling faction: the stronger of the factions present there
  const fids = townFactions(t.key, 2), X = ext(), pw = (X.fpow) || {};
  return fids.slice().sort((a, b) => (pw[b] || 0) - (pw[a] || 0))[0];
}
const BANNER_GEO = { pole: null, cloth: null };
function streetColours(bd, t) {
  const F = FAC[townCtrl(t)]; if (!F || !bd || !bd.group) return;
  const g = new THREE.Group(); g.userData.factionColours = F.id;
  BANNER_GEO.pole = BANNER_GEO.pole || new THREE.CylinderGeometry(0.07, 0.09, 4.2, 6);
  BANNER_GEO.cloth = BANNER_GEO.cloth || new THREE.BoxGeometry(0.9, 1.7, 0.04);
  const mP = new THREE.MeshLambertMaterial({ color: '#4a3a2a' }), mC = new THREE.MeshLambertMaterial({ color: F.col }), mT = new THREE.MeshLambertMaterial({ color: F.col2 || '#222' });
  const rng = new RNG(WORLD_SEED + '|banners|' + t.key), n = 3 + (townTier(t) >= 2 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n + rng.range(-0.2, 0.2), r = 6.5 + rng.range(0, 1.5), x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, y = groundY(x, z);
    const p = new THREE.Mesh(BANNER_GEO.pole, mP); p.position.set(x, y + 2.1, z); g.add(p);
    const c = new THREE.Mesh(BANNER_GEO.cloth, mC); c.position.set(x + 0.48, y + 3.2, z); c.rotation.y = -a; g.add(c);
    const tr = new THREE.Mesh(BANNER_GEO.cloth, mT); tr.scale.set(1.02, 0.12, 1.2); tr.position.set(x + 0.48, y + 2.42, z); tr.rotation.y = -a; g.add(tr);
  }
  bd.group.add(g); bd.ctrl = F.id;
}
{
  const bt = buildTown;
  buildTown = function (t) {
    const bd = bt(t);
    if (G.canonWorld || !bd || (typeof isRuined === 'function' && isRuined(t.key))) return bd;
    try {
      streetColours(bd, t);
      // every square gets the town's public notices; cities already have their Guild Post
      if (townTier(t) < 3 && !bd.npcs.some((n) => n.data && n.data.role === 'board')) {
        const d = genCitizen(t.key + ':board', 'board', false); d.name = 'Notice board'; d.greet = 'Notices, nailed over older notices. Somebody always needs something.';
        const a = -0.45, x = t.x + Math.cos(a) * 5.2, z = t.z + Math.sin(a) * 5.2;
        addNpc(bd, d, x, z, t.x, t.z); bd.board = true;
      }
    } catch (e) {}
    return bd;
  };
}
// ---- state-keyed barks: the street acknowledges what it knows ----
function townKeyOf(npc) { return npc && npc.data && npc.data.loc ? npc.data.loc.tkey : null; }
function townMemo(tkey) { const X = ext(); X.townMemo = X.townMemo || {}; return X.townMemo[tkey] || (X.townMemo[tkey] = {}); }
const PET_BARK = { beast: 'Mind that beast of yours doesn\'t eat the chickens.', crawler: 'Is that — does it bite? It looks like it bites.', wisp: 'Your little light is very pretty. Keep it off the thatch.', brute: 'That golem of yours stepped on my turnips. Small as it is.' };
function townBark(npc) {
  const tk = townKeyOf(npc), t = tk && townByKey(tk); if (!t || !npc.data || npc.data.role === 'companion' || npc.data.role === 'board') return null;
  const M = townMemo(tk), tier = townTier(t), lines = [];
  if (M.last && M.last.ok) lines.push('Word is you saw to ' + M.last.title.toLowerCase() + '. We remember that here.');
  if (M.last && M.last.ok === false) lines.push('People still talk about ' + M.last.title.toLowerCase() + '. Not kindly.');
  if (M.raidWon) lines.push('We stood together when they came over the wall. We don\'t forget what you did here.');
  try { const sw = FACTIONS.find((f) => standing(f.id) === 'sworn'); if (sw) lines.push(sw.id === townCtrl(t) ? 'One of the ' + sw.short + '\'s own. You\'re welcome under these banners.' : 'You wear ' + sw.short + ' colours under ' + FAC[townCtrl(t)].short + ' banners. Bold.'); } catch (e) {}
  if (G.pet) { const p = PETS.find((q) => q.id === G.pet.id); if (p && PET_BARK[p.shape]) lines.push(PET_BARK[p.shape]); }
  if (tier >= 2 && (G.townRep && G.townRep[tk] || 0) >= 8) lines.push('This place has grown since you started helping. You can see it from the road.');
  if (!lines.length) return null;
  const rng = new RNG(hashStr(tk + '|' + npc.data.id + '|' + Math.floor((G.time || 0) / 90))); // a line holds for a while, then the talk moves on
  return rng.chance(0.65) ? rng.pick(lines) : null;
}
{
  const od = openDialog;
  openDialog = function (npc) {
    od(npc);
    if (G.canonWorld) return;
    try { const b = townBark(npc); if (b) { const el = $('dtx'); if (el) el.textContent = '“' + b + '” ' + el.textContent; } } catch (e) {}
  };
  // what happened here last: the town keeps the record its barks read
  const cq = completeQuest;
  completeQuest = function (q) { const r = cq(q); try { if (!G.canonWorld && q && q.tkey) { const M = townMemo(q.tkey); M.last = { title: q.title, ok: true, t: G.time }; } } catch (e) {} return r; };
}
{
  const vc = victory;
  victory = function () { const p = G.encPack, st = G.state; vc.apply(this, arguments); try { if (!G.canonWorld && st === 'combat' && p && p.ev === 'raid' && p.tkey) townMemo(p.tkey).raidWon = true; } catch (e) {} };
}
