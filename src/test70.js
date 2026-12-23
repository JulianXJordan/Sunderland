// Addendum 4 §5: Herald's Study
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'S', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
const sk = (el, shape) => ({ el, shape, power: 1, mods: [] });
const fake = () => ({ name: 'the Herald', hp: 100, maxHp: 100 });
const S = X.studyRec();
for (let i = 0; i < 23; i++) X.studyRec().n++, S.el.fire = (S.el.fire || 0) + 1, S.fam.bolt = (S.fam.bolt || 0) + 1;
let e = fake(); X.studyEval(e, 0); chk(!e._study || !e._study.el, 'under 24 casts: no Study');
S.n++; S.el.fire++; S.fam.bolt++; e = fake(); X.studyEval(e, 0);
chk(e._study.el === 'fire' && e._study.fam === 'bolt', 'at 24 casts with a dominant element and family, the Herald learns both');
chk(Math.abs(X.studyMul(e, sk('fire', 'nova')) - 0.88) < 1e-9, 'learned element: −12%');
chk(Math.abs(X.studyMul(e, sk('frost', 'bolt')) - 0.90) < 1e-9, 'learned family: −10%');
chk(Math.abs(X.studyMul(e, sk('fire', 'bolt')) - 0.80) < 1e-9, 'both: capped at −20%');
chk(X.studyMul(e, sk('frost', 'nova')) === 1, 'other skills untouched');
// balanced play: no Study
X.ext().study = { ch: G.chapter, el: { fire: 9, frost: 9, storm: 9 }, fam: { bolt: 9, nova: 9, wall: 9 }, n: 27 };
e = fake(); X.studyEval(e, 0); chk(!e._study.el && !e._study.fam, 'a varied book teaches the Herald nothing');
// 33%: no new learning, only replacement when overtaken by 10 points
X.ext().study = { ch: G.chapter, el: { fire: 30, frost: 10 }, fam: { bolt: 5, nova: 5, wall: 5, orb: 5, chain: 5, zone: 5, strike: 5, slam: 5 }, n: 40 };
e = fake(); X.studyEval(e, 2); chk(!e._study.el, 'at 33% the Herald cannot learn from scratch');
// decay through diversification, floors 5% / 4%
const ch0 = G.chapter; G.chapter = 6;
X.ext().study = { ch: G.chapter, el: { fire: 30 }, fam: { bolt: 30 }, n: 30 }; // effective index ≥10 only in a Chronicle; canon chapter 6 → force via a boss with study
const boss = { name: 'H', hp: 100, maxHp: 100, dead: false, _studyStage: 0 }; X.studyEval(boss, 0);
boss._study.win = Array(20).fill(['frost', 'nova']);
for (let t = 0; t < 12; t++) X.studyDecay(boss, 10);
chk(Math.abs(boss._study.elR - 0.05) < 1e-9 && Math.abs(boss._study.famR - 0.04) < 1e-9, 'diversified play decays Study to its floor (' + boss._study.elR.toFixed(2) + '/' + boss._study.famR.toFixed(2) + ')');
G.chapter = ch0;
// counting: hero damaging casts only
X.ext().study = null; const n0 = X.studyRec().n;
X.castSkill(G.P, sk('fire', 'heal'), null, null); chk(X.studyRec().n === n0, 'a healing cast is not counted');
X.castSkill(G.P, sk('fire', 'bolt'), null, null); chk(X.studyRec().n === n0 + 1, 'a damaging hero cast is counted');
// resets with the calamity
G.chapter += 1; chk(X.studyRec().n === 0, 'the record resets with the calamity');
chk(X.calIndex() === G.chapter, 'canon worlds: index = chapter');
console.log('TEST70', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
