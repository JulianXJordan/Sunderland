// creator follow-up (Jan 1): the skin tone reaches the reworked bodies as a ratio to the race's default; RC bodies are not frustum-culled
const { X, G, run, assert } = require('./harness.js');
const fs = require('fs');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'K', raceI: 0, clsI: 0, seed: 'ck1' }); run(1);
chk(X.rcRaceSkin('dragonborn_m') === '#3f8f7a', 'a body kind finds its race default (dragonborn)');
chk(X.rcRaceSkin('halforc_f') && X.rcRaceSkin('minotaur_m') && X.rcRaceSkin('duergar_m'), 'races added at creation resolve too');
chk(X.rcRaceSkin('nosuch_m') === null, 'an unknown kind keeps the authored look');
const src = fs.readFileSync(__dirname + '/p103_realchars.js', 'utf8');
chk(!/frustumCulled = true/.test(src), 'no RC mesh is culled on its bind-pose sphere');
chk(/nm === 'skin' \|\| \(nm === 'hide' && rcHideSkin/.test(src), 'the ratio tint reaches the skin piece (and hide where it carries the skin)');
const mk = (skin, hide) => ({ traverse: (f) => { f({ isMesh: true, name: 'm_skin', geometry: { attributes: { position: { count: skin } } } }); f({ isMesh: true, name: 'm_hide', geometry: { attributes: { position: { count: hide } } } }); } });
  chk(X.rcHideSkin('__t1', mk(3923, 17762)) === true, 'a hide-heavy body (Dragonborn) tints its hide');
  chk(X.rcHideSkin('__t2', mk(24658, 1053)) === false, 'horn and hoof hide (Minotaur) stays authored');
console.log('test123: ' + ok + ' checks');
