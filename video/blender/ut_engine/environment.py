"""environment.py: an antique shop in the late afternoon, as one file for Blender 4.3.2. No add-ons.

A real 3D room in metres: furniture, shelves of goods, sun through the windows, drifting dust, a tracking camera with depth of field,
and a five second physics scene (an apple rolls along the counter and knocks a brass vase off the end).

IN BLENDER       Scripting tab > Open > environment.py > Run Script. It builds in its own new scene and leaves your other scenes alone. Space plays it.
COMMAND LINE     blender -b --factory-startup -P environment.py -- --save shop.blend
                 blender -b --factory-startup -P environment.py -- --render final --out frames [--frames 1,75,150] [--gpu]
                 --render takes: layout, draft, review, preview (576x1024), hd (720x1280), final (1080x1920)
                 --report qa_report.json writes the result of the checks. --pack puts all pictures inside the saved .blend.

MODELS, TEXTURES (CC0, Poly Haven) are looked for in this order: --assets DIR or the variable UT_ASSETS, video/public next to this file's
repository, then a folder "ut_assets" in the home folder. What is missing is downloaded there once (about 100 MB).

TO CHANGE IT     EPISODE (just below) holds camera and focus. build_set() near the end holds the rooms and every object in them.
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
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree


# -------------------- settings
EPISODE = {
 "id": "antique_shop_five_seconds",
 "fps": 30,
 "length": 5.0,
 "exposure": 0.0,
 "camera": {
  "lens": 40,
  "fstop": 2.0,
  "soft": 0.9,
  "aim_soft": 1.1,
  "path": [
   [0, [-1.62, -1.5, 1.2]],
   [2.35, [0.66, -1.48, 1.17]],
   [3.0, [0.98, -1.48, 1.02]],
   [5.0, [1.16, -1.3, 0.58]]
  ],
  "aim": [
   [0, [-1.4, 0, 1.14]],
   [2.35, [0.86, 0, 1.12]],
   [3.0, [1.12, -0.1, 0.52]],
   [5.0, [1.2, 0, 0.2]]
  ],
  "focus": [
   [0, "apple"],
   [2.2, "vase"]
  ]
 },
 "physics": {
  "support": [
   "counter_top"
  ],
  "fixed": [
   "counter_body",
   "counter_foot"
  ],
  "bodies": [
   {
    "prop": "apple",
    "mass": 0.32,
    "friction": 0.55,
    "bounce": 0.35,
    "spin_damp": 0.05,
    "start": {
     "velocity": [1.0, 0, 0]
    },
    "shape": "SPHERE"
   },
   {
    "prop": "vase",
    "mass": 0.3,
    "friction": 0.4,
    "bounce": 0.45,
    "spin_damp": 0.25
   }
  ]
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


# -------------------- the set: antique_shop.py
BACK, H = 2.0, 3.0
TOP = 0.92                       # height of the counter
X0, X1 = -2.35, 0.90             # the counter's ends


def build_set(ctx):
    rng = random.Random(11)

    def P(*a, **k):
        return prop(ctx, *a, **k)

    floor = pbr("brown_planks_05", 1.6, (0.95, 0.78, 0.62), 0.9, 0.8)
    wall = pbr("painted_plaster_wall", 2.2, (0.50, 0.74, 0.68), 0.7)
    wood = pbr("dark_wood", 1.2, (1.30, 0.95, 0.72), 0.6, 0.8)
    old = pbr("wood_cabinet_worn_long", 1.1, (0.95, 0.72, 0.55), 0.8, 0.75)
    ceil = pbr("beige_wall_001", 2.5, (0.9, 0.85, 0.78), 0.5)
    gold = simple("gilt", (0.62, 0.38, 0.12), 0.36, 0.9, 0.35)
    brass = simple("brass", (0.72, 0.47, 0.17), 0.24, 1.0, 0.25, 0.015)

    # -- shell of the room
    box(ctx, "floor", (-6.5, -5.2, -0.1), (4.8, BACK + 0.2, 0), floor)
    w1, w2 = (-3.22, -1.84, 1.05, 2.45), (0.25, 1.65, 0.80, 2.45)
    wall_with_window(ctx, "back_l", -6.5, -0.8, BACK, H, w1, wall)
    wall_with_window(ctx, "back_r", -0.8, 4.8, BACK, H, w2, wall)
    for i, w in enumerate((w1, w2)):
        window(ctx, w, BACK, wood)
    trim(ctx, -6.5, w2[0] - 0.09, BACK, H, wood)
    trim(ctx, w2[1] + 0.09, 4.8, BACK, H, wood)
    box(ctx, "under_window", (w2[0] - 0.09, BACK - 0.03, 0), (w2[1] + 0.09, BACK, w2[2] - 0.12), wood, 0.006)
    box(ctx, "side_l", (-6.7, -5.2, 0), (-6.5, BACK, H), wall)
    box(ctx, "side_r", (4.8, -5.2, 0), (5.0, BACK, H), wall)
    box(ctx, "front", (-6.5, -5.4, 0), (4.8, -5.2, H), wall)
    box(ctx, "ceiling", (-6.5, -5.2, H), (4.8, BACK, H + 0.1), ceil)
    for i in range(8):
        x = -5.9 + i * 1.45
        box(ctx, f"beam{i}", (x, -5.2, H - 0.15), (x + 0.12, BACK - 0.1, H), wood, 0.01)

    # -- the counter: panelled front, thick worn top, brass edge
    body = box(ctx, "counter_body", (X0 + 0.05, -0.28, 0.0), (X1 - 0.05, 0.30, TOP - 0.05), old)
    top = box(ctx, "counter_top", (X0, -0.36, TOP - 0.05), (X1, 0.36, TOP), old, 0.008)
    foot = box(ctx, "counter_foot", (X0 + 0.03, -0.31, 0), (X1 - 0.03, 0.32, 0.10), wood, 0.008)
    for i in range(6):
        x = X0 + 0.05 + (X1 - X0 - 0.16) * i / 5
        box(ctx, f"counter_post{i}", (x, -0.305, 0.10), (x + 0.06, -0.28, TOP - 0.05), wood, 0.005)
    box(ctx, "counter_moulding", (X0 + 0.02, -0.335, TOP - 0.085), (X1 - 0.02, -0.28, TOP - 0.05), wood, 0.008)
    box(ctx, "counter_strip", (X0 + 0.02, -0.366, TOP - 0.040), (X1 - 0.02, -0.360, TOP - 0.012), brass, 0.002)
    ctx.named.update(counter_top=top, counter_body=body, counter_foot=foot)

    # -- on the counter, behind the lane where the apple rolls
    on = lambda a, x, y, **k: P(a, x, y, rest=TOP + 0.9, **k)
    on("CashRegister_01", -2.02, 0.03, height=0.46, rot=8)
    on("vintage_oil_lamp", -1.58, 0.17, height=0.46)
    on("brass_goblets", -1.25, 0.13, rot=4)
    on("book_encyclopedia_set_01", -0.76, 0.19, height=0.23)
    on("horse_statue_01", -0.40, 0.14, rot=25)
    on("alarm_clock_01", -0.18, 0.20, rot=-14)
    on("antique_ceramic_vase_01", 0.08, 0.17, height=0.40)
    on("Camera_01", 0.38, 0.10, rot=20)
    on("wooden_candlestick", 0.56, 0.20, height=0.30)
    on("carved_wooden_elephant", 0.74, 0.15, height=0.13, rot=-20)
    ctx.named["apple"] = on("food_apple_01", -1.66, -0.20, name="apple")
    ctx.named["vase"] = on("brass_vase_03", 0.79, -0.20, name="vase")

    # -- back wall, left to right
    y = BACK - 0.035
    P("vintage_cabinet_01", -4.45, y - 0.36)
    P("ClassicConsole_01", -2.45, y - 0.44)
    for a, x, h in (("potted_plant_04", -2.95, 0.34), ("wooden_candlestick", -2.62, 0.30), ("marble_bust_01", -2.28, 0.46), ("ceramic_vase_03", -1.93, 0.38)):
        P(a, x, y - 0.43, rest=1.5, height=h)
    goods = [("ceramic_vase_01", 0.32, 0), ("book_encyclopedia_set_01", 0.23, 0), ("alarm_clock_01", 0.17, 0), ("ceramic_vase_02", 0.30, 0), ("mantel_clock_01", 0.26, 0), ("jug_01", 0.26, 0), ("brass_vase_02", 0.26, 0), ("vintage_binocular", 0.14, 0), ("ceramic_vase_04", 0.30, 0),
             ("carved_wooden_elephant", 0.12, 0), ("Camera_01", 0.18, 0), ("wooden_bowl_01", 0.10, 0), ("brass_vase_04", 0.24, 0), ("horse_statue_01", 0.22, 0), ("Lantern_01", 0.27, 0), ("bronze_whale_statue", 0.16, 0), ("brass_vase_01", 0.30, 0), ("ceramic_vase_03", 0.30, 0), ("wooden_lantern_01", 0.28, 0)]
    a = P("Shelf_01", -1.09, y - 0.16)
    P("vintage_grandfather_clock_01", -0.23, y - 0.25)
    b = P("wooden_bookshelf_worn", 2.62, y - 0.33)
    ctx.log("boards", stock(ctx, a, goods, rng), stock(ctx, b, goods, rng))
    painting(ctx, "art1", -3.42, y, 2.05, 0.34, 0.46, "lilienstein", gold, (0.30, 0.40, 0.42, 0.62))
    P("ornate_mirror_01", 3.75, y, 1.35, mount="wall")

    # -- on the floor: what the last seconds look at
    P("treasure_chest", 1.36, 1.30, rot=-6)
    P("ArmChair_01", 2.45, 0.70, rot=-55)
    P("wooden_crate_01", 0.44, 1.02, rot=12)
    P("jug_01", 0.40, 1.02, rest=0.9, rot=40)
    P("spinning_wheel_01", 3.35, 0.35, rot=30)
    P("vintage_suitcase", 4.1, -0.7, rot=80, height=0.55)

    # -- near the lens: they slide past and give the room its depth
    P("chinese_stool", -1.28, -0.86, rot=10)
    P("wooden_candlestick", -1.28, -0.86, rest=1.0, height=0.42)
    P("small_wooden_table_01", 0.05, -0.80, height=0.62)
    P("potted_plant_02", -0.10, -0.82, rest=1.6, height=0.30)
    P("ceramic_vase_02", 0.24, -0.80, rest=1.6, height=0.26)

    # -- light: low sun through real glassless windows, the street outside, warm lamps inside
    sky(ctx, "wide_street_01", 1.5, 200)
    sun(ctx, (0.30, -1.0, -0.56), 11.0, (1.0, 0.78, 0.52), 0.8)
    for i, w in enumerate((w1, w2)):
        x = (w[0] + w[1]) / 2
        area(ctx, f"sky_glow{i}", (x, BACK + 0.35, 1.8), (x + 0.4, -1.5, 0.7), 60, 1.3, (0.78, 0.89, 1.0), 1.4)
    area(ctx, "shop_front", (-0.6, -4.6, 2.5), (0.0, 0.2, 0.9), 150, 3.4, (1.0, 0.90, 0.78), 1.3)
    area(ctx, "lamp_warm", (-1.3, 0.9, 2.75), (-0.8, 0.0, 0.9), 34, 0.6, (1.0, 0.70, 0.40))
    dust(ctx, (-2.6, -0.9, 0.2), (2.4, 1.7, 2.4), 900)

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
