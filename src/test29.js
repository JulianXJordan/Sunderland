const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
G.cutsOff = false;
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'cuts' });
run(1); ok(G.cut && G.cut.shots.length >= 3, 'chapter intro playing ' + (G.cut && G.cut.shots.length));
// const pos0 = G.P.pos.x; run(2, () => { G.mouse && (G.mouse.l = true); }); ok(G.cut, 'still in cut');
const pos0 = G.P.pos.x; run(2, () => { G.mouse && (G.mouse.l = true); }); ok(G.cut, 'still in cut'); G.mouse.l = false;
let shotsSeen = new Set(); run(80, () => { if (G.cut) shotsSeen.add(G.cut.i); });
ok(!G.cut && shotsSeen.size >= 3, 'intro finished by itself, shots ' + shotsSeen.size);
G.P.ch.level = 14; X.refreshPlayer(true);
const mkc = (ri, ci, nm) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 13, xp: 0, weapon: null, comp: { id: 'c' + nm, name: nm, raceId: X.RACES[ri].id, clsId: X.CLASSES[ci].id, persona: 'wry', grudge: 'I lost my brother to it. I would like to see them pay for it.', seed: 's' + nm } }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Ana'), mkc(2, 5, 'Bo')];
const fams = G.chapterInfo.fams, base = (o) => Object.assign({ x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1], fam: fams[0], level: 14, nw: 1 }, o);
for (const pk of [{ id: 'cw', enc: 'war', fid: 'crown', fid2: 'veil', nw: 2 }, { id: 'cd', enc: 'dark', fid: 'iron' }, { id: 'cc', enc: 'colossus', level: 34 }]) {
  if (G.cut) X.endCut(true); let w8 = 0; while (G.state !== 'explore' && w8++ < 30) { run(0.5); if (G.cut) X.endCut(true); }
  G.state = 'explore'; G.graceT = 0; X.startEncounter(base(pk)); run(1);
  ok(G.state === 'combat' && G.cut, pk.enc + ' cut started');
  const n = G.cut ? G.cut.shots.length : 0, lines = G.cut ? G.cut.shots.filter((s) => s.line).map((s) => (s.who || 'narr') + ': ' + s.line) : [];
  console.log(pk.enc, n, '|', lines.slice(0, 3).join(' || ').slice(0, 300));
  const hp = G.P.hp; run(3); ok(G.P.hp === hp && G.cut, 'frozen during cut');
  X.endCut(true); ok(!G.cut, 'skipped');
  for (let k = 0; k < 40 && G.state === 'combat'; k++) run(1, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
  ok(G.state === 'victory', pk.enc + ' won'); run(8);
}
// camp
G.state = 'explore'; for (const [k, p] of Array.from(G.packs)) X.removePack(p); G.P.hp = 5;
G.bag = [X.genItem(new X.RNG(4), 14, 'torso', 2, G.party[0].cls)];
X.enterCamp(); run(1.5);
ok(G.state === 'camp' && G.allies.length === 2, 'in camp ' + G.state);
ok(G.P.hp === G.P.maxHp, 'healed');
ok(G.dialog && G.dialog.campfire, 'camp menu');
X.campfireClick('cp:0'); X.campfireClick('ct:0'); ok(X.cdata(G.party[0]).bond >= 1, 'bond');
X.campfireClick('cx:0'); X.campfireClick('cgive:0'); ok(X.cdata(G.party[0]).gear.torso, 'gave armour');
X.campfireClick('cq:0'); const d = X.cdata(G.party[0]); ok(d.cq === 1, 'oath taken');
d.prog = 999; X.campfireClick('cq:0'); ok(d.done.length === 1, 'oath fulfilled');
X.campfireClick('cfire'); run(0.5); ok(G.cut, 'fireside scene'); run(40); ok(!G.cut && G.dialog, 'back to menu after scene');
X.campfireClick('cleave'); run(2);
ok(G.state === 'explore' && !G.inArena, 'left camp ' + G.state);
console.log('fails', fails); process.exit(fails ? 1 : 0);
