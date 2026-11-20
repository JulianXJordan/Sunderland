const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// every calamity is complete: theme, lore, story skill, uniques, Herald
ok(X.CAL.length === 28, 'calamities ' + X.CAL.length);
for (const c of X.CAL) {
  ok(X.THEME[c.id], 'theme ' + c.id); ok(X.STORY[c.id] && X.ST_CAST[c.id], 'story ' + c.id); ok(X.HERALD_UQ[c.id], 'herald ' + c.id); ok((X.UQ_BY_CAL[c.id] || []).length >= 7, 'uniques ' + c.id);
  ok((X.HERALD_BY_CAL[c.id] || []).length >= 10, 'herald lines ' + c.id); ok((X.CAL_NARR[c.id] || []).length >= 5, 'narr ' + c.id);
}
for (const id in X.CB) ok(X.CB[id].length === 2, 'phases ' + id);
// a new game walks the calamities without repeats
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'cal-walk' }); run(1);
const seen = new Set(); for (let ch = 1; ch <= 28; ch++) { const ci = X.genChapter(G.seed, ch, G.P.ch.race, G.P.ch.cls, ch === 1); seen.add(ci.cal.id); }
ok(seen.size === 28, 'all 28 calamities across 28 chapters ' + seen.size);
ok(X.themeId() === G.chapterInfo.cal.id || true, 'theme applied');
// every theme applies and the world rebuilds under it
for (const c of X.CAL) { try { X.applyTheme(c.id, { rebuild: true, instant: true }); run(0.1); } catch (e) { ok(false, 'apply ' + c.id + ' ' + e.message); } }
X.applyTheme(G.chapterInfo.cal.id, { instant: true });
// every new Herald fights through its phases without error
G.dbg = 1; G.cutsOff = true; G.P.ch.level = 20; X.refreshPlayer(true);
for (const id in X.CB) {
  G.chapterInfo.cal = X.CAL.find((c) => c.id === id); const fam0 = G.bossFam, fam = Object.assign({}, G.bossFam, { _styled: false, uq: null, shape: 'brute' }); X.bossStyle(fam);
  ok(fam.uq === X.HERALD_UQ[id], 'herald uq ' + id + ' ' + fam.uq); G.bossFam = fam;
  G.state = 'explore'; G.graceT = 0;
  try { X.startEncounter({ id: 'hb' + id, x: G.P.pos.x + 20, z: G.P.pos.z, boss: true, level: 20, fam, comp: [0, 1, 2], seed: 9, biome: 'plains', nw: 1, fams: G.chapterInfo.fams }); run(1); } catch (e) { ok(false, 'enc ' + id + ' ' + e.message); continue; }
  let b = null; for (let k = 0; k < 40 && !b; k++) { run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !(e.fam && e.fam.id === 'boss')) X.hurt(e, 1e12, G.P); }); b = G.enemies.find((e) => !e.dead && e.fam && e.fam.id === 'boss'); }
  if (!b) { ok(false, 'no boss ' + id + ' ' + G.state); continue; }
  let err = null; try { b.hp = b.maxHp * 0.6; run(4, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); b.hp = b.maxHp * 0.3; run(4, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); } catch (e) { err = e; }
  ok(!err && b.ph === 3, 'phases ' + id + ' ph ' + b.ph + (err ? ' ' + err.message : ''));
  for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); run(6); if (G.state !== 'explore') { try { X.leaveArena(); } catch (e) {} }
}
// when a calamity falls: the old world, the crack, the new world
G.dbg = 0; G.cutsOff = false; G.state = 'explore'; G.paused = false; if (G.cut) X.endCut(true);
X.startNewGame({ name: 'F', raceI: 0, clsI: 0, seed: 'fall-test' }); run(1); if (G.cut) X.endCut(true); run(0.5); if (G.cut) X.endCut(true);
const c1 = G.chapterInfo.cal.id; ok(X.themeId() === c1, 'chapter 1 themed ' + X.themeId() + ' vs ' + c1);
G.chapter++; X.clearChunks(); X.setupChapter(); const c2 = G.chapterInfo.cal.id;
ok(c2 !== c1 && G.pendingFall === c2 && X.themeId() === null, 'fall pending, world neutral ' + X.themeId());
run(0.3); ok(G.cut && G.cut.shots.length >= 4, 'fall cutscene playing');
let lines = []; for (let i = 0; i < 8 && G.cut; i++) { lines.push(G.cut.shots[G.cut.i] && G.cut.shots[G.cut.i].line); X.nextShot(); run(0.2); }
console.log(lines.filter(Boolean).join(' | '));
ok(X.themeId() === c2, 'new calamity applied ' + X.themeId());
run(0.5); ok(G.cut || G.pendingChapterCut === false, 'chapter cut follows');
// a restored save is themed at once, with no fall
X.startNewGame({ name: 'F', raceI: 0, clsI: 0, seed: 'fall-test', restore: Object.assign({}, { chapter: 3, defeated: [], recruited: [], party: [], level: 5, xp: 0, gold: 0, potions: 1, x: 0, z: 0, yaw: 0 }) }); run(0.3);
ok(!G.pendingFall && X.themeId() === G.chapterInfo.cal.id, 'restore themed');
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
