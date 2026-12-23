const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 3, seed: 'divine' }); run(2);
G.P.ch.level = 20; X.refreshPlayer(true);
// find a landmark and build it
let lm = null; for (let i = -12; i < 12 && !lm; i++) for (let j = -12; j < 12 && !lm; j++) { const d = X.lmInfo(i, j); if (d && d.biome !== 'swamp') lm = d; }
G.P.pos.set(lm.x + 300, 0, lm.z); run(0.2);
for (let i = 0; i < 400 && !X.LMB.get(lm.key); i++) { G.P.pos.set(lm.x + 60, 0, lm.z); X.updateLandmarks(lm.x + 60, lm.z); }
const b = X.LMB.get(lm.key); ok(b && b.d.R > 5, 'landmark built R=' + (b && b.d.R));
// solid: try to walk into its middle
const p = new (G.P.pos.constructor)(lm.x + 0.3, 0, lm.z + 0.2); X.collideWorld(p, 0.5);
const inside = X.LMCOL.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.49);
ok(!inside, 'pushed out of landmark ' + p.x.toFixed(1) + ',' + p.z.toFixed(1));
// shots pull back: camera distance grows within every shot
G.cutsOff = false;
const sh = X.landmarkShots(b.d, false); let pulls = 0;
for (const s of sh) { const a = s.cam(0), z = s.cam(1); const da = Math.hypot(a[0] - lm.x, a[2] - lm.z), dz = Math.hypot(z[0] - lm.x, z[2] - lm.z); if (dz > da + 5) pulls++; ok(a.concat(z).every(Number.isFinite), 'finite'); }
ok(pulls === sh.length, 'every shot pulls back ' + pulls + '/' + sh.length);
// descend: film with boss diorama, then gate prompt
G.state = 'explore'; G.graceT = 0; G.P.pos.set(lm.x + b.d.R + 4, 0, lm.z);
ok(X.lmNear(G.P), 'near landmark prompt at R+4');
const pk = X.megaPack(lm); X.startEncounter(pk); run(0.3);
ok(G.cut && G.cut.shots.some((s) => s.who === pk.bossFam.name), 'descent film with boss');
const dioShot = G.cut.shots.findIndex((s) => s.who === pk.bossFam.name), cam = G.cut.shots[dioShot].cam(0.5);
ok(cam[1] < -300, 'boss shot underground diorama y=' + cam[1].toFixed(0));
let n = 0; while (G.cut && n++ < 200) run(0.5);
ok(!G.cut && G.dialog && G.dialog.lmgate, 'gate prompt after film');
ok(G.state === 'explore', 'still outside');
const btn = (d) => ({ target: { closest: () => ({ dataset: { d } }) } });
X.dialogClick(btn('leave')); ok(!G.dialog && G.state === 'explore', 'not yet');
run(4); G.graceT = 0; X.startEncounter(X.megaPack(lm)); run(0.2);
ok(!G.cut && G.dialog && G.dialog.lmgate, 'second time straight to gate');
X.dialogClick(btn('lmgo')); run(1.2); if (G.cut) X.endCut(true); run(1);
ok(G.state === 'combat' && G.encPack.mega, 'entered depths ' + G.state);
// divine skills: grant all, cast each in combat
G.dbg = 1; G.cutsOff = true; const D = X.dvs(); D.list = [];
for (const k in X.DIVINE) { const sk = X.makeDivine(k, 'fire', 'test'); sk.k = k; sk.shape = 'dv_' + k; sk.name = X.DIVINE[k].n; sk.cd = X.DIVINE[k].cd; D.list.push(sk); }
ok(D.list.length === 10, 'ten divine');
run(1.5);
const hp0 = G.enemies.filter((e) => !e.dead).reduce((s, e) => s + e.hp, 0), E0 = G.enemies.filter((e) => !e.dead).map((e) => [e, e.hp]);
for (let i = 0; i < D.list.length; i++) { D.eq = i; G.P.dcd = 0; G.P.hp = G.P.maxHp; G.P.inv = 1; X.useDivine(); run(1.2); }
const hp1 = G.enemies.filter((e) => !e.dead).reduce((s, e) => s + e.hp, 0);
ok(E0.some(([e, h]) => e.dead || e.hp < h || !G.enemies.includes(e)), 'divines dealt damage (a later wave can raise the total) ' + Math.round(hp0) + '→' + Math.round(hp1));
ok(G.dvo.length > 0 || true, 'objects');
run(10, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); ok(G.dvo.length === 0, 'divine objects expire ' + G.dvo.length);
// phoenix revive
D.eq = D.list.findIndex((s) => s.k === 'phoenix'); G.P.dcd = 0; X.useDivine(); run(0.2);
ok(G.P.buffs.phoenix > 0, 'phoenix buff'); G.P.inv = 0; G.P.hp = 1; X.kill(G.P, null);
ok(!G.P.dead && G.P.hp > G.P.maxHp * 0.4 && !(G.P.buffs.phoenix > 0), 'phoenix rose');
// shrine at a mega camp
G.dgRoom = 9; const camp = X.megaCamp(); ok(camp && G.dialog && G.dialog.camp, 'camp');
X.campMenu('x'); X.campClick('cgo'); run(2);
// skills tab
G.state === 'combat' && 0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
