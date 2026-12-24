// Addendum 14 Part A: kingdom conquest — record, hostility at the gate, four phases, takeover, plunder, expulsion, muster, elimination
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Walker', raceI: 0, clsI: 0, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false; G.P.ch.level = 20; X.refreshPlayer(true);
const D = X.kgdm(); chk(Object.keys(D).length === 4 && Object.keys(D).every((s) => D[s].controller === s && D[s].defence >= 1), 'four kingdoms, each held by its founder, with a defence');
// hostility
X.ext().fac = null; for (const f of ['crown', 'thorn', 'iron', 'veil']) X.ext().frep[f] = 0; X.ext().bounty = {};
chk(!X.kHostile('crown'), 'unsworn and unhated: a customer anywhere');
X.ext().fac = 'veil'; chk(X.kHostile('crown') === 'oath' && !X.kHostile('thorn'), 'sworn to the Hand: the Crown (a rival) is hostile; the Circle (not a rival) is not');
// the gate scene
const cells = X.kingdomCells(), key = Object.keys(cells).find((k) => cells[k] === 'crown'), [cx, cz] = key.split(',').map(Number);
const lm = X.lmInfo(cx, cz); chk(lm.seat === 'crown' && lm.fid === 'crown', 'the seat\'s architecture and its holder are separate facts');
const mk = () => { const p = X.megaPack(X.lmInfo(cx, cz)); p.x = G.P.pos.x + 6; p.z = G.P.pos.z; return p; };
let pk = mk(); X.startEncounter(pk);
chk(G.dialog && G.dialog.kgate && /no third door/.test(els.dtx.textContent) && els.dopts.innerHTML.indexOf('kinv') >= 0 && els.dopts.innerHTML.indexOf('kback0') >= 0, 'hostile: met at the gate, stakes stated, two doors');
X.dialogClick({ target: { closest: () => ({ dataset: { d: 'kback0' } }) } }); chk(G.state === 'explore' && !G.dialog, 'turning back costs nothing');
// invade: four phases
pk = mk(); X.startEncounter(pk); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'kinv' } }) } }); run(1); if (G.cut) X.endCut(true); run(0.5);
chk(G.state === 'combat' && G.encPack.rooms === 4 && G.encPack.conquest === 'veil', 'come as an invader: a four-phase conquest under the Hand');
const seen = []; let guard = 0;
while (G.state !== 'explore' && guard++ < 400) {
  if (G.state === 'combat') { seen[G.dgRoom] = (seen[G.dgRoom] || []).concat(G.enemies.map((e) => e.name)); }
  run(0.5, () => { G.P.hp = G.P.maxHp; for (const e of G.enemies) if (!e.dead && !(e.arrive > 0)) X.kill(e, G.P); if (G.state === 'victory' && G.lootT === undefined) {} });
  if (G.state === 'victory') { if (G.midRoom) { X.nextDungeonRoom(); run(1.2); } else { X.endArena(); run(1.2); } }
}
chk(seen.length === 4, 'Gate, Streets, Keep, Throne (' + seen.length + ' phases seen)');
chk((seen[0] || []).includes('the Gate Captain'), 'the gate captain closes the first phase');
chk((seen[3] || []).some((n) => /Queen Aldis/.test(n)), 'the ruler is faced on the throne');
const R = X.kRec('crown');
chk(R.controller === 'veil' && R.governor && /Veiled Blade/.test(R.governor.title) && R.fate && ['fled', 'imprisoned', 'dead'].includes(R.fate.fate), 'the takeover: controller flips, a governor is installed, the ruler\'s fate is written (' + (R.fate && R.fate.fate) + ')');
const e = X.fx2(); chk(e.fpow.veil > 50 && e.fpow.crown < 50, 'the map moves: Hand up, Crown down');
chk(X.ext().bounty.crown > 0, 'the dispossessed post a bounty');
chk(X.kCtrl('crown') === 'veil' && X.lmInfo(cx, cz).fid === 'veil' && X.kView('crown').ruler.indexOf(R.governor.name) === 0, 'the city now reads its new holder (court, garrison, ruler)');
// the court is yours now
G.state = 'explore'; pk = mk(); X.startEncounter(pk); chk(G.dialog && G.dialog.court === 'veil' && G.dialog.seat === 'crown', 'Aurelgard opens its court to the Hand');
X.courtClick('kwar'); chk(!/\d{2}/.test(els.dtx.textContent.split('\n')[0]), 'the war table shows pins and ink, never numbers');
X.closeDialog && X.closeDialog();
// the retaking muster
G.chapter++; X.kChapterTurn(); chk(R.muster && R.muster.by === 'crown', 'the dispossessed muster, announced a season ahead');
G.chapter++; const before = R.controller; X.kChapterTurn(); chk(!R.muster || R.muster.marchCh > G.chapter - 1, 'the muster resolves at the next turn (' + before + ' → ' + R.controller + ')');
// defeat: expelled, fortified, closed season
X.ext().fac = 'crown'; for (const s of Object.keys(D)) { D[s].controller = s; D[s].governor = null; }
const ik = Object.keys(cells).find((k) => cells[k] === 'thorn'); const [ix, iz] = ik.split(',').map(Number);
const f0 = X.kRec('thorn').fortified; let ip = X.megaPack(X.lmInfo(ix, iz)); ip.x = G.P.pos.x + 6; ip.z = G.P.pos.z; G.state = 'explore'; X.startEncounter(ip); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'kinv' } }) } }); run(1); if (G.cut) X.endCut(true);
G.P.hp = 0; X.defeat(); run(4);
chk(X.kRec('thorn').fortified === f0 + 1 && X.kRec('thorn').season === G.chapter && X.ext().bounty.thorn > 0, 'thrown back: the kingdom fortifies, posts a bounty, and closes for the season');
G.state = 'explore'; G.P.hp = G.P.maxHp; ip = X.megaPack(X.lmInfo(ix, iz)); ip.x = G.P.pos.x + 6; ip.z = G.P.pos.z; X.startEncounter(ip);
chk(els.dopts.innerHTML.indexOf('kinv') < 0 && /mended/.test(els.dtx.textContent), 'no second attempt this season');
X.closeDialog && X.closeDialog();
// plunder: unsworn
X.ext().fac = null; X.ext().frep.iron = -40; const pr = X.kRec('iron'); const g0 = G.gold; X.kPlunder('iron', 'iron');
chk(G.gold > g0 && pr.controller === 'iron' && pr.defence >= 2, 'the unsworn get rich once; the seat is not theirs to hold');
// elimination
X.kRec('veil').controller = 'crown'; X.ext().dh = { veil: { ended: true, members: [] } };
chk(X.kElimCheck('veil') && X.ext().elim.veil, 'unseated and its dark line extinct: the Hand is finished');
G.canonWorld = true; chk(X.kCtrl('crown') === 'crown', 'canon worlds never change hands');
console.log('TEST102', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
