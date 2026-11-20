const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0, n = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
for (let r = 0; r < X.RACES.length; r++) for (let c = 0; c < X.CLASSES.length; c += 3) {
  X.SEL.race = r; X.SEL.cls = c; X.SEL.hs = (r * 5 + c) % 18; X.SEL.hc = c % 4; X.SEL.body = 0; X.SEL.name = 'Pv' + r;
  try { const m = X.buildHumanoid(X.cpvOpts()); m.idle = 'proud'; for (let i = 0; i < 60; i++) X.animHuman(m, i / 30, 0, 1 / 30); ok(m.g && m.g.children.length, 'model ' + r + ':' + c); n++; } catch (e) { fails++; console.log('FAIL', r, c, e.message); }
}
console.log('previews ' + n); console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
