// Playtest fixes (Dec 25): companion records without defaults, English plurals, one body per NPC id, story climaxes always marked, the board's greeting
const { X, G, run, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); }; const { assert } = require('./harness.js');
X.startNewGame({ name: 'Tess Arden', raceI: 0, clsI: 1, seed: 'seedA' }); run(0.3); G.canonWorld = false;
// 1. a companion record written without defaults (pre-fix recruits) no longer breaks the hero's stats
X.ext().cmp = X.ext().cmp || {}; X.ext().cmp['legacy:1'] = { muster: {}, arc: 'kept', beat0: true };
let threw = null; try { X.deriveStats(G.P.ch); } catch (e) { threw = e.message; } chk(!threw, 'a bare companion record does not throw in deriveStats (' + threw + ')');
const ch = { name: 'Legacy', comp: { id: 'legacy:1' } }; const d = X.cdata(ch); chk(Array.isArray(d.done) && d.bond === 0 && d.gear, 'cdata heals the record with its defaults');
// recruiting through the Muster path writes a full record
const t = X.nearestTown(G.P.pos.x, G.P.pos.z), bb = [...X.TOWNS.values()].find((x) => x.t.key === t.key), cn = bb.npcs.find((n) => n.data.role === 'companion');
if (cn) { G.P.pos.set(cn.x + 1, 0, cn.z + 1); X.openDialog(cn); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'recruit' } }) } }); const c = G.party.find((p) => p.name === cn.data.name); if (c) { const r = X.ext().cmp[c.comp.id]; chk(!r || (Array.isArray(r.done) && r.bond !== undefined), 'a fresh recruit\'s record, if written, carries its defaults'); } }
try { X.closeDialog(); } catch (e) {} G.paused = false; G.state = 'explore';
// 2. plurals
chk(X.engPlural('Phantasm of the Gloom') === 'Phantasms of the Gloom' && X.engPlural('Velvet Dark Mass') === 'Velvet Dark Masses' && X.engPlural('Rift Wolf') === 'Rift Wolves' && X.engPlural('Ash Fly') === 'Ash Flies', 'English plurals for generated names');
chk(G.chapterInfo.fams.every((f) => !/sss$|ys$/.test(f.plural) && !/ of [^ ]+s$/.test(f.plural) || /s of /.test(f.plural)), 'this chapter\'s families read naturally: ' + G.chapterInfo.fams.map((f) => f.plural).join(', '));
// 3. one body per NPC id (the city scholar)
const cx = Math.floor(G.P.pos.x / X.CELL), cz = Math.floor(G.P.pos.z / X.CELL); let city = null, bd = 1e9;
for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const tt = X.townInfo(cx + i, cz + j); if (tt && tt.city && Math.hypot(i, j) < bd) { bd = Math.hypot(i, j); city = tt; } }
G.P.pos.set(city.x + 3, 0, city.z + 3); run(3);
const cb = [...X.TOWNS.values()].find((x) => x.t.key === city.key), ids = cb.npcs.map((n) => n.data.id);
chk(ids.length === new Set(ids).size, 'no NPC appears twice in a city (' + ids.length + ' NPCs; dups ' + ids.filter((x, i) => ids.indexOf(x) !== i).join(',') + ')');
// 4. the board does not compliment your armour
const board = cb.npcs.find((n) => n.data.role === 'board'); let compl = false;
for (let k = 0; k < 8; k++) { G.qn[board.data.id] = k; G.P.pos.set(board.x + 1, 0, board.z + 1); X.openDialog(board); if (/city gate|house you are wearing|feel safer|soldier|blade in here/i.test(els.dtx.textContent)) compl = true; X.closeDialog(); }
G.qn[board.data.id] = 0; chk(!compl, 'the notice board never greets you like a person');
// 5. a story climax on a fetch quest is marked, not pointed home
const q = { id: 'tq', type: 'fetch', got: true, ready: false, loc: { x: 1, z: 1 }, tx: 50, tz: 60, story: { camp: 'qs:tq:3:0', beat: 3, cl: { label: 'The Real Owner\'s Men' } } };
G.camps.set('qs:tq:3:0', { id: 'qs:tq:3:0', x: 50, z: 60 }); const tg = X.questTarget(q); chk(tg && tg.x === 50 && tg.z === 60, 'a fetch quest\'s climax camp leads the marker');
chk(/real owner/i.test(X.progressText(q)), 'and the quest says what waits there: ' + X.progressText(q)); G.camps.delete('qs:tq:3:0');

// 6. one of each quest per town: ask everyone in the city, take everything, then check the town's open quests and offers
{ G.quests.length = 0; const kinds = [], titles = [];
  for (const n of cb.npcs) { if (n.gone || n.data.fid || ['guild', 'companion'].includes(n.data.role)) continue; G.P.pos.set(n.x + 1, 0, n.z + 1); X.openDialog(n);
    if (/data-d="qoffer"/.test(els.dopts.innerHTML)) { X.dialogClick({ target: { closest: () => ({ dataset: { d: 'qoffer' } }) } }); if (/data-d="qaccept"/.test(els.dopts.innerHTML)) X.dialogClick({ target: { closest: () => ({ dataset: { d: 'qaccept' } }) } }); }
    try { X.closeDialog(); } catch (e) {} }
  for (const q of G.quests) if (!q.fid && q.role !== 'guild' && q.role !== 'companion') { kinds.push(q.type === 'slay' ? 'slay:' + q.famIdx : q.type); titles.push(q.title); }
  const dup = kinds.filter((k, i) => kinds.indexOf(k) !== i);
  chk(kinds.length >= 6 && !dup.length, 'a city hands out ' + kinds.length + ' quests and none repeats: ' + titles.join(' · ') + (dup.length ? ' — DUPES ' + dup.join(',') : ''));
  if (process.env.SHOWQ) console.log(titles.join(' · '));
  const hold = titles.filter((t) => /Farmstead/.test(t)).length; chk(hold <= 1, 'at most one Hold the Farmstead (' + hold + ')');
}
console.log('TEST111', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
