// p110: codex + batch 5, statuses, reactions, affixes and fourteen new skill behaviours
const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const errs = []; const log0 = console.log; console.log = (...a) => { if (/dv err|err/.test(String(a[0])) && !/FAIL/.test(String(a[0]))) errs.push(a.join(' ')); log0(...a); };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'xp110' }); run(1);
ok(X.TABS.some((t) => t[0] === 'codex'), 'codex tab'); { G.ext = G.ext || {}; G.ext.reactSeen = { ELECTROCUTE: 1 }; const h = X.codexHtml(); ok(/Electrocute/.test(h) && /\?\?\?/.test(h) && /1 of \d+/.test(h), 'codex html'); }
const XS = Object.keys(X.XE_CAST);
ok(XS.length === 5, 'shapes ' + XS.length);
for (const s of XS) { ok(X.SHAPES[s] && X.SHAPES[s].n.length >= 4 && X.SHAPES[s].d, 'shape ' + s); ok(X.NEW_CAST[s] === X.XE_CAST[s], 'cast fn ' + s); }
// they roll in kits, as do the exotic elements
const rolled = new Set(), els = new Set();
for (let i = 0; i < 600; i++) { const race = X.RACES[i % X.RACES.length], cls = X.CLASSES[i % X.CLASSES.length]; for (const sk of X.genKit('kx' + i, race, cls)) { if (XS.includes(sk.shape)) { rolled.add(sk.shape); ok(X.skillDesc(sk).length > 20, 'desc ' + sk.shape); } els.add(sk.el); } }
ok(rolled.size >= 4, 'rolled shapes ' + rolled.size + ' ' + [...rolled].join(','));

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
  // possession turns a foe
  const ps = Object.assign({}, X.genKit('p', P.ch.race, P.ch.cls)[1], { shape: 'possess', el: 'spirit', mods: [], tier: 1, power: 0.5 });
  X.castSkill(P, ps, null, { x: t.pos.x, z: t.pos.z }); ok(X.stHas(t, 'possessed') || t.boss, 'possessed');
  // fetch
  const n0 = G.allies.length; X.castSkill(P, Object.assign({}, ps, { shape: 'double' })); ok(G.allies.length === n0 + 1, 'fetch');
  // offering consumes summons
  const mins0 = G.allies.filter((a) => a.kind === 'minion' && !a.dead).length; X.castSkill(P, Object.assign({}, ps, { shape: 'offering' })); run(0.2, keep); ok(G.allies.filter((a) => a.kind === 'minion' && !a.dead).length < mins0, 'offering');
  // penance leash
  X.stClear(t, 'possessed'); X.stClear(t, 'confuse'); X.castSkill(P, Object.assign({}, ps, { shape: 'penance' })); ok(X.stHas(t, 'penance'), 'penance'); t.pos.x = P.pos.x + 15; run(0.3, keep); ok(Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z) < 7, 'leashed');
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
  const sk = Object.assign({}, base, { shape, el: 'shadow', power: X.SHAPES[shape].pw, mods: ['mark'], tier: 1 + (XS.indexOf(shape) % 3), name: 'T ' + shape });
  const hp0 = live().reduce((s, e) => s + e.hp, 0);
  let r = null; G._corpses = [{ x: tg.pos.x + 0.5, z: tg.pos.z, maxHp: 400, t: (G.time || 0) + 8 }];
  if (shape === 'offering') { P._double = null; X.castSkill(P, Object.assign({}, sk, { shape: 'double' })); const f = P._double; if (f) { tg.pos.x = f.pos.x + 1; tg.pos.z = f.pos.z; } }
  if (false) { const [fx, fz] = X.fwdOf(P.yaw); tg.pos.x = P.pos.x + fx * 2; tg.pos.z = P.pos.z + fz * 2; }
  try { r = X.castSkill(P, sk, { x: 0, y: 0, z: -1 }, { x: tg.pos.x, z: tg.pos.z }); } catch (e) { ok(false, 'player cast ' + shape + ' ' + e.stack.split('\n').slice(0, 3).join('|')); }
  // a snare needs a foe to walk on it
  run(3, hold);
  const hp1 = live().reduce((s, e) => s + e.hp, 0);
  if (X.DMG_SHAPES.has(shape)) ok(hp1 < hp0, 'no damage ' + shape);
  const al = G.allies.find((a) => !a.dead && !a.down && a.kind !== 'minion'), fo = live()[0];
  if (al && fo) { try { X.castSkill(al, sk, null, { x: fo.pos.x, z: fo.pos.z }); run(1.5, keep); } catch (e) { ok(false, 'ally cast ' + shape + ' ' + e.message); } }
  const fo2 = live()[0];
  if (fo2) { try { X.castSkill(fo2, sk, null, { x: P.pos.x, z: P.pos.z }); run(1.5, keep); } catch (e) { ok(false, 'foe cast ' + shape + ' ' + e.message); } }
  if (al) { al._hist = null; try { X.useNewSkill(al, sk, 1); } catch (e) { ok(false, 'ally ai ' + shape + ' ' + e.message); } run(0.5, keep); }
}
run(10, keep);
for (const a of ['shrouded', 'mote']) { const e = X.makeEnemy(fam, 8, { elite: true, aff: a }); e.pos.set(P.pos.x + 20, 0, P.pos.z); G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); run(1, keep); if (a === 'shrouded') ok(e.mesh.visible === false, 'shrouded hidden'); e.pos.set(P.pos.x + 2, 0, P.pos.z); run(1.2, keep); if (a === 'shrouded') ok(e.mesh.visible, 'shrouded seen'); if (a === 'mote') ok(e._mote, 'mote'); X.kill(e, P); }
ok(G.dvo.length === 0, 'dv lingers ' + G.dvo.length);
ok(errs.length === 0, 'logged errors: ' + errs.slice(0, 3).join(' / '));
console.log = log0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
