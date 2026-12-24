// Addendum 10 step 1: the Muster Engine — records, availability classes, refusals, gate quests, gate outcomes
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'B', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.chapter = 5;
const key = Array.from(X.TOWNS.keys())[0], t = X.townByKey(key), WS = X.WORLD_SEED || G.seed;
const gen = (i) => X.genCompanion(WS, key + ':' + i, G.chapterInfo);
const a = gen(0), b = gen(0);
chk(a.muster && a.muster.upbringing.livelihood && a.muster.scar.text && a.muster.origin.lost && a.muster.thread.kind, 'a companion has all six facts (' + a.muster.upbringing.livelihood + '; ' + a.muster.scar.kind + '; ' + a.muster.thread.kind + ')');
chk(JSON.stringify(a.muster) === JSON.stringify(b.muster), 'the record is seeded and stable');
G.canonWorld = true; const c0 = gen(0); G.canonWorld = false;
chk(c0.name === a.name && c0.raceId === a.raceId && c0.persona === a.persona && !c0.muster, 'the existing rolls are untouched (same name, race, persona); the record follows them');
chk(a.grudge.indexOf(a.muster.scar.text.slice(0, 12)) >= 0, 'the grudge is rendered from the record: ' + a.grudge);
const cnt = { free: 0, bound: 0, sworn: 0 }; for (let i = 0; i < 400; i++) cnt[gen('m' + i).muster.avail]++;
chk(cnt.free > 70 && cnt.free < 135 && cnt.bound > 180 && cnt.bound < 260 && cnt.sworn > 50 && cnt.sworn < 115, 'mid-chapter mix ~25/55/20 (' + cnt.free + '/' + cnt.bound + '/' + cnt.sworn + ')');
G.chapter = 2; const e = { free: 0 }; for (let i = 0; i < 400; i++) if (gen('m' + i).muster.avail === 'free') e.free++; chk(e.free > cnt.free, 'early chapters are free-heavier (' + e.free + ')'); G.chapter = 5;
// find one of each kind among town companions
const used = new Set(); const want = (f) => { for (let i = 0; i < 400; i++) { const d = gen('w' + i); if (!used.has(d.id) && f(d.muster)) { used.add(d.id); d.role = 'companion'; d.loc = { x: t.x + 3, z: t.z + 3, name: t.name, tkey: key, kind: 'town' }; return d; } } };
const talk = (d, act) => { G.dialog = { data: d }; G.paused = true; X.dialogClick({ target: { closest: () => ({ dataset: { d: act } }) } }); return els.dtx.textContent; };
const nf = want((m) => m.avail === 'bound' && m.thread.kind === 'named-foe');
let line = talk(nf, 'recruit');
chk(G.party.length === 0 && line.indexOf(nf.muster.thread.foe) >= 0, 'a Bound companion refuses, naming the foe: ' + line.slice(0, 90));
talk(nf, 'gaccept'); const gq = G.quests.find((q) => q.gate === nf.id);
chk(gq && gq.named === nf.muster.thread.foe && /If you fail/.test(gq.text), 'the condition is a personal quest in the log, with its stakes');
const pk = G.camps.get(gq.packId); chk(pk && pk.storyWard && pk.named === nf.muster.thread.foe, 'the named foe is placed and warded');
X.onPackDefeated(pk); if (gq.story && gq.story.beat === 3) X.onPackDefeated(G.camps.get(gq.story.camp));
if (gq.story && gq.story.beat === 2 && X.G._storyQ === gq) { X.resolveChoice(gq, X.TWIST ? 'kill' : 'kill'); X.onPackDefeated(G.camps.get(gq.story.camp)); }
chk(gq.ready, 'the gate quest is won');
X.completeQuest(gq); chk(G.party.some((c) => c.comp === nf) && X.gates()[nf.id].state === 'joined', 'completing the gate is the join');
// debt
G.party.length = 0;
const db = want((m) => m.avail === 'bound' && m.thread.kind === 'debt');
line = talk(db, 'recruit'); chk(/owe/.test(line) && els.dopts.innerHTML.indexOf('gpay') >= 0, 'a debt gate names the sum and offers payment');
G.gold = 1; talk(db, 'gpay'); chk(!G.party.some((c) => c.comp === db), 'not without the coin');
G.gold = 99999; talk(db, 'gpay'); chk(G.party.some((c) => c.comp === db) && X.gates()[db.id].arc === 'owing', 'paid: they join, owing');
// sworn (chapter)
const sw = want((m) => m.avail === 'sworn' && m.sworn === 'chapter'); G.chapter = 3; line = talk(sw, 'recruit');
chk(!G.party.some((c) => c.comp === sw) && /chapter/.test(line), 'a Sworn companion names its standing gate');
G.chapter = 5; talk(sw, 'recruit'); chk(G.party.some((c) => c.comp === sw), 'the gate clears by playing, and they say so');
// party full → waiting
G.party.length = 3; const fr = want((m) => m.avail === 'sworn' && m.sworn === 'chapter' && true);
talk(fr, 'recruit'); chk(!G.party.some((c) => c.comp === fr) && X.gates()[fr.id] && X.gates()[fr.id].state === 'cleared', 'a cleared gate with a full party waits');
G.party.length = 0;
// terminal failure → the fixed reaction
const rf = want((m) => m.avail === 'bound' && m.thread.kind === 'named-foe' && m.failOut === 'refuse'); talk(rf, 'gaccept');
const rq = G.quests.find((q) => q.gate === rf.id); X.storyTerminal(rq);
chk(X.gates()[rf.id].state === 'closed' && rq.story.floorXp > 0, 'a lost gate pays the floor, then the door closes as the record fixed it');
line = talk(rf, 'recruit'); chk(/door/.test(line) && !G.party.some((c) => c.comp === rf), 'and stays closed');
// free blades join as before
const fb = want((m) => m.avail === 'free'); talk(fb, 'recruit'); chk(G.party.some((c) => c.comp === fb), 'free blades join on invite');
console.log('TEST93', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
