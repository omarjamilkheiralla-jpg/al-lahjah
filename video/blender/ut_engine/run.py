"""Build, check and render one episode.
blender -b --factory-startup -P run.py -- episodes/<name>/episode.json [--quality review] [--frames 1,40,90 | --every 10 | --range 1-50] [--out DIR] [--no-qa] [--no-render] [--save] [--gpu] [--force]"""
import argparse
import json
import os
import sys
import time
import importlib
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ut import camera, physics, qa, render
from ut.context import Context

p = argparse.ArgumentParser()
p.add_argument("episode")
p.add_argument("--quality", default="review")
p.add_argument("--frames")
p.add_argument("--every", type=int)
p.add_argument("--range")
p.add_argument("--out")
p.add_argument("--no-qa", action="store_true")
p.add_argument("--no-render", action="store_true")
p.add_argument("--save", action="store_true")
p.add_argument("--gpu", action="store_true")
p.add_argument("--probe", help="python file to run on the built scene instead of rendering")
p.add_argument("--force", action="store_true")
a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
ep = json.load(open(a.episode))
ctx = Context(ep, a.quality, os.path.dirname(os.path.abspath(a.episode)))
out = a.out or os.path.join(ctx.folder, "out")
os.makedirs(out, exist_ok=True)
bpy.context.scene.render.fps = ctx.fps
bpy.context.scene.frame_start, bpy.context.scene.frame_end = 1, ctx.frames

importlib.import_module("sets." + ep["set"]).build(ctx)
ctx.log("world", round(time.time() - t0, 1), "s,", len(ctx.props), "props")
camera.prepare(ctx, ep["camera"])
cast_list = ep.get("cast", {})
if cast_list:
    from ut import performance
    from ut.character import Actor
for name, cast in cast_list.items():
    ctx.actors[name] = Actor(ctx, name, cast["look"])
ctx.log("cast", round(time.time() - t0, 1), "s")
ctx.freeze_marks()
if ep.get("pixel_cast"):                                # glossy pixel people, acted to the recorded words
    importlib.import_module("cast." + ep["pixel_cast"]).direct(ctx)


def perform():
    ctx.events.clear()
    for name, cast in cast_list.items():
        performance.perform(ctx, ctx.actors[name], cast)


perform()
if ep.get("physics"):
    physics.simulate(ctx, ep["physics"])
    if cast_list:
        hits = [e for e in ctx.events if e["kind"] in ("impact", "knock", "roll")]
        perform()                               # again: now the eyes can follow the thing that really fell
        ctx.events += hits
camera.build(ctx, ep["camera"])
ctx.events.sort(key=lambda e: e["t"])
json.dump(dict(id=ep["id"], fps=ctx.fps, length=ep["length"], events=ctx.events), open(os.path.join(out, "events.json"), "w"), indent=1)
ctx.log("path", {k: [tuple(round(c, 2) for c in v[i]) for i in range(0, len(v), 10)] for k, v in ctx.sim.items()})
cam = bpy.context.scene.camera
if any(n.startswith("CHAR_") for n in ctx.marks):       # for the editor: where each place for a person is in the picture, frame by frame
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
    rows = []
    for f in range(1, ctx.frames + 1):
        bpy.context.scene.frame_set(f)
        row = {"frame": f, "camera": [round(c, 4) for c in cam.matrix_world.translation], "rotation_euler_deg": [round(c * 57.29578, 3) for c in cam.matrix_world.to_euler()], "lens_mm": round(cam.data.lens, 2), "focus_m": round(cam.data.dof.focus_distance, 3), "places": {}}
        for n, p in ctx.marks.items():
            if n.startswith("CHAR_"):
                a_, b_ = (world_to_camera_view(bpy.context.scene, cam, Vector(p) + Vector((0, 0, h))) for h in (0, 1.7))
                if a_.z > 0.2 and -0.3 < a_.x < 1.3:
                    row["places"][n] = {"feet_px": [round(a_.x * 1080, 1), round((1 - a_.y) * 1920, 1)], "head_px": [round(b_.x * 1080, 1), round((1 - b_.y) * 1920, 1)], "distance_m": round(a_.z, 3)}
        rows.append(row)
    json.dump({"picture": [1080, 1920], "person_height_m": 1.7, "sensor_height_mm": 36, "frames": rows}, open(os.path.join(out, "tracking.json"), "w"), separators=(",", ":"))
    bpy.context.scene.frame_set(1)
ctx.log("motion", round(time.time() - t0, 1), "s")
render.setup(ctx, a.quality, "GPU" if a.gpu else "CPU")
if a.save:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(os.path.abspath(out), ep["id"] + ".blend"), compress=True)
ok = True
if not a.no_qa:
    ok = qa.run(ctx, os.path.join(out, "qa_report.json"))
    ctx.log("checks", round(time.time() - t0, 1), "s", "PASS" if ok else "FAIL")
if a.probe:
    exec(open(a.probe).read())
elif not a.no_render:
    if not ok and a.quality in ("hd", "final") and not a.force:
        sys.exit("[UT] checks failed: fix them, or use --force")
    which = [int(x) for x in a.frames.split(",")] if a.frames else list(range(1, ctx.frames + 1, a.every)) if a.every else None
    if a.range:
        lo, hi = a.range.split("-")
        which = list(range(int(lo), int(hi) + 1))
    render.frames(ctx, os.path.abspath(os.path.join(out, "frames_" + a.quality)), which)
ctx.log("done", round(time.time() - t0, 1), "s")
