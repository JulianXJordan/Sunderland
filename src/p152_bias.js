// =============================== Addendum 14 Part B: the bias engine — the hatred graph and its grievances, discovery, the interaction ladder, bias prices, local standing, bad towns, the inn robbery, companions and dark heroes under bias ===============================
// Peoples are births, factions are oaths: nothing here touches rep, and nothing in rep touches the graph. No rung, chance or edge is ever shown.
// ---- §9 the graph: a pure function of WORLD_SEED, never stored ----
const B_PROP = { dwarf: 1.5, duergar: 1.45, highelf: 1.35, woodelf: 1.25, darkelf: 1.3, firbolg: 1.2, goliath: 1.15, minotaur: 1.2, aasimar: 1.15, revenant: 1.1, dhampir: 1.1, human: 0.8, halfelf: 0.85, halfling: 0.85, gnome: 0.9, felinari: 0.95, kobold: 1.0, goblin: 1.0 };
const B_NOTO = { revenant: 1.6, tiefling: 1.55, darkelf: 1.5, goblin: 1.5, dhampir: 1.35, kobold: 1.3, orc: 1.25, halforc: 1.15, duergar: 1.15, emberkin: 1.1, saurian: 1.1, shardborn: 1.05, human: 0.9, halfling: 0.8, aasimar: 0.85, highelf: 0.95, gnome: 0.85 };
const GRIEF_KINDS = [['war', 3], ['betrayal', 2], ['plague', 2], ['relic', 1.5], ['famine', 2], ['burning', 1.5], ['oath', 1.5], ['tithe', 1]];
const GRIEF_NAME = {
  war: ['the Sundering of the {T} Roads', 'the {T} Pass Campaign', 'the War of the {T} Ford'], betrayal: ['the Broken Parley of {P}', 'the Sold Treaty of {P}', 'the Hostage Year'],
  plague: ['the {T} Cough', 'the Caravan Fever', 'the Grey Spring of {P}'], relic: ['the Taking of the {T} Bell', 'the Stolen Crown of {P}', 'the Lantern of {P}'],
  famine: ['the Hollow Loaf Winter', 'the Night of Closed Granaries', 'the Empty Bowl Year'], burning: ['the Burning of the {T} Grove', 'the Ash Library', 'the Night the {T} Fleet Burned'],
  oath: ['the Bent Road-Peace', 'the Unkept Fostering of {P}', 'the Broken Marriage of {P}'], tithe: ['the Ashen Tithe', 'the Salt Arrears', 'the {T} Levy'],
};
const GRIEF_TRADE = ['Salt', 'Amber', 'Iron', 'Barley', 'Copper', 'Willow', 'Wool', 'Tin', 'Glass', 'Rye'];
const GRIEF_TELL = {
  war: ['{B} came over the {T} road with spears and called it trade. We buried our fathers at the ford.', 'The road was ours; we taxed it once.'],
  betrayal: ['We came to parley under a white branch. {B} came with knives under their cloaks.', 'The branch was never white. We only struck first.'],
  plague: ['The sickness came on {Bn} wagons. Our grandmothers watched it unload with the cloth.', 'The fever came on the wind. We buried ours too.'],
  relic: ['What was ours sits in a {Bn} temple to this day. They call it a gift. We call it a theft.', 'It was given. We have the letter.'],
  famine: ['In the bad winter {B} kept their granaries shut and watched our children starve at the gate.', 'The granaries were empty. They did not believe us, and they still do not.'],
  burning: ['{B} burned what could not be regrown, and laughed while it burned.', 'The fire was theirs. We were only blamed for it.'],
  oath: ['{B} swore a road-peace and bent it the first season it cost them anything.', 'They broke it first. We only refused to pretend otherwise.'],
  tithe: ['We rose against the tithe. {B} collected the arrears in kind — in sons.', 'The tithe was owed. We collected what was owed.'],
};
function wgtPick(rng, items) { let s = 0; for (const [, w] of items) s += w; let r = rng.next() * s; for (const [k, w] of items) { r -= w; if (r <= 0) return k; } return items[items.length - 1][0]; }
let _BG = null;
function biasGraph() {
  if (_BG && _BG.seed === WORLD_SEED && _BG.n === RACES.length) return _BG;
  const ids = RACES.map((r) => r.id), out = {}, rng = new RNG(WORLD_SEED + '|hatred');
  // hate-counts 0/1/2/3 at 20/35/30/15%, dealt as a seeded quota (the distribution holds in every seed, not only on average)
  const q = [0.2, 0.35, 0.3, 0.15].map((f) => Math.round(f * ids.length)), cnt = [];
  q.forEach((k, n) => { for (let i = 0; i < k; i++) cnt.push(n); }); while (cnt.length < ids.length) cnt.push(1); cnt.length = ids.length; rng.shuffle(cnt);
  for (const [ai, a] of ids.entries()) {
    const n = cnt[ai], s = out[a] = new Set();
    const pool = ids.filter((b) => b !== a).map((b) => [b, (B_NOTO[b] || 1) * (0.9 + 0.2 * (B_PROP[a] || 1))]);
    for (let k = 0; k < n && pool.length; k++) { const b = wgtPick(rng, pool); s.add(b); pool.splice(pool.findIndex((x) => x[0] === b), 1); }
  }
  // the coverage pass: every people is hated somewhere, in every seed
  const order = rng.shuffle(ids.slice());
  for (const b of order) {
    if (ids.some((a) => out[a].has(b))) continue;
    const cand = ids.filter((a) => a !== b && !out[a].has(b)).sort((x, y) => (B_PROP[y] || 1) - (B_PROP[x] || 1) || (x < y ? -1 : 1));
    const a = cand.find((x) => out[x].size < 3) || cand.find((x) => out[x].size < 4); if (a) out[a].add(b);
  }
  _BG = { seed: WORLD_SEED, n: RACES.length, out };
  return _BG;
}
function hates(a, b) { return !!(a && b && a !== b && biasGraph().out[a] && biasGraph().out[a].has(b)); }
function mutualHate(a, b) { return hates(a, b) && hates(b, a); }
function grievance(a, b) {
  if (!hates(a, b)) return null;
  const rng = new RNG(WORLD_SEED + '|grief|' + a + '>' + b), kind = wgtPick(rng, GRIEF_KINDS), A = RACE_BY_ID[a], B = RACE_BY_ID[b];
  const T = rng.pick(GRIEF_TRADE), P = genName(rng, A.style).split(' ')[0];
  const name = rng.pick(GRIEF_NAME[kind]).replace('{T}', T).replace('{P}', P), tl = GRIEF_TELL[kind];
  return { a, b, kind, name, key: a + '>' + b, hater: tl[0].replace(/\{Bn\}/g, B.n).replace(/\{B\}/g, B.pl).replace('{T}', T.toLowerCase()), other: tl[1] };
}
// ---- towns: the majority (roster mode, cached at first sight), the Closed Hearth, the dominant faction ----
function townMaj(t) {
  const X = ext(); X.bmaj = X.bmaj || {}; if (X.bmaj[t.key]) return X.bmaj[t.key];
  const c = {}; let best = null;
  for (let i = 0; i < 5; i++) { const r = genCitizen(t.key + ':c' + i, 'citizen', false).raceId; c[r] = (c[r] || 0) + 1; if (!best || c[r] > c[best]) best = r; }
  return (X.bmaj[t.key] = best);
}
function closedHearth(t) { return new RNG(WORLD_SEED + '|hearth|' + t.key).next() < 0.125; }
function townDom(t) { try { return townFactions(t.key, 1)[0]; } catch (e) { return null; } }
function localStanding(t) { try { return townRep(t.key) || 0; } catch (e) { return 0; } }
function heroRace() { return G.P && G.P.ch.race.id; }
function badTownFor(t, rid) { if (!t || !rid) return false; const m = townMaj(t); return hates(m, rid) || (closedHearth(t) && m !== rid); }
function badTown(t) { return !G.canonWorld && badTownFor(t, heroRace()); }
// ---- §11 the ladder ----
const B_DOM = { sworn: true, friend: true };
function partyRaces() { return (G.party || []).map((c) => c.race && c.race.id).filter(Boolean); }
function rungFor(npcRid, rid, t, face) {
  if (G.canonWorld || !npcRid || !rid) return 0;
  let base = mutualHate(npcRid, rid) ? 2 : hates(npcRid, rid) ? 1 : 0;
  if (t && closedHearth(t) && rid !== townMaj(t) && npcRid === townMaj(t)) base = Math.max(base, 1);
  if (!base) return 0;
  let soft = 0, hard = 0; const dom = t && townDom(t), sw = ext().fac;
  if (dom && (B_DOM[standing(dom)] || sw === dom)) soft++;
  if (face) soft++;
  if (t && localStanding(t) >= 8) soft++;
  if (dom && sw && FAC[dom] && FAC[dom].rivals.includes(sw)) hard = 1;
  if (dom && (ext().bounty[dom] || 0) > 0) hard = 1;
  return clamp(base - Math.min(2, soft) + hard, 0, 3);
}
function npcTown(d) { try { if (d.loc && d.loc.tkey) return townByKey(d.loc.tkey); const k = String(d.id || '').split(':')[0]; return townByKey(k) || null; } catch (e) { return null; } }
function rungOf(d) { if (!d || !G.P) return 0; const t = npcTown(d); return rungFor(d.raceId, heroRace(), t, partyRaces().includes(d.raceId)); }
function npcFlag(d, tag, p) { return new RNG(WORLD_SEED + '|' + tag + '|' + d.id).next() < p; }
const B_MULT = [1, 1.25, 1.6, 1.6], B_SELL = [1, 0.8, 0.6, 0.6];
// discovery: the codex keeps what the hero has earned, as history
function bKnown() { const X = ext(); return X.bknown || (X.bknown = {}); }
function bLearn(g, side) { if (!g) return; const K = bKnown(), k = g.key, o = K[k] || (K[k] = { h: false, o: false, ch: G.chapter }); if (side === 'other') o.o = true; else o.h = true; }
const COLD_GREET = ['“What.”', '“Say it and go.”', '“We have what we have. Pay and take it.”'];
const HOST_GREET = ['“Your kind isn\'t served here.”', '“Not you. Not under this roof.”', '“Turn round. The road\'s that way.”'];
function bGreet(d, r) { const rng = new RNG(WORLD_SEED + '|bg|' + d.id); return r >= 2 ? rng.pick(HOST_GREET) : rng.pick(COLD_GREET); }
// which actions each role refuses at which rung (§11.3); the board is beneath hatred
const B_REFUSE = { rest: 2, heal: 2, pets: 2, stable: 2, qoffer: 2, rumor: 1 };
{
  const nm = npcMenu;
  npcMenu = function (npc, text) {
    const d = npc && npc.data;
    if (G.canonWorld || !d || !G.P || d.role === 'companion' || d.role === 'board' || d.fid) return nm.apply(this, arguments);
    const r = rungOf(d); if (!r) return nm.apply(this, arguments);
    const t = npcTown(d), shopR = npcFlag(d, 'proud', 0.2) ? 2 : 3, hot = r >= 3 && npcFlag(d, 'hothead', 0.08) && !['innkeeper', 'priest', 'board', 'guild', 'king'].includes(d.role);
    if (hot) { G._bHot = npc; return dlgText('“That\'s one of them. That\'s the ' + G.P.ch.race.n + '.” Heads turn. Someone sets down a mug very carefully.', [['Stand your ground', 'bhot'], ['Leave — now', 'leave']]); }
    const dt = dlgText; let refused = false;
    dlgText = function (tx, opts) {
      dlgText = dt;
      opts = (opts || []).filter((o) => {
        const a = o[1]; if (a === 'leave' || a === 'back') return true;
        const lim = B_REFUSE[a] !== undefined ? B_REFUSE[a] : a.startsWith('q') && a !== 'qoffer' ? 9 : shopR;
        if (a === 'qoffer' && t && localStanding(t) >= 3 && d._bSeen) return true;
        if (r >= lim) { refused = true; return false; }
        return true;
      });
      d._bSeen = true;
      if (refused) opts.splice(Math.max(0, opts.length - 1), 0, ['“Why?”', 'bwhy']);
      if (r >= 2 && d.role === 'innkeeper' && opts.some((o) => o[1] === 'bwhy')) opts.splice(opts.length - 1, 0, ['Sleep at camp outside the walls', 'bcamp']);
      return dt.call(this, bGreet(d, r) + (refused && d.role === 'priest' ? ' The priest will not meet your eyes. “The light is not mine to give to everyone.”' : ''), opts);
    };
    try { return nm.apply(this, arguments); } finally { dlgText = dt; }
  };
}
// ---- §12 prices: bias appended last; the sell side only ever downward; treatment never touched (it is not on this path) ----
function sellerRung() { const D = G.dialog; if (!D || D.camp || D.court || !D.data || D.data.role === 'board') return 0; return rungOf(D.data); }
{
  const wp = WP;
  WP = function (base, cat, tier, units) { const p = wp.apply(this, arguments); if (G.canonWorld || !G.P) return p; const r = sellerRung(); return r ? Math.max(1, Math.round(p * B_MULT[r])) : p; };
  const fo = forgeOffer;
  forgeOffer = function () { const f = fo.apply(this, arguments); try { const r = !G.canonWorld && sellerRung(); if (r) f.cost = Math.round(f.cost * B_MULT[r]); } catch (e) {} return f; };
  const ss = sellSpare;
  sellSpare = function () { const g0 = G.gold, R = ss.apply(this, arguments); try { const r = !G.canonWorld && sellerRung(); if (r && R[1] > 0) { const g = Math.round(R[1] * B_SELL[r]); G.gold = g0 + g; R[1] = g; } } catch (e) {} return R; };
}
// ---- the dialog actions: Why?, camp, the hothead, the inn's night, short-change at the counter ----
function whyLine(d) {
  const rid = heroRace(), t = npcTown(d), g = grievance(d.raceId, rid);
  if (g) { bLearn(g, 'hater'); return '“' + g.name + '. ' + g.hater + '” ' + (new RNG(WORLD_SEED + '|soft|' + d.id).next() < 0.3 ? 'A pause. “…Not you, maybe. But your face.”' : ''); }
  if (t && closedHearth(t)) return '“We look after our own here. You are not our own.”';
  return '“You know what you did.” (Or what someone wearing your colours did — the town does not distinguish.)';
}
function bBarred(t) { return [25, 50, 100, 200, 200][clamp(townTier(t), 0, 4)]; }
{
  const dc = dialogClick;
  dialogClick = function (e) {
    const tg = e && e.target && e.target.closest && e.target.closest('[data-d]');
    const npc = G.dialog, d = npc && npc.data, a = tg && tg.dataset.d;
    try {
      if (!G.canonWorld && d && a && !npc.camp && !npc.court) {
        if (a === 'bwhy') return dlgText(whyLine(d), [['Back', 'back'], ['Leave', 'leave']]);
        if (a === 'bcamp') { closeDialog(); campRestOut(); return; }
        if (a === 'bhot') { closeDialog(); const t = npcTown(d); if (t) startMob(t, 'hothead', d); return; }
        if (d.role === 'innkeeper' && a === 'rest') { const t = npcTown(d); if (t && innArmed(t, d)) return innNight(npc, t); ext().restN = (ext().restN || 0) + 1; }
        if (d.role === 'innkeeper' && a.startsWith('bin:')) return innChoose(npc, a.slice(4));
        if (d.role === 'innkeeper' && a.startsWith('brec:')) return robRecover(npc, a.slice(5));
        if (d.role === 'merchant' && (a === 'mbuy3') && rungOf(d) >= 1) { const t = npcTown(d); if (t && badTown(t)) return shortSale(npc, t); }
        if (d.role === 'innkeeper' && a === 'rumor' && !rungOf(d)) { const r = dc.apply(this, arguments); try { biasRumor(); } catch (er) {} return r; }
      }
    } catch (er) { if (G.dbg) console.log(er); }
    return dc.apply(this, arguments);
  };
}
function campRestOut() { G.P.hp = G.P.maxHp; G.P.stam = G.P.maxStam; G.P.mana = G.P.maxMana; saveGame(); toast('You sleep under the wall with your boots on. No one counts your teeth out here.'); }
function townsNear(x, z, R) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), L = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const t = townInfo(cx + i, cz + j); if (t) L.push(t); } return L; }
// gossip names the bad towns down the road — the warning that comes before the knife
function biasRumor() {
  const here = nearestTown(G.P.pos.x, G.P.pos.z), near = townsNear(G.P.pos.x, G.P.pos.z, 4).filter((t) => here && t.key !== here.key && Math.hypot(t.x - here.x, t.z - here.z) < 2600 && badTown(t)).sort((x, y) => Math.hypot(x.x - here.x, x.z - here.z) - Math.hypot(y.x - here.x, y.z - here.z))[0];
  if (!near) return;
  const m = RACE_BY_ID[townMaj(near)], g = grievance(m.id, heroRace()), X = ext(); X.bwarn = X.bwarn || {}; X.bwarn[near.key] = 1;
  const nm = settlementName(near, townTier(near));
  const line = g ? 'Going ' + dirText(near.x, near.z).replace(/^to the /, '') + '? The folk in ' + nm + ' are ' + m.n + ' and proud of it. They still talk about ' + g.name + '. Don\'t sleep there with a full purse.' : 'They keep a closed hearth in ' + nm + '. Strangers who sleep there wake up lighter.';
  if (g) bLearn(g, 'hater');
  try { const tx = $('dtx'); tx.textContent = tx.textContent.replace(/”$/, ' ' + line + '”'); } catch (e) {}
}
// ---- §14 bad towns: the guaranteed entry tell, the mob, the short ----
function bState(t) { const X = ext(); X.btown = X.btown || {}; return X.btown[t.key] || (X.btown[t.key] = {}); }
function entryTell(t) {
  const X = ext(); X.bwarn = X.bwarn || {}; X.bwarn[t.key] = 1;
  const c = (G.party || [])[0], m = RACE_BY_ID[townMaj(t)];
  if (c && c.comp) partySay(c, '“They\'re counting our teeth, ' + G.P.ch.name.split(' ')[0] + '. Sleep with your boots on.”');
  else toast('A ' + m.n + ' leaning in a doorway, not quite to you: “Road\'s that way, ' + G.P.ch.race.n.toLowerCase() + '.”');
}
{
  let acc = 0;
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue.apply(this, arguments);
    if (G.canonWorld || !G.P || G.dialog || G.state !== 'explore') return;
    if (G._bMob) { G._bMob.t -= dt; if (G._bMob.t <= 0) { const t = townByKey(G._bMob.key); G._bMob = null; if (t) { toast('Shutters close along the street. Someone has fetched a cudgel.'); return startMob(t, 'street'); } } }
    acc += dt; if (acc < 0.5) return; acc = 0;
    try {
      const P = G.P, t = nearestTown(P.pos.x, P.pos.z), inT = t && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 60;
      if (!inT) { G._bIn = null; return; }
      if (G._bIn === t.key) return; G._bIn = t.key;
      if (!badTown(t)) return;
      const S = bState(t);
      if (!S.told) { S.told = 1; entryTell(t); }
      // the street: night always eligible, day once per rest-cycle; the watch keeps the peace it is paid for
      const night = typeof isNightNow === 'function' && isNightNow(), cyc = ext().restN || 0;
      if (!night && S.dayCyc === cyc) return; if (!night) S.dayCyc = cyc;
      const strong = townTier(t) >= 3, p = night ? (strong ? 0.05 : 0.25) : (strong ? 0.02 : 0.10);
      S.mobN = (S.mobN || 0) + 1;
      if (G._bForceMob || new RNG(WORLD_SEED + '|mob|' + t.key + '|' + S.mobN + '|' + cyc).next() < p) { G._bForceMob = false; G._bMob = { t: 2.5, key: t.key }; }
    } catch (e) {}
  };
}
function mobChar(t, i, lv, tag) {
  const dom = townDom(t) || 'crown', ch = soldierChar(dom, 600 + i, lv, 'mob' + tag + t.key), cz = genCitizen(t.key + ':mob' + tag + i, 'citizen', false), m = RACE_BY_ID[townMaj(t)];
  ch.race = new RNG(WORLD_SEED + '|mobr|' + t.key + i).next() < 0.7 ? m : RACE_BY_ID[cz.raceId]; ch.name = cz.name.split(' ')[0] + ' of ' + settlementName(t, townTier(t)); ch.mob = true;
  ch.kit = genKit(WORLD_SEED + '|mobk|' + t.key + i, ch.race, ch.cls); return ch;
}
function startMob(t, why, d, extra) {
  const P = G.P, lv = Math.max(1, P.ch.level - 1), id = 'mob:' + t.key + ':' + (ext().restN || 0) + ':' + (bState(t).mobN || 0) + why;
  startEncounter({ id, enc: 'mob', mob: why, tkey: t.key, level: lv, x: P.pos.x + 4, z: P.pos.z, nw: 1, fam: G.chapterInfo.fams[0], comp: [0], hotNpc: d && d.id, n: (why === 'house' ? 6 : 4) + (extra || 0) });
}
{
  const bs = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    if (!pack || pack.enc !== 'mob') return bs.apply(this, arguments);
    const t = townByKey(pack.tkey), l = [];
    for (let i = 0; i < (pack.n || 4); i++) l.push({ hero: mobChar(t, i, pack.level, pack.mob), level: pack.level, k: i, elite: false });
    if (pack.mob === 'hothead') l[0].named = 'the hothead';
    return [l];
  };
  const sb = specialBanner;
  specialBanner = function (pack) {
    if (pack && pack.enc === 'mob') return pack.mob === 'house' ? ['The innkeeper\'s brothers', 'The strongbox is upstairs. So are they.'] : ['A mob', 'Ordinary people with ordinary tools, and an old grievance.'];
    return sb.apply(this, arguments);
  };
  const os = onSpecialDefeated;
  onSpecialDefeated = function (pack) {
    if (!pack || pack.enc !== 'mob') return os.apply(this, arguments);
    const t = townByKey(pack.tkey); if (!t) return;
    // self-defence: no crime, no bounty — but bodies in the street halve local standing, once
    const S = bState(t); if (!S.halved) { S.halved = 1; G.townRep = G.townRep || {}; G.townRep[t.key] = Math.floor(localStanding(t) / 2); try { newsAdd('Blood in the street at ' + settlementName(t, townTier(t)) + '. They say the stranger started it. They would.'); } catch (e) {} }
    if (pack.mob === 'house') robVengeanceWon(t, pack);
  };
}
// the short: the price asked is the price; the short is in the delivery
function shortSale(npc, t) {
  const d = npc.data, S = bState(t), c = WP(40, 'potion', 0, 3);
  if (G.gold < c) return dlgText('Coin first, miracles after.', [['Back', 'back']]);
  G.gold -= c;
  S.buys = (S.buys || 0) + 1;
  if (S.noticed || new RNG(WORLD_SEED + '|short|' + t.key + '|' + S.buys).next() >= 0.6) { G.potions += 3; return dlgText('Sold. You now carry ' + G.potions + ' potions.', [['Back', 'back'], ['Leave', 'leave']]); }
  S.shorts = (S.shorts || 0) + 1;
  const party = G.party || []; let p = party.length ? 0.3 : 0; if (party.some((x) => x.comp && x.comp.persona === 'scholar')) p *= 2; const kin = party.find((x) => x.race && x.race.id === d.raceId); if (kin) p *= 2; p = Math.min(0.9, p);
  if (G._bForceNotice !== undefined ? G._bForceNotice : new RNG(WORLD_SEED + '|notice|' + t.key + '|' + S.shorts).next() < p) {
    S.noticed = 1; G.potions += 3; const w = kin || party[0]; bLearn(grievance(d.raceId, heroRace()), 'hater');
    return dlgText('“Two. He sold you two, ' + G.P.ch.name.split(' ')[0] + '. Count them in front of him.” — ' + (w ? w.name.split(' ')[0] : 'someone') + '\n\nThe merchant finds the third one under the counter. “Must have rolled.” He does not try it again.', [['Back', 'back'], ['Leave', 'leave']]);
  }
  G.potions += 2; return dlgText('“One broke on the road in, friend — happens.” You now carry ' + G.potions + ' potions.', [['Back', 'back'], ['Leave', 'leave']]);
}
// ---- §15 the inn robbery ----
function innArmed(t, d) {
  const S = bState(t), X = ext();
  if (!badTown(t) || S.reformed || rungOf(d) < 1 || localStanding(t) >= 16) return false;
  return !!(X.bwarn && X.bwarn[t.key]);
}
function innNight(npc, t) {
  const S = bState(t), cost = bBarred(t), known = S.robbed || S.watched, tell = known ? '“The room at the end of the corridor, as before.” He does not smile this time.' : '“For you? The best room — the one at the end of the corridor.” He is very warm. His brother takes the key off the hook and keeps it.';
  const o = [['Sleep (the room at the corridor\'s end)', 'bin:sleep']];
  (G.party || []).forEach((c, i) => o.push(['Have ' + c.name.split(' ')[0] + ' stand watch', 'bin:watch' + i]));
  o.push(['Pay for the barred room (' + cost + 'g)', 'bin:barred'], ['Sleep at camp outside the walls', 'bin:camp'], ['Back', 'back']);
  return dlgText(tell, o);
}
function innRestDone(msg) { G.P.hp = G.P.maxHp; G.P.mana = G.P.maxMana; G.P.stam = G.P.maxStam; ext().restN = (ext().restN || 0) + 1; saveGame(); return dlgText(msg, [['Leave', 'leave']]); }
function innChoose(npc, how) {
  const t = npcTown(npc.data), S = bState(t);
  if (how === 'camp') { closeDialog(); ext().restN = (ext().restN || 0) + 1; return campRestOut(); }
  if (how === 'barred') { const c = bBarred(t); if (G.gold < c) return dlgText('“That room costs ' + c + '.” He knows you cannot pay it.', [['Back', 'back']]); G.gold -= c; S.sour = 1; return innRestDone('The bar drops into its brackets. Somewhere below, someone swears quietly. You wake rested, and so does your purse.'); }
  if (how.startsWith('watch')) {
    const c = G.party[+how.slice(5)]; S.watched = 1;
    try { const cd = cdata(c); cd.bond = Math.min(10, (cd.bond || 0) + 0.5); cd.watchedCh = G.chapter; cd.noFire = (ext().campN || 0) + 1; c._dawnK = 0.8; } catch (e) {}
    return innRestDone(c.name.split(' ')[0] + ' keeps the corridor all night. Twice you hear the stair creak, and twice it stops. In the morning they look like a night upright — but your purse is where you left it.');
  }
  // sleep: the robbery may come. The heal happens; only the gold goes.
  const g = G.gold, n = S.nights = (S.nights || 0) + 1;
  const roll = G._bForceRob !== undefined ? G._bForceRob : new RNG(WORLD_SEED + '|rob|' + t.key + '|' + n).next() < 0.5;
  if (g < 50 || !roll) return innRestDone('The fire pops. You wake rested. Your purse is where you left it — this time.');
  G.gold = 0; S.robbed = (S.robbed || 0) + 1; S.loss = g; S.thread = { open: true, ch: G.chapter, witness: robWitness(t) };
  const X = ext(); (X.brob = X.brob || []).push({ tkey: t.key, g, ch: G.chapter });
  bLearn(grievance(townMaj(t), heroRace()), 'hater');
  innRestDone('You did sleep. That much they leave you.\n\nThe purse is on the floor, flat as a hand. The window latch is up. Downstairs, the innkeeper\'s face arranges itself into sympathy a half-second too late.');
  return robMenu(npc, t);
}
function robWitness(t) {
  const n = bState(t).robbed || 0;
  for (const c of G.party || []) { let p = 0.35; const ps = c.comp && c.comp.persona; if (ps === 'scholar' || ps === 'feral') p += 0.25; if (new RNG(WORLD_SEED + '|wit|' + t.key + '|' + n + '|' + c.name).next() < p) return c.name; }
  return null;
}
function robMenu(npc, t) {
  const S = bState(t), T = S.thread, dom = townDom(t), o = [];
  if (T.witness) o.push(['Name the brother and the hour (' + T.witness.split(' ')[0] + ' heard the stair)', 'brec:proof']);
  if (dom) o.push(['Report it to the ' + FAC[dom].short + ' envoy', 'brec:fac']);
  o.push(['Go upstairs for the strongbox — the brothers will fight' + (rungOf(npc.data) >= 3 ? ', and the watch will side with the house' : ''), 'brec:fight'], ['Walk away', 'brec:walk']);
  return dlgText('The gold is gone. ' + S.loss + ' of it, if you were counting. The town is going about its morning as if nothing happened, which is how you know everyone knows.', o);
}
function robClose(t, how, back) {
  const S = bState(t), T = S.thread; T.open = false; T.how = how; if (back) G.gold += back;
  if (how !== 'walk') { S.reformed = 1; try { newsAdd('The inn at ' + settlementName(t, townTier(t)) + ' has a new keeper. The old family left in the night.'); } catch (e) {} }
  else try { newsAdd('They are telling the story of a ' + G.P.ch.race.n + ' who slept in ' + settlementName(t, townTier(t)) + ' with a full purse. They tell it as a joke.'); } catch (e) {}
  saveGame();
}
function robRecover(npc, how) {
  const t = npcTown(npc.data), S = bState(t), T = S.thread; if (!T || !T.open) return dlgText('That is done.', [['Leave', 'leave']]);
  if (how === 'proof') { robClose(t, 'proof', S.loss); return dlgText('You name the brother and the hour. The innkeeper looks at ' + T.witness.split(' ')[0] + ', then at you, and goes upstairs. He comes back with the purse, full, and does not count it in front of you.\n\nBy the end of the week a new keeper has the inn. The street respects the proof and resents it in equal measure.', [['Leave', 'leave']]); }
  if (how === 'fac') {
    const dom = townDom(t);
    if (dom && (B_DOM[standing(dom)] || ext().fac === dom)) { const h = Math.floor(S.loss / 2); robClose(t, 'fac', h); addRep(dom, 3, true); return dlgText('The ' + FAC[dom].short + ' envoy sends two soldiers to drink at the inn for an evening. Half your gold comes back the next morning — the strongbox, it turns out, had expenses. ' + h + ' gold.', [['Leave', 'leave']]); }
    return dlgText('The envoy hears you out and shrugs. “The town is the town, traveller.”', [['Back', 'brec:menu'], ['Leave', 'leave']]);
  }
  if (how === 'menu') return robMenu(npc, t);
  if (how === 'fight') { closeDialog(); T.fight = true; const v = rungOf(npc.data) >= 3; startMob(t, 'house', null, v ? 3 : 0); G.encPack.violent = v; return; }
  robClose(t, 'walk', 0); return dlgText('You walk out into the morning with nothing in your purse. Some lessons are paid for once.', [['Leave', 'leave']]);
}
function robVengeanceWon(t, pack) {
  const S = bState(t); if (!S.thread || !S.thread.open) return;
  robClose(t, 'fight', S.loss); toast('The strongbox was never spent, only held. ' + S.loss + ' gold, all of it.');
  if (pack.violent) { const dom = townDom(t); if (dom) { postBounty(dom, 400 + G.P.ch.level * 20); try { newsAdd('The criers say a stranger killed townsfolk in their beds\' defence at ' + settlementName(t, townTier(t)) + '.'); } catch (e) {} } }
}
// ---- §16 companions under bias; dark heroes' contempt; the bias scar ----
{
  const ic = innChoose;
  innChoose = function (npc, how) {
    const r = ic.apply(this, arguments);
    try { const t = npcTown(npc.data); if (how !== 'camp') for (const c of G.party || []) if (c.race && hates(townMaj(t), c.race.id)) { const cd = cdata(c); cd.bRef = (cd.bRef || 0) + 1; partySay(c, c.comp && c.comp.persona === 'proud' ? '…' : '“Stable for me, then. Better company. The gelding doesn\'t stare.”'); break; } } catch (e) {}
    return r;
  };
}
const DH_CONTEMPT = { 1: 'Nothing personal. My grandmother would say otherwise, but she is dead, and {PL} were there.', 2: 'Nothing personal. My grandmother would say otherwise, but she is dead, and {PL} were there.', 3: 'The gods marked your kind at {G}. We only read the mark.', 4: 'I used to hate {PL}. I cannot remember why it mattered.' };
{
  const dl = dhLine;
  dhLine = function (beat, ctx) {
    const s = dl.apply(this, arguments);
    try {
      if (G.canonWorld || beat !== 'amb' || !ctx || !ctx.fid || !G.P) return s;
      const L = dhLiving(ctx.fid, G.P.ch.level), h = L.find((m) => m.race && hates(m.race.id, heroRace())); if (!h) return s;
      const g = grievance(h.race.id, heroRace()); return s + ' ' + fillS(DH_CONTEMPT[dhTier()] || DH_CONTEMPT[1], { PL: G.P.ch.race.pl, G: g ? g.name : 'the granaries' });
    } catch (e) { return s; }
  };
}
const BIAS_SCAR = ['robbed at an inn in {T} when I was young', 'refused at the gate of {T} in the rain', 'mobbed at the market in {T}', 'raised by a parent who kept the granary book in {T}'];
{
  const gc = genCompanion;
  genCompanion = function (worldSeed, id, ch) {
    const d = gc.apply(this, arguments);
    try {
      if (!G.canonWorld && d && d.muster) {
        const t = townByKey(String(id).split(':')[0]); if (!t || !badTownFor(t, d.raceId)) return d;
        const rng = new RNG(worldSeed + '|bscar|' + id); if (rng.next() >= 0.5) return d;
        const g = grievance(townMaj(t), d.raceId), nm = settlementName(t, townTier(t));
        d.muster.origin.bias = { tkey: t.key, line: rng.pick(BIAS_SCAR).replace('{T}', nm), grief: g ? g.key : null };
        d.grudge += ' And I was ' + d.muster.origin.bias.line + (g ? ' — they still blame my people for ' + g.name + '.' : '.');
      }
    } catch (e) {}
    return d;
  };
}
// ---- §10.2 the fire: the peoples feed ----
SUBJECT.peoples = { kind: 'ambient' };
OPEN.peoples = ['{A} still tell it as {G}. {T}', 'Have you heard of {G}? My people have. {T}'];
RESP.peoples = { blunt: 'Old blood. It doesn\'t have to be ours.', warm: 'That must have been hard to grow up with.', wry: 'Every people has a winter it won\'t forgive.', curious: 'And what do the others say happened?', solemn: 'Grievances outlive the people who earned them.', prag: 'Does it change who we trust tomorrow?' };
{
  const pt = pickTopic;
  pickTopic = function (c) {
    const T = pt.apply(this, arguments);
    try {
      if (G.canonWorld || !c.comp || (SUBJECT[T.cls] || {}).kind === 'scar' || T.cls === 'stance' || T.cls === 'mirror' || T.cls === 'race') return T;
      const cr = c.race && c.race.id; if (!cr) return T;
      const here = nearestTown(G.P.pos.x, G.P.pos.z), others = [heroRace()].concat(partyRaces()).concat(here ? [townMaj(here)] : []).filter((x) => x && x !== cr);
      let g = null; for (const o of others) { g = grievance(cr, o) || grievance(o, cr); if (g) break; } if (!g) return T;
      const n = ext().campN || 0, p = (cdata(c).bRef || 0) >= 3 ? 0.6 : here && (g.a === townMaj(here) || g.b === townMaj(here)) ? 0.45 : 0.2;
      if (new RNG(hashStr(c.comp.id + '|peoples|' + n)).next() >= p) return T;
      const side = g.a === cr ? 'hater' : 'other'; bLearn(g, side);
      return { cls: 'peoples', frame: new RNG(hashStr(g.key + n)).int(0, 1), x: Object.assign(T.x || {}, { A: RACE_BY_ID[g.a].pl, G: g.name, T: side === 'hater' ? g.hater : g.other }) };
    } catch (e) {}
    return T;
  };
}
// ---- §10.3 the codex: Peoples, written as history ----
{
  const ch = codexHtml;
  codexHtml = function () {
    const h = ch.apply(this, arguments);
    try {
      if (G.canonWorld) return h; const K = bKnown(), ks = Object.keys(K); if (!ks.length) return h;
      const rows = ks.map((k) => { const [a, b] = k.split('>'), g = grievance(a, b); if (!g) return ''; const A = RACE_BY_ID[a], B = RACE_BY_ID[b], E = K[k];
        return '<p><b>' + esc(g.name.charAt(0).toUpperCase() + g.name.slice(1)) + '</b><br>' + (E.h ? esc(g.hater) + ' <i>The ' + A.pl + ' keep it thus.</i>' : '') + (E.o ? ' ' + esc(g.other) + ' <i>The ' + B.pl + ' keep it otherwise.</i>' : (E.h ? ' <i>What the ' + B.pl + ' say, you have not heard.</i>' : '')) + '</p>'; }).join('');
      return h + '<h3 style="color:var(--gold)">Peoples</h3><div class="hint">' + rows + '</div>';
    } catch (e) { return h; }
  };
}
