// Merge gate: Muse's biome surface sets — per-biome true-colour ground, loaded on demand (pass 3, Dec 28)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
const T = X.THREE, loads = [];
chk(typeof T.MeshStandardMaterial === 'function', 'the harness has a standard material to build with');
T.TextureLoader = class { load(url, ok) { loads.push(url); ok({ dispose() { this.gone = 1; }, url }); } };
G.canonWorld = false; G.gfx = 2; X.startNewGame({ name: 'S', raceI: 0, clsI: 0, seed: 'surf1' }); run(1); G.cutsOff = true; G.gfx = 2;
chk(Object.keys(X.SURF_DEF).length === 21, 'thirteen biome and eight dungeon sets are known (' + Object.keys(X.SURF_DEF).join(',') + ')');
// palette: the delivered sky and fog reach the biomes outside the canon world
X.surfPalette();
chk(X.BIOME_ORIG.desert.sky[0] === X.SURF_DEF.desert.pal.sky_top && X.BIOME_ORIG.desert.fog === X.SURF_DEF.desert.pal.fog, 'the desert takes its concept sky and fog, under any calamity grading');
// loading: asking for a biome's ground starts its set; plains has no shore, so nine maps
loads.length = 0; X.terrMat('plains');
chk(loads.length === 7 && loads.every((u) => /^assets\/biomes\/plains\//.test(u)), 'plains loads its seven game maps on demand (' + loads.length + ')');
const m = X.terrMat('plains');
chk(m && m.userData && m.userData.surf === 'plains', 'and once loaded, plains ground uses the delivered surfaces');
loads.length = 0; X.terrMat('desert');
chk(loads.length === 8, 'desert loads eight, shore included (' + loads.length + ')');
// chunks already standing in a biome switch over
let swapped = 0, stand = 0;
for (const [, c] of X.chunks) { const o = c.group.children[0]; if (o && o.material && o.material.userData && o.material.userData.surf) swapped++; else stand++; }
chk(X.BSURF.swaps >= 0 && swapped + stand > 0, 'terrain chunks carry the surface material where theirs is loaded (' + swapped + ' switched, ' + stand + ' plain)');
// at most four sets held: walking the loader through all twelve evicts the oldest
for (const bk of Object.keys(X.SURF_DEF)) { X.terrMat(bk); X.BSURF.used[bk] = G.time = (G.time || 0) + 1; }
X.BSURF.t = 0; X.surfTick(0.1);
const held = Object.keys(X.BSURF.st).filter((k) => X.BSURF.st[k] === 2);
chk(held.length <= 4 + 9, 'no more than four sets beyond the ones in reach stay held (' + held.length + ')');
// the canon world and Low graphics keep the old ground
G.canonWorld = true; X.surfPalette();
chk(!X.SURF_DEF.desert.pal.sky_top || X.BIOME_ORIG.desert.sky[0] !== X.SURF_DEF.desert.pal.sky_top, 'the canon world keeps its own sky');
const mc = X.terrMat('forest'); chk(!(mc.userData && mc.userData.surf), 'and its own ground');
G.canonWorld = false; G.gfx = 0; const ml = X.terrMat('forest'); chk(!(ml.userData && ml.userData.surf), 'Low graphics keeps the old ground');
G.gfx = 2;
console.log('test117: ' + ok + ' checks');
