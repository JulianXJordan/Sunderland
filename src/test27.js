const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'colo' }); run(2);
G.P.ch.level = 14; X.refreshPlayer(true);
// new skill shapes show up across many kits
const cnt = {};
for (let i = 0; i < 300; i++) for (const s of X.genKit('k' + i, X.RACES[i % X.RACES.length], X.CLASSES[i % X.CLASSES.length])) cnt[s.shape] = (cnt[s.shape] || 0) + 1;
console.log(JSON.stringify(cnt));
for (const s of ['curse', 'blessing', 'renew', 'drain', 'transform', 'flight']) ok(cnt[s] > 5, 'shape rolled ' + s + ' ' + cnt[s]);
// party with skills
const mkc = (ri, ci, nm) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 13, xp: 0, weapon: null }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Ana'), mkc(2, 5, 'Bo'), mkc(3, 7, 'Cy')];
G.gold = 5000; G.potions = 6;
ok(X.coloStart(0), 'enter beginner'); run(1.2);
ok(G.state === 'combat' && G.arena.r === 30, 'colo arena ' + G.state + ' ' + (G.arena && G.arena.r));
ok(G.arena.colliders.length === 0, 'open sand');
ok(G.waves.length === 4, 'four rounds');
// cast every new shape from the player and an ally
const sk = (shape, el) => ({ id: 'x', shape, el: el || 'fire', name: 'Test ' + shape, base: 'T', mods: ['weaken', 'expose'], tier: 1, slot: 2, power: 1.2, cd: 5, cost: 0, res: 'mana', seed: 3 });
let threw = null;
try {
  for (const s of ['curse', 'blessing', 'renew', 'drain', 'transform', 'flight']) { X.castSkill(G.P, sk(s), { x: 0, y: 0, z: -1 }, { x: 0, z: -6 }); X.castSkill(G.allies[0], sk(s, 'storm'), { x: 0, y: 0, z: -1 }, { x: 0, z: -6 }); run(0.3, () => { G.P.hp = G.P.maxHp; }); }
  ok(G.P.buffs.might > 0 && G.P.buffs.form > 0 && G.P.buffs.fly > 0, 'player buffs set');
  ok(G.allies[0]._form && G.allies[0].m.shape !== 'humanoid', 'ally transformed into ' + G.allies[0].m.shape);
  run(1, () => { G.P.hp = G.P.maxHp; }); ok(G.P.flyH > 1, 'player airborne ' + G.P.flyH);
  run(16, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
  ok(!(G.P.buffs.fly > 0) && !G.allies[0]._form, 'effects wore off');
} catch (e) { threw = e; }
ok(!threw, 'threw ' + (threw && threw.stack.split('\n').slice(0, 4).join(' | ')));
// potion on an ally
for (const x of G.allies) { x.down = false; x.hp = x.maxHp; } const a = G.allies.find((x) => x.kind === 'ally'); a.hp = a.maxHp * 0.2; G.potCd = 0;
const p0 = G.potions, h0 = a.hp; X.useAllyPotion(); ok(G.potions === p0 - 1 && a.hp > h0, 'ally potion');
a.down = true; G.potCd = 0; X.useAllyPotion(); ok(!a.down && a.hp > 0, 'revive with potion');
// fight through the bracket
let maxSkills = 0;
for (let k = 0; k < 120 && G.state === 'combat'; k++) run(1, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; maxSkills = Math.max(maxSkills, G.enemies.filter((e) => e.kit && e.kit.length).length); if (k % 3 === 2) for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
ok(maxSkills > 0, 'rivals carry kits');
ok(G.state === 'victory', 'won bracket ' + G.state);
ok(G.showcase, 'showcase running');
run(1); ok(G.state === 'victory' && G.showcase, 'still celebrating');
run(6); run(1);
ok(!G.showcase, 'showcase ended');
ok(X.coloRec().won[0], 'record');
console.log('state', G.state, 'dialog', !!G.dialog);
console.log('fails', fails); process.exit(fails ? 1 : 0);
