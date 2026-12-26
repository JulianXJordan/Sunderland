const { X, G, run, els } = require('/home/claude/sunderland/src/harness.js');
X.boot(); X.startNewGame({ name: 'Tess Arden', raceI: 0, clsI: 1, seed: 'seedA' }); run(0.5); G.canonWorld = false; G.cutsOff = true; G.gold = 5000;
const out = []; const L = (s) => out.push(s); const errs = []; console.error = (...a) => errs.push(a.join(' ').slice(0, 200));
const ds = () => ({ text: els.dtx.textContent, opts: [...els.dopts.innerHTML.matchAll(/data-(?:d|c)="([^"]+)"[^>]*>([^<]*)/g)].map((m) => [m[2], m[1]]) });
const t = X.nearestTown(G.P.pos.x, G.P.pos.z), bb = [...X.TOWNS.values()].find((x) => x.t.key === t.key);
for (const n of bb.npcs.filter((n) => n.data.role === 'companion')) { G.P.pos.set(n.x + 1, 0, n.z + 1); X.openDialog(n); X.dialogClick({ target: { closest: () => ({ dataset: { d: 'recruit' } }) } }); try { X.closeDialog(); } catch (e) {} }
L('party: ' + G.party.map((c) => c.name + ' (' + c.comp.persona + ')').join(', '));
G.P.pos.set(t.x + 120, 0, t.z + 120); run(1); X.enterCamp(); run(2); L('camp state ' + G.state);
const cc = (a) => { try { X.campfireClick(a); } catch (e) { L('  !! campfireClick(' + a + ') THREW ' + e.message + ' @ ' + (e.stack.split('\n')[1] || '').trim()); } run(0.1); return ds(); };
let s = ds(); L('fire menu: ' + s.text.slice(0, 120).replace(/\n/g, ' ') + ' {' + s.opts.map((o) => o[1]).join(',') + '}');
for (const [lab, a] of s.opts.slice()) {
  if (/^(leave|camp:leave|break)/.test(a)) continue;
  X.fireMenu && X.fireMenu(); const r = cc(a); L(' > ' + lab.slice(0, 40) + ' [' + a + ']: ' + r.text.slice(0, 110).replace(/\n/g, ' ') + ' {' + r.opts.map((o) => o[1]).join(',') + '}');
  for (const [l2, a2] of r.opts.slice(0, 8)) { if (/^(leave|back|cback|fback|camp)/.test(a2) || a2 === a) continue; X.fireMenu && X.fireMenu(); cc(a); const r2 = cc(a2); L('    >> ' + l2.slice(0, 40) + ' [' + a2 + ']: ' + r2.text.slice(0, 100).replace(/\n/g, ' ') + ' {' + r2.opts.map((o) => o[1]).join(',') + '}'); }
}
if (errs.length) L('console.error: ' + [...new Set(errs)].join(' || '));
console.log(out.join('\n'));
