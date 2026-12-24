// Addendum 5 step 5: Band III projectiles
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'L', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const ids = {}; for (let s = 0; s < 500; s++) { const R = X.prjOf({ shape: 'bolt', id: 'e' + s, tier: 3 }); ids[R ? R.id : 'none'] = (ids[R ? R.id : 'none'] || 0) + 1; }
chk(['split', 'swarm', 'helix', 'lance', 'sticky'].every((k) => ids[k] > 25), 'Band III bolts roll the new types: ' + JSON.stringify(ids));
let orb = 0; for (let s = 0; s < 200; s++) { const R = X.prjOf({ shape: 'volley', id: 'v' + s, tier: 3 }); if (R && R.id === 'orbit') { orb++; if (R.charge) orb = -999; } } chk(orb > 30, 'volleys roll orbits, never charged (' + orb + ')');
let b2 = 0; for (let s = 0; s < 300; s++) { const R = X.prjOf({ shape: 'bolt', id: 'f' + s, tier: 2 }); if (R && ['split', 'swarm', 'helix', 'lance', 'sticky', 'orbit'].includes(R.id)) b2++; } chk(b2 === 0, 'Band II skills never roll Band III axes');
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 1e9;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e6; e.inert = true; e.def = 0; e.pos.set(e.pos.x, 0, e.pos.z + 60); }
const base = { shape: 'bolt', el: 'fire', power: 2, mods: [], name: 'B3', id: 'sB3', tier: 3, slot: 2, cost: 1, cd: 1, res: 'mana' };
const mk = (R, o) => Object.assign({}, base, { _prjForce: R }, o || {});
const clear = () => { G.proj.forEach((q) => { try { G.fxGroup.remove(q.m); } catch (e) {} }); G.proj.length = 0; G._swarms = []; };
const cast = (sk, d) => { const n0 = G.proj.length; X.castSkill(P, sk, d || { x: 1, y: 0, z: 0 }, null); return G.proj.slice(n0); };
const step = (n) => { for (let i = 0; i < n; i++) X.updateProj(0.02); };
G.canonWorld = true; const U = cast(Object.assign({}, base, { id: 'ref' }))[0].mult; G.canonWorld = false; clear();
const t = foes[0]; const put = (d) => t.pos.set(P.pos.x + d, X.groundY(P.pos.x + d, P.pos.z), P.pos.z);
// split on fuse: the parent never lands, three children at 0.35 U
const sp = cast(mk({ id: 'split', pat: 'single', beh: 'split', pay: 'direct', mode: 'fuse', fuse: 0.3 }))[0];
chk(sp.mult === 0, 'a fused parent carries no damage'); step(20);
const kids = G.proj.filter((q) => q.gen === 1); chk(kids.length === 3 && kids.every((k) => Math.abs(k.mult - U * 0.35) < 1e-9 && k.beh === 'straight'), 'it splits into 3 straight children at 0.35 U'); clear();
// swarm: a stream over time, capped at 14
cast(mk({ id: 'swarm', pat: 'stream', beh: 'straight', pay: 'direct', n: 14, over: 0.5, per: 0.2 })); step(30);
const sw = G.proj.filter((q) => q.pat === 'stream'); chk(sw.length >= 12 && sw.length <= 14 && Math.abs(sw[0].mult - U * 0.2) < 1e-9, 'swarm streams ' + sw.length + ' darts at 0.2 U'); clear();
// helix: two strands circling the aim axis
const hx = cast(mk({ id: 'helix', pat: 'helix', beh: 'helix', pay: 'direct', rad: 0.7, rot: 8 })); step(10);
chk(hx.length === 2 && Math.hypot(hx[0].x - hx[1].x, hx[0].y - hx[1].y, hx[0].z - hx[1].z) > 1.0, 'helix: two strands about 1.4 m apart'); clear();
// pulse lance: four foes, no falloff
foes.forEach((f, i) => f.pos.set(P.pos.x + 6 + i * 3, X.groundY(P.pos.x + 6 + i * 3, P.pos.z), P.pos.z));
const hp0 = foes.map((f) => f.hp); cast(mk({ id: 'lance', pat: 'single', beh: 'lance', pay: 'direct' })); step(20);
const dl = foes.map((f, i) => hp0[i] - f.hp).filter((d) => d > 0);
chk(dl.length >= 2 && dl.length <= 4 && Math.abs(dl[0] - dl[dl.length - 1]) / dl[0] < 0.35, 'pulse lance pierces up to four with no falloff (' + dl.map((d) => d.toFixed(0)).join(',') + ')'); clear();
for (const f of foes) f.pos.set(f.pos.x, 0, f.pos.z + 60);
// sticky: no damage on contact, a burst after the fuse
put(5); const h1 = t.hp; cast(mk({ id: 'sticky', pat: 'single', beh: 'straight', pay: 'sticky', fuse: 1.0, r: 3 })); step(15);
chk(G._stuck.length === 1 && t.hp === h1, 'the sticky attaches and does no damage yet');
step(60); chk(G._stuck.length === 0 && t.hp < h1, 'it bursts on the fuse');
// stuck cap per foe = 3
for (let i = 0; i < 5; i++) { cast(mk({ id: 'sticky', pat: 'single', beh: 'straight', pay: 'sticky', fuse: 9, r: 3 }, { id: 'stk' + i })); step(15); }
chk(G._stuck.filter((s) => s.t === t).length === 3, 'three stickies per foe at most');
// OC-6: recasting at tier 3 detonates them
const h2 = t.hp; cast(mk({ id: 'sticky', pat: 'single', beh: 'straight', pay: 'sticky', fuse: 9, r: 3 }, { id: 'stk0' }), null); chk(G._stuck.filter((s) => s.t === t && s.skId === 'stk0').length === 0 && t.hp < h2, 'a tier-3 recast detonates the live stickies'); clear(); G._stuck = [];
// orbit: anchored ring, cadence 0.45 s
const ob = cast(Object.assign(mk({ id: 'orbit', pat: 'orbit', beh: 'orbit', pay: 'direct', n: 4, rad: 3, dur: 6 }), { shape: 'volley' }));
chk(ob.length === 4, 'orbit of 4 blades'); put(3); step(5);
const d0 = Math.hypot(ob[0].x - P.pos.x, ob[0].z - P.pos.z); chk(Math.abs(d0 - 3) < 0.1, 'blades hold station at radius 3');
const h3 = t.hp; let hits = 0, lst = t.hp; for (let i = 0; i < 50; i++) { X.updateProj(0.02); G.time += 0.02; if (t.hp < lst) { hits++; lst = t.hp; } }
chk(t.hp < h3 && hits <= 3 * 4, 'orbit strikes on a cadence (' + hits + ' hits in 1 s)');
const more = cast(Object.assign(mk({ id: 'orbit', pat: 'orbit', beh: 'orbit', pay: 'direct', n: 6, rad: 3, dur: 6 }), { shape: 'volley', id: 'o2' }));
chk(G.proj.filter((q) => q.beh === 'orbit' && q.src === P).length <= 6, 'no more than six orbiting per caster'); clear();
// OC-5: enemies get no sticky payload
const E = foes[1] || foes[0]; const esk = mk({ id: 'sticky', pat: 'single', beh: 'straight', pay: 'sticky', fuse: 2, r: 3 }, { id: 'esk' });
X.castSkill(E, esk, { x: -1, y: 0, z: 0 }, null); chk(!G.proj.some((q) => q.pay === 'sticky'), 'enemy casters degrade sticky to direct'); clear();
G.canonWorld = true;
console.log('TEST76', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
