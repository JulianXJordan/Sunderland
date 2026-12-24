// Addendum 6 steps 1–2: colliders with height, elevation, melee reach, projectiles versus structures
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'O', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 1e9;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e9; e.inert = true; e.def = 0; }
const A = G.arena; A.colliders.length = 0;
P.pos.set(-10, X.groundY(-10, 0), 0);
const clear = () => { G.proj.forEach((q) => { try { G.fxGroup.remove(q.m); } catch (e) {} }); G.proj.length = 0; };
const step = (n) => { for (let i = 0; i < n; i++) X.updateProj(0.02); };
// surfaces
const plat = { x: 5, z: 8, r: 2, h: 2.0, top: true }; A.colliders.push(plat);
chk(Math.abs(X.surfY(5, 8) - (X.groundY(5, 8) + 2)) < 1e-6 && Math.abs(X.surfY(-5, 8) - X.groundY(-5, 8)) < 1e-6, 'surfY returns a walkable top inside its footprint and the ground elsewhere');
const t = foes[0]; t.pos.set(5.5, X.groundY(5, 8) + 2, 8); X.clampEnt(t); chk(Math.hypot(t.pos.x - 5, t.pos.z - 8) < 2, 'an entity standing on a top is not pushed off its own floor');
t.pos.set(5.5, X.groundY(5.5, 8), 8); X.clampEnt(t); chk(Math.hypot(t.pos.x - 5, t.pos.z - 8) >= 2, 'an entity at its foot is pushed out as before');
A.colliders.length = 0;
// elevation bands
const hi = { pos: { x: 0, y: 3, z: 0 }, flyH: 0 }, lo = { pos: { x: 0, y: 0, z: 0 }, flyH: 0 }, mid = { pos: { x: 0, y: 1.5, z: 0 }, flyH: 0 };
chk(Math.abs(X.elevMul(hi, lo) - 1.2) < 1e-9 && Math.abs(X.elevMul(mid, lo) - 1.1) < 1e-9, 'attacking down: +10% per band, +20% at Band 2');
chk(Math.abs(X.elevMul(lo, hi) - 0.84) < 1e-9 && X.elevMul(lo, { pos: { x: 0, y: 1.0, z: 0 } }) === 1, 'attacking up: −8% per band; level below 1.2 m');
// melee reach across heights
const E = foes[0]; E.pos.set(P.pos.x + 1.5, P.pos.y, P.pos.z); P.inv = 0; P.flyH = 4.2; let h0 = P.hp; X.dealHit(E, P, 1, null, 1, 0);
chk(P.hp === h0, 'a melee blow cannot reach a target 4.2 m up'); P.flyH = 0; h0 = P.hp; X.dealHit(E, P, 1, null, 1, 0); chk(P.hp < h0, 'at level it lands'); P.inv = 1e9;
E.pos.set(E.pos.x, 0, E.pos.z + 50);
// projectiles versus structures
const wall = { x: 0, z: 0, r: 1.0, h: 2.0 }; A.colliders.push(wall); const gyw = X.groundY(0, 0);
const shootAt = (o) => { const n0 = G.proj.length; X.shoot(P, { x: -6, y: gyw + (o.y || 1.3), z: 0 }, o.dir || { x: 1, y: 0, z: 0 }, Object.assign({ speed: 30, mult: 1, el: 'fire', life: 2 }, o)); return G.proj[n0]; };
let q = shootAt({}); step(20); chk(!G.proj.includes(q) && q.x < 1, 'a flat bolt at chest height dies on full cover');
q = shootAt({ y: 3 }); step(20); chk(q.x > 1 || G.proj.includes(q), 'a shot above the top overflies it');
const lob = shootAt({ dir: { x: 0.7, y: 0.7, z: 0 }, speed: 14, grav: 9, aoe: 2 }); let apex = 0; for (let i = 0; i < 60; i++) { X.updateProj(0.02); apex = Math.max(apex, lob.y - gyw); }
chk(lob.x > 1 && apex > 2, 'a lobbed flask with its apex above the top clears it (apex ' + apex.toFixed(1) + ' m)'); clear();
const wv = shootAt({ y: 0.3, beh: 'wave', pierce: true, w: 1.2 }); wv.managed = true; step(25); chk(!G.proj.includes(wv) && wv.x < 1, 'a ground wave dies at the base');
const rc = shootAt({ beh: 'ricochet' }); rc.managed = true; rc.bounces = 0; step(12); chk(rc.bounces >= 1 && rc.vx < 0, 'ricochet bounces off the structure');
clear(); G._stuck = [];
const st = shootAt({ pay: 'sticky' }); st.managed = true; st.sfuseT = 5; st.sr = 3; step(20); chk(G._stuck.length === 1 && !G._stuck[0].t && G._stuck[0].x < 0, 'a sticky sticks to the wall face');
G._stuck = []; clear();
const ps = shootAt({ pierce: true, beh: 'pierce' }); ps.managed = true; step(20); chk(!G.proj.includes(ps), 'pierce passes foes, never stone');
// chain leaps: over partial, never over full cover
const a1 = { pos: { x: -3, y: gyw, z: 0 }, flyH: 0 }, b1 = { pos: { x: 3, y: gyw, z: 0 }, flyH: 0 };
chk(!X.leapClear(a1, b1), 'a chain leap cannot cross a full-cover top'); wall.h = 1.2; chk(X.leapClear(a1, b1), 'it leaps over partial cover'); wall.h = 2.0;
// canon worlds are untouched
G.canonWorld = true; q = shootAt({}); step(20); chk(q.x > 1 || G.proj.includes(q), 'canon worlds: projectiles still ignore structures'); clear();
A.colliders.length = 0;
console.log('TEST79', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
