#!/bin/bash
# test build: gamecopy = /home/claude/game (read-only source) + my p103 + my assets/chars; never touches /home/claude/game
set -e
W=/home/claude/blendws; GC=$W/gamecopy
rm -rf $GC; mkdir -p $GC; (cd /home/claude/game && tar cf - --exclude=.git --exclude=assets/chars .) | (cd $GC && tar xf -)
mkdir -p $GC/assets/chars; cp /home/claude/game/assets/chars/*.json $GC/assets/chars/; cp $W/game_assets/chars/*.glb.json $GC/assets/chars/ 2>/dev/null || true
cp $W/p103_realchars.js $GC/
cd $GC && sed 's#cd /home/claude/game#cd '$GC'#' build.sh | bash | tail -1
{ printf '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'; cat game.html; printf '\n</html>\n'; } > index.html
ls -la $GC/index.html | awk '{print "index.html", $5}'
