// walking sequence: follow one clip-driven townsperson who is moving and take six frames, framed from the side the player sees
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  await p.evaluate(() => { setRealChars && setRealChars(true); startNewGame({ name: 'Walk', raceI: 0, clsI: 0, seed: 'animprobe' }); });
  await o.settle();
  for (let i = 0; i < 40; i++) { await o.ff(1); if (await p.evaluate(() => AN.st === 2 && RC.act.size > 2)) break; }
  const shots = [];
  for (let s = 0; s < 2; s++) {
    for (let f = 0; f < 6; f++) {
      await o.ff(0.2);
      const r = await p.evaluate((s) => {
        const L = [...RC.act].filter((m) => m._rc.inst && m._rc.inst.an && m._rc.inst.an.on).sort((a, b) => (b._anMv || 0) - (a._anMv || 0));
        const m = s === 0 ? L[0] : L[L.length - 1]; if (!m) return null;
        const wp = new THREE.Vector3(); m.g.getWorldPosition(wp); const h = m.h || 1.8, c = new THREE.Vector3(); G.camera.getWorldPosition(c);
        const dir = c.clone().sub(wp); dir.y = 0; dir.normalize();
        const cam = new THREE.PerspectiveCamera(42, 0.75, 0.05, 300); cam.layers.mask = G.camera.layers.mask;
        cam.position.copy(wp).addScaledVector(dir, 3.4).add(new THREE.Vector3(0, h * 0.55, 0)); cam.lookAt(wp.x, wp.y + h * 0.5, wp.z); cam.updateMatrixWorld();
        const sz = G.renderer.getSize(new THREE.Vector2()); G.renderer.setSize(300, 400, false); G.renderer.render(G.scene, cam);
        const d = G.renderer.domElement.toDataURL('image/jpeg', 0.85); G.renderer.setSize(sz.x, sz.y, false);
        return [m._rc.kind, (m._anMv || 0).toFixed(2), d];
      }, s);
      if (!r) continue; const fn = '/tmp/pt/walk_' + s + '_' + f + '.jpg'; fs.writeFileSync(fn, Buffer.from(r[2].split(',')[1], 'base64')); if (f === 0) console.log('subject', s, r[0], 'speed', r[1]);
    }
  }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 6));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
