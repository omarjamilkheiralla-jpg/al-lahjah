import bpy, sys, math, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mole_lib as M
L = "/home/user/al-lahjah/video/blender/library/"
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x = 960; sc.render.resolution_y = 540
sc.view_settings.view_transform = "AgX"; sc.cycles.max_bounces = 6
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(L + "hdri/belfast_sunset_puresky_2k.hdr")
nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = 0.6
bpy.ops.mesh.primitive_plane_add(size=30); gm = bpy.data.materials.new("floor"); gm.use_nodes = True; b = gm.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (0.28, 0.17, 0.1, 1); b.inputs["Roughness"].default_value = 0.6; bpy.context.object.data.materials.append(gm)
M.make_mole("Dad", (0, 0, 0), 1.0, yaw=math.radians(-18), fur_count=9000)
bpy.ops.object.light_add(type="AREA", location=(-4, -5, 5)); l = bpy.context.object; l.data.energy = 900; l.data.size = 4; l.data.color = (1, 0.82, 0.62)
bpy.ops.object.light_add(type="AREA", location=(4, -3, 2)); l2 = bpy.context.object; l2.data.energy = 250; l2.data.size = 3; l2.data.color = (0.7, 0.8, 1)
tgt = bpy.data.objects.new("tgt", None); bpy.context.collection.objects.link(tgt); tgt.location = (0, -0.4, 1.3)
def shot(loc, lens, path, fstop=2.8):
    for o in [o for o in bpy.data.objects if o.type == "CAMERA"]: bpy.data.objects.remove(o)
    bpy.ops.object.camera_add(location=loc); cam = bpy.context.object; sc.camera = cam; cam.data.lens = lens
    c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    cam.data.dof.use_dof = True; cam.data.dof.focus_object = tgt; cam.data.dof.aperture_fstop = fstop
    sc.render.filepath = path; t0 = time.time(); bpy.ops.render.render(write_still=True); print("render", path[-12:], round(time.time() - t0, 1))
P = "/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/"
shot((3.2, -9.5, 2.3), 85, P + "mole_a.png"); shot((0.6, -9.0, 1.7), 100, P + "mole_b.png", 2.2)
