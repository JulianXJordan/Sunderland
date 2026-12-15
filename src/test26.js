const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'life', body: 3 }); run(2);
ok(G.P.ch.body === 3, 'body saved on char');
// body types
const a = X.buildHumanoid({ skin: '#d8a878', cloth: '#445566', rid: 'human', body: 0 }), b = X.buildHumanoid({ skin: '#d8a878', cloth: '#445566', rid: 'human', body: 3 });
ok(a.bodyType !== b.bodyType && a.body.scale.x !== b.body.scale.x, 'body types differ ' + a.bodyType + ' ' + b.bodyType);
ok(Math.abs(b.parts.head.scale.x * b.body.scale.x - (b.sc)) < 1e-6, 'head keeps its size');
// idles
const seen = new Set();
for (const idle of ['stoic', 'cheerful', 'grim', 'scholar', 'proud', 'wry', 'devout', 'feral', 'nervous', 'weary']) {
  const m = X.buildHumanoid({ skin: '#d8a878', cloth: '#445566', rid: 'human', idle }); m.idleP = 1;
  for (let i = 0; i < 80; i++) X.animateModel(m, 3 + i * 0.016, 0, 0.016);
  seen.add([m.parts.head.rotation.x, m.parts.head.rotation.y, m.parts.head.rotation.z, m.upper.rotation.x].map((v) => v.toFixed(3)).join(','));
  ok(m.idle === idle, 'idle set ' + idle);
}
ok(seen.size >= 9, 'distinct idle poses ' + seen.size);
// bestiary
const f1 = X.biomeFams('forest'), f2 = X.biomeFams('swamp');
ok(f1.length === 6 && f2.length === 6, 'six each'); ok(f1[3].name !== f2[3].name, 'biomes differ: ' + f1[3].name + ' / ' + f2[3].name);
const n1 = f1.map((f) => f.name).join('|');
G.chapterInfo = Object.assign({}, G.chapterInfo, { n: G.chapterInfo.n + 1 });
const n2 = X.biomeFams('forest').map((f) => f.name).join('|');
ok(n1.split('|').slice(3).join() !== n2.split('|').slice(3).join(), 'natives change with chapter');
console.log(n1); console.log(n2);
for (const f of X.biomeFams('ash').concat(X.biomeFams('tundra'))) { const m = X.buildMonster(f, 1, new X.RNG(3)); ok(m && m.g, 'built ' + f.name); for (let i = 0; i < 20; i++) X.animateModel(m, i * 0.05, 1, 0.05); }
let nat = 0, tot = 0; for (const [k, p] of G.packs) { tot++; if (p.fam.native) nat++; ok(p.fams.length === 3, 'pack fams'); }
console.log('packs', tot, 'native-led', nat);
ok(X.bestiaryHtml().length > 100, 'bestiary html');
// faction oath
G.P.ch.level = 9; G.ext.frep = { iron: 12 };
X.joinFaction('iron'); const g = G.P.ch.gear;
ok(G.ext.fac === 'iron' && G.P.ch.fac === 'iron', 'joined');
ok(['head', 'torso', 'waist', 'legs', 'boots', 'arms'].every((s) => g[s] && g[s].fac === 'iron'), 'wearing the set');
ok(X.heroOpts(G.P.ch).tabard === '#c8642a', 'faction colours on the hero');
ok((G.ext.frep.thorn || 0) < 0, 'rivals angered');
console.log(g.torso.name, '|', g.head.name);
console.log('fails', fails); process.exit(fails ? 1 : 0);
