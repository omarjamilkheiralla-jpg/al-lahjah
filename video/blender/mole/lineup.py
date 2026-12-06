import bpy, sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mole_lib as M
L = M.LIB
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x = 1280; sc.render.resolution_y = 540; sc.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(L + "hdri/belfast_sunset_puresky_2k.hdr")
nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = 0.5
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(M.tex_mat("floor", "brown_planks_03", (0.35, 0.35, 0.35), rough=0.6))
dad = M.make_mole("Dad", (-3.6, 0, 0), 1.0, yaw=math.radians(-12), kind="dad"); M.add_head_wrap(dad, "Dad"); M.add_patch(dad, "DadPatch", (0.42, -1.06, 1.5), 40); M.add_paw_wrap(dad, "Dad", "R"); M.black_eye(dad, "L"); M.eyes(dad, 1, open=0.7, brow=0.8)
son = M.make_mole("Son", (0.2, 0, 0), 0.62, yaw=math.radians(10), kind="son", fur=(0.3, 0.3, 0.33), head_scale=1.18, fur_density=1.0); M.add_glasses(son, "Son"); M.add_scarf(son, "Son"); M.eyes(son, 1, open=1.0, brow=-0.1)
owl = M.make_owl("Owl", (3.4, 0, 0), 0.85, yaw=math.radians(-20))
bpy.ops.object.light_add(type="AREA", location=(-3, -6, 6)); l = bpy.context.object; l.data.energy = 1100; l.data.size = 5; l.data.color = (1, 0.82, 0.62)
bpy.ops.object.light_add(type="AREA", location=(5, -4, 3)); l2 = bpy.context.object; l2.data.energy = 300; l2.data.size = 3; l2.data.color = (0.7, 0.8, 1)
P = "/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/"
def shot(path, loc, target, lens=85, fs=3.2):
    for o in [o for o in bpy.data.objects if o.type == "CAMERA" or o.name == "tg"]: bpy.data.objects.remove(o)
    tg = bpy.data.objects.new("tg", None); bpy.context.collection.objects.link(tg); tg.location = target
    bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam; cam.data.lens = lens
    c = cam.constraints.new("TRACK_TO"); c.target = tg; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"; cam.data.dof.use_dof = True; cam.data.dof.focus_object = tg; cam.data.dof.aperture_fstop = fs
    sc.render.resolution_x = 960; sc.render.resolution_y = 540; sc.render.filepath = path; t0 = time.time(); bpy.ops.render.render(write_still=True); print("render", path[-10:], round(time.time() - t0, 1))
#shot(P + "c_dad.png", (-2.6, -7.0, 2.6), (-3.6, -1.2, 1.5), 85, 2.8)
shot(P + "c_paw.png", (-5.9, -4.2, 1.1), (-4.6, -0.7, 0.8), 85, 3.5)
#shot(P + "c_son.png", (0.2, -5.0, 1.6), (0.2, -0.9, 1.15), 85, 2.2)
#shot(P + "c_owl.png", (3.0, -8.5, 3.2), (3.4, -0.6, 2.1))
