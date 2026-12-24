#!/bin/bash
# merge-gate fit: ~40k triangles (border-locked simplification), base/normal 1024, mr 512, webp q80; ≤ 1 MB glb
G=/home/claude/tools/node_modules/.bin/gltfpack; cd /tmp/musefit
for f in $(cat files.txt); do
  n=$(basename $f .glb); tris=$(python3 -I -c "import json; m=json.load(open('/tmp/muse/manifest.json')); print([a['triangles'] for a in m['assets'] if a['file']=='$f'][0])")
  r=$(python3 -c "print(round(40000/$tris,4))"); ok=0
  for k in 1 2 3 4; do
    $G -i /tmp/muse/$f -o gp_$n.glb -si $r -slb -cc -kn -km > /dev/null 2>&1
    node /home/claude/tools/muse_fit.mjs gp_$n.glb fit_$n.glb 1 1024 1024 512 80 2>/dev/null | tail -1 > fit_$n.json
    b=$(python3 -I -c "import json; print(json.load(open('fit_$n.json'))['bytes'])")
    if [ $b -le 1048576 ]; then ok=1; break; fi; r=$(python3 -c "print(round($r*0.85,4))")
  done
  echo "$n r=$r ok=$ok $(python3 -I -c "import json; j=json.load(open('fit_$n.json')); print(j['bytes']//1024,'KB',j['tris'],'tris')")"
done
