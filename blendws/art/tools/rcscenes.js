// realistic-character proof scenes for /home/claude/rt/shot_http.py. window.RC_LIST picks scenes (default all).
// Every model is placed in the nearest town square, our own camera, day (tod 0.42) or night (0.93).
(function () {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (f, ms) => { for (let t = 0; t < (ms || 8000); t += 100) { try { if (f()) return true; } catch (e) {} await sl(100); } return false; };
  const frames = async (n) => { for (let i = 0; i < (n || 30); i++) await new Promise((r) => requestAnimationFrame(() => r())); };
  const log = (s, o) => console.log('RCX ' + s + ' ' + JSON.stringify(o || {}));
  let CAM = null, SPAWN = [];
  { const rm = renderMain; renderMain = function () { if (CAM && G.camera) { G.camera.position.set(CAM[0], CAM[1], CAM[2]); G.camera.lookAt(CAM[3], CAM[4], CAM[5]); G.camera.updateMatrixWorld(); for (const c of G.camera.children) c.visible = false; } return rm.apply(this, arguments); };
    const tick = (now) => { for (const s of SPAWN) { try { animHuman(s.m, now / 1000, 0, 0.016); } catch (e) {} } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  function clear() { for (const s of SPAWN) G.scene.remove(s.m.g); SPAWN = []; }
  function town() {
    if (window.TOWN) return window.TOWN; let best = null; const c0x = Math.floor(window.HOME.x / CELL), c0z = Math.floor(window.HOME.z / CELL);
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const t = townInfo(c0x + i, c0z + j); if (!t) continue; const d = Math.hypot(t.x - window.HOME.x, t.z - window.HOME.z); if (!best || d < best[0]) best = [d, t]; }
    return (window.TOWN = best[1]);
  }
  // view: 0 front, 1 three-quarter, 2 back, 3 face front, 4 face 3/4
  async function sheet(o, tod, view, on) {
    clear(); setRealChars(on !== false); G.tod = tod; const t = town(), x = t.x + 1.5, z = t.z + 1.5, y = heightAt(x, z);
    const m = buildHumanoid(Object.assign({}, o)); m.g.position.set(x, y, z); m.g.rotation.y = 0; m.idle = 'stoic'; G.scene.add(m.g); SPAWN.push({ m });
    if (on !== false) { const t0 = performance.now(); while (!(m._rc && m._rc.on) && performance.now() - t0 < 90000) await new Promise((r) => requestAnimationFrame(r)); }
    const k = o.sc || 1, face = view >= 3, ang = [0, 0.75, Math.PI, 0, -0.6][view], d = face ? 1.05 * k : 2.9 * k;
    const cx = x + Math.sin(ang) * d, cz = z - Math.cos(ang) * d;
    // aim at the realistic head when there is one (races differ in height)
    await frames(12); m.g.updateMatrixWorld(true);
    let hy = y + 1.98 * k; try { if (face && m._rc && m._rc.on) { const v = new THREE.Vector3(); m._rc.inst.by.head.getWorldPosition(v); hy = v.y - 0.12; } } catch (e) {}
    CAM = face ? [cx, hy + 0.16, cz, x, hy + 0.12, z] : [cx, y + 1.45 * k, cz, x, y + 1.15 * k, z];
    G.P.pos.x = cx; G.P.pos.z = cz; G.P.pos.y = heightAt(cx, cz); await frames(30);
    const mats = []; try { if (view === 3) m._rc.inst.model.traverse((q) => { if (q.isMesh && q.visible) mats.push(rcPiece(q) + ':' + q.material.color.getHexString() + ':' + (q.material.map && q.material.map.image ? (q.material.map.image.width || 0) : '-') + ':' + (q.morphTargetInfluences ? q.morphTargetInfluences.map((x) => x.toFixed(2)).join('/') : '')); }); } catch (e) { mats.push('E' + e); }
    log('sheet', { rid: o.rid, sex: o.sex, view, tod, on: RC.on, rc: !!(m._rc && m._rc.on), kind: m._rc && m._rc.kind, err: RC.err, mats, hair: m._rc && m._rc.hair });
  }
  const S = window.SCENES = {
    async start() {
      G.cutsOff = true; SEL.name = 'Tester'; SEL.race = 0; SEL.cls = 1; SEL.seed = 'dunes';
      $('begin').disabled = false; $('begin').click(); await waitFor(() => G.state === 'explore', 30000); if (G.cut) endCut(); G.noEvents = true;
      for (const id of ['menu', 'dialog']) { const e = $(id); if (e) e.classList.add('hidden'); }
      spawnPack = function () {}; for (const e of G.enemies || []) e.dead = true;
      for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
      await waitFor(() => typeof GLBA === 'undefined' || GLBA.st === 'ready' || GLBA.st === 'off', 150000);
      G.P.inv = 1e9; window.HOME = { x: G.P.pos.x, z: G.P.pos.z }; const t = town();
      G.P.pos.x = t.x + 3; G.P.pos.z = t.z + 9; G.P.pos.y = heightAt(G.P.pos.x, G.P.pos.z);
      for (let i = 0; i < 30; i++) { updateChunks(G.P.pos.x, G.P.pos.z, 49); updateTowns(G.P.pos.x, G.P.pos.z); await frames(2); }
      log('start', { st: RC.st, town: t.key });
    },
  };
  const SKIN = { human: '#c8987a', highelf: '#ecd6bd', woodelf: '#c8a27a', darkelf: '#6d6a8f', dwarf: '#c98f6a', orc: '#6f9a5a', halfling: '#e2b58c', tiefling: '#b3475a', dragonborn: '#3f8f7a', goliath: '#a9b0b8', gnome: '#e0a98a', goblin: '#8bb04a', aasimar: '#f0d8c0', halfelf: '#dcb08a', halforc: '#9aa478', duergar: '#8e8e96', firbolg: '#8a9ab0', fey: '#d9a8e0', dhampir: '#ddd4dc', revenant: '#9aa4a8', emberkin: '#a8502e', undine: '#5fb4c8', shardborn: '#a8e0f0', beastkin: '#a07a50', felinari: '#c89a5a', kobold: '#b8603a', minotaur: '#6a4a32', saurian: '#6a8a42' };
  const SC = { highelf: 1.05, woodelf: 1.02, darkelf: 1, dwarf: 0.86, orc: 1.12, halfling: 0.76, human: 1, tiefling: 1.02, dragonborn: 1.12, goliath: 1.25, gnome: 0.74, goblin: 0.78, aasimar: 1.03, halfelf: 1.02, halforc: 1.05, duergar: 0.86, firbolg: 1.16, fey: 0.84, dhampir: 1.01, revenant: 1, emberkin: 1, undine: 1, shardborn: 1.05, beastkin: 1.02, felinari: 1, kobold: 0.78, minotaur: 1.2, saurian: 1.04 };
  for (const rid in SKIN) for (const sx of ['m', 'f']) {
    const o = { rid, sex: sx, name: rid + ' ' + sx, skin: SKIN[rid], cloth: '#5a4a3a', hairCol: '#4a3222', weapon: 'sword', sc: SC[rid], body: 0, gear: { torso: { t: 1, c: '#5a3a24', q: 2, n: 'Studded Coat' } } };
    // the plain set (linen tunic, trousers, belt) is the default look; the coat set gets one view
    const p = { ...o, gear: null, weapon: null, name: rid + ' townsfolk ' + sx }, k = 'P_' + rid + '_' + sx + '_';
    for (let v = 0; v < 3; v++) S[k + v] = () => sheet(p, 0.42, v, true);
    S[k + 'face_0'] = () => sheet(p, 0.42, 3, true); S[k + 'face_3'] = () => sheet(p, 0.42, 4, true);
    S[k + 'night_1'] = () => sheet(p, 0.93, 1, true); S[k + 'plain_1'] = () => sheet(o, 0.42, 1, true); S[k + 'proc_0'] = () => sheet(p, 0.42, 0, false);
  }
  async function crowd(on) {
    clear(); setRealChars(on); G.tod = 0.42; const t = town(); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const R = ['highelf', 'woodelf', 'darkelf', 'dwarf', 'orc', 'halfling', 'human'];
    for (let i = 0; i < 20; i++) {
      const a = rnd() * 6.28, r = 4 + rnd() * 16, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r, rid = R[i % R.length];
      const m = buildHumanoid({ rid, sex: i % 2 ? 'f' : 'm', name: 'Folk ' + i, skin: SKIN[rid], cloth: '#6a5a48', sc: SC[rid], gear: i % 3 ? null : { torso: { t: 1, c: '#5a3a24', q: 1 } } });
      m.g.position.set(x, heightAt(x, z), z); m.g.rotation.y = rnd() * 6.28; G.scene.add(m.g); SPAWN.push({ m });
    }
    CAM = [t.x, heightAt(t.x, t.z) + 1.7, t.z + 14, t.x, heightAt(t.x, t.z) + 1.2, t.z]; await frames(240);
    const inf = G.renderer.info.render; let calls = 0, tris = 0, n = 16; const t0 = performance.now();
    for (let i = 0; i < n; i++) { await frames(1); calls += inf.calls; tris += inf.triangles; }
    log(on ? 'crowd_on' : 'crowd_off', { calls: Math.round(calls / n), tris: Math.round(tris / n), ms: Math.round((performance.now() - t0) / n), act: RC.stats.act, err: RC.err });
  }
  S.crowd_on = () => crowd(true); S.crowd_off = () => crowd(false);
  window.SCENE_LIST = window.RC_LIST || Object.keys(S);
})();
