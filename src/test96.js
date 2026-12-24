// Addendum 11 step 2: promises, stances, the mirror, sparks and siding
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Brenna Holt', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 5;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key), WS = X.WORLD_SEED || G.seed;
const mk = (f, tag) => { for (let k = 0; k < 600; k++) { const d = X.genCompanion(WS, key + ':' + tag + k, G.chapterInfo); if (f(d)) { d.role = 'companion'; d.loc = { x: t.x, z: t.z, name: t.name, tkey: key }; const c = { name: d.name, race: X.RACE_BY_ID[d.raceId], cls: X.CLS_BY_ID[d.clsId], level: 5, xp: 0, comp: d, weapon: null }; c.kit = X.genKit(d.seed, c.race, c.cls); return c; } } };
const camp = () => { if (G.state === 'camp') X.campfireClick('cleave'); run(1); G.state = 'explore'; X.enterCamp(); run(1.2); };
// a promise on the oath
const A = mk((d) => d.persona === 'stoic', 'p'); G.party = [A]; const dA = X.cdata(A); dA.bond = 6; dA.rev = 3; dA.cq = 1; dA.prog = 999;
camp(); X.campfireClick('ct:0');
let S = G._cv; chk(S && S.cls === 'unfinished', 'an open oath is talked about (' + (S && S.cls) + ')');
const si = S.ch.findIndex((v) => v[0] === 'solemn'); const pick = si >= 0 ? si : 0; X.campfireClick('cv:0:' + pick);
if (G._cv && G._cv.beat === 2) X.campfireClick('cv:0:' + G._cv.b2.findIndex((o) => o[0] === 'solemn'));
chk(X.openPromises(A).length === 1 && X.openPromises(A)[0].hook === 'oath', 'swearing to it writes a promise with a hook');
X.campfireClick('cp:0'); chk(els.dopts.innerHTML.indexOf('cpr:0') >= 0, 'promises can be raised again — and released');
// broken: the camp closes with the oath ready
const bb = dA.bond; X.campfireClick('cleave'); run(1);
chk(Object.values(X.convoOf(A).promises)[0].state === 'broken' && /You said/.test(dA.pendLine || ''), 'the hooked moment passed: broken, and named');
chk(dA.bond < bb, 'breaking it costs');
// kept
G.state = 'explore'; X.makePromise(A, 'oath', 'We will. I swear it.'); X.enterCamp(); run(1.2); const kb = dA.bond; X.campfireClick('cq:0');
chk(Object.values(X.convoOf(A).promises).some((p) => p.state === 'kept'), 'fulfilling the oath keeps the promise');
// cap of two
X.makePromise(A, 'x1', 'a'); X.makePromise(A, 'x2', 'b'); X.makePromise(A, 'x3', 'c'); chk(X.openPromises(A).length <= 2, 'never more than two open promises');
// stances
const D = mk((d) => d.persona === 'devout', 's'), W = mk((d) => d.persona === 'feral', 'f'), Sc = mk((d) => d.persona === 'scholar', 'sc');
G.party = [D, W]; X.cdata(D).bond = 4; X.cdata(W).bond = 4; X.cdata(D).rev = 3; X.cdata(W).rev = 3;
let got = 0;
for (let k = 0; k < 12 && got < 2; k++) { camp(); for (const i of [0, 1]) { const c = G.party[i], d = X.cdata(c); d.talked = -1; X.campfireClick('ct:0'.replace('0', i)); const S2 = G._cv; if (S2 && S2.cls === 'stance') { const want = i === 0 ? 'sleeping' : 'never'; let kk = S2.ch.findIndex((v) => v[3] === want); if (S2.q !== 'gods') kk = 0; if (S2.q === 'gods') got++; X.campfireClick('cv:' + i + ':' + kk); } else if (S2) { X.campfireClick('cv:' + i + ':0'); if (G._cv) X.campfireClick('cv:' + i + ':0'); } } }
chk(X.stanceLog().length >= 2, 'stance questions come to the fire and are answered on the record (' + X.stanceLog().map((s) => s.q + '=' + s.pos).join(', ') + ')');
// force a split for the mirror
X.stanceLog().push({ q: 'gods', pos: 'sleeping', to: D.comp.id, camp: 1 }, { q: 'gods', pos: 'never', to: W.comp.id, camp: 2 });
chk(X.stanceSplit() === 'gods', 'two different answers to one question, both on the record');
G.party = [Sc, D]; X.cdata(Sc).bond = 4; X.cdata(Sc).rev = 3; camp(); X.campfireClick('ct:0');
chk(/mirror/.test(els.dtx.textContent), 'a scholar notices: the mirror');
X.campfireClick('cmr:0:0'); chk(X.convoOf(Sc).mirrored, 'answered once');
// sparks
const G2 = mk((d) => d.persona === 'grim', 'g'), Ch = mk((d) => d.persona === 'cheerful', 'c');
X.townMemo(key).last = { title: 'The Ashen Mill', ok: false, t: G.time };
G.party = [G2, Ch]; X.cdata(G2).bond = 3; X.cdata(Ch).bond = 3; camp();
const sp = X.sparkFind(); chk(sp && (sp.ax === 'grief' || sp.ax === 'mercy' || sp.ax === 'road'), 'a grim and a cheerful at the same fire, the night after a loss: a spark (' + (sp && sp.ax) + ')');
X.campfireClick('cfire'); chk(/look at you/.test(els.dtx.textContent) && els.dopts.innerHTML.indexOf('csp:2') >= 0, 'they argue, then it reaches you: side, side, or defuse');
const ga = X.cdata(G2).bond, ca = X.cdata(Ch).bond; X.campfireClick('csp:0');
chk(X.cdata(G2).bond > ga && X.cdata(Ch).bond < ca, 'siding moves two bonds in opposite directions');
chk(X.convoOf(G2).sides.length === 1 && X.convoOf(Ch).sides[0].sign === -1, 'both remember');
X.campfireClick('cfire'); chk(!/look at you/.test(els.dtx.textContent || ''), 'one spark a camp');
camp(); chk(!X.sparkFind() || X.sparkFind().ax !== sp.ax, 'the same pair on the same axis cools for four camps');
console.log('TEST96', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
