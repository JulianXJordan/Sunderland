// the fall on a human-bodied enemy: a hostile hero (makeFoeHero) dies and must play a death clip, lying down before the corpse fades
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await p.evaluate(() => { setRealChars(true); G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; G.graceT = 999; });
  for (let i = 0; i < 30 && !(await p.evaluate(() => [...G.packs.values()].some((q) => !q.boss))); i++) await o.ff(3);
  await p.evaluate(() => { const pk = [...G.packs.values()].filter((q) => !q.boss).sort((a, b) => Math.hypot(a.x - G.P.pos.x, a.z - G.P.pos.z) - Math.hypot(b.x - G.P.pos.x, b.z - G.P.pos.z))[0]; G.P.pos.set(pk.x + 6, 0, pk.z); startEncounter(pk); });
  for (let i = 0; i < 20 && (await p.evaluate(() => G.state)) !== 'combat'; i++) await p.waitForTimeout(500);
  await p.evaluate(() => {
    const d = genCompanion(WORLD_SEED, 'foe1', G.chapterInfo), ch = { name: 'Foe', race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: 3, fid: Object.keys(FAC)[0], dark: false };
    ch.kit = genKit(d.seed, ch.race, ch.cls);
    const e = makeFoeHero(ch, 3, {}); const q = G.enemies[0]; e.pos.set(G.P.pos.x + 5, q ? q.pos.y : G.P.pos.y, G.P.pos.z + 2); e.mesh.position.copy(e.pos);
    G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); window.__f = e;
    for (const x of G.enemies) if (x !== e) { x.hp = 1e9; x.spd = 0; }
  });
  for (let i = 0; i < 24; i++) { await o.ff(0.5); if (await p.evaluate(() => { const Z = __f.m._rc && __f.m._rc.inst && __f.m._rc.inst.an; return !!(Z && Z.on); })) break; }
  const samp = () => p.evaluate(() => { const e = __f, S = e.m._rc, Z = S && S.inst && S.inst.an; if (!Z) return 'no clip body ' + JSON.stringify({ rc: !!S, inst: !!(S && S.inst), kind: S && S.kind });
    const B = S.inst.by; e.m.g.updateMatrixWorld(true);
    return JSON.stringify({ dead: !!e.dead, inList: G.enemies.includes(e), fade: +(e.fade || 0).toFixed(2), dieN: Z.dieN, dieT: +Z.dieT.toFixed(2), wDie: +(Z.w.die || 0).toFixed(2), on: Z.on, head: +(B.head.getWorldPosition(new THREE.Vector3()).y - e.m.g.getWorldPosition(new THREE.Vector3()).y).toFixed(2), vis: e.mesh.visible, parent: !!e.mesh.parent }); });
  console.log('alive', await samp());
  await p.evaluate(() => { __f.hp = 1; hurt(__f, 999, G.P); });
  for (let i = 0; i < 10; i++) { await o.ff(0.3); console.log('dead +' + ((i + 1) * 0.3).toFixed(1), await samp()); }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 4), await p.evaluate(() => AN.err || ''));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
