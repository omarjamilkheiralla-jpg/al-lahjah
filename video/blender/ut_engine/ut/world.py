"""Rooms, trim, windows and lights. All UVs are in metres so textures keep their real size."""
import math
import os
import bpy
import bmesh
from mathutils import Vector
from . import config, materials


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
    e.image = bpy.data.images.load(os.path.join(config.SKIES, name + "_1k.hdr"), check_existing=True)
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
    me.materials.append(materials.canvas(name, os.path.join(config.SKIES, sky_id + "_1k.hdr")))
    o = bpy.data.objects.new(name, me)
    ctx.collection("room").objects.link(o)
    return o


def dust(ctx, lo, hi, count, seed=3, size=0.0016):
    """Dust in the air: real specks that drift slowly and shine where the sun hits them."""
    import random
    from .keys import Keys
    rng = random.Random(seed)
    m = materials.simple("dust", (0.95, 0.88, 0.75), 0.9)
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
