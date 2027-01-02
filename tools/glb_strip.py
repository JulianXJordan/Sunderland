# glb_strip.py in.glb out.glb.json — drops embedded images/textures (the game supplies the calamity atlas), repacks the buffer,
# and writes the {glb: base64} wrapper the game's loaders read. Geometry, nodes and materials (without texture refs) are kept.
import json, struct, sys, base64
src, dst = sys.argv[1], sys.argv[2]
b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); binoff = 20 + n + 8
drop = {im['bufferView'] for im in j.get('images', []) if 'bufferView' in im}
for k in ('images', 'textures', 'samplers'): j.pop(k, None)
for m in j.get('materials', []):
    pbr = m.get('pbrMetallicRoughness', {})
    for k in ('baseColorTexture', 'metallicRoughnessTexture'): pbr.pop(k, None)
    for k in ('normalTexture', 'occlusionTexture', 'emissiveTexture'): m.pop(k, None)
views, remap, out = [], {}, bytearray()
for i, bv in enumerate(j['bufferViews']):
    if i in drop: continue
    d = b[binoff + bv.get('byteOffset', 0): binoff + bv.get('byteOffset', 0) + bv['byteLength']]
    while len(out) % 4: out.append(0)
    nb = dict(bv); nb['byteOffset'] = len(out); out += d; remap[i] = len(views); views.append(nb)
j['bufferViews'] = views
for a in j.get('accessors', []):
    if 'bufferView' in a: a['bufferView'] = remap[a['bufferView']]
while len(out) % 4: out.append(0)
j['buffers'] = [{'byteLength': len(out)}]
js = json.dumps(j, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
glb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out)
open(dst, 'w').write(json.dumps({'glb': base64.b64encode(glb).decode()}))
attrs = sorted({k for m in j['meshes'] for p in m['primitives'] for k in p['attributes']})
print(src.split('/')[-1], len(b) // 1024, 'KB ->', len(glb) // 1024, 'KB', attrs)
