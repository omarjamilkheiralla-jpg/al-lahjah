"""Bullet. Simulated on stand-in shapes (centre of mass in the right place), then baked to plain keys on the visible props.
An episode lists its moving props; everything else named in 'support' and 'fixed' is solid."""
import bpy
import bmesh
import math
from mathutils import Matrix, Vector
from .keys import Keys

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
