// arena set probe: enter fights in several biomes once the arena set has loaded, and photograph the floor from above
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await p.evaluate(() => { startNewGame({ name: 'Arena', raceI: 0, clsI: 0, seed: 'arenaprobe' }); });
  await o.settle(); await o.ff(4);
  for (let i = 0; i < 40 && (await p.evaluate(() => ARN.st)) < 2; i++) await p.waitForTimeout(500);
  console.log('ARN', await p.evaluate(() => [ARN.st, ARN.err, Object.keys(ARN.lib.ob || {}).length, Object.keys(ARN.lib.ru || {}).length]));
  const biomes = (process.argv[2] || 'desert,forest,crypt').split(',');
  for (const bk of biomes) {
    const r = await p.evaluate((bk) => {
      G.cutsOff = true; G.encPack = { dg: true };
      const A = buildArena(bk, 4242 + bk.length * 31), gp = G.P.pos.clone(); gp.y = 300;
      A.group.position.copy(gp); G.scene.add(A.group); A.group.updateMatrixWorld(true);
      const hide = []; G.scene.traverse((m) => { if (m !== G.scene && m.parent === G.scene && m !== A.group && m.visible && !m.isLight && m !== G.sky) { hide.push(m); } });
      for (const m of hide) m.visible = false;
      const cam = G.camera, op = cam.position.clone(), oq = cam.quaternion.clone(), of = cam.far, shots = [];
      for (const [h, d] of [[38, 34], [6, 20]]) {
        cam.position.set(gp.x, gp.y + h, gp.z + d); cam.lookAt(gp.x, gp.y + 1, gp.z); cam.far = 500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        G.renderer.render(G.scene, cam); shots.push(G.renderer.domElement.toDataURL('image/jpeg', 0.85));
      }
      for (const m of hide) m.visible = true; G.scene.remove(A.group);
      cam.position.copy(op); cam.quaternion.copy(oq); cam.far = of; cam.updateProjectionMatrix();
      return { enc: bk, ob: (A.arnOb || []).map((q) => q.n), ru: (A.arnRu || []).map((q) => q.n), cols: A.colliders.length, shots };
    }, bk);
    const fs = require('fs');
    r.shots.forEach((s, i) => fs.writeFileSync('/tmp/pt/arena_' + r.enc + '_' + i + '.jpg', Buffer.from(s.split(',')[1], 'base64')));
    delete r.shots; console.log(JSON.stringify(r));
  }
  console.log('errors', o.newErrs().slice(0, 8));
  await o.browser?.close?.(); process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
