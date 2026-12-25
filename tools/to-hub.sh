#!/bin/sh
# to-hub.sh <a checkout of 52in1> : puts the built page and its folder where the site serves them.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
name=GrandTourDeTorque-GranTurismo7-gpt-6.3-astra-persistent-20261212-062233
[ -d "$1/games" ] || { echo "$1 is no checkout of 52in1: it has no games/" >&2; exit 1; }
for f in "$name.html" "$name/game.js" "$name/sound.js" "$name/phone.bin" "$name/desk.bin" "$name/lang/en.js" "$name/source.txt"; do
  [ -s "$here/out/$f" ] || { echo "out/$f isn't there: run node build.mjs first" >&2; exit 1; }
done
# --quick is for looking at: players would download three times as much.
if head -c 3000 "$here/out/$name/game.js" | grep -q '^// src/'; then echo "out/ holds a --quick build: run node build.mjs first" >&2; exit 1; fi
rm -rf "$1/games/$name"
cp "$here/out/$name.html" "$1/games/$name.html"
cp -r "$here/out/$name" "$1/games/$name"
du -sh "$1/games/$name.html" "$1/games/$name"
