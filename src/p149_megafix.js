// =============================== Addendum 13 step 1: the mega-test repair list — the hero's own form, all twenty forms, the transform hunt, tome sources, honest cover, the potion faucet ===============================
// ---- §2.2 the form table: twenty elements, each its own name; the nine new ones ride existing body plans (recipe variations, no new plans) ----
const FORM13 = {
  arcane: ['beast', 'Rune Chimera', { sc: 1.05, glow: 1 }], sonic: ['wisp', 'Howling Banshee', { sc: 1.1, glow: 1 }], lunar: ['beast', 'Moon Stag', { sc: 1.05, pale: 1 }],
  spirit: ['humanoid', 'Pale Revenant', { sc: 1.15, pale: 1 }], acid: ['serpent', 'Vitriol Wyrm', { sc: 1.05, glow: 1 }], gravity: ['brute', 'Fallen Colossus', { sc: 1.15 }],
  bone: ['brute', 'Walking Ossuary', { sc: 1.0, bone: 1 }], ash: ['wisp', 'Cinder Wraith', { sc: 1.05 }], dream: ['avian', 'Dream Moth', { sc: 1.1, glow: 1 }],
};
const FORM_EL_NAME = {}; // element → its own form name
function formNameOf(el) { if (FORM_EL_NAME[el]) return FORM_EL_NAME[el]; return FORM_NAME[FORM_SHAPE[el] || 'beast'] || 'Dire Beast'; }
{
  for (const el in FORM13) { const [plan, name] = FORM13[el]; if (!FORM_SHAPE[el]) FORM_SHAPE[el] = plan; FORM_EL_NAME[el] = name; }
  // the original eleven keep their names; frost/blood/shadow share the Dire Beast as before, the new nine never borrow
  const fm = formModel;
  formModel = function (c) {
    const el = c.formEl || 'blood', R = FORM13[el];
    if (!R) return fm.apply(this, arguments);
    const S = MSTAT[R[0]], X = R[2], col = X.bone ? '#e4dcc8' : X.pale ? shade(EL[el].c, 1.35) : shade(EL[el].c, 0.45);
    const fam = { id: 'form', name: R[1], shape: R[0], el, col, acc: EL[el].c, hp: S.hp, dmg: S.dmg, spd: S.spd, sc: S.sc * 1.25 * (X.sc || 1), seed: hashStr(c.name || 'x') % 100000 + 11 };
    return buildMonster(fam, 1.15, new RNG(fam.seed));
  };
}
// names everywhere read the element, never the shape: banner, companion float text, the cinematic line
{
  const sf = startForm;
  startForm = function (c, sk) {
    const r = sf.apply(this, arguments);
    try {
      if (!G.canonWorld && c === G.P) heroFormOn(sk.el);
    } catch (e) {}
    return r;
  };
  const ef = endForm;
  endForm = function (c) { try { if (c === G.P) heroFormOff(); } catch (e) {} return ef.apply(this, arguments); };
}
// ---- §2.1 the hero visibly becomes the form: in first person the form's own limbs replace the weapon in view (the mount-view precedent) ----
function formViewParts(el) {
  const plan = FORM_SHAPE[el] || 'beast', c = hexInt(EL[el].c), d = hexInt(shade(EL[el].c, 0.45)), g = new THREE.Group();
  const add = (geo, col, sx, sy, sz, x, y, z, rx, rz, glow) => { const o = mkMesh(geo, col, sx, sy, sz, x, y, z, null, glow || null); if (rx) o.rotation.x = rx; if (rz) o.rotation.z = rz; g.add(o); return o; };
  for (const s of [-1, 1]) {
    if (plan === 'brute' || plan === 'humanoid') { add(GEO.cyl8, d, 0.22, 0.7, 0.22, s * 0.48, -0.42, -0.62, -1.1, s * 0.25); add(GEO.box, d, 0.3, 0.26, 0.3, s * 0.52, -0.2, -0.95, 0, 0); for (let k = 0; k < 3; k++) add(GEO.cone, c, 0.05, 0.12, 0.05, s * 0.44 + k * 0.06 * s, -0.12, -1.08, -1.4, 0, c); }
    else if (plan === 'avian') { add(GEO.box, d, 0.05, 0.9, 0.5, s * 0.78, -0.1, -0.7, 0, s * 0.9); for (let k = 0; k < 4; k++) add(GEO.box, c, 0.02, 0.36, 0.12, s * (0.62 + k * 0.1), -0.32 + k * 0.08, -0.72 - k * 0.04, 0, s * 1.1, c); }
    else if (plan === 'serpent') { for (let k = 0; k < 4; k++) add(GEO.sph2, k % 2 ? c : d, 0.26 - k * 0.03, 0.2, 0.3, s * (0.62 - k * 0.04), -0.48 + k * 0.05, -0.5 - k * 0.22); add(GEO.cone, '#f0ecd8', 0.04, 0.2, 0.04, s * 0.14, -0.2, -0.95, -2.6, 0); }
    else if (plan === 'wisp') { for (let k = 0; k < 5; k++) add(GEO.sph2, c, 0.08, 0.32, 0.08, s * (0.4 + k * 0.08), -0.36 + k * 0.03, -0.7 - k * 0.06, -0.6, s * (0.4 + k * 0.15), c); }
    else { add(GEO.cyl8, d, 0.17, 0.62, 0.17, s * 0.44, -0.4, -0.66, -1.2, s * 0.2); for (let k = 0; k < 3; k++) add(GEO.cone, '#f0ecd8', 0.035, 0.18, 0.035, s * (0.38 + k * 0.05), -0.16, -1.04, -1.7, 0); }
  }
  return g;
}
function heroFormOn(el) {
  heroFormOff();
  const P = G.P; P.formEl = el;
  try { const v = formViewParts(el); G.camera.add(v); P._formView = v; if (G.vm) G.vm.visible = false; } catch (e) {}
}
function heroFormOff() {
  const P = G.P; if (!P) return;
  if (P._formWorld) { const g = P._formWorld.g; if (g.parent) g.parent.remove(g); P._formWorld = null; }
  if (P._formView) { if (P._formView.parent) P._formView.parent.remove(P._formView); P._formView = null; if (G.vm && !G.mountView) G.vm.visible = true; }
  try { document.body.classList.remove('beastform'); } catch (e) {}
}
{ // the form's limbs breathe with the fight; leaving the arena ends the form cleanly
  const uc = updateCombat;
  updateCombat = function (dt) {
    uc(dt);
    try { const P = G.P; if (P && P._formView) { const t = G.time * 3; P._formView.position.y = Math.sin(t) * 0.02 - (P.swing > 0 ? 0.05 : 0); } } catch (e) {}
  };
  const la = leaveArena;
  leaveArena = function () { try { heroFormOff(); } catch (e) {} return la.apply(this, arguments); };
}
// ---- §2.3 the hunt: transform enters the Insight and tome pools at weight 0.5, for the archetypes the fantasy belongs to ----
const TRANSFORM_W = { martial: 2, nature: 3, shadow: 1.5, tank: 1 };
function transformRoll(rng, cls, used) {
  if (!cls || !TRANSFORM_W[cls.arch]) return false;
  if (used && used.shapes && used.shapes.has('transform')) return false;
  return rng.next() < 0.075; // the acceptance bar (≥ 75% of seeds see one across a run's 19 Insights) needs ≈ 1 in 13; the prose's 1-in-25–35 cannot meet it — flagged
}
{
  const os = offerSkill;
  offerSkill = function (sk, title) {
    try {
      if (!G.canonWorld && sk && sk.shape !== 'transform' && /^Insight/.test(title || '')) {
        const ch = G.P.ch, r = new RNG(hashStr(G.seed + '|tw|' + sk.id));
        if (transformRoll(r, ch.cls, { shapes: new Set(G.P.kit.filter(Boolean).map((s) => s.shape)) })) reshapeSkill(sk, ch.cls, 'transform', r);
      }
    } catch (e) {}
    return os.apply(this, arguments);
  };
  const ts = tomeStock;
  tomeStock = function (d) {
    const out = ts.apply(this, arguments);
    try {
      if (!G.canonWorld && out && out.length) { const ch = G.P.ch; for (const sk of out) { if (sk.shape === 'transform') continue; const r = new RNG(hashStr(sk.sid + '|tw')); if (transformRoll(r, ch.cls, { shapes: new Set(ch.kit.map((s) => s.shape)) })) { const keep = sk.name; reshapeSkill(sk, ch.cls, 'transform', r); sk.special = true; } } }
    } catch (e) {}
    return out;
  };
}
// ---- §2.4 every Village and above keeps a tome source ----
{
  const bt = buildTown;
  buildTown = function (t) {
    const bd = bt(t);
    try {
      if (!G.canonWorld && bd && !bd.ruin && townTier(t) >= 1 && !bd.npcs.some((n) => n.data && n.data.role === 'scholar')) {
        const d = genCitizen(t.key + ':scholar', 'scholar', false), a = 4.1;
        addNpc(bd, d, t.x + Math.cos(a) * 12, t.z + Math.sin(a) * 12, t.x, t.z);
      }
    } catch (e) {}
    return bd;
  };
}
// ---- §4.1 only true cover blocks a projectile: a collider with cover height (≥ 0.9 m) or a pillar; set dressing never eats an arrow ----
function isCover(o) { if (o.barrierOf) return false; if (o.pillar) return true; return o.h !== undefined && o.h >= 0.9; }
{
  const st = structureTest;
  structureTest = function (p, x0, y0, z0) {
    if (G.canonWorld || !G.arena) return st.apply(this, arguments);
    const all = G.arena.colliders, cov = all.filter(isCover);
    if (cov.length === all.length) return st.apply(this, arguments);
    G.arena.colliders = cov; try { return st.apply(this, arguments); } finally { G.arena.colliders = all; }
  };
}
// ---- §6 the faucet is loot: potion drops throttle against carried stock (belt + salts + companions); above 40 they become coin ----
function potionStock() { let n = G.potions || 0; try { n += ext().salts || 0; for (const c of G.party || []) n += (c.potions || 0); } catch (e) {} return n; }
function potionKeep(n) { return n < 10 ? 1 : n < 20 ? 0.5 : n < 30 ? 0.25 : n < 40 ? 0.125 : 0; }
{
  const dl = dropLoot;
  dropLoot = function (e) {
    const n0 = (G.drops || []).length; dl.apply(this, arguments);
    if (G.canonWorld || !e || e.boss) return; // a boss's potion is a reward, not faucet pressure
    try {
      const ds = G.drops || [], keep = potionKeep(potionStock());
      for (let i = ds.length - 1; i >= n0; i--) {
        const d = ds[i]; if (d.kind !== 'potion') continue;
        if (keep >= 1 || (keep > 0 && Math.random() < keep)) continue;
        const x = d.mesh ? d.mesh.position.x : e.pos.x, z = d.mesh ? d.mesh.position.z : e.pos.z;
        if (d.mesh && d.mesh.parent) d.mesh.parent.remove(d.mesh); ds.splice(i, 1);
        if (keep === 0) spawnDrop('gold', x, z, { amt: Math.round(WP(20, 'plain')) }); // the valve: the pressure goes somewhere visible
        G._potThrottled = (G._potThrottled || 0) + 1;
      }
    } catch (er) {}
  };
}
