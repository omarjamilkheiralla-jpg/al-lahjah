"""Turns an actor's score into keys: legs from the gait, then spine, head, eyes, arms, fingers, face."""
import math
import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector
from . import gait, lipsync, rig
from .keys import Keys, place
from .mathx import Spring, clamp, mix, noise1, pulse, smooth, smoother, track

PRE = 0.6          # seconds of run-in before the first frame, so springs and steps are already moving

# Hand poses in the body frame, metres at scale 1. out = to the actor's own side, fwd, up = from the shoulder.
# dir = where the fingers point (out, fwd, up), palm = where the palm faces, curl = index, middle, ring, little, thumb (0..1)
POSES = {
    "hang": dict(p=(0.075, 0.02, -0.405), dir=(0.05, 0.22, -1), palm=(-1, 0.0, 0), curl=(0.20, 0.25, 0.30, 0.34, 0.15)),
    "wag": dict(p=(0.10, 0.275, -0.035), dir=(0.10, 0.12, 1), palm=(-0.35, 1, 0), curl=(0.02, 0.98, 1.0, 1.0, 0.85)),
    "hip": dict(p=(0.13, 0.03, -0.265), dir=(-0.75, 0.35, -0.55), palm=(-0.7, -0.2, 0.2), curl=(0.3, 0.35, 0.4, 0.45, 0.2)),
    "shock": dict(p=(0.15, 0.24, 0.00), dir=(0.30, 0.10, 1), palm=(0.05, 1, 0), curl=(0.03, 0.02, 0.04, 0.10, 0.0)),
    "sorry": dict(p=(0.155, 0.215, -0.165), dir=(0.75, 0.45, 0.55), palm=(0.1, 0.45, 1), curl=(0.08, 0.12, 0.16, 0.22, 0.05)),
    "neck": dict(p=(0.10, 0.02, 0.10), dir=(-0.7, -0.5, 0.5), palm=(-0.6, -0.6, -0.1), curl=(0.35, 0.4, 0.45, 0.5, 0.3)),
}


def frame_from(direction, palm):
    a = Vector(direction).normalized()
    b = Vector(palm)
    b = (b - a * b.dot(a)).normalized()
    return Matrix((a, b, a.cross(b))).transposed()


def turn(yaw=0.0, lean=0.0, roll=0.0):
    """Body rotation. lean + = forward, roll + = towards the actor's left."""
    return Matrix.Rotation(yaw, 3, "Z") @ Matrix.Rotation(lean, 3, "X") @ Matrix.Rotation(roll, 3, "Y")


def perform(ctx, actor, cast):
    """Key the whole actor. Physics props that move later can be followed because ctx.marks may hold functions of time."""
    d, ob, score = actor.d, actor.rig, cast["score"]
    s = d.s
    fps, n = ctx.fps, ctx.frames
    sub = 2                                           # solve at 60 per second, key every second sample
    dt = 1 / (fps * sub)
    walks = [a for a in score if a["do"] == "walk"]
    prints = gait.plan(d, walks, cast["start"])
    dips = [a for a in score if a["do"] == "dip"]
    dip = lambda t: sum(a["by"] * pulse(t, a["t"], a.get("width", 0.12)) for a in dips)
    hips, feet = gait.body(d, prints, -PRE, ctx.frames / fps, dt, dip)
    actor.prints, actor.track = prints, []

    says = [a for a in score if a["do"] == "say"]
    talk = [(a, lipsync.sounds(a), lipsync.loudness(ctx.path(a["file"]))) for a in says]
    looks = sorted((a for a in score if a["do"] == "look"), key=lambda a: a["t"])
    moods = sorted((a for a in score if a["do"] == "mood"), key=lambda a: a["t"])
    leans = sorted((a for a in score if a["do"] == "lean"), key=lambda a: a["t"])
    hands = {h: sorted((a for a in score if a["do"] == "hand" and a["hand"] == h), key=lambda a: a["t"]) for h in "LR"}
    blinks = [a["t"] for a in score if a["do"] == "blink"]
    nods = [a for a in score if a["do"] == "nod"]

    keys = Keys(ob, n, actor.name + "_body")
    face = {o: Keys(o.data.shape_keys, n, o.name) for o in actor.face.objects if o.data.shape_keys}
    rest = {b.name: b.matrix_local.copy() for b in ob.data.bones}
    R3 = {k: m.to_3x3() for k, m in rest.items()}
    rel = {b.name: b.parent.matrix_local.inverted() @ b.matrix_local for b in ob.data.bones if b.parent}

    def at(vec, name, D):
        """World matrix of a bone standing at vec, turned by D from its rest pose."""
        return Matrix.Translation(vec) @ (D @ R3[name]).to_4x4()

    def store(i, name, world, parent=None):
        b = rest[name].inverted() @ world if parent is None else rel[name].inverted() @ parent.inverted() @ world
        q = b.to_quaternion()
        last = store.q.get(name)
        if last and last.dot(q) < 0:
            q.negate()
        store.q[name] = q
        p = f'pose.bones["{name}"].'
        keys.set(p + "location", i, b.to_translation())
        keys.set(p + "rotation_quaternion", i, q)
    store.q = {}

    head_s = Spring((0, 0), 2.6, 0.82)
    eye_s = Spring((0, 0), 11.0, 0.9)
    chest_s = Spring((0,), 1.7, 0.85)
    lean_s = Spring((0, 0, 0), 2.6, 0.62)
    hand_s = {h: None for h in "LR"}
    hair_s = None
    face_s = {}
    started = False
    prev_head = None

    for j, h in enumerate(hips):
        t = h["t"]
        yaw = h["yaw"]
        go = h["go"]
        fwd = Vector((math.sin(yaw), -math.cos(yaw), 0))
        left = Vector((math.cos(yaw), math.sin(yaw), 0))
        # -- where he looks
        tgt = None
        for a in looks:
            if t >= a["t"] or tgt is None:
                tgt = a
        goal = place(tgt["at"], ctx, t) if tgt else Vector((h["x"], h["y"], d.head_c.z)) + fwd * 3
        eye0 = Vector((h["x"], h["y"], h["z"] - d.hip_z + d.head_c.z))
        v = goal - eye0
        want_yaw = (math.atan2(v.x, -v.y) - yaw + math.pi) % (2 * math.pi) - math.pi
        want_pitch = -math.atan2(v.z, math.hypot(v.x, v.y))
        share = tgt.get("head", 0.8) if tgt else 0.8
        hy = clamp(want_yaw * share, -1.25, 1.25)
        hp = clamp(want_pitch * share, -0.5, 0.75)
        # -- lean, settles with a little overshoot
        L = (0.0, 0.0, 0.0)
        for a in leans:
            if t >= a["t"]:
                L = (math.radians(a.get("fwd", 0)), math.radians(a.get("side", 0)), a.get("shoulders", 0.0))
        if not started:
            for _ in range(200):
                head_s.step((hy, hp), 0.02)
                chest_s.step((want_yaw * 0.3,), 0.02)
                lean_s.step(L, 0.02)
        lf, ls, shr = lean_s.step(L, dt)
        cy, = chest_s.step((clamp(want_yaw, -1.4, 1.4) * 0.26,), dt)
        ay, ap = head_s.step((hy, hp), dt)
        nod = sum(math.radians(a.get("deg", 7)) * pulse(t, a["t"], a.get("width", 0.09)) for a in nods)
        breathe = math.sin(t * 2 * math.pi * 0.42) * (1 - 0.6 * go)
        # -- spine, from the hips up. + turn = right hip forward, which turns the pelvis towards the left
        tw = h["turn"] * go
        shift = fwd * (lf * 0.16 * s) + left * (-ls * 0.10 * s)
        pel = Vector((h["x"], h["y"], h["z"])) + shift - Vector((0, 0, abs(lf) * 0.02))
        D_p = turn(yaw + 0.16 * tw, 0.035 * go + lf * 0.35, -0.055 * h["load"] * go + ls * 0.3)
        D_s = turn(yaw + 0.02 * tw + cy * 0.45, 0.045 * go + lf * 0.75, 0.02 * h["load"] * go + ls * 0.7)
        D_c = turn(yaw - 0.17 * tw + cy, 0.050 * go + lf + breathe * 0.012, 0.035 * h["load"] * go + ls)
        W = {"pelvis": at(pel, "pelvis", D_p)}

        def child(name, parent, D):
            loc = (W[parent] @ rel[name]).to_translation()
            W[name] = at(loc, name, D)
            return W[name]

        child("spine", "pelvis", D_s)
        child("chest", "spine", D_c)
        D_h = turn(yaw + ay, ap + nod + 0.02 * noise1(t * 2.2, 1), 0.03 * noise1(t * 1.6, 4) + 0.05 * ay * clamp(ap, 0, 1))
        hq = D_h.to_quaternion()
        D_n = D_c.to_quaternion().slerp(hq, 0.45).to_matrix()
        child("neck", "chest", D_n)
        child("head", "neck", D_h)
        for sd, m in (("L", 1), ("R", -1)):
            up = shr + 0.010 * breathe
            child("clavicle." + sd, "chest", D_c @ Matrix.Rotation(-m * up, 3, "Y"))
        # -- hair follows the head late
        tip = (W["hair.1"] if "hair.1" in W else W["head"] @ rel["hair.1"]).to_translation()
        if hair_s is None:
            hair_s = Spring(tip, 3.4, 0.22)
        lag = Vector(hair_s.step(tip, dt)) - tip
        lag = D_h.inverted() @ lag
        bend = Matrix.Rotation(clamp(-lag.y * 7, -0.6, 0.6), 3, "X") @ Matrix.Rotation(clamp(lag.x * 7, -0.6, 0.6), 3, "Y")
        child("hair.1", "head", D_h @ bend)
        child("hair.2", "hair.1", D_h @ bend @ bend)

        # -- arms
        chest_yaw = yaw - 0.17 * tw + cy
        cf = Vector((math.sin(chest_yaw), -math.cos(chest_yaw), 0))
        cl = Vector((math.cos(chest_yaw), math.sin(chest_yaw), 0))
        hand_out = {}
        for sd, m in (("L", 1), ("R", -1)):
            sh = (W["clavicle." + sd] @ Matrix.Translation((0, ob.data.bones["clavicle." + sd].length, 0))).to_translation()

            def body_pose(name, extra=None):
                P = POSES[name]
                o, f, u = P["p"]
                pos = sh + (cl * m * o + cf * f + Vector((0, 0, u))) * s
                to = lambda q: cl * m * q[0] + cf * q[1] + Vector((0, 0, q[2]))
                return pos, to(P["dir"]), to(P["palm"]), P["curl"]

            pos, di, pa, cu = body_pose("hang")
            swing = h["fore"]["R" if sd == "L" else "L"] * go * 0.92      # with the opposite foot
            pos = pos + cf * swing * s + Vector((0, 0, 0.50 * swing * swing + max(0, swing) * 0.16))
            di = di + cf * swing * 2.0
            pose = [pos, di, pa, list(cu)]
            for a in hands[sd]:
                k = smoother(a["t"], a["t"] + a.get("in", 0.35), t)
                if k <= 0:
                    continue
                if a["pose"] == "touch":
                    q = ctx.touch_path(a, t)
                    fdir = Vector(a["dir"]).normalized()
                    pdir = Vector(a["palm"])
                    F = frame_from(fdir, pdir)
                    p2 = Vector(q) - F.col[0] * (d.hand + 0.055 * s) - F.col[2] * (0.026 * s * m)    # wrist from the tip of the pointing finger
                    new = (p2, fdir, pdir, (0.06, 0.92, 0.97, 1.0, 0.75))
                elif a["pose"] == "hang":
                    new = (pos, di, pa, cu)
                else:
                    new = body_pose(a["pose"])
                    w = a.get("wag")
                    if w:
                        env = smooth(a["t"] + 0.1, a["t"] + 0.35, t) * (1 - smooth(a["wag_end"] - 0.15, a["wag_end"] + 0.1, t))
                        ph = math.sin(2 * math.pi * w * (t - a["t"]))
                        new = (new[0] + cl * m * 0.022 * ph * env, new[1] + cl * m * 0.38 * ph * env, new[2], new[3])
                arc = Vector((0, 0, a.get("arc", 0.05) * math.sin(math.pi * k))) + cl * m * a.get("out", 0.05) * math.sin(math.pi * k)
                A, B = frame_from(pose[1], pose[2]).to_quaternion(), frame_from(new[1], new[2]).to_quaternion()
                M = A.slerp(B, k).to_matrix()
                pose = [Vector(pose[0]).lerp(new[0], k) + arc, M.col[0].copy(), M.col[1].copy(), [mix(p, q, k) for p, q in zip(pose[3], new[3])]]
            # never further than the arm can reach
            v = pose[0] - sh
            far = (d.upper + d.fore) * 0.985
            if v.length > far:
                pose[0] = sh + v * (far / v.length)
            touching = any(a["pose"] == "touch" and a["t"] + a.get("in", .35) <= t < a["until"] for a in hands[sd])
            sp = hand_s[sd]
            if sp is None:
                sp = hand_s[sd] = Spring(pose[0], 9.0, 0.95)
            soft = Vector(sp.step(pose[0], dt))
            if touching:
                sp.x = list(pose[0])
                soft = pose[0]
            pose[0] = soft
            b0 = (rest["hand." + sd].to_3x3().col[1]).normalized()
            D_hand = frame_from(pose[1], pose[2]) @ frame_from(b0, actor.palm[sd]).inverted()
            elbow = (sh + pose[0]) / 2 - cf * 0.45 + cl * m * 0.22 + Vector((0, 0, -0.38))
            hand_out[sd] = (pose, D_hand, elbow, sh)

        # -- eyes: fast, before the head; small darts while he thinks
        dart = 0.05 * (math.sin(math.floor(t * 1.7) * 12.9) if go < 0.5 else 0)
        eyaw, epit = want_yaw - ay + dart, want_pitch - ap
        if not started:
            eye_s.x = [eyaw, epit]
        ex, ey = eye_s.step((clamp(eyaw / 0.55, -1, 1), clamp(-epit / 0.5, -1, 1)), dt)
        # -- face
        f = {}
        for a, b in zip(moods, moods[1:] + [None]):
            k = smooth(a["t"], a["t"] + a.get("in", 0.18), t)
            for q in set(f) | set(a["face"]):
                f[q] = mix(f.get(q, 0.0), a["face"].get(q, 0.0), k)
        mouth = {}
        for line, snd, level in talk:
            mouth = {**mouth, **lipsync.weights(line, snd, level, t)}
        m_on = clamp(sum(mouth.values()))
        for q in ("smile", "frown", "shock", "grimace", "smirk"):
            f[q] = f.get(q, 0.0) * (1 - 0.72 * m_on)
        for q in lipsync.SHAPES:
            f[q] = mouth.get(q, 0.0)
        f["brow_up"] = f.get("brow_up", 0.0) + 0.35 * m_on * (0.5 + 0.5 * noise1(t * 6, 2))
        f["look_x"], f["look_y"] = ex, ey
        bl = max([math.exp(-((t - b) / (0.055 if t < b else 0.075)) ** 4) for b in blinks] + [0.0])
        for sd in "LR":
            f["blink." + sd] = max(f.get("blink." + sd, 0.0), bl * (1 - 0.0 * f.get("lid_half", 0)))
        if bl > 0:
            for q in ("lid_half", "lid_angry", "lid_sad", "eye_wide"):
                f[q] = f.get(q, 0.0) * (1 - bl)
        started = True

        if t < -1e-6 or (j - round(PRE / dt)) % sub:
            continue
        i = (j - round(PRE / dt)) // sub
        if i >= n:
            break
        # -- write this frame
        store(i, "pelvis", W["pelvis"])
        for a, b in (("spine", "pelvis"), ("chest", "spine"), ("neck", "chest"), ("head", "neck"), ("hair.1", "head"), ("hair.2", "hair.1"), ("clavicle.L", "chest"), ("clavicle.R", "chest")):
            store(i, a, W[a], W[b])
        rec = dict(t=t, pelvis=pel.copy(), head=W["head"] @ rest["head"].inverted() @ d.head_c, yaw=yaw, feet={}, hands={}, eye_yaw=ay, head_dir=D_h @ Vector((0, -1, 0)))
        for sd, m in (("L", 1), ("R", -1)):
            q = feet[sd][j]
            delta = Matrix.Translation(q["pos"]) @ Matrix.Rotation(q["yaw"], 4, "Z") @ Matrix.Rotation(q["pitch"], 4, "X") @ Matrix.Translation(-rest["ctl_foot." + sd].to_translation())
            store(i, "ctl_foot." + sd, delta @ rest["ctl_foot." + sd])
            fw = delta @ rest["foot." + sd]
            ball = rest["toe." + sd].to_translation()
            tw_ = delta @ Matrix.Translation(ball) @ Matrix.Rotation(-q["bend"], 4, "X") @ Matrix.Translation(-ball) @ rest["toe." + sd]
            store(i, "toe." + sd, tw_, fw)
            hip = (W["pelvis"] @ rel["thigh." + sd]).to_translation()
            ky = mix(yaw, q["yaw"], 0.6)
            store(i, "ctl_knee." + sd, Matrix.Translation((hip + q["pos"]) / 2 + Vector((math.sin(ky), -math.cos(ky), 0)) * 0.8) @ R3["ctl_knee." + sd].to_4x4())
            pose, D_hand, elbow, sh = hand_out[sd]
            HW = at(pose[0], "ctl_hand." + sd, D_hand)
            store(i, "ctl_hand." + sd, HW)
            store(i, "ctl_elbow." + sd, Matrix.Translation(elbow) @ R3["ctl_elbow." + sd].to_4x4())
            hw = at(pose[0], "hand." + sd, D_hand)
            ax_ = (rest["hand." + sd].to_3x3().col[1]).cross(actor.palm[sd]).normalized()     # finger hinge at rest
            for g in range(4):
                c = pose[3][g]
                spread = (1.5 - g) * 0.05 * (1 - c)
                sp_ = Matrix.Rotation(spread, 3, actor.palm[sd]) if m > 0 else Matrix.Rotation(-spread, 3, actor.palm[sd])
                D1 = D_hand @ sp_ @ Matrix.Rotation(c * 1.45, 3, ax_)
                D2 = D_hand @ sp_ @ Matrix.Rotation(c * 1.45 + c * 1.55, 3, ax_)
                n1, n2 = f"finger{g}.1.{sd}", f"finger{g}.2.{sd}"
                w1 = at((hw @ rel[n1]).to_translation(), n1, D1)
                w2 = at((w1 @ rel[n2]).to_translation(), n2, D2)
                store(i, n1, w1, hw)
                store(i, n2, w2, w1)
            c = pose[3][4]
            n1, n2 = f"thumb.1.{sd}", f"thumb.2.{sd}"
            D1 = D_hand @ Matrix.Rotation(c * 0.75, 3, ax_)
            w1 = at((hw @ rel[n1]).to_translation(), n1, D1)
            D2 = D1 @ Matrix.Rotation(c * 0.7, 3, ax_)
            store(i, n1, w1, hw)
            store(i, n2, at((w1 @ rel[n2]).to_translation(), n2, D2), w1)
            rec["feet"][sd] = dict(pos=q["pos"].copy(), planted=q["planted"], print=q["print"], pitch=q["pitch"])
            rec["hands"][sd] = pose[0].copy()
            rec.setdefault("reach", {})[sd] = (pose[0] - sh).length / (d.upper + d.fore)
        for o, k in face.items():
            for b in o.data.shape_keys.key_blocks[1:]:
                k.set(f'key_blocks["{b.name}"].value', i, (clamp(f.get(b.name, 0.0), -1.0, 1.5),))
        rec["face"] = dict(f)
        actor.track.append(rec)
    keys.write(1)
    for k in face.values():
        k.write(1)
    # footsteps for the sound
    for p in prints:
        if 0 <= p.land < ctx.frames / fps:
            ctx.events.append(dict(t=round(p.land + 0.01, 3), kind="footstep", side=p.side, actor=actor.name, strength=round(gait.p_scale(prints, p), 2), at=[round(p.x, 3), round(p.y, 3), 0]))
    for a in says:
        for w in a["words"]:
            ctx.events.append(dict(t=round(a["at"] + w["from"] - a.get("cut", 0), 3), end=round(a["at"] + w["to"] - a.get("cut", 0), 3), kind="word", text=w["text"], actor=actor.name))
        ctx.events.append(dict(t=a["at"], kind="voice", file=a["file"], cut=a.get("cut", 0), end=a.get("end"), actor=actor.name))
    return actor
