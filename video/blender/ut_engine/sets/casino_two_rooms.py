"""Two connected rooms. Set 1: a classic casino floor (Y 0 to 16). Set 2: a Western slot room with a 9.14 m clock tower round a brick pillar (Y 16.5 to 34).
+Y runs down the aisle, X = 0 is its middle. The camera looks to +Y.
Collections: set1_* and set2_*, tower_brick_core, tower_shell (decoration), tower_shell_cut (the same shell with the near left corner sliced out),
tower_machines (the 14), tower_cut_light, character_guides (hidden cards that show where people can stand)."""
import math
import random
import bpy
from mathutils import Matrix, Vector
from mathutils import noise
from sets.casino_kit import Kit, bulbs
from ut import materials, world
from ut.assets import prop
from ut.build import Build, cutaway, put
from ut.keys import Keys
from ut.mathx import smooth, smoother

H1, H2 = 3.5, 9.9                    # ceiling heights
END = 16.0                           # the wall between the rooms, 0.5 thick
CX, CY = 0.0, 25.5                   # middle of the brick pillar
TOWER = 9.144                        # 30 feet
CORE = 0.55                          # half width of the brick pillar
CUT = (CX + 0.16, CY + 0.16)         # the slice: everything with smaller X and smaller Y is removed
AISLE = 1.15                         # half width that stays free


def build(ctx):
    k = Kit()
    casino(ctx, k)
    western(ctx, k)
    tower(ctx, k)
    guides(ctx)
    living_lights(ctx)
    ctx.checks.append(checks)
    w = bpy.data.worlds.new("indoors")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.34, 0.22, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.03


def spot(ctx, name, loc, target, power, color, angle=70, blend=0.6, size=0.06, group="lights"):
    d = bpy.data.lights.new(name, "SPOT")
    d.energy, d.color, d.spot_size, d.spot_blend, d.shadow_soft_size = power, color, math.radians(angle), blend, size
    o = bpy.data.objects.new(name, d)
    ctx.collection(group).objects.link(o)
    o.location = loc
    world.aim(o, target)
    return o


def solid(ctx, name, lo, hi, mat, bevel=0.0, group="room"):
    o = world.box(ctx, name, lo, hi, mat, bevel)
    c = ctx.collection("room")
    if group != "room":
        c.objects.unlink(o)
        ctx.collection(group).objects.link(o)
    return o


WARM, AMBER = (1.0, 0.72, 0.42), (1.0, 0.56, 0.24)


# ------------------------------------------------------------------ set 1
def casino(ctx, k):
    S = lambda *a, **q: solid(ctx, *a, group="set1_room", **q)
    carpet = k.art("carpet_classic", rough=0.95, tile=2.0, bump=0.5, tint=(1.5, 1.45, 1.4))
    plaster = materials.pbr("painted_plaster_wall", 2.0, (0.40, 0.085, 0.065), 0.5)
    S("floor1", (-6.2, -3.0, -0.1), (6.2, END, 0), carpet)
    S("ceiling1", (-6.2, -3.0, H1), (6.2, END, H1 + 0.1), plaster)
    S("wall1_l", (-6.4, -3.0, 0), (-6.2, END, H1), plaster)
    S("wall1_r", (6.2, -3.0, 0), (6.4, END, H1), plaster)
    S("wall1_b", (-6.4, -3.2, 0), (6.4, -3.0, H1), plaster)
    for s in (-1, 1):                                     # panelled lower walls
        x = s * 6.2
        a, b = sorted((x, x - s * 0.04))
        S(f"dado{s}", (a, -3.0, 0), (b, END, 1.25), k.wood)
        a, b = sorted((x, x - s * 0.08))
        S(f"dado_rail{s}", (a, -3.0, 1.25), (b, END, 1.32), k.brass, bevel=0.01)
    # coffers
    for i in range(10):
        y = -2.0 + i * 1.95
        S(f"beam1_{i}", (-6.2, y - 0.11, H1 - 0.24), (6.2, y + 0.11, H1), k.wood, bevel=0.015)
        S(f"beam1b_{i}", (-6.2, y - 0.07, H1 - 0.262), (6.2, y + 0.07, H1 - 0.24), k.brass, bevel=0.005)
    for j, x in enumerate((-4.5, -2.75, -1.1, 1.1, 2.75, 4.5)):
        S(f"beam1c_{j}", (x - 0.09, -3.0, H1 - 0.20), (x + 0.09, END, H1 - 0.002), k.wood, bevel=0.012)

    looks = [("g_21", "reels_mix", 3, 1), ("g_777", "reels_777", 1, 0), ("g_88", "reels_777", 4, 2), ("g_13", "reels_mix", 0, 0), ("g_777", "reels_mix", 2, 2), ("g_88", "reels_mix", 5, 1), ("g_21", "reels_777", 0, 2)]
    ya = [1.05 + 0.74 * i for i in range(7)]
    yb = [8.55 + 0.74 * i for i in range(6)]
    for f in (1, -1):
        L = looks if f == 1 else looks[3:] + looks[:3]
        k.row(ctx, -f * 2.17, ya[:1] + ya[2:] if f == 1 else ya, f, L[:1] + L[2:] if f == 1 else L, "set1_machines")
        if f == 1:                                        # the machine of the first shot has real reels that turn
            x, y = -2.17, ya[1]
            put(ctx, k.machine("g_777", "reels_777", 1, 0, hero=True), "slot_machine", (x, y, 0), 90, "set1_machines")
            put(ctx, k.stool(), "stool", (x + 0.70, y, 0), 107, "set1_machines")
            for i, stop in enumerate((0.70, 1.15, 1.62)):
                b = Build()
                x0 = -0.228 + i * 0.154
                b.drum(x0, x0 + 0.148, 0.18, k.art("reel_drum", 0.55, rough=0.3), i / 3 + 0.004, (i + 1) / 3 - 0.004)
                o = put(ctx, b.mesh(f"reel_{i}"), f"reel_{i}", (x - 0.03, y, 1.048), 90, "set1_machines", "free")
                o.rotation_mode = "XYZ"
                q = Keys(o, ctx.frames, f"reel_{i}_spin")
                for fr in range(ctx.frames):
                    t = fr / ctx.fps
                    u = max(0.0, 1 - t / stop)
                    a = -2 * math.pi * (1.0 + 0.55 * i) * u ** 1.35 + (0.10 * math.exp(-9 * (t - stop)) * math.sin(26 * (t - stop)) if t > stop else 0)
                    q.set("rotation_euler", fr, (a, 0, math.pi / 2))
                q.write(1)
        k.row(ctx, -f * 2.17, yb, f, L[2:] + L[:2], "set1_machines")
        k.row(ctx, -f * 2.83, [y for i, y in enumerate(ya) if i in (0, 2, 4)] + yb[1::2], -f, L[1:], "set1_machines")      # the row behind, back to back
        k.row(ctx, -f * 5.72, [0.6 + 0.80 * i for i in range(18) if i not in (7, 8, 9, 16, 17)], f, L, "set1_machines")          # along the wall
    for s in (-1, 1):
        for i, y in enumerate((0.33, 6.18, 7.85, 12.94)):
            k.column(ctx, s * 2.20, y, H1 - 0.27, "set1_room", 0.23, f"denom_{(i * 2 + (s > 0)) % 6}")

    # lit headers over the machines: numbers the whole way down the aisle
    for f in (1, -1):
        for n, (y0, y1) in enumerate(((0.60, 5.80), (8.17, 12.60))):
            b = Build()
            ln = y1 - y0
            b.box((-ln / 2, 0.0, 2.34), (ln / 2, 0.40, 2.98), k.wood, 0.012, 0)
            for z in (2.33, 2.965):
                b.box((-ln / 2 - 0.01, -0.014, z), (ln / 2 + 0.01, 0.414, z + 0.03), k.brass, 0.005, 0)
            for p in (-ln / 2 + 0.4, 0.0, ln / 2 - 0.4):
                b.lathe([(0.016, 2.99), (0.016, H1 - 0.005)], (p, 0.2, 0), k.brass, 10)
                b.lathe([(0.05, H1 - 0.03), (0.05, H1 - 0.005)], (p, 0.2, 0), k.brass, 14)
            pts, x, i = [], -ln / 2 + 0.06, n * 3 + (f > 0)
            kinds = [("bank", 0.34, 0.27), ("meter", 0.545, 0.15), ("denom", 0.26, 0.26), ("jack", 0.60, 0.13)]
            while True:
                kind, hw, hh = kinds[i % 4]
                if x + 2 * hw > ln / 2 - 0.04:
                    break
                c = (x + hw, -0.020, 2.655)
                if kind == "bank":
                    b.card(c, (hw, 0, 0), (0, 0, hh), k.art(f"bank_{(i + n) % 4}", 1.1), 0.02, k.brass)
                elif kind == "meter":
                    b.card(c, (hw, 0, 0), (0, 0, hh), k.art(f"meter_{(i * 2 + n) % 6}", 2.2), 0.02, k.black)
                elif kind == "denom":
                    b.card(c, (hw, 0, 0), (0, 0, hh), k.art(f"denom_{(i + 2 * n) % 6}", 1.1), 0.02, k.brass)
                else:
                    b.card((c[0], c[1], 2.80), (hw, 0, 0), (0, 0, hh), k.art("jackpot", 1.1), 0.02, k.brass)
                    b.card((c[0], c[1], 2.52), (0.46, 0, 0), (0, 0, 0.11), k.art("meter_big", 2.2), 0.02, k.black)
                x += 2 * hw + 0.07
                i += 1
            for i in range(int(ln / 0.13)):
                pts.append(((-ln / 2 + 0.07 + i * 0.13, -0.014, 2.345), (0, -1, 0)))
                pts.append(((-ln / 2 + 0.07 + i * 0.13, -0.014, 2.98), (0, -1, 0)))
            put(ctx, b.mesh("number_header"), "number_header", (-f * 1.99, (y0 + y1) / 2, 0), 90 * f, "set1_room", "solid")
            put(ctx, bulbs(pts, k.warm, k.brass, 0.013).mesh("header_bulbs"), "header_bulbs", (-f * 1.99, (y0 + y1) / 2, 0), 90 * f, "set1_room", "free")

    k.blackjack(ctx, -4.15, 7.05, 90, "set1_tables", 1)
    k.roulette(ctx, 4.05, 7.0, 90, "set1_tables")
    k.roulette(ctx, -3.95, 14.3, 0, "set1_tables")
    k.blackjack(ctx, 3.95, 14.75, 0, "set1_tables", 2)

    # things that make the two sides different
    b = Build()
    b.lathe([(0.26, 0.0), (0.26, 0.02), (0.20, 0.05), (0.05, 0.09), (0.032, 0.14), (0.032, 1.36), (0.05, 1.38), (0.0, 1.44)], (0, 0.09, 0), k.brass, 24)
    b.card((0, -0.005, 0.56), (0.20, 0, 0), (0, 0, 0.267), k.art("limit_0", 0.9), 0.02, k.brass)
    put(ctx, b.mesh("number_wheel_stand"), "number_wheel_stand", (-1.86, 7.02, 0), 0, "set1_tables")
    b = Build()
    b.disc((0, 0, 0), 0.56, 0.05, k.art("roulette_wheel", 0.55, rough=0.3), k.wood)
    b.ring([(0.545, -0.06), (0.60, -0.06), (0.60, 0.03), (0.545, 0.03)], (0, 0, 0), k.brass, 48)
    b.lathe([(0.07, 0.0), (0.07, 0.03), (0.03, 0.06), (0.0, 0.07)], (0, 0, 0), k.brass, 20, "y")
    for i in range(38):
        t = 2 * math.pi * i / 38
        b.lathe([(0.008, 0.0), (0.008, 0.035), (0.0, 0.040)], (0.572 * math.cos(t), -0.028, 0.572 * math.sin(t)), k.brass, 6, "y")
    o = put(ctx, b.mesh("number_wheel"), "number_wheel", (-1.86, 6.99, 1.37), 0, "set1_tables", "free")
    o.rotation_mode = "XYZ"
    q = Keys(o, ctx.frames, "number_wheel_turn")
    for fr in range(ctx.frames):
        q.set("rotation_euler", fr, (0, 0.55 * fr / ctx.fps, 0))
    q.write(1)
    b = Build()                                           # palm pot on the other side
    b.lathe([(0.17, 0.0), (0.21, 0.03), (0.25, 0.20), (0.27, 0.36), (0.285, 0.38), (0.285, 0.42), (0.25, 0.42)], (0, 0, 0), k.brass, 28)
    put(ctx, b.mesh("brass_pot"), "brass_pot", (1.78, 7.0, 0), 0, "set1_tables")
    prop(ctx, "potted_plant_02", 1.78, 7.0, rest=1.2, height=0.95)
    for s, ys in ((-1, (13.35, 14.45, 15.55)), (1, (13.6, 14.9))):        # rope posts before the tables
        b = Build()
        for y in ys:
            b.lathe([(0.15, 0.0), (0.15, 0.015), (0.05, 0.04), (0.022, 0.07), (0.022, 0.90), (0.036, 0.92), (0.036, 0.95), (0.022, 0.97), (0.040, 1.01), (0.0, 1.05)], (0, y - ys[0], 0), k.brass, 20)
        for y0, y1 in zip(ys, ys[1:]):
            b.tube([(0, y0 - ys[0] + (y1 - y0) * i / 14, 0.91 - 0.24 * (1 - (i / 7 - 1) ** 2)) for i in range(15)], 0.020, k.leather, 10)
        put(ctx, b.mesh("rope_posts"), "rope_posts", (s * 1.52, ys[0], 0), 0, "set1_tables")

    # number boards on the walls
    for s in (-1, 1):
        b = Build()
        b.card((0, -0.05, 2.42), (1.18, 0, 0), (0, 0, 0.767), k.art("keno", 1.0), 0.03, k.brass)
        for m in (-1, 1):
            b.card((m * 2.35, -0.05, 2.45), (0.72, 0, 0), (0, 0, 0.20), k.art(f"meter_{1 + (m > 0)}", 2.0), 0.03, k.black)
            b.card((m * 2.35, -0.05, 2.86), (0.72, 0, 0), (0, 0, 0.155), k.art("jackpot", 1.0), 0.03, k.brass)
            b.card((m * 3.55, -0.05, 2.50), (0.36, 0, 0), (0, 0, 0.36), k.art(f"denom_{3 + (m > 0)}", 1.0), 0.03, k.brass)
        put(ctx, b.mesh("number_boards"), "number_boards", (s * 6.2, 7.0, 0), -90 * s, "set1_room", "free")
    b = Build()
    for i, x in enumerate((-5.0, -3.9, 3.9, 5.0)):
        b.card((x, -0.03, 2.35), (0.42, 0, 0), (0, 0, 0.336), k.art(f"bank_{i}", 1.0), 0.03, k.brass)
    for m in (-1, 1):
        b.card((m * 4.45, -0.03, 2.86), (0.75, 0, 0), (0, 0, 0.16), k.art("jackpot", 1.0), 0.03, k.brass)
    put(ctx, b.mesh("number_boards"), "number_boards", (0, END, 0), 0, "set1_room", "free")

    # the wall at the end, with the way into the western room
    ow, oh = 1.70, 2.80
    for n, lo, hi in (("l", (-6.2, 0), (-ow, H1)), ("r", (ow, 0), (6.2, H1)), ("t", (-ow, oh), (ow, H1))):
        S(f"arch_{n}", (lo[0], END, lo[1]), (hi[0], END + 0.5, hi[1]), k.wood)
    S("sill", (-ow, END, -0.05), (ow, END + 0.5, 0.004), k.brass)
    for s in (-1, 1):
        a, b_ = sorted((s * ow, s * (ow + 0.16)))
        S(f"arch_post{s}", (a, END - 0.07, 0), (b_, END, oh), k.brass, bevel=0.012)
    b = Build()
    b.card((0, -0.10, 3.10), (1.44, 0, 0), (0, 0, 0.252), k.art("west_arch", 1.3), 0.06, k.brass)
    put(ctx, b.mesh("west_arch_sign"), "west_arch_sign", (0, END, 0), 0, "set1_room", "free")
    pts = [((s * (ow + 0.08), END - 0.07, 0.15 + i * 0.16), (0, -1, 0)) for s in (-1, 1) for i in range(17)]
    put(ctx, bulbs(pts, k.warm, k.brass, 0.020).mesh("arch_bulbs"), "arch_bulbs", group="set1_room", kind="free")

    # practical light
    b = Build()
    for i, y in enumerate((0.93, 2.88, 4.83, 6.78, 8.73, 10.68, 12.63, 14.55)):
        b.lathe([(0.40, H1 - 0.001), (0.42, H1 - 0.03), (0.40, H1 - 0.07), (0.36, H1 - 0.08)], (0, y, 0), k.brass, 32)
        b.lathe([(0.355, H1 - 0.075), (0.33, H1 - 0.12), (0.22, H1 - 0.165), (0.08, H1 - 0.185), (0.0, H1 - 0.187)], (0, y, 0), k.shade, 32)
        b.lathe([(0.03, H1 - 0.180), (0.03, H1 - 0.195), (0.012, H1 - 0.215), (0.0, H1 - 0.222)], (0, y, 0), k.brass, 12)
        world.bulb(ctx, f"dome_light{i}", (0, y, H1 - 0.42), 52, WARM, 0.25)
    put(ctx, b.mesh("dome_lamps"), "dome_lamps", group="set1_room", kind="free")
    for i, (x, y) in enumerate(((-4.0, 7.0), (4.05, 7.0), (-3.95, 14.3), (3.95, 14.6))):
        prop(ctx, "Chandelier_02", x, y, H1 - 0.85 - 0.0015, rot=30 * i, mount="ceiling", name="chandelier")
        world.bulb(ctx, f"chandelier_light{i}", (x, y, 2.50), 60, WARM, 0.16)
    plates = ["bank_0", "denom_3", "bank_1", "denom_5", "bank_3", "denom_4", "bank_2", "denom_1"]
    for s in (-1, 1):                                     # blade signs that reach out over the aisle
        for i, y in enumerate((2.2, 3.9, 5.55, 8.45, 10.1, 11.8)):
            b = Build()
            n = plates[(i * 2 + (s > 0) * 3) % 8]
            hw = 0.325
            hh = hw * 0.8 if n.startswith("bank") else hw
            b.card((0, -0.03, 2.66), (hw, 0, 0), (0, 0, hh), k.art(n, 1.2), 0.05, k.brass)
            b.card((0, 0.030, 2.66), (-hw, 0, 0), (0, 0, hh), k.art(n, 1.2))
            for z in (2.66 + hh + 0.02,):
                b.tube([(s * 0.52, 0, z), (-s * 0.34, 0, z)], 0.014, k.brass, 10)
                b.lathe([(0.0, -0.022), (0.022, 0.0), (0.0, 0.022)], (-s * 0.36, 0, z), k.brass, 10)
            put(ctx, b.mesh("number_blade"), "number_blade", (s * 1.47, y, 0), 0, "set1_room", "solid")
    for s in (-1, 1):
        for i, y in enumerate((-0.05, 1.9, 3.85, 5.8, 7.75, 9.7, 11.65, 13.6)):
            x = s * 1.92 if i not in (0, 4, 7) else s * 1.3
            spot(ctx, f"downlight{s}_{i}", (s * 1.25, y + 0.9, H1 - 0.03), (x, y + 0.9, 0), 62, WARM, 72)
            world.bulb(ctx, f"side{s}_{i}", (s * 4.6, y + 0.9, 2.95), 20, AMBER, 0.12) if i % 2 == 0 else None
        b = Build()
        for i, y in enumerate((-0.05, 1.9, 3.85, 5.8, 7.75, 9.7, 11.65, 13.6)):
            b.ring([(0.062, H1 - 0.012), (0.085, H1 - 0.012), (0.085, H1 - 0.001), (0.062, H1 - 0.001)], (s * 1.25, y + 0.9, 0), k.brass, 20, "z")
            b.lathe([(0.058, H1 - 0.004), (0.058, H1 - 0.002)], (s * 1.25, y + 0.9, 0), k.shade, 16)
        put(ctx, b.mesh("downlights"), "downlights", group="set1_room", kind="free")
    for s in (-1, 1):                                     # soft glow of the machines themselves
        for y0, y1 in ((0.9, 5.6), (8.4, 12.4)):
            world.area(ctx, f"screen_glow{s}", (s * 1.72, (y0 + y1) / 2, 1.25), (0, (y0 + y1) / 2, 1.05), 26, y1 - y0, (1.0, 0.50, 0.26), 0.9).rotation_euler = (math.radians(90), 0, math.radians(90 * s))
    world.area(ctx, "camera_side_fill", (0.3, -2.4, 2.6), (0, 3.5, 1.1), 55, 1.8, WARM, 0.9)


# ------------------------------------------------------------------ set 2
def front(ctx, k, name, w, h, color, trim, x, y, rot, floors=2, porch=True, seed=1):
    """One building front of a western street: clapboards, lit windows, doors, porch, sign, false front."""
    rng = random.Random(seed)
    b = Build()
    boards = materials.pbr("wood_planks", 1.3, color, 1.0, 0.95)
    edge = materials.pbr("weathered_planks", 1.2, trim, 0.9, 0.95)
    roof = materials.pbr("weathered_brown_planks", 1.3, (0.75, 0.62, 0.52), 1.0, 0.95)
    pane = materials.lamp("window_warm", (1.0, 0.52, 0.18), 0.85)
    cloth = materials.pbr("denmin_fabric_02", 0.6, (1.9, 1.5, 1.05), 0.5)
    fl = h / (floors + 0.62)
    b.box((-w / 2, 0.04, 0), (w / 2, 0.55, h), edge)
    n = int(h / 0.19)
    for i in range(n):                                    # clapboards, each leaning a little
        z0 = i * h / n
        b.add([(-w / 2, 0.005, z0), (w / 2, 0.005, z0), (w / 2, 0.032, z0 + h / n), (-w / 2, 0.032, z0 + h / n), (-w / 2, 0.05, z0), (w / 2, 0.05, z0), (w / 2, 0.05, z0 + h / n), (-w / 2, 0.05, z0 + h / n)], [(0, 1, 2, 3), (4, 5, 1, 0), (1, 5, 6, 2), (4, 0, 3, 7)], boards, grain=0)
    for s in (-1, 1):
        b.box((s * (w / 2 - 0.09) - 0.10, -0.045, 0), (s * (w / 2 - 0.09) + 0.10, 0.06, h), edge, 0.01, 2)

    def window(cx, z, ww, hh, curtain=True):
        b.box((cx - ww / 2, -0.02, z), (cx + ww / 2, 0.04, z + hh), pane)
        for s in (-1, 1):
            b.box((cx + s * ww / 2 - 0.06, -0.075, z - 0.08), (cx + s * ww / 2 + 0.06, 0.03, z + hh + 0.10), edge, 0.008, 2)
            if curtain:
                for q in range(5):                       # folds
                    a = cx + s * (ww / 2 - 0.07 - q * 0.045)
                    b.lathe([(0.026, z + 0.02), (0.022 + 0.004 * (q % 2), z + hh * 0.5), (0.027, z + hh)], (a, -0.030, 0), cloth, 7)
            b.box((cx + s * (ww / 2 + 0.26) - 0.17, -0.055, z - 0.02), (cx + s * (ww / 2 + 0.26) + 0.17, -0.01, z + hh + 0.02), edge, 0.006, 2)        # shutters
            for q in range(int(hh / 0.085)):
                zz = z + 0.03 + q * 0.085
                b.box((cx + s * (ww / 2 + 0.26) - 0.13, -0.072, zz), (cx + s * (ww / 2 + 0.26) + 0.13, -0.050, zz + 0.055), boards, 0, 0)
        b.box((cx - ww / 2 - 0.12, -0.10, z - 0.11), (cx + ww / 2 + 0.12, 0.03, z - 0.05), edge, 0.01)
        b.box((cx - ww / 2 - 0.14, -0.11, z + hh + 0.06), (cx + ww / 2 + 0.14, 0.03, z + hh + 0.16), edge, 0.014)
        b.box((cx - 0.016, -0.062, z), (cx + 0.016, -0.02, z + hh), edge)
        for q in (0.34, 0.67):
            b.box((cx - ww / 2, -0.058, z + hh * q - 0.014), (cx + ww / 2, -0.02, z + hh * q + 0.014), edge)

    base = 0.18
    b.box((-w / 2, -1.45, 0), (w / 2, 0.0, base - 0.03), edge)                        # boardwalk
    for i in range(int(w / 0.19)):
        x0 = -w / 2 + i * w / int(w / 0.19)
        b.box((x0 + 0.004, -1.50, base - 0.03), (x0 + w / int(w / 0.19) - 0.004, 0.0, base - rng.uniform(0, 0.004)), roof, 0.003, 1)
    dw = 0.62                                             # door
    b.box((-dw - 0.10, -0.07, base), (-dw, 0.03, base + 2.22), edge, 0.01, 2)
    b.box((dw, -0.07, base), (dw + 0.10, 0.03, base + 2.22), edge, 0.01, 2)
    b.box((-dw - 0.14, -0.10, base + 2.22), (dw + 0.14, 0.03, base + 2.36), edge, 0.012)
    b.box((-dw, -0.008, base), (dw, 0.03, base + 2.22), pane if name == "saloon" else k.wood)
    for s in (-1, 1):
        a0, a1 = sorted((s * 0.012, s * (dw - 0.02)))
        if name == "saloon":                             # swing doors
            b.box((a0, -0.065, base + 0.50), (a1, -0.030, base + 1.48), edge, 0.008, 2)
            for q in range(9):
                b.box((a0 + 0.07, -0.082, base + 0.58 + q * 0.09), (a1 - 0.07, -0.060, base + 0.64 + q * 0.09), boards, 0.004, 0)
        else:
            b.box((a0, -0.045, base), (a1, -0.008, base + 2.2), edge, 0.008, 2)
            b.box((a0 + 0.08, -0.050, base + 1.15), (a1 - 0.08, -0.044, base + 2.05), pane)
            b.box((a0 + 0.08, -0.058, base + 0.18), (a1 - 0.08, -0.044, base + 0.95), boards, 0.01, 2)
            b.lathe([(0.0, 0.0), (0.022, 0.012), (0.022, 0.03), (0.0, 0.04)], (s * 0.10, -0.045, base + 1.05), k.dull, 10, "y")
    wx = (w / 2 + dw) / 2 + 0.05
    if w > 4.2:
        for s in (-1, 1):
            window(s * wx, base + 0.72, min(1.15, w / 2 - dw - 1.25), 1.30)
    for f in range(1, floors):
        for s in ((-1, 0, 1) if w > 5 else (-0.8, 0.8)):
            window(s * w * 0.31, fl * f + 0.95, 0.82, 1.35)
    if porch:
        z = fl + 0.05
        b.add([(-w / 2 - 0.1, -1.62, z), (w / 2 + 0.1, -1.62, z), (w / 2 + 0.1, 0.0, z + 0.42), (-w / 2 - 0.1, 0.0, z + 0.42), (-w / 2 - 0.1, -1.62, z + 0.05), (w / 2 + 0.1, -1.62, z + 0.05), (w / 2 + 0.1, 0.0, z + 0.47), (-w / 2 - 0.1, 0.0, z + 0.47)],
              [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], roof, grain=1)
        for i in range(int(w / 0.3)):                     # battens
            x0 = -w / 2 + 0.1 + i * 0.3
            b.add([(x0, -1.63, z + 0.05), (x0 + 0.04, -1.63, z + 0.05), (x0 + 0.04, 0, z + 0.47), (x0, 0, z + 0.47), (x0, -1.63, z + 0.075), (x0 + 0.04, -1.63, z + 0.075), (x0 + 0.04, 0, z + 0.495), (x0, 0, z + 0.495)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], edge, grain=1)
        b.box((-w / 2, -1.52, z - 0.16), (w / 2, -1.40, z), edge, 0.01)
        for p in range(4):
            px = -w / 2 + 0.12 + (w - 0.24) * p / 3
            b.box((px - 0.07, -1.53, base), (px + 0.07, -1.39, base + 0.9), edge, 0.014, 2)
            b.lathe([(0.062, base + 0.9), (0.068, base + 0.95), (0.045, base + 1.0), (0.055, base + 1.5), (0.045, z - 0.35), (0.068, z - 0.30), (0.062, z - 0.16)], (px, -1.46, 0), edge, 12)
            for s in (-1, 1):
                if (p, s) not in ((0, -1), (3, 1)):
                    b.tube([(px + s * 0.05, -1.46, z - 0.52), (px + s * 0.16, -1.46, z - 0.33), (px + s * 0.36, -1.46, z - 0.17)], 0.022, edge, 6)
            if p in (0, 2):
                a, c = px + 0.07, px + (w - 0.24) / 3 - 0.07
                for q in (0.35, 0.86):
                    b.box((a, -1.49, base + q), (c, -1.43, base + q + 0.05), edge, 0.008, 0)
                for q in range(int((c - a) / 0.13)):
                    b.lathe([(0.018, base + 0.40), (0.027, base + 0.55), (0.015, base + 0.66), (0.018, base + 0.86)], (a + 0.07 + q * 0.13, -1.46, 0), edge, 7)
    z = h - 0.62 * fl
    b.box((-w / 2 - 0.05, -0.10, h - 0.16), (w / 2 + 0.05, 0.55, h), edge, 0.02, 0)
    b.box((-w / 2 - 0.14, -0.22, h), (w / 2 + 0.14, 0.55, h + 0.12), edge, 0.03, 0)
    for i in range(int(w / 0.55) + 1):
        px = -w / 2 + 0.1 + (w - 0.2) * i / int(w / 0.55)
        b.prism([(-0.19, h - 0.01), (-0.19, h - 0.08), (-0.07, h - 0.36), (0.0, h - 0.40), (0.0, h - 0.01)], px - 0.04, px + 0.04, edge, 0.006)
    sw = min(w * 0.42, 2.3)
    sh = sw * 340 / 1500
    b.card((0, -0.12, h - 0.44 - sh * 0.55), (sw, 0, 0), (0, 0, sh), k.art("front_" + name, 0.35, rough=0.8), 0.06, edge)
    o = put(ctx, b.mesh("front_" + name), "front_" + name, (x, y, 0), rot, "set2_room", "solid")
    R = Matrix.Rotation(math.radians(rot), 3, "Z")
    for s in (-1, 1):                                     # sign lamps and porch light
        p = Vector((x, y, 0)) + R @ Vector((s * sw * 0.55, -1.0, h - 0.1))
        q = Vector((x, y, 0)) + R @ Vector((s * sw * 0.45, 0, h - 0.9))
        spot(ctx, f"sign_light_{name}", p, q, 55, WARM, 110, 0.9, 0.08)
    p = Vector((x, y, 0)) + R @ Vector((0, -1.0, fl - 0.30))
    world.bulb(ctx, f"porch_light_{name}", p, 80, AMBER, 0.10)
    return o


def western(ctx, k):
    S = lambda *a, **q: solid(ctx, *a, group="set2_room", **q)
    y0, y1 = END + 0.5, 34.0
    planks = materials.pbr("wood_floor_worn", 2.2, (0.80, 0.58, 0.42), 1.0, 0.8)
    S("floor2", (-9.2, y0, -0.1), (9.2, y1 + 0.3, 0), planks)
    S("carpet2", (CX - 3.3, y0 + 0.25, 0.0), (CX + 3.3, CY + 3.3, 0.012), k.art("carpet_west", rough=0.95, tile=2.2, bump=0.5, tint=(1.4, 1.35, 1.3)))
    for i, (lo, hi) in enumerate((((-3.38, y0 + 0.17 - CY), (3.38, y0 + 0.25 - CY)), ((-3.38, 3.30), (3.38, 3.38)), ((-3.38, y0 + 0.25 - CY), (-3.30, 3.30)), ((3.30, y0 + 0.25 - CY), (3.38, 3.30)))):
        S(f"carpet_edge{i}", (CX + lo[0], CY + lo[1], 0), (CX + hi[0], CY + hi[1], 0.014), k.dull)
    sky = k.art("sky_dusk", 0.62, rough=1.0, tint=(1, 1, 1.02), dark=True)
    wall = materials.pbr("plaster_grey_04", 3.0, (0.20, 0.19, 0.34), 0.6)
    S("ceiling2", (-9.2, y0, H2 + 0.004), (9.2, y1 + 0.3, H2 + 0.1), wall)
    b = Build()
    ym, yh = (y0 + y1 + 0.3) / 2, (y1 + 0.3 - y0) / 2
    b.card((0, ym, H2), (9.2, 0, 0), (0, -yh, 0), sky)
    b.card((0, y1 + 0.28, H2 / 2), (9.2, 0, 0), (0, 0, H2 / 2), sky)
    b.card((9.18, ym, H2 / 2), (0, -yh, 0), (0, 0, H2 / 2), sky)
    b.card((-9.18, ym, H2 / 2), (0, yh, 0), (0, 0, H2 / 2), sky)
    put(ctx, b.mesh("painted_sky"), "painted_sky", group="set2_room", kind="free")
    S("wall2_l", (-9.4, y0, 0), (-9.2, y1 + 0.3, H2), wall)
    S("wall2_r", (9.2, y0, 0), (9.4, y1 + 0.3, H2), wall)
    S("wall2_b", (-9.4, y1 + 0.3, 0), (9.4, y1 + 0.5, H2), wall)
    S("wall2_f", (-9.4, END + 0.42, H1), (9.4, y0, H2), wall)
    for s in (-1, 1):
        a, b_ = sorted((s * 6.2, s * 9.4))
        S(f"wall2_f{s}", (a, END + 0.42, 0), (b_, y0, H1), wall)
    b = Build()                                           # the way back, seen from this side
    b.card((0, 0.10, 3.5), (-2.3, 0, 0), (0, 0, 0.4025), k.art("west_arch", 0.8), 0.06, k.dull)
    put(ctx, b.mesh("west_arch_sign"), "west_arch_sign", (0, y0, 0), 0, "set2_room", "free")

    beam = materials.pbr("rough_wood", 1.3, (0.52, 0.34, 0.24), 0.9, 0.9)
    b = Build()
    for s in (-1, 1):
        b.box((s * 9.0 - 0.18, y0, H2 - 0.52), (s * 9.0 + 0.18, y1 + 0.3, H2 - 0.01), beam, 0.03, 1)
        b.box((s * 8.86 - 0.05, y0, H2 - 0.60), (s * 8.86 + 0.05, y1 + 0.3, H2 - 0.50), k.dull, 0.01, 1)
        b.box((s * 9.02 - 0.17, y1 - 0.05, 0), (s * 9.02 + 0.17, y1 + 0.29, H2 - 0.5), beam, 0.03, 2)
    b.box((-8.82, y1 - 0.08, H2 - 0.52), (8.82, y1 + 0.28, H2 - 0.01), beam, 0.03, 0)
    b.box((-8.82, y1 - 0.16, H2 - 0.60), (8.82, y1 - 0.05, H2 - 0.50), k.dull, 0.01, 0)
    put(ctx, b.mesh("cornice"), "cornice", group="set2_room", kind="solid")
    for i, y in enumerate((17.9, 21.4, 29.7, 32.3)):
        b = Build()
        for z0, z1 in ((8.55, 8.72), (9.42, 9.59)):
            b.box((-8.8, -0.09, z0), (8.8, 0.09, z1), beam, 0.015, 0)
        for j in range(12):
            a0, a1 = -8.7 + j * 1.45, -8.7 + (j + 1) * 1.45
            za, zb = (8.70, 9.44) if j % 2 == 0 else (9.44, 8.70)
            b.tube([(a0, 0, za), (a1, 0, zb)], 0.045, beam, 6)
            b.box((a0 - 0.05, -0.11, 8.52), (a0 + 0.05, 0.11, 8.75), k.iron, 0.006)
        for x in (-6.2, -3.4, 3.4, 6.2):                  # stage lamps
            b.box((x - 0.02, -0.02, 8.30), (x + 0.02, 0.02, 8.56), k.iron)
            b.lathe([(0.10, 0.16), (0.115, 0.14), (0.115, -0.14), (0.135, -0.19)], (x, 0, 8.20), k.iron, 14)
            b.lathe([(0.098, -0.192), (0.098, -0.180)], (x, 0, 8.20), k.shade, 14)
        put(ctx, b.mesh("roof_truss"), "roof_truss", (0, y, 0), 0, "set2_room", "solid")
    for i, (x, y, z) in enumerate(((-4.3, 29.7, 6.3), (4.6, 29.7, 6.1), (-5.0, 21.4, 6.2), (5.0, 21.4, 6.2))):
        prop(ctx, "lantern_chandelier_01", x, y, z, rot=30 * i, mount="ceiling", name="lantern")
        b = Build()
        b.tube([(x, y, z + 1.25), (x, y, 8.56)], 0.014, k.iron, 6)
        put(ctx, b.mesh("lantern_rod"), "lantern_rod", group="set2_room", kind="free")
        world.bulb(ctx, "lantern_light", (x, y, z + 0.35), 45, AMBER, 0.15)

    front(ctx, k, "saloon", 6.4, 7.5, (0.90, 0.36, 0.24), (0.95, 0.80, 0.58), 8.62, 30.4, -90, 2, True, 2)
    front(ctx, k, "general", 5.6, 6.4, (0.42, 0.66, 0.58), (1.0, 0.86, 0.66), 8.62, 23.9, -90, 2, True, 3)
    front(ctx, k, "bank", 4.6, 5.6, (0.78, 0.62, 0.42), (0.52, 0.34, 0.24), 8.62, 18.7, -90, 1, True, 4)
    front(ctx, k, "hotel", 7.0, 8.0, (0.92, 0.76, 0.50), (0.46, 0.22, 0.16), -4.9, 33.72, 0, 2, True, 5)
    front(ctx, k, "assay", 5.6, 6.0, (0.56, 0.42, 0.34), (0.90, 0.76, 0.56), -8.62, 28.0, 90, 1, True, 6)
    front(ctx, k, "livery", 6.6, 7.2, (0.62, 0.24, 0.16), (0.88, 0.76, 0.60), -8.62, 21.2, 90, 1, True, 7)

    # the mountain with the mine, back right
    rock = materials.pbr("rock_face_03", 2.6, (1.12, 0.74, 0.52), 1.4, 1.0)
    nx, nz = 120, 110
    V, F, U = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz
            x, z = -1.15 + u * 9.0, v * 9.3 * (0.72 + 0.28 * math.sin(u * 2.6 + 0.5))
            p = Vector((x * 0.55, z * 0.45, 3.1))
            r = sum(abs(noise.noise(p * 2 ** o)) / 1.7 ** o for o in range(6))
            ledge = 0.22 * (abs((z * 1.1 + 0.7 * noise.noise(p)) % 1.0 - 0.5) * 2) ** 2
            dep = 0.25 + (1 - v) ** 0.8 * 2.1 + r * 0.95 + ledge
            portal = math.exp(-((x - 4.9) / 1.5) ** 4) * (1 if z < 2.7 else math.exp(-((z - 2.7) / 0.5) ** 2))
            dep = dep * (1 - portal) + 0.22 * portal
            V.append((x, y1 + 0.28 - dep, z))
            U.append((x, z + dep * 0.5))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            F.append((a, a + 1, a + nx + 2, a + nx + 1))
    b = Build()
    b.add(V, F, rock, [[U[a] for a in f] for f in F], True)
    timber = materials.pbr("rough_wood", 1.2, (0.80, 0.56, 0.38), 1.0, 0.95)
    mx, my = 4.9, y1 - 0.15
    b.box((mx - 1.10, my, 0), (mx + 1.10, my + 0.1, 2.5), k.black)
    for d in range(3):
        yy = my - 0.35 - d * 0.55
        for s in (-1, 1):
            b.box((mx + s * 1.12 - 0.12, yy, 0), (mx + s * 1.12 + 0.12, yy + 0.24, 2.35), timber, 0.02, 2)
        b.box((mx - 1.45, yy - 0.02, 2.35), (mx + 1.45, yy + 0.26, 2.62), timber, 0.025, 0)
    for s in (-1, 1):
        b.box((mx + s * 0.35 - 0.03, my - 3.2, 0), (mx + s * 0.35 + 0.03, my, 0.07), k.iron, 0.006, 1)
    for i in range(7):
        b.box((mx - 0.62, my - 3.1 + i * 0.45, 0), (mx + 0.62, my - 2.95 + i * 0.45, 0.035), timber, 0.008, 0)
    b.card((mx, my - 1.50, 2.95), (0.95, 0, 0), (0, 0, 0.323), k.art("mine", 0.3), 0.05, timber)
    put(ctx, b.mesh("mountain"), "mountain", group="set2_room", kind="solid")
    world.bulb(ctx, "mine_light", (mx, my - 0.9, 2.1), 30, AMBER, 0.06)

    # street furniture
    P = lambda *a, **q: prop(ctx, *a, **q)
    for x, y, r in ((6.2, 27.2, 10), (5.55, 27.6, 80), (-5.9, 24.5, 30), (6.3, 20.9, 0), (-6.2, 30.9, 50)):
        P("wine_barrel_01", x, y, rot=r)
    P("Lantern_01", 6.2, 27.2, rest=1.6)
    P("wooden_crate_02", 5.4, 28.6, rot=20)
    P("wooden_crate_01", 5.6, 21.6, rot=-12)
    P("Lantern_01", -5.9, 24.5, rest=1.6)
    P("wooden_crate_02", -5.3, 25.8, rot=-25)
    P("treasure_chest", 2.9, 29.9, rot=15)
    for i, (x, y, h) in enumerate(((-5.2, 29.9, 1.05), (5.95, 31.0, 0.9), (1.3, 30.3, 0.8))):
        P("rock_07", x, y, height=h * 0.6, rot=70 * i)
    for x, y in ((-3.9, 19.6), (3.9, 19.6), (-3.9, 31.2), (4.2, 30.0)):                # lamp posts
        b = Build()
        b.lathe([(0.17, 0.0), (0.17, 0.05), (0.12, 0.10), (0.085, 0.30), (0.10, 0.36), (0.055, 0.44), (0.045, 1.2), (0.060, 1.24), (0.042, 1.30), (0.036, 2.75), (0.06, 2.80), (0.045, 2.86)], (0, 0, 0), k.iron, 16)
        b.lathe([(0.085, 2.86), (0.145, 3.20), (0.150, 3.21)], (0, 0, 0), k.shade, 6, smooth=False)
        b.lathe([(0.17, 3.21), (0.16, 3.25), (0.06, 3.36), (0.02, 3.40), (0.03, 3.43), (0.0, 3.48)], (0, 0, 0), k.iron, 6, smooth=False)
        for s in range(6):
            a = math.pi / 3 * s
            b.tube([(0.088 * math.cos(a), 0.088 * math.sin(a), 2.86), (0.150 * math.cos(a), 0.150 * math.sin(a), 3.21)], 0.007, k.iron, 5)
        put(ctx, b.mesh("lamp_post"), "lamp_post", (x, y, 0), 0, "set2_props")
        world.bulb(ctx, "street_lamp", (x, y, 3.05), 48, AMBER, 0.13).visible_camera = False

    # light: warm from low lamps, dusk blue from above
    world.area(ctx, "dusk_l", (-6.5, 22.8, 8.2), (CX, CY, 5.0), 300, 3.2, (0.42, 0.50, 1.0))
    world.area(ctx, "dusk_back", (4.0, 31.2, 8.2), (CX, CY, 6.5), 260, 3.0, (0.55, 0.50, 1.0))
    world.area(ctx, "sunset_key", (-7.0, 17.6, 6.2), (CX, CY, 5.2), 620, 2.2, (1.0, 0.62, 0.34))
    world.area(ctx, "street_fill", (0, 17.2, 6.4), (0.5, 28.0, 3.0), 420, 4.5, (1.0, 0.74, 0.52), 1.4)
    world.area(ctx, "street_r", (4.4, 24.5, 7.9), (9.0, 27.0, 3.0), 520, 3.0, (1.0, 0.70, 0.46), 5.0)
    world.area(ctx, "street_l", (-4.4, 27.5, 7.9), (-9.0, 25.5, 3.0), 420, 3.0, (1.0, 0.70, 0.46), 5.0)
    world.area(ctx, "street_b", (-1.5, 30.9, 7.9), (-1.5, 34.0, 3.0), 420, 4.5, (1.0, 0.68, 0.44), 2.0)
    for s in (-1, 1):
        world.area(ctx, "mountain_wash", (3.5 + s * 2.2, 29.9, 0.35), (3.5 + s * 2.2, 34, 5.5), 90, 1.0, (1.0, 0.50, 0.24))


# ------------------------------------------------------------------ the tower
def tower(ctx, k):
    core = Build()
    brick = materials.pbr("red_brick", 1.25, (1.0, 0.72, 0.58), 1.6, 1.0, 0.45)
    core.box((-CORE, -CORE, 0), (CORE, CORE, H2), brick, 0.012, 0)
    o = put(ctx, core.mesh("brick_core"), "brick_core", (CX, CY, 0), 0, "tower_brick_core", "solid")
    ctx.named["brick_core"] = o
    b = Build()                                           # old fittings left on the brick
    for z in (3.05, 5.0, 7.2):
        for q in range(4):
            b.M = Matrix.Rotation(math.pi / 2 * q, 4, "Z")
            b.box((-CORE - 0.014, -CORE - 0.014, z), (CORE + 0.0, -CORE - 0.0005, z + 0.085), k.iron, 0.002)
            for s in (-0.38, 0.0, 0.38):
                b.lathe([(0.020, 0.0), (0.020, 0.010), (0.010, 0.016)], (s, -CORE - 0.014, z + 0.042), k.iron, 6, "y", False)
        b.M = Matrix()
    pipe = materials.pbr("rusty_metal_02", 0.8, (0.62, 0.34, 0.26), 0.5, 1.0)
    b.tube([(-CORE - 0.016, 0.34, 0.02), (-CORE - 0.016, 0.34, 8.6)], 0.011, pipe, 8)
    for z in (2.7, 4.1, 5.7, 7.8):
        b.box((-CORE - 0.032, 0.315, z), (-CORE - 0.001, 0.365, z + 0.025), pipe, 0.003)
    put(ctx, b.mesh("core_fittings"), "core_fittings", (CX, CY, 0), 0, "tower_brick_core", "free")

    green = materials.pbr("painted_plaster_wall", 1.6, (0.10, 0.25, 0.20), 0.35, 0.5)
    oxblood = materials.pbr("rosewood_veneer1", 1.2, (0.72, 0.26, 0.18), 0.4, 0.5)
    cream = materials.pbr("white_plaster_02", 1.5, (0.95, 0.76, 0.50), 0.4, 0.55)
    slate = materials.pbr("weathered_planks", 0.9, (0.30, 0.40, 0.42), 1.0, 0.8)
    stud = materials.pbr("plywood", 1.4, (1.15, 0.84, 0.56), 0.6, 0.9)
    gold = k.brass
    face = k.art("clock_face", 1.25, rough=0.5)
    t = Build()
    Q = lambda q: Matrix.Rotation(math.pi / 2 * q, 4, "Z")

    def hoop(half, th, z0, z1, mat, bevel=0.0):
        """Square moulding round the tower: four closed pieces that meet without overlapping."""
        for s in (-1, 1):
            a, c = sorted((s * half, s * (half - th)))
            t.box((-half, a, z0), (half, c, z1), mat, bevel)
            t.box((a, -half + th, z0), (c, half - th, z1), mat, bevel)

    def stage(h, z0, z1, mat, post=0.16):
        for q in range(4):
            t.M = Q(q)
            t.box((-h + post - 0.02, -h + 0.02, z0), (h - post + 0.02, -h + 0.05, z1), mat, 0, 2)              # skin
            n = 5
            for i in range(n):                            # framing behind it, seen in the cutaway
                x = -h + post + 0.06 + (2 * h - 2 * post - 0.12) * i / (n - 1)
                t.box((x - 0.022, -h + 0.052, z0 + 0.05), (x + 0.022, -h + 0.142, z1 - 0.05), stud, 0, 2)
            for z in (z0, z1 - 0.05):
                t.box((-h + post, -h + 0.052, z), (h - post, -h + 0.142, z + 0.05), stud, 0, 0)
            t.box((-h - 0.02, -h - 0.02, z0), (-h + post, -h + post, z1), oxblood, 0.012, 2)                     # corner post
            t.box((-h - 0.045, -h - 0.045, z0), (-h + post + 0.015, -h + post + 0.015, z0 + 0.14), cream, 0.012)
            t.box((-h - 0.045, -h - 0.045, z1 - 0.12), (-h + post + 0.015, -h + post + 0.015, z1), cream, 0.012)
        t.M = Matrix()

    def panel(x0, x1, z0, z1, y, mat, rim, w=0.045):
        t.box((x0, y - 0.012, z0), (x1, y + 0.018, z1), mat, 0.004, 2)
        for lo, hi in (((x0, z0), (x1, z0 + w)), ((x0, z1 - w), (x1, z1)), ((x0, z0 + w), (x0 + w, z1 - w)), ((x1 - w, z0 + w), (x1, z1 - w))):
            t.box((lo[0], y - 0.034, lo[1]), (hi[0], y - 0.010, hi[1]), rim, 0.006)

    lights = []
    # base behind the machines
    h = 1.30
    stage(h, 0.0, 2.24, oxblood)
    hoop(h + 0.04, 0.05, 0.0, 0.16, cream, 0.008)
    for a, z, d, m in ((h + 0.07, 2.24, 0.07, cream), (h + 0.14, 2.31, 0.10, oxblood), (h + 0.20, 2.41, 0.06, cream)):
        hoop(a, a - 0.66, z, z + d, m, 0.012)
    for q in range(4):
        R = Q(q)
        for i in range(19):
            lights.append((R @ Vector((-1.35 + i * 0.15, -h - 0.14, 2.36)), R @ Vector((0, -1, 0))))
    # shaft
    h, z0, z1 = 1.08, 2.47, 5.08
    stage(h, z0, z1, green)
    for q in range(4):
        t.M = Q(q)
        for s in (-1, 1):
            panel(s * 0.66 - 0.18, s * 0.66 + 0.18, 2.72, 4.45, -h, oxblood, gold)
        # tall arched window with warm glass and louvres
        t.box((-0.36, -h - 0.030, 2.66), (0.36, -h + 0.019, 2.74), cream, 0.012)
        for s in (-1, 1):
            t.box((s * 0.33 - 0.035, -h - 0.030, 2.74), (s * 0.33 + 0.035, -h + 0.019, 4.05), cream, 0.01, 2)
        t.box((-0.295, -h - 0.004, 2.74), (0.295, -h + 0.019, 4.05), k.shade)
        n = 12
        arc = [(0.365 * math.cos(math.pi * i / n), 4.05 + 0.365 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        arci = [(0.295 * math.cos(math.pi * i / n), 4.05 + 0.295 * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for i in range(n):
            t.prism([arc[i], arc[i + 1], arci[i + 1], arci[i]], -h - 0.030, -h + 0.019, cream, 0, "y")
        t.prism(arci, -h - 0.004, -h + 0.019, k.shade, 0, "y")
        t.box((-0.045, -h - 0.055, 4.36), (0.045, -h + 0.019, 4.50), gold, 0.01)
        t.box((-0.014, -h - 0.024, 2.74), (0.014, -h - 0.004, 4.33), cream)
        for i in range(5):
            t.box((-0.295, -h - 0.022, 2.98 + i * 0.25), (0.295, -h - 0.004, 3.005 + i * 0.25), cream)
        sg = 0.80
        t.box((-sg - 0.05, -h - 0.075, 4.52), (sg + 0.05, -h + 0.019, 5.00), gold, 0.02)
        c = Vector((0, -h - 0.085, 4.76))
        t.card(c, (sg, 0, 0), (0, 0, sg * 300 / 1400), k.art("tower_sign", 0.9), 0.0095, gold)
        R = Q(q)
        for i in range(14):
            for z in (4.550, 4.970):
                lights.append((R @ Vector((-0.78 + i * 0.12, -h - 0.075, z)), R @ Vector((0, -1, 0))))
    t.M = Matrix()
    for a, z, d, m in ((h + 0.07, 5.08, 0.08, cream), (h + 0.14, 5.16, 0.10, oxblood), (h + 0.20, 5.26, 0.07, cream), (h + 0.10, 5.33, 0.06, oxblood)):
        hoop(a, a - 0.66, z, z + d, m, 0.012)
    # clock stage
    h, z0, z1 = 1.10, 5.39, 7.10
    stage(h, z0, z1, green, 0.13)
    zc = 6.245
    for q in range(4):
        t.M = Q(q)
        t.box((-0.84, -h - 0.030, zc - 0.84), (0.84, -h + 0.019, zc + 0.84), oxblood, 0.012, 2)
        for sx in (-1, 1):                                # scrolled corners
            for sz in (-1, 1):
                t.lathe([(0.060, 0.0), (0.060, 0.018), (0.036, 0.030), (0.036, 0.040), (0.0, 0.050)], (sx * 0.735, -h - 0.030, zc + sz * 0.735), gold, 20, "y")
        t.disc((0, -h - 0.060, zc), 0.735, 0.030, face, gold)
        t.ring([(0.725, 0.0), (0.725, 0.085), (0.755, 0.110), (0.795, 0.085), (0.815, 0.0)], (0, -h - 0.030, zc), gold, 64)
        for ang, ln, w in ((math.radians(-60 - 4), 0.40, 0.034), (math.radians(48), 0.62, 0.022)):      # ten past eight minutes: 10:08
            d, n_ = Vector((math.sin(ang), 0, math.cos(ang))), Vector((math.cos(ang), 0, -math.sin(ang)))
            y = -h - 0.078 if ln < 0.5 else -h - 0.092
            pts = [(-0.14, w * 0.9), (-0.02, w * 0.6), (ln * 0.55, w * 0.8), (ln * 0.72, w * 2.0), (ln * 0.84, w * 0.7), (ln, 0.004)]
            out = [d * a + n_ * c for a, c in pts] + [d * a - n_ * c for a, c in reversed(pts)]
            m = len(out)
            V = [p + Vector((0, y, zc)) for p in out] + [p + Vector((0, y + 0.008, zc)) for p in out]
            t.add(V, [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)], k.black)
        t.lathe([(0.045, 0.0), (0.045, 0.045), (0.02, 0.055), (0.0, 0.058)], (0, -h - 0.060, zc), gold, 18, "y")
        # turned corner column
        t.lathe([(0.085, 5.40), (0.085, 5.50), (0.060, 5.54), (0.070, 5.60), (0.050, 5.66), (0.058, 6.2), (0.048, 6.78), (0.070, 6.84), (0.058, 6.88), (0.085, 6.94), (0.085, 7.09)], (-h - 0.06, -h - 0.06, 0), gold, 20)
    t.M = Matrix()
    for a, z, d, m in ((h + 0.16, 7.10, 0.07, cream), (h + 0.18, 7.17, 0.12, oxblood), (h + 0.27, 7.29, 0.07, cream), (h + 0.32, 7.36, 0.06, oxblood), (h + 0.35, 7.42, 0.03, gold)):
        hoop(a, a - 0.66, z, z + d, m, 0.012)
    for q in range(4):
        t.M = Q(q)
        for i in range(9):                                # brackets under the eaves
            x = -1.16 + i * 0.29
            t.prism([(-h - 0.262, 7.287), (-h - 0.262, 7.24), (-h - 0.23, 7.17), (-h - 0.19, 7.11), (-h - 0.185, 7.287)], x - 0.045, x + 0.045, cream, 0.006)
        R = Q(q)
        for i in range(21):
            lights.append((R @ Vector((-1.35 + i * 0.135, -h - 0.32, 7.39)), R @ Vector((0, -1, 0))))
        # mansard roof: courses of slates
        n = 11
        for i in range(n):
            a, c = i / n, (i + 1) / n
            f = lambda u: 1.36 - 0.52 * (1 - (1 - u) ** 1.7)
            t.slab(f(a) + 0.016, 7.452 + 1.26 * a, f(c) + 0.004, 7.452 + 1.26 * c + 0.012, 0.035, slate)
        for i in range(4):                                # rafters
            x = -0.55 + i * 0.3667
            t.add([(x - 0.02, -1.00, 7.46), (x + 0.02, -1.00, 7.46), (x + 0.02, -0.78, 8.68), (x - 0.02, -0.78, 8.68), (x - 0.02, -0.91, 7.46), (x + 0.02, -0.91, 7.46), (x + 0.02, -0.69, 8.68), (x - 0.02, -0.69, 8.68)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], stud, grain=2)
    t.M = Matrix()
    for a, z, d, m in ((0.90, 8.725, 0.06, cream), (0.94, 8.785, 0.05, gold)):
        hoop(a, a - 0.60, z, z + d, m, 0.010)
    top = 8.835                                           # iron cresting; its points end at exactly 30 feet
    for q in range(4):
        t.M = Q(q)
        t.box((-0.80, -0.845, top + 0.03), (0.80, -0.825, top + 0.045), k.iron)
        t.box((-0.80, -0.845, top + 0.145), (0.80, -0.825, top + 0.16), k.iron)
        for i in range(12):
            x = -0.737 + i * 0.134
            t.lathe([(0.008, top), (0.008, top + 0.17), (0.020, top + 0.19), (0.008, top + 0.205), (0.0, top + 0.245)], (x, -0.835, 0), k.iron, 6)
        t.lathe([(0.040, top), (0.040, top + 0.02), (0.018, top + 0.05), (0.018, top + 0.16), (0.040, top + 0.19), (0.034, top + 0.22), (0.010, top + 0.245), (0.014, top + 0.265), (0.0, TOWER)], (-0.835, -0.835, 0), gold, 12)
    t.M = Matrix()
    s = put(ctx, t.mesh("clock_shell"), "clock_shell", (CX, CY, 0), 0, "tower_shell", "free")
    ctx.named["clock_shell"] = s
    # above the roof the pillar runs on to the ceiling, painted like the sky
    c = Build()
    dusk = materials.pbr("plaster_grey_04", 2.0, (0.16, 0.20, 0.46), 0.5)
    for q in range(4):
        c.M = Q(q)
        c.box((-0.60, -0.60, 8.84), (0.575, -0.575, H2 - 0.004), dusk, 0, 2)
        for zz, o in ((8.84, 0.05), (H2 - 0.16, 0.07), (H2 - 0.08, 0.12)):
            c.box((-0.60 - o, -0.60 - o, zz), (0.60, -0.602, zz + 0.075), gold, 0.008, 0)
    cover = put(ctx, c.mesh("pillar_cover"), "pillar_cover", (CX, CY, 0), 0, "tower_shell", "free")
    lights = [(p, o, i) for i, (p, o) in enumerate(lights)]
    lb = lambda keep: bulbs([q for q in lights if keep(q[0])], k.warm, k.brass, 0.022)
    put(ctx, lb(lambda p: True).mesh("tower_bulbs"), "tower_bulbs", (CX, CY, 0), 0, "tower_shell", "free")

    # the same shell with one corner sliced away
    raw = materials.pbr("plywood", 0.8, (1.25, 0.92, 0.62), 0.5, 0.9)
    x, y = CUT
    cs = cutaway(ctx, s, x, y, 1, 1, raw, "clock_shell_cut", "tower_shell_cut")
    cutaway(ctx, cover, x, y, 1, 1, raw, "pillar_cover_cut", "tower_shell_cut")
    put(ctx, lb(lambda p: p.x > x - CX + 0.03 or p.y > y - CY + 0.03).mesh("tower_bulbs_cut"), "tower_bulbs_cut", (CX, CY, 0), 0, "tower_shell_cut", "free")
    ctx.named["clock_shell_cut"] = cs
    reveal(ctx, k, s, cover, lights, raw)
    spot(ctx, "work_light_low", (CX - 2.35, CY - 1.75, 2.75), (CX - 0.4, CY - 0.5, 5.2), 330, (1.0, 0.84, 0.66), 80, 0.8, 0.10, "tower_cut_light")
    spot(ctx, "work_light_front", (CX - 1.5, CY - 4.6, 7.9), (CX - 0.2, CY - 0.6, 5.6), 760, (1.0, 0.88, 0.72), 52, 0.8, 0.25, "tower_cut_light")

    for i, (px, py, z) in enumerate(((-0.80, 0.72, 3.6), (0.74, -0.80, 3.9), (-0.80, 0.72, 6.1), (0.74, -0.80, 6.0))):      # lights the timber inside
        o = world.bulb(ctx, f"inside_light{i}", (CX + px, CY + py, z), 11, (1.0, 0.78, 0.52), 0.05)
        ctx.collection("lights").objects.unlink(o)
        ctx.collection("tower_cut_light").objects.link(o)

    # fourteen machines: 4 + 3 + 4 + 3
    looks = [("w_49", "reels_west", 0, 0), ("w_1849", "reels_west2", 4, 1), ("w_6", "reels_west", 1, 2), ("w_49", "reels_west2", 3, 1), ("w_6", "reels_west2", 2, 0), ("w_1849", "reels_west", 5, 2)]
    i = 0
    loop = ctx.ep.get("loop")                             # the machine the camera dives into at the end: its reels start to turn
    for q, n in ((0, 4), (1, 3), (2, 4), (3, 3)):
        R = Matrix.Rotation(math.pi / 2 * q, 3, "Z")
        for j in range(n):
            p = R @ Vector(((j - (n - 1) / 2) * 0.74 - 0.03, -1.70, 0))
            if loop and i == 1:
                put(ctx, k.machine(*looks[1], west=True, hero=True), "slot_machine", (CX + p.x, CY + p.y, 0.0125), 0, "tower_machines")
                put(ctx, k.stool(True), "stool", (CX + p.x, CY + p.y - 0.70, 0.0125), 17, "tower_machines")
                for c in range(3):
                    b = Build()
                    x0 = -0.228 + c * 0.154
                    b.drum(x0, x0 + 0.148, 0.18, k.art("reel_drum", 0.55, rough=0.3), c / 3 + 0.004, (c + 1) / 3 - 0.004)
                    o = put(ctx, b.mesh(f"loop_reel_{c}"), f"loop_reel_{c}", (CX + p.x, CY + p.y + 0.03, 1.0605), 0, "tower_machines", "free")
                    o.rotation_mode = "XYZ"
                    K = Keys(o, ctx.frames, f"loop_reel_{c}_spin")
                    w0 = 2 * math.pi * (1.0 + 0.55 * c) * 1.35 / (0.70, 1.15, 1.62)[c]          # as fast as the first frame of the film
                    a = (0.0, 2.1, 4.2)[c]
                    for fr in range(ctx.frames):
                        a += w0 * smooth(loop, loop + 0.8, fr / ctx.fps) / ctx.fps
                        K.set("rotation_euler", fr, (a, 0, 0))
                    K.write(1)
            else:
                k.at(ctx, (CX + p.x, CY + p.y, 0.0125), 90 * q, looks[i % 6], "tower_machines", True, True)
            i += 1
    for q in range(4):                                    # light that the tower itself throws
        p = Q(q) @ Vector((0, -2.1, 2.30))
        spot(ctx, "machine_wash", (CX + p.x * 1.18, CY + p.y * 1.18, 3.5), (CX + p.x * 0.85, CY + p.y * 0.85, 0.9), 70, WARM, 105, 0.9, 0.2)
        p = Q(q) @ Vector((0, -1.75, 2.62))
        spot(ctx, "tower_uplight", (CX + p.x, CY + p.y, 2.62), (CX + p.x * 0.55, CY + p.y * 0.55, 6.0), 90, AMBER, 95, 0.9, 0.12)


def visible(o, first, last, end):
    """Shown only from frame 'first' to frame 'last'."""
    for path in ("hide_render", "hide_viewport"):
        for f, v in [(1, first > 1)] + ([(first, False)] if first > 1 else []) + ([(last + 1, True)] if last < end else []):
            setattr(o, path, v)
            o.keyframe_insert(path, frame=f)


def reveal(ctx, k, shell, cover, lights, raw):
    """The cut travels from the corner of the tower to its final place: every frame has its own exactly sliced shell. Nothing else moves."""
    r = ctx.ep.get("reveal", {"at": 18.0, "seconds": 0.6})
    f0 = round(r["at"] * ctx.fps) + 1
    n = max(1, round(r["seconds"] * ctx.fps))
    for o in ctx.collection("tower_shell").objects:
        visible(o, 1, f0 - 1, ctx.frames)
    for o in ctx.collection("tower_shell_cut").objects:
        visible(o, f0 + n - 1, ctx.frames, ctx.frames)
    far = 1.72
    for i in range(n - 1):
        e = smoother(0, 1, (i + 1) / n)
        x, y = CX - far + (CUT[0] - CX + far) * e, CY - far + (CUT[1] - CY + far) * e
        g = "tower_reveal"
        made = [cutaway(ctx, shell, x, y, 1, 1, raw, f"clock_shell_reveal{i:02d}", g), cutaway(ctx, cover, x, y, 1, 1, raw, f"pillar_cover_reveal{i:02d}", g)]
        m = bulbs([q for q in lights if q[0].x > x - CX + 0.03 or q[0].y > y - CY + 0.03], k.warm, k.brass, 0.022).mesh(f"tower_bulbs_reveal{i:02d}")
        made.append(put(ctx, m, m.name, (CX, CY, 0), 0, g, "free"))
        for o in made:
            visible(o, f0 + i, f0 + i, ctx.frames)


def living_lights(ctx):
    """Small changes all the time: bulbs run, screens breathe, a few machines call for attention, buttons blink."""
    n, fps = ctx.frames, ctx.fps
    for m in list(bpy.data.materials):
        nm = m.name
        if not m.use_nodes or not (nm.startswith(("art_g_", "art_w_", "art_meter", "art_credits", "bulb_warm", "button", "candle", "art_bank", "art_denom", "art_jackpot"))):
            continue
        node = next((q for q in m.node_tree.nodes if q.type in ("EMISSION", "BSDF_PRINCIPLED")), None)
        i = next(a for a, s in enumerate(node.inputs) if s.name in ("Strength", "Emission Strength"))
        base = node.inputs[i].default_value
        if not base:
            continue
        ph = (sum(map(ord, nm)) * 0.37) % 1
        K = Keys(m.node_tree, n, "light_" + nm)
        path = f'nodes["{node.name}"].inputs[{i}].default_value'
        for f in range(n):
            t = f / fps
            if nm.startswith("bulb_warm"):
                u = (t * 0.9 - int(nm[9]) / 3) % 1
                v = 0.55 + 0.75 * math.exp(-((u - 0.5) / 0.20) ** 2)
            elif nm.startswith(("button", "candle")):
                v = 0.55 + 0.75 * smooth(0.35, 0.5, (t * 0.7 + ph) % 1) * (1 - smooth(0.85, 1.0, (t * 0.7 + ph) % 1))
            elif nm.startswith(("art_g_", "art_w_")) and not nm.endswith("_pay"):
                u = (t / 5.5 + ph) % 1
                v = 1 + 0.10 * math.sin(2 * math.pi * (t * 0.35 + ph)) + 0.45 * math.exp(-((u - 0.30) / 0.018) ** 2) + 0.45 * math.exp(-((u - 0.37) / 0.018) ** 2)
            else:
                v = 1 + 0.09 * math.sin(2 * math.pi * (t * 0.5 + ph))
            K.set(path, f, (base * v,))
        K.write(1)
    at = round(ctx.ep.get("reveal", {"at": 18.0})["at"] * fps)     # the work lights come up with the cut
    for o in ctx.collection("tower_cut_light").objects:
        K = Keys(o.data, n, o.name + "_up")
        e = o.data.energy
        for f in range(n):
            K.set("energy", f, (e * (0.30 * smooth(at, at + 20, f) + 0.85 * smooth(at + 0.9 * fps, at + 3.2 * fps, f)),))
        K.write(1)
    # the pillar is the answer: everything round it steps back while it is named
    dim = [o for o in ctx.collection("lights").objects if o.name.startswith(("sunset_key", "dusk_", "street_", "mountain_wash", "sign_light", "porch_light", "lantern_light", "tower_uplight", "mine_light"))]
    for o in dim:
        K, e = Keys(o.data, n, o.name + "_dim"), o.data.energy
        for f in range(n):
            K.set("energy", f, (e * (1 - 0.52 * smooth(at + 2.2 * fps, at + 3.5 * fps, f) * (1 - smooth(at + 5.4 * fps, at + 6.3 * fps, f))),))
        K.write(1)
    m = next(m for m in bpy.data.materials if m.name.startswith("art_sky_dusk"))
    node = next(q for q in m.node_tree.nodes if q.type == "BSDF_PRINCIPLED")
    i = next(a for a, s in enumerate(node.inputs) if s.name == "Emission Strength")
    K, e = Keys(m.node_tree, n, "sky_dim"), node.inputs[i].default_value
    for f in range(n):
        K.set(f'nodes["{node.name}"].inputs[{i}].default_value', f, (e * (1 - 0.45 * smooth(at + 2.2 * fps, at + 3.5 * fps, f)),))
    K.write(1)


# ------------------------------------------------------------------ where the 2D people can stand
def guides(ctx):
    marks = {"A1": (-0.45, 4.0), "A2": (0.45, 5.2), "A3": (-0.50, 8.6), "A4": (0.62, 10.4), "A5": (-0.12, 13.2), "B1": (-3.1, 21.9), "B2": (1.0, 21.2), "B3": (3.1, 22.0), "B4": (-0.9, 20.9), "B5": (-0.78, 21.75)}
    wire = materials.simple("guide", (0.1, 0.8, 0.9), 0.9)
    for n, (x, y) in marks.items():
        me = bpy.data.meshes.new("card_" + n)
        me.from_pydata([(-0.32, 0, 0), (0.32, 0, 0), (0.32, 0, 1.7), (-0.32, 0, 1.7)], [], [(0, 1, 2, 3)])
        me.materials.append(wire)
        o = bpy.data.objects.new("CHAR_" + n, me)
        o.location = (x, y, 0.0)
        o.hide_render = True
        o.display_type = "WIRE"
        ctx.collection("character_guides").objects.link(o)
        ctx.marks["CHAR_" + n] = (x, y, 0.0)


# ------------------------------------------------------------------ rules of this brief
def checks(ctx, rule):
    C = lambda n: list(bpy.data.collections[n].objects) if n in bpy.data.collections else []
    span = lambda o: [[f((o.matrix_world @ v.co)[i] for v in o.data.vertices) for f in (min, max)] for i in range(3)]
    sc = bpy.context.scene
    r = sc.render
    rule("format: 1080 x 1920 shape, 30 fps, 25 s", abs(r.resolution_x / r.resolution_y - 9 / 16) < 0.004 and r.fps == 30 and ctx.frames == 750, [ctx.frames, r.fps], [750, 30])
    n = [o for o in C("tower_machines") if o.name.startswith("slot_machine")]
    rule("machines round the pillar", len(n) == 14, len(n), 14)
    shell = span(ctx.named["clock_shell"])
    rule("tower height (m)", abs(shell[2][1] - TOWER) < 0.005 and abs(shell[2][0]) < 0.001, round(shell[2][1] - shell[2][0], 3), "9.144 (30 ft)")
    from ut.qa import _tree
    hit = _tree(ctx.named["clock_shell"]).overlap(_tree(ctx.named["brick_core"])) + _tree(ctx.named["clock_shell_cut"]).overlap(_tree(ctx.named["brick_core"]))
    rule("brick core and shell are separate and do not touch", not hit, len(hit), 0)
    gone = [v.co for v in ctx.named["clock_shell_cut"].data.vertices if v.co.x < CUT[0] - CX - 0.001 and v.co.y < CUT[1] - CY - 0.001]
    rule("cutaway corner is empty", not gone, len(gone), 0)
    words = ("clock", "watch", "hourglass")
    one = [o.name for c in bpy.data.collections if c.name.startswith("set1") for o in c.objects] + [p["obj"].name for p in ctx.props if p["obj"].matrix_world.translation.y < END]
    bad = [n for n in one if any(w in n.lower() for w in words)]
    rule("set 1: no clocks", not bad, len(bad), 0, bad)
    suns = [o.name for o in bpy.data.objects if o.type == "LIGHT" and o.data.type == "SUN"]
    w = sc.world.node_tree.nodes["Background"]
    rule("no daylight: no sun, no sky picture, no windows in set 1", not suns and not w.inputs[0].is_linked and w.inputs[1].default_value <= 0.05 and not any("window" in n for n in one), len(suns), 0)
    low, who = 9.0, []
    for o in [p["obj"] for p in ctx.props] + ctx.solids:
        for v in o.data.vertices:
            q = o.matrix_world @ v.co
            if 0.3 < q.y < END + 2.5 and 0.03 < q.z < 2.2 and abs(q.x) < low:
                low = abs(q.x)
                who = [o.name]
    rule("aisle clear width (m)", low * 2 >= 2 * AISLE, round(low * 2, 2), f">= {2 * AISLE}", who)
    close = []
    for n, p in ctx.marks.items():
        if n.startswith("CHAR_"):
            for o in [q["obj"] for q in ctx.props]:
                s = span(o) if (o.matrix_world.translation - Vector(p)).length < 3 else None
                if s and s[2][0] < 1.7 and s[0][0] < p[0] + 0.32 and s[0][1] > p[0] - 0.32 and s[1][0] < p[1] + 0.25 and s[1][1] > p[1] - 0.25:
                    close.append(f"{n} {o.name}")
    rule("places for people are free", not close, len(close), 0, close)
    pics = [m.name for m in bpy.data.materials if m.name.startswith("art_")]
    rule("number graphics in use", len(pics) >= 30, len(pics), ">= 30")
