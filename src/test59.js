// p106: backlog tranche, statuses, reactions, affixes and fourteen new skill behaviours
const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const errs = []; const log0 = console.log; console.log = (...a) => { if (/dv err|err/.test(String(a[0])) && !/FAIL/.test(String(a[0]))) errs.push(a.join(' ')); log0(...a); };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'xp106' }); run(1);
for (const k of ['arcane', 'sonic', 'lunar', 'spirit', 'acid', 'gravity']) ok(X.EL[k] && X.EL[k].adj.length >= 4, 'element ' + k);
const XS = Object.keys(X.XB_CAST);
ok(XS.length === 7, 'shapes ' + XS.length);
for (const s of XS) { ok(X.SHAPES[s] && X.SHAPES[s].n.length >= 4 && X.SHAPES[s].d, 'shape ' + s); ok(X.NEW_CAST[s] === X.XB_CAST[s], 'cast fn ' + s); }
// they roll in kits, as do the exotic elements
const rolled = new Set(), els = new Set();
for (let i = 0; i < 600; i++) { const race = X.RACES[i % X.RACES.length], cls = X.CLASSES[i % X.CLASSES.length]; for (const sk of X.genKit('kx' + i, race, cls)) { if (XS.includes(sk.shape)) { rolled.add(sk.shape); ok(X.skillDesc(sk).length > 20, 'desc ' + sk.shape); } els.add(sk.el); } }
ok(rolled.size >= 6, 'rolled shapes ' + rolled.size + ' ' + [...rolled].join(','));
for (const k of ['arcane', 'sonic', 'lunar', 'spirit', 'acid', 'gravity']) ok(els.has(k), 'rolled element ' + k);
// fight
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; G.world.visible = true;
X.startEncounter({ id: 'x58', x: G.P.pos.x + 5, z: G.P.pos.z, level: 8, fam, comp: [0, 1, 2, 0, 1, 2], elite: false, seed: 9 }); flush();
run(2, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
const P = G.P, keep = () => { P.hp = P.maxHp; P.inv = 1; for (const a of G.allies) a.hp = a.maxHp; };
const hold = () => { keep(); for (const e of G.enemies.concat(G.allies)) e.buffs.stun = Math.max(e.buffs.stun || 0, 0.5); };
for (const e of G.enemies) if (!e.dead) { e.maxHp = e.hp = 1e6; }
ok(G.enemies.length >= 3, 'foes ' + G.enemies.length);
const live = () => G.enemies.filter((e) => !e.dead);
const near = () => { live().forEach((e, i) => { e.pos.x = P.pos.x + 3 + i * 1.2; e.pos.z = P.pos.z - 4 + (i % 2); }); const t = live()[0]; P.yaw = Math.atan2(-(t.pos.x - P.pos.x), -(t.pos.z - P.pos.z)); return t; };
// statuses
{
  const t = near();
  X.stAdd(t, 'root', 3, P); t.buffs.st.root.t = 0; run(0.2, hold); t.buffs.stun = 0; run(0.1, keep);
  ok(X.stHas(t, 'tenacity'), 'tenacity after control'); const r2 = X.stAdd(t, 'root', 4, P); ok(r2 && r2.t <= 2.01 || t.boss, 'tenacity halves ' + (r2 && r2.t));
  X.stClear(t, 'root'); X.stClear(t, 'tenacity');
  for (let i = 0; i < 4; i++) X.stAdd(t, 'calcify', 6, P); ok(X.stHas(t, 'petrify'), 'calcify petrifies');
  t._reactT = 0; const r0 = G.reactions || 0; X.dealHit(P, t, 1, { el: 'earth', mods: [], power: 1 }, 0, -1); ok(G.reactions > r0 && !X.stHas(t, 'petrify'), 'crumble');
  X.stClear(t, 'tenacity'); t.buffs.stun = 0;
  for (let i = 0; i < 4; i++) X.stAdd(t, 'weighted', 5, P); ok(X.stHas(t, 'root'), 'weighted roots');
  const mh = t.maxHp; X.stAdd(t, 'rot', 8, P, 4); run(0.1, hold); ok(t.maxHp < mh * 0.9, 'rot shrinks ' + t.maxHp / mh); X.stClear(t, 'rot'); run(0.1, hold); ok(Math.abs(t.maxHp - mh) < 1, 'rot restores');
  const h0 = t.hp; X.stAdd(t, 'seed', 0.3, P); run(0.8, hold); ok(t.hp < h0, 'seed bursts');
  // chain: soaked + scorched + storm
  t._reactT = 0; X.stAdd(t, 'wet', 5, P); X.stAdd(t, 'scorch', 5, P); const r1 = G.reactions; X.dealHit(P, t, 1, { el: 'storm', mods: [], power: 1 }, 0, -1); ok(G.reactions > r1 && !X.stHas(t, 'scorch'), 'tempest crucible');
  // hush stops the hero
  X.stAdd(P, 'hush', 2, t); ok(X.castSkill(P, X.genKit('h', P.ch.race, P.ch.cls)[1]) === false, 'hush blocks'); X.stClear(P, 'hush');
  X.stAdd(P, 'poison', 5, t, 3); ok(X.xpCleanse(P, 1) === 1 && !X.stHas(P, 'poison'), 'cleanse');
  // phylactery
  X.stAdd(P, 'phyl', 20, P).keep = P.maxHp * 0.2; P.inv = 0; X.hurt(P, P.maxHp * 5, t, {}); ok(!P.dead && !P.down && P.hp > 1, 'phylactery saves ' + P.hp);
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
  const sk = Object.assign({}, base, { shape, el: ['fire', 'sonic', 'lunar', 'spirit', 'acid', 'gravity'][XS.indexOf(shape) % 6], power: X.SHAPES[shape].pw, mods: ['rot', 'seed'], tier: 1 + (XS.indexOf(shape) % 3), name: 'T ' + shape });
  const hp0 = live().reduce((s, e) => s + e.hp, 0);
  let r = null; G._corpses = [{ x: tg.pos.x + 0.5, z: tg.pos.z, maxHp: 400, t: (G.time || 0) + 8 }];
  if (shape === 'reap') { const [fx, fz] = X.fwdOf(P.yaw); tg.pos.x = P.pos.x + fx * 2; tg.pos.z = P.pos.z + fz * 2; }
  try { r = X.castSkill(P, sk, { x: 0, y: 0, z: -1 }, { x: tg.pos.x, z: tg.pos.z }); } catch (e) { ok(false, 'player cast ' + shape + ' ' + e.stack.split('\n').slice(0, 3).join('|')); }
  if (['thorns', 'phyl', 'martyr'].includes(shape)) ok(X.stHas(P, shape), shape + ' on');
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
ok(G.dvo.length === 0, 'dv lingers ' + G.dvo.length);
ok(errs.length === 0, 'logged errors: ' + errs.slice(0, 3).join(' / '));
console.log = log0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
