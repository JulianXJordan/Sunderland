const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await o.ff(6); for (let i = 0; i < 30 && !(await p.evaluate(() => [...G.packs.values()].some((q) => !q.boss))); i++) await o.ff(3);
  const r = await p.evaluate(async (N) => {
    G.canonWorld = false; G.graceT = 9999; G.cutsOff = true; G.gfx = 1;
    const pk = Array.from(G.packs.values()).find((q) => !q.boss); G.P.pos.set(pk.x + 6, 0, pk.z); startEncounter(pk);
    await new Promise((res) => setTimeout(res, 1500));
    for (const e of G.enemies) { G.combatGroup.remove(e.mesh); G.combatGroup.remove(e.bar); } G.enemies.length = 0; G.pulses = []; G.waves = [[], []]; G.waveI = 1;
    G.P.maxHp = G.P.hp = 1e9; G.P.inv = 1e9;
    const fams = G.chapterInfo.fams, R = G.renderer; R.info.autoReset = false;
    // a faction-army-like mix: half soldiers, half monsters, spread across the army arena's depth
    for (let i = 0; i < N; i++) { const e = i % 2 ? makeEnemy(fams[i % 3], 5, { k: 900 + i }) : makeFoeHero(soldierChar('iron', i, 5, 'bench'), 5, { k: 900 + i }); const row = Math.floor(i / 8), c = i % 8; e.pos.set((c - 3.5) * 3.4, 0, -(8 + row * 4.2)); G.enemies.push(e); G.combatGroup.add(e.mesh); G.combatGroup.add(e.bar); e.hp = e.maxHp = 1e9; e.inert = true; }
    G.encPack = Object.assign(G.encPack || {}, { enc: 'army' });
    for (let k = 0; k < 120; k++) updateCombat(1 / 30);
    let calls = 0, tris = 0; for (let k = 0; k < 3; k++) { R.info.reset(); renderMain(); calls = R.info.render.calls; tris = R.info.render.triangles; }
    let vis = 0, mv = 0, far = 0, nb = 0; for (const e of G.enemies) { if (e._crM) far++; if (e._crB) { nb += e._crB.merged.length; for (const s of e._crB.src) if (s.visible && e._crM) vis++; for (const q of e._crB.merged) if (q.visible) mv++; } }
    const e0 = G.enemies[5]; const dd = e0 && Math.hypot(e0.pos.x - G.camera.position.x, e0.pos.z - G.camera.position.z);
    return { dbg: { far, vis, mv, nb, st: G.state, ne: G.enemies.length, dd, cam: [G.camera.position.x, G.camera.position.z], keys: e0 && Object.keys(e0).filter((k) => /^_cr/.test(k)), det: e0 && e0._crDet && e0._crDet.length, big: bigFight() }, N, calls, tris, crowd: typeof CROWD !== 'undefined' ? CROWD.st : null };
  }, +(process.env.N || 30));
  console.log(process.env.PAGE, JSON.stringify(r)); console.log(o.newErrs().filter((e) => !/NaN/.test(e)).slice(0, 4).join('\n'));
  await o.b.close();
})().catch((e) => { console.log('ERR', e.message.slice(0, 300)); process.exit(1); });
