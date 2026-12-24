// Addendum 5 steps 1–3: projectile recipe record, dispatch, caps, Band I types
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'J', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
// canon worlds keep the canon rows
chk(X.prjRoll({ shape: 'bolt', seed: 5, name: 'x' }) === null, 'canon world: no recipe rolled');
G.canonWorld = false;
let n = { scatter: 0, wave: 0, nova: 0, none: 0, lob: 0 };
for (let s = 0; s < 400; s++) { const R = X.prjRoll({ shape: 'bolt', seed: s }); n[R ? R.id : 'none']++; const O = X.prjRoll({ shape: 'orb', seed: s }); if (O) n.lob++; }
chk(n.none > 120 && n.scatter > 40 && n.wave > 40 && n.nova > 40 && n.lob > 200, 'new worlds roll Band I recipes: ' + JSON.stringify(n));
chk(JSON.stringify(X.prjRoll({ shape: 'bolt', seed: 77 })) === JSON.stringify(X.prjRoll({ shape: 'bolt', seed: 77 })), 'recipes are deterministic from the seed');
chk(X.prjRoll({ shape: 'volley', seed: 3 }) === null && X.prjRoll({ shape: 'zone', seed: 3 }) === null, 'only projectile shapes carry recipes');
// fight
const p = Array.from(G.packs.values()).find((q) => !q.boss && (q.nw || 1) <= 2); G.P.pos.set(p.x + 6, 0, p.z); X.startEncounter(p); run(1.2); for (let w = 0; w < 12 && !G.enemies.some((e) => !e.dead && !(e.arrive > 0)); w++) run(0.5);
G.P.maxHp = G.P.hp = 1e7; G.P.inv = 1e9;
const foes = G.enemies.filter((e) => !e.dead); for (const e of foes) { e.maxHp = e.hp = 1e6; e.inert = true; }
const base = { shape: 'bolt', el: 'fire', power: 2, mods: [], name: 'Test Bolt', seed: 1, tier: 1, _prjForce: 'none' };
const mk = (R) => Object.assign({}, base, { _prjForce: R });
const cast = (sk) => { const n0 = G.proj.length; X.castSkill(G.P, sk, { x: 1, y: 0, z: 0 }, null); return G.proj.slice(n0); };
// canon bolt reference
const ref = cast(base); chk(ref.length === 1 && !ref[0].managed && ref[0].beh === 'straight' && ref[0].pay === 'direct', 'the canon bolt is single/straight/direct and unmanaged'); const U = ref[0].mult;
// scatter
const sc = cast(mk({ id: 'scatter', pat: 'fan', beh: 'straight', pay: 'direct', n: 5, spread: 0.3 }));
chk(sc.length === 5 && sc.every((q) => Math.abs(q.mult - U * 0.32) < 1e-9 && q.knee === 12), 'scatter: 5 pellets at 0.32 U with a 12 m falloff knee');
// nova
const nv = cast(mk({ id: 'nova', pat: 'radial', beh: 'straight', pay: 'direct', n: 10 }));
chk(nv.length === 10 && nv.every((q) => Math.abs(q.vy) < 1e-9 && Math.abs(q.mult - U * 0.4) < 1e-9), 'nova: 10 horizontal shards at 0.4 U');
// wave: ground-locked, cannot hit the airborne
const wv = cast(mk({ id: 'wave', pat: 'single', beh: 'wave', pay: 'direct', w: 1.5 }))[0];
chk(wv && wv.beh === 'wave' && Math.abs(wv.rad - 1.5) < 1e-9, 'ground wave with 1.5 m width');
const t = foes[0]; t.pos.set(wv.x + 4, 0, wv.z); const fy = foes[1] || null;
const h0 = t.hp; for (let i = 0; i < 20; i++) X.updateProj(0.02); chk(t.hp < h0, 'the wave hits a grounded foe');
if (fy) { const w2 = cast(mk({ id: 'wave', pat: 'single', beh: 'wave', pay: 'direct', w: 1.5 }))[0]; fy.pos.set(w2.x + 4, 0, w2.z); fy.buffs.fly = 5; fy.flyH = 4.2; const f0 = fy.hp; for (let i = 0; i < 30; i++) X.updateProj(0.02); chk(fy.hp === f0, 'the wave cannot touch a flying foe'); fy.buffs.fly = 0; }
// airburst fuse
const lob = cast(Object.assign({}, base, { shape: 'orb', _prjForce: { id: 'lob_air', pat: 'single', beh: 'ballistic', pay: 'burst', grav: 4, fuse: 'air', ft: 0.5 } }))[0];
chk(lob && lob.fuse === 'air' && lob.grav === 4, 'lobbed arc with an airburst fuse');
for (let i = 0; i < 20; i++) X.updateProj(0.02); chk(!G.proj.includes(lob), 'the airburst detonates on its fuse');
// pierce falloff (new worlds)
const pb = cast(Object.assign({}, base, { mods: ['pierce'] }))[0]; chk(pb.beh === 'pierce' && pb.managed, 'pierce is a managed behaviour in new worlds');
for (let i = 0; i < Math.min(4, foes.length); i++) { foes[i].hp = 1e6; foes[i].pos.set(pb.x + 3 + i * 2.5, 0, pb.z); foes[i].def = 0; }
const before = foes.map((f) => f.hp); for (let i = 0; i < 25; i++) X.updateProj(0.02);
const dmg = foes.map((f, i) => before[i] - f.hp).filter((d) => d > 0);
chk(dmg.length >= 2 && pb.hit.size >= 2 && Math.abs(pb.lastMult - pb.mult * Math.pow(0.85, pb.hit.size - 1)) < 1e-9, 'each successive foe takes ×0.85 of the last (' + pb.hit.size + ' foes, last ×' + (pb.lastMult / pb.mult).toFixed(3) + ')');
// caps: 128 per team
G.proj.forEach((q) => { try { G.fxGroup.remove(q.m); } catch (e) {} }); G.proj.length = 0;
for (let i = 0; i < 140; i++) X.shoot(G.P, { x: G.P.pos.x, y: 1, z: G.P.pos.z }, { x: 0, y: 1, z: 0 }, { speed: 1, mult: 1, el: 'fire', life: 30 });
chk(X.prjCount('p') === 128, 'live projectiles per team capped at 128 (' + X.prjCount('p') + ')');
const E = foes[0]; for (let i = 0; i < 140; i++) X.shoot(E, { x: E.pos.x, y: 1, z: E.pos.z }, { x: 0, y: 1, z: 0 }, { speed: 1, mult: 1, el: 'fire', life: 30 });
chk(G.proj.length <= 256 && X.prjCount('e') === 128, 'total live projectiles ≤ 256');
// description clause
chk(/rolls along the ground/.test(X.skillDesc(mk({ id: 'wave' }))), 'the description names the behaviour in plain words');
G.canonWorld = true;
console.log('TEST74', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
