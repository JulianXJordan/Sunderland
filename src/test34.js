const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'cine' }); run(2);
G.P.ch.level = 20; X.refreshPlayer(true);
const mkc = (ri, ci, nm) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 19, xp: 0, weapon: null, comp: { id: 'c' + nm, name: nm, raceId: X.RACES[ri].id, clsId: X.CLASSES[ci].id, persona: 'cheerful', seed: 's' + nm } }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Ana'), mkc(2, 5, 'Bo')];
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 'c1', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1, 2], fam, level: 18, nw: 1, fams: [fam, fam, fam] }); run(2);
G.cutsOff = false; if (G.cut) X.endCut(true);
ok(G.state === 'combat', 'combat');
const kinds = { transform: { shape: 'transform', el: 'fire', name: 'Ember Shape', mods: [], tier: 2, power: 1, cd: 20, res: 'mana', cost: 0 },
  special: { shape: 'nova', el: 'void', name: 'Crypt Nova', mods: [], tier: 2, power: 2, cd: 10, res: 'mana', cost: 0, special: true },
  divine: null };
const D = X.dvs(); D.list = [X.makeDivine('x', 'fire', 'test')]; D.eq = 0;
for (const k of ['transform', 'special', 'divine']) {
  G.P.inv = 1; G.P.hp = G.P.maxHp;
  if (k === 'divine') { G.P.dcd = 0; X.useDivine(); } else X.castSkill(G.P, kinds[k], null, null);
  ok(G.cut && G.cut.shots.length >= 2, k + ' cine started');
  if (G.cut) console.log(k, G.cut.shots.map((s) => (s.who ? s.who + ': ' : '') + s.line).join(' | '));
  let n = 0; while (G.cut && n++ < 100) run(0.25, () => { G.P.inv = 1; });
  ok(!G.cut, k + ' cine ended');
  if (k === 'transform') ok(G.P.buffs.form > 0, 'transform applied after cine');
  if (k === 'divine') ok(G.dvo.length > 0 || G.allies.some((a) => a.kind === 'minion'), 'divine applied');
}
// special shows once per battle
X.castSkill(G.P, kinds.special, null, null); ok(!G.cut, 'special second time no cine');
// skip mid-wind-up still casts
G.P.buffs.form = 0; X.castSkill(G.P, kinds.transform, null, null); ok(G.cut, 'cine 2'); X.endCut(true); ok(G.P.buffs.form > 0, 'skip still casts');
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
