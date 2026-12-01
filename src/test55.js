const { X, G, run } = require('./harness.js');
X.boot(); let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
X.startNewGame({ name: 'Rook', raceI: 0, clsI: 0, seed: 'gods-test' }); run(1); G.cutsOff = true; if (G.cut) X.endCut(true);
const ch = G.P.ch; ch.level = 50; X.refreshPlayer(true);
// every god builds in both forms
for (let i = 0; i < X.GODS.length; i++) for (const f of [0, 1]) { const t0 = Date.now(); let o = null; try { o = X.buildGod(i, f); } catch (e) { console.log('build err', X.GODS[i].id, f, e.stack.split('\n').slice(0, 3).join(' | ')); } ok(o && o.grp.children.length > 0, 'god ' + X.GODS[i].id + ' f' + f); let tris = 0; if (o) o.grp.traverse((m) => { if (m.geometry && m.geometry.attributes && m.geometry.attributes.position) tris += m.geometry.attributes.position.count; }); console.log(X.GODS[i].id, f, 'verts', tris, (Date.now() - t0) + 'ms'); try { X.godHand(X.GODS[i]); } catch (e) { ok(false, 'hand ' + e); } }
// helped NPCs are remembered
G.ext.helped = { 'q1': { name: 'Brannoc Ashford', role: 'citizen', town: 'Stonestead', raceId: null } }; G.qn = { q1: 3, 'q2': 1 };
const ros = X.realmRoster(); console.log('roster', ros.map((r) => r.name + '/' + r.town).join(', ')); ok(ros.length >= 6 && ros[0].name === 'Brannoc Ashford', 'roster');
// sage visit at 3 and 28
G.chapter = 4; G.state = 'explore'; run(8); ok(G.cut || G.ext.sage && G.ext.sage[3], 'sage visit 3'); if (G.cut) X.endCut(true);
G.chapter = 29; run(8); if (G.cut) X.endCut(true); run(0.5); ok(G.ext.realm && G.ext.realm.open, 'portal open after 28');
// enter the realm
X.enterRealm(); run(1.5); if (G.cut) X.endCut(true); run(0.5);
const R = G.realm; ok(R && G.state === 'combat' && R.phase === 'haven', 'in haven ' + (R && R.phase) + ' ' + G.state);
console.log('allies', G.allies.length, 'npcs', G.allies.filter((a) => a.realmNpc).length);
ok(X.rlmWalk(G.P.pos.x, G.P.pos.z), 'player on walkable ground');
// cannot leave the Haven while the bridges are closed
const y0 = G.P.pos.y; for (let i = 0; i < 300; i++) { G.P.pos.z -= 0.5; X.clampEnt(G.P); } ok(X.rlmIslandAt(G.P.pos.x, G.P.pos.z) && X.rlmIslandAt(G.P.pos.x, G.P.pos.z).tier === 'H', 'held on haven');
run(3);
// begin and fight
X.rlmBeginFromHaven(); run(1); while (G.cut) { X.endCut(true); run(0.2); } run(1);
ok(R.phase === 'trial', 'trial ' + R.phase); ok(R.anchors.length === 3, 'anchors ' + R.anchors.length);
let marks = 0, hands = 0, foes = 0;
for (let k = 0; k < 200 && R.phase === 'trial'; k++) {
  run(0.5, () => { G.P.hp = G.P.maxHp; G.P.inv = 1; }); if (G.cut) X.endCut(true); if (R.retryN !== R._seenRetry) {}
  marks = Math.max(marks, R.marks.length); hands = Math.max(hands, R.hands.length); foes = Math.max(foes, G.enemies.length);
  if (k === 60) for (const a of R.anchors.slice()) X.hurt(a, 1e12, G.P);
}
console.log('marks', marks, 'hands', hands, 'foes', foes, 'hp', R.hp, 'openB', R.openB, 'phase', R.phase);
ok(marks > 3 && hands >= 1 && foes > 2, 'god attacks');
ok(R.openB, 'inner bridges opened');
// walk across an open bridge to the inner isle
X.godDmg(400); run(1); ok(R.openC, 'throne steps open');
// finish form 1 -> checkpoint
X.godDmg(1000); run(1); while (G.cut) { X.endCut(true); run(0.3); } run(1);
ok(R.f === 1 && G.ext.realm.cp.f === 1 && R.phase === 'trial', 'form 2 checkpoint ' + R.f + ' ' + R.phase);
// player death in the realm restarts the form, no game over
G.P.hp = 1; X.hurt(G.P, 1e9, null); run(2); ok(G.state === 'combat' && R.phase === 'trial' && !G.P.down, 'retry form ' + G.state + ' ' + R.phase);
// kill all seven
for (let g = 0; g < 7 && G.realm; g++) {
  const r = G.realm; if (r.phase === 'haven') { X.rlmBeginFromHaven(); run(1); while (G.cut) { X.endCut(true); run(0.2); } run(1); }
  for (let f = r.f; f < 2 && G.realm && G.realm.phase === 'trial'; f++) { X.godDmg(1001); run(1); while (G.cut) { X.endCut(true); run(0.3); } run(1.5); }
  run(1);
}
run(3); while (G.cut) { X.endCut(true); run(0.3); } run(2);
ok(G.ext.realm.won && !G.realm && G.state === 'explore', 'ending ' + G.ext.realm.won + ' ' + !!G.realm + ' ' + G.state);
ok(G.world.visible, 'world visible again');
X.renderMenu('sys');
console.log(fails ? 'fails ' + fails : 'ALL OK');
