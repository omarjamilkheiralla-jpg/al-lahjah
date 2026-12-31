"""Feet first: footprints on the floor, then the feet, then the hips that those feet can carry."""
import math
from mathutils import Matrix, Vector
from .mathx import clamp, mix, smooth, smoother, track

HEEL_LAND, FLATTEN = math.radians(-17), 0.10      # toes up at contact, time until the sole is flat
TOE_OFF, PEEL = math.radians(48), 0.20            # heel up when the foot leaves, time it takes to peel
DOUBLE = 0.10                                     # both feet on the floor


class Print:
    """One footprint. land/lift = seconds."""

    def __init__(self, side, x, y, yaw, land, lift=1e9):
        self.side, self.x, self.y, self.yaw, self.land, self.lift = side, x, y, yaw, land, lift


def plan(d, score, start):
    """Footprints for a list of walks. start = (x, y, facing in degrees)."""
    x, y, yaw = start[0], start[1], math.radians(start[2])
    w = d.hip_x * 0.86
    feet = {}
    prints = []

    def put(side, x, y, yaw, t):
        m = 1 if side == "L" else -1
        p = Print(side, x + math.cos(yaw) * w * m, y + math.sin(yaw) * w * m, yaw, t)
        old = feet.get(side)
        if old:
            other = feet["R" if side == "L" else "L"]
            old.lift = max(old.land + 0.05, min(other.land + DOUBLE, t - 0.25))
        feet[side] = p
        prints.append(p)

    put("L", x, y, yaw + math.radians(6), -1e9)
    put("R", x, y, yaw - math.radians(6), -1e9)
    for a in score:
        if a["do"] != "walk":
            continue
        (tx, ty), t0 = a["to"], a["start"]
        dist = math.hypot(tx - x, ty - y)
        n = max(1, round(dist / (a.get("stride", 0.54) * d.s)))
        beat = a.get("beat", 0.46)
        head = math.atan2(tx - x, -(ty - y))          # facing -Y is yaw 0
        end = math.radians(a["face"]) if "face" in a else head
        side = a.get("first", "R")
        for i in range(1, n + 1):
            k = i / n
            turn = head if i < n else mix(head, end, 0.75)
            put(side, x + (tx - x) * k, y + (ty - y) * k, turn, t0 + beat * i)
            side = "R" if side == "L" else "L"
        put(side, tx, ty, end, t0 + beat * (n + 1.05))      # close up beside the other foot
        x, y, yaw = tx, ty, end
    return prints


def stance(prints, side, t):
    """(print now or last, next print or None)"""
    own = [p for p in prints if p.side == side]
    cur = own[0]
    for p in own:
        if t >= p.land:
            cur = p
    i = own.index(cur)
    return cur, own[i + 1] if i + 1 < len(own) else None


def _pose(d, p, pitch):
    """Ankle position for a foot on print p rolled by pitch about the heel (toes up) or the ball (heel up)."""
    fwd = Vector((math.sin(p.yaw), -math.cos(p.yaw), 0))
    c, s = math.cos(pitch), math.sin(pitch)
    pivot = d.heel_y if pitch < 0 else d.ball_y
    y0, z0 = -pivot, d.ankle                          # ankle seen from the pivot
    y, z = y0 * c - z0 * s, y0 * s + z0 * c
    return Vector((p.x, p.y, 0)) - fwd * (pivot + y) + Vector((0, 0, z))


def foot(d, prints, side, t):
    """Foot at time t: dict(pos=ankle, yaw, pitch, bend=toe angle, planted=bool, print)"""
    p, q = stance(prints, side, t)
    if t < p.lift or q is None:                        # standing on print p: it can only roll
        pitch = 0.0
        if p.land > -1e8:
            pitch = HEEL_LAND * (1 - smooth(0, FLATTEN, t - p.land)) * p_scale(prints, p)
        if q is not None:
            pitch += TOE_OFF * smoother(p.lift - PEEL, p.lift + 0.03, t) * p_scale(prints, q)
        return dict(pos=_pose(d, p, pitch), yaw=p.yaw, pitch=pitch, bend=max(0.0, pitch), planted=True, print=p)
    k = clamp((t - p.lift) / (q.land - p.lift))
    s0, s1 = p_scale(prints, q), p_scale(prints, q)
    a0 = TOE_OFF * smoother(p.lift - PEEL, p.lift + 0.03, p.lift) * s0
    a = _pose(d, p, a0)
    b = _pose(d, q, HEEL_LAND * s1)
    e = smooth(-0.10, 1.04, k)
    e = (e - smooth(-0.10, 1.04, 0)) / (smooth(-0.10, 1.04, 1) - smooth(-0.10, 1.04, 0))
    pitch = track([(0, a0), (0.18, a0 * 1.12), (0.62, 0.10 * s0), (0.88, HEEL_LAND * s1), (1, HEEL_LAND * s1)], k)
    pos = a.lerp(b, e)
    yaw = mix(p.yaw, q.yaw, smooth(0.1, 0.9, k))
    bend = max(0.0, a0) * (1 - smooth(0, 0.45, k))
    # keep heel, ball and toe clear of the floor
    lift = 0.035 * math.sin(math.pi * k) ** 0.8
    low = min(-d.ankle * math.cos(pitch) + y * math.sin(pitch) for y in (d.heel_y, d.ball_y))
    toe = -d.ankle * math.cos(pitch) + d.ball_y * math.sin(pitch) + (d.toe_y - d.ball_y) * math.sin(pitch - bend)
    pos.z = max(pos.z + lift * 0.6, -min(low, toe) + lift * 0.55)
    return dict(pos=pos, yaw=yaw, pitch=pitch, bend=bend, planted=False, print=None)


def p_scale(prints, q):
    """Small steps roll less."""
    own = [p for p in prints if p.side == q.side]
    i = own.index(q)
    if i == 0:
        return 0.0
    a = own[i - 1]
    return clamp(math.hypot(q.x - a.x, q.y - a.y) / 0.75, 0.25, 1.0)


def _gauss(xs, sigma):
    if sigma <= 0:
        return xs
    r = int(sigma * 3) + 1
    ks = [math.exp(-0.5 * (i / sigma) ** 2) for i in range(-r, r + 1)]
    out = []
    for i in range(len(xs)):
        acc, wt = 0.0, 0.0
        for j, k in enumerate(ks):
            q = min(max(i + j - r, 0), len(xs) - 1)
            acc += xs[q] * k
            wt += k
        out.append(acc / wt)
    return out


def body(d, prints, t0, t1, dt, dip=None):
    """Hips for every sample from t0 to t1. dip(t) = extra lowering in metres. Returns list of dicts, and the feet."""
    n = int(round((t1 - t0) / dt)) + 1
    ts = [t0 + i * dt for i in range(n)]
    feet = {s: [foot(d, prints, s, t) for t in ts] for s in "LR"}
    f = 1 / dt
    # ground centre of each foot = below the ankle
    xs = _gauss([(a["pos"].x + b["pos"].x) / 2 for a, b in zip(feet["L"], feet["R"])], 0.085 * f)
    ys = _gauss([(a["pos"].y + b["pos"].y) / 2 for a, b in zip(feet["L"], feet["R"])], 0.085 * f)
    yaw = _gauss([(a["yaw"] + b["yaw"]) / 2 for a, b in zip(feet["L"], feet["R"])], 0.10 * f)
    # weight: -1 on the right foot, +1 on the left
    load = _gauss([(0 if a["planted"] and b["planted"] else 1 if a["planted"] else -1) for a, b in zip(feet["L"], feet["R"])], 0.075 * f)
    stride = _gauss([math.hypot(a["pos"].x - b["pos"].x, a["pos"].y - b["pos"].y) for a, b in zip(feet["L"], feet["R"])], 0.25 * f)
    fore = {}
    for s, o in (("L", "R"), ("R", "L")):
        fore[s] = [(feet[s][i]["pos"].x - xs[i]) * math.sin(yaw[i]) - (feet[s][i]["pos"].y - ys[i]) * math.cos(yaw[i]) for i in range(n)]
    reach = (d.thigh + d.shin) * 0.992
    top = []
    out = []
    for i, t in enumerate(ts):
        side = Vector((math.cos(yaw[i]), math.sin(yaw[i]), 0))
        go = clamp((stride[i] - 0.17) / 0.12)
        c = Vector((xs[i], ys[i], 0)) + side * load[i] * 0.020 * d.s * go
        z = d.hip_z - 0.010 * d.s
        for s, m in (("L", 1), ("R", -1)):
            hip = c + side * m * d.hip_x
            a = feet[s][i]["pos"]
            h = (Vector((a.x, a.y, 0)) - hip).length
            z = min(z, a.z + math.sqrt(max(0.01, reach * reach - h * h)))
        top.append(z)
        out.append(dict(t=t, x=c.x, y=c.y, yaw=yaw[i], load=load[i], go=go, fore={s: fore[s][i] for s in "LR"}, turn=0.0))
    r = int(0.05 * f)
    low = [min(top[max(0, i - r):i + r + 1]) for i in range(n)]
    low = _gauss(low, 0.022 * f)
    for i, o in enumerate(out):
        o["z"] = min(low[i], top[i]) - (dip(ts[i]) if dip else 0.0)
        o["turn"] = clamp((fore["R"][i] - fore["L"][i]) / 0.55, -1, 1)      # + = right side forward
    return out, feet
