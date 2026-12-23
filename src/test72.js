// Addendum 4 §4: Crown mechanics
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'C', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
chk(X.crownTier() === null, 'calamity 1: no Crown');
G.chapter = 15; chk(X.crownTier() === 'prelude', 'index 14–19: Crown Prelude'); G.chapter = 22; chk(X.crownTier() === 'crown', 'index 20+: Crown');
chk(X.crownFor('s', 3, 'earth').id === 'anchor' && X.crownFor('s', 3, 'frost').id === 'prism' && X.crownFor('s', 3, 'fire').id === 'anvil', 'Crown chosen by calamity element');
chk(X.crownFor('s', 3, 'zzz').id === X.crownFor('s', 3, 'zzz').id, 'hash fallback is deterministic');
chk(X.crownFor('s', 3, 'earth', null, 'earth').id !== 'anchor', 'never duplicates the Imprint element');
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2);
G.P.maxHp = G.P.hp = 1e7; G.P.inv = 1e9;
function herald(id) {
  for (const e of G.enemies) if (e._crown || e.crownObj) { e.hp = 0; e.dead = true; }
  const H = X.makeEnemy(G.bossFam, 20, { boss: true }); H.pos.set(G.P.pos.x + 8, 0, G.P.pos.z); G.enemies.push(H); G.combatGroup.add(H.mesh); G.combatGroup.add(H.bar);
  H.maxHp = H.hp = 10000; H.def = 0; H.inert = true; H._crown.C = X.CROWNS.find((c) => c.id === id); H._crown.done = {}; H._crown.t = 0; H._crown.cyc = 0; G._crownH = H; return H;
}
const dmg = (H, a, o) => { const h0 = H.hp; for (let i = 0; i < 3; i++) X.hurt(H, a, G.P, o); return (h0 - H.hp) / 3; }; // the class passive makes every third hit 1.4×: average over three
// Anchor
let H = herald('anchor'); chk(H._crown && H._crown.tier === 'crown', 'the Herald wears a Crown');
H.hp = 6500; X.crownStep(H, 0.1); const anc = H._crown.anchor; chk(anc && Math.abs(anc.maxHp - 800) < 1, 'Anchor rises at 66% with 8% of max health');
const a1 = dmg(H, 100); anc.hp = 0; X.kill(anc, G.P); const a2 = dmg(H, 100); chk(a1 < a2 * 0.6, 'while the Anchor stands the Herald takes half (' + a1.toFixed(0) + ' vs ' + a2.toFixed(0) + ')');
// Prism Veil
H = herald('prism'); H.hp = 6500; X.crownStep(H, 0.1); chk(H._crown.veil === 8, 'Prism Veil at 66% for 8 s');
H._crown.veil = 0; const p0 = dmg(H, 100); H._crown.veil = 8; const p1 = dmg(H, 100); H._crown.crack = 0; const p2 = dmg(H, 100, { reaction: true }); chk(Math.abs(p1 / p0 - 0.25) < 0.02 && p2 >= 99 * 1.13, 'veiled: direct 25%, reactions full (' + p1.toFixed(0) + '/' + p2.toFixed(0) + ')');
for (let i = 0; i < 6; i++) dmg(H, 100); chk(!(H._crown.veil > 0), 'raw hits crack the veil (the slower road)');
// Anvil
H = herald('anvil'); H.hp = 7400; X.crownStep(H, 0.1); const ch = H._crown.chain; chk(ch && ch.chainbound, 'Anvil forges a Chainbound add at 75%');
ch.maxHp = ch.hp = 1e6; const v1 = dmg(H, 100); const c0 = H._crown.chain; H._crown.chain = null; const v0 = dmg(H, 100); H._crown.chain = c0; chk(Math.abs(v1 / v0 - 0.75) < 0.02, '25% of damage transfers to the add (' + v1.toFixed(0) + ')');
ch.hp = 0; X.kill(ch, G.P); X.crownStep(H, 0.1); const v2 = dmg(H, 100); H._crown.exposed = 0; const v3 = dmg(H, 100); chk(Math.abs(v2 / v3 - 1.25) < 0.02, 'killing the add exposes the Herald (' + v2.toFixed(0) + ')');
// Borrowed Hour
H = herald('hour'); H.hp = 6000; X.crownStep(H, 0.1); dmg(H, 1500); X.crownStep(H, 0.1); chk(H._crown.rew && H._crown.rew.amt >= 1499, 'Borrowed Hour begins at 50%, measuring the last 4 s');
X.stAdd(H, 'frozen', 2, G.P); chk(!H._crown.rew, 'hard control cancels the rewind');
// Toll
H = herald('toll'); X.crownStep(H, 0.1); const clap = H._crown.clapper; chk(clap && Math.abs(clap.maxHp - 1000) < 1, 'the clapper has 10% of max health');
H._crown.t = 30; X.crownStep(H, 0.01); chk(H._crown.toll, 'the bell begins to toll at 30 s');
const ph = G.P.hp; G.P.inv = 0; G.P.pos.set(H._crown.shelters[0].x, 0, H._crown.shelters[0].z); X.crownStep(H, 3.1); chk(G.P.hp === ph && !X.stHas(G.P, 'dread'), 'a hero in a shelter is untouched'); G.P.inv = 1e9;
clap.hp = 0; X.kill(clap, G.P); X.crownStep(H, 0.1); chk(H._crown.silenced, 'breaking the clapper silences the Toll');
// Starfall
H = herald('starfall'); H._crown.t = 12; X.crownStep(H, 0.01); chk(H._crown.stars.length >= 1, 'Starfall marks circles at heroes');
// Bloom
H = herald('bloom'); H._crown.t = 25; X.crownStep(H, 0.01); chk(H._crown.bloom && H._crown.bloom.list.length === 3, 'three blooms appear on the clock');
// Prelude: one cycle / one threshold
G.chapter = 15; H = herald('anchor'); H._crown.tier = 'prelude'; H.hp = 3000; X.crownStep(H, 0.1); chk(H._crown.done['a0.66'] && !H._crown.done['a0.33'], 'a Prelude uses one threshold only');
console.log('TEST72', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
