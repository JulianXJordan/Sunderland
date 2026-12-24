// Addendum 5 step 6: flight laws, embodiment trails, transformation primer
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'M', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 1e9;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e6; e.inert = true; e.def = 0; }
const fsk = { shape: 'flight', el: 'radiant', power: 1, mods: [], name: 'Wings', id: 'fw', tier: 1, slot: 2, cost: 0, cd: 1, res: 'mana' };
// fuel
P.maxMana = 200; P.mana = 100; run(0.05); const g0 = P.mana; run(1); const regen = P.mana - g0; P.mana = 100;
X.startFlight(P, fsk); run(0.05); const m0 = P.mana; run(1);
chk(P.buffs.fly > 0 && Math.abs((m0 - P.mana) + regen - 6) < 1.2, 'flight drains the class resource at 6/s on top of regeneration (' + (m0 - P.mana + regen).toFixed(1) + ')');
P.mana = 0.5; const tm = G.timers.length; run(0.8);
chk(!(P.buffs.fly > 0) && !P.flySk && G.timers.length <= tm, 'an empty pool is a soft landing: no crash-dive');
// barred in a landmark dungeon interior
const ep = G.encPack; ep.dg = true; P.buffs.fly = 0; P.flySk = null; X.castSkill(P, fsk, { x: 1, y: 0, z: 0 }, null); chk(!(P.buffs.fly > 0), 'flight is barred inside a landmark dungeon'); ep.dg = false;
X.castSkill(P, fsk, { x: 1, y: 0, z: 0 }, null); chk(P.buffs.fly > 0, 'and allowed in the open');
// ceilings
P.buffs.fly = 0; P.flySk = null; G.arena.ceil = 3; P.mana = 100; X.startFlight(P, fsk); run(1); chk(P.flyH <= 2.01, 'under a 3 m ceiling flight is a 2 m hover (' + P.flyH.toFixed(2) + ')'); delete G.arena.ceil;
// waves: a low hover is hit, a true flyer is not
const t = foes[0]; t.pos.set(P.pos.x + 4, X.groundY(P.pos.x + 4, P.pos.z), P.pos.z);
const wsk = { shape: 'bolt', el: 'fire', power: 2, mods: [], name: 'W', id: 'ww', tier: 1, slot: 1, _prjForce: { id: 'wave', pat: 'single', beh: 'wave', pay: 'direct', w: 1.5 } };
t.buffs.fly = 5; t.flyH = 1.0; let h = t.hp; X.castSkill(P, wsk, { x: 1, y: 0, z: 0 }, null); for (let i = 0; i < 25; i++) X.updateProj(0.02);
chk(t.hp < h, 'a hover below 1.5 m is within a wave\'s reach');
t.flyH = 4.2; h = t.hp; X.castSkill(P, wsk, { x: 1, y: 0, z: 0 }, null); for (let i = 0; i < 25; i++) X.updateProj(0.02);
chk(t.hp === h, 'a true flyer is out of reach'); t.buffs.fly = 0; t.flyH = 0;
// anchors break only for a grounded caster
const anc = foes[1] || foes[0]; anc.realmKind = 'anchor'; P.buffs.fly = 5; P.flyH = 4; h = anc.hp; X.hurt(anc, 100, P); chk(anc.hp === h, 'a flying hero cannot break an anchor');
P.buffs.fly = 0; P.flyH = 0; X.hurt(anc, 100, P); chk(anc.hp < h, 'a grounded hero can'); anc.realmKind = null;
// OC-7: transformed basic attacks prime
P.buffs.form = 5; P.formEl = 'frost'; t.buffs.st = {}; X.dealHit(P, t, 1, null, 1, 0); chk(X.stHas(t, X.EL_PRIMER.frost), 'a transformed basic attack carries the form\'s primer (' + X.EL_PRIMER.frost + ')');
P.buffs.form = 0;
G.canonWorld = true;
console.log('TEST77', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
