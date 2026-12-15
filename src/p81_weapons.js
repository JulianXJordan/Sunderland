// ---------- p81: twenty-one new named weapons, each sculpted whole: serrated wyrm blades, rondel daggers, crescent axes, pole-hammers, serpent staves ----------
// a variant here is built from scratch (blade outlines, hilts, guards, pommels and glowing runes), then tinted, thickened and ornamented like every other variant
const XW_COL = () => ({ metal: '#cfd6de', steel: '#8d98a4', dsteel: '#5e6874', wood: '#6a4a30', dwood: '#4c3322', gold: '#c9a24a', leather: '#4a3326', dleather: '#2e2018', bone: '#ddd2b6' });
// a glowing piece (runes, gems, cores): unlit, pulses on the first-person weapon
function xwGlow(w, geo, col, sx, sy, sz, x, y, z, rx, ry, rz) { const m = mkMesh(geo, col, sx, sy, sz, x, y, z, null, col); m.rotation.set(rx || 0, ry || 0, rz || 0); w.add(m); (w.userData.glows = w.userData.glows || []).push(m); return m; }
const xwBlade = (key, o, th) => xGeo('xw|' + key, () => prismGeo(bladeOutline(o), th || 0.032, 0));
const xwPrism = (key, pts, th) => xGeo('xw|' + key, () => prismGeo(pts, th || 0.04, 0));
// a ring of small blocks in the xy plane (guard rings, ring pommels), radius 0.5
function xwRing() { return xBake('xwring', (B) => { const n = 12; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; B(GEO.box, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0, 0.12, 0.28, 0.12, 0, 0, a); } }); }
// a wrapped grip with ferrules, running down from y = 0.05
function xwGrip(p, c, gl, col, band) { p.add('cloth', GEO.cyl8, 0, 0.05 - gl / 2, 0, 0.068, gl, 0.068, col); for (let i = 0; i <= Math.round(gl / 0.07); i++) p.add('cloth', GEO.cyl8, 0, 0.05 - i * 0.07, 0, 0.076, 0.018, 0.076, shade(col, 0.75), 0, 0, i % 2 ? 0.25 : -0.25); if (band) for (const y of [0.04, 0.05 - gl]) p.add('metal', GEO.cyl8, 0, y, 0, 0.09, 0.03, 0.09, band); }
// a haft from y0 up to y1 with leather wraps
function xwHaft(p, y0, y1, r, col, wraps) { p.add('cloth', GEO.cyl8, 0, (y0 + y1) / 2, 0, r * 2, y1 - y0, r * 2, col); for (const [a, b, wc] of wraps || []) p.add('cloth', GEO.cyl8, 0, (a + b) / 2, 0, r * 2.25, b - a, r * 2.25, wc); }
const XWPN = {
  sword: {
    'Wyrmfang Blade'(p, c, w) {
      xwGrip(p, c, 0.3, '#3a2a22', c.gold);
      p.add('metal', xwBlade('wyrmfang', { y0: 0.11, L: 1.0, w0: 0.075, w1: 0.06, single: true, back: 0.45, curve: 0.05, tip: 0.18 }, 0.034), 0, 0, 0, 1, 1, 1, '#d8dde4');
      for (let i = 0; i < 9; i++) { const t = (i + 1) / 11, y = 0.18 + t * 1.0, x = -0.034 + 0.05 * t * t * 1.0 * 1.0; p.add('metal', GEO.cone4, x - 0.03, y, 0, 0.045, 0.1, 0.02, '#c8ced6', 0, 0, 1.0); }
      for (const s of [-1, 1]) { p.add('metal', xwPrism('wyrmwing', [[0, 0], [0.1, 0.02], [0.22, 0.1], [0.3, 0.2], [0.24, 0.12], [0.16, 0.08], [0.2, 0.16], [0.1, 0.06], [0.04, 0.05]], 0.05), 0, 0.08, 0, s, 1, 1, '#b89a5a'); }
      p.add('metal', GEO.fsph, 0, 0.09, 0, 0.13, 0.1, 0.1, '#8a6a3a');
      p.add('metal', GEO.cone4, 0, -0.33, 0, 0.12, 0.14, 0.12, '#b89a5a', Math.PI, 0, 0);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU; p.add('metal', GEO.cone4, Math.cos(a) * 0.05, -0.3, Math.sin(a) * 0.05, 0.025, 0.1, 0.025, '#e8e0cc', Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }
      xwGlow(w, GEO.fsph, '#ff7a3a', 0.08, 0.08, 0.08, 0, -0.29, 0);
      for (let i = 0; i < 5; i++) xwGlow(w, GEO.box, '#ff9a4a', 0.02, 0.07, 0.006, 0.012, 0.3 + i * 0.15, 0.018, 0, 0, (i % 2 ? 1 : -1) * 0.4);
    },
    'Templar Sword'(p, c, w) {
      xwGrip(p, c, 0.28, '#5a1e22', c.gold);
      p.add('metal', xwBlade('templar', { y0: 0.11, L: 1.0, w0: 0.085, w1: 0.065, tip: 0.2 }, 0.03), 0, 0, 0, 1, 1, 1, c.metal);
      for (const z of [0.017, -0.017]) p.add('metal', GEO.box, 0, 0.55, z, 0.026, 0.8, 0.008, c.gold);
      p.add('metal', GEO.box, 0, 0.09, 0, 0.5, 0.06, 0.08, c.gold);
      for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.27, 0.09, 0, 0.06, 0.1, 0.06, c.gold, 0, 0, -s * Math.PI / 2);
      p.add('metal', xwRing(), 0, 0.17, 0, 0.3, 0.3, 0.3, c.gold);
      p.add('metal', GEO.cyl8, 0, -0.3, 0, 0.2, 0.06, 0.2, c.gold, Math.PI / 2, 0, 0);
      for (const z of [0.032, -0.032]) { p.add('metal', GEO.box, 0, -0.3, z, 0.035, 0.12, 0.01, '#8a1e22'); p.add('metal', GEO.box, 0, -0.3, z, 0.12, 0.035, 0.01, '#8a1e22'); }
      xwGlow(w, GEO.fsph, '#ffe08a', 0.05, 0.05, 0.03, 0, 0.17, 0);
    },
    'Shotel'(p, c, w) {
      xwGrip(p, c, 0.26, '#6a4a30', null);
      p.add('metal', GEO.cyl8, 0, 0.08, 0, 0.11, 0.04, 0.11, c.dsteel);
      p.add('metal', xwBlade('shotel', { y0: 0.1, L: 0.92, w0: 0.03, w1: 0.03, curve: 0.42, tip: 0.1 }, 0.026), 0, 0, 0, 1, 1, 1, c.metal);
      p.add('metal', GEO.cone, 0, -0.24, 0, 0.1, 0.08, 0.1, c.dsteel, Math.PI, 0, 0);
    },
    'Gravebrand'(p, c, w) {
      xwGrip(p, c, 0.3, '#1e1a1a', '#4a4e58');
      p.add('metal', xwBlade('gravebrand', { y0: 0.11, L: 1.05, w0: 0.09, w1: 0.07, wave: 0.008, tip: 0.14 }, 0.036), 0, 0, 0, 1, 1, 1, '#3a3e48');
      for (let i = 0; i < 4; i++) p.add('metal', GEO.cone4, 0.085, 0.4 + i * 0.2, 0, 0.04, 0.06, 0.05, '#1a1a1e', 0, 0, Math.PI / 2); // chips in the edge
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.add('metal', GEO.cone4, s * (0.08 + i * 0.05), 0.06 - i * 0.03, 0, 0.035, 0.16, 0.035, '#d8ccb0', 0, 0, s * (1.9 + i * 0.25)); // a guard of ribs
      p.add('metal', GEO.box, 0, 0.09, 0, 0.2, 0.06, 0.08, '#4a4e58');
      p.add('metal', GEO.fhead, 0, -0.33, 0, 0.15, 0.16, 0.17, '#ddd2b6');
      p.add('metal', GEO.box, 0, -0.39, -0.06, 0.08, 0.04, 0.05, '#c8bca0');
      for (const s of [-1, 1]) xwGlow(w, GEO.sph, '#7aff9a', 0.035, 0.03, 0.02, s * 0.035, -0.32, -0.075);
      for (let i = 0; i < 6; i++) xwGlow(w, GEO.box, '#7aff9a', 0.018, 0.06, 0.006, 0, 0.28 + i * 0.14, 0.02, 0, 0, (i % 3 - 1) * 0.5);
    },
  },
  dagger: {
    'Sacrificial Knife'(p, c, w) {
      xwGrip(p, c, 0.18, c.gold, '#8a6a2a');
      p.add('metal', xwBlade('sacrif', { y0: 0.1, L: 0.36, w0: 0.035, w1: 0.03, leaf: 0.025, wave: 0.008, tip: 0.1 }, 0.03), 0, 0, 0, 1, 1, 1, '#2a2430');
      p.add('metal', GEO.box, 0, 0.08, 0, 0.16, 0.04, 0.06, '#8a6a2a');
      for (const s of [-1, 1]) p.add('metal', GEO.fsph, s * 0.09, 0.08, 0, 0.05, 0.05, 0.05, '#8a6a2a');
      p.add('metal', GEO.cone4, 0, -0.18, 0, 0.08, 0.12, 0.08, '#8a6a2a', Math.PI, 0, 0);
      xwGlow(w, GEO.ico, '#ff3a4a', 0.07, 0.07, 0.07, 0, -0.14, 0);
    },
    'Misericorde'(p, c, w) {
      xwGrip(p, c, 0.2, '#3a2a22', null);
      p.add('metal', xwPrism('miseri', [[-0.03, 0.1], [0.03, 0.1], [0.008, 0.56], [0, 0.6], [-0.008, 0.56]], 0.03), 0, 0, 0, 1, 1, 1, c.metal);
      p.add('metal', GEO.box, 0, 0.32, 0, 0.012, 0.4, 0.04, c.steel); // a stiff spine
      for (const y of [0.07, -0.18]) { p.add('metal', GEO.cyl8, 0, y, 0, 0.2, 0.035, 0.2, c.steel); p.add('metal', GEO.cyl8, 0, y, 0, 0.09, 0.05, 0.09, c.gold); }
    },
    'Karambit'(p, c, w) {
      xwGrip(p, c, 0.16, '#2a2a2e', c.dsteel);
      p.add('metal', xwBlade('karambit', { y0: 0.07, L: 0.26, w0: 0.03, w1: 0.03, single: true, back: 0.6, curve: -0.9, tip: 0.06 }, 0.026), 0, 0, 0, 1, 1, 1, c.metal);
      p.add('metal', xwRing(), 0, -0.17, 0, 0.12, 0.12, 0.2, c.dsteel);
      p.add('metal', GEO.box, 0, 0.06, 0, 0.08, 0.03, 0.05, c.dsteel);
    },
  },
  axe: {
    'Moonaxe'(p, c, w) {
      const H = 1.3, top = H - 0.15; xwHaft(p, -0.15, H - 0.05, 0.034, '#3a3448', [[-0.05, 0.3, '#2a2030']]);
      const g = xwPrism('moon', [[0.03, 0.08], [0.12, 0.1], [0.2, 0.18], [0.27, 0.32], [0.3, 0.4], [0.36, 0.3], [0.4, 0.16], [0.42, 0], [0.4, -0.16], [0.36, -0.3], [0.3, -0.4], [0.27, -0.32], [0.2, -0.18], [0.12, -0.1], [0.03, -0.08]], 0.04);
      for (const s of [-1, 1]) p.add('metal', g, 0, top, 0, s, 1, 1, '#d8e0f0');
      p.add('metal', GEO.cyl8, 0, top, 0, 0.14, 0.34, 0.14, '#5a5470');
      p.add('metal', GEO.cone4, 0, top + 0.26, 0, 0.06, 0.18, 0.06, '#d8e0f0');
      p.add('metal', GEO.cone4, 0, -0.22, 0, 0.08, 0.12, 0.08, '#5a5470', Math.PI, 0, 0);
      for (const s of [-1, 1]) xwGlow(w, GEO.cyl8, '#bfe0ff', 0.1, 0.01, 0.1, s * 0.26, top, 0.022, Math.PI / 2, 0, 0);
    },
    'Dane Axe'(p, c, w) {
      const H = 1.6, top = H - 0.18; xwHaft(p, -0.15, H - 0.08, 0.033, c.wood, [[-0.12, 0.2, c.leather], [0.55, 0.75, c.leather]]);
      p.add('metal', xwPrism('dane', [[0.03, 0.1], [0.18, 0.12], [0.34, 0.24], [0.38, 0.12], [0.38, -0.2], [0.3, -0.34], [0.22, -0.18], [0.1, -0.08], [0.03, -0.06]], 0.03), 0, top, 0, 1, 1, 1, c.metal);
      p.add('metal', GEO.box, 0.37, top - 0.04, 0, 0.02, 0.5, 0.036, '#eef2f6');
      p.add('metal', GEO.box, 0, top, 0, 0.1, 0.24, 0.09, c.steel);
      p.add('metal', GEO.cone4, 0, -0.22, 0, 0.07, 0.1, 0.07, c.steel, Math.PI, 0, 0);
    },
    'Bloodreaver'(p, c, w) {
      const H = 1.2, top = H - 0.15; xwHaft(p, -0.15, H - 0.05, 0.036, '#2a1a1a', [[-0.1, 0.25, '#5a1a1e']]);
      p.add('metal', xwPrism('reaver2', [[0.04, 0.12], [0.16, 0.2], [0.22, 0.16], [0.28, 0.28], [0.34, 0.18], [0.44, 0.24], [0.42, 0.08], [0.48, 0.0], [0.42, -0.08], [0.46, -0.24], [0.34, -0.18], [0.28, -0.28], [0.22, -0.16], [0.16, -0.2], [0.04, -0.12]], 0.045), 0, top, 0, 1, 1, 1, '#6a6e78');
      p.add('metal', GEO.box, 0, top, 0, 0.12, 0.34, 0.12, '#3a3a40');
      for (let i = 0; i < 3; i++) p.add('metal', GEO.cone4, -0.1 - i * 0.04, top + 0.1 - i * 0.1, 0, 0.05, 0.22 - i * 0.04, 0.05, '#3a3a40', 0, 0, Math.PI / 2 + 0.2 * (i - 1));
      p.add('metal', GEO.cone4, 0, top + 0.26, 0, 0.06, 0.18, 0.06, '#3a3a40');
      for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, 0.02, top - 0.24 - i * 0.07, 0.05, 0.05, 0.02, 0.03, '#4a4a50', 0, i % 2 ? Math.PI / 2 : 0, 0.3); // a hanging chain
      for (let i = 0; i < 3; i++) xwGlow(w, GEO.box, '#ff2a3a', 0.012, 0.08 + i * 0.03, 0.006, 0.36 + i * 0.02, top - 0.05 - i * 0.03, 0.025);
    },
  },
  hammer: {
    'Lucerne Hammer'(p, c, w) {
      const H = 1.9, t = H - 0.2; xwHaft(p, -0.15, t, 0.033, c.dwood, [[-0.1, 0.25, c.leather], [0.9, 1.05, c.leather]]);
      p.add('metal', GEO.box, 0.05, t, 0, 0.26, 0.18, 0.16, c.steel);
      for (const [y, z] of [[0.05, 0], [-0.04, 0.04], [-0.04, -0.04]]) p.add('metal', GEO.cone4, 0.24, t + y * 1.3, z * 1.3, 0.07, 0.16, 0.07, c.metal, 0, 0, -Math.PI / 2);
      p.add('metal', GEO.cone4, -0.28, t - 0.05, 0, 0.08, 0.44, 0.06, c.metal, 0, 0, Math.PI / 2 + 0.35); // the beak
      p.add('metal', GEO.cone4, 0, t + 0.3, 0, 0.07, 0.46, 0.07, c.metal);
      for (const s of [-1, 1]) p.add('metal', GEO.box, 0, t - 0.2, s * 0.04, 0.06, 0.3, 0.012, c.steel); // langets
      p.add('metal', GEO.cone4, 0, -0.22, 0, 0.07, 0.12, 0.07, c.steel, Math.PI, 0, 0);
    },
    'Anvil Hammer'(p, c, w) {
      const H = 1.4, t = H - 0.14; xwHaft(p, -0.15, t, 0.04, '#3e2c1e', [[-0.12, 0.25, c.leather]]);
      p.add('metal', GEO.box, 0, t, 0, 0.5, 0.26, 0.24, '#4a4e58');
      p.add('metal', GEO.box, 0, t + 0.15, 0, 0.62, 0.06, 0.28, '#3a3e48');
      p.add('metal', GEO.cone4, 0.42, t + 0.12, 0, 0.12, 0.3, 0.12, '#3a3e48', 0, Math.PI / 4, -Math.PI / 2);
      p.add('metal', GEO.box, -0.29, t, 0, 0.08, 0.3, 0.28, '#3a3e48');
      for (const x of [-0.16, 0.16]) p.add('metal', GEO.box, x, t, 0, 0.05, 0.28, 0.26, c.gold);
      xwGlow(w, GEO.box, '#ff8a2a', 0.18, 0.08, 0.25, 0, t - 0.03, 0);
      p.add('metal', GEO.cone4, 0, -0.22, 0, 0.09, 0.12, 0.09, '#3a3e48', Math.PI, 0, 0);
    },
    'Stormforge Maul'(p, c, w) {
      const H = 1.45, t = H - 0.14; xwHaft(p, -0.15, t, 0.04, '#2a2e3a', [[-0.12, 0.3, '#1e2230']]);
      p.add('metal', GEO.cyl8, 0, t, 0, 0.3, 0.6, 0.3, '#6a7484', 0, 0, Math.PI / 2);
      for (const s of [-1, 1]) p.add('metal', GEO.cyl8, s * 0.31, t, 0, 0.34, 0.04, 0.34, '#c88a4a', 0, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, -0.2 + i * 0.1, t, 0, 0.32, 0.025, 0.32, '#c88a4a', 0, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; xwGlow(w, GEO.box, '#a8e0ff', 0.48, 0.015, 0.015, 0, t + Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0, 0, (i % 2 ? 1 : -1) * 0.12); }
      p.add('metal', GEO.cone4, 0, t + 0.2, 0, 0.08, 0.16, 0.08, '#6a7484');
    },
  },
  spear: {
    'Ranseur'(p, c, w) {
      const t = 1.9; xwHaft(p, -0.3, t, 0.03, c.wood, [[0.7, 1.0, c.leather]]);
      p.add('metal', GEO.cyl8, 0, t - 0.04, 0, 0.08, 0.14, 0.08, c.steel);
      p.add('metal', xwBlade('ranseur', { y0: 0, L: 0.36, w0: 0.03, w1: 0.022, tip: 0.12 }, 0.03), 0, t, 0, 1, 1, 1, c.metal);
      for (const s of [-1, 1]) curveAdd(p, 'metal', [[0, t + 0.02, 0], [s * 0.1, t + 0.06, 0], [s * 0.16, t + 0.16, 0], [s * 0.15, t + 0.28, 0]], 0.022, 0.008, c.metal);
    },
    'Wyrmtongue Spear'(p, c, w) {
      const t = 1.9; xwHaft(p, -0.3, t, 0.03, '#4a2a22', [[0.75, 1.0, '#2a1a16']]);
      p.add('metal', xwBlade('wyrmtongue', { y0: 0, L: 0.48, w0: 0.04, w1: 0.03, leaf: 0.03, wave: 0.014, tip: 0.12 }, 0.03), 0, t, 0, 1, 1, 1, '#d8c8b0');
      p.add('metal', GEO.cyl8, 0, t - 0.06, 0, 0.09, 0.16, 0.09, c.gold);
      for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.07, t - 0.02, 0, 0.04, 0.16, 0.03, c.gold, 0, 0, -s * 2.4);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; p.add('cloth', GEO.cone3, Math.cos(a) * 0.05, t - 0.26, Math.sin(a) * 0.05, 0.05, 0.32, 0.05, '#b02a24', Math.PI + Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2); }
      xwGlow(w, GEO.box, '#ff8a3a', 0.012, 0.32, 0.006, 0, t + 0.24, 0.018);
    },
    'Bardiche'(p, c, w) {
      const t = 1.95; xwHaft(p, -0.3, t - 0.1, 0.032, c.dwood, [[0.7, 0.95, c.leather]]);
      p.add('metal', xwPrism('bardiche', [[0.03, -0.32], [0.12, -0.36], [0.24, -0.2], [0.3, 0.05], [0.28, 0.3], [0.18, 0.5], [0.1, 0.44], [0.12, 0.3], [0.03, 0.1]], 0.035), 0, t - 0.15, 0, 1, 1, 1, c.metal);
      p.add('metal', GEO.box, 0.28, t - 0.05, 0, 0.02, 0.6, 0.038, '#eef2f6', 0, 0, 0.1);
      for (const y of [-0.42, 0.0]) p.add('metal', GEO.cyl8, 0, t - 0.15 + y, 0, 0.085, 0.08, 0.085, c.steel);
    },
  },
  staff: {
    'Serpent Staff'(p, c, w) {
      const t = 1.55; p.add('cloth', GEO.cyl8, 0, (t - 0.3) / 2 - 0.15, 0, 0.12, t + 0.3, 0.12, c.dwood);
      const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = u * TAU * 2.5; pts.push([Math.cos(a) * 0.085, 0.15 + u * (t - 0.05), Math.sin(a) * 0.085]); }
      curveAdd(p, 'cloth', pts, 0.022, 0.04, '#3a7a4a');
      p.add('cloth', GEO.fsph, 0, t + 0.12, 0, 0.16, 0.12, 0.24, '#3a7a4a', 0.5, 0, 0);
      p.add('cloth', GEO.cone4, 0, t + 0.1, -0.14, 0.12, 0.14, 0.06, '#2a6a3a', -Math.PI / 2 + 0.4, 0, 0);
      for (const s of [-1, 1]) { xwGlow(w, GEO.sph, '#ffd040', 0.03, 0.03, 0.02, s * 0.06, t + 0.16, -0.08); p.add('metal', GEO.cone4, s * 0.04, t + 0.05, -0.1, 0.015, 0.06, 0.015, '#f2ecdc', Math.PI, 0, 0); }
      w.userData.orb = mkMesh(GEO.ico, 0xffffff, 0.22, 0.22, 0.22, 0, t + 0.0, -0.2, null, '#7aff9a'); w.add(w.userData.orb);
    },
    'Lantern Staff'(p, c, w) {
      const t = 1.55; p.add('cloth', GEO.cyl8, 0, (t - 0.3) / 2 - 0.15 + 0.05, 0, 0.12, t + 0.4, 0.12, c.wood);
      curveAdd(p, 'cloth', [[0, t + 0.1, 0], [0.04, t + 0.3, 0], [0.16, t + 0.4, 0], [0.28, t + 0.34, 0], [0.32, t + 0.22, 0]], 0.04, 0.03, c.wood);
      p.add('metal', GEO.cyl8, 0.32, t + 0.12, 0, 0.01, 0.16, 0.01, '#3a3a3e');
      const ly = t - 0.06;
      p.add('metal', GEO.cone4, 0.32, ly + 0.14, 0, 0.18, 0.08, 0.18, '#3a3a3e', 0, Math.PI / 4, 0);
      p.add('metal', GEO.box, 0.32, ly - 0.12, 0, 0.16, 0.03, 0.16, '#3a3a3e');
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add('metal', GEO.box, 0.32 + x * 0.07, ly, z * 0.07, 0.02, 0.24, 0.02, '#3a3a3e');
      const glass = mkMesh(GEO.box, '#ffe8a0', 0.13, 0.22, 0.13, 0.32, ly, 0); glass.material.transparent = true; glass.material.opacity = 0.35; glass.material.depthWrite = false; w.add(glass);
      w.userData.orb = mkMesh(GEO.ico, 0xffffff, 0.24, 0.24, 0.24, 0.32, ly, 0, null, '#ffc860'); w.add(w.userData.orb);
      for (let i = 0; i < 3; i++) p.add('metal', GEO.cyl8, 0, 0.6 + i * 0.12, 0, 0.08, 0.02, 0.08, c.gold);
    },
    'Antler Staff'(p, c, w) {
      const t = 1.55; curveAdd(p, 'cloth', [[0, -0.3, 0], [0.02, 0.4, 0.01], [-0.02, 1.0, 0], [0.01, t, 0]], 0.04, 0.034, '#7a6a52');
      const bone = '#e0d4b8';
      for (const s of [-1, 1]) {
        const b = [[0, t, 0], [s * 0.1, t + 0.14, 0.02], [s * 0.2, t + 0.32, 0], [s * 0.22, t + 0.5, -0.02]];
        curveAdd(p, 'cloth', b, 0.03, 0.016, bone);
        segAdd(p, 'cloth', b[1], [s * 0.24, t + 0.2, -0.04], 0.016, bone, GEO.limb);
        segAdd(p, 'cloth', b[2], [s * 0.34, t + 0.42, 0.03], 0.014, bone, GEO.limb);
      }
      for (let i = 0; i < 3; i++) xwGlow(w, xgCrystal(), '#9affd8', 0.06, 0.18, 0.06, (i - 1) * 0.06, t + 0.12 + (i % 2) * 0.06, 0.01, 0, 0, (i - 1) * 0.4);
      for (let i = 0; i < 4; i++) p.add('cloth', GEO.cone3, 0.06, t - 0.1 - i * 0.05, 0.05, 0.04, 0.14, 0.02, i % 2 ? '#a83030' : '#d8c890', Math.PI, 0, 0.3);
      w.userData.orb = mkMesh(GEO.ico, 0xffffff, 0.2, 0.2, 0.2, 0, t + 0.36, 0, null, '#9affd8'); w.add(w.userData.orb);
    },
  },
  greatsword: {
    'Cathedral Blade'(p, c, w) {
      p.add('cloth', GEO.cyl8, 0, 0.02, 0, 0.075, 0.5, 0.075, '#3a1a1e');
      for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, 0, -0.19 + i * 0.1, 0, 0.088, 0.024, 0.088, c.gold);
      p.add('metal', GEO.fsph2, 0, -0.32, 0, 0.18, 0.2, 0.18, c.gold); p.add('metal', GEO.cone4, 0, -0.46, 0, 0.08, 0.14, 0.08, c.gold, Math.PI, 0, 0);
      p.add('metal', xwBlade('cathedral', { y0: 0.38, L: 1.66, w0: 0.14, w1: 0.11, tip: 0.3 }, 0.045), 0, 0, 0, 1, 1, 1, c.metal);
      for (const z of [0.024, -0.024]) p.add('metal', GEO.box, 0, 1.1, z, 0.06, 1.2, 0.01, c.dsteel);
      p.add('metal', GEO.box, 0, 0.32, 0, 0.8, 0.09, 0.14, c.gold);
      for (const s of [-1, 1]) { p.add('metal', GEO.cone4, s * 0.42, 0.42, 0, 0.08, 0.3, 0.08, c.gold); p.add('metal', GEO.cone4, s * 0.26, 0.4, 0, 0.06, 0.2, 0.06, c.gold); p.add('metal', GEO.fsph, s * 0.42, 0.3, 0, 0.1, 0.1, 0.1, c.gold); }
      p.add('metal', GEO.cyl8, 0, 0.36, 0, 0.24, 0.16, 0.24, c.gold, Math.PI / 2, 0, 0);
      xwGlow(w, GEO.cyl8, '#ffd8f0', 0.17, 0.02, 0.17, 0, 0.36, -0.07, Math.PI / 2, 0, 0);
      for (let i = 0; i < 6; i++) xwGlow(w, GEO.box, '#ffe8a8', 0.025, 0.07, 0.006, 0, 0.6 + i * 0.2, 0.03, 0, 0, (i % 2 ? 1 : -1) * 0.5);
    },
    'Sunderer'(p, c, w) {
      p.add('cloth', GEO.cyl8, 0, 0.02, 0, 0.08, 0.5, 0.08, '#2a2420');
      for (let i = 0; i < 5; i++) p.add('metal', GEO.cyl8, 0, -0.19 + i * 0.1, 0, 0.09, 0.024, 0.09, '#4a4e58');
      p.add('metal', GEO.box, 0, -0.3, 0, 0.16, 0.14, 0.16, '#4a4e58', 0, Math.PI / 4, 0);
      p.add('metal', xwPrism('sunder', [[-0.15, 0.36], [0.15, 0.36], [0.16, 1.2], [0.11, 1.32], [0.14, 1.42], [0.04, 1.56], [0.0, 1.46], [-0.06, 1.62], [-0.12, 1.4], [-0.16, 1.3]], 0.05), 0, 0, 0, 1, 1, 1, '#7c848e');
      p.add('metal', GEO.box, 0, 0.31, 0, 0.6, 0.12, 0.16, '#3a3e48');
      for (const s of [-1, 1]) p.add('metal', GEO.cone4, s * 0.34, 0.31, 0, 0.12, 0.2, 0.12, '#3a3e48', 0, 0, -s * Math.PI / 2);
      for (let i = 0; i < 7; i++) p.add('metal', GEO.cyl8, 0, 0.5 + i * 0.065, 0, 0.36, 0.035, 0.1, '#4a4a50', 0, 0, 0.35 * (i % 2 ? 1 : -1)); // chains wound round the blade
      for (const [x, y, l, a] of [[0.02, 0.95, 0.4, 0.2], [-0.05, 1.25, 0.3, -0.5], [0.06, 0.75, 0.2, 0.9]]) xwGlow(w, GEO.box, '#c8a8ff', 0.014, l, 0.006, x, y, 0.028, 0, 0, a);
    },
  },
};
// ----- the variants, appended so saved weapons keep their kind -----
const XWVAR = {
  sword: [['Wyrmfang Blade', 1, '#f0f0f0', 1.08], ['Templar Sword', 1, '#f4f4f4', 1.04], ['Shotel', 1, '#eef0f4', 1.0], ['Gravebrand', 1, '#e8e8ec', 1.1]],
  dagger: [['Sacrificial Knife', 1, '#f0f0f0', 1.04], ['Misericorde', 1, '#f2f4f6', 1.02], ['Karambit', 1, '#eef0f2', 1.0]],
  axe: [['Moonaxe', 1, '#f2f4fa', 1.06], ['Dane Axe', 1, '#f0f2f4', 1.12], ['Bloodreaver', 1, '#f0e8e8', 1.1]],
  hammer: [['Lucerne Hammer', 1, '#f0f2f4', 1.08], ['Anvil Hammer', 1, '#f0f0f0', 1.18], ['Stormforge Maul', 1, '#eef2f8', 1.12]],
  spear: [['Ranseur', 1, '#f0f2f4', 1.04], ['Wyrmtongue Spear', 1, '#f4f0ec', 1.08], ['Bardiche', 1, '#f0f2f4', 1.12]],
  staff: [['Serpent Staff', 1, '#f0f4f0', 1.06], ['Lantern Staff', 1, '#f8f4ec', 1.02], ['Antler Staff', 1, '#f4f2ec', 1.04]],
  greatsword: [['Cathedral Blade', 1, '#f4f4f6', 1.12], ['Sunderer', 1, '#ececf0', 1.14]],
};
// classes keep the favourites they always had: they are counted over the original lists
const XW_N0 = {}; for (const t in WVAR) XW_N0[t] = WVAR[t].length;
for (const t in XWVAR) if (WVAR[t]) for (const v of XWVAR[t]) if (!WVAR[t].some((q) => q[0] === v[0])) WVAR[t].push(v);
{
  const cv0 = classVariants;
  classVariants = function (cls) { const v = WVAR[cls.weapon], n0 = XW_N0[cls.weapon]; if (!v || !n0 || v.length === n0) return cv0(cls); const out = []; for (let k = 0; k < Math.min(3, n0); k++) out.push((cls.i * 2 + k * 2 + 1) % n0); return Array.from(new Set(out)); };
}
// ----- build: the new names are sculpted here; everything else goes on down the chain -----
{
  const wm = weaponMesh;
  weaponMesh = function (type, mats, glow, vr) {
    const name = vr && vr[0], f = name && XWPN[type] && XWPN[type][name];
    if (!f) return wm(type, mats, glow, vr);
    let w = null, kit = null;
    try {
      w = new THREE.Group(); kit = newKit(mats || []);
      const p = Parts(kit), c = XW_COL(); c.gem = glow || '#9ad8ff';
      w.userData = { type, hold: WHOLD[type] || null, style: name, glows: [] };
      f(p, c, w); p.into(w);
    } catch (e) { if (G.dbg) console.log('xw err', name, e.message); return wm(type, mats, glow, vr); }
    if (vr[1] && vr[1] !== 1) { const k = vr[1] > 1 ? 1 + (vr[1] - 1) * 0.35 : 1 - (1 - vr[1]) * 0.4; w.scale.x *= k; w.scale.z *= k; }
    if (vr[2] && kit.sm.metal && kit.sm.metal.color && kit.sm.metal.color.setHex) { const a = hexInt(vr[2]), b = vr[4] ? hexInt(vr[4]) : a, t = vr[4] ? 0.32 : 0; const ch = (sh) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t); kit.sm.metal.color.setHex((ch(16) << 16) | (ch(8) << 8) | ch(0)); }
    if (vr[4] && vr[5]) try { weaponOrnament(w, type, vr[4], vr[5]); } catch (e) {}
    return w;
  };
}
