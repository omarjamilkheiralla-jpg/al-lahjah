"""A real camera on a dolly. The path and the aim are followed by a damped operator, so it eases in and out by itself. No shake, no zoom.
One move: {"path", "aim", "focus", "lens", ...}. Several shots: {"shots": [{"name", "from", "to", "path", ...}, ...]}; the picture cuts between them."""
import math
import bpy
from mathutils import Vector
from .keys import Keys, place
from .mathx import Spring, clamp, mix, track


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


def prepare(ctx, spec):
    """Path and aim for every frame, before the actors need to look at the lens."""
    fps, n = ctx.fps, ctx.frames
    pos, tgt = [], []
    for s in shots(ctx, spec):
        if s.get("ease"):                                # "prev" as first key = where the camera is at that moment
            keys = {k: [(a, tuple(seq[-1]) if b == "prev" else tuple(b)) for a, b in s[k]] for k, seq in (("path", pos), ("aim", tgt))}
            for i in range(s["first"], s["last"] + 1):
                p, a = track(keys["path"], i / fps), track(keys["aim"], i / fps)
                pos.append(Vector(p))
                tgt.append(Vector(a))
            continue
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


def build(ctx, spec):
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
        if s["first"] and not s.get("ease"):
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
