"""One actor from a look dictionary: body, clothes, hair, face, skeleton, skin weights, outline."""
import math
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from . import charmesh as cm, config, materials, rig
from .face import Face
from .mathx import smooth, mix


class Actor:
    def __init__(self, ctx, name, look):
        self.ctx, self.name = ctx, name
        look = {**look, "name": name}
        self.look = look
        self.d = d = cm.Dims(look.get("scale", 1.0), look.get("head", 1.0), look.get("width", 1.0))
        self.rig = rig.build(ctx, name, d)
        self.meshes = []            # body surfaces, used by QA
        c = lambda k, default: config.srgb(look.get(k, default))
        self.skin = materials.toon(name + "_skin", c("skin", "#f6e8d0"), rim=0.38, fill=0.20)
        shirt = materials.toon(name + "_shirt", c("shirt", "#f1e6cf"), look.get("pattern", "stripes"), c("shirt2", "#b5402f"), look.get("pattern_scale", 27), cloth=0.10)
        pants = materials.toon(name + "_pants", c("pants", "#39455e"), cloth=0.14)
        shoe = materials.toon(name + "_shoe", c("shoes", "#5b3420"), gloss=0.10)
        sole = materials.toon(name + "_sole", (0.05, 0.035, 0.028))
        hair = materials.toon(name + "_hair", c("hair", "#3a2214"), "strokes", tuple(min(1, x * 2.4 + 0.02) for x in c("hair", "#3a2214")), look.get("hair_strokes", 9), gloss=0.05)
        trim = materials.toon(name + "_trim", c("trim", "#7a2f22"), cloth=0.08)
        white = materials.toon(name + "_collar", (0.88, 0.85, 0.77), cloth=0.05)

        self._head(hair)
        self._neck()
        body = self._shirt(shirt)
        self._pants(pants)
        self._hands()
        self._shoes(shoe, sole)
        if look.get("braces", True):
            self._braces(body, trim)
        self._collar(white, trim, look.get("bow", True))
        self.face = Face(ctx, d, look, self.skin)
        for o in self.face.objects:
            self._bind(o, lambda p: [("head", 1.0)])

    # -- skinning
    def _seg(self, bone):
        b = self.rig.data.bones[bone]
        return b.head_local.copy(), b.tail_local.copy()

    def _near(self, bones, power=5.0, floor=0.012):
        """Smooth weights from the distance to each bone."""
        segs = [(b, *self._seg(b)) for b in bones]

        def fn(p):
            out = []
            for b, a, e in segs:
                ab = e - a
                t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
                out.append((b, (floor + (p - (a + ab * t)).length) ** -power))
            top = sorted(out, key=lambda q: -q[1])[:4]
            s = sum(w for _, w in top)
            return [(b, w / s) for b, w in top if w / s > 0.004]
        return fn

    def _bind(self, ob, weight, outline=None, body=False):
        groups = {}
        for v in ob.data.vertices:
            for b, w in weight(v.co):
                if b not in groups:
                    groups[b] = ob.vertex_groups.new(name=b)
                groups[b].add([v.index], w, "REPLACE")
        ob.parent = self.rig
        m = ob.modifiers.new("skeleton", "ARMATURE")
        m.object = self.rig
        m.use_deform_preserve_volume = True
        if outline:
            ob.data.materials.append(materials.ink())
            s = ob.modifiers.new("ink", "SOLIDIFY")
            s.thickness = outline * self.d.s
            s.offset = 1
            s.use_flip_normals = True
            s.use_rim = False
            s.material_offset = len(ob.data.materials) - 1
            s.use_quality_normals = True
        if body:
            self.meshes.append(ob)
        return ob

    def _pattern(self, ob, fn):
        at = ob.data.attributes.new("pat", "FLOAT_VECTOR", "POINT")
        for v in ob.data.vertices:
            at.data[v.index].vector = fn(v.co)

    # -- parts
    def _head(self, hair):
        d, x = self.d, self.ctx
        V, F = cm.head_mesh(d)
        o = cm.new_object(x, self.name + "_head", V, F, self.skin)
        self._bind(o, lambda p: [("head", 1.0)], 0.0085, True)
        V, F = cm.hair_cap(d, self.look)
        h = cm.new_object(x, self.name + "_hair", V, F, hair)
        self._pattern(h, lambda p: Vector((math.atan2(p.x, -p.y + 0.05) * 0.35 + 0.25 * p.z, 0.10 * p.z, 0)))
        self._bind(h, lambda p: [("head", 1.0)], 0.0075, True)
        # a lock that will not lie down (two bones, moves by itself)
        a, m = self._seg("hair.1")
        _, e = self._seg("hair.2")
        base = a - (m - a) * 0.5
        V, F = cm.tube([base, a, m, e, e + (e - m) * 0.55], [0.030 * d.s, 0.026 * d.s, 0.019 * d.s, 0.010 * d.s, 0.001], 14, 0.6)
        t = cm.new_object(x, self.name + "_tuft", V, F, hair)
        self._pattern(t, lambda p: Vector((p.x * 0.5, p.z * 0.3, 0)))
        self._bind(t, self._near(["hair.1", "hair.2"], 3), 0.006)

    def _neck(self):
        d = self.d
        z0, z1 = d.neck_z - 0.045 * d.s, d.head_c.z - d.R.z * 0.62
        rings = [cm.oval((0, 0.004 * d.s * (1 - i / 6), mix(z0, z1, i / 6)), r * d.s, r * d.s * 0.95, 24) for i, r in enumerate((0.062, 0.055, 0.050, 0.049, 0.051, 0.058, 0.070))]
        V, F = cm.loft(rings)
        o = cm.new_object(self.ctx, self.name + "_neck", V, F, self.skin)
        self._bind(o, lambda p: [("neck", 1 - smooth(d.head_z - 0.03, d.head_z + 0.03, p.z)), ("head", smooth(d.head_z - 0.03, d.head_z + 0.03, p.z))], 0.0065)

    def _shirt(self, mat):
        d = self.d
        s, w = d.s, d.width
        prof = [(d.hip_z + 0.005 * s, 0.118, 0.094), (d.hip_z + 0.05 * s, 0.128, 0.102), (d.spine_z, 0.128, 0.104), (0.89 * s, 0.130, 0.104), (d.chest_z, 0.138, 0.106), (1.00 * s, 0.145, 0.104), (1.035 * s, 0.140, 0.094), (1.062 * s, 0.112, 0.078), (1.080 * s, 0.078, 0.064), (1.092 * s, 0.058, 0.055)]
        parts = [cm.loft([cm.oval((0, 0, z), a * s * w, b * s, 36, 2.3) for z, a, b in prof])]
        for sd in "LR":
            a, e = self._seg("upper." + sd)
            _, wr = self._seg("fore." + sd)
            inn = a + Vector((-0.034 * s * (1 if sd == "L" else -1), 0, -0.014 * s))
            u = (wr - e).normalized()
            parts.append(cm.tube([inn, a, a.lerp(e, 0.5), e.lerp(a, 0.12), e, e.lerp(wr, 0.12), e.lerp(wr, 0.55), wr - u * 0.030 * s, wr - u * 0.024 * s, wr - u * 0.004 * s],
                                 [x * s for x in (0.046, 0.053, 0.049, 0.046, 0.0455, 0.045, 0.042, 0.038, 0.043, 0.042)], 22))
        o = cm.merge(self.ctx, self.name + "_shirt", parts, mat, 0.0085 * s, 3)
        arms = [("L", *self._seg("upper.L")), ("R", *self._seg("upper.R"))]

        def pat(p):
            for sd, a, e in arms:
                m = 1 if sd == "L" else -1
                k = smooth(0.155 * s * w, 0.185 * s * w, p.x * m)
                if k > 0:
                    ax = (e - a).normalized()
                    side = ax.cross(Vector((0, 1, 0))).normalized()
                    q = p - a
                    return Vector((math.atan2(q.dot(side), -q.y) * 0.047 * s, q.dot(ax), 0))
            return Vector((math.atan2(p.x, -p.y) * 0.120 * s, p.z, 0))      # round the body, so stripes stay even

        self._pattern(o, pat)
        body, arm = self._near(["pelvis", "spine", "chest"], 4, 0.03), {sd: self._near([f"upper.{sd}", f"fore.{sd}"], 6) for sd in "LR"}

        def weight(p):
            sd = "L" if p.x > 0 else "R"
            a, e = self._seg("upper." + sd)
            along = (p - a).dot((e - a).normalized())
            k = smooth(-0.028 * s, 0.040 * s, along) * smooth(0.10 * s * w, 0.135 * s * w, abs(p.x))
            out = [(b, q * (1 - k)) for b, q in body(p)] + [(b, q * k) for b, q in arm[sd](p)]
            return [(b, q) for b, q in out if q > 0.003]

        return self._bind(o, weight, 0.0075, True)

    def _pants(self, mat):
        d, s, w = self.d, self.d.s, self.d.width
        z = d.hip_z
        parts = [cm.loft([cm.oval((0, 0.002 * s, q), a * s * w, b * s, 32, 2.2) for q, a, b in ((z - 0.055 * s, 0.085, 0.080), (z - 0.03 * s, 0.122, 0.096), (z + 0.01 * s, 0.128, 0.101), (z + 0.045 * s, 0.131, 0.105), (z + 0.052 * s, 0.128, 0.102))])]
        for sd in "LR":
            h, k = self._seg("thigh." + sd)
            _, a = self._seg("shin." + sd)
            m = 1 if sd == "L" else -1
            h2 = h + Vector((-0.012 * m * s, 0, -0.01 * s))
            parts.append(cm.tube([h2, h.lerp(k, 0.35), h.lerp(k, 0.85), k, k.lerp(a, 0.15), k.lerp(a, 0.6), a + Vector((0, 0, 0.030 * s)), a + Vector((0, 0, 0.022 * s)), a + Vector((0, 0, -0.012 * s))],
                                 [x * s for x in (0.074, 0.068, 0.058, 0.0565, 0.056, 0.053, 0.053, 0.0575, 0.0575)], 24))
        o = cm.merge(self.ctx, self.name + "_pants", parts, mat, 0.0085 * s, 3)
        leg = {sd: self._near([f"thigh.{sd}", f"shin.{sd}"], 6) for sd in "LR"}

        def weight(p):
            sd = "L" if p.x > 0 else "R"
            k = smooth(z + 0.02 * s, z - 0.075 * s, p.z)
            c = smooth(0.0, 0.022 * s, abs(p.x)) * 0.5 + 0.5
            other = "R" if sd == "L" else "L"
            out = [("pelvis", 1 - k)] + [(b, q * k * c) for b, q in leg[sd](p)] + ([(f"thigh.{other}", k * (1 - c))] if c < 1 else [])
            return [(b, q) for b, q in out if q > 0.003]

        self._bind(o, weight, 0.0075, True)

    def _hands(self):
        d, s = self.d, self.d.s
        self.palm = {}
        for sd in "LR":
            m = 1 if sd == "L" else -1
            wr, hd = self._seg("hand." + sd)
            b = (hd - wr).normalized()
            side = Vector((0, -1, 0))
            n = b.cross(side).normalized() * m          # out of the back of the hand
            self.palm[sd] = -n                           # rest palm normal
            fr = (side, n)
            rings = [cm.oval(wr + b * t * s + side * o * s, a * s, c * s, 22, 2.3, fr) for t, a, c, o in ((-0.018, 0.026, 0.024, 0), (0.0, 0.029, 0.024, 0), (0.025, 0.037, 0.024, 0.002), (0.05, 0.041, 0.022, 0.001), (0.072, 0.039, 0.019, 0), (0.084, 0.032, 0.014, 0))]
            parts = [cm.loft(rings)]
            names = ["hand." + sd]
            for i in range(4):
                a, e = self._seg(f"finger{i}.1.{sd}")
                _, e2 = self._seg(f"finger{i}.2.{sd}")
                r = (0.0118, 0.0122, 0.0116, 0.0102)[i] * s
                parts.append(cm.tube([a - b * 0.018 * s, a, e, e2 - (e2 - e) * 0.25, e2, e2 + b * r * 0.55], [r, r, r * 0.98, r * 0.92, r * 0.72, r * 0.25], 14))
                names += [f"finger{i}.1.{sd}", f"finger{i}.2.{sd}"]
            a, e = self._seg("thumb.1." + sd)
            _, e2 = self._seg("thumb.2." + sd)
            r = 0.0132 * s
            parts.append(cm.tube([a - (e - a) * 0.6, a, e, e2 - (e2 - e) * 0.25, e2, e2 + (e2 - e).normalized() * r * 0.5], [r * 0.9, r * 1.1, r, r * 0.92, r * 0.72, r * 0.25], 14))
            names += ["thumb.1." + sd, "thumb.2." + sd]
            o = cm.merge(self.ctx, f"{self.name}_hand.{sd}", parts, self.skin, 0.0036 * s, 2)
            self._bind(o, self._near(names, 7, 0.004), 0.0048, True)

    def _shoes(self, mat, sole):
        d, s = self.d, self.d.s
        for sd in "LR":
            x0 = d.hip_x * (1 if sd == "L" else -1)
            ys = (0.070, 0.064, 0.045, 0.012, -0.025, -0.065, -0.108, -0.150, -0.176, -0.186)
            top = (0.030, 0.066, 0.096, 0.108, 0.098, 0.074, 0.062, 0.055, 0.040, 0.024)
            wid = (0.018, 0.036, 0.043, 0.044, 0.044, 0.048, 0.053, 0.048, 0.034, 0.016)

            def ring(y, h, w, z0, grow=0.0):
                out = []
                for j in range(26):
                    a = 2 * math.pi * j / 26
                    ca, sa = math.cos(a), math.sin(a)
                    x = math.copysign(abs(ca) ** 0.8, ca) * (w + grow)
                    z = z0 + (h - z0) * (0.5 + 0.5 * math.copysign(abs(sa) ** 0.75, sa))
                    out.append(Vector((x0 + x * s, y * s, z * s)))
                return out

            V, F = cm.loft([ring(y, h, w, 0.012) for y, h, w in zip(ys, top, wid)])
            o = cm.new_object(self.ctx, f"{self.name}_shoe.{sd}", V, F, mat)
            V, F = cm.loft([ring(y * 1.02, 0.021, w, 0.0, 0.0035) for y, w in zip(ys, wid)])
            so = cm.new_object(self.ctx, f"{self.name}_sole.{sd}", V, F, sole)
            sub = o.modifiers.new("round", "SUBSURF")
            sub.levels = sub.render_levels = 1

            def weight(p, sd=sd):
                k = smooth(d.ball_y + 0.022 * s, d.ball_y - 0.022 * s, p.y)
                return [(b, q) for b, q in (("foot." + sd, 1 - k), ("toe." + sd, k)) if q > 0.002]

            self._bind(o, weight, 0.0065, True)
            self._bind(so, weight, 0.0050, True)

    def _braces(self, shirt, mat):
        """Straps projected onto the shirt, with the shirt's own weights."""
        s = self.d.s
        me = shirt.data
        tree = BVHTree.FromPolygons([v.co for v in me.vertices], [p.vertices for p in me.polygons])
        kd = KDTree(len(me.vertices))
        for v in me.vertices:
            kd.insert(v.co, v.index)
        kd.balance()
        names = {g.index: g.name for g in shirt.vertex_groups}
        for sd, m in (("L", 1), ("R", -1)):
            path = []
            for i in range(15):                                   # up the front
                path.append((Vector((m * mix(0.082, 0.070, i / 14) * s, -0.5, mix(0.775, 1.030, i / 14) * s)), Vector((0, 1, 0))))
            for i in range(1, 7):                                 # over the shoulder
                a = math.pi * i / 7
                path.append((Vector((m * 0.070 * s, -0.5 * math.cos(a), 1.0 * s + 0.5 * math.sin(a))), Vector((0, math.cos(a), -math.sin(a)))))
            for i in range(15):                                   # down the back, crossing to the middle
                path.append((Vector((m * mix(0.070, 0.020, i / 14) * s, 0.5, mix(1.030, 0.775, i / 14) * s)), Vector((0, -1, 0))))
            V, F = [], []
            for p, dr in path:
                row = []
                for x in (-1, -0.33, 0.33, 1):
                    hit, no, *_ = tree.ray_cast(p + Vector((x * 0.0115 * s, 0, 0)), dr)
                    row.append((hit, no))
                if any(h is None for h, _ in row):
                    continue
                V += [h + n * 0.0035 * s for h, n in row]
            for i in range(len(V) // 4 - 1):
                for j in range(3):
                    a = i * 4 + j
                    F.append((a, a + 1, a + 5, a + 4) if m else (a, a + 4, a + 5, a + 1))
            o = cm.new_object(self.ctx, f"{self.name}_brace.{sd}", V, F, mat)
            th = o.modifiers.new("cloth", "SOLIDIFY")
            th.thickness, th.offset = 0.004 * s, 1

            def weight(p):
                _, i, _ = kd.find(p)
                return [(names[g.group], g.weight) for g in me.vertices[i].groups if g.weight > 0.003]

            self._bind(o, weight, 0.0035)

    def _collar(self, white, trim, bow):
        d, s = self.d, self.d.s
        rows = []
        for r, (dz, k) in enumerate(((0.030, 1.00), (0.033, 1.10), (0.004, 1.42), (0.001, 1.38))):
            ring = []
            for j in range(41):
                a = -math.pi / 2 + 0.20 + (2 * math.pi - 0.40) * j / 40      # open at the throat
                pt = math.exp(-((min(j, 40 - j)) / 3.2) ** 2)                  # two drawn-out points
                q = 0.052 * s * k
                ring.append(Vector((math.cos(a) * q * 1.04, math.sin(a) * q - 0.012 * s * pt * (r > 1), d.neck_z + (dz - 0.012 - 0.022 * pt * (r > 1)) * s)))
            rows.append(ring)
        V = [p for r in rows for p in r]
        F = [(i * 41 + j, i * 41 + j + 1, (i + 1) * 41 + j + 1, (i + 1) * 41 + j) for i in range(3) for j in range(40)]
        o = cm.new_object(self.ctx, self.name + "_collar", V, F, white)
        th = o.modifiers.new("cloth", "SOLIDIFY")
        th.thickness = 0.005 * s
        w = lambda p: [("chest", 0.75), ("neck", 0.25)]
        self._bind(o, w, 0.0045)
        if bow:
            c = Vector((0, -0.078 * s, d.neck_z - 0.020 * s))
            parts = []
            for m in (1, -1):
                fr = (Vector((0, 1, 0)), Vector((0, 0, 1)))
                parts.append(cm.loft([cm.oval(c + Vector((m * x * s, 0.006 * s * (x / 0.05), 0)), a * s, b * s, 18, 2.6, fr) for x, a, b in ((0.004, 0.007, 0.010), (0.020, 0.010, 0.017), (0.044, 0.011, 0.028), (0.053, 0.007, 0.027))]))
            parts.append(cm.loft([cm.oval(c + Vector((0, -0.003 * s, z * s)), a * s, a * s * 0.9, 16) for z, a in ((-0.013, 0.007), (-0.007, 0.012), (0.007, 0.012), (0.013, 0.007))]))
            t = cm.merge(self.ctx, self.name + "_bow", parts, trim)
            self._bind(t, lambda p: [("chest", 1.0)], 0.0045)
