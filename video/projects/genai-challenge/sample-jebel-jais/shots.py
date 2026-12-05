"""Seven photoreal frames of a Jebel Jais-style mountain (Blender 5, Cycles, Poly Haven CC0 sky/rock textures).
Run: python shots.py <library_dir> <out_dir> [shot numbers]   (needs pip install bpy numpy)"""
import bpy, sys, os, math, numpy as np, random
from mathutils import Vector
LIB = sys.argv[1].rstrip("/") + "/"; OUT = sys.argv[2].rstrip("/") + "/"; ONLY = [int(a) for a in sys.argv[3:]] or list(range(1, 8))
# name, hdri, hdri_rot_deg, cam, target, lens, sun_energy, sun_dir(az,el), exposure
SHOTS = {
 1: dict(h="moonless_golf", rot=120, cam=(0, -140, 3), tgt=(0, 0, 26), lens=28, sun=0.0, ev=1.6, extra=None),
 2: dict(h="kiara_1_dawn", rot=40, cam=(-36, -120, 14), tgt=(0, 0, 40), lens=32, sun=1.2, sunr=(75, 200), ev=0.2, extra=None),
 3: dict(h="spruit_sunrise", rot=250, cam=(22, -52, 66), tgt=(0, 0, 70), lens=30, sun=5.0, sunr=(84, 250), ev=0.0, extra=None),
 4: dict(h="spruit_sunrise", rot=285, cam=(-18, -30, 74), tgt=(0, 6, 72), lens=40, sun=6.0, sunr=(86, 285), ev=-0.3, extra=None),
 5: dict(h="kiara_1_dawn", rot=70, cam=(-70, -8, 70), tgt=(60, 4, 50), lens=26, sun=3.0, sunr=(80, 250), ev=0.0, extra="cable"),
 6: dict(h="kiara_1_dawn", rot=200, cam=(70, -70, 88), tgt=(-30, 160, 12), lens=24, sun=2.5, sunr=(78, 210), ev=0.1, extra=None),
 7: dict(h="autumn_field_puresky", rot=10, cam=(0, -150, 130), tgt=(0, 100, 10), lens=22, sun=3.5, sunr=(70, 60), ev=0.0, extra=None),
}
def terrain(seed=3, N=260, size=520):
    rng = np.random.default_rng(seed)
    def fbm(oct=6, base=3, pers=0.5):
        out = np.zeros((N, N)); amp = 1.0; fr = base
        for _ in range(oct):
            g = rng.random((int(fr) + 2, int(fr) + 2)); xs = np.linspace(0, fr, N); i = xs.astype(int); f = xs - i; f = f * f * (3 - 2 * f)
            a = g[i][:, i] * (1 - f)[None, :] * (1 - f)[:, None] + g[i + 1][:, i] * (1 - f)[None, :] * f[:, None] + g[i][:, i + 1] * f[None, :] * (1 - f)[:, None] + g[i + 1][:, i + 1] * f[None, :] * f[:, None]
            out += amp * a; amp *= pers; fr *= 2
        return out / out.max()
    x = np.linspace(-1, 1, N); X, Y = np.meshgrid(x, x); R = np.hypot(X, Y)
    n1 = fbm(); n2 = 1 - np.abs(fbm(5, 4) * 2 - 1)
    peak = np.exp(-(R / 0.42) ** 2) * (60 + 38 * n2) + np.exp(-(np.hypot(X + 0.55, Y - 0.35) / 0.3) ** 2) * (35 * n2)
    dunes = (1 - np.exp(-(R / 0.5) ** 2)) * (3 + 5 * n1) + 1.5 * np.sin(X * 22 + n1 * 5)
    Z = peak + dunes + 4 * n1
    return X * size / 2, Y * size / 2, Z
def build(extra):
    X, Y, Z = terrain(); N = X.shape[0]
    verts = [(X[i, j], Y[i, j], Z[i, j]) for i in range(N) for j in range(N)]
    faces = [(i * N + j, i * N + j + 1, (i + 1) * N + j + 1, (i + 1) * N + j) for i in range(N - 1) for j in range(N - 1)]
    me = bpy.data.meshes.new("t"); me.from_pydata(verts, [], faces); me.update(); ob = bpy.data.objects.new("terrain", me); bpy.context.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    m = bpy.data.materials.new("m"); m.use_nodes = True; nt = m.node_tree; nd = nt.nodes; b = nd["Principled BSDF"]
    def img(name, cs):
        t = nd.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(LIB + f"textures/{name}_1k.jpg"); t.image.colorspace_settings.name = cs; mp = nd.new("ShaderNodeMapping"); mp.inputs[3].default_value = (0.09,) * 3
        tc = nd.new("ShaderNodeTexCoord"); nt.links.new(tc.outputs[3], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0]); return t
    rock = img("aerial_rocks_02_diff", "sRGB"); sand = img("aerial_sand_diff", "sRGB"); nor = img("aerial_rocks_02_nor", "Non-Color")
    nm = nd.new("ShaderNodeNormalMap"); nm.inputs[0].default_value = 0.8; nt.links.new(nor.outputs[0], nm.inputs[1]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    geo = nd.new("ShaderNodeNewGeometry"); sep = nd.new("ShaderNodeSeparateXYZ"); nt.links.new(geo.outputs[0], sep.inputs[0])
    ramp = nd.new("ShaderNodeMapRange"); ramp.inputs[1].default_value = 4; ramp.inputs[2].default_value = 30; nt.links.new(sep.outputs[2], ramp.inputs[0])
    mix = nd.new("ShaderNodeMix"); mix.data_type = "RGBA"; nt.links.new(ramp.outputs[0], mix.inputs[0]); nt.links.new(sand.outputs[0], mix.inputs[6]); nt.links.new(rock.outputs[0], mix.inputs[7]); nt.links.new(mix.outputs[2], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.9
    ob.data.materials.append(m)
    if extra == "cable":
        a = Vector((-40, 0, 66)); c = Vector((90, 8, 40)); bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=(c - a).length, location=(a + c) / 2); cab = bpy.context.object
        cab.rotation_euler = (c - a).to_track_quat("Z", "Y").to_euler(); mt = bpy.data.materials.new("steel"); mt.use_nodes = True; mt.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 1; mt.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.3; cab.data.materials.append(mt)
        p = a.lerp(c, 0.32); bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, location=p - Vector((0, 0, 1.6))); bpy.ops.mesh.primitive_cube_add(size=1.2, location=p - Vector((0, 0, 0.7))); bpy.context.object.scale = (0.5, 0.3, 0.9)
def render(k):
    s = SHOTS[k]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x = 540; sc.render.resolution_y = 960
    sc.view_settings.view_transform = "AgX"; sc.view_settings.exposure = s["ev"]
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(LIB + f"hdri/{s['h']}_2k.hdr"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs[2].default_value[2] = math.radians(s["rot"]); tc = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(tc.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0]); nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0])
    build(s["extra"])
    if s["sun"]:
        el, az = s["sunr"]; bpy.ops.object.light_add(type="SUN", rotation=(math.radians(90 - el), 0, math.radians(az))); bpy.context.object.data.energy = s["sun"]; bpy.context.object.data.angle = math.radians(1.5)
        bpy.context.object.data.color = (1.0, 0.82, 0.62)
    bpy.ops.object.camera_add(location=s["cam"]); cam = bpy.context.object; sc.camera = cam; cam.data.lens = s["lens"]; cam.data.clip_end = 3000
    d = Vector(s["tgt"]) - Vector(s["cam"]); cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = d.length; cam.data.dof.aperture_fstop = 8
    sc.render.filepath = OUT + f"shot{k}.png"; bpy.ops.render.render(write_still=True)
for k in ONLY: render(k); print("done", k, flush=True)
