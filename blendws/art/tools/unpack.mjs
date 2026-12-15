// shipped .glb.json (or .glb) -> plain float GLB that bpy can import: base64 decode, meshopt decode, dequantize
// usage: node unpack.mjs in.glb[.json] out.glb
import fs from 'fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
let buf = fs.readFileSync(process.argv[2]);
if (process.argv[2].endsWith('.json')) buf = Buffer.from(JSON.parse(buf).glb, 'base64');
const doc = await io.readBinary(new Uint8Array(buf));
await doc.transform(dequantize());
for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression' || e.extensionName === 'KHR_mesh_quantization') e.dispose();
fs.writeFileSync(process.argv[3], await io.writeBinary(doc));
