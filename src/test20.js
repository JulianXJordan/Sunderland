const { X, G, run } = require('./harness.js');
X.boot();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'fac' });
G.P.ch.level = 12; X.refreshPlayer && X.refreshPlayer(true);
G.graceT = 0;
const fams = G.chapterInfo.fams;
function fight(pack, label, secs) {
  G.state = 'explore'; G.graceT = 0;
  X.startEncounter(pack); run(1.2);
  ok(G.state === 'combat', label + ' state ' + G.state);
  let maxE = 0;
  try {
    run(secs || 6, () => { G.P.hp = G.P.maxHp; maxE = Math.max(maxE, G.enemies.length); });
    for (let k = 0; k < 40 && G.state === 'combat'; k++) run(1.2, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e9, G.P); });
  } catch (e) { fails++; console.log('THREW', label, e.stack.split('\n').slice(0, 4).join(' | ')); }
  ok(G.state === 'victory', label + ' victory ' + G.state);
  G.lootT = 0; run(3, () => { G.P.hp = G.P.maxHp; });
  if (G.dialog) return maxE;
  ok(G.state === 'explore', label + ' back to explore ' + G.state);
  return maxE;
}
const base = (o) => Object.assign({ x: 0, z: 0, comp: [0, 1], fam: fams[0], level: 12, nw: 1 }, o);
const wA = X.buildSpecialWaves(base({ id: 'a1', enc: 'army', nw: 3, npc: false }));
ok(wA.length === 3 && wA.every((w) => w.length >= 10 && w.length <= 18), 'army wave sizes ' + wA.map((w) => w.length));
console.log('army monsters maxE', fight(base({ id: 'a1', enc: 'army', nw: 2, npc: false }), 'army-mon'));
console.log('army npc maxE', fight(base({ id: 'a2', enc: 'army', nw: 2, npc: true, fid: 'iron' }), 'army-npc'));
const r0 = X.facRep('crown') + X.facRep('veil');
fight(base({ id: 'w1', enc: 'war', fid: 'crown', fid2: 'veil' }), 'war');
ok(X.facRep('crown') + X.facRep('veil') !== r0 || X.facRep('crown') !== 0, 'war moved rep');
fight(base({ id: 'd1', enc: 'dark', fid: 'thorn', level: 15 }), 'dark');
ok(X.facRep('thorn') <= -9, 'dark rep ' + X.facRep('thorn'));
ok(X.totalBounty() > 0, 'bounty posted ' + X.totalBounty());
const cw = X.buildSpecialWaves(base({ id: 'c1', enc: 'colossus', level: 32 }));
ok(cw[0][0].colossal && cw[0][0].level === 32, 'colossus spec');
fight(base({ id: 'c1', enc: 'colossus', level: 32 }), 'colossus');
// bounty ambush
G.ext.bT = 0.1; G.P.pos.set(900, 0, 900); G.state = 'explore'; G.graceT = 0;
for (const [k, p] of Array.from(G.packs)) X.removePack(p);
run(1.5, () => { G.P.hp = G.P.maxHp; });
ok(G.encPack && G.encPack.enc === 'bounty', 'bounty ambush ' + (G.encPack && G.encPack.enc) + ' ' + G.state);
for (let k = 0; k < 30 && G.state !== 'victory'; k++) run(1, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e9, G.P); });
G.lootT = 0; run(3);
ok(G.state === 'explore', 'after bounty ' + G.state);
// envoy quest chain
const d = X.envoyData('crown'); d.loc = { x: 0, z: 0, name: 'Here', tkey: '', kind: 'town' };
for (let n = 0; n < 6; n++) { const q = X.genQuest(d, n); ok(q && q.chain && q.chain.of === 6 && q.fid === 'crown', 'envoy quest ' + n); }
ok(X.factionsHtml().length > 200, 'factions html');
// mega dungeon with camp
const lm = { key: '1,1', x: 500, z: 500, biome: 'forest', name: 'The Elder Oak' };
const mi = X.megaInfo(lm); ok(mi.rooms >= 50 && mi.rooms <= 100, 'mega rooms ' + mi.rooms);
const mp = X.megaPack(lm);
G.state = 'explore'; G.graceT = 0; X.startEncounter(mp); run(1.2);
let camp = false;
for (let room = 0; room < 12 && !camp; room++) {
  for (let k = 0; k < 40 && G.state === 'combat'; k++) run(1, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e9, G.P); });
  G.lootT = 0; run(2.5, () => { G.P.hp = G.P.maxHp; });
  if (G.dialog && G.dialog.camp) camp = true;
}
ok(camp, 'camp reached, room ' + G.dgRoom); ok(G.dgRoom === 9, 'camp at 10th chamber ' + G.dgRoom);
ok(G.ext.mega[mi.key] === 10, 'checkpoint ' + G.ext.mega[mi.key]);
X.campClick('crest'); X.campClick('cpot'); X.campClick('cexit'); run(2);
ok(G.state === 'explore', 'left dungeon ' + G.state); ok(!G.dgDone.has(mi.key), 'not marked done');
ok(X.megaPack(lm).startRoom === 10, 'resume at camp');
// day/night & weather
G.tod = 0; run(1); const n1 = G.sun.intensity; G.tod = 0.5; run(1); ok(G.sun.intensity > n1, 'day brighter than night ' + n1 + ' ' + G.sun.intensity);
ok(typeof X.clockText() === 'string', 'clock');
// biomes
const seen = new Set(); for (let i = 0; i < 4000; i++) seen.add(X.biomeAt((i % 63) * 190 - 6000, Math.floor(i / 63) * 190 - 6000));
console.log('biomes', Array.from(seen).join(','));
ok(seen.size >= 11, 'biome variety ' + seen.size);
// progression
ok(X.tierOf(17) === 1 && X.tierOf(18) === 2 && X.tierOf(30) === 3 && X.tierOf(50) === 4, 'tiers');
ok(X.SLOT_LEVELS.join() === '1,5,10,15,20', 'slots');
console.log('fails', fails);
process.exit(fails ? 1 : 0);
