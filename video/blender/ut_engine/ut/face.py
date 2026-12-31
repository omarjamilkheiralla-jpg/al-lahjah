"""The drawn face: flat ink-and-paint shapes that lie on the curved head as thin layers.
Each part is one parametric function; every expression and mouth position is that same function with other numbers, stored as a shape key.
Names used by performance.py:
  eyes   blink.L blink.R  lid_half  lid_angry  lid_sad  cheek_up  eye_wide  look_x look_y  pupil_small
  brows  brow_up  brow_down  brow_angry  brow_sad  brow_up.L brow_up.R
  mouth  smile frown shock grimace smirk  + visemes v_AI v_E v_O v_U v_MBP v_FV v_L v_S
  extra  sweat"""
import math
from . import config, materials
from .charmesh import face_point, new_object
from .mathx import clamp

MOUTH_REST = dict(w=0.040, up=0.0, lo=0.0, c=0.006, x=0.0, skew=0.0, teeth=0.0, tongue=0.0)
MOUTH = {
    "smile": dict(w=0.056, c=0.026),
    "frown": dict(w=0.042, c=-0.020),
    "shock": dict(w=0.030, up=0.024, lo=0.038, c=0.0, tongue=0.35),
    "grimace": dict(w=0.062, up=0.013, lo=0.017, c=0.012, teeth=1.0),
    "smirk": dict(w=0.044, c=0.014, x=0.010, skew=0.012),
    "v_AI": dict(w=0.044, up=0.010, lo=0.044, c=0.004, teeth=0.45, tongue=0.5),
    "v_E": dict(w=0.054, up=0.008, lo=0.022, c=0.010, teeth=0.6, tongue=0.4),
    "v_O": dict(w=0.027, up=0.016, lo=0.034, c=0.0, tongue=0.3),
    "v_U": dict(w=0.017, up=0.010, lo=0.017, c=0.0),
    "v_MBP": dict(w=0.036, c=0.001),
    "v_FV": dict(w=0.040, up=0.007, lo=0.007, c=0.004, teeth=1.0),
    "v_L": dict(w=0.042, up=0.008, lo=0.024, c=0.004, teeth=0.5, tongue=0.95),
    "v_S": dict(w=0.050, up=0.008, lo=0.011, c=0.006, teeth=1.0),
}


def _grid(rows, cols):
    return [(i * cols + j, i * cols + j + 1, (i + 1) * cols + j + 1, (i + 1) * cols + j) for i in range(rows - 1) for j in range(cols - 1)]


class Face:
    def __init__(self, ctx, dims, look, skin):
        self.ctx, self.d, self.k = ctx, dims, dims.R.x / 0.236
        self.objects = []
        self.name = look.get("name", "actor")
        ink = materials.flat("line", (0.018, 0.010, 0.012), 0.2)
        white = materials.flat("eye_white", (0.93, 0.90, 0.82), 0.35)
        iris = materials.flat("iris", config.srgb(look.get("eyes", "#6b3d1e")), 0.35)
        dark = materials.flat("mouth_dark", (0.10, 0.012, 0.016), 0.2)
        tongue = materials.flat("tongue", (0.62, 0.13, 0.11), 0.3)
        blush = materials.flat("blush", (0.86, 0.47, 0.34), 0.28)
        hair = materials.flat("brow", tuple(c * 0.6 for c in config.srgb(look.get("hair", "#3a2214"))), 0.12)
        drop = materials.flat("drop", (0.22, 0.58, 0.86), 0.5)
        for s, side in ((1, "L"), (-1, "R")):
            self._eye(s, side, ink, white, iris, skin)
            self._brow(s, side, hair)
            self.part("blush." + side, lambda p, s=s: self.disc(s * 0.140, -0.078, 0.026, 0.015, 0.0012), blush, {})
        self._mouth(ink, dark, white, tongue)
        self.part("sweat", self._drop, drop, {"sweat": dict(k=1.0)}, dict(k=0.001))

    # -- building blocks
    def P(self, u, v, lift):
        k = self.k
        return face_point(self.d, u * k, v * k, lift * k)

    def part(self, name, fn, mat, keys, rest=None):
        """fn(params) returns (verts, faces). keys: name -> changed params."""
        rest = rest or {}
        V, F = fn(rest)
        ob = new_object(self.ctx, f"{self.name}_{name}", V, F, mat)
        ob.visible_shadow = False
        if keys:
            ob.shape_key_add(name="Basis", from_mix=False)
            for k, change in keys.items():
                kb = ob.shape_key_add(name=k, from_mix=False)
                kb.slider_min, kb.slider_max = -1.0, 1.5
                for i, v in enumerate(fn({**rest, **change})[0]):
                    kb.data[i].co = v
        self.objects.append(ob)
        return ob

    def disc(self, cu, cv, ru, rv, lift, n=36, rings=5):
        V = [self.P(cu, cv, lift)]
        F = []
        for r in range(1, rings + 1):
            for j in range(n):
                a = 2 * math.pi * j / n
                V.append(self.P(cu + ru * r / rings * math.cos(a), cv + rv * r / rings * math.sin(a), lift))
        for j in range(n):
            F.append((0, 1 + j, 1 + (j + 1) % n))
        for r in range(rings - 1):
            for j in range(n):
                a, b = 1 + r * n + j, 1 + r * n + (j + 1) % n
                F.append((a, a + n, b + n, b))
        return V, F

    # -- eyes
    def _eye(self, s, side, ink, white, iris, skin):
        cu, cv, rx, ry = s * 0.090, -0.006, 0.060, 0.068
        wide = {"eye_wide": dict(g=1.0)}
        size = lambda p: (rx * (1 + 0.07 * p.get("g", 0)), ry * (1 + 0.13 * p.get("g", 0)))

        def outline(p):
            a, b = size(p)
            return self.disc(cu, cv, a + 0.0065, b + 0.0065, 0.0016)

        def ball(p):
            a, b = size(p)
            return self.disc(cu, cv, a, b, 0.0026)

        def pupil_at(r, dx, dy, lift):
            def fn(p):
                k = 1 - 0.36 * p.get("small", 0)
                x = cu - s * 0.010 + 0.021 * p.get("lx", 0) + dx * k
                y = cv - 0.002 + 0.024 * p.get("ly", 0) + dy * k
                return self.disc(x, y, r * k, r * k * 1.06, lift, 28, 3)
            return fn

        look = {"look_x": dict(lx=1.0), "look_y": dict(ly=1.0), "pupil_small": dict(small=1.0)}
        self.part("eye_line." + side, outline, ink, wide)
        self.part("eye_ball." + side, ball, white, wide)
        self.part("iris_line." + side, pupil_at(0.0375, 0, 0, 0.0033), ink, look)
        self.part("iris." + side, pupil_at(0.0335, 0, 0, 0.0038), iris, look)
        self.part("pupil." + side, pupil_at(0.0205, 0, 0, 0.0043), ink, look)
        self.part("shine." + side, pupil_at(0.0105, -0.011, 0.013, 0.0049), white, look)
        self.part("shine2." + side, pupil_at(0.0052, 0.012, -0.012, 0.0049), white, look)

        nx = 25

        def edge(p, x, up):
            """Lid edge height at x (-1..1) for the upper or lower lid."""
            a, b = size(p)
            arc = b * 1.13 * math.sqrt(max(0.0, 1 - x * x))
            inner = -x * s                      # +1 at the nose side
            if up:
                h = p.get("h", 1.5) + p.get("sl", 0) * inner + p.get("cu", 0) * x * x
                return clamp(b * h, -arc, arc)
            h = p.get("h", -1.5) + p.get("cu", 0) * x * x
            return clamp(b * h, -arc, arc)

        def lid(up):
            def fn(p):
                a, b = size(p)
                V = []
                rows = 6
                for i in range(rows):
                    for j in range(nx):
                        x = -1 + 2 * j / (nx - 1)
                        arc = b * 1.13 * math.sqrt(max(0.0, 1 - x * x)) * (1 if up else -1)
                        e = edge(p, x, up)
                        V.append(self.P(cu + x * a * 1.13, cv + arc + (e - arc) * i / (rows - 1), 0.0056))
                F = _grid(rows, nx)
                return V, ([tuple(reversed(f)) for f in F] if up else F)
            return fn

        def lash(up):
            def fn(p):
                a, b = size(p)
                V = []
                for i in range(2):
                    for j in range(nx):
                        x = -1 + 2 * j / (nx - 1)
                        e = edge(p, x * 0.985, up)
                        th = (0.0115 if up else 0.005) * (1 - 0.55 * abs(x) ** 3) * (1 if up else -1)
                        flick = 0.010 * max(0.0, x * s - 0.72) / 0.28 if up else 0.0
                        V.append(self.P(cu + x * a * 1.10 + (0.006 * s if flick else 0) * i, cv + e - th * 0.35 + th * i + flick * i, 0.0064))
                F = _grid(2, nx)
                return V, ([tuple(reversed(f)) for f in F] if not up else F)
            return fn

        upper = {f"blink.{side}": dict(h=-0.42, cu=0.30), "lid_half": dict(h=0.42, cu=-0.12), "lid_angry": dict(h=0.62, sl=-0.42), "lid_sad": dict(h=0.62, sl=0.34), "eye_wide": dict(g=1.0)}
        lower = {"cheek_up": dict(h=-0.52, cu=-0.25), "eye_wide": dict(g=1.0)}
        # the open lid rests on the arc itself (h = 1.13), so half of a key is really half closed
        self.part("lid_up." + side, lid(True), skin, upper, dict(h=1.13))
        self.part("lash_up." + side, lash(True), ink, upper, dict(h=1.13))
        self.part("lid_low." + side, lid(False), skin, lower, dict(h=-1.13))
        self.part("lash_low." + side, lash(False), ink, lower, dict(h=-1.13))

    def _brow(self, s, side, mat):
        n = 18

        def fn(p):
            V = []
            for row in (0, 1):
                for j in range(n):
                    t = j / (n - 1)                       # 0 at the nose, 1 outside
                    x = 0.036 + 0.100 * t
                    y = 0.092 + p.get("up", 0) + 0.016 * math.sin(math.pi * (0.15 + 0.75 * t)) * (1 + p.get("arch", 0)) + p.get("tilt", 0) * (0.5 - t)
                    th = 0.0175 * (0.55 + 0.45 * math.sin(math.pi * min(1, t * 1.25 + 0.12))) * (1 - 0.75 * t ** 3)
                    V.append(self.P(s * x, y + (row - 0.5) * th, 0.0045))
            F = _grid(2, n)
            return V, (F if s > 0 else [tuple(reversed(f)) for f in F])

        self.part("brow." + side, fn, mat, {
            "brow_up": dict(up=0.030, arch=0.5), f"brow_up.{side}": dict(up=0.030, arch=0.6), "brow_down": dict(up=-0.018, arch=-0.4),
            "brow_angry": dict(up=-0.012, tilt=-0.046, arch=-0.6), "brow_sad": dict(up=0.012, tilt=0.050, arch=-0.3)})

    # -- mouth
    def _mouth(self, ink, dark, white, tongue):
        n, cy, T = 33, -0.112, 0.0052

        def lips(p, s, grow=0.0):
            w = p["w"] + grow
            r = max(0.0, 1 - abs(s) ** 2.3) ** (1 / 2.3)
            base = p["c"] * (s * s - 0.35) + p["skew"] * s
            return p["x"] + w * s, base + (p["up"] + grow) * r, base - (p["lo"] + grow) * r

        def sheet(top, bottom, lift, rows=5, span=1.0):
            def fn(p):
                V = []
                for i in range(rows):
                    for j in range(n):
                        s = (-1 + 2 * j / (n - 1)) * span
                        x, a = top(p, s)
                        _, b = bottom(p, s)
                        V.append(self.P(x, cy + a + (b - a) * i / (rows - 1), lift))
                return V, [tuple(reversed(f)) for f in _grid(rows, n)]
            return fn

        up = lambda g: lambda p, s: lips(p, s, g)[:2]
        lo = lambda g: lambda p, s: lips(p, s, g)[::2]

        def teeth_low(p, s):
            x, a, b = lips(p, s)
            return x, a - min(a - b, 0.013 + 0.012 * (p["teeth"] > 0.9)) * p["teeth"]

        def tongue_up(p, s):
            x, a, b = lips(p, s)
            return x, b + (a - b) * 0.62 * p["tongue"] * max(0.0, 1 - (s / 0.8) ** 2)

        rest = MOUTH_REST
        keys = MOUTH
        self.part("mouth_line", sheet(up(T), lo(T), 0.0024), ink, keys, rest)
        self.part("mouth_in", sheet(up(0.0), lo(0.0), 0.0032), dark, keys, rest)
        self.part("tongue", sheet(tongue_up, lo(0.0), 0.0038, span=0.82), tongue, keys, rest)
        self.part("teeth", sheet(up(0.0), teeth_low, 0.0043, span=0.90), white, keys, rest)

    def _drop(self, p):
        V, F = [], []
        n, m = 14, 10
        cu, cv = 0.158, 0.118
        for i in range(m + 1):
            t = i / m
            r = 0.0145 * math.sin(math.pi * t ** 0.62) * p["k"]
            y = 0.024 * (1 - 2 * t) * p["k"]
            for j in range(n):
                a = 2 * math.pi * j / n
                V.append(self.P(cu + r * math.cos(a), cv + y, 0.012 + r * math.sin(a) * 0.7))
        for i in range(m):
            for j in range(n):
                a, b = i * n + j, i * n + (j + 1) % n
                F.append((a, b, b + n, a + n))
        return V, F
