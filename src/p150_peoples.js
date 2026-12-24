// =============================== Addendum 13 step 2: races as peoples (percent mods, homeland affinity, the first reactive slice), Grit, kit tiers, a seeded spine, exploder/summoner choreography ===============================
// ---- §3.1 stat mods that hold their shape: race.m as a percentage of the class base, pinned to today's Lv-20 values ----
function rawBase(cls, i, L) { return 5 + cls.w[i] * 2 + (L - 1) * (cls.w[i] * 0.8 + 0.3) + 2.7; }
{
  const bs = baseStats;
  baseStats = function (race, cls, level) {
    if (G.canonWorld || !race || !cls) return bs.apply(this, arguments);
    const names = ['str', 'dex', 'int', 'wis', 'vit'], s = {};
    names.forEach((k, i) => { const b20 = rawBase(cls, i, 20), pct = b20 > 0 ? race.m[i] / b20 : 0; s[k] = rawBase(cls, i, level) * (1 + pct); });
    return s;
  };
}
// ---- §3.2 the homeland answers: −15% from the homeland element, +10% with it; inside Addendum 1's caps; Dead silences the offence ----
function homeEl(race) { return race && race.el && race.el[0]; }
function raceOfEnt(e) { if (!e) return null; if (e === G.P) return G.P.ch.race; if (e.ch && e.ch.race) return e.ch.race; return null; }
function affMul(src, tgt, el, sk) {
  let m = 1;
  const W = typeof wtr === 'function' ? wtr() : null, base = typeof worldElDmg === 'function' ? worldElDmg(el, src === G.P || (src && src.team === 'p')) : 1;
  const rs = raceOfEnt(src); if (rs && el && el === homeEl(rs) && sk && !(W && W.dead === el)) m *= Math.min(base * 1.10, Math.max(base, 1.35)) / base;
  const rt = raceOfEnt(tgt); if (rt && el && el === homeEl(rt)) m *= Math.max(base * 0.85, Math.min(base, 0.75)) / base;
  return m;
}
{
  const dh = dealHit;
  dealHit = function (src, tgt, mult, sk, dx, dz) {
    if (G.canonWorld || !src || !tgt) return dh.apply(this, arguments);
    let m = 1; try { m = affMul(src, tgt, sk ? sk.el : src.weaponEl || (src.fam && src.fam.el) || null, sk); } catch (e) {}
    return dh(src, tgt, mult * m, sk, dx, dz);
  };
}
// ---- §4.3 Grit: melee archetypes take −20% at Lv 1, fading to nothing by Lv 10; never displayed ----
function gritOf(e) {
  const ch = e === G.P ? G.P.ch : e && e.ch; if (!ch || !ch.cls) return 0;
  if (ch.cls.arch !== 'martial' && ch.cls.arch !== 'tank') return 0;
  const L = ch.level || 1; return L >= 10 ? 0 : 0.2 * (10 - L) / 9;
}
{
  const h = hurt;
  hurt = function (t, dmg, src, o) {
    if (!G.canonWorld && t && (t === G.P || t.team === 'p') && dmg > 0) { const g = gritOf(t); if (g) dmg *= 1 - g; }
    return h.call(this, t, dmg, src, o);
  };
}
// ---- §5.1 kit skills grow: tier 2 at 16, 3 at 31, 4 at 46 ----
function kitTier(L) { return L >= 46 ? 4 : L >= 31 ? 3 : L >= 16 ? 2 : 1; }
{
  const ss = stampSkills;
  stampSkills = function () {
    ss.apply(this, arguments);
    if (G.canonWorld) return;
    const P = G.P, ch = P.ch, t = kitTier(ch.level); if (t <= 1) return;
    P.kit = P.kit.map((s, i) => { if (!s || (ch.over && ch.over[i])) return s; const lv = s.lv; const e = evolveSkill(ch.kit[i], t); return Object.assign(e, { lv, tier: t }); });
  };
}
// ---- §5.2 the spine keeps its slots and loses its fixity: role kept, cast/element/name rolled per seed ----
const SPINE_ROLE = {
  summon: ['hollow', 'brass', 'mycel', 'echo'],
  burst: ['sunder', 'starfall', 'glassstorm', 'quake', 'sonic', 'glassfrost', 'pyre', 'deep'],
  control: ['frost', 'velvet', 'tick', 'gilded', 'voidweed', 'bog'],
  sustain: ['blood', 'veins', 'blight', 'drown', 'foundry', 'drought'],
  attrition: ['rust', 'dust', 'ash', 'feathers'],
};
const SPINE_NOUN = { summon: ['Legion', 'Host', 'Retinue', 'Warband', 'Choir'], burst: ['Ruin', 'Fall', 'Breaking', 'Wrath', 'Judgement'], control: ['Binding', 'Stillness', 'Snare', 'Throne', 'Shackle'], sustain: ['Covenant', 'Hearth', 'Communion', 'Tithe', 'Mercy'], attrition: ['Bloom', 'Mantle', 'Withering', 'Gale', 'Rot'] };
function spineRole(k) { for (const r in SPINE_ROLE) if (SPINE_ROLE[r].includes(k)) return r; return null; }
{
  const ms = makeStory;
  makeStory = function (calId, herald) {
    const sk = ms.apply(this, arguments);
    try {
      if (G.canonWorld) return sk;
      const role = spineRole(calId); if (!role) return sk;
      const rng = new RNG(WORLD_SEED + '|spine|' + calId), cast = rng.pick(SPINE_ROLE[role]), S = STORY[cast];
      const W = typeof wtr === 'function' ? wtr() : null, pool = [STORY[calId].el, S.el, rng.pick(Object.keys(EL))].filter((e) => !(W && W.dead === e));
      let el = rng.pick(pool.length ? pool : [S.el]); if (W && W.dom && rng.next() < 0.25) el = W.dom;
      const name = rng.pick(EL[el].adj) + ' ' + rng.pick(SPINE_NOUN[role]);
      return Object.assign(sk, { cast, el, name, base: name, cd: S.cd, role });
    } catch (e) { return sk; }
  };
}
// ---- §4.2 exploder- and summoner-led rooms: no unwarned opening group, exploders three to a pulse ----
function ledRoom(specs) { return specs.some((s) => s && s.fam && (s.fam.abil === 'exploder' || s.fam.abil === 'summoner' || (s.fam.abils && s.fam.abils.some((a) => a === 'exploder' || a === 'summoner')))); }
{
  const sw = spawnWave;
  spawnWave = function () {
    const specs = G.waves && G.waves[G.waveI];
    if (!choreoOn() || !specs || specs.length < 2 || specs.some((s) => s.boss || s.colossal) || !ledRoom(specs)) return sw.apply(this, arguments);
    const rng = new RNG(hashStr(String(G.seed) + (G.encPack ? G.encPack.id : 'x') + '|ledpulse|' + G.waveI + '|' + (G.dgRoom || 0)));
    const pts = spawnPoints(); let at = 0.4, k = 0, prev = null; G.pulses = G.pulses || [];
    while (k < specs.length) {
      const n = Math.min(3, specs.length - k); const chunk = specs.slice(k, k + n); k += n;
      const pick = pickPoint(rng, pts, prev); prev = pick.p;
      G.pulses.push({ specs: chunk, at, pt: pick.p, rad: 1 + 0.5 * chunk.length, tele: null, wave: G.waveI, army: false, led: true }); (G._ledSizes = G._ledSizes || []).push(chunk.length);
      at += 1.4 + rng.next() * 1.2;
    }
    try { if (G.waveI > 0) banner('Wave ' + (G.waveI + 1) + ' of ' + G.waves.length, 'Watch the ground — they are coming in waves.', 1600); } catch (e) {}
  };
}
// ---- §3.3 the world notices: greetings by people, one race-gated opportunity per tier band, companions and the four take note ----
function raceClass(npcRace, heroRace) {
  if (!npcRace || !heroRace) return 'none';
  if (npcRace.id === heroRace.id) return 'own';
  if ((npcRace.el || []).some((e) => (heroRace.el || []).includes(e))) return 'near';
  return 'stranger';
}
const RACE_GREET = {
  own: { innkeeper: ['One of ours! Sit — the first cup is on the house, and the second is on your conscience.'], merchant: ['For {PL}, a {PL} price. Don\'t tell the others.'], citizen: ['{PL} on the road again. Good. We need to be seen out there.'], scholar: ['A {R}. Then you\'ll know half of what\'s in these books already. Mostly the wrong half.'], mayor: ['Our people don\'t ask for much. When they ask you, listen.'] },
  near: { innkeeper: ['Your folk and mine share a sky, near enough. You\'re welcome here.'], merchant: ['Neighbour\'s rates for a neighbour.'], citizen: ['{PL}. My grandmother traded with your people. She said you paid on time.'], scholar: ['Kindred lore, {R}. We read the same weather in different alphabets.'], mayor: ['Neighbours keep each other\'s roads clear. Remember that.'] },
  stranger: { innkeeper: ['Don\'t see many {PL} this side of the hills. Coin\'s coin, though.'], merchant: ['Hm. {PL}. I\'ll want to see the silver first.'], citizen: ['(They look you over: a {R}, and armed.) …Morning.'], scholar: ['A {R}! Do you mind if I take notes? I mean that kindly. Mostly.'], mayor: ['We\'ve had trouble with outsiders. I\'m not saying you\'re trouble.'] },
};
{
  const od = openDialog;
  openDialog = function (npc) {
    const r = od.apply(this, arguments);
    try {
      if (G.canonWorld || !npc || !npc.data || !G.P) return r;
      const d = npc.data, R = RACE_BY_ID[d.raceId], hr = G.P.ch.race, cls = raceClass(R, hr), T = RACE_GREET[cls]; if (!T) return r;
      const L = T[d.role] || (cls === 'own' ? T.citizen : null); if (!L) return r;
      const rng = new RNG(hashStr(d.id + '|rg')); if (cls !== 'own' && rng.next() < 0.5) return r; // nothing where nothing is warranted
      const line = fillS(rng.pick(L), { R: hr.n, PL: hr.pl });
      const el = $('dtx'); if (el && el.textContent.indexOf(line) < 0) el.textContent = line + ' ' + el.textContent;
    } catch (e) {}
    return r;
  };
}
// one race-gated opportunity per tier band per world: placed in the first town of that band the hero enters; completable or refusable
const RACE_OPP = {
  storm: ['The bell-tower lightning rod has gone dead. Our elders say only one of the storm-blooded can call the strike back down. There are things nesting in the tower.', 'Clear the tower'],
  radiant: ['The shrine\'s lamp went out the night the {C} came. A {R} might light it properly — the old way. Something has made the shrine its den.', 'Clear the shrine'],
  venom: ['The well tastes of rot. The herb-wardens say a {R} can read the poison, find the source. It\'s guarded.', 'Find the source'],
  shadow: ['The graveyard wardens will only speak to a {R} after dark. They say something walks there that shouldn\'t.', 'Walk the graves'],
  fire: ['The forge-spirit won\'t answer the smith any more. A {R} might coax it. The forge-cellar is full of things that like the heat.', 'Clear the forge-cellar'],
  frost: ['The ice-house door has frozen from the inside. Only a {R}, the old folk say, can open it without breaking what\'s kept there.', 'Open the ice-house'],
  tide: ['The tide-gate needs blessing before the floods. The last {R} who did it died years back. The gate-keepers have gone feral.', 'Bless the tide-gate'],
  earth: ['The old vault won\'t open for a pick. A {R} might open it properly. There are tunnellers in the lower rooms.', 'Open the vault'],
  steel: ['The clock-engine under the hall has stopped. It was built by {PL}, they say. It\'s infested.', 'Restart the engine'],
  void: ['There\'s a hole in the sky above the north field, small as a coin. A {R} can close it, they say — after you deal with what came through.', 'Close the hole'],
  blood: ['The covenant-stone has cracked. A {R} could seal it, with a drop of the right blood. Something drinks there now.', 'Seal the stone'],
};
function raceOpps() { const X = ext(); return X.raceOpp || (X.raceOpp = {}); }
function tierBand(t) { const n = townTier(t); return n <= 1 ? 0 : n === 2 ? 1 : 2; }
{
  const bt = buildTown;
  buildTown = function (t) { const bd = bt(t); try { if (!G.canonWorld && bd && !bd.ruin && G.P) { const O = raceOpps(), b = tierBand(t); if (!O[b]) O[b] = { tkey: t.key, state: 'open' }; } } catch (e) {} return bd; };
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    try {
      const d = npc && npc.data; if (!G.canonWorld && d && d.role === 'innkeeper' && d.loc && d.loc.tkey) {
        const t = townByKey(d.loc.tkey), O = t && raceOpps()[tierBand(t)];
        if (O && O.tkey === t.key && O.state === 'open' && !G.quests.some((q) => q.raceOpp)) G._xopts = (G._xopts || []).concat([['Hear the request meant for a ' + G.P.ch.race.n, 'ropp']]);
      }
    } catch (e) {}
    return nm(npc, text);
  };
  const dc = dialogClick;
  dialogClick = function (ev) {
    const t = ev && ev.target && ev.target.closest && ev.target.closest('[data-d]'), a = t && t.dataset.d, d = G.dialog && G.dialog.data;
    if (!G.canonWorld && d && (a === 'ropp' || a === 'roppyes' || a === 'roppno')) {
      const town = townByKey(d.loc.tkey), O = raceOpps()[tierBand(town)], hr = G.P.ch.race, row = RACE_OPP[homeEl(hr)] || RACE_OPP.earth;
      const txt = fillS(row[0], { R: hr.n, PL: hr.pl, C: G.chapterInfo && G.chapterInfo.cal ? G.chapterInfo.cal.name : 'calamity' });
      if (a === 'ropp') return dlgText('“' + txt + '”', [[row[1], 'roppyes'], ['Not my people\'s business', 'roppno']]);
      if (a === 'roppno') { O.state = 'refused'; saveGame(); return dlgText('“Fair enough. Not everything that\'s ours is yours.”', [['Leave', 'leave']]); }
      const rng = new RNG(WORLD_SEED + '|ropp|' + town.key), fi = rng.int(0, 2), fam = G.chapterInfo.fams[fi], lv = clamp(packLevel(town.x, town.z) + (G.chapter - 1) * 2, 1, 70);
      const q = { id: d.id + '#ropp', giverId: d.id, giver: d.name, role: d.role, at: town.name, loc: { x: d.loc.x, z: d.loc.z }, level: lv, type: 'clear', have: 0, need: 1, ready: false, seed: rng.int(1, 1e9), famIdx: fi, famId: fam.id, famName: fam.plural, chain: null, reward: { xp: Math.round((24 + lv * 16) * 1.5), gold: Math.round((18 + lv * 8) * 1.2), potion: 0, weapon: 1 } };
      const sp = pickSpot(rng, d.loc, 40, 110); q.tx = sp.x; q.tz = sp.z; q.packId = 'qc:' + q.id; q.tkey = town.key; q.tier = townTier(town); q.raceOpp = true;
      q.title = row[1] + ' (' + hr.n + ')'; q.text = txt; q.done = 'It answered you. It wouldn\'t have answered anyone else.';
      acceptQuest(q); O.state = 'taken'; saveGame();
      return dlgText('“Then go — and thank you. It has to be one of you.”', [['Leave', 'leave']]);
    }
    return dc(ev);
  };
  const cq = completeQuest;
  completeQuest = function (q) { const r = cq.apply(this, arguments); try { if (q && q.raceOpp && !G.quests.includes(q)) { for (const b in raceOpps()) if (raceOpps()[b].state === 'taken') raceOpps()[b].state = 'done'; if (q.tkey) townRepAdd(q.tkey); } } catch (e) {} return r; };
}
// the fire notices: a companion's race against yours
SUBJECT.race = { kind: 'ambient' };
OPEN.race = ['A {HR}. I didn\'t think I\'d end up following one of you.', 'My people have a word for yours, {H}. It isn\'t polite. I\'ve stopped using it.'];
RESP.race = { blunt: 'We\'re both still breathing. That\'s the only people that matters.', warm: 'Tell me about yours. I\'d like to know.', wry: 'Your people have a word for mine? Mine have three for yours.', curious: 'What do your people say about mine, exactly?', solemn: 'Whatever our peoples were, this road makes us one thing.', prag: 'Your people, my people — the calamity doesn\'t care, so neither do I.' };
{
  const pt = pickTopic;
  pickTopic = function (c) {
    const T = pt.apply(this, arguments);
    try {
      if (G.canonWorld || !c.comp || (SUBJECT[T.cls] || {}).kind === 'scar' || T.cls === 'stance' || T.cls === 'mirror') return T;
      const C = convoOf(c), n = ext().campN || 0, rng = new RNG(hashStr(c.comp.id + '|race|' + n)), cr = RACE_BY_ID[c.comp.raceId];
      if (cr && cr.id !== G.P.ch.race.id && !(C.classes.race && C.classes.race.n >= 2) && rng.next() < 0.25) return { cls: 'race', frame: rng.int(0, 1), x: Object.assign(T.x, { HR: G.P.ch.race.n }) };
    } catch (e) {}
    return T;
  };
}
// the four notice what you are: tier 2+, one modifier line per faction
const DH_RACE = { crown: 'A {R} with a {S}. The registry has no column for that.', thorn: '{PL} were never meant to carry stars. Neither were we. Here we are.', iron: '{PL} pay a premium on relic insurance. You will find out why.', veil: 'We have a file on {PL}. Yours is the thickest.' };
{
  const dl = dhLine;
  dhLine = function (beat, ctx) {
    const s = dl.apply(this, arguments);
    try { if (beat === 'amb' && dhTier() >= 2 && dhTier() < 4 && DH_RACE[ctx.fid] && G.P) return s + ' ' + fillS(DH_RACE[ctx.fid], { R: G.P.ch.race.n, PL: G.P.ch.race.pl, S: ctx.S || 'relic' }); } catch (e) {}
    return s;
  };
}
