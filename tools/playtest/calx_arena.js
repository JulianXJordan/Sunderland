// Hollow Oath models: hero variants replace their base pieces past half strength; accents stand beside hosts, on the floor
const drv = require('/tmp/pt/drv.js'); const fs = require('fs');
(async () => {
  const o = await drv(); const { p } = o;
  await p.evaluate(() => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; G.graceT = 999; applyTheme('hollow'); });
  for (let i = 0; i < 60; i++) { await o.ff(0.5); await p.waitForTimeout(200); if (await p.evaluate(() => ARN.st === 2 && CALX.st.hollow_oath === 2 && CALX.pk.hollow_oath.mst === 2)) break; }
  console.log('loaded', JSON.stringify(await p.evaluate(() => ({ arn: ARN.st, pk: CALX.st.hollow_oath, models: CALX.pk.hollow_oath && CALX.pk.hollow_oath.mst, geos: CALX.pk.hollow_oath ? Object.keys(CALX.pk.hollow_oath.geo).length : 0, err: CALX.err }))));
  const r = await p.evaluate(() => {
    const out = [];
    for (const k of [0.3, 1]) {
      CALX.k = k; G.encPack = { dg: 1 }; const tally = { k, pieces: 0, variants: {}, accents: 0, accInCollider: 0, accOutside: 0, floorGap: 0 };
      for (let s = 0; s < 24; s++) for (const bk of ['plains', 'desert', 'forest', 'crypt']) {
        const A = buildArena(bk, 'calxa' + s, {}); if (!A || !A.group) continue;
        A.group.traverse((q) => { if (q.userData.arn) { tally.pieces++; if (/roof/.test(q.userData.arn)) tally[q.userData.arn] = (tally[q.userData.arn] || 0) + 1; } if (q.userData.calxVariant) tally.variants[q.userData.calxVariant] = (tally.variants[q.userData.calxVariant] || 0) + 1;
          if (q.userData.calxAccent) { tally.accents++; const x = q.position.x, z = q.position.z; if (A.colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r)) tally.accInCollider++; if (Math.hypot(x, z) > A.r - 2) tally.accOutside++; tally.floorGap = Math.max(tally.floorGap, Math.abs(q.position.y + 0.02 - A.h(x, z))); } });
        if (A.group.parent) A.group.parent.remove(A.group);
      }
      out.push(tally); G.encPack = null;
    }
    return out;
  });
  for (const t of r) console.log(JSON.stringify(t));
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 5), await p.evaluate(() => CALX.err + ' ' + ARN.err));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
