// Animation A1: which bodies play Muse's clips and which keep the procedural pose
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
G.canonWorld = false; G.gfx = 2; X.startNewGame({ name: 'A', raceI: 0, clsI: 0, seed: 'anim1' }); run(1); G.gfx = 2;
X.THREE.AnimationMixer = X.THREE.AnimationMixer || function () {};
const m = { _rc: { kind: 'human_m' }, hp: 10 };
chk(!X.anUse(m), 'nothing plays clips before the library has loaded');
X.AN.st = 2;
chk(X.anUse(m), 'a townsperson outside a fight plays the clips');
G.inArena = true; chk(!X.anUse(m), 'in a fight the procedural pose keeps the weapon work'); G.inArena = false;
m.atk = 0.4; chk(!X.anUse(m), 'mid-swing keeps the procedural pose'); m.atk = 0;
m.fol = 0.3; chk(!X.anUse(m), 'follow-through keeps it too'); m.fol = 0;
m.dead = true; chk(!X.anUse(m), 'the dead keep it'); m.dead = false;
G.gfx = 0; chk(!X.anUse(m), 'Low graphics keeps the procedural pose'); G.gfx = 2;
G.canonWorld = true; chk(!X.anUse(m), 'the canon world keeps it'); G.canonWorld = false;
chk(!X.anUse({ hp: 10 }), 'a body without a race model is never clip-driven');
X.AN.st = 3; chk(!X.anUse(m), 'a failed library falls back to the procedural pose');
console.log('test120: ' + ok + ' checks');
