// Addendum 8 completion: town factor, belt refills and draught crafting through the price layer
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'A', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const keys = Array.from(X.TOWNS.keys()); const fs = keys.map((k) => X.townFactor(k));
chk(fs.every((f) => f >= 0.85 && f <= 1.20) && new Set(fs.map((f) => f.toFixed(3))).size > 1, 'town factors are seeded per town within 0.85–1.20 (' + fs.map((f) => f.toFixed(2)).join(', ') + ')');
chk(X.townFactor(keys[0]) === X.townFactor(keys[0]), 'and stable');
const P = G.P; P.ch.level = 30; G.chapter = 6; G.gold = 650; G.bag = []; P.ch.weapon = null; P.ch.gear = {}; X.ext().pew = 0;
G.dialog = { data: { loc: { tkey: keys[0] } } }; const p1 = X.WP(100, 'plain');
G.dialog = { data: { loc: { tkey: keys[0] } } }; X.ext().pew = 0; const tf = X.townFactor(keys[0]);
chk(Math.abs(p1 - Math.round(100 * tf)) <= 1, 'at WI 1, a town price is base × town factor (' + p1 + ' vs ' + (100 * tf).toFixed(1) + ')');
G.dialog = { camp: true }; X.ext().pew = 0; chk(X.WP(100, 'plain') === 100, 'quartermasters have no town factor');
// belt refills: 2 × level per charge, through §4.1
G.dialog = { camp: true }; X.ext().pew = 0; G.gold = 650; chk(X.beltRefillCost(3) === 3 * 60, 'a belt refill is 2 × hero level per charge (' + X.beltRefillCost(3) + ')');
G.gold = 3.9e6; X.ext().pew = 0; G.dialog = { camp: 2 }; chk(X.beltRefillCost(1) >= 3900 && X.beltRefillCost(10) >= 39000, 'and the rich pay the floor per charge (' + X.beltRefillCost(1) + ')');
G.gold = 650; X.ext().pew = 0; G.dialog = { camp: 3 }; chk(X.greaterCost() === 40 + 2 * 30, 'greater draughts are priced through §4.1 (' + X.greaterCost() + ')');
G.gold = 3.9e6; X.ext().pew = 0; G.dialog = { camp: 4 }; chk(X.greaterCost() > 1000, 'and rise with the purse (' + X.greaterCost() + ')');
G.canonWorld = true; G.dialog = { data: { loc: { tkey: keys[0] } } }; chk(X.WP(100, 'plain') === 100, 'canon worlds unchanged'); G.dialog = null;
console.log('TEST89', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
