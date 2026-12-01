const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const click = (a) => X.dialogClick({ target: { closest: () => ({ dataset: { d: a } }) } });
X.startNewGame({ name: 'R', raceI: 0, clsI: 0, seed: 'ranks' }); run(1);
const P = G.P, ch = P.ch;
ok(P.kit[0].lv === 1, 'first skill learned at 1');
// damage of skill 1 at level 1 vs level 25 should not grow from levelling alone
const fam = G.chapterInfo.fams[0];
function skillDmg(lv) {
  ch.level = lv; ch.weapon = null; X.refreshPlayer(false);
  const e = X.makeEnemy(fam, 1, {}); e.maxHp = e.hp = 1e9; e.def = 0;
  let tot = 0; for (let i = 0; i < 200; i++) { const h0 = e.hp; X.dealHit(P, e, 1, P.kit[0], 0, 0); tot += h0 - e.hp; }
  const plain = (() => { let t = 0; for (let i = 0; i < 200; i++) { const h0 = e.hp; X.dealHit(P, e, 1, null, 0, 0); t += h0 - e.hp; } return t; })();
  return [tot / 200, plain / 200];
}
const [s1, p1] = skillDmg(1), [s25, p25] = skillDmg(25);
console.log('skill dmg lv1', s1.toFixed(1), 'lv25', s25.toFixed(1), '| basic attack lv1', p1.toFixed(1), 'lv25', p25.toFixed(1));
ok(p25 > p1 * 3, 'basic attacks grow with level');
ok(s25 < s1 * 1.5, 'old skill does not keep up ' + (s25 / s1).toFixed(2));
ok(X.skScale(P.kit[0], 25) < 0.5, 'scale shown ' + X.skScale(P.kit[0], 25).toFixed(2));
ok(P.kit[4] && P.kit[4].lv === 20, 'slot 5 learned at 20');
ok(/Learned at Lv 1/.test(X.skillDesc(P.kit[0])), 'desc');
// insights every three levels from 6
ch.level = 5; ch.xp = 0; X.refreshPlayer(true); X.ext().ins = 0;
X.addXp(1e6); ok(X.ext().ins >= 8, 'insights queued ' + X.ext().ins + ' at Lv ' + ch.level);
G.noInsights = false; G.state = "explore"; G.dialog = null; G.paused = false; run(0.3);
ok(G.dialog && G.dialog.special && G.dialog.special.lv === ch.level, 'insight offered at current level');
click('forget:0'); click('forgetok:0'); ok(P.kit[0].lv === ch.level && X.skScale(P.kit[0], ch.level) === 1, 'new skill full strength in slot 1');
const new0 = P.kit[0];
// the new one is much stronger than the level-1 skill it replaced
ok(X.skScale(new0, ch.level) > 2 * X.skScale({ lv: 1 }, ch.level), 'replacement is the stronger choice');
// save and reload keep ranks
X.saveGame(); X.loadGame(); run(0.5);
ok(G.P.kit[0].lv === new0.lv && G.P.kit[1].lv === 5, 'ranks survive a reload');
// companions are untouched
const a = X.makeAlly(Object.assign({}, ch, { comp: null })); ok(!a.kit[0].lv, 'companions keep scaling');
console.log(fails ? 'FAILS ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
