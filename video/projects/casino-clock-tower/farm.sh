#!/bin/bash
# One machine's share of the film. farm.json: {"tag", "quality", "machines", "frames": "all" or [..]}. Frames are dealt out like cards, so every machine gets easy and hard ones.
set -e
cd "$(dirname "$0")"; HERE=$PWD
read -r TAG Q LIST < <(python3 - <<P
import json, os
j = json.load(open("farm.json"))
f = list(range(1, 751)) if j["frames"] == "all" else j["frames"]
print(j["tag"], j["quality"], ",".join(map(str, f[int(os.environ["PART"])::j["machines"]])))
P
)
cd ../../blender/ut_engine; OUT=$HOME/out; mkdir -p $OUT
nproc; grep -m1 "model name" /proc/cpuinfo
hand_in() { cd $OUT/frames_$Q 2>/dev/null || return 0; ls [0-9]*.png >/dev/null 2>&1 || return 0; rm -f $OUT/p.zip; zip -q -0 $OUT/p.zip [0-9]*.png; cp $OUT/p.zip $OUT/part_$PART.zip; gh release upload "$TAG" $OUT/part_$PART.zip --clobber -R "$GITHUB_REPOSITORY" || true; cd - >/dev/null; }
( while sleep 900; do hand_in; done ) & W=$!
S=$(date +%s)
for i in 1 2 3; do ${BLENDER:-$HOME/bl/blender} -b --factory-startup -P run.py -- episodes/casino_clock_tower/episode.json --quality $Q --no-qa --force --frames $LIST --out $OUT > $OUT/log 2>&1 && break; grep -E "Error|error" $OUT/log | tail -5; done
kill $W || true
grep -E "^Time|^\[UT\] (cast|done)" $OUT/log | tail -60; echo "seconds: $(( $(date +%s) - S ))"
hand_in; N=$(ls $OUT/frames_$Q/[0-9]*.png | wc -l); W_=$(echo $LIST | tr ',' '\n' | wc -l); echo "$N of $W_ pictures"; test $N -eq $W_
