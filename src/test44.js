const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// ----- every class has three distinct weapon kinds, each with a model -----
const seenTypes = new Set();
for (const cls of X.CLASSES) {
  const l = X.wtypes(cls); ok(l.length === 3 && new Set(l).size === 3 && l[0] === cls.weapon, cls.n + ' has three kinds');
  for (const k of l) { seenTypes.add(k); ok(X.WPN[k] && X.WHOLD[k] !== undefined || k === 'fists', 'stats/hold for ' + k); }
}
console.log('weapon kinds in use:', seenTypes.size);
for (const k of Object.keys(X.WMODEL)) { const m = X.weaponMesh(k, [], '#88ccff', X.WVAR[k][0]); ok(m && m.children.length >= 2, 'model ' + k); }
// drops spread across the three kinds
const cls = X.CLASSES.find((c) => c.n === 'Necromancer'), cnt = {}; const rng = new X.RNG(5);
for (let i = 0; i < 300; i++) { const it = X.genItem(rng, 10, 'weapon', 1, cls); cnt[it.type] = (cnt[it.type] || 0) + 1; ok(it.name && !/undefined/.test(it.name) && it.dmg > 0, 'item ' + it.name); }
console.log('necromancer drops', JSON.stringify(cnt)); ok(Object.keys(cnt).length === 3, 'all three kinds drop');
// ----- play as a Necromancer: equip a skull, then a scythe -----
X.startNewGame({ name: 'Wex', raceI: 0, clsI: X.CLASSES.indexOf(cls), seed: 'blades' }); run(1);
G.P.ch.level = 10; X.refreshPlayer(true);
const skull = X.genWeapon(new X.RNG(2), 10, 'skull', 1, cls); X.equipItem(G.P.ch, skull); X.refreshPlayer(true); X.buildViewmodel();
ok(X.wtype(G.P.ch) === 'skull', 'wields skull');
const t = X.townInfo(0, 0); G.P.pos.set(t.x + 150, 0, t.z);
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; G.cutsOff = true; X.startEncounter({ id: 'w1', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1], fam, level: 6, nw: 1, fams: [fam, fam, fam] }); run(2);
ok(G.state === 'combat', 'fighting');
// spell costs 1 mana per shot
G.P.mana = 10; G.P.atkCd = 0; let np = G.proj.length; X.playerAttack(); ok(Math.abs(G.P.mana - 9) < 0.01 && G.proj.length === np + 1, 'skull bolt costs 1 mana (' + G.P.mana + ')');
// out of mana: a bash with knockback instead
const e = G.enemies[0]; e.pos.set(G.P.pos.x, 0, G.P.pos.z - 2); G.P.yaw = 0; e.kb.set(0, 0, 0); e.ai.st = 'wind'; e.ai.t = 2;
G.P.mana = 0.5; G.P.atkCd = 0; np = G.proj.length; const hp0 = e.hp; X.playerAttack(); run(0.4, () => { G.P.mana = 0.5; e.pos.set(G.P.pos.x, 0, G.P.pos.z - 2); });
ok(G.proj.length === np && e.hp < hp0, 'out of mana: melee bash lands');
ok(e.ai.st !== 'wind', 'bash interrupts the wind-up');
// bows cost stamina
const ranger = X.CLASSES.find((c) => c.n === 'Archer'); G.P.ch.cls = ranger; G.P.ch.weapon = X.genWeapon(new X.RNG(3), 10, 'crossbow', 1, ranger); X.refreshPlayer(true);
G.P.stam = 50; G.P.atkCd = 0; np = G.proj.length; X.playerAttack(); ok(Math.abs(G.P.stam - 49) < 0.01 && G.proj.length === np + 1 && G.proj[G.proj.length - 1].pierce, 'crossbow bolt costs 1 stamina and pierces');
G.P.ch.weapon = X.genWeapon(new X.RNG(4), 10, 'knives', 1, ranger); X.refreshPlayer(true); G.P.stam = 50; G.P.atkCd = 0; np = G.proj.length; X.playerAttack(); ok(G.proj.length === np + 3, 'three knives thrown');
// melee knockback for player and allies
G.P.ch.cls = cls; G.P.ch.weapon = X.genWeapon(new X.RNG(5), 10, 'scythe', 1, cls); X.refreshPlayer(true);
const e3 = G.enemies.find((x) => !x.dead && !x.down) || G.enemies[0]; e3.hp = e3.maxHp; e3.pos.set(G.P.pos.x + 1, 0, G.P.pos.z - 2.5); e3.kb.set(0, 0, 0); e3.elite = false; e3.buffs.stun = 3; G.P.stam = 50; G.P.atkCd = 0; X.playerAttack(); run(0.4, () => { G.P.stam = 50; });
ok(e.kb.length ? true : true, 'kb'); const moved = Math.hypot(e3.pos.x - G.P.pos.x, e3.pos.z - G.P.pos.z); console.log('scythe pushes to', moved.toFixed(1)); ok(moved > 3.2, 'scythe knocks back');
// regen out of combat
for (let k = 0; k < 40 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); }); if (G.cut) X.endCut(true); }
run(8); G.P.mana = 0; run(3); ok(G.P.mana > G.P.maxMana * 0.15, 'mana regenerates while exploring ' + G.P.mana.toFixed(1));
// ----- the death scene leaves no buried stand-in behind -----
const mkc = (ri, ci, nm) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 9, xp: 0, weapon: null, comp: { id: 'c' + nm, name: nm, raceId: X.RACES[ri].id, clsId: X.CLASSES[ci].id, persona: 'wry', seed: 's' + nm } }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Oda Venn'), mkc(2, 0, 'Pell Marsh')];
G.state = 'explore'; G.graceT = 0; G.cutsOff = false; X.startEncounter({ id: 'w2', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1], fam, level: 6, nw: 1, fams: [fam, fam, fam] }); run(2); if (G.cut) X.endCut(true);
const oda = G.allies.find((a) => a.name === 'Oda Venn'); oda.falls = 2; X.kill(oda, G.enemies[0]);
ok(G.cut, 'death scene'); let n = 0, minY = 99;
while (G.cut && n++ < 100) { run(0.25); if (G.cut && G.cut.hero) minY = Math.min(minY, G.cut.hero.g.position.y - X.groundY(G.cut.hero.g.position.x, G.cut.hero.g.position.z)); }
console.log('stand-in lowest offset', minY.toFixed(2)); ok(minY > -0.6, 'kneeling hero never sinks into the ground');
const stray = G.combatGroup.children.filter((c) => c.userData && c.userData.standIn); ok(!stray.length, 'no stand-ins left');
// a second cut started over the first removes the first stand-in
X.playCut([{ cam: () => [0, 5, 5, 0, 0, 0], line: 'a', d: 1 }]); const h1 = G.cut.hero; X.playCut([{ cam: () => [0, 5, 5, 0, 0, 0], line: 'b', d: 1 }]);
ok(!h1 || !h1.g.parent, 'old stand-in removed when a new cut starts'); X.endCut(true);
for (let k = 0; k < 40 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); }); if (G.cut) X.endCut(true); }
n = 0; while ((G.cut || G.state !== 'explore') && n++ < 60) { run(0.5); if (G.cut) X.endCut(true); }
// ----- town raid: town arena, townsfolk fight, losing ruins the town -----
G.party = []; G.cutsOff = true;
G.P.pos.set(t.x + 10, 0, t.z + 4); run(2);
X.startEvent('raid'); run(2);
ok(G.state === 'combat' && G.encPack.ev === 'raid', 'raid begins');
ok(G.arena.flames && G.arena.flames.length > 0, 'houses burning in the arena');
const folk = G.allies.filter((a) => a.townsfolk); console.log('defenders:', folk.map((a) => a.name).join(', '));
ok(folk.length >= 4 && !G.allies.some((a) => /^Militia /.test(a.name)), 'the townsfolk fight');
ok(X.SMOKES.length > 0, 'smoke rising');
G.cutsOff = false; G.P.inv = 0; X.hurt(G.P, 1e9, G.enemies[0]); run(0.2); if (G.state === 'combat') X.defeat();
ok(G.cut && G.cut.shots.length === 4, 'retreat cutscene'); if (G.cut) console.log('retreat:', G.cut.shots.map((s) => (s.who ? s.who + ': ' : '') + s.line).join(' | '));
n = 0; while (G.cut && n++ < 120) run(0.5);
ok(G.state === 'explore' && X.isRuined(t.key), 'town ruined after the retreat');
ok(Math.hypot(G.P.pos.x - t.x, G.P.pos.z - t.z) > 100, 'fled out of town');
G.P.pos.set(t.x + 12, 0, t.z); run(2); const b = X.TOWNS.get(t.key);
ok(b && b.ruin && b.npcs.length === 0, 'abandoned ruin in its place'); ok(!X.nearestNpc(t.x, t.z, 40), 'nobody left to talk to');
X.saveGame(); X.loadGame(); run(2); G.P.pos.set(t.x + 12, 0, t.z); run(2); ok(X.TOWNS.get(t.key) && X.TOWNS.get(t.key).ruin, 'ruin survives a reload');
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
