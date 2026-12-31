"""Joins the environment part of the engine and one set into a single file: python3 tools/make_single_file.py > environment.py"""
import ast
import json
import re

HEAD = '''"""environment.py: an antique shop in the late afternoon, as one file for Blender 4.3.2. No add-ons.

A real 3D room in metres: furniture, shelves of goods, sun through the windows, drifting dust, a tracking camera with depth of field,
and a five second physics scene (an apple rolls along the counter and knocks a brass vase off the end).

IN BLENDER       Scripting tab > Open > environment.py > Run Script. It builds in its own new scene and leaves your other scenes alone. Space plays it.
COMMAND LINE     blender -b --factory-startup -P environment.py -- --save shop.blend
                 blender -b --factory-startup -P environment.py -- --render final --out frames [--frames 1,75,150] [--gpu]
                 --render takes: layout, draft, review, preview (576x1024), hd (720x1280), final (1080x1920)

MODELS, TEXTURES (CC0, Poly Haven) are looked for in this order: --assets DIR or the variable UT_ASSETS, video/public next to this file's
repository, then a folder "ut_assets" in the home folder. What is missing is downloaded there once (about 100 MB).

TO CHANGE IT     EPISODE (just below) holds camera, focus and physics. build_set() near the end holds the room and every object in it.
Axes: +X along the counter, +Y towards the back wall, Z up. The camera stands at -Y.

Made from video/blender/ut_engine by tools/make_single_file.py. Change the engine there, or edit this copy freely.
"""
import json
import math
import os
import random
import sys
import urllib.request

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

'''

FETCH = '''
SOURCE = "https://raw.githubusercontent.com/omarjamilkheiralla-jpg/al-lahjah/claude/magical-cannon-9igec5/video/public/"


def _options():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out, i = {}, 0
    while i < len(a):
        k = a[i].lstrip("-")
        if i + 1 < len(a) and not a[i + 1].startswith("--"):
            out[k] = a[i + 1]
            i += 1
        else:
            out[k] = True
        i += 1
    return out


OPTIONS = _options()


def _asset_folder():
    given = OPTIONS.get("assets") or os.environ.get("UT_ASSETS")
    if given:
        return os.path.abspath(given)
    here = globals().get("__file__") or ""
    for _ in range(6):
        here = os.path.dirname(here)
        for p in (os.path.join(here, "public"), os.path.join(here, "video", "public")):
            if here and os.path.isdir(os.path.join(p, "ph_models")):
                return p
    return os.path.join(os.path.expanduser("~"), "ut_assets")


ASSETS = _asset_folder()
MODELS, TEXTURES, SKIES = (os.path.join(ASSETS, n) for n in ("ph_models", "ph_tex", "ph_sky"))


def need(rel):
    """Path of an asset file; downloads it once if it is not there."""
    path = os.path.join(ASSETS, *rel.split("/"))
    if not os.path.exists(path):
        print("[UT] downloading", rel, flush=True)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with urllib.request.urlopen(urllib.request.Request(SOURCE + urllib.request.quote(rel), headers={"User-Agent": "Mozilla/5.0"}), timeout=60) as r:
            data = r.read()
        with open(path + ".part", "wb") as f:
            f.write(data)
        os.replace(path + ".part", path)
    return path


def need_model(asset_id):
    path = need(f"ph_models/{asset_id}/{asset_id}_1k.gltf")
    with open(path) as f:
        g = json.load(f)
    for part in g.get("buffers", []) + g.get("images", []):
        if "uri" in part and not part["uri"].startswith("data:"):
            need(f"ph_models/{asset_id}/{part['uri']}")
    return path

'''

MAIN = '''
def main():
    # its own scene: nothing of yours is deleted
    scene = bpy.data.scenes.new("Antique shop")
    bpy.context.window.scene = scene
    ctx = Context(EPISODE)
    scene.render.fps, scene.frame_start, scene.frame_end = ctx.fps, 1, ctx.frames
    build_set(ctx)
    ctx.log("room ready:", len(ctx.props), "objects")
    camera_prepare(ctx, EPISODE["camera"])
    ctx.freeze_marks()
    simulate(ctx, EPISODE["physics"])
    camera_build(ctx, EPISODE["camera"])
    ctx.events.sort(key=lambda e: e["t"])
    scene["events"] = json.dumps(ctx.events)              # when things hit, for the sound
    quality = OPTIONS.get("render") if isinstance(OPTIONS.get("render"), str) else "final"
    render_setup(ctx, quality, "GPU" if OPTIONS.get("gpu") else "CPU")
    ok = check(ctx, OPTIONS.get("report"))
    ctx.log("CHECKS", "PASS" if ok else "FAIL")
    scene.frame_set(1)
    if OPTIONS.get("save"):
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OPTIONS["save"]), compress=True)
    if OPTIONS.get("render"):
        which = [int(f) for f in OPTIONS["frames"].split(",")] if OPTIONS.get("frames") else None
        render_frames(ctx, os.path.abspath(OPTIONS.get("out", "frames")), which)
    if not bpy.app.background:                            # look through the camera
        for a in bpy.context.window.screen.areas:
            if a.type == "VIEW_3D":
                a.spaces.active.region_3d.view_perspective = "CAMERA"
                a.spaces.active.shading.type = "MATERIAL"


main()
'''


def pick(path, only=None, skip=()):
    """Top level definitions of a module, without its imports and docstring."""
    src = open(path).read()
    lines = src.split("\n")
    out = []
    for n in ast.parse(src).body:
        if isinstance(n, (ast.Import, ast.ImportFrom)) or (isinstance(n, ast.Expr) and isinstance(n.value, ast.Constant)):
            continue
        name = getattr(n, "name", None) or getattr(n.targets[0], "id", "")
        if (only and name not in only) or name in skip:
            continue
        first = n.lineno - 1
        out.append(("\n\n" if hasattr(n, "name") else "") + "\n".join(lines[first:n.end_lineno]))
    return "\n".join(out) + "\n"


def title(t):
    return f"\n\n# {'-' * 20} {t}\n"


ep = json.load(open("episodes/antique_shop_five_seconds/episode.json"))
ep = {k: ep[k] for k in ("id", "fps", "length", "exposure", "camera", "physics")}
text = json.dumps(ep, indent=1)
text = re.sub(r"\[\s+([-\d.]+),\s+([-\d.]+),\s+([-\d.]+)\s+\]", r"[\1, \2, \3]", text)
text = re.sub(r"\[\s+([\d.]+),\s+(\[[^\]]*\]|\"\w+\")\s+\]", r"[\1, \2]", text)
code = title("settings") + "EPISODE = " + text + "\n" + pick("ut/config.py", {"QUALITY", "srgb"})
code += title("assets on disk") + FETCH
code += title("maths and keys") + pick("ut/mathx.py", {"clamp", "mix", "smoother", "track", "Spring"}) + pick("ut/keys.py")
code += title("materials") + pick("ut/materials.py", skip={"toon", "flat", "ink", "light"})
code += title("objects") + pick("ut/assets.py")
code += title("room and light") + pick("ut/world.py", skip={"bulb"})
code += title("shared state") + pick("ut/context.py")
code += title("physics") + pick("ut/physics.py")
code += title("camera") + pick("ut/camera.py").replace("def prepare(", "def camera_prepare(").replace("def build(", "def camera_build(")
code += title("rendering") + pick("ut/render.py").replace("def setup(", "def render_setup(").replace("def frames(", "def render_frames(")
code += title("checks") + pick("ut/qa.py").replace("def run(ctx, path):", "def check(ctx, path=None):").replace('''    with open(path, "w") as h:
        json.dump(''', '''    if path:
        with open(path, "w") as h:
            json.dump(''')
code += title("the antique shop") + pick("sets/antique_shop.py").replace("def build(", "def build_set(")
for m in ("config", "materials", "world"):
    code = re.sub(rf"(?<![\w.\"])(?<!context\.)(?<!scene\.){m}\.(?=[A-Za-z_])", "", code)
code = code.replace('''    path = os.path.join(folder, next(f for f in sorted(os.listdir(folder)) if f.endswith((".gltf", ".glb"))))
''', "    path = need_model(asset_id)\n").replace("    folder = os.path.join(MODELS, asset_id)\n", "")
code = re.sub(r"    folder = os\.path\.join\(TEXTURES, tex\)\n    files = .*\n", '    files = {k: need(f"ph_tex/{tex}/{tex}_{k}_1k.jpg") for k in ("diff", "nor", "rough")}\n', code)
code = code.replace('os.path.join(SKIES, name + "_1k.hdr")', 'need(f"ph_sky/{name}_1k.hdr")').replace('os.path.join(SKIES, sky_id + "_1k.hdr")', 'need(f"ph_sky/{sky_id}_1k.hdr")')
code = code.replace("MODELS, TEXTURES, SKIES = (os.path.join(ASSETS, n) for n in (\"ph_models\", \"ph_tex\", \"ph_sky\"))\n", "")
# own collections per run, so running it twice is fine
code = code.replace('''        c = bpy.data.collections.get(name)
        if not c:
            c = bpy.data.collections.new(name)
''', '''        c = self.groups.get(name)
        if not c:
            c = self.groups[name] = bpy.data.collections.new(name)
''').replace("        self.events = []", "        self.groups = {}\n        self.events = []")
code = re.sub(r"(?m)^ +(from \.\S* import .*|import random)\n", "", code)
print(re.sub(r"\n{4,}", "\n\n\n", HEAD + code + MAIN).rstrip())
