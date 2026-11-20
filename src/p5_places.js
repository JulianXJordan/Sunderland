// ---------- labels, towns, packs, arenas, ambient ----------
const labelCache = new Map();
function labelSprite(text, color) {
  const key = text + color;
  let tex = labelCache.get(key);
  if (!tex) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 48;
    const cx = cv.getContext('2d');
    if (cx) {
      cx.font = '600 24px Georgia, serif';
      cx.textAlign = 'center';
      cx.lineWidth = 5; cx.strokeStyle = 'rgba(0,0,0,.8)';
      cx.strokeText(text, 128, 32);
      cx.fillStyle = color || '#f4e8c8';
      cx.fillText(text, 128, 32);
    }
    tex = new THREE.CanvasTexture(cv);
    labelCache.set(key, tex);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false }));
  sp.scale.set(4.4, 0.82, 1);
  sp.renderOrder = 10;
  return sp;
}

// ----- towns -----
const TOWNS = new Map();
function updateTowns(px, pz) {
  const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const t = townInfo(cx + i, cz + j);
    if (!t || TOWNS.has(t.key)) continue;
    if (Math.hypot(px - t.x, pz - t.z) < 230) {
      const b = buildTown(t);
      TOWNS.set(t.key, b);
      G.world.add(b.group);
    }
  }
  let nearest = null, nd = 1e9;
  for (const [k, b] of TOWNS) {
    const d = Math.hypot(px - b.t.x, pz - b.t.z);
    if (d > 300) { G.world.remove(b.group); TOWNS.delete(k); continue; }
    if (d < nd) { nd = d; nearest = b; }
  }
  G.fire.visible = !!nearest && nd < 120;
  if (nearest) G.fire.position.set(nearest.t.x, nearest.t.y + 3, nearest.t.z);
}
function clearTowns() { for (const [k, b] of TOWNS) G.world.remove(b.group); TOWNS.clear(); }
function nearestNpc(px, pz, maxd) {
  let best = null, bd = maxd;
  for (const [k, b] of TOWNS) for (const n of b.npcs) {
    if (n.gone) continue;
    const d = Math.hypot(px - n.x, pz - n.z);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function nearestTown(px, pz) {
  let best = null, bd = 1e9;
  const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const t = townInfo(cx + i, cz + j);
    if (t) { const d = Math.hypot(px - t.x, pz - t.z); if (d < bd) { bd = d; best = t; } }
  }
  return best;
}

// ----- roaming packs -----
// monsters follow the hero, not the map: a pack is a few levels either side of your own
function packLevel(x, z) {
  const pl = G.P && G.P.ch ? G.P.ch.level : 1;
  return clamp(Math.round(pl + new RNG(Math.floor(x) * 31 + Math.floor(z)).range(-1, 1.4)), 1, 60);
}
function spawnPack(p, chunk) {
  if (G.packs.has(p.id)) return;
  const rng = new RNG(p.seed);
  const ch = G.chapterInfo;
  p.level = packLevel(p.x, p.z);
  p.biome = biomeAt(p.x, p.z);
  p.comp = [];
  const n = clamp(3 + Math.floor(p.level / 6) + rng.int(0, 2), 3, 8);
  for (let i = 0; i < n; i++) p.comp.push(rng.int(0, 2));
  p.nw = rng.int(1, 6); // random encounters come in one to six waves
  p.elite = p.level >= 3 && rng.chance(0.45);
  p.fams = packFams(p);
  p.fam = p.fams[p.comp[0] % 3];
  specialPack(p, rng);
  const m = p.human ? buildHumanoid(p.human) : buildMonster(p.fam, p.mul || (p.elite ? 1.35 : 1), rng);
  if (p.human) m.g.scale.setScalar(p.enc === 'dark' ? 1.5 : 1.25);
  m.g.position.set(p.x, heightAt(p.x, p.z), p.z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 24), new THREE.MeshBasicMaterial({ color: hexInt(p.elite ? '#ff5a5a' : p.fam.acc), transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.scale.set(2.4, 2.4, 2.4);
  m.g.add(ring);
  const lb = labelSprite(p.label || 'Lv ' + p.level + ' ' + p.fam.name + (n > 1 ? ' pack' : '') + (p.nw > 1 && !p.boss ? ' • ' + p.nw + ' waves' : ''), p.lcol || (p.elite ? '#ff9a8a' : '#f4e8c8'));
  lb.position.y = p.human ? 3.4 : 3.6 * (m.sc || 1);
  if (p.enc) { const ls = p.enc === 'colossus' ? 0.9 : 1.5; lb.scale.set(lb.scale.x * ls, lb.scale.y * ls, 1); ring.scale.set(4, 4, 4); }
  m.g.add(lb);
  p.m = m; p.state = 'idle'; p.t = Math.random() * 6; p.ring = ring;
  G.world.add(m.g);
  G.packs.set(p.id, p);
}
function removePack(p) {
  const q = G.packs.get(p.id);
  if (!q) return;
  G.world.remove(q.m.g);
  G.packs.delete(p.id);
}
function updatePacks(dt) {
  const P = G.P;
  for (const [id, p] of G.packs) {
    p.t += dt;
    const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz);
    const aggro = !p.enc && G.graceT <= 0 && d < (p.fam.shape === 'beast' ? 62 : 50);
    let sp = 0;
    if (aggro) {
      sp = (MSTAT[p.fam.shape].spd * 0.7) * dt;
      p.x += (dx / d) * sp; p.z += (dz / d) * sp;
      p.m.g.rotation.y = Math.atan2(-dx, -dz);
    } else {
      const wx = p.hx + Math.sin(p.t * 0.2 + p.seed) * 6 - p.x, wz = p.hz + Math.cos(p.t * 0.17 + p.seed) * 6 - p.z;
      const wd = Math.hypot(wx, wz);
      if (wd > 0.5) { sp = 0.9 * dt; p.x += (wx / wd) * sp; p.z += (wz / wd) * sp; p.m.g.rotation.y = Math.atan2(-wx, -wz); }
    }
    const y = heightAt(p.x, p.z);
    p.m.g.position.set(p.x, Math.max(y, WL - 0.3), p.z);
    p.ring.material.opacity = 0.35 + Math.sin(p.t * 3) * 0.2;
    animateModel(p.m, p.t, sp > 0 ? 1 : 0, dt);
    if (d < (p.enc === 'colossus' ? 17 : 9) && G.graceT <= 0 && G.state === 'explore') { startEncounter(p); return; }
  }
}

// ----- arenas -----
const ARENA_R = 27;
function buildArena(bk, seed, opt) {
  opt = opt || {};
  const B = BIOMES[bk], rng = new RNG(seed), nz = new Noise(seed);
  const g = new THREE.Group();
  const R = opt.R || ARENA_R, PS = Math.max(140, R * 2 + 100), SEG = Math.min(96, Math.round(56 * PS / 140));
  const H = (x, z) => {
    const r = Math.hypot(x, z);
    return sstep(R - 3, R + 16, r) * 9 + nz.fbm(x * 0.08, z * 0.08, 2) * ((opt.bare ? 0.04 : 0.35) + sstep(R - 6, R + 6, r) * 2.4) + (BB(bk) === 'desert' ? nz.fbm(x * 0.03, z * 0.03, 2) * 1.6 : 0);
  };
  const geo = new THREE.PlaneGeometry(PS, PS, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const c0 = hexRgb(B.g[0]), c1 = hexRgb(B.g[1]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = H(x, z);
    pos.setY(i, h);
    const n = nz.fbm(x * 0.1, z * 0.1, 2) * 0.5 + 0.5, r = Math.hypot(x, z);
    const c = mixRgb(c0, c1, n);
    const dk = 1 - sstep(R, R + 30, r) * 0.45;
    col[i * 3] = c[0] * dk; col[i * 3 + 1] = c[1] * dk; col[i * 3 + 2] = c[2] * dk;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, terrMat(bk)));
  // props
  setPropPalette(bk);
  const items = [], colliders = [], lights = [];
  const place = (kind, rmin, rmax, n, sMin, sMax, solid) => {
    if (opt.bare && (solid || rmax <= R)) return; // nothing to trip over on a colossus field
    if (opt.bare) rmin = Math.max(rmin, R + 9);
    if (opt.R) { rmax = Math.max(rmax, R + 30); if (rmin >= ARENA_R - 3) rmin += R - ARENA_R; if (solid) rmax = R - 6; }
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, TAU), r = rng.range(rmin, rmax);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const pr = propItems(kind, x, H(x, z) - 0.1, z, rng.range(sMin, sMax), rng);
      for (const q of pr.items) items.push(q);
      if (solid && pr.r > 0.3) colliders.push({ x, z, r: pr.r });
    }
  };
  const ring0 = R - 2;
  setPropPalette(bk);
  switch (BB(bk)) {
    case 'forest': place('oak', ring0, 62, 46, 1, 1.7); place('pine', ring0, 62, 26, 1, 1.6); place('tuft', 2, 40, 80, 0.8, 1.4); place('rock', 6, R - 4, 5, 0.8, 1.5, true); place('log', 6, R - 4, 3, 0.9, 1.2, true); place('mush', 4, R, 8, 0.8, 1.4); break;
    case 'plains': place('oak', ring0, 60, 10, 1.1, 1.7); place('rock', ring0, 60, 14, 1, 2); place('tuft', 2, 45, 220, 0.8, 1.4); place('pillar', 8, R - 6, 6, 0.9, 1.3, true); break;
    case 'desert': place('cactus', ring0, 60, 22, 1, 1.8); place('rock', ring0, 60, 18, 1.2, 2.4); place('spire', ring0, 58, 14, 1.2, 2.2); place('pillar', 8, R - 6, 5, 0.9, 1.4, true); place('bones', 3, R - 3, 10, 1, 1.6); break;
    case 'tundra': place('snowpine', ring0, 62, 34, 1, 1.8); place('ice', ring0, 60, 20, 1.2, 2.2); place('ice', 8, R - 5, 5, 0.9, 1.4, true); place('rock', ring0, 55, 10, 1, 2); break;
    case 'swamp': place('dead', ring0, 62, 40, 1, 1.7); place('mush', 3, 58, 24, 1, 1.8); place('tuft', 2, 45, 120, 0.8, 1.5); place('log', 6, R - 4, 4, 0.9, 1.3, true); break;
    case 'ash': place('spike', ring0, 62, 40, 1.2, 2.2); place('rock', ring0, 60, 20, 1, 2.2); place('spike', 8, R - 4, 5, 1, 1.5, true); break;
    case 'crypt': place('pillar', ring0, 58, 18, 1.1, 1.8); place('pillar', 9, R - 5, 7, 0.9, 1.3, true); place('bones', 3, R - 2, 16, 1, 1.8); place('dead', ring0, 60, 10, 0.8, 1.2); place('rock', ring0, 60, 14, 1, 2); break;
    case 'frozen': place('ice', ring0, 60, 30, 1.2, 2.4); place('ice', 8, R - 5, 7, 0.9, 1.5, true); place('snowpine', ring0, 60, 8, 1, 1.5); place('rock', ring0, 58, 10, 1, 2); break;
    case 'inferno': place('spike', ring0, 62, 34, 1.2, 2.4); place('spike', 8, R - 4, 6, 1, 1.6, true); place('rock', ring0, 60, 22, 1.2, 2.4); place('pillar', ring0, 58, 8, 1, 1.6); break;
    case 'sunken': place('pillar', ring0, 58, 16, 1, 1.8); place('pillar', 9, R - 5, 6, 0.9, 1.3, true); place('mush', 3, 56, 26, 1, 1.9); place('dead', ring0, 60, 12, 0.9, 1.4); place('rock', ring0, 58, 12, 1, 2); break;
    case 'overgrown': place('oak', ring0, 62, 40, 1.2, 2); place('mush', 3, 56, 30, 1, 2); place('tuft', 2, 45, 160, 0.9, 1.6); place('log', 6, R - 4, 5, 1, 1.4, true); place('pillar', 9, R - 5, 4, 0.9, 1.3, true); break;
    case 'hive': place('spire', ring0, 60, 26, 1.2, 2.4); place('spire', 8, R - 4, 6, 0.9, 1.4, true); place('mush', 3, 56, 20, 1, 1.8); place('bones', 3, R - 2, 14, 1, 1.6); break;
    case 'void': place('pillar', ring0, 60, 22, 1.2, 2); place('pillar', 9, R - 4, 8, 0.9, 1.4, true); place('spike', ring0, 60, 16, 1, 1.8); place('ice', ring0, 58, 8, 1, 1.8); break;
    case 'tomb': place('pillar', ring0, 58, 18, 1.1, 1.9); place('pillar', 9, R - 5, 8, 0.9, 1.4, true); place('bones', 3, R - 2, 18, 1, 1.8); place('spire', ring0, 58, 10, 1, 2); place('cactus', ring0, 60, 5, 1, 1.4); break;
    default: place('boulder', ring0, 60, 22, 1, 1.8); place('pine', ring0, 60, 14, 1, 1.6); place('cliff', R + 4, 52, 9, 1.1, 1.8); place('pillar', 11, R - 6, 8, 0.9, 1.3, true); place('rock', 5, R - 4, 6, 0.8, 1.4, true);
  }
  g.add(propMesh(items));
  if (opt.colossus) dressColossusArena(g, R, H, bk);
  // decals: pools, lava, frozen pond
  const decals = [];
  const pool = (x, z, rad, color, emissive) => {
    if (opt.bare) return;
    const m = new THREE.Mesh(GEO.disc, new THREE.MeshBasicMaterial({ color, transparent: !emissive, opacity: emissive ? 1 : 0.7, fog: true }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, H(x, z) + 0.06, z); m.scale.set(rad, rad, rad);
    g.add(m); decals.push(m);
  };
  if (BB(bk) === 'swamp') for (let i = 0; i < 5; i++) pool(rng.range(-17, 17), rng.range(-17, 17), rng.range(2.5, 4.5), 0x3a6a5a, false);
  if (BB(bk) === 'ash') for (let i = 0; i < 4; i++) { const a = rng.range(0, TAU), r = rng.range(10, 21), x = Math.cos(a) * r, z = Math.sin(a) * r; pool(x, z, rng.range(2.5, 4), 0xff5a1a, true); lights.push([x, z]); }
  if (BB(bk) === 'tundra') pool(0, 0, 9, 0xaee0f0, false);
  if (bk === 'crypt') for (let i = 0; i < 4; i++) { const a = rng.range(0, TAU), r = rng.range(9, 20); pool(Math.cos(a) * r, Math.sin(a) * r, rng.range(1.6, 3), 0x4aff9a, true); }
  if (bk === 'inferno') for (let i = 0; i < 6; i++) { const a = rng.range(0, TAU), r = rng.range(10, 22), x = Math.cos(a) * r, z = Math.sin(a) * r; pool(x, z, rng.range(2.5, 4.4), 0xff5a1a, true); lights.push([x, z]); }
  if (bk === 'frozen') pool(0, 0, 11, 0xbfe8f8, false);
  if (bk === 'sunken') for (let i = 0; i < 7; i++) pool(rng.range(-18, 18), rng.range(-18, 18), rng.range(3, 5.5), 0x2a8a9a, false);
  if (bk === 'overgrown') for (let i = 0; i < 3; i++) pool(rng.range(-16, 16), rng.range(-16, 16), rng.range(2, 3.4), 0x8aff4a, true);
  if (bk === 'hive') for (let i = 0; i < 4; i++) pool(rng.range(-17, 17), rng.range(-17, 17), rng.range(2, 3.6), 0xe0c040, true);
  if (bk === 'void') for (let i = 0; i < 5; i++) { const a = rng.range(0, TAU), r = rng.range(9, 21); pool(Math.cos(a) * r, Math.sin(a) * r, rng.range(1.6, 3), 0x8a6aff, true); }
  // central rune ring tinted by the calamity
  const rune = new THREE.Mesh(new THREE.RingGeometry(4.6, 5, 40), new THREE.MeshBasicMaterial({ color: hexInt(EL[G.chapterInfo.cal.el].c), transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  rune.rotation.x = -Math.PI / 2; rune.position.y = H(0, 0) + 0.08;
  g.add(rune);
  const lamps = lights.slice(0, 2).map((p) => { const l = new THREE.PointLight(0xff6a2a, 1.2, 28); l.position.set(p[0], 3, p[1]); g.add(l); return l; });
  return { group: g, h: H, r: R, colliders, lamps, bk };
}
function disposeGroup(grp) {
  grp.traverse((o) => { if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); if (o.material && o.material.dispose && o.material !== terrainMat && o.material !== propMat && o.material !== rockMat && o.material !== grassMat && !(o.material.userData && o.material.userData.keep)) o.material.dispose(); });
}

// ----- ambient particles (snow, ash, dust, motes) -----
function initAmbient() {
  const n = 260, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = Math.random() * 60 - 30; pos[i * 3 + 1] = Math.random() * 24 - 6; pos[i * 3 + 2] = Math.random() * 60 - 30; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat2 = new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, transparent: true, opacity: 0.8, fog: false });
  const pts = new THREE.Points(geo, mat2);
  pts.frustumCulled = false;
  G.amb = { pts, n, type: 'none' };
  G.scene.add(pts);
}
function setAmbient(type) {
  const a = G.amb;
  if (a.type === type) return;
  a.type = type;
  const cfg = { rain: [0xa8c4e8, 0.16, 0.75], snow: [0xffffff, 0.22, 0.8], ash: [0xff9a50, 0.16, 0.9], dust: [0xe8d6a8, 0.12, 0.45], motes: [0xf4f0a8, 0.1, 0.6], spores: [0xb8ff8a, 0.14, 0.6], none: [0xffffff, 0.1, 0] }[type] || [0xffffff, 0.1, 0];
  a.pts.material.color.setHex(cfg[0]); a.pts.material.size = cfg[1]; a.pts.material.opacity = cfg[2];
}
function updateAmbient(dt, cam) {
  const a = G.amb, p = a.pts.geometry.attributes.position, t = G.time;
  const fall = { rain: -30, snow: -2.2, ash: -0.8, dust: 0.1, motes: 0.15, spores: 0.4, none: 0 }[a.type] || 0;
  const drift = { rain: 2.5, snow: 1, ash: 1.6, dust: 3.2, motes: 0.4, spores: 0.3, none: 0 }[a.type] || 0;
  a.pts.position.set(cam.x, cam.y, cam.z);
  for (let i = 0; i < a.n; i++) {
    let x = p.array[i * 3], y = p.array[i * 3 + 1], z = p.array[i * 3 + 2];
    y += fall * dt; x += (Math.sin(t * 0.7 + i) * 0.6 + drift * 0.3) * dt; z += Math.cos(t * 0.5 + i * 1.7) * 0.5 * dt;
    if (y < -6) y += 24; if (y > 18) y -= 24;
    if (x > 30) x -= 60; if (x < -30) x += 60;
    if (z > 30) z -= 60; if (z < -30) z += 60;
    p.array[i * 3] = x; p.array[i * 3 + 1] = y; p.array[i * 3 + 2] = z;
  }
  p.needsUpdate = true;
}
