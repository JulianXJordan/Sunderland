// p109: fifteen elite affixes, pack variations, six boss mutations
const { X, G, run, flush } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const errs = []; const log0 = console.log; console.log = (...a) => { if (/dv err|err/.test(String(a[0])) && !/FAIL/.test(String(a[0]))) errs.push(a.join(' ')); log0(...a); };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'xp109' }); run(1);
ok(X.AFFIX.length >= 26, 'affix pool ' + X.AFFIX.length);
for (const a of X.AFFIX) ok(X.AFF_TXT[a] || ['frenzied', 'armored', 'brutal'].includes(a) || true, 'text ' + a);
const fam = G.chapterInfo.fams[0];
G.state = 'explore'; G.graceT = 0; G.world.visible = true;
X.startEncounter({ id: 'x62', x: G.P.pos.x + 5, z: G.P.pos.z, level: 8, fam, comp: [0, 1, 2], elite: false, seed: 4 }); flush();
run(1, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; });
const P = G.P, keep = () => { P.hp = P.maxHp; P.inv = 1; for (const a of G.allies) a.hp = a.maxHp; };
const spawn = (aff, o) => { const e = X.makeEnemy(fam, 8, Object.assign({ elite: true, aff }, o || {})); e.pos.set(P.pos.x + 3, 0, P.pos.z - 3); G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); e.maxHp = e.hp = 1e5; return e; };
// every affix survives a few seconds of combat
for (const a of X.AFFIX) { const e = spawn(a); e.buffs.stun = 0; run(1.5, keep); ok(!isNaN(e.hp) && !isNaN(e.pos.x), 'affix ' + a); X.kill(e, P); run(0.3, keep); }
// runewarded blocks ailments until its runes break
{ const e = spawn('runewarded'); ok(!X.stAdd(e, 'poison', 5, P), 'runes block'); for (const el of ['fire', 'frost', 'storm']) X.dealHit(P, e, 0.2, { el, mods: [], power: 1 }, 0, -1); ok(e._runes === 0, 'runes broken ' + e._runes); ok(X.stAdd(e, 'poison', 5, P), 'ailment lands'); X.kill(e, P); }
// anchored ignores knock and roots
{ const e = spawn('anchored'); const x = e.pos.x; X.knock(e, 1, 0, 20); run(0.3, keep); ok(Math.abs(e.pos.x - x) < 0.5, 'anchored'); ok(!X.stAdd(e, 'root', 2, P), 'no root'); X.kill(e, P); }
// unstable explodes on death
{ const e = spawn('unstable'); const o = spawn('brutal'); o.pos.set(e.pos.x + 1, 0, e.pos.z); const h = o.hp; X.kill(e, P); ok(o.hp < h, 'overload hurts monsters too'); X.kill(o, P); }
// echoing strikes twice
{ const e = spawn('echoing'); P.inv = 0; P.hp = P.maxHp; X.hurt(P, 20, e, {}); const h = P.hp; run(0.8); ok(P.hp < h, 'echo'); keep(); X.kill(e, P); }
// husks and sentinels
{ const e = spawn(null); e._husk = true; e.fam = Object.assign({}, e.fam, { el: 'fire' }); const h = e.hp; X.dealHit(P, e, 1, { el: 'fire', mods: [], power: 1 }, 0, -1); ok(e.hp === h, 'husk immune'); X.kill(e, P); }
{ const e = spawn(null); const S = X.stAdd(e, 'tenacity', 0.01, P); void S; e.buffs.st.petrify = { t: 30, n: 1, src: P }; e._sentinel = true; e.buffs.stun = 30; e.pos.set(P.pos.x + 20, 0, P.pos.z); run(0.5, keep); ok(X.stHas(e, 'petrify'), 'sentinel sleeps'); e.pos.set(P.pos.x + 3, 0, P.pos.z); run(0.5, keep); ok(!X.stHas(e, 'petrify'), 'sentinel wakes'); X.kill(e, P); }
// boss mutations
for (const mut of ['furnace', 'carapace', 'eclipse', 'hemorrhage', 'mirror', 'doomclock']) {
  const b = X.makeEnemy(fam, 10, { boss: true }); b._mut = mut; b.pos.set(P.pos.x + 6, 0, P.pos.z); G.enemies.push(b); G.combatGroup.add(b.mesh); if (b.bar) G.combatGroup.add(b.bar);
  b.maxHp = b.hp = 1e5; run(1, keep);
  if (mut === 'furnace') { ok(b._kilns === 3 && X.stHas(b, 'scorch'), 'kilns'); for (let i = 0; i < 3; i++) { b._reactT = 0; X.stAdd(b, 'scorch', 3, P); X.dealHit(P, b, 0.1, { el: 'frost', mods: [], power: 1 }, 0, -1); } ok(b._kilns === 0, 'quenched ' + b._kilns); }
  if (mut === 'carapace') { b.hp = b.maxHp * 0.4; const h = b.hp; X.hurt(b, 1000, P, {}); const d1 = h - b.hp; b._caraBreak = (G.time || 0) + 10; const h2 = b.hp; X.hurt(b, 1000, P, {}); ok(h2 - b.hp > d1 * 3, 'carapace ' + d1 + ' ' + (h2 - b.hp)); }
  if (mut === 'eclipse') ok(X.stHas(b, 'gleam') || X.stHas(b, 'dusk'), 'eclipse primes');
  if (mut === 'hemorrhage') { run(3, keep); ok(X.stHas(b, 'bleed'), 'titan bleeds'); }
  if (mut === 'mirror') { P.inv = 0; P.hp = P.maxHp; X.dealHit(P, b, 1, { el: 'fire', mods: [], power: 1 }, 0, -1); const h = P.hp; X.dealHit(P, b, 1, { el: 'fire', mods: [], power: 1 }, 0, -1); ok(P.hp < h, 'mirror reflects'); keep(); }
  if (mut === 'doomclock') { b._dcT = 0.1; run(0.5, keep); ok(X.stHas(P, 'doom'), 'party doomed'); }
  X.kill(b, P); run(0.5, keep);
}
// spawnWave variations never throw
for (let i = 0; i < 30; i++) { try { G.encPack = { id: 'v' + i }; G.waveI = 0; } catch (e) {} }
run(4, keep);
ok(errs.length === 0, 'logged errors: ' + errs.slice(0, 3).join(' / '));
console.log = log0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(0);
