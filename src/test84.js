// Addendum 7 §9: Effective Challenge Level
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'U', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const P = G.P; P.ch.level = 22;
const setGear = (q, lv) => { P.ch.weapon = { slot: 'weapon', q, level: lv }; P.ch.gear = {}; for (const s of ['head', 'chest', 'legs', 'hands', 'feet']) P.ch.gear[s] = { slot: s, q, level: lv }; G.bag = []; };
setGear(3, 22); chk(X.gearPower() === 0, 'Gleaming loadout: +0');
setGear(5, 22); chk(X.gearPower() === 1, 'Masterwork loadout: +1');
setGear(6, 22); chk(X.gearPower() === 2, 'full Ancient: +2 (Julian\'s "a couple")');
setGear(7, 33); chk(X.gearPower() === 3, 'Mythic with item levels ≥ hero + 10: +3 (the cap)');
setGear(1, 22); for (const s of ['weapon', 'head', 'chest', 'legs', 'hands', 'feet']) G.bag.push({ slot: s, q: 7, level: 22 }); chk(X.gearPower() === 2, 'rags on, Mythic in the bag: priced by the bag');
const lvOf = (W) => W.flat().reduce((m, s) => Math.max(m, s.level || 0), 0);
const pack = { id: 'dgT', dg: { key: 'k' }, level: 25, rooms: 30, fams: G.chapterInfo.fams, seed: 5, mega: true };
setGear(3, 22); G.dgRoom = 0; G._dgRun = 1;
let W = X.buildDungeonWaves(pack); chk(lvOf(W) === 25, 'entry at hero 22 with modest gear: the dungeon is 25 (' + lvOf(W) + ')');
chk(pack.level === 25, 'the pack\'s own level is untouched');
// camp: hero levels and the gear improves → ratchet up
G.encPack = pack; P.ch.level = 25; setGear(5, 25); X.eclSnap(pack, 'camp');
G.dgRoom = 10; W = X.buildDungeonWaves(pack); const base10 = 25 + Math.floor(10 * 0.12);
chk(pack._ecl === 29 && lvOf(W) === 29 + Math.floor(10 * 0.12), 'after the camp: hero +3 and gear +1 → ECL 29');
// strip down before the next camp: nothing drops
setGear(0, 25); X.eclSnap(pack, 'camp'); chk(pack._ecl === 29, 'swapping down before a camp changes nothing (ratchet)');
// a fresh entry re-snapshots
G._dgRun = 2; G.dgRoom = 0; P.ch.level = 25; setGear(3, 25); W = X.buildDungeonWaves(pack); chk(pack._ecl === 25, 'a new delve snapshots fresh: the ratchet does not carry over (' + pack._ecl + ')');
G.canonWorld = true; G._dgRun = 3; G.dgRoom = 0; setGear(7, 40); W = X.buildDungeonWaves(pack); chk(lvOf(W) === 25, 'canon worlds keep the old snapshot');
console.log('TEST84', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
