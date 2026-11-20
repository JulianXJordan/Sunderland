const { X, G } = require('./harness.js');
X.boot();
let fails = 0;
for (const lv of [1, 18, 50, 60]) for (const ci of [0, 5, 12, 20, 33]) {
  X.startNewGame({ name: 'T', raceI: ci % 17, clsI: ci, seed: 'au' });
  G.P.ch.level = lv;
  const o = X.heroOpts(G.P.ch), m = X.buildHumanoid(o);
  const want = lv >= 18;
  if (!!m.aura !== want) { fails++; console.log('aura mismatch lv', lv); }
  for (let t = 0; t < 120; t++) X.animateModel(m, t * 0.05, 1, 0.05);
  X.updateHud && X.updateHud();
  if (m.aura) { const U = m.aura.userData; if (lv >= 50 && (!U.halo || U.motes.length !== 6)) { fails++; console.log('tier3 parts'); } }
}
console.log('fails', fails);
process.exit(fails ? 1 : 0);
