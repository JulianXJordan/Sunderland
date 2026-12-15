// ---------- the open sea: great oceans, swell you can see and feel, wind in the sails, weather, life and things adrift ----------
// Wind blows from a slowly wandering direction; running before it is fastest, beating into it slowest. Sea state drifts
// between calm, a fresh breeze and storms. A wave patch (the same waves the ship rides) follows the camera while you sail.
const SEA = { wa: 0.7, ws: 0.6, st: 1, stT: 0, wT: 0, A: 0.8, life: [], spawn: {}, region: '', inited: false };
const SEA_REGIONS = list('the Gloaming Sea,the Drowned Expanse,the Saltgrave,the Sea of Lanterns,the Whalesong Deep,the Ashen Main,the Glass Reach,the Weeping Sound,the Mariner’s Grave,the Silver Wastes,the Thousand Tides,the Bitter Deep,the Corsair’s Run,the Moonwake,the Long Dark Water,the Kraken’s Cradle');
const SEA_STATE = [{ n: 'calm', A: 0.35, fog: 1300 }, { n: 'a fresh breeze', A: 0.85, fog: 1050 }, { n: 'a storm', A: 2.1, fog: 430 }];
const SEAK = [[0.0898, 0.938, 0.55], [0.1653, 1.273, 0.3], [0.3307, 1.8, 0.15]];
function seaDirs() { const c = Math.cos(SEA.wa), s = Math.sin(SEA.wa); return [[c, s], [c * 0.8 - s * 0.6, c * 0.6 + s * 0.8], [c * 0.5 + s * 0.866, -c * 0.866 + s * 0.5]]; }
function seaWave(x, z) { // [height, dh/dx, dh/dz] — the same sum the water shader draws
  const D = seaDirs(), t = G.time || 0, A = SEA.A; let h = 0, gx = 0, gz = 0;
  for (let i = 0; i < 3; i++) { const [k, w, c] = SEAK[i], a = (D[i][0] * x + D[i][1] * z) * k + t * w; h += c * Math.sin(a); const g = c * k * Math.cos(a); gx += g * D[i][0]; gz += g * D[i][1]; }
  return [h * A, gx * A, gz * A];
}
function seaRegion(x, z) { const k = Math.floor(x / 2400) + ',' + Math.floor(z / 2400); return SEA_REGIONS[hashStr(WORLD_SEED + '|searegion|' + k) % SEA_REGIONS.length]; }
// sail speed: wind on the quarter or behind is best; into the wind is slow
function seaTop(s, full) {
  const [fx, fz] = fwdOf(s.yaw), c = fx * Math.cos(SEA.wa) + fz * Math.sin(SEA.wa), k = 0.5 + 0.5 * Math.pow(Math.max(0, c * 0.5 + 0.5), 0.75);
  return Math.min(38, 27 * k * (0.8 + 0.4 * SEA.ws) * (SEA.st === 2 ? 0.85 : 1) * (full ? 1.28 : 1));
}
// the hull rides the swell: heave, pitch and roll from the waves under bow, stern and beam
function seaPose(s, turn, dt) {
  const [fx, fz] = fwdOf(s.yaw), lx = -fz, lz = fx, H = (x, z) => seaWave(x, z)[0];
  const hb = H(s.x + fx * 7, s.z + fz * 7), hs = H(s.x - fx * 7, s.z - fz * 7), hp = H(s.x + lx * 3, s.z + lz * 3), hst = H(s.x - lx * 3, s.z - lz * 3);
  const y = WL - 0.25 + (hb + hs + hp + hst) / 4, pitch = Math.atan2(hb - hs, 14), roll = Math.atan2(hp - hst, 6) - turn * 0.04 * Math.min(1, Math.abs(s.v) / 8);
  const k = Math.min(1, dt * 4); s.py = s.py === undefined ? y : lerp(s.py, y, k); s.pp = lerp(s.pp || 0, pitch, k); s.pr = lerp(s.pr || 0, roll, k);
  s.g.rotation.order = 'YXZ'; s.g.position.set(s.x, s.py, s.z); s.g.rotation.set(-s.pp * 0.8, s.yaw, s.pr * 0.8);
  if (SEA.A > 1.2 && Math.abs(s.v) > 4 && hb - s.py > 0.6 && Math.random() < dt * 3) { fxBurst({ x: s.x + fx * 8, y: s.py + 1.5, z: s.z + fz * 8 }, 0xe8f4f8, 10, 6); if (Math.random() < 0.3) sfx('splash'); }
}
// ----- the wave patch -----
function seaV2() { return typeof THREE.Vector2 === 'function' ? new THREE.Vector2(0, 0) : { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; return this; } }; }
function seaPatch() {
  if (SEA.patch) return SEA.patch;
  const U = { uT: { value: 0 }, uA: { value: 0.5 }, uDir: { value: seaV2() }, uC: { value: seaV2() }, uFoam: { value: 0.5 } }; SEA.U = U;
  const col = G.water && G.water.material && G.water.material.color ? G.water.material.color.clone() : new THREE.Color(0x2f6f8a);
  const m = typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial({ color: col.multiplyScalar ? col.multiplyScalar(0.8) : col, roughness: 0.22, metalness: 0.12 }) : new THREE.MeshLambertMaterial({ color: 0x245a70 });
  const GLSL = 'uniform float uT; uniform float uA; uniform vec2 uDir; uniform vec2 uC; uniform float uFoam; varying float vSeaH;\n' +
    'vec3 seaW(vec2 p){ vec2 d1=uDir; vec2 d2=vec2(uDir.x*0.8-uDir.y*0.6,uDir.x*0.6+uDir.y*0.8); vec2 d3=vec2(uDir.x*0.5+uDir.y*0.866,-uDir.x*0.866+uDir.y*0.5);' +
    'float a1=dot(d1,p)*0.0898+uT*0.938, a2=dot(d2,p)*0.1653+uT*1.273, a3=dot(d3,p)*0.3307+uT*1.8;' +
    'float h=uA*(0.55*sin(a1)+0.3*sin(a2)+0.15*sin(a3)); vec2 g=uA*(0.55*0.0898*cos(a1)*d1+0.3*0.1653*cos(a2)*d2+0.15*0.3307*cos(a3)*d3); return vec3(h,g); }\n';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <beginnormal_vertex>', 'vec4 swp = modelMatrix * vec4(position, 1.0); float sfd = 1.0 - smoothstep(150.0, 198.0, length(swp.xz - uC)); vec3 sw = seaW(swp.xz) * sfd; vSeaH = sw.x;\nvec3 objectNormal = normalize(vec3(-sw.y, sw.z, 1.0));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, position.y, position.z + sw.x);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFoam; varying float vSeaH;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 0.95), smoothstep(uFoam, uFoam + 0.7, vSeaH) * 0.75);');
  };
  m.customProgramCacheKey = () => 'seapatch';
  const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 100, 100), m); p.rotation.x = -Math.PI / 2; p.position.y = WL; p.frustumCulled = false; p.visible = false; p.userData.noShadow = true;
  G.world.add(p); SEA.patch = p; return p;
}
// ----- wind, weather and regions -----
function seaWeather(dt) {
  SEA.wT -= dt; if (SEA.wT <= 0) { SEA.wT = 40 + Math.random() * 50; SEA.waT = SEA.wa + (Math.random() - 0.5) * 1.6; SEA.wsT = 0.3 + Math.random() * 0.7; }
  if (SEA.waT !== undefined) { SEA.wa = lerp(SEA.wa, SEA.waT, Math.min(1, dt * 0.05)); SEA.ws = lerp(SEA.ws, SEA.wsT, Math.min(1, dt * 0.05)); }
  SEA.stT -= dt;
  if (SEA.stT <= 0) {
    const r = Math.random(), was = SEA.st; SEA.st = r < 0.35 ? 0 : r < 0.8 ? 1 : 2; SEA.stT = SEA.st === 2 ? 70 + Math.random() * 60 : 80 + Math.random() * 80;
    if (SEA.st === 2 && was !== 2) { G.wx = { type: 'storm', t: SEA.stT, cur: 0, bolt: 3 }; banner('A storm rises', 'over ' + (SEA.region || 'the open sea') + '. Hold your course — the swell is huge.', 3600); }
    else if (was === 2) { G.wx = { type: 'clear', t: 120, cur: 0, bolt: 5 }; toast('The storm blows itself out.'); }
  }
  let A = SEA_STATE[SEA.st].A * (0.75 + 0.5 * SEA.ws);
  const s = G.sail; if (s) { const dep = WL - heightAt(s.x, s.z); A *= clamp(dep / 10, 0.3, 1); }
  SEA.A = lerp(SEA.A, A, Math.min(1, dt * 0.3));
}
// ----- life and things adrift -----
let SEA_GEO = null;
function seaGeo() {
  if (SEA_GEO) return SEA_GEO;
  const mk = (items) => { const g = new THREE.Group(); g.add(propMesh(items)); return g; }, P_ = (L, geo, x, y, z, sx, sy, sz, c, rx, ry, rz) => L.push({ geo, m: mat(x, y, z, sx, sy, sz, rx || 0, ry || 0, rz || 0), c: C(c) });
  SEA_GEO = {
    dolphin: () => { const L = []; P_(L, GEO.sph, 0, 0, 0, 0.8, 0.7, 2.6, '#6a7a84'); P_(L, GEO.cone4, 0, 0.55, 0.2, 0.15, 0.6, 0.5, '#5a6a74', -0.4, 0, 0); P_(L, GEO.box, 0, 0, 1.4, 1.2, 0.08, 0.4, '#5a6a74'); P_(L, GEO.sph, 0, -0.1, -1.3, 0.4, 0.3, 0.7, '#8a9aa0'); return mk(L); },
    whale: () => { const L = []; P_(L, GEO.sph, 0, 0, 0, 7, 5.5, 26, '#2a3038'); P_(L, GEO.sph, 0, -1.2, -9, 5.5, 4, 9, '#3a4048'); P_(L, GEO.box, 0, 0.4, 14, 9, 0.6, 3, '#22282e'); P_(L, GEO.cone4, 0, 2.6, 6, 0.5, 2, 1.6, '#22282e', -0.5, 0, 0); return mk(L); },
    gull: () => { const L = []; P_(L, GEO.box, -0.5, 0, 0, 1, 0.05, 0.3, '#e8e8e0', 0, 0, 0.3); P_(L, GEO.box, 0.5, 0, 0, 1, 0.05, 0.3, '#e8e8e0', 0, 0, -0.3); P_(L, GEO.sph, 0, 0, 0, 0.18, 0.18, 0.5, '#f0f0e8'); return mk(L); },
    crate: () => { const L = []; P_(L, GEO.box, 0, 0.2, 0, 1.3, 1.1, 1.3, '#8a6a40', 0.1, 0.4, 0.05); return mk(L); },
    barrel: () => { const L = []; P_(L, GEO.cyl8, 0, 0.1, 0, 0.9, 1.3, 0.9, '#7a5432', 1.4, 0.3, 0); return mk(L); },
    bottle: () => { const L = []; P_(L, GEO.cyl8, 0, 0.1, 0, 0.25, 0.7, 0.25, '#4a8a6a', 1.2, 0, 0); const g = mk(L); const gl = mkMesh(GEO.sph, 0xffffff, 0.5, 0.5, 0.5, 0, 0.3, 0, null, '#bfffe0'); g.add(gl); return g; },
    raft: () => { const L = []; for (let i = 0; i < 5; i++) P_(L, GEO.cyl8, (i - 2) * 0.55, 0.1, 0, 0.5, 3, 0.5, '#6a5038', Math.PI / 2, 0, 0); P_(L, GEO.cyl8, 0.6, 1.3, 0, 0.1, 2.6, 0.1, '#4a3a28'); P_(L, GEO.box, 0.6, 2.2, 0.5, 0.05, 1, 1.1, '#b8a888'); const g = mk(L); try { const m = buildHumanoid({ skin: '#c8a888', cloth: '#6a5a4a', sc: 1, rid: 'human', armor: false }); m.g.position.set(-0.4, 0.3, 0); m.g.scale.setScalar(0.95); g.add(m.g); g.userData.who = m; } catch (e) {} return g; },
  };
  return SEA_GEO;
}
function seaAdd(kind, x, z, o) { const g = seaGeo()[kind](); g.position.set(x, WL, z); G.world.add(g); const e = Object.assign({ kind, g, x, z, t: 0, ph: Math.random() * TAU }, o || {}); SEA.life.push(e); return e; }
function seaClear() { for (const e of SEA.life) if (e.g.parent) e.g.parent.remove(e.g); SEA.life = []; }
function seaLife(dt) {
  const s = G.sail, [fx, fz] = fwdOf(s.yaw), lx = -fz, lz = fx, deep = oceanRaw(s.x, s.z) > 0.25, Sp = SEA.spawn;
  for (const k of ['pod', 'whale', 'drift', 'gull']) Sp[k] = (Sp[k] === undefined ? 6 + Math.random() * 10 : Sp[k]) - dt;
  const ahead = (d, spread) => { const a = (Math.random() - 0.5) * spread, c = Math.cos(a), sn = Math.sin(a); return [s.x + (fx * c - lx * sn) * d, s.z + (fz * c - lz * sn) * d]; };
  if (Sp.gull <= 0 && SEA.life.filter((e) => e.kind === 'gull').length < 3) { Sp.gull = 3; seaAdd('gull', s.x, s.z, { r: 14 + Math.random() * 10, h: 13 + Math.random() * 6, spd: 0.5 + Math.random() * 0.3, life: 1e9 }); }
  if (Sp.pod <= 0) { Sp.pod = 45 + Math.random() * 40; if (SEA.st < 2) { const side = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < 4; i++) seaAdd('dolphin', s.x + lx * side * (14 + i * 3) - fx * (10 + i * 4), s.z + lz * side * (14 + i * 3) - fz * (10 + i * 4), { side, off: 14 + i * 3, back: 10 + i * 4 - 18, life: 14 + Math.random() * 4, pod: true }); toast('Dolphins race alongside the ship.'); } }
  if (Sp.whale <= 0) { Sp.whale = 80 + Math.random() * 70; if (deep) { const [x, z] = ahead(150 + Math.random() * 80, 2.2); seaAdd('whale', x, z, { yaw: Math.random() * TAU, life: 16 }); } }
  if (Sp.drift <= 0) {
    Sp.drift = 22 + Math.random() * 20; const r = Math.random(), [x, z] = ahead(140 + Math.random() * 80, 1.3);
    if (heightAt(x, z) < WL - 1.5) seaAdd(r < 0.55 ? 'crate' : r < 0.8 ? 'barrel' : r < 0.93 ? 'bottle' : 'raft', x, z, { life: 160 });
  }
  for (let i = SEA.life.length - 1; i >= 0; i--) {
    const e = SEA.life[i]; e.t += dt;
    const far = Math.hypot(e.x - s.x, e.z - s.z);
    if (e.t > e.life || far > 520) { if (e.g.parent) e.g.parent.remove(e.g); SEA.life.splice(i, 1); continue; }
    if (e.kind === 'gull') { const a = G.time * e.spd + e.ph; e.x = s.x + Math.cos(a) * e.r; e.z = s.z + Math.sin(a) * e.r; e.g.position.set(e.x, WL + e.h + Math.sin(G.time * 2 + e.ph), e.z); e.g.rotation.set(0, -a, Math.sin(G.time * 6 + e.ph) * 0.3); continue; }
    if (e.kind === 'dolphin') {
      e.x = s.x + lx * e.side * e.off + fx * (-e.back + Math.sin(e.t * 0.6) * 3); e.z = s.z + lz * e.side * e.off + fz * (-e.back + Math.sin(e.t * 0.6) * 3);
      const ph = (e.t * 1.6 + e.ph) % TAU, y = Math.sin(ph) * 2.2 - 0.6; e.g.position.set(e.x, WL + y + seaWave(e.x, e.z)[0], e.z); e.g.rotation.set(-Math.cos(ph) * 0.7, s.yaw + Math.PI, 0); e.g.visible = y > -1.3;
      if (Math.abs(y + 0.6) < 0.2 && Math.random() < 0.3) fxBurst({ x: e.x, y: WL + 0.3, z: e.z }, 0xe8f4f8, 5, 3);
      continue;
    }
    if (e.kind === 'whale') {
      const k = e.t / e.life, y = Math.sin(k * Math.PI) * 6 - 5.5; e.x += Math.sin(e.yaw) * dt * 4; e.z += Math.cos(e.yaw) * dt * 4;
      e.g.position.set(e.x, WL + y, e.z); e.g.rotation.set(-Math.cos(k * Math.PI) * 0.25, e.yaw, 0);
      if (e.spout === 1 && k > 0.45) { e.spout = 2; fxBurst({ x: e.x, y: WL + 7, z: e.z }, 0xf0f8ff, 18, 8); }
      if (!e.spout && k > 0.35) { e.spout = 1; fxBurst({ x: e.x, y: WL + 6, z: e.z }, 0xf0f8ff, 24, 9); toast('A whale breaches off the ' + (lx * (e.x - s.x) + lz * (e.z - s.z) > 0 ? 'starboard' : 'port') + ' bow.'); }
      continue;
    }
    // flotsam bobs on the swell and is picked up by sailing over it
    const w = seaWave(e.x, e.z); e.g.position.set(e.x, WL + w[0] - 0.1, e.z); e.g.rotation.set(w[2] * 0.6, e.ph + e.t * 0.1, -w[1] * 0.6);
    if (e.g.userData.who) try { animateModel(e.g.userData.who, G.time + e.ph, 0, dt); } catch (er) {}
    if (far < 10) { seaPickup(e); if (e.g.parent) e.g.parent.remove(e.g); SEA.life.splice(i, 1); }
  }
}
function seaPickup(e) {
  const P = G.P, lv = P.ch.level || 1, rng = new RNG((Date.now() & 0xffffff) + e.ph);
  sfx('pick'); fxBurst({ x: e.x, y: WL + 1, z: e.z }, 0xffe0a0, 12, 5);
  if (e.kind === 'crate' || e.kind === 'barrel') {
    const g = Math.round((20 + lv * 3) * rng.range(0.7, 1.6)); G.gold += g;
    if (rng.chance(0.25)) { G.potions = (G.potions || 0) + 1; toast('Flotsam hauled aboard: ' + g + ' gold and a sealed potion.'); }
    else if (rng.chance(0.12)) { try { const it = genItem(rng, lv, randSlot(rng), 2, P.ch.cls); giveItem(it, true); toast('Flotsam hauled aboard: ' + g + ' gold and ' + it.name + '.'); } catch (er) { toast('Flotsam hauled aboard: ' + g + ' gold.'); } }
    else toast('Flotsam hauled aboard: ' + g + ' gold.');
  } else if (e.kind === 'bottle') {
    let best = null, bd = 1e9; const cx = Math.floor(e.x / LM_CELL), cz = Math.floor(e.z / LM_CELL), M = mapData();
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const f = seaFeat(cx + i, cz + j); if (!f) continue; const k = (cx + i) + ',' + (cz + j); if (LM_FOUND.has(k) || M.lms[k]) continue; const d = Math.hypot(f.x - e.x, f.z - e.z); if (d < bd) { bd = d; best = [f, k]; } }
    if (best) { const [f, k] = best; M.lms[k] = { x: Math.round(f.x), z: Math.round(f.z), n: f.name }; banner('A message in a bottle', 'A water-stained chart marks ' + f.name + ', ' + dirText(f.x, f.z) + '. It is on your map.', 4400); }
    else { const g = 60 + lv * 6; G.gold += g; toast('A message in a bottle: a merchant’s last will — and ' + g + ' gold sewn into the cork.'); }
  } else if (e.kind === 'raft') {
    const S = shipState(), g = 40 + lv * 5; G.gold += g;
    if (S.crew < 2) { S.crew++; banner('Castaway rescued', 'A half-drowned sailor signs on as a deckhand (' + S.crew + '/2) and presses ' + g + ' gold into your hand.', 4200); }
    else banner('Castaway rescued', 'You haul a half-drowned sailor aboard. They pay you ' + g + ' gold and swear to tell every port of your kindness.', 4200);
  }
  saveGame();
}
// ----- sails and HUD -----
function tickSailBtn() {
  let b = null; try { b = $('sailbtn'); } catch (e) {}
  if (!b && typeof document !== 'undefined' && document.body && document.createElement) { try { b = document.createElement('button'); b.id = 'sailbtn'; b.type = 'button'; b.onclick = (e) => { e && e.preventDefault && e.preventDefault(); if (G.sail) { G.sail.full = !G.sail.full; toast(G.sail.full ? 'All sails set!' : 'Sails reefed.'); } }; document.body.appendChild(b); } catch (e) { b = null; } }
  if (b && b.style) { const on = !!(G.sail && G.state === 'explore' && !G.cut); b.style.display = on ? 'block' : 'none'; const tx = G.sail && G.sail.full ? 'Reef sails' : 'Full sail' + (G.touch ? '' : ' (Shift)'); if (b.textContent !== tx) b.textContent = tx; }
}
const WIND_ARROW = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
function seaHud() {
  const s = G.sail, [fx, fz] = fwdOf(s.yaw), hA = Math.atan2(fz, fx), rel = ((SEA.wa - hA) % TAU + TAU) % TAU, i = Math.round((rel / TAU) * 8) % 8, c = fx * Math.cos(SEA.wa) + fz * Math.sin(SEA.wa);
  const pt = c > 0.5 ? 'running before the wind' : c > -0.2 ? 'wind on the beam' : 'beating into the wind';
  try { $('loc').textContent = cap(SEA.region || 'The Open Sea') + ' • wind ' + WIND_ARROW[(8 - i) % 8] + ' ' + pt + ' • ' + Math.round(Math.abs(s.v) * 1.94) + ' kn' + (SEA.st === 2 ? ' • storm' : ''); } catch (e) {}
}
{
  const ue = updateExplore;
  updateExplore = function (dt) {
    ue(dt);
    try { tickSailBtn(); } catch (e) {}
    const s = G.sail, P = G.P;
    if (!s) { if (SEA.patch && SEA.patch.visible) { SEA.patch.visible = false; if (G.water) G.water.position.y = WL; } if (SEA.life.length) seaClear(); return; }
    seaWeather(dt);
    try {
    const p = seaPatch(); p.visible = true; if (G.water) G.water.position.y = WL - 0.7;
    const c = G.camera.position, gx = Math.round(c.x / 4) * 4, gz = Math.round(c.z / 4) * 4; p.position.set(gx, WL, gz);
    const U = SEA.U; U.uT.value = G.time; U.uA.value = SEA.A; U.uDir.value.set(Math.cos(SEA.wa), Math.sin(SEA.wa)); U.uC.value.set(gx, gz); U.uFoam.value = SEA.A * 0.45;
    } catch (e) {}
    seaLife(dt);
    if (oceanRaw(s.x, s.z) > 0.2) { const r = seaRegion(s.x, s.z); if (r !== SEA.region) { SEA.region = r; banner(cap(r), SEA_STATE[SEA.st].n === 'calm' ? 'The sea lies calm and wide.' : 'Wind and spray: ' + SEA_STATE[SEA.st].n + '.', 3000); } }
    seaHud();
  };
  const es = endSail;
  endSail = function () { seaClear(); if (SEA.patch) SEA.patch.visible = false; if (G.water) G.water.position.y = WL; if (SEA.st === 2) { SEA.st = 1; G.wx = null; } return es.apply(this, arguments); };
  // at sea you can see a long way — unless a storm closes in
  const rm = renderMain;
  renderMain = function () {
    if (G.sail && G.state === 'explore' && !G.inArena) try {
      const F = G.scene.fog, far = SEA_STATE[SEA.st].fog;
      if (F) { F.far = lerp(F.far, far, 0.05); F.near = Math.min(F.far * 0.15, lerp(F.near, far * 0.12, 0.05)); }
      if (G.camera.far < 1600) { G.camera.far = 1600; G.camera.updateProjectionMatrix && G.camera.updateProjectionMatrix(); }
    } catch (e) {}
    return rm.apply(this, arguments);
  };
}
// ----- a proper ship: lofted hull with sheer and a raked bow, planked deck, sterncastle, bowsprit, bellied sails and rigging -----
const SHIPGEO = new Map();
function shipHullGeo(L, W) {
  const k = L + 'x' + W; if (SHIPGEO.has(k)) return SHIPGEO.get(k);
  const NS = 18, NJ = 10, pos = [], col = [], idx = [], dk = [], dki = [];
  const wOf = (t) => W / 2 * (t < 0.5 ? 0.78 + 0.22 * Math.sin(t / 0.5 * Math.PI / 2) : Math.max(0.03, Math.pow(Math.cos((t - 0.5) / 0.5 * Math.PI / 2), 0.75)));
  const topOf = (t) => 1.25 + 3.2 * Math.pow(Math.abs(t - 0.5) * 2, 2.4) * (t < 0.5 ? 0.55 : 0.35), botOf = (t) => -1.7 + 2.1 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2) + 0.5 * Math.pow(Math.max(0, (0.12 - t) / 0.12), 2);
  const tar = [0.16, 0.08, 0.06], wood = [0.36, 0.23, 0.13], band = [0.55, 0.42, 0.22];
  for (let i = 0; i <= NS; i++) {
    const t = i / NS, z = L / 2 - t * L, w = wOf(t), top = topOf(t), bot = botOf(t);
    for (let j = 0; j <= NJ; j++) {
      const a = -Math.PI / 2 + (j / NJ) * Math.PI, s = Math.sin(a), c = Math.cos(a), x = w * Math.sign(s) * Math.pow(Math.abs(s), 0.45), y = bot + (top - bot) * (1 - Math.pow(Math.abs(c), 0.55));
      pos.push(x, y, z); const cc = y < 0.15 ? tar : Math.abs(y - (top - 0.55)) < 0.18 ? band : wood; const sh = 0.9 + 0.1 * Math.sin(y * 9); col.push(cc[0] * sh, cc[1] * sh, cc[2] * sh);
    }
    dk.push(-w * 0.94, top - 0.45, z, w * 0.94, top - 0.45, z);
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NJ; j++) { const a = i * (NJ + 1) + j, b = a + NJ + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (let i = 0; i < NS; i++) { const a = i * 2, b = a + 2; dki.push(a, b, a + 1, a + 1, b, b + 1); }
  const mkG = (p, ix, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); if (c) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); if (g.setIndex) g.setIndex(ix); g.computeVertexNormals(); return g; };
  const r = { hull: mkG(pos, idx, col), deck: mkG(dk, dki), topOf, wOf };
  SHIPGEO.set(k, r); return r;
}
function sailGeo() {
  if (SHIPGEO.has('sail')) return SHIPGEO.get('sail');
  const N = 8, p = [], ix = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = i / N - 0.5, v = j / N; const wide = 0.82 + 0.18 * (1 - v); p.push(u * wide, v - 0.5, (1 - 4 * u * u) * (1 - Math.pow(2 * v - 1, 2)) * 0.22); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); if (g.setIndex) g.setIndex(ix); g.computeVertexNormals(); SHIPGEO.set('sail', g); return g;
}
function shipRope(g, a, b, c, r) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, m = mkMesh(GEO.cyl8, c, r || 0.06, l, r || 0.06, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  try { m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / l, dy / l, dz / l)); } catch (e) {} g.add(m); return m;
}
shipModel = function (o) {
  o = o || {}; const L = o.L || 16, W = o.W || 6, g = new THREE.Group(), H = shipHullGeo(L, W), DS = THREE.DoubleSide !== undefined ? THREE.DoubleSide : 2;
  const trim = hexInt(o.trim || '#8a6a3a'), sailC = hexInt(o.sail || '#e8dcc0'), dark = o.hull ? hexInt(o.hull) : null, rope = 0x2a2018, spar = 0x4a3420;
  const hm = new THREE.MeshLambertMaterial({ vertexColors: true, side: DS }); if (dark !== null && hm.color && hm.color.setHex) hm.color.setHex(0x8a8a8a);
  g.add(new THREE.Mesh(H.hull, hm));
  const dm = new THREE.MeshLambertMaterial({ color: 0x8a6a44, side: DS }); g.add(new THREE.Mesh(H.deck, dm));
  const add = (geo, c, sx, sy, sz, x, y, z, glow) => { const m = mkMesh(geo, c, sx, sy, sz, x, y, z, null, glow || null); g.add(m); return m; };
  // gunwale caps and cannons through ports
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) { const t0 = 0.08 + i * 0.07, t1 = t0 + 0.07, z0 = L / 2 - t0 * L, z1 = L / 2 - t1 * L, x0 = s * H.wOf(t0), x1 = s * H.wOf(t1); shipRope(g, [x0, H.topOf(t0) + 0.08, z0], [x1, H.topOf(t1) + 0.08, z1], trim, 0.16); }
    for (let i = 0; i < 4; i++) { const t = 0.22 + i * 0.12, z = L / 2 - t * L, x = s * (H.wOf(t) + 0.1); add(GEO.box, 0x1a1410, 0.2, 0.7, 0.8, x, 0.55, z); const c = add(GEO.cyl8, 0x2a2a2e, 0.36, 1.2, 0.36, x + s * 0.35, 0.6, z); c.rotation.z = Math.PI / 2; }
  }
  // sterncastle with a lit gallery of windows
  const sz = L / 2 - L * 0.1, st = H.topOf(0.1);
  add(GEO.box, dark !== null ? dark : 0x5a3a22, W * 0.8, 1.9, L * 0.16, 0, st + 0.5, sz); add(GEO.box, trim, W * 0.86, 0.22, L * 0.18, 0, st + 1.5, sz);
  for (let i = -1; i <= 1; i++) add(GEO.box, 0xffffff, 0.7, 0.55, 0.08, i * 1.2, st + 0.5, L / 2 - L * 0.02 + 0.05, o.lantern || (o.ghost ? '#9affd0' : '#ffb860'));
  for (const s of [-1, 1]) shipRope(g, [s * W * 0.38, st + 1.6, sz - L * 0.08], [s * W * 0.38, st + 2.3, sz + L * 0.08], trim, 0.07);
  // forecastle, bowsprit and figurehead
  const bt = H.topOf(0.86); add(GEO.box, trim, W * 0.5, 0.2, L * 0.12, 0, bt - 0.25, -L * 0.33);
  const bs0 = [0, bt + 0.2, -L * 0.42], bs1 = [0, bt + 2.6, -L * 0.42 - 6.2]; shipRope(g, bs0, bs1, spar, 0.22);
  add(GEO.sph, o.ghost ? 0x9affd0 : 0xc8a050, 0.45, 0.6, 0.8, 0, bt - 0.2, -L / 2 - 0.2, o.ghost ? '#4aff9a' : null);
  // masts, yards, bellied sails, crow's nest, shrouds
  const masts = o.masts || 2, sails = [];
  for (let i = 0; i < masts; i++) {
    const z = -L * 0.2 + i * L * 0.32, h = i === 0 ? 13 : 11.5, y0 = H.topOf(0.5 - z / L) - 0.4;
    add(GEO.cyl8, spar, 0.5, h, 0.5, 0, y0 + h / 2, z);
    for (const [hy, wy, sh] of [[0.45, 0.95, 0.3], [0.78, 0.72, 0.24]]) {
      const yy = y0 + h * hy, yd = shipRope(g, [-W * wy * 0.62, yy + h * sh * 0.5 + 0.2, z], [W * wy * 0.62, yy + h * sh * 0.5 + 0.2, z], spar, 0.16);
      const sm = new THREE.MeshLambertMaterial({ color: sailC, side: DS }); const s = new THREE.Mesh(sailGeo(), sm); s.scale.set(W * wy * 1.15, h * sh, 3); s.position.set(0, yy, z - 0.15); s.userData.bz = 3; g.add(s); sails.push(s);
      if (o.skull && hy < 0.5) add(GEO.sph, 0xffffff, 1.3, 1.3, 0.2, 0, yy, z - 0.9, o.ghost ? '#9affd0' : null);
      void yd;
    }
    const nest = add(GEO.cyl8, spar, 1.3, 0.6, 1.3, 0, y0 + h * 0.66 + 0.1, z); void nest;
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { const tz = z + (r - 1) * 1.1; shipRope(g, [0, y0 + h * 0.96, z], [s * W * 0.47, H.topOf(0.5 - tz / L) + 0.1, tz], rope, 0.045); }
    if (i === 0) shipRope(g, [0, y0 + h * 0.97, z], bs1, rope, 0.05); else shipRope(g, [0, y0 + h * 0.97, z], [0, y0 - 1.5 + 11.5 * 0.97 + 1.6, z - L * 0.32], rope, 0.045);
    if (i === masts - 1) shipRope(g, [0, y0 + h * 0.97, z], [0, st + 1.6, L / 2 - 0.4], rope, 0.045);
    add(GEO.box, hexInt(o.flag || '#a01818'), 0.06, 0.9, 1.7, 0, y0 + h + 0.5, z + 0.85);
  }
  // jib between bowsprit and foremast
  { const sm = new THREE.MeshLambertMaterial({ color: sailC, side: DS }), gj = new THREE.BufferGeometry(), fz = -L * 0.2, fy = H.topOf(0.7) - 0.4 + 13 * 0.9; gj.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, fy, fz - 0.3, bs1[0], bs1[1] - 0.1, bs1[2] + 0.4, 0, bt + 0.5, -L * 0.36, 0.35, (fy + bs1[1]) / 2 - 1.5, (fz + bs1[2]) / 2]), 3)); if (gj.setIndex) gj.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 2]); gj.computeVertexNormals(); const jb = new THREE.Mesh(gj, sm); g.add(jb); }
  if (o.lantern) { add(GEO.sph, 0xffffff, 0.45, 0.45, 0.45, 0, st + 2.4, L / 2 - 0.2, o.lantern); add(GEO.sph, 0xffffff, 0.35, 0.35, 0.35, 0, bt + 0.8, -L * 0.42, o.lantern); }
  g.userData.sails = sails;
  if (o.ghost) g.traverse((m) => { if (m.material && m.material.clone) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.55; if (m.material.emissive && m.material.emissive.set) m.material.emissive.set(0x2aff9a); } });
  return g;
};
// sails belly out with the wind, luff when beating into it; wake and bow spray
{
  const sp = seaPose;
  seaPose = function (s, turn, dt) {
    sp(s, turn, dt);
    const [fx, fz] = fwdOf(s.yaw), c = fx * Math.cos(SEA.wa) + fz * Math.sin(SEA.wa), fill = clamp(0.35 + 0.65 * (c * 0.5 + 0.6), 0.25, 1) * (0.6 + 0.5 * SEA.ws) * (s.full ? 1.15 : 0.85);
    for (const sl of (s.g.userData && s.g.userData.sails) || []) { const luff = c < -0.3 ? Math.sin(G.time * 11 + sl.position.y) * 0.25 : 0; sl.scale.z = lerp(sl.scale.z, (sl.userData.bz || 3) * (fill + luff), Math.min(1, dt * 3)); }
    const v = Math.abs(s.v); if (v > 5 && Math.random() < dt * (2 + v * 0.25)) { const sd = Math.random() < 0.5 ? -1 : 1, lx = -fz, lz = fx; fxBurst({ x: s.x + fx * 7 + lx * sd * 2.4, y: (s.py || WL) + 0.3, z: s.z + fz * 7 + lz * sd * 2.4 }, 0xeaf6fa, 4, 2 + v * 0.12); }
    if (v > 4 && Math.random() < dt * 5) fxBurst({ x: s.x - fx * 9, y: (s.py || WL) + 0.1, z: s.z - fz * 9 }, 0xdfeff4, 3, 1.5);
  };
}
// a wider, higher chase camera so the sea opens up ahead of the bow; the swell rocks it a little
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt); const s = G.sail; if (!s || G.state !== 'explore' || G.cut) return;
    const [fx, fz] = fwdOf(s.yaw), c = G.camera, tx = s.x - fx * 34, tz = s.z - fz * 34;
    s.cx2 = s.cx2 === undefined ? tx : lerp(s.cx2, tx, Math.min(1, dt * 2.5)); s.cz2 = s.cz2 === undefined ? tz : lerp(s.cz2, tz, Math.min(1, dt * 2.5));
    const bob = seaWave(s.cx2, s.cz2)[0] * 0.5, ty = Math.max(WL + 17 + bob, heightAt(s.cx2, s.cz2) + 4);
    c.position.set(s.cx2, ty, s.cz2); if (c.lookAt) c.lookAt(s.x + fx * 60, WL + 2, s.z + fz * 60);
    if (G.water) { G.water.position.x = c.position.x; G.water.position.z = c.position.z; }
  };
}
