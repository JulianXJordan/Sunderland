// first-person probe: for every weapon type, hand-centre → grip-point distance (procedural art, and GLB art where the type has it),
// how close a GLB haft passes to the grip axis, and staged shots of the worst cases
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  await p.evaluate(() => { startNewGame({ name: 'FP', raceI: 0, clsI: 0, seed: 'fpprobe' }); });
  await o.settle(); await o.ff(2);
  await p.evaluate(() => { try { glbNeed('w_set_a'); glbNeed('w_set_b'); } catch (e) {} });
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(500); await o.ff(0.3); if (await p.evaluate(() => typeof GLBA !== 'undefined' && GLBA.lib.w_set_a && GLBA.lib.w_set_b)) break; }
  const types = await p.evaluate(() => Object.keys(WHOLD).filter((t) => WPN[t]));
  const res = await p.evaluate((types) => {
    const out = {}, cls0 = G.P.ch.cls, wep0 = G.P.ch.weapon;
    const stage = (t, vi) => { G.P.ch.cls = Object.assign({}, cls0, { weapon: t, n: '__fp' }); G.P.ch.weapon = vi === undefined ? null : { type: t, vi }; G.P.swing = 0; G.P.guard = false; buildViewmodel(); for (let i = 0; i < 30; i++) updateViewmodel(0.1); G.vm.updateMatrixWorld(true); };
    const err = (t) => { if (!G.vmW) return null; const hand = G.vm.localToWorld(new THREE.Vector3(...FP_HAND)), hy = (WHOLD[t] && WHOLD[t].hy) || 0, g = G.vmW.localToWorld(new THREE.Vector3(0, hy, 0)); return hand.distanceTo(g); };
    for (const t of types) {
      stage(t); const e0 = err(t);
      let glb = null, haft = null;
      const vl = WVAR[t] || []; let vi = -1;
      for (let i = 0; i < vl.length; i++) { const nm = Array.isArray(vl[i]) ? vl[i][0] : vl[i].n || vl[i].name; if (GLB_WPN[t] && GLB_WPN[t][nm]) { vi = i; break; } }
      if (vi >= 0) {
        stage(t, vi); const gw = G.vmW && G.vmW.children.find((c) => c.name === 'glbw');
        if (gw) {
          glb = err(t); const hy = WHOLD[t].hy || 0, inv = new THREE.Matrix4().copy(G.vmW.matrixWorld).invert(), v = new THREE.Vector3(); let best = 9;
          gw.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes.position, M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), st = Math.max(1, Math.floor(a.count / 3000)); for (let i = 0; i < a.count; i += st) { v.fromBufferAttribute(a, i).applyMatrix4(M); if (Math.abs(v.y - hy) < 0.08) best = Math.min(best, Math.hypot(v.x, v.z)); } });
          haft = { nearestArtToGripAxis: +best.toFixed(3), fit: gw.userData.fit || null };
        }
      }
      out[t] = { procedural: e0 === null ? '-' : +e0.toFixed(3), glb: glb === null ? '-' : +glb.toFixed(3), haft };
    }
    G.P.ch.cls = cls0; G.P.ch.weapon = wep0; buildViewmodel();
    return out;
  }, types);
  for (const t in res) console.log(t.padEnd(11), JSON.stringify(res[t]));
  // staged shots: staff, hammer, spear idle; bow at full draw; claws; fists
  for (const [t, sw] of [['staff', 0], ['hammer', 0], ['spear', 0], ['bow', 0.42], ['claws', 0], ['fists', 0], ['lute', 0]]) {
    const d = await p.evaluate(([t, sw]) => {
      const cls0 = G.P.ch.cls, wep0 = G.P.ch.weapon; G.P.ch.cls = Object.assign({}, cls0, { weapon: t, n: '__fp' }); G.P.ch.weapon = null; buildViewmodel();
      G.P.swingMax = 1; G.P.swing = sw ? 1 - sw : 0; for (let i = 0; i < 30; i++) updateViewmodel(0.1);
      G.renderer.render(G.scene, G.camera); const u = G.renderer.domElement.toDataURL('image/jpeg', 0.8); G.P.swing = 0; G.P.ch.cls = cls0; G.P.ch.weapon = wep0; buildViewmodel(); return u;
    }, [t, sw]);
    fs.writeFileSync('/tmp/pt/fp_' + t + '.jpg', Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log('fpErr', await p.evaluate(() => G.fpErr || ''), 'errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 4));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
