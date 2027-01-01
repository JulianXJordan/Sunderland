// creator follow-up (Jan 1): skin tone reaches the reworked bodies (ratio tint, default exact); Portrait keeps the whole body
const open = require('/tmp/pt/lib.js'); const fs = require('fs');
(async () => {
  const o = await open(); const { p, errs } = o;
  await p.getByText('New Game').click(); await p.waitForTimeout(2500);
  console.log('build', await p.evaluate(() => JSON.stringify(window.SUNDER_BUILD)));
  await p.evaluate(() => { try { setRealChars(true); } catch (e) {} });
  await p.evaluate(() => { window.cutRaceIdx = () => null; }); // the probe looks past the Chronicle Cut's 7 races
  const want = ['dragonborn', 'goliath', 'human', 'halfling', 'minotaur', 'duergar'];
  const races = await p.evaluate((want) => { const out = []; for (const id of want) { const i = RACES.findIndex((r) => r.id === id); SEL.race = i; renderCreate(); if (RACES[SEL.race].id === id) out.push(id); } return out; }, want);
  console.log('races in this cut:', races.join(','));
  for (const id of races) {
    for (const sk of [0, 1, 3]) {
      await p.evaluate(([id, sk]) => { SEL.race = RACES.findIndex((r) => r.id === id); renderCreate(); SEL.sk = sk; renderCreate(); }, [id, sk]);
      let r = null;
      for (let i = 0; i < 40; i++) {
        await p.waitForTimeout(300);
        r = await p.evaluate(() => {
          const m = CPV.m; if (!m || !m._rc || !m._rc.on || !m._rc.inst) return null;
          const S = m._rc, res = { kind: S.kind, skinSel: selLook().sk, S_skin: S.skin, raceDefault: RACES[SEL.race].skin, skinMat: null, culledFlags: 0 };
          S.inst.root.traverse((q) => { if (!q.isMesh) return; if (q.frustumCulled) res.culledFlags++; if (rcPiece(q) === 'skin') res.skinMat = q.material.color.toArray().map((v) => +v.toFixed(2)); });
          const calls = {};
          for (const v of ['full', 'portrait']) {
            CPV.view = v; const g = cpvCamGoal(); CPV.cam.position.set(...g.p); CPV.cam.lookAt(new THREE.Vector3(...g.l)); CPV.cam.updateMatrixWorld(true);
            CPV.r.info.autoReset = true; CPV.r.render(CPV.scene, CPV.cam); calls[v] = [CPV.r.info.render.calls, CPV.r.info.render.triangles];
          }
          res.calls = calls; CPV.view = 'portrait'; return res;
        });
        if (r) break;
      }
      console.log(id, 'sk', sk, JSON.stringify(r));
      if (id === 'dragonborn' && (sk === 0 || sk === 1)) {
        await p.evaluate(() => { CPV.view = 'portrait'; });
        await p.waitForTimeout(1500);
        const d = await p.evaluate(() => { const g = cpvCamGoal(); CPV.cam.position.set(...g.p); CPV.cam.lookAt(new THREE.Vector3(...g.l)); CPV.r.render(CPV.scene, CPV.cam); return CPV.r.domElement.toDataURL('image/png'); });
        fs.writeFileSync('/tmp/pt/creator_' + id + '_sk' + sk + '_portrait.png', Buffer.from(d.split(',')[1], 'base64'));
      }
    }
  }
  console.log('errors', [...new Set(errs)].filter((e) => !/ERR_FAILED|computeBoundingSphere/.test(e)).slice(0, 4));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
