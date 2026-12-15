const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'Sea', raceI: 0, clsI: 0, seed: 'saltwind' }); run(1); G.cutsOff = true;
// oceans are wide: measure the largest contiguous run of open water along a few lines
let best = 0; for (let z = -6000; z <= 6000; z += 600) { let r = 0; for (let x = -8000; x <= 8000; x += 50) { if (X.isOcean(x, z)) { r += 50; best = Math.max(best, r); } else r = 0; } }
console.log('widest sea crossing', best); ok(best >= 2500, 'seas span several km');
const docks = []; for (let cx = -14; cx <= 14; cx++) for (let cz = -14; cz <= 14; cz++) { const t = X.townInfo(cx, cz); if (t && X.dockInfo(t)) docks.push(t); }
console.log('dock towns', docks.length); ok(docks.length >= 2, 'dock towns');
docks.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); const t = docks[0];
X.shipState().ship = { at: t.key }; X.startSail(t.key); run(1); ok(G.sail, 'sailing');
// wave field matches between samples and moves the hull
const w = X.seaWave(10, 20); ok(w.length === 3 && isFinite(w[0]), 'wave sample');
X.SEA.A = 2; const y0 = []; for (let i = 0; i < 10; i++) { run(0.3); y0.push(G.sail.g.position.y); } const spread = Math.max(...y0) - Math.min(...y0);
console.log('hull heave', spread.toFixed(2)); ok(spread > 0.05, 'ship rides the swell');
// wind: downwind faster than upwind
const s = G.sail; X.SEA.ws = 0.6; X.SEA.wa = 0; s.yaw = 0; const fw = [Math.sin(0), Math.cos(0)];
const fwd = (y) => { s.yaw = y; return X.seaTop(s, false); };
let down = 0, up = 1e9; for (let a = 0; a < 6.28; a += 0.1) { const v = fwd(a); down = Math.max(down, v); up = Math.min(up, v); }
console.log('speed range', up.toFixed(1), down.toFixed(1)); ok(down > up * 1.6 && down > 20, 'wind matters');
ok(X.seaTop(s, true) > X.seaTop(s, false), 'full sail is faster');
// cruising for a while: sea life spawns, region named, HUD shows wind
s.yaw = 0; s.foeT = 1e9; G.keys.KeyW = true; let maxLife = 0; for (let i = 0; i < 120; i++) { run(0.5); maxLife = Math.max(maxLife, X.SEA.life.length); if (!G.sail) break; } G.keys.KeyW = false;
console.log('life max', maxLife, 'region', X.SEA.region, 'loc', G.sail && require('./harness.js').els && '');
ok(maxLife >= 2, 'sea life spawned');
// pickups
if (!G.sail) { if (G.state !== 'explore') { X.leaveArena && G.state === 'combat' && X.leaveArena(); run(1); } X.startSail(t.key); run(1); }
console.log('sail?', !!G.sail, G.sail && G.sail.v); const g0 = G.gold; const e = X.seaAdd('crate', G.sail.x + 1, G.sail.z, { life: 100 }); run(0.3); ok(G.gold > g0 || G.state !== 'explore', 'crate picked up ' + (G.gold - g0) + ' ' + G.state);
const c0 = X.shipState().crew; X.shipState().crew = 0; X.seaPickup({ kind: 'raft', x: G.sail.x, z: G.sail.z, ph: 1 }); ok(X.shipState().crew === 1, 'castaway joins');
const lm0 = Object.keys(X.mapData().lms).length; X.seaPickup({ kind: 'bottle', x: G.sail.x, z: G.sail.z, ph: 2 }); console.log('bottle lms', lm0, Object.keys(X.mapData().lms).length);
// end the voyage cleans up
X.endSail(); run(0.5); ok(!G.sail && X.SEA.life.length === 0, 'cleanup');
console.log('fails', fails);
