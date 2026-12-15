const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'D', raceI: 0, clsI: 0, seed: 'mourning' }); run(1);
G.P.ch.level = 12; X.refreshPlayer(true);
const mkc = (ri, ci, nm, per) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 11, xp: 0, weapon: null, comp: { id: 'c' + nm, name: nm, raceId: X.RACES[ri].id, clsId: X.CLASSES[ci].id, persona: per, seed: 's' + nm } }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Ana Vey', 'cheerful'), mkc(2, 5, 'Bo Tarn', 'wry')];
const t = X.townInfo(0, 0) || X.townInfo(1, 0); G.P.pos.set(t.x + 120, 0, t.z);
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'd1', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1], fam, level: 8, nw: 1, fams: [fam, fam, fam] }); run(2);
const ana = G.allies.find((a) => a.name === 'Ana Vey'); ok(ana, 'ally in battle');
// fall once, revive with 2 potions at 35%
G.potions = 5; ana.inv = 0; X.kill(ana, G.enemies[0]); ok(ana.down && ana.falls === 1, 'down 1');
G.potCd = 0; X.useAllyPotion(); ok(!ana.down && G.potions === 3 && Math.abs(ana.hp / ana.maxHp - 0.35) < 0.01, 'revived for 2 potions at 35%');
G.potions = 1; X.kill(ana, G.enemies[0]); G.potCd = 0; X.useAllyPotion(); ok(ana.down && G.potions === 1, 'one potion is not enough');
G.potions = 2; G.potCd = 0; X.useAllyPotion(); ok(!ana.down && ana.falls === 2, 'revived again');
// third fall: gone for good, with a death scene
G.cutsOff = false; X.kill(ana, G.enemies[0]);
ok(ana.dead && ana.perma, 'permanent death'); ok(!G.party.some((c) => c.name === 'Ana Vey'), 'left the party');
ok(G.cut && G.cut.shots.length >= 4, 'death scene'); if (G.cut) console.log(G.cut.shots.map((s) => (s.who ? s.who + ': ' : '') + s.line).join(' | '));
let n = 0; while (G.cut && n++ < 80) run(0.5);
ok(X.fallenList().length === 1 && X.fallenList()[0].town === t.key, 'buried near ' + X.fallenList()[0].tname);
// win the battle: funeral
for (let k = 0; k < 40 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); }); if (G.state !== 'combat') break; if (G.cut) X.endCut(true); }
ok(G.state === 'victory', 'won');
n = 0; while (!G.cut && n++ < 40) run(0.5);
ok(G.state === 'explore' && !G.inArena, 'funeral happens after the battle, back in the world');
ok(G.cut && G.cut.shots.some((s) => /Here lies Ana Vey/.test(s.line)), 'funeral'); if (G.cut) console.log('funeral:', G.cut.shots.map((s) => (s.who ? s.who + ': ' : '') + s.line).join(' | ').slice(0, 500));
const gk = [...G.graveMeshes.values()][0]; ok(gk && Math.hypot(G.P.pos.x - gk.x, G.P.pos.z - gk.z) < 7, 'standing at the headstone');
ok(Math.hypot(gk.x - t.x, gk.z - t.z) < 45, 'grave beside ' + t.name);
const mourn = G.scene.children.filter((c) => c.children && c.children.length && Math.hypot(c.position.x - gk.x, c.position.z - gk.z) < 6 && c !== (G.cut.hero && G.cut.hero.g)); console.log('figures at the grave', mourn.length); ok(mourn.length >= G.party.length, 'party gathered round');
n = 0; while (G.cut && n++ < 80) run(0.5); run(4);
ok(G.state === 'explore', 'back to exploring ' + G.state);
// tombstone in the town
G.P.pos.set(t.x + 10, 0, t.z); run(1.5); ok(G.graveMeshes.size === 1, 'tombstone built');
const gm = [...G.graveMeshes.values()][0]; G.P.pos.set(gm.x + 1, 0, gm.z); run(1);
// survives save/load and the next battle doesn't bring her back
X.saveGame(); X.loadGame(); run(1); ok(X.fallenList().length === 1 && !G.party.some((c) => c.name === 'Ana Vey'), 'still gone after reload');
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
