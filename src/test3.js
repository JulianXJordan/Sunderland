const { X, G, run, flush, assert } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'seedB' });
G.graceT = 9999;
const biomes = ['forest', 'plains', 'desert', 'tundra', 'swamp', 'ash', 'high'];
let errs = 0;
function fight(pack, secs, bk) {
  G.state = 'explore'; G.graceT = 0; G.world.visible = true; G.xp0 = G.P.ch.xp + G.P.ch.level * 100000; G.maxE = 0; G.won = false;
  G.P.pos.set(pack.x + 6, 0, pack.z);
  X.startEncounter(pack); G.encBiome = bk; flush();
  G.P.pos.set(0, 0, 15);
  let k = 0;
  run(secs, () => {
    k++; G.mouse.l = true; if (G.state === 'explore') G.graceT = 99999; G.maxE = Math.max(G.maxE, G.enemies.length); if (G.state === 'victory') G.won = true; G.mouse.r = k % 90 > 60;
    if (k % 10 === 0) X.useSkill(k / 10 % 5);
    if (k % 41 === 0) X.dodge();
    const e = G.enemies.find((x) => !x.dead);
    if (e) G.P.yaw = Math.atan2(-(e.pos.x - G.P.pos.x), -(e.pos.z - G.P.pos.z));
    G.P.hp = G.P.maxHp; G.P.mana = G.P.maxMana; G.P.stam = G.P.maxStam;
    for (const a of G.allies) if (a.kind === 'ally') { a.hp = Math.max(a.hp, 1); }
  });
}
// each biome arena, with a companion party of 3 diverse classes
for (const cI of [10, 17, 20, 5, 21, 28]) {
  const comp = X.RACES[cI % 17];
}
G.party = [];
const mkc = (clsI, raceI, i) => { const race = X.RACES[raceI], cls = X.CLASSES[clsI]; const c = { name: 'C' + i, race, cls, level: 20, xp: 0, comp: { name: 'C' + i, persona: 'x', grudge: 'y', raceId: race.id, clsId: cls.id, seed: 's' + i }, weapon: null }; c.kit = X.genKit('s' + i, race, cls); return c; };
G.party.push(mkc(10, 1, 0), mkc(17, 4, 1), mkc(19, 11, 2));
G.P.ch.level = 20; G.P.ch.xp = 0;
// give player a strong level
G.P.ch.level = 20;
const pk = (id, ci) => ({ id, x: 0, z: 0, level: 6, fam: G.chapterInfo.fams[ci], comp: [0, 1, 2, 0, 1, 2], elite: true, seed: 7 });
// need refresh player
X.addXp(1);
for (const bk of biomes) {
  try { fight(pk('t' + bk, 0), 30, bk); console.log(bk, 'won', G.won, 'maxEnemies', G.maxE, 'state', G.state); }
  catch (e) { errs++; console.log('ERR in', bk, e.stack.split('\n').slice(0, 5).join('\n')); }
}
console.log('arena biomes done; errs', errs);
