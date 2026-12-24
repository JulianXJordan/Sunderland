// ---------- factions at war, bounties, armies, dark heroes, colossi, landmark depths, voices ----------
const FACTIONS = [
  { id: 'crown', n: 'The Gilded Crown', short: 'Crown', col: '#d8b04a', col2: '#7a1a2a', el: 'radiant', arch: ['tank', 'martial', 'divine'], rank: 'Crownsworn', rivals: ['veil', 'thorn'],
    ethos: 'Law, lineage and walls. The Crown believes the land is saved by order, and that order needs a throne.',
    steps: ['The King’s Peace', 'A Stolen Writ', 'Break the Rebels', 'The Oathbreaker', 'The Sealed Vault', 'Champion of the Crown'] },
  { id: 'thorn', n: 'The Thornbound Circle', short: 'Circle', col: '#5a9a3a', col2: '#3a2a1a', el: 'venom', arch: ['nature', 'ranged', 'support'], rank: 'Thornwarden', rivals: ['iron', 'crown'],
    ethos: 'The wild was here first. The Circle would rather see every wall fall than one more forest burn.',
    steps: ['Thin the Blight', 'The Heartseed', 'Burn Out the Camp', 'The Poacher King', 'Roots of the Deep', 'Voice of the Circle'] },
  { id: 'iron', n: 'The Iron Covenant', short: 'Covenant', col: '#c8642a', col2: '#3a3a44', el: 'fire', arch: ['martial', 'tank', 'arcane'], rank: 'Covenant Ironhand', rivals: ['thorn', 'veil'],
    ethos: 'Forge, furnace and contract. The Covenant thinks the calamity is an engineering problem with a price.',
    steps: ['Clear the Ore Road', 'The Lost Schematic', 'Smash the Saboteurs', 'The Deserter', 'The Buried Foundry', 'Master of the Covenant'] },
  { id: 'veil', n: 'The Veiled Hand', short: 'Hand', col: '#8a5ac8', col2: '#1a1424', el: 'shadow', arch: ['shadow', 'arcane', 'ranged'], rank: 'Veiled Blade', rivals: ['crown', 'iron'],
    ethos: 'Secrets are the only honest currency. The Hand intends to own whatever crawls out of the ruin.',
    steps: ['A Quiet Culling', 'The Cipher Stone', 'Silence the Camp', 'The Turncoat', 'The Hollow Archive', 'Shadow of the Hand'] },
];
const FAC = {}; FACTIONS.forEach((f) => { FAC[f.id] = f; });
const FTEXT = [
  'Prove you can be useful. Our patrols are stretched thin and the roads crawl.',
  'Something of ours was taken. It matters more than the people who took it.',
  'Our rivals have armed a camp near here. We want it gone before it becomes a fort.',
  'One of our own turned. They know our names and our routes. Bring an end to it.',
  'There is a place under the earth that our enemies want very badly. Reach its heart first.',
  'You have bled for us. Face our champion, and every banner we fly will know your name.',
];
const ARCH_ABIL = { martial: 'charger', tank: 'charger', ranged: 'ranged', arcane: 'ranged', divine: 'healer', shadow: 'leaper', nature: 'summoner', support: 'healer' };
FACTIONS.forEach((f) => {
  const r = 'envoy_' + f.id;
  NPC_LOOK[r] = { cloth: f.col, cape: f.col2, armor: true, tag: f.short + ' Envoy', col: f.col, tabard: f.col };
  QMAX[r] = 6;
  GREET[r] = [f.ethos, 'You stand before ' + f.n + '. Choose your words, and your friends, with care.'];
});
function ext() { if (!G.ext) G.ext = {}; const e = G.ext; e.frep = e.frep || {}; e.bounty = e.bounty || {}; e.bn = e.bn || {}; e.mega = e.mega || {}; return e; }
function facRep(fid) { return ext().frep[fid] || 0; }
function repTitle(v) { return v >= 60 ? 'Champion' : v >= 30 ? 'Honored' : v >= 10 ? 'Friend' : v > -10 ? 'Unknown' : v > -30 ? 'Distrusted' : v > -60 ? 'Enemy' : 'Kill on sight'; }
function envoyData(fid, tkey) {
  const f = FAC[fid], rng = new RNG(WORLD_SEED + '|envoy|' + fid), race = rng.pick(RACES);
  return { id: 'envoy:' + fid, name: genName(rng, race.style), raceId: race.id, clsId: null, role: 'envoy_' + fid, fid, greet: rng.pick(GREET['envoy_' + fid]), seed: WORLD_SEED + '|k|envoy' + fid, persona: 'envoy' };
}
function townFactions(tkey, n) {
  const h = hashStr(WORLD_SEED + '|tf|' + tkey) >>> 0, a = h % 4, b = (a + 1 + ((h >>> 3) % 3)) % 4;
  return n >= 2 ? [FACTIONS[a].id, FACTIONS[b].id] : [FACTIONS[a].id];
}
function putEnvoys(put, t, n, angs, rr) {
  townFactions(t.key, n).forEach((fid, i) => put(envoyData(fid, t.key), angs[i], rr));
}
// reputation moves; rivals of a faction you help answer with a bounty
function addRep(fid, v, quiet) {
  const e = ext(), f = FAC[fid];
  const old = e.frep[fid] || 0; e.frep[fid] = clamp(old + v, -100, 100);
  if (!quiet && repTitle(old) !== repTitle(e.frep[fid])) toast(f.n + ' now regards you as: ' + repTitle(e.frep[fid]));
  if (v < 0 && e.frep[fid] <= -10) postBounty(fid, Math.round(Math.abs(v) * (12 + G.P.ch.level * 3)));
}
function postBounty(fid, amount) {
  const e = ext(), f = FAC[fid], who = envoyData(fid).name;
  const first = !(e.bounty[fid] > 0);
  e.bounty[fid] = Math.min(99999, (e.bounty[fid] || 0) + amount);
  if (first) e.bn[fid] = 0;
  if (!e.bT || e.bT > 80) e.bT = 40 + Math.random() * 50;
  banner('A bounty on your head', who + ' of ' + f.n + ' offers ' + e.bounty[fid] + ' gold for you.', 4600);
  sfx('hurt');
}
function totalBounty() { const b = ext().bounty; let s = 0; for (const k in b) s += b[k] || 0; return s; }
function helpFaction(fid, v) {
  addRep(fid, v);
  for (const r of FAC[fid].rivals) addRep(r, -Math.round(v * 0.55));
}
// ----- characters -----
function soldierChar(fid, i, level, seedTag) {
  const f = FAC[fid], rng = new RNG(WORLD_SEED + '|sold|' + fid + '|' + (seedTag || '') + '|' + i);
  const race = rng.pick(RACES), pool = CLASSES.filter((c) => f.arch.includes(c.arch)), cls = rng.pick(pool.length ? pool : CLASSES);
  const ch = { name: f.rank + ' ' + genName(rng, race.style).split(' ')[0], race, cls, level: Math.max(1, level), xp: 0, weapon: null, fid };
  ch.kit = genKit(WORLD_SEED + '|sk|' + fid + i, race, cls);
  return ch;
}
const DH_TITLE = { crown: list('the Lawbringer,the Gilded Wall,the Last Heir,the Dawn Inquisitor'), thorn: list('the Rootmother,the Antlered,the Wild Hunt,the Green Death'), iron: list('the Furnace,the Ironwright,the Debt Collector,the Hammerfall'), veil: list('the Unseen,the Whisper,the Knife in the Dark,the Hollow Smile') };
function darkHeroes(fid, level) {
  const f = FAC[fid], out = [];
  for (let i = 0; i < 4; i++) {
    const rng = new RNG(WORLD_SEED + '|dh|' + fid + '|' + i), race = rng.pick(RACES);
    const pool = CLASSES.filter((c) => c.arch === f.arch[i % f.arch.length]), cls = rng.pick(pool.length ? pool : CLASSES);
    const ch = { name: genName(rng, race.style).split(' ')[0] + ' ' + DH_TITLE[fid][i], race, cls, level, xp: 0, weapon: null, fid, dark: true };
    ch.kit = genKit(WORLD_SEED + '|dhk|' + fid + i, race, cls);
    out.push(ch);
  }
  return out;
}
function facLook(ch, dark) {
  const f = FAC[ch.fid], o = heroOptsRC(ch.race, ch.cls); o.name = ch.name;
  o.cloth = shade(f.col, dark ? 0.45 : 0.75); o.cape = dark ? f.col2 : shade(f.col2, 1.2); o.tabard = f.col; o.emblem = f.col; o.glow = f.col;
  if (dark) { o.eye = f.col; o.crest = f.col; o.tier = 3; }
  return o;
}
// a hostile humanoid: enemy stats and AI, hero body
function makeFoeHero(ch, level, o) {
  o = o || {};
  const f = FAC[ch.fid] || FACTIONS[0];
  const fam = { id: 'fh:' + ch.fid, name: ch.name, plural: f.n, shape: 'humanoid', abil: ARCH_ABIL[ch.cls.arch] || 'none', el: ch.cls.el, col: f.col, acc: f.col, hp: ch.dark ? 1.5 : 1, dmg: ch.dark ? 1.2 : 1, spd: 4.4, sc: ch.race.sc, seed: hashStr(ch.name) };
  const e = makeEnemy(fam, level, { elite: o.elite, boss: o.boss, k: o.k, aff: o.aff, named: o.named });
  const m = buildHumanoid(facLook(ch, ch.dark));
  e.m = m; e.mesh = m.g; e.h = 2.3 * ch.race.sc; e.r = 0.5 * ch.race.sc + 0.1; e.name = o.named || ch.name; e.hero = ch;
  if (ch.dark) e.mesh.scale.setScalar(1.25);
  return e;
}
// ----- special packs in the world -----
const COL_EPI = list('the Worldbreaker,the Mountain That Walks,Skyrender,the Old Hunger,Earthshaker,the Thousand-Year Storm,Devourer of Roads,the Last Titan');
function specialPack(p, rng) {
  const r = new RNG(p.seed + 77).next(), pl = G.P && G.P.ch ? G.P.ch.level : 1;
  const h = hashStr(String(p.seed)) >>> 0, fid = FACTIONS[h % 4].id, f = FAC[fid];
  if (pl < 3 || p.boss) return;
  if (r < 0.014) {
    p.enc = 'dark'; p.fid = fid; p.level = pl + 3; p.nw = 1;
    p.human = facLook(darkHeroes(fid, p.level)[0], true); p.label = 'Dark Heroes of ' + f.n + ' • Lv ' + p.level; p.lcol = f.col;
  } else if (r < 0.04) {
    p.enc = 'colossus'; p.level = clamp(pl + 20, 1, 99); p.mul = 4.4; p.nw = 1;
    p.fam = Object.assign({}, p.fam, { id: 'col', name: p.fam.name + ', ' + new RNG(p.seed + 5).pick(COL_EPI), abil: 'summoner' });
    p.label = 'COLOSSUS • Lv ' + p.level + ' ' + p.fam.name; p.lcol = '#ff5a8a';
  } else if (r < 0.1) {
    p.enc = 'army'; p.nw = 3 + (h % 3); p.npc = (h >>> 4) % 2 === 0; p.fid = fid;
    if (p.npc) p.human = facLook(soldierChar(fid, 0, p.level, 'army'), false);
    p.label = (p.npc ? 'Army of ' + f.n : p.fam.name + ' Horde') + ' • Lv ' + p.level + ' • ' + p.nw + ' great waves'; p.lcol = p.npc ? f.col : '#ffb070';
  } else if (r < 0.17) {
    p.enc = 'war'; p.fid = fid; p.fid2 = f.rivals[(h >>> 5) % 2]; p.nw = 2;
    p.human = facLook(soldierChar(fid, 1, p.level, 'war'), false);
    p.label = 'War: ' + f.short + ' against ' + FAC[p.fid2].short + ' • Lv ' + p.level; p.lcol = '#ffe08a';
  }
}
function warSides(pack) { // [friend, foe]
  return facRep(pack.fid2) > facRep(pack.fid) ? [pack.fid2, pack.fid] : [pack.fid, pack.fid2];
}
function buildSpecialWaves(pack) {
  const rng = new RNG(hashStr(G.seed + pack.id + 'sp')), lv = pack.level, fams = pack.fams || G.chapterInfo.fams, waves = [];
  const mon = (k, elite) => ({ fam: fams[rng.int(0, 2)], level: lv, elite: !!elite, k, aff: elite ? rng.pick(AFFIX) : null });
  const sol = (fid, k, elite, tag) => ({ hero: soldierChar(fid, k, lv, tag + pack.id), level: lv, elite: !!elite, k, aff: elite ? rng.pick(AFFIX) : null });
  if (pack.enc === 'army') {
    let k = 0;
    for (let w = 0; w < pack.nw; w++) {
      const n = rng.int(10, 18), l = [];
      for (let i = 0; i < n; i++, k++) l.push(pack.npc ? sol(pack.fid, k, i === 0, 'a') : mon(k, i === 0 || (w === pack.nw - 1 && i < 3)));
      waves.push(l);
    }
  } else if (pack.enc === 'war') {
    const foe = warSides(pack)[1];
    for (let w = 0; w < 2; w++) { const l = []; for (let i = 0; i < 7; i++) l.push(sol(foe, w * 7 + i, w === 1 && i === 0, 'w')); waves.push(l); }
  } else if (pack.enc === 'bounty') {
    const n = clamp(3 + Math.floor(ext().bn[pack.fid] || 0), 3, 6), l = [];
    for (let i = 0; i < n; i++) { const s = sol(pack.fid, i, i === 0, 'b'); if (i === 0) s.named = 'Bounty Hunter ' + s.hero.name.split(' ').pop(); l.push(s); }
    waves.push(l);
  } else if (pack.enc === 'dark') {
    waves.push(darkHeroes(pack.fid, lv).map((ch, i) => ({ hero: ch, level: lv, elite: true, named: ch.name, k: i, aff: rng.pick(AFFIX) })));
  } else if (pack.enc === 'colossus') {
    waves.push([{ fam: pack.fam, level: lv, boss: true, colossal: true, k: 0 }]);
  }
  return waves;
}
function specialAllies(pack) {
  if (pack.enc !== 'war') return;
  const fr = warSides(pack)[0];
  for (let i = 0; i < 5; i++) {
    const ch = soldierChar(fr, 40 + i, pack.level, 'f' + pack.id), a = makeAlly(ch);
    G.combatGroup.remove(a.mesh); a.m = buildHumanoid(facLook(ch, false)); a.mesh = a.m.g; a.temp = true;
    a.pos.set(-8 + i * 4, 0, 12 + (i % 2) * 2);
    G.allies.push(a); G.combatGroup.add(a.mesh); G.combatGroup.add(a.bar);
  }
}
function specialBanner(pack) {
  if (pack.enc === 'army') return ['An army takes the field', pack.nw + ' great waves — ' + (pack.npc ? FAC[pack.fid].n : 'a horde of ' + pack.fam.plural.toLowerCase())];
  if (pack.enc === 'war') { const s = warSides(pack); return ['War', 'You fight beside ' + FAC[s[0]].n + ' against ' + FAC[s[1]].n]; }
  if (pack.enc === 'bounty') return ['Bounty hunters', FAC[pack.fid].n + ' has come to collect ' + (ext().bounty[pack.fid] || 0) + ' gold.'];
  if (pack.enc === 'dark') return ['The Dark Heroes', 'The chosen four of ' + FAC[pack.fid].n + ' bar your way.'];
  return [pack.fam.name, 'A colossus. The ground shakes with every step.'];
}
function onSpecialDefeated(pack) {
  const e = ext(), ch = G.P.ch, rng = new RNG(Date.now() & 0xfffffff);
  const gift = (n, bon) => { for (let i = 0; i < n; i++) { const it = genItem(rng, pack.level, randSlot(rng), bon, ch.cls); toast('Spoils: ' + it.name); giveItem(it, true); } };
  if (pack.enc === 'war') { const s = warSides(pack); helpFaction(s[0], 6); G.gold += 30 + pack.level * 6; toast(FAC[s[0]].n + ' pays you for the field.'); }
  else if (pack.enc === 'bounty') {
    e.bn[pack.fid] = (e.bn[pack.fid] || 0) + 1;
    if (e.bn[pack.fid] >= 3) { e.bounty[pack.fid] = 0; toast('No one else dares take ' + FAC[pack.fid].short + '’s contract. The bounty is withdrawn.'); }
    else { e.bounty[pack.fid] = Math.round((e.bounty[pack.fid] || 0) * 1.25); toast('The price on your head rises to ' + e.bounty[pack.fid] + ' gold.'); }
    e.bT = 90 + Math.random() * 90;
  } else if (pack.enc === 'dark') { addRep(pack.fid, -14); for (const r of FAC[pack.fid].rivals) addRep(r, 6); gift(3, 4); }
  else if (pack.enc === 'colossus') { gift(4, 5); G.gold += 200 + pack.level * 25; banner('A colossus falls', 'Songs will be written about this.', 4600); }
  else if (pack.enc === 'army') { gift(2, 3); if (pack.npc) { addRep(pack.fid, -8); for (const r of FAC[pack.fid].rivals) addRep(r, 4); } }
}
function bountyDefeat(pack) { // the hunters collect
  const e = ext(), take = Math.min(G.gold, e.bounty[pack.fid] || 0);
  G.gold -= take; e.bounty[pack.fid] = 0; e.bn[pack.fid] = 0;
  return take;
}
function tickBounty(dt) {
  const e = ext(); syncFaction();
  if (totalBounty() <= 0 || G.state !== 'explore' || G.graceT > 0) return;
  e.bT = (e.bT === undefined ? 60 : e.bT) - dt;
  if (e.bT > 0) return;
  e.bT = 110 + Math.random() * 120;
  const P = G.P;
  if (nearTown(P.pos.x, P.pos.z, 70)) { e.bT = 20; return; }
  let fid = null; for (const k in e.bounty) if (e.bounty[k] > 0 && (!fid || e.bounty[k] > e.bounty[fid])) fid = k;
  if (!fid) return;
  startEncounter({ id: 'bh:' + fid + ':' + (e.bn[fid] || 0) + ':' + Math.floor(G.time), enc: 'bounty', fid, level: P.ch.level + 1, x: P.pos.x, z: P.pos.z, comp: [0], fam: G.chapterInfo.fams[0], nw: 1 });
}
// ----- envoy dialog -----
function factionMenu(npc, opts) {
  const d = npc.data; if (!d.fid) return;
  const f = FAC[d.fid], b = ext().bounty[d.fid] || 0;
  opts.push(['Ask about ' + f.n, 'fabout']);
  memberMenu(npc, opts);
  if (b > 0) opts.push(['Pay off the bounty on your head (' + b + 'g)', 'fpay']);
}
function factionClick(a, npc) {
  const d = npc.data; if (!d.fid) return false;
  const f = FAC[d.fid], e = ext();
  if (memberClick(a, npc)) return true;
  if (a === 'fabout') {
    const txt = f.ethos + ' Our enemies are ' + f.rivals.map((r) => FAC[r].n).join(' and ') + '. Help us and they will remember it; a price on your head is how they say so.\n\nYour standing: ' + repTitle(facRep(d.fid)) + ' (' + facRep(d.fid) + ').';
    dlgText('“' + txt + '”', [['Back', 'back'], ['Leave', 'leave']]); return true;
  }
  if (a === 'fpay') {
    const b = e.bounty[d.fid] || 0;
    if (G.gold < b) { dlgText('“Blood or coin. You have not enough of the second.”', [['Back', 'back']]); return true; }
    G.gold -= b; e.bounty[d.fid] = 0; e.bn[d.fid] = 0; e.frep[d.fid] = Math.max(e.frep[d.fid] || 0, -9); sfx('pick'); saveGame();
    dlgText('“The contract is burned. Do not make us write another.”', [['Back', 'back'], ['Leave', 'leave']]); return true;
  }
  return false;
}
function factionQuestDone(q) {
  if (!q.role || q.role.indexOf('envoy_') !== 0) return;
  const fid = q.role.slice(6);
  helpFaction(fid, 14);
  if (q.chain && q.chain.step === q.chain.of) { banner(FAC[fid].steps[5], 'You have finished the story of ' + FAC[fid].n, 5200); addRep(fid, 30); }
}
function factionsHtml() {
  const e = ext();
  let h = '<h3 style="margin:14px 0 6px">Factions at war</h3>' + (e.fac ? '<p class="hint">You are sworn to <b style="color:' + FAC[e.fac].col + '">' + esc(FAC[e.fac].n) + '</b> as a ' + FAC_RANKN[facTier(e.fac)] + '. ' + FAC_PERK[e.fac] + '.</p>' : '<p class="hint">You are sworn to no one. Reach Friend with a faction and its envoy will take your oath.</p>');
  FACTIONS.forEach((f) => {
    const v = facRep(f.id), b = e.bounty[f.id] || 0, n = G.qn['envoy:' + f.id] || 0;
    h += '<div class="skl"><b style="color:' + f.col + '">' + esc(f.n) + ' <span class="tag">' + repTitle(v) + ' ' + v + '</span>' + (b > 0 ? ' <span class="tag" style="color:#ff7a7a">Bounty ' + b + 'g</span>' : '') + '</b>' + esc(f.ethos) + '<br><span class="hint">Story ' + Math.min(n, 6) + '/6 • At war with ' + f.rivals.map((r) => FAC[r].short).join(', ') + ' • Envoys wait in towns</span></div>';
  });
  return h;
}
// ----- landmark depths: giant dungeons with a camp every ten chambers -----
function megaInfo(lm) {
  const key = 'L' + lm.key, rng = new RNG(WORLD_SEED + '|mega|' + key);
  const theme = weighted(rng, DG_WEIGHTS[BB(lm.biome)] || { crypt: 1 }), T = BIOMES[theme];
  const shape = rng.pick(['brute', 'beast', 'crawler', 'humanoid', 'wisp', 'serpent']);
  const bossName = rng.pick(['Heart', 'Sovereign', 'Maw', 'Dreamer', 'First Warden']) + ' of ' + lm.name;
  return { key, x: lm.x, z: lm.z, biome: lm.biome, theme, kind: 'dungeon', name: 'Depths of ' + lm.name, rooms: 50 + rng.int(0, 50), mega: true, seed: rng.int(1, 1e9),
    bossFam: { id: 'dgboss', name: bossName, plural: bossName, shape, abil: 'summoner', el: T.el, col: T.col, acc: T.acc, hp: 1.3, dmg: 1.15, spd: MSTAT[shape].spd, sc: 1.7, seed: rng.int(1, 1e9) } };
}
function megaPack(lm) {
  const d = megaInfo(lm), start = ext().mega[d.key] || 0;
  return { id: 'dg:' + d.key, kind: 'dungeon', mega: true, dg: d, x: d.x, z: d.z, theme: d.theme, level: clamp(G.P.ch.level + 3, 3, 90), rooms: d.rooms, startRoom: start, fams: dgFams(d), bossFam: d.bossFam, boss: false, elite: false, comp: [0, 1, 2], fam: dgFams(d)[0] };
}
function lmNear(P) {
  if (G.state !== 'explore' || G.graceT > 0) return null;
  for (const [k, b] of LMB) {
    if (!b || G.dgDone.has('L' + b.d.key)) continue;
    if (Math.hypot(P.pos.x - b.d.x, P.pos.z - b.d.z) < 46) return b.d;
  }
  return null;
}
function lmPrompt(lm) { const d = megaInfo(lm), s = ext().mega[d.key] || 0; return 'Descend into the ' + d.name + ' (' + d.rooms + ' chambers' + (s ? ', camp at ' + s : '') + ')'; }
function campStock(pack) {
  const rng = new RNG(hashStr(G.seed + pack.id + '|camp|' + G.dgRoom)), ch = G.P.ch, out = [];
  for (let i = 0; i < 3; i++) { const it = genItem(rng, pack.level + Math.floor(G.dgRoom * 0.12) + 1, i === 0 ? 'weapon' : randSlot(rng), 2, ch.cls); out.push({ it, cost: WP(itemValue(it) * 2.2, 'gear', it.q) }); }
  return out;
}
function megaCamp() {
  const pack = G.encPack;
  if (!pack || !pack.mega || (G.dgRoom + 1) % 10 !== 0 || G.dgRoom >= pack.rooms - 1) return false;
  ext().mega[pack.dg.key] = G.dgRoom + 1;
  pack.stock = campStock(pack); pack.bought = {};
  G.paused = true; G.dialog = { camp: pack, data: { name: 'Camp quartermaster', id: 'campq', raceId: 'dwarf' } };
  document.exitPointerLock && document.exitPointerLock();
  $('dialog').classList.remove('hidden');
  $('dwho').textContent = 'Delvers’ Camp'; $('dsub').textContent = pack.dg.name + ' • ' + (G.dgRoom + 1) + ' of ' + pack.rooms + ' chambers cleared';
  saveGame();
  campMenu('“A fire, a locked door, and a kettle. Sit. Nothing below this point gets easier.”');
  return true;
}
function campMenu(text) {
  const pack = G.dialog.camp, opts = [['Rest by the fire (heal fully and save)', 'crest'], ['Buy a health potion (' + WP(25, 'potion', 0, 1) + 'g)', 'cpot'], ['Buy 3 potions (' + WP(65, 'potion', 0, 3) + 'g)', 'cpot3']];
  pack.stock.forEach((s, i) => { if (!pack.bought[i]) opts.push(['Buy ' + s.it.name + ' — ' + itemTip(s.it) + ' (' + s.cost + 'g)', 'cbuy:' + i]); });
  if ((G.bag || []).length) opts.push(['Sell everything in your bag', 'csell']);
  opts.push(['Press on to chamber ' + (G.dgRoom + 2), 'cgo'], ['Leave the dungeon (you can return to this camp)', 'cexit']);
  dlgText(text + '\n\nGold: ' + G.gold + ' • Potions: ' + G.potions, opts);
}
function campClick(a) {
  const pack = G.dialog.camp, P = G.P;
  if (a === 'crest') { P.hp = P.maxHp; P.mana = P.maxMana; P.stam = P.maxStam; for (const al of G.allies) if (al.kind === 'ally') { al.down = false; al.hp = al.maxHp; al.m.g.rotation.z = 0; if (al.bar) al.bar.visible = true; } saveGame(); sfx('level'); return campMenu('You sleep without dreaming. The game is saved.'); }
  if (a === 'cpot' || a === 'cpot3') { const n = a === 'cpot' ? 1 : 3, c = a === 'cpot' ? WP(25, 'potion', 0, 1) : WP(65, 'potion', 0, 3); if (G.gold < c) return campMenu('“Coin first.”'); G.gold -= c; G.potions += n; sfx('pick'); return campMenu('“Drink it before you need it, not after.”'); }
  if (a.indexOf('cbuy:') === 0) { const i = +a.slice(5), s = pack.stock[i]; if (!s || pack.bought[i]) return campMenu('“Gone.”'); if (G.gold < s.cost) return campMenu('“That one costs ' + s.cost + '.”'); G.gold -= s.cost; pack.bought[i] = true; giveItem(s.it, true); sfx('pick'); return campMenu('“It has seen worse places than this. Barely.”'); }
  if (a === 'csell') { let g = 0; for (const it of G.bag) g += itemValue(it); G.bag = []; G.gold += g; sfx('pick'); return campMenu('“I will take the lot.” You receive ' + g + ' gold.'); }
  if (a === 'cgo' || a === 'leave') { closeDialog(); nextDungeonRoom(); return; }
  if (a === 'cexit') { pack.abandon = true; G.midRoom = false; closeDialog(); saveGame(); endArena(); return; }
}
// ----- voices: text to speech for people you talk to, and for your party in a fight -----
const VOICE_KEY = 'sunderlands-voice';
function voiceOn() {
  if (G.voice === undefined) { let v = null; try { v = localStorage.getItem(VOICE_KEY); } catch (e) { v = null; } G.voice = v !== '0'; }
  return G.voice && !G.mute && typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
}
function setVoice(on) { G.voice = on; try { localStorage.setItem(VOICE_KEY, on ? '1' : '0'); } catch (e) {} if (!on) hush(); }
function hush() { try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (e) {} }
function speak(text, who, urgent) {
  if (!voiceOn() || !text) return;
  try {
    const u = new SpeechSynthesisUtterance(String(text).replace(/[“”"]/g, '').slice(0, 320));
    const key = hashStr(String((who && (who.id || who.name)) || 'x')) >>> 0, race = who && (who.race || RACE_BY_ID[who.raceId]);
    const vs = (speechSynthesis.getVoices() || []).filter((v) => /^en/i.test(v.lang));
    if (vs.length) u.voice = vs[key % vs.length];
    const sc = race ? race.sc : 1;
    u.pitch = clamp(1.05 - (sc - 1) * 1.6 + ((key >> 3) % 7 - 3) * 0.07, 0.3, 1.8);
    u.rate = clamp(1 + ((key >> 6) % 5 - 2) * 0.05, 0.85, 1.15); u.volume = 0.9;
    if (urgent) speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (e) {}
}
function npcSpeak(text) {
  if (!G.dialog || !G.dialog.data) return;
  const m = /“([^”]+)”/.exec(text || '');
  if (m) { hush(); speak(m[1], G.dialog.data); }
}
const BARKS = {
  hurt: ['I need healing!', 'I am hurt — cover me!', 'Cannot take much more of this!'],
  mana: ['I am out of mana!', 'Nothing left to cast — buy me time!'],
  focus: ['Focus the %N!', 'Bring down the %N first!', 'All of you — the %N!'],
  down: ['%A is down! Get them up!', 'We lost %A!'],
  wave: ['More of them!', 'Here they come again!', 'Hold the line!'],
  low: ['You are bleeding — drink something!', 'Fall back, I will hold them!'],
};
function bark(a, type, o) {
  if ((G.barkT || 0) > 0 || !a) return;
  G.barkT = 7 + Math.random() * 5;
  const rng = new RNG(Date.now() & 0xffffff);
  const line = rng.pick(BARKS[type]).replace('%N', (o && o.n) || 'big one').replace('%A', (o && o.a) || 'someone');
  toast(a.name.split(' ')[0] + ': “' + line + '”');
  speak(line, a.ch || a);
}
function tickBarks(dt) {
  G.barkT = (G.barkT || 0) - dt; G.barkScan = (G.barkScan || 0) - dt;
  if (G.barkScan > 0 || G.barkT > 0 || G.state !== 'combat') return;
  G.barkScan = 1.1;
  const al = G.allies.filter((a) => a.kind === 'ally' && !a.down && !a.dead);
  if (!al.length) return;
  const pick = al[Math.floor(Math.random() * al.length)];
  const downed = G.allies.find((a) => a.kind === 'ally' && a.down && !a.barked);
  if (downed) { downed.barked = true; return bark(pick, 'down', { a: downed.name.split(' ')[0] }); }
  const hurtA = al.find((a) => a.hp < a.maxHp * 0.35);
  if (hurtA) return bark(hurtA, 'hurt');
  if (G.P.hp < G.P.maxHp * 0.3) return bark(pick, 'low');
  const dry = al.find((a) => a.maxMana > 0 && a.mana < a.maxMana * 0.12 && ARCH[a.ch.cls.arch].res === 'mana');
  if (dry) return bark(dry, 'mana');
  const big = G.enemies.find((e) => !e.dead && (e.boss || e.elite) && !e.called);
  if (big) { big.called = true; return bark(pick, 'focus', { n: big.name }); }
}
