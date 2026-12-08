const { X, G, run, flush, assert } = require('./harness.js');
X.boot();
let fails = 0;
const guard = (name, f) => { try { f(); } catch (e) { fails++; console.log('ERR', name, '\n', e.stack.split('\n').slice(0, 6).join('\n')); } };
// 1. every class x a few races: start game, build viewmodel, cast all skills at level 20 in arena
let n = 0;
for (let c = 0; c < X.CLASSES.length; c++) {
  const r = (c * 5) % 17;
  guard('class ' + c, () => {
    X.startNewGame({ name: 'T' + c, raceI: r, clsI: c, seed: 'seed' + c });
    G.graceT = 9999;
    G.P.ch.level = 19; G.P.ch.xp = 0; X.addXp(X.xpNeed ? 0 : 0);
    G.P.ch.level = 20; G.P.ch.xp = 0;
    // refresh via addXp(1)
    X.addXp(1);
    const pack = { id: 'k' + c, x: 0, z: 0, level: 9, fam: G.chapterInfo.fams[c % 3], comp: [0, 1, 2, 0, 1], elite: true, seed: c };
    G.state = 'explore';
    X.startEncounter(pack); flush();
    run(1.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
    // all 5 skills
    for (let i = 0; i < 5; i++) { G.P.cds[i] = 0; G.P.mana = G.P.maxMana; G.P.stam = G.P.maxStam; X.useSkill(i); run(0.6, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; }); n++; }
    // basic attacks
    G.mouse.l = true; run(2, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; }); G.mouse.l = false;
    G.mouse.r = true; run(0.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; }); G.mouse.r = false;
    for (let w = 0; w < 10 && G.state === 'combat'; w++) { for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e7, G.P); run(3, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; }); }
    run(3, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
    assert(G.state === 'explore' || G.state === 'victory', 'class ' + c + ' ended in ' + G.state);
  });
}
console.log('classes tested; skills cast', n, 'fails', fails);
// 2. every shape x every mod through castSkill
X.startNewGame({ name: 'T', raceI: 3, clsI: 5, seed: 'shapes' });
G.graceT = 9999;
G.state = 'explore';
X.startEncounter({ id: 'shp', x: 0, z: 0, level: 5, fam: G.chapterInfo.fams[0], comp: [0, 1, 2, 0, 1, 2, 0], elite: false, seed: 1 }); flush();
run(5);
const modNames = Object.keys(X.MODS);
let cnt = 0;
for (const shape of Object.keys(X.SHAPES)) for (const el of Object.keys(X.EL)) {
  guard('shape ' + shape + ' ' + el, () => {
    const mods = X.DMG_SHAPES.has(shape) ? modNames.filter((m) => !(X.MODS[m].only && !X.MODS[m].only.includes(shape))) : ['swift', 'wide'];
    const sk = { shape, el, name: 'x', base: 'x', mods, tier: 3, power: 2, cd: 5, cost: 1, res: 'mana', slot: 1, seed: 5 };
    X.castSkill(G.P, sk, { x: 0, y: 0, z: -1 }, null);
    X.castSkill(G.allies[0] || G.P, sk, { x: 0, y: 0, z: -1 }, { x: 0, z: -5 });
    cnt++;
  });
  run(0.2);
  for (const e of G.enemies) if (e.dead === false && e.hp < 50) e.hp = e.maxHp;
  G.P.hp = G.P.maxHp;
}
console.log('shape/element combos', cnt, 'fails', fails);
// 3. boss fight with allies; dump boss actions
X.startNewGame({ name: 'B', raceI: 6, clsI: 17, seed: 'bossy' });
G.graceT = 0;
G.party = [];
for (let i = 0; i < 3; i++) { const race = X.RACES[i * 4], cls = X.CLASSES[i * 7 + 2]; const c = { name: 'C' + i, race, cls, level: 15, xp: 0, comp: { name: 'C' + i, persona: 'x', grudge: 'y', raceId: race.id, clsId: cls.id, seed: 'q' + i }, weapon: null }; c.kit = X.genKit('q' + i, race, cls); G.party.push(c); }
G.P.pos.set(G.lair.x, 0, G.lair.z + 8);
X.updateExplore(0.1);
X.startEncounter(G.bossPack); flush();
assert(G.state === 'combat', 'boss combat');
let bossStates = {};
G.P.ch.level = 15; X.addXp(1);
run(60, () => {
  G.mouse.l = true; if (G.state === 'explore') G.graceT = 9999;
  for (let i = 0; i < 5; i++) { if (G.P.cds[i] <= 0) { G.P.mana = G.P.maxMana; G.P.stam = G.P.maxStam; X.useSkill(i); } }
  const e = G.enemies.find((x) => !x.dead);
  if (e) G.P.yaw = Math.atan2(-(e.pos.x - G.P.pos.x), -(e.pos.z - G.P.pos.z));
  G.P.hp = G.P.maxHp;
  for (const b of G.enemies) if (b.boss) { bossStates[b.ai.st + ':' + (b.ai.kind || '')] = 1; b.hp = Math.max(b.hp, b.maxHp * 0.3); }
});
console.log('boss ai states seen', Object.keys(bossStates).join(' '));
// kill boss
for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e9, G.P);
run(10);
console.log('after boss: state', G.state, 'chapter', G.chapter, 'level', G.P.ch.level);
// 4. defeat and respawn
X.startEncounter({ id: 'd1', x: 0, z: 0, level: 30, fam: G.chapterInfo.fams[1], comp: [0, 1, 2, 0, 1, 2], elite: true, seed: 3 }); G.state = 'explore'; G.graceT = 0;
X.startEncounter({ id: 'd2', x: 0, z: 0, level: 30, fam: G.chapterInfo.fams[1], comp: [0, 1, 2, 0, 1, 2], elite: true, seed: 3 }); flush();
G.P.pos.set(0, 0, 15);
run(40, () => { G.P.def = 0; G.mouse.l = false; });
console.log('state after beating', G.state);
if (G.state === 'dead') { X.respawn(); run(1); console.log('respawned', G.state, G.P.hp > 0); }
// 5. save/load
X.saveGame();
X.loadGame(); run(1);
console.log('loaded; level', G.P.ch.level, 'chapter', G.chapter, 'party', G.party.length);
// 6. level up to 30
X.addXp(1e9);
console.log('lvl', G.P.ch.level, G.P.ch.cls.names[2] === 'x' ? '' : 'tier', G.P.kit.filter(Boolean).length, 'skills');
X.openMenu('char'); X.openMenu('skills'); X.openMenu('party'); X.openMenu('story');
console.log('TEST5 DONE fails', fails);
