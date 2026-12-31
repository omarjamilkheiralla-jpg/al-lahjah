#!/bin/bash
# setup_engine.sh <aura-reel-skill.zip> <work dir outside the repository>
# Makes a cloud test copy of the paid engine. NEVER put the zip, the engine or aura-eyes.mp3 into git (public repository).
set -e; Z=$(realpath "$1"); D=$2; H=$(cd "$(dirname "$0")/.." && pwd); mkdir -p "$D"; cd "$D"; unzip -q -o "$Z"; E="$D/aura-reel/engine"; cd "$E"
# no graphics card in the cloud: software drawing, smaller shadows, fewer samples
sed -i 's/--use-angle=vulkan/--use-angle=swiftshader","--enable-unsafe-swiftshader/' tools.mjs
sed -i 's/sh(4096)/sh(1024)/; s/sh(1536)/sh(384)/g' gl.js
sed -i 's/s\.N=Math\.max(6,/s.N=Math.max(2,/' film.js
cp "$H"/engine_ours/* .; node setup.mjs
node bake.mjs mBody mUpper mFore mHood mHair mBoot tBody tBelt tShorts tShin tBoot tUpper tFore tGlove tHair tBeard tEar pg sHead sJaw sBank sHand &
node bake.mjs mn & node bake.mjs sMini & wait; node bake.mjs; echo "ready: $E"
