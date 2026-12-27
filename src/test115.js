// Walker Returns rulings: companion supply, withdraw from a delve, Cut body preload (Dec 27)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
G.canonWorld = false; X.startNewGame({ name: 'S', raceI: 5, clsI: 9, seed: 'walker1' }); run(2); G.graceT = 9999; G.cutsOff = true;
chk(!!G.chron && G.chron.races.length === 7, 'a new world has its Cut of seven races');
// 1. supply: strip the party, make every town companion Bound, and check the next tick frees one per town
G.party.length = 0;
const towns = [...X.TOWNS.values()].filter((b) => X.supplyCandidates(b).length);
chk(towns.length >= 1, 'towns with companions are in reach (' + towns.length + ')');
for (const b of towns) for (const d of X.supplyCandidates(b)) d.muster.avail = 'bound';
const made = X.ensureFreeCompanion();
chk(made === towns.length && towns.every((b) => X.supplyCandidates(b).some((d) => d.muster.avail === 'free')), 'every town in reach offers a Free companion when the party is empty (' + made + ')');
const d0 = towns[0] && X.supplyCandidates(towns[0]).find((d) => d.muster.avail === 'free');
const nb = [...towns[0].npcs].find((n) => n.data === d0);
if (nb) { G.P.pos.set(nb.x + 1, 0, nb.z + 1); X.openDialog(nb); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'recruit' } }) } }); }
chk(G.party.length === 1, 'and that companion joins with no gate (party ' + G.party.length + ')');
try { X.closeDialog(); } catch (e) {}
G.party.push(G.party[0]); const before = X.ensureFreeCompanion(); G.party.pop();
chk(before === 0, 'with two in the party nothing is changed');
// 2. withdraw: enter a dungeon, clear a chamber, withdraw
const site = (G.sites || []).find((s) => s.kind === 'dungeon') || null;
let pack = null;
for (const p of G.packs.values()) if (p.kind === 'dungeon') { pack = p; break; }
if (!pack) { const p0 = [...G.packs.values()].find((q) => !q.boss); pack = Object.assign({}, p0, { id: 'dg:test', kind: 'dungeon', rooms: 4, dg: { key: 'test', name: 'the Test Vault' } }); }
const sp = G.P.pos.clone ? G.P.pos.clone() : { x: G.P.pos.x, z: G.P.pos.z };
G.P.pos.set(pack.x + 6, 0, pack.z); X.startEncounter(pack); run(1.5);
chk(G.state === 'combat' && X.inDelve() && X.canWithdraw(), 'inside a delve the hero may withdraw at any time');
G.dgRoom = 2;
chk(X.delveWithdraw() === true, 'the withdrawal starts'); run(1.2);
chk(G.state === 'explore' && !G.inArena && G.dgRoom === 0, 'the hero is back outside and the delve restarts from the first chamber');
chk(!G.dgDone || !G.dgDone.has || !G.dgDone.has(pack.id), 'and the delve is not counted as cleared');
// outside a delve it is not offered
const p1 = [...G.packs.values()].find((q) => !q.boss && q.kind !== 'dungeon'); G.P.pos.set(p1.x + 6, 0, p1.z); X.startEncounter(p1); run(1.5);
chk(G.state === 'combat' && !X.canWithdraw(), 'an ordinary fight offers no withdrawal');
console.log('TEST115', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
