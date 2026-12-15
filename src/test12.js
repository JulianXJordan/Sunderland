const { X, G } = require('./harness.js');
X.boot();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ seed: 'gear1', raceI: 0, clsI: 5, name: 'T' });
const ch = G.P.ch, rng = new X.RNG('g');
const base = X.deriveStats(ch);
// every class, slot, level
for (const cls of X.CLASSES) for (const sl of X.SLOTS) for (const lv of [1, 10, 30]) {
  const it = X.genItem(rng, lv, sl, lv > 20 ? 3 : 0, cls);
  ok(it && it.slot === sl && it.name && Number.isFinite(X.itemScore(it)), 'item ' + cls.n + sl);
  if (sl === 'weapon') ok(X.wtypes(cls).includes(it.type), 'weapon type');
}
// equip a full set, stats rise, models build for every tier
for (const sl of X.SLOTS) X.giveItem(X.genItem(rng, 20, sl, 2, ch.cls), true);
const st = X.deriveStats(ch);
ok(st.def > base.def && st.maxHp >= base.maxHp, 'stats rise ' + base.def + '->' + st.def);
let n = 0;
for (const cls of X.CLASSES) for (let t = 0; t < 4; t++) {
  const o = X.heroOpts({ race: X.RACES[n % 17], cls, level: 10 + t * 6, weapon: X.genItem(rng, 10, 'weapon', 0, cls), gear: {} });
  const gear = {}; for (const sl of X.SLOTS) if (sl !== 'weapon') gear[sl] = { t, c: '#8899aa', q: 5 + (t % 2) };
  o.gear = gear;
  const m = X.buildHumanoid(o); n++;
  X.animateModel(m, 1, 1, 0.016);
  ok(m.g && m.parts.armL, 'model');
}
// drops
X.startEncounter && 0;
const e = { pos: { x: 3, z: 3 }, level: 12, elite: true, boss: false, minion: false };
G.drops = [];
G.combatGroup = G.combatGroup || { add() {}, remove() {} };
for (let i = 0; i < 60; i++) X.dropLoot({ pos: { x: 3, z: 3 }, level: 12, elite: i % 3 === 0 });
ok(G.drops.length > 60, 'drops spawned ' + G.drops.length);
const before = G.gold, bag0 = (G.bag || []).length;
G.P.pos.x = 3; G.P.pos.z = 3; G.state = 'combat';
for (let k = 0; k < 400; k++) { G.P.pos.x = 3 + Math.sin(k) * 2; G.P.pos.z = 3 + Math.cos(k) * 2; X.updateDrops(0.05); }
X.settleDrops();
ok(G.gold > before, 'gold collected');
ok(G.drops.length === 0, 'all settled');
ok(G.bag.length <= X.BAG_MAX, 'bag cap');
try { X.saveGame(); } catch (e) { fails++; console.log('save threw', e.message); }
console.log('fails', fails, 'gold', G.gold, 'bag', G.bag.length);
process.exit(fails ? 1 : 0);
