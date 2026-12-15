// ---------- sculpted, painted faces: one shell per head, with a face texture drawn for each character ----------
const FACE_LOOKS = {
  human: {},
  elf: { eyeW: 0.092, eyeH: 0.03, tilt: 0.2, noseW: 0.78, noseOut: 0.058, browT: 0.7, mouthW: 0.1, iris: ['#3a9a6a', '#5a8ad0', '#b08ad8', '#c8a84a'], blush: 0.06 },
  dwarf: { noseW: 1.45, noseOut: 0.085, browT: 1.7, browR: 0.03, eyeH: 0.03, ruddy: 0.22, stubble: 0 },
  orc: { noseW: 1.55, noseOut: 0.04, noseLen: 0.8, browT: 1.6, browR: 0.042, eyeH: 0.028, eyeW: 0.08, mouthW: 0.15, lip: 0.5, sclera: '#d8c890', iris: ['#c8a020', '#b84a20', '#8a2a1a'], blush: 0, paint: 0.5, rough: 1 },
  goblin: { noseW: 1.2, noseOut: 0.12, noseLen: 1.25, eyeW: 0.1, eyeH: 0.05, browT: 0.6, mouthW: 0.16, lip: 0.4, sclera: '#e8e0a0', iris: ['#e0c020', '#a0d020', '#e07a20'], blush: 0, rough: 1, paint: 0.3 },
  gnome: { noseW: 1.3, noseOut: 0.09, eyeW: 0.1, eyeH: 0.048, browT: 1.2, ruddy: 0.18, iris: ['#3a8ad0', '#5aa04a', '#8a5a2a', '#9a6ad0'] },
  halfling: { noseW: 1.1, noseOut: 0.055, eyeW: 0.09, eyeH: 0.042, ruddy: 0.14, freck: 0.6 },
  tiefling: { tilt: 0.14, eyeH: 0.032, browT: 1.1, browR: 0.03, sclera: '#1a1014', iris: ['#ffb020', '#ff5a3a', '#e0e040'], glowEye: 0.5, blush: 0, ridges: 1 },
  fey: { eyeW: 0.1, eyeH: 0.046, tilt: 0.16, noseW: 0.7, noseOut: 0.05, browT: 0.5, iris: ['#a0e8ff', '#e8a0ff', '#a0ffb8'], glitter: 1, blush: 0.05 },
  giant: { noseW: 1.3, noseOut: 0.075, browT: 1.5, browR: 0.036, eyeW: 0.078, eyeH: 0.03, mouthW: 0.13, iris: ['#8a9aa8', '#5a6a7a', '#6a5a3a'], markings: 1, blush: 0 },
  undead: { skull: 1, noseOut: 0.0, browR: 0.03, blush: 0, eyeW: 0.1, eyeH: 0.07, browT: 0 },
  crystal: { noseOut: 0.03, noseW: 0.8, browT: 0, facets: 1, sclera: '#c8f0ff', iris: ['#ffffff'], blush: 0, lip: 0.2, glowEye: 1 },
  drake: { snout: { len: 0.32, w: 0.16, h: 0.12, y: -0.1 }, noseOut: 0, browT: 0, browR: 0.04, eyeX: 0.15, eyeY: 0.07, eyeW: 0.075, eyeH: 0.04, tilt: 0.32, slit: 1, noScl: 1, iris: ['#ffb020', '#d0e020', '#ff6a20', '#40d0c0'], scales: 1, blush: 0 },
  beast: { snout: { len: 0.25, w: 0.14, h: 0.11, y: -0.11 }, noseOut: 0, browT: 0, eyeX: 0.13, eyeY: 0.06, eyeW: 0.082, eyeH: 0.046, tilt: 0.24, slit: 0.5, noScl: 1, iris: ['#e0a020', '#7ac040', '#4aa0d0', '#d07a20'], furry: 1, blush: 0 },
};
function faceParams(look) {
  return Object.assign({ eyeX: 0.108, eyeY: 0.035, eyeW: 0.096, eyeH: 0.042, tilt: 0.04, browY: 0.1, browT: 1, browR: 0.02, noseW: 1, noseLen: 1, noseOut: 0.066, mouthY: -0.168, mouthW: 0.115, lip: 1, sclera: '#ece6dc', iris: ['#5a3a1e', '#3a5a8a', '#4a6a3a', '#6a6a6a', '#7a5a2a', '#2a4a6a'], blush: 0.1, snout: null }, FACE_LOOKS[look] || {});
}
const FACE_Y0 = -0.36, FACE_Y1 = 0.27;
function faceBase(x, y, b) { // the front of the old head: skull ellipsoid joined smoothly to the jaw
  const a = 1 - (x / (0.26 * b)) ** 2 - (y / (0.29 * b)) ** 2, zh = a > 0 ? 0.27 * b * Math.sqrt(a) : 0;
  const j = 1 - (x / (0.2 * b)) ** 2 - ((y + 0.18) / 0.15) ** 2, zj = j > 0 ? 0.04 + 0.21 * Math.sqrt(j) : 0;
  return 0.5 * (zh + zj + Math.sqrt((zh - zj) * (zh - zj) + 0.0006));
}
function faceHeight(x, y, P, b, flat) {
  let h = faceBase(x, y, b);
  const g = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / (sx * sx) - (dy * dy) / (sy * sy));
  const ax = Math.abs(x);
  // brow ridge, eye sockets, cheekbones, chin
  h += P.browR * g(0, y - P.browY, 1, 0.024) * clamp(1.15 - ax / 0.2, 0, 1) * (0.75 + 0.25 * clamp(ax / 0.06, 0, 1));
  h -= 0.014 * g(ax - P.eyeX, y - P.eyeY, 0.05, 0.03);
  h += 0.006 * g(ax - P.eyeX, y - P.eyeY, 0.028, 0.016);
  h += 0.008 * g(ax - 0.15, y + 0.04, 0.05, 0.04);
  h += 0.01 * g(x, y + 0.275, 0.07, 0.03);
  if (P.snout) {
    const s = P.snout, dy = y - s.y, hh = dy > 0 ? s.h * 1.25 : s.h, q = 1 - Math.pow(Math.abs(x) / s.w, 2.6) - Math.pow(Math.abs(dy) / hh, 2.2);
    if (q > 0) { const k = clamp(q / 0.8, 0, 1); h += s.len * (k * k * (3 - 2 * k)) * (1 - 0.3 * clamp(dy / hh, 0, 1)); }
    h += 0.035 * g(x, y - (s.y + s.h + 0.02), 0.07, 0.06); // bridge blending the muzzle into the brow
  } else {
    // nose: a ridge that grows from the brow to the tip, with wings
    const top = P.browY - 0.015, tip = -0.075 - 0.02 * (P.noseLen - 1), out = flat ? Math.min(P.noseOut, 0.045) : P.noseOut;
    if (out > 0) {
      const t = clamp((top - y) / (top - tip), 0, 1), amp = y >= tip ? Math.pow(t, 1.4) : Math.exp(-Math.pow((y - tip) / 0.02, 2));
      h += out * amp * g(x, 0, (0.017 + 0.02 * t) * P.noseW, 1);
      h += out * 0.3 * g(ax - 0.03 * P.noseW, y - (tip + 0.004), 0.016 * P.noseW, 0.016);
    }
    // lips
    h += 0.011 * P.lip * g(0, y - (P.mouthY + 0.012), 1, 0.012) * clamp(1.2 - ax / (P.mouthW * 0.55), 0, 1);
    h += 0.013 * P.lip * g(0, y - (P.mouthY - 0.016), 1, 0.014) * clamp(1.2 - ax / (P.mouthW * 0.5), 0, 1);
    h -= 0.006 * g(0, y - P.mouthY, 1, 0.005) * clamp(1.2 - ax / (P.mouthW * 0.55), 0, 1);
  }
  return h + 0.005;
}
const FACE_GEO = {};
function faceGeo(look, b, flat) {
  const key = look + '|' + b + '|' + (flat ? 1 : 0);
  if (FACE_GEO[key]) return FACE_GEO[key];
  const P = faceParams(look), W = 0.25 * b, nx = P.snout ? 44 : 34, ny = P.snout ? 48 : 40;
  const pos = [], nor = [], uv = [], idx = [], inside = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    let x = -W + (2 * W * i) / nx, y = FACE_Y0 + ((FACE_Y1 - FACE_Y0) * j) / ny, ok = faceBase(x, y, b) > 0.045;
    inside.push(ok);
    for (let k = 0; k < 24 && faceBase(x, y, b) <= 0.045; k++) { x *= 0.93; y = -0.03 + (y + 0.03) * 0.93; } // pull stray rim vertices back onto the head
    const h = faceHeight(x, y, P, b, flat), e = 0.004;
    const hx = (faceHeight(x + e, y, P, b, flat) - faceHeight(x - e, y, P, b, flat)) / (2 * e), hy = (faceHeight(x, y + e, P, b, flat) - faceHeight(x, y - e, P, b, flat)) / (2 * e);
    const l = Math.hypot(hx, hy, 1);
    pos.push(x, y, -h); nor.push(-hx / l, -hy / l, -1 / l); uv.push((x + W) / (2 * W), (y - FACE_Y0) / (FACE_Y1 - FACE_Y0));
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, c = a + 1, d = a + nx + 1, f = d + 1;
    if (!(inside[a] || inside[c] || inside[d] || inside[f])) continue;
    idx.push(a, d, c, c, d, f);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  if (g.setIndex) g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return (FACE_GEO[key] = g);
}
function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); const f = (i) => Math.round(clamp(A[i] * (1 - t) + B[i] * t, 0, 1) * 255).toString(16).padStart(2, '0'); return '#' + f(0) + f(1) + f(2); }
// paint a face. c: 2d context; S: size; o: model options; returns nothing. em: optional emissive context (glowing eyes)
function paintFace(c, S, o, look, b, em) {
  const P = faceParams(look), W = 0.25 * b, rng = new RNG(hashStr('face|' + (o.name || '') + o.skin + (o.hair || '') + (o.cloth || '')));
  const X = (x) => ((x + W) / (2 * W)) * S, Y = (y) => (1 - (y - FACE_Y0) / (FACE_Y1 - FACE_Y0)) * S, kx = S / (2 * W), ky = S / (FACE_Y1 - FACE_Y0);
  const skin = o.skin, hair = o.hair || shade(skin, 0.45), dk = shade(skin, 0.62), dk2 = shade(skin, 0.4), lt = shade(skin, 1.18);
  const blob = (x, y, rx, ry, col, a) => { c.save(); c.translate(X(x), Y(y)); c.scale(rx * kx, ry * ky); const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 1, 0, 6.3); c.fill(); c.restore(); };
  const line = (pts, col, w, a) => { c.save(); c.globalAlpha = a === undefined ? 1 : a; c.strokeStyle = col; c.lineWidth = w * S / 256; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])))); c.stroke(); c.restore(); };
  c.fillStyle = shade(skin, 0.97); c.fillRect(0, 0, S, S);
  // ----- skin character -----
  if (P.scales) {
    c.save(); c.strokeStyle = dk; c.lineWidth = S / 200;
    for (let r = 0; r < 30; r++) for (let q = 0; q < 22; q++) { const px = (q + (r % 2) * 0.5) * S / 20, py = r * S / 28; c.globalAlpha = 0.34 + rng.next() * 0.2; c.beginPath(); c.arc(px, py, S / 34, 0.15, Math.PI - 0.15); c.stroke(); if (rng.chance(0.12)) { c.globalAlpha = 0.14; c.fillStyle = rng.chance(0.5) ? lt : dk; c.beginPath(); c.arc(px, py, S / 36, 0, 6.3); c.fill(); } }
    c.restore();
    blob(0, -0.26, 0.2, 0.12, lt, 0.4); // pale throat and under-jaw
    blob(0, 0.2, 0.2, 0.08, dk, 0.35);
  }
  if (P.furry) {
    c.save(); c.lineCap = 'round';
    for (let i = 0; i < 1500; i++) { const x = rng.range(-W, W), y = rng.range(FACE_Y0, FACE_Y1), a = Math.atan2(y - 0.02, x) + rng.range(-0.3, 0.3), l = rng.range(0.012, 0.03); c.globalAlpha = rng.range(0.14, 0.38); c.strokeStyle = rng.chance(0.5) ? dk : lt; c.lineWidth = S / 220; c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x + Math.cos(a) * l), Y(y + Math.sin(a) * l)); c.stroke(); }
    c.restore();
    const s = P.snout; blob(0, s.y - 0.03, s.w * 1.25, s.h * 1.4, lt, 0.55); blob(0, -0.3, 0.16, 0.08, lt, 0.5);
    if (rng.chance(0.6)) { const mc = dk2; for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) line([[sx * 0.2, 0.0 - i * 0.045], [sx * 0.15, -0.012 - i * 0.045]], mc, 5, 0.5); line([[0, 0.25], [0, 0.13]], mc, 9, 0.35); }
  }
  if (P.rough) for (let i = 0; i < 40; i++) blob(rng.range(-W, W), rng.range(FACE_Y0, FACE_Y1), rng.range(0.01, 0.03), rng.range(0.01, 0.03), rng.chance(0.5) ? dk : lt, 0.18);
  if (P.facets) { c.save(); c.globalAlpha = 0.5; for (let i = 0; i < 26; i++) { const x = rng.range(-W, W), y = rng.range(FACE_Y0, FACE_Y1); c.fillStyle = rng.chance(0.5) ? lt : dk; c.globalAlpha = rng.range(0.1, 0.3); c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x + rng.range(-0.08, 0.08)), Y(y + rng.range(0.02, 0.1))); c.lineTo(X(x + rng.range(-0.08, 0.08)), Y(y - rng.range(0.02, 0.1))); c.fill(); } c.restore(); }
  // ----- soft modelling: sockets, cheeks, forehead, jaw -----
  for (const sx of [-1, 1]) {
    blob(sx * P.eyeX, P.eyeY + 0.008, P.eyeW * 0.95, 0.05, dk2, P.skull ? 0 : 0.42);
    if (P.blush) blob(sx * 0.14, -0.07, 0.07, 0.05, '#c05040', P.blush + (P.ruddy || 0) * 0.5);
    blob(sx * 0.2, -0.2, 0.07, 0.12, dk2, 0.3);
  }
  blob(0, 0.19, 0.16, 0.07, lt, 0.2);
  if (P.ruddy) blob(0, -0.07, 0.05 * P.noseW, 0.045, '#c04a3a', P.ruddy);
  if (!P.snout && !P.skull) {
    const tip = -0.075 - 0.02 * (P.noseLen - 1);
    line([[0, P.browY - 0.03], [0, tip + 0.012]], lt, 5, 0.22); // lit bridge
    for (const sx of [-1, 1]) { line([[sx * 0.022 * P.noseW, P.browY - 0.03], [sx * 0.03 * P.noseW, tip + 0.02], [sx * 0.045 * P.noseW, tip - 0.004]], dk2, 3.5, 0.3); blob(sx * 0.026 * P.noseW, tip - 0.012, 0.014 * P.noseW, 0.009, '#1a0e0c', 0.8); }
    blob(0, tip - 0.03, 0.05 * P.noseW, 0.016, dk2, 0.3);
    blob(0, tip + 0.012, 0.016, 0.012, '#ffffff', 0.16);
  }
  if (P.ridges) for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) line([[sx * 0.03, 0.15 + i * 0.03], [sx * 0.11, 0.19 + i * 0.03]], dk2, 3, 0.35);
  if (P.markings) { const mc = mixHex(skin, '#2a3a5a', 0.6); for (const sx of [-1, 1]) { line([[sx * 0.17, 0.02], [sx * 0.13, -0.1], [sx * 0.15, -0.2]], mc, 4, 0.5); line([[sx * 0.04, 0.2], [sx * 0.08, 0.14]], mc, 4, 0.5); } line([[0, 0.24], [0, 0.15]], mc, 4, 0.5); }
  if (P.glitter) for (let i = 0; i < 60; i++) { const x = rng.range(-0.2, 0.2), y = rng.range(-0.12, 0.02); blob(x, y, 0.005, 0.005, '#ffffff', 0.5); }
  if (P.freck && rng.chance(P.freck)) for (let i = 0; i < 46; i++) blob(rng.range(-0.17, 0.17), rng.range(-0.09, 0.0), 0.005, 0.004, mixHex(skin, '#6a3a1a', 0.7), 0.5);
  // ----- eyes -----
  const iris = o.eye || P.iris[rng.int(0, P.iris.length - 1)], glow = !!o.eye || !!P.glowEye;
  const eye = (cc, sx, emit) => {
    const cx = X(sx * P.eyeX), cy = Y(P.eyeY), w = P.eyeW * kx * 0.5, h = P.eyeH * ky * 0.5, tl = -sx * P.tilt;
    cc.save(); cc.translate(cx, cy); cc.rotate(tl);
    const almond = () => { cc.beginPath(); cc.moveTo(-w, h * 0.15); cc.quadraticCurveTo(0, -h * 1.5, w, h * 0.05 * (sx > 0 ? 1 : 1)); cc.quadraticCurveTo(0, h * 1.25, -w, h * 0.15); cc.closePath(); };
    if (P.skull) {
      if (!emit) { cc.fillStyle = '#0a0808'; cc.beginPath(); cc.ellipse(0, 0, w * 1.05, h * 1.05, 0, 0, 6.3); cc.fill(); }
      const gr = cc.createRadialGradient(0, 0, 0, 0, 0, h * 0.55); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, iris || '#7affc8'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cc.fillStyle = gr; cc.beginPath(); cc.arc(0, 0, h * 0.55, 0, 6.3); cc.fill();
      cc.restore(); return;
    }
    cc.save(); almond(); cc.clip();
    if (!emit) { const sg = cc.createLinearGradient(0, -h, 0, h); const sc = P.noScl ? shade(iris, 0.55) : P.sclera; sg.addColorStop(0, shade(sc, 0.62)); sg.addColorStop(0.45, sc); sg.addColorStop(1, shade(sc, 0.85)); cc.fillStyle = sg; cc.fillRect(-w, -h * 1.6, w * 2, h * 3.2); }
    const r = P.noScl ? h * 1.25 : h * 0.98, ig = cc.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    ig.addColorStop(0, shade(iris, 1.5)); ig.addColorStop(0.55, iris); ig.addColorStop(0.9, shade(iris, 0.45)); ig.addColorStop(1, shade(iris, 0.25));
    cc.fillStyle = ig; cc.beginPath(); cc.arc(0, -h * 0.05, r, 0, 6.3); cc.fill();
    if (!emit) {
      cc.fillStyle = '#060404'; cc.beginPath();
      if (P.slit) cc.ellipse(0, -h * 0.05, r * (P.slit >= 1 ? 0.16 : 0.3), r * 0.82, 0, 0, 6.3); else cc.arc(0, -h * 0.05, r * (glow ? 0.3 : 0.42), 0, 6.3);
      cc.fill();
      cc.fillStyle = 'rgba(255,255,255,0.85)'; cc.beginPath(); cc.arc(-r * 0.32, -h * 0.4, Math.max(1, r * 0.17), 0, 6.3); cc.fill();
      cc.fillStyle = 'rgba(0,0,0,0.28)'; cc.fillRect(-w, -h * 1.6, w * 2, h * 0.95); // lid shadow
    }
    cc.restore();
    if (!emit) {
      cc.lineCap = 'round'; cc.strokeStyle = P.noScl ? '#140c08' : '#1c120e'; cc.lineWidth = Math.max(1.2, S / 105);
      cc.beginPath(); cc.moveTo(-w * 1.04, h * 0.18); cc.quadraticCurveTo(0, -h * 1.55, w * 1.06, h * 0.02); cc.stroke(); // upper lid and lashes
      cc.globalAlpha = 0.45; cc.lineWidth = Math.max(0.8, S / 240); cc.beginPath(); cc.moveTo(-w, h * 0.15); cc.quadraticCurveTo(0, h * 1.25, w, h * 0.05); cc.stroke();
      cc.globalAlpha = 0.3; cc.strokeStyle = dk2; cc.lineWidth = Math.max(1, S / 170); cc.beginPath(); cc.moveTo(-w * 0.95, -h * 0.7); cc.quadraticCurveTo(0, -h * 2.2, w * 0.95, -h * 0.8); cc.stroke(); // crease
      cc.globalAlpha = 0.22; cc.beginPath(); cc.moveTo(-w * 0.8, h * 1.3); cc.quadraticCurveTo(0, h * 1.9, w * 0.8, h * 1.2); cc.stroke();
    }
    cc.restore();
  };
  for (const sx of [-1, 1]) eye(c, sx, false);
  if (em && glow) { em.fillStyle = '#000'; em.fillRect(0, 0, S, S); for (const sx of [-1, 1]) eye(em, sx, true); }
  // ----- brows -----
  if (P.browT > 0) {
    const bc = look === 'elf' || look === 'fey' ? hair : shade(hair, 0.8), arch = rng.range(0.012, 0.024), th = P.browT * rng.range(0.85, 1.2);
    c.save(); c.lineCap = 'round'; c.strokeStyle = bc;
    for (const sx of [-1, 1]) for (let i = 0; i < 46; i++) {
      const t = i / 45, x = sx * (P.eyeX - P.eyeW * 0.62 + t * P.eyeW * 1.3), y = P.browY + 0.004 + Math.sin(t * 2.6) * arch + sx * 0 - t * P.tilt * 0.0 + (1 - t) * -0.006 * (P.browT > 1.3 ? 2 : 0);
      const l = (0.016 - t * 0.008) * th, a = sx > 0 ? 0.5 + t * 0.5 : Math.PI - 0.5 - t * 0.5;
      c.globalAlpha = 0.55; c.lineWidth = Math.max(1, (S / 150) * th * (1 - t * 0.5));
      c.beginPath(); c.moveTo(X(x), Y(y - 0.006 * th)); c.lineTo(X(x + Math.cos(a) * l * 0.6), Y(y + Math.sin(a) * l)); c.stroke();
    }
    c.restore();
  }
  // ----- mouth, muzzle, teeth -----
  if (P.skull) {
    blob(0, -0.07, 0.03, 0.045, '#000000', 0.95); line([[0, -0.035], [0, -0.1]], '#0a0808', 7, 0.9);
    c.fillStyle = '#d8d0b8'; c.fillRect(X(-0.085), Y(-0.15), 0.17 * kx, 0.05 * ky);
    for (let i = 0; i <= 8; i++) line([[-0.085 + i * 0.02125, -0.15], [-0.085 + i * 0.02125, -0.2]], '#2a2018', 2, 0.9);
    line([[-0.09, -0.175], [0.09, -0.175]], '#1a120e', 2.5, 0.9);
    for (const sx of [-1, 1]) blob(sx * 0.15, -0.12, 0.05, 0.09, '#000000', 0.45);
  } else if (P.snout) {
    const s = P.snout, top = s.y + s.h * 0.62, my = s.y - s.h * 0.42;
    if (P.furry) { // nose pad, philtrum, curved mouth
      c.save(); c.fillStyle = '#1a1210'; c.beginPath(); c.moveTo(X(-0.05), Y(top)); c.quadraticCurveTo(X(0), Y(top + 0.03), X(0.05), Y(top)); c.quadraticCurveTo(X(0.03), Y(top - 0.05), X(0), Y(top - 0.055)); c.quadraticCurveTo(X(-0.03), Y(top - 0.05), X(-0.05), Y(top)); c.fill(); c.restore();
      blob(-0.012, top - 0.008, 0.016, 0.008, '#ffffff', 0.22);
      line([[0, top - 0.055], [0, my + 0.01]], '#1a1210', 3, 0.85);
      for (const sx of [-1, 1]) { line([[0, my + 0.01], [sx * s.w * 0.45, my - 0.022], [sx * s.w * 0.95, my + 0.0], [sx * (s.w + 0.05), my + 0.035]], '#1a1210', 3.5, 0.85); for (let i = 0; i < 9; i++) blob(sx * (0.035 + (i % 3) * 0.028), my + 0.05 + Math.floor(i / 3) * 0.024, 0.005, 0.005, '#1a1210', 0.6); }
      blob(0, my - 0.04, s.w * 0.7, 0.03, dk2, 0.3);
    } else { // reptile: nostril slits, long toothed jaw line, brow plates
      for (const sx of [-1, 1]) { line([[sx * 0.035, top + 0.005], [sx * 0.06, top - 0.022]], '#120a08', 4.5, 0.9); blob(sx * 0.05, top - 0.006, 0.02, 0.014, dk2, 0.4); }
      const pts = [[-(s.w + 0.07), my + 0.05], [-s.w * 0.9, my + 0.005], [-s.w * 0.4, my - 0.012], [0, my - 0.016], [s.w * 0.4, my - 0.012], [s.w * 0.9, my + 0.005], [s.w + 0.07, my + 0.05]];
      line(pts, '#120a08', 4, 0.9);
      for (let i = -6; i <= 6; i++) { if (i === 0) continue; const x = i * s.w * 0.15, y = my - 0.013 + Math.abs(i) * 0.0016; c.save(); c.fillStyle = '#efe8d0'; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(X(x - 0.008), Y(y)); c.lineTo(X(x + 0.008), Y(y)); c.lineTo(X(x), Y(y - 0.022)); c.fill(); c.restore(); }
      blob(0, s.y + 0.02, s.w * 0.5, s.h * 0.5, lt, 0.22);
      for (const sx of [-1, 1]) line([[sx * (P.eyeX - 0.07), P.eyeY + 0.035], [sx * (P.eyeX + 0.06), P.eyeY + 0.075]], dk2, 6, 0.55);
      blob(0, my - 0.06, s.w, 0.04, dk2, 0.35);
    }
  } else {
    const mw = P.mouthW * 0.5, my = P.mouthY, smile = rng.range(-0.006, 0.008), lipc = mixHex(skin, look === 'orc' || look === 'goblin' ? '#3a2a1a' : '#a03c3c', 0.42 * P.lip + 0.12);
    c.save(); c.fillStyle = lipc; c.globalAlpha = 0.85;
    c.beginPath(); c.moveTo(X(-mw), Y(my + smile)); c.quadraticCurveTo(X(-mw * 0.35), Y(my + 0.02 * P.lip), X(0), Y(my + 0.012 * P.lip)); c.quadraticCurveTo(X(mw * 0.35), Y(my + 0.02 * P.lip), X(mw), Y(my + smile)); c.quadraticCurveTo(X(0), Y(my - 0.004), X(-mw), Y(my + smile)); c.fill();
    c.globalAlpha = 0.7; c.beginPath(); c.moveTo(X(-mw), Y(my + smile)); c.quadraticCurveTo(X(0), Y(my - 0.036 * P.lip - 0.004), X(mw), Y(my + smile)); c.quadraticCurveTo(X(0), Y(my - 0.002), X(-mw), Y(my + smile)); c.fill(); c.restore();
    line([[-mw, my + smile], [-mw * 0.4, my - 0.001], [0, my + 0.002], [mw * 0.4, my - 0.001], [mw, my + smile]], '#2a1410', 2.4, 0.85);
    blob(0, my - 0.02 * P.lip - 0.004, mw * 0.5, 0.008, '#ffffff', 0.16);
    blob(0, my - 0.05, mw * 0.8, 0.014, dk2, 0.3);
    line([[-0.012, my + 0.045], [-0.008, my + 0.026]], dk2, 2, 0.25); line([[0.012, my + 0.045], [0.008, my + 0.026]], dk2, 2, 0.25);
    for (const sx of [-1, 1]) blob(sx * (mw + 0.008), my + smile, 0.008, 0.008, dk2, 0.5);
    if (P.stubble !== 0 && ['human', 'giant', 'orc', 'halfling'].includes(look) && rng.chance(0.4)) { c.save(); c.fillStyle = hair; for (let i = 0; i < 900; i++) { const x = rng.range(-0.19, 0.19), y = rng.range(-0.34, -0.1); if (Math.abs(x) < mw * 0.9 && y > my - 0.03 && y < my + 0.03) continue; if (y > -0.2 && Math.abs(x) < 0.12 && y > my + 0.04) continue; c.globalAlpha = 0.28; c.fillRect(X(x), Y(y), Math.max(1, S / 256), Math.max(1, S / 200)); } c.restore(); }
  }
  // ----- marks of a hard life -----
  if (P.paint && rng.chance(P.paint)) { const pc = rng.pick(['#8a1a1a', '#1a1a1a', '#e8e0d0', '#1a3a6a']); for (const sx of [-1, 1]) { line([[sx * 0.06, -0.02], [sx * 0.17, -0.1]], pc, 6, 0.75); line([[sx * 0.07, -0.05], [sx * 0.16, -0.13]], pc, 4, 0.75); } }
  if (!P.snout && !P.skull && rng.chance(0.22)) { const sx = rng.chance(0.5) ? 1 : -1; line([[sx * 0.06, 0.16], [sx * 0.1, 0.07], [sx * 0.13, -0.06]], mixHex(skin, '#c88a8a', 0.5), 2.6, 0.75); line([[sx * 0.06, 0.16], [sx * 0.1, 0.07], [sx * 0.13, -0.06]], dk2, 1, 0.5); }
}
const FACE_TEX = new Map();
function faceTextures(o, look, b) {
  const key = look + '|' + b + '|' + o.skin + '|' + (o.hair || '') + '|' + (o.eye || '') + '|' + (o.name || '') + '|' + (o.cloth || '');
  if (FACE_TEX.has(key)) return FACE_TEX.get(key);
  let out = null;
  try {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d');
    if (c && c.createRadialGradient && typeof THREE.CanvasTexture === 'function') {
      const glow = !!o.eye || !!faceParams(look).glowEye || !!faceParams(look).skull;
      let ev = null, ec = null;
      if (glow) { ev = document.createElement('canvas'); ev.width = ev.height = S; ec = ev.getContext('2d'); }
      paintFace(c, S, o, look, b, ec);
      out = { map: new THREE.CanvasTexture(cv), em: ev ? new THREE.CanvasTexture(ev) : null };
    }
  } catch (e) { out = null; }
  if (FACE_TEX.size > 90) { const k = FACE_TEX.keys().next().value, old = FACE_TEX.get(k); FACE_TEX.delete(k); if (old) { if (old.map && old.map.dispose) old.map.dispose(); if (old.em && old.em.dispose) old.em.dispose(); } }
  FACE_TEX.set(key, out);
  return out;
}
function faceMesh(o, look, b, flat, mats) {
  const geo = faceGeo(look, b, flat), t = faceTextures(o, look, b);
  const mo = { roughness: look === 'drake' ? 0.5 : 0.66, metalness: 0 };
  if (t && t.map) mo.map = t.map; else mo.color = hexInt(o.skin);
  if (t && t.em) { mo.emissiveMap = t.em; mo.emissive = 0xffffff; mo.emissiveIntensity = 1.3; }
  const mt = typeof THREE.MeshStandardMaterial === 'function' ? new THREE.MeshStandardMaterial(mo) : new THREE.MeshLambertMaterial(t && t.map ? { map: t.map } : { color: hexInt(o.skin) });
  const m = new THREE.Mesh(geo, mt);
  m.userData.face = true; m.userData.keepGeo = true;
  return m;
}
