const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'spr' }); run(2);
let sprites = 0, quads = 0, meshes = 0;
G.world.traverse((o) => { if (o.userData && o.userData.sprite) { sprites++; quads += o.geometry.attributes.position.count / 6; ok(o.geometry.attributes.aOff.count === o.geometry.attributes.position.count, 'aOff'); } if (o.geometry) meshes++; });
ok(sprites > 0 && quads > 20, 'sprite meshes ' + sprites + ' quads ' + quads);
ok(G.birds && G.birds.length === 3, 'birds ' + (G.birds && G.birds.length));
console.log('sprite meshes', sprites, 'quads', quads, 'meshes', meshes, 'fails', fails); process.exit(fails ? 1 : 0);
