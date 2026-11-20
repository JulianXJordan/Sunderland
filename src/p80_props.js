// ---------- p80: a fuller wilderness — ruins, shrines, wagons and camps, graves and standing stones, fungus, crystal and bone ----------
// every prop is a little builder: A(geo, x, y, z, sx, sy, sz, colour, rx, ry, rz, ph) adds a part, S(geo, a, b, radius, colour, ph) a rod from a to b.
// builders return the collider radius. Parts are rotated by a random yaw (Euler order YXZ, like the calamity flora) and merged per chunk.
const XG = {};
function xGeo(key, fn) { return XG[key] || (XG[key] = fn()); }
// bake several unit shapes into one geometry (one colour): detail without many merged items
function xBake(key, fn) { return xGeo(key, () => { const it = []; fn((geo, x, y, z, sx, sy, sz, rx, ry, rz) => it.push({ geo, m: mat(x, y, z, sx, sy, sz, rx, ry, rz), c: [1, 1, 1] })); return mergeItems(it); }); }
// man-made things keep roughly human size whatever the scatter scale
const xk = (s) => 0.88 + (s - 0.8) * 0.3;
// ----- baked shapes -----
// a spoked cart wheel, 1 across, axle along z
function xgWheel() { return xBake('wheel', (B) => { const n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; B(GEO.box, Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0, 0.09, 0.22, 0.09, 0, 0, a); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; B(GEO.box, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0, 0.42, 0.045, 0.045, 0, 0, a); } B(GEO.cyl8, 0, 0, 0, 0.18, 0.2, 0.18, Math.PI / 2, 0, 0); }); }
// a barrel of bowed staves (1 tall) and its iron hoops
function xgBarrel() { return xGeo('barrel', () => loftGeo([{ y: -0.5, w: 0.4, d: 0.4 }, { y: -0.25, w: 0.47, d: 0.47 }, { y: 0, w: 0.5, d: 0.5 }, { y: 0.25, w: 0.47, d: 0.47 }, { y: 0.5, w: 0.4, d: 0.4 }], 14, 1)); }
function xgHoops() { return xBake('hoops', (B) => { for (const [y, r] of [[-0.42, 0.85], [-0.2, 0.97], [0.2, 0.97], [0.42, 0.85]]) B(GEO.cyl8, 0, y, 0, r, 0.05, r); }); }
// a pointed hexagonal crystal, 1 tall
function xgCrystal() { return xGeo('crystal', () => loftGeo([{ y: -0.5, w: 0.3, d: 0.3 }, { y: 0.22, w: 0.38, d: 0.38 }, { y: 0.32, w: 0.34, d: 0.34 }, { y: 0.5, w: 0.02, d: 0.02 }], 6, 1)); }
// a domed mushroom cap, 1 across, 0.5 tall, base at y = 0
function xgCap() { return xGeo('cap', () => loftGeo([{ y: 0, w: 0.5, d: 0.5 }, { y: 0.08, w: 0.5, d: 0.5 }, { y: 0.2, w: 0.44, d: 0.44 }, { y: 0.32, w: 0.33, d: 0.33 }, { y: 0.42, w: 0.18, d: 0.18 }, { y: 0.47, w: 0.02, d: 0.02 }], 14, 1)); }
// a weathered standing stone, 1 tall, base at -0.5
function xgStone() { return xGeo('stone', () => loftGeo([{ y: -0.5, w: 0.46, d: 0.3 }, { y: -0.1, w: 0.5, d: 0.32, f: 1.1 }, { y: 0.25, w: 0.44, d: 0.28 }, { y: 0.42, w: 0.3, d: 0.22 }, { y: 0.5, w: 0.12, d: 0.1 }], 7, 0.8)); }
// a flat slab with a rounded top (headstones, runestones), 1 wide, 1.4 tall, base at 0
function xgSlab() { return xGeo('slab', () => { const P = [[-0.5, 0], [0.5, 0], [0.5, 0.9]]; for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; P.push([Math.cos(a) * 0.5, 0.9 + Math.sin(a) * 0.5]); } P.push([-0.5, 0.9]); return prismGeo(P, 1, 0); }); }
// half a tube (wagon canvas, tunnel roofs): radius 0.5, length 1 along z, arching over +y
function xgHalfTube() { return xGeo('htube', () => { const T = [], n = 10; for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI, a1 = ((i + 1) / n) * Math.PI; const p = (a, z) => [Math.cos(a) * 0.5, Math.sin(a) * 0.5, z]; T.push(...p(a0, -0.5), ...p(a1, -0.5), ...p(a1, 0.5), ...p(a0, -0.5), ...p(a1, 0.5), ...p(a0, 0.5)); } return flatGeoTwoSided(T); }); }
// a swallow-tailed banner cloth hanging from y = 0 down to -1, 0.6 wide
function xgBanner() { return xGeo('banner', () => prismGeo([[-0.3, 0], [0.3, 0], [0.3, -1], [0, -0.78], [-0.3, -1]], 1, 0)); }
// an arrow board for signposts, 1 long pointing +x
function xgArrow() { return xGeo('arrow', () => prismGeo([[-0.5, -0.12], [0.3, -0.12], [0.5, 0], [0.3, 0.12], [-0.5, 0.12]], 1, 0)); }
// a triangular gable, 1 wide, 0.5 tall, base at 0
function xgGable() { return xGeo('gable', () => prismGeo([[-0.5, 0], [0.5, 0], [0, 0.5]], 1, 0)); }
// a ring of masonry blocks (well heads, tower courses): radius 0.5, 1 tall
function xgRing() { return xBake('ring', (B) => { const n = 12; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = ((i + k * 0.5) / n) * TAU; B(GEO.box, Math.cos(a) * 0.43, -0.25 + k * 0.5, Math.sin(a) * 0.43, 0.15, 0.48, 0.25, 0, -a, 0); } }); }
// an arch of nine wedge stones, span 1 between the springers, rising 0.5
function xgArch(broken) { return xBake('arch' + (broken ? 'b' : ''), (B) => { const n = 9; for (let i = 0; i < n; i++) { if (broken && i > 3) continue; const a = Math.PI - ((i + 0.5) / n) * Math.PI; B(GEO.box, Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0, 0.17, 0.22, 0.3, 0, 0, a); } }); }
// a ribbed cage of bars, radius 0.5, 1 tall
function xgCage() { return xBake('cage', (B) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; B(GEO.cyl8, Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, 0.04, 1, 0.04); } for (const y of [-0.5, 0.5]) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; B(GEO.box, Math.cos(a) * 0.42, y, Math.sin(a) * 0.42, 0.05, 0.05, 0.36, 0, -a, 0); } B(GEO.cone, 0, 0.62, 0, 0.9, 0.25, 0.9); }); }

const XPROP = {};
// ===== ruins =====
XPROP.xp_ruinwall = (A, s, r) => {
  const k = xk(s), n = r.int(4, 6), w = 0.95 * k, stone = r.pick(['#8a8478', '#7a766c', '#948c7c']);
  let hi = 0;
  for (let i = 0; i < n; i++) {
    const h = (i === 1 || i === n - 2 ? r.range(2, 3.4) : r.range(0.6, 2.4)) * k, x = (i - (n - 1) / 2) * w;
    if (i === 2 && r.chance(0.5)) { A(GEO.box, x, 0.35 * k, 0, w, 0.7 * k, 0.7 * k, stone, 0, 0, 0, 'w'); A(GEO.box, x, 2.6 * k, 0, w * 1.05, 0.5 * k, 0.72 * k, stone, 0, 0, r.range(-0.08, 0.08), 'w'); continue; } // a window gap with a surviving lintel
    A(GEO.box, x, h / 2, 0, w * r.range(0.98, 1.04), h, 0.7 * k, stone, 0, 0, 0, 'w');
    A(GEO.box, x + r.range(-0.15, 0.15) * k, h + 0.12 * k, r.range(-0.08, 0.08), w * r.range(0.5, 0.8), 0.26 * k, 0.6 * k, stone, r.range(-0.1, 0.1), r.range(-0.2, 0.2), r.range(-0.25, 0.25), 'w');
    hi = Math.max(hi, h);
  }
  A(GEO.box, 0, 0.12 * k, 0, n * w + 0.3, 0.24 * k, 1.0 * k, shade(stone, 0.85), 0, 0, 0, 'w'); // footing course
  for (let i = 0; i < 4; i++) A(GEO.dod, r.range(-n / 2, n / 2) * w, 0.2 * k, r.range(0.7, 1.6) * k * (i % 2 ? 1 : -1), r.range(0.5, 0.9) * k, r.range(0.35, 0.6) * k, r.range(0.5, 0.8) * k, stone, r.range(0, 3), r.range(0, 3), 0);
  for (let i = 0; i < 3; i++) A(GEO.box, r.range(-n / 2, n / 2) * w * 0.8, r.range(0.6, hi * 0.8), -0.37 * k, r.range(0.5, 1.2) * k, r.range(0.6, 1.4) * k, 0.06, C(_leafA), 0, 0, r.range(-0.4, 0.4)); // ivy
  return 1.5 * k;
};
XPROP.xp_ruinarch = (A, s, r) => {
  const k = xk(s) * 1.15, stone = r.pick(['#9a9282', '#86826f', '#a49a86']), span = 2.4 * k, ph = 3.2 * k, broken = r.chance(0.45);
  for (const sx of [-1, 1]) {
    if (broken && sx > 0) { A(GEO.box, sx * span / 2, ph * 0.3, 0, 0.8 * k, ph * 0.6, 0.8 * k, stone, 0, 0, 0, 'w'); for (let i = 0; i < 3; i++) A(GEO.box, sx * (span / 2 + 0.8 + i * 0.6) * 1, 0.25 * k, r.range(-0.6, 0.6), 0.6 * k, 0.4 * k, 0.5 * k, stone, r.range(-0.3, 0.3), r.range(0, 3), r.range(-0.3, 0.3), 'w'); continue; }
    A(GEO.box, sx * span / 2, ph / 2, 0, 0.8 * k, ph, 0.8 * k, stone, 0, 0, 0, 'w');
    A(GEO.box, sx * span / 2, 0.2 * k, 0, 1.05 * k, 0.4 * k, 1.05 * k, shade(stone, 0.85), 0, 0, 0, 'w');
    A(GEO.box, sx * span / 2, ph - 0.1 * k, 0, 1.0 * k, 0.22 * k, 1.0 * k, shade(stone, 1.08), 0, 0, 0, 'w');
  }
  A(xgArch(broken), 0, ph, 0, span * 0.95, span * 0.95, 0.85 * k * 2.6, stone, 0, 0, 0, 'w');
  if (!broken) A(GEO.box, 0, ph + span * 0.55, 0, 0.36 * k, 0.5 * k, 0.86 * k, shade(stone, 1.1), 0, 0, 0, 'w'); // keystone
  A(GEO.box, -span / 2 + 0.05, ph * 0.5, -0.42 * k, 0.6 * k, ph * 0.6, 0.05, C(_leafA), 0, 0, 0.1);
  return 0;
};
XPROP.xp_columns = (A, s, r) => {
  const k = xk(s), marble = r.pick(['#d8d0c0', '#c8c0ae', '#b8b4a8']), n = 3;
  for (let i = 0; i < n; i++) {
    const x = (i - 1) * 2.2 * k, h = (i === 1 ? r.range(1.2, 2.6) : r.range(2.8, 4.2)) * k;
    A(GEO.box, x, 0.18 * k, 0, 1.0 * k, 0.36 * k, 1.0 * k, shade(marble, 0.9), 0, 0, 0, 'w');
    A(GEO.cyl8, x, 0.42 * k, 0, 0.8 * k, 0.14 * k, 0.8 * k, marble);
    A(GEO.cyl8, x, 0.5 * k + h / 2, 0, 0.62 * k, h, 0.62 * k, marble);
    if (h > 2.6 * k) { A(GEO.cyl8, x, 0.5 * k + h + 0.06 * k, 0, 0.78 * k, 0.14 * k, 0.78 * k, marble); A(GEO.box, x, 0.5 * k + h + 0.22 * k, 0, 0.95 * k, 0.2 * k, 0.95 * k, shade(marble, 0.95), 0, 0, 0, 'w'); }
    else A(GEO.cone4, x, 0.5 * k + h + 0.1 * k, 0, 0.6 * k, 0.3 * k, 0.6 * k, marble, 0.2, 0.7, 0.1);
  }
  // a fallen drum and a cracked capital
  A(GEO.cyl8, 0.4 * k, 0.32 * k, 1.5 * k, 0.62 * k, 1.6 * k, 0.62 * k, marble, 0, 0.3, Math.PI / 2);
  A(GEO.cyl8, -1.4 * k, 0.3 * k, 1.7 * k, 0.62 * k, 1.1 * k, 0.62 * k, shade(marble, 0.92), 0, -0.5, Math.PI / 2);
  A(GEO.box, 1.9 * k, 0.12 * k, -1.2 * k, 0.95 * k, 0.24 * k, 0.95 * k, marble, 0.15, 0.6, 0, 'w');
  return 1.1 * k;
};
XPROP.xp_watchtower = (A, s, r) => {
  const k = xk(s) * 1.2, stone = r.pick(['#8a8478', '#7c776c']), R = 2.1 * k, h = r.range(3.5, 5.5) * k;
  A(GEO.cyl8, 0, h / 2, 0, R * 2, h, R * 2, stone, 0, 0, 0, 'w');
  A(GEO.cyl8, 0, 0.3 * k, 0, R * 2.2, 0.6 * k, R * 2.2, shade(stone, 0.85), 0, 0, 0, 'w');
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r.range(-0.2, 0.2), hh = r.range(0.4, 2) * k; A(GEO.box, Math.cos(a) * R * 0.86, h + hh / 2, Math.sin(a) * R * 0.86, 1.1 * k, hh, 0.6 * k, stone, 0, -a + Math.PI / 2, 0, 'w'); }
  A(GEO.box, 0, 1.1 * k, -R + 0.02, 1.0 * k, 2.0 * k, 0.12, '#141210'); // dark doorway
  A(GEO.box, 0, 2.2 * k, -R - 0.04, 1.3 * k, 0.3 * k, 0.3 * k, shade(stone, 1.1), 0, 0, 0, 'w');
  A(GEO.box, R * 0.7, h * 0.6, -R * 0.72, 0.25 * k, 0.6 * k, 0.12, '#141210', 0, 0.8, 0); // arrow slit
  for (let i = 0; i < 5; i++) { const a = r.range(0, TAU), d = R + r.range(0.6, 2) * k; A(GEO.dod, Math.cos(a) * d, 0.25 * k, Math.sin(a) * d, r.range(0.5, 1) * k, r.range(0.35, 0.6) * k, r.range(0.5, 0.9) * k, stone, r.range(0, 3), r.range(0, 3), 0); }
  A(GEO.box, R * 0.96, h * 0.45, 0, 0.08, h * 0.7, 1.6 * k, C(_leafA), 0, 0, 0.04);
  return R + 0.2;
};
XPROP.xp_sandruin = (A, s, r) => {
  const k = xk(s) * 1.2, sand = '#c8aa78', stone = '#c0a070';
  A(GEO.sph2, 0, -0.2, 0, 5 * k, 1.4 * k, 4 * k, sand);
  const fz = -0.2 * k; // a colossal face sunk to the chin, staring out of the sand
  A(GEO.fhead, 0.6 * k, 0.7 * k, fz, 2.0 * k, 2.4 * k, 2.0 * k, stone, 0.12, 0, 0.18);
  A(GEO.box, 0.6 * k, 1.35 * k, fz - 0.9 * k, 1.5 * k, 0.22 * k, 0.3 * k, shade(stone, 0.95), 0.12, 0, 0.18); // brow
  for (const sx of [-1, 1]) A(GEO.sph, 0.6 * k + sx * 0.42 * k, 1.12 * k + sx * 0.08 * k, fz - 0.88 * k, 0.42 * k, 0.24 * k, 0.16 * k, '#4a3820', 0.12, 0, 0.18);
  A(GEO.snout || GEO.cone4, 0.58 * k, 0.78 * k, fz - 1.0 * k, 0.36 * k, 0.5 * k, 0.4 * k, stone, 0.5, 0, 0.18); // nose
  A(GEO.box, 0.55 * k, 0.38 * k, fz - 0.88 * k, 0.6 * k, 0.1 * k, 0.12 * k, '#6a5030', 0.12, 0, 0.18); // lips
  A(GEO.box, 0.1 * k, 1.9 * k, fz - 0.2 * k, 0.6 * k, 0.12 * k, 0.12 * k, '#5a4428', 0, 0.4, 0.9); // a crack
  A(GEO.box, -1.6 * k, 1.2 * k, 0.8 * k, 0.9 * k, 2.6 * k, 0.9 * k, stone, 0.12, 0.3, -0.18, 'w');
  A(GEO.box, -1.6 * k, 2.55 * k, 0.65 * k, 1.3 * k, 0.3 * k, 1.3 * k, shade(stone, 1.08), 0.12, 0.3, -0.18, 'w');
  for (let i = 0; i < 3; i++) A(GEO.box, r.range(-2, 2) * k, 0.15 * k, r.range(1.2, 2) * k, 0.8 * k, 0.3 * k, 0.6 * k, stone, 0, r.range(0, 3), 0, 'w');
  return 1.4 * k;
};
// ===== shrines and stones =====
XPROP.xp_shrine = (A, s, r) => {
  const k = xk(s), stone = r.pick(['#8e8a80', '#7e7a70']), wood = '#5a3c26', roof = r.pick(['#5a3a2a', '#3a4448', '#6a2e22']);
  A(GEO.box, 0, 0.25 * k, 0, 1.6 * k, 0.5 * k, 1.3 * k, stone, 0, 0, 0, 'w');
  A(GEO.box, 0, 0.55 * k, -0.2 * k, 1.2 * k, 0.1 * k, 0.6 * k, shade(stone, 1.1));
  A(GEO.box, 0, 1.3 * k, 0.45 * k, 1.3 * k, 1.5 * k, 0.16 * k, wood, 0, 0, 0, 'p');
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.6 * k, 1.3 * k, -0.4 * k, 0.14 * k, 1.5 * k, 0.14 * k, wood);
  A(GEO.cone4, 0, 2.35 * k, 0, 2.3 * k, 0.75 * k, 1.9 * k, roof, 0, Math.PI / 4, 0, 'f');
  A(GEO.cone4, 0, 2.85 * k, 0, 0.16 * k, 0.4 * k, 0.16 * k, '#c9a24a');
  // a robed figure, hands folded
  A(GEO.flare || GEO.cone, 0, 0.95 * k, 0.05 * k, 0.42 * k, 0.8 * k, 0.36 * k, '#c8c0b0');
  A(GEO.fhead, 0, 1.47 * k, 0.05 * k, 0.26 * k, 0.3 * k, 0.26 * k, '#d8d0c0');
  A(GEO.cone, 0, 1.57 * k, 0.07 * k, 0.34 * k, 0.32 * k, 0.32 * k, '#b8b0a0');
  // candles and offerings
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.28 * k; A(GEO.cyl8, x, 0.66 * k + (i % 2) * 0.04 * k, -0.42 * k, 0.07 * k, 0.16 * k + (i % 2) * 0.08 * k, 0.07 * k, '#efe6cc'); A(GEO.sph, x, 0.78 * k + (i % 2) * 0.08 * k, -0.42 * k, 0.05 * k, 0.09 * k, 0.05 * k, '#ffd060'); }
  A(GEO.sph, 0.45 * k, 0.6 * k, -0.15 * k, 0.16 * k, 0.1 * k, 0.16 * k, r.pick(['#c83a3a', '#e8c040', '#8a5ac8']));
  return 0.9 * k;
};
XPROP.xp_altar = (A, s, r) => {
  const k = xk(s), stone = r.pick(['#6a6460', '#585454', '#7a6e64']);
  for (let i = 0; i < 3; i++) A(GEO.box, 0, 0.12 * k + i * 0.24 * k, 0, (3.4 - i * 0.8) * k, 0.24 * k, (2.8 - i * 0.7) * k, shade(stone, 0.9 + i * 0.06), 0, 0, 0, 'w');
  A(GEO.box, 0, 1.05 * k, 0, 1.5 * k, 0.75 * k, 0.8 * k, stone, 0, 0, 0, 'w');
  A(GEO.box, 0, 1.46 * k, 0, 1.7 * k, 0.1 * k, 0.95 * k, shade(stone, 1.1));
  A(GEO.box, 0, 1.52 * k, 0, 1.1 * k, 0.03, 0.5 * k, '#5a1218'); // old stains
  A(GEO.cyl8, 0.4 * k, 1.6 * k, 0, 0.36 * k, 0.16 * k, 0.36 * k, '#8a6a3a');
  A(GEO.box, -0.4 * k, 1.56 * k, 0.1 * k, 0.5 * k, 0.04 * k, 0.12 * k, '#a8a8b0', 0, 0.4, 0); // a ritual knife
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = sx * 1.5 * k, z = sz * 1.2 * k;
    A(GEO.cyl8, x, 0.6 * k, z, 0.12 * k, 1.2 * k, 0.12 * k, '#3a3430');
    A(GEO.cone, x, 1.25 * k, z, 0.5 * k, 0.22 * k, 0.5 * k, '#3a3430', Math.PI, 0, 0);
    A(GEO.sph, x, 1.38 * k, z, 0.3 * k, 0.16 * k, 0.3 * k, r.chance(0.6) ? '#ff8a3a' : '#2a2420');
  }
  return 1.6 * k;
};
XPROP.xp_menhir = (A, s, r) => {
  const h = r.range(3.4, 5.2) * s, stone = rockTintless(r);
  A(xgStone(), 0, h / 2, 0, 1.5 * s, h, 1.5 * s, stone, r.range(-0.06, 0.06), r.range(0, 3), r.range(-0.06, 0.06));
  const glow = r.pick(['#6ae0c8', '#8ab8ff', '#e8c060', '#c86ae0']);
  for (let i = 0; i < 4; i++) A(GEO.box, r.range(-0.15, 0.15) * s, h * (0.25 + i * 0.13), -0.47 * s, r.range(0.12, 0.35) * s, 0.06 * s, 0.05, glow, 0, 0, r.range(-0.6, 0.6));
  A(GEO.box, 0, h * 0.7, -0.45 * s, 0.05 * s, 0.4 * s, 0.05, glow);
  for (let i = 0; i < 3; i++) { const a = r.range(0, TAU), d = r.range(1.4, 2.4) * s, hh = r.range(0.6, 1.4) * s; A(xgStone(), Math.cos(a) * d, hh / 2 - 0.1, Math.sin(a) * d, 0.8 * s, hh, 0.8 * s, stone, r.range(-0.2, 0.2), r.range(0, 3), r.range(-0.2, 0.2)); }
  A(GEO.cyl8, 0, 0.04, 0, 2.6 * s, 0.08, 2.4 * s, C(_leafA));
  return 0.8 * s;
};
// stones take the land's rock colour, a little cooler
function rockTintless(r) { const c = kindRockCol(); return [c[0] * 0.95, c[1] * 0.97, c[2] * 1.02].map((v) => clamp(v * r.range(0.92, 1.08), 0, 1)); }
XPROP.xp_dolmen = (A, s, r) => {
  const stone = rockTintless(r), h = r.range(1.8, 2.4) * s;
  for (const [x, z] of [[-1.1, 0.5], [1.1, 0.6], [0, -0.8]]) A(xgStone(), x * s, h / 2 - 0.1, z * s, 0.9 * s, h, 1.0 * s, stone, r.range(-0.08, 0.08), r.range(0, 3), r.range(-0.08, 0.08));
  A(GEO.dod, 0, h + 0.15 * s, 0, 3.6 * s, 0.7 * s, 2.8 * s, stone, r.range(-0.12, 0.12), r.range(0, 3), r.range(-0.08, 0.08));
  A(GEO.cyl8, 0, 0.04, 0, 1.6 * s, 0.06, 1.4 * s, '#2a2420');
  return 1.4 * s;
};
XPROP.xp_cairn = (A, s, r) => {
  const stone = rockTintless(r); let y = 0, w = 1.5 * s;
  for (let i = 0; i < 7; i++) { const t = r.range(0.28, 0.42) * s; A(GEO.dod, r.range(-0.08, 0.08) * s, y + t / 2, r.range(-0.08, 0.08) * s, w, t * 1.3, w * r.range(0.8, 1), stone, r.range(-0.1, 0.1), r.range(0, 3), r.range(-0.1, 0.1)); y += t * 0.85; w *= 0.82; }
  A(GEO.cyl8, 0, y + 0.3 * s, 0, 0.06 * s, 0.8 * s, 0.06 * s, '#4a3a2a', 0.1, 0, 0.05);
  A(GEO.box, 0.1 * s, y + 0.5 * s, 0, 0.3 * s, 0.4 * s, 0.02, r.pick(['#a83030', '#3a6aa8', '#d8c8a0']), 0, 0, -0.2);
  for (let i = 0; i < 4; i++) { const a = r.range(0, TAU); A(GEO.dod, Math.cos(a) * 1.0 * s, 0.1 * s, Math.sin(a) * 1.0 * s, 0.5 * s, 0.3 * s, 0.5 * s, stone, 0, r.range(0, 3), 0); }
  return 0.7 * s;
};
XPROP.xp_runestone = (A, s, r) => {
  const k = xk(s) * 1.1, stone = rockTintless(r), paint = r.pick(['#b83a2a', '#c8a040', '#3a8ab8']), h = 1.6 * k;
  A(xgSlab(), 0, 0, 0, 1.1 * k, h / 1.4, 0.32 * k, stone, r.range(-0.08, 0.08), 0, r.range(-0.06, 0.06));
  // a knot of carved bands across the face, painted
  for (let i = 0; i < 5; i++) A(GEO.box, 0, 0.3 * k + i * 0.22 * k, -0.17 * k, 0.75 * k, 0.04 * k, 0.03, paint, 0, 0, (i % 2 ? 1 : -1) * 0.35);
  A(GEO.box, 0, 0.75 * k, -0.17 * k, 0.04 * k, 1.0 * k, 0.03, paint);
  A(GEO.cyl8, 0, 1.32 * k, -0.17 * k, 0.3 * k, 0.03, 0.3 * k, paint, Math.PI / 2, 0, 0);
  A(GEO.cyl8, 0, 0.05, 0, 1.8 * k, 0.1, 1.2 * k, C(_leafA));
  return 0.6 * k;
};
XPROP.xp_statue = (A, s, r) => {
  const k = xk(s) * 1.25, st = r.pick(['#8a9088', '#9a968a', '#7a8270']), moss = C(_leafA);
  A(GEO.box, 0, 0.3 * k, 0, 1.5 * k, 0.6 * k, 1.5 * k, shade(st, 0.85), 0, 0, 0, 'w');
  A(GEO.box, 0, 0.75 * k, 0, 1.2 * k, 0.3 * k, 1.2 * k, st, 0, 0, 0, 'w');
  const y0 = 0.9 * k; // a knight resting on his sword
  for (const sx of [-1, 1]) { A(GEO.thigh || GEO.limb, sx * 0.15 * k, y0 + 0.6 * k, 0, 0.26 * k, 0.6 * k, 0.28 * k, st); A(GEO.calf || GEO.limb, sx * 0.15 * k, y0 + 0.22 * k, 0, 0.22 * k, 0.5 * k, 0.24 * k, st); }
  A(GEO.robeSkirt || GEO.cone, 0, y0 + 0.7 * k, 0, 0.62 * k, 0.6 * k, 0.5 * k, st);
  A(GEO.chest, 0, y0 + 1.3 * k, 0, 0.62 * k, 0.72 * k, 0.4 * k, st);
  for (const sx of [-1, 1]) { A(GEO.pauldron || GEO.fsph2, sx * 0.33 * k, y0 + 1.58 * k, 0, 0.3 * k, 0.24 * k, 0.3 * k, st); A(GEO.limb, sx * 0.24 * k, y0 + 1.22 * k, -0.2 * k, 0.16 * k, 0.55 * k, 0.16 * k, st, -0.6, 0, sx * 0.35); }
  A(GEO.fhead, 0, y0 + 1.86 * k, 0, 0.32 * k, 0.36 * k, 0.34 * k, st);
  A(GEO.cyl8, 0, y0 + 1.9 * k, 0, 0.36 * k, 0.3 * k, 0.38 * k, shade(st, 0.95));
  A(GEO.box, 0, y0 + 1.92 * k, -0.18 * k, 0.24 * k, 0.04 * k, 0.04, '#2a2a28'); // visor slit
  A(GEO.box, 0, y0 + 1.3 * k, 0.24 * k, 0.7 * k, 1.3 * k, 0.06 * k, shade(st, 0.9), 0.08, 0, 0); // cloak
  A(GEO.box, 0, y0 + 0.55 * k, -0.42 * k, 0.1 * k, 1.1 * k, 0.04 * k, st); // the sword, point down
  A(GEO.box, 0, y0 + 1.12 * k, -0.42 * k, 0.42 * k, 0.07 * k, 0.07 * k, st);
  A(GEO.box, 0, y0 + 1.03 * k, -0.42 * k, 0.07 * k, 0.07 * k, 0.07 * k, shade(st, 1.2));
  A(GEO.box, 0.2 * k, y0 + 1.5 * k, -0.21 * k, 0.3 * k, 0.4 * k, 0.04, moss, 0, 0, 0.3);
  if (r.chance(0.35)) A(GEO.fhead, 0.6 * k, 0.12 * k, -0.9 * k, 0.32 * k, 0.36 * k, 0.34 * k, st, 1.2, 0.4, 0.3); // a fallen head from another
  return 0.9 * k;
};
XPROP.xp_stonelantern = (A, s, r) => {
  const k = xk(s), st = r.pick(['#8a8a84', '#7a786e']);
  A(GEO.cyl8, 0, 0.12 * k, 0, 0.9 * k, 0.24 * k, 0.9 * k, st);
  A(GEO.cyl8, 0, 0.75 * k, 0, 0.32 * k, 1.1 * k, 0.32 * k, st);
  A(GEO.box, 0, 1.36 * k, 0, 0.8 * k, 0.14 * k, 0.8 * k, st);
  A(GEO.box, 0, 1.68 * k, 0, 0.6 * k, 0.5 * k, 0.6 * k, st);
  A(GEO.box, 0, 1.68 * k, 0, 0.64 * k, 0.3 * k, 0.3 * k, '#ffcc66'); A(GEO.box, 0, 1.68 * k, 0, 0.3 * k, 0.3 * k, 0.64 * k, '#ffcc66'); // lit windows
  A(GEO.cone4, 0, 2.15 * k, 0, 1.25 * k, 0.45 * k, 1.25 * k, st, 0, Math.PI / 4, 0);
  A(GEO.sph, 0, 2.45 * k, 0, 0.2 * k, 0.24 * k, 0.2 * k, st);
  A(GEO.box, 0.25 * k, 0.8 * k, -0.17 * k, 0.2 * k, 0.5 * k, 0.03, C(_leafA));
  return 0.45 * k;
};
// ===== villages and roads =====
XPROP.xp_well = (A, s, r) => {
  const k = xk(s), stone = r.pick(['#8a8478', '#7a7468']), wood = '#5a3e28', roof = r.pick(['#6a4a32', '#4a3a30']);
  A(xgRing(), 0, 0.45 * k, 0, 2.0 * k, 0.9 * k, 2.0 * k, stone, 0, 0, 0, 'w');
  A(GEO.cyl8, 0, 0.92 * k, 0, 2.05 * k, 0.1 * k, 2.05 * k, shade(stone, 1.1));
  A(GEO.cyl8, 0, 0.6 * k, 0, 1.6 * k, 0.05, 1.6 * k, '#10161a'); // dark water
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.92 * k, 1.5 * k, 0, 0.16 * k, 2.2 * k, 0.16 * k, wood);
  A(GEO.cyl8, 0, 2.15 * k, 0, 0.14 * k, 1.9 * k, 0.14 * k, wood, 0, 0, Math.PI / 2);
  A(GEO.cyl8, 0, 2.15 * k, 0, 0.24 * k, 0.5 * k, 0.24 * k, '#b8a478', 0, 0, Math.PI / 2); // rope drum
  A(GEO.box, 1.08 * k, 2.0 * k, 0, 0.06 * k, 0.32 * k, 0.06 * k, '#3a3a3e'); A(GEO.box, 1.12 * k, 1.85 * k, -0.1 * k, 0.06 * k, 0.06 * k, 0.25 * k, '#3a3a3e');
  A(GEO.cyl8, 0, 1.75 * k, 0, 0.03 * k, 0.8 * k, 0.03 * k, '#b8a478');
  A(GEO.cyl8, 0, 1.25 * k, 0, 0.32 * k, 0.32 * k, 0.32 * k, '#6a4a30'); A(GEO.cyl8, 0, 1.25 * k, 0, 0.35 * k, 0.04 * k, 0.35 * k, '#3a3a3e');
  for (const sz of [-1, 1]) A(GEO.box, 0, 2.62 * k, sz * 0.48 * k, 2.4 * k, 0.08 * k, 1.15 * k, roof, sz * 0.7, 0, 0, 'f');
  A(GEO.box, 0, 2.98 * k, 0, 2.45 * k, 0.12 * k, 0.12 * k, wood);
  return 1.2 * k;
};
XPROP.xp_footbridge = (A, s, r, S) => {
  const k = xk(s), wood = '#6a4a30', dk = '#4a3424', L = 5 * k;
  for (const sx of [-1, 1]) A(GEO.cyl8, sx * 0.7 * k, 0.5 * k, 0, 0.24 * k, L, 0.24 * k, dk, Math.PI / 2 - 0.0, 0, 0, 'b');
  for (let i = 0; i < 11; i++) { const z = (i - 5) * 0.44 * k; if (i === 7 && r.chance(0.5)) continue; A(GEO.box, r.range(-0.04, 0.04), 0.66 * k, z, 1.8 * k, 0.08 * k, 0.38 * k, i % 3 ? wood : shade(wood, 0.85), 0, r.range(-0.06, 0.06), r.range(-0.03, 0.03), 'p'); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(GEO.cyl8, sx * 0.85 * k, 0.75 * k, sz * 2.2 * k, 0.16 * k, 1.5 * k, 0.16 * k, dk, 0, 0, 0, 'b');
  for (const sx of [-1, 1]) S(GEO.cyl8, [sx * 0.85 * k, 1.4 * k, -2.2 * k], [sx * 0.85 * k, 1.35 * k + (sx > 0 ? 0 : -0.2 * k), 2.2 * k], 0.06 * k, wood);
  for (const sz of [-1, 1]) A(GEO.sph2, 0, 0.05, sz * 2.7 * k, 2.6 * k, 0.5 * k, 1.2 * k, '#5a4a38');
  return 0;
};
XPROP.xp_wagon = (A, s, r) => {
  const k = xk(s) * 1.05, wood = r.pick(['#6a4a30', '#5a4028', '#7a5636']), dk = '#3e2c1e', canvas = r.pick(['#d8ccb0', '#c8bca0', '#b8a888']), L = 3.4 * k, W = 1.6 * k, y0 = 1.05 * k;
  const broken = r.chance(0.35);
  A(GEO.box, 0, y0, 0, W, 0.14 * k, L, wood, 0, 0, broken ? 0.12 : 0, 'p');
  for (const sx of [-1, 1]) A(GEO.box, sx * W / 2, y0 + 0.28 * k, 0, 0.08 * k, 0.5 * k, L, shade(wood, 0.9), 0, 0, broken ? 0.12 : 0, 'p');
  A(GEO.box, 0, y0 + 0.28 * k, L / 2, W, 0.5 * k, 0.08 * k, shade(wood, 0.9), 0, 0, 0, 'p');
  for (const sz of [-1, 1]) A(GEO.cyl8, 0, y0 - 0.38 * k, sz * 1.1 * k, 0.12 * k, W + 0.5 * k, 0.12 * k, dk, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (broken && sx > 0 && sz > 0) { A(xgWheel(), sx * (W / 2 + 0.8 * k), 0.08 * k, sz * 1.5 * k, 1.3 * k, 1.3 * k, 1.3 * k, dk, Math.PI / 2, 0.3, 0); continue; }
    A(xgWheel(), sx * (W / 2 + 0.16 * k), y0 - 0.38 * k + (broken && sx > 0 ? -0.15 : 0), sz * 1.1 * k, 1.3 * k, 1.3 * k, 1.3 * k, dk, 0, Math.PI / 2, 0);
  }
  if (!broken || r.chance(0.5)) {
    for (let i = 0; i < 4; i++) A(GEO.box, 0, y0 + 0.55 * k, (i - 1.5) * 0.95 * k, W * 1.02, 0.06 * k, 0.06 * k, dk);
    A(xgHalfTube(), 0, y0 + 0.5 * k, 0, W * 1.04, 1.5 * k, L * 0.92, canvas);
    if (broken) A(GEO.box, 0.3 * k, y0 + 1.1 * k, -0.6 * k, 0.6 * k, 0.04, 0.8 * k, '#141210', 0.3, 0, 0.2); // a torn hole
  }
  A(GEO.box, 0, y0 - 0.2 * k, -L / 2 - 1.0 * k, 0.12 * k, 0.1 * k, 2.2 * k, dk, -0.25, 0, 0); // tongue resting on the ground
  A(GEO.box, 0, 0.5 * k, -L / 2 - 2.0 * k, 1.2 * k, 0.1 * k, 0.1 * k, dk, -0.25, 0, 0);
  A(xgBarrel(), 0.4 * k, y0 + 0.45 * k, L / 2 - 0.5 * k, 0.6 * k, 0.8 * k, 0.6 * k, '#7a5636'); A(xgHoops(), 0.4 * k, y0 + 0.45 * k, L / 2 - 0.5 * k, 0.6 * k, 0.8 * k, 0.6 * k, '#3a3a3e');
  A(GEO.fsph2, -0.4 * k, y0 + 0.3 * k, L / 2 - 0.4 * k, 0.6 * k, 0.45 * k, 0.5 * k, '#b8a070');
  return 1.7 * k;
};
XPROP.xp_cart = (A, s, r) => {
  const k = xk(s), wood = r.pick(['#7a5636', '#6a4a30']), dk = '#3e2c1e', tip = r.range(0.2, 0.35);
  A(GEO.box, 0, 0.75 * k, 0, 1.3 * k, 0.1 * k, 1.8 * k, wood, tip, 0, 0, 'p');
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.65 * k, 0.95 * k, 0, 0.07 * k, 0.4 * k, 1.8 * k, shade(wood, 0.9), tip, 0, 0, 'p');
  A(GEO.box, 0, 0.95 * k + Math.sin(tip) * 0.9 * k, 0.9 * k * Math.cos(tip), 1.3 * k, 0.4 * k, 0.07 * k, shade(wood, 0.9), tip, 0, 0, 'p');
  for (const sx of [-1, 1]) A(xgWheel(), sx * 0.8 * k, 0.55 * k, 0.1 * k, 1.1 * k, 1.1 * k, 1.1 * k, dk, 0, Math.PI / 2, 0);
  A(GEO.cyl8, 0, 0.55 * k, 0.1 * k, 0.1 * k, 1.8 * k, 0.1 * k, dk, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.5 * k, 0.32 * k, -1.4 * k, 0.08 * k, 0.08 * k, 1.9 * k, dk, tip, 0, 0);
  for (let i = 0; i < 4; i++) A(GEO.fsph2, r.range(-0.6, 0.6) * k, 0.25 * k, r.range(1.0, 1.9) * k, 0.6 * k, 0.45 * k, 0.75 * k, r.pick(['#b8a070', '#a89060', '#c8b080']), r.range(-0.3, 0.3), r.range(0, 3), 0);
  for (let i = 0; i < 5; i++) A(GEO.sph, r.range(-0.8, 0.8) * k, 0.08 * k, r.range(1.6, 2.6) * k, 0.16 * k, 0.16 * k, 0.16 * k, r.pick(['#c8a040', '#a83a2a', '#6a8a3a']));
  return 1.1 * k;
};
XPROP.xp_fence = (A, s, r) => {
  const k = xk(s), wood = r.pick(['#6a5038', '#5a4630', '#7a6044']), n = r.int(3, 4), sp = 2 * k;
  for (let i = 0; i <= n; i++) { const x = (i - n / 2) * sp, lean = i === n ? r.range(-0.3, 0.3) : r.range(-0.06, 0.06); A(GEO.box, x, 0.6 * k, 0, 0.16 * k, 1.3 * k, 0.16 * k, shade(wood, 0.9), lean, 0, lean * 0.5, 'p'); A(GEO.cone4, x, 1.32 * k, 0, 0.2 * k, 0.18 * k, 0.2 * k, shade(wood, 0.9), 0, Math.PI / 4, 0); }
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * sp;
    for (const y of [0.45, 0.95]) {
      if (i === n - 1 && y > 0.5 && r.chance(0.6)) { A(GEO.box, x - 0.3 * k, 0.6 * k, -0.05, sp * 0.9, 0.12 * k, 0.06 * k, wood, 0, 0, -0.45, 'p'); continue; } // a sagging broken rail
      A(GEO.box, x, y * k, -0.1 * k, sp * 1.02, 0.12 * k, 0.06 * k, wood, 0, 0, r.range(-0.03, 0.03), 'p');
    }
  }
  return 0.3 * k;
};
XPROP.xp_drywall = (A, s, r) => {
  const k = xk(s), stone = rockTintless(r), n = 7;
  for (let c = 0; c < 2; c++) for (let i = 0; i < n - c; i++) A(GEO.dod, (i - (n - 1 - c) / 2) * 0.8 * k + r.range(-0.1, 0.1), 0.25 * k + c * 0.42 * k, r.range(-0.08, 0.08), r.range(0.75, 0.95) * k, r.range(0.45, 0.55) * k, r.range(0.6, 0.75) * k, stone, r.range(-0.2, 0.2), r.range(0, 3), r.range(-0.2, 0.2));
  for (let i = 0; i < 4; i++) A(GEO.box, (i - 1.5) * 1.2 * k, 0.95 * k, 0, 1.0 * k, 0.16 * k, 0.5 * k, stone, 0, r.range(-0.2, 0.2), r.range(-0.12, 0.12));
  A(GEO.cyl8, 0, 0.04, 0, n * 0.9 * k, 0.08, 1.2 * k, C(_leafA));
  return 0.9 * k;
};
XPROP.xp_stall = (A, s, r) => {
  const k = xk(s), wood = '#6a4a30', dk = '#4a3424', c1 = r.pick(['#a83030', '#3a5aa8', '#3a7a4a', '#a8742a']), c2 = '#e8dcc0';
  A(GEO.box, 0, 0.5 * k, 0, 2.8 * k, 1.0 * k, 1.0 * k, wood, 0, 0, 0, 'p');
  A(GEO.box, 0, 1.03 * k, -0.05 * k, 3.0 * k, 0.07 * k, 1.2 * k, shade(wood, 1.1), 0, 0, 0, 'p');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(GEO.box, sx * 1.4 * k, (sz > 0 ? 1.35 : 1.15) * k, sz * 0.5 * k, 0.12 * k, (sz > 0 ? 2.7 : 2.3) * k, 0.12 * k, dk);
  for (let i = 0; i < 6; i++) A(GEO.box, (i - 2.5) * 0.52 * k, 2.42 * k, 0.05 * k, 0.52 * k, 0.04 * k, 1.9 * k, i % 2 ? c1 : c2, -0.32, 0, 0);
  for (let i = 0; i < 6; i++) A(GEO.box, (i - 2.5) * 0.52 * k, 2.02 * k, -0.86 * k, 0.52 * k, 0.32 * k, 0.03 * k, i % 2 ? c1 : c2); // a scalloped valance
  // wares: baskets of fruit and bolts of cloth, a pair of crates behind
  for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.85 * k, f = r.pick(['#c83a2a', '#e8b030', '#7a9a3a', '#8a4ab8']); A(GEO.cyl8, x, 1.14 * k, -0.15 * k, 0.6 * k, 0.16 * k, 0.6 * k, '#a8844a'); for (let j = 0; j < 4; j++) A(GEO.sph, x + r.range(-0.15, 0.15) * k, 1.26 * k, -0.15 * k + r.range(-0.15, 0.15) * k, 0.16 * k, 0.16 * k, 0.16 * k, f); }
  A(GEO.cyl8, 1.0 * k, 1.16 * k, 0.35 * k, 0.2 * k, 0.8 * k, 0.2 * k, r.pick(['#5a3a8a', '#2a6a6a', '#a83a3a']), 0, 0.3, Math.PI / 2);
  A(GEO.box, 0.6 * k, 0.4 * k, 1.1 * k, 0.8 * k, 0.8 * k, 0.8 * k, '#7a5a38', 0, 0.3, 0, 'p'); A(GEO.box, -0.5 * k, 0.3 * k, 1.0 * k, 0.6 * k, 0.6 * k, 0.6 * k, '#6a4a30', 0, -0.2, 0, 'p');
  return 1.3 * k;
};
XPROP.xp_banner = (A, s, r) => {
  const k = xk(s), col = r.pick(['#8a1e22', '#1e3a7a', '#2a5a2a', '#5a2a6a', '#7a5a1a']), emb = r.pick(['#e8c860', '#e8e0d0', '#1a1a1a']), torn = r.chance(0.4);
  A(GEO.cyl8, 0, 2.0 * k, 0, 0.12 * k, 4.0 * k, 0.12 * k, '#4a3424');
  A(GEO.cyl8, 0, 3.75 * k, 0, 0.06 * k, 1.2 * k, 0.06 * k, '#4a3424', 0, 0, Math.PI / 2);
  A(GEO.cone, 0, 4.15 * k, 0, 0.16 * k, 0.32 * k, 0.16 * k, '#c9a24a');
  A(xgBanner(), 0, 3.72 * k, 0.03, 1.6 * k, (torn ? 1.6 : 2.2) * k, 0.03, col, 0.04, 0, torn ? 0.08 : 0);
  A(GEO.cyl8, 0, 3.15 * k, -0.01, 0.42 * k, 0.04, 0.42 * k, emb, Math.PI / 2, 0, 0);
  A(GEO.cone4, 0, 3.15 * k, -0.02, 0.26 * k, 0.4 * k, 0.04, col, 0, 0, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; A(GEO.dod, Math.cos(a) * 0.35 * k, 0.15 * k, Math.sin(a) * 0.35 * k, 0.4 * k, 0.3 * k, 0.4 * k, '#6a6a64', 0, a, 0); }
  return 0.3 * k;
};
XPROP.xp_signpost = (A, s, r) => {
  const k = xk(s), wood = '#6a5038';
  A(GEO.box, 0, 1.3 * k, 0, 0.16 * k, 2.6 * k, 0.16 * k, shade(wood, 0.85), r.range(-0.05, 0.05), 0, r.range(-0.05, 0.05), 'p');
  const n = r.int(2, 3);
  for (let i = 0; i < n; i++) { const yaw = r.range(-1.4, 1.4) + (i % 2 ? Math.PI : 0); A(xgArrow(), Math.cos(yaw) * 0.45 * k, 2.25 * k - i * 0.4 * k, -Math.sin(yaw) * 0.45 * k, 1.2 * k, 1.3 * k, 0.06 * k, i % 2 ? wood : shade(wood, 1.15), 0, yaw, r.range(-0.08, 0.08), 'p'); }
  A(GEO.box, 0, 2.7 * k, 0, 0.3 * k, 0.12 * k, 0.3 * k, shade(wood, 0.8));
  A(GEO.cyl8, 0.2 * k, 1.5 * k, 0, 0.03 * k, 0.4 * k, 0.03 * k, '#3a3a3e'); A(GEO.cyl8, 0.2 * k, 1.2 * k, 0, 0.18 * k, 0.24 * k, 0.18 * k, '#2a2a2e'); A(GEO.sph, 0.2 * k, 1.2 * k, 0, 0.12 * k, 0.16 * k, 0.12 * k, '#ffd070');
  return 0.25 * k;
};
// crates and barrels: drawn by the helper so carts and camps can share them
function xCrate(A, x, y, z, w, yaw, wood, frame) { A(GEO.box, x, y + w / 2, z, w * 0.94, w * 0.94, w * 0.94, wood, 0, yaw, 0, 'p'); A(xBake('crateF', (B) => { for (const [ax, ay] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { B(GEO.box, ax * 0.47, 0, ay * 0.47, 0.1, 1, 0.1); B(GEO.box, 0, ax * 0.47, ay * 0.47, 1, 0.1, 0.1); B(GEO.box, ax * 0.47, ay * 0.47, 0, 0.1, 0.1, 1); } for (const sz of [-1, 1]) B(GEO.box, 0, 0, sz * 0.48, 1.25, 0.1, 0.05, 0, 0, Math.PI / 4); for (const sx of [-1, 1]) B(GEO.box, sx * 0.48, 0, 0, 0.05, 0.1, 1.25, Math.PI / 4, 0, 0); }), x, y + w / 2, z, w, w, w, frame, 0, yaw, 0); }
function xBarrel(A, x, y, z, h, wood, lying, yaw) { const rx = lying ? Math.PI / 2 : 0, yy = lying ? y + h * 0.34 : y + h / 2; A(xgBarrel(), x, yy, z, h * 0.68, h, h * 0.68, wood, rx, yaw || 0, 0); A(xgHoops(), x, yy, z, h * 0.68, h, h * 0.68, '#3a3a3e', rx, yaw || 0, 0); if (!lying) A(GEO.cyl8, x, y + h, z, h * 0.56, 0.03, h * 0.56, shade(wood, 0.8)); }
XPROP.xp_crates = (A, s, r) => {
  const k = xk(s), wood = r.pick(['#8a6a44', '#7a5a38', '#9a7a50']), frame = shade(wood, 0.7), n = r.int(3, 5);
  xCrate(A, 0, 0, 0, 1.0 * k, r.range(-0.2, 0.2), wood, frame);
  xCrate(A, 1.05 * k, 0, 0.1 * k, 0.9 * k, r.range(-0.3, 0.3), wood, frame);
  xCrate(A, 0.4 * k, 1.0 * k, 0.05 * k, 0.8 * k, r.range(-0.4, 0.4), shade(wood, 1.08), frame);
  if (n > 3) xCrate(A, -0.9 * k, 0, 0.5 * k, 0.75 * k, r.range(0, 1), wood, frame);
  if (n > 4) { A(GEO.box, -0.9 * k, 0.05 * k, -0.9 * k, 0.8 * k, 0.08 * k, 0.8 * k, wood, 0.1, 0.5, 0.05, 'p'); for (let i = 0; i < 4; i++) A(GEO.fsph, -0.9 * k + r.range(-0.3, 0.3), 0.12 * k, -0.9 * k + r.range(-0.3, 0.3), 0.14 * k, 0.1 * k, 0.14 * k, '#c8b8a0'); }
  return 1.0 * k;
};
XPROP.xp_barrels = (A, s, r) => {
  const k = xk(s), wood = r.pick(['#7a5636', '#6a4a30', '#8a6440']);
  xBarrel(A, 0, 0, 0, 1.1 * k, wood); xBarrel(A, 0.75 * k, 0, 0.2 * k, 1.0 * k, shade(wood, 1.06)); xBarrel(A, 0.3 * k, 0, -0.7 * k, 1.05 * k, wood);
  if (r.chance(0.6)) xBarrel(A, -0.9 * k, 0, 0.6 * k, 1.0 * k, wood, true, r.range(0, 3));
  if (r.chance(0.5)) A(GEO.cyl8, -0.5 * k, 0.02, -0.5 * k, 1.2 * k, 0.03, 0.9 * k, r.pick(['#4a1a1e', '#3a2a18']));
  return 0.95 * k;
};
XPROP.xp_hay = (A, s, r) => {
  const k = xk(s), hay = r.pick(['#d8b860', '#c8a850', '#e0c070']);
  for (let i = 0; i < 2; i++) { const x = i * 1.9 * k - 0.9 * k; A(GEO.cyl8, x, 0.75 * k, r.range(-0.3, 0.3), 1.5 * k, 1.4 * k, 1.5 * k, shade(hay, 1 - i * 0.06), 0, r.range(-0.4, 0.4), Math.PI / 2); A(GEO.cyl8, x, 0.75 * k, 0, 1.52 * k, 0.06 * k, 1.52 * k, '#8a7038', 0, 0, Math.PI / 2); }
  A(GEO.box, 0.2 * k, 0.3 * k, 1.5 * k, 1.2 * k, 0.6 * k, 0.7 * k, shade(hay, 0.92), 0, r.range(0, 1), 0);
  for (let i = 0; i < 6; i++) A(GEO.cone3, r.range(-1.5, 1.5) * k, 0.1, r.range(-1, 2) * k, 0.1 * k, 0.4 * k, 0.1 * k, hay, r.range(-1, 1), r.range(0, 3), r.range(-1, 1));
  if (r.chance(0.5)) { A(GEO.cyl8, -1.8 * k, 0.9 * k, 0.9 * k, 0.05 * k, 1.9 * k, 0.05 * k, '#6a4a30', 0, 0, 0.35); for (let j = 0; j < 3; j++) A(GEO.cyl8, -1.5 * k + j * 0.06 * k, 1.83 * k, 0.9 * k, 0.025 * k, 0.32 * k, 0.025 * k, '#5a5a60', 0, 0, 0.35); } // a pitchfork
  return 1.0 * k;
};
XPROP.xp_woodpile = (A, s, r) => {
  const k = xk(s), bark = '#5a4030', cut = '#c8a878';
  let n = 0; for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) { const x = (i - (3 - row) / 2) * 0.4 * k, y = 0.2 * k + row * 0.35 * k, len = r.range(1.6, 1.9) * k; A(GEO.cyl8, x, y, 0, 0.38 * k, len, 0.38 * k, bark, Math.PI / 2, 0, 0, 'b'); A(GEO.cyl8, x, y, -len / 2 - 0.005, 0.32 * k, 0.02, 0.32 * k, cut, Math.PI / 2, 0, 0); n++; }
  A(GEO.cyl8, 1.5 * k, 0.35 * k, 0.4 * k, 0.8 * k, 0.7 * k, 0.8 * k, bark, 0, 0, 0, 'b'); A(GEO.cyl8, 1.5 * k, 0.71 * k, 0.4 * k, 0.74 * k, 0.02, 0.74 * k, cut);
  A(GEO.cyl8, 1.55 * k, 0.95 * k, 0.4 * k, 0.06 * k, 0.75 * k, 0.06 * k, '#6a4a30', 0, 0, 0.5); A(GEO.box, 1.42 * k, 0.75 * k, 0.4 * k, 0.24 * k, 0.16 * k, 0.03 * k, '#8a929c', 0, 0, 0.5);
  for (let i = 0; i < 4; i++) A(GEO.box, 1.2 * k + r.range(-0.6, 0.6) * k, 0.06 * k, 0.4 * k + r.range(-0.6, 0.6) * k, 0.12 * k, 0.1 * k, 0.5 * k, cut, 0, r.range(0, 3), 0);
  return 1.0 * k;
};
XPROP.xp_scarecrow = (A, s, r) => {
  const k = xk(s), cloth = r.pick(['#5a4a3a', '#4a5a6a', '#6a3a2a']), straw = '#d8b860';
  A(GEO.cyl8, 0, 1.2 * k, 0, 0.12 * k, 2.4 * k, 0.12 * k, '#5a4030');
  A(GEO.cyl8, 0, 1.85 * k, 0, 0.09 * k, 1.9 * k, 0.09 * k, '#5a4030', 0, 0, Math.PI / 2 + r.range(-0.1, 0.1));
  A(GEO.chest, 0, 1.6 * k, 0, 0.62 * k, 0.8 * k, 0.32 * k, cloth, 0, 0, r.range(-0.1, 0.1));
  for (const sx of [-1, 1]) { A(GEO.limb, sx * 0.6 * k, 1.85 * k, 0, 0.18 * k, 0.6 * k, 0.18 * k, cloth, 0, 0, sx * Math.PI / 2); A(GEO.cone3, sx * 0.95 * k, 1.85 * k, 0, 0.14 * k, 0.3 * k, 0.14 * k, straw, 0, 0, sx * Math.PI / 2); }
  A(GEO.fsph, 0, 2.35 * k, 0, 0.42 * k, 0.46 * k, 0.4 * k, '#c8b088');
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.09 * k, 2.4 * k, -0.2 * k, 0.08 * k, 0.03 * k, 0.02, '#1a1410', 0, 0, sx * 0.6);
  A(GEO.box, 0, 2.25 * k, -0.2 * k, 0.18 * k, 0.025 * k, 0.02, '#1a1410');
  A(GEO.cyl8, 0, 2.55 * k, 0, 0.8 * k, 0.04 * k, 0.8 * k, '#4a3a28', r.range(-0.15, 0.15), 0, r.range(-0.15, 0.15)); A(GEO.cone, 0, 2.75 * k, 0, 0.42 * k, 0.4 * k, 0.42 * k, '#4a3a28', 0, 0, r.range(-0.2, 0.2));
  for (let i = 0; i < 4; i++) A(GEO.cone3, r.range(-0.2, 0.2) * k, 1.15 * k, r.range(-0.1, 0.1), 0.12 * k, 0.35 * k, 0.12 * k, straw, Math.PI, 0, r.range(-0.3, 0.3));
  if (r.chance(0.5)) { A(GEO.fsph, 0.7 * k, 2.0 * k, 0, 0.16 * k, 0.16 * k, 0.26 * k, '#121216'); A(GEO.cone4, 0.7 * k, 2.03 * k, -0.16 * k, 0.05 * k, 0.12 * k, 0.05 * k, '#3a3020', -Math.PI / 2, 0, 0); } // a crow
  return 0.25 * k;
};
// ===== camps =====
XPROP.xp_campsite = (A, s, r, S) => {
  const k = xk(s), stone = rockTintless(r), lit = r.chance(0.6);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; A(GEO.dod, Math.cos(a) * 0.7 * k, 0.1 * k, Math.sin(a) * 0.7 * k, 0.34 * k, 0.26 * k, 0.3 * k, stone, 0, a, 0); }
  A(GEO.cyl8, 0, 0.03, 0, 1.2 * k, 0.05, 1.2 * k, '#2a2420');
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.3; S(GEO.cyl8, [Math.cos(a) * 0.5 * k, 0.06 * k, Math.sin(a) * 0.5 * k], [Math.cos(a) * 0.06 * k, 0.4 * k, Math.sin(a) * 0.06 * k], 0.05 * k, '#3a2a20'); }
  if (lit) { A(GEO.cone, 0, 0.35 * k, 0, 0.36 * k, 0.6 * k, 0.36 * k, '#ff8a2a'); A(GEO.cone, 0.05 * k, 0.32 * k, 0.05 * k, 0.2 * k, 0.4 * k, 0.2 * k, '#ffd060'); }
  else A(GEO.sph, 0, 0.08 * k, 0, 0.5 * k, 0.12 * k, 0.5 * k, '#4a2a1a');
  // a tripod and a pot
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; S(GEO.cyl8, [Math.cos(a) * 0.6 * k, 0, Math.sin(a) * 0.6 * k], [0, 1.45 * k, 0], 0.03 * k, '#4a3424'); }
  A(GEO.cyl8, 0, 1.0 * k, 0, 0.02, 0.5 * k, 0.02, '#2a2a2e'); A(GEO.fsph2, 0, 0.72 * k, 0, 0.42 * k, 0.34 * k, 0.42 * k, '#2a2a2e'); A(GEO.cyl8, 0, 0.86 * k, 0, 0.36 * k, 0.03, 0.36 * k, '#8a6a3a');
  // log seats and a bedroll
  A(GEO.cyl8, 1.7 * k, 0.22 * k, 0, 0.44 * k, 1.5 * k, 0.44 * k, '#5a4030', Math.PI / 2, 0.3, 0, 'b');
  A(GEO.cyl8, -0.6 * k, 0.22 * k, 1.7 * k, 0.44 * k, 1.4 * k, 0.44 * k, '#5a4030', 0, 0.2, Math.PI / 2, 'b');
  A(GEO.box, -1.6 * k, 0.08 * k, -0.8 * k, 0.8 * k, 0.1 * k, 1.8 * k, r.pick(['#6a3a2a', '#3a4a6a', '#5a5a3a']), 0, 0.5, 0);
  A(GEO.cyl8, -1.38 * k, 0.16 * k, -1.35 * k, 0.3 * k, 0.8 * k, 0.3 * k, '#a89878', 0, 0.5, Math.PI / 2);
  return 0.8 * k;
};
XPROP.xp_tent = (A, s, r) => {
  const k = xk(s), canvas = r.pick(['#c8b890', '#a89878', '#8a7a5a', '#6a5a4a']), L = 2.6 * k, H = 1.7 * k, W = 2.2 * k;
  const pa = Math.atan2(W / 2, H), sl = Math.hypot(W / 2, H);
  for (const sx of [-1, 1]) A(GEO.box, sx * W / 4, H / 2, 0, 0.04 * k, sl * 1.04, L, shade(canvas, sx > 0 ? 1 : 0.88), 0, 0, sx * pa);
  A(xgGable(), 0, 0, L / 2 - 0.02, W, H * 2, 0.04 * k, shade(canvas, 0.95)); // back wall
  A(xgGable(), 0, 0, L / 2 - 0.25 * k, W * 0.9, H * 1.8, 0.02, '#2a2018'); // the dark inside
  A(GEO.box, -W * 0.3, H * 0.3, -L / 2 - 0.3 * k, 0.03 * k, H * 0.6, 0.7 * k, shade(canvas, 0.9), 0, 0.6, 0.15); // a flap tied back
  A(GEO.cyl8, 0, H + 0.02, 0, 0.07 * k, L + 0.3 * k, 0.07 * k, '#4a3424', Math.PI / 2, 0, 0);
  for (const sz of [-1, 1]) A(GEO.cyl8, 0, H / 2, sz * (L / 2 + 0.12 * k), 0.07 * k, H + 0.1 * k, 0.07 * k, '#4a3424');
  for (const sz of [-1, 1]) { A(GEO.cyl8, 0, H * 0.6, sz * (L / 2 + 0.7 * k), 0.015, 1.4 * k, 0.015, '#b8a478', sz * -0.95, 0, 0); A(GEO.cone4, 0, 0.05 * k, sz * (L / 2 + 1.15 * k), 0.06 * k, 0.2 * k, 0.06 * k, '#4a3424', Math.PI, 0, 0); }
  A(GEO.box, 0, 0.04, 0, W * 0.8, 0.06 * k, L * 0.9, '#5a4a38');
  return 1.4 * k;
};
XPROP.xp_leanto = (A, s, r, S) => {
  const k = xk(s), wood = '#5a4030';
  for (const sx of [-1, 1]) { A(GEO.cyl8, sx * 1.2 * k, 0.9 * k, -0.6 * k, 0.14 * k, 1.8 * k, 0.14 * k, wood, 0, 0, 0, 'b'); S(GEO.cyl8, [sx * 1.2 * k, 1.6 * k, -0.6 * k], [sx * 1.4 * k, 2.0 * k, -0.6 * k], 0.05 * k, wood); }
  A(GEO.cyl8, 0, 1.78 * k, -0.6 * k, 0.12 * k, 3.0 * k, 0.12 * k, wood, 0, 0, Math.PI / 2);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.38 * k; S(GEO.cyl8, [x, 1.85 * k, -0.7 * k], [x + r.range(-0.08, 0.08), 0.05, 1.2 * k], 0.07 * k, i % 2 ? wood : shade(wood, 1.1), 'b'); }
  for (let i = 0; i < 5; i++) A(GEO.box, r.range(-1.1, 1.1) * k, r.range(0.4, 1.4) * k, 0.4 * k + r.range(-0.2, 0.2), r.range(0.6, 1.0) * k, 0.12 * k, 0.6 * k, C(_leafB), -0.98, r.range(-0.3, 0.3), 0);
  A(GEO.box, 0, 0.06 * k, 0.1 * k, 1.8 * k, 0.1 * k, 1.0 * k, '#6a5038');
  A(GEO.box, -0.6 * k, 0.12 * k, 0.1 * k, 0.9 * k, 0.04 * k, 0.8 * k, r.pick(['#8a6a4a', '#5a4a3a']), 0, 0.3, 0);
  A(GEO.box, 0.9 * k, 1.2 * k, -0.62 * k, 0.5 * k, 0.7 * k, 0.04 * k, '#8a6a4a', 0, 0, 0.1); // a drying pelt
  return 1.0 * k;
};
// ===== death =====
XPROP.xp_graves = (A, s, r) => {
  const k = xk(s), stone = r.pick(['#7a7c78', '#8a8880', '#6a6c68']), dirt = '#4a3a2a';
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.3 * k, z = r.range(-0.2, 0.2) * k, t = r.range(-0.25, 0.25);
    if (i === 1 && r.chance(0.5)) { A(GEO.box, x, 0.75 * k, z, 0.16 * k, 1.5 * k, 0.16 * k, stone, t * 0.5, 0, t * 0.4); A(GEO.box, x, 1.1 * k, z, 0.8 * k, 0.16 * k, 0.16 * k, stone, t * 0.5, 0, t * 0.4); }
    else A(xgSlab(), x, -0.05, z, 0.75 * k, 0.75 * k, 0.16 * k, shade(stone, r.range(0.9, 1.1)), t * 0.5, r.range(-0.2, 0.2), t * 0.3);
    A(GEO.sph2, x, 0.0, z + 0.9 * k, 0.9 * k, 0.35 * k, 1.7 * k, i === 2 && r.chance(0.5) ? '#2a2018' : dirt);
    if (r.chance(0.4)) A(GEO.sph, x + 0.2 * k, 0.18 * k, z + 0.5 * k, 0.12 * k, 0.12 * k, 0.12 * k, r.pick(['#a83a4a', '#e8e0c0', '#8a6ac8']));
  }
  if (r.chance(0.5)) A(GEO.cyl8, -2.2 * k, 0.4 * k, 1.2 * k, 0.06 * k, 1.0 * k, 0.06 * k, '#4a3a2a', 0, 0, 0.5); // a spade left behind
  return 0.6 * k;
};
XPROP.xp_tomb = (A, s, r) => {
  const k = xk(s) * 1.15, stone = r.pick(['#8a867c', '#76726a', '#9a9488']), W = 2.6 * k, D = 3.2 * k, H = 2.4 * k;
  A(GEO.box, 0, 0.2 * k, 0, W + 0.6 * k, 0.4 * k, D + 0.6 * k, shade(stone, 0.85), 0, 0, 0, 'w');
  A(GEO.box, 0, 0.4 * k + H / 2, 0.2 * k, W, H, D - 0.4 * k, stone, 0, 0, 0, 'w');
  A(GEO.box, 0, 0.4 * k + 0.85 * k, -D / 2 + 0.18 * k, 1.0 * k, 1.7 * k, 0.1 * k, '#1a1612'); // a black doorway
  A(GEO.box, 0, 0.4 * k + 0.85 * k, -D / 2 + 0.1 * k, 1.0 * k, 1.7 * k, 0.1 * k, '#3a4a4a', 0, r.range(0.4, 0.9), 0); // the bronze door swung half open
  for (const sx of [-1, 1]) { A(GEO.cyl8, sx * 0.95 * k, 0.4 * k + H / 2, -D / 2 - 0.1 * k, 0.36 * k, H, 0.36 * k, shade(stone, 1.08)); A(GEO.box, sx * 0.95 * k, 0.5 * k, -D / 2 - 0.1 * k, 0.5 * k, 0.2 * k, 0.5 * k, stone); }
  A(GEO.box, 0, 0.4 * k + H + 0.1 * k, 0, W + 0.4 * k, 0.2 * k, D + 0.2 * k, shade(stone, 1.1), 0, 0, 0, 'w');
  A(xgGable(), 0, 0.4 * k + H + 0.2 * k, -D / 2 - 0.05, W + 0.4 * k, 1.6 * k, 0.2 * k, shade(stone, 1.05));
  for (const sx of [-1, 1]) A(GEO.box, sx * (W + 0.4 * k) / 4, 0.4 * k + H + 0.6 * k, 0.1 * k, 0.12 * k, Math.hypot((W + 0.4 * k) / 2, 0.8 * k) * 1.02, D + 0.3 * k, shade(stone, 0.92), 0, 0, -sx * Math.atan2((W + 0.4 * k) / 2, 0.8 * k), 'f');
  A(GEO.box, 0, 0.4 * k + H + 1.0 * k, 0.1 * k, 0.12 * k, 0.6 * k, 0.12 * k, shade(stone, 1.1)); A(GEO.box, 0, 0.4 * k + H + 1.12 * k, 0.1 * k, 0.4 * k, 0.12 * k, 0.12 * k, shade(stone, 1.1));
  A(GEO.box, W / 2 + 0.02, 0.4 * k + H * 0.5, 0.4 * k, 0.05, H * 0.8, 1.2 * k, C(_leafA));
  return 2.0 * k;
};
XPROP.xp_skeleton = (A, s, r, S) => {
  const k = xk(s), b = '#e2d8c0', db = '#c8bca0', rust = '#7a5a44', y = 0.1 * k;
  A(GEO.fhead, 0, y + 0.12 * k, -0.95 * k, 0.24 * k, 0.24 * k, 0.28 * k, b, 0.6, 0.4, 0.2);
  for (const sx of [-1, 1]) A(GEO.sph, sx * 0.06 * k, y + 0.16 * k, -1.08 * k, 0.07 * k, 0.07 * k, 0.04 * k, '#1a1410');
  S(GEO.cyl8, [0, y, -0.8 * k], [0, y, 0.1 * k], 0.035 * k, db); // spine
  for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) { const z = -0.65 * k + i * 0.1 * k; S(GEO.cyl8, [0, y + 0.02, z], [sx * 0.16 * k, y + 0.12 * k, z + 0.03 * k], 0.018 * k, b); S(GEO.cyl8, [sx * 0.16 * k, y + 0.12 * k, z + 0.03 * k], [sx * 0.2 * k, y, z + 0.08 * k], 0.018 * k, b); }
  A(GEO.fsph, 0, y + 0.02, 0.15 * k, 0.32 * k, 0.12 * k, 0.18 * k, db); // pelvis
  for (const sx of [-1, 1]) { const bend = r.range(-0.3, 0.3); S(GEO.cyl8, [sx * 0.1 * k, y, 0.2 * k], [sx * (0.18 + bend * 0.2) * k, y, 0.62 * k], 0.03 * k, b); S(GEO.cyl8, [sx * (0.18 + bend * 0.2) * k, y, 0.62 * k], [sx * 0.2 * k, y, 1.05 * k], 0.025 * k, b); }
  for (const sx of [-1, 1]) { const a = r.range(-0.5, 0.8); S(GEO.cyl8, [sx * 0.2 * k, y, -0.7 * k], [sx * (0.25 + a * 0.3) * k, y, -0.35 * k], 0.025 * k, b); S(GEO.cyl8, [sx * (0.25 + a * 0.3) * k, y, -0.35 * k], [sx * (0.35 + a * 0.2) * k, y, 0.0], 0.02 * k, b); }
  A(GEO.fsph2, 0.6 * k, y + 0.14 * k, -1.1 * k, 0.34 * k, 0.26 * k, 0.36 * k, rust, 0.4, 0, 1.8); // a dented helm
  A(GEO.cyl8, -0.75 * k, 0.4 * k, -0.2 * k, 0.9 * k, 0.07 * k, 0.9 * k, r.pick(['#6a2a24', '#2a3a5a', '#4a4a30']), 1.25, 0.3, 0); // shield leaning
  A(GEO.fsph, -0.72 * k, 0.42 * k, -0.24 * k, 0.16 * k, 0.16 * k, 0.08 * k, rust, 1.25, 0.3, 0);
  const t = r.range(-0.25, 0.25); A(GEO.box, 0.5 * k, 0.45 * k, 0.6 * k, 0.07 * k, 0.9 * k, 0.02 * k, '#9aa0a8', t, 0, 0.15); A(GEO.box, 0.5 * k + Math.sin(-0.15) * 0.45 * k, 0.9 * k, 0.6 * k + Math.sin(t) * 0.45 * k, 0.32 * k, 0.05 * k, 0.05 * k, rust, t, 0, 0.15);
  return 0;
};
XPROP.xp_beastskull = (A, s, r, S) => {
  const sc = s * 1.3, b = r.pick(['#e2d8c0', '#d8ccb0', '#ccc0a4']), db = shade(b, 0.8), horn = '#4a3a30';
  A(GEO.sph2, 0, -0.1, 0, 4.4 * sc, 0.8 * sc, 3.6 * sc, '#6a5a44'); // half-buried in a mound
  A(GEO.fhead, 0, 0.9 * sc, 0.5 * sc, 1.9 * sc, 1.6 * sc, 2.0 * sc, b, -0.2, 0, 0.08);
  A(GEO.snout || GEO.cone4, 0, 0.6 * sc, -0.8 * sc, 1.1 * sc, 0.8 * sc, 2.0 * sc, b, -0.12, 0, 0.08);
  for (const sx of [-1, 1]) { A(GEO.sph, sx * 0.5 * sc, 1.05 * sc, -0.15 * sc, 0.5 * sc, 0.44 * sc, 0.3 * sc, '#1a1410'); A(GEO.sph, sx * 0.16 * sc, 0.68 * sc, -1.72 * sc, 0.14 * sc, 0.12 * sc, 0.1 * sc, '#1a1410'); }
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) A(GEO.cone, sx * (0.32 - i * 0.02) * sc, 0.2 * sc, (-1.55 + i * 0.22) * sc, 0.12 * sc, (0.42 - i * 0.04) * sc, 0.12 * sc, '#f0e8d4', Math.PI, 0, 0);
  for (const sx of [-1, 1]) { const pts = [[sx * 0.7, 1.4, 0.7], [sx * 1.3, 1.9, 0.9], [sx * 1.7, 2.6, 0.6], [sx * 1.6, 3.2, 0.0]]; for (let i = 0; i + 1 < pts.length; i++) S(GEO.limb, pts[i].map((v) => v * sc), pts[i + 1].map((v) => v * sc), (0.26 - i * 0.07) * sc, horn); A(GEO.cone, sx * 1.55 * sc, 3.45 * sc, -0.15 * sc, 0.16 * sc, 0.5 * sc, 0.16 * sc, horn, -0.3, 0, -sx * 0.15); }
  A(GEO.box, 0.9 * sc, 0.15 * sc, -0.4 * sc, 0.3 * sc, 0.2 * sc, 2.0 * sc, db, 0, 0.5, 0.2); // the lower jaw
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) S(GEO.cyl8, [sx * 0.6 * sc, 0, (1.8 + i * 0.7) * sc], [sx * 1.4 * sc, (1.0 - i * 0.2) * sc, (1.9 + i * 0.7) * sc], 0.12 * sc, b); // the first ribs
  return 1.7 * sc;
};
XPROP.xp_gibbet = (A, s, r) => {
  const k = xk(s), wood = '#3e2c1e', iron = '#3a3a3e';
  A(GEO.box, 0, 2.0 * k, 0, 0.22 * k, 4.0 * k, 0.22 * k, wood, 0, 0, 0, 'p');
  A(GEO.box, 0.7 * k, 3.85 * k, 0, 1.6 * k, 0.2 * k, 0.2 * k, wood, 0, 0, 0, 'p');
  A(GEO.box, 0.32 * k, 3.45 * k, 0, 0.12 * k, 0.9 * k, 0.12 * k, wood, 0, 0, -0.78);
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.3 * k, 0.2 * k, 0, 0.5 * k, 0.4 * k, 0.5 * k, wood, 0, sx * 0.3, 0);
  A(GEO.cyl8, 1.35 * k, 3.4 * k, 0, 0.04 * k, 0.8 * k, 0.04 * k, iron);
  const sway = r.range(-0.12, 0.12);
  A(xgCage(), 1.35 * k, 2.3 * k, 0, 0.9 * k, 1.5 * k, 0.9 * k, iron, sway, 0, sway);
  A(GEO.fhead, 1.35 * k, 2.6 * k, 0, 0.22 * k, 0.24 * k, 0.26 * k, '#d8ccb0', 0.4, 0, 0.3);
  A(GEO.box, 1.35 * k, 2.1 * k, 0, 0.3 * k, 0.5 * k, 0.16 * k, '#c8bca0', 0.1, 0, -0.1);
  A(GEO.cyl8, 1.3 * k, 1.75 * k, 0.05, 0.05 * k, 0.6 * k, 0.05 * k, '#d8ccb0', 0, 0, 0.25);
  return 0.4 * k;
};
XPROP.xp_skullpost = (A, s, r, S) => {
  const k = xk(s);
  A(GEO.cyl8, 0, 1.3 * k, 0, 0.12 * k, 2.6 * k, 0.12 * k, '#5a4030', r.range(-0.08, 0.08), 0, r.range(-0.08, 0.08));
  A(GEO.fhead, 0, 2.75 * k, 0, 0.42 * k, 0.4 * k, 0.5 * k, '#e8dcc4');
  A(GEO.snout || GEO.cone4, 0, 2.66 * k, -0.28 * k, 0.26 * k, 0.22 * k, 0.4 * k, '#e8dcc4');
  for (const sx of [-1, 1]) { A(GEO.sph, sx * 0.1 * k, 2.8 * k, -0.2 * k, 0.12 * k, 0.1 * k, 0.06 * k, '#1a1410'); S(GEO.limb, [sx * 0.18 * k, 2.92 * k, 0], [sx * 0.5 * k, 3.15 * k, 0.1 * k], 0.06 * k, '#3a2e24'); S(GEO.limb, [sx * 0.5 * k, 3.15 * k, 0.1 * k], [sx * 0.55 * k, 3.5 * k, -0.05 * k], 0.04 * k, '#3a2e24'); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; A(GEO.box, Math.cos(a) * 0.1 * k, 2.15 * k - (i % 2) * 0.1 * k, Math.sin(a) * 0.1 * k, 0.06 * k, 0.5 * k, 0.02, r.pick(['#a83030', '#e8d8a0', '#3a6a8a']), 0, a, 0.15); A(GEO.box, Math.cos(a) * 0.14 * k, 1.85 * k, Math.sin(a) * 0.14 * k, 0.1 * k, 0.3 * k, 0.02, '#1e1e24', 0, a, 0.3); }
  for (let i = 0; i < 5; i++) A(GEO.dod, r.range(-0.4, 0.4) * k, 0.12 * k, r.range(-0.4, 0.4) * k, 0.3 * k, 0.24 * k, 0.3 * k, '#7a6a5a', 0, r.range(0, 3), 0);
  return 0.3 * k;
};
// ===== the wild =====
XPROP.xp_stump = (A, s, r, S) => {
  const bark = jitC(r, '#5a4434'), h = r.range(0.5, 1.1) * s;
  A(xGeo('stump', () => loftGeo([{ y: -0.5, w: 0.62, d: 0.6 }, { y: -0.3, w: 0.48, d: 0.47 }, { y: 0.2, w: 0.42, d: 0.42 }, { y: 0.5, w: 0.41, d: 0.4 }], 11, 1)), 0, h / 2, 0, 1.3 * s, h, 1.3 * s, bark, 0, r.range(0, 3), 0, 'b');
  A(GEO.cyl8, 0, h + 0.005, 0, 1.06 * s, 0.03, 1.06 * s, '#c8a878');
  A(GEO.cyl8, 0, h + 0.012, 0, 0.6 * s, 0.03, 0.6 * s, '#a8885a');
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + r.range(-0.3, 0.3); S(GEO.limb, [Math.cos(a) * 0.45 * s, 0.25 * s, Math.sin(a) * 0.45 * s], [Math.cos(a) * 1.2 * s, -0.05, Math.sin(a) * 1.2 * s], 0.13 * s, bark, 'b'); }
  for (let i = 0; i < 3; i++) A(GEO.sph2, 0.62 * s, h * (0.3 + i * 0.18), 0.1 * s * i, 0.4 * s - i * 0.06, 0.08 * s, 0.32 * s, r.pick(['#c89a5a', '#d8b878', '#b8784a']));
  if (r.chance(0.5)) A(GEO.sph2, -0.3 * s, h * 0.95, 0.2 * s, 0.5 * s, 0.12 * s, 0.5 * s, C(_leafA));
  return 0.6 * s;
};
function jitC(r, h) { const c = hexRgb(h), k = r.range(0.9, 1.1); return [clamp(c[0] * k, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k, 0, 1)]; }
XPROP.xp_fallentree = (A, s, r, S) => {
  const bark = jitC(r, '#4e3c2e'), L = r.range(7, 10) * s, R = r.range(0.75, 1.0) * s;
  A(GEO.cyl8, 0, R / 2 + 0.05, 0, R, L, R, bark, Math.PI / 2 - 0.04, 0, 0, 'b');
  A(GEO.cyl8, 0, R / 2 + 0.05, -L / 2 - 0.02, R * 0.9, 0.04, R * 0.9, '#b89a6a', Math.PI / 2, 0, 0); // the old saw-cut or snap
  for (let i = 0; i < 4; i++) A(GEO.cone4, r.range(-0.2, 0.2) * R, R / 2 + r.range(-0.2, 0.2) * R, -L / 2 - 0.2 * s, 0.25 * s, r.range(0.4, 0.9) * s, 0.25 * s, bark, -Math.PI / 2 + r.range(-0.3, 0.3), 0, r.range(-0.3, 0.3));
  // the root plate, torn up with its earth
  A(GEO.cyl8, 0, R * 0.9, L / 2 + 0.1 * s, 3.2 * s, 0.5 * s, 3.0 * s, '#4a3a2a', Math.PI / 2, 0, 0);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; S(GEO.limb, [Math.cos(a) * 0.6 * s, R * 0.9 + Math.sin(a) * 0.6 * s, L / 2 + 0.2 * s], [Math.cos(a) * 1.8 * s, Math.max(0, R * 0.9 + Math.sin(a) * 1.8 * s), L / 2 + r.range(0.3, 0.9) * s], 0.12 * s, bark); }
  for (let i = 0; i < 3; i++) { const z = r.range(-0.35, 0.3) * L, a = r.range(-1.2, 1.2) + (i % 2 ? Math.PI : 0); S(GEO.cyl8, [Math.sin(a) * R * 0.4, R * 0.7, z], [Math.sin(a) * 1.4 * s, R * 0.7 + Math.cos(a) * 1.2 * s, z + r.range(-0.4, 0.4)], 0.1 * s, bark, 'b'); }
  for (let i = 0; i < 4; i++) A(GEO.box, r.range(-0.2, 0.2) * R, R + 0.04, r.range(-0.4, 0.4) * L, R * 0.7, 0.06, r.range(0.6, 1.4) * s, C(_leafA), 0, 0, r.range(-0.3, 0.3));
  if (r.chance(0.6)) for (let i = 0; i < 3; i++) A(GEO.sph2, R * 0.5, R * 0.55 + i * 0.12 * s, r.range(-0.2, 0.2) * L, 0.12 * s, 0.05 * s, 0.3 * s, '#d8b878');
  return 1.1 * s;
};
XPROP.xp_thorns = (A, s, r, S) => {
  const vine = r.pick(['#3a2a20', '#2a2a1a', '#4a3424']), leaf = C(_leafB), berry = r.pick(['#a8203a', '#3a2a6a', '#1a1a2a']);
  for (let i = 0; i < 6; i++) A(GEO.ico, r.range(-0.8, 0.8) * s, r.range(0.4, 0.9) * s, r.range(-0.8, 0.8) * s, r.range(1.0, 1.5) * s, r.range(0.7, 1.1) * s, r.range(1.0, 1.5) * s, jit(r, leaf, 0.15), 0, r.range(0, 3), 0);
  for (let i = 0; i < 9; i++) { // briars arching out of the leaves and back into the ground
    const a = r.range(0, TAU), L = r.range(0.9, 1.6) * s, h = r.range(1.0, 1.7) * s, p0 = [Math.cos(a) * 0.4 * s, 0.6 * s, Math.sin(a) * 0.4 * s], p1 = [Math.cos(a + 0.3) * L * 0.6, h, Math.sin(a + 0.3) * L * 0.6], p2 = [Math.cos(a + 0.5) * L * 1.1, h * 0.5, Math.sin(a + 0.5) * L * 1.1];
    S(GEO.limb, p0, p1, 0.035 * s, vine); S(GEO.limb, p1, p2, 0.028 * s, vine);
    for (const q of [p1, p2]) A(GEO.cone4, q[0], q[1] + 0.05, q[2], 0.04 * s, 0.16 * s, 0.04 * s, '#d8c8a0', r.range(-0.8, 0.8), 0, r.range(-0.8, 0.8));
    if (i % 2) A(GEO.sph, p1[0] * 0.9, p1[1] - 0.1 * s, p1[2] * 0.9, 0.09 * s, 0.09 * s, 0.09 * s, berry);
  }
  return 0.7 * s;
};
XPROP.xp_mushring = (A, s, r) => {
  const cap = r.pick(['#c8a878', '#e8e0d0', '#b04a3a', '#8a6ac8']), n = r.int(9, 13), R = r.range(1.6, 2.4) * s;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r.range(-0.15, 0.15), x = Math.cos(a) * R, z = Math.sin(a) * R, h = r.range(0.14, 0.32) * s;
    A(GEO.cyl8, x, h / 2, z, 0.06 * s, h, 0.06 * s, '#e8e0cc');
    A(xgCap(), x, h - 0.02, z, r.range(0.22, 0.34) * s, 0.24 * s, r.range(0.22, 0.34) * s, cap);
  }
  A(GEO.cyl8, 0, 0.03, 0, R * 2.3, 0.04, R * 2.3, jit(r, C(_grassCol), 0.05).map((v) => v * 1.12));
  return 0;
};
XPROP.xp_bigshroom = (A, s, r, S) => {
  const pal = r.pick([['#b02a24', '#f0e8d8', '#e8dcc8'], ['#2a8a9a', '#a8f8ff', '#d8f0e8'], ['#6a3a98', '#e0b8ff', '#e0d0e8'], ['#c87a2a', '#f8e0a0', '#e8d8b8']]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + r.range(0, 1), d = i ? r.range(0.8, 1.4) * s : 0, h = (i ? r.range(1.2, 2.2) : r.range(2.6, 3.6)) * s, cw = h * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d, lean = i ? 0.25 : 0.06;
    const top = [x + Math.cos(a) * h * lean, h, z + Math.sin(a) * h * lean];
    S(GEO.limb, [x, 0, z], [x + Math.cos(a) * h * lean * 0.3, h * 0.55, z + Math.sin(a) * h * lean * 0.3], 0.16 * s * (h / 2.5) + 0.06, pal[2]);
    S(GEO.limb, [x + Math.cos(a) * h * lean * 0.3, h * 0.5, z + Math.sin(a) * h * lean * 0.3], top, 0.13 * s * (h / 2.5) + 0.05, pal[2]);
    A(GEO.cyl8, top[0], top[1] - 0.02, top[2], cw * 0.85, 0.06, cw * 0.85, shade(pal[2], 0.8));
    A(xgCap(), top[0], top[1], top[2], cw, cw * 0.55, cw, pal[0], Math.sin(a) * lean * 0.6, 0, -Math.cos(a) * lean * 0.6);
    for (let j = 0; j < 5; j++) { const b = r.range(0, TAU), rr = r.range(0.15, 0.35) * cw; A(GEO.sph, top[0] + Math.cos(b) * rr, top[1] + cw * 0.5 * Math.cos(rr / cw * 1.6) * 0.5 + cw * 0.02, top[2] + Math.sin(b) * rr, 0.12 * cw, 0.05 * cw, 0.12 * cw, pal[1]); }
  }
  for (let i = 0; i < 5; i++) { const a = r.range(0, TAU), d = r.range(1.2, 2) * s; A(GEO.cyl8, Math.cos(a) * d, 0.1 * s, Math.sin(a) * d, 0.08 * s, 0.2 * s, 0.08 * s, pal[2]); A(xgCap(), Math.cos(a) * d, 0.19 * s, Math.sin(a) * d, 0.3 * s, 0.18 * s, 0.3 * s, pal[0]); }
  return 0.7 * s;
};
XPROP.xp_crystals = (A, s, r) => {
  const pal = r.pick([['#9a6ae8', '#c8a8ff'], ['#4ad8d0', '#a8fff4'], ['#e8a03a', '#ffe0a0'], ['#e84a6a', '#ffa8c0'], ['#6aa8ff', '#c8e8ff']]), rock = rockTintless(r);
  A(GEO.dod, 0, 0.2 * s, 0, 2.0 * s, 0.9 * s, 1.8 * s, rock, 0, r.range(0, 3), 0);
  const n = r.int(5, 8);
  for (let i = 0; i < n; i++) { const a = r.range(0, TAU), d = i ? r.range(0.2, 0.75) * s : 0, h = (i ? r.range(0.7, 1.8) : r.range(2, 2.8)) * s, t = i ? r.range(0.25, 0.6) : 0.05; A(xgCrystal(), Math.cos(a) * d, 0.3 * s + h * 0.42, Math.sin(a) * d, h * 0.35, h, h * 0.35, i % 2 ? pal[0] : pal[1], Math.sin(a) * t, r.range(0, 3), -Math.cos(a) * t); }
  for (let i = 0; i < 4; i++) { const a = r.range(0, TAU), d = r.range(1.2, 1.9) * s, h = r.range(0.3, 0.6) * s; A(xgCrystal(), Math.cos(a) * d, h * 0.4, Math.sin(a) * d, h * 0.4, h, h * 0.4, pal[i % 2], r.range(-0.4, 0.4), 0, r.range(-0.4, 0.4)); }
  return 0.9 * s;
};
XPROP.xp_totem = (A, s, r) => {
  const k = xk(s) * 1.1, wood = r.pick(['#7a5a3a', '#6a4a30']), paints = ['#a83030', '#2a6a8a', '#e8c040', '#1a1a1a', '#e8e0d0'];
  A(GEO.cyl8, 0, 2.0 * k, 0, 0.62 * k, 4.0 * k, 0.62 * k, wood, 0, 0, 0, 'b');
  for (let i = 0; i < 3; i++) {
    const y = 0.8 * k + i * 1.15 * k, p = paints[(i * 2 + r.int(0, 4)) % paints.length];
    A(GEO.box, 0, y + 0.4 * k, -0.28 * k, 0.6 * k, 0.12 * k, 0.12 * k, p); // brow
    for (const sx of [-1, 1]) { A(GEO.sph, sx * 0.15 * k, y + 0.22 * k, -0.3 * k, 0.17 * k, 0.17 * k, 0.08 * k, '#e8e0d0'); A(GEO.sph, sx * 0.15 * k, y + 0.22 * k, -0.34 * k, 0.07 * k, 0.07 * k, 0.04 * k, '#141010'); }
    if (i === 1) A(GEO.cone4, 0, y, -0.45 * k, 0.16 * k, 0.4 * k, 0.12 * k, '#e8c040', -Math.PI / 2 + 0.3, 0, 0); // a beak
    else A(GEO.box, 0, y - 0.05 * k, -0.3 * k, 0.4 * k, 0.12 * k, 0.06 * k, '#a83030'); // a grimace
  }
  for (const sx of [-1, 1]) A(GEO.box, sx * 0.8 * k, 3.55 * k, 0, 1.1 * k, 0.24 * k, 0.08 * k, sx > 0 ? '#2a6a8a' : '#a83030', 0, 0, sx * 0.3); // wings
  A(GEO.cone, 0, 4.2 * k, 0, 0.7 * k, 0.5 * k, 0.7 * k, '#e8c040');
  return 0.45 * k;
};
XPROP.xp_frozen = (A, s, r) => {
  const k = xk(s), ice = r.pick(['#bfe4f6', '#a8d4ee', '#d0ecfa']), body = '#3a4a5a';
  A(GEO.dod, 0, 1.1 * k, 0, 1.6 * k, 2.6 * k, 1.4 * k, ice, r.range(-0.1, 0.1), r.range(0, 3), 0);
  A(GEO.fhead, 0.1 * k, 2.1 * k, -0.55 * k, 0.32 * k, 0.36 * k, 0.32 * k, body, 0.3, 0, 0.1); // a face pressed against the ice
  A(GEO.limb, 0.55 * k, 1.75 * k, -0.4 * k, 0.16 * k, 0.8 * k, 0.16 * k, body, -0.6, 0, -0.9); // an arm reaching out
  A(GEO.hand || GEO.fsph, 0.95 * k, 2.05 * k, -0.75 * k, 0.12 * k, 0.16 * k, 0.08 * k, body, -0.6, 0, -0.9);
  A(GEO.box, 0.3 * k, 1.1 * k, -0.62 * k, 0.05 * k, 1.0 * k, 0.02, '#8a929c', 0, 0, 0.4); // a sword caught mid-swing
  for (let i = 0; i < 6; i++) { const a = r.range(0, TAU), d = r.range(0.7, 1.4) * k, h = r.range(0.5, 1.4) * k; A(GEO.cone4, Math.cos(a) * d, h / 2, Math.sin(a) * d, 0.35 * k, h, 0.35 * k, shade(ice, 1.05), Math.sin(a) * 0.3, r.range(0, 3), -Math.cos(a) * 0.3); }
  A(GEO.cyl8, 0, 0.03, 0, 3.4 * k, 0.05, 3.0 * k, '#e8f4fa');
  return 1.0 * k;
};
XPROP.xp_mangrove = (A, s, r, S) => {
  const bark = jitC(r, '#4a4234'), moss = '#6a7a4a', h = r.range(2.2, 3.2) * s;
  A(GEO.cyl8, 0, h / 2 + 0.6 * s, 0, 0.55 * s, h, 0.55 * s, bark, 0, 0, 0, 'b');
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r.range(-0.2, 0.2), d = r.range(1.2, 1.9) * s, m = [Math.cos(a) * d * 0.55, r.range(0.8, 1.2) * s, Math.sin(a) * d * 0.55]; S(GEO.limb, [Math.cos(a) * 0.15 * s, 1.0 * s, Math.sin(a) * 0.15 * s], m, 0.1 * s, bark); S(GEO.limb, m, [Math.cos(a) * d, -0.1, Math.sin(a) * d], 0.09 * s, bark); }
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; S(GEO.cyl8, [0, h * 0.9, 0], [Math.cos(a) * 1.5 * s, h + 0.8 * s, Math.sin(a) * 1.5 * s], 0.08 * s, bark, 'b'); A(GEO.ico, Math.cos(a) * 1.6 * s, h + 1.0 * s, Math.sin(a) * 1.6 * s, 1.6 * s, 1.0 * s, 1.6 * s, C(_leafA)); A(GEO.box, Math.cos(a) * 1.3 * s, h + 0.1 * s, Math.sin(a) * 1.3 * s, 0.1 * s, r.range(0.8, 1.6) * s, 0.04, moss, 0, a, 0); }
  return 0.6 * s;
};

// ----- wrapper: the new kinds build through XPROP, with a random yaw, per-item jitter and surface flags -----
{
  const pi = propItems;
  propItems = function (kind, x, y, z, s, rng) {
    const f = XPROP[kind]; if (!f) return pi(kind, x, y, z, s, rng);
    const it = [], yaw = rng.range(0, TAU), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const A = (geo, px, py, pz, sx, sy2, sz, col, rx, ry, rz, ph) => {
      if (!geo) return;
      const qx = px * cy + pz * sy, qz = -px * sy + pz * cy;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, (ry || 0) + yaw, rz || 0, 'YXZ'));
      const o = { geo, m: new THREE.Matrix4().compose(new THREE.Vector3(x + qx, y + py, z + qz), q, new THREE.Vector3(sx, sy2, sz)), c: jit(rng, typeof col === 'string' ? hexRgb(col) : col, 0.06) };
      if (ph) o.ph = ph; it.push(o);
    };
    // a rod between two local points (radius rr): the unit shape's y axis is turned onto the segment
    const S = (geo, a, b, rr, col, ph) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-3; A(geo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, rr * 2, L + rr * 0.5, rr * 2, col, Math.acos(clamp(dy / L, -1, 1)), Math.atan2(dx, dz), 0, ph); };
    let r = 0; try { r = f(A, s, rng, S) || 0; } catch (e) { r = 0; if (G.dbg) console.log('prop err', kind, e.message); }
    return { items: it, r };
  };
}
// ----- where they grow: modest weights so trees and grass still rule each biome -----
const XPROP_BIOME = {
  forest: { xp_stump: 0.45, xp_fallentree: 0.3, xp_thorns: 0.25, xp_bigshroom: 0.08, xp_mushring: 0.12, xp_menhir: 0.05, xp_dolmen: 0.03, xp_cairn: 0.04, xp_shrine: 0.04, xp_ruinwall: 0.05, xp_ruinarch: 0.025, xp_statue: 0.02, xp_campsite: 0.04, xp_tent: 0.02, xp_leanto: 0.04, xp_woodpile: 0.04, xp_skeleton: 0.04, xp_graves: 0.03, xp_signpost: 0.03, xp_cart: 0.02, xp_stonelantern: 0.015, xp_watchtower: 0.012, xp_runestone: 0.04, xp_well: 0.012 },
  plains: { xp_fence: 0.2, xp_drywall: 0.14, xp_hay: 0.14, xp_scarecrow: 0.05, xp_wagon: 0.03, xp_cart: 0.04, xp_well: 0.03, xp_stall: 0.012, xp_signpost: 0.06, xp_barrels: 0.04, xp_crates: 0.04, xp_woodpile: 0.03, xp_banner: 0.03, xp_cairn: 0.04, xp_menhir: 0.04, xp_dolmen: 0.03, xp_ruinwall: 0.04, xp_columns: 0.025, xp_graves: 0.03, xp_shrine: 0.03, xp_campsite: 0.03, xp_tent: 0.02, xp_stump: 0.08, xp_watchtower: 0.012, xp_runestone: 0.03 },
  desert: { xp_sandruin: 0.12, xp_columns: 0.08, xp_beastskull: 0.06, xp_skeleton: 0.08, xp_skullpost: 0.05, xp_wagon: 0.03, xp_campsite: 0.04, xp_tent: 0.05, xp_altar: 0.03, xp_ruinwall: 0.06, xp_crates: 0.03, xp_barrels: 0.03, xp_statue: 0.025, xp_cairn: 0.05 },
  tundra: { xp_frozen: 0.06, xp_cairn: 0.1, xp_menhir: 0.07, xp_runestone: 0.07, xp_stump: 0.15, xp_fallentree: 0.12, xp_campsite: 0.05, xp_tent: 0.04, xp_skeleton: 0.04, xp_beastskull: 0.03, xp_woodpile: 0.04, xp_ruinwall: 0.04, xp_watchtower: 0.015 },
  swamp: { xp_mangrove: 0.5, xp_bigshroom: 0.25, xp_stump: 0.3, xp_fallentree: 0.3, xp_mushring: 0.12, xp_footbridge: 0.06, xp_gibbet: 0.03, xp_skeleton: 0.05, xp_graves: 0.04, xp_leanto: 0.03, xp_totem: 0.03, xp_thorns: 0.15, xp_shrine: 0.02 },
  ash: { xp_skeleton: 0.08, xp_beastskull: 0.05, xp_altar: 0.04, xp_ruinwall: 0.06, xp_watchtower: 0.02, xp_skullpost: 0.05, xp_gibbet: 0.03, xp_crystals: 0.04, xp_statue: 0.02 },
  high: { xp_cairn: 0.12, xp_menhir: 0.08, xp_dolmen: 0.04, xp_stump: 0.1, xp_fallentree: 0.06, xp_runestone: 0.06, xp_ruinwall: 0.05, xp_watchtower: 0.02, xp_shrine: 0.04, xp_stonelantern: 0.03, xp_campsite: 0.03, xp_crystals: 0.03, xp_banner: 0.02 },
  jungle: { xp_mangrove: 0.25, xp_bigshroom: 0.12, xp_totem: 0.07, xp_ruinwall: 0.06, xp_columns: 0.04, xp_statue: 0.03, xp_altar: 0.03, xp_fallentree: 0.3, xp_stump: 0.2, xp_thorns: 0.15, xp_skullpost: 0.04, xp_sandruin: 0.02 },
  autumn: { xp_stump: 0.4, xp_fallentree: 0.25, xp_mushring: 0.15, xp_bigshroom: 0.06, xp_thorns: 0.2, xp_scarecrow: 0.05, xp_hay: 0.06, xp_fence: 0.08, xp_woodpile: 0.06, xp_graves: 0.05, xp_shrine: 0.03, xp_cart: 0.03, xp_wagon: 0.02, xp_barrels: 0.03, xp_signpost: 0.03, xp_stonelantern: 0.02, xp_ruinwall: 0.04 },
  bloom: { xp_mushring: 0.2, xp_bigshroom: 0.1, xp_shrine: 0.05, xp_stonelantern: 0.04, xp_statue: 0.03, xp_columns: 0.03, xp_fence: 0.06, xp_stall: 0.015, xp_banner: 0.03, xp_runestone: 0.03, xp_stump: 0.1 },
  badlands: { xp_beastskull: 0.07, xp_skeleton: 0.06, xp_skullpost: 0.07, xp_sandruin: 0.05, xp_wagon: 0.04, xp_cart: 0.03, xp_totem: 0.04, xp_campsite: 0.04, xp_tent: 0.03, xp_gibbet: 0.03, xp_drywall: 0.04, xp_signpost: 0.03, xp_crates: 0.03, xp_barrels: 0.03 },
  glacier: { xp_frozen: 0.1, xp_cairn: 0.08, xp_crystals: 0.06, xp_beastskull: 0.03, xp_menhir: 0.04, xp_runestone: 0.04 },
  blight: { xp_bigshroom: 0.35, xp_mushring: 0.2, xp_stump: 0.25, xp_thorns: 0.25, xp_gibbet: 0.04, xp_graves: 0.06, xp_skeleton: 0.06, xp_tomb: 0.02, xp_mangrove: 0.1, xp_altar: 0.02 },
  crystal: { xp_crystals: 0.6, xp_menhir: 0.08, xp_runestone: 0.05, xp_columns: 0.03, xp_stonelantern: 0.03, xp_dolmen: 0.03 },
};
for (const b in XPROP_BIOME) if (PROPS_BY_BIOME[b]) Object.assign(PROPS_BY_BIOME[b], XPROP_BIOME[b]);
// tombs and gibbets are rare anywhere grim; a sprinkle of graves across the old forests
PROPS_BY_BIOME.forest.xp_tomb = 0.008; PROPS_BY_BIOME.plains.xp_tomb = 0.008;
// calamities bring their own clutter: the dead rise among graves, the dust buries old faces, the sundering sprouts crystal
{
  const TF = { hollow: { xp_graves: 0.5, xp_tomb: 0.08, xp_gibbet: 0.1, xp_skeleton: 0.3 }, blood: { xp_gibbet: 0.2, xp_altar: 0.1, xp_skullpost: 0.2 }, dust: { xp_sandruin: 0.4, xp_beastskull: 0.15, xp_skeleton: 0.2 }, sunder: { xp_crystals: 0.4 }, frost: { xp_frozen: 0.3 }, glassfrost: { xp_frozen: 0.15, xp_crystals: 0.2 }, blight: { xp_bigshroom: 0.4, xp_mushring: 0.2 }, mycel: { xp_bigshroom: 0.6, xp_mushring: 0.3 }, feathers: { xp_skullpost: 0.3, xp_skeleton: 0.2 }, quake: { xp_ruinwall: 0.3, xp_columns: 0.15, xp_watchtower: 0.05 }, drought: { xp_beastskull: 0.15, xp_skeleton: 0.2 }, ash: { xp_skeleton: 0.2, xp_ruinwall: 0.15 }, foundry: { xp_barrels: 0.15, xp_crates: 0.15 }, velvet: { xp_graves: 0.2, xp_statue: 0.1 } };
  for (const id in TF) if (THEME[id] && THEME[id].flora) Object.assign(THEME[id].flora, TF[id]);
}
