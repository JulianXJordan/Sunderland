#!/bin/bash
# builds www/ for the Android app: the game with three.js shipped locally (no internet needed) and the app layer
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/src" && ./build.sh
mkdir -p "$ROOT/www"
cp "$ROOT/node_modules/three/build/three.min.js" "$ROOT/www/three.min.js"
{
  printf '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">\n'
  sed 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#three.min.js#' "$ROOT/src/game.html"
  printf '\n<script>\n'; cat "$ROOT/src/app_shim.js"; printf '\n</script>\n'
  printf '\n</html>\n'
} > "$ROOT/www/index.html"
rm -rf "$ROOT/www/assets"; cp -r "$ROOT/src/assets" "$ROOT/www/assets"
echo "www built: $(wc -c < "$ROOT/www/index.html") bytes"
