#!/bin/bash
# stills.sh <engine dir> <film file> <name> <seconds...>   small test pictures side by side -> <engine>/out/<name>.jpg
# SZ = size (.25 quick, .45 for the user). About 15-45 s per picture; at most 4 at a time so a command stays under 3 minutes.
H=$(cd "$(dirname "$0")/.." && pwd); E=$1; F=$2; n=$3; shift 3; cp "$H"/engine_ours/*.js "$E"/; cd "$E"; rm -rf "out/$n"
S=${SZ:-.25} Q=${Q:-.05} J=4 M=./$F node render.mjs still "out/$n" "$@" 2>&1 | grep -v "^ *at" | grep -E "ERR|LOG|SHOT|rror" | cut -c1-600 | head -8
cd "out/$n"; ffmpeg -v error -y $(for f in *.jpg; do echo -i "$f"; done) -filter_complex "hstack=$(ls *.jpg | wc -l)" "../$n.jpg"; ls
