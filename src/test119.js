// Merge gate: Muse's sky sets (eight biomes) and the palette light tint (pass 3, Dec 28)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
const T = X.THREE;
T.TextureLoader = class { load(url, ok) { ok({ url, image: null, dispose() {} }); } };
G.canonWorld = false; G.gfx = 2; X.startNewGame({ name: 'K', raceI: 0, clsI: 0, seed: 'sky1' }); run(1); G.cutsOff = true; G.gfx = 2;
// hour weights add to one and follow the clock
for (const [tod, i, name] of [[0.5, 2, 'noon is day'], [0.0, 0, 'midnight is night'], [0.25, 1, 'sunrise is dawn'], [0.75, 3, 'sunset is dusk']]) {
  G.tod = tod; G.wx = null; const W = X.skyxWeights(); const s = W.w.reduce((a, b) => a + b, 0);
  chk(Math.abs(s - 1) < 1e-6 && W.w.indexOf(Math.max.apply(null, W.w)) === i, name + ' (' + W.w.map((x) => x.toFixed(2)).join(',') + ')');
}
G.tod = 0.5; G.wx = { type: 'storm', cur: 1, t: 50, bolt: 3 }; chk(X.skyxWeights().storm > 0.8, 'a storm brings in the storm sky'); G.wx = null;
// a biome with a set: the sky loads, binds and fades in; leaving for a biome without one fades it out
const S = X.SKYX;
G.P.pos.set(0, 0, 0); let bk = null;
for (let r = 0; r < 8000 && !bk; r += 120) for (let a = 0; a < 6.28 && !bk; a += 0.4) { const b = X.BB(X.biomeAt(Math.cos(a) * r, Math.sin(a) * r)); if (X.SKY_SETS.indexOf(b) >= 0 && r > 0) { bk = b; G.P.pos.set(Math.cos(a) * r, 0, Math.sin(a) * r); } }
chk(!!bk, 'a biome with a delivered sky is found (' + bk + ')');
for (let i = 0; i < 70; i++) X.skyxTick(0.1); // a switch fades the old sky out before the new one fades in
chk(S.st[bk] === 2 && S.cur === bk && S.u.uSet.value === 1, 'its sky loads, binds and fades fully in (' + S.st[bk] + ' ' + S.cur + ' ' + S.u.uSet.value.toFixed(2) + ')');
chk(S.u.tRamp.value && S.u.tHz.value && S.u.tCl.value && S.u.tClS.value, 'ramp, clouds, storm clouds and horizon are bound');
// the palette light: the sun takes the biome's sun colour by day
G.tod = 0.5; for (let i = 0; i < 30; i++) X.skyxTick(0.1);
chk(S.lk > 0.9 && S.pal && S.pal.sun, 'the biome palette tints the light (' + S.lk.toFixed(2) + ')');
// underground and the canon world: no delivered sky
G.inArena = true; G.encBiome = 'crypt'; for (let i = 0; i < 30; i++) X.skyxTick(0.1);
chk(S.u.uSet.value === 0, 'underground the delivered sky fades away'); G.inArena = false; G.encBiome = null;
for (let i = 0; i < 30; i++) X.skyxTick(0.1);
G.canonWorld = true; for (let i = 0; i < 30; i++) X.skyxTick(0.1); chk(S.u.uSet.value === 0 && S.lk === 0, 'the canon world keeps its old sky and light'); G.canonWorld = false;
chk(X.SKY_SETS.length === 14 && ['forest', 'jungle', 'bloom', 'glacier', 'high', 'crystal'].every((b) => X.SKY_SETS.indexOf(b) >= 0), 'batches 15–16 bring every overworld biome a delivered sky');
console.log('test119: ' + ok + ' checks');
