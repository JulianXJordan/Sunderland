// Addendum 2: Imprinted Heralds, the Imprint Ward, and the Chronicle Cut
const { X, G, run, assert } = require('./harness.js');
X.boot(); G.canonWorld = false;
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
// (2) 10,000 seeded Cut draws: zero violations, reproducible from the seed
let viol = 0, nulls = 0; const t0 = Date.now();
for (let i = 0; i < 10000; i++) {
  const s = 'cut' + i, C = X.theCut(s); if (!C) { nulls++; continue; }
  const rs = C.races.map((id) => X.RACES.find((r) => r.id === id)), cs = C.classes.map((n) => X.CLASSES.find((c) => c.n === n)), ks = C.cals.map((id) => X.CAL.find((c) => c.id === id));
  if (new Set(C.races).size !== 7 || new Set(C.classes).size !== 7 || new Set(C.cals).size !== 9) viol++;
  if (X.cutRaceOk(rs, C.D, C.X) || X.cutClassOk(cs, C.D) || X.cutCalOk(ks, C.D, C.X)) viol++;
  if (i % 500 === 0 && JSON.stringify(X.theCut(s)) !== JSON.stringify(C)) viol++;
}
console.log('10,000 cuts in', ((Date.now() - t0) / 1000).toFixed(1), 's; failures', nulls, 'violations', viol);
chk(viol === 0 && nulls === 0, '10,000 Cut draws: zero guardrail violations, reproducible');
// a new world plays only its nine, in order; the hero is drawn from its 7 x 7
X.startNewGame({ name: 'C', raceI: 0, clsI: 0, seed: 'chron-1' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
const C = G.chron;
chk(C && C.races.includes(G.P.ch.race.id) && C.classes.includes(G.P.ch.cls.n), 'hero is of the Chronicle (race ' + G.P.ch.race.id + ', class ' + G.P.ch.cls.n + ')');
chk(G.chapterInfo.cal.id === C.cals[0] && X.calPick(G.seed, 9).id === C.cals[8], 'chapters follow the Cut\'s Index');
chk(X.CAL.find((c) => c.id === C.cals[0]).el === C.D, 'position 1 is Crowned (K1)');
// (3) position 9 reads the curve at calamity 28 (under the Dec 22 ruling: 25% of the published curve)
G.chapter = 9; const m9 = X.calamityMul(9); G.chron = null; const m28 = X.calamityMul(28); G.chron = C;
chk(Math.abs(m9.hp - m28.hp) < 1e-9 && Math.abs(m9.dmg - m28.dmg) < 1e-9, 'position 9 = calamity 28: x' + m9.hp.toFixed(2) + ' hp / x' + m9.dmg.toFixed(2) + ' dmg');
// the gods are untouched by the Cut, the Index or the Imprint
const gf = { id: 'god', name: 'God', shape: 'brute', abil: 'none', el: 'void', col: '#000', acc: '#fff', hp: 4, dmg: 2, spd: 3, sc: 2, seed: 9 };
G.realm = { phase: 'fight' }; const ga = X.makeEnemy(gf, 60, { boss: true }); const keep = [G.chron, G.wtr]; G.chron = null; G.wtr = null; const gb = X.makeEnemy(gf, 60, { boss: true }); [G.chron, G.wtr] = keep; G.realm = null;
chk(ga.maxHp === gb.maxHp && ga.atk === gb.atk, 'a god\'s stats are identical with and without the Chronicle');
// experience x3
G.P.ch.xp = 0; G.chron = null; X.addXp(20); const d1 = G.P.ch.xp; G.chron = C; G.P.ch.xp = 0; X.addXp(20); const d3 = G.P.ch.xp; G.P.ch.xp = 0;
chk(Math.abs(d3 - 3 * d1) <= 2, 'Chronicle XP x3 (' + d1 + ' -> ' + d3 + ')');
// (1) imprints differ by Dominant element in kit, strip element and name - not palette
G.chapter = 1; X.setupChapter();
const mk = (dom, dead) => { G.wtr.dom = dom; G.wtr.dead = dead; const e = X.makeEnemy(G.bossFam, 20, { boss: true }); return e; };
const e1 = mk('fire', 'tide'), e2 = mk('frost', 'storm');
chk(e1._imp && e2._imp && e1._imp.el !== e2._imp.el && X.IMPRINT[e1._imp.el].pr !== X.IMPRINT[e2._imp.el].pr && e1.name !== e2.name, 'imprints differ in kit, strip element and name (' + e1.name + ' / ' + e2.name + ')');
// resonance sets the Ward
const cal = G.chapterInfo.cal.el, other = ['fire', 'frost', 'storm', 'tide'].find((x) => x !== cal), other2 = ['venom', 'void', 'earth'].find((x) => x !== cal && x !== other);
const cr = mk(cal, other), st = mk(other, cal), gr = mk(other, other2);
chk(cr._ward.max === 4 && st._ward.max === 2 && gr._ward.max === 3, 'Ward 4 crowned / 3 grafted / 2 starved');
// the Ward: -8% per layer from every element but X; an X hit strips one layer; regrows after 30 s
G.wtr.dom = other; G.wtr.dead = other2;
const pack = Array.from(G.packs.values())[0]; G.P.pos.set(pack.x + 6, 0, pack.z); X.startEncounter(pack); run(1.5);
const b = X.makeEnemy(G.bossFam, 20, { boss: true }); b.pos.set(0, 0, -6); G.enemies.push(b); b.hp = b.maxHp = 1e7;
const sk = (el) => ({ el, mods: [], name: 't' });
let h0 = b.hp; X.dealHit({ atk: 1000, team: 'p', crit: 0 }, b, 1, sk('arcane')); const dNon = h0 - b.hp;
const layers0 = b._ward.n; h0 = b.hp; X.dealHit({ atk: 1000, team: 'p', crit: 0 }, b, 1, sk(other2));
chk(b._ward.n === layers0 - 1, 'an X hit strips one Ward layer');
chk(dNon > 0 && dNon < 1000 * 1.08 * (1 - 0.08 * layers0) + 1, 'non-X damage reduced by the full Ward');
chk(Math.abs(b._ward.t - 30) < 1e-6, 'regrowth timer set to 30 s'); b._ward.t = 0.05; run(0.3); chk(b._ward.n === layers0, 'the layer regrows when the timer runs out (state ' + G.state + ')');
for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(4); if (G.state !== 'explore') { X.leaveArena(); run(1); }
// Hunger is capped at 15% per fight
const sb = mk(other, cal); sb.maxHp = 1000; sb.hp = 500; for (let i = 0; i < 30; i++) { G.P._hungry = (G.time || 0) + 6; X.hurt(G.P, 1, sb); }
chk(sb._imp.hunger <= 150 + 1e-6 && sb.hp <= 650 + 1e-6, 'Hunger heals at most 15% of max health per fight (' + Math.round(sb._imp.hunger) + ')');
G.P.hp = G.P.maxHp;
// the ninth Herald ends the Index: no tenth lair, and the Sage opens the Godrealm
G.chapter = 10; X.setupChapter(); chk(!G.bossPack, 'no tenth Herald');
X.ext().realm = null; X.sageVisit(9); chk(X.ext().realm && X.ext().realm.open, 'the Sage opens the Godrealm after the ninth');
chk(/The Chronicle/.test(X.chronicleHtml()) && /Sealed/.test(X.chronicleHtml()), 'Chronicle page lists the nine and the Sealed');
console.log('TEST67', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
