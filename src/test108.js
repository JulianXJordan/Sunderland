// Addendum 16 §12.4 / §13.6: the chokepoint, held; the intrusion, staged — films over Addendum 12's moments, outcomes untouched
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 6; G.P.ch.level = 20; X.refreshPlayer(true);
const fams = G.chapterInfo.fams;
const R = X.dhMeet('iron'); R.lastApp = 0;
X.dvs().list = [{ k: 'pyrewall', shape: 'dv_pyrewall', name: 'Pyrewall', base: 'Pyrewall', el: 'fire', mods: [], tier: 1, power: 1.6, cd: 40, res: 'none', cost: 0, divine: true, from: 'test' }];
const dg = () => ({ id: 'dgX', kind: 'dungeon', mega: true, dg: { key: 'kx', name: 'The Test Depths' }, rooms: 30, level: 20, fams, seed: 7, bossFam: fams[0], theme: 'plains', x: G.P.pos.x + 8, z: G.P.pos.z });
const toStair = () => { for (let k = 0; k < 60 && !(G.dialog && G.dialog.dhStair) && !G._dhfWait; k++) run(0.5, () => { G.P.hp = G.P.maxHp; if (G.cut) return; for (const e of G.enemies) if (!e.dead && !e.dhFid) X.kill(e, G.P); }); };
// films on: the stair is staged, then the same choice
G._dhForceFloor = true; G._dgRun = 1; G.dgRoom = 3; let pk = dg(); X.startEncounter(pk); run(1); if (G.cut) X.endCut(true); run(0.5);
G.cutsOff = false; G._dhfStair = 0;
for (let k = 0; k < 60 && !G._dhfStair; k++) run(0.5, () => { G.P.hp = G.P.maxHp; if (G.cut) return; for (const e of G.enemies) if (!e.dead && !e.dhFid) X.kill(e, G.P); });
chk(G._dhfStair === 1 && G.cut, 'the four are found on film before the choice');
const lines = G.cut.shots.map((s) => s.line);
chk(G.cut.shots.length === 7 && lines.slice(1, 5).every((l) => l && l.length > 6), 'a held shot, each of the four names themselves, the declaration, the way back (' + G.cut.shots.length + ' shots)');
chk(/Pyrewall/.test(lines[5]), 'the declaration names the target skill, to the hero\'s face');
chk(!(G.dialog && G.dialog.dhStair), 'the choice waits for the film');
X.endCut(true); run(0.2);
chk(G.dialog && G.dialog.dhStair && /Face them/.test(els.dopts.innerHTML) && /Turn back/.test(els.dopts.innerHTML) && G.paused, 'skipped: the same refusable choice, exactly as Addendum 12 offers it');
const A = G.dialog.dhStair; chk(A.four.every((e) => e.arrive > 100), 'they still hold the stair, idle, until faced');
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'dhrun' } }) } }); run(1);
chk(R.flags.fled && G.state !== 'combat', 'turning back still works from the film\'s end');
X.leaveArena && G.state === 'combat' && X.leaveArena(); G.state = 'explore'; G._dhForceFloor = false;
// films off: no film, Addendum 12 unchanged
G.cutsOff = true; G._dhfStair = 0; G._dgRun = 2; G.dgRoom = 5; R.lastApp = 0; R.flags.fled = false; G._dhForceFloor = true; pk = dg(); X.startEncounter(pk); run(1); run(0.5);
for (let k = 0; k < 60 && !(G.dialog && G.dialog.dhStair); k++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !e.dhFid) X.kill(e, G.P); });
chk(!G._dhfStair && G.dialog && G.dialog.dhStair, 'with cuts off, the stair is the plain Addendum 12 dialog');
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'dhgo' } }) } }); for (const e of G.enemies) X.kill(e, G.P); run(3); if (G.state === 'victory') { G.lootT = 0; run(2); }
X.leaveArena(); G.state = 'explore'; G._dhForceFloor = false;
// the intrusion
G.chapter = 9; R.lastApp = 0; G._dhForce = true; G.cutsOff = true; X.setHeroW && X.setHeroW(0);
X.startEncounter(G.bossPack); run(1); if (G.cut) X.endCut(true); run(0.5);
G.cutsOff = false; G._dhfIntr = 0; const AM = G._dhAmb;
let boss = null; for (let k = 0; k < 120 && !(boss = G.enemies.find((e) => e.boss && !e.dead)); k++) run(0.5, () => { G.P.hp = G.P.maxHp; if (G.cut) return; for (const e of G.enemies) if (!e.dead && !e.boss && !e.dhFid) X.kill(e, G.P); });
for (let k = 0; k < 60 && !G._dhfIntr; k++) run(0.5, () => { G.P.hp = G.P.maxHp; if (boss) boss.hp = boss.maxHp; });
chk(G._dhfIntr === 1 && G.cut && AM.phase === 'fight', 'the intrusion breaks the boss fight with its own film');
const L2 = G.cut.shots.map((s) => s.line);
chk(G.cut.shots.length === 3 && /horn/i.test(L2[0]) && /Pyrewall/.test(L2[2]), 'the horn on the boss, the door the arena does not have, the Severer\'s declaration naming the prize');
X.endCut(true); run(0.3); chk(G.state === 'combat' && AM.four.length >= 1 && !G.cut, 'the fight resumes with the four in it');
G._dhForce = false; G.cutsOff = true;
console.log('TEST108', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
