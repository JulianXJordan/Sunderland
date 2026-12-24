// Addendum 5 step 4: Band II projectile types and charge
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'K', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
chk(X.skillBand({ tier: 1, slot: 1 }) === 1 && X.skillBand({ tier: 1, slot: 4 }) === 2 && X.skillBand({ tier: 2, slot: 2 }) === 2 && X.skillBand({ tier: 3 }) === 3, 'skill band from kit slot and tier');
const ids = {}; for (let s = 0; s < 500; s++) { const R = X.prjOf({ shape: 'bolt', id: 'b' + s, tier: 2 }); ids[R ? R.id : 'none'] = (ids[R ? R.id : 'none'] || 0) + 1; }
chk(['homing', 'ricochet', 'boomerang', 'chain', 'trail', 'scatter'].every((k) => ids[k] > 15), 'Band II bolts roll the new types: ' + JSON.stringify(ids));
let b1bad = 0; for (let s = 0; s < 300; s++) { const R = X.prjOf({ shape: 'bolt', id: 'c' + s, tier: 1, slot: 1 }); if (R && !['scatter', 'wave', 'nova'].includes(R.id)) b1bad++; if (R && R.charge) b1bad++; }
chk(b1bad === 0, 'Band I skills never roll Band II axes or charge');
let chg = 0; for (let s = 0; s < 400; s++) { const R = X.prjOf({ shape: 'bolt', id: 'd' + s, tier: 2 }); if (R && R.charge) chg++; } chk(chg > 40, 'charge rides some Band II recipes (' + chg + '/400)');
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
G.P.maxHp = G.P.hp = 1e7; G.P.inv = 1e9; G.P.mana = G.P.stam = 1e6;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e6; e.inert = true; e.def = 0; }
const base = { shape: 'bolt', el: 'fire', power: 2, mods: [], name: 'B2', id: 'sB2', tier: 2, slot: 2, cost: 1, cd: 1, res: 'mana' };
const mk = (R) => Object.assign({}, base, { _prjForce: R });
const clear = () => { G.proj.forEach((q) => { try { G.fxGroup.remove(q.m); } catch (e) {} }); G.proj.length = 0; };
const P = G.P, aim = (t) => { const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z, L = Math.hypot(dx, dz); return { x: dx / L, y: 0, z: dz / L }; };
const cast = (sk, d) => { const n0 = G.proj.length; X.castSkill(P, sk, d || { x: 1, y: 0, z: 0 }, null); return G.proj.slice(n0); };
const step = (n) => { for (let i = 0; i < n; i++) X.updateProj(0.02); };
G.canonWorld = true; const ref = cast(Object.assign({}, base, { id: 'ref' })); G.canonWorld = false; const U = ref[0] ? ref[0].mult : 1; clear(); 
// homing: corrects aim toward a target inside the forward cone
const t0 = foes[0]; t0.pos.set(P.pos.x + 12, 0, P.pos.z + 4);
let d = aim(t0); const off = { x: d.x * Math.cos(0.4) - d.z * Math.sin(0.4), y: 0, z: d.x * Math.sin(0.4) + d.z * Math.cos(0.4) };
const hm = cast(mk({ id: 'homing', pat: 'single', beh: 'homing', pay: 'direct', rate: 5 }), off)[0];
chk(hm && hm.tgt === t0 && Math.abs(hm.mult - U * 0.8) < 1e-9, 'homing locks a target in the forward cone at 0.8 U');
let h0 = t0.hp; step(40); chk(t0.hp < h0, 'the homing shot bends onto its target'); clear();
// boomerang: two legs, two hit sets, return leg at 0.7
t0.pos.set(P.pos.x + 8, 0, P.pos.z); d = aim(t0);
const bm = cast(mk({ id: 'boomerang', pat: 'single', beh: 'return', pay: 'direct', range: 15 }), d)[0];
h0 = t0.hp; let hits = 0, last = t0.hp; for (let i = 0; i < 80; i++) { X.updateProj(0.02); if (t0.hp < last) { hits++; last = t0.hp; } }
chk(hits === 2, 'the boomerang strikes outbound and inbound (' + hits + ' hits)');
chk(!G.proj.includes(bm), 'and is caught'); clear();
// chain shot: arcs to up to three more foes
if (foes.length >= 3) {
  foes.forEach((f, i) => f.pos.set(P.pos.x + 8 + i * 2, 0, P.pos.z + (i % 2)));
  const hp = foes.map((f) => f.hp); cast(mk({ id: 'chain', pat: 'single', beh: 'straight', pay: 'chain' }), aim(foes[0])); step(30);
  const hitN = foes.filter((f, i) => f.hp < hp[i]).length; chk(hitN >= 3 && hitN <= 4, 'chain shot: one hit plus arcs (' + hitN + ' foes)');
  clear();
}
// ricochet: bounces off the arena edge
const rc = cast(mk({ id: 'ricochet', pat: 'single', beh: 'ricochet', pay: 'direct' }), { x: -1, y: 0, z: 0 })[0];
P.pos.set(0, 0, 0); rc.x = (G.arena ? G.arena.r : 30) + 6; rc.z = 0; rc.y = Math.max(X.groundY(rc.x, 0), X.groundY(rc.x + 3, 0)) + 2; rc.vx = 36; rc.vy = 0; rc.vz = 0; rc.life = 3; step(10); 
chk(rc.bounces >= 1 && rc.vx < 0 && rc.mult < U * 0.9, 'ricochet reflects at the bound and loses 20%'); clear();
// barrier: holds and stops enemy shots
const br = cast(Object.assign(mk({ id: 'barrier', pat: 'fan', beh: 'hover', pay: 'direct', n: 5, dist: 6, hold: 1.5 }), { shape: 'volley' }), { x: 1, y: 0, z: 0 });
chk(br.length === 5 && br.every((q) => q.beh === 'hover'), 'barrier fan of 5');
step(25); chk(br[2].held && G.proj.includes(br[2]), 'the barrier stops and holds');
const E = foes[0]; X.shoot(E, { x: br[2].x + 3, y: br[2].y, z: br[2].z }, { x: -1, y: 0, z: 0 }, { speed: 20, mult: 1, el: 'frost', life: 2 }); const eq = G.proj[G.proj.length - 1];
step(15); chk(!G.proj.includes(eq), 'an enemy shot dies on the barrier'); clear();
// trail-layer: zones behind it, at most six
for (const f of foes) f.pos.set(f.pos.x, 0, f.pos.z + 40); P.pos.set(-10, X.groundY(-10, 0), 0); const zn0 = G.zones.length; const tp = cast(mk({ id: 'trail', pat: 'single', beh: 'straight', pay: 'trail' }), { x: 1, y: 0, z: 0 }); step(60);
const tz = G.zones.filter((z) => z.trailOf === P && z.t > 0).length; chk(tz >= 3 && tz <= 6, 'trail-layer lays zones, capped at six live (' + tz + ')'); clear();
// charge tiers
chk(X.chargeTier(0.5).tier === 1 && X.chargeTier(1.0).dmg === 1.6 && X.chargeTier(1.6).dmg === 2.4 && X.chargeTier(1.6).size === 2.2, 'charge tiers: ×1 / ×1.6 / ×2.4');
P.kit[0] = mk({ id: 'scatter', pat: 'fan', beh: 'straight', pay: 'direct', n: 5, spread: 0.3, charge: true }); P.cds[0] = 0; P.mana = 1000; const m0 = P.mana;
const cst = X.skillCostNow(P.kit[0]); X.useSkill(0); chk(G._chg && Math.abs(P.mana - (m0 - cst)) < 1e-6 && P.cds[0] === 0, 'pressing a charge skill pays the cost and starts charging; no cooldown yet');
run(1.6); const n0 = G.proj.length; X.chargeRelease(); const fired = G.proj.slice(n0);
chk(fired.length === 7 && Math.abs(fired[0].mult - U * 0.32 * 2.4) < 1e-6 && P.cds[0] > 0, 'a T3 release: +2 pellets at ×2.4, cooldown starts (' + fired.length + ')');
clear(); P.cds[0] = 0; P.mana = Math.min(P.maxMana, 50); const m50 = P.mana, c50 = X.skillCostNow(P.kit[0]); X.useSkill(0); chk(G._chg, 'charging again'); P.buffs.stun = 1; run(0.1); chk(!G._chg && Math.abs(P.mana - (m50 - c50 / 2)) < 0.6, 'stun cancels the charge with half refunded'); P.buffs.stun = 0;
G.canonWorld = true;
console.log('TEST75', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
