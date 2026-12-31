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
