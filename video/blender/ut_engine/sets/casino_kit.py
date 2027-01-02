"""Furniture of a casino, built from numbers: slot machines, stools, tables, columns, signs, lamps. Shared by both casino sets."""
import math
from mathutils import Matrix, Vector
from ut import materials
from ut.build import Build, put
from ut.config import srgb

A = "casino/"


class Kit:
    """All materials in one place, so both rooms belong together."""

    def __init__(self):
        self.wood = materials.pbr("dark_wood", 1.1, (1.25, 0.82, 0.58), 0.5, 0.62)
        self.panel = materials.pbr("rosewood_veneer1", 1.0, (0.70, 0.42, 0.32), 0.4, 0.55)
        self.brass = materials.brushed("brushed_brass", (0.80, 0.53, 0.20), 0.27)
        self.dull = materials.brushed("old_brass", (0.52, 0.34, 0.14), 0.42)
        self.iron = materials.brushed("blackened_iron", (0.10, 0.09, 0.09), 0.45)
        self.steel = materials.brushed("steel", (0.56, 0.56, 0.58), 0.3)
        self.black = materials.simple("lacquer", (0.018, 0.013, 0.014), 0.22, 0.0, 0.5, 0.02)
        self.leather = materials.pbr("brown_leather", 0.5, (1.5, 0.36, 0.30), 0.7, 0.8)
        self.red = materials.simple("red_enamel", (0.50, 0.018, 0.016), 0.18, 0.0, 0.25, 0.01)
        self.warm = [materials.lamp(f"bulb_warm{i}", (1.0, 0.62, 0.24), 7.0 + i * 0.001) for i in range(3)]      # three groups: the light can run
        self.shade = materials.lamp("lamp_shade", (1.0, 0.50, 0.17), 1.5)
        self.button = [materials.lamp(f"button{i}", c, 0.75) for i, c in enumerate(((0.95, 0.62, 0.12), (0.80, 0.03, 0.01), (0.95, 0.30, 0.02)))]
        self.candle = [materials.lamp(f"candle{i}", c, 1.5) for i, c in enumerate(((1, 0.70, 0.36), (1, 0.36, 0.05), (0.90, 0.07, 0.02)))]
        self._m = {}

    def art(self, name, glow=0.0, **k):
        return materials.art(A + name, glow, **k)

    # -- slot machine: 0.58 wide, front faces -Y, stands on z = 0, 2.06 high with its candle
    def machine(self, top, reels, meter, credits=0, west=False, hero=False):
        """hero = no painted reels: real drums are put in and can turn."""
        key = ("machine", top, reels, meter, credits, west, hero)
        if key in self._m:
            return self._m[key]
        b = Build()
        W, br = (self.panel if not west else self.wood), (self.brass if not west else self.dull)
        b.box((-0.275, -0.25, 0), (0.275, 0.28, 0.08), self.black, 0.006)
        b.box((-0.29, -0.27, 0.08), (0.29, 0.30, 0.74), W, 0.010, 2, 2)
        b.card((0, -0.2735, 0.44), (0.226, 0, 0), (0, 0, 0.204), self.art(top + "_pay", 0.85, coat=0.6))
        for lo, hi in (((-0.245, 0.644), (0.245, 0.662)), ((-0.245, 0.218), (0.245, 0.236)), ((-0.245, 0.236), (-0.226, 0.644)), ((0.226, 0.236), (0.245, 0.644))):
            b.box((lo[0], -0.284, lo[1]), (hi[0], -0.268, hi[1]), br, 0.003)
        b.prism([(-0.27, 0.19), (-0.27, 0.10), (-0.34, 0.10), (-0.375, 0.20), (-0.36, 0.20), (-0.332, 0.115), (-0.285, 0.115), (-0.285, 0.19)], -0.20, 0.20, br)
        b.box((-0.215, -0.36, 0.10), (-0.20, -0.27, 0.20), br, 0.003)
        b.box((0.20, -0.36, 0.10), (0.215, -0.27, 0.20), br, 0.003)
        for m in (-1, 1):                                 # edging
            b.box((m * 0.283 - 0.011, -0.279, 0.085), (m * 0.283 + 0.011, -0.262, 0.735), br, 0.004)
            b.box((m * 0.283 - 0.011, -0.176, 1.365), (m * 0.283 + 0.011, -0.155, 1.855), br, 0.004)
        # deck with lit buttons
        b.prism([(-0.27, 0.735), (-0.385, 0.752), (-0.40, 0.768), (-0.40, 0.800), (-0.385, 0.812), (-0.22, 0.872), (0.30, 0.872), (0.30, 0.735)], -0.298, 0.298, self.black, 0.004)
        b.box((-0.30, -0.409, 0.772), (0.30, -0.398, 0.796), br, 0.003)
        a = math.atan2(0.060, 0.165)
        b.M = Matrix.Translation((0, -0.305, 0.8425)) @ Matrix.Rotation(a, 4, "X")
        for i in range(5):
            x = -0.20 + i * 0.088
            b.box((x - 0.036, -0.030, -0.002), (x + 0.036, 0.030, 0.013), self.button[(0, 0, 2, 2, 1)[i]], 0.005)
            b.box((x - 0.040, -0.034, -0.004), (x + 0.040, 0.034, 0.006), br, 0.002)
        b.lathe([(0.019, -0.002), (0.019, 0.012), (0.014, 0.016), (0.0, 0.016)], (0.235, 0, 0), br, 14)
        b.box((0.229, -0.011, 0.014), (0.241, 0.011, 0.0175), self.black)
        b.M = Matrix()
        # reel box
        cheek = [(-0.215, 0.872), (-0.165, 1.362), (0.30, 1.362), (0.30, 0.872)]
        b.prism(cheek, -0.29, -0.238, W, 0.005)
        b.prism(cheek, 0.238, 0.29, W, 0.005)
        b.box((-0.238, 0.22 if hero else 0.05, 0.872), (0.238, 0.30, 1.362), self.black)
        b.box((-0.238, -0.205, 0.872), (0.238, 0.05, 0.900), self.black, 0.004)
        b.prism([(-0.178, 1.196), (-0.161, 1.362), (0.05, 1.362), (0.05, 1.196)], -0.238, 0.238, self.black, 0.004)
        R = self.art(reels, 0.55, rough=0.3)
        for i in range(3):
            x = -0.228 + i * 0.154
            if not hero:
                b.reel(x, x + 0.148, -0.150, 1.048, 0.18, R, i / 3 + 0.004, (i + 1) / 3 - 0.004, 0.94)
            b.box((x - 0.006, -0.166, 0.905), (x, -0.100, 1.196), br)
        b.box((0.228, -0.166, 0.905), (0.238, -0.100, 1.196), br)
        b.box((-0.238, -0.190, 0.900), (0.238, -0.170, 0.914), br, 0.003)
        b.box((-0.238, -0.186, 1.186), (0.238, -0.166, 1.200), br, 0.003)
        for m in (-1, 1):                                 # pay line arrows
            b.add([(m * 0.236, -0.172, 1.064), (m * 0.236, -0.172, 1.032), (m * 0.212, -0.172, 1.048)], [(0, 1, 2) if m > 0 else (2, 1, 0)], self.button[1])
        b.card((0, -0.1735, 1.282), (0.190, 0.0, 0), (0, 0.0038, 0.036), self.art(f"credits_{credits}", 2.2))
        for m in (-1, 1):                                 # number plates on the sides
            for z, q in ((1.60, 0.16), (0.42, 0.20)):
                b.card((m * 0.2925, 0.08, z), (0, m * q, 0), (0, 0, q), self.art(("denom_2", "denom_1", "denom_0")[meter % 3], 0.35, rough=0.5), 0.004, br)
        # top box
        b.box((-0.29, -0.165, 1.362), (0.29, 0.30, 1.86), W, 0.008, 2, 2)
        b.card((0, -0.1705, 1.580), (0.255, 0, 0), (0, 0, 0.170), self.art(top, 1.15, coat=0.10, rough=0.5))
        for lo, hi in (((-0.268, 1.750), (0.268, 1.762)), ((-0.268, 1.398), (0.268, 1.410)), ((-0.268, 1.410), (-0.255, 1.750)), ((0.255, 1.410), (0.268, 1.750))):
            b.box((lo[0], -0.182, lo[1]), (hi[0], -0.162, hi[1]), br, 0.003)
        b.box((-0.19, -0.176, 1.772), (0.19, -0.160, 1.846), self.black, 0.004)
        b.card((0, -0.1775, 1.809), (0.118, 0, 0), (0, 0, 0.0325), self.art(f"meter_{meter}", 2.4))
        b.box((-0.298, -0.178, 1.856), (0.298, 0.306, 1.884), br, 0.006)
        b.box((-0.15, -0.06, 1.884), (0.15, 0.20, 1.910), self.black, 0.006)
        b.lathe([(0.050, 1.910), (0.050, 1.922), (0.041, 1.926)], (0, 0.06, 0), br, 18)
        b.lathe([(0.040, 1.926), (0.040, 1.998), (0.036, 2.006)], (0, 0.06, 0), self.candle[meter % 3], 18)
        b.lathe([(0.044, 2.006), (0.044, 2.018), (0.020, 2.040), (0.008, 2.056), (0.0, 2.060)], (0, 0.06, 0), br, 18)
        # the arm
        b.lathe([(0.055, 0.290), (0.055, 0.303), (0.036, 0.312), (0.030, 0.332), (0.0, 0.336)], (0, 0.02, 1.05), br, 18, "x")
        b.tube([(0.322, 0.02, 1.05), (0.334, 0.016, 1.12), (0.340, 0.006, 1.24), (0.340, -0.006, 1.36)], 0.0095, self.steel, 10)
        b.lathe([(0.0, 1.345), (0.012, 1.350), (0.025, 1.362), (0.030, 1.380), (0.026, 1.398), (0.014, 1.410), (0.0, 1.413)], (0.340, -0.007, 0), self.red, 16)
        self._m[key] = b.mesh("slot_machine")
        return self._m[key]

    def stool(self, west=False):
        key = ("stool", west)
        if key not in self._m:
            b, br = Build(), self.dull if west else self.brass
            b.lathe([(0.190, 0.0), (0.190, 0.012), (0.165, 0.026), (0.050, 0.040), (0.030, 0.060), (0.026, 0.10), (0.026, 0.50), (0.040, 0.53), (0.120, 0.555)], (0, 0, 0), br, 26)
            b.ring([(0.150, 0.215), (0.160, 0.207), (0.170, 0.215), (0.160, 0.223)], (0, 0, 0), br, 26, "z")
            for i in range(3):
                t = 2 * math.pi * i / 3 + 0.4
                b.tube([(0.02 * math.cos(t), 0.02 * math.sin(t), 0.215), (0.155 * math.cos(t), 0.155 * math.sin(t), 0.215)], 0.006, br, 6)
            b.lathe([(0.168, 0.552), (0.176, 0.566), (0.176, 0.580)], (0, 0, 0), br, 26)
            b.lathe([(0.172, 0.580), (0.186, 0.596), (0.187, 0.622), (0.176, 0.646), (0.120, 0.662), (0.03, 0.655), (0.014, 0.650)], (0, 0, 0), self.leather, 26)
            self._m[key] = b.mesh("stool")
        return self._m[key]

    def row(self, ctx, x, ys, face, looks, group, west=False, stools=True, z=0.0):
        """Machines side by side along Y at depth x. face = +1 looks to +X, -1 looks to -X."""
        for i, y in enumerate(ys):
            self.at(ctx, (x, y, z), 90 * face, looks[i % len(looks)], group, west, stools)

    def at(self, ctx, pos, rot, look, group, west=False, stool=True, sz=None):
        put(ctx, self.machine(*look, west=west), "slot_machine", pos, rot, group)
        if stool:
            d = Matrix.Rotation(math.radians(rot), 3, "Z") @ Vector((0, -0.70, 0))
            put(ctx, self.stool(west), "stool", (pos[0] + d.x, pos[1] + d.y, pos[2] if sz is None else sz), rot + 17, group)

    # -- room parts
    def column(self, ctx, x, y, h, group, half=0.23, plaque=None, face=1):
        """Square dark wood column with brass bands, a number plate and a lamp on the aisle side."""
        b = Build()
        b.box((-half - 0.05, -half - 0.05, 0), (half + 0.05, half + 0.05, 0.16), self.wood, 0.012)
        b.box((-half - 0.03, -half - 0.03, 0.16), (half + 0.03, half + 0.03, 0.185), self.brass, 0.006)
        b.box((-half, -half, 0.185), (half, half, h - 0.16), self.wood, 0.012, 2)
        b.box((-half - 0.06, -half - 0.06, h - 0.16), (half + 0.06, half + 0.06, h), self.wood, 0.02)
        b.box((-half - 0.03, -half - 0.03, h - 0.19), (half + 0.03, half + 0.03, h - 0.16), self.brass, 0.006)
        for z in (1.02, 2.02):
            b.box((-half - 0.012, -half - 0.012, z), (half + 0.012, half + 0.012, z + 0.035), self.brass, 0.005)
        for k in range(4):
            b.M = Matrix.Rotation(math.pi / 2 * k, 4, "Z")
            b.box((-half + 0.05, -half - 0.012, 0.25), (half - 0.05, -half + 0.002, 0.96), self.panel, 0.006, 2)
            if plaque:
                b.card((0, -half - 0.018, 1.53), (0.17, 0, 0), (0, 0, 0.17), self.art(plaque, 0.9, coat=0.5), 0.016, self.brass)
            b.box((-0.05, -half - 0.02, 2.20), (0.05, -half, 2.44), self.brass, 0.006)      # sconce
            b.tube([(0, -half - 0.01, 2.26), (0, -half - 0.07, 2.24), (0, -half - 0.10, 2.29)], 0.009, self.brass, 8)
            b.lathe([(0.034, 2.29), (0.040, 2.305), (0.060, 2.36), (0.064, 2.42), (0.050, 2.47), (0.046, 2.47)], (0, -half - 0.10, 0), self.shade, 16)
        put(ctx, b.mesh("column"), "column", (x, y, 0), 0, group, "solid")

    def blackjack(self, ctx, x, y, rot, group, limit=0):
        b = Build()
        n = 22
        R, r = 1.02, 0.94
        arc = [(R * math.cos(math.pi * i / n), -R * 0.92 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        V = [Vector((p[0], p[1], 0.94)) for p in arc] + [Vector((p[0] * r / R, p[1] * r / R, 0.94)) for p in arc]
        del V
        prof = lambda k: [(p[0] * k, p[1] * k) for p in arc]
        top, bot = [Vector((*p, 0.945)) for p in prof(1)], [Vector((*p, 0.89)) for p in prof(1)]
        m = len(top)
        b.add(top + bot, [tuple(range(m))[::-1], tuple(range(m, 2 * m))] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)], self.wood)
        fe = [Vector((*p, 0.9475)) for p in prof(0.90)]
        b.add(fe, [tuple(range(m))[::-1]], self.art("blackjack_felt", rough=0.95), [[(0.5 - 0.5 * p.x / (0.9 * R), -p.y / (0.9 * R * 0.92) * 1.0) for p in fe][::-1]])
        rail = [Vector((*p, 0.955)) for p in prof(0.965)]
        b.tube(rail, 0.045, self.leather, 10)
        b.box((-0.42, -0.50, 0.10), (0.42, -0.06, 0.89), self.panel, 0.012, 2)
        b.box((-0.50, -0.58, 0.0), (0.50, 0.0, 0.10), self.wood, 0.012)
        b.box((-0.44, -0.52, 0.80), (0.44, -0.04, 0.825), self.brass, 0.004)
        b.box((-0.26, -0.16, 0.9475), (0.26, -0.03, 0.972), self.black, 0.004)       # chip rack
        for i in range(8):
            c = (self.red, self.black, self.brass, self.panel)[i % 4]
            b.M = Matrix.Translation((-0.225 + i * 0.064, -0.15, 0.976))
            b.lathe([(0.020, -0.108), (0.020, 0.0)], (0, 0, 0), c, 14, "y")
        b.M = Matrix()
        for i, (px, py, h) in enumerate(((-0.55, -0.34, 5), (-0.50, -0.38, 9), (0.02, -0.66, 7), (0.07, -0.63, 3), (0.52, -0.42, 6))):
            for q in range(h):
                b.lathe([(0.0195, 0.9478 + q * 0.0036), (0.0195, 0.9478 + q * 0.0036 + 0.0033)], (px, py, 0), (self.red, self.black, self.brass)[(i + q // 3) % 3], 16)
        for i, (px, py, a) in enumerate(((-0.34, -0.40, 0.5), (-0.30, -0.42, 0.36), (0.16, -0.52, -0.1), (0.21, -0.525, -0.2), (-0.03, -0.26, 0), (0.05, -0.26, 0))):
            b.M = Matrix.Translation((px, py, 0.9486 + 0.0008 * (i % 2))) @ Matrix.Rotation(a, 4, "Z")
            b.card((0, 0, 0), (-0.032, 0, 0), (0, -0.045, 0), self.art(f"card_{i}", rough=0.4))
        b.M = Matrix()
        b.box((0.66, -0.17, 0.9475), (0.84, -0.12, 0.955), self.brass, 0.003)
        b.card((0.75, -0.145, 1.085), (-0.082, 0, 0), (0, 0, 0.11), self.art(f"limit_{limit}", 1.0), -0.012, self.brass)
        b.card((0.75, -0.158, 1.085), (0.082, 0, 0), (0, 0, 0.11), self.art(f"limit_{limit}", 1.0))
        b.box((0.66, -0.1585, 0.955), (0.84, -0.1445, 0.974), self.brass, 0.002)
        put(ctx, b.mesh("blackjack_table"), "blackjack_table", (x, y, 0), rot, group)
        for i in range(4):
            a = math.radians(rot) + math.radians(-155 + i * 43.3)
            put(ctx, self.stool(), "stool", (x + 1.33 * math.cos(a), y + 1.33 * math.sin(a), 0), 20 * i, group)

    def roulette(self, ctx, x, y, rot, group):
        b = Build()
        b.box((-1.32, -0.62, 0.84), (1.32, 0.62, 0.94), self.wood, 0.03, None, 2)
        b.card((0.36, 0, 0.9415), (0.90, 0, 0), (0, 0.50, 0), self.art("roulette_felt", rough=0.95))
        for s in (-1, 1):
            b.tube([(-0.50, s * 0.58, 0.95), (1.27, s * 0.58, 0.95)], 0.042, self.leather, 10)
        b.tube([(1.27, -0.58, 0.95), (1.27, 0.58, 0.95)], 0.042, self.leather, 10)
        b.lathe([(0.45, 0.94), (0.47, 0.965), (0.47, 1.03), (0.44, 1.055), (0.415, 1.05), (0.385, 1.0)], (-0.86, 0, 0), self.wood, 40)
        b.card((-0.86, 0, 1.006), (0.375, 0, 0), (0, 0.375, 0), self.art("roulette_wheel", rough=0.25, coat=0.5))
        b.ring([(0.372, 1.000), (0.400, 1.000), (0.400, 1.056), (0.386, 1.056)], (-0.86, 0, 0), self.brass, 40, "z")
        b.lathe([(0.10, 1.006), (0.085, 1.03), (0.030, 1.05), (0.018, 1.09), (0.030, 1.11), (0.022, 1.135), (0.0, 1.14)], (-0.86, 0, 0), self.brass, 20)
        for i in range(4):
            t = math.pi / 2 * i + 0.5
            b.tube([(-0.86 + 0.02 * math.cos(t), 0.02 * math.sin(t), 1.10), (-0.86 + 0.10 * math.cos(t), 0.10 * math.sin(t), 1.10)], 0.008, self.brass, 6)
        for px in (-0.80, 0.80):
            b.box((px - 0.24, -0.34, 0.06), (px + 0.24, 0.34, 0.84), self.panel, 0.014, 2)
            b.box((px - 0.30, -0.42, 0.0), (px + 0.30, 0.42, 0.06), self.wood, 0.012)
            b.box((px - 0.25, -0.35, 0.74), (px + 0.25, 0.35, 0.765), self.brass, 0.004)
        for i, (px, py, h) in enumerate(((0.0, 0.12, 8), (0.05, 0.15, 5), (0.45, -0.1, 6), (0.72, 0.22, 11), (0.77, 0.20, 4), (0.20, -0.28, 7))):
            for q in range(h):
                b.lathe([(0.0195, 0.9416 + q * 0.0036), (0.0195, 0.9416 + q * 0.0036 + 0.0033)], (px, py, 0), (self.red, self.brass, self.black)[(i + q // 4) % 3], 16)
        put(ctx, b.mesh("roulette_table"), "roulette_table", (x, y, 0), rot, group)


def bulbs(points, mat, base, r=0.022):
    """Row of marquee bulbs with brass sockets. points = [(position, outward direction), ...]"""
    b = Build()
    mats = mat if isinstance(mat, list) else [mat]
    for i, (p, o, *g) in enumerate(points):
        glass = mats[(g[0] if g else i) % len(mats)]
        q = Vector((0, 0, 1)).rotation_difference(Vector(o)).to_matrix().to_4x4()
        b.M = Matrix.Translation(p) @ q
        b.lathe([(r * 0.95, 0.0), (r * 0.95, r * 0.5), (r * 0.7, r * 0.7)], (0, 0, 0), base, 8)
        b.lathe([(r * 0.62, r * 0.7), (r * 0.98, r * 1.4), (r, r * 1.9), (r * 0.75, r * 2.5), (r * 0.3, r * 2.85), (0, r * 2.9)], (0, 0, 0), glass, 9)
    return b


def tint(h):
    return srgb(h)
