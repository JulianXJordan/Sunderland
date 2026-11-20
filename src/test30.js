const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// signatures for every class
for (let ci = 0; ci < X.CLASSES.length; ci++) { const k = X.genKit('s' + ci, X.RACES[0], X.CLASSES[ci]); ok(k[0].sig && X.SHAPES[k[0].shape], 'sig ' + X.CLASSES[ci].id); if (ci < 8) console.log(X.CLASSES[ci].arch, '→', k[0].name, k[0].shape, k[0].mods.join('+')); }
for (const a in X.PASSIVE) ok(X.ARCH[a].d.includes(X.PASSIVE[a][0]), 'passive text ' + a);
for (const c in X.HERALD_BY_CAL) ok(X.HERALD_BY_CAL[c].length >= 10, 'herald lines ' + c);
for (const c in X.CAL_NARR) ok(X.CAL_NARR[c].length >= 5, 'narr ' + c);
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'depth' });
run(2);
ok(G.P.kit[0] && G.P.kit[0].sig, 'player has signature');
// bosses take their titles' shape
const t = G.chapterInfo.herald.title; X.bossStyle(G.bossFam); console.log('herald', G.chapterInfo.herald.full, '→', G.bossFam.shape, G.bossFam._deco);
ok(G.bossFam._deco, 'boss decorated');
for (const nm of ['Heart of X', 'Maw of X', 'Dreamer of X', 'First Warden of X', 'Sovereign of X']) { const f = { id: 'dgboss', name: nm, shape: 'beast', sc: 1.7, col: '#553344', acc: '#ff4466', seed: 9, hp: 1, dmg: 1 }; const e = X.makeEnemy(f, 20, { boss: true }); ok(e && e.mesh, 'boss built ' + nm); console.log(nm, f.shape, f._deco); }
// fight a few times with passives
G.cutsOff = true;
for (let i = 0; i < 3; i++) { const e = G.enemies; }
// landmark film
G.cutsOff = false;
let lm = null; for (let i = 0; i < 400 && !lm; i++) { const cx = (i % 20) - 10, cz = Math.floor(i / 20) - 10; const d = X.lmInfo ? X.lmInfo(cx, cz) : null; if (d) lm = d; }
if (lm) { const sh = X.landmarkShots(lm, false); ok(sh.length >= 3 && sh.every((s) => s.cam(0.5).every(Number.isFinite)), 'landmark shots'); console.log(sh.map((s) => s.line).join(' | ').slice(0, 300)); }
const cs = X.chapterCut(); ok(cs.length >= 4, 'chapter cut ' + cs.length);
// play landmark cut via discovery
G.P.pos.set(lm.x + 50, 0, lm.z); G.cut && X.endCut(true);
for (let i = 0; i < 60 && !G.cut; i++) run(0.2);
ok(G.cut, 'landmark discovery cut'); if (G.cut) X.endCut(true);
// mega descent film then arena
const pk = X.megaPack(lm); G.state = 'explore'; G.graceT = 0; X.startEncounter(pk); run(0.5);
ok(G.cut && G.state === 'explore', 'descent film'); X.endCut(true); run(0.2); ok(G.dialog && G.dialog.lmgate, 'gate'); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'lmgo' } }) } }); run(2);
ok(G.state === 'combat', 'went down ' + G.state); if (G.cut) { console.log('mega cut', G.cut.shots.map((s) => s.who).join(',')); X.endCut(true); }
run(5);
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
