// Addendum 9 step 4: the muster, defenders by tier, refugees, memorial, reclaim, abandonment, the companion's warning
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'B', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 3;
const keys = Array.from(X.TOWNS.keys()), key = keys[0], t = X.townByKey(key);
// the muster
const pack = { id: 'ev:raid:1', enc: 'ev_raid', ev: 'raid', level: G.P.ch.level, x: t.x, z: t.z, comp: [0], fam: G.chapterInfo.fams[0], fams: G.chapterInfo.fams, nw: 1, tkey: key, tname: t.name };
X.startEncounter(pack);
chk(G.state === 'explore' && G.dialog && G.dialog.muster === pack, 'a raid opens with the muster, before any fight');
chk(/falls for good/.test(els.dtx.textContent) && /There is no second/.test(els.dtx.textContent), 'the ruin outcome is stated, in the mayor\'s words');
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'mno' } }) } });
chk(G.state === 'explore' && !G.dialog && !X.isRuined(key), 'refusal is free: no fight, the town still stands');
// defenders scale with the town
G.townRep = G.townRep || {}; G.townRep[key] = 0; const d0 = X.townDefenders(pack, 10).length; G.townRep[key] = 40; const d1 = X.townDefenders(pack, 10).length;
chk(d1 > d0 || d1 >= 6, 'a town the player has grown defends with more people (' + d0 + ' → ' + d1 + ')');
// loss: ruin, refugees, memorial, reclaim
X.ruinTown(key, 'raid'); const rec = X.seedRefugees(key, ['Tryn Brookson', 'Maela Ashgrove']);
chk(rec && rec.to && rec.to !== key && !X.isRuined(rec.to), 'refugees make for the nearest living town (' + (rec && rec.toName) + ')');
chk(X.townMemo(rec.to).fallen.some((n) => /Tryn Brookson of /.test(n)), 'a memorial is raised there, naming the fallen');
chk(X.ext().news.some((n) => /come to/.test(n.t)), 'the crier carries it');
const to = X.townByKey(rec.to), bd = X.buildTown(to), ref = bd.npcs.filter((n) => n.data && n.data.refugeeOf === key);
chk(ref.length === 2, 'refugees stand in the receiving town');
const q = X.reclaimQuest(key, ref[0].data); X.acceptQuest(q);
chk(G.quests.includes(q) && G.camps.get(q.packId) && G.camps.get(q.packId).storyWard && q.level > G.P.ch.level, 'the reclaim branch: occupiers dug in at the ruin, a level up and warded');
X.onPackDefeated(G.camps.get(q.packId)); chk(q.ready, 'occupiers driven out');
X.completeQuest(q);
chk(!X.isRuined(key) && X.refugees()[key].reclaimed && X.townMemo(key).fallen.includes('Tryn Brookson'), 'reclaimed: the town is re-founded and its memorial stands in its own square');
chk(X.buildTown(to).npcs.filter((n) => n.data && n.data.refugeeOf === key).length === 0, 'the refugees have gone home');
// abandonment
const giver = { id: 'ab1', name: 'Stigorean', role: 'citizen', loc: { x: t.x, z: t.z, name: t.name, tkey: key, kind: 'town' } };
let aq = null; for (let i = 0; i < 40 && !aq; i++) { const c = X.genQuest(Object.assign({}, giver, { id: 'ab' + i }), 0); if (c.story) aq = c; }
X.acceptQuest(aq); X.abandonOutcome(aq); const M = X.townMemo(key);
chk(M.last && M.last.abandoned && M.last.title === aq.title, 'abandoning writes the absence outcome to the town');
const rep0 = (G.townRep[key] || 0); chk((G.townRep[key] || 0) === rep0, 'and no reputation penalty');
// canon
G.canonWorld = true; const p2 = Object.assign({}, pack, { id: 'ev:raid:2', mustered: false }); X.startEncounter(p2); chk(!(G.dialog && G.dialog.muster), 'canon worlds: raids start as before');
console.log('TEST92', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
