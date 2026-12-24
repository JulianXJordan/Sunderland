// validation render: bind-pose, textured, flat-lit z-buffer raster of a glb (front + side), for checking decimation damage
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [out, H, ...files] = process.argv.slice(2); const h = +H, w = Math.round(h * 0.5);
const panels = [];
for (const f of files) {
  const d = await io.read(f), r = d.getRoot();
  const prims = [];
  for (const node of r.listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const M = node.getWorldMatrix();
    for (const p of mesh.listPrimitives()) prims.push({ p, M }); }
  const texCache = new Map();
  const getTex = async (t) => { if (!t) return null; if (texCache.has(t)) return texCache.get(t); const { data, info } = await sharp(Buffer.from(t.getImage())).raw().toBuffer({ resolveWithObject: true }); const o = { data, w: info.width, h: info.height, c: info.channels }; texCache.set(t, o); return o; };
  // gather world-space geometry
  const G = [];
  let ymin = 1e9, ymax = -1e9;
  for (const { p, M } of prims) {
    const pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), idx = p.getIndices(), mat = p.getMaterial();
    const n = pos.getCount(), P = new Float32Array(n * 3), U = new Float32Array(n * 2), e = [0, 0, 0], t2 = [0, 0];
    for (let i = 0; i < n; i++) { pos.getElement(i, e); const x = M[0] * e[0] + M[4] * e[1] + M[8] * e[2] + M[12], y = M[1] * e[0] + M[5] * e[1] + M[9] * e[2] + M[13], z = M[2] * e[0] + M[6] * e[1] + M[10] * e[2] + M[14]; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); if (uv) { uv.getElement(i, t2); U[i * 2] = t2[0]; U[i * 2 + 1] = t2[1]; } }
    const I = idx ? idx.getArray() : Array.from({ length: n }, (_, i) => i);
    let off = [0, 0], scl = [1, 1]; try { const tt = mat.getBaseColorTextureInfo().getExtension('KHR_texture_transform'); if (tt) { off = tt.getOffset(); scl = tt.getScale(); } } catch (e) {}
    for (let i = 0; i < n; i++) { U[i * 2] = U[i * 2] * scl[0] + off[0]; U[i * 2 + 1] = U[i * 2 + 1] * scl[1] + off[1]; }
    G.push({ P, U, I, tex: await getTex(mat && mat.getBaseColorTexture()), fac: mat ? mat.getBaseColorFactor() : [1, 1, 1, 1] });
  }
  for (const view of (process.env.FRONT ? [0] : [0, 1])) {
    const img = new Uint8Array(w * h * 3).fill(40), zb = new Float32Array(w * h).fill(-1e9);
    const sc = (h * 0.92) / (ymax - ymin), cx = w / 2, cy = h * 0.04;
    for (const g of G) {
      const { P, U, I, tex, fac } = g;
      const proj = (i) => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const X = view ? z : -x, Z = view ? -x : -z; return [cx + X * sc, cy + (ymax - y) * sc, Z]; };
      for (let k = 0; k < I.length; k += 3) {
        const a = I[k], b = I[k + 1], c = I[k + 2]; const A = proj(a), B = proj(b), C = proj(c);
        // light from the camera: flat shade by face normal
        const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; const vdir = view ? nx : -nz; let sh = Math.abs((view ? -nx : nz) / nl) * 0.75 + 0.25 + 0 * vdir;
        const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
        const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1e-9) continue;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const l1 = ((B[1] - C[1]) * (x + 0.5 - C[0]) + (C[0] - B[0]) * (y + 0.5 - C[1])) / den, l2 = ((C[1] - A[1]) * (x + 0.5 - C[0]) + (A[0] - C[0]) * (y + 0.5 - C[1])) / den, l3 = 1 - l1 - l2;
          if (l1 < 0 || l2 < 0 || l3 < 0) continue;
          const z = l1 * A[2] + l2 * B[2] + l3 * C[2], o = y * w + x; if (z <= zb[o]) continue; zb[o] = z;
          let R = 200 * fac[0], Gc = 200 * fac[1], Bc = 200 * fac[2];
          if (tex) { let u = l1 * U[a * 2] + l2 * U[b * 2] + l3 * U[c * 2], v = l1 * U[a * 2 + 1] + l2 * U[b * 2 + 1] + l3 * U[c * 2 + 1]; u -= Math.floor(u); v -= Math.floor(v); const tx = Math.min(tex.w - 1, Math.floor(u * tex.w)), ty = Math.min(tex.h - 1, Math.floor(v * tex.h)), q = (ty * tex.w + tx) * tex.c; R = tex.data[q] * fac[0]; Gc = tex.data[q + 1] * fac[1]; Bc = tex.data[q + 2] * fac[2]; }
          img[o * 3] = Math.min(255, R * sh); img[o * 3 + 1] = Math.min(255, Gc * sh); img[o * 3 + 2] = Math.min(255, Bc * sh);
        }
      }
    }
    panels.push(await sharp(Buffer.from(img), { raw: { width: w, height: h, channels: 3 } }).png().toBuffer());
  }
}
const cols = panels.length;
await sharp({ create: { width: w * cols, height: h, channels: 3, background: { r: 20, g: 20, b: 20 } } }).composite(panels.map((b, i) => ({ input: b, left: i * w, top: 0 }))).png().toFile(out);
console.log('wrote', out);
