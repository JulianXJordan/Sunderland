const { X, G, run, flush, assert } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'Test', raceI: 5, clsI: 9, seed: 'seedA' });
G.graceT = 0;
const pack = Array.from(G.packs.values())[0];
G.P.pos.set(pack.x + 6, 0, pack.z);
X.startEncounter(pack); flush();
G.P.pos.set(0, 0, 15);
let k = 0, last = '';
run(60, (t) => {
  G.mouse.l = true; k++;
  if (k % 20 === 0) X.useSkill(k % 5);
  const e = G.enemies.find((x) => !x.dead);
  if (e) G.P.yaw = Math.atan2(-(e.pos.x - G.P.pos.x), -(e.pos.z - G.P.pos.z));
  G.P.hp = G.P.maxHp;
  const s = G.state + ' e=' + G.enemies.length + ' dead=' + G.enemies.filter(x=>x.dead).length + ' hp=' + G.enemies.map(x=>Math.round(x.hp)).join(',');
  if (k % 30 === 0 && s !== last) { console.log(t.toFixed(1), s); last = s; }
});
console.log('end', G.state, G.P.ch.xp, G.gold);
