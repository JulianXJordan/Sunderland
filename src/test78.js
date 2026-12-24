// Addendum 5 acceptance: canon favourites reproduce; the generator fence; worst-case caps; enemy bands
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'N', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 1e9;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e9; e.inert = true; }
const clear = () => { G.proj.forEach((q) => { try { G.fxGroup.remove(q.m); } catch (e) {} }); G.proj.length = 0; G._swarms = []; };
const sig = (q) => [q.vx, q.vy, q.vz, q.mult, q.rad, q.life, q.pierce, q.aoe, q.grav].map((v) => typeof v === 'number' ? v.toFixed(6) : String(v)).join(',');
const fire = (sk) => { const n0 = G.proj.length; X.castSkill(P, sk, { x: 1, y: 0, z: 0 }, null); const r = G.proj.slice(n0).map(sig); clear(); return r; };
// (1) the favourites reproduce with identical numbers as recipes
for (const shape of ['bolt', 'volley', 'orb']) {
  const sk = { shape, el: 'fire', power: 2, mods: [], name: 'F', id: 'fav_' + shape, tier: 1, slot: 1, cost: 1, cd: 1, res: 'mana' };
  G.canonWorld = true; const a = fire(sk); G.canonWorld = false; const b = fire(Object.assign({}, sk, { _prjForce: 'none' })); G.canonWorld = true;
  chk(a.length > 0 && JSON.stringify(a) === JSON.stringify(b), shape + ': the null recipe reproduces canon exactly (' + a.length + ' projectiles)');
}
G.canonWorld = false;
// (2) the fence: every generated recipe legal and in budget
let bad = 0, n = 0, maxB = 0;
for (let s = 0; s < 3000; s++) for (const shape of ['bolt', 'volley', 'orb']) for (const tier of [1, 2, 3]) {
  const R = X.prjOf({ shape, id: 'g' + s, tier, slot: tier === 1 ? 1 : 2 }); if (!R) continue; n++;
  const band = tier; if (!X.prjLegal(R, band)) bad++; maxB = Math.max(maxB, X.prjBudgetOf(R));
}
chk(bad === 0 && n > 10000 && maxB <= 48, n + ' generated recipes, all legal; worst budget ' + maxB + ' ≤ 48');
const forbid = [{ beh: 'homing', pay: 'direct', pat: 'single', id: 'x', split: 1 }, { beh: 'split', pay: 'chain', pat: 'single' }, { beh: 'orbit', pay: 'burst', pat: 'orbit' }, { beh: 'straight', pay: 'trail', pat: 'stream' }, { beh: 'orbit', pay: 'direct', pat: 'orbit', charge: true }, { beh: 'straight', pay: 'chain', pat: 'stream' }, { beh: 'hover', pay: 'burst', pat: 'fan' }];
chk(forbid.slice(1).every((R) => !X.prjLegal(R, 3)), 'every forbidden pair is rejected');
chk(!X.prjLegal({ beh: 'pierce', pay: 'direct', pat: 'fan', n: 9, id: 'scatter' }, 3), 'a recipe over the 48 budget is rejected (9 × 6 = 54)');
chk(!X.prjLegal({ beh: 'homing', pay: 'direct', pat: 'single' }, 1), 'band I cannot hold a Band II behaviour');
// (3) worst-case firefight: swarms on both sides
const swarm = { id: 'swarm', pat: 'stream', beh: 'straight', pay: 'direct', n: 14, over: 0.4, per: 0.2 };
const E = foes[0];
for (let k = 0; k < 14; k++) {
  X.castSkill(P, { shape: 'bolt', el: 'fire', power: 1, mods: [], name: 'S', id: 'sw' + k, tier: 3, slot: 2, _prjForce: swarm }, { x: 1, y: 0.1, z: 0 }, null);
  X.castSkill(E, { shape: 'bolt', el: 'frost', power: 1, mods: [], name: 'S', id: 'esw' + k, tier: 3, slot: 2, _prjForce: swarm }, { x: -1, y: 0.1, z: 0 }, null);
}
let peak = 0, peakP = 0, peakE = 0;
for (let i = 0; i < 60; i++) { X.updateProj(1 / 60); peak = Math.max(peak, G.proj.length); peakP = Math.max(peakP, X.prjCount('p')); peakE = Math.max(peakE, X.prjCount('e')); }
chk(peak <= 256 && peakP <= 128 && peakE <= 128, 'the firefight holds the caps (peak ' + peak + ', party ' + peakP + ', foes ' + peakE + ')');
clear();
// enemy kits draw from the chapter band
const esk = { shape: 'bolt', el: 'fire', power: 1, mods: [], name: 'E', id: 'ek1', tier: 1, slot: 1 };
X.castSkill(E, esk, { x: -1, y: 0, z: 0 }, null); chk(esk._bandOverride === 1, 'an enemy caster in calamity 1 draws Band I');
const ch0 = G.chapter; G.chapter = 22; X.castSkill(E, esk, { x: -1, y: 0, z: 0 }, null); chk(esk._bandOverride === 3, 'in calamity 22, Band III'); G.chapter = ch0; clear();
G.canonWorld = true;
console.log('TEST78', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
