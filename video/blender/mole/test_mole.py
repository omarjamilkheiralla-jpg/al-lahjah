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
bpy.ops.object.camera_add(location=(1.8, -6.2, 2.0), rotation=(math.radians(84), 0, math.radians(16))); cam = bpy.context.object; sc.camera = cam; cam.data.lens = 70
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 6.2; cam.data.dof.aperture_fstop = 3.2
sc.render.filepath = "/tmp/claude-0/-home-user-al-lahjah/dd95d727-11f3-5158-8646-936ffd9fd6ea/scratchpad/mole_test.png"; t = time.time(); bpy.ops.render.render(write_still=True); print("render", round(time.time() - t, 1))
