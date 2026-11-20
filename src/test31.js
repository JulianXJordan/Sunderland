const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'polish' }); run(2);
G.P.ch.level = 14; X.refreshPlayer(true);
const mkc = (ri, ci, nm, per) => { const c = { name: nm, race: X.RACES[ri], cls: X.CLASSES[ci], level: 13, xp: 0, weapon: null, comp: { id: 'c' + nm, name: nm, raceId: X.RACES[ri].id, clsId: X.CLASSES[ci].id, persona: per, seed: 's' + nm } }; c.kit = X.genKit('p' + nm, c.race, c.cls); return c; };
G.party = [mkc(1, 2, 'Ana', 'cheerful'), mkc(2, 5, 'Bo', 'feral'), mkc(3, 3, 'Cy', 'proud')];
// --- showcase formation
const fams = G.chapterInfo.fams;
G.state = 'explore'; G.graceT = 0; X.startEncounter({ id: 't1', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1], fam: fams[0], level: 3, nw: 1, fams }); run(1);
for (let k = 0; k < 40 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
ok(G.state === 'victory' && G.showcase && G.showcase.form, 'showcase formation');
const sc = G.showcase, al = G.allies.filter((a) => a.kind === 'ally');
const p0 = al.map((a) => [a.pos.x, a.pos.z]);
let headZ = 0, bodyY = 0;
run(2.5, () => { for (const a of al) { headZ = Math.max(headZ, Math.abs(a.m.parts.head.rotation.z)); } });
const moved = al.reduce((s, a, i) => s + Math.hypot(a.pos.x - p0[i][0], a.pos.z - p0[i][1]), 0);
ok(moved < 0.01, 'stationary ' + moved);
ok(headZ < 0.2, 'heads steady ' + headZ);
const xs = sc.list.map((s) => s.x), d2 = Math.max(...xs) - Math.min(...xs);
console.log('dances', sc.list.map((s) => s.d).join(','), 'spread', d2.toFixed(1));
// camera sees all: every member in front of camera
const c = G.camera.position; let vis = 0; for (const s of sc.list) { const dx = s.x - c.x, dz = s.z - c.z; const fx = sc.cx - c.x, fz = sc.cz - c.z; if ((dx * fx + dz * fz) / (Math.hypot(dx, dz) * Math.hypot(fx, fz)) > Math.cos(0.6)) vis++; }
ok(vis === sc.list.length, 'all in frame ' + vis + '/' + sc.list.length);
for (const d of X.DANCES2) X.danceModel({ m: al[0].m, d, ph: 0 }, 1.3);
run(8);
// idle head roll over time in explore
ok(G.state === 'explore', 'back ' + G.state);
// --- factions
const e = X.fx2(); e.frep.crown = 90; e.fac = 'crown'; e.facTier = 2;
const npc = { data: { id: 'env', fid: 'crown', role: 'envoy_crown', greet: 'hi' } };
let opts = []; X.memberMenu(npc, opts); ok(opts.some((o) => o[1] === 'fcnew') && opts.some((o) => o[1] === 'fmarshal'), 'contract + marshal opts ' + opts.map((o) => o[1]));
X.memberClick('fmarshal', npc); ok(e.marshal.crown, 'marshal');
let kinds = new Set(); for (let i = 0; i < 60; i++) kinds.add(X.newContract('crown').k); ok(kinds.size === 5, 'contract kinds ' + [...kinds]);
e.fcon = X.newContract('crown'); while (e.fcon.k !== 'outlaw') e.fcon = X.newContract('crown');
const g0 = G.gold; G.state = 'explore'; G.graceT = 0; for (let q = 1; q < 60; q++) { G.P.pos.set(q * 137, 0, q * 91); if (!X.nearTown(G.P.pos.x, G.P.pos.z, 90)) break; }
for (let i = 0; i < 120 && G.state === "explore"; i++) run(1, () => { for (const [k, p] of Array.from(G.packs)) X.removePack(p); G.camps.clear(); });
ok(G.state === 'combat' && G.encPack.enc === 'outlaw', 'outlaw ambush ' + G.state + ' ' + (G.encPack && G.encPack.enc));
run(1.5); const boss = 0; ok(G.enemies.some((x) => x.name === e.fcon.outlaw), 'outlaw named ' + G.enemies.map((x) => x.name + (x.boss ? '*' : '')).join('|') + ' want ' + e.fcon.outlaw);
run(0.5); ok(G.banners && G.banners.n === 2, 'banners ready');
for (let k = 0; k < 40 && G.state === 'combat'; k++) run(0.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); });
run(9);
ok(e.fcon && e.fcon.prog === 1, 'outlaw done');
X.memberClick('fcdone', npc); ok(!e.fcon && G.gold > g0, 'paid');
ok(X.factionsHtml().includes('war front'), 'war front html');
// bounty notorious
e.bounty.veil = 5000; e.bn.veil = 0; G.state = 'explore';
X.startEncounter({ id: 'bh1', enc: 'bounty', fid: 'veil', level: 15, x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam: fams[0], nw: 1 }); run(1);
ok(G.enemies.some((x) => /Legendary Hunter/.test(x.name)) && G.enemies.some((x) => /Manhunter/.test(x.name)), 'notorious hunters');
for (let k = 0; k < 40 && G.state === 'combat'; k++) run(0.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); });
run(9);
// --- coliseum wager & glory
const r = X.crec(); r.won[0] = r.won[1] = r.won[2] = true; G.gold = 5000;
const am = { data: { id: 'am', role: 'arenamaster', greet: 'x' } }; opts = []; X.coloMenu(am, opts);
ok(opts.some((o) => o[1] === 'colo:3') && opts.some((o) => o[1] === 'colomut') && opts.some((o) => o[1] === 'coloshop'), 'colo opts');
G.state = 'explore'; X.coloClick('colom:0', am); run(1); ok(G.encPack && G.encPack.mut === X.todaysMut(), 'wager set ' + (G.encPack && G.encPack.mut));
const gl = r.glory;
for (let k = 0; k < 80 && G.state === 'combat'; k++) run(0.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); });
ok(r.glory > gl && r.rounds >= 3, 'glory ' + r.glory + ' rounds ' + r.rounds);
run(9);
r.glory = 40; X.coloClick('cg:ton', am); ok(r.tonic === 1, 'tonic'); X.coloClick('cg:wpn', am); ok(r.glory === 7, 'glory spent ' + r.glory);
// endless gauntlet defeat payout
G.state = 'explore'; const gg = G.gold; X.coloClick('colo:3', am); run(1);
for (let k = 0; k < 6; k++) run(1, () => { G.P.inv = 1; for (const x of G.enemies) if (!x.dead) X.hurt(x, 1e12, G.P); });
G.P.inv = 0; for (let k = 0; k < 30 && G.state === 'combat'; k++) run(0.5, () => { G.P.inv = 0; G.P.hp = 1; X.hurt(G.P, 1e9, G.enemies.find((x) => !x.dead)); });
ok(r.endBest >= 1 && G.gold > gg - 260, 'gauntlet paid best ' + r.endBest + ' gold ' + (G.gold - gg) + ' state ' + G.state);
// --- oaths
const cd = X.cdata(G.party[0]); cd.done = [0, 1, 2]; cd.cq = 3;
ok(X.cqActive(G.party[0]) === null, 'none active at 3');
X.campfireClick && 0;
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
