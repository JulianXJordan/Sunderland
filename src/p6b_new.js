function buildMonster(fam, mul, rng) {
  const sc = fam.sc * (mul || 1);
  const col = fam.col, acc = fam.acc, dark = shade(col, 0.6), light = shade(col, 1.25);
  let m;
  switch (fam.shape) {
    case 'humanoid':
    case 'brute': {
      const brute = fam.shape === 'brute';
      m = buildHumanoid({ skin: light, cloth: col, sc, eye: acc, broad: brute ? 1.7 : 1, weapon: !brute && rng.chance(0.6) ? rng.pick(['sword', 'axe', 'spear']) : null, horns: rng.chance(0.5) ? dark : null, look: rng.pick(['orc', 'goblin', 'undead', 'orc', 'drake']), armor: rng.chance(0.55), cape: rng.chance(0.3) ? dark : null, fangs: true, spikes: brute || rng.chance(0.3), hair: dark });
      if (brute) { m.parts.armL.scale.set(1.25, 1.1, 1.25); m.parts.armR.scale.set(1.25, 1.1, 1.25); }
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
      for (let i = 0; i < 5; i++) P.add('fur', GEO.sph2, 0, 1.0 + i * 0.1, 0.95 + i * 0.26, 0.26 - i * 0.03, 0.26 - i * 0.03, 0.34, mid);
      P.add('hide', GEO.cone4, 0, 1.5, 2.2, 0.12, 0.4, 0.12, dark, Math.PI / 2 + 0.3, 0, 0);
      P.into(body);
      const head = pivot(0, 1.15, -1.28), HP = Parts(kit);
      HP.add('fur', GEO.sph2, 0, 0, 0, 0.56, 0.5, 0.6, col).add('fur', GEO.box, 0, -0.08, -0.38, 0.32, 0.24, 0.5, light).add('metal', GEO.sph, 0, 0.0, -0.64, 0.14, 0.1, 0.1, '#1a1210')
        .add('fur', GEO.cone3, -0.2, 0.32, 0.05, 0.16, 0.32, 0.08, dark).add('fur', GEO.cone3, 0.2, 0.32, 0.05, 0.16, 0.32, 0.08, dark)
        .add('hide', GEO.cone, -0.18, 0.3, -0.05, 0.12, 0.5, 0.12, '#d8d0b8', 0.2, 0, 0.6).add('hide', GEO.cone, 0.18, 0.3, -0.05, 0.12, 0.5, 0.12, '#d8d0b8', 0.2, 0, -0.6)
        .add('fur', GEO.box, 0, 0.12, -0.3, 0.42, 0.07, 0.14, dark);
      for (let i = 0; i < 3; i++) HP.add('metal', GEO.cone3, -0.1 + i * 0.1, -0.2, -0.5 + i * 0.01, 0.05, 0.14, 0.05, '#efe8d0', Math.PI, 0, 0).add('metal', GEO.cone3, -0.1 + i * 0.1, -0.3, -0.42, 0.04, 0.1, 0.04, '#efe8d0');
      HP.add('fur', GEO.box, 0, -0.27, -0.4, 0.26, 0.07, 0.42, dark);
      HP.into(head);
      head.add(mkMesh(GEO.sph, acc, 0.12, 0.08, 0.06, -0.18, 0.1, -0.32, null, acc), mkMesh(GEO.sph, acc, 0.12, 0.08, 0.06, 0.18, 0.1, -0.32, null, acc));
      body.add(head);
      const legs = [];
      [[-0.32, -0.6, 1], [0.32, -0.6, 1], [-0.34, 0.55, 1.15], [0.34, 0.55, 1.15]].forEach((p) => {
        const l = pivot(p[0], 0.8, p[1]), LP = Parts(kit), k = p[2];
        LP.add('fur', GEO.sph2, 0, -0.1, 0, 0.34 * k, 0.55, 0.4 * k, col).add('fur', GEO.box, 0, -0.45, 0.0, 0.17, 0.42, 0.17, dark).add('fur', GEO.sph2, 0, -0.72, -0.05, 0.26, 0.13, 0.36, mid);
        for (let i = -1; i <= 1; i++) LP.add('metal', GEO.cone4, i * 0.07, -0.74, -0.25, 0.05, 0.14, 0.05, '#e8e0c8', -Math.PI / 2, 0, 0);
        l.add(LP.into(new THREE.Group())); body.add(l); legs.push(l);
      });
      m = { g, body, bs: sc, parts: { legs, head, tail: null }, mats, sc, h: 1.9 * sc, shape: 'beast', atk: 0 };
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
      m = { g, body, bs: sc, parts: { orbit, ring }, bob, mats, sc, h: 2.5 * sc, shape: 'wisp', atk: 0 };
      break;
    }
    default: { // crawler
      const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group();
      body.scale.set(sc, sc, sc); g.add(body);
      const P = Parts(kit), mid = shade(col, 0.85);
      P.add('chitin', GEO.sph2, 0, 0.62, 0.55, 0.95, 0.65, 1.1, col).add('chitin', GEO.sph2, 0, 0.64, -0.2, 1.15, 0.72, 1.0, mid).add('chitin', GEO.sph2, 0, 0.62, -0.98, 0.75, 0.58, 0.75, light);
      for (let i = 0; i < 4; i++) P.add('chitin', GEO.sph2, 0, 0.92 - Math.abs(i - 1.5) * 0.04, 0.9 - i * 0.42, 0.9 - (i % 2) * 0.1, 0.22, 0.46, dark);
      for (let i = 0; i < 5; i++) P.add('chitin', GEO.cone3, (i - 2) * 0.22, 1.02, 0.05 + (i % 2) * 0.3, 0.1, 0.3, 0.1, dark, 0.1, 0, (i - 2) * 0.12);
      P.add('chitin', GEO.cone3, -0.2, 0.52, -1.35, 0.13, 0.5, 0.13, '#d8d0b8', -Math.PI / 2 - 0.2, 0, 0.35).add('chitin', GEO.cone3, 0.2, 0.52, -1.35, 0.13, 0.5, 0.13, '#d8d0b8', -Math.PI / 2 - 0.2, 0, -0.35);
      for (let i = 0; i < 3; i++) P.add('chitin', GEO.sph2, 0, 0.8 + i * 0.22, 1.3 + i * 0.28, 0.3 - i * 0.06, 0.3 - i * 0.06, 0.34, mid);
      P.add('chitin', GEO.cone4, 0, 1.52, 1.95, 0.1, 0.4, 0.1, '#e8d8a0', 2.3, 0, 0);
      P.into(body);
      for (let i = 0; i < 4; i++) body.add(mkMesh(GEO.sph, acc, 0.12, 0.1, 0.06, (i % 2 ? 1 : -1) * (0.12 + (i > 1 ? 0.14 : 0)), 0.78 + (i > 1 ? 0.1 : 0), -1.3, mats, acc));
      const legs = [];
      for (let i = 0; i < 6; i++) {
        const side = i % 2 ? 1 : -1, zz = -0.7 + Math.floor(i / 2) * 0.55;
        const l = pivot(side * 0.45, 0.65, zz), LP = Parts(kit);
        LP.add('chitin', GEO.cyl8, side * 0.26, 0.17, 0, 0.1, 0.62, 0.1, dark, 0, 0, -side * 1.0).add('chitin', GEO.cyl8, side * 0.66, -0.14, 0, 0.08, 1.0, 0.08, mid, 0, 0, side * 0.28).add('chitin', GEO.sph, side * 0.52, 0.34, 0, 0.14, 0.14, 0.14, light).add('chitin', GEO.cone4, side * 0.8, -0.62, 0, 0.07, 0.14, 0.07, '#d8d0b8', Math.PI, 0, 0);
        l.add(LP.into(new THREE.Group())); body.add(l); legs.push(l);
      }
      m = { g, body, bs: sc, parts: { legs }, mats, sc, h: 1.1 * sc, shape: 'crawler', atk: 0 };
    }
  }
  m.fam = fam;
  return m;
}
