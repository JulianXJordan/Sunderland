// fighters on clips: (1) each weapon family's swing — clip chosen, and when the weapon hand reaches furthest forward against the game's hit moment;
// (2) the weapon stays in the palm through a swing; (3) hit flinch; (4) death/down lays the body down; (5) climb + mantle
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  console.log('build', await p.evaluate(() => JSON.stringify(window.SUNDER_BUILD)));
  await p.evaluate(() => { setRealChars && setRealChars(true); startNewGame({ name: 'CB', raceI: 0, clsI: 0, seed: 'combatprobe' }); });
  await o.settle();
  for (let i = 0; i < 40; i++) { await o.ff(1); if (await p.evaluate(() => AN.st === 2 && RC.st === 'ready')) break; }
  await p.evaluate(() => {
    G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; G.party = [];
    const ds = [];
    for (let id = 1; id < 400 && ds.length < 3; id++) { const c = genCompanion(WORLD_SEED, 'cb' + id, G.chapterInfo); if (ds.every((d) => d.raceId !== c.raceId)) ds.push(c); }
    G.party = ds.map((d) => { const c = { name: d.name, race: RACE_BY_ID[d.raceId], cls: CLS_BY_ID[d.clsId], level: 3, xp: 0, comp: d, weapon: null }; c.kit = genKit(d.seed, c.race, c.cls); return c; });
    syncFollowers(true);
  });
  for (let i = 0; i < 30; i++) { await o.ff(0.5); await p.waitForTimeout(400); if (await p.evaluate(() => G.followers.every((f) => f.m._rc && f.m._rc.inst && f.m._rc.inst.an && f.m._rc.inst.an.on))) break; }
  const r = await p.evaluate(() => {
    const dt = 1 / 30, V = () => new THREE.Vector3(), out = { swings: [], flinch: [], down: [], climb: [] };
    const tick = (m) => { G.time += dt; AN.frame++; m._anMv = 0; animateModel(m, G.time, 0, dt); m.g.updateMatrixWorld(true); };
    for (const f of G.followers) {
      const m = f.m, S = m._rc; if (!S || !S.inst || !S.inst.an) continue;
      const Z = S.inst.an, B = S.inst.by, wt0 = m.wtype;
      for (let i = 0; i < 20; i++) tick(m); // settle at idle (takes the grip)
      const gripTaken = Object.keys(Z.gq);
      for (const fam of ['sword', 'axe', 'hammer', 'dagger', 'fists', 'bow', 'staff', 'flask']) for (const kind of (fam === 'bow' || fam === 'flask' ? ['shoot'] : ['melee'])) {
        m.wtype = fam; Z.gq[fam] = Z.gq[fam] || Z.gq[wt0] || new THREE.Quaternion();
        for (let i = 0; i < 10; i++) tick(m);
        beginWind(m, kind); const W = kind === 'shoot' ? 0.7 : 0.5; let t = 0, hitF = -1, fr = [], clip = null, aWmax = 0, drift = 0;
        const fwd = () => { const e = m.g.matrixWorld.elements; return new THREE.Vector3(e[8], 0, e[10]).normalize(); };
        for (let i = 0; i < 60; i++) {
          if (t < W) { m.atk = Math.min(1, Math.max(0, t / W)); } else if (hitF < 0) { endWind(m, kind); hitF = i; }
          tick(m); t += dt;
          const hb = B[(m.hand && m.hand.left) ? 'handL' : 'handR'], hp = hb.getWorldPosition(V()), gp = m.g.getWorldPosition(V());
          const sgn = fwd(); fr.push(hp.clone().sub(gp).dot(sgn)); // forward reach of the weapon hand
          if (Z.atkN) clip = Z.atkN; aWmax = Math.max(aWmax, Z.w.atk || 0);
          if (m.parts.wp && m.parts.wp.visible !== false) { const palm = hb.localToWorld(new THREE.Vector3(0, 0.075, 0)); drift = Math.max(drift, palm.distanceTo(m.parts.wp.getWorldPosition(V()))); }
          if (!(m.atk > 0 || m.fol > 0) && (m.s0 || 0) < 1e-3 && hitF >= 0) break;
        }
        // peak forward reach, as clip time vs the game's hit frame
        let pk = 0; fr.forEach((v, i) => { if (v > fr[pk]) pk = i; });
        out.swings.push({ race: S.kind, fam, kind, clip, onClip: aWmax > 0.5, hitFrame: hitF, peakReachFrame: pk, offsetMs: Math.round((pk - hitF) * dt * 1000), reachRange: [+Math.min(...fr).toFixed(2), +Math.max(...fr).toFixed(2)], wpDriftM: +drift.toFixed(3) });
      }
      m.wtype = wt0;
      for (let i = 0; i < 20; i++) tick(m);
      // flinch
      const hips0 = B.hips.quaternion.clone(); flashModel(m, true); tick(m); flashModel(m, false); let maxAng = 0, hw = 0;
      for (let i = 0; i < 15; i++) { tick(m); maxAng = Math.max(maxAng, B.spine ? 0 : 0); hw = Math.max(hw, (Z.hitN && Z.act[Z.hitN]) ? Z.act[Z.hitN].getEffectiveWeight() : 0); }
      out.flinch.push({ race: S.kind, clip: Z.hitN, peakWeight: +hw.toFixed(2) });
      // down / death
      const E = { down: true, kind: 'ally' }; m._anEnt = E; const hy = []; const gpy = () => m.g.getWorldPosition(V()).y;
      for (let i = 0; i < 60; i++) { tick(m); hy.push(B.head.getWorldPosition(V()).y - gpy()); }
      out.down.push({ race: S.kind, clip: Z.dieN, headAboveFeet_start: +hy[0].toFixed(2), end: +hy[hy.length - 1].toFixed(2) });
      E.down = false; for (let i = 0; i < 30; i++) tick(m);
      const back = B.head.getWorldPosition(V()).y - gpy();
      // climb then mantle
      E.climb = {}; let cw = 0; for (let i = 0; i < 40; i++) { tick(m); cw = Math.max(cw, Z.w.clb || 0); }
      E.climb = null; let mw = 0; for (let i = 0; i < 40; i++) { tick(m); mw = Math.max(mw, Z.w.mnt || 0); }
      for (let i = 0; i < 20; i++) tick(m);
      out.climb.push({ race: S.kind, climbW: +cw.toFixed(2), mantleW: +mw.toFixed(2), headBackUpAfterRevive: +back.toFixed(2), idleAfter: +(Z.w.still || 0).toFixed(2), lw: +Z.act.idle.getEffectiveWeight().toFixed(2) });
      m._anEnt = null; out.grip = (out.grip || []).concat([S.kind + ':' + gripTaken.join('/')]);
    }
    return out;
  });
  console.log('clips', await p.evaluate(() => Object.keys(AN.clips).length + ' ' + Object.keys(AN.clips).filter((n) => /attack|death|climb|mantle|hit/.test(n)).join(',')));
  for (const k of ['grip', 'swings', 'flinch', 'down', 'climb']) { console.log('==', k); for (const x of [].concat(r[k] || [])) console.log(typeof x === 'string' ? x : JSON.stringify(x)); }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 4), 'AN.err', await p.evaluate(() => AN.err));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
