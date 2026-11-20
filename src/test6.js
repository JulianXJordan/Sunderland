const { X, G, run, flush, assert } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'M', raceI: 0, clsI: 0, seed: 's' });
let n = 0;
for (const r of X.RACES) for (const w of ['sword','dagger','axe','hammer','spear','staff','bow','flask','fists']) { X.makeAlly({ name:'a', race:r, cls:Object.assign({}, X.CLASSES[3], { weapon:w }), level:5, kit:X.genKit('x',r,X.CLASSES[3]), comp:null }); n++; }
for (const shape of ['humanoid','brute','beast','wisp','crawler']) for (let k=0;k<6;k++) { X.makeEnemy({ shape, col:'#884422', acc:'#ffcc33', sc:1, seed:k, hp:1, dmg:1, abil:'none', name:'m' }, 3, { k, elite:k%2, boss:k===5 }); n++; }
console.log('models built', n);
