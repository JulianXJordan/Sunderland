// ---------- procedural quest engine, dialogs, waypoints, special skills ----------
const QMAX = { citizen: 2, wanderer: 1, guild: 5, mayor: 5, priest: 3, innkeeper: 1, merchant: 1, smith: 1, armorer: 1, scholar: 1, tamer: 1 };
function qmaxFor(d) {
  if (d.role === 'board') return 3 + 3 * tierOfKey(d.loc ? d.loc.tkey : '');
  if (d.role === 'king') return 12;
  if (d.role === 'mayor') return 5 + 2 * Math.max(0, tierOfKey(d.loc ? d.loc.tkey : '') - 3);
  return QMAX[d.role] || 0;
}
const Q_ITEMS = list('Silver Locket,Ancestral Blade,Stolen Ledger,Sunstone Shard,Grave Candle,Hollow Idol,Signet Ring,Sealed Reliquary,Cracked Lantern,Moonlit Chalice,Bundle of Letters,Hunting Horn');
const Q_EPI = list('Flayer,the Unyielding,the Pale,the Ravenous,Gloom,the Brute,the Whisperer,the Scarred');
const Q_CAMP = list('Raider Camp,Ambush,Warband,Den,Lair,Outpost');
const Q_FLAV = {
  slay: ['%P keep circling the roads at dusk.', 'Our herds keep vanishing, and the tracks belong to %P.', 'Nobody sleeps well while %P still roam.'],
  clear: ['A band of %P has dug in nearby. They have to be driven out.', 'Something is gathering %P near the old road. End it before it grows.'],
  hunt: ['%N has been picking off travelers. I want it gone.', '%N took three wagons last month. Bring me proof it is dead.'],
  fetch: ['My %I was lost out there. I cannot make that walk myself.', 'Someone dropped a %I when the raiders came. It matters more than I can say.'],
  deliver: ['This %I has to reach %T, and the roads are not kind. Will you carry it?', 'Take this %I to %T for me. Tell them I have not forgotten.'],
  dungeon: ['Everything dark in this land seems to crawl out of %D. Clear it.', 'The scouts who went into %D never wrote back. Find out why.'],
  trial: ['The Guild does not hand out its last seal. Face our champion and earn it.'],
};
const GUILD_STEPS = ['Prove Yourself', 'The Missing Ledger', 'Unmask the Informant', 'Into the Dark', 'The Final Seal'];
const GUILD_TEXT = [
  'First, thin the numbers of the things that stalk our roads. The Guild only counts what it can see.',
  'A ledger of our contracts was stolen. Whoever holds it can ruin us. Recover it.',
  'One of our own sold the ledger. He now rides with a pack and thinks himself untouchable. End him.',
  'The trail leads to a place nobody comes back from. Clear it, and the Guild will remember your name.',
  'Everything you have done has led here. Defeat our champion in the trial, and the seal is yours.',
];
function pickSpot(rng, loc, rmin, rmax) {
  let x = loc.x, z = loc.z;
  for (let k = 0; k < 50; k++) {
    const a = rng.range(0, TAU), r = rng.range(rmin, rmax) * (1 + k * 0.025);
    x = loc.x + Math.cos(a) * r; z = loc.z + Math.sin(a) * r;
    if (rawH(x, z) > WL + 1.0 && !nearTown(x, z, 110)) return { x, z };
  }
  return { x, z };
}
function dirText(x, z) {
  const P = G.P, dx = x - P.pos.x, dz = z - P.pos.z;
  const idx = ((Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) % 8) + 8) % 8;
  return COMPASS[idx] + ', ' + Math.round(Math.hypot(dx, dz)) + ' m';
}
function otherTown(loc, rng) {
  const cx = Math.floor(loc.x / CELL), cz = Math.floor(loc.z / CELL), list2 = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const t = townInfo(cx + i, cz + j); if (t && t.key !== loc.tkey && !(typeof isRuined === 'function' && isRuined(t.key))) list2.push(t); }
  if (!list2.length) return null;
  list2.sort((a, b) => Math.hypot(a.x - loc.x, a.z - loc.z) - Math.hypot(b.x - loc.x, b.z - loc.z));
  return list2[Math.min(list2.length - 1, rng.int(0, 2))];
}
function genQuest(d, n) {
  const rng = new RNG(WORLD_SEED + '|q|' + d.id + '|' + n + '|' + G.chapter);
  const loc = d.loc || { x: 0, z: 0, name: 'here', tkey: '' };
  const level = clamp(packLevel(loc.x, loc.z) + (G.chapter - 1) * 2, 1, 70);
  const fams = G.chapterInfo.fams;
  const tier = loc.kind === 'town' ? tierOfKey(loc.tkey) : 1;
  let type;
  if (d.role === 'king') type = weighted(rng, { hunt: 3, dungeon: 3, clear: 2, slay: 1 });
  else if (d.role === 'board') type = weighted(rng, tier >= 3 ? { slay: 2, clear: 3, hunt: 3, dungeon: 2, deliver: 1, fetch: 1 } : tier >= 2 ? { slay: 3, clear: 2, hunt: 2, dungeon: 1, fetch: 2, deliver: 1 } : { slay: 3, fetch: 2 });
  else if (d.role === 'guild') type = ['slay', 'fetch', 'hunt', 'dungeon', 'trial'][n];
  else if (d.fid) type = ['slay', 'fetch', 'clear', 'hunt', 'dungeon', 'trial'][n];
  else if (d.role === 'priest') type = ['fetch', 'clear', 'fetch'][n];
  else if (d.role === 'mayor') type = rng.pick(['slay', 'clear', 'deliver', 'fetch', 'hunt', 'clear']);
  else type = weighted(rng, tier >= 2 ? { slay: 3, clear: 2, fetch: 3, deliver: 2, hunt: 1, dungeon: 1 } : tier === 1 ? { slay: 3, clear: 1, fetch: 3, deliver: 2 } : { slay: 3, fetch: 3, deliver: 2 });
  let dgT = null, town = null;
  if (type === 'dungeon') { const l = nearestDungeons(loc.x, loc.z, 1500).find((o) => !G.dgDone.has(o.d.key)); if (l) dgT = l.d; else type = 'slay'; }
  if (type === 'deliver') { town = otherTown(loc, rng); if (!town) type = 'fetch'; }
  const fi = rng.int(0, 2), fam = fams[fi], seed = rng.int(1, 1e9);
  const q = { id: d.id + '#' + n, giverId: d.id, giver: d.name, role: d.role, at: loc.name, loc: { x: loc.x, z: loc.z }, level, type, have: 0, need: 1, ready: false, seed, famIdx: fi, famId: fam.id, famName: fam.plural, chain: null, reward: {} };
  const tm = [1, 1.1, 1.25, 1.5, 2][tier], mult0 = { slay: 1, clear: 1.3, fetch: 1.1, deliver: 0.9, hunt: 1.7, dungeon: 3, trial: 3.2 }[type], mult = mult0 * tm;
  q.reward = { xp: Math.round((24 + level * 16) * mult), gold: Math.round((18 + level * 8) * mult), potion: rng.chance(0.35) ? 1 : 0, weapon: type === 'trial' ? 4 : d.role === 'guild' && n >= 2 ? 2 : type === 'dungeon' ? 1 : tier >= 4 ? 2 : tier >= 3 && type !== 'slay' ? 1 : d.role === 'board' && n % 3 === 2 ? 1 : 0 };
  q.tkey = loc.kind === 'town' ? loc.tkey : null; q.tier = tier;
  const flav = (arr, f) => rng.pick(arr).replace('%P', fam.plural.toLowerCase()).replace('%I', f.item || '').replace('%T', f.town || '').replace('%N', f.named || '').replace('%D', f.dg || '');
  const f = {};
  if (type === 'slay') {
    q.need = clamp(3 + Math.floor(level / 3), 3, 9);
    q.title = 'Cull the ' + fam.plural; q.text = flav(Q_FLAV.slay, f) + ' Slay ' + q.need + ' ' + fam.plural.toLowerCase() + ' anywhere in the wild.';
  } else if (type === 'clear' || type === 'hunt' || type === 'trial') {
    const sp = pickSpot(rng, loc, type === 'trial' ? 130 : 90, type === 'trial' ? 230 : 190);
    q.tx = sp.x; q.tz = sp.z; q.packId = 'qc:' + q.id;
    if (type === 'hunt' || type === 'trial') q.named = genName(rng, rng.pick(RACES).style).split(' ')[0] + ' ' + rng.pick(Q_EPI);
    f.named = q.named;
    if (type === 'clear') { q.title = 'Break the ' + rng.pick(Q_CAMP); q.text = flav(Q_FLAV.clear, f) + ' Defeat them at the marked place (' + dirText(sp.x, sp.z) + ').'; }
    else if (type === 'hunt') { q.title = 'Hunt ' + q.named; q.text = flav(Q_FLAV.hunt, f) + ' It lurks at the marked place (' + dirText(sp.x, sp.z) + ').'; }
    else { q.title = 'Trial of the Guild'; q.text = GUILD_TEXT[4] + ' Your opponent, ' + q.named + ', waits at the marked place (' + dirText(sp.x, sp.z) + ').'; }
  } else if (type === 'fetch') {
    q.item = rng.pick(Q_ITEMS); f.item = q.item;
    const sp = pickSpot(rng, loc, 80, 200); q.tx = sp.x; q.tz = sp.z; q.guard = rng.chance(0.6); q.packId = 'qg:' + q.id;
    q.title = 'Recover the ' + q.item; q.text = flav(Q_FLAV.fetch, f) + ' Look for a glow at the marked place (' + dirText(sp.x, sp.z) + ')' + (q.guard ? ', though something guards it.' : '.');
  } else if (type === 'deliver') {
    q.item = rng.pick(['sealed letter', 'medicine satchel', 'small crate', 'bundle of letters']); f.item = q.item; f.town = town.name;
    q.toTkey = town.key; q.tx = town.x; q.tz = town.z; q.toName = town.name;
    q.title = 'Deliver to ' + town.name; q.text = flav(Q_FLAV.deliver, f) + ' ' + cap(town.name) + ' lies ' + dirText(town.x, town.z) + '.';
  } else if (type === 'dungeon') {
    q.dgKey = dgT.key; q.tx = dgT.x; q.tz = dgT.z; q.dgName = dgT.name; f.dg = dgT.name;
    q.title = 'Clear ' + dgT.name; q.text = flav(Q_FLAV.dungeon, f) + ' It lies ' + dirText(dgT.x, dgT.z) + '.';
  }
  if (d.role === 'guild') {
    q.chain = { name: GUILD_STEPS[n], step: n + 1, of: 5 };
    q.title = 'Guild ' + (n + 1) + '/5: ' + GUILD_STEPS[n]; q.text = GUILD_TEXT[n] + ' ' + q.text;
  }
  if (d.fid) {
    const F = FAC[d.fid];
    q.chain = { name: F.steps[n], step: n + 1, of: 6 }; q.fid = d.fid;
    q.title = F.short + ' ' + (n + 1) + '/6: ' + F.steps[n]; q.text = FTEXT[n] + ' ' + (type === 'trial' ? 'Our champion, ' + q.named + ', waits at the marked place (' + dirText(q.tx, q.tz) + ').' : q.text);
    q.reward.xp = Math.round(q.reward.xp * 1.4); q.reward.gold = Math.round(q.reward.gold * 1.4); if (n >= 2) q.reward.weapon = Math.max(q.reward.weapon, 2);
  }
  if (d.role === 'king') { q.title = 'Royal Command: ' + q.title; q.text = 'By royal decree: ' + q.text; }
  else if (tier >= 3 && !q.chain) q.text = 'The city watch asks: ' + q.text;
  q.done = rng.pick(['Well done. That is a weight off this place.', 'You came back. I did not think you would. Take this.', 'Good work. Word of this will travel.']);
  return q;
}
function questFor(d) {
  const n = G.qn[d.id] || 0;
  if (n >= qmaxFor(d)) return null;
  if (G.quests.some((q) => q.giverId === d.id)) return null;
  return genQuest(d, n);
}
function npcQuestState(d) {
  if (!G || !G.quests) return 'none';
  const act = G.quests.find((q) => q.giverId === d.id);
  if (act) return act.ready ? 'turnin' : 'active';
  if (d.role !== 'companion' && d.loc && G.quests.some((q) => q.type === 'deliver' && q.toTkey === d.loc.tkey)) return 'turnin';
  if ((G.qn[d.id] || 0) < qmaxFor(d)) return 'offer';
  return 'none';
}
function progressText(q) {
  if (q.type === 'slay') return q.have + '/' + q.need + ' ' + q.famName.toLowerCase();
  if (q.ready) return 'done — report back to ' + q.giver;
  if (q.type === 'fetch') return q.got ? 'recovered' : 'not yet found';
  if (q.type === 'deliver') return 'carrying the ' + q.item;
  if (q.type === 'dungeon') return 'not yet cleared';
  return 'not yet defeated';
}
function rewardText(q) {
  const r = q.reward, bits = [r.xp + ' xp', r.gold + ' gold'];
  if (r.potion) bits.push('a potion');
  if (r.weapon) bits.push('a fine weapon');
  return bits.join(', ');
}
// ----- quest objects in the world -----
function spawnCamp(q, spec) {
  const id = spec.id;
  if (G.camps.has(id)) return;
  const fam = G.chapterInfo.fams[q.famIdx], rng = new RNG(q.seed + (spec.optional ? 77 : 0));
  const big = !spec.optional && (q.type === 'hunt' || q.type === 'trial');
  const lvl = q.level + (q.type === 'trial' ? 3 : big ? 2 : 0);
  const comp = [];
  const n = big ? 2 : clamp(3 + Math.floor(lvl / 6), 3, 6);
  for (let i = 0; i < n; i++) comp.push(rng.int(0, 2));
  const pack = { id, kind: 'camp', qid: q.id, optional: !!spec.optional, x: spec.x, z: spec.z, level: lvl, fam, comp, elite: big || rng.chance(0.35), named: big ? q.named : null, trial: q.type === 'trial', t: 0 };
  const y = heightAt(spec.x, spec.z), m = buildMonster(fam, big ? 1.7 : 1.3, rng);
  m.g.position.set(spec.x, y, spec.z); pack.m = m;
  const g = new THREE.Group(), items = [];
  setPropPalette(biomeAt(spec.x, spec.z));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, rr = 5 + rng.range(0, 2); items.push({ geo: GEO.cone4, m: mat(spec.x + Math.cos(a) * rr, y + 1.2, spec.z + Math.sin(a) * rr, 1.1, 2.6 + rng.range(0, 1), 1.1, 0.1, a, 0.15), c: C('#3a3030') }); }
  items.push({ geo: GEO.cyl, m: mat(spec.x + 3, y + 0.3, spec.z + 2, 1.2, 0.6, 1.2), c: C('#4a3426') });
  const lb = labelSprite((big ? q.named : 'Lv ' + lvl + ' ' + (spec.optional ? 'Guards' : 'Camp')), spec.optional ? '#ff9a8a' : '#ffd45a');
  lb.position.set(spec.x, y + 4.8 * (big ? 1.6 : 1.2), spec.z); lb.scale.set(7, 1.3, 1);
  g.add(m.g, propMesh(items), lb);
  pack.group = g; G.world.add(g); G.camps.set(id, pack);
}
function spawnPickup(q) {
  if (G.pickups.some((p) => p.qid === q.id)) return;
  const y = heightAt(q.tx, q.tz), g = new THREE.Group();
  const gem = mkMesh(GEO.ico, 0xffffff, 0.9, 1.3, 0.9, q.tx, y + 1.4, q.tz, null, '#ffe070');
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 90, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  beam.position.set(q.tx, y + 45, q.tz);
  const lb = labelSprite(q.item, '#ffe070'); lb.position.set(q.tx, y + 3.2, q.tz); lb.scale.set(5, 0.95, 1);
  g.add(gem, beam, lb); G.world.add(g);
  G.pickups.push({ qid: q.id, x: q.tx, z: q.tz, gem, group: g });
  if (q.guard) spawnCamp(q, { id: q.packId, x: q.tx + 14, z: q.tz + 9, optional: true });
}
function updatePickups(dt) {
  const P = G.P;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const p = G.pickups[i]; p.gem.rotation.y += dt * 2; p.gem.position.y += Math.sin(G.time * 3) * 0.004;
    if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 3.4) {
      const q = G.quests.find((x) => x.id === p.qid);
      G.world.remove(p.group); G.pickups.splice(i, 1);
      if (q) { q.got = true; q.have = 1; sfx('pick'); toast('Recovered: ' + q.item + '.'); questUpdate(q); }
    }
  }
}
function removeQuestObjects(q) {
  for (const id of [q.packId, 'qg:' + q.id]) { const c = id && G.camps.get(id); if (c) { G.world.remove(c.group); G.camps.delete(id); } }
  for (let i = G.pickups.length - 1; i >= 0; i--) if (G.pickups[i].qid === q.id) { G.world.remove(G.pickups[i].group); G.pickups.splice(i, 1); }
}
function clearQuestWorld() {
  for (const [id, c] of G.camps) G.world.remove(c.group);
  G.camps.clear();
  for (const p of G.pickups) G.world.remove(p.group);
  G.pickups = [];
}
function restoreQuestWorld() {
  clearQuestWorld();
  for (const q of G.quests) {
    if (q.ready) continue;
    if (q.type === 'clear' || q.type === 'hunt' || q.type === 'trial') spawnCamp(q, { id: q.packId, x: q.tx, z: q.tz });
    if (q.type === 'fetch' && !q.got) spawnPickup(q);
  }
}
function acceptQuest(q) {
  G.quests.push(q); G.track = q.id;
  if (q.type === 'clear' || q.type === 'hunt' || q.type === 'trial') spawnCamp(q, { id: q.packId, x: q.tx, z: q.tz });
  if (q.type === 'fetch') spawnPickup(q);
  toast('Quest accepted: ' + q.title); sfx('pick');
  refreshNpcLabels(); saveGame();
}
function questUpdate(q) {
  if (q.have >= q.need && !q.ready) {
    q.ready = true;
    if (q.type !== 'deliver') { toast('Quest ready: return to ' + q.giver + ' at ' + q.at + '.'); banner('Quest complete', q.title + ' — report to ' + q.giver, 3200); }
    refreshNpcLabels();
  } else if (!q.ready && q.type === 'slay') toast(q.title + ': ' + q.have + '/' + q.need);
}
function completeQuest(q) {
  const r = q.reward, ch = G.P.ch, rng = new RNG(Date.now() & 0xfffffff);
  G.quests = G.quests.filter((x) => x !== q);
  removeQuestObjects(q);
  G.qn[q.giverId] = (G.qn[q.giverId] || 0) + 1; G.qdone++;
  if (q.tkey) townRepAdd(q.tkey);
  if (G.track === q.id) G.track = G.quests.length ? G.quests[0].id : null;
  G.gold += r.gold; addXp(r.xp);
  if (r.potion) { G.potions++; toast('Received a health potion.'); }
  if (r.weapon) {
    const w = genItem(rng, q.level + 2, rng.chance(0.5) ? 'weapon' : randSlot(rng), r.weapon, ch.cls);
    toast('Reward: ' + w.name); giveItem(w, true);
  }
  sfx('level'); toast('Quest complete: ' + q.title + ' (+' + r.xp + ' xp, +' + r.gold + 'g)');
  factionQuestDone(q);
  if (q.chain && !q.fid && q.chain.step === q.chain.of) banner('The Guild’s seal is yours', 'The Final Seal — quest chain complete', 4600);
  refreshNpcLabels(); saveGame();
}
function questKill(e) {
  for (const q of G.quests) if (q.type === 'slay' && !q.ready && q.famId === e.fam.id) { q.have++; questUpdate(q); }
}
// ----- special skills from dungeons -----
function genSpecial(dg, ch) {
  const rng = new RNG(WORLD_SEED + '|sp|' + dg.key), T = BIOMES[dg.theme];
  const used = { shapes: new Set(ch.kit.map((s) => s.shape)), names: new Set() };
  const terr = rng.chance(0.3), base = terr ? genTerrainSkill(rng, ch.race, ch.cls, used, 2) : genSkill(rng, ch.race, ch.cls, used, rng.chance(0.5) ? 4 : 2);
  const rooms = dgRooms(dg), tier = clamp(1 + Math.floor(rooms / 9), 1, 3);
  let sk = Object.assign({}, base, { el: T.el, special: true, src: dg.name, seed: rng.int(1, 1e9), power: base.power * (1.15 + Math.min(rooms, 60) * 0.035), mods: base.mods.slice() });
  const dmg = DMG_SHAPES.has(sk.shape), pool = (dmg ? Object.keys(MODS).filter((m) => !(MODS[m].only && !MODS[m].only.includes(sk.shape))) : ['swift', 'wide']).filter((m) => !sk.mods.includes(m));
  if (sk.mods.length < 3 && pool.length) sk.mods.push(rng.pick(pool));
  if (rooms >= 12 && pool.length > 1) { const rest = pool.filter((m) => !sk.mods.includes(m)); if (rest.length) sk.mods.push(rng.pick(rest)); }
  if (tier > 1) sk = evolveSkill(sk, tier);
  sk.special = true; sk.src = dg.name; sk.base = base.base; sk.name = T.pre + ' ' + base.base + ['', ' II', ' III', ' IV'][tier - 1];
  return sk;
}
function offerSpecial(dg) {
  const P = G.P, ch = P.ch;
  if (!ch.over) ch.over = [null, null, null, null, null];
  const sk = genSpecial(dg, ch);
  const empty = P.kit.findIndex((s, i) => !s && (typeof SLOT_LEVELS === 'undefined' || (SLOT_LEVELS[i] || 0) <= ch.level));
  if (empty >= 0) { ch.over[empty] = sk; refreshPlayer(true); banner('New skill: ' + sk.name, 'Taken from ' + dg.name, 4200); toast(skillDesc(sk)); saveGame(); return; }
  G.paused = true; G.dialog = { special: sk };
  $('dialog').classList.remove('hidden');
  $('dwho').textContent = 'Spoils of ' + dg.name; $('dsub').textContent = 'A new skill: ' + sk.name;
  dlgText(skillDesc(sk) + ' Your unlocked skill slots are full. Choose a skill to forget and take this one in its place.', P.kit.map((s, i) => (s ? ['Forget ' + (i + 1) + '. ' + s.name, 'forget:' + i] : null)).filter(Boolean).concat([['Decline the gift', 'declinesk']]));
}
function takeSpecial(i) {
  const sk = G.dialog.special, ch = G.P.ch;
  if (!ch.over) ch.over = [null, null, null, null, null];
  const old = G.P.kit[i].name;
  ch.over[i] = sk; refreshPlayer(true); closeDialog();
  banner('New skill: ' + sk.name, 'You forgot ' + old, 4200); saveGame();
}
// ----- results hooks -----
function onPackDefeated(pack) {
  if (pack.kind === 'camp') {
    const c = G.camps.get(pack.id); if (c) { G.world.remove(c.group); G.camps.delete(pack.id); }
    const q = G.quests.find((x) => x.id === pack.qid);
    if (q) { if (pack.optional) q.guardDead = true; else { q.have = q.need; questUpdate(q); } }
  } else if (pack.kind === 'dungeon') {
    G.dgDone.add(pack.dg.key);
    const b = DGB.get(pack.dg.key); if (b) { G.world.remove(b.group); DGB.delete(pack.dg.key); }
    for (const q of G.quests) if (q.type === 'dungeon' && q.dgKey === pack.dg.key && !q.ready) { q.have = q.need; questUpdate(q); }
    setTimeout(() => { if (G.state === 'explore') offerSpecial(pack.dg); else setTimeout(() => offerSpecial(pack.dg), 1500); }, 900);
  }
}
// ----- dialogs -----
function npcMenu(npc, text) {
  const d = npc.data, opts = [], q = G.quests.find((x) => x.giverId === d.id);
  const dq = G.quests.find((x) => x.type === 'deliver' && !x.ready && d.role !== 'companion' && d.loc && x.toTkey === d.loc.tkey);
  if (dq) opts.push(['Hand over the ' + dq.item + ' (' + dq.title + ')', 'qdeliver']);
  if (q) opts.push(q.ready ? ['Report: ' + q.title, 'qturn'] : ['About your request: ' + q.title + ' (' + progressText(q) + ')', 'qprog']);
  else if ((G.qn[d.id] || 0) < qmaxFor(d)) opts.push([d.fid ? 'Ask what ' + FAC[d.fid].n + ' needs done' : d.role === 'guild' ? 'Ask for the Guild’s next task' : d.role === 'board' ? 'Look over the contract board' : d.role === 'king' ? 'Ask what the crown requires' : 'Ask if they need help', 'qoffer']);
  if (d.role === 'companion') opts.push(['Ask why they fight', 'why'], ['Invite to your party', 'recruit']);
  if (d.role === 'innkeeper') opts.push(['Rest by the fire (heal and save)', 'rest'], ['Buy a health potion (' + WP(20, 'potion', 0, 1) + 'g)', 'buy'], ['Ask for rumors', 'rumor']);
  if (d.role === 'merchant') opts.push(['Buy a health potion (' + WP(15, 'potion', 0, 1) + 'g)', 'mbuy'], ['Buy 3 potions (' + WP(40, 'potion', 0, 3) + 'g)', 'mbuy3']);
  if (d.role === 'smith') { const f = forgeOffer(); opts.push(['Commission ' + f.w.name + ' (dmg ' + f.w.dmg + ') for ' + f.cost + 'g', 'forge']); }
  if (d.role === 'priest') opts.push(['Ask for healing (free)', 'heal']);
  factionMenu(npc, opts);
  shopMenu(npc, opts);
  opts.push(['Leave', 'leave']);
  dlgText(text, opts);
}
function forgeOffer() {
  const ch = G.P.ch, rng = new RNG(hashStr(G.seed + '|forge|' + (G.forgeN || 0) + '|' + ch.level));
  const w = genWeapon(rng, ch.level + 3, wtype(ch), 1, ch.cls);
  if (wtype(ch) === 'sword') { const nv = (G.forgeN || 0) % 2 ? 7 : 11, old = WVAR.sword[w.vi][0]; w.name = w.name.replace(old, WVAR.sword[nv][0]); w.vi = nv; } // the smith works from two antique patterns
  return { w, cost: Math.max(Math.round(w.dmg * 7), Math.round(itemValue(w) * 2.2)) };
}
function openDialog(npc) {
  G.paused = true; G.dialog = npc;
  document.exitPointerLock && document.exitPointerLock();
  $('dialog').classList.remove('hidden');
  const d = npc.data, race = RACE_BY_ID[d.raceId] || RACES[0];
  $('dwho').textContent = d.name;
  $('dsub').textContent = race.n + ' • ' + (d.role === 'companion' ? CLS_BY_ID[d.clsId].n + ' • ' + d.persona : ((NPC_LOOK[d.role] || {}).tag || 'Villager')) + (d.loc ? ' • ' + d.loc.name : '');
  npcMenu(npc, d.role === 'companion' ? '“' + d.greet + '”' : '“' + d.greet + '”');
}
function dialogClick(e) {
  const t = e.target.closest('[data-d]');
  if (!t || !G.dialog) return;
  const a = t.dataset.d;
  if (G.dialog.camp) return campClick(a);
  if (G.dialog.special) { if (a.startsWith('forget:')) return takeSpecial(+a.slice(7)); if (a === 'declinesk') { if (G.dialog.special.refund) G.gold += G.dialog.special.refund; return closeDialog(); } return; }
  const npc = G.dialog, d = npc.data;
  if (a === 'leave') return closeDialog();
  if (a === 'back') return npcMenu(npc, '“' + d.greet + '”');
  if (factionClick(a, npc)) return;
  if (shopClick(a, npc)) return;
  if (a === 'why') return dlgText('“' + d.grudge + '”', [['Invite to your party', 'recruit'], ['Leave', 'leave']]);
  if (a === 'recruit') {
    if (G.party.length >= 3) return dlgText('Your party is full. Dismiss someone from the Party tab first.', [['Leave', 'leave']]);
    const ch = { name: d.name, race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: Math.max(1, G.P.ch.level - 1), xp: 0, comp: d, weapon: null };
    ch.kit = genKit(d.seed, ch.race, ch.cls);
    G.party.push(ch); G.recruited.add(d.id);
    npc.gone = true; npc.mesh.g.visible = false; npc.label.visible = false;
    toast(d.name + ' joins your party!'); sfx('pick');
    return dlgText('“' + d.join + '”', [['Onward', 'leave']]);
  }
  if (a === 'rest') { G.P.hp = G.P.maxHp; G.P.mana = G.P.maxMana; G.P.stam = G.P.maxStam; saveGame(); toast('You rest by the fire. Game saved.'); return dlgText('The fire pops. You wake rested, with the road still waiting.', [['Leave', 'leave']]); }
  if (a === 'buy') { const c1 = WP(20, 'potion', 0, 1); if (G.gold >= c1) { G.gold -= c1; G.potions++; sfx('pick'); return dlgText('One potion, clear and bitter. You now carry ' + G.potions + '.', [['Buy another (' + WP(20, 'potion', 0, 1) + 'g)', 'buy'], ['Leave', 'leave']]); } return dlgText('Come back when your purse is heavier.', [['Leave', 'leave']]); }
  if (a === 'mbuy' || a === 'mbuy3') {
    const n = a === 'mbuy' ? 1 : 3, c = a === 'mbuy' ? WP(15, 'potion', 0, 1) : WP(40, 'potion', 0, 3);
    if (G.gold < c) return dlgText('Coin first, miracles after.', [['Back', 'back']]);
    G.gold -= c; G.potions += n; sfx('pick'); return dlgText('Sold. You now carry ' + G.potions + ' potions.', [['Back', 'back'], ['Leave', 'leave']]);
  }
  if (a === 'forge') {
    const f = forgeOffer(), ch = G.P.ch;
    if (G.gold < f.cost) return dlgText('That needs ' + f.cost + ' gold. Come back when you have it.', [['Back', 'back']]);
    G.gold -= f.cost; G.forgeN = (G.forgeN || 0) + 1;
    const r = giveItem(f.w, true); sfx('pick');
    return dlgText(r === 'equipped' ? 'The smith hands over ' + f.w.name + '. It is now in your grip.' : r === 'bag' ? 'The smith wraps ' + f.w.name + ' for your bag — not better than what you carry, but it is yours.' : 'Your bag is full; the smith buys it back.', [['Back', 'back'], ['Leave', 'leave']]);
  }
  if (a === 'heal') { G.P.hp = G.P.maxHp; G.P.mana = G.P.maxMana; G.P.stam = G.P.maxStam; sfx('level'); toast('The priest’s light closes your wounds.'); return dlgText('Go with the light. It will not follow you into the dark, so be quick.', [['Back', 'back'], ['Leave', 'leave']]); }
  if (a === 'rumor') {
    const cI = G.chapterInfo, f = cI.fams[Math.floor(Math.random() * 3)], dgs = nearestDungeons(G.P.pos.x, G.P.pos.z, 900).filter((o) => !G.dgDone.has(o.d.key));
    let txt = 'Travelers say the ' + f.plural.toLowerCase() + ' ' + ABIL_TXT[f.abil] + '. And ' + cI.herald.name + ' still waits at ' + cI.herald.lair + ', where the sky is bright with a pillar of light.';
    if (dgs.length) txt += ' They also whisper about ' + dgs[0].d.name + ', ' + dirText(dgs[0].d.x, dgs[0].d.z) + '. Whatever sleeps there guards something worth taking.';
    return dlgText('“' + txt + '”', [['Back', 'back'], ['Leave', 'leave']]);
  }
  if (a === 'qoffer') {
    const q = questFor(d);
    if (!q) return npcMenu(npc, G.quests.some((x) => x.giverId === d.id) ? '“One thing at a time — see to what I already asked of you first.”' : '“Nothing more for now. You have done enough.”');
    G.offer = q;
    return dlgText('“' + q.text + '”\n\nReward: ' + rewardText(q) + '. Recommended level ' + q.level + '.', [['Accept: ' + q.title, 'qaccept'], ['Not now', 'back']]);
  }
  if (a === 'qaccept') { const q = G.offer; if (!q) return npcMenu(npc, d.greet); acceptQuest(q); G.offer = null; return dlgText('“Thank you. Follow the marker on your compass — I will be here.”', [['Leave', 'leave']]); }
  if (a === 'qprog') { const q = G.quests.find((x) => x.giverId === d.id); return dlgText('“' + q.text + '”\n\nProgress: ' + progressText(q) + '.', [['Back', 'back'], ['Leave', 'leave']]); }
  if (a === 'qturn') { const q = G.quests.find((x) => x.giverId === d.id); if (!q) return closeDialog(); completeQuest(q); return dlgText('“' + q.done + '”\n\nReceived: ' + rewardText(q) + '.', [['Back', 'back'], ['Leave', 'leave']]); }
  if (a === 'qdeliver') {
    const q = G.quests.find((x) => x.type === 'deliver' && !x.ready && d.loc && x.toTkey === d.loc.tkey);
    if (!q) return npcMenu(npc, d.greet);
    q.have = q.need; q.ready = true;
    // delivery pays out here, and the sender is still credited
    completeQuest(q);
    return dlgText('“Bless you for carrying this all that way.”\n\nReceived: ' + rewardText(q) + '.', [['Back', 'back'], ['Leave', 'leave']]);
  }
}
// ----- menu: quests tab -----
function questsTabHtml() {
  let h = '<p class="hint">Quests come from villagers, wanderers at camps and shrines, and the city’s guild, mayor and temple. Completed: ' + G.qdone + ' • Dungeons cleared: ' + G.dgDone.size + '</p>';
  if (!G.quests.length) h += '<p>No active quests. Talk to people marked with a gold “!”.</p>';
  G.quests.forEach((q) => {
    const tgt = questTarget(q);
    h += '<div class="skl"><b style="color:' + (q.ready ? 'var(--green)' : 'var(--gold)') + '">' + esc(q.title) + (G.track === q.id ? ' <span class="tag">Tracked</span>' : '') + (q.chain ? ' <span class="tag">' + (q.fid ? 'Faction story' : 'Guild chain') + '</span>' : '') + '</b>' +
      esc(q.text) + '<br><span class="hint">From ' + esc(q.giver) + ' in ' + esc(q.at) + ' • Lv ' + q.level + ' • ' + esc(progressText(q)) + (tgt ? ' • ' + dirText(tgt.x, tgt.z) : '') + ' • Reward: ' + esc(rewardText(q)) + '</span><br>' +
      '<button class="btn alt" style="padding:2px 8px;font-size:12px" data-qt="' + q.id + '">Track</button> <button class="btn alt" style="padding:2px 8px;font-size:12px" data-qa="' + q.id + '">Abandon</button></div>';
  });
  h += factionsHtml();
  return h;
}
// ----- waypoints -----
function questTarget(q) {
  if (q.ready) return q.loc;
  if (q.type === 'slay') return null;
  if (q.type === 'fetch') return q.got ? q.loc : { x: q.tx, z: q.tz };
  return { x: q.tx, z: q.tz };
}
function waypointList() {
  const out = [];
  if (G.bossPack) out.push({ x: G.bossPack.x, z: G.bossPack.z, ic: '☠', c: '#d9a8ff', t: G.chapterInfo.herald.name });
  const tq = G.quests.find((q) => q.id === G.track);
  if (tq) { const t = questTarget(tq); if (t) out.push({ x: t.x, z: t.z, ic: tq.ready ? '?' : '!', c: '#ffd45a', t: tq.title }); }
  const P = G.P, dgs = nearestDungeons(P.pos.x, P.pos.z, 900).filter((o) => !G.dgDone.has(o.d.key));
  for (const o of dgs.slice(0, 2)) out.push({ x: o.d.x, z: o.d.z, ic: '◈', c: BIOMES[o.d.theme].acc, t: o.d.name });
  return out;
}
function initWaypoints() {
  const hud = $('hud'), w = document.createElement('div');
  w.id = 'wps';
  for (let i = 0; i < 6; i++) { const e = document.createElement('div'); e.className = 'wp hidden'; e.innerHTML = '<b></b><span></span>'; w.appendChild(e); }
  hud.appendChild(w);
}
function updateWaypoints() {
  const box = $('wps');
  if (!box || !box.children) return;
  const kids = box.children;
  if (G.state !== 'explore' || !G.P) { for (let i = 0; i < kids.length; i++) kids[i].classList.add('hidden'); return; }
  const list = waypointList(), P = G.P, tanH = Math.tan(37 * Math.PI / 180) * (innerWidth / Math.max(1, innerHeight));
  for (let i = 0; i < kids.length; i++) {
    const el = kids[i], w = list[i];
    if (!w) { el.classList.add('hidden'); continue; }
    const dx = w.x - P.pos.x, dz = w.z - P.pos.z, rel = angDiff(P.yaw, Math.atan2(-dx, -dz));
    let sx = Math.abs(rel) < 1.4 ? -Math.tan(rel) / tanH : (rel > 0 ? -1 : 1);
    sx = clamp(sx, -0.9, 0.9);
    el.classList.remove('hidden');
    el.style.left = ((0.5 + sx * 0.5) * 100).toFixed(1) + '%';
    el.style.top = (14 + i * 7) + '%';
    el.style.color = w.c;
    el.firstChild.textContent = w.ic;
    el.lastChild.textContent = w.t + ' • ' + Math.round(Math.hypot(dx, dz)) + ' m';
  }
}
function objectiveText() {
  const q = G.quests.find((x) => x.id === G.track);
  if (q) { const t = questTarget(q); return q.title + ' — ' + progressText(q) + (t ? ', ' + dirText(t.x, t.z) : ''); }
  const lair = G.lair; return 'Slay ' + G.chapterInfo.herald.name + ' — ' + dirText(lair.x, lair.z);
}
