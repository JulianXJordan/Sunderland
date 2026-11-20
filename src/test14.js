const { X, G, run, flush } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 0, clsI: 3, seed: 'seedL' });
const pk = (id) => ({ id, x: 0, z: 0, level: 6, fam: G.chapterInfo.fams[0], comp: [0, 1, 2], elite: true, seed: 7 });
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
G.pet = { id: 'wolf' }; X.syncPet(true);
G.state = 'explore'; G.graceT = 0; G.world.visible = true;
X.startEncounter(pk('L1')); flush();
run(2, () => { G.P.hp = G.P.maxHp; });
ok(G.allies.some((a) => a.pet), 'pet in arena');
run(10, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e6, G.P); });
console.log('state', G.state, 'drops', (G.drops || []).length, 'lootT', G.lootT && G.lootT.toFixed(1));
ok(G.state === 'victory', 'victory state');
const g0 = G.gold, bag0 = (G.bag || []).length;
// walk to each drop
for (let k = 0; k < 600 && G.state === 'victory' && (G.drops || []).length; k++) { const d = G.drops[0]; G.P.pos.x = d.x; G.P.pos.z = d.z; run(0.1, () => { G.P.hp = G.P.maxHp; }); }
console.log('gold gained', G.gold - g0, 'drops left', (G.drops || []).length);
ok(G.gold > g0, 'gold collected');
run(8, () => { G.P.hp = G.P.maxHp; });
console.log('state after loot', G.state);
run(3, () => { G.P.hp = G.P.maxHp; });
console.log('final state', G.state);
ok(G.state === 'explore', 'back to explore');
process.exit(fails ? 1 : 0);
