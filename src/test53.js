// p80-p82: every new prop builds in every biome, every new weapon is sculpted and drops, every new skill casts in combat
const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const errs = []; const log0 = console.log; console.log = (...a) => { if (/dv err|prop err|xw err/.test(String(a[0]))) errs.push(a.join(' ')); log0(...a); };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'xasset' }); run(1);
G.dbg = 1;
// ----- props -----
const kinds = Object.keys(X.XPROP);
ok(kinds.length >= 40, 'prop kinds ' + kinds.length);
let maxItems = 0;
for (const k of kinds) {
  for (let i = 0; i < 6; i++) {
    let pr = null; try { pr = X.propItems(k, 10, 2, -5, 0.8 + i * 0.14, new X.RNG(k + i)); } catch (e) { ok(false, 'prop threw ' + k + ' ' + e.message); continue; }
    ok(pr && pr.items.length > 0, 'prop empty ' + k); ok(isFinite(pr.r) && pr.r >= 0, 'prop r ' + k);
    for (const q of pr.items) { if (!q.geo || !q.m || !q.c || q.c.length !== 3 || q.c.some((v) => !isFinite(v))) { ok(false, 'bad item ' + k); break; } }
    maxItems = Math.max(maxItems, pr.items.length);
  }
  const where = Object.keys(X.PROPS_BY_BIOME).filter((b) => X.PROPS_BY_BIOME[b][k] > 0);
  ok(where.length > 0, 'prop placed nowhere ' + k);
}
ok(maxItems <= 60, 'prop item count ' + maxItems);
// biome weights stay modest: trees and grass still rule
for (const b in X.XPROP_BIOME) { const T = X.PROPS_BY_BIOME[b]; if (!T) continue; let tot = 0, nw = 0; for (const k in T) { tot += T[k]; if (k.indexOf('xp_') === 0) nw += T[k]; } ok(nw / tot < 0.3, 'biome ' + b + ' new share ' + (nw / tot).toFixed(2)); }
// prop meshes merge, and the world rebuilds under a calamity with the new clutter
try { const pr = X.propItems('xp_wagon', 0, 0, 0, 1, new X.RNG(1)); X.propMesh(pr.items); } catch (e) { ok(false, 'propMesh ' + e.message); }
for (const id of ['hollow', 'dust', 'mycel']) { try { X.applyTheme(id, { rebuild: true, instant: true }); run(0.2); } catch (e) { ok(false, 'theme ' + id + ' ' + e.message); } }
X.applyTheme(G.chapterInfo.cal.id, { instant: true });
// ----- weapons -----
let nw = 0;
for (const t in X.XWVAR) for (const v of X.XWVAR[t]) {
  nw++;
  ok(X.WVAR[t].some((q) => q[0] === v[0]), 'wvar ' + v[0]);
  ok(X.XWPN[t] && X.XWPN[t][v[0]], 'builder ' + v[0]);
  try { const w = X.weaponMesh(t, [], null, v); ok(w.userData.style === v[0] && w.children.length > 0, 'sculpted ' + v[0]); const we = X.weaponMesh(t, [], '#ff8a3a', [v[0], 1.3, v[2], v[3], '#ff8a3a', 'fire']); ok(we.children.length > 0, 'element ' + v[0]); } catch (e) { ok(false, 'weapon threw ' + v[0] + ' ' + e.message); }
}
ok(nw >= 20, 'weapon variants ' + nw);
// they drop: rolled weapons reach the new kinds, and classes keep their old favourites
const seenW = new Set();
for (let i = 0; i < 3000; i++) { const t = ['sword', 'dagger', 'axe', 'hammer', 'spear', 'staff', 'greatsword'][i % 7]; const it = X.genWeapon(new X.RNG('w' + i), 10, t, 0, null); const n = X.WVAR[t][it.vi][0]; if (X.XWPN[t] && X.XWPN[t][n]) seenW.add(n); }
ok(seenW.size === nw, 'dropped new weapons ' + seenW.size + '/' + nw);
for (const cls of X.CLASSES) for (const vi of X.classVariants(cls)) ok(vi < X.XW_N0[cls.weapon], 'favourites unchanged ' + cls.n);
// the hero can wield one
{ const t = X.wtype(G.P.ch), list = X.XWVAR[t]; if (list) { const it = X.genWeapon(new X.RNG('hero'), 5, t, 0, G.P.ch.cls); it.vi = X.WVAR[t].findIndex((q) => q[0] === list[0][0]); it.name = 'Test ' + list[0][0]; X.equipItem(G.P.ch, it); try { X.refreshPlayer(true); run(0.5); const v = X.wvarFor(G.P.ch); ok(v && v[0] === list[0][0], 'hero wields ' + (v && v[0])); } catch (e) { ok(false, 'hero weapon ' + e.message); } } }
// ----- skills -----
for (const s of X.XSK) { ok(X.SHAPES[s] && X.SHAPES[s].n.length >= 4 && X.SHAPES[s].d, 'shape ' + s); ok(X.NEW_CAST[s], 'cast fn ' + s); }
const rolled = new Set();
for (let i = 0; i < 400; i++) { const race = X.RACES[i % X.RACES.length], cls = X.CLASSES[i % X.CLASSES.length]; for (const sk of X.genKit('kit' + i, race, cls)) if (X.XSK.includes(sk.shape)) { rolled.add(sk.shape); ok(X.skillDesc(sk).length > 20, 'desc ' + sk.shape); } }
ok(rolled.size === X.XSK.length, 'rolled new shapes ' + [...rolled].join(','));
// cast each in a real fight: by the hero, by an ally and by a foe
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; G.world.visible = true;
X.startEncounter({ id: 'x53', x: G.P.pos.x + 5, z: G.P.pos.z, level: 8, fam, comp: [0, 1, 2, 0, 1, 2], elite: false, seed: 7 }); flush();
run(2, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
const P = G.P, keep = () => { P.hp = P.maxHp; P.inv = 1; for (const e of G.enemies) if (e.hp < e.maxHp * 0.3) e.hp = e.maxHp; for (const a of G.allies) a.hp = a.maxHp; };
const base = X.genKit('x53', P.ch.race, P.ch.cls)[1];
for (const shape of X.XSK) {
  const sk = Object.assign({}, base, { shape, el: ['fire', 'frost', 'storm', 'shadow', 'radiant', 'void'][X.XSK.indexOf(shape) % 6], power: X.SHAPES[shape].pw, mods: ['wide'], tier: 1 + (X.XSK.indexOf(shape) % 3), name: 'T ' + shape });
  const live = G.enemies.filter((e) => !e.dead);
  if (!live.length) { ok(false, 'no foes left'); break; }
  const tg = live[0]; tg.pos.x = P.pos.x + 4; tg.pos.z = P.pos.z - 4; P.yaw = Math.atan2(-(tg.pos.x - P.pos.x), -(tg.pos.z - P.pos.z));
  // only the hero acts while the skill plays out: foes and allies hold still, with deep pools of health
  const hold = () => { keep(); for (const e of G.enemies.concat(G.allies)) e.buffs.stun = Math.max(e.buffs.stun || 0, 0.5); };
  for (const o of G.dvo) try { o.end && o.end(); } catch (e) {} G.dvo.length = 0; // earlier casters' totems and storms are put out
  for (const e of G.enemies) if (!e.dead) { e.maxHp = e.hp = 1e6; e.buffs.shield = 0; e.buffs.regen = 0; }
  P.buffs.shield = 0; P.buffs.might = 0;
  const hp0 = G.enemies.reduce((s, e) => s + (e.dead ? 0 : e.hp), 0), sh0 = P.buffs.shield || 0;
  try { X.castSkill(P, sk, { x: 0, y: 0, z: -1 }, { x: tg.pos.x, z: tg.pos.z }); } catch (e) { ok(false, 'player cast ' + shape + ' ' + e.stack.split('\n').slice(0, 2).join('|')); }
  run(4.5, hold);
  const hp1 = G.enemies.reduce((s, e) => s + (e.dead ? 0 : e.hp), 0);
  if (X.DMG_SHAPES.has(shape)) ok(hp1 < hp0 || G.enemies.some((e) => e.dead), 'no damage ' + shape + ' ' + hp0.toFixed(0) + '->' + hp1.toFixed(0));
  else ok((P.buffs.shield || 0) > sh0 || P.buffs.might > 0, 'no buff ' + shape);
  const al = G.allies.find((a) => !a.dead && !a.down), fo = G.enemies.find((e) => !e.dead);
  if (al && fo) { try { X.castSkill(al, sk, null, { x: fo.pos.x, z: fo.pos.z }); run(2, keep); } catch (e) { ok(false, 'ally cast ' + shape + ' ' + e.message); } }
  const fo2 = G.enemies.find((e) => !e.dead);
  if (fo2) { try { X.castSkill(fo2, sk, null, { x: P.pos.x, z: P.pos.z }); run(2, keep); } catch (e) { ok(false, 'foe cast ' + shape + ' ' + e.message); } }
  console.log(shape, G.state, G.inArena, P.down, P.dead, 'foes', G.enemies.filter((e) => !e.dead).length, 'fx', G.fxGroup.children.length, 'dvo', G.dvo.length);
}
run(12, keep);
ok(G.dvo.length === 0, 'dv effects linger ' + G.dvo.length);
// leaving mid-effect cleans up
const sk2 = Object.assign({}, base, { shape: 'blades', el: 'fire', power: 0.5, mods: [], tier: 1 });
X.castSkill(P, sk2, null, null); run(0.3, keep);
try { X.leaveArena(); } catch (e) {}
ok(G.dvo.length === 0, 'cleared on leave');
ok(errs.length === 0, 'logged errors: ' + errs.slice(0, 3).join(' / '));
console.log = log0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
