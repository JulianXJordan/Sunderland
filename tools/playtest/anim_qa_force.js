// animation QA on two companions (one Fey): (1) idle at the post, (2) Fey hover on the clip path, (3) planted-foot slip while walking and catching up
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await p.evaluate(() => { setRealChars && setRealChars(true); AN.force = { walk: 'walk', run: 'run' }; startNewGame({ name: 'QA', raceI: 0, clsI: 0, seed: 'animqa' }); });
  await o.settle();
  for (let i = 0; i < 40; i++) { await o.ff(1); if (await p.evaluate(() => AN.st === 2 && RC.st === 'ready')) break; }
  const party = await p.evaluate(() => {
    G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; G.party = [];
    let fey = null, other = null;
    for (let id = 1; id < 400 && !(fey && other); id++) { const c = genCompanion(WORLD_SEED, 'qa' + id, G.chapterInfo); c.role = 'companion'; const r = c.raceId || ''; if (/fey/i.test(r) && !fey) fey = c; else if (!/fey/i.test(r) && !other) other = c; }
    if (!fey && other) { fey = Object.assign({}, other, { raceId: 'fey', name: 'Fey QA', id: 'qafey' }); }
    G.party = [other, fey].filter(Boolean).map((d) => { const c = { name: d.name, race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: 3, xp: 0, comp: d, weapon: null }; c.kit = genKit(d.seed, c.race, c.cls); return c; });
    syncFollowers(true);
    return G.party.map((c) => c.race.name || c.race.id);
  });
  console.log('party', party.join(', '));
  // let the bodies and clips attach: hold still a few seconds of game time
  for (let i = 0; i < 30; i++) { await o.ff(0.5); await p.waitForTimeout(400); if (await p.evaluate(() => G.followers.every((f) => f.m._rc && f.m._rc.inst && f.m._rc.inst.an && f.m._rc.inst.an.on))) break; }
  console.log('dbg', JSON.stringify(await p.evaluate(() => G.followers.map((f) => { const S = f.m._rc; return S ? { kind: S.kind, lib: !!RC.lib[S.kind], on: !!S.on, inst: !!S.inst, an: !!(S.inst && S.inst.an), use: anUse(f.m), act: RC.act.has(f.m), races: RACES.map((r) => r.id).filter((x) => /fe/.test(x)) } : 'no _rc'; }))));
  const sim = async (speed, secs) => p.evaluate(([speed, secs]) => {
    const dt = 1 / 30, out = {};
    for (const f of G.followers) out[f.m._rc ? f.m._rc.kind : '?'] = { slip: [], w: [], hov: [] };
    const fp = {}, gp0 = {};
    for (let i = 0; i < secs * 30; i++) {
      G.time += dt; if (typeof AN !== "undefined") AN.frame++; G.P.pos.x += speed * dt; G.P.yaw = -Math.PI / 2;
      updateFollowers(dt); try { rcSelect(); } catch (e) {}
      for (const f of G.followers) {
        const m = f.m, S = m._rc; if (!S || !S.inst || !S.inst.an || !S.inst.an.on) continue;
        const k = S.kind, Z = S.inst.an, R = out[k]; m.g.updateMatrixWorld(true);
        const g = new THREE.Vector3(); m.g.getWorldPosition(g);
        const fL = new THREE.Vector3(), fR = new THREE.Vector3(); S.inst.by.footL.getWorldPosition(fL); S.inst.by.footR.getWorldPosition(fR);
        if (fp[k] && gp0[k]) { const bv = Math.hypot(g.x - gp0[k].x, g.z - gp0[k].z) / dt, vl = Math.hypot(fL.x - fp[k].l.x, fL.z - fp[k].l.z) / dt, vr = Math.hypot(fR.x - fp[k].r.x, fR.z - fp[k].r.z) / dt; if (bv > 0.5) R.slip.push(Math.min(vl, vr) / bv); }
        fp[k] = { l: fL.clone(), r: fR.clone() }; gp0[k] = g.clone();
        R.w.push([+(Z.w.still || 0).toFixed(2), +(Z.w.walk || 0).toFixed(2), +(Z.w.run || 0).toFixed(2)]);
        if (/^fey_/.test(k)) { const ft = new THREE.Vector3(); S.inst.by.footL.getWorldPosition(ft); R.hov.push(ft.y - g.y); }
      }
    }
    const rep = {};
    for (const k in out) {
      const R = out[k], last = R.w[R.w.length - 1] || [];
      const so = R.slip.slice().sort((a, b) => a - b), ratio = so.length ? so[Math.floor(so.length / 2)] : null; // median: the lower foot's speed as a share of the body's
      rep[k] = { weights_end_still_walk_run: last, plantedFootSpeedShareOfBody: ratio === null ? '-' : ratio.toFixed(2), feyFootAboveGround: R.hov.length ? [Math.min(...R.hov).toFixed(3), Math.max(...R.hov).toFixed(3)] : undefined };
    }
    return rep;
  }, [speed, secs]);
  console.log('(1) at the post, player still 4 s:', JSON.stringify(await sim(0, 4)));
  console.log('(3a) player walking 1.4 m/s, 5 s:', JSON.stringify(await sim(1.4, 5)));
  console.log('(3b) player running 7 m/s, 4 s (catch-up):', JSON.stringify(await sim(7, 4)));
  console.log('picks', JSON.stringify(await p.evaluate(() => G.followers.map((f) => f.m._rc && f.m._rc.inst && f.m._rc.inst.an ? [f.m._rc.kind, f.m._rc.inst.an.pick, +f.m._rc.inst.an.nW.toFixed(2), +f.m._rc.inst.an.nR.toFixed(2), 'legK', +(f.m._rc.inst.an.legK || 0).toFixed(2), 'hipW', +(f.m._rc.inst.an.hW || 0).toFixed(2), 'src', +f.m._rc.inst.an.srcHipY.toFixed(2)] : null))));
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 4), 'AN.err', await p.evaluate(() => AN.err));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
