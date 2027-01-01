// ----- weapons: origin at the grip, blade along +Y (bow: centred on the grip, bulge toward +X) -----
// hy / hy2: where the main and off hand hold the weapon (local Y). two: can be gripped with both hands.
const WHOLD = {
  sword: { hy: 0.05, hy2: -0.1, len: 1.5, two: true }, dagger: { hy: 0.05, hy2: 0.05, len: 0.9, two: false },
  axe: { hy: 0.3, hy2: -0.05, len: 1.4, two: true }, hammer: { hy: 0.6, hy2: 0.2, len: 1.5, two: true },
  spear: { hy: 1.0, hy2: 0.45, len: 2.3, two: true }, staff: { hy: 0.8, hy2: 0.3, len: 1.95, two: true },
  bow: { hy: 0, hy2: 0, len: 0.8, two: false, left: true }, flask: { hy: 0.1, hy2: 0.1, len: 0.5, two: false },
};
function weaponMesh(type, mats, glow, vr) {
  const w = new THREE.Group(), kit = newKit(mats || []), p = Parts(kit);
  const metal = '#cfd6de', steel = '#8d98a4', dsteel = '#5e6874', wood = '#6a4a30', dwood = '#4c3322', gold = '#c9a24a', leather = '#4a3326', gem = glow || '#9ad8ff';
  const ud = w.userData = { type, hold: WHOLD[type] || null };
  const wrap = (y0, y1, n) => { for (let i = 0; i < n; i++) p.add('metal', GEO.cyl8, 0, y0 + (y1 - y0) * (i / Math.max(1, n - 1)), 0, 0.085, 0.022, 0.085, gold); };
  const grip = (len, y0) => { p.add('cloth', GEO.cyl8, 0, y0 + len / 2, 0, 0.07, len, 0.07, leather); wrap(y0 + 0.03, y0 + len - 0.03, 4); };
  switch (type) {
    case 'sword':
      if (scanSword(w, vr, mats)) break;
      grip(0.3, -0.1);
      p.add('metal', GEO.sph, 0, -0.15, 0, 0.14, 0.12, 0.14, gold).add('metal', GEO.sph, 0, -0.15, -0.06, 0.05, 0.05, 0.04, gem);
      p.add('metal', GEO.box, 0, 0.23, 0, 0.5, 0.06, 0.1, gold).add('metal', GEO.sph, 0, 0.23, 0, 0.14, 0.14, 0.14, gold);
      p.add('metal', GEO.cone4, -0.27, 0.27, 0, 0.07, 0.14, 0.07, gold, 0, 0, 0.7).add('metal', GEO.cone4, 0.27, 0.27, 0, 0.07, 0.14, 0.07, gold, 0, 0, -0.7);
      p.add('metal', GEO.sph, 0, 0.23, -0.06, 0.045, 0.045, 0.03, gem);
      p.add('metal', GEO.box, 0, 0.6, 0, 0.14, 0.7, 0.035, metal).add('metal', GEO.box, 0, 1.1, 0, 0.115, 0.34, 0.032, metal).add('metal', GEO.cone4, 0, 1.38, 0, 0.115, 0.26, 0.032, metal, 0, Math.PI / 4, 0);
      p.add('metal', GEO.box, 0, 0.7, 0.019, 0.035, 0.92, 0.012, dsteel).add('metal', GEO.box, 0, 0.7, -0.019, 0.035, 0.92, 0.012, dsteel);
      p.add('metal', GEO.box, -0.068, 0.62, 0, 0.012, 0.72, 0.04, '#f1f5f9').add('metal', GEO.box, 0.068, 0.62, 0, 0.012, 0.72, 0.04, '#f1f5f9');
      break;
    case 'dagger':
      grip(0.2, -0.05);
      p.add('metal', GEO.sph, 0, -0.08, 0, 0.1, 0.09, 0.1, gold).add('metal', GEO.box, 0, 0.17, 0, 0.3, 0.045, 0.08, gold).add('metal', GEO.sph, 0, 0.17, -0.05, 0.04, 0.04, 0.03, gem);
      p.add('metal', GEO.box, 0, 0.4, 0, 0.1, 0.44, 0.028, metal).add('metal', GEO.cone4, 0, 0.7, 0, 0.1, 0.22, 0.028, metal, 0, Math.PI / 4, 0).add('metal', GEO.box, 0, 0.42, 0.016, 0.026, 0.4, 0.01, dsteel);
      break;
    case 'axe':
      p.add('cloth', GEO.cyl8, 0, 0.55, 0, 0.065, 1.4, 0.065, wood).add('metal', GEO.cone4, 0, -0.2, 0, 0.1, 0.16, 0.1, steel, Math.PI, 0, 0);
      wrap(0.0, 0.5, 5);
      p.add('metal', GEO.box, 0, 1.05, 0, 0.17, 0.5, 0.15, steel).add('metal', GEO.cyl8, 0, 1.3, 0, 0.13, 0.05, 0.13, gold).add('metal', GEO.cyl8, 0, 0.8, 0, 0.13, 0.05, 0.13, gold);
      p.add('metal', GEO.box, 0.19, 1.05, 0, 0.26, 0.44, 0.05, metal).add('metal', GEO.box, 0.38, 1.05, 0, 0.18, 0.62, 0.045, metal).add('metal', GEO.box, 0.5, 1.05, 0, 0.07, 0.8, 0.035, '#f1f5f9')
        .add('metal', GEO.cone4, 0.43, 1.42, 0, 0.12, 0.26, 0.04, metal, 0, 0, -0.9).add('metal', GEO.cone4, 0.43, 0.68, 0, 0.12, 0.26, 0.04, metal, 0, 0, Math.PI + 0.9);
      p.add('metal', GEO.cone4, -0.2, 1.05, 0, 0.1, 0.3, 0.1, steel, 0, 0, Math.PI / 2).add('metal', GEO.sph, 0.1, 1.2, 0.05, 0.05, 0.05, 0.03, gold).add('metal', GEO.sph, 0.1, 0.9, 0.05, 0.05, 0.05, 0.03, gold);
      p.add('metal', GEO.box, 0.28, 1.05, 0.0, 0.2, 0.3, 0.06, dsteel);
      break;
    case 'hammer':
      p.add('cloth', GEO.cyl8, 0, 0.55, 0, 0.08, 1.4, 0.08, wood).add('metal', GEO.cyl8, 0, -0.15, 0, 0.12, 0.08, 0.12, gold);
      wrap(0.0, 0.5, 6);
      p.add('metal', GEO.box, 0.04, 0.95, 0, 0.03, 0.55, 0.03, steel).add('metal', GEO.box, -0.04, 0.95, 0, 0.03, 0.55, 0.03, steel);
      // head sized like a warhammer's (0.48 m across, was 0.75): the creator audit found it 2.6× a Goliath's head width
      p.add('metal', GEO.box, 0, 1.22, 0, 0.3, 0.27, 0.27, steel).add('metal', GEO.box, 0.19, 1.22, 0, 0.08, 0.33, 0.33, gold).add('metal', GEO.box, -0.19, 1.22, 0, 0.08, 0.33, 0.33, gold)
        .add('metal', GEO.box, 0.225, 1.22, 0, 0.03, 0.26, 0.26, '#f1f5f9').add('metal', GEO.box, -0.225, 1.22, 0, 0.03, 0.26, 0.26, '#f1f5f9')
        .add('metal', GEO.cone4, 0, 1.5, 0, 0.15, 0.22, 0.15, steel).add('metal', GEO.cyl8, 0, 1.4, 0, 0.18, 0.06, 0.18, gold).add('metal', GEO.cyl8, 0, 1.04, 0, 0.18, 0.06, 0.18, gold);
      p.add('metal', GEO.sph, 0, 1.22, -0.145, 0.06, 0.06, 0.03, gem).add('metal', GEO.sph, 0, 1.22, 0.18, 0.06, 0.06, 0.03, gem);
      break;
    case 'spear':
      p.add('cloth', GEO.cyl8, 0, 0.8, 0, 0.055, 2.3, 0.055, wood).add('metal', GEO.cone4, 0, -0.38, 0, 0.09, 0.2, 0.09, steel, Math.PI, 0, 0);
      wrap(0.7, 1.3, 5);
      p.add('metal', GEO.cone4, 0, 2.18, 0, 0.2, 0.62, 0.06, metal, 0, Math.PI / 4, 0).add('metal', GEO.box, 0, 2.05, 0, 0.03, 0.4, 0.07, dsteel, 0, Math.PI / 4, 0)
        .add('metal', GEO.cyl8, 0, 1.93, 0, 0.1, 0.12, 0.1, gold).add('metal', GEO.cyl8, 0, 1.86, 0, 0.075, 0.05, 0.075, gold)
        .add('metal', GEO.cone4, -0.11, 1.98, 0, 0.06, 0.2, 0.04, steel, 0, 0, 0.9).add('metal', GEO.cone4, 0.11, 1.98, 0, 0.06, 0.2, 0.04, steel, 0, 0, -0.9);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; p.add('cloth', GEO.cone3, Math.cos(a) * 0.08, 1.7, Math.sin(a) * 0.08, 0.07, 0.34, 0.07, '#a83030', Math.PI, 0, 0); }
      break;
    case 'staff':
      p.add('cloth', GEO.cyl8, 0, 0.7, 0, 0.07, 1.9, 0.07, wood).add('metal', GEO.cone4, 0, -0.3, 0, 0.09, 0.18, 0.09, gold, Math.PI, 0, 0);
      for (let i = 0; i < 3; i++) p.add('cloth', GEO.sph, (i % 2 ? 0.03 : -0.03), 0.2 + i * 0.42, 0.02, 0.11, 0.1, 0.11, dwood);
      wrap(0.65, 0.95, 3);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; p.add('metal', GEO.cone4, Math.cos(a) * 0.2, 1.72, Math.sin(a) * 0.2, 0.07, 0.46, 0.07, gold, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
      p.add('metal', GEO.cyl8, 0, 1.55, 0, 0.16, 0.06, 0.16, gold).add('metal', GEO.cyl8, 0, 1.5, 0, 0.1, 0.1, 0.1, gold);
      ud.orb = mkMesh(GEO.ico, 0xffffff, 0.3, 0.3, 0.3, 0, 1.7, 0, null, gem); w.add(ud.orb);
      ud.sats = [];
      for (let i = 0; i < 3; i++) { const sm = mkMesh(GEO.ico, 0xffffff, 0.08, 0.08, 0.08, 0, 1.7, 0, null, gem); w.add(sm); ud.sats.push(sm); }
      break;
    case 'bow': {
      // centred on the grip; limbs run along Y, the belly curves toward +X
      p.add('cloth', GEO.cyl8, 0, 0, 0, 0.075, 0.34, 0.075, leather).add('metal', GEO.cyl8, 0, 0.14, 0, 0.09, 0.03, 0.09, gold).add('metal', GEO.cyl8, 0, -0.14, 0, 0.09, 0.03, 0.09, gold);
      p.add('cloth', GEO.box, 0.07, 0.04, 0, 0.1, 0.2, 0.06, dwood);
      const arc = [[0.2, 0.0], [0.19, 0.2], [0.15, 0.4], [0.09, 0.58], [0.03, 0.74], [-0.0, 0.84]];
      for (let s = -1; s <= 1; s += 2) for (let i = 0; i < arc.length - 1; i++) {
        const a = arc[i], b = arc[i + 1], len = Math.hypot(b[1] - a[1], b[0] - a[0]) + 0.05;
        p.add('cloth', GEO.cyl8, (a[0] + b[0]) / 2, s * (a[1] + b[1]) / 2, 0, 0.06 - i * 0.004, len, 0.06 - i * 0.004, i % 2 ? wood : dwood, 0, 0, Math.atan2(-(b[0] - a[0]), (b[1] - a[1]) * s));
      }
      p.add('metal', GEO.sph, 0, 0.86, 0, 0.07, 0.07, 0.07, gold).add('metal', GEO.sph, 0, -0.86, 0, 0.07, 0.07, 0.07, gold);
      const mkSeg = () => { const pv = new THREE.Group(), m = mkMesh(GEO.box, '#e6dfc6', 0.012, 1, 0.012, 0, 0, 0, null); pv.add(m); pv.userData.m = m; return pv; };
      ud.sTop = mkSeg(); ud.sBot = mkSeg(); w.add(ud.sTop, ud.sBot);
      const arrow = new THREE.Group();
      arrow.add(mkMesh(GEO.cyl8, '#d8c9a0', 0.022, 0.95, 0.022, 0.45, 0, 0, null), mkMesh(GEO.cone4, '#cfd6de', 0.06, 0.16, 0.06, 0.96, 0, 0, null));
      arrow.children[0].rotation.z = -Math.PI / 2; arrow.children[1].rotation.z = -Math.PI / 2;
      for (let i = 0; i < 3; i++) { const f = mkMesh(GEO.box, i === 0 ? '#c43a3a' : '#e8e0d0', 0.2, 0.012, 0.07, 0.1, 0, 0, null); f.rotation.x = (i / 3) * Math.PI; arrow.add(f); }
      w.add(arrow); ud.arrow = arrow; ud.limb = 0.84;
      ud.setPull = (pull) => {
        const nx = 0.02 - pull, tx = 0.0, ty = 0.84;
        const lt = Math.hypot(tx - nx, ty);
        ud.sTop.position.set(nx, 0, 0); ud.sBot.position.set(nx, 0, 0);
        ud.sTop.rotation.z = Math.atan2(-(tx - nx), ty); ud.sTop.userData.m.scale.y = lt; ud.sTop.userData.m.position.y = lt / 2;
        ud.sBot.rotation.z = Math.atan2(tx - nx, ty); ud.sBot.userData.m.scale.y = lt; ud.sBot.userData.m.position.y = -lt / 2;
        arrow.position.set(nx, 0, 0); arrow.visible = pull > 0.08;
      };
      ud.setPull(0);
      break;
    }
    case 'flask':
      p.add('metal', GEO.cyl8, 0, 0.3, 0, 0.1, 0.2, 0.1, '#6a4a30').add('metal', GEO.cyl8, 0, 0.42, 0, 0.12, 0.05, 0.12, wood).add('metal', GEO.cyl8, 0, 0.19, 0, 0.17, 0.05, 0.17, gold);
      p.add('metal', GEO.cyl8, 0, 0.0, 0, 0.36, 0.03, 0.36, gold).add('metal', GEO.cyl8, 0, 0.2, 0, 0.19, 0.04, 0.19, steel);
      ud.orb = mkMesh(GEO.sph, 0xffffff, 0.34, 0.34, 0.34, 0, 0.0, 0, null, glow || '#7fe05a'); w.add(ud.orb);
      { const sh = mkMesh(GEO.sph2, '#dff6ff', 0.4, 0.4, 0.4, 0, 0.0, 0, null); sh.material.transparent = true; sh.material.opacity = 0.3; w.add(sh); }
      break;
    default: break;
  }
  p.into(w);
  if (vr) { // class variant: girth and metal tint
    if (!ud.scan && vr[1] && vr[1] !== 1) { w.scale.x *= vr[1] > 1 ? 1 + (vr[1] - 1) * 0.6 : vr[1]; w.scale.z *= vr[1] > 1 ? 1 + (vr[1] - 1) * 0.6 : vr[1]; }
    if (!ud.scan && vr[2] && kit.sm.metal && kit.sm.metal.color && kit.sm.metal.color.setHex) { const a = hexInt(vr[2]), b = vr[4] ? hexInt(vr[4]) : a, t = vr[4] ? 0.32 : 0; const ch = (sh) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t); kit.sm.metal.color.setHex((ch(16) << 16) | (ch(8) << 8) | ch(0)); }
    if (vr[4] && vr[5]) weaponOrnament(w, type, vr[4], vr[5]);
  }
  return w;
}

// elemental ornaments: flames licking a blade, ice shards, crackling arcs, drifting shadow...
function weaponOrnament(w, type, hex, el) {
  const L = (WHOLD[type] || { len: 1.5 }).len, mt = new THREE.MeshBasicMaterial({ color: hexInt(hex) });
  const add = (geo, x, y, z, sx, sy, sz, rx, ry, rz) => { const m = new THREE.Mesh(geo, mt); m.position.set(x, y * L, z); m.scale.set(sx, sy, sz); m.rotation.set(rx || 0, ry || 0, rz || 0); w.add(m); };
  const ys = [0.42, 0.6, 0.78, 0.92];
  if (el === 'fire') ys.forEach((y, i) => add(GEO.cone, 0.05 * (i % 2 ? 1 : -1), y, 0, 0.07, 0.2, 0.07));
  else if (el === 'frost') ys.forEach((y, i) => add(GEO.cone3, 0.07 * (i % 2 ? 1 : -1), y, 0, 0.05, 0.22, 0.05, 0, 0, (i % 2 ? -1 : 1) * 0.7));
  else if (el === 'storm') ys.forEach((y, i) => add(GEO.box, 0.045 * (i % 2 ? 1 : -1), y, 0, 0.012, 0.16, 0.012, 0, 0, (i % 2 ? 1 : -1) * 0.5));
  else if (el === 'earth') ys.slice(0, 3).forEach((y, i) => add(GEO.box, 0.07 * (i % 2 ? 1 : -1), y + 0.08, 0.02, 0.06, 0.06, 0.06, i, i, 0));
  else if (el === 'shadow') [0.55, 0.85].forEach((y, i) => add(GEO.sph, 0.08 * (i ? -1 : 1), y, 0.05, 0.07, 0.1, 0.05));
  else if (el === 'radiant') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 18), mt); r.position.y = 0.86 * L; r.rotation.x = Math.PI / 2; w.add(r); }
  else if (el === 'venom') [0.4, 0.55, 0.7].forEach((y, i) => add(GEO.sph, 0.05 * (i % 2 ? 1 : -1), y, 0.03, 0.04, 0.07, 0.04));
  else if (el === 'blood') { add(GEO.sph, 0, 0.1, 0.04, 0.06, 0.06, 0.06); [0.35, 0.55].forEach((y, i) => add(GEO.cone, 0.04 * (i ? -1 : 1), y, 0, 0.03, 0.1, 0.03, Math.PI)); }
  else if (el === 'void') [0.62, 0.82].forEach((y, i) => add(GEO.box, 0.11 * (i ? -1 : 1), y, 0.02, 0.05, 0.05, 0.05, 0.6, 0.6, 0));
  else if (el === 'tide') [0.5, 0.74].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14), mt); r.position.y = y * L; r.rotation.x = Math.PI / 2; w.add(r); });
}
