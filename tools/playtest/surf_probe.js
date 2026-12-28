// biome surface probe: walk to each named biome, wait for its set, photograph the ground at eye height and from above
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  await p.evaluate(() => { startNewGame({ name: 'Surf', raceI: 0, clsI: 0, seed: 'surfprobe' }); });
  await o.settle(); await o.ff(3);
  const want = (process.argv[2] || 'plains,desert,forest').split(',');
  for (const bk of want) {
    const at = await p.evaluate((bk) => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; for (let r = 200; r < 6000; r += 150) for (let a = 0; a < 6.28; a += 0.3) { const x = G.P.pos.x + Math.cos(a) * r, z = G.P.pos.z + Math.sin(a) * r; if (biomeAt(x, z) === bk && biomeAt(x + 60, z) === bk && biomeAt(x - 60, z) === bk && biomeAt(x, z + 60) === bk && heightAt(x, z) > 2) return [x, z]; } return null; }, bk);
    if (!at) { console.log(bk, 'not found'); continue; }
    await p.evaluate(([x, z]) => { G.P.pos.set(x, heightAt(x, z), z); for (const e of G.enemies || []) e.dead = true; }, at);
    for (let i = 0; i < 30; i++) { await o.ff(1); if (await p.evaluate((bk) => BSURF.st[bk] === 2, bk)) break; await p.waitForTimeout(300); }
    await o.ff(2);
    const r = await p.evaluate((bk) => {
      const cam = G.camera, op = cam.position.clone(), oq = cam.quaternion.clone(), P = G.P.pos, out = [];
      for (const [h, d, lk] of [[1.7, 0, 9], [26, 30, 0]]) {
        cam.position.set(P.x, heightAt(P.x, P.z) + h, P.z + d); cam.lookAt(P.x + (lk ? 9 : 0), heightAt(P.x, P.z) + (lk ? 0.2 : 0), P.z - (lk ? 9 : 0)); cam.updateMatrixWorld();
        G.renderer.render(G.scene, cam); out.push(G.renderer.domElement.toDataURL('image/jpeg', 0.85));
      }
      cam.position.copy(op); cam.quaternion.copy(oq);
      let sw = 0; for (const [, c] of chunks) { const o = c.group.children[0]; if (o && o.material && o.material.userData && o.material.userData.surf) sw++; }
      return { bk, st: BSURF.st[bk], err: BSURF.err, swapped: sw, chunks: chunks.size, shots: out, progs: G.renderer.info.programs.length };
    }, bk);
    r.shots.forEach((s, i) => fs.writeFileSync('/tmp/pt/surf_' + bk + '_' + i + '.jpg', Buffer.from(s.split(',')[1], 'base64')));
    delete r.shots; console.log(JSON.stringify(r));
  }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 6));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
