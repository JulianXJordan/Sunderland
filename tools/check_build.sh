#!/bin/bash
# Rebuild the game from the sources and show its stamp; with a path to a served page (index.html, www/index.html or a downloaded copy),
# confirm that page carries the same source hash. The bundle files are gitignored: every shipped build (Pages, Android, the artifact)
# is made by build.sh, so this check is what tells you a page matches the sources it claims.
set -e
ARGS=(); for f in "$@"; do ARGS+=("$(cd "$(dirname "$f")" && pwd)/$(basename "$f")"); done
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT/src"
bash build.sh >/dev/null
want=$(grep -o "window.SUNDER_BUILD={[^}]*}" game.html); echo "sources build: $want"
for f in "${ARGS[@]}"; do
  got=$(grep -o "window.SUNDER_BUILD={[^}]*}" "$f" || echo 'no stamp')
  ws=$(echo "$want" | grep -o "src:'[^']*'"); gs=$(echo "$got" | grep -o "src:'[^']*'" || echo none)
  if [ "$ws" = "$gs" ]; then echo "OK    $f  $got"; else echo "STALE $f  $got"; fi
done
