// follow-up probe: (a) fists framing, (b) townsfolk taking race bodies during the opening film, (c) IK-path arm angles with clips off
const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o; const fs = require('fs');
  console.log('build', await p.evaluate(() => JSON.stringify(window.SUNDER_BUILD)));
  // (b) the opening film: start a new game and watch candidacy while the chapter cut plays
  await p.evaluate(() => { setRealChars && setRealChars(true); startNewGame({ name: 'Cine', raceI: 0, clsI: 0, seed: 'cineprobe' }); });
  let film = [];
  for (let i = 0; i < 40; i++) {
    await o.ff(0.5); await p.waitForTimeout(350);
    const r = await p.evaluate(() => { let town = 0, rc = 0; for (const [, b] of TOWNS) for (const q of b.npcs || []) { if (!q.mesh || q.gone) continue; town++; if (q.mesh._rc && q.mesh._rc.on) rc++; } return { cut: !!G.cut, town, rc, act: RC.act.size }; });
    if (r.cut) film.push(r); if (!r.cut && film.length) break;
  }
  const mid = film[Math.floor(film.length / 2)] || {}, last = film[film.length - 1] || {};
  console.log('(b) during the film:', film.length, 'samples; mid', JSON.stringify(mid), 'last', JSON.stringify(last));
  await p.evaluate(() => { try { if (G.cut && typeof endCut === 'function') endCut(); } catch (e) {} G.cut = null; });
  await o.ff(2);
  // (c) IK path: clips off, sample standing townsfolk arm angles over 3 s
  const ik = await p.evaluate(() => {
    AN.st = 3; const out = []; const v = new THREE.Vector3(), w = new THREE.Vector3(), x = new THREE.Vector3();
    const L = [...RC.act].filter((m) => m._rc && m._rc.inst && !m.parts.wp);
    const stats = L.map((m) => ({ kind: m._rc.kind, st: m.stance || (m.userData && m.userData.stance) || '', up: 0, bendMin: 180 }));
    for (let f = 0; f < 90; f++) {
      G.time += 1 / 30; updateExplore(1 / 30); try { rcSelect(); } catch (e) {}
      L.forEach((m, i) => {
        const B = m._rc.inst.by; if (!m._rc.on) return;
        for (const s of ['L', 'R']) {
          B['uarm' + s].getWorldPosition(v); B['farm' + s].getWorldPosition(w); B['hand' + s].getWorldPosition(x);
          const ua = w.clone().sub(v).normalize(), fa = x.clone().sub(w).normalize();
          const fromDown = Math.acos(Math.max(-1, Math.min(1, -ua.y))) * 57.3, bend = Math.acos(Math.max(-1, Math.min(1, ua.dot(fa)))) * 57.3;
          stats[i].up = Math.max(stats[i].up, fromDown); if (fromDown > 50) stats[i].bendMin = Math.min(stats[i].bendMin, bend);
        }
      });
    }
    AN.st = 2;
    return stats.map((q) => q.kind + ' up≤' + q.up.toFixed(0) + '°' + (q.bendMin < 180 ? ' (elbow ≥' + q.bendMin.toFixed(0) + '° when raised)' : ''));
  });
  console.log('(c) IK path, clips off:', ik.join(' | '));
  // (a) fists framing: reclass to fists, project both fists at idle and mid-punch
  const fx = await p.evaluate(() => {
    const cls0 = G.P.ch.cls; G.P.ch.cls = Object.assign({}, cls0, { weapon: 'fists', n: '__fp' }); G.P.ch.weapon = null; buildViewmodel();
    const proj = (lx, ly, lz) => { const v = G.vm.localToWorld(new THREE.Vector3(lx, ly, lz)).project(G.camera); return [+((v.x + 1) * 50).toFixed(0), +((v.y + 1) * 50).toFixed(0)]; };
    const rad = (lx, ly, lz, r) => { const c = G.vm.localToWorld(new THREE.Vector3(lx, ly, lz)), e = c.clone().add(new THREE.Vector3(0, -r, 0)); return +(((e.project(G.camera).y + 1) * 50)).toFixed(0); };
    const out = {};
    for (const [nm, sw, gd] of [['idle', 0, false], ['mid-punch', 0.5, false], ['guard', 0, true]]) {
      G.P.guard = gd; G.P.swingMax = 0.38; G.P.swing = sw ? 0.38 * (1 - sw) : 0; for (let i = 0; i < 40; i++) updateViewmodel(0.1); G.vm.updateMatrixWorld(true);
      out[nm] = { mainFist_xy_pct: proj(0, -0.1, -0.14), mainBottom_pct: rad(0, -0.1, -0.14, 0.12), offFist_xy_pct: proj(-0.8, 0, -0.05), offBottom_pct: rad(-0.8, 0, -0.05, 0.11) };
    }
    G.P.guard = false; G.P.swing = 0; for (let i = 0; i < 40; i++) updateViewmodel(0.1); G.renderer.render(G.scene, G.camera);
    const d = G.renderer.domElement.toDataURL('image/jpeg', 0.8); G.P.ch.cls = cls0; buildViewmodel(); return [out, d];
  });
  fs.writeFileSync('/tmp/pt/fists_after.jpg', Buffer.from(fx[1].split(',')[1], 'base64'));
  console.log('(a) fists, % of screen (x from left, y from bottom):', JSON.stringify(fx[0]));
  console.log('errors', o.newErrs().filter((e) => !/computeBoundingSphere/.test(e)).slice(0, 4));
  process.exit(0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
