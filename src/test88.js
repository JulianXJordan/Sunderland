// Addendum 9 step 1: faction colours, a board in every square, state-keyed barks
const { X, G, run, assert } = require('./harness.js');
X.boot();
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; if (!c) console.log('  failed:', m); };
X.startNewGame({ name: 'Z', raceI: 5, clsI: 9, seed: 'seedA' }); run(0.3); G.graceT = 9999; G.cutsOff = true;
G.canonWorld = false;
const t = X.townByKey(Array.from(X.TOWNS.keys())[0]); chk(!!t, 'a town');
const bd = X.buildTown(t);
chk(bd.ctrl && bd.group.children.some((c) => c.userData && c.userData.factionColours === bd.ctrl), 'banners in the controlling faction\'s colours (' + bd.ctrl + ')');
chk(bd.npcs.some((n) => n.data.role === 'board'), 'the square carries a notice board');
const bdN = bd.npcs.find((n) => n.data.role === 'board'); X.openDialog(bdN); chk(G.dialog === bdN, 'the board opens like any quest giver'); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'leave' } }) } });
// barks
const cit = bd.npcs.find((n) => n.data.role === 'citizen' || n.data.role === 'innkeeper');
chk(X.townBark(cit) === null || typeof X.townBark(cit) === 'string', 'an ordinary visit may say nothing new');
X.townMemo(t.key).raidWon = true; let got = 0; for (let i = 0; i < 30; i++) { G.time = i * 91; const b = X.townBark(cit); if (b && /stood together/.test(b)) got++; }
chk(got > 5, 'a town that won a raid remembers it in the street (' + got + '/30)');
X.townMemo(t.key).raidWon = false; X.townMemo(t.key).last = { title: 'The Missing Horn', ok: true };
let gq = 0; for (let i = 0; i < 30; i++) { G.time = i * 91; const b = X.townBark(cit); if (b && /missing horn/.test(b)) gq++; } chk(gq > 5, 'and the last quest done there (' + gq + '/30)');
const fx = X.ext(); fx.fpow = fx.fpow || {}; const two = X.townFactions(t.key, 2); if (two[0] !== two[1]) { fx.fpow[two[0]] = 1; fx.fpow[two[1]] = 99; const bF = X.buildTown(t); chk(bF.ctrl === two[1], 'when control flips, the colours change on the next build'); }
G.canonWorld = true; const bd2 = X.buildTown(t); chk(!bd2.ctrl, 'canon worlds: no new street dressing');
console.log('TEST88', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
