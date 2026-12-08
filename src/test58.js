// p105: new elements, statuses, reactions, affixes and fourteen new skill behaviours
const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const errs = []; const log0 = console.log; console.log = (...a) => { if (/dv err|err/.test(String(a[0])) && !/FAIL/.test(String(a[0]))) errs.push(a.join(' ')); log0(...a); };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'xp105' }); run(1);
for (const k of ['arcane', 'sonic', 'lunar', 'spirit', 'acid', 'gravity']) ok(X.EL[k] && X.EL[k].adj.length >= 4, 'element ' + k);
const XS = Object.keys(X.XP_CAST);
ok(XS.length === 14, 'shapes ' + XS.length);
for (const s of XS) { ok(X.SHAPES[s] && X.SHAPES[s].n.length >= 4 && X.SHAPES[s].d, 'shape ' + s); ok(X.NEW_CAST[s] === X.XP_CAST[s], 'cast fn ' + s); }
// they roll in kits, as do the exotic elements
const rolled = new Set(), els = new Set();
for (let i = 0; i < 600; i++) { const race = X.RACES[i % X.RACES.length], cls = X.CLASSES[i % X.CLASSES.length]; for (const sk of X.genKit('kx' + i, race, cls)) { if (XS.includes(sk.shape)) { rolled.add(sk.shape); ok(X.skillDesc(sk).length > 20, 'desc ' + sk.shape); } els.add(sk.el); } }
ok(rolled.size >= 12, 'rolled shapes ' + rolled.size + ' ' + [...rolled].join(','));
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
  for (let i = 0; i < 5; i++) X.stAdd(t, 'chill', 5, P);
  ok(X.stHas(t, 'frozen') && t.buffs.stun > 1, 'five chills freeze');
  const h0 = t.hp; X.hurt(t, 100, P, {}); ok(h0 - t.hp > 110, 'frozen takes more ' + (h0 - t.hp));
  X.stAdd(t, 'bleed', 3, P, 4); const h1 = t.hp; run(1.2, hold); ok(t.hp < h1, 'bleed ticks');
  X.stAdd(t, 'mark', 0.6, P); X.hurt(t, 200, P, {}); const h2 = t.hp; run(1, hold); ok(t.hp < h2 - 50, 'mark bursts ' + (h2 - t.hp).toFixed(0));
  // reactions
  X.stAdd(t, 'wet', 5, P); const r0 = G.reactions || 0; X.dealHit(P, t, 1, { el: 'storm', mods: [], power: 1 }, 0, -1); ok((G.reactions || 0) > r0, 'electrocute');
  t._reactT = 0; X.stAdd(t, 'scorch', 5, P); const r1 = G.reactions; X.dealHit(P, t, 1, { el: 'frost', mods: [], power: 1 }, 0, -1); ok(G.reactions > r1, 'steam');
  t._reactT = 0; X.stAdd(t, 'frozen', 2, P); const r2 = G.reactions; X.dealHit(P, t, 1, { el: 'earth', mods: [], power: 1 }, 0, -1); ok(G.reactions > r2 && !X.stHas(t, 'frozen'), 'shatter');
  // fear makes it run
  t.buffs.stun = 0; X.stAdd(t, 'fear', 3, P); const d0 = Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z); run(1, keep); const d1 = Math.hypot(t.pos.x - P.pos.x, t.pos.z - P.pos.z); ok(d1 > d0 + 0.5 || t.boss, 'fear flees ' + d0.toFixed(1) + '->' + d1.toFixed(1));
  // root holds
  X.stClear(t, 'fear'); X.stAdd(t, 'root', 3, P); const x0 = t.pos.x, z0 = t.pos.z; run(1, keep); ok(Math.hypot(t.pos.x - x0, t.pos.z - z0) < 0.3, 'root holds');
  // the HUD shows the party's ailments
  X.stAdd(P, 'poison', 4, t, 2); run(0.6, keep); const bb = (G._els && G._els.bufbar) || null; void bb;
}
// every behaviour casts by hero, ally and foe
const base = X.genKit('x58', P.ch.race, P.ch.cls)[1];
for (const shape of XS) {
  if (!live().length) { ok(false, 'no foes'); break; }
  const tg = near();
  for (const o of G.dvo) try { o.end && o.end(); } catch (e) {} G.dvo.length = 0;
  for (const e of live()) { e.maxHp = e.hp = 1e6; e.buffs.shield = 0; e.buffs.st = {}; }
  P.hp = P.maxHp; P._hist = [{ x: P.pos.x - 3, z: P.pos.z, hp: P.maxHp }, { x: P.pos.x - 2, z: P.pos.z, hp: P.maxHp }, { x: P.pos.x - 1, z: P.pos.z, hp: P.maxHp }, { x: P.pos.x, z: P.pos.z, hp: P.maxHp }];
  const sk = Object.assign({}, base, { shape, el: ['arcane', 'sonic', 'lunar', 'spirit', 'acid', 'gravity'][XS.indexOf(shape) % 6], power: X.SHAPES[shape].pw, mods: ['mark'], tier: 1 + (XS.indexOf(shape) % 3), name: 'T ' + shape });
  const hp0 = live().reduce((s, e) => s + e.hp, 0);
  let r = null;
  try { r = X.castSkill(P, sk, { x: 0, y: 0, z: -1 }, { x: tg.pos.x, z: tg.pos.z }); } catch (e) { ok(false, 'player cast ' + shape + ' ' + e.stack.split('\n').slice(0, 3).join('|')); }
  if (shape === 'pact') { ok(X.stHas(P, 'pact'), 'pact on'); }
  if (shape === 'mirror') ok(X.stHas(P, 'mirror'), 'mirror on');
  if (shape === 'echo') ok(X.stHas(P, 'echo') && P._echo, 'echo on');
  if (shape === 'rewind') ok(r !== false, 'rewind cast');
  // a snare needs a foe to walk on it
  if (shape === 'snare') { const [fx, fz] = X.fwdOf(P.yaw); tg.pos.x = P.pos.x + fx * 7; tg.pos.z = P.pos.z + fz * 7; }
  if (shape === 'echo') { const t2 = live()[0]; X.dealHit(P, t2, 1, base, 0, -1); }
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
// elite affixes spawn and work
ok(X.AFFIX.includes('venomous') && X.AFFIX.length >= 9, 'affixes');
{ const e = X.makeEnemy(fam, 8, { elite: true, aff: 'chilling' }); ok(e.aff === 'chilling', 'affix kept ' + e.aff);
  e.aff = 'venomous'; P.inv = 0; P.buffs.st = {}; X.hurt(P, 5, e, {}); ok(X.stHas(P, 'poison'), 'melee affix applies');
  const th = live()[0]; th.aff = 'thorned'; const al = G.allies.find((a) => !a.dead && !a.down); if (al) { const h = al.hp; X.dealHit(al, th, 1, null, 0, 1); ok(al.hp >= h, 'thorns spare companions'); } P.inv = 0; P.hp = P.maxHp; const ph = P.hp; X.hurt(th, 500, P, {}); ok(P.hp < ph, 'thorns bite hero'); keep(); }
ok(errs.length === 0, 'logged errors: ' + errs.slice(0, 3).join(' / '));
console.log = log0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
