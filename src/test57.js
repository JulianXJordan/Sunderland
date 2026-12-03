const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0, built = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
ok(X.RACES.length === 28, 'races ' + X.RACES.length); ok(X.HAIRSTYLES.length >= 40, 'styles ' + X.HAIRSTYLES.length);
// every people, every beard, horn, marking and hairstyle builds
for (let r = 0; r < X.RACES.length; r++) {
  const race = X.RACES[r], base = X.heroOptsRC(race, X.CLASSES[r % X.CLASSES.length]);
  for (let v = 0; v < 6; v++) {
    const o = Object.assign({}, base, { name: 'T' + r + v, body: 0 });
    X.lookApply(o, { v: 2, bk: X.BODY_KEYS[(r + v) % X.BODY_KEYS.length], ht: v % 7, fr: v % 5, sk: X.skinPalette(race)[v % 3], ey: (r + v) % X.EYES.length, hk: (r * 6 + v) % X.HAIRSTYLES.length, hx: '#8a3a1e', bd: (r + v) % X.BEARDS.length, hn: v % X.HORNS.length, hc2: v % 6, mk: (r + v) % X.MARKS.length, bh: v % 3 }, race);
    try { const m = X.buildHumanoid(o); ok(m && m.g, 'model ' + race.id); built++; } catch (e) { fails++; console.log('FAIL build', race.id, v, e.message); }
  }
}
for (let i = 0; i < X.HAIRSTYLES.length; i++) { try { X.buildHumanoid(Object.assign(X.heroOptsRC(X.RACES[0], X.CLASSES[0]), { hairStyle: i, hood: false, armor: false })); } catch (e) { fails++; console.log('FAIL hair', i, e.message); } }
// creating a hero keeps the look in the save and the hero model uses it
X.SEL.race = X.RACES.findIndex((r) => r.id === 'minotaur'); X.SEL.cls = 0; X.SEL.ccRace = null; X.ccPanel(); X.SEL.bd = 6; X.SEL.ht = 5; X.SEL.mk = 1; X.SEL.ey = 4;
const L = X.selLook(); ok(L.v === 2 && L.bd === 6 && L.hn === 5, 'sel look ' + JSON.stringify(L));
X.startNewGame({ name: 'Bram', raceI: X.SEL.race, clsI: 0, seed: 'look' }); run(1);
ok(G.ext.look && G.ext.look.v === 2 && G.ext.look.bd === 6, 'look saved');
const o = X.heroOpts(G.P.ch); ok(o.beard === 6 && o.hornK === 5 && o.sc > 1.2, 'hero opts ' + o.beard + ' ' + o.hornK + ' ' + o.sc);
for (const t of ['body', 'hair', 'face', 'feat']) { require('./harness.js'); }
console.log('built', built, 'fails', fails);
{ const { X: X2 } = require('./harness.js'); let f = 0, m = 0; for (let i = 0; i < 200; i++) X2.sexOf({ name: 'N' + i, skin: '#c89a78' }) === 'f' ? f++ : m++; console.log('sex split', f, m); if (f < 70 || m < 70) console.log('FAIL sex split'); }
