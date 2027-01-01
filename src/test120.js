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
// Jan 1: fighters go on the clips. A swing stays procedural only when no clip covers it (the harness loads none)
G.inArena = true; chk(X.anUse(m), 'in a fight the clips still play (fighters on clips)'); G.inArena = false;
m.s0 = 0.2; m.atk = 0.4; m.akind = 'melee'; chk(!X.anUse(m), 'a swing with no clip for it keeps the procedural pose'); m.atk = 0;
m.fol = 0.3; chk(!X.anUse(m), 'its follow-through too'); m.fol = 0; m.s0 = 0;
m.dead = true; chk(X.anUse(m), 'the dead stay on the clips (the death clip lays them down)'); m.dead = false;
G.gfx = 0; chk(!X.anUse(m), 'Low graphics keeps the procedural pose'); G.gfx = 2;
G.canonWorld = true; chk(!X.anUse(m), 'the canon world keeps it'); G.canonWorld = false;
chk(!X.anUse({ hp: 10 }), 'a body without a race model is never clip-driven');
X.AN.st = 3; chk(!X.anUse(m), 'a failed library falls back to the procedural pose');
// variant picks: each character keeps its own, slide-prone walks are never picked, a race signature wins
X.AN.st = 2; const names = ['idle', 'idle_v2', 'idle_v3', 'walk', 'walk_v2', 'walk_v3', 'walk_v4', 'run', 'run_v2', 'idle_v2_duergar'];
const saved = X.AN.clips; X.AN.clips = {}; for (const n of names) X.AN.clips[n] = { name: n };
const picks = new Set(), walks = new Set();
for (let h = 1; h < 400; h++) { const S = { h: h * 7919 }; picks.add(X.anPick('idle', S, 'i', 'human')); walks.add(X.anPick('walk', S, 'w', 'human')); }
chk(picks.size >= 3, 'characters spread over the idle variants (' + [...picks].join(',') + ')');
chk(!walks.has('walk_v2') && !walks.has('walk_v4') && walks.has('walk') && walks.has('walk_v3'), 'the two slide-prone walks are never picked (' + [...walks].join(',') + ')');
let sig = 0, tot = 0; for (let h = 1; h < 200; h++) { const p2 = X.anPick('idle', { h: h * 7919 }, 'i', 'duergar'); tot++; if (p2 === 'idle_v2_duergar') sig++; if (p2 === 'idle_v2') sig = -999; }
chk(sig > 0, 'a Duergar who draws idle_v2 gets the Duergar signature instead');
const a1 = X.anPick('walk', { h: 12345 }, 'w', 'human'), a2 = X.anPick('walk', { h: 12345 }, 'w', 'human'); chk(a1 === a2, 'the same character always draws the same clip');
X.AN.clips = saved;
console.log('test120: ' + ok + ' checks');
