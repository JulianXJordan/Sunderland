// merge-gate fit for Muse deliveries: simplify geometry (skin weights kept), resize textures, re-encode with meshopt,
// and measure each material group's texel median of the base colour (for the loader's tint ratios).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dequantize, weld, simplify, prune, quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const [src, out, ratioS, basePx, nrmPx, mrPx, qS] = process.argv.slice(2);
const d = await io.read(src), r = d.getRoot();
if (+ratioS < 1) await d.transform(dequantize(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +ratioS, error: 0.01, lockBorder: false }), prune({ keepLeaves: true, keepAttributes: true }));
// textures
const sizes = {};
for (const t of r.listTextures()) {
  const n = t.getName(), px = /normal|nrm/i.test(n) ? +nrmPx : /_mr|rough|metal/i.test(n) ? +mrPx : +basePx;
  const img = sharp(Buffer.from(t.getImage())); const m = await img.metadata(); const w = Math.min(m.width, px), h = Math.round(m.height * w / m.width);
  t.setImage(new Uint8Array(await img.resize(w, h).webp({ quality: +qS, effort: 6 }).toBuffer())); t.setMimeType('image/webp'); sizes[n] = [w, h, t.getImage().length];
}
// texel medians per material (base colour sampled at the primitive's vertex UVs, sRGB 0..1 as the loader treats it)
const med = {};
for (const mesh of r.listMeshes()) for (const p of mesh.listPrimitives()) {
  const mat = p.getMaterial(); if (!mat) continue; const tex = mat.getBaseColorTexture(); const uv = p.getAttribute('TEXCOORD_0'); if (!tex || !uv) continue;
  const { data, info } = await sharp(Buffer.from(tex.getImage())).raw().toBuffer({ resolveWithObject: true });
  const R = [], G = [], B = [], el = [0, 0];
  for (let i = 0; i < uv.getCount(); i++) { uv.getElement(i, el); const x = Math.min(info.width - 1, Math.max(0, Math.floor((el[0] - Math.floor(el[0])) * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor((el[1] - Math.floor(el[1])) * info.height))); const o = (y * info.width + x) * info.channels; R.push(data[o]); G.push(data[o + 1]); B.push(data[o + 2]); }
  const mid = (a) => { a.sort((x, y) => x - y); return Math.round(a[a.length >> 1] / 255 * 1000) / 1000; };
  const f = mat.getBaseColorFactor();
  med[mat.getName()] = [mid(R) * f[0], mid(G) * f[1], mid(B) * f[2]].map((v) => Math.round(v * 1000) / 1000);
}
let tris = 0; for (const m of r.listMeshes()) for (const p of m.listPrimitives()) tris += p.getIndices().getCount() / 3;
r.listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression') || d.createExtension(EXTMeshoptCompression);
for (const e of r.listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression') e.setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
if (+ratioS < 1) await d.transform(quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
await io.write(out, d);
console.log(JSON.stringify({ file: out, bytes: fs.statSync(out).size, tris, med, sizes }));
