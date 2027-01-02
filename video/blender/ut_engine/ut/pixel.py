"""Pixel people made of glossy blocks. A drawing (rows of letters, one letter per pixel) becomes a rounded 3D relief of bevelled, lacquered tiles.
Every part is its own object on a small tree of empties: root > body > torso, head > brows, eyes, mouth; arms and legs bend with two-bone IK and feet stay where they stand."""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from .keys import Keys
from .mathx import Spring, clamp, mix, smooth, smoother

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
