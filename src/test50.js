const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0, n = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const warn = console.warn; let warned = 0; console.warn = (...a) => { warned++; warn(...a); };
for (const s of ['beast', 'crawler', 'wisp', 'serpent', 'ooze', 'dragon', 'kraken', 'skeleton', 'eyehand', 'eyeball', 'brute', 'avian', 'humanoid']) for (let seed = 1; seed < 7; seed++) {
  const fam = { shape: s, col: '#6a4a3a', acc: '#ff8a30', sc: 1, seed, hp: 1, dmg: 1, el: 'fire', n: s };
  try { const m = X.buildMonster(fam, 1, new X.RNG(seed)); for (const k of ['melee', 'slam', 'shoot', 'charge', 'leap']) { m.akind = k; m.atk = 0.6; for (let i = 0; i < 10; i++) X.animateModel(m, i / 30, 1, 1 / 30); m.atk = 0; m.fol = 0.5; for (let i = 0; i < 10; i++) X.animateModel(m, i / 30, 0, 1 / 30); m.fol = 0; } ok(m.g && m.parts, s); n++; } catch (e) { fails++; console.log('FAIL', s, seed, e.message); }
}
ok(!warned, 'builder fell back ' + warned);
console.log('creatures ' + n); console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
