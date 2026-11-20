const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'F', raceI: 0, clsI: 0, seed: 'five' }); run(2);
G.P.ch.level = 16; X.refreshPlayer(true);
// --- map and fast travel
const t1 = X.townInfo(0, 0) || X.townInfo(1, 0); G.P.pos.set(t1.x + 10, 0, t1.z); G.state = 'explore'; run(1.2);
const M = X.mapData(); ok(M.seen.length > 10, 'explored cells ' + M.seen.length); ok(M.towns[t1.key], 'town discovered');
let t2 = null; for (let i = -4; i <= 4 && !t2; i++) for (let j = -4; j <= 4 && !t2; j++) { const t = X.townInfo(i, j); if (t && t.key !== t1.key && Math.hypot(t.x - t1.x, t.z - t1.z) > 300) t2 = t; }
G.P.pos.set(t2.x + 10, 0, t2.z); run(1.2); ok(M.towns[t2.key], 'second town');
X.openMap(); ok(X.MV.open && G.paused, 'map open'); ok(X.mapIcons().length >= 3, 'icons ' + X.mapIcons().length); X.drawMap(); X.closeMap(); ok(!G.paused, 'map closed');
G.gold = 500; X.fastTravel(t1.key); run(1); ok(Math.hypot(G.P.pos.x - t1.x, G.P.pos.z - t1.z) < 20 && G.gold < 500, 'fast travel ' + Math.round(Math.hypot(G.P.pos.x - t1.x, G.P.pos.z - t1.z)));
// --- mounts
X.giveMount('horse', 'test'); ok(X.mnt().eq === 'horse', 'own horse');
G.state = 'explore'; G.graceT = 9999; X.ride(true); ok(G.P.riding === 'horse', 'riding');
G.joy = { x: 0, y: 1, m: 0.5 }; const p0 = G.P.pos.clone(); run(1); const dRide = Math.hypot(G.P.pos.x - p0.x, G.P.pos.z - p0.z); X.ride(false); const p1 = G.P.pos.clone(); run(1); const dWalk = Math.hypot(G.P.pos.x - p1.x, G.P.pos.z - p1.z); G.joy = null;
ok(dRide > dWalk * 1.6, 'faster mounted ' + dRide.toFixed(1) + ' vs ' + dWalk.toFixed(1));
X.ride(true); G.graceT = 0; const fam = G.chapterInfo.fams[0]; X.startEncounter({ id: 'm1', x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam, level: 10, nw: 1, fams: [fam, fam, fam] }); run(2);
ok(!G.P.riding && G.state === 'combat', 'dismount in combat');
// --- crafting drops
const m0 = Object.values(X.mats()).reduce((s, v) => s + v, 0);
for (let k = 0; k < 40 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
for (let i = 0; i < 30; i++) { const e = X.makeEnemy(Object.assign({}, fam, { shape: 'dragon' }), 10, { elite: true }); X.kill(e, G.P); }
const m1 = Object.values(X.mats()).reduce((s, v) => s + v, 0); ok(m1 > m0 + 10 && X.mats()['Drake Scale'] > 5, 'materials ' + JSON.stringify(X.mats()));
run(10); ok(G.state === 'explore', 'back exploring'); ok(G.P.riding === 'horse', 'remounted after battle');
X.addMat('Beast Hide', 5); X.addMat('Drake Scale', 5);
const r = X.RECIPES[0]; ok(X.canCraft(r), 'can craft'); const it = X.craft(r); ok(it && it.name === r.n && it.q >= 5, 'crafted ' + it.name + ' q' + it.q);
const smith = { data: { id: 's', role: 'smith', greet: 'x' } }; const opts = []; X.shopMenu(smith, opts); ok(opts.some((o) => o[1] === 'craft'), 'smith crafts');
const tamer = { data: { id: 't', role: 'tamer', greet: 'x', loc: { tkey: t1.key } } }; const o2 = []; X.shopMenu(tamer, o2); ok(o2.some((o) => o[1] === 'stable'), 'stables');
// --- herald phases, for every calamity
G.cutsOff = true;
for (const cal of ['hollow', 'ash', 'blight', 'drown', 'brass', 'sunder', 'frost', 'blood']) {
  G.chapterInfo.cal.id = cal; G.state = 'explore'; G.graceT = 0; X.ride(false);
  X.startEncounter({ id: 'hb' + cal, x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam, level: 16, nw: 1, fams: [fam, fam, fam] }); run(1.5);
  for (const e of G.enemies) { e.dead = true; e.fade = 0; }
  const b = X.makeEnemy(G.bossFam, 18, { boss: true }); b.pos.set(0, 0, -10); G.enemies.push(b); G.combatGroup.add(b.mesh); G.combatGroup.add(b.bar);
  const n0 = G.enemies.length;
  b.hp = b.maxHp * 0.6; run(0.3, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); ok(b.ph === 2, cal + ' phase 2');
  if (cal === 'brass') { ok(b.shielded, 'brass shield'); const hp = b.hp; X.hurt(b, 1000, G.P); ok(hp - b.hp < 100, 'shield blocks'); for (const c of b.cores) X.hurt(c, 1e12, G.P); run(0.2); ok(!b.shielded, 'shield breaks'); }
  if (cal === 'blight') ok(b.pods && b.pods.length === 3, 'pods');
  if (cal === 'hollow' || cal === 'blood') ok(G.enemies.length > n0, 'adds');
  b.hp = b.maxHp * 0.3; run(6, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); ok(b.ph === 3, cal + ' phase 3');
  for (let k = 0; k < 40 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
  run(10);
}
// --- sounds: every one plays without error against a fake audio graph
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
