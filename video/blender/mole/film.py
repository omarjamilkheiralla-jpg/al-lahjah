"""Build and render one shot of "Seeing Dad". Usage (Blender python): python film.py <shot> <out.png|out_dir/> [--frame N] [--samples S] [--w W --h H] [--anim]"""
import bpy, sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mole_lib as M, sets as S
def build(shot):
    sc = bpy.context.scene
    if shot == 1:
        S.burrow(); S.book((-1.5, 0.0, 0.07), 0.0)
        S.area((-6, -6, 5), 900, 6, (1.0, 0.7, 0.45), (-2, 0, 1), "key")
        son = M.make_mole("Son", (-3.1, 0.0, 0.0), 0.72, yaw=math.radians(90), kind="son", fur=(0.3, 0.3, 0.33), head_scale=1.18); M.add_glasses(son, "Son") if False else None; M.add_scarf(son, "Son")
        son["head"].rotation_euler = (math.radians(38), 0, 0); M.eyes(son, 1, open=0.45, brow=0.7)
        dad = M.make_mole("Dad", (2.2, 3.0, 0.0), 1.0, yaw=math.radians(8), kind="dad"); M.eyes(dad, 1, open=0.85, brow=0.8)
        return dict(cam=(-0.6, -8.0, 2.4), tgt=(-1.4, 0.3, 0.9), lens=55, fstop=2.4, exposure=0.7)
    if shot == 11:
        S.shop(); owl = M.make_owl("Owl", (0, 4.4, 2.5), 0.85, yaw=0.0); M.eyes(owl, 1, open=1.0) if False else None
        return dict(cam=(1.2, -3.2, 4.2), tgt=(0, 4.4, 3.9), lens=55, fstop=2.8, exposure=0.5)
    raise SystemExit("shot not built yet")
def main():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    shot = int(a[0]); out = a[1]; opt = {a[i]: a[i + 1] for i in range(2, len(a) - 1) if a[i].startswith("--")}
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = int(opt.get("--samples", 48)); sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"
    sc.render.resolution_x = int(opt.get("--w", 960)); sc.render.resolution_y = int(opt.get("--h", 540))
    cfg = build(shot); sc.view_settings.exposure = cfg.get("exposure", 0.0)
    tg = bpy.data.objects.new("tg", None); bpy.context.collection.objects.link(tg); tg.location = cfg["tgt"]
    bpy.ops.object.camera_add(location=cfg["cam"]); cam = bpy.context.object; sc.camera = cam; cam.data.lens = cfg["lens"]
    c = cam.constraints.new("TRACK_TO"); c.target = tg; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"; cam.data.dof.use_dof = True; cam.data.dof.focus_object = tg; cam.data.dof.aperture_fstop = cfg["fstop"]
    sc.render.filepath = out; t = time.time(); bpy.ops.render.render(write_still=True); print("render", round(time.time() - t, 1))
main()
