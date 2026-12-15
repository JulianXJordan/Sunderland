const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'as' }); run(2);
ok(G.assetsOk === true, 'assets init ' + G.assetsOk);
ok(G.GEO.boulderHi.attributes.position.count === 1194 * 3, 'boulder hi ' + G.GEO.boulderHi.attributes.position.count);
ok(G.GEO.grass0.attributes.position.count === 12, 'grass card');
const a = G.GEO.boulderHi.attributes.position.array; let mx = 0, my = 0; for (let i = 0; i < a.length; i += 3) { mx = Math.max(mx, Math.abs(a[i])); my = Math.max(my, a[i + 1]); }
ok(mx > 0.95 && mx < 1.05 && my > 0.6 && my < 0.7, 'boulder size ' + mx + ' ' + my);
for (const nm of ['Katana', 'Estoc']) { const s = X.scanWeapon(nm); ok(s && s.geo.attributes.position.count > 6000, nm + ' geo'); const w = X.weaponMesh('sword', [], null, [nm, 1, '#fff', 1]); ok(w.userData.scan && w.children.length === 1, nm + ' mesh ' + w.children.length); }
const w2 = X.weaponMesh('sword', [], null, ['Longsword', 1, '#cfd6de', 1]); ok(!w2.userData.scan, 'plain sword unchanged');
const pr = X.propItems('boulder', 0, 0, 0, 1, new X.RNG(5)); ok(pr.items[0].ph === 'r', 'boulder flagged');
const pt = X.propItems('tuft', 0, 0, 0, 1, new X.RNG(5)); ok(pt.items.length === 2 && pt.items[0].ph === 'g', 'tuft flagged');
const g = X.propMesh(pr.items.concat(pt.items)); ok(g.children.length === 2, 'split meshes ' + g.children.length);
console.log('fails', fails); process.exit(fails ? 1 : 0);
