const { X, G } = require('./harness.js');
X.boot();
const kinds = ['melee','shoot','cast','slam','thrust','charge','leap','fuse','whirl','ring','summon','heal'];
function finite(n, path) {
  const bad = [];
  (function f(o, p) {
    const v = [o.position && o.position.x, o.position && o.position.y, o.position && o.position.z, o.rotation && o.rotation.x, o.rotation && o.rotation.y, o.rotation && o.rotation.z, o.scale && o.scale.x, o.scale && o.scale.y, o.scale && o.scale.z];
    if (v.some((x) => x !== undefined && !Number.isFinite(x))) bad.push(p);
    (o.children || []).forEach((c, i) => f(c, p + '/' + i));
  })(n, path);
  return bad;
}
let fails = 0, frames = 0;
const rng = new X.RNG('t10');
const shapes = ['humanoid', 'brute', 'beast', 'crawler', 'wisp', 'serpent', 'avian', 'ooze'];
for (let seed = 0; seed < 40; seed++) for (const shape of shapes) {
  const fam = { shape, col: '#556677', acc: '#ffaa33', sc: 1, seed: seed * 7 + 1, hp: 1, dmg: 1, el: 'fire', name: 'X' };
  const m = X.buildMonster(fam, 1, new X.RNG('f' + seed));
  for (const kind of kinds) {
    X.beginWind(m, kind);
    for (let i = 0; i < 20; i++) { m.atk = i / 19; X.animateModel(m, i * 0.05, i % 2, 0.05); frames++; }
    X.endWind(m, kind);
    for (let i = 0; i < 40; i++) { X.animateModel(m, 1 + i * 0.05, 0.5, 0.05); frames++; }
    const b = finite(m.g, 'm');
    if (b.length) { fails++; console.log('NaN', shape, kind, b.slice(0, 3)); }
  }
}
// heroes: every class
for (const cls of X.CLASSES) {
  const race = X.RACES[cls.i % X.RACES.length];
  const ch = { race, cls, name: 'H', level: 5 };
  const m = X.buildHumanoid(X.heroOpts(ch));
  for (const kind of kinds) {
    X.quickSwing(m, kind);
    for (let i = 0; i < 40; i++) { X.animateModel(m, i * 0.03, 0.3, 0.03); frames++; }
    const b = finite(m.g, 'h'); if (b.length) { fails++; console.log('NaN hero', cls.n, kind, b.slice(0, 3)); }
  }
}
console.log('frames', frames, 'fails', fails, 'ALL DONE');
process.exit(fails ? 1 : 0);
