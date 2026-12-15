const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'E', raceI: 0, clsI: 0, seed: 'events' }); run(2);
G.P.ch.level = 12; X.refreshPlayer(true);
const click = (a) => X.dialogClick({ target: { closest: () => ({ dataset: { d: a } }) } });
const killAll = () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !e.crystal) X.hurt(e, 1e12, G.P); };
const finish = () => { let k = 0; while (G.state !== 'explore' && k++ < 200) { run(0.5); if (G.cut) X.endCut(true); } };
for (const kind of Object.keys(X.EVENTS)) {
  G.state = 'explore'; G.graceT = 0; G.dialog = null;
  if (kind === 'raid') { const t = X.townInfo(0, 0) || X.townInfo(1, 0); G.P.pos.set(t.x + 20, 0, t.z); } else G.P.pos.set(900, 0, 900);
  G.cutsOff = false; X.startEvent(kind); run(0.3);
  ok(G.cut && G.cut.shots.length >= 4, kind + ' intro film'); if (G.cut && kind === 'undead') console.log(G.cut.shots.map((s) => (s.who ? s.who + ': ' : '') + s.line).join(' | '));
  let n = 0; while (G.cut && n++ < 80) run(0.5);
  G.cutsOff = true;
  if (kind === 'hunt') { ok(G.dialog && G.dialog.evask, 'hunt asks'); click('evgo'); }
  run(2); if (G.cut) X.endCut(true); run(1);
  ok(G.state === 'combat' && G.encPack.ev === kind, kind + ' battle ' + G.state);
  const p = G.encPack, gold0 = G.gold;
  if (kind === 'undead') { ok(G.waves.length === 3 && G.waves.every((w) => w.length === 20), 'three waves of 20'); ok(G.allies.some((a) => a.ward), 'survivor'); const sk = G.enemies.filter((e) => e.fam.shape === 'skeleton'); ok(sk.length === 20, 'twenty skeletons ' + sk.length); const W = p.wardAt; const qs = new Set(sk.map((e) => (e.pos.x > W.x ? 1 : 0) + (e.pos.z > W.z ? 2 : 0))); ok(qs.size === 4, 'surrounded on all sides'); }
  if (kind === 'rift') { const cr = G.enemies.filter((e) => e.crystal); ok(cr.length === 4, 'four crystals'); run(8, () => { G.P.inv = 1; }); ok(G.enemies.filter((e) => !e.dead && !e.crystal).length > 4, 'endless spawns'); for (const c of cr) X.hurt(c, 1e12, G.P); run(1); ok(G.state === 'victory' || G.enemies.every((e) => e.dead), 'rift closes'); }
  if (kind === 'raid') ok(G.allies.filter((a) => a.townsfolk).length >= 4, 'townsfolk defenders');
  if (kind === 'hunt') ok(G.enemies.some((e) => e.colossal) && G.allies.filter((a) => /Hunter/.test(a.name)).length === 3, 'colossal + hunters');
  if (kind === 'children') ok(G.allies.filter((a) => a.ward).length === 3, 'three children');
  if (kind === 'caravan') ok(G.allies.some((a) => a.wagon), 'wagon');
  if (kind === 'ritual') { ok(G.enemies.filter((e) => e.ritual).length === 3 && p.ritT > 0, 'ritualists + timer'); run(52, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); ok(G.enemies.some((e) => e.fam.id === 'ev_horror' && !e.dead), 'horror summoned'); }
  for (let k = 0; k < 200 && G.state === 'combat'; k++) run(0.5, killAll);
  ok(G.state === 'victory' && !p.evFailed, kind + ' won ' + G.state + ' failed ' + p.evFailed + ' wave ' + G.waveI + '/' + G.waves.length + ' ' + G.cut);
  finish(); ok(G.gold > gold0, kind + ' rewarded');
}
// failure: the survivor dies
G.state = 'explore'; G.graceT = 0; G.P.pos.set(900, 0, 900); X.startEvent('undead'); run(2.5);
const w = G.allies.find((a) => a.ward); ok(w, 'ward'); if (w) { w.inv = 0; X.hurt(w, 1e12, G.enemies[0]); run(0.2); }
ok(G.encPack.evFailed && G.state === 'victory', 'failed when survivor falls'); const g0 = G.gold; finish(); ok(G.gold === g0, 'no reward on failure');
ok(X.evState().done === 7, 'done count ' + X.evState().done);
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
