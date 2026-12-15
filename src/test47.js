const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'Life', raceI: 0, clsI: 0, seed: 'bustle' }); run(1);
const t = X.townInfo(0, 0); G.P.pos.set(t.x + 4, 0, t.z + 4); run(2);
const b = X.TOWNS.get(t.key); ok(b && b.walkers && b.walkers.length >= 4, 'walkers in town: ' + (b && b.walkers && b.walkers.length));
ok(b.walkers.some((w) => w.kid), 'children about');
const st = b.npcs.map((n) => n.mesh.stance); console.log('npc stances:', st.join(', ')); ok(new Set(st).size >= 2, 'npcs stand differently');
// npcs actually animate: arms move off the default when idle
const n0 = b.npcs.find((n) => n.mesh.stance && n.mesh.stance !== 'relaxed' && n.mesh.stance !== 'wave' && !n.mesh.parts.wp);
const mm = n0.mesh, keep = mm.stance; mm.idleK = 1; mm.stance = null; X.animHuman(mm, 3, 0, 0.03); const r0 = [mm.parts.armR.rotation.x, mm.parts.armR.rotation.z];
mm.stance = keep; X.animHuman(mm, 3, 0, 0.03); const r1 = [mm.parts.armR.rotation.x, mm.parts.armR.rotation.z];
ok(Math.abs(r1[0] - r0[0]) + Math.abs(r1[1] - r0[1]) > 0.1, 'arms posed (' + keep + ')');
run(3);
// every stance gives finite arm angles
const m = n0.mesh; for (const s of X.STANCES.concat(['shopping'])) { m.stance = s; m.idleK = 1; X.animHuman(m, 3.1, 0, 0.03); const a = m.parts.armR.rotation, e = m.parts.elR.rotation; ok(isFinite(a.x + a.z + e.x + e.z), 'stance ' + s); }
// walkers walk, stay within the town, and kids play tag
const p0 = b.walkers.map((w) => [w.x, w.z]); run(12);
const moved = b.walkers.filter((w, i) => Math.hypot(w.x - p0[i][0], w.z - p0[i][1]) > 1).length; ok(moved >= Math.ceil(b.walkers.length / 2), 'walkers moving ' + moved + '/' + b.walkers.length);
ok(b.walkers.every((w) => Math.hypot(w.x - t.x, w.z - t.z) < (b.city ? 100 : 20)), 'they stay in town');
ok(b.walkers.every((w) => Math.hypot(w.x - t.x, w.z - t.z) > 2), 'nobody walks through the well');
ok(!X.nearestNpc(b.walkers[0].x, b.walkers[0].z, 0.01), 'walkers have no dialogue');
// a city is busier
let city = null; for (let cx = -6; cx <= 6 && !city; cx++) for (let cz = -6; cz <= 6 && !city; cz++) { const tt = X.townInfo(cx, cz); if (tt && X.townTier(tt) >= 3) city = tt; }
if (city) { const cb = X.buildTown(city); ok(cb.walkers.length >= 12 && cb.walkers.some((w) => w.guard), 'city crowds and patrols: ' + cb.walkers.length); }
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
