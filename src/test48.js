const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'I', raceI: 0, clsI: X.CLASSES.findIndex((c) => c.n === 'Ranger'), seed: 'int' }); run(1);
const t = X.townInfo(0, 0); G.P.pos.set(t.x + 120, 0, t.z + 120); run(1);
G.mouse.l = true; run(1); G.mouse.l = false; run(0.2);
ok(G.proj.length === 0, 'no projectiles out of battle');
G.P.cds = [0, 0, 0, 0, 0]; X.useSkill(0); run(0.3); ok(G.proj.length === 0, 'no skills out of battle');
const n = X.TOWNS.get(t.key) ? null : null; G.P.pos.set(t.x + 2, 0, t.z + 2); run(1);
const npc = [...X.TOWNS.get(t.key).npcs][0]; G.P.pos.set(npc.x + 1, 0, npc.z); run(0.2);
G.mouse.l = true; run(0.1); ok(G.dialog, 'attack button talks to the nearby person'); G.mouse.l = false; X.closeDialog(); run(0.2);
// and in battle it still attacks
const fam = G.chapterInfo.fams[0]; G.P.pos.set(t.x + 150, 0, t.z); G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'i1', x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam, level: 3, nw: 1, fams: [fam, fam, fam] }); run(2);
G.P.atkCd = 0; G.P.stam = 50; G.mouse.l = true; run(0.2); G.mouse.l = false; ok(G.proj.length > 0, 'shoots in battle');
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
