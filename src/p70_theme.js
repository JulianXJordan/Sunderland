// ---------- calamity themes: every calamity repaints the land, the sky, the sun and the moon ----------
// g: ground [dark, light] and how far to pull toward it; leaf/grass/rock: plant and stone colours; sky/fog: the heavens;
// part: falling particles [colour, size, fall, drift, opacity]; sun/moon: what hangs in the sky; fx: a sky effect; back: what looms on the horizon;
// flora: new plants and debris in every biome; dress: how the calamity's monsters are decorated; stint: tint on painted plants; water: the sea's colour
const THEME = {
  hollow: { g: ['#3a4038', '#5a6258'], k: 0.45, leaf: ['#4a5a4a', '#5a6a5a'], grass: '#5a6a58', rock: '#6a6e70', sky: ['#5a6a78', '#a8b4b8'], fog: '#8a9aa0', sk: 0.6, part: ['#bff0e8', 0.1, 0.15, 0.4, 0.6], sun: 'pale', moon: 'moon', moonC: '#d8f0ee', fx: 'wisps', back: 'graves', flora: { cf_grave: 1.2, cf_deadtree: 1.4, cf_bonepile: 0.4 }, dress: 'shadow', stint: [0.8, 0.88, 0.9], water: '#2a4a50' },
  ash: { g: ['#2a2220', '#4a3a32'], k: 0.6, leaf: ['#3a2a22', '#4a3226'], grass: '#4a3a2a', rock: '#3a302c', sky: ['#5a4038', '#a87a5a'], fog: '#8a6a5a', sk: 0.7, part: ['#ff9a50', 0.14, -0.8, 1.6, 0.9], sun: 'red', sunC: '#ff6a2a', moon: 'red', moonC: '#c85a3a', fx: 'smoke', back: 'volcano', flora: { cf_charred: 1.6, cf_lava: 0.4, cf_d_ash: 2 }, dress: 'fire', stint: [0.75, 0.6, 0.5], water: '#3a2a22' },
  blight: { g: ['#3a4a22', '#5a6a2a'], k: 0.45, leaf: ['#5a6a2a', '#6a7a3a'], grass: '#6a7a3a', rock: '#5a5a48', sky: ['#6a7a5a', '#b8c098'], fog: '#9aa880', sk: 0.6, part: ['#b8ff8a', 0.14, 0.4, 0.3, 0.6], sun: 'pale', sunC: '#e8f0b0', moon: 'green', fx: 'pods', back: 'mushrooms', flora: { cf_mushroom: 1, cf_mycel: 0.8, cf_d_moss: 1.6 }, dress: 'venom', stint: [0.9, 1, 0.7], water: '#3a4a2a' },
  drown: { g: ['#3a4a48', '#5a6a62'], k: 0.45, leaf: ['#3a5a4a', '#4a6a58'], grass: '#4a6a58', rock: '#5a6a68', sky: ['#4a6a7a', '#a8c0c4'], fog: '#8aa8ac', sk: 0.6, part: ['#a8c4e8', 0.12, -6, 1.4, 0.5], sun: 'pale', moon: 'moon', fx: 'none', back: 'wrecks', flora: { cf_kelp: 1.4, cf_ribs: 0.2, cf_d_brine: 1.2 }, dress: 'tide', stint: [0.8, 0.95, 0.95], water: '#1e4a5a' },
  brass: { g: ['#4a4030', '#6a5a40'], k: 0.45, leaf: ['#5a5a3a', '#6a6a44'], grass: '#7a6a44', rock: '#6a6050', sky: ['#7a7060', '#c8b898'], fog: '#a89a80', sk: 0.6, part: ['#e8c890', 0.1, 0.2, 2.2, 0.4], sun: 'haze', sunC: '#ffd8a0', moon: 'ring', fx: 'smoke', back: 'chimneys', flora: { cf_gear: 1.2, cf_spring: 0.6, cf_rustpile: 0.6 }, dress: 'steel', stint: [0.95, 0.85, 0.65], water: '#3a4a40' },
  sunder: { g: ['#2a2440', '#4a3e68'], k: 0.5, leaf: ['#4a3a6a', '#5a4a80'], grass: '#5a4a7a', rock: '#3a3458', sky: ['#1e1838', '#5a4a80'], fog: '#4a4068', sk: 0.75, part: ['#d8c8ff', 0.12, 0.1, 0.6, 0.8], sun: 'eclipse', sunC: '#b89aff', moon: 'cracked', moonC: '#c8b8ff', fx: 'meteors', back: 'craters', flora: { cf_crystal: 1.4, cf_floatrock: 0.8, cf_meteor: 0.3 }, dress: 'void', stint: [0.7, 0.65, 1], water: '#1e1a3a' },
  frost: { g: ['#b8c8d4', '#e4eef4'], k: 0.65, leaf: ['#c8dce8', '#e0eef6'], grass: '#c8dce4', rock: '#9ab0c0', sky: ['#7a9ab8', '#dfeef6'], fog: '#c8dce8', sk: 0.65, part: ['#ffffff', 0.2, -2, 1, 0.8], sun: 'pale', sunC: '#e8f6ff', moon: 'blue', fx: 'aurora', back: 'crystals', flora: { cf_icicle: 1.4, cf_shard: 0.6 }, dress: 'frost', stint: [0.85, 0.95, 1.1], water: '#6a9ab8' },
  blood: { g: ['#3a1e22', '#5a2a2e'], k: 0.5, leaf: ['#7a1a22', '#9a2a2e'], grass: '#7a2a2e', rock: '#4a3034', sky: ['#4a1a22', '#a85a5a'], fog: '#7a3a3e', sk: 0.7, part: ['#ff4a5a', 0.1, -0.3, 0.6, 0.6], sun: 'red', sunC: '#ff3a3a', moon: 'red', moonC: '#ff3a3a', fx: 'none', back: 'spires', flora: { cf_redtree: 1.4, cf_d_blood: 1.2 }, dress: 'blood', stint: [1, 0.55, 0.55], water: '#4a1418' },
  rust: { g: ['#5a3a24', '#8a5a34'], k: 0.6, leaf: ['#8a4a22', '#a85a2a'], grass: '#8a5a30', rock: '#6a4a3a', sky: ['#8a6a52', '#c8a07a'], fog: '#a8826a', sk: 0.7, part: ['#c86a2a', 0.14, -0.6, 1.2, 0.8], sun: 'haze', sunC: '#ffb070', moon: 'cracked', moonC: '#c87a4a', fx: 'smoke', back: 'chimneys', flora: { cf_girder: 1.2, cf_gear: 0.6, cf_rustpile: 1.4, cf_d_rust: 2.4 }, dress: 'rust', stint: [1.1, 0.72, 0.5], water: '#5a3a22' },
  veins: { g: ['#4a1a22', '#6a2a30'], k: 0.6, leaf: ['#8a1a2a', '#a82a3a'], grass: '#7a2a32', rock: '#5a3038', sky: ['#3a0a14', '#a8304a'], fog: '#7a2a3a', sk: 0.8, part: ['#c8102a', 0.12, -5, 0.6, 0.7], sun: 'eclipse', sunC: '#ff6a7a', moon: 'red', moonC: '#ff2a3a', fx: 'veins', back: 'heart', flora: { cf_veintree: 1.4, cf_pod: 0.8, cf_d_blood: 2 }, dress: 'veins', stint: [1, 0.5, 0.55], water: '#5a0a14' },
  glassfrost: { g: ['#8aa8c4', '#c8e0f0'], k: 0.65, leaf: ['#a8c8e8', '#d0e8f8'], grass: '#b8d4e8', rock: '#7a90b0', sky: ['#3a3a7a', '#a8b8e8'], fog: '#a8bcd8', sk: 0.75, part: ['#e8f8ff', 0.16, -3, 1.8, 0.9], sun: 'shattered', sunC: '#e8f8ff', moon: 'cracked', moonC: '#c8e8ff', fx: 'aurora', back: 'crystals', flora: { cf_shard: 1.6, cf_pane: 0.8, cf_d_glass: 1.6 }, dress: 'glass', stint: [0.8, 0.95, 1.15], water: '#5a8ab8' },
  quake: { g: ['#2a2a2e', '#4a4a50'], k: 0.6, leaf: ['#3a4038', '#4a5048'], grass: '#4a5048', rock: '#3a3a40', sky: ['#2a2e38', '#6a6e78'], fog: '#5a5e68', sk: 0.75, part: ['#8a9aaa', 0.1, -4, 0.3, 0.5], sun: 'pale', sunC: '#c8d0e0', moon: 'cracked', moonC: '#a8b8d8', fx: 'cracks', back: 'statue', flora: { cf_weepstone: 1.2, cf_d_brine: 2.2, cf_deadtree: 0.6 }, dress: 'quake', stint: [0.6, 0.65, 0.7], water: '#141418' },
  voidweed: { g: ['#1a1626', '#2e2440'], k: 0.65, leaf: ['#2a1e3a', '#3a2a4e'], grass: '#3a2a52', rock: '#2a2638', sky: ['#120e28', '#4a3a78'], fog: '#3a2e5a', sk: 0.8, part: ['#c8a8ff', 0.12, 0.2, 0.5, 0.8], sun: 'pale', sunC: '#d8c8ff', moon: 'twin', moonC: '#c8a8ff', fx: 'pods', back: 'tree', flora: { cf_thorn: 1.6, cf_starbloom: 1.2, cf_d_spore: 1 }, dress: 'thorn', stint: [0.55, 0.45, 0.9], water: '#1a1430' },
  pyre: { g: ['#1e2228', '#3a3634'], k: 0.6, leaf: ['#3a3a34', '#4a4038'], grass: '#4a4238', rock: '#2a2a2e', sky: ['#2a3a48', '#a87a5a'], fog: '#6a7078', sk: 0.7, part: ['#e8e8e8', 0.24, 1.2, 1.4, 0.35], sun: 'haze', sunC: '#ff8a4a', moon: 'red', moonC: '#ff7a3a', fx: 'smoke', back: 'volcano', flora: { cf_vent: 1.2, cf_coral: 1.2, cf_lava: 0.6, cf_d_brine: 1 }, dress: 'pyre', stint: [0.75, 0.7, 0.7], water: '#5a3a2a' },
  tick: { g: ['#4a4038', '#6a5e50'], k: 0.5, leaf: ['#6a5a3a', '#7a6a48'], grass: '#7a6a4a', rock: '#6a6058', sky: ['#4a5060', '#a8a8a8'], fog: '#8a8a88', sk: 0.7, part: ['#d8c8ff', 0.08, 0, 2.6, 0.6], sun: 'blackhole', sunC: '#d8b8ff', moon: 'clock', fx: 'rings', back: 'clocktower', flora: { cf_clock: 1, cf_gear: 1.2, cf_spring: 0.8 }, dress: 'clock', stint: [0.9, 0.85, 0.75], water: '#3a4048' },
  starfall: { g: ['#2a2430', '#4a3a3a'], k: 0.55, leaf: ['#3a3a5a', '#4a4a6a'], grass: '#4a4a5a', rock: '#2a2834', sky: ['#140e2a', '#6a3a6a'], fog: '#3a2e4a', sk: 0.8, part: ['#ffc070', 0.12, -1.2, 0.8, 0.7], sun: 'blackhole', sunC: '#ffb060', moon: 'ring', moonC: '#c8a0ff', fx: 'meteors', back: 'craters', flora: { cf_meteor: 1.2, cf_floatrock: 1, cf_crystal: 0.4, cf_d_ash: 1 }, dress: 'star', stint: [0.7, 0.6, 0.85], water: '#1e1430' },
  dust: { g: ['#8a8070', '#b0a48c'], k: 0.65, leaf: ['#8a8470', '#a09880'], grass: '#a09a84', rock: '#9a8e78', sky: ['#7a7468', '#c8bca4'], fog: '#a89e88', sk: 0.8, part: ['#d8ccb0', 0.16, 0.2, 4.5, 0.55], sun: 'haze', sunC: '#f0e0b0', moon: 'pale', fx: 'none', back: 'pyramids', flora: { cf_obelisk: 0.5, cf_bonepile: 1.2, cf_d_salt: 1.4 }, dress: 'dust', stint: [0.95, 0.9, 0.78], water: '#7a7060' },
  velvet: { g: ['#0e0c14', '#1e1a28'], k: 0.75, leaf: ['#1a1624', '#241e30'], grass: '#221c2e', rock: '#1a1820', sky: ['#04030a', '#1a1428'], fog: '#120e1c', sk: 0.9, part: ['#3a3248', 0.12, 0.1, 0.8, 0.6], sun: 'none', moon: 'eye', moonC: '#e8e0a0', fx: 'eyes', back: 'spires', flora: { cf_shadowspire: 1, cf_eyestalk: 0.8, cf_deadtree: 0.8 }, dress: 'velvet', stint: [0.4, 0.38, 0.5], water: '#06050a' },
  gilded: { g: ['#8a6a20', '#c8a040'], k: 0.6, leaf: ['#c8a030', '#e0b840'], grass: '#c8a838', rock: '#a8882a', sky: ['#7a6020', '#e8c870'], fog: '#c8a858', sk: 0.75, part: ['#ffe080', 0.1, -0.2, 0.6, 0.8], sun: 'gold', sunC: '#ffe070', moon: 'gold', moonC: '#ffd860', fx: 'none', back: 'domes', flora: { cf_goldstatue: 0.8, cf_coins: 1, cf_d_gold: 1.6 }, dress: 'gold', stint: [1.2, 0.95, 0.4], water: '#a8801a' },
  sonic: { g: ['#3a3448', '#5a4a5a'], k: 0.5, leaf: ['#4a4a6a', '#5a5a7a'], grass: '#5a5a70', rock: '#4a4458', sky: ['#2a2a5a', '#a86a6a'], fog: '#6a5a7a', sk: 0.75, part: ['#bfe8ff', 0.08, 0, 3, 0.5], sun: 'pale', sunC: '#d8f0ff', moon: 'cracked', moonC: '#9ae8ff', fx: 'cracks', back: 'forks', flora: { cf_fork: 1, cf_bell: 0.8, cf_d_glass: 1.2 }, dress: 'sonic', stint: [0.8, 0.75, 0.95], water: '#2a2a48' },
  bog: { g: ['#2a3224', '#3e4a32'], k: 0.6, leaf: ['#3a4a2a', '#4a5a34'], grass: '#4a5a38', rock: '#4a4a3e', sky: ['#3a4844', '#8a9a90'], fog: '#6a7a72', sk: 0.8, part: ['#9affc8', 0.1, 0.2, 0.2, 0.7], sun: 'pale', sunC: '#d8e8d8', moon: 'green', fx: 'wisps', back: 'deadtrees', flora: { cf_reedlamp: 1.2, cf_deadtree: 1, cf_book: 0.4, cf_d_moss: 1.4, cf_d_brine: 1 }, dress: 'bog', stint: [0.7, 0.85, 0.7], water: '#2a3424' },
  glassstorm: { g: ['#9a8050', '#c8a870'], k: 0.6, leaf: ['#a8905a', '#c0a868'], grass: '#b8a068', rock: '#8a7a60', sky: ['#a8782a', '#f0c880'], fog: '#d0a868', sk: 0.85, part: ['#ffe0a8', 0.12, 0.1, 6, 0.7], sun: 'gold', sunC: '#fff0b0', moon: 'pale', fx: 'none', back: 'crystals', flora: { cf_glassspire: 1.2, cf_d_glass: 2 }, dress: 'glass', stint: [1.1, 0.9, 0.6], water: '#a88a50' },
  mycel: { g: ['#2a1e30', '#4a3050'], k: 0.6, leaf: ['#6a3a7a', '#8a4a8a'], grass: '#5a3a68', rock: '#3a2e40', sky: ['#1e1030', '#7a4a8a'], fog: '#4a3058', sk: 0.8, part: ['#e09aff', 0.14, 0.5, 0.4, 0.8], sun: 'pale', sunC: '#f0d0ff', moon: 'green', moonC: '#d07aff', fx: 'pods', back: 'mushrooms', flora: { cf_mushroom: 1.6, cf_mycel: 1.4, cf_d_spore: 1.6 }, dress: 'mycel', stint: [0.75, 0.5, 0.9], water: '#2a1a34' },
  foundry: { g: ['#1a1614', '#3a2a22'], k: 0.65, leaf: ['#2a2220', '#3a2a24'], grass: '#3a2a22', rock: '#2a2422', sky: ['#3a1a10', '#c86a2a'], fog: '#7a3a20', sk: 0.8, part: ['#ffa040', 0.12, 1.2, 1.4, 0.9], sun: 'red', sunC: '#ff7a20', moon: 'red', moonC: '#ff8a30', fx: 'smoke', back: 'volcano', flora: { cf_lava: 1.2, cf_anvil: 0.4, cf_charred: 1, cf_d_ash: 1.4 }, dress: 'forge', stint: [0.7, 0.5, 0.4], water: '#ff6a1a' },
  echo: { g: ['#6a6a78', '#9a9aa8'], k: 0.55, leaf: ['#8a8aa0', '#a0a0b8'], grass: '#8a8aa0', rock: '#7a7a88', sky: ['#4a4068', '#b8b0d8'], fog: '#8a84a8', sk: 0.75, part: ['#e8e0ff', 0.08, 0, 0.4, 0.7], sun: 'twin', sunC: '#f0e8ff', moon: 'twin', moonC: '#e0d8ff', fx: 'none', back: 'mirrors', flora: { cf_mirror: 1, cf_shard: 0.4, cf_d_glass: 1 }, dress: 'mirror', stint: [0.8, 0.8, 0.95], water: '#8a8aa8' },
  drought: { g: ['#b89a6a', '#e0c898'], k: 0.65, leaf: ['#9a8a5a', '#b0a068'], grass: '#b8a470', rock: '#a8906a', sky: ['#c8783a', '#f0d0a0'], fog: '#e0b888', sk: 0.8, part: ['#ffffff', 0.08, 0.1, 3, 0.4], sun: 'haze', sunC: '#fff0c0', moon: 'pale', fx: 'none', back: 'ribs', flora: { cf_salt: 1.2, cf_ribs: 0.4, cf_bonepile: 0.6, cf_d_salt: 2.4 }, dress: 'salt', stint: [1.05, 0.9, 0.65], water: '#e8e0d0', dry: true },
  deep: { g: ['#142026', '#24343a'], k: 0.65, leaf: ['#1e3a3a', '#2a4a48'], grass: '#2a4a48', rock: '#1e2a30', sky: ['#020a10', '#14343a'], fog: '#0e2228', sk: 0.9, part: ['#5affe8', 0.1, 0.3, 0.3, 0.8], sun: 'none', moon: 'lure', moonC: '#9affe8', fx: 'lures', back: 'trench', flora: { cf_anglerlamp: 1, cf_tubeworm: 1, cf_kelp: 1, cf_d_brine: 1 }, dress: 'deep', stint: [0.4, 0.6, 0.65], water: '#04141a' },
  feathers: { g: ['#3a3634', '#5a5450'], k: 0.55, leaf: ['#3a3634', '#4a4440'], grass: '#5a5248', rock: '#5a5650', sky: ['#2a2a30', '#8a8478'], fog: '#6a6660', sk: 0.8, part: ['#1a1a1e', 0.18, -0.6, 2.4, 0.9], sun: 'eclipse', sunC: '#ffd08a', moon: 'pale', fx: 'birds', back: 'roost', flora: { cf_nest: 0.8, cf_featherstake: 1, cf_bonepile: 1.4, cf_d_salt: 0.6 }, dress: 'feather', stint: [0.7, 0.68, 0.66], water: '#2a2a2e' },
};
let THEME_ID = null, THEME_NOW = null;
const BIOME_ORIG = {};
const PROPS_ORIG = {};
function snapBiomes() {
  if (Object.keys(BIOME_ORIG).length) return;
  for (const k in BIOMES) { const B = BIOMES[k]; BIOME_ORIG[k] = { g: B.g && B.g.slice(), fog: B.fog, sky: B.sky && B.sky.slice(), leaf: B.leaf && B.leaf.slice(), grass: B.grass, rock: B.rock, amb: B.amb }; }
  for (const k in PROPS_BY_BIOME) PROPS_ORIG[k] = Object.assign({}, PROPS_BY_BIOME[k]);
}
const DEF_LEAF = ['#3f8a34', '#4a9a3c'];
function applyThemeData(id) {
  snapBiomes();
  const T = id ? THEME[id] : null;
  THEME_ID = T ? id : null; THEME_NOW = T;
  for (const k in BIOME_ORIG) {
    const B = BIOMES[k], O = BIOME_ORIG[k];
    B.g = O.g && O.g.slice(); B.fog = O.fog; B.sky = O.sky && O.sky.slice(); B.leaf = O.leaf && O.leaf.slice(); B.grass = O.grass; B.rock = O.rock;
    if (!T || !O.g) continue;
    const dg = !!B.dg, k1 = T.k * (dg ? 0.5 : 1), ks = T.sk * (dg ? 0.4 : 1);
    B.g = [mixHex(O.g[0], T.g[0], k1), mixHex(O.g[1], T.g[1], k1)];
    if (O.fog) B.fog = mixHex(O.fog, T.fog, ks);
    if (O.sky) B.sky = [mixHex(O.sky[0], T.sky[0], ks), mixHex(O.sky[1], T.sky[1], ks)];
    const L = O.leaf || DEF_LEAF;
    if (T.leaf) B.leaf = [mixHex(L[0], T.leaf[0], 0.75), mixHex(L[1], T.leaf[1], 0.75)];
    if (T.grass) B.grass = mixHex(O.grass || '#7a9a3a', T.grass, 0.7);
    if (T.rock) B.rock = mixHex(O.rock || '#7a7a72', T.rock, 0.6);
  }
  for (const k in PROPS_ORIG) {
    const P = Object.assign({}, PROPS_ORIG[k]);
    if (T && T.flora && !(BIOMES[k] && BIOMES[k].dg)) {
      // calamity flora move in; the old trees thin out under the worst of them
      const heavy = T.k >= 0.6 ? 0.55 : 0.8;
      for (const q in P) if (q !== 'rock' && q !== 'boulder' && q !== 'cliff') P[q] *= heavy;
      for (const q in T.flora) P[q] = (P[q] || 0) + T.flora[q] * (q.indexOf('cf_d_') === 0 ? 1.4 : 1.6);
    }
    PROPS_BY_BIOME[k] = P;
  }
  if (G.water && G.water.material && G.water.material.color) try {
    if (!G._waterOrig) G._waterOrig = { c: G.water.material.color.getHex(), o: G.water.material.opacity };
    G.water.material.color.setHex(T && T.water ? hexInt(T.water) : G._waterOrig.c);
    G.water.material.opacity = T && T.dry ? 0.95 : G._waterOrig.o;
  } catch (e) {}
}
// ---------- calamity flora ----------
const CFL = {}; // kind -> (add, s, r) -> collider radius
CFL.cf_girder = (A, s, r) => { const t = r.range(-0.5, 0.5); A(GEO.box, 0, 2.2 * s, 0, 0.5 * s, 4.6 * s, 0.18 * s, '#7a4022', t, 0, 0.3); A(GEO.box, 0.2 * s, 2.2 * s, 0, 0.08 * s, 4.6 * s, 0.7 * s, '#6a3a20', t, 0, 0.3); A(GEO.box, -0.2 * s, 2.2 * s, 0, 0.08 * s, 4.6 * s, 0.7 * s, '#8a4a28', t, 0, 0.3); A(GEO.dod, 0, 0.2, 0, 1.6 * s, 0.6 * s, 1.4 * s, '#5a3a28'); return 0.6 * s; };
CFL.cf_gear = (A, s, r) => { const R = r.range(1.2, 2.2) * s, col = r.chance(0.5) ? '#8a6a3a' : '#6a4a30'; A(GEO.cyl8, 0, R * 0.7, 0, R * 2, 0.4 * s, R * 2, col, Math.PI / 2 + r.range(-0.3, 0.3), 0, 0); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; A(GEO.box, Math.cos(a) * R, R * 0.7 + Math.sin(a) * R, 0, 0.36 * s, 0.36 * s, 0.38 * s, col, 0, 0, a); } A(GEO.cyl8, 0, R * 0.7, 0, 0.5 * s, 0.6 * s, 0.5 * s, '#3a2a1e', Math.PI / 2, 0, 0); return R * 0.6; };
CFL.cf_rustpile = (A, s, r) => { for (let i = 0; i < 6; i++) A(i % 2 ? GEO.box : GEO.cyl8, r.range(-1, 1) * s, 0.3 * s + i * 0.12, r.range(-1, 1) * s, r.range(0.4, 1.4) * s, r.range(0.2, 0.6) * s, r.range(0.4, 1.2) * s, i % 3 ? '#7a4426' : '#4a8a6a', r.range(-0.6, 0.6), r.range(0, 3), r.range(-0.6, 0.6)); return 1.1 * s; };
CFL.cf_veintree = (A, s, r) => { const h = 3.4 * s; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; A(GEO.cyl8, Math.cos(a) * 0.25 * s, h / 2, Math.sin(a) * 0.25 * s, 0.25 * s, h, 0.25 * s, i % 2 ? '#6a1a24' : '#8a2230', Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; A(GEO.cyl8, Math.cos(a) * 1.1 * s, h + 0.4 * s, Math.sin(a) * 1.1 * s, 0.14 * s, 2.4 * s, 0.14 * s, '#7a1a28', Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); A(GEO.sph, Math.cos(a) * 2 * s, h + 1 * s, Math.sin(a) * 2 * s, 0.6 * s, 0.6 * s, 0.6 * s, '#c82a3a'); } return 0.6 * s; };
CFL.cf_pod = (A, s, r) => { A(GEO.sph2, 0, 0.7 * s, 0, 1.4 * s, 1.6 * s, 1.3 * s, '#8a1a2a'); A(GEO.sph, 0.25 * s, 1.1 * s, -0.3 * s, 0.5 * s, 0.5 * s, 0.5 * s, '#b02a3a'); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; A(GEO.cyl8, Math.cos(a) * 0.9 * s, 0.15, Math.sin(a) * 0.9 * s, 0.1 * s, 1.4 * s, 0.1 * s, '#5a0a14', Math.PI / 2, a, 0); } return 0.6 * s; };
CFL.cf_shard = (A, s, r) => { const n = r.int(3, 6); for (let i = 0; i < n; i++) { const h = r.range(1.5, 5) * s, a = r.range(0, TAU); A(GEO.cone4, Math.cos(a) * 0.5 * s, h / 2, Math.sin(a) * 0.5 * s, r.range(0.4, 0.9) * s, h, r.range(0.4, 0.9) * s, i % 2 ? '#bfe4f6' : '#e0f4ff', Math.sin(a) * 0.3, r.range(0, 3), Math.cos(a) * 0.3); } return 0.7 * s; };
CFL.cf_pane = (A, s, r) => { const h = r.range(3, 6) * s; A(GEO.box, 0, h / 2, 0, 2.2 * s, h, 0.14 * s, '#cfe8f6', r.range(-0.15, 0.15), 0, r.range(-0.2, 0.2)); A(GEO.box, 0, h * 0.45, 0.05, 0.5 * s, 1.1 * s, 0.1 * s, '#4a5a6a'); return 0.6 * s; };
CFL.cf_weepstone = (A, s, r) => { const h = r.range(2.5, 4.5) * s; A(GEO.boulderHi || GEO.dod, 0, h * 0.35, 0, 1.4 * s, h, 1.2 * s, '#3a3a40'); A(GEO.fsph, 0, h * 0.62, -0.55 * s, 0.7 * s, 0.9 * s, 0.4 * s, '#4a4a52'); for (const sx of [-1, 1]) { A(GEO.sph, sx * 0.18 * s, h * 0.68, -0.72 * s, 0.14 * s, 0.1 * s, 0.06 * s, '#0a0a10'); A(GEO.box, sx * 0.18 * s, h * 0.45, -0.7 * s, 0.06 * s, h * 0.45, 0.04 * s, '#101014'); } return 1 * s; };
CFL.cf_thorn = (A, s, r) => { const n = r.int(3, 5); for (let i = 0; i < n; i++) { const a = r.range(0, TAU), h = r.range(2, 4.5) * s; A(GEO.cone4, Math.cos(a) * 0.6 * s, h / 2, Math.sin(a) * 0.6 * s, 0.35 * s, h, 0.35 * s, '#16121e', Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5); for (let k = 0; k < 3; k++) A(GEO.cone4, Math.cos(a) * (0.6 + k * 0.4) * s, (0.8 + k * 0.9) * s, Math.sin(a) * (0.6 + k * 0.4) * s, 0.12 * s, 0.5 * s, 0.12 * s, '#d8c8ff', 0, 0, a); } return 0.8 * s; };
CFL.cf_starbloom = (A, s, r) => { A(GEO.cyl8, 0, 0.7 * s, 0, 0.12 * s, 1.4 * s, 0.12 * s, '#1e1428'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; A(GEO.cone4, Math.cos(a) * 0.4 * s, 1.5 * s, Math.sin(a) * 0.4 * s, 0.3 * s, 0.9 * s, 0.1 * s, '#7a4ab8', Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); } A(GEO.sph, 0, 1.55 * s, 0, 0.35 * s, 0.35 * s, 0.35 * s, '#e8d8ff'); return 0; };
CFL.cf_vent = (A, s, r) => { const h = r.range(2, 4.5) * s; A(GEO.cone, 0, h / 2, 0, 1.6 * s, h, 1.6 * s, '#2a2624'); A(GEO.cyl8, 0, h, 0, 0.6 * s, 0.2 * s, 0.6 * s, '#ff7a2a'); for (let i = 0; i < 3; i++) A(GEO.cone, r.range(-0.8, 0.8) * s, h * 0.5, r.range(-0.8, 0.8) * s, 0.8 * s, h * 0.6, 0.8 * s, '#3a3230'); return 0.9 * s; };
CFL.cf_coral = (A, s, r) => { for (let i = 0; i < 7; i++) { const a = r.range(0, TAU), h = r.range(0.8, 2.2) * s; A(GEO.cyl8, Math.cos(a) * 0.3 * s, h / 2, Math.sin(a) * 0.3 * s, 0.14 * s, h, 0.14 * s, i % 2 ? '#ff6a2a' : '#ffa040', Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6); } return 0; };
CFL.cf_clock = (A, s, r) => { const R = r.range(1, 1.8) * s, t = r.range(-0.4, 0.4); A(GEO.cyl8, 0, R * 0.6, 0, R * 2, 0.3 * s, R * 2, '#8a6a3a', Math.PI / 2 + t, 0, 0); A(GEO.cyl8, 0, R * 0.6, -0.12 * s, R * 1.7, 0.1 * s, R * 1.7, '#efe6cc', Math.PI / 2 + t, 0, 0); A(GEO.box, 0, R * 0.8, -0.2 * s, 0.08 * s, R * 0.7, 0.04, '#1a1410', t, 0, 0.6); A(GEO.box, 0, R * 0.7, -0.2 * s, 0.08 * s, R * 0.5, 0.04, '#1a1410', t, 0, -1.2); return R * 0.5; };
CFL.cf_spring = (A, s, r) => { for (let i = 0; i < 8; i++) A(GEO.cyl8, 0, 0.3 * s + i * 0.28 * s, 0, 1.2 * s, 0.1 * s, 1.2 * s, i % 2 ? '#a88a5a' : '#8a6a3a', 0.15, i * 0.4, 0); return 0.5 * s; };
CFL.cf_meteor = (A, s, r) => { A(GEO.dod, 0, 0.6 * s, 0, 2 * s, 1.5 * s, 1.8 * s, '#2a2428', r.range(0, 2), r.range(0, 3), 0); for (let i = 0; i < 5; i++) A(GEO.box, r.range(-0.7, 0.7) * s, 0.7 * s + r.range(-0.4, 0.4) * s, r.range(-0.7, 0.7) * s, 0.12 * s, 0.6 * s, 0.12 * s, '#7ae8ff', r.range(0, 3), r.range(0, 3), r.range(0, 3)); A(GEO.cyl8, 0, 0.05, 0, 5 * s, 0.1, 5 * s, '#1a1618'); return 1.1 * s; };
CFL.cf_floatrock = (A, s, r) => { for (let i = 0; i < 3; i++) A(GEO.dod, r.range(-1.5, 1.5) * s, r.range(2, 5) * s, r.range(-1.5, 1.5) * s, r.range(0.6, 1.4) * s, r.range(0.5, 1) * s, r.range(0.6, 1.4) * s, '#3a3440', r.range(0, 3), r.range(0, 3), 0); return 0; };
CFL.cf_obelisk = (A, s, r) => { const h = r.range(4, 8) * s; A(GEO.box, 0, h / 2, 0, 1.1 * s, h, 1.1 * s, '#b8a07a'); A(GEO.cone4, 0, h + 0.4 * s, 0, 1.5 * s, 0.9 * s, 1.5 * s, '#d8b040', 0, Math.PI / 4, 0); return 0.8 * s; };
CFL.cf_bonepile = (A, s, r) => { for (let i = 0; i < 5; i++) A(GEO.box, r.range(-0.8, 0.8) * s, 0.12, r.range(-0.8, 0.8) * s, 0.16 * s, 0.16 * s, r.range(0.8, 1.6) * s, '#e4dcc8', 0, r.range(0, 3), 0); A(GEO.fhead || GEO.sph, 0.2 * s, 0.3 * s, 0.1 * s, 0.5 * s, 0.55 * s, 0.55 * s, '#ece4d0'); for (let i = 0; i < 4; i++) A(GEO.cyl8, -0.4 * s + i * 0.15 * s, 0.25 * s, -0.4 * s, 0.05 * s, 0.7 * s, 0.05 * s, '#d8d0bc', 0, 0, Math.PI / 2 + 0.3); return 0; };
CFL.cf_shadowspire = (A, s, r) => { const n = r.int(2, 4); for (let i = 0; i < n; i++) { const h = r.range(4, 10) * s; A(GEO.cone4, r.range(-1, 1) * s, h / 2, r.range(-1, 1) * s, r.range(0.6, 1.1) * s, h, r.range(0.6, 1.1) * s, '#100c16', r.range(-0.1, 0.1), r.range(0, 3), r.range(-0.1, 0.1)); } return 0.9 * s; };
CFL.cf_eyestalk = (A, s, r) => { const h = r.range(1.5, 3) * s; A(GEO.cyl8, 0, h / 2, 0, 0.16 * s, h, 0.16 * s, '#1a1620', 0.2, 0, 0.1); A(GEO.sph, 0, h, -0.1 * s, 0.5 * s, 0.5 * s, 0.5 * s, '#e8e0b8'); A(GEO.sph, 0, h, -0.32 * s, 0.24 * s, 0.24 * s, 0.1 * s, '#2a2010'); return 0; };
CFL.cf_goldstatue = (A, s, r) => { const g = r.chance(0.5) ? '#d8b040' : '#c8a030'; A(GEO.box, 0, 0.3 * s, 0, 1.4 * s, 0.6 * s, 1.4 * s, '#a89070'); A(GEO.limb || GEO.cyl8, 0, 1.6 * s, 0, 0.7 * s, 1.6 * s, 0.5 * s, g); A(GEO.fhead || GEO.sph, 0, 2.7 * s, 0, 0.45 * s, 0.5 * s, 0.45 * s, g); for (const sx of [-1, 1]) A(GEO.cyl8, sx * 0.5 * s, 2.1 * s, -0.2 * s, 0.18 * s, 1.1 * s, 0.18 * s, g, -0.8 + sx * 0.4, 0, sx * 0.4); for (const sx of [-1, 1]) A(GEO.cyl8, sx * 0.18 * s, 0.9 * s, 0, 0.22 * s, 0.9 * s, 0.22 * s, g); return 0.7 * s; };
CFL.cf_coins = (A, s, r) => { A(GEO.cone, 0, 0.35 * s, 0, 2.4 * s, 0.7 * s, 2.4 * s, '#d8b040'); for (let i = 0; i < 6; i++) A(GEO.cyl8, r.range(-1.2, 1.2) * s, 0.06, r.range(-1.2, 1.2) * s, 0.4 * s, 0.06, 0.4 * s, '#f0d060'); if (r.chance(0.4)) A(GEO.box, 0.6 * s, 0.4 * s, 0.3 * s, 1 * s, 0.7 * s, 0.7 * s, '#6a4a2a'); return 0; };
CFL.cf_fork = (A, s, r) => { const h = r.range(3, 6) * s, t = r.range(-0.2, 0.2); A(GEO.cyl8, 0, h * 0.25, 0, 0.3 * s, h * 0.5, 0.3 * s, '#b8a8d8', t, 0, 0); for (const sx of [-1, 1]) A(GEO.box, sx * 0.45 * s, h * 0.72, 0, 0.3 * s, h * 0.5, 0.3 * s, '#d8c8f8', t, 0, 0); A(GEO.box, 0, h * 0.5, 0, 1.2 * s, 0.3 * s, 0.3 * s, '#b8a8d8', t, 0, 0); return 0.5 * s; };
CFL.cf_bell = (A, s, r) => { if (r.chance(0.5)) { A(GEO.cone, 0, 0.9 * s, 0, 2.2 * s, 1.8 * s, 2.2 * s, '#8a5a2a', r.range(0.6, 1.4), r.range(0, 3), 0); return 1 * s; } A(GEO.box, 0, 2 * s, 0, 0.3 * s, 4 * s, 0.3 * s, '#4a3a2a'); A(GEO.box, 0.7 * s, 3.9 * s, 0, 1.6 * s, 0.25 * s, 0.25 * s, '#4a3a2a'); A(GEO.cone, 1.3 * s, 3.1 * s, 0, 1.2 * s, 1.2 * s, 1.2 * s, '#a86a2a'); return 0.4 * s; };
CFL.cf_reedlamp = (A, s, r) => { for (let i = 0; i < 6; i++) A(GEO.cyl8, r.range(-0.5, 0.5) * s, 0.9 * s, r.range(-0.5, 0.5) * s, 0.06 * s, r.range(1.2, 2.2) * s, 0.06 * s, '#5a6a3a', r.range(-0.2, 0.2), 0, r.range(-0.2, 0.2)); A(GEO.sph, r.range(-0.6, 0.6) * s, r.range(1.8, 2.8) * s, r.range(-0.6, 0.6) * s, 0.3 * s, 0.3 * s, 0.3 * s, '#c8ffe0'); return 0; };
CFL.cf_book = (A, s, r) => { for (let i = 0; i < 5; i++) A(GEO.box, r.range(-0.3, 0.3) * s, 0.12 * s + i * 0.18 * s, r.range(-0.3, 0.3) * s, r.range(0.6, 0.9) * s, 0.16 * s, r.range(0.8, 1.1) * s, i % 2 ? '#4a3a2a' : '#5a4a32', 0, r.range(0, 1.5), r.range(-0.1, 0.1)); return 0; };
CFL.cf_glassspire = (A, s, r) => { const n = r.int(2, 5); for (let i = 0; i < n; i++) { const h = r.range(2, 7) * s, a = r.range(0, TAU); A(GEO.cone4, Math.cos(a) * 0.6 * s, h / 2, Math.sin(a) * 0.6 * s, r.range(0.5, 1) * s, h, r.range(0.5, 1) * s, i % 2 ? '#e8c880' : '#f0e0b0', Math.sin(a) * 0.35, r.range(0, 3), Math.cos(a) * 0.35); } return 0.8 * s; };
CFL.cf_mushroom = (A, s, r) => { const h = r.range(2.5, 5) * s, cap = THEME_ID === 'blight' ? '#8a6a2a' : '#8a3ab8'; A(GEO.cyl8, 0, h / 2, 0, 0.45 * s, h, 0.45 * s, '#d8c8d8'); A(GEO.sph2, 0, h, 0, 3.2 * s * (h / 4), 1.1 * s, 3.2 * s * (h / 4), cap); A(GEO.cyl8, 0, h - 0.15 * s, 0, 2.6 * s * (h / 4), 0.1, 2.6 * s * (h / 4), THEME_ID === 'blight' ? '#c8d878' : '#e0a8ff'); for (let i = 0; i < 5; i++) { const a = r.range(0, TAU); A(GEO.sph, Math.cos(a) * 0.9 * s, h + 0.4 * s, Math.sin(a) * 0.9 * s, 0.3 * s, 0.2 * s, 0.3 * s, '#f0d8ff'); } return 0.5 * s; };
CFL.cf_mycel = (A, s, r) => { A(GEO.sph2, 0, 0.1, 0, 2.4 * s, 0.9 * s, 2.2 * s, '#5a3a68'); for (let i = 0; i < 9; i++) A(GEO.sph, r.range(-1, 1) * s, 0.5 * s, r.range(-1, 1) * s, 0.25 * s, 0.25 * s, 0.25 * s, THEME_ID === 'blight' ? '#c8f07a' : '#e8a8ff'); return 0; };
CFL.cf_lava = (A, s, r) => { A(GEO.cyl8, 0, 0.05, 0, 4 * s, 0.1, 3.4 * s, '#ff7a1a'); A(GEO.cyl8, 0, 0.08, 0, 2.6 * s, 0.1, 2.2 * s, '#ffc040'); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; A(GEO.dod, Math.cos(a) * 2 * s, 0.2 * s, Math.sin(a) * 1.7 * s, 0.9 * s, 0.6 * s, 0.9 * s, '#1a1412'); } return 1.5 * s; };
CFL.cf_anvil = (A, s, r) => { A(GEO.box, 0, 0.5 * s, 0, 1.2 * s, 1 * s, 1.2 * s, '#3a3430'); A(GEO.box, 0, 1.2 * s, 0, 2 * s, 0.5 * s, 0.8 * s, '#2a2a2e'); A(GEO.cone4, 1.3 * s, 1.25 * s, 0, 0.4 * s, 0.8 * s, 0.4 * s, '#2a2a2e', 0, 0, -Math.PI / 2); A(GEO.box, 0, 1.5 * s, 0, 1 * s, 0.1 * s, 0.15 * s, '#ff8a2a'); return 0.9 * s; };
CFL.cf_mirror = (A, s, r) => { const h = r.range(3, 5.5) * s; A(GEO.box, 0, h / 2, 0, 1.8 * s, h, 0.2 * s, '#5a5468', r.range(-0.1, 0.1), 0, r.range(-0.1, 0.1)); A(GEO.box, 0, h / 2, -0.12 * s, 1.5 * s, h - 0.4 * s, 0.04 * s, '#d8d8f0', r.range(-0.1, 0.1), 0, 0); return 0.6 * s; };
CFL.cf_salt = (A, s, r) => { const n = r.int(3, 6); for (let i = 0; i < n; i++) { const h = r.range(1, 3.5) * s, a = r.range(0, TAU); A(GEO.box, Math.cos(a) * 0.6 * s, h / 2, Math.sin(a) * 0.6 * s, r.range(0.4, 0.8) * s, h, r.range(0.4, 0.8) * s, i % 2 ? '#f4f0e8' : '#e0dad0', Math.sin(a) * 0.3, r.range(0, 3), Math.cos(a) * 0.3); } return 0.7 * s; };
CFL.cf_ribs = (A, s, r) => { const L = 7; for (let i = 0; i < L; i++) for (const sx of [-1, 1]) { A(GEO.cyl8, sx * 1.6 * s, 2.4 * s, (i - L / 2) * 1.2 * s, 0.32 * s, 5 * s, 0.32 * s, '#e0d6c0', 0, 0, sx * 0.5); A(GEO.cyl8, sx * 2.6 * s, 4.6 * s, (i - L / 2) * 1.2 * s, 0.26 * s, 1.8 * s, 0.26 * s, '#d8ccb4', 0, 0, -sx * 0.6); } A(GEO.cyl8, 0, 0.3 * s, 0, 0.6 * s, L * 1.3 * s, 0.6 * s, '#d0c6ae', Math.PI / 2, 0, 0); return 2 * s; };
CFL.cf_anglerlamp = (A, s, r) => { const h = r.range(2, 4) * s; A(GEO.cyl8, 0, h / 2, 0, 0.1 * s, h, 0.1 * s, '#1a3a3a', 0.25, 0, 0); A(GEO.sph, 0, h, -h * 0.25, 0.5 * s, 0.5 * s, 0.5 * s, '#9affe8'); return 0; };
CFL.cf_tubeworm = (A, s, r) => { for (let i = 0; i < 6; i++) { const h = r.range(1, 2.6) * s, x = r.range(-0.6, 0.6) * s, z = r.range(-0.6, 0.6) * s; A(GEO.cyl8, x, h / 2, z, 0.22 * s, h, 0.22 * s, '#e8e0d0'); A(GEO.sph, x, h, z, 0.34 * s, 0.24 * s, 0.34 * s, '#e02a3a'); } return 0.5 * s; };
CFL.cf_nest = (A, s, r) => { A(GEO.cyl8, 0, 0.3 * s, 0, 2.6 * s, 0.6 * s, 2.6 * s, '#3a3028'); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; A(GEO.cyl8, Math.cos(a) * 1.2 * s, 0.5 * s, Math.sin(a) * 1.2 * s, 0.08 * s, 1.4 * s, 0.08 * s, i % 3 ? '#4a3a2e' : '#e0d6c0', Math.PI / 2, a + 1, 0); } for (let i = 0; i < 3; i++) A(GEO.sph, r.range(-0.4, 0.4) * s, 0.7 * s, r.range(-0.4, 0.4) * s, 0.4 * s, 0.5 * s, 0.4 * s, '#d8d0c0'); return 1 * s; };
CFL.cf_featherstake = (A, s, r) => { const h = 3.4 * s; A(GEO.cyl8, 0, h / 2, 0, 0.25 * s, h, 0.25 * s, '#3a3028', 0.1, 0, 0.1); A(GEO.cyl8, 0.6 * s, h * 0.8, 0, 0.12 * s, 1.6 * s, 0.12 * s, '#3a3028', 0, 0, -1.1); for (let i = 0; i < 3; i++) { const x = (i - 0.5) * 0.6 * s; A(GEO.sph, x, h * 0.85 + 0.25 * s, 0, 0.35 * s, 0.4 * s, 0.6 * s, '#121216'); A(GEO.cone4, x, h * 0.85 + 0.32 * s, -0.4 * s, 0.1 * s, 0.25 * s, 0.1 * s, '#2a2a2a', -Math.PI / 2, 0, 0); } return 0.3 * s; };
CFL.cf_grave = (A, s, r) => { const t = r.range(-0.2, 0.2); if (r.chance(0.5)) A(GEO.box, 0, 0.7 * s, 0, 0.9 * s, 1.4 * s, 0.25 * s, '#7a7c78', t, r.range(-0.3, 0.3), t); else { A(GEO.box, 0, 1 * s, 0, 0.22 * s, 2 * s, 0.22 * s, '#6a6c68', t, 0, 0); A(GEO.box, 0, 1.4 * s, 0, 1 * s, 0.22 * s, 0.22 * s, '#6a6c68', t, 0, 0); } A(GEO.box, 0, 0.05, 0.9 * s, 0.9 * s, 0.1, 1.6 * s, '#3a3428'); return 0.4 * s; };
CFL.cf_deadtree = (A, s, r) => { const h = r.range(3.5, 6) * s, col = THEME_ID === 'velvet' ? '#121018' : THEME_ID === 'bog' ? '#2a2a20' : '#3a3632'; A(GEO.cyl8, 0, h / 2, 0, 0.4 * s, h, 0.4 * s, col, 0.08, 0, 0.06); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r.range(0, 1); A(GEO.cyl8, Math.cos(a) * 0.7 * s, h * (0.55 + i * 0.1), Math.sin(a) * 0.7 * s, 0.12 * s, 1.8 * s, 0.12 * s, col, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); if (THEME_ID === 'bog') A(GEO.box, Math.cos(a) * 1.2 * s, h * (0.55 + i * 0.1) - 0.6 * s, Math.sin(a) * 1.2 * s, 0.06 * s, 1.4 * s, 0.06 * s, '#5a6a3a'); } return 0.4 * s; };
CFL.cf_charred = (A, s, r) => { const h = r.range(3, 5.5) * s; A(GEO.cyl8, 0, h / 2, 0, 0.5 * s, h, 0.5 * s, '#141010', 0.06, 0, 0.05); for (let i = 0; i < 3; i++) { const a = r.range(0, TAU); A(GEO.cyl8, Math.cos(a) * 0.6 * s, h * 0.7, Math.sin(a) * 0.6 * s, 0.14 * s, 1.6 * s, 0.14 * s, '#1a1412', Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); } for (let i = 0; i < 3; i++) A(GEO.box, 0.26 * s, h * (0.2 + i * 0.25), 0, 0.04, 0.4 * s, 0.04, '#ff6a1a', 0, 0, 0.3); return 0.5 * s; };
CFL.cf_kelp = (A, s, r) => { for (let i = 0; i < 5; i++) { const h = r.range(1.4, 3) * s; A(GEO.box, r.range(-0.6, 0.6) * s, h / 2, r.range(-0.6, 0.6) * s, 0.25 * s, h, 0.05 * s, i % 2 ? '#3a5a2a' : '#4a6a30', r.range(-0.2, 0.2), r.range(0, 3), r.range(-0.2, 0.2)); } A(GEO.dod, 0, 0.2 * s, 0, 1 * s, 0.6 * s, 1 * s, '#6a6a60'); return 0; };
CFL.cf_crystal = (A, s, r) => { const n = r.int(3, 6); for (let i = 0; i < n; i++) { const h = r.range(1.5, 4.5) * s, a = r.range(0, TAU); A(GEO.cone4, Math.cos(a) * 0.5 * s, h / 2, Math.sin(a) * 0.5 * s, r.range(0.5, 0.9) * s, h, r.range(0.5, 0.9) * s, i % 2 ? '#7a5ac8' : '#a88aff', Math.sin(a) * 0.4, r.range(0, 3), Math.cos(a) * 0.4); } return 0.7 * s; };
CFL.cf_icicle = (A, s, r) => { const h = r.range(2, 4.5) * s; A(GEO.cone, 0, h / 2, 0, 1.4 * s, h, 1.4 * s, '#d8eef8'); A(GEO.cone, 0.7 * s, h * 0.3, 0.3, 0.8 * s, h * 0.6, 0.8 * s, '#e8f6ff'); return 0.7 * s; };
CFL.cf_redtree = (A, s, r) => { const h = 2.6 * s; A(GEO.cyl, 0, h / 2, 0, 0.55 * s, h, 0.55 * s, '#2a1a1a'); A(GEO.ico, 0, h + 0.8 * s, 0, 3.6 * s, 3 * s, 3.6 * s, r.chance(0.5) ? '#8a1a22' : '#a82a30'); return 0.6 * s; };
// flat ground patches: rust stains, blood pools, glitter, brine, ash, gold, salt crust, moss, spore glow
const DECAL = { rust: ['#8a4a22', '#4a8a6a'], blood: ['#5a0a14', '#7a1420'], glass: ['#e0f0ff', '#a8c8e8'], brine: ['#0a0a0e', '#1a1a20'], ash: ['#1a1614', '#2a2420'], gold: ['#e0b840', '#c89a2a'], salt: ['#f0ece4', '#d8d2c6'], moss: ['#3a5a2a', '#4a6a30'], spore: ['#8a4ab8', '#c08aff'] };
for (const k in DECAL) CFL['cf_d_' + k] = (A, s, r) => { const n = r.int(2, 4); for (let i = 0; i < n; i++) A(GEO.cyl8, r.range(-1.5, 1.5) * s, 0.04, r.range(-1.5, 1.5) * s, r.range(1.5, 4) * s, 0.06, r.range(1.2, 3.4) * s, DECAL[k][i % 2], 0, r.range(0, 3), 0); return 0; };
{
  const pi = propItems;
  propItems = function (kind, x, y, z, s, rng) {
    const f = CFL[kind]; if (!f) return pi(kind, x, y, z, s, rng);
    const it = [], yaw = rng.range(0, TAU), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const A = (geo, px, py, pz, sx, sz2, sz, col, rx, ry, rz) => { const qx = px * cy + pz * sy, qz = -px * sy + pz * cy; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, (ry || 0) + yaw, rz || 0, 'YXZ')); it.push({ geo, m: new THREE.Matrix4().compose(new THREE.Vector3(x + qx, y + py, z + qz), q, new THREE.Vector3(sx, sz2, sz)), c: jit(rng, typeof col === 'string' ? hexRgb(col) : col, 0.08) }); };
    let r = 0; try { r = f(A, s, rng) || 0; } catch (e) { r = 0; }
    return { items: it, r };
  };
}
{ // painted ferns and flowers take the calamity's tint too
  const si = spriteItem;
  spriteItem = function (kind, x, y, z, s, rng) { const o = si(kind, x, y, z, s, rng); if (THEME_NOW && THEME_NOW.stint && o && o.sp && o.sp.c) o.sp.c = o.sp.c.map((v, i) => v * THEME_NOW.stint[i]); return o; };
}

// ---------- the heavens: sun, moon, sky effects and the shapes on the horizon ----------
function skyMat(col, op, add) { const tr = op !== undefined && op < 1; const m = new THREE.MeshBasicMaterial({ color: hexInt(col), fog: false, transparent: tr, opacity: op === undefined ? 1 : op, depthWrite: !tr }); if (add && THREE.AdditiveBlending !== undefined) m.blending = THREE.AdditiveBlending; return m; }
function skm(par, geo, col, sx, sy, sz, x, y, z, op, add, rx, ry, rz) { const m = new THREE.Mesh(geo, skyMat(col, op, add)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.renderOrder = -0.5; par.add(m); return m; }
const SKYG = {};
const skyG = (k, fn) => SKYG[k] || (SKYG[k] = fn());
const ringG = () => skyG('ring', () => new THREE.TorusGeometry(1, 0.06, 4, 48));
const discG = () => skyG('disc', () => new THREE.CircleGeometry(1, 40));
// a disc that always faces the viewer (the celestial group sits on the camera, so face the origin)
function skFace(g) { g.lookAt(0, 0, 0); return g; }
function buildSun(kind, col) {
  const g = new THREE.Group(); col = col || '#fff2c8';
  if (kind === 'none') return g;
  const R = { gold: 70, haze: 90, pale: 34, red: 48, sun: 40, twin: 34, shattered: 40, eclipse: 46, blackhole: 50 }[kind] || 40;
  if (kind === 'eclipse' || kind === 'blackhole') {
    skm(g, discG(), '#000000', R, R, 1, 0, 0, 1);
    skm(g, discG(), col, R * 1.25, R * 1.25, 1, 0, 0, -1, 0.9, true);
    skm(g, discG(), col, R * 2.2, R * 2.2, 1, 0, 0, -2, 0.25, true);
    if (kind === 'blackhole') { const d = skm(g, ringG(), col, R * 1.9, R * 1.9, R * 2.5, 0, 0, 0, 0.9, true, 1.25, 0, 0.3); d.userData.spin = 0.2; }
    else for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; skm(g, GEO.cone4, col, 3, R * (0.6 + (i % 3) * 0.25), 1, Math.cos(a) * R * 1.4, Math.sin(a) * R * 1.4, -1.5, 0.5, true, 0, 0, a - Math.PI / 2); }
  } else if (kind === 'shattered') {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? R * 0.45 + (i % 3) * 8 : 0; skm(g, GEO.cone4, col, R * (i ? 0.35 : 0.6), R * (i ? 0.6 : 0.8), 1, Math.cos(a) * d, Math.sin(a) * d, 0, 1, false, 0, 0, a); }
    skm(g, discG(), col, R * 2.2, R * 2.2, 1, 0, 0, -2, 0.3, true);
  } else if (kind === 'twin') {
    for (const [x, k] of [[-R * 1.4, 1], [R * 1.1, 0.7]]) { skm(g, discG(), col, R * k, R * k, 1, x, 0, 0); skm(g, discG(), col, R * 1.8 * k, R * 1.8 * k, 1, x, 0, -1, 0.3, true); }
  } else {
    skm(g, discG(), col, R, R, 1, 0, 0, 0, kind === 'haze' ? 0.75 : 1);
    skm(g, discG(), col, R * 1.7, R * 1.7, 1, 0, 0, -1, kind === 'haze' ? 0.3 : 0.35, true);
    skm(g, discG(), col, R * 3.2, R * 3.2, 1, 0, 0, -2, 0.12, true);
  }
  return g;
}
function buildMoon(kind, col) {
  const g = new THREE.Group(); col = col || '#e8ecf0';
  if (kind === 'none') return g;
  const R = { gold: 44, eye: 60, ring: 30, lure: 26, clock: 46 }[kind] || 34;
  if (kind === 'eye') {
    skm(g, discG(), '#e8e0c8', R, R * 0.7, 1, 0, 0, 0); skm(g, discG(), col, R * 0.45, R * 0.45, 1, 0, 0, 1); skm(g, discG(), '#100808', R * 0.12, R * 0.4, 1, 0, 0, 2);
    skm(g, discG(), '#1a1424', R * 1.1, R * 0.32, 1, 0, R * 0.62, 3); skm(g, discG(), '#1a1424', R * 1.1, R * 0.32, 1, 0, -R * 0.62, 3);
    skm(g, discG(), col, R * 2, R * 1.6, 1, 0, 0, -1, 0.15, true);
  } else if (kind === 'clock') {
    skm(g, discG(), '#efe6cc', R, R, 1, 0, 0, 0); skm(g, ringG(), '#8a6a3a', R, R, R * 0.5, 0, 0, 1);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; skm(g, GEO.box, '#2a2018', 1.5, 5, 1, Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82, 1, 1, false, 0, 0, a + Math.PI / 2); }
    const h1 = skm(g, GEO.box, '#2a2018', 2, R * 0.6, 1, 0, 0, 2); h1.geometry = GEO.box; const h2 = skm(g, GEO.box, '#2a2018', 1.4, R * 0.85, 1, 0, 0, 2.5); g.userData.hands = [h1, h2];
  } else {
    const base = { red: col || '#ff4a3a', green: '#b8f0a0', blue: '#c8e8ff', gold: '#ffd860', pale: '#f0ece0', lure: col }[kind] || col;
    skm(g, discG(), base, R, R, 1, 0, 0, 0);
    skm(g, discG(), shade(base, 0.8), R * 0.3, R * 0.25, 1, R * 0.3, R * 0.2, 1, 0.7); skm(g, discG(), shade(base, 0.8), R * 0.2, R * 0.2, 1, -R * 0.35, -R * 0.25, 1, 0.7);
    skm(g, discG(), base, R * 1.9, R * 1.9, 1, 0, 0, -1, 0.18, true);
    if (kind === 'cracked') for (let i = 0; i < 6; i++) { const a = i * 1.1; skm(g, GEO.box, '#140c10', 1.2, R * (0.5 + (i % 3) * 0.25), 1, Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2, 2, 1, false, 0, 0, a); }
    if (kind === 'cracked') for (let i = 0; i < 5; i++) skm(g, GEO.cone4, base, R * 0.18, R * 0.3, 1, R * (1.3 + i * 0.25), -R * (0.2 + i * 0.15), 0, 1, false, 0, 0, i);
    if (kind === 'ring') skm(g, ringG(), base, R * 2.2, R * 2.2, R * 2, 0, 0, 0, 0.8, false, 1.2, 0, 0.3);
    if (kind === 'twin') { skm(g, discG(), base, R * 0.6, R * 0.6, 1, R * 1.8, R * 0.6, 0); }
  }
  return g;
}
// sky effects hang on a sphere around the camera
function buildFx(kind, T) {
  const g = new THREE.Group(), acc = (T && T.sunC) || '#ffffff';
  const onSky = (a, e, r) => [Math.cos(e) * Math.cos(a) * r, Math.sin(e) * r, Math.cos(e) * Math.sin(a) * r];
  if (kind === 'aurora') for (let i = 0; i < 16; i++) { const a = -1 + i * 0.13, [x, y, z] = onSky(a, 0.45 + Math.sin(i) * 0.06, 800); const m = skm(g, GEO.box, i % 3 ? '#5affc8' : '#b88aff', 70, 160 + (i % 4) * 30, 1, x, y, z, 0.18, true); m.lookAt(0, y, 0); m.userData.wave = i; }
  if (kind === 'veins') for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, e1 = 0.15, e2 = 1.2; const p1 = onSky(a, e1, 850), p2 = onSky(a + 0.4 * Math.sin(i), e2, 850); const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2], L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]); const m = skm(g, GEO.cyl8, i % 2 ? '#5a0a18' : '#7a1426', 4 + (i % 3) * 2, L, 4, mid[0], mid[1], mid[2], 0.9); m.lookAt(p2[0], p2[1], p2[2]); if (m.rotateX) m.rotateX(Math.PI / 2); }
  if (kind === 'meteors') { g.userData.meteors = []; for (let i = 0; i < 7; i++) { const mg = new THREE.Group(); skm(mg, GEO.ico, '#fff0c0', 5, 5, 5, 0, 0, 0, 1, true); const t = skm(mg, GEO.cone, i % 2 ? '#ffb060' : '#7ae8ff', 4, 90, 4, 0, 45, 0, 0.5, true); g.add(mg); g.userData.meteors.push({ mg, t: i * 1.3, a: Math.random() * TAU }); } }
  if (kind === 'birds') { g.userData.birds = []; for (let k = 0; k < 4; k++) { const fl = new THREE.Group(); for (let i = 0; i < 40; i++) skm(fl, GEO.box, '#08080a', 6, 1.2, 2, Math.sin(i * 2.4) * (40 + i * 2), Math.cos(i * 1.7) * 24, Math.cos(i * 2.4) * (40 + i * 2), 1, false, 0, i, 0); g.add(fl); g.userData.birds.push({ fl, a: k * 1.6, e: 0.35 + k * 0.12, sp: 0.03 + k * 0.01 }); } }
  if (kind === 'rings') { g.userData.rings = []; for (let i = 0; i < 3; i++) { const r = skm(g, ringG(), '#b8946a', 260 + i * 120, 260 + i * 120, 400, 0, 600 + i * 40, 0, 0.35, false, Math.PI / 2 + i * 0.2, 0, i); g.userData.rings.push(r); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; skm(r, GEO.box, '#b8946a', 0.05, 0.05, 0.05, Math.cos(a), Math.sin(a), 0, 0.35); } } }
  if (kind === 'cracks') for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + Math.sin(i) * 0.3; let e = 0.25; for (let k = 0; k < 5; k++) { const p = onSky(a + Math.sin(i + k) * 0.08, e, 840), q = onSky(a + Math.sin(i + k + 1) * 0.08, e + 0.12, 840); const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const m = skm(g, GEO.box, acc, 2.5, L, 2.5, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0.8, true); m.lookAt(q[0], q[1], q[2]); if (m.rotateX) m.rotateX(Math.PI / 2); e += 0.12; } }
  if (kind === 'pods') { g.userData.pods = []; for (let i = 0; i < 14; i++) { const [x, y, z] = onSky(i * 0.45, 0.3 + (i % 4) * 0.12, 700); const p = new THREE.Group(); p.position.set(x, y, z); skm(p, GEO.sph2, '#2a1e30', 14, 22, 14, 0, 0, 0, 1); skm(p, GEO.cyl8, '#1a1420', 1.2, 120, 1.2, 0, 70, 0, 1); g.add(p); g.userData.pods.push(p); } }
  if (kind === 'lures') { g.userData.lures = []; for (let i = 0; i < 30; i++) { const [x, y, z] = onSky(i * 0.73, 0.15 + (i % 6) * 0.13, 650 - (i % 5) * 60); const l = skm(g, GEO.sph, i % 3 ? '#5affe8' : '#c8a0ff', 4, 4, 4, x, y, z, 1, true); l.userData.ph = i; g.userData.lures.push(l); } }
  if (kind === 'eyes') { for (let i = 0; i < 40; i++) { const [x, y, z] = onSky(i * 0.61, 0.2 + (i % 7) * 0.12, 820); const e = new THREE.Group(); e.position.set(x, y, z); e.lookAt(0, 0, 0); skm(e, discG(), '#e8e0b8', 7, 3.5, 1, 0, 0, 0, 0.85); skm(e, discG(), '#2a2010', 1.6, 3, 1, 0, 0, 1, 0.9); g.add(e); } }
  if (kind === 'wisps') { g.userData.lures = []; for (let i = 0; i < 18; i++) { const [x, y, z] = onSky(i * 0.9, 0.05 + (i % 4) * 0.05, 420); const l = skm(g, GEO.sph, (T && T.part && T.part[0]) || '#bff0e8', 3, 3, 3, x, y, z, 0.8, true); l.userData.ph = i; g.userData.lures.push(l); } }
  if (kind === 'smoke') for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, [x, y, z] = onSky(a, 0.05, 780); for (let k = 0; k < 5; k++) skm(g, GEO.sph2, '#2a2420', 40 + k * 18, 40 + k * 18, 40 + k * 18, x + k * 14, y + 40 + k * 55, z, 0.35 - k * 0.05); }
  return g;
}
// silhouettes on the horizon, coloured from the fog each frame so they sit in the haze
function buildBack(kind) {
  const g = new THREE.Group(), R = 760;
  const at = (a, fn) => { const p = new THREE.Group(); p.position.set(Math.cos(a) * R, -40, Math.sin(a) * R); p.lookAt(0, -40, 0); g.add(p); fn(p); return p; };
  const S = (p, geo, x, y, z, sx, sy, sz, rx, ry, rz, glow) => { const m = skm(p, geo, glow || '#000000', sx, sy, sz, x, y, z, 1, false, rx, ry, rz); m.userData.sil = !glow; return m; };
  const many = (n, fn) => { for (let i = 0; i < n; i++) at((i / n) * TAU + 0.3 + Math.sin(i * 3.1) * 0.2, (p) => fn(p, i)); };
  switch (kind) {
    case 'graves': many(7, (p, i) => { S(p, GEO.box, 0, 30, 0, 50, 60, 30); S(p, GEO.cone4, 0, 80, 0, 46, 40, 30, 0, Math.PI / 4, 0); S(p, GEO.cyl8, 60, 50, 0, 6, 100, 6); for (let k = 0; k < 3; k++) S(p, GEO.cyl8, 60 + (k - 1) * 20, 90 + k * 8, 0, 3, 40, 3, 0, 0, (k - 1) * 0.8); }); break;
    case 'volcano': at(0.6, (p) => { S(p, GEO.cone, 0, 110, 0, 360, 240, 200); S(p, GEO.cyl8, 0, 232, 0, 70, 8, 40, 0, 0, 0, '#ff7a20'); for (let k = 0; k < 4; k++) S(p, GEO.box, -40 + k * 30, 140 - k * 10, -60, 6, 140, 4, 0, 0, 0.3 - k * 0.15, '#ff5a10'); }); many(5, (p, i) => S(p, GEO.cone, 0, 50, 0, 140, 100 + i * 15, 100)); break;
    case 'mushrooms': many(8, (p, i) => { const h = 120 + (i % 3) * 50; S(p, GEO.cyl8, 0, h / 2, 0, 14, h, 14); S(p, GEO.sph2, 0, h, 0, 110, 40, 110); }); break;
    case 'wrecks': many(6, (p, i) => { S(p, GEO.box, 0, 20, 0, 160, 40, 40, 0, 0, 0.2); for (let k = 0; k < 3; k++) S(p, GEO.cyl8, -50 + k * 50, 90, 0, 4, 140 - k * 20, 4, 0, 0, 0.15); }); break;
    case 'chimneys': many(9, (p, i) => { S(p, GEO.box, 0, 30, 0, 120, 60, 40); for (let k = 0; k < 3; k++) S(p, GEO.cyl8, -40 + k * 40, 100 + k * 10, 0, 14, 200 + (i % 3) * 40, 14); if (i % 3 === 0) { S(p, GEO.box, 80, 150, 0, 6, 260, 6, 0, 0, 0.25); S(p, GEO.box, 140, 270, 0, 140, 5, 5, 0, 0, -0.2); } }); break;
    case 'craters': many(10, (p, i) => { for (let k = 0; k < 3; k++) S(p, GEO.dod, (k - 1) * 70, 160 + k * 50 + (i % 3) * 40, 0, 40 + k * 10, 30, 40, k, i, 0); S(p, GEO.cone, 0, 20, 0, 160, 40, 100); }); break;
    case 'crystals': many(9, (p, i) => { for (let k = 0; k < 4; k++) S(p, GEO.cone4, (k - 1.5) * 50, 110 + (k % 2) * 60, 0, 50, 220 + ((i + k) % 3) * 90, 50, 0, k, (k - 1.5) * 0.2); }); break;
    case 'spires': many(7, (p, i) => { S(p, GEO.box, 0, 60, 0, 90, 120, 40); for (let k = 0; k < 4; k++) S(p, GEO.cone4, (k - 1.5) * 35, 160 + (k % 2) * 80, 0, 18, 200 + (k % 2) * 120, 18); }); break;
    case 'heart': at(Math.PI * 0.5, (p) => { const hy = 420; S(p, GEO.sph2, -40, hy, 0, 150, 170, 120, 0, 0, 0.3, '#5a0a18'); S(p, GEO.sph2, 50, hy + 10, 0, 140, 160, 110, 0, 0, -0.3, '#6a1020'); S(p, GEO.cone, 0, hy - 120, 0, 150, 160, 110, Math.PI, 0, 0, '#5a0a18'); for (let k = 0; k < 3; k++) S(p, GEO.cyl8, -30 + k * 40, hy + 160, 0, 24, 140, 24, 0, 0, (k - 1) * 0.3, '#4a0a14'); for (let k = 0; k < 10; k++) S(p, GEO.cyl8, Math.cos(k) * 120, hy + Math.sin(k * 1.3) * 140, -20, 8, 400, 8, 0, 0, k * 0.6, '#3a0610'); }); many(6, (p) => S(p, GEO.cone, 0, 40, 0, 200, 80, 120)); break;
    case 'statue': at(0.9, (p) => { S(p, GEO.cone, 0, 140, 0, 420, 300, 250); S(p, GEO.fhead || GEO.sph2, 0, 200, -60, 120, 150, 90); for (let k = 0; k < 14; k++) S(p, GEO.fhead || GEO.sph, Math.cos(k * 1.7) * 150, 80 + (k % 5) * 40, -100, 26, 34, 20); }); many(6, (p, i) => S(p, GEO.cone4, 0, 70, 0, 80, 150 + (i % 3) * 60, 60, 0, i, 0.2)); break;
    case 'tree': at(0.4, (p) => { S(p, GEO.cyl8, 0, 260, 0, 90, 600, 90); for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI; S(p, GEO.cyl8, Math.cos(a) * 160, 560 + Math.sin(a) * 120, 0, 18, 360, 18, 0, 0, -Math.cos(a) * 0.9); } for (let k = 0; k < 12; k++) S(p, GEO.sph2, Math.cos(k) * 260, 640 + Math.sin(k * 1.7) * 90, -20, 120, 60, 80); for (let k = 0; k < 8; k++) S(p, GEO.sph2, -200 + k * 55, 470 - (k % 3) * 40, -40, 10, 18, 10, 0, 0, 0, '#c08aff'); }); many(6, (p, i) => S(p, GEO.cone4, 0, 50, 0, 60, 120, 60, 0, i, 0.4)); break;
    case 'clocktower': many(6, (p, i) => { S(p, GEO.box, 0, 160, 0, 70, 320, 70); S(p, GEO.cone4, 0, 360, 0, 90, 80, 90, 0, Math.PI / 4, 0); S(p, GEO.cyl8, 0, 260, -38, 54, 4, 54, Math.PI / 2, 0, 0, '#d8ccaa'); if (i % 2 === 0) S(p, GEO.cyl8, 140, 120, 0, 160, 20, 160, Math.PI / 2, 0, 0); }); break;
    case 'pyramids': many(7, (p, i) => { const h = 140 + (i % 3) * 60; S(p, GEO.cone4, 0, h / 2, 0, h * 1.6, h, h * 1.6, 0, Math.PI / 4, 0); if (i % 2) S(p, GEO.box, 130, 90, 0, 16, 180, 16); }); break;
    case 'domes': many(7, (p, i) => { S(p, GEO.box, 0, 60, 0, 160, 120, 80); S(p, GEO.sph2, 0, 120, 0, 120, 100, 80, 0, 0, 0, '#c89a30'); S(p, GEO.cone4, 0, 190, 0, 12, 60, 12, 0, 0, 0, '#e0b840'); for (let k = 0; k < 2; k++) S(p, GEO.cone4, (k ? 1 : -1) * 90, 130, 0, 22, 260, 22); }); break;
    case 'forks': many(7, (p, i) => { S(p, GEO.box, 0, 60, 0, 20, 120, 20, 0, 0, 0, '#8a7aa8'); for (const s of [-1, 1]) S(p, GEO.box, s * 30, 200, 0, 18, 180, 18, 0, 0, 0, '#a898c8'); S(p, GEO.box, 0, 120, 0, 80, 16, 16, 0, 0, 0, '#8a7aa8'); if (i % 2) { S(p, GEO.box, 120, 140, 0, 60, 280, 60); S(p, GEO.cone, 120, 300, 0, 70, 60, 70); } }); break;
    case 'deadtrees': many(10, (p, i) => { const h = 200 + (i % 3) * 60; S(p, GEO.cyl8, 0, h / 2, 0, 16, h, 16, 0, 0, 0.05); for (let k = 0; k < 4; k++) S(p, GEO.cyl8, (k % 2 ? 1 : -1) * 50, h * (0.55 + k * 0.1), 0, 6, 120, 6, 0, 0, (k % 2 ? -1 : 1) * 0.9); }); break;
    case 'mirrors': many(8, (p, i) => { S(p, GEO.box, 0, 140, 0, 80, 280 + (i % 3) * 60, 10); S(p, GEO.box, 0, 140, -8, 62, 250 + (i % 3) * 60, 2, 0, 0, 0, '#c8c0e8'); }); break;
    case 'ribs': many(5, (p, i) => { for (let k = 0; k < 8; k++) for (const s of [-1, 1]) S(p, GEO.cyl8, s * 50 + (k - 4) * 40, 70, 0, 8, 160, 8, 0, 0, s * 0.45); S(p, GEO.sph2, 200, 40, 0, 90, 70, 70); }); break;
    case 'trench': at(1.2, (p) => { for (const s of [-1, 1]) S(p, GEO.box, s * 120, 200, 0, 50, 400, 50); S(p, GEO.box, 0, 420, 0, 320, 60, 60); S(p, GEO.cone4, 0, 470, 0, 60, 80, 50); S(p, GEO.box, 0, 180, 4, 190, 360, 4, 0, 0, 0, '#3a1a2a'); }); many(8, (p, i) => { S(p, GEO.cone4, 0, 90, 0, 70, 180 + (i % 3) * 80, 60, 0, i, 0.15); S(p, GEO.sph, 30, 260 + (i % 3) * 40, 0, 6, 6, 6, 0, 0, 0, '#5affe8'); }); break;
    case 'roost': many(7, (p, i) => { S(p, GEO.box, 0, 90, 0, 120, 180, 50); for (let k = 0; k < 3; k++) S(p, GEO.cone4, (k - 1) * 45, 220 + (k % 2) * 60, 0, 22, 130, 22); }); break;
  }
  return g;
}
function celestInit() {
  if (G.celest) return;
  G.celest = new THREE.Group(); G.celest.renderOrder = -0.5; G.scene.add(G.celest); if (G.sky) G.sky.renderOrder = -1;
  G.celest.userData = { sun: null, moon: null, fx: null, back: null, k: 1 };
}
function celestSet(T) {
  celestInit();
  const C = G.celest, U = C.userData;
  for (const key of ['sun', 'moon', 'fx', 'back']) if (U[key]) { C.remove(U[key]); U[key] = null; }
  U.sun = buildSun(T ? T.sun : 'sun', T ? T.sunC : null); U.moon = buildMoon(T ? T.moon : 'moon', T ? T.moonC : null);
  U.fx = buildFx(T ? T.fx : 'none', T); U.back = buildBack(T ? T.back : 'none');
  C.add(U.sun, U.moon, U.fx, U.back);
  U.sil = []; U.back.traverse((o) => { if (o.isMesh && o.userData.sil) U.sil.push(o); }); if (U.sil.length) { const m0 = U.sil[0].material; for (const o of U.sil) o.material = m0; U.sil = [U.sil[0]]; } U.spin = []; C.traverse((o) => { if (o.userData && o.userData.spin) U.spin.push(o); });
}
function celestTick(dt) {
  const C = G.celest; if (!C || !G.camera) return;
  const U = C.userData, cam = G.camera.position, ug = typeof underground === 'function' && underground();
  C.position.copy(cam); C.visible = !ug;
  if (G.sky) G.sky.position.copy(cam);
  const a = ((G.tod || 0) - 0.25) * TAU, sv = [Math.cos(a) * 0.85, Math.sin(a), 0.35], L = Math.hypot(sv[0], sv[1], sv[2]);
  const D = 900;
  if (U.sun) { U.sun.position.set(sv[0] / L * D, sv[1] / L * D, sv[2] / L * D); skFace(U.sun); U.sun.visible = sv[1] > -0.12; }
  if (U.moon) { U.moon.position.set(-sv[0] / L * D, -sv[1] / L * D + 120, -sv[2] / L * D * 0.4 + 200); skFace(U.moon); U.moon.visible = U.moon.position.y > -60; if (U.moon.userData.hands) { U.moon.userData.hands[0].rotation.z = -G.time * 0.05; U.moon.userData.hands[1].rotation.z = -G.time * 0.6; } }
  // fade the whole sky set in after a transformation
  if (U.k < 1) { U.k = Math.min(1, U.k + dt * 0.35); const s = 0.3 + U.k * 0.7; if (U.sun) U.sun.scale.setScalar(s); if (U.moon) U.moon.scale.setScalar(s); if (U.fx) U.fx.scale.setScalar(s); if (U.back) U.back.position.y = -260 * (1 - U.k); }
  for (const o of U.spin || []) o.rotation.z += dt * o.userData.spin;
  const fx = U.fx && U.fx.userData;
  if (fx) {
    if (fx.meteors) for (const m of fx.meteors) { m.t -= dt; if (m.t <= 0) { m.t = 2 + Math.random() * 3; m.a = Math.random() * TAU; m.p = 0; } m.p = (m.p || 0) + dt * 0.5; const e = 1.1 - m.p * 0.9, r = 820; m.mg.position.set(Math.cos(m.a + m.p * 0.3) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(m.a + m.p * 0.3) * Math.cos(e) * r); m.mg.lookAt(0, 0, 0); m.mg.visible = e > 0.05; }
    if (fx.birds) for (const b of fx.birds) { b.a += dt * b.sp; b.fl.position.set(Math.cos(b.a) * 520, Math.sin(b.e) * 520 + Math.sin(G.time * 0.6 + b.a) * 30, Math.sin(b.a) * 520); b.fl.rotation.y = -b.a; }
    if (fx.rings) fx.rings.forEach((r, i) => { r.rotation.z += dt * (0.02 + i * 0.015) * (i % 2 ? -1 : 1); });
    if (fx.pods) fx.pods.forEach((p, i) => { p.rotation.z = Math.sin(G.time * 0.4 + i) * 0.06; });
    if (fx.lures) fx.lures.forEach((l) => { const k = 0.5 + 0.5 * Math.sin(G.time * 1.3 + l.userData.ph); l.scale.setScalar(2 + k * 3); });
  }
  if (U.fx) U.fx.children.forEach((m) => { if (m.userData && m.userData.wave !== undefined) m.scale.y = 160 + Math.sin(G.time * 0.5 + m.userData.wave) * 50; });
  // silhouettes sit in the haze: a darker shade of the fog
  if (U.back && G.scene.fog) {
    const f = G.scene.fog.color, sil = [f.r * 0.62, f.g * 0.62, f.b * 0.66];
    for (const o of U.sil || []) if (o.material.color && o.material.color.setRGB) o.material.color.setRGB(sil[0], sil[1], sil[2]);
  }
}
// calamity particles: a second drift of motes in the calamity's colour
function calPartInit() {
  if (G.cpart) return;
  const n = 220, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = Math.random() * 70 - 35; pos[i * 3 + 1] = Math.random() * 26 - 6; pos[i * 3 + 2] = Math.random() * 70 - 35; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  pts.frustumCulled = false; G.scene.add(pts); G.cpart = { pts, n, cfg: null };
}
function calPartSet(T) { calPartInit(); const P = G.cpart; P.cfg = T && T.part ? T.part : null; if (P.cfg) { P.pts.material.color.setHex(hexInt(P.cfg[0])); P.pts.material.size = P.cfg[1]; } P.pts.material.opacity = P.cfg ? P.cfg[4] : 0; }
function calPartTick(dt) {
  const P = G.cpart; if (!P || !P.cfg || !G.camera) return;
  const cam = G.camera.position, p = P.pts.geometry.attributes.position, fall = P.cfg[2], drift = P.cfg[3], t = G.time;
  P.pts.position.copy(cam); P.pts.visible = !(typeof underground === 'function' && underground());
  for (let i = 0; i < P.n; i++) {
    let x = p.array[i * 3], y = p.array[i * 3 + 1], z = p.array[i * 3 + 2];
    y -= fall * dt * (0.7 + (i % 5) * 0.1); x += (Math.sin(t * 0.6 + i) * 0.5 + drift * 0.4) * dt; z += Math.cos(t * 0.4 + i * 1.3) * 0.4 * dt;
    if (y < -6) y += 26; if (y > 20) y -= 26; if (x > 35) x -= 70; if (x < -35) x += 70; if (z > 35) z -= 70; if (z < -35) z += 70;
    p.array[i * 3] = x; p.array[i * 3 + 1] = y; p.array[i * 3 + 2] = z;
  }
  p.needsUpdate = true;
}
// put the whole calamity on the world: data, sky, particles; rebuild the land if asked
function applyTheme(id, o) {
  o = o || {};
  applyThemeData(id);
  celestSet(THEME_NOW);
  calPartSet(THEME_NOW);
  if (o.fade && G.celest) G.celest.userData.k = 0;
  if (o.rebuild && typeof clearChunks === 'function') { clearChunks(); try { if (G.P) updateChunks(G.P.pos.x, G.P.pos.z, 49); } catch (e) {} }
  try { const bk = G.inArena ? G.encBiome : (G.P ? biomeAt(G.P.pos.x, G.P.pos.z) : 'plains'); if (BIOMES[bk]) setBiomeLook(bk, !!o.instant); G.curBiome = bk; } catch (e) {}
  G._themeChapter = G.chapter;
}
{
  const uc = updateCamera;
  updateCamera = function (dt) {
    uc(dt);
    // a shaking camera during cutscenes too
    if (G.cut && G.cutShake > 0) { const s = G.cutShake; G.camera.position.x += (Math.random() - 0.5) * s; G.camera.position.y += (Math.random() - 0.5) * s; G.camera.position.z += (Math.random() - 0.5) * s; G.cutShake = Math.max(0, G.cutShake - dt * 0.5); }
    try { celestTick(dt || 0.016); calPartTick(G.paused ? 0 : dt || 0.016); } catch (e) {}
  };
}

// ---------- when a calamity falls: a breath of the old world, then the next one breaks through ----------
const FALL_CALM = ['For one breath the land is only land. Wind in the grass. Birdsong, somewhere. The sky is the colour skies used to be.', 'The poison lifts. The light comes back clean, and for a moment the world remembers what it was before.', 'Silence — not the silence of the dead, but of a morning. The ground is green again. The air is only air.'];
const FALL_ALLY = ['Is it… over? Tell me it is over.', 'Listen. Birds. I had forgotten birds.', 'Do not get comfortable. Nothing this quiet lasts.', 'Something is wrong. The sky is holding its breath.'];
const FALL_CRACK = ['Then the sky splits like an old bell.', 'Then the horizon tears, and the light behind it is the wrong colour.', 'Then the ground lurches, and the clouds begin to bleed.'];
function screenFlash(col, ms) {
  try {
    if (typeof document === 'undefined' || !document.body || !document.createElement) return;
    let f = document.getElementById('calflash');
    if (!f) { f = document.createElement('div'); f.id = 'calflash'; f.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;opacity:0;transition:opacity 1.6s ease-out'; document.body.appendChild(f); }
    f.style.background = col || '#fff'; f.style.transition = 'none'; f.style.opacity = '1';
    setTimeout(() => { f.style.transition = 'opacity ' + ((ms || 1600) / 1000) + 's ease-out'; f.style.opacity = '0'; }, 60);
  } catch (e) {}
}
function fallCut() {
  const P = G.P, ci = G.chapterInfo, cal = ci.cal, id = cal.id, r = CUT_RNG(), gy = heightAt(P.pos.x, P.pos.z), shots = [];
  const a0 = r.range(0, TAU);
  shots.push({ cam: camOrbit(P.pos.x, P.pos.z, 9, 3.2, a0, a0 + 0.6, 1.5), who: null, line: r.pick(FALL_CALM), d: 5.5 });
  const pl = partyLine(FALL_ALLY, {}); if (pl) shots.push({ cam: camClose(pl.a, 0.5), who: pl.a.name, line: pl.line, col: '#9ff0b0', voice: pl.a.ch });
  // the sky cracks: the heavens shift first, the ground shakes
  shots.push({ cam: camDolly([P.pos.x, gy + 2.2, P.pos.z], [P.pos.x, gy + 1.8, P.pos.z], [P.pos.x + Math.cos(a0) * 60, gy + 70, P.pos.z + Math.sin(a0) * 60]), who: null, line: r.pick(FALL_CRACK), d: 4.5,
    fn: () => { G.cutShake = 0.5; G.shake = Math.max(G.shake || 0, 0.6); try { sfx('boom'); } catch (e) {} try { applyThemeData(id); celestSet(THEME_NOW); calPartSet(null); G.celest.userData.k = 0; const bk = biomeAt(P.pos.x, P.pos.z); if (BIOMES[bk]) setBiomeLook(bk, false); } catch (e) {} } });
  // the white-out: the land itself is rewritten
  shots.push({ cam: camOrbit(P.pos.x, P.pos.z, 4, 1.4, a0 + 1.2, a0 + 1.5, 1.6), who: null, line: '', d: 1.6, boom: 1,
    fn: () => { screenFlash('#ffffff', 1800); G.cutShake = 0.9; try { applyTheme(id, { rebuild: true, instant: true, fade: true }); } catch (e) {} } });
  const th = THEME[id], nm = cap(cal.name);
  shots.push({ cam: camOrbit(P.pos.x, P.pos.z, 26, 11, a0 + 2, a0 + 2.9, 3), who: null, line: 'The next calamity has come: ' + nm + '.', d: 5.5, fn: () => { G.cutShake = 0.25; } });
  return shots;
}
{
  const sc = setupChapter;
  setupChapter = function () {
    sc();
    const id = G.chapterInfo && G.chapterInfo.cal && G.chapterInfo.cal.id;
    const fell = !G.restoring && G._themeChapter && G.chapter === G._themeChapter + 1;
    if (fell && !G.cutsOff) {
      // show the old world first: no calamity at all until the cutscene breaks it
      try { applyTheme(null, { instant: true }); } catch (e) {}
      G._themeChapter = G.chapter; G.pendingFall = id; G.pendingChapterCut = false;
    } else { try { applyTheme(id, { instant: true }); } catch (e) {} G.pendingFall = null; }
  };
  const sg = startNewGame;
  startNewGame = function (o) { G._themeChapter = 0; G.pendingFall = null; sg(o); };
  const ux = updateExplore;
  updateExplore = function (dt) {
    ux(dt);
    if (G.pendingFall && !G.cut && !G.paused && G.state === 'explore') {
      const id = G.pendingFall; G.pendingFall = null;
      if (G.cutsOff) { applyTheme(id, { rebuild: true, instant: true }); G.pendingChapterCut = true; return; }
      playCut(fallCut(), (skipped) => { if (THEME_ID !== id) applyTheme(id, { rebuild: true, instant: true }); G.cutShake = 0; G.pendingChapterCut = true; });
    }
  };
}
function themeId() { return THEME_ID; }
