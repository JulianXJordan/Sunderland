// shader warm-up, near-camera effects, stall log (Dec 26)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
G.dbg = !!process.env.DBG; X.startNewGame({ name: 'S', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
// a stand-in renderer that records compiles
let compiles = 0; const R = G.renderer; R.compile = () => { compiles++; }; R.info = R.info || {}; R.info.programs = R.info.programs || []; R.info.render = R.info.render || { calls: 0, triangles: 0 };
const p0 = Array.from(G.packs.values()).find((q) => !q.boss); G.P.pos.set(p0.x + 6, 0, p0.z); X.startEncounter(p0); run(1.5);
chk(G.state === 'combat' && compiles >= 1 && X.WARM.last && X.WARM.last.why === 'arena', 'entering a fight compiles everything before the first frame (' + compiles + ')');
chk(X.WARM.last.foes >= 1, 'every kind of foe in the waves got a stand-in (' + X.WARM.last.foes + ')');
chk(!G.scene.children.some((c) => c.name === 'warm-rack'), 'the stand-ins are gone afterwards');
const cam = G.camera.position;
const nV = G.vfx.length; X.vpart(X.vmesh({}, '#ffffff', 0.1, 0.1, 0.1, cam.x, cam.y, cam.z - 0.3, 1, true), { life: 0.3, add: true, fadeOp: 0.9, col: '#ffffff' });
chk(G.vfx.length === nV, 'an effect spawned on the camera is dropped');
const m = X.vmesh({}, '#ffffff', 3, 3, 3, cam.x, cam.y, cam.z - 2, 1, true); X.vpart(m, { life: 0.3, add: true, fadeOp: 0.5, col: '#ffffff', grow: 1.2 });
chk(G.vfx.length === nV + 1 && m.scale.x < 1, 'a flash that would swallow the camera is shrunk (' + m.scale.x.toFixed(2) + ')');
const far = X.vmesh({}, '#ffffff', 0.5, 0.5, 0.5, cam.x, cam.y, cam.z - 8, 1, true); X.vpart(far, { life: 0.3, add: true, fadeOp: 0.5, col: '#ffffff' });
chk(far.scale.x === 0.5, 'distant effects are untouched');
const keep = X.WARM.keep; chk(keep && keep.length === 2, 'two keeper materials hold the particle shaders alive');
const c1 = compiles; G.waveI = Math.min(G.waveI + 1, G.waves.length - 1); X.spawnWave(); chk(compiles > c1, 'a new wave is compiled the moment it is made');
console.log('TEST113', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
