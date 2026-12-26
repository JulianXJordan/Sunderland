// =============================== big battles: crowds of 40+ on screen (Julian, Dec 25) ===============================
// Armies, hordes and wars field far larger waves at full strength (harder; every kill still pays, so the take grows with them).
// Ordinary fights are untouched. To keep a phone smooth with that many bodies:
//   • how many foes may stand at once follows the graphics setting, and an automatic brake holds new arrivals back while frames are slow;
//   • only the nearest bodies cast shadows; far ones drop their small details (eyes, motes, trinkets); full-health far foes hide their bars.
const CROWD = {
  cap: [22, 28, 34],          // foes standing at once in a big battle, Low / Medium / High
  shadowN: [6, 10, 14],       // nearest bodies that keep their shadows
  detailR: 18, barR: 14,      // metres: beyond these, small details and full-health bars are hidden
  brakeOn: 1 / 24, brakeOff: 1 / 30, brakeMin: 12, // frame time (s) that holds arrivals; never holds below 12 foes standing
  braking: false, t: 0, st: { peak: 0, held: 0, shadowOff: 0, detailOff: 0, barsOff: 0 },
};
function bigFight() { const p = G.encPack; return G.state === 'combat' && !!p && (p.enc === 'army' || p.enc === 'war'); }
function crowdCap() { return CROWD.cap[clamp(G.gfx === undefined ? 1 : G.gfx, 0, 2)]; }
// ----- larger waves -----
{
  const bw = buildSpecialWaves;
  buildSpecialWaves = function (pack) {
    const waves = bw(pack);
    if (pack.enc !== 'army' && pack.enc !== 'war') return waves;
    const rng = new RNG(hashStr(G.seed + pack.id + 'crowd')), lv = pack.level, fams = pack.fams || G.chapterInfo.fams;
    waves.forEach((l, w) => {
      const last = w === waves.length - 1;
      const want = pack.enc === 'army' ? rng.int(20, 30) + (last ? 3 : 0) : Math.min(26, 10 + Math.floor(w * 1.6) + rng.int(0, 3)) + (last ? 1 : 0);
      for (let i = l.length; i < want; i++) {
        const k = 1000 + w * 60 + i;
        if (pack.enc === 'war') { const foe = warSides(pack)[1], L = lv + Math.floor(w / 2); l.push({ hero: soldierChar(foe, k, L, 'w' + pack.id), level: L, elite: false, k, aff: null }); }
        else if (pack.npc) l.push({ hero: soldierChar(pack.fid, k, lv, 'a' + pack.id), level: lv, elite: false, k, aff: null });
        else l.push({ fam: fams[rng.int(0, 2)], level: lv, elite: false, k, aff: null });
      }
    });
    return waves;
  };
}
// ----- how many stand at once -----
{
  const lc = liveCap;
  liveCap = function () { return bigFight() ? crowdCap() : lc(); };
}
function crowdBrake(dt) {
  const ft = G._ft;
  if (ft !== undefined) { if (!CROWD.braking && ft > CROWD.brakeOn) CROWD.braking = true; else if (CROWD.braking && ft < CROWD.brakeOff) CROWD.braking = false; }
  if (!G.pulses || !G.pulses.length) return;
  const live = G.enemies.filter((e) => !e.dead).length;
  const full = bigFight() && live >= crowdCap(), slow = CROWD.braking && live >= CROWD.brakeMin;
  if (!full && !slow) return;
  // hold pulses that are about to be telegraphed (army pulses ignore liveCap in the arrival code, so they are held here too)
  for (const P of G.pulses) if (P.tele === null && P.at <= dt + 0.02) { P.at = 0.3; CROWD.st.held++; }
}

// ----- far bodies: each limb's small pieces fused into one or two meshes (fewer draw calls); swapped back when near -----
CROWD.mergeR = 16; CROWD.mats = {};
function crowdMat(lit, r, mt, side) {
  const k = (lit ? 'l' : 'b') + r + '|' + mt + '|' + side;
  return CROWD.mats[k] || (CROWD.mats[k] = lit ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r / 10, metalness: mt / 10, side }) : new THREE.MeshBasicMaterial({ vertexColors: true, side }));
}
// the mean colour of a body texture, so a fused far body keeps the tone its detail maps gave it
CROWD.tex = new Map();
function texAvg(t) {
  if (!t) return { r: 1, g: 1, b: 1 };
  if (CROWD.tex.has(t.uuid)) return CROWD.tex.get(t.uuid);
  let c = { r: 1, g: 1, b: 1 };
  try { const im = t.image; if (im && (im.width || im.data)) { const cv = document.createElement('canvas'); cv.width = cv.height = 8; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; c = { r: r / n, g: g / n, b: b / n }; if (t.encoding === THREE.sRGBEncoding) for (const k of ['r', 'g', 'b']) c[k] = Math.pow(c[k], 2.2); } } catch (e) {}
  CROWD.tex.set(t.uuid, c); return c;
}
function crowdBuild(o) {
  const out = { merged: [], src: [] }, B = new Map(), det = new Set(o._crDet || []);
  o.mesh.updateMatrixWorld(true);
  o.mesh.traverse((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.children.length || !m.visible || det.has(m) || !m.parent) return;
    const M = m.material, g = m.geometry;
    if (!M || Array.isArray(M) || M.transparent || M.alphaMap || M.envMap || M.wireframe || M.userData.crowd) return;
    if (!g || !g.attributes || !g.attributes.position || !g.attributes.normal || g.morphAttributes && Object.keys(g.morphAttributes).length) return;
    const lit = M.type === 'MeshStandardMaterial' || M.type === 'MeshLambertMaterial' || M.type === 'MeshPhongMaterial', basic = M.type === 'MeshBasicMaterial';
    if (!lit && !basic) return;
    if (lit && M.emissive && (M.emissive.r + M.emissive.g + M.emissive.b) * (M.emissiveIntensity === undefined ? 1 : M.emissiveIntensity) > 0.05) return; // glowing parts stay themselves
    const met = lit && (M.metalness || 0) > 0.2, k = m.parent.uuid + '|' + (lit ? (met ? 'm' : 'l') : 'b');
    if (!B.has(k)) B.set(k, { parent: m.parent, lit, met, rs: 0, ms: 0, list: [] });
    const b = B.get(k); b.rs += M.roughness === undefined ? 0.8 : M.roughness; b.ms += M.metalness || 0;
    B.get(k).list.push(m);
  });
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const b of B.values()) {
    if (b.list.length < 2) continue;
    let tot = 0; for (const m of b.list) tot += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    const P = new Float32Array(tot * 3), N = new Float32Array(tot * 3), C = new Float32Array(tot * 3); let w = 0, okAll = true;
    for (const m of b.list) {
      m.updateMatrix(); const mx = m.matrix; nm.getNormalMatrix(mx); const flip = mx.determinant() < 0;
      const g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, ca = m.material.vertexColors && g.attributes.color, ix = g.index, cnt = ix ? ix.count : pa.count, c1 = m.material.color || { r: 1, g: 1, b: 1 }, ta = texAvg(m.material.map), col = { r: c1.r * ta.r, g: c1.g * ta.g, b: c1.b * ta.b };
      for (let t = 0; t < cnt; t++) {
        const tt = flip ? t - (t % 3) + (2 - (t % 3)) : t, i = ix ? ix.getX(tt) : tt;
        v.fromBufferAttribute(pa, i).applyMatrix4(mx); n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
        if (!isFinite(v.x + v.y + v.z)) { okAll = false; break; }
        P[w * 3] = v.x; P[w * 3 + 1] = v.y; P[w * 3 + 2] = v.z; N[w * 3] = n.x || 0; N[w * 3 + 1] = n.y || 0; N[w * 3 + 2] = n.z || 1;
        C[w * 3] = col.r * (ca ? ca.getX(i) : 1); C[w * 3 + 1] = col.g * (ca ? ca.getY(i) : 1); C[w * 3 + 2] = col.b * (ca ? ca.getZ(i) : 1); w++;
      }
      if (!okAll) break;
    }
    if (!okAll) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere();
    const nb = b.list.length, MM = crowdMat(b.lit, Math.round(b.rs / nb * 5) * 2, Math.round(b.ms / nb * 5) * 2, THREE.DoubleSide); MM.userData.crowd = true;
    const mm = new THREE.Mesh(g, MM); mm.visible = false; mm.castShadow = false; mm.receiveShadow = false; mm.userData.noShadow = true; mm.userData.crowd = true;
    b.parent.add(mm); out.merged.push(mm); for (const m of b.list) out.src.push(m);
  }
  return out;
}
function crowdFar(o, far) {
  const m = o.m, rc = m && m._rc && m._rc.on ? m._rc : null;
  if (far && rc) far = false;                    // a realistic body is near and drawn by the character system
  if (far === !!o._crM) return;
  if (far) {
    if (!o._crB) { o._crB = crowdBuild(o); CROWD.built++; CROWD.st.built = (CROWD.st.built || 0) + 1; }
    const B = o._crB; if (!B.merged.length) return;
    for (const s of B.src) if (s.visible) { s.visible = false; s.userData.crM = true; }
    for (const q of B.merged) q.visible = true; o._crM = true;
  } else {
    const B = o._crB; o._crM = false; if (!B) return;
    for (const q of B.merged) { q.visible = false; if (rc && rc.hid) { const i = rc.hid.indexOf(q); if (i >= 0) rc.hid.splice(i, 1); } }
    for (const s of B.src) if (s.userData.crM) { delete s.userData.crM; if (rc && rc.hid) rc.hid.push(s); else s.visible = true; }
  }
}
function crowdRelease(o) { try { crowdFar(o, false); } catch (e) {} }
// ----- cheaper bodies in a crowd -----
function crowdBodies() {
  const L = G.enemies.filter((e) => !e.dead && e.mesh).concat(G.allies.filter((a) => a.temp && !a.dead && a.mesh));
  const on = L.length > 16 || bigFight(), cam = G.camera && G.camera.position;
  if (!cam) return;
  const q = clamp(G.gfx === undefined ? 1 : G.gfx, 0, 2);
  const d2 = (o) => (o.pos.x - cam.x) ** 2 + (o.pos.z - cam.z) ** 2;
  const sorted = L.map((o) => [d2(o), o]).sort((a, b) => a[0] - b[0]);
  let sOff = 0, dOff = 0, bOff = 0; CROWD.built = 0; // at most six new fusions per tick
  for (const e of G.enemies.concat(G.allies)) if (e._crM && (e.dead || e.down)) crowdRelease(e);
  sorted.forEach(([dd, o], i) => { try {
    // shadows: the nearest few only
    const sh = !on || i < CROWD.shadowN[q];
    if (o._crSh !== sh) { o._crSh = sh; o.mesh.traverse((m) => { if (!m.isMesh) return; if (sh) { if (m.userData.crNo) { delete m.userData.crNo; delete m.userData.noShadow; m.castShadow = true; } } else if (!m.userData.noShadow) { m.userData.noShadow = m.userData.crNo = true; m.castShadow = false; } }); }
    if (!sh) sOff++;
    // small details: hidden far away
    if (!o._crDet) { o._crDet = []; if (o.mesh.updateMatrixWorld) o.mesh.updateMatrixWorld(true); const sc = new THREE.Vector3(); o.mesh.traverse((m) => { if (!m.isMesh || !m.geometry) return; const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); m.getWorldScale(sc); const r = (g.boundingSphere ? g.boundingSphere.radius : 1) * Math.max(sc.x, sc.y, sc.z); if (isFinite(r) && r < 0.09) o._crDet.push(m); }); }
    const far = on && dd > CROWD.detailR * CROWD.detailR;
    if (far) { for (const m of o._crDet) if (m.visible) { m.visible = false; m.userData.crHid = true; } dOff++; }
    else if (o._crFar) for (const m of o._crDet) if (m.userData.crHid) { m.visible = true; delete m.userData.crHid; }
    o._crFar = far;
    if (CROWD.built < 6 || o._crB) crowdFar(o, on && dd > CROWD.mergeR * CROWD.mergeR && !o.down && !(o.arrive > 0));
    // health bars: full-health foes far away hide theirs
    if (o.bar && o.team !== 'p' && o.kind !== 'ally') {
      const hide = on && o.hp >= o.maxHp && dd > CROWD.barR * CROWD.barR;
      if (hide && o.bar.visible) { o.bar.visible = false; o._crBar = true; }
      else if (!hide && o._crBar) { o.bar.visible = o.mesh.visible; o._crBar = false; }
      if (o._crBar) bOff++;
    }
  } catch (e) { if (G.dbg) console.log('crowd body', e && e.message); } });
  CROWD.st.shadowOff = sOff; CROWD.st.detailOff = dOff; CROWD.st.barsOff = bOff;
  CROWD.st.peak = Math.max(CROWD.st.peak, L.length + G.allies.filter((a) => !a.temp && !a.dead).length + 1);
}
{
  const uc = updateCombat;
  updateCombat = function (dt) {
    try { if (G.state === 'combat') crowdBrake(dt); } catch (e) { if (G.dbg) console.log(e); }
    uc.apply(this, arguments);
    CROWD.t -= dt; if (CROWD.t > 0 || G.state !== 'combat') return; CROWD.t = 0.25;
    try { crowdBodies(); } catch (e) { if (G.dbg) console.log(e); }
  };
}
