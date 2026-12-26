// =============================== Addendum 10 step 1: the Muster Engine — the whole person; availability classes; refusals; gate quests ===============================
// The record is six facts: name, persona (as before), upbringing, calamity scar, origin event, unresolved thread — all ids into data tables, text rendered at display.
const LIVELIHOOD = {
  forest: [['charcoal-burner', 'smoke in every seam of them'], ['bee-keeper', 'veil-scarred forearms'], ['woodcutter', 'an axe-hand that never quite uncurls'], ['herb-wife\'s apprentice', 'green-stained fingertips'], ['trapper', 'snare-cut knuckles'], ['bark-tanner', 'brown-dyed hands']],
  plains: [['horse-breaker', 'rope-callused palms'], ['grain-reeve', 'a tally-stick worn smooth on a cord'], ['shepherd', 'a crook-hand and a long stare'], ['miller\'s hand', 'flour in the creases, always'], ['drover', 'a cattle-voice that carries'], ['hedge-layer', 'thorn-scored wrists']],
  desert: [['well-keeper', 'brass water-rings on every finger'], ['caravaneer', 'sun-split lips'], ['dune-glass gatherer', 'tiny glass scars'], ['salt-panner', 'salt-white nails'], ['tomb-sweeper', 'dust that never quite washes out'], ['mirage-guide', 'eyes that squint at nothing']],
  tundra: [['ice-fisher', 'frost-pale fingertips'], ['salt-curer', 'the smell of cured salt'], ['fur-trapper', 'a coat older than they are'], ['dog-sledder', 'a whistle on a thong'], ['beacon-keeper', 'soot-dark eyelids'], ['seal-hunter', 'a harpoon-shoulder']],
  swamp: [['leech-gatherer', 'small round scars up both legs'], ['bog-iron diver', 'green-stained nails'], ['reed-cutter', 'reed-sliced palms'], ['eel-trapper', 'a fisher\'s patience'], ['peat-digger', 'black under every nail'], ['ferryman\'s child', 'a pole-hand and no fear of deep water']],
  ash: [['slag-picker', 'grey dust in the hair, always'], ['cinder-farrier', 'burn-spotted forearms'], ['bellows-boy', 'a forge-cough'], ['obsidian knapper', 'glass-nicked fingers'], ['ash-farmer', 'soil the colour of soot under the nails'], ['vent-watcher', 'eyebrows singed and grown back wrong']],
  high: [['rope-bridge warden', 'wind-burned cheeks'], ['goat-herder', 'a climber\'s legs'], ['quarry-splitter', 'stone-dust lungs'], ['eagle-keeper', 'talon-scarred forearm'], ['pass-guide', 'a walking stick notched with every crossing'], ['avalanche-watch', 'a habit of listening to snow']],
};
// calamity scars: a condition, not a memory. Worked calamities get their own rows; the rest are built by element (verb applied to body / kin / craft / name).
const SCAR_BY_CAL = {
  gilded: [['tithe-mark', 'my left hand gilded to the wrist, and still warm', ['named-foe', 'rescue']], ['tithe-debt', 'a tithe-debt in gold that grows teeth every season', ['debt', 'named-foe']], ['gilded-kin', 'my {LOST} taken into the vaults, alive and shining', ['rescue', 'named-foe']], ['the-assay', 'my craft weighed and stamped in gold leaf that will not wash off', ['situation', 'named-foe']]],
  blight: [['borrowed-voice', 'the blight that speaks to me at night in my {LOST}\'s voice', ['named-foe', 'refusal-risk']], ['wax-sealed', 'wax in both ears, by choice, so I read lips now', ['situation', 'refusal-risk']], ['marked-field', 'a field that blooms wrong, and a village that blames me for it', ['situation']], ['spore-lung', 'a cough that flowers in damp air', ['named-foe', 'situation']]],
  drown: [['bell-ear', 'the drowned bell I hear before every storm', ['named-foe', 'situation']], ['salt-lung', 'half a lung of seawater that never left', ['named-foe']], ['taken-ship', 'my ship on the harbour floor, manifest and all', ['situation', 'debt']], ['drowned-wall', 'a name on the drowned wall — my {LOST}\'s — and no body', ['rescue', 'named-foe']]],
  frost: [['frostbite-debt', 'three fingers owed to the cold, and counted', ['named-foe', 'debt']], ['frozen-harvest', 'a whole season\'s harvest in the ice, and the village ate because my granary opened', ['situation', 'debt']], ['beacon-guilt', 'a beacon I failed to keep lit, and the ships that steered by it', ['situation', 'named-foe']], ['winter-born', 'a name the Long Dark gave me when I was born in it', ['refusal-risk', 'named-foe']]],
  brass: [['empty-measure', 'a measure I once filled short, by order, and the one who starved for it', ['situation', 'debt']], ['hollow-belly', 'a hunger food does not reach', ['named-foe', 'situation']], ['ration-scar', 'the ration-line brand on my arm', ['named-foe']], ['kin-sold', 'my {LOST}, sold for seed in a bargain nobody speaks of', ['rescue', 'debt']]],
  sunder: [['star-shard', 'a star-shard lodged under my ribs, and it ticks', ['named-foe', 'situation']], ['mapped-death', 'a constellation with my name in it, shown to me once', ['refusal-risk', 'named-foe']], ['second-shadow', 'a second shadow that does not always follow', ['named-foe']], ['wrong-sky', 'stars I navigate by that no longer exist, and they are never wrong', ['situation', 'refusal-risk']]],
};
const SCAR_BY_EL = {
  shadow: [['grave-cold', 'a grave-cold in my right side that never warms', ['named-foe']], ['dead-kin', 'my {LOST} walking with the dead, still', ['rescue', 'named-foe']], ['unlit', 'eyes that no longer take the daylight', ['situation']], ['owed-name', 'a name I owe to the dark, and it keeps asking', ['debt', 'refusal-risk']]],
  fire: [['burn-map', 'a burn across my back the shape of the town that fell', ['named-foe', 'situation']], ['ash-kin', 'the ash I carry in a jar — my {LOST}', ['named-foe']], ['scorched-craft', 'a forge that will not take another fire after what it made', ['situation']], ['ember-debt', 'an ember-debt to the ones who pulled me out', ['debt']]],
  venom: [['green-vein', 'green veins up one arm, spreading slow', ['named-foe', 'situation']], ['rotted-field', 'land that rots where I walk it', ['situation']], ['taken-kin', 'my {LOST} taken into the bloom, still breathing', ['rescue']], ['antidote-debt', 'a debt for the antidote that saved me', ['debt']]],
  tide: [['salt-scar', 'a lung that remembers drowning', ['named-foe']], ['sunk-home', 'my home under the water, and its bell still rings', ['situation']], ['taken-to-sea', 'my {LOST} taken by the tide, alive somewhere below', ['rescue', 'named-foe']], ['wreck-debt', 'a wreck-debt to the salvagers', ['debt']]],
  steel: [['iron-hand', 'a hand that rusts a little more each week', ['named-foe', 'situation']], ['broken-tools', 'my trade\'s tools seized and melted', ['situation', 'debt']], ['kin-in-chains', 'my {LOST} in the foundry-chains', ['rescue']], ['forge-debt', 'a debt the foundries keep in iron', ['debt']]],
  void: [['missing-hour', 'an hour of every night I cannot account for', ['named-foe', 'refusal-risk']], ['hollowed', 'a place behind my eyes where something was taken out', ['named-foe']], ['unmade-kin', 'my {LOST}, unmade — and nobody else remembers them', ['situation', 'refusal-risk']], ['star-debt', 'a debt to something that is not there', ['debt', 'refusal-risk']]],
  frost: [['frost-fingers', 'fingers owed to the cold', ['named-foe']], ['iced-home', 'a home sealed in ice, with my things still on the table', ['situation']], ['frozen-kin', 'my {LOST} under the ice, and the ice is clear', ['rescue', 'named-foe']], ['thaw-debt', 'a thaw-debt to the ones who carried me out', ['debt']]],
  blood: [['blood-oath', 'a covenant cut into my palm that still bleeds on the new moon', ['refusal-risk', 'named-foe']], ['thinned', 'blood that runs thin and will not clot', ['named-foe']], ['tithed-kin', 'my {LOST}, tithed to the covenant', ['rescue']], ['blood-debt', 'a blood-debt with interest', ['debt']]],
  earth: [['buried', 'three days buried alive, and the shake that never left my hands', ['named-foe', 'situation']], ['split-farm', 'a farm split down the middle by the ground itself', ['situation']], ['under-stone', 'my {LOST} under the stone, still calling', ['rescue']], ['dig-debt', 'a debt to the diggers who freed me', ['debt']]],
  storm: [['struck', 'a lightning-fern scar up my neck that aches before every storm', ['named-foe']], ['tick-heart', 'a heartbeat that keeps the clock\'s time now', ['refusal-risk', 'named-foe']], ['torn-roof', 'a home with no roof and a family that will not leave it', ['situation']], ['gear-debt', 'a debt counted in gears', ['debt']]],
  radiant: [['glass-skin', 'skin gone to glass across one shoulder', ['named-foe', 'situation']], ['burned-sight', 'sight burned half-white by the light', ['named-foe']], ['gilt-kin', 'my {LOST} taken up into the light', ['rescue']], ['light-tithe', 'a tithe owed to the light', ['debt']]],
};
const LOSS = ['brother', 'sister', 'father', 'mother', 'teacher', 'oldest friend', 'daughter', 'son', 'husband', 'wife'];
const OCCASION = ['the night it came', 'the first week', 'the taking', 'the long night', 'the day the bells stopped', 'the last market day'];
const EPITHET = { shadow: ['the Pallid', 'the Grave-Kept', 'the Unburied'], fire: ['the Cinder-Tongued', 'the Kiln-Born', 'the Scorcher'], venom: ['the Confessor Bloom', 'the Rot-Speaker', 'the Seedmother'], tide: ['the Bell-Drowned', 'the Undertow', 'the Salt-Wife'], steel: ['the Rivet', 'the Ironjaw', 'the Assayer'], void: ['the Unremembered', 'the Hollow Star', 'the Faceless'], frost: ['the Rime-Hand', 'the Long Night', 'the Glass-Eyed'], blood: ['the Tithe-Taker', 'the Red Abbot', 'the Covenanter'], earth: ['the Stone-Mouth', 'the Burier', 'the Faultline'], storm: ['the Clockheart', 'the Thunder-Tithe', 'the Gear-Saint'], radiant: ['the Assayer', 'the Gilt-Eyed', 'the Bright Weigher'] };
const REFUSE = {
  stoic: (c) => 'No. Not while ' + c + '. Do that, and I am yours.',
  cheerful: (c) => 'Oh, I would love to — truly, I would, you look like wonderful company — but I can\'t. Not while ' + c + '. I\'m sorry. I\'m so sorry. If you did it, though…',
  grim: (c) => 'I don\'t go anywhere while ' + c + '. Change that, and we\'ll talk about dying together.',
  scholar: (c) => 'I have considered it, and the answer is no — so long as ' + c + '. The condition is precise. So is my gratitude, should it be met.',
  proud: (c) => 'You think I\'d follow anyone while ' + c + '? Prove you can do what I couldn\'t. Then ask again.',
  wry: (c) => 'Tempting. Really. But ' + c + ', and I\'ve a rule about leaving things like that unsettled.',
  devout: (c) => 'I am sworn elsewhere until ' + c.replace(/^(.)/, (m) => m) + ' ends. Let it end, and the oath is spent.',
  feral: (c) => '(They sniff the air, and shake their head.) No. ' + c.charAt(0).toUpperCase() + c.slice(1) + '. Fix it.',
};
function calOf(ch) { return (ch && ch.cal) || (G.chapterInfo && G.chapterInfo.cal) || { id: 'hollow', name: 'the Hollow Oath', el: 'shadow' }; }
function companionBiome(id) {
  try { const k = String(id).split(':')[0], t = townByKey(k); if (t && t.biome) return BB(t.biome); } catch (e) {}
  return 'plains';
}
function rollMuster(worldSeed, id, ch, d) {
  // the stream continuation: replay today's rolls exactly, then keep reading the same stream
  const rng = new RNG(worldSeed + '|npc|' + id);
  const race = rng.pick(RACES); rng.pick(CLASSES); rng.pick(PERSONA); genName(rng, race.style); rng.pick(GRUDGE); rng.int(0, 2);
  const cal = calOf(ch), biome = companionBiome(id), L = LIVELIHOOD[biome] || LIVELIHOOD.plains, lv = rng.pick(L);
  const scars = SCAR_BY_CAL[cal.id] || SCAR_BY_EL[cal.el] || SCAR_BY_EL.shadow, sc = rng.pick(scars), lost = rng.pick(LOSS);
  const tk = rng.pick(sc[2]), fi = rng.int(0, 2), fam = ch.fams[fi];
  const band = G.chapter <= 3 ? [40, 45, 15] : G.chapter >= 20 ? [15, 60, 25] : [25, 55, 20], roll = rng.next() * 100;
  let avail = roll < band[0] ? 'free' : roll < band[0] + band[1] ? 'bound' : 'sworn';
  if (tk === 'refusal-risk' && avail === 'free') avail = 'bound';
  const sworn = rng.pick(['faction', 'town', 'chapter']);
  const failOut = rng.pick(tk === 'rescue' ? ['rescue', 'diminished'] : ['diminished', 'refuse', 'rescue']);
  const ep = rng.pick(EPITHET[cal.el] || EPITHET.shadow), foeName = genName(rng, rng.pick(['undead', 'draconic', 'human', 'elf'])).split(' ')[0] + ' ' + ep;
  const occ = rng.pick(OCCASION), debt = 120 + rng.int(0, 12) * 20;
  return {
    upbringing: { biome, livelihood: lv[0], mark: lv[1] },
    scar: { calamity: cal.id, calName: cal.name, el: cal.el, kind: sc[0], text: sc[1].replace('{LOST}', lost) },
    origin: { occasion: occ, lost },
    thread: { kind: tk, fam: fi, famName: fam.plural, foe: foeName, debt, state: 'open' },
    avail, sworn, failOut, met: G.chapter,
  };
}
{
  const gc = genCompanion;
  genCompanion = function (worldSeed, id, ch) {
    const d = gc.apply(this, arguments);
    try {
      if (!G.canonWorld && d && ch && ch.fams) {
        d.muster = rollMuster(worldSeed, id, ch, d);
        const M = d.muster, T = M.thread;
        // the grudge is rendered from the record: scar × calamity × thread's object
        d.grudge = M.scar.calName.charAt(0).toUpperCase() + M.scar.calName.slice(1) + ' left me ' + M.scar.text + '. ' + ({ 'named-foe': 'The one who did it is called ' + T.foe + ', and it is still out there.', situation: 'It isn\'t finished. Not until someone puts it right.', debt: 'And I still owe for it.', rescue: 'And my ' + M.origin.lost + ' is still out there, alive.', 'refusal-risk': 'I don\'t trust much of anything since.' })[T.kind];
      }
    } catch (e) {}
    return d;
  };
}
// ---- gate state ----
function gates() { const X = ext(); return X.gates || (X.gates = {}); }
function gateOf(d) { return gates()[d.id] || null; }
function gateCondition(d) {
  const M = d.muster, T = M.thread, home = companionHome(d);
  if (M.avail === 'sworn') {
    if (M.sworn === 'faction') { const f = companionFaction(d); return { kind: 'sworn', text: 'my oath to the ' + ((FAC[f] || {}).short || 'Hand') + ' stands, until you are a friend of theirs', ok: () => { try { return standing(f) === 'sworn' || facRep(f) >= 30; } catch (e) { return false; } } }; }
    if (M.sworn === 'town') return { kind: 'sworn', text: 'I don\'t leave ' + (home ? home.name : 'this town') + ' while it can\'t feed itself — see it grow to a proper town first', ok: () => { try { return home && townTier(home) >= 2; } catch (e) { return false; } } };
    return { kind: 'sworn', text: 'I\'ve sworn to stay until the chapter turns twice more — the fourth calamity, or later', ok: () => G.chapter >= 4 };
  }
  if (T.kind === 'refusal-risk') return { kind: 'sworn', text: M.scar.calName + ' still has its hooks in everything — until it is broken, I can\'t trust what I hear, offers included', ok: () => G.chapter > M.met };
  if (T.kind === 'debt') return { kind: 'debt', text: 'I still owe ' + T.debt + ' gold for ' + M.scar.text, amount: () => WP(T.debt, 'plain') };
  if (T.kind === 'named-foe') return { kind: 'quest', text: T.foe + ' still walks — it hunts with the ' + T.famName.toLowerCase() + ' out past the town' };
  if (T.kind === 'rescue') return { kind: 'quest', text: 'my ' + M.origin.lost + ' is held by the ' + T.famName.toLowerCase() + ', and nobody has gone to get them' };
  return { kind: 'quest', text: 'the place where it happened is still wrong — the ' + T.famName.toLowerCase() + ' nest there now' };
}
function companionHome(d) { try { return townByKey(String(d.id).split(':')[0]); } catch (e) { return null; } }
function companionFaction(d) { const h = companionHome(d); try { return (h && townCtrl(h)) || townFactions(h ? h.key : '', 1)[0] || FACTIONS[0].id; } catch (e) { return FACTIONS[0].id; } }
function gateQuest(d) {
  const M = d.muster, T = M.thread, home = companionHome(d) || { x: d.loc.x, z: d.loc.z, name: d.loc.name };
  const rng = new RNG(d.seed + '|gate'), fam = G.chapterInfo.fams[T.fam] || G.chapterInfo.fams[0];
  const level = clamp(packLevel(home.x, home.z) + (G.chapter - 1) * 2, 1, 70);
  const type = T.kind === 'named-foe' ? 'hunt' : 'clear';
  const q = { id: d.id + '#gate', giverId: d.id, giver: d.name, role: 'companion', at: d.loc.name, loc: { x: d.loc.x, z: d.loc.z }, level, type, have: 0, need: 1, ready: false, seed: rng.int(1, 1e9), famIdx: T.fam, famId: fam.id, famName: fam.plural, chain: null, reward: {} };
  const sp = pickSpot(rng, d.loc, 90, 190); q.tx = sp.x; q.tz = sp.z; q.packId = 'qc:' + q.id;
  q.reward = { xp: Math.round((24 + level * 16) * 1.7), gold: 0, potion: 0, weapon: 0 };
  q.tkey = d.loc.tkey || null; q.tier = 1; q.gate = d.id;
  if (T.kind === 'named-foe') { q.named = T.foe; q.gateFoe = T.foe; q.title = d.name.split(' ')[0] + '\'s Debt: ' + T.foe; q.text = 'Hunt ' + T.foe + ', the one who left ' + d.name.split(' ')[0] + ' with ' + M.scar.text + '. It runs with the ' + fam.plural.toLowerCase() + ' ' + dirText(q.tx, q.tz) + '.'; }
  else if (T.kind === 'rescue') { q.gateRescue = true; q.title = 'Bring Back ' + d.name.split(' ')[0] + '\'s ' + cap(M.origin.lost); q.text = d.name.split(' ')[0] + '\'s ' + M.origin.lost + ' is held by ' + fam.plural.toLowerCase() + ' ' + dirText(q.tx, q.tz) + '. Break the camp and bring them home.'; }
  else { q.title = 'Put Right What Happened'; q.text = 'The place where ' + d.name.split(' ')[0] + ' was scarred lies ' + dirText(q.tx, q.tz) + ', and ' + fam.plural.toLowerCase() + ' nest there now. Clear it.'; }
  q.text += ' If you fail, ' + d.name.split(' ')[0] + ' will remember that you tried — and what it cost.';
  q.done = d.join;
  try { q.story = { beat: 1, twist: 0, fam: T.kind === 'named-foe' ? 'hunt' : T.kind === 'rescue' ? 'rescue' : 'fetch', lost: 0, choice: null, bseed: rng.int(1, 1e9), lv0: level }; const tw = new RNG(q.seed + '|gtw'); if (tw.next() < (G.chapter <= 2 ? 0.25 : 0.5)) q.story.twist = tw.pick(TWIST_FIT[q.story.fam] || [3]); } catch (e) {}
  return q;
}
function findNpcById(id) { for (const [, b] of TOWNS) for (const n of b.npcs || []) if (n.data && n.data.id === id) return n; return null; }
function joinCompanion(d, line, arc) {
  if (G.party.length >= 3) { gates()[d.id] = Object.assign(gates()[d.id] || {}, { state: 'waiting', arc }); toast(d.name + ' will wait at ' + (d.loc ? d.loc.name : 'their town') + ' until there\'s room in your company.'); return false; }
  const ch = { name: d.name, race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: Math.max(1, G.P.ch.level - 1), xp: 0, comp: d, weapon: null };
  ch.kit = genKit(d.seed, ch.race, ch.cls);
  G.party.push(ch); G.recruited.add(d.id);
  const n = findNpcById(d.id); if (n) { n.gone = true; if (n.mesh && n.mesh.g) n.mesh.g.visible = false; if (n.label) n.label.visible = false; }
  const g = gates()[d.id] = Object.assign(gates()[d.id] || {}, { state: 'joined', arc: arc || (gates()[d.id] || {}).arc || 'kept' });
  try { const r = cdata(ch); r.muster = d.muster; r.arc = g.arc; r.beat0 = true; } catch (e) {} // through cdata, so the record carries its defaults (bond, done, gear…)
  toast(d.name + ' joins your party!'); sfx('pick');
  if (line) try { banner(d.name + ' joins you', line, 3800); } catch (e) {}
  return true;
}
{
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]'), a = t && t.dataset.d, d = G.dialog && G.dialog.data;
    if (!G.canonWorld && d && d.role === 'companion' && d.muster && (a === 'recruit' || a === 'gpay' || a === 'gaccept' || a === 'gjoin')) {
      const M = d.muster, g = gates()[d.id] || (gates()[d.id] = { state: 'open' });
      if (g.state === 'closed') return dlgText('“You tried. I know you did. But that door\'s shut now, and I\'ve stopped standing by it.”', [['Leave', 'leave']]);
      if (M.avail === 'free' || g.state === 'cleared' || g.state === 'waiting') {
        if (G.party.length >= 3) return dlgText('Your party is full. Dismiss someone from the Party tab first.', [['Leave', 'leave']]);
        const ok = joinCompanion(d, null, g.arc); if (ok) { closeDialog(); return; }
      }
      const C = gateCondition(d);
      if (C.kind === 'sworn' && C.ok()) { g.state = 'cleared'; if (G.party.length >= 3) return dlgText('“It\'s done — the thing that kept me here. I\'ll come, when you\'ve room.”', [['Leave', 'leave']]); joinCompanion(d, null, 'kept'); return dlgText('“It\'s done — the thing that kept me. Then I\'m yours.” ' + d.join, [['Onward', 'leave']]); }
      if (a === 'gpay' && C.kind === 'debt') { const c = C.amount(); if (G.gold < c) return dlgText('“That\'s kind. It\'s also not enough. ' + c + ' gold — every coin of it.”', [['Leave', 'leave']]); G.gold -= c; g.state = 'cleared'; M.thread.state = 'paid'; saveGame(); if (G.party.length >= 3) return dlgText('“Paid. Gods. Paid. When you\'ve room, I\'m yours.”', [['Leave', 'leave']]); joinCompanion(d, null, 'owing'); return dlgText('“Paid. Gods. Paid. I\'ll carry that for you a long while.” ' + d.join, [['Onward', 'leave']]); }
      if (a === 'gaccept' && C.kind === 'quest') { if (G.quests.some((q) => q.gate === d.id)) return closeDialog(); const q = gateQuest(d); acceptQuest(q); g.state = 'quest'; g.qid = q.id; g.data = d; saveGame(); return dlgText('“Then I\'ll be here. ' + (M.thread.kind === 'named-foe' ? 'Kill it properly. It deserves nothing less, and nothing more.' : 'Come back and tell me it\'s done.') + '”', [['Leave', 'leave']]); }
      // the refusal: persona voice, the condition named concretely; the codex opens here
      g.refused = (g.refused || 0) + 1; g.met = g.met || G.chapter;
      const line = (REFUSE[d.persona] || REFUSE.stoic)(C.text);
      const opts = [];
      if (C.kind === 'debt') opts.push(['Pay the debt — ' + C.amount() + ' gold', 'gpay']);
      if (C.kind === 'quest' && g.state !== 'quest') opts.push(['I\'ll see to it', 'gaccept']);
      opts.push(['Leave', 'leave']);
      return dlgText('“' + line + '”', opts);
    }
    return dc(ev);
  };
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    const d = npc && npc.data;
    try { if (!G.canonWorld && d && d.role === 'companion' && d.muster) { const g = gates()[d.id]; if (g && g.state === 'waiting' && G.party.length < 3) text = '“There\'s room now? Then I\'m coming.”'; } } catch (e) {}
    return nm(npc, text);
  };
  // gate quest resolution: completion is the join; rescue cases complete in the field
  const cq = completeQuest;
  completeQuest = function (q) {
    const gid = q && q.gate, r = cq.apply(this, arguments);
    try { if (gid && !G.quests.includes(q)) { const g = gates()[gid] || (gates()[gid] = {}); g.state = 'cleared'; const n = findNpcById(gid), d = (n && n.data) || g.data; delete g.data; const arc = q.story && q.story.choice ? 'embittered' : g.diminished ? 'diminished' : 'kept'; g.arc = arc; if (d) joinCompanion(d, null, arc); } } catch (e) {}
    return r;
  };
  const qu = questUpdate;
  questUpdate = function (q) {
    const r = qu.apply(this, arguments);
    try { if (q && q.gateRescue && q.ready && G.quests.includes(q)) { const n = findNpcById(q.gate); if (!n) { gates()[q.gate] = Object.assign(gates()[q.gate] || {}, { rescued: true }); } else completeQuest(q); } } catch (e) {}
    return r;
  };
  // a terminally-lost gate pays the floor first (Addendum 9), then the companion's fixed reaction lands
  const stt = storyTerminal;
  storyTerminal = function (q) {
    const r = stt.apply(this, arguments);
    try {
      if (q && q.gate) {
        const g = gates()[q.gate] || (gates()[q.gate] = {}), n = findNpcById(q.gate), d = (n && n.data) || g.data, out = d && d.muster ? d.muster.failOut : 'diminished';
        g.failed = true;
        if (out === 'refuse') { g.state = 'closed'; toast((d ? d.name : 'They') + ' will not come now. The codex records a closed door.'); }
        else if (out === 'diminished') { g.state = 'cleared'; g.diminished = true; g.arc = 'diminished'; toast((d ? d.name.split(' ')[0] : 'They') + ': “It\'s gone, then. There\'s nothing left to stay for. I\'ll come.”'); }
        else if (d) { // the failed attempt gets them taken — a rescue
          g.state = 'taken'; if (n) { n.gone = true; if (n.mesh && n.mesh.g) n.mesh.g.visible = false; if (n.label) n.label.visible = false; }
          const rq = gateQuest(d); rq.id = d.id + '#taken'; rq.gateRescue = true; rq.story = null; rq.type = 'clear'; rq.named = null; rq.title = 'Rescue ' + d.name; rq.text = 'They went after it alone when you fell, and they were taken. They are held ' + dirText(rq.tx, rq.tz) + '.'; g.data = d; acceptQuest(rq);
        }
        saveGame();
      }
    } catch (e) {}
    return r;
  };
}
{ // the taken companion's rescue completes in the field: break the camp, and they walk out with you
  const op = onPackDefeated;
  onPackDefeated = function (pack) {
    const r = op.apply(this, arguments);
    try { const q = pack && G.quests.find((x) => x.id === pack.qid && x.gateRescue && x.id.endsWith('#taken')); if (q) { const g = gates()[q.gate]; G.quests = G.quests.filter((x) => x !== q); removeQuestObjects(q); addXp(q.reward.xp); if (g && g.data) { g.state = 'cleared'; g.arc = 'owing'; joinCompanion(g.data, 'You came back for me.', 'owing'); } } } catch (e) {}
    return r;
  };
  // OC-5: named-foe and rescue gates — the companion comes along for the climax
  const ba = beginArena;
  beginArena = function (keep) {
    const r = ba.apply(this, arguments);
    try {
      const p = G.encPack; if (G.canonWorld || !p || keep === true) return r;
      const q = G.quests.find((x) => x.gate && (x.id === p.qid || x.id === p.storyQ)); if (!q || q.id.endsWith('#taken')) return r;
      const n = findNpcById(q.gate), d = (n && n.data) || (gates()[q.gate] || {}).data; if (!d || !d.muster || !(d.muster.thread.kind === 'named-foe' || d.muster.thread.kind === 'rescue')) return r;
      const ch = { name: d.name, race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: Math.max(1, q.level), xp: 0, comp: d, weapon: null }; ch.kit = genKit(d.seed, ch.race, ch.cls);
      const a = makeAlly(ch); a.temp = true; a.escort = true; a.pos.set(G.P.pos.x + 2, 0, G.P.pos.z + 2.5); G.allies.push(a); G.combatGroup.add(a.mesh); if (a.bar) G.combatGroup.add(a.bar);
      G.timers.push({ t: 1.8, fn: () => { if (typeof partySay === 'function' && alive(a)) partySay(a, d.muster.thread.kind === 'named-foe' ? 'That\'s it. That\'s the one.' : 'Hold on — I\'m coming!'); } });
    } catch (e) {}
    return r;
  };
}
// a gate's named foe is warded — the monster that left the scar does not fear what scarred it
{
  const sc = spawnCamp;
  spawnCamp = function (q, spec) { sc(q, spec); try { if (q && q.gate && !spec.optional) { const pk = G.camps.get(spec.id); if (pk) { pk.storyWard = true; pk.gateQ = q.id; if (q.gateFoe) { pk.named = q.gateFoe; pk.elite = true; } } } } catch (e) {} };
}
