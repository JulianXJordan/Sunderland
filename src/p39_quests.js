// ---------- more quests, eight new kinds, and a short film whenever you hand one in ----------
for (const k in QMAX) if (k !== 'guild' && k.indexOf('envoy') !== 0) QMAX[k] += 8;
{
  const qm = qmaxFor;
  qmaxFor = function (d) { const v = qm(d); return d.role === 'board' || d.role === 'king' || d.role === 'mayor' ? v + 8 : v; };
}
const NEWQ = ['gather', 'scout', 'rescue', 'purge', 'defend', 'wanted', 'investigate', 'trophy'];
const NEWQ_BY_ROLE = {
  citizen: ['gather', 'rescue', 'defend', 'trophy'], wanderer: ['scout', 'investigate', 'gather', 'trophy'], priest: ['purge', 'rescue', 'gather', 'investigate'],
  innkeeper: ['rescue', 'wanted', 'investigate', 'defend'], merchant: ['wanted', 'scout', 'gather', 'defend'], smith: ['gather', 'trophy', 'wanted'], armorer: ['trophy', 'wanted', 'defend'],
  scholar: ['investigate', 'scout', 'purge', 'gather'], tamer: ['trophy', 'gather', 'scout', 'rescue'], mayor: ['defend', 'wanted', 'rescue', 'investigate', 'purge'], board: NEWQ, king: ['wanted', 'defend', 'purge', 'investigate', 'trophy'],
};
const GATHER_ITEMS = list('Moonpetal,Bloodroot,Ghostcap,Starmoss,Grave-lily,Emberbloom,Ironbark resin,Witchthorn');
const CAPTIVE_WHO = list('my daughter,my brother,the miller’s boy,our healer,two of our scouts,the priest’s novice,my husband,the blacksmith’s apprentice');
const NQ_FLAV = {
  gather: ['Our healer is out of {I}, and the sick keep coming. Gather {n} for me — they glow faintly at night.', 'I need {n} sprigs of {I}. It only grows where the {F} roam, so nobody else will go.'],
  scout: ['Nobody knows what the {F} are doing out there. Climb the old lookouts and tell me what you see.', 'The patrols stopped coming back. Reach the {n} lookouts and see what is moving on the roads.'],
  rescue: ['{C} was dragged off by {F}. They are still alive — I know it. Bring them home.', 'The {F} took {C} in the night. Please. Their camp is not far.'],
  purge: ['Someone has raised cursed totems around the town. The {F} gather to them like moths. Break all {n}.', 'There are {n} idols in the wild, humming with something foul. Smash them before the curse spreads.'],
  defend: ['The {F} are massing on the farmsteads. Hold them off — they will come in waves.', 'Our outlying farm will be overrun tonight. Stand with them and hold until the last wave breaks.'],
  wanted: ['{N} and their gang have been robbing every caravan on this road. Dead or alive — I would prefer dead.', 'There is a price on {N}. Murder, arson, horse theft. Collect it.'],
  investigate: ['Something is killing travellers and leaving no tracks. Search the {n} places they died. Find who is doing this.', 'People are vanishing. I have marked where each was last seen. Look for clues — then find the one responsible.'],
  trophy: ['The strongest beasts carry the best trophies. Bring me proof of {n} elite or named kills.', 'I collect the hides of champions. Fell {n} elites, anywhere, and I will pay handsomely.'],
};
const NQ_TITLE = { gather: 'Gather {I}', scout: 'The Lookouts', rescue: 'Rescue {C}', purge: 'Break the Totems', defend: 'Hold the Farmstead', wanted: 'Wanted: {N}', investigate: 'The Vanishings', trophy: 'Trophies of the Hunt' };
const NQ_MULT = { gather: 1.1, scout: 1.0, rescue: 1.5, purge: 1.4, defend: 1.8, wanted: 1.8, investigate: 2.0, trophy: 1.6 };
{
  const gq = genQuest;
  genQuest = function (d, n) {
    const q = gq(d, n);
    if (d.role === 'guild' || d.fid || d.role === 'companion') return q;
    const rng = new RNG(WORLD_SEED + '|nq|' + d.id + '|' + n + '|' + G.chapter);
    if (q.type && !rng.chance(0.55)) return q;
    if (!isFinite(q.reward.xp) || !isFinite(q.reward.gold)) { const tm = [1, 1.1, 1.25, 1.5, 2][q.tier || 1] || 1; q.reward.xp = Math.round((24 + q.level * 16) * tm); q.reward.gold = Math.round((18 + q.level * 8) * tm); }
    const pool = NEWQ_BY_ROLE[d.role] || NEWQ, type = rng.pick(pool), loc = d.loc || { x: 0, z: 0, name: 'here', tkey: '' }, fam = G.chapterInfo.fams[q.famIdx];
    q.type = type; q.have = 0; q.need = 1; delete q.tx; delete q.tz; delete q.item; delete q.dgKey; delete q.toTkey; delete q.named; q.packId = null;
    const o = { F: fam.plural.toLowerCase(), I: '', N: '', C: '', n: 0 };
    const spots = (k, r0, r1) => { const out = []; for (let i = 0; i < k; i++) { const s = pickSpot(rng, loc, r0 + i * 15, r1 + i * 25); out.push({ x: s.x, z: s.z, got: false }); } return out; };
    if (type === 'gather') { q.item = rng.pick(GATHER_ITEMS); o.I = q.item; q.need = o.n = 4 + rng.int(0, 2); q.spots = spots(q.need, 50, 130); }
    else if (type === 'scout') { q.need = o.n = 3; q.spots = spots(3, 130, 220); q.item = 'Lookout'; }
    else if (type === 'purge') { q.need = o.n = 3; q.spots = spots(3, 70, 170); q.item = 'Cursed Totem'; }
    else if (type === 'investigate') { o.n = 3; q.need = 4; q.spots = spots(3, 60, 160); q.item = 'Clue'; q.named = genName(rng, rng.pick(RACES).style).split(' ')[0] + ' ' + rng.pick(Q_EPI); }
    else if (type === 'trophy') { q.need = o.n = 3 + rng.int(0, 2); }
    else {
      const s = pickSpot(rng, loc, type === 'defend' ? 60 : 90, type === 'defend' ? 120 : 190); q.tx = s.x; q.tz = s.z; q.packId = 'qc:' + q.id;
      if (type === 'rescue') { q.captive = rng.pick(CAPTIVE_WHO); o.C = q.captive; }
      if (type === 'wanted') { q.named = genName(rng, rng.pick(RACES).style).split(' ')[0] + ' ' + rng.pick(list('Red-Hand,the Fox,Ninefingers,Gallows-Jack,the Smiling,Black Dog,Two-Knives,the Widow')); q.wfid = rng.pick(FACTIONS).id; o.N = q.named; }
    }
    o.N = o.N || q.named || '';
    q.title = cap(fill(NQ_TITLE[type], o)); q.text = fill(rng.pick(NQ_FLAV[type]), o);
    if (q.spots) q.text += ' (' + q.spots.length + ' marked places, the nearest ' + dirText(q.spots[0].x, q.spots[0].z) + ')';
    else if (q.tx !== undefined) q.text += ' (' + dirText(q.tx, q.tz) + ')';
    const m = NQ_MULT[type]; q.reward.xp = Math.round(q.reward.xp * m); q.reward.gold = Math.round(q.reward.gold * m);
    if (type === 'defend' || type === 'wanted' || type === 'investigate') q.reward.weapon = Math.max(q.reward.weapon, 1);
    if (d.role === 'king') { q.title = 'Royal Command: ' + q.title; q.text = 'By royal decree: ' + q.text; }
    return q;
  };
}
// ----- quest objects: scattered spots, special camps -----
G.qspots = [];
function spotMesh(q, s, i) {
  const y = heightAt(s.x, s.z), g = new THREE.Group(), col = q.type === 'purge' ? '#c04aff' : q.type === 'investigate' ? '#8ad8ff' : q.type === 'scout' ? '#ffd45a' : '#9aff8a';
  let core;
  if (q.type === 'purge') { core = mkMesh(GEO.cone4, 0x3a2a30, 0.9, 3.2, 0.9, s.x, y + 1.6, s.z); g.add(mkMesh(GEO.sph, 0xffffff, 0.6, 0.6, 0.6, s.x, y + 3.4, s.z, null, col)); }
  else if (q.type === 'scout') { core = mkMesh(GEO.cyl8, 0x6a5a4a, 0.6, 4, 0.6, s.x, y + 2, s.z); g.add(mkMesh(GEO.box, 0x7a6a50, 2.4, 0.3, 2.4, s.x, y + 4, s.z)); }
  else core = mkMesh(GEO.ico, 0xffffff, 0.6, 0.9, 0.6, s.x, y + 1.1, s.z, null, col);
  g.add(core);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: hexInt(col), transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  beam.position.set(s.x, y + 30, s.z); g.add(beam);
  const lb = labelSprite(q.item + ' ' + (i + 1), col); lb.position.set(s.x, y + (q.type === 'purge' || q.type === 'scout' ? 5 : 2.8), s.z); lb.scale.set(4.6, 0.9, 1); g.add(lb);
  G.world.add(g);
  G.qspots.push({ qid: q.id, i, x: s.x, z: s.z, group: g, core });
}
function spawnQuestStuff(q) {
  if (q.ready) return;
  if (q.spots) q.spots.forEach((s, i) => { if (!s.got && !G.qspots.some((p) => p.qid === q.id && p.i === i)) spotMesh(q, s, i); });
  if ((q.type === 'rescue' || q.type === 'defend' || q.type === 'wanted') && q.packId) spawnCamp(q, { id: q.packId, x: q.tx, z: q.tz });
  if (q.type === 'investigate' && q.stage === 2) spawnCamp(q, { id: q.packId, x: q.tx, z: q.tz });
}
function dropQuestStuff(q) { for (let i = G.qspots.length - 1; i >= 0; i--) if (G.qspots[i].qid === q.id) { G.world.remove(G.qspots[i].group); G.qspots.splice(i, 1); } }
{
  const aq = acceptQuest; acceptQuest = function (q) { aq(q); if (NEWQ.includes(q.type)) spawnQuestStuff(q); };
  const rq = restoreQuestWorld; restoreQuestWorld = function () { rq(); for (const p of G.qspots) G.world.remove(p.group); G.qspots = []; for (const q of G.quests) if (NEWQ.includes(q.type)) spawnQuestStuff(q); };
  const cq = clearQuestWorld; clearQuestWorld = function () { cq(); for (const p of G.qspots) G.world.remove(p.group); G.qspots = []; };
  const ro = removeQuestObjects; removeQuestObjects = function (q) { ro(q); dropQuestStuff(q); };
  const sc = spawnCamp;
  spawnCamp = function (q, spec) {
    sc(q, spec); const pk = G.camps.get(spec.id); if (!pk || spec.optional) return;
    if (q.type === 'defend') { pk.qdef = true; pk.named = null; }
    if (q.type === 'rescue') pk.qrescue = q.captive;
    if (q.type === 'investigate') { pk.named = q.named; pk.elite = true; }
    if (q.type === 'wanted') {
      pk.qwanted = q.wfid; pk.named = q.named;
      try { const ch = soldierChar(q.wfid, 7, q.level + 2, 'wq' + q.id), hm = buildHumanoid(facLook(ch, true)); hm.g.position.copy(pk.m.g.position); hm.g.scale.multiplyScalar(1.25); pk.group.remove(pk.m.g); pk.group.add(hm.g); pk.m = hm; } catch (e) {}
    }
  };
  const bw = buildWaves;
  buildWaves = function (pack) {
    if (pack.kind !== 'camp' || pack.enc) return bw(pack);
    if (pack.qwanted) {
      const lv = pack.level, fid = pack.qwanted, rng = new RNG(hashStr(pack.id)), boss = soldierChar(fid, 7, lv + 2, 'wq' + pack.qid); boss.dark = true; boss.name = pack.named;
      const gang = []; for (let i = 0; i < 3 + Math.min(3, G.party.length); i++) gang.push({ hero: soldierChar(fid, 20 + i, lv, 'wg' + pack.qid), level: lv, elite: i === 0, k: 20 + i, aff: i === 0 ? rng.pick(AFFIX) : null });
      return [gang.slice(0, 3), [{ hero: boss, level: lv + 2, boss: true, named: pack.named, k: 0 }].concat(gang.slice(3))];
    }
    const w = bw(pack);
    if (pack.qdef) { const base = w.flat(); const out = []; for (let i = 0; i < 4; i++) out.push(base.map((s, j) => Object.assign({}, s, { k: i * 30 + j, elite: i === 3 && j === 0, level: s.level + (i >> 1) }))); return out; }
    return w;
  };
  const sb = beginArena;
  beginArena = function (keep) {
    sb(keep);
    const p = G.encPack; if (!p || keep === true) return;
    if (p.qdef) banner('Hold the farmstead', 'Four waves are coming. Do not let them through.', 2600);
    if (p.qrescue) toast('Somewhere behind the camp, ' + p.qrescue + ' is tied up and watching.');
  };
  const up = updatePickups;
  updatePickups = function (dt) {
    up(dt);
    const P = G.P;
    for (let i = G.qspots.length - 1; i >= 0; i--) {
      const s = G.qspots[i]; if (s.core) s.core.rotation.y += dt * 1.5;
      if (Math.hypot(P.pos.x - s.x, P.pos.z - s.z) > (s.core && G.quests.find((q) => q.id === s.qid && q.type === 'scout') ? 4.5 : 3.2)) continue;
      const q = G.quests.find((x) => x.id === s.qid); G.world.remove(s.group); G.qspots.splice(i, 1); if (!q || q.ready) continue;
      q.spots[s.i].got = true; q.have = Math.min(q.need, q.have + 1); sfx('pick');
      if (q.type === 'gather') toast('Gathered ' + q.item + ' (' + q.have + '/' + q.need + ')');
      else if (q.type === 'scout') toast('From the lookout you see ' + scoutSight(q) + ' (' + q.have + '/' + q.need + ')');
      else if (q.type === 'purge') { fxBurst({ x: s.x, y: heightAt(s.x, s.z) + 2, z: s.z }, 0xc04aff, 24, 8); toast('The totem shatters (' + q.have + '/' + q.need + ')'); if (Math.random() < 0.45) { const fam = G.chapterInfo.fams[q.famIdx]; setTimeout(() => { if (G.state === 'explore') startEncounter({ id: 'qa:' + q.id + ':' + s.i, x: s.x, z: s.z, level: q.level, fam, comp: [q.famIdx, q.famIdx, (q.famIdx + 1) % 3], elite: false, seed: q.seed + s.i }); }, 400); toast('Something answers the broken totem!'); } }
      else if (q.type === 'investigate') {
        toast('Clue ' + q.have + '/3: ' + ['torn cloth and a trail of black blood', 'a name scratched into a tree: ' + q.named.split(' ')[0], 'fresh tracks leading into the wild'][q.have - 1]);
        if (q.have >= 3) { q.stage = 2; const fs = q.spots[2], sp = pickSpot(new RNG(q.seed + 5), { x: fs.x, z: fs.z }, 50, 90); q.tx = sp.x; q.tz = sp.z; q.packId = 'qc:' + q.id; spawnCamp(q, { id: q.packId, x: q.tx, z: q.tz }); banner('The trail ends', q.named + ' is hiding nearby', 3000); }
      }
      questUpdate(q);
    }
  };
  const kl = kill;
  kill = function (e, src) {
    const was = e && e.dead; kl(e, src);
    if (e && !was && e.dead && e.team !== 'p' && (e.elite || e.boss || e.named)) for (const q of G.quests) if (q.type === 'trophy' && !q.ready) { q.have++; toast(q.title + ': ' + q.have + '/' + q.need); questUpdate(q); }
  };
  const qt = questTarget;
  questTarget = function (q) {
    if (q.ready || !NEWQ.includes(q.type)) return qt(q);
    if (q.spots && !(q.type === 'investigate' && q.stage === 2)) { const s = q.spots.find((x) => !x.got); return s ? { x: s.x, z: s.z } : null; }
    if (q.type === 'trophy') return null;
    return q.tx !== undefined ? { x: q.tx, z: q.tz } : null;
  };
  const pt = progressText;
  progressText = function (q) {
    if (!NEWQ.includes(q.type) || q.ready) return pt(q);
    if (q.type === 'investigate') return q.stage === 2 ? 'hunt down ' + q.named : Math.min(q.have, 3) + '/3 clues';
    if (q.spots || q.type === 'trophy') return q.have + '/' + q.need;
    return q.type === 'rescue' ? q.captive + ' is still held' : q.type === 'defend' ? 'the farmstead waits' : 'still at large';
  };
}
function scoutSight(q) { return new RNG(q.seed + q.have).pick(['a column of ' + q.famName.toLowerCase() + ' moving west', 'smoke from a burned farm', 'a camp of armed riders', 'something huge moving under the trees', 'lights where no village should be', 'an empty road — far too empty']); }
// ----- handing it in: a short film with the people involved -----
const QC_NPC = {
  slay: ['{n} {F} fewer. You can hear it, can you not? The roads are quiet again.', 'They say you came back covered in {F} blood. I believe it.'],
  clear: ['The camp is gone? All of them? I watched that smoke for weeks.', 'My children can play past the fence again. Thank you.'],
  hunt: ['{N}… dead. I lost a brother to that thing. I will sleep tonight.', 'Is that its claw? Gods. Hang it over my door.'],
  fetch: ['My {I}… I never thought I would hold it again.', 'You found the {I}! I could weep. I might.'],
  deliver: ['All the way from {G}? On those roads? Bless you.', 'I have waited months for this. Tell {G} I have not forgotten either.'],
  dungeon: ['{D} is clear? Then whatever crawled out of it will stop crawling.', 'The scouts… did you find them? No — do not tell me. Just… thank you.'],
  trial: ['The Guild bows to you. Not many can say that.', 'You beat our champion. The seal is yours, and so is our respect.'],
  gather: ['{n} sprigs of {I}, and fresh. The sick will live because of you.', 'Ah — {I}! Smell that. That is a cure, right there.'],
  scout: ['So that is what they are doing. We will double the watch tonight.', 'You climbed all {n}? Then we know where to put the walls.'],
  rescue: ['You brought {C} home. You brought them HOME.', '{C} told us how you came through that camp. Like a storm, they said.'],
  purge: ['The air feels lighter already. Whatever those totems were feeding, it is starving now.', 'All {n} broken? The priests can stop praying so hard.'],
  defend: ['The farm still stands. The family still breathes. That is your doing.', 'Four waves, they say, and you never gave an inch.'],
  wanted: ['{N} is dead? I will tear down the posters myself.', 'The caravans will run again. The whole road owes you, {H}.'],
  investigate: ['{N} was behind it all along? And you ended it. Nobody else could even find them.', 'The vanishings will stop. You did what the watch could not.'],
  trophy: ['Look at these trophies! Each one a champion. You are a monster yourself, {H}.', '{n} elite kills. I will tell the story to every hunter who walks in here.'],
};
const QC_HERO = {
  default: ['It was nothing.', 'Glad to help.', 'Someone had to.', 'Keep your doors barred anyway.', 'I would do it again.'],
  slay: ['There will be more. There always are.'], hunt: ['It fought hard. Not hard enough.'], rescue: ['They were braver than I was.'], wanted: ['They did not come quietly.'], investigate: ['The clues were there. You just needed someone to follow them.'], defend: ['The farmers fought too. Tell them that.'], trophy: ['Mind the smell.'], purge: ['Whatever was listening through those totems is angry now.'],
};
const QC_PARTY = ['That one will be a song by morning.', 'Do they always cry when you hand things in?', 'I did most of the work, for the record.', 'Do we get paid in stew or in gold this time?', 'Another happy village. I could get used to this.', 'You are getting famous, you know. It is unsettling.', 'Next time, let us pick a quest with fewer teeth.', 'I am keeping a tally of the people we have helped. It is getting long.'];
function npcActor(npc) { const g = npc.mesh.g; return { pos: { x: g.position.x, y: g.position.y, z: g.position.z }, h: 2.2 * (g.scale ? g.scale.y : 1), yaw: g.rotation.y, name: npc.data.name, m: npc.mesh }; }
function questShots(q, npc, recipient) {
  const r = CUT_RNG(), P = G.P, H = P.ch.name.split(' ')[0], A = npcActor(npc);
  const nx = A.pos.x, nz = A.pos.z; npc.mesh.g.rotation.y = A.yaw = Math.atan2(-(P.pos.x - nx), -(P.pos.z - nz));
  const o = { F: (q.famName || '').toLowerCase(), I: q.item || '', N: q.named || 'that thing', C: q.captive || 'them', D: q.dgName || 'the dungeon', G: q.giver, H, n: q.need };
  const race = RACE_BY_ID[npc.data.raceId] || RACES[0], voice = { name: npc.data.name, race };
  const shots = [];
  const gy = heightAt(nx, nz), mx = (nx + P.pos.x) / 2, mz = (nz + P.pos.z) / 2, side = r.chance(0.5) ? 1 : -1, dx = P.pos.x - nx, dz = P.pos.z - nz, L = Math.hypot(dx, dz) || 1;
  // a two-shot from the side, then the close-ups
  shots.push({ cam: (k) => [mx + (-dz / L) * side * (5 - k), gy + 2.1, mz + (dx / L) * side * (5 - k), mx, gy + 1.5, mz], who: npc.data.name, line: cap(fill(r.pick(QC_NPC[q.type] || QC_NPC.slay), o)), col: '#ffd45a', voice, d: 4.2 });
  shots.push({ cam: camClose(heroActor(), side * 0.5, 2.4), who: P.ch.name, line: r.pick((QC_HERO[q.type] || []).concat(QC_HERO.default)), col: '#e8d8b0', voice: { name: P.ch.name, race: P.ch.race }, d: 2.8 });
  if (q.type === 'rescue' && !recipient) shots.push({ cam: camClose(A, -side * 0.5, 2.6), who: cap(q.captive), line: r.pick(['I thought nobody would come.', 'They said you would never find me. I told them they did not know you.', 'Can we go home now? Please?']), col: '#9ff0b0', d: 3.2, voice: { name: 'captive', race } });
  const f = G.followers && G.followers.length && r.chance(0.65) ? r.pick(G.followers) : null;
  if (f) { const fa = { pos: { x: f.x, y: f.m.g.position.y, z: f.z }, h: 2.2 * (f.ch.race.sc || 1), yaw: Math.atan2(-(nx - f.x), -(nz - f.z)), name: f.ch.name }; f.m.g.rotation.y = fa.yaw; shots.push({ cam: camClose(fa, side * 0.5, 2.4), who: f.ch.name, line: r.pick(QC_PARTY), col: '#9ff0b0', voice: f.ch, d: 3 }); }
  shots.push({ cam: camClose(A, -side * 0.5, 2.3), who: npc.data.name, line: q.done && !recipient ? q.done : r.pick(['Take this. You have earned it.', 'It is not much, but it is yours.', 'Go well, ' + H + '.']), col: '#ffd45a', voice, d: 3.2 });
  return shots;
}
{
  const dc = dialogClick;
  dialogClick = function (e) {
    const t = e.target && e.target.closest && e.target.closest('[data-d]'), a = t && t.dataset.d, npc = G.dialog, d = npc && npc.data;
    if (!d || !npc.mesh || G.cutsOff || (a !== 'qturn' && a !== 'qdeliver')) return dc(e);
    const q = a === 'qturn' ? G.quests.find((x) => x.giverId === d.id) : G.quests.find((x) => x.type === 'deliver' && !x.ready && d.loc && x.toTkey === d.loc.tkey);
    if (!q) return dc(e);
    dc(e); // rewards are paid here, exactly as before
    const reward = rewardText(q), shots = questShots(q, npc, a === 'qdeliver');
    closeDialog();
    playCut(shots, () => { openDialog(npc); dlgText('Quest complete: ' + q.title + '\n\nReceived: ' + reward + '.', [['Back', 'back'], ['Leave', 'leave']]); });
  };
}
