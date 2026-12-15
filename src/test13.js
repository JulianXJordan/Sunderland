const { X, G } = require('./harness.js');
X.boot();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ seed: 'town13', raceI: 2, clsI: 7, name: 'T' });
// find a hamlet, a normal town, and a city
let H = null, T = null, Cc = null;
for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) { const t = X.townInfo(i, j); if (!t) continue; if (t.hamlet && !H) H = t; else if (t.city && !Cc) Cc = t; else if (!t.hamlet && !t.city && !t.home && !T) T = t; }
ok(H && T && Cc, 'found towns ' + !!H + !!T + !!Cc);
G.world = G.world || { add() {}, remove() {} };
for (const t of [H, T, Cc]) {
  const tiers = [];
  for (let rep = 0; rep <= 32; rep += 1) {
    G.townRep = {}; G.townRep[t.key] = rep;
    const tier = X.townTier(t); if (tiers[tiers.length - 1] !== tier) tiers.push(tier);
    if ([0, 3, 8, 16, 30].includes(rep)) { try { const b = X.buildTown(t); ok(b && b.npcs.length > 0, 'built npcs'); const roles = new Set(b.npcs.map((n) => n.data.role)); console.log(t.name, 'rep', rep, 'tier', tier, 'npcs', b.npcs.length, [...roles].join(',')); } catch (e) { fails++; console.log('build threw', t.name, rep, e.stack.split('\n').slice(0, 3).join('|')); } }
  }
  console.log('tiers', t.name, tiers.join('>'));
}
// grow via townRepAdd
G.townRep = {}; for (let i = 0; i < 9; i++) X.townRepAdd(H.key);
ok(X.townTier(H) === 2, 'hamlet grows to town ' + X.townTier(H));
// quests scale and shops
G.townRep = {}; G.townRep[T.key] = 20;
const b = X.buildTown(T), ch = G.P.ch;
for (const role of ['board', 'merchant', 'armorer', 'scholar', 'tamer', 'king', 'innkeeper']) {
  const npc = b.npcs.find((n) => n.data.role === role); if (!npc) { console.log('no', role, 'in', T.name, X.townTier(T)); continue; }
}
G.townRep[Cc.key] = 40;
const bc = X.buildTown(Cc); const need = ['board', 'armorer', 'scholar', 'tamer', 'king', 'guard', 'guild', 'merchant', 'priest', 'mayor'];
for (const r of need) ok(bc.npcs.some((n) => n.data.role === r), 'kingdom has ' + r);
G.gold = 500000; G.dialog = null;
const dlgs = [];
global.__d = dlgs;
for (const role of ['armorer', 'scholar', 'tamer', 'merchant', 'board', 'king']) {
  const npc = bc.npcs.find((n) => n.data.role === role); if (!npc) continue;
  G.dialog = npc;
  try {
    X.npcMenu(npc, 'hi');
    for (const a of ['armory', 'abuy:0', 'abuy:2', 'tomes', 'tbuy:0', 'tbuy:1', 'pets', 'pbuy:hound', 'pbuy:wisp', 'petinfo', 'town', 'sellspare', 'qoffer']) { G.dialog = npc; const h = X.shopClick(a, npc); }
  } catch (e) { fails++; console.log('shop threw', role, e.stack.split('\n').slice(0, 4).join('|')); }
}
ok(G.pet && G.pet.id === 'wisp', 'pet bought ' + (G.pet && G.pet.id));
const pet = X.makePet(G.pet); ok(pet && pet.maxHp > 0, 'pet entity');
X.syncPet(true); for (let i = 0; i < 60; i++) X.updatePet(0.016);
const q1 = X.genQuest(bc.npcs.find((n) => n.data.role === 'king').data, 0); ok(q1 && /Royal/.test(q1.title), 'royal quest ' + q1.title);
const q2 = X.genQuest(bc.npcs.find((n) => n.data.role === 'board').data, 1); console.log('board quest', q2.title, q2.reward.xp, q2.tier);
console.log('gold', G.gold, 'bag', G.bag.length, 'fails', fails);
process.exit(fails ? 1 : 0);
