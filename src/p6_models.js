// ---------- models: painted textures, merged-limb humanoids and monsters ----------
function mkMesh(geo, color, sx, sy, sz, x, y, z, mats, emissive) {
  const mt = new THREE.MeshLambertMaterial({ color: typeof color === 'number' ? color : hexInt(color) });
  if (emissive) mt.emissive = new THREE.Color(emissive);
  else if (mats) mats.push(mt);
  const m = new THREE.Mesh(geo, mt);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  return m;
}
function pivot(x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); return g; }
function shade(hex, k) {
  const c = hexRgb(hex);
  const f = (v) => Math.round(clamp(v * k, 0, 1) * 255).toString(16).padStart(2, '0');
  return '#' + f(c[0]) + f(c[1]) + f(c[2]);
}

// ----- generated textures (painted once on a canvas, tinted per model by vertex colour) -----
const TEXC = {};
function drawTex(g, kind, rng) {
  const S = 128, gr = (v, a) => 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')';
  g.fillStyle = gr(kind === 'metal' ? 205 : 225, 1); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { g.fillStyle = gr(rng.int(150, 255), 0.25); g.fillRect(rng.int(0, S), rng.int(0, S), rng.int(1, 3), rng.int(1, 3)); }
  g.lineWidth = 1;
  if (kind === 'cloth') {
    for (let i = 0; i < S; i += 4) { g.fillStyle = gr(170, 0.28); g.fillRect(i, 0, 1, S); g.fillRect(0, i, S, 1); }
    for (let i = 0; i < 26; i++) { g.strokeStyle = gr(120, 0.5); g.beginPath(); const x = rng.int(0, S), y = rng.int(0, S); g.moveTo(x, y); g.lineTo(x + rng.int(-14, 14), y + rng.int(6, 18)); g.stroke(); }
  } else if (kind === 'metal') {
    for (let i = 0; i < 70; i++) { g.strokeStyle = gr(rng.int(120, 255), 0.45); g.beginPath(); const x = rng.int(0, S), y = rng.int(0, S); g.moveTo(x, y); g.lineTo(x + rng.int(8, 40), y + rng.int(-2, 2)); g.stroke(); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.fillStyle = gr(110, 0.55); g.beginPath(); g.arc(10 + i * 21, 10 + j * 21, 2.2, 0, 6.3); g.fill(); g.fillStyle = gr(255, 0.5); g.fillRect(9 + i * 21, 8 + j * 21, 1, 1); }
    g.strokeStyle = gr(90, 0.7); g.strokeRect(2, 2, S - 4, S - 4);
  } else if (kind === 'skin') {
    for (let i = 0; i < 60; i++) { g.fillStyle = gr(rng.int(170, 250), 0.18); g.beginPath(); g.arc(rng.int(0, S), rng.int(0, S), rng.int(4, 16), 0, 6.3); g.fill(); }
    for (let i = 0; i < 160; i++) { g.fillStyle = gr(150, 0.22); g.fillRect(rng.int(0, S), rng.int(0, S), 1, 1); }
  } else if (kind === 'hide') {
    for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) { const x = c * 11 + (r % 2) * 5.5, y = r * 11; g.strokeStyle = gr(110, 0.6); g.beginPath(); g.arc(x, y, 6, 0.1, 3.05); g.stroke(); g.fillStyle = gr(rng.int(190, 255), 0.35); g.beginPath(); g.arc(x, y, 4.5, 0, 6.3); g.fill(); }
  } else if (kind === 'fur') {
    for (let i = 0; i < 700; i++) { g.strokeStyle = gr(rng.int(110, 255), 0.5); g.beginPath(); const x = rng.int(0, S), y = rng.int(0, S); g.moveTo(x, y); g.lineTo(x + rng.int(-3, 3), y + rng.int(5, 13)); g.stroke(); }
  } else if (kind === 'chitin') {
    for (let i = 0; i < 40; i++) { g.strokeStyle = gr(100, 0.55); g.beginPath(); let x = rng.int(0, S), y = rng.int(0, S); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += rng.int(-16, 16); y += rng.int(-16, 16); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = gr(255, 0.22); g.beginPath(); g.arc(rng.int(0, S), rng.int(0, S), rng.int(3, 9), 0, 6.3); g.fill(); }
  } else if (kind === 'ether') {
    for (let i = 0; i < 26; i++) { g.strokeStyle = gr(rng.int(150, 255), 0.5); g.beginPath(); const cx = rng.int(0, S), cy = rng.int(0, S), r = rng.int(8, 44); g.arc(cx, cy, r, rng.range(0, 6), rng.range(6, 9)); g.stroke(); }
  }
}
function texFor(kind) {
  if (TEXC[kind] !== undefined) return TEXC[kind];
  let t = null;
  if (typeof ASSET !== 'undefined' && ASSET.ctex && ASSET.ctex[kind] && typeof dataTex === 'function') { t = dataTex(ASSET.ctex[kind], true); if (t) { TEXC[kind] = t; return t; } }
  try {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    if (g) { drawTex(g, kind, new RNG(hashStr('tex-' + kind))); t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  } catch (e) { t = null; }
  TEXC[kind] = t;
  return t;
}

// ----- model builder: every limb is one merged mesh per texture slot -----
function newKit(mats) { return { sm: {}, mats }; }
function slotMat(kit, slot) {
  if (!kit.sm[slot]) {
    const o = { vertexColors: true };
    const t = kit.famTex && slot !== 'metal' && slot !== 'cloth' ? kit.famTex : texFor((kit.alias && kit.alias[slot]) || slot);
    if (t) o.map = t;
    const mt = typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial(Object.assign(o, { roughness: slot === 'metal' ? 0.42 : slot === 'mail' ? 0.55 : slot === 'skin' ? (kit.alias ? 0.55 : 0.64) : slot === 'chitin' ? 0.5 : slot === 'leather' ? 0.7 : 0.88, metalness: slot === 'metal' ? 0.45 : slot === 'mail' ? 0.35 : 0 })) : new THREE.MeshLambertMaterial(o);
    kit.sm[slot] = mt; kit.mats.push(mt);
  }
  return kit.sm[slot];
}
function Parts(kit) {
  const by = {};
  const api = {
    add(slot, geo, x, y, z, sx, sy, sz, col, rx, ry, rz) {
      (by[slot] || (by[slot] = [])).push({ geo, m: mat(x, y, z, sx, sy, sz, rx, ry, rz), c: typeof col === 'string' ? hexRgb(col) : col });
      return api;
    },
    into(parent) {
      if (typeof partsPrep === 'function') try { partsPrep(by); } catch (e) {}
      const occ = by._occ; delete by._occ;
      for (const k in by) parent.add(new THREE.Mesh(typeof mergeCached === 'function' ? mergeCached(by[k], occ) : mergeItems(by[k], occ), slotMat(kit, k)));
      return parent;
    },
  };
  return api;
}

function buildMonster(fam, mul, rng) {
  const sc = fam.sc * (mul || 1);
  const col = fam.col, acc = fam.acc, dark = shade(col, 0.6), light = shade(col, 1.25);
  let m;
  if (NEW_SHAPES[fam.shape]) { m = buildNewMonster(fam, mul, rng); m.fam = fam; return m; }
  switch (fam.shape) {
    case 'humanoid':
    case 'brute': {
      const brute = fam.shape === 'brute';
      const wpn = brute ? 'hammer' : rng.chance(0.7) ? rng.pick(['sword', 'axe', 'spear', 'hammer', 'dagger', 'sword', 'axe']) : null;
      const armed = !!wpn, arm = rng.chance(0.55);
      m = buildHumanoid(Object.assign({ skin: light, cloth: col, sc, eye: acc, broad: brute ? 1.7 : 1, weapon: wpn, wvar: brute ? ['Troll Club', 1, null, 1] : null, horns: rng.chance(0.5) ? dark : null, look: rng.pick(['orc', 'goblin', 'undead', 'orc', 'drake']), armor: arm, cape: rng.chance(0.3) ? dark : null, fangs: true, spikes: brute || rng.chance(0.3), hair: dark,
        hs: rng.int(0, 4), shield: armed && (wpn === 'sword' || wpn === 'axe') && rng.chance(0.35), tabard: arm && rng.chance(0.4) ? shade(acc, 0.55) : null, hood: !arm && !brute && rng.chance(0.2), trophy: rng.chance(0.4), emblem: acc, crest: arm && rng.chance(0.25) ? acc : null }, fam._hopt || {}));
      if (brute) { m.parts.armL.scale.setScalar(1.2); m.parts.armR.scale.setScalar(1.2); m.hand.k = 1.2; }
      m.shape = fam.shape;
      break;
    }
    case 'beast': {
      const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group();
      body.scale.set(sc, sc, sc); g.add(body);
      const P = Parts(kit), mid = shade(col, 0.9);
      P.add('fur', GEO.sph2, 0, 0.95, -0.35, 0.85, 0.8, 1.0, col).add('fur', GEO.sph2, 0, 0.88, 0.5, 0.8, 0.72, 0.95, col).add('fur', GEO.sph2, 0, 0.9, 0.05, 0.7, 0.62, 0.8, mid)
        .add('fur', GEO.sph2, 0, 0.72, -0.35, 0.7, 0.45, 0.85, light).add('fur', GEO.sph2, 0, 1.12, -0.88, 0.5, 0.55, 0.62, col);
      for (let i = 0; i < 7; i++) P.add('hide', GEO.cone3, 0, 1.3 - Math.abs(i - 2.5) * 0.03 + (i < 2 ? 0.1 : 0), -0.75 + i * 0.27, 0.12, 0.3 - i * 0.015, 0.12, dark, 0.15, 0, 0);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; P.add('fur', GEO.cone3, Math.cos(a) * 0.5, 1.12 + Math.sin(a) * 0.46, -0.92, 0.16, 0.36, 0.16, i % 2 ? dark : mid, 0, 0, a - Math.PI / 2); }
      P.add('fur', GEO.sph2, 0, 1.22, -0.55, 0.95, 0.4, 0.7, mid).add('hide', GEO.cone3, -0.42, 0.78, -0.2, 0.1, 0.4, 0.08, dark, 0, 0, 0.5).add('hide', GEO.cone3, 0.42, 0.78, -0.2, 0.1, 0.4, 0.08, dark, 0, 0, -0.5);
      P.into(body);
      const tailB = pivot(0, 1.05, 0.95), TP = Parts(kit);
      for (let i = 0; i < 5; i++) TP.add('fur', GEO.sph2, 0, -0.05 + i * 0.1, i * 0.26, 0.26 - i * 0.03, 0.26 - i * 0.03, 0.34, mid);
      TP.add('hide', GEO.cone4, 0, 0.45, 1.25, 0.12, 0.4, 0.12, dark, Math.PI / 2 + 0.3, 0, 0).add('fur', GEO.sph2, 0, 0.42, 1.12, 0.3, 0.3, 0.4, light);
      body.add(TP.into(tailB));
      const head = pivot(0, 1.15, -1.28), HP = Parts(kit);
      HP.add('fur', GEO.sph2, 0, 0, 0, 0.56, 0.5, 0.6, col).add('fur', GEO.box, 0, -0.08, -0.38, 0.32, 0.24, 0.5, light).add('metal', GEO.sph, 0, 0.0, -0.64, 0.14, 0.1, 0.1, '#1a1210')
        .add('fur', GEO.cone3, -0.2, 0.32, 0.05, 0.16, 0.32, 0.08, dark).add('fur', GEO.cone3, 0.2, 0.32, 0.05, 0.16, 0.32, 0.08, dark)
        .add('hide', GEO.cone, -0.18, 0.3, -0.05, 0.12, 0.5, 0.12, '#d8d0b8', 0.2, 0, 0.6).add('hide', GEO.cone, 0.18, 0.3, -0.05, 0.12, 0.5, 0.12, '#d8d0b8', 0.2, 0, -0.6)
        .add('fur', GEO.box, 0, 0.12, -0.3, 0.42, 0.07, 0.14, dark).add('fur', GEO.box, -0.12, 0.2, -0.45, 0.14, 0.04, 0.1, dark, 0, 0, 0.3).add('fur', GEO.box, 0.12, 0.2, -0.45, 0.14, 0.04, 0.1, dark, 0, 0, -0.3);
      for (let i = 0; i < 3; i++) HP.add('metal', GEO.cone3, -0.1 + i * 0.1, -0.2, -0.5 + i * 0.01, 0.05, 0.14, 0.05, '#efe8d0', Math.PI, 0, 0);
      HP.into(head);
      const jaw = pivot(0, -0.18, -0.12), JP = Parts(kit);
      JP.add('fur', GEO.box, 0, -0.09, -0.28, 0.26, 0.07, 0.42, dark).add('fur', GEO.sph2, 0, -0.1, -0.12, 0.3, 0.1, 0.3, dark);
      for (let i = 0; i < 3; i++) JP.add('metal', GEO.cone3, -0.1 + i * 0.1, -0.02, -0.3, 0.04, 0.1, 0.04, '#efe8d0').add('metal', GEO.cone3, -0.1 + i * 0.1, -0.03, -0.46, 0.04, 0.09, 0.04, '#efe8d0');
      head.add(JP.into(jaw));
      head.add(mkMesh(GEO.sph, acc, 0.12, 0.08, 0.06, -0.18, 0.1, -0.32, null, acc), mkMesh(GEO.sph, acc, 0.12, 0.08, 0.06, 0.18, 0.1, -0.32, null, acc));
      body.add(head);
      const legs = [];
      [[-0.32, -0.6, 1], [0.32, -0.6, 1], [-0.34, 0.55, 1.15], [0.34, 0.55, 1.15]].forEach((p) => {
        const l = pivot(p[0], 0.8, p[1]), LP = Parts(kit), k = p[2];
        LP.add('fur', GEO.sph2, 0, -0.1, 0, 0.34 * k, 0.55, 0.4 * k, col).add('fur', GEO.box, 0, -0.45, 0.0, 0.17, 0.42, 0.17, dark).add('fur', GEO.sph2, 0, -0.72, -0.05, 0.26, 0.13, 0.36, mid);
        for (let i = -1; i <= 1; i++) LP.add('metal', GEO.cone4, i * 0.07, -0.74, -0.25, 0.05, 0.14, 0.05, '#e8e0c8', -Math.PI / 2, 0, 0);
        l.add(LP.into(new THREE.Group())); body.add(l); legs.push(l);
      });
      m = { g, body, bs: sc, parts: { legs, head, jaw, tail: tailB }, mats, sc, h: 1.9 * sc, shape: 'beast', atk: 0, fol: 0, fd: 0.4, s0: 0, combo: 0, akind: 'melee' };
      break;
    }
    case 'wisp': {
      const mats = [], g = new THREE.Group(), body = new THREE.Group();
      body.scale.set(sc, sc, sc); g.add(body);
      const bob = pivot(0, 1.4, 0); body.add(bob);
      bob.add(mkMesh(GEO.ico, acc, 0.9, 0.9, 0.9, 0, 0, 0, null, acc));
      const shell = mkMesh(GEO.sph2, col, 1.3, 1.3, 1.3, 0, 0, 0, mats), shMat = shell.material;
      shMat.transparent = true; shMat.opacity = 0.55; const et = texFor('ether'); if (et) shMat.map = et;
      bob.add(shell);
      const tails = new THREE.Group(); bob.add(tails);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU, tl = mkMesh(GEO.cone, col, 0.34, 1.2 + (i % 3) * 0.4, 0.34, Math.cos(a) * 0.45, -0.85 - (i % 3) * 0.1, Math.sin(a) * 0.45, mats);
        tl.rotation.x = Math.PI; tl.rotation.z = Math.cos(a) * 0.3; tl.rotation.y = a; tl.material.transparent = true; tl.material.opacity = 0.5; tails.add(tl);
      }
      const ring = new THREE.Group();
      const tor = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: hexInt(acc) }));
      tor.rotation.x = Math.PI / 2.4; ring.add(tor); bob.add(ring);
      const orbit = new THREE.Group();
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; orbit.add(mkMesh(GEO.ico, acc, 0.22, 0.22, 0.22, Math.cos(a) * 0.95, Math.sin(a * 2) * 0.2, Math.sin(a) * 0.95, null, acc)); }
      bob.add(orbit);
      bob.add(mkMesh(GEO.sph, '#ffffff', 0.18, 0.1, 0.06, -0.2, 0.12, -0.6, null, '#ffffff'), mkMesh(GEO.sph, '#ffffff', 0.18, 0.1, 0.06, 0.2, 0.12, -0.6, null, '#ffffff'));
      m = { g, body, bs: sc, parts: { orbit, ring, tails }, bob, mats, sc, h: 2.5 * sc, shape: 'wisp', atk: 0, fol: 0, fd: 0.4, s0: 0, combo: 0, akind: 'melee' };
      break;
    }
    default: { // crawler
      const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group();
      body.scale.set(sc, sc, sc); g.add(body);
      const P = Parts(kit), mid = shade(col, 0.85);
      P.add('chitin', GEO.sph2, 0, 0.62, 0.55, 0.95, 0.65, 1.1, col).add('chitin', GEO.sph2, 0, 0.64, -0.2, 1.15, 0.72, 1.0, mid).add('chitin', GEO.sph2, 0, 0.62, -0.98, 0.75, 0.58, 0.75, light);
      for (let i = 0; i < 4; i++) P.add('chitin', GEO.sph2, 0, 0.92 - Math.abs(i - 1.5) * 0.04, 0.9 - i * 0.42, 0.9 - (i % 2) * 0.1, 0.22, 0.46, dark);
      for (let i = 0; i < 5; i++) P.add('chitin', GEO.cone3, (i - 2) * 0.22, 1.02, 0.05 + (i % 2) * 0.3, 0.1, 0.3, 0.1, dark, 0.1, 0, (i - 2) * 0.12);
      for (let i = 0; i < 4; i++) P.add('chitin', GEO.cone3, (i % 2 ? 1 : -1) * 0.34, 0.5, -0.1 - Math.floor(i / 2) * 0.5, 0.12, 0.34, 0.12, dark, 0, 0, (i % 2 ? -1 : 1) * 1.1);
      P.into(body);
      const mkMand = (side) => { const pv = pivot(side * 0.17, 0.55, -1.22), MP = Parts(kit); MP.add('chitin', GEO.cone3, side * 0.04, -0.03, -0.15, 0.13, 0.5, 0.13, '#d8d0b8', -Math.PI / 2 - 0.2, 0, -side * 0.35).add('chitin', GEO.cone3, side * -0.02, 0.0, -0.1, 0.07, 0.24, 0.07, '#efe8d0', -Math.PI / 2, 0, side * 0.5); body.add(MP.into(pv)); return pv; };
      const mandL = mkMand(-1), mandR = mkMand(1);
      const tailG = pivot(0, 0.8, 1.3), TG = Parts(kit);
      for (let i = 0; i < 3; i++) TG.add('chitin', GEO.sph2, 0, i * 0.22, i * 0.28, 0.3 - i * 0.06, 0.3 - i * 0.06, 0.34, mid);
      TG.add('chitin', GEO.cone4, 0, 0.72, 0.65, 0.1, 0.4, 0.1, '#e8d8a0', 2.3, 0, 0).add('chitin', GEO.sph, 0, 0.62, 0.58, 0.12, 0.12, 0.12, acc);
      body.add(TG.into(tailG));
      for (let i = 0; i < 4; i++) body.add(mkMesh(GEO.sph, acc, 0.12, 0.1, 0.06, (i % 2 ? 1 : -1) * (0.12 + (i > 1 ? 0.14 : 0)), 0.78 + (i > 1 ? 0.1 : 0), -1.3, mats, acc));
      const legs = [];
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1, zz = -0.7 + Math.floor(i / 2) * 0.55;
        const l = pivot(side * 0.45, 0.65, zz), LP = Parts(kit);
        LP.add('chitin', GEO.cyl8, side * 0.26, 0.17, 0, 0.1, 0.62, 0.1, dark, 0, 0, -side * 1.0).add('chitin', GEO.cyl8, side * 0.66, -0.14, 0, 0.08, 1.0, 0.08, mid, 0, 0, side * 0.28).add('chitin', GEO.sph, side * 0.52, 0.34, 0, 0.14, 0.14, 0.14, light).add('chitin', GEO.cone4, side * 0.8, -0.62, 0, 0.07, 0.14, 0.07, '#d8d0b8', Math.PI, 0, 0);
        l.add(LP.into(new THREE.Group())); body.add(l); legs.push(l);
      }
      m = { g, body, bs: sc, parts: { legs, mandL, mandR, tailG }, mats, sc, h: 1.1 * sc, shape: 'crawler', atk: 0, fol: 0, fd: 0.4, s0: 0, combo: 0, akind: 'melee' };
    }
  }
  m.fam = fam;
  return m;
}


// ---------- floating bars ----------
const barGeo = () => G.barGeo || (G.barGeo = new THREE.PlaneGeometry(1, 1));
function makeBar(w, col) {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(barGeo(), new THREE.MeshBasicMaterial({ color: 0x0a0a0a, depthTest: false, transparent: true, opacity: 0.7 }));
  bg.scale.set(w + 0.07, 0.19, 1); bg.renderOrder = 11;
  const fg = new THREE.Mesh(barGeo(), new THREE.MeshBasicMaterial({ color: col, depthTest: false }));
  fg.scale.set(w, 0.12, 1); fg.position.z = 0.01; fg.renderOrder = 12;
  g.add(bg, fg);
  g.userData = { fg, w };
  return g;
}
function setBar(b, pct) {
  const f = b.userData.fg, w = b.userData.w;
  pct = clamp(pct, 0, 1);
  f.scale.x = Math.max(0.001, w * pct);
  f.position.x = -w / 2 + (w * pct) / 2;
}

// ---------- entity factories ----------
let ENT_ID = 1;
function newBuffs() { return { slow: 0, stun: 0, shield: 0, frenzy: 0, dots: [] }; }
function makeEnemy(fam, level, o) {
  o = o || {};
  const S = MSTAT[fam.shape];
  const elite = !!o.elite, boss = !!o.boss, minion = !!o.minion;
  const aff = o.aff || null, named = o.named || null;
  const col = !!o.colossal;
  const mul = (boss ? 1.7 : elite ? 1.25 : 1) * (minion ? 0.7 : 1) * (named ? 1.25 : 1) * (col ? 2.6 : 1);
  const m = buildMonster(fam, mul, new RNG(fam.seed + (o.k || 0)));
  if (elite || boss) tintModel(m, boss ? 0x30103a : aff === 'armored' ? 0x1a2a3a : aff === 'frenzied' ? 0x3a3a10 : 0x401a10);
  const maxHp = (30 + level * 22) * fam.hp * (boss ? 1.3 : 1.55) * (elite ? 2.2 : 1) * (boss ? 9 : 1) * (minion ? 0.35 : 1) * (aff === 'armored' ? 1.35 : 1) * (named ? 1.6 : 1) * (col ? 2.5 : 1);
  const bar = makeBar(boss ? 2.2 : 1.1, boss ? 0xb04aff : elite ? 0xff8a3a : 0xe04a4a);
  return {
    id: ENT_ID++, team: 'e', kind: 'enemy', fam, name: named || (aff ? cap(aff) + ' ' : '') + fam.name, aff, level, elite, boss, minion,
    pos: new THREE.Vector3(), kb: new THREE.Vector3(), yaw: 0, hp: maxHp, maxHp,
    atk: (6 + level * 3.1) * fam.dmg * 1.3 * (boss ? 1.25 : 1) * (elite ? 1.25 : 1) * (minion ? 0.6 : 1) * (aff === 'brutal' ? 1.4 : aff === 'frenzied' ? 1.15 : 1),
    def: level * 1.2 * (aff === 'armored' ? 1.8 : 1), spd: S.spd * (boss ? 0.85 : 1) * (aff === 'frenzied' ? 1.3 : 1), r: Math.max(0.55, 0.5 * fam.sc * mul), h: m.h, crit: 0.05,
    m, mesh: m.g, bar, buffs: newBuffs(), abil: minion ? 'none' : boss ? 'summoner' : fam.abil, ai: { st: 'spawn', t: 0.6 + Math.random() * 0.6, cd: 1 + Math.random() * 1.5, tgt: null, retarget: 0 },
    flash: 0, t: Math.random() * 10, dead: false, down: false, mv: 0, xp: Math.round((10 + level * 6) * (elite ? 2.2 : 1) * (boss ? 12 : 1) * (minion ? 0.3 : 1) * (col ? 3 : 1)), colossal: col,
  };
}
function characterStats(ch) {
  const d = deriveStats(ch);
  return d;
}
function makeAlly(ch, o) {
  o = o || {};
  const d = deriveStats(ch);
  const el = EL[ch.cls.el];
  const m = buildHumanoid(heroOpts(ch));
  const bar = makeBar(1.0, 0x5ad07a);
  const kit = kitAtLevel(ch.kit, ch.level);
  return {
    id: ENT_ID++, team: 'p', kind: 'ally', ch, name: ch.name, level: ch.level, comp: ch.comp || null,
    pos: new THREE.Vector3(), kb: new THREE.Vector3(), yaw: 0, hp: d.maxHp, maxHp: d.maxHp, mana: d.maxMana, maxMana: d.maxMana,
    atk: d.atk, def: d.def, spd: 5.4 * d.spd, r: 0.5 * ch.race.sc + 0.1, h: 2.3 * ch.race.sc, crit: d.crit, steal: d.steal,
    m, mesh: m.g, bar, buffs: newBuffs(), kit, cds: kit.map(() => 0), ai: { cd: 0.5, scd: 2, tgt: null, retarget: 0 }, flash: 0, t: Math.random() * 10,
    dead: false, down: false, mv: 0, d,
  };
}
function makeMinion(owner, el, level) {
  const col = EL[el].c;
  const fam = { shape: 'wisp', col: shade(col, 0.8), acc: col, sc: 0.75, seed: 7, hp: 1, dmg: 1 };
  const m = buildMonster(fam, 1, new RNG(3));
  const maxHp = owner.maxHp * 0.22;
  return {
    id: ENT_ID++, team: 'p', kind: 'minion', name: 'Spirit', level,
    pos: new THREE.Vector3(), kb: new THREE.Vector3(), yaw: 0, hp: maxHp, maxHp, atk: owner.atk * 0.38, def: owner.def * 0.4, spd: 6.4, r: 0.5, h: 1.8,
    m, mesh: m.g, bar: null, buffs: newBuffs(), ai: { cd: 0.6, tgt: null, retarget: 0 }, life: 18, flash: 0, t: Math.random() * 10, dead: false, down: false, mv: 0, crit: 0.05, el,
  };
}
