// load every fitted asset through the game's own vendored GLTFLoader (three r128) + MeshoptDecoder, textures stripped (no DOM)
const fs = require('fs');
global.THREE = require('/home/claude/vendor/package/build/three.min.js');
const src = fs.readFileSync('/home/claude/sunderland/src/p93_artdata.js', 'utf8');
const a = src.indexOf('function glbVendor()'); let depth = 0, i = src.indexOf('{', a); for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}') { depth--; if (!depth) break; } }
global.self = global; global.window = global; 
const glbVendor = new Function('THREE', src.slice(a, i + 1) + '; return glbVendor;')(THREE);
const V = glbVendor(); const loader = new THREE.GLTFLoader(); loader.setMeshoptDecoder(V.MeshoptDecoder);
const RC_B = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'clavR', 'uarmR', 'farmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];
function strip(buf) {
  const cl = buf.readUInt32LE(12), J = JSON.parse(buf.slice(20, 20 + cl).toString());
  for (const m of J.materials || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; }
  delete J.textures; delete J.images; delete J.samplers;
  J.extensionsUsed = (J.extensionsUsed || []).filter((e) => e !== 'EXT_texture_webp'); J.extensionsRequired = (J.extensionsRequired || []).filter((e) => e !== 'EXT_texture_webp');
  let js = Buffer.from(JSON.stringify(J)); while (js.length % 4) js = Buffer.concat([js, Buffer.from(' ')]);
  const rest = buf.slice(20 + cl), hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546C67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + rest.length, 8);
  const ch = Buffer.alloc(8); ch.writeUInt32LE(js.length, 0); ch.writeUInt32LE(0x4E4F534A, 4);
  const out = Buffer.concat([hdr, ch, js, rest]); return out.buffer.slice(out.byteOffset, out.byteOffset + out.length);
}
(async () => {
  await V.MeshoptDecoder.ready;
  for (const f of process.argv.slice(2)) {
    const j = JSON.parse(fs.readFileSync(f, 'utf8')), buf = Buffer.from(j.glb, 'base64');
    try {
      const gl = await new Promise((ok, no) => loader.parse(strip(buf), '', ok, no));
      const root = gl.scene; root.updateMatrixWorld(true); const by = {}, pieces = {}; let skinned = 0, tris = 0;
      root.traverse((o) => { if (o.isBone) by[o.name.replace(/[^A-Za-z]/g, '')] = o; if (o.isMesh) { if (o.isSkinnedMesh) skinned++; pieces[o.material.name] = (pieces[o.material.name] || 0) + 1; tris += o.geometry.index.count / 3; } });
      const miss = RC_B.filter((n) => !by[n]);
      const hw = new THREE.Vector3(); by.head.getWorldPosition(hw); const box = new THREE.Box3().setFromObject(root);
      console.log(f.split('/').pop().padEnd(24), miss.length ? 'MISSING ' + miss : 'bones ok', 'skinned', skinned, 'tris', tris, 'pieces', Object.keys(pieces).join(','), 'headY', hw.y.toFixed(3), 'h', (box.max.y - box.min.y).toFixed(3), 'faces', (box.max.z + box.min.z > 0 ? '+z' : '-z'));
    } catch (e) { console.log(f, 'FAIL', e && e.message); }
  }
})();
