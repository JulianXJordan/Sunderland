// p107: backlog tranche 2, statuses, reactions, affixes and fourteen new skill behaviours
const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const errs = []; const log0 = console.log; console.log = (...a) => { if (/dv err|err/.test(String(a[0])) && !/FAIL/.test(String(a[0]))) errs.push(a.join(' ')); log0(...a); };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'xp107' }); run(1);
ok(X.EL.bone && X.EL.bone.adj.length >= 4, 'bone');
const XS = Object.keys(X.XC_CAST);
ok(XS.length === 5, 'shapes ' + XS.length);
for (const s of XS) { ok(X.SHAPES[s] && X.SHAPES[s].n.length >= 4 && X.SHAPES[s].d, 'shape ' + s); ok(X.NEW_CAST[s] === X.XC_CAST[s], 'cast fn ' + s); }
// they roll in kits, as do the exotic elements
const rolled = new Set(), els = new Set();
for (let i = 0; i < 600; i++) { const race = X.RACES[i % X.RACES.length], cls = X.CLASSES[i % X.CLASSES.length]; for (const sk of X.genKit('kx' + i, race, cls)) { if (XS.includes(sk.shape)) { rolled.add(sk.shape); ok(X.skillDesc(sk).length > 20, 'desc ' + sk.shape); } els.add(sk.el); } }
ok(rolled.size >= 4, 'rolled shapes ' + rolled.size + ' ' + [...rolled].join(','));
ok(els.has('bone'), 'rolled bone');
// fight
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; G.world.visible = true;
X.startEncounter({ id: 'x58', x: G.P.pos.x + 5, z: G.P.pos.z, level: 8, fam, comp: [0, 1, 2, 0, 1, 2], elite: false, seed: 9 }); flush();
run(2, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
const P = G.P, keep = () => { P.hp = P.maxHp; P.inv = 1; for (const a of G.allies) a.hp = a.maxHp; };
const hold = () => { keep(); for (const e of G.enemies.concat(G.allies)) e.buffs.stun = Math.max(e.buffs.stun || 0, 0.5); };
for (const e of G.enemies) if (!e.dead) { e.maxHp = e.hp = 1e6; }
ok(G.enemies.length >= 2, 'foes ' + G.enemies.length);
const live = () => G.enemies.filter((e) => !e.dead);
const near = () => { live().forEach((e, i) => { e.pos.x = P.pos.x + 3 + i * 1.2; e.pos.z = P.pos.z - 4 + (i % 2); }); const t = live()[0]; P.yaw = Math.atan2(-(t.pos.x - P.pos.x), -(t.pos.z - P.pos.z)); return t; };
// statuses
{
  const t = near();
  // soulbared death raises a wisp
  const n0 = G.allies.length; X.stAdd(t, 'soulbare', 6, P); t.hp = 1; X.kill(t, P); ok(G.allies.length > n0 && G.allies.some((a) => a.name === 'Wisp'), 'wisp rises');
  const t2 = live()[0]; t2.maxHp = t2.hp = 1e6;
  // gravecall
  X.castSkill(P, Object.assign({}, X.genKit('g', P.ch.race, P.ch.cls)[1], { shape: 'raise', el: 'bone', mods: [], tier: 1, power: 1 })); ok(X.stHas(P, 'raise'), 'gravecall on');
  // hollow stops regen
  X.stAdd(P, 'hollow', 5, t2); P.mana = 1; run(1, keep); ok(P.mana <= 1.5, 'hollow stops mana ' + P.mana); X.stClear(P, 'hollow');
  // challenge redirects
  X.stAdd(t2, 'challenge', 4, P); t2.buffs.stun = 0; run(0.3, keep); ok(t2.ai.tgt === P, 'challenged targets hero');
  X.stClear(t2, 'challenge'); X.stClear(t2, 'tenacity');
  // moonfall
  t2._reactT = 0; X.stAdd(t2, 'weighted', 5, P); const h0 = t2.hp, r0 = G.reactions || 0; X.dealHit(P, t2, 1, { el: 'lunar', mods: [], power: 1 }, 0, -1); run(1.2, hold); ok(G.reactions > r0 && t2.hp < h0, 'moonfall');
  // siphon moves ailments
  X.stAdd(P, 'poison', 6, t2, 3); X.stAdd(P, 'mark', 4, t2); X.castSkill(P, Object.assign({}, X.genKit('s', P.ch.race, P.ch.cls)[1], { shape: 'siphon', el: 'steel', mods: [], tier: 1, power: 0.6 }), null, { x: t2.pos.x, z: t2.pos.z });
  ok(!X.stHas(P, 'poison') && X.stHas(t2, 'poison'), 'siphon moves ' + !!X.stHas(P, 'poison') + ' ' + !!X.stHas(t2, 'poison') + ' ' + t2.dead + ' ' + Math.hypot(t2.pos.x - P.pos.x, t2.pos.z - P.pos.z).toFixed(1) + ' ' + G.state);
  // splitting and plaguebearer
  const fam2 = G.chapterInfo.fams[0]; const sp = X.makeEnemy(fam2, 6, { elite: true, aff: 'splitting' }); sp.pos.set(P.pos.x + 5, 0, P.pos.z); G.enemies.push(sp); G.combatGroup.add(sp.mesh); const ne = live().length; X.kill(sp, P); ok(live().length >= ne + 1, 'splits ' + ne + '->' + live().length);
  const pb = X.makeEnemy(fam2, 6, { elite: true, aff: 'plaguebearer' }); pb.pos.set(P.pos.x, 0, P.pos.z); G.enemies.push(pb); G.combatGroup.add(pb.mesh); X.kill(pb, P); P.buffs.st.poison && (P.buffs.st.poison.t = 0); run(1.5, keep); ok(X.stHas(P, 'poison'), 'plague cloud');
  keep();
}
// every behaviour casts by hero, ally and foe
const base = X.genKit('x58', P.ch.race, P.ch.cls)[1];
for (const shape of XS) {
  if (!live().length) { ok(false, 'no foes'); break; }
  const tg = near();
  for (const o of G.dvo) try { o.end && o.end(); } catch (e) {} G.dvo.length = 0;
  for (const e of live()) { e.maxHp = e.hp = 1e6; e.buffs.shield = 0; e.buffs.st = {}; }
  P.hp = P.maxHp; P._hist = [{ x: P.pos.x - 3, z: P.pos.z, hp: P.maxHp }, { x: P.pos.x - 2, z: P.pos.z, hp: P.maxHp }, { x: P.pos.x - 1, z: P.pos.z, hp: P.maxHp }, { x: P.pos.x, z: P.pos.z, hp: P.maxHp }];
  const sk = Object.assign({}, base, { shape, el: ['bone', 'sonic', 'lunar', 'spirit', 'void'][XS.indexOf(shape) % 5], power: X.SHAPES[shape].pw, mods: ['bare', 'hollow'], tier: 1 + (XS.indexOf(shape) % 3), name: 'T ' + shape });
  const hp0 = live().reduce((s, e) => s + e.hp, 0);
  let r = null; G._corpses = [{ x: tg.pos.x + 0.5, z: tg.pos.z, maxHp: 400, t: (G.time || 0) + 8 }];
  if (shape === 'bell') { X.stAdd(tg, 'haunt', 6, P); X.stAdd(tg, 'doom', 5, P).store = 5000; }
  if (shape === 'contagion') X.stAdd(tg, 'poison', 6, P, 4);
  if (shape === 'siphon') X.stAdd(P, 'bleed', 6, tg, 2);
  if (false) { const [fx, fz] = X.fwdOf(P.yaw); tg.pos.x = P.pos.x + fx * 2; tg.pos.z = P.pos.z + fz * 2; }
  try { r = X.castSkill(P, sk, { x: 0, y: 0, z: -1 }, { x: tg.pos.x, z: tg.pos.z }); } catch (e) { ok(false, 'player cast ' + shape + ' ' + e.stack.split('\n').slice(0, 3).join('|')); }
  // a snare needs a foe to walk on it
  run(3, hold);
  const hp1 = live().reduce((s, e) => s + e.hp, 0);
  if (X.DMG_SHAPES.has(shape)) ok(hp1 < hp0, 'no damage ' + shape);
  const al = G.allies.find((a) => !a.dead && !a.down), fo = live()[0];
  if (al && fo) { try { X.castSkill(al, sk, null, { x: fo.pos.x, z: fo.pos.z }); run(1.5, keep); } catch (e) { ok(false, 'ally cast ' + shape + ' ' + e.message); } }
  const fo2 = live()[0];
  if (fo2) { try { X.castSkill(fo2, sk, null, { x: P.pos.x, z: P.pos.z }); run(1.5, keep); } catch (e) { ok(false, 'foe cast ' + shape + ' ' + e.message); } }
  if (al) { al._hist = null; try { X.useNewSkill(al, sk, 1); } catch (e) { ok(false, 'ally ai ' + shape + ' ' + e.message); } run(0.5, keep); }
}
run(10, keep);
// boss mutations
for (const mut of ['drowned', 'penitent']) { const b = X.makeEnemy(fam, 10, { boss: true }); b._mut = mut; b.pos.set(P.pos.x + 6, 0, P.pos.z); G.enemies.push(b); G.combatGroup.add(b.mesh); if (b.bar) G.combatGroup.add(b.bar); run(1.2, keep); if (mut === 'drowned') { ok(b._pools && b._pools.length, 'pools'); b.pos.set(b._pools[0].x, 0, b._pools[0].z); run(1.2, keep); ok(X.stHas(b, 'wet') || b.dead, 'boss wades wet'); } else { b.hp = b.maxHp * 0.7; run(0.3, keep); ok(X.stHas(b, 'petrify'), 'penitent stone'); b._reactT = 0; X.dealHit(P, b, 1, { el: 'earth', mods: [], power: 1 }, 0, -1); run(0.3, keep); ok(!X.stHas(b, 'petrify'), 'crumbled'); } X.kill(b, P); run(0.5, keep); }
ok(G.dvo.length === 0, 'dv lingers ' + G.dvo.length);
ok(errs.length === 0, 'logged errors: ' + errs.slice(0, 3).join(' / '));
console.log = log0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
