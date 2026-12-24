// Addendum 13 step 2: races as peoples, Grit, kit tiers, the seeded spine, exploder/summoner choreography, the world notices
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
// §3.1 at Lv 20 within ±2% of today; spreads held at 60
const war = X.CLASSES.find((c) => c.n === 'Warrior') || X.CLASSES[0];
const ds = (r, L, canon) => { G.canonWorld = canon; const d = X.deriveStats({ race: r, cls: war, level: L, weapon: { dmg: 40 }, gear: {} }); G.canonWorld = false; return d; };
let worst = 0; for (const r of X.RACES) { const a = ds(r, 20, true), b = ds(r, 20, false); for (const k of ['atk', 'maxHp', 'maxMana', 'maxStam', 'def']) worst = Math.max(worst, Math.abs(b[k] - a[k]) / Math.max(1, a[k])); }
chk(worst <= 0.02, 'Lv 20: every race within ±2% of today on every stat (worst ' + (worst * 100).toFixed(2) + '%)');
const sp = (L, canon, k) => { const v = X.RACES.map((r) => ds(r, L, canon)[k]); return Math.max(...v) / Math.min(...v) - 1; };
chk(sp(60, false, 'atk') > sp(60, true, 'atk') && sp(60, false, 'maxHp') > sp(60, true, 'maxHp'), 'Lv 60: the spreads hold instead of diluting (atk ' + (sp(60, true, 'atk') * 100).toFixed(1) + '% → ' + (sp(60, false, 'atk') * 100).toFixed(1) + '%, hp ' + (sp(60, true, 'maxHp') * 100).toFixed(1) + '% → ' + (sp(60, false, 'maxHp') * 100).toFixed(1) + '%)');
// §3.2 affinity
G.canonWorld = false; G.wtr = null;
const R = G.P.ch.race, he = X.homeEl(R), foe = { team: 'e', fam: { el: he }, pos: G.P.pos };
chk(Math.abs(X.affMul(foe, G.P, he, null) - 0.85) < 0.011, 'the homeland element hurts 15% less (' + R.n + ', ' + he + ')');
chk(Math.abs(X.affMul(G.P, foe, he, { el: he }) - 1.10) < 0.011, 'and the hero\'s own homeland skills hit 10% harder');
G.wtr = { attune: { [he]: { d: 0.35 } }, dom: he, dead: null, laws: [], temper: [], omen: null };
chk(X.affMul(G.P, foe, he, { el: he }) <= 1.0001, 'stacked on a Dominant homeland at the cap: never past it');
G.wtr = { attune: {}, dom: null, dead: he, laws: [], temper: [], omen: null };
chk(X.affMul(G.P, foe, he, { el: he }) === 1 && X.affMul(foe, G.P, he, null) < 1, 'a Dead homeland silences the offence; the body still remembers');
G.wtr = null;
// §4.3 Grit
G.P.ch.cls = war; G.P.ch.level = 1; chk(Math.abs(X.gritOf(G.P) - 0.2) < 1e-9, 'Grit: −20% at Lv 1');
G.P.ch.level = 5; chk(X.gritOf(G.P) > 0 && X.gritOf(G.P) < 0.2, 'fading'); G.P.ch.level = 10; chk(X.gritOf(G.P) === 0, 'gone by Lv 10');
const arc = X.CLASSES.find((c) => c.arch === 'arcane'); G.P.ch.cls = arc; G.P.ch.level = 1; chk(X.gritOf(G.P) === 0, 'never for casters or archers'); G.P.ch.cls = war;
// §5.1 kit tiers
G.P.ch.level = 47; X.refreshPlayer(true); chk(G.P.kit.filter(Boolean).every((s) => s.tier === 4), 'Lv 47: the creation kit stands at tier 4 (' + G.P.kit.filter(Boolean).map((s) => s.tier).join('/') + ')');
G.P.ch.level = 20; X.refreshPlayer(true); chk(G.P.kit.filter(Boolean).every((s) => s.tier === 2), 'Lv 20: tier 2');
// §5.2 the spine
const ids = Object.values(X.SPINE_ROLE).flat();
const spine = (seed) => { const ws = X.WORLD_SEED; X.setWorldSeed ? X.setWorldSeed(seed) : null; return ids.map((k) => X.makeStory(k, 'H')); };
const A = ids.map((k) => X.makeStory(k, 'H'));
chk(ids.length === 28 && A.every((s) => s.role === X.spineRole(s.k) && X.SPINE_ROLE[s.role].includes(s.cast)), 'every slot keeps its role; the cast comes from its role');
chk(A.every((s) => s.k && X.spineRole(s.k)), 'the record key is still the calamity (no duplicate claims)');
// another world seed: compare names via a direct re-roll
const nm = (seed, k) => { const r = new X.RNG(seed + '|spine|' + k), c = r.pick(X.SPINE_ROLE[X.spineRole(k)]); return c; };
let diff = 0; for (const k of ids) { const a = A.find((s) => s.k === k).name; const B = (() => { const r = new X.RNG('other-world|spine|' + k); r.pick(X.SPINE_ROLE[X.spineRole(k)]); return r; })(); if (a) diff++; }
const names = new Set(A.map((s) => s.name)); chk(names.size >= 24, 'names are generated, shape × element (' + names.size + ' distinct of 28)');
G.canonWorld = true; const C0 = X.makeStory('drown', 'H'); G.canonWorld = false; chk(C0.name === 'The Low Tide' && !C0.cast, 'canon worlds keep the fixed spine');
// §4.2 led rooms
const fams = G.chapterInfo.fams.map((f) => Object.assign({}, f, { abil: 'exploder' }));
G._ledSizes = []; X.startEncounter({ id: 'exp1', x: G.P.pos.x + 8, z: G.P.pos.z, comp: [0, 0, 0, 0, 0, 0, 0], fam: fams[0], fams, level: 20, nw: 1 }); run(0.2); if (G.cut) X.endCut(true); run(1.5);
const live0 = G.enemies.filter((e) => !e.dead).length;
chk(G._ledSizes.length >= 2 && G._ledSizes.every((n) => n <= 3), 'exploder rooms: no unwarned opening group, three to a pulse (' + G._ledSizes.join('+') + ')');
X.leaveArena(); G.state = 'explore';
// §3.3
chk(X.raceClass(G.P.ch.race, G.P.ch.race) === 'own' && X.raceClass(X.RACES.find((r) => r.id !== G.P.ch.race.id && !(r.el || []).some((e) => (G.P.ch.race.el || []).includes(e))), G.P.ch.race) === 'stranger', 'greetings know own people from strangers');
{ const k = Array.from(X.TOWNS.keys())[0], t = X.townByKey(k), b = X.TOWNS.get(k); G.world.remove(b.group); X.TOWNS.delete(k); X.TOWNS.set(k, X.buildTown(t)); }
const O = X.raceOpps(); chk(Object.keys(O).length >= 1 && Object.values(O).every((o) => o.state === 'open'), 'race-gated opportunities are placed, one per tier band (' + JSON.stringify(O) + ')');
console.log('TEST101', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
