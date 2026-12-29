// Merge gate: shared water set on the sea; crystal and dungeon surface sets on arena floors (pass 3, Dec 28)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
const T = X.THREE, loads = [];
T.TextureLoader = class { load(url, ok) { loads.push(url); ok({ dispose() {}, url }); } };
G.canonWorld = false; G.gfx = 2; X.startNewGame({ name: 'W', raceI: 0, clsI: 0, seed: 'water1' }); run(1); G.cutsOff = true; G.gfx = 2;
// water
X.waterTick(0.1);
const W = X.WATER;
chk(W.st === 2 && ['normal_a', 'normal_b', 'foam', 'caustics'].every((k) => W.tex[k]), 'the four water maps load (' + W.st + ' ' + W.err + ')');
chk(typeof G.water.material.onBeforeCompile === 'function' && W.u.uOn.value === 1, 'the sea material takes the water shader');
chk([W.u.uDeep.value, W.u.uShallow.value].every((c, i) => c && (c.r === ['#162324', '#314e4f'][i] || Math.abs(c.r - [0x16, 0x31][i] / 255) < 0.01)), 'the open-sea colours from the concept replace the flat blue');
G.wx = null; for (let i = 0; i < 60; i++) X.waterTick(0.1); const f0 = W.u.uFoamK.value; G.wx = { type: 'storm', t: 50, cur: 1, bolt: 3 }; for (let i = 0; i < 40; i++) X.waterTick(0.1);
chk(W.u.uFoamK.value > f0 + 0.1, 'foam thickens in a storm (' + f0.toFixed(2) + ' → ' + W.u.uFoamK.value.toFixed(2) + ')');
G.wx = null;
G.canonWorld = true; X.waterTick(0.1); chk(W.u.uOn.value === 0 && W.cu.uCauOn.value === 0, 'the canon world keeps its old sea'); G.canonWorld = false; X.waterTick(0.1);
G.gfx = 0; X.waterTick(0.1); chk(W.u.uOn.value === 0, 'Low graphics keeps the old sea'); G.gfx = 2; X.waterTick(0.1);
// dungeon floors: the arena records its floor, and the floor takes the dungeon's set once loaded
for (const dg of ['crypt', 'frozen', 'inferno', 'sunken', 'overgrown', 'hive', 'void', 'tomb']) chk(X.SURF_DEF[dg] && X.SURF_DEF[dg].dg && X.SURF_DEF[dg].tile.ground === 4 && X.SURF_DEF[dg].tile.cliff === 8, dg + ' has floor, patches and wall');
loads.length = 0;
const A = X.buildArena('crypt', 99);
chk(A._sbk === 'crypt' && A._floor, 'a crypt arena knows its floor');
chk(loads.some((u) => /assets\/biomes\/crypt\/ground_albedo/.test(u)), 'building it asks for the crypt set');
const m2 = X.buildArena('crypt', 100);
chk(m2._floor && m2._floor.material && m2._floor.material.userData.surf === 'crypt', 'the next crypt floor is built on the delivered surfaces');
const c0 = X.terrMat('crystal'); const c1 = X.terrMat('crystal');
chk(c1.userData && c1.userData.surf === 'crystal', 'the crystal barrens take their delivered ground');
console.log('test118: ' + ok + ' checks');
