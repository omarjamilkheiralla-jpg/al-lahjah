"""A real camera on a dolly. The path and the aim are followed by a damped operator, so it eases in and out by itself. No shake, no zoom."""
import math
import bpy
from mathutils import Vector
from .keys import Keys, place
from .mathx import Spring, clamp, mix


def _line(keys, t):
    if t <= keys[0][0]:
        (t0, a), (t1, b) = keys[0], keys[min(1, len(keys) - 1)]
        k = (t - t0) / (t1 - t0) if t1 > t0 else 0      # already moving before the first frame
        return tuple(mix(p, q, k) for p, q in zip(a, b))
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t <= t1:
            return tuple(mix(p, q, (t - t0) / (t1 - t0)) for p, q in zip(a, b))
    return keys[-1][1]


def prepare(ctx, spec):
    """Path and aim for every frame, before the actors need to look at the lens."""
    fps, n = ctx.fps, ctx.frames
    move = Spring(_line(spec["path"], -2.0), spec.get("soft", 0.8), 1.0)
    aim = Spring(_line(spec["aim"], -2.0), spec.get("aim_soft", 1.0), 1.0)
    pos, tgt = [], []
    lead = 2 / (2 * math.pi * spec.get("soft", 0.8))         # a critically damped follower is this late
    lead_a = 2 / (2 * math.pi * spec.get("aim_soft", 1.0))
    for i in range(-2 * fps, n):
        t = i / fps
        p, a = move.step(_line(spec["path"], t + lead), 1 / fps), aim.step(_line(spec["aim"], t + lead_a), 1 / fps)
        if i >= 0:
            pos.append(Vector(p))
            tgt.append(Vector(a))
    ctx.cam_pos, ctx.cam_aim = pos, tgt
    ctx.camera_at = lambda t: pos[int(clamp(round(t * fps), 0, n - 1))]


def build(ctx, spec):
    sc = bpy.context.scene
    fps, n = ctx.fps, ctx.frames
    cam = bpy.data.cameras.new("camera")
    ob = bpy.data.objects.new("camera", cam)
    ctx.collection("camera").objects.link(ob)
    sc.camera = ob
    cam.sensor_fit = "VERTICAL"
    cam.sensor_height = 36
    cam.lens = spec.get("lens", 40)
    cam.clip_start = 0.05
    cam.dof.use_dof = True
    cam.dof.aperture_fstop = spec.get("fstop", 1.6)
    cam.dof.aperture_blades = 7
    ob.rotation_mode = "QUATERNION"
    k, kf = Keys(ob, n, "camera_move"), Keys(cam, n, "camera_focus")
    focus = Spring((0,), 1.6, 1.0)
    last = None
    for i in range(n):
        t = i / fps
        q = (ctx.cam_aim[i] - ctx.cam_pos[i]).to_track_quat("-Z", "Y")
        if last and last.dot(q) < 0:
            q.negate()
        last = q
        k.set("location", i, ctx.cam_pos[i])
        k.set("rotation_quaternion", i, q)
        sub = spec["focus"][0][1]
        for a, s in spec["focus"]:
            if t >= a:
                sub = s
        p = ctx.actors[sub].track[i]["head"] + ctx.actors[sub].track[i]["head_dir"] * ctx.actors[sub].d.R.y * 0.9 if sub in ctx.actors else place(sub, ctx, t)
        depth = (p - ctx.cam_pos[i]).dot(q @ Vector((0, 0, -1)))
        if i == 0:
            focus.x = [depth]
        kf.set("dof.focus_distance", i, focus.step((depth,), 1 / fps))
    k.write(1)
    kf.write(1)
    ctx.camera = ob
