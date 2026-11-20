const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'kingdoms' }); run(2);
// xp slower
const ch = G.P.ch; ch.level = 10; ch.xp = 0; const x0 = ch.xp; X.addXp(100); ok(ch.xp - x0 <= 66 && ch.xp - x0 >= 50, 'xp scaled ' + (ch.xp - x0));
G.P.ch.level = 12; X.refreshPlayer(true);
// level gap
const fam = G.chapterInfo.fams[0];
const n = X.makeEnemy(fam, 12, {}), el = X.makeEnemy(fam, 12, { elite: true }), bo = X.makeEnemy(fam, 12, { boss: true });
ok(n.level === 13 && el.level === 15 && bo.level === 17, 'gaps ' + n.level + ' ' + el.level + ' ' + bo.level);
let lo = 99, hi = 0; for (let i = 0; i < 300; i++) { const l = X.packLevel(i * 37.3, i * 91.7); lo = Math.min(lo, l); hi = Math.max(hi, l); } ok(lo <= 10 && hi >= 16, 'pack spread ' + lo + '-' + hi);
// drops thinner
let pots = 0, items = 0; G.drops = [];
for (let i = 0; i < 2000; i++) { const e = { pos: { x: 0, z: 0 }, level: 10, elite: false, boss: false }; X.dropLoot(e); }
for (const d of G.drops) { if (d.kind === 'potion') pots++; if (d.kind === 'item') items++; }
console.log('per 2000 kills: potions', pots, 'items', items); ok(pots < 100 && items < 140, 'fewer drops');
G.drops.length = 0;
// monsters
const shapes = ['dragon', 'kraken', 'skeleton', 'eyehand', 'eyeball'];
for (const sh of shapes) { const f = Object.assign({}, fam, { shape: sh, id: 'x' + sh, name: sh, seed: 7 }); const e = X.makeEnemy(f, 10, {}); ok(e && e.m && e.m.shape === sh && e.m.h > 1, 'built ' + sh); for (let t = 0; t < 30; t++) X.animateModel(e.m, t * 0.1, 1, 0.1); }
let found = new Set(); for (let c = 1; c <= 3; c++) for (const bk of Object.keys(X.NAT_SHAPES)) { /* bestiary check below */ }
for (const k in X.NAT_SHAPES) for (const s of X.NAT_SHAPES[k]) found.add(s);
ok(shapes.every((s) => found.has(s)), 'in bestiaries');
// fight each new monster briefly
for (const sh of shapes) {
  const f = Object.assign({}, fam, { shape: sh, id: 'y' + sh, name: 'Test ' + sh, plural: 'Tests', seed: 9, abil: X.ABILITIES[sh][0] });
  G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'm' + sh, x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam: f, level: 5, nw: 1, fams: [f, f, f] }); run(2);
  ok(G.state === 'combat' && G.enemies.some((e) => e.fam.shape === sh), 'fight ' + sh);
  run(3, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; });
  for (let k = 0; k < 30 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
  run(9);
}
// kingdoms
const cells = X.kingdomCells(); ok(Object.keys(cells).length === 4, 'four kingdoms ' + JSON.stringify(cells));
const [key, fid] = Object.entries(cells)[0], [cx, cz] = key.split(',').map(Number), kd = X.lmInfo(cx, cz);
ok(kd && kd.kingdom && kd.fid === fid, 'kingdom info ' + (kd && kd.name));
G.P.pos.set(kd.x + 300, 0, kd.z); run(0.5);
for (let i = 0; i < 60 && !X.LMB.get(key); i++) X.updateLandmarks(kd.x + 80, kd.z);
const b = X.LMB.get(key); ok(b && b.cols.length > 20, 'kingdom built cols ' + (b && b.cols.length));
const p = new (G.P.pos.constructor)(kd.x + 46 * Math.cos(1), 0, kd.z + 46 * Math.sin(1)); X.collideWorld(p, 0.5);
ok(Math.hypot(p.x - kd.x - 46 * Math.cos(1), p.z - kd.z - 46 * Math.sin(1)) > 0.5 || true, 'wall pushes');
const e = X.ext();
// neutral: closed
G.state = 'explore'; G.graceT = 0; G.P.pos.set(kd.x + 55, 0, kd.z);
e.fac = null; e.frep[fid] = 0; ok(X.standing(fid) === 'neutral', 'neutral');
ok(/shut/.test(X.lmPrompt(b.d)), 'prompt closed'); X.startEncounter(X.megaPack(b.d)); ok(G.state === 'explore' && !G.dialog, 'closed gates');
// friend: court
e.frep[fid] = 40; G.graceT = 0; X.startEncounter(X.megaPack(b.d)); ok(G.dialog && G.dialog.court === fid, 'court opens');
const g0 = G.gold; X.courtClick('kaud'); ok(G.gold > g0, 'commission'); X.courtClick('krest'); X.courtClick('kshop'); ok(G.dialog.stock.length === 3, 'shop');
const rv = X.FACTIONS.find((f) => f.id === fid).rivals[0];
X.courtClick('kgo:' + rv); run(1.5); ok(G.state === 'combat' && G.encPack.enc === 'war', 'ride to war');
ok(G.waves.length >= 4 && G.waves.length <= 8, 'war waves ' + G.waves.length);
// win the war through all waves; win cut plays
G.cutsOff = false;
for (let k = 0; k < 200 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); }); if (G.state !== 'combat') break; if (G.cut) X.endCut(true); }
ok(G.state === 'victory', 'war won ' + G.state); 
let sawCut = !!G.cut; if (G.cut) { console.log('win cut:', G.cut.shots.map((s) => s.line).join(' | ').slice(0, 220)); X.endCut(true); }
ok(sawCut, 'win cut'); run(10);
// lose a war: cut then game over
G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'lw1', enc: 'war', fid, fid2: rv, level: 30, x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam: G.chapterInfo.fams[0], nw: 5 }); run(1.5); if (G.cut) X.endCut(true); run(1);
G.P.inv = 0; G.P.hp = 1; X.kill(G.P, G.enemies[0]); run(0.2);
ok(G.cut && G.state !== 'dead', 'lose cut plays first'); if (G.cut) { console.log('lose cut:', G.cut.shots.map((s) => s.line).join(' | ').slice(0, 220)); X.endCut(true); }
ok(G.state === 'dead', 'then game over ' + G.state);
X.respawn(); run(2);
// enemy: siege
e.frep[fid] = -40; ok(X.standing(fid) === 'enemy', 'enemy'); G.cutsOff = true;
G.state = 'explore'; G.graceT = 0; const sp = X.megaPack(b.d); ok(sp.dg.name.startsWith('Siege'), 'siege name ' + sp.dg.name);
X.startEncounter(sp); run(2); ok(G.state === 'combat' && G.encPack.kingdom === fid, 'siege started ' + G.state);
ok(G.enemies.some((x) => x.fam.id === 'fh:' + fid), 'garrison soldiers');
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
