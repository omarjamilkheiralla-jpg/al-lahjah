"""Sets for "Seeing Dad" (mole scale: a mole is about 2 units tall). Each set returns nothing; it adds objects and lights to the current scene."""
import bpy, math, random, numpy as np
from mathutils import Vector
import mole_lib as M
from mole_lib import mat, tex_mat, sphere, cone, torus, empty, parent

def box(name, size, loc, m, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.name = name; o.scale = size
    if m: o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL"); bv.width = bevel; bv.segments = 3
    return o
def cyl(name, r, h, loc, m, rot=(0, 0, 0), v=32):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=v); o = bpy.context.object; o.name = name; bpy.ops.object.shade_smooth()
    if m: o.data.materials.append(m)
    return o
def plane(name, size, loc, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    if m: o.data.materials.append(m)
    return o
def area(loc, energy, size, color, target=None, name="L"):
    bpy.ops.object.light_add(type="AREA", location=loc); l = bpy.context.object; l.name = name; l.data.energy = energy; l.data.size = size; l.data.color = color
    if target:
        t = bpy.data.objects.new(name + "_t", None); bpy.context.collection.objects.link(t); t.location = target; c = l.constraints.new("TRACK_TO"); c.target = t; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    return l
def point(loc, energy, color, radius=0.15, name="P"):
    bpy.ops.object.light_add(type="POINT", location=loc); l = bpy.context.object; l.name = name; l.data.energy = energy; l.data.color = color; l.data.shadow_soft_size = radius; return l
def world(hdri=None, strength=1.0, color=(0.02, 0.02, 0.03), rot=0.0):
    sc = bpy.context.scene; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes["Background"]
    if hdri:
        env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(M.LIB + f"hdri/{hdri}_2k.hdr"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs[2].default_value[2] = math.radians(rot); tc = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(tc.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0]); nt.links.new(env.outputs[0], bg.inputs[0])
    else: bg.inputs[0].default_value = (*color, 1)
    bg.inputs[1].default_value = strength
def page_image():
    """procedural book page: grey 'text' lines on cream paper"""
    img = bpy.data.images.new("page", 512, 512); rng = np.random.default_rng(2); a = np.ones((512, 512, 4), dtype=np.float32); a[..., 0] = 0.96; a[..., 1] = 0.93; a[..., 2] = 0.84
    for y in range(60, 460, 22):
        x = 50
        while x < 450:
            w = int(rng.integers(14, 60)); a[y:y + 7, x:min(x + w, 450), :3] = 0.25; x += w + 10
    a[40:200, 200:312] = (0.7, 0.55, 0.4, 1)  # little picture block
    img.pixels = a.ravel().tolist(); return img
def paper_mat(name="paper"):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; t = nt.nodes.new("ShaderNodeTexImage"); t.image = page_image(); nt.links.new(t.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"]); nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.8; return m
def lamp(loc, name="Lamp", intensity=260, color=(1.0, 0.62, 0.3)):
    glass = mat(name + "_glass", (1, 0.9, 0.7), 0.03, transmission=1.0); flame = mat(name + "_flame", (1, 0.6, 0.2), 0.5, emit=(1.0, 0.55, 0.15), emit_strength=40)
    brass = mat(name + "_brass", (0.8, 0.55, 0.2), 0.25, metal=1.0)
    cyl(name + "_base", 0.28, 0.12, (loc[0], loc[1], loc[2] + 0.06), brass); sphere(name + "_bulb", 0.3, (loc[0], loc[1], loc[2] + 0.5), (1, 1, 1.15), glass, 24)
    sphere(name + "_flame", 0.09, (loc[0], loc[1], loc[2] + 0.45), (0.7, 0.7, 1.4), flame, 12); cyl(name + "_top", 0.14, 0.1, (loc[0], loc[1], loc[2] + 0.88), brass)
    return point((loc[0], loc[1], loc[2] + 0.5), intensity, color, 0.12, name + "_light")
def coins_tin(loc, count=12, name="Tin"):
    tin = mat(name + "_tin", (0.55, 0.57, 0.6), 0.3, metal=1.0); gold = mat(name + "_gold", (1.0, 0.78, 0.25), 0.18, metal=1.0)
    t = cyl(name + "_body", 0.5, 0.7, (loc[0], loc[1], loc[2] + 0.35), tin); rng = random.Random(3)
    for i in range(count):
        a = rng.random() * math.tau; r = rng.random() * 0.3; c = cyl(f"{name}_coin{i}", 0.09, 0.025, (loc[0] + math.cos(a) * r, loc[1] + math.sin(a) * r, loc[2] + 0.7 + i * 0.02), gold, rot=(rng.random() * 0.5, rng.random() * 0.5, 0), v=24)
    return t
def book(loc, rot_z=0.0, open_=True, name="Book"):
    cover = mat(name + "_cover", (0.55, 0.12, 0.1), 0.7); pm = paper_mat(name + "_pages")
    box(name + "_c", (1.5, 1.05, 0.06), loc, cover, (0, 0, rot_z))
    box(name + "_p", (1.35, 0.95, 0.07), (loc[0], loc[1], loc[2] + 0.07), pm, (0, 0, rot_z))
def bookshelf(loc, rot_z=0.0, name="Shelf"):
    wd = tex_mat(name + "_wd", "dark_wood", (0.4, 0.4, 0.4), rough=0.7); rng = random.Random(9)
    for j in range(3):
        box(f"{name}_pl{j}", (4.2, 0.9, 0.12), (loc[0], loc[1], loc[2] + j * 1.1), wd, (0, 0, rot_z))
        x = -1.9
        while x < 1.9:
            w = rng.uniform(0.12, 0.22); h = rng.uniform(0.55, 0.9); col = (rng.uniform(0.15, 0.7), rng.uniform(0.08, 0.4), rng.uniform(0.05, 0.3))
            box(f"{name}_bk{j}_{x:.1f}", (w, 0.55, h), (loc[0] + x, loc[1], loc[2] + 0.06 + h / 2 + j * 1.1), mat("bk", col, 0.7), (0, 0, rot_z)); x += w + 0.02

def burrow():
    """cosy underground home, lamp-lit. Floor at z=0, dome interior around origin, open toward -Y (camera side)."""
    world(color=(0.05, 0.035, 0.03), strength=1.0)
    plane("floor", 40, (0, 0, 0), tex_mat("floor", "brown_mud_02", (0.25, 0.25, 0.25), rough=0.9))
    dome = sphere("dome", 16, (0, 4, 3), (1.1, 1.0, 0.7), tex_mat("dome", "brown_mud_leaves_01", (0.18, 0.18, 0.18), rough=0.95), 64); dome.scale = (-1.1, -1.0, 0.7)  # inverted: seen from inside
    rug = cyl("rug", 3.2, 0.04, (0, -1.0, 0.03), tex_mat("rug", "fabric_pattern_07", (0.5, 0.5, 0.5), tint=(0.5, 0.15, 0.12), rough=0.95), v=48)
    wd = tex_mat("tablewood", "dark_wood", (0.35, 0.35, 0.35), rough=0.65)
    box("table_top", (4.6, 2.6, 0.18), (3.4, 2.0, 1.45), wd, bevel=0.03)
    for sx in (-1, 1):
        for sy in (-1, 1): box(f"leg{sx}{sy}", (0.22, 0.22, 1.4), (3.4 + sx * 2.1, 2.0 + sy * 1.1, 0.72), wd)
    lamp((3.9, 2.4, 1.54), "Lamp", 1200)
    coins_tin((2.4, 1.7, 1.54), 10)
    bookshelf((-4.4, 5.2, 0.9), math.radians(10))
    bed_m = tex_mat("bed", "fabric_pattern_07", (0.7, 0.7, 0.7), tint=(0.25, 0.38, 0.5), rough=0.95)
    box("bed_base", (3.0, 1.9, 0.5), (-4.2, 1.2, 0.3), wd, bevel=0.04); b = sphere("blanket", 1.0, (-4.2, 1.2, 0.75), (1.55, 0.95, 0.32), bed_m, 32); sphere("pillow", 0.5, (-5.2, 1.2, 0.95), (1.0, 0.8, 0.5), mat("pillow", (0.85, 0.8, 0.7), 0.9), 24)
    point((-1, -4, 4), 120, (0.7, 0.5, 0.35), 1.0, "bounce")

def shop():
    """glasses shop interior, daytime window light, wooden counter; open toward -Y."""
    world(color=(0.03, 0.03, 0.04), strength=1.0)
    plane("floor", 40, (0, 0, 0), tex_mat("floor", "brown_planks_03", (0.3, 0.3, 0.3), rough=0.6))
    wall = tex_mat("wall", "clay_plaster", (0.35, 0.35, 0.35), tint=(0.85, 0.75, 0.6), rough=0.9)
    box("backwall", (22, 0.4, 9), (0, 9, 4.5), wall); box("leftwall", (0.4, 14, 9), (-10, 3, 4.5), wall); box("rightwall", (0.4, 14, 9), (10, 3, 4.5), wall)
    wd = tex_mat("counterwood", "dark_wood", (0.35, 0.35, 0.35), rough=0.6)
    box("counter", (10, 2.2, 2.3), (0, 3.4, 1.15), wd, bevel=0.05); box("counter_top", (10.4, 2.6, 0.18), (0, 3.4, 2.35), tex_mat("ctop", "brown_planks_03", (0.3, 0.3, 0.3), rough=0.5), bevel=0.03)
    bookshelf((0, 8.3, 2.6), 0)   # shelves behind with 'boxes'
    gold = mat("gl_gold", (0.9, 0.7, 0.28), 0.18, metal=1.0); velvet = mat("velvet", (0.35, 0.05, 0.12), 0.95)
    cush = sphere("cushion", 0.9, (-3.2, 3.0, 2.55), (1.2, 0.8, 0.28), velvet, 32)
    for s in (-1, 1): torus(f"disp_rim{s}", 0.2, 0.017, (-3.2 + s * 0.28, 2.6, 2.95), (math.radians(90), 0, 0), gold, seg=40)
    cyl("disp_bridge", 0.012, 0.1, (-3.2, 2.6, 2.97), gold, rot=(0, math.radians(90), 0), v=8)
    win = mat("winlight", (1, 1, 1), 0.2, emit=(0.85, 0.92, 1.0), emit_strength=6); plane("window", 6, (-9.7, 3, 4.5), win, rot=(0, math.radians(90), 0))
    area((-8.5, 1.0, 5.0), 2400, 6, (0.8, 0.9, 1.0), (0, 3.4, 2.0), "windowlight")
    lamp((3.6, 3.2, 2.45), "ShopLamp", 300)
    area((2, -6, 5), 500, 6, (1, 0.85, 0.65), (0, 3.4, 2.0), "fill")
