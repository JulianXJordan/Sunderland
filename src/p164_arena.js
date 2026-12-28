// =============================== Merge gate: Muse's arena set — obstacles and climbable ruins (Landscape spec, Julian pass 3, Dec 27) ===============================
// Gameplay still reads only collision circles and heights; the delivered models dress them. Circles are the manifest's (x, y, r) in Blender's
// ground plane, taken here as (x, z = -y, r). Until the set has loaded the arena keeps its plain kit blocks.
const ARN_DEF = {
  ob_thornbriar: { set: 'ob', h: 1.72, c: [[-0.95, 0, 0.95], [0.95, 0, 0.95]], suits: ["forest", "swamp", "autumn", "bloom", "overgrown"] },
  ob_pillars: { set: 'ob', h: 1.97, c: [[-0.85, -0.1, 0.62], [0.95, 0.15, 0.58]], suits: "any" },
  ob_ballista: { set: 'ob', h: 1.33, c: [[0, 0, 1.45]], suits: "any" },
  ob_platform: { set: 'ob', h: 1.04, c: [[0, 0, 2.3]], suits: "any" },
  ob_portcullis: { set: 'ob', h: 2.33, c: [[-0.7, 0, 0.8], [0.7, 0, 0.8]], suits: ["crypt", "tomb", "dg"] },
  ob_brazier: { set: 'ob', h: 1.18, c: [[0, 0, 2.15]], suits: "any" },
  ob_slabramp: { set: 'ob', h: 1.11, c: [[-0.6, 0, 0.95], [0.6, 0, 0.95]], suits: "any" },
  ob_colossus: { set: 'ob', h: 5.03, c: [[-5.9, -0.2, 1.9], [-3.4, -0.3, 2.2], [-1.2, 0, 2.6], [1.2, 0, 2.6], [3.2, -0.2, 2.3], [4.6, -1.6, 1.1], [5.6, -0.9, 0.9], [6.4, -0.3, 0.8]], suits: ["plains", "high", "desert", "tomb"], centre: 1 },
  ob_ribcage: { set: 'ob', h: 6.36, c: [[-6.8, 0, 1.6], [-5.1, 0, 1.9], [-3.4, 0, 2.1], [-1.7, 0, 2.2], [0, 0, 2.2], [1.7, 0, 2.1], [3.4, 0, 1.9], [7.6, -0.5, 2.2]], suits: ["desert", "badlands", "ash", "plains", "blight"], centre: 1 },
  ob_obelisk: { set: 'ob', h: 10.89, c: [[0, 0, 1.9], [2.6, -2.6, 0.3], [2.6, 2.6, 0.3], [-2.6, -2.6, 0.3], [-2.6, 2.6, 0.3]], suits: ["desert", "plains", "tomb", "crypt", "high"], centre: 1 },
  platform_colonnade: { set: 'ru', kind: 'platform', h: 2.02, top: 2.02, c: [[0, 0, 2.05], [2.75, -0.3, 0.55], [-2.6, 0.4, 0.75]] },
  platform_statue: { set: 'ru', kind: 'platform', h: 2.15, top: 2.12, c: [[-1.8, 0, 1.3], [0.2, 0, 1.5], [2.2, 0, 1.2]] },
  ledge_archway: { set: 'ru', kind: 'ledge', h: 2.17, top: 1.94, c: [[0.3, 0, 1.8]] },
  ledge_dome: { set: 'ru', kind: 'ledge', h: 1.87, top: 1.8, c: [[0, 0.15, 1.65]] },
  wall_breach_mid: { set: 'ru', kind: 'wall', h: 2.5, top: 2.5, c: [[0, 0, 0.62]] },
  wall_breach_end: { set: 'ru', kind: 'wall', h: 2.5, top: 2.5, c: [[0, 0, 0.65]] },
  wall_slab_mid: { set: 'ru', kind: 'wall', h: 2.64, top: 2.55, c: [[0, 0, 0.66]] },
  wall_slab_end: { set: 'ru', kind: 'wall', h: 2.65, top: 2.55, c: [[0, 0, 0.65]] },
  roof_belltower: { set: 'ru', kind: 'roof', h: 4.18, top: 1.98, c: [[0, -0.3, 2.9]] },
  roof_stairtower: { set: 'ru', kind: 'roof', h: 4.12, top: 3.78, c: [[0, 0, 2.3]] },
  pillars_obelisk: { set: 'ru', kind: 'pillars', h: 4.93, top: 4.93, c: [[0, 0, 0.85], [2.7, -0.5, 0.85]] },
  pillars_aqueduct: { set: 'ru', kind: 'pillars', h: 4.56, top: 4.56, c: [[-1.9, 0, 0.95], [1.9, 0, 0.95]] },
};
const ARN = { st: 0, lib: { ob: null, ru: null }, url: { ob: 'assets/arena/obstacles.glb.json', ru: 'assets/arena/ruins.glb.json' }, u: null, live: [], err: '' };
const ARN_LOD = 24, ARN_MAXCOL = 48;
function arnOn() { return !G.canonWorld && ARN.st === 2 && ARN.lib.ob && ARN.lib.ru; }
// the masks: R takes the local colour, G sways in the wind, B is where a calamity takes hold
function arnMat(m) {
  if (!ARN.u) ARN.u = { uTint: { value: new THREE.Color(1, 1, 1) }, uCorr: { value: new THREE.Color(0.3, 0.3, 0.3) }, uCorrK: { value: 0 }, uT: { value: 0 } };
  m.vertexColors = false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, ARN.u);
    sh.vertexShader = 'attribute vec4 amask;\nvarying vec4 vAm;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAm = amask;\ntransformed.x += sin(uT * 1.7 + position.x * 0.8 + position.z) * 0.05 * amask.g;\ntransformed.z += cos(uT * 1.3 + position.z * 0.7) * 0.03 * amask.g;');
    sh.fragmentShader = 'varying vec4 vAm;\nuniform vec3 uTint;\nuniform vec3 uCorr;\nuniform float uCorrK;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uTint, clamp(vAm.r, 0.0, 1.0) * 0.6);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uCorr * (0.6 + 0.8 * dot(diffuseColor.rgb, vec3(0.33))), clamp(vAm.b * uCorrK, 0.0, 0.85));');
  };
  m.customProgramCacheKey = () => 'arnmask';
  return m;
}
// lib[name] = { geo, mat, lod, tell }
function arnPrep(gl) {
  const root = gl.scene || gl.scenes[0], by = {}, out = {};
  root.traverse((o) => { if (o.isMesh) by[o.name] = o; });
  let mat = null;
  for (const n in by) {
    const g = by[n].geometry;
    if (g.attributes.color) { g.setAttribute('amask', g.attributes.color); g.deleteAttribute('color'); }
    if (!mat) mat = arnMat(by[n].material);
    by[n].material = mat;
  }
  for (const n in ARN_DEF) {
    const D = ARN_DEF[n], hi = by[n]; if (!hi || (D.set === 'ob' ? false : false)) continue;
    out[n] = { geo: hi.geometry, mat, lod: by[n + '_lod'] ? by[n + '_lod'].geometry : null, tell: by[n + '_tell'] ? by[n + '_tell'].geometry : null };
  }
  return out;
}
function arnLoad() {
  if (ARN.st || typeof RC === 'undefined' || RC.st !== 'ready' || typeof fetch !== 'function') return;
  ARN.st = 1; let n = 2;
  for (const k of ['ob', 'ru']) {
    fetch(ARN.url[k]).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))).then((j) => { const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; })
      .then((buf) => RC.V.MeshoptDecoder.ready.then(() => new Promise((ok, no) => RC.loader.parse(buf, '', ok, no))))
      .then((gl) => { ARN.lib[k] = arnPrep(gl); if (--n === 0) ARN.st = 2; })
      .catch((e) => { ARN.err = k + ': ' + (e && e.message); ARN.st = 3; });
  }
}
// a placed model: the near mesh, its LOD beyond 24 m, and its handholds
function arnModel(name, x, y, z, rot, s, tellMat) {
  const L = ARN.lib[ARN_DEF[name].set][name], g = new THREE.Group();
  const near = new THREE.Mesh(L.geo, L.mat);
  if (L.lod && THREE.LOD) { const lod = new THREE.LOD(); lod.addLevel(near, 0); lod.addLevel(new THREE.Mesh(L.lod, L.mat), ARN_LOD); g.add(lod); } else g.add(near);
  if (L.tell) { const t = new THREE.Mesh(L.tell, tellMat || L.mat); t.userData.tell = 1; g.add(t); }
  g.position.set(x, y, z); g.rotation.y = rot; g.scale.set(s, s, s); g.userData.arn = name;
  return g;
}
// a local circle (x, z, r) of a model rotated by rot about Y and scaled by s, placed at (px, pz)
function arnCirc(c, px, pz, rot, s) { const co = Math.cos(rot), si = Math.sin(rot); return { x: px + (c[0] * co + c[1] * si) * s, z: pz + (-c[0] * si + c[1] * co) * s, r: c[2] * s }; }
function arnSuits(D, bk) {
  if (D.suits === 'any') return true;
  const b = BB(bk), dg = BIOMES[bk] && BIOMES[bk].dg;
  return D.suits.indexOf(bk) >= 0 || D.suits.indexOf(b) >= 0 || (dg && D.suits.indexOf('dg') >= 0);
}
function arnTint(bk) {
  const B = BIOMES[bk] || {}, hex = (typeof DG_ROCK !== 'undefined' && DG_ROCK[bk]) || (B.g && B.g[1]) || '#808080', c = hexRgb(hex), l = (c[0] + c[1] + c[2]) / 3 || 0.5;
  return c.map((v) => clamp(v / l, 0.4, 1.6));
}
function arnTheme() {
  const T = typeof THEME_NOW !== 'undefined' ? THEME_NOW : null;
  if (!ARN.u) return;
  if (!T) { ARN.u.uCorrK.value = 0; return; }
  const c = hexRgb(T.rock || (T.g && T.g[0]) || '#4a4a4a'); ARN.u.uCorr.value.setRGB(c[0], c[1], c[2]); ARN.u.uCorrK.value = clamp((T.k || 0.5) * 1.2, 0, 0.85);
}
// obstacles: 2–4 from those that suit the place, and sometimes one centrepiece near the edge
function arnFree(A, C, R, gap) {
  for (const c of C) {
    const d = Math.hypot(c.x, c.z);
    if (d < 5 + c.r || Math.hypot(c.x, c.z - 15) < 4 + c.r) return false;
    for (const o of A.colliders) if (Math.hypot(c.x - o.x, c.z - o.z) < c.r + o.r + gap) return false;
  }
  return true;
}
function arnObstacles(A, bk, seed) {
  const rng = new RNG(hashStr(String(seed) + '|arnob')), R = A.r, placed = [];
  const pool = Object.keys(ARN_DEF).filter((n) => ARN_DEF[n].set === 'ob' && !ARN_DEF[n].centre && ARN.lib.ob[n] && arnSuits(ARN_DEF[n], bk));
  const big = Object.keys(ARN_DEF).filter((n) => ARN_DEF[n].centre && ARN.lib.ob[n] && arnSuits(ARN_DEF[n], bk));
  const want = [];
  if (big.length && R >= 24 && rng.chance(0.35)) want.push(rng.pick(big));
  for (let i = rng.int(2, 4); i > 0 && pool.length; i--) want.push(rng.pick(pool));
  for (const n of want) {
    const D = ARN_DEF[n];
    if (A.colliders.length + D.c.length > ARN_MAXCOL) continue;
    for (let t = 0; t < 30; t++) {
      const a = rng.next() * TAU, d = D.centre ? rng.range(R - 5, R - 1) : rng.range(8, R - 5), x = Math.cos(a) * d, z = Math.sin(a) * d;
      const rot = D.centre ? -a + Math.PI / 2 + rng.range(-0.3, 0.3) : rng.next() * TAU; // a centrepiece lies along the edge
      const C = D.c.map((c) => arnCirc(c, x, z, rot, 1)), inside = C.filter((c) => Math.hypot(c.x, c.z) < R + 2);
      if (!D.centre && C.some((c) => Math.hypot(c.x, c.z) > R - 2 - c.r)) continue;
      if (!arnFree(A, inside, R, 1.2)) continue;
      for (const c of inside) A.colliders.push(Object.assign(c, { h: D.h, arn: n, top: n === 'ob_platform', climb: n === 'ob_platform' }));
      const gy = Math.min.apply(null, C.map((c) => A.h(c.x, c.z)));
      const m = arnModel(n, x, gy - 0.05, z, rot, 1); A.group.add(m); placed.push({ n, x, z, rot, m });
      break;
    }
  }
  return placed;
}
// ruins: dress each kit piece with a model of its kind; the colliders follow the model
function arnPickRuin(kind, rng) { const L = Object.keys(ARN_DEF).filter((n) => ARN_DEF[n].kind === kind && ARN.lib.ru[n] && !/_end$/.test(n)); return L.length ? rng.pick(L) : null; }
function arnDropCol(A, c) { const i = A.colliders.indexOf(c); if (i >= 0) A.colliders.splice(i, 1); if (c._m) c._m.visible = false; }
function arnRuins(A, seed) {
  const rng = new RNG(hashStr(String(seed) + '|arnru')), out = [];
  for (const P of A.kit || []) {
    const pk = P.kind || P.piece, kind = pk === 'pillar' ? 'pillars' : pk, n = arnPickRuin(kind, rng); if (!n) continue;
    const D = ARN_DEF[n], parts = P.parts || [P], face = Math.atan2(P.x, P.z); // local -Z toward the arena centre
    const tm = ARN.lib.ru[n].mat.clone(); tm.emissive = new THREE.Color(0.55, 0.42, 0.18); tm.emissiveIntensity = 0; if (ARN.lib.ru[n].mat.onBeforeCompile) { tm.onBeforeCompile = ARN.lib.ru[n].mat.onBeforeCompile; tm.customProgramCacheKey = () => 'arnmask'; }
    const rec = { n, P, tm, models: [] };
    if (kind === 'wall') {
      const s = clamp(P.h / D.h, 0.75, 1.25), base = n.replace(/_mid$/, ''), endN = ARN.lib.ru[base + '_end'] ? base + '_end' : n, ang = (P.a || 0) + Math.PI / 2;
      const row = parts.filter((c) => c.piece === 'wall' || c.piece === undefined);
      row.forEach((c, j) => {
        const isEnd = j === 0 || j === row.length - 1, nm = isEnd ? endN : n, rot = -ang + (j === 0 ? Math.PI : 0);
        c.h = ARN_DEF[nm].top * s; c.r = Math.max(c.r, ARN_DEF[nm].c[0][2] * s);
        const m = arnModel(nm, c.x, A.h(c.x, c.z) - 0.04, c.z, rot, s, tm); A.group.add(m); rec.models.push(m); if (c._m) c._m.visible = false;
      });
    } else if (kind === 'pillars') {
      const s = clamp(P.h / D.h, 0.8, 1.2), C = D.c.map((c) => arnCirc(c, P.x, P.z, face, s));
      parts.forEach((c, j) => { if (j < C.length) { c.x = C[j].x; c.z = C[j].z; c.r = C[j].r; c.h = D.h * s; c._gy = undefined; if (c._m) c._m.visible = false; } else arnDropCol(A, c); });
      const m = arnModel(n, P.x, A.h(P.x, P.z) - 0.05, P.z, face, s); A.group.add(m); rec.models.push(m);
    } else {
      // platform, ledge, roof: one main circle carries the top; the model's other circles become low cover
      const main = D.c.reduce((a, b) => (b[2] > a[2] ? b : a)), s = clamp(P.h / D.top, 0.75, 1.25), M = parts[0];
      const C = D.c.map((c) => arnCirc(c, 0, 0, face, s)), mc = C[D.c.indexOf(main)], ox = P.x - mc.x, oz = P.z - mc.z, r0 = M.r;
      M.r = mc.r; M.h = D.top * s; M._gy = undefined;
      for (const c of parts.slice(1)) { // scaffold steps and the climb face keep their place against the new rim
        const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz) || 1, k = (M.r - r0) / d; c.x += dx * k; c.z += dz * k; c._gy = undefined; if (c.piece === 'scaffold' && c._m) c._m.visible = false; if (c.piece === 'climbface' && c._m) c._m.visible = false;
      }
      C.forEach((c, j) => { if (c === mc || A.colliders.length >= ARN_MAXCOL) return; const w = { x: c.x + ox, z: c.z + oz, r: c.r, h: Math.min(0.9, M.h) * 1, kit: true, arn: n }; A.colliders.push(w); });
      if (M._m) M._m.visible = false;
      const m = arnModel(n, ox, A.h(P.x, P.z) - 0.05, oz, face, s, tm); A.group.add(m); rec.models.push(m);
    }
    out.push(rec);
  }
  return out;
}
// the kit's plain blocks remember which collider they stand for, so a dressed piece can hide its block
{
  const km = kitMeshes;
  kitMeshes = function (A, bk, L) {
    const n0 = A.group.children.length; km(A, bk, L);
    const add = A.group.children.slice(n0).filter((o) => o.userData && o.userData.kit);
    L.cols.forEach((c, i) => { if (add[i]) c._m = add[i]; });
  };
  const ba = buildArena;
  buildArena = function (bk, seed, opt) {
    const A = ba(bk, seed, opt);
    try {
      if (arnOn() && A && A.colliders && !(opt && opt.bare) && !G.realm) {
        A.arnRu = arnRuins(A, seed);
        A.arnOb = arnObstacles(A, bk, seed);
        const t = arnTint(bk); ARN.u.uTint.value.setRGB(t[0], t[1], t[2]); arnTheme();
      }
    } catch (e) { ARN.err = 'build: ' + (e && e.message); }
    return A;
  };
  const ts = tickSky;
  tickSky = function (dt) {
    ts(dt);
    if (!ARN.st && (G.time || 0) > 2) arnLoad();
    if (ARN.u) ARN.u.uT.value = G.time || 0;
    const A = G.inArena && G.arena, P = G.P;
    if (A && A.arnRu && P) for (const r of A.arnRu) { // handholds brighten as the hero comes close
      const d = Math.hypot(P.pos.x - r.P.x, P.pos.z - r.P.z) - (r.P.r || 1), k = clamp(1 - (d - 0.5) / 3.5, 0, 1);
      r.tm.emissiveIntensity += (k * 0.6 - r.tm.emissiveIntensity) * Math.min(1, dt * 6);
    }
  };
}
