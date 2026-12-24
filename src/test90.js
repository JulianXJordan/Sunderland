// Addendum 9 Part 1 steps 2+: dressing, routines, aftermath, crier, market, sworn presence
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'B', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key);
const dress = (bd) => bd.group.children.find((c) => c.userData && c.userData.dress !== undefined);
G.townRep = G.townRep || {}; G.townRep[key] = 1; let bd = X.buildTown(t); let D = dress(bd);
chk(D && D.userData.construction > 0.2 && D.userData.construction < 0.5, 'a building under construction toward the next tier (' + (D && D.userData.construction.toFixed(2)) + ' of the way to 3)');
G.townRep[key] = 2; bd = X.buildTown(t); chk(dress(bd).userData.construction > 0.6, 'the frame fills in as completions accumulate');
// aftermath
X.townMemo(key).fallen = ['Tryn Brookson', 'Raemoni Woodbury']; X.townMemo(key).raidWon = true; bd = X.buildTown(t);
chk(bd.memorial && bd.memorial.includes('Tryn Brookson') && bd.scarred, 'a memorial names the fallen defenders, and one building keeps its scars');
// routines
const cit = bd.npcs.find((n) => n.data.role === 'citizen'); X.TOWNS.set(key, bd); G.world.add(bd.group);
G.P.pos.set(t.x + 60, 0, t.z); G.tod = 0.5;  const x0 = cit.x, z0 = cit.z; for (let i = 0; i < 120; i++) X.updateExplore(0.05);
chk(Math.hypot(cit.x - x0, cit.z - z0) > 0.5, 'by day, citizens walk their loops (' + Math.hypot(cit.x - x0, cit.z - z0).toFixed(1) + ' m)');
G.tod = 0.0; for (let i = 0; i < 400; i++) X.updateExplore(0.05); chk(Math.hypot(cit.x - x0, cit.z - z0) < 0.4, 'at night they go home');
const shop = bd.npcs.find((n) => n.data.role === 'merchant' || n.data.role === 'armorer');
if (shop) { G.tod = 0.0; X.openDialog(shop); chk(true, 'night dialog'); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'leave' } }) } }); }
chk(X.isNightNow(), 'midnight is night'); G.tod = 0.5; chk(!X.isNightNow(), 'noon is not');
// market days and news
let md = 0; for (let d = 0; d < 10; d++) { X.ext().day = d; if (X.marketDay(key)) md++; } chk(md === 2, 'a seeded market day every five days (' + md + '/10)');
X.newsAdd('The Crown now holds the most ground.'); chk(X.ext().news.length >= 1, 'events make the news for the crier');
const rk = Array.from(X.TOWNS.keys())[1]; if (rk) { const n0 = X.ext().news.length; X.ruinTown(rk, 'raid'); chk(X.ext().news.length === n0 + 1 && /fallen/.test(X.ext().news[X.ext().news.length - 1].t), 'a fallen town is announced'); }
G.canonWorld = true; const bdC = X.buildTown(t); chk(!dress(bdC), 'canon worlds: no dressing');
console.log('TEST90', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
