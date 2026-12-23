// Addendum 4 remainder: ingredients & greater draughts, scars, Herald bar, Mortal capture, prison routes
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'W', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
let rn = 0; function recruit() { const d = X.genCompanion('seedA', 'w:' + (rn++), G.chapterInfo); const ch = { name: d.name, race: X.RACE_BY_ID[d.raceId], cls: X.CLS_BY_ID[d.clsId], level: Math.max(1, G.P.ch.level - 1), xp: 0, comp: d, weapon: null }; ch.kit = X.genKit(d.seed, ch.race, ch.cls); G.party.push(ch); G.recruited.add(d.id); return ch; }
// ingredients and the Surge
chk(X.ingr().n === 0, 'no ingredients at the start');
X.addIngr(9); const s0 = X.ext().salts || 0;
G.chapter = 5; chk(X.ingr().n === 0 && (X.ext().salts || 0) === s0 + 2, 'a Surge ends: 9 ingredients render to 2 salts');
G.chapter = 1; X.ingr(); X.addIngr(2);
// greater draughts
G.gold = 1000; const g0 = G.gold; G.potions = 4;
X.campfireClick('gcraft'); chk(X.greaterN() === 1 && g0 - G.gold === X.greaterCost() && X.ingr().n === 1, 'a greater draught costs ' + X.greaterCost() + ' gold and one ingredient');
const P = G.P; P.hp = P.maxHp * 0.2; G.potCd = 0; P.buffs.st = {}; X.stAdd(P, 'poison', 8, null);
const h0 = P.hp; X.usePotion(); chk(Math.abs((P.hp - h0) / P.maxHp - 0.6) < 0.02, 'greater draught heals 60% (' + ((P.hp - h0) / P.maxHp * 100).toFixed(0) + '%)');
chk(!X.stHas(P, 'poison') && X.greaterN() === 0, 'and cleanses one ailment');
P.hp = P.maxHp * 0.5; G.potCd = 0; X.ext().salts = 1; const n0 = G.potions; X.campfireClick('salt'); chk(G.potions === n0 + 1 && X.ext().salts === 0, 'a salt renders back into a draught');
// scars
const c = recruit(); X.cdata(c).wounds = 2; const s = X.assignScar(c, null);
chk(X.SCARS[s] && X.scarOf(c) === s, 'a Mauled companion carries one named scar (' + X.SCARS[s].n + ')');
chk(X.assignScar(c, null) === s, 'never more than one active scar');
X.cdata(c).scar = 'lung'; const hpL = X.deriveStats(c).maxHp; X.cdata(c).scar = null; const hpN = X.deriveStats(c).maxHp; X.cdata(c).scar = 'lung';
chk(Math.abs(hpL / hpN - 0.95) < 0.01, 'Scarred Lung: −5% max health');
X.cdata(c).wounds = 1; chk(X.scarOf(c) === 'lung', 'clearing a wound by streak does not remove the scar');
// kingdom treatment: needs an ingredient
X.ingr().n = 0; G.gold = 5000; chk(X.kingdomHeal(G.party.indexOf(c)) === false, 'kingdom treatment needs a local ingredient');
X.ingr().n = 1; chk(X.kingdomHeal(G.party.indexOf(c)) === true && !X.scarOf(c) && X.ingr().n === 0, 'treatment removes the scar and spends the ingredient');
// Herald bar
X.cdata(c).wounds = 2; chk(X.heraldBarred(c), 'a Mauled companion is barred from the Herald');
const fam = G.chapterInfo.fams.find((f) => !/ooze|slime|swarm|beast|wolf|spider|wurm|worm|elemental|golem|hound|bat|rat|crawler|maw|blob/i.test(f.name || f.id)) || G.chapterInfo.fams[0];
const bp = { id: 'hbW', x: G.P.pos.x + 20, z: G.P.pos.z, boss: true, level: 5, fam, comp: [0, 1, 2], seed: 9, biome: 'plains', nw: 1, fams: G.chapterInfo.fams, named: 'the Warden' };
X.startEncounter(bp); run(1.5);
chk(G.state === 'combat' && !G.allies.some((a) => a.ch === c), 'the barred companion stays out of the Herald fight');
chk(G.party.includes(c), 'but remains in the party');
for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(5, () => { for (const e of G.enemies) if (!e.dead) { e.hp = 0; X.kill(e, G.P); } }); if (G.state !== 'explore') { X.leaveArena(); run(3); } run(1);
// Mortal capture: a fall at two wounds at the close of a lost boss fight
X.cdata(c).wounds = 2; X.cdata(c).recovering = false; const c2 = recruit();
const bp2 = Object.assign({}, bp, { id: 'hbW2' }); X.cdata(c).wounds = 1; X.startEncounter(bp2); run(1.5); X.cdata(c).wounds = 2;
let a = G.allies.find((x) => x.ch === c); if (!a) chk(!!a, 'companion in the fight');
G.P.hp = 0; G.P.down = true; a.hp = 0; X.kill(a, G.enemies[0]);
chk(!a.perma && a.down && a._mortal, 'the fall at two wounds is held for capture, not death');
X.cdata(c).oath = 'never'; X.cdata(c2).oath = 'never'; G.P.down = false; G.P.hp = 0; X.kill(G.P, G.enemies[0]); run(1);
const cap = X.captives().find((x) => x.comp.id === c.comp.id); chk(cap && cap.mortal && cap.win === 1, 'captured Mortal, with the shortened window');
X.respawn(); run(2);
// prison route
G.P.pos.set(G.lair.x + 20, 0, G.lair.z); X.ensurePrisons(); const pp = G.packs.get('prison|' + c.comp.id);
chk(pp && pp.prison === c.comp.id, 'a jailer pack holds the captive near the lair');
G.P.pos.set(pp.x + 6, 0, pp.z); X.startEncounter(pp); run(1.5);
for (let k = 0; k < 6 && G.state === 'combat'; k++) run(3, () => { for (const e of G.enemies) if (!e.dead) { e.hp = 0; X.kill(e, G.P); } });
chk(!X.captives().some((x) => x.comp.id === c.comp.id) && G.party.some((x) => x.name === c.name), 'breaking the jailers frees the captive');
const back = G.party.find((x) => x.name === c.name); chk(back && X.heraldBarred(back), 'a rescued Mauled companion is recovering and sits out the next Herald');
console.log('TEST73', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
