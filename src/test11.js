const { X, G } = require('./harness.js');
X.boot();
X.startNewGame({ seed: 'lmtest', raceI: 0, clsI: 0, name: 'T' });
let n = 0, byB = {}, fail = 0, tris = 0;
for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) {
  const d = X.lmInfo(i, j); if (!d) continue; n++;
  byB[d.biome] = (byB[d.biome] || 0) + 1;
  for (let v = 0; v < 3; v++) { try { const b = X.buildLandmark({ ...d, v }); if (!b.group) fail++; } catch (e) { fail++; console.log(d.biome, v, e.message); } }
}
console.log('landmarks', n, byB, 'fail', fail);
X.updateLandmarks(0, 0); console.log('LMB', X.LMB.size, 'cols', X.LMCOL.length);
process.exit(fail ? 1 : 0);
