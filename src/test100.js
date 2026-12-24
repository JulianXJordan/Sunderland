// Addendum 13 step 1: twenty forms, the hero's own form, the transform hunt, tome sources, honest cover, the potion faucet
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const ELS = Object.keys(X.EL);
chk(ELS.length === 20 && ELS.every((e) => X.FORM_SHAPE[e]), '20/20 elements have a form shape');
const names = ELS.map((e) => X.formNameOf(e));
const nineOwn = Object.keys(X.FORM13).every((e) => ELS.filter((o) => X.formNameOf(o) === X.formNameOf(e)).length === 1);
chk(nineOwn && X.formNameOf('gravity') === 'Fallen Colossus' && X.formNameOf('fire') === 'Elder Dragon', 'the nine new elements each have their own form, none borrows (' + names.join(', ') + ')');
let built = 0; for (const e of ELS) { try { const m = X.formModel({ formEl: e, name: 'x' }); if (m && m.g) built++; } catch (er) { console.log(e, er.message); } } chk(built === 20, 'every form builds a body');
// the hero's own form
const sk = { k: 't', shape: 'transform', el: 'gravity', name: 'Aspect of the Hunt', tier: 1, mods: [], power: 1, cd: 32 };
X.startForm(G.P, sk);
chk(G.P._formView && G.P._formView.parent === G.camera && (!G.vm || G.vm.visible === false), 'the hero becomes the form: its limbs in the view, the weapon put away');
X.endForm(G.P); chk(!G.P._formView && (!G.vm || G.vm.visible), 'and reverts cleanly at expiry');
// the hunt: martial/nature/shadow/tank archetypes see a transform across a run's 19 Insights in ≥ 75% of seeds; others never
const cls = (arch) => ({ arch }); let hit = 0, zero = 0;
for (let s = 0; s < 400; s++) { let got = false; for (let i = 0; i < 19; i++) if (X.transformRoll(new X.RNG('s' + s + '|' + i), cls('martial'), null)) got = true; if (got) hit++; }
for (let s = 0; s < 100; s++) for (let i = 0; i < 19; i++) if (X.transformRoll(new X.RNG('z' + s + '|' + i), cls('arcane'), null)) zero++;
chk(hit / 400 >= 0.75, 'weighted archetypes: ' + Math.round(hit / 4) + '% of seeds offered a transform');
chk(zero === 0, 'zero-weight archetypes: none');
// tome sources: every village and above has a scholar
let towns = 0, withS = 0; for (const [k, b] of X.TOWNS) { const t = X.townByKey(k); if (!t || b.ruin || X.townTier(t) < 1) continue; towns++; if (b.npcs.some((n) => n.data && n.data.role === 'scholar')) withS++; }
for (const [k, b] of Array.from(X.TOWNS)) { const t = X.townByKey(k); if (t) { G.world.remove(b.group); X.TOWNS.delete(k); const nb = X.buildTown(t); X.TOWNS.set(k, nb); } }
towns = 0; withS = 0; for (const [k, b] of X.TOWNS) { const t = X.townByKey(k); if (!t || b.ruin || X.townTier(t) < 1) continue; towns++; if (b.npcs.some((n) => n.data && n.data.role === 'scholar')) withS++; }
chk(towns > 0 && withS === towns, 'every Village-tier-or-above town keeps a tome source (' + withS + '/' + towns + ')');
// honest cover
chk(!X.isCover({ x: 0, z: 0, r: 1 }) && !X.isCover({ x: 0, z: 0, r: 1, h: 0.6 }) && X.isCover({ x: 0, z: 0, r: 1, h: 1.2 }) && X.isCover({ x: 0, z: 0, r: 1, pillar: true }), 'only true cover blocks: dressing and low geometry never eat arrows');
G.arena = { colliders: [{ x: 0, z: 5, r: 1.2, _gy: 0 }], r: 22, h: () => 0 }; G.inArena = true;
const p1 = { x: 0, y: 1.2, z: 7, vx: 0, vz: 1, el: 'fire', beh: 'direct', mult: 1, hit: new Set() };
chk(X.structureTest(p1, 0, 1.2, 3) === false, 'an arrow passes set dressing');
G.arena.colliders = [{ x: 0, z: 5, r: 1.2, h: 2.0, _gy: 0 }]; const p2 = { x: 0, y: 1.2, z: 7, vx: 0, vz: 1, el: 'fire', beh: 'direct', mult: 1, hit: new Set() };
G.proj = G.proj || []; chk(X.structureTest(p2, 0, 1.2, 3) === true, 'true cover still blocks');
// the faucet
chk(X.potionKeep(5) === 1 && X.potionKeep(15) === 0.5 && X.potionKeep(25) === 0.25 && X.potionKeep(35) === 0.125 && X.potionKeep(45) === 0, 'the throttle: full / half / quarter / eighth / dry');
G.potions = 8; X.ext().salts = 40; G.drops = []; const gold0 = []; let pots = 0, golds = 0;
const e = { pos: new X.THREE.Vector3(0, 0, 0), level: 10, elite: true, boss: false };
for (let i = 0; i < 300; i++) { G.drops = []; X.dropLoot(e); pots += G.drops.filter((d) => d.kind === 'potion').length; golds += G.drops.filter((d) => d.kind === 'gold').length; }
chk(pots === 0 && golds > 300, 'above 40 carried, potions stop and become coin (' + pots + ' potions, ' + golds + ' gold drops)');
X.ext().salts = 0; G.potions = 2; pots = 0; for (let i = 0; i < 300; i++) { G.drops = []; X.dropLoot(e); pots += G.drops.filter((d) => d.kind === 'potion').length; }
chk(pots > 20, 'a dry hero finds them at today\'s rate (' + pots + ')');
const b = { pos: new X.THREE.Vector3(0, 0, 0), level: 10, elite: true, boss: true }; X.ext().salts = 99; G.drops = []; X.dropLoot(b); chk(G.drops.some((d) => d.kind === 'potion'), 'a boss\'s potion is a reward, never throttled');
console.log('TEST100', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
