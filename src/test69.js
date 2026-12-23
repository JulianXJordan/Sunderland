// Addendum 4 §10.5–§10.7: sacrifice, capture & rescue, abandonment, the Revenant return
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'F', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
let rn = 0; function recruit() { const d = X.genCompanion('seedA', 'test:' + (rn++), G.chapterInfo); const ch = { name: d.name, race: X.RACE_BY_ID[d.raceId], cls: X.CLS_BY_ID[d.clsId], level: Math.max(1, G.P.ch.level - 1), xp: 0, comp: d, weapon: null }; ch.kit = X.genKit(d.seed, ch.race, ch.cls); G.party.push(ch); G.recruited.add(d.id); }
recruit(); chk(G.party.length === 1, 'companion recruited'); const cname = G.party[0].name;
const me = () => G.allies.find((a) => a.kind === 'ally' && a.ch && a.ch.name === cname);
function arena(pred) { const p = Array.from(G.packs.values()).find((q) => !G.defeated.has(q.id) && (pred ? pred(q) : !q.boss && (q.nw || 1) <= 2)); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.5); return p; }
function close() { for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(5, () => { for (const e of G.enemies) if (!e.dead) { e.hp = 0; X.kill(e, G.P); } }); if (G.state !== 'explore') { X.leaveArena(); run(3); } run(1); }
chk(X.oathOf(G.party[0]) === 'ask', 'default oath is Ask me');
// ---- sacrifice, oath = always ----
X.cdata(G.party[0]).oath = 'always';
arena(); let a = me(); chk(!!a, 'companion fights');
a.pos.set(G.P.pos.x + 2, 0, G.P.pos.z); G.P.hp = 0; X.kill(G.P, G.enemies[0]);
chk(!G.P.down && G.P.hp === 1 && G.P.inv >= 2.9, 'the hero survives at 1 health, untouchable for 3 s');
chk(a.perma && !G.party.some((c) => c.name === cname), 'the companion dies in the hero\'s place');
chk(X.fate().burned.length === 1 && X.marksSpent() === 1, 'a Fate Mark is burned');
const srec = X.fallenList().find((f) => f.name === cname); chk(srec && srec.sac && srec.cause === 'sacrifice', 'the fallen record marks the sacrifice');
chk(!X.revEligible(srec), 'a sacrificed companion can never return');
G.P.inv = 0; G.P.hp = 0; X.kill(G.P, G.enemies[0]); chk(G.P.down, 'no second sacrifice in the same encounter: the hero falls');
run(1); X.respawn(); run(2);
// ---- sacrifice, oath = ask: declined by timeout ----
recruit(); const c2 = G.party[0]; const n2 = c2.name; chk(G.party.length === 1, 'second companion recruited');
arena(); a = G.allies.find((x) => x.kind === 'ally' && x.ch === c2); a.pos.set(G.P.pos.x + 2, 0, G.P.pos.z);
G.P.hp = 0; X.kill(G.P, G.enemies[0]); chk(G.P.hp === 1 && G._sacAsk, 'Ask me: the choice is offered');
run(2.5); chk(G.P.down && !a.perma && G.party.includes(c2), 'no answer: the companion does not die, the hero falls');
// ---- capture on a lost boss fight ----
X.respawn(); run(2);
const fam = G.chapterInfo.fams.find((f) => !/ooze|slime|swarm|beast|wolf|spider|wurm|worm|elemental|golem|hound|bat|rat|crawler|maw|blob/i.test(f.name || f.id)) || G.chapterInfo.fams[0]; const mk = () => ({ id: 'hbT', x: G.P.pos.x + 20, z: G.P.pos.z, boss: true, level: 5, fam, comp: [0, 1, 2], seed: 9, biome: 'plains', nw: 1, fams: G.chapterInfo.fams, named: 'the Test Warden' }); const p = mk(); X.startEncounter(p); run(1.5);
chk(G.state === 'combat' && G.encPack && G.encPack.boss, 'a boss encounter');
a = G.allies.find((x) => x.kind === 'ally' && x.ch === c2); a.hp = 0; X.kill(a, G.enemies[0]); run(0.2);
X.cdata(c2).oath = 'never'; G.P.hp = 0; X.kill(G.P, G.enemies[0]); run(1);
chk(X.captives().length === 1 && !G.party.includes(c2), 'the downed companion is taken captive');
X.respawn(); run(2);
// rescue by beating the captor
X.startEncounter(p); run(1.5); close();
chk(X.captives().length === 0 && G.party.some((c) => c.name === n2), 'defeating the captor frees the captive');
// ---- abandonment: two further calamities ----
const c3 = G.party.find((c) => c.name === n2);
X.captives().push({ comp: c3.comp, level: c3.level, pack: 'nowhere', ch: G.chapter, win: 2, where: 'a test lair', captor: 'tests', mortal: false });
G.party.splice(G.party.indexOf(c3), 1);
G.chapter += 1; X.setupChapter(); chk(X.captives().length === 1, 'one further calamity: still held');
G.chapter += 2; X.setupChapter(); chk(X.captives().length === 0, 'the window closes');
const arec = X.fallenList().find((f) => f.name === n2 && f.cause === 'abandoned'); chk(arec && arec.cold, 'abandoned capture is a true death with a cold funeral');
// ---- the Revenant return ----
chk(!X.revEligible(arec), 'not before a camp rest');
X.ext().campN = (X.ext().campN || 0) + 1; chk(X.revEligible(arec), 'eligible after a camp rest');
G.gold = 100000; X.ext().mtomes = 0; chk(/mutation tome/.test(X.revenantRite(arec)), 'the rite needs a mutation tome');
X.ext().mtomes = 1; const g0 = G.gold, msg = X.revenantRite(arec);
const rv = G.party.find((c) => c.name === n2);
chk(rv && rv.race.id === 'revenant', 'they return as a Revenant: ' + msg.slice(0, 40));
chk(g0 - G.gold === 2500 + 25 * arec.level && X.mutationTomes() === 0, 'the price is paid in gold and a tome');
chk(rv.level === Math.max(1, G.P.ch.level - 2) && X.cdata(rv).wounds === 1, 'hero level −2, one wound');
const mh = X.deriveStats(rv).maxHp; X.cdata(rv).graveChill = false; const fh = X.deriveStats(rv).maxHp; X.cdata(rv).graveChill = true;
chk(Math.abs(mh / fh - 0.95) < 0.01, 'Grave Chill: −5% max health');
chk(!X.revEligible(arec) && /silent/.test(X.revenantRite(arec)), 'once per Chronicle');
X.saveGame(); X.loadGame(); run(0.5); const rv2 = G.party.find((c) => c.name === n2);
chk(rv2 && rv2.race.id === 'revenant' && rv2.kit && rv2.kit.length, 'the Revenant survives save/load with their kit');
console.log('TEST69', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
