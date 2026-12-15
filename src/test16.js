const { X, G, run, flush } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 3, clsI: 14, seed: 'seedT' });
let fails = 0;
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; G.world.visible = true;
X.startEncounter({ id: 'tt', x: 0, z: 0, level: 8, fam, comp: [0, 1, 2, 0, 1], elite: false, seed: 7 }); flush();
run(3, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
const rng = new X.RNG('tt');
const P = G.P;
for (const shape of X.TERRAIN) for (let n = 0; n < 4; n++) {
  const sk = X.genTerrainSkill(new X.RNG('s' + shape + n), P.ch.race, P.ch.cls, { shapes: new Set(), names: new Set() }, 2);
  sk.shape = shape; sk.tier = 1 + (n % 3); sk.power = X.SHAPES ? X.SHAPES[shape].pw : 1;
  const colBefore = G.arena.colliders.length, hp0 = G.enemies.reduce((s, e) => s + e.hp, 0);
  try { X.castSkill(P, sk, null, null); } catch (e) { fails++; console.log('cast threw', shape, e.stack.split('\n').slice(0, 3).join('|')); }
  const added = G.arena.colliders.length - colBefore;
  run(0.3, () => { P.hp = P.maxHp; P.inv = 1; });
  console.log(shape, 'tier', sk.tier, 'colliders +', added, 'pillars', (G.pillars || []).length, 'zones', G.zones.length);
  if ((shape === 'wall' || shape === 'quake') && added < 3) { fails++; console.log('FAIL no pillars'); }
  run(10, () => { P.hp = P.maxHp; P.inv = 1; });
  if (G.arena.colliders.length > colBefore + 0 && (G.pillars || []).length === 0 && G.arena.colliders.some((c) => c.pillar)) { fails++; console.log('FAIL collider leak'); }
}
console.log('pillars left', (G.pillars || []).length, 'fails', fails);
process.exit(fails ? 1 : 0);
