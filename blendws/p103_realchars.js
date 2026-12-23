// ---------- realistic characters (beta): skinned, textured people near the camera ----------
// Within ~25 m, up to 12 humans (and minotaurs) swap their procedural body for a skinned mesh built from MakeHuman CC0 assets
// (game_assets/chars/*.glb, fetched lazily after boot; see art/LICENSES.md). The skinned body is driven every frame from the
// game's own pivots (m.parts): no authored clips. Arms are re-solved with a two-bone IK on the realistic proportions and the held
// weapon is moved into the realistic hand. Any failure (file://, offline, no WebAssembly, the Node harness) leaves the procedural
// model untouched. Settings: "Realistic characters (beta)", on by default.
const RC = {
  st: 'idle', on: true, lib: {}, meta: {}, act: new Set(), cand: [], cap: 12, near: 25, far: 27, err: '',
  url: { human_m: 'assets/chars/human_m.glb.json', human_f: 'assets/chars/human_f.glb.json', halfelf_m: 'assets/chars/halfelf_m.glb.json', halforc_m: 'assets/chars/halforc_m.glb.json', dhampir_m: 'assets/chars/dhampir_m.glb.json', duergar_m: 'assets/chars/duergar_m.glb.json', aasimar_f: 'assets/chars/aasimar_f.glb.json', emberkin_f: 'assets/chars/emberkin_f.glb.json', firbolg_m: 'assets/chars/firbolg_m.glb.json', felinari_m: 'assets/chars/felinari_m.glb.json', saurian_m: 'assets/chars/saurian_m.glb.json', kobold_m: 'assets/chars/kobold_m.glb.json', minotaur: 'assets/chars/minotaur.glb.json', set_plate_m: 'assets/chars/set_plate_m.glb.json', set_plate_f: 'assets/chars/set_plate_f.glb.json', set_mail_m: 'assets/chars/set_mail_m.glb.json', set_mail_f: 'assets/chars/set_mail_f.glb.json' }, stats: { act: 0, cand: 0, ms: 0 },
};
const RC_KEY = 'sunderlands-realchars';
function rcAvail() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || typeof fetch !== 'function') return false;
  if (typeof process !== 'undefined' && process.versions && process.versions.node) return false;
  if (typeof location !== 'undefined' && location.protocol === 'file:') return false;
  if (typeof THREE === 'undefined' || !THREE.SkinnedMesh || !THREE.Quaternion || typeof glbVendor !== 'function' || typeof WebAssembly === 'undefined') return false;
  return true;
}
try { RC.on = lsGet(RC_KEY) !== '0'; } catch (e) {}
// ----- loading -----
function rcLoad() {   // sets up the loader only; each asset is fetched the first time a character needs it (rcNeed)
  if (RC.st !== 'idle') return;
  if (!rcAvail()) { RC.st = 'off'; return; }
  try { RC.V = glbVendor(); } catch (e) { RC.st = 'off'; RC.err = String(e); return; }
  RC.loader = new THREE.GLTFLoader(); RC.loader.setMeshoptDecoder(RC.V.MeshoptDecoder); RC.st = 'ready';
}
// RC.lib[k]: undefined = not asked for yet, 0 = loading, null = failed (stays procedural), object = ready
function rcNeed(k) {
  if (!RC.url[k] && /^(race|base|hair)_/.test(k)) RC.url[k] = 'assets/chars/' + k + '.glb.json';
  if (RC.st !== 'ready' || !RC.url[k] || RC.lib[k] !== undefined) return RC.lib[k];
  RC.lib[k] = 0; RC.busy = (RC.busy || 0) + 1;
  const V = RC.V, loader = RC.loader;
  fetch(RC.url[k]).then((r) => (r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)))).then((j) => { RC.meta[k] = j.rc || null; const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; })
    .then((buf) => V.MeshoptDecoder.ready.then(() => new Promise((ok, no) => loader.parse(buf, '', ok, no))))
    .then((gl) => { try { RC.lib[k] = rcPrep(k, gl); } catch (e) { RC.lib[k] = null; RC.err = k + ': ' + e; } RC.busy--; })
    .catch((e) => { RC.lib[k] = null; RC.err = k + ': ' + (e && e.message); RC.busy--; });
  return 0;
}
// bone names arrive sanitised by GLTFLoader ('hand.L' -> 'handL')
const RC_JN = { hips: 'hips', spine: 'spine', chest: 'chest', neck: 'neck', head: 'head', clavL: 'clav.L', uarmL: 'uarm.L', farmL: 'farm.L', handL: 'hand.L', clavR: 'clav.R', uarmR: 'uarm.R', farmR: 'farm.R', handR: 'hand.R', thighL: 'thigh.L', shinL: 'shin.L', footL: 'foot.L', thighR: 'thigh.R', shinR: 'shin.R', footR: 'foot.R' };
const RC_PART = { highelf: 1, woodelf: 1, darkelf: 1, dwarf: 1, orc: 1, halfling: 1, tiefling: 1, dragonborn: 1, goliath: 1, gnome: 1, goblin: 1,
  aasimar: 1, halfelf: 1, halforc: 1, duergar: 1, firbolg: 1,
  fey: 1, dhampir: 1, revenant: 1, emberkin: 1, undine: 1, shardborn: 1,   // batch 4
  beastkin: 1, felinari: 1, kobold: 1, minotaur: 1, saurian: 1 };   // batch 5   // batch 3: these also have legacy whole-body assets (RC_RACE); the part wins here (proof build)   // races drawn as base + race part
const RC_B = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'clavR', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
function rcPrep(kind, gl) {
  const root = gl.scene || gl.scenes[0];
  root.updateMatrixWorld(true);
  const by = {}, meshes = [];
  root.traverse((o) => { if (o.isBone) by[o.name.replace(/[^A-Za-z]/g, '')] = o; if (o.isMesh) meshes.push(o); });
  for (const n of RC_B) if (!by[n]) throw new Error('bone ' + n);
  const R = {}, tq = new THREE.Quaternion(), tp = new THREE.Vector3(), ts = new THREE.Vector3();
  for (const n of RC_B) { const b = by[n]; b.matrixWorld.decompose(tp, tq, ts); R[n] = { q: b.quaternion.clone(), p: b.position.clone(), wq: tq.clone(), wp: tp.clone(), par: RC_B.indexOf(b.parent && b.parent.name.replace(/[^A-Za-z]/g, '')) >= 0 ? b.parent.name.replace(/[^A-Za-z]/g, '') : null }; }
  for (const o of meshes) {
    const ms = Array.isArray(o.material) ? o.material : [o.material], nm = rcPiece(o);
    for (const mt of ms) {
      // the game's procedural colours are used as-is (no sRGB decode), so the textures must be too
      if (mt.map) { mt.map.encoding = THREE.LinearEncoding; mt.map.anisotropy = 4; mt.map.needsUpdate = true; }
      if (nm !== 'skin' && nm !== 'eyes' && nm !== 'hide') mt.side = THREE.DoubleSide; // open clothing shells, hair, coat skirt
      if (nm === 'hairc') { mt.alphaTest = 0.5; mt.transparent = false; mt.depthWrite = true; }
      if (nm === 'halo') { mt.emissive = new THREE.Color(1, 0.85, 0.45); mt.emissiveIntensity = 1.3; }
      if (RC_FIRE[kind] && nm === 'skin') { mt.emissive = new THREE.Color(1, 0.8, 0.6); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.7; }
      if (RC_FIRE[kind] && nm === 'hair') { mt.color = new THREE.Color(0.35, 0.12, 0.04); mt.emissive = new THREE.Color(0.9, 0.3, 0.05); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.5; } // smouldering scalp
      if (RC_FIRE[kind] && nm === 'hairc') { mt.emissive = new THREE.Color(1, 1, 1); mt.emissiveMap = mt.map; mt.emissiveIntensity = 1.1; } // flame cards: authored ember->yellow gradient, self-lit
      if (kind === 'aasimar_f' && (nm === 'hair' || nm === 'hairc')) { mt.emissive = new THREE.Color(0.55, 0.55, 0.6); mt.emissiveMap = mt.map; mt.emissiveIntensity = 0.35; } // faint silver sheen
      if (nm === 'eyes' && RC_GLOW[kind]) { mt.emissive = new THREE.Color(1, 1, 1); mt.emissiveMap = mt.map; mt.emissiveIntensity = RC_GLOW[kind]; } // glowing eyes (dhampir red, duergar orange)
      mt.envMapIntensity = 0.6; mt.needsUpdate = true;
    }
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); g.boundingSphere.radius += 0.6; // arms swing out of the bind pose
    o.castShadow = true; o.receiveShadow = false;
  }
  const L = { kind, root, R, headY: R.head.wp.y, len: { a: R.farmL.p.length(), b: R.handL.p.length() } };
  L.rc = RC.meta[kind] || null;   // race proportions + default build (from the .glb.json wrapper)
  return L;
}
function rcHair(S) { const f = RC_HAIRFIX[S.kind] || (S.part && (RC_HAIRFIX[S.part] || RC_HAIRFIX[S.part.replace(/_[mf]$/, '')])); return f ? f[(S.h >>> 7) % f.length] : S.hair; }
function rcPiece(o) { let p = o; while (p && !/^[hmsr]_/.test(p.name)) p = p.parent; return p ? p.name.slice(2) : ''; }
// ----- tints (texel medians of the baked atlases, so a tint of ratio 1 reproduces the authored look) -----
const RC_BASE = { belt: [0.3, 0.22, 0.15], skin: [0.8, 0.596, 0.478], hair: [0.604, 0.565, 0.533], shirt: [0.714, 0.659, 0.553], pants: [0.533, 0.514, 0.486], hide: [0.3, 0.3, 0.3], hairc: [0.6, 0.56, 0.52] }; // hide: brightness only (the authored dark mauve-brown of the sheet is kept)
const RC_LINEN = ['#5a5040', '#504838', '#564c3c', '#4c4434', '#5a4e40']; // displays as mid-tone undyed linen (~#b8a888) under the game's tone mapping
const RC_HAIRMUL = [0.8, 0.82, 0.88, 0.45]; // [r, g, b mul, desaturate] // the game's hair colours read orange under its tone mapping: a little darker and cooler
// race -> [asset stem, use the human body when this race has no asset for the sex]
const RC_RACE = { halfelf: ['halfelf', 0], halforc: ['halforc', 0], dhampir: ['dhampir', 0], duergar: ['duergar', 0], aasimar: ['aasimar', 1], emberkin: ['emberkin', 0], firbolg: ['firbolg', 0], felinari: ['felinari', 0], saurian: ['saurian', 0], kobold: ['kobold', 0] };
const RC_GLOW = { dhampir_m: 0.9, duergar_m: 1.0, aasimar_f: 0.8, emberkin_f: 1.0 };
const RC_FIRE = { emberkin_f: 1 };
const RC_PGLOW = { race_kobold: ['#ffd030', 0.5], race_saurian: ['#e0d040', 0.4], race_felinari: ['#ffb030', 0.35], race_duergar: ['#ff7a2a', 0.7], race_aasimar: ['#ffd27a', 0.45], race_dhampir: ['#ff2020', 0.6], race_revenant: ['#9ad0ff', 0.6], race_emberkin: ['#ff9a2a', 0.9], race_shardborn: ['#b070ff', 0.7] };
const RC_PEMIS = { race_emberkin: 1.6 };   // race skin texture self-lit (emberkin fissures)   // race parts: glowing eyes (colour, strength)
const RC_SKINMUL = { aasimar_f: [1.04, 0.98, 0.9] }; // warmer
const RC_AUTH = { felinari_m: 1, saurian_m: 1, kobold_m: 1 }; // fur / scale skin: authored colours (the sheet), not the game's skin colour // ember-cracked skin and flame hair: authored colours, self-lit
// races whose skin is canonical (sheet), not the game's colour: authored texture (texel median 'base') tinted to one of a few shades,
// stored ~0.55x of the displayed colour because the game's tone mapping lifts it (duergar: cool slate #6a6e7a..#8a8e9a on screen)
const RC_SKIN = { duergar_m: { base: [0.4, 0.412, 0.471], pal: ['#363b47', '#3f4450', '#484d59', '#31353f'] },
  firbolg_m: { base: [0.792, 0.592, 0.482], pal: ['#3e4a62', '#46526a', '#36425a', '#4a5468'] } };   // firbolg blue-grey
// canonical hair per race (sheet), replacing the game's colour: aasimar silver-white, firbolg tawny
// race-sheet skin for the base+part races (refs/races turnarounds): stored ~0.55-0.7x of the displayed colour (tone mapping lifts it)
const RC_SB = [0.8, 0.596, 0.478];
Object.assign(RC_SKIN, {
  race_orc: { base: RC_SB, pal: ['#6a7a58', '#627252', '#708060', '#5c6c4e'] },          // grey-green
  race_darkelf: { base: RC_SB, pal: ['#7a7488', '#80788f', '#726e80', '#847c92'] },      // ash-grey to lilac
  race_highelf: { base: RC_SB, pal: ['#d0aa92', '#d4ae98', '#caa48c'] },                 // pale ivory (texel-relative: stays shaded, not porcelain)
  race_woodelf: { base: RC_SB, pal: ['#a8724e', '#b07a54', '#9c6a48', '#b48058'] },      // bronze
  // batch 2 (race-sheet colours; Julian to confirm dragonborn: sheet bronze-olive vs the game's teal #3f8f7a)
  race_tiefling: { base: RC_SB, pal: ['#6a2626', '#622222', '#722a2a', '#5c2020'] },     // infernal red (deep crimson on screen)
  race_dragonborn: { base: RC_SB, pal: ['#7a6c46', '#726642', '#80704a', '#6c6040'] },   // bronze-olive scale
  race_goliath: { base: RC_SB, pal: ['#666e7e', '#5e6676', '#6e7686', '#586072'] },      // stone grey (cool: the game's warm light browns a neutral grey)
  race_gnome: { base: RC_SB, pal: ['#d6a28a', '#cf9a82', '#dca890'] },                   // ruddy fair
  race_goblin: { base: RC_SB, pal: ['#8c9446', '#848c40', '#949a4c', '#7e8640'] },       // yellow-green
  race_aasimar: { base: RC_SB, pal: ['#b07a40', '#a87238', '#b88248'] },                 // sun-golden
  race_halforc: { base: RC_SB, pal: ['#7c846a', '#747c62', '#828a70', '#6e765e'] },      // grey-green (lighter than orc)
  race_duergar: { base: RC_SB, pal: ['#4e5258', '#484c52', '#54585e', '#44484e'] },      // slate grey (neutral: the light adds the blue)
  race_firbolg: { base: RC_SB, pal: ['#5c6670', '#545e68', '#626c76', '#505a64'] },      // blue-grey (less lilac)
  race_fey: { base: RC_SB, pal: ['#b8a0c0', '#b098bc', '#c0a8c8'] },                     // lilac
  race_dhampir: { base: RC_SB, pal: ['#c4b8bc', '#bcb0b6', '#ccc0c4'] },                 // bloodless pale
  race_revenant: { base: RC_SB, pal: ['#8a9088', '#828a82', '#90948c'] },                // grave grey
  race_emberkin: { base: RC_SB, pal: ['#cc987a'] },                                      // authored charcoal + fissures (untinted)
  race_undine: { base: RC_SB, pal: ['#4a8a8a', '#448484', '#509090', '#3e7c80'] },       // sea teal
  race_shardborn: { base: RC_SB, pal: ['#6c80c8', '#6478c0', '#7488d0'] },               // crystal blue
  race_beastkin: { base: RC_SB, pal: ['#5c5650', '#66605a', '#544e48', '#6e6052'] },     // wolf grey / brown pelts
  race_felinari: { base: RC_SB, pal: ['#ac8450', '#a47c4a', '#b48c58'] },               // tawny (spots in the texture)
  race_kobold: { base: RC_SB, pal: ['#844a3c', '#7c4436', '#8c5042'] },                  // brick red scale
  race_minotaur: { base: RC_SB, pal: ['#4a3a30', '#42342c', '#524036'] },                // dark bull brown
  race_saurian: { base: RC_SB, pal: ['#6a7444', '#626c40', '#727c4a'] },                 // marsh olive scale
});
const RC_HAIRRACE = { race_highelf: ['#d8d8dc', '#e0e0e4', '#cfd0d6'], race_darkelf: ['#ececf0', '#e4e4ea', '#f2f2f4'], race_woodelf: ['#2a2019', '#30241a', '#261c15'],
  race_orc: ['#0c0d10', '#101114', '#0e0e12'], race_dwarf: ['#3a1812', '#421c14', '#341610'], race_halfling: ['#2c2017', '#33251a', '#271c14'],
  race_tiefling: ['#0c0b0c', '#100e0f', '#0e0c0c'], race_gnome: ['#4a2210', '#522612', '#441e0e'], race_goblin: ['#1e1912', '#241d15', '#1a1610'],
  race_aasimar: ['#d8d8dc', '#e0e0e4', '#cfd0d6'], race_halfelf: ['#2a1d14', '#33241a', '#3a2a1c'], race_halforc: ['#0e0e10', '#141312', '#100f10'],
  race_duergar: ['#6a6a6e', '#5e5e62', '#747478'], race_firbolg: ['#24221a', '#282618', '#201e16'],
  race_fey: ['#d8b0d8', '#e0b8e0', '#ccaad4'], race_dhampir: ['#d8d8dc', '#e0e0e4', '#cfd0d6'], race_dhampir_m: ['#0c0b0c', '#101012', '#0e0c0e'], race_revenant: ['#5a5a50', '#62625a', '#504e48'], race_undine: ['#24403e', '#283c36', '#223642'] };
const RC_HAIRFIX = Object.assign({ aasimar_f: ['#e0e0e8', '#ececf0', '#d6d8e0'], firbolg_m: ['#7a5a32', '#86643a', '#6e5230'] }, RC_HAIRRACE);
// ----- armour sets (class-sheet standard): which set pieces a humanoid wears, from its gear slots (t 0..3 + item name)
const RC_SETS_ON = false; // armour sets ship in the next report (set_plate/set_mail); off until then
const RC_CAPES = ['#26324e', '#5a1a22', '#2e3a2a', '#3a2a40'];
function rcSetWish(GR, o, sx) {
  const P = new Set(), t = (k) => (GR[k] ? GR[k].t : -1), n = (k) => (GR[k] && GR[k].n) || '';
  if (t('torso') === 3) { P.add('torso_plate'); P.add('cape'); } else if (t('torso') === 2) P.add('torso_mail');
  if (t('arms') === 3) P.add('arms_plate'); else if (t('arms') === 2 || t('torso') === 3) P.add('arms_mail');
  if (t('legs') === 3) P.add('legs_plate');
  if (t('boots') === 3) P.add('boots_plate');
  if (t('head') === 3) P.add(/Great|Visored/.test(n('head')) ? 'head_great' : 'head_sallet');
  else if (t('head') === 2) P.add(/Coif|Mail Hood/.test(n('head')) ? 'head_coif' : 'head_sallet');
  if (!P.size) return null;
  const files = [];
  if ([...P].some((p) => /plate|great|sallet|cape/.test(p))) files.push('set_plate_' + sx);
  if ([...P].some((p) => /mail|coif/.test(p))) files.push('set_mail_' + sx);
  return { pieces: P, files };
}
// set pieces hide the body pieces they cover
const RC_SETHIDE = { torso_plate: ['shirt', 'coat', 'mail', 'bodice'], torso_mail: ['shirt', 'coat', 'mail', 'bodice'], boots_plate: ['boots'],
  head_great: ['hair', 'hairc'], head_sallet: ['hair', 'hairc'], head_coif: ['hair', 'hairc'] };
function rcAddSets(m) {
  const S = m._rc, I = S.inst; if (!I || !S.wish || S.setDone) return;
  if (S.sets.some((k) => RC.lib[k] === 0 || RC.lib[k] === undefined)) return;   // wait until every file has arrived (or failed)
  S.setDone = true;
  const hide = new Set(); for (const p of S.wish) for (const h of RC_SETHIDE[p] || []) hide.add(h);
  for (const k of S.sets) {
    const L = RC.lib[k]; if (!L) continue;
    const root = THREE.SkeletonUtils.clone(L.root), skin = [];
    root.traverse((o) => { if (o.isSkinnedMesh) skin.push(o); });
    for (const o of skin) {
      const nm = rcPiece(o); if (!S.wish.has(nm)) { o.visible = false; continue; }
      // bind to the body instance's own bones (same rig, same rest pose): the set then follows every pose of the body
      const sk = new THREE.Skeleton(o.skeleton.bones.map((b) => I.by[b.name.replace(/[^A-Za-z]/g, '')] || b), o.skeleton.boneInverses);
      o.bind(sk, o.bindMatrix); o.castShadow = true; o.frustumCulled = true;
      if (nm === 'cape') o.material = rcTintMat(o.material, [0.78, 0.76, 0.72], S.capeC, 'cape');
      else if (S.gilt) o.material = rcTintMat(o.material, [1, 1, 1], S.gilt > 1 ? '#d8b070' : '#c4c6cc', 'gilt' + S.gilt);   // banneret warm steel, paragon gilt
    }
    root.traverse((o) => { if (o.isBone) o.visible = false; });
    I.model.add(root);
  }
  I.model.traverse((o) => { if (o.isMesh && hide.has(rcPiece(o)) && !/^s_/.test(o.parent && o.parent.name || '')) o.visible = false; });
  const lay = I.root.parent ? I.root.layers.mask : null; if (lay !== null) I.root.traverse((o) => { o.layers.mask = lay; });
}
// the race sheets' plain set (every base+part race unarmoured): undyed linen sleeveless tunic + linen trousers + rope belt
const RC_GREY = [0.59, 0.59, 0.59]; // race parts' hair atlas is neutral grey (hairgen.py): tint relative to grey, no colour cast
const RC_PLAIN = { tunic: ['#6e6a5c', '#726c5e', '#6a675a', '#74705f'], trousers: ['#5c584c', '#605a4e', '#57544a'], rope: '#5c4a32' }; // greige linen: reads as cloth beside every skin tone
const RC_TROUSERS = ['#3e2e22', '#4a3626', '#36291f', '#45382a', '#3a3026', '#4c3a2a'];
const RC_MATS = new Map();
function rcTintMat(mt, base, hex, key, mul, lum) {
  if (!hex) return mt;
  const k = mt.uuid + '|' + key + '|' + hex; let m = RC_MATS.get(k);
  if (!m) {
    m = mt.clone(); const c = new THREE.Color(hex);
    let r = c.r / base[0], g = c.g / base[1], b = c.b / base[2];
    if (lum) { const l = Math.min(1.5, Math.max(0.6, (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) / base[0])); r = g = b = l; }
    if (mul) { r *= mul[0]; g *= mul[1]; b *= mul[2]; if (mul[3]) { const l = (r + g + b) / 3; r += (l - r) * mul[3]; g += (l - g) * mul[3]; b += (l - b) * mul[3]; } }
    m.color.setRGB(Math.min(2.2, r), Math.min(2.2, g), Math.min(2.2, b));
    RC_MATS.set(k, m); if (RC_MATS.size > 400) RC_MATS.clear();
  }
  return m;
}
// what each humanoid is, noted at build time (cheap; no assets touched)
function rcNote(m, o) {
  if (!m || !o || m.shape !== 'humanoid') return;
  const look = o.look || (typeof RACE_LOOK !== 'undefined' && RACE_LOOK[o.rid]) || 'human';
  // body from o.sex (p104); a body with no asset yet (e.g. human_f) simply stays procedural, never the wrong sex
  const sx = o.sex === 'f' ? 'f' : 'm', race = RC_PART[o.rid] ? null : RC_RACE[o.rid];
  // candidates in order; the first one with a loaded asset is used (a race without an asset for this sex stays procedural,
  // except where RC_RACE lists the human body as a fallback)
  const part = RC_PART[o.rid] && !race ? 'race_' + o.rid + '_' + sx : null;   // shared base + a small race part (all-races plan)
  const kinds = o.rid === 'minotaur' && !RC_PART.minotaur ? ['minotaur'] : race ? [race[0] + '_' + sx].concat(race[1] ? ['human_' + sx] : []) : part ? ['base_' + sx] : look === 'human' && !o.robe ? ['human_' + sx] : null;
  const kind = kinds && kinds[0];
  if (!kind) return;
  let F = null; try { F = outfitFor(o, look, 1); } catch (e) {}
  const GR = o.gear || {}, coat = !!(GR.torso && (race ? GR.torso.t >= 1 : GR.torso.t === 1)) || !!o.rcCoat; // a race's signature set shows with any torso armour
  let hair = null; try { hair = hairColour(o); } catch (e) {}
  const h = (typeof hashStr === 'function' ? hashStr('rcp|' + (o.name || '') + (o.skin || '')) >>> 0 : 0);
  const SW = RC_SETS_ON && kind && /^human_/.test(kind) ? rcSetWish(GR, o, sx) : null;
  m._rc = { kind, kinds, part, h, coat, sets: SW && SW.files, wish: SW && SW.pieces, gilt: o.tier >= 3 ? 2 : o.tier >= 2 ? 1 : 0, capeC: o.cape || (F && F.cloakC) || RC_CAPES[h % RC_CAPES.length], skin: o.skin || null, hair, shirt: RC_LINEN[(h >>> 3) % RC_LINEN.length], pants: RC_TROUSERS[h % RC_TROUSERS.length], inst: null, on: false, seen: 0 };
}
// ----- one skinned body per humanoid (made on first use, kept for reuse) -----
function rcMake(m) {
  const S = m._rc, L = RC.lib[S.kind]; if (!L || !THREE.SkeletonUtils) return null;
  const root = THREE.SkeletonUtils.clone(L.root), by = {};
  root.traverse((o) => {
    if (o.isBone) by[o.name.replace(/[^A-Za-z]/g, '')] = o;
    if (!o.isMesh) return;
    if (o.morphTargetInfluences) o.morphTargetInfluences.fill(0);   // build blends start off (the files carry default weights)
    const nm = rcPiece(o);
    o.castShadow = true; o.frustumCulled = true;
    if (nm === 'skin') { const SKP = (S.part && RC_SKIN[S.part.replace(/_[mf]$/, '')]) || RC_SKIN[S.kind]; if (SKP) o.material = rcTintMat(o.material, SKP.base, SKP.pal[(S.h >>> 5) % SKP.pal.length], 'skin'); else if (!RC_FIRE[S.kind] && !RC_AUTH[S.kind]) o.material = rcTintMat(o.material, RC_BASE.skin, S.skin, 'skin', RC_SKINMUL[S.kind]); }
    else if (nm === 'hair') { if (!RC_FIRE[S.kind]) o.material = rcTintMat(o.material, S.part ? RC_GREY : RC_BASE.hair, rcHair(S), 'hair', S.part ? [1, 1, 1, 0] : RC_HAIRMUL); }
    else if (nm === 'hairc') { if (!RC_FIRE[S.kind]) o.material = rcTintMat(o.material, S.part ? RC_GREY : RC_BASE.hairc, rcHair(S), 'hairc', S.part ? [1, 1, 1, 0] : RC_HAIRMUL); o.castShadow = false; } // alpha-tested strand cards
    else if (nm === 'shirt') { o.material = rcTintMat(o.material, RC_BASE.shirt, S.part ? RC_PLAIN.tunic[(S.h >>> 3) % RC_PLAIN.tunic.length] : S.shirt, 'shirt'); o.visible = !S.coat; } // undyed linen tunic // fully covered by jerkin + mail
    else if (nm === 'pants') o.material = rcTintMat(o.material, RC_BASE.pants, S.part && !S.coat ? RC_PLAIN.trousers[S.h % RC_PLAIN.trousers.length] : S.pants, 'pants');
    else if (nm === 'belt' && S.part && !S.coat) o.material = rcTintMat(o.material, RC_BASE.belt, RC_PLAIN.rope, 'belt');
    else if (nm === 'hide') o.material = rcTintMat(o.material, RC_BASE.hide, S.skin, 'hide', null, true);
    else if (nm === 'coat' || nm === 'mail' || nm === 'metal') o.visible = S.coat;
    else if (nm === 'bodice') o.visible = !S.coat && !S.part; // women's plain set: laced bodice over the tunic (race parts: the sheets' bare tunic)
    else if (nm === 'feet') { o.visible = false; S.feetMat = o; }   // bare feet: shown by barefoot races in the plain set (rcApplyPart)
  });
  // every skin-bearing piece wears the one tinted skin material (head, hands, bare torso/arms, feet): no mask seam
  let skm = null; root.traverse((o) => { if (o.isMesh && rcPiece(o) === 'skin') skm = o.material; });
  if (skm) root.traverse((o) => { if (o.isMesh && (rcPiece(o) === 'bare' || rcPiece(o) === 'feet')) o.material = skm; });
  // the exported bodies face +Z; the game's people face -Z: a half-turn pivot above the model (drive maths stays in model space)
  const flip = new THREE.Group(); flip.add(root); flip.rotation.y = 0; flip.name = 'rc_' + S.kind; flip.userData.rc = 1;
  const I = { root: flip, model: root, by, L };
  if (S.part && RC.lib[S.part]) { rcApplyPart(m, I, RC.lib[S.part]); for (const k of S.hairK || []) if (RC.lib[k]) rcApplyHair(m, I, RC.lib[k], RC.lib[S.part].rc || {}); }
  return I;
}
// ----- race part on the shared base (all-races plan) -----
// r_* meshes replace the base's h_* ones (keeping the instance's tinted materials), r_x_* extras attach, the build morphs are set,
// and the instance's skeleton takes the race proportions: torso/shoulder/hip offsets move, limb segments stretch (bone scale along
// the bone, child compensated) so the meshes follow. The drive maths uses the same proportional rest (I.L.R).
function rcApplyPart(m, I, PL) {
  const S = m._rc, rc = PL.rc || {}, base = {};
  I.model.traverse((o) => { if (o.isMesh) base[rcPiece(o)] = o; });
  const proot = THREE.SkeletonUtils.clone(PL.root), skin = [];
  proot.traverse((o) => { if (o.isSkinnedMesh) skin.push(o); });
  for (const o of skin) {
    const nm = rcPiece(o), b = base[nm];
    const sk = new THREE.Skeleton(o.skeleton.bones.map((bn) => I.by[bn.name.replace(/[^A-Za-z]/g, '')] || bn), o.skeleton.boneInverses);
    o.bind(sk, o.bindMatrix); o.castShadow = nm !== 'hairc'; o.frustumCulled = true;
    if (b) {
      const own = o.material && o.material.map && o.material.name !== 'rc_slot' ? o.material.map : null;   // the race's own skin marks (scars, freckles)
      if (own) { const k = 'race|' + b.material.uuid + '|' + S.part + '|' + nm; let mm = RC_MATS.get(k); if (!mm) { mm = b.material.clone(); mm.map = own; own.encoding = THREE.LinearEncoding; if (nm === 'bare') mm.normalMap = null;   // own UVs: the atlas normal map would sample at random
        const pe = RC_PEMIS[S.part.replace(/_[mf]$/, '')]; if (pe) { mm.emissive = new THREE.Color(1, 1, 1); mm.emissiveMap = own; mm.emissiveIntensity = pe; } RC_MATS.set(k, mm); } o.material = mm; }
      else o.material = b.material;
      o.visible = b.visible; b.visible = false; b.userData.rcPart = 1;
    } else if (/^x_hair/.test(nm) && base.hair) {   // bun / topknot: the race hair texture on the instance's tinted hair material
      const own = o.material && o.material.map, k = 'racex|' + base.hair.material.uuid + '|' + S.part; let mm = RC_MATS.get(k);
      if (!mm) { mm = base.hair.material.clone(); if (own) { mm.map = own; own.encoding = THREE.LinearEncoding; } RC_MATS.set(k, mm); } o.material = mm;
    }
    if (nm === 'skin') S.skinMat = o.material;
  }
  if (S.skinMat) for (const k of ['bare', 'feet']) if (base[k]) base[k].material = S.skinMat;
  if (S.skinMat) for (const o of skin) if (/^x_sk/.test(rcPiece(o))) {   // tails, ears, fins: the race skin tint on the extra's own skin-median swatch
    const own = o.material && o.material.map, k = 'xsk|' + S.skinMat.uuid; let mm = RC_MATS.get(k);
    if (!mm) { mm = S.skinMat.clone(); if (own) { mm.map = own; own.encoding = THREE.LinearEncoding; } mm.emissiveMap = null; mm.emissiveIntensity = 0; RC_MATS.set(k, mm); }
    o.material = mm;
  }
  const PG = RC_PGLOW[S.part.replace(/_[mf]$/, '')];
  if (PG) for (const o of skin) if (rcPiece(o) === 'eyes') { const k = 'pglow|' + S.part; let mm = RC_MATS.get(k); if (!mm) { mm = o.material.clone(); mm.emissive = new THREE.Color(PG[0]); mm.emissiveIntensity = PG[1]; RC_MATS.set(k, mm); } o.material = mm; }
  for (const o of skin) if (/^x_flame/.test(rcPiece(o))) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(1, 0.5, 0.1); o.material.emissiveIntensity = 1.4; o.castShadow = false; }
  for (const o of skin) if (/^x_cr_/.test(rcPiece(o))) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0.45, 0.4, 0.9); o.material.emissiveIntensity = 0.35; }
  for (const o of skin) if (/^x_wing/.test(rcPiece(o))) { o.material = o.material.clone(); o.material.depthWrite = false; o.material.emissive = new THREE.Color(0.35, 0.4, 0.6); o.material.emissiveIntensity = 0.5; o.castShadow = false; }
  for (const o of skin) if (rcPiece(o) === 'x_halo') { o.material = o.material.clone(); o.material.emissive = new THREE.Color(1, 0.85, 0.45); o.material.emissiveIntensity = 1.3; o.castShadow = false; }
  if (rc.bald) for (const k of ['hair', 'hairc']) if (base[k]) { base[k].visible = false; base[k].userData.rcPart = 1; }   // bald races (no hairstyle file)   // the race skin (overlays included) on every skin mesh
  if (rc.feet && !S.coat && base.feet && base.skin) {   // barefoot in the plain set
    base.feet.visible = true; if (base.boots) base.boots.visible = false;
  }
  proot.traverse((o) => { if (o.isBone) o.visible = false; });
  I.model.add(proot);
  // proportions
  const ts = rc.scale || {}, t = (n) => ts[RC_JN[n]] || 1, R0 = I.L.R, Rr = {};
  for (const n of RC_B) Rr[n] = Object.assign({}, R0[n], { p: R0[n].p.clone() });
  for (const n of ['spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'uarmL', 'uarmR', 'thighL', 'thighR']) { Rr[n].p.multiplyScalar(t(n)); I.by[n].position.copy(Rr[n].p); }
  for (const [a, b, c] of [['thighL', 'shinL', 'footL'], ['thighR', 'shinR', 'footR'], ['uarmL', 'farmL', 'handL'], ['uarmR', 'farmR', 'handR']]) {
    const sb = t(b), sc = t(c); Rr[b].p.multiplyScalar(sb); Rr[c].p.multiplyScalar(sc);
    I.by[a].scale.y = sb; I.by[b].scale.y = sc / sb; I.by[c].scale.y = 1 / sc;   // the segment geometry stretches with its bone
  }
  // world rest positions again; then drop the hips so the feet stay on the ground
  const wp = {};
  for (const n of RC_B) { const r = Rr[n]; wp[n] = r.par ? wp[r.par].clone().add(r.p.clone().applyQuaternion(R0[r.par].wq)) : r.p.clone(); }
  const dy = (wp.footL.y + wp.footR.y) / 2 - (R0.footL.wp.y + R0.footR.wp.y) / 2;
  Rr.hips.p.y -= dy; I.by.hips.position.copy(Rr.hips.p);
  for (const n of RC_B) { wp[n].y -= dy; Rr[n].wp = wp[n]; }
  I.L = Object.assign({}, I.L, { R: Rr, headY: Rr.head.wp.y, len: { a: Rr.farmL.p.length(), b: Rr.handL.p.length() } });
  // build: the race default plus the game's body type (wider / narrower than average); width then comes from the morphs
  const bs = m.body.scale, bx = bs.x / bs.y, mo = rc.morph || {};
  const W = Object.assign({}, mo, rc.fist ? { fist: rc.fist } : {}, { heavy: Math.min(1, (mo.heavy || 0) + Math.max(0, (bx - 1) * 3)), slim: Math.min(1, (mo.slim || 0) + Math.max(0, (1 - bx) * 3)) });
  I.model.traverse((o) => {   // every build blend the race names (heavy, slim, brawn, barrel), on every piece, body and part alike
    if (!o.isMesh || !o.morphTargetDictionary) return;
    const d = o.morphTargetDictionary; o.morphTargetInfluences.fill(0); for (const k in W) if (d[k] !== undefined) o.morphTargetInfluences[d[k]] = W[k];
  });
  S.wx = 0; S.armsOut = rc.armsOut || 0; S.power = rc.power || 0;
}
// ----- hairstyle library (hair_<style>_<sex>: built on the shared base head, reused by every race) -----
// r_hair / r_hairc replace the base fallback hair; r_x_ring* keep their own metal material. The race fits the style to its head with a
// scale about the head centre (rc.hairfit.scalp | jaw, from the race part), folded into each skinned mesh's bind matrix.
function rcApplyHair(m, I, HL, prc) {
  const S = m._rc, base = {};
  I.model.traverse((o) => { if (o.isMesh && !o.userData.rcHair) base[rcPiece(o)] = base[rcPiece(o)] || o; });
  const f = (prc.hairfit || {})[(HL.rc && HL.rc.fit) || 'scalp'], M = new THREE.Matrix4();
  if (f) { const c = f.c, s = f.s, t = f.t || [0, 0, 0]; M.makeTranslation(c[0] + t[0], c[1] + t[1], c[2] + t[2]).multiply(new THREE.Matrix4().makeScale(s[0], s[1], s[2])).multiply(new THREE.Matrix4().makeTranslation(-c[0], -c[1], -c[2])); }
  const root = THREE.SkeletonUtils.clone(HL.root), skin = [];
  root.traverse((o) => { if (o.isSkinnedMesh) skin.push(o); });
  for (const o of skin) {
    const nm = rcPiece(o), b = base[nm === 'hairc' ? 'hairc' : nm === 'hair' ? 'hair' : ''] ;
    const sk = new THREE.Skeleton(o.skeleton.bones.map((bn) => I.by[bn.name.replace(/[^A-Za-z]/g, '')] || bn), o.skeleton.boneInverses);
    o.bind(sk, M.clone().multiply(o.bindMatrix)); o.castShadow = nm !== 'hairc'; o.frustumCulled = true; o.userData.rcHair = 1;
    const own = o.material && o.material.map, src = b || (/^x_hair/.test(nm) ? base.hair : null);
    if (src && own) {
      const k = 'hairlib|' + src.material.uuid + '|' + HL.kind; let mm = RC_MATS.get(k);
      if (!mm) { mm = src.material.clone(); mm.map = own; own.encoding = THREE.LinearEncoding; if (nm === 'hairc') { mm.alphaTest = 0.5; mm.transparent = false; mm.side = THREE.DoubleSide; } RC_MATS.set(k, mm); }
      o.material = mm;
    }
    if (b) { b.visible = false; b.userData.rcPart = 1; }
  }
  root.traverse((o) => { if (o.isBone) o.visible = false; });
  I.model.add(root);
}
let RCV = null; // scratch maths objects, made on first use (the Node harness has no real THREE)
function rcV() { return RCV || (RCV = { qF: new THREE.Quaternion(), qa: new THREE.Quaternion(), qgi: new THREE.Quaternion(), v: new THREE.Vector3(), v2: new THREE.Vector3(), s: new THREE.Vector3(), inv: new THREE.Matrix4(), Y: new THREE.Vector3(0, 1, 0), X: new THREE.Vector3(1, 0, 0) }); }
function rcKeep(m) {
  const P = m.parts, keep = new Set();
  const add = (o) => o && o.traverse((c) => keep.add(c));
  add(P.wp);
  if (m.hand && m.hand.shield && P.elL) for (let i = 1; i < P.elL.children.length; i++) add(P.elL.children[i]);
  return keep;
}
function rcAttach(m) {
  const S = m._rc; if (S.on) return true;
  if (!S.inst) { S.inst = rcMake(m); if (!S.inst) return false; }
  const keep = rcKeep(m); S.hid = [];
  m.body.traverse((o) => { if ((o.isMesh || o.isLine) && o.visible && !keep.has(o)) { o.visible = false; S.hid.push(o); } });
  m.g.add(S.inst.root); S.inst.root.visible = true; S.on = true;
  // follow the procedural model's draw layers (far culling puts everything on layer 1)
  const lay = m.body.layers.mask; S.inst.root.traverse((o) => { o.layers.mask = lay; });
  return true;
}
function rcDetach(m) {
  const S = m._rc; if (!S || !S.on) return;
  S.on = false;
  if (S.hid) for (const o of S.hid) o.visible = true; S.hid = null;
  if (S.sh) for (const c of S.sh) c.matrixAutoUpdate = true; S.sh = null;
  if (S.inst && S.inst.root.parent) S.inst.root.parent.remove(S.inst.root);
  // the weapon pivot is re-placed by the next animHuman, nothing else to undo
}
// ----- driving the skinned body from the game's pivots -----
// a pivot's rotation as seen in model space: F^-1 * Qp * F (F = the half-turn), from world: qModel^-1 * Qp_world * F
function rcPivQ(p, out) { p.matrixWorld.decompose(RCV.v, out, RCV.s); return out.premultiply(RCV.qgi).multiply(RCV.qF); }
function rcLocal(pt, out) { return out.copy(pt).applyMatrix4(RCV.inv); }
function rcDrive(m) {
  rcAddSets(m); rcV(); const S = m._rc, I = S.inst, L = I.L, R = L.R, B = I.by, P = m.parts, root = I.root, g = m.g;
  // place + scale: the realistic head sits where the procedural head pivot sits
  const bs = m.body.scale, k = Math.max(0.2, (bs.y * (P.head ? P.head.position.y : 2.0)) / L.headY), wx = S.wx === 0 ? 1 : Math.pow(bs.x / bs.y, 0.6), wz = S.wx === 0 ? 1 : Math.pow(bs.z / bs.y, 0.6);
  root.position.copy(m.body.position); root.scale.set(k * wx, k, k * wz);
  g.updateMatrixWorld(true);
  I.model.matrixWorld.decompose(RCV.v, RCV.qgi, RCV.s); RCV.qgi.invert();
  RCV.inv.copy(I.model.matrixWorld).invert();
  const W = {}, Pp = {};
  const fk = (n) => { const r = R[n], pw = W[r.par], pp = Pp[r.par]; Pp[n] = r.par ? pp.clone().add(RCV.v2.copy(r.p).applyQuaternion(pw)) : r.p.clone(); };
  const setW = (n, wq) => { const r = R[n]; W[n] = wq; B[n].quaternion.copy(r.par ? RCV.qa.copy(W[r.par]).invert().multiply(wq) : wq); fk(n); };
  const rest = (n) => { const r = R[n]; setW(n, r.par ? W[r.par].clone().multiply(r.q) : r.q.clone()); };
  const qU = rcPivQ(m.upper || m.body, new THREE.Quaternion());
  rest('hips');
  setW('spine', qU.clone().multiply(R.spine.wq));
  rest('chest');
  const qH = P.head ? rcPivQ(P.head, new THREE.Quaternion()) : qU.clone();
  const nk = W.chest.clone().multiply(R.neck.q); setW('neck', nk.slerp(qH.clone().multiply(R.neck.wq), 0.5));
  setW('head', qH.clone().multiply(R.head.wq));
  // legs: thigh follows the leg pivot, the knee bends on the back-swing, the foot keeps the leg's heading
  for (const s of ['L', 'R']) {
    const lp = s === 'L' ? P.legL : P.legR; if (!lp) { rest('thigh' + s); rest('shin' + s); rest('foot' + s); continue; }
    const qL = rcPivQ(lp, new THREE.Quaternion()), rx = lp.rotation.x;
    setW('thigh' + s, qL.clone().multiply(R['thigh' + s].wq));
    const bend = 0.06 + 1.05 * Math.max(0, -rx) + 0.3 * Math.max(0, rx), ax = RCV.v.copy(RCV.X).applyQuaternion(qL);
    const qk = new THREE.Quaternion().setFromAxisAngle(ax, -bend);
    setW('shin' + s, qk.multiply(qL.clone().multiply(R['shin' + s].wq)));
    setW('foot' + s, qL.clone().multiply(R['foot' + s].wq));
  }
  // arms: two-bone IK on the realistic lengths toward the game's hand targets
  rest('clavL'); rest('clavR');
  // PROPOSAL (needs Julian's OK; heavy races only, rc.power): power idle -- while the game idles the arms (hands-on-hips rest) the arms
  // hang heavy with fists, elbows out and a little forward, shoulders dropped and rolled forward. Fades in with the game's idle blend.
  const wpOn = !!(P.wp && P.wp.visible !== false && P.wp.children.length);
  const pw = S.power && !wpOn && !(m.atk > 0) ? Math.min(1, m.idleK || 0) * S.power : 0;
  if (pw) for (const s of ['L', 'R']) {
    fk('uarm' + s); const sx = Math.sign(Pp['uarm' + s].x - Pp['clav' + s].x) || (s === 'L' ? 1 : -1);
    const qd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -sx * 0.14 * pw).multiply(new THREE.Quaternion().setFromAxisAngle(RCV.Y, -sx * 0.16 * pw));
    setW('clav' + s, qd.multiply(W['clav' + s].clone()));
  }
  const a = L.len.a, b = L.len.b, H = m.hand || {}, kk = H.k || 1, mainL = !!H.left;
  const game = (s) => {
    const sh = s === 'L' ? P.armL : P.armR, el = s === 'L' ? P.elL : P.elR; if (!sh || !el) return null;
    const Sg = rcLocal(RCV.v.setFromMatrixPosition(sh.matrixWorld), new THREE.Vector3());
    const Eg = rcLocal(RCV.v.setFromMatrixPosition(el.matrixWorld), new THREE.Vector3());
    const Hw = el.localToWorld(new THREE.Vector3(0, -ARM_L2 * kk, 0)), Hg = rcLocal(Hw, new THREE.Vector3());
    return { sh, el, Sg, Eg, Hg, Hw, Lg: Sg.distanceTo(Eg) + Eg.distanceTo(Hg) };
  };
  const solve = (s, gm, T) => {
    const Sr = Pp['uarm' + s] || (fk('uarm' + s), Pp['uarm' + s]);
    const d = T.clone().sub(Sr), dl0 = d.length() || 1e-4, u = d.multiplyScalar(1 / dl0), dl = Math.min(Math.max(dl0, Math.abs(a - b) + 0.02), (a + b) * 0.995);
    const pole = gm.Eg.clone().sub(gm.Sg); pole.addScaledVector(u, -pole.dot(u));
    if (pole.lengthSq() < 1e-8) { pole.set(s === 'L' ? -1 : 1, -0.5, 0.3); pole.addScaledVector(u, -pole.dot(u)); }
    pole.normalize();
    if (S.armsOut) {   // heavy races: elbows swing out to the side (akimbo, broad), not straight back
      const lat = new THREE.Vector3(Math.sign(Sr.x) || 1, 0, 0.15 + 0.35 * (pw || 0)); lat.addScaledVector(u, -lat.dot(u));
      if (lat.lengthSq() > 1e-6) { pole.multiplyScalar(1 - S.armsOut).addScaledVector(lat.normalize(), S.armsOut); pole.addScaledVector(u, -pole.dot(u)).normalize(); }
    }
    const ca = Math.min(1, Math.max(-1, (a * a + dl * dl - b * b) / (2 * a * dl))), sa = Math.sqrt(1 - ca * ca);
    const v = u.clone().multiplyScalar(ca).addScaledVector(pole, sa), E = Sr.clone().addScaledVector(v, a), Hh = Sr.clone().addScaledVector(u, dl);
    const qA = rcPivQ(gm.sh, new THREE.Quaternion()).multiply(R['uarm' + s].wq), dA = RCV.v.copy(RCV.Y).applyQuaternion(qA);
    setW('uarm' + s, new THREE.Quaternion().setFromUnitVectors(dA.normalize(), v).multiply(qA));
    const qF = rcPivQ(gm.el, new THREE.Quaternion()).multiply(R['farm' + s].wq), dF = RCV.v.copy(RCV.Y).applyQuaternion(qF), w = Hh.clone().sub(E).normalize();
    const sF = new THREE.Quaternion().setFromUnitVectors(dF.normalize(), w); SW[s] = sF;
    setW('farm' + s, sF.clone().multiply(qF));
    rest('hand' + s);
    return Pp['hand' + s].clone().addScaledVector(RCV.v.copy(RCV.Y).applyQuaternion(W['hand' + s]), 0.075); // palm
  };
  const SW = {}; fk('uarmL'); fk('uarmR');
  const gM = game(mainL ? 'L' : 'R'), gO = game(mainL ? 'R' : 'L'), sM = mainL ? 'L' : 'R', sO = mainL ? 'R' : 'L';
  const reach = (gm, s) => { fk('uarm' + s); const Sr = Pp['uarm' + s]; const T = Sr.clone().add(gm.Hg.clone().sub(gm.Sg).multiplyScalar((a + b) / Math.max(0.05, gm.Lg)));
    if (pw) { const sx = Math.sign(Sr.x) || 1; T.lerp(Sr.clone().add(new THREE.Vector3(sx * 0.16 * (a + b), -0.86 * (a + b), 0.12 * (a + b))), pw); }
    return T; };
  let D = null;
  if (gM) {
    const palm = solve(sM, gM, reach(gM, sM));
    if (P.wp && P.wp.visible !== false) D = palm.sub(gM.Hg);
  } else { rest('uarm' + sM); rest('farm' + sM); rest('hand' + sM); }
  if (gO) {
    const grip = D && gM && gO.Hg.distanceTo(gM.Hg) < 0.55 / k;
    solve(sO, gO, grip ? gO.Hg.clone().add(D) : reach(gO, sO));
  } else { rest('uarm' + sO); rest('farm' + sO); rest('hand' + sO); }
  // a shield rides on the realistic forearm: keep its pose relative to the game's forearm, moved onto the realistic one
  if (H.shield && P.elL && SW.L && P.elL.children.length > 1) {
    const el = P.elL, Eg = new THREE.Vector3().setFromMatrixPosition(el.matrixWorld), Er = I.model.localToWorld(Pp.farmL.clone());
    const qM = RCV.qa.copy(RCV.qgi).invert(), qw = qM.clone().multiply(SW.L).multiply(RCV.qgi);
    const Dm = new THREE.Matrix4().makeTranslation(Er.x, Er.y, Er.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(qw)).multiply(new THREE.Matrix4().makeTranslation(-Eg.x, -Eg.y, -Eg.z));
    const eInv = new THREE.Matrix4().copy(el.matrixWorld).invert(), A = eInv.multiply(Dm).multiply(el.matrixWorld);
    S.sh = S.sh || [];
    for (let i = 1; i < el.children.length; i++) {
      const c = el.children[i]; if (c.userData.rc) continue;
      if (S.sh.indexOf(c) < 0) S.sh.push(c);
      c.updateMatrix(); c.matrixAutoUpdate = false; c.matrix.premultiply(A); c.matrixWorldNeedsUpdate = true;
    }
  }
  // the held weapon goes into the realistic hand
  if (D && P.wp && P.wp.parent) {
    const from = gM.Hw, to = I.model.localToWorld(gM.Hg.clone().add(D));
    const wpw = RCV.v.setFromMatrixPosition(P.wp.matrixWorld).add(to.sub(from));
    P.wp.position.copy(P.wp.parent.worldToLocal(wpw));
  }
}
// ----- hooks -----
{
  const bh = buildHumanoid;
  buildHumanoid = function (o) { const m = bh.apply(this, arguments); try { rcNote(m, o); } catch (e) {} return m; };
  const ah = animHuman;
  animHuman = function (m, t, mv, dt) {
    const r = ah.apply(this, arguments);
    const S = m && m._rc; if (!S) return r;
    if (RC.st === 'idle') { RC.st = 'wait'; setTimeout(() => { RC.st = 'idle'; rcLoad(); }, 1500); } // after boot, never in its way
    if (RC.st !== 'ready') return r;
    if (!RC.lib[S.kind]) {   // fetch this body on first need; fall back down the candidate list only once a fetch has failed
      let k = null;
      for (const q of S.kinds || [S.kind]) { const v = rcNeed(q); if (v) { k = q; break; } if (v === 0) break; }
      if (!k) return r; S.kind = k;
    }
    if (S.part && !rcNeed(S.part)) return r;   // the race part is required: until it arrives (or if it fails) the procedural model stays
    if (S.part && !S.hairK) S.hairK = (((RC.lib[S.part] || {}).rc || {}).hairs || []).map((h) => 'hair_' + h);   // the race's hairstyle files
    if (S.hairK && S.hairK.some((k) => rcNeed(k) === 0)) return r;   // wait for them (a failed one is simply left out)
    if (S.sets) for (const k of S.sets) rcNeed(k);
    const pv = typeof CPV !== 'undefined' && CPV.m === m; // the creation preview always shows it
    if (pv) { if (RC.on) { if (rcAttach(m)) try { rcDrive(m); } catch (e) { RC.err = String(e); rcDetach(m); } } else rcDetach(m); return r; }
    S.seen = RC.frame; RC.cand.push(m);
    if (S.on) try { const t0 = performance.now(); rcDrive(m); RC.stats.ms += performance.now() - t0; } catch (e) { RC.err = String(e); rcDetach(m); RC.act.delete(m); }
    return r;
  };
  RC.frame = 0;
  // once per frame, before drawing: the nearest few within range get the realistic body
  const rm = renderMain;
  renderMain = function () {
    try { rcSelect(); } catch (e) { RC.err = String(e); }
    return rm.apply(this, arguments);
  };
}
function rcSelect() {
  RC.frame++;
  const C = RC.cand; RC.cand = [];
  const cam = G.camera && G.camera.position;
  if (!RC.on || RC.st !== 'ready' || !cam) { for (const m of RC.act) rcDetach(m); RC.act.clear(); RC.stats.act = 0; return; }
  const list = [];
  for (const m of C) {
    const g = m.g; if (!g.parent || !g.visible || m._pfc) continue;
    const e = g.matrixWorld.elements, dx = e[12] - cam.x, dy = e[13] - cam.y, dz = e[14] - cam.z, d2 = dx * dx + dy * dy + dz * dz;
    const lim = m._rc.on ? RC.far : RC.near; if (d2 < lim * lim) list.push([d2, m]);
  }
  list.sort((p, q) => p[0] - q[0]);
  const want = new Set(); for (let i = 0; i < list.length && want.size < RC.cap; i++) want.add(list[i][1]);
  for (const m of RC.act) if (!want.has(m) && (RC.frame - m._rc.seen > 2 || !m.g.parent || C.indexOf(m) >= 0)) { rcDetach(m); RC.act.delete(m); }
  for (const m of want) if (!RC.act.has(m)) { if (rcAttach(m)) { RC.act.add(m); try { rcDrive(m); } catch (e) { RC.err = String(e); rcDetach(m); RC.act.delete(m); } } }
  RC.stats.act = RC.act.size; RC.stats.cand = C.length; RC.stats.ms = 0;
}
// ----- settings: "Realistic characters (beta)" -----
function setRealChars(on) { RC.on = !!on; lsSet(RC_KEY, on ? '1' : '0'); if (!RC.on) { for (const m of RC.act) rcDetach(m); RC.act.clear(); try { if (typeof CPV !== 'undefined' && CPV.m) rcDetach(CPV.m); } catch (e) {} } }
{
  const os = openSettings;
  openSettings = function () {
    const r = os.apply(this, arguments);
    try {
      const box = $('ttset'), done = box && box.querySelector('#stdone'), row = done && done.parentNode;
      if (row && !box.querySelector('[data-k="rchar"]')) {
        const d = document.createElement('div'); d.className = 'rw';
        d.innerHTML = '<span>Realistic characters (beta)</span><span class="seg"><button type="button" data-k="rchar" data-v="1" class="' + (RC.on ? 'on' : '') + '">On</button><button type="button" data-k="rchar" data-v="0" class="' + (RC.on ? '' : 'on') + '">Off</button></span>';
        row.parentNode.insertBefore(d, row);
        const oc = box.onclick;
        box.onclick = (e) => { const b = e.target.closest && e.target.closest('[data-k="rchar"]'); if (b) { setRealChars(+b.dataset.v === 1); openSettings(); return; } return oc && oc.call(box, e); };
      }
    } catch (e) {}
    return r;
  };
}
