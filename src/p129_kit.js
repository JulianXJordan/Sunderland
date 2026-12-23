// =============================== Addendum 6 step 3: arena terrain kits — six pieces, placed from the arena seed (§2.1, §2.4, §2.5) ===============================
const KIT_MAX_COL = 48;
const KIT_MAT = { crypt: '#5a5660', ash: '#3a3236', desert: '#b39a6a', tundra: '#a8c0cc', swamp: '#4a5038', forest: '#5a4630', plains: '#7a7468' };
function kitBand() { const p = G.encPack; if (p && (p.dg || p.landmark)) return 3; return typeof bandOf === 'function' ? bandOf() : 1; }
function kitCount(rng, band) { return band >= 3 ? rng.int(4, 7) : band === 2 ? rng.int(3, 5) : rng.int(2, 3); }
function kitMat(bk, k) {
  const base = KIT_MAT[BB(bk)] || KIT_MAT.plains, key = base + '|' + k;
  KIT_MATS[key] = KIT_MATS[key] || new THREE.MeshLambertMaterial({ color: k === 'tell' ? '#c8a050' : base });
  return KIT_MATS[key];
}
const KIT_MATS = {};
function kitPiece(kind, rng, band) {
  switch (kind) {
    case 'platform': return { kind, r: 1.5 + rng.next() * 1.0, h: 1.6 + rng.next() * 1.0, top: true, climb: true };
    case 'wall': return { kind, len: 3 + rng.next() * 3, h: 1.8 + rng.next() * 1.2, top: true, climb: true };
    case 'roof': return { kind, r: 2.5 + rng.next() * 1.5, h: 2.8 + rng.next() * 1.4, top: true, climb: true };
    case 'ledge': return { kind, r: 1.2 + rng.next() * 0.8, h: 1.4 + rng.next() * 0.8, top: true, climb: true, rim: true };
    case 'pillars': return { kind, n: rng.int(2, 3), h: 3.6 + rng.next() * 1.4 };
    case 'scaffold': return { kind };
  }
}
function kitLayout(seed, R, band, room) {
  room = room === undefined ? 32 : room;
  const rng = new RNG(hashStr(String(seed) + '|kit|v1'));
  const n = kitCount(rng, band), kinds = band >= 2 ? ['platform', 'wall', 'roof', 'ledge', 'pillars'] : ['platform', 'wall', 'ledge', 'pillars'];
  const out = [], cols = [];
  const free = (x, z, r) => {
    if (Math.hypot(x, z) < 5 + r) return false; // the centre stays open
    if (Math.hypot(x, z - 15) < 4 + r) return false; // the hero's arrival point
    if (Math.hypot(x, z) > R - 3 - r) return false;
    for (const c of cols) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 1.6) return false;
    return true;
  };
  for (let i = 0, tries = 0; i < n && tries < 80; tries++) {
    const P = kitPiece(kinds[rng.int(0, kinds.length - 1)], rng, band);
    const a = rng.next() * TAU, d = P.rim ? R - 4 : 7 + rng.next() * (R - 12), x = Math.cos(a) * d, z = Math.sin(a) * d;
    const add = [];
    if (P.kind === 'wall') { const k = Math.max(2, Math.round(P.len / 1.4)), ang = a + Math.PI / 2; for (let j = 0; j < k; j++) { const t = j - (k - 1) / 2; add.push({ x: x + Math.cos(ang) * t * 1.2, z: z + Math.sin(ang) * t * 1.2, r: 0.7, h: P.h, top: true, climb: j === 0 || j === k - 1, piece: 'wall' }); } }
    else if (P.kind === 'pillars') { for (let j = 0; j < P.n; j++) { const aa = a + j * 2.1; add.push({ x: x + Math.cos(aa) * 1.3, z: z + Math.sin(aa) * 1.3, r: 0.6, h: P.h + (j * 0.37 % 0.6), piece: 'pillar' }); } }
    else if (P.kind === 'roof') { add.push({ x, z, r: P.r, h: P.h, top: true, climb: false, piece: 'roof' }); }
    else add.push({ x, z, r: P.r, h: P.h, top: true, climb: true, piece: P.kind });
    if (!add.every((c) => free(c.x, c.z, c.r))) continue;
    // no top within 4 m of another top at the same height (scaffolds excepted)
    if (add[0].top && out.some((q) => q.top && Math.abs(q.h - add[0].h) < 0.6 && Math.hypot(q.x - add[0].x, q.z - add[0].z) < 4 + q.r + add[0].r)) continue;
    // rooftops get a scaffold: a run of step-ups toward the centre (two approach sides via the roof's other climb face)
    if (P.kind === 'roof') {
      const steps = Math.ceil(P.h / 0.5), ux = -Math.cos(a), uz = -Math.sin(a), px = -uz, pz = ux;
      for (let s = 0; s < steps - 1; s++) add.push({ x: x + ux * (P.r + 0.6 + (steps - 2 - s) * 0.7), z: z + uz * (P.r + 0.6 + (steps - 2 - s) * 0.7), r: 0.55, h: (s + 1) * 0.5, top: true, piece: 'scaffold' });
      add.push({ x: x - ux * P.r * 0.2 + px * (P.r + 0.3), z: z - uz * P.r * 0.2 + pz * (P.r + 0.3), r: 0.4, h: P.h, top: false, climb: true, piece: 'climbface', of: add[0] }); // the second approach: a climb face
    }
    if (cols.length + add.length > room) break; // the arena's own props keep their colliders; the kit fits in what is left of 48
    for (const c of add) { c.kit = true; cols.push(c); }
    out.push(Object.assign({ x, z, a }, add[0], { parts: add }));
    i++;
  }
  return { pieces: out, cols };
}
function kitMeshes(A, bk, L) {
  for (const c of L.cols) {
    const gy = A.h(c.x, c.z);
    let m;
    if (c.piece === 'climbface') { m = new THREE.Mesh(new THREE.BoxGeometry(0.5, c.h, 0.2), kitMat(bk, 'tell')); m.position.set(c.x, gy + c.h / 2, c.z); }
    else {
      m = new THREE.Mesh(new THREE.CylinderGeometry(c.r, c.r * 1.06, c.h, c.piece === 'pillar' ? 7 : 10), kitMat(bk, 'stone')); m.position.set(c.x, gy + c.h / 2, c.z);
      if (c.climb) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.35, c.h * 0.95, 0.12), kitMat(bk, 'tell')); t.position.set(0, 0, c.r + 0.02); m.add(t); } // the climb tell: handholds the player can read
    }
    m.userData.kit = true; A.group.add(m);
  }
}
{
  const ba = buildArena;
  buildArena = function (bk, seed, opt) {
    const A = ba(bk, seed, opt);
    try {
      if (!G.canonWorld && !(opt && opt.bare) && !G.realm && A && A.colliders) {
        const L = kitLayout(seed, A.r, kitBand(), Math.max(0, KIT_MAX_COL - A.colliders.length));
        for (const c of L.cols) A.colliders.push(c);
        A.kit = L.pieces; kitMeshes(A, bk, L);
      }
    } catch (e) {}
    return A;
  };
}
