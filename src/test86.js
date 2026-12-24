// Addendum 7 §4–§7: the resource engine, cast discipline, target priority, hero wounds, affixes
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'W', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
{ const d0 = X.genCompanion('seedA', 'disc-x', G.chapterInfo); const c0 = { name: d0.name, race: X.RACE_BY_ID[d0.raceId], cls: X.CLS_BY_ID[d0.clsId], level: 3, xp: 0, comp: d0, weapon: null }; c0.kit = X.genKit(d0.seed, c0.race, c0.cls); G.party.push(c0); G.recruited.add(d0.id); }
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); const R0 = { mana: G.P.mana, stam: G.P.stam }; for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
const P = G.P, k = X.ARCH[P.ch.cls.arch].res === 'mana' ? 'mana' : 'stam', M = k === 'mana' ? P.maxMana : P.maxStam;
chk(R0[k] <= M * 0.65, 'the encounter starts at about half a bar (' + (R0[k] / M * 100).toFixed(0) + '%)');
P.maxHp = P.hp = 1e7; P.inv = 1e9;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e7; e.inert = true; e.wards = null; e._wardRolled = true; e._aff2 = true; }
const T = foes[0];
P[k] = 10; X.dealHit(P, T, 1, null, 1, 0); chk(Math.abs(P[k] - (10 + M * 0.1)) < 1, 'a basic hit generates 10% of the bar');
X.dealHit(P, T, 1, null, 1, 0); chk(Math.abs(P[k] - (10 + M * 0.1)) < 1, 'a second hit in the same swing splits the gain');
const sk = { shape: 'bolt', el: 'fire', power: 2, mods: [], name: 'B', id: 'econ1', tier: 2, slot: 1, cost: 3, cd: 1, res: k, _prjForce: 'none' };
chk(Math.abs(X.skillCostNow(sk) - M * 0.30) < 1e-9 && X.skillCostNow({ shape: 'heal', tier: 1 }) === null, 'a tier-2 damage skill costs 30% of the bar; utility keeps its own cost');
P.kit[0] = sk; P.cds[0] = 0; P[k] = M; X.useSkill(0); chk(Math.abs((M - P[k]) - M * 0.30) < M * 0.02 && sk.cost === 3, 'the cast spends 30% (and the skill record keeps its canon cost)');
// cast discipline: a companion's shield waits for a reason
const A = G.allies.find((a) => a.kind === 'ally') || null;
chk(!!A, 'a companion fights'); if (A) { A.kit = [{ shape: 'ward', el: 'radiant', power: 1, mods: [], name: 'S', id: 'w1', cost: 0, cd: 5 }]; A.cds = [0]; A.hp = A.maxHp; P.hp = P.maxHp; for (const e of foes) { e.ai.st = 'chase'; } X.allyAI(A, 0.01); chk(A.cds[0] > 0 && A.cds[0] < 1, 'a companion shield is held while nobody is hurt and nothing heavy is coming'); }
// target priority: a damage dealer draws aggression; the cap spreads the shooters
const ally = G.allies.find((a) => a.kind === 'ally' && !a.dead && !a.down) || null;
chk(!!ally, 'companion present'); if (ally) {
  ally.pos.set(T.pos.x + 3, 0, T.pos.z); P.pos.set(T.pos.x + 3.2, 0, T.pos.z + 0.4);
  ally._dmgLog = []; P._dmgLog = [[G.time, 5000]]; T._tp = null; T.abil = 'melee';
  chk(X.pickTarget(T) === P, 'the member dealing the damage is chosen');
  const t1 = X.pickTarget(T); P._dmgLog = []; ally._dmgLog = [[G.time, 9000]]; chk(X.pickTarget(T) === t1, 'targets hold for up to 4 s, not a per-frame lottery');
  G.time += 4.1; chk(X.pickTarget(T) === ally, 'and re-evaluate after 4 s');
  const shooters = foes.slice(0, Math.min(5, foes.length)); shooters.forEach((s) => { s.abil = 'ranged'; s._tp = null; });
  P._dmgLog = [[G.time, 9e5]]; ally._dmgLog = [];
  const picks = shooters.map((s) => X.pickTarget(s)); const onP = picks.filter((x) => x === P).length;
  chk(shooters.length < 2 || onP <= Math.max(Math.floor(shooters.length * 0.6), Math.ceil(shooters.length / 2)), 'no more than 60% of the ranged pack focuses one target (' + onP + '/' + shooters.length + ')');
}
// hero wounds: a 30% hit in a won fight, never in a lost one
P.ch.level = Math.max(P.ch.level, 10); P.inv = 0; P.maxHp = P.hp = 1000; /* Grit (Addendum 13) softens hits below level 10 */ const E = foes[1] || foes[0]; E.inert = false;
X.hurt(P, 400, E); chk(P._pendW === 1, 'a single hit of 30%+ marks a wound');
for (const e of G.enemies) { e.hp = 0; X.kill(e, P); } run(5, () => { for (const e of G.enemies) if (!e.dead) { e.hp = 0; X.kill(e, P); } });
chk(X.heroW() === 1, 'the fight is won: the wound is kept');
const mh = X.deriveStats(P.ch).maxHp; X.setHeroW(0); const fh = X.deriveStats(P.ch).maxHp; X.setHeroW(1); chk(Math.abs(mh / fh - 0.95) < 0.01, 'a hero wound: −5% max health (' + mh + '/' + fh + ')');
if (G.state !== 'explore') { X.leaveArena(); run(3); }
G.gold = 5000; X.campfireClick('hwound'); chk(X.heroW() === 0, 'camp dressing clears the first wound');
// affixes
const ch0 = G.chapter; G.chapter = 12; const el = { k: 77, name: 'Brute', aff: 'x', wards: [{ k: 'regen', n: 'Regen Ward' }] }; X.rollAffix2(el);
chk((el.leechbane || el.exec || el.wards.length === 2) && /Leechbane|Executioner|Second Skin/.test(el.name), 'Band II elites carry one affix (' + el.name + ')');
G.chapter = 22; const e3 = { k: 78, name: 'Brute', aff: 'x' }; X.rollAffix2(e3); chk((e3.name.match(/Leechbane|Executioner|Second Skin/g) || []).length === 2, 'two in Band III (' + e3.name + ')');
G.chapter = ch0; G.canonWorld = true;
console.log('TEST86', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
