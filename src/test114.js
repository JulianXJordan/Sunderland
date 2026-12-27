// Fey: scale 0.68, hover + wing flap; batch-4/5 Muse bodies (Dec 26)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
const fey = X.RACE_BY_ID.fey, gnome = X.RACE_BY_ID.gnome;
chk(fey.sc === 0.68 && fey.sc < gnome.sc, 'Fey scale is 0.68, shorter than a Gnome (' + gnome.sc + ')');
chk(X.feyKind('fey_m') && X.feyKind('fey_f') && !X.feyKind('firbolg_m'), 'only Fey bodies fly');
chk(X.FEY.hover > 0.1 && X.FEY.hover < 0.3, 'Fey hover a hand-span off the ground (' + X.FEY.hover + ' m)');
const mt = { userData: {}, onBeforeCompile: null }; X.feyFlapMat(mt, { clone: () => ({ invert: () => ({}) }) });
const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>' }; mt.onBeforeCompile(sh);
chk(/uFeyFlap/.test(sh.vertexShader) && sh.uniforms.uFeyFlap === X.FEY.u && /feyflap/.test(mt.customProgramCacheKey()), 'the hide group gets the wingbeat shader with its own program key');
G.time = 0; const vals = []; for (let i = 0; i < 20; i++) { G.time = i * 0.05; X.updateFx(0.05); vals.push(X.FEY.u.value); }
chk(Math.max(...vals) - Math.min(...vals) > 0.3, 'the wings beat (' + Math.min(...vals).toFixed(2) + '..' + Math.max(...vals).toFixed(2) + ' rad)');
const hm = { userData: {}, onBeforeCompile: null }; X.haloGlowMat(hm, {});
const hs = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <emissivemap_fragment>' }; hm.onBeforeCompile(hs);
chk(/vHalo/.test(hs.vertexShader) && /totalEmissiveRadiance \+= uHaloCol/.test(hs.fragmentShader) && /haloglow/.test(hm.customProgramCacheKey()), 'Aasimar hide gets the halo glow, picked out behind the head');
const hv = []; for (let i = 0; i < 40; i++) { G.time = i * 0.25; X.updateFx(0.05); hv.push(X.HALO.u.value); }
chk(Math.min(...hv) > 0.25 && Math.max(...hv) < 0.5, 'the glow stays soft and never goes out (' + Math.min(...hv).toFixed(2) + '..' + Math.max(...hv).toFixed(2) + ')');
console.log('TEST114', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
