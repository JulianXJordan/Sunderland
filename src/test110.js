// Addendum 16 §13.1: the ward shatters — the last layer only, once per boss, never a god; the strip is unchanged
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true; G.canonWorld = false; G.P.ch.level = 20; X.refreshPlayer(true);
const BP = Object.assign({}, G.bossPack, { id: 'bossTest' }); G.P.pos.set(BP.x + 6, 0, BP.z); G.state = 'explore'; X.startEncounter(BP); run(1); if (G.cut) X.endCut(true); run(0.5);
let boss = null; for (let k = 0; k < 120 && !(boss = G.enemies.find((e) => e.boss && !e.dead)); k++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !e.boss) X.kill(e, G.P); });
chk(!!boss, 'a boss is in the room');
G.cutsOff = false; G._shatterN = 0;
boss.wards = [{ k: 'armour', n: 'Armour Ward' }, { k: 'mirror', n: 'Mirror Ward' }];
X.stripWard(boss); chk(!G._shatterN && !G.cut && boss.wards.length === 1, 'an earlier layer strips with its floater only');
X.stripWard(boss); chk(G._shatterN === 1 && G.cut && G.cut.shots.length === 2 && boss.wards.length === 0, 'the last layer: a two-shot micro-cut');
const d = G.cut.shots.reduce((a, s) => a + s.d, 0); chk(d >= 3 && d <= 6, 'micro class, ' + d.toFixed(1) + ' s');
chk(G.cut.shots[1].who === boss.name, 'the boss speaks to what it has lost');
X.endCut(true); run(0.2); chk(G.state === 'combat', 'back to the fight mid-motion');
boss.wards = [{ k: 'armour', n: 'Armour Ward' }]; X.stripWard(boss); chk(G._shatterN === 1 && !G.cut, 'once per boss');
// the Imprint Ward: regrows, films only the first time it reaches nothing
const b2 = G.enemies.find((e) => e.boss && !e.dead); b2._shatterFilmed = false; b2._ward = { n: 1, max: 3, t: 9 }; b2._wardPrev = 1; run(0.05); b2._ward.n = 0; run(0.05);
chk(G._shatterN === 2 && G.cut, 'the Imprint Ward shattering films too'); X.endCut(true);
b2._ward.n = 2; run(0.05); b2._ward.n = 0; run(0.05); chk(G._shatterN === 2, 'its regrowth never films again');
// gods: never
b2._shatterFilmed = false; G.encPack.god = true; b2.wards = [{ k: 'armour', n: 'Armour Ward' }]; X.stripWard(b2); chk(G._shatterN === 2, 'never in a god fight'); G.encPack.god = false;
// cuts off: the strip happens, no film
b2._shatterFilmed = false; G.cutsOff = true; b2.wards = [{ k: 'armour', n: 'Armour Ward' }]; X.stripWard(b2); chk(G._shatterN === 2 && b2.wards.length === 0, 'with cuts off, the ward still breaks, unfilmed');
console.log('TEST110', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
