"""The engine checks its own work on the finished scene. Every rule gives a number and PASS or FAIL; a FAIL stops the final render."""
import json
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view

from .camera import shots as camera_shots
from .keys import place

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


def run(ctx, path):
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
    cuts = camera_shots(ctx, ctx.ep["camera"])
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
            for m, tr, b in still if sub != "aim" else ():
                h = tr.ray_cast(M.translation, d.normalized(), d.length - 0.09)
                if h[0]:
                    blocked.append(f"{m} frame {f}")
                    break
        P = ctx.cam_pos[s["first"]:s["last"] + 1]
        v = [(b - a) * ctx.fps for a, b in zip(P, P[1:])]
        acc = max([acc] + [(b - a).length * ctx.fps * 4.5 / s.get("max_acc", 4.5) for a, b in zip(v, v[1:])])      # a dive may be quicker, if the shot says so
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
    with open(path, "w") as h:
        json.dump(dict(id=ctx.ep["id"], result="PASS" if ok else "FAIL", rules=rules), h, indent=1)
    sc.frame_set(1)
    return ok
