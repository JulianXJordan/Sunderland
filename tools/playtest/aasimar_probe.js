const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await o.ff(2);
  await p.evaluate(() => {
    const b = [...TOWNS.values()][0]; const t = b.t; G.P.pos.set(t.x + 6, heightAt(t.x + 6, t.z), t.z); G.P.yaw = Math.PI / 2; G.P.pitch = 0;
    window.__n = [];
    [['armorer', 'm', -1.2], ['armorer', 'f', 1.2], ['merchant', 'f', 0]].forEach(([role, sx, dz], i) => { addNpc(b, { id: 'aas-' + i, name: 'Aas ' + i, role, raceId: 'aasimar', sex: sx }, t.x + 3, t.z + dz, t.x + 6, t.z + dz); window.__n.push(b.npcs[b.npcs.length - 1] || (PF.npcQ && PF.npcQ[PF.npcQ.length - 1])); });
  });
  for (let i = 0; i < 12; i++) { await o.ff(0.5); await p.waitForTimeout(700); }
  const st = await p.evaluate(() => { const out = []; G.scene.traverse((c) => { if (c.name && /^rc_aasimar/.test(c.name)) { let vis = c.visible, q = c.parent; while (vis && q) { vis = q.visible; q = q.parent; } const v = []; c.traverse((x) => { if (x.isMesh) { let on = x.visible, q2 = x.parent; while (on && q2 && q2 !== c) { on = q2.visible; q2 = q2.parent; } v.push(rcPiece(x) + ':' + (on ? 'V' : 'h')); } }); const w = new THREE.Vector3(); c.getWorldPosition(w); out.push(c.name + ' rootVis=' + vis + ' at ' + w.x.toFixed(0) + ',' + w.z.toFixed(0) + ' ' + v.join(',')); } }); return out; });
  console.log(st.join('\n'));
  await p.evaluate(() => { const b = [...TOWNS.values()][0], t = b.t; G.P.pos.set(t.x + 7.5, heightAt(t.x + 7.5, t.z), t.z); G.P.yaw = Math.PI / 2 * -1 + Math.PI; G.P.pitch = 0.05; });
  await o.ff(0.3); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/aas4.png' }); await o.b.close();
})();
