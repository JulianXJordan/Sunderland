const { X, G, run } = require('./harness.js');
X.boot();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'ovh' });
G.P.ch.level = 12; G.graceT = 0;
const fams = G.chapterInfo.fams;
const base = (o) => Object.assign({ x: 0, z: 0, comp: [0, 1], fam: fams[0], level: 12, nw: 1 }, o);
// summons differ by element and wording
const kinds = new Set();
for (const el of Object.keys(X.EL)) for (const nm of ['Searing Calling', 'Pact of Ruin']) {
  const sk = { shape: 'summon', el, name: nm, base: nm, mods: [], tier: 1 }, k = X.summonKind(sk);
  kinds.add(k.n); ok(X.summonText(sk).indexOf(k.n) > 0, 'text ' + nm);
  const mn = X.makeSummon(G.P, sk, 5); ok(mn.maxHp > 0 && mn.m && mn.name === k.n, 'summon made ' + k.n);
}
ok(kinds.size >= 20, 'distinct summons ' + kinds.size);
// colossus fight in its own arena
G.state = 'explore'; X.startEncounter(base({ id: 'c9', enc: 'colossus', level: 32 })); run(1.2);
ok(G.arena.r === 50 && G.arena.colliders.length === 0, 'colossus arena r ' + G.arena.r + ' cols ' + G.arena.colliders.length);
let thrown = null, stag = 0, maxFx = 0;
try {
  run(40, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; const c = X.colossusOf(); if (c) { if (c.vuln > 0) stag++; c.hp = Math.max(c.maxHp * 0.02, c.hp - c.maxHp * 0.0009); } maxFx = Math.max(maxFx, G.fx.length); });
} catch (e) { thrown = e; }
ok(!thrown, 'colossus threw ' + (thrown && thrown.stack.split('\n').slice(0, 4).join('|')));
ok(stag > 0, 'staggered'); ok(maxFx > 2, 'telegraphs shown ' + maxFx);
const c = X.colossusOf(); ok(c && c.enraged, 'enraged');
for (let k = 0; k < 30 && G.state === 'combat'; k++) run(1, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
ok(G.state === 'victory', 'colossus dead ' + G.state); G.lootT = 0; run(3); ok(G.state === 'explore', 'back ' + G.state);
// army with warlord, formation, ally company
G.ext.frep = { crown: 35 };
G.state = 'explore'; G.graceT = 0; X.startEncounter(base({ id: 'a9', enc: 'army', nw: 3, npc: true, fid: 'veil' })); run(1.2);
ok(G.arena.r === 40, 'army arena'); ok(G.allies.filter((a) => a.temp).length === 7, 'ally company ' + G.allies.filter((a) => a.temp).length);
try {
  for (let k = 0; k < 80 && G.state === 'combat'; k++) run(1.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; if (G.waveI >= G.waves.length && G.armyCmd && !G.armyCmd.dead) X.hurt(G.armyCmd, 1e12, G.P); else if (G.waveI < G.waves.length) for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
} catch (e) { fails++; console.log('army threw', e.stack.split('\n').slice(0, 4).join('|')); }
ok(G.armyCmd, 'warlord existed'); ok(G.armyRout, 'rout triggered');
for (let k = 0; k < 30 && G.state === 'combat'; k++) run(1, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
ok(G.state === 'victory', 'army won ' + G.state);
// voices do not throw without speech support
X.speak('Hold the line!', { name: 'Bram' }, true); X.vocalize('Hold the line!', { name: 'Bram' });
console.log('summons', Array.from(kinds).join(', '));
console.log('fails', fails); process.exit(fails ? 1 : 0);
