// Addendum 7 §2–§3: Silence, Nullifier auras, ward layers
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'V', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const mk = (el, shape, extra) => Object.assign({ el, shape, power: 2, mods: [], name: el + shape, id: 'k' + el + shape + Math.random(), tier: 1, slot: 1, cost: 5, cd: 4, res: 'mana' }, extra || {});
// the invariant
const kitA = [mk('fire', 'bolt'), mk('fire', 'nova'), mk('fire', 'zone'), mk('frost', 'bolt'), mk('frost', 'heal')];
chk(!X.viable({ dim: 'el', tag: 'fire' }, [kitA]) && X.viable({ dim: 'el', tag: 'frost' }, [kitA]), 'a Silence that leaves < 3 skills is illegal; one that leaves 3 is legal');
let bad = 0; for (let s = 0; s < 300; s++) { const S = X.rollSilence(new X.RNG(s), [G.P.kit], []); if (S && !X.viable(S, [G.P.kit])) bad++; } chk(bad === 0, 'rolled Silences always honour ≥3 of 5 for the real kit');
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
const P = G.P; P.maxHp = P.hp = 1e7; P.inv = 1e9;
for (const e of G.enemies) { e.maxHp = e.hp = 1e7; e.inert = true; e.def = 0; e.wards = null; e._wardRolled = true; }
// silence: the cast does not fire and costs nothing
G.silence = { dim: 'el', tag: 'fire' }; P.kit[0] = mk('fire', 'bolt'); P.cds[0] = 0; P.mana = 50; const n0 = G.proj.length;
X.useSkill(0); chk(P.mana === 50 && P.cds[0] === 0 && G.proj.length === n0, 'a silenced cast: no fire, no resource, no cooldown');
chk(P._nullLock > 0, 'and a 0.5 s cast lockout'); G.silence = null; run(0.6);
// aura
const N = G.enemies[0]; N.nullEl = 'frost'; N.pos.set(P.pos.x + 3, P.pos.y, P.pos.z);
chk(X.nullifiedFor(P, mk('frost', 'bolt')) === 'aura' && !X.nullifiedFor(P, mk('fire', 'bolt')), 'inside the dome only its element is nullified');
N.pos.set(P.pos.x + 20, P.pos.y, P.pos.z); chk(!X.nullifiedFor(P, mk('frost', 'bolt')), 'outside the dome it works');
X.shoot(P, { x: P.pos.x, y: P.pos.y + 1.2, z: P.pos.z }, { x: 1, y: 0, z: 0 }, { speed: 30, mult: 1, el: 'frost', life: 2 }); const fq = G.proj[G.proj.length - 1];
for (let i = 0; i < 30; i++) X.updateProj(0.02); chk(!G.proj.includes(fq) && Math.hypot(fq.x - N.pos.x, fq.z - N.pos.z) < 8.8 && fq.x < N.pos.x - 6, 'a frost shot dies at the dome boundary');
N.nullEl = null; N.pos.set(N.pos.x, N.pos.y, N.pos.z + 40);
// wards
const T = G.enemies[0]; T.pos.set(P.pos.x + 2, P.pos.y, P.pos.z);
const hit = (sk, n) => { let d = 0; for (let i = 0; i < (n || 3); i++) { const h = T.hp; X.dealHit(P, T, 1, sk, 1, 0); d += h - T.hp; } return d / (n || 3); };
const plain = mk('fire', 'bolt'), pierce = mk('fire', 'bolt', { mods: ['pierce'] });
T.wards = null; const base = hit(plain, 60);
T.wards = [{ k: 'armour', n: 'Armour Ward' }]; const taxed = hit(plain, 60); chk(Math.abs(taxed / base - 0.6) < 0.04, 'Armour Ward: non-qualifying damage −40% (' + (taxed / base).toFixed(2) + ')');
T.wards = [{ k: 'armour', n: 'Armour Ward' }]; const full = hit(pierce, 3); chk(Math.abs(full / base - 1) < 0.15 && X.topWard(T) && X.topWard(T).got === 3, 'piercing hits land in full and strip');
hit(pierce, 3); chk(!X.topWard(T), 'six piercing hits break it');
T.wards = [{ k: 'armour', n: 'Armour Ward' }]; for (let i = 0; i < 8; i++) X.dealHit(P, T, 1, null, 1, 0); chk(Math.abs(X.topWard(T).got - 2) < 1e-9, 'basics strip at 25% credit');
T.wards = [{ k: 'mirror', n: 'Mirror Ward' }]; P.inv = 0; const ph = P.hp; X.dealHit(P, T, 1, plain, 1, 0); chk(P.hp < ph, 'Mirror Ward reflects direct single-target bursts'); P.inv = 1e9;
T.wards = [{ k: 'mirror', n: 'Mirror Ward' }]; T.buffs.dots = [{ dps: 10, t: 10, src: P, c: 0xffffff }]; for (let i = 0; i < 70; i++) X.updateBuffs(T, 0.1); chk(!X.topWard(T), 'twelve DoT ticks break the Mirror Ward'); T.buffs.dots = [];
T.wards = [{ k: 'regen', n: 'Regen Ward' }]; T.hp = T.maxHp * 0.5; const r0 = T.hp; X.updateBuffs(T, 1); chk(Math.abs((T.hp - r0) / T.maxHp - 0.02) < 1e-6, 'Regen Ward mends 2% a second');
T.maxHp = 1e4; T.hp = 1e4; X.hurt(T, 1600, P); chk(!X.topWard(T), 'a 16% burst inside 2 s breaks it');
T.maxHp = T.hp = 1e7;
// layer counts
chk(X.wardLayers({ aff: 'x' }, 1) === 1 && X.wardLayers({ aff: 'x' }, 3) === 2 && X.wardLayers({}, 2) === 0, 'elites carry one layer, two in Band III; ordinary foes none');
G.canonWorld = true; const e2 = { aff: 'x', k: 5 }; X.rollWards(e2); chk(!e2.wards, 'canon worlds: no wards');
console.log('TEST85', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
