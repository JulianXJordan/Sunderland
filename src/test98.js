// Addendum 12 step 1: the record, offices and successors, the boss intrusion, the Severing Rite, the trail
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 3; G.P.ch.level = 20; X.refreshPlayer(true);
// nothing exists until the first meeting
chk(!X.dhRec('veil'), 'an unmet four is only a rumour');
const fams = G.chapterInfo.fams;
const dp = { id: 'dkp1', enc: 'dark', fid: 'veil', x: G.P.pos.x + 8, z: G.P.pos.z, level: 23, nw: 1, fam: fams[0], fams, comp: [0], seed: 4 };
X.startEncounter(dp); run(1); if (G.cut) X.endCut(true); run(0.5);
const R = X.dhRec('veil'); chk(R && R.met === 3 && R.apps === 1 && R.members.length === 4, 'the first engagement wakes the record');
const four = G.enemies.filter((e) => e.dhFid === 'veil');
chk(four.length === 4 && four.every((e) => e.dhOffice >= 0), 'the four in the field carry their offices (' + four.map((e) => e.name).join(', ') + ')');
chk(X.darkHeroAt('veil', 1, 10).name === X.darkHeroes('veil', 10)[1].name, 'originals keep today\'s seeded identity');
// kill the Whisper: dead for good; a successor the chapter after
const wh = four.find((e) => e.dhOffice === 1); X.kill(wh, G.P);
chk(!R.members[1].alive && R.members[1].diedCh === 3, 'a death is written to the record');
for (const e of G.enemies) if (!e.dead) X.kill(e, G.P); run(3); if (G.state === 'victory') { G.lootT = 0; run(2); }
for (const i of [0, 2, 3]) { R.members[i].alive = true; R.members[i].diedCh = null; } // the others withdrew
X.dhAnoint(); chk(!R.members[1].alive, 'no successor in the same chapter (mourning)');
G.chapter = 4; X.dhAnoint(); chk(R.members[1].alive && R.members[1].gen === 1 && R.members[1].name !== R.members[1].lastName && /the Whisper$/.test(R.members[1].name), 'the chapter after: a successor takes the office (' + R.members[1].name + ')');
// successor cap
R.members[0].alive = false; R.members[0].diedCh = 4; R.members[3].alive = false; R.members[3].diedCh = 4; G.chapter = 5; X.dhAnoint();
chk(R.succ === 2 && (R.members[0].alive !== R.members[3].alive) && R.members.some((m) => m.vacant), 'two successors per run, then the office stays empty');
chk(X.dhLiving('veil', 10).length === 3, 'a short-handed four appears short-handed');
// the boss intrusion
G.state = 'explore'; G.chapter = 7; R.lastApp = 0;
X.dvs().list = [{ k: 'starfall', shape: 'dv_starfall', name: 'Starfall', base: 'Starfall', el: 'void', mods: [], tier: 1, power: 1.6, cd: 50, res: 'none', cost: 0, divine: true, from: 'test' }];
X.setHeroW(2); G._dhForce = true; for (const k in (G.P.ch.gear || {})) delete G.P.ch.gear[k]; X.refreshPlayer(true); // no gear procs (Avenger, Last Stand) in the rite's arithmetic
const bp = G.bossPack;
X.startEncounter(bp); run(1); if (G.cut) X.endCut(true); run(0.5);
chk(!G._dhAmb, 'at two wounds the boss venue does not roll');
X.leaveArena(); G.state = 'explore'; X.setHeroW(0);
X.startEncounter(G.bossPack); run(1); if (G.cut) X.endCut(true); run(0.5);
const A = G._dhAmb; chk(A && A.fid === 'veil' && A.target === 'starfall', 'the intrusion is decided at the fight\'s start, the prize named');
let boss = null; for (let k = 0; k < 120 && !(boss = G.enemies.find((e) => e.boss && !e.dead)); k++) run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !e.boss && !e.dhFid) X.kill(e, G.P); }); chk(boss && A.phase === 'wait', 'the boss enters; the four are still waiting'); boss.ph = 1;
run(5, () => { G.P.hp = G.P.maxHp; }); chk(A.phase === 'wait', 'never in the opening');
run(17, () => { G.P.hp = G.P.maxHp; if (boss) boss.hp = boss.maxHp; });
chk(A.phase === 'fight' && A.four.length === 3 && A.four.every((e) => e.third), 'by 20 s they arrive — announced, telegraphed, the living three');
const sev = A.four.find((e) => e.dhOffice === R.severer);
chk(sev, 'the Severer is among them');
// the rite: hero under 30%, Severer close
const holdLow = () => { G.potions = 0; G.P.mana = 0; G.P.res = 0; G.P.hp = G.P.maxHp * 0.25; G.P.atk = 0; G.mouse.l = G.mouse.r = false; if (boss) { boss.hp = boss.maxHp; boss.atk = 0; } for (const e of A.four) { e.atk = 0; } sev.pos.set(G.P.pos.x + 3, 0, G.P.pos.z); };
run(0.6, holdLow); chk(sev.rite, 'below 30%, within 7 m: the rite begins');
X.hurt(sev, 1, G.P); chk(!sev.rite && A.breaks === 1, 'any hit breaks it');
run(0.5, holdLow); chk(sev.rite && sev.rite.t < 1, 'a broken rite starts again from nothing');
run(6.5, holdLow);
chk(!X.dvs().list.some((s) => s.k === 'starfall') && R.carrying && R.carrying.k === 'starfall', 'six unbroken seconds: the relic is severed');
chk(!A.live && G.enemies.every((e) => !e.dhFid), 'they withdraw at once');
chk((X.ext().severed || []).some((s) => s.k === 'starfall' && !s.back), 'the severed mark records who has it');
X.leaveArena(); G.state = 'explore';
// the carrying Severer casts it, and dies holding it: the relic comes back
G.chapter = 9; G._dhForce = false;
X.startEncounter(Object.assign({}, dp, { id: 'dkp2' })); run(1); if (G.cut) X.endCut(true); run(0.5);
const s2 = G.enemies.find((e) => e.dhFid === 'veil' && e.dhOffice === R.severer);
chk(s2 && s2.dvSk && s2.dvSk.k === 'starfall', 'the Severer fields your star');
X.kill(s2, G.P); for (const e of G.enemies) if (!e.dead) X.kill(e, G.P); run(3);
chk(X.dvs().list.some((s) => s.k === 'starfall') && !R.carrying && R.flags.avenged, 'killed holding it: the relic is taken back');
// canon
G.canonWorld = true; chk(!X.dhRec('crown'), 'canon worlds keep the old four');
console.log('TEST98', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
