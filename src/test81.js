// Addendum 6 step 4: standing, climbing, dropping
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'R', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 0;
for (const e of G.enemies) { e.hp = 0; e.dead = true; } G.enemies.length = 0;
const A = G.arena; A.colliders.length = 0; A.kit = [{}];
const gy = X.groundY(10, 0), plat = { x: 10, z: 0, r: 2, h: 2.0, top: true, climb: true, kit: true }; A.colliders.push(plat);
const step = { x: 6, z: 6, r: 0.6, h: 0.45, top: true, kit: true }; A.colliders.push(step);
const res = X.ARCH[P.ch.cls.arch].res === 'mana' ? 'mana' : 'stam';
// a step-up is free
P.pos.set(6, X.groundY(6, 6), 6); P._fy = undefined; run(0.2); chk(Math.abs(P.pos.y - (X.groundY(6, 6) + 0.45)) < 0.05, 'a 0.45 m step is walked onto freely');
// climbing a face: 1.6 m/s, costs the class resource, then onto the top
P.pos.set(10 - 2.4, gy, 0); P._fy = gy; P[res] = 100; chk(X.climbStart(P), 'moving into a climb face begins a climb');
const r0 = P[res]; run(0.5); chk(P.climb && P.pos.y > gy + 0.5 && P.pos.y < gy + 1.2, 'climbing at about 1.6 m/s (' + (P.pos.y - gy).toFixed(2) + ' m in 0.5 s)');
chk(r0 - P[res] > 1.0, 'climbing costs the class resource (' + (r0 - P[res]).toFixed(1) + ')');
// while climbing: no skills, damage ×1.25
const cd0 = P.cds.slice(); P.kit[0] && (P.cds[0] = 0); X.useSkill(0); chk(P.cds[0] === 0, 'no skills while climbing');
const h0 = P.hp; P.inv = 0; X.hurt(P, 1e5, { team: 'e', pos: P.pos, atk: 1 }); const d1 = h0 - P.hp; P.climb = null; const keep = P._fy; const h1 = P.hp; P.inv = 0; X.hurt(P, 1e5, { team: 'e', pos: P.pos, atk: 1 }); const d2 = h1 - P.hp; chk(Math.abs(d1 / d2 - 1.25) < 0.05, 'a climber takes ×1.25 damage (' + d1.toFixed(0) + '/' + d2.toFixed(0) + ' climb ' + !!P.climb + ')');
P.pos.set(10 - 2.4, gy, 0); P._fy = keep; P.climb = null; X.climbStart(P); run(1.5);
chk(!P.climb && Math.abs(P.pos.y - (gy + 2)) < 0.1 && Math.hypot(P.pos.x - 10, P.pos.z) < 2, 'over the lip: standing on the 2 m top');
// the top holds: not pushed off
run(0.5); chk(Math.hypot(P.pos.x - 10, P.pos.z) < 2 && Math.abs(P.pos.y - (gy + 2)) < 0.1, 'standing on a top, not pushed off it');
// dropping: a fall under gravity; ≤3.5 m is free
P.pos.set(14, P.pos.y, 0); run(0.6); chk(Math.abs(P.pos.y - X.groundY(14, 0)) < 0.05 && !(P.buffs.stun > 0), 'a 2 m drop lands free');
// a long drop staggers
P._fy = X.groundY(14, 0) + 4.5; P.pos.y = P._fy; run(0.75); chk(P.buffs.stun > 0 || P._staggered, 'a fall over 3.5 m staggers'); P.buffs.stun = 0;
// spent: slide down
P.pos.set(10 - 2.4, gy, 0); P._fy = gy; P[res] = 1; X.climbStart(P); run(0.5); chk(!P.climb && P.pos.y < gy + 0.6, 'a spent climber slides back down');
A.colliders.length = 0; A.kit = null;
console.log('TEST81', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
