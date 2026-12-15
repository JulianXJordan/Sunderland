#!/bin/bash
# render the batch proof shots race by race (a crash loses one race at most); skips shots already present
OUT=${OUT:-/home/claude/blendws/art/shots/b1}; mkdir -p $OUT
for r in "$@"; do
  L="'start'"; for x in m f; do for sc in 0 1 2 face_0 face_3 plain_1 night_1; do [ -f $OUT/P_${r}_${x}_${sc}.png ] || L="$L,'P_${r}_${x}_${sc}'"; done; done
  [ "$L" = "'start'" ] && continue
  { echo "window.RC_LIST=[$L];"; cat /home/claude/blendws/art/tools/rcscenes.js; } > /tmp/rc_$r.js
  RW=600 RH=800 timeout 3000 python3 /home/claude/rt/shot_http.py /home/claude/blendws/gamecopy/index.html $OUT /tmp/rc_$r.js > /dev/null 2>&1
  cp $OUT/log.txt $OUT/log_$r.txt; echo "$r $(ls $OUT/P_${r}_* 2>/dev/null | wc -l)"
done
