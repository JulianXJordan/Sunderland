// animation probe: start in town, let the race bodies and the clip library load, check the retarget, photograph townsfolk standing and walking
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  await p.evaluate(() => { setRealChars && setRealChars(true); startNewGame({ name: 'Anim', raceI: 0, clsI: 0, seed: 'animprobe' }); });
  await o.settle();
  for (let i = 0; i < 40; i++) { await o.ff(1); if (await p.evaluate(() => AN.st === 2 && RC.act.size > 2)) break; }
  console.log('state', await p.evaluate(() => [AN.st, AN.err, RC.st, RC.act.size, RC.err]));
  // retarget check: on the library's own body (human_m) the baked clip must match the library; on every body, each bone's world turn must match
  const chk = await p.evaluate(() => {
    const res = {};
    for (const kind of Object.keys(RC.lib)) {
      const B = anBake(kind); if (!B) continue;
      const S = AN.src, T = anRest(RC.lib[kind].root), C = AN.clips.walk, t = 0.37;
      const ip = {}, bp = {}; for (const tr of C.tracks) { const n = tr.name.split('.')[0].replace(/[^A-Za-z]/g, ''); if (/quaternion/.test(tr.name)) ip[n] = tr.createInterpolant(); }
      for (const tr of B.walk.tracks) if (/quaternion/.test(tr.name)) bp[tr.name.split('.')[0]] = tr.createInterpolant();
      const ws = {}, wt = {}; let worst = 0, wn = '';
      for (const n of RC_B) {
        const a = ip[n].evaluate(t), b = bp[n].evaluate(t);
        ws[n] = (S[n].par ? ws[S[n].par].clone() : S[n].pw.clone()).multiply(new THREE.Quaternion(a[0], a[1], a[2], a[3]));
        wt[n] = (T[n].par ? wt[T[n].par].clone() : T[n].pw.clone()).multiply(new THREE.Quaternion(b[0], b[1], b[2], b[3]));
        const ds = ws[n].clone().multiply(S[n].wq.clone().invert()), dt2 = wt[n].clone().multiply(T[n].wq.clone().invert());
        const ang = 2 * Math.acos(Math.min(1, Math.abs(ds.dot(dt2)))) * 57.3; if (ang > worst) { worst = ang; wn = n; }
      }
      res[kind] = worst.toFixed(2) + '° ' + wn;
    }
    return res;
  });
  console.log('world-turn error by body (walk @0.37s):', JSON.stringify(chk));
  // photographs: the nearest few clip-driven bodies, front-on at head height, then walking
  const people = await p.evaluate(() => { const L = []; for (const m of RC.act) if (m._rc && m._rc.inst && m._rc.inst.an && m._rc.inst.an.on) L.push(m._rc.kind); return L; });
  console.log('clip-driven now:', people.join(', '), '| drive ms avg', await p.evaluate(() => (AN.ms / Math.max(1, AN.n)).toFixed(3)));
  for (let i = 0; i < Math.min(5, people.length); i++) {
    const r = await p.evaluate((i) => {
      const L = [...RC.act].filter((m) => m._rc.inst && m._rc.inst.an && m._rc.inst.an.on), m = L[i]; if (!m) return null;
      const wp = new THREE.Vector3(); m.g.getWorldPosition(wp); const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(m.g.getWorldQuaternion(new THREE.Quaternion()));
      const cam = new THREE.PerspectiveCamera(50, G.camera.aspect, 0.05, 300), h = (m.h || 1.8); cam.layers.mask = G.camera.layers.mask;
      cam.position.copy(wp).addScaledVector(fw, 3.2).add(new THREE.Vector3(0.6, h * 0.62, 0)); cam.lookAt(wp.x, wp.y + h * 0.5, wp.z); cam.updateMatrixWorld();
      G.renderer.render(G.scene, cam); const d = G.renderer.domElement.toDataURL('image/jpeg', 0.85);
      return [m._rc.kind, d, m._rc.inst.an.vI, (m.mvS || 0)];
    }, i);
    if (!r) continue; fs.writeFileSync('/tmp/pt/anim_' + i + '_' + r[0] + '.jpg', Buffer.from(r[1].split(',')[1], 'base64')); console.log('shot', i, r[0], r[2]);
  }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 6));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
