// Dec 22 engineering batch: NaN guard, sandbox gate, lifesteal cap, save on defeat, quartermaster day seed, war state.
const { X, G, run, assert, els } = require('./harness.js');
X.boot();
X.startNewGame({ name: 'E', raceI: 0, clsI: 0, seed: 'eng-batch' }); run(0.5);
G.graceT = 9999; G.cutsOff = true;
const fin = Number.isFinite;
let ok = 0; const chk = (c, m) => { assert(c, m); ok++; };
// 1. NaN funnel: a NaN level in becomes a finite, logged enemy
const fam = G.chapterInfo.fams[0];
const e1 = X.makeEnemy(fam, NaN, {});
chk(fin(e1.level) && fin(e1.hp) && fin(e1.maxHp) && fin(e1.atk), 'NaN level repaired');
chk((X.ext().nanLog || []).some((r) => r.kind === 'level-in'), 'NaN logged with context');
// a broken family (no hp/dmg) is repaired too
const e2 = X.makeEnemy(Object.assign({}, fam, { hp: undefined, dmg: undefined }), 10, {});
chk(fin(e2.maxHp) && fin(e2.atk), 'family without stats repaired');
// a wave spec with a NaN level, through the real spawn path
const pack = Array.from(G.packs.values())[0]; G.P.pos.set(pack.x + 6, 0, pack.z);
X.startEncounter(pack); G.waves[G.waveI] = [{ fam, level: NaN, k: 1 }, { fam, level: 7, k: 2 }]; G.enemies.length = 0; X.spawnWave();
chk(G.enemies.length === 2 && G.enemies.every((e) => fin(e.level) && fin(e.hp)), 'wave with NaN spec spawns finite enemies');
// a live enemy whose hp goes NaN mid-fight is caught by the sweep
G.enemies[0].hp = NaN; G.enemies[0].maxHp = NaN; run(1.2);
chk(G.enemies.every((e) => e.dead || (fin(e.hp) && fin(e.maxHp))), 'live sweep repairs NaN hp');
// loot never goes NaN
const g0 = G.gold; const bad = { level: NaN, pos: G.enemies[1].pos, elite: true, boss: true };
X.dropLoot(bad); for (const d of G.drops || []) X.collectDrop(d, true);
chk(fin(G.gold) && G.gold >= g0 && fin(G.potions), 'loot from a NaN enemy stays finite');
let threw = false; try { X.genItem(new X.RNG(1), NaN, 'weapon', 0, G.P.ch.cls); } catch (er) { threw = true; } chk(!threw, 'genItem(NaN) does not throw');
for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(4); if (G.state !== 'explore') { X.leaveArena(); run(1); }
// 2. sandbox tools are not in the shipped menu, and their actions do nothing
X.openMenu('sys'); const html = JSON.stringify(els.mbody ? els.mbody.innerHTML || '' : '') + (els.mbody && els.mbody._html || '');
const lv0 = G.P.ch.level; X.menuClick({ target: { closest: () => ({ dataset: { act: 'lvl' } }) } }); X.closeMenu();
chk(G.P.ch.level === lv0, 'sandbox level-up inert');
chk(!/Sandbox/.test(html), 'no Sandbox buttons in the system menu');
// 3. A7 lifesteal: at most 6% of max HP per second, however much damage
X.startEncounter(Array.from(G.packs.values())[1] || pack); run(1.5);
const P = G.P; P.steal = 5; P.hp = P.maxHp * 0.3; const hp0 = P.hp, t0 = G.time;
const tgt = G.enemies.find((e) => !e.dead); tgt.maxHp = tgt.hp = 1e9;
for (let i = 0; i < 30; i++) X.hurt(tgt, 500, P);
run(1, () => { for (let i = 0; i < 3; i++) X.hurt(tgt, 500, P); });
const gained = P.hp - hp0, secs = G.time - t0;
console.log('leech gained', gained.toFixed(0), 'cap', (P.maxHp * 0.06 * (secs + 1)).toFixed(0), 'over', secs.toFixed(2), 's');
chk(gained <= P.maxHp * 0.06 * (secs + 1) + P.maxHp * 0.01 * (secs + 1) + 1, 'lifesteal capped at 6%/s (passive regeneration allowed for)');
P.steal = 0; for (const e of G.enemies) { e.hp = 0; X.kill(e, G.P); } run(4); if (G.state !== 'explore') { X.leaveArena(); run(1); }
// 4. A8: a defeat is saved immediately
G.gold = 1000; X.saveGame(); X.startEncounter(Array.from(G.packs.values())[2] || pack); run(0.3);
X.defeat(); const sv = JSON.parse(X.localStorage.getItem(X.SAVE_KEY));
chk(sv && sv.gold === 900, 'defeat saved (gold ' + (sv && sv.gold) + ')');
X.respawn(); run(0.5);
// 5. A9: the quartermaster's stock is fixed for the day; bought items stay bought; a new day restocks
const fid = X.FACTIONS[0].id; X.ext().day = 3; G.gold = 1e6;
X.openCourt(fid); X.courtClick('kshop'); const s1 = G.dialog.stock.map((s) => s.it.name).join('|');
X.courtClick('kbuy:0'); X.courtClick('kshop'); const s2 = G.dialog.stock.map((s) => s.it.name).join('|');
chk(s1 === s2, 'same stock on revisit the same day');
chk(G.dialog.stock[0].sold, 'bought item stays sold');
G.time += 5000; X.courtClick('kshop'); chk(G.dialog.stock.map((s) => s.it.name).join('|') === s1, 'game-time passing does not reroll');
X.ext().day = 4; X.courtClick('kshop'); chk(G.dialog.stock.map((s) => s.it.name).join('|') !== s1 && !G.dialog.stock[0].sold, 'next day restocks');
G.dialog = null; G.paused = false;
// 6. D-1: a won war moves the strategic map even with films off
const F2 = X.FACTIONS[1].id, e = X.fx2(); const before = JSON.stringify([e.fpow, e.fbattles || {}]);
X.startEncounter({ id: 'kw:test', enc: 'war', fid, fid2: F2, level: G.P.ch.level + 1, x: G.P.pos.x, z: G.P.pos.z, comp: [0], fam: G.chapterInfo.fams[0], nw: 1 });
run(0.3); for (const x of G.enemies) { x.hp = 0; X.kill(x, G.P); } let n = 0; run(40, () => { if (G.state === 'combat') { n++; for (const x of G.enemies) if (!x.dead) { x.hp = 0; X.kill(x, G.P); } } });
const after = JSON.stringify([e.fpow, e.fbattles || {}]);
console.log('war state', G.state, before, '->', after);
chk(before !== after, 'war victory writes faction state with films off');
console.log('TEST65', ok, 'checks', process.exitCode ? 'FAIL' : 'ALL OK');
