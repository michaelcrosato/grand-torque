#!/bin/sh
# to-hub.sh <a checkout of 52in1> : puts the built page and its folder where the site serves them.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
name=GrandTourDeTorque-GranTurismo7-gpt-6.3-astra-persistent-20261212-062233
rm -rf "$1/games/$name"
cp "$here/out/$name.html" "$1/games/$name.html"
cp -r "$here/out/$name" "$1/games/$name"
du -sh "$1/games/$name.html" "$1/games/$name"
