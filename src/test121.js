// FP and creator audit (Dec 31): two-handed standing idle; the fixes that need real three.js math are checked in the browser probe
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'F', raceI: 0, clsI: 0, seed: 'fp1' }); run(1);
for (const t of ['hammer', 'spear', 'staff']) chk(X.idlePose({ wtype: t }).lo === 1, t + ': the off hand rests on the shaft in the standing idle');
for (const t of ['sword', 'axe', 'dagger', 'bow', 'flask']) chk(!X.idlePose({ wtype: t }).lo, t + ': the off hand stays free (shields and draws claim it)');
chk(X.FP_HAND.join(',') === '0,-0.1,-0.14', 'the grip target is the viewmodel hand centre');
console.log('test121: ' + ok + ' checks');
