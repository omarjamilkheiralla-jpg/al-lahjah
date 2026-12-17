# Sculta (hard-surface 3D modeler for props) - installed 2026-12-17
- Package: `sculta-3d@0.4.7` (GPL-3.0, pure Rust/WASM, no install scripts, no network calls; read before installing). Install: `cd video/tools/sculta && npm install --ignore-scripts`.
- Use: `node_modules/.bin/sculta eval --strict --out thing.glb --render thing.png < thing.pipe` (writes a .glb we can load in Remotion/three.js, and a 4-view preview PNG).
- Good for: signs, fences, machines, buildings, boxes, trays, tools (boxes, bevels, boolean cuts, holes). NOT for organic things (people, animals): keep using toon characters and Quaternius/Poly Haven models for those.
- Docs inside the package: `node_modules/sculta-3d/docs/` (reference/cli.md, language-and-formats.md, AGENTS.md). Syntax example: `box(4,2,0.4) | mat("steel", color=(0.5,0.6,0.8), metallic=0.9, roughness=0.25) | cut(cyl(0.5,1))`. `bevel()` takes a selector string.
- Tested: flange with 5 holes exported to .glb in 36 ms (video/tools/sculta/test).
