// ---------- the Godrealm: a sky of floating isles around a god a thousand metres tall; seven gods, two forms each ----------
// The realm is its own instance (G.realm, run through the combat state). Isles ring the god; bridges of light open as its
// health falls (outer isles → inner isles below 66% → the Throne Steps below 33%). The god strikes every soul at once,
// slams its hands onto the isles, and the people you helped across the Sunderlands fight beside you, call for aid and
// unleash their own strikes. Each form cleared is a checkpoint save.
const RLM_VOID = -600, RLM_TIER = { H: 0, A: 1, B: 2, C: 3 };
const RLM_NAMES = { A: ["Watcher's Rock", "Pilgrim's Step", 'Ashen Shelf', 'Far Cairn', 'Gull Spire'], B: ['Oath Isle', 'Lantern Isle', 'Thorn Isle', 'Hollow Isle'], C: ['the Throne Steps', 'the Left Hand', 'the Right Hand'] };
function rlmLayout() {
  const isl = [], D = Math.PI / 180;
  const add = (tier, deg, r, y, R, name) => isl.push({ tier, x: Math.cos(deg * D) * r, z: Math.sin(deg * D) * r, y, R, name, i: isl.length });
  add('H', 90, 430, 0, 54, 'the Last Haven');
  [90, 52, 128, 14, 166].forEach((d, k) => add('A', d, 255, 0, 32, RLM_NAMES.A[k]));
  [70, 110, 32, 148].forEach((d, k) => add('B', d, 175, 22, 26, RLM_NAMES.B[k]));
  [90, 45, 135].forEach((d, k) => add('C', d, 112, 46, 22, RLM_NAMES.C[k]));
  const br = [[0, 1, 'A'], [1, 2, 'A'], [1, 3, 'A'], [2, 4, 'A'], [3, 5, 'A'], [1, 6, 'B'], [1, 7, 'B'], [4, 8, 'B'], [5, 9, 'B'], [6, 10, 'C'], [7, 10, 'C'], [8, 11, 'C'], [9, 12, 'C']].map(([a, b, tier]) => {
    const A = isl[a], B = isl[b], dx = B.x - A.x, dz = B.z - A.z, D2 = Math.hypot(dx, dz);
    return { a, b, tier, ux: dx / D2, uz: dz / D2, D: D2, w: 7, on: false, k: 0, mesh: null };
  });
  return { isl, br };
}
function rlmH(x, z) {
  const R = G.realm; if (!R) return RLM_VOID;
  for (const s of R.isl) if ((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z) < s.R * s.R) return s.y;
  for (const b of R.br) {
    if (!b.on) continue; const A = R.isl[b.a], B = R.isl[b.b], dx = x - A.x, dz = z - A.z, t = dx * b.ux + dz * b.uz, l = -dx * b.uz + dz * b.ux;
    if (t < 0 || t > b.D || Math.abs(l) > b.w / 2) continue;
    return t < A.R ? A.y : t > b.D - B.R ? B.y : lerp(A.y, B.y, (t - A.R) / Math.max(1, b.D - A.R - B.R));
  }
  return RLM_VOID;
}
function rlmWalk(x, z) {
  const R = G.realm; if (!R) return true;
  for (const s of R.isl) { const r = s.R - 1.4; if ((x - s.x) * (x - s.x) + (z - s.z) * (z - s.z) < r * r) return true; }
  for (const b of R.br) { if (!b.on || b.k < 0.98) continue; const A = R.isl[b.a], dx = x - A.x, dz = z - A.z, t = dx * b.ux + dz * b.uz, l = -dx * b.uz + dz * b.ux; if (t >= 0 && t <= b.D && Math.abs(l) <= b.w / 2 - 0.7) return true; }
  return false;
}
function rlmIslandAt(x, z) { const R = G.realm; if (!R) return null; for (const s of R.isl) if (Math.hypot(x - s.x, z - s.z) < s.R) return s; return null; }
function rlmSpot(s, rad, rng) { for (let k = 0; k < 20; k++) { const a = (rng ? rng.next() : Math.random()) * TAU, r = Math.sqrt(Math.random()) * (s.R - (rad || 4)); const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (rlmWalk(x, z)) return [x, z]; } return [s.x, s.z]; }
// ----- the instance: sky, isles, bridges, the Haven -----
function rlmSky(th, grp) {
  const geo = new THREE.SphereGeometry(7000, 32, 20), P = geo.attributes.position, col = new Float32Array(P.count * 3), t = hexRgb(th.sky[0]), h = hexRgb(th.sky[1]), b = hexRgb(th.sky[2]);
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 7000, c = y > 0 ? h.map((v, j) => lerp(v, t[j], Math.pow(y, 0.55))) : h.map((v, j) => lerp(v, b[j], Math.min(1, -y * 3))); col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -2; grp.add(sky);
  const n = 1800, sp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * TAU, v = Math.acos(Math.random() * 1.6 - 0.6), r = 6500; sp[i * 3] = Math.sin(v) * Math.cos(u) * r; sp[i * 3 + 1] = Math.cos(v) * r; sp[i * 3 + 2] = Math.sin(v) * Math.sin(u) * r; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false })); stars.frustumCulled = false; grp.add(stars);
  if (th.aurora) { const tex = gTex('aurora'); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(4800 - i * 500, 4800 - i * 500, 1500, 40, 1, true, -1.2 + i * 0.5, 2.6), new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: tex ? 0.55 : 0.12, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.position.y = 1400 + i * 200; m.rotation.y = Math.PI / 2; grp.add(m); } }
  for (const [y, op, r] of [[-230, 0.9, 5200], [-120, 0.35, 3800]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(th.fog).multiplyScalar(0.8), transparent: true, opacity: op, depthWrite: false })); c.rotation.x = -Math.PI / 2; c.position.y = y; grp.add(c); }
}
function rlmIsleProp(L, kind, x, y, z, rng, th) {
  const s = rng.range(0.8, 1.6);
  if (kind === 'rock') { gP(L, GEO.boulderHi || GEO.ico, x, y + 1.2 * s, z, 3 * s, 2.4 * s, 3 * s, th.rock, 0, rng.range(0, 3), 0, 'r'); if (rng.chance(0.4)) gG(L, GEO.box, x, y + 0.05, z + 2.5 * s, 0.25, 0.1, 3 * s, th.acc, 0, rng.range(0, 3), 0); }
  else if (kind === 'mush') { const h = rng.range(2, 6) * s; gSeg(L, [x, y, z], [x, y + h, z], 0.35 * s, '#8a7a9a'); gP(L, GEO.sph, x, y + h, z, 3 * s, 1.2 * s, 3 * s, '#7a3ac0'); gG(L, GEO.sph, x, y + h - 0.3, z, 2.6 * s, 0.3, 2.6 * s, th.acc); }
  else if (kind === 'crystal') { for (let i = 0; i < 3; i++) gP(L, GEO.cone4, x + rng.range(-1, 1), y + 1.8 * s, z + rng.range(-1, 1), 1.4 * s, 4 * s * rng.range(0.6, 1.4), 1.4 * s, rng.chance(0.5) ? '#c8e8ff' : '#90b8d8', rng.range(-0.4, 0.4), 0, rng.range(-0.4, 0.4)); }
  else if (kind === 'bell') { gSeg(L, [x, y, z], [x, y + 4.5 * s, z], 0.2, '#2a2420'); gSeg(L, [x - 1.2 * s, y + 4.5 * s, z], [x + 1.2 * s, y + 4.5 * s, z], 0.15, '#2a2420'); gP(L, GEO.cone, x, y + 3.4 * s, z, 1.6 * s, 1.8 * s, 1.6 * s, '#4a8a74'); }
  else if (kind === 'meteor') { gP(L, GEO.ico, x, y + 0.6 * s, z, 2.4 * s, 1.6 * s, 2.4 * s, '#2a2028', 0, rng.range(0, 3), 0); gG(L, GEO.box, x, y + 1.2 * s, z, 0.25, 1.2 * s, 2 * s, '#ff8a3a', 0, rng.range(0, 3), 0); }
  else if (kind === 'gear') { gP(L, GEO.cyl, x, y + 1.6 * s, z, 3.2 * s, 0.5, 3.2 * s, '#6a4a2a', Math.PI / 2, rng.range(0, 3), 0); gSeg(L, [x, y, z + 1], [x, y + 3 * s, z + 1], 0.25, '#3a3230'); }
  else if (kind === 'clock') { gP(L, GEO.box, x, y + 2.4 * s, z, 1.4 * s, 4.8 * s, 1.4 * s, '#8a8c94'); gP(L, GEO.cyl, x, y + 4 * s, z - 0.75 * s, 1.2 * s, 0.1, 1.2 * s, '#d8d0b8', Math.PI / 2, 0, 0); }
}
function rlmIsle(L, s, th, rng) {
  const top = s.tier === 'H' ? '#4a5a3a' : th.top;
  gP(L, GEO.cyl8, s.x, s.y - 1.6, s.z, s.R * 2, 3.2, s.R * 2, top, 0, rng.range(0, 3), 0, s.tier === 'H' ? 'g' : 'r');
  gP(L, GEO.cone, s.x, s.y - 3.2 - s.R * 0.9, s.z, s.R * 1.95, s.R * 1.8, s.R * 1.95, th.rock, Math.PI, 0, 0, 'r');
  for (let i = 0; i < 5; i++) { const a = rng.range(0, TAU), r = rng.range(0.3, 0.75) * s.R; gP(L, GEO.cone, s.x + Math.cos(a) * r, s.y - 6 - s.R * 0.7, s.z + Math.sin(a) * r, s.R * 0.45, s.R * rng.range(0.8, 1.4), s.R * 0.45, th.rock, Math.PI, 0, 0, 'r'); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + rng.range(-0.1, 0.1); gP(L, GEO.boulderHi || GEO.ico, s.x + Math.cos(a) * (s.R - 1), s.y - 0.6, s.z + Math.sin(a) * (s.R - 1), rng.range(3, 6), rng.range(1.6, 3), rng.range(3, 6), th.rock, 0, a, 0, 'r'); }
  if (s.tier === 'H') return;
  for (let i = 0; i < Math.round(s.R / 4); i++) { const a = rng.range(0, TAU), r = rng.range(0.35, 0.85) * (s.R - 3); rlmIsleProp(L, th.prop, s.x + Math.cos(a) * r, s.y, s.z + Math.sin(a) * r, rng, th); }
  gG(L, GEO.cyl, s.x, s.y + 0.04, s.z, s.R * 1.2, 0.05, s.R * 1.2, shadeHex(th.acc, 0.35));
}
function shadeHex(h, k) { const c = new THREE.Color(h).multiplyScalar(k); return '#' + c.getHexString(); }
function rlmHaven(L, s, rng, grp, cols) {
  G._noHc = true;
  try {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + (i / 9) * TAU * 0.86 + 0.45, r = 37, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, hr = new RNG('haven' + i), w = hr.range(7, 9.5), d = hr.range(5.5, 7);
      manorItems(L.it, x, s.y, z, w, hr.range(3.4, 4.6), d, -a + Math.PI / 2 + Math.PI, jit(hr, C('#a89878'), 0.08), jit(hr, C('#4a3a5a'), 0.1), hr, {});
      cols.push({ x, z, r: Math.max(w, d) * 0.55 });
    }
  } finally { G._noHc = false; }
  gP(L, GEO.cyl8, s.x, s.y + 0.5, s.z, 9, 1, 9, '#6a6458'); gP(L, GEO.cyl8, s.x, s.y + 1.6, s.z, 2, 3, 2, '#7a7468'); gG(L, GEO.ico, s.x, s.y + 4, s.z, 1.6, 2.2, 1.6, '#ffd890'); cols.push({ x: s.x, z: s.z, r: 4.6 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + TAU / 16, x = s.x + Math.cos(a) * 14, z = s.z + Math.sin(a) * 14; gSeg(L, [x, s.y, z], [x, s.y + 7, z], 0.2, '#3a3028'); gP(L, GEO.box, x + 0.9, s.y + 5.6, z, 1.6, 2.6, 0.06, i % 2 ? '#7a2a2a' : '#2a3a6a'); }
  // the gate toward the isles
  const gx = s.x, gz = s.z - s.R + 3;
  for (const k of [-1, 1]) gP(L, GEO.box, gx + k * 5, s.y + 5, gz, 1.6, 10, 1.6, '#8a8478', 0, 0, 0, 'r');
  gP(L, GEO.box, gx, s.y + 10.4, gz, 12.6, 1.4, 2, '#8a8478', 0, 0, 0, 'r'); gG(L, GEO.ico, gx, s.y + 11.8, gz, 1.2, 1.6, 1.2, '#ffe0a0');
  return { x: gx, z: gz + 3 };
}
function rlmBridgeMesh(b, R, th) {
  const A = R.isl[b.a], B = R.isl[b.b], g = new THREE.Group(), L = GL0(), a0 = A.R - 2, a1 = b.D - B.R + 2, n = Math.max(2, Math.round((a1 - a0) / 6));
  for (let i = 0; i < n; i++) {
    const t0 = a0 + ((a1 - a0) * i) / n, t1 = a0 + ((a1 - a0) * (i + 1)) / n, y0 = lerp(A.y, B.y, i / n), y1 = lerp(A.y, B.y, (i + 1) / n);
    const p0 = [A.x + b.ux * t0, y0 - 0.5, A.z + b.uz * t0], p1 = [A.x + b.ux * t1, y1 - 0.5, A.z + b.uz * t1];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], len = Math.hypot(dx, dy, dz), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx / len, dy / len, dz / len));
    L.gl.push({ geo: GEO.box, m: new THREE.Matrix4().compose(new THREE.Vector3((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2), q, new THREE.Vector3(b.w, 1, len + 0.2)), c: C(shadeHex(th.bridge, 0.55)) });
    for (const sd of [-1, 1]) L.gl.push({ geo: GEO.box, m: new THREE.Matrix4().compose(new THREE.Vector3((p0[0] + p1[0]) / 2 - b.uz * sd * b.w / 2, (p0[1] + p1[1]) / 2 + 0.6, (p0[2] + p1[2]) / 2 + b.ux * sd * b.w / 2), q, new THREE.Vector3(0.3, 0.3, len + 0.2)), c: C(th.bridge) });
  }
  gFinish(L, g); g.visible = false; return g;
}
function rlmBuildWorld() {
  const R = G.realm, god = GODS[R.g], th = god.th, grp = new THREE.Group(), rng = new RNG('realm|' + R.g), L = GL0(), cols = [];
  setPropPalette && setPropPalette('high');
  rlmSky(th, grp);
  for (const s of R.isl) rlmIsle(L, s, th, rng);
  R.gate = rlmHaven(L, R.isl[0], rng, grp, cols);
  gFinish(L, grp);
  for (const b of R.br) { b.mesh = rlmBridgeMesh(b, R, th); grp.add(b.mesh); b.mesh.visible = b.on; b.mesh.scale.set(1, 1, 1); }
  // the Sage's lantern-lit stand on the Haven
  R.godRoot = new THREE.Group(); R.godRoot.rotation.y = Math.PI; grp.add(R.godRoot);
  const arena = { group: grp, r: 650, colliders: cols, lamps: [], h: rlmH, floor: 'stone', realm: true };
  if (G.arena && G.arena.group) { G.combatGroup.remove(G.arena.group); disposeGroup(G.arena.group); }
  G.arena = arena; G.combatGroup.add(grp);
  rlmSageModel();
}
function rlmSetGod(form) {
  const R = G.realm;
  if (R.godObj) { R.godRoot.remove(R.godObj.grp); disposeGroup(R.godObj.grp); }
  R.godObj = buildGod(R.g, form); R.godObj.form = form; R.godRoot.add(R.godObj.grp); R.godRoot.position.y = 0;
}
const rlmW = (p) => ({ x: -p[0], y: p[1], z: -p[2] }); // model space → world (the god is turned to face the isles)
function rlmSageModel() {
  const R = G.realm; if (!R) return;
  try {
    const m = buildHumanoid({ skin: '#d8c8b0', cloth: '#2e2440', sc: 1.06, weapon: 'staff', rid: 'human', armor: false, hair: '#e8e8e8', cape: '#1a1428', hs: 2, hood: true }, { name: 'The Sage of Calamity', role: 'sage' });
    const s = R.isl[0]; m.g.position.set(s.x + 3, s.y, s.z - 6); m.g.rotation.y = Math.PI;
    const lb = labelSprite('The Sage of Calamity', '#d9a8ff'); lb.position.set(s.x + 3, s.y + 3.2, s.z - 6); G.arena.group.add(m.g, lb); R.sage = { m, pos: m.g.position, h: 2.4, yaw: Math.PI };
  } catch (e) { R.sage = null; }
}
// ----- who stands with you: everyone you helped (most-helped first), then volunteers -----
function realmRoster() {
  const X = ext(), H = X.helped || {}, ids = new Set(Object.keys(H).concat(Object.keys(G.qn || {}))), out = [];
  for (const id of ids) {
    const h = H[id] || {}, base = genCitizen(id, h.role || 'citizen', false);
    out.push({ id, name: h.name || base.name, raceId: h.raceId || base.raceId, role: h.role || 'citizen', town: h.town || 'the Sunderlands', n: (G.qn || {})[id] || 1 });
  }
  out.sort((a, b) => b.n - a.n);
  const list = out.slice(0, 10);
  for (let i = 0; list.length < 6; i++) { const v = genCitizen('realmvol' + i, 'citizen', false); list.push({ id: v.id, name: v.name, raceId: v.raceId, role: 'volunteer', town: 'the Haven', n: 0, vol: true }); }
  return list;
}
function rlmMakeNpc(r, lvl) {
  const race = RACE_BY_ID[r.raceId] || RACES[0], cls = CLASSES[hashStr(r.id) % CLASSES.length];
  const ch = { name: r.name, race, cls, level: Math.max(1, lvl), xp: 0, weapon: null, gear: {}, comp: null };
  ch.kit = genKit(WORLD_SEED + '|realm|' + r.id, race, cls);
  const a = makeAlly(ch); a.realmNpc = r;
  try { const lb = labelSprite(r.name + (r.vol ? ' • Volunteer' : ' • of ' + r.town), r.vol ? '#c8d8e8' : '#ffe0a0'); lb.position.y = a.h + 1.1; lb.scale.multiplyScalar(0.8); a.mesh.add(lb); a.tag = lb; } catch (e) {}
  return a;
}
// ----- entering and leaving -----
function enterRealm() {
  const P = G.P, X = ext(); X.realm = X.realm || {}; const RS = X.realm;
  if (!P || G.state !== 'explore' || G.realm) return;
  RS.inside = true; RS.cp = RS.cp || { g: 0, f: 0 }; if (RS.cp.g >= GODS.length) RS.cp = { g: 0, f: 0 };
  G.state = 'transition'; fade(true);
  setTimeout(() => {
    try {
      G.savedPos = P.pos.clone(); G.savedYaw = P.yaw;
      G.world.visible = false; G.inArena = true;
      const lay = rlmLayout();
      G.realm = { g: RS.cp.g, f: RS.cp.f, phase: 'haven', isl: lay.isl, br: lay.br, hp: 1000, ev: {}, marks: [], hands: [], anchors: [], beams: [], hidden: new Map(), ui: '', t: 0, npcs: [] };
      G.encPack = { id: 'godrealm', kind: 'realm', level: P.ch.level, fam: godFam(GODS[RS.cp.g], 0), comp: [], biome: 'plains' };
      G.enemies = []; G.proj = []; G.zones = []; G.timers = []; G.waves = []; G.waveI = 0; G.xpGain = 0; G.goldGain = 0; G.kills = 0; G.allies = [];
      rlmBuildWorld(); rlmSetGod(RS.cp.f);
      G.state = 'combat';
      G.party.forEach((c, i) => { const a = makeAlly(c); G.allies.push(a); G.combatGroup.add(a.mesh); G.combatGroup.add(a.bar); });
      for (const r of realmRoster()) { const a = rlmMakeNpc(r, (P.ch.level || 1) - 2); G.allies.push(a); G.realm.npcs.push(a); G.combatGroup.add(a.mesh); G.combatGroup.add(a.bar); }
      rlmToHaven(true);
      P.dash = null; P.kb.set(0, 0, 0); P.hp = P.maxHp; P.mana = P.maxMana; P.stam = P.maxStam; P.buffs = newBuffs();
      G.mouse.l = G.mouse.r = false;
      fade(false); saveGame();
      if (!RS.arrived) { RS.arrived = true; rlmArrivalCut(); } else banner('The Godrealm', GODS[G.realm.g].name + ' waits beyond the isles. The Haven is safe.', 3400);
    } catch (e) { console.warn('realm', e); leaveRealm(true); }
  }, 620);
}
function leaveRealm(quiet) {
  const R = G.realm, P = G.P, X = ext();
  if (X.realm) X.realm.inside = false;
  const go = () => {
    rlmRestoreScene();
    if (G.state === 'dead') { try { $('gameover').classList.add('hidden'); } catch (e) {} }
    leaveArena(); G.realm = null; G.encPack = null;
    try { $('realmui').style.display = 'none'; } catch (e) {}
    if (G.savedPos) P.pos.copy(G.savedPos); P.yaw = G.savedYaw || 0; P.pos.y = heightAt(P.pos.x, P.pos.z);
    P.down = false; P.dead = false; P.hp = Math.max(P.hp, P.maxHp * 0.5);
    G.state = 'explore'; G.graceT = 6; G.curBiome = ''; G.fKey = ''; syncFollowers(true); updateChunks(P.pos.x, P.pos.z, 30); saveGame(); fade(false);
  };
  if (quiet) { go(); return; }
  G.state = 'transition'; fade(true); setTimeout(go, 600);
}
function rlmRestoreScene() {
  const R = G.realm; if (!R) return;
  for (const [o] of R.hidden) o.visible = true; R.hidden = new Map();
  if (G.camera && G.camera.far !== 1500) { G.camera.far = 1500; G.camera.near = 0.1; G.camera.updateProjectionMatrix && G.camera.updateProjectionMatrix(); }
}
function rlmToHaven(first) {
  const R = G.realm, P = G.P, s = R.isl[0];
  R.phase = 'haven'; R.hp = 1000; R.openB = R.openC = false;
  for (const b of R.br) { b.on = false; b.k = 0; if (b.mesh) b.mesh.visible = false; }
  rlmClearFoes();
  P.pos.set(s.x + 6, s.y, s.z + 24); P.yaw = 0.15; P.pitch = 0.22; P._rx = P.pos.x; P._rz = P.pos.z;
  let i = 0; for (const a of G.allies) {
    a.down = false; a.dead = false; a.hp = a.maxHp; if (a.m && a.m.g) a.m.g.rotation.z = 0; if (a.bar) a.bar.visible = true;
    const ang = (i / Math.max(1, G.allies.length)) * TAU + 0.3, r = a.realmNpc ? 20 + (i % 3) * 3 : 6; a.pos.set(s.x + Math.cos(ang) * r, s.y, s.z + Math.sin(ang) * r + (a.realmNpc ? 0 : 18)); a._rx = a.pos.x; a._rz = a.pos.z;
    a.post = a.realmNpc ? { x: a.pos.x, z: a.pos.z } : null; i++;
  }
  hideBossBar();
}
// ----- the fight -----
function rlmClearFoes() {
  const R = G.realm;
  for (const e of G.enemies) { G.combatGroup.remove(e.mesh); if (e.bar) G.combatGroup.remove(e.bar); }
  G.enemies = [];
  for (const m of R.marks) for (const o of m.objs) { G.fxGroup.remove(o); }
  R.marks = [];
  for (const h of R.hands) if (h.g && h.g.parent) h.g.parent.remove(h.g);
  R.hands = [];
  for (const a of R.anchors) if (a.beam && a.beam.parent) a.beam.parent.remove(a.beam);
  R.anchors = [];
  for (const p of G.proj) G.fxGroup.remove(p.m); G.proj = [];
  for (const z of G.zones) { G.fxGroup.remove(z.m); if (z.spk) G.fxGroup.remove(z.spk); } G.zones = [];
  G.timers = []; R.aid = null;
  for (let i = G.allies.length - 1; i >= 0; i--) { const a = G.allies[i]; if (a.kind === 'minion' || a.militia) { G.combatGroup.remove(a.mesh); if (a.bar) G.combatGroup.remove(a.bar); G.allies.splice(i, 1); } }
}
const rlmLv = () => Math.max(1, (G.P.ch.level || 1) + 2);
const rlmDmg = (t, k) => (t.maxHp || 100) * k * (100 + (t.def || 0)) / 100;
function rlmSrc() { const R = G.realm, god = GODS[R.g]; if (!R.src) R.src = { id: -77, team: 'e', kind: 'enemy', name: god.name, pos: new THREE.Vector3(0, 0, 0), level: rlmLv(), atk: 1, crit: 0, buffs: newBuffs(), fam: { el: god.el }, boss: true, hp: 1, maxHp: 1, dead: false }; R.src.name = god.name; return R.src; }
function rlmStation(kind, x, z, o) { // something stationary you strike: anchors, hands
  const R = G.realm, god = GODS[R.g], fam = Object.assign({}, godFam(god, 0), { id: 'realm_' + kind, name: o.name, shape: 'wisp', abil: 'none' });
  const e = makeEnemy(fam, rlmLv(), { elite: true });
  for (const c of e.m.g.children) c.visible = false;
  e.m.g.add(o.mesh); e.spd = 0; e.abil = 'none'; e.atk *= o.atk || 0.25; e.r = o.r; e.h = o.h; e.maxHp *= o.hpK; e.hp = e.maxHp; e.realmKind = kind; e.name = o.name;
  e.pos.set(x, rlmH(x, z), z); e._rx = x; e._rz = z; e.ai.st = 'chase'; e.ai.t = 0;
  if (e.bar) e.bar.scale.multiplyScalar(2);
  G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar);
  return e;
}
function rlmAnchor(s, tier) {
  const R = G.realm, god = GODS[R.g], [x, z] = rlmSpot(s, 8), g = new THREE.Group(), L = GL0();
  gP(L, GEO.cyl8, 0, 0.5, 0, 6, 1, 6, '#3a3438', 0, 0, 0, 'r'); gG(L, GEO.ico, 0, 6, 0, 3, 9, 3, god.th.acc); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; gP(L, GEO.cone4, Math.cos(a) * 2.6, 3, Math.sin(a) * 2.6, 1, 6, 1, '#4a4448', Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
  gFinish(L, g);
  const e = rlmStation('anchor', x, z, { name: 'Anchor of ' + god.name, mesh: g, r: 2.6, h: 11, hpK: 2.6 + tier * 1.4, atk: 0.3 });
  e.tier = tier;
  const hp = rlmW(R.godObj.heart), y0 = s.y + 10, d = Math.hypot(hp.x - x, hp.y - y0, hp.z - z);
  const beam = new THREE.Mesh(GEO.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(god.th.acc), transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  beam.scale.set(0.9, d, 0.9); beam.position.set((x + hp.x) / 2, (y0 + hp.y) / 2, (z + hp.z) / 2); beam.quaternion.setFromUnitVectors(GUP, new THREE.Vector3(hp.x - x, hp.y - y0, hp.z - z).normalize());
  G.arena.group.add(beam); e.beam = beam; R.anchors.push(e);
  return e;
}
function startTrial(f, retry) {
  const R = G.realm, god = GODS[R.g], P = G.P;
  R.f = f; R.hp = 1000; R.openB = R.openC = false; R.evN = 0; R.endPending = false;
  rlmClearFoes();
  if (!R.godObj || R.godObj.form !== f) rlmSetGod(f);
  for (const b of R.br) { b.on = b.tier === 'A'; b.k = b.on ? 1 : 0; if (b.mesh) { b.mesh.visible = b.on; b.mesh.scale.set(1, 1, 1); } }
  const A = R.isl.filter((s) => s.tier === 'A');
  P.pos.set(A[0].x, A[0].y, A[0].z + 12); P.yaw = 0; P.pitch = 0.25; P._rx = P.pos.x; P._rz = P.pos.z; P.down = false; P.hp = P.maxHp; P.stam = P.maxStam; P.mana = P.maxMana;
  let i = 0;
  for (const a of G.allies) {
    a.down = false; a.dead = false; a.hp = a.maxHp; if (a.m && a.m.g) a.m.g.rotation.z = 0; if (a.bar) a.bar.visible = true;
    if (a.realmNpc) { const s = A[i % A.length], [x, z] = rlmSpot(s, 6); a.pos.set(x, s.y, z); a.post = { x, z }; i++; }
    else { a.pos.set(P.pos.x + (i % 2 ? 3 : -3), P.pos.y, P.pos.z + 3); a.post = null; }
    a._rx = a.pos.x; a._rz = a.pos.z;
  }
  [A[1], A[2], A[3]].forEach((s) => rlmAnchor(s, 0));
  R.ev = { judg: 16, slam: 11, wave: 4, storm: 8, npc: 26 };
  if (f === 1) for (const k in R.ev) R.ev[k] *= 0.75;
  R.phase = 'trial';
  banner(f ? god.f2 : god.name + ', ' + god.title, retry ? 'The realm remembers. Again — from this form.' : f ? 'The second form. Break its anchors, take the bridges, strike the heart.' : 'Break its anchors. As it weakens, bridges of light open toward its heart.', 3800);
}
function rlmBeginFromHaven() {
  const R = G.realm; if (!R || R.phase !== 'haven') return;
  R.phase = 'intro';
  if (R.f === 0) rlmIntroCut(() => startTrial(0)); else startTrial(R.f);
}
function godDmg(n, why) {
  const R = G.realm; if (!R || R.phase !== 'trial' || n <= 0) return;
  R.hp = Math.max(0, R.hp - n);
  const h = rlmW(R.godObj.heart); fxBurst({ x: h.x, y: h.y, z: h.z }, hexInt(GODS[R.g].th.acc), 20, 30);
  if (why) toast(why);
  if (!R.openB && R.hp <= 660) rlmOpen('B');
  if (!R.openC && R.hp <= 330) rlmOpen('C');
  if (R.hp <= 0) R.endPending = true; // handled next tick: ending a form clears the projectile list, which must not happen mid-update
}
function rlmOpen(tier) {
  const R = G.realm, god = GODS[R.g];
  if (tier === 'B') R.openB = true; else R.openC = true;
  for (const b of R.br) if (b.tier === tier) { b.on = true; b.k = 0; if (b.mesh) { b.mesh.visible = true; b.mesh.scale.set(1, 1, 0.01); } }
  const isl = R.isl.filter((s) => s.tier === tier);
  if (tier === 'B') { rlmAnchor(isl[2], 1); rlmAnchor(isl[3], 1); } else isl.forEach((s) => rlmAnchor(s, 2));
  // the bravest move up
  const npcs = G.allies.filter((a) => a.realmNpc && !a.down); npcs.slice(0, tier === 'B' ? 4 : 3).forEach((a, i) => { const s = isl[i % isl.length], [x, z] = rlmSpot(s, 6); a.post = { x, z }; });
  G.shake = 0.5; sfx('boom');
  banner(tier === 'B' ? god.name + ' reels' : 'The Throne Steps are open', tier === 'B' ? 'Bridges of light reach the inner isles.' : 'Break the last anchors on the Throne Steps!', 3600);
  const n = npcs[0]; if (n) toast(n.name + ': ' + (tier === 'B' ? '“The bridges! Forward, all of you — forward!”' : '“We can reach it! For everyone it ever took — CHARGE!”'));
}
// ----- what the god does -----
function rlmTargets() { return [G.P].concat(G.allies.filter((a) => a.kind === 'ally' && !a.down && !a.dead)); }
function rlmJudgement() {
  const R = G.realm, god = GODS[R.g], fp = rlmW(R.godObj.face), col = hexInt(god.th.acc), list = rlmTargets();
  const jid = (R.jid = (R.jid || 0) + 1);
  banner(god.name, 'passes judgement on every soul it can see — move!', 2200); G.shake = Math.max(G.shake, 0.2); sfx('boom');
  for (const t of list) {
    const x = t.pos.x, z = t.pos.z, y = rlmH(x, z), objs = [];
    const ring = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + 0.08, z); ring.scale.setScalar(3.8);
    const d = Math.hypot(fp.x - x, fp.y - y, fp.z - z), ln = new THREE.Mesh(GEO.cyl, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
    ln.scale.set(0.35, d, 0.35); ln.position.set((x + fp.x) / 2, (y + fp.y) / 2, (z + fp.z) / 2); ln.quaternion.setFromUnitVectors(GUP, new THREE.Vector3(fp.x - x, fp.y - y, fp.z - z).normalize());
    G.fxGroup.add(ring, ln); objs.push(ring, ln);
    R.marks.push({ x, y, z, t: 3.1, objs, ln, fp, d, tgt: t, done: false, jid });
    if (t !== G.P && Math.random() < 0.6) G.timers.push({ t: 1.4 + Math.random() * 0.8, fn: () => { if (t.down || t.dead) return; for (let k = 0; k < 6; k++) { const a = Math.random() * TAU, nx = t.pos.x + Math.cos(a) * 6.5, nz = t.pos.z + Math.sin(a) * 6.5; if (rlmWalk(nx, nz)) { t.pos.x = nx; t.pos.z = nz; t._rx = nx; t._rz = nz; fxText(t, 'DODGE', '#c8e8ff'); break; } } } });
  }
}
function rlmTickMarks(dt) {
  const R = G.realm;
  for (let i = R.marks.length - 1; i >= 0; i--) {
    const m = R.marks[i]; m.t -= dt;
    if (!m.done) {
      m.objs[0].material.opacity = 0.3 + 0.3 * Math.sin(G.time * 18);
      if (m.t <= 0.35) {
        m.done = true; m.ln.scale.x = m.ln.scale.z = 3.2; m.ln.material.opacity = 0.95;
        fxBurst({ x: m.x, y: m.y + 1, z: m.z }, m.ln.material.color.getHex(), 16, 10); fxRing({ x: m.x, y: m.y, z: m.z }, 4, 0xffffff, 0.4); sfx('boom');
        for (const f of rlmTargets()) if (f._jhit !== m.jid && Math.hypot(f.pos.x - m.x, f.pos.z - m.z) < 3.9) { f._jhit = m.jid; hurt(f, rlmDmg(f, f === G.P ? 0.3 : 0.4), rlmSrc()); }
      }
    } else { m.ln.material.opacity = Math.max(0, m.ln.material.opacity - dt * 3); }
    if (m.t <= 0) { for (const o of m.objs) G.fxGroup.remove(o); R.marks.splice(i, 1); }
  }
}
function rlmSlam() {
  const R = G.realm, god = GODS[R.g], P = G.P;
  let s = rlmIslandAt(P.pos.x, P.pos.z);
  if (!s || s.tier === 'H') { const npc = G.allies.find((a) => a.realmNpc && !a.down); s = npc ? rlmIslandAt(npc.pos.x, npc.pos.z) : null; }
  if (!s || s.tier === 'H') return;
  const tx = clamp(P.pos.x, s.x - s.R + 12, s.x + s.R - 12), tz = clamp(P.pos.z, s.z - s.R + 12, s.z + s.R - 12), x = lerp(tx, s.x, 0.4), z = lerp(tz, s.z, 0.4);
  telegraph(x, z, 14, 2.6, hexInt(god.th.acc), rlmDmg(P, 0.42), rlmSrc());
  const hand = godHand(god); hand.position.set(x, s.y + 420, z); hand.rotation.y = Math.atan2(x, z) + Math.PI; G.arena.group.add(hand);
  R.hands.push({ g: hand, x, z, y: s.y, t: 0, st: 'down', e: null });
  toast(god.name + ' brings down its hand on ' + s.name + '!');
}
function rlmTickHands(dt) {
  const R = G.realm;
  for (let i = R.hands.length - 1; i >= 0; i--) {
    const h = R.hands[i]; h.t += dt;
    if (h.st === 'down') {
      const k = Math.min(1, h.t / 2.6); h.g.position.y = h.y + 420 * (1 - k * k);
      if (k >= 1) {
        h.st = 'rest'; h.t = 0; G.shake = Math.max(G.shake, 0.6); fxRing({ x: h.x, y: h.y, z: h.z }, 16, 0xffffff, 0.6);
        h.e = rlmStation('hand', h.x, h.z, { name: 'Hand of ' + GODS[R.g].name, mesh: new THREE.Group(), r: 11, h: 14, hpK: 5, atk: 0.05 });
        h.e.handRef = h; banner('Strike the hand!', 'Every blow on it wounds the god itself', 2200);
      }
    } else if (h.st === 'rest') {
      if (h.t > 12 || !h.e || h.e.dead) { h.st = 'up'; h.t = 0; if (h.e && !h.e.dead) { h.e.dead = true; h.e.fade = 0.01; } }
    } else { h.g.position.y = h.y + 420 * Math.min(1, (h.t / 2.2) * (h.t / 2.2)); if (h.t > 2.2) { h.g.parent && h.g.parent.remove(h.g); R.hands.splice(i, 1); } }
  }
}
function rlmWave() {
  const R = G.realm, god = GODS[R.g], P = G.P, rng = new RNG(Date.now() & 0xffffff);
  const where = [];
  const me = rlmIslandAt(P.pos.x, P.pos.z); if (me && me.tier !== 'H') where.push([me, 3 + R.f * 2]);
  const npc = G.allies.filter((a) => a.realmNpc && !a.down)[rng.int(0, 5)]; const ns = npc && rlmIslandAt(npc.pos.x, npc.pos.z); if (ns && ns !== me && ns.tier !== 'H') where.push([ns, 2 + R.f]);
  for (const [s, n] of where) for (let i = 0; i < n; i++) {
    const [x, z] = rlmSpot(s, 4), e = makeEnemy(godFam(god, i), Math.max(1, rlmLv() - 3), { elite: rng.chance(0.15 + R.f * 0.1), k: i });
    e.pos.set(x, s.y, z); e._rx = x; e._rz = z; e.ai.st = 'chase'; e.ai.t = 0;
    G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar);
    fxBurst({ x, y: s.y + 1, z }, hexInt(god.th.acc), 10, 7);
  }
  return where;
}
function rlmStorm() {
  const R = G.realm, god = GODS[R.g], P = G.P, s = rlmIslandAt(P.pos.x, P.pos.z); if (!s || s.tier === 'H') return;
  const n = 4 + R.f * 3;
  telegraph(P.pos.x, P.pos.z, 4.5, 1.5, hexInt(god.th.acc), rlmDmg(P, 0.16), rlmSrc());
  for (let i = 1; i < n; i++) { const [x, z] = rlmSpot(s, 3); telegraph(x, z, 4.5, 1.4 + Math.random() * 1.2, hexInt(god.th.acc), rlmDmg(P, 0.16), rlmSrc()); }
}
// ----- the people you helped: their strikes, their pleas, their horns -----
const RLM_SPECIAL = ['For {T}! You will not have them!', 'I carried this all the way from {T}. Let us see you swallow it, {G}!', 'This is for everyone it took. Every single one!', '{H}, cover your eyes — I have been saving this!', 'I am only a {R}, but I will not stand and watch!'];
const RLM_AID = ['{H}! They are swarming {I} — I cannot hold them alone!', 'Help! {I} is overrun! Anyone — please!', 'I am cut off on {I}! {H}, if you can hear me — hurry!'];
const RLM_REINF = ['Sound the horns! Haven, to me — to {I}!', 'Reinforcements! Every blade on the Haven, to {I}!', 'You did not think I came alone, did you? Shields up, lads — {I}!'];
function rlmFill(s, a) { const R = G.realm, isl = rlmIslandAt(a.pos.x, a.pos.z); return s.replace(/\{T\}/g, a.realmNpc ? a.realmNpc.town : 'the Haven').replace(/\{G\}/g, GODS[R.g].name).replace(/\{H\}/g, G.P.ch.name.split(' ')[0]).replace(/\{I\}/g, isl ? isl.name : 'the isles').replace(/\{R\}/g, a.realmNpc && a.realmNpc.role !== 'citizen' && a.realmNpc.role !== 'volunteer' ? a.realmNpc.role : 'common soul'); }
function rlmNpcEvent() {
  const R = G.realm, god = GODS[R.g], P = G.P, npcs = G.allies.filter((a) => a.realmNpc && !a.down && !a.dead);
  if (!npcs.length) return;
  const kind = ['special', 'aid', 'reinf'][R.evN++ % 3], a = npcs[Math.floor(Math.random() * npcs.length)], rng = Math.random;
  const H = rlmW(R.godObj.heart), col = god.th.acc;
  if (kind === 'special') {
    const line = rlmFill(RLM_SPECIAL[Math.floor(rng() * RLM_SPECIAL.length)], a);
    playCut([
      { who: a.name, col: '#ffe0a0', line, cam: camClose(a, 0.6, 2.6) },
      { d: 2.6, boom: 0.5, cam: camDolly([a.pos.x + 6, a.pos.y + 4, a.pos.z + 10], [a.pos.x + 2, a.pos.y + 8, a.pos.z + 4], [H.x, H.y, H.z]), fn: () => { for (let k = 0; k < 3; k++) G.timers.push({ t: k * 0.25, fn: () => fxBeam({ x: a.pos.x, y: a.pos.y + 2, z: a.pos.z }, { x: H.x, y: H.y, z: H.z }, 0xffe0a0) }); } },
    ], () => { godDmg(55, a.name + '’s strike wounds ' + god.name + '!'); });
  } else if (kind === 'aid') {
    const s = rlmIslandAt(a.pos.x, a.pos.z); if (!s) return;
    const foes = [];
    for (let i = 0; i < 4 + R.f * 2; i++) { const [x, z] = rlmSpot(s, 4), e = makeEnemy(godFam(god, i + 1), Math.max(1, rlmLv() - 2), { elite: i === 0, k: i }); e.pos.set(x, s.y, z); e._rx = x; e._rz = z; e.ai.st = 'chase'; e.ai.tgt = a; G.enemies.push(e); G.combatGroup.add(e.mesh); if (e.bar) G.combatGroup.add(e.bar); foes.push(e); }
    playCut([{ who: a.name, col: '#ffe0a0', line: rlmFill(RLM_AID[Math.floor(rng() * RLM_AID.length)], a), cam: camClose(a, -0.6, 3) }, { d: 2.2, cam: camOrbit(s.x, s.z, 26, 12, 0, 0.8, 2) }], () => {
      R.aid = { a, foes, until: G.time + 45, isle: s.name };
      banner('Aid ' + a.name, 'on ' + s.name + ' — clear the attackers', 2800);
    });
  } else {
    const s = rlmIslandAt(a.pos.x, a.pos.z); if (!s) return;
    const n = G.allies.filter((x) => x.militia && !x.down).length; if (n >= 6) { R.evN++; return rlmNpcEvent(); }
    const made = [];
    for (let i = 0; i < 3; i++) {
      const rr = new RNG('militia' + R.g + R.f + i + (G.time | 0)), race = rr.pick(RACES), cls = rr.pick(CLASSES), ch = { name: genName(rr, race.style), race, cls, level: Math.max(1, (P.ch.level || 1) - 4), xp: 0, weapon: null, gear: {}, comp: null };
      ch.kit = genKit('militia|' + ch.name, race, cls); const m = makeAlly(ch); m.militia = true; const [x, z] = rlmSpot(s, 5); m.pos.set(x, s.y, z); m._rx = x; m._rz = z; m.post = { x, z };
      try { const lb = labelSprite(ch.name + ' • Haven Militia', '#a8d8ff'); lb.position.y = m.h + 1; lb.scale.multiplyScalar(0.7); m.mesh.add(lb); } catch (e) {}
      G.allies.push(m); G.combatGroup.add(m.mesh); G.combatGroup.add(m.bar); made.push(m);
    }
    playCut([{ who: a.name, col: '#ffe0a0', line: rlmFill(RLM_REINF[Math.floor(rng() * RLM_REINF.length)], a), cam: camClose(a, 0.5, 2.8), fn: () => sfx('horn') },
      { d: 2.6, cam: camOrbit(s.x, s.z, 20, 7, 1, 2, 2), fn: () => { for (const m of made) { fxRing(m.pos, 2.4, 0xa8d8ff, 0.6); fxBurst({ x: m.pos.x, y: m.pos.y + 1, z: m.pos.z }, 0xa8d8ff, 10, 6); } } }], () => toast('Haven Militia join the fight on ' + s.name + '.'));
  }
}
function rlmTickAid() {
  const R = G.realm, A = R.aid; if (!A) return;
  const left = A.foes.filter((e) => !e.dead).length;
  if (!left) { R.aid = null; heal(G.P, G.P.maxHp * 0.3); toast(A.a.name + ': “You came! Now — together!”'); G.timers.push({ t: 1.2, fn: () => { const H = rlmW(R.godObj.heart); fxBeam({ x: A.a.pos.x, y: A.a.pos.y + 2, z: A.a.pos.z }, H, 0xffe0a0); godDmg(60, A.a.name + ' and you strike together!'); } }); return; }
  if (G.time > A.until || A.a.down) { R.aid = null; if (!A.a.down) { A.a.hp = 1; hurt(A.a, 999999, rlmSrc()); } toast(A.a.name + ' falls on ' + A.isle + '. They will rise when the form breaks.'); }
}
// ----- forms, checkpoints, the end of a god -----
function rlmFormEnd() {
  const R = G.realm, god = GODS[R.g], X = ext();
  R.phase = 'formcut'; addXp(G.xpGain); G.xpGain = 0;
  for (const e of G.enemies) if (!e.dead) { fxBurst({ x: e.pos.x, y: e.pos.y + 1, z: e.pos.z }, 0xffffff, 8, 5); }
  rlmClearFoes();
  const F = rlmW(R.godObj.face);
  if (R.f === 0) {
    playCut([
      { who: god.name, col: god.th.acc, line: god.form, cam: camDolly([F.x * 0.5, F.y * 0.4, 330], [F.x * 0.3, F.y * 0.6, 260], [F.x, F.y, F.z]), boom: 0.6 },
      { d: 3.4, boom: 1, cam: camDolly([60, 120, 330], [20, 160, 300], [F.x, F.y - 40, F.z]), fn: () => { rlmSetGod(1); G.shake = 1; fxBurst({ x: F.x, y: F.y, z: F.z }, 0xffffff, 30, 40); } },
      { who: god.f2, col: god.th.acc, line: god.taunt, cam: camDolly([0, 60, 360], [0, 90, 320], [F.x, F.y, F.z]) },
    ], () => { X.realm.cp = { g: R.g, f: 1 }; saveGame(); toast('Checkpoint saved — ' + god.f2 + '.'); startTrial(1); });
  } else rlmGodDeath();
}
function rlmGodDeath() {
  const R = G.realm, god = GODS[R.g], X = ext(), F = rlmW(R.godObj.face), P = G.P;
  const npc = G.allies.find((a) => a.realmNpc && !a.vol) || G.allies.find((a) => a.realmNpc);
  playCut([
    { who: god.f2, col: god.th.acc, line: god.death, cam: camDolly([0, 40, 360], [0, 30, 330], [F.x, F.y, F.z]), boom: 0.8, fn: () => { R.sink = 0.001; } },
    { d: 4.2, boom: 1.2, cam: camDolly([120, 80, 380], [60, 40, 420], [0, 100, 0]) },
    npc ? { who: npc.name, col: '#ffe0a0', line: 'It is gone. One of seven... and I am still breathing. {H}, I am still breathing!'.replace('{H}', P.ch.name.split(' ')[0]), cam: camClose(npc, 0.5, 2.6) } : null,
    { line: (R.g + 1 < GODS.length ? 'The isles shudder as the god falls into the abyss. ' + (GODS.length - R.g - 1) + ' remain.' : 'The last god falls, and the realm of the gods begins to come apart.'), cam: camOrbit(0, 300, 160, 70, 1.2, 2.0, 20) },
  ], () => {
    const lv = P.ch.level || 1, rng = new RNG('godloot' + R.g + G.seed); G.gold += 600 + R.g * 250; addXp(xpNeed(lv) * 2);
    try { const it = genItem(rng, lv + 3, rng.chance(0.5) ? 'weapon' : randSlot(rng), 7, P.ch.cls); it.q = 7; it.name = it.name.replace(/^\S+/, 'Godslayer’s'); delete it.fx; giveItem(it, true); toast('Spoils of ' + god.name + ': ' + it.name); } catch (e) {}
    X.realm.slain = (X.realm.slain || []).filter((id) => id !== god.id).concat(god.id); X.realm.cp = { g: R.g + 1, f: 0 };
    saveGame();
    if (R.g + 1 >= GODS.length) { rlmEnding(); return; }
    fade(true);
    setTimeout(() => { R.g++; R.f = 0; R.sink = 0; G.encPack.fam = godFam(GODS[R.g], 0); rlmBuildWorld(); rlmSetGod(0); rlmToHaven(); fade(false); banner('The Last Haven', GODS[R.g].name + ', ' + GODS[R.g].title + ', stirs beyond the isles. Rest — then face it at the gate.', 4200); }, 650);
  });
}
function rlmEnding() {
  const R = G.realm, X = ext(), P = G.P, H = P.ch.name.split(' ')[0];
  X.realm.won = true; X.realm.inside = false;
  const npcs = G.allies.filter((a) => a.realmNpc && !a.vol), sage = R.sage;
  fade(true);
  setTimeout(() => {
    rlmClearFoes(); rlmToHaven(); fade(false);
    const shots = [
      { line: 'The seventh god is gone. Above the Haven the sky cracks like old glass, and through the cracks — for the first time in an age — comes ordinary daylight.', cam: camOrbit(R.isl[0].x, R.isl[0].z, 40, 18, 0, 1.2, 4) },
      sage ? { who: 'The Sage of Calamity', col: '#d9a8ff', line: 'Twenty-eight calamities. Seven gods. The prophecy ends where it began: with one stubborn soul who would not stop walking. ' + H + ', it is finished.', cam: camClose(sage, 0.4, 2.6) } : null,
    ];
    npcs.slice(0, 3).forEach((a, i) => shots.push({ who: a.name, col: '#ffe0a0', line: ['Back in ' + a.realmNpc.town + ' they will never believe this. I hardly believe it.', 'You did a little errand for me once. Look where it led us.', 'Whatever comes next — we build it. All of us.'][i], cam: camClose(a, i % 2 ? -0.5 : 0.5, 2.6) }));
    shots.push({ line: 'The realm of the gods fades like a dream at dawn, and the Sunderlands are whole.', cam: camOrbit(R.isl[0].x, R.isl[0].z, 70, 40, 2, 3, 0) });
    playCut(shots, () => { leaveRealm(); setTimeout(() => banner('The Sunderlands endure', 'The prophecy is fulfilled. The world is yours to wander.', 6000), 900); });
  }, 650);
}
// ----- cutscenes: arrival and each god's entrance -----
function rlmArrivalCut() {
  const R = G.realm, god = GODS[R.g], s = R.isl[0], F = rlmW(R.godObj.face), npc = G.allies.find((a) => a.realmNpc && !a.vol), H = G.P.ch.name.split(' ')[0];
  playCut([
    { line: 'Beyond the portal there is no ground — only isles of stone adrift in an endless sky, and at their heart, a shape too large to be a shape.', cam: camDolly([s.x + 30, 40, s.z + 60], [s.x, 60, s.z + 10], [F.x, F.y * 0.7, F.z]) },
    R.sage ? { who: 'The Sage of Calamity', col: '#d9a8ff', line: 'The Godrealm. The seven who fed the calamities to the world sleep here. Everyone whose life you touched has followed you through — the gate remembers its debts.', cam: camClose(R.sage, 0.5, 2.6) } : null,
    npc ? { who: npc.name, col: '#ffe0a0', line: 'You helped me once, ' + H + ', when no one else would. I came to return the favour. So did the rest of us.', cam: camClose(npc, -0.4, 2.6) } : null,
    { line: 'This is the Last Haven. Rest here. When you are ready, go to the gate.', cam: camOrbit(s.x, s.z, 46, 22, 0.5, 1.4, 3) },
  ]);
}
function rlmIntroCut(done) {
  const R = G.realm, god = GODS[R.g], F = rlmW(R.godObj.face), Hh = rlmW(R.godObj.heart), npc = G.allies.find((a) => a.realmNpc && !a.vol);
  playCut([
    { line: god.name + ', ' + god.title + ', rises from the abyss.', cam: camDolly([0, 10, 520], [0, 40, 380], [Hh.x, Hh.y, Hh.z]), boom: 0.5 },
    { who: god.name, col: god.th.acc, line: god.intro, cam: camDolly([F.x + 60, F.y - 140, F.z + 260], [F.x + 20, F.y - 60, F.z + 190], [F.x, F.y, F.z]), boom: 0.7 },
    npc ? { who: npc.name, col: '#ffe0a0', line: ['It is... it is the size of the sky.', 'I have seen a lot of things since you came to our town. Nothing like that.', 'Stay close to the anchors. Break them, and the bridges will follow.'][R.g % 3], cam: camClose(npc, 0.5, 2.6) } : null,
    { line: 'The gate opens. A bridge of light carries the Haven’s defenders to the outer isles.', cam: camOrbit(0, 255, 60, 30, 0.6, 1.6, 2) },
  ], done);
}
function rlmSageTalk() {
  const R = G.realm, god = GODS[R.g], X = ext();
  const lines = ['This one is ' + god.name + ', ' + god.title + '. Its anchors bind it to our world — break them, and it weakens. As it weakens, bridges open toward its heart.', 'When it wounds itself on your courage, it will change. Do not be afraid of the second form. Be afraid of hesitating.', 'Your friends will call for you. Answer them when you can. A god that strikes everyone at once can be beaten by everyone at once.'];
  playCut([{ who: 'The Sage of Calamity', col: '#d9a8ff', line: lines[(R.talkN = (R.talkN || 0) + 1) % lines.length], cam: camClose(R.sage, 0.5, 2.6) }, { who: 'The Sage of Calamity', col: '#d9a8ff', line: (X.realm.slain || []).length + ' of seven have fallen. ' + (GODS.length - (X.realm.slain || []).length) + ' remain.', cam: camClose(R.sage, -0.4, 2.8) }]);
}
// ----- per-frame -----
let RUI_FNS = [];
function rlmUI(list) {
  let d = null; try { d = $('realmui'); } catch (e) {}
  if (!d && typeof document !== 'undefined' && document.body && document.createElement) { try { d = document.createElement('div'); d.id = 'realmui'; document.body.appendChild(d); d.onclick = (ev) => { const b = ev.target.closest && ev.target.closest('[data-r]'); if (b) { ev.preventDefault && ev.preventDefault(); const f = RUI_FNS[+b.dataset.r]; if (f) f(); } }; } catch (e) { d = null; } }
  const key = list.map((x) => x[0]).join('|'); RUI_FNS = list.map((x) => x[1]);
  if (!d || !d.style) return;
  d.style.display = list.length && !G.cut ? 'flex' : 'none';
  if (d._k !== key) { d._k = key; d.innerHTML = list.map((x, i) => '<button type="button" class="btn' + (i ? ' alt' : '') + '" data-r="' + i + '">' + esc(x[0]) + (i === 0 && !G.touch ? ' (E)' : '') + '</button>').join(''); }
}
function realmTick(dt) {
  const R = G.realm, P = G.P; if (!R) return;
  R.t += dt;
  if (R.endPending && R.phase === 'trial') { R.endPending = false; rlmFormEnd(); }
  if (R.godObj) for (const f of R.godObj.anim) f(G.time, dt);
  if (R.sink) { R.sink += dt; R.godRoot.position.y = -R.sink * R.sink * 12; if (Math.random() < dt * 6) { const h = rlmW(R.godObj.heart); fxBurst({ x: h.x + (Math.random() - 0.5) * 200, y: h.y + R.godRoot.position.y + (Math.random() - 0.5) * 200, z: h.z }, hexInt(GODS[R.g].th.acc), 14, 30); } }
  for (const b of R.br) if (b.on && b.k < 1 && b.mesh) { b.k = Math.min(1, b.k + dt * 0.7); b.mesh.scale.z = Math.max(0.01, b.k); }
  if (R.sage && R.sage.m) animateModel(R.sage.m, G.time, 0, dt);
  // the fallen rise again; companions who lag behind on another isle catch up
  for (const a of G.allies) {
    if (a.kind !== 'ally') continue;
    if (a.down) { a.downT = (a.downT || 0) + dt; if (a.downT > 22 && R.phase === 'trial') { a.downT = 0; a.down = false; a.hp = a.maxHp * 0.4; if (a.m && a.m.g) a.m.g.rotation.z = 0; if (a.bar) a.bar.visible = true; fxRing(a.pos, 2, 0xffe0a0, 0.5); toast(a.name + ' rises again!'); } continue; }
    a.downT = 0;
    if (!a.post && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) > 38) { for (let k = 0; k < 8; k++) { const an = Math.random() * TAU, x = P.pos.x + Math.cos(an) * 4, z = P.pos.z + Math.sin(an) * 4; if (rlmWalk(x, z)) { a.pos.set(x, rlmH(x, z), z); a._rx = x; a._rz = z; fxRing(a.pos, 1.6, 0xffffff, 0.3); break; } } }
  }
  let ui = [], wave = '';
  if (R.phase === 'haven') {
    hideBossBar();
    const dg = Math.hypot(P.pos.x - R.gate.x, P.pos.z - R.gate.z), ds = R.sage ? Math.hypot(P.pos.x - R.sage.pos.x, P.pos.z - R.sage.pos.z) : 99;
    if (dg < 16) ui.push(['Face ' + GODS[R.g].name + (R.f ? ' (second form)' : ''), rlmBeginFromHaven], ['Return to the Sunderlands', () => leaveRealm()]);
    else if (ds < 6) ui.push(['Speak with the Sage', rlmSageTalk]);
    const near = G.allies.find((a) => a.realmNpc && Math.hypot(a.pos.x - P.pos.x, a.pos.z - P.pos.z) < 4);
    if (near && !(near.sayT > G.time)) { near.sayT = G.time + 14; const r = near.realmNpc; toast(near.name + ': “' + (r.vol ? ['I never met you, but I have heard the stories. I am here.', 'They said the Haven needed hands. I have two.'][hashStr(r.id) % 2] : ['You helped me in ' + r.town + '. I have not forgotten.', 'I followed you through the portal. Do not make me regret it.', 'Whatever happens out there — thank you. For ' + r.town + '.'][(hashStr(r.id) + R.g) % 3]) + '”'); }
    wave = 'The Last Haven • ' + (ext().realm.slain || []).length + ' of 7 gods fallen • go to the gate to face ' + GODS[R.g].name;
  } else if (R.phase === 'trial') {
    bossBar({ name: (R.f ? GODS[R.g].f2 : GODS[R.g].name + ', ' + GODS[R.g].title) + ' • Form ' + (R.f + 1) + ' of 2', level: rlmLv() + 10, hp: R.hp, maxHp: 1000, vuln: 0, enraged: R.f === 1 });
    if (!G.cut) {
      const E = R.ev; for (const k in E) E[k] -= dt;
      if (E.judg <= 0) { E.judg = (R.f ? 17 : 24) + Math.random() * 4; rlmJudgement(); }
      if (E.slam <= 0) { E.slam = (R.f ? 16 : 22) + Math.random() * 4; rlmSlam(); }
      if (E.wave <= 0) { E.wave = (R.f ? 20 : 27) + Math.random() * 4; rlmWave(); }
      if (E.storm <= 0) { E.storm = (R.f ? 8 : 11) + Math.random() * 3; rlmStorm(); }
      if (E.npc <= 0) { E.npc = 36 + Math.random() * 6; rlmNpcEvent(); }
      rlmTickAid();
      for (let i = R.anchors.length - 1; i >= 0; i--) { const e = R.anchors[i]; if (e.dead) { if (e.beam && e.beam.parent) e.beam.parent.remove(e.beam); R.anchors.splice(i, 1); G.shake = Math.max(G.shake, 0.4); godDmg([120, 165, 220][e.tier] || 120, 'An anchor shatters! ' + GODS[R.g].name + ' howls.'); } }
    }
    const isl = rlmIslandAt(P.pos.x, P.pos.z);
    if (isl && isl.tier === 'H' && !G.cut) ui.push(['Retreat to the Haven (this attempt ends)', () => { rlmToHaven(); banner('The Last Haven', 'You fall back. ' + GODS[R.g].name + ' will be waiting — from ' + (R.f ? 'its second form' : 'the beginning') + '.', 3600); }]);
    wave = (isl ? isl.name : 'the bridge') + ' • anchors left: ' + R.anchors.length + (R.openC ? ' • Throne Steps open' : R.openB ? ' • inner isles open' : ' • inner isles sealed') + (R.aid ? ' • aid ' + R.aid.a.name + ' on ' + R.aid.isle + ' (' + Math.max(0, Math.ceil(R.aid.until - G.time)) + 's)' : '');
  }
  if (!G.cut) { rlmTickMarks(dt); rlmTickHands(dt); }
  try { $('wave').textContent = wave; } catch (e) {}
  rlmUI(ui);
}
// ----- hooks into the combat loop -----
{
  const uc = updateCombat;
  updateCombat = function (dt) { uc(dt); if (G.realm) try { realmTick(dt); } catch (e) { console.warn('realm tick', e); } };
  const vi = victory; victory = function () { if (G.realm) return; return vi(); };
  const de = defeat;
  defeat = function () {
    const R = G.realm; if (!R) return de();
    if (R.failing) return; R.failing = true; G.mouse.l = G.mouse.r = false;
    const P = G.P;
    fade(true);
    setTimeout(() => {
      P.down = false; P.dead = false; P.hp = P.maxHp; R.failing = false;
      if (R.phase === 'trial' || R.phase === 'formcut') { startTrial(R.f, true); } else rlmToHaven();
      G.state = 'combat'; fade(false);
    }, 700);
  };
  const ce = clampEnt;
  clampEnt = function (e) {
    if (!(G.realm && G.inArena)) return ce(e);
    if (!rlmWalk(e.pos.x, e.pos.z)) {
      if (e._rx === undefined) { const s = G.realm.isl[0]; e._rx = s.x; e._rz = s.z; }
      const nx = e.pos.x, nz = e.pos.z;
      if (rlmWalk(nx, e._rz)) e.pos.z = e._rz; else if (rlmWalk(e._rx, nz)) e.pos.x = e._rx; else { e.pos.x = e._rx; e.pos.z = e._rz; }
    }
    e._rx = e.pos.x; e._rz = e.pos.z;
    for (const o of G.arena.colliders) { const dx = e.pos.x - o.x, dz = e.pos.z - o.z, rr = o.r + e.r, d2 = dx * dx + dz * dz; if (d2 < rr * rr && d2 > 1e-6) { const dd = Math.sqrt(d2); const x = o.x + (dx / dd) * rr, z = o.z + (dz / dd) * rr; if (rlmWalk(x, z)) { e.pos.x = x; e.pos.z = z; e._rx = x; e._rz = z; } } }
  };
  const aa = allyAI;
  allyAI = function (a, dt) {
    if (!(G.realm && a.post)) return aa(a, dt);
    let foe = null, best = 30;
    for (const e of G.enemies) { if (e.dead) continue; const d = Math.hypot(e.pos.x - a.pos.x, e.pos.z - a.pos.z); if (d < best) { best = d; foe = e; } }
    if (foe) return aa(a, dt);
    const dx = a.post.x - a.pos.x, dz = a.post.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d > 2.5) { moveEnt(a, dx / d, dz / d, a.spd * dt * 0.8); faceTo(a, dx, dz, dt * 8); a.mv = 1; } else { a.mv = 0; const P = G.P; faceTo(a, P.pos.x - a.pos.x, P.pos.z - a.pos.z, dt * 3); }
  };
  const kn = knock;
  knock = function (t) { if (t && t.realmKind) return; return kn.apply(this, arguments); };
  const h0 = hurt;
  hurt = function (t, dmg, src, o) {
    const a = h0(t, dmg, src, o);
    if (a > 0 && t && t.realmKind === 'hand' && G.realm) godDmg(Math.min(a / t.maxHp, 1) * 260);
    return a;
  };
}
// the realm's look overrides whatever the overworld sky and weather would set
{
  const rm = renderMain;
  renderMain = function () {
    const R = G.realm;
    if (R && G.inArena) {
      try {
        const keep = new Set([G.camera, G.hemi, G.sun, G.sun && G.sun.target, G.world, G.combatGroup, G.fxGroup]);
        for (const o of G.scene.children) if (!keep.has(o) && o.visible) { R.hidden.set(o, true); o.visible = false; }
        const th = GODS[R.g].th, F = G.scene.fog;
        if (F) { F.color.set(th.fog); F.near = 420; F.far = 6200; }
        if (G.scene.background && G.scene.background.set) G.scene.background.set(th.sky[1]);
        if (G.camera.far !== 9000) { G.camera.far = 9000; G.camera.near = 0.2; G.camera.updateProjectionMatrix && G.camera.updateProjectionMatrix(); }
        if (G.hemi) { G.hemi.color.set(th.amb).lerp(new THREE.Color(0xffffff), 0.35); G.hemi.groundColor.set(th.rock); G.hemi.intensity = 1.05; }
        if (G.sun) { G.sun.color.set(th.light); G.sun.intensity = 1.25; const P = G.P; G.sun.position.set(P.pos.x - 120, P.pos.y + 260, P.pos.z + 160); if (G.sun.target) { G.sun.target.position.copy(P.pos); G.sun.target.updateMatrixWorld && G.sun.target.updateMatrixWorld(); } }
      } catch (e) {}
    }
    return rm.apply(this, arguments);
  };
}
if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (G.cut || G.paused || e.code !== 'KeyE' || !RUI_FNS.length) return; const d = $('realmui'); if (!d || !d.style || d.style.display === 'none') return; RUI_FNS[0](); });
