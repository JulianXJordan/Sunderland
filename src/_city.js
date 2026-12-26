const { X, G, run, els } = require('/home/claude/sunderland/src/harness.js');
X.boot(); X.startNewGame({ name: 'Tess Arden', raceI: +(process.argv[3] || 0), clsI: 1, seed: process.argv[2] || 'seedA' }); run(0.5); G.canonWorld = false; G.cutsOff = true; G.gold = 20000; G.P.ch.level = 12; X.refreshPlayer(true);
const out = []; const L = (s) => out.push(s); const errs = []; console.error = (...a) => errs.push(a.join(' ').slice(0, 200));
const ds = () => ({ text: els.dtx.textContent, opts: [...els.dopts.innerHTML.matchAll(/data-d="([^"]+)"[^>]*>([^<]*)/g)].map((m) => [m[2], m[1]]) });
const click = (d) => { try { X.dialogClick({ target: { closest: () => ({ dataset: { d } }) } }); } catch (e) { L('    !! click ' + d + ' THREW ' + e.message + ' @ ' + (e.stack.split('\n')[1] || '').trim()); } run(0.05); return ds(); };
const talk = (n) => { try { X.closeDialog(); } catch (e) {} G.paused = false; G.state = 'explore'; G.P.pos.set(n.x + 1.2, G.P.pos.y, n.z + 1.2); try { X.openDialog(n); } catch (e) { L('  !! openDialog THREW ' + e.message); } run(0.05); return ds(); };
const cx = Math.floor(G.P.pos.x / X.CELL), cz = Math.floor(G.P.pos.z / X.CELL); let city = null, bd = 1e9;
for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const t = X.townInfo(cx + i, cz + j); if (t && t.city && Math.hypot(i, j) < bd) { bd = Math.hypot(i, j); city = t; } }
G.P.pos.set(city.x + 3, 0, city.z + 3); run(3);
const bb = [...X.TOWNS.values()].find((x) => x.t.key === city.key);
L('CITY ' + city.name + ' tier ' + X.townTier(city) + ' — ' + bb.npcs.length + ' NPCs: ' + [...new Set(bb.npcs.map((n) => n.data.role))].join(', '));
const DANGER = /^(leave|back|forget|forgetok|kgo|kinv|kplun|colo:|colom:|dhgo|fjoin|recruit)/;
for (const n of bb.npcs) {
  if (n.gone) continue; const s0 = talk(n); if (!G.dialog) { L('  !! ' + n.data.role + ' ' + n.data.name + ': no dialog'); continue; }
  const e0 = errs.length;
  L('== ' + n.data.role + ' ' + n.data.name + ' :: ' + s0.text.slice(0, 110).replace(/\n/g, ' ') + ' {' + s0.opts.map((o) => o[1]).join(',') + '}');
  for (const [lab, d] of s0.opts) {
    if (DANGER.test(d)) continue;
    talk(n); const s1 = click(d);
    const bad = !G.dialog && G.state === 'explore' ? ' (dialog closed)' : '';
    L('   > ' + lab.slice(0, 50) + ' [' + d + ']' + bad + ': ' + s1.text.slice(0, 90).replace(/\n/g, ' ') + ' {' + s1.opts.map((o) => o[1]).join(',') + '}');
    const sub = s1.opts.find((o) => !DANGER.test(o[1]) && o[1] !== d && G.dialog);
    if (sub) { const s2 = click(sub[1]); L('      >> ' + sub[0].slice(0, 50) + ' [' + sub[1] + ']: ' + s2.text.slice(0, 90).replace(/\n/g, ' ') + ' {' + s2.opts.map((o) => o[1]).join(',') + '}'); }
    if (G.state !== 'explore') { L('      (state ' + G.state + ' after this — cleaning up)'); for (const e of G.enemies || []) X.kill(e, G.P); run(2); try { X.endArena(); } catch (er) {} run(1); G.state = 'explore'; }
  }
  if (errs.length > e0) L('   console.error: ' + [...new Set(errs.slice(e0))].join(' || '));
}
console.log(out.join('\n'));
