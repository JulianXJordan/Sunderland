const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0, n = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const warn = console.warn; let warned = 0; console.warn = (...a) => { warned++; warn(...a); };
for (const id in X.UQ) { const u = X.UQ[id]; const fam = X.uqFam(id, { id: u.herald ? 'boss' : 'f0', el: 'void', col: '#6a4a3a', acc: '#ff8a30', seed: 17 }); if (u.herald) { fam.uq = id; fam._styled = true; }
  try { const m = X.buildMonster(fam, 1, new X.RNG(3)); ok(m && m.g && m.parts, id); for (const k of ['melee', 'slam', 'shoot', 'charge', 'leap']) { m.akind = k; m.atk = 0.6; for (let i = 0; i < 8; i++) X.animateModel(m, i / 30, 1, 1 / 30); m.atk = 0; m.fol = 0.5; for (let i = 0; i < 8; i++) X.animateModel(m, i / 30, 0, 1 / 30); m.fol = 0; } n++; } catch (e) { fails++; console.log('FAIL', id, e.message); } }
ok(!warned, 'fell back ' + warned);
// a world's families include one unique
X.startNewGame({ name: 'U', raceI: 0, clsI: 0, seed: 'uq1' }); run(0.3);
const fams = (G.chapterInfo && G.chapterInfo.fams) || G.fams || []; console.log('fams', fams.map((f) => f.name + (f.uq ? '*' : '')).join(', '));
console.log('uniques ' + n); console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
