// calamity programme pilot (Jan 1): a package is found for the active calamity by name; strength rises toward the lair; the sky weight
const { X, G, run, assert } = require('./harness.js');
const fs = require('fs');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'C', raceI: 0, clsI: 0, seed: 'cx1' }); run(1);
X.CALX.idx = JSON.parse(fs.readFileSync(__dirname + '/assets/calamities/index.json', 'utf8'));
chk(X.CALX.idx.hollow_oath && X.CALX.idx.hollow_oath.overlay && X.CALX.idx.hollow_oath.ramp && X.CALX.idx.hollow_oath.arena.ruins, 'the Hollow Oath package is listed with its overlay, sky and arena re-skins');
chk(X.calxKeyFor('hollow') === 'hollow_oath', "the game's 'hollow' calamity finds the hollow_oath package by name");
chk(X.calxKeyFor('ash') === null, 'a calamity with no package shipped keeps the coded look');
X.applyThemeData(null); chk(X.calxStrength(0, 0) === 0, 'no calamity: no strength');
X.applyThemeData('hollow'); const b = X.calxBase();
chk(Math.abs(b - 0.45) < 1e-9, 'the base strength is the calamity\'s (0.45 for the Hollow Oath)');
G.lair = { x: 1000, z: 0 };
chk(Math.abs(X.calxStrength(0, 0) - b) < 1e-9, 'far from the lair: the base strength');
chk(Math.abs(X.calxStrength(1000 - 40, 0) - 1) < 1e-9, 'beside the lair: full strength');
const mid = X.calxStrength(1000 - 240, 0); chk(mid > b && mid < 1, 'between: rising (' + mid.toFixed(2) + ')');
chk(X.calxSkyW(b) > 0.3 && X.calxSkyW(b) < 0.5 && X.calxSkyW(1) === 1 && X.calxSkyW(0) === 0, 'the painted sky shows partly at the base strength, fully at the lair');
// the package's models: hero variants past half strength only; accents have a host for every obstacle
const I = X.CALX.idx.hollow_oath;
chk(I.models.variants.ob_colossus === 'variant_colossus' && I.models.variants.roof_belltower === 'variant_belltower' && I.models.accents.length === 6, 'four hero variants and six accents listed');
X.CALX.key = 'hollow_oath'; X.CALX.st.hollow_oath = 2; X.CALX.pk.hollow_oath = { tex: {}, arena: {}, mst: 2, geo: { variant_colossus: {}, variant_colossus_lod: {} } };
X.CALX.k = 0.45; chk(X.calxVariant('ob_colossus') === null, 'at the base strength the base piece stands');
X.CALX.k = 0.8; const V = X.calxVariant('ob_colossus'); chk(V && V.geo && V.lod, 'past half strength the variant replaces it, with its LOD');
chk(X.calxVariant('ob_brazier') === null, 'a piece with no variant stays');
chk(Object.values(X.CALX_HOST).every((L) => L.every((n) => I.models.accents.includes(n))), 'every host names delivered accents');
X.CALX.key = null; X.CALX.k = 0;
X.applyThemeData(null);
console.log('test124: ' + ok + ' checks');
