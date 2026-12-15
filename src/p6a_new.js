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
    const t = texFor(slot);
    if (t) o.map = t;
    const mt = new THREE.MeshLambertMaterial(o);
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
      for (const k in by) parent.add(new THREE.Mesh(mergeItems(by[k]), slotMat(kit, k)));
      return parent;
    },
  };
  return api;
}

// ----- weapons -----
function weaponMesh(type, mats, glow) {
  const w = new THREE.Group(), kit = newKit(mats || []), p = Parts(kit);
  const metal = '#cfd6de', steel = '#8d98a4', wood = '#6a4a30', gold = '#c9a24a', leather = '#4a3326';
  const grip = (len) => p.add('cloth', GEO.cyl8, 0, len / 2 - 0.1, 0, 0.07, len, 0.07, leather);
  switch (type) {
    case 'sword':
      grip(0.3); p.add('metal', GEO.sph, 0, -0.12, 0, 0.12, 0.12, 0.12, gold);
      p.add('metal', GEO.box, 0, 0.2, 0, 0.42, 0.07, 0.1, gold).add('metal', GEO.sph, -0.21, 0.2, 0, 0.1, 0.1, 0.1, gold).add('metal', GEO.sph, 0.21, 0.2, 0, 0.1, 0.1, 0.1, gold);
      p.add('metal', GEO.box, 0, 0.78, 0, 0.12, 1.1, 0.035, metal).add('metal', GEO.cone4, 0, 1.45, 0, 0.12, 0.28, 0.035, metal, 0, Math.PI / 4, 0).add('metal', GEO.box, 0, 0.72, 0.02, 0.03, 0.95, 0.03, steel);
      break;
    case 'dagger':
      grip(0.2); p.add('metal', GEO.box, 0, 0.14, 0, 0.26, 0.05, 0.08, gold).add('metal', GEO.box, 0, 0.42, 0, 0.09, 0.5, 0.03, metal).add('metal', GEO.cone4, 0, 0.75, 0, 0.09, 0.22, 0.03, metal, 0, Math.PI / 4, 0);
      break;
    case 'axe':
      p.add('cloth', GEO.cyl8, 0, 0.5, 0, 0.07, 1.3, 0.07, wood).add('metal', GEO.cyl8, 0, -0.15, 0, 0.1, 0.12, 0.1, gold);
      p.add('metal', GEO.box, 0.2, 1.02, 0, 0.42, 0.5, 0.05, metal).add('metal', GEO.cone4, 0.48, 1.02, 0, 0.5, 0.2, 0.05, metal, 0, 0, -Math.PI / 2).add('metal', GEO.box, 0, 1.02, 0, 0.14, 0.4, 0.12, steel).add('metal', GEO.cone4, 0, 1.38, 0, 0.1, 0.2, 0.1, steel);
      break;
    case 'hammer':
      p.add('cloth', GEO.cyl8, 0, 0.55, 0, 0.08, 1.4, 0.08, wood).add('metal', GEO.box, 0, 1.2, 0, 0.62, 0.4, 0.4, steel).add('metal', GEO.box, 0.31, 1.2, 0, 0.08, 0.46, 0.46, gold).add('metal', GEO.box, -0.31, 1.2, 0, 0.08, 0.46, 0.46, gold).add('metal', GEO.cone4, 0, 1.5, 0, 0.18, 0.2, 0.18, steel);
      break;
    case 'spear':
      p.add('cloth', GEO.cyl8, 0, 0.8, 0, 0.055, 2.2, 0.055, wood).add('metal', GEO.cone4, 0, 2.05, 0, 0.17, 0.5, 0.07, metal, 0, Math.PI / 4, 0).add('metal', GEO.cyl8, 0, 1.82, 0, 0.1, 0.07, 0.1, gold).add('cloth', GEO.cone3, 0, 1.76, 0, 0.14, 0.3, 0.14, '#a83030', Math.PI, 0, 0);
      break;
    case 'staff':
      p.add('cloth', GEO.cyl8, 0, 0.7, 0, 0.07, 1.8, 0.07, wood);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; p.add('metal', GEO.cone4, Math.cos(a) * 0.17, 1.7, Math.sin(a) * 0.17, 0.07, 0.4, 0.07, gold, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
      p.add('metal', GEO.cyl8, 0, 0.0, 0, 0.1, 0.1, 0.1, gold);
      w.add(mkMesh(GEO.ico, 0xffffff, 0.32, 0.32, 0.32, 0, 1.68, 0, null, glow || '#9ad8ff'));
      break;
    case 'bow': {
      p.add('cloth', GEO.cyl8, 0, 0.4, 0, 0.07, 0.3, 0.07, leather);
      const arc = [[0.05, 0.68, 0.1], [0.14, 0.95, 0.35], [0.2, 1.2, 0.66], [0.14, 1.45, 0.36], [0.05, 1.68, 0.1]];
      for (let i = 0; i < 4; i++) {
        const a = arc[i], b = arc[i + 1], len = Math.hypot(b[1] - a[1], b[0] - a[0]) + 0.04;
        p.add('cloth', GEO.cyl8, (a[0] + b[0]) / 2 - 0.1, (a[1] + b[1]) / 2 - 0.3, 0, 0.055, len, 0.055, wood, 0, 0, Math.atan2(b[0] - a[0], b[1] - a[1]) * -1);
      }
      w.add(mkMesh(GEO.box, '#d8d0b8', 0.012, 1.38, 0.012, -0.12, 0.7, 0, null));
      break;
    }
    case 'flask':
      p.add('metal', GEO.cyl8, 0, 0.3, 0, 0.1, 0.18, 0.1, '#6a4a30').add('metal', GEO.cyl8, 0, 0.22, 0, 0.16, 0.05, 0.16, gold);
      w.add(mkMesh(GEO.sph, 0xffffff, 0.34, 0.34, 0.34, 0, 0.1, 0, null, glow || '#7fe05a'));
      break;
    default: break;
  }
  p.into(w);
  return w;
}

// ----- humanoids -----
const RACE_LOOK = {
  highelf: 'elf', woodelf: 'elf', darkelf: 'elf', tiefling: 'tiefling', dwarf: 'dwarf', orc: 'orc', goblin: 'goblin', gnome: 'gnome', halfling: 'halfling',
  dragonborn: 'drake', beastkin: 'beast', undine: 'fey', revenant: 'undead', fey: 'fey', goliath: 'giant', shardborn: 'crystal',
};
function buildHumanoid(o) {
  const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group();
  const s = o.sc || 1, br = o.broad || 1, look = o.look || RACE_LOOK[o.rid] || 'human';
  body.scale.set(s, s, s);
  g.add(body);
  const cloth = o.cloth || '#665544', dark = shade(cloth, 0.62), skin = o.skin, skinD = shade(skin, 0.78);
  const hair = o.hair || shade(skin, 0.45), armor = !!o.armor, metalC = armor ? '#aeb6c0' : shade(cloth, 0.8), leather = '#4a3628', gold = '#c9a24a';
  const ec = o.eye || (look === 'undead' ? '#7affc8' : null);

  // torso
  const T = Parts(kit);
  T.add('cloth', GEO.box, 0, 1.42, 0, 0.74 * br, 0.56, 0.44 * br, cloth).add('cloth', GEO.box, 0, 1.0, 0, 0.58 * br, 0.42, 0.36 * br, dark)
    .add('metal', GEO.box, 0, 0.8, 0, 0.64 * br, 0.1, 0.42 * br, leather).add('metal', GEO.box, 0, 0.8, -0.215 * br, 0.12, 0.1, 0.04, gold)
    .add('cloth', GEO.box, 0, 0.58, -0.19 * br, 0.34, 0.42, 0.05, dark).add('cloth', GEO.box, 0, 0.6, 0.19 * br, 0.34, 0.4, 0.05, dark)
    .add('skin', GEO.cyl8, 0, 1.76, 0, 0.2, 0.16, 0.2, skinD);
  if (armor) {
    T.add('metal', GEO.box, 0, 1.46, -0.225 * br, 0.7 * br, 0.4, 0.07, metalC).add('metal', GEO.box, 0, 1.1, -0.19 * br, 0.5 * br, 0.14, 0.06, metalC)
      .add('metal', GEO.cyl8, 0, 1.68, 0, 0.42 * br, 0.1, 0.34 * br, metalC);
  } else {
    T.add('cloth', GEO.box, 0, 1.56, -0.225 * br, 0.3, 0.26, 0.05, shade(cloth, 1.25), 0, 0, 0.0);
  }
  if (o.cape) T.add('cloth', GEO.box, 0, 1.18, 0.27 * br, 0.7 * br, 1.0, 0.04, o.cape, 0.08, 0, 0);
  if (look === 'drake' || look === 'beast' || look === 'tiefling') {
    const tc = look === 'beast' ? shade(skin, 0.9) : look === 'tiefling' ? skinD : shade(skin, 0.85);
    for (let i = 0; i < 4; i++) T.add(look === 'beast' ? 'fur' : 'skin', GEO.sph, 0, 0.7 - i * 0.14, 0.32 + i * 0.14, 0.2 - i * 0.03, 0.2 - i * 0.03, 0.34, tc, 0.5, 0, 0);
  }
  if (look === 'crystal') for (let i = 0; i < 5; i++) T.add('metal', GEO.cone4, -0.3 + i * 0.15, 1.62, 0.26, 0.1, 0.34 + (i % 2) * 0.16, 0.1, '#c8f0ff', 0.4, 0.3 * i, 0);
  T.into(body);

  // head
  const headG = pivot(0, 1.92, 0);
  const H = Parts(kit);
  const big = look === 'goblin' || look === 'gnome' ? 1.15 : 1;
  H.add('skin', GEO.sph2, 0, 0, 0, 0.52 * big, 0.58 * big, 0.54 * big, skin).add('skin', GEO.sph2, 0, -0.18, -0.04, 0.4 * big, 0.3, 0.42, skin)
    .add('skin', GEO.box, 0, 0.09, -0.24, 0.42 * big, 0.06, 0.1, skinD).add('skin', GEO.cone4, 0, -0.04, -0.3, 0.1, 0.17, 0.11, skinD, -Math.PI / 2, Math.PI / 4, 0)
    .add('metal', GEO.box, 0, -0.17, -0.265, 0.15, 0.025, 0.04, '#2a1612');
  if (look === 'elf' || look === 'fey') { H.add('skin', GEO.cone, -0.3, 0.02, 0.02, 0.1, 0.42, 0.06, skin, 0, 0, 1.15).add('skin', GEO.cone, 0.3, 0.02, 0.02, 0.1, 0.42, 0.06, skin, 0, 0, -1.15); }
  else if (look === 'goblin' || look === 'gnome') { H.add('skin', GEO.cone, -0.36, 0.0, 0.02, 0.18, 0.5, 0.05, skin, 0, 0, 1.45).add('skin', GEO.cone, 0.36, 0.0, 0.02, 0.18, 0.5, 0.05, skin, 0, 0, -1.45).add('skin', GEO.sph, 0, -0.03, -0.3, 0.17, 0.17, 0.16, skinD); }
  else { H.add('skin', GEO.sph, -0.27, -0.02, 0.02, 0.07, 0.14, 0.1, skinD).add('skin', GEO.sph, 0.27, -0.02, 0.02, 0.07, 0.14, 0.1, skinD); }
  if (look === 'orc' || o.fangs) H.add('metal', GEO.cone3, -0.1, -0.2, -0.25, 0.06, 0.2, 0.06, '#efe8d0').add('metal', GEO.cone3, 0.1, -0.2, -0.25, 0.06, 0.2, 0.06, '#efe8d0');
  if (look === 'beast') {
    H.add('fur', GEO.box, 0, -0.1, -0.34, 0.22, 0.17, 0.28, skin).add('metal', GEO.box, 0, -0.03, -0.49, 0.1, 0.07, 0.06, '#2a1a18').add('fur', GEO.cone3, -0.17, 0.34, 0.02, 0.17, 0.3, 0.07, skin).add('fur', GEO.cone3, 0.17, 0.34, 0.02, 0.17, 0.3, 0.07, skin);
  }
  if (look === 'drake') {
    H.add('skin', GEO.box, 0, -0.1, -0.36, 0.26, 0.17, 0.32, skin).add('skin', GEO.cone, -0.2, 0.3, 0.1, 0.1, 0.4, 0.1, shade(skin, 0.6), -0.9, 0, 0.2).add('skin', GEO.cone, 0.2, 0.3, 0.1, 0.1, 0.4, 0.1, shade(skin, 0.6), -0.9, 0, -0.2);
    for (let i = 0; i < 3; i++) H.add('skin', GEO.cone3, 0, 0.3 - i * 0.14, 0.3 + i * 0.05, 0.08, 0.2, 0.08, shade(skin, 0.6), -0.9, 0, 0);
  }
  if (look === 'tiefling') { H.add('metal', GEO.cone, -0.2, 0.36, -0.02, 0.12, 0.5, 0.12, '#2c2020', -0.2, 0, 0.5).add('metal', GEO.cone, 0.2, 0.36, -0.02, 0.12, 0.5, 0.12, '#2c2020', -0.2, 0, -0.5); }
  if (look === 'dwarf') H.add('fur', GEO.cone, 0, -0.5, -0.17, 0.46, 0.7, 0.26, hair, Math.PI, 0, 0).add('fur', GEO.sph2, 0, -0.28, -0.2, 0.5, 0.2, 0.3, hair).add('fur', GEO.sph2, 0, -0.16, -0.27, 0.22, 0.07, 0.07, hair);
  if (look === 'crystal') for (let i = 0; i < 5; i++) H.add('metal', GEO.cone4, -0.2 + i * 0.1, 0.3, 0, 0.12, 0.4 + (i % 2) * 0.2, 0.12, '#c8f0ff', 0.0, 0.2 * i, (i - 2) * 0.2);
  if (look === 'fey') H.add('fur', GEO.cyl8, -0.1, 0.5, 0, 0.02, 0.5, 0.02, hair, 0, 0, 0.3).add('fur', GEO.cyl8, 0.1, 0.5, 0, 0.02, 0.5, 0.02, hair, 0, 0, -0.3);
  if (look === 'undead') H.add('metal', GEO.box, 0, -0.27, -0.2, 0.28, 0.05, 0.1, '#dcd6c4').add('metal', GEO.box, -0.16, 0.0, -0.25, 0.14, 0.12, 0.05, '#111');
  if (o.horns && look !== 'tiefling') H.add('metal', GEO.cone, -0.22, 0.38, 0, 0.12, 0.44, 0.12, o.horns, 0.1, 0, 0.45).add('metal', GEO.cone, 0.22, 0.38, 0, 0.12, 0.44, 0.12, o.horns, 0.1, 0, -0.45);
  if (!['crystal', 'undead', 'drake', 'dwarf'].includes(look) || look === 'dwarf') {
    const hc = hair;
    H.add('fur', GEO.sph2, 0, 0.17, 0.04, 0.58 * big, 0.34, 0.58 * big, hc);
    if (look === 'elf' || look === 'fey' || (look === 'human' && o.rid !== 'halfling')) H.add('fur', GEO.box, 0, -0.05, 0.28, 0.46, 0.6, 0.1, hc);
  }
  if (armor && look !== 'goblin') H.add('metal', GEO.sph2, 0, 0.12, 0, 0.6 * big, 0.4, 0.6 * big, '#aeb6c0', 0, 0, 0).add('metal', GEO.box, 0, 0.0, -0.3, 0.07, 0.34, 0.04, '#aeb6c0');
  H.into(headG);
  headG.add(mkMesh(GEO.sph, ec || '#f4efe6', 0.13, 0.1, 0.07, -0.12, 0.03, -0.27 * big, mats, ec), mkMesh(GEO.sph, ec || '#f4efe6', 0.13, 0.1, 0.07, 0.12, 0.03, -0.27 * big, mats, ec));
  if (!ec) headG.add(mkMesh(GEO.sph, '#1a1410', 0.06, 0.07, 0.05, -0.12, 0.03, -0.3 * big, mats), mkMesh(GEO.sph, '#1a1410', 0.06, 0.07, 0.05, 0.12, 0.03, -0.3 * big, mats));
  body.add(headG);

  // legs
  const mkLeg = (x) => {
    const l = pivot(x, 0.86, 0), P = Parts(kit);
    P.add('cloth', GEO.box, 0, -0.22, 0, 0.3, 0.44, 0.3, dark).add('cloth', GEO.box, 0, -0.62, 0, 0.24, 0.4, 0.24, shade(cloth, 0.52))
      .add('metal', GEO.sph2, 0, -0.43, -0.1, 0.24, 0.14, 0.12, metalC).add('metal', GEO.box, 0, -0.77, -0.06, 0.3, 0.18, 0.44, leather).add('metal', GEO.box, 0, -0.69, 0.02, 0.28, 0.1, 0.26, shade(leather, 1.2)).add('metal', GEO.box, 0, -0.86, -0.06, 0.31, 0.04, 0.46, '#2a2018');
    if (look === 'beast' || look === 'goblin') P.add('metal', GEO.cone4, 0, -0.84, -0.3, 0.14, 0.1, 0.1, '#d8d0b8', -Math.PI / 2, 0, 0);
    return P.into(l);
  };
  const legL = mkLeg(-0.19 * br), legR = mkLeg(0.19 * br);

  // arms
  const aw = 0.2 * br;
  const mkArm = (side) => {
    const a = pivot(side * (0.5 * br + 0.04), 1.6, 0), P = Parts(kit);
    P.add('cloth', GEO.box, 0, -0.2, 0, aw, 0.42, aw, cloth).add('skin', GEO.box, 0, -0.55, 0, aw * 0.9, 0.34, aw * 0.9, skin)
      .add(armor ? 'metal' : 'cloth', GEO.cyl8, 0, -0.5, 0, aw * 1.2, 0.22, aw * 1.2, armor ? metalC : leather).add('skin', GEO.sph2, 0, -0.76, 0, aw * 1.2, aw * 1.2, aw * 1.2, skin)
      .add('metal', GEO.sph2, 0, 0.04, 0, aw * 1.9, aw * 1.5, aw * 1.9, armor ? metalC : shade(cloth, 1.1));
    if (o.spikes) P.add('metal', GEO.cone4, 0, 0.26, 0, 0.12, 0.3, 0.12, '#cfc9b8').add('metal', GEO.cone4, side * 0.16, 0.14, 0, 0.1, 0.24, 0.1, '#cfc9b8', 0, 0, -side * 0.9);
    return P.into(a);
  };
  const armL = mkArm(-1), armR = mkArm(1);
  if (o.weapon) { const w = weaponMesh(o.weapon, mats, o.glow); w.position.set(0, -0.78, 0); armR.add(w); }
  if (look === 'drake' || look === 'beast' || look === 'tiefling') {
    const tl = pivot(0, 0.82, 0.22), P = Parts(kit), tc = look === 'beast' ? skin : shade(skin, 0.85);
    for (let i = 0; i < 5; i++) P.add(look === 'beast' ? 'fur' : 'skin', GEO.sph2, 0, -0.04 - i * 0.05, 0.12 + i * 0.2, 0.24 - i * 0.04, 0.24 - i * 0.04, 0.3, tc);
    if (look === 'tiefling') P.add('metal', GEO.cone4, 0, -0.28, 1.0, 0.1, 0.22, 0.04, '#2c2020', Math.PI / 2, 0, 0);
    body.add(P.into(tl));
    tl.rotation.x = 0.3; // sway handled in animateModel
    var tail = tl;
  }
  body.add(legL, legR, armL, armR);
  return { g, body, bs: s, parts: { armL, armR, legL, legR, head: headG, tail }, mats, sc: s, h: 2.3 * s, shape: 'humanoid', atk: 0 };
}
