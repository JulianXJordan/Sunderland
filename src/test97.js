// Muse deliveries (batches 1-3): every approved body is registered, on disk, inside the merge gate, and read by material group
const { X, G, run, assert } = require('./harness.js');
const fs = require('fs');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
const races = ['orc', 'human', 'highelf', 'woodelf', 'darkelf', 'dwarf', 'halfling', 'tiefling', 'dragonborn', 'goliath', 'gnome', 'goblin', 'aasimar', 'halfelf', 'halforc', 'duergar', 'firbolg', 'fey', 'dhampir', 'revenant', 'emberkin', 'undine', 'shardborn', 'beastkin', 'felinari', 'kobold', 'minotaur', 'saurian'];
const man = JSON.parse(fs.readFileSync(__dirname + '/../art/muse/manifest.json', 'utf8')).assets;
chk(man.length >= races.length * 2, 'the manifest lists every approved body (' + man.length + ')');
for (const r of races) for (const sx of ['m', 'f']) {
  const k = r + '_' + sx, url = X.RC.url[k], p = __dirname + '/' + url;
  const okF = url && fs.existsSync(p), size = okF ? Buffer.from(JSON.parse(fs.readFileSync(p, 'utf8')).glb, 'base64').length : 0;
  chk(okF && size > 200000 && size <= 1048576, k + ' registered and inside the gate (' + Math.round(size / 1024) + ' KB)');
  chk(X.RC_MUSE[k] === 1, k + ' keeps its authored look');
  chk(r === 'human' || (X.RC_RACE[r] && X.RC_RACE[r][0] === r), k + ' is the body for its race');
  chk(man.some((a) => a.race === r && a.sex === sx), k + ' is in the manifest');
}
const fake = (nm, mat) => ({ name: nm, parent: { name: 'body', parent: { name: 'rig', parent: null } }, material: { name: mat } });
chk(X.rcPiece(fake('body_1', 'band')) === 'band' && X.rcPiece(fake('body_2', 'hide')) === 'hide' && X.rcPiece(fake('body_3', 'Material.001')) === '', 'pieces are read from the material groups when there is no h_ node');
chk(X.rcPiece({ name: 'x', parent: { name: 'h_coat', parent: null }, material: { name: 'skin' } }) === 'coat', 'older bodies still read their h_ nodes first');
console.log('TEST97', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
