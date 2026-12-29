// =============================== Merge gate: Muse's biome surface sets (Landscape spec; pass 3 approved Dec 28) ===============================
// Each delivered biome gets a true-colour ground: ground and ground2 blended by noise and height, cliff on slopes (projected from the sides),
// shore just above the water, normal and roughness from the maps. The biome's vertex colour stays as a tint so borders blend and a calamity's
// mood still shows. Sets load per biome on demand (Medium and High; Low keeps the old ground), at most four held at once.
const SURF_DEF = {
  plains: { tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#5d6968", "sky_horizon": "#aaa597", "fog": "#9aa294", "sun": "#d9caa6", "ambient": "#2f3226", "far_a": "#565a44", "far_b": "#7d8069"} },
  desert: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#4d4738", "sky_horizon": "#ab9169", "fog": "#9c825e", "sun": "#e8cc96", "ambient": "#3a2f1e", "far_a": "#6e532f", "far_b": "#b99c6e"} },
  swamp: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#5b5872", "sky_horizon": "#ab96a5", "fog": "#a89bab", "sun": "#c7a3b4", "ambient": "#26232b", "far_a": "#5a5664", "far_b": "#6e6472"} },
  ash: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#605d57", "sky_horizon": "#c7b6a3", "fog": "#948b80", "sun": "#e2cdb4", "ambient": "#28251f", "far_a": "#4f4a45", "far_b": "#7a7268"} },
  tundra: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#415a72", "sky_horizon": "#93aec2", "fog": "#8ba3b8", "sun": "#c3d5e0", "ambient": "#2e3438", "far_a": "#4d6d88", "far_b": "#8299ad"} },
  autumn: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#55504e", "sky_horizon": "#c7a794", "fog": "#c0aca6", "sun": "#d9bda7", "ambient": "#2a1210", "far_a": "#633c3b", "far_b": "#b6a4a0"} },
  badlands: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#494a3f", "sky_horizon": "#a7906b", "fog": "#b6996e", "sun": "#d9c59e", "ambient": "#321b11", "far_a": "#603b26", "far_b": "#ab9168"} },
  blight: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#4d7066", "sky_horizon": "#7aa493", "fog": "#93b3a2", "sun": "#9dc0ab", "ambient": "#252f29", "far_a": "#46604f", "far_b": "#83afa0"} },
  forest: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#6a7268", "sky_horizon": "#7d867c", "fog": "#8b948a", "sun": "#a8ada4", "ambient": "#22281f", "far_a": "#373e37", "far_b": "#5a6d78"} },
  jungle: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#446765", "sky_horizon": "#9ebb9e", "fog": "#a8c4ae", "sun": "#cfe0bc", "ambient": "#16281a", "far_a": "#587a68", "far_b": "#8ca691"} },
  bloom: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#38485e", "sky_horizon": "#93a3b8", "fog": "#9aa7b4", "sun": "#c3cedd", "ambient": "#232e33", "far_a": "#4c5a72", "far_b": "#7e8b9c"} },
  glacier: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#b0bacc", "sky_horizon": "#e1ddd8", "fog": "#bccfe2", "sun": "#eef0ea", "ambient": "#2e4d78", "far_a": "#6f8fb4", "far_b": "#a7b8cf"} },
  crystal: { tile: {"ground": 4, "ground2": 4, "cliff": 8, "shore": 4}, pal: {"sky_top": "#45434a", "sky_horizon": "#a299a1", "fog": "#8a838d", "sun": "#d8c9c6", "ambient": "#282426", "far_a": "#68636e", "far_b": "#817c84"} },
  crypt: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#1d1e1b", "sky_horizon": "#454a4a", "fog": "#6e7270", "sun": "#d99a58", "ambient": "#23211d", "far_a": "#3c4246", "far_b": "#5c5a52"} },
  frozen: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#2c3032", "sky_horizon": "#647a90", "fog": "#556573", "sun": "#9fb0bd", "ambient": "#1e2328", "far_a": "#52606c", "far_b": "#6b7f92"} },
  overgrown: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#172118", "sky_horizon": "#3d4f3e", "fog": "#57684e", "sun": "#aec2a9", "ambient": "#1c241a", "far_a": "#202b1d", "far_b": "#46543f"} },
  hive: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#241e16", "sky_horizon": "#4d4231", "fog": "#685741", "sun": "#ac8652", "ambient": "#20180f", "far_a": "#21190f", "far_b": "#4a3d2b"} },
  inferno: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#101617", "sky_horizon": "#2b3d40", "fog": "#5f736e", "sun": "#d97a3a", "ambient": "#1c1a17", "far_a": "#232f31", "far_b": "#3a4442"} },
  sunken: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#0c1114", "sky_horizon": "#33413e", "fog": "#4a5a52", "sun": "#93a79e", "ambient": "#161c19", "far_a": "#1d2422", "far_b": "#2f3a36"} },
  void: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#14131c", "sky_horizon": "#2f384c", "fog": "#3a3f57", "sun": "#7a68b8", "ambient": "#1b1a24", "far_a": "#22222c", "far_b": "#37373d"} },
  tomb: { dg: 1, tile: {"ground": 4, "ground2": 4, "cliff": 8}, pal: {"sky_top": "#23241f", "sky_horizon": "#484f4f", "fog": "#6d7068", "sun": "#a8a493", "ambient": "#2a2c24", "far_a": "#474b48", "far_b": "#4e4e44"} },
};
const BSURF = { st: {}, tex: {}, mat: {}, used: {}, palOn: null, err: '', max: 4, t: 0, swaps: 0 };
const SURF_MAPS = { ground: ['albedo', 'normal', 'ormh'], ground2: ['albedo', 'ormh'], cliff: ['albedo', 'normal'], shore: ['albedo'] };
function surfOn() { return !G.canonWorld && (G.gfx === undefined || G.gfx >= 1) && typeof THREE.TextureLoader === 'function' && typeof THREE.MeshStandardMaterial === 'function'; }
function surfLoad(bk) {
  if (BSURF.st[bk] || !SURF_DEF[bk] || !surfOn()) return;
  BSURF.st[bk] = 1; const D = SURF_DEF[bk], L = new THREE.TextureLoader(), T = {}; let need = 0, got = 0;
  for (const s in SURF_MAPS) {
    if (!D.tile[s]) continue;
    for (const m of SURF_MAPS[s]) {
      need++;
      L.load('assets/biomes/' + bk + '/' + s + '_' + m + '.webp', (tx) => {
        tx.wrapS = tx.wrapT = THREE.RepeatWrapping; if (m === 'albedo' && THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding;
        try { tx.anisotropy = Math.min(4, G.renderer.capabilities.getMaxAnisotropy()); } catch (e) {}
        T[s + '_' + m] = tx; if (++got === need && BSURF.st[bk] === 1) { BSURF.tex[bk] = T; BSURF.st[bk] = 2; surfReady(bk); }
      }, undefined, () => { BSURF.st[bk] = 3; BSURF.err = bk + ' ' + s + '_' + m; });
    }
  }
}
function surfRef(bk) { const O = (typeof BIOME_ORIG !== 'undefined' && BIOME_ORIG[bk]) || BIOMES[bk] || {}, g = O.g || ['#808080', '#808080'], a = hexRgb(g[0]), b = hexRgb(g[1]); return [0, 1, 2].map((i) => Math.max(0.05, (a[i] + b[i]) / 2)); }
function surfMat(bk) {
  const D = SURF_DEF[bk], T = BSURF.tex[bk], ref = surfRef(bk), sh0 = !!(D.tile.shore && T.shore_albedo);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  m.userData = { terr: true, surf: bk, keep: true };
  const U = { tGA: T.ground_albedo, tGN: T.ground_normal, tGO: T.ground_ormh, tG2A: T.ground2_albedo, tG2O: T.ground2_ormh, tCA: T.cliff_albedo, tCN: T.cliff_normal, tSA: T.shore_albedo || T.ground_albedo };
  const f = (v) => (+v).toFixed(4);
  m.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = { value: U[k] };
    if (typeof WATER !== 'undefined') Object.assign(sh.uniforms, WATER.cu);
    else Object.assign(sh.uniforms, { tCau: { value: null }, uCauOn: { value: 0 }, uT: { value: 0 } });
    sh.uniforms.uRef = { value: new THREE.Color(ref[0], ref[1], ref[2]) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp;\nvarying vec3 vSn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvSn = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSp;\nvarying vec3 vSn;\nuniform sampler2D tGA, tGN, tGO, tG2A, tG2O, tCA, tCN, tSA;\nuniform vec3 uRef;\nuniform sampler2D tCau;\nuniform float uCauOn, uT;\nfloat sh31(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat svn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(sh31(i),sh31(i+vec3(1,0,0)),f.x),mix(sh31(i+vec3(0,1,0)),sh31(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh31(i+vec3(0,0,1)),sh31(i+vec3(1,0,1)),f.x),mix(sh31(i+vec3(0,1,1)),sh31(i+vec3(1,1,1)),f.x),f.y),f.z);}\nfloat sRough = 1.0; float sSl = 0.0; vec3 sTb = vec3(0.0);')
      .replace('#include <color_fragment>', [
        'vec3 sn = normalize(vSn); vec2 suv = vSp.xz;',
        'vec4 so1 = texture2D(tGO, suv / ' + f(D.tile.ground) + '); vec4 so2 = texture2D(tG2O, suv / ' + f(D.tile.ground2 || D.tile.ground) + ' + vec2(0.31, 0.17));',
        'float snz = svn(vSp * 0.045) * 0.65 + svn(vSp * 0.17) * 0.35;',
        'float sw2 = smoothstep(0.44, 0.6, snz + (so2.a - so1.a) * 0.35);',
        'vec3 sa1 = mix(texture2D(tGA, suv / ' + f(D.tile.ground) + ').rgb, texture2D(tGA, suv / ' + f(D.tile.ground * 5.3) + ' + vec2(0.37, 0.11)).rgb, 0.3);',
        'vec3 salb = mix(sa1, texture2D(tG2A, suv / ' + f(D.tile.ground2 || D.tile.ground) + ' + vec2(0.31, 0.17)).rgb, sw2);',
        'sRough = mix(so1.g, so2.g, sw2); float sao = mix(so1.r, so2.r, sw2);',
        'sSl = smoothstep(0.84, 0.62, sn.y);',
        'if (sSl > 0.001) { vec3 b = abs(sn); b = b*b*b*b; b /= (b.x + b.y + b.z + 0.00001); sTb = b;',
        '  vec3 sca = texture2D(tCA, vSp.zy / ' + f(D.tile.cliff || 8) + ').rgb * b.x + texture2D(tCA, vSp.xz / ' + f(D.tile.cliff || 8) + ').rgb * b.y + texture2D(tCA, vSp.xy / ' + f(D.tile.cliff || 8) + ').rgb * b.z;',
        '  salb = mix(salb, sca, sSl); sRough = mix(sRough, 0.92, sSl); sao = mix(sao, 1.0, sSl); }',
        sh0 ? 'float sshr = smoothstep(' + f(WL + 1.1) + ', ' + f(WL + 0.25) + ', vSp.y) * (1.0 - sSl); salb = mix(salb, texture2D(tSA, suv / ' + f(D.tile.shore) + ').rgb, sshr);' : '',
        'vec3 stint = clamp(vColor / uRef, vec3(0.7), vec3(1.35)); salb *= mix(vec3(1.0), stint, (1.0 - sSl) * 0.8);',
        'salb = mix(salb, vColor, smoothstep(34.0, 48.0, vSp.y));',
        'if (uCauOn > 0.5 && vSp.y < ' + f(WL + 0.15) + ') { float cd = clamp((' + f(WL) + ' - vSp.y) / 3.0, 0.0, 1.0); float ca = texture2D(tCau, suv / 5.0 + vec2(uT * 0.02, uT * 0.013)).r * texture2D(tCau, suv / 7.3 - vec2(uT * 0.015, -uT * 0.01)).r; salb += vec3(0.55, 0.65, 0.6) * ca * 0.7 * smoothstep(0.0, 0.25, cd) * (1.0 - cd * 0.7); }',
        'diffuseColor.rgb *= salb * mix(1.0, sao, 0.6);',
      ].join('\n'))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(sRough, 0.35, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 tn = texture2D(tGN, vSp.xz / ' + f(D.tile.ground) + ').xyz * 2.0 - 1.0; vec3 nw = normalize(vSn + vec3(tn.x, 0.0, -tn.y) * 0.8 * (1.0 - sSl));\n  if (sSl > 0.001) { vec3 cx = texture2D(tCN, vSp.zy / ' + f(D.tile.cliff || 8) + ').xyz * 2.0 - 1.0; vec3 cz = texture2D(tCN, vSp.xy / ' + f(D.tile.cliff || 8) + ').xyz * 2.0 - 1.0; nw = normalize(nw + (vec3(0.0, cx.y, cx.x) * sTb.x + vec3(cz.x, cz.y, 0.0) * sTb.z) * 0.8 * sSl); }\n  normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz); }');
  };
  m.customProgramCacheKey = () => 'surf|' + bk;
  return m;
}
// a set is ready: build its material and swap it onto the chunks already standing in that biome
function surfReady(bk) {
  try { BSURF.mat[bk] = surfMat(bk); } catch (e) { BSURF.err = bk + ': ' + (e && e.message); BSURF.st[bk] = 3; return; }
  surfSwap(bk, BSURF.mat[bk]);
}
function surfSwap(bk, mat) {
  if (typeof chunks === 'undefined') return 0; let n = 0;
  for (const [, c] of chunks) {
    if (!c.group) continue;
    const o = c.group.children[0]; // the chunk's ground is always its first child
    if (!o || !o.material || !o.geometry) continue;
    if (biomeAt(o.position.x + 30, o.position.z + 30) !== bk) continue;
    if (o.material !== mat) { o.material = mat; n++; }
  }
  const A = G.arena; if (A && A._sbk === bk && A._floor && A._floor.material !== mat) { A._floor.material = mat; n++; }
  BSURF.swaps += n; return n;
}
function surfEvict(bk) {
  const M = BSURF.mat[bk]; delete BSURF.mat[bk];
  if (M) surfSwap(bk, terrMat(bk)), M.dispose && M.dispose();
  for (const k in BSURF.tex[bk] || {}) try { BSURF.tex[bk][k].dispose(); } catch (e) {}
  delete BSURF.tex[bk]; delete BSURF.st[bk];
}
// the palette: sky top, sky horizon and fog from the concept, under the calamity grading; the canon world keeps its own
const SURF_PAL0 = {};
function surfPalette() {
  const on = !G.canonWorld;
  if (BSURF.palOn === on || typeof BIOME_ORIG === 'undefined') return;
  if (typeof snapBiomes === 'function') snapBiomes();
  for (const bk in SURF_DEF) {
    const O = BIOME_ORIG[bk], P = SURF_DEF[bk].pal; if (!O || !P) continue;
    if (!SURF_PAL0[bk]) SURF_PAL0[bk] = { sky: O.sky && O.sky.slice(), fog: O.fog };
    if (on) { if (P.sky_top && P.sky_horizon) O.sky = [P.sky_top, P.sky_horizon]; if (P.fog) O.fog = P.fog; }
    else { O.sky = SURF_PAL0[bk].sky && SURF_PAL0[bk].sky.slice(); O.fog = SURF_PAL0[bk].fog; }
  }
  BSURF.palOn = on;
  try { applyThemeData(typeof THEME_ID !== 'undefined' ? THEME_ID : null); } catch (e) {}
}
// which sets to hold: the biome underfoot and those within reach; the rest go once more than four are held
function surfTick(dt) {
  surfPalette();
  BSURF.t -= dt; if (BSURF.t > 0 || !G.P || !surfOn()) return; BSURF.t = 2;
  const p = G.P.pos, want = new Set([biomeAt(p.x, p.z)]);
  if (G.arena && G.arena._sbk) want.add(G.arena._sbk);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; want.add(biomeAt(p.x + Math.cos(a) * 170, p.z + Math.sin(a) * 170)); }
  for (const bk of want) { BSURF.used[bk] = G.time || 0; surfLoad(bk); }
  const held = Object.keys(BSURF.st).filter((k) => BSURF.st[k] === 2);
  if (held.length > BSURF.max) held.filter((k) => !want.has(k)).sort((a, b) => (BSURF.used[a] || 0) - (BSURF.used[b] || 0)).slice(0, held.length - BSURF.max).forEach(surfEvict);
}
{
  const tm = terrMat;
  terrMat = function (bk) {
    if (surfOn() && SURF_DEF[bk]) { if (BSURF.st[bk] === 2 && BSURF.mat[bk]) return BSURF.mat[bk]; surfLoad(bk); }
    return tm(bk);
  };
  const ba = buildArena;
  buildArena = function (bk, seed, opt) {
    const A = ba(bk, seed, opt);
    try { if (A && A.group && SURF_DEF[bk]) { A._sbk = bk; A._floor = A.group.children.find((o) => o.geometry && o.material && (o.material.userData && (o.material.userData.terr || o.material.userData.surf))) || A.group.children[0]; } } catch (e) {}
    return A;
  };
  const ts = tickSky;
  tickSky = function (dt) { ts(dt); try { surfTick(dt); } catch (e) { BSURF.err = 'tick: ' + (e && e.message); } };
}
