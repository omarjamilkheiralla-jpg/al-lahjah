"""Props: each glTF is loaded once, joined, centred on its base, then instanced and set down on whatever is below."""
import math
import os
import bpy
from mathutils import Matrix, Vector
from . import config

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
    folder = os.path.join(config.MODELS, asset_id)
    path = os.path.join(folder, next(f for f in sorted(os.listdir(folder)) if f.endswith((".gltf", ".glb"))))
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
