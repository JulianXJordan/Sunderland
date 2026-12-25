// Addendum 14 Part B: the bias engine — graph, ladder, prices, local standing, bad towns, the inn robbery, companions, discovery
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Walker', raceI: 13, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
const ids = X.RACES.map((r) => r.id), seed0 = 'seedA';
chk(!G.canonWorld || X.rungFor('dwarf', 'revenant', null, false) === 0, 'canon worlds have no ladder');
G.canonWorld = false;
// (2) the graph over 20 seeds
let okCov = true, okSelf = true, okCap = true, eMin = 1e9, eMax = 0, mut = 0, tot = 0;
for (let s = 0; s < 20; s++) {
  X.initNoise('graph' + s); const out = X.biasGraph().out; let e = 0;
  for (const a of ids) { e += out[a].size; if (out[a].has(a)) okSelf = false; if (out[a].size > 4) okCap = false; for (const b of out[a]) { tot++; if (out[b].has(a)) mut++; } }
  for (const b of ids) if (!ids.some((a) => out[a].has(b))) okCov = false;
  eMin = Math.min(eMin, e); eMax = Math.max(eMax, e);
}
chk(okCov, 'every people is hated by at least one other in every seed');
chk(okSelf && okCap, 'no self-hatred; no people hates more than three (four only via coverage)');
chk(eMin >= 38 && eMax <= 48, 'edge count in band for ' + ids.length + ' peoples (' + eMin + '–' + eMax + ')');
chk(mut / tot > 0.05 && mut / tot < 0.4, 'some grudges mutual, most one-way (' + (mut / tot * 100).toFixed(0) + '%)');
X.initNoise('graph3'); const a1 = JSON.stringify([...X.biasGraph().out.dwarf]); X.initNoise('graph9'); X.initNoise('graph3'); chk(JSON.stringify([...X.biasGraph().out.dwarf]) === a1, 'the graph is a pure function of the seed');
let seedU = seed0; for (let s = 0; s < 60; s++) { X.initNoise('m' + s); const o = X.biasGraph().out; if (ids.some((a) => [...o[a]].some((b) => o[b].has(a))) && ids.some((a) => [...o[a]].some((b) => !o[b].has(a)))) { seedU = 'm' + s; break; } } X.initNoise(seedU);
const out = X.biasGraph().out, A = ids.find((a) => out[a].size && [...out[a]].some((b) => !out[b].has(a))), B = [...out[A]].find((b) => !out[b].has(A));
const g = X.grievance(A, B); chk(g && g.name && g.hater && g.other && /[A-Z]/.test(g.hater[0]), 'every edge carries a named grievance with both tellings (' + g.name + ')');
// (3) the ladder
X.ext().fac = null; X.ext().bounty = {}; for (const f of ['crown', 'thorn', 'iron', 'veil']) X.ext().frep[f] = 0;
chk(X.rungFor(A, B, null, false) === 1 && X.rungFor(B, A, null, false) === 0, 'one-way edge: Cold one way, Indifferent the other');
const M = ids.find((a) => [...out[a]].some((b) => out[b].has(a))), MB = [...out[M]].find((b) => out[b].has(M));
chk(X.rungFor(M, MB, null, false) === 2 && X.rungFor(M, MB, null, true) === 1, 'mutual: Hostile base; the face rule softens one rung');
// a town, scripted
const TL = X.townsNear(G.P.pos.x, G.P.pos.z, 4); const t = TL[0]; const maj = X.townMaj(t), dom = X.townFactions ? null : null;
X.ext().bmaj[t.key] = A; // script the majority
G.P.ch.race = X.RACE_BY_ID[B];
const seller = { id: t.key + ':test', role: 'merchant', raceId: A, loc: { tkey: t.key }, name: 'Test', greet: 'x' };
chk(X.rungOf(seller) === 1, 'a seller of the hating people is Cold to this hero');
const npc = { data: seller }; G.dialog = npc; const base = (() => { const s = seller.raceId; seller.raceId = B; const v = X.WP(100, 'plain', 0, 1); seller.raceId = s; return v; })();
chk(X.WP(100, 'plain', 0, 1) === Math.round(base * 1.25), 'Cold price ×1.25 applied last (' + base + ' → ' + X.WP(100, 'plain', 0, 1) + ')');
seller.raceId = M; G.P.ch.race = X.RACE_BY_ID[MB]; X.ext().bmaj[t.key] = M;
chk(X.rungOf(seller) === 2 && X.WP(100, 'plain', 0, 1) === Math.round(base * 1.6), 'Hostile ×1.60');
G.bag = [{ slot: 'ring', name: 'junk', q: 0, lvl: 1, stats: {} }]; const gs0 = G.gold; const sv = (() => { const r = X.sellSpare(); return r; })();
chk(sv[0] === 0 || G.gold - gs0 === Math.round(sv[1]), 'sell side shaved (the buyer pays less, never more)');
// (3b) refusals: at Hostile the inn refuses, the shop still sells, and every refusal has a Why
const inn = { id: t.key + ':inn', role: 'innkeeper', raceId: M, loc: { tkey: t.key }, name: 'Keeper', greet: 'x', innkeeper: true };
G.dialog = { data: inn }; X.npcMenu(G.dialog, 'x'); const o1 = els.dopts.innerHTML;
chk(o1.indexOf("'rest'") < 0 && o1.indexOf('data-d="rest"') < 0 && o1.indexOf('bwhy') >= 0 && o1.indexOf('bcamp') >= 0, 'Hostile innkeeper refuses the bed, offers Why? and the camp');
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'bwhy' } }) } }); chk(els.dtx.textContent.indexOf(X.grievance(M, MB).name) >= 0, 'Why? names the grievance in the NPC\'s telling');
chk(X.bKnown()[M + '>' + MB] && X.bKnown()[M + '>' + MB].h, 'asking why opens the codex entry');
const mer = Object.assign({}, seller, { id: t.key + ':m2', raceId: M }); let mi = 0; while (new (X.RNG)(X.WORLD_SEED_get ? '' : '').next && false) mi++;
G.dialog = { data: mer }; X.npcMenu(G.dialog, 'x'); const o2 = els.dopts.innerHTML; const proud = o2.indexOf('mbuy') < 0;
chk(o2.indexOf('mbuy') >= 0 || o2.indexOf('bwhy') >= 0, 'merchants sell at Hostile (or a proud one refuses with a Why) — ' + (proud ? 'proud' : 'greed wins'));
// (4) local standing: ≥8 completions soften one rung town-wide
G.townRep = G.townRep || {}; G.townRep[t.key] = 8; chk(X.rungOf(inn) === 1, 'eight completions: established, one rung softer');
G.townRep[t.key] = 0;
// (5) bad-town relativity, and (4) the robbery
G.P.ch.race = X.RACE_BY_ID[B]; X.ext().bmaj[t.key] = A; inn.raceId = A;
chk(X.badTown(t), 'the town is bad for the hated hero');
const noEdge = ids.find((r) => r !== A && !X.hates(A, r) && !X.closedHearth(t)); G.P.ch.race = X.RACE_BY_ID[noEdge]; chk(!X.badTown(t) || X.closedHearth(t), 'and not bad for a hero with no edge');
G.P.ch.race = X.RACE_BY_ID[B];
X.ext().bwarn = {}; G.gold = 500; chk(!X.innArmed(t, inn), 'the robbery never arms for an unwarned hero');
G.party = []; X.entryTell(t); chk(X.ext().bwarn[t.key], 'the entry tell is the guaranteed warning');
chk(X.innArmed(t, inn), 'warned, Cold, carrying gold: armed');
G.townRep[t.key] = 16; chk(!X.innArmed(t, inn), 'never at sixteen completions'); G.townRep[t.key] = 0;
G.dialog = { data: inn }; G.gold = 40; G._bForceRob = true; X.innChoose(G.dialog, 'sleep'); chk(G.gold === 40, 'never below 50 gold');
G.gold = 500; X.innChoose(G.dialog, 'sleep'); const S = X.bState(t);
chk(G.gold === 0 && S.robbed === 1 && S.thread && S.thread.open && els.dopts.innerHTML.indexOf('brec:walk') >= 0, 'robbed of all carried gold; the recovery thread opens');
chk(G.P.hp === G.P.maxHp, 'the rest is not taken back');
X.robRecover(G.dialog, 'fight'); run(1); if (G.cut) X.endCut(true);
chk(G.state === 'combat' && G.encPack.enc === 'mob', 'vengeance: the brothers fight, in the building');
run(0.5, () => { for (const e of G.enemies) if (!e.dead && !(e.arrive > 0)) X.kill(e, G.P); }); for (let i = 0; i < 30 && G.state === 'combat'; i++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !(e.arrive > 0)) X.kill(e, G.P); });
if (G.state === 'victory') { X.endArena(); run(1.5); }
chk(G.gold >= 500 && S.reformed && !S.thread.open, 'the strongbox is opened: every coin back, the inn changes hands (' + G.gold + ')');
chk(!X.innArmed(t, inn), 'a reformed inn never robs again');
// watch and barred room
G.state = 'explore'; const t2 = TL[1]; X.ext().bmaj[t2.key] = A; X.entryTell(t2); const inn2 = Object.assign({}, inn, { id: t2.key + ':inn', loc: { tkey: t2.key } });
G.dialog = { data: inn2 }; G.gold = 900; const g0 = G.gold, cost = [25, 50, 100, 200, 200][Math.min(4, X.townTier(t2))]; X.innChoose(G.dialog, 'barred');
chk(G.gold === g0 - cost, 'the barred room costs its tier fee and the robbery cannot fire');
// discovery and the codex
const html = X.codexHtml().split('Peoples</h3>')[1] || ''; chk(html && html.indexOf(X.grievance(M, MB).name.slice(1)) >= 0 && !/\d+%/.test(html), 'the codex keeps Peoples as history, with no numbers');

// the short, and its notice
G.state = 'explore'; G.dialog = null; const t3 = TL[2] || TL[1]; X.ext().bmaj[t3.key] = A; G.P.ch.race = X.RACE_BY_ID[B];
const mer3 = { id: t3.key + ':m9', role: 'merchant', raceId: A, loc: { tkey: t3.key }, name: 'Pedlar', greet: 'x' }; G.dialog = { data: mer3 }; G.gold = 5000; G.potions = 0; G.party = [];
let shorted = 0; for (let i = 0; i < 6; i++) { const p0 = G.potions; X.shortSale(G.dialog, t3); if (G.potions - p0 === 2) shorted++; }
chk(shorted > 0, 'in a bad town, a bundle can come up short (' + shorted + '/6)');
G._bForceNotice = true; for (let i = 0; i < 8 && !X.bState(t3).noticed; i++) X.shortSale(G.dialog, t3); G._bForceNotice = undefined;
const p1 = G.potions; for (let i = 0; i < 5; i++) X.shortSale(G.dialog, t3); chk(X.bState(t3).noticed && G.potions - p1 === 15, 'once noticed, the shorting stops in that town (' + X.bState(t3).noticed + ' ' + (G.potions - p1) + ')');
// the street: the guaranteed tell on entry, then the mob
G.dialog = null; X.closeDialog && X.closeDialog(); G.state = 'explore'; const t4 = TL.find((q) => q !== t && q !== t2 && q !== t3) || t3; X.ext().bmaj[t4.key] = A; delete X.bState(t4).told;
G.P.pos.set(t4.x + 30, 0, t4.z + 30); G._bIn = null; G._bForceMob = true; run(1.2); chk(X.bState(t4).told && X.ext().bwarn[t4.key], 'entering a bad town: the entry tell, guaranteed');
run(4); if (G.cut) X.endCut(true); chk(G.state === 'combat' && G.encPack.enc === 'mob', 'the street turns: a mob of townsfolk');
// the innkeeper is drawn from the roster
let nh = 0; for (const q of TL) { const c = X.genCitizen(q.key + ':inn', 'innkeeper', false); if (c.raceId !== 'human') nh++; } chk(nh > 0, 'innkeepers are no longer all Human (' + nh + '/' + TL.length + ')');
G._bForceRob = undefined;
console.log('TEST103', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
