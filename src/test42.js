const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'Sail', raceI: 0, clsI: 0, seed: 'saltwind' }); run(1);
G.P.ch.level = 10; X.refreshPlayer(true);
// origin is land
ok(X.heightAt(0, 0) > X.WL, 'home is dry');
// survey: ocean fraction, dock towns, sea landmarks
let oc = 0, n = 0; for (let x = -3000; x <= 3000; x += 100) for (let z = -3000; z <= 3000; z += 100) { n++; if (X.isOcean(x, z)) oc++; }
console.log('ocean fraction', (oc / n).toFixed(2)); ok(oc / n > 0.05 && oc / n < 0.6, 'some ocean');
const docks = []; for (let cx = -12; cx <= 12; cx++) for (let cz = -12; cz <= 12; cz++) { const t = X.townInfo(cx, cz); if (t && X.dockInfo(t)) docks.push(t); }
console.log('dock towns', docks.length); ok(docks.length >= 2, 'dock towns exist');
const kinds = {}; for (let cx = -15; cx <= 15; cx++) for (let cz = -15; cz <= 15; cz++) { const f = X.seaFeat(cx, cz); if (f) kinds[f.kind] = (kinds[f.kind] || 0) + 1; }
console.log('sea features', JSON.stringify(kinds)); ok(kinds.island && kinds.atlantis && kinds.wreck, 'islands and sea landmarks');
docks.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
const t = docks[0], d = X.dockInfo(t); console.log('nearest dock', t.name, Math.round(t.x), Math.round(t.z));
// shipwright
const sw = { data: X.shipwrightData(t) }; ok(sw.data && sw.data.role === 'shipwright', 'shipwright');
let opts = []; X.shopMenu(sw, opts); ok(opts.some((o) => o[1] === 'swbuy' && /300/.test(o[0])), 'buy for 300');
G.P.pos.set(d.x0, 0, d.z0); G.gold = 1000; X.shopClick('swbuy', sw); ok(G.gold === 700 && X.shipState().ship, 'bought ship');
X.shopClick('swcrew', sw); ok(X.shipState().crew === 1 && G.gold === 550, 'hired deckhand');
X.startSail(t.key); run(1); ok(G.sail, 'sailing');
// walking out into deep water is impossible, but the ship sails
const s0 = { x: G.sail.x, z: G.sail.z }; G.keys.KeyW = true; run(6); G.keys.KeyW = false;
const moved = Math.hypot(G.sail.x - s0.x, G.sail.z - s0.z); console.log('sailed', moved.toFixed(1)); ok(moved > 20, 'ship moves');
ok(Math.abs(G.P.pos.x - G.sail.x) < 0.01, 'player rides the ship');
ok(X.heightAt(G.sail.x, G.sail.z) < X.WL - 1, 'still on water');
// pirates attack
G.cutsOff = true; G.graceT = 0; X.seaBattle('pirates'); run(1.5);
ok(G.state === 'combat' && G.arena.shipRects && G.arena.shipRects.length === 4, 'boarding arena: two ships + planks');
ok(G.waves.length >= 3 && G.waves.length <= 5, 'waves ' + G.waves.length);
ok(G.allies.some((a) => /Deckhand/.test(a.name)), 'deckhand fights');
const allN = G.waves.flat(); ok(allN.some((s) => s.hero && s.hero.fid === 'pirate') && G.waves[G.waves.length - 1].some((s) => s.boss), 'pirates and a captain');
console.log('wave mix', G.waves.map((w) => w.map((s) => s.hero ? (s.boss ? 'CAP' : 'P') : s.fam.name[0]).join('')).join(' / '));
// everyone stands on a deck
run(1); ok(G.enemies.every((e) => G.arena.h(e.pos.x, e.pos.z) > 1), 'foes on deck');
for (let k = 0; k < 60 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
ok(G.state === 'victory', 'won at sea ' + G.state);
const g0 = G.gold; run(10); ok(G.state === 'explore' && G.sail, 'back sailing after win'); ok(G.gold > g0, 'plunder');
// colossus: cannons
G.graceT = 0; X.seaBattle('whale'); run(2);
const c = X.seaColossus(); ok(c && c.seaCol === 'whale', 'leviathan');
const gun = G.seaFight.guns[0]; G.P.pos.set(gun.x, G.P.pos.y, gun.z); ok(X.nearGun(G.P) === gun, 'at the cannon');
const hp0 = c.hp; X.fireGun(G.P, gun); run(1.5, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); console.log('cannon dmg', Math.round(hp0 - c.hp), 'of', Math.round(c.maxHp)); ok(c.hp < hp0, 'cannon hurts it');
// melee ally runs to a gun
const mel = G.allies.find((a) => a.ch && X.WPN[a.ch.cls.weapon].kind === 'melee');
if (mel) { run(4, () => { G.P.inv = 1; G.P.hp = G.P.maxHp; }); ok(G.seaFight.guns.some((g) => Math.hypot(g.x - mel.pos.x, g.z - mel.pos.z) < 2.5), 'melee ally mans a gun'); }
// lose: ship sinks, wash ashore, price doubles at that shipwright
G.cutsOff = false; G.P.inv = 0; X.hurt(G.P, 1e9, c); run(0.2); if (G.state === 'combat') X.defeat();
ok(G.cut, 'sinking cut'); let nn = 0; while (G.cut && nn++ < 200) run(0.5);
ok(G.state === 'explore' && !G.sail, 'washed ashore ' + G.state); ok(X.heightAt(G.P.pos.x, G.P.pos.z) > X.WL, 'on dry land');
ok(!X.shipState().ship && X.shipPrice(t.key) === 600, 'ship lost, price doubled: ' + X.shipPrice(t.key));
opts = []; X.shopMenu(sw, opts); ok(opts.some((o) => o[1] === 'swbuy' && /600/.test(o[0])), 'shipwright asks 600');
// buy again, sail and dock at another harbour
G.cutsOff = true; G.gold = 2000; X.shopClick('swbuy', sw); X.startSail(t.key); run(1);
const t2 = docks[1], d2 = X.dockInfo(t2); G.sail.x = d2.x1; G.sail.z = d2.z1; G.sail.v = 0; run(0.5);
const lm = X.lmNear(G.P); ok(lm && lm.dock && lm.t.key === t2.key, 'can dock at ' + t2.name);
X.startEncounter(X.megaPack(lm)); run(1.5); ok(!G.sail && X.shipState().ship.at === t2.key, 'docked, ship moored');
console.log(fails ? 'fails ' + fails : 'ALL OK'); process.exit(0);
