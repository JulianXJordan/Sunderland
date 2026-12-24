// Addendum 10 step 2: participation levelling, the hero−4 floor, revelations, thread-anchored oaths, arc outcomes, partings, codex
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'B', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 5;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key), WS = X.WORLD_SEED || G.seed;
G.P.ch.level = 14; X.refreshPlayer(true);
const mk = (i, f) => { for (let k = 0; k < 400; k++) { const d = X.genCompanion(WS, key + ':a' + i + '_' + k, G.chapterInfo); if (!f || f(d.muster)) { d.role = 'companion'; d.loc = { x: t.x, z: t.z, name: t.name, tkey: key }; const c = { name: d.name, race: X.RACE_BY_ID[d.raceId], cls: X.CLS_BY_ID[d.clsId], level: 13, xp: 0, comp: d, weapon: null }; c.kit = X.genKit(d.seed, c.race, c.cls); return c; } } };
const A = mk(1, (m) => m.thread.kind === 'named-foe'), B = mk(2);
G.party = [A, B];
// no free power: the hero levels, the companions don't follow by decree
for (let k = 0; k < 20 && G.P.ch.level === 14; k++) X.addXp(X.xpNeed(14)); chk(G.P.ch.level > 14 && A.level === 13, 'a hero level-up no longer drags companions along (' + A.level + ')');
// presence XP: fight with A only
const fams = G.chapterInfo.fams; G.party = [A]; G.state = 'explore';
X.startEncounter({ id: 'px', x: G.P.pos.x, z: G.P.pos.z, comp: [0, 1], fam: fams[0], level: 15, nw: 1 }); run(1); if (G.cut) X.endCut(true);
const ax0 = A.xp, al0 = A.level, bx0 = B.xp;
for (let k = 0; k < 40 && G.state === 'combat'; k++) run(1, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); });
chk(G.state === 'victory', 'fight won'); run(6);
chk(A.level > al0 || A.xp > ax0, 'a companion who fought earns XP (' + ax0 + ' → ' + A.xp + ')');
chk(B.xp === bx0, 'no XP for absence');
// the floor at camp
G.party = [A, B]; B.level = 3; G.state = 'explore'; for (const [k, p] of Array.from(G.packs)) X.removePack(p);
X.enterCamp(); run(1.5); chk(B.level === G.P.ch.level - 4, 'the hero−4 floor at camp (' + B.level + ')');
// thread-anchored oath
X.campfireClick('cq:0'); const dA = X.cdata(A), sp = X.cqActive(A);
chk(sp && sp.t.indexOf(A.comp.muster.thread.foe) >= 0, 'the first oath is about their thread: ' + (sp && sp.t));
dA.prog = 999; const lv0 = A.level, xp0 = A.xp; X.campfireClick('cq:0'); chk(dA.done.length === 1 && (A.level > lv0 || A.xp > xp0), 'their own quest pays them a quest award');
// revelations
const rv = () => { dA.talked = -1; X.campfireClick('ct:0'); const cls = G._cv && G._cv.cls, txt = els.dtx.textContent; if (G._cv) X.campfireClick('cv:0:0'); if (G._cv) X.campfireClick('cv:0:0'); return [cls, txt]; };
dA.bond = 1; let rr = rv(); chk(rr[0] !== 'reveal' && (dA.rev || 0) === 0, 'no revelation below bond 2');
dA.bond = 2; rr = rv(); chk(rr[0] === 'reveal', 'bond 2 brings the first revelation to the fire');
chk(dA.rev === 1 && rr[1].indexOf(A.comp.muster.upbringing.livelihood) >= 0, 'the life before: ' + rr[1].slice(0, 80));
// beat 2 needs the origin revelation
X.campfireClick('cq:0'); dA.prog = 999; X.campfireClick('cq:0'); chk(dA.done.length === 1 && /day it happened/.test(els.dtx.textContent), 'Old Wounds waits until they have told you the day it happened');
dA.bond = 5; rr = rv(); chk(dA.rev === 2 && rr[1].indexOf(A.comp.muster.origin.lost) >= 0, 'the origin revelation names the loss');
X.campfireClick('cq:0'); chk(dA.done.length === 2, 'then the oath can be fulfilled');
// final oath and the kept arc's offer
X.gates()[A.comp.id] = { state: 'joined', arc: 'kept' };
X.campfireClick('cq:0'); dA.prog = 999; X.campfireClick('cq:0'); run(1.5);
chk(dA.done.length === 3 && els.dopts.innerHTML.indexOf('carc:always') >= 0, 'a kept arc offers to stand in front of you — Always');
X.campfireClick('carc:always:0'); chk(X.cdata(A).oath === 'always', 'accepted: sacrifice set to Always, never silently');
// embittered lock
const E = mk(3); G.party = [E, B]; X.gates()[E.comp.id] = { state: 'joined', arc: 'embittered' }; const dE = X.cdata(E); dE.done = [0, 1]; dE.cq = 3; dE.prog = 999; dE.rev = 3;
X.campfireClick('cq:0'); chk(dE.oathLock && dE.oath === 'ask', 'an embittered arc locks the oath at Ask');
X.campfireClick('coath:0'); chk(dE.oath === 'ask' && /decide then/.test(els.dtx.textContent), 'and the setting says why, in their words');
// neglect: three closings past a ready oath → a parting; gear given comes back
const N = mk(4); G.party = [N]; const dN = X.cdata(N); dN.cq = 1; dN.prog = 999;
const it = X.genItem(new X.RNG(7), 14, 'torso', 2, N.cls); G.bag = [it]; X.giveTo(N, 0);
for (let k = 0; k < 3; k++) { X.neglectCheck(); }
chk(!G.party.includes(N) && X.partings().some((p) => p.name === N.name && p.why === 'neglected'), 'refused fulfilment three times: they leave');
chk(G.bag.includes(it), 'the gear you gave them comes back to the bag');
// dismissal after the origin revelation is a parting
const D = mk(5); G.party = [D]; X.cdata(D).rev = 2; X.menuClick({ target: { closest: () => ({ dataset: { dismiss: '0' } }) } });
chk(!G.party.includes(D) && X.partings().some((p) => p.name === D.name && p.why === 'dismissed'), 'dismissing someone who told you their story is a parting');
// codex
G.party = [A]; const h = X.codexHtml(); chk(/Companions/.test(h) && h.indexOf(A.name) >= 0 && /left \(neglected\)/.test(h), 'the codex measures the relationship, and keeps the partings');
// canon
G.canonWorld = true; G.party = [B]; B.level = 3; const L0 = G.P.ch.level; for (let k = 0; k < 20 && G.P.ch.level === L0; k++) X.addXp(X.xpNeed(L0)); chk(B.level === G.P.ch.level - 1, 'canon worlds: the old catch-up rule stands');
console.log('TEST94', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
