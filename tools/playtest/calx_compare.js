// same place, same hour: no calamity / Hollow Oath at base strength / Hollow Oath near the lair (k≈1)
const drv = require('/tmp/pt/drv.js'); const fs = require('fs');
(async () => {
  const o = await drv(); const { p } = o;
  const clearPacks = () => p.evaluate(() => { for (const [k, q] of G.packs) if (!q.boss) removePack(k); });
  const go = async (x, z) => { await p.evaluate(([x, z]) => { G.graceT = 999; G.P.pos.set(x, heightAt(x, z), z); G.P.yaw = Math.atan2(G.lair.x - x, G.lair.z - z) + Math.PI; G.P.pitch = -0.12; }, [x, z]); };
  await p.evaluate(() => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; G.tod = 0.42; G.graceT = 999; });
  const spots = await p.evaluate(() => { const L = G.lair, a = 0.7; return [[L.x + Math.cos(a) * 380, L.z + Math.sin(a) * 380], [L.x + Math.cos(a) * 70, L.z + Math.sin(a) * 70]]; });
  const shot = async (name) => { for (let i = 0; i < 8; i++) { await clearPacks(); await p.evaluate(() => { G.tod = 0.42; G.graceT = 999; }); await o.ff(0.5); } await p.waitForTimeout(800); fs.writeFileSync('/tmp/pt/' + name + '.png', await p.screenshot());
    console.log(name, JSON.stringify(await p.evaluate(() => ({ k: +CALX.k.toFixed(2), wk: +CALX.wk.toFixed(2), biome: biomeAt(G.P.pos.x, G.P.pos.z), arena: !!G.inArena, lair: Math.round(Math.hypot(G.P.pos.x - G.lair.x, G.P.pos.z - G.lair.z)) })))); };
  for (const [i, s] of spots.entries()) {
    await go(s[0], s[1]);
    await p.evaluate(() => applyTheme(null)); await shot('cmp' + i + '_none');
    await p.evaluate(() => applyTheme('hollow')); for (let j = 0; j < 30 && !(await p.evaluate(() => CALX.st.hollow_oath === 2)); j++) await o.ff(0.3);
    await p.evaluate(() => { CALX.k = calxStrength(G.P.pos.x, G.P.pos.z); }); await shot('cmp' + i + '_hollow');
  }
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 5), await p.evaluate(() => CALX.err));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
