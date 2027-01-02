"""casino_clock_tower.py: two connected casino rooms, as one file for Blender 4.3.2. No add-ons.

Set 1: a classic casino floor, numbers everywhere, no clocks, no daylight. Set 2: a Western slot room, 14 machines round a brick pillar
inside a 9.144 m (30 ft) four-sided Victorian clock tower. 25 s, 30 fps, 1080 x 1920. Timeline markers: AISLE 0 s, TOWER_TILT 11 s, CUTAWAY 18 s.
Collections: set1_*, set2_*, tower_brick_core, tower_shell, tower_shell_cut, tower_machines, tower_cut_light, character_guides
(CHAR_A1 to CHAR_B5: wire cards, 1.7 m, that never render), characters (Pip, Vesper, Otis: glossy 3D pixel people,
acted to the narration; hide this collection for clean rooms), tower_reveal (the cut opening, one slice per frame).

IN BLENDER       Scripting tab > Open > casino_clock_tower.py > Run Script. It builds in its own new scene and leaves your other scenes alone. Space plays it.
COMMAND LINE     blender -b --factory-startup -P casino_clock_tower.py -- --save casino.blend
                 blender -b --factory-startup -P casino_clock_tower.py -- --render final --out frames [--frames 1,75,150] [--gpu]
                 --render takes: layout, draft, review, preview (576x1024), hd (720x1280), final (1080x1920)
                 --report qa_report.json writes the result of the checks. --pack puts all pictures inside the saved .blend.

MODELS, TEXTURES (CC0, Poly Haven) are looked for in this order: --assets DIR or the variable UT_ASSETS, video/public next to this file's
repository, then a folder "ut_assets" in the home folder. What is missing is downloaded there once (about 60 MB).

TO CHANGE IT     EPISODE (just below) holds camera and focus. build_set() near the end holds the rooms and every object in them.
Axes: +Y down the aisle, X = 0 is its middle, Z up. Metres.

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
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree


# -------------------- settings
EPISODE = {
 "id": "casino_clock_tower",
 "fps": 30,
 "length": 25.0,
 "exposure": 0.0,
 "camera": {
  "switch": [
   {
    "at": 18.0,
    "name": "REVEAL"
   }
  ],
  "shots": [
   {
    "name": "AISLE",
    "from": 0,
    "to": 11.0,
    "lens": 27,
    "fstop": 2.2,
    "soft": 0.55,
    "aim_soft": 0.62,
    "path": [
     [0, [-1.34, 1.8, 1.24]],
     [1.95, [-1.33, 1.8, 1.245]],
     [3.3, [0.05, 2.6, 1.44]],
     [11.0, [0.14, 7.9, 1.4]]
    ],
    "aim": [
     [0, [-2.05, 1.79, 1.24]],
     [1.95, [-2.05, 1.79, 1.24]],
     [2.5, [-1.9, 3.3, 1.36]],
     [3.1, [-0.9, 7.0, 1.5]],
     [3.8, [0.1, 10.0, 1.56]],
     [11.0, [0.2, 18.5, 1.72]]
    ],
    "focus": [
     [0, [-2.01, 1.79, 1.15]],
     [1.8, "aim"],
     [3.8, "vesper_face"]
    ]
   },
   {
    "name": "TOWER_TILT",
    "from": 11.0,
    "to": 25.0,
    "lens": 22,
    "fstop": 4.0,
    "soft": 0.45,
    "aim_soft": 0.45,
    "path": [
     [11.0, [-2.7, 19.25, 0.44]],
     [12.4, [-2.7, 19.25, 0.44]],
     [15.8, [-2.6, 19.1, 0.5]],
     [18.6, [-2.6, 19.1, 0.5]],
     [25.0, [-2.35, 19.75, 1.5]]
    ],
    "aim": [
     [11.0, [-0.35, 25.0, 0.5]],
     [12.4, [-0.35, 25.0, 0.5]],
     [15.4, [0.0, 25.5, 4.25]],
     [18.6, [0.0, 25.5, 4.25]],
     [25.0, [0.0, 25.5, 4.55]]
    ],
    "focus": [
     [11.0, "otis_face"],
     [13.4, [-0.3, 24.4, 5.0]],
     [18.0, [-0.3, 24.9, 4.5]]
    ]
   }
  ]
 },
 "reveal": {
  "at": 18.0,
  "seconds": 0.6
 }
}
QUALITY = {
    "layout": dict(percent=25, samples=8, noise=0.2, bounces=2),
    "motion": dict(percent=33.3334, samples=10, noise=0.2, bounces=2),       # 360x640, only to judge the movement
    "draft": dict(percent=34, samples=16, noise=0.1, bounces=3),
    "review": dict(percent=50, samples=32, noise=0.05, bounces=4),
    "preview": dict(percent=53.3334, samples=16, noise=0.08, bounces=3),       # 576x1024, good enough to judge, about 40 s a frame on 4 cores
    "hd": dict(percent=66.667, samples=32, noise=0.05, bounces=4),
    "final": dict(percent=100, samples=96, noise=0.02, bounces=6),
}


def srgb(hex_color):
    """'#rrggbb' to linear RGB."""
    h = hex_color.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


# -------------------- assets on disk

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


# -------------------- maths and keys


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def mix(a, b, t):
    return a + (b - a) * t


def smooth(a, b, x):
    """Smoothstep from 0 at a to 1 at b."""
    if a == b:
        return 1.0 if x >= b else 0.0
    t = clamp((x - a) / (b - a))
    return t * t * (3 - 2 * t)


def smoother(a, b, x):
    """Quintic step: speed and acceleration are zero at both ends."""
    if a == b:
        return 1.0 if x >= b else 0.0
    t = clamp((x - a) / (b - a))
    return t * t * t * (t * (6 * t - 15) + 10)


def track(keys, t):
    """Smooth value from [(time, value), ...]; value = number or tuple."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            k = smoother(t0, t1, t)
            if isinstance(a, (tuple, list)):
                return tuple(mix(p, q, k) for p, q in zip(a, b))
            return mix(a, b, k)
    return keys[-1][1]


class Spring:
    """Damped spring that follows a target: follow-through, overlap, soft aim."""

    def __init__(self, value, freq=3.0, damping=0.5):
        self.x = list(value)
        self.v = [0.0] * len(self.x)
        self.w = 2 * math.pi * freq
        self.z = damping

    def step(self, target, dt, sub=8):
        h = dt / sub
        for _ in range(sub):
            for i, goal in enumerate(target):
                a = self.w * self.w * (goal - self.x[i]) - 2 * self.z * self.w * self.v[i]
                self.v[i] += a * h
                self.x[i] += self.v[i] * h
        return tuple(self.x)


class Keys:
    """Collects one value per frame, writes them as f-curves at the end."""

    def __init__(self, owner, n, label):
        self.owner, self.n, self.data, self.label = owner, n, {}, label

    def set(self, path, frame_index, values):
        for i, v in enumerate(values):
            self.data.setdefault((path, i), np.zeros(self.n))[frame_index] = v

    def write(self, first_frame, step=1.0, hold=()):
        """hold = indices whose value stays until the next key: a cut, without motion blur across it."""
        self.owner.animation_data_create()
        act = bpy.data.actions.new(self.label)
        self.owner.animation_data.action = act
        frames = first_frame + np.arange(self.n) * step
        kinds = np.full(self.n, 1, dtype=np.int32)
        for h in hold:
            kinds[h] = 0
        for (path, i), v in self.data.items():
            if np.ptp(v) < 1e-7 and path.startswith("key_blocks") and abs(v[0]) < 1e-7:
                continue
            fc = act.fcurves.new(path, index=i)
            fc.keyframe_points.add(self.n)
            co = np.empty(self.n * 2)
            co[0::2], co[1::2] = frames, v
            fc.keyframe_points.foreach_set("co", co)
            fc.keyframe_points.foreach_set("interpolation", kinds)     # linear, one key per frame
            fc.update()


def place(point, ctx, t):
    """A look target: 'camera', a mark or prop of the set, an actor, or a point."""
    if isinstance(point, (list, tuple)):
        return Vector(point)
    if point == "aim":                                   # whatever the camera points at (fast pans)
        return Vector(ctx.cam_aim[max(0, min(ctx.frames - 1, int(round(t * ctx.fps))))])
    if point == "camera":
        return Vector(ctx.camera_at(t))
    if callable(ctx.marks.get(point)):
        return Vector(ctx.marks[point](t))
    return Vector(ctx.marks[point])


# -------------------- materials
_cache = {}


def _new(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree.nodes, m.node_tree.links


def _image(path, data=False):
    img = bpy.data.images.load(path, check_existing=True)
    if data:
        img.colorspace_settings.name = "Non-Color"
    return img


def pbr(tex, scale=1.0, tint=(1, 1, 1), bump=1.0, rough=1.0, dirt=0.25, rotate=0.0):
    """Texture set <tex> from the PBR folder. scale = metres one tile covers. UVs are in metres."""
    key = ("pbr", tex, scale, tint, bump, rough, dirt, rotate)
    if key in _cache:
        return _cache[key]
    m, n, l = _new("pbr_" + tex)
    files = {k: need(f"ph_tex/{tex}/{tex}_{k}_1k.jpg") for k in ("diff", "nor", "rough")}
    uv = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / scale,) * 3
    mp.inputs["Rotation"].default_value = (0, 0, rotate)
    l.new(uv.outputs["UV"], mp.inputs["Vector"])
    bs = n.new("ShaderNodeBsdfPrincipled")
    out = n.new("ShaderNodeOutputMaterial")
    l.new(bs.outputs[0], out.inputs["Surface"])
    d = n.new("ShaderNodeTexImage")
    d.image = _image(files["diff"])
    l.new(mp.outputs[0], d.inputs[0])
    # large soft stains so that a tiled surface never has one flat shade
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 0.9
    ns.inputs["Detail"].default_value = 6
    geo = n.new("ShaderNodeNewGeometry")
    l.new(geo.outputs["Position"], ns.inputs["Vector"])
    ramp = n.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.3, 0.7
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 1 - dirt, 1 + dirt * 0.4
    l.new(ns.outputs["Fac"], ramp.inputs["Value"])
    mul = n.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = tint
    l.new(d.outputs[0], mul.inputs[0])
    mul2 = n.new("ShaderNodeVectorMath")
    mul2.operation = "SCALE"
    l.new(mul.outputs[0], mul2.inputs[0])
    l.new(ramp.outputs[0], mul2.inputs["Scale"])
    l.new(mul2.outputs[0], bs.inputs["Base Color"])
    if files["rough"]:
        r = n.new("ShaderNodeTexImage")
        r.image = _image(files["rough"], True)
        l.new(mp.outputs[0], r.inputs[0])
        rm = n.new("ShaderNodeMath")
        rm.operation = "MULTIPLY"
        rm.inputs[1].default_value = rough
        l.new(r.outputs[0], rm.inputs[0])
        l.new(rm.outputs[0], bs.inputs["Roughness"])
    if files["nor"]:
        t = n.new("ShaderNodeTexImage")
        t.image = _image(files["nor"], True)
        l.new(mp.outputs[0], t.inputs[0])
        nm = n.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = bump
        l.new(t.outputs[0], nm.inputs["Color"])
        l.new(nm.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def simple(name, color, rough=0.5, metal=0.0, wear=0.2, bump=0.12):
    """Procedural painted or metal surface with wear."""
    key = ("simple", name, color, rough, metal)
    if key in _cache:
        return _cache[key]
    m, n, l = _new(name)
    bs = n.new("ShaderNodeBsdfPrincipled")
    out = n.new("ShaderNodeOutputMaterial")
    l.new(bs.outputs[0], out.inputs[0])
    tc = n.new("ShaderNodeTexCoord")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 14
    ns.inputs["Detail"].default_value = 8
    l.new(tc.outputs["Object"], ns.inputs["Vector"])
    cr = n.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.35, 0.68
    cr.color_ramp.elements[0].color = (*[c * (1 - wear) for c in color], 1)
    cr.color_ramp.elements[1].color = (*[min(1, c * (1 + wear)) for c in color], 1)
    l.new(ns.outputs["Fac"], cr.inputs[0])
    l.new(cr.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    bp = n.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    l.new(ns.outputs["Fac"], bp.inputs["Height"])
    l.new(bp.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def canvas(name, path):
    """A picture on canvas: colours smeared like brush strokes, a warm varnish, woven bump."""
    m, n, l = _new("canvas_" + name)
    uv = n.new("ShaderNodeUVMap")
    ns = n.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 170
    ns.inputs["Detail"].default_value = 2
    l.new(uv.outputs[0], ns.inputs["Vector"])
    mx = n.new("ShaderNodeVectorMath")
    mx.operation = "MULTIPLY_ADD"
    mx.inputs[1].default_value = (0.010, 0.014, 0)
    l.new(ns.outputs["Color"], mx.inputs[0])
    l.new(uv.outputs[0], mx.inputs[2])
    im = n.new("ShaderNodeTexImage")
    im.image = bpy.data.images.load(path, check_existing=True)
    l.new(mx.outputs[0], im.inputs[0])
    tone = n.new("ShaderNodeGamma")
    tone.inputs[1].default_value = 0.8
    l.new(im.outputs[0], tone.inputs[0])
    var = n.new("ShaderNodeMix")
    var.data_type, var.blend_type = "RGBA", "MULTIPLY"
    var.clamp_result = True
    var.inputs[0].default_value = 1
    var.inputs[7].default_value = (0.80, 0.62, 0.42, 1)
    l.new(tone.outputs[0], var.inputs[6])
    bs = n.new("ShaderNodeBsdfPrincipled")
    bs.inputs["Roughness"].default_value = 0.42
    l.new(var.outputs[2], bs.inputs["Base Color"])
    bp = n.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    bp.inputs["Distance"].default_value = 0.004
    l.new(ns.outputs["Fac"], bp.inputs["Height"])
    l.new(bp.outputs[0], bs.inputs["Normal"])
    out = n.new("ShaderNodeOutputMaterial")
    l.new(bs.outputs[0], out.inputs[0])
    return m


def art(name, glow=0.0, rough=0.35, tile=None, coat=0.0, bump=0.0, tint=(1, 1, 1), dark=False):
    """Our own printed or back-lit graphic. glow = own light. tile = metres one picture covers (UVs in metres); none = picture fills the card."""
    key = ("art", name, glow, rough, tile, coat, bump, tint, dark)
    if key in _cache:
        return _cache[key]
    m, n, l = _new("art_" + name.split("/")[-1])
    bs, out, im, uv = (n.new("ShaderNode" + k) for k in ("BsdfPrincipled", "OutputMaterial", "TexImage", "TexCoord"))
    l.new(bs.outputs[0], out.inputs[0])
    im.image = _image(need(f"ut_art/{name}.jpg"))
    im.extension = "REPEAT"
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1 / tile,) * 3 if tile else (1, 1, 1)
    l.new(uv.outputs["UV"], mp.inputs[0])
    l.new(mp.outputs[0], im.inputs[0])
    mul = n.new("ShaderNodeMix")
    mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
    mul.inputs[0].default_value = 1
    mul.inputs[7].default_value = (*tint, 1)
    l.new(im.outputs[0], mul.inputs[6])
    if dark:                                             # a backdrop: only its own light, no spots from lamps on it
        bs.inputs["Base Color"].default_value = (0, 0, 0, 1)
        bs.inputs["Specular IOR Level"].default_value = 0
    else:
        l.new(mul.outputs[2], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Coat Weight"].default_value = coat
    bs.inputs["Coat Roughness"].default_value = 0.06
    if glow:
        l.new(mul.outputs[2], bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value = glow
        m.cycles.emission_sampling = "NONE"              # many small screens: they shine, the lamps do the lighting
    if bump:
        ns = n.new("ShaderNodeTexNoise")
        ns.inputs["Scale"].default_value = 260
        l.new(uv.outputs["UV"], ns.inputs["Vector"])
        bp = n.new("ShaderNodeBump")
        bp.inputs["Strength"].default_value = bump
        bp.inputs["Distance"].default_value = 0.004
        l.new(ns.outputs["Fac"], bp.inputs["Height"])
        l.new(bp.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def brushed(name, color, rough=0.3):
    """Brushed metal: fine lines along the piece, darker in worn places."""
    key = ("brushed", name, color, rough)
    if key in _cache:
        return _cache[key]
    m, n, l = _new(name)
    bs, out, tc, mp, fine, wear, cr, rr, bp = (n.new("ShaderNode" + k) for k in ("BsdfPrincipled", "OutputMaterial", "TexCoord", "Mapping", "TexNoise", "TexNoise", "ValToRGB", "MapRange", "Bump"))
    l.new(bs.outputs[0], out.inputs[0])
    l.new(tc.outputs["UV"], mp.inputs[0])
    mp.inputs["Scale"].default_value = (6, 420, 6)
    l.new(mp.outputs[0], fine.inputs["Vector"])
    fine.inputs["Scale"].default_value = 1
    fine.inputs["Detail"].default_value = 3
    l.new(tc.outputs["Object"], wear.inputs["Vector"])
    wear.inputs["Scale"].default_value = 5
    wear.inputs["Detail"].default_value = 7
    cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.34, 0.66
    cr.color_ramp.elements[0].color = (*[c * 0.55 for c in color], 1)
    cr.color_ramp.elements[1].color = (*color, 1)
    l.new(wear.outputs["Fac"], cr.inputs[0])
    l.new(cr.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = 1
    l.new(fine.outputs["Fac"], rr.inputs[0])
    rr.inputs[3].default_value, rr.inputs[4].default_value = rough * 0.75, rough * 1.35
    l.new(rr.outputs[0], bs.inputs["Roughness"])
    bp.inputs["Strength"].default_value = 0.10
    bp.inputs["Distance"].default_value = 0.0008
    l.new(fine.outputs["Fac"], bp.inputs["Height"])
    l.new(bp.outputs[0], bs.inputs["Normal"])
    _cache[key] = m
    return m


def lamp(name, color, strength):
    """Glass of a bulb or shade that is switched on. Shines to the eye; the light in the room comes from real lamps beside it."""
    key = ("lamp", name, color, strength)
    if key not in _cache:
        m, n, l = _new(name)
        e, o = n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
        w = n.new("ShaderNodeLayerWeight")
        r = n.new("ShaderNodeValToRGB")
        r.color_ramp.elements[0].color = (*[min(1, c * 1.10 + 0.03) for c in color], 1)
        r.color_ramp.elements[1].color = (*[c * 0.5 for c in color], 1)
        l.new(w.outputs["Facing"], r.inputs[0])
        ns, tc, mx = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMix")      # uneven old glass, never one flat tone
        ns.inputs["Scale"].default_value = 2.3
        ns.inputs["Detail"].default_value = 4
        l.new(tc.outputs["Object"], ns.inputs["Vector"])
        cr = n.new("ShaderNodeValToRGB")
        cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = 0.34, 0.64
        cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = (0.50, 0.34, 0.20, 1), (1, 1, 1, 1)
        l.new(ns.outputs["Fac"], cr.inputs[0])
        mx.data_type, mx.blend_type = "RGBA", "MULTIPLY"
        mx.inputs[0].default_value = 1
        l.new(r.outputs[0], mx.inputs[6])
        l.new(cr.outputs[0], mx.inputs[7])
        l.new(mx.outputs[2], e.inputs[0])
        e.inputs[1].default_value = strength
        l.new(e.outputs[0], o.inputs[0])
        m.cycles.emission_sampling = "NONE"
        _cache[key] = m
    return _cache[key]


# -------------------- objects
_lib = {}


def _clear_glass(m):
    """The packs store glass with a picture that has no alpha, so it loads as a solid pane. Give it real, clear glass."""
    if m.get("ut_glass"):
        return
    m["ut_glass"] = 1
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    clear, shine, mx, fr, out = (n.new("ShaderNode" + k) for k in ("BsdfTransparent", "BsdfGlossy", "MixShader", "LayerWeight", "OutputMaterial"))
    clear.inputs[0].default_value = (0.95, 0.97, 0.96, 1)
    shine.inputs["Roughness"].default_value = 0.04
    fr.inputs[0].default_value = 0.22
    l.new(fr.outputs["Fresnel"], mx.inputs[0])
    l.new(clear.outputs[0], mx.inputs[1])
    l.new(shine.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], out.inputs[0])


def _load(asset_id, parts=None):
    key = (asset_id, parts)
    if key in _lib:
        return _lib[key]
    path = need_model(asset_id)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH" and (parts is None or any(p in o.name for p in parts))]
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in meshes:
        m = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = m
        o.data = o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    me = obj.data
    me.transform(obj.matrix_world)
    xs, ys, zs = zip(*[v.co for v in me.vertices])
    me.transform(Matrix.Translation((-(min(xs) + max(xs)) / 2, -(min(ys) + max(ys)) / 2, -min(zs))))
    for m in me.materials:
        if m and "glass" in m.name.lower() and "magnif" not in m.name.lower():
            _clear_glass(m)
    me.name = "lib_" + asset_id
    me.update()
    for o in [o for o in bpy.data.objects if o not in before]:
        bpy.data.objects.remove(o, do_unlink=True)
    me.use_fake_user = True
    _lib[key] = me
    return me


def size(asset_id, parts=None):
    me = _load(asset_id, parts)
    xs, ys, zs = zip(*[v.co for v in me.vertices])
    return Vector((max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)))


def prop(ctx, asset_id, x, y, z=0.0, rot=0.0, height=None, rest=None, mount=None, parts=None, name=None, tilt=None):
    """Set a prop down. z = height of its base.
    rest = a height above a table or shelf: the prop is dropped from there onto the surface (ray cast), so it can not float.
    mount = 'wall' or 'ceiling' for things that hang. rot in degrees."""
    me = _load(asset_id, parts)
    s = 1.0
    if height:
        s = height / max(v.co.z for v in me.vertices)
    obj = bpy.data.objects.new(name or asset_id, me)
    ctx.collection("props").objects.link(obj)
    if rest is not None:
        bpy.context.view_layer.update()
        hit, loc, *_ = bpy.context.scene.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, rest)), Vector((0, 0, -1)))
        if not hit:
            raise ValueError(f"{asset_id}: nothing below ({x:.2f}, {y:.2f}, {rest:.2f}) to stand on")
        z = loc.z
        f = size(asset_id, parts) * s * 0.36                # worn boards are not flat: stand on the highest point under the foot
        dg = bpy.context.evaluated_depsgraph_get()
        a = math.radians(rot)
        for i in range(-2, 3):
            for j in range(-2, 3):
                dx, dy = f.x * i / 2, f.y * j / 2
                q = Vector((x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a), min(rest, loc.z + 0.03)))
                ok, w, *_ = bpy.context.scene.ray_cast(dg, q, Vector((0, 0, -1)))
                if ok and abs(w.z - loc.z) < 0.02:
                    z = max(z, w.z)
    r = Matrix.Rotation(math.radians(rot), 4, "Z")
    if tilt:
        r = r @ Matrix.Rotation(math.radians(tilt[0]), 4, "X") @ Matrix.Rotation(math.radians(tilt[1]), 4, "Y")
    obj.matrix_world = Matrix.Translation((x, y, z + 0.0005)) @ r @ Matrix.Scale(s, 4)
    ctx.props.append(dict(obj=obj, id=asset_id, mount=mount))
    return obj


def boards(ctx, shelf, clear=0.13):
    """Heights of the boards of a shelf, and the free space above each, found by casting rays down through it."""
    bpy.context.view_layer.update()
    p = [shelf.matrix_world @ v.co for v in shelf.data.vertices]
    lo, hi = [min(q[i] for q in p) for i in range(3)], [max(q[i] for q in p) for i in range(3)]
    x, y = lo[0] + (hi[0] - lo[0]) * 0.37, (lo[1] + hi[1]) / 2
    inv = shelf.matrix_world.inverted()
    z, above, out = hi[2] + 0.2, hi[2] + 0.75, []
    while True:
        ok, loc, no, _ = shelf.ray_cast(inv @ Vector((x, y, z)), inv.to_3x3() @ Vector((0, 0, -1)))
        if not ok:
            break
        w = shelf.matrix_world @ loc
        up = (shelf.matrix_world.to_3x3() @ no).z > 0.5
        if up:
            if above - w.z > clear and w.z > 0.03:
                out.append((w.z, above - w.z))
        else:
            pass
        above = w.z
        z = w.z - 0.004
    return out, lo, hi


def stock(ctx, shelf, goods, rng, side=0.06, front=0.0):
    """Fill every board with goods that fit, side by side, never touching."""
    found, lo, hi = boards(ctx, shelf)
    depth = hi[1] - lo[1] - 0.09                  # the back panel and the front edge need their room
    y = (lo[1] + hi[1]) / 2 - 0.012 + front
    i = rng.randrange(len(goods))
    for z, room in found:
        inv = shelf.matrix_world.inverted()
        mid = inv @ Vector((lo[0] + (hi[0] - lo[0]) * 0.44, y, z + room * 0.4))
        ends = []
        for sx in (-1, 1):                               # the real inner faces of the sides
            ok, w, *_ = shelf.ray_cast(mid, inv.to_3x3() @ Vector((sx, 0, 0)))
            e = (shelf.matrix_world @ w).x if ok else (lo[0] if sx < 0 else hi[0]) - sx * side
            ends.append(e - sx * 0.014)
        x, right = ends
        misses = 0
        while x < right - 0.05 and misses < len(goods):
            a, h, rot = goods[i % len(goods)]
            i += 1
            s = size(a)
            k = min(h, room * 0.86) / s.z
            w, d = (s.y, s.x) if rot in (90, -90) else (s.x, s.y)
            w, d = w * k, d * k
            if k * s.z < h * 0.6 or d > depth or x + w > right:
                misses += 1
                continue
            misses = 0
            prop(ctx, a, x + w / 2, y + rng.uniform(-1, 1) * max(0, (depth - d) / 2) * 0.5, rest=z + min(room, 0.1) * 0.8, rot=rot, height=k * s.z)
            x += w + rng.uniform(0.012, 0.05)
    return len(found)


# -------------------- room and light


def box(ctx, name, lo, hi, mat, bevel=0.0, solid=True):
    """Axis aligned box from corner to corner."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    c = [bm.verts.new((x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([c[i] for i in f])
    bm.normal_update()
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES", profile=0.6)
        bm.normal_update()
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        long_side = max(range(3), key=lambda i: hi[i] - lo[i])
        for lp in f.loops:
            p = lp.vert.co
            u, v = p[a], p[b]
            if b == long_side and ax != long_side:      # grain runs along the plank
                u, v = v, u
            lp[uv].uv = (u, v)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ctx.collection("room").objects.link(ob)
    if solid:
        ctx.solids.append(ob)
    return ob


def wall_with_window(ctx, name, x0, x1, y, h, win, mat, thick=0.18):
    """Wall along X at depth y with a real hole. win = (x0, x1, z0, z1)."""
    a, b, c, d = win
    for i, (lo, hi) in enumerate([((x0, 0), (a, h)), ((b, 0), (x1, h)), ((a, 0), (b, c)), ((a, d), (b, h))]):
        box(ctx, f"{name}_{i}", (lo[0], y, lo[1]), (hi[0], y + thick, hi[1]), mat)


def window(ctx, win, y, wood, bars=(2, 3), depth=0.18):
    a, b, c, d = win
    t = 0.07
    for i, (lo, hi) in enumerate([((a - t, c - t), (a, d + t)), ((b, c - t), (b + t, d + t)), ((a, d), (b, d + t)), ((a, c - t), (b, c))]):
        box(ctx, f"win_frame{i}", (lo[0], y - 0.035, lo[1]), (hi[0], y + 0.03, hi[1]), wood, 0.008)
    box(ctx, "win_sill", (a - 0.14, y - 0.15, c - 0.11), (b + 0.14, y + 0.02, c - 0.065), wood, 0.01)
    for i in range(1, bars[0]):
        x = a + (b - a) * i / bars[0]
        box(ctx, f"win_v{i}", (x - 0.02, y + 0.05, c), (x + 0.02, y + 0.09, d), wood, 0.005)
    for i in range(1, bars[1]):
        z = c + (d - c) * i / bars[1]
        box(ctx, f"win_h{i}", (a, y + 0.05, z - 0.018), (b, y + 0.09, z + 0.018), wood, 0.005)


def trim(ctx, x0, x1, y, h, wood, skip=()):
    """Skirting, panelled lower wall, rail and cornice on a back wall."""
    box(ctx, "skirting", (x0, y - 0.03, 0), (x1, y, 0.14), wood, 0.006)
    box(ctx, "panel_back", (x0, y - 0.012, 0.14), (x1, y, 0.92), wood)
    box(ctx, "rail", (x0, y - 0.05, 0.92), (x1, y, 0.985), wood, 0.012)
    box(ctx, "cornice", (x0, y - 0.09, h - 0.12), (x1, y, h), wood, 0.02)
    n = int((x1 - x0) / 0.62)
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        box(ctx, f"stile{i}", (x - 0.045, y - 0.03, 0.14), (x + 0.045, y, 0.92), wood, 0.006)


def sky(ctx, name, strength=1.0, rotate=0.0):
    w = bpy.data.worlds.new("sky")
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    bg = n["Background"]
    e = n.new("ShaderNodeTexEnvironment")
    e.image = bpy.data.images.load(need(f"ph_sky/{name}_1k.hdr"), check_existing=True)
    m = n.new("ShaderNodeMapping")
    m.inputs["Rotation"].default_value = (0, 0, math.radians(rotate))
    t = n.new("ShaderNodeTexCoord")
    l.new(t.outputs["Generated"], m.inputs[0])
    l.new(m.outputs[0], e.inputs[0])
    l.new(e.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = strength


def aim(ob, target):
    ob.rotation_euler = (Vector(target) - ob.location).to_track_quat("-Z", "Y").to_euler()


def sun(ctx, direction, strength, color=(1, 0.86, 0.66), angle=1.2):
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.color, d.angle = strength, color, math.radians(angle)
    o = bpy.data.objects.new("sun", d)
    ctx.collection("lights").objects.link(o)
    o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()
    return o


def area(ctx, name, loc, target, power, size=1.0, color=(1, 1, 1), size_y=None):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.color, d.size = power, color, size
    if size_y:
        d.shape, d.size_y = "RECTANGLE", size_y
    o = bpy.data.objects.new(name, d)
    ctx.collection("lights").objects.link(o)
    o.location = loc
    aim(o, target)
    o.visible_camera = False
    return o


def bulb(ctx, name, loc, power, color=(1, 0.62, 0.28), radius=0.04):
    d = bpy.data.lights.new(name, "POINT")
    d.energy, d.color, d.shadow_soft_size = power, color, radius
    o = bpy.data.objects.new(name, d)
    ctx.collection("lights").objects.link(o)
    o.location = loc
    return o


def painting(ctx, name, x, y, z, w, h, sky_id, gold, window=(0.1, 0.4, 0.42, 0.62)):
    """A framed landscape on a wall that faces -Y. The picture is a cut-out of one of the panoramas, painted over with brush noise."""
    b = 0.055
    for i, (lo, hi) in enumerate([((x - w / 2 - b, z - h / 2 - b), (x - w / 2, z + h / 2 + b)), ((x + w / 2, z - h / 2 - b), (x + w / 2 + b, z + h / 2 + b)), ((x - w / 2, z + h / 2), (x + w / 2, z + h / 2 + b)), ((x - w / 2, z - h / 2 - b), (x + w / 2, z - h / 2))]):
        box(ctx, f"{name}_frame{i}", (lo[0], y - 0.045, lo[1]), (hi[0], y, hi[1]), gold, 0.012, solid=False)
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x - w / 2, y - 0.012, z - h / 2), (x + w / 2, y - 0.012, z - h / 2), (x + w / 2, y - 0.012, z + h / 2), (x - w / 2, y - 0.012, z + h / 2)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    u0, u1, v0, v1 = window
    for lp, c in zip(uv.data, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
        lp.uv = c
    me.materials.append(canvas(name, need(f"ph_sky/{sky_id}_1k.hdr")))
    o = bpy.data.objects.new(name, me)
    ctx.collection("room").objects.link(o)
    return o


def dust(ctx, lo, hi, count, seed=3, size=0.0016):
    """Dust in the air: real specks that drift slowly and shine where the sun hits them."""
    rng = random.Random(seed)
    m = simple("dust", (0.95, 0.88, 0.75), 0.9)
    groups = 6
    for g in range(groups):
        verts, faces = [], []
        for _ in range(count // groups):
            c = Vector([rng.uniform(lo[i], hi[i]) for i in range(3)])
            r = size * rng.uniform(0.5, 1.5)
            k = len(verts)
            verts += [c + Vector(q) * r for q in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
            faces += [(k + a, k + b, k + e) for a, b, e in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5))]
        me = bpy.data.meshes.new(f"dust{g}")
        me.from_pydata([tuple(v) for v in verts], [], faces)
        me.materials.append(m)
        o = bpy.data.objects.new(f"dust{g}", me)
        ctx.collection("air").objects.link(o)
        o.visible_shadow = False
        k = Keys(o, ctx.frames, f"dust{g}")
        a, b, e = (rng.uniform(0, 6) for _ in range(3))
        for i in range(ctx.frames):
            t = i / ctx.fps
            k.set("location", i, (0.05 * math.sin(t * 0.5 + a) + 0.012 * t, 0.04 * math.sin(t * 0.6 + b), 0.04 * math.sin(t * 0.4 + e) - 0.008 * t))
        k.write(1)


# -------------------- modelling kit


class Build:
    def __init__(self):
        self.v, self.f, self.m, self.uv, self.smooth, self.mats = [], [], [], [], [], []
        self.M = Matrix()                                # place for the parts that follow

    def _mat(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def add(self, verts, faces, mat, uvs=None, smooth=False, grain=None):
        """uvs: one list per face, or None for a projection in metres with the grain along the long side."""
        k, i = len(self.v), self._mat(mat)
        verts = [Vector(p) for p in verts]
        if uvs is None:
            lo = [min(p[a] for p in verts) for a in range(3)]
            hi = [max(p[a] for p in verts) for a in range(3)]
            g = grain if grain is not None else max(range(3), key=lambda a: hi[a] - lo[a])
            o = (hash((round(lo[0], 2), round(lo[1], 2), round(lo[2], 2))) % 97) / 31      # no two boards the same
            uvs = []
            for f in faces:
                n = Vector((0, 0, 0))
                for a in range(len(f)):
                    n += verts[f[a]].cross(verts[f[(a + 1) % len(f)]])
                ax = max(range(3), key=lambda a: abs(n[a]))
                p, q = [a for a in range(3) if a != ax]
                if q == g:
                    p, q = q, p
                uvs.append([(verts[a][p] + o, verts[a][q] + o) for a in f])
        self.v += [self.M @ p for p in verts]
        for f, u in zip(faces, uvs):
            self.f.append(tuple(a + k for a in f))
            self.uv += u
            self.m.append(i)
            self.smooth.append(smooth)
        return self

    def box(self, lo, hi, mat, bevel=0.0, grain=None, seg=1):
        bm = bmesh.new()
        c = [bm.verts.new((x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([c[i] for i in f])
        return self._bm(bm, mat, bevel, grain, seg)

    def prism(self, profile, x0, x1, mat, bevel=0.0, axis="x", seg=1):
        """Closed outline [(y, z), ...] pulled from x0 to x1 (axis 'y': outline is (x, z))."""
        bm = bmesh.new()
        P = (lambda x, a, b: (x, a, b)) if axis == "x" else (lambda y, a, b: (a, y, b))
        A = [bm.verts.new(P(x0, *p)) for p in profile]
        B = [bm.verts.new(P(x1, *p)) for p in profile]
        n = len(profile)
        bm.faces.new(A)
        bm.faces.new(B[::-1])
        for i in range(n):
            bm.faces.new((A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self._bm(bm, mat, bevel, None, seg)

    def _bm(self, bm, mat, bevel, grain, seg):
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.6, clamp_overlap=True)
        bm.verts.index_update()
        bm.normal_update()
        self.add([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat, grain=grain)
        bm.free()
        return self

    def lathe(self, profile, at, mat, n=20, axis="z", smooth=True):
        """Turned part: [(radius, height), ...] about an axis through 'at'. Ends are closed."""
        V, F, U = [], [], []
        P = {"z": lambda a, r, h: (r * math.cos(a), r * math.sin(a), h), "x": lambda a, r, h: (h, r * math.cos(a), r * math.sin(a)), "y": lambda a, r, h: (r * math.cos(a), -h, r * math.sin(a))}[axis]
        prof = [(max(r, 0.0002), h) for r, h in profile]
        for r, h in prof:
            V += [Vector(at) + Vector(P(2 * math.pi * j / n, r, h)) for j in range(n)]
        for i in range(len(prof) - 1):
            for j in range(n):
                k = (j + 1) % n
                F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
                R = max(prof[i][0], 0.02) * 2 * math.pi / n
                U.append([(j * R, prof[i][1]), ((j + 1) * R, prof[i][1]), ((j + 1) * R, prof[i + 1][1]), (j * R, prof[i + 1][1])])
        F += [tuple(range(n))[::-1], tuple((len(prof) - 1) * n + j for j in range(n))]
        U += [[(V[a].x, V[a].y) for a in F[-2]], [(V[a].x, V[a].y) for a in F[-1]]]
        return self.add(V, F, mat, U, smooth)

    def ring(self, profile, at, mat, n=40, axis="y"):
        """Closed hoop: the outline [(radius, height), ...] goes all the way round."""
        P = {"z": lambda a, r, h: (r * math.cos(a), r * math.sin(a), h), "y": lambda a, r, h: (r * math.cos(a), -h, r * math.sin(a))}[axis]
        k = len(profile)
        V = [Vector(at) + Vector(P(2 * math.pi * j / n, r, h)) for r, h in profile for j in range(n)]
        F = [(i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j) for i in range(k) for j in range(n)]
        return self.add(V, F, mat, None, False)

    def disc(self, c, r, depth, face, edge, n=64):
        """Round plate that faces -Y with a picture on its front; a closed solid."""
        c = Vector(c)
        A = [c + Vector((r * math.cos(2 * math.pi * j / n), 0, r * math.sin(2 * math.pi * j / n))) for j in range(n)]
        B = [p + Vector((0, depth, 0)) for p in A]
        k = len(self.v)
        self.add(A + B, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]], face, [[(0.5 + 0.5 * math.cos(2 * math.pi * j / n), 0.5 + 0.5 * math.sin(2 * math.pi * j / n)) for j in range(n)]] * 2)
        i = self._mat(edge)
        for j in range(n):
            self.f.append((k + j, k + n + j, k + n + (j + 1) % n, k + (j + 1) % n))
            self.uv += [(0, 0), (0, depth), (0.1, depth), (0.1, 0)]
            self.m.append(i)
            self.smooth.append(True)
        return self

    def slab(self, h0, z0, h1, z1, th, mat, x0=None, x1=None):
        """Sloping side of a four-sided roof on the -Y side: half width h0 at z0, h1 at z1. Closed."""
        a, b = x0 if x0 is not None else h0, x1 if x1 is not None else h1
        V = [(-a, -h0, z0), (a, -h0, z0), (b, -h1, z1), (-b, -h1, z1), (-a + th, -h0 + th, z0), (a - th, -h0 + th, z0), (b - th, -h1 + th, z1), (-b + th, -h1 + th, z1)]
        return self.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], mat, grain=2)

    def tube(self, pts, r, mat, n=8):
        pts = [Vector(p) for p in pts]
        V, F = [], []
        up = Vector((0.013, 0.021, 1)).normalized()
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.cross(up if abs(d.dot(up)) < 0.95 else Vector((1, 0, 0))).normalized()
            b = d.cross(a)
            V += [p + (a * math.cos(2 * math.pi * j / n) + b * math.sin(2 * math.pi * j / n)) * r for j in range(n)]
        for i in range(len(pts) - 1):
            F += [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for j in range(n)]
        F += [tuple(range(n)), tuple((len(pts) - 1) * n + j for j in range(n))[::-1]]
        return self.add(V, F, mat, None, True)

    def card(self, c, right, up, mat, thick=0.0, edge=None):
        """A picture: centre, half-width vector, half-height vector. thick > 0 = a closed plate with the picture on its front."""
        c, r, u = Vector(c), Vector(right), Vector(up)
        P = [c - r - u, c + r - u, c + r + u, c - r + u]
        self.add(P, [(0, 1, 2, 3)], mat, [[(0, 0), (1, 0), (1, 1), (0, 1)]])
        if thick:
            n = r.cross(u).normalized() * thick
            Q = [p - n for p in P]
            self.add(P + Q, [(7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], edge or mat)
        return self

    def reel(self, x0, x1, y, z, r, mat, u0, u1, view=0.95, n=14):
        """Curved reel strip that bulges to -Y; the picture covers 'view' radians up and down."""
        V, F, U = [], [], []
        for i in range(n + 1):
            a = -view + 2 * view * i / n
            V += [(x0, y - r * math.cos(a) + r, z + r * math.sin(a)), (x1, y - r * math.cos(a) + r, z + r * math.sin(a))]
        for i in range(n):
            k = i * 2
            F.append((k, k + 1, k + 3, k + 2))
            U.append([(u0, i / n), (u1, i / n), (u1, (i + 1) / n), (u0, (i + 1) / n)])
        return self.add(V, F, mat, U, True)

    def drum(self, x0, x1, r, mat, u0, u1, n=54):
        """Turning reel about the X axis; the middle row of the picture faces -Y."""
        V, F, U = [], [], []
        for i in range(n):
            a = 2 * math.pi * i / n
            V += [(x0, -r * math.cos(a), r * math.sin(a)), (x1, -r * math.cos(a), r * math.sin(a))]
        for i in range(n):
            j, a, b = (i + 1) % n, 0.5 + i / n, 0.5 + (i + 1) / n
            F.append((i * 2, i * 2 + 1, j * 2 + 1, j * 2))
            U.append([(u0, a), (u1, a), (u1, b), (u0, b)])
        return self.add(V, F, mat, U, True)

    def mesh(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set("material_index", self.m)
        me.polygons.foreach_set("use_smooth", self.smooth)
        uv = me.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", [c for p in self.uv for c in p])
        me.update()
        return me


def put(ctx, me, name, at=(0, 0, 0), rot=0.0, group="props", kind="prop", mount=None):
    """Place a built mesh. kind: 'prop' and 'solid' are both measured by the checker; 'free' is not."""
    o = bpy.data.objects.new(name, me)
    ctx.collection(group).objects.link(o)
    o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(math.radians(rot), 4, "Z")
    if kind == "prop":
        ctx.props.append(dict(obj=o, id=name.split(".")[0], mount=mount))
    elif kind == "solid":
        ctx.solids.append(o)
    return o


def cutaway(ctx, obj, x, y, keep_x, keep_y, mat, name, group):
    """Copy of a mesh of closed solids with one corner sliced out (everything on the far side of BOTH planes). Cut faces are closed and get 'mat'.
    The corner removed is x' on the side -keep_x and y' on the side -keep_y."""
    me = obj.data.copy()
    me.name = name
    k = len(me.materials)
    me.materials.append(mat)
    M = obj.matrix_world

    def half(bm, co, no):
        """keep the side no points to"""
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_inner=True, clear_outer=False, dist=1e-6)
        edges = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge) and e.is_boundary]
        seen = set()
        for e in edges:                                  # close every loop on its own
            if e in seen:
                continue
            loop, stack = [], [e]
            while stack:
                q = stack.pop()
                if q in seen:
                    continue
                seen.add(q)
                loop.append(q)
                stack += [w for v in q.verts for w in v.link_edges if w in edges_set(edges) and w not in seen]
            try:
                fs = bmesh.ops.contextual_create(bm, geom=loop)["faces"]
            except RuntimeError:
                fs = []
            for f in fs:
                f.material_index = k

    cache = {}

    def edges_set(e):
        return cache.setdefault(id(e), set(e))

    inv = M.inverted()
    px, py = inv @ Vector((x, y, 0)), inv @ Vector((x, y, 0))
    nx, ny = inv.to_3x3() @ Vector((keep_x, 0, 0)), inv.to_3x3() @ Vector((0, keep_y, 0))
    a = bmesh.new()
    a.from_mesh(me)
    half(a, px, nx)
    cache.clear()
    b = bmesh.new()
    b.from_mesh(me)
    half(b, px, -nx)
    cache.clear()
    half(b, py, ny)
    t = bpy.data.meshes.new("tmp")
    b.to_mesh(t)
    a.from_mesh(t)
    uv = a.loops.layers.uv.active
    for f in a.faces:                                    # cut faces get UVs in metres
        if f.material_index == k and uv:
            for lp in f.loops:
                c = lp.vert.co
                lp[uv].uv = (c.z, c.x + c.y)
    a.to_mesh(me)
    a.free()
    b.free()
    bpy.data.meshes.remove(t)
    return put(ctx, me, name, M.translation, 0, group, "free")


# -------------------- shared state


class Context:
    def __init__(self, episode, quality="review", folder="."):
        self.ep, self.quality, self.folder = episode, quality, folder
        self.fps = episode.get("fps", 30)
        self.frames = round(episode["length"] * self.fps)
        self.props = []          # dict(obj, id, mount)
        self.solids = []         # floor, walls, trim
        self.named = {}          # props the story uses
        self.actors = {}
        self.marks = {}          # places: a point, or a function of time
        self.groups = {}
        self.events = []         # footsteps, impacts, words
        self.sim = {}            # simulated props
        self.floor_z = 0.0
        self.camera = None
        self.checks = []         # extra rules a set brings along: function(ctx, rule)
        self.start_of = {}

    def path(self, name):
        return os.path.join(self.folder, name)

    def collection(self, name):
        c = self.groups.get(name)
        if not c:
            c = self.groups[name] = bpy.data.collections.new(name)
            bpy.context.scene.collection.children.link(c)
        return c

    def freeze_marks(self):
        """Middle of every named prop, where it stands before anything happens."""
        bpy.context.view_layer.update()
        for n, o in self.named.items():
            p = [o.matrix_world @ v.co for v in o.data.vertices]
            c = Vector([(min(q[i] for q in p) + max(q[i] for q in p)) / 2 for i in range(3)])
            self.start_of[n] = (c, min(q.z for q in p), max(q.z for q in p))
            self.marks.setdefault(n, c)

    def touch_path(self, action, t):
        """Finger tip path of a 'touch': points relative to the middle of the prop at rest."""
        c, *_ = self.start_of[action["at"]]
        return c + Vector(track([(k, tuple(v)) for k, v in action["path"]], t))

    def log(self, *a):
        print("[UT]", *a, flush=True)


# -------------------- physics
LEAD = 12         # frames simulated before the first picture, so things that already move are really moving


def _hull(ctx, name, points):
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    r = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    dead = list({e for e in r["geom_interior"] + r["geom_unused"] if isinstance(e, bmesh.types.BMVert)})
    bmesh.ops.delete(bm, geom=dead, context="VERTS")
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    ctx.collection("physics").objects.link(o)
    o.hide_render = True
    o.display_type = "WIRE"
    return o


def _body(o, kind, mass=1.0, friction=0.5, bounce=0.2, animated=False, damp=(0.04, 0.1), shape="CONVEX_HULL"):
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]):
        bpy.ops.rigidbody.object_add(type=kind)
    b = o.rigid_body
    b.collision_shape, b.mass, b.friction, b.restitution = shape, mass, friction, bounce
    b.use_margin, b.collision_margin = shape != "SPHERE", 0.0008
    b.kinematic = animated
    b.linear_damping, b.angular_damping = damp
    b.use_deactivation = False
    return b


def _points(o):
    return [o.matrix_world @ v.co for v in o.data.vertices]


def simulate(ctx, spec):
    """spec: {bodies: [{prop, mass, friction, bounce, balance, start:{velocity, spin}}], support: [names], fixed: [names]}"""
    sc = bpy.context.scene
    fps, n = ctx.fps, ctx.frames
    first = 1 - LEAD
    sc.frame_start = first
    sc.frame_set(first)
    bpy.ops.rigidbody.world_add()
    rw = sc.rigidbody_world
    rw.collection = ctx.collection("physics")
    rw.substeps_per_frame, rw.solver_iterations = 60, 80
    rw.point_cache.frame_start, rw.point_cache.frame_end = first, n + 1
    z = ctx.floor_z
    _body(_hull(ctx, "phys_floor", [(x, y, h) for x in (-8, 8) for y in (-8, 8) for h in (z - 0.5, z)]), "PASSIVE", friction=0.55, bounce=0.5)
    for name in spec.get("support", []):                 # tables: a flat top and the legs below it
        pts = _points(ctx.named[name])
        top = max(p.z for p in pts)
        _body(_hull(ctx, "phys_top_" + name, [p for p in pts if p.z > top - 0.035]), "PASSIVE", friction=0.5, bounce=0.2)
        _body(_hull(ctx, "phys_legs_" + name, [p for p in pts if p.z <= top - 0.03]), "PASSIVE", friction=0.5, bounce=0.2)
    for name in spec.get("fixed", []):
        _body(_hull(ctx, "phys_" + name, _points(ctx.named[name])), "PASSIVE", friction=0.5, bounce=0.2)
    jobs, radius = [], []
    for p in spec["bodies"]:
        vis = ctx.named[p["prop"]]
        m = vis.matrix_world.copy()
        pts = _points(vis)
        lo = Vector([min(q[i] for q in pts) for i in range(3)])
        hi = Vector([max(q[i] for q in pts) for i in range(3)])
        c = (lo + hi) / 2
        c.z = lo.z + (hi.z - lo.z) * p.get("balance", 0.5)
        if p.get("shape") == "SPHERE":                   # round things: a true ball rolls, a hull with flats does not
            c.z = lo.z + (hi - lo).z / 2
            r = (hi - lo).z / 2
            h = _hull(ctx, "phys_" + p["prop"], [Vector(q).normalized() * r for q in [(x, y, w) for x in (-1, 0, 1) for y in (-1, 0, 1) for w in (-1, 0, 1)] if any(q)])
        else:
            h = _hull(ctx, "phys_" + p["prop"], [q - c for q in pts])
        h.location = c
        s = p.get("start")
        _body(h, "ACTIVE", p.get("mass", 0.5), p.get("friction", 0.45), p.get("bounce", 0.3), damp=(0.02, p.get("spin_damp", 0.2)), shape=p.get("shape", "CONVEX_HULL"))
        if s:                                            # carried up to speed before the first picture, then let go
            v = Vector(s["velocity"])
            axis = Vector((0, 0, 1)).cross(v).normalized()
            r = (hi.z - lo.z) / 2
            for f in (first, first + 6):
                back = (f - first - 6) / fps
                h.location = c + v * back
                h.rotation_mode = "AXIS_ANGLE"
                h.rotation_axis_angle = (v.length * back / r, *axis)
                h.keyframe_insert("location", frame=f)
                h.keyframe_insert("rotation_axis_angle", frame=f)
            for fc in h.animation_data.action.fcurves:
                fc.extrapolation = "LINEAR"
                for k in fc.keyframe_points:
                    k.interpolation = "LINEAR"
            h.rigid_body.kinematic = True
            h.keyframe_insert("rigid_body.kinematic", frame=first + 6)
            h.rigid_body.kinematic = False
            h.keyframe_insert("rigid_body.kinematic", frame=first + 7)
        radius.append((hi.z - lo.z) / 2)
        jobs.append((p, vis, h, Matrix.Translation(c).inverted() @ m))
    data = [[] for _ in jobs]
    for f in range(first, n + 1):
        sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        if f >= 1:
            for j, job in enumerate(jobs):
                data[j].append(job[2].evaluated_get(dg).matrix_world.copy())
    for j, (p, vis, h, offset) in enumerate(jobs):
        k = Keys(vis, n, p["prop"] + "_baked")
        vis.rotation_mode = "QUATERNION"
        last = None
        for i, m in enumerate(data[j]):
            full = m @ offset
            if p.get("shape") == "SPHERE":               # the ball rolls; the real fruit is not a perfect ball, so keep its lowest point where the ball touches
                full.translation.z += (m.translation.z - radius[j]) - min((full @ v.co).z for v in vis.data.vertices)
            loc, q, _ = full.decompose()
            if last and last.dot(q) < 0:
                q.negate()
            last = q.copy()
            k.set("location", i, loc)
            k.set("rotation_quaternion", i, q)
        k.write(1)
        path = [m.to_translation() for m in data[j]]
        ctx.sim[p["prop"]] = path
        _impacts(ctx, p["prop"], path)
        ctx.marks[p["prop"]] = lambda t, path=path: path[max(0, min(len(path) - 1, int(round(t * fps))))]
    bpy.ops.rigidbody.world_remove()
    for o in list(ctx.collection("physics").objects):
        bpy.data.objects.remove(o, do_unlink=True)
    sc.frame_start = 1


def _impacts(ctx, name, path):
    """A hit = the speed changes by more than gravity can explain."""
    fps = ctx.fps
    v = [(b - a) * fps for a, b in zip(path, path[1:])]
    last = -9
    if v[0].length < 0.02:                              # it stood still: the moment it is hit
        i = next((i for i, a in enumerate(v) if a.length > 0.08), None)
        if i is not None:
            ctx.events.append(dict(t=round(i / fps, 3), kind="knock", prop=name, strength=0.5, at=[round(q, 3) for q in path[i]]))
    else:
        on = next((i for i, q in enumerate(path) if q.z < path[0].z - 0.03), len(path) - 1)
        ctx.events.append(dict(t=0.0, end=round(on / fps, 3), kind="roll", prop=name, speed=[round(a.length, 2) for a in v[:on]], at=[round(q, 3) for q in path[0]]))
    for i in range(1, len(v)):
        dv = v[i] - v[i - 1]
        falling = min(abs(dv.z + 9.81 / fps), abs(dv.z))
        jump = math.sqrt(dv.x ** 2 + dv.y ** 2 + falling ** 2)
        if jump > 0.35 and i - last > 2:
            last = i
            low = path[i].z < ctx.floor_z + 0.35
            ctx.events.append(dict(t=round((i + 0.5) / fps, 3), kind="impact" if low else "knock", prop=name, strength=round(min(1.0, jump / 4), 2), at=[round(q, 3) for q in path[i]]))


# -------------------- camera


def _line(keys, t):
    if t <= keys[0][0]:
        (t0, a), (t1, b) = keys[0], keys[min(1, len(keys) - 1)]
        k = (t - t0) / (t1 - t0) if t1 > t0 else 0      # already moving before the first frame
        return tuple(mix(p, q, k) for p, q in zip(a, b))
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            return tuple(mix(p, q, (t - t0) / (t1 - t0)) for p, q in zip(a, b))
    return keys[-1][1]


def shots(ctx, spec):
    out = [dict(spec, **s) for s in spec["shots"]] if "shots" in spec else [dict(spec, **{"name": "main", "from": 0, "to": ctx.frames / ctx.fps})]
    for s in out:
        s["first"], s["last"] = round(s["from"] * ctx.fps), min(ctx.frames, round(s["to"] * ctx.fps)) - 1
    return out


def camera_prepare(ctx, spec):
    """Path and aim for every frame, before the actors need to look at the lens."""
    fps, n = ctx.fps, ctx.frames
    pos, tgt = [], []
    for s in shots(ctx, spec):
        soft, asoft, t0 = s.get("soft", 0.8), s.get("aim_soft", 1.0), s["from"]
        move, aim = Spring(_line(s["path"], t0 - 2), soft, 1.0), Spring(_line(s["aim"], t0 - 2), asoft, 1.0)
        lead, lead_a = 1 / (math.pi * soft), 1 / (math.pi * asoft)      # a critically damped follower is this late
        for i in range(s["first"] - 2 * fps, s["last"] + 1):
            t = i / fps
            p, a = move.step(_line(s["path"], t + lead), 1 / fps), aim.step(_line(s["aim"], t + lead_a), 1 / fps)
            if i >= s["first"]:
                pos.append(Vector(p))
                tgt.append(Vector(a))
    ctx.cam_pos, ctx.cam_aim = pos, tgt
    ctx.camera_at = lambda t: pos[int(clamp(round(t * fps), 0, n - 1))]


def camera_build(ctx, spec):
    sc = bpy.context.scene
    fps, n = ctx.fps, ctx.frames
    cam = bpy.data.cameras.new("camera")
    ob = bpy.data.objects.new("camera", cam)
    ctx.collection("camera").objects.link(ob)
    sc.camera = ob
    cam.sensor_fit = "VERTICAL"
    cam.sensor_height = 36
    cam.clip_start = 0.05
    cam.dof.use_dof = True
    cam.dof.aperture_blades = 7
    ob.rotation_mode = "QUATERNION"
    k, kf = Keys(ob, n, "camera_move"), Keys(cam, n, "camera_lens_focus")
    last, holds = None, []
    for s in shots(ctx, spec):
        focus = Spring((0,), 1.6, 1.0)
        for i in range(s["first"], s["last"] + 1):
            t = i / fps
            q = (ctx.cam_aim[i] - ctx.cam_pos[i]).to_track_quat("-Z", "Y")
            if last and last.dot(q) < 0:
                q.negate()
            last = q
            k.set("location", i, ctx.cam_pos[i])
            k.set("rotation_quaternion", i, q)
            sub = [w for a, w in s["focus"] if t >= a or a == s["focus"][0][0]][-1]
            if isinstance(sub, str) and sub in ctx.actors:
                rec, d = ctx.actors[sub].track[i], ctx.actors[sub].d
                p = rec["head"] + rec["head_dir"] * d.R.y * 0.9
            else:
                p = place(sub, ctx, t)
            depth = (p - ctx.cam_pos[i]).dot(q @ Vector((0, 0, -1)))
            if i == s["first"]:
                focus.x = [depth]
            kf.set("dof.focus_distance", i, focus.step((depth,), 1 / fps))
            kf.set("lens", i, (s.get("lens", 40),))
            kf.set("dof.aperture_fstop", i, (s.get("fstop", 1.6),))
        if s["first"]:
            holds.append(s["first"] - 1)
        if "shots" in spec:
            sc.timeline_markers.new(s["name"], frame=s["first"] + 1)
    k.write(1, hold=holds)
    kf.write(1, hold=holds)
    # things that change exactly at a cut: shown or hidden, never faded
    for e in spec.get("switch", []):
        f = round(e["at"] * fps) + 1
        for names, hide in ((e.get("hide", []), True), (e.get("show", []), False)):
            for o in [o for g in names for o in ctx.collection(g).objects]:
                for path in ("hide_render", "hide_viewport"):
                    for fr, v in ((1, not hide), (f, hide)):
                        setattr(o, path, v)
                        o.keyframe_insert(path, frame=fr)
        sc.timeline_markers.new(e.get("name", "switch"), frame=f)
    ctx.camera = ob


# -------------------- rendering


def render_setup(ctx, quality, device="CPU", blur=0.35):
    sc = bpy.context.scene
    q = QUALITY[quality]
    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 100
    r.resolution_x, r.resolution_y = round(1080 * q["percent"] / 200) * 2, round(1920 * q["percent"] / 200) * 2
    r.fps = ctx.fps
    sc.frame_start, sc.frame_end = 1, ctx.frames
    c = sc.cycles
    c.samples, c.adaptive_threshold, c.use_adaptive_sampling = q["samples"], q["noise"], True
    c.adaptive_min_samples = min(8, q["samples"])
    c.max_bounces = q["bounces"]
    c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = min(3, q["bounces"]), 3, 4, 24 if ctx.actors else 8
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
    c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    c.seed = 7
    c.use_animated_seed = True
    r.use_persistent_data = True
    r.use_motion_blur = blur > 0 and quality in ("review", "preview", "hd", "final")
    r.motion_blur_shutter = blur
    r.motion_blur_position = "START"                        # opens on the frame, so a cut stays clean
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = ctx.ep.get("exposure", 0.0)
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    if device == "GPU":
        gpu(sc)


def gpu(sc):
    p = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            p.compute_device_type = kind
        except TypeError:
            continue
        p.get_devices()
        found = [d for d in p.devices if d.type == kind]
        if found:
            for d in p.devices:
                d.use = d.type == kind
            sc.cycles.device = "GPU"
            print("[UT] GPU:", kind, [d.name for d in found])
            return
    print("[UT] no GPU found, using the processor")


def render_frames(ctx, folder, which=None):
    sc = bpy.context.scene
    os.makedirs(folder, exist_ok=True)
    for f in which or range(1, ctx.frames + 1):
        path = os.path.join(folder, f"{f:04d}.png")
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            continue
        sc.frame_set(f)
        sc.render.filepath = os.path.join(folder, f"part_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        os.replace(sc.render.filepath, path)
        ctx.log("frame", f)


# -------------------- checks
GAP = 0.006            # metres a standing thing may be above its support
DEEP = 0.004           # metres two things may sink into each other


def _tree(o, M=None):
    M = M or o.matrix_world
    me = o.data
    return BVHTree.FromPolygons([M @ v.co for v in me.vertices], [p.vertices for p in me.polygons])


def _box(o, M=None):
    p = [(M or o.matrix_world) @ Vector(c) for c in o.bound_box]
    return Vector([min(q[i] for q in p) for i in range(3)]), Vector([max(q[i] for q in p) for i in range(3)])


def _meet(a, b, d=0.0):
    return all(a[0][i] + d < b[1][i] and b[0][i] + d < a[1][i] for i in range(3))


def check(ctx, path=None):
    sc = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    rules = []

    def rule(name, ok, value, limit, bad=()):
        rules.append(dict(rule=name, result="PASS" if ok else "FAIL", value=value, limit=limit, bad=list(bad)[:60]))
        ctx.log("PASS" if ok else "FAIL", name, value, *list(bad)[:6])

    moving = set(ctx.sim)
    moved = {ctx.named[n].name for n in moving}              # Blender may have added .001 to the name
    sc.frame_set(1)
    props = [p for p in ctx.props]
    objs = {p["obj"].name: p for p in props}
    trees = {n: _tree(p["obj"]) for n, p in objs.items()}
    boxes = {n: _box(p["obj"]) for n, p in objs.items()}
    room = {o.name: _tree(o) for o in ctx.solids}
    rbox = {o.name: _box(o) for o in ctx.solids}
    all_trees = [(n, trees[n], boxes[n]) for n in trees] + [(n, room[n], rbox[n]) for n in room]

    # 1 nothing floats: under the lowest points of every standing prop there is something, touching
    floating, worst = [], 0.0
    for n, p in objs.items():
        if p["mount"]:
            continue
        o = p["obj"]
        pts = sorted((o.matrix_world @ v.co for v in o.data.vertices), key=lambda q: q.z)[:40]
        gap = 9.0
        for q in pts[::4]:
            for m, t, b in all_trees:
                if m == n or not (b[0].x - 0.01 < q.x < b[1].x + 0.01 and b[0].y - 0.01 < q.y < b[1].y + 0.01):
                    continue
                hit = t.ray_cast(q + Vector((0, 0, 0.02)), Vector((0, 0, -1)), 1.0)
                if hit[0]:
                    gap = min(gap, abs(hit[3] - 0.02))
        worst = max(worst, gap)
        if gap > GAP:
            floating.append(f"{n} {gap:.3f}")
    rule("nothing floats", not floating, round(worst, 4), GAP, floating)

    # 2 nothing is inside anything else: lifted by a few millimetres, no two surfaces may still cut each other
    cut = []
    names = [q for q in objs if q not in moved]             # moving things are measured in rule 3
    for i, n in enumerate(names):
        o = objs[n]["obj"]
        M = o.matrix_world.copy()
        up = M.copy()
        up.translation.z += DEEP
        t, b = _tree(o, up), _box(o, up)
        for m in names[i + 1:]:
            if _meet(b, boxes[m], 0.001) and t.overlap(trees[m]):
                low = _tree(objs[m]["obj"], (lambda W: (W.translation.__setattr__("z", W.translation.z + DEEP), W)[1])(objs[m]["obj"].matrix_world.copy()))
                if trees[n].overlap(low):
                    cut.append(f"{n} x {m}")
        for m in room:
            if objs[n]["mount"] is None and _meet(b, rbox[m], 0.001) and t.overlap(room[m]):
                cut.append(f"{n} x {m}")
    rule("nothing cuts into anything", not cut, len(cut), 0, cut)

    # 3 simulated things, every frame: never inside the room, the furniture or each other
    deep, where = 0.0, []
    still = [(n, t, b) for n, t, b in all_trees if n not in moved]
    jumps = 0.0
    last = {}
    for f in range(1, ctx.frames + 1):
        sc.frame_set(f)
        for n in moving:
            o = ctx.named[n].evaluated_get(dg)
            M = o.matrix_world
            b = _box(o)
            pts = [M @ v.co for v in ctx.named[n].data.vertices][::3]
            for m, t, bb in still:
                if not _meet(b, bb):
                    continue
                for q in pts:
                    loc, no, _, dist = t.find_nearest(q, 0.05)
                    if loc and (q - loc).dot(no) < 0 and dist > deep:
                        # really inside? an odd number of walls above says yes
                        hits, a = 0, q.copy()
                        while hits < 9:
                            h = t.ray_cast(a, Vector((0.013, 0.021, 1)).normalized())
                            if not h[0]:
                                break
                            hits += 1
                            a = h[0] + Vector((0, 0, 0.0004))
                        if hits % 2:
                            deep = dist
                            where.append(f"{n} in {m} frame {f}: {dist:.4f}")
            c = M.translation.copy()
            if n in last:
                jumps = max(jumps, (c - last[n]).length * ctx.fps)
            last[n] = c
    if moving:
        rule("simulated things stay outside solids", deep < 0.008, round(deep, 4), 0.008, where[-6:])
        rule("no jumps (metres per second)", jumps < 9, round(jumps, 2), 9)
        rule("the story happens: something fell", any(min(q.z for q in ctx.sim[n]) < ctx.floor_z + 0.2 for n in moving), {n: round(min(q.z for q in ctx.sim[n]), 3) for n in moving}, "on the floor")

    # 4 camera, shot by shot
    cam = sc.camera
    cuts = shots(ctx, ctx.ep["camera"])
    near, out, blocked, acc, travel, speed = 9.0, [], [], 0.0, 0.0, 0.0
    step = max(2, ctx.frames // 90)
    for s in cuts:
        for i in range(s["first"], s["last"] + 1, step):
            f, t = i + 1, i / ctx.fps
            sc.frame_set(f)
            M = cam.matrix_world
            for m, tr, b in all_trees:
                if all(b[0][q] - 0.6 < M.translation[q] < b[1][q] + 0.6 for q in range(3)):
                    hit = tr.find_nearest(M.translation, 0.6)
                    if hit[0]:
                        near = min(near, hit[3])
            sub = [w for a, w in s["focus"] if t >= a or a == s["focus"][0][0]][-1]
            p = place(sub, ctx, t)
            u = world_to_camera_view(sc, cam, p)
            if not (0.04 < u.x < 0.96 and 0.04 < u.y < 0.96):
                out.append(f"{s['name']} frame {f}: {u.x:.2f} {u.y:.2f}")
            d = p - M.translation
            for m, tr, b in still:
                h = tr.ray_cast(M.translation, d.normalized(), d.length - 0.09)
                if h[0]:
                    blocked.append(f"{m} frame {f}")
                    break
        P = ctx.cam_pos[s["first"]:s["last"] + 1]
        v = [(b - a) * ctx.fps for a, b in zip(P, P[1:])]
        acc = max([acc] + [(b - a).length * ctx.fps for a, b in zip(v, v[1:])])
        speed = max([speed] + [a.length for a in v])
        travel += sum((b - a).length for a, b in zip(P, P[1:]))
    rule("camera keeps clear of things (m)", near > 0.25, "more than 0.6" if near == 9.0 else round(near, 2), 0.25)
    rule("subject inside the picture", len(out) < 3, len(out), 2, out)
    rule("nothing in front of the subject", len(blocked) < 4, len(blocked), 3, blocked)
    rule("camera moves smoothly (m/s2)", acc < 4.5, round(acc, 2), 4.5)
    rule("camera really travels (m)", travel > 0.3, round(travel, 2), 0.3)
    for e in ctx.ep["camera"].get("switch", []):          # a match cut: the camera itself may not jump
        i = round(e["at"] * ctx.fps)
        jump = (ctx.cam_pos[i] - ctx.cam_pos[i - 1]).length + (ctx.cam_aim[i] - ctx.cam_aim[i - 1]).length
        rule(f"match cut {e.get('name', '')}: camera jump (m)", jump < 0.02, round(jump, 4), 0.02)
    rule("rich scene: props", len(props) >= 40, len(props), 40)
    for extra in ctx.checks:
        extra(ctx, rule)
    ok = all(r["result"] == "PASS" for r in rules)
    if path:
        with open(path, "w") as h:
            json.dump(dict(id=ctx.ep["id"], result="PASS" if ok else "FAIL", rules=rules), h, indent=1)
    sc.frame_set(1)
    return ok


# -------------------- pixel people
CH = "0123456789abcdefghijklmnopqrstuvwxyz"


def epx(g):
    """Scale2x: twice the pixels, with diagonals kept sharp. -1 is empty."""
    h, w = g.shape
    p = np.pad(g, 1, constant_values=-1)
    a, b, c, d = p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]      # up, right, left, down
    o = np.empty((h * 2, w * 2), int)
    o[0::2, 0::2] = np.where((c == a) & (c != d) & (a != b), a, g)
    o[0::2, 1::2] = np.where((a == b) & (a != c) & (b != d), b, g)
    o[1::2, 0::2] = np.where((d == c) & (d != b) & (c != a), c, g)
    o[1::2, 1::2] = np.where((b == d) & (b != a) & (d != c), d, g)
    return o


def grid(rows):
    w = max(len(r) for r in rows)
    return np.array([[-1 if c in ". " else CH.index(c) for c in r.ljust(w, ".")] for r in rows])


def lacquer():
    """Glossy enamel: clear coat over strong colour; gold where the tile says metal; lit glass where it says glow."""
    m = bpy.data.materials.get("pixel_lacquer")
    if m:
        return m
    m = bpy.data.materials.new("pixel_lacquer")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    bs = n["Principled BSDF"]
    col, prm = n.new("ShaderNodeAttribute"), n.new("ShaderNodeAttribute")
    col.attribute_name, prm.attribute_name = "tile_color", "tile_kind"     # kind: x metal, y glow
    sp = n.new("ShaderNodeSeparateXYZ")
    l.new(prm.outputs["Vector"], sp.inputs[0])
    l.new(col.outputs["Color"], bs.inputs["Base Color"])
    l.new(sp.outputs[0], bs.inputs["Metallic"])
    bs.inputs["Roughness"].default_value = 0.13
    bs.inputs["Specular IOR Level"].default_value = 0.6
    less = n.new("ShaderNodeMapRange")                    # drawn eyes and mouths: satin, so they stay black and readable when the head turns
    less.inputs[3].default_value, less.inputs[4].default_value = 1.0, 0.12
    l.new(sp.outputs[2], less.inputs[0])
    l.new(less.outputs[0], bs.inputs["Coat Weight"])
    rg = n.new("ShaderNodeMapRange")
    rg.inputs[3].default_value, rg.inputs[4].default_value = 0.13, 0.55
    l.new(sp.outputs[2], rg.inputs[0])
    l.new(rg.outputs[0], bs.inputs["Roughness"])
    bs.inputs["Coat Roughness"].default_value = 0.03
    bs.inputs["Coat IOR"].default_value = 1.6
    l.new(col.outputs["Color"], bs.inputs["Emission Color"])
    ad = n.new("ShaderNodeMath")
    ad.operation, ad.inputs[1].default_value = "ADD", 0.13               # a breath of own colour so shadows never turn grey
    l.new(sp.outputs[1], ad.inputs[0])
    l.new(ad.outputs[0], bs.inputs["Emission Strength"])
    return m


def relief(name, g, px, pal, depth=3.0, origin=None, metal=(), glow=(), bump=None, puff=1.0, seed=1, groove=0.055, satin=False):
    """Mesh from a letter grid. px = metres per cell. depth = half thickness in cells. origin = (column, row) that becomes 0,0,0.
    bump = {(row, column): extra cells to the front}."""
    h, w = g.shape
    on = g >= 0
    dist, cur = np.zeros((h, w)), on.copy()
    while cur.any():
        dist += cur
        q = np.pad(cur, 1)
        cur = cur & q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:]
    D = max(depth * 1.5, 1.0)
    t = np.clip((dist - 0.5) / D, 0, 1)
    z = depth * ((1 - puff) + puff * (0.35 + 0.65 * np.sqrt(1 - (1 - t) ** 2)))
    if bump is not None:
        z = z + bump
    # corner heights: mean of the filled neighbours, so the surface is one smooth pillow under the grooves
    zp, op = np.pad(np.where(on, z, 0), 1), np.pad(on.astype(float), 1)
    num = zp[:-1, :-1] + zp[1:, :-1] + zp[:-1, 1:] + zp[1:, 1:]
    den = op[:-1, :-1] + op[1:, :-1] + op[:-1, 1:] + op[1:, 1:]
    corner = num / np.maximum(den, 1)
    ox, oy = origin if origin else (w / 2, h / 2)
    rng = np.random.default_rng(seed)
    V, F, C, K = [], [], [], []
    b = 0.12
    for r in range(h):
        for c in range(w):
            if not on[r, c]:
                continue
            base = Vector(pal[g[r, c]])
            s = 1 + rng.uniform(-0.05, 0.05) + 0.10 * (0.5 - r / h)
            color = tuple(min(1, q * s) for q in base) + (1,)
            kind = (0.9 if g[r, c] in metal else 0.0, 1.3 if g[r, c] in glow else 0.0, 1.0 if satin and g[r, c] == 0 else 0.0)
            k4 = [corner[r + 1, c], corner[r + 1, c + 1], corner[r, c + 1], corner[r, c]]       # bottom left, bottom right, top right, top left
            mid = sum(k4) / 4
            k4 = [mix(z[r, c], q, 0.75) for q in k4]
            xy = [(c, r + 1), (c + 1, r + 1), (c + 1, r), (c, r)]
            cx, cy = c + 0.5, r + 0.5
            for sgn in (-1, 1):                          # front and back
                i = len(V)
                for (x, y), q in zip(xy, k4):
                    V.append(((mix(x, cx, b) - ox) * px, sgn * q * px, (oy - mix(y, cy, b)) * px))
                for (x, y), q in zip(xy, k4):
                    V.append(((mix(x, cx, 0.03) - ox) * px, sgn * max(0.05, q - groove - 0.02) * px, (oy - mix(y, cy, 0.03)) * px))
                for (x, y) in xy:
                    V.append(((mix(x, cx, 0.03) - ox) * px, 0.0, (oy - mix(y, cy, 0.03)) * px))
                fs = [(i, i + 1, i + 2, i + 3)] + [(i + 4 + a, i + 4 + (a + 1) % 4, i + (a + 1) % 4, i + a) for a in range(4)]
                nb = [(r + 1, c), (r, c + 1), (r - 1, c), (r, c - 1)]
                for a in range(4):                       # sides only where something can see them
                    y, x = nb[a]
                    if not (0 <= y < h and 0 <= x < w and on[y, x]) or z[y, x] < z[r, c] - 0.3:
                        fs.append((i + 8 + a, i + 8 + (a + 1) % 4, i + 4 + (a + 1) % 4, i + 4 + a))
                if sgn > 0:
                    fs = [f[::-1] for f in fs]
                F += fs
                C += [color] * 12
                K += [kind] * 12
            del mid
    me = bpy.data.meshes.new(name)
    me.from_pydata(V, [], F)
    a = me.color_attributes.new("tile_color", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", [q for c in C for q in c])
    a = me.attributes.new("tile_kind", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", [q for c in K for q in c])
    me.materials.append(lacquer())
    me.update()
    return me


class PixelActor:
    """look: {rows of parts, palette, sizes}. Units of the drawing are pixels; P metres each."""

    def __init__(self, ctx, name, look, pos, yaw):
        self.ctx, self.name, self.L = ctx, name, look
        self.P = P = look.get("height", 1.70) / look["rows"]
        self.col = ctx.collection("characters")
        self.pal = look["pal"]
        self.parts, self.objects = {}, []
        E = self.empty
        self.root = E("root", None)
        self.root.matrix_world = Matrix.Translation(pos) @ Matrix.Rotation(yaw, 4, "Z")
        self.pos, self.yaw = Vector(pos), yaw
        self.body = E("body", self.root)
        self.headj = E("headj", self.body)
        self.n = ctx.frames
        self.keys = {}
        half = P / 2                                     # everything is drawn at twice the sheet's resolution
        T, H = look["torso"], look["head"]
        g = epx(grid(T["art"]))
        self.add("torso", relief(name + "_torso", g, half, self.pal, T.get("depth", 4.6), (g.shape[1] / 2, g.shape[0]), T.get("metal", ()), bump=self.bump(T, g)), self.body)
        g = epx(grid(H["art"]))
        self.add("head", relief(name + "_head", g, half, self.pal, H.get("depth", 9.0), (H["pivot"] * 2, g.shape[0]), H.get("metal", ()), bump=self.bump(H, g)), self.headj)
        for k, f in look["face"].items():                # face pieces are drawn directly in half pixels
            g = grid(f["art"])
            self.add(k, relief(f"{name}_{k}", g, half, self.pal, f.get("depth", 0.9), None, f.get("metal", ()), f.get("glow", ()), puff=0.6, groove=0.05, satin=True), self.headj)
        ink, sleeve = 0, look["sleeve"]
        A = look["arms"]
        for s in "LR":
            U, F_ = int(A["upper"] * 2), int(A["fore"] * 2)
            up = np.array([[sleeve if r < 3 else ink] * 2 for r in range(U + 1)])
            self.add("upper" + s, relief(f"{name}_upper{s}", up, half, self.pal, 1.1, (1, 0.5)), self.body)
            self.add("fore" + s, relief(f"{name}_fore{s}", np.array([[ink] * 2] * (F_ + 1)), half, self.pal, 1.05, (1, 0.5)), self.body)
            self.add("hand" + s, relief(f"{name}_hand{s}", grid([".00.", "0000", "0000", ".00."]), half, self.pal, 1.7), self.body)
        if look.get("prop"):
            q = look["prop"]
            g = epx(grid(q["art"]))
            self.add("prop", relief(name + "_prop", g, half, self.pal, q.get("depth", 2.2), (q["pivot"][0] * 2, q["pivot"][1] * 2), q.get("metal", ()), q.get("glow", ()), puff=q.get("puff", 1.0)), self.parts["handR"])
        G = look["legs"]
        for s in "LR":
            k = int(round(G["length"]))                  # half pixels = pixels * 2 / 2 bones
            self.add("thigh" + s, relief(f"{name}_thigh{s}", np.array([[ink, ink, ink if r < 4 else -1] for r in range(k + 1)]), half, self.pal, 1.2, (1, 0.5)), self.root)
            self.add("shin" + s, relief(f"{name}_shin{s}", np.array([[ink] * 2] * (k + 1)), half, self.pal, 1.05, (1, 0.5)), self.root)
            self.add("shoe" + s, relief(f"{name}_shoe{s}", epx(grid(["010.", "0000"])), half, self.pal, 2.6, (1, 4)), self.root)
        self.face_home = {k: f["at"] for k, f in look["face"].items()}

    def bump(self, part, g):
        b = np.where(g == 0, -0.25, 0.0)
        for r0, r1, c0, c1, v in part.get("raise", ()):
            b[r0 * 2:r1 * 2, c0 * 2:c1 * 2] += v
        return b

    def empty(self, n, parent):
        o = bpy.data.objects.new(f"{self.name}_{n}", None)
        o.empty_display_size = 0.05
        self.col.objects.link(o)
        o.parent = parent
        self.parts[n] = o
        return o

    def add(self, n, me, parent):
        o = bpy.data.objects.new(me.name, me)
        self.col.objects.link(o)
        o.parent = parent
        self.parts[n] = o
        self.objects.append(o)
        return o

    def key(self, part, i, loc=None, rot=None, scale=None):
        """rot = (turn about X, about the depth axis, about the upright axis) in radians."""
        o = self.parts[part]
        k = self.keys.get(part)
        if not k:
            k = self.keys[part] = Keys(o, self.n, f"{self.name}_{part}")
            o.rotation_mode = "XYZ"
        if loc is not None:
            k.set("location", i, loc)
        if rot is not None:
            k.set("rotation_euler", i, rot)
        if scale is not None:
            k.set("scale", i, scale)

    def limb(self, i, a, b, l1, l2, side, up, low, y=0.0):
        """Two-bone IK in the plane of the drawing. side = which way the joint points (+1 right)."""
        d = Vector((b[0] - a[0], b[1] - a[1]))
        L = clamp(d.length, abs(l1 - l2) + 1e-4, (l1 + l2) * 0.999)
        base = math.atan2(d.y, d.x)
        q = math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1))
        t1 = base + q * side
        j = (a[0] + l1 * math.cos(t1), a[1] + l1 * math.sin(t1))
        end = (a[0] + L * math.cos(base), a[1] + L * math.sin(base))
        t2 = math.atan2(end[1] - j[1], end[0] - j[0])
        self.key(up, i, (a[0], y, a[1]), (0, -(t1 + math.pi / 2), 0))
        self.key(low, i, (j[0], y - 0.002, j[1]), (0, -(t2 + math.pi / 2), 0))
        return end, t2

    def finish(self):
        for k in self.keys.values():
            k.write(1)


def pose_at(track, t, default):
    """Blend of named key poses: [(time, {values}, seconds to get there)]. Values that are not named keep their last value."""
    v = dict(default)
    for a in track:
        t0, new, dur = a if len(a) == 3 else (*a, 0.3)
        if t < t0:
            break
        k = smoother(t0, t0 + dur, t)
        for q, x in new.items():
            o = v.get(q, 0.0)
            v[q] = tuple(mix(a_, b_, k) for a_, b_ in zip(o, x)) if isinstance(x, tuple) else mix(o, x, k)
    return v
DEFAULT = dict(lean=0.0, turn=0.0, tilt=0.0, nod=0.0, squash=0.0, shift=0.0, face=0.0, handL=(0.5, -4.9), handR=(4.0, 0.6), propturn=0.0, look=(0.0, 0.0), lid=1.0, browL=0.0, browR=0.0, slantL=0.0, slantR=0.0, wiggle=0.0, sweat=0.0, shoulders=0.0)


def perform(actor, track, mouths, blinks, walk=None):
    """track: poses; mouths: [(time, name)]; walk: {"start","steps","stride","beat","turn"} moves along the actor's own +X."""
    L, P, fps = actor.L, actor.P, actor.ctx.fps
    G, A = L["legs"], L["arms"]
    hipz = L["torso"]["z"] * P
    leg = ((L["torso"]["z"] + 0.4 - G["ankle"]) * P - 0.002) / 2
    shoulder = A["at"]
    springs = {k: Spring([v] if not isinstance(v, tuple) else list(v), f, z) for k, v, f, z in [(k, DEFAULT[k], f, z) for k, f, z in (("lean", 2.4, 0.6), ("turn", 3.0, 0.72), ("tilt", 2.6, 0.55), ("nod", 3.0, 0.6), ("squash", 3.2, 0.5), ("shift", 2.0, 0.8), ("face", 2.2, 0.85), ("handL", 3.2, 0.62), ("handR", 3.2, 0.62), ("propturn", 3.0, 0.5), ("look", 9.0, 0.9), ("browL", 6.0, 0.6), ("browR", 6.0, 0.6), ("slantL", 6.0, 0.6), ("slantR", 6.0, 0.6), ("wiggle", 5.0, 0.5), ("shoulders", 3.6, 0.55))]}
    feet = {s: (G["x"] * (-1 if s == "L" else 1)) * P for s in "LR"}
    steps = []
    if walk:
        x = dict(feet)
        for i in range(walk["steps"]):
            s = "RL"[i % 2]
            t0 = walk["start"] + i * walk["beat"]
            to = max(x.values()) + walk["stride"]
            steps.append((s, t0, t0 + walk["beat"] * 0.92, x[s], to))
            x[s] = to
    actor.track, actor.steps = [], steps
    n = actor.n
    for j in range(-60, n):
        t = j / fps
        want = pose_at(track, t, DEFAULT)
        v = {}
        for k, x in want.items():
            if k in springs:
                r = springs[k].step(x if isinstance(x, tuple) else (x,), 1 / fps)
                v[k] = r if isinstance(x, tuple) else r[0]
            else:
                v[k] = x
        if j < 0:
            continue
        # feet
        fx, fz, pitch = dict(feet), {"L": 0.0, "R": 0.0}, {"L": 0.0, "R": 0.0}
        moving = 0.0
        for s, t0, t1, a, b in steps:
            if t >= t1:
                fx[s] = b
            elif t > t0:
                k = (t - t0) / (t1 - t0)
                fx[s] = mix(a, b, smooth(0, 1, k))
                fz[s] = 0.085 * math.sin(math.pi * k)
                pitch[s] = 0.5 * math.sin(2 * math.pi * k) * (1 - k * 0.3)
        if steps:
            moving = smooth(steps[0][1] - 0.15, steps[0][1] + 0.2, t) * (1 - smooth(steps[-1][2] - 0.1, steps[-1][2] + 0.25, t))
        mid = (fx["L"] + fx["R"]) / 2
        breathe = math.sin(t * 2 * math.pi * 0.38 + hash(actor.name) % 7)
        phase = 0.0
        if moving:
            phase = math.sin(math.pi * (t - steps[0][1]) / walk["beat"])
        spread = max(abs(fx[s] - mid) for s in "LR")
        drop = leg * 2 - math.sqrt(max(1e-6, (leg * 1.992) ** 2 - max(0.0, spread - G["x"] * P) ** 2))
        bz = hipz - drop - 0.003 - 0.02 * max(0, v["squash"]) - 0.0012 * (breathe + 1) * (1 - moving)
        bx = mid + v["shift"] * P + 0.02 * moving
        st = v["squash"] * 0.05 + 0.006 * breathe
        actor.key("body", j, (bx, 0, bz), (0, v["lean"] + 0.07 * moving, v["turn"] * 0.35), (1 - st, 1 - st, 1 + st))
        hz = L["head"]["z"] * P
        actor.key("torso", j, (0, 0, 0), (0, 0, 0))
        actor.key("headj", j, (0.15 * v["shift"] * P, -0.01, hz + v["shoulders"] * -0.25 * P + 0.25 * P * breathe * 0.4), (v["nod"], v["tilt"] + 0.02 * math.sin(t * 1.3 + 1) - 0.05 * moving * phase, v["turn"]))
        actor.key("head", j, (0, 0, 0), (0, 0, 0))
        # legs, in the frame of the root
        for s, m in (("L", -1), ("R", 1)):
            hip = (bx + m * G["x"] * P * (1 - 0.35 * moving), bz + 0.4 * P)
            foot = (fx[s], G["ankle"] * P + fz[s])
            far = math.hypot(foot[0] - hip[0], foot[1] - hip[1])
            l_ = leg if moving > 0.02 else far / 2 * 1.0006       # standing: straight legs
            end, _ = actor.limb(j, hip, foot, l_, l_, 1 if moving > 0.3 else m, "thigh" + s, "shin" + s, 0.012 * m * moving)
            flip = -1 if m < 0 and moving < 0.5 else 1
            actor.key("shoe" + s, j, (end[0], 0.012 * m * moving, end[1] - G["ankle"] * P), (0, pitch[s], 0), (flip, 1, 1))
        # arms, in the frame of the body
        for s, m in (("L", -1), ("R", 1)):
            a = (shoulder[0] * m * P, (shoulder[1] + v["shoulders"]) * P)
            h = v["hand" + s]
            if moving:
                h = (mix(h[0], m * 1.2 - m * 3.0 * phase, moving * (0.85 if s == "L" else 0.25)), mix(h[1], -6.2, moving * (0.9 if s == "L" else 0.0)))
            b = (a[0] + h[0] * P, a[1] + h[1] * P)
            if s == "L":                                  # hand on the hip: measured from the body
                pass
            end, ang = actor.limb(j, a, b, A["upper"] * P, A["fore"] * P, A["bend"][0 if m < 0 else 1], "upper" + s, "fore" + s, -A.get("front", 0.0) * P - (0.02 if s == "R" else 0.03))
            actor.key("hand" + s, j, (end[0], -A.get("front", 0.0) * P - (0.025 if s == "R" else 0.035), end[1]), (0, v["propturn"] if s == "R" else 0.0, 0))
        # face
        front = L["head"]["front"] * P
        bl = max([math.exp(-((t - b) / 0.055) ** 4) for b in blinks] + [0.0])
        lid = max(0.10, v["lid"] * (1 - bl))
        mouth = None
        for m_ in mouths:
            if t >= m_[0]:
                mouth = m_[1]
        for k, (hx, hz_, lift) in actor.face_home.items():
            x, z, r, sc = hx, hz_, 0.0, (1, 1, 1)
            if k.startswith("slit"):
                x += v["look"][0] * 0.55
                z += v["look"][1] * 0.75
                sc = (1, 1, lid)
            elif k.startswith("eye"):
                sc = (1, 1, 0.25 + 0.75 * min(1.25, lid) if lid < 1 else 1 + (lid - 1) * 0.5)
            elif k.startswith("brow"):
                z += v[k]
                r = v["slant" + k[-1]]
            elif k.startswith("mouth"):
                sc = (1, 1, 1) if k == "mouth_" + str(mouth) else (0.001, 0.001, 0.001)
            elif k == "sweat":
                e = v["sweat"]
                z -= 1.2 * (t * 0.8 % 1.0) * (e > 0.5)
                sc = (max(0.001, e),) * 3
            elif k == "moustache":
                r = v["wiggle"] * 0.10 * math.sin(t * 22)
                z += abs(v["wiggle"]) * 0.15
            # follow the curve of the head
            actor.key(k, j, (x * P, -front - lift * P, z * P), (0, r, 0), sc)
        actor.track.append(dict(t=t, feet={s: (fx[s], fz[s]) for s in "LR"}, hip=bz, mouth=mouth))
    actor.finish()
_S = json.load(open(need("ut_art/casino/sprites.json")))
PAL = [srgb(p) for p in _S["pal"]]
PAL = [tuple(max(0.0, min(1.0, (c - sum(p) / 3) * 1.12 + sum(p) / 3)) for c in p) for p in PAL]
PAL[0] = (0.012, 0.014, 0.040)
PAL += [(0.96, 0.98, 1.0), (0.10, 0.55, 0.95), (0.80, 0.30, 0.26)]                     # j white, k water, l blush
SKIN = {"pip": "7", "otis": "7", "vesper": "8"}


def _head(name, rows, cols, clean, right=None):
    """Cut the head out of the sheet and wipe the drawn face (it is replaced by moving pieces)."""
    g = [list(r[:cols]) for r in _S["grids"][name][:rows]]
    for r0, r1, c0, c1, what in clean:
        for r in range(r0, r1):
            for c in range(c0, c1):
                if g[r][c] in what:
                    g[r][c] = SKIN[name]
    if right:
        for r in range(right[0], rows):
            for c in range(right[1], cols):
                g[r][c] = "."
    return ["".join(r) for r in g]
EYE = [".0000.", "000000", "000000", "000000", "000000", "000000", "000000", ".0000."]
SLIT = ["jj", "77", "77", "77", "77"]
MOUTHS = {
    "flat": ["000000"], "o": [".00.", "0000", "0000", "0000", ".00."], "small": ["0000"], "smile": ["0......0", "00....00", ".000000.", "..0000.."],
    "grin": ["00000000", "0jjjjjj0", ".0jjjj0.", "..0000.."], "frown": ["..0000..", ".000000.", "00....00", "0......0"], "smirk": ["......00", "0....000", "000000..", ".0000..."],
    "wobble": [".00..00.", "0000000.", "0..00..0"], "teeth": ["0000000000", "0jj0jj0jj0", "0jj0jj0jj0", "0000000000"]}


def _mouths(x, z, names, lift=0.0):
    return {"mouth_" + n: dict(art=MOUTHS[n], at=(x, z, lift), depth=0.7) for n in names}
PIP = dict(
    rows=40, pal=PAL, sleeve=4, height=1.66,
    torso=dict(z=13.0, depth=5.2, art=["0a0000000b0", "00400000b00", "0a440004bb0", "0a4440400b0", "0a444044bb0", "0a444044bb0", "01044044bb0", "00044044bb0", "00222222220", ".000000000."]),
    head=dict(z=9.4, pivot=9.5, front=5.4, depth=10.0, art=_head("pip", 17, 22, [(9, 15, 4, 14, "0")], (11, 18)), metal=(), **{"raise": [(5, 8, 10, 21, 1.8), (2, 5, 4, 9, 0.9)]}),
    face={
        "eyeL": dict(art=EYE, at=(-3.0, 6.0, 0.05), depth=0.6), "eyeR": dict(art=EYE, at=(3.0, 6.0, 0.05), depth=0.6),
        "slitL": dict(art=SLIT, at=(-3.0, 6.0, 0.28), depth=0.6, glow=(7, 19)), "slitR": dict(art=SLIT, at=(3.0, 6.0, 0.28), depth=0.6, glow=(7, 19)),
        "browL": dict(art=["555555", ".5555."], at=(-3.0, 8.75, 0.10), depth=0.8), "browR": dict(art=["555555", ".5555."], at=(3.0, 8.75, 0.10), depth=0.8),
        "blushL": dict(art=["ll", "ll"], at=(-4.9, 3.5, -0.25), depth=0.4), "blushR": dict(art=["ll", "ll"], at=(4.9, 3.5, -0.25), depth=0.4),
        "sweat": dict(art=[".k.", "kjk", "kkk", ".k."], at=(5.6, 7.4, 0.3), depth=0.9), **_mouths(0.0, 2.9, ("o", "flat", "smile", "smirk", "grin", "teeth"), 0.1)},
    arms=dict(upper=4.6, fore=4.6, at=(5.2, 7.0), bend=(-1, -1), front=0.0), legs=dict(length=12.0, x=3.0, ankle=1.2),
    prop=dict(art=["00000", "01990", "09990", "09910", "01120", "02420", "00100"], pivot=(2.5, 7.0), glow=(9,), depth=1.6, puff=0.25))
OTIS = dict(
    rows=42, pal=PAL, sleeve=13, height=1.74,
    torso=dict(z=15.0, depth=5.2, art=["0c000000060", "00d0ddd0600", "0cdd000d660", "0cddd4d4460", "0cddd0dd660", "0cddd0dd660", "010dd4dd660", "00ddd0dd660", "00ddd0dd660", ".000000000."], **{"raise": [(3, 4, 5, 9, 0.7), (6, 7, 5, 6, 0.7)]}),
    head=dict(z=9.4, pivot=10.0, front=5.3, depth=10.0, art=_head("otis", 17, 20, [(9, 14, 4, 16, "06"), (14, 15, 6, 15, "0"), (15, 16, 7, 13, "0")]), **{"raise": [(5, 8, 1, 19, 2.0)]}),
    face={
        "glasses": dict(art=["6666666666..6666666666", "6666666666..6666666666", "66......66..66......66", "66......666666......66", "66......666666......66", "66......66..66......66", "6666666666..6666666666", "6666666666..6666666666"], at=(0.0, 6.0, 0.35), depth=0.8),
        "eyeL": dict(art=["jjjjjj"] * 4, at=(-3.0, 6.0, 0.0), depth=0.5), "eyeR": dict(art=["jjjjjj"] * 4, at=(3.0, 6.0, 0.0), depth=0.5),
        "slitL": dict(art=["00", "00", "00", "00"], at=(-3.0, 6.0, 0.16), depth=0.5), "slitR": dict(art=["00", "00", "00", "00"], at=(3.0, 6.0, 0.16), depth=0.5),
        "browL": dict(art=["eeeeeee", "eeeeee."], at=(-3.1, 8.45, 0.45), depth=0.9), "browR": dict(art=["eeeeeee", ".eeeeee"], at=(3.1, 8.45, 0.45), depth=0.9),
        "moustache": dict(art=[".......0000.......", "00...00000000...00", "000000000000000000", ".0000000..0000000."], at=(0.0, 3.2, 0.35), depth=1.1),
        **_mouths(0.0, 1.75, ("small", "smile", "grin", "o"), 0.05)},
    arms=dict(upper=4.8, fore=4.8, at=(5.3, 7.2), bend=(-1, -1)), legs=dict(length=14.0, x=3.0, ankle=1.2),
    prop=dict(art=["...0...", "...4...", "..040..", ".0aa40.", "0401040", "0000000"], pivot=(3.5, 6.0), metal=(4, 10), depth=3.0))
VESPER = dict(
    rows=42, pal=PAL, sleeve=18, height=1.70,
    torso=dict(z=16.0, depth=4.8, art=["0g0000000h0", "00i00000h00", "0gii000i660", "0giii4i44h0", "0giii0iihh0", "0giii0iih60", "010ii4iih60", "00iii0iih60", "00iii0ii660", ".000000000."], **{"raise": [(3, 4, 5, 9, 0.7), (6, 7, 5, 6, 0.7)]}),
    head=dict(z=9.4, pivot=9.5, front=5.1, depth=10.0, art=[r if i < 16 else r[:0].ljust(19, ".") for i, r in enumerate(_head("vesper", 16, 19, [(8, 14, 4, 14, "0")]))], **{"raise": [(0, 6, 1, 16, 1.2), (9, 16, 16, 18, 1.0), (6, 16, 1, 3, 1.0)]}),
    face={
        "eyeL": dict(art=EYE, at=(-2.9, 5.9, 0.05), depth=0.6), "eyeR": dict(art=EYE, at=(2.7, 5.9, 0.05), depth=0.6),
        "slitL": dict(art=SLIT, at=(-2.9, 5.9, 0.28), depth=0.6, glow=(7, 19)), "slitR": dict(art=SLIT, at=(2.7, 5.9, 0.28), depth=0.6, glow=(7, 19)),
        "lashL": dict(art=["00..", ".000"], at=(-4.6, 7.4, 0.1), depth=0.7), "lashR": dict(art=["..00", "000."], at=(4.4, 7.4, 0.1), depth=0.7),
        "browL": dict(art=["666666", ".66666"], at=(-2.9, 8.8, 0.15), depth=0.8), "browR": dict(art=["666666", "66666."], at=(2.7, 8.8, 0.15), depth=0.8),
        "blushL": dict(art=["lll", "lll"], at=(-3.7, 2.9, -0.2), depth=0.4), "blushR": dict(art=["lll", "lll"], at=(3.5, 2.9, -0.2), depth=0.4),
        "sweat": dict(art=[".k.", "kjk", "kkk", ".k."], at=(5.0, 8.2, 0.5), depth=0.9), **_mouths(-0.1, 2.5, ("small", "frown", "o", "wobble", "teeth"), 0.1)},
    arms=dict(upper=4.6, fore=4.6, at=(5.2, 7.3), bend=(-1, -1)), legs=dict(length=15.0, x=3.0, ankle=1.2),
    prop=dict(art=["..010..", "..000..", "..000..", "..040..", ".04440.", "0470740", "0470040", "0477740", ".04440.", "..000.."], pivot=(3.5, 1.0), metal=(4,), glow=(7,), depth=2.4))
CAST = {"pip": PIP, "otis": OTIS, "vesper": VESPER}


def word(name, nth=1, default=0.0):
    for w in WORDLIST:
        if w["word"].lower().strip(".,?!-") == name:
            nth -= 1
            if nth == 0:
                return w["start"]
    return default
WORDLIST = json.load(open(need("ut_art/casino/words.json")))


def people_lamp(ctx, name, loc, target, power, size, color, mirror=True):
    """A light that touches only the people, so the room keeps its own mood."""
    o = area(ctx, name, loc, target, power, size, color)
    o.light_linking.receiver_collection = ctx.collection("characters")
    o.visible_glossy = mirror                            # soft face light must not show up as a white square on glasses and eyes
    return o


def direct(ctx):
    M = ctx.marks
    clock, leave, time_, avoided = word("clock", 1, 4.5), word("leave", 1, 9.9), word("time", 1, 8.3), word("avoided", 1, 6.6)
    so, tower, right = word("so", 1, 11.1), word("tower", 1, 15.2), word("right", 1, 15.9)

    # Pip looks for a clock, finds none, shrugs, then sees Vesper's watch
    pip = PixelActor(ctx, "pip", CAST["pip"], Vector(M["CHAR_A5"]), 0.0)
    perform(pip, [
        (-3, dict(handR=(3.6, 2.0), look=(-0.6, 0.3), turn=-0.25, browL=0.1, browR=0.1), 0.1),
        (clock - 1.3, dict(look=(-1.0, 1.0), turn=-0.45, nod=-0.12, tilt=-0.05, browL=0.5, browR=0.5), 0.25),
        (clock - 0.5, dict(look=(1.0, 1.0), turn=0.45, tilt=0.06), 0.30),
        (clock + 0.25, dict(look=(0.0, 0.0), turn=0.0, nod=0.0, tilt=0.10, browL=0.9, browR=-0.35, slantL=-0.12, slantR=-0.10), 0.20),
        (avoided - 0.5, dict(handR=(5.0, 1.2), handL=(-5.0, 1.2), shoulders=1.1, tilt=0.16, lid=0.85, browL=0.8, browR=0.8, slantL=0.15, slantR=-0.15, look=(0.2, -0.1), propturn=0.45, squash=-0.4), 0.28),
        (avoided + 0.7, dict(handR=(3.6, 2.0), handL=(0.5, -4.9), shoulders=0.0, tilt=0.0, lid=1.0, slantL=0.0, slantR=0.0, browL=0.1, browR=0.1, propturn=0.0, squash=0.0), 0.30),
        (time_ - 0.1, dict(look=(1.0, -0.2), turn=0.50, tilt=0.07, lean=0.05), 0.25),
        (leave - 0.35, dict(lid=1.25, browL=0.9, browR=0.9, squash=-0.6, nod=-0.08), 0.12),
        (leave + 0.45, dict(look=(0, 0), turn=0.0, lid=1.0, browL=0.3, browR=0.3, squash=0.0, tilt=-0.08, lean=0.0), 0.25)],
        [(-3, "flat"), (clock - 0.6, "o"), (clock + 0.25, "smirk"), (avoided - 0.4, "teeth"), (avoided + 0.8, "flat"), (leave - 0.35, "o"), (leave + 0.5, "grin")],
        [2.9, 5.2, 7.4, 9.0, 10.7])

    # Vesper is calm until she reads her own watch
    ves = PixelActor(ctx, "vesper", CAST["vesper"], Vector(M["CHAR_A4"]), 0.0)
    perform(ves, [
        (-3, dict(handR=(6.2, -3.4), look=(0.3, 0.0), lid=0.55, tilt=0.05, browL=0.0, browR=0.0), 0.1),
        (clock - 0.2, dict(look=(-0.9, 0.5), turn=-0.28, lid=0.8), 0.25),
        (avoided - 0.2, dict(look=(0.0, 0.0), turn=0.0, lid=0.6, tilt=-0.05), 0.35),
        (time_ - 0.75, dict(handR=(4.3, 2.6), look=(1.0, -0.9), turn=0.38, tilt=0.12, nod=0.14, lid=0.75), 0.32),
        (time_ + 0.45, dict(lid=1.30, browL=0.9, browR=0.9, squash=-0.9, nod=-0.05, shoulders=0.5), 0.10),
        (leave - 0.45, dict(look=(-1.0, 0.1), turn=-0.42, lid=1.15, browL=0.35, browR=0.35, slantL=0.32, slantR=-0.32, sweat=1.0, squash=0.2), 0.18),
        (leave + 0.25, dict(look=(0.0, 0.0), turn=0.0, handR=(4.9, 0.8), tilt=-0.07, shoulders=0.8), 0.22)],
        [(-3, "small"), (time_ + 0.45, "o"), (leave - 0.40, "wobble"), (leave + 0.35, "frown")],
        [1.0, 4.1, 6.3, 7.5, 10.3])

    # Otis shows the tower, enjoys the joke and strolls off before the cut
    c = ctx.camera_at(12.0)
    p = Vector(M["CHAR_B5"]) + Vector((0, 0, 0.0135))      # on the carpet
    yaw = math.atan2(c.x - p.x, -(c.y - p.y))
    ot = PixelActor(ctx, "otis", CAST["otis"], p, yaw)
    perform(ot, [
        (-3, dict(handR=(4.2, 1.5), look=(0.0, 0.0), browL=0.0, browR=0.0), 0.1),
        (so + 0.15, dict(nod=0.10, browL=0.5, browR=0.5, wiggle=0.6), 0.18),
        (so + 1.2, dict(look=(-0.9, 1.0), turn=-0.35, nod=-0.26, tilt=-0.08, browL=0.9, browR=0.9, wiggle=0.0, lean=-0.03), 0.30),
        (so + 2.0, dict(handL=(-7.0, 4.6), shoulders=0.5, squash=-0.5), 0.28),
        (tower + 0.1, dict(handL=(-6.4, 5.9)), 0.25),
        (right - 0.05, dict(look=(0.0, 0.0), turn=0.0, nod=0.06, tilt=0.10, handL=(0.5, -4.9), shoulders=0.0, browL=0.9, browR=-0.1, squash=0.0, wiggle=1.0), 0.25),
        (right + 0.45, dict(look=(0.9, 0.0), turn=0.45, tilt=0.0, browL=0.3, browR=0.3, wiggle=0.0, handR=(4.6, 2.2)), 0.25)],
        [(-3, "small"), (so + 1.2, "o"), (tower - 0.2, "smile"), (right - 0.05, "grin")],
        [11.5, 13.3, 15.0, 16.3],
        walk=dict(start=right + 0.55, steps=7, stride=0.27, beat=0.235))
    # he belongs to the second room only; he is never in view before the cut
    ctx.people = {"pip": pip, "vesper": ves, "otis": ot}
    for n, a in ctx.people.items():
        z = (a.L["head"]["z"] + a.L["torso"]["z"] + 6.0) * a.P
        d = Vector((math.sin(a.yaw), -math.cos(a.yaw), 0)) * 0.22
        ctx.marks[n + "_face"] = tuple(a.pos + d + Vector((0, 0, z)))

    people_lamp(ctx, "people_key", (-0.7, 7.9, 1.95), (0.45, 10.4, 1.35), 120, 0.9, (1.0, 0.90, 0.78), False)
    people_lamp(ctx, "people_key2", (0.9, 10.9, 2.1), (0.0, 13.2, 1.35), 115, 0.9, (1.0, 0.90, 0.78), False)
    people_lamp(ctx, "people_rim", (1.5, 12.2, 2.6), (0.5, 10.4, 1.3), 46, 0.5, (0.62, 0.76, 1.0))
    people_lamp(ctx, "people_rim2", (-1.2, 14.9, 2.6), (0.0, 13.2, 1.3), 46, 0.5, (0.62, 0.76, 1.0))
    people_lamp(ctx, "otis_key", (-2.9, 19.7, 1.9), p + Vector((0, 0, 1.25)), 135, 0.9, (1.0, 0.88, 0.74), False)
    people_lamp(ctx, "otis_rim", (0.9, 22.9, 2.9), p + Vector((0, 0, 1.2)), 70, 0.6, (0.60, 0.72, 1.0))
    # narrow strips high above: they only draw the long shiny lines on hats, hair and jackets
    for n, loc, to, e in (("gloss_a", (-0.9, 9.2, 3.1), (0.5, 10.4, 1.5), 30), ("gloss_b", (0.7, 12.0, 3.1), (0.0, 13.2, 1.5), 30), ("gloss_c", (-2.3, 21.0, 3.3), p + Vector((0, 0, 1.5)), 34)):
        o = people_lamp(ctx, n, loc, to, e, 1.3, (1.0, 0.96, 0.90))
        o.data.shape, o.data.size_y = "RECTANGLE", 0.10
    ctx.checks.append(people_checks)


def people_checks(ctx, rule):
    bad, slip, low = [], 0.0, 0.0
    near = [q for q in [p["obj"] for p in ctx.props] + ctx.solids]
    for n, a in ctx.people.items():
        for s in "LR":
            prev, was = None, False
            for r in a.track:
                x, z = r["feet"][s]
                low = min(low, z)
                still = not any(q[0] == s and q[1] - 1e-6 <= r["t"] <= q[2] + 1e-6 for q in a.steps)
                if still and was and prev is not None:
                    slip = max(slip, abs(x - prev))
                prev, was = x, still
        for f in list(range(1, ctx.frames + 1, 45)) + ([round((a.steps[-1][2]) * 30)] if a.steps else []):
            bpy.context.scene.frame_set(f)
            c = a.parts["torso"].matrix_world.translation
            for o in near:
                b = [o.matrix_world @ Vector(v) for v in o.bound_box]
                if all(min(v[i] for v in b) - 0.4 < c[i] < max(v[i] for v in b) + 0.4 for i in (0, 1)):
                    t = _tree(o)
                    for part in ("torso", "head", "prop", "shoeL", "shoeR", "handL"):
                        p = a.parts[part]
                        up = p.matrix_world.copy()
                        up.translation.z += 0.006
                        if _tree(p, up).overlap(t):
                            bad.append(f"{n} {part} x {o.name} frame {f}")
    rule("people touch nothing but the floor", not bad, len(bad), 0, bad)
    rule("standing feet do not slide (m per frame)", slip < 0.001, round(slip, 5), 0.001)
    rule("feet are not in the floor (m)", low > -0.001, round(low, 4), 0)
    a, b = ctx.people["pip"].pos, ctx.people["vesper"].pos
    rule("people keep apart (m)", (a - b).length > 0.9, round((a - b).length, 2), 0.9)
    faces = {n: len({r["mouth"] for r in p.track}) for n, p in ctx.people.items()}
    rule("faces change", all(v >= 4 for v in faces.values()), faces, ">= 4 mouths each")


# -------------------- the set: casino_kit.py
A = "casino/"


class Kit:
    """All materials in one place, so both rooms belong together."""

    def __init__(self):
        self.wood = pbr("dark_wood", 1.1, (1.25, 0.82, 0.58), 0.5, 0.62)
        self.panel = pbr("rosewood_veneer1", 1.0, (0.70, 0.42, 0.32), 0.4, 0.55)
        self.brass = brushed("brushed_brass", (0.80, 0.53, 0.20), 0.27)
        self.dull = brushed("old_brass", (0.52, 0.34, 0.14), 0.42)
        self.iron = brushed("blackened_iron", (0.10, 0.09, 0.09), 0.45)
        self.steel = brushed("steel", (0.56, 0.56, 0.58), 0.3)
        self.black = simple("lacquer", (0.018, 0.013, 0.014), 0.22, 0.0, 0.5, 0.02)
        self.leather = pbr("brown_leather", 0.5, (1.5, 0.36, 0.30), 0.7, 0.8)
        self.red = simple("red_enamel", (0.50, 0.018, 0.016), 0.18, 0.0, 0.25, 0.01)
        self.warm = [lamp(f"bulb_warm{i}", (1.0, 0.62, 0.24), 7.0 + i * 0.001) for i in range(3)]      # three groups: the light can run
        self.shade = lamp("lamp_shade", (1.0, 0.50, 0.17), 1.5)
        self.button = [lamp(f"button{i}", c, 0.75) for i, c in enumerate(((0.95, 0.62, 0.12), (0.80, 0.03, 0.01), (0.95, 0.30, 0.02)))]
        self.candle = [lamp(f"candle{i}", c, 1.5) for i, c in enumerate(((1, 0.70, 0.36), (1, 0.36, 0.05), (0.90, 0.07, 0.02)))]
        self._m = {}

    def art(self, name, glow=0.0, **k):
        return art(A + name, glow, **k)

    # -- slot machine: 0.58 wide, front faces -Y, stands on z = 0, 2.06 high with its candle
    def machine(self, top, reels, meter, credits=0, west=False, hero=False):
        """hero = no painted reels: real drums are put in and can turn."""
        key = ("machine", top, reels, meter, credits, west, hero)
        if key in self._m:
            return self._m[key]
        b = Build()
        W, br = (self.panel if not west else self.wood), (self.brass if not west else self.dull)
        b.box((-0.275, -0.25, 0), (0.275, 0.28, 0.08), self.black, 0.006)
        b.box((-0.29, -0.27, 0.08), (0.29, 0.30, 0.74), W, 0.010, 2, 2)
        b.card((0, -0.2735, 0.44), (0.226, 0, 0), (0, 0, 0.204), self.art(top + "_pay", 0.85, coat=0.6))
        for lo, hi in (((-0.245, 0.644), (0.245, 0.662)), ((-0.245, 0.218), (0.245, 0.236)), ((-0.245, 0.236), (-0.226, 0.644)), ((0.226, 0.236), (0.245, 0.644))):
            b.box((lo[0], -0.284, lo[1]), (hi[0], -0.268, hi[1]), br, 0.003)
        b.prism([(-0.27, 0.19), (-0.27, 0.10), (-0.34, 0.10), (-0.375, 0.20), (-0.36, 0.20), (-0.332, 0.115), (-0.285, 0.115), (-0.285, 0.19)], -0.20, 0.20, br)
        b.box((-0.215, -0.36, 0.10), (-0.20, -0.27, 0.20), br, 0.003)
        b.box((0.20, -0.36, 0.10), (0.215, -0.27, 0.20), br, 0.003)
        for m in (-1, 1):                                 # edging
            b.box((m * 0.283 - 0.011, -0.279, 0.085), (m * 0.283 + 0.011, -0.262, 0.735), br, 0.004)
            b.box((m * 0.283 - 0.011, -0.176, 1.365), (m * 0.283 + 0.011, -0.155, 1.855), br, 0.004)
        # deck with lit buttons
        b.prism([(-0.27, 0.735), (-0.385, 0.752), (-0.40, 0.768), (-0.40, 0.800), (-0.385, 0.812), (-0.22, 0.872), (0.30, 0.872), (0.30, 0.735)], -0.298, 0.298, self.black, 0.004)
        b.box((-0.30, -0.409, 0.772), (0.30, -0.398, 0.796), br, 0.003)
        a = math.atan2(0.060, 0.165)
        b.M = Matrix.Translation((0, -0.305, 0.8425)) @ Matrix.Rotation(a, 4, "X")
        for i in range(5):
            x = -0.20 + i * 0.088
            b.box((x - 0.036, -0.030, -0.002), (x + 0.036, 0.030, 0.013), self.button[(0, 0, 2, 2, 1)[i]], 0.005)
            b.box((x - 0.040, -0.034, -0.004), (x + 0.040, 0.034, 0.006), br, 0.002)
        b.lathe([(0.019, -0.002), (0.019, 0.012), (0.014, 0.016), (0.0, 0.016)], (0.235, 0, 0), br, 14)
        b.box((0.229, -0.011, 0.014), (0.241, 0.011, 0.0175), self.black)
        b.M = Matrix()
        # reel box
        cheek = [(-0.215, 0.872), (-0.165, 1.362), (0.30, 1.362), (0.30, 0.872)]
        b.prism(cheek, -0.29, -0.238, W, 0.005)
        b.prism(cheek, 0.238, 0.29, W, 0.005)
        b.box((-0.238, 0.22 if hero else 0.05, 0.872), (0.238, 0.30, 1.362), self.black)
        b.box((-0.238, -0.205, 0.872), (0.238, 0.05, 0.900), self.black, 0.004)
        b.prism([(-0.178, 1.196), (-0.161, 1.362), (0.05, 1.362), (0.05, 1.196)], -0.238, 0.238, self.black, 0.004)
        R = self.art(reels, 0.55, rough=0.3)
        for i in range(3):
            x = -0.228 + i * 0.154
            if not hero:
                b.reel(x, x + 0.148, -0.150, 1.048, 0.18, R, i / 3 + 0.004, (i + 1) / 3 - 0.004, 0.94)
            b.box((x - 0.006, -0.166, 0.905), (x, -0.100, 1.196), br)
        b.box((0.228, -0.166, 0.905), (0.238, -0.100, 1.196), br)
        b.box((-0.238, -0.190, 0.900), (0.238, -0.170, 0.914), br, 0.003)
        b.box((-0.238, -0.186, 1.186), (0.238, -0.166, 1.200), br, 0.003)
        for m in (-1, 1):                                 # pay line arrows
            b.add([(m * 0.236, -0.172, 1.064), (m * 0.236, -0.172, 1.032), (m * 0.212, -0.172, 1.048)], [(0, 1, 2) if m > 0 else (2, 1, 0)], self.button[1])
        b.card((0, -0.1735, 1.282), (0.190, 0.0, 0), (0, 0.0038, 0.036), self.art(f"credits_{credits}", 2.2))
        for m in (-1, 1):                                 # number plates on the sides
            for z, q in ((1.60, 0.16), (0.42, 0.20)):
                b.card((m * 0.2925, 0.08, z), (0, m * q, 0), (0, 0, q), self.art(("denom_2", "denom_1", "denom_0")[meter % 3], 0.35, rough=0.5), 0.004, br)
        # top box
        b.box((-0.29, -0.165, 1.362), (0.29, 0.30, 1.86), W, 0.008, 2, 2)
        b.card((0, -0.1705, 1.580), (0.255, 0, 0), (0, 0, 0.170), self.art(top, 1.15, coat=0.10, rough=0.5))
        for lo, hi in (((-0.268, 1.750), (0.268, 1.762)), ((-0.268, 1.398), (0.268, 1.410)), ((-0.268, 1.410), (-0.255, 1.750)), ((0.255, 1.410), (0.268, 1.750))):
            b.box((lo[0], -0.182, lo[1]), (hi[0], -0.162, hi[1]), br, 0.003)
        b.box((-0.19, -0.176, 1.772), (0.19, -0.160, 1.846), self.black, 0.004)
        b.card((0, -0.1775, 1.809), (0.118, 0, 0), (0, 0, 0.0325), self.art(f"meter_{meter}", 2.4))
        b.box((-0.298, -0.178, 1.856), (0.298, 0.306, 1.884), br, 0.006)
        b.box((-0.15, -0.06, 1.884), (0.15, 0.20, 1.910), self.black, 0.006)
        b.lathe([(0.050, 1.910), (0.050, 1.922), (0.041, 1.926)], (0, 0.06, 0), br, 18)
        b.lathe([(0.040, 1.926), (0.040, 1.998), (0.036, 2.006)], (0, 0.06, 0), self.candle[meter % 3], 18)
        b.lathe([(0.044, 2.006), (0.044, 2.018), (0.020, 2.040), (0.008, 2.056), (0.0, 2.060)], (0, 0.06, 0), br, 18)
        # the arm
        b.lathe([(0.055, 0.290), (0.055, 0.303), (0.036, 0.312), (0.030, 0.332), (0.0, 0.336)], (0, 0.02, 1.05), br, 18, "x")
        b.tube([(0.322, 0.02, 1.05), (0.334, 0.016, 1.12), (0.340, 0.006, 1.24), (0.340, -0.006, 1.36)], 0.0095, self.steel, 10)
        b.lathe([(0.0, 1.345), (0.012, 1.350), (0.025, 1.362), (0.030, 1.380), (0.026, 1.398), (0.014, 1.410), (0.0, 1.413)], (0.340, -0.007, 0), self.red, 16)
        self._m[key] = b.mesh("slot_machine")
        return self._m[key]

    def stool(self, west=False):
        key = ("stool", west)
        if key not in self._m:
            b, br = Build(), self.dull if west else self.brass
            b.lathe([(0.190, 0.0), (0.190, 0.012), (0.165, 0.026), (0.050, 0.040), (0.030, 0.060), (0.026, 0.10), (0.026, 0.50), (0.040, 0.53), (0.120, 0.555)], (0, 0, 0), br, 26)
            b.ring([(0.150, 0.215), (0.160, 0.207), (0.170, 0.215), (0.160, 0.223)], (0, 0, 0), br, 26, "z")
            for i in range(3):
                t = 2 * math.pi * i / 3 + 0.4
                b.tube([(0.02 * math.cos(t), 0.02 * math.sin(t), 0.215), (0.155 * math.cos(t), 0.155 * math.sin(t), 0.215)], 0.006, br, 6)
            b.lathe([(0.168, 0.552), (0.176, 0.566), (0.176, 0.580)], (0, 0, 0), br, 26)
            b.lathe([(0.172, 0.580), (0.186, 0.596), (0.187, 0.622), (0.176, 0.646), (0.120, 0.662), (0.03, 0.655), (0.014, 0.650)], (0, 0, 0), self.leather, 26)
            self._m[key] = b.mesh("stool")
        return self._m[key]

    def row(self, ctx, x, ys, face, looks, group, west=False, stools=True, z=0.0):
        """Machines side by side along Y at depth x. face = +1 looks to +X, -1 looks to -X."""
        for i, y in enumerate(ys):
            self.at(ctx, (x, y, z), 90 * face, looks[i % len(looks)], group, west, stools)

    def at(self, ctx, pos, rot, look, group, west=False, stool=True, sz=None):
        put(ctx, self.machine(*look, west=west), "slot_machine", pos, rot, group)
        if stool:
            d = Matrix.Rotation(math.radians(rot), 3, "Z") @ Vector((0, -0.70, 0))
            put(ctx, self.stool(west), "stool", (pos[0] + d.x, pos[1] + d.y, pos[2] if sz is None else sz), rot + 17, group)

    # -- room parts
    def column(self, ctx, x, y, h, group, half=0.23, plaque=None, face=1):
        """Square dark wood column with brass bands, a number plate and a lamp on the aisle side."""
        b = Build()
        b.box((-half - 0.05, -half - 0.05, 0), (half + 0.05, half + 0.05, 0.16), self.wood, 0.012)
        b.box((-half - 0.03, -half - 0.03, 0.16), (half + 0.03, half + 0.03, 0.185), self.brass, 0.006)
        b.box((-half, -half, 0.185), (half, half, h - 0.16), self.wood, 0.012, 2)
        b.box((-half - 0.06, -half - 0.06, h - 0.16), (half + 0.06, half + 0.06, h), self.wood, 0.02)
        b.box((-half - 0.03, -half - 0.03, h - 0.19), (half + 0.03, half + 0.03, h - 0.16), self.brass, 0.006)
        for z in (1.02, 2.02):
            b.box((-half - 0.012, -half - 0.012, z), (half + 0.012, half + 0.012, z + 0.035), self.brass, 0.005)
        for k in range(4):
            b.M = Matrix.Rotation(math.pi / 2 * k, 4, "Z")
            b.box((-half + 0.05, -half - 0.012, 0.25), (half - 0.05, -half + 0.002, 0.96), self.panel, 0.006, 2)
            if plaque:
                b.card((0, -half - 0.018, 1.53), (0.17, 0, 0), (0, 0, 0.17), self.art(plaque, 0.9, coat=0.5), 0.016, self.brass)
            b.box((-0.05, -half - 0.02, 2.20), (0.05, -half, 2.44), self.brass, 0.006)      # sconce
            b.tube([(0, -half - 0.01, 2.26), (0, -half - 0.07, 2.24), (0, -half - 0.10, 2.29)], 0.009, self.brass, 8)
            b.lathe([(0.034, 2.29), (0.040, 2.305), (0.060, 2.36), (0.064, 2.42), (0.050, 2.47), (0.046, 2.47)], (0, -half - 0.10, 0), self.shade, 16)
        put(ctx, b.mesh("column"), "column", (x, y, 0), 0, group, "solid")

    def blackjack(self, ctx, x, y, rot, group, limit=0):
        b = Build()
        n = 22
        R, r = 1.02, 0.94
        arc = [(R * math.cos(math.pi * i / n), -R * 0.92 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        V = [Vector((p[0], p[1], 0.94)) for p in arc] + [Vector((p[0] * r / R, p[1] * r / R, 0.94)) for p in arc]
        del V
        prof = lambda k: [(p[0] * k, p[1] * k) for p in arc]
        top, bot = [Vector((*p, 0.945)) for p in prof(1)], [Vector((*p, 0.89)) for p in prof(1)]
        m = len(top)
        b.add(top + bot, [tuple(range(m))[::-1], tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], self.wood)
        fe = [Vector((*p, 0.9475)) for p in prof(0.90)]
        b.add(fe, [tuple(range(m))[::-1]], self.art("blackjack_felt", rough=0.95), [[(0.5 - 0.5 * p.x / (0.9 * R), -p.y / (0.9 * R * 0.92) * 1.0) for p in fe][::-1]])
        rail = [Vector((*p, 0.955)) for p in prof(0.965)]
        b.tube(rail, 0.045, self.leather, 10)
        b.box((-0.42, -0.50, 0.10), (0.42, -0.06, 0.89), self.panel, 0.012, 2)
        b.box((-0.50, -0.58, 0.0), (0.50, 0.0, 0.10), self.wood, 0.012)
        b.box((-0.44, -0.52, 0.80), (0.44, -0.04, 0.825), self.brass, 0.004)
        b.box((-0.26, -0.16, 0.9475), (0.26, -0.03, 0.972), self.black, 0.004)       # chip rack
        for i in range(8):
            c = (self.red, self.black, self.brass, self.panel)[i % 4]
            b.M = Matrix.Translation((-0.225 + i * 0.064, -0.15, 0.976))
            b.lathe([(0.020, -0.108), (0.020, 0.0)], (0, 0, 0), c, 14, "y")
        b.M = Matrix()
        for i, (px, py, h) in enumerate(((-0.55, -0.34, 5), (-0.50, -0.38, 9), (0.02, -0.66, 7), (0.07, -0.63, 3), (0.52, -0.42, 6))):
            for q in range(h):
                b.lathe([(0.0195, 0.9478 + q * 0.0036), (0.0195, 0.9478 + q * 0.0036 + 0.0033)], (px, py, 0), (self.red, self.black, self.brass)[(i + q // 3) % 3], 16)
        for i, (px, py, a) in enumerate(((-0.34, -0.40, 0.5), (-0.30, -0.42, 0.36), (0.16, -0.52, -0.1), (0.21, -0.525, -0.2), (-0.03, -0.26, 0), (0.05, -0.26, 0))):
            b.M = Matrix.Translation((px, py, 0.9486 + 0.0008 * (i % 2))) @ Matrix.Rotation(a, 4, "Z")
            b.card((0, 0, 0), (-0.032, 0, 0), (0, -0.045, 0), self.art(f"card_{i}", rough=0.4))
        b.M = Matrix()
        b.box((0.66, -0.17, 0.9475), (0.84, -0.12, 0.955), self.brass, 0.003)
        b.card((0.75, -0.145, 1.085), (-0.082, 0, 0), (0, 0, 0.11), self.art(f"limit_{limit}", 1.0), -0.012, self.brass)
        b.card((0.75, -0.158, 1.085), (0.082, 0, 0), (0, 0, 0.11), self.art(f"limit_{limit}", 1.0))
        b.box((0.66, -0.1585, 0.955), (0.84, -0.1445, 0.974), self.brass, 0.002)
        put(ctx, b.mesh("blackjack_table"), "blackjack_table", (x, y, 0), rot, group)
        for i in range(4):
            a = math.radians(rot) + math.radians(-155 + i * 43.3)
            put(ctx, self.stool(), "stool", (x + 1.33 * math.cos(a), y + 1.33 * math.sin(a), 0), 20 * i, group)

    def roulette(self, ctx, x, y, rot, group):
        b = Build()
        b.box((-1.32, -0.62, 0.84), (1.32, 0.62, 0.94), self.wood, 0.03, None, 2)
        b.card((0.36, 0, 0.9415), (0.90, 0, 0), (0, 0.50, 0), self.art("roulette_felt", rough=0.95))
        for s in (-1, 1):
            b.tube([(-0.50, s * 0.58, 0.95), (1.27, s * 0.58, 0.95)], 0.042, self.leather, 10)
        b.tube([(1.27, -0.58, 0.95), (1.27, 0.58, 0.95)], 0.042, self.leather, 10)
        b.lathe([(0.45, 0.94), (0.47, 0.965), (0.47, 1.03), (0.44, 1.055), (0.415, 1.05), (0.385, 1.0)], (-0.86, 0, 0), self.wood, 40)
        b.card((-0.86, 0, 1.006), (0.375, 0, 0), (0, 0.375, 0), self.art("roulette_wheel", rough=0.25, coat=0.5))
        b.ring([(0.372, 1.000), (0.400, 1.000), (0.400, 1.056), (0.386, 1.056)], (-0.86, 0, 0), self.brass, 40, "z")
        b.lathe([(0.10, 1.006), (0.085, 1.03), (0.030, 1.05), (0.018, 1.09), (0.030, 1.11), (0.022, 1.135), (0.0, 1.14)], (-0.86, 0, 0), self.brass, 20)
        for i in range(4):
            t = math.pi / 2 * i + 0.5
            b.tube([(-0.86 + 0.02 * math.cos(t), 0.02 * math.sin(t), 1.10), (-0.86 + 0.10 * math.cos(t), 0.10 * math.sin(t), 1.10)], 0.008, self.brass, 6)
        for px in (-0.80, 0.80):
            b.box((px - 0.24, -0.34, 0.06), (px + 0.24, 0.34, 0.84), self.panel, 0.014, 2)
            b.box((px - 0.30, -0.42, 0.0), (px + 0.30, 0.42, 0.06), self.wood, 0.012)
            b.box((px - 0.25, -0.35, 0.74), (px + 0.25, 0.35, 0.765), self.brass, 0.004)
        for i, (px, py, h) in enumerate(((0.0, 0.12, 8), (0.05, 0.15, 5), (0.45, -0.1, 6), (0.72, 0.22, 11), (0.77, 0.20, 4), (0.20, -0.28, 7))):
            for q in range(h):
                b.lathe([(0.0195, 0.9416 + q * 0.0036), (0.0195, 0.9416 + q * 0.0036 + 0.0033)], (px, py, 0), (self.red, self.brass, self.black)[(i + q // 4) % 3], 16)
        put(ctx, b.mesh("roulette_table"), "roulette_table", (x, y, 0), rot, group)


def bulbs(points, mat, base, r=0.022):
    """Row of marquee bulbs with brass sockets. points = [(position, outward direction), ...]"""
    b = Build()
    mats = mat if isinstance(mat, list) else [mat]
    for i, (p, o, *g) in enumerate(points):
        glass = mats[(g[0] if g else i) % len(mats)]
        q = Vector((0, 0, 1)).rotation_difference(Vector(o)).to_matrix().to_4x4()
        b.M = Matrix.Translation(p) @ q
        b.lathe([(r * 0.95, 0.0), (r * 0.95, r * 0.5), (r * 0.7, r * 0.7)], (0, 0, 0), base, 8)
        b.lathe([(r * 0.62, r * 0.7), (r * 0.98, r * 1.4), (r, r * 1.9), (r * 0.75, r * 2.5), (r * 0.3, r * 2.85), (0, r * 2.9)], (0, 0, 0), glass, 9)
    return b


def tint(h):
    return srgb(h)


# -------------------- the set: casino_two_rooms.py
H1, H2 = 3.5, 9.9                    # ceiling heights
END = 16.0                           # the wall between the rooms, 0.5 thick
CX, CY = 0.0, 25.5                   # middle of the brick pillar
TOWER = 9.144                        # 30 feet
CORE = 0.55                          # half width of the brick pillar
CUT = (CX + 0.16, CY + 0.16)         # the slice: everything with smaller X and smaller Y is removed
AISLE = 1.15                         # half width that stays free


def build_set(ctx):
    k = Kit()
    casino(ctx, k)
    western(ctx, k)
    tower(ctx, k)
    guides(ctx)
    living_lights(ctx)
    ctx.checks.append(checks)
    w = bpy.data.worlds.new("indoors")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.34, 0.22, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.03


def spot(ctx, name, loc, target, power, color, angle=70, blend=0.6, size=0.06, group="lights"):
    d = bpy.data.lights.new(name, "SPOT")
    d.energy, d.color, d.spot_size, d.spot_blend, d.shadow_soft_size = power, color, math.radians(angle), blend, size
    o = bpy.data.objects.new(name, d)
    ctx.collection(group).objects.link(o)
    o.location = loc
    aim(o, target)
    return o


def solid(ctx, name, lo, hi, mat, bevel=0.0, group="room"):
    o = box(ctx, name, lo, hi, mat, bevel)
    c = ctx.collection("room")
    if group != "room":
        c.objects.unlink(o)
        ctx.collection(group).objects.link(o)
    return o
WARM, AMBER = (1.0, 0.72, 0.42), (1.0, 0.56, 0.24)


def casino(ctx, k):
    S = lambda *a, **q: solid(ctx, *a, group="set1_room", **q)
    carpet = k.art("carpet_classic", rough=0.95, tile=2.0, bump=0.5, tint=(1.5, 1.45, 1.4))
    plaster = pbr("painted_plaster_wall", 2.0, (0.40, 0.085, 0.065), 0.5)
    S("floor1", (-6.2, -3.0, -0.1), (6.2, END, 0), carpet)
    S("ceiling1", (-6.2, -3.0, H1), (6.2, END, H1 + 0.1), plaster)
    S("wall1_l", (-6.4, -3.0, 0), (-6.2, END, H1), plaster)
    S("wall1_r", (6.2, -3.0, 0), (6.4, END, H1), plaster)
    S("wall1_b", (-6.4, -3.2, 0), (6.4, -3.0, H1), plaster)
    for s in (-1, 1):                                     # panelled lower walls
        x = s * 6.2
        a, b = sorted((x, x - s * 0.04))
        S(f"dado{s}", (a, -3.0, 0), (b, END, 1.25), k.wood)
        a, b = sorted((x, x - s * 0.08))
        S(f"dado_rail{s}", (a, -3.0, 1.25), (b, END, 1.32), k.brass, bevel=0.01)
    # coffers
    for i in range(10):
        y = -2.0 + i * 1.95
        S(f"beam1_{i}", (-6.2, y - 0.11, H1 - 0.24), (6.2, y + 0.11, H1), k.wood, bevel=0.015)
        S(f"beam1b_{i}", (-6.2, y - 0.07, H1 - 0.262), (6.2, y + 0.07, H1 - 0.24), k.brass, bevel=0.005)
    for j, x in enumerate((-4.5, -2.75, -1.1, 1.1, 2.75, 4.5)):
        S(f"beam1c_{j}", (x - 0.09, -3.0, H1 - 0.20), (x + 0.09, END, H1 - 0.002), k.wood, bevel=0.012)

    looks = [("g_21", "reels_mix", 3, 1), ("g_777", "reels_777", 1, 0), ("g_88", "reels_777", 4, 2), ("g_13", "reels_mix", 0, 0), ("g_777", "reels_mix", 2, 2), ("g_88", "reels_mix", 5, 1), ("g_21", "reels_777", 0, 2)]
    ya = [1.05 + 0.74 * i for i in range(7)]
    yb = [8.55 + 0.74 * i for i in range(6)]
    for f in (1, -1):
        L = looks if f == 1 else looks[3:] + looks[:3]
        k.row(ctx, -f * 2.17, ya[:1] + ya[2:] if f == 1 else ya, f, L[:1] + L[2:] if f == 1 else L, "set1_machines")
        if f == 1:                                        # the machine of the first shot has real reels that turn
            x, y = -2.17, ya[1]
            put(ctx, k.machine("g_777", "reels_777", 1, 0, hero=True), "slot_machine", (x, y, 0), 90, "set1_machines")
            put(ctx, k.stool(), "stool", (x + 0.70, y, 0), 107, "set1_machines")
            for i, stop in enumerate((0.55, 0.90, 1.30)):
                b = Build()
                x0 = -0.228 + i * 0.154
                b.drum(x0, x0 + 0.148, 0.18, k.art("reel_drum", 0.55, rough=0.3), i / 3 + 0.004, (i + 1) / 3 - 0.004)
                o = put(ctx, b.mesh(f"reel_{i}"), f"reel_{i}", (x - 0.03, y, 1.048), 90, "set1_machines", "free")
                o.rotation_mode = "XYZ"
                q = Keys(o, ctx.frames, f"reel_{i}_spin")
                for fr in range(ctx.frames):
                    t = fr / ctx.fps
                    u = max(0.0, 1 - t / stop)
                    a = -2 * math.pi * (1.0 + 0.55 * i) * u ** 1.35 + (0.10 * math.exp(-9 * (t - stop)) * math.sin(26 * (t - stop)) if t > stop else 0)
                    q.set("rotation_euler", fr, (a, 0, math.pi / 2))
                q.write(1)
        k.row(ctx, -f * 2.17, yb, f, L[2:] + L[:2], "set1_machines")
        k.row(ctx, -f * 2.83, [y for i, y in enumerate(ya) if i in (0, 2, 4)] + yb[1::2], -f, L[1:], "set1_machines")      # the row behind, back to back
        k.row(ctx, -f * 5.72, [0.6 + 0.80 * i for i in range(18) if i not in (7, 8, 9, 16, 17)], f, L, "set1_machines")          # along the wall
    for s in (-1, 1):
        for i, y in enumerate((0.33, 6.18, 7.85, 12.94)):
            k.column(ctx, s * 2.20, y, H1 - 0.27, "set1_room", 0.23, f"denom_{(i * 2 + (s > 0)) % 6}")

    # lit headers over the machines: numbers the whole way down the aisle
    for f in (1, -1):
        for n, (y0, y1) in enumerate(((0.60, 5.80), (8.17, 12.60))):
            b = Build()
            ln = y1 - y0
            b.box((-ln / 2, 0.0, 2.34), (ln / 2, 0.40, 2.98), k.wood, 0.012, 0)
            for z in (2.33, 2.965):
                b.box((-ln / 2 - 0.01, -0.014, z), (ln / 2 + 0.01, 0.414, z + 0.03), k.brass, 0.005, 0)
            for p in (-ln / 2 + 0.4, 0.0, ln / 2 - 0.4):
                b.lathe([(0.016, 2.99), (0.016, H1 - 0.005)], (p, 0.2, 0), k.brass, 10)
                b.lathe([(0.05, H1 - 0.03), (0.05, H1 - 0.005)], (p, 0.2, 0), k.brass, 14)
            pts, x, i = [], -ln / 2 + 0.06, n * 3 + (f > 0)
            kinds = [("bank", 0.34, 0.27), ("meter", 0.545, 0.15), ("denom", 0.26, 0.26), ("jack", 0.60, 0.13)]
            while True:
                kind, hw, hh = kinds[i % 4]
                if x + 2 * hw > ln / 2 - 0.04:
                    break
                c = (x + hw, -0.020, 2.655)
                if kind == "bank":
                    b.card(c, (hw, 0, 0), (0, 0, hh), k.art(f"bank_{(i + n) % 4}", 1.1), 0.02, k.brass)
                elif kind == "meter":
                    b.card(c, (hw, 0, 0), (0, 0, hh), k.art(f"meter_{(i * 2 + n) % 6}", 2.2), 0.02, k.black)
                elif kind == "denom":
                    b.card(c, (hw, 0, 0), (0, 0, hh), k.art(f"denom_{(i + 2 * n) % 6}", 1.1), 0.02, k.brass)
                else:
                    b.card((c[0], c[1], 2.80), (hw, 0, 0), (0, 0, hh), k.art("jackpot", 1.1), 0.02, k.brass)
                    b.card((c[0], c[1], 2.52), (0.46, 0, 0), (0, 0, 0.11), k.art("meter_big", 2.2), 0.02, k.black)
                x += 2 * hw + 0.07
                i += 1
            for i in range(int(ln / 0.13)):
                pts.append(((-ln / 2 + 0.07 + i * 0.13, -0.014, 2.345), (0, -1, 0)))
                pts.append(((-ln / 2 + 0.07 + i * 0.13, -0.014, 2.98), (0, -1, 0)))
            put(ctx, b.mesh("number_header"), "number_header", (-f * 1.99, (y0 + y1) / 2, 0), 90 * f, "set1_room", "solid")
            put(ctx, bulbs(pts, k.warm, k.brass, 0.013).mesh("header_bulbs"), "header_bulbs", (-f * 1.99, (y0 + y1) / 2, 0), 90 * f, "set1_room", "free")

    k.blackjack(ctx, -4.15, 7.05, 90, "set1_tables", 1)
    k.roulette(ctx, 4.05, 7.0, 90, "set1_tables")
    k.roulette(ctx, -3.95, 14.3, 0, "set1_tables")
    k.blackjack(ctx, 3.95, 14.75, 0, "set1_tables", 2)

    # things that make the two sides different
    b = Build()
    b.lathe([(0.26, 0.0), (0.26, 0.02), (0.20, 0.05), (0.05, 0.09), (0.032, 0.14), (0.032, 1.36), (0.05, 1.38), (0.0, 1.44)], (0, 0.09, 0), k.brass, 24)
    b.card((0, -0.005, 0.56), (0.20, 0, 0), (0, 0, 0.267), k.art("limit_0", 0.9), 0.02, k.brass)
    put(ctx, b.mesh("number_wheel_stand"), "number_wheel_stand", (-1.86, 7.02, 0), 0, "set1_tables")
    b = Build()
    b.disc((0, 0, 0), 0.56, 0.05, k.art("roulette_wheel", 0.55, rough=0.3), k.wood)
    b.ring([(0.545, -0.06), (0.60, -0.06), (0.60, 0.03), (0.545, 0.03)], (0, 0, 0), k.brass, 48)
    b.lathe([(0.07, 0.0), (0.07, 0.03), (0.03, 0.06), (0.0, 0.07)], (0, 0, 0), k.brass, 20, "y")
    for i in range(38):
        t = 2 * math.pi * i / 38
        b.lathe([(0.008, 0.0), (0.008, 0.035), (0.0, 0.040)], (0.572 * math.cos(t), -0.028, 0.572 * math.sin(t)), k.brass, 6, "y")
    o = put(ctx, b.mesh("number_wheel"), "number_wheel", (-1.86, 6.99, 1.37), 0, "set1_tables", "free")
    o.rotation_mode = "XYZ"
    q = Keys(o, ctx.frames, "number_wheel_turn")
    for fr in range(ctx.frames):
        q.set("rotation_euler", fr, (0, 0.55 * fr / ctx.fps, 0))
    q.write(1)
    b = Build()                                           # palm pot on the other side
    b.lathe([(0.17, 0.0), (0.21, 0.03), (0.25, 0.20), (0.27, 0.36), (0.285, 0.38), (0.285, 0.42), (0.25, 0.42)], (0, 0, 0), k.brass, 28)
    put(ctx, b.mesh("brass_pot"), "brass_pot", (1.78, 7.0, 0), 0, "set1_tables")
    prop(ctx, "potted_plant_02", 1.78, 7.0, rest=1.2, height=0.95)
    for s, ys in ((-1, (13.35, 14.45, 15.55)), (1, (13.6, 14.9))):        # rope posts before the tables
        b = Build()
        for y in ys:
            b.lathe([(0.15, 0.0), (0.15, 0.015), (0.05, 0.04), (0.022, 0.07), (0.022, 0.90), (0.036, 0.92), (0.036, 0.95), (0.022, 0.97), (0.040, 1.01), (0.0, 1.05)], (0, y - ys[0], 0), k.brass, 20)
        for y0, y1 in zip(ys, ys[1:]):
            b.tube([(0, y0 - ys[0] + (y1 - y0) * i / 14, 0.91 - 0.24 * (1 - (i / 7 - 1) ** 2)) for i in range(15)], 0.020, k.leather, 10)
        put(ctx, b.mesh("rope_posts"), "rope_posts", (s * 1.52, ys[0], 0), 0, "set1_tables")

    # number boards on the walls
    for s in (-1, 1):
        b = Build()
        b.card((0, -0.05, 2.42), (1.18, 0, 0), (0, 0, 0.767), k.art("keno", 1.0), 0.03, k.brass)
        for m in (-1, 1):
            b.card((m * 2.35, -0.05, 2.45), (0.72, 0, 0), (0, 0, 0.20), k.art(f"meter_{1 + (m > 0)}", 2.0), 0.03, k.black)
            b.card((m * 2.35, -0.05, 2.86), (0.72, 0, 0), (0, 0, 0.155), k.art("jackpot", 1.0), 0.03, k.brass)
            b.card((m * 3.55, -0.05, 2.50), (0.36, 0, 0), (0, 0, 0.36), k.art(f"denom_{3 + (m > 0)}", 1.0), 0.03, k.brass)
        put(ctx, b.mesh("number_boards"), "number_boards", (s * 6.2, 7.0, 0), -90 * s, "set1_room", "free")
    b = Build()
    for i, x in enumerate((-5.0, -3.9, 3.9, 5.0)):
        b.card((x, -0.03, 2.35), (0.42, 0, 0), (0, 0, 0.336), k.art(f"bank_{i}", 1.0), 0.03, k.brass)
    for m in (-1, 1):
        b.card((m * 4.45, -0.03, 2.86), (0.75, 0, 0), (0, 0, 0.16), k.art("jackpot", 1.0), 0.03, k.brass)
    put(ctx, b.mesh("number_boards"), "number_boards", (0, END, 0), 0, "set1_room", "free")

    # the wall at the end, with the way into the western room
    ow, oh = 1.70, 2.80
    for n, lo, hi in (("l", (-6.2, 0), (-ow, H1)), ("r", (ow, 0), (6.2, H1)), ("t", (-ow, oh), (ow, H1))):
        S(f"arch_{n}", (lo[0], END, lo[1]), (hi[0], END + 0.5, hi[1]), k.wood)
    S("sill", (-ow, END, -0.05), (ow, END + 0.5, 0.004), k.brass)
    for s in (-1, 1):
        a, b_ = sorted((s * ow, s * (ow + 0.16)))
        S(f"arch_post{s}", (a, END - 0.07, 0), (b_, END, oh), k.brass, bevel=0.012)
    b = Build()
    b.card((0, -0.10, 3.10), (1.44, 0, 0), (0, 0, 0.252), k.art("west_arch", 1.3), 0.06, k.brass)
    put(ctx, b.mesh("west_arch_sign"), "west_arch_sign", (0, END, 0), 0, "set1_room", "free")
    pts = [((s * (ow + 0.08), END - 0.07, 0.15 + i * 0.16), (0, -1, 0)) for s in (-1, 1) for i in range(17)]
    put(ctx, bulbs(pts, k.warm, k.brass, 0.020).mesh("arch_bulbs"), "arch_bulbs", group="set1_room", kind="free")

    # practical light
    b = Build()
    for i, y in enumerate((0.93, 2.88, 4.83, 6.78, 8.73, 10.68, 12.63, 14.55)):
        b.lathe([(0.40, H1 - 0.001), (0.42, H1 - 0.03), (0.40, H1 - 0.07), (0.36, H1 - 0.08)], (0, y, 0), k.brass, 32)
        b.lathe([(0.355, H1 - 0.075), (0.33, H1 - 0.12), (0.22, H1 - 0.165), (0.08, H1 - 0.185), (0.0, H1 - 0.187)], (0, y, 0), k.shade, 32)
        b.lathe([(0.03, H1 - 0.180), (0.03, H1 - 0.195), (0.012, H1 - 0.215), (0.0, H1 - 0.222)], (0, y, 0), k.brass, 12)
        bulb(ctx, f"dome_light{i}", (0, y, H1 - 0.42), 52, WARM, 0.25)
    put(ctx, b.mesh("dome_lamps"), "dome_lamps", group="set1_room", kind="free")
    for i, (x, y) in enumerate(((-4.0, 7.0), (4.05, 7.0), (-3.95, 14.3), (3.95, 14.6))):
        prop(ctx, "Chandelier_02", x, y, H1 - 0.85 - 0.0015, rot=30 * i, mount="ceiling", name="chandelier")
        bulb(ctx, f"chandelier_light{i}", (x, y, 2.50), 60, WARM, 0.16)
    plates = ["bank_0", "denom_3", "bank_1", "denom_5", "bank_3", "denom_4", "bank_2", "denom_1"]
    for s in (-1, 1):                                     # blade signs that reach out over the aisle
        for i, y in enumerate((2.2, 3.9, 5.55, 8.45, 10.1, 11.8)):
            b = Build()
            n = plates[(i * 2 + (s > 0) * 3) % 8]
            hw = 0.325
            hh = hw * 0.8 if n.startswith("bank") else hw
            b.card((0, -0.03, 2.66), (hw, 0, 0), (0, 0, hh), k.art(n, 1.2), 0.05, k.brass)
            b.card((0, 0.030, 2.66), (-hw, 0, 0), (0, 0, hh), k.art(n, 1.2))
            for z in (2.66 + hh + 0.02,):
                b.tube([(s * 0.52, 0, z), (-s * 0.34, 0, z)], 0.014, k.brass, 10)
                b.lathe([(0.0, -0.022), (0.022, 0.0), (0.0, 0.022)], (-s * 0.36, 0, z), k.brass, 10)
            put(ctx, b.mesh("number_blade"), "number_blade", (s * 1.47, y, 0), 0, "set1_room", "solid")
    for s in (-1, 1):
        for i, y in enumerate((-0.05, 1.9, 3.85, 5.8, 7.75, 9.7, 11.65, 13.6)):
            x = s * 1.92 if i not in (0, 4, 7) else s * 1.3
            spot(ctx, f"downlight{s}_{i}", (s * 1.25, y + 0.9, H1 - 0.03), (x, y + 0.9, 0), 62, WARM, 72)
            bulb(ctx, f"side{s}_{i}", (s * 4.6, y + 0.9, 2.95), 20, AMBER, 0.12) if i % 2 == 0 else None
        b = Build()
        for i, y in enumerate((-0.05, 1.9, 3.85, 5.8, 7.75, 9.7, 11.65, 13.6)):
            b.ring([(0.062, H1 - 0.012), (0.085, H1 - 0.012), (0.085, H1 - 0.001), (0.062, H1 - 0.001)], (s * 1.25, y + 0.9, 0), k.brass, 20, "z")
            b.lathe([(0.058, H1 - 0.004), (0.058, H1 - 0.002)], (s * 1.25, y + 0.9, 0), k.shade, 16)
        put(ctx, b.mesh("downlights"), "downlights", group="set1_room", kind="free")
    for s in (-1, 1):                                     # soft glow of the machines themselves
        for y0, y1 in ((0.9, 5.6), (8.4, 12.4)):
            area(ctx, f"screen_glow{s}", (s * 1.72, (y0 + y1) / 2, 1.25), (0, (y0 + y1) / 2, 1.05), 26, y1 - y0, (1.0, 0.50, 0.26), 0.9).rotation_euler = (math.radians(90), 0, math.radians(90 * s))
    area(ctx, "camera_side_fill", (0.3, -2.4, 2.6), (0, 3.5, 1.1), 55, 1.8, WARM, 0.9)


def front(ctx, k, name, w, h, color, trim, x, y, rot, floors=2, porch=True, seed=1):
    """One building front of a western street: clapboards, lit windows, doors, porch, sign, false front."""
    rng = random.Random(seed)
    b = Build()
    boards = pbr("wood_planks", 1.3, color, 1.0, 0.95)
    edge = pbr("weathered_planks", 1.2, trim, 0.9, 0.95)
    roof = pbr("weathered_brown_planks", 1.3, (0.75, 0.62, 0.52), 1.0, 0.95)
    pane = lamp("window_warm", (1.0, 0.52, 0.18), 0.85)
    cloth = pbr("denmin_fabric_02", 0.6, (1.9, 1.5, 1.05), 0.5)
    fl = h / (floors + 0.62)
    b.box((-w / 2, 0.04, 0), (w / 2, 0.55, h), edge)
    n = int(h / 0.19)
    for i in range(n):                                    # clapboards, each leaning a little
        z0 = i * h / n
        b.add([(-w / 2, 0.005, z0), (w / 2, 0.005, z0), (w / 2, 0.032, z0 + h / n), (-w / 2, 0.032, z0 + h / n), (-w / 2, 0.05, z0), (w / 2, 0.05, z0), (w / 2, 0.05, z0 + h / n), (-w / 2, 0.05, z0 + h / n)], [(0, 1, 2, 3), (4, 5, 1, 0), (1, 5, 6, 2), (4, 0, 3, 7)], boards, grain=0)
    for s in (-1, 1):
        b.box((s * (w / 2 - 0.09) - 0.10, -0.045, 0), (s * (w / 2 - 0.09) + 0.10, 0.06, h), edge, 0.01, 2)

    def window(cx, z, ww, hh, curtain=True):
        b.box((cx - ww / 2, -0.02, z), (cx + ww / 2, 0.04, z + hh), pane)
        for s in (-1, 1):
            b.box((cx + s * ww / 2 - 0.06, -0.075, z - 0.08), (cx + s * ww / 2 + 0.06, 0.03, z + hh + 0.10), edge, 0.008, 2)
            if curtain:
                for q in range(5):                       # folds
                    a = cx + s * (ww / 2 - 0.07 - q * 0.045)
                    b.lathe([(0.026, z + 0.02), (0.022 + 0.004 * (q % 2), z + hh * 0.5), (0.027, z + hh)], (a, -0.030, 0), cloth, 7)
            b.box((cx + s * (ww / 2 + 0.26) - 0.17, -0.055, z - 0.02), (cx + s * (ww / 2 + 0.26) + 0.17, -0.01, z + hh + 0.02), edge, 0.006, 2)        # shutters
            for q in range(int(hh / 0.085)):
                zz = z + 0.03 + q * 0.085
                b.box((cx + s * (ww / 2 + 0.26) - 0.13, -0.072, zz), (cx + s * (ww / 2 + 0.26) + 0.13, -0.050, zz + 0.055), boards, 0, 0)
        b.box((cx - ww / 2 - 0.12, -0.10, z - 0.11), (cx + ww / 2 + 0.12, 0.03, z - 0.05), edge, 0.01)
        b.box((cx - ww / 2 - 0.14, -0.11, z + hh + 0.06), (cx + ww / 2 + 0.14, 0.03, z + hh + 0.16), edge, 0.014)
        b.box((cx - 0.016, -0.062, z), (cx + 0.016, -0.02, z + hh), edge)
        for q in (0.34, 0.67):
            b.box((cx - ww / 2, -0.058, z + hh * q - 0.014), (cx + ww / 2, -0.02, z + hh * q + 0.014), edge)

    base = 0.18
    b.box((-w / 2, -1.45, 0), (w / 2, 0.0, base - 0.03), edge)                        # boardwalk
    for i in range(int(w / 0.19)):
        x0 = -w / 2 + i * w / int(w / 0.19)
        b.box((x0 + 0.004, -1.50, base - 0.03), (x0 + w / int(w / 0.19) - 0.004, 0.0, base - rng.uniform(0, 0.004)), roof, 0.003, 1)
    dw = 0.62                                             # door
    b.box((-dw - 0.10, -0.07, base), (-dw, 0.03, base + 2.22), edge, 0.01, 2)
    b.box((dw, -0.07, base), (dw + 0.10, 0.03, base + 2.22), edge, 0.01, 2)
    b.box((-dw - 0.14, -0.10, base + 2.22), (dw + 0.14, 0.03, base + 2.36), edge, 0.012)
    b.box((-dw, -0.008, base), (dw, 0.03, base + 2.22), pane if name == "saloon" else k.wood)
    for s in (-1, 1):
        a0, a1 = sorted((s * 0.012, s * (dw - 0.02)))
        if name == "saloon":                             # swing doors
            b.box((a0, -0.065, base + 0.50), (a1, -0.030, base + 1.48), edge, 0.008, 2)
            for q in range(9):
                b.box((a0 + 0.07, -0.082, base + 0.58 + q * 0.09), (a1 - 0.07, -0.060, base + 0.64 + q * 0.09), boards, 0.004, 0)
        else:
            b.box((a0, -0.045, base), (a1, -0.008, base + 2.2), edge, 0.008, 2)
            b.box((a0 + 0.08, -0.050, base + 1.15), (a1 - 0.08, -0.044, base + 2.05), pane)
            b.box((a0 + 0.08, -0.058, base + 0.18), (a1 - 0.08, -0.044, base + 0.95), boards, 0.01, 2)
            b.lathe([(0.0, 0.0), (0.022, 0.012), (0.022, 0.03), (0.0, 0.04)], (s * 0.10, -0.045, base + 1.05), k.dull, 10, "y")
    wx = (w / 2 + dw) / 2 + 0.05
    if w > 4.2:
        for s in (-1, 1):
            window(s * wx, base + 0.72, min(1.15, w / 2 - dw - 1.25), 1.30)
    for f in range(1, floors):
        for s in ((-1, 0, 1) if w > 5 else (-0.8, 0.8)):
            window(s * w * 0.31, fl * f + 0.95, 0.82, 1.35)
    if porch:
        z = fl + 0.05
        b.add([(-w / 2 - 0.1, -1.62, z), (w / 2 + 0.1, -1.62, z), (w / 2 + 0.1, 0.0, z + 0.42), (-w / 2 - 0.1, 0.0, z + 0.42), (-w / 2 - 0.1, -1.62, z + 0.05), (w / 2 + 0.1, -1.62, z + 0.05), (w / 2 + 0.1, 0.0, z + 0.47), (-w / 2 - 0.1, 0.0, z + 0.47)],
              [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], roof, grain=1)
        for i in range(int(w / 0.3)):                     # battens
            x0 = -w / 2 + 0.1 + i * 0.3
            b.add([(x0, -1.63, z + 0.05), (x0 + 0.04, -1.63, z + 0.05), (x0 + 0.04, 0, z + 0.47), (x0, 0, z + 0.47), (x0, -1.63, z + 0.075), (x0 + 0.04, -1.63, z + 0.075), (x0 + 0.04, 0, z + 0.495), (x0, 0, z + 0.495)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], edge, grain=1)
        b.box((-w / 2, -1.52, z - 0.16), (w / 2, -1.40, z), edge, 0.01)
        for p in range(4):
            px = -w / 2 + 0.12 + (w - 0.24) * p / 3
            b.box((px - 0.07, -1.53, base), (px + 0.07, -1.39, base + 0.9), edge, 0.014, 2)
            b.lathe([(0.062, base + 0.9), (0.068, base + 0.95), (0.045, base + 1.0), (0.055, base + 1.5), (0.045, z - 0.35), (0.068, z - 0.30), (0.062, z - 0.16)], (px, -1.46, 0), edge, 12)
            for s in (-1, 1):
                if (p, s) not in ((0, -1), (3, 1)):
                    b.tube([(px + s * 0.05, -1.46, z - 0.52), (px + s * 0.16, -1.46, z - 0.33), (px + s * 0.36, -1.46, z - 0.17)], 0.022, edge, 6)
            if p in (0, 2):
                a, c = px + 0.07, px + (w - 0.24) / 3 - 0.07
                for q in (0.35, 0.86):
                    b.box((a, -1.49, base + q), (c, -1.43, base + q + 0.05), edge, 0.008, 0)
                for q in range(int((c - a) / 0.13)):
                    b.lathe([(0.018, base + 0.40), (0.027, base + 0.55), (0.015, base + 0.66), (0.018, base + 0.86)], (a + 0.07 + q * 0.13, -1.46, 0), edge, 7)
    z = h - 0.62 * fl
    b.box((-w / 2 - 0.05, -0.10, h - 0.16), (w / 2 + 0.05, 0.55, h), edge, 0.02, 0)
    b.box((-w / 2 - 0.14, -0.22, h), (w / 2 + 0.14, 0.55, h + 0.12), edge, 0.03, 0)
    for i in range(int(w / 0.55) + 1):
        px = -w / 2 + 0.1 + (w - 0.2) * i / int(w / 0.55)
        b.prism([(-0.19, h - 0.01), (-0.19, h - 0.08), (-0.07, h - 0.36), (0.0, h - 0.40), (0.0, h - 0.01)], px - 0.04, px + 0.04, edge, 0.006)
    sw = min(w * 0.42, 2.3)
    sh = sw * 340 / 1500
    b.card((0, -0.12, h - 0.44 - sh * 0.55), (sw, 0, 0), (0, 0, sh), k.art("front_" + name, 0.35, rough=0.8), 0.06, edge)
    o = put(ctx, b.mesh("front_" + name), "front_" + name, (x, y, 0), rot, "set2_room", "solid")
    R = Matrix.Rotation(math.radians(rot), 3, "Z")
    for s in (-1, 1):                                     # sign lamps and porch light
        p = Vector((x, y, 0)) + R @ Vector((s * sw * 0.55, -1.0, h - 0.1))
        q = Vector((x, y, 0)) + R @ Vector((s * sw * 0.45, 0, h - 0.9))
        spot(ctx, f"sign_light_{name}", p, q, 55, WARM, 110, 0.9, 0.08)
    p = Vector((x, y, 0)) + R @ Vector((0, -1.0, fl - 0.30))
    bulb(ctx, f"porch_light_{name}", p, 80, AMBER, 0.10)
    return o


def western(ctx, k):
    S = lambda *a, **q: solid(ctx, *a, group="set2_room", **q)
    y0, y1 = END + 0.5, 34.0
    planks = pbr("wood_floor_worn", 2.2, (0.80, 0.58, 0.42), 1.0, 0.8)
    S("floor2", (-9.2, y0, -0.1), (9.2, y1 + 0.3, 0), planks)
    S("carpet2", (CX - 3.3, y0 + 0.25, 0.0), (CX + 3.3, CY + 3.3, 0.012), k.art("carpet_west", rough=0.95, tile=2.2, bump=0.5, tint=(1.4, 1.35, 1.3)))
    for i, (lo, hi) in enumerate((((-3.38, y0 + 0.17 - CY), (3.38, y0 + 0.25 - CY)), ((-3.38, 3.30), (3.38, 3.38)), ((-3.38, y0 + 0.25 - CY), (-3.30, 3.30)), ((3.30, y0 + 0.25 - CY), (3.38, 3.30)))):
        S(f"carpet_edge{i}", (CX + lo[0], CY + lo[1], 0), (CX + hi[0], CY + hi[1], 0.014), k.dull)
    sky = k.art("sky_dusk", 0.62, rough=1.0, tint=(1, 1, 1.02), dark=True)
    wall = pbr("plaster_grey_04", 3.0, (0.20, 0.19, 0.34), 0.6)
    S("ceiling2", (-9.2, y0, H2 + 0.004), (9.2, y1 + 0.3, H2 + 0.1), wall)
    b = Build()
    ym, yh = (y0 + y1 + 0.3) / 2, (y1 + 0.3 - y0) / 2
    b.card((0, ym, H2), (9.2, 0, 0), (0, -yh, 0), sky)
    b.card((0, y1 + 0.28, H2 / 2), (9.2, 0, 0), (0, 0, H2 / 2), sky)
    b.card((9.18, ym, H2 / 2), (0, -yh, 0), (0, 0, H2 / 2), sky)
    b.card((-9.18, ym, H2 / 2), (0, yh, 0), (0, 0, H2 / 2), sky)
    put(ctx, b.mesh("painted_sky"), "painted_sky", group="set2_room", kind="free")
    S("wall2_l", (-9.4, y0, 0), (-9.2, y1 + 0.3, H2), wall)
    S("wall2_r", (9.2, y0, 0), (9.4, y1 + 0.3, H2), wall)
    S("wall2_b", (-9.4, y1 + 0.3, 0), (9.4, y1 + 0.5, H2), wall)
    S("wall2_f", (-9.4, END + 0.42, H1), (9.4, y0, H2), wall)
    for s in (-1, 1):
        a, b_ = sorted((s * 6.2, s * 9.4))
        S(f"wall2_f{s}", (a, END + 0.42, 0), (b_, y0, H1), wall)
    b = Build()                                           # the way back, seen from this side
    b.card((0, 0.10, 3.5), (-2.3, 0, 0), (0, 0, 0.4025), k.art("west_arch", 0.8), 0.06, k.dull)
    put(ctx, b.mesh("west_arch_sign"), "west_arch_sign", (0, y0, 0), 0, "set2_room", "free")

    beam = pbr("rough_wood", 1.3, (0.52, 0.34, 0.24), 0.9, 0.9)
    b = Build()
    for s in (-1, 1):
        b.box((s * 9.0 - 0.18, y0, H2 - 0.52), (s * 9.0 + 0.18, y1 + 0.3, H2 - 0.01), beam, 0.03, 1)
        b.box((s * 8.86 - 0.05, y0, H2 - 0.60), (s * 8.86 + 0.05, y1 + 0.3, H2 - 0.50), k.dull, 0.01, 1)
        b.box((s * 9.02 - 0.17, y1 - 0.05, 0), (s * 9.02 + 0.17, y1 + 0.29, H2 - 0.5), beam, 0.03, 2)
    b.box((-8.82, y1 - 0.08, H2 - 0.52), (8.82, y1 + 0.28, H2 - 0.01), beam, 0.03, 0)
    b.box((-8.82, y1 - 0.16, H2 - 0.60), (8.82, y1 - 0.05, H2 - 0.50), k.dull, 0.01, 0)
    put(ctx, b.mesh("cornice"), "cornice", group="set2_room", kind="solid")
    for i, y in enumerate((17.9, 21.4, 29.7, 32.3)):
        b = Build()
        for z0, z1 in ((8.55, 8.72), (9.42, 9.59)):
            b.box((-8.8, -0.09, z0), (8.8, 0.09, z1), beam, 0.015, 0)
        for j in range(12):
            a0, a1 = -8.7 + j * 1.45, -8.7 + (j + 1) * 1.45
            za, zb = (8.70, 9.44) if j % 2 == 0 else (9.44, 8.70)
            b.tube([(a0, 0, za), (a1, 0, zb)], 0.045, beam, 6)
            b.box((a0 - 0.05, -0.11, 8.52), (a0 + 0.05, 0.11, 8.75), k.iron, 0.006)
        for x in (-6.2, -3.4, 3.4, 6.2):                  # stage lamps
            b.box((x - 0.02, -0.02, 8.30), (x + 0.02, 0.02, 8.56), k.iron)
            b.lathe([(0.10, 0.16), (0.115, 0.14), (0.115, -0.14), (0.135, -0.19)], (x, 0, 8.20), k.iron, 14)
            b.lathe([(0.098, -0.192), (0.098, -0.180)], (x, 0, 8.20), k.shade, 14)
        put(ctx, b.mesh("roof_truss"), "roof_truss", (0, y, 0), 0, "set2_room", "solid")
    for i, (x, y, z) in enumerate(((-4.3, 29.7, 6.3), (4.6, 29.7, 6.1), (-5.0, 21.4, 6.2), (5.0, 21.4, 6.2))):
        prop(ctx, "lantern_chandelier_01", x, y, z, rot=30 * i, mount="ceiling", name="lantern")
        b = Build()
        b.tube([(x, y, z + 1.25), (x, y, 8.56)], 0.014, k.iron, 6)
        put(ctx, b.mesh("lantern_rod"), "lantern_rod", group="set2_room", kind="free")
        bulb(ctx, "lantern_light", (x, y, z + 0.35), 45, AMBER, 0.15)

    front(ctx, k, "saloon", 6.4, 7.5, (0.90, 0.36, 0.24), (0.95, 0.80, 0.58), 8.62, 30.4, -90, 2, True, 2)
    front(ctx, k, "general", 5.6, 6.4, (0.42, 0.66, 0.58), (1.0, 0.86, 0.66), 8.62, 23.9, -90, 2, True, 3)
    front(ctx, k, "bank", 4.6, 5.6, (0.78, 0.62, 0.42), (0.52, 0.34, 0.24), 8.62, 18.7, -90, 1, True, 4)
    front(ctx, k, "hotel", 7.0, 8.0, (0.92, 0.76, 0.50), (0.46, 0.22, 0.16), -4.9, 33.72, 0, 2, True, 5)
    front(ctx, k, "assay", 5.6, 6.0, (0.56, 0.42, 0.34), (0.90, 0.76, 0.56), -8.62, 28.0, 90, 1, True, 6)
    front(ctx, k, "livery", 6.6, 7.2, (0.62, 0.24, 0.16), (0.88, 0.76, 0.60), -8.62, 21.2, 90, 1, True, 7)

    # the mountain with the mine, back right
    rock = pbr("rock_face_03", 2.6, (1.12, 0.74, 0.52), 1.4, 1.0)
    nx, nz = 120, 110
    V, F, U = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            x, z = -1.15 + u * 9.0, v * 9.3 * (0.72 + 0.28 * math.sin(u * 2.6 + 0.5))
            p = Vector((x * 0.55, z * 0.45, 3.1))
            r = sum(abs(noise.noise(p * 2 ** o)) / 1.7 ** o for o in range(6))
            ledge = 0.22 * (abs((z * 1.1 + 0.7 * noise.noise(p)) % 1.0 - 0.5) * 2) ** 2
            dep = 0.25 + (1 - v) ** 0.8 * 2.1 + r * 0.95 + ledge
            portal = math.exp(-((x - 4.9) / 1.5) ** 4) * (1 if z < 2.7 else math.exp(-((z - 2.7) / 0.5) ** 2))
            dep = dep * (1 - portal) + 0.22 * portal
            V.append((x, y1 + 0.28 - dep, z))
            U.append((x, z + dep * 0.5))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            F.append((a, a + 1, a + nx + 2, a + nx + 1))
    b = Build()
    b.add(V, F, rock, [[U[a] for a in f] for f in F], True)
    timber = pbr("rough_wood", 1.2, (0.80, 0.56, 0.38), 1.0, 0.95)
    mx, my = 4.9, y1 - 0.15
    b.box((mx - 1.10, my, 0), (mx + 1.10, my + 0.1, 2.5), k.black)
    for d in range(3):
        yy = my - 0.35 - d * 0.55
        for s in (-1, 1):
            b.box((mx + s * 1.12 - 0.12, yy, 0), (mx + s * 1.12 + 0.12, yy + 0.24, 2.35), timber, 0.02, 2)
        b.box((mx - 1.45, yy - 0.02, 2.35), (mx + 1.45, yy + 0.26, 2.62), timber, 0.025, 0)
    for s in (-1, 1):
        b.box((mx + s * 0.35 - 0.03, my - 3.2, 0), (mx + s * 0.35 + 0.03, my, 0.07), k.iron, 0.006, 1)
    for i in range(7):
        b.box((mx - 0.62, my - 3.1 + i * 0.45, 0), (mx + 0.62, my - 2.95 + i * 0.45, 0.035), timber, 0.008, 0)
    b.card((mx, my - 1.50, 2.95), (0.95, 0, 0), (0, 0, 0.323), k.art("mine", 0.3), 0.05, timber)
    put(ctx, b.mesh("mountain"), "mountain", group="set2_room", kind="solid")
    bulb(ctx, "mine_light", (mx, my - 0.9, 2.1), 30, AMBER, 0.06)

    # street furniture
    P = lambda *a, **q: prop(ctx, *a, **q)
    for x, y, r in ((6.2, 27.2, 10), (5.55, 27.6, 80), (-5.9, 24.5, 30), (6.3, 20.9, 0), (-6.2, 30.9, 50)):
        P("wine_barrel_01", x, y, rot=r)
    P("Lantern_01", 6.2, 27.2, rest=1.6)
    P("wooden_crate_02", 5.4, 28.6, rot=20)
    P("wooden_crate_01", 5.6, 21.6, rot=-12)
    P("Lantern_01", -5.9, 24.5, rest=1.6)
    P("wooden_crate_02", -5.3, 25.8, rot=-25)
    P("treasure_chest", 2.9, 29.9, rot=15)
    for i, (x, y, h) in enumerate(((-5.2, 29.9, 1.05), (5.95, 31.0, 0.9), (1.3, 30.3, 0.8))):
        P("rock_07", x, y, height=h * 0.6, rot=70 * i)
    for x, y in ((-3.9, 19.6), (3.9, 19.6), (-3.9, 31.2), (4.2, 30.0)):                # lamp posts
        b = Build()
        b.lathe([(0.17, 0.0), (0.17, 0.05), (0.12, 0.10), (0.085, 0.30), (0.10, 0.36), (0.055, 0.44), (0.045, 1.2), (0.060, 1.24), (0.042, 1.30), (0.036, 2.75), (0.06, 2.80), (0.045, 2.86)], (0, 0, 0), k.iron, 16)
        b.lathe([(0.085, 2.86), (0.145, 3.20), (0.150, 3.21)], (0, 0, 0), k.shade, 6, smooth=False)
        b.lathe([(0.17, 3.21), (0.16, 3.25), (0.06, 3.36), (0.02, 3.40), (0.03, 3.43), (0.0, 3.48)], (0, 0, 0), k.iron, 6, smooth=False)
        for s in range(6):
            a = math.pi / 3 * s
            b.tube([(0.088 * math.cos(a), 0.088 * math.sin(a), 2.86), (0.150 * math.cos(a), 0.150 * math.sin(a), 3.21)], 0.007, k.iron, 5)
        put(ctx, b.mesh("lamp_post"), "lamp_post", (x, y, 0), 0, "set2_props")
        bulb(ctx, "street_lamp", (x, y, 3.05), 48, AMBER, 0.13).visible_camera = False

    # light: warm from low lamps, dusk blue from above
    area(ctx, "dusk_l", (-6.5, 22.8, 8.2), (CX, CY, 5.0), 300, 3.2, (0.42, 0.50, 1.0))
    area(ctx, "dusk_back", (4.0, 31.2, 8.2), (CX, CY, 6.5), 260, 3.0, (0.55, 0.50, 1.0))
    area(ctx, "sunset_key", (-7.0, 17.6, 6.2), (CX, CY, 5.2), 620, 2.2, (1.0, 0.62, 0.34))
    area(ctx, "street_fill", (0, 17.2, 6.4), (0.5, 28.0, 3.0), 420, 4.5, (1.0, 0.74, 0.52), 1.4)
    area(ctx, "street_r", (4.4, 24.5, 7.9), (9.0, 27.0, 3.0), 520, 3.0, (1.0, 0.70, 0.46), 5.0)
    area(ctx, "street_l", (-4.4, 27.5, 7.9), (-9.0, 25.5, 3.0), 420, 3.0, (1.0, 0.70, 0.46), 5.0)
    area(ctx, "street_b", (-1.5, 30.9, 7.9), (-1.5, 34.0, 3.0), 420, 4.5, (1.0, 0.68, 0.44), 2.0)
    for s in (-1, 1):
        area(ctx, "mountain_wash", (3.5 + s * 2.2, 29.9, 0.35), (3.5 + s * 2.2, 34, 5.5), 90, 1.0, (1.0, 0.50, 0.24))


def tower(ctx, k):
    core = Build()
    brick = pbr("red_brick", 1.25, (1.0, 0.72, 0.58), 1.6, 1.0, 0.45)
    core.box((-CORE, -CORE, 0), (CORE, CORE, H2), brick, 0.012, 0)
    o = put(ctx, core.mesh("brick_core"), "brick_core", (CX, CY, 0), 0, "tower_brick_core", "solid")
    ctx.named["brick_core"] = o
    b = Build()                                           # old fittings left on the brick
    for z in (3.05, 5.0, 7.2):
        for q in range(4):
            b.M = Matrix.Rotation(math.pi / 2 * q, 4, "Z")
            b.box((-CORE - 0.014, -CORE - 0.014, z), (CORE + 0.0, -CORE - 0.0005, z + 0.085), k.iron, 0.002)
            for s in (-0.38, 0.0, 0.38):
                b.lathe([(0.020, 0.0), (0.020, 0.010), (0.010, 0.016)], (s, -CORE - 0.014, z + 0.042), k.iron, 6, "y", False)
        b.M = Matrix()
    pipe = pbr("rusty_metal_02", 0.8, (0.62, 0.34, 0.26), 0.5, 1.0)
    b.tube([(-CORE - 0.016, 0.34, 0.02), (-CORE - 0.016, 0.34, 8.6)], 0.011, pipe, 8)
    for z in (2.7, 4.1, 5.7, 7.8):
        b.box((-CORE - 0.032, 0.315, z), (-CORE - 0.001, 0.365, z + 0.025), pipe, 0.003)
    put(ctx, b.mesh("core_fittings"), "core_fittings", (CX, CY, 0), 0, "tower_brick_core", "free")

    green = pbr("painted_plaster_wall", 1.6, (0.10, 0.25, 0.20), 0.35, 0.5)
    oxblood = pbr("rosewood_veneer1", 1.2, (0.72, 0.26, 0.18), 0.4, 0.5)
    cream = pbr("white_plaster_02", 1.5, (0.95, 0.76, 0.50), 0.4, 0.55)
    slate = pbr("weathered_planks", 0.9, (0.30, 0.40, 0.42), 1.0, 0.8)
    stud = pbr("plywood", 1.4, (1.15, 0.84, 0.56), 0.6, 0.9)
    gold = k.brass
    face = k.art("clock_face", 1.25, rough=0.5)
    t = Build()
    Q = lambda q: Matrix.Rotation(math.pi / 2 * q, 4, "Z")

    def hoop(half, th, z0, z1, mat, bevel=0.0):
        """Square moulding round the tower: four closed pieces that meet without overlapping."""
        for s in (-1, 1):
            a, c = sorted((s * half, s * (half - th)))
            t.box((-half, a, z0), (half, c, z1), mat, bevel)
            t.box((a, -half + th, z0), (c, half - th, z1), mat, bevel)

    def stage(h, z0, z1, mat, post=0.16):
        for q in range(4):
            t.M = Q(q)
            t.box((-h + post - 0.02, -h + 0.02, z0), (h - post + 0.02, -h + 0.05, z1), mat, 0, 2)              # skin
            n = 5
            for i in range(n):                            # framing behind it, seen in the cutaway
                x = -h + post + 0.06 + (2 * h - 2 * post - 0.12) * i / (n - 1)
                t.box((x - 0.022, -h + 0.052, z0 + 0.05), (x + 0.022, -h + 0.142, z1 - 0.05), stud, 0, 2)
            for z in (z0, z1 - 0.05):
                t.box((-h + post, -h + 0.052, z), (h - post, -h + 0.142, z + 0.05), stud, 0, 0)
            t.box((-h - 0.02, -h - 0.02, z0), (-h + post, -h + post, z1), oxblood, 0.012, 2)                     # corner post
            t.box((-h - 0.045, -h - 0.045, z0), (-h + post + 0.015, -h + post + 0.015, z0 + 0.14), cream, 0.012)
            t.box((-h - 0.045, -h - 0.045, z1 - 0.12), (-h + post + 0.015, -h + post + 0.015, z1), cream, 0.012)
        t.M = Matrix()

    def panel(x0, x1, z0, z1, y, mat, rim, w=0.045):
        t.box((x0, y - 0.012, z0), (x1, y + 0.018, z1), mat, 0.004, 2)
        for lo, hi in (((x0, z0), (x1, z0 + w)), ((x0, z1 - w), (x1, z1)), ((x0, z0 + w), (x0 + w, z1 - w)), ((x1 - w, z0 + w), (x1, z1 - w))):
            t.box((lo[0], y - 0.034, lo[1]), (hi[0], y - 0.010, hi[1]), rim, 0.006)

    lights = []
    # base behind the machines
    h = 1.30
    stage(h, 0.0, 2.24, oxblood)
    hoop(h + 0.04, 0.05, 0.0, 0.16, cream, 0.008)
    for a, z, d, m in ((h + 0.07, 2.24, 0.07, cream), (h + 0.14, 2.31, 0.10, oxblood), (h + 0.20, 2.41, 0.06, cream)):
        hoop(a, a - 0.66, z, z + d, m, 0.012)
    for q in range(4):
        R = Q(q)
        for i in range(19):
            lights.append((R @ Vector((-1.35 + i * 0.15, -h - 0.14, 2.36)), R @ Vector((0, -1, 0))))
    # shaft
    h, z0, z1 = 1.08, 2.47, 5.08
    stage(h, z0, z1, green)
    for q in range(4):
        t.M = Q(q)
        for s in (-1, 1):
            panel(s * 0.66 - 0.18, s * 0.66 + 0.18, 2.72, 4.45, -h, oxblood, gold)
        # tall arched window with warm glass and louvres
        t.box((-0.36, -h - 0.030, 2.66), (0.36, -h + 0.019, 2.74), cream, 0.012)
        for s in (-1, 1):
            t.box((s * 0.33 - 0.035, -h - 0.030, 2.74), (s * 0.33 + 0.035, -h + 0.019, 4.05), cream, 0.01, 2)
        t.box((-0.295, -h - 0.004, 2.74), (0.295, -h + 0.019, 4.05), k.shade)
        n = 12
        arc = [(0.365 * math.cos(math.pi * i / n), 4.05 + 0.365 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        arci = [(0.295 * math.cos(math.pi * i / n), 4.05 + 0.295 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for i in range(n):
            t.prism([arc[i], arc[i + 1], arci[i + 1], arci[i]], -h - 0.030, -h + 0.019, cream, 0, "y")
        t.prism(arci, -h - 0.004, -h + 0.019, k.shade, 0, "y")
        t.box((-0.045, -h - 0.055, 4.36), (0.045, -h + 0.019, 4.50), gold, 0.01)
        t.box((-0.014, -h - 0.024, 2.74), (0.014, -h - 0.004, 4.33), cream)
        for i in range(5):
            t.box((-0.295, -h - 0.022, 2.98 + i * 0.25), (0.295, -h - 0.004, 3.005 + i * 0.25), cream)
        sg = 0.80
        t.box((-sg - 0.05, -h - 0.075, 4.52), (sg + 0.05, -h + 0.019, 5.00), gold, 0.02)
        c = Vector((0, -h - 0.085, 4.76))
        t.card(c, (sg, 0, 0), (0, 0, sg * 300 / 1400), k.art("tower_sign", 0.9), 0.0095, gold)
        R = Q(q)
        for i in range(14):
            for z in (4.550, 4.970):
                lights.append((R @ Vector((-0.78 + i * 0.12, -h - 0.075, z)), R @ Vector((0, -1, 0))))
    t.M = Matrix()
    for a, z, d, m in ((h + 0.07, 5.08, 0.08, cream), (h + 0.14, 5.16, 0.10, oxblood), (h + 0.20, 5.26, 0.07, cream), (h + 0.10, 5.33, 0.06, oxblood)):
        hoop(a, a - 0.66, z, z + d, m, 0.012)
    # clock stage
    h, z0, z1 = 1.10, 5.39, 7.10
    stage(h, z0, z1, green, 0.13)
    zc = 6.245
    for q in range(4):
        t.M = Q(q)
        t.box((-0.84, -h - 0.030, zc - 0.84), (0.84, -h + 0.019, zc + 0.84), oxblood, 0.012, 2)
        for sx in (-1, 1):                                # scrolled corners
            for sz in (-1, 1):
                t.lathe([(0.060, 0.0), (0.060, 0.018), (0.036, 0.030), (0.036, 0.040), (0.0, 0.050)], (sx * 0.735, -h - 0.030, zc + sz * 0.735), gold, 20, "y")
        t.disc((0, -h - 0.060, zc), 0.735, 0.030, face, gold)
        t.ring([(0.725, 0.0), (0.725, 0.085), (0.755, 0.110), (0.795, 0.085), (0.815, 0.0)], (0, -h - 0.030, zc), gold, 64)
        for ang, ln, w in ((math.radians(-60 - 4), 0.40, 0.034), (math.radians(48), 0.62, 0.022)):      # ten past eight minutes: 10:08
            d, n_ = Vector((math.sin(ang), 0, math.cos(ang))), Vector((math.cos(ang), 0, -math.sin(ang)))
            y = -h - 0.078 if ln < 0.5 else -h - 0.092
            pts = [(-0.14, w * 0.9), (-0.02, w * 0.6), (ln * 0.55, w * 0.8), (ln * 0.72, w * 2.0), (ln * 0.84, w * 0.7), (ln, 0.004)]
            out = [d * a + n_ * c for a, c in pts] + [d * a - n_ * c for a, c in reversed(pts)]
            m = len(out)
            V = [p + Vector((0, y, zc)) for p in out] + [p + Vector((0, y + 0.008, zc)) for p in out]
            t.add(V, [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], k.black)
        t.lathe([(0.045, 0.0), (0.045, 0.045), (0.02, 0.055), (0.0, 0.058)], (0, -h - 0.060, zc), gold, 18, "y")
        # turned corner column
        t.lathe([(0.085, 5.40), (0.085, 5.50), (0.060, 5.54), (0.070, 5.60), (0.050, 5.66), (0.058, 6.2), (0.048, 6.78), (0.070, 6.84), (0.058, 6.88), (0.085, 6.94), (0.085, 7.09)], (-h - 0.06, -h - 0.06, 0), gold, 20)
    t.M = Matrix()
    for a, z, d, m in ((h + 0.16, 7.10, 0.07, cream), (h + 0.18, 7.17, 0.12, oxblood), (h + 0.27, 7.29, 0.07, cream), (h + 0.32, 7.36, 0.06, oxblood), (h + 0.35, 7.42, 0.03, gold)):
        hoop(a, a - 0.66, z, z + d, m, 0.012)
    for q in range(4):
        t.M = Q(q)
        for i in range(9):                                # brackets under the eaves
            x = -1.16 + i * 0.29
            t.prism([(-h - 0.262, 7.287), (-h - 0.262, 7.24), (-h - 0.23, 7.17), (-h - 0.19, 7.11), (-h - 0.185, 7.287)], x - 0.045, x + 0.045, cream, 0.006)
        R = Q(q)
        for i in range(21):
            lights.append((R @ Vector((-1.35 + i * 0.135, -h - 0.32, 7.39)), R @ Vector((0, -1, 0))))
        # mansard roof: courses of slates
        n = 11
        for i in range(n):
            a, c = i / n, (i + 1) / n
            f = lambda u: 1.36 - 0.52 * (1 - (1 - u) ** 1.7)
            t.slab(f(a) + 0.016, 7.452 + 1.26 * a, f(c) + 0.004, 7.452 + 1.26 * c + 0.012, 0.035, slate)
        for i in range(4):                                # rafters
            x = -0.55 + i * 0.3667
            t.add([(x - 0.02, -1.00, 7.46), (x + 0.02, -1.00, 7.46), (x + 0.02, -0.78, 8.68), (x - 0.02, -0.78, 8.68), (x - 0.02, -0.91, 7.46), (x + 0.02, -0.91, 7.46), (x + 0.02, -0.69, 8.68), (x - 0.02, -0.69, 8.68)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], stud, grain=2)
    t.M = Matrix()
    for a, z, d, m in ((0.90, 8.725, 0.06, cream), (0.94, 8.785, 0.05, gold)):
        hoop(a, a - 0.60, z, z + d, m, 0.010)
    top = 8.835                                           # iron cresting; its points end at exactly 30 feet
    for q in range(4):
        t.M = Q(q)
        t.box((-0.80, -0.845, top + 0.03), (0.80, -0.825, top + 0.045), k.iron)
        t.box((-0.80, -0.845, top + 0.145), (0.80, -0.825, top + 0.16), k.iron)
        for i in range(12):
            x = -0.737 + i * 0.134
            t.lathe([(0.008, top), (0.008, top + 0.17), (0.020, top + 0.19), (0.008, top + 0.205), (0.0, top + 0.245)], (x, -0.835, 0), k.iron, 6)
        t.lathe([(0.040, top), (0.040, top + 0.02), (0.018, top + 0.05), (0.018, top + 0.16), (0.040, top + 0.19), (0.034, top + 0.22), (0.010, top + 0.245), (0.014, top + 0.265), (0.0, TOWER)], (-0.835, -0.835, 0), gold, 12)
    t.M = Matrix()
    s = put(ctx, t.mesh("clock_shell"), "clock_shell", (CX, CY, 0), 0, "tower_shell", "free")
    ctx.named["clock_shell"] = s
    # above the roof the pillar runs on to the ceiling, painted like the sky
    c = Build()
    dusk = pbr("plaster_grey_04", 2.0, (0.16, 0.20, 0.46), 0.5)
    for q in range(4):
        c.M = Q(q)
        c.box((-0.60, -0.60, 8.84), (0.575, -0.575, H2 - 0.004), dusk, 0, 2)
        for zz, o in ((8.84, 0.05), (H2 - 0.16, 0.07), (H2 - 0.08, 0.12)):
            c.box((-0.60 - o, -0.60 - o, zz), (0.60, -0.602, zz + 0.075), gold, 0.008, 0)
    cover = put(ctx, c.mesh("pillar_cover"), "pillar_cover", (CX, CY, 0), 0, "tower_shell", "free")
    lights = [(p, o, i) for i, (p, o) in enumerate(lights)]
    lb = lambda keep: bulbs([q for q in lights if keep(q[0])], k.warm, k.brass, 0.022)
    put(ctx, lb(lambda p: True).mesh("tower_bulbs"), "tower_bulbs", (CX, CY, 0), 0, "tower_shell", "free")

    # the same shell with one corner sliced away
    raw = pbr("plywood", 0.8, (1.25, 0.92, 0.62), 0.5, 0.9)
    x, y = CUT
    cs = cutaway(ctx, s, x, y, 1, 1, raw, "clock_shell_cut", "tower_shell_cut")
    cutaway(ctx, cover, x, y, 1, 1, raw, "pillar_cover_cut", "tower_shell_cut")
    put(ctx, lb(lambda p: p.x > x - CX + 0.03 or p.y > y - CY + 0.03).mesh("tower_bulbs_cut"), "tower_bulbs_cut", (CX, CY, 0), 0, "tower_shell_cut", "free")
    ctx.named["clock_shell_cut"] = cs
    reveal(ctx, k, s, cover, lights, raw)
    spot(ctx, "work_light_low", (CX - 2.35, CY - 1.75, 2.75), (CX - 0.4, CY - 0.5, 5.2), 330, (1.0, 0.84, 0.66), 80, 0.8, 0.10, "tower_cut_light")
    spot(ctx, "work_light_front", (CX - 1.5, CY - 4.6, 7.9), (CX - 0.2, CY - 0.6, 5.6), 760, (1.0, 0.88, 0.72), 52, 0.8, 0.25, "tower_cut_light")

    for i, (px, py, z) in enumerate(((-0.80, 0.72, 3.6), (0.74, -0.80, 3.9), (-0.80, 0.72, 6.1), (0.74, -0.80, 6.0))):      # lights the timber inside
        o = bulb(ctx, f"inside_light{i}", (CX + px, CY + py, z), 11, (1.0, 0.78, 0.52), 0.05)
        ctx.collection("lights").objects.unlink(o)
        ctx.collection("tower_cut_light").objects.link(o)

    # fourteen machines: 4 + 3 + 4 + 3
    looks = [("w_49", "reels_west", 0, 0), ("w_1849", "reels_west2", 4, 1), ("w_6", "reels_west", 1, 2), ("w_49", "reels_west2", 3, 1), ("w_6", "reels_west2", 2, 0), ("w_1849", "reels_west", 5, 2)]
    i = 0
    for q, n in ((0, 4), (1, 3), (2, 4), (3, 3)):
        R = Matrix.Rotation(math.pi / 2 * q, 3, "Z")
        for j in range(n):
            p = R @ Vector(((j - (n - 1) / 2) * 0.74 - 0.03, -1.70, 0))
            k.at(ctx, (CX + p.x, CY + p.y, 0.0125), 90 * q, looks[i % 6], "tower_machines", True, True)
            i += 1
    for q in range(4):                                    # light that the tower itself throws
        p = Q(q) @ Vector((0, -2.1, 2.30))
        spot(ctx, "machine_wash", (CX + p.x * 1.18, CY + p.y * 1.18, 3.5), (CX + p.x * 0.85, CY + p.y * 0.85, 0.9), 70, WARM, 105, 0.9, 0.2)
        p = Q(q) @ Vector((0, -1.75, 2.62))
        spot(ctx, "tower_uplight", (CX + p.x, CY + p.y, 2.62), (CX + p.x * 0.55, CY + p.y * 0.55, 6.0), 90, AMBER, 95, 0.9, 0.12)


def visible(o, first, last, end):
    """Shown only from frame 'first' to frame 'last'."""
    for path in ("hide_render", "hide_viewport"):
        for f, v in [(1, first > 1)] + ([(first, False)] if first > 1 else []) + ([(last + 1, True)] if last < end else []):
            setattr(o, path, v)
            o.keyframe_insert(path, frame=f)


def reveal(ctx, k, shell, cover, lights, raw):
    """The cut travels from the corner of the tower to its final place: every frame has its own exactly sliced shell. Nothing else moves."""
    r = ctx.ep.get("reveal", {"at": 18.0, "seconds": 0.6})
    f0 = round(r["at"] * ctx.fps) + 1
    n = max(1, round(r["seconds"] * ctx.fps))
    for o in ctx.collection("tower_shell").objects:
        visible(o, 1, f0 - 1, ctx.frames)
    for o in ctx.collection("tower_shell_cut").objects:
        visible(o, f0 + n - 1, ctx.frames, ctx.frames)
    far = 1.72
    for i in range(n - 1):
        e = smoother(0, 1, (i + 1) / n)
        x, y = CX - far + (CUT[0] - CX + far) * e, CY - far + (CUT[1] - CY + far) * e
        g = "tower_reveal"
        made = [cutaway(ctx, shell, x, y, 1, 1, raw, f"clock_shell_reveal{i:02d}", g), cutaway(ctx, cover, x, y, 1, 1, raw, f"pillar_cover_reveal{i:02d}", g)]
        m = bulbs([q for q in lights if q[0].x > x - CX + 0.03 or q[0].y > y - CY + 0.03], k.warm, k.brass, 0.022).mesh(f"tower_bulbs_reveal{i:02d}")
        made.append(put(ctx, m, m.name, (CX, CY, 0), 0, g, "free"))
        for o in made:
            visible(o, f0 + i, f0 + i, ctx.frames)


def living_lights(ctx):
    """Small changes all the time: bulbs run, screens breathe, a few machines call for attention, buttons blink."""
    n, fps = ctx.frames, ctx.fps
    for m in list(bpy.data.materials):
        nm = m.name
        if not m.use_nodes or not (nm.startswith(("art_g_", "art_w_", "art_meter", "art_credits", "bulb_warm", "button", "candle", "art_bank", "art_denom", "art_jackpot"))):
            continue
        node = next((q for q in m.node_tree.nodes if q.type in ("EMISSION", "BSDF_PRINCIPLED")), None)
        i = next(a for a, s in enumerate(node.inputs) if s.name in ("Strength", "Emission Strength"))
        base = node.inputs[i].default_value
        if not base:
            continue
        ph = (sum(map(ord, nm)) * 0.37) % 1
        K = Keys(m.node_tree, n, "light_" + nm)
        path = f'nodes["{node.name}"].inputs[{i}].default_value'
        for f in range(n):
            t = f / fps
            if nm.startswith("bulb_warm"):
                u = (t * 0.9 - int(nm[9]) / 3) % 1
                v = 0.55 + 0.75 * math.exp(-((u - 0.5) / 0.20) ** 2)
            elif nm.startswith(("button", "candle")):
                v = 0.55 + 0.75 * smooth(0.35, 0.5, (t * 0.7 + ph) % 1) * (1 - smooth(0.85, 1.0, (t * 0.7 + ph) % 1))
            elif nm.startswith(("art_g_", "art_w_")) and not nm.endswith("_pay"):
                u = (t / 5.5 + ph) % 1
                v = 1 + 0.10 * math.sin(2 * math.pi * (t * 0.35 + ph)) + 0.45 * math.exp(-((u - 0.30) / 0.018) ** 2) + 0.45 * math.exp(-((u - 0.37) / 0.018) ** 2)
            else:
                v = 1 + 0.09 * math.sin(2 * math.pi * (t * 0.5 + ph))
            K.set(path, f, (base * v,))
        K.write(1)
    at = round(ctx.ep.get("reveal", {"at": 18.0})["at"] * fps)     # the work lights come up with the cut
    for o in ctx.collection("tower_cut_light").objects:
        K = Keys(o.data, n, o.name + "_up")
        e = o.data.energy
        for f in range(n):
            K.set("energy", f, (e * smooth(at, at + 20, f),))
        K.write(1)


def guides(ctx):
    marks = {"A1": (-0.45, 4.0), "A2": (0.45, 5.2), "A3": (-0.50, 8.6), "A4": (0.62, 10.4), "A5": (-0.12, 13.2), "B1": (-3.1, 21.9), "B2": (1.0, 21.2), "B3": (3.1, 22.0), "B4": (-0.9, 20.9), "B5": (-0.78, 21.75)}
    wire = simple("guide", (0.1, 0.8, 0.9), 0.9)
    for n, (x, y) in marks.items():
        me = bpy.data.meshes.new("card_" + n)
        me.from_pydata([(-0.32, 0, 0), (0.32, 0, 0), (0.32, 0, 1.7), (-0.32, 0, 1.7)], [], [(0, 1, 2, 3)])
        me.materials.append(wire)
        o = bpy.data.objects.new("CHAR_" + n, me)
        o.location = (x, y, 0.0)
        o.hide_render = True
        o.display_type = "WIRE"
        ctx.collection("character_guides").objects.link(o)
        ctx.marks["CHAR_" + n] = (x, y, 0.0)


def checks(ctx, rule):
    C = lambda n: list(bpy.data.collections[n].objects) if n in bpy.data.collections else []
    span = lambda o: [[f((o.matrix_world @ v.co)[i] for v in o.data.vertices) for f in (min, max)] for i in range(3)]
    sc = bpy.context.scene
    r = sc.render
    rule("format: 1080 x 1920 shape, 30 fps, 25 s", abs(r.resolution_x / r.resolution_y - 9 / 16) < 0.004 and r.fps == 30 and ctx.frames == 750, [ctx.frames, r.fps], [750, 30])
    n = [o for o in C("tower_machines") if o.name.startswith("slot_machine")]
    rule("machines round the pillar", len(n) == 14, len(n), 14)
    shell = span(ctx.named["clock_shell"])
    rule("tower height (m)", abs(shell[2][1] - TOWER) < 0.005 and abs(shell[2][0]) < 0.001, round(shell[2][1] - shell[2][0], 3), "9.144 (30 ft)")
    hit = _tree(ctx.named["clock_shell"]).overlap(_tree(ctx.named["brick_core"])) + _tree(ctx.named["clock_shell_cut"]).overlap(_tree(ctx.named["brick_core"]))
    rule("brick core and shell are separate and do not touch", not hit, len(hit), 0)
    gone = [v.co for v in ctx.named["clock_shell_cut"].data.vertices if v.co.x < CUT[0] - CX - 0.001 and v.co.y < CUT[1] - CY - 0.001]
    rule("cutaway corner is empty", not gone, len(gone), 0)
    words = ("clock", "watch", "hourglass")
    one = [o.name for c in bpy.data.collections if c.name.startswith("set1") for o in c.objects] + [p["obj"].name for p in ctx.props if p["obj"].matrix_world.translation.y < END]
    bad = [n for n in one if any(w in n.lower() for w in words)]
    rule("set 1: no clocks", not bad, len(bad), 0, bad)
    suns = [o.name for o in bpy.data.objects if o.type == "LIGHT" and o.data.type == "SUN"]
    w = sc.world.node_tree.nodes["Background"]
    rule("no daylight: no sun, no sky picture, no windows in set 1", not suns and not w.inputs[0].is_linked and w.inputs[1].default_value <= 0.05 and not any("window" in n for n in one), len(suns), 0)
    low, who = 9.0, []
    for o in [p["obj"] for p in ctx.props] + ctx.solids:
        for v in o.data.vertices:
            q = o.matrix_world @ v.co
            if 0.3 < q.y < END + 2.5 and 0.03 < q.z < 2.2 and abs(q.x) < low:
                low = abs(q.x)
                who = [o.name]
    rule("aisle clear width (m)", low * 2 >= 2 * AISLE, round(low * 2, 2), f">= {2 * AISLE}", who)
    close = []
    for n, p in ctx.marks.items():
        if n.startswith("CHAR_"):
            for o in [q["obj"] for q in ctx.props]:
                s = span(o) if (o.matrix_world.translation - Vector(p)).length < 3 else None
                if s and s[2][0] < 1.7 and s[0][0] < p[0] + 0.32 and s[0][1] > p[0] - 0.32 and s[1][0] < p[1] + 0.25 and s[1][1] > p[1] - 0.25:
                    close.append(f"{n} {o.name}")
    rule("places for people are free", not close, len(close), 0, close)
    pics = [m.name for m in bpy.data.materials if m.name.startswith("art_")]
    rule("number graphics in use", len(pics) >= 30, len(pics), ">= 30")

def main():
    # its own scene: nothing of yours is deleted
    scene = bpy.data.scenes.new(EPISODE["id"])
    bpy.context.window.scene = scene
    ctx = Context(EPISODE)
    scene.render.fps, scene.frame_start, scene.frame_end = ctx.fps, 1, ctx.frames
    build_set(ctx)
    ctx.log("room ready:", len(ctx.props), "objects")
    camera_prepare(ctx, EPISODE["camera"])
    ctx.freeze_marks()
    direct(ctx)
    if EPISODE.get("physics"):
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
        if OPTIONS.get("pack"):
            bpy.ops.file.pack_all()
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
