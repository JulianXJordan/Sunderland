const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'T', raceI: 0, clsI: 0, seed: 'colo2' }); run(2);
G.P.ch.level = 20; X.refreshPlayer(true);
let masters = 0;
for (const [k, b] of X.TOWNS) for (const n of b.npcs) if (n.data.role === 'arenamaster') { masters++; X.openDialog(n); }
ok(masters > 0, 'arena masters ' + masters); X.closeDialog();
const w = X.buildSpecialWaves({ id: 'u1', enc: 'colo', colo: 2, level: 24 });
ok(w.length === 20, 'twenty rounds'); ok(w[19].some((s) => s.boss), 'champion in last round');
X.coloRec().won = [true, true, false]; G.gold = 9999; G.state = 'explore';
X.coloStart(2); run(1.2);
for (let k = 0; k < 400 && G.state === 'combat'; k++) { run(0.6, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; }); if (G.waveI < 20 || k % 8 === 7) { for (const e of G.enemies) if (!e.dead) X.hurt(e, 1e12, G.P); } }
ok(G.state === 'victory', 'ultimate won ' + G.state + ' wave ' + G.waveI);
run(8); ok(G.state === 'explore' || G.dialog, 'back out');
console.log('fails', fails); process.exit(fails ? 1 : 0);
