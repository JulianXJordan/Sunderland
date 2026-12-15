#!/bin/bash
# pack built character GLBs: gltfpack (meshopt + quantized, keep names/materials/morphs) -> game_assets/chars/<n>.glb, plus
# <n>.glb.json = {"glb": base64, "rc": <art/build/<n>.rc.json if present>} (artifacts can't serve .glb; gltfpack drops node extras).
# Unpacked builds are kept in art/build/src/<n>.glb (a packed file never overwrites a source).
cd /home/claude/blendws/game_assets/chars || exit 1
S=../../art/build/src; mkdir -p $S
for n in "$@"; do
  grep -q EXT_meshopt_compression $n.glb || cp $n.glb $S/$n.glb
  node /home/claude/tools/node_modules/gltfpack/cli.js -i $S/$n.glb -o $n.glb -cc -kn -km 2>&1 | grep -iE "warn|error"
  python3 - $n <<'PY'
import base64, json, sys, os
n = sys.argv[1]; o = {'glb': base64.b64encode(open(n + '.glb', 'rb').read()).decode()}
rc = '../../art/build/%s.rc.json' % n
if os.path.exists(rc): o['rc'] = json.load(open(rc))
open(n + '.glb.json', 'w').write(json.dumps(o))
PY
  echo "$n.glb $(stat -c %s $n.glb)  $n.glb.json $(stat -c %s $n.glb.json)"
done
