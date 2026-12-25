// Addendum 4 §3: demand scheduler — D4 Interrupt, D5 Stolen Detonation, D6 Guarded Engine
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'D', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
function arena() { const p = Array.from(G.packs.values()).find((q) => !G.defeated.has(q.id) && !q.boss && (q.nw || 1) <= 2 && !q._used); p._used = 1; G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); return p; }
function close() { for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(4, () => { for (const e of G.enemies) if (!e.dead) { e.hp = 0; X.kill(e, G.P); } }); if (G.state !== 'explore') { X.leaveArena(); run(3); } run(1); }
chk(X.bandOf() === 1, 'chapter 1 is Band I');
arena(); chk(!G.enemies.some((e) => e._intr || e._bearer || e._guardOf), 'Band I: no Band II demands');
close();
const ch0 = G.chapter; G.chapter = 12; chk(X.bandOf() === 2, 'calamity 12 is Band II');
chk(Math.abs(X.intrWindow(false) - (1.2 - 0.4 * 2 / 9)) < 1e-9 && Math.abs((G.chapter = 19, X.intrWindow(false)) - 0.8) < 1e-9 && X.intrWindow(true) === 1.5, 'interrupt window 1.2 s → 0.8 s by 19; first sight slower');
G.chapter = 12;
arena(); G.P.hp = G.P.maxHp = 1e7; G.P.inv = 9999;
const F = G.enemies.filter((e) => !e.dead);
F[0].abil = 'healer'; F[0].aff = F[0].aff || 'test'; for (const e of F.slice(1)) { e.abil = 'melee'; e.aff = e.aff || 'test'; }
for (const e of F) { e._intr = e._bearer = e._guardOf = e._guard = undefined; }
X.scheduleDemands();
chk(F[0]._intr, 'the healer is an interruptible caster');
chk(F.length < 2 || (F[0]._guard && F[0]._guard._guardOf === F[0]), 'a guard is assigned to the healer');
chk(G._demFlags <= 2, 'no pack carries more than two demand flags');
// D4: damage interrupt
const h = F[0]; h.ai.tgt = G.P; h.ai.heal = h; X.startWind(h, 'heal', 0.8);
chk(h.ai.icast && h.ai.st === 'wind' && Math.abs(h.ai.w - 1.5) < 1e-9, 'the first interruptible cast is announced and slower (1.5 s)');
X.hurt(h, h.maxHp * 0.08, G.P); /* 8%: still over the 6% line after Grit's low-level softening (Addendum 13) on a martial foe hero */ chk(!h.ai.icast && h.ai.st === 'recover', 'damage of 6% max health interrupts');
// D4: hard control interrupt
X.startWind(h, 'heal', 0.8); chk(Math.abs(h.ai.w - X.intrWindow(false)) < 1e-9, 'later casts use the band window');
X.stAdd(h, 'frozen', 2, G.P); chk(!h.ai.icast, 'hard control interrupts');
// D4: three Sundered stacks interrupt
h.buffs.st = {}; X.startWind(h, 'heal', 0.8); for (let i = 0; i < 3; i++) X.stAdd(h, 'sunder', 6, G.P); chk(!h.ai.icast, 'three Sundered stacks interrupt');
// D4: completion is a Mending Surge
h.buffs.st = {}; h.hp = h.maxHp * 0.3; X.startWind(h, 'heal', 0.8); const hp1 = h.hp; for (let i = 0; i < 40; i++) X.enemyAI(h, 0.05);
chk(h.hp - hp1 >= h.maxHp * 0.39, 'an uninterrupted cast lands as a Mending Surge (+' + ((h.hp - hp1) / h.maxHp * 100).toFixed(0) + '%)');
// D6: guarded engine
if (h._guard) { const g = h._guard; g.pos.set(h.pos.x + 1, 0, h.pos.z); h.maxHp = 1e6; h.hp = h.maxHp; h.buffs.st = {}; h.dead = false; h.inv = 0; X.hurt(h, 100, G.P); const d1 = h.maxHp - h.hp; h.hp = h.maxHp; g.pos.set(h.pos.x + 30, 0, h.pos.z); h.inv = 0; h.hitT = 0; h.dead = false; X.hurt(h, 100, G.P); const d2 = h.maxHp - h.hp; chk(d1 < d2 * 0.7, 'the guard shields its engine; isolating it removes the shield (' + d1.toFixed(0) + ' vs ' + d2.toFixed(0) + ')'); }
// D5: stolen detonation
const B = F.find((e) => e !== h && !e._guardOf) || F[F.length - 1]; B._bearer = { cd: 0 }; const T = h; T.hp = T.maxHp; T.buffs.st = {}; T._primed = null;
B.pos.set(T.pos.x + 5, 0, T.pos.z);
X.stAdd(T, 'scorch', 30, G.P); chk(T._primed && T._primed.scorch !== undefined, 'the party primer is recorded');
chk(!X.sparkTarget(B), 'a fresh primer cannot be stolen');
run(4.2); chk(B._bearer.call || X.sparkTarget(B) || !X.stHas(T, 'scorch'), 'after 4 s the bearer begins a Spark Call');
run(1.3); chk(!X.stHas(T, 'scorch'), 'the Spark Call consumes the primer');
G.chapter = ch0; close();
console.log('TEST71', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
