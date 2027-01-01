// ======================= shader warm-up: no multi-second freezes mid-fight (Julian's recording, Dec 26) =======================
// On a phone, the first time anything is drawn with a new material setup the graphics driver must compile a shader for it,
// and the game stops dead until it is done — seconds, on some Android GPUs. In a fight that happened when the second wave's
// monsters arrived and when the first lightning, shock or impact effects went off. Now, while the screen is still black from
// the fight's fade-in, the game builds a stand-in of every kind of foe in every wave of the fight plus a sample of every
// element's effects, compiles them all at once, and throws the stand-ins away. Already-compiled shaders cost nothing.
// A small stall log (Settings → "Stalls") records any frame that still takes over 0.7 s, so a stall can be pinned down.
// effects that would fill the whole screen: a burst or bolt segment spawned on top of the camera is dropped or shrunk.
// (the recording showed two screen-filling white flashes from the hero's own lightning right before each freeze)
const WARM = { done: new Set(), els: ['fire', 'frost', 'storm', 'earth', 'shadow', 'void', 'radiant', 'venom', 'blood', 'tide', 'steel'], log: [] };
function gpuWarm(why) {
  const R = G.renderer, cam = G.camera; if (!R || !R.compile || !cam || !G.scene) return 0;
  const t0 = performance.now(), p0 = R.info.programs ? R.info.programs.length : 0;
  const rack = new THREE.Group(); rack.name = 'warm-rack';
  // put the rack in front of the camera, so anything that is culled or sorted by distance still behaves as in play
  const fw = new THREE.Vector3(0, 0, -6); if (fw.applyQuaternion && cam.quaternion) fw.applyQuaternion(cam.quaternion); rack.position.set(cam.position.x + fw.x, cam.position.y + fw.y, cam.position.z + fw.z);
  G.scene.add(rack);
  const add = (m, x) => { if (!m) return; m.position.set(x, 0, 0); m.visible = true; rack.add(m); };
  let x = 0;
  // 1. every kind of foe in this fight, as a plain model (no stats, no side effects); an elite tint too
  const fams = new Map(), heroes = [];
  for (const w of G.waves || []) for (const s of w || []) { if (s.hero) { if (heroes.length < 3 && !heroes.some((h) => h.fid === s.hero.fid && h.cls === s.hero.cls)) heroes.push(s.hero); } else if (s.fam) { const k = (s.fam.id || s.fam.name) + (s.elite || s.boss ? '*' : ''); if (!fams.has(k)) fams.set(k, s); } }
  for (const s of fams.values()) { try { const m = buildMonster(s.fam, s.colossal ? 2.6 : 1, new RNG((s.fam.seed | 0) + (s.k || 0))); if ((s.elite || s.boss) && m.mats) tintModel(m, 0x401a10); add(m.g, x += 2); } catch (e) { if (G.dbg) console.log('warm fam', e); } }
  for (const ch of heroes) { try { const m = buildHumanoid(facLook(ch, ch.dark)); add(m.g || m, x += 2); } catch (e) { if (G.dbg) console.log('warm hero', e); } }
  try { add(makeBar(1.1, 0xe04a4a), x += 1); add(makeBar(2.2, 0xb04aff), x += 1); } catch (e) {}
  // 2. a sample of every element's impact, its projectile and the generic bursts; these are real particles, removed below
  const nV = G.vfx ? G.vfx.length : 0, nF = G.fxGroup ? G.fxGroup.children.length : 0;
  const at = { x: rack.position.x, y: rack.position.y, z: rack.position.z };
  for (const el of WARM.els) {
    try { impactFx(el, at, true); } catch (e) {}
    for (const kind of ['bolt', 'orb', 'arrow']) try { const pm = projModel(el, kind, 1); if (pm) add(pm, x += 0.5); } catch (e) {}
  }
  try { impactFx('steel', at, false, 'ball'); impactFx('steel', at, false, 'arrow'); } catch (e) {}
  try { if (typeof fxBurst === 'function') fxBurst(at, 0xffffff, 6, 3); if (typeof fxRing === 'function') fxRing(at, 1.5, 0xffffff, 0.3); } catch (e) {}
  // keepers: the fading particle materials are made and disposed per particle, and three.js deletes a shader once nothing uses it,
  // so between bursts it was being rebuilt over and over. Two materials that are never disposed keep those shaders alive.
  if (!WARM.keep) WARM.keep = [false, true].map((addv) => { const o = { color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }; if (addv) o.blending = THREE.AdditiveBlending; return new THREE.MeshBasicMaterial(o); });
  for (const km of WARM.keep) add(new THREE.Mesh(GEO.box || new THREE.BoxGeometry(1, 1, 1), km), x += 0.3);
  try { add(new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), blobMat()), x += 1); } catch (e) {}
  // 3. compile everything now (the whole scene: arena, party, foes, effects, stand-ins)
  try { R.compile(G.scene, cam); } catch (e) { if (G.dbg) console.log('warm compile', e); }
  // 4. clear the stand-ins and the sample particles
  G.scene.remove(rack);
  try { if (G.vfx && G.vfx.length > nV) { for (const v of G.vfx.splice(nV)) { G.fxGroup.remove(v.m); if (v.own && v.m.material.dispose) v.m.material.dispose(); } } } catch (e) {}
  try { if (G.fxGroup) while (G.fxGroup.children.length > nF) G.fxGroup.remove(G.fxGroup.children[G.fxGroup.children.length - 1]); } catch (e) {}
  const ms = Math.round(performance.now() - t0), np = (R.info.programs ? R.info.programs.length : 0) - p0;
  WARM.last = { why, ms, np, foes: fams.size + heroes.length };
  return np;
}
{
  const ba = beginArena;
  beginArena = function () {
    const r = ba.apply(this, arguments);
    try { if (G.state === 'combat') gpuWarm('arena'); } catch (e) { if (G.dbg) console.log(e); }
    return r;
  };
}
// a later wave or a summoned foe whose kind was not in the plan: compile it the moment it is made, before its first draw
{
  const sw = spawnWave;
  spawnWave = function () {
    const r = sw.apply(this, arguments);
    try { const R = G.renderer; if (R && R.compile) R.compile(G.scene, G.camera); } catch (e) {}
    return r;
  };
}
// ----- stall log -----
{
  const fr = frame; let last = 0;
  frame = function (ts) {
    const R = G.renderer, p0 = R && R.info && R.info.programs ? R.info.programs.length : 0, t0 = performance.now();
    fr.apply(this, arguments);
    const now = performance.now(), gap = last ? now - last : 0; last = now;
    if (gap > 700 && G.P && (G.state === 'combat' || G.state === 'explore')) {
      const np = (R && R.info && R.info.programs ? R.info.programs.length : 0) - p0;
      const inf = R && R.info && R.info.render; WARM.log.push({ at: new Date().toTimeString().slice(0, 8), s: +(gap / 1000).toFixed(1), work: Math.round(now - t0), np, calls: inf && inf.calls, tris: inf && inf.triangles, st: G.state, foes: (G.enemies || []).filter((e) => !e.dead).length, vfx: (G.vfx || []).length, gfx: G.gfx });
      if (WARM.log.length > 12) WARM.log.shift();
    }
  };
}
{
  const os = openSettings;
  openSettings = function () {
    os.apply(this, arguments);
    try {
      const box = $('ttset').querySelector('.box'), done = $('stdone'); if (!box || !done) return;
      const L = WARM.log, w = WARM.last;
      const txt = L.length ? L.slice(-5).map((h) => h.at + ' — ' + h.s + 's (' + h.st + ', ' + h.foes + ' foes' + (h.np ? ', ' + h.np + ' new shaders' : '') + ', game ' + h.work + ' ms, ' + h.calls + ' draws, ' + h.vfx + ' fx)').join('<br>') : 'None this session.';
      const row = document.createElement('div'); row.className = 'rw'; row.style.cssText = 'display:block;font-size:12px;opacity:.75;line-height:1.5';
      const B = window.SUNDER_BUILD; row.innerHTML = (B ? '<span>Build</span><div>' + B.git + ' · source ' + B.src + ' · ' + B.at + '</div>' : '') + '<span>Stalls</span><div>' + txt + (w ? '<br>Last fight warm-up: ' + w.np + ' shaders in ' + w.ms + ' ms' : '') + '</div>';
      done.parentNode.parentNode.insertBefore(row, done.parentNode);
    } catch (e) {}
  };
}

{
  const vp = vpart;
  vpart = function (m, o) {
    try {
      const cam = G.camera && G.camera.position;
      if (cam && m && m.position && o && (o.add || o.fadeOp)) {
        const d = Math.hypot(m.position.x - cam.x, m.position.y - cam.y, m.position.z - cam.z), g = 1 + (o.grow || 0), rad = Math.max(m.scale.x, m.scale.y, m.scale.z) * g;
        if (d < 0.9) { WARM.cut = (WARM.cut || 0) + 1; return; } // never added: its material is the shared cached one, nothing to free
        const mn = Math.min(m.scale.x, m.scale.y, m.scale.z), round = mn > 0 && rad / g / mn < 2; // bursts, not bolt segments
        if (round && rad > d - 0.35) { const k = Math.max(0.15, (d - 0.35) / rad); m.scale.set(m.scale.x * k, m.scale.y * k, m.scale.z * k); WARM.shrunk = (WARM.shrunk || 0) + 1; }
      }
    } catch (e) {}
    return vp.apply(this, arguments);
  };
}
