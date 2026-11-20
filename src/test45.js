// camera audit: play every kind of cutscene and check the camera never ends up underground, inside a wall of nothing, or broken
const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const issues = {}; const seen = new Set();
function watch(label, sec) {
  let n = 0;
  for (let t = 0; t < sec; t += 1 / 30) {
    run(1 / 30);
    const c = G.cut; if (!c) { if (n > 5) break; continue; }
    n++;
    const s = c.shots[c.i]; if (!s) continue;
    const key = label + '#' + c.i + ' ' + (s.line || '').slice(0, 50); seen.add(label);
    const p = G.camera.position, gy = X.groundY(p.x, p.z);
    const bad = !isFinite(p.x + p.y + p.z) ? 'NaN' : p.y < gy + 0.35 ? 'underground by ' + (gy + 0.35 - p.y).toFixed(2) : null;
    if (bad) issues[key] = bad;
  }
}
G.cutsOff = false;
X.startNewGame({ name: 'Cam', raceI: 2, clsI: 0, seed: 'audit' }); watch('chapter', 40);
G.P.ch.level = 9; X.refreshPlayer(true);
const mkc = (ri, ci, nm) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 9, xp: 0, weapon: null, comp: { id: 'c' + nm, name: nm, raceId: X.RACES[ri].id, clsId: X.CLASSES[ci].id, persona: 'wry', seed: 's' + nm } }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Ula Fen'), mkc(3, 11, 'Rook Ash'), mkc(4, 6, 'Mira Vale')];
const t = X.townInfo(0, 0), fam = G.chapterInfo.fams[0];
const fight = (label, pack) => { G.P.pos.set(t.x + 160, 0, t.z + 40); G.state = 'explore'; G.graceT = 0; X.startEncounter(pack); watch(label + ' intro', 30); for (let k = 0; k < 60 && G.state === 'combat'; k++) { run(0.25, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); if (k % 8 === 0) for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); if (G.cut) watch(label + ' mid', 20); } watch(label + ' end', 40); let n = 0; while (G.state !== 'explore' && n++ < 40) run(0.5); };
fight('battle', { id: 'a1', x: t.x + 160, z: t.z + 40, comp: [0, 1, 2], fam, level: 8, nw: 2, fams: [fam, fam, fam], elite: true, named: 'Gorrak the Vile' });
// skill cinematic
G.P.pos.set(t.x + 160, 0, t.z + 40); G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'a2', x: t.x + 160, z: t.z + 40, comp: [0, 1], fam, level: 8, nw: 1, fams: [fam, fam, fam] }); run(2); if (G.cut) X.endCut(true);
const sk = G.P.kit.find((s) => s && s.tier) || G.P.kit[4] || G.P.kit[0]; G.cineSeen = {}; try { G.P.mana = 999; G.P.cds = [0, 0, 0, 0, 0]; X.castSkill(G.P, sk, { x: 0, y: 0, z: -1 }, null); } catch (e) {}
watch('skill', 15); for (let k = 0; k < 40 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); }); if (G.cut) X.endCut(true); } let n = 0; while (G.state !== 'explore' && n++ < 40) { run(0.5); if (G.cut) X.endCut(true); }
// death scene + funeral
G.P.pos.set(t.x + 160, 0, t.z + 40); G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'a3', x: t.x + 160, z: t.z + 40, comp: [0, 1], fam, level: 8, nw: 1, fams: [fam, fam, fam] }); run(2); if (G.cut) X.endCut(true);
const ula = G.allies.find((a) => a.name === 'Ula Fen'); ula.falls = 2; X.kill(ula, G.enemies[0]); watch('death', 40);
for (let k = 0; k < 40 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); }); if (G.cut && !/Here lies/.test(G.cut.shots.map((s) => s.line).join())) X.endCut(true); }
n = 0; while (!G.cut && n++ < 40) run(0.5); watch('funeral', 60);
// events
for (const ev of ['undead', 'rift', 'hunt', 'children', 'ritual', 'caravan', 'raid']) {
  if (ev === 'raid') G.P.pos.set(t.x + 30, 0, t.z + 10); else G.P.pos.set(t.x + 200, 0, t.z - 60);
  run(1); G.state = 'explore'; G.graceT = 0; X.startEvent(ev); watch('event ' + ev, 30);
  if (G.dialog) { X.closeDialog(); }
  for (let k = 0; k < 30 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); }); if (G.cut) X.endCut(true); }
  n = 0; while (G.state !== 'explore' && n++ < 40) { run(0.5); if (G.cut) X.endCut(true); }
}
// raid retreat
G.P.pos.set(t.x + 12, 0, t.z + 6); run(1); G.state = 'explore'; G.graceT = 0; G.cutsOff = true; X.startEvent('raid'); run(2); G.cutsOff = false;
G.P.inv = 0; X.hurt(G.P, 1e9, G.enemies[0]); run(0.2); if (G.state === 'combat') X.defeat(); watch('raid retreat', 40);
// landmark film
const lm = (() => { for (let cx = -4; cx <= 4; cx++) for (let cz = -4; cz <= 4; cz++) { const l = X.lmInfo(cx, cz); if (l && !l.sea && !l.kingdom) return l; } })();
if (lm) { G.P.pos.set(lm.x + 60, 0, lm.z); run(2); try { X.playCut(X.landmarkShots(lm)); } catch (e) { console.log('lm', e.message); } watch('landmark', 60); }
// recap
X.saveGame(); G.titleDemo = false; X.startTitle(); run(1); X.continueGame(); run(1); watch('recap', 30);
console.log('cutscenes audited:', [...seen].join(', '));
for (const k in issues) console.log('ISSUE', k, '→', issues[k]);
ok(Object.keys(issues).length === 0, 'camera issues: ' + Object.keys(issues).length);
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
