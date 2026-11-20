// ---------- biome landmarks: huge structures you can see from far away ----------
const LM_CELL = 400, LMB = new Map(), LMCOL = [], LM_FOUND = new Set();
let lmMat = null, lmGlowMat = null;
const LMNAMES = {
  tundra: [list('Rimecrown,Whitehorn,Pale,Glacier,Winterfang,Cold'), list('Peaks,Spires,Teeth,Massif,Ascent,Crown')],
  high: [list('Stormspine,Thunder,Skyrent,Windcarved,Eagle,Grey'), list('Spires,Arch,Pillars,Needles,Gate,Stair')],
  ash: [list('Ashen,Cinder,Burnt,Fallen,Smouldering,Obsidian'), list('Citadel,Crown,Ribcage,Obelisks,Bastion,Ruin')],
  forest: [list('Elder,Whisper,Greatroot,Ancient,Mossheart,Verdant'), list('Tree,Oak,Giants,Grove,Sentinel,Canopy')],
  swamp: [list('Mire,Drowned,Witch,Rotting,Gloom,Leaning'), list('Tower,Snag,Mushrooms,Stump,Spire,Hollow')],
  desert: [list('Sun,Buried,Sandblind,Forgotten,Golden,Dust'), list('Pyramid,Colossus,Mesa,Obelisk,Sphinx,Tomb')],
  plains: [list('Windswept,Standing,Old,Lonely,Heron,Beacon'), list('Stones,Circle,Tower,Watch,Henge,Cairn')],
};
function lmInfo(cx, cz) {
  const key = cx + ',' + cz, rng = new RNG(WORLD_SEED + '|lm|' + key);
  if (!rng.chance(0.7)) return null;
  const x = cx * LM_CELL + rng.range(90, LM_CELL - 90), z = cz * LM_CELL + rng.range(90, LM_CELL - 90);
  if (Math.abs(x) < 90 && Math.abs(z) < 90) return null;
  const biome = BB(biomeAt(x, z)), y = heightAt(x, z);
  if (!LMNAMES[biome] || y < WL + 1.2 || nearTown(x, z, 150) || nearDg(x, z, 100)) return null;
  const nm = LMNAMES[biome];
  return { key, x, z, y, biome, v: rng.int(0, 2), seed: hashStr(WORLD_SEED + '|lm|' + key), name: 'The ' + rng.pick(nm[0]) + ' ' + rng.pick(nm[1]) };
}
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function buildLandmark(d) {
  const rng = new RNG(d.seed), items = [], glow = [], cols = [], oy = d.y - 1.5;
  const hz = BIOMES[d.biome].fog, haze = C(hz);
  const add = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => items.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: mixc(col, haze, 0.12) });
  const gl = (geo, x, y, z, sx, sy, sz, col, rx, ry, rz) => glow.push({ geo, m: mat(d.x + x, oy + y, d.z + z, sx, sy, sz, rx, ry, rz), c: C(col) });
  const col = (x, z, r) => cols.push({ x: d.x + x, z: d.z + z, r });
  // limb: cylinder from (x,y,z) along an outward direction
  const limb = (x, y, z, a, tilt, L, th, c) => { const dx = Math.sin(tilt) * Math.cos(a), dy = Math.cos(tilt), dz = Math.sin(tilt) * Math.sin(a); add(GEO.cyl8, x + dx * L / 2, y + dy * L / 2, z + dz * L / 2, th, L, th, c, 0, Math.PI - a, tilt); return [x + dx * L, y + dy * L, z + dz * L]; };
  const peak = (x, z, r, h, rock, snow, tilt) => {
    const yaw = rng.range(0, 1.5);
    add(GEO.cone4, x, h / 2 - 3, z, r * 2, h, r * 2, rock, 0, yaw, 0);
    add(GEO.cone4, x + r * 0.25, h * 0.4, z - r * 0.15, r * 1.3, h * 0.85, r * 1.3, mixc(rock, [1, 1, 1], 0.12), 0, yaw + 0.6, 0);
    if (snow) { add(GEO.cone4, x, h * 0.58 + h * 0.21 - 3, z, r * 2 * 0.46, h * 0.44, r * 2 * 0.46, snow, 0, yaw, 0); add(GEO.cone4, x + r * 0.25, h * 0.45 + h * 0.28, z - r * 0.15, r * 1.3 * 0.4, h * 0.4, r * 1.3 * 0.4, snow, 0, yaw + 0.6, 0); }
    for (let i = 0; i < 3; i++) { const a = rng.range(0, TAU); add(GEO.cone4, x + Math.cos(a) * r * 0.7, h * 0.2, z + Math.sin(a) * r * 0.7, r * 0.8, h * 0.45, r * 0.8, mixc(rock, [0, 0, 0], 0.15), 0, a, 0); }
    col(x, z, r * 0.78);
  };
  const giantTree = (x, z, h, r, canopy, bark) => {
    add(GEO.cyl8, x, h * 0.27, z, r * 2.1, h * 0.55, r * 2.1, bark); add(GEO.cyl8, x, h * 0.62, z, r * 1.6, h * 0.35, r * 1.6, mixc(bark, [1, 1, 1], 0.06)); add(GEO.cyl8, x, h * 0.86, z, r * 1.15, h * 0.3, r * 1.15, bark);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rng.range(-0.2, 0.2); add(GEO.cone4, x + Math.cos(a) * r * 1.05, r * 0.55, z + Math.sin(a) * r * 1.05, r * 1.0, r * 3.2, r * 1.0, mixc(bark, [0, 0, 0], 0.2), 0, Math.PI - a, 1.25); }
    const ends = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + rng.range(-0.3, 0.3), by = h * rng.range(0.6, 0.85), e = limb(x, by, z, a, rng.range(0.9, 1.2), r * rng.range(5, 8), r * 0.7, bark); ends.push(e); }
    if (canopy) {
      const cc = canopy;
      add(GEO.sph2, x, h + r * 1.2, z, r * 9, r * 4.5, r * 9, cc); add(GEO.sph2, x, h + r * 2.4, z, r * 6, r * 3.2, r * 6, mixc(cc, [1, 1, 0.6], 0.18));
      for (const e of ends) add(GEO.sph2, e[0], e[1] + r * 0.6, e[2], r * rng.range(4.5, 6.5), r * 2.6, r * rng.range(4.5, 6.5), mixc(cc, [0, 0.1, 0], rng.range(0, 0.25)));
      for (let i = 0; i < 14; i++) { const a = rng.range(0, TAU), rr = r * rng.range(3, 7), len = r * rng.range(2, 5); add(GEO.cyl8, x + Math.cos(a) * rr, h * 0.72 - len / 2 + rng.range(0, 4), z + Math.sin(a) * rr, 0.3, len, 0.3, [0.25, 0.4, 0.2]); }
      for (let i = 0; i < 16; i++) { const a = rng.range(0, TAU), rr = r * rng.range(2.5, 7); gl(GEO.sph, x + Math.cos(a) * rr, h * rng.range(0.55, 0.8), z + Math.sin(a) * rr, 1.0, 1.0, 1.0, rng.chance(0.5) ? '#ffe9a0' : '#9affc8'); }
    }
    col(x, z, r * 1.25);
  };
  const ruinWall = (x, z, len, h, yaw, c) => { add(GEO.box, x, h / 2, z, len, h, 3, c, 0, yaw, 0); for (let i = 0; i < 4; i++) add(GEO.box, x + Math.cos(yaw) * (i - 1.5) * len / 4, h + 0.8, z - Math.sin(yaw) * (i - 1.5) * len / 4, len / 8, 1.8, 3.2, mixc(c, [0, 0, 0], 0.1), 0, yaw, 0); };
  const biome = d.biome, v = d.v;
  if (biome === 'tundra') {
    const rock = C('#6b7a8c'), snow = C('#f2f8ff'), ice = C('#b4def2');
    if (v === 0) { peak(0, 0, rng.range(48, 60), rng.range(95, 130), rock, snow); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + rng.range(-0.3, 0.3), dd = rng.range(55, 80); peak(Math.cos(a) * dd, Math.sin(a) * dd, rng.range(24, 36), rng.range(50, 85), mixc(rock, [0.5, 0.55, 0.65], 0.2), snow); } }
    else if (v === 1) { for (let i = 0; i < 9; i++) { const a = rng.range(0, TAU), dd = i ? rng.range(8, 34) : 0, h = i ? rng.range(40, 95) : 130, r = i ? rng.range(5, 9) : 13; add(GEO.cone4, Math.cos(a) * dd, h / 2 - 2, Math.sin(a) * dd, r * 2, h, r * 2, ice, rng.range(-0.1, 0.1), rng.range(0, 1.5), rng.range(-0.1, 0.1)); gl(GEO.cone4, Math.cos(a) * dd, h * 0.3, Math.sin(a) * dd, r * 0.7, h * 0.5, r * 0.7, '#8fe4ff', 0, 0, 0); col(Math.cos(a) * dd, Math.sin(a) * dd, r * 0.9); } }
    else { for (const s of [-1, 1]) { add(GEO.cone4, s * 26, 34, 0, 26, 68, 26, ice); col(s * 26, 0, 12); } add(GEO.box, 0, 64, 0, 60, 9, 18, mixc(ice, snow, 0.5)); add(GEO.cone4, 0, 74, 0, 24, 18, 14, snow); peak(0, 70, 30, 60, rock, snow); }
  } else if (biome === 'high') {
    const rock = C('#7e8088'), dk = C('#5a5c64');
    if (v === 0) { for (let i = 0; i < 7; i++) { const a = rng.range(0, TAU), dd = i ? rng.range(10, 40) : 0, h = i ? rng.range(50, 95) : 120; add(GEO.cone4, Math.cos(a) * dd, h / 2 - 3, Math.sin(a) * dd, rng.range(8, 14), h, rng.range(8, 14), i % 2 ? rock : dk, 0, rng.range(0, 1.5), 0); col(Math.cos(a) * dd, Math.sin(a) * dd, 6); } gl(GEO.cone4, 0, 75, 0, 4, 40, 4, '#8fb8ff', 0, 0, 0); }
    else if (v === 1) { for (const s of [-1, 1]) { add(GEO.box, s * 26, 27, 0, 16, 56, 18, s > 0 ? rock : dk, 0, 0, s * 0.04); col(s * 26, 0, 12); } add(GEO.box, 0, 60, 0, 78, 14, 20, rock, 0, 0, 0.02); add(GEO.box, 0, 70, 0, 58, 8, 16, dk); for (let i = 0; i < 5; i++) add(GEO.cone4, (i - 2) * 14, 80, 0, 7, 12, 7, dk); }
    else { for (let i = 0; i < 4; i++) { const h = rng.range(60, 100), a = (i / 4) * TAU; add(GEO.cone4, Math.cos(a) * 24, h / 2 - 2, Math.sin(a) * 24, 10, h, 10, rock, 0, a, 0); col(Math.cos(a) * 24, Math.sin(a) * 24, 5); } gl(GEO.cone4, 0, 45, 0, 11, 90, 11, '#7fd0ff', 0, 0, 0); gl(GEO.cone4, 0, 105, 0, 5, 20, 5, '#d8f4ff', 0, 0, Math.PI); col(0, 0, 6); }
  } else if (biome === 'ash') {
    const st = C('#4a403c'), dk = C('#2c2624'), ob = C('#1a1618');
    if (v === 0) { // ruined citadel
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; if (i % 3 === 1) continue; ruinWall(Math.cos(a) * 38, Math.sin(a) * 38, 26, rng.range(9, 20), a + Math.PI / 2, st); col(Math.cos(a) * 38, Math.sin(a) * 38, 11); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, h = rng.range(24, 44); add(GEO.cyl8, Math.cos(a) * 42, h / 2, Math.sin(a) * 42, 9, h, 9, st); add(GEO.cone4, Math.cos(a) * 42, h + 3, Math.sin(a) * 42, 9, 8 + (i % 2) * 8, 9, dk, 0, 0.3, 0.12 * (i % 2 ? 1 : -1)); gl(GEO.sph, Math.cos(a) * 42, h * 0.7, Math.sin(a) * 42 - 4.6, 1.6, 2.4, 1.0, '#ff8a3a'); col(Math.cos(a) * 42, Math.sin(a) * 42, 5.5); }
      add(GEO.box, 0, 14, 0, 22, 28, 22, st); add(GEO.cone4, 3, 33, 2, 18, 14, 18, dk, 0.1, 0.4, -0.12); gl(GEO.box, 0, 6, -11.2, 5, 9, 0.6, '#ff6a20'); col(0, 0, 13);
    } else if (v === 1) { // the broken crown
      for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, h = 34 + (i % 3) * 14 + rng.range(0, 8); add(GEO.cone4, Math.cos(a) * 30, h / 2 - 2, Math.sin(a) * 30, 8, h, 8, ob, 0, a, 0); col(Math.cos(a) * 30, Math.sin(a) * 30, 4.2); }
      add(GEO.cyl8, 0, 4, 0, 66, 8, 66, dk); gl(GEO.cyl8, 0, 8.3, 0, 22, 0.6, 22, '#ff5a1a'); gl(GEO.cone4, 0, 30, 0, 8, 56, 8, '#ff9a40', 0, 0, 0);
    } else { // colossus ribcage
      for (let i = 0; i < 7; i++) { const z = (i - 3) * 9, rr = 24 - Math.abs(i - 3) * 2.4; for (const s of [-1, 1]) { let px = s * 4, py = 2; for (let k = 0; k < 6; k++) { const ang = (k / 6) * 2.1; const nx = s * (4 + Math.sin(ang + 0.2) * rr), ny = Math.cos(ang) * rr * 0.9 + 2 - rr * 0.1; const L = Math.hypot(nx - px, ny - py) + 0.6, rot = Math.atan2(nx - px, ny - py); add(GEO.cyl8, (px + nx) / 2, (py + ny) / 2, z, 2.2, L, 2.2, [0.8, 0.77, 0.7], 0, 0, -rot); px = nx; py = ny; } } }
      add(GEO.cyl8, 0, 1.5, 0, 3, 3, 90, [0.74, 0.71, 0.64], Math.PI / 2, 0, 0); add(GEO.sph2, 0, 7, -52, 16, 14, 18, [0.82, 0.8, 0.72]); gl(GEO.sph, -4, 8, -60, 3, 3, 1.5, '#ff8a3a'); gl(GEO.sph, 4, 8, -60, 3, 3, 1.5, '#ff8a3a'); col(0, -52, 8);
    }
  } else if (biome === 'forest') {
    const bark = C('#4d3a28'), leaf = C('#2f6a30');
    if (v === 0) giantTree(0, 0, rng.range(85, 110), rng.range(6, 8), leaf, bark);
    else if (v === 1) { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5; giantTree(Math.cos(a) * 26, Math.sin(a) * 26, rng.range(50, 70), rng.range(3.4, 4.4), mixc(leaf, [0.9, 0.5, 0.2], i % 2 ? 0.3 : 0), bark); } gl(GEO.cyl8, 0, 0.4, 0, 18, 0.3, 18, '#7affd0'); }
    else { giantTree(0, 0, 95, 7, leaf, bark); for (let i = 0; i < 3; i++) { const a = i * 2.1, py = 22 + i * 14; add(GEO.cyl8, Math.cos(a) * 9, py, Math.sin(a) * 9, 14, 1.2, 14, C('#6a4a30')); gl(GEO.sph, Math.cos(a) * 9, py + 3, Math.sin(a) * 9, 1.4, 1.4, 1.4, '#ffe9a0'); } }
  } else if (biome === 'swamp') {
    const bark = C('#3a3328'), moss = C('#4a6a3a');
    if (v === 0) { giantTree(0, 0, 70, 5, null, bark); for (let i = 0; i < 18; i++) { const a = rng.range(0, TAU), rr = rng.range(6, 24), len = rng.range(6, 18); add(GEO.cone4, Math.cos(a) * rr, 50 - len / 2, Math.sin(a) * rr, 0.9, len, 0.9, moss, Math.PI, 0, 0); } for (let i = 0; i < 12; i++) { const a = rng.range(0, TAU), rr = rng.range(4, 26); gl(GEO.sph, Math.cos(a) * rr, rng.range(8, 50), Math.sin(a) * rr, 0.9, 0.9, 0.9, '#b8ff6a'); } }
    else if (v === 1) { const lean = 0.2; add(GEO.cyl8, 3, 20, 0, 15, 42, 15, C('#5a5a52'), 0, 0, -lean); add(GEO.cyl8, 8, 46, 0, 13, 6, 13, C('#4a4a42'), 0, 0, -lean); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(GEO.box, 8 + Math.cos(a) * 6, 51, Math.sin(a) * 6, 3, 4, 3, C('#4a4a42'), 0, a, -lean); } gl(GEO.box, 3, 26, -7.7, 3, 5, 0.6, '#b8ff6a'); col(2, 0, 8.5); for (let i = 0; i < 5; i++) { const a = rng.range(0, TAU); add(GEO.box, Math.cos(a) * 20, 3, Math.sin(a) * 20, 6, 6, 6, C('#55554c'), 0.2, a, 0.2); } }
    else { for (let i = 0; i < 6; i++) { const a = rng.range(0, TAU), rr = i ? rng.range(10, 28) : 0, h = i ? rng.range(14, 26) : 38, r = i ? rng.range(5, 8) : 13; add(GEO.cyl8, Math.cos(a) * rr, h / 2, Math.sin(a) * rr, r * 0.5, h, r * 0.5, C('#cfc6a8')); add(GEO.sph2, Math.cos(a) * rr, h, Math.sin(a) * rr, r * 2.4, r * 1.1, r * 2.4, i % 2 ? C('#8a4a8a') : C('#5a8a6a')); for (let k = 0; k < 5; k++) gl(GEO.sph, Math.cos(a) * rr + rng.range(-r, r), h + r * 0.35, Math.sin(a) * rr + rng.range(-r, r), 0.8, 0.8, 0.8, '#d8ffa0'); col(Math.cos(a) * rr, Math.sin(a) * rr, r * 0.55); } }
  } else if (biome === 'desert') {
    const sd = C('#d6b878'), dk = C('#b4955a');
    if (v === 0) { for (let i = 0; i < 9; i++) { const w = 96 - i * 9.6; add(GEO.box, 0, i * 6 + 3, 0, w, 6.2, w, i % 2 ? dk : sd); } add(GEO.cone4, 0, 86, 0, 13, 16, 13, C('#e8d080')); gl(GEO.cone4, 0, 96, 0, 6, 14, 6, '#fff0a0', 0, 0, 0); col(0, 0, 42); }
    else if (v === 1) { for (const s of [-1, 1]) { add(GEO.box, s * 8, 20, 0, 12, 40, 14, sd); add(GEO.box, s * 8, 3, -4, 14, 6, 20, dk); } add(GEO.box, 0, 56, 0, 30, 34, 18, sd, 0, 0, 0.04); add(GEO.sph2, -34, 8, -12, 26, 22, 22, dk, 0.2, 0.4, 0.1); add(GEO.box, 36, 14, 8, 9, 28, 40, sd, 0.3, 0.2, 1.2); col(0, 0, 14); col(-34, -12, 11); }
    else { for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5, rr = i ? 38 : 0, h = 26 + i * 6, r = i ? 20 : 30; add(GEO.cyl8, Math.cos(a) * rr, h / 2, Math.sin(a) * rr, r * 2, h, r * 2, i % 2 ? dk : sd); add(GEO.cyl8, Math.cos(a) * rr, h * 0.25, Math.sin(a) * rr, r * 2.1, h * 0.12, r * 2.1, C('#a47a48')); add(GEO.cyl8, Math.cos(a) * rr, h * 0.62, Math.sin(a) * rr, r * 2.05, h * 0.1, r * 2.05, C('#c0905a')); col(Math.cos(a) * rr, Math.sin(a) * rr, r * 0.95); } for (let i = 0; i < 3; i++) add(GEO.cone4, -12 + i * 12, 22, -60, 5, 44, 5, sd); }
  } else if (biome === 'plains') {
    const st = C('#8c8e86'), dk = C('#6c6e68');
    if (v === 0) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, h = rng.range(9, 15); add(GEO.box, Math.cos(a) * 24, h / 2, Math.sin(a) * 24, 4.4, h, 3, i % 2 ? st : dk, rng.range(-0.06, 0.06), a + Math.PI / 2, rng.range(-0.06, 0.06)); col(Math.cos(a) * 24, Math.sin(a) * 24, 2.4); if (i % 3 === 0) { const b = ((i + 1) / 9) * TAU; add(GEO.box, Math.cos((a + b) / 2) * 24, 16, Math.sin((a + b) / 2) * 24, 18, 2.6, 3, st, 0, (a + b) / 2 + Math.PI / 2, 0); } } add(GEO.box, 0, 1.4, 0, 9, 2.8, 5, dk); gl(GEO.box, 0, 3.0, 0, 7, 0.3, 3.4, '#8fd8ff'); col(0, 0, 5); }
    else if (v === 1) { add(GEO.cyl8, 0, 22, 0, 13, 44, 13, st); add(GEO.cyl8, 0, 46, 0, 18, 5, 18, dk); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; add(GEO.box, Math.cos(a) * 8.2, 50, Math.sin(a) * 8.2, 4, 4, 3, dk, 0, a + Math.PI / 2, 0); } gl(GEO.cone, 0, 54, 0, 8, 12, 8, '#ff9a30', 0, 0, 0); gl(GEO.sph, 0, 50, 0, 5, 5, 5, '#ffd070'); add(GEO.box, 0, 2, 0, 34, 4, 34, dk); col(0, 0, 9); }
    else { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; add(GEO.box, Math.cos(a) * 12, 16, Math.sin(a) * 12, 8, 32, 8, i % 2 ? st : dk, 0, a, 0.03); col(Math.cos(a) * 12, Math.sin(a) * 12, 5); } add(GEO.box, 0, 33, 0, 36, 5, 8, st, 0, 0.5, 0); add(GEO.cone4, 0, 6, 0, 9, 11, 9, dk); gl(GEO.sph, 0, 28, 0, 3, 3, 3, '#a0e8ff'); }
  }
  const g = new THREE.Group();
  if (items.length) g.add(new THREE.Mesh(mergeItems(items), lmMat));
  if (glow.length) g.add(new THREE.Mesh(mergeItems(glow), lmGlowMat));
  return { group: g, cols, d };
}
function updateLandmarks(px, pz) {
  if (!lmMat) {
    lmMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
    lmGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  }
  const cx = Math.floor(px / LM_CELL), cz = Math.floor(pz / LM_CELL);
  let best = null, bd = 1e9;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const k = (cx + i) + ',' + (cz + j);
    if (LMB.has(k)) continue;
    const dd = Math.hypot((cx + i + 0.5) * LM_CELL - px, (cz + j + 0.5) * LM_CELL - pz);
    if (dd < bd) { bd = dd; best = [cx + i, cz + j, k]; }
  }
  if (best) { // at most one landmark per call so the frame never hitches
    const d = lmInfo(best[0], best[1]);
    if (!d) LMB.set(best[2], null);
    else { const b = buildLandmark(d); LMB.set(best[2], b); G.world.add(b.group); for (const c of b.cols) LMCOL.push(c); }
  }
  for (const [k, b] of Array.from(LMB)) { // let go of the ones far behind us
    const p = k.split(',').map(Number);
    if (Math.abs(p[0] - cx) > 5 || Math.abs(p[1] - cz) > 5) {
      if (b) { G.world.remove(b.group); b.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const c of b.cols) { const q = LMCOL.indexOf(c); if (q >= 0) LMCOL.splice(q, 1); } }
      LMB.delete(k);
    }
  }
  for (const [k, b] of LMB) {
    if (!b) continue;
    const dd = Math.hypot(px - b.d.x, pz - b.d.z);
    if (dd < 110 && !LM_FOUND.has(b.d.key)) { LM_FOUND.add(b.d.key); G.landmarks = (G.landmarks || 0) + 1; banner(b.d.name, 'Landmark discovered', 3200); sfx('level'); addXp(Math.round(20 + G.P.ch.level * 6)); }
  }
}
function clearLandmarks() {
  for (const [k, b] of LMB) if (b) { G.world.remove(b.group); b.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  LMB.clear(); LMCOL.length = 0;
}
function resetLandmarks() { clearLandmarks(); LM_FOUND.clear(); G.landmarks = 0; }
function collideLandmarks(pos, r) {
  for (const o of LMCOL) {
    const dx = pos.x - o.x, dz = pos.z - o.z, rr = o.r + r;
    if (Math.abs(dx) > rr || Math.abs(dz) > rr) continue;
    const d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2); pos.x = o.x + (dx / d) * rr; pos.z = o.z + (dz / d) * rr; }
  }
}
