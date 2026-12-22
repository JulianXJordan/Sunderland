// Addendum 1: world temperament record + seed identity + C5 curve
const { X, G, run, assert } = require('./harness.js');
X.boot(); G.canonWorld = false;
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
const R = X.RACES, C = X.CLASSES;
// (1) the same seed and hero reproduce the identical record; a save/load keeps it
const a = JSON.stringify(X.rollWorld('seed-A', R[0], C[0])), b = JSON.stringify(X.rollWorld('seed-A', R[0], C[0]));
chk(a === b, 'rollWorld deterministic');
X.startNewGame({ name: 'W', raceI: 3, clsI: 4, seed: 'world-1' }); run(0.5);
const w1 = JSON.stringify(G.wtr); X.saveGame(); X.loadGame(); run(0.3);
chk(JSON.stringify(G.wtr) === w1 && G.wtr, 'record survives save/load identically');
// rules of the roll, over 300 seeds
let bad = 0, laws3 = 0, protectHit = 0, spiMax = 0, nT = [0, 0, 0];
for (let i = 0; i < 300; i++) {
  const race = R[i % R.length], cls = C[i % C.length], W = X.rollWorld('s' + i, race, cls);
  const groups = W.laws.map((id) => X.LAWS.find((l) => l.id === id).g);
  if (new Set(groups).size !== groups.length || W.laws.length < 2 || W.laws.length > 3) bad++;
  if (W.laws.length === 3) laws3++;
  if (W.dom === W.dead) bad++;
  for (const e of [race.el[0], race.el[1], cls.el]) if (W.attune[e] && W.attune[e].d < 0) protectHit++;
  const up = Object.values(W.attune).filter((x) => x.d > 0).length; if (up < 2 || up > 5) bad++;
  if (W.temper.length > 2) bad++; nT[W.temper.length]++;
  const nd = Object.keys(W.drift).length; if (nd < 6 || nd > 10) bad++;
  if (W.remap.length > 4) bad++;
  spiMax = Math.max(spiMax, W.spi);
}
console.log('3-law seeds', laws3, '/300; temper counts', nT.join('/'), '; max SPI', spiMax);
chk(bad === 0, 'roll constraints hold over 300 seeds (bad ' + bad + ')');
chk(protectHit === 0, 'the hero\'s own elements are never weakened');
// (2) worked attunement: race el1 Dominant, el2 neutral, class Dead -> 62.2% / 24.9% / 12.9% before the exotic swap
const race = { el: ['fire', 'tide'] }, cls = { el: 'void' };
G.wtr = Object.assign({}, G.wtr, { dom: 'fire', dead: 'void' });
const cnt = { fire: 0, tide: 0, void: 0 }; for (let i = 0; i < 100000; i++) cnt[X.seedElPick(i / 100000, race, cls)]++;
console.log('attuned shares', Object.entries(cnt).map(([k, v]) => k + ' ' + (v / 1000).toFixed(1) + '%').join(', '));
chk(Math.abs(cnt.fire / 1000 - 62.2) < 0.2 && Math.abs(cnt.void / 1000 - 12.9) < 0.2, 'B.6 worked shares reproduce');
// (3) envelope: modelled SPI never above +26%, boss trim only above +10%, capped at +8%
chk(spiMax <= 0.26, 'SPI inside +26%');
chk(X.spiBossHp({ spi: 0.09 }) === 1 && Math.abs(X.spiBossHp({ spi: 0.259 }) - 1.08) < 1e-9, 'SPI boss trim only above +10%, cap +8%');
// global stacking cap on the element layer
G.wtr.attune = { fire: { d: 0.18, p: 0.2 }, frost: { d: -0.15, p: -0.1 } }; G.wtr.omen = 'ashfall';
chk(X.worldElDmg('fire', false) <= 1.35 && X.worldElDmg('frost', false) >= 0.75, 'section A layers capped +35% / −25%');
// hard control never stretched more than +10%
G.wtr.drift = { frozen: 0.10 }; G.wtr.temper = ['deepfreeze'];
chk(X.worldDur('frozen', {}, null) <= 1.1 + 1e-9, 'hard control capped at +10%');
// per-world reaction copy: canon REACT untouched
const xi = X.REACT.findIndex((r) => !Array.isArray(r[0]) && r[1].includes('storm') && !r[1].includes('frost')), yi = X.REACT.findIndex((r) => !Array.isArray(r[0]) && r[1].includes('frost') && !r[1].includes('storm'));
G.wtr.remap = [[xi, 'storm', yi, 'frost']]; delete G.wtr._react; const T = X.worldReact();
chk(T !== X.REACT && X.REACT[xi][1].includes('storm') && T[xi][1].includes('frost') && T[yi][1].includes('storm'), 'remap swaps in a per-world copy; canon REACT never mutated');
// Shared Pain is the reaction cooldown's named exception
G.wtr.laws = ['shared']; chk(X.reactCd() === 0.75, 'Shared Pain 0.75 s'); G.wtr.laws = []; chk(X.reactCd() === 0.9, 'canon 0.9 s otherwise');
// C5: chapter 28 pressure at a quarter of the curve
const c = X.calamityMul(28); chk(Math.abs(c.hp - 2.215) < 0.01 && Math.abs(c.dmg - 1.4725) < 0.01, 'C5 at 25%: ×' + c.hp.toFixed(2) + ' hp, ×' + c.dmg.toFixed(2) + ' dmg');
// the "This World" page renders
chk(/This World/.test(X.worldHtml()) && /Omen/.test(X.worldHtml()), 'This World page renders');
// an old save (no record) keeps canon rules
X.startNewGame({ name: 'O', raceI: 1, clsI: 1, seed: 'old', restore: Object.assign(JSON.parse(X.localStorage.getItem(X.SAVE_KEY)), { ext: {} }) }); run(0.3);
chk(G.wtr === null, 'pre-v69 world keeps canon rules');
console.log('TEST66', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
