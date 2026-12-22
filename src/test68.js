// Addendum 4 (+ Addendum 7 §8): draught belt, item levels, Fate Marks, companion wounds
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'F', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
// recruit a companion and fight
const sp = X.townInfo(0, 0); G.P.pos.set(sp.x + 3.5, 0, sp.z + 0.5); run(1);
const npc = X.nearestNpc(G.P.pos.x, G.P.pos.z, 8); X.openDialog(npc);
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'why' } }) } }); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'recruit' } }) } }); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'leave' } }) } });
// migration: an old save with 30 potions and an over-cap item
G.potions = 30; G.bag.push({ name: 'Relic', slot: 'head', level: 77, q: 3 }); X.saveGame();
const sv = JSON.parse(X.localStorage.getItem(X.SAVE_KEY)); delete sv.ext.fate; delete sv.ext.salts; X.localStorage.setItem(X.SAVE_KEY, JSON.stringify(sv));
X.loadGame(); run(0.3); G.graceT = 9999; G.cutsOff = true;
chk(G.potions === 8 && X.salts() === 22, 'excess potions convert 1:1 to Draught Salts (' + G.potions + ' + ' + X.salts() + ')');
chk(X.marksSpent() === 0 && X.fate(), 'an old save gains five unspent Fate Marks');
chk(G.bag.find((i) => i.name === 'Relic').level === 60, 'item levels above 60 clamp to 60');
// a found draught on a full belt becomes salt
const s0 = X.salts(); X.collectDrop({ kind: 'potion' }, true); chk(G.potions === 8 && X.salts() === s0 + 1, 'a full belt turns a found draught to salt');
// item level clamp on new drops
const it = X.genItem(new X.RNG(3), 40, 'head', 0, G.P.ch.cls); chk(it.level <= G.P.ch.level + 3, 'drop level clamped to hero +3 (got ' + it.level + ')');
chk(G.party.length >= 1, 'companion recruited');
const cname = G.party[0].name; let comp = G.party[0];
function fight(fn) {
  for (let tries = 0; tries < 8; tries++) {
    const p = Array.from(G.packs.values()).find((q) => !G.defeated.has(q.id) && !q.boss && (q.nw || 1) <= 2 && !(q._skip) && Math.hypot(q.x - G.P.pos.x, q.z - G.P.pos.z) < 400);
    G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.5);
    const al = G.allies.find((a) => a.kind === 'ally' && a.ch && a.ch.name === cname);
    if (!al) { p._skip = true; for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(5); if (G.state !== 'explore') { X.leaveArena(); run(3); } run(1); continue; }
    if (fn) fn();
    for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(5, () => { for (const e of G.enemies) if (!e.dead) { e.hp = 0; X.kill(e, G.P); } });
    if (G.state !== 'explore') { X.leaveArena(); run(3); } run(1); return;
  }
  throw new Error('no fight with the companion');
}
const ally = () => { comp = G.party.find((c) => c.name === cname) || comp; return G.allies.find((a) => a.kind === 'ally' && a.ch && a.ch.name === cname); };
// Draught Sickness: a second charge inside 10 s heals 25% less
fight(() => { const P = G.P; G.potions = 8; P.hp = 1; G.potCd = 0; X.usePotion(); const h1 = P.hp - 1; P.hp = 1; G.potCd = 0; X.usePotion(); const h2 = P.hp - 1; console.log('draughts', h1.toFixed(0), h2.toFixed(0)); chk(h2 < h1 * 0.8 && h2 > h1 * 0.7, 'Draught Sickness: second charge heals 75%'); P.hp = P.maxHp; });
// a fall is a wound; the wound outlives the battle
fight(() => { const a = ally(); a.hp = 0; X.kill(a, G.enemies[0]); });
ally(); chk(X.compWounds(comp) === 1, 'a fall leaves one wound after the battle');
// five clean battles clear one wound
for (let i = 0; i < 5; i++) fight();
ally(); chk(X.compWounds(comp) === 0, 'five fall-free battles clear a wound (streak ' + X.cdata(comp).cleanStreak + ')');
// two falls, then a third fall in a later battle is death
fight(() => { const a = ally(); a.hp = 0; X.kill(a, G.enemies[0]); });
fight(() => { const a = ally(); a.hp = 0; X.kill(a, G.enemies[0]); });
ally(); chk(X.compWounds(comp) === 2, 'two falls: Mauled');
const mh = X.deriveStats(comp).maxHp; X.cdata(comp).wounds = 0; const fh = X.deriveStats(comp).maxHp; X.cdata(comp).wounds = 2;
chk(Math.abs(mh / fh - 0.9) < 0.01, 'Mauled: -10% max health');
fight(() => { const a = ally(); a.hp = 0; X.kill(a, G.enemies[0]); chk(a.perma, 'a fall at two wounds is death at the fall'); });
chk(!G.party.includes(comp), 'the dead companion has left the party');
// Fate Marks: each lost battle seals one; the fifth closes the Chronicle
for (let i = 1; i <= 4; i++) { const p = Array.from(G.packs.values())[0]; G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(0.5); X.defeat(); X.respawn(); run(0.5); }
chk(X.marksSpent() === 4 && !G.heroDead, 'four Falls seal four marks; the hero lives');
chk(G.potions === X.potCap(), 'the refill after a Fall is free');
chk(!/[0-9]/.test(X.fateGlyphs()), 'marks are shown as shapes, never a numeral');
const p5 = Array.from(G.packs.values())[0]; G.P.pos.set(p5.x + 6, 0, p5.z); X.startEncounter(p5); run(0.5); X.defeat();
chk(G.heroDead && X.marksSpent() === 5, 'the fifth Fall is permanent');
chk(X.fallenRecords().length === 1 && X.fallenRecords()[0].name === 'F', 'a Fallen Chronicle Record is kept');
chk(!JSON.parse(X.localStorage.getItem(X.SAVE_KEY)), 'the live save is closed');
console.log('TEST68', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
