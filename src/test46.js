const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'Farm', raceI: 0, clsI: 0, seed: 'harvest' }); run(1);
G.P.ch.level = 8; X.refreshPlayer(true);
const t = X.townInfo(0, 0), bt = X.buildTown(t);
const d = bt.npcs.map((n) => n.data).find((x) => ['merchant', 'innkeeper', 'citizen', 'mayor', 'board'].includes(x.role));
const find = (type) => { for (let n = 0; n < 400; n++) { const q = X.genQuest(Object.assign({}, d, { role: ['merchant', 'innkeeper', 'mayor', 'board', 'citizen'][n % 5] }), n); if (q && q.type === type) return q; } return null; };
const q = find('defend'); ok(q, 'found a defend quest'); X.acceptQuest(q);
const pk = G.camps.get(q.packId); ok(pk && pk.qdef && pk.farmBuilt, 'farmstead built in the world next to the raiders');
// fight: the farm is in the arena, the farmhouse is an ally to protect
G.P.pos.set(pk.x, 0, pk.z + 8); G.state = 'explore'; G.graceT = 0; X.startEncounter(pk); run(2);
ok(G.state === 'combat' && G.arena.farmAt, 'farm arena');
const house = G.allies.find((a) => a.farm); ok(house && house.name === 'The Farmhouse', 'farmhouse to defend');
ok(G.allies.some((a) => /^Farmer /.test(a.name)), 'the farmer fights too');
run(4, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; });
const onHouse = G.enemies.filter((e) => !e.dead && e.ai && e.ai.tgt === house).length; console.log('raiders going for the house:', onHouse, 'of', G.enemies.filter((e) => !e.dead).length); ok(onHouse > 0, 'raiders attack the farmhouse');
// lose the house: the battle ends, the quest stays open and the raiders are still there
X.hurt(house, 1e12, G.enemies[0]); run(0.2);
ok(G.state === 'victory' && G.encPack.farmLost, 'farmhouse lost');
let n = 0; while (G.state !== 'explore' && n++ < 40) run(0.5);
ok(!q.ready && G.camps.has(q.packId), 'quest still open, raiders still at the farm');
// try again and hold
G.P.pos.set(pk.x, 0, pk.z + 8); G.state = 'explore'; G.graceT = 0; X.startEncounter(G.camps.get(q.packId)); run(2);
for (let k = 0; k < 80 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; const h = G.allies.find((a) => a.farm); if (h) h.hp = h.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
n = 0; while (G.state !== 'explore' && n++ < 40) run(0.5);
ok(q.ready, 'farm held, quest complete');
// rescue camp: captive tied up at the back of an enemy camp
const r = find('rescue'); ok(r, 'rescue quest'); X.acceptQuest(r); const rp = G.camps.get(r.packId);
G.P.pos.set(rp.x, 0, rp.z + 8); G.state = 'explore'; G.graceT = 0; X.startEncounter(rp); run(2);
ok(G.arena.captive && G.arena.flames && G.arena.flames.length, 'enemy camp with a captive at the stake');
for (let k = 0; k < 60 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
ok(G.state === 'victory' || G.state === 'explore', 'camp cleared');
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
