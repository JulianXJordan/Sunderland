// Walker's v119 finding: a downed companion must lie down on the death clip, and stand on revive
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await p.evaluate(() => { setRealChars(true); G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6;
    const ds = []; for (let id = 1; id < 400 && ds.length < 2; id++) { const c = genCompanion(WORLD_SEED, 'dp' + id, G.chapterInfo); if (ds.every((d) => d.raceId !== c.raceId)) ds.push(c); }
    G.party = ds.map((d) => { const c = { name: d.name, race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: 3, xp: 0, comp: d, weapon: null }; c.kit = genKit(d.seed, c.race, c.cls); return c; });
    syncFollowers(true); });
  for (let i = 0; i < 30 && !(await p.evaluate(() => [...G.packs.values()].some((q) => !q.boss))); i++) await o.ff(3);
  await p.evaluate(() => { const pk = [...G.packs.values()].filter((q) => !q.boss).sort((a, b) => Math.hypot(a.x - G.P.pos.x, a.z - G.P.pos.z) - Math.hypot(b.x - G.P.pos.x, b.z - G.P.pos.z))[0]; G.P.pos.set(pk.x + 6, 0, pk.z); startEncounter(pk); });
  for (let i = 0; i < 20 && (await p.evaluate(() => G.state)) !== 'combat'; i++) await p.waitForTimeout(500);
  for (let i = 0; i < 20; i++) { await o.ff(0.5); if (await p.evaluate(() => G.allies.some((a) => a.m && a.m._rc && a.m._rc.on && a.m._rc.inst.an && a.m._rc.inst.an.on))) break; }
  const samp = () => p.evaluate(() => { const a = G.allies.find((q) => q.m && q.m._rc && q.m._rc.inst && q.m._rc.inst.an); if (!a) return 'no RC ally ' + G.allies.length; const Z = a.m._rc.inst.an, B = a.m._rc.inst.by; a.m.g.updateMatrixWorld(true);
    return JSON.stringify({ st: G.state, down: !!a.down, dieN: Z.dieN, dieT: +Z.dieT.toFixed(2), gu: +(+Z.guT).toFixed(2), wGu: +(Z.w.gu || 0).toFixed(2), wDie: +(Z.w.die || 0).toFixed(2), on: Z.on, head: +(B.head.getWorldPosition(new THREE.Vector3()).y - a.m.g.getWorldPosition(new THREE.Vector3()).y).toFixed(2), rotZ: +a.m.g.rotation.z.toFixed(2), atk: +(a.m.atk || 0).toFixed(2), fol: +(a.m.fol || 0).toFixed(2), s0: +(a.m.s0 || 0).toFixed(2), anSt: AN.st, err: AN.err || '', wAtk: +(Z.w.atk || 0).toFixed(2), lastF: Z.lastF, frame: AN.frame }); });
  console.log('fighting', await samp());
  // Walker's case: mid-swing with no grip taken, so the swing ran procedural and the clips were off when she went down
  await p.evaluate(() => { const a = G.allies.find((q) => q.m && q.m._rc && q.m._rc.inst && q.m._rc.inst.an); window.__a = a; const Z = a.m._rc.inst.an; Z.gq = {}; a.m.wtype = 'flask'; a.m.parts.wp && (a.m.parts.wp.visible = true); beginWind(a.m, 'shoot'); a.m.atk = 0.6; a.m.s0 = 0.23; a.ai && (a.ai.t = 9); });
  await o.ff(0.2); console.log('mid-swing, no grip', await samp());
  await p.evaluate(() => { const a = window.__a; a.hp = 1; a.m.atk = 0.6; a.m.s0 = 0.23; hurt(a, 50, G.enemies[0] || null); });
  for (let i = 0; i < 6; i++) { await o.ff(0.5); console.log('down', i * 0.5, await samp()); }
  await p.evaluate(() => { const a = window.__a; a.down = false; a.hp = a.maxHp * 0.5; a.m.g.rotation.z = 0; }); // the revive path's state change
  for (let i = 0; i < 6; i++) { await o.ff(0.2); console.log('revived', await samp()); }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 4), await p.evaluate(() => AN.err || ''));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
