// big battles: crowds of 40+ (Dec 25)
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'S', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true; G.canonWorld = false;
const p0 = Array.from(G.packs.values()).find((q) => !q.boss);
const base = (o) => Object.assign({ x: p0.x, z: p0.z, level: 6, comp: [0, 1, 2], fams: G.chapterInfo.fams, fam: G.chapterInfo.fams[0], seed: 5 }, o);
const wA = X.buildSpecialWaves(base({ id: 'c1', enc: 'army', nw: 3, npc: false })), wN = X.buildSpecialWaves(base({ id: 'c2', enc: 'army', nw: 3, npc: true, fid: 'iron' }));
chk(wA.every((w) => w.length >= 20 && w.length <= 33) && wN.every((w) => w.length >= 20), 'army waves are 20–33 strong: ' + wA.map((w) => w.length) + ' / ' + wN.map((w) => w.length));
chk(wN.every((w) => w.every((s) => s.hero)), 'a faction army is soldiers throughout');
chk(new Set(wA.flat().map((s) => s.k)).size === wA.flat().length, 'every foe has its own seed key');
const wW = X.buildSpecialWaves(base({ id: 'c3', enc: 'war', fid: 'iron', fid2: 'veil', nw: 6 }));
chk(wW.length === 6 && wW[wW.length - 1].length >= 12 && wW.every((w) => w.length >= 10), 'war waves grow: ' + wW.map((w) => w.length));
// ordinary fights untouched
const plain = X.buildWaves(Object.assign({}, p0)); chk(Math.max(...plain.map((w) => w.length)) <= 8, 'an ordinary fight still sends at most 8 per wave');
G.gfx = 0; chk(X.crowdCap() === 22, 'Low: 22 foes at once'); G.gfx = 2; chk(X.crowdCap() === 34, 'High: 34'); G.gfx = 1;
// a horde fight: count the peak and watch the crowd measures
G.P.pos.set(p0.x + 6, 0, p0.z); X.startEncounter(base({ id: 'c4', enc: 'army', nw: 2, npc: false })); run(1.2);
chk(X.bigFight() && X.liveCap() === 28, 'in a big battle the live cap is the crowd cap (' + X.liveCap() + ')');
G.P.maxHp = G.P.hp = 1e9; G.P.inv = 1e9; G.dbg = !!process.env.DBG;
let peak = 0, overCap = 0, sh = 0, det = 0, bars = 0;
for (let i = 0; i < 400 && G.state === 'combat'; i++) {
  run(0.25, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && e.arrive <= 0) e.inert = true; });
  const live = G.enemies.filter((e) => !e.dead).length; peak = Math.max(peak, live); if (live > X.crowdCap() + 7) overCap++;
  sh = Math.max(sh, X.CROWD.st.shadowOff); det = Math.max(det, X.CROWD.st.detailOff); bars = Math.max(bars, X.CROWD.st.barsOff);
  if (live >= 30) break;
}
const w0 = G.waves[0].length; chk(peak >= 20 && peak >= Math.min(w0, X.crowdCap()), 'a horde puts its whole first wave of ' + w0 + ' on the field at once (' + peak + ')');
chk(overCap === 0, 'never more than one pulse past the cap');
chk(sh > 0, 'far bodies drop their shadows (' + sh + ')');
const near = G.enemies.filter((e) => !e.dead).sort((a, b) => Math.hypot(a.pos.x - G.camera.position.x, a.pos.z - G.camera.position.z) - Math.hypot(b.pos.x - G.camera.position.x, b.pos.z - G.camera.position.z))[0];
chk(near._crSh === true, 'the nearest foe keeps its shadow');
// the brake: slow frames hold arrivals; fast frames release them
G.pulses = [{ specs: [], at: 0.01, pt: { x: 0, z: 0 }, rad: 1, tele: null, wave: 0, army: true }];
G._ft = 1 / 15; X.crowdBrake(0.02); chk(X.CROWD.braking && G.pulses[0].at > 0.2, 'slow frames hold the next pulse');
G._ft = 1 / 60; G.pulses[0].at = 0.01; for (const e of G.enemies) if (!e.dead) { e.dead = true; } X.crowdBrake(0.02); chk(!X.CROWD.braking && G.pulses[0].at <= 0.01, 'smooth frames and an emptied field let it through');
G.pulses = [];
console.log('TEST112', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
