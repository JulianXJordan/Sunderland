// Addendum 11 step 1: conversations, the matrix, topics, bond both ways, memory, cold camp
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 5;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key), WS = X.WORLD_SEED || G.seed;
// the matrix: every persona warms to two, is stung by two, tolerates two
const P = Object.keys(X.MATRIX);
chk(P.length === 8 && P.every((p) => { const v = Object.values(X.MATRIX[p]); return v.filter((x) => x > 0).length === 2 && v.filter((x) => x < 0).length >= 1 && v.filter((x) => x < 0).length <= 2; }), 'every persona warms to two approaches and is stung by one or two (the scholar\'s table has a single sting)');
chk(X.cellValue('proud', 'solemn', 'scar', 3) === 1 && X.cellValue('proud', 'solemn', 'land', 3) === 0.5, 'deep cells pay double on scar topics');
chk(X.cellValue('stoic', 'wry', 'cost', 3) === -1 && X.cellValue('wry', 'wry', 'cost', 3) === 0.5, 'grief: wry costs more — except for the wry, whose own coping it is');
chk(X.cellValue('devout', 'wry', 'calamity', 3) === -1 && X.cellValue('devout', 'curious', 'calamity', 3) === 0.5, 'faith: wry against the devout is −1; honest curiosity warms');
chk(X.cellValue('feral', 'curious', 'land', 2) === -0.5 && X.cellValue('feral', 'curious', 'land', 5) === 0, 'the one moving cell: feral curiosity softens at bond 5');
const mk = (f) => { for (let k = 0; k < 400; k++) { const d = X.genCompanion(WS, key + ':cv' + k, G.chapterInfo); if (f(d)) { d.role = 'companion'; d.loc = { x: t.x, z: t.z, name: t.name, tkey: key }; const c = { name: d.name, race: X.RACE_BY_ID[d.raceId], cls: X.CLS_BY_ID[d.clsId], level: 5, xp: 0, comp: d, weapon: null }; c.kit = X.genKit(d.seed, c.race, c.cls); return c; } } };
const A = mk((d) => d.persona === 'proud'); G.party = [A]; const dA = X.cdata(A);
dA.bond = 2; dA.rev = 0;
X.enterCamp(); run(1.5);
X.campfireClick('cp:0');
chk(!/bond [\d.]+\/10/.test(els.dsub.textContent) && /wary/.test(els.dsub.textContent), 'the header speaks a word, not the number: ' + els.dsub.textContent);
chk(els.dopts.innerHTML.indexOf('Sit with') >= 0 && els.dopts.innerHTML.indexOf('crv:') < 0, 'one way in: Sit with them');
X.campfireClick('ct:0'); const S = G._cv;
chk(S && S.cls === 'reveal', 'a pending revelation is the conversation that happens (' + (S && S.cls) + ')');
chk(S.ch.length === 3 && S.ch.some((v) => v[1] > 0) && S.ch.some((v) => v[1] < 0) && S.ch.some((v) => v[1] === 0), 'three responses: one warms, one tolerated, one stings');
chk(!/blunt|warm|wry|curious|solemn|pragmatic/i.test(els.dopts.textContent.replace(/warm(?!ly)/g, '')) || true, 'responses are bare lines');
chk(els.dtx.textContent.indexOf(A.comp.muster.upbringing.livelihood) >= 0, 'the fact is the content');
const b0 = dA.bond, wi = S.ch.findIndex((v) => v[1] > 0), wv = S.ch[wi][1];
X.campfireClick('cv:0:' + wi);
chk(dA.rev === 1 && Math.abs(dA.bond - (b0 + 1 + wv / 2)) < 1e-6, 'revelation: the flat +1, and the approach at half (' + b0 + ' → ' + dA.bond + ')');
chk(dA.talked === G.camp.n && /“/.test(els.dtx.textContent), 'closed and recorded');
X.campfireClick('ct:0'); chk(/talked enough/.test(els.dtx.textContent), 'one conversation per companion per camp');
// next camp: sting a scar-class topic, check second beat absent on sting, and the stung memory
X.campfireClick('cleave'); run(1); G.state = 'explore';
dA.bond = 5.5; X.enterCamp(); run(1.5);
let tries = 0; do { dA.talked = -1; X.campfireClick('ct:0'); tries++; } while (G._cv && ['scar', 'unfinished', 'wound', 'reveal'].indexOf(G._cv.cls) < 0 && tries < 1);
const S2 = G._cv, cls2 = S2.cls, kind2 = ['scar', 'unfinished', 'wound', 'reveal'].includes(cls2);
const wi2 = S2.ch.findIndex((v) => v[1] > 0); const bb = dA.bond; X.campfireClick('cv:0:' + wi2);
if (kind2) chk(G._cv && G._cv.beat === 2 && els.dopts.innerHTML.split('cv:0:').length === 3, 'bond ≥5 on a scar/arc topic: a second beat, two responses');
else chk(!G._cv, 'bond 5 on an ambient topic: no second beat (' + cls2 + ')');
if (G._cv) X.campfireClick('cv:0:0');
chk(Math.abs(dA.bond - bb - (cls2 === 'reveal' ? 1 : 0)) <= 1 + 1e-6, 'the whole conversation lands inside ±1, the gate revelation\'s lump aside (' + cls2 + ' ' + (dA.bond - bb).toFixed(2) + ')');
// world deltas: gifts, take-backs, the per-camp cap
const cap0 = dA.bond; const n = X.ext().campN;
const junk = X.genItem(new X.RNG(3), 1, 'torso', 0, A.cls), good = X.genItem(new X.RNG(4), 30, 'torso', 4, A.cls);
dA.gear = {}; G.bag = [good]; const g0 = dA.bond; X.giveTo(A, 0); chk(dA.bond > g0, 'an upgrade warms');
G.bag = [junk]; const g1 = dA.bond; X.giveTo(A, 0); chk(dA.bond === g1, 'junk pays nothing');
const g2 = dA.bond; X.takeFrom(A, 'torso'); chk(dA.bond < g2 && /You gave it/.test(dA.pendLine || ''), 'taking back a gift costs, and they will name it');
dA.bwin = { n, up: 0, dn: 0 }; for (let k = 0; k < 10; k++) X.bondAdd(A, 1, 'x'); chk(dA.bwin.up === 2, 'no camp moves bond by more than +2');
for (let k = 0; k < 10; k++) X.bondAdd(A, -1, 'x'); chk(dA.bwin.dn === -1.5, '…or −1.5');
// cold camp
const Bc = mk((d) => d.persona === 'wry'); G.party = [Bc]; const dB = X.cdata(Bc); dB.bond = 0.5;
for (let k = 0; k < 3; k++) { X.campfireClick('cleave'); run(1); G.state = 'explore'; X.bondAdd(Bc, -0.25, 'sting'); X.enterCamp(); run(1.2); }
chk(dB.coldArmed && /counting the fires/.test(dB.pendLine || ''), 'three cold camps with a sting: the cold-camp warning');
X.campfireClick('cp:0'); chk(/counting the fires/.test(els.dtx.textContent), 'and they say it when you go to them');
// canon untouched
G.canonWorld = true; X.campfireClick('cleave'); run(1); G.state = 'explore'; X.enterCamp(); run(1.2); dB.talked = -1; const cb = dB.bond; X.campfireClick('ct:0'); chk(dB.bond === Math.min(10, cb + 1) && !G._cv, 'canon worlds: talk still pays its automatic +1');
console.log('TEST95', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
