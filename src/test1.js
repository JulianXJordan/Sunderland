const { X, G, run, flush, assert } = require('./harness.js');
const t0 = Date.now();
X.boot();
console.log('boot ok');
// start a game: Orc Bouncer
X.startNewGame({ name: 'Test', raceI: 5, clsI: 9, seed: 'seedA' });
console.log('new game ok in', Date.now() - t0, 'ms; chunks built; packs', G.packs.size, 'towns', X.TOWNS.size);
assert(G.state === 'explore', 'explore state');
// walk around
G.graceT = 9999;
let yawT = 0;
run(25, (t) => { G.keys.KeyW = true; G.keys.ShiftLeft = true; G.P.yaw += 0.02; });
console.log('walked; pos', G.P.pos.x.toFixed(1), G.P.pos.z.toFixed(1), 'packs', G.packs.size, 'time', Date.now() - t0);
G.keys = {};
// town npc
const sp = X.townInfo(0, 0);
G.P.pos.set(sp.x + 3.5, 0, sp.z + 0.5);
run(1);
const npc = X.nearestNpc(G.P.pos.x, G.P.pos.z, 8);
console.log('npc near', npc && npc.data.name);
X.openDialog(npc);
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'why' } }) } });
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'recruit' } }) } });
console.log('party', G.party.map((c) => c.name + ' ' + c.cls.n));
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'leave' } }) } });
run(1);
// menus
for (const t of ['char', 'skills', 'party', 'story', 'gear', 'sys']) { X.openMenu(t); }
X.closeMenu();
// encounter
G.graceT = 0;
const pack = Array.from(G.packs.values())[0];
console.log('pack', pack.id, 'lv', pack.level, pack.fam.name, pack.comp.length);
G.P.pos.set(pack.x + 6, 0, pack.z);
G.graceT = 0;
X.startEncounter(pack);
flush();
assert(G.state === 'combat', 'combat state: ' + G.state);
// fight: spam attacks and skills
G.P.pos.set(0, 0, 15);
let k = 0;
run(40, (t) => {
  G.mouse.l = true;
  G.mouse.r = (Math.floor(t) % 3 === 2);
  k++;
  if (k % 20 === 0) X.useSkill(k % 5);
  if (k % 33 === 0) X.dodge();
  // face nearest enemy
  const e = G.enemies.find((x) => !x.dead);
  if (e) G.P.yaw = Math.atan2(-(e.pos.x - G.P.pos.x), -(e.pos.z - G.P.pos.z));
  G.P.hp = G.P.maxHp;
});
console.log('after fight state', G.state, 'enemies', G.enemies.length, 'allies', G.allies.length);
run(8);
flush();
console.log('final state', G.state, 'level', G.P.ch.level, 'xp', G.P.ch.xp, 'gold', G.gold);
run(3);
assert(G.state === 'explore' || G.state === 'victory' || G.state === 'combat', 'state ok ' + G.state);
console.log('TEST1 DONE', Date.now() - t0, 'ms');
