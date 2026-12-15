const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'Q', raceI: 2, clsI: 7, seed: 'questy2' }); run(1);
G.graceT = 9999;
const click = (a) => X.dialogClick({ target: { closest: () => ({ dataset: { d: a } }) } });
const city = X.townInfo(1, 0); G.P.pos.set(city.x + 60, 0, city.z + 5); G.state = 'explore'; run(2);
const cb = X.TOWNS.get(city.key); ok(cb, 'city');
// how many quests are on offer now, and which kinds
const seen = {}; let total = 0;
for (const n of cb.npcs) { const mx = X.qmaxFor(n.data); total += mx; for (let i = 0; i < mx; i++) { const q = X.genQuest(n.data, i); seen[q.type] = (seen[q.type] || 0) + 1; } }
console.log('quests available in city', total, JSON.stringify(seen));
ok(X.NEWQ.every((t) => seen[t]), 'all new kinds appear ' + X.NEWQ.filter((t) => !seen[t]));
// complete one of each new kind through the real dialog, with the turn-in film
const board = cb.npcs.find((n) => n.data.role === 'board') || cb.npcs.find((n) => n.data.role === 'mayor');
const done = new Set(); G.cutsOff = false;
for (const n of cb.npcs) for (let i = 0; i < X.qmaxFor(n.data) && done.size < 8; i++) {
  const q0 = X.genQuest(n.data, i); if (!X.NEWQ.includes(q0.type) || done.has(q0.type)) continue;
  G.qn[n.data.id] = i; G.quests = G.quests.filter((x) => x.giverId !== n.data.id);
  G.P.pos.set(n.x + 2, 0, n.z); G.state = 'explore'; X.openDialog(n); click('qoffer'); click('qaccept'); click('leave');
  const q = G.quests.find((x) => x.giverId === n.data.id); if (!q) { ok(false, 'accepted ' + q0.type); continue; }
  ok(q.type === q0.type, 'same type'); const tgt = X.questTarget(q);
  if (q.spots) { for (const s of q.spots) { G.P.pos.set(s.x, 0, s.z); X.updatePickups(0.1); if (G.state !== 'explore') { G.state = 'explore'; X.leaveArena(); } } }
  if (q.type === 'investigate') { ok(q.stage === 2 && G.camps.get(q.packId), 'culprit camp'); }
  if (['rescue', 'defend', 'wanted', 'investigate'].includes(q.type)) {
    const c = G.camps.get(q.packId); ok(c, 'camp ' + q.type);
    if (c) { G.P.pos.set(c.x, 0, c.z); G.state = 'explore'; G.graceT = 0; X.startEncounter(c); run(1.5); if (G.cut) X.endCut(true);
      ok(G.state === 'combat', 'fight ' + q.type); if (q.type === 'defend') ok(G.waves.length === 4, 'defend 4 waves'); if (q.type === 'wanted') ok(G.waves.some((w) => w.some((s) => s.hero)), 'outlaw gang');
      for (let k = 0; k < 120 && G.state === 'combat'; k++) { run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); }); if (G.cut && G.state === 'combat') X.endCut(true); }
      if (G.cut) X.endCut(true); run(10); if (G.cut) X.endCut(true); G.graceT = 9999; }
  }
  if (q.type === 'trophy') { for (let k = 0; k < q.need; k++) { const f = G.chapterInfo.fams[0], e = X.makeEnemy(f, 5, { elite: true }); X.kill(e, G.P); } }
  ok(q.ready, 'ready ' + q.type + ' ' + X.progressText(q));
  const g0 = G.gold; G.state = 'explore'; G.P.pos.set(n.x + 2, 0, n.z); X.openDialog(n); click('qturn');
  ok(G.gold > g0, 'paid ' + q.type); ok(G.cut && G.cut.shots.length >= 3, 'turn-in film ' + q.type);
  if (G.cut) { console.log(q.type, '→', G.cut.shots.map((s) => s.who + ': ' + s.line).join(' | ').slice(0, 260)); let k = 0; while (G.cut && k++ < 80) run(0.5); }
  ok(G.dialog && !G.cut, 'dialog back after film'); click('leave');
  done.add(q.type);
}
ok(done.size === 8, 'did all 8: ' + [...done]);
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
