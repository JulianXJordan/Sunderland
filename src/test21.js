const { X, G, run } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'fac' });
run(2);
let env = 0, fails = 0;
for (const [k, b] of X.TOWNS) for (const n of b.npcs) if (n.data.fid) { env++; try { X.openDialog(n); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'fabout' } }) } }); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'back' } }) } }); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'qoffer' } }) } }); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'qaccept' } }) } }); X.closeDialog(); } catch (e) { fails++; console.log(e.stack.split('\n').slice(0, 3).join('|')); } }
console.log('envoys', env, 'quests', G.quests.map((q) => q.title).join('; '), 'fails', fails);
let sp = {}; for (const [k, p] of G.packs) sp[p.enc || 'normal'] = (sp[p.enc || 'normal'] || 0) + 1;
G.P.ch.level = 10; for (const [k, p] of Array.from(G.packs)) X.removePack(p);
for (let i = 0; i < 12; i++) { G.P.pos.set(300 + i * 260, 0, 200); run(1.5, () => { G.graceT = 5; }); for (const [k, p] of G.packs) sp[p.enc || 'normal'] = (sp[p.enc || 'normal'] || 0) + 1; }
console.log(JSON.stringify(sp));
process.exit(fails || !env ? 1 : 0);
