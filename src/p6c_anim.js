// ---------- rig animation: keyframed weapon poses + two-bone arm IK, per-species monster moves ----------
const HPI = Math.PI;
// pose fields: p = grip point of the weapon hand (torso space), ph/ps/lz = blade pitch/yaw/lean, ro = roll about the blade,
// ln = lean forward, ty = torso twist, bz = lunge, lo = off hand on the weapon (0..1), lh/rh = free-hand targets [x,y,z,weight],
// gl = glow, vis = weapon visible, pull = bow draw, hd = head counter-rotation
const DEFP = { p: [0.55, 1.05, -0.42], ph: -0.55, lz: -0.1, ps: 0, ro: 0, ln: 0, ty: 0, bz: 0, lo: 0, lh: [-0.45, 1.05, -0.2, 0], rh: [0.45, 1.05, -0.2, 0], gl: 1, vis: 1, pull: 0, hd: 0.5, e: 0 };
const IDLEP = {
  sword: { p: [0.58, 1.05, -0.42], ph: -0.55, lz: -0.12 }, dagger: { p: [0.5, 1.1, -0.4], ph: -1.15, lz: -0.05 },
  axe: { p: [0.55, 1.05, -0.3], ph: -0.5, lz: -0.1, ro: HPI }, hammer: { p: [0.52, 1.25, -0.1], ph: 0.55, lz: -0.15, ro: HPI },
  spear: { p: [0.62, 1.0, -0.2], ph: -0.1, lz: -0.05 }, staff: { p: [0.62, 1.05, -0.2], ph: -0.06, lz: -0.05 },
  bow: { p: [-0.5, 1.05, -0.35], ph: 0, lz: 0, ro: HPI }, flask: { p: [0.5, 1.1, -0.4], ph: -0.2, lz: -0.1 }, fists: {},
};
const SMASH_RO = { sword: HPI, dagger: HPI, axe: HPI, hammer: HPI, spear: 0, staff: 0, flask: 0, bow: HPI };
function mkKey(t, I, o) {
  const r = Object.assign({}, DEFP, I, o); r.t = t;
  for (const k in r) if (Array.isArray(r[k])) r[k] = r[k].slice();
  return r;
}
const ATKC = {};
function atkKeys(wt, kind, variant) {
  const ck = wt + '|' + kind + '|' + variant;
  if (ATKC[ck]) return ATKC[ck];
  const I = Object.assign({}, IDLEP[wt] || {}); const K = (t, o) => mkKey(t, I, o), E = (t) => mkKey(t, I, {});
  const ro = SMASH_RO[wt] || 0;
  let k;
  if (wt === 'fists') k = fistKeys(kind, variant, K);
  else if (wt === 'bow') {
    if (kind === 'cast' || kind === 'ring' || kind === 'summon' || kind === 'heal') k = [E(0), K(0.38, { p: [-0.35, 2.0, -0.3], ph: 0, gl: 1.6, ln: -0.15 }), K(0.5, { p: [-0.3, 2.15, -0.35], ln: -0.25, e: 1 }), K(0.8, { p: [-0.35, 2.0, -0.3] }), E(1)];
    else k = [E(0), K(0.38, { p: [-0.2, 1.5, -0.72], pull: 0.55, ty: 0.3, ln: 0.05 }), K(0.45, { p: [-0.2, 1.5, -0.72], pull: 0.58, ty: 0.3, ln: 0.05, e: 3 }), K(0.52, { p: [-0.2, 1.5, -0.76], pull: 0, ty: 0.25, e: 1 }), K(0.7, { p: [-0.3, 1.38, -0.58], ty: 0.1 }), E(1)];
  } else if (wt === 'flask') {
    if (kind === 'cast' || kind === 'ring' || kind === 'summon' || kind === 'heal') k = [E(0), K(0.38, { p: [0.45, 2.0, -0.1], ph: 0, gl: 1.6, ln: -0.15 }), K(0.5, { p: [0.4, 2.15, -0.15], gl: 2.2, e: 1 }), K(0.8, { p: [0.42, 2.0, -0.1] }), E(1)];
    else k = [E(0), K(0.38, { p: [0.6, 1.85, 0.25], ph: 0.5, ty: -0.45, ln: -0.2, lh: [-0.5, 1.4, -0.4, 1] }), K(0.5, { p: [0.2, 1.35, -0.65], ph: -0.7, ty: 0.5, ln: 0.3, bz: -0.25, vis: 0.2, e: 1 }), K(0.62, { p: [0.15, 1.25, -0.55], ph: -0.8, ty: 0.35, vis: 0 }), K(0.85, { vis: 0, ty: 0.1 }), K(0.93, { vis: 1 }), E(1)];
  } else if (kind === 'cast' || kind === 'ring' || kind === 'summon' || kind === 'heal') {
    k = [E(0), K(0.38, { p: [0.4, 2.0, -0.1], ph: -0.15, lo: 1, lh: [-0.55, 2.0, -0.15, 1], gl: 1.6, ln: -0.15 }), K(0.5, { p: [0.35, 2.2, -0.2], ph: -0.1, lo: 1, lh: [-0.5, 2.15, -0.2, 1], gl: 2.4, ln: -0.25, e: 1 }), K(0.8, { p: [0.4, 2.05, -0.15], lo: 1, lh: [-0.55, 2.0, -0.15, 1], gl: 1.4, ln: -0.15 }), E(1)];
  } else if (kind === 'slam') {
    k = [E(0), K(0.38, { p: [0.15, 2.05, 0.2], ph: 0.45, ro, lo: 1, ty: -0.2, ln: -0.3, lh: [-0.2, 1.7, 0.1, 1] }), K(0.52, { p: [0.2, 1.15, -0.65], ph: -1.95, ro, lo: 1, ln: 0.55, bz: -0.35, ty: 0.15, e: 1, lh: [-0.1, 1.1, -0.5, 1] }), K(0.72, { p: [0.2, 1.1, -0.62], ph: -2.0, ro, lo: 1, ln: 0.5, bz: -0.3, lh: [-0.1, 1.05, -0.5, 1] }), E(1)];
  } else if (kind === 'charge') {
    k = [E(0), K(0.38, { p: [0.3, 1.15, -0.1], ph: -1.45, lo: 1, ln: 0.35 }), K(0.55, { p: [0.25, 1.2, -0.3], ph: -1.5, lo: 1, ln: 0.55, bz: -0.1 }), K(0.85, { p: [0.25, 1.2, -0.3], ph: -1.5, lo: 1, ln: 0.55, bz: -0.1 }), E(1)];
  } else if (kind === 'leap') {
    k = [E(0), K(0.38, { p: [0.5, 1.0, 0.1], ph: 0.3, ln: 0.4, bz: 0.1 }), K(0.5, { p: [0.45, 2.2, 0.0], ph: 0.2, ro, lo: 1, ln: -0.2, e: 1, lh: [-0.2, 1.9, 0, 1] }), K(0.72, { p: [0.2, 1.1, -0.7], ph: -2.0, ro, lo: 1, ln: 0.6, bz: -0.3, e: 1, lh: [-0.1, 1.05, -0.5, 1] }), E(1)];
  } else if (kind === 'fuse') {
    k = [E(0), K(0.38, { p: [0.2, 1.3, -0.3], ph: -0.3, ln: 0.2, lo: 1 }), K(0.6, { p: [0.22, 1.25, -0.28], ln: 0.3, lo: 1 }), E(1)];
  } else if (kind === 'whirl') {
    k = [E(0), K(0.3, { p: [0.75, 1.4, -0.1], ph: 0, lz: -1.5, ro, ty: -0.3, hd: 0, lh: [-0.7, 1.45, -0.1, 1] }), K(0.58, { p: [0.75, 1.4, -0.1], ph: 0, lz: -1.5, ro, ty: 3.1, hd: 0, lh: [-0.7, 1.45, -0.1, 1], e: 1 }), K(0.9, { p: [0.75, 1.4, -0.1], ph: 0, lz: -1.5, ro, ty: 6.283, ln: 0.1, hd: 0, lh: [-0.7, 1.45, -0.1, 1] }), K(1, { ty: 6.283, hd: 0 })];
  } else if (kind === 'thrust' || kind === 'shoot' || (kind === 'melee' && (wt === 'spear' || wt === 'staff'))) {
    if (wt === 'staff') k = [E(0), K(0.38, { p: [0.2, 1.9, -0.15], ph: -0.05, lo: 1, gl: 1.6, ln: -0.1 }), K(0.5, { p: [0.2, 1.45, -0.55], ph: -1.2, lo: 1, gl: 2.4, ln: 0.2, bz: -0.15, e: 1 }), K(0.78, { p: [0.2, 1.4, -0.5], ph: -1.1, lo: 1, gl: 1.3, ln: 0.1 }), E(1)];
    else if (wt === 'spear' && variant === 1) k = [E(0), K(0.38, { p: [0.1, 1.25, -0.1], ph: -1.5, lo: 1, ty: -0.25, bz: 0.1 }), K(0.46, { p: [0.15, 1.3, -0.55], ph: -1.55, lo: 1, bz: -0.35, ty: 0.2, e: 1 }), K(0.54, { p: [0.1, 1.25, -0.2], ph: -1.5, lo: 1, bz: -0.1, ty: -0.1 }), K(0.62, { p: [0.15, 1.3, -0.55], ph: -1.55, lo: 1, bz: -0.4, ty: 0.2, e: 1 }), K(0.85, { p: [0.12, 1.25, -0.35], ph: -1.5, lo: 1, bz: -0.2 }), E(1)];
    else k = [E(0), K(0.38, { p: [0.1, 1.25, -0.1], ph: -1.5, lo: 1, ty: -0.25, ln: 0.1, bz: 0.1 }), K(0.5, { p: [0.15, 1.3, -0.55], ph: -1.55, lo: 1, bz: -0.4, ty: 0.2, ln: 0.2, e: 1 }), K(0.75, { p: [0.12, 1.27, -0.45], ph: -1.5, lo: 1, bz: -0.25, ty: 0.1, ln: 0.12, e: 2 }), E(1)];
  } else k = meleeKeys(wt, variant, K, E, ro);
  ATKC[ck] = k;
  return k;
}
function meleeKeys(wt, v, K, E, ro) {
  switch (wt) {
    case 'sword': {
      if (v === 0) return [E(0), K(0.38, { p: [1.0, 1.55, 0.15], ph: 0.2, lz: -0.9, ty: -0.6, ln: -0.1, lh: [-0.45, 1.2, -0.3, 0.6] }), K(0.52, { p: [0.15, 1.25, -0.62], ph: -1.15, lz: 0.5, ps: 0.45, ty: 0.7, ln: 0.15, bz: -0.2, e: 1 }), K(0.72, { p: [-0.05, 1.05, -0.42], ph: -0.7, lz: 0.8, ps: 0.4, ty: 0.6, ln: 0.08, bz: -0.1, e: 2 }), E(1)];
      if (v === 1) return [E(0), K(0.38, { p: [0.0, 1.4, -0.35], ph: -0.8, lz: 0.9, ps: 0.45, ty: 0.6, lh: [-0.5, 1.3, -0.3, 0.6] }), K(0.52, { p: [0.95, 1.3, -0.5], ph: -1.2, lz: -0.55, ps: -0.45, ty: -0.7, bz: -0.2, e: 1 }), K(0.72, { p: [1.0, 1.1, -0.3], ph: -0.6, lz: -0.85, ps: -0.3, ty: -0.55, bz: -0.1, e: 2 }), E(1)];
      return [E(0), K(0.38, { p: [0.45, 2.1, 0.1], ph: 0.35, lz: -0.2, ro: HPI, ty: -0.2, ln: -0.2 }), K(0.52, { p: [0.3, 1.2, -0.6], ph: -1.75, ro: HPI, ty: 0.15, ln: 0.4, bz: -0.3, e: 1 }), K(0.75, { p: [0.3, 1.0, -0.55], ph: -2.0, ro: HPI, ln: 0.35, e: 2 }), E(1)];
    }
    case 'dagger': {
      if (v === 0) return [E(0), K(0.38, { p: [0.5, 1.2, -0.05], ph: -1.25, ty: -0.2, lh: [-0.45, 1.3, -0.45, 1] }), K(0.46, { p: [0.55, 1.2, -0.82], ph: -1.5, ty: 0.15, bz: -0.2, e: 1, lh: [-0.45, 1.3, -0.45, 1] }), K(0.55, { p: [0.45, 1.15, -0.3], ph: -1.2, ty: -0.15, lh: [-0.45, 1.3, -0.45, 1] }), K(0.64, { p: [-0.05, 1.25, -0.85], ph: -1.5, ps: 0.3, ty: 0.3, bz: -0.3, e: 1, lh: [-0.45, 1.3, -0.45, 1] }), K(0.82, { p: [0.2, 1.1, -0.5], ph: -1.3, ty: 0.1 }), E(1)];
      return [E(0), K(0.38, { p: [0.9, 1.35, 0.1], ph: -0.3, lz: -0.8, ty: -0.5, lh: [-0.4, 1.3, -0.4, 1] }), K(0.52, { p: [0.0, 1.2, -0.5], ph: -1.2, lz: 0.5, ps: 0.4, ty: 0.6, bz: -0.2, e: 1 }), K(0.75, { p: [-0.1, 1.1, -0.4], ph: -0.9, lz: 0.7, ty: 0.5, e: 2 }), E(1)];
    }
    case 'axe': {
      if (v === 0) return [E(0), K(0.38, { p: [0.5, 2.2, 0.2], ph: 0.5, lz: -0.15, ro: HPI, ty: -0.3, ln: -0.2, lh: [-0.5, 1.9, 0.1, 0.5] }), K(0.52, { p: [0.3, 1.2, -0.7], ph: -1.7, ro: HPI, ty: 0.25, ln: 0.5, bz: -0.3, e: 1 }), K(0.78, { p: [0.32, 1.0, -0.6], ph: -2.0, ro: HPI, ln: 0.45, e: 2 }), E(1)];
      return [E(0), K(0.38, { p: [1.0, 1.4, 0.15], ph: 0.1, lz: -1.0, ro: HPI * 2, ty: -0.7, ln: 0.1 }), K(0.52, { p: [0.1, 1.2, -0.62], ph: -1.2, lz: 0.4, ps: 0.4, ro: HPI * 2, ty: 0.8, ln: 0.2, bz: -0.25, e: 1 }), K(0.75, { p: [-0.05, 1.05, -0.4], ph: -0.8, lz: 0.7, ro: HPI * 2, ty: 0.7, ln: 0.15, e: 2 }), E(1)];
    }
    case 'hammer': {
      if (v === 0) return [E(0), K(0.4, { p: [0.15, 2.05, 0.2], ph: 0.45, lo: 1, ty: -0.2, ln: -0.25 }), K(0.52, { p: [0.2, 1.2, -0.7], ph: -2.0, lo: 1, ln: 0.55, bz: -0.35, ty: 0.15, e: 1 }), K(0.75, { p: [0.2, 1.15, -0.68], ph: -2.0, lo: 1, ln: 0.5, bz: -0.3 }), K(0.9, { p: [0.3, 1.2, -0.45], ph: -1.2, lo: 0.5, ln: 0.2 }), E(1)];
      return [E(0), K(0.4, { p: [0.55, 1.5, 0.1], ph: 0.1, lz: -1.0, lo: 1, ty: -0.7, ln: 0.1, lh: [-0.2, 1.3, 0.0, 1] }), K(0.52, { p: [0.05, 1.3, -0.55], ph: -1.2, lz: 0.5, ps: 0.4, lo: 1, ty: 0.8, ln: 0.25, bz: -0.25, e: 1 }), K(0.78, { p: [-0.05, 1.1, -0.4], ph: -0.8, lz: 0.7, lo: 1, ty: 0.7, ln: 0.2, e: 2 }), E(1)];
    }
    default: return [E(0), K(0.38, { p: [0.9, 1.5, 0.1], ph: 0.2, lz: -0.9, ty: -0.5 }), K(0.52, { p: [0.1, 1.2, -0.6], ph: -1.2, lz: 0.5, ty: 0.6, e: 1 }), E(1)];
  }
}
function fistKeys(kind, v, K) {
  const free = { lh: [-0.45, 1.05, -0.2, 0], rh: [0.45, 1.05, -0.2, 0] };
  const F = (t, o) => K(t, o), I0 = F(0, free), I1 = F(1, free);
  switch (kind) {
    case 'cast': case 'ring': case 'summon': case 'heal':
      return [I0, F(0.38, { rh: [0.7, 2.05, -0.1, 1], lh: [-0.7, 2.05, -0.1, 1], ln: -0.2 }), F(0.5, { rh: [0.35, 2.15, -0.25, 1], lh: [-0.35, 2.15, -0.25, 1], ln: -0.25, e: 1, gl: 2 }), F(0.8, { rh: [0.6, 2.0, -0.1, 1], lh: [-0.6, 2.0, -0.1, 1], ln: -0.15 }), I1];
    case 'slam': case 'leap':
      return [I0, F(0.38, { rh: [0.3, 2.1, 0.1, 1], lh: [-0.3, 2.1, 0.1, 1], ln: -0.3 }), F(0.52, { rh: [0.25, 1.0, -0.65, 1], lh: [-0.25, 1.0, -0.65, 1], ln: 0.6, bz: -0.3, e: 1 }), F(0.78, { rh: [0.25, 1.0, -0.6, 1], lh: [-0.25, 1.0, -0.6, 1], ln: 0.5, bz: -0.25 }), I1];
    case 'thrust': case 'shoot':
      return [I0, F(0.38, { rh: [0.4, 1.5, 0.0, 1], lh: [-0.4, 1.5, 0.0, 1], ln: -0.1 }), F(0.5, { rh: [0.25, 1.55, -0.72, 1], lh: [-0.25, 1.55, -0.72, 1], ln: 0.2, bz: -0.2, e: 1, gl: 2 }), F(0.8, { rh: [0.3, 1.45, -0.5, 1], lh: [-0.3, 1.45, -0.5, 1] }), I1];
    case 'charge':
      return [I0, F(0.38, { rh: [0.55, 1.2, 0.3, 1], lh: [-0.55, 1.2, 0.3, 1], ln: 0.4 }), F(0.55, { rh: [0.55, 1.15, 0.35, 1], lh: [-0.55, 1.15, 0.35, 1], ln: 0.6 }), F(0.85, { rh: [0.55, 1.15, 0.35, 1], lh: [-0.55, 1.15, 0.35, 1], ln: 0.6 }), I1];
    case 'fuse':
      return [I0, F(0.38, { rh: [0.2, 1.35, -0.3, 1], lh: [-0.2, 1.35, -0.3, 1], ln: 0.25 }), F(0.7, { rh: [0.2, 1.35, -0.3, 1], lh: [-0.2, 1.35, -0.3, 1], ln: 0.35 }), I1];
    case 'whirl':
      return [I0, F(0.3, { rh: [0.9, 1.45, -0.1, 1], lh: [-0.9, 1.45, -0.1, 1], hd: 0 }), F(0.58, { rh: [0.9, 1.45, -0.1, 1], lh: [-0.9, 1.45, -0.1, 1], ty: 3.1, hd: 0, e: 1 }), F(0.9, { rh: [0.9, 1.45, -0.1, 1], lh: [-0.9, 1.45, -0.1, 1], ty: 6.283, hd: 0 }), F(1, { ty: 6.283, hd: 0, lh: [-0.45, 1.05, -0.2, 0], rh: [0.45, 1.05, -0.2, 0] })];
    case 'brute':
      if (v === 0) return [I0, F(0.4, { rh: [0.35, 2.2, 0.15, 1], lh: [-0.35, 2.2, 0.15, 1], ln: -0.3 }), F(0.52, { rh: [0.3, 0.95, -0.7, 1], lh: [-0.3, 0.95, -0.7, 1], ln: 0.65, bz: -0.35, e: 1 }), F(0.8, { rh: [0.3, 0.95, -0.65, 1], lh: [-0.3, 0.95, -0.65, 1], ln: 0.5 }), I1];
      return [I0, F(0.4, { rh: [1.15, 1.5, 0.25, 1], lh: [-0.45, 1.3, -0.3, 1], ty: -0.7 }), F(0.52, { rh: [-0.1, 1.25, -0.75, 1], lh: [-0.5, 1.3, -0.3, 1], ty: 0.8, bz: -0.25, e: 1 }), F(0.78, { rh: [-0.3, 1.15, -0.5, 1], lh: [-0.5, 1.3, -0.3, 1], ty: 0.6, e: 2 }), I1];
    default: // melee combos: jab, hook, uppercut
      if (v === 0) return [I0, F(0.38, { rh: [0.5, 1.35, 0.15, 1], lh: [-0.3, 1.35, -0.35, 1], ty: -0.25 }), F(0.5, { rh: [0.2, 1.45, -0.72, 1], lh: [-0.35, 1.3, -0.3, 1], ty: 0.3, bz: -0.25, e: 1 }), F(0.75, { rh: [0.3, 1.35, -0.5, 1], lh: [-0.35, 1.3, -0.3, 1], ty: 0.15 }), I1];
      if (v === 1) return [I0, F(0.38, { lh: [-0.85, 1.35, 0.0, 1], rh: [0.3, 1.35, -0.4, 1], ty: 0.35 }), F(0.5, { lh: [-0.1, 1.4, -0.65, 1], rh: [0.3, 1.35, -0.4, 1], ty: -0.4, bz: -0.2, e: 1 }), F(0.75, { lh: [-0.3, 1.3, -0.45, 1], rh: [0.3, 1.35, -0.4, 1], ty: -0.2 }), I1];
      return [I0, F(0.38, { rh: [0.5, 0.85, -0.15, 1], lh: [-0.3, 1.35, -0.35, 1], ln: 0.1, ty: -0.2 }), F(0.5, { rh: [0.15, 1.85, -0.55, 1], lh: [-0.3, 1.35, -0.35, 1], ln: -0.15, ty: 0.3, bz: -0.2, e: 1 }), F(0.78, { rh: [0.3, 1.6, -0.4, 1], lh: [-0.3, 1.35, -0.35, 1] }), I1];
  }
}
const MELEE_VARS = { sword: 3, dagger: 2, axe: 2, hammer: 2, spear: 2, staff: 1, fists: 3, flask: 1, bow: 1 };
function keysFor(m) {
  const wt = m.wtype || 'fists';
  let kind = m.akind || 'melee', v = 0;
  if (kind === 'lunge') kind = 'thrust';
  if (kind === 'melee') {
    const n = m.shape === 'brute' && wt === 'fists' ? 2 : (MELEE_VARS[wt] || 1);
    v = (m.combo | 0) % n;
    if (m.shape === 'brute' && wt === 'fists') return atkKeys('fists', 'brute', v);
  }
  if (wt === 'spear' && kind === 'melee') return atkKeys(wt, 'melee', v);
  return atkKeys(wt, kind, v);
}
const SHAPE_ANIM = { strike: 'melee', lunge: 'thrust', whirl: 'whirl', slam: 'slam', nova: 'cast', bolt: 'shoot', volley: 'shoot', orb: 'shoot', chain: 'shoot', zone: 'cast', wall: 'slam', hazard: 'cast', quake: 'slam', ward: 'cast', heal: 'cast', frenzy: 'cast', summon: 'cast', blink: 'thrust' };
const FOLD = { melee: 0.42, shoot: 0.38, thrust: 0.4, slam: 0.62, leap: 0.66, charge: 0.7, ring: 0.55, summon: 0.55, heal: 0.5, cast: 0.5, fuse: 0.3, whirl: 0.85 };

// ----- sampling -----
const EASE = [(u) => u * u * (3 - 2 * u), (u) => u * u, (u) => 1 - (1 - u) * (1 - u), (u) => u];
function lerpPose(a, b, u) {
  const r = {};
  for (const k in DEFP) {
    if (k === 'e') continue;
    const x = a[k], y = b[k];
    if (Array.isArray(x)) { r[k] = [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u, x[2] + (y[2] - x[2]) * u, x[3] + (y[3] - x[3]) * u]; } else r[k] = x + (y - x) * u;
  }
  return r;
}
function samplePose(keys, s) {
  if (s <= keys[0].t) return lerpPose(keys[0], keys[0], 0);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (s <= b.t) { const u = (s - a.t) / Math.max(1e-4, b.t - a.t); return lerpPose(a, b, (EASE[b.e || 0])(clamp(u, 0, 1))); }
  }
  const l = keys[keys.length - 1]; return lerpPose(l, l, 0);
}
// standing idle: two-handed hafts rest with the off hand on the shaft at its lower hold (creator audit C2); attacks keep their own keys
const IDLE_LO = { hammer: 1, spear: 1, staff: 1 };
function idlePose(m) { const wt = m.wtype || 'fists'; return mkKey(0, IDLEP[wt] || {}, IDLE_LO[wt] ? { lo: IDLE_LO[wt] } : {}); }
function beginWind(m, kind) { m.akind = kind; if (kind === 'melee') m.combo = ((m.combo | 0) + 1) % 6; }
function endWind(m, kind) { m.atk = 0; m.fol = 1; m.fd = FOLD[kind] || 0.4; }
function quickSwing(m, kind) { // for allies: windup is faked over the first part of the follow-through
  beginWind(m, kind); m.fol = 1; m.fd = (FOLD[kind] || 0.4) + 0.12; m.s0 = 0; m.quick = true;
}

// ----- tiny vector helpers (torso space) -----
function rotWeapon(pose, x, y, z) { // weapon-local -> torso space (without translation)
  let c = Math.cos(pose.ro), s = Math.sin(pose.ro), t;
  t = x * c + z * s; z = -x * s + z * c; x = t;                 // roll about the blade
  c = Math.cos(pose.lz); s = Math.sin(pose.lz); t = x * c - y * s; y = x * s + y * c; x = t; // Rz (lean)
  c = Math.cos(pose.ph); s = Math.sin(pose.ph); t = y * c - z * s; z = y * s + z * c; y = t; // Rx (pitch)
  c = Math.cos(pose.ps); s = Math.sin(pose.ps); t = x * c + z * s; z = -x * s + z * c; x = t; // Ry (yaw)
  return [x, y, z];
}
// two-bone arm: put the hand on T (torso space). returns the hand position actually reached.
function solveArm(m, side, T, arm, el) {
  const H = m.hand, k = H.k || 1, l1 = ARM_L1 * k, l2 = ARM_L2 * k;
  const sx = side > 0 ? H.sxR : H.sxL, sy = H.sy;
  let dx = T[0] - sx, dy = T[1] - sy, dz = T[2];
  let d = Math.hypot(dx, dy, dz) || 1e-3;
  const ux = dx / d, uy = dy / d, uz = dz / d;
  const dc = clamp(d, Math.abs(l1 - l2) + 0.06, (l1 + l2) * 0.985);
  const cosA = clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  let px = side * 1.0, py = -0.55, pz = 0.2;
  const dot = px * ux + py * uy + pz * uz; px -= ux * dot; py -= uy * dot; pz -= uz * dot;
  let pl = Math.hypot(px, py, pz);
  if (pl < 1e-3) { px = side; py = 0; pz = 0; pl = 1; }
  px /= pl; py /= pl; pz /= pl;
  const vx = ux * cosA + px * sinA, vy = uy * cosA + py * sinA, vz = uz * cosA + pz * sinA;
  const hx = ux * dc, hy = uy * dc, hz = uz * dc; // hand relative to shoulder
  const ex = vx * l1, ey = vy * l1, ez = vz * l1;
  let wx = hx - ex, wy = hy - ey, wz = hz - ez; const wl = Math.hypot(wx, wy, wz) || 1; wx /= wl; wy /= wl; wz /= wl;
  const ax = Math.asin(clamp(-vz, -1, 1)), az = Math.atan2(vx, -vy);
  arm.rotation.set(ax, 0, az);
  // lower arm direction in the upper arm's frame: undo Rz then Rx
  let cx = Math.cos(az), cy = Math.sin(az);
  let lx = wx * cx + wy * cy, ly = -wx * cy + wy * cx, lz = wz;
  cx = Math.cos(ax); cy = Math.sin(ax);
  const ly2 = ly * cx + lz * cy, lz2 = -ly * cy + lz * cx;
  el.rotation.set(Math.asin(clamp(-lz2, -1, 1)), 0, Math.atan2(lx, -ly2));
  return [sx + hx, sy + hy, hz];
}
function freeHand(H, side, t, mv, k) {
  const sw = Math.sin(t * k) * 0.75 * mv * 0.8 * (side > 0 ? 1 : -1);
  const idle = Math.sin(t * 1.3 + (side > 0 ? 0 : 2)) * 0.03;
  const sx = side > 0 ? H.sxR : H.sxL;
  return [sx + side * 0.1, H.sy - 0.68 * Math.cos(sw) + idle, -0.68 * Math.sin(sw) - 0.06 + idle];
}
function poseNow(m) {
  if (m.s0 <= 1e-3) return idlePose(m);
  return samplePose(keysFor(m), m.s0);
}
function stepPhase(m, dt) {
  if (m.fol > 0) m.fol = Math.max(0, m.fol - dt / (m.fd || 0.4));
  let tgt = 0;
  if (m.atk > 0) tgt = m.atk * 0.38;
  else if (m.fol > 0) tgt = m.quick ? 0.16 + 0.84 * (1 - m.fol) : 0.38 + 0.62 * (1 - m.fol);
  if (m.atk > 0 || m.fol > 0) m.s0 = tgt;
  else { m.quick = false; if (m.s0 >= 0.97) m.s0 = 0; else m.s0 = Math.max(0, m.s0 - dt * 3.5); }
  return m.s0 > 1e-3 && (m.atk > 0 || m.fol > 0 || m.s0 > 0);
}
function lerp3(a, b, w) { return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w]; }

function animAura(m, t) {
  const U = m.aura.userData;
  U.r1.rotation.y = t * 0.9; U.r2.rotation.y = -t * 1.4; U.r1.children[0].material.opacity = 0.45 + Math.sin(t * 3) * 0.15;
  if (U.halo) { U.halo.rotation.y = t * 1.5; U.halo.position.y = 2.42 + Math.sin(t * 2) * 0.04; U.col.material.opacity = 0.08 + Math.sin(t * 2.4) * 0.03; }
  U.motes.forEach((mo, i) => { const a = t * 1.1 + i * 1.047, r = 0.95 + Math.sin(t + i) * 0.1; mo.position.set(Math.cos(a) * r, 0.5 + ((t * 0.35 + i * 0.17) % 1) * 1.8, Math.sin(a) * r); });
}
function animHuman(m, t, mv, dt) {
  animHuman0(m, t, mv, dt);
  if (m.idle) animIdle(m, t, mv);
}
function animHuman0(m, t, mv, dt) {
  if (m.aura) animAura(m, t);
  const P = m.parts, H = m.hand, k = 8, sw = Math.sin(t * k) * 0.75 * mv;
  stepPhase(m, dt);
  const pose = poseNow(m), wd = P.wd || null, two = wd && wd.two && !H.shield;
  const kind = m.akind;
  // torso: lean, twist, lunge
  let ty = pose.ty + (kind === 'fuse' && m.fol > 0 ? Math.sin(t * 70) * 0.06 : 0);
  m.upper.rotation.set(-(pose.ln + Math.sin(t * 1.6) * 0.012), ty, 0);
  m.body.position.z = pose.bz * 0.7;
  P.head.rotation.y = -ty * pose.hd; P.head.rotation.x = pose.ln * 0.7 + Math.sin(t * 1.7) * 0.03;
  // legs
  const rb = H.robe ? 0.55 : 1;
  P.legL.rotation.x = sw * rb + pose.bz * 1.3 * 0.7 + (pose.ln > 0.2 ? 0.1 : 0); P.legR.rotation.x = -sw * rb - pose.bz * 1.9 * 0.7;
  P.legL.rotation.z = Math.abs(pose.bz) * 0.15; P.legR.rotation.z = -Math.abs(pose.bz) * 0.15;
  // weapon + hands
  let tR, tL;
  const freeR = freeHand(H, 1, t, mv, k), freeL = freeHand(H, -1, t, mv, k);
  const guard = H.shield ? [-0.42, 1.15, -0.42, 1] : null;
  const lhk = guard && pose.lh[3] < 0.5 ? guard : pose.lh;
  if (P.wp) {
    const wp = P.wp, wr = P.wr, left = H.left;
    const bob = Math.sin(t * k * 2) * 0.025 * mv, tilt = sw * 0.08;
    let px = pose.p[0], py = pose.p[1] + bob, pz = pose.p[2];
    const sxm = left ? H.sxL : H.sxR, maxd = (ARM_L1 + ARM_L2) * (H.k || 1) * 0.985;
    const poseV = { ph: pose.ph + tilt, ps: pose.ps, lz: pose.lz, ro: pose.ro };
    // ground clamp: keep long weapons from burying their tips (torso lean taken into account)
    if (wd.len > 1) for (let it = 0; it < 14; it++) {
      const tp = rotWeapon(poseV, 0, wd.len - wd.hy, 0), ty0 = py + tp[1] - 0.86, tz0 = pz + tp[2], cl = Math.cos(pose.ln), sl = Math.sin(pose.ln);
      const tipY = (ty0 * cl + tz0 * sl) + 0.86;
      if (tipY < 0.12 && poseV.ph < -1.4) poseV.ph += 0.06; else break;
    }
    const proj = (x, y, z, sx) => { const dx = x - sx, dy = y - H.sy, dd = Math.hypot(dx, dy, z); if (dd > maxd) { const f = maxd / dd; return [sx + dx * f, H.sy + dy * f, z * f]; } return [x, y, z]; };
    let pp = [px, py, pz];
    const qo = (!left && two && pose.lo > 0.5) ? rotWeapon(poseV, 0, wd.hy2 - wd.hy, 0) : null;
    for (let it = 0; it < 5; it++) {
      pp = proj(pp[0], pp[1], pp[2], sxm);
      if (qo) { const l = proj(pp[0] + qo[0], pp[1] + qo[1], pp[2] + qo[2], H.sxL); pp = [l[0] - qo[0], l[1] - qo[1], l[2] - qo[2]]; }
    }
    px = pp[0]; py = pp[1]; pz = pp[2];
    wp.position.set(px, py, pz); wp.rotation.set(poseV.ph, poseV.ps, poseV.lz); wr.rotation.y = pose.ro;
    const ud = P.weapon.userData;
    P.weapon.visible = pose.vis > 0.5;
    if (ud.orb) { const gs = (ud.type === 'flask' ? 0.34 : 0.3) * (pose.gl + Math.sin(t * 5) * 0.08); ud.orb.scale.set(gs, gs, gs); }
    if (ud.sats) ud.sats.forEach((sm, i) => { const a = t * 2.2 + i * 2.1, r = 0.22 + (pose.gl - 1) * 0.1; sm.position.set(Math.cos(a) * r, 1.7 + Math.sin(a * 1.3) * 0.08, Math.sin(a) * r); });
    if (ud.setPull) ud.setPull(pose.pull);
    const grip = [px, py, pz];
    if (left) {
      tL = grip;
      const nock = rotWeapon(poseV, 0.02 - pose.pull, 0, 0); nock[0] += px; nock[1] += py; nock[2] += pz;
      tR = lerp3(pose.rh[3] > 0.5 ? pose.rh : freeR, nock, clamp(pose.pull * 6, 0, 1));
      if (pose.pull > 0.02) { /* string hand follows the nock */ }
    } else {
      tR = grip;
      const lo = two ? pose.lo : 0;
      let base = lerp3(freeL, lhk, lhk[3]);
      if (lo > 0.01) {
        const q = rotWeapon(poseV, 0, wd.hy2 - wd.hy, 0);
        base = lerp3(base, [px + q[0], py + q[1], pz + q[2]], lo);
      }
      tL = base;
    }
  } else {
    tR = lerp3(freeR, pose.rh, pose.rh[3]); tL = lerp3(freeL, pose.lh, pose.lh[3]);
  }
  solveArm(m, 1, tR, P.armR, P.elR);
  solveArm(m, -1, tL, P.armL, P.elL);
  if (P.cape) { P.cape.rotation.x = 0.06 + 0.32 * Math.min(1, mv) + Math.sin(t * 2.4) * 0.03 + Math.max(0, pose.ln) * 0.4 + Math.max(0, -pose.bz) * 0.5; P.cape.rotation.z = Math.sin(t * 1.7) * 0.03 + Math.sin(ty) * 0.2; }
  if (P.ponytail) { P.ponytail.rotation.x = 0.2 + 0.25 * mv * Math.abs(Math.sin(t * k)) + pose.ln * 0.3; P.ponytail.rotation.z = Math.sin(t * 2 + 1) * 0.1 - ty * 0.2; }
  if (P.tail) { P.tail.rotation.y = Math.sin(t * 3 + 1) * 0.4 - ty * 0.3; P.tail.rotation.x = 0.3 + Math.max(0, pose.ln) * 0.3; }
  m.body.position.y = Math.abs(Math.sin(t * k)) * 0.06 * mv;
}
function poseIdle(m) {
  m.s0 = 0; m.atk = 0; m.fol = 0;
  const P = m.parts;
  if (m.rig !== 'human' || !P.armL) return;
  animHuman(m, 0, 0, 0);
}

// ----- beasts: bite, claw, rear-up, pounce -----
function animBeast(m, t, mv, dt) {
  const P = m.parts, k = 11, kind = m.akind, a = m.atk, f = m.fol > 0 ? 1 - m.fol : -1;
  stepPhase(m, dt);
  let bz = 0, bx = 0, by = 0, hx = 0, hz = 0, jaw = 0.0, claw = [0, 0], hind = 0, roar = 0, squash = 0, ty = 0;
  const combo = m.combo | 0;
  const wind = a > 0 ? a : 0, strike = f >= 0 ? (f < 0.3 ? Math.sin(clamp(f / 0.3, 0, 1) * HPI) : 1 - clamp((f - 0.3) / 0.7, 0, 1)) : 0;
  const rec = f >= 0 ? clamp(1 - (f - 0.3) / 0.7, 0, 1) : 0;
  if (kind === 'melee' || kind === 'thrust' || kind === 'whirl') {
    if (combo % 3 === 2 && kind !== 'whirl') { // double claw rake
      const w2 = wind;
      claw[0] = -1.3 * w2 + 2.4 * strike; claw[1] = -1.0 * w2 + 1.8 * strike * (f > 0.35 ? 1 : 0.3); bx = 0.18 * w2 - 0.2 * strike; bz = 0.2 * w2 - 0.6 * strike; hx = 0.25 * strike; ty = -0.3 * strike + 0.2 * w2;
    } else if (combo % 2 === 1 && kind !== 'whirl') { // single paw swipe
      const w2 = wind, i = combo % 4 === 1 ? 0 : 1;
      claw[i] = -1.4 * w2 + 2.5 * strike; bx = 0.2 * w2 - 0.15 * strike; bz = 0.25 * w2 - 0.55 * strike; ty = (i ? 1 : -1) * (0.35 * w2 - 0.5 * strike);
    } else { // bite
      jaw = 0.85 * wind + (f >= 0 ? 0.85 * (1 - clamp(f / 0.22, 0, 1)) : 0); hz = 0.35 * wind - 0.75 * strike; hx = 0.55 * strike - 0.25 * wind; bz = 0.3 * wind - 0.9 * strike; bx = -0.1 * strike + 0.12 * wind;
    }
    if (kind === 'whirl') { ty = (f >= 0 ? f : 0) * 6.283; }
  } else if (kind === 'slam') {
    const drop = f >= 0 ? clamp(f / 0.2, 0, 1) : 0, rec2 = f >= 0 ? 1 - clamp((f - 0.2) / 0.8, 0, 1) : 1;
    bx = f >= 0 ? 0.75 * (1 - drop) - 0.2 * drop * rec2 : 0.75 * wind;
    claw = [-0.8 * wind + 1.8 * drop * rec2, -0.8 * wind + 1.8 * drop * rec2]; jaw = 0.5 * wind; hx = -0.4 * wind;
  }
  else if (kind === 'charge') { hx = 0.6 * Math.max(wind, f >= 0 ? 1 : 0); bx = -0.1 * Math.max(wind, f >= 0 ? 1 : 0); bz = 0.3 * wind; claw = [0.6 * wind, 0.6 * wind]; }
  else if (kind === 'leap') { const air = f >= 0 ? Math.sin(clamp(f, 0, 1) * Math.PI) : 0; by = -0.35 * wind; bx = 0.25 * wind - 0.35 * air; bz = 0.4 * wind; claw = [1.2 * air - 0.5 * wind, 1.2 * air - 0.5 * wind]; hind = -1.1 * air; jaw = 0.8 * air; }
  else if (kind === 'fuse') { squash = Math.sin(t * 60) * 0.03 * (wind + (f >= 0 ? 1 : 0)); bx = 0.1; }
  else { // shoot / summon / heal / ring: head thrown back and roar
    roar = Math.max(wind, f >= 0 ? 1 - clamp(f / 0.7, 0, 1) : 0); hx = -0.7 * roar; jaw = 0.9 * roar; bx = 0.25 * roar; claw = [-0.4 * roar, -0.4 * roar];
    if (kind === 'shoot' && f >= 0) { hx = 0.3 * (1 - clamp(f / 0.25, 0, 1)) - 0.5 * (1 - rec); jaw = 0.7 * (1 - clamp(f / 0.3, 0, 1)); }
  }
  const legs = P.legs;
  legs.forEach((l, i) => {
    let ph = Math.sin(t * 12 + i * 1.7) * 0.55 * mv;
    if (i < 2) ph += claw[i] * 1.0; else ph += hind;
    l.rotation.x += (ph - l.rotation.x) * Math.min(1, dt * 30 + (m.s0 > 0 ? 0.5 : 0));
  });
  P.head.rotation.x = Math.sin(t * k * 0.5) * 0.08 * mv + Math.sin(t * 1.3) * 0.03 + hx;
  P.head.position.z = -1.28 + hz; P.head.rotation.y = ty * 0.4;
  if (P.jaw) P.jaw.rotation.x = jaw + Math.sin(t * 1.1) * 0.02;
  m.body.rotation.x = bx; m.body.rotation.y = ty * 0.25; m.body.position.z = bz + 0.55 * m.bs * (1 - Math.cos(bx)); m.body.position.y = by + 0.55 * m.bs * Math.sin(bx) + Math.abs(Math.sin(t * k)) * 0.06 * mv + (roar ? 0.1 * roar : 0);
  if (P.tail) { P.tail.rotation.y = Math.sin(t * 3 + 1) * 0.5 * (0.5 + mv) ; P.tail.rotation.x = -0.1 * bx; }
  m.body.scale.setScalar(m.bs * (1 + squash));
}

// ----- crawlers: mandible snap, stinger jab, rear and stab -----
function animCrawler(m, t, mv, dt) {
  const P = m.parts, kind = m.akind, a = m.atk, f = m.fol > 0 ? 1 - m.fol : -1, combo = m.combo | 0;
  stepPhase(m, dt);
  const wind = a > 0 ? a : 0, strike = f >= 0 ? (f < 0.3 ? Math.sin(clamp(f / 0.3, 0, 1) * HPI) : 1 - clamp((f - 0.3) / 0.7, 0, 1)) : 0;
  let bx = 0, bz = 0, mand = 0, tail = 0, front = 0, air = 0, ty = 0, spread = 0;
  if (kind === 'melee' || kind === 'thrust' || kind === 'whirl') {
    if (combo % 2 === 0) { bx = 0.35 * wind - 0.25 * strike; bz = 0.15 * wind - 0.5 * strike; mand = 0.9 * wind + (f >= 0 ? 0.9 * (1 - clamp(f / 0.2, 0, 1)) : 0) - 0.1; front = -1.1 * wind + 2.2 * strike; }
    else { tail = 0.7 * wind + 1.5 * strike; bx = -0.1 * wind; bz = 0.2 * wind - 0.35 * strike; mand = 0.3 * wind; front = 0.3 * strike; }
    if (kind === 'whirl') ty = (f >= 0 ? f : 0) * 6.283;
  } else if (kind === 'slam') { bx = 0.7 * wind; front = -1.4 * wind; if (f >= 0) { bx = 0.7 - 0.85 * clamp(f / 0.2, 0, 1); front = -1.4 + 3.0 * clamp(f / 0.2, 0, 1); } mand = 0.8 * wind; }
  else if (kind === 'leap') { air = f >= 0 ? Math.sin(clamp(f, 0, 1) * Math.PI) : 0; bz = 0.3 * wind; bx = 0.1 * wind - 0.2 * air; front = 1.0 * air; mand = 0.9 * air; }
  else if (kind === 'charge') { bx = -0.1 * Math.max(wind, f >= 0 ? 1 : 0); mand = 0.6 * wind; front = 0.4 * wind; }
  else if (kind === 'fuse') { bz = Math.sin(t * 60) * 0.03 * (wind + (f >= 0 ? 1 : 0)); }
  else { spread = Math.max(wind, f >= 0 ? 1 - clamp(f / 0.6, 0, 1) : 0); front = -1.6 * spread; bx = 0.45 * spread; mand = 0.9 * spread; tail = (kind === 'shoot' ? 0.9 : 0.3) * spread; }
  P.legs.forEach((l, i) => {
    let ph = Math.sin(t * 12 + i * 1.7) * 0.55 * mv;
    if (i < 2) ph += front; else if (i < 4) ph += front * 0.3 + (spread ? -0.4 * spread : 0); else ph -= 0.6 * air;
    if (spread && i < 4) l.rotation.z = (i % 2 ? 1 : -1) * 0.5 * spread; else l.rotation.z *= 0.8;
    l.rotation.x += (ph - l.rotation.x) * Math.min(1, dt * 30 + (m.s0 > 0 ? 0.5 : 0));
  });
  if (P.mandL) { P.mandL.rotation.y = -0.1 + mand * 0.6 + Math.sin(t * 2) * 0.04; P.mandR.rotation.y = 0.1 - mand * 0.6 - Math.sin(t * 2) * 0.04; }
  if (P.tailG) { P.tailG.rotation.x = -0.1 + Math.sin(t * 2.4) * 0.08 - tail * 0.9; }
  m.body.rotation.x = bx; m.body.rotation.y = ty; m.body.position.z = bz + 0.4 * m.bs * (1 - Math.cos(bx)); m.body.position.y = 0.4 * m.bs * Math.sin(bx) + Math.abs(Math.sin(t * 12)) * 0.04 * mv;
  m.body.scale.setScalar(m.bs);
}

// ----- wisps: coil, lunge, burst -----
function animWisp(m, t, mv, dt) {
  const P = m.parts, kind = m.akind, a = m.atk, f = m.fol > 0 ? 1 - m.fol : -1;
  stepPhase(m, dt);
  const wind = a > 0 ? a : 0, rel = f >= 0 ? 1 - clamp(f / 0.5, 0, 1) : 0, burst = f >= 0 ? Math.sin(clamp(f / 0.35, 0, 1) * Math.PI) : 0;
  let osc = 1, up = 0, zz = 0, spin = 1, sq = 1, tl = 0;
  if (kind === 'melee' || kind === 'thrust' || kind === 'whirl') { osc = 1 - 0.55 * wind + 0.9 * burst; zz = 0.5 * wind - 1.3 * burst; spin = 1 + 5 * wind; sq = 1 - 0.12 * wind + 0.12 * burst; tl = -0.5 * wind + 1.0 * burst; if (kind === 'whirl') spin = 10; }
  else if (kind === 'slam') { up = 0.9 * wind - (f >= 0 ? 1.1 * clamp(f / 0.18, 0, 1) - 0.2 * (1 - rel) : 0); osc = 1 + 0.5 * wind + 1.2 * burst; sq = 1 + 0.1 * wind - 0.2 * burst; spin = 1 + 4 * wind; }
  else if (kind === 'charge' || kind === 'leap') { zz = 0.4 * wind - 0.5 * (f >= 0 ? 1 : 0); sq = 1 - 0.15 * (wind + (f >= 0 ? 1 : 0)); tl = 0.8 * (wind + (f >= 0 ? 1 : 0)); osc = 0.7; spin = 4; }
  else if (kind === 'fuse') { sq = 1 + Math.sin(t * 50) * 0.08 * (wind + (f >= 0 ? 1 : 0)); osc = 1 + 0.5 * wind; spin = 6; }
  else { osc = 1 + 1.0 * Math.max(wind, rel * 0.8); up = 0.35 * Math.max(wind, rel); spin = 1 + 5 * Math.max(wind, rel); sq = 1 + 0.1 * Math.max(wind, rel); }
  P.orbit.rotation.y += dt * 2.2 * spin; P.orbit.scale.set(osc, osc, osc);
  P.ring.rotation.y += dt * 1.3 * spin; P.ring.rotation.z = Math.sin(t * 1.5) * 0.3; P.ring.scale.set(osc, osc, osc);
  if (P.tails) { P.tails.rotation.x = tl * 0.4; P.tails.scale.set(1, 1 + tl * 0.5, 1); P.tails.rotation.y += dt * 0.6; }
  m.bob.position.y = 1.4 + Math.sin(t * 2.4) * 0.18 + up; m.bob.position.z = zz;
  m.body.scale.setScalar(m.bs * sq);
}

function animateModel(m, t, mv, dt) {
  if (m.rig === 'human') { animHuman(m, t, mv, dt); return; }
  const p = m.parts;
  if (m.shape === 'beast') { animBeast(m, t, mv, dt); return; }
  if (m.shape === 'crawler') { animCrawler(m, t, mv, dt); return; }
  if (m.shape === 'wisp') { animWisp(m, t, mv, dt); return; }
  if (m.shape === 'serpent') { animSerpent(m, t, mv, dt); return; }
  if (m.shape === 'avian') { animAvian(m, t, mv, dt); return; }
  if (m.shape === 'ooze') { animOoze(m, t, mv, dt); return; }
  if (p.legs) p.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 12 + i * 1.7) * 0.55 * mv; });
}
function flashModel(m, on) {
  const hex = on ? 0x7a1a1a : 0x000000;
  for (const mt of m.mats) mt.emissive.setHex(hex);
}
function tintModel(m, hex) { for (const mt of m.mats) mt.emissive.setHex(hex); }
