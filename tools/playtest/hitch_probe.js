const drv = require('/tmp/pt/drv.js');
(async () => {
  const o = await drv(); const { p } = o;
  await p.evaluate(() => { const ci = CLASSES.findIndex((c) => c.n === 'Stormcaller'); startNewGame({ name: 'Hitch', raceI: 3, clsI: ci, seed: 'hitch' + (Date.now() % 1000) }); });
  await o.settle(); await o.ff(6);
  for (let i = 0; i < 30 && !(await p.evaluate(() => [...G.packs.values()].some((q) => !q.boss))); i++) await o.ff(3);
  await p.evaluate(() => { G.cutsOff = true; G.P.maxHp = G.P.hp = 1e6;
    const pk = [...G.packs.values()].filter((q) => !q.boss).sort((a, b) => Math.hypot(a.x - G.P.pos.x, a.z - G.P.pos.z) - Math.hypot(b.x - G.P.pos.x, b.z - G.P.pos.z))[0];
    G.P.pos.set(pk.x + 6, 0, pk.z); startEncounter(pk); });
  for (let i = 0; i < 20 && (await p.evaluate(() => G.state)) !== 'combat'; i++) await p.waitForTimeout(500);
  const log = await p.evaluate(async () => {
    const oadd = THREE.Object3D.prototype.add; window.__stk = new Map();
    THREE.Object3D.prototype.add = function (...a) { for (const m of a) { if (m && m.isMesh && m.material && m.material.type === 'MeshBasicMaterial' && m.material.map && !window.__stk.has(m.material.uuid)) window.__stk.set(m.material.uuid, (new Error().stack || '').split('\n').slice(2, 6).map((l) => l.trim().replace(/http:\/\/[^ ]*index.html:/, '')).join(' / ')); } return oadd.apply(this, a); };
    const R = G.renderer, out = []; let progs = R.info.programs.length;
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0;
    const rr = R.render.bind(R); let rt = 0; R.render = function (s, c) { const t0 = performance.now(); rr(s, c); rt += performance.now() - t0; };
    let fx0 = 0;
    for (let f = 0; f < 900; f++) {
      if (G.state === 'combat') {
        // aim at the nearest foe and fight like a player: skills on cooldown, otherwise basic attacks
        const e = G.enemies.filter((x) => !x.dead).sort((a, b) => a.pos.distanceTo(G.P.pos) - b.pos.distanceTo(G.P.pos))[0];
        if (e) { G.P.yaw = Math.atan2(-(e.pos.x - G.P.pos.x), -(e.pos.z - G.P.pos.z)); }
        if (f % 7 === 0) for (let i = 0; i < 4; i++) try { useSkill(i); } catch (x) {}
        if (f % 3 === 0) try { playerAttack(); } catch (x) {}
      }
      rt = 0; R.info.reset(); R.info.autoReset = false; const t0 = performance.now(); frame(lastT + 33.33); const ms = performance.now() - t0;
      const np = R.info.programs.length;
      if (ms > 1500) {
        const cam = G.camera.position, rows = [];
        G.scene.traverse((m) => { if (!(m.isMesh || m.isSprite || m.isPoints) || !m.visible) return; let v = m; while (v) { if (!v.visible) return; v = v.parent; } const M = m.material; if (!M || !(M.transparent || M.blending !== 1)) return;
          const wp = new THREE.Vector3(); m.getWorldPosition(wp); const ws = new THREE.Vector3(); m.getWorldScale(ws); const g = m.geometry; if (g && !g.boundingSphere) g.computeBoundingSphere(); const r = (g && g.boundingSphere ? g.boundingSphere.radius : 1) * Math.max(ws.x, ws.y, ws.z); const d = wp.distanceTo(cam);
          if (r / Math.max(d, 0.3) > 0.4) rows.push({ n: m.name || (m.parent && m.parent.name) || m.type, ud: Object.keys(m.userData || {}).join(','), mat: M.type, bl: M.blending, side: M.side, r: +r.toFixed(2), d: +d.toFixed(2), tris: g ? Math.round((g.index ? g.index.count : g.attributes.position.count) / 3) : 0, dt: M.depthTest, col: M.color && M.color.getHexString(), op: M.opacity && +M.opacity.toFixed(2) }); });
        const inf = R.info.render; const heavy = []; G.scene.traverse((m) => { if ((m.isMesh || m.isLine || m.isLineSegments || m.isPoints) && m.visible && m.geometry && m.geometry.attributes.position) { const c = m.geometry.attributes.position.count; if (c > 20000) heavy.push((m.name || m.type) + ':' + c + (m.parent ? '<' + (m.parent.name || m.parent.type) : '')); let nan = false; const a = m.geometry.attributes.position.array; for (let i = 0; i < Math.min(a.length, 300000); i++) if (a[i] !== a[i]) { nan = true; break; } if (nan) heavy.push('NaN:' + (m.name || m.type) + ':' + c + '<' + (m.parent && (m.parent.name || m.parent.type)) + ' mat ' + (m.material && m.material.type)); } });
        out.push({ f, info: { calls: inf.calls, tris: inf.triangles, pts: inf.points, lines: inf.lines }, heavy, slow: Math.round(ms), big: rows.slice(0, 3), nBig: rows.length, post: !!(G.post || G._post), pr: R.getPixelRatio() });
      }
      if (np !== progs || ms > 400) {
        const names = []; G.scene.traverse((m) => { if (m.isMesh && m.material && !m.material.__seen) { m.material.__seen = 1; } });
        const newP = new Set(R.info.programs.slice(progs)); const who = []; G.scene.traverse((m) => { const M = m.material; if (!M || Array.isArray(M)) return; const pr = R.properties.get(M); const prog = pr && (pr.currentProgram || pr.program); if (prog && newP.has(prog)) who.push((m.name || m.type) + '<' + (m.parent && (m.parent.name || m.parent.type)) + '<' + (m.parent && m.parent.parent && (m.parent.parent.name || m.parent.parent.type)) + ' vc' + M.vertexColors + ' map' + !!M.map + ' ud' + Object.keys(m.userData).join('/') + ' geoattrs ' + Object.keys(m.geometry.attributes).join('+') + ' geo ' + m.geometry.type + ' OWNER ' + (() => { let r = m; while (r.parent && r.parent !== G.combatGroup && r.parent !== G.scene && r.parent !== G.fxGroup) r = r.parent; const e = G.enemies.find((x) => x.mesh === r), a = G.allies.find((x) => x.mesh === r); return e ? 'enemy ' + e.name + ' wave' + G.waveI + ' t' + e.t.toFixed(1) : a ? 'ally ' + a.name + ' ' + a.kind : 'other ' + (r.name || r.type) + ' in ' + (r.parent && (r.parent === G.combatGroup ? 'combat' : r.parent === G.fxGroup ? 'fx' : 'scene')); })() + ' STACK ' + window.__stk.get(M.uuid)); });
        out.push({ who: who.slice(0, 6), progNames: R.info.programs.slice(progs).map((q) => q.name + ' | ' + String(q.cacheKey).slice(0, 260)), f, t: +(G.time).toFixed(1), ms: Math.round(ms), render: Math.round(rt), newPrograms: np - progs, state: G.state, foes: G.enemies.filter((x) => !x.dead).length, fx: (G.fx || []).length, last: (G._lastFx || '') });
        progs = np;
      }
      if ((G.state === 'explore' || G.state === 'victory') && f > 150) break; window.__f = f;
    }
    window.requestAnimationFrame = raf;
    return { cut: WARM.cut, shrunk: WARM.shrunk, stalls: WARM.log.length, warm: WARM.last, frames: window.__f, st: G.state, out: out.filter((x) => x.newPrograms), cls: G.P.ch.cls.n, fams: G.chapterInfo.fams.map((f) => f.name), progs: R.info.programs.length, lightsN: (() => { let n = 0; G.scene.traverse((o) => { if (o.isLight) n++; }); return n; })() };
  });
  console.log(JSON.stringify(log, null, 0).replace(/\},\{/g, '},\n{'));
  console.log(o.newErrs().slice(0, 5).join('\n'));
  await o.b.close();
})().catch((e) => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
