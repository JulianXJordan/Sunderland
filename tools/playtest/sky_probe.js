// sky probe: stand in biomes with a delivered sky and photograph the horizon at noon, dusk and night
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  await p.evaluate(() => { startNewGame({ name: 'Sky', raceI: 0, clsI: 0, seed: 'skyprobe' }); });
  await o.settle(); await o.ff(3);
  console.log('patched', await p.evaluate(() => !!(G.sky.userData.shader && G.sky.userData.shader.userData.skyx)));
  for (const bk of (process.argv[2] || 'plains,desert').split(',')) {
    const at = await p.evaluate((bk) => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; for (let r = 200; r < 7000; r += 150) for (let a = 0; a < 6.28; a += 0.3) { const x = G.P.pos.x + Math.cos(a) * r, z = G.P.pos.z + Math.sin(a) * r; if (BB(biomeAt(x, z)) === bk && BB(biomeAt(x + 90, z)) === bk && BB(biomeAt(x - 90, z)) === bk && heightAt(x, z) > 3) return [x, z]; } return null; }, bk);
    if (!at) { console.log(bk, 'not found'); continue; }
    await p.evaluate(([x, z]) => { G.P.pos.set(x, heightAt(x, z), z); G.wx = null; }, at);
    for (let i = 0; i < 30; i++) { await o.ff(1); if (await p.evaluate((bk) => SKYX.cur === bk && SKYX.k >= 1, bk)) break; }
    for (const [tod, nm] of [[0.5, 'noon'], [0.76, 'dusk'], [0.02, 'night']]) {
      await p.evaluate((t) => { G.tod = t; }, tod); await o.ff(1.5);
      const r = await p.evaluate(() => { const cam = G.camera, op = cam.position.clone(), oq = cam.quaternion.clone(), P = G.P.pos; cam.position.set(P.x, heightAt(P.x, P.z) + 1.7, P.z); cam.lookAt(P.x + 40, heightAt(P.x, P.z) + 9, P.z - 25); cam.updateMatrixWorld(); G.renderer.render(G.scene, cam); const d = G.renderer.domElement.toDataURL('image/jpeg', 0.85); cam.position.copy(op); cam.quaternion.copy(oq); return [d, SKYX.cur, SKYX.k, SKYX.err]; });
      fs.writeFileSync('/tmp/pt/sky_' + bk + '_' + nm + '.jpg', Buffer.from(r[0].split(',')[1], 'base64')); console.log(bk, nm, r[1], r[2], r[3]);
    }
  }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 6));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
