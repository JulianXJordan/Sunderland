// harness playthrough: a new world's first town — every quest taken, every companion asked, each quest walked to its end
const { X, G, run, els } = require('/home/claude/sunderland/src/harness.js');
const seed = process.argv[2] || 'seedA', out = [];
const L = (s) => { out.push(s); };
X.boot(); X.startNewGame({ name: 'Tess Arden', raceI: +(process.argv[3] || 0), clsI: +(process.argv[4] || 0), seed }); run(0.5);
G.canonWorld = false; G.cutsOff = true; G.noInsights = false; G.noEvents = false;
const errs = []; const ce = console.error; console.error = (...a) => { errs.push(a.join(' ').slice(0, 200)); };
process.on('uncaughtException', (e) => { L('UNCAUGHT ' + e.stack.split('\n').slice(0, 3).join(' | ')); });
const ds = () => ({ text: els.dtx.textContent, opts: [...els.dopts.innerHTML.matchAll(/data-d="([^"]+)"[^>]*>([^<]*)/g)].map((m) => [m[2], m[1]]) });
const click = (d) => { try { X.dialogClick({ target: { closest: () => ({ dataset: { d } }) } }); } catch (e) { L('  !! click ' + d + ' threw ' + e.message); } run(0.1); return ds(); };
const t = X.nearestTown(G.P.pos.x, G.P.pos.z), bb = [...X.TOWNS.values()].find((x) => x.t.key === t.key);
L('HERO ' + G.P.ch.name + ' ' + G.P.ch.race.n + ' ' + G.P.ch.cls.n + ' | town ' + t.name + ' (' + bb.npcs.length + ' NPCs)');
const talk = (n) => { try { X.closeDialog(); } catch (e) {} G.paused = false; G.P.pos.set(n.x + 1.2, G.P.pos.y, n.z + 1.2); try { X.openDialog(n); } catch (e) { L('  !! openDialog threw ' + e.message); } run(0.05); return ds(); };
for (const n of bb.npcs.slice()) {
  if (n.gone) continue; let s = talk(n);
  if (s.opts.some((o) => o[1] === 'qoffer')) { s = click('qoffer'); const a = s.opts.find((o) => o[1] === 'qaccept'); if (a) { click('qaccept'); L('took: ' + a[0].replace('Accept: ', '') + ' (from ' + n.data.role + ')'); } }
  if (n.data.role === 'companion') { s = talk(n); if (s.opts.some((o) => o[1] === 'recruit')) { s = click('recruit'); L('ask ' + n.data.name + ' to join → ' + (G.party.some((c) => c.name === n.data.name) ? 'JOINED' : s.text.slice(0, 120))); if (s.opts.some((o) => o[1] === 'gaccept')) { click('gaccept'); L('   took their personal quest'); } } }
}
try { X.closeDialog(); } catch (e) {}
const fight = () => {
  let t0 = 0, rescue = 0;
  while ((G.state === 'combat' || G.state === 'transition') && t0 < 120) {
    run(0.5, () => {
      const P = G.P; if (P.hp < P.maxHp * 0.15) { P.hp = P.maxHp; rescue++; }
      const e = G.enemies.filter((x) => !x.dead && !(x.arrive > 0)).sort((a, b) => Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) - Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z))[0];
      if (!e) { G.keys.KeyW = false; G.mouse.l = false; return; }
      P.yaw = Math.atan2(-(e.pos.x - P.pos.x), -(e.pos.z - P.pos.z)); P.pitch = 0; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
      G.keys.KeyW = d > 2.4; G.mouse.l = d < 3.6; for (let i = 0; i < P.kit.length; i++) try { X.useSkill(i); } catch (er) {}
    }); t0 += 0.5;
  }
  G.keys.KeyW = false; G.mouse.l = false;
  let res = G.state;
  if (G.state === 'combat') { res = 'TIMEOUT (120 s)'; for (const e of G.enemies) X.kill(e, G.P); run(1); }
  if (G.state === 'victory') { run(2); try { X.endArena(); } catch (e) {} run(1.5); }
  if (G.state === 'dead' || G.state === 'defeat') { run(2); if (G.state === 'dead') { X.respawn(); run(3); } }
  return { res, secs: t0, rescue };
};
const dialogAtSite = () => { const s = ds(); if (!G.dialog) return; L('   dialog: ' + s.text.slice(0, 150).replace(/\n/g, ' ') + ' {' + s.opts.map((o) => o[1]).join(',') + '}'); const go = s.opts.find((o) => o[1] === 'declinesk') || s.opts.find((o) => !/^(leave|back|forget)/.test(o[1])) || s.opts.find((o) => o[1] === 'leave'); if (go) click(go[1]); if (G.dialog) { try { X.closeDialog(); } catch (e) {} } };
const seen = {};
for (let round = 0; round < 60; round++) {
  if (G.state === 'dead') { L('(hero fell — respawning)'); X.respawn(); run(3); }
  if (G.dialog) dialogAtSite();
  const q = G.quests.find((x) => x.ready) || G.quests[0]; if (!q) break;
  const key = q.id + '|' + X.progressText(q); seen[key] = (seen[key] || 0) + 1;
  if (seen[key] > 3) { L('STUCK: ' + q.title + ' (' + q.type + (q.story ? ', story beat ' + q.story.beat : '') + ') at "' + X.progressText(q) + '" — target ' + JSON.stringify(X.questTarget(q))); G.quests.splice(G.quests.indexOf(q), 1); continue; }
  if (q.ready) {
    const n = X.findNpcById(q.giverId); if (!n) { L('TURN-IN ' + q.title + ': giver ' + q.giver + ' not found (in ' + q.at + ')'); G.quests.splice(G.quests.indexOf(q), 1); continue; }
    const g0 = G.gold, lv0 = G.P.ch.level; const s = talk(n); if (!s.opts.some((o) => o[1] === 'qturn')) { L('TURN-IN ' + q.title + ': no Report option! opts ' + s.opts.map((o) => o[1]).join(',')); G.quests.splice(G.quests.indexOf(q), 1); continue; }
    const r = click('qturn'); L('DONE  ' + q.title + ' → +' + (G.gold - g0) + 'g' + (G.P.ch.level > lv0 ? ', level ' + G.P.ch.level : '') + ' | ' + r.text.slice(0, 110).replace(/\n/g, ' '));
    try { X.closeDialog(); } catch (e) {} continue;
  }
  const tg = X.questTarget(q);
  if (!tg) { // slay anywhere / trophy: hunt the nearest packs
    const pk = [...G.packs.values()].filter((x) => !x.boss && !x.mega && !x.dg && (!q.famIdx || true)).sort((a, b) => Math.hypot(a.x - G.P.pos.x, a.z - G.P.pos.z) - Math.hypot(b.x - G.P.pos.x, b.z - G.P.pos.z))[0];
    if (!pk) { L('no pack to hunt for ' + q.title); break; }
    G.P.pos.set(pk.x + 5, G.P.pos.y, pk.z); G.graceT = 0; X.startEncounter(pk); run(0.5); const f = fight(); L('hunt for ' + q.title + ' (' + X.progressText(q) + '): ' + f.res + ' in ' + f.secs + 's' + (f.rescue ? ', HP top-ups ' + f.rescue : ''));
    continue;
  }
  if (q.type === 'deliver' && !q.ready) { // walk into the destination town and hand it over
    G.P.pos.set(tg.x + 1.5, G.P.pos.y, tg.z + 1.5); run(2);
    const tb = [...X.TOWNS.values()].find((x) => x.t.key === q.toTkey) || [...X.TOWNS.values()].sort((a, b) => Math.hypot(a.t.x - tg.x, a.t.z - tg.z) - Math.hypot(b.t.x - tg.x, b.t.z - tg.z))[0];
    let done = false; for (const n of (tb ? tb.npcs : [])) { if (n.gone) continue; const s = talk(n); const o = s.opts.find((x) => /deliver|hand|give/i.test(x[0] + x[1])); if (o) { const r = click(o[1]); L('deliver to ' + n.data.name + ' (' + n.data.role + '): ' + r.text.slice(0, 120).replace(/\n/g, ' ')); done = true; break; } }
    if (!done) L('deliver: nobody in ' + (tb ? tb.t.name : '?') + ' offers a hand-over option');
    try { X.closeDialog(); } catch (e) {} continue;
  }
  G.P.pos.set(tg.x + 1.5, G.P.pos.y, tg.z + 1.5); G.graceT = 0;
  for (let w = 0; w < 12; w++) { run(0.5); if (G.dialog) { dialogAtSite(); break; } if (G.state === 'dead') { L('fight at ' + q.title + ': hero fell before the loop saw it'); break; } if (G.state === 'combat' || G.state === 'transition') { const f = fight(); L('fight at ' + q.title + ': ' + f.res + ' in ' + f.secs + 's' + (f.rescue ? ', HP top-ups ' + f.rescue : '')); break; } if (G.state === 'explore') { const l = X.lmNear(G.P); if (l) X.touchAttackDown(); else G.P.pos.x += 0.3; } }
  L('step ' + q.title + ' → ' + (G.quests.includes(q) ? X.progressText(q) + (q.ready ? ' [READY]' : '') : 'gone'));
}
L('END lvl ' + G.P.ch.level + ' gold ' + G.gold + ' party [' + G.party.map((c) => c.name).join(', ') + '] open quests: ' + G.quests.map((q) => q.title + ' (' + X.progressText(q) + ')').join('; '));
if (errs.length) L('console.error: ' + [...new Set(errs)].slice(0, 6).join(' || '));
console.log(out.join('\n'));
