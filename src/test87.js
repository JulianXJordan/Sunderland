// Addendum 8: the Living Economy
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Y', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const P = G.P, strip = () => { G.bag = []; P.ch.weapon = null; P.ch.gear = {}; };
chk(Math.round(X.expectedWealth(10)) === 200 && Math.round(X.expectedWealth(60)) === 2100, 'expected wealth anchors: Lv 10 → 200, Lv 60 → 2,100');
chk(Math.abs(X.wiMult(1, 30, 10) - 1) < 1e-9 && Math.abs(X.wiMult(3, 30, 10) - 2) < 1e-9 && X.wiMult(50, 30, 10) === 3.5 && X.wiMult(0.1, 30, 10) === 0.8, 'the curve: WI 1 → ×1.00, 3 → ×2.00, capped at 3.50, floored at 0.80');
chk(Math.abs(X.wiMult(1.18, 30, 10) - 1.11) < 0.02, 'shallow near 1.0: 18% richer → ×1.11 (' + X.wiMult(1.18, 30, 10).toFixed(3) + ')');
chk(X.wiMult(50, 5, 10) === 1.10 && X.wiMult(0.1, 30, 2) === 0.85, 'the early-game clamp [0.85, 1.10] below Lv 8 or in chapters 1–3');
// §8 worked examples, to the gold
const visit = () => { G.dialog = { t: Math.random() }; X.ext().pew = 0; };
strip(); P.ch.level = 5; G.chapter = 1; G.gold = 0; visit(); chk(X.WP(70, 'potion', 0, 5) === 55, 'the broke Lv 5: the kingdom bundle 70 → 55 (' + X.WP(70, 'potion', 0, 5) + ')');
strip(); P.ch.level = 28; G.chapter = 6; G.gold = 169078; visit(); const sera = X.WP(70, 'potion', 0, 5), rev = X.WP(14, 'potion', 0, 2);
chk(sera === 845 && Math.abs(rev - 338) <= 1, 'Sera at 169,078: bundle 845, revive ≈ 338 (' + sera + ', ' + rev + ')');
strip(); P.ch.level = 60; G.chapter = 9; G.gold = 3.9e6; visit(); chk(X.WP(70, 'potion', 0, 5) === 19500 && X.WP(14, 'potion', 0, 10) === 39000, 'Walker at 3.9M: bundle 19,500, a full belt 39,000');
// gear gradient at the cap
const wm = (q) => X.WP(1000, 'gear', q) / 1000; chk(Math.abs(wm(0) - 1.875) < 0.002 && Math.abs(wm(5) - 3.5) < 0.002 && Math.abs(wm(7) - 4.15) < 0.002, 'gear at the cap: Worn ×1.88, Masterwork ×3.50, Mythic ×4.15');
chk(Math.abs(X.WP(1000, 'tome') / 1000 - Math.pow(3.5, 0.75)) < 0.002, 'tomes take M^0.75 (×2.56 at cap)');
// the ratchet: spending down does not make you poor at the counter; a stale peak decays 10% a visit
strip(); P.ch.level = 30; G.chapter = 6; G.gold = 6500; X.ext().pew = 0; X.pewTouch(); G.gold = 100; G.dialog = { a: 1 }; const w1 = X.wealthVisit().wi; G.dialog = { a: 2 }; const w2 = X.wealthVisit().wi;
chk(w1 > 8 && Math.abs(w2 / w1 - 0.9) < 1e-9, 'the peak remembers, and forgives 10% a visit (' + w1.toFixed(1) + ' → ' + w2.toFixed(1) + ')');
// sells and services are untouched
const it = { slot: 'head', q: 5, level: 30, name: 'H', stats: {} }; const sv = X.itemValue(it); G.gold = 3.9e6; X.ext().pew = 3.9e6; G.dialog = { a: 3 };
chk(X.itemValue(it) === sv, 'sell value is the same at every index');
G.canonWorld = true; chk(X.WP(70, 'potion', 0, 5) === 70 && X.WP(1000, 'gear', 7) === 1000, 'canon worlds keep the old prices');
G.dialog = null;
console.log('TEST87', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
