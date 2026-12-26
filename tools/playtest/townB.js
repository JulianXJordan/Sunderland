const drv = require('/tmp/pt/drv.js'); const fs = require('fs');
const log = []; const L = (s) => log.push(s);
(async () => {
  const o = await drv(); const { p, b } = o;
  await p.evaluate(() => { G.gold += 5000; });
  L('HERO ' + JSON.stringify(await o.hero()));
  // pick the start town, then the nearest City
  const towns = await p.evaluate(() => { const t0 = nearestTown(G.P.pos.x, G.P.pos.z); const cx = Math.floor(G.P.pos.x / CELL), cz = Math.floor(G.P.pos.z / CELL); let city = null, bd = 1e9; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const t = townInfo(cx + i, cz + j); if (t && t.city) { const d = Math.hypot(i, j); if (d < bd) { bd = d; city = t; } } } return [t0 && { key: t0.key, name: t0.name, x: t0.x, z: t0.z }, city && { key: city.key, name: city.name, x: city.x, z: city.z }]; });
  for (const T of towns) {
    if (!T) continue;
    await p.evaluate((T) => { G.P.pos.set(T.x + 4, G.P.pos.y, T.z + 4); }, T); await p.waitForTimeout(2500);
    const tier = await p.evaluate((k) => townTier(townByKey(k)), T.key);
    const npcs = await o.townNpcs(T.key);
    L('\n######## TOWN ' + T.name + ' (tier ' + tier + ') — ' + npcs.length + ' NPCs: ' + npcs.map((n) => n.role).join(', '));
    await o.shot('town_' + T.name.replace(/\W/g, ''));
    for (const n of npcs) {
      const s0 = await o.talkTo(T.key, n.i); let e = o.newErrs();
      if (!s0.open) { L('  !! ' + n.role + ' ' + n.name + ': dialog did not open'); continue; }
      L('\n== ' + n.role.toUpperCase() + ' ' + n.name + ' (' + n.race + ') :: ' + (s0.text || '').slice(0, 200).replace(/\n/g, ' ') + (e.length ? '  ERR: ' + e.join(' || ') : ''));
      L('   opts: ' + s0.opts.map((x) => x[0] + '[' + x[1] + ']').join(' | '));
      for (const [lab, d] of s0.opts) {
        if (/^(leave|back)$/.test(d)) continue;
        if (/^(recruit|fjoin)$/.test(d) && T !== towns[towns.length - 1]) { } // still try
        await o.talkTo(T.key, n.i); const s1 = await o.click(d); e = o.newErrs();
        L('   > ' + lab + ' [' + d + ']: ' + (s1.open ? (s1.text || '').slice(0, 160).replace(/\n/g, ' ') + ' {' + s1.opts.map((x) => x[1]).join(',') + '}' : 'closed, state ' + s1.state) + (e.length ? '  ERR: ' + e.join(' || ') : ''));
        if (s1.open) { const sub = s1.opts.find((x) => !/^(leave|back)$/.test(x[1]) && x[1] !== d); if (sub) { const s2 = await o.click(sub[1]); e = o.newErrs(); L('      >> ' + sub[0] + ' [' + sub[1] + ']: ' + (s2.open ? (s2.text || '').slice(0, 140).replace(/\n/g, ' ') + ' {' + s2.opts.map((x) => x[1]).join(',') + '}' : 'closed, state ' + s2.state) + (e.length ? '  ERR: ' + e.join(' || ') : '')); } }
        await o.settle();
      }
      await o.close(); await o.settle();
    }
  }
  L('\nAFTER ' + JSON.stringify(await o.hero()));
  fs.writeFileSync('/tmp/pt/townB_log.txt', log.join('\n')); await b.close();
})().catch((e) => { fs.writeFileSync('/tmp/pt/townB_log.txt', log.join('\n') + '\nSCRIPT ERROR ' + e.stack); process.exit(1); });
