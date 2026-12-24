// Addendum 12 step 2: the Depths stair, evading, wars, raid crashes, the broken voice, the Chronicle of rivals
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 6; G.P.ch.level = 20; X.refreshPlayer(true);
const fams = G.chapterInfo.fams;
const R = X.dhMeet('iron'); R.lastApp = 0;
X.dvs().list = [{ k: 'pyrewall', shape: 'dv_pyrewall', name: 'Pyrewall', base: 'Pyrewall', el: 'fire', mods: [], tier: 1, power: 1.6, cd: 40, res: 'none', cost: 0, divine: true, from: 'test' }];
const dg = () => ({ id: 'dgX', kind: 'dungeon', mega: true, dg: { key: 'kx', name: 'The Test Depths' }, rooms: 30, level: 20, fams, seed: 7, bossFam: fams[0], theme: 'plains', x: G.P.pos.x + 8, z: G.P.pos.z });
// floor 1 never; deeper floors roll
G._dhForceFloor = true; G._dgRun = 1; G.dgRoom = 0; let pk = dg();
X.startEncounter(pk); run(1); if (G.cut) X.endCut(true); run(0.5);
chk(G.state === 'combat' && G.encPack.mega && !G._dhDun, 'floor 1: they never wait on the first stair');
X.leaveArena(); G.state = 'explore';
G.dgRoom = 3; pk = dg(); X.startEncounter(pk); run(1); if (G.cut) X.endCut(true); run(0.5);
for (let k = 0; k < 60 && !(G.dialog && G.dialog.dhStair); k++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !e.dhFid) X.kill(e, G.P); });
const A = G.dialog && G.dialog.dhStair;
chk(A && G.dgRoom >= 1 && A.four.length === 4 && A.four.every((e) => e.arrive > 100), 'the floor\'s fight ends first; then they are found holding the stair, idle');
chk(/Face them/.test(els.dopts.innerHTML) && /Turn back/.test(els.dopts.innerHTML), 'facing them is a choice');
// evade
const apps0 = R.apps; X.dialogClick({ target: { closest: () => ({ dataset: { d: 'dhrun' } }) } }); run(1);
chk(R.flags.fled && R.apps === apps0 && R.lastApp === 6 && G.state !== 'combat', 'turning back: evaded, remembered, and the cooldown applies');
chk(X.dvs().list.length === 1, 'the relic stays where it lives');
// once per Depths run
G.state = 'explore'; R.lastApp = 0; G.dgRoom = 4; X.startEncounter(pk); run(1); if (G.cut) X.endCut(true); run(0.5);
chk(!G._dhDun, 'at most one appearance per Depths run');
X.leaveArena(); G.state = 'explore';
// face them
G._dgRun = 2; G.dgRoom = 5; R.lastApp = 0; pk = dg(); X.startEncounter(pk); run(1); if (G.cut) X.endCut(true); run(0.5);
for (let k = 0; k < 60 && !(G.dialog && G.dialog.dhStair); k++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !e.dhFid) X.kill(e, G.P); });
const B = G.dialog.dhStair; X.dialogClick({ target: { closest: () => ({ dataset: { d: 'dhgo' } }) } });
chk(B.four.every((e) => e.arrive <= 0.5), 'faced: they come down off the stair');
const two = B.four.slice(0, 2); for (const e of two) X.kill(e, G.P); run(0.3);
chk(!B.live && R.wins >= 1, 'two of the four down: they withdraw, and it counts');
run(3); chk(G.enemies.every((e) => !e.dhFid) && G.state !== 'dead', 'and the stair is clear');
X.leaveArena(); G.state = 'explore'; G._dhForceFloor = false;
// war: the four lead the enemy host
const wp = { id: 'warX', enc: 'war', fid: 'iron', fid2: 'crown', level: 20, nw: 2, fams, seed: 3, x: G.P.pos.x + 8, z: G.P.pos.z };
const s = X.warSides(wp); const foe = s[1]; X.dhMeet(foe);
const W = X.buildSpecialWaves(wp); chk(W[1].filter((x) => x.hero && x.hero.dark).length >= 1 && W[1].some((x) => x.hero && x.hero.fid === foe && x.level === 23), 'war: the chosen four lead the enemy host');
chk(/lead the enemy host/.test(X.specialBanner(wp)[1]), 'and the banner says so before you engage');
// raid crash
G.chapter = 9; R.lastApp = 0; G._dhForceRaid = true; G.state = 'explore';
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key);
const rp = { id: 'ev:raid:9', enc: 'ev_raid', ev: 'raid', level: 20, x: t.x, z: t.z, comp: [0], fam: fams[0], fams, nw: 2, tkey: key, tname: t.name, mustered: true };
X.startEncounter(rp); run(1); if (G.cut) X.endCut(true); run(0.5);
chk(G._dhAmb && G._dhAmb.venue === 'raid', 'a raid can be crashed by a third faction\'s four');
run(0.5); G._dhAmb.t = 19.8; run(1.6, () => { G.P.hp = G.P.maxHp; }); chk(G._dhAmb && G._dhAmb.phase === 'fight', 'they arrive at the raid\'s midpoint');
X.leaveArena(); G.state = 'explore'; G._dhForceRaid = false;
// the broken voice
G.chapter = 30; X.ext().realm = { slain: ['g0'] };
chk(/statute/.test(X.dhLine('amb', { fid: 'crown' })) && /say nothing/.test(X.dhLine('amb', { fid: 'veil' })), 'after a god falls, the mask cracks in each faction\'s shape');
// codex
chk(/The Dark Heroes/.test(X.codexHtml()) && /Severer/.test(X.codexHtml()), 'the Chronicle keeps the rivals');
console.log('TEST99', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
