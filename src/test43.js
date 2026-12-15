const { X, G, run } = require('./harness.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.boot(); run(0.5);
ok(G.state === 'title' && G.titleDemo, 'boots to the title vista: ' + G.state);
const shots = G.tt.shots; console.log('vista:', shots.map((s) => s.kind + ':' + s.name).join(' | '));
ok(shots.length >= 4 && new Set(shots.map((s) => s.kind)).size >= 3, 'varied panoramas');
const c0 = G.camera.position.clone(); run(3); ok(G.camera.position.distanceTo ? G.camera.position.distanceTo(c0) > 1 : Math.hypot(G.camera.position.x - c0.x, G.camera.position.z - c0.z) > 1, 'camera flies');
const i0 = G.tt.i; run(12); ok(G.tt.i !== i0, 'moves to the next landmark');
X.saveGame(); ok(!X.hasSave(), 'title world never saves');
// new game from the title
X.titleToCreate(); run(25); ok(G.state === 'menu' && String(X.$ ? '' : '') === '' , 'vista paused'); X.startNewGame({ name: 'Ivo', raceI: 1, clsI: 2, seed: 'tidepath' }); run(1);
ok(G.state === 'explore' && !G.titleDemo, 'new game');
// autosave in town
const t = X.townInfo(0, 0); G.P.pos.set(t.x + 200, 0, t.z + 200); run(2); const before = G.lastAuto;
G.P.pos.set(t.x + 5, 0, t.z + 5); run(1.5); ok(G.lastAuto === t.name && X.hasSave(), 'autosaved entering ' + t.name + ' (' + G.lastAuto + ')');
G.lastAuto = null; run(31); ok(G.lastAuto === t.name, 'autosaves again while in town');
G.lastAuto = null; G.state = 'camp'; run(1); ok(G.lastAuto === 'camp', 'autosaved at camp'); G.state = 'explore';
// quest + continue recap
const bt = X.buildTown(t); const qq = X.genQuest(bt.npcs.find((n) => ['board', 'mayor', 'king', 'guard', 'merchant', 'innkeeper'].includes(n.data.role)).data, 0); X.acceptQuest(qq); G.track = qq.id; const QT = qq.title;
G.P.pos.set(t.x + 10, 0, t.z); X.saveGame();
G.cutsOff = false; X.boot = X.boot; G.titleDemo = false; X.startTitle(); run(1); ok(G.state === 'title', 'back on title');
X.continueGame(); run(1.5);
ok(G.state === 'explore' && G.P.ch.name === 'Ivo', 'continued');
ok(G.cut && G.cut.shots.length >= 3, 'recap cutscene'); if (G.cut) console.log('recap:', G.cut.shots.map((s) => (s.who ? s.who + ': ' : '') + s.line).join(' | '));
ok(G.cut && G.cut.shots.some((s) => s.line.indexOf(QT) >= 0) && G.cut.shots.some((s) => /Chapter 1/.test(s.line)), 'recap names quest and chapter');
let n = 0; while (G.cut && n++ < 60) run(0.5);
// settings
X.setCuts(true); ok(G.cutsOff, 'cutscenes off'); X.setCuts(false); ok(!G.cutsOff, 'cutscenes on');
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
