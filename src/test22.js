const { X, G, run } = require('./harness.js');
X.boot(); X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'fac' }); run(1); G.P.ch.level = 10;
const c = {}; let fails = 0;
for (let i = 0; i < 3000; i++) { const p = { id: 'tp' + i, x: 200 + i, z: 300, hx: 0, hz: 0, seed: X.hashStr('s' + i) }; try { X.spawnPack(p); c[p.enc || 'normal'] = (c[p.enc || 'normal'] || 0) + 1; X.removePack(p); } catch (e) { fails++; if (fails < 3) console.log(e.stack.split('\n').slice(0, 3).join('|')); } }
console.log(JSON.stringify(c), 'fails', fails); process.exit(fails ? 1 : 0);
