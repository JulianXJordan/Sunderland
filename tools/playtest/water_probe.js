// water + dungeon floor probe: stand on a coast and photograph the sea; then build a crypt and a void arena in place and photograph the floors
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  await p.evaluate(() => { startNewGame({ name: 'Wet', raceI: 0, clsI: 0, seed: 'waterprobe' }); });
  await o.settle(); await o.ff(3);
  const at = await p.evaluate(() => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; for (let r = 100; r < 6000; r += 60) for (let a = 0; a < 6.28; a += 0.25) { const x = G.P.pos.x + Math.cos(a) * r, z = G.P.pos.z + Math.sin(a) * r, h = heightAt(x, z); if (h > 0.5 && h < 2 && heightAt(x + 30 * Math.cos(a), z + 30 * Math.sin(a)) < WL - 2) return [x, z, a]; } return null; });
  console.log('coast', at);
  if (at) {
    await p.evaluate(([x, z]) => { G.P.pos.set(x, heightAt(x, z), z); }, at);
    for (let i = 0; i < 20; i++) { await o.ff(1); if (await p.evaluate(() => WATER.st === 2)) break; }
    await o.ff(2);
    const shot = await p.evaluate(([x, z, a]) => { const cam = G.camera, op = cam.position.clone(), oq = cam.quaternion.clone(); cam.position.set(x, heightAt(x, z) + 3, z); cam.lookAt(x + Math.cos(a) * 40, WL, z + Math.sin(a) * 40); cam.updateMatrixWorld(); G.renderer.render(G.scene, cam); const d = G.renderer.domElement.toDataURL('image/jpeg', 0.85); cam.position.copy(op); cam.quaternion.copy(oq); return [d, WATER.st, WATER.err]; }, at);
    fs.writeFileSync('/tmp/pt/water_0.jpg', Buffer.from(shot[0].split(',')[1], 'base64')); console.log('water', shot[1], shot[2]);
  }
  for (const dg of ['crypt', 'void']) {
    await p.evaluate((dg) => { G._pA = buildArena(dg, 321); }, dg);
    for (let i = 0; i < 20; i++) { await o.ff(0.5); if (await p.evaluate((dg) => BSURF.st[dg] === 2, dg)) break; }
    const r = await p.evaluate((dg) => {
      const A = buildArena(dg, 321), P = G.P.pos, gy = heightAt(P.x, P.z) + 40; A.group.position.set(P.x, gy, P.z); G.scene.add(A.group); A.group.updateMatrixWorld(true);
      const cam = G.camera, op = cam.position.clone(), oq = cam.quaternion.clone(); cam.position.set(P.x + 2, gy + 2.2, P.z + 12); cam.lookAt(P.x, gy + 0.5, P.z - 6); cam.updateMatrixWorld();
      G.renderer.render(G.scene, cam); const d = G.renderer.domElement.toDataURL('image/jpeg', 0.85); G.scene.remove(A.group); cam.position.copy(op); cam.quaternion.copy(oq);
      return [d, A._floor && A._floor.material.userData.surf, BSURF.err];
    }, dg);
    fs.writeFileSync('/tmp/pt/dg_' + dg + '.jpg', Buffer.from(r[0].split(',')[1], 'base64')); console.log(dg, r[1], r[2]);
  }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 6));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
