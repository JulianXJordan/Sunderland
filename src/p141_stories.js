// =============================== Addendum 9 Part 2: quests as seeded four-beat stories, the twist catalogue, win/lose branching, the nemesis ===============================
// premise → complication → climax → resolution. Everything is seeded at the offer; nothing is invented because the player failed.
const FAMILY = { slay: 'hunt', clear: 'hunt', hunt: 'hunt', trial: 'hunt', purge: 'hunt', defend: 'defend', deliver: 'deliver', fetch: 'fetch', dungeon: 'fetch', rescue: 'rescue', investigate: 'investigate', wanted: 'investigate', gather: 'fetch', scout: 'hunt' };
const TWIST_FIT = { hunt: [3, 6, 2], deliver: [1, 4, 7], fetch: [1, 6, 8], defend: [2, 7], rescue: [5, 2], investigate: [1, 5, 6] };
const TWIST = {
  1: { n: 'The false client', reveal: (q) => 'A stranger stops you on the road: the one who hired you is not who they said, and the ' + (q.item || 'job') + ' was never theirs to ask for.', choice: [['Finish the contract anyway', 'honour'], ['Side with the real owner', 'switch']], foe: { honour: 'The Real Owner\'s Men', switch: 'The False Client\'s Hirelings' } },
  2: { n: 'Betrayal', reveal: (q) => q.giver + '\'s own people have turned. They were armed when you met them; they still are.', foe: 'Turncoats' },
  3: { n: 'The monster is protecting something', reveal: (q) => 'Behind the beasts, in the brush: a nest. They were never raiding — they were guarding.', choice: [['Kill them anyway', 'kill'], ['Drive them off', 'drive'], ['Leave them, and report', 'leave']], foe: 'The Brood\'s Guardians' },
  4: { n: 'Contraband', reveal: (q) => 'The crate knocks. The manifest says ' + (q.item || 'grain') + '; the crate disagrees.', choice: [['Deliver it anyway', 'deliver'], ['Take it back to the sender', 'return'], ['Hand it to the nearest garrison', 'authority']], foe: { deliver: 'The Receivers\' Guard', return: 'The Sender\'s Enforcers' } },
  5: { n: 'Doesn\'t want rescuing', reveal: (q) => 'The one you came for won\'t come. They have a blade, a following, and a reason.', choice: [['Bring them back by force', 'force'], ['Leave, and tell the truth', 'truth']], foe: 'Their New Company' },
  6: { n: 'A rival party', reveal: (q) => 'Fresh tracks over yours. Another crew holds the same contract, and they\'re ahead.', foe: 'The Rival Company', hero: true },
  7: { n: 'The quest-giver dies', reveal: (q) => 'Word comes up the road: ' + q.giver + ' is dead — the very danger you were sent after found them first.', foe: 'Those Who Killed ' + 'Them' },
  8: { n: 'The reward is claimed', reveal: null, choice: [['Keep the reward', 'keep'], ['Surrender it to the claimant', 'surrender'], ['Fight the claimant for it', 'fight']], foe: 'The Claimant\'s Party' },
};
const STAKES = {
  hunt: (q) => 'If they aren\'t stopped, ' + (q.at || 'this place') + ' will keep counting its dead.',
  defend: (q) => 'If it falls, it burns — and what burns here stays burned.',
  deliver: (q) => 'If the cargo\'s lost, ' + q.giver + ' loses more than coin. They\'ll manage, but they\'ll remember.',
  fetch: (q) => 'If it can\'t be had, ' + q.giver + ' goes without. Small stakes, honestly told.',
  rescue: (q) => 'If you fail, they stay where they are. Maybe for good.',
  investigate: (q) => 'If the trail goes cold, the one behind it walks free and grows bolder.',
};
function storyOn(q) { return !G.canonWorld && q && FAMILY[q.type] && !q.chain; }
function rollStory(q) {
  const fam = FAMILY[q.type], rng = new RNG(q.seed + '|story|v1');
  const p = G.chapter <= 2 ? 0.25 : 0.5, fit = TWIST_FIT[fam] || [];
  const twist = fit.length && rng.next() < p ? rng.pick(fit) : 0;
  const bspot = rng.int(1, 1e9);
  return { beat: 1, twist, fam, lost: 0, choice: null, bseed: bspot, lv0: q.level };
}
{
  const gq = genQuest;
  genQuest = function (d, n) {
    const q = gq(d, n);
    try { if (storyOn(q)) { q.story = rollStory(q); q.text = (q.text || '') + ' ' + STAKES[q.story.fam](q); } } catch (e) {}
    return q;
  };
}
function storyAnnounce(q, title, text) { try { banner(title, text, 4200); toast(text); } catch (e) {} }
// the climax: a seeded encounter one step further out, harder than the premise (complication +1, climax +2 levels)
function spawnClimax(q, label, lvAdd, kind, at) {
  const rng = new RNG(q.story.bseed + '|' + q.story.beat + '|' + q.story.lost), base = q.tx !== undefined ? { x: q.tx, z: q.tz } : q.loc;
  const sp = at || pickSpot(rng, base, 40, 110), id = at ? q.story.camp : (kind || 'qs') + ':' + q.id + ':' + q.story.beat + ':' + q.story.lost;
  const keepType = q.type, keepLv = q.level, keepNamed = q.named;
  q.type = 'clear'; q.level = q.story.lv0 + lvAdd; q.named = null;
  try { spawnCamp(q, { id, x: sp.x, z: sp.z }); } finally { q.type = keepType; q.level = keepLv; q.named = keepNamed; }
  q.story.cl = { label, lvAdd, kind: kind || 'qs' };
  const pk = G.camps.get(id); if (pk) { pk.label = label; pk.elite = true; pk.storyQ = q.id; if (q.story.wardNext) pk.storyWard = true; }
  q.story.camp = id; q.packId = id; q.tx = sp.x; q.tz = sp.z; q.ready = false; q.have = 0; q.need = 1;
  return pk;
}
{ // story fights survive a reload: respawned where they stood, at the level they were seeded at
  const rq = restoreQuestWorld;
  restoreQuestWorld = function () {
    rq();
    for (const q of G.quests) { const S = q.story; if (!S || !S.camp || !S.cl || q.ready || !(S.beat === 3 || S.beat === 3.5 || S.beat === 'branch' || S.beat === 'nemesis')) continue;
      const c = G.camps.get(S.camp); if (c) { G.world.remove(c.group); G.camps.delete(S.camp); }
      try { const pk = spawnClimax(q, S.cl.label, S.cl.lvAdd, S.cl.kind, { x: q.tx, z: q.tz }); if (pk && S.beat === 'nemesis') pk.named = q.named; } catch (e) {} }
  };
}
function storyChoice(q, prompt, opts) {
  G._storyQ = q;
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  G.paused = true; G.dialog = { story: q.id };
  try { $('dialog').classList.remove('hidden'); $('dwho').textContent = q.title; $('dsub').textContent = TWIST[q.story.twist].n; } catch (e) {}
  dlgText(prompt, opts.map((o) => [o[0], 'st:' + o[1]]));
}
function beat2(q) {
  const S = q.story; S.beat = 2;
  const T = S.twist ? TWIST[S.twist] : null;
  if (!T || S.twist === 8) { // untwisted (or the claimed reward, which waits for the turn-in): a straightforward escalation
    S.beat = 3; spawnClimax(q, S.fam === 'deliver' ? 'Road Watchers' : 'The Real Camp', 2);
    storyAnnounce(q, q.title + ' — it\'s worse', S.fam === 'deliver' ? 'The road is watched. Someone knew what you\'d be carrying.' : 'The camp was bigger than reported. The real one is further out.');
    return;
  }
  if (T.choice) { storyChoice(q, T.reveal(q), T.choice); return; }
  S.beat = 3; spawnClimax(q, T.foe, 2); storyAnnounce(q, T.n, T.reveal(q));
}
function resolveChoice(q, c) {
  const S = q.story, T = TWIST[S.twist]; S.choice = c;
  closeDialog();
  if (S.twist === 3 && c === 'leave') { S.partial = 0.5; S.beat = 4; nemesisAdd(q, 'brood'); return finishBeat(q); }
  if (S.twist === 5 && c === 'truth') { S.partial = 0.6; S.beat = 4; S.ending = 'truth'; return finishBeat(q); }
  if (S.twist === 4 && c === 'authority') { S.partial = 0.8; S.beat = 4; try { const tf = townFactions(q.tkey || '', 1)[0]; if (tf) helpFaction(tf, 2); } catch (e) {} S.ending = 'authority'; return finishBeat(q); }
  if (S.twist === 8) return claimChoice(q, c);
  S.beat = 3; const foe = typeof T.foe === 'string' ? T.foe : T.foe[c] || 'Opponents';
  if (S.twist === 3 && c === 'drive') { S.drive = true; }
  spawnClimax(q, foe, 2); storyAnnounce(q, T.n, foe + ' — find them and settle it.');
}
function finishBeat(q) { q.have = q.need = 1; q.ready = true; refreshNpcLabels(); try { banner('Report to ' + q.giver, q.title, 3000); } catch (e) {} saveGame(); }
// the claimed reward: decided at the turn-in, and every door is played
function claimChoice(q, c) {
  const S = q.story;
  if (c === 'keep') { const X = ext(); X.curse = (X.curse || 0) + 1; S.ending = 'keep'; try { refreshPlayer(true); toast('The reward is yours. So is the weight that came with it.'); } catch (e) {} S.claimed = true; return completeQuest(q); }
  if (c === 'surrender') { q.reward.gold = Math.round(q.reward.gold * 0.6); if (q.tkey) townRepAdd(q.tkey); S.ending = 'surrender'; S.claimed = true; return completeQuest(q); }
  S.beat = 3.5; spawnClimax(q, TWIST[8].foe, 2); storyAnnounce(q, 'The claimant', 'They\'ll fight for it. So be it.');
}
{
  // beat transitions ride on the existing progress funnel
  const qu = questUpdate;
  questUpdate = function (q) {
    if (!q || !q.story || q.have < q.need || q.ready) return qu(q);
    const S = q.story;
    if (S.beat === 1) return beat2(q);
    if (S.beat === 3 && S.fam === 'deliver' && S.choice !== 'return') { S.beat = 4; q.have = 0; q.need = 1; try { toast('The way is clear. Hand the cargo over at its destination.'); } catch (e) {} refreshNpcLabels(); saveGame(); return; }
    if (S.beat === 'branch' && S.fam === 'deliver') { S.beat = 4; S.ending = 'recovered'; q.have = 0; q.need = 1; try { toast('The cargo is yours again. Finish the delivery.'); } catch (e) {} saveGame(); return; }
    if (S.beat === 3) {
      if (S.twist === 7) { q.reward.gold = Math.round(q.reward.gold * 0.6); S.ending = 'estate'; try { const M = townMemo(q.tkey || ''); (M.dead = M.dead || []).push(q.giver); } catch (e) {} } // paid by the estate; the town buries its own
      if (S.drive) { S.partial = 0.75; nemesisAdd(q, 'driven'); }
      S.beat = 4; return qu(q);
    }
    if (S.beat === 3.5) { S.beat = 4; S.claimed = true; q.reward.gold = Math.round(q.reward.gold * 1.25); return qu(q); }
    if (S.beat === 'branch') { S.beat = 4; S.ending = 'recovered'; return qu(q); }
    if (S.beat === 'nemesis') { S.beat = 4; q.reward.xp = Math.round(q.reward.xp * 1.25); q.reward.gold = Math.round(q.reward.gold * 1.25); nemesisRetire(q.id); S.ending = 'nemesis'; return qu(q); } // the one that got away, closed at full reward and the premium
    return qu(q);
  };
  const cq = completeQuest;
  completeQuest = function (q) {
    if (q && q.story && q.story.twist === 8 && q.story.beat === 4 && !q.story.claimed) { storyChoice(q, 'At the turn-in, someone else is waiting — with a seal, and a better claim to the reward than yours.', TWIST[8].choice); return; }
    if (q && q.story && q.story.partial) { q.reward.xp = Math.round(q.reward.xp * q.story.partial); q.reward.gold = Math.round(q.reward.gold * q.story.partial); }
    const r = cq(q);
    try { if (q && q.story && q.tkey) townMemo(q.tkey).last = { title: q.title, ok: true, ending: q.story.ending || null, t: G.time }; } catch (e) {}
    return r;
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]');
    if (t && t.dataset.d === 'qdeliver' && G.dialog && G.dialog.data) {
      const d = G.dialog.data, q = G.quests.find((x) => x.type === 'deliver' && !x.ready && d.loc && x.toTkey === d.loc.tkey);
      if (q && q.story && q.story.beat !== 4) { if (q.story.beat === 1) { closeDialog(); beat2(q); } else dlgText('“Not until the road\'s settled. Whatever followed you here is still out there.”', [['Leave', 'leave']]); return; }
    }
    if (t && typeof t.dataset.d === 'string' && t.dataset.d.indexOf('st:') === 0 && G._storyQ) { const q = G._storyQ; G._storyQ = null; return resolveChoice(q, t.dataset.d.slice(3)); }
    return dc(ev);
  };
}
// ---- the lose path: a lost story fight branches (depth ≤ 2); the second loss is the terminal resolution ----
const BRANCH = {
  hunt: { label: (q) => 'The ' + (q.named || q.famName || 'pack') + ', regrouped', text: 'They got away, wounded, heading for higher ground. They\'ll be harder to find — and harder to kill.' },
  defend: { label: () => 'The Occupiers', text: 'The place is lost. The ones who took it are digging in.' },
  deliver: { label: () => 'The Interceptors', text: 'The cargo\'s gone — taken. You know whose camp it went to.' },
  fetch: { label: () => 'The Deeper Hoard', text: 'The source is held now. There\'s another, further in, and it is guarded.' },
  rescue: { label: () => 'The Captors\' New Hold', text: 'They\'ve moved the captive. The second attempt will be against people who were warned.' },
  investigate: { label: () => 'The Fugitive\'s Escort', text: 'The trail\'s cold — but cold trails can be bought, and the one you\'re after has hired swords.' },
};
function storyLost(q) {
  const S = q.story; S.lost++;
  try { const c = G.camps.get(S.camp); if (c) { G.world.remove(c.group); G.camps.delete(S.camp); } } catch (e) {}
  if (S.lost >= 2) return storyTerminal(q);
  if (S.fam === 'hunt') { // the nemesis branch: named, marked, grown — +2 levels and a ward
    S.beat = 'nemesis'; S.wardNext = true; const nm = q.named || (genName(new RNG(S.bseed), 'orc').split(' ')[0] + ' the Unbroken');
    q.named = nm; const pk = spawnClimax(q, nm + ' — the one that got away', 2 + 2, 'qn'); if (pk) pk.named = nm;
    nemesisAdd(q, 'escaped');
    storyAnnounce(q, nm + ' escapes', BRANCH.hunt.text);
  } else {
    S.beat = 'branch'; S.wardNext = true;
    spawnClimax(q, BRANCH[S.fam].label(q), 3, 'qb');
    storyAnnounce(q, q.title + ' — it isn\'t over', BRANCH[S.fam].text);
  }
  saveGame();
}
function storyTerminal(q) { // the worst case the offer stated — and the failure-forward floor: ~40% of base XP, and the town remembers you stood with them
  const S = q.story;
  G.quests = G.quests.filter((x) => x !== q); try { removeQuestObjects(q); } catch (e) {}
  const xp = Math.round(q.reward.xp * 0.4); S.floorXp = xp; addXp(xp);
  try { if (q.tkey) { const M = townMemo(q.tkey); M.last = { title: q.title, ok: false, t: G.time }; if (S.fam === 'defend') (M.burned = M.burned || []).push(q.title); } } catch (e) {}
  if (G.track === q.id) G.track = G.quests.length ? G.quests[0].id : null;
  try { banner(q.title + ' — lost', STAKES[S.fam](q).replace(/^If /, 'And so: ').replace(/, /, ' — '), 4600); toast('You take what the road taught you (+' + xp + ' xp).'); } catch (e) {}
  nemesisRetire(q.id); refreshNpcLabels(); saveGame();
}
{
  const df = defeat;
  defeat = function () {
    const p = G.encPack;
    if (!G.canonWorld && p && p.kind === 'camp' && p.storyQ) { const q = G.quests.find((x) => x.id === p.storyQ); if (q && q.story) { const r = df.apply(this, arguments); try { storyLost(q); } catch (e) {} return r; } }
    return df.apply(this, arguments);
  };
}
// ---- the nemesis pool: at most two active; the oldest retires to a board notice ----
function nemeses() { const X = ext(); return X.nemeses || (X.nemeses = []); }
function nemesisAdd(q, how) {
  const L = nemeses(); if (L.some((n) => n.qid === q.id)) return;
  L.push({ qid: q.id, name: q.named || q.famName, how, ch: G.chapter, at: q.at });
  while (L.filter((n) => !n.retired).length > 2) { const o = L.find((n) => !n.retired); o.retired = true; newsAdd('Bounty posted: ' + o.name + ', last seen near ' + o.at + '.'); }
}
function nemesisRetire(qid) { const L = nemeses(), n = L.find((x) => x.qid === qid); if (n) n.retired = true; }
// a kept curse is a real, stated affliction: −5% max health a curse, lifted by a priest's or innkeeper's rite
{
  const ds = deriveStats;
  deriveStats = function (ch) { const d = ds(ch); try { if (!G.canonWorld && G.P && ch === G.P.ch && ext().curse) d.maxHp *= Math.pow(0.95, ext().curse); } catch (e) {} return d; };
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    if (!G.canonWorld && G.P && ext().curse && npc && npc.data && (npc.data.role === 'innkeeper' || npc.data.role === 'priest')) G._xopts = (G._xopts || []).concat([['Ask them to lift the curse on you — ' + (200 + 10 * G.P.ch.level) + ' gold', 'uncurse']]);
    return nm(npc, text);
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]');
    if (t && t.dataset.d === 'uncurse') { const c = 200 + 10 * G.P.ch.level; if (G.gold < c) return dlgText('“' + c + ' gold. Curses are expensive to keep and more expensive to lose.”', [['Leave', 'leave']]); G.gold -= c; ext().curse = Math.max(0, ext().curse - 1); refreshPlayer(true); saveGame(); return dlgText('Smoke, salt and a long recitation. When it\'s over you feel lighter by exactly one bad decision.', [['Leave', 'leave']]); }
    return dc(ev);
  };
}
{ // the branch's foes were warned; the nemesis comes back with one ward (Addendum 7)
  const rw = rollWards;
  rollWards = function (e) {
    const was = e && e._wardRolled; rw(e);
    try { const p = G.encPack; if (!was && e && p && p.storyWard && !G.canonWorld && (e.named || e.elite || e.boss || e.aff) && !(e.wards && e.wards.length)) { const k = wardFor(e, new RNG(hashStr(String(G.seed) + '|nward|' + (p.id || '')))); e.wards = [{ k, n: WARD[k].n }]; } } catch (err) {}
  };
}
