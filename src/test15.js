const { X, G, run, flush } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'T', raceI: 1, clsI: 11, seed: 'seedN' });
let fails = 0, kinds = new Set();
for (const shape of ['serpent', 'avian', 'ooze']) for (const abil of X.MSTAT && ({ serpent: ['ranged', 'leaper', 'charger'], avian: ['ranged', 'charger', 'leaper'], ooze: ['exploder', 'summoner', 'healer'] })[shape]) {
  const fam = { id: 'fx', name: shape + abil, plural: 'x', shape, abil, el: 'fire', col: '#667788', acc: '#ffaa44', hp: 1, dmg: 1, spd: 4, sc: 1, seed: 5 };
  G.chapterInfo.fams[0] = fam;
  G.state = 'explore'; G.graceT = 0; G.world.visible = true;
  X.startEncounter({ id: 'n' + shape + abil, x: 0, z: 0, level: 6, fam, comp: [0, 0, 0, 0], elite: false, seed: 7 }); flush();
  try { run(14, () => { G.P.hp = G.P.maxHp; }); } catch (e) { fails++; console.log('threw', shape, abil, e.stack.split('\n').slice(0, 3).join('|')); }
  for (const e of G.enemies) { const m = e.m; const bad = []; (function f(o) { for (const k of ['x', 'y', 'z']) if (o.position && !Number.isFinite(o.position[k])) bad.push('p'); for (const k of ['x', 'y', 'z']) if (o.rotation && !Number.isFinite(o.rotation[k])) bad.push('r'); (o.children || []).forEach(f); })(m.g); if (bad.length) { fails++; console.log('NaN', shape, abil); } }
  for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e6, G.P);
  run(6, () => { G.P.hp = G.P.maxHp; });
  G.state = 'explore';
}
console.log('done fails', fails);
process.exit(fails ? 1 : 0);
