// real geometry + transforms for headless visual checks (patched into a copy of the harness)
function vgeoPatch(THREE) {
  class BAx { constructor(a, s) { this.array = a; this.itemSize = s; this.count = a.length / s; } getX(i) { return this.array[i * this.itemSize]; } getY(i) { return this.array[i * this.itemSize + 1]; } getZ(i) { return this.array[i * this.itemSize + 2]; } setX(i, v) { this.array[i * this.itemSize] = v; } setY(i, v) { this.array[i * this.itemSize + 1] = v; } setZ(i, v) { this.array[i * this.itemSize + 2] = v; } setXYZ(i, x, y, z) { this.array[i * 3] = x; this.array[i * 3 + 1] = y; this.array[i * 3 + 2] = z; } }
  class G2 {
    constructor(P) { P = P || []; this.attributes = { position: new BAx(new Float32Array(P), 3), normal: new BAx(new Float32Array(P.length), 3) }; this.index = null; }
    setAttribute(k, v) { this.attributes[k] = v; if (k === 'position' && v.array && !this.attributes.normal) this.attributes.normal = new BAx(new Float32Array(v.array.length), 3); }
    setIndex(ix) { this.index = ix; }
    toNonIndexed() {
      if (!this.index) return this;
      const I = this.index.array, P = this.attributes.position.array, out = [];
      for (const i of I) out.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      const g = new G2(out); if (this.attributes.uv) { const U = this.attributes.uv.array, uo = []; for (const i of I) uo.push(U[i * 2], U[i * 2 + 1]); g.attributes.uv = new BAx(new Float32Array(uo), 2); } return g;
    }
    clone() { const g = new G2(Array.from(this.attributes.position.array)); for (const k in this.attributes) if (k !== 'position') { const a = this.attributes[k]; g.attributes[k] = new BAx(new Float32Array(a.array), a.itemSize); } g.index = this.index; return g; }
    applyMatrix4(m) { const e = m.elements, P = this.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; P[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } return this; }
    rotateX(a) { const M = new THREE.Matrix4(); M.elements = rotM('XYZ', a, 0, 0); return this.applyMatrix4(M); }
    rotateY(a) { const M = new THREE.Matrix4(); M.elements = rotM('XYZ', 0, a, 0); return this.applyMatrix4(M); }
    rotateZ(a) { const M = new THREE.Matrix4(); M.elements = rotM('XYZ', 0, 0, a); return this.applyMatrix4(M); }
    translate(x, y, z) { const P = this.attributes.position.array; for (let i = 0; i < P.length; i += 3) { P[i] += x; P[i + 1] += y; P[i + 2] += z; } return this; }
    scale(x, y, z) { const P = this.attributes.position.array; for (let i = 0; i < P.length; i += 3) { P[i] *= x; P[i + 1] *= y; P[i + 2] *= z; } return this; }
    computeVertexNormals() {} computeBoundingSphere() {} computeBoundingBox() {} dispose() {}
  }
  const quad = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  function cyl(rt, rb, h, n, open) {
    const P = []; n = n || 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const t0 = [Math.sin(a0) * rt, h / 2, Math.cos(a0) * rt], t1 = [Math.sin(a1) * rt, h / 2, Math.cos(a1) * rt], b0 = [Math.sin(a0) * rb, -h / 2, Math.cos(a0) * rb], b1 = [Math.sin(a1) * rb, -h / 2, Math.cos(a1) * rb];
      quad(P, t0, b0, b1, t1);
      if (!open) { P.push(0, h / 2, 0, ...t0, ...t1); P.push(0, -h / 2, 0, ...b1, ...b0); }
    }
    return P;
  }
  function sphere(r, ws, hs) {
    const P = [], pt = (i, j) => { const th = (j / hs) * Math.PI, ph = (i / ws) * Math.PI * 2; return [-r * Math.cos(ph) * Math.sin(th), r * Math.cos(th), r * Math.sin(ph) * Math.sin(th)]; };
    for (let j = 0; j < hs; j++) for (let i = 0; i < ws; i++) quad(P, pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j));
    return P;
  }
  function ico(r, d) {
    const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const nz = (v) => { const l = Math.hypot(...v); return v.map((x) => (x / l) * r); }; let T = F.map((f) => f.map((i) => nz(V[i])));
    for (let k = 0; k < (d || 0); k++) { const nt = []; for (const [a, b, c] of T) { const m = (p, q) => nz(p.map((x, i) => (x + q[i]) / 2)); const ab = m(a, b), bc = m(b, c), ca = m(c, a); nt.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); } T = nt; }
    return T.flat(2);
  }
  function box(w, h, d) { w = (w || 1) / 2; h = (h || 1) / 2; d = (d || 1) / 2; const v = (x, y, z) => [x * w, y * h, z * d], P = []; quad(P, v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), v(1, -1, 1)); quad(P, v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), v(-1, -1, -1)); quad(P, v(-1, 1, -1), v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1)); quad(P, v(-1, -1, 1), v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1)); quad(P, v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)); quad(P, v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)); return P; }
  function disc(r, n) { const P = []; n = n || 16; for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; P.push(0, 0, 0, Math.cos(a0) * r, Math.sin(a0) * r, 0, Math.cos(a1) * r, Math.sin(a1) * r, 0); } return P; }
  function torus(R, r, rs, ts) { const P = [], pt = (i, j) => { const u = (i / ts) * Math.PI * 2, v = (j / rs) * Math.PI * 2; return [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)]; }; for (let i = 0; i < ts; i++) for (let j = 0; j < rs; j++) quad(P, pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)); return P; }
  THREE.BufferGeometry = G2;
  THREE.BufferAttribute = BAx;
  THREE.BoxGeometry = class extends G2 { constructor(w, h, d) { super(box(w, h, d)); } };
  THREE.CylinderGeometry = class extends G2 { constructor(rt, rb, h, n, hs, open) { super(cyl(rt, rb, h, n, open)); } };
  THREE.ConeGeometry = class extends G2 { constructor(r, h, n) { super(cyl(0, r, h, n)); } };
  THREE.SphereGeometry = class extends G2 { constructor(r, ws, hs) { super(sphere(r, ws || 8, hs || 6)); } };
  THREE.IcosahedronGeometry = class extends G2 { constructor(r, d) { super(ico(r, d)); } };
  THREE.DodecahedronGeometry = class extends G2 { constructor(r) { super(ico(r, 0)); } };
  THREE.CircleGeometry = class extends G2 { constructor(r, n) { super(disc(r, n)); } };
  THREE.PlaneGeometry = class extends G2 { constructor(w, h) { super(box(w, h, 0.001)); } };
  THREE.TorusGeometry = class extends G2 { constructor(R, r, rs, ts) { super(torus(R, r, rs || 6, ts || 12)); } };
  function rotM(order, x, y, z) {
    const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    const X = [1, 0, 0, 0, cx, -sx, 0, sx, cx], Y = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Z = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];
    const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
    const M = { X, Y, Z }, o = order || 'XYZ', R = mul(mul(M[o[0]], M[o[1]]), M[o[2]]);
    return [R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, 0, 0, 0, 1];
  }
  THREE.Quaternion = class { setFromEuler(e) { this.e = { x: e.x, y: e.y, z: e.z, order: e.order }; return this; } copy(q) { this.e = q.e; return this; } };
  THREE.Matrix4 = class { constructor() { this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; } compose(p, q, s) { const e = q && q.e ? q.e : { x: 0, y: 0, z: 0 }, r = rotM(e.order, e.x, e.y, e.z); this.elements = [r[0] * s.x, r[1] * s.x, r[2] * s.x, 0, r[4] * s.y, r[5] * s.y, r[6] * s.y, 0, r[8] * s.z, r[9] * s.z, r[10] * s.z, 0, p.x, p.y, p.z, 1]; return this; } };
  const hexToRgb = (h) => { if (typeof h === 'string') h = parseInt(h.replace('#', ''), 16); return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; };
  class Col { constructor(a, g, b) { if (g !== undefined) { this.r = a; this.g = g; this.b = b; } else { const c = hexToRgb(a === undefined ? 0 : a); this.r = c[0]; this.g = c[1]; this.b = c[2]; } } set(a) { const c = hexToRgb(a); this.r = c[0]; this.g = c[1]; this.b = c[2]; return this; } setHex(a) { return this.set(a); } copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; } setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } multiplyScalar(k) { this.r *= k; this.g *= k; this.b *= k; return this; } }
  THREE.Color = Col;
  const MatBase = class { constructor(o) { o = o || {}; Object.assign(this, o); this.color = new Col(o.color === undefined ? 0xffffff : o.color); this.emissive = new Col(o.emissive === undefined ? 0 : o.emissive); if (this.opacity === undefined) this.opacity = 1; } dispose() {} clone() { return Object.assign(Object.create(Object.getPrototypeOf(this)), this); } };
  THREE.MeshLambertMaterial = MatBase; THREE.MeshStandardMaterial = MatBase; THREE.MeshBasicMaterial = MatBase;
}
function vgeoCollect(root, THREE) { // world-space triangles with colours
  const out = [];
  const local = (o) => { if (o.matrixOverride) return o.matrixOverride.elements; const r = o.rotation, q = new THREE.Quaternion().setFromEuler({ x: r.x, y: r.y, z: r.z, order: r.order }); return new THREE.Matrix4().compose(o.position, q, o.scale).elements; };
  const mul = (a, b) => { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
  const walk = (o, M) => {
    if (!o.visible) return; const W = mul(M, local(o));
    if (o.geometry && o.geometry.attributes && o.material && !o.isSprite && !(o.material && o.material.map && !o.userData.face && o.material.transparent)) {
      const P = o.geometry.attributes.position.array, C = o.geometry.attributes.color, mc = o.material.color || { r: 1, g: 1, b: 1 }, em = (o.material.emissive && (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b) > 0.05) || (o.material.constructor && /Basic/.test(o.material.constructor.name)), op = o.material.transparent ? (o.material.opacity === undefined ? 1 : o.material.opacity) : 1;
      const n = P.length / 9;
      for (let t = 0; t < n; t++) {
        const v = []; let cr = 0, cg = 0, cb = 0;
        for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, x = P[i], y = P[i + 1], z = P[i + 2]; v.push([W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14]]); if (C) { cr += C.array[i]; cg += C.array[i + 1]; cb += C.array[i + 2]; } }
        const col = C && o.material.vertexColors ? [cr / 3, cg / 3, cb / 3] : o.userData.face ? [0.85, 0.7, 0.6] : [mc.r, mc.g, mc.b];
        let vn = null; const NA = o.geometry.attributes.normal; if (NA && NA.array && NA.array.length === P.length) { vn = []; for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, x = NA.array[i], y = NA.array[i + 1], z = NA.array[i + 2]; let nx = W[0] * x + W[4] * y + W[8] * z, ny = W[1] * x + W[5] * y + W[9] * z, nz = W[2] * x + W[6] * y + W[10] * z; const l = Math.hypot(nx, ny, nz) || 1; vn.push([nx / l, ny / l, nz / l]); } }
        out.push(vn ? [v, col, em ? 1 : 0, op, vn] : [v, col, em ? 1 : 0, op]);
      }
    }
    for (const c of o.children || []) walk(c, W);
  };
  walk(root, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return out;
}
module.exports = { vgeoPatch, vgeoCollect };
