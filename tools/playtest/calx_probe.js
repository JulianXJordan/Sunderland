// calamity programme pilot (The Hollow Oath): package loads, strength rises toward the lair, overlay / sky / palette / water / moon
const drv = require('/tmp/pt/drv.js'); const fs = require('fs');
(async () => {
  const o = await drv(); const { p } = o;
  console.log('build', await p.evaluate(() => JSON.stringify(window.SUNDER_BUILD)));
  await p.evaluate(() => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6; applyTheme('hollow'); });
  for (let i = 0; i < 30; i++) { await o.ff(0.5); await p.waitForTimeout(200); if (await p.evaluate(() => CALX.st.hollow_oath === 2)) break; }
  const st = () => p.evaluate(() => ({ key: CALX.key, st: CALX.st[CALX.key], k: +CALX.k.toFixed(2), wk: +CALX.wk.toFixed(2), uCK: +CALX.sky.uCK.value.toFixed(2), ov: CALX.su.uCOn.value, skyPatched: !!(G.sky && G.sky.userData.shader && G.sky.userData.shader.userData.calx), moon: !!(G.celest && G.celest.userData.moon && G.celest.userData.moon.userData.calx), fog: '#' + G.scene.fog.color.getHexString(), deep: WATER.u.uDeep.value ? '#' + WATER.u.uDeep.value.getHexString() : null, err: CALX.err, skyErr: SKYX.err, surf: BSURF.err || '', lairD: G.lair ? Math.round(Math.hypot(G.P.pos.x - G.lair.x, G.P.pos.z - G.lair.z)) : null, biome: biomeAt(G.P.pos.x, G.P.pos.z), arena: !!G.inArena, arenaSkin: (() => { const P = calxCur(); if (!P || !ARN.lib.ru) return null; const mt = Object.values(ARN.lib.ru).find((q) => q && q.mat).mat; return mt.map === (P.arena.ruins || {}).albedo; })() }));
  const shot = async (name) => { await p.waitForTimeout(600); fs.writeFileSync('/tmp/pt/' + name + '.png', await p.screenshot()); };
  await p.evaluate(() => { G.tod = 0.45; });
  for (let i = 0; i < 6; i++) await o.ff(1);
  console.log('far', JSON.stringify(await st())); await shot('calx_far');
  // walk to 40 m from the lair
  await p.evaluate(() => { const L = G.lair, a = Math.atan2(G.P.pos.z - L.z, G.P.pos.x - L.x); G.P.pos.set(L.x + Math.cos(a) * 45, 0, L.z + Math.sin(a) * 45); G.P.pos.y = heightAt(G.P.pos.x, G.P.pos.z); });
  for (let i = 0; i < 12; i++) await o.ff(1);
  console.log('near lair', JSON.stringify(await st())); await shot('calx_near');
  await p.evaluate(() => { G.tod = 0.02; }); for (let i = 0; i < 6; i++) await o.ff(1);
  console.log('near lair night', JSON.stringify(await st())); await shot('calx_night');
  await p.evaluate(() => { applyTheme(null); }); for (let i = 0; i < 6; i++) await o.ff(1);
  console.log('no calamity', JSON.stringify(await st()));
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 5));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
