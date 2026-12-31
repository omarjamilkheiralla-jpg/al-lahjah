"""An antique shop in the late afternoon. One room in real metres: +X along the counter, +Y the back wall, the camera walks at -Y."""
import random
from ut import materials, world
from ut.assets import prop, stock

BACK, H = 2.0, 3.0
TOP = 0.92                       # height of the counter
X0, X1 = -2.35, 0.90             # the counter's ends


def build(ctx):
    rng = random.Random(11)

    def P(*a, **k):
        return prop(ctx, *a, **k)

    floor = materials.pbr("brown_planks_05", 1.6, (0.95, 0.78, 0.62), 0.9, 0.8)
    wall = materials.pbr("painted_plaster_wall", 2.2, (0.50, 0.74, 0.68), 0.7)
    wood = materials.pbr("dark_wood", 1.2, (1.30, 0.95, 0.72), 0.6, 0.8)
    old = materials.pbr("wood_cabinet_worn_long", 1.1, (0.95, 0.72, 0.55), 0.8, 0.75)
    ceil = materials.pbr("beige_wall_001", 2.5, (0.9, 0.85, 0.78), 0.5)
    gold = materials.simple("gilt", (0.62, 0.38, 0.12), 0.36, 0.9, 0.35)
    brass = materials.simple("brass", (0.72, 0.47, 0.17), 0.24, 1.0, 0.25, 0.015)

    # -- shell of the room
    world.box(ctx, "floor", (-6.5, -5.2, -0.1), (4.8, BACK + 0.2, 0), floor)
    w1, w2 = (-3.22, -1.84, 1.05, 2.45), (0.25, 1.65, 0.80, 2.45)
    world.wall_with_window(ctx, "back_l", -6.5, -0.8, BACK, H, w1, wall)
    world.wall_with_window(ctx, "back_r", -0.8, 4.8, BACK, H, w2, wall)
    for i, w in enumerate((w1, w2)):
        world.window(ctx, w, BACK, wood)
    world.trim(ctx, -6.5, w2[0] - 0.09, BACK, H, wood)
    world.trim(ctx, w2[1] + 0.09, 4.8, BACK, H, wood)
    world.box(ctx, "under_window", (w2[0] - 0.09, BACK - 0.03, 0), (w2[1] + 0.09, BACK, w2[2] - 0.12), wood, 0.006)
    world.box(ctx, "side_l", (-6.7, -5.2, 0), (-6.5, BACK, H), wall)
    world.box(ctx, "side_r", (4.8, -5.2, 0), (5.0, BACK, H), wall)
    world.box(ctx, "front", (-6.5, -5.4, 0), (4.8, -5.2, H), wall)
    world.box(ctx, "ceiling", (-6.5, -5.2, H), (4.8, BACK, H + 0.1), ceil)
    for i in range(8):
        x = -5.9 + i * 1.45
        world.box(ctx, f"beam{i}", (x, -5.2, H - 0.15), (x + 0.12, BACK - 0.1, H), wood, 0.01)

    # -- the counter: panelled front, thick worn top, brass edge
    body = world.box(ctx, "counter_body", (X0 + 0.05, -0.28, 0.0), (X1 - 0.05, 0.30, TOP - 0.05), old)
    top = world.box(ctx, "counter_top", (X0, -0.36, TOP - 0.05), (X1, 0.36, TOP), old, 0.008)
    foot = world.box(ctx, "counter_foot", (X0 + 0.03, -0.31, 0), (X1 - 0.03, 0.32, 0.10), wood, 0.008)
    for i in range(6):
        x = X0 + 0.05 + (X1 - X0 - 0.16) * i / 5
        world.box(ctx, f"counter_post{i}", (x, -0.305, 0.10), (x + 0.06, -0.28, TOP - 0.05), wood, 0.005)
    world.box(ctx, "counter_moulding", (X0 + 0.02, -0.335, TOP - 0.085), (X1 - 0.02, -0.28, TOP - 0.05), wood, 0.008)
    world.box(ctx, "counter_strip", (X0 + 0.02, -0.366, TOP - 0.040), (X1 - 0.02, -0.360, TOP - 0.012), brass, 0.002)
    ctx.named.update(counter_top=top, counter_body=body, counter_foot=foot)

    # -- on the counter, behind the lane where the apple rolls
    on = lambda a, x, y, **k: P(a, x, y, rest=TOP + 0.9, **k)
    on("CashRegister_01", -2.02, 0.03, height=0.46, rot=8)
    on("vintage_oil_lamp", -1.58, 0.17, height=0.46)
    on("brass_goblets", -1.25, 0.13, rot=4)
    on("book_encyclopedia_set_01", -0.76, 0.19, height=0.23)
    on("horse_statue_01", -0.40, 0.14, rot=25)
    on("alarm_clock_01", -0.18, 0.20, rot=-14)
    on("antique_ceramic_vase_01", 0.08, 0.17, height=0.40)
    on("Camera_01", 0.38, 0.10, rot=20)
    on("wooden_candlestick", 0.56, 0.20, height=0.30)
    on("carved_wooden_elephant", 0.74, 0.15, height=0.13, rot=-20)
    ctx.named["apple"] = on("food_apple_01", -1.66, -0.20, name="apple")
    ctx.named["vase"] = on("brass_vase_03", 0.79, -0.20, name="vase")

    # -- back wall, left to right
    y = BACK - 0.035
    P("vintage_cabinet_01", -4.45, y - 0.36)
    P("ClassicConsole_01", -2.45, y - 0.44)
    for a, x, h in (("potted_plant_04", -2.95, 0.34), ("wooden_candlestick", -2.62, 0.30), ("marble_bust_01", -2.28, 0.46), ("ceramic_vase_03", -1.93, 0.38)):
        P(a, x, y - 0.43, rest=1.5, height=h)
    goods = [("ceramic_vase_01", 0.32, 0), ("book_encyclopedia_set_01", 0.23, 0), ("alarm_clock_01", 0.17, 0), ("ceramic_vase_02", 0.30, 0), ("mantel_clock_01", 0.26, 0), ("jug_01", 0.26, 0), ("brass_vase_02", 0.26, 0), ("vintage_binocular", 0.14, 0), ("ceramic_vase_04", 0.30, 0),
             ("carved_wooden_elephant", 0.12, 0), ("Camera_01", 0.18, 0), ("wooden_bowl_01", 0.10, 0), ("brass_vase_04", 0.24, 0), ("horse_statue_01", 0.22, 0), ("Lantern_01", 0.27, 0), ("bronze_whale_statue", 0.16, 0), ("brass_vase_01", 0.30, 0), ("ceramic_vase_03", 0.30, 0), ("wooden_lantern_01", 0.28, 0)]
    a = P("Shelf_01", -1.09, y - 0.16)
    P("vintage_grandfather_clock_01", -0.23, y - 0.25)
    b = P("wooden_bookshelf_worn", 2.62, y - 0.33)
    ctx.log("boards", stock(ctx, a, goods, rng), stock(ctx, b, goods, rng))
    world.painting(ctx, "art1", -3.42, y, 2.05, 0.34, 0.46, "lilienstein", gold, (0.30, 0.40, 0.42, 0.62))
    P("ornate_mirror_01", 3.75, y, 1.35, mount="wall")

    # -- on the floor: what the last seconds look at
    P("treasure_chest", 1.36, 1.30, rot=-6)
    P("ArmChair_01", 2.45, 0.70, rot=-55)
    P("wooden_crate_01", 0.44, 1.02, rot=12)
    P("jug_01", 0.40, 1.02, rest=0.9, rot=40)
    P("spinning_wheel_01", 3.35, 0.35, rot=30)
    P("vintage_suitcase", 4.1, -0.7, rot=80, height=0.55)

    # -- near the lens: they slide past and give the room its depth
    P("chinese_stool", -1.28, -0.86, rot=10)
    P("wooden_candlestick", -1.28, -0.86, rest=1.0, height=0.42)
    P("small_wooden_table_01", 0.05, -0.80, height=0.62)
    P("potted_plant_02", -0.10, -0.82, rest=1.6, height=0.30)
    P("ceramic_vase_02", 0.24, -0.80, rest=1.6, height=0.26)

    # -- light: low sun through real glassless windows, the street outside, warm lamps inside
    world.sky(ctx, "wide_street_01", 1.5, 200)
    world.sun(ctx, (0.30, -1.0, -0.56), 11.0, (1.0, 0.78, 0.52), 0.8)
    for i, w in enumerate((w1, w2)):
        x = (w[0] + w[1]) / 2
        world.area(ctx, f"sky_glow{i}", (x, BACK + 0.35, 1.8), (x + 0.4, -1.5, 0.7), 60, 1.3, (0.78, 0.89, 1.0), 1.4)
    world.area(ctx, "shop_front", (-0.6, -4.6, 2.5), (0.0, 0.2, 0.9), 150, 3.4, (1.0, 0.90, 0.78), 1.3)
    world.area(ctx, "lamp_warm", (-1.3, 0.9, 2.75), (-0.8, 0.0, 0.9), 34, 0.6, (1.0, 0.70, 0.40))
    world.dust(ctx, (-2.6, -0.9, 0.2), (2.4, 1.7, 2.4), 900)
