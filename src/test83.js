// Addendum 6 follow-ups: enemy climbers, ranged line-of-sight, dungeon doors, top arrivals, telegraphed boss adds
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'T', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 0;
for (const e of G.enemies) { e.hp = 0; e.dead = true; } G.enemies.length = 0; G.pulses = [];
const A = G.arena; A.colliders.length = 0; A.kit = [{}];
const mkFam = (shape, abil) => Object.assign({}, G.chapterInfo.fams[0], { shape, abil: abil || 'none', id: 'tf_' + shape + (abil || '') });
const spawn = (fam, x, z) => { const e = X.makeEnemy(fam, 3, { k: Math.floor(Math.random() * 1e6) }); e.pos.set(x, X.groundY(x, z), z); e.ai.st = 'chase'; e.ai.t = 0; G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); return e; };
chk(X.canClimb({ fam: { shape: 'humanoid' } }) && X.canClimb({ fam: { shape: 'beast' } }) && !X.canClimb({ fam: { shape: 'serpent' } }) && !X.canClimb({ fam: { shape: 'ooze' } }) && !X.canClimb({ fam: { shape: 'humanoid' }, boss: true }), 'humanoids and beasts climb; serpents, oozes and bosses do not');
// the hero on a platform
const gy = X.groundY(10, 0), plat = { x: 10, z: 0, r: 2.2, h: 2.0, top: true, climb: true, kit: true }; A.colliders.push(plat);
P.pos.set(10, gy + 2, 0); P._fy = gy + 2; P.climb = null;
const cl = spawn(mkFam('humanoid'), 1, 0), sn = spawn(mkFam('serpent'), 1, 3);
const h0 = P.hp; run(5);
chk(cl._fy !== undefined && cl._fy > gy + 1.9, 'a humanoid climbs up to the hero (' + ((cl._fy || 0) - gy).toFixed(2) + ' m)');
chk(!(sn._fy > gy + 0.6), 'a serpent stays on the ground');
// the serpent cannot strike the hero on the top
cl.hp = 0; cl.dead = true; G.enemies.splice(G.enemies.indexOf(cl), 1);
sn.pos.set(10 - 2.9, gy, 0); const h1 = P.hp; run(3); chk(P.hp === h1, 'a grounded melee foe cannot reach a hero on a 2 m top');
sn.hp = 0; sn.dead = true; G.enemies.length = 0; A.colliders.length = 0;
// ranged line of sight: blocked > 3 s, it moves to find an angle
P.pos.set(0, X.groundY(0, 0), 0); P._fy = P.pos.y;
const wall = { x: 0, z: -4, r: 1.4, h: 3, kit: true }; A.colliders.push(wall);
const ar = spawn(mkFam('humanoid', 'ranged'), 0, -12); ar.ai.tgt = P;
chk(!X.lineClear(ar, P), 'the archer\'s line is blocked by the wall');
const x0 = ar.pos.x; run(6); chk(X.lineClear(ar, P) && Math.abs(ar.pos.x - x0) > 1, 'after 3 s without a line it moves to a flank with a shot');
ar.hp = 0; ar.dead = true; G.enemies.length = 0; A.colliders.length = 0;
// dungeon doors
const ep = G.encPack; ep.dg = true; const dp = X.spawnPoints(); chk(dp.length >= 2 && dp.length <= 3 && dp.every((q) => q.kind === 'door'), 'dungeon arrivals come from 2–3 door points'); ep.dg = false;
// arrivals on tops: climbers only, never on a top a hero stands on
A.colliders.push(plat); P.pos.set(-12, X.groundY(-12, 0), 0);
const pts = X.spawnPoints(); chk(pts.some((q) => q.kind === 'top'), 'tops are candidate arrival points');
let topC = 0, topN = 0; for (let s = 0; s < 200; s++) { const r = new X.RNG(s); const a = X.pickPoint(r, pts, null, [{ fam: mkFam('humanoid') }]); if (a.p.kind === 'top') topC++; const b = X.pickPoint(new X.RNG(s), pts, null, [{ fam: mkFam('serpent') }]); if (b.p.kind === 'top') topN++; }
chk(topC > 0 && topN === 0, 'climbing pulses may arrive on a top (' + topC + '/200); others never');
P.pos.set(10, gy + 2, 0); let onMe = 0; for (let s = 0; s < 200; s++) { const a = X.pickPoint(new X.RNG(s), pts, null, [{ fam: mkFam('humanoid') }]); if (a.p.kind === 'top') onMe++; } chk(onMe === 0, 'never on the top a hero stands on');
A.colliders.length = 0; P.pos.set(0, X.groundY(0, 0), 0);
// boss adds are telegraphed, three at a time
const fam = G.chapterInfo.fams[0]; const n0 = G.enemies.length;
const adds = []; for (let i = 0; i < 5; i++) adds.push(X.bAdd(fam, 3, 6 + i, 6));
chk(G.enemies.length === n0 && G.addQ.length === 5, 'boss adds wait behind a telegraph');
run(0.75); const in1 = adds.filter((e) => G.enemies.includes(e)).length; chk(in1 === 3 && adds.filter((e) => G.enemies.includes(e)).every((e) => e.arrive > 0), 'the first three arrive after 0.6 s, in the arriving state');
run(1.0); chk(adds.every((e) => G.enemies.includes(e)), 'the rest follow as a second group');
G.canonWorld = true;
console.log('TEST83', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
