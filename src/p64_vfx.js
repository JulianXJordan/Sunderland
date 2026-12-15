// ---------- spell and missile effects: shaped projectiles, element trails, element impacts ----------
const VFXC = { // core / body / glow colours per element
  fire: ['#fff2b0', '#ff7a2e', '#ffb040'], frost: ['#ffffff', '#9ae0ff', '#d8f4ff'], storm: ['#ffffff', '#8ab8ff', '#e0ecff'], earth: ['#c8a878', '#7a5a3a', '#a88a5a'],
  shadow: ['#1a1020', '#7a3ac8', '#b07aff'], radiant: ['#ffffff', '#ffd860', '#fff2b0'], venom: ['#e8ffb0', '#7ad83a', '#b8ff6a'], blood: ['#ff8a8a', '#a8141e', '#e03a3a'],
  void: ['#0a0612', '#9a5aff', '#d0b0ff'], tide: ['#e8ffff', '#3aa8d8', '#9ae8ff'], steel: ['#ffffff', '#c8d0d8', '#e8eef4'],
};
const VMAT = {};
function vmat(col, op, add) { const k = col + '|' + (op || 1) + '|' + (add ? 1 : 0); if (VMAT[k]) return VMAT[k]; const o = { color: hexInt(col), transparent: (op || 1) < 1 || !!add, opacity: op || 1, depthWrite: !add && (op || 1) >= 1 }; if (add && THREE.AdditiveBlending !== undefined) o.blending = THREE.AdditiveBlending; return (VMAT[k] = new THREE.MeshBasicMaterial(o)); }
function vmesh(geo, col, sx, sy, sz, x, y, z, op, add) { const m = new THREE.Mesh(geo, vmat(col, op, add)); m.scale.set(sx, sy, sz); m.position.set(x || 0, y || 0, z || 0); return m; }
// ----- particles -----
G.vfx = [];
function vpart(m, o) {
  if (G.vfx.length > 420) { const old = G.vfx.shift(); G.fxGroup.remove(old.m); if (old.own && old.m.material.dispose) old.m.material.dispose(); }
  if (o.fadeOp) { const mo = { color: hexInt(o.col), transparent: true, opacity: o.fadeOp, depthWrite: false }; if (o.add && THREE.AdditiveBlending !== undefined) mo.blending = THREE.AdditiveBlending; m.material = new THREE.MeshBasicMaterial(mo); o.own = true; }
  G.fxGroup.add(m); G.vfx.push(Object.assign({ m, vx: 0, vy: 0, vz: 0, grav: 0, life: 0.5, max: 0.5, spin: 0, grow: 0, s0: m.scale.x, sy0: m.scale.y, sz0: m.scale.z, shrink: true, drag: 0 }, o, { max: o.life || 0.5 }));
}
function tickVfx(dt) {
  for (let i = G.vfx.length - 1; i >= 0; i--) {
    const f = G.vfx[i]; f.life -= dt; const k = Math.max(0, f.life / f.max), m = f.m;
    if (f.drag) { const d = Math.max(0, 1 - f.drag * dt); f.vx *= d; f.vy *= d; f.vz *= d; }
    f.vy -= f.grav * dt; m.position.x += f.vx * dt; m.position.y += f.vy * dt; m.position.z += f.vz * dt;
    if (f.spin) { m.rotation.x += f.spin * dt; m.rotation.y += f.spin * 0.7 * dt; }
    const g = 1 + f.grow * (1 - k), sh = f.shrink ? (f.grow ? 1 : k) : 1;
    m.scale.set(f.s0 * g * sh, f.sy0 * g * sh, f.sz0 * g * sh);
    if (f.fadeOp) m.material.opacity = Math.max(0.02, f.fadeOp * k);
    if (f.life <= 0) { G.fxGroup.remove(m); if (f.own && m.material.dispose) m.material.dispose(); G.vfx.splice(i, 1); }
  }
}
{ const uf = updateFx; updateFx = function (dt) { uf(dt); if (G.vfx.length) tickVfx(dt); }; }
const vrnd = (a, b) => a + Math.random() * (b - a);
function spray(pos, n, o) { // o: geo, col, s, sp, up, grav, life, spin, add, op
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, u = vrnd(o.uMin === undefined ? -0.2 : o.uMin, 1), sp = (o.sp || 5) * vrnd(0.4, 1.1), s = (o.s || 0.1) * vrnd(0.6, 1.3);
    const m = vmesh(o.geo || GEO.ico, o.col, s * (o.sx || 1), s * (o.sy || 1), s * (o.sz || 1), pos.x + vrnd(-0.1, 0.1), pos.y + vrnd(-0.1, 0.1), pos.z + vrnd(-0.1, 0.1), o.op || 1, o.add);
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    vpart(m, { vx: Math.cos(a) * sp * Math.sqrt(1 - Math.min(1, u * u) * 0.5), vy: u * sp * (o.up || 0.8) + (o.lift || 0), vz: Math.sin(a) * sp * Math.sqrt(1 - Math.min(1, u * u) * 0.5), grav: o.grav === undefined ? 10 : o.grav, life: (o.life || 0.5) * vrnd(0.7, 1.2), spin: o.spin || 0, drag: o.drag || 0, grow: o.grow || 0, shrink: o.shrink !== false, fadeOp: o.fade ? o.op || 1 : 0, col: o.col, add: o.add });
  }
}
function flash(pos, col, r, life) { r *= 0.6; const m = vmesh(GEO.fsph || GEO.sph, col, r, r, r, pos.x, pos.y, pos.z, 0.5, true); vpart(m, { life: life || 0.2, grow: 1.2, shrink: false, fadeOp: 0.5, col, add: true }); }
function puffs(pos, n, col, s, life, rise, op) { spray(pos, n, { geo: GEO.fsph || GEO.sph, col, s, sp: 1.2, up: 0.4, lift: rise || 0.8, grav: 0, life: life || 0.9, grow: 1.5, shrink: false, fade: true, op: op || 0.55, drag: 2 }); }
function bolt(a, b, col, life, w) { // a jagged lightning line from a to b
  const n = 6; let px = a.x, py = a.y, pz = a.z;
  for (let i = 1; i <= n; i++) {
    const t = i / n, j = i < n ? 0.35 : 0, x = lerp(a.x, b.x, t) + vrnd(-j, j), y = lerp(a.y, b.y, t) + vrnd(-j, j), z = lerp(a.z, b.z, t) + vrnd(-j, j);
    const L = Math.hypot(x - px, y - py, z - pz) || 0.01, m = vmesh(GEO.box, col, w || 0.06, w || 0.06, L, (px + x) / 2, (py + y) / 2, (pz + z) / 2, 0.95, true);
    if (m.lookAt) m.lookAt(x, y, z); vpart(m, { life: life || 0.14, shrink: false, fadeOp: 0.95, col, add: true });
    px = x; py = y; pz = z;
  }
}
// ----- impacts -----
function impactFx(el, pos, big, kind) {
  const C = VFXC[el] || VFXC.steel, k = big ? 1.8 : 1, g = { x: pos.x, y: Math.max(pos.y, groundY(pos.x, pos.z) + 0.2), z: pos.z };
  if (kind === 'arrow' || kind === 'knife' || kind === 'bolt') { spray(g, 6, { geo: GEO.box, col: '#ffe8b0', s: 0.05, sz: 3, sp: 6, grav: 12, life: 0.25, add: true }); spray(g, 4, { geo: GEO.box, col: '#8a6a4a', s: 0.06, sp: 3, grav: 14, life: 0.5 }); return; }
  if (kind === 'ball') { flash(g, '#ffd080', 0.9 * k); spray(g, 10, { geo: GEO.dod || GEO.ico, col: '#5a4a3a', s: 0.16, sp: 7, grav: 18, life: 0.7, spin: 8 }); puffs(g, 6, '#6a6460', 0.6, 1.2, 1.2, 0.6); return; }
  flash(g, C[2], 0.6 * k);
  switch (el) {
    case 'fire': spray(g, 12 * k, { col: C[2], s: 0.1, sp: 5, grav: -1.5, life: 0.7, add: true }); spray(g, 6 * k, { geo: GEO.cone, col: C[1], s: 0.25, sy: 2, sp: 1, up: 1, lift: 2, grav: 0, life: 0.35, add: true, op: 0.85, fade: true }); puffs(g, 3 * k, '#3a3430', 0.4, 1.1, 1.4); break;
    case 'frost': spray(g, 12 * k, { geo: GEO.cone4, col: C[1], s: 0.1, sy: 2.6, sp: 6, grav: 12, life: 0.7, spin: 9 }); puffs(g, 3 * k, '#e8f8ff', 0.4, 0.8, 0.4, 0.45); break;
    case 'storm': for (let i = 0; i < 5 * k; i++) { const a = Math.random() * TAU, r = vrnd(1, 2.4) * k; bolt(g, { x: g.x + Math.cos(a) * r, y: g.y + vrnd(-0.4, 1.2), z: g.z + Math.sin(a) * r }, C[1], 0.16); } spray(g, 10, { geo: GEO.box, col: C[0], s: 0.04, sz: 3, sp: 9, grav: 6, life: 0.3, add: true }); break;
    case 'earth': spray(g, 9 * k, { geo: GEO.dod || GEO.ico, col: C[1], s: 0.18, sp: 6, up: 1.2, grav: 20, life: 0.8, spin: 6 }); puffs(g, 4 * k, C[2], 0.5, 1, 0.5, 0.5); break;
    case 'shadow': case 'void': { const m = vmesh(GEO.fsph || GEO.sph, C[0], 1.4 * k, 1.4 * k, 1.4 * k, g.x, g.y, g.z, 0.8); vpart(m, { life: 0.35, shrink: true, fadeOp: 0.8, col: C[0] }); spray(g, 10 * k, { col: C[2], s: 0.09, sp: 4, grav: -1, life: 0.6, add: true, drag: 3 }); if (el === 'void') fxRing(g, 2.2 * k, hexInt(C[1]), 0.4); break; }
    case 'radiant': { const p = vmesh(GEO.cyl8, C[1], 0.7 * k, 6, 0.7 * k, g.x, g.y + 2.5, g.z, 0.55, true); vpart(p, { life: 0.4, shrink: false, fadeOp: 0.55, col: C[1], add: true }); spray(g, 12 * k, { geo: GEO.cone4, col: C[0], s: 0.07, sy: 2, sp: 2, up: 1, lift: 3, grav: 0, life: 0.8, add: true }); break; }
    case 'venom': puffs(g, 5 * k, C[1], 0.6, 1.4, 0.3, 0.45); spray(g, 8 * k, { col: C[1], s: 0.09, sp: 4, grav: 12, life: 0.6 }); break;
    case 'blood': spray(g, 14 * k, { col: C[1], s: 0.08, sy: 1.4, sp: 5, grav: 16, life: 0.6 }); break;
    case 'tide': spray(g, 14 * k, { col: C[2], s: 0.09, sp: 4, up: 1.4, lift: 2, grav: 14, life: 0.7, op: 0.8 }); fxRing(g, 1.6 * k, hexInt(C[1]), 0.4); break;
    default: spray(g, 10 * k, { geo: GEO.box, col: '#ffe8b0', s: 0.05, sz: 3, sp: 8, grav: 10, life: 0.3, add: true });
  }
}
// ----- projectile bodies (forward is +z) -----
function projModel(el, kind, s) {
  const g = new THREE.Group(), C = VFXC[el] || VFXC.steel, ud = g.userData;
  if (kind === 'arrow' || kind === 'bolt') {
    const L = kind === 'bolt' ? 0.7 : 1.0, w = kind === 'bolt' ? 0.035 : 0.025;
    g.add(vmesh(GEO.cyl8, '#c8b088', w, L, w, 0, 0, 0), vmesh(GEO.cone4, '#d8dce4', 0.07, 0.16, 0.07, 0, 0, L / 2 + 0.06));
    g.children[0].rotation.x = Math.PI / 2; g.children[1].rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const f = vmesh(GEO.box, i ? '#e8e0d0' : '#c43a3a', 0.008, 0.07, 0.18, 0, 0, -L / 2 + 0.1); f.rotation.z = (i / 3) * Math.PI; g.add(f); }
    if (el && el !== 'steel') { g.add(vmesh(GEO.fsph || GEO.sph, C[2], 0.16, 0.16, 0.3, 0, 0, L / 2, 0.6, true)); ud.glow = true; }
    return g;
  }
  if (kind === 'knife') { const b = vmesh(GEO.box, '#e0e6ec', 0.06, 0.012, 0.3, 0, 0, 0.08), h = vmesh(GEO.box, '#4a3326', 0.05, 0.03, 0.14, 0, 0, -0.14); g.add(b, h); ud.spinZ = 20; return g; }
  if (kind === 'ball') { g.add(vmesh(GEO.fsph || GEO.sph, '#2a2a2e', 0.32, 0.32, 0.32)); ud.smoke = true; return g; }
  if (kind === 'flask') { g.add(vmesh(GEO.fsph || GEO.sph, C[1], 0.26, 0.26, 0.26, 0, 0, 0, 0.85), vmesh(GEO.cyl8, '#6a4a30', 0.08, 0.14, 0.08, 0, 0.17, 0)); ud.tumble = 8; return g; }
  const S = s || 0.3;
  switch (el) {
    case 'fire':
      g.add(vmesh(GEO.fsph || GEO.sph, C[0], S * 0.7, S * 0.7, S * 0.7, 0, 0, 0, 1, true), vmesh(GEO.ico, C[1], S * 1.1, S * 1.1, S * 1.1, 0, 0, 0, 0.75, true));
      { const t1 = vmesh(GEO.cone, C[1], S * 1.0, S * 3.2, S * 1.0, 0, 0, -S * 1.5, 0.6, true), t2 = vmesh(GEO.cone, C[2], S * 0.55, S * 2.2, S * 0.55, 0, 0, -S * 1.0, 0.8, true); t1.rotation.x = -Math.PI / 2; t2.rotation.x = -Math.PI / 2; g.add(t1, t2); ud.flick = [t1, t2, g.children[1]]; }
      break;
    case 'frost': {
      const c = vmesh(GEO.cone4, C[1], S * 0.8, S * 2.8, S * 0.8, 0, 0, 0, 0.92); c.rotation.x = Math.PI / 2; g.add(c);
      for (const [x, y] of [[0.5, 0.3], [-0.45, -0.25], [0.1, -0.5]]) { const b = vmesh(GEO.cone4, C[2], S * 0.35, S * 1.2, S * 0.35, x * S, y * S, -S * 0.4, 0.9); b.rotation.x = Math.PI / 2; g.add(b); }
      g.add(vmesh(GEO.fsph || GEO.sph, C[0], S * 0.45, S * 0.45, S * 0.45, 0, 0, S * 0.3, 0.9, true)); ud.spinZ = 4; break;
    }
    case 'storm': g.add(vmesh(GEO.ico, C[0], S * 0.75, S * 0.75, S * 0.75, 0, 0, 0, 1, true), vmesh(GEO.fsph || GEO.sph, C[1], S * 1.4, S * 1.4, S * 1.4, 0, 0, 0, 0.35, true)); ud.arcs = S; break;
    case 'earth': g.add(vmesh(GEO.dod || GEO.ico, C[1], S * 1.2, S * 1.0, S * 1.1)); for (let i = 0; i < 3; i++) g.add(vmesh(GEO.ico, C[2], S * 0.35, S * 0.35, S * 0.35, vrnd(-0.7, 0.7) * S, vrnd(-0.7, 0.7) * S, -S * (0.8 + i * 0.3))); ud.tumble = 6; break;
    case 'shadow': case 'void': {
      g.add(vmesh(GEO.fsph || GEO.sph, C[0], S * 0.8, S * 0.8, S * 0.8));
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(S * 0.75, S * 0.08, 5, 16), vmat(C[1], 0.85, true)); g.add(r1);
      const r2 = el === 'void' ? new THREE.Mesh(new THREE.TorusGeometry(S * 0.95, S * 0.05, 5, 16), vmat(C[2], 0.7, true)) : null; if (r2) { r2.rotation.x = Math.PI / 2; g.add(r2); }
      const t = vmesh(GEO.cone, C[1], S * 0.9, S * 2.4, S * 0.9, 0, 0, -S * 1.2, 0.4, true); t.rotation.x = -Math.PI / 2; g.add(t); ud.rings = [r1, r2].filter(Boolean); break;
    }
    case 'radiant': { const sp = vmesh(GEO.cone, C[0], S * 0.35, S * 3.4, S * 0.35, 0, 0, 0, 1, true); sp.rotation.x = Math.PI / 2; g.add(sp); g.add(vmesh(GEO.fsph || GEO.sph, C[1], S * 0.9, S * 0.9, S * 1.6, 0, 0, -S * 0.2, 0.45, true)); const h = new THREE.Mesh(new THREE.TorusGeometry(S * 0.6, S * 0.05, 4, 18), vmat(C[1], 0.9, true)); g.add(h); ud.rings = [h]; break; }
    case 'venom': g.add(vmesh(GEO.fsph || GEO.sph, C[1], S * 1.0, S * 0.9, S * 1.15, 0, 0, 0, 0.9), vmesh(GEO.fsph || GEO.sph, C[0], S * 0.5, S * 0.5, S * 0.5, 0.1 * S, 0.1 * S, 0.25 * S, 0.8, true)); ud.wobble = true; break;
    case 'blood': { g.add(vmesh(GEO.fsph || GEO.sph, C[1], S * 0.8, S * 0.8, S * 0.8)); const t = vmesh(GEO.cone, C[2], S * 0.75, S * 1.8, S * 0.75, 0, 0, -S * 0.9, 0.85); t.rotation.x = -Math.PI / 2; g.add(t); break; }
    case 'tide': { g.add(vmesh(GEO.fsph || GEO.sph, C[1], S * 1.0, S * 1.0, S * 1.0, 0, 0, 0, 0.75), vmesh(GEO.fsph || GEO.sph, C[0], S * 0.45, S * 0.45, S * 0.45, 0, 0, 0, 0.9, true)); const r = new THREE.Mesh(new THREE.TorusGeometry(S * 0.75, S * 0.07, 4, 16), vmat(C[2], 0.8, true)); g.add(r); ud.rings = [r]; break; }
    default: { const b1 = vmesh(GEO.box, C[1], S * 1.6, S * 0.12, S * 0.3), b2 = vmesh(GEO.box, C[1], S * 0.3, S * 0.12, S * 1.6); g.add(b1, b2, vmesh(GEO.fsph || GEO.sph, C[0], S * 0.4, S * 0.4, S * 0.4, 0, 0, 0, 0.9, true)); ud.spinY = 18; }
  }
  return g;
}
const TRAIL_TILE = { fire: 0, frost: 2, storm: 3, earth: 4, shadow: 5, radiant: 6, venom: 7, blood: 8, void: 9, tide: 10, steel: 11 };
{
  const sh = shoot;
  shoot = function (c, origin, dir, o) {
    const n = G.proj.length; sh(c, origin, dir, o);
    const p = G.proj[n]; if (!p || !p.m) return;
    const src = c && c.ch, wt = src && typeof wtype === 'function' ? WPN[wtype(src)] : null;
    let kind = o.vkind || null;
    if (!kind && !o.sk && wt) kind = wt.proj === 'knife' ? 'knife' : wt.proj === 'bolt' ? 'bolt' : wt.proj === 'ball' ? 'ball' : wt.kind === 'ranged' ? 'arrow' : wt.kind === 'throw' ? 'flask' : null;
    try {
      const g = projModel(p.el, kind, (o.size || 0.3) * (kind ? 1 : 1.25)); g.position.copy(p.m.position);
      G.fxGroup.remove(p.m); p.m = g; G.fxGroup.add(g); p.vkind = kind;
      if (g.lookAt) g.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
    } catch (e) {}
  };
  const upj = updateProj;
  updateProj = function (dt) {
    const before = G.proj.slice();
    upj(dt);
    if (before.length !== G.proj.length) { const now = new Set(G.proj); for (const p of before) if (!now.has(p)) { if (p.hit.size || p.aoe || p.life > 0) impactFx(p.el, { x: p.x, y: p.y, z: p.z }, !!p.aoe, p.vkind); } }
    for (const p of G.proj) {
      const m = p.m, ud = m.userData || {};
      if (m.lookAt && (p.grav || p.home)) m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz);
      if (ud.spinZ && m.children[0]) for (const ch of m.children) ch.rotation.z += ud.spinZ * dt;
      if (ud.spinY) for (const ch of m.children) ch.rotation.y += ud.spinY * dt;
      if (ud.tumble) { m.rotation.x += ud.tumble * dt; }
      if (ud.flick) ud.flick.forEach((f, i) => { const k = 1 + Math.sin(G.time * 30 + i * 2) * 0.15; f.scale.y = f.userData.sy || (f.userData.sy = f.scale.y); f.scale.y = f.userData.sy * k; });
      if (ud.rings) ud.rings.forEach((r, i) => { r.rotation.y += dt * (6 + i * 3); r.rotation.x += dt * 4; });
      if (ud.wobble) { const k = 1 + Math.sin(G.time * 18) * 0.12; m.scale.set(k, 2 - k, 1); }
      p.vt = (p.vt || 0) - dt;
      if (p.vt <= 0) {
        p.vt = p.vkind === 'arrow' || p.vkind === 'bolt' || p.vkind === 'knife' ? 0.05 : 0.03;
        const pos = { x: p.x, y: p.y, z: p.z };
        if (p.vkind === 'ball') puffs(pos, 1, '#7a7470', 0.25, 0.7, 0.4, 0.5);
        else if (p.vkind === 'arrow' || p.vkind === 'bolt' || p.vkind === 'knife') { if (m.userData.glow) spray(pos, 1, { col: (VFXC[p.el] || VFXC.steel)[2], s: 0.07, sp: 0.3, grav: 0, life: 0.3, add: true }); }
        else {
          const C = VFXC[p.el] || VFXC.steel;
          if (typeof fxSprite === 'function') fxSprite({ x: p.x, y: p.y, z: p.z }, TRAIL_TILE[p.el] || 0, hexInt(C[1]), 0.9 + (p.aoe ? 0.5 : 0), 0.28);
          spray(pos, 1, { col: C[2], s: 0.08, sp: 0.6, grav: p.el === 'fire' ? -2 : p.el === 'earth' ? 6 : 0, life: 0.35, add: p.el !== 'earth' && p.el !== 'blood' });
          if (ud.arcs && Math.random() < 0.6) { const a = Math.random() * TAU, r = ud.arcs * 2.2; bolt(pos, { x: p.x + Math.cos(a) * r, y: p.y + vrnd(-r, r), z: p.z + Math.sin(a) * r }, VFXC.storm[1], 0.08, 0.04); }
        }
      }
    }
  };
  const ex = explode;
  explode = function (p, x, y, z) { ex(p, x, y, z); impactFx(p.el, { x, y, z }, true, p.vkind); };
  // generic bursts become glowing shards instead of cubes
  const fb = fxBurst;
  fxBurst = function (pos, color, n, speed) { spray(pos, Math.max(1, Math.round((n || 8) * 0.8)), { col: '#' + (color >>> 0).toString(16).padStart(6, '0'), s: 0.1, sp: speed || 5, grav: 12, life: 0.55, add: true }); };
  // beams get a bright core and a soft glow; storm beams crackle
  const fbm = fxBeam;
  fxBeam = function (a, b, color) {
    const hex = '#' + (color >>> 0).toString(16).padStart(6, '0');
    if (hex === EL.storm.c.toLowerCase()) { bolt(a, b, hex, 0.18, 0.07); bolt(a, b, '#ffffff', 0.12, 0.03); return; }
    fbm(a, b, color);
    const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 0.1, m = vmesh(GEO.cyl8, hex, 0.42, len, 0.42, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 0.35, true);
    if (m.lookAt && m.rotateX) { m.lookAt(b.x, b.y, b.z); m.rotateX(Math.PI / 2); } vpart(m, { life: 0.2, shrink: false, fadeOp: 0.35, col: hex, add: true });
  };
}
