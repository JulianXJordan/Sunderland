const { X, G, run, flush } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'seedB' });
const pk = (id, ci) => ({ id, x: 0, z: 0, level: 6, fam: G.chapterInfo.fams[ci], comp: [0, 1, 2, 0, 1, 2], elite: true, seed: 7 });
for (let i = 0; i < 3; i++) {
  G.state = 'explore'; G.graceT = 0; G.world.visible = true;
  X.startEncounter(pk('x' + i, 0)); flush();
  console.log(i, 'after begin: state', G.state, 'paused', G.paused, 'waves', G.waves.length, 'waveI', G.waveI, 'waveT', G.waveT, 'enemies', G.enemies.length, 'inArena', G.inArena);
  run(3, () => { if (G.state === 'explore') G.graceT = 9999; });
  console.log(i, 'after 3s: state', G.state, 'paused', G.paused, 'waveI', G.waveI, 'waveT', G.waveT, 'enemies', G.enemies.length);
  // kill all
  for (const e of G.enemies) e.hp = -1;
  G.P.hp = G.P.maxHp;
  run(8, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e6, G.P); });
  console.log(i, 'after kills: state', G.state);
}
