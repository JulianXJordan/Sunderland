// ---------- hair: tapered locks placed on the scalp, 24 styles, 18 per race, race palettes ----------
function hairGeos() {
  GEO.lock = loftGeo([{ y: 0.5, w: 0.5, d: 0.5 }, { y: 0.2, w: 0.5, d: 0.42 }, { y: -0.2, w: 0.36, d: 0.3 }, { y: -0.5, w: 0.05, d: 0.05 }], 6, 0.9);
}
{ const ig = initGeo; initGeo = function () { ig(); try { hairGeos(); } catch (e) { GEO.lock = GEO.cone4; } }; }
// rotation that puts a part's local Y along u and local Z along n
function eulerFrom(u, n) {
  let z = n.slice(); const d = z[0] * u[0] + z[1] * u[1] + z[2] * u[2]; z = [z[0] - u[0] * d, z[1] - u[1] * d, z[2] - u[2] * d];
  let zl = Math.hypot(...z); if (zl < 1e-4) { z = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; const d2 = z[0] * u[0] + z[1] * u[1] + z[2] * u[2]; z = [z[0] - u[0] * d2, z[1] - u[1] * d2, z[2] - u[2] * d2]; zl = Math.hypot(...z); }
  z = z.map((v) => v / zl); const x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]];
  // matrix columns x,u,z -> XYZ euler
  const m11 = x[0], m12 = u[0], m13 = z[0], m22 = u[1], m23 = z[1], m32 = u[2], m33 = z[2], m21 = x[1];
  const ry = Math.asin(clamp(m13, -1, 1));
  if (Math.abs(m13) < 0.9999) return [Math.atan2(-m23, m33), ry, Math.atan2(-m12, m11)];
  return [Math.atan2(m32, m22), ry, 0];
}
const norm3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((k) => k / l); };
function HairKit(H, c, big, look) {
  const k = { H, c, big, look, R: look === 'beast' ? 1.12 : look === 'goblin' || look === 'gnome' ? 1.06 : 1, rng: null };
  k.sp = (az, el, r) => { r = (r || 1) * k.R * big; return [Math.sin(az) * Math.cos(el) * 0.285 * r, 0.04 + Math.sin(el) * 0.31 * r, Math.cos(az) * Math.cos(el) * 0.29 * r + 0.01]; };
  k.lock = (a, b, w, t, col) => { const u = norm3([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); const n = norm3([a[0], a[1] - 0.04, a[2]]), e = eulerFrom(u, n); H.add('fur', GEO.lock, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, L, t, col || c, e[0], e[1], e[2]); };
  // a lock growing at (az, el), falling with gravity: out = how much it springs outward, len = length
  k.fall = (az, el, len, out, w, t, col, swing) => { const a = k.sp(az, el, 1.0), r = norm3([a[0], a[1] - 0.04, a[2]]); const d = norm3([r[0] * out + (swing || 0) * Math.cos(az), r[1] * out - 1, r[2] * out]); k.lock(a, [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len], w || 0.09, t || 0.05, col); };
  k.spike = (az, el, len, w, col) => { const a = k.sp(az, el, 0.98), r = norm3([a[0], a[1] - 0.04 + 0.25, a[2]]); k.lock(a, [a[0] + r[0] * len, a[1] + r[1] * len, a[2] + r[2] * len], w || 0.08, w || 0.08, col); };
  k.cap = (kind, col) => { const C = col || c; if (kind === 'full') H.add('fur', GEO.fsph2, 0, 0.12, 0.05, 0.6 * big * k.R, 0.46 * big, 0.61 * big * k.R, C); else if (kind === 'top') H.add('fur', GEO.fsph2, 0, 0.17, 0.04, 0.58 * big * k.R, 0.34 * big, 0.59 * big * k.R, C); else if (kind === 'crown') H.add('fur', GEO.fsph2, 0, 0.22, 0.03, 0.46 * big * k.R, 0.24 * big, 0.52 * big * k.R, C); else if (kind === 'big') H.add('fur', GEO.fsph2, 0, 0.16, 0.06, 0.8 * big * k.R, 0.62 * big, 0.8 * big * k.R, C); };
  k.puff = (az, el, s, col) => { const a = k.sp(az, el, 1.04); H.add('fur', GEO.fsph, a[0], a[1], a[2], s, s * 0.9, s, col || c); };
  k.braid = (pts, s, col) => { for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], sc = s * (1 - i * 0.04); H.add('fur', GEO.fsph, p[0] + (i % 2 ? 0.012 : -0.012), p[1], p[2], sc, sc * 1.25, sc, i % 2 ? col || c : shade(col || c, 1.15)); } };
  return k;
}
const FRONT = Math.PI; // az of the face
// the 24 styles; each may return a builder for an animated tail (ponytail / braid)
const HAIRSTYLES = [
  ['Buzz', (k) => { k.cap('top', shade(k.c, 0.9)); }],
  ['Crop', (k) => { k.cap('top'); for (let i = -3; i <= 3; i++) k.fall(FRONT + i * 0.22, 0.62, 0.1, 0.9, 0.09, 0.05); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.fall(s * (1.2 + i * 0.35), 0.3, 0.08, 0.4); }],
  ['Side Part', (k) => { k.cap('top'); for (let i = -3; i <= 3; i++) { const a = k.sp(FRONT + i * 0.2, 0.75), b = [a[0] + 0.13, a[1] - 0.08, a[2] - 0.03]; k.lock(a, b, 0.1, 0.05); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.fall(s * (1.3 + i * 0.4), 0.25, 0.13, 0.3); }],
  ['Shaggy', (k) => { k.cap('full'); for (let i = 0; i < 26; i++) { const az = (i / 26) * TAU, el = 0.2 + (i % 3) * 0.2; if (Math.abs(az - FRONT) < 0.6 && el < 0.4) continue; k.fall(az, el, 0.16 + (i % 4) * 0.04, 0.5, 0.1, 0.05, i % 3 ? null : shade(k.c, 1.15), (i % 2 ? 0.1 : -0.1)); } }],
  ['Bob', (k) => { k.cap('full'); for (let i = 0; i < 22; i++) { const az = (i / 22) * TAU; if (Math.abs(az - FRONT) < 0.45) continue; k.fall(az, 0.15, 0.26, 0.15, 0.12, 0.05); } for (let i = -3; i <= 3; i++) k.fall(FRONT + i * 0.13, 0.62, 0.12, 0.55, 0.08, 0.04); }],
  ['Shoulder Length', (k) => { k.cap('full'); for (let i = 0; i < 22; i++) { const az = (i / 22) * TAU; if (Math.abs(az - FRONT) < 0.62) continue; k.fall(az, 0.2, 0.42, 0.12, 0.12, 0.05, i % 4 ? null : shade(k.c, 1.12)); } }],
  ['Long', (k) => { k.cap('full'); for (let i = 0; i < 24; i++) { const az = (i / 24) * TAU; if (Math.abs(az - FRONT) < 0.62) continue; const back = Math.cos(az) > 0; k.fall(az, 0.2, back ? 0.78 : 0.58, 0.1, 0.13, 0.05, i % 4 ? null : shade(k.c, 1.12)); } }],
  ['Ponytail', (k) => { k.cap('full'); k.H.add('metal', GEO.band, 0, 0.12, 0.3 * k.R, 0.11, 0.06, 0.11, '#5a3a24', Math.PI / 2, 0, 0); return (P, c) => { for (let i = 0; i < 5; i++) P.add('fur', GEO.lock, (i % 2 ? 0.03 : -0.03), -0.12 - i * 0.02, 0.06, 0.11, 0.45, 0.09, i % 2 ? c : shade(c, 1.12), 0.15 + i * 0.05, 0, (i - 2) * 0.08); }; }],
  ['Braid', (k) => { k.cap('full'); return (P, c) => { for (let i = 0; i < 7; i++) P.add('fur', GEO.fsph, (i % 2 ? 0.015 : -0.015), -0.05 - i * 0.09, 0.03 + i * 0.012, 0.12 - i * 0.008, 0.14, 0.11 - i * 0.008, i % 2 ? c : shade(c, 1.15)); P.add('metal', GEO.band, 0, -0.66, 0.11, 0.07, 0.04, 0.07, '#c9a24a').add('fur', GEO.lock, 0, -0.76, 0.12, 0.08, 0.16, 0.06, c, Math.PI, 0, 0); }; }],
  ['Twin Braids', (k) => { k.cap('full'); for (const s of [-1, 1]) { const pts = []; for (let i = 0; i < 7; i++) pts.push([s * 0.26 * k.R, -0.04 - i * 0.09, -0.02 - i * 0.03]); k.braid(pts, 0.1); k.H.add('metal', GEO.band, s * 0.26 * k.R, -0.66, -0.23, 0.06, 0.04, 0.06, '#c9a24a'); } }],
  ['Bun', (k) => { k.cap('full'); k.H.add('fur', GEO.fsph, 0, 0.26, 0.24 * k.R, 0.24, 0.22, 0.22, shade(k.c, 1.08)).add('metal', GEO.band, 0, 0.22, 0.17 * k.R, 0.14, 0.05, 0.14, '#5a3a24', 0.8, 0, 0); }],
  ['Topknot', (k) => { k.cap('crown', shade(k.c, 0.85)); k.H.add('metal', GEO.band, 0, 0.36, 0.06, 0.1, 0.08, 0.1, '#7a2a1a').add('fur', GEO.fsph, 0, 0.44, 0.07, 0.15, 0.14, 0.15, k.c); for (let i = 0; i < 4; i++) k.lock([0, 0.46, 0.09], [Math.sin(i * 1.6) * 0.12, 0.3, 0.22 + Math.cos(i * 1.6) * 0.05], 0.08, 0.05); }],
  ['Mohawk', (k) => { for (let i = 0; i < 8; i++) { const el = 1.35 - i * 0.2, az = el > Math.PI / 2 ? FRONT : 0, a = k.sp(0, Math.min(Math.PI / 2, 0.35 + i * 0.16) * 1, 1.0); const p = k.sp(i < 4 ? FRONT : 0, i < 4 ? 0.7 + i * 0.22 : 1.55 - (i - 4) * 0.3, 0.98); k.lock(p, [p[0], p[1] + 0.2 - Math.abs(i - 3.5) * 0.02, p[2] + 0.08], 0.07, 0.09); } }],
  ['Undercut', (k) => { k.cap('crown', shade(k.c, 0.9)); for (let i = -3; i <= 3; i++) { const a = k.sp(FRONT + i * 0.18, 0.95); k.lock(a, [a[0] * 1.1, a[1] + 0.02, a[2] + 0.34], 0.12, 0.05); } }],
  ['Curls', (k) => { k.cap('full'); for (let i = 0; i < 26; i++) { const az = (i / 26) * TAU, el = 0.12 + (i % 3) * 0.32; if (Math.abs(az - FRONT) < 0.5 && el < 0.5) continue; k.puff(az, el, 0.13, i % 2 ? null : shade(k.c, 1.18)); } }],
  ['Voluminous', (k) => { k.cap('big'); for (let i = 0; i < 18; i++) { const az = (i / 18) * TAU; if (Math.abs(az - FRONT) < 0.5) continue; k.puff(az, 0.25 + (i % 2) * 0.35, 0.22, i % 2 ? null : shade(k.c, 1.15)); } }],
  ['Spiky', (k) => { k.cap('top'); for (let i = 0; i < 18; i++) { const az = (i / 18) * TAU, el = 0.5 + (i % 3) * 0.3; k.spike(az, el, 0.18 + (i % 2) * 0.06, 0.09, i % 3 ? null : shade(k.c, 1.2)); } }],
  ['Wavy with Band', (k) => { k.cap('full'); k.H.add('metal', GEO.band, 0, 0.18, 0.02, 0.62 * k.R, 0.05, 0.63 * k.R, '#8a3a2a'); for (let i = 0; i < 20; i++) { const az = (i / 20) * TAU; if (Math.abs(az - FRONT) < 0.62) continue; const a = k.sp(az, 0.2), r = norm3([a[0], 0, a[2]]), m = [a[0] + r[0] * 0.08, a[1] - 0.3, a[2] + r[2] * 0.08], b = [a[0] + r[0] * 0.02, a[1] - 0.6, a[2] + r[2] * 0.02]; k.lock(a, m, 0.12, 0.05); k.lock(m, b, 0.1, 0.045, shade(k.c, 1.1)); } }],
  ['Dreadlocks', (k) => { k.cap('full'); for (let i = 0; i < 20; i++) { const az = (i / 20) * TAU; if (Math.abs(az - FRONT) < 0.55) continue; const a = k.sp(az, 0.35 + (i % 2) * 0.25), r = norm3([a[0], 0, a[2]]); segAdd(k.H, 'fur', a, [a[0] + r[0] * 0.08, a[1] - 0.45 - (i % 3) * 0.08, a[2] + r[2] * 0.08], 0.035, i % 3 ? k.c : shade(k.c, 1.2), GEO.limb); } }],
  ['Slicked Back', (k) => { k.cap('full', shade(k.c, 1.05)); for (let i = -2; i <= 2; i++) { const a = k.sp(FRONT + i * 0.25, 1.0); k.lock(a, [a[0], a[1] - 0.18, a[2] + 0.45], 0.14, 0.05); } }],
  ['Half Up', (k) => { k.cap('full'); k.H.add('fur', GEO.fsph, 0, 0.18, 0.3 * k.R, 0.15, 0.14, 0.14, shade(k.c, 1.1)); for (let i = 0; i < 18; i++) { const az = (i / 18) * TAU; if (Math.abs(az - FRONT) < 0.65) continue; k.fall(az, 0.1, 0.4, 0.1, 0.12, 0.05); } }],
  ['Bald', (k) => {}],
  ['Side Braid', (k) => { k.cap('full'); const pts = []; for (let i = 0; i < 8; i++) pts.push([0.24 * k.R + i * 0.01, -0.02 - i * 0.09, -0.02 - i * 0.035]); k.braid(pts, 0.11); k.H.add('metal', GEO.band, 0.32 * k.R, -0.73, -0.27, 0.06, 0.04, 0.06, '#c9a24a'); }],
  ['Wild Mane', (k) => { k.cap('big'); for (let i = 0; i < 30; i++) { const az = (i / 30) * TAU, el = 0.1 + (i % 3) * 0.25; if (Math.abs(az - FRONT) < 0.5 && el < 0.45) continue; k.fall(az, el, 0.3 + (i % 4) * 0.08, 0.8, 0.12, 0.06, i % 3 ? null : shade(k.c, 1.2), (i % 2 ? 0.25 : -0.25)); } }],
];
const RACE_HAIR = {
  human: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 13, 14, 16, 19, 20, 22, 23], highelf: [2, 4, 5, 6, 7, 8, 9, 10, 13, 17, 19, 20, 22, 23, 3, 1, 18, 11], woodelf: [3, 5, 6, 7, 8, 9, 17, 18, 22, 23, 4, 2, 10, 13, 20, 1, 14, 11],
  darkelf: [6, 5, 7, 8, 9, 13, 17, 19, 20, 22, 23, 4, 2, 10, 11, 12, 16, 3], dwarf: [0, 1, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 16, 19, 21, 22, 23, 18],
  orc: [0, 1, 3, 7, 8, 11, 12, 13, 16, 18, 19, 21, 23, 10, 6, 22, 15, 9], goblin: [12, 16, 0, 1, 3, 11, 21, 23, 14, 10, 7, 13, 18, 19, 22, 2, 4, 6],
  halfling: [14, 15, 3, 4, 1, 2, 5, 7, 8, 9, 10, 20, 22, 6, 0, 19, 17, 13], gnome: [16, 14, 15, 3, 1, 2, 7, 10, 11, 12, 13, 20, 0, 21, 19, 4, 9, 8],
  tiefling: [5, 6, 7, 8, 10, 11, 12, 13, 16, 17, 19, 20, 22, 23, 3, 4, 2, 18], undine: [6, 17, 5, 8, 9, 18, 22, 23, 7, 10, 20, 4, 3, 13, 19, 2, 14, 15],
  fey: [17, 6, 5, 9, 8, 4, 14, 15, 20, 10, 7, 22, 2, 3, 16, 13, 19, 23], revenant: [21, 3, 5, 6, 23, 18, 0, 1, 7, 8, 12, 13, 16, 19, 22, 4, 11, 10],
  goliath: [21, 0, 11, 12, 7, 8, 18, 10, 13, 19, 1, 16, 23, 3, 22, 9, 6, 5], beastkin: [23, 3, 5, 6, 7, 8, 18, 12, 16, 13, 11, 10, 19, 22, 9, 20, 14, 1],
  dragonborn: [21, 12, 16, 23, 3, 11, 13, 18, 0, 1, 19, 5, 6, 7, 8, 10, 22, 9], shardborn: [21, 16, 12, 0, 11, 13, 1, 3, 15, 14, 23, 10, 19, 18, 5, 6, 7, 8],
};
const RACE_HAIRC = {
  human: ['#2a1c14', '#4a3020', '#6a4428', '#8a6038', '#b88a50', '#d8b878', '#1a1414', '#7a2a18', '#9a9088', '#c8c0b8'], highelf: ['#e8e0d0', '#d8c8a0', '#f0e8c0', '#c8d0e0', '#b89858', '#ffffff'],
  woodelf: ['#5a3a20', '#7a5030', '#a87838', '#3a2a18', '#8a6a40', '#c89850'], darkelf: ['#e8e8f0', '#c8c8d8', '#a8a8c0', '#f0f0ff', '#2a2030', '#8a2a3a'],
  dwarf: ['#8a3a18', '#5a3020', '#2a1c14', '#b86a30', '#c8b8a0', '#e0d8c8'], orc: ['#141414', '#2a1c14', '#3a2a1a', '#4a3020', '#6a6a6a', '#7a2a1a'],
  goblin: ['#2a2a1a', '#4a3a20', '#d8d0c0', '#1a1a1a', '#6a4a2a', '#8a2a2a'], halfling: ['#6a4428', '#8a6038', '#4a3020', '#b88a50', '#d8a868', '#3a2418'],
  gnome: ['#e8e8e8', '#d8b878', '#c84a2a', '#8a6038', '#4a8ac8', '#e86ab8'], tiefling: ['#1a1418', '#2a1a2a', '#4a1418', '#e8e0e8', '#3a2a4a', '#8a1a2a'],
  undine: ['#2a8a9a', '#3aa8b8', '#1a5a7a', '#8ae8e8', '#2a6a5a', '#e8f8ff'], fey: ['#e86ab8', '#b8e86a', '#e8d86a', '#8ac8ff', '#c8a0ff', '#ffffff'],
  revenant: ['#c8c8c0', '#8a8a88', '#5a5a58', '#e8e8e0', '#3a3a3a', '#6a5a4a'], goliath: ['#141414', '#3a3a3a', '#6a6a6a', '#c8c8c8', '#5a3a20', '#8a3a18'],
};
function hairPalette(rid, skin) {
  if (RACE_HAIRC[rid]) return RACE_HAIRC[rid];
  if (rid === 'beastkin') return [shade(skin, 0.55), shade(skin, 0.75), shade(skin, 1.3), '#2a1c14', '#e8e0d0', shade(skin, 0.4)];
  if (rid === 'dragonborn') return [shade(skin, 0.55), shade(skin, 0.4), '#e6d8b8', shade(skin, 1.3), '#2a1e1e', shade(skin, 0.7)];
  if (rid === 'shardborn') return ['#f0e8ff', shade(skin, 1.3), shade(skin, 0.8), '#c8f0ff', '#ffd0f0', '#e0e0ff'];
  return RACE_HAIRC.human;
}
function hairStyleIndex(o) { if (o.hairStyle !== undefined) return o.hairStyle; const list = RACE_HAIR[o.rid] || RACE_HAIR.human, i = o.hairS !== undefined && o.hairS !== null ? o.hairS : hashStr('hair|' + (o.name || '') + (o.skin || '')) % 18; return list[((i % 18) + 18) % 18]; }
function hairColour(o) { const p = hairPalette(o.rid, o.skin || '#a87850'); if (o.hairC !== undefined && o.hairC !== null) return p[o.hairC % p.length]; if (o.hairCol) return o.hairCol; return p[hashStr('hc|' + (o.name || '') + (o.skin || '')) % p.length]; }
// build onto the head; returns a tail builder (or null) for the swinging ponytail pivot
function buildHair(H, o, look, big, helm, hooded) {
  if (hooded) return null;
  const idx = hairStyleIndex(o), c = hairColour(o), k = HairKit(H, c, big, look);
  if (helm) { // only what hangs below the helmet
    if ([5, 6, 17, 18, 20, 23].includes(idx)) for (let i = 0; i < 12; i++) { const az = (i / 12) * Math.PI * 1.4 - Math.PI * 0.7; k.fall(az, -0.05, idx === 6 ? 0.6 : 0.35, 0.1, 0.12, 0.05); }
    return [7, 8].includes(idx) ? HAIRSTYLES[idx][1](HairKit({ add() { return this; } }, c, big, look)) : null;
  }
  return HAIRSTYLES[idx][1](k) || null;
}
// the hero's own choice, kept in the save
{
  const ho = heroOpts;
  heroOpts = function (ch) {
    const o = ho(ch);
    const lk = ch === (G.P && G.P.ch) || (G.P && ch.name === G.P.ch.name && ch.race === G.P.ch.race) ? (G.ext && G.ext.look) : ch.look;
    if (lk) { o.hairS = lk.hs; o.hairC = lk.hc; }
    return o;
  };
}
// ----- choosing hair at character creation -----
{
  const rc = renderCreate;
  renderCreate = function () {
    rc();
    try {
      const race = RACES[SEL.race], list = RACE_HAIR[race.id] || RACE_HAIR.human, pal = hairPalette(race.id, race.skin);
      SEL.hs = ((SEL.hs || 0) % 18 + 18) % 18; SEL.hc = ((SEL.hc || 0) % pal.length + pal.length) % pal.length;
      let h = '<p id="hairs">Hair: ' + list.map((si, i) => '<button class="chip' + (i === SEL.hs ? ' on' : '') + '" data-hs="' + i + '">' + HAIRSTYLES[si][0] + '</button>').join('') + '</p>';
      h += '<p id="haircs">Hair colour: ' + pal.map((c, i) => '<button class="chip' + (i === SEL.hc ? ' on' : '') + '" data-hc="' + i + '" style="background:' + c + ';min-width:30px">&nbsp;</button>').join('') + '</p>';
      const pv = $('preview'); if (pv && pv.insertAdjacentHTML) pv.insertAdjacentHTML('beforeend', h);
      pv.onclick = (e) => {
        const t = e.target.closest && (e.target.closest('[data-body]') || e.target.closest('[data-hs]') || e.target.closest('[data-hc]')); if (!t) return;
        if (t.dataset.body !== undefined) SEL.body = +t.dataset.body; if (t.dataset.hs !== undefined) SEL.hs = +t.dataset.hs; if (t.dataset.hc !== undefined) SEL.hc = +t.dataset.hc; renderCreate();
      };
    } catch (e) {}
  };
  const sg = startNewGame;
  startNewGame = function (o) { sg(o); if (o && !o.restore && !o.demo) { G.ext = G.ext || {}; G.ext.look = { hs: o.hs !== undefined ? o.hs : SEL.hs || 0, hc: o.hc !== undefined ? o.hc : SEL.hc || 0 }; } };
  const rh = randomHero;
  randomHero = function () { rh(); SEL.hs = (Math.random() * 18) | 0; SEL.hc = (Math.random() * 6) | 0; };
}
