// ----- more creature kinds: serpents, birds of prey, oozes -----
const NEW_SHAPES = { serpent: 1, avian: 1, ooze: 1 };
function buildNewMonster(fam, mul, rng) {
  const sc = fam.sc * (mul || 1), col = fam.col, acc = fam.acc, dark = shade(col, 0.6), light = shade(col, 1.25), mid = shade(col, 0.88);
  const mats = [], kit = newKit(mats), g = new THREE.Group(), body = new THREE.Group();
  body.scale.set(sc, sc, sc); g.add(body);
  let m;
  if (fam.shape === 'serpent') {
    const N = 11, segs = [];
    for (let i = 0; i < N; i++) {
      const r = 0.5 - i * 0.035, s = new THREE.Group(); s.position.set(0, r, -1.9 + i * 0.5);
      const P = Parts(kit); P.add('hide', GEO.sph2, 0, 0, 0, r * 2, r * 1.8, 0.62, i % 2 ? col : mid).add('hide', GEO.sph2, 0, r * 0.75, 0, r * 1.1, r * 0.5, 0.5, i % 3 ? dark : light);
      if (i > 0 && i < N - 3) P.add('hide', GEO.cone3, 0, r * 1.0, 0, 0.1, 0.22, 0.1, dark, 0.1, 0, 0);
      s.add(P.into(new THREE.Group())); body.add(s); segs.push(s);
    }
    const tip = new THREE.Group(); tip.position.set(0, 0.2, -1.9 + N * 0.5); const TP = Parts(kit);
    TP.add('hide', GEO.cone4, 0, 0.0, 0.2, 0.2, 0.7, 0.2, dark, Math.PI / 2, 0, 0).add('metal', GEO.sph, 0, 0, 0.55, 0.14, 0.14, 0.14, acc); tip.add(TP.into(new THREE.Group())); body.add(tip);
    const head = pivot(0, 0.62, -2.15), HP = Parts(kit);
    HP.add('hide', GEO.sph2, 0, 0, 0, 0.72, 0.5, 0.95, col).add('hide', GEO.box, 0, -0.05, -0.45, 0.46, 0.22, 0.6, light).add('metal', GEO.sph, -0.2, 0.12, -0.3, 0.12, 0.1, 0.1, '#111').add('metal', GEO.sph, 0.2, 0.12, -0.3, 0.12, 0.1, 0.1, '#111');
    for (const s of [-1, 1]) HP.add('metal', GEO.cone3, s * 0.12, -0.24, -0.62, 0.06, 0.26, 0.06, '#efe8d0', Math.PI, 0, 0);
    head.add(HP.into(new THREE.Group())); head.add(mkMesh(GEO.sph, acc, 0.1, 0.08, 0.06, -0.2, 0.12, -0.34, null, acc), mkMesh(GEO.sph, acc, 0.1, 0.08, 0.06, 0.2, 0.12, -0.34, null, acc));
    const hood = pivot(0, 0.05, 0.18), HD = Parts(kit); HD.add('hide', GEO.disc, 0, 0.0, 0, 1.2, 0.9, 0.08, mid, 0.0, 0, 0).add('hide', GEO.sph, 0, 0.15, 0.06, 0.34, 0.34, 0.1, acc); hood.add(HD.into(new THREE.Group())); hood.scale.set(0.4, 0.4, 0.4); head.add(hood);
    const jaw = pivot(0, -0.16, -0.25), JP = Parts(kit); JP.add('hide', GEO.box, 0, -0.04, -0.3, 0.4, 0.1, 0.62, dark); head.add(JP.into(jaw));
    body.add(head);
    m = { g, body, bs: sc, parts: { segs, head, jaw, hood, tip }, mats, sc, h: 1.4 * sc, shape: 'serpent' };
  } else if (fam.shape === 'avian') {
    const bob = pivot(0, 1.7, 0); body.add(bob);
    const P = Parts(kit);
    P.add('fur', GEO.sph2, 0, 0, 0, 0.75, 0.7, 1.15, col).add('fur', GEO.sph2, 0, -0.12, -0.15, 0.6, 0.5, 0.8, light).add('fur', GEO.sph2, 0, 0.05, 0.5, 0.5, 0.35, 0.7, mid);
    for (let i = 0; i < 5; i++) P.add('fur', GEO.box, (i - 2) * 0.14, 0.02, 0.95 + Math.abs(i - 2) * -0.05, 0.12, 0.04, 0.8 - Math.abs(i - 2) * 0.08, i % 2 ? dark : acc, 0, (i - 2) * 0.08, 0);
    bob.add(P.into(new THREE.Group()));
    const head = pivot(0, 0.28, -0.7), HP = Parts(kit);
    HP.add('fur', GEO.sph2, 0, 0, 0, 0.42, 0.42, 0.46, col).add('hide', GEO.cone4, 0, -0.04, -0.34, 0.14, 0.42, 0.14, '#d8b050', -Math.PI / 2, Math.PI / 4, 0).add('fur', GEO.cone3, 0, 0.26, 0.08, 0.1, 0.3, 0.1, acc, -0.5, 0, 0);
    head.add(HP.into(new THREE.Group())); head.add(mkMesh(GEO.sph, acc, 0.09, 0.07, 0.05, -0.12, 0.08, -0.26, null, acc), mkMesh(GEO.sph, acc, 0.09, 0.07, 0.05, 0.12, 0.08, -0.26, null, acc));
    bob.add(head);
    const mkWing = (side) => {
      const w = pivot(side * 0.34, 0.12, -0.05), WP = Parts(kit);
      WP.add('fur', GEO.box, side * 0.55, 0, 0, 1.1, 0.08, 0.5, mid);
      for (let i = 0; i < 6; i++) WP.add('fur', GEO.box, side * (0.6 + i * 0.22), 0.0, 0.18 + i * 0.05, 0.28, 0.04, 0.8 - i * 0.05, i % 2 ? dark : col, 0, side * -0.06 * i, 0);
      WP.add('fur', GEO.box, side * 1.9, 0, 0.55, 0.5, 0.04, 0.5, acc);
      w.add(WP.into(new THREE.Group())); bob.add(w); return w;
    };
    const wL = mkWing(-1), wR = mkWing(1);
    const legs = [];
    for (const s of [-1, 1]) { const l = pivot(s * 0.2, -0.25, -0.1), LP = Parts(kit); LP.add('hide', GEO.box, 0, -0.18, 0, 0.1, 0.4, 0.1, '#d8b050'); for (let i = -1; i <= 1; i++) LP.add('hide', GEO.cone4, i * 0.06, -0.4, -0.1, 0.04, 0.2, 0.04, '#efe8d0', -Math.PI / 2, 0, 0); l.add(LP.into(new THREE.Group())); bob.add(l); legs.push(l); }
    m = { g, body, bs: sc, bob, parts: { head, wL, wR, legs }, mats, sc, h: 2.6 * sc, shape: 'avian' };
  } else {
    const bob = pivot(0, 0, 0); body.add(bob);
    const shell = mkMesh(GEO.sph2, col, 1.9, 1.5, 1.9, 0, 0.75, 0, mats), sm = shell.material;
    sm.transparent = true; sm.opacity = 0.68; const et = texFor('ether'); if (et) sm.map = et;
    bob.add(shell);
    bob.add(mkMesh(GEO.ico, acc, 0.55, 0.55, 0.55, 0, 0.7, 0.05, null, acc));
    for (let i = 0; i < 6; i++) { const a = rng.range(0, TAU), rr = rng.range(0.2, 0.6); bob.add(mkMesh(GEO.sph, shade(acc, 1.1), 0.14, 0.14, 0.14, Math.cos(a) * rr, 0.4 + rng.range(0, 0.7), Math.sin(a) * rr, null, acc)); }
    const bubbles = new THREE.Group(); for (let i = 0; i < 4; i++) bubbles.add(mkMesh(GEO.sph, light, 0.2, 0.2, 0.2, Math.cos(i * 1.6) * 0.7, 0.5 + i * 0.22, Math.sin(i * 1.6) * 0.7, mats)); bob.add(bubbles);
    bob.add(mkMesh(GEO.sph, '#ffffff', 0.2, 0.28, 0.1, -0.3, 1.0, -0.88, null, '#ffffff'), mkMesh(GEO.sph, '#ffffff', 0.2, 0.28, 0.1, 0.3, 1.0, -0.88, null, '#ffffff'));
    bob.add(mkMesh(GEO.sph, '#101010', 0.1, 0.14, 0.06, -0.3, 1.0, -0.95, null, '#101010'), mkMesh(GEO.sph, '#101010', 0.1, 0.14, 0.06, 0.3, 1.0, -0.95, null, '#101010'));
    const arms = []; for (const s of [-1, 1]) { const ar = mkMesh(GEO.sph2, col, 0.5, 0.5, 0.7, s * 0.95, 0.35, -0.25, mats); ar.material.transparent = true; ar.material.opacity = 0.7; bob.add(ar); arms.push(ar); }
    m = { g, body, bs: sc, bob, parts: { shell, bubbles, arms }, mats, sc, h: 1.9 * sc, shape: 'ooze' };
  }
  Object.assign(m, { atk: 0, fol: 0, fd: 0.4, s0: 0, combo: 0, akind: 'melee' });
  return m;
}
function atkPhase(m, dt) {
  stepPhase(m, dt);
  const wind = m.atk > 0 ? m.atk : 0, f = m.fol > 0 ? 1 - m.fol : -1;
  const strike = f >= 0 ? (f < 0.3 ? Math.sin(clamp(f / 0.3, 0, 1) * HPI) : 1 - clamp((f - 0.3) / 0.7, 0, 1)) : 0;
  return [wind, f, strike];
}
function animSerpent(m, t, mv, dt) {
  const P = m.parts, [wind, f, strike] = atkPhase(m, dt), kind = m.akind, N = P.segs.length;
  const amp = 0.16 + 0.34 * mv, coil = Math.max(wind, 0) * (kind === 'shoot' || kind === 'cast' ? 0.5 : 1), lunge = kind === 'charge' || kind === 'leap' ? 1.6 : 1.0;
  P.segs.forEach((s, i) => {
    const u = i / (N - 1), ph = t * (3 + 5 * mv) - i * 0.75;
    const comp = 1 - coil * 0.35 * u; // pull the body back into an S
    s.position.x = Math.sin(ph) * amp * (0.3 + u) + Math.sin(i * 0.9 + t * 1.2) * 0.04 * coil;
    s.position.z = (-1.9 + i * 0.5) * comp + strike * -0.1 * (1 - u);
    s.position.y = (0.5 - i * 0.035) + coil * 0.9 * (1 - u) * (1 - u) - (kind === 'slam' ? strike * 0.3 : 0);
    s.rotation.y = Math.cos(ph) * amp * 0.5;
  });
  const front = P.segs[0];
  P.head.position.set(front.position.x, front.position.y + 0.15 + coil * 0.35, front.position.z - 0.25 - strike * 1.5 * lunge + coil * 0.3);
  P.head.rotation.x = -0.15 * coil + 0.5 * strike; P.head.rotation.y = -front.rotation.y * 0.6;
  P.jaw.rotation.x = 0.1 + (wind * 0.5 + strike * 0.9) * (0.8) + Math.sin(t * 6) * 0.03;
  const hs = 0.4 + 0.6 * Math.max(coil, strike * 0.6); P.hood.scale.set(hs, hs, hs);
  P.tip.position.x = P.segs[N - 1].position.x; P.tip.rotation.z = Math.sin(t * 22) * 0.35 * (0.3 + coil);
  m.body.position.y = 0; m.body.scale.setScalar(m.bs);
}
function animAvian(m, t, mv, dt) {
  const P = m.parts, [wind, f, strike] = atkPhase(m, dt), kind = m.akind;
  const flap = 10 + 6 * mv;
  let wing = Math.sin(t * flap) * 0.65, bodyX = 0, down = 0, head = 0, bobY = Math.sin(t * 2.2) * 0.12;
  if (wind > 0 || f >= 0) {
    if (kind === 'melee' || kind === 'thrust' || kind === 'whirl' || kind === 'charge' || kind === 'leap') { wing = 0.9 * wind - 0.9 * strike * 0.5 + Math.sin(t * 20) * 0.2; bodyX = -0.5 * wind + 0.8 * strike; down = -0.2 * wind - 1.1 * strike; head = 0.3 * wind - 0.6 * strike; }
    else { wing = 1.1 * Math.max(wind, 1 - clamp(f / 0.5, 0, 1) * (f >= 0 ? 1 : 0)); bodyX = -0.35 * wind; head = 0.5 * wind; bobY += 0.2 * wind; }
  }
  P.wL.rotation.z = wing + 0.15; P.wR.rotation.z = -wing - 0.15;
  P.legs.forEach((l, i) => { l.rotation.x = 0.7 + (bodyX < 0 ? 0 : -0.4 * strike); });
  P.head.rotation.x = head;
  m.bob.position.y = 1.7 + bobY + down * 0.8; m.bob.rotation.x = bodyX * 0.6 + 0.05 * mv; m.bob.position.z = -strike * 0.8;
  m.body.scale.setScalar(m.bs);
}
function animOoze(m, t, mv, dt) {
  const P = m.parts, [wind, f, strike] = atkPhase(m, dt), kind = m.akind;
  let sx = 1, sy = 1, lift = 0;
  const idle = Math.sin(t * 3) * 0.05, hop = mv ? Math.abs(Math.sin(t * 5)) : 0;
  sy = 1 + idle + hop * 0.2; sx = 1 - idle * 0.8 - hop * 0.1; lift = hop * 0.35;
  if (kind === 'fuse') { const sh = 1 + Math.sin(t * 40) * 0.04; sx *= (1 + wind * 0.3) * sh; sy *= (1 - wind * 0.1) * sh; }
  else if (wind > 0 || f >= 0) {
    if (kind === 'slam' || kind === 'melee' || kind === 'thrust' || kind === 'whirl' || kind === 'leap' || kind === 'charge') { sy = 1 + 0.55 * wind - 0.9 * strike * 0.55; sx = 1 - 0.2 * wind + 0.5 * strike; lift = 0.5 * wind * 0.8 - 0.1 * strike; }
    else { sy = 1 + 0.35 * wind; sx = 1 - 0.2 * wind; }
  }
  P.shell.scale.set(1.9 * sx, 1.5 * sy, 1.9 * sx); P.shell.position.y = 0.75 * sy;
  P.bubbles.rotation.y = t * 0.8; P.bubbles.position.y = Math.sin(t * 2) * 0.08;
  P.arms.forEach((ar, i) => { const s = i ? 1 : -1; ar.position.set(s * (0.95 + 0.4 * strike), 0.35 + 0.3 * wind, -0.25 - 0.9 * strike); ar.scale.set(0.5, 0.5, 0.7 + 0.8 * strike); });
  m.bob.position.y = lift; m.body.scale.setScalar(m.bs);
}
