// Addendum 6 step 5: spawn choreography
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'S', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
let okS = true; for (let n = 1; n <= 14; n++) for (let s = 0; s < 20; s++) { const z = X.pulseSizes(new X.RNG(s * 31 + n), n, false, false); if (z.reduce((a, b) => a + b, 0) !== n || z.some((k) => k > 5 || (z.length > 1 && k < 2))) okS = false; }
chk(okS, 'pulses of 2–5 always add up to the wave: composition unchanged');
chk(X.teleBase() === 1.0, 'Band I telegraph 1.0 s'); const c0 = G.chapter; G.chapter = 12; chk(X.teleBase() === 0.75, 'Band II 0.75 s'); G.chapter = 22; chk(X.teleBase() === 0.6, 'Band III 0.6 s'); G.chapter = c0;
// a big wave arrives in pulses, each telegraphed
const p = Array.from(G.packs.values()).find((q) => !q.boss); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2);
G.P.maxHp = G.P.hp = 1e7; G.P.inv = 1e9;
for (const e of G.enemies) { e.hp = 0; e.dead = true; } G.enemies.length = 0; G.pulses = [];
const fam = G.chapterInfo.fams[0];
const specs = Array.from({ length: 11 }, (_, i) => ({ fam, level: 2, k: 50 + i }));
G.waves = [specs.slice(0, 2), specs]; G.waveI = 1;
X.spawnWave(); G.waveI = 2;
chk(G.enemies.filter((e) => !e.dead).length === 0 && G.pulses.length >= 3, 'wave 2 (11 foes) is scheduled as ' + G.pulses.length + ' pulses, nothing materialised yet');
const seen = []; let silent = 0, arrivedTotal = 0, sched0 = JSON.stringify(G.pulses.map((q) => [q.specs.length, q.at.toFixed(3), q.pt.x.toFixed(2)]));
const telePts = [];
for (let i = 0; i < 900 && (G.pulses.length || 0) > 0; i++) {
  const n0 = G.enemies.length; for (const q of G.pulses) if (q.tele !== null && !telePts.includes(q)) telePts.push(q);
  X.updateCombat(1 / 60);
  for (const e of G.enemies.slice(n0)) { arrivedTotal++; const hadTele = telePts.some((q) => Math.hypot(q.pt.x - e.pos.x, q.pt.z - e.pos.z) < 3.5); if (!hadTele) silent++; if (!(e.arrive > 0)) silent++; }
  for (const e of G.enemies) if (!e.dead && e.arrive > 0) e.inert = true;
}
chk(arrivedTotal === 11, 'every enemy of the wave arrives (' + arrivedTotal + ')');
chk(silent === 0, 'no enemy materialises without a telegraph at its point, and each arrives in the arriving state');
// arriving foes deal no damage
const e = G.enemies[0]; e.arrive = 0.5; const h0 = G.P.hp; G.P.inv = 0; X.dealHit(e, G.P, 1, null, 1, 0); chk(G.P.hp === h0, 'an arriving foe deals no damage'); G.P.inv = 1e9;
// reproducible schedule
for (const x of G.enemies) { x.hp = 0; x.dead = true; } G.enemies.length = 0; G.pulses = []; G.waveI = 1; X.spawnWave();
chk(JSON.stringify(G.pulses.map((q) => [q.specs.length, q.at.toFixed(3), q.pt.x.toFixed(2)])) === sched0, 'the same seed reproduces the same pulse schedule');
// the live-foe cap holds pulses
G.pulses.forEach((q) => { q.at = 0; }); const fill = []; for (let i = 0; i < 14; i++) { const m = X.makeEnemy(fam, 2, { k: 200 + i }); m.inert = true; G.enemies.push(m); fill.push(m); }
X.updateCombat(1 / 60); chk(G.pulses.every((q) => q.tele === null), 'pulses hold while the field is full');
G.canonWorld = true;
console.log('TEST82', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
